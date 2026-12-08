#!/usr/bin/env python3
"""Collect, filter and score jobs -> docs/data/jobs.json.

Run:  python scraper/scrape.py            (all sources)
      python scraper/scrape.py --quick    (skip slow Workday + aggregators; for testing)
"""
import argparse, datetime as dt, hashlib, json, os, re, sys, time, traceback
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import config, geo, sources, workstyle
import salary as sal

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "docs", "data", "jobs.json")

_TITLE_RULES = [(re.compile(p, re.I), w, t) for p, w, t in config.TITLE_RULES]
_EXCL = re.compile(config.TITLE_EXCLUDE, re.I)
_SEN = [(re.compile(p, re.I), w) for p, w, _ in config.SENIORITY]
_KW = [(re.compile(p, re.I), w, l) for p, w, l in config.CV_KEYWORDS]
_PEN = [(re.compile(p, re.I), w, l) for p, w, l in config.DESC_PENALTIES]


def title_fit(title):
    t = title or ""
    if not t or _EXCL.search(t):
        return None
    best = None
    for rx, w, track in _TITLE_RULES:
        if rx.search(t) and (best is None or w > best[0]):
            best = (w, track, rx.pattern)
    return best


def title_ok(title):
    return title_fit(title) is not None


def keep(j):
    """Cheap pre-filter applied inside the fetchers: title fit + commutable/remote."""
    if not title_ok(j["title"]):
        return False
    c = geo.classify(j["location"], j.get("remote"), j.get("workplace"))
    if not c["eligible"] and j.get("lat") and j.get("lon"):
        m = geo.minutes_from_coords(float(j["lat"]), float(j["lon"]))
        if m <= config.MAX_COMMUTE_MIN:
            c.update(minutes=m, eligible=True, label=f"~{m} min · {j['location'].split(',')[0]}")
    if not c["eligible"]:
        return False
    if j.get("salary_max") and j["salary_max"] < config.KEEP_BELOW_FLOOR_IF_MAX_AT_LEAST:
        return False
    j["_commute"] = c
    return True


def score(j):
    fit = title_fit(j["title"])
    w, track, _ = fit
    reasons, flags = [], []
    s = w
    for rx, adj in _SEN:
        if rx.search(j["title"]):
            s += adj
            break
    text = (j["title"] + "\n" + (j.get("desc") or ""))
    kw = 0
    for rx, pts, label in _KW:
        if rx.search(text):
            kw += pts
            reasons.append(label)
    s += min(kw, 26)
    for rx, pts, label in _PEN:
        if rx.search(text):
            s += pts
            flags.append(label)
    lo, hi = j.get("salary_min"), j.get("salary_max")
    if lo:
        if lo >= 120_000:
            s += 8; reasons.insert(0, "Pay ≥ $120k")
        elif lo >= 100_000:
            s += 6
        elif hi and (lo + hi) / 2 >= 100_000:
            s += 2
    c = j["_commute"]
    if c.get("remote"):
        s += 4
    elif c.get("minutes") is not None:
        s += 7 if c["minutes"] <= 30 else 4 if c["minutes"] <= 45 else 1
    ws = j["_work"]["type"]
    if ws == "hybrid":
        s += 3; reasons.append("Hybrid")      # stated preference: hybrid
    elif ws == "remote":
        s += 2
    elif ws == "onsite":
        s -= 2                                # five-day office roles: selectively
    s = max(0, min(99, round(s)))
    grade = "Excellent" if s >= 75 else "Strong" if s >= 62 else "Good" if s >= 50 else "Stretch"
    return s, grade, track, reasons[:6], flags


def norm(s):
    s = (s or "").lower()
    s = re.sub(r"\b(inc|llc|ltd|corp|corporation|co|company|the)\b\.?", "", s)
    s = re.sub(r"\(.*?\)", "", s)
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def dedupe_key(j):
    return norm(j["company"])[:24] + "|" + norm(j["title"])


