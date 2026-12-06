"""Reusable adapters for applicant-tracking systems. One adapter serves every employer on that platform;
the employer registry only stores the platform-specific identifiers (tenant, board token, ...)."""
from __future__ import annotations

import re
import xml.etree.ElementTree as ET
from urllib.parse import urljoin

from selectolax.lexbor import LexborHTMLParser as HTMLParser

from ..normalize import clean_text, html_to_text
from .base import Http, RawJob, SourceError, iso_date, register, register_detail, relative_date


# ------------------------------------------------------------------------------------------------ Workday
@register("workday", "Workday career sites (public CXS JSON used by *.myworkdayjobs.com pages)")
def workday(cfg: dict, http: Http) -> list[RawJob]:
    host, tenant, site = cfg["host"], cfg["tenant"], cfg["site"]
    base = f"https://{host}/wday/cxs/{tenant}/{site}"
    out, offset, total = [], 0, None
    searches = cfg.get("search_texts") or [cfg.get("search_text", "")]
    seen = set()
    try:
        http.json("POST", f"{base}/jobs", json={"appliedFacets": cfg.get("applied_facets", {}), "limit": 1, "offset": 0,
                                                 "searchText": ""}, headers={"Accept": "application/json"}, retries=1)
    except SourceError:
        # Search API refused (Workday answers some networks with a 429 'Security Check'); fall back to the public sitemap.
        from .platforms import workday_sitemap
        jobs = workday_sitemap(cfg, http)
        for j in jobs:
            j.extra["org_to_employer"] = bool(cfg.get("employer_from_org"))
        return jobs
    for text in searches:
        offset, total = 0, None
        while total is None or offset < total:
            body = {"appliedFacets": cfg.get("applied_facets", {}), "limit": 20, "offset": offset, "searchText": text}
            data = http.json("POST", f"{base}/jobs", json=body, headers={"Accept": "application/json"})
            if total is None:
                total = int(data.get("total") or 0)
            posts = data.get("jobPostings") or []
            if not posts:
                break
            for p in posts:
                path = p.get("externalPath") or ""
                if not path or path in seen:
                    continue
                seen.add(path)
                req = (p.get("bulletFields") or [None])[0]
                out.append(RawJob(
                    source_key="", external_id=path.rsplit("_", 1)[-1] if "_" in path else path,
                    title=clean_text(p.get("title")), url=f"https://{host}/{site}{path}",
                    employer=cfg.get("employer", ""), location=clean_text(p.get("locationsText")),
                    date_posted=relative_date(p.get("postedOn")), requisition_id=req if req and re.search(r"\d", req) else None,
                    needs_detail=True, detail_ref=f"{base}{path}", extra={"org_to_employer": bool(cfg.get("employer_from_org"))},
                ))
            offset += len(posts)
            if offset >= int(cfg.get("max_results", 2000)):
                break
    return out


@register_detail("workday")
def workday_detail(job: RawJob, http: Http) -> RawJob:
    r = http.get(job.detail_ref, headers={"Accept": "application/json"})
    if r.status_code in (404, 410):
        job.extra["gone"] = True
        job.needs_detail = False
        return job
    if r.status_code != 200:
        raise SourceError(f"HTTP {r.status_code} from {job.detail_ref}")
    data = r.json()
    info = data.get("jobPostingInfo") or {}
    if info.get("title"):
        job.title = clean_text(info["title"])
    job.description = html_to_text(info.get("jobDescription"))
    job.employment_type = info.get("timeType") or job.employment_type
    job.date_posted = iso_date(info.get("startDate")) or job.date_posted
    job.deadline = iso_date(info.get("endDate")) or job.deadline
    job.requisition_id = info.get("jobReqId") or job.requisition_id
    loc = info.get("location") or ""
    extra_locs = info.get("additionalLocations") or []
    if loc:
        job.location = "; ".join([loc, *extra_locs])
    if info.get("externalUrl"):
        job.url = info["externalUrl"]
    org = (data.get("hiringOrganization") or {}).get("name")
    if org and job.extra.get("org_to_employer"):
        from .platforms import ri_agency_name
        job.extra["parent_employer"] = job.employer
        job.employer = ri_agency_name(org)
    elif org and not job.employer:
        job.employer = org
    if not job.salary_text:
        m = re.search(r"(Pay Grade:?[^\n]{0,40}\n?)?.{0,20}(Salary|Pay Range|Compensation)[^\n$]{0,40}\$\s?[\d,]+(?:\.\d+)?\s*(?:-|–|to)\s*\$?\s?[\d,]+(?:\.\d+)?[^\n]{0,30}",
                      job.description, re.I)
        if m:
            job.salary_text = m.group(0).strip()
    job.needs_detail = False
    return job


