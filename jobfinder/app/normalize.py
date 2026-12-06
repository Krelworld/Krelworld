"""Text normalisation, canonical URLs, requisition IDs, fingerprints and similarity."""
from __future__ import annotations

import hashlib
import html
import re
import unicodedata
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from selectolax.lexbor import LexborHTMLParser as HTMLParser

_WS = re.compile(r"\s+")


def clean_text(s: str | None) -> str:
    if not s:
        return ""
    s = unicodedata.normalize("NFKC", html.unescape(str(s)))
    return _WS.sub(" ", s).strip()


def html_to_text(markup: str | None) -> str:
    """Convert untrusted HTML to plain text, keeping paragraph/list structure."""
    if not markup:
        return ""
    if "<" not in markup:
        return clean_multiline(markup)
    tree = HTMLParser(markup)
    for tag in ("script", "style", "noscript", "iframe", "svg", "button", "input", "select", "textarea", "option"):
        for node in tree.css(tag):
            node.decompose()
    for node in tree.css("br"):
        node.replace_with("\n")
    for node in tree.css("li"):
        node.insert_before("\n• ")
    for tag in ("p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "tr", "section"):
        for node in tree.css(tag):
            node.insert_after("\n")
    root = tree.body or tree.root
    text = root.text(separator="") if root else ""
    return clean_multiline(text)


def clean_multiline(s: str) -> str:
    s = unicodedata.normalize("NFKC", html.unescape(s)).replace("\r", "")
    lines = [_WS.sub(" ", ln).strip() for ln in s.split("\n")]
    out, blank = [], 0
    for ln in lines:
        if not ln:
            blank += 1
            if blank <= 1:
                out.append("")
        else:
            blank = 0
            out.append(ln)
    return "\n".join(out).strip()


def ascii_fold(s: str) -> str:
    return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()


_EMP_STOP = {
    "the", "inc", "incorporated", "llc", "co", "corp", "corporation", "of", "and", "at", "a",
    "ltd", "company", "foundation", "&",
}
_EMP_EXPAND = {
    "univ": "university", "u": "university", "dept": "department", "ri": "rhode island",
    "ma": "massachusetts", "comm": "community", "coll": "college", "st": "saint",
}


def employer_norm(name: str | None) -> str:
    if not name:
        return ""
    s = ascii_fold(clean_text(name)).lower()
    s = s.replace("&", " and ")
    s = re.sub(r"[^a-z0-9 ]+", " ", s)
    toks = [_EMP_EXPAND.get(t, t) for t in s.split()]
    toks = [t for t in toks if t not in _EMP_STOP]
    return " ".join(toks)


_TITLE_NOISE = re.compile(
    r"\b(full[- ]?time|part[- ]?time|temporary|temp|contract|remote|hybrid|on[- ]?site|req(uisition)?\s*#?\s*\w*\d\w*|"
    r"job\s*id\s*:?\s*\w+|\(\s*\)|apply now|urgent(ly)? hiring)\b",
    re.I,
)
_TITLE_ABBR = {
    "coord": "coordinator", "coor": "coordinator", "asst": "assistant", "assoc": "associate", "admin": "administrative",
    "admn": "administrative", "mgr": "manager", "dir": "director", "spec": "specialist", "rep": "representative",
    "sr": "senior", "jr": "junior", "ii": "2", "iii": "3", "iv": "4", "i": "1", "fa": "financial aid",
}


def title_norm(title: str | None) -> str:
    if not title:
        return ""
    s = ascii_fold(clean_text(title)).lower()
    s = _TITLE_NOISE.sub(" ", s)
    s = s.replace("&", " and ").replace("/", " ")
    s = re.sub(r"[^a-z0-9 ]+", " ", s)
    toks = [_TITLE_ABBR.get(t, t) for t in s.split()]
    return " ".join(t for t in toks if t not in {"the", "a", "an", "of", "for", "and"})


_TRACKING_PARAMS = re.compile(r"^(utm_|gclid|fbclid|mc_|ref$|refid|source$|src$|trk|tracking|from$|ss$|codes$|jobboard|iis$|iisn$)", re.I)


def canonical_url(url: str | None) -> str:
    if not url:
        return ""
    try:
        parts = urlsplit(url.strip())
    except ValueError:
        return url.strip()
    if parts.scheme not in ("http", "https"):
        return ""
    host = parts.netloc.lower().removeprefix("www.")
    path = re.sub(r"/+$", "", parts.path) or "/"
    path = re.sub(r"/(print_preview|apply|login)$", "", path)
    query = [(k, v) for k, v in parse_qsl(parts.query, keep_blank_values=False) if not _TRACKING_PARAMS.match(k)]
    query.sort()
    return urlunsplit(("https", host, path, urlencode(query), ""))


_REQ_PATTERNS = [
    re.compile(r"\b(JR\d{5,7})\b"),                           # Workday (State of RI etc.)
    re.compile(r"\b(R-?\d{5,7})\b"),                          # Workday variants
    re.compile(r"\b(REQ[-_ ]?\d{4,8})\b", re.I),
    re.compile(r"(?:requisition|req\.?|job)\s*(?:id|number|no\.?|#)\s*[:#]?\s*([A-Z]{0,4}[-_]?\d{3,8})", re.I),
    re.compile(r"(?:posting|position)\s*(?:number|no\.?|#)\s*[:#]?\s*([A-Z]{0,4}[-_]?\d{3,8})", re.I),
]


def extract_requisition(*texts: str | None) -> str | None:
    for t in texts:
        if not t:
            continue
        for pat in _REQ_PATTERNS:
            m = pat.search(t)
            if m:
                return m.group(1).upper().replace(" ", "").replace("_", "-")
    return None


def fingerprint(employer: str, title: str, city: str | None = None) -> str:
    base = f"{employer_norm(employer)}|{title_norm(title)}|{(city or '').lower().strip()}"
    return hashlib.sha1(base.encode()).hexdigest()[:20]


def text_hash(s: str | None) -> str:
    return hashlib.sha256(clean_text(s).lower().encode()).hexdigest()[:24]


def shingles(text: str | None, k: int = 5, limit: int = 4000) -> set[int]:
    words = re.findall(r"[a-z0-9]+", ascii_fold(text or "").lower())[:limit]
    if len(words) < k:
        return {hash(" ".join(words))} if words else set()
    return {int(hashlib.md5(" ".join(words[i:i + k]).encode()).hexdigest()[:12], 16) for i in range(len(words) - k + 1)}


def jaccard(a: set, b: set) -> float:
    if not a or not b:
        return 0.0
    return len(a & b) / len(a | b)


def token_set_similarity(a: str, b: str) -> float:
    ta, tb = set(a.split()), set(b.split())
    if not ta or not tb:
        return 0.0
    return len(ta & tb) / max(len(ta), len(tb))


def employer_matches(a_norm: str, b_norm: str, aliases: list[str] | None = None) -> bool:
    """Same organisation? Exact or alias match, or one name is the other plus only generic words
    ("state rhode island department administration" ~ "rhode island department administration").
    Deliberately does NOT treat "rhode island" ~ "rhode island college" as the same employer."""
    if not a_norm or not b_norm:
        return False
    cands = {b_norm, *(employer_norm(x) for x in (aliases or []))}
    for c in cands:
        if not c:
            continue
        if a_norm == c:
            return True
        ta, tc = set(a_norm.split()), set(c.split())
        small, big = (ta, tc) if len(ta) <= len(tc) else (tc, ta)
        if len(small) >= 3 and small <= big and (big - small) <= {"state", "commonwealth", "city", "town", "department",
                                                                   "office", "division", "government", "inc"}:
            return True
    return False
