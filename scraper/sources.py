"""Fetchers for each job source. Each returns a list of normalised job dicts.

Only public, documented job-board endpoints are used (the same JSON the
employers' own career pages load). Sources that refuse or rate-limit us are
skipped and reported, never forced.
"""
import hashlib, html, json, os, re, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

import config
import salary as sal

UA = "Mozilla/5.0 (compatible; job-radar/1.0; personal job search)"


class SourceError(Exception):
    pass


def http_json(url, data=None, headers=None, timeout=30, retries=2):
    h = {"User-Agent": UA, "Accept": "application/json"}
    if data is not None:
        h["Content-Type"] = "application/json"
    h.update(headers or {})
    body = json.dumps(data).encode() if data is not None else None
    last = None
    for attempt in range(retries + 1):
        try:
            req = urllib.request.Request(url, data=body, headers=h)
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            last = e
            if e.code in (429, 502, 503, 504) and attempt < retries:
                time.sleep(3 * (attempt + 1))
                continue
            raise SourceError(f"HTTP {e.code}")
        except Exception as e:  # timeouts, DNS, bad JSON
            last = e
            if attempt < retries:
                time.sleep(2)
                continue
            raise SourceError(type(e).__name__)
    raise SourceError(str(last))


def strip_html(s):
    if not s:
        return ""
    s = html.unescape(s)
    s = re.sub(r"(?is)<(script|style).*?</\1>", " ", s)
    s = re.sub(r"(?i)<br\s*/?>|</p>|</li>|</h\d>|</div>", "\n", s)
    s = re.sub(r"(?i)<li[^>]*>", "\n• ", s)
    s = re.sub(r"<[^>]+>", " ", s)
    s = html.unescape(s)
    s = re.sub(r"[ \t\r\f\v]+", " ", s)
    s = re.sub(r"\n\s*\n+", "\n", s)
    return s.strip()


def job(**k):
    base = dict(source="", source_id="", company="", title="", location="", url="", posted=None, desc="",
                salary_min=None, salary_max=None, salary_from=None, remote=False, workplace=None, lat=None, lon=None)
    base.update(k)
    return base


# --------------------------------------------------------------------------- Greenhouse
def greenhouse(token, name, keep):
    d = http_json(f"https://boards-api.greenhouse.io/v1/boards/{token}/jobs?content=true")
    out = []
    for x in d.get("jobs", []):
        loc = (x.get("location") or {}).get("name") or ""
        offices = ", ".join(o.get("name", "") for o in x.get("offices") or [])
        loc_full = loc if not offices or offices.lower() in loc.lower() else f"{loc} | {offices}"
        j = job(source="greenhouse", source_id=f"gh-{token}-{x['id']}", company=x.get("company_name") or name,
                title=x.get("title", "").strip(), location=loc_full, url=x.get("absolute_url"),
                posted=x.get("first_published") or x.get("updated_at"), desc=strip_html(x.get("content")))
        if keep(j):
            out.append(j)

    def enrich(j):
        lo, hi = sal.parse_text(j["desc"])
        if lo is None:
            try:
                jid = j["source_id"].rsplit("-", 1)[1]
                dd = http_json(f"https://boards-api.greenhouse.io/v1/boards/{token}/jobs/{jid}?pay_transparency=true", retries=1)
                ranges = dd.get("pay_input_ranges") or []
                ma = [r for r in ranges if re.search(r"massachusetts|boston|\bma\b|tier 1|zone 1", (r.get("title") or "") + " " + (r.get("blurb") or ""), re.I)]
                pick = (ma or sorted(ranges, key=lambda r: -(r.get("max_cents") or 0)))[:1]
                if pick and (pick[0].get("currency_type") or "USD") == "USD":
                    lo, hi = sal.from_minmax((pick[0].get("min_cents") or 0) / 100, (pick[0].get("max_cents") or 0) / 100, "year")
            except SourceError:
                pass
        if lo:
            j.update(salary_min=lo, salary_max=hi, salary_from="listed")
        return j

    with ThreadPoolExecutor(6) as ex:
        return list(ex.map(enrich, out))


