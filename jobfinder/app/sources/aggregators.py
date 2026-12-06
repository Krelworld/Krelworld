"""Keyed job-search APIs that approximate the big boards legally.

Indeed, LinkedIn and Glassdoor offer no public search API and forbid scraping; their listings are reached
indirectly through Google Jobs (via SerpApi), Adzuna and Jooble, which index them. Queries never include any
personal information – only role keywords and the search area.
"""
from __future__ import annotations

import datetime as dt

from .. import config, db
from ..normalize import clean_text, html_to_text
from .base import Http, RawJob, SourceError, iso_date, register

DEFAULT_QUERIES = [
    "financial aid", "student financial services", "student services coordinator", "student success", "admissions counselor",
    "enrollment coordinator", "registrar", "academic advisor", "TRIO program", "college access program",
    "program coordinator education", "career services coordinator", "workforce development coordinator",
    "continuing education coordinator", "scholarship coordinator", "program representative", "eligibility specialist",
    "benefits coordinator", "grants coordinator", "community engagement coordinator", "constituent services",
    "patient financial counselor", "administrative coordinator university", "compliance specialist education",
    "employer partnerships", "academic operations", "student support services", "retention specialist",
]


def rotate(cfg: dict, source_key: str) -> list[str]:
    """Pick today's slice of queries so a small daily quota still covers every query over a few days."""
    queries = cfg.get("queries") or DEFAULT_QUERIES
    per_run = int(cfg.get("queries_per_run", len(queries)))
    if per_run >= len(queries):
        return queries
    key = f"rotation:{source_key}"
    start = int(db.get_setting(key, 0) or 0) % len(queries)
    picked = (queries + queries)[start:start + per_run]
    db.set_setting(key, (start + per_run) % len(queries))
    return picked


# ------------------------------------------------------------------------------------------------ Adzuna
@register("adzuna", "Adzuna job search API (free developer key) – aggregates many US boards")
def adzuna(cfg: dict, http: Http) -> list[RawJob]:
    app_id, app_key = config.secret("ADZUNA_APP_ID"), config.secret("ADZUNA_APP_KEY")
    if not (app_id and app_key):
        raise SourceError("not configured: add ADZUNA_APP_ID and ADZUNA_APP_KEY in Settings")
    out, seen = [], set()
    for qtext in rotate(cfg, cfg.get("_key", "adzuna")):
        params = {"app_id": app_id, "app_key": app_key, "what": qtext, "where": cfg.get("where", "Providence, RI"),
                  "distance": int(cfg.get("distance_km", 50)), "results_per_page": 50, "max_days_old": int(cfg.get("max_days_old", 30)),
                  "sort_by": "date", "content-type": "application/json"}
        data = http.json("GET", "https://api.adzuna.com/v1/api/jobs/us/search/1", params=params)
        for j in data.get("results", []):
            if j["id"] in seen:
                continue
            seen.add(j["id"])
            predicted = str(j.get("salary_is_predicted", "0")) == "1"
            out.append(RawJob(
                source_key="", external_id=str(j["id"]), title=clean_text(j.get("title")), url=j.get("redirect_url"),
                employer=clean_text((j.get("company") or {}).get("display_name")),
                location=clean_text((j.get("location") or {}).get("display_name")),
                description=html_to_text(j.get("description")), date_posted=iso_date(j.get("created")),
                salary_min=j.get("salary_min"), salary_max=j.get("salary_max"),
                salary_period="year" if j.get("salary_min") else None, salary_is_estimate=predicted,
                salary_source_label="Adzuna estimate" if predicted else "Adzuna (from listing)",
                employment_type={"full_time": "Full time", "part_time": "Part time"}.get(j.get("contract_time")),
                extra={"lat": j.get("latitude"), "lon": j.get("longitude"), "aggregator": "Adzuna", "query": qtext},
            ))
    return out


# ------------------------------------------------------------------------------------------------ USAJobs
@register("usajobs", "USAJOBS official API (free key) – federal vacancies")
def usajobs(cfg: dict, http: Http) -> list[RawJob]:
    key, email = config.secret("USAJOBS_API_KEY"), config.secret("USAJOBS_USER_AGENT_EMAIL")
    if not (key and email):
        raise SourceError("not configured: add USAJOBS_API_KEY and USAJOBS_USER_AGENT_EMAIL in Settings")
    headers = {"Host": "data.usajobs.gov", "User-Agent": email, "Authorization-Key": key}
    out, seen = [], set()
    for loc in cfg.get("locations", ["Providence, Rhode Island", "Fall River, Massachusetts"]):
        params = {"LocationName": loc, "Radius": int(cfg.get("radius_miles", 30)), "ResultsPerPage": 500,
                  "DatePosted": int(cfg.get("days", 30))}
        data = http.json("GET", "https://data.usajobs.gov/api/search", params=params, headers=headers)
        for item in (data.get("SearchResult") or {}).get("SearchResultItems", []):
            d = item.get("MatchedObjectDescriptor") or {}
            pid = d.get("PositionID") or item.get("MatchedObjectId")
            if not pid or pid in seen:
                continue
            seen.add(pid)
            rem = (d.get("PositionRemuneration") or [{}])[0]
            locs = [l.get("LocationName") for l in d.get("PositionLocation") or [] if l.get("LocationName")]
            details = ((d.get("UserArea") or {}).get("Details") or {})
            desc = "\n\n".join(x for x in [details.get("JobSummary"), "Major duties:\n" + "\n".join(details.get("MajorDuties") or []),
                                           "Qualifications:\n" + (d.get("QualificationSummary") or ""),
                                           details.get("Education")] if x)
            out.append(RawJob(
                source_key="", external_id=str(pid), title=clean_text(d.get("PositionTitle")), url=d.get("PositionURI"),
                apply_url=(d.get("ApplyURI") or [None])[0],
                employer=clean_text(d.get("OrganizationName") or d.get("DepartmentName")), location="; ".join(locs),
                description=desc, date_posted=iso_date(d.get("PublicationStartDate")), deadline=iso_date(d.get("ApplicationCloseDate")),
                salary_min=_f(rem.get("MinimumRange")), salary_max=_f(rem.get("MaximumRange")),
                salary_period={"PA": "year", "PH": "hour", "PM": "month", "BW": "biweekly", "WC": None}.get(rem.get("RateIntervalCode"), "year"),
                salary_source_label="USAJOBS (official federal listing)",
                employment_type=", ".join(s.get("Name", "") for s in d.get("PositionSchedule") or []),
                requisition_id=d.get("PositionID"), sector_hint="government",
                remote=bool(details.get("RemoteIndicator")) or None,
                extra={"grade": ", ".join(g.get("Code", "") for g in d.get("JobGrade") or []), "aggregator": "USAJOBS"},
            ))
    return out


