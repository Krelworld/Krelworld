"""Adapters for further recruitment platforms found across RI / SE-Massachusetts employers (municipal CMSs, public-sector
and education ATSs). Each serves every employer on that platform; employer-specific identifiers live in the registry."""
from __future__ import annotations

import html as htmllib
import json
import re
import time
import xml.etree.ElementTree as ET
from urllib.parse import urljoin, urlsplit

from selectolax.lexbor import LexborHTMLParser as HTMLParser

from ..normalize import clean_text, html_to_text
from .base import Http, RawJob, SourceError, iso_date, register, register_detail
from .generic import generic_detail, parse_jsonld_jobposting

BROWSER_ACCEPT = {"Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"}


def _ok(r, url: str) -> None:
    if r.status_code != 200:
        raise SourceError(f"HTTP {r.status_code} from {url}")
    if b"Just a moment" in r.content[:3000] or b"Security Check" in r.content[:3000]:
        raise SourceError("site returned a bot-protection challenge (not bypassed); coverage relies on other sources")


def _salary_from_text(text: str) -> str | None:
    m = re.search(r"\$\s?\d[\d,]*(?:\.\d+)?\s*(?:-|–|to)\s*\$?\s?\d[\d,]*(?:\.\d+)?(?:\s*(?:per\s+\w+|annually|/\s?\w+|hourly|an hour|a year|bi-?weekly|weekly))?",
                  text or "", re.I)
    return m.group(0) if m else None


# ------------------------------------------------------------------------------------------------ Workday sitemap fallback
RI_AGENCY_FIX = {"dept": "Department", "admin": "Administration", "svcs": "Services", "hlth": "Health"}


def ri_agency_name(org: str) -> str:
    """RI Workday hiringOrganization.name is '<code> <agency>' e.g. '068 Department of Administration'."""
    name = re.sub(r"^\s*\d{2,4}\s+", "", org or "").strip()
    if not name:
        return org
    if not re.search(r"\b(rhode island|ri)\b", name, re.I):
        name = "RI " + name
    return name


def workday_sitemap(cfg: dict, http: Http) -> list[RawJob]:
    """GET-only listing via the career site's sitemap (used when the CXS search POST is refused)."""
    host, tenant, site = cfg["host"], cfg["tenant"], cfg["site"]
    url = f"https://{host}/{site}/siteMap.xml"
    r = http.get(url, headers=BROWSER_ACCEPT, retries=1)
    _ok(r, url)
    try:
        root = ET.fromstring(r.content)
    except ET.ParseError as e:
        raise SourceError(f"bad sitemap XML: {e}") from e
    out = []
    for loc in root.iter():
        if not loc.tag.endswith("loc") or not loc.text or "/job/" not in loc.text:
            continue
        u = loc.text.strip()
        path = u.split(f"/{site}", 1)[-1]
        jid = path.rsplit("_", 1)[-1]
        slug = path.rsplit("/", 1)[-1].rsplit("_", 1)[0]
        out.append(RawJob(source_key="", external_id=jid, title=slug.replace("-", " "), url=u,
                          employer=cfg.get("employer", ""), requisition_id=jid if re.search(r"\d", jid) else None,
                          needs_detail=True, detail_ref=f"https://{host}/wday/cxs/{tenant}/{site}{path}",
                          extra={"title_from_slug": True}))
    return out[: int(cfg.get("max_results", 2000))]


# ------------------------------------------------------------------------------------------------ NEOGOV / GovernmentJobs
NJ = "{http://www.neogov.com/namespaces/JobListing}"


@register("neogov", "NEOGOV GovernmentJobs / SchoolJobs agency job feed (public RSS)")
def neogov(cfg: dict, http: Http) -> list[RawJob]:
    agency = cfg["agency"]
    site = cfg.get("site", "governmentjobs.com")
    url = f"https://www.governmentjobs.com/SearchEngine/JobsFeed?agency={agency}"
    r = http.get(url)
    _ok(r, url)
    try:
        root = ET.fromstring(r.content)
    except ET.ParseError as e:
        raise SourceError(f"bad feed XML: {e}") from e
    out = []
    for it in root.iter("item"):
        link = (it.findtext("link") or "").strip()
        if site != "governmentjobs.com":
            link = link.replace("www.governmentjobs.com", f"www.{site}")
        smin, smax, per = it.findtext(NJ + "minimumSalary"), it.findtext(NJ + "maximumSalary"), it.findtext(NJ + "salaryInterval")
        sal = None
        try:
            if smin and float(smin) > 0:
                sal = f"${float(smin):,.2f} - ${float(smax or smin):,.2f} {per or ''}".strip()
        except ValueError:
            sal = None
        desc = html_to_text(it.findtext("description") or "")
        out.append(RawJob(
            source_key="", external_id=it.findtext(NJ + "jobId") or it.findtext("guid") or link,
            title=clean_text(it.findtext("title")), url=link, employer=cfg.get("employer", ""),
            location=clean_text(it.findtext(NJ + "location")) or cfg.get("location", ""),
            description=desc, date_posted=iso_date(it.findtext("pubDate")),
            deadline=iso_date(it.findtext(NJ + "advertiseToDateTime")), salary_text=sal,
            employment_type=clean_text(it.findtext(NJ + "jobType")),
            requisition_id=it.findtext(NJ + "jobNumberSingle") or None,
            needs_detail=False, detail_ref=link,  # one feed request per agency; posting pages are not crawled
            extra={"department": clean_text(it.findtext(NJ + "department"))},
        ))
    return out






