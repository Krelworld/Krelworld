import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { freshDb, future } from './helpers.js';
import { ingestListing, markMissing } from '../server/events.js';
import { extractLineup } from '../server/lineup.js';
import { all, get } from '../server/db.js';
import { captionLineup } from '../server/instagram.js';
import { parseDetail } from '../server/sources/middle_east_ticketweb.js';

freshDb();
const date = future(50);
const listing = (id, title, venue, extra = {}) => ({ source_event_id: id, url: `https://example.org/${id}`, title, venue_raw: venue, date, time: '20:00', lineup: extractLineup({ title }), lineup_text: title, status: 'scheduled', kind: 'music', extra, ...extra });

test('the same show from two sources becomes one canonical event with both sources', () => {
  const a = ingestListing('g2g', listing('g1', 'Himalayas w/ Slow Fiction', 'The Rockwell'));
  const b = ingestListing('rockwell', listing('r1', 'HIMALAYAS', 'The Rockwell Somerville'));
  assert.equal(a.eventId, b.eventId);
  assert.equal(all('SELECT * FROM event_sources WHERE event_id = ?', a.eventId).length, 2);
});
test('different shows on the same night at the same venue stay separate', () => {
  const a = ingestListing('g2g', listing('g2', 'Totally Different Band', 'The Rockwell'));
  const b = ingestListing('g2g', listing('g3', 'Another Unrelated Act', 'The Rockwell'));
  assert.notEqual(a.eventId, b.eventId);
});
test('absence from one source is not removal', () => {
  const { eventId } = ingestListing('middle_east', listing('m1', 'Glass Harbor', 'Middle East Upstairs'));
  markMissing('middle_east', new Set(), future(0));
  const ev = get('SELECT * FROM events WHERE id = ?', eventId);
  assert.equal(ev.status, 'scheduled');
  assert.ok(get('SELECT missing_since FROM event_sources WHERE source = ? AND source_event_id = ?', 'middle_east', 'm1').missing_since);
});
test('a support dropped by its source is kept and flagged, never deleted', () => {
  const first = ingestListing('g2g', listing('g9', 'Big Special w/ Today Junior', 'Sonia'));
  ingestListing('g2g', listing('g9', 'Big Special', 'Sonia'));
  assert.equal(all('SELECT * FROM event_performers WHERE event_id = ? AND removed = 0', first.eventId).length, 2);
  assert.ok(all('SELECT * FROM event_changes WHERE event_id = ? AND kind = ?', first.eventId, 'lineup_dropped_by_source').length);
});
test('Instagram caption reader keeps only billed acts and explicit hints', () => {
  const r = captionLineup("JUST ANNOUNCED\nPom Poko (@pompokoband) + Boston's own Viruette\nThursday 3/12 at The Rockwell\nTickets link in bio");
  assert.deepEqual(r.performers.map(p => p.name), ['Pom Poko', 'Viruette']);
  assert.equal(r.performers[0].instagram_handle, 'pompokoband');
  assert.equal(r.performers[1].locality_hint, 'local');
});
test('TicketWeb event page JSON-LD parser', () => {
  const d = parseDetail(fs.readFileSync(new URL('./fixtures/ticketweb_event.html', import.meta.url), 'utf8'));
  assert.deepEqual(d.performers, ['Glass Harbor', 'Pale Ribbons', 'Static Oranges']);
  assert.match(d.description, /Manchester, UK/);
});