def _f(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


# ------------------------------------------------------------------------------------------------ Google Jobs via SerpApi
@register("serpapi_google_jobs", "Google Jobs results via SerpApi (paid key; covers Indeed, LinkedIn, Glassdoor, ZipRecruiter listings)")
def serpapi_google_jobs(cfg: dict, http: Http) -> list[RawJob]:
    key = config.secret("SERPAPI_KEY")
    if not key:
        raise SourceError("not configured: add SERPAPI_KEY in Settings")
    out, seen = [], set()
    for qtext in rotate(cfg, cfg.get("_key", "serpapi")):
        params = {"engine": "google_jobs", "q": qtext, "location": cfg.get("location", "Providence, Rhode Island, United States"),
                  "hl": "en", "gl": "us", "api_key": key, "lrad": int(cfg.get("radius_km", 48))}
        data = http.json("GET", "https://serpapi.com/search.json", params=params)
        if data.get("error") and "hasn't returned any results" not in data["error"]:
            raise SourceError(f"SerpApi: {data['error']}")
        for j in data.get("jobs_results", []):
            jid = j.get("job_id") or (j.get("title", "") + j.get("company_name", ""))
            if jid in seen:
                continue
            seen.add(jid)
            ext = j.get("detected_extensions") or {}
            opts = j.get("apply_options") or []
            # Prefer the employer's own application page over job boards.
            emp = (j.get("company_name") or "").lower().split()[0] if j.get("company_name") else ""
            best = next((o["link"] for o in opts if emp and emp in o.get("link", "").lower()), None) or \
                (opts[0]["link"] if opts else j.get("share_link"))
            highlights = "\n\n".join(f"{h.get('title', '')}:\n" + "\n".join("• " + x for x in h.get("items", []))
                                     for h in j.get("job_highlights") or [])
            out.append(RawJob(
                source_key="", external_id=jid[:200], title=clean_text(j.get("title")), url=best or "",
                employer=clean_text(j.get("company_name")), location=clean_text(j.get("location")),
                description=(j.get("description") or "") + ("\n\n" + highlights if highlights else ""),
                date_posted=_posted_ago(ext.get("posted_at")), salary_text=ext.get("salary"),
                salary_source_label=f"Google Jobs (via {j.get('via', 'listing')})",
                employment_type=ext.get("schedule_type"), remote=ext.get("work_from_home"),
                extra={"aggregator": "Google Jobs", "via": j.get("via"), "alt_urls": [o.get("link") for o in opts][:8], "query": qtext},
            ))
    return out


def _posted_ago(s: str | None) -> str | None:
    import re
    if not s:
        return None
    m = re.search(r"(\d+)\s+(hour|day|week|month)", s)
    if not m:
        return None
    n, unit = int(m.group(1)), m.group(2)
    delta = {"hour": dt.timedelta(hours=n), "day": dt.timedelta(days=n), "week": dt.timedelta(weeks=n),
             "month": dt.timedelta(days=30 * n)}[unit]
    return (dt.date.today() - delta).isoformat() if unit != "hour" else dt.date.today().isoformat()


# ------------------------------------------------------------------------------------------------ Jooble
@register("jooble", "Jooble REST API (free key on request)")
def jooble(cfg: dict, http: Http) -> list[RawJob]:
    key = config.secret("JOOBLE_API_KEY")
    if not key:
        raise SourceError("not configured: add JOOBLE_API_KEY in Settings")
    out, seen = [], set()
    for qtext in rotate(cfg, cfg.get("_key", "jooble")):
        data = http.json("POST", f"https://jooble.org/api/{key}",
                         json={"keywords": qtext, "location": cfg.get("location", "Providence, RI"), "radius": str(cfg.get("radius_km", 40)),
                               "page": "1", "ResultOnPage": "50"})
        for j in data.get("jobs", []):
            jid = str(j.get("id"))
            if jid in seen:
                continue
            seen.add(jid)
            out.append(RawJob(source_key="", external_id=jid, title=clean_text(j.get("title")), url=j.get("link"),
                              employer=clean_text(j.get("company")), location=clean_text(j.get("location")),
                              description=html_to_text(j.get("snippet")), date_posted=iso_date(j.get("updated")),
                              salary_text=j.get("salary") or None, salary_source_label="Jooble (from listing)",
                              employment_type=j.get("type"), extra={"aggregator": "Jooble", "via": j.get("source"), "query": qtext}))
    return out
