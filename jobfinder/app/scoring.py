"""Deterministic screening and scoring.

This runs on every listing (free, instant). It
  1. screens out titles that are clearly irrelevant (clinical, faculty, trades, IT, ...) so we never spend
     requests or AI tokens on them;
  2. classifies the role family and sector;
  3. detects sales orientation, seniority, and genuine qualification barriers (required licences, advanced
     degrees, certifications) versus preferred qualifications and experience that is transferable;
  4. produces sub-scores for the five weighted categories and specific, evidence-based explanations.

The AI evaluation (ai_eval.py) refines categories 1-3 for listings that pass this stage; salary and geography
are always computed here, deterministically.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field

from .normalize import ascii_fold

# ----------------------------------------------------------------------------- role families
# (family key, label, title regex, experience fit, trajectory fit)
ROLE_FAMILIES: list[tuple[str, str, str, int, int]] = [
    ("financial_aid", "Financial aid",
     r"financial aid|student financial (services|assistance|aid)|financial assistance (counselor|coordinator|officer)|scholarship|"
     r"\bfafsa\b|title iv|student loan|student aid|one[- ]?stop|enrollment services (counselor|specialist|coordinator)", 95, 95),
    ("student_services", "Student services & success",
     r"student (services|success|support|engagement|affairs|life|retention|experience)|retention|\btrio\b|upward bound|"
     r"college access|success coach|academic (advisor|adviser|advising|coach)|advisor|adviser|advising|educational opportunity|"
     r"first[- ]year|transfer (counselor|coordinator)|veterans? services|disability services|accessibility services|"
     r"student accounts|bursar|student records|one card", 82, 95),
    ("admissions", "Admissions & enrollment",
     r"admission|enrollment|enrolment|recruitment (coordinator|specialist|counselor)|enrollment management|outreach counselor|"
     r"college counselor|transfer admission", 78, 90),
    ("registrar", "Registrar & academic operations",
     r"registrar|academic (operations|scheduling|records|services|affairs)|scheduling (coordinator|specialist)|degree audit|"
     r"curriculum (coordinator|specialist)|class scheduling|catalog", 72, 88),
    ("edu_program", "Education programs",
     r"program (coordinator|manager|administrator|specialist|assistant|associate|director)|continuing education|"
     r"workforce development|career (services|development|coach|advisor|counselor)|employer (partnerships|relations)|"
     r"internship|experiential learning|pre-college|summer (program|session)|community education|adult education|"
     r"professional development|training (coordinator|specialist|program)", 72, 85),
    ("public_program", "Public programs & eligibility",
     r"program representative|eligibility|benefits? (coordinator|specialist|representative|counselor)|case management|"
     r"case manager|caseworker|constituent services|community (outreach|engagement|liaison|relations|partnerships)|outreach|"
     r"grants?\b|grant (administrator|coordinator|manager)|resident services|housing (specialist|coordinator)|"
     r"occupancy|leasing specialist|navigator|intake (coordinator|specialist)|public services|customer service (specialist|representative)", 72, 82),
    ("admin_ops", "Administration & operations",
     r"administrative (coordinator|officer|manager|specialist|services|assistant)|business (management|manager|officer|"
     r"administrator|operations)|office manager|operations (coordinator|manager|specialist|assistant)|executive assistant|"
     r"department (coordinator|manager|administrator)|project coordinator|administrative|operations|coordinator", 68, 72),
    ("compliance", "Compliance & documentation",
     r"compliance|regulatory|quality assurance|audit (specialist|coordinator)|records management|documentation specialist", 66, 70),
    ("health_admin", "Healthcare administration",
     r"patient (services|access|financial|account|experience|navigator|relations|registration)|financial counselor|"
     r"enrollment specialist|benefits navigator|medicaid|insurance (verification|specialist)|practice manager|"
     r"revenue cycle|billing (specialist|coordinator)|front desk (manager|supervisor)", 74, 70),
    ("partnerships", "Partnerships, development & membership",
     r"partnership|development (coordinator|associate|officer|manager)|donor|advancement|fundraising|membership|"
     r"alumni (relations|engagement)|annual (fund|giving)|corporate relations|volunteer (coordinator|manager)|events? (coordinator|manager)", 70, 72),
]
_FAMILY_RX = [(k, lbl, re.compile(rx, re.I), e, t) for k, lbl, rx, e, t in ROLE_FAMILIES]
FAMILY_LABELS = {k: lbl for k, lbl, *_ in ROLE_FAMILIES}

# Titles that are almost never suitable (clinical, faculty, trades, technical, etc.).
SCREEN_OUT = re.compile(
    r"\b(nurse|nursing|\brn\b|\blpn\b|\bcna\b|physician|surgeon|surgical|anesthe|psychiatr|psycholog|therapist|therapy|clinician|"
    r"clinical (?!(research )?(coordinator|program))|lmhc|licsw|social worker|mental health (counselor|clinician)|substance use counselor|"
    r"pharmac|dental|dentist|hygienist|radiolog|sonograph|mri|ct tech|x-ray|phlebotom|medical assistant|cardio|respiratory|"
    r"paramedic|\bemt\b|midwife|veterinar|dietitian|nutritionist|optometr|audiolog|laborator(y|ies)\b|\blab\b|histotech|"
    r"professor|faculty|lecturer|instructor|adjunct|postdoc|post-doc|research (assistant|associate|scientist|technician|fellow)|"
    r"scientist|teacher|teaching|tutor|paraprofessional|para[- ]?educator|substitute|librarian(?! assistant)|"
    r"speech|language patholog|\bslpa?\b|bcba|behavior(al)? (analyst|technician|tech\b|interventionist|support (assistant|specialist))|"
    r"registered behavior|\brbt\b|\baba\b|instructional (assistant|aide|support)|classroom (aide|assistant)|one[- ]to[- ]one aide|"
    r"education support professional|extracurricular|club advis|stipend|varsity|\bjv\b|interpreter|transcriber|"
    r"mammograph|technologist|\btech\b(?! (support|coordinator))|(observation|patient|personal care|home health|nurse|nursing|resident|direct care|health|care|dietary|rehab) aide|direct support professional|caregiver|medical scribe|"
    r"environmental services|\bevs\b|dietary|patient (transporter|transport|care tech)|transporter|sterile processing|mental health (worker|tech)|"
    r"custodian|custodial|janitor|housekeep|maintenance|mechanic|electrician|plumber|hvac|carpenter|painter|groundskeep|"
    r"laborer|mover\b|warehouse|driver|courier|chauffeur|delivery (driver|associate|person)|cook\b|chef|dishwasher|food service|"
    r"dining|barista|server\b|"
    r"bartender|cashier|retail (associate|sales)|lifeguard|athletic trainer|head coach|assistant coach|strength and conditioning|"
    r"police|security officer|public safety officer|correctional|corrections officer|firefighter|dispatcher|sheriff|"
    r"engineer|developer|programmer|software|devops|data scientist|data engineer|network (admin|engineer|technician|analyst)|systems administrator|"
    r"help ?desk|desktop support|cyber|information security|\bit\b|machine learning|web developer|database administrator|"
    r"accountant|\bcpa\b|auditor(?! specialist)|actuar|attorney|lawyer|counsel\b|paralegal|architect|surveyor|"
    r"intern\b|internship\b(?! (coordinator|program))|student worker|work[- ]study|graduate assistant|resident assistant|"
    r"per diem|seasonal|temporary|camp counselor|bus monitor|crossing guard|lunch aide|cafeteria|"
    r"chief|vice president|\bvp\b|provost|president\b|dean\b|superintendent|principal\b(?! (policy|planner|program|management|administrative|research technician))|"
    r"sales (representative|associate|consultant|executive|manager)|account executive|inside sales|territory manager|"
    r"business development (representative|manager|executive)|insurance agent|loan officer|mortgage|realtor|recruiter(?! coordinator))",
    re.I,
)
# Screen-out exceptions: titles that match SCREEN_OUT but are relevant.
SCREEN_KEEP = re.compile(
    r"(financial aid|admission|enrollment|registrar|student (services|success|support|financial)|program (coordinator|manager|"
    r"administrator|representative)|business management officer|administrative officer|academic (advisor|operations)|"
    r"trio|college access|career services|workforce|scholarship|eligibility|benefits|grants|compliance|records)",
    re.I,
)

SALES_TITLE = re.compile(r"\b(sales|account executive|account manager|business development|territory|inside sales|"
                         r"telemarket|lead generation|closer|retail)\b", re.I)
SALES_DESC = re.compile(r"\b(commission|quota|\bote\b|on[- ]target earnings|cold[- ]call|prospecting|sales targets|"
                        r"close (deals|sales)|pipeline of (prospects|leads)|uncapped|revenue targets|book of business|b2b sales)\b", re.I)

SENIOR_TITLE = re.compile(r"\b(director|dean|vice president|\bvp\b|chief|head of|provost|superintendent|executive director|"
                          r"principal\b)\b", re.I)
JUNIOR_DIRECTOR = re.compile(r"\b(assistant|associate) director\b", re.I)
ENTRY_TITLE = re.compile(r"\b(assistant|clerk|receptionist|aide|associate i\b|technician i\b|trainee|entry[- ]level)\b", re.I)

SECTOR_HINTS = [
    ("higher_ed", r"\b(university|college|institute of technology|community college|school of design|academy of|seminary)\b"),
    ("k12", r"\b(school district|public schools|school department|charter school|day school|country day|academy|\bschool\b|"
            r"elementary|middle school|high school|prep)\b"),
    ("government", r"\b(state of|commonwealth of|city of|town of|county|department of|housing authority|authority|commission|"
                   r"municipal|federal|u\.?s\.? (department|army|navy)|judiciary|court|general assembly|treasury|secretary of state)\b"),
    ("healthcare", r"\b(health|hospital|medical|clinic|care new england|lifespan|charter ?care|physicians|healthcare|behavioral)\b"),
    ("nonprofit", r"\b(foundation|united way|ymca|boys (and|&) girls|goodwill|community action|nonprofit|non-profit|"
                  r"institute|alliance|association|coalition|society|league|council|center for|year up)\b"),
]

# ----------------------------------------------------------------------------- evidence matching
# (label used in explanations, regex in listing text, how strongly the candidate has it 0-1, evidence phrase)
EVIDENCE = [
    ("federal financial aid processing", r"financial aid (office|administrat|counsel|officer|coordinator|specialist|process|packag|"
     r"award|regulation|operations|eligibility)|title iv|federal (student )?aid (program|process|regulation)|student financial (aid|services)|"
     r"administer(ing)? (federal )?(student )?aid", 1.0,
     "the profile shows relevant experience"),
    ("FAFSA and financial aid guidance", r"\bfafsa\b|free application for federal student aid|financial aid (guidance|resources|"
     r"information|literacy|workshops?|nights?)|college affordability", 0.8, "the profile shows relevant experience"),
    ("ISIR / SAI review", r"\bisir|student aid index|\bsai\b|expected family contribution|\befc\b|verification", 1.0,
     "the profile shows relevant experience"),
    ("Pell / Direct Loan eligibility", r"\bpell\b|direct loan|stafford|federal loan|loan counseling|entrance counseling|exit counseling|"
     r"master promissory|\bmpn\b", 1.0, "the profile shows relevant experience"),
    ("NSLDS / COD systems", r"\bnslds\b|\bcod\b|common origination|national student loan data", 1.0, "the profile shows relevant experience"),
    ("award letters & packaging", r"award letter|packag|cost of attendance|satisfactory academic progress|\bsap\b|r2t4|return of title iv", 0.7,
     "the profile shows relevant experience"),
    ("regulatory compliance", r"compliance|regulat|federal (regulations|requirements)|policy and procedure|audit", 0.8,
     "the profile shows relevant experience"),
    ("confidential records", r"confidential|sensitive (information|data)|ferpa|hipaa|privacy|records management|student records|"
     r"recordkeeping|record keeping|data entry|accurate records", 0.9, "the profile shows relevant experience"),
    ("student advising & support", r"advis|counsel(ing|or) students|student support|student success|one-on-one|meet with students|"
     r"retention|barriers", 0.85, "the profile shows relevant experience"),
    ("admissions & enrollment coordination", r"admission|enrollment|enrolment|onboarding|prospective students|applicants|intake",
     0.85, "the profile shows relevant experience"),
    ("eligibility assessment", r"eligibility|determin(e|ing) (eligibility|benefits)|income verification|documentation review|"
     r"verify (income|documents)|benefit", 0.85, "the profile shows relevant experience"),
    ("case management", r"case ?load|case management|case manager|follow[- ]up with|track(ing)? cases", 0.6,
     "the profile shows relevant experience"),
    ("relationship building & partnerships", r"relationship|partner(ship)?s?|stakeholder|employer engagement|community engagement|"
     r"outreach|liaison|networking", 0.9, "the profile shows relevant experience"),
    ("community & event coordination", r"event|community|workshop|information session|open house|fair|orientation", 0.75,
     "the profile shows relevant experience"),
    ("customer / public service", r"customer service|public[- ]facing|front[- ]line|constituent|walk-in|inquir(y|ies)|"
     r"phone and email|high volume", 0.9, "the profile shows relevant experience"),
    ("written & verbal communication", r"written (and|&) (oral|verbal) communication|communication skills|correspondence|"
     r"proofread|writing", 0.9, "the profile shows relevant experience"),
    ("Microsoft Office", r"microsoft office|ms office|excel|word|outlook|powerpoint|office 365|microsoft 365", 0.8,
     "the profile shows relevant experience"),
    ("financial documentation", r"financial (documents|documentation|records)|invoices|budget|billing|accounts|reconcil|"
     r"purchase order|payment", 0.55, "the profile shows relevant experience"),
    ("account & territory management", r"account management|territory|portfolio|client base|book of business", 0.8,
     "the profile shows relevant experience"),
    ("diverse populations", r"divers(e|ity)|underrepresented|first[- ]generation|low[- ]income|multicultural|equity|"
     r"underserved|english language learners|immigrant", 0.7, "the profile shows relevant experience"),
]
def _evidence_phrase(label: str, default: str) -> str:
    """Candidate-specific wording comes from the private profile ("evidence": {label: phrase}); code holds generic text."""
    from . import profile
    return (profile.load().get("evidence") or {}).get(label) or default


_EVID_RX = [(lbl, re.compile(rx, re.I), w, ev) for lbl, rx, w, ev in EVIDENCE]

# Genuine barriers when *required*. (label, regex)
BARRIERS = [
    ("master's degree", r"master'?s degree|master of|\bm\.?s\.?w\b|\bm\.?ed\b|\bmba\b|\bm\.a\.|graduate degree|advanced degree"),
    ("doctorate", r"doctorate|ph\.?d|ed\.?d|\bj\.?d\b|juris doctor"),
    ("professional licence", r"licen[cs]ed|licen[cs]e (is )?required|\blicsw\b|\blmhc\b|\blcsw\b|\brn\b license|bar admission"),
    ("teaching/educator certification", r"teach(ing|er) certific|educator certific|ride certification|dese licen|certified teacher"),
    ("clinical qualification", r"clinical (experience|license|degree)|registered nurse|board certified"),
    ("CPA / accounting credential", r"\bcpa\b|certified public accountant|accounting degree|degree in accounting"),
    ("second language", r"(bilingual|fluen(t|cy) in|proficien(t|cy) in) (spanish|portuguese|cape verdean|creole|french|haitian|khmer|chinese)|"
                        r"(spanish|portuguese)[- ]speaking (required|is required)"),
    ("commercial driver's licence", r"\bcdl\b|commercial driver"),
    ("security clearance", r"security clearance|secret clearance"),
]
_BAR_RX = [(lbl, re.compile(rx, re.I)) for lbl, rx in BARRIERS]
REQUIRED_CTX = re.compile(r"\b(required|must|minimum|mandatory|essential|requires|need to have|at least)\b", re.I)
PREFERRED_CTX = re.compile(r"\b(preferred|desired|desirable|a plus|plus\b|ideal|nice to have|bonus|or equivalent|"
                           r"or (an )?equivalent combination|in lieu)\b", re.I)
YEARS_RE = re.compile(r"(\d{1,2})\s*(?:\+|or more|plus)?\s*(?:-\s*\d{1,2}\s*)?years?(?:'|’)?\s+(?:of\s+)?([^.;\n]{0,90})", re.I)


@dataclass
class Assessment:
    relevance: str = "candidate"           # candidate | screened_out
    screen_reason: str | None = None
    family: str | None = None
    family_label: str | None = None
    sector: str | None = None
    sales_like: float = 0.0                # 0..1
    seniority: str = "fit"                 # fit | senior | entry
    exp_score: float = 0
    traj_score: float = 0
    qual_score: float = 0
    reasons: list[str] = field(default_factory=list)
    gaps: list[str] = field(default_factory=list)
    qualifications: dict = field(default_factory=dict)
    flags: list[str] = field(default_factory=list)
    evidence: list[str] = field(default_factory=list)


# Never suitable, even when the title also contains a "keep" phrase (e.g. "Graduate Assistant – Student Success").
SCREEN_HARD = re.compile(
    r"\b(graduate assistant|graduate assistantship|student worker|work[- ]study|internship|intern\b|fellowship|"
    r"post[- ]?doc|teacher|faculty|professor|per diem|substitute)", re.I)


def screen_title(title: str) -> tuple[bool, str | None]:
    t = ascii_fold(title or "")
    m = SCREEN_HARD.search(t)
    if m and not re.search(r"(internship|intern|fellowship) (coordinator|program|manager|director|specialist)", t, re.I):
        return False, f"title: {m.group(0).strip()}"
    if SCREEN_KEEP.search(t):
        return True, None
    m = SCREEN_OUT.search(t)
    if m:
        return False, f"title: {m.group(0).strip()}"
    return True, None


def classify_family(title: str, description: str = "") -> tuple[str | None, int, int]:
    t = ascii_fold(title or "")
    for key, _lbl, rx, e, tr in _FAMILY_RX:
        if rx.search(t):
            return key, e, tr
    # fall back to description keywords (weaker)
    d = ascii_fold(description or "")[:4000]
    for key, _lbl, rx, e, tr in _FAMILY_RX[:4]:
        if len(rx.findall(d)) >= 3:
            return key, e - 15, tr - 10
    return None, 40, 45


def classify_sector(employer: str, hint: str | None = None, description: str = "") -> str:
    if hint in ("higher_ed", "k12", "government", "nonprofit", "healthcare", "workforce", "edu_nonprofit"):
        return {"workforce": "nonprofit", "edu_nonprofit": "nonprofit"}.get(hint, hint)
    e = ascii_fold(employer or "")
    for sector, rx in SECTOR_HINTS:
        if re.search(rx, e, re.I):
            return sector
    return "other"


SECTOR_TRAJ = {"higher_ed": 1.0, "k12": 0.92, "government": 0.92, "nonprofit": 0.86, "healthcare": 0.80, "other": 0.55}
SECTOR_LABEL = {"higher_ed": "Higher education", "k12": "K-12 / independent schools", "government": "Government & public sector",
                "nonprofit": "Nonprofit", "healthcare": "Healthcare administration", "other": "Other / commercial"}


def _sentences(text: str) -> list[str]:
    return [s.strip() for s in re.split(r"(?<=[.!?;])\s+|\n+", text) if s.strip()]


def analyse_qualifications(text: str) -> dict:
    """Split barriers into required vs preferred, find years-of-experience asks."""
    out = {"required_barriers": [], "preferred_barriers": [], "years": [], "degree": None}
    if not text:
        return out
    for sent in _sentences(ascii_fold(text)):
        for lbl, rx in _BAR_RX:
            if rx.search(sent):
                pref = bool(PREFERRED_CTX.search(sent))
                req = bool(REQUIRED_CTX.search(sent))
                bucket = "preferred_barriers" if pref or not req else "required_barriers"
                if lbl not in out[bucket]:
                    out[bucket].append(lbl)
        for m in YEARS_RE.finditer(sent):
            n = int(m.group(1))
            if 1 <= n <= 20:
                ctx = m.group(2).strip()
                out["years"].append({"years": n, "context": ctx[:90], "preferred": bool(PREFERRED_CTX.search(sent))})
        if re.search(r"bachelor'?s|baccalaureate|four[- ]year degree|\bb\.?a\.?\b|\bb\.?s\.?\b", sent, re.I) and not out["degree"]:
            out["degree"] = "bachelor's"
    # A barrier listed as both required and preferred in different sentences counts as required.
    out["preferred_barriers"] = [b for b in out["preferred_barriers"] if b not in out["required_barriers"]]
    return out


def years_gap(years_asks: list[dict], edu_years: float, total_years: float) -> tuple[float, list[str]]:
    """Return (penalty 0..40, notes). Experience outside education counts for general/administrative/relationship asks."""
    penalty, notes = 0.0, []
    for y in years_asks[:6]:
        ctx = y["context"].lower()
        specialised = re.search(r"financial aid|higher education|student (affairs|services)|admission|registrar|college|university|"
                                r"title iv|academic|education", ctx)
        supervisory = re.search(r"supervis|manag(ing|ement of) (staff|people|employees|a team)|leadership", ctx)
        have = edu_years if specialised else total_years
        if supervisory:
            have = 0  # no formal supervisory title in CV
        if have >= y["years"]:
            continue
        gap = y["years"] - have
        w = 0.5 if y["preferred"] else 1.0
        if supervisory:
            penalty += (6 if y["preferred"] else 12) * w
            notes.append(f"Asks for {y['years']} years of supervisory experience ({'preferred' if y['preferred'] else 'required'}); "
                         "no formal supervisory title on the CV.")
        else:
            penalty += min(20, gap * 5) * w
            notes.append(f"Asks for {y['years']}+ years {('of ' + y['context'][:60]) if y['context'] else ''} "
                         f"({'preferred' if y['preferred'] else 'required'}); the candidate has about {have:g} in that area.")
    return min(40, penalty), notes


def assess(title: str, employer: str, description: str, sector_hint: str | None,
           edu_years: float, total_years: float) -> Assessment:
    a = Assessment()
    ok, why = screen_title(title)
    if not ok:
        a.relevance, a.screen_reason = "screened_out", why
        return a
    text = f"{title}\n{description or ''}"
    fam, exp_base, traj_base = classify_family(title, description)
    a.family, a.family_label = fam, FAMILY_LABELS.get(fam or "", "Other")
    a.sector = classify_sector(employer, sector_hint, description)

    # ---- sales orientation
    s = 0.0
    if SALES_TITLE.search(title):
        s += 0.6
    hits = len(SALES_DESC.findall(description or ""))
    s += min(0.5, hits * 0.15)
    if a.sector in ("higher_ed", "k12", "government", "nonprofit") and fam in ("admissions", "partnerships", "edu_program"):
        s *= 0.5  # relationship work inside a target sector is the constructive use of the candidate's background
    a.sales_like = round(min(1.0, s), 2)
    if a.sales_like >= 0.5:
        a.flags.append("sales_oriented")

    # ---- seniority
    if SENIOR_TITLE.search(title) and not JUNIOR_DIRECTOR.search(title):
        a.seniority = "senior"
        a.flags.append("too_senior")
    elif ENTRY_TITLE.search(title) and not re.search(r"assistant (director|registrar|manager)", title, re.I):
        a.seniority = "entry"
        a.flags.append("entry_level")

    # ---- experience evidence
    t = ascii_fold(text)
    matched = []
    for lbl, rx, w, ev in _EVID_RX:
        n = len(rx.findall(t))
        if n:
            matched.append((lbl, w * min(1.0, 0.6 + 0.2 * n), ev))
    matched.sort(key=lambda x: -x[1])
    ev_strength = sum(w for _, w, _ in matched[:8])
    a.exp_score = round(min(100, exp_base * 0.55 + ev_strength * 7))
    a.evidence = [lbl for lbl, _, _ in matched[:8]]

    # ---- trajectory
    traj = traj_base * SECTOR_TRAJ.get(a.sector, 0.55)
    traj -= a.sales_like * 45
    if a.seniority == "entry":
        traj -= 10
    a.traj_score = round(max(0, min(100, traj)))

    # ---- qualifications
    q = analyse_qualifications(description or "")
    a.qualifications = q
    qs = 88.0
    for b in q["required_barriers"]:
        qs = min(qs, 25)
        a.gaps.append(f"Requires {b} – a genuine barrier (not on the CV).")
        a.flags.append("barrier:" + b)
    for b in q["preferred_barriers"]:
        qs -= 6
        a.gaps.append(f"Prefers {b} (not on the CV) – preferred, not required.")
    pen, notes = years_gap(q["years"], edu_years, total_years)
    qs -= pen
    a.gaps.extend(notes)
    if a.seniority == "senior":
        qs -= 30
        a.gaps.append("Title suggests a senior leadership level above the candidate's current experience.")
    a.qual_score = round(max(0, min(100, qs)))

    # ---- reasons
    top = matched[:4]
    for lbl, w, ev in top:
        if w >= 0.6:
            a.reasons.append(f"Role involves {lbl} – {_evidence_phrase(lbl, ev)}.")
    if a.sector in ("higher_ed", "k12"):
        a.reasons.append(f"{SECTOR_LABEL[a.sector]} role, in the top-priority sector.")
    elif a.sector == "government":
        a.reasons.append("Public-sector role where regulatory, documentation and eligibility experience transfers directly.")
    if a.sales_like >= 0.5:
        a.gaps.append("Appears sales-oriented (commission/quota language or sales title) – contrary to the stated career goals.")
    return a


def geo_score(distance: float | None, remote: bool, preferred: float, maximum: float) -> float:
    if remote:
        return 70
    if distance is None:
        return 50
    if distance <= 10:
        return 100
    if distance <= 18:
        return 92
    if distance <= preferred:
        return 82
    if distance <= maximum:
        return 62
    return 0


def combine(sub: dict, weights: dict) -> float:
    total_w = sum(weights.values()) or 100
    s = sum(sub[k] * weights[k] for k in weights) / total_w
    return round(s, 1)


def classify_score(score: float) -> str:
    if score >= 90:
        return "Exceptional match"
    if score >= 80:
        return "Strong match"
    if score >= 70:
        return "Good, realistic opportunity"
    if score >= 60:
        return "Worth considering"
    if score >= 50:
        return "Stretch opportunity"
    return "Low match"
