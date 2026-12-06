// Canonical event database: consolidates listings from many sources into one record per gig,
// keeping every source URL and per-performer evidence. Absence from one source never removes a
// performer; disappearances are logged as possible changes for review.
import { get, all, insert, update, run, now, tx } from './db.js';
import { norm, jaccard, tokens } from './util.js';
import { resolveVenue, resolvePromoters } from './resolve.js';
import { findOrCreateArtist, findArtist, mergeLinks, addEvidence, textLocalityHints, isBostonArea } from './artists.js';

const ROLE_RANK = { headliner: 4, co_headliner: 3, special_guest: 2, support: 1, additional: 0 };

export function logChange(eventId, kind, detail) {
  insert('event_changes', { event_id: eventId, at: now(), kind, detail: typeof detail === 'string' ? detail : JSON.stringify(detail) });
}

function perfNames(listing) { return new Set((listing.lineup?.performers || []).map(p => norm(p.name))); }

function ticketIds(urls) {
  return new Set((urls || []).filter(Boolean).map(u => {
    const m = String(u).match(/ticketmaster\.com\/(?:[^/]+\/)?event\/([A-Z0-9]{10,})|ticketweb\.com\/event\/[^/]+\/(\d+)|axs\.com\/events\/(\d+)|tixr\.com\/groups\/[^/]+\/events\/[^/?]*?-(\d+)|etix\.com\/ticket\/p\/(\d+)|dice\.fm\/event\/([a-z0-9-]+)|eventbrite\.com\/e\/[^?]*-(\d{8,})/i);
    return m ? m.slice(1).find(Boolean) : String(u).split('?')[0].replace(/\/$/, '');
  }));
}

/** Score how likely an existing event is the same gig as a listing (0..1). */
export function matchScore(ev, listing, evPerformers) {
  let s = 0;
  const tA = tokens(ev.title), tB = tokens(listing.title);
  s = Math.max(s, jaccard(tA, tB));
  const lp = perfNames(listing);
  if (lp.size && evPerformers.size) {
    let hit = 0; for (const n of lp) if (evPerformers.has(n)) hit++;
    const headliner = norm(listing.lineup?.performers?.[0]?.name || '');
    if (headliner && evPerformers.has(headliner)) s = Math.max(s, 0.85);
    s = Math.max(s, hit / Math.min(lp.size, evPerformers.size) * 0.9);
  }
  const ids = ticketIds(ev.ticket_urls || []); const lid = ticketIds([listing.ticket_url, listing.url]);
  for (const x of lid) if (ids.has(x)) s = 1;
  // Different start times by >2h on the same night strongly suggests early/late shows.
  if (ev.time && listing.time) {
    const d = Math.abs((+ev.time.slice(0, 2) * 60 + +ev.time.slice(3, 5)) - (+listing.time.slice(0, 2) * 60 + +listing.time.slice(3, 5)));
    if (d > 120) s *= 0.5;
  }
  return s;
}

function eventPerformerNames(eventId) {
  return new Set(all('SELECT a.norm, a.aliases FROM event_performers ep JOIN artists a ON a.id = ep.artist_id WHERE ep.event_id = ? AND ep.removed = 0', eventId)
    .flatMap(r => [r.norm, ...(r.aliases || []).map(norm)]));
}

function findCanonical(listing, venueSlug) {
  const cands = venueSlug
    ? all('SELECT * FROM events WHERE venue_slug = ? AND date = ?', venueSlug, listing.date)
    : all('SELECT * FROM events WHERE venue_slug IS NULL AND date = ?', listing.date).filter(e => norm(e.venue_raw) === norm(listing.venue_raw));
  let best = null, bestScore = 0;
  for (const ev of cands) {
    const sc = matchScore(ev, listing, eventPerformerNames(ev.id));
    if (sc > bestScore) { best = ev; bestScore = sc; }
  }
  // A single music listing on a night at a small room is very likely the same show even if titled differently.
  if (best && bestScore >= 0.45) return best;
  if (cands.length === 1 && bestScore >= 0.25) return cands[0];
  return null;
}

/**
 * Ingest one normalised listing from a source adapter.
 * @returns {{eventId:number|null, created:boolean}}
 */
