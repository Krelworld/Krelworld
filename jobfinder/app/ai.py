"""Claude API wrapper: model selection, spending safeguards, usage tracking, result caching, graceful failure.

Runtime API usage is billed to an Anthropic Console account (an API key), separate from any Claude
subscription used for development. With no key configured, the app runs fully on deterministic scoring and
the template-based letter composer.
"""
from __future__ import annotations

import hashlib
import json
import logging
from datetime import datetime, timezone

import anthropic

from . import config, db

log = logging.getLogger("jobfinder.ai")

# USD per million tokens (input, output). Cache reads 0.1x input, 5-minute cache writes 1.25x input.
PRICES = {
    "claude-haiku-5-5": (0.10, 0.50),
    "claude-sonnet-5-5": (2.00, 10.00),
    "claude-opus-5-5": (4.00, 20.00),
    "claude-fable-5-2": (8.00, 40.00),
}
FALLBACK_CAPABLE = {"claude-opus-5-5", "claude-sonnet-5-5", "claude-fable-5-2"}


class AIUnavailable(Exception):
    pass


def available() -> bool:
    return bool(config.secret("ANTHROPIC_API_KEY")) and bool(db.get_setting("ai_enabled", True))


def _client() -> anthropic.Anthropic:
    key = config.secret("ANTHROPIC_API_KEY")
    if not key:
        raise AIUnavailable("No Anthropic API key configured (Settings → AI).")
    return anthropic.Anthropic(api_key=key, timeout=180.0, max_retries=2)


def cost_of(model: str, usage) -> float:
    pin, pout = PRICES.get(model, PRICES["claude-opus-5-5"])
    inp = getattr(usage, "input_tokens", 0) or 0
    out = getattr(usage, "output_tokens", 0) or 0
    cr = getattr(usage, "cache_read_input_tokens", 0) or 0
    cw = getattr(usage, "cache_creation_input_tokens", 0) or 0
    return (inp * pin + cr * pin * 0.1 + cw * pin * 1.25 + out * pout) / 1_000_000


def month_spend() -> float:
    start = datetime.now(timezone.utc).strftime("%Y-%m-01")
    row = db.q1("SELECT COALESCE(SUM(cost_usd),0) s FROM ai_usage WHERE at >= ?", (start,))
    return float(row["s"])


def today_count(purpose: str) -> int:
    day = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    row = db.q1("SELECT COUNT(*) n FROM ai_usage WHERE purpose=? AND at >= ? AND ok=1", (purpose, day))
    return int(row["n"])


def check_budget(purpose: str) -> None:
    s = db.all_settings()
    budget = float(s.get("ai_monthly_budget_usd") or 0)
    spent = month_spend()
    # Cover letters are user-initiated: allow them up to the budget; automatic evaluations stop at 85%
    # so there is always headroom for letters.
    limit = budget if purpose.startswith("letter") else budget * 0.85
    if budget and spent >= limit:
        raise AIUnavailable(f"Monthly AI budget reached (${spent:.2f} of ${budget:.2f}). Raise it in Settings → AI.")
    if purpose == "eval" and today_count("eval") >= int(s.get("ai_daily_eval_limit") or 0):
        raise AIUnavailable("Daily AI evaluation limit reached; remaining listings use deterministic scoring today.")


def record(purpose: str, model: str, usage, job_id: int | None, ok: bool, error: str | None = None) -> float:
    c = cost_of(model, usage) if usage is not None else 0.0
    db.ex("INSERT INTO ai_usage(at,purpose,model,job_id,input_tokens,output_tokens,cache_read,cache_write,cost_usd,ok,error) "
          "VALUES(?,?,?,?,?,?,?,?,?,?,?)",
          (db.now(), purpose, model, job_id, getattr(usage, "input_tokens", 0) if usage else 0,
           getattr(usage, "output_tokens", 0) if usage else 0, getattr(usage, "cache_read_input_tokens", 0) if usage else 0,
           getattr(usage, "cache_creation_input_tokens", 0) if usage else 0, c, 1 if ok else 0, (error or "")[:500]))
    return c


