// Explainable scoring. Every component carries its own reasons; unknown components are shown as
// unknown (neutral in the total, flagged, and lowering confidence) — never silently good or bad.
import { all, get, getSetting } from './db.js';
import { norm, clamp, todayBoston, daysBetween } from './util.js';
import { REFERENCE_FAMILIES } from './seed/core.js';
import { preferences, applyMusicPreferences, resetPreferenceCache } from './feedback.js';

const EXTRA_LABELS = { calibration: 'Calibration — past Viruette bills', user: 'Added by you' };
export function familyLabel(f) { return REFERENCE_FAMILIES[f]?.label || EXTRA_LABELS[f] || String(f).replace(/_/g, ' '); }

export function stars(score) {
  if (score == null) return null;
  const [s5, s4, s3, s2] = getSetting('star_thresholds', [90, 75, 60, 40]);
  return score >= s5 ? 5 : score >= s4 ? 4 : score >= s3 ? 3 : score >= s2 ? 2 : 1;
}

let refCache = null, billCache = null;
const musicCache = new Map();
export function resetScoringCache() { refCache = null; billCache = null; musicCache.clear(); resetPreferenceCache(); }
function refs() {
  if (refCache) return refCache;
  const rows = all('SELECT * FROM reference_artists WHERE active = 1');
  refCache = new Map(rows.map(r => [r.norm, r]));
  return refCache;
}

// Viruette's shared bills (from Performances) — used for calibration and relationship evidence.
function viruetteBills() {
  return (billCache ||= all('SELECT * FROM performances').map(p => ({ ...p, names: (p.billed_with || []).map(norm) })));
}

