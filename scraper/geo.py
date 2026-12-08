"""Commute estimates from Jamaica Plain.

PLACES holds hand-tuned typical weekday door-to-door minutes (best of driving
or the T) for Greater Boston. Anything not listed is geocoded once via
OpenStreetMap Nominatim (cached in geocache.json) and estimated from distance.
"""
import json, math, os, re, threading, time, urllib.parse, urllib.request

from config import ORIGIN

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE_PATH = os.path.join(HERE, "geocache.json")

# minutes from Jamaica Plain (typical weekday, best of car / transit)
PLACES = {
    # Boston neighbourhoods
    "jamaica plain": 5, "roslindale": 12, "west roxbury": 15, "roxbury": 15, "mission hill": 15, "longwood": 15,
    "hyde park": 20, "mattapan": 20, "dorchester": 20, "fenway": 20, "back bay": 20, "south end": 20,
    "kenmore": 22, "boston": 28, "downtown boston": 28, "financial district": 28, "beacon hill": 28,
    "seaport": 35, "south boston": 30, "fort point": 32, "charlestown": 35, "east boston": 40,
    "brighton": 28, "allston": 28, "lovejoy wharf": 35, "north end": 32, "west end": 28,
    # inner ring
    "brookline": 15, "chestnut hill": 18, "newton": 25, "newton centre": 22, "newton highlands": 22,
    "newton upper falls": 25, "newton lower falls": 25, "auburndale": 30, "west newton": 28, "newtonville": 28,
    "needham": 20, "needham heights": 20, "dedham": 15, "westwood": 22, "milton": 20, "canton": 28, "norwood": 28,
    "cambridge": 35, "kendall square": 35, "central square": 35, "harvard square": 35, "somerville": 38,
    "watertown": 28, "belmont": 35, "waltham": 30, "wellesley": 25, "wellesley hills": 25, "weston": 30,
    "quincy": 30, "north quincy": 28, "braintree": 32, "weymouth": 40, "randolph": 30, "holbrook": 38,
    "medford": 40, "malden": 40, "everett": 38, "chelsea": 40, "revere": 45, "winthrop": 45,
    "arlington": 40, "lexington": 40, "burlington": 45, "bedford": 45, "woburn": 45, "winchester": 40,
    "stoneham": 45, "melrose": 45, "wakefield": 45, "reading": 50, "saugus": 50, "lynn": 50, "lynnfield": 50,
    "swampscott": 55, "marblehead": 60, "nahant": 55, "salem": 60, "peabody": 55, "danvers": 55, "beverly": 60,
    "wilmington": 50, "billerica": 55, "tewksbury": 55, "andover": 60, "north reading": 50, "middleton": 55,
    "natick": 35, "framingham": 45, "wayland": 35, "sudbury": 45, "lincoln": 40, "concord": 45,
    "acton": 55, "maynard": 55, "marlborough": 55, "southborough": 50, "westborough": 60, "hopkinton": 55,
    "ashland": 45, "holliston": 45, "sherborn": 35, "dover": 30, "medfield": 35, "millis": 40, "walpole": 35,
    "sharon": 35, "norfolk": 45, "foxborough": 45, "foxboro": 45, "mansfield": 50, "franklin": 50, "wrentham": 50,
    "stoughton": 38, "avon": 40, "brockton": 45, "easton": 50, "hingham": 45, "cohasset": 50, "hull": 60,
    "norwell": 50, "hanover": 50, "rockland": 45, "abington": 50, "whitman": 55, "pembroke": 55,
    "bellingham": 55, "milford": 60, "boxborough": 60, "littleton": 60, "chelmsford": 60, "bridgewater": 60,
    "east bridgewater": 60, "west bridgewater": 55, "raynham": 60, "scituate": 60, "marshfield": 60,
    "lowell": 65, "north andover": 65, "lawrence": 65, "methuen": 70, "worcester": 75, "plymouth": 70,
    "taunton": 65, "attleboro": 60, "north attleborough": 60, "duxbury": 65, "kingston": 65, "gloucester": 75,
    "ipswich": 70, "haverhill": 75, "providence": 80, "nashua": 70, "manchester": 85, "portsmouth": 90,
    "greater boston": 30, "boston metro": 30, "boston area": 30, "metro boston": 30,
}
# Place names that collide with other US places: only trusted with an MA cue.
AMBIGUOUS = {"lincoln", "concord", "salem", "quincy", "burlington", "bedford", "andover", "franklin", "lexington",
             "medford", "manchester", "portsmouth", "dover", "milford", "arlington", "newton", "cambridge", "canton",
             "norwood", "reading", "kingston", "plymouth", "hudson", "lynn", "milton", "sharon", "hanover", "avon",
             "chelsea", "everett", "malden", "mansfield", "norfolk", "taunton", "weston", "wilmington", "winchester",
             "woburn", "acton", "ashland", "brighton", "chestnut hill", "dedham", "easton", "hull", "beverly",
             "danvers", "peabody", "attleboro", "billerica", "walpole", "littleton", "holbrook", "abington",
             "bridgewater", "providence", "nashua", "worcester", "lowell", "lawrence", "methuen", "haverhill",
             "wellesley", "natick", "framingham", "braintree", "waltham", "somerville", "brookline", "needham",
             "foxborough", "rockland", "whitman", "pembroke", "scituate", "marshfield", "duxbury", "ipswich",
             "gloucester", "marblehead", "swampscott", "saugus", "melrose", "wakefield", "stoneham", "belmont",
             "watertown", "westwood", "randolph", "weymouth", "revere", "winthrop", "nahant", "middleton",
             "tewksbury", "chelmsford", "westborough", "southborough", "marlborough", "hopkinton", "holliston",
             "sherborn", "medfield", "millis", "stoughton", "brockton", "hingham", "cohasset", "norwell",
             "maynard", "sudbury", "wayland", "boxborough", "bellingham", "raynham", "auburndale", "wrentham"}