def cache_key(*parts: str) -> str:
    return hashlib.sha256("\x1f".join(parts).encode()).hexdigest()


def cache_get(key: str):
    row = db.q1("SELECT result FROM ai_cache WHERE key=?", (key,))
    return db.unj(row["result"]) if row else None


def cache_put(key: str, purpose: str, model: str, result) -> None:
    db.ex("INSERT OR REPLACE INTO ai_cache(key,purpose,model,result,created_at) VALUES(?,?,?,?,?)",
          (key, purpose, model, db.j(result), db.now()))


def call_json(*, purpose: str, model: str, system: str, user: str, schema: dict, max_tokens: int = 4000,
              effort: str = "low", job_id: int | None = None) -> dict:
    """One structured-output request. Raises AIUnavailable on configuration/budget problems or API failure."""
    check_budget(purpose)
    client = _client()
    kwargs = dict(
        model=model, max_tokens=max_tokens,
        system=[{"type": "text", "text": system, "cache_control": {"type": "ephemeral"}}],
        messages=[{"role": "user", "content": user}],
        output_config={"effort": effort, "format": {"type": "json_schema", "schema": schema}},
    )
    try:
        if model in FALLBACK_CAPABLE:
            # Server-side refusal fallback: if the model declines, the API re-runs the request on a fallback model.
            resp = client.beta.messages.create(betas=["server-side-fallback-2026-07-01"], fallbacks="default", **kwargs)
        else:
            resp = client.messages.create(**kwargs)
    except anthropic.AuthenticationError as e:
        record(purpose, model, None, job_id, False, "authentication")
        raise AIUnavailable("The Anthropic API key was rejected. Update it in Settings → AI.") from e
    except anthropic.RateLimitError as e:
        record(purpose, model, None, job_id, False, "rate_limited")
        raise AIUnavailable("Anthropic API rate limit reached; try again shortly.") from e
    except anthropic.APIStatusError as e:
        record(purpose, model, None, job_id, False, f"{e.status_code}: {e.message}")
        raise AIUnavailable(f"Anthropic API error {e.status_code}: {e.message}") from e
    except anthropic.APIConnectionError as e:
        record(purpose, model, None, job_id, False, "connection")
        raise AIUnavailable("Could not reach the Anthropic API.") from e
    served_model = getattr(resp, "model", model) or model
    record(purpose, served_model if served_model in PRICES else model, resp.usage, job_id, resp.stop_reason not in ("refusal",))
    if resp.stop_reason == "refusal":
        raise AIUnavailable("The model declined this request.")
    if resp.stop_reason == "max_tokens":
        raise AIUnavailable("The response was cut off (max_tokens); try again.")
    text = next((b.text for b in resp.content if getattr(b, "type", "") == "text"), None)
    if not text:
        raise AIUnavailable("Empty response from the model.")
    try:
        return json.loads(text)
    except ValueError as e:
        raise AIUnavailable("The model returned malformed JSON.") from e


def usage_summary() -> dict:
    month = datetime.now(timezone.utc).strftime("%Y-%m-01")
    rows = db.q("SELECT purpose, model, COUNT(*) n, SUM(input_tokens) i, SUM(output_tokens) o, SUM(cost_usd) c "
                "FROM ai_usage WHERE at >= ? GROUP BY purpose, model", (month,))
    return {"month_to_date_usd": round(month_spend(), 4), "budget_usd": db.get_setting("ai_monthly_budget_usd"),
            "configured": bool(config.secret("ANTHROPIC_API_KEY")), "enabled": bool(db.get_setting("ai_enabled", True)),
            "by_purpose": [dict(r) for r in rows],
            "cache_entries": db.q1("SELECT COUNT(*) n FROM ai_cache")["n"]}