/** Pure musical compatibility for one artist. */
export function musicScore(artist) {
  const key = artist.id ?? artist.artist_id;
  if (key != null && musicCache.has(key)) return musicCache.get(key);
  const r = computeMusic(artist);
  if (key != null) musicCache.set(key, r);
  return r;
}
function computeMusic(artist) {
  const reasons = []; const fp = getSetting('fingerprint', {});
  if (artist.manual?.music_score != null) return { score: +artist.manual.music_score, direct: null, crossover: null, confidence: 1, reasons: [`Manual assessment: ${artist.manual.music_score}${artist.manual.music_note ? ' — ' + artist.manual.music_note : ''}`] };

  // Direct sonic similarity from genre tags + descriptors.
  let wsum = 0, acc = 0; const pos = [], neg = [];
  const seen = new Set();
  for (const t of artist.tags || []) {
    const k = String(t.tag).toLowerCase().trim();
    if (!(k in fp)) continue;
    const w = (t.weight ?? 0.5) * (t.source === 'ticketmaster' ? 0.6 : 1);
    acc += fp[k] * w; wsum += w;
    if (!seen.has(k)) { (fp[k] >= 0.3 ? pos : fp[k] < 0 ? neg : []).push(k); seen.add(k); }
  }
  for (const d of artist.descriptors || []) {
    const txt = String(d.text || d).toLowerCase();
    for (const [k, v] of Object.entries(fp)) if (k.length > 3 && txt.includes(k) && !seen.has(k)) { acc += v * 0.4; wsum += 0.4; seen.add(k); (v >= 0.3 ? pos : v < 0 ? neg : []).push(k); }
  }
  let direct = wsum > 0 ? clamp(50 + 50 * (acc / wsum) * 1.15) : null;
  if (direct != null) {
    if (pos.length) reasons.push(`Genre/descriptor match: ${pos.slice(0, 5).join(', ')}`);
    if (neg.length) reasons.push(`Counter-indicators: ${neg.slice(0, 4).join(', ')}`);
  }

  // Audience crossover: reference families, similar artists, shared bills.
  const R = refs(); let cross = null; const crossBits = [];
  const self = R.get(artist.norm);
  if (self) {
    const base = self.kind === 'calibration' ? 92 : self.kind === 'emerging' ? 80 : self.kind === 'user' ? 85 : 84;
    cross = clamp(base * Math.min(1.1, 0.75 + self.weight * 0.25));
    crossBits.push(self.kind === 'calibration' ? `Calibration act — ${self.note || 'previous Viruette bill'}` : `${self.kind === 'emerging' ? 'Emerging act in' : 'Reference act in'} “${familyLabel(self.family)}”`);
  }
  const sim = (artist.similar || []).map(s => ({ ...s, ref: R.get(norm(s.name)) })).filter(s => s.ref);
  if (sim.length) {
    const strength = sim.reduce((a, s) => a + (s.match || 0.3) * s.ref.weight, 0);
    const v = clamp(50 + 48 * Math.tanh(strength / 1.2));
    cross = cross == null ? v : Math.max(cross, v);
    crossBits.push(`Listeners overlap with ${sim.slice(0, 4).map(s => s.name).join(', ')}${sim.length > 4 ? ` +${sim.length - 4}` : ''} (Last.fm)`);
  }
  const bills = viruetteBills().filter(b => b.names.includes(artist.norm));
  if (bills.length) {
    const good = bills.filter(b => ['excellent', 'good'].includes(b.assessment));
    const bad = bills.filter(b => b.assessment === 'poor');
    let v = 70 + good.length * 12 - bad.length * 25;
    cross = cross == null ? clamp(v) : clamp((cross + v) / 2 + good.length * 5 - bad.length * 15);
    crossBits.push(`Shared a bill with Viruette (${bills.map(b => b.date?.slice(0, 7)).join(', ')})${good.length ? ' — rated a good match' : bad.length ? ' — rated a poor match' : ''}`);
  }
  // Co-bills with calibration acts seen in our event database.
  const co = all(`SELECT DISTINCT a2.name FROM event_performers e1 JOIN event_performers e2 ON e1.event_id = e2.event_id AND e1.artist_id != e2.artist_id
                  JOIN artists a2 ON a2.id = e2.artist_id JOIN artists a1 ON a1.id = e1.artist_id
                  JOIN reference_artists r ON r.norm = a2.norm AND r.kind IN ('calibration','seed','emerging')
                  WHERE a1.id = ? LIMIT 5`, artist.id ?? artist.artist_id ?? -1);
  if (co.length) { cross = clamp((cross ?? 55) + 6 * co.length); crossBits.push(`Shares bills with ${co.map(c => c.name).join(', ')}`); }
  reasons.push(...crossBits);

  let score = null;
  if (direct != null && cross != null) score = Math.round(direct * 0.55 + cross * 0.45);
  else score = direct ?? cross;
  const evidence = (direct != null ? Math.min(3, (artist.tags || []).length) : 0) + sim.length + bills.length + (self ? 2 : 0) + co.length;
  const confidence = score == null ? 0 : +Math.min(1, 0.25 + evidence * 0.12).toFixed(2);
  if (score == null) reasons.push('No genre, similarity or bill-sharing data yet — needs research');
  const before = score;
  const [adjusted, prefWhy] = applyMusicPreferences(artist, score);
  score = adjusted; reasons.push(...prefWhy);
  return { score: score == null ? null : Math.round(score), before_feedback: before == null || before === score ? undefined : Math.round(before), direct: direct == null ? null : Math.round(direct), crossover: cross == null ? null : Math.round(cross), confidence, reasons };
}

function artistRow(id) { return get('SELECT * FROM artists WHERE id = ?', id); }

function timingScore(days) {
  if (days < 7) return [10, `${days} days away — very short notice`];
  if (days < 14) return [35, `${days} days away — short notice`];
  if (days < 28) return [70, `${days} days away`];
  if (days <= 120) return [100, `${days} days away — ideal lead time`];
  return [75, `${days} days away — early, bills may not be set`];
}

