"""Candidate profile loader. The real profile lives in PRIVATE_DIR/profile.json (never committed)."""
from __future__ import annotations

import json
from datetime import date

from . import config

_cache: dict | None = None
_mtime: float | None = None


def path():
    p = config.PRIVATE_DIR / "profile.json"
    return p if p.exists() else config.SEED_DIR / "profile.example.json"


def is_example() -> bool:
    return not (config.PRIVATE_DIR / "profile.json").exists()


def load() -> dict:
    global _cache, _mtime
    p = path()
    m = p.stat().st_mtime
    if _cache is None or m != _mtime or _cache.get("_path") != str(p):
        _cache = json.loads(p.read_text())
        _cache["_path"] = str(p)
        _mtime = m
    return _cache


def save(data: dict) -> None:
    global _cache
    data = {k: v for k, v in data.items() if not k.startswith("_")}
    p = config.PRIVATE_DIR / "profile.json"
    config.ensure_dirs()
    tmp = p.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, indent=2, ensure_ascii=False))
    tmp.chmod(0o600)
    tmp.replace(p)
    _cache = None


def invalidate() -> None:
    global _cache
    _cache = None


def years_in(sector: str) -> float:
    total = 0.0
    today = date.today()
    for e in load().get("experience", []):
        if e.get("sector") != sector:
            continue
        s = e.get("start") or ""
        y, mth = (int(s[:4]), int(s[5:7]) if len(s) >= 7 else 1) if s else (today.year, 1)
        end = e.get("end")
        ey, em = (int(end[:4]), int(end[5:7]) if len(end) >= 7 else 12) if end else (today.year, today.month)
        total += max(0, (ey - y) + (em - mth) / 12)
    return round(total, 1)


def total_years() -> float:
    exps = load().get("experience", [])
    if not exps:
        return 0
    starts = [int(e["start"][:4]) for e in exps if e.get("start")]
    return float(date.today().year - min(starts)) if starts else 0.0


def public_view() -> dict:
    """Profile data safe to show in the authenticated UI (everything except raw CV text)."""
    p = load()
    return {k: v for k, v in p.items() if k not in ("cv_text", "_path")} | {"is_example": is_example()}
