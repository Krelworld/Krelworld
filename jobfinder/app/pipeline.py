"""The refresh pipeline.

For every enabled source:
  1. retrieve listings (one failing source never stops the others)
  2. normalise employer/title/location/salary
  3. merge duplicates across sources (source IDs, canonical URLs, requisition numbers, fingerprints, fuzzy title+text)
  4. check salary and geography eligibility
  5. check the application history (permanent exclusions / reposts) and hidden jobs
  6. score deterministically; 7. AI-evaluate new or changed candidates (cached, budgeted)
  8. revalidate previously seen listings; 9. distinguish confirmed, suspected and unverifiable expiry
 10. record per-source success/failure; the dashboard reads straight from the database.

Runs are serialised with a database lock + heartbeat, so a manual "Refresh now" during a scheduled scan simply
reports the scan already in progress instead of duplicating work.
"""
from __future__ import annotations

import logging
import re
import threading
import traceback
from datetime import date, datetime, timedelta, timezone

from . import ai, ai_eval, db, exclusions, feedback, geo, profile, salary, scoring
from .normalize import (canonical_url, clean_text, employer_matches, employer_norm, extract_requisition, fingerprint, jaccard,
                        shingles, text_hash, title_norm, token_set_similarity)
from .sources import REGISTRY, Http, RawJob, SourceError

log = logging.getLogger("jobfinder.pipeline")
SOURCE_RANK = {"ats": 3, "feed": 2, "board": 2, "aggregator": 1}
_run_thread: threading.Thread | None = None
_progress: dict = {}


# ============================================================================================ run control
def _now() -> datetime:
    return datetime.now(timezone.utc)


def active_run() -> dict | None:
    row = db.q1("SELECT * FROM runs WHERE status='running' ORDER BY id DESC LIMIT 1")
    if not row:
        return None
    hb = datetime.fromisoformat(row["heartbeat_at"] or row["started_at"])
    if _now() - hb > timedelta(minutes=20):
        db.ex("UPDATE runs SET status='abandoned', finished_at=? WHERE id=?", (db.now(), row["id"]))
        return None
    return dict(row) | {"progress": _progress.get(row["id"])}


def start_async(kind: str = "manual", only: list[str] | None = None) -> dict:
    global _run_thread
    cur = active_run()
    if cur:
        return {"started": False, "run": cur, "message": "A refresh is already in progress."}
    _run_thread = threading.Thread(target=run, kwargs={"kind": kind, "only": only}, daemon=True, name=f"refresh-{kind}")
    _run_thread.start()
    return {"started": True, "message": "Refresh started."}


def run(kind: str = "scheduled", only: list[str] | None = None) -> int | None:
    with db.tx() as c:
        if c.execute("SELECT 1 FROM runs WHERE status='running' AND heartbeat_at > ?",
                     ((_now() - timedelta(minutes=20)).replace(microsecond=0).isoformat(),)).fetchone():
            return None
        run_id = c.execute("INSERT INTO runs(kind,started_at,heartbeat_at,status) VALUES(?,?,?,'running')",
                           (kind, db.now(), db.now())).lastrowid
    stats = {"sources_ok": 0, "sources_failed": 0, "fetched": 0, "new": 0, "candidates_new": 0, "ai_evaluated": 0,
             "expired": 0, "suspected": 0, "errors": []}
    http = Http(min_interval=1.0)
    try:
        exclusions.seed_from_profile(profile.load())
        ctx = Context(run_id, http)
        q = "SELECT * FROM sources WHERE enabled=1"
        if kind == "incremental":
            q += " AND priority=1 AND kind='ats'"
        srcs = [dict(r) for r in db.q(q + " ORDER BY priority, key")]
        if only:
            srcs = [s for s in srcs if s["key"] in only]
        for i, src in enumerate(srcs):
            _progress[run_id] = {"step": "sources", "done": i, "total": len(srcs), "current": src["name"]}
            db.ex("UPDATE runs SET heartbeat_at=? WHERE id=?", (db.now(), run_id))
            ok = run_source(ctx, src, stats)
            stats["sources_ok" if ok else "sources_failed"] += 1
        _progress[run_id] = {"step": "evaluating"}
        stats["ai_evaluated"] = ai_pass(run_id)
        _progress[run_id] = {"step": "revalidating"}
        if kind != "incremental":
            e, s = revalidate(ctx)
            stats["expired"], stats["suspected"] = e, s
        rescore_all()
        status = "ok" if stats["sources_failed"] == 0 else "partial"
        db.ex("UPDATE runs SET status=?, finished_at=?, stats=? WHERE id=?", (status, db.now(), db.j(stats), run_id))
        if kind == "scheduled":
            try:
                from . import digest
                digest.maybe_send()
            except Exception as e:  # noqa: BLE001 – a digest failure must never fail the run
                log.warning("digest failed: %s", e)
        return run_id
    except Exception as e:  # noqa: BLE001
        log.exception("run failed")
        db.ex("UPDATE runs SET status='failed', finished_at=?, stats=?, error=? WHERE id=?",
              (db.now(), db.j(stats), f"{e}\n{traceback.format_exc()[-2000:]}", run_id))
        return run_id
    finally:
        http.close()
        _progress.pop(run_id, None)


