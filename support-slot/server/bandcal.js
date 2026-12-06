// Viruette's own calendar: bookings, rehearsals and unavailability, and the warnings they raise
// for opportunities. Conflicts warn; only "whole band unavailable — exclude" dates (and the legacy
// profile blackout list) remove shows from the active lists.
import { all, getSetting } from './db.js';
import { addDays, daysBetween } from './util.js';

const inRange = (d, b) => d >= b.date && d <= (b.end_date || b.date);
const span = b => `${b.date}${b.end_date && b.end_date !== b.date ? ' → ' + b.end_date : ''}`;

export function bandIndex() {
  const rows = all('SELECT * FROM band_dates ORDER BY date');
  const legacy = (getSetting('profile', {})?.availability?.blackout || []).filter(b => b.from)
    .map((b, i) => ({ id: `legacy-${i}`, kind: 'unavailable', date: b.from, end_date: b.to || b.from, title: b.note || 'Blackout', blocks: 1, legacy: true }));
  const booked = all("SELECT e.id, e.date, e.title, e.venue_slug, e.pipeline FROM events e WHERE e.pipeline IN ('booked','provisional')");
  return { dates: [...rows, ...legacy], booked, spacing: Number(getSetting('spacing_days', 10)) || 0 };
}

/** The hard block (if any) for a date: shows on it are excluded. */
export function blockFor(date, idx = bandIndex()) {
  return idx.dates.find(b => b.kind === 'unavailable' && b.blocks && inRange(date, b)) || null;
}

/** Warnings for playing a show on `date` (eventId excluded from its own spacing check). */
export function warningsFor(date, eventId = null, idx = bandIndex()) {
  const out = [];
  for (const b of idx.dates) {
    if (!inRange(date, b)) continue;
    if (b.kind === 'booking') out.push({ level: 'conflict', kind: 'booking', text: `Viruette already booked: ${b.title || 'gig'}${b.venue ? ' at ' + b.venue : ''}` });
    else if (b.kind === 'unavailable') out.push({ level: b.blocks ? 'block' : 'conflict', kind: 'unavailable', text: `${b.who ? b.who + ' unavailable' : 'Band unavailable'} (${span(b)}${b.title ? ': ' + b.title : ''})` });
    else if (b.kind === 'rehearsal') out.push({ level: 'info', kind: 'rehearsal', text: `Rehearsal that day${b.time ? ' at ' + b.time : ''}` });
  }
  for (const e of idx.booked) if (e.id !== eventId && e.date === date) out.push({ level: 'conflict', kind: 'booking', text: `Already ${e.pipeline === 'booked' ? 'booked' : 'provisionally offered'}: ${e.title}` });
  if (idx.spacing > 0) {
    const near = [
      ...idx.dates.filter(b => b.kind === 'booking' && b.local !== 0).map(b => ({ date: b.date, what: b.title || b.venue || 'gig' })),
      ...idx.booked.filter(e => e.id !== eventId).map(e => ({ date: e.date, what: e.title })),
    ].filter(x => x.date !== date && Math.abs(daysBetween(x.date, date)) < idx.spacing);
    for (const x of near) out.push({ level: 'warn', kind: 'spacing', text: `${Math.abs(daysBetween(x.date, date))} days from your ${x.what} gig (${x.date}) — spacing guide is ${idx.spacing} days` });
  }
  return out;
}

const esc = s => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const fold = l => { const out = []; let s = l; while (Buffer.byteLength(s) > 74) { let n = 74; while (Buffer.byteLength(s.slice(0, n)) > 74) n--; out.push(s.slice(0, n)); s = ' ' + s.slice(n); } out.push(s); return out.join('\r\n'); };
const ymd = d => d.replace(/-/g, '');
const stamp = () => new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');

/** iCalendar export: band dates plus tracked shows (all-day, so no time-zone ambiguity). */
export function toIcs({ bandDates = [], events = [], name = 'Support Slot — Viruette' }) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Support Slot//Viruette//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${esc(name)}`];
  const add = (uid, date, end, summary, desc, url) => {
    L.push('BEGIN:VEVENT', `UID:${uid}@support-slot`, `DTSTAMP:${stamp()}`, `DTSTART;VALUE=DATE:${ymd(date)}`, `DTEND;VALUE=DATE:${ymd(addDays(end || date, 1))}`, fold(`SUMMARY:${esc(summary)}`));
    if (desc) L.push(fold(`DESCRIPTION:${esc(desc)}`)); if (url) L.push(fold(`URL:${url}`));
    L.push('END:VEVENT');
  };
  const KIND = { booking: 'Viruette gig', rehearsal: 'Rehearsal', unavailable: 'Unavailable' };
  for (const b of bandDates) add(`band-${b.id}`, b.date, b.end_date, `${KIND[b.kind] || b.kind}${b.title ? ': ' + b.title : ''}${b.who ? ' (' + b.who + ')' : ''}`, [b.venue, b.time, b.notes].filter(Boolean).join(' · '));
  for (const e of events) add(`event-${e.id}`, e.date, null, `${e.pipeline_label ? '[' + e.pipeline_label + '] ' : ''}${e.title} — ${e.venue}`, e.description || '', e.url);
  L.push('END:VCALENDAR');
  return L.join('\r\n') + '\r\n';
}
