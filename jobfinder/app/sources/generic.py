"""Generic adapters: schema.org JobPosting pages, plain HTML career pages, RSS/Atom feeds."""
from __future__ import annotations

import json
import re
import xml.etree.ElementTree as ET
from urllib.parse import urljoin, urlsplit

from selectolax.lexbor import LexborHTMLParser as HTMLParser

from ..normalize import clean_text, html_to_text
from .base import Http, RawJob, SourceError, iso_date, register, register_detail


def _iter_jsonld(markup: str):
    tree = HTMLParser(markup)
    for s in tree.css('script[type="application/ld+json"]'):
        try:
            data = json.loads(s.text(strip=True) or "null")
        except ValueError:
            continue
        stack = [data]
        while stack:
            d = stack.pop()
            if isinstance(d, list):
                stack.extend(d)
            elif isinstance(d, dict):
                if "@graph" in d:
                    stack.extend(d["@graph"] if isinstance(d["@graph"], list) else [d["@graph"]])
                yield d


def parse_jsonld_jobposting(markup: str) -> dict | None:
    for d in _iter_jsonld(markup):
        t = d.get("@type")
        if t == "JobPosting" or (isinstance(t, list) and "JobPosting" in t):
            return jobposting_to_dict(d)
    return None


def jobposting_to_dict(d: dict) -> dict:
    loc = d.get("jobLocation")
    locs = loc if isinstance(loc, list) else [loc] if loc else []
    loc_strs = []
    for l in locs:
        a = (l or {}).get("address") or {}
        if isinstance(a, str):
            loc_strs.append(a)
        else:
            parts = [a.get("addressLocality"), a.get("addressRegion"), a.get("postalCode")]
            loc_strs.append(", ".join(str(p) for p in parts if p))
    sal = d.get("baseSalary") or {}
    salary_text = None
    if isinstance(sal, dict):
        v = sal.get("value") or {}
        if isinstance(v, dict):
            lo, hi, unit = v.get("minValue") or v.get("value"), v.get("maxValue"), (v.get("unitText") or "").lower()
            if lo:
                salary_text = f"${lo}{(' - $' + str(hi)) if hi else ''} per {unit or 'year'}"
        elif v:
            salary_text = f"${v} per {(sal.get('unitText') or 'year').lower()}"
    org = d.get("hiringOrganization") or {}
    ident = d.get("identifier")
    req = ident.get("value") if isinstance(ident, dict) else ident if isinstance(ident, str) else None
    remote = d.get("jobLocationType") == "TELECOMMUTE"
    et = d.get("employmentType")
    return {
        "title": clean_text(d.get("title")),
        "description": html_to_text(d.get("description")),
        "date_posted": iso_date(d.get("datePosted")),
        "deadline": iso_date(d.get("validThrough")),
        "employer": clean_text(org.get("name") if isinstance(org, dict) else org),
        "location": "; ".join(s for s in loc_strs if s),
        "salary_text": salary_text,
        "employment_type": ", ".join(et) if isinstance(et, list) else et,
        "requisition_id": str(req) if req else None,
        "remote": remote,
        "url": d.get("url"),
    }


@register("jsonld_list", "Career page listing links to individual postings that carry schema.org JobPosting data")
def jsonld_list(cfg: dict, http: Http) -> list[RawJob]:
    """cfg: list_url, link_pattern (regex on href), optional title_selector."""
    return html_list(cfg, http)


