"""Work arrangement: onsite / hybrid / remote / unknown, plus office-days detail when stated."""
import re

_WORDS = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5}
_DAYS = re.compile(r"\b(one|two|three|four|five|[1-5])\s*(\+|or more)?\s*(?:-|to)?\s*(?:(?:one|two|three|four|five|[1-5])\s*)?"
                   r"(?:days?|x)\s*(?:a|per|each|every|/|of the)?\s*(?:work\s*)?week", re.I)
_OFFICE = re.compile(r"office|on-?site|in[- ]person|onsite|campus|headquarters|\bhq\b|in the (?:office|studio)|hub", re.I)
_DAYSPAN = re.compile(r"\b(mon|tue|wed|thu|fri)[a-z]*\.?\s*(?:-|–|—|through|to)\s*(mon|tue|wed|thu|fri)[a-z]*\.?", re.I)
_REMOTE_STRONG = re.compile(
    r"fully remote|100% remote|remote[- ]first|(?:this|the) (?:is a )?(?:fully )?remote (?:role|position|opportunity)|"
    r"(?:role|position|job) is (?:fully |100% )?remote|work from anywhere|remote (?:within|in) the (?:u\.?s|united states)|"
    r"\bus[- ]remote\b|\bremote \(u\.?s\.?\)|remote[- ]eligible|open to remote", re.I)
_ONSITE_STRONG = re.compile(
    r"fully on-?site|100% on-?site|on-?site (?:role|position)|(?:role|position) is (?:fully |100% )?(?:on-?site|in[- ]office|in[- ]person)|"
    r"in[- ]person (?:role|position)|five days (?:a|per) week in|5 days (?:a|per) week (?:in|on)|"
    r"(?:required|expected|must be able) to work on-?site|this role is based (?:in|at|out of) our|fully in[- ]office|"
    r"in[- ]office role|working in[- ]office|in[- ]office (?:position|requirement)", re.I)
_LI_TAG = re.compile(r"#li[- ](remote|hybrid|onsite|on-site)\b", re.I)
_HYBRID = re.compile(r"\bhybrid\b|flex(?:ible)? (?:work )?(?:schedule|model) .{0,40}office", re.I)
_DAY = {"mon": "Mon", "tue": "Tue", "wed": "Wed", "thu": "Thu", "fri": "Fri"}


def _office_days(text):
    for m in _DAYS.finditer(text):
        window = text[max(0, m.start() - 90):m.end() + 90]
        if _OFFICE.search(window) and not re.search(r"vacation|pto|holiday|paid time|sick|leave|training|bootcamp|orientation|lunch|snack|catered|meal|breakfast|parking", window, re.I):
            n = m.group(1).lower()
            n = _WORDS.get(n, int(n) if n.isdigit() else 0)
            if 1 <= n <= 5:
                return n, f"{n}{'+' if m.group(2) else ''} day{'s' if n > 1 else ''}/week in office"
    for m in _DAYSPAN.finditer(text):
        window = text[max(0, m.start() - 80):m.end() + 80]
        if _OFFICE.search(window):
            a, b = _DAY[m.group(1).lower()[:3]], _DAY[m.group(2).lower()[:3]]
            order = list(_DAY.values())
            n = order.index(b) - order.index(a) + 1
            if 1 <= n <= 5:
                return n, f"{a}–{b} in office"
    return None, None


def classify(structured, location, title, desc, remote_loc, minutes):
    """structured: board's own field (onsite/hybrid/remote/flexible/...); remote_loc/minutes from geo.classify."""
    s = (structured or "").lower().replace("-", "").replace("_", "").replace(" ", "")
    loc = (location or "").lower()
    text = f"{title or ''}\n{desc or ''}"
    days, note = _office_days(text)
    tag = _LI_TAG.search(text)
    tag = tag.group(1).lower().replace("-", "") if tag else None
    remote_only = remote_loc and not minutes
    if s in ("remote", "fullyremote"):
        typ = "remote"
    elif s in ("hybrid", "flexible"):
        typ = "hybrid"
    elif s in ("onsite", "inoffice", "inperson", "office"):
        typ = "hybrid" if days and days < 5 else "onsite"
    elif tag:                                   # recruiters' own #LI-Hybrid / #LI-Remote / #LI-Onsite tags
        typ = tag
        if typ == "onsite" and days and days < 5:
            typ = "hybrid"
    elif "hybrid" in loc:
        typ = "hybrid"
    elif remote_only:
        typ = "remote"
    elif days:
        typ = "hybrid" if days < 5 else "onsite"
    elif _ONSITE_STRONG.search(text) or re.search(r"\bon-?site\b|in[- ]office", loc):
        typ = "onsite"
    elif _HYBRID.search(text):
        typ = "hybrid"
    elif remote_loc or _REMOTE_STRONG.search(text):
        typ = "remote"
    else:
        typ = "unknown"
    if typ != "hybrid" and not (typ == "onsite" and days == 5):
        note = None
    if typ == "remote":
        note = "or in office" if (minutes and remote_loc and re.search(r"[a-z]{3,},", loc) and not loc.startswith("remote")) else None
    if typ == "onsite" and not note and days == 5:
        note = "5 days/week in office"
    return {"type": typ, "note": note}
