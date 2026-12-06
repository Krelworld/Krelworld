"""Employer registry and source list.

The registry is seeded from ``seed/employers.json`` (public information gathered from each employer's careers page:
platform, identifiers and whether the integration was verified). Each employer either has its own source (a reusable
platform adapter + identifiers), is covered by a shared source (e.g. SchoolSpring for K-12 districts, the State of RI
Workday site for every RI agency), or is listed as not monitored with the reason. Seeding is idempotent: user edits
(priority, enabled, removals) are never overwritten.
"""
from __future__ import annotations

import json
import re

from . import config, db
from .normalize import employer_norm

# Shared boards and aggregators. Aggregators need free or paid keys (entered in Settings); until then they report
# "not configured" on the Source Health page.
BOARDS = [
    {"key": "board-schoolspring", "kind": "board", "adapter": "schoolspring", "priority": 1,
     "name": "SchoolSpring (all K-12 districts, charter & independent schools in the region)", "config": {}, "verified": True},
    {"key": "board-aisne", "kind": "board", "adapter": "aisne", "priority": 2,
     "name": "AISNE independent-school job board", "config": {"max_pages": 6}, "verified": True},
    {"key": "board-insidehighered", "kind": "board", "adapter": "madgex_rss", "priority": 1,
     "name": "Inside Higher Ed Careers (30-mile radius RSS)",
     "config": {"base_url": "https://careers.insidehighered.com", "label": "Inside Higher Ed", "keywords": [""],
                "radius_miles": 30, "max_pages": 6}, "verified": True},
    {"key": "board-chronicle-ri", "kind": "board", "adapter": "madgex_search", "priority": 2,
     "name": "Chronicle of Higher Education Jobs – Rhode Island listings",
     "config": {"board": "jobs.chronicle.com", "path": "/jobs/rhode-island/", "max_pages": 14}, "verified": True},
    {"key": "board-higheredjobs", "kind": "board", "adapter": "higheredjobs_rss", "priority": 2,
     "name": "HigherEdJobs category feeds (financial aid, admissions, registrar, student affairs, advising, admin)",
     "config": {"categories": [27, 14, 40, 141, 149, 213, 22, 43]}, "verified": True},
    {"key": "board-easfaa", "kind": "board", "adapter": "html", "priority": 2,
     "name": "EASFAA financial aid job board (Eastern Association of Student Financial Aid Administrators)",
     "config": {"list_url": "https://easfaa.mcjobboard.net/jobs", "link_pattern": r"/jobs/\d+$", "max_links": 60,
                "sector_hint": "higher_ed"}, "verified": True},
    {"key": "agg-adzuna", "kind": "aggregator", "adapter": "adzuna", "priority": 2,
     "name": "Adzuna (aggregates many US job boards) – free key", "config": {"queries_per_run": 8}, "verified": False},
    {"key": "agg-jsearch", "kind": "aggregator", "adapter": "jsearch", "priority": 2,
     "name": "Google Jobs via JSearch (LinkedIn, Indeed, Glassdoor, ZipRecruiter listings) – paid key", "config": {"queries_per_run": 6}, "verified": False},
    {"key": "agg-serpapi", "kind": "aggregator", "adapter": "serpapi_google_jobs", "priority": 3,
     "name": "Google Jobs via SerpApi (alternative to JSearch) – free/paid key", "config": {"queries_per_run": 3}, "verified": False},
    {"key": "agg-usajobs", "kind": "aggregator", "adapter": "usajobs", "priority": 3,
     "name": "USAJOBS (federal vacancies) – free key", "config": {"queries_per_run": 4}, "verified": False},
    {"key": "agg-jooble", "kind": "aggregator", "adapter": "jooble", "priority": 3,
     "name": "Jooble – free key", "config": {"queries_per_run": 6}, "verified": False},
    {"key": "agg-careeronestop", "kind": "aggregator", "adapter": "careeronestop", "priority": 2,
     "name": "CareerOneStop / NLx (EmployRI and MassHire JobQuest postings) – free key, approval required",
     "config": {"queries_per_run": 8}, "verified": False},
]


def _slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")[:60]