# --------------------------------------------------------------------------- Lever
def lever(token, name, keep):
    d = http_json(f"https://api.lever.co/v0/postings/{token}?mode=json")
    out = []
    for x in d if isinstance(d, list) else []:
        cat = x.get("categories") or {}
        locs = cat.get("allLocations") or [cat.get("location") or ""]
        lists = "\n".join(f"{l.get('text','')}\n{strip_html(l.get('content',''))}" for l in x.get("lists") or [])
        desc = "\n".join(filter(None, [x.get("descriptionPlain") or strip_html(x.get("description")), lists, x.get("additionalPlain")]))
        j = job(source="lever", source_id=f"lv-{token}-{x['id']}", company=name, title=x.get("text", "").strip(),
                location=" | ".join(l for l in locs if l), url=x.get("hostedUrl"),
                posted=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime((x.get("createdAt") or 0) / 1000)),
                desc=desc, workplace=x.get("workplaceType"), remote=(x.get("workplaceType") == "remote"))
        sr = x.get("salaryRange") or {}
        if sr.get("currency", "USD") == "USD" and (sr.get("min") or sr.get("max")):
            lo, hi = sal.from_minmax(sr.get("min"), sr.get("max"), sr.get("interval"))
        else:
            lo, hi = sal.parse_text(desc)
        if lo:
            j.update(salary_min=lo, salary_max=hi, salary_from="listed")
        if keep(j):
            out.append(j)
    return out


# --------------------------------------------------------------------------- Ashby
def ashby(token, name, keep):
    d = http_json(f"https://api.ashbyhq.com/posting-api/job-board/{token}?includeCompensation=true")
    out = []
    for x in d.get("jobs", []):
        if x.get("isListed") is False:
            continue
        locs = [x.get("location") or ""] + [s.get("location", "") for s in x.get("secondaryLocations") or []]
        addr = ((x.get("address") or {}).get("postalAddress") or {})
        if addr.get("addressLocality"):
            locs.append(f"{addr.get('addressLocality')}, {addr.get('addressRegion','')}")
        j = job(source="ashby", source_id=f"ash-{token}-{x['id']}", company=name, title=x.get("title", "").strip(),
                location=" | ".join(dict.fromkeys(l for l in locs if l)), url=x.get("jobUrl"), posted=x.get("publishedAt"),
                desc=x.get("descriptionPlain") or strip_html(x.get("descriptionHtml")),
                workplace=(x.get("workplaceType") or "").lower() or None, remote=bool(x.get("isRemote")))
        comp = x.get("compensation") or {}
        summ = comp.get("scrapeableCompensationSalarySummary") or comp.get("compensationTierSummary") or ""
        lo, hi = sal.parse_text(summ) if summ else (None, None)
        if lo is None:
            lo, hi = sal.parse_text(j["desc"])
        if lo:
            j.update(salary_min=lo, salary_max=hi, salary_from="listed")
        if keep(j):
            out.append(j)
    return out


# --------------------------------------------------------------------------- Workday
def workday(tenant, dc, site, name, keep, title_ok, deadline):
    """Workday career sites. Listing pages are cheap; detail pages (pay, description) are
    fetched opportunistically and skipped for the rest of the tenant once Workday rate-limits."""
    base = f"https://{tenant}.{dc}.myworkdayjobs.com"
    api = f"{base}/wday/cxs/{tenant}/{site}"
    hdr = {"Accept-Language": "en-US", "Origin": base, "Referer": f"{base}/{site}"}
    seen, stubs = set(), []
    for qi, q in enumerate(config.WORKDAY_QUERIES):
        offset = 0
        while offset < config.WORKDAY_MAX_PER_QUERY and time.time() < deadline:
            try:
                d = http_json(f"{api}/jobs", {"appliedFacets": {}, "limit": 20, "offset": offset, "searchText": q},
                              headers=hdr, retries=1)
            except SourceError:
                if not stubs and qi == 0:
                    raise
                break
            posts = d.get("jobPostings") or []
            for p in posts:
                path = p.get("externalPath")
                if path and path not in seen and title_ok(p.get("title", "")):
                    seen.add(path)
                    stubs.append(p)
            if len(posts) < 20:
                break
            offset += 20
            time.sleep(1.0)
        time.sleep(1.0)
    out, details_ok = [], True
    for p in stubs:
        path = p["externalPath"]
        # the path's first segment is the primary location, e.g. /job/Boston-MA-Headquarters---NB/...
        path_loc = re.sub(r"-+", " ", path.split("/")[2]) if path.count("/") >= 3 else ""
        loc_hint = (p.get("locationsText") or "")
        locs = [loc_hint if not re.match(r"\d+ Locations", loc_hint) else "", path_loc]
        j = job(source="workday", source_id=f"wd-{tenant}-{(p.get('bulletFields') or [path])[0]}", company=name,
                title=(p.get("title") or "").strip(), location=" | ".join(l for l in locs if l),
                url=f"{base}/{site}{path}", posted=None, desc="",
                remote=bool(re.search(r"remote", " ".join(locs), re.I)))
        if not keep(dict(j)):          # cheap location/title check before any detail call
            continue
        if details_ok and time.time() < deadline:
            try:
                dd = http_json(f"{api}{path}", headers=hdr, retries=0).get("jobPostingInfo") or {}
                dlocs = [dd.get("location") or ""] + list(dd.get("additionalLocations") or [])
                j.update(location=" | ".join(l for l in dlocs if l) or j["location"], desc=strip_html(dd.get("jobDescription")),
                         url=dd.get("externalUrl") or j["url"], posted=dd.get("startDate"),
                         workplace=(dd.get("remoteType") or "").lower() or None)
                lo, hi = sal.parse_text(j["desc"])
                if lo:
                    j.update(salary_min=lo, salary_max=hi, salary_from="listed")
                time.sleep(1.0)
            except SourceError:
                details_ok = False
        if keep(j):
            out.append(j)
    return out


