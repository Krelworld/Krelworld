import test from 'node:test';
import assert from 'node:assert/strict';
import { freshDb, makeEvent } from './helpers.js';
import { scanAlerts, listNotifications, unreadCount, digest, markRead, priorityScanDue } from '../server/alerts.js';
import { get, run, setSetting, getSetting } from '../server/db.js';
import { evaluate } from '../server/pipeline.js';
import { logChange } from '../server/events.js';
import { match } from '../server/api.js';

freshDb();
// Fictional acts only (demonstration data).
const call = (method, path, body = {}, q = new URLSearchParams()) => { const m = match(method, path); return m.fn({ params: m.params, body, q }); };
const kinds = () => listNotifications().map(n => n.kind);

test('first scan records what already qualifies silently', () => {
  const id = makeEvent({ venue: 'the-rockwell', performers: [{ name: 'Old Lantern', locality: 'touring', country: 'GB' }] });
  evaluate(id);
  scanAlerts();
  assert.ok(getSetting('alerts_seeded_at'));
  assert.equal(unreadCount(), 0);
  assert.ok(get("SELECT count(*) n FROM notifications WHERE silent = 1").n >= 1);
});

test('a newly announced UK touring act alerts once', () => {
  const id = makeEvent({ venue: 'the-rockwell', performers: [{ name: 'Pale Ribbons', locality: 'touring', country: 'GB' }] });
  evaluate(id);
  assert.ok(scanAlerts() >= 1);
  assert.ok(kinds().includes('uk_touring'));
  const before = listNotifications().length;
  scanAlerts();
  assert.equal(listNotifications().length, before, 'no duplicate alert for the same show');
});

test('changes to a show in the pipeline are grouped into one high-priority alert', () => {
  const id = makeEvent({ venue: 'the-rockwell', performers: [{ name: 'Glass Harbor', locality: 'touring' }] });
  evaluate(id); scanAlerts();
  run("UPDATE events SET pipeline = 'contacted' WHERE id = ?", id);
  logChange(id, 'lineup_added', 'Static Oranges (support) via Test');
  logChange(id, 'local_support', 'A local support act is now on this bill');
  scanAlerts();
  const t = listNotifications().filter(n => n.kind === 'tracked_change' && n.event_id === id);
  assert.equal(t.length, 1);
  assert.equal(t[0].level, 'high');
  assert.match(t[0].detail, /Support added: Static Oranges/);
  assert.match(t[0].detail, /Local support announced/);
});

test('changes to untracked shows do not alert; your own edits never alert', () => {
  const id = makeEvent({ venue: 'the-rockwell', performers: [{ name: 'Quiet Comets', locality: 'touring' }] });
  evaluate(id); scanAlerts();
  const n = listNotifications().length;
  logChange(id, 'lineup_added', 'Someone (support) via Test');
  scanAlerts();
  assert.equal(listNotifications().length, n);
  run("UPDATE events SET pipeline = 'shortlisted' WHERE id = ?", id);
  logChange(id, 'pipeline', 'discovered → shortlisted');
  scanAlerts();
  assert.equal(listNotifications().length, n);
});

test('a show that was alerted and then stops qualifying is reported', () => {
  const id = makeEvent({ venue: 'the-rockwell', performers: [{ name: 'Brass Meadow', locality: 'touring', country: 'GB' }] });
  evaluate(id); scanAlerts();
  assert.ok(get("SELECT 1 FROM notifications WHERE event_id = ? AND kind = 'uk_touring'", id));
  logChange(id, 'eligibility', 'eligible → excluded');
  scanAlerts();
  const n = listNotifications().find(x => x.kind === 'no_longer' && x.event_id === id);
  assert.ok(n); assert.match(n.detail, /history is kept/);
});

test('newly found agents alert; historic ones do not', () => {
  const id = makeEvent({ venue: 'the-rockwell', performers: [{ name: 'Velvet Tram', locality: 'touring' }] });
  evaluate(id);
  const a = get("SELECT id FROM artists WHERE name = 'Velvet Tram'");
  run('UPDATE artists SET agents = ? WHERE id = ?', JSON.stringify([{ name: 'Sam Agent', agency: 'Example Agency', territory: 'North America', status: 'current' }, { name: 'Old Agent', agency: 'Gone Ltd', status: 'historic' }]), a.id);
  scanAlerts();
  const reps = listNotifications().filter(n => n.kind === 'rep' && n.artist_id === a.id);
  assert.equal(reps.length, 1);
  assert.match(reps[0].detail, /Sam Agent, Example Agency \(North America\)/);
});

test('a UK touring act that is also a top opportunity alerts once', () => {
  const id = makeEvent({ venue: 'the-rockwell', performers: [{ name: 'Copper Gulls', locality: 'touring', country: 'GB' }] });
  evaluate(id);
  run("UPDATE events SET category = 'moonshot', eligibility = ?, scores = ? WHERE id = ?", JSON.stringify({ status: 'eligible', moonshot: { actionable: true } }), JSON.stringify({ music: 90 }), id);
  scanAlerts();
  const shown = listNotifications().filter(n => n.event_id === id);
  assert.equal(shown.length, 1);
  assert.equal(shown[0].kind, 'moonshot');
  assert.match(shown[0].detail, /^UK touring act/);
});

test('alert kinds can be switched off and read state is kept', () => {
  call('PATCH', '/api/settings', { alerts: { kinds: { uk_touring: false } } });
  const id = makeEvent({ venue: 'the-rockwell', performers: [{ name: 'Tin Orchard', locality: 'touring', country: 'GB' }] });
  evaluate(id); scanAlerts();
  assert.ok(!get("SELECT 1 FROM notifications WHERE event_id = ? AND kind = 'uk_touring'", id));
  call('PATCH', '/api/settings', { alerts: { kinds: { uk_touring: true } } });
  assert.ok(unreadCount() > 0);
  markRead('all');
  assert.equal(unreadCount(), 0);
  assert.equal(call('GET', '/api/notifications').unread, 0);
});

test('digest groups the last day by category and has a plain-text version', () => {
  const d = digest({ hours: 24 });
  assert.ok(d.sections.length >= 2);
  assert.ok(d.sections.some(s => s.kind === 'uk_touring'));
  assert.match(d.text, /^Support Slot digest/);
  assert.match(d.text, /NEWLY ANNOUNCED UK TOURING ARTISTS/);
});

test('priority scans: only in active hours, at most every N minutes, never under 30', () => {
  setSetting('last_refresh', { at: new Date(Date.now() - 3 * 3600e3).toISOString() });
  assert.deepEqual(priorityScanDue(10), ['g2g', 'crystal_ballroom']);
  assert.equal(priorityScanDue(3), null, 'not overnight');
  setSetting('last_priority_scan', { at: new Date(Date.now() - 30 * 60e3).toISOString() });
  assert.equal(priorityScanDue(10), null);
  setSetting('last_priority_scan', { at: new Date(Date.now() - 3 * 3600e3).toISOString() });
  run("INSERT INTO source_runs (source, started_at, ok, message) VALUES ('crystal_ballroom', ?, 0, 'Blocked: served a bot-check page')", new Date().toISOString());
  assert.deepEqual(priorityScanDue(10), ['g2g'], 'a blocked source is not retried more often');
  call('PATCH', '/api/settings', { priority_scan: { sources: ['g2g', 'not_a_source'], every_min: 5 } });
  const p = getSetting('priority_scan');
  assert.deepEqual(p.sources, ['g2g']);
  assert.equal(p.every_min, 30);
});
