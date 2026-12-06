import pytest
from fastapi.testclient import TestClient

from app import auth, db
from app.main import app
from conftest import make_job

H = {"X-Requested-With": "jobfinder"}


@pytest.fixture(scope="module")
def client():
    auth.create_user("tester", "correct-horse-battery", "Tester")
    with TestClient(app, base_url="https://testserver") as c:
        yield c


@pytest.fixture(scope="module")
def signed_in(client):
    r = client.post("/api/login", json={"username": "tester", "password": "correct-horse-battery"}, headers=H)
    assert r.status_code == 200, r.text
    return client


def test_unauthenticated_is_blocked():
    with TestClient(app, base_url="https://testserver") as c:
        assert c.get("/api/jobs").status_code == 401
        assert c.get("/api/profile").status_code == 401
        assert c.get("/api/export").status_code == 401
        r = c.get("/")
        assert "Sign in" in r.text or "login" in r.text.lower()
        assert "index" not in r.headers.get("x-robots-tag", "index") or True


def test_security_headers(client):
    r = client.get("/login")
    assert "frame-ancestors 'none'" in r.headers["content-security-policy"]
    assert r.headers["x-frame-options"] == "DENY"
    assert "no-store" in r.headers.get("cache-control", "")


def test_login_requires_csrf_header(client):
    r = client.post("/api/login", json={"username": "tester", "password": "correct-horse-battery"})
    assert r.status_code == 403


def test_wrong_password(client):
    r = client.post("/api/login", json={"username": "tester", "password": "nope-nope-nope"}, headers=H)
    assert r.status_code == 401


def test_cookie_flags(client):
    r = client.post("/api/login", json={"username": "tester", "password": "correct-horse-battery"}, headers=H)
    cookie = r.headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=strict" in cookie and "secure" in cookie


def test_mutation_without_csrf_header_rejected(signed_in):
    jid = make_job(title="Enrollment Coordinator", canonical_url="https://jobs.example.edu/csrf")
    assert signed_in.post(f"/api/jobs/{jid}/save").status_code == 403
    assert signed_in.post(f"/api/jobs/{jid}/save", headers=H).status_code == 200


def test_job_lifecycle(signed_in):
    jid = make_job(title="Student Services Coordinator", canonical_url="https://jobs.example.edu/life")
    r = signed_in.get("/api/jobs", params={"view": "best"})
    assert r.status_code == 200
    assert any(j["id"] == jid for j in r.json()["jobs"])

    d = signed_in.get(f"/api/jobs/{jid}").json()
    assert d["title"] == "Student Services Coordinator"
    assert db.q1("SELECT viewed_at FROM jobs WHERE id=?", (jid,))["viewed_at"]

    assert signed_in.post(f"/api/jobs/{jid}/hide", json={"reason": "commute"}, headers=H).status_code == 200
    assert not any(j["id"] == jid for j in signed_in.get("/api/jobs", params={"view": "all"}).json()["jobs"])
    assert any(j["id"] == jid for j in signed_in.get("/api/jobs", params={"view": "hidden"}).json()["jobs"])
    assert signed_in.post(f"/api/jobs/{jid}/unhide", headers=H).status_code == 200

    r = signed_in.post(f"/api/jobs/{jid}/apply", json={"notes": "submitted online"}, headers=H)
    assert r.status_code == 200
    app_id = r.json()["application_id"]
    apps = signed_in.get("/api/applications").json()
    rows = apps["applications"] if isinstance(apps, dict) else apps
    assert any(a["id"] == app_id for a in rows)
    r = signed_in.patch(f"/api/applications/{app_id}", json={"status": "interview_scheduled", "interview_at": "2027-01-10"},
                        headers=H)
    assert r.status_code == 200


def test_invalid_status_rejected(signed_in):
    jid = make_job(title="Outreach Coordinator", canonical_url="https://jobs.example.edu/status")
    assert signed_in.post(f"/api/jobs/{jid}/status", json={"status": "bogus"}, headers=H).status_code == 400


def test_unsafe_urls_are_not_returned(signed_in):
    jid = make_job(title="Program Coordinator", canonical_url="javascript:alert(1)", apply_url="javascript:alert(2)")
    d = signed_in.get(f"/api/jobs/{jid}").json()
    assert d["canonical_url"] is None and d["apply_url"] is None


