"""Location parsing and distance calculation.

* Straight-line distance: haversine from the configured centre to the place centroid (Census gazetteer).
* Driving distance/time: OSRM routing (cached per place) when enabled; otherwise an explicit estimate
  (1.3 x straight line at an average 33 mph + 4 minutes) that is always labelled as an estimate.
"""
from __future__ import annotations

import json
import math
import re
from functools import lru_cache

import httpx

from . import config, db
from .normalize import ascii_fold

STATE_NAMES = {
    "rhode island": "RI", "massachusetts": "MA", "connecticut": "CT", "new hampshire": "NH", "vermont": "VT",
    "maine": "ME", "new york": "NY", "new jersey": "NJ", "pennsylvania": "PA", "california": "CA",
    "texas": "TX", "florida": "FL", "illinois": "IL", "virginia": "VA", "maryland": "MD", "district of columbia": "DC",
    "ohio": "OH", "georgia": "GA", "north carolina": "NC", "washington": "WA", "colorado": "CO", "arizona": "AZ",
    "michigan": "MI", "minnesota": "MN", "oregon": "OR", "tennessee": "TN", "missouri": "MO", "wisconsin": "WI",
    "indiana": "IN", "utah": "UT", "nevada": "NV", "kentucky": "KY", "louisiana": "LA", "alabama": "AL",
    "south carolina": "SC", "iowa": "IA", "kansas": "KS", "oklahoma": "OK", "arkansas": "AR", "mississippi": "MS",
    "nebraska": "NE", "new mexico": "NM", "idaho": "ID", "west virginia": "WV", "hawaii": "HI", "alaska": "AK",
    "montana": "MT", "wyoming": "WY", "north dakota": "ND", "south dakota": "SD", "delaware": "DE",
}
ALL_STATES = set(STATE_NAMES.values())
# Rough state centroids for "far away" classification when only a state is known.
STATE_CENTROIDS = {"RI": (41.68, -71.51), "MA": (42.26, -71.80), "CT": (41.60, -72.69), "NH": (43.68, -71.58),
                   "VT": (44.07, -72.67), "ME": (45.37, -69.24), "NY": (42.95, -75.53), "NJ": (40.19, -74.67)}

REMOTE_RE = re.compile(r"\b(remote|work from home|wfh|telework|virtual|anywhere)\b", re.I)
HYBRID_RE = re.compile(r"\bhybrid\b", re.I)


