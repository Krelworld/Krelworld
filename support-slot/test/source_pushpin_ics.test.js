import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import adapter, { parse } from '../server/sources/pushpin_ics.js';

const ics = fs.readFileSync(new URL('./fixtures/pushpin_music.ics', import.meta.url), 'utf8');

test('adapter shape', () => { assert.equal(adapter.id, 'pushpin_ics'); assert.equal(typeof adapter.fetch, 'function'); });

test('Pushpin music feed → venue-named listings in Boston local time', () => {
  const items = parse(ics, '2026-12-06');
  assert.equal(items.length, 8);
  const dc = items.find(i => i.venue_raw === 'Deep Cuts');
  assert.equal(dc.date, '2026-12-06'); assert.equal(dc.time, '19:00');
  assert.deepEqual(dc.lineup.performers.map(p => p.role), ['headliner', 'support', 'support']);
  assert.ok(dc.url && !/pushpin\.city/.test(dc.url));
  assert.doesNotMatch(dc.lineup_text, /From Pushpin Boston/);
  const allDay = items.find(i => i.time === null);
  assert.equal(allDay.date, '2026-12-30');
  assert.ok(items.every(i => i.venue_raw && !/,/.test(i.venue_raw)));
});

test('past events are dropped', () => {
  assert.deepEqual(parse(ics, '2026-12-07').map(i => i.date), ['2026-12-30']);
});
