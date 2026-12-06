import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { freshDb } from './helpers.js';
import { run, setSetting, getSetting } from '../server/db.js';
import { costOf, aiEnabled, aiUsage, extractLineup, researchRepresentation, AiLimitError, researchAge, clearAiCache } from '../server/ai.js';

// Any accidental request goes to a dead local address, never to the real API.
process.env.ANTHROPIC_BASE_URL = 'http://127.0.0.1:9';
freshDb();
// No real API calls: a placeholder key, a seeded ledger and seeded cache entries only.

test('AI stays off without a key; costs are priced from the ledger', () => {
  delete process.env.ANTHROPIC_API_KEY;
  assert.equal(aiEnabled(), false);
  setSetting('anthropic_api_key', 'placeholder-not-a-real-key');
  assert.equal(aiEnabled(), true);
  // 1M input + 100k output on Opus 5.5 at $4/$20 per MTok, plus 3 web searches at $0.01.
  assert.equal(+costOf('claude-opus-5-5', { input_tokens: 1e6, output_tokens: 1e5, server_tool_use: { web_search_requests: 3 } }).toFixed(4), 6.03);
  setSetting('ai_enabled', false); assert.equal(aiEnabled(), false); setSetting('ai_enabled', true);
});

test('cached results are reused without a call; stale research is not', async () => {
  const text = 'Tonight: Example Band with Fictional Support';
  const key = `lineup:${crypto.createHash('sha256').update(JSON.stringify([text, null, ''])).digest('hex').slice(0, 32)}`;
  run('INSERT INTO ai_cache (key, task, created_at, value) VALUES (?,?,?,?)', key, 'lineup', new Date().toISOString(), JSON.stringify({ performers: [{ name: 'Example Band' }], support_tba: false }));
  assert.equal((await extractLineup({ text })).performers[0].name, 'Example Band');
  const artist = { name: 'Example Band', norm: 'example band' };
  run('INSERT INTO ai_cache (key, task, created_at, value) VALUES (?,?,?,?)', 'rep:example band', 'representation', new Date(Date.now() - 10 * 864e5).toISOString(), JSON.stringify({ agents: [], management: [], research_notes: 'x' }));
  const r = await researchRepresentation(artist);
  assert.ok(r.from_cache, 'fresh research (10 days, window 60) is reused');
  assert.ok(researchAge(artist).days > 9);
  setSetting('ai_limits', { freshness_days: 5, monthly_usd: 0 });
  await assert.rejects(researchRepresentation(artist), e => e instanceof AiLimitError, 'stale → would call → blocked by the cap before any request');
  setSetting('ai_limits', {});
  clearAiCache();
});

test('spending caps and the hourly limit stop calls before they are made', async () => {
  const at = new Date().toISOString();
  run("INSERT INTO ai_usage (at, task, model, cost_usd, ok) VALUES (?, 'representation', 'claude-opus-5-5', 4.99, 1)", at);
  await assert.rejects(extractLineup({ text: 'A brand new post' }), e => e instanceof AiLimitError && /Monthly AI spending cap/.test(e.message));
  setSetting('ai_limits', { monthly_usd: 100 });
  await assert.rejects(extractLineup({ text: 'A brand new post' }), e => /Daily AI spending cap/.test(e.message));
  setSetting('ai_limits', { daily_usd: 100, monthly_usd: 100, per_hour: 1 });
  await assert.rejects(extractLineup({ text: 'A brand new post' }), e => /rate limit/.test(e.message));
  const u = aiUsage();
  assert.equal(+u.month_usd.toFixed(2), 4.99); assert.ok(u.note.includes('separately'));
  setSetting('ai_limits', {}); run('DELETE FROM ai_usage');
  assert.equal(getSetting('ai_limits').monthly_usd, undefined);
});
