import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import adapter, { parse } from '../server/sources/red_room_berklee.js';

const html = fs.readFileSync(new URL('./fixtures/redroom_calendar.html', import.meta.url), 'utf8');

test('adapter shape', () => { assert.equal(adapter.id, 'red_room_berklee'); assert.equal(typeof adapter.fetch, 'function'); });

test('first calendar page → listings; student recitals skipped', () => {
  const items = parse(html, '2026-12-06');
  assert.deepEqual(items.map(i => i.title), ['The Funkestra', 'KatzPascale', 'Roots Roadshow', 'Mark Guiliana Berklee Ensemble']);
  const k = items.find(i => i.title === 'KatzPascale');
  assert.equal(k.date, '2027-01-23'); assert.equal(k.time, '19:00');
  assert.equal(k.venue_raw, 'Red Room at Cafe 939');
  assert.equal(k.promoter_raw, 'Crossroads Presents');
  assert.match(k.ticket_url, /etix\.com/);
  assert.match(k.url, /^https:\/\/www\.berklee\.edu\/red-room-cafe-939\/events\/katzpascale$/);
  assert.equal(parse(html, '2026-12-06', { includeRecitals: true }).length, 5);
});

test('past events are dropped', () => {
  assert.deepEqual(parse(html, '2027-02-01').map(i => i.date), ['2027-02-10', '2027-02-18']);
});