class Context:
    def __init__(self, run_id: int, http: Http):
        self.run_id, self.http = run_id, http
        self.settings = db.all_settings()
        self.apps = exclusions._apps()
        self.edu_years = profile.years_in("education")
        self.total_years = profile.total_years()
        self.employers = {r["id"]: dict(r) for r in db.q("SELECT * FROM employers")}
        self.pref_model = feedback.model()
        self.started = db.now()
        self.throttled: dict[str, int] = {}   # source key -> "slow down" (HTTP 429) answers seen this run


def run_source(ctx: Context, src: dict, stats: dict) -> bool:
    adapter = REGISTRY.get(src["adapter"])
    cfg = db.unj(src["config"], {}) | {"_key": src["key"]}
    emp = ctx.employers.get(src["employer_id"]) if src["employer_id"] else None
    if emp:
        cfg.setdefault("employer", emp["name"])
    started = db.now()
    fetched = relevant = new = 0
    try:
        if not adapter:
            raise SourceError(f"unknown adapter {src['adapter']}")
        raws = adapter.fetch(cfg, ctx.http)
        fetched = len(raws)
        for n, raw in enumerate(raws):
            if n % 25 == 0:
                db.ex("UPDATE runs SET heartbeat_at=? WHERE id=?", (db.now(), ctx.run_id))
            raw.source_key = src["key"]
            if emp:
                raw.employer = raw.employer or emp["name"]
                raw.employer_id = emp["id"]
                raw.sector_hint = raw.sector_hint or emp["sector"]
                raw.default_city = f"{emp['city']}, {emp['state']}" if emp.get("city") else None
            try:
                res = process(ctx, raw, src, adapter)
            except Exception as e:  # noqa: BLE001 – one bad listing must not abort the source
                log.warning("listing failed %s %s: %s", src["key"], raw.url, e)
                continue
            relevant += res in ("new_candidate", "updated_candidate")
            new += res in ("new_candidate", "new_screened")
            stats["candidates_new"] += res == "new_candidate"
        stats["fetched"] += fetched
        stats["new"] += new
        db.ex("UPDATE sources SET last_run_at=?, last_success_at=?, last_status='ok', last_error=NULL, last_count=?, "
              "last_relevant=?, consecutive_failures=0, verified_at=COALESCE(verified_at, ?) WHERE key=?",
              (started, db.now(), fetched, relevant, db.now(), src["key"]))
        db.ex("INSERT INTO source_runs(run_id,source_key,started_at,finished_at,status,fetched,relevant,new) VALUES(?,?,?,?,?,?,?,?)",
              (ctx.run_id, src["key"], started, db.now(), "ok", fetched, relevant, new))
        return True
    except Exception as e:  # noqa: BLE001
        msg = str(e)[:500]
        status = "not_configured" if msg.startswith("not configured") else "error"
        stats["errors"].append(f"{src['name']}: {msg}")
        db.ex("UPDATE sources SET last_run_at=?, last_status=?, last_error=?, consecutive_failures=consecutive_failures+? WHERE key=?",
              (started, status, msg, 0 if status == "not_configured" else 1, src["key"]))
        db.ex("INSERT INTO source_runs(run_id,source_key,started_at,finished_at,status,fetched,relevant,new,error) "
              "VALUES(?,?,?,?,?,?,?,?,?)", (ctx.run_id, src["key"], started, db.now(), status, fetched, relevant, new, msg))
        return status == "not_configured"


# ============================================================================================ per-listing processing
def process(ctx: Context, raw: RawJob, src: dict, adapter) -> str:
    raw.title = clean_text(raw.title)
    if not raw.title or not raw.url:
        return "skip"
    link = db.q1("SELECT job_id FROM job_sources WHERE source_key=? AND external_id=?", (src["key"], raw.external_id))
    if link:
        job = db.q1("SELECT * FROM jobs WHERE id=?", (link["job_id"],))
        db.ex("UPDATE job_sources SET last_seen_at=?, url=? WHERE source_key=? AND external_id=?",
              (db.now(), raw.url, src["key"], raw.external_id))
        if job is None:
            return "skip"
        updates = {"last_seen_at": db.now(), "last_verified_at": db.now(), "missed_runs": 0}
        if job["verification_status"] != "active":
            updates["verification_status"] = "active"
        if job["relevance"] == "candidate" and not job["description"] and adapter and adapter.detail and raw.needs_detail:
            _detail(ctx, raw, adapter)
            if raw.description:
                updates["description"] = raw.description
        _update(job["id"], updates)
        if "description" in updates:
            rescore(job["id"], ctx=ctx)
        return "updated_candidate" if job["relevance"] == "candidate" else "seen"

    # ---- new to this source: cheap screening first (no extra requests for irrelevant titles)
    ok, why = scoring.screen_title(raw.title)
    loc = _location(raw)
    far = loc["distance"] is not None and loc["distance"] > float(ctx.settings["radius_max_miles"]) + 15 and not loc["remote"]
    if not ok or far:
        jid = _insert_minimal(raw, src, "screened_out", why or f"outside area ({loc['distance']} mi)", loc)
        return "new_screened"
    if raw.needs_detail and adapter and adapter.detail:
        _detail(ctx, raw, adapter)
    if raw.extra.get("gone"):
        return "skip"
    # ---- cross-source duplicate?
    existing = find_duplicate(raw, loc)
    if existing:
        merge(existing, raw, src, loc)
        rescore(existing, ctx=ctx)
        return "updated_candidate"
    jid = insert_job(raw, src, loc)
    rescore(jid, ctx=ctx)
    return "new_candidate"