# Neighbourhood names that are only Boston-y and safe without "MA".
UNAMBIGUOUS = {"boston", "jamaica plain", "roslindale", "west roxbury", "roxbury", "mission hill", "dorchester",
               "mattapan", "south boston", "seaport", "back bay", "fenway", "kendall square", "east boston",
               "charlestown", "greater boston", "boston metro", "boston area", "metro boston", "lovejoy wharf",
               "fort point", "allston", "north quincy", "newton centre", "wellesley hills", "needham heights"}

US_STATES = {
    "al": "alabama", "ak": "alaska", "az": "arizona", "ar": "arkansas", "ca": "california", "co": "colorado",
    "ct": "connecticut", "de": "delaware", "fl": "florida", "ga": "georgia", "hi": "hawaii", "id": "idaho",
    "il": "illinois", "in": "indiana", "ia": "iowa", "ks": "kansas", "ky": "kentucky", "la": "louisiana",
    "me": "maine", "md": "maryland", "ma": "massachusetts", "mi": "michigan", "mn": "minnesota",
    "ms": "mississippi", "mo": "missouri", "mt": "montana", "ne": "nebraska", "nv": "nevada", "nh": "new hampshire",
    "nj": "new jersey", "nm": "new mexico", "ny": "new york", "nc": "north carolina", "nd": "north dakota",
    "oh": "ohio", "ok": "oklahoma", "or": "oregon", "pa": "pennsylvania", "ri": "rhode island",
    "sc": "south carolina", "sd": "south dakota", "tn": "tennessee", "tx": "texas", "ut": "utah", "vt": "vermont",
    "va": "virginia", "wa": "washington", "wv": "west virginia", "wi": "wisconsin", "wy": "wyoming", "dc": "district of columbia",
}
NON_US = r"\b(canada|toronto|vancouver|montreal|united kingdom|\buk\b|england|london|ireland|dublin|germany|berlin|munich|france|paris|spain|madrid|barcelona|netherlands|amsterdam|poland|portugal|lisbon|italy|milan|switzerland|zurich|sweden|stockholm|denmark|copenhagen|norway|oslo|finland|india|bangalore|bengaluru|hyderabad|pune|mumbai|delhi|china|shanghai|shenzhen|beijing|hong kong|japan|tokyo|korea|seoul|singapore|australia|sydney|melbourne|new zealand|mexico|brazil|sao paulo|argentina|colombia|chile|philippines|manila|israel|tel aviv|emea|apac|latam|europe|asia|vietnam|taiwan|indonesia|malaysia|thailand|south africa|nigeria|kenya|egypt|uae|dubai|saudi|turkey|istanbul|romania|bucharest|czech|prague|hungary|budapest|greece|athens|belgium|brussels|austria|vienna|costa rica|guatemala|peru)\b"


def _load_cache():
    try:
        with open(CACHE_PATH) as f:
            return json.load(f)
    except Exception:
        return {}


_cache = _load_cache()
_lookups = {"n": 0}
_lock = threading.Lock()


def save_cache():
    with open(CACHE_PATH, "w") as f:
        json.dump(_cache, f, indent=0, sort_keys=True)


def _haversine_miles(lat1, lon1, lat2, lon2):
    r = 3958.8
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = math.radians(lat2 - lat1), math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def minutes_from_coords(lat, lon):
    miles = _haversine_miles(ORIGIN["lat"], ORIGIN["lon"], lat, lon)
    return int(round(10 + 2.1 * miles))


def _geocode(query):
    with _lock:
        return _geocode_locked(query)