/** Main Opportunities score (0..100) with component breakdown. */
export function scoreMain(ctx, cls) {
  const W = getSetting('weights_main', { music: 40, slot: 20, promoter: 15, venue: 10, uk: 10, timing: 5 });
  const nat = getSetting('nationality_bonus', { GB: 100, IE: 60, other: 0 });
  const { ev, venue } = ctx;
  const comp = {};

  // Music: touring → headliner (best of co-headliners); local → mean of the bill.
  const heads = cls.performers.filter(p => p.role === 'headliner' || p.role === 'co_headliner');
  const focus = cls.billType === 'local' ? cls.performers : (heads.length ? heads : cls.performers.slice(0, 1));
  const ms = focus.map(p => ({ p, m: musicScore(artistRow(p.artist_id)) }));
  const known = ms.filter(x => x.m.score != null);
  let music = null;
  if (known.length) music = cls.billType === 'local' ? Math.round(known.reduce((a, x) => a + x.m.score, 0) / known.length) : Math.max(...known.map(x => x.m.score));
  comp.music = { value: music, unknown: music == null, reasons: ms.flatMap(x => x.m.reasons.map(r => `${x.p.name}: ${r}`)).slice(0, 6), confidence: known.length ? Math.max(...known.map(x => x.m.confidence)) : 0 };

  // Apparent likelihood of a slot.
  let slot, slotWhy;
  const touringSupports = cls.performers.filter(p => !['headliner', 'co_headliner'].includes(p.role) && p.locality === 'touring').length;
  if (cls.billType === 'local') { slot = cls.performers.length <= 1 ? 80 : 55; slotWhy = `${cls.performers.length} local act(s) announced`; }
  else if (cls.lineupStatus === 'support_tba') { slot = 95; slotWhy = 'Support TBA — bill explicitly not complete'; }
  else if (cls.lineupStatus === 'headliner_only') { slot = 72; slotWhy = 'Only the headliner is announced'; }
  else if (touringSupports === 1) { slot = 48; slotWhy = 'One travelling support already on the bill'; }
  else if (touringSupports >= 2) { slot = 22; slotWhy = `${touringSupports} travelling supports — crowded bill`; }
  else { slot = 45; slotWhy = 'Lineup status uncertain'; }
  if (ev.status === 'sold_out') slotWhy += ' (sold out)';
  comp.slot = { value: slot, reasons: [slotWhy, 'Not a probability — an unannounced local support may already be booked'] };

  // Promoter relationship.
  const prom = ev.promoter_slug ? get('SELECT * FROM promoters WHERE slug = ?', ev.promoter_slug) : null;
  const relMap = { established: 100, some: 70, none: 35, unknown: 40 };
  comp.promoter = { value: prom ? relMap[prom.relationship] ?? 40 : 40, reasons: [prom ? `${prom.name}: ${prom.relationship} relationship` : 'Promoter not yet identified'], unknown: !prom };
  const pf = prom && preferences().promoters.get(prom.slug);
  if (pf) { comp.promoter.value = clamp(comp.promoter.value + pf.delta); comp.promoter.reasons.push(`Your feedback: ${pf.reasons.join(', ')}`); }

  // Venue suitability & history.
  const v = venue ? clamp((venue.priority === 1 ? 80 : venue.priority === 2 ? 60 : 40) + (venue.played_before ? 20 : 0)) : 30;
  comp.venue = { value: v, reasons: [venue ? `${venue.name}: priority ${venue.priority}${venue.played_before ? ', Viruette has played here' : ''}` : 'Venue not in directory'] };
  const vf = venue && preferences().venues.get(venue.slug);
  if (vf) { comp.venue.value = clamp(comp.venue.value + vf.delta); comp.venue.reasons.push(`Your feedback: ${vf.reasons.join(', ')}`); }

  // UK/Irish touring connection (cannot override musical incompatibility).
  const country = cls.headliner?.country || null;
  let uk = country ? (nat[country] ?? nat.other ?? 0) : 0;
  let ukWhy = country ? `Headliner country: ${country}` : 'Headliner country unknown';
  if (cls.billType !== 'touring') { uk = 0; ukWhy = 'Not a touring bill'; }
  if (uk > 0 && music != null && music < 60) { const f = clamp((music - 30) / 30, 0, 1); uk = Math.round(uk * f); ukWhy += ` — reduced because musical fit is low (${music})`; }
  comp.uk = { value: uk, reasons: [ukWhy], unknown: !country };

  const days = daysBetween(todayBoston(), ev.date);
  const [t, tWhy] = timingScore(days);
  comp.timing = { value: t, reasons: [tWhy] };

  let num = 0, den = 0;
  for (const [k, w] of Object.entries(W)) { const c = comp[k]; num += w * (c.value ?? 50); den += w; }
  const overall = Math.round(num / den);
  const confidence = researchConfidence(ctx, cls, comp);
  // Without a musical assessment the total is provisional: shown, but not given stars.
  const provisional = music == null;
  return withRatingOverride(ev, { overall, stars: provisional ? null : stars(overall), provisional, music, music_stars: stars(music), confidence, components: comp, weights: W, summary: summarise(comp, cls) });
}