THROTTLE_LIMIT = 3


def _detail(ctx: Context, raw: RawJob, adapter) -> None:
    """Fetch the full posting. After repeated HTTP 429 answers from a source, stop asking it for the rest of the run;
    those listings are stored without a description and completed on a later run."""
    key = raw.source_key or ""
    if ctx.throttled.get(key, 0) >= THROTTLE_LIMIT:
        return
    try:
        adapter.detail(raw, ctx.http)
    except Exception as e:  # noqa: BLE001
        log.info("detail failed for %s: %s", raw.url, e)
        if "429" in str(e):
            ctx.throttled[key] = ctx.throttled.get(key, 0) + 1
            if ctx.throttled[key] == THROTTLE_LIMIT:
                log.warning("source %s is rate-limiting us; skipping further detail pages this run", key)


def _location(raw: RawJob) -> dict:
    text = raw.location or ""
    p = geo.parse_location(text)
    if p["lat"] is None and raw.extra.get("lat") and raw.extra.get("lon"):
        try:
            p.update(lat=float(raw.extra["lat"]), lon=float(raw.extra["lon"]), confidence="coordinates")
        except (TypeError, ValueError):
            pass
    # Fall back to the employer's address only when the listing does not name a place elsewhere.
    if p["lat"] is None and raw.default_city and not (p["state"] and p["state"] not in ("RI", "MA")):
        d = geo.parse_location(raw.default_city)
        if d["lat"] is not None:
            p.update(city=d["city"], state=d["state"], lat=d["lat"], lon=d["lon"], confidence="employer_default")
    if raw.remote:
        p["remote"] = True
    if raw.hybrid:
        p["hybrid"] = True
    desc = (raw.description or "")[:6000]
    if not p["hybrid"] and re.search(r"\bhybrid (work|schedule|position|role|arrangement)\b", desc, re.I):
        p["hybrid"] = True
    if not p["remote"] and re.search(r"\b(fully remote|100% remote|remote position|work from home position)\b", desc, re.I):
        p["remote"] = True
    p["distance"] = geo.distance_from_centre(p["lat"], p["lon"])
    if p["state"] and p["lat"] is None and p["state"] not in ("RI", "MA", "CT"):
        p["distance"] = 999.0
    return p


def _insert_minimal(raw: RawJob, src: dict, relevance: str, reason: str, loc: dict) -> int:
    with db.tx() as c:
        jid = c.execute(
            "INSERT INTO jobs(fingerprint,title,title_norm,employer_name,employer_norm,employer_id,canonical_url,apply_url,location_raw,"
            "city,state,lat,lon,distance_miles,first_seen_at,last_seen_at,last_verified_at,relevance,flags,date_posted,updated_at) "
            "VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (fingerprint(raw.employer, raw.title, loc["city"]), raw.title, title_norm(raw.title), raw.employer,
             employer_norm(raw.employer), raw.employer_id, canonical_url(raw.url), raw.apply_url or raw.url, raw.location,
             loc["city"], loc["state"], loc["lat"], loc["lon"], loc["distance"], db.now(), db.now(), db.now(), relevance,
             db.j([f"screen:{reason}"]), raw.date_posted, db.now())).lastrowid
        c.execute("INSERT OR IGNORE INTO job_sources(job_id,source_key,external_id,url,title,first_seen_at,last_seen_at) VALUES(?,?,?,?,?,?,?)",
                  (jid, src["key"], raw.external_id, raw.url, raw.title, db.now(), db.now()))
    return jid