# ------------------------------------------------------------------------------------------------ Taleo Enterprise
@register("taleo", "Oracle Taleo Enterprise career sections (REST search the career page itself uses), e.g. MassCareers")
def taleo(cfg: dict, http: Http) -> list[RawJob]:
    host, portal, section = cfg["host"], cfg["portal"], cfg.get("section", "ex")
    url = f"https://{host}/careersection/rest/jobboard/searchjobs?lang=en&portal={portal}"
    filters = [{"id": k, "selectedValues": v} for k, v in (cfg.get("filters") or {}).items()]
    out, seen = [], set()
    for kw in cfg.get("keywords", [""]):
        page, total = 1, None
        while True:
            body = {"multilineEnabled": False, "sortingSelection": {"sortBySelectionParam": "3", "ascendingSortingOrder": "false"},
                    "fieldData": {"fields": {"KEYWORD": kw, "LOCATION": ""}, "valid": True},
                    "filterSelectionParam": {"searchFilterSelections": filters}, "pageNo": page}
            data = http.json("POST", url, json=body, headers={"Content-Type": "application/json", "tz": "GMT-05:00",
                                                              "X-Requested-With": "XMLHttpRequest"})
            reqs = data.get("requisitionList") or []
            paging = data.get("pagingData") or {}
            total = int(paging.get("totalCount") or 0)
            for rq in reqs:
                cn = str(rq.get("contestNo") or rq.get("jobId"))
                if cn in seen:
                    continue
                seen.add(cn)
                col = rq.get("column") or []
                loc = ""
                if len(col) > 1:
                    try:
                        locs = json.loads(col[1]) if str(col[1]).startswith("[") else [col[1]]
                        loc = "; ".join(str(x) for x in locs)
                    except ValueError:
                        loc = str(col[1])
                loc = re.sub(r"^United States-|^USA?-", "", loc).replace("Massachusetts-", "").strip()
                if loc and not re.search(r",\s*[A-Z]{2}$", loc) and cfg.get("state"):
                    loc = f"{loc.split(';')[0].split('-')[-1].strip()}, {cfg['state']}"
                link = f"https://{host}/careersection/{section}/jobdetail.ftl?lang=en&job={cn}"
                out.append(RawJob(source_key="", external_id=cn, title=clean_text(col[0] if col else ""), url=link,
                                  employer=cfg.get("employer", ""), location=loc, date_posted=iso_date(col[2] if len(col) > 2 else None),
                                  requisition_id=cn, needs_detail=True, detail_ref=link))
            if not reqs or page * int(paging.get("pageSize") or 25) >= total or page >= int(cfg.get("max_pages", 40)):
                break
            page += 1
    return out


@register_detail("taleo")
def taleo_detail(job: RawJob, http: Http) -> RawJob:
    r = http.get(job.detail_ref, headers=BROWSER_ACCEPT)
    if r.status_code == 404:
        job.extra["gone"] = True
    elif r.status_code == 200:
        # The description is embedded (escaped) in the page's initial data; take the longest text-like value.
        txt = r.text
        m = re.search(r"api\.fillList\('requisitionDescriptionInterface', 'descRequisition', \[(.*?)\]\);", txt, re.S)
        blob = m.group(1) if m else txt
        parts = re.findall(r"'((?:[^'\\]|\\.)*)'", blob)
        decoded = []
        for p in parts:
            try:
                p = bytes(p, "utf-8").decode("unicode_escape")
            except UnicodeDecodeError:
                pass
            decoded.append(htmllib.unescape(re.sub(r"%([0-9A-F]{2})", lambda x: chr(int(x.group(1), 16)), p)))
        longest = max(decoded, key=len) if decoded else ""
        job.description = html_to_text(longest)[:30000] if len(longest) > 300 else job.description
        sal = re.search(r"(Pay Grade|Salary Placement|Salary Range)[^.]{0,200}", job.description, re.I)
        if sal:
            job.salary_text = sal.group(0)
        dm = re.search(r"Closing Date[^0-9]{0,30}(\d{1,2}/\d{1,2}/\d{2,4})", job.description, re.I)
        if dm:
            job.deadline = iso_date(dm.group(1))
    job.needs_detail = False
    return job


# ------------------------------------------------------------------------------------------------ CivicPlus / CivicEngage
PLACEHOLDER = re.compile(r"(no (current )?(open|vacan|position)|there are no|not currently|check back)", re.I)


@register("civicplus", "CivicPlus/CivicEngage municipal 'Jobs.aspx' employment pages")
def civicplus(cfg: dict, http: Http) -> list[RawJob]:
    base = cfg["base_url"].rstrip("/")
    url = f"{base}/Jobs.aspx"
    r = http.get(url, check_robots=True, headers=BROWSER_ACCEPT)
    _ok(r, url)
    tree = HTMLParser(r.text)
    out, seen = [], set()
    for a in tree.css("a[href*='JobID=']"):
        full = urljoin(url, a.attributes.get("href"))
        m = re.search(r"JobID=([^&]+)", full)
        title = clean_text(a.text())
        if not m or m.group(1) in seen or not title or title.lower().startswith("full") or PLACEHOLDER.search(title):
            continue
        seen.add(m.group(1))
        out.append(RawJob(source_key="", external_id=m.group(1), title=title, url=full, employer=cfg.get("employer", ""),
                          default_city=cfg.get("city"), needs_detail=True, detail_ref=full))
    return out