# ------------------------------------------------------------------------------------------------ PeopleAdmin 7
@register("peopleadmin", "PeopleAdmin 7 (Atom feed of all postings + posting page for details)")
def peopleadmin(cfg: dict, http: Http) -> list[RawJob]:
    base = cfg["base_url"].rstrip("/")
    feed = cfg.get("feed_url") or f"{base}/postings/search.atom"
    r = http.get(feed)
    if r.status_code != 200:
        raise SourceError(f"HTTP {r.status_code} from {feed}")
    ns = {"a": "http://www.w3.org/2005/Atom"}
    root = ET.fromstring(r.content)
    out = []
    for e in root.findall("a:entry", ns):
        link = e.find("a:link", ns)
        url = link.get("href") if link is not None else (e.findtext("a:id", default="", namespaces=ns))
        if not url:
            continue
        out.append(RawJob(
            source_key="", external_id=url.rstrip("/").rsplit("/", 1)[-1], title=clean_text(e.findtext("a:title", "", ns)),
            url=url, employer=cfg.get("employer", ""), description=html_to_text(e.findtext("a:content", "", ns)),
            date_posted=iso_date(e.findtext("a:published", "", ns)), needs_detail=True, detail_ref=url,
            extra={"department": clean_text(e.findtext("a:author/a:name", "", ns))},
        ))
    return out


def _label_pairs(tree: HTMLParser) -> dict[str, str]:
    """Collect label/value pairs from <th>/<td>, <dt>/<dd> and PeopleAdmin-style label divs."""
    pairs: dict[str, str] = {}
    for tr in tree.css("tr"):
        th, td = tr.css_first("th"), tr.css_first("td")
        if th and td:
            pairs[clean_text(th.text()).rstrip(":").lower()] = td.html or ""
    for dl in tree.css("dl"):
        for dt in dl.css("dt"):
            dd = dt.next
            while dd is not None and dd.tag != "dd":
                dd = dd.next
            if dd is not None:
                pairs[clean_text(dt.text()).rstrip(":").lower()] = dd.html or ""
    return pairs


@register_detail("peopleadmin")
def peopleadmin_detail(job: RawJob, http: Http) -> RawJob:
    r = http.get(job.detail_ref)
    if r.status_code == 404:
        job.extra["gone"] = True
        return job
    if r.status_code != 200:
        raise SourceError(f"HTTP {r.status_code}")
    tree = HTMLParser(r.text)
    pairs = _label_pairs(tree)
    desc_parts = []
    for key, val in pairs.items():
        text = html_to_text(val)
        if not text:
            continue
        if re.search(r"salary|pay (grade|range)|compensation|hiring range|grade", key):
            job.salary_text = f"{job.salary_text + ' ' if job.salary_text else ''}{key.title()}: {text}"
        if re.search(r"open(ing)? date|posting date|date posted", key):
            job.date_posted = iso_date(text) or job.date_posted
        if re.search(r"close date|closing date|deadline|review of applications|application deadline", key):
            job.deadline = iso_date(text) or job.deadline
        if re.search(r"location|campus|work site", key) and len(text) < 120:
            job.location = text
        if re.search(r"(full|part)[- ]time|employment type|position type|appointment type|status", key) and len(text) < 60:
            job.employment_type = text
        if re.search(r"posting number|position number|requisition", key) and len(text) < 40:
            job.requisition_id = text
        if len(text) > 60 or re.search(r"summary|description|dut|qualif|requirement|responsibil|knowledge|skills", key):
            desc_parts.append(f"{key.title()}:\n{text}")
    if desc_parts:
        job.description = "\n\n".join(desc_parts)[:30000]
    job.needs_detail = False
    return job