export function ingestListing(sourceId, listing, { sourceName, eventId = null } = {}) {
  const ts = now();
  const venueSlug = resolveVenue(listing.venue_raw);
  const existingSrc = get('SELECT * FROM event_sources WHERE source = ? AND source_event_id = ?', sourceId, String(listing.source_event_id));
  const srcRow = {
    source: sourceId, source_event_id: String(listing.source_event_id), url: listing.url, title: listing.title, venue_raw: listing.venue_raw,
    date: listing.date, time: listing.time, lineup: listing.lineup?.performers || [], lineup_text: listing.lineup_text, promoter_raw: listing.promoter_raw,
    status: listing.status, image: listing.image, ticket_url: listing.ticket_url, announced_at: listing.announced_at || null,
    extra: { ...(listing.extra || {}), supportTBA: !!listing.lineup?.supportTBA, tour: listing.lineup?.tour || null, presenter: listing.lineup?.presenter || null, kind: listing.kind },
    last_seen_at: ts, missing_since: null,
  };

  // eventId: evidence the user attached to a specific show (a confirmed post or poster) — never re-matched.
  let ev = eventId ? get('SELECT * FROM events WHERE id = ?', eventId) : existingSrc?.event_id ? get('SELECT * FROM events WHERE id = ?', existingSrc.event_id) : null;
  // Date/venue moved at the source → treat as reschedule of the same event.
  if (ev && !eventId && (ev.date !== listing.date || (venueSlug && ev.venue_slug !== venueSlug))) {
    logChange(ev.id, 'date', `${sourceName || sourceId}: ${ev.date}${ev.venue_slug ? ' @' + ev.venue_slug : ''} → ${listing.date}${venueSlug ? ' @' + venueSlug : ''}`);
    update('events', ev.id, { date: listing.date, venue_slug: venueSlug || ev.venue_slug, status: 'rescheduled' });
    ev = get('SELECT * FROM events WHERE id = ?', ev.id);
  }
  let created = false;
  if (!ev) ev = findCanonical(listing, venueSlug);
  if (!ev) {
    const id = insert('events', {
      venue_slug: venueSlug, venue_raw: listing.venue_raw, room: listing.venue_raw, date: listing.date, time: listing.time, title: listing.title,
      status: listing.status || 'scheduled', image: listing.image, ticket_urls: [listing.ticket_url || listing.url].filter(Boolean),
      tour_name: listing.lineup?.tour || null, kind: listing.kind || 'music', pipeline: 'discovered',
      first_discovered_at: ts, first_announced_at: listing.announced_at || null, last_verified_at: ts, updated_at: ts,
    });
    ev = get('SELECT * FROM events WHERE id = ?', id);
    created = true;
    logChange(id, 'discovered', `${sourceName || sourceId}: ${listing.title}`);
  }

  if (existingSrc) {
    // Detect performers dropped by this same source since last time (possible removal — never auto-delete).
    const prev = new Set((existingSrc.lineup || []).map(p => norm(p.name)));
    const cur = perfNames(listing);
    const dropped = [...prev].filter(n => !cur.has(n));
    if (dropped.length) logChange(ev.id, 'lineup_dropped_by_source', `${sourceName || sourceId} no longer lists: ${(existingSrc.lineup || []).filter(p => dropped.includes(norm(p.name))).map(p => p.name).join(', ')} (kept on bill pending review)`);
    if (existingSrc.status !== listing.status && listing.status) logChange(ev.id, 'status', `${sourceName || sourceId}: ${existingSrc.status} → ${listing.status}`);
    update('event_sources', existingSrc.id, { ...srcRow, event_id: ev.id });
  } else {
    insert('event_sources', { ...srcRow, event_id: ev.id, first_seen_at: ts });
    if (!created) logChange(ev.id, 'source_added', `Also listed by ${sourceName || sourceId}`);
  }

  mergePerformers(ev.id, listing, sourceId, sourceName);
  consolidate(ev.id);
  return { eventId: ev.id, created };
}

