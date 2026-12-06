"""Test configuration: every test run uses throwaway data/private directories, so the real database, profile and
API keys are never touched (and the example profile from seed/ is used)."""
import os
import sys
import tempfile
from pathlib import Path

_TMP = Path(tempfile.mkdtemp(prefix="jobfinder-test-"))
os.environ["JOBFINDER_DATA_DIR"] = str(_TMP / "data")
os.environ["JOBFINDER_PRIVATE_DIR"] = str(_TMP / "private")
os.environ["JOBFINDER_NO_SCHEDULER"] = "1"
for k in list(os.environ):
    if k.startswith(("ANTHROPIC_", "ADZUNA_", "SERPAPI_", "JSEARCH_", "USAJOBS_", "JOOBLE_", "CAREERONESTOP_", "SMTP_")):
        del os.environ[k]
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pytest  # noqa: E402

from app import config, db  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def _database():
    config.ensure_dirs()
    db.init()
    yield


def make_job(**kw) -> int:
    """Insert a minimal, already-scored job row and return its id."""
    from app.normalize import employer_norm, title_norm
    row = {
        "title": "Financial Aid Counselor", "employer_name": "Example College", "city": "Providence", "state": "RI",
        "canonical_url": "https://jobs.example.edu/1", "apply_url": "https://jobs.example.edu/1/apply",
        "description": "Advise students on FAFSA and financial aid packages.", "relevance": "candidate",
        "eligibility": "eligible", "score": 82.0, "sector": "education", "salary_status": "advertised",
        "salary_annual_min": 62000, "salary_annual_max": 70000, "distance_miles": 3.0, "reasons": "[]", "gaps": "[]",
        "flags": "[]", "first_seen_at": db.now(), "last_seen_at": db.now(), "work_arrangement": "onsite",
    }
    row.update(kw)
    row["employer_norm"] = employer_norm(row["employer_name"])
    row["title_norm"] = title_norm(row["title"])
    cols = ", ".join(row)
    return db.ex(f"INSERT INTO jobs ({cols}) VALUES ({', '.join('?' * len(row))})", list(row.values()))
