import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import adapter, { extractShows, parse } from '../server/sources/goseethis.js';

const html = fs.readFileSync(new URL('./fixtures/goseethis_home.html', import.meta.url), 'utf8');

test('adapter shape', () => { assert.equal(adapter.id, 'goseethis'); assert.equal(typeof adapter.fetch, 'function'); });

test('shows array is recovered from RSC chunks split across pushes', () => {
  const shows = extractShows(html);
  assert.equal(shows.length, 8);
  assert.equal(extractShows('<html></html>'), null);
});

test('structured headliner/support fields become the lineup', () => {
  const items = parse(extractShows(html), '2026-12-06');
  const dc = items.find(i => i.venue_raw === 'Deep Cuts');
  assert.equal(dc.time, '19:00');
  assert.deepEqual(dc.lineup.performers.map(p => [p.name, p.role]), [['Advance Base', 'headliner'], ['Karima Walker', 'support'], ['Jake Mckelvie', 'support']]);
  const syd = items.find(i => i.title.startsWith('Syd'));
  assert.deepEqual(syd.lineup.performers.map(p => p.name), ['Syd', 'Hojean']);
  assert.equal(syd.time, '20:00');
  const fifi = items.find(i => i.title.startsWith('fifi'));
  assert.deepEqual(fifi.lineup.performers.map(p => p.role), ['headliner', 'support']);
  assert.equal(items.find(i => /Dead 4th/.test(i.title)).status, 'cancelled');
  assert.ok(items.every(i => /^https:\/\/goseethis\.live\/show\/\d+$/.test(i.url)));
});

test('past events are dropped', () => {
  assert.deepEqual(parse(extractShows(html), '2027-01-01').map(i => i.date), ['2027-06-01']);
});
