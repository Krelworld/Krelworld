from app import scoring


def test_screen_out_unsuitable_titles():
    for t in ["Registered Nurse", "Speech-Language Pathologist", "School Psychologist", "Custodian",
              "Paraeducator", "Pharmacy Technician", "Line Cook", "Behavior Technician (RBT)", "JV Soccer Coach"]:
        keep, why = scoring.screen_title(t)
        assert not keep, t


def test_keep_relevant_titles():
    for t in ["Financial Aid Counselor", "Admissions Counselor", "Program Coordinator", "Student Services Coordinator",
              "Enrollment Specialist", "Outreach Coordinator"]:
        keep, _ = scoring.screen_title(t)
        assert keep, t


def test_geo_score_bands():
    assert scoring.geo_score(5, False, 25, 30) == 100
    assert scoring.geo_score(28, False, 25, 30) == 62
    assert scoring.geo_score(45, False, 25, 30) == 0
    assert scoring.geo_score(None, True, 25, 30) == 70


def test_combine_weights():
    sub = {"experience": 100, "trajectory": 100, "qualifications": 100, "salary": 0, "geography": 0}
    w = {"experience": 30, "trajectory": 25, "qualifications": 20, "salary": 15, "geography": 10}
    assert scoring.combine(sub, w) == 75.0


def test_classification_thresholds():
    assert scoring.classify_score(91) == "Exceptional match"
    assert scoring.classify_score(80) == "Strong match"
    assert scoring.classify_score(70).startswith("Good")
    assert scoring.classify_score(60) == "Worth considering"


def test_hard_exclusions_beat_keep_phrases():
    assert not scoring.screen_title("Graduate Assistant - Student Success and Equity")[0]
    assert not scoring.screen_title("Financial Aid Intern")[0]
    assert scoring.screen_title("Internship Coordinator")[0]


def test_out_of_area_location_without_state():
    from app import geo
    assert geo.parse_location("New York")["state"] == "NY"
    assert geo.parse_location("Brooklyn")["state"] == "NY"
    assert geo.parse_location("Pawtucket")["state"] == "RI"
