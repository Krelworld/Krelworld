// Feedback and learning (brief §28): a transparent, editable preference system — no model training.
// Every effect is visible as a reason on the score it changes, capped, and can be undone or switched off.
// Taste lessons drawn from one or two ratings are shown but not applied until enough feedback agrees.
import { all, get, insert, run, now, getSetting, setSetting } from './db.js';
import { clamp } from './util.js';

export const FEEDBACK_TAGS = {
  excellent_fit: { label: 'Excellent musical fit', scope: 'artist', music: 12, learn: 1 },
  too_commercial: { label: 'Too commercial', scope: 'artist', music: -10, learn: -1 },
  too_heavy: { label: 'Too heavy', scope: 'artist', music: -10, learn: -1 },
  too_mellow: { label: 'Too mellow', scope: 'artist', music: -10, learn: -1 },
  too_folky: { label: 'Too folky', scope: 'artist', music: -10, learn: -1 },
  too_mainstream: { label: 'Too mainstream', scope: 'artist', music: -10, learn: -1 },
  too_experimental: { label: 'Too experimental', scope: 'artist', music: -10, learn: -1 },
  good_crossover: { label: 'Good audience crossover', scope: 'artist', music: 8 },
  bad_crossover: { label: 'Bad audience crossover', scope: 'artist', music: -8 },
  desirable_artist: { label: 'Particularly desirable artist', scope: 'artist', music: 8, watch: true },
  previous_success: { label: 'Previously successful booking', scope: 'promoter', promoter: 15 },
  promoter_unlikely: { label: 'Promoter unlikely to consider us', scope: 'promoter', promoter: -25 },
  venue_inappropriate: { label: 'Venue inappropriate', scope: 'venue', venue: -30 },
};
export const MIN_AGREEMENT = 2;      // distinct acts that must agree before a taste lesson applies
const ARTIST_CAP = 20, PROMOTER_CAP = 30, VENUE_CAP = 30, TAG_CAP = 10, TAG_APPLIED_CAP = 8;

let cache = null;
export function resetPreferenceCache() { cache = null; }

export function addFeedback({ event_id = null, artist_id = null, promoter_slug = null, venue_slug = null, tag, note = null }) {
  const t = FEEDBACK_TAGS[tag]; if (!t) throw Object.assign(new Error('Unknown feedback'), { status: 400 });
  if (t.scope === 'artist' && !artist_id) throw Object.assign(new Error('Choose which act this is about'), { status: 400 });
  if (t.scope === 'promoter' && !promoter_slug) throw Object.assign(new Error('This show has no identified promoter'), { status: 400 });
  if (t.scope === 'venue' && !venue_slug) throw Object.assign(new Error('This show has no directory venue'), { status: 400 });
  const dup = get('SELECT id FROM feedback WHERE tag = ? AND IFNULL(artist_id,0) = IFNULL(?,0) AND IFNULL(promoter_slug,\'\') = IFNULL(?,\'\') AND IFNULL(venue_slug,\'\') = IFNULL(?,\'\')',
    tag, t.scope === 'artist' ? artist_id : null, t.scope === 'promoter' ? promoter_slug : null, t.scope === 'venue' ? venue_slug : null);
  if (dup) return { id: dup.id, duplicate: true };
  const id = insert('feedback', { event_id, artist_id: t.scope === 'artist' ? artist_id : null, promoter_slug: t.scope === 'promoter' ? promoter_slug : null,
    venue_slug: t.scope === 'venue' ? venue_slug : null, tag, note: note ? String(note).slice(0, 1000) : null, created_at: now() });
  if (t.watch && artist_id && !get('SELECT id FROM watchlist WHERE artist_id = ?', artist_id)) insert('watchlist', { artist_id, reason: 'Marked as particularly desirable', created_at: now() });
  cache = null;
  return { id, duplicate: false };
}
export function removeFeedback(id) { run('DELETE FROM feedback WHERE id = ?', id); cache = null; }

/** Everything feedback currently changes, in one inspectable object. */
export function preferences() {
  if (cache) return cache;
  const rows = all('SELECT f.*, a.name artist_name, a.tags artist_tags FROM feedback f LEFT JOIN artists a ON a.id = f.artist_id ORDER BY f.id');
  const artists = new Map(), promoters = new Map(), venues = new Map(), tagVotes = new Map();
  const bump = (m, k, d, label, cap) => { const x = m.get(k) || { delta: 0, reasons: [] }; x.delta = clamp(x.delta + d, -cap, cap); x.reasons.push(`${label} (${d > 0 ? '+' : ''}${d})`); m.set(k, x); };
  for (const f of rows) {
    const t = FEEDBACK_TAGS[f.tag]; if (!t) continue;
    if (t.music && f.artist_id) bump(artists, f.artist_id, t.music, t.label, ARTIST_CAP);
    if (t.promoter && f.promoter_slug) bump(promoters, f.promoter_slug, t.promoter, t.label, PROMOTER_CAP);
    if (t.venue && f.venue_slug) bump(venues, f.venue_slug, t.venue, t.label, VENUE_CAP);
    if (t.learn && f.artist_id) {
      // The act's strongest genre tags carry the lesson ("too heavy" → its top tags count against).
      const top = [...new Map((typeof f.artist_tags === 'string' ? JSON.parse(f.artist_tags || '[]') : f.artist_tags || [])
        .sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0)).map(x => [String(x.tag || x).toLowerCase().trim(), 1])).keys()].slice(0, 4);
      for (const tag of top) {
        const v = tagVotes.get(tag) || { up: new Set(), down: new Set(), from: [] };
        (t.learn > 0 ? v.up : v.down).add(f.artist_id); v.from.push(`${f.artist_name}: ${t.label.toLowerCase()}`); tagVotes.set(tag, v);
      }
    }
  }
  const overrides = getSetting('preference_overrides', {}) || {};
  const tags = [...tagVotes].map(([tag, v]) => {
    const net = v.up.size - v.down.size; const agree = Math.max(v.up.size, v.down.size);
    const learned = clamp(net * 2.5, -TAG_CAP, TAG_CAP);
    const o = overrides[tag];
    const active = o === 'off' ? false : typeof o === 'number' ? true : agree >= MIN_AGREEMENT && net !== 0;
    return { tag, up: v.up.size, down: v.down.size, learned, delta: typeof o === 'number' ? clamp(o, -TAG_CAP, TAG_CAP) : learned, active, override: o ?? null, from: v.from.slice(-5),
      status: o === 'off' ? 'switched off by you' : typeof o === 'number' ? 'set by you' : active ? 'applied' : `not applied yet — needs ${MIN_AGREEMENT} acts to agree` };
  }).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  for (const [tag, o] of Object.entries(overrides)) if (typeof o === 'number' && !tags.some(t => t.tag === tag)) tags.push({ tag, up: 0, down: 0, learned: 0, delta: clamp(o, -TAG_CAP, TAG_CAP), active: true, override: o, from: [], status: 'set by you' });
  cache = { artists, promoters, venues, tags, tagMap: new Map(tags.filter(t => t.active).map(t => [t.tag, t])), count: rows.length };
  return cache;
}

