"""Salary parsing, annualisation, pay-scale lookup and eligibility classification.

Statuses (never conflated in the UI):
  advertised – the employer's listing states the pay (range, rate or single figure)
  pay_scale  – the listing states a pay grade; the range comes from an official published schedule
  estimated  – a third party estimate (aggregator prediction, typical range for the class) – never confirmed
  unknown    – nothing usable
"""
from __future__ import annotations

import json
import re
from functools import lru_cache

from . import config

NUM = r"\$?\s*(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)\s*(k|K)?"
RANGE_RE = re.compile(NUM + r"\s*(?:-|–|—|to|and)\s*" + NUM)
SINGLE_RE = re.compile(r"(?<![\w.])\$\s*(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)\s*(k|K)?")
PERIOD_PATTERNS = [
    ("hour", re.compile(r"\b(per\s*hour|/\s*h(ou)?r|hourly|an hour|/hr|p/h|ph)\b", re.I)),
    ("week", re.compile(r"\b(per\s*week|weekly|/\s*w(ee)?k)\b", re.I)),
    ("biweekly", re.compile(r"\b(bi-?weekly|every two weeks|per\s*pay\s*period|/\s*pay\s*period)\b", re.I)),
    ("month", re.compile(r"\b(per\s*month|monthly|/\s*mo(nth)?)\b", re.I)),
    ("year", re.compile(r"\b(per\s*(year|annum)|annual(ly)?|yearly|/\s*y(ea)?r|salary range|a year|p\.?a\.?)\b", re.I)),
]
HOURS_RE = re.compile(r"(\d{2}(?:\.\d)?)\s*(?:-|to)?\s*(?:\d{2}(?:\.\d)?)?\s*(?:hours|hrs)\s*(?:per|a|/|each)\s*week", re.I)
COMMISSION_RE = re.compile(r"\b(commission|\bOTE\b|on[- ]target earnings|uncapped|bonus potential|draw against)\b", re.I)
GRADE_RE = re.compile(r"\b(?:pay\s*grade|grade|salary\s*grade|pay\s*range)\s*[:#]?\s*([A-Z]{0,3}\s?-?\d{1,4}[A-Z]?)\b", re.I)


def _num(v: str, k: str | None) -> float:
    x = float(v.replace(",", ""))
    if k:
        x *= 1000
    return x


def detect_period(text: str, lo: float) -> str | None:
    for name, pat in PERIOD_PATTERNS:
        if pat.search(text):
            return name
    # infer from magnitude
    if lo < 200:
        return "hour"
    if lo >= 15000:
        return "year"
    return None


def detect_hours(text: str | None) -> float | None:
    if not text:
        return None
    m = HOURS_RE.search(text)
    if m:
        h = float(m.group(1))
        if 10 <= h <= 60:
            return h
    if re.search(r"\b35[- ]hour (work)?week\b", text, re.I):
        return 35.0
    return None


def annualise(amount: float, period: str | None, hours: float | None) -> float | None:
    if amount is None or period is None:
        return None
    h = hours or 40.0
    return round({
        "hour": amount * h * 52,
        "week": amount * 52,
        "biweekly": amount * 26,
        "month": amount * 12,
        "year": amount,
    }[period])


def parse_salary_text(text: str | None, hours: float | None = None) -> dict | None:
    """Parse a free-text salary snippet. Returns None if no plausible pay figure."""
    if not text:
        return None
    t = " ".join(str(text).split())
    m = RANGE_RE.search(t)
    if m:
        lo, hi = _num(m.group(1), m.group(2)), _num(m.group(3), m.group(4) or m.group(2))
        if m.group(4) and not m.group(2) and lo < 1000:
            lo *= 1000  # "$60-75K"
    else:
        m = SINGLE_RE.search(t)
        if not m:
            return None
        lo = hi = _num(m.group(1), m.group(2))
    if lo > hi:
        lo, hi = hi, lo
    if lo <= 0 or hi > 2_000_000:
        return None
    window = t[max(0, (m.start() if m else 0) - 60): (m.end() if m else 0) + 80]
    period = detect_period(window, lo)
    if period is None:
        return None
    if period == "hour" and (lo < 7 or hi > 250):
        return None
    if period == "year" and lo < 12000:
        return None
    note = None
    if period in ("hour", "week") and hours is None:
        note = "Hourly rate annualised at 40 hours/week (contracted hours not stated)."
    elif period == "hour":
        note = f"Hourly rate annualised at {hours:g} hours/week."
    return {
        "min": lo, "max": hi, "period": period, "hours": hours,
        "annual_min": annualise(lo, period, hours), "annual_max": annualise(hi, period, hours),
        "commission": bool(COMMISSION_RE.search(t)), "note": note,
    }