/** Moonshot: two independent ratings + strategic value. */
export function scoreMoonshot(ctx, cls) {
  const W = getSetting('weights_moonshot_booking', { openness: 30, scale: 20, party: 15, notice: 10, local_history: 10, credentials: 10, connections: 5 });
  const { ev, venue } = ctx;
  const head = cls.headliner ? artistRow(cls.headliner.artist_id) : null;
  const m = head ? musicScore(head) : { score: null, reasons: ['No headliner identified'], confidence: 0 };
  const c = {};
  const openMap = { support_tba: [95, 'Support TBA announced'], no_local_announced: [75, 'No support announced yet'], touring_support_only: [45, 'Travelling support only — a local opener could still be added'], unknown_lineup: [50, 'Support acts not yet verified'], existing_local_support: [10, 'A local support is already on the bill'], apparently_complete: [15, 'Bill looks complete'] };
  const [ov, ow] = openMap[cls.moonshot?.class] || [50, 'Unknown'];
  c.openness = { value: ov, reasons: [ow] };
  const tierMap = { small: [90, 'small-room act'], club: [80, 'club-level act'], club_large: [55, 'large-club act'], theatre: [30, 'theatre-level act'], arena: [8, 'arena-level act'] };
  const tier = head?.scale_tier ? tierMap[head.scale_tier] : null;
  c.scale = { value: tier ? tier[0] : 50, reasons: [tier ? `Scale: ${tier[1]}${head.manual?.scale_tier ? ' (your estimate)' : ' (estimate)'}` : 'Artist scale not yet assessed'], unknown: !tier };
  const touring = cls.performers.filter(p => p.locality === 'touring').length || 1;
  c.party = { value: touring <= 1 ? 90 : touring === 2 ? 50 : 20, reasons: [`${touring} travelling act(s) on the bill`] };
  const days = daysBetween(todayBoston(), ev.date);
  c.notice = { value: days > 90 ? 90 : days > 45 ? 75 : days > 21 ? 50 : 20, reasons: [`${days} days until the show`] };
  const hist = head ? localOpenerHistory(head.id, ev.id) : null;
  c.local_history = { value: hist ? hist.value : 50, reasons: [hist ? hist.why : 'No previous Boston bills for this artist in the database yet'], unknown: !hist };
  const country = head?.country;
  const supportsUK = all("SELECT count(*) n FROM performances WHERE verified = 1 AND viruette_role = 'support'")[0].n;
  c.credentials = { value: clamp((country === 'GB' ? 85 : country === 'IE' ? 72 : 55) + (m.score != null && m.score >= 75 ? 10 : 0)), reasons: [`${supportsUK} verified support slots on record${country === 'GB' ? ', including British touring acts (Big Special, Himalayas)' : ''}`] };
  const conn = head ? connections(head) : [];
  c.connections = { value: conn.length ? 80 : 30, reasons: conn.length ? conn : ['No known relationship with this artist, their team or this promoter'] };
  let num = 0, den = 0; for (const [k, w] of Object.entries(W)) { num += w * (c[k].value ?? 50); den += w; }
  const booking = Math.round(num / den);
  const prestige = { 'paradise-rock-club': 95, 'the-sinclair': 90, 'brighton-music-hall': 85 }[venue?.slug] ?? 70;
  const profile = head?.scale_tier ? { small: 40, club: 65, club_large: 85, theatre: 95, arena: 100 }[head.scale_tier] : 60;
  const strategic = Math.round(prestige * 0.4 + profile * 0.25 + (m.score ?? 50) * 0.35);
  return withRatingOverride(ev, {
    music: m.score, music_stars: stars(m.score), music_reasons: m.reasons, music_confidence: m.confidence,
    booking, booking_stars: stars(booking), components: c, weights: W,
    strategic, strategic_stars: stars(strategic),
    overall: Math.round(((m.score ?? 50) * 0.5 + booking * 0.3 + strategic * 0.2)), provisional: m.score == null,
    confidence: researchConfidence(ctx, cls, { music: { value: m.score } }),
    disclaimer: 'Ratings are judgement aids, not probabilities of getting the slot.',
  });
}