def find_duplicate(raw: RawJob, loc: dict) -> int | None:
    urls = {canonical_url(raw.url), canonical_url(raw.apply_url)} | {canonical_url(u) for u in raw.extra.get("alt_urls") or []}
    urls.discard("")
    for u in urls:
        r = db.q1("SELECT id FROM jobs WHERE canonical_url=? AND relevance='candidate'", (u,)) or \
            db.q1("SELECT js.job_id id FROM job_sources js JOIN jobs j ON j.id=js.job_id WHERE js.url=? AND j.relevance='candidate'", (u,))
        if r:
            return r["id"]
    emp, tn = employer_norm(raw.employer), title_norm(raw.title)
    req = raw.requisition_id or extract_requisition(raw.title, raw.description[:3000] if raw.description else None)
    if req and emp:
        r = db.q1("SELECT id FROM jobs WHERE employer_norm=? AND requisition_id=? AND relevance='candidate'", (emp, req))
        if r:
            return r["id"]
    fp = fingerprint(raw.employer, raw.title, loc["city"])
    r = db.q1("SELECT id FROM jobs WHERE fingerprint=? AND relevance='candidate' AND verification_status!='expired' "
              "ORDER BY id LIMIT 1", (fp,))
    if r:
        return r["id"]
    # fuzzy: same organisation, near-identical title, compatible location, similar text when both have text
    sh = shingles(raw.description) if raw.description else None
    cands = db.q("SELECT id, employer_norm, title_norm, city, description FROM jobs WHERE relevance='candidate' AND "
                 "verification_status!='expired' AND title_norm LIKE ?", (f"%{tn.split(' ')[-1] if tn else ''}%",))
    for c in cands:
        if not employer_matches(emp, c["employer_norm"]) and not _emp_loose(emp, c["employer_norm"]):
            continue
        if token_set_similarity(tn, c["title_norm"] or "") < 0.85:
            continue
        if loc["city"] and c["city"] and loc["city"] != c["city"]:
            continue
        if sh and c["description"]:
            if jaccard(sh, shingles(c["description"])) < 0.25 and len(raw.description) > 400 and len(c["description"]) > 400:
                continue
        return c["id"]
    return None


def _emp_loose(a: str, b: str) -> bool:
    """Aggregators often truncate or decorate employer names ('Brown University' vs 'Brown University - Providence')."""
    if not a or not b:
        return False
    ta, tb = a.split(), b.split()
    n = min(len(ta), len(tb))
    return n >= 2 and ta[:n] == tb[:n] and abs(len(ta) - len(tb)) <= 2 and not {"health", "medical", "hospital"} & (set(ta) ^ set(tb))


def insert_job(raw: RawJob, src: dict, loc: dict) -> int:
    req = raw.requisition_id or extract_requisition(raw.title, (raw.description or "")[:3000])
    prov = {"listing": {"source": src["key"], "name": src["name"], "kind": src["kind"]}}
    if raw.date_posted:
        prov["date_posted"] = src["name"]
    if raw.deadline:
        prov["deadline"] = src["name"]
    with db.tx() as c:
        jid = c.execute(
            "INSERT INTO jobs(fingerprint,title,title_norm,employer_name,employer_norm,employer_id,requisition_id,canonical_url,apply_url,"
            "location_raw,city,state,lat,lon,location_confidence,distance_miles,description,description_hash,date_posted,deadline,"
            "first_seen_at,last_seen_at,last_verified_at,verification_status,relevance,employment_type,provenance,updated_at,"
            "salary_text,user_status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'active','candidate',?,?,?,?,'new')",
            (fingerprint(raw.employer, raw.title, loc["city"]), raw.title, title_norm(raw.title), raw.employer, employer_norm(raw.employer),
             raw.employer_id, req, canonical_url(raw.url), raw.apply_url or raw.url, raw.location, loc["city"], loc["state"], loc["lat"],
             loc["lon"], loc["confidence"], loc["distance"], raw.description, text_hash(raw.description), raw.date_posted,
             _sane_deadline(raw.deadline), db.now(), db.now(), db.now(), raw.employment_type, db.j(prov), db.now(),
             raw.salary_text)).lastrowid
        c.execute("INSERT OR IGNORE INTO job_sources(job_id,source_key,external_id,url,title,first_seen_at,last_seen_at) VALUES(?,?,?,?,?,?,?)",
                  (jid, src["key"], raw.external_id, raw.url, raw.title, db.now(), db.now()))
    _store_raw_salary(jid, raw, src)
    _store_arrangement(jid, loc)
    return jid


def _sane_deadline(d: str | None) -> str | None:
    if not d:
        return None
    try:
        dd = date.fromisoformat(d[:10])
    except ValueError:
        return None
    return d[:10] if date.today() - timedelta(days=365) < dd < date.today() + timedelta(days=400) else None


def _store_raw_salary(jid: int, raw: RawJob, src: dict) -> None:
    """Keep structured salary data supplied by a source (with provenance) in the jobs row."""
    if raw.salary_min or raw.salary_max:
        prov = db.unj(db.q1("SELECT provenance FROM jobs WHERE id=?", (jid,))["provenance"], {})
        prov["salary"] = {"source": raw.salary_source_label or src["name"], "estimate": bool(raw.salary_is_estimate),
                          "min": raw.salary_min, "max": raw.salary_max, "period": raw.salary_period}
        _update(jid, {"provenance": db.j(prov)})
    elif raw.salary_text:
        prov = db.unj(db.q1("SELECT provenance FROM jobs WHERE id=?", (jid,))["provenance"], {})
        prov["salary_text"] = {"source": raw.salary_source_label or src["name"], "text": raw.salary_text[:300]}
        _update(jid, {"provenance": db.j(prov), "salary_text": raw.salary_text[:300]})


