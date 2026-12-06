// On the Radar: speculative tour intelligence. Never presents a gap as a booking — only as a lead.
import { all, get, run, now, getSetting } from './db.js';
import { todayBoston, addDays, daysBetween, norm } from './util.js';
import { attractionEvents, searchAttraction } from './sources/ticketmaster.js';
import { logChange } from './events.js';

const NE = /^(NY|NJ|PA|CT|RI|NH|VT|ME|QC|ON|MA|DE|MD|DC)$/i;
const NE_CITY = /brooklyn|new york|queens|manhattan|philadelphia|providence|portland|new haven|hartford|montreal|montréal|toronto|burlington|northampton|albany|washington|baltimore/i;

const tmKey = () => process.env.TICKETMASTER_API_KEY || getSetting('ticketmaster_api_key');

/** Artists worth tracking: watchlist + strong-fit artists + seeded tour leads. */
function trackedArtists() {
  const ids = new Set(all('SELECT artist_id FROM watchlist').map(r => r.artist_id));
  for (const r of all("SELECT DISTINCT artist_id FROM radar WHERE dismissed = 0")) ids.add(r.artist_id);
  for (const r of all("SELECT a.id FROM artists a JOIN reference_artists ra ON ra.norm = a.norm WHERE ra.kind IN ('emerging','calibration') AND ra.active = 1")) ids.add(r.id);
  return [...ids].map(id => get('SELECT * FROM artists WHERE id = ?', id)).filter(Boolean);
}

export async function updateRadar() {
  const today = todayBoston();
  const tracked = trackedArtists();
  let fetched = 0;
  if (tmKey()) {
    for (const a of tracked.slice(0, Number(getSetting('radar_max_lookups', 60)))) {
      try {
        let attId = a.tm_attraction_id;
        if (!attId) {
          const hits = (await searchAttraction(a.name)).filter(h => norm(h.name) === a.norm);
          if (hits.length !== 1) continue; // ambiguous or not found — don't guess
          attId = hits[0].id; run('UPDATE artists SET tm_attraction_id = ? WHERE id = ?', attId, a.id);
        }
        for (const d of await attractionEvents(attId)) {
          run(`INSERT INTO tour_dates (artist_id, date, city, region, country, venue, source, url, billing, with_artists, seen_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)
               ON CONFLICT(artist_id, date, city, source) DO UPDATE SET seen_at = excluded.seen_at, with_artists = excluded.with_artists`,
            a.id, d.date, d.city, d.region, d.country, d.venue, 'ticketmaster', d.url, d.billing, JSON.stringify(d.with_artists), now());
        }
        fetched++;
      } catch { /* one artist failing never stops the scan */ }
    }
  }
  let leads = 0, alerts = 0;
  for (const a of tracked) {
    const dates = all('SELECT * FROM tour_dates WHERE artist_id = ? AND date >= ? ORDER BY date', a.id, today);
    const boston = all(`SELECT e.* FROM events e JOIN event_performers ep ON ep.event_id = e.id WHERE ep.artist_id = ? AND e.date >= ?`, a.id, today);
    // Watchlist alert when a Boston date appears.
    const w = get('SELECT * FROM watchlist WHERE artist_id = ?', a.id);
    if (w && boston.length) {
      for (const e of boston) {
        const exists = get("SELECT id FROM radar WHERE artist_id = ? AND kind = 'boston_announced' AND window_start = ?", a.id, e.date);
        if (!exists) { run(`INSERT INTO radar (artist_id, kind, window_start, detail, first_seen_at, last_seen_at) VALUES (?,?,?,?,?,?)`, a.id, 'boston_announced', e.date, JSON.stringify({ event_id: e.id, venue: e.venue_raw, title: e.title }), now(), now()); logChange(e.id, 'watchlist', `Watchlisted artist ${a.name} announced in Boston`); alerts++; }
      }
    }
    const ne = dates.filter(d => (NE.test(d.region || '') || NE_CITY.test(d.city || '')) && !/boston|cambridge|somerville|allston/i.test(d.city || ''));
    if (!ne.length) continue;
    // Group North-East dates into runs (dates within 10 days of each other).
    const runs = []; let cur = [];
    for (const d of ne) { if (cur.length && daysBetween(cur[cur.length - 1].date, d.date) > 10) { runs.push(cur); cur = []; } cur.push(d); }
    if (cur.length) runs.push(cur);
    for (const r of runs) {
      const start = addDays(r[0].date, -4), end = addDays(r[r.length - 1].date, 4);
      if (boston.some(e => e.date >= start && e.date <= end)) continue; // Boston already announced in this run
      const sorted = [...dates].sort((x, y) => x.date.localeCompare(y.date));
      const gaps = [];
      for (let i = 1; i < sorted.length; i++) {
        const g = daysBetween(sorted[i - 1].date, sorted[i].date);
        if (g >= 2 && sorted[i - 1].date >= start && sorted[i].date <= end) gaps.push(`${sorted[i - 1].city} ${sorted[i - 1].date} → ${sorted[i].city} ${sorted[i].date} (${g - 1} open day${g > 2 ? 's' : ''})`);
      }
      run(`INSERT INTO radar (artist_id, kind, window_start, window_end, detail, first_seen_at, last_seen_at) VALUES (?,?,?,?,?,?,?)
           ON CONFLICT(artist_id, kind, window_start) DO UPDATE SET window_end = excluded.window_end, detail = excluded.detail, last_seen_at = excluded.last_seen_at`,
        a.id, gaps.length ? 'itinerary_gap' : 'northeast_dates', start, end,
        JSON.stringify({ cities: r.map(d => `${d.city} ${d.date}`), gaps, sources: [...new Set(r.map(d => d.source))], note: 'Speculative: no Boston date announced in this run. A gap does not mean a show will be added.' }), now(), now());
      leads++;
    }
  }
  return `Radar: ${tracked.length} artists tracked${fetched ? `, ${fetched} itineraries fetched` : ''}, ${leads} North-East leads, ${alerts} watchlist alerts`;
}
