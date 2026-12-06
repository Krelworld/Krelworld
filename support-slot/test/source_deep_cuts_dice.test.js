import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import adapter, { parseVenuePage, parseEventPage } from '../server/sources/deep_cuts_dice.js';

const venue = fs.readFileSync(new URL('./fixtures/dice_venue_deep_cuts.html', import.meta.url), 'utf8');
const event = fs.readFileSync(new URL('./fixtures/dice_event_deep_cuts.html', import.meta.url), 'utf8');

test('adapter shape', () => {
  assert.equal(adapter.id, 'deep_cuts_dice');
  assert.equal(typeof adapter.fetch, 'function');
});

test('DICE venue page: upcoming shows with date, time, venue and slash-separated bills', () => {
  const items = parseVenuePage(venue, '2026-12-06');
  assert.equal(items.length, 7);
  const first = items[0];
  assert.equal(first.date, '2026-12-06');
  assert.equal(first.time, '19:00');
  assert.equal(first.venue_raw, 'Deep Cuts');
  assert.match(first.url, /^https:\/\/dice\.fm\/event\//);
  assert.ok(first.announced_at && !Number.isNaN(Date.parse(first.announced_at)));
  assert.deepEqual(first.lineup.performers.map(p => [p.name, p.role]),
    [['Advance Base', 'headliner'], ['Karima Walker', 'support'], ['Jake McKelvie', 'support']]);
  const bloww = items.find(i => i.title.startsWith('BLOWW'));
  assert.deepEqual(bloww.lineup.performers.map(p => p.name), ['BLOWW', 'Astral Bitch', 'Pink Slip', 'Evan Greer']);
  assert.equal(items.find(i => /Piebald/.test(i.title)).status, 'sold_out');
  assert.equal(items.find(i => /Burlesque/.test(i.title)).kind, 'non_music');
});

test('only future dates are returned', () => {
  const items = parseVenuePage(venue, '2027-01-01');
  assert.ok(items.length > 0 && items.every(i => i.date >= '2027-01-01'));
});

test('JSON-LD fallback when page data is missing', () => {
  const ldOnly = venue.replace(/<script id="__NEXT_DATA__"[\s\S]*?<\/script>/, '');
  const items = parseVenuePage(ldOnly, '2026-12-06');
  assert.equal(items.length, 7);
  assert.equal(items[0].venue_raw, 'Deep Cuts');
});

test('DICE event page: headliner flags and presenter', () => {
  const d = parseEventPage(event);
  assert.deepEqual(d.artists.map(a => [a.name, a.headliner]), [['Advance Base', true], ['Karima Walker', false], ['Jake Mckelvie', false]]);
  assert.equal(d.presenter, 'DEEP CUTS');
  assert.match(d.description, /bandcamp/);
});
