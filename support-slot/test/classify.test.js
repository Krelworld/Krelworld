import test from 'node:test';
import assert from 'node:assert/strict';
import { freshDb, makeEvent, future } from './helpers.js';
import { loadEventContext, classify } from '../server/classify.js';
import { setSetting, getSetting } from '../server/db.js';

freshDb();
const cls = id => classify(loadEventContext(id));

test('touring headliner, no support → eligible', () => {
  const c = cls(makeEvent({ performers: [{ name: 'Touring Band A', locality: 'touring', country: 'GB' }] }));
  assert.equal(c.category, 'main'); assert.equal(c.status, 'eligible'); assert.equal(c.billType, 'touring');
  assert.ok(!c.reasons.join(' ').includes('Touring Band A)'), 'headliner must not be described as its own support');
});
test('touring headliner + confirmed local support → excluded', () => {
  const c = cls(makeEvent({ performers: [{ name: 'Touring Band B', locality: 'touring' }, { name: 'Local Opener B', locality: 'local' }] }));
  assert.equal(c.status, 'excluded'); assert.equal(c.lineupStatus, 'local_support_confirmed');
});
test('touring headliner + travelling support → eligible (crowded bill noted)', () => {
  const c = cls(makeEvent({ performers: [{ name: 'Touring Band C', locality: 'touring' }, { name: 'Tour Support C1', locality: 'touring' }, { name: 'Tour Support C2', locality: 'touring' }] }));
  assert.equal(c.status, 'eligible'); assert.ok(c.reasons.some(r => /crowded/i.test(r)));
});
test('touring headliner + support of unknown locality → investigate (never assumed)', () => {
  const c = cls(makeEvent({ performers: [{ name: 'Touring Band D', locality: 'touring' }, { name: 'Mystery Act D' }] }));
  assert.equal(c.status, 'investigate'); assert.ok(c.review.length > 0);
});
test('local headliner alone is not "local support confirmed"', () => {
  const c = cls(makeEvent({ performers: [{ name: 'Local Head E', locality: 'local' }] }));
  assert.equal(c.billType, 'local'); assert.equal(c.lineupStatus, 'headliner_only'); assert.equal(c.status, 'eligible');
});
test('local show with two artists is fine, three is excluded', () => {
  assert.equal(cls(makeEvent({ performers: [{ name: 'Local F1', locality: 'local' }, { name: 'Local F2', locality: 'local' }] })).status, 'eligible');
  assert.equal(cls(makeEvent({ performers: [{ name: 'Local G1', locality: 'local' }, { name: 'Local G2', locality: 'local' }, { name: 'Local G3', locality: 'local' }] })).status, 'excluded');
});
test('unknown headliner locality → investigate', () => {
  assert.equal(cls(makeEvent({ performers: [{ name: 'Who Are They' }] })).status, 'investigate');
});
test('open mics, cancelled shows, non-music and Viruette bills are excluded', () => {
  assert.equal(cls(makeEvent({ title: 'Rockwell Open Mic', performers: [{ name: 'Open Mic Host', locality: 'local' }] })).status, 'excluded');
  assert.equal(cls(makeEvent({ status: 'cancelled', performers: [{ name: 'Touring Band H', locality: 'touring' }] })).status, 'excluded');
  assert.equal(cls(makeEvent({ kind: 'non_music', performers: [{ name: 'Comic I', locality: 'touring' }] })).status, 'excluded');
  assert.equal(cls(makeEvent({ performers: [{ name: 'Touring Band J', locality: 'touring' }, { name: 'Viruette', locality: 'local' }] })).status, 'excluded');
});
test('excluded venues and out-of-horizon dates', () => {
  assert.equal(cls(makeEvent({ venue: 'midway-cafe', performers: [{ name: 'Touring Band K', locality: 'touring' }] })).status, 'excluded');
  assert.equal(cls(makeEvent({ date: future(250), performers: [{ name: 'Touring Band L', locality: 'touring' }] })).category, 'none');
});
test('moonshots use a 12-month window and classify support status', () => {
  const c = cls(makeEvent({ venue: 'the-sinclair', date: future(300), performers: [{ name: 'Moon Head', locality: 'touring' }], supportTBA: true }));
  assert.equal(c.category, 'moonshot'); assert.equal(c.moonshot.class, 'support_tba'); assert.equal(c.moonshot.actionable, true);
  const d = cls(makeEvent({ venue: 'paradise-rock-club', performers: [{ name: 'Moon Head 2', locality: 'touring' }, { name: 'Local Moon Opener', locality: 'local' }] }));
  assert.equal(d.moonshot.class, 'existing_local_support'); assert.equal(d.status, 'watchlist');
});
test('blackout dates exclude a show', () => {
  const date = future(60);
  const p = getSetting('profile'); setSetting('profile', { ...p, availability: { blackout: [{ from: date, to: date, note: 'away' }] } });
  assert.equal(cls(makeEvent({ date, performers: [{ name: 'Touring Band M', locality: 'touring' }] })).status, 'excluded');
  setSetting('profile', p);
});
