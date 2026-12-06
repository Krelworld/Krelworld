from app import db, exclusions
from app.normalize import employer_norm, title_norm


def _job(**kw):
    j = {"employer_name": "Example University", "title": "Admissions Counselor", "requisition_id": None,
         "canonical_url": "https://example.edu/jobs/9", "all_urls": [], "description": None,
         "date_posted": None, "first_seen_at": db.now()}
    j.update(kw)
    j["employer_norm"] = employer_norm(j["employer_name"])
    j["title_norm"] = title_norm(j["title"])
    return j


def test_exclusion_matching():
    app_id = exclusions.add_application(employer="Example University", title="Admissions Counselor",
                                        requisition_id="R-1001", urls=["https://example.edu/jobs/9"],
                                        applied_at="2026-11-01")
    apps = exclusions._apps()
    # same requisition
    assert exclusions.match(_job(requisition_id="R-1001", canonical_url="https://other.example/x"), apps) == ("excluded", app_id)
    # same URL (tracking parameters ignored)
    assert exclusions.match(_job(canonical_url="https://example.edu/jobs/9?utm_source=feed"), apps)[0] == "excluded"
    # same employer and title, no requisition
    assert exclusions.match(_job(canonical_url="https://board.example/123"), apps)[0] == "excluded"
    # different employer -> not excluded
    assert exclusions.match(_job(employer_name="Other College", canonical_url="https://o.example/1"), apps) == (None, None)
    # same title at same employer, new requisition, posted later -> reposted
    kind, _ = exclusions.match(_job(requisition_id="R-2002", canonical_url="https://board.example/456",
                                    date_posted="2027-03-01"), apps)
    assert kind == "reposted"
