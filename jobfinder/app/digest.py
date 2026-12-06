"""Optional email digest (SMTP). Sends only what is new or changed since the last digest; each listing is announced once
per event type (new match / closing soon / saved-job change)."""
from __future__ import annotations

import html
import re
import smtplib
import ssl
from datetime import date, datetime, timedelta
from email.message import EmailMessage
from zoneinfo import ZoneInfo

from . import config, db

ET = ZoneInfo("America/New_York")


def _configured() -> bool:
    return bool(config.secret("SMTP_HOST") and config.secret("SMTP_FROM"))


def build() -> tuple[str, str, list[tuple[int, str]]] | None:
    s = db.all_settings()
    min_score = float(s.get("digest_min_score") or 70)
    sent = {(r["job_id"], r["kind"]) for r in db.q("SELECT job_id, kind FROM notifications")}
    visible = ("eligible", "conditional_salary", "salary_unconfirmed", "remote")
    new = [dict(r) for r in db.q(
        f"SELECT * FROM jobs WHERE relevance='candidate' AND hidden=0 AND excluded_by IS NULL AND verification_status='active' "
        f"AND eligibility IN ({','.join('?' * len(visible))}) AND score >= ? ORDER BY score DESC", (*visible, min_score))]
    new = [j for j in new if (j["id"], "new") not in sent]
    soon = (date.today() + timedelta(days=7)).isoformat()
    closing = [dict(r) for r in db.q(
        "SELECT * FROM jobs WHERE relevance='candidate' AND hidden=0 AND excluded_by IS NULL AND deadline IS NOT NULL AND deadline >= ? "
        "AND deadline <= ? AND (saved=1 OR score >= ?) AND user_status NOT IN ('applied','not_interested')",
        (date.today().isoformat(), soon, min_score))]
    closing = [j for j in closing if (j["id"], "closing") not in sent]
    saved_changes = [dict(r) for r in db.q(
        "SELECT * FROM jobs WHERE saved=1 AND verification_status IN ('expired','suspected_expired')")]
    saved_changes = [j for j in saved_changes if (j["id"], "saved_" + j["verification_status"]) not in sent]
    followups = [dict(r) for r in db.q(
        "SELECT * FROM applications WHERE restored=0 AND follow_up_at IS NOT NULL AND follow_up_at <= ? "
        "AND status IN ('applied','awaiting_response','interview_scheduled')", ((date.today() + timedelta(days=1)).isoformat(),))]
    if not (new or closing or saved_changes or followups):
        return None

    def li(j, extra=""):
        sal = (f"${j['salary_annual_min']:,.0f}–${j['salary_annual_max']:,.0f}" if j.get("salary_annual_min") else "salary not stated")
        if j.get("salary_status") == "estimated":
            sal += " (estimate)"
        url = j.get("apply_url") or j.get("canonical_url") or ""
        title = html.escape(j["title"])
        if re.match(r"^https?://", url, re.I):
            title = f'<a href="{html.escape(url, quote=True)}">{title}</a>'
        return (f"<li><b>{title}</b> — {html.escape(j['employer_name'] or '')} · {j['score']:.0f}/100 · "
                f"{html.escape(sal)}{extra}</li>")
    parts = [f"<h2>Job Finder – {datetime.now(ET):%A %B %-d}</h2>"]
    exceptional = [j for j in new if j["score"] >= 90]
    if exceptional:
        parts.append("<h3>Exceptional matches</h3><ul>" + "".join(li(j) for j in exceptional) + "</ul>")
    rest = [j for j in new if j["score"] < 90]
    if rest:
        parts.append("<h3>New suitable vacancies</h3><ul>" + "".join(li(j) for j in rest[:25]) + "</ul>")
    if closing:
        parts.append("<h3>Closing within 7 days</h3><ul>" + "".join(li(j, f" · closes {j['deadline']}") for j in closing) + "</ul>")
    if saved_changes:
        parts.append("<h3>Changes to saved jobs</h3><ul>" + "".join(
            li(j, " · " + ("listing removed" if j["verification_status"] == "expired" else "may have been removed")) for j in saved_changes) + "</ul>")
    if followups:
        parts.append("<h3>Applications to follow up</h3><ul>" + "".join(
            f"<li>{html.escape(a['title'])} — {html.escape(a['employer'])} (follow-up {a['follow_up_at']})</li>" for a in followups) + "</ul>")
    parts.append("<p style='color:#666'>Open the Job Finder to review, generate cover letters and apply. "
                 "This email contains no links that act on your behalf.</p>")
    marks = [(j["id"], "new") for j in new] + [(j["id"], "closing") for j in closing] + \
            [(j["id"], "saved_" + j["verification_status"]) for j in saved_changes]
    subj = f"Job Finder: {len(new)} new match{'es' if len(new) != 1 else ''}" + (f", {len(closing)} closing soon" if closing else "")
    return subj, "\n".join(parts), marks


def send(subject: str, body_html: str, to: str) -> None:
    msg = EmailMessage()
    msg["Subject"], msg["From"], msg["To"] = subject, config.secret("SMTP_FROM"), to
    msg.set_content("This digest is best viewed as HTML.")
    msg.add_alternative(body_html, subtype="html")
    host, port = config.secret("SMTP_HOST"), int(config.secret("SMTP_PORT") or 587)
    with smtplib.SMTP(host, port, timeout=30) as smtp:
        smtp.starttls(context=ssl.create_default_context())
        if config.secret("SMTP_USER"):
            smtp.login(config.secret("SMTP_USER"), config.secret("SMTP_PASSWORD") or "")
        smtp.send_message(msg)


def maybe_send(force: bool = False) -> str:
    s = db.all_settings()
    if not force and (not s.get("digest_enabled") or s.get("digest_frequency") == "off"):
        return "disabled"
    if not _configured() or not s.get("digest_to"):
        return "not configured"
    today = datetime.now(ET)
    freq = s.get("digest_frequency", "daily")
    if not force and ((freq == "weekdays" and today.weekday() >= 5) or (freq == "weekly" and today.weekday() != 0)):
        return "not scheduled today"
    built = build()
    if not built:
        return "nothing new"
    subject, body, marks = built
    send(subject, body, s["digest_to"])
    with db.tx() as c:
        for jid, kind in marks:
            c.execute("INSERT OR IGNORE INTO notifications(job_id,kind,at) VALUES(?,?,?)", (jid, kind, db.now()))
    return "sent"
