import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { freshDb, future } from './helpers.js';
import { previewFromText, previewFromHtml, checkImportUrl, saveManualGig } from '../server/importer.js';
import { get, all } from '../server/db.js';
import { ingestListing } from '../server/events.js';

freshDb();
// Fictional acts throughout (demonstration data).

test('pasted description → date, show time, venue, presenter and lineup with local hint', () => {
  const p = previewFromText("Get To The Gig presents\nGlass Harbor\nwith Pale Ribbons and Boston's own Static Oranges\nSaturday, March 13 · The Rockwell\nDoors 7pm / Show 8pm\nTickets link in bio", {});
  assert.match(p.date, /^\d{4}-03-13$/);
  assert.equal(p.time, '20:00');
  assert.equal(p.venue_slug, 'the-rockwell');
  assert.equal(p.promoter_raw, 'Get To The Gig');
  assert.deepEqual(p.performers.map(x => x.name), ['Glass Harbor', 'Pale Ribbons', 'Static Oranges']);
  assert.equal(p.performers[2].locality_hint, 'local');
  assert.equal(p.warnings.length, 0);
});

test('missing facts are flagged, not guessed', () => {
  const p = previewFromText('Some band night, details soon');
  assert.equal(p.date, null);
  assert.ok(p.warnings.includes('No date found'));
  assert.ok(p.warnings.some(w => /Venue not recognised/.test(w)));
});

test('import URLs: only public http(s) pages; Instagram refused', () => {
  for (const bad of ['file:///etc/passwd', 'http://localhost:8787/', 'http://127.0.0.1/', 'http://192.168.1.4/', 'http://169.254.169.254/latest', 'https://www.instagram.com/p/abc/', 'not a url'])
    assert.throws(() => checkImportUrl(bad), bad);
  assert.equal(checkImportUrl('https://example.com/gig'), 'https://example.com/gig');
});

test('a page with schema.org Event data yields structured candidates', () => {
  const html = `<html><head><meta property="og:site_name" content="Example"><script type="application/ld+json">${JSON.stringify({ '@type': 'MusicEvent', name: 'Glass Harbor', startDate: `${future(30)}T20:00`, location: { name: 'The Rockwell' }, performer: [{ name: 'Glass Harbor' }, { name: 'Pale Ribbons' }], url: 'https://example.com/e/1' })}</script></head></html>`;
  const r = previewFromHtml(html, 'https://example.com/e/1');
  assert.match(r.method, /structured/);
  assert.equal(r.candidates[0].venue_slug, 'the-rockwell');
  assert.deepEqual(r.candidates[0].performers.map(p => p.name), ['Glass Harbor', 'Pale Ribbons']);
});

test('a manual gig is saved as band-supplied and survives other sources listing it', () => {
  const date = future(140);
  const r = saveManualGig({ title: 'Glass Harbor', date, time: '20:00', venue_slug: 'sonia', performers: [{ name: 'Glass Harbor', role: 'headliner' }, { name: 'Static Oranges', role: 'support' }], how: 'typed in' });
  assert.ok(r.created);
  const src = get("SELECT * FROM event_sources WHERE event_id = ? AND source = 'manual'", r.event_id);
  assert.ok(src.extra.manual);
  assert.equal(all('SELECT * FROM event_performers WHERE event_id = ? AND manual = 1', r.event_id).length, 2);
  // A later listing of the same show merges into it rather than duplicating it.
  const again = ingestListing('g2g', { source_event_id: 'x1', title: 'Glass Harbor', venue_raw: 'Sonia', date, time: '20:00', lineup: { performers: [{ name: 'Glass Harbor', role: 'headliner' }] }, status: 'scheduled', kind: 'music', extra: {} });
  assert.equal(again.eventId, r.event_id);
  assert.equal(all('SELECT * FROM event_performers WHERE event_id = ? AND removed = 0', r.event_id).length, 2);
  assert.throws(() => saveManualGig({ title: 'x', venue_slug: 'sonia' }), /date/i);
});