@lru_cache(maxsize=1)
def payscales() -> dict:
    p = config.SEED_DIR / "payscales.json"
    if not p.exists():
        return {"schedules": [], "class_title_grades": []}
    d = json.loads(p.read_text())
    d["_by_id"] = {s["id"]: s for s in d["schedules"]}
    return d


def find_grade(text: str | None) -> str | None:
    if not text:
        return None
    m = GRADE_RE.search(text)
    return m.group(1).replace(" ", "").upper() if m else None


RI_STATE = re.compile(r"\b(state of rhode island|rhode island department|ri department|department of (administration|human services|"
                      r"labor and training|health|children|revenue|corrections|environmental|transportation|business regulation|"
                      r"education)|public utilities commission|office of (the )?(governor|treasurer|secretary of state|"
                      r"postsecondary)|executive office of health|bhddh|dcyf|division of)\b", re.I)


def _range(sched_id: str, grade: str) -> dict | None:
    sched = payscales()["_by_id"].get(sched_id)
    if not sched:
        return None
    g = sched["grades"].get(grade) or sched["grades"].get(grade.lstrip("0"))
    if not g or not g.get("min"):
        return None
    return {"min": g["min"], "max": g.get("max") or g["min"], "schedule": sched}


def _result(r: dict, grade: str, kind: str, extra_note: str = "") -> dict:
    sched = r["schedule"]
    note = (f"{'Pay grade ' + grade + ' stated in the listing; range' if kind == 'pay_scale' else 'Typical range for this civil-service class (estimate)'}"
            f" from {(sched.get('description') or sched['id']).split(':')[0][:90]}, effective {sched.get('effective') or 'n/a'}. {extra_note}").strip()
    return {"min": r["min"], "max": r["max"], "period": "year", "hours": sched.get("hours_per_week"),
            "annual_min": r["min"], "annual_max": r["max"], "grade": grade, "schedule": sched["id"],
            "source_url": sched.get("source_url"), "kind": kind, "note": note}


