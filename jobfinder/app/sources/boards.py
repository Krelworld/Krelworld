"""Job boards with legitimate machine-readable access (published RSS feeds, the public JSON a site's own front end
uses, documented APIs)."""
from __future__ import annotations

import re
import xml.etree.ElementTree as ET
from urllib.parse import quote

from .. import config
from ..normalize import clean_text, html_to_text
from .base import Http, RawJob, SourceError, iso_date, register, register_detail
from .generic import generic_detail


def _rss_items(http: Http, url: str):
    r = http.get(url)
    if r.status_code != 200:
        raise SourceError(f"HTTP {r.status_code} from {url}")
    if b"<rss" not in r.content[:2000] and b"<feed" not in r.content[:2000]:
        raise SourceError("feed returned HTML instead of RSS (likely bot protection); will retry next run")
    try:
        root = ET.fromstring(r.content)
    except ET.ParseError as e:
        raise SourceError(f"bad feed XML: {e}") from e
    return root.findall(".//item")


# ------------------------------------------------------------------------------------------------ Madgex (IHE, Chronicle)
@register("madgex_rss", "Madgex job-board RSS search feeds (Inside Higher Ed Careers, Chronicle Jobs) with radius search")
def madgex_rss(cfg: dict, http: Http) -> list[RawJob]:
    base = cfg["base_url"].rstrip("/")
    out, seen = [], set()
    for kw in cfg.get("keywords", [""]):
        for page in range(1, int(cfg.get("max_pages", 3)) + 1):
            url = (f"{base}/jobsrss/?keywords={quote(kw)}&LocationId={cfg.get('location_id', 5859872)}"
                   f"&radiallocation={cfg.get('radius_miles', 30)}&countrycode=US&page={page}")
            items = _rss_items(http, url)
            for it in items:
                link = re.sub(r"[?&](TrackID|utm_[a-z]+)=[^&]*", "", it.findtext("link") or "").rstrip("?&")
                m = re.search(r"/job/(\d+)/", link)
                jid = m.group(1) if m else link
                if jid in seen:
                    continue
                seen.add(jid)
                raw_title = clean_text(it.findtext("title"))
                employer, title = (raw_title.split(": ", 1) + [""])[:2] if ": " in raw_title else ("", raw_title)
                desc_lines = [ln.strip() for ln in html_to_text(it.findtext("description") or "").split("\n") if ln.strip()]
                location = desc_lines[-1] if desc_lines else ""
                salary = desc_lines[0].rstrip(":") if desc_lines and "$" in desc_lines[0] else None
                out.append(RawJob(source_key="", external_id=jid, title=title or raw_title, url=link, employer=employer,
                                  location=location, description="\n".join(desc_lines), salary_text=salary,
                                  date_posted=iso_date(it.findtext("pubDate")), sector_hint="higher_ed",
                                  needs_detail=bool(cfg.get("fetch_detail")), detail_ref=link,
                                  extra={"aggregator": cfg.get("label", "Madgex")}))
            if len(items) < 20:
                break
    return out


register_detail("madgex_rss")(generic_detail)


# ------------------------------------------------------------------------------------------------ HigherEdJobs
@register("higheredjobs_rss", "HigherEdJobs category RSS feeds, filtered to RI/MA")
def higheredjobs_rss(cfg: dict, http: Http) -> list[RawJob]:
    out, seen = [], set()
    states = set(cfg.get("states", ["RI", "MA"]))
    for cat in cfg.get("categories", [27, 14, 40, 141, 149, 213, 22, 43]):
        items = _rss_items(http, f"https://www.higheredjobs.com/rss/categoryFeed.cfm?catID={cat}")
        for it in items:
            desc = clean_text(it.findtext("description"))
            m = re.search(r"^(.*?)\s*\(([^()]+),\s*([A-Z]{2})\)", desc)
            if not m or m.group(3) not in states:
                continue
            link = it.findtext("link") or ""
            jm = re.search(r"JobCode=(\d+)", link)
            jid = jm.group(1) if jm else link
            if jid in seen:
                continue
            seen.add(jid)
            out.append(RawJob(source_key="", external_id=jid, title=clean_text(it.findtext("title")), url=link,
                              employer=m.group(1).strip(), location=f"{m.group(2)}, {m.group(3)}",
                              date_posted=iso_date(it.findtext("pubDate")), sector_hint="higher_ed",
                              extra={"aggregator": "HigherEdJobs", "category": cat}))
    return out