def _store_arrangement(jid: int, loc: dict) -> None:
    wa = "remote" if loc["remote"] and not loc["hybrid"] else "hybrid" if loc["hybrid"] else "on_site"
    _update(jid, {"work_arrangement": wa})


def merge(job_id: int, raw: RawJob, src: dict, loc: dict) -> None:
    job = dict(db.q1("SELECT * FROM jobs WHERE id=?", (job_id,)))
    prov = db.unj(job["provenance"], {})
    cur_rank = SOURCE_RANK.get((prov.get("listing") or {}).get("kind"), 1)
    new_rank = SOURCE_RANK.get(src["kind"], 1)
    upd: dict = {"last_seen_at": db.now(), "last_verified_at": db.now(), "missed_runs": 0, "verification_status": "active"}
    better = new_rank > cur_rank
    if better:
        # Official employer source wins: its URL becomes the apply link, alternatives remain in job_sources.
        upd.update(canonical_url=canonical_url(raw.url), apply_url=raw.apply_url or raw.url, title=raw.title,
                   title_norm=title_norm(raw.title))
        prov["listing"] = {"source": src["key"], "name": src["name"], "kind": src["kind"]}
        if raw.employer_id:
            upd.update(employer_id=raw.employer_id, employer_name=raw.employer, employer_norm=employer_norm(raw.employer))
    if raw.description and (better or len(raw.description) > len(job["description"] or "") * 1.3):
        upd.update(description=raw.description, description_hash=text_hash(raw.description))
    for f in ("date_posted", "deadline", "employment_type", "requisition_id"):
        v = getattr(raw, f, None)
        if f == "deadline":
            v = _sane_deadline(v)
        if v and (not job[f] or (better and f != "date_posted")):
            upd[f] = v
            if f in ("date_posted", "deadline"):
                prov[f] = src["name"]
    if loc["lat"] is not None and (job["lat"] is None or (better and loc["confidence"] in ("zip", "city", "coordinates"))):
        upd.update(city=loc["city"], state=loc["state"], lat=loc["lat"], lon=loc["lon"], distance_miles=loc["distance"],
                   location_raw=raw.location or job["location_raw"], location_confidence=loc["confidence"])
    upd["provenance"] = db.j(prov)
    _update(job_id, upd)
    if raw.salary_min or raw.salary_max or raw.salary_text:
        has_official = "salary" in prov and not prov["salary"].get("estimate")
        if better or not (has_official or job["salary_text"]):
            _store_raw_salary(job_id, raw, src)
    db.ex("INSERT OR IGNORE INTO job_sources(job_id,source_key,external_id,url,title,first_seen_at,last_seen_at) VALUES(?,?,?,?,?,?,?)",
          (job_id, src["key"], raw.external_id, raw.url, raw.title, db.now(), db.now()))


def _update(job_id: int, fields: dict) -> None:
    if not fields:
        return
    fields = dict(fields, updated_at=db.now())
    cols = ", ".join(f"{k}=?" for k in fields)
    db.ex(f"UPDATE jobs SET {cols} WHERE id=?", (*fields.values(), job_id))


# ============================================================================================ scoring
SALARY_LINE = re.compile(r"(salary|pay (range|rate|grade)|hiring range|compensation|wage|hourly rate|rate of pay|starting|"
                         r"annual(ly)?|per (hour|year|annum))", re.I)


def resolve_salary(job: dict) -> dict:
    """Decide the salary to display and its status, in priority order:
    structured salary from the employer's own listing > salary text in the listing > official pay scale for a stated grade >
    third-party/listing-derived structured data > class-title estimate > unknown."""
    prov = db.unj(job.get("provenance"), {})
    desc = job.get("description") or ""
    hours = salary.detect_hours(desc) or (db.unj(job.get("ai_eval")) or {}).get("extracted", {}).get("hours_per_week")
    text = job.get("salary_text") or ""
    if not text:
        for line in desc.split("\n"):
            if "$" in line and SALARY_LINE.search(line):
                text = line.strip()[:300]
                break
    if not text:
        ev = db.unj(job.get("ai_eval")) or {}
        text = (ev.get("extracted") or {}).get("salary_text") or ""
    parsed = salary.parse_salary_text(text, hours) if text else None
    if parsed and parsed["commission"] and re.search(r"\bOTE\b|on[- ]target|including commission|total (earning|compensation)",
                                                     text, re.I):
        return {"status": "unknown", "text": text, "note": "Advertised figure includes commission; base salary not stated."}
    s = prov.get("salary") or {}
    if parsed and not s.get("estimate"):
        return {"status": "advertised", "min": parsed["annual_min"], "max": parsed["annual_max"], "text": text, "hours": hours,
                "note": parsed["note"], "raw": parsed, "source": (prov.get("salary_text") or {}).get("source") or "listing text"}
    ps = salary.lookup_pay_scale(job.get("employer_name") or "", job.get("title") or "", desc + "\n" + text)
    if ps and ps["kind"] == "pay_scale":
        return {"status": "pay_scale", "min": ps["annual_min"], "max": ps["annual_max"], "text": text or f"Grade {ps['grade']}",
                "note": ps["note"], "source": ps.get("source_url"), "hours": ps.get("hours")}
    if s.get("min") or s.get("max"):
        lo = salary.annualise(s.get("min") or s.get("max"), s.get("period") or "year", hours)
        hi = salary.annualise(s.get("max") or s.get("min"), s.get("period") or "year", hours)
        if lo and lo > 5000:
            return {"status": "estimated" if s.get("estimate") else "advertised", "min": lo, "max": hi,
                    "text": text or None, "source": s.get("source"),
                    "note": ("Third-party salary estimate – not stated by the employer." if s.get("estimate") else
                             f"Salary as reported by {s.get('source')}.")}
    if parsed:
        return {"status": "advertised", "min": parsed["annual_min"], "max": parsed["annual_max"], "text": text, "note": parsed["note"],
                "source": (prov.get("salary_text") or {}).get("source") or "listing text"}
    if ps:
        return {"status": "estimated", "min": ps["annual_min"], "max": ps["annual_max"], "text": None, "note": ps["note"],
                "source": ps.get("source_url")}
    return {"status": "unknown", "text": text or None, "note": None}


