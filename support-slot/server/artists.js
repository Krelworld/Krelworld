// Persistent artist database: identity, links, locality, genre tags and research provenance.
import { get, all, insert, update, run, now, getSetting } from './db.js';
import { norm, uniqBy, daysBetween } from './util.js';
import { fetchJson } from './http.js';
import { handleFromUrl } from './sources/instagram_graph.js';

const MB = 'https://musicbrainz.org/ws/2';
const RESEARCH_TTL_DAYS = 45;

export function findArtist(name) {
  const k = norm(name);
  if (!k) return null;
  const direct = get('SELECT * FROM artists WHERE norm = ? ORDER BY id LIMIT 1', k);
  if (direct) return direct;
  // alias match
  return all("SELECT * FROM artists WHERE aliases LIKE ?", `%${name.replace(/[%_]/g, '')}%`).find(a => (a.aliases || []).some(x => norm(x) === k)) || null;
}

export function findOrCreateArtist(name, { aliases = [], notes = [] } = {}) {
  let a = findArtist(name);
  if (a) {
    const add = aliases.filter(x => !(a.aliases || []).some(y => norm(y) === norm(x)));
    if (add.length) { update('artists', a.id, { aliases: [...(a.aliases || []), ...add], updated_at: now() }); a = get('SELECT * FROM artists WHERE id = ?', a.id); }
    return a;
  }
  // Prefer a nicely-cased display name over ALL CAPS listings.
  const display = /^[^a-z]*$/.test(name) && name.length > 4 ? titleCase(name) : name;
  const id = insert('artists', { name: display, norm: norm(name), aliases: display !== name ? [name, ...aliases] : aliases, created_at: now(), updated_at: now(), locality: 'unknown', identity_confidence: 'unresolved' });
  return get('SELECT * FROM artists WHERE id = ?', id);
}

