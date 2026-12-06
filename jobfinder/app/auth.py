"""Authentication: password users (scrypt), opaque session cookies (only a SHA-256 of the token is stored), optional
Tailscale identity, login throttling and a CSRF guard for state-changing requests.

Tailscale: when the app sits behind `tailscale serve`, Tailscale adds `Tailscale-User-Login` to requests from people on
the tailnet. That header is trusted only if the setting `trust_tailscale_header` is on AND the request arrives from
127.0.0.1 (i.e. from tailscaled itself), and only for a user whose `tailscale_login` matches.
"""
from __future__ import annotations

import hashlib
import hmac
import secrets
import time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, Request, Response

from . import db

COOKIE = "jf_session"
_fail: dict[str, deque] = defaultdict(deque)
MAX_FAILS, WINDOW = 6, 15 * 60


def hash_password(pw: str) -> str:
    salt = secrets.token_bytes(16)
    n, r, p = 2 ** 15, 8, 1
    h = hashlib.scrypt(pw.encode(), salt=salt, n=n, r=r, p=p, maxmem=64 * 1024 * 1024, dklen=32)
    return f"scrypt${n}${r}${p}${salt.hex()}${h.hex()}"


def verify_password(pw: str, stored: str | None) -> bool:
    if not stored or not stored.startswith("scrypt$"):
        return False
    _, n, r, p, salt, h = stored.split("$")
    calc = hashlib.scrypt(pw.encode(), salt=bytes.fromhex(salt), n=int(n), r=int(r), p=int(p), maxmem=64 * 1024 * 1024, dklen=32)
    return hmac.compare_digest(calc.hex(), h)


def create_user(username: str, password: str, display_name: str | None = None, tailscale_login: str | None = None) -> int:
    if len(password) < 10:
        raise ValueError("Password must be at least 10 characters.")
    existing = db.q1("SELECT id FROM users WHERE username=?", (username,))
    if existing:
        db.ex("UPDATE users SET pw_hash=?, display_name=COALESCE(?,display_name), tailscale_login=COALESCE(?,tailscale_login) WHERE id=?",
              (hash_password(password), display_name, tailscale_login, existing["id"]))
        return existing["id"]
    return db.ex("INSERT INTO users(username,display_name,pw_hash,tailscale_login,created_at) VALUES(?,?,?,?,?)",
                 (username, display_name or username, hash_password(password), tailscale_login, db.now()))


def _token_hash(tok: str) -> str:
    return hashlib.sha256(tok.encode()).hexdigest()


def client_ip(request: Request) -> str:
    return request.client.host if request.client else "?"


def throttled(ip: str) -> bool:
    dq = _fail[ip]
    while dq and dq[0] < time.time() - WINDOW:
        dq.popleft()
    return len(dq) >= MAX_FAILS


def login(request: Request, response: Response, username: str, password: str) -> dict:
    ip = client_ip(request)
    if throttled(ip):
        raise HTTPException(429, "Too many failed attempts. Try again in 15 minutes.")
    u = db.q1("SELECT * FROM users WHERE username=?", (username.strip(),))
    if not u or not verify_password(password, u["pw_hash"]):
        _fail[ip].append(time.time())
        db.audit("login_failed", {"username": username[:40], "ip": ip})
        raise HTTPException(401, "Incorrect username or password.")
    _fail.pop(ip, None)
    start_session(request, response, u["id"])
    db.audit("login", {"ip": ip}, u["id"])
    return {"username": u["username"], "display_name": u["display_name"]}


def start_session(request: Request, response: Response, user_id: int) -> None:
    tok = secrets.token_urlsafe(32)
    days = int(db.get_setting("session_days") or 30)
    exp = datetime.now(timezone.utc) + timedelta(days=days)
    db.ex("INSERT INTO sessions(token_hash,user_id,created_at,expires_at) VALUES(?,?,?,?)",
          (_token_hash(tok), user_id, db.now(), exp.replace(microsecond=0).isoformat()))
    db.ex("UPDATE users SET last_login_at=? WHERE id=?", (db.now(), user_id))
    secure = request.url.scheme == "https" or request.headers.get("x-forwarded-proto") == "https"
    response.set_cookie(COOKIE, tok, max_age=days * 86400, httponly=True, secure=secure, samesite="strict", path="/")


def logout(request: Request, response: Response) -> None:
    tok = request.cookies.get(COOKIE)
    if tok:
        db.ex("DELETE FROM sessions WHERE token_hash=?", (_token_hash(tok),))
    response.delete_cookie(COOKIE, path="/")


def current_user(request: Request) -> dict | None:
    tok = request.cookies.get(COOKIE)
    if tok:
        row = db.q1("SELECT u.id, u.username, u.display_name, s.expires_at FROM sessions s JOIN users u ON u.id=s.user_id "
                    "WHERE s.token_hash=?", (_token_hash(tok),))
        if row and row["expires_at"] > db.now():
            return {"id": row["id"], "username": row["username"], "display_name": row["display_name"], "via": "session"}
    login_hdr = request.headers.get("tailscale-user-login")
    if login_hdr and db.get_setting("trust_tailscale_header") and client_ip(request) in ("127.0.0.1", "::1"):
        u = db.q1("SELECT id, username, display_name FROM users WHERE lower(tailscale_login)=lower(?)", (login_hdr.strip(),))
        if u:
            return {"id": u["id"], "username": u["username"], "display_name": u["display_name"], "via": "tailscale"}
    return None


def require_user(request: Request) -> dict:
    u = current_user(request)
    if not u:
        raise HTTPException(401, "Sign in required.")
    if request.method not in ("GET", "HEAD", "OPTIONS") and request.headers.get("x-requested-with") != "jobfinder":
        # A custom header cannot be sent cross-site without a CORS preflight, which this app never grants.
        raise HTTPException(403, "Missing request header.")
    return u


def purge_expired() -> None:
    db.ex("DELETE FROM sessions WHERE expires_at < ?", (db.now(),))