# ------------------------------------------------------------------------------------------------ SchoolSpring
SS_API = "https://api.schoolspring.com/api/Jobs"


@register("schoolspring", "SchoolSpring (K-12 districts, charter and independent schools) – public JSON used by its website")
def schoolspring(cfg: dict, http: Http) -> list[RawJob]:
    box = cfg.get("box", {"swLat": 41.39, "swLon": -71.99, "neLat": 42.25, "neLon": -70.83})
    out, seen = [], set()
    # One regional bounding-box query returns every K-12 posting in range (~2,000); titles are screened locally.
    size = int(cfg.get("page_size", 500))
    for kw in cfg.get("keywords", [""]):
        for page in range(1, int(cfg.get("max_pages", 8)) + 1):
            params = {"domainName": cfg.get("domain", "www.schoolspring.com"), "keyword": kw, "location": "", "category": "",
                      "gradelevel": "", "jobtype": "", "organization": cfg.get("organization", ""), "page": page, "size": size,
                      "sortDateAscending": "false", **box}
            data = http.json("GET", f"{SS_API}/GetPagedJobsWithSearch", params=params, headers={"Accept": "application/json"})
            jobs = (data.get("value") or {}).get("jobsList") or []
            for j in jobs:
                jid = str(j.get("jobId"))
                if jid in seen:
                    continue
                seen.add(jid)
                out.append(RawJob(source_key="", external_id=jid, title=clean_text(j.get("title")),
                                  url=f"https://www.schoolspring.com/jobdetail?jobId={jid}", employer=clean_text(j.get("employer")),
                                  location=clean_text(j.get("location")), date_posted=iso_date(j.get("displayDate")),
                                  sector_hint="k12", needs_detail=True, detail_ref=f"{SS_API}/{jid}?domainName=www.schoolspring.com",
                                  extra={"aggregator": "SchoolSpring"}))
            if len(jobs) < size:
                break
    return out


@register_detail("schoolspring")
def schoolspring_detail(job: RawJob, http: Http) -> RawJob:
    d = http.json("GET", job.detail_ref, headers={"Accept": "application/json"})
    info = (d.get("value") or {}).get("jobInfo") or {}
    # Deliberately ignore hiring-contact personal details returned by this endpoint.
    job.description = "\n\n".join(x for x in (html_to_text(info.get("jobDescription")), html_to_text(info.get("requirements"))) if x)
    job.date_posted = iso_date(info.get("postDate")) or job.date_posted
    job.deadline = iso_date(info.get("closeDate")) or job.deadline
    if info.get("payMin") or info.get("payMax"):
        job.salary_text = f"${info.get('payMin') or info.get('payMax')} - ${info.get('payMax') or info.get('payMin')} {info.get('payTypeName') or ''}"
    if info.get("infoURL") and str(info["infoURL"]).startswith("http"):
        job.apply_url = info["infoURL"]
    job.needs_detail = False
    return job


