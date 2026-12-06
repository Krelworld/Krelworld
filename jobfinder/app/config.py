"""Runtime configuration.

Everything sensitive lives outside the repository:
  * DATA_DIR    – SQLite database, backups, generated documents (default ./data)
  * PRIVATE_DIR – candidate profile + source documents (default ./private)
  * SECRETS_FILE – API keys / SMTP credentials (default DATA_DIR/secrets.env, mode 0600)

Non-secret tunables have defaults here and can be overridden from the Settings page
(stored in the `settings` table) or by environment variables.
"""
from __future__ import annotations

import os
import stat
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SEED_DIR = ROOT / "seed"
DATA_DIR = Path(os.environ.get("JOBFINDER_DATA_DIR", ROOT / "data")).resolve()
PRIVATE_DIR = Path(os.environ.get("JOBFINDER_PRIVATE_DIR", ROOT / "private")).resolve()
DB_PATH = Path(os.environ.get("JOBFINDER_DB", DATA_DIR / "jobfinder.db"))
SECRETS_FILE = Path(os.environ.get("JOBFINDER_SECRETS", DATA_DIR / "secrets.env"))

# Keys that may be stored in the secrets file and edited from Settings (values never sent to the browser).
SECRET_KEYS = [
    "ANTHROPIC_API_KEY",
    "ADZUNA_APP_ID", "ADZUNA_APP_KEY",
    "USAJOBS_API_KEY", "USAJOBS_USER_AGENT_EMAIL",
    "SERPAPI_KEY",
    "JOOBLE_API_KEY",
    "JSEARCH_API_KEY",
    "CAREERONESTOP_USER_ID", "CAREERONESTOP_TOKEN",
    "SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASSWORD", "SMTP_FROM",
]

DEFAULTS: dict[str, object] = {
    # --- search parameters (non-negotiables from the brief; editable only deliberately) ---
    "salary_min": 60000,
    "salary_max": 95000,
    "radius_preferred_miles": 25,
    "radius_max_miles": 30,
    "center_label": "Providence, RI",
    "center_lat": 41.8240,
    "center_lon": -71.4128,
    "include_remote": True,
    "min_score_visible": 50,
    # --- scoring weights (sum 100) ---
    "w_experience": 30, "w_trajectory": 25, "w_qualifications": 20, "w_salary": 15, "w_geography": 10,
    # --- AI ---
    "ai_enabled": True,
    "ai_eval_model": "claude-haiku-5-5",
    "ai_letter_model": "claude-opus-5-5",
    "ai_letter_effort": "medium",
    "ai_monthly_budget_usd": 15.0,
    "ai_daily_eval_limit": 150,
    "ai_eval_min_prescore": 40,
    # --- schedule (America/New_York) ---
    "daily_scan_time": "05:30",
    "incremental_hours": 4,
    "incremental_enabled": True,
    # --- notifications ---
    "digest_enabled": False,
    "digest_to": "",
    "digest_min_score": 70,
    "digest_frequency": "daily",   # daily | weekdays | weekly | off
    # --- driving estimates ---
    "osrm_enabled": True,
    "osrm_url": "https://router.project-osrm.org",
    # --- auth ---
    "session_days": 30,
}

USER_AGENT = os.environ.get(
    "JOBFINDER_USER_AGENT",
    "PrivateJobFinder/1.0 (personal job search tool; low-volume; +https://github.com/)",
)


def ensure_dirs() -> None:
    for d in (DATA_DIR, PRIVATE_DIR, DATA_DIR / "backups", DATA_DIR / "exports"):
        d.mkdir(parents=True, exist_ok=True)
    try:
        os.chmod(DATA_DIR, 0o700)
        os.chmod(PRIVATE_DIR, 0o700)
    except OSError:
        pass


def load_secrets() -> dict[str, str]:
    """Read KEY=VALUE pairs from the secrets file, then let real env vars override."""
    vals: dict[str, str] = {}
    if SECRETS_FILE.exists():
        for line in SECRETS_FILE.read_text().splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            vals[k.strip()] = v.strip().strip('"').strip("'")
    for k in SECRET_KEYS:
        if os.environ.get(k):
            vals[k] = os.environ[k]
    return vals


def save_secrets(updates: dict[str, str]) -> None:
    vals = {}
    if SECRETS_FILE.exists():
        for line in SECRETS_FILE.read_text().splitlines():
            if "=" in line and not line.strip().startswith("#"):
                k, v = line.split("=", 1)
                vals[k.strip()] = v.strip()
    for k, v in updates.items():
        if k not in SECRET_KEYS:
            continue
        if v is None or v == "":
            vals.pop(k, None)
        else:
            if "\n" in v or "\r" in v:
                raise ValueError("invalid secret value")
            vals[k] = v
    SECRETS_FILE.parent.mkdir(parents=True, exist_ok=True)
    tmp = SECRETS_FILE.with_suffix(".tmp")
    tmp.write_text("".join(f"{k}={v}\n" for k, v in sorted(vals.items())))
    os.chmod(tmp, stat.S_IRUSR | stat.S_IWUSR)
    tmp.replace(SECRETS_FILE)


def secret(name: str) -> str | None:
    return load_secrets().get(name) or None
