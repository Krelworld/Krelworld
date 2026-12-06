// Acceptance scenarios from brief §34 that a single live scan cannot show: a poster revealing the bill, and a
// manual correction surviving a rescan. Fictional acts throughout (demonstration data).
import test from 'node:test';
import assert from 'node:assert/strict';
import { freshDb, future, makeEvent } from './helpers.js';
import { get, all } from '../server/db.js';
import { match } from '../server/api.js';
import { ingestListing } from '../server/events.js';
import { evaluate } from '../server/pipeline.js';

freshDb();
const call = async (method, path, body = {}) => { const m = match(method, path); return m.fn({ params: m.params, body, q: new URLSearchParams() }); };

test('a poster reveals the support acts: nothing changes until confirmed, then the bill and its evidence are recorded', async () => {
  const id = makeEvent({ venue: 'the-rockwell', title: 'Glass Harbor', date: future(30), performers: [{ name: 'Glass Harbor', locality: 'touring', country: 'GB' }] });
  evaluate(id);
  assert.equal(get('SELECT lineup_status FROM events WHERE id = ?', id).lineup_status, 'headliner_only');

  const sub = await call('POST', '/api/submissions', { text: "Glass Harbor\nwith Boston's own Static Oranges\nDoors 7pm", event_id: id });
  assert.equal(sub.method, 'heuristic');
  assert.ok(sub.parsed.performers.some(p => p.name === 'Static Oranges'));
  assert.equal(all('SELECT * FROM event_performers WHERE event_id = ?', id).length, 1, 'a submission alone changes nothing');

  await call('POST', `/api/submissions/${sub.id}/accept`, { event_id: id, performers: [
    { name: 'Glass Harbor', role: 'headliner' }, { name: 'Static Oranges', role: 'support', locality_hint: 'local', evidence: "Boston's own Static Oranges" }] });
  const bill = all('SELECT a.name, ep.role FROM event_performers ep JOIN artists a ON a.id = ep.artist_id WHERE ep.event_id = ? AND ep.removed = 0 ORDER BY ep.billing_order', id);
  assert.deepEqual(bill.map(b => b.name), ['Glass Harbor', 'Static Oranges']);
  assert.equal(get('SELECT status FROM submissions WHERE id = ?', sub.id).status, 'applied');
  assert.ok(all('SELECT kind FROM event_changes WHERE event_id = ?', id).some(c => c.kind === 'manual_verification'));
  const so = get("SELECT locality_evidence FROM artists WHERE name = 'Static Oranges'");
  assert.ok(so.locality_evidence.some(e => e.kind === 'post_wording' && e.value === 'local'));
});

test('a manual artist correction overrides scraped data and survives a rescan', async () => {
  const date = future(45);
  const listing = { source_event_id: 'acc-1', url: 'https://example.test/e/1', title: 'Pale Ribbons with Hollow Orchard', venue_raw: 'The Rockwell', date, time: '20:00',
    lineup: { performers: [{ name: 'Pale Ribbons', role: 'headliner', aliases: [], notes: [] }, { name: 'Hollow Orchard', role: 'support', aliases: [], notes: [] }] }, status: 'scheduled', kind: 'music', extra: {} };
  const { eventId: eid } = ingestListing('test', listing, { sourceName: 'Test' });
  const ho = get("SELECT * FROM artists WHERE name = 'Hollow Orchard'");
  await call('PATCH', `/api/artists/${ho.id}`, { manual: { locality: 'local' }, country: 'US', notes: 'Somerville band, confirmed by us' });
  let a = get('SELECT * FROM artists WHERE id = ?', ho.id);
  assert.equal(a.manual.locality, 'local');

  ingestListing('test', { ...listing, title: 'Pale Ribbons / Hollow Orchard' }, { sourceName: 'Test' });   // the rescan
  evaluate(eid);
  a = get('SELECT * FROM artists WHERE id = ?', ho.id);
  assert.equal(a.manual.locality, 'local');
  assert.equal(a.notes, 'Somerville band, confirmed by us');
  const perf = get('SELECT eligibility FROM events WHERE id = ?', eid).eligibility.performers.find(p => p.name === 'Hollow Orchard');
  assert.equal(perf.locality, 'local');
});
