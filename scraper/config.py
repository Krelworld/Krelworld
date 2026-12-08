"""Search configuration for the job radar.

Everything here is public (the repo is public), so it holds only generic
search settings - no personal details. Edit freely: add a company board, tweak
a keyword weight, change the salary floor.
"""

ORIGIN = {"name": "Jamaica Plain, MA", "lat": 42.3098, "lon": -71.1151}
MAX_COMMUTE_MIN = 60          # door-to-door estimate, typical weekday
SALARY_FLOOR = 100_000        # USD / year
KEEP_BELOW_FLOOR_IF_MAX_AT_LEAST = 100_000   # keep ranges that reach the floor (UI filters strictly by default)
DESC_CHARS = 2200             # description excerpt stored per job (feeds cover letters)

# ---------------------------------------------------------------------------
# Employer boards (public ATS APIs). Dead or renamed boards are skipped and
# reported in jobs.json -> sources, so it is safe to add speculative entries.
# ---------------------------------------------------------------------------
GREENHOUSE = {
    # token: display name
    "sharkninjaoperatingllc": "SharkNinja", "hasbro": "Hasbro", "constantcontact": "Constant Contact",
    "toast": "Toast", "hubspotjobs": "HubSpot", "klaviyo": "Klaviyo", "cargurus": "CarGurus",
    "simplisafe": "SimpliSafe", "formlabs": "Formlabs", "everquote": "EverQuote", "motional": "Motional",
    "datadog": "Datadog", "recordedfuture": "Recorded Future", "seatgeek": "SeatGeek", "zocdoc": "Zocdoc",
    "oscar": "Oscar Health", "instacart": "Instacart", "stitchfix": "Stitch Fix", "ginkgobioworks": "Ginkgo Bioworks",
    "markforged": "Markforged", "agero": "Agero", "tulip": "Tulip", "oura": "Oura", "lightmatter": "Lightmatter",
    "pathai": "PathAI", "thriveMarket": "Thrive Market", "ritual": "Ritual", "olipop": "Olipop", "dataiku": "Dataiku",
    "mejuri": "Mejuri", "fourkites": "FourKites", "veracode": "Veracode", "butcherbox": "ButcherBox",
    "flexport": "Flexport", "salsify": "Salsify", "zwift": "Zwift", "via": "Via", "ruelala": "Rue La La",
    "hungryroot": "Hungryroot", "mixpanel": "Mixpanel", "acquia": "Acquia", "pendo": "Pendo",
    "liquiddeath": "Liquid Death", "misfitsmarket": "Misfits Market", "project44": "project44",
    "samsara": "Samsara", "affirm": "Affirm", "carvana": "Carvana", "scoutmotors": "Scout Motors",
    "lucidmotors": "Lucid Motors", "waymo": "Waymo", "airbnb": "Airbnb", "glossier": "Glossier",
    "everlane": "Everlane", "universalaudio": "Universal Audio", "chime": "Chime", "duolingo": "Duolingo",
    "squarespace": "Squarespace", "onrunning": "On", "bombas": "Bombas", "peloton": "Peloton",
    "sweetgreen": "Sweetgreen", "tripadvisor": "Tripadvisor", "betterment": "Betterment", "attentive": "Attentive",
    "robinhood": "Robinhood", "lyft": "Lyft", "figma": "Figma", "nuro": "Nuro", "yext": "Yext",
    "mobileye": "Mobileye", "wayfair": "Wayfair", "drift": "Drift", "rapid7": "Rapid7",
}
LEVER = {
    "alltrails": "AllTrails", "lovepop": "Lovepop", "whoop": "WHOOP",
}
ASHBY = {
    "whoop": "WHOOP", "ramp": "Ramp", "vanta": "Vanta", "plaid": "Plaid", "tonal": "Tonal", "headway": "Headway",
    "formenergy": "Form Energy", "hex": "Hex", "drata": "Drata", "replit": "Replit", "openai": "OpenAI",
    "notion": "Notion", "linear": "Linear", "strava": "Strava", "brooklinen": "Brooklinen", "alma": "Alma",
}
# Workday career sites: (tenant, datacenter, site, display name).
# Workday rate-limits, so these are queried one at a time.
WORKDAY = [
    ("newbalance", "wd1", "Careers", "New Balance"),
    ("oceanspray", "wd5", "OceanSprayJobs", "Ocean Spray"),
    ("deckers", "wd5", "Deckers", "Deckers (HOKA / UGG)"),
    ("bose", "wd1", "Bose_Careers", "Bose"),
    ("nike", "wd1", "nke", "Nike / Converse"),
    ("chewy", "wd5", "Chewy", "Chewy"),
    ("hyundai", "wd1", "HMA", "Hyundai Motor America"),
    ("bostonbeer", "wd1", "BostonBeerCareers", "Boston Beer Company"),
    ("fmr", "wd1", "FidelityCareers", "Fidelity"),
    ("statestreet", "wd1", "Global", "State Street"),
    ("tjx", "wd1", "TJX_EXTERNAL", "TJX"),
    ("bostonscientific", "wd1", "BSCCareers", "Boston Scientific"),
    ("libertymutual", "wd5", "LMI", "Liberty Mutual"),
    ("pg", "wd5", "1000", "Procter & Gamble / Gillette"),
    ("kdp", "wd5", "KDP", "Keurig Dr Pepper"),
    ("analogdevices", "wd1", "External", "Analog Devices"),
    ("ptc", "wd1", "PTC", "PTC"),
    ("modernatx", "wd1", "M_tx", "Moderna"),
    ("vrtx", "wd501", "vertex_careers", "Vertex"),
    ("thermofisher", "wd5", "ThermoFisherCareers", "Thermo Fisher"),
    ("manulife", "wd3", "MFCJH_Jobs", "John Hancock / Manulife"),
    ("staples", "wd1", "StaplesCareers", "Staples"),
    ("akamai", "wd1", "akamaicareers", "Akamai"),
    ("cvshealth", "wd1", "CVS_Health_Careers", "CVS Health"),
    ("massgeneralbrigham", "wd1", "MGBExternal", "Mass General Brigham"),
    ("hologic", "wd1", "Hologic_Careers", "Hologic"),
    ("wayfair", "wd1", "Wayfair", "Wayfair"),
    ("draftkings", "wd1", "DraftKings", "DraftKings"),
    ("salesforce", "wd12", "External_Career_Site", "Salesforce"),
    ("cisco", "wd5", "Cisco_Careers", "Cisco"),
    ("dell", "wd1", "External", "Dell"),
    ("mathworks", "wd1", "MathWorks", "MathWorks"),
    ("inspirebrands", "wd1", "Inspire_Brands", "Inspire Brands (Dunkin')"),
    ("ahold", "wd1", "AholdDelhaizeUSA", "Ahold Delhaize (Stop & Shop)"),
    ("puma", "wd3", "PUMA", "PUMA"),
    ("lululemon", "wd3", "lululemon", "lululemon"),
    ("vfc", "wd5", "vfc_careers", "VF Corp (The North Face, Timberland)"),
    ("wolverineworldwide", "wd1", "wolverineworldwide", "Wolverine (Saucony, Merrell)"),
    ("toyota", "wd5", "TMNA", "Toyota"),
    ("gm", "wd5", "Careers_GM", "General Motors"),
    ("volvocars", "wd3", "volvocars", "Volvo Cars"),
    ("harmanbecker", "wd3", "HARMAN", "HARMAN"),
    ("irobot", "wd5", "iRobot", "iRobot"),
    ("hubspot", "wd1", "HubSpot", "HubSpot"),
    ("estee", "wd5", "EsteeLauder", "Estée Lauder"),
    ("mondelez", "wd3", "Mondelez", "Mondelez"),
    ("generalmills", "wd5", "General_Mills_Careers", "General Mills"),
    ("haleon", "wd3", "Haleon", "Haleon"),
    ("biogen", "wd5", "external", "Biogen"),
    ("ge", "wd5", "GE_ExternalSite", "GE"),
    ("rtx", "wd5", "REC_RTX_Ext_Gateway", "RTX"),
    ("bcbsma", "wd1", "BCBSMA", "Blue Cross Blue Shield of MA"),
    ("mfs", "wd1", "MFS", "MFS Investment Management"),
    ("putnam", "wd1", "Putnam", "Putnam"),
    ("cengage", "wd5", "Cengage", "Cengage"),
    ("houghtonmifflin", "wd1", "HMH", "HMH"),
    ("carmax", "wd1", "External", "CarMax"),
    ("lindt", "wd3", "Lindt", "Lindt"),
    ("skechers", "wd5", "Skechers", "Skechers"),
    ("ralphlauren", "wd5", "RalphLauren", "Ralph Lauren"),
    ("loreal", "wd3", "LOreal", "L'Oréal"),
]
WORKDAY_QUERIES = ["marketing", "brand", "insights", "operations", "strategy", "planning"]
WORKDAY_MAX_PER_QUERY = 40
WORKDAY_PRIORITY = 8         # first N entries are visited every run
WORKDAY_BUDGET_SECS = 15 * 60   # whole Workday pass; the rest of the run takes ~1 minute