function mergePerformers(eventId, listing, sourceId, sourceName) {
  const perfs = listing.lineup?.performers || [];
  const tmAtts = listing.extra?.attractions || [];
  const spotifyIds = listing.extra?.spotify_artist_ids || [];
  const text = `${listing.lineup_text || ''}\n${listing.extra?.bio || ''}`;
  perfs.forEach((p, i) => {
    const artist = findOrCreateArtist(p.name, { aliases: p.aliases || [] });
    const ev = { source: sourceName || sourceId, url: listing.url, text: p.evidence, role: p.role, at: now() };
    const ex = get('SELECT * FROM event_performers WHERE event_id = ? AND artist_id = ?', eventId, artist.id);
    if (!ex) {
      insert('event_performers', { event_id: eventId, artist_id: artist.id, role: p.role, billing_order: i, evidence: [ev] });
      if (!(get('SELECT count(*) n FROM event_changes WHERE event_id = ? AND kind = ?', eventId, 'discovered').n === 1
        && get('SELECT count(*) n FROM event_sources WHERE event_id = ?', eventId).n === 1 && !get('SELECT id FROM event_sources WHERE event_id = ? AND first_seen_at < ?', eventId, new Date(Date.now() - 60000).toISOString()))) {
        logChange(eventId, 'lineup_added', `${artist.name} (${p.role.replace('_', ' ')}) via ${sourceName || sourceId}`);
        update('events', eventId, { last_lineup_change_at: now() });
      }
    } else {
      const evid = ex.evidence || [];
      if (!evid.some(e => e.source === ev.source)) evid.push(ev);
      const role = ROLE_RANK[p.role] > ROLE_RANK[ex.role] && !ex.manual ? p.role : ex.role;
      if (ROLE_RANK[p.role] !== ROLE_RANK[ex.role] && Math.abs(ROLE_RANK[p.role] - ROLE_RANK[ex.role]) >= 2)
        logChange(eventId, 'lineup_conflict', `${artist.name}: ${ex.role} vs ${p.role} (${sourceName || sourceId})`);
      update('event_performers', ex.id, { evidence: evid.slice(-12), role });
    }
    // Identity hints carried by the listing itself.
    const att = tmAtts.find(a => norm(a.name) === norm(p.name));
    if (att) {
      mergeLinks(artist.id, att.links, 'Ticketmaster attraction (official links)');
      if (!artist.tm_attraction_id) update('artists', artist.id, { tm_attraction_id: att.tm_id });
      const tags = [att.genre, att.subgenre].filter(g => g && !/undefined|other/i.test(g)).map(g => ({ tag: g.toLowerCase(), weight: 0.6, source: 'ticketmaster' }));
      if (tags.length) { const a = get('SELECT tags FROM artists WHERE id = ?', artist.id); const cur = a.tags || []; for (const t of tags) if (!cur.some(c => c.tag === t.tag && c.source === t.source)) cur.push(t); update('artists', artist.id, { tags: cur }); }
    }
    if (spotifyIds.length === 1 && perfs.length === 1 && !artist.spotify_id) {
      update('artists', artist.id, { spotify_id: spotifyIds[0] });
      mergeLinks(artist.id, { spotify: `https://open.spotify.com/artist/${spotifyIds[0]}` }, `${sourceName || sourceId} embedded player`);
    }
    for (const n of p.notes || []) {
      const cc = n.match(/^(uk|ie|us|usa|ca|nz|au|fr|de|se|no|jp)$/i)?.[1]; const from = n.match(/^from (.+)$/i)?.[1];
      if (cc && !/^us/i.test(cc)) addEvidence(artist.id, { kind: 'listing_country', value: 'touring', strength: 0.8, note: `listed as "(${n})"`, source: sourceName || sourceId });
      if (from) addEvidence(artist.id, { kind: 'listing_origin', value: isBostonArea(from) ? 'local' : 'touring', strength: 0.6, note: `listed as "(${n})"`, source: sourceName || sourceId });
    }
    const hint = textLocalityHints(p.name, text);
    if (hint) addEvidence(artist.id, { ...hint, source: sourceName || sourceId });
    if (listing.lineup?.tour && i === 0) addEvidence(artist.id, { kind: 'tour_name', value: 'touring', strength: 0.5, note: `billed with tour name "${listing.lineup.tour}"`, source: sourceName || sourceId });
  });
}