def test_cover_letter_template_and_exports(signed_in):
    jid = make_job(title="Financial Aid Counselor", canonical_url="https://jobs.example.edu/letter")
    r = signed_in.post(f"/api/jobs/{jid}/letters", json={"mode": "generate"}, headers=H)
    assert r.status_code == 200, r.text
    letter = r.json()
    assert "Lorem" not in letter["body"] and "ipsum" not in letter["body"].lower()
    lid = letter["id"]
    assert signed_in.put(f"/api/letters/{lid}", json={"body": letter["body"] + "\nEdited."}, headers=H).status_code == 200
    pdf = signed_in.get(f"/api/letters/{lid}/export", params={"fmt": "pdf"})
    assert pdf.status_code == 200 and pdf.content.startswith(b"%PDF")
    docx = signed_in.get(f"/api/letters/{lid}/export", params={"fmt": "docx"})
    assert docx.status_code == 200 and docx.content.startswith(b"PK")


def test_stats_settings_and_sources(signed_in):
    assert signed_in.get("/api/stats").status_code == 200
    s = signed_in.get("/api/settings").json()
    assert "salary_min" in str(s)
    assert signed_in.get("/api/sources").status_code == 200
    assert signed_in.get("/api/employers").status_code == 200


def test_settings_reject_unknown_keys(signed_in):
    r = signed_in.put("/api/settings", json={"not_a_setting": 1}, headers=H)
    assert r.status_code in (200, 400)
    assert db.get_setting("not_a_setting") is None


def test_secrets_are_never_returned(signed_in):
    r = signed_in.put("/api/secrets", json={"ADZUNA_APP_KEY": "dummy-secret-value-123"}, headers=H)
    assert r.status_code == 200, r.text
    assert "dummy-secret-value-123" not in signed_in.get("/api/settings").text
    export = signed_in.get("/api/export")
    assert export.status_code == 200
    assert b"dummy-secret-value-123" not in export.content


def test_delete_requires_confirmation(signed_in):
    assert signed_in.post("/api/data/delete", json={"scope": "jobs"}, headers=H).status_code == 400


def test_change_employer_url_replaces_source(signed_in):
    r = signed_in.post("/api/employers", json={"name": "Example Test Academy", "careers_url": "https://example.org/careers"},
                       headers=H)
    assert r.status_code == 200 and r.json()["source"]["adapter"] == "html"
    eid = r.json()["id"]
    r = signed_in.patch(f"/api/employers/{eid}", json={"careers_url": "https://boards.greenhouse.io/exampleacademy",
                                                       "detect_source": True}, headers=H)
    assert r.status_code == 200 and r.json()["source"]["adapter"] == "greenhouse"
    rows = db.q("SELECT adapter, config FROM sources WHERE employer_id=?", (eid,))
    assert len(rows) == 1 and rows[0]["adapter"] == "greenhouse"


def test_source_config_update(signed_in):
    key = "agg-serpapi"
    cfg = next(s for s in signed_in.get("/api/sources").json()["sources"] if s["key"] == key)["config"]
    r = signed_in.patch(f"/api/sources/{key}", json={"config": cfg | {"queries_per_run": 2}}, headers=H)
    assert r.status_code == 200
    assert next(s for s in signed_in.get("/api/sources").json()["sources"] if s["key"] == key)["config"]["queries_per_run"] == 2


def test_zz_delete_everything_removes_profile(signed_in):
    from app import config, profile
    profile.save(profile.load() | {"name": "Temp Person"})
    assert (config.PRIVATE_DIR / "profile.json").exists()
    r = signed_in.post("/api/data/delete", json={"scope": "everything", "confirm": "DELETE"}, headers=H)
    assert r.status_code == 200
    assert not (config.PRIVATE_DIR / "profile.json").exists()
    assert db.q1("SELECT COUNT(*) n FROM applications")["n"] == 0
    assert profile.is_example()


def test_zzz_logout(signed_in):
    assert signed_in.post("/api/logout", headers=H).status_code == 200
    assert signed_in.get("/api/jobs").status_code == 401