@register_detail("civicplus")
def civicplus_detail(job: RawJob, http: Http) -> RawJob:
    r = http.get(job.detail_ref, check_robots=True, headers=BROWSER_ACCEPT)
    if r.status_code == 404:
        job.extra["gone"] = True
    elif r.status_code == 200:
        tree = HTMLParser(r.text)
        for junk in tree.css("div.formline, fieldset, nav, header, footer, .breadcrumbs, #ctl00_ctl00_MainContent_ModuleContent_ctl00_editJobControl_pnlEdit"):
            junk.decompose()
        node = tree.css_first("#ctl00_ctl00_MainContent_ModuleContent_ctl00_contentDiv") or tree.css_first(".jobDetail") \
            or tree.css_first("div.moduleContentNew") or tree.css_first("#moduleContent") or tree.css_first("main") or tree.body
        text = html_to_text(node.html if node else "")
        job.description = text[:30000]
        for lab, attr in (("Closing Date", "deadline"), ("Closes", "deadline"), ("Posted", "date_posted")):
            m = re.search(lab + r"[:\s]+([A-Z][a-z]+ \d{1,2}, \d{4}|\d{1,2}/\d{1,2}/\d{2,4})", text)
            if m and not getattr(job, attr):
                setattr(job, attr, iso_date(m.group(1)))
        m = re.search(r"(Salary|Pay Range|Wage|Rate of Pay)[^\n]{0,120}", text, re.I)
        if m and "$" in m.group(0):
            job.salary_text = m.group(0)
        m = re.search(r"Employment Type[:\s]+([^\n]+)", text)
        if m:
            job.employment_type = m.group(1)[:40]
    job.needs_detail = False
    return job


# ------------------------------------------------------------------------------------------------ Revize
@register("revize", "Revize CMS job module (job_detail_T…_R….php pages)")
def revize(cfg: dict, http: Http) -> list[RawJob]:
    url = cfg["list_url"]
    r = http.get(url, check_robots=True, headers=BROWSER_ACCEPT)
    _ok(r, url)
    out, seen = [], set()
    for a in HTMLParser(r.text).css("a[href*='job_detail_T']"):
        full = urljoin(url, a.attributes.get("href"))
        title = clean_text(a.text())
        if full in seen or not title or re.fullmatch(r"(read more|more|view)", title, re.I) or "application" in title.lower():
            continue
        seen.add(full)
        out.append(RawJob(source_key="", external_id=full.rsplit("/", 1)[-1], title=title, url=full, employer=cfg.get("employer", ""),
                          default_city=cfg.get("city"), needs_detail=True, detail_ref=full))
    return out


register_detail("revize")(generic_detail)


# ------------------------------------------------------------------------------------------------ WordPress REST
@register("wordpress", "WordPress sites that publish each vacancy as a post (wp-json REST API)")
def wordpress(cfg: dict, http: Http) -> list[RawJob]:
    base = cfg["base_url"].rstrip("/")
    params = {"per_page": 100, "_fields": "id,date,link,title,content,categories"}
    if cfg.get("categories"):
        params["categories"] = cfg["categories"]
    endpoint = f"{base}/wp-json/wp/v2/{cfg.get('post_type', 'posts')}"
    data = http.json("GET", endpoint, params=params)
    skip = re.compile(cfg.get("exclude_title") or r"(closed|filled|cancel+ed|results|eligibility list|exam schedule)", re.I)
    out = []
    for p in data if isinstance(data, list) else []:
        title = clean_text(htmllib.unescape((p.get("title") or {}).get("rendered") or ""))
        if not title or skip.search(title):
            continue
        desc = html_to_text((p.get("content") or {}).get("rendered") or "")
        if cfg.get("max_age_days"):
            d = iso_date(p.get("date"))
            if d and (time.time() - time.mktime(time.strptime(d, "%Y-%m-%d"))) > 86400 * int(cfg["max_age_days"]):
                continue
        dl = re.search(r"(closing date|deadline|apply by|posting closes?)[^0-9A-Za-z]{0,10}([A-Z][a-z]+ \d{1,2},? \d{4}|\d{1,2}/\d{1,2}/\d{2,4})", desc, re.I)
        out.append(RawJob(source_key="", external_id=str(p.get("id")), title=title, url=p.get("link"),
                          employer=cfg.get("employer", ""), default_city=cfg.get("city"), description=desc[:30000],
                          date_posted=iso_date(p.get("date")), deadline=iso_date(dl.group(2).replace(",", "")) if dl else None,
                          salary_text=_salary_from_text(desc)))
    return out


# ------------------------------------------------------------------------------------------------ UKG Ready (saashr)
@register("ukg_ready", "UKG Ready / Kronos Workforce Ready career portals (public recruitment JSON)")
def ukg_ready(cfg: dict, http: Http) -> list[RawJob]:
    host, cid = cfg["host"], cfg["company_id"]
    out, offset = [], 0
    while True:
        url = f"https://{host}/ta/rest/ui/recruitment/companies/%7C{cid}/job-requisitions"
        data = http.json("GET", url, params={"offset": offset, "size": 50, "sort": "desc", "ein_id": "", "lang": "en-US"},
                         headers={"Accept": "application/json"})
        reqs = data.get("job_requisitions") or []
        for j in reqs:
            loc = j.get("location") or {}
            pf, pt, freq = j.get("base_pay_from"), j.get("base_pay_to"), (j.get("base_pay_frequency") or "")
            sal = f"${pf} - ${pt or pf} {freq}".strip() if pf else None
            link = f"https://{host}/ta/{cid}.careers?ShowJob={j.get('id')}"
            out.append(RawJob(source_key="", external_id=str(j.get("id")), title=clean_text(j.get("job_title")), url=link,
                              employer=cfg.get("employer", ""),
                              location=", ".join(x for x in (loc.get("city"), loc.get("state")) if x) or cfg.get("city", ""),
                              description=html_to_text(j.get("job_description")), salary_text=sal,
                              employment_type=(j.get("employee_type") or {}).get("name"), remote=bool(j.get("is_remote_job")) or None))
        total = int((data.get("_paging") or {}).get("total") or 0)
        offset += 50
        if not reqs or offset >= total:
            break
    return out