def rescore(job_id: int, ctx: Context | None = None, pref_model: dict | None = None) -> None:
    row = db.q1("SELECT * FROM jobs WHERE id=?", (job_id,))
    if not row or row["relevance"] != "candidate":
        return
    job = dict(row)
    if job["location_raw"] and (job["distance_miles"] is None or job["location_confidence"] in ("employer_default", "none")):
        # Re-read the listing's own location with the current parser (gazetteer and rules improve over time).
        g = geo.parse_location(job["location_raw"])
        if g["lat"] is not None:
            d = geo.distance_from_centre(g["lat"], g["lon"])
            upd = {"state": g["state"], "city": g["city"], "lat": g["lat"], "lon": g["lon"],
                   "location_confidence": g["confidence"], "distance_miles": d}
            dr = geo.drive_info(g["lat"], g["lon"])
            upd |= {"drive_miles": dr.get("miles"), "drive_minutes": dr.get("minutes"), "drive_source": dr.get("source")}
            _update(job_id, upd)
            job.update(upd)
        elif g["state"] and g["state"] not in ("RI", "MA"):
            upd = {"state": g["state"], "city": g["city"], "lat": g["lat"], "lon": g["lon"],
                   "location_confidence": g["confidence"],
                   "distance_miles": geo.distance_from_centre(g["lat"], g["lon"]) if g["lat"] is not None else
                   (None if g["state"] == "CT" else 999.0), "drive_miles": None, "drive_minutes": None}
            _update(job_id, upd)
            job.update(upd)
    s = ctx.settings if ctx else db.all_settings()
    edu_years = ctx.edu_years if ctx else profile.years_in("education")
    total_years = ctx.total_years if ctx else profile.total_years()
    apps = ctx.apps if ctx else None
    emp_sector = None
    if job["employer_id"]:
        e = db.q1("SELECT sector FROM employers WHERE id=?", (job["employer_id"],))
        emp_sector = e["sector"] if e else None

    a = scoring.assess(job["title"], job["employer_name"] or "", job["description"] or "", emp_sector, edu_years, total_years)
    if a.relevance == "screened_out":
        _update(job_id, {"relevance": "screened_out", "flags": db.j([f"screen:{a.screen_reason}"])})
        return
    ev = db.unj(job["ai_eval"])
    if ev and job["ai_eval_hash"] != (job["description_hash"] or ""):
        ev = None  # stale evaluation (description changed)
    if ev and not ev.get("is_job_posting", True):
        a.flags.append("not_a_listing")

    # ---- salary
    sal = resolve_salary(job)
    smin, smax = float(s["salary_min"]), float(s["salary_max"])
    cat = salary.classify(sal.get("min"), sal.get("max"), sal["status"], smin, smax)
    sal_score = salary.salary_score(cat, sal.get("min"), sal.get("max"), sal["status"], smin, smax)

    # ---- geography
    remote = job["work_arrangement"] == "remote"
    dist = job["distance_miles"]
    drive = {"miles": job["drive_miles"], "minutes": job["drive_minutes"], "source": job["drive_source"]}
    if job["lat"] is not None and dist is not None and dist <= float(s["radius_max_miles"]) + 5 and job["drive_miles"] is None:
        try:
            drive = geo.drive_info(job["lat"], job["lon"])
        except Exception:  # noqa: BLE001
            pass
    geo_score = scoring.geo_score(dist, remote, float(s["radius_preferred_miles"]), float(s["radius_max_miles"]))

    # ---- employment type
    et = (job["employment_type"] or (ev or {}).get("extracted", {}).get("employment_type") or "").lower().replace("_", " ")
    part_time = "part" in et
    temporary = bool(re.search(r"temporar|contract|seasonal|long[- ]term sub|\bLTS\b|interim", (et + " " + job["title"]), re.I))

    sub = {"experience": a.exp_score, "trajectory": a.traj_score, "qualifications": a.qual_score,
           "salary": sal_score, "geography": geo_score}
    sub = ai_eval.blend(sub, ev)
    weights = {"experience": s["w_experience"], "trajectory": s["w_trajectory"], "qualifications": s["w_qualifications"],
               "salary": s["w_salary"], "geography": s["w_geography"]}
    base = scoring.combine(sub, weights)
    prescore = base
    adj, adj_notes = feedback.adjustment(job | {"flags": a.flags, "role_family": a.family, "sector": a.sector},
                                         pref_model if pref_model is not None else (ctx.pref_model if ctx else None))
    penalty = (8 if part_time else 0) + (6 if temporary else 0)
    final = max(0, min(100, round(base + adj - penalty, 1)))
    # Genuine barriers keep a listing out of the main ranking regardless of other strengths.
    if any(f.startswith("barrier:") for f in a.flags) or (ev and ev.get("genuine_barriers")):
        final = min(final, 49)
    if "not_a_listing" in a.flags:
        final = min(final, 30)

    # ---- eligibility category
    if job["excluded_by"]:
        elig = "excluded_applied"
    else:
        kind_ex, app_id = exclusions.match(job, apps)
        if kind_ex == "excluded":
            elig = "excluded_applied"
            _update(job_id, {"excluded_by": app_id})
        elif kind_ex == "reposted":
            elig = "reposted"
            _update(job_id, {"reposted_of": app_id})
        elif remote and not job["city"]:
            elig = "remote"
        elif dist is not None and dist > float(s["radius_max_miles"]) and not remote:
            elig = "too_far"
        elif remote and dist is not None and dist > float(s["radius_max_miles"]):
            elig = "remote"
        elif cat in ("below_range", "above_range"):
            elig = cat
        else:
            elig = cat
    if elig not in ("excluded_applied",) and job["excluded_by"] is None and job["reposted_of"] and elig != "reposted":
        _update(job_id, {"reposted_of": None})

    # ---- explanations
    reasons = list((ev or {}).get("reasons") or a.reasons)
    gaps = list((ev or {}).get("weaknesses") or [])
    for g in a.gaps:
        if not any(g[:30].lower() in x.lower() for x in gaps):
            gaps.append(g)
    if sal["status"] in ("advertised", "pay_scale") and cat == "eligible":
        reasons.append(f"Salary {_money(sal.get('min'))}–{_money(sal.get('max'))} is within the target range.")
    elif cat == "conditional_salary":
        gaps.append(f"Salary range starts below $60k ({_money(sal.get('min'))}–{_money(sal.get('max'))}); the offer would need to be "
                    "at or above $60k.")
    elif sal["status"] == "unknown":
        gaps.append("Salary not disclosed.")
    if part_time:
        gaps.append("Part-time position.")
    if temporary:
        gaps.append("Temporary / fixed-term position.")
    if dist is not None and dist > float(s["radius_preferred_miles"]) and not remote:
        gaps.append(f"About {dist:.0f} miles from Providence (beyond the preferred 25).")

    family = (ev or {}).get("role_family") or a.family
    sector = (ev or {}).get("sector") if (ev or {}).get("sector") not in (None, "other") else a.sector
    deadline = job["deadline"] or (ev or {}).get("extracted", {}).get("deadline")
    flags = a.flags + (["part_time"] if part_time else []) + (["temporary"] if temporary else [])
    if 50 <= final < 60 or "too_senior" in flags:
        flags.append("stretch")
    upd = {
        "role_family": family, "sector": sector, "eligibility": elig, "score": final, "prescore": prescore,
        "score_breakdown": db.j({"sub": sub, "weights": weights, "base": base, "learned": adj, "learned_notes": adj_notes,
                                 "penalty": penalty, "ai": bool(ev), "classification": scoring.classify_score(final)}),
        "reasons": db.j(reasons[:6]), "gaps": db.j(gaps[:6]), "qualifications": db.j(a.qualifications), "flags": db.j(flags),
        "salary_status": sal["status"], "salary_annual_min": sal.get("min"), "salary_annual_max": sal.get("max"),
        "salary_note": sal.get("note"), "hours_per_week": sal.get("hours"),
        "drive_miles": drive.get("miles"), "drive_minutes": drive.get("minutes"), "drive_source": drive.get("source"),
        "deadline": deadline, "summary": (ev or {}).get("role_summary") or _summary(job["description"]),
    }
    if job["salary_text"] is None and sal.get("text"):
        upd["salary_text"] = sal["text"]
    if ev and (ev.get("extracted") or {}).get("work_arrangement") in ("hybrid", "remote") and job["work_arrangement"] == "on_site":
        upd["work_arrangement"] = ev["extracted"]["work_arrangement"]
    _update(job_id, upd)


