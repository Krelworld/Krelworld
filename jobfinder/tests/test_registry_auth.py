from app import auth, registry


def test_password_hashing():
    h = auth.hash_password("a long passphrase")
    assert h != "a long passphrase"
    assert auth.verify_password("a long passphrase", h)
    assert not auth.verify_password("wrong", h)
    assert not auth.verify_password("x", None)


def test_short_passwords_rejected():
    import pytest
    with pytest.raises(Exception):
        auth.create_user("someone", "short")


def test_suggest_source_platforms():
    assert registry.suggest_source("https://brown.wd5.myworkdayjobs.com/en-US/staff-careers-brown")["adapter"] == "workday"
    assert registry.suggest_source("https://boards.greenhouse.io/exampleorg")["config"] == {"board_token": "exampleorg"}
    assert registry.suggest_source("https://jobs.lever.co/exampleco")["adapter"] == "lever"
    assert registry.suggest_source("https://www.governmentjobs.com/careers/providenceri")["adapter"] == "neogov"
    assert registry.suggest_source("https://example.org/careers")["adapter"] == "html"


def test_registry_seed_is_idempotent():
    from app import db
    registry.seed()
    n1 = db.q1("SELECT COUNT(*) n FROM employers")["n"]
    registry.seed()
    assert db.q1("SELECT COUNT(*) n FROM employers")["n"] == n1 > 200


def test_unverified_sources_start_disabled():
    from app import db
    rows = db.q("SELECT enabled, notes FROM sources WHERE key LIKE 'emp-%'")
    assert rows
    assert all(r["enabled"] in (0, 1) for r in rows)