# ------------------------------------------------------------------------------------------------ ADP Workforce Now
ADP_BASE = "https://workforcenow.adp.com/mascsr/default/careercenter/public/events/staffing/v1/job-requisitions"


@register("adp_wfn", "ADP Workforce Now public career centres (JSON the career page uses)")
def adp_wfn(cfg: dict, http: Http) -> list[RawJob]:
    cid, cc = cfg["cid"], cfg.get("ccId", "19000101_000001")
    out, skip = [], 0
    while True:
        params = {"cid": cid, "timeStamp": int(time.time() * 1000), "lang": "en_US", "ccId": cc, "locale": "en_US",
                  "$top": 50, "$skip": skip}
        data = http.json("GET", ADP_BASE, params=params, headers={"Accept": "application/json"})
        reqs = data.get("jobRequisitions") or []
        for j in reqs:
            locs = []
            for l in j.get("requisitionLocations") or []:
                a = l.get("address") or {}
                city = a.get("cityName")
                st = (a.get("countrySubdivisionLevel1") or {}).get("codeValue")
                locs.append(", ".join(x for x in (city, st) if x) or (l.get("nameCode") or {}).get("shortName") or "")
            jid = j.get("itemID")
            ext = next((f.get("stringValue") for f in ((j.get("customFieldGroup") or {}).get("stringFields") or [])
                        if (f.get("nameCode") or {}).get("codeValue") == "ExternalJobID" and f.get("stringValue")), None)
            if not locs:
                locs = [(l.get("nameCode") or {}).get("shortName") or "" for l in j.get("requisitionLocations") or []]
            out.append(RawJob(source_key="", external_id=str(jid), title=clean_text(j.get("requisitionTitle")),
                              url=f"https://workforcenow.adp.com/mascsr/default/mdf/recruitment/recruitment.html?cid={cid}&ccId={cc}&jobId={ext or jid}&lang=en_US",
                              employer=cfg.get("employer", ""), location="; ".join(clean_text(x) for x in locs if x) or cfg.get("city", ""),
                              date_posted=iso_date(j.get("postDate")), needs_detail=True,
                              detail_ref=f"{ADP_BASE}/{jid}?cid={cid}&timeStamp={int(time.time()*1000)}&lang=en_US&ccId={cc}&locale=en_US"))
        skip += len(reqs)
        total = int((data.get("meta") or {}).get("totalNumber") or 0)
        if not reqs or skip >= total:
            break
    return out


@register_detail("adp_wfn")
def adp_wfn_detail(job: RawJob, http: Http) -> RawJob:
    try:
        d = http.json("GET", job.detail_ref, headers={"Accept": "application/json"})
    except SourceError:
        job.needs_detail = False
        return job
    job.description = html_to_text(d.get("requisitionDescription") or "")[:30000]
    pay = d.get("payGradeRange") or {}
    lo, hi = (pay.get("minimumRate") or {}).get("amountValue"), (pay.get("maximumRate") or {}).get("amountValue")
    if lo:
        job.salary_text = f"${lo} - ${hi or lo} " + ((pay.get("minimumRate") or {}).get("unitCode", {}) or {}).get("shortName", "")
    else:
        job.salary_text = _salary_from_text(job.description)
    job.employment_type = ((d.get("workLevelCode") or {}).get("shortName")) or job.employment_type
    job.needs_detail = False
    return job


# ------------------------------------------------------------------------------------------------ Jobvite
@register("jobvite", "Jobvite hosted career pages (jobs.jobvite.com/{company}/jobs)")
def jobvite(cfg: dict, http: Http) -> list[RawJob]:
    url = f"https://jobs.jobvite.com/{cfg['company']}/jobs"
    r = http.get(url, headers=BROWSER_ACCEPT)
    _ok(r, url)
    out = []
    for row in HTMLParser(r.text).css("tr"):
        a = row.css_first("td.jv-job-list-name a")
        if not a:
            continue
        href = urljoin(url, a.attributes.get("href"))
        loc = row.css_first("td.jv-job-list-location")
        out.append(RawJob(source_key="", external_id=href.rstrip("/").rsplit("/", 1)[-1], title=clean_text(a.text()), url=href,
                          employer=cfg.get("employer", ""), location=clean_text(loc.text() if loc else ""),
                          needs_detail=True, detail_ref=href))
    return out


@register_detail("jobvite")
def jobvite_detail(job: RawJob, http: Http) -> RawJob:
    r = http.get(job.detail_ref, headers=BROWSER_ACCEPT)
    if r.status_code == 404:
        job.extra["gone"] = True
    elif r.status_code == 200:
        node = HTMLParser(r.text).css_first(".jv-job-detail-description")
        job.description = html_to_text(node.html if node else "")[:30000]
        job.salary_text = _salary_from_text(job.description)
    job.needs_detail = False
    return job


# ------------------------------------------------------------------------------------------------ JazzHR
@register("jazzhr", "JazzHR hosted job boards ({sub}.applytojob.com)")
def jazzhr(cfg: dict, http: Http) -> list[RawJob]:
    url = f"https://{cfg['subdomain']}.applytojob.com/apply/jobs/"
    r = http.get(url, headers=BROWSER_ACCEPT)
    _ok(r, url)
    out, seen = [], set()
    for li in HTMLParser(r.text).css("li.list-group-item, div.job-listing, tr"):
        a = li.css_first("a[href*='/apply/']")
        if not a:
            continue
        href = urljoin(url, a.attributes.get("href"))
        if "/details/" not in href and not re.search(r"/apply/[A-Za-z0-9]{8,}/", href):
            continue
        if href in seen:
            continue
        seen.add(href)
        loc = li.css_first("li i.fa-map-marker") or li.css_first(".list-group-item-text") or li.css_first("ul")
        out.append(RawJob(source_key="", external_id=href.rstrip("/").split("/")[-2] if href.endswith("/") else href.rsplit("/", 1)[-1],
                          title=clean_text(a.text()), url=href, employer=cfg.get("employer", ""),
                          location=clean_text((loc.parent.text() if loc and loc.tag == "i" else loc.text() if loc else "")),
                          needs_detail=True, detail_ref=href))
    return out