# ------------------------------------------------------------------------------------------------ JSearch (Google Jobs)
@register("jsearch", "JSearch API (Google for Jobs data incl. LinkedIn/Indeed/Glassdoor listings) – paid key")
def jsearch(cfg: dict, http: Http) -> list[RawJob]:
    from .aggregators import rotate
    key = config.secret("JSEARCH_API_KEY")
    if not key:
        raise SourceError("not configured: add JSEARCH_API_KEY in Settings")
    out, seen = [], set()
    for qtext in rotate(cfg, cfg.get("_key", "jsearch")):
        params = {"query": f"{qtext} in {cfg.get('where', 'Providence, RI')}", "page": 1, "num_pages": 1, "country": "us",
                  "date_posted": cfg.get("date_posted", "week"), "radius": int(cfg.get("radius_km", 48))}
        data = http.json("GET", "https://jsearch.p.rapidapi.com/search", params=params,
                         headers={"X-RapidAPI-Key": key, "X-RapidAPI-Host": "jsearch.p.rapidapi.com"})
        for j in data.get("data") or []:
            jid = j.get("job_id")
            if not jid or jid in seen:
                continue
            seen.add(jid)
            highlights = j.get("job_highlights") or {}
            hl = "\n\n".join(f"{k}:\n" + "\n".join("• " + x for x in v) for k, v in highlights.items() if isinstance(v, list))
            period = {"YEAR": "year", "HOUR": "hour", "MONTH": "month", "WEEK": "week"}.get((j.get("job_salary_period") or "").upper())
            out.append(RawJob(
                source_key="", external_id=jid, title=clean_text(j.get("job_title")), url=j.get("job_apply_link") or j.get("job_google_link"),
                employer=clean_text(j.get("employer_name")),
                location=", ".join(x for x in (j.get("job_city"), j.get("job_state")) if x) or clean_text(j.get("job_location")),
                description=(j.get("job_description") or "") + ("\n\n" + hl if hl else ""),
                date_posted=iso_date(j.get("job_posted_at_datetime_utc")), salary_min=j.get("job_min_salary"),
                salary_max=j.get("job_max_salary"), salary_period=period if j.get("job_min_salary") else None,
                salary_source_label=f"Google Jobs via JSearch ({j.get('job_publisher') or 'listing'})",
                employment_type=j.get("job_employment_type"), remote=j.get("job_is_remote"),
                extra={"aggregator": "JSearch", "via": j.get("job_publisher"), "lat": j.get("job_latitude"), "lon": j.get("job_longitude"),
                       "alt_urls": [o.get("apply_link") for o in j.get("apply_options") or []][:8], "query": qtext},
            ))
    return out


# ------------------------------------------------------------------------------------------------ CareerOneStop (NLx)
@register("careeronestop", "CareerOneStop Jobs API (US DOL / NLx – includes EmployRI and MassHire JobQuest postings) – free, approval required")
def careeronestop(cfg: dict, http: Http) -> list[RawJob]:
    from .aggregators import rotate
    uid, token = config.secret("CAREERONESTOP_USER_ID"), config.secret("CAREERONESTOP_TOKEN")
    if not (uid and token):
        raise SourceError("not configured: add CAREERONESTOP_USER_ID and CAREERONESTOP_TOKEN in Settings")
    out, seen = [], set()
    for qtext in rotate(cfg, cfg.get("_key", "careeronestop")):
        url = (f"https://api.careeronestop.org/v2/jobsearch/{uid}/{quote(qtext)}/{quote(cfg.get('where', 'Providence, RI'))}/"
               f"{cfg.get('radius_miles', 30)}/acquisitiondate/DESC/0/100/{cfg.get('days', 14)}")
        data = http.json("GET", url, params={"showFilters": "false", "enableJobDescriptionSnippet": "true"},
                         headers={"Authorization": f"Bearer {token}"})
        for j in data.get("Jobs") or []:
            jid = j.get("JvId")
            if not jid or jid in seen:
                continue
            seen.add(jid)
            out.append(RawJob(source_key="", external_id=str(jid), title=clean_text(j.get("JobTitle")), url=j.get("URL"),
                              employer=clean_text(j.get("Company")), location=clean_text(j.get("Location")),
                              description=html_to_text(j.get("DescriptionSnippet")), date_posted=iso_date(j.get("AcquisitionDate")),
                              extra={"aggregator": "CareerOneStop/NLx", "query": qtext}))
    return out
