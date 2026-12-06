"""Permanent exclusions (applied-for jobs) and reposted-opportunity detection.

A listing is compared with every application-history entry that has not been restored, using several
independent signals rather than URLs alone:
  * requisition number (+ same employer, or a globally distinctive ID such as Workday JR######)
  * canonical URLs recorded for the application
  * employer identity (normalised name + aliases) and normalised title
  * description similarity (5-word shingles, Jaccard)
  * dates (a same-title listing first seen long after the application is likely a repost)

Outcomes: ("excluded", app_id) | ("reposted", app_id) | (None, None)
"""
from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone

from . import db
from .normalize import (canonical_url, employer_matches, employer_norm, jaccard, shingles, title_norm,
                        token_set_similarity)

DISTINCTIVE_REQ_PREFIXES = ("JR", "REQ", "R-")
UMBRELLA = {employer_norm(x) for x in ("State of Rhode Island", "Rhode Island", "Commonwealth of Massachusetts",
                                       "Massachusetts", "City of Providence", "State of RI")}


def _apps() -> list[dict]:
    rows = db.q("SELECT * FROM applications WHERE restored=0")
    out = []
    for r in rows:
        d = dict(r)
        d["urls_c"] = {canonical_url(u) for u in db.unj(r["urls"], []) if u}
        d["aliases"] = db.unj(r["employer_aliases"], [])
        d["sh"] = set(db.unj(r["description_shingles"], []))
        out.append(d)
    return out


def match(job: dict, apps: list[dict] | None = None) -> tuple[str | None, int | None]:
    apps = _apps() if apps is None else apps
    emp = job.get("employer_norm") or employer_norm(job.get("employer_name"))
    tn = job.get("title_norm") or title_norm(job.get("title"))
    req = (job.get("requisition_id") or "").upper() or None
    urls = {canonical_url(u) for u in job.get("all_urls", []) if u} | {canonical_url(job.get("canonical_url"))}
    urls.discard("")
    job_sh = job.get("_shingles")
    if job_sh is None and job.get("description"):
        job_sh = shingles(job["description"])

    for a in apps:
        same_emp = employer_matches(emp, a["employer_norm"], a["aliases"])
        # Matching only through an umbrella alias ("State of Rhode Island") is weak: many agencies share it.
        strong_emp = employer_matches(emp, a["employer_norm"], [x for x in a["aliases"] if employer_norm(x) not in UMBRELLA])
        a_req = (a.get("requisition_id") or "").upper() or None
        # 1. requisition number
        if req and a_req and req == a_req and (same_emp or req.startswith(DISTINCTIVE_REQ_PREFIXES)):
            return "excluded", a["id"]
        # 2. URL
        if urls & a["urls_c"]:
            return "excluded", a["id"]
        if not same_emp:
            continue
        # 3. employer + title
        sim_title = 1.0 if tn == a["title_norm"] else token_set_similarity(tn, a["title_norm"])
        if sim_title < 0.8:
            continue
        sim_desc = jaccard(job_sh or set(), a["sh"]) if (job_sh and a["sh"]) else None
        if req and a_req and req != a_req:
            # Different requisition at the same employer with the same title.
            if sim_desc is not None and sim_desc < 0.25:
                continue  # a genuinely different position that happens to share a title
            if sim_desc is None and not strong_emp:
                continue  # e.g. same class title at a different State agency
            return "reposted", a["id"]
        if sim_desc is not None and sim_desc < 0.2:
            continue      # same title, clearly different job (e.g. another department)
        # No conflicting requisition: same listing seen elsewhere, unless it appeared long after the application.
        applied = _parse(a.get("applied_at") or a.get("created_at"))
        posted = _parse(job.get("date_posted")) or _parse(job.get("first_seen_at"))
        if applied and posted and posted - applied > timedelta(days=60):
            return "reposted", a["id"]
        return "excluded", a["id"]
    return None, None


def _parse(s: str | None) -> datetime | None:
    if not s:
        return None
    try:
        d = datetime.fromisoformat(s.replace("Z", "+00:00"))
        return d if d.tzinfo else d.replace(tzinfo=timezone.utc)
    except ValueError:
        try:
            return datetime.strptime(s[:10], "%Y-%m-%d").replace(tzinfo=timezone.utc)
        except ValueError:
            return None


def add_application(*, employer: str, title: str, aliases: list[str] | None = None, requisition_id: str | None = None,
                    urls: list[str] | None = None, description: str | None = None, job_id: int | None = None,
                    status: str = "applied", applied_at: str | None = None, notes: str | None = None,
                    origin: str = "user") -> int:
    sh = sorted(shingles(description))[:3000] if description else []
    with db.tx() as c:
        cur = c.execute(
            "INSERT INTO applications(job_id,employer,employer_norm,employer_aliases,title,title_norm,requisition_id,urls,"
            "description_snapshot,description_shingles,status,applied_at,notes,origin,created_at,updated_at) "
            "VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (job_id, employer, employer_norm(employer), json.dumps(aliases or []), title, title_norm(title),
             (requisition_id or None), json.dumps(urls or []), description, json.dumps(sh), status,
             applied_at, notes, origin, db.now(), db.now()))
        return cur.lastrowid


def seed_from_profile(profile: dict) -> int:
    """Load the preloaded application history once (idempotent by employer+title+requisition)."""
    n = 0
    for a in profile.get("applications_seed", []):
        exists = db.q1("SELECT id FROM applications WHERE employer_norm=? AND title_norm=? AND IFNULL(requisition_id,'')=?",
                       (employer_norm(a["employer"]), title_norm(a["title"]), a.get("requisition_id") or ""))
        if exists:
            continue
        add_application(employer=a["employer"], title=a["title"], aliases=a.get("aliases"),
                        requisition_id=a.get("requisition_id"), urls=a.get("urls"), notes=a.get("notes"),
                        status="applied", applied_at=a.get("applied_at"), origin="seed")
        n += 1
    return n