// Re-derive event-level fields from all sources (status, promoter, artwork, links, announcement date).
export function consolidate(eventId) {
  const ev = get('SELECT * FROM events WHERE id = ?', eventId);
  const srcs = all('SELECT * FROM event_sources WHERE event_id = ?', eventId);
  const active = srcs.filter(s => !s.missing_since);
  const statuses = new Set(active.map(s => s.status).filter(Boolean));
  let status = ev.override?.status || (statuses.has('cancelled') ? 'cancelled' : statuses.has('postponed') ? 'postponed' : statuses.has('rescheduled') ? 'rescheduled' : statuses.has('sold_out') ? 'sold_out' : 'scheduled');
  const reviewReasons = new Set((ev.review_reasons || []).filter(r => !r.startsWith('auto:')));
  if (statuses.has('cancelled') && statuses.has('scheduled')) reviewReasons.add('auto:sources disagree on cancellation');
  const promoters = [...new Set(srcs.flatMap(s => resolvePromoters([s.promoter_raw, s.extra?.presenter].filter(Boolean).join(' & '))))];
  const promoterRaw = [...new Set(srcs.map(s => s.extra?.presenter || s.promoter_raw).filter(Boolean))].join(' / ') || null;
  // Venue-official promoter attribution wins over aggregator defaults ("The Bowery Presents" feed default).
  const promoter = ev.override?.promoter_slug || promoters.find(p => p !== 'middle-east' && p !== 'bowery-boston' && p !== 'rockwell') || promoters[0] || null;
  const tickets = [...new Set([...(ev.ticket_urls || []), ...srcs.map(s => s.ticket_url || s.url)].filter(Boolean))];
  const announced = srcs.map(s => s.announced_at).filter(Boolean).sort()[0] || ev.first_announced_at || null;
  const image = ev.image || srcs.map(s => s.image).find(Boolean) || null;
  const kinds = srcs.map(s => s.extra?.kind).filter(Boolean);
  const kind = ev.override?.kind || (kinds.includes('music') ? (kinds.every(k => k === 'music') ? 'music' : kinds.find(k => k !== 'music' && k !== 'unknown') || 'music') : kinds[0] || 'music');
  const tour = ev.tour_name || srcs.map(s => s.extra?.tour).find(Boolean) || null;
  const title = pickTitle(srcs) || ev.title;
  update('events', eventId, {
    status, promoter_slug: promoter, promoter_raw: promoterRaw, ticket_urls: tickets, first_announced_at: announced, image, kind, tour_name: tour, title,
    last_verified_at: now(), updated_at: now(), review_reasons: [...reviewReasons],
  });
  if (ev.promoter_slug !== promoter && promoter) logChange(eventId, 'promoter', ev.promoter_slug ? `Promoter changed: ${ev.promoter_slug} → ${promoter}` : `Promoter identified: ${promoter}`);
}

function pickTitle(srcs) {
  // Prefer the venue's own listing, then anything not in ALL CAPS.
  const order = ['crystal_ballroom', 'rockwell', 'middle_east', 'aeg_bowery', 'deep_cuts_dice', 'armory_ics', 'red_room_berklee', 'ticketmaster', 'generic_jsonld', 'g2g', 'manual', 'goseethis', 'pushpin_ics'];
  const rank = x => (order.indexOf(x) + 1) || 99;
  const sorted = [...srcs].sort((a, b) => rank(a.source) - rank(b.source));
  return (sorted.find(s => s.title && /[a-z]/.test(s.title)) || sorted[0])?.title;
}

/** Mark listings not returned by a successful source run as missing (not deleted). */
export function markMissing(sourceId, seenIds, horizonStart) {
  const rows = all('SELECT id, event_id, source_event_id, missing_since FROM event_sources WHERE source = ? AND date >= ? AND missing_since IS NULL', sourceId, horizonStart);
  for (const r of rows) {
    if (seenIds.has(r.source_event_id)) continue;
    update('event_sources', r.id, { missing_since: now() });
    if (r.event_id) logChange(r.event_id, 'source_missing', `${sourceId} no longer lists this event (possible cancellation or listing change — not assumed)`);
  }
}

