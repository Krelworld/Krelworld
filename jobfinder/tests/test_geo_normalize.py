from app import geo, normalize


def test_parse_city_state():
    loc = geo.parse_location("Providence, RI")
    assert loc["state"] == "RI" and loc["lat"] is not None
    assert geo.distance_from_centre(loc["lat"], loc["lon"]) < 5


def test_far_city_is_far():
    loc = geo.parse_location("Boston, MA")
    d = geo.distance_from_centre(loc["lat"], loc["lon"])
    assert 35 < d < 50


def test_remote_detection():
    assert geo.parse_location("Remote (US)")["remote"] is True
    assert geo.parse_location("Hybrid - Warwick, RI")["hybrid"] is True


def test_empty_location():
    assert geo.parse_location(None)["confidence"] == "none"


def test_html_to_text_strips_scripts_and_keeps_text():
    html = "<form><div><p>Hello <b>world</b></p><script>alert(1)</script><button>Apply</button><ul><li>One</li></ul></div></form>"
    t = normalize.html_to_text(html)
    assert "Hello world" in t and "One" in t
    assert "alert" not in t and "Apply" not in t


def test_canonical_url_drops_tracking():
    a = normalize.canonical_url("https://Example.com/jobs/1?utm_source=x&id=5#top")
    b = normalize.canonical_url("https://example.com/jobs/1?id=5")
    assert a == b


def test_employer_norm():
    assert normalize.employer_norm("Brown University, Inc.") == normalize.employer_norm("brown university")


def test_requisition_extraction():
    assert normalize.extract_requisition("Job ID: JR-117221 Coordinator") is not None


def test_similarity():
    a = normalize.shingles("advise students on financial aid packages and federal regulations " * 3)
    b = normalize.shingles("advise students on financial aid packages and federal regulations " * 3)
    assert normalize.jaccard(a, b) == 1.0
    assert normalize.token_set_similarity(normalize.title_norm("Financial Aid Counselor"),
                                           normalize.title_norm("Counselor, Financial Aid")) == 1.0


def test_stated_state_is_respected():
    assert geo.parse_location("Charlestown, MA")["state"] == "MA"
    assert geo.parse_location("Charlestown, RI")["state"] == "RI"


def test_directional_town_names():
    # "east " must not be rewritten as if it contained "St " (regression)
    for name, st in [("East Providence, Rhode Island", "RI"), ("East Greenwich, RI", "RI"), ("West Warwick, RI", "RI"),
                     ("E. Providence, RI", "RI"), ("North Easton, MA", "MA")]:
        g = geo.parse_location(name)
        assert g["lat"] is not None and g["state"] == st, name
