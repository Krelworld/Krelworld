"""Learning from the candidate's decisions without over-generalising.

Each hide/save/apply records the listing's features (role family, sector, employer, sales orientation, seniority,
salary band, distance band, a few title keywords). A feature's adjustment is a damped average:

    adj(feature) = K * (positives - negatives) / (n + PRIOR)

with PRIOR = 4, so one isolated hide barely moves anything (e.g. one hidden university job changes that employer by
about -1 point), while a consistent pattern across several decisions has a visible effect. Hide reasons target the
relevant feature (e.g. "Too sales-oriented" only teaches about sales orientation, "Not interested in employer" is the
only reason that teaches about the employer). The total adjustment is capped at +/-8 points, and salary and
geographic rules are never relaxed or tightened by learning.
"""
from __future__ import annotations

import re
from collections import defaultdict

from . import db

K, PRIOR, CAP = 6.0, 4.0, 8.0

HIDE_REASONS = {
    "too_sales": "Too sales-oriented",
    "salary_low": "Salary too low",
    "too_far": "Too far away",
    "wrong_sector": "Wrong sector",
    "too_senior": "Too senior",
    "insufficient_experience": "Insufficient experience",
    "employer": "Not interested in employer",
    "responsibilities": "Unappealing responsibilities",
    "already_applied": "Already applied",
    "other": "Other",
}
# Which feature kinds a hide reason may teach about (None = no learning).
REASON_FEATURES = {
    "too_sales": {"sales"}, "salary_low": {"salary_band"}, "too_far": {"distance_band"}, "wrong_sector": {"sector"},
    "too_senior": {"seniority"}, "insufficient_experience": {"seniority", "family"}, "employer": {"employer"},
    "responsibilities": {"family", "kw"}, "already_applied": set(), "other": {"family"}, None: {"family", "kw"},
}
POSITIVE_FEATURES = {"family", "sector", "employer", "kw"}
STOP = {"and", "of", "the", "for", "to", "in", "i", "ii", "iii", "2", "3", "senior", "assistant", "associate", "coordinator",
        "specialist", "manager", "officer", "director", "part", "full", "time"}


def features(job: dict) -> dict[str, list[str]]:
    flags = db.unj(job.get("flags"), []) if isinstance(job.get("flags"), str) else (job.get("flags") or [])
    sal = job.get("salary_annual_max") or job.get("salary_annual_min")
    dist = job.get("distance_miles")
    kws = [w for w in re.findall(r"[a-z]+", (job.get("title_norm") or "").lower()) if w not in STOP and len(w) > 3][:4]
    return {
        "family": [job.get("role_family") or "other"],
        "sector": [job.get("sector") or "other"],
        "employer": [job.get("employer_norm") or ""],
        "sales": ["sales_oriented"] if "sales_oriented" in flags else [],
        "seniority": ["too_senior"] if "too_senior" in flags else ["entry_level"] if "entry_level" in flags else [],
        "salary_band": [f"{int(sal // 10000) * 10}k"] if sal else [],
        "distance_band": [f"{int(dist // 5) * 5}mi"] if dist is not None else [],
        "kw": kws,
    }


def record(job: dict, action: str, reason: str | None = None) -> None:
    db.ex("INSERT INTO feedback(job_id,action,reason,features,created_at) VALUES(?,?,?,?,?)",
          (job["id"], action, reason, db.j(features(job)), db.now()))


def model() -> dict[str, float]:
    """Compute per-feature adjustments from all recorded feedback (cheap; a few hundred rows at most)."""
    if db.get_setting("learned_reset_at"):
        rows = db.q("SELECT action, reason, features FROM feedback WHERE created_at > ?", (db.get_setting("learned_reset_at"),))
    else:
        rows = db.q("SELECT action, reason, features FROM feedback")
    pos, neg, n = defaultdict(float), defaultdict(float), defaultdict(float)
    for r in rows:
        feats = db.unj(r["features"], {})
        if r["action"] in ("save", "apply"):
            kinds, w = POSITIVE_FEATURES, (1.0 if r["action"] == "save" else 1.5)
            for kind in kinds:
                for v in feats.get(kind, []):
                    pos[f"{kind}:{v}"] += w
                    n[f"{kind}:{v}"] += w
        elif r["action"] == "hide":
            for kind in REASON_FEATURES.get(r["reason"], {"family"}):
                for v in feats.get(kind, []):
                    neg[f"{kind}:{v}"] += 1
                    n[f"{kind}:{v}"] += 1
        elif r["action"] == "unhide":
            for kind in ("family", "kw", "employer", "sector"):
                for v in feats.get(kind, []):
                    neg[f"{kind}:{v}"] -= 1
    return {k: K * (pos[k] - neg[k]) / (n[k] + PRIOR) for k in n if abs(pos[k] - neg[k]) > 0}


def adjustment(job: dict, m: dict[str, float] | None = None) -> tuple[float, list[str]]:
    m = model() if m is None else m
    if not m:
        return 0.0, []
    total, notes = 0.0, []
    for kind, vals in features(job).items():
        if kind in ("salary_band", "distance_band"):
            continue  # salary & distance rules are explicit settings, not learned
        for v in vals:
            a = m.get(f"{kind}:{v}")
            if a and abs(a) >= 0.5:
                total += a * (0.5 if kind == "kw" else 1.0)
                notes.append(f"{kind.replace('_', ' ')} '{v}': {a:+.1f}")
    total = max(-CAP, min(CAP, total))
    return round(total, 1), notes


def summary() -> list[dict]:
    m = model()
    return sorted(({"feature": k, "adjustment": round(v, 2)} for k, v in m.items()), key=lambda x: -abs(x["adjustment"]))[:40]


def reset() -> None:
    db.set_setting("learned_reset_at", db.now())
