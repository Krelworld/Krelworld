import test from 'node:test';
import assert from 'node:assert/strict';
import { freshDb, makeEvent, future } from './helpers.js';
import { get } from '../server/db.js';
import { evaluate } from '../server/pipeline.js';
import { match } from '../server/api.js';
import { bandIndex, warningsFor, toIcs } from '../server/bandcal.js';

freshDb();
const call = (method, path, body = {}, q = new URLSearchParams()) => { const m = match(method, path); return m.fn({ params: m.params, body, q }); };
// Fictional acts (demonstration data).

test('booking on the same date is a clash; nearby local gig triggers a spacing warning', () => {
  const d = future(60);
  call('POST', '/api/band-dates', { kind: 'booking', date: d, title: 'Album show', venue: 'Somewhere' });
  const w = warningsFor(d);
  assert.ok(w.some(x => x.kind === 'booking' && x.level === 'conflict'));
  const near = warningsFor(future(64));
  assert.ok(near.some(x => x.kind === 'spacing' && /4 days/.test(x.text)));
  assert.equal(warningsFor(future(80)).length, 0);
});

test('spacing guide is configurable and 0 switches it off', () => {
  call('PATCH', '/api/settings', { spacing_days: 0 });
  assert.ok(!warningsFor(future(64)).some(x => x.kind === 'spacing'));
  call('PATCH', '/api/settings', { spacing_days: 10 });
});

test('member unavailability warns; whole-band "exclude" removes shows from eligibility', () => {
  const d1 = future(90), d2 = future(95);
  const a = makeEvent({ venue: 'the-rockwell', date: d1, performers: [{ name: 'Glass Harbor', locality: 'touring' }] });
  const b = makeEvent({ venue: 'the-rockwell', date: d2, performers: [{ name: 'Pale Ribbons', locality: 'touring' }] });
  call('POST', '/api/band-dates', { kind: 'unavailable', date: d1, who: 'Drummer', blocks: false });
  call('POST', '/api/band-dates', { kind: 'unavailable', date: d2, end_date: future(97), title: 'Holiday', blocks: true });
  assert.equal(get('SELECT eligibility FROM events WHERE id = ?', a).eligibility.status, 'eligible');
  assert.ok(warningsFor(d1).some(x => x.kind === 'unavailable' && x.level === 'conflict'));
  const eb = get('SELECT eligibility FROM events WHERE id = ?', b).eligibility;
  assert.equal(eb.status, 'excluded');
  assert.ok(eb.reasons.some(r => /Viruette unavailable/.test(r)));
});

test('event list filters: hide or show band-date clashes', () => {
  const all = call('GET', '/api/events', {}, new URLSearchParams('list=all'));
  const hide = call('GET', '/api/events', {}, new URLSearchParams('list=all&blackout=hide'));
  const only = call('GET', '/api/events', {}, new URLSearchParams('list=all&blackout=only'));
  assert.equal(hide.total + only.total, all.total);
  assert.ok(only.total >= 1);
});

test('ICS export is valid all-day iCalendar with escaped text', () => {
  const ics = toIcs({ bandDates: [{ id: 1, kind: 'booking', date: '2027-03-01', title: 'Show, with; commas' }], events: [{ id: 9, date: '2027-03-05', title: 'Glass Harbor', venue: 'Sonia', pipeline_label: 'Shortlisted' }] });
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /DTSTART;VALUE=DATE:20270301\r\nDTEND;VALUE=DATE:20270302/);
  assert.match(ics, /SUMMARY:Viruette gig: Show\\, with\; commas/);
  assert.match(ics, /\[Shortlisted\] Glass Harbor — Sonia/);
  assert.match(ics, /END:VCALENDAR\r\n$/);
  const r = call('GET', '/api/calendar.ics');
  assert.match(r.__raw, /BEGIN:VCALENDAR/);
});

test('legacy profile blackout dates migrate into the band calendar', async () => {
  const { setSetting, getSetting, useDb, db, all } = await import('../server/db.js');
  setSetting('profile', { ...getSetting('profile'), availability: { blackout: [{ from: future(200), to: future(201), note: 'Old blackout' }] } });
  useDb(db());
  assert.equal(getSetting('profile').availability.blackout.length, 0);
  assert.ok(all("SELECT * FROM band_dates WHERE title = 'Old blackout' AND blocks = 1").length === 1);
});

test('more §21 filters and sorts run', () => {
  for (const qs of ['sort=updated', 'sort=venue', 'sort=uk', 'country=GB', 'contact=uncontacted', 'has_agent=1', 'has_mgmt=1', 'ig_review=1', 'genre=rock', 'min_confidence=50', 'new_days=7', 'category=moonshot'])
    assert.ok(Array.isArray(call('GET', '/api/events', {}, new URLSearchParams('list=all&' + qs)).items), qs);
});