def _geocode_locked(query):
    key = query.lower().strip()
    if key in _cache:
        return _cache[key]
    if _lookups["n"] >= 60:          # be polite to Nominatim
        return None
    _lookups["n"] += 1
    url = "https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode(
        {"q": query, "format": "json", "limit": 1, "countrycodes": "us"})
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "job-radar-static-site/1.0"})
        with urllib.request.urlopen(req, timeout=20) as r:
            data = json.load(r)
        time.sleep(1.1)
        res = {"lat": float(data[0]["lat"]), "lon": float(data[0]["lon"])} if data else None
    except Exception:
        res = None
    _cache[key] = res
    return res


def _has_other_state(seg):
    """True if the segment names a US state other than MA."""
    toks = re.findall(r"\b[a-z]{2}\b", seg)
    for t in toks:
        if t in US_STATES and t != "ma" and not (t in ("in", "or", "me", "de", "hi", "ok", "id", "co", "la", "pa") and not re.search(r",\s*" + t + r"\b", seg)):
            return True
    for ab, name in US_STATES.items():
        if ab != "ma" and re.search(r"\b" + name + r"\b", seg):
            if name == "washington" and "district" not in seg and not re.search(r"washington,?\s*(state|wa)\b", seg) and "seattle" not in seg:
                # "Washington" alone is usually the state, but "Washington, DC" is not MA either
                return True
            return True
    return False


def _ma_cue(seg):
    return bool(re.search(r"\bma\b|massachusetts|\bmass\b", seg))


def classify(location_text, remote_flag=False, workplace=None):
    """Return dict(minutes, place, remote, hybrid, eligible, label) for a raw location string.

    eligible = commutable within MAX_COMMUTE or a US-remote role open to Massachusetts.
    """
    from config import MAX_COMMUTE_MIN
    raw = (location_text or "").strip()
    txt = raw.lower().replace("–", "-").replace("—", "-")
    hybrid = "hybrid" in txt or (workplace or "").lower() == "hybrid"
    segments = [s.strip() for s in re.split(r";|\||/|(?<!,)\s+or\s+|\n|•| and |\+", txt) if s.strip()] or [txt]
    best = None
    for seg in segments:
        if re.search(NON_US, seg) and not _ma_cue(seg):
            continue
        for name, mins in PLACES.items():
            if re.search(r"\b" + re.escape(name) + r"\b", seg):
                if name not in UNAMBIGUOUS and not _ma_cue(seg):
                    # e.g. "Cambridge" alone: accept only if no other state/country is named
                    if _has_other_state(seg) or re.search(NON_US, seg):
                        continue
                    if name in AMBIGUOUS and len(segments) == 1 and not re.search(r"united states|\busa?\b", seg) and not seg.startswith(name):
                        continue
                if _has_other_state(seg) and not _ma_cue(seg) and name not in UNAMBIGUOUS:
                    continue
                if best is None or mins < best[0]:
                    best = (mins, name)
    # Unknown Massachusetts town -> geocode
    if best is None:
        for seg in segments:
            if _ma_cue(seg) and not re.search(r"remote", seg):
                q = re.sub(r"\s+", " ", seg).strip(" ,-")
                q = re.sub(r"\b(hybrid|on-?site|in office|office)\b", "", q).strip(" ,-")
                if len(q) < 4 or q in ("ma", "massachusetts", "us-ma", "ma, us", "massachusetts, united states"):
                    continue
                g = _geocode(q if "massachusetts" in q or re.search(r"\bma\b", q) else q + ", MA")
                if g:
                    m = minutes_from_coords(g["lat"], g["lon"])
                    if best is None or m < best[0]:
                        best = (m, q.split(",")[0].strip())
    remote = bool(remote_flag) or (workplace or "").lower() == "remote" or bool(re.search(r"\bremote\b|anywhere|work from home|wfh|distributed", txt))
    remote_ok = False
    if remote:
        rem_txt = " ".join(s for s in segments if re.search(r"remote|anywhere|united states|\bus\b|usa|north america", s)) or txt
        foreign_only = re.search(NON_US, rem_txt) and not re.search(r"united states|\bus\b|\busa\b|north america|americas|massachusetts|\bma\b", rem_txt)
        other_state_only = _has_other_state(rem_txt) and not _ma_cue(rem_txt) and not re.search(r"united states|\busa?\b(?!-)|nationwide|anywhere", rem_txt)
        remote_ok = not foreign_only and not other_state_only
    minutes = best[0] if best else None
    place = best[1].title() if best else None
    within = minutes is not None and minutes <= MAX_COMMUTE_MIN
    eligible = within or remote_ok
    if within and remote_ok:
        label = f"Remote or ~{minutes} min ({place})"
    elif within:
        label = f"~{minutes} min · {place}" + (" · hybrid" if hybrid else "")
    elif remote_ok:
        label = "Remote (US)"
    elif minutes is not None:
        label = f"~{minutes} min · {place}"
    else:
        label = raw[:60] or "Location not given"
    return {"minutes": minutes if within else (0 if remote_ok and minutes is None else minutes), "place": place,
            "remote": remote_ok, "hybrid": hybrid, "eligible": eligible, "label": label}