def haversine(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 3958.8
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


@lru_cache(maxsize=1)
def _gazetteer():
    data = json.loads((config.SEED_DIR / "places.json").read_text())
    by_state: dict[str, dict[str, dict]] = {}
    for p in data["places"]:
        by_state.setdefault(p["state"], {})[p["name"].lower()] = p
    return by_state, data["zips"]


def centre() -> tuple[float, float]:
    s = db.all_settings()
    return float(s["center_lat"]), float(s["center_lon"])


def lookup_place(city: str, state: str | None) -> dict | None:
    by_state, _ = _gazetteer()
    c = re.sub(r"\s+", " ", ascii_fold(city).lower()).strip()
    c = re.sub(r"^st\.?\s", "saint ", c)          # "St. Albans" -> "saint albans" (only a leading "St")
    c = re.sub(r"\s+(city|town|village)$", "", c)
    c = re.sub(r"^e\.?\s", "east ", c)
    c = re.sub(r"^n\.?\s", "north ", c)
    c = re.sub(r"^w\.?\s", "west ", c)
    c = re.sub(r"^s\.?\s", "south ", c)
    states = [state] if state else ["RI", "MA", "CT"]
    for st in states:
        tbl = by_state.get(st or "", {})
        for cand in (c, c.replace("saint ", "st. "), c.replace("saint ", "st "), re.sub(r"boro$", "borough", c),
                     VILLAGES.get((st, c), "")):
            if cand and cand in tbl:
                return tbl[cand]
    return None


# Villages and neighbourhoods that listings use instead of the town name.
VILLAGES = {
    ("RI", "kingston"): "south kingstown", ("RI", "wakefield"): "south kingstown", ("RI", "peace dale"): "south kingstown",
    ("RI", "riverside"): "east providence", ("RI", "rumford"): "east providence", ("RI", "chepachet"): "glocester",
    ("RI", "harrisville"): "burrillville", ("RI", "pascoag"): "burrillville", ("RI", "greenville"): "smithfield",
    ("RI", "esmond"): "smithfield", ("RI", "north scituate"): "scituate", ("RI", "hope valley"): "hopkinton",
    ("RI", "ashaway"): "hopkinton", ("RI", "slatersville"): "north smithfield", ("RI", "manville"): "lincoln",
    ("RI", "albion"): "lincoln", ("RI", "saunderstown"): "north kingstown", ("RI", "wickford"): "north kingstown",
    ("RI", "carolina"): "charlestown", ("RI", "kenyon"): "richmond", ("RI", "wyoming"): "richmond",
    ("RI", "fiskeville"): "cranston", ("RI", "harmony"): "glocester", ("RI", "forestdale"): "north smithfield",
    ("MA", "north easton"): "easton", ("MA", "south easton"): "easton", ("MA", "north dighton"): "dighton",
    ("MA", "south attleboro"): "attleboro", ("MA", "east taunton"): "taunton", ("MA", "chestnut hill"): "newton",
    ("MA", "north dartmouth"): "dartmouth", ("MA", "south dartmouth"): "dartmouth", ("MA", "east freetown"): "freetown",
    ("MA", "assonet"): "freetown", ("MA", "whitinsville"): "northbridge", ("MA", "charlestown"): "boston",
    ("MA", "dorchester"): "boston", ("MA", "roxbury"): "boston", ("MA", "jamaica plain"): "boston",
    ("MA", "brighton"): "boston", ("MA", "east walpole"): "walpole", ("RI", "wood river junction"): "richmond", ("MA", "hyde park"): "boston", ("MA", "south boston"): "boston",
}


def parse_location(text: str | None) -> dict:
    """Return {city, state, lat, lon, confidence, remote, hybrid}. Never raises."""
    out = {"city": None, "state": None, "lat": None, "lon": None, "confidence": "none",
           "remote": False, "hybrid": False}
    if not text:
        return out
    t = ascii_fold(text)
    out["remote"] = bool(REMOTE_RE.search(t))
    out["hybrid"] = bool(HYBRID_RE.search(t))
    _, zips = _gazetteer()
    # ZIP code
    m = re.search(r"\b(0[0-9]{4})(?:-\d{4})?\b", t)
    if m and m.group(1) in zips:
        out["lat"], out["lon"] = zips[m.group(1)]
        out["confidence"] = "zip"
    # "City, ST" / "City, State"
    segs = [s.strip() for s in re.split(r"[;|/\n]| - ", t) if s.strip()]
    for seg in segs:
        parts = [p.strip() for p in seg.split(",") if p.strip()]
        for i in range(len(parts) - 1, 0, -1):
            st_raw = re.sub(r"\s*\d{5}(-\d{4})?$", "", parts[i]).strip()
            st = st_raw.upper() if st_raw.upper() in ALL_STATES else STATE_NAMES.get(st_raw.lower())
            if not st:
                continue
            city = re.sub(r"^(\d+\s+[\w .]+\s+(st|street|ave|avenue|rd|road|blvd|way|drive|dr|place|pl)\.?\s*)", "", parts[i - 1], flags=re.I)
            p = lookup_place(city, st)
            out["state"] = st
            if p:
                out.update(city=p["name"], lat=out["lat"] or p["lat"], lon=out["lon"] or p["lon"],
                           confidence="zip" if out["confidence"] == "zip" else "city")
                return out
            out["city"] = city.title()
        # "Providence RI" without comma
        m2 = re.search(r"([A-Za-z .'-]+?)\s+(RI|MA|CT)\b", seg)
        if m2:
            p = lookup_place(m2.group(1), m2.group(2))
            if p:
                out.update(city=p["name"], state=p["state"], lat=out["lat"] or p["lat"], lon=out["lon"] or p["lon"],
                           confidence="city")
                return out
    # Bare city name that is unambiguous in RI/MA (e.g. "Pawtucket")
    for seg in segs:
        name = seg.split(",")[0].strip()
        if len(name) >= 4:
            # Respect a state the listing did give ("Charlestown, MA" must not become Charlestown, RI).
            p = lookup_place(name, out["state"]) if out["state"] else (lookup_place(name, "RI") or lookup_place(name, "MA"))
            if p:
                out.update(city=p["name"], state=p["state"], lat=out["lat"] or p["lat"], lon=out["lon"] or p["lon"],
                           confidence="city_guess")
                return out
    # Bare state ("New York", "NY") or a well-known city outside the area ("Brooklyn", "Chicago").
    if not out["state"]:
        for seg in segs:
            name = re.sub(r"\s+", " ", seg.split(",")[0]).strip(" .").lower()
            st = OUTSIDE_CITIES.get(name) or STATE_NAMES.get(name) or (name.upper() if name.upper() in ALL_STATES and len(name) == 2 else None)
            if st:
                out["state"] = st
                break
    if out["state"] and out["lat"] is None and out["state"] not in ("RI", "MA", "CT"):
        out["confidence"] = "state_only"
    return out


# Large cities outside the commuting area that listings often give without a state.
OUTSIDE_CITIES = {
    "new york city": "NY", "nyc": "NY", "brooklyn": "NY", "bronx": "NY", "the bronx": "NY", "queens": "NY",
    "manhattan": "NY", "staten island": "NY", "albany": "NY", "buffalo": "NY", "newark": "NJ", "jersey city": "NJ",
    "philadelphia": "PA", "pittsburgh": "PA", "washington dc": "DC", "washington, dc": "DC", "chicago": "IL",
    "los angeles": "CA", "san francisco": "CA", "atlanta": "GA", "miami": "FL", "denver": "CO", "nashville": "TN",
    "seattle": "WA", "austin": "TX", "dallas": "TX", "houston": "TX", "baltimore": "MD", "burlington": "VT",
    "portland": "OR",
}


def distance_from_centre(lat: float | None, lon: float | None) -> float | None:
    if lat is None or lon is None:
        return None
    c = centre()
    return round(haversine(c[0], c[1], lat, lon), 1)


def estimate_drive(straight_miles: float) -> tuple[float, float]:
    road = straight_miles * 1.3
    return round(road, 1), round(road / 33 * 60 + 4)


def drive_info(lat: float, lon: float) -> dict:
    """Driving distance/time from the centre, cached per rounded coordinate."""
    c = centre()
    key = f"{c[0]:.3f},{c[1]:.3f}->{lat:.3f},{lon:.3f}"
    row = db.q1("SELECT drive_miles, drive_minutes, source FROM geo_cache WHERE key=?", (key,))
    if row and row["drive_miles"] is not None:
        return {"miles": row["drive_miles"], "minutes": row["drive_minutes"], "source": row["source"]}
    straight = haversine(c[0], c[1], lat, lon)
    s = db.all_settings()
    if s.get("osrm_enabled") and straight <= 60:
        try:
            url = f"{s['osrm_url'].rstrip('/')}/route/v1/driving/{c[1]},{c[0]};{lon},{lat}?overview=false"
            r = httpx.get(url, timeout=10, headers={"User-Agent": config.USER_AGENT})
            if r.status_code == 200:
                route = r.json()["routes"][0]
                miles, minutes = round(route["distance"] / 1609.34, 1), round(route["duration"] / 60)
                db.ex("INSERT OR REPLACE INTO geo_cache(key,lat,lon,drive_miles,drive_minutes,source,at) VALUES(?,?,?,?,?,?,?)",
                      (key, lat, lon, miles, minutes, "osrm", db.now()))
                return {"miles": miles, "minutes": minutes, "source": "osrm"}
        except (httpx.HTTPError, KeyError, IndexError, ValueError):
            pass
    miles, minutes = estimate_drive(straight)
    return {"miles": miles, "minutes": minutes, "source": "estimate"}