@register_detail("jazzhr")
def jazzhr_detail(job: RawJob, http: Http) -> RawJob:
    r = http.get(job.detail_ref, headers=BROWSER_ACCEPT)
    if r.status_code == 404:
        job.extra["gone"] = True
    elif r.status_code == 200:
        jp = parse_jsonld_jobposting(r.text)
        if jp:
            for k in ("description", "date_posted", "deadline", "salary_text", "employment_type", "location"):
                if jp.get(k):
                    setattr(job, k, jp[k])
        else:
            node = HTMLParser(r.text).css_first("#job-description") or HTMLParser(r.text).css_first(".job-details")
            job.description = html_to_text(node.html if node else "")[:30000]
        job.salary_text = job.salary_text or _salary_from_text(job.description)
    job.needs_detail = False
    return job


# ------------------------------------------------------------------------------------------------ Paylocity (page data)
@register("paylocity_page", "Paylocity recruiting job list page (window.pageData JSON)")
def paylocity_page(cfg: dict, http: Http) -> list[RawJob]:
    url = f"https://recruiting.paylocity.com/recruiting/jobs/All/{cfg['guid']}"
    r = http.get(url, headers=BROWSER_ACCEPT)
    _ok(r, url)
    m = re.search(r"window\.pageData\s*=\s*(\{.*?\});\s*\n", r.text, re.S)
    if not m:
        raise SourceError("Paylocity pageData not found")
    data = json.loads(m.group(1))
    out = []
    for j in data.get("Jobs") or []:
        loc = j.get("JobLocation") or {}
        link = f"https://recruiting.paylocity.com/Recruiting/Jobs/Details/{j.get('JobId')}"
        out.append(RawJob(source_key="", external_id=str(j.get("JobId")), title=clean_text(j.get("JobTitle")), url=link,
                          employer=cfg.get("employer", ""),
                          location=", ".join(x for x in (loc.get("City"), loc.get("State")) if x) or clean_text(j.get("LocationName")),
                          date_posted=iso_date(j.get("PublishedDate")), remote=bool(j.get("IsRemote")) or None,
                          needs_detail=True, detail_ref=link))
    return out


@register_detail("paylocity_page")
def paylocity_detail(job: RawJob, http: Http) -> RawJob:
    r = http.get(job.detail_ref, headers=BROWSER_ACCEPT)
    if r.status_code == 404:
        job.extra["gone"] = True
    elif r.status_code == 200:
        jp = parse_jsonld_jobposting(r.text)
        if jp and jp.get("description"):
            job.description = jp["description"]
            job.salary_text = jp.get("salary_text") or _salary_from_text(jp["description"])
            job.employment_type = jp.get("employment_type") or job.employment_type
            job.deadline = jp.get("deadline") or job.deadline
        else:
            node = HTMLParser(r.text).css_first(".job-preview-details") or HTMLParser(r.text).body
            job.description = html_to_text(node.html if node else "")[:30000]
            job.salary_text = _salary_from_text(job.description)
    job.needs_detail = False
    return job


# ------------------------------------------------------------------------------------------------ Teamtailor
TT = "{https://teamtailor.com/locations}"


@register("teamtailor", "Teamtailor career sites (jobs.rss)")
def teamtailor(cfg: dict, http: Http) -> list[RawJob]:
    url = cfg["feed_url"]
    r = http.get(url)
    _ok(r, url)
    root = ET.fromstring(r.content)
    out = []
    for it in root.iter("item"):
        city = ""
        for loc in it.iter(TT + "location"):
            c, s = loc.findtext(TT + "city"), loc.findtext(TT + "state") or loc.findtext(TT + "region")
            city = ", ".join(x for x in (c, s) if x)
            break
        desc = html_to_text(it.findtext("description") or "")
        out.append(RawJob(source_key="", external_id=it.findtext("guid") or it.findtext("link"), title=clean_text(it.findtext("title")),
                          url=it.findtext("link"), employer=cfg.get("employer", ""), location=city or cfg.get("city", ""),
                          description=desc, date_posted=iso_date(it.findtext("pubDate")), salary_text=_salary_from_text(desc),
                          remote=(it.findtext("remoteStatus") or "").lower() == "fully" or None,
                          hybrid=(it.findtext("remoteStatus") or "").lower() == "hybrid" or None))
    return out


# ------------------------------------------------------------------------------------------------ PageUp People
@register("pageup", "PageUp People career sites (listing page with all jobs; job page for details)")
def pageup(cfg: dict, http: Http) -> list[RawJob]:
    base = cfg["base_url"].rstrip("/")
    url = cfg.get("list_url") or f"{base}/en-us/listing/?page=1&page-items=500"
    r = http.get(url, headers=BROWSER_ACCEPT)
    _ok(r, url)
    tree = HTMLParser(r.text)
    out, seen = [], set()
    for a in tree.css("a.job-link"):
        href = urljoin(url, a.attributes.get("href"))
        m = re.search(r"/job/(\d+)", href)
        if not m or m.group(1) in seen:
            continue
        seen.add(m.group(1))
        row = a.parent
        for _ in range(3):
            if row is not None and row.css_first("span.location"):
                break
            row = row.parent if row is not None else None
        loc = row.css_first("span.location") if row is not None else None
        closes = row.css_first("time") if row is not None else None
        out.append(RawJob(source_key="", external_id=m.group(1), title=clean_text(a.text()), url=href, employer=cfg.get("employer", ""),
                          location=clean_text(loc.text() if loc else "") or cfg.get("city", ""),
                          deadline=iso_date(closes.attributes.get("datetime")) if closes else None,
                          needs_detail=True, detail_ref=href))
    return out