@register("html", "Plain HTML careers page: links matching a pattern; detail pages parsed for JSON-LD or main text")
def html_list(cfg: dict, http: Http) -> list[RawJob]:
    url = cfg["list_url"]
    r = http.get(url, check_robots=True)
    if r.status_code != 200:
        raise SourceError(f"HTTP {r.status_code} from {url}")
    # A listing page may itself carry several JobPosting objects.
    postings = [jobposting_to_dict(d) for d in _iter_jsonld(r.text)
                if d.get("@type") == "JobPosting" or (isinstance(d.get("@type"), list) and "JobPosting" in d["@type"])]
    out = []
    if postings and not cfg.get("link_pattern"):
        for i, p in enumerate(postings):
            u = p.get("url") or url
            out.append(RawJob(source_key="", external_id=p.get("requisition_id") or u + f"#{i}", title=p["title"], url=u,
                              employer=p.get("employer") or cfg.get("employer", ""), location=p.get("location", ""),
                              description=p.get("description", ""), date_posted=p.get("date_posted"), deadline=p.get("deadline"),
                              salary_text=p.get("salary_text"), employment_type=p.get("employment_type"),
                              remote=p.get("remote") or None))
        return out
    pat = re.compile(cfg.get("link_pattern") or r"(job|career|position|posting|opening|employment|vacanc)", re.I)
    default_ex = r"(login|sign[- ]?in|benefits|faq|privacy|apply-?now$|#|mailto:" + ("" if cfg.get("allow_pdf") else r"|\.pdf$") + ")"
    exclude = re.compile(cfg.get("exclude_pattern") or default_ex, re.I)
    tree = HTMLParser(r.text)
    scope = tree.css_first(cfg["container_selector"]) if cfg.get("container_selector") else tree.body
    seen = set()
    for a in (scope.css("a[href]") if scope else []):
        href = a.attributes.get("href") or ""
        full = urljoin(url, href)
        if not pat.search(full) or exclude.search(full) or full.rstrip("/") == url.rstrip("/"):
            continue
        if urlsplit(full).netloc and cfg.get("same_host", True) and urlsplit(full).netloc != urlsplit(url).netloc \
                and not cfg.get("allow_hosts"):
            continue
        title = clean_text(a.text())
        if len(title) < 6 or len(title) > 140 or full in seen:
            continue
        if re.fullmatch(r"(read more|learn more|view|details|apply|more|click here|view all.*|see all.*|current openings)", title, re.I):
            continue
        seen.add(full)
        is_pdf = full.lower().endswith(".pdf")
        out.append(RawJob(source_key="", external_id=full, title=title, url=full, employer=cfg.get("employer", ""),
                          needs_detail=not is_pdf, detail_ref=full,
                          extra={"pdf": True, "note": "Vacancy is a PDF document; open it for full details"} if is_pdf else {}))
    return out[: int(cfg.get("max_links", 80))]


def generic_detail(job: RawJob, http: Http) -> RawJob:
    r = http.get(job.detail_ref, check_robots=True)
    if r.status_code == 404:
        job.extra["gone"] = True
    elif r.status_code == 200 and "html" in r.headers.get("content-type", "html"):
        jp = parse_jsonld_jobposting(r.text)
        if jp:
            job.title = jp["title"] or job.title
            for k in ("description", "date_posted", "deadline", "salary_text", "employment_type", "location", "requisition_id"):
                if jp.get(k):
                    setattr(job, k, jp[k])
            if jp.get("employer") and not job.employer:
                job.employer = jp["employer"]
        else:
            tree = HTMLParser(r.text)
            node = tree.css_first("main") or tree.css_first("article") or tree.css_first("#content") or tree.body
            job.description = html_to_text(node.html if node else "")[:30000]
    job.needs_detail = False
    return job


register_detail("html")(generic_detail)
register_detail("jsonld_list")(generic_detail)


@register("rss", "RSS 2.0 / Atom job feeds")
def rss(cfg: dict, http: Http) -> list[RawJob]:
    url = cfg["feed_url"]
    r = http.get(url)
    if r.status_code != 200:
        raise SourceError(f"HTTP {r.status_code} from {url}")
    try:
        root = ET.fromstring(r.content)
    except ET.ParseError as e:
        raise SourceError(f"bad feed XML: {e}") from e
    out = []
    atom = "{http://www.w3.org/2005/Atom}"
    items = root.findall(".//item") or root.findall(f".//{atom}entry")
    for it in items:
        def g(tag):
            v = it.findtext(tag)
            return v if v is not None else it.findtext(atom + tag)
        link = g("link") or ""
        if not link:
            le = it.find(atom + "link")
            link = le.get("href") if le is not None else ""
        title = clean_text(g("title"))
        desc = html_to_text(g("description") or g("content") or g("summary") or "")
        employer, location = cfg.get("employer", ""), ""
        if cfg.get("title_format") == "title_at_employer" and " at " in title:
            title, employer = title.rsplit(" at ", 1)
        m = re.search(r"\b([A-Z][A-Za-z .'-]+,\s*(RI|MA|CT|Rhode Island|Massachusetts))\b", desc[:500] + " " + title)
        if m:
            location = m.group(1)
        out.append(RawJob(source_key="", external_id=g("guid") or link, title=title, url=link, employer=employer,
                          location=location, description=desc, date_posted=iso_date(g("pubDate") or g("published") or g("updated")),
                          needs_detail=bool(cfg.get("fetch_detail")), detail_ref=link))
    return out


register_detail("rss")(generic_detail)
