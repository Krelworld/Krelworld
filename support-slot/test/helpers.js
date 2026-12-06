// Test helpers: a fresh in-memory database with the real seed data.
import { memoryDb, run, get, insert, now } from '../server/db.js';
import { seed } from '../server/seed.js';
import { resetIndexes } from '../server/resolve.js';
import { resetScoringCache } from '../server/scoring.js';
import { todayBoston, addDays } from '../server/util.js';

export function freshDb() {
  memoryDb(); seed(); resetIndexes(); resetScoringCache();
}
export const future = (n = 40) => addDays(todayBoston(), n);

let seq = 0;
/** Ingest-free event builder: venue slug + performers [{name, role, locality, country}] */
export function makeEvent({ venue = 'the-rockwell', title, date = future(), performers = [], promoter = null, status = 'scheduled', kind = 'music', supportTBA = false }) {
  const id = insert('events', { venue_slug: venue, venue_raw: venue, date, title: title || performers[0]?.name || 'Show', status, kind, promoter_slug: promoter, first_discovered_at: now(), updated_at: now() });
  insert('event_sources', { event_id: id, source: 'test', source_event_id: String(++seq), title, date, extra: { supportTBA }, first_seen_at: now(), last_seen_at: now() });
  performers.forEach((p, i) => {
    let a = get('SELECT * FROM artists WHERE norm = ?', p.name.toLowerCase());
    const aid = a ? a.id : insert('artists', { name: p.name, norm: p.name.toLowerCase(), created_at: now(), locality: 'unknown' });
    if (p.locality) run('UPDATE artists SET manual = ?, locality = ? WHERE id = ?', JSON.stringify({ locality: p.locality }), p.locality, aid);
    if (p.country) run('UPDATE artists SET country = ? WHERE id = ?', p.country, aid);
    if (p.tags) run('UPDATE artists SET tags = ? WHERE id = ?', JSON.stringify(p.tags.map(t => ({ tag: t, weight: 1, source: 'test' }))), aid);
    insert('event_performers', { event_id: id, artist_id: aid, role: p.role || (i === 0 ? 'headliner' : 'support'), billing_order: i, evidence: [] });
  });
  return id;
}
