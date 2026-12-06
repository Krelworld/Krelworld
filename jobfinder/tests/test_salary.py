from app import salary


def test_annual_range():
    s = salary.parse_salary_text("Salary range: $62,000 - $70,000 per year")
    assert s["annual_min"] == 62000 and s["annual_max"] == 70000 and s["period"] == "year"


def test_hourly_is_annualised_and_noted():
    s = salary.parse_salary_text("Pay: $30.00 - $35.00 per hour")
    assert s["period"] == "hour"
    assert s["annual_min"] == 30 * 40 * 52
    assert "40 hours" in s["note"]


def test_hourly_with_contracted_hours():
    s = salary.parse_salary_text("$30/hour", hours=35)
    assert s["annual_min"] == 30 * 35 * 52


def test_k_suffix():
    s = salary.parse_salary_text("$60-75K annually")
    assert (s["annual_min"], s["annual_max"]) == (60000, 75000)


def test_commission_flagged():
    s = salary.parse_salary_text("$45,000 base salary plus commission, OTE $90,000")
    assert s["commission"] is True
    assert s["annual_min"] == 45000


def test_no_salary():
    assert salary.parse_salary_text("Competitive pay and great benefits") is None
    assert salary.parse_salary_text(None) is None


def test_classify():
    lo, hi = 60000, 95000
    assert salary.classify(65000, 80000, "advertised", lo, hi) == "eligible"
    assert salary.classify(55000, 70000, "advertised", lo, hi) == "conditional_salary"
    assert salary.classify(40000, 50000, "advertised", lo, hi) == "below_range"
    assert salary.classify(120000, 140000, "advertised", lo, hi) == "above_range"
    assert salary.classify(None, None, "unknown", lo, hi) == "salary_unconfirmed"


def test_estimate_never_counts_as_confirmed():
    assert salary.classify(65000, 80000, "estimated", 60000, 95000) == "salary_unconfirmed"