def _money(v) -> str:
    return f"${v:,.0f}" if v else "?"


def _summary(desc: str | None) -> str:
    if not desc:
        return ""
    paras = [p.strip() for p in desc.split("\n") if len(p.strip()) > 80 and not p.strip().endswith(":")]
    s = paras[0] if paras else desc[:400]
    return s[:400] + ("…" if len(s) > 400 else "")


def rescore_all() -> int:
    m = feedback.model()
    ids = [r["id"] for r in db.q("SELECT id FROM jobs WHERE relevance='candidate' AND verification_status!='expired'")]
    ctx_settings = db.all_settings()

    class _C:  # lightweight context for bulk rescoring
        settings = ctx_settings
        apps = exclusions._apps()
        edu_years = profile.years_in("education")
        total_years = profile.total_years()
        pref_model = m
    for i in ids:
        rescore(i, ctx=_C)  # type: ignore[arg-type]
    return len(ids)


# ============================================================================================ AI pass
def ai_pass(run_id: int | None = None) -> int:
    if not ai.available():
        return 0
    s = db.all_settings()
    rows = db.q("SELECT * FROM jobs WHERE relevance='candidate' AND verification_status!='expired' AND hidden=0 AND excluded_by IS NULL "
                "AND eligibility NOT IN ('too_far','below_range','above_range','excluded_applied') AND prescore >= ? "
                "AND (ai_eval_hash IS NULL OR ai_eval_hash != COALESCE(description_hash,'')) ORDER BY prescore DESC LIMIT ?",
                (float(s["ai_eval_min_prescore"]), int(s["ai_daily_eval_limit"])))
    n = 0
    for r in rows:
        if run_id:
            _progress[run_id] = {"step": "evaluating", "done": n, "total": len(rows)}
        job = dict(r)
        if len(job.get("description") or "") < 150:
            continue  # nothing substantive to evaluate; deterministic scoring stands
        try:
            ev = ai_eval.evaluate(job)
        except ai.AIUnavailable as e:
            log.info("AI evaluation stopped: %s", e)
            break
        _update(job["id"], {"ai_eval": db.j(ev), "ai_eval_hash": job["description_hash"] or ""})
        rescore(job["id"])
        n += 1
    return n


