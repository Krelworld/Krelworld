import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import adapter, { parse } from '../server/sources/armory_ics.js';
import { parseIcs, icsDateTime } from '../server/sources/ics.js';

const ics = fs.readFileSync(new URL('./fixtures/armory_events.ics', import.meta.url), 'utf8');

test('adapter shape', () => { assert.equal(adapter.id, 'armory_ics'); assert.equal(typeof adapter.fetch, 'function'); });

test('iCal reader unfolds lines and converts UTC to Boston time', () => {
  assert.equal(parseIcs(ics).length, 8);
  assert.deepEqual(icsDateTime({ value: '20261207T010000Z', params: {} }), { date: '2026-12-06', time: '20:00' });
  assert.deepEqual(icsDateTime({ value: '20261230', params: { VALUE: 'DATE' } }), { date: '2026-12-30', time: null });
});

test('Armory feed → listings with presenter, room and kind', () => {
  const items = parse(ics, '2026-12-06');
  assert.equal(items.length, 8);
  assert.ok(items.every(i => i.venue_raw === 'Arts at the Armory'));
  const blais = items.find(i => /Jean-Michel Blais/.test(i.title));
  assert.equal(blais.date, '2027-01-16'); assert.equal(blais.time, '19:00');
  assert.equal(blais.lineup.performers[0].name, 'Jean-Michel Blais');
  assert.match(blais.promoter_raw, /Bowery/);
  assert.equal(blais.kind, 'music');
  assert.equal(blais.extra.room, 'Performance Hall');
  assert.doesNotMatch(blais.lineup_text, /fbq|getTixButton/);
  assert.equal(items.find(i => /Flea/.test(i.title)).kind, 'non_music');
  assert.equal(items.find(i => /Valencia Grace/.test(i.title)).promoter_raw, 'MassConcerts');
});

test('past events are dropped', () => {
  assert.ok(parse(ics, '2027-01-01').every(i => i.date >= '2027-01-01'));
});
