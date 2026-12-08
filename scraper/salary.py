"""Pull an annual base-salary range out of structured fields or free text."""
import re

_NUM = r"(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)\s*([kK])?"
_RANGE = re.compile(
    r"(?:USD|US\$|\$)\s?" + _NUM + r"\s*(?:USD)?\s*(?:-|–|—|to|and)\s*(?:USD|US\$|\$)?\s?" + _NUM, re.I)
_SINGLE = re.compile(r"(?:USD|US\$|\$)\s?" + _NUM, re.I)
_HOURLY = re.compile(r"^\s*(?:USD)?\s*(?:/|per)\s*(?:hr|hour)|^\s*(?:an|per|/)\s*hour|^\s*hourly", re.I)
_MA = re.compile(r"massachusetts|boston|\bma\b|tier 1|zone 1|new england", re.I)


def _to_num(n, k):
    v = float(n.replace(",", ""))
    if k:
        v *= 1000
    return v


def _annualize(lo, hi, after):
    hourly = bool(_HOURLY.search(after[:25])) or (hi < 300)
    if hourly:
        lo, hi = lo * 2080, hi * 2080
    return lo, hi


def parse_text(text):
    """Return (min, max) annual USD or (None, None)."""
    if not text:
        return None, None
    t = text.replace("\xa0", " ")
    found = []
    for m in _RANGE.finditer(t):
        lo = _to_num(m.group(1), m.group(2))
        hi = _to_num(m.group(3), m.group(4) or m.group(2))
        if lo > hi:
            lo, hi = hi, lo
        lo, hi = _annualize(lo, hi, t[m.end():m.end() + 30])
        if 30_000 <= lo <= 700_000 and 30_000 <= hi <= 900_000 and hi <= lo * 3.2:
            ctx = t[max(0, m.start() - 160):m.start()].lower()
            found.append((lo, hi, bool(_MA.search(ctx)), bool(re.search(r"salary|pay|base|compensation|range|annual", ctx))))
    if not found:
        # single figure like "$120,000 base salary"
        for m in _SINGLE.finditer(t):
            v = _to_num(m.group(1), m.group(2))
            ctx = t[max(0, m.start() - 80):m.end() + 40].lower()
            if 40_000 <= v <= 500_000 and re.search(r"salary|base pay|compensation|annual", ctx) and not re.search(r"bonus|revenue|budget|raised|funding|million|billion", ctx):
                return v, v
        return None, None
    ma = [f for f in found if f[2]]
    if ma:
        f = ma[0]
    else:
        pay = [f for f in found if f[3]] or found
        f = max(pay, key=lambda x: x[1])   # top geo tier ~ Boston for most national employers
    return int(f[0]), int(f[1])


def from_minmax(lo, hi, period=None):
    try:
        lo = float(lo) if lo not in (None, "") else None
        hi = float(hi) if hi not in (None, "") else None
    except (TypeError, ValueError):
        return None, None
    if lo is None and hi is None:
        return None, None
    lo = lo if lo is not None else hi
    hi = hi if hi is not None else lo
    p = (period or "").lower()
    if "hour" in p or (hi and hi < 300):
        lo, hi = lo * 2080, hi * 2080
    elif "month" in p:
        lo, hi = lo * 12, hi * 12
    if hi < 20_000 or lo > 900_000:
        return None, None
    return int(lo), int(hi)


def fmt(lo, hi):
    if lo is None:
        return ""
    f = lambda v: f"${v/1000:.0f}k" if v < 1_000_000 else f"${v/1_000_000:.1f}M"
    return f(lo) if lo == hi else f"{f(lo)}–{f(hi)}"