# --------------------------------------------------------------------------- Remote aggregators
def himalayas(keep):
    out, seen = [], set()
    for q in config.REMOTE_QUERIES:
        try:
            d = http_json("https://himalayas.app/jobs/api/search?" + urllib.parse.urlencode({"q": q, "country": "US", "limit": 50}), retries=3)
        except SourceError:
            if not out:
                raise
            continue
        for x in d.get("jobs", []):
            gid = x.get("guid") or x.get("applicationLink")
            if gid in seen:
                continue
            seen.add(gid)
            restr = x.get("locationRestrictions") or []
            loc = "Remote — " + (", ".join(restr) if restr else "Anywhere")
            j = job(source="himalayas", source_id="him-" + hashlib.md5(str(gid).encode()).hexdigest()[:12], company=x.get("companyName", ""),
                    title=(x.get("title") or "").strip(), location=loc, url=x.get("applicationLink"), posted=x.get("pubDate"),
                    desc=strip_html(x.get("description") or x.get("excerpt")), remote=True, workplace="remote")
            if (x.get("currency") or "USD") == "USD":
                lo, hi = sal.from_minmax(x.get("minSalary"), x.get("maxSalary"), x.get("salaryPeriod") or "year")
                if lo:
                    j.update(salary_min=lo, salary_max=hi, salary_from="listed")
            if isinstance(j["posted"], (int, float)):
                j["posted"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(j["posted"]))
            if keep(j):
                out.append(j)
        time.sleep(1.5)
    return out


def remotive(keep):
    out = []
    for cat in ("marketing", "business", "product", "sales-business", "project-management"):
        try:
            d = http_json(f"https://remotive.com/api/remote-jobs?category={cat}")
        except SourceError:
            continue
        for x in d.get("jobs", []):
            loc = x.get("candidate_required_location") or "Anywhere"
            j = job(source="remotive", source_id=f"rmt-{x['id']}", company=x.get("company_name", ""),
                    title=(x.get("title") or "").strip(), location="Remote — " + loc, url=x.get("url"),
                    posted=x.get("publication_date"), desc=strip_html(x.get("description")), remote=True, workplace="remote")
            lo, hi = sal.parse_text(x.get("salary") or "")
            if lo is None:
                lo, hi = sal.parse_text(j["desc"])
            if lo:
                j.update(salary_min=lo, salary_max=hi, salary_from="listed")
            if keep(j):
                out.append(j)
    return out


def remoteok(keep):
    d = http_json("https://remoteok.com/api")
    out = []
    for x in d[1:] if isinstance(d, list) else []:
        loc = x.get("location") or "Anywhere"
        j = job(source="remoteok", source_id=f"rok-{x.get('id')}", company=x.get("company", ""),
                title=(x.get("position") or "").strip(), location="Remote — " + loc, url=x.get("url") or x.get("apply_url"),
                posted=x.get("date"), desc=strip_html(x.get("description")), remote=True, workplace="remote")
        lo, hi = sal.from_minmax(x.get("salary_min") or None, x.get("salary_max") or None, "year")
        if lo:
            j.update(salary_min=lo, salary_max=hi, salary_from="listed")
        if keep(j):
            out.append(j)
    return out