@register_detail("pageup")
def pageup_detail(job: RawJob, http: Http) -> RawJob:
    r = http.get(job.detail_ref, headers=BROWSER_ACCEPT)
    if r.status_code == 404:
        job.extra["gone"] = True
    elif r.status_code == 200:
        tree = HTMLParser(r.text)
        node = tree.css_first("#job-content") or tree.css_first("#job-details") or tree.css_first("main") or tree.body
        text = html_to_text(node.html if node else "")
        job.description = text[:30000]
        job.salary_text = _salary_from_text(text) or job.salary_text
        m = re.search(r"Applications? close[s]?:?\s*([^\n]+)", text, re.I)
        if m and not job.deadline:
            job.deadline = iso_date(re.sub(r"\s+(Eastern|EST|EDT).*", "", m.group(1)).strip())
        m = re.search(r"Work type:?\s*([^\n]+)", text, re.I)
        if m:
            job.employment_type = m.group(1)[:40]
    job.needs_detail = False
    return job


# ------------------------------------------------------------------------------------------------ AISNE (independent schools)
@register("aisne", "AISNE (Association of Independent Schools in New England) job board – site RSS feed + posting pages")
def aisne(cfg: dict, http: Http) -> list[RawJob]:
    # robots.txt disallows the faceted search URLs (/jobs/*?), so use the published feed (newest first) and let the
    # pipeline screen titles before any posting page (which carries the school and town) is fetched.
    out, seen = [], set()
    for page in range(1, int(cfg.get("max_pages", 6)) + 1):
        url = "https://aisne.org/feed/?post_type=jobs" + (f"&paged={page}" if page > 1 else "")
        r = http.get(url)
        if r.status_code == 404:
            break
        _ok(r, url)
        try:
            items = ET.fromstring(r.content).findall(".//item")
        except ET.ParseError as e:
            raise SourceError(f"bad feed XML: {e}") from e
        for it in items:
            href = (it.findtext("link") or "").strip()
            if not href or href in seen:
                continue
            seen.add(href)
            out.append(RawJob(source_key="", external_id=href.rstrip("/").rsplit("/", 1)[-1], title=clean_text(it.findtext("title")),
                              url=href, date_posted=iso_date(it.findtext("pubDate")), sector_hint="k12", needs_detail=True,
                              detail_ref=href, extra={"aggregator": "AISNE", "location_after_detail": True}))
        if len(items) < 10:
            break
    return out


@register_detail("aisne")
def aisne_detail(job: RawJob, http: Http) -> RawJob:
    r = http.get(job.detail_ref, check_robots=True, headers=BROWSER_ACCEPT)
    if r.status_code == 404:
        job.extra["gone"] = True
    elif r.status_code == 200:
        tree = HTMLParser(r.text)
        node = tree.css_first(".entry-content") or tree.css_first("article") or tree.css_first("main")
        text = html_to_text(node.html if node else "")
        job.description = text[:30000]
        job.salary_text = _salary_from_text(text)
        school = tree.css_first("h4.school-name") or tree.css_first(".school-name") or tree.css_first(".job-school")
        if school:
            m = re.match(r"(.+?),\s*([^,]+),\s*([A-Z]{2})$", clean_text(school.text()))
            if m:
                job.employer, job.location = m.group(1), f"{m.group(2)}, {m.group(3)}"
            else:
                job.employer = clean_text(school.text())
        ext = None
        for a in tree.css("a[href]"):
            t = clean_text(a.text()).lower()
            h = a.attributes.get("href") or ""
            if ("apply" in t or "more information" in t) and h.startswith("http") and "aisne.org" not in h:
                ext = h
                break
        if ext:
            job.apply_url = ext
    job.needs_detail = False
    return job


# ------------------------------------------------------------------------------------------------ Edlio / Blackbaud school CMSs
@register("edlio", "Edlio school websites (/apps/jobs/)")
def edlio(cfg: dict, http: Http) -> list[RawJob]:
    base = cfg["base_url"].rstrip("/")
    url = f"{base}/apps/jobs/"
    r = http.get(url, check_robots=True, headers=BROWSER_ACCEPT)
    _ok(r, url)
    out, seen = [], set()
    for a in HTMLParser(r.text).css("a[href*='show_job.jsp']"):
        href = urljoin(url, a.attributes.get("href"))
        m = re.search(r"REC_ID=(\d+)", href)
        if not m or m.group(1) in seen:
            continue
        seen.add(m.group(1))
        out.append(RawJob(source_key="", external_id=m.group(1), title=clean_text(a.text()), url=href, employer=cfg.get("employer", ""),
                          default_city=cfg.get("city"), needs_detail=True, detail_ref=href))
    return out


register_detail("edlio")(generic_detail)


@register("blackbaud", "Blackbaud (myschoolapp) school employment pages ('lists' blocks)")
def blackbaud(cfg: dict, http: Http) -> list[RawJob]:
    url = cfg["list_url"]
    r = http.get(url, check_robots=True, headers=BROWSER_ACCEPT)
    _ok(r, url)
    out, seen = [], set()
    tree = HTMLParser(r.text)
    for a in tree.css("a[href*='list-detail']"):
        href = urljoin(url, a.attributes.get("href"))
        if href in seen:
            continue
        seen.add(href)
        title = clean_text(a.text())
        node = a.parent
        for _ in range(4):
            if node is None:
                break
            h = node.css_first("h4") or node.css_first("h3")
            if h:
                title = clean_text(h.text())
                break
            node = node.parent
        out.append(RawJob(source_key="", external_id=re.sub(r".*pk=", "", href), title=title, url=href, employer=cfg.get("employer", ""),
                          default_city=cfg.get("city"), needs_detail=True, detail_ref=href))
    return out


