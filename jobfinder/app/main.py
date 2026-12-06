"""Web application: JSON API + single-page UI. Every route except /login, /api/login and static assets requires a
signed-in user. Run with `uvicorn app.main:app` (see docs/INSTALL.md)."""
from __future__ import annotations

import io
import json
import logging
import os
import re
import zipfile
from contextlib import asynccontextmanager
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from fastapi import Body, Depends, FastAPI, HTTPException, Query, Request, Response
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles

from . import (ai, auth, config, coverletter, db, digest, exclusions, feedback, pipeline, profile, registry, salary,
               scheduler, scoring)
from .sources import REGISTRY, Http

log = logging.getLogger("jobfinder")
STATIC = Path(__file__).parent / "web" / "static"

STATUSES = ["new", "viewed", "saved", "preparing", "applied", "interview_scheduled", "awaiting_response", "rejected",
            "offer", "withdrawn", "not_interested", "expired"]
STATUS_LABELS = {"new": "New", "viewed": "Viewed", "saved": "Saved", "preparing": "Preparing application", "applied": "Applied",
                 "interview_scheduled": "Interview scheduled", "awaiting_response": "Awaiting response", "rejected": "Rejected",
                 "offer": "Offer received", "withdrawn": "Withdrawn", "not_interested": "Not interested", "expired": "Expired"}
APPLIED_STATES = {"applied", "interview_scheduled", "awaiting_response", "rejected", "offer", "withdrawn"}
SHOWN_ELIG = ("eligible", "conditional_salary", "salary_unconfirmed", "remote")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    config.ensure_dirs()
    db.init()
    registry.seed()
    exclusions.seed_from_profile(profile.load())
    auth.purge_expired()
    if os.environ.get("JOBFINDER_NO_SCHEDULER") != "1":
        scheduler.start()
    yield
    scheduler.stop()