def seed() -> dict:
    """Insert seed employers/sources that are not already present (by name / key). Returns counts."""
    path = config.SEED_DIR / "employers.json"
    data = json.loads(path.read_text()) if path.exists() else {"employers": []}
    removed = set(json.loads(db.get_setting("registry_removed") or "[]"))
    added_e = added_s = 0
    now = db.now()
    with db.tx() as c:
        for e in data["employers"]:
            nn = employer_norm(e["name"])
            if nn in removed:
                continue
            row = c.execute("SELECT id FROM employers WHERE name_norm=?", (nn,)).fetchone()
            cov = e.get("coverage") or {}
            if row:
                eid = row[0]
            else:
                eid = c.execute(
                    "INSERT INTO employers(name,name_norm,aliases,sector,city,state,careers_url,platform,adapter_config,priority,"
                    "enabled,origin,notes,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,1,'seed',?,?,?)",
                    (e["name"], nn, json.dumps(e.get("aliases") or []), e.get("sector"), e.get("city"), e.get("state"),
                     e.get("careers_url"), e.get("platform"), json.dumps({"coverage": cov} if cov else {}), e.get("priority", 2),
                     e.get("notes"), now, now)).lastrowid
                added_e += 1
            src = e.get("source")
            if src:
                key = "emp-" + _slug(e["name"])
                if not c.execute("SELECT 1 FROM sources WHERE key=?", (key,)).fetchone() and key not in removed:
                    # Integrations that could not be verified during research start disabled (enable them in the
                    # Employer Directory once checked); verified ones start enabled.
                    c.execute("INSERT INTO sources(key,kind,adapter,name,employer_id,config,enabled,priority,notes) VALUES(?,?,?,?,?,?,?,?,?)",
                              (key, src.get("kind", "ats"), src["adapter"], e["name"], eid, json.dumps(src["config"]),
                               1 if src.get("verified") else 0, e.get("priority", 2),
                               None if src.get("verified") else "Not verified during setup (site blocked automated checks or had no listings)."))
                    added_s += 1
        for b in BOARDS:
            if b["key"] in removed or c.execute("SELECT 1 FROM sources WHERE key=?", (b["key"],)).fetchone():
                continue
            c.execute("INSERT INTO sources(key,kind,adapter,name,employer_id,config,enabled,priority,notes) VALUES(?,?,?,?,NULL,?,1,?,?)",
                      (b["key"], b["kind"], b["adapter"], b["name"], json.dumps(b["config"]), b["priority"],
                       None if b["verified"] else "Requires an API key (Settings → API keys)."))
            added_s += 1
    return {"employers_added": added_e, "sources_added": added_s}


def coverage(emp: dict, sources: list[dict]) -> dict:
    """Monitoring status shown in the Employer Directory."""
    own = [s for s in sources if s["employer_id"] == emp["id"]]
    cfg = db.unj(emp.get("adapter_config"), {}) or {}
    cov = cfg.get("coverage") or {}
    if own:
        s = own[0]
        if not s["enabled"]:
            state, label = "disabled", "Integration available but disabled"
        elif s["last_status"] == "ok":
            state, label = "monitored", f"Monitored ({s['adapter']}) – {s['last_count'] or 0} listings at last check"
        elif s["last_status"] in ("error",):
            state, label = "failing", f"Monitoring failed at last check: {(s['last_error'] or '')[:140]}"
        else:
            state, label = "pending", "Monitored – not yet checked"
        return {"state": state, "label": label, "source_key": s["key"], "last_checked": s["last_run_at"]}
    if cov.get("covered_by"):
        return {"state": "covered", "label": cov.get("note") or "Covered by a shared job board", "source_key": None, "last_checked": None}
    if emp.get("origin") == "user" and not cov:
        return {"state": "unmonitored", "label": "Added manually – no automatic integration configured yet", "source_key": None, "last_checked": None}
    return {"state": "unmonitored", "label": cov.get("unmonitored_reason") or "Not monitored", "source_key": None, "last_checked": None}


def remove_employer(emp_id: int) -> None:
    e = db.q1("SELECT name_norm FROM employers WHERE id=?", (emp_id,))
    if not e:
        return
    removed = set(json.loads(db.get_setting("registry_removed") or "[]"))
    removed.add(e["name_norm"])
    for s in db.q("SELECT key FROM sources WHERE employer_id=?", (emp_id,)):
        removed.add(s["key"])
    db.set_setting("registry_removed", json.dumps(sorted(removed)))
    db.ex("DELETE FROM sources WHERE employer_id=?", (emp_id,))
    db.ex("DELETE FROM employers WHERE id=?", (emp_id,))


PLATFORM_HINTS = [
    (r"myworkdayjobs\.com/(?:[a-z-]+/)?([^/?#]+)", "workday"),
    (r"boards\.greenhouse\.io/([^/?#]+)|job-boards\.greenhouse\.io/([^/?#]+)", "greenhouse"),
    (r"jobs\.lever\.co/([^/?#]+)", "lever"),
    (r"/postings/search|/postings/\d+", "peopleadmin"),
    (r"governmentjobs\.com/careers/([^/?#]+)|schooljobs\.com/careers/([^/?#]+)", "neogov"),
    (r"recruiting\.paylocity\.com/recruiting/jobs/All/([0-9a-f-]{36})", "paylocity_page"),
    (r"workforcenow\.adp\.com/.*cid=([0-9a-f-]{36})", "adp_wfn"),
    (r"([a-z0-9-]+)\.applytojob\.com", "jazzhr"),
    (r"([a-z0-9-]+)\.bamboohr\.com", "bamboohr"),
    (r"jobs\.jobvite\.com/([^/?#]+)", "jobvite"),
    (r"([a-z0-9-]+)\.pinpointhq\.com", "pinpoint"),
    (r"(careers-[a-z0-9-]+\.icims\.com)", "icims"),
    (r"/Jobs\.aspx", "civicplus"),
    (r"saashr\.com/ta/(\d+)\.careers|entertimeonline\.com/ta/(\d+)\.careers", "ukg_ready"),
]