def lookup_pay_scale(employer: str, title: str, text: str | None) -> dict | None:
    """Translate a stated pay grade into an official published range ('pay_scale'), or a known civil-service class title into
    its typical range ('estimated'). Never treated as employer-confirmed pay."""
    from .normalize import title_norm
    t = text or ""
    emp = employer or ""
    # --- State of Rhode Island classified / unclassified
    if RI_STATE.search(emp) or re.search(r"\bJR\d{6}\b", t):
        m = re.search(r"Pay\s*Grade:?\s*0*([1-9]|[A-Z]{1,2})(\d{2})\s*([AGHFDW])\b", t)
        if m:
            sched_prefix, g = m.group(1), m.group(2)
            unclass = bool(re.search(r"\bunclassified\b", t, re.I))
            sid = f"ri_{'unclassified' if unclass else 'classified'}_{sched_prefix}00_fy27"
            r = _range(sid, f"{sched_prefix}{g}")
            if r:
                return _result(r, f"{sched_prefix}{g}{m.group(3)}", "pay_scale")
    # --- RI public higher education (RIC, CCRI, URI)
    if re.search(r"rhode island college|community college of rhode island|\bccri\b|university of rhode island", emp, re.I):
        nc = re.search(r"(?:salary|pay)?\s*grade:?\s*(\d{1,2})\s*NC\b", t, re.I)
        if nc:
            r = _range("ri_opc_nunc_fy27", nc.group(1))
            if "university of rhode island" in emp.lower():
                r = _range("uri_nunc_fy27", nc.group(1)) or r
            if r:
                return _result(r, nc.group(1) + "NC", "pay_scale")
        psa = re.search(r"\bPSA\b[^.\n]{0,40}?grade:?\s*(\d{1,2})|grade:?\s*(\d{1,2})[^.\n]{0,20}\bPSA\b", t, re.I)
        if psa:
            g = psa.group(1) or psa.group(2)
            sid = ("ric_psa_fy27_calendar" if "rhode island college" in emp.lower() else
                   "uri_psa_fy27" if "university of rhode island" in emp.lower() else "ccri_psa_fy27_calendar")
            r = _range(sid, g)
            if r:
                return _result(r, "PSA " + g, "pay_scale")
        cl = re.search(r"(?:pay|salary)\s*grade:?\s*(3\d{2})\b", t, re.I)
        if cl:
            r = _range("ri_classified_300_fy27", cl.group(1))
            if r:
                return _result(r, cl.group(1), "pay_scale")
    # --- Bristol Community College / MA community colleges (MCCC professional grades)
    if re.search(r"bristol community college|massasoit", emp, re.I):
        m = re.search(r"\bMCCC\b[^.\n]{0,40}?grade:?\s*(\d)\b|grade:?\s*(\d)\b[^.\n]{0,30}\bMCCC\b", t, re.I)
        if m:
            r = _range("ma_mccc_professional_2026_01", m.group(1) or m.group(2))
            if r:
                return _result(r, "MCCC " + (m.group(1) or m.group(2)), "pay_scale",
                               "MCCC ranges are wide; new hires usually start near the minimum.")
    # --- Class-title mapping (estimate): RI state, Massachusetts executive branch, City of Providence
    juris = ("RI" if RI_STATE.search(emp) else "MA" if re.search(r"commonwealth of massachusetts|massachusetts (department|executive)|"
             r"\bMA (department|executive)", emp, re.I) else "PVD" if re.search(r"city of providence", emp, re.I) else None)
    if juris:
        tn = title_norm(title)
        for c in payscales()["class_title_grades"]:
            cj = c.get("jurisdiction") or ""
            if (juris == "PVD" and "providence" not in (c.get("employer") or "").lower()) or (juris != "PVD" and cj != juris):
                continue
            if title_norm(c["title"]) == tn and c.get("est_range"):
                sched = payscales()["_by_id"].get(c.get("schedule_id")) or {"id": c.get("schedule_id"), "effective": c.get("effective"),
                                                                             "source_url": c.get("source_url")}
                lo, hi = c["est_range"]
                return _result({"min": lo, "max": hi, "schedule": sched}, c.get("grade") or "", "estimated",
                               "The listing did not state the grade; the actual grade, union and step may differ.")
    return None


def classify(annual_min: float | None, annual_max: float | None, status: str, smin: float, smax: float) -> str:
    """Salary eligibility category.

    eligible            – range starts at/above the minimum and is attainable within the target
    conditional_salary  – range overlaps the target but starts below the minimum
    salary_unconfirmed  – nothing known, or only an estimate
    below_range / above_range – known (advertised or official) pay entirely outside the target -> excluded
    """
    if annual_min is None and annual_max is None:
        return "salary_unconfirmed"
    lo = annual_min if annual_min is not None else annual_max
    hi = annual_max if annual_max is not None else annual_min
    if status == "estimated":
        return "salary_unconfirmed"
    if hi < smin:
        return "below_range"
    if lo > smax:
        return "above_range"
    if lo < smin:
        return "conditional_salary"
    return "eligible"


def salary_score(category: str, annual_min: float | None, annual_max: float | None, status: str,
                 smin: float, smax: float) -> float:
    if category == "eligible":
        mid = ((annual_min or 0) + (annual_max or annual_min or 0)) / 2
        frac = min(1.0, max(0.0, (mid - smin) / max(1.0, smax - smin)))
        return round(85 + 15 * frac)
    if category == "conditional_salary":
        lo, hi = annual_min or 0, annual_max or annual_min or 0
        span = max(1.0, hi - lo)
        overlap = max(0.0, min(hi, smax) - smin) / span
        return round(45 + 30 * overlap)
    if category == "salary_unconfirmed":
        if status == "estimated" and annual_max is not None:
            if annual_max < smin:
                return 30
            if (annual_min or 0) >= smin:
                return 70
            return 55
        return 55
    return 0
