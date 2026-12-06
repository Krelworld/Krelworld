import test from 'node:test';
import assert from 'node:assert/strict';
import { freshDb, makeEvent } from './helpers.js';
import { run, insert, now, setSetting } from '../server/db.js';
import { evaluate } from '../server/pipeline.js';
import { logChange } from '../server/events.js';
import { match } from '../server/api.js';

freshDb();
// Fictional acts only (demonstration data).
const dash = (visit = false) => { const m = match('GET', '/api/dashboard'); return m.fn({ params: m.params, body: {}, q: new URLSearchParams(visit ? 'visit=1' : '') }); };

test('dashboard answers the brief questions', () => {
  const uk = makeEvent({ venue: 'the-rockwell', promoter: 'get-to-the-gig', performers: [{ name: 'Pale Ribbons', locality: 'touring', country: 'GB' }] });
  evaluate(uk);
  const d = dash();
  for (const k of ['actions', 'uk_touring', 'changed', 'promoters_contacted', 'investigate', 'top_main', 'top_moonshots', 'newly']) assert.ok(Array.isArray(d[k]), k);
  assert.ok(d.uk_touring.some(e => e.id === uk && e.name === 'Pale Ribbons'));
  assert.equal(d.metrics.uk_touring, d.uk_touring.length);
});

test('changes made while a show settles in are not news; later ones are', () => {
  const id = makeEvent({ venue: 'the-rockwell', performers: [{ name: 'Glass Harbor', locality: 'touring' }] });
  evaluate(id);
  logChange(id, 'lineup_added', 'Quiet Comets (support) via Test');
  assert.ok(!dash().changed.some(c => c.event_id === id));
  run('UPDATE events SET first_discovered_at = ? WHERE id = ?', new Date(Date.now() - 5 * 864e5).toISOString(), id);
  const c = dash().changed.find(x => x.event_id === id);
  assert.ok(c); assert.deepEqual(c.kinds, ['Act added']);
});

test('promoters contacted are grouped', () => {
  const id = makeEvent({ venue: 'the-rockwell', promoter: 'get-to-the-gig', performers: [{ name: 'Static Oranges', locality: 'touring' }] });
  insert('outreach', { event_id: id, to_name: 'Annabeth Kelly', status: 'sent', sent_at: now() });
  insert('outreach', { event_id: id, to_name: 'Jordan Prange', status: 'replied', sent_at: now() });
  const g = dash().promoters_contacted.find(p => p.who === 'Get To The Gig Boston');
  assert.equal(g.count, 2);
  assert.deepEqual(g.people.sort(), ['Annabeth Kelly', 'Jordan Prange']);
});

test('"since you last checked" uses the previous visit and survives reloads', () => {
  assert.equal(dash(true).since_last, null, 'first visit has nothing to compare with');
  setSetting('dashboard_visits', { last: new Date(Date.now() - 2 * 3600e3).toISOString() });
  const a = dash(true); const b = dash(true);
  assert.ok(a.since_last); assert.equal(b.since_last.at, a.since_last.at, 'reloading does not reset the marker');
});