# ============================================================================================ revalidation
def revalidate(ctx: Context) -> tuple[int, int]:
    """Expiry logic that never deletes a listing because a website was temporarily down.

    * Seen this run by any source                      -> active
    * Every linked ATS/feed source ran OK and did not list it -> missed_runs += 1; 1 = suspected_expired, 2+ = expired
    * Any linked source failed this run                -> verify_failed (kept visible)
    * Only aggregator sources (rotating queries)        -> check the URL directly every few days; HTTP 404/410 = expired;
                                                           unseen for 45 days = suspected_expired
    * Deadline passed                                   -> expired
    """
    expired = suspected = 0
    run_srcs = {r["source_key"]: r["status"] for r in db.q("SELECT source_key, status FROM source_runs WHERE run_id=?", (ctx.run_id,))}
    kinds = {r["key"]: r["kind"] for r in db.q("SELECT key, kind FROM sources")}
    today = date.today().isoformat()
    jobs = db.q("SELECT id, last_seen_at, deadline, verification_status, missed_runs, apply_url, canonical_url, last_verified_at "
                "FROM jobs WHERE relevance='candidate' AND verification_status!='expired'")
    url_checks = 0
    for j in jobs:
        if j["deadline"] and j["deadline"] < today:
            _update(j["id"], {"verification_status": "expired"})
            expired += 1
            continue
        if j["last_seen_at"] >= ctx.started:
            continue
        links = db.q("SELECT source_key FROM job_sources WHERE job_id=?", (j["id"],))
        direct = [l["source_key"] for l in links if kinds.get(l["source_key"]) in ("ats", "feed")]
        if direct:
            statuses = [run_srcs.get(k) for k in direct]
            if any(st == "error" for st in statuses):
                _update(j["id"], {"verification_status": "verify_failed"})
            elif all(st == "ok" for st in statuses):
                missed = (j["missed_runs"] or 0) + 1
                st = "expired" if missed >= 2 else "suspected_expired"
                _update(j["id"], {"missed_runs": missed, "verification_status": st})
                expired += st == "expired"
                suspected += st == "suspected_expired"
            continue
        # aggregator-only listings
        last_checked = j["last_verified_at"] or j["last_seen_at"]
        if url_checks < 40 and last_checked < (_now() - timedelta(days=3)).isoformat():
            url_checks += 1
            try:
                r = ctx.http.get(j["apply_url"] or j["canonical_url"], retries=0)
                if r.status_code in (404, 410):
                    _update(j["id"], {"verification_status": "expired", "last_verified_at": db.now()})
                    expired += 1
                    continue
                if r.status_code == 200:
                    _update(j["id"], {"last_verified_at": db.now(), "verification_status": "active"})
                    continue
            except Exception:  # noqa: BLE001
                pass
        if j["last_seen_at"] < (_now() - timedelta(days=45)).isoformat():
            _update(j["id"], {"verification_status": "suspected_expired"})
            suspected += 1
    return expired, suspected
