"""SQLite storage. One file, WAL mode, versioned migrations via PRAGMA user_version."""
from __future__ import annotations

import json
import sqlite3
import threading
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Any, Iterable

from . import config

_local = threading.local()
_write_lock = threading.RLock()


def now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def connect() -> sqlite3.Connection:
    conn = getattr(_local, "conn", None)
    if conn is None:
        config.ensure_dirs()
        conn = sqlite3.connect(config.DB_PATH, timeout=30, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute("PRAGMA foreign_keys=ON")
        conn.execute("PRAGMA busy_timeout=30000")
        _local.conn = conn
    return conn


def reset_connection() -> None:
    conn = getattr(_local, "conn", None)
    if conn is not None:
        conn.close()
        _local.conn = None


@contextmanager
def tx():
    """Serialised write transaction."""
    with _write_lock:
        conn = connect()
        try:
            conn.execute("BEGIN IMMEDIATE")
            yield conn
            conn.execute("COMMIT")
        except Exception:
            conn.execute("ROLLBACK")
            raise


def q(sql: str, params: Iterable[Any] = ()) -> list[sqlite3.Row]:
    return connect().execute(sql, tuple(params)).fetchall()


def q1(sql: str, params: Iterable[Any] = ()) -> sqlite3.Row | None:
    return connect().execute(sql, tuple(params)).fetchone()


def ex(sql: str, params: Iterable[Any] = ()) -> int:
    with tx() as c:
        cur = c.execute(sql, tuple(params))
        return cur.lastrowid


def j(v: Any) -> str:
    return json.dumps(v, ensure_ascii=False, sort_keys=True, default=str)


def unj(v: str | None, default: Any = None) -> Any:
    if not v:
        return default
    try:
        return json.loads(v)
    except (ValueError, TypeError):
        return default


SCHEMA_V1 = """
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, display_name TEXT,
  pw_hash TEXT, tailscale_login TEXT, created_at TEXT, last_login_at TEXT);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT, expires_at TEXT);

CREATE TABLE IF NOT EXISTS employers (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, name_norm TEXT NOT NULL, aliases TEXT,
  sector TEXT, city TEXT, state TEXT, lat REAL, lon REAL,
  careers_url TEXT, platform TEXT, adapter_config TEXT, priority INTEGER DEFAULT 2,
  enabled INTEGER DEFAULT 1, origin TEXT DEFAULT 'seed',   -- seed | user | suggested
  notes TEXT, created_at TEXT, updated_at TEXT,
  UNIQUE(name_norm));

CREATE TABLE IF NOT EXISTS sources (
  key TEXT PRIMARY KEY, kind TEXT NOT NULL,                 -- ats | aggregator | board | feed
  adapter TEXT NOT NULL, name TEXT NOT NULL, employer_id INTEGER REFERENCES employers(id) ON DELETE CASCADE,
  config TEXT, enabled INTEGER DEFAULT 1, priority INTEGER DEFAULT 2,
  last_run_at TEXT, last_success_at TEXT, last_status TEXT, last_error TEXT,
  last_count INTEGER, last_relevant INTEGER, consecutive_failures INTEGER DEFAULT 0,
  verified_at TEXT, notes TEXT);

CREATE TABLE IF NOT EXISTS runs (
  id INTEGER PRIMARY KEY, kind TEXT, started_at TEXT, finished_at TEXT, heartbeat_at TEXT,
  status TEXT, stats TEXT, error TEXT);

CREATE TABLE IF NOT EXISTS source_runs (
  id INTEGER PRIMARY KEY, run_id INTEGER REFERENCES runs(id) ON DELETE CASCADE, source_key TEXT,
  started_at TEXT, finished_at TEXT, status TEXT, fetched INTEGER, relevant INTEGER, new INTEGER, error TEXT);

CREATE TABLE IF NOT EXISTS jobs (
  id INTEGER PRIMARY KEY,
  fingerprint TEXT, title TEXT NOT NULL, title_norm TEXT, employer_name TEXT, employer_norm TEXT,
  employer_id INTEGER REFERENCES employers(id) ON DELETE SET NULL,
  requisition_id TEXT, canonical_url TEXT, apply_url TEXT,
  location_raw TEXT, city TEXT, state TEXT, lat REAL, lon REAL, location_confidence TEXT,
  distance_miles REAL, drive_miles REAL, drive_minutes REAL, drive_source TEXT,
  work_arrangement TEXT, employment_type TEXT,
  salary_text TEXT, salary_min REAL, salary_max REAL, salary_period TEXT, hours_per_week REAL,
  salary_annual_min REAL, salary_annual_max REAL, salary_status TEXT, salary_note TEXT,
  description TEXT, description_hash TEXT, summary TEXT,
  date_posted TEXT, deadline TEXT, first_seen_at TEXT, last_seen_at TEXT,
  last_verified_at TEXT, verification_status TEXT DEFAULT 'active', missed_runs INTEGER DEFAULT 0,
  sector TEXT, role_family TEXT, relevance TEXT,              -- relevance: candidate | screened_out
  eligibility TEXT, score REAL, prescore REAL, score_breakdown TEXT, reasons TEXT, gaps TEXT,
  qualifications TEXT, ai_eval TEXT, ai_eval_hash TEXT, flags TEXT,
  user_status TEXT DEFAULT 'new', saved INTEGER DEFAULT 0, hidden INTEGER DEFAULT 0,
  hide_reason TEXT, hidden_at TEXT, viewed_at TEXT, applied_at TEXT,
  excluded_by INTEGER, reposted_of INTEGER, notes TEXT, provenance TEXT, updated_at TEXT);
CREATE INDEX IF NOT EXISTS ix_jobs_fp ON jobs(fingerprint);
CREATE INDEX IF NOT EXISTS ix_jobs_emp ON jobs(employer_norm, title_norm);
CREATE INDEX IF NOT EXISTS ix_jobs_req ON jobs(employer_norm, requisition_id);
CREATE INDEX IF NOT EXISTS ix_jobs_url ON jobs(canonical_url);
CREATE INDEX IF NOT EXISTS ix_jobs_score ON jobs(relevance, score);

CREATE TABLE IF NOT EXISTS job_sources (
  id INTEGER PRIMARY KEY, job_id INTEGER REFERENCES jobs(id) ON DELETE CASCADE,
  source_key TEXT, external_id TEXT, url TEXT, title TEXT, first_seen_at TEXT, last_seen_at TEXT,
  UNIQUE(source_key, external_id));
CREATE INDEX IF NOT EXISTS ix_js_job ON job_sources(job_id);
CREATE INDEX IF NOT EXISTS ix_js_url ON job_sources(url);

-- Application history. Seeded entries and user "Mark as applied" both live here, and every entry
-- acts as a permanent exclusion until its status is changed to 'restored'.
CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY, job_id INTEGER REFERENCES jobs(id) ON DELETE SET NULL,
  employer TEXT, employer_norm TEXT, employer_aliases TEXT, title TEXT, title_norm TEXT,
  requisition_id TEXT, urls TEXT, description_snapshot TEXT, description_shingles TEXT,
  status TEXT DEFAULT 'applied', applied_at TEXT, interview_at TEXT, follow_up_at TEXT,
  notes TEXT, origin TEXT DEFAULT 'user', created_at TEXT, updated_at TEXT, restored INTEGER DEFAULT 0);

CREATE TABLE IF NOT EXISTS status_history (
  id INTEGER PRIMARY KEY, job_id INTEGER, application_id INTEGER, old_status TEXT, new_status TEXT,
  at TEXT, user_id INTEGER, note TEXT);

CREATE TABLE IF NOT EXISTS cover_letters (
  id INTEGER PRIMARY KEY, job_id INTEGER REFERENCES jobs(id) ON DELETE CASCADE,
  version INTEGER, body TEXT, meta TEXT, instructions TEXT, model TEXT, method TEXT,
  warnings TEXT, saved INTEGER DEFAULT 0, created_at TEXT);

CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY, job_id INTEGER, action TEXT, reason TEXT, features TEXT, created_at TEXT);

CREATE TABLE IF NOT EXISTS ai_usage (
  id INTEGER PRIMARY KEY, at TEXT, purpose TEXT, model TEXT, job_id INTEGER,
  input_tokens INTEGER, output_tokens INTEGER, cache_read INTEGER, cache_write INTEGER,
  cost_usd REAL, ok INTEGER, error TEXT);

CREATE TABLE IF NOT EXISTS ai_cache (
  key TEXT PRIMARY KEY, purpose TEXT, model TEXT, result TEXT, created_at TEXT);

CREATE TABLE IF NOT EXISTS geo_cache (
  key TEXT PRIMARY KEY, lat REAL, lon REAL, drive_miles REAL, drive_minutes REAL, source TEXT, at TEXT);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY, job_id INTEGER, kind TEXT, at TEXT, UNIQUE(job_id, kind));

CREATE TABLE IF NOT EXISTS audit (
  id INTEGER PRIMARY KEY, at TEXT, user_id INTEGER, action TEXT, detail TEXT);
"""

MIGRATIONS = [SCHEMA_V1]


def init() -> None:
    conn = connect()
    ver = conn.execute("PRAGMA user_version").fetchone()[0]
    for i, script in enumerate(MIGRATIONS[ver:], start=ver + 1):
        with _write_lock:
            conn.executescript(script)
            conn.execute(f"PRAGMA user_version={i}")
            conn.commit()


# ---------------------------------------------------------------- settings
def get_setting(key: str, default: Any = None) -> Any:
    row = q1("SELECT value FROM settings WHERE key=?", (key,))
    if row is None:
        return config.DEFAULTS.get(key, default) if default is None else default
    return unj(row["value"], default)


def all_settings() -> dict[str, Any]:
    out = dict(config.DEFAULTS)
    for row in q("SELECT key, value FROM settings"):
        out[row["key"]] = unj(row["value"])
    return out


def set_setting(key: str, value: Any) -> None:
    ex("INSERT INTO settings(key,value,updated_at) VALUES(?,?,?) "
       "ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at",
       (key, j(value), now()))


def audit(action: str, detail: Any = None, user_id: int | None = None) -> None:
    ex("INSERT INTO audit(at,user_id,action,detail) VALUES(?,?,?,?)", (now(), user_id, action, j(detail)))


def backup(dest: str) -> None:
    src = connect()
    with sqlite3.connect(dest) as out:
        src.backup(out)