# ------------------------------------------------------------------------------------------------ Greenhouse
@register("greenhouse", "Greenhouse job board API (boards-api.greenhouse.io)")
def greenhouse(cfg: dict, http: Http) -> list[RawJob]:
    data = http.json("GET", f"https://boards-api.greenhouse.io/v1/boards/{cfg['board_token']}/jobs?content=true")
    out = []
    for j in data.get("jobs", []):
        pay = None
        for p in j.get("pay_input_ranges") or []:
            pay = p
        out.append(RawJob(
            source_key="", external_id=str(j["id"]), title=clean_text(j.get("title")), url=j.get("absolute_url"),
            employer=cfg.get("employer", ""), location=clean_text((j.get("location") or {}).get("name")),
            description=html_to_text(j.get("content")), date_posted=iso_date(j.get("first_published") or j.get("updated_at")),
            requisition_id=j.get("requisition_id"),
            salary_min=(pay or {}).get("min_cents", 0) / 100 or None if pay else None,
            salary_max=(pay or {}).get("max_cents", 0) / 100 or None if pay else None,
            salary_period="year" if pay else None,
        ))
    return out


# ------------------------------------------------------------------------------------------------ Lever
@register("lever", "Lever postings API (api.lever.co)")
def lever(cfg: dict, http: Http) -> list[RawJob]:
    data = http.json("GET", f"https://api.lever.co/v0/postings/{cfg['company']}?mode=json")
    out = []
    for j in data if isinstance(data, list) else []:
        cats = j.get("categories") or {}
        rng = j.get("salaryRange") or {}
        desc = "\n\n".join([html_to_text(j.get("description") or ""),
                            *[f"{l.get('text')}:\n{html_to_text(l.get('content'))}" for l in j.get("lists") or []],
                            html_to_text(j.get("additional") or "")])
        out.append(RawJob(
            source_key="", external_id=j["id"], title=clean_text(j.get("text")), url=j.get("hostedUrl"),
            apply_url=j.get("applyUrl"), employer=cfg.get("employer", ""), location=clean_text(cats.get("location")),
            description=desc, employment_type=cats.get("commitment"),
            date_posted=iso_date(str(j.get("createdAt"))) if j.get("createdAt") else None,
            salary_min=rng.get("min"), salary_max=rng.get("max"),
            salary_period={"per-year-salary": "year", "per-hour-wage": "hour", "per-month-salary": "month"}.get(rng.get("interval")),
            remote=(j.get("workplaceType") == "remote") or None, hybrid=(j.get("workplaceType") == "hybrid") or None,
        ))
    return out


# ------------------------------------------------------------------------------------------------ SmartRecruiters
@register("smartrecruiters", "SmartRecruiters public postings API")
def smartrecruiters(cfg: dict, http: Http) -> list[RawJob]:
    out, offset = [], 0
    while True:
        data = http.json("GET", f"https://api.smartrecruiters.com/v1/companies/{cfg['company_id']}/postings?limit=100&offset={offset}")
        content = data.get("content") or []
        for j in content:
            loc = j.get("location") or {}
            out.append(RawJob(
                source_key="", external_id=j["id"], title=clean_text(j.get("name")),
                url=f"https://jobs.smartrecruiters.com/{cfg['company_id']}/{j['id']}",
                employer=(j.get("company") or {}).get("name") or cfg.get("employer", ""),
                location=", ".join(x for x in (loc.get("city"), loc.get("region")) if x),
                date_posted=iso_date(j.get("releasedDate")), employment_type=(j.get("typeOfEmployment") or {}).get("label"),
                remote=loc.get("remote"), needs_detail=True,
                detail_ref=f"https://api.smartrecruiters.com/v1/companies/{cfg['company_id']}/postings/{j['id']}",
            ))
        offset += len(content)
        if not content or offset >= int(data.get("totalFound") or 0):
            break
    return out