/** Adjust a computed musical-fit score for feedback. Returns [score, reasons]. */
export function applyMusicPreferences(artist, score) {
  if (score == null) return [score, []];
  const p = preferences(); const reasons = []; let s = score;
  const own = p.artists.get(artist.id ?? artist.artist_id);
  if (own) { s += own.delta; reasons.push(`Your feedback: ${own.reasons.join(', ')}`); }
  const hits = [...new Set((artist.tags || []).map(t => String(t.tag || t).toLowerCase().trim()))].map(t => p.tagMap.get(t)).filter(Boolean);
  if (hits.length && !own) {
    const d = clamp(Math.round(hits.reduce((a, t) => a + t.delta, 0) / hits.length), -TAG_APPLIED_CAP, TAG_APPLIED_CAP);
    if (d) { s += d; reasons.push(`Learned from your feedback: ${hits.slice(0, 3).map(t => `${t.tag} ${t.delta > 0 ? '+' : ''}${t.delta}`).join(', ')} (${d > 0 ? '+' : ''}${d})`); }
  }
  return [Math.round(clamp(s)), reasons];
}

export function setTagOverride(tag, mode) {
  const o = { ...(getSetting('preference_overrides', {}) || {}) };
  if (mode === 'auto' || mode == null) delete o[tag]; else o[tag] = mode === 'off' ? 'off' : clamp(Number(mode) || 0, -TAG_CAP, TAG_CAP);
  setSetting('preference_overrides', o); cache = null;
}

// ---- Outcome insights. Small samples are labelled as such; nothing here is presented as a probability.
const REPLIED = ['replied', 'in_discussion', 'provisional', 'booked', 'declined', 'unavailable'];
export const MIN_SAMPLE = 5;
export function insights() {
  const rows = all(`SELECT o.status, o.template, o.sent_at, e.date, e.promoter_slug, e.venue_slug, e.category, e.eligibility, p.name promoter_name, v.name venue_name
    FROM outreach o JOIN events e ON e.id = o.event_id LEFT JOIN promoters p ON p.slug = e.promoter_slug LEFT JOIN venues v ON v.slug = e.venue_slug WHERE o.status != 'draft'`);
  const lead = r => { const d = r.sent_at ? Math.round((Date.parse(r.date) - Date.parse(r.sent_at)) / 864e5) : null; return d == null ? 'unknown' : d < 21 ? 'under 3 weeks' : d < 60 ? '3–8 weeks' : 'over 8 weeks'; };
  const group = (key, label) => {
    const m = new Map();
    for (const r of rows) { const k = key(r) || 'unknown'; const g = m.get(k) || { key: k, sent: 0, replied: 0, booked: 0 }; g.sent++; if (REPLIED.includes(r.status)) g.replied++; if (r.status === 'booked') g.booked++; m.set(k, g); }
    return { label, groups: [...m.values()].sort((a, b) => b.sent - a.sent).map(g => ({ ...g, small: g.sent < MIN_SAMPLE, note: g.sent < MIN_SAMPLE ? `only ${g.sent} — too few to draw conclusions` : `${g.replied} of ${g.sent} replied` })) };
  };
  const fb = all('SELECT tag, count(*) n FROM feedback GROUP BY tag ORDER BY n DESC').map(r => ({ ...r, label: FEEDBACK_TAGS[r.tag]?.label || r.tag }));
  return {
    total: rows.length, min_sample: MIN_SAMPLE,
    caution: rows.length < 20 ? `Only ${rows.length} message${rows.length === 1 ? '' : 's'} recorded so far. Treat every pattern below as anecdote, not evidence.` : 'Patterns describe your own history, not the odds of the next booking.',
    breakdowns: [
      group(r => r.promoter_name, 'By promoter'), group(r => r.venue_name, 'By venue'), group(r => r.template?.replace(/_/g, ' '), 'By template'),
      group(r => r.eligibility?.billType, 'By bill type'), group(lead, 'By notice given'),
    ].filter(b => b.groups.length),
    feedback: fb,
  };
}