register_detail("blackbaud")(generic_detail)


# ------------------------------------------------------------------------------------------------ Madgex HTML search (Chronicle)
@register("madgex_search", "Madgex board keyword search (e.g. Chronicle Jobs) filtered to one recruiter – for colleges whose own ATS blocks automated access")
def madgex_search(cfg: dict, http: Http) -> list[RawJob]:
    board = cfg.get("board", "jobs.chronicle.com")
    recruiter = cfg.get("recruiter", "").lower()
    out, seen = [], set()
    for page in range(1, int(cfg.get("max_pages", 3)) + 1):
        url = (f"https://{board}{cfg['path']}?Page={page}" if cfg.get("path")
               else f"https://{board}/jobs/?Keywords={cfg['keywords']}&Page={page}")
        r = http.get(url, check_robots=True, headers=BROWSER_ACCEPT)
        _ok(r, url)
        chunks = r.text.split("lister__header")[1:]
        for ch in chunks:
            m = re.search(r'href="\s*(/job/(\d+)/[^"\s]*)\s*"[^>]*>(.*?)</a>', ch, re.S)
            if not m or m.group(2) in seen:
                continue
            rec = re.search(r'lister__meta-item--recruiter"[^>]*>(.*?)<', ch, re.S)
            loc = re.search(r'lister__meta-item--location"[^>]*>(.*?)<', ch, re.S)
            sal = re.search(r'lister__meta-item--salary"[^>]*>(.*?)<', ch, re.S)
            rname = clean_text(htmllib.unescape(rec.group(1))) if rec else ""
            if recruiter and rname.lower() != recruiter:
                continue
            seen.add(m.group(2))
            link = f"https://{board}{m.group(1)}"
            out.append(RawJob(source_key="", external_id=m.group(2), title=clean_text(htmllib.unescape(re.sub("<[^>]+>", "", m.group(3)))),
                              url=link, employer=rname or cfg.get("employer", ""),
                              location=clean_text(htmllib.unescape(loc.group(1))) if loc else cfg.get("city", ""),
                              salary_text=clean_text(htmllib.unescape(sal.group(1))) if sal and "$" in sal.group(1) else None,
                              sector_hint="higher_ed", needs_detail=True, detail_ref=link, extra={"aggregator": "Chronicle Jobs"}))
        if len(chunks) < 20:
            break
    return out


register_detail("madgex_search")(generic_detail)


# ------------------------------------------------------------------------------------------------ iCIMS Jibe front ends
@register("jibe", "iCIMS Jibe career sites (/api/jobs JSON)")
def jibe(cfg: dict, http: Http) -> list[RawJob]:
    base = (cfg.get("base_url") or f"https://{cfg['host']}").rstrip("/")
    out, page = [], 1
    while page <= int(cfg.get("max_pages", 10)):
        params = {"page": page, "limit": 100}
        if cfg.get("location"):
            params.update({"location": cfg["location"], "stretch": cfg.get("radius_miles", 30), "stretchUnit": "MILES"})
        data = http.json("GET", f"{base}/api/jobs", params=params)
        jobs = data.get("jobs") or []
        for w in jobs:
            j = w.get("data") or w
            loc = ", ".join(x for x in (j.get("city"), j.get("state")) if x)
            out.append(RawJob(source_key="", external_id=str(j.get("req_id") or j.get("slug")), title=clean_text(j.get("title")),
                              url=f"{base}/{cfg.get('job_path', 'careers-home/jobs')}/{j.get('slug') or j.get('req_id')}", apply_url=j.get("apply_url"),
                              employer=cfg.get("employer", "") or j.get("hiring_organization") or "", location=loc or clean_text(j.get("full_location")),
                              description=html_to_text(j.get("description")), date_posted=iso_date(j.get("posted_date") or j.get("create_date")),
                              employment_type=j.get("employment_type"), requisition_id=j.get("req_id"),
                              salary_text=_salary_from_text(html_to_text(j.get("description")))))
        if len(jobs) < 100:
            break
        page += 1
    return out


# ------------------------------------------------------------------------------------------------ ClearCompany
@register("clearcompany", "ClearCompany career sites (careers-api JSON)")
def clearcompany(cfg: dict, http: Http) -> list[RawJob]:
    data = http.json("GET", f"https://careers-api.clearcompany.com/v1/{cfg['site_id']}")
    out = []
    for j in data.get("results") or []:
        locs = j.get("locations") or []
        loc = ", ".join(x for x in ((locs[0].get("city"), locs[0].get("subdivision")) if locs else ()) if x) or clean_text(j.get("location"))
        desc = html_to_text(j.get("description"))
        out.append(RawJob(source_key="", external_id=str(j.get("id")), title=clean_text(j.get("positionTitle")),
                          url=j.get("applyLink") or "", employer=cfg.get("employer", ""), location=loc, description=desc,
                          salary_text=_salary_from_text(desc)))
    return out


