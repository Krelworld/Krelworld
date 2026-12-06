// CSV exports and a portable database backup. Scraped text is untrusted, so CSV cells that a spreadsheet
// would treat as a formula (=, +, -, @, tab, CR) are prefixed with an apostrophe.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import { all, db } from './db.js';
import { todayBoston } from './util.js';

const cell = v => {
  if (v == null) return '';
  let s = typeof v === 'object' ? JSON.stringify(v) : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export function toCsv(rows, cols) {
  return '﻿' + [cols.map(c => cell(c[0])).join(','), ...rows.map(r => cols.map(([, f]) => cell(typeof f === 'function' ? f(r) : r[f])).join(','))].join('\r\n') + '\r\n';
}

const EXPORTS = {
  events: () => [all(`SELECT e.*, v.name venue_name, p.name promoter_name,
      (SELECT a.name FROM event_performers ep JOIN artists a ON a.id = ep.artist_id WHERE ep.event_id = e.id AND ep.removed = 0 AND ep.role IN ('headliner','co_headliner') ORDER BY ep.billing_order LIMIT 1) headliner,
      (SELECT group_concat(a.name, '; ') FROM event_performers ep JOIN artists a ON a.id = ep.artist_id WHERE ep.event_id = e.id AND ep.removed = 0) lineup
      FROM events e LEFT JOIN venues v ON v.slug = e.venue_slug LEFT JOIN promoters p ON p.slug = e.promoter_slug ORDER BY e.date`), [
    ['id', 'id'], ['date', 'date'], ['time', 'time'], ['venue', r => r.venue_name || r.venue_raw], ['title', 'title'], ['headliner', 'headliner'], ['lineup', 'lineup'],
    ['category', 'category'], ['eligibility', r => r.eligibility?.status], ['lineup_status', 'lineup_status'], ['status', 'status'],
    ['stars', r => r.scores?.stars], ['score', r => r.scores?.overall], ['unrated', r => r.scores?.provisional ? 'yes' : ''], ['musical_fit', r => r.scores?.music], ['booking_potential', r => r.scores?.booking],
    ['promoter', r => r.promoter_name || r.promoter_raw], ['pipeline', 'pipeline'], ['dismissed', r => r.dismissed ? 'yes' : ''],
    ['first_discovered', 'first_discovered_at'], ['first_announced', 'first_announced_at'], ['ticket_url', r => (r.ticket_urls || [])[0]], ['notes', 'notes']]],
  artists: () => [all('SELECT * FROM artists ORDER BY name'), [
    ['id', 'id'], ['name', 'name'], ['country', 'country'], ['base', 'base'], ['locality', 'locality'], ['identity_confidence', 'identity_confidence'],
    ['instagram', r => r.links?.instagram], ['instagram_status', 'instagram_status'], ['spotify', r => r.links?.spotify], ['bandcamp', r => r.links?.bandcamp], ['website', r => r.links?.website],
    ['tags', r => [...new Set((r.tags || []).map(t => t.tag || t))].slice(0, 8).join('; ')],
    ['agents', r => (r.agents || []).map(c => [c.name, c.agency, c.status].filter(Boolean).join(' / ')).join('; ')],
    ['management', r => (r.management || []).map(c => [c.name, c.company, c.status].filter(Boolean).join(' / ')).join('; ')],
    ['research_confidence', 'research_confidence'], ['last_researched', 'last_researched_at']]],
  contacts: () => [all('SELECT c.*, a.name artist_name FROM contacts c LEFT JOIN artists a ON a.id = c.artist_id ORDER BY c.org, c.name'), [
    ['id', 'id'], ['name', 'name'], ['title', 'title'], ['role', 'role'], ['organisation', 'org'], ['promoter', 'promoter_slug'], ['venues', r => (r.venue_slugs || []).join('; ')],
    ['artist', 'artist_name'], ['territory', 'territory'], ['email', 'email'], ['phone', 'phone'], ['url', 'url'], ['status', 'status'], ['active', 'active'],
    ['relationship', 'relationship'], ['source', r => typeof r.source_url === 'object' && r.source_url ? r.source_url.url : r.source_url], ['verified', 'verified_at'], ['notes', 'notes']]],
  outreach: () => [all('SELECT o.*, e.title event_title, e.date event_date FROM outreach o LEFT JOIN events e ON e.id = o.event_id ORDER BY o.sent_at'), [
    ['id', 'id'], ['sent', 'sent_at'], ['show', 'event_title'], ['show_date', 'event_date'], ['to', 'to_name'], ['email', 'to_email'], ['organisation', 'org'], ['role', 'role'],
    ['template', 'template'], ['status', 'status'], ['follow_up_due', 'follow_up_at'], ['follow_ups_sent', 'follow_up_count'], ['response', 'response'], ['outcome', 'outcome'], ['notes', 'notes']]],
  band_dates: () => [all('SELECT * FROM band_dates ORDER BY date'), [
    ['id', 'id'], ['kind', 'kind'], ['date', 'date'], ['end_date', 'end_date'], ['time', 'time'], ['title', 'title'], ['venue', 'venue'], ['who', 'who'],
    ['excludes_shows', r => r.blocks ? 'yes' : ''], ['notes', 'notes']]],
  contact_log: () => [all('SELECT l.*, v.name venue_name FROM contact_log l LEFT JOIN venues v ON v.slug = l.venue_slug ORDER BY l.date'), [
    ['id', 'id'], ['date', 'date'], ['venue', 'venue_name'], ['person', 'person'], ['organisation', 'org'], ['what', r => (r.kinds || []).join('; ')], ['notes', 'summary'], ['follow_up', 'follow_up_at']]],
  press_contacts: () => [all('SELECT * FROM press_contacts ORDER BY lower(coalesce(outlet, name, email))'), [
    ['id', 'id'], ['name', 'name'], ['email', 'email'], ['outlet', 'outlet'], ['role', 'role'], ['covers', 'beat'], ['location', 'location'], ['url', 'url'],
    ['tags', r => (r.tags || []).join('; ')], ['coverage', r => (r.coverage || []).map(c => [c.title, c.url].filter(Boolean).join(' ')).join('; ')],
    ['first_contact', 'first_contact_at'], ['last_contact', 'last_contact_at'], ['sent', 'sent'], ['received', 'received'], ['active', 'active'], ['notes', 'notes']]],
  press_outreach: () => [all('SELECT p.*, r.title release FROM press_outreach p LEFT JOIN press_releases r ON r.id = p.release_id ORDER BY p.sent_at'), [
    ['id', 'id'], ['sent', 'sent_at'], ['release', 'release'], ['to', 'to_name'], ['email', 'to_email'], ['outlet', 'outlet'], ['template', 'template'], ['status', 'status'],
    ['follow_up_due', 'follow_up_at'], ['coverage', 'coverage_url'], ['subject', 'subject'], ['notes', 'notes']]],
};
export const EXPORT_KINDS = Object.keys(EXPORTS);

export function exportCsv(kind) {
  const f = EXPORTS[kind]; if (!f) throw Object.assign(new Error('Unknown export'), { status: 404 });
  const [rows, cols] = f();
  return { __raw: toCsv(rows, cols), type: 'text/csv; charset=utf-8', filename: `support-slot-${kind}-${todayBoston()}.csv` };
}

/** A consistent copy of the whole database (VACUUM INTO), safe to take while the app is running. */
export function backupDb() {
  const tmp = path.join(os.tmpdir(), `support-slot-backup-${crypto.randomBytes(6).toString('hex')}.db`);
  try {
    db().exec(`VACUUM INTO '${tmp.replace(/'/g, "''")}'`);
    return { __raw: fs.readFileSync(tmp), type: 'application/vnd.sqlite3', filename: `support-slot-${todayBoston()}.db` };
  } finally { fs.rmSync(tmp, { force: true }); }
}