@register_detail("smartrecruiters")
def smartrecruiters_detail(job: RawJob, http: Http) -> RawJob:
    d = http.json("GET", job.detail_ref)
    sec = (d.get("jobAd") or {}).get("sections") or {}
    job.description = "\n\n".join(html_to_text((sec.get(k) or {}).get("text")) for k in
                                  ("companyDescription", "jobDescription", "qualifications", "additionalInformation"))
    if d.get("applyUrl"):
        job.apply_url = d["applyUrl"]
    job.needs_detail = False
    return job


# ------------------------------------------------------------------------------------------------ UKG / UltiPro
@register("ultipro", "UKG Pro (UltiPro) Recruiting job boards")
def ultipro(cfg: dict, http: Http) -> list[RawJob]:
    tenant, board = cfg["tenant"], cfg["board_id"]
    base = f"https://recruiting.ultipro.com/{tenant}/JobBoard/{board}"
    out, skip = [], 0
    while True:
        body = {"opportunitySearch": {"Top": 50, "Skip": skip, "QueryString": "",
                                      "OrderBy": [{"Value": "postedDateDesc", "PropertyName": "PostedDate", "Ascending": False}],
                                      "Filters": []}}
        data = http.json("POST", f"{base}/JobBoardView/LoadSearchResults", json=body,
                         headers={"Accept": "application/json", "Content-Type": "application/json; charset=utf-8"})
        opps = data.get("opportunities") or []
        for o in opps:
            locs = []
            for l in o.get("Locations") or []:
                a = l.get("Address") or {}
                city = a.get("City")
                st = (a.get("State") or {}).get("Code")
                if city:
                    locs.append(f"{city}, {st}" if st else city)
            out.append(RawJob(
                source_key="", external_id=o["Id"], title=clean_text(o.get("Title")),
                url=f"{base}/OpportunityDetail?opportunityId={o['Id']}", employer=cfg.get("employer", ""),
                location="; ".join(locs), date_posted=iso_date(o.get("PostedDate")),
                employment_type="Full time" if o.get("FullTime") else "Part time" if o.get("FullTime") is False else None,
                requisition_id=o.get("RequisitionNumber"), description=html_to_text(o.get("BriefDescription")),
                needs_detail=True, detail_ref=f"{base}/OpportunityDetail?opportunityId={o['Id']}",
            ))
        skip += len(opps)
        if not opps or skip >= int(data.get("totalCount") or 0):
            break
    return out


@register_detail("ultipro")
def ultipro_detail(job: RawJob, http: Http) -> RawJob:
    r = http.get(job.detail_ref)
    if r.status_code == 200:
        m = re.search(r"CandidateOpportunityDetail\((\{.*?\})\);?\s*\n", r.text, re.S) or \
            re.search(r"var opportunity = (\{.*?\});\s*\n", r.text, re.S)
        if m:
            import json
            try:
                d = json.loads(m.group(1))
                job.description = html_to_text(d.get("Description") or "")
                comp = d.get("CompensationDisplay") or d.get("PayRange")
                if comp:
                    job.salary_text = str(comp)
            except ValueError:
                pass
    job.needs_detail = False
    return job


# ------------------------------------------------------------------------------------------------ iCIMS
@register("icims", "iCIMS career portals (public search pages, iframe mode)")
def icims(cfg: dict, http: Http) -> list[RawJob]:
    base = cfg["base_url"].rstrip("/")
    out, seen = [], set()
    for page in range(0, int(cfg.get("max_pages", 15))):
        url = f"{base}/jobs/search?pr={page}&in_iframe=1&schemaId=&o="
        r = http.get(url, check_robots=True)
        if r.status_code != 200:
            raise SourceError(f"HTTP {r.status_code} from {url}")
        tree = HTMLParser(r.text)
        links = tree.css("a.iCIMS_Anchor[href*='/jobs/'], div.title a[href*='/jobs/']")
        added = 0
        for a in links:
            href = a.attributes.get("href") or ""
            m = re.search(r"/jobs/(\d+)/", href)
            if not m or m.group(1) in seen:
                continue
            seen.add(m.group(1))
            title = clean_text(a.css_first("h3").text() if a.css_first("h3") else a.text())
            row = a.parent
            for _ in range(4):
                if row is not None and row.parent is not None and "row" not in (row.attributes.get("class") or ""):
                    row = row.parent
            loc = ""
            if row is not None:
                txt = clean_text(row.text())
                lm = re.search(r"(US-[A-Z]{2}-[A-Za-z .]+|[A-Za-z .]+, [A-Z]{2})", txt)
                loc = lm.group(1) if lm else ""
                if loc.startswith("US-"):
                    _, st, city = loc.split("-", 2)
                    loc = f"{city.strip()}, {st}"
            job_url = re.sub(r"\?.*$", "", urljoin(base + "/", href))
            out.append(RawJob(source_key="", external_id=m.group(1), title=title, url=job_url,
                              employer=cfg.get("employer", ""), location=loc, needs_detail=True,
                              detail_ref=job_url + "?in_iframe=1"))
            added += 1
        if added == 0:
            break
    return out