app = FastAPI(title="Job Finder", lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    resp = await call_next(request)
    resp.headers["Content-Security-Policy"] = ("default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; "
                                               "connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
    resp.headers["X-Content-Type-Options"] = "nosniff"
    resp.headers["Referrer-Policy"] = "no-referrer"
    resp.headers["X-Frame-Options"] = "DENY"
    resp.headers["Permissions-Policy"] = "geolocation=(), camera=(), microphone=()"
    if request.url.path.startswith("/api/") or resp.headers.get("content-type", "").startswith("text/html"):
        resp.headers["Cache-Control"] = "no-store"
    return resp


User = Depends(auth.require_user)


# ============================================================================================ pages & auth
@app.get("/", response_class=HTMLResponse)
def index(request: Request):
    if not auth.current_user(request):
        return FileResponse(STATIC / "login.html")
    return FileResponse(STATIC / "index.html")


@app.get("/login", response_class=HTMLResponse)
def login_page():
    return FileResponse(STATIC / "login.html")


app.mount("/static", StaticFiles(directory=STATIC), name="static")


@app.get("/healthz")
def healthz():
    return {"ok": True}


@app.post("/api/login")
def api_login(request: Request, response: Response, body: dict = Body(...)):
    if request.headers.get("x-requested-with") != "jobfinder":
        raise HTTPException(403, "Missing request header.")
    return auth.login(request, response, str(body.get("username", "")), str(body.get("password", "")))


@app.post("/api/logout")
def api_logout(request: Request, response: Response, user=User):
    auth.logout(request, response)
    return {"ok": True}


@app.get("/api/me")
def me(user=User):
    p = profile.load()
    edu = p.get("education") or [{}]
    return user | {"profile_is_example": profile.is_example(), "candidate_name": p.get("name"),
                   "candidate_degree": ", ".join(x for x in (edu[0].get("degree"), edu[0].get("institution")) if x)}


# ============================================================================================ helpers
def _safe_url(u: str | None) -> str | None:
    return u if u and re.match(r"^https?://", u, re.I) else None


def _job_out(r, full: bool = False) -> dict:
    d = dict(r)
    for k in ("reasons", "gaps", "flags", "qualifications", "score_breakdown", "ai_eval", "provenance"):
        if k in d:
            d[k] = db.unj(d[k], None)
    d["apply_url"] = _safe_url(d.get("apply_url")) or _safe_url(d.get("canonical_url"))
    d["canonical_url"] = _safe_url(d.get("canonical_url"))
    d["classification"] = scoring.classify_score(d["score"]) if d.get("score") is not None else None
    d["status_label"] = STATUS_LABELS.get(d.get("user_status") or "new")
    if not full:
        d.pop("description", None)
        d.pop("ai_eval", None)
        d.pop("qualifications", None)
    return d


def _sources_for(job_id: int) -> list[dict]:
    rows = db.q("SELECT js.source_key, js.url, js.first_seen_at, js.last_seen_at, s.name, s.kind FROM job_sources js "
                "LEFT JOIN sources s ON s.key=js.source_key WHERE js.job_id=? ORDER BY js.first_seen_at", (job_id,))
    return [dict(r) | {"url": _safe_url(r["url"])} for r in rows]


def _visible_where() -> tuple[str, list]:
    min_score = float(db.get_setting("min_score_visible") or 50)
    return ("j.relevance='candidate' AND j.hidden=0 AND j.excluded_by IS NULL AND j.verification_status!='expired' "
            f"AND IFNULL(j.user_status,'new') NOT IN ({','.join('?' * (len(APPLIED_STATES) + 1))}) "
            f"AND j.eligibility IN ({','.join('?' * len(SHOWN_ELIG))}) AND j.score >= ?",
            [*sorted(APPLIED_STATES), "not_interested", *SHOWN_ELIG, min_score])


def _new_cutoff() -> str:
    return (datetime.now(timezone.utc) - timedelta(days=7)).replace(microsecond=0).isoformat()


VIEWS = {
    "best": "j.eligibility IN ('eligible','remote') AND j.score >= 70",
    "new": "j.viewed_at IS NULL AND j.first_seen_at >= :new_cutoff",
    "all": "1=1",
    "salary_unconfirmed": "j.eligibility='salary_unconfirmed'",
    "conditional": "j.eligibility='conditional_salary'",
    "stretch": "(j.score < 60 OR j.flags LIKE '%\"stretch\"%')",
    "remote": "(j.work_arrangement='remote' OR j.eligibility='remote')",
}


# ============================================================================================ jobs
@app.get("/api/jobs")
def list_jobs(user=User, view: str = "best", sort: str = "score", q: str = "", min_score: float | None = None,
              salary_min: float | None = None, max_distance: float | None = None, employer: str = "", sector: str = "",
              posted_days: int | None = None, deadline_days: int | None = None, arrangement: str = "", employment: str = "",
              salary_status: str = "", saved: str = "", limit: int = Query(200, le=1000), offset: int = 0):
    params: list[Any] = []
    if view in ("saved", "hidden", "reposted"):
        base = {"saved": "j.saved=1 AND j.relevance='candidate'",
                "hidden": "j.hidden=1",
                "reposted": "j.eligibility='reposted' AND j.hidden=0 AND j.verification_status!='expired'"}[view]
    elif view in VIEWS:
        vw, params = _visible_where()
        base = vw + " AND " + VIEWS[view].replace(":new_cutoff", "?")
        if view == "new":
            params.append(_new_cutoff())
    else:
        raise HTTPException(400, "unknown view")
    where = [base]
    if q:
        where.append("(j.title LIKE ? OR j.employer_name LIKE ? OR j.description LIKE ?)")
        params += [f"%{q}%"] * 3
    if min_score is not None:
        where.append("j.score >= ?"); params.append(min_score)
    if salary_min:
        where.append("IFNULL(j.salary_annual_max, j.salary_annual_min) >= ?"); params.append(salary_min)
    if max_distance:
        where.append("(j.distance_miles <= ? OR j.work_arrangement='remote')"); params.append(max_distance)
    if employer:
        where.append("j.employer_name LIKE ?"); params.append(f"%{employer}%")
    if sector:
        where.append("j.sector = ?"); params.append(sector)
    if posted_days:
        cut = (date.today() - timedelta(days=posted_days)).isoformat()
        where.append("IFNULL(j.date_posted, substr(j.first_seen_at,1,10)) >= ?"); params.append(cut)
    if deadline_days:
        where.append("j.deadline IS NOT NULL AND j.deadline >= ? AND j.deadline <= ?")
        params += [date.today().isoformat(), (date.today() + timedelta(days=deadline_days)).isoformat()]
    if arrangement:
        where.append("IFNULL(j.work_arrangement,'on_site') = ?"); params.append(arrangement)
    if employment == "full_time":
        where.append("j.flags NOT LIKE '%part_time%'")
    elif employment == "part_time":
        where.append("j.flags LIKE '%part_time%'")
    elif employment == "temporary":
        where.append("j.flags LIKE '%temporary%'")
    if salary_status:
        where.append("j.salary_status = ?"); params.append(salary_status)
    if saved == "yes":
        where.append("j.saved=1")
    elif saved == "no":
        where.append("j.saved=0")
    order = {
        "score": "j.score DESC, j.first_seen_at DESC",
        "newest": "IFNULL(j.date_posted, substr(j.first_seen_at,1,10)) DESC, j.score DESC",
        "salary": "IFNULL(j.salary_annual_max, j.salary_annual_min) IS NULL, IFNULL(j.salary_annual_max, j.salary_annual_min) DESC",
        "commute": "j.work_arrangement='remote' DESC, IFNULL(j.drive_minutes, j.distance_miles * 2) IS NULL, IFNULL(j.drive_minutes, j.distance_miles * 2)",
        "deadline": "j.deadline IS NULL, j.deadline, j.score DESC",
    }.get(sort, "j.score DESC")
    sql_where = " AND ".join(f"({w})" for w in where)
    total = db.q1(f"SELECT COUNT(*) n FROM jobs j WHERE {sql_where}", params)["n"]
    rows = db.q(f"SELECT j.* FROM jobs j WHERE {sql_where} ORDER BY {order} LIMIT ? OFFSET ?", [*params, limit, offset])
    src = {}
    if rows:
        ids = [r["id"] for r in rows]
        for r in db.q(f"SELECT js.job_id, s.name, s.kind FROM job_sources js LEFT JOIN sources s ON s.key=js.source_key "
                      f"WHERE js.job_id IN ({','.join('?' * len(ids))})", ids):
            src.setdefault(r["job_id"], []).append({"name": r["name"], "kind": r["kind"]})
    return {"total": total, "jobs": [_job_out(r) | {"sources": src.get(r["id"], [])} for r in rows]}


def _job(job_id: int) -> dict:
    r = db.q1("SELECT * FROM jobs WHERE id=?", (job_id,))
    if not r:
        raise HTTPException(404, "Job not found")
    return dict(r)


@app.get("/api/jobs/{job_id}")
def job_detail(job_id: int, user=User):
    j = _job(job_id)
    out = _job_out(j, full=True) | {"sources": _sources_for(job_id)}
    out["letters"] = [dict(r) for r in db.q("SELECT id, version, method, saved, created_at FROM cover_letters WHERE job_id=? "
                                            "ORDER BY id DESC", (job_id,))]
    app_row = db.q1("SELECT * FROM applications WHERE job_id=? AND restored=0 ORDER BY id DESC LIMIT 1", (job_id,))
    out["application"] = dict(app_row) if app_row else None
    if j.get("excluded_by"):
        a = db.q1("SELECT id, employer, title, status, applied_at FROM applications WHERE id=?", (j["excluded_by"],))
        out["excluded_by_application"] = dict(a) if a else None
    if j.get("reposted_of"):
        a = db.q1("SELECT id, employer, title, status, applied_at FROM applications WHERE id=?", (j["reposted_of"],))
        out["reposted_of_application"] = dict(a) if a else None
    out["history"] = [dict(r) for r in db.q("SELECT old_status, new_status, at, note FROM status_history WHERE job_id=? ORDER BY id DESC LIMIT 30", (job_id,))]
    if not j.get("viewed_at"):
        db.ex("UPDATE jobs SET viewed_at=?, user_status=CASE WHEN IFNULL(user_status,'new')='new' THEN 'viewed' ELSE user_status END "
              "WHERE id=?", (db.now(), job_id))
    return out


def _set_status(job: dict, new: str, user_id: int, note: str | None = None) -> None:
    old = job.get("user_status") or "new"
    if old == new:
        return
    db.ex("UPDATE jobs SET user_status=?, updated_at=? WHERE id=?", (new, db.now(), job["id"]))
    db.ex("INSERT INTO status_history(job_id,old_status,new_status,at,user_id,note) VALUES(?,?,?,?,?,?)",
          (job["id"], old, new, db.now(), user_id, note))


@app.post("/api/jobs/{job_id}/save")
def save_job(job_id: int, body: dict = Body(default={}), user=User):
    j = _job(job_id)
    on = bool(body.get("saved", True))
    db.ex("UPDATE jobs SET saved=? WHERE id=?", (1 if on else 0, job_id))
    if on:
        feedback.record(j, "save")
        if (j.get("user_status") or "new") in ("new", "viewed"):
            _set_status(j, "saved", user["id"])
    else:
        db.ex("DELETE FROM feedback WHERE id = (SELECT MAX(id) FROM feedback WHERE job_id=? AND action='save')", (job_id,))
        if j.get("user_status") == "saved":
            _set_status(j, "viewed", user["id"], "unsaved")
    return {"ok": True}


@app.post("/api/jobs/{job_id}/hide")
def hide_job(job_id: int, body: dict = Body(default={}), user=User):
    j = _job(job_id)
    reason = body.get("reason") if body.get("reason") in feedback.HIDE_REASONS else None
    db.ex("UPDATE jobs SET hidden=1, hide_reason=?, hidden_at=? WHERE id=?",
          (feedback.HIDE_REASONS.get(reason, "") + (f" – {body['note'][:200]}" if body.get("note") else ""), db.now(), job_id))
    feedback.record(j, "hide", reason)
    _set_status(j, "not_interested", user["id"], feedback.HIDE_REASONS.get(reason))
    return {"ok": True}


@app.post("/api/jobs/{job_id}/unhide")
def unhide_job(job_id: int, user=User):
    j = _job(job_id)
    db.ex("UPDATE jobs SET hidden=0, hide_reason=NULL, hidden_at=NULL WHERE id=?", (job_id,))
    db.ex("DELETE FROM feedback WHERE id = (SELECT MAX(id) FROM feedback WHERE job_id=? AND action='hide')", (job_id,))
    _set_status(j, "viewed", user["id"], "restored from hidden")
    pipeline.rescore(job_id)
    return {"ok": True}


@app.post("/api/jobs/{job_id}/status")
def set_job_status(job_id: int, body: dict = Body(...), user=User):
    new = body.get("status")
    if new not in STATUSES:
        raise HTTPException(400, "invalid status")
    j = _job(job_id)
    if new in APPLIED_STATES and not db.q1("SELECT id FROM applications WHERE job_id=? AND restored=0", (job_id,)):
        return mark_applied(job_id, {"status": new}, user)
    _set_status(j, new, user["id"], body.get("note"))
    a = db.q1("SELECT id FROM applications WHERE job_id=? AND restored=0", (job_id,))
    if a and new in APPLIED_STATES:
        db.ex("UPDATE applications SET status=?, updated_at=? WHERE id=?", (new, db.now(), a["id"]))
    return {"ok": True}


@app.post("/api/jobs/{job_id}/apply")
def mark_applied(job_id: int, body: dict = Body(default={}), user=User):
    j = _job(job_id)
    existing = db.q1("SELECT id FROM applications WHERE job_id=? AND restored=0", (job_id,))
    if existing:
        return {"ok": True, "application_id": existing["id"]}
    urls = [u for u in {j.get("canonical_url"), j.get("apply_url"), *[s["url"] for s in _sources_for(job_id)]} if u]
    status = body.get("status") if body.get("status") in APPLIED_STATES else "applied"
    app_id = exclusions.add_application(
        employer=j["employer_name"] or "", title=j["title"], requisition_id=j.get("requisition_id"), urls=urls,
        description=j.get("description"), job_id=job_id, status=status,
        applied_at=body.get("applied_at") or date.today().isoformat(), notes=body.get("notes"))
    db.ex("UPDATE jobs SET excluded_by=?, applied_at=?, eligibility='excluded_applied' WHERE id=?", (app_id, db.now(), job_id))
    feedback.record(j, "apply")
    _set_status(j, status, user["id"])
    return {"ok": True, "application_id": app_id}


@app.post("/api/jobs/{job_id}/undo")
def undo_last(job_id: int, user=User):
    """Undo the most recent status change of a job (hide, apply, save, status edits)."""
    j = _job(job_id)
    h = db.q1("SELECT * FROM status_history WHERE job_id=? ORDER BY id DESC LIMIT 1", (job_id,))
    if not h:
        raise HTTPException(400, "Nothing to undo")
    if j.get("hidden"):
        unhide_job(job_id, user)
    if j.get("excluded_by"):
        restore_application(j["excluded_by"], user)
    if h["new_status"] == "saved" and j.get("saved"):
        db.ex("UPDATE jobs SET saved=0 WHERE id=?", (job_id,))
    db.ex("UPDATE jobs SET user_status=? WHERE id=?", (h["old_status"], job_id))
    db.ex("INSERT INTO status_history(job_id,old_status,new_status,at,user_id,note) VALUES(?,?,?,?,?,?)",
          (job_id, h["new_status"], h["old_status"], db.now(), user["id"], "undo"))
    pipeline.rescore(job_id)
    return {"ok": True, "status": h["old_status"]}


# ============================================================================================ applications
@app.get("/api/applications")
def list_applications(user=User, include_restored: bool = False):
    rows = db.q("SELECT a.*, j.apply_url, j.canonical_url, j.city, j.state, j.score, j.verification_status, j.deadline "
                "FROM applications a LEFT JOIN jobs j ON j.id=a.job_id "
                + ("" if include_restored else "WHERE a.restored=0 ") + "ORDER BY COALESCE(a.applied_at, a.created_at) DESC")
    out = []
    for r in rows:
        d = dict(r)
        d.pop("description_shingles", None)
        d["has_snapshot"] = bool(d.pop("description_snapshot", None))
        d["urls"] = [u for u in db.unj(d["urls"], []) if _safe_url(u)]
        d["employer_aliases"] = db.unj(d["employer_aliases"], [])
        d["status_label"] = STATUS_LABELS.get(d["status"], d["status"])
        d["letters"] = [dict(x) for x in db.q("SELECT id, version, saved, created_at FROM cover_letters WHERE job_id=? ORDER BY id DESC",
                                              (d["job_id"],))] if d["job_id"] else []
        out.append(d)
    return {"applications": out, "statuses": {k: STATUS_LABELS[k] for k in STATUSES}}


@app.get("/api/applications/{app_id}/snapshot")
def application_snapshot(app_id: int, user=User):
    r = db.q1("SELECT title, employer, description_snapshot, created_at FROM applications WHERE id=?", (app_id,))
    if not r:
        raise HTTPException(404)
    return dict(r)


@app.post("/api/applications")
def add_application(body: dict = Body(...), user=User):
    if not body.get("employer") or not body.get("title"):
        raise HTTPException(400, "Employer and title are required")
    app_id = exclusions.add_application(
        employer=body["employer"], title=body["title"], requisition_id=body.get("requisition_id"),
        urls=[u for u in body.get("urls", []) if _safe_url(u)], description=body.get("description"),
        status=body.get("status") if body.get("status") in APPLIED_STATES else "applied",
        applied_at=body.get("applied_at"), notes=body.get("notes"), aliases=body.get("aliases"))
    pipeline.rescore_all()
    return {"ok": True, "id": app_id}


@app.patch("/api/applications/{app_id}")
def update_application(app_id: int, body: dict = Body(...), user=User):
    a = db.q1("SELECT * FROM applications WHERE id=?", (app_id,))
    if not a:
        raise HTTPException(404)
    fields = {}
    for k in ("notes", "applied_at", "interview_at", "follow_up_at", "requisition_id", "employer", "title"):
        if k in body:
            fields[k] = (str(body[k])[:5000] if body[k] is not None else None)
    if "status" in body:
        if body["status"] not in APPLIED_STATES | {"not_interested", "expired", "preparing"}:
            raise HTTPException(400, "invalid status")
        fields["status"] = body["status"]
    if "aliases" in body:
        fields["employer_aliases"] = json.dumps([str(x) for x in body["aliases"]][:10])
    if not fields:
        return {"ok": True}
    fields["updated_at"] = db.now()
    db.ex(f"UPDATE applications SET {', '.join(f'{k}=?' for k in fields)} WHERE id=?", (*fields.values(), app_id))
    if "status" in fields:
        db.ex("INSERT INTO status_history(job_id,application_id,old_status,new_status,at,user_id) VALUES(?,?,?,?,?,?)",
              (a["job_id"], app_id, a["status"], fields["status"], db.now(), user["id"]))
        if a["job_id"]:
            db.ex("UPDATE jobs SET user_status=? WHERE id=?", (fields["status"], a["job_id"]))
    return {"ok": True}


@app.post("/api/applications/{app_id}/restore")
def restore_application(app_id: int, user=User):
    """Undo 'Mark as applied' (or release a preloaded exclusion): the vacancy may appear again in results."""
    a = db.q1("SELECT * FROM applications WHERE id=?", (app_id,))
    if not a:
        raise HTTPException(404)
    db.ex("UPDATE applications SET restored=1, updated_at=? WHERE id=?", (db.now(), app_id))
    db.ex("UPDATE jobs SET excluded_by=NULL, applied_at=NULL, user_status='viewed' WHERE excluded_by=?", (app_id,))
    db.ex("UPDATE jobs SET reposted_of=NULL WHERE reposted_of=?", (app_id,))
    db.ex("DELETE FROM feedback WHERE id = (SELECT MAX(id) FROM feedback WHERE job_id=? AND action='apply')", (a["job_id"],))
    db.audit("application_restored", {"id": app_id}, user["id"])
    pipeline.rescore_all()
    return {"ok": True}


@app.post("/api/applications/{app_id}/reinstate")
def reinstate_application(app_id: int, user=User):
    db.ex("UPDATE applications SET restored=0, updated_at=? WHERE id=?", (db.now(), app_id))
    a = db.q1("SELECT job_id FROM applications WHERE id=?", (app_id,))
    if a and a["job_id"]:
        db.ex("UPDATE jobs SET excluded_by=? WHERE id=?", (app_id, a["job_id"]))
    pipeline.rescore_all()
    return {"ok": True}


# ============================================================================================ cover letters
@app.post("/api/jobs/{job_id}/letters")
def generate_letter(job_id: int, body: dict = Body(default={}), user=User):
    j = _job(job_id)
    mode = body.get("mode", "generate")
    if mode not in coverletter.MODES:
        raise HTTPException(400, "invalid mode")
    instructions = str(body.get("instructions") or "")[:1500]
    if mode == "emphasize" and body.get("emphasis"):
        instructions = f"Emphasise: {str(body['emphasis'])[:300]}. " + instructions
    try:
        letter = coverletter.generate(j, mode=mode, instructions=instructions, current=body.get("current"))
    except ai.AIUnavailable as e:
        raise HTTPException(503, f"AI unavailable: {e}") from e
    if (j.get("user_status") or "new") in ("new", "viewed", "saved"):
        _set_status(j, "preparing", user["id"])
    return letter


@app.get("/api/letters/{letter_id}")
def get_letter(letter_id: int, user=User):
    l = coverletter.get(letter_id)
    if not l:
        raise HTTPException(404)
    return l


@app.put("/api/letters/{letter_id}")
def save_letter(letter_id: int, body: dict = Body(...), user=User):
    if not coverletter.get(letter_id):
        raise HTTPException(404)
    return coverletter.save_draft(letter_id, str(body.get("body", ""))[:20000])


@app.get("/api/letters/{letter_id}/export")
def export_letter(letter_id: int, fmt: str = "pdf", user=User):
    l = coverletter.get(letter_id)
    if not l:
        raise HTTPException(404)
    j = db.q1("SELECT title, employer_name FROM jobs WHERE id=?", (l["job_id"],))
    name = re.sub(r"[^A-Za-z0-9]+", "_", f"Cover_Letter_{(j['employer_name'] if j else '')}_{(j['title'] if j else '')}")[:90]
    if fmt == "docx":
        data, mt, ext = coverletter.to_docx(l["body"]), "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "docx"
    elif fmt == "pdf":
        data, mt, ext = coverletter.to_pdf(l["body"]), "application/pdf", "pdf"
    else:
        data, mt, ext = l["body"].encode(), "text/plain; charset=utf-8", "txt"
    return Response(data, media_type=mt, headers={"Content-Disposition": f'attachment; filename="{name}.{ext}"'})


# ============================================================================================ dashboard & refresh
@app.get("/api/stats")
def stats(user=User):
    vw, params = _visible_where()
    active = db.q1(f"SELECT COUNT(*) n FROM jobs j WHERE {vw}", params)["n"]
    new = db.q1(f"SELECT COUNT(*) n FROM jobs j WHERE {vw} AND j.viewed_at IS NULL AND j.first_seen_at >= ?", [*params, _new_cutoff()])["n"]
    exceptional = db.q1(f"SELECT COUNT(*) n FROM jobs j WHERE {vw} AND j.score >= 90", params)["n"]
    soon = (date.today() + timedelta(days=7)).isoformat()
    closing = db.q1(f"SELECT COUNT(*) n FROM jobs j WHERE (({vw}) OR (j.saved=1 AND j.hidden=0 AND j.excluded_by IS NULL)) "
                    "AND j.deadline >= ? AND j.deadline <= ?", [*params, date.today().isoformat(), soon])["n"]
    applied = db.q1("SELECT COUNT(*) n FROM applications WHERE restored=0 AND origin='user'")["n"]
    applied_all = db.q1("SELECT COUNT(*) n FROM applications WHERE restored=0")["n"]
    last = db.q1("SELECT * FROM runs WHERE status IN ('ok','partial') ORDER BY id DESC LIMIT 1")
    counts = {v: db.q1(f"SELECT COUNT(*) n FROM jobs j WHERE {vw} AND {VIEWS[v].replace(':new_cutoff', '?')}",
                       [*params, *([_new_cutoff()] if v == 'new' else [])])["n"] for v in VIEWS}
    counts.update(saved=db.q1("SELECT COUNT(*) n FROM jobs WHERE saved=1 AND relevance='candidate'")["n"],
                  hidden=db.q1("SELECT COUNT(*) n FROM jobs WHERE hidden=1")["n"],
                  reposted=db.q1("SELECT COUNT(*) n FROM jobs WHERE eligibility='reposted' AND hidden=0 AND verification_status!='expired'")["n"],
                  applied=applied_all)
    return {"active": active, "new": new, "exceptional": exceptional, "closing_soon": closing, "applied": applied,
            "applied_total": applied_all, "last_refresh": dict(last) | {"stats": db.unj(last["stats"], {})} if last else None,
            "running": pipeline.active_run(), "schedule": scheduler.next_runs(), "counts": counts,
            "profile_is_example": profile.is_example()}


@app.post("/api/refresh")
def refresh(body: dict = Body(default={}), user=User):
    db.audit("refresh_requested", {}, user["id"])
    return pipeline.start_async("manual", body.get("sources") or None)


@app.get("/api/refresh/status")
def refresh_status(user=User):
    last = db.q1("SELECT id, kind, status, started_at, finished_at, stats FROM runs ORDER BY id DESC LIMIT 1")
    return {"running": pipeline.active_run(), "last": dict(last) | {"stats": db.unj(last["stats"], {})} if last else None}


@app.get("/api/runs")
def runs(user=User):
    return [dict(r) | {"stats": db.unj(r["stats"], {})} for r in
            db.q("SELECT id, kind, status, started_at, finished_at, stats, error FROM runs ORDER BY id DESC LIMIT 30")]


# ============================================================================================ employers & sources
@app.get("/api/employers")
def employers(user=User):
    srcs = [dict(r) for r in db.q("SELECT * FROM sources")]
    vw, params = _visible_where()
    disc = {r["employer_id"]: r["n"] for r in db.q("SELECT employer_id, COUNT(*) n FROM jobs WHERE relevance='candidate' GROUP BY employer_id")}
    allj = {r["employer_id"]: r["n"] for r in db.q("SELECT employer_id, COUNT(*) n FROM jobs GROUP BY employer_id")}
    suit = {r["employer_id"]: r["n"] for r in db.q(f"SELECT j.employer_id, COUNT(*) n FROM jobs j WHERE {vw} GROUP BY j.employer_id", params)}
    out = []
    for e in db.q("SELECT * FROM employers ORDER BY priority, name"):
        d = dict(e)
        d["aliases"] = db.unj(d["aliases"], [])
        d.pop("adapter_config", None)
        d["careers_url"] = _safe_url(d["careers_url"])
        d["coverage"] = registry.coverage(dict(e), srcs)
        d["jobs_discovered"] = allj.get(e["id"], 0)
        d["relevant_discovered"] = disc.get(e["id"], 0)
        d["suitable_now"] = suit.get(e["id"], 0)
        out.append(d)
    return out


@app.post("/api/employers")
def add_employer(body: dict = Body(...), user=User):
    name = str(body.get("name") or "").strip()
    if not name:
        raise HTTPException(400, "Name is required")
    from .normalize import employer_norm
    nn = employer_norm(name)
    if db.q1("SELECT id FROM employers WHERE name_norm=?", (nn,)):
        raise HTTPException(409, "Employer already in the directory")
    careers = _safe_url(body.get("careers_url"))
    removed = set(json.loads(db.get_setting("registry_removed") or "[]")) - {nn}
    db.set_setting("registry_removed", json.dumps(sorted(removed)))
    eid = db.ex("INSERT INTO employers(name,name_norm,aliases,sector,city,state,careers_url,platform,adapter_config,priority,enabled,"
                "origin,notes,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,1,'user',?,?,?)",
                (name, nn, json.dumps(body.get("aliases") or []), body.get("sector") or "nonprofit", body.get("city"),
                 body.get("state"), careers, None, "{}", int(body.get("priority") or 2), body.get("notes"), db.now(), db.now()))
    out = {"id": eid}
    if careers:
        sug = registry.suggest_source(careers)
        key = "user-" + re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")[:50]
        db.ex("INSERT OR REPLACE INTO sources(key,kind,adapter,name,employer_id,config,enabled,priority,notes) VALUES(?,?,?,?,?,?,1,?,?)",
              (key, "ats", sug["adapter"], name, eid, json.dumps(sug["config"]), int(body.get("priority") or 2),
               "Added from the Employer Directory; use Test to confirm it finds listings."))
        db.ex("UPDATE employers SET platform=? WHERE id=?", (sug["adapter"], eid))
        out["source"] = {"key": key} | sug
    return out


@app.patch("/api/employers/{emp_id}")
def update_employer(emp_id: int, body: dict = Body(...), user=User):
    e = db.q1("SELECT * FROM employers WHERE id=?", (emp_id,))
    if not e:
        raise HTTPException(404)
    fields = {k: body[k] for k in ("priority", "sector", "city", "state", "notes") if k in body}
    if "careers_url" in body:
        fields["careers_url"] = _safe_url(body["careers_url"])
    if "aliases" in body:
        fields["aliases"] = json.dumps([str(a) for a in body["aliases"]][:15])
    if fields:
        fields["updated_at"] = db.now()
        db.ex(f"UPDATE employers SET {', '.join(f'{k}=?' for k in fields)} WHERE id=?", (*fields.values(), emp_id))
    if "priority" in body:
        db.ex("UPDATE sources SET priority=? WHERE employer_id=?", (int(body["priority"]), emp_id))
    if "monitoring" in body:
        db.ex("UPDATE sources SET enabled=? WHERE employer_id=?", (1 if body["monitoring"] else 0, emp_id))
    out = {"ok": True}
    if body.get("detect_source") and fields.get("careers_url"):
        # Employer moved to a new careers site / platform: point its source at the new URL.
        sug = registry.suggest_source(fields["careers_url"])
        note = "Careers URL changed in the Employer Directory; use Test to confirm it finds listings."
        own = db.q1("SELECT key FROM sources WHERE employer_id=? ORDER BY rowid LIMIT 1", (emp_id,))
        if own:
            key = own["key"]
            db.ex("UPDATE sources SET adapter=?, config=?, enabled=1, notes=?, last_status=NULL, last_error=NULL, "
                  "consecutive_failures=0 WHERE key=?", (sug["adapter"], json.dumps(sug["config"]), note, key))
        else:
            key = "user-" + re.sub(r"[^a-z0-9]+", "-", e["name"].lower()).strip("-")[:50]
            db.ex("INSERT OR REPLACE INTO sources(key,kind,adapter,name,employer_id,config,enabled,priority,notes) "
                  "VALUES(?,?,?,?,?,?,1,?,?)", (key, "ats", sug["adapter"], e["name"], emp_id, json.dumps(sug["config"]),
                                                 e["priority"] or 2, note))
        db.ex("UPDATE employers SET platform=? WHERE id=?", (sug["adapter"], emp_id))
        out["source"] = {"key": key} | sug
    return out


@app.delete("/api/employers/{emp_id}")
def delete_employer(emp_id: int, user=User):
    registry.remove_employer(emp_id)
    db.audit("employer_removed", {"id": emp_id}, user["id"])
    return {"ok": True}


@app.get("/api/employers/suggestions")
def employer_suggestions(user=User):
    """Employers that posted suitable vacancies (found via boards/aggregators) but are not in the directory."""
    rows = db.q("SELECT employer_name, employer_norm, COUNT(*) n, MAX(score) best, MIN(city) city, MIN(state) state, MIN(sector) sector "
                "FROM jobs WHERE relevance='candidate' AND employer_id IS NULL AND score >= 55 AND employer_norm != '' "
                "GROUP BY employer_norm ORDER BY n DESC, best DESC LIMIT 40")
    known = {r["name_norm"] for r in db.q("SELECT name_norm FROM employers")}
    return [dict(r) for r in rows if r["employer_norm"] not in known]


@app.get("/api/sources")
def sources(user=User):
    out = []
    for s in db.q("SELECT s.*, e.name employer FROM sources s LEFT JOIN employers e ON e.id=s.employer_id ORDER BY s.kind, s.priority, s.name"):
        d = dict(s)
        d["config"] = db.unj(d["config"], {})
        d["adapter_description"] = REGISTRY[d["adapter"]].description if d["adapter"] in REGISTRY else "unknown adapter"
        out.append(d)
    emps = employers(user)
    cov = {}
    for e in emps:
        cov[e["coverage"]["state"]] = cov.get(e["coverage"]["state"], 0) + 1
    return {"sources": out, "employer_coverage": cov, "limitations": registry.LIMITATIONS,
            "runs": runs(user)[:10]}


@app.patch("/api/sources/{key}")
def update_source(key: str, body: dict = Body(...), user=User):
    if not db.q1("SELECT 1 FROM sources WHERE key=?", (key,)):
        raise HTTPException(404)
    if "enabled" in body:
        db.ex("UPDATE sources SET enabled=? WHERE key=?", (1 if body["enabled"] else 0, key))
    if "priority" in body:
        db.ex("UPDATE sources SET priority=? WHERE key=?", (int(body["priority"]), key))
    if "config" in body and isinstance(body["config"], dict):
        db.ex("UPDATE sources SET config=? WHERE key=?", (json.dumps(body["config"]), key))
    return {"ok": True}


@app.post("/api/sources/{key}/test")
def test_source(key: str, user=User):
    s = db.q1("SELECT * FROM sources WHERE key=?", (key,))
    if not s or s["adapter"] not in REGISTRY:
        raise HTTPException(404)
    http = Http(min_interval=0.5)
    try:
        jobs = REGISTRY[s["adapter"]].fetch(db.unj(s["config"], {}) | {"_key": key, "queries_per_run": 1}, http)
        return {"ok": True, "count": len(jobs), "sample": [{"title": j.title, "location": j.location, "url": _safe_url(j.url)} for j in jobs[:8]]}
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "error": str(e)[:400]}
    finally:
        http.close()


# ============================================================================================ settings, secrets, profile
EDITABLE_SETTINGS = {
    "salary_min": float, "salary_max": float, "radius_preferred_miles": float, "radius_max_miles": float,
    "include_remote": bool, "min_score_visible": float, "w_experience": float, "w_trajectory": float,
    "w_qualifications": float, "w_salary": float, "w_geography": float, "ai_enabled": bool, "ai_eval_model": str,
    "ai_letter_model": str, "ai_letter_effort": str, "ai_monthly_budget_usd": float, "ai_daily_eval_limit": int,
    "ai_eval_min_prescore": float, "daily_scan_time": str, "incremental_hours": float, "incremental_enabled": bool,
    "digest_enabled": bool, "digest_to": str, "digest_min_score": float, "digest_frequency": str, "osrm_enabled": bool,
    "session_days": int, "trust_tailscale_header": bool,
}
RESCORE_KEYS = {"salary_min", "salary_max", "radius_preferred_miles", "radius_max_miles", "include_remote", "w_experience",
                "w_trajectory", "w_qualifications", "w_salary", "w_geography"}


@app.get("/api/settings")
def get_settings(user=User):
    s = db.all_settings()
    return {"settings": {k: s.get(k) for k in EDITABLE_SETTINGS}, "secrets": {k: bool(config.secret(k)) for k in config.SECRET_KEYS},
            "ai": ai.usage_summary(), "learned": feedback.summary(), "hide_reasons": feedback.HIDE_REASONS,
            "models": {"evaluation": ["claude-haiku-5-5", "claude-sonnet-5-5"], "letters": ["claude-opus-5-5", "claude-sonnet-5-5"]},
            "schedule": scheduler.next_runs()}


@app.put("/api/settings")
def put_settings(body: dict = Body(...), user=User):
    changed = []
    for k, v in body.items():
        if k not in EDITABLE_SETTINGS:
            continue
        typ = EDITABLE_SETTINGS[k]
        try:
            v = (bool(v) if typ is bool else typ(v))
        except (TypeError, ValueError):
            raise HTTPException(400, f"Invalid value for {k}")
        if k == "daily_scan_time" and not re.fullmatch(r"([01]\d|2[0-3]):[0-5]\d", v):
            raise HTTPException(400, "Scan time must be HH:MM")
        if k == "digest_frequency" and v not in ("daily", "weekdays", "weekly", "off"):
            raise HTTPException(400, "invalid frequency")
        if k == "ai_letter_effort" and v not in ("low", "medium", "high"):
            raise HTTPException(400, "invalid effort")
        db.set_setting(k, v)
        changed.append(k)
    db.audit("settings_changed", changed, user["id"])
    if RESCORE_KEYS & set(changed):
        pipeline.rescore_all()
    return {"ok": True, "changed": changed}


@app.put("/api/secrets")
def put_secrets(body: dict = Body(...), user=User):
    updates = {k: str(v).strip() for k, v in body.items() if k in config.SECRET_KEYS}
    config.save_secrets(updates)
    db.audit("secrets_changed", sorted(updates), user["id"])
    return {"ok": True, "secrets": {k: bool(config.secret(k)) for k in config.SECRET_KEYS}}


@app.delete("/api/preferences")
def reset_preferences(user=User):
    feedback.reset()
    pipeline.rescore_all()
    return {"ok": True}


@app.get("/api/profile")
def get_profile(user=User):
    return profile.public_view()


@app.put("/api/profile")
def put_profile(body: dict = Body(...), user=User):
    p = profile.load()
    for k in ("career_goal", "skills", "ai_profile", "style_notes", "letter_blocks", "not_held", "contact"):
        if k in body:
            p[k] = body[k]
    profile.save({k: v for k, v in p.items() if k != "_path"})
    db.audit("profile_changed", [k for k in body], user["id"])
    return {"ok": True}


# ============================================================================================ digest, AI usage
@app.get("/api/digest/preview")
def digest_preview(user=User):
    b = digest.build()
    return {"subject": b[0], "html": b[1], "items": len(b[2])} if b else {"subject": None, "html": None, "items": 0}


@app.post("/api/digest/send")
def digest_send(user=User):
    try:
        return {"result": digest.maybe_send(force=True)}
    except Exception as e:  # noqa: BLE001
        raise HTTPException(502, f"Sending failed: {e}") from e


@app.get("/api/ai/usage")
def ai_usage(user=User):
    return ai.usage_summary()


# ============================================================================================ export / delete
@app.get("/api/export")
def export_all(user=User):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        def dump(name, sql):
            z.writestr(name, json.dumps([dict(r) for r in db.q(sql)], indent=1, default=str))
        dump("jobs.json", "SELECT * FROM jobs WHERE relevance='candidate'")
        dump("applications.json", "SELECT * FROM applications")
        dump("cover_letters.json", "SELECT * FROM cover_letters")
        dump("employers.json", "SELECT * FROM employers")
        dump("sources.json", "SELECT * FROM sources")
        dump("feedback.json", "SELECT * FROM feedback")
        dump("status_history.json", "SELECT * FROM status_history")
        dump("settings.json", "SELECT * FROM settings")
        z.writestr("README.txt", "Job Finder export. API keys are not included. Generated " + db.now())
    db.audit("export", None, user["id"])
    buf.seek(0)
    return StreamingResponse(buf, media_type="application/zip",
                             headers={"Content-Disposition": f'attachment; filename="jobfinder-export-{date.today()}.zip"'})


@app.post("/api/data/delete")
def delete_data(body: dict = Body(...), user=User):
    if body.get("confirm") != "DELETE":
        raise HTTPException(400, 'Type DELETE to confirm')
    scope = body.get("scope", "jobs")
    with db.tx() as c:
        c.execute("DELETE FROM jobs")
        c.execute("DELETE FROM job_sources")
        c.execute("DELETE FROM cover_letters")
        c.execute("DELETE FROM notifications")
        c.execute("DELETE FROM ai_cache")
        if scope == "everything":
            c.execute("DELETE FROM applications")
            c.execute("DELETE FROM feedback")
            c.execute("DELETE FROM status_history")
            c.execute("DELETE FROM ai_usage")
    if scope == "everything":
        # The candidate's private profile (CV text, letters) and local database backups go too. Sign-in accounts and
        # API keys are kept so the app remains usable; delete the server to remove those.
        (config.PRIVATE_DIR / "profile.json").unlink(missing_ok=True)
        for f in (config.DATA_DIR / "backups").glob("jobfinder-*.db*"):
            f.unlink(missing_ok=True)
        profile.invalidate()
    db.audit("data_deleted", {"scope": scope}, user["id"])
    if scope != "everything":
        exclusions.seed_from_profile(profile.load())
    return {"ok": True}


@app.exception_handler(HTTPException)
async def http_exc(request: Request, exc: HTTPException):
    return JSONResponse({"error": exc.detail}, status_code=exc.status_code)