/**
 * Your own star rating for a show. The computed rating is kept alongside it and both are shown, labelled.
 * Main: override.stars. Moonshot: override.music_stars / override.booking_stars.
 */
function withRatingOverride(ev, sc) {
  const ov = ev.override || {};
  const set = {};
  for (const k of ['stars', 'music_stars', 'booking_stars']) {
    const v = ov[k] == null ? null : Number(ov[k]);
    if (v >= 1 && v <= 5 && (k !== 'stars' || 'overall' in sc && !('booking' in sc))) { set[k] = v; }
  }
  if (!Object.keys(set).length) return sc;
  const computed = Object.fromEntries(Object.keys(set).map(k => [k, sc[k] ?? null]));
  return { ...sc, ...set, provisional: 'stars' in set ? false : sc.provisional, rating_override: { ...set, computed, reason: ov.rating_reason || null } };
}

function localOpenerHistory(artistId, excludeEventId) {
  const evs = all(`SELECT e.id FROM events e JOIN event_performers ep ON ep.event_id = e.id WHERE ep.artist_id = ? AND ep.role IN ('headliner','co_headliner') AND e.id != ? AND e.date < date('now')`, artistId, excludeEventId);
  if (!evs.length) return null;
  let local = 0;
  for (const e of evs) if (all(`SELECT 1 FROM event_performers ep JOIN artists a ON a.id = ep.artist_id WHERE ep.event_id = ? AND ep.role NOT IN ('headliner','co_headliner') AND a.locality = 'local'`, e.id).length) local++;
  return local ? { value: 85, why: `Used a local opener on ${local} of ${evs.length} earlier Boston-area bill(s)` } : { value: 30, why: `No local opener on ${evs.length} earlier Boston-area bill(s)` };
}

export function connections(artist) {
  const out = [];
  const rel = all("SELECT * FROM relationships WHERE (a_type='artist' AND a_ref = ?) OR (b_type='artist' AND b_ref = ?)", String(artist.id), String(artist.id));
  for (const r of rel) out.push(`${r.kind.replace(/_/g, ' ')}: ${r.evidence || ''}`.trim());
  const agents = (artist.agents || []).map(a => a.agency).filter(Boolean);
  if (agents.length) {
    const mates = all('SELECT name, agents FROM artists WHERE id != ? AND agents != \'[]\'', artist.id)
      .filter(a => (a.agents || []).some(x => agents.includes(x.agency)) && viruetteBills().some(b => b.names.includes(norm(a.name))));
    for (const m of mates) out.push(`Same agency as ${m.name}, whom Viruette has shared a bill with`);
  }
  return out.slice(0, 4);
}

function researchConfidence(ctx, cls, comp) {
  const perf = ctx.performers;
  const head = perf.find(p => p.role === 'headliner' || p.role === 'co_headliner') || perf[0];
  let c = head ? (head.research_confidence || 0) * 0.5 : 0;
  c += cls.lineupStatus === 'unknown' ? 0 : cls.lineupStatus === 'conflicting' ? 0.05 : 0.15;
  c += Math.min(0.2, ctx.sources.length * 0.07);
  c += perf.every(p => p.locality !== 'unknown') ? 0.15 : 0.05;
  if (comp.music?.value == null) c -= 0.1;
  return +clamp(c, 0, 1).toFixed(2);
}

function summarise(comp, cls) {
  const bits = [];
  if (comp.music.value != null) bits.push(comp.music.value >= 75 ? 'strong musical fit' : comp.music.value >= 60 ? 'reasonable musical fit' : 'weak musical fit');
  else bits.push('musical fit not yet researched');
  if (cls.lineupStatus === 'support_tba') bits.push('support TBA');
  else if (cls.lineupStatus === 'headliner_only') bits.push('headliner only announced');
  if (comp.uk.value >= 60) bits.push('British/Irish touring act');
  if (comp.promoter.value >= 70) bits.push('known promoter');
  return bits.join(' · ');
}