function titleCase(s) {
  return s.toLowerCase().replace(/\b([a-z])([a-z']*)/g, (m, a, b) => a.toUpperCase() + b)
    .replace(/\b(Of|The|And|A|In|On|At|To)\b(?!$)/g, (m, w, i) => i === 0 ? m : m.toLowerCase());
}

export function addEvidence(artistId, ev) {
  const a = get('SELECT locality_evidence FROM artists WHERE id = ?', artistId);
  const list = a?.locality_evidence || [];
  const key = `${ev.kind}|${ev.value}|${ev.source || ''}`;
  if (list.some(x => `${x.kind}|${x.value}|${x.source || ''}` === key)) return;
  list.push({ ...ev, at: now() });
  update('artists', artistId, { locality_evidence: list.slice(-40) });
}

export function mergeLinks(artistId, links, source) {
  const a = get('SELECT links, sources, instagram_status FROM artists WHERE id = ?', artistId);
  const cur = a.links || {};
  let changed = false;
  for (const [k, v] of Object.entries(links || {})) {
    if (!v || cur[k]) continue;
    cur[k] = v; changed = true;
  }
  if (!changed) return;
  const patch = { links: cur, updated_at: now() };
  if (links.instagram && !cur._instagram_source) { cur._instagram_source = source; patch.instagram_status = 'verified'; }
  const sources = uniqBy([...(a.sources || []), { kind: 'links', source, at: now() }], s => s.kind + s.source).slice(-30);
  patch.sources = sources;
  update('artists', artistId, patch);
}

// --- Locality --------------------------------------------------------------
const LOCAL_TEXT = /\b(boston|cambridge|somerville|allston|jamaica plain|medford|worcester|providence|massachusetts|new england)(['’]s own|-based| based| locals?)\b|\blocal (band|act|support|openers?)\b/i;

export function isBostonArea(place) {
  if (!place) return null;
  const towns = getSetting('boston_area_towns', []) || [];
  const p = norm(place);
  return towns.some(t => p === norm(t) || p.endsWith(' ' + norm(t)) || p.startsWith(norm(t) + ' '));
}

/** Derive locality from accumulated evidence. Manual setting always wins. */
export function computeLocality(a) {
  if (a.manual?.locality) return { locality: a.manual.locality, confidence: 1, basis: 'manual' };
  let local = 0, touring = 0; const basis = [];
  for (const e of a.locality_evidence || []) {
    const w = e.strength || 0.5;
    if (e.value === 'local') { local += w; basis.push(e.note || e.kind); }
    else if (e.value === 'touring') { touring += w; basis.push(e.note || e.kind); }
  }
  if (!local && !touring) return { locality: 'unknown', confidence: 0, basis: 'no evidence yet' };
  // Origin alone (e.g. "from Leeds") is never enough: require corroborated evidence.
  if (Math.max(local, touring) < 0.6) return { locality: 'unknown', confidence: 0.1, basis: 'weak evidence only: ' + basis.join('; ') };
  if (local > touring * 1.5) return { locality: 'local', confidence: Math.min(1, local / 1.5), basis: basis.join('; ') };
  if (touring > local * 1.5) return { locality: 'touring', confidence: Math.min(1, touring / 1.5), basis: basis.join('; ') };
  return { locality: 'unknown', confidence: 0.2, basis: 'conflicting evidence: ' + basis.join('; ') };
}

export function refreshLocality(artistId) {
  const a = get('SELECT * FROM artists WHERE id = ?', artistId);
  const l = computeLocality(a);
  if (l.locality !== a.locality) update('artists', artistId, { locality: l.locality, updated_at: now() });
  return l;
}

export function textLocalityHints(artistName, text) {
  if (!text || !norm(artistName)) return null;
  const sentences = text.split(/\n|(?<=[.!?])\s+/).filter(l => norm(l).includes(norm(artistName)));
  for (const l of sentences) if (LOCAL_TEXT.test(l)) return { kind: 'listing_text', value: 'local', strength: 0.8, note: `listing says: "${l.slice(0, 120)}"` };
  for (const l of sentences) {
    // Current base beats origin: "a Jersey City-based rapper … from Massachusetts" → Jersey City.
    const based = l.match(/based (?:in|out of)\s+([A-Z][\w.'’ -]{2,40}?)(?:[,.;)]|\s(?:and|who|with)\b|$)/) || l.match(/\b([A-Z][\w.'’]+(?: [A-Z][\w.'’]+){0,2})[- ]based\b/);
    const from = l.match(/\b(?:hail(?:s|ing)? from|from|out of)\s+([A-Z][\w.'’ ]{2,40}?)(?:,\s*[A-Z]{2}\b)?(?:[,.;)]|\s(?:and|who|with|is|are)\b|$)/);
    const m = based || from;
    if (!m) continue;
    const place = m[1].trim();
    if (/^(the|a|an|its|their|his|her|our|this|that|time|day|start)$/i.test(place.split(' ')[0])) continue;
    const local = isBostonArea(place);
    return { kind: based ? 'listing_base' : 'listing_origin', value: local ? 'local' : 'touring', strength: based ? 0.75 : 0.5, note: `listing: "${l.slice(0, 110)}"` };
  }
  return null;
}

/** Out-of-town dates around a Boston show are strong evidence of a touring act. */
export function tourDateEvidence(artistId, bostonDate) {
  const rows = all("SELECT city, date FROM tour_dates WHERE artist_id = ? AND date BETWEEN date(?, '-30 day') AND date(?, '+30 day')", artistId, bostonDate, bostonDate)
    .filter(r => r.city && !isBostonArea(r.city));
  if (rows.length >= 1) addEvidence(artistId, { kind: 'tour_dates', value: 'touring', strength: rows.length >= 2 ? 1 : 0.7, note: `also playing ${rows.slice(0, 3).map(r => `${r.city} ${r.date.slice(5)}`).join(', ')}`, source: 'tour cross-reference' });
}

// Cross-city appearances: the same act on bills in other cities around the Boston date with the
// same headliner is strong evidence of a travelling tour party.
export function tourCrossRef(artistId, bostonDate, headlinerId) {
  const rows = all("SELECT * FROM tour_dates WHERE artist_id = ? AND date BETWEEN date(?, '-21 day') AND date(?, '+21 day')", artistId, bostonDate, bostonDate)
    .filter(r => !/boston|cambridge|somerville|allston/i.test(r.city || ''));
  if (!rows.length) return null;
  const headliner = headlinerId ? get('SELECT name FROM artists WHERE id = ?', headlinerId) : null;
  const withHeadliner = headliner ? rows.filter(r => (r.with_artists || []).some(n => norm(n) === norm(headliner.name))) : [];
  return { cities: rows.map(r => `${r.city} ${r.date}`), withHeadliner: withHeadliner.map(r => `${r.city} ${r.date}`) };
}

// --- MusicBrainz ----------------------------------------------------------------
async function mb(path) { return fetchJson(`${MB}/${path}${path.includes('?') ? '&' : '?'}fmt=json`, { skipRobots: true, gapMs: 1100, cacheTtlMin: 60 * 24 * 7 }); }

function mbLinks(rels = []) {
  const links = {};
  for (const r of rels) {
    const u = r.url?.resource; if (!u) continue;
    if (/instagram\.com/i.test(u) && handleFromUrl(u)) links.instagram ||= `https://www.instagram.com/${handleFromUrl(u)}/`;
    else if (/open\.spotify\.com\/artist/i.test(u)) links.spotify ||= u;
    else if (/bandcamp\.com/i.test(u)) links.bandcamp ||= u;
    else if (/youtube\.com|youtu\.be/i.test(u)) links.youtube ||= u;
    else if (/soundcloud\.com/i.test(u)) links.soundcloud ||= u;
    else if (/music\.apple\.com|itunes\.apple\.com/i.test(u)) links.apple_music ||= u;
    else if (/facebook\.com/i.test(u)) links.facebook ||= u;
    else if (/tiktok\.com/i.test(u)) links.tiktok ||= u;
    else if (/wikipedia\.org/i.test(u)) links.wikipedia ||= u;
    else if (r.type === 'official homepage') links.website ||= u;
    else if (/last\.fm/i.test(u)) links.lastfm ||= u;
  }
  return links;
}

/**
 * Resolve identity on MusicBrainz. Disambiguation strategy:
 *  1. Known Spotify ID / Instagram from a listing must match a candidate's URL relations → verified.
 *  2. Single exact-name candidate → likely (unless contradicted later).
 *  3. Several exact-name candidates → ambiguous; candidates stored for manual choice.
 */
export async function researchMusicBrainz(artist) {
  const q = encodeURIComponent(`artist:"${artist.name.replace(/"/g, '')}"`);
  const res = await mb(`artist?query=${q}&limit=8`);
  const exact = (res.artists || []).filter(c => norm(c.name) === artist.norm || (c.aliases || []).some(x => norm(x.name) === artist.norm));
  if (!exact.length) return { status: 'not_found' };
  const detailed = [];
  for (const c of exact.slice(0, 4)) detailed.push(await mb(`artist/${c.id}?inc=url-rels+tags+genres+aliases`));
  const knownSpotify = artist.spotify_id || (artist.links?.spotify || '').match(/artist\/([A-Za-z0-9]{22})/)?.[1];
  const knownIg = handleFromUrl(artist.links?.instagram);
  let pick = null, confidence = 'likely';
  if (knownSpotify || knownIg) {
    pick = detailed.find(d => {
      const l = mbLinks(d.relations);
      return (knownSpotify && (l.spotify || '').includes(knownSpotify)) || (knownIg && handleFromUrl(l.instagram) === knownIg);
    });
    if (pick) confidence = 'verified';
  }
  if (!pick) {
    if (detailed.length === 1) pick = detailed[0];
    else return { status: 'ambiguous', candidates: detailed.map(d => ({ mbid: d.id, name: d.name, disambiguation: d.disambiguation, area: d.area?.name, country: d.country, begin: d['life-span']?.begin, tags: (d.tags || []).slice(0, 5).map(t => t.name) })) };
  }
  return { status: 'ok', confidence, data: pick };
}

export function applyMusicBrainz(artistId, d, confidence) {
  const a = get('SELECT * FROM artists WHERE id = ?', artistId);
  const tags = [...(d.genres || []).map(g => ({ tag: g.name, weight: Math.min(1, (g.count || 1) / 3), source: 'musicbrainz-genre' })),
    ...(d.tags || []).map(t => ({ tag: t.name, weight: Math.min(1, (t.count || 1) / 3), source: 'musicbrainz-tag' }))];
  const mergedTags = uniqBy([...tags, ...(a.tags || [])], t => t.tag.toLowerCase() + '|' + t.source);
  const area = d.area?.name; const beginArea = d['begin-area']?.name;
  const patch = {
    mbid: d.id, disambiguation: d.disambiguation || a.disambiguation, country: a.country || d.country || null,
    hometown: a.hometown || beginArea || null, base: a.base || area || null, tags: mergedTags,
    identity_confidence: a.identity_confidence === 'manual' ? 'manual' : confidence,
    sources: uniqBy([...(a.sources || []), { kind: 'musicbrainz', url: `https://musicbrainz.org/artist/${d.id}`, at: now() }], s => s.kind + (s.url || '')),
    updated_at: now(),
  };
  update('artists', artistId, patch);
  mergeLinks(artistId, mbLinks(d.relations), 'MusicBrainz URL relationships');
  // Locality evidence from MB area (base/origin — moderate strength, never decisive alone).
  for (const [place, label] of [[area, 'area'], [beginArea, 'formed in']]) {
    if (!place) continue;
    const ba = isBostonArea(place);
    if (ba === true) addEvidence(artistId, { kind: 'musicbrainz_area', value: 'local', strength: 0.9, note: `MusicBrainz ${label}: ${place}`, source: 'MusicBrainz' });
    else if (ba === false && place !== 'United States') addEvidence(artistId, { kind: 'musicbrainz_area', value: 'touring', strength: label === 'area' ? 0.8 : 0.4, note: `MusicBrainz ${label}: ${place}`, source: 'MusicBrainz' });
  }
  if (d.country && d.country !== 'US') addEvidence(artistId, { kind: 'country', value: 'touring', strength: 0.6, note: `country ${d.country} (MusicBrainz)`, source: 'MusicBrainz' });
}

// --- Last.fm (optional key) -------------------------------------------------------
export async function researchLastfm(artist) {
  const key = process.env.LASTFM_API_KEY || getSetting('lastfm_api_key');
  if (!key) return null;
  const by = artist.mbid ? `mbid=${artist.mbid}` : `artist=${encodeURIComponent(artist.name)}`;
  const base = `https://ws.audioscrobbler.com/2.0/?format=json&api_key=${key}&${by}`;
  const [tags, sim] = await Promise.all([
    fetchJson(`${base}&method=artist.gettoptags`, { skipRobots: true, gapMs: 300, cacheTtlMin: 60 * 24 * 14 }).catch(() => null),
    fetchJson(`${base}&method=artist.getsimilar&limit=60`, { skipRobots: true, gapMs: 300, cacheTtlMin: 60 * 24 * 14 }).catch(() => null),
  ]);
  return {
    tags: (tags?.toptags?.tag || []).slice(0, 15).map(t => ({ tag: t.name.toLowerCase(), weight: Math.min(1, (+t.count || 0) / 100), source: 'lastfm' })),
    similar: (sim?.similarartists?.artist || []).map(s => ({ name: s.name, match: +s.match || 0, source: 'lastfm' })),
    // Without an MBID a same-name collision is possible: flagged in research confidence.
    by_mbid: !!artist.mbid,
  };
}

export function needsResearch(a) {
  if (a.manual?.skip_research) return false;
  if (!a.last_researched_at) return true;
  return daysBetween(a.last_researched_at.slice(0, 10), new Date().toISOString().slice(0, 10)) > RESEARCH_TTL_DAYS;
}

/** Research one artist from all automated sources. Safe to call repeatedly (cached, TTL'd). */
export async function researchArtist(artistId) {
  let a = get('SELECT * FROM artists WHERE id = ?', artistId);
  const log = [];
  try {
    if (a.identity_confidence !== 'manual' || !a.mbid) {
      const r = a.mbid ? { status: 'ok', confidence: a.identity_confidence, data: await mb(`artist/${a.mbid}?inc=url-rels+tags+genres+aliases`) } : await researchMusicBrainz(a);
      if (r.status === 'ok') { applyMusicBrainz(artistId, r.data, r.confidence === 'manual' ? 'manual' : r.confidence); log.push(`MusicBrainz: ${r.confidence}`); }
      else if (r.status === 'ambiguous') { update('artists', artistId, { identity_confidence: 'ambiguous', compat: { ...(a.compat || {}), mb_candidates: r.candidates } }); log.push(`MusicBrainz: ${r.candidates.length} same-name artists — needs manual choice`); }
      else log.push('MusicBrainz: not found');
    }
    a = get('SELECT * FROM artists WHERE id = ?', artistId);
    if (a.identity_confidence !== 'ambiguous') {
      const lf = await researchLastfm(a);
      if (lf) {
        update('artists', artistId, {
          tags: uniqBy([...lf.tags, ...(a.tags || [])], t => t.tag + '|' + t.source),
          similar: lf.similar.length ? lf.similar : a.similar,
        });
        log.push(`Last.fm: ${lf.tags.length} tags, ${lf.similar.length} similar${lf.by_mbid ? '' : ' (matched by name)'}`);
      }
    }
  } catch (e) { log.push(`research error: ${e.message}`); }
  refreshLocality(artistId);
  a = get('SELECT * FROM artists WHERE id = ?', artistId);
  const conf = researchConfidence(a);
  update('artists', artistId, { last_researched_at: now(), research_confidence: conf, updated_at: now() });
  return log;
}

export function researchConfidence(a) {
  let c = 0;
  if (['verified', 'manual'].includes(a.identity_confidence)) c += 0.35; else if (a.identity_confidence === 'likely') c += 0.2;
  if ((a.tags || []).length >= 3) c += 0.2; else if ((a.tags || []).length) c += 0.1;
  if ((a.similar || []).length) c += 0.15;
  if (a.locality !== 'unknown') c += 0.15;
  if (a.links?.instagram) c += 0.05;
  if ((a.descriptors || []).length) c += 0.1;
  return Math.min(1, +c.toFixed(2));
}