// Tour cross-reference: record out-of-town appearances of artists we already track.
export function recordTourDate(listing, sourceId) {
  const perfs = listing.lineup?.performers || [];
  const names = perfs.map(p => p.name);
  for (const p of perfs) {
    const a = findArtist(p.name); if (!a) continue;
    run(`INSERT INTO tour_dates (artist_id, date, city, region, country, venue, source, url, billing, with_artists, seen_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(artist_id, date, city, source) DO UPDATE SET with_artists = excluded.with_artists, seen_at = excluded.seen_at`,
      a.id, listing.date, listing.extra?.city || null, listing.extra?.state || null, 'US', listing.venue_raw, sourceId, listing.url,
      p.role === 'headliner' || p.role === 'co_headliner' ? 'headliner' : 'support', names.filter(n => n !== p.name), now());
  }
}

/** Merge events that turn out to be the same gig (same venue and night, matching title or lineup) —
 *  e.g. when one source's date was corrected after another source had already created its own copy.
 *  Two events that share a source are never merged: one calendar listing both means two shows. */
export function mergeDuplicates({ from = null } = {}) {
  const groups = all(`SELECT venue_slug, date, group_concat(id) ids FROM events WHERE venue_slug IS NOT NULL ${from ? 'AND date >= ?' : ''}
    GROUP BY venue_slug, date HAVING count(*) > 1`, ...(from ? [from] : []));
  let merged = 0;
  for (const g of groups) {
    const ids = g.ids.split(',').map(Number).sort((a, b) => a - b);
    const gone = new Set();
    for (const a of ids) for (const b of ids) {
      if (b <= a || gone.has(a) || gone.has(b)) continue;
      const A = get('SELECT * FROM events WHERE id = ?', a), B = get('SELECT * FROM events WHERE id = ?', b);
      const srcA = new Set(all('SELECT source FROM event_sources WHERE event_id = ?', a).map(r => r.source));
      if (all('SELECT source FROM event_sources WHERE event_id = ?', b).some(r => srcA.has(r.source))) continue;
      const bNames = all('SELECT a.name FROM event_performers ep JOIN artists a ON a.id = ep.artist_id WHERE ep.event_id = ? AND ep.removed = 0 ORDER BY ep.billing_order', b);
      const pseudo = { title: B.title, time: B.time, url: (B.ticket_urls || [])[0], ticket_url: (B.ticket_urls || [])[1], lineup: { performers: bNames } };
      if (matchScore(A, pseudo, eventPerformerNames(a)) < 0.6) continue;
      tx(() => mergeInto(A, B));
      gone.add(b); merged++;
    }
  }
  return merged;
}

function mergeInto(A, B) {
  run('UPDATE event_sources SET event_id = ? WHERE event_id = ?', A.id, B.id);
  for (const p of all('SELECT * FROM event_performers WHERE event_id = ?', B.id)) {
    const q = get('SELECT * FROM event_performers WHERE event_id = ? AND artist_id = ?', A.id, p.artist_id);
    if (q) { update('event_performers', q.id, { evidence: [...(q.evidence || []), ...(p.evidence || [])], manual: q.manual || p.manual }); run('DELETE FROM event_performers WHERE id = ?', p.id); }
    else run('UPDATE event_performers SET event_id = ? WHERE id = ?', A.id, p.id);
  }
  for (const t of ['outreach', 'event_changes', 'submissions', 'band_dates']) run(`UPDATE ${t} SET event_id = ? WHERE event_id = ?`, A.id, B.id);
  // Alerts already raised for the duplicate count for the surviving event (no second alert for the same show).
  run("UPDATE OR IGNORE notifications SET event_id = ?, key = kind || ':' || ? WHERE event_id = ? AND key = kind || ':' || ?", A.id, A.id, B.id, B.id);
  run("UPDATE notifications SET event_id = ? WHERE event_id = ?", A.id, B.id);
  const patch = {};
  if ((!A.pipeline || A.pipeline === 'discovered') && B.pipeline && B.pipeline !== 'discovered') patch.pipeline = B.pipeline;
  if (!A.notes && B.notes) patch.notes = B.notes;
  if (B.override && Object.keys(B.override).length) patch.override = { ...B.override, ...(A.override || {}) };
  if (B.first_discovered_at && B.first_discovered_at < A.first_discovered_at) patch.first_discovered_at = B.first_discovered_at;
  if (Object.keys(patch).length) update('events', A.id, patch);
  run('DELETE FROM events WHERE id = ?', B.id);
  logChange(A.id, 'merged', `Merged a duplicate listing (${B.title})`);
  consolidate(A.id);
}
