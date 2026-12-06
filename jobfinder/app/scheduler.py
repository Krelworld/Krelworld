"""In-process scheduler (America/New_York).

* Comprehensive daily scan at the configured time (default 05:30 ET).
* Optional incremental scans of priority-1 employer career sites every N hours between 07:00 and 21:00 ET.
* Nightly database backup (and optional upload to a Cloud Storage bucket).
* If the server was down at scan time, the missed daily scan runs as soon as it starts again.

The runs table doubles as a lock, so scheduled and manual refreshes can never overlap.
"""
from __future__ import annotations

import gzip
import logging
import os
import shutil
import subprocess
import threading
import time
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from . import config, db, pipeline

ET = ZoneInfo("America/New_York")
log = logging.getLogger("jobfinder.scheduler")
_stop = threading.Event()


def _last(kind: str) -> datetime | None:
    row = db.q1("SELECT started_at FROM runs WHERE kind=? AND status IN ('ok','partial') ORDER BY id DESC LIMIT 1", (kind,))
    return datetime.fromisoformat(row["started_at"]).astimezone(ET) if row else None


def due_daily(now: datetime) -> bool:
    hh, mm = (int(x) for x in str(db.get_setting("daily_scan_time") or "05:30").split(":"))
    target = now.replace(hour=hh, minute=mm, second=0, microsecond=0)
    if now < target:
        target -= timedelta(days=1)
    last = _last("scheduled")
    return last is None or last < target


def due_incremental(now: datetime) -> bool:
    s = db.all_settings()
    if not s.get("incremental_enabled") or not (7 <= now.hour < 21):
        return False
    last = max([d for d in (_last("incremental"), _last("scheduled"), _last("manual")) if d] or [datetime.min.replace(tzinfo=ET)])
    return now - last >= timedelta(hours=float(s.get("incremental_hours") or 4))


def backup_now() -> str:
    dest_dir = config.DATA_DIR / "backups"
    dest_dir.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now(ET).strftime("%Y%m%d")
    raw = dest_dir / f"jobfinder-{stamp}.db"
    db.backup(str(raw))
    gz = raw.with_suffix(".db.gz")
    with open(raw, "rb") as f, gzip.open(gz, "wb") as g:
        shutil.copyfileobj(f, g)
    raw.unlink()
    os.chmod(gz, 0o600)
    # keep 14 local copies
    for old in sorted(dest_dir.glob("jobfinder-*.db.gz"))[:-14]:
        old.unlink()
    bucket = os.environ.get("JOBFINDER_BACKUP_BUCKET")
    if bucket and shutil.which("gcloud"):
        subprocess.run(["gcloud", "storage", "cp", str(gz), f"gs://{bucket}/backups/{gz.name}"], check=False,
                       capture_output=True, timeout=300)
    return str(gz)


def loop() -> None:
    last_backup_day = None
    time.sleep(20)  # let the web server start first
    while not _stop.is_set():
        try:
            now = datetime.now(ET)
            if due_daily(now):
                log.info("starting daily scan")
                pipeline.run(kind="scheduled")
            elif due_incremental(now):
                log.info("starting incremental scan")
                pipeline.run(kind="incremental")
            if now.hour == 3 and last_backup_day != now.date():
                backup_now()
                last_backup_day = now.date()
        except Exception:  # noqa: BLE001
            log.exception("scheduler iteration failed")
        _stop.wait(60)


def start() -> threading.Thread:
    t = threading.Thread(target=loop, daemon=True, name="scheduler")
    t.start()
    return t


def stop() -> None:
    _stop.set()


def next_runs() -> dict:
    now = datetime.now(ET)
    hh, mm = (int(x) for x in str(db.get_setting("daily_scan_time") or "05:30").split(":"))
    nxt = now.replace(hour=hh, minute=mm, second=0, microsecond=0)
    if nxt <= now:
        nxt += timedelta(days=1)
    return {"next_daily": nxt.isoformat(), "timezone": "America/New_York"}
