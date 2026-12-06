"""Common types and a polite HTTP client for source adapters."""
from __future__ import annotations

import re
import threading
import time
from dataclasses import dataclass, field
from typing import Any, Callable
from urllib.parse import urlsplit
from urllib.robotparser import RobotFileParser

import httpx

from .. import config


@dataclass
class RawJob:
    source_key: str
    external_id: str
    title: str
    url: str
    employer: str = ""
    location: str = ""
    apply_url: str | None = None
    description: str = ""            # plain text (adapters convert HTML with normalize.html_to_text)
    date_posted: str | None = None   # ISO date
    deadline: str | None = None      # ISO date
    salary_text: str | None = None
    salary_min: float | None = None
    salary_max: float | None = None
    salary_period: str | None = None  # hour | year | month | week | biweekly
    salary_is_estimate: bool = False
    salary_source_label: str | None = None
    employment_type: str | None = None
    remote: bool | None = None
    hybrid: bool | None = None
    requisition_id: str | None = None
    sector_hint: str | None = None
    employer_id: int | None = None
    default_city: str | None = None   # employer's home city when the listing gives a building/campus name only
    needs_detail: bool = False
    detail_ref: Any = None
    extra: dict = field(default_factory=dict)


class SourceError(Exception):
    pass


class Http:
    """httpx wrapper: identifies itself, rate-limits per host, retries transient errors, honours robots.txt
    for plain-HTML crawling (JSON/feeds used by career pages are fetched as the page itself would)."""

    def __init__(self, min_interval: float = 1.0, timeout: float = 25.0):
        self.client = httpx.Client(
            timeout=timeout, follow_redirects=True,
            headers={"User-Agent": config.USER_AGENT, "Accept-Language": "en-US,en;q=0.8"},
        )
        self.min_interval = min_interval
        self._last: dict[str, float] = {}
        self._lock = threading.Lock()
        self._robots: dict[str, RobotFileParser | None] = {}
        self.requests = 0

    def _wait(self, host: str) -> None:
        with self._lock:
            last = self._last.get(host, 0)
            delay = self.min_interval - (time.monotonic() - last)
            if delay > 0:
                time.sleep(delay)
            self._last[host] = time.monotonic()

    def allowed(self, url: str) -> bool:
        parts = urlsplit(url)
        base = f"{parts.scheme}://{parts.netloc}"
        if base not in self._robots:
            rp = RobotFileParser()
            try:
                r = self.client.get(base + "/robots.txt", timeout=10)
                if r.status_code == 200:
                    rp.parse(r.text.splitlines())
                    self._robots[base] = rp
                else:
                    self._robots[base] = None
            except httpx.HTTPError:
                self._robots[base] = None
        rp = self._robots[base]
        return True if rp is None else rp.can_fetch("*", url)

    def request(self, method: str, url: str, *, check_robots: bool = False, retries: int = 2, **kw) -> httpx.Response:
        if check_robots and not self.allowed(url):
            raise SourceError(f"robots.txt disallows {url}")
        host = urlsplit(url).netloc
        err: Exception | None = None
        for attempt in range(retries + 1):
            self._wait(host)
            try:
                self.requests += 1
                r = self.client.request(method, url, **kw)
                if r.status_code in (429, 502, 503, 504) and attempt < retries:
                    time.sleep(2 * (attempt + 1))
                    continue
                return r
            except httpx.TransportError as e:
                err = e
                time.sleep(2 * (attempt + 1))
        raise SourceError(f"{method} {url}: {err}")

    def get(self, url: str, **kw) -> httpx.Response:
        return self.request("GET", url, **kw)

    def post(self, url: str, **kw) -> httpx.Response:
        return self.request("POST", url, **kw)

    def json(self, method: str, url: str, **kw) -> Any:
        r = self.request(method, url, **kw)
        if r.status_code >= 400:
            raise SourceError(f"HTTP {r.status_code} from {url}")
        try:
            return r.json()
        except ValueError as e:
            raise SourceError(f"invalid JSON from {url}: {e}") from e

    def close(self) -> None:
        self.client.close()


@dataclass
class Adapter:
    name: str
    fetch: Callable[[dict, Http], list[RawJob]]
    detail: Callable[[RawJob, Http], RawJob] | None = None
    description: str = ""


REGISTRY: dict[str, Adapter] = {}


def register(name: str, description: str = ""):
    def deco(fn):
        REGISTRY[name] = Adapter(name=name, fetch=fn, description=description)
        return fn
    return deco


def register_detail(name: str):
    def deco(fn):
        REGISTRY[name].detail = fn
        return fn
    return deco


_REL_DATE = re.compile(r"posted\s+(today|yesterday|(\d+)\+?\s+days?\s+ago)", re.I)


def relative_date(text: str | None) -> str | None:
    """Workday-style 'Posted 5 Days Ago' -> ISO date (approximate; '30+' -> 30 days)."""
    import datetime as dt
    if not text:
        return None
    m = _REL_DATE.search(text)
    if not m:
        return None
    days = 0 if m.group(1).lower() == "today" else 1 if m.group(1).lower() == "yesterday" else int(m.group(2))
    return (dt.date.today() - dt.timedelta(days=days)).isoformat()


def iso_date(s: Any) -> str | None:
    import datetime as dt
    if not s:
        return None
    s = str(s).strip()
    m = re.match(r"(\d{4}-\d{2}-\d{2})", s)
    if m:
        return m.group(1)
    for fmt in ("%m/%d/%Y", "%m/%d/%y", "%B %d, %Y", "%b %d, %Y", "%d %B %Y", "%a, %d %b %Y %H:%M:%S %z",
                "%a, %d %b %Y %H:%M:%S %Z", "%Y%m%d"):
        try:
            return dt.datetime.strptime(s, fmt).date().isoformat()
        except ValueError:
            continue
    if re.fullmatch(r"\d{10,13}", s):
        ts = int(s) / (1000 if len(s) == 13 else 1)
        return dt.datetime.utcfromtimestamp(ts).date().isoformat()
    return None