def suggest_source(careers_url: str) -> dict | None:
    """Guess the platform adapter + config from a careers URL the user pastes (Employer Directory → Add)."""
    u = careers_url.strip()
    for pat, adapter in PLATFORM_HINTS:
        m = re.search(pat, u, re.I)
        if not m:
            continue
        g = next((x for x in m.groups() if x), None) if m.groups() else None
        host = re.sub(r"^https?://", "", u).split("/")[0]
        if adapter == "workday":
            parts = re.sub(r"^https?://", "", u).split("/")
            site = [p for p in parts[1:] if p and not re.fullmatch(r"[a-z]{2}-[A-Z]{2}", p)]
            return {"adapter": "workday", "config": {"host": host, "tenant": host.split(".")[0], "site": site[0] if site else g}}
        if adapter == "greenhouse":
            return {"adapter": "greenhouse", "config": {"board_token": g}}
        if adapter == "lever":
            return {"adapter": "lever", "config": {"company": g}}
        if adapter == "peopleadmin":
            return {"adapter": "peopleadmin", "config": {"base_url": "https://" + host}}
        if adapter == "neogov":
            return {"adapter": "neogov", "config": {"agency": g, "site": "schooljobs.com" if "schooljobs" in host else "governmentjobs.com"}}
        if adapter == "paylocity_page":
            return {"adapter": "paylocity_page", "config": {"guid": g}}
        if adapter == "adp_wfn":
            cc = re.search(r"ccId=([0-9_]+)", u)
            return {"adapter": "adp_wfn", "config": {"cid": g, "ccId": cc.group(1) if cc else "19000101_000001"}}
        if adapter in ("jazzhr", "bamboohr", "pinpoint"):
            return {"adapter": adapter, "config": {"subdomain": g}}
        if adapter == "jobvite":
            return {"adapter": "jobvite", "config": {"company": g}}
        if adapter == "icims":
            return {"adapter": "icims", "config": {"base_url": "https://" + g}}
        if adapter == "civicplus":
            return {"adapter": "civicplus", "config": {"base_url": "https://" + host}}
        if adapter == "ukg_ready":
            return {"adapter": "ukg_ready", "config": {"host": host, "company_id": g}}
    return {"adapter": "html", "config": {"list_url": u}}


# Shown on the Source Health page and in docs/COVERAGE.md. Honest statement of what is NOT monitored directly.
LIMITATIONS = [
    {"source": "Indeed, LinkedIn, Glassdoor, ZipRecruiter, SimplyHired",
     "status": "Indirect only",
     "detail": "No public search API and their terms forbid automated access. Their listings are reached through Google Jobs "
               "(JSearch or SerpApi key), Adzuna and Jooble, which index them. Without those keys these boards are not covered."},
    {"source": "Idealist, Handshake", "status": "Not monitored",
     "detail": "Idealist's terms ban automated access (an API key can be requested from Idealist); Handshake is login-only. "
               "Use their own saved-search email alerts."},
    {"source": "EmployRI, MassHire JobQuest", "status": "Via CareerOneStop",
     "detail": "Both block automated clients. Their postings flow into the National Labor Exchange, available through the free "
               "CareerOneStop API (key requires approval)."},
    {"source": "NASFAA, NACAC and NAIS career centres", "status": "Not monitored",
     "detail": "Protected by bot challenges; not bypassed. Their free email job alerts are the alternative. EASFAA's financial "
               "aid board is monitored instead."},
    {"source": "Interview Exchange (Bristol CC, Massasoit, Dean, Salve Regina, Roger Williams)", "status": "Partial",
     "detail": "The platform's firewall refuses automated requests. Salve Regina and Roger Williams are covered through the "
               "Chronicle of Higher Education board; Bristol CC, Massasoit and Dean only when their jobs appear on aggregators."},
    {"source": "Paycom and Dayforce employers (Family Service RI, Thrive, NHPRI, RIPIN, Thundermist and others)", "status": "Not monitored",
     "detail": "These career sites need per-visit session tokens or refuse automated requests. They appear only via aggregators."},
    {"source": "Sites behind Cloudflare/Akamai challenges", "status": "Not monitored directly",
     "detail": "e.g. Moses Brown, Wheeler, Lincoln School, ride.ri.gov, mass.gov, several town halls and nonprofits. K-12 roles at "
               "these schools are usually also posted on SchoolSpring or AISNE, which are monitored."},
    {"source": "GovernmentJobs.com job board", "status": "Agency feeds only",
     "detail": "The site's robots.txt disallows general crawlers, so only the published per-agency RSS feeds (one request per "
               "agency per day) are read; posting pages are not crawled."},
    {"source": "Workday career sites", "status": "Monitored, with fallback",
     "detail": "Some networks receive a temporary 'Security Check' (HTTP 429) from Workday; the adapter then uses the public "
               "sitemap and retries on the next run."},
]