# ------------------------------------------------------------------------------------------------ Pinpoint
@register("pinpoint", "Pinpoint career sites (postings.json)")
def pinpoint(cfg: dict, http: Http) -> list[RawJob]:
    data = http.json("GET", f"https://{cfg['subdomain']}.pinpointhq.com/postings.json")
    out = []
    for j in data.get("data") or []:
        loc = j.get("location") or {}
        desc = html_to_text(" ".join(str(j.get(k) or "") for k in ("description", "key_responsibilities", "skills_knowledge_expertise", "benefits")))
        lo, hi = j.get("compensation_minimum"), j.get("compensation_maximum")
        sal = f"${lo} - ${hi or lo} {j.get('compensation_frequency') or ''}" if lo and j.get("compensation_visible", True) else _salary_from_text(desc)
        out.append(RawJob(source_key="", external_id=str(j.get("id")), title=clean_text(j.get("title")), url=j.get("url") or "",
                          employer=cfg.get("employer", ""), location=", ".join(x for x in (loc.get("city"), loc.get("province")) if x) or clean_text(loc.get("name")),
                          description=desc, deadline=iso_date(j.get("deadline_at")), salary_text=sal,
                          employment_type=j.get("employment_type_text"),
                          remote=(j.get("workplace_type_text") or "").lower() == "remote" or None,
                          hybrid=(j.get("workplace_type_text") or "").lower() == "hybrid" or None))
    return out


# ------------------------------------------------------------------------------------------------ HealthcareSource / Symplr
@register("healthcaresource", "HealthcareSource / Symplr Position Manager job search API")
def healthcaresource(cfg: dict, http: Http) -> list[RawJob]:
    client = cfg["client"]
    out, start = [], 0
    while True:
        body = {"from": start, "size": 100, "query": {"bool": {"must": {"match_all": {}}}}}
        d = http.json("POST", f"https://pm.healthcaresource.com/JobseekerSearchAPI/{client}/api/Search", json=body)
        hits = (d.get("hits") or {}).get("hits") or []
        for h in hits:
            s = h.get("_source") or {}
            jid = str(s.get("documentId", "_")).split("_")[-1]
            addr = (s.get("jobLocation") or {}).get("address") or {}
            out.append(RawJob(source_key="", external_id=jid, title=clean_text(s.get("title") or s.get("name")),
                              url=f"https://pm.healthcaresource.com/cs/{client}#/job/{jid}", employer=cfg.get("employer", ""),
                              location=", ".join(x for x in (addr.get("addressLocality"), addr.get("addressRegion")) if x) or cfg.get("city", ""),
                              description=html_to_text(s.get("description") or ""), date_posted=iso_date(s.get("datePosted")),
                              employment_type=s.get("employmentType") if isinstance(s.get("employmentType"), str) else None))
        total = ((d.get("hits") or {}).get("total") or {}).get("value", 0)
        start += 100
        if not hits or start >= int(total) or start >= 1000:
            break
    return out


# ------------------------------------------------------------------------------------------------ Rippling
@register("rippling", "Rippling ATS public job boards")
def rippling(cfg: dict, http: Http) -> list[RawJob]:
    data = http.json("GET", f"https://api.rippling.com/platform/api/ats/v1/board/{cfg['board_slug']}/jobs")
    return [RawJob(source_key="", external_id=str(j.get("uuid")), title=clean_text(j.get("name")), url=j.get("url") or "",
                   employer=cfg.get("employer", ""), location=clean_text((j.get("workLocation") or {}).get("label")) or cfg.get("city", ""),
                   needs_detail=True, detail_ref=j.get("url")) for j in (data if isinstance(data, list) else [])]


register_detail("rippling")(generic_detail)


# ------------------------------------------------------------------------------------------------ Phenom
@register("phenom", "Phenom People career sites (search widget JSON), filtered by state")
def phenom(cfg: dict, http: Http) -> list[RawJob]:
    host = cfg["host"]
    out, start = [], 0
    while True:
        body = {"lang": "en_us", "deviceType": "desktop", "country": "us", "pageName": "search-results", "ddoKey": "refineSearch",
                "sortBy": "", "subsearch": "", "from": start, "jobs": True, "counts": True, "all_fields": ["category", "state", "city"],
                "size": 50, "clearAll": False, "jdsource": "facets", "isSliderEnable": False, "pageId": "page20",
                "siteType": "external", "keywords": cfg.get("keywords", ""), "global": True,
                "selected_fields": cfg.get("selected_fields", {"state": ["Rhode Island"]}), "locationData": {}}
        d = (http.json("POST", f"https://{host}/widgets", json=body) or {}).get("refineSearch") or {}
        jobs = (d.get("data") or {}).get("jobs") or []
        keep_states = set(cfg.get("keep_states", ["Rhode Island", "Massachusetts"]))
        for j in jobs:
            states = {j.get("state")} | {str(x).split(",")[-2].strip() for x in (j.get("multi_location") or []) if str(x).count(",") >= 2}
            if keep_states and not (states & keep_states) and "remote" not in str(j.get("location") or "").lower():
                continue
            if j.get("state") not in keep_states:
                local = [str(x) for x in (j.get("multi_location") or []) if any(st in str(x) for st in keep_states)]
                if local:
                    j["location"], j["city"], j["state"] = local[0], local[0].split(",")[0], None
            out.append(RawJob(source_key="", external_id=str(j.get("jobId")), title=clean_text(j.get("title")),
                              url=f"https://{host}{cfg.get('job_path', '/us/en/job/')}{j.get('jobId')}", employer=cfg.get("employer", ""),
                              location=", ".join(x for x in (j.get("city"), j.get("state")) if x) or clean_text(j.get("location")),
                              description=clean_text(j.get("descriptionTeaser")), date_posted=iso_date(j.get("postedDate")),
                              needs_detail=True, detail_ref=f"https://{host}{cfg.get('job_path', '/us/en/job/')}{j.get('jobId')}"))
        start += 50
        if not jobs or start >= int(d.get("totalHits") or 0) or start >= int(cfg.get("max_results", 600)):
            break
    return out


register_detail("phenom")(generic_detail)