def jobicy(keep):
    out = []
    for ind in ("marketing", "business", "management", "product"):
        try:
            d = http_json(f"https://jobicy.com/api/v2/remote-jobs?count=100&geo=usa&industry={ind}")
        except SourceError:
            continue
        for x in d.get("jobs", []):
            j = job(source="jobicy", source_id=f"jcy-{x.get('id')}", company=x.get("companyName", ""),
                    title=html.unescape(x.get("jobTitle") or "").strip(), location="Remote — " + (x.get("jobGeo") or "USA"),
                    url=x.get("url"), posted=x.get("pubDate"), desc=strip_html(x.get("jobDescription") or x.get("jobExcerpt")),
                    remote=True, workplace="remote")
            if (x.get("salaryCurrency") or "USD") == "USD":
                lo, hi = sal.from_minmax(x.get("annualSalaryMin") or x.get("salaryMin"), x.get("annualSalaryMax") or x.get("salaryMax"),
                                         x.get("salaryPeriod") or "year")
                if lo:
                    j.update(salary_min=lo, salary_max=hi, salary_from="listed")
            if keep(j):
                out.append(j)
    return out


def themuse(keep):
    out = []
    cats = ["Marketing", "Business Operations", "Project Management", "Product Management", "Sales"]
    for page in range(0, 6):
        qs = urllib.parse.urlencode([("page", page), ("location", "Boston, MA"), ("location", "Flexible / Remote")] +
                                    [("category", c) for c in cats] + [("level", "Mid Level"), ("level", "Senior Level")])
        d = http_json("https://www.themuse.com/api/public/jobs?" + qs)
        for x in d.get("results", []):
            locs = " | ".join(l.get("name", "") for l in x.get("locations") or [])
            j = job(source="themuse", source_id=f"muse-{x.get('id')}", company=(x.get("company") or {}).get("name", ""),
                    title=(x.get("name") or "").strip(), location=locs, url=(x.get("refs") or {}).get("landing_page"),
                    posted=x.get("publication_date"), desc=strip_html(x.get("contents")))
            lo, hi = sal.parse_text(j["desc"])
            if lo:
                j.update(salary_min=lo, salary_max=hi, salary_from="listed")
            if keep(j):
                out.append(j)
        if page + 1 >= (d.get("page_count") or 0):
            break
    return out


# --------------------------------------------------------------------------- Adzuna (optional key)
def adzuna(keep):
    app_id, app_key = os.environ.get("ADZUNA_APP_ID"), os.environ.get("ADZUNA_APP_KEY")
    if not app_id or not app_key:
        raise SourceError("not configured (add ADZUNA_APP_ID / ADZUNA_APP_KEY secrets)")
    out, seen = [], set()
    for q in config.ADZUNA_QUERIES:
        for page in (1, 2):
            qs = urllib.parse.urlencode({"app_id": app_id, "app_key": app_key, "what": q, "where": "Boston, MA",
                                         "distance": 70, "results_per_page": 50, "max_days_old": 30,
                                         "salary_min": 85000, "content-type": "application/json"})
            d = http_json(f"https://api.adzuna.com/v1/api/jobs/us/search/{page}?{qs}")
            res = d.get("results", [])
            for x in res:
                if x.get("id") in seen:
                    continue
                seen.add(x.get("id"))
                predicted = str(x.get("salary_is_predicted")) == "1"
                j = job(source="adzuna", source_id=f"adz-{x.get('id')}", company=(x.get("company") or {}).get("display_name", ""),
                        title=html.unescape(strip_html(x.get("title") or "")), location=(x.get("location") or {}).get("display_name", ""),
                        url=x.get("redirect_url"), posted=x.get("created"), desc=strip_html(x.get("description")),
                        lat=x.get("latitude"), lon=x.get("longitude"))
                lo, hi = sal.from_minmax(x.get("salary_min"), x.get("salary_max"), "year")
                if lo:
                    j.update(salary_min=lo, salary_max=hi, salary_from="estimated" if predicted else "listed")
                if keep(j):
                    out.append(j)
            if len(res) < 50:
                break
            time.sleep(0.4)
    return out