# Remote-job aggregators (no key needed) and keyword queries for them.
REMOTE_QUERIES = ["product marketing manager", "brand manager", "marketing manager", "consumer insights",
                  "business operations", "sales operations", "strategy and operations", "commercial planning",
                  "merchandising manager", "go-to-market"]

# Optional broad aggregator (covers Indeed-style listings). Free key at developer.adzuna.com;
# add ADZUNA_APP_ID / ADZUNA_APP_KEY as GitHub Actions secrets to enable.
ADZUNA_QUERIES = ["product marketing manager", "brand manager", "marketing manager", "consumer insights manager",
                  "business operations manager", "sales operations manager", "strategy operations manager",
                  "commercial planning manager", "merchandising manager", "marketing strategy", "market research manager",
                  "operations manager", "chief of staff", "pricing manager", "category manager", "product line manager",
                  "go to market manager", "partnerships manager", "demand planning manager"]

# ---------------------------------------------------------------------------
# Fit model, derived from the CV (marketing + operations tracks).
# Title rules: (regex, points, track). Highest-matching rule wins.
# ---------------------------------------------------------------------------
TITLE_RULES = [
    (r"product marketing", 48, "marketing"),
    (r"brand (manager|management|strategy|marketing|lead)|masterbrand", 46, "marketing"),
    (r"(consumer|shopper|market|customer|brand|commercial) insights?|insights (manager|lead|director)", 44, "marketing"),
    (r"business operations|bizops|biz ops|strategy (&|and) operations|strategic operations|strategy & ops", 48, "ops"),
    (r"commercial (planning|strategy|operations|excellence)|sales (operations|strategy|planning)|revenue operations", 45, "ops"),
    (r"product line|portfolio strategy|product strategy|product planning|category (manager|management|lead)|pricing (manager|strategy|lead)", 45, "ops"),
    (r"merchandis|assortment|(demand|supply|inventory|business|strategic) planning|planning manager|forecast", 42, "ops"),
    (r"go[- ]to[- ]market|\bgtm\b", 42, "marketing"),
    (r"(trade|shopper|channel|partner|retail|account|integrated|lifecycle|growth|customer|field|consumer) marketing|marketing (strategy|operations|planning|programs)", 41, "marketing"),
    (r"market (research|intelligence)|competitive intelligence", 40, "marketing"),
    (r"chief of staff", 42, "ops"),
    (r"strategy (manager|lead|analyst|&|and planning)|(manager|director|lead),? (\w+ )?strategy|corporate strategy|business strategy|strategic (initiatives|programs)", 42, "ops"),
    (r"marketing manager|manager,? (\w+ ){0,3}marketing|marketing lead|senior marketing|marketing director|director,? marketing", 40, "marketing"),
    (r"operations manager|manager,? (\w+ )?operations|operations lead|(director|head),? operations|general manager", 38, "ops"),
    (r"partnerships?|business development|alliances", 32, "ops"),
    (r"social media|content strategy|campaign manager|communications manager", 30, "marketing"),
    (r"product manager|product lead", 24, "digital"),
    (r"program manager|project manager|program lead", 28, "ops"),
    (r"account manager|key account", 22, "ops"),
    (r"(senior|sr\.?|lead) (business |strategy |commercial )?analyst", 24, "ops"),
    (r"marketing", 30, "marketing"),
]
# If any of these appear in a title it is not a fit, whatever else matches.
TITLE_EXCLUDE = (
    r"engineer|engineering|developer|software dev|scientist|data science|machine learning|\bml\b|"
    r"nurse|nursing|physician|clinical|clinic\b|pharmacist|pharmacy|medical (director|science)|"
    r"attorney|counsel|paralegal|legal|accountant|accounting|\btax\b|payroll|audit|"
    r"recruit|talent acquisition|\bintern\b|internship|co-op|apprentice|coordinator|assistant\b|receptionist|"
    r"technician|mechanic|driver|warehouse|fulfillment|distribution center|\bplant\b|shift|"
    r"store manager|retail sales|cashier|sales (representative|associate)|\brep\b|account executive|\bsdr\b|\bbdr\b|"
    r"customer support|support specialist|\bit (operations|manager)|network operations|security operations|soc\b|devops|"
    r"designer|copywriter|teacher|tutor|research associate|laboratory|\blab\b|manufacturing|"
    r"quality (assurance|control)|\bqa\b|construction|facilities|executive assistant|"
    r"investment|portfolio manager|trader|actuar|underwrit|claims|loan officer|mortgage|teller|wealth|financial advisor|"
    r"vice president|\bvp\b|\bsvp\b|\bevp\b|chief (?!of staff)|\bcmo\b|\bcoo\b|president|"
    r"restaurant|culinary|chef|hospitality associate|field service|installer|"
    r"finance|financial|fp&a|procurement|sourcing|purchasing|\bit\b|technical account|customer success|compensation|"
    r"design operations|representative|data analyst|people operations|hr operations|clinical operations|"
    r"part[- ]time|temporary|\btemp\b|seasonal|contract(or)?\b|freelance|"
    r"bilingual|german|french|spanish|japanese|mandarin|emea|apac|latam|\buk\b|europe|canada"
)
# Seniority tweaks (applied to the title).
SENIORITY = [
    (r"\b(director|head of)\b", -10, None),
    (r"associate director", 4, None),
    (r"senior manager|sr\.? manager", 2, None),
    (r"\bmanager\b", 4, None),
    (r"\blead\b", 1, None),
    (r"associate (brand |product marketing |marketing )?manager", -4, None),
    (r"\bspecialist\b", -6, None),
    (r"\banalyst\b", -5, None),
    (r"\b(staff|group|principal)\b", -6, None),
]
# Description keywords that echo the CV. (regex, points, label shown as a "why" chip)
CV_KEYWORDS = [
    (r"automotive|vehicle|\bev\b|electric vehicle|mobility|dealer|oem\b", 7, "Automotive"),
    (r"consumer (products|goods|brands?)|\bcpg\b|consumer-facing|\bdtc\b|direct-to-consumer", 5, "Consumer brands"),
    (r"footwear|apparel|outdoor|sporting goods|audio|consumer electronics|toys?\b|beverage|food", 3, "Consumer category"),
    (r"retail(er)?s?\b|wholesale|channel partners?", 3, "Retail / wholesale"),
    (r"competitive (analysis|landscape|intelligence|positioning)|competitors?", 4, "Competitive analysis"),
    (r"market research|consumer insights|customer insights|segmentation|voice of (the )?customer", 4, "Consumer insights"),
    (r"forecast", 4, "Forecasting"),
    (r"go-to-market|\bgtm\b|product launch|launches", 3, "Launches / GTM"),
    (r"positioning|messaging|value proposition", 3, "Positioning"),
    (r"cross-functional|cross functional", 2, "Cross-functional"),
    (r"executive|senior leadership|c-suite|leadership team", 2, "Exec communication"),
    (r"vendors?\b|agenc(y|ies)|suppliers?", 3, "Vendor management"),
    (r"pricing", 3, "Pricing"),
    (r"assortment|merchandis|sell-through|inventory|allocation", 3, "Assortment / inventory"),
    (r"process improvement|operational efficiency|streamlin|operational excellence", 3, "Process improvement"),
    (r"\bp&l\b|profitab", 2, "P&L"),
    (r"\bbrand\b", 2, "Brand"),
    (r"excel|powerpoint", 2, "Excel / PowerPoint"),
    (r"small business|\bsmb\b|small and medium", 3, "Small business"),
    (r"advertis|creative (review|development|agency)|campaigns?", 2, "Campaigns / creative"),
    (r"hiring|people management|direct reports|team leadership", 1, "People leadership"),
]
DESC_PENALTIES = [
    (r"mba (is )?required|requires? an mba", -6, "MBA required"),
    (r"(1[2-9]|[2-9]\d)\+? years", -6, "12+ yrs asked"),
    (r"\bsql\b|python|\br programming", -3, "SQL / Python"),
    (r"security clearance|clearance required", -20, "Clearance required"),
    (r"\bclinical\b|life sciences|pharmaceutical|biotech", -2, "Life sciences"),
]
MIN_SCORE = 38