def run_source(name, fn):
    t0 = time.time()
    try:
        res = fn()
        return name, res, {"ok": True, "count": len(res), "secs": round(time.time() - t0, 1)}
    except sources.SourceError as e:
        return name, [], {"ok": False, "count": 0, "error": str(e)}
    except Exception as e:
        traceback.print_exc()
        return name, [], {"ok": False, "count": 0, "error": f"{type(e).__name__}: {e}"[:160]}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--quick", action="store_true")
    args = ap.parse_args()

    tasks = []
    for tok, name in config.GREENHOUSE.items():
        tasks.append((f"Greenhouse · {name}", lambda tok=tok, name=name: sources.greenhouse(tok, name, keep)))
    for tok, name in config.LEVER.items():
        tasks.append((f"Lever · {name}", lambda tok=tok, name=name: sources.lever(tok, name, keep)))
    for tok, name in config.ASHBY.items():
        tasks.append((f"Ashby · {name}", lambda tok=tok, name=name: sources.ashby(tok, name, keep)))
    if not args.quick:
        tasks += [("Himalayas (remote)", lambda: sources.himalayas(keep)),
                  ("Remotive (remote)", lambda: sources.remotive(keep)),
                  ("RemoteOK (remote)", lambda: sources.remoteok(keep)),
                  ("Jobicy (remote)", lambda: sources.jobicy(keep)),
                  ("Adzuna (aggregator)", lambda: sources.adzuna(keep))]

    status, raw = {}, []
    with ThreadPoolExecutor(10) as ex:
        for name, res, st in ex.map(lambda t: run_source(*t), tasks):
            status[name] = st
            raw += res
            print(f"{name:45s} {'ok ' if st['ok'] else 'ERR'} {st['count']:4d} {st.get('error','')}", flush=True)

    workday_skipped = set()
    if not args.quick:
        # Workday: strictly sequential, polite and time-boxed. Priority employers go first every run;
        # the rest rotate so each gets visited every run or two. Skipped employers keep last run's listings.
        pri = config.WORKDAY[:config.WORKDAY_PRIORITY]
        rest = config.WORKDAY[config.WORKDAY_PRIORITY:]
        k = int(time.time() // (12 * 3600)) * (len(rest) // 2 or 1) % (len(rest) or 1)
        order = pri + rest[k:] + rest[:k]
        deadline = time.time() + config.WORKDAY_BUDGET_SECS
        blocked = 0
        for tenant, dc, site, name in order:
            label = f"Workday · {name}"
            if time.time() > deadline or blocked >= 6:
                status[label] = {"ok": False, "count": 0, "error": "not reached this run (time budget / rate limit); previous listings kept"}
                workday_skipped.add(name)
                continue
            n, res, st = run_source(label, lambda: sources.workday(tenant, dc, site, name, keep, title_ok, deadline))
            status[n] = st
            raw += res
            if not st["ok"]:
                workday_skipped.add(name)
            print(f"{n:45s} {'ok ' if st['ok'] else 'ERR'} {st['count']:4d} {st.get('error','')}", flush=True)
            blocked = blocked + 1 if (not st["ok"] and "429" in st.get("error", "")) else 0
            time.sleep(2)
    geo.save_cache()

    # previous run -> keep first_seen dates
    prev = {}
    try:
        with open(OUT) as f:
            for pj in json.load(f).get("jobs", []):
                prev[pj["id"]] = pj
                prev["k:" + pj.get("key", "")] = pj
    except Exception:
        pass

    now = dt.datetime.now(dt.timezone.utc).replace(microsecond=0)
    merged = {}
    for j in raw:
        # pay is sometimes only known after detail enrichment -> re-check the floor
        if j.get("salary_max") and j["salary_max"] < config.KEEP_BELOW_FLOOR_IF_MAX_AT_LEAST:
            continue
        c0 = j["_commute"]
        j["_work"] = workstyle.classify(j.get("workplace"), j["location"], j["title"], j.get("desc"),
                                        c0.get("remote"), c0.get("minutes"))
        s, grade, track, reasons, flags = score(j)
        if s < config.MIN_SCORE:
            continue
        key = dedupe_key(j)
        jid = hashlib.sha1(j["source_id"].encode()).hexdigest()[:12]
        c = j["_commute"]
        rec = {
            "id": jid, "key": key, "title": j["title"], "company": j["company"].strip(), "location": j["location"][:160],
            "url": j["url"], "source": j["source"], "posted": (j.get("posted") or "")[:10] or None,
            "salary": {"min": j.get("salary_min"), "max": j.get("salary_max"), "from": j.get("salary_from"),
                       "text": sal.fmt(j.get("salary_min"), j.get("salary_max"))},
            "commute": {"minutes": c.get("minutes"), "place": c.get("place"), "remote": c.get("remote"),
                        "label": c.get("label")},
            "work": j["_work"],
            "track": track, "score": s, "grade": grade, "reasons": reasons, "flags": flags,
            "desc": re.sub(r"\s+\n", "\n", (j.get("desc") or ""))[:config.DESC_CHARS],
        }
        old = merged.get(key)
        if old:
            # prefer the employer's own board and records with pay info
            better = (rec["salary"]["min"] and not old["salary"]["min"]) or \
                     (old["source"] in ("adzuna", "himalayas", "remotive", "remoteok", "jobicy", "themuse") and
                      rec["source"] in ("greenhouse", "lever", "ashby", "workday"))
            alt = old.get("alt", []) + [{"source": rec["source"], "url": rec["url"]}]
            if better:
                rec["alt"] = [{"source": old["source"], "url": old["url"]}] + old.get("alt", [])
                merged[key] = rec
            else:
                old["alt"] = alt
            continue
        merged[key] = rec

    # carry forward Workday listings from employers we couldn't reach this run (up to 10 days old)
    carried = 0
    cutoff = (now - dt.timedelta(days=10)).isoformat()
    for pj in {v["id"]: v for k, v in prev.items() if not k.startswith("k:")}.values():
        if pj.get("source") == "workday" and pj.get("company") in workday_skipped and pj.get("key") not in merged \
                and (pj.get("last_seen") or pj.get("first_seen", "")) >= cutoff:
            merged[pj["key"]] = pj
            carried += 1
    jobs = list(merged.values())
    for r in jobs:
        p = prev.get(r["id"]) or prev.get("k:" + r["key"])
        r["first_seen"] = (p or {}).get("first_seen") or now.isoformat()
        if not r.get("last_seen") or r["source"] != "workday" or r.get("company") not in workday_skipped:
            r["last_seen"] = now.isoformat()
    jobs.sort(key=lambda r: (-r["score"], r["first_seen"]))

    ok = sum(1 for s in status.values() if s["ok"])
    payload = {
        "generated_at": now.isoformat(),
        "origin": config.ORIGIN["name"],
        "criteria": {"max_commute_min": config.MAX_COMMUTE_MIN, "salary_floor": config.SALARY_FLOOR},
        "stats": {"sources_ok": ok, "sources_total": len(status), "raw_matches": len(raw), "jobs": len(jobs), "carried_forward": carried},
        "sources": status,
        "jobs": jobs,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    if not jobs and prev:
        print("No jobs collected this run - keeping previous file.", file=sys.stderr)
        return 1
    with open(OUT, "w") as f:
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
    print(f"\n{len(jobs)} jobs written ({ok}/{len(status)} sources ok) -> {OUT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