@register_detail("icims")
def icims_detail(job: RawJob, http: Http) -> RawJob:
    from .generic import parse_jsonld_jobposting
    r = http.get(job.detail_ref, check_robots=True)
    if r.status_code == 200:
        jp = parse_jsonld_jobposting(r.text)
        if jp:
            job.description = jp.get("description") or job.description
            job.date_posted = jp.get("date_posted") or job.date_posted
            job.deadline = jp.get("deadline") or job.deadline
            job.salary_text = jp.get("salary_text") or job.salary_text
            job.employment_type = jp.get("employment_type") or job.employment_type
            job.location = jp.get("location") or job.location
        else:
            tree = HTMLParser(r.text)
            node = tree.css_first(".iCIMS_JobContent, .iCIMS_InfoMsg_Job, #iCIMS_Content")
            job.description = html_to_text(node.html if node else r.text)[:30000]
    job.needs_detail = False
    return job


# ------------------------------------------------------------------------------------------------ BambooHR
@register("bamboohr", "BambooHR careers list JSON")
def bamboohr(cfg: dict, http: Http) -> list[RawJob]:
    sub = cfg["subdomain"]
    data = http.json("GET", f"https://{sub}.bamboohr.com/careers/list", headers={"Accept": "application/json"})
    out = []
    for j in data.get("result", []):
        loc = j.get("location") or {}
        out.append(RawJob(source_key="", external_id=str(j["id"]), title=clean_text(j.get("jobOpeningName")),
                          url=f"https://{sub}.bamboohr.com/careers/{j['id']}", employer=cfg.get("employer", ""),
                          location=", ".join(x for x in (loc.get("city"), loc.get("state")) if x),
                          employment_type=j.get("employmentStatusLabel"), needs_detail=True,
                          detail_ref=f"https://{sub}.bamboohr.com/careers/{j['id']}/detail"))
    return out


@register_detail("bamboohr")
def bamboohr_detail(job: RawJob, http: Http) -> RawJob:
    d = http.json("GET", job.detail_ref, headers={"Accept": "application/json"})
    o = (d.get("result") or {}).get("jobOpening") or {}
    job.description = html_to_text(o.get("description"))
    job.date_posted = iso_date(o.get("datePosted")) or job.date_posted
    if o.get("compensation"):
        job.salary_text = str(o["compensation"])
    job.needs_detail = False
    return job


# ------------------------------------------------------------------------------------------------ Paylocity
@register("paylocity", "Paylocity recruiting public job feed")
def paylocity(cfg: dict, http: Http) -> list[RawJob]:
    guid = cfg["guid"]
    data = http.json("GET", f"https://recruiting.paylocity.com/recruiting/v2/api/feed/jobs/{guid}")
    out = []
    for j in data.get("jobs", []) if isinstance(data, dict) else data:
        loc = j.get("jobLocation") or {}
        out.append(RawJob(
            source_key="", external_id=str(j.get("jobId")), title=clean_text(j.get("title")),
            url=j.get("displayUrl") or f"https://recruiting.paylocity.com/Recruiting/Jobs/Details/{j.get('jobId')}",
            apply_url=j.get("applyUrl"), employer=cfg.get("employer", ""),
            location=", ".join(x for x in (loc.get("city"), loc.get("state")) if x),
            description=html_to_text(j.get("description")), date_posted=iso_date(j.get("publishedDate")),
            salary_text=j.get("payRange") or None,
        ))
    return out
