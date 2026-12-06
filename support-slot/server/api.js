// JSON API. Every write is followed by re-evaluation of the affected events so the UI never shows
// stale eligibility or scores. Manual changes are labelled and logged.
import { VERSION } from './version.js';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { all, get, run, insert, update, now, getSetting, setSetting, DATA_DIR, PIPELINE } from './db.js';
import { norm, todayBoston, addDays, addMonths, daysBetween } from './util.js';
import { loadEventContext } from './classify.js';
import { musicScore, resetScoringCache, stars, connections, familyLabel } from './scoring.js';
import { routeMain, routeMoonshot, draft, gmailLinks, gmailUrl, outreachConflicts, templates, DEFAULT_TEMPLATES, pipelineMaintenance, followUpDate } from './outreach.js';
import { evaluate, evaluateAll, refresh, isRunning, researchQueue } from './pipeline.js';
import { bandIndex, warningsFor, toIcs } from './bandcal.js';
import { findOrCreateArtist, refreshLocality, researchArtist, researchConfidence } from './artists.js';
import { logChange } from './events.js';
import { sourceHealth, MANUAL_SOURCES, ADAPTERS } from './sources/index.js';
import { applySubmission, acceptSubmission } from './instagram.js';
import { previewFromUrl, previewFromText, saveManualGig } from './importer.js';
import { aiEnabled, researchRepresentation, aiUsage, aiLimits, AI_DEFAULTS, PRICES, clearAiCache, queueResearch, batchStatus, researchAge } from './ai.js';
import { ACTIVE_STAGES, scanAlerts, listNotifications, unreadCount, digest, markRead, alertSettings, prioritySettings, ALERT_KINDS } from './alerts.js';
import { venueIntel, addLog, setFamiliar, introDraft, relationshipFollowUps, epk, epkText, epkHtml, LOG_KINDS } from './relations.js';
import { exportCsv, backupDb, EXPORT_KINDS } from './export.js';
import { FEEDBACK_TAGS, MIN_AGREEMENT, addFeedback, removeFeedback, preferences, setTagOverride, insights } from './feedback.js';
import { instagramConfigured } from './sources/instagram_graph.js';
import { scanNews, newsItems, newsHealth, newsSettings, NEWS_DEFAULTS } from './news.js';
import { pressOverview, pressFollowUpsDue, deletePressContact, refreshDirectory, DEFAULT_LABEL_TEMPLATES, savePressContact, saveRelease, extractFacts, pressDraft, logPressSent, updatePressOutreach, pressTemplates, DEFAULT_PRESS_TEMPLATES, RELEASE_KINDS } from './press.js';
import { importData, listImports, undoImport, IMPORT_FORMAT } from './dataimport.js';

const routes = [];
const route = (method, pattern, fn) => {
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
  routes.push({ method, re, keys, fn });
};
export function match(method, pathname) {
  for (const r of routes) {
    if (r.method !== method) continue;
    const m = pathname.match(r.re);
    if (m) return { fn: r.fn, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) };
  }
  return null;
}
export class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const need = (x, msg = 'Not found') => { if (!x) throw new HttpError(404, msg); return x; };

// ---------------------------------------------------------------------------------------------
// Event summaries (gig cards)

function artistMap(ids) {
  const uniq = [...new Set(ids.filter(Boolean))];
  if (!uniq.length) return new Map();
  const rows = all(`SELECT id, name, country, locality, links, instagram_status, identity_confidence, research_confidence, scale_tier, base, manual, tags, descriptors, management, agents FROM artists WHERE id IN (${uniq.map(() => '?').join(',')})`, ...uniq);
  return new Map(rows.map(r => [r.id, r]));
}
let venueCache = null;
function venues() { return (venueCache ||= new Map(all('SELECT * FROM venues').map(v => [v.slug, v]))); }
let promoterCache = null;
function promoterNames() { return (promoterCache ||= new Map(all('SELECT slug, name FROM promoters').map(p => [p.slug, p.name]))); }
function resetCaches() { venueCache = null; promoterCache = null; }

function sourceCounts() {
  return new Map(all(`SELECT event_id, count(*) n, group_concat(DISTINCT source) s FROM event_sources WHERE missing_since IS NULL GROUP BY event_id`).map(r => [r.event_id, r]));
}

const live = x => (x || []).filter(c => c && c.status !== 'historic' && (c.email || c.url || c.name || c.agency || c.company));
function summary(e, A, V, S, X = {}) {
  const el = e.eligibility || {}; const sc = e.scores || {};
  const head = el.headliner ? A.get(el.headliner.artist_id) : null;
  const v = V.get(e.venue_slug);
  const src = S.get(e.id);
  const { components, weights, ...scoreLite } = sc;
  return {
    id: e.id, date: e.date, time: e.time, title: e.title, venue_slug: e.venue_slug, venue: v?.name || e.venue_raw, room: e.room,
    status: e.status, kind: e.kind, category: e.category, image: e.image, ticket_urls: e.ticket_urls || [], tour_name: e.tour_name,
    promoter_slug: e.promoter_slug, promoter_name: e.promoter_slug ? promoterNames().get(e.promoter_slug) || null : null, promoter_raw: e.promoter_raw, pipeline: e.pipeline, dismissed: !!e.dismissed, notes: e.notes,
    eligibility: el.status, reasons: el.reasons || [], review: el.review || [], hints: el.hints || [], bill_type: el.billType, lineup_status: e.lineup_status,
    support_tba: !!el.supportTBA, moonshot: el.moonshot, overridden: !!el.override || Object.keys(e.override || {}).length > 0,
    performers: (el.performers || []).map(p => ({ ...p, instagram: A.get(p.artist_id)?.links?.instagram || null })),
    headliner: head ? { id: head.id, name: head.name, country: head.country, base: head.base || null, locality: head.locality, instagram: head.links?.instagram || null, instagram_status: head.instagram_status, spotify: head.links?.spotify || null, bandcamp: head.links?.bandcamp || null, website: head.links?.website || null,
      research_confidence: head.research_confidence, tags: (head.tags || []).slice(0, 6).map(t => t.tag || t).filter(Boolean), has_agent: live(head.agents).length > 0, has_management: live(head.management).length > 0 } : null,
    venue_priority: v?.priority ?? 9, updated_at: e.updated_at, contacted: X.contacted?.has(e.id) || false,
    band_warnings: X.band && e.date ? warningsFor(e.date, e.id, X.band) : [],
    instagram_missing: (el.performers || []).filter(p => { const a = A.get(p.artist_id); return a && !(a.links?.instagram && a.instagram_status === 'verified'); }).length,
    scores: scoreLite, needs_review: !!e.needs_manual_review, review_reasons: e.review_reasons || [],
    sources: src ? { count: src.n, ids: src.s.split(',') } : { count: 0, ids: [] },
    dates: { discovered: e.first_discovered_at, announced: e.first_announced_at, verified: e.last_verified_at, lineup_changed: e.last_lineup_change_at, research_completed: e.research_completed_at },
  };
}

function summaries(rows) {
  const A = artistMap(rows.flatMap(r => (r.eligibility?.performers || []).map(p => p.artist_id)));
  const V = venues(); const S = sourceCounts();
  const X = { contacted: new Set(all("SELECT DISTINCT event_id FROM outreach WHERE status != 'draft'").map(r => r.event_id)), band: bandIndex() };
  return rows.map(r => summary(r, A, V, S, X));
}

const SORTS = {
  score: (a, b) => (a.scores.provisional ? 1 : 0) - (b.scores.provisional ? 1 : 0) || (b.scores.overall ?? -1) - (a.scores.overall ?? -1) || a.date.localeCompare(b.date),
  date: (a, b) => a.date.localeCompare(b.date) || (b.scores.overall ?? -1) - (a.scores.overall ?? -1),
  music: (a, b) => (b.scores.music ?? -1) - (a.scores.music ?? -1) || a.date.localeCompare(b.date),
  booking: (a, b) => (b.scores.booking ?? -1) - (a.scores.booking ?? -1) || a.date.localeCompare(b.date),
  strategic: (a, b) => (b.scores.strategic ?? -1) - (a.scores.strategic ?? -1) || a.date.localeCompare(b.date),
  confidence: (a, b) => (b.scores.confidence ?? -1) - (a.scores.confidence ?? -1),
  discovered: (a, b) => (b.dates.discovered || '').localeCompare(a.dates.discovered || ''),
  review: (a, b) => (b.scores.music ?? 55) - (a.scores.music ?? 55) || a.date.localeCompare(b.date),
  announced: (a, b) => (newKey(b) || '').localeCompare(newKey(a) || ''),
  updated: (a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''),
  venue: (a, b) => a.venue_priority - b.venue_priority || SORTS.score(a, b),
  uk: (a, b) => ukRank(a) - ukRank(b) || SORTS.score(a, b),
};
const ukRank = e => ({ GB: 0, IE: 1 }[e.headliner?.country] ?? (e.performers.some(p => ['GB', 'IE'].includes(p.country)) ? 2 : 3));
const newKey = e => e.dates.announced || e.dates.discovered;

function applyFilters(list, q) {
  const has = k => q.get(k) != null && q.get(k) !== '';
  const multi = k => (q.get(k) || '').split(',').filter(Boolean);
  if (has('venue')) { const vs = multi('venue'); list = list.filter(e => vs.includes(e.venue_slug)); }
  if (has('status')) { const s = multi('status'); list = list.filter(e => s.includes(e.eligibility)); }
  if (has('lineup')) { const s = multi('lineup'); list = list.filter(e => s.includes(e.lineup_status)); }
  if (has('bill')) { const s = multi('bill'); list = list.filter(e => s.includes(e.bill_type)); }
  if (has('promoter')) { const s = multi('promoter'); list = list.filter(e => s.includes(e.promoter_slug || 'unknown')); }
  if (has('pipeline')) { const s = multi('pipeline'); list = list.filter(e => s.includes(e.pipeline)); }
  if (has('min_stars')) { const m = +q.get('min_stars'); list = list.filter(e => (e.scores.stars ?? e.scores.music_stars ?? 0) >= m); }
  if (q.get('uk') === '1') list = list.filter(e => ['GB', 'IE'].includes(e.headliner?.country));
  if (has('country')) { const s = multi('country').map(c => c.toUpperCase()); list = list.filter(e => s.includes(e.headliner?.country || 'UNKNOWN')); }
  if (has('category')) { const s = multi('category'); list = list.filter(e => s.includes(e.category)); }
  if (has('min_confidence')) { const m = +q.get('min_confidence') / 100; list = list.filter(e => (e.scores.confidence ?? 0) >= m); }
  if (has('genre')) { const g = norm(q.get('genre')); list = list.filter(e => norm([...(e.headliner?.tags || []), ...(e.scores.music_reasons || [])].join(' ')).includes(g)); }
  if (has('new_days')) { const since = addDays(todayBoston(), -+q.get('new_days')); const base = getSetting('baseline_at', ''); list = list.filter(e => (e.dates.announced && e.dates.announced.slice(0, 10) >= since) || (e.dates.discovered > base && e.dates.discovered.slice(0, 10) >= since)); }
  if (q.get('contact') === 'contacted') list = list.filter(e => e.contacted);
  if (q.get('contact') === 'uncontacted') list = list.filter(e => !e.contacted);
  if (q.get('has_mgmt') === '1') list = list.filter(e => e.headliner?.has_management);
  if (q.get('has_agent') === '1') list = list.filter(e => e.headliner?.has_agent);
  if (q.get('ig_review') === '1') list = list.filter(e => e.instagram_missing > 0 || (e.hints || []).length);
  if (q.get('blackout') === 'hide') list = list.filter(e => !e.band_warnings.some(w => ['block', 'conflict'].includes(w.level)));
  if (q.get('blackout') === 'only') list = list.filter(e => e.band_warnings.some(w => ['block', 'conflict'].includes(w.level)));
  if (q.get('support_tba') === '1') list = list.filter(e => e.support_tba || e.lineup_status === 'support_tba');
  if (q.get('review') === '1') list = list.filter(e => e.needs_review || e.eligibility === 'investigate');
  if (q.get('unrated') === '0') list = list.filter(e => !e.scores.provisional);
  if (has('from')) list = list.filter(e => e.date >= q.get('from'));
  if (has('to')) list = list.filter(e => e.date <= q.get('to'));
  if (has('q')) { const t = norm(q.get('q')); list = list.filter(e => norm(`${e.title} ${e.venue} ${e.performers.map(p => p.name).join(' ')} ${e.promoter_slug || ''}`).includes(t)); }
  if (q.get('dismissed') !== '1') list = list.filter(e => !e.dismissed);
  const sort = SORTS[q.get('sort')] || null;
  if (sort) list.sort(sort);
  return list;
}

const UPCOMING = "date >= ?";

function listEvents(listName, q) {
  const today = todayBoston();
  let rows, defaultSort = 'score';
  switch (listName) {
    case 'main':
      rows = all(`SELECT * FROM events WHERE ${UPCOMING} AND category = 'main'`, today);
      // Default: eligible shows only. Uncertain bills live in the Review Queue (or ?status=eligible,investigate).
      if (!q.get('status')) rows = rows.filter(r => r.eligibility?.status === 'eligible');
      break;
    case 'moonshot':
      rows = all(`SELECT * FROM events WHERE ${UPCOMING} AND category = 'moonshot'`, today);
      if (!q.get('status')) rows = rows.filter(r => r.eligibility?.status !== 'excluded');
      break;
    case 'new': {
      const days = Number(q.get('days') || 7);
      const since = addDays(today, -days); const baseline = getSetting('baseline_at', '');
      rows = all(`SELECT * FROM events WHERE ${UPCOMING} AND category IN ('main','moonshot') AND kind = 'music'`, today)
        .filter(r => (r.first_announced_at && r.first_announced_at.slice(0, 10) >= since) || (r.first_discovered_at > baseline && r.first_discovered_at.slice(0, 10) >= since));
      defaultSort = 'announced';
      break;
    }
    case 'shortlist':
      rows = all(`SELECT * FROM events WHERE ${UPCOMING} AND pipeline = 'shortlisted'`, today); defaultSort = 'date'; break;
    case 'pipeline':
      rows = all(`SELECT * FROM events WHERE pipeline NOT IN ('discovered','dismissed') AND date >= ?`, addDays(today, -60)); defaultSort = 'date'; break;
    case 'review':
      rows = all(`SELECT * FROM events WHERE ${UPCOMING} AND category IN ('main','moonshot') AND dismissed = 0 AND kind = 'music' AND (needs_manual_review = 1 OR json_extract(eligibility,'$.status') = 'investigate')`, today);
      { // Not worth investigating a bill whose (researched) musical fit is clearly poor — unless sources conflict.
        const min = getSetting('review_min_music', 45);
        rows = rows.filter(r => r.scores?.music == null || r.scores.music >= min || r.lineup_status === 'conflicting');
      }
      defaultSort = 'review'; break;
    case 'calendar': {
      const from = q.get('from') || today; const to = q.get('to') || addMonths(today, 12);
      rows = all(`SELECT * FROM events WHERE date BETWEEN ? AND ? AND category IN ('main','moonshot')`, from, to); defaultSort = 'date'; break;
    }
    case 'all':
      rows = all(`SELECT * FROM events WHERE ${UPCOMING}`, today); defaultSort = 'date'; break;
    default: throw new HttpError(404, 'Unknown list');
  }
  if (!q.get('sort')) q.set('sort', defaultSort);
  const list = applyFilters(summaries(rows), q);
  const limit = Math.min(Number(q.get('limit') || 400), 1000);
  return { list: listName, total: list.length, items: list.slice(0, limit) };
}

route('GET', '/api/events', ({ q }) => listEvents(q.get('list') || 'main', q));

function artistFull(id) {
  const a = get('SELECT * FROM artists WHERE id = ?', id);
  if (!a) return null;
  const m = musicScore(a);
  return { ...a, music: m, music_stars: stars(m.score), connections: connections(a), watch: !!get('SELECT id FROM watchlist WHERE artist_id = ?', id) };
}

route('GET', '/api/events/:id', ({ params, q }) => {
  const id = +params.id;
  const ev = need(get('SELECT * FROM events WHERE id = ?', id));
  const ctx = loadEventContext(id);
  resetScoringCache();
  const [s] = summaries([ev]);
  const performers = ctx.performers.map(p => ({ performer_id: p.id, role: p.role, manual: !!p.manual, evidence: p.evidence, billing_order: p.billing_order, artist: artistFull(p.artist_id), bill: (ev.eligibility?.performers || []).find(x => x.artist_id === p.artist_id) || null }));
  const removed = all('SELECT ep.*, a.name FROM event_performers ep JOIN artists a ON a.id = ep.artist_id WHERE ep.event_id = ? AND ep.removed = 1', id);
  let routeInfo = null, msg = null;
  const cls = ev.eligibility || {};
  if (ev.category === 'main') routeInfo = routeMain(ev);
  else if (ev.category === 'moonshot') routeInfo = routeMoonshot(ev, cls.headliner ? get('SELECT * FROM artists WHERE id = ?', cls.headliner.artist_id) : null, ctx.venue);
  if (routeInfo) {
    const fan = q.get('fan') == null ? undefined : q.get('fan') === '1';
    msg = draft(ev, cls, routeInfo, ev.category === 'moonshot' ? 'moonshot' : 'main', { template: q.get('template') || undefined, fan });
    Object.assign(msg, gmailLinks(msg));
    msg.conflicts = outreachConflicts(id, { contact_id: routeInfo.primary?.id, to_email: msg.to });
  }
  const promoter = ev.promoter_slug ? get('SELECT * FROM promoters WHERE slug = ?', ev.promoter_slug) : null;
  return {
    ...s, event: ev, venue_detail: ctx.venue, promoter, performers, removed_performers: removed,
    sources: ctx.sources, changes: ctx.changes, scores_full: ev.scores, route: routeInfo, draft: msg,
    outreach: all('SELECT * FROM outreach WHERE event_id = ? ORDER BY id DESC', id),
    submissions: all('SELECT * FROM submissions WHERE event_id = ? ORDER BY id DESC', id),
  };
});

const EVENT_PATCH = ['pipeline', 'dismissed', 'notes', 'promoter_slug', 'status', 'room', 'time'];
route('PATCH', '/api/events/:id', ({ params, body }) => {
  const id = +params.id; const ev = need(get('SELECT * FROM events WHERE id = ?', id));
  const patch = {};
  for (const k of EVENT_PATCH) if (k in body) patch[k] = body[k];
  if ('dismissed' in body) { patch.dismissed = body.dismissed ? 1 : 0; if (body.dismissed) patch.pipeline = 'dismissed'; else if (ev.pipeline === 'dismissed') patch.pipeline = 'discovered'; }
  if (body.override) {
    const ov = { ...(ev.override || {}) };
    for (const [k, v] of Object.entries(body.override)) { if (v === null || v === '') delete ov[k]; else ov[k] = v; }
    patch.override = ov;
    logChange(id, 'manual', `Manual correction: ${Object.entries(body.override).map(([k, v]) => `${k} → ${v ?? 'cleared'}`).join(', ')}`);
  }
  if ('status' in body && body.status !== ev.status) logChange(id, 'status', `Manually set to ${body.status}`);
  if ('promoter_slug' in body && body.promoter_slug !== ev.promoter_slug) logChange(id, 'manual', `Promoter manually set to ${body.promoter_slug || 'unknown'}`);
  if ('pipeline' in body && !PIPELINE.includes(body.pipeline)) throw new HttpError(400, `Unknown pipeline stage ${body.pipeline}`);
  if ('pipeline' in body && body.pipeline !== ev.pipeline) logChange(id, 'pipeline', `${ev.pipeline} → ${body.pipeline}`);
  patch.updated_at = now();
  update('events', id, patch);
  resetScoringCache(); evaluate(id);
  return { ok: true };
});

// Feedback & learning (§28)
const FEEDBACK_SCOPE_LABEL = { artist: 'about an act', promoter: 'about the promoter', venue: 'about the venue' };
route('GET', '/api/feedback/tags', () => Object.entries(FEEDBACK_TAGS).map(([key, t]) => ({ key, label: t.label, scope: t.scope, scope_label: FEEDBACK_SCOPE_LABEL[t.scope] })));
route('GET', '/api/events/:id/feedback', ({ params }) => all(`SELECT f.*, a.name artist_name FROM feedback f LEFT JOIN artists a ON a.id = f.artist_id
  WHERE f.event_id = ? OR f.artist_id IN (SELECT artist_id FROM event_performers WHERE event_id = ?) OR f.promoter_slug = (SELECT promoter_slug FROM events WHERE id = ?)
  OR f.venue_slug = (SELECT venue_slug FROM events WHERE id = ?) ORDER BY f.id DESC`, +params.id, +params.id, +params.id, +params.id).map(f => ({ ...f, label: FEEDBACK_TAGS[f.tag]?.label || f.tag })));
route('POST', '/api/events/:id/feedback', ({ params, body }) => {
  const ev = need(get('SELECT id, promoter_slug, venue_slug, eligibility FROM events WHERE id = ?', +params.id));
  const r = addFeedback({ event_id: ev.id, artist_id: body.artist_id ? +body.artist_id : ev.eligibility?.headliner?.artist_id || null, promoter_slug: ev.promoter_slug, venue_slug: ev.venue_slug, tag: body.tag, note: body.note });
  // Learned preferences can touch any show sharing a genre, so everything upcoming is re-scored.
  resetScoringCache(); evaluateAll();
  return r;
});
route('DELETE', '/api/feedback/:id', ({ params }) => { removeFeedback(+params.id); resetScoringCache(); evaluateAll(); return { ok: true }; });
route('GET', '/api/preferences', () => {
  const p = preferences();
  const names = new Map(all('SELECT id, name FROM artists WHERE id IN (SELECT artist_id FROM feedback)').map(a => [a.id, a.name]));
  return {
    min_agreement: MIN_AGREEMENT, count: p.count, tags: p.tags,
    artists: [...p.artists].map(([id, x]) => ({ id, name: names.get(id), ...x })),
    promoters: [...p.promoters].map(([slug, x]) => ({ slug, name: get('SELECT name FROM promoters WHERE slug = ?', slug)?.name || slug, ...x })),
    venues: [...p.venues].map(([slug, x]) => ({ slug, name: get('SELECT name FROM venues WHERE slug = ?', slug)?.name || slug, ...x })),
    recent: all('SELECT f.*, a.name artist_name, e.title event_title FROM feedback f LEFT JOIN artists a ON a.id = f.artist_id LEFT JOIN events e ON e.id = f.event_id ORDER BY f.id DESC LIMIT 30').map(f => ({ ...f, label: FEEDBACK_TAGS[f.tag]?.label || f.tag })),
  };
});
route('PATCH', '/api/preferences/tags/:tag', ({ params, body }) => { setTagOverride(params.tag, body.mode); resetScoringCache(); evaluateAll(); return { ok: true }; });
route('GET', '/api/insights', () => insights());

// AI usage, limits, cache and batch research (ai.js). Nothing here runs unless an Anthropic API key is configured.
route('GET', '/api/ai', () => ({ ...aiUsage(), batch: batchStatus() }));
route('PATCH', '/api/ai/limits', ({ body }) => {
  const cur = aiLimits(); const next = { ...cur };
  const num = (k, lo, hi) => { if (body[k] !== undefined && Number.isFinite(+body[k])) next[k] = Math.max(lo, Math.min(hi, +body[k])); };
  num('monthly_usd', 0, 500); num('daily_usd', 0, 100); num('per_hour', 1, 200); num('min_gap_sec', 0, 120); num('freshness_days', 1, 730);
  for (const k of ['model_lineup', 'model_research']) if (PRICES[body[k]]) next[k] = body[k];
  setSetting('ai_limits', Object.fromEntries(Object.entries(next).filter(([k, v]) => v !== AI_DEFAULTS[k])));
  return { ok: true, limits: aiLimits() };
});
route('POST', '/api/ai/cache/clear', ({ body }) => { clearAiCache(body.task || null); return { ok: true }; });
route('GET', '/api/ai/batch', () => batchStatus());
route('POST', '/api/ai/batch', ({ body }) => {
  if (!aiEnabled()) throw new HttpError(400, 'AI research needs an Anthropic API key (Settings → AI).');
  let ids = Array.isArray(body.artist_ids) ? body.artist_ids.map(Number).filter(Boolean) : [];
  if (body.scope === 'moonshot_missing') {
    // Upcoming Moonshot headliners with no current agent or manager on record, stalest research first.
    ids = all(`SELECT DISTINCT a.id, a.agents, a.management FROM artists a JOIN event_performers ep ON ep.artist_id = a.id AND ep.removed = 0 AND ep.role IN ('headliner','co_headliner')
      JOIN events e ON e.id = ep.event_id WHERE e.category = 'moonshot' AND e.date >= ? AND e.dismissed = 0`, todayBoston())
      .filter(a => ![...(a.agents || []), ...(a.management || [])].some(x => x && x.status !== 'historic')).map(a => a.id);
  }
  ids = ids.filter(id => { const a = get('SELECT * FROM artists WHERE id = ?', id); const age = a && researchAge(a); return a && (!age || age.days > age.fresh_days); });
  const max = Math.max(1, Math.min(50, +body.max || 15));
  return { queued: Math.min(ids.length, max), ...queueResearch(ids.slice(0, max), id => representationFor(id)) };
});

// Tour news from music-news feeds (news.js). Stories are leads, shown with their source.
route('GET', '/api/news', ({ q }) => ({ items: newsItems({ boston: q.get('boston') === '1' }), feeds: newsHealth(), settings: newsSettings(), last_scan: getSetting('news_last_scan') }));
route('PATCH', '/api/news/:id', ({ params, body }) => { run('UPDATE news_items SET dismissed = ? WHERE id = ?', body.dismissed ? 1 : 0, +params.id); return { ok: true }; });
let newsScanning = false;
route('POST', '/api/news/scan', async () => {
  if (newsScanning) throw new HttpError(409, 'A news scan is already running');
  newsScanning = true;
  try { const s = await scanNews(); scanAlerts(); return s; } finally { newsScanning = false; }
});
route('PATCH', '/api/news/settings', ({ body }) => {
  const cur = newsSettings(); const next = { ...cur };
  if (body.enabled !== undefined) next.enabled = !!body.enabled;
  if (Array.isArray(body.disabled)) next.disabled = body.disabled.map(String).slice(0, 50);
  for (const k of ['every_min', 'burst_every_min', 'burst_from', 'burst_to', 'from_hour', 'to_hour']) if (body[k] !== undefined && Number.isFinite(+body[k])) next[k] = Math.max(0, Math.min(k.includes('min') ? 1440 : 24, Math.round(+body[k])));
  next.every_min = Math.max(30, next.every_min); next.burst_every_min = Math.max(10, next.burst_every_min);
  setSetting('news_feeds', Object.fromEntries(Object.entries(next).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(NEWS_DEFAULTS[k]))));
  return { ok: true, settings: newsSettings() };
});

route('POST', '/api/events/:id/performers', ({ params, body }) => {
  const id = +params.id; need(get('SELECT id FROM events WHERE id = ?', id));
  const name = String(body.name || '').trim(); if (!name) throw new HttpError(400, 'Name required');
  const a = findOrCreateArtist(name);
  const ex = get('SELECT * FROM event_performers WHERE event_id = ? AND artist_id = ?', id, a.id);
  const ev = { source: 'manual', text: body.evidence || 'Added manually', url: body.url || null, at: now() };
  if (ex) update('event_performers', ex.id, { removed: 0, role: body.role || ex.role, manual: 1, evidence: [...(ex.evidence || []), ev] });
  else {
    const order = get('SELECT IFNULL(MAX(billing_order), 0) + 1 n FROM event_performers WHERE event_id = ?', id).n;
    insert('event_performers', { event_id: id, artist_id: a.id, role: body.role || 'support', billing_order: order, evidence: [ev], manual: 1 });
  }
  if (body.locality && ['local', 'touring'].includes(body.locality)) {
    update('artists', a.id, { manual: { ...(a.manual || {}), locality: body.locality, locality_note: body.evidence || 'manual' } });
    refreshLocality(a.id);
  }
  update('events', id, { last_lineup_change_at: now() });
  logChange(id, 'lineup_added', `${name} added manually as ${body.role || 'support'}${body.locality ? ` (${body.locality})` : ''}`);
  resetScoringCache(); evaluate(id);
  return { ok: true, artist_id: a.id };
});

route('PATCH', '/api/events/:id/performers/:pid', ({ params, body }) => {
  const p = need(get('SELECT * FROM event_performers WHERE id = ? AND event_id = ?', +params.pid, +params.id));
  const a = get('SELECT name FROM artists WHERE id = ?', p.artist_id);
  const patch = {};
  if ('role' in body) patch.role = body.role;
  if ('removed' in body) patch.removed = body.removed ? 1 : 0;
  patch.manual = 1;
  update('event_performers', p.id, patch);
  logChange(+params.id, 'manual', `${a.name}: ${body.removed ? 'removed from bill (manual)' : body.removed === false ? 'restored to bill' : `role → ${body.role}`}`);
  update('events', +params.id, { last_lineup_change_at: now() });
  resetScoringCache(); evaluate(+params.id);
  return { ok: true };
});

async function researchEvent(id, { representation = false } = {}) {
  const ps = all('SELECT artist_id FROM event_performers WHERE event_id = ? AND removed = 0', id);
  const log = [];
  for (const p of ps) {
    const a = get('SELECT name FROM artists WHERE id = ?', p.artist_id);
    log.push(`${a.name}: ${(await researchArtist(p.artist_id)).join('; ') || 'nothing new'}`);
    if (representation && aiEnabled()) log.push(await representationFor(p.artist_id));
  }
  update('events', id, { research_completed_at: now() });
  logChange(id, 'research', 'Research run requested from the app');
  resetScoringCache(); evaluate(id);
  return log;
}
route('POST', '/api/events/:id/research', async ({ params, body }) => ({ ok: true, log: await researchEvent(+params.id, body) }));

const PRE_CONTACT = ['discovered', 'investigating', 'shortlisted', 'ready'];
// Outreach status → event pipeline stage.
const OUTREACH_TO_PIPELINE = { replied: 'in_discussion', in_discussion: 'in_discussion', provisional: 'provisional', booked: 'booked', declined: 'rejected', no_response: 'no_response', unavailable: 'unavailable' };
const OUTREACH_STATUSES = ['draft', 'sent', 'follow_up_sent', 'replied', 'in_discussion', 'provisional', 'declined', 'booked', 'no_response', 'unavailable'];

// Recording that a message was sent is always a separate, deliberate step — opening Gmail never does it.
route('POST', '/api/events/:id/outreach', ({ params, body }) => {
  const id = +params.id; const ev = need(get('SELECT * FROM events WHERE id = ?', id));
  const status = body.status || 'sent';
  if (!OUTREACH_STATUSES.includes(status)) throw new HttpError(400, `Unknown outreach status ${status}`);
  const conflicts = outreachConflicts(id, { contact_id: body.contact_id, to_email: body.to_email });
  if (status !== 'draft' && conflicts.some(c => c.level === 'block') && !body.confirm_duplicate) {
    const err = new HttpError(409, conflicts.filter(c => c.level === 'block').map(c => c.text).join(' ')); err.extra = { conflicts }; throw err;
  }
  const contact = body.contact_id ? get('SELECT org, role FROM contacts WHERE id = ?', body.contact_id) : null;
  const oid = insert('outreach', {
    event_id: id, artist_id: ev.eligibility?.headliner?.artist_id || null, contact_id: body.contact_id || null,
    to_email: body.to_email || null, to_name: body.to_name || null, org: body.org || contact?.org || null, role: body.role || contact?.role || null,
    channel: body.channel || 'email', template: body.template || null, subject: body.subject || null, body: body.body || null,
    status, sent_at: status === 'sent' ? (body.sent_at || now()) : null, follow_up_at: body.follow_up_at || (status === 'sent' ? followUpDate() : null),
    follow_up_count: 0, notes: body.notes || null, created_at: now(), updated_at: now(),
  });
  if (status === 'sent' && PRE_CONTACT.includes(ev.pipeline)) update('events', id, { pipeline: 'contacted', updated_at: now() });
  if (body.fan_confirmed != null && ev.eligibility?.headliner?.artist_id) setFan(ev.eligibility.headliner.artist_id, body.fan_confirmed);
  logChange(id, 'outreach', `Contacted ${body.to_name || body.to_email || 'contact'}${body.channel && body.channel !== 'email' ? ` via ${body.channel}` : ''}${conflicts.some(c => c.level === 'block') ? ' (duplicate confirmed)' : ''}`);
  return { ok: true, id: oid, conflicts };
});

function setFan(artistId, on) {
  const a = get('SELECT manual FROM artists WHERE id = ?', artistId); if (!a) return;
  const m = { ...(a.manual || {}) }; if (on) m.fan_confirmed = true; else delete m.fan_confirmed;
  update('artists', artistId, { manual: m, updated_at: now() });
}
route('POST', '/api/artists/:id/fan', ({ params, body }) => { need(get('SELECT id FROM artists WHERE id = ?', +params.id)); setFan(+params.id, !!body.fan); return { ok: true }; });

route('PATCH', '/api/outreach/:id', ({ params, body }) => {
  const o = need(get('SELECT * FROM outreach WHERE id = ?', +params.id));
  const patch = {};
  for (const k of ['status', 'notes', 'follow_up_at', 'subject', 'body', 'response', 'outcome', 'org', 'role', 'to_name', 'to_email']) if (k in body) patch[k] = body[k];
  if (patch.status && !OUTREACH_STATUSES.includes(patch.status)) throw new HttpError(400, `Unknown outreach status ${patch.status}`);
  if (body.follow_up_sent) {
    patch.status = 'follow_up_sent'; patch.follow_up_count = (o.follow_up_count || 0) + 1; patch.last_follow_up_at = now();
    patch.follow_up_at = followUpDate();
  }
  if (['replied', 'in_discussion', 'declined', 'booked', 'provisional'].includes(patch.status) && !o.responded_at) patch.responded_at = now();
  patch.updated_at = now(); update('outreach', o.id, patch);
  if (o.event_id) {
    const stage = body.follow_up_sent ? 'awaiting' : OUTREACH_TO_PIPELINE[patch.status];
    if (stage) { update('events', o.event_id, { pipeline: stage, updated_at: now() }); logChange(o.event_id, 'outreach', body.follow_up_sent ? `Follow-up sent to ${o.to_name || o.to_email || 'contact'}` : `Outreach marked ${patch.status.replace(/_/g, ' ')}`); }
  }
  return { ok: true };
});
route('GET', '/api/outreach', () => all(`SELECT o.*, e.title, e.date, e.venue_slug FROM outreach o LEFT JOIN events e ON e.id = o.event_id ORDER BY o.id DESC LIMIT 300`));

// ---------------------------------------------------------------------------------------------
// Viruette's own calendar

const BAND_FIELDS = ['kind', 'date', 'end_date', 'time', 'title', 'venue', 'who', 'blocks', 'local', 'event_id', 'notes'];
function bandRow(body) {
  const r = {}; for (const k of BAND_FIELDS) if (k in body) r[k] = body[k] === '' ? null : body[k];
  if (r.kind && !['booking', 'rehearsal', 'unavailable'].includes(r.kind)) throw new HttpError(400, 'Kind must be booking, rehearsal or unavailable');
  for (const k of ['date', 'end_date']) if (r[k] && !/^\d{4}-\d{2}-\d{2}$/.test(r[k])) throw new HttpError(400, `Bad ${k}`);
  if (r.end_date && r.date && r.end_date < r.date) throw new HttpError(400, 'End date is before start date');
  for (const k of ['blocks', 'local']) if (k in r) r[k] = r[k] ? 1 : 0;
  return r;
}
const bandChanged = () => { resetScoringCache(); evaluateAll(); };
route('GET', '/api/band-dates', ({ q }) => all('SELECT * FROM band_dates WHERE coalesce(end_date, date) >= ? ORDER BY date', q.get('from') || addDays(todayBoston(), -30)));
route('POST', '/api/band-dates', ({ body }) => {
  const r = bandRow(body); if (!r.kind || !r.date) throw new HttpError(400, 'Kind and date are required');
  const id = insert('band_dates', { ...r, created_at: now() }); bandChanged();
  return { ok: true, id, warnings: r.kind === 'booking' ? warningsFor(r.date, null).filter(w => w.kind !== 'booking') : [] };
});
route('PATCH', '/api/band-dates/:id', ({ params, body }) => { need(get('SELECT id FROM band_dates WHERE id = ?', +params.id)); update('band_dates', +params.id, bandRow(body)); bandChanged(); return { ok: true }; });
route('DELETE', '/api/band-dates/:id', ({ params }) => { run('DELETE FROM band_dates WHERE id = ?', +params.id); bandChanged(); return { ok: true }; });

// Calendar export. The app-wide link is authenticated; the subscribe link uses a secret token (regenerable in Settings).
export function calendarIcs() {
  const band = all('SELECT * FROM band_dates WHERE coalesce(end_date, date) >= ? ORDER BY date', addDays(todayBoston(), -60));
  const evs = all(`SELECT * FROM events WHERE date >= ? AND pipeline NOT IN ('discovered','dismissed','rejected')`, addDays(todayBoston(), -30));
  const V = venues();
  const LABEL = { investigating: 'Investigating', shortlisted: 'Shortlisted', ready: 'Ready', contacted: 'Contacted', awaiting: 'Awaiting reply', follow_up_due: 'Follow up', in_discussion: 'In discussion', provisional: 'Provisional', booked: 'BOOKED', no_response: 'No response', unavailable: 'Unavailable' };
  return toIcs({ bandDates: band, events: evs.map(e => ({ id: e.id, date: e.date, title: e.title, venue: V.get(e.venue_slug)?.name || e.venue_raw, pipeline_label: LABEL[e.pipeline], url: (e.ticket_urls || [])[0], description: `Support Slot: ${LABEL[e.pipeline] || e.pipeline}${e.time ? ' · show ' + e.time : ''}` })) });
}
route('GET', '/api/calendar.ics', () => ({ __raw: calendarIcs(), type: 'text/calendar; charset=utf-8', filename: 'support-slot.ics' }));
route('POST', '/api/calendar/token', ({ body }) => { const t = body.disable ? null : crypto.randomBytes(18).toString('base64url'); setSetting('ics_token', t); return { ok: true, token: t }; });

// ---------------------------------------------------------------------------------------------
// Dashboard

// "Since you last checked": a visit only moves the marker after 30 minutes away, so reloading the dashboard
// (or the counts refresh other pages trigger) never hides what's new.
function lastVisit(mark) {
  const v = getSetting('dashboard_visits', {}) || {};
  if (mark && (!v.last || Date.now() - Date.parse(v.last) > 30 * 60e3)) { v.prev = v.last || null; v.last = now(); setSetting('dashboard_visits', v); }
  else if (mark) { v.last = now(); setSetting('dashboard_visits', v); }
  return v.prev || null;
}
const CHANGE_LABEL = { lineup_added: 'Act added', lineup_dropped_by_source: 'Act removed', local_support: 'Local support announced', date: 'Date/venue changed', status: 'Status changed', promoter: 'Promoter', source_missing: 'Listing disappeared', eligibility: 'Eligibility changed', score: 'Rating revised' };
const UK = e => ['GB', 'IE'].includes(e.headliner?.country) && e.headliner?.locality === 'touring';

route('GET', '/api/dashboard', ({ q }) => {
  const today = todayBoston(); resetScoringCache();
  const main = listEvents('main', new URLSearchParams('sort=score&status=eligible,investigate')).items;
  const moon = listEvents('moonshot', new URLSearchParams('sort=score')).items;
  const fresh = listEvents('new', new URLSearchParams('days=7')).items;
  const review = listEvents('review', new URLSearchParams()).items;
  const followUps = all(`SELECT o.*, e.title, e.date, e.venue_slug FROM outreach o LEFT JOIN events e ON e.id = o.event_id
    WHERE o.status IN ('sent','follow_up_sent') AND o.follow_up_at IS NOT NULL AND o.follow_up_at <= ? AND e.pipeline IN ('contacted','awaiting','follow_up_due') ORDER BY o.follow_up_at`, addDays(today, 1));
  const maxFollowUps = getSetting('max_follow_ups', 1);
  const eligible = main.filter(e => e.eligibility === 'eligible');
  const investigate = main.filter(e => e.eligibility === 'investigate');
  const unread = listNotifications({ unread: true, limit: 200 });
  const actions = [];
  const seen = new Set(); const push = a => { if (a.event_id && seen.has(`${a.kind}:${a.event_id}`)) return; seen.add(`${a.kind}:${a.event_id}`); actions.push(a); };
  for (const f of followUps.slice(0, 4)) {
    const done = (f.follow_up_count || 0) >= maxFollowUps;
    push(done
      ? { kind: 'no_response', event_id: f.event_id, text: `No reply from ${f.to_name || f.to_email} about ${f.title} — mark as no response?`, why: `Contacted ${f.sent_at?.slice(0, 10)} and followed up ${f.follow_up_count}×. Your limit is ${maxFollowUps}.` }
      : { kind: 'follow_up', event_id: f.event_id, text: `Promoter response follow-up due: ${f.to_name || f.to_email} about ${f.title} (${f.date})`, why: `Contacted ${f.sent_at?.slice(0, 10)}; no reply recorded.` });
  }
  for (const l of relationshipFollowUps().slice(0, 2))
    push({ kind: 'follow_up', event_id: null, href: `#/venue/${l.venue_slug}`, text: `Relationship follow-up: ${l.person || l.org} at ${l.venue_name}`, why: `Last contact ${l.date} (${(l.kinds || []).map(k => LOG_KINDS[k]).join(', ').toLowerCase()}). A short, friendly check-in.` });
  for (const n of unread.filter(n => n.kind === 'tracked_change').slice(0, 3))
    push({ kind: 'change', event_id: n.event_id, text: n.title, why: (n.detail || '').split('\n')[0] });
  for (const e of eligible.filter(e => !e.scores.provisional && (e.scores.stars || 0) >= 4 && ['discovered', 'investigating', 'shortlisted', 'ready'].includes(e.pipeline)).slice(0, 5)) {
    const d = daysBetween(today, e.date);
    push({ kind: 'pitch', event_id: e.id, text: `${e.scores.stars}★ ${e.venue} opportunity: ${e.headliner?.name || e.title}${UK(e) ? ' (UK touring)' : ''}${e.support_tba ? ' — support TBA' : ''}`, why: `${e.date}${d < 30 ? ` — only ${d} days away` : ''}. ${e.scores.summary || ''}` });
  }
  for (const e of moon.filter(e => e.moonshot?.actionable && (e.scores.music ?? 0) >= 75 && ['discovered', 'investigating', 'shortlisted'].includes(e.pipeline)).slice(0, 3))
    push({ kind: 'moonshot', event_id: e.id, text: `${(e.scores.music ?? 0) >= 85 ? 'Exceptional Moonshot' : 'Moonshot'} at ${e.venue}: ${e.headliner?.name || e.title} (${e.date})`, why: `Musical fit ${e.scores.music_stars}★, booking potential ${e.scores.booking_stars}★ — research the right contact first.` });
  for (const n of unread.filter(n => n.kind === 'rep').slice(0, 2))
    push({ kind: 'rep', event_id: null, artist_id: n.artist_id, text: n.title, why: n.detail || '' });
  for (const e of fresh.filter(e => e.eligibility === 'eligible').slice(0, 3)) if (!actions.some(a => a.event_id === e.id))
    push({ kind: 'new', event_id: e.id, text: `New${UK(e) ? ' UK touring act' : ''}: ${e.title} — ${e.venue}, ${e.date}`, why: 'Recently announced — earliest contact gives the best chance.' });
  for (const e of review.filter(e => (e.scores.music ?? 0) >= 60 || e.lineup_status === 'support_tba').slice(0, 3))
    push({ kind: 'review', event_id: e.id, text: `Check lineup: ${e.title} (${e.date})`, why: (e.review[0] || e.reasons[0] || 'Unclear support status') });

  // Which British touring bands are coming to Boston?
  const uk = [...main, ...moon].filter(e => e.eligibility !== 'excluded' && UK(e)).sort((a, b) => a.date.localeCompare(b.date));
  // Which opportunities have changed? (last 7 days, on shows you could still pursue)
  // Settling-in within a day of discovery (promoter identified, a second source, corrections) is not news.
  const changedRows = all(`SELECT c.event_id, c.kind, c.detail, c.at FROM event_changes c JOIN events e ON e.id = c.event_id
    WHERE c.at >= ? AND e.date >= ? AND julianday(c.at) - julianday(e.first_discovered_at) > 1 AND e.dismissed = 0 AND (e.category IN ('main','moonshot') OR e.pipeline NOT IN ('discovered','dismissed'))
    AND c.kind IN (${Object.keys(CHANGE_LABEL).map(() => '?').join(',')}) ORDER BY c.id DESC`, addDays(today, -7), today, ...Object.keys(CHANGE_LABEL));
  const byEv = new Map();
  for (const c of changedRows) { if (!byEv.has(c.event_id)) byEv.set(c.event_id, { event_id: c.event_id, at: c.at, kinds: new Set(), detail: typeof c.detail === 'string' ? c.detail : JSON.stringify(c.detail) }); byEv.get(c.event_id).kinds.add(CHANGE_LABEL[c.kind]); }
  const changedEvents = new Map(summaries(all(`SELECT * FROM events WHERE id IN (${[...byEv.keys()].slice(0, 40).map(() => '?').join(',') || 'NULL'})`, ...[...byEv.keys()].slice(0, 40))).map(e => [e.id, e]));
  const changed = [...byEv.values()].filter(c => changedEvents.has(c.event_id) && changedEvents.get(c.event_id).eligibility !== 'excluded')
    .map(c => { const e = changedEvents.get(c.event_id); return { event_id: e.id, title: e.headliner?.name || e.title, date: e.date, venue: e.venue, pipeline: e.pipeline, at: c.at, kinds: [...c.kinds], detail: c.detail }; })
    // Shows you're working on first, then the most recent.
    .sort((a, b) => (ACTIVE_STAGES.includes(b.pipeline) ? 1 : 0) - (ACTIVE_STAGES.includes(a.pipeline) ? 1 : 0) || b.at.localeCompare(a.at));
  // Which promoters have I already contacted?
  const contacted = all(`SELECT o.org, o.to_name, o.to_email, o.status, o.sent_at, o.event_id, e.promoter_slug, p.name promoter_name, e.title
    FROM outreach o LEFT JOIN events e ON e.id = o.event_id LEFT JOIN promoters p ON p.slug = e.promoter_slug WHERE o.status != 'draft' ORDER BY o.sent_at DESC`);
  const byOrg = new Map();
  for (const o of contacted) {
    const key = o.promoter_name || o.org || o.to_name || o.to_email || 'Unknown';
    const g = byOrg.get(key) || { who: key, people: new Set(), count: 0, last_at: o.sent_at, last_status: o.status, last_event_id: o.event_id, last_title: o.title };
    g.count++; if (o.to_name) g.people.add(o.to_name); byOrg.set(key, g);
  }
  const promotersContacted = [...byOrg.values()].map(g => ({ ...g, people: [...g.people] }));
  const prev = lastVisit(q?.get('visit') === '1');
  const sinceLast = prev ? listEvents('new', new URLSearchParams('days=60')).items.filter(e => (e.dates.discovered || '') > prev || (e.dates.announced || '') > prev) : null;

  const health = sourceHealth();
  return {
    today, last_refresh: getSetting('last_refresh'), refreshing: isRunning(),
    metrics: {
      main_eligible: eligible.length, main_investigate: investigate.length,
      main_4plus: eligible.filter(e => (e.scores.stars || 0) >= 4).length,
      moonshots_actionable: moon.filter(e => e.moonshot?.actionable).length, moonshots_total: moon.length,
      new_7d: fresh.length, review: review.length, uk_touring: uk.length,
      shortlisted: get("SELECT count(*) n FROM events WHERE pipeline = 'shortlisted' AND date >= ?", today).n,
      contacted: get("SELECT count(*) n FROM events WHERE pipeline IN ('contacted','awaiting','follow_up_due','in_discussion','provisional') AND date >= ?", today).n,
      booked: get("SELECT count(*) n FROM events WHERE pipeline = 'booked' AND date >= ?", today).n,
      follow_ups_due: followUps.length,
      press_follow_ups: pressFollowUpsDue().length,
      radar: get('SELECT count(*) n FROM radar WHERE dismissed = 0 AND (window_end IS NULL OR window_end >= ?)', today).n,
      sources_ok: health.filter(h => h.enabled && h.last?.ok === 1).length, sources_enabled: health.filter(h => h.enabled).length,
    },
    actions: actions.slice(0, 12),
    top_main: eligible.filter(e => !e.scores.provisional).slice(0, 5),
    top_moonshots: moon.filter(e => e.moonshot?.actionable).slice(0, 4),
    newly: fresh.slice(0, 6),
    since_last: prev ? { at: prev, count: sinceLast.length, items: sinceLast.slice(0, 6) } : null,
    uk_touring: uk.slice(0, 8).map(e => ({ id: e.id, date: e.date, name: e.headliner.name, country: e.headliner.country, venue: e.venue, category: e.category, stars: e.scores.stars, provisional: !!e.scores.provisional, music: e.scores.music, lineup_status: e.lineup_status, pipeline: e.pipeline })),
    changed: changed.slice(0, 8),
    promoters_contacted: promotersContacted.slice(0, 8),
    investigate: investigate.sort((a, b) => (b.scores.music ?? -1) - (a.scores.music ?? -1)).slice(0, 5).map(e => ({ id: e.id, date: e.date, name: e.headliner?.name || e.title, venue: e.venue, why: e.review[0] || e.hints[0] || e.reasons[0] || '' })),
    unread_alerts: unreadCount(),
    alerts: unread.sort((a, b) => (a.level === 'high' ? 0 : 1) - (b.level === 'high' ? 0 : 1)).slice(0, 5),
    source_problems: health.filter(h => h.enabled && h.last && h.last.ok === 0).map(h => ({ id: h.id, name: h.name, message: h.last.message })),
  };
});

// ---------------------------------------------------------------------------------------------
// Alerts & digest

route('GET', '/api/notifications', ({ q }) => {
  const items = listNotifications({ unread: q.get('unread') === '1', limit: Math.min(Number(q.get('limit') || 150), 500) });
  return { unread: unreadCount(), items };
});
route('POST', '/api/notifications/read', ({ body }) => { markRead(body.all ? 'all' : (body.ids || []).map(Number)); return { ok: true, unread: unreadCount() }; });
route('POST', '/api/notifications/scan', () => ({ added: scanAlerts(), unread: unreadCount() }));
route('GET', '/api/digest', ({ q }) => {
  const d = digest({ hours: Math.min(Math.max(Number(q.get('hours') || 24), 1), 24 * 14) });
  // "Email it to myself" opens a Gmail draft with no recipient filled in; nothing is sent by the app.
  const gmail = gmailUrl({ to: '', subject: `Support Slot digest — ${todayBoston()}`, body: d.text }, 'full');
  return { ...d, gmail, gmail_long: gmail.length > 1800 };
});

// ---------------------------------------------------------------------------------------------
// Artists

route('GET', '/api/artists', ({ q }) => {
  const t = q.get('q') ? norm(q.get('q')) : null;
  let rows = all(`SELECT a.id, a.name, a.country, a.locality, a.base, a.links, a.instagram_status, a.identity_confidence, a.research_confidence, a.last_researched_at, a.scale_tier, a.tags, a.manual, a.similar,
      (SELECT count(*) FROM event_performers ep JOIN events e ON e.id = ep.event_id WHERE ep.artist_id = a.id AND e.date >= ? AND ep.removed = 0) upcoming,
      (SELECT 1 FROM watchlist w WHERE w.artist_id = a.id) watch
    FROM artists a`, todayBoston());
  if (t) rows = rows.filter(r => r.name && norm(r.name).includes(t));
  if (q.get('locality')) rows = rows.filter(r => r.locality === q.get('locality'));
  if (q.get('watch') === '1') rows = rows.filter(r => r.watch);
  if (q.get('upcoming') !== '0' && !t && q.get('watch') !== '1') rows = rows.filter(r => r.upcoming > 0);
  if (q.get('identity')) rows = rows.filter(r => r.identity_confidence === q.get('identity'));
  resetScoringCache();
  const out = rows.map(r => { const m = musicScore(r); const { tags, similar, ...rest } = r; return { ...rest, music: m.score, music_stars: stars(m.score), music_confidence: m.confidence }; });
  const sort = q.get('sort') || 'music';
  out.sort(sort === 'name' ? (a, b) => a.name.localeCompare(b.name) : sort === 'upcoming' ? (a, b) => b.upcoming - a.upcoming : (a, b) => (b.music ?? -1) - (a.music ?? -1) || a.name.localeCompare(b.name));
  return { total: out.length, items: out.slice(0, Number(q.get('limit') || 300)) };
});

route('GET', '/api/artists/:id', ({ params }) => {
  const id = +params.id; resetScoringCache();
  const a = need(artistFull(id));
  const events = all(`SELECT e.* FROM events e JOIN event_performers ep ON ep.event_id = e.id WHERE ep.artist_id = ? AND ep.removed = 0 ORDER BY e.date`, id);
  return {
    ...a, events: summaries(events),
    tour_dates: all('SELECT * FROM tour_dates WHERE artist_id = ? AND date >= ? ORDER BY date', id, addDays(todayBoston(), -30)),
    contacts: all('SELECT * FROM contacts WHERE artist_id = ?', id),
    radar: all('SELECT * FROM radar WHERE artist_id = ? ORDER BY window_start', id),
    reference: get('SELECT * FROM reference_artists WHERE norm = ?', a.norm),
    performances: all('SELECT * FROM performances').filter(p => (p.billed_with || []).some(n => norm(n) === a.norm) || norm(p.headliner || '') === a.norm),
    relationships: all("SELECT * FROM relationships WHERE (a_type='artist' AND a_ref = ?) OR (b_type='artist' AND b_ref = ?)", String(id), String(id)),
    ai: { enabled: aiEnabled(), research: researchAge(a), typical_usd: aiEnabled() ? aiUsage().typical.representation : null },
  };
});

const ARTIST_FIELDS = ['country', 'base', 'hometown', 'label', 'scale_tier', 'bio', 'notes', 'management', 'agents', 'instagram_status', 'disambiguation', 'name'];
function reevaluateArtist(id) {
  refreshLocality(id); resetScoringCache();
  const a = get('SELECT * FROM artists WHERE id = ?', id);
  update('artists', id, { research_confidence: researchConfidence(a) });
  for (const e of all('SELECT DISTINCT event_id FROM event_performers WHERE artist_id = ?', id)) evaluate(e.event_id);
}
route('PATCH', '/api/artists/:id', ({ params, body }) => {
  const id = +params.id; const a = need(get('SELECT * FROM artists WHERE id = ?', id));
  const patch = { updated_at: now() };
  for (const k of ARTIST_FIELDS) if (k in body) patch[k] = body[k];
  if (body.name) patch.norm = norm(body.name);
  if (body.links) {
    const links = { ...(a.links || {}) };
    for (const [k, v] of Object.entries(body.links)) { if (v === null || v === '') delete links[k]; else links[k] = v; }
    patch.links = links;
    if ('instagram' in body.links) { patch.instagram_status = body.links.instagram ? (body.instagram_status || 'verified') : null; links._instagram_source = body.links.instagram ? 'confirmed manually in the app' : undefined; }
  }
  if (body.manual) {
    const m = { ...(a.manual || {}) };
    for (const [k, v] of Object.entries(body.manual)) { if (v === null || v === '') delete m[k]; else m[k] = v; }
    patch.manual = m;
  }
  if (body.identity_confidence) patch.identity_confidence = body.identity_confidence;
  update('artists', id, patch);
  reevaluateArtist(id);
  return { ok: true };
});

route('POST', '/api/artists/:id/identity', async ({ params, body }) => {
  const id = +params.id; need(get('SELECT id FROM artists WHERE id = ?', id));
  if (body.mbid) { update('artists', id, { mbid: body.mbid, identity_confidence: 'likely' }); await researchArtist(id); update('artists', id, { identity_confidence: 'manual' }); }
  else update('artists', id, { identity_confidence: body.identity_confidence || 'manual', disambiguation: body.disambiguation ?? undefined });
  reevaluateArtist(id);
  return { ok: true };
});

async function representationFor(id, { force = false } = {}) {
  const a = get('SELECT * FROM artists WHERE id = ?', id);
  const r = await researchRepresentation(a, { force });
  if (r.from_cache) return `${a.name}: representation research from ${String(r.cached_at).slice(0, 10)} is still fresh, so it wasn't repeated (use Deep Research to force a new search)`;
  const at = now();
  const patch = { compat: { ...(a.compat || {}), representation_notes: r.research_notes, representation_at: at } };
  const keep = x => ({ ...x, verified_at: at, origin: 'ai-web-research' });
  if (r.management?.length) patch.management = [...(a.management || []).filter(m => m.origin !== 'ai-web-research'), ...r.management.map(keep)];
  if (r.agents?.length) patch.agents = [...(a.agents || []).filter(m => m.origin !== 'ai-web-research'), ...r.agents.map(keep)];
  if (r.label?.value && !a.label) patch.label = r.label.value;
  if (r.country && !a.country) patch.country = r.country.toUpperCase();
  if (r.scale_tier && r.scale_tier !== 'unknown' && !a.manual?.scale_tier) patch.scale_tier = r.scale_tier;
  if (r.official_instagram?.handle && !a.links?.instagram) {
    patch.links = { ...(a.links || {}), instagram: `https://www.instagram.com/${r.official_instagram.handle.replace(/^@/, '')}/`, _instagram_source: r.official_instagram.source_url };
    patch.instagram_status = 'unverified';
  }
  if (r.base_city?.value) {
    const ev = [...(a.locality_evidence || []), { kind: 'web_research_base', value: /boston|cambridge|somerville|massachusetts/i.test(r.base_city.value) ? 'local' : 'touring', strength: 0.7, note: `based in ${r.base_city.value}`, source: r.base_city.source_url, at }];
    patch.locality_evidence = ev; if (!a.base) patch.base = r.base_city.value;
  }
  update('artists', id, patch);
  reevaluateArtist(id);
  return `${a.name}: representation research — ${r.management?.length || 0} management, ${r.agents?.length || 0} agent entries (each with a source link)`;
}

route('POST', '/api/artists/:id/research', async ({ params, body }) => {
  const id = +params.id; need(get('SELECT id FROM artists WHERE id = ?', id));
  const log = await researchArtist(id);
  if (body.representation) {
    if (!aiEnabled()) log.push('Representation research needs the AI assistant (Settings → AI).');
    else log.push(await representationFor(id, { force: !!body.force }));
  }
  reevaluateArtist(id);
  return { ok: true, log };
});

route('POST', '/api/artists/:id/watch', ({ params, body }) => {
  const id = +params.id;
  if (body.watch === false) run('DELETE FROM watchlist WHERE artist_id = ?', id);
  else if (!get('SELECT id FROM watchlist WHERE artist_id = ?', id)) insert('watchlist', { artist_id: id, reason: body.reason || null, created_at: now() });
  return { ok: true };
});
route('POST', '/api/artists', ({ body }) => {
  const name = String(body.name || '').trim(); if (!name) throw new HttpError(400, 'Name required');
  const a = findOrCreateArtist(name);
  if (body.watch) { if (!get('SELECT id FROM watchlist WHERE artist_id = ?', a.id)) insert('watchlist', { artist_id: a.id, reason: body.reason || null, created_at: now() }); }
  return { ok: true, id: a.id };
});

// ---------------------------------------------------------------------------------------------
// Radar & watchlist

route('GET', '/api/radar', () => {
  const today = todayBoston(); resetScoringCache();
  const rows = all(`SELECT r.*, a.name, a.country, a.links, a.id artist_id FROM radar r JOIN artists a ON a.id = r.artist_id
    WHERE r.dismissed = 0 AND (r.window_end IS NULL OR r.window_end >= ? OR r.kind = 'boston_announced') ORDER BY r.window_start`, today);
  const withFit = rows.map(r => { const m = musicScore(get('SELECT * FROM artists WHERE id = ?', r.artist_id)); return { ...r, music: m.score, music_stars: stars(m.score) }; });
  const watch = all(`SELECT w.*, a.name, a.country, a.links, (SELECT count(*) FROM tour_dates t WHERE t.artist_id = a.id AND t.date >= ?) tour_dates,
      (SELECT min(e.date) FROM events e JOIN event_performers ep ON ep.event_id = e.id WHERE ep.artist_id = a.id AND e.date >= ?) next_boston
    FROM watchlist w JOIN artists a ON a.id = w.artist_id ORDER BY a.name`, today, today);
  return { leads: withFit, watchlist: watch, note: 'Speculative tour intelligence. A gap in an itinerary is not a booking and may never become one.' };
});
route('PATCH', '/api/radar/:id', ({ params, body }) => { update('radar', +params.id, { dismissed: body.dismissed ? 1 : 0 }); return { ok: true }; });

// ---------------------------------------------------------------------------------------------
// Venues, promoters, contacts, routing

route('GET', '/api/venues', () => {
  const today = todayBoston();
  const counts = new Map(all('SELECT venue_slug, count(*) n FROM events WHERE date >= ? GROUP BY venue_slug', today).map(r => [r.venue_slug, r.n]));
  const contacts = all('SELECT id, name, title, role, status, email, phone, url, active, venue_slugs, source_url, verified_at FROM contacts');
  return all('SELECT * FROM venues ORDER BY CASE category WHEN \'main\' THEN 0 WHEN \'moonshot\' THEN 1 WHEN \'proposed\' THEN 2 ELSE 3 END, priority, name')
    .map(v => ({ ...v, upcoming: counts.get(v.slug) || 0, contacts: contacts.filter(c => (c.venue_slugs || []).includes(v.slug)) }));
});
// Venue intelligence & relationship building (§23)
route('GET', '/api/venues/:slug', ({ params }) => venueIntel(params.slug));
route('POST', '/api/venues/:slug/log', ({ params, body }) => ({ ok: true, id: addLog(params.slug, body) }));
route('DELETE', '/api/contact-log/:id', ({ params }) => { run('DELETE FROM contact_log WHERE id = ?', +params.id); return { ok: true }; });
route('PATCH', '/api/contact-log/:id', ({ params, body }) => {
  const l = need(get('SELECT * FROM contact_log WHERE id = ?', +params.id));
  const patch = {};
  if ('follow_up_at' in body) patch.follow_up_at = body.follow_up_at || null;
  if ('summary' in body) patch.summary = body.summary || null;
  update('contact_log', l.id, patch); return { ok: true };
});
route('PATCH', '/api/contacts/:id/familiar', ({ params, body }) => ({ ok: true, relationship: setFamiliar(+params.id, !!body.familiar) }));
route('GET', '/api/venues/:slug/draft', ({ params, q }) => introDraft(params.slug, { contact_id: q.get('contact_id') ? +q.get('contact_id') : null, template: q.get('template') || 'venue_intro' }));
route('GET', '/api/epk', () => { const e = epk(); return { ...e, text: epkText(e) }; });
route('GET', '/api/epk.html', () => ({ __raw: epkHtml(), type: 'text/html; charset=utf-8', filename: 'Viruette-EPK.html' }));

const VENUE_FIELDS = ['name', 'category', 'priority', 'played_before', 'horizon_months', 'notes', 'capacity', 'instagram', 'website', 'calendar_url', 'booking', 'promoters', 'aliases', 'area', 'address'];
route('PATCH', '/api/venues/:slug', ({ params, body }) => {
  const v = need(get('SELECT * FROM venues WHERE slug = ?', params.slug));
  const patch = { updated_at: now() };
  for (const k of VENUE_FIELDS) if (k in body) patch[k] = body[k];
  if (patch.category && patch.category !== v.category) patch.history = [...(v.history || []), { at: now(), change: `category ${v.category} → ${patch.category}` }];
  update('venues', v.id, patch); resetCaches();
  if ('category' in body || 'horizon_months' in body || 'priority' in body || 'played_before' in body) for (const e of all('SELECT id FROM events WHERE venue_slug = ? AND date >= ?', v.slug, todayBoston())) evaluate(e.id);
  return { ok: true };
});
route('POST', '/api/venues', ({ body }) => {
  if (!body.name) throw new HttpError(400, 'Name required');
  const slug = body.slug || norm(body.name).replace(/\s+/g, '-');
  if (get('SELECT id FROM venues WHERE slug = ?', slug)) throw new HttpError(409, 'Venue exists');
  insert('venues', { slug, name: body.name, aliases: body.aliases || [], category: body.category || 'proposed', priority: body.priority || 3, capacity: body.capacity || null, area: body.area || null, notes: body.notes || null, booking: {}, ticketing: [], promoters: [], history: [], horizon_months: body.category === 'moonshot' ? 12 : 6, updated_at: now() });
  resetCaches(); return { ok: true, slug };
});

route('GET', '/api/promoters', () => all('SELECT * FROM promoters ORDER BY CASE relationship WHEN \'established\' THEN 0 WHEN \'some\' THEN 1 ELSE 2 END, name')
  .map(p => ({ ...p, upcoming: get('SELECT count(*) n FROM events WHERE promoter_slug = ? AND date >= ?', p.slug, todayBoston()).n })));
route('PATCH', '/api/promoters/:slug', ({ params, body }) => {
  const p = need(get('SELECT * FROM promoters WHERE slug = ?', params.slug));
  const patch = { updated_at: now() };
  for (const k of ['name', 'relationship', 'notes', 'instagram', 'website', 'aliases', 'public_contact']) if (k in body) patch[k] = body[k];
  update('promoters', p.id, patch); resetCaches();
  if ('relationship' in body) { resetScoringCache(); for (const e of all('SELECT id FROM events WHERE promoter_slug = ? AND date >= ?', p.slug, todayBoston())) evaluate(e.id); }
  return { ok: true };
});
route('POST', '/api/promoters', ({ body }) => {
  if (!body.name) throw new HttpError(400, 'Name required');
  const slug = body.slug || norm(body.name).replace(/\s+/g, '-');
  insert('promoters', { slug, name: body.name, aliases: body.aliases || [], relationship: body.relationship || 'none', website: body.website || null, instagram: body.instagram || null, notes: body.notes || null, public_contact: {}, updated_at: now() });
  resetCaches(); return { ok: true, slug };
});

route('GET', '/api/contacts', () => all('SELECT c.*, a.name artist_name FROM contacts c LEFT JOIN artists a ON a.id = c.artist_id ORDER BY c.active DESC, c.org, c.name'));
const CONTACT_FIELDS = ['name', 'title', 'role', 'org', 'promoter_slug', 'venue_slugs', 'artist_id', 'territory', 'email', 'phone', 'url', 'instagram', 'active', 'status', 'source_url', 'verified_at', 'relationship', 'notes'];
route('POST', '/api/contacts', ({ body }) => {
  if (!body.name || !body.role) throw new HttpError(400, 'Name and role required');
  const c = { venue_slugs: [], active: 1, status: 'user_supplied', updated_at: now() };
  for (const k of CONTACT_FIELDS) if (k in body) c[k] = body[k];
  if (c.email && !c.source_url && c.status !== 'user_supplied') c.status = 'unconfirmed';
  if (!c.verified_at) c.verified_at = todayBoston();
  return { ok: true, id: insert('contacts', c) };
});
route('PATCH', '/api/contacts/:id', ({ params, body }) => {
  need(get('SELECT id FROM contacts WHERE id = ?', +params.id));
  const patch = { updated_at: now() };
  for (const k of CONTACT_FIELDS) if (k in body) patch[k] = body[k];
  if ('active' in body) patch.active = body.active ? 1 : 0;
  update('contacts', +params.id, patch);
  return { ok: true };
});

route('GET', '/api/routing', () => all('SELECT r.*, c.name contact_name, c.email contact_email, c.active contact_active, c.status contact_status FROM routing_rules r LEFT JOIN contacts c ON c.id = r.contact_id ORDER BY r.promoter_slug, r.priority'));
route('POST', '/api/routing', ({ body }) => {
  if (!body.promoter_slug || !body.contact_id) throw new HttpError(400, 'Promoter and contact required');
  return { ok: true, id: insert('routing_rules', { promoter_slug: body.promoter_slug, venue_slug: body.venue_slug || null, contact_id: +body.contact_id, priority: +body.priority || 10, active: 1, note: body.note || null }) };
});
route('PATCH', '/api/routing/:id', ({ params, body }) => {
  const patch = {};
  for (const k of ['promoter_slug', 'venue_slug', 'contact_id', 'priority', 'note']) if (k in body) patch[k] = body[k] === '' ? null : body[k];
  if ('active' in body) patch.active = body.active ? 1 : 0;
  update('routing_rules', +params.id, patch); return { ok: true };
});
route('DELETE', '/api/routing/:id', ({ params }) => { run('DELETE FROM routing_rules WHERE id = ?', +params.id); return { ok: true }; });

route('GET', '/api/relationships', () => all('SELECT * FROM relationships ORDER BY date DESC, id DESC'));
route('POST', '/api/relationships', ({ body }) => {
  for (const k of ['a_type', 'a_ref', 'b_type', 'b_ref', 'kind']) if (!body[k]) throw new HttpError(400, `${k} required`);
  insert('relationships', { a_type: body.a_type, a_ref: String(body.a_ref), b_type: body.b_type, b_ref: String(body.b_ref), kind: body.kind, date: body.date || null, evidence: body.evidence || null, source_url: body.source_url || null, personal: body.personal ? 1 : 0 });
  resetScoringCache(); return { ok: true };
});
route('DELETE', '/api/relationships/:id', ({ params }) => { run('DELETE FROM relationships WHERE id = ?', +params.id); return { ok: true }; });

// ---------------------------------------------------------------------------------------------
// Profile, performances, references, settings

route('GET', '/api/profile', () => ({ profile: getSetting('profile', {}), performances: all('SELECT * FROM performances ORDER BY date DESC'), fingerprint: getSetting('fingerprint', {}), references: all('SELECT * FROM reference_artists ORDER BY family, name').map(r => ({ ...r, family_label: familyLabel(r.family) })) }));
route('PUT', '/api/profile', ({ body }) => {
  const cur = getSetting('profile', {});
  const next = { ...cur, ...body, updated_at: now() };
  setSetting('profile', next);
  const changedAvailability = JSON.stringify(cur.availability) !== JSON.stringify(next.availability);
  if (changedAvailability) evaluateAll();
  return { ok: true };
});
route('PUT', '/api/fingerprint', ({ body }) => { setSetting('fingerprint', body); resetScoringCache(); evaluateAll(); return { ok: true }; });

const PERF_FIELDS = ['date', 'venue_slug', 'venue_name', 'billed_with', 'headliner', 'viruette_role', 'promoter_slug', 'assessment', 'draw', 'notes', 'source_url', 'verified'];
route('POST', '/api/performances', ({ body }) => { const p = { billed_with: [], assessment: 'unassessed', verified: 1 }; for (const k of PERF_FIELDS) if (k in body) p[k] = body[k]; const id = insert('performances', p); resetScoringCache(); evaluateAll(); return { ok: true, id }; });
route('PATCH', '/api/performances/:id', ({ params, body }) => { const p = {}; for (const k of PERF_FIELDS) if (k in body) p[k] = body[k]; update('performances', +params.id, p); resetScoringCache(); evaluateAll(); return { ok: true }; });
route('DELETE', '/api/performances/:id', ({ params }) => { run('DELETE FROM performances WHERE id = ?', +params.id); resetScoringCache(); evaluateAll(); return { ok: true }; });

route('POST', '/api/references', ({ body }) => {
  if (!body.name) throw new HttpError(400, 'Name required');
  const ex = get('SELECT id FROM reference_artists WHERE norm = ?', norm(body.name));
  if (ex) update('reference_artists', ex.id, { family: body.family || 'user', weight: +body.weight || 1, country: body.country || null, kind: body.kind || 'user', note: body.note || null, active: 1 });
  else insert('reference_artists', { name: body.name, norm: norm(body.name), family: body.family || 'user', weight: +body.weight || 1, country: body.country || null, kind: body.kind || 'user', note: body.note || null, active: 1 });
  resetScoringCache(); evaluateAll(); return { ok: true };
});
route('PATCH', '/api/references/:id', ({ params, body }) => {
  const p = {}; for (const k of ['family', 'weight', 'country', 'kind', 'note', 'active']) if (k in body) p[k] = k === 'weight' ? +body[k] : k === 'active' ? (body[k] ? 1 : 0) : body[k];
  update('reference_artists', +params.id, p); resetScoringCache(); evaluateAll(); return { ok: true };
});
route('PATCH', '/api/reference-families/:family', ({ params, body }) => {
  // Scale every artist in a family at once (the "family weight" slider).
  if (body.weight != null) run('UPDATE reference_artists SET weight = ? WHERE family = ?', +body.weight, params.family);
  if (body.active != null) run('UPDATE reference_artists SET active = ? WHERE family = ?', body.active ? 1 : 0, params.family);
  resetScoringCache(); evaluateAll(); return { ok: true };
});

const SECRET_KEYS = ['ticketmaster_api_key', 'lastfm_api_key', 'ig_access_token', 'anthropic_api_key'];
// Outreach templates: the band's five messages, editable; a reset restores the original wording.
route('GET', '/api/templates', () => Object.values(templates()));
route('PUT', '/api/templates/:key', ({ params, body }) => {
  const k = params.key; if (!DEFAULT_TEMPLATES[k]) throw new HttpError(404, 'Unknown template');
  const saved = { ...(getSetting('outreach_templates', {}) || {}) };
  if (body.reset) delete saved[k];
  else {
    const t = {}; for (const f of ['subject', 'body']) if (typeof body[f] === 'string' && body[f].trim()) t[f] = body[f];
    saved[k] = { ...(saved[k] || {}), ...t };
  }
  setSetting('outreach_templates', saved);
  return templates()[k];
});

const EDITABLE_SETTINGS = ['alerts', 'priority_scan', 'spacing_days', 'follow_up_days', 'max_follow_ups', 'gmail_authuser', 'weights_main', 'weights_moonshot_booking', 'nationality_bonus', 'star_thresholds', 'main_horizon_months', 'moonshot_horizon_months', 'exclude_kinds', 'refresh_hours', 'ai_enabled', 'disabled_sources', 'generic_jsonld_pages', 'ig_user_id', 'ig_max_accounts_per_run', 'radar_max_lookups', 'research_budget', 'review_min_music', 'boston_area_towns', ...SECRET_KEYS];
route('GET', '/api/settings', () => {
  const out = {};
  for (const k of EDITABLE_SETTINGS) {
    const v = getSetting(k);
    out[k] = SECRET_KEYS.includes(k) ? { set: !!v, from_env: !!envFor(k), hint: v ? '••••' + String(v).slice(-4) : null } : v;
  }
  out.ics_token = getSetting('ics_token', null);
  out.alerts = alertSettings(); out.priority_scan = prioritySettings(); out.alert_kinds = ALERT_KINDS;
  out.last_priority_scan = getSetting('last_priority_scan', null);
  out.adapters = ADAPTERS.map(a => ({ id: a.id, name: a.name }));
  out.status = {
    ai: aiEnabled(), instagram: instagramConfigured(), ticketmaster: !!(process.env.TICKETMASTER_API_KEY || getSetting('ticketmaster_api_key')),
    lastfm: !!(process.env.LASTFM_API_KEY || getSetting('lastfm_api_key')), password: !!process.env.APP_PASSWORD,
  };
  return out;
});
const envFor = k => ({ ticketmaster_api_key: process.env.TICKETMASTER_API_KEY, lastfm_api_key: process.env.LASTFM_API_KEY, ig_access_token: process.env.IG_ACCESS_TOKEN, anthropic_api_key: process.env.ANTHROPIC_API_KEY })[k];
route('PATCH', '/api/settings', ({ body }) => {
  let rescore = false;
  for (const [k, v] of Object.entries(body)) {
    if (!EDITABLE_SETTINGS.includes(k)) throw new HttpError(400, `Unknown setting ${k}`);
    if (SECRET_KEYS.includes(k) && (v === '' || v == null)) { run('DELETE FROM settings WHERE key = ?', k); continue; }
    if (k === 'priority_scan') {
      // More frequent checks stay polite: never more often than every 30 minutes, and only for known sources.
      const ids = new Set(ADAPTERS.map(a => a.id));
      setSetting(k, { ...prioritySettings(), ...v, sources: (v.sources || []).filter(x => ids.has(x)), every_min: Math.max(30, Number(v.every_min) || 120),
        from_hour: Math.min(23, Math.max(0, Number(v.from_hour ?? 8))), to_hour: Math.min(24, Math.max(1, Number(v.to_hour ?? 22))) });
      continue;
    }
    if (k === 'alerts') { setSetting(k, { ...alertSettings(), ...v, kinds: { ...alertSettings().kinds, ...(v.kinds || {}) } }); continue; }
    setSetting(k, v);
    if (['weights_main', 'weights_moonshot_booking', 'nationality_bonus', 'star_thresholds', 'main_horizon_months', 'moonshot_horizon_months', 'exclude_kinds'].includes(k)) rescore = true;
  }
  if (rescore) { resetScoringCache(); evaluateAll(); }
  return { ok: true };
});

route('GET', '/api/export/:kind', ({ params }) => exportCsv(params.kind.replace(/\.csv$/, '')));
route('GET', '/api/backup', () => backupDb());

// ---------------------------------------------------------------------------------------------
// Press: contacts, releases, pitches. Drafts never send; a pitch is logged only when you say you sent it.
route('GET', '/api/press', () => pressOverview());
route('POST', '/api/press/contacts', ({ body }) => ({ id: savePressContact(body) }));
route('PATCH', '/api/press/contacts/:id', ({ params, body }) => { need(get('SELECT id FROM press_contacts WHERE id = ?', +params.id)); savePressContact(body, +params.id); return { ok: true }; });
route('DELETE', '/api/press/contacts/:id', ({ params }) => { deletePressContact(+params.id); return { ok: true }; });
route('POST', '/api/press/directory/reload', () => ({ ok: true, summary: refreshDirectory({ force: true }) || { note: 'No directory file installed' } }));
route('POST', '/api/press/extract', ({ body }) => ({ facts: extractFacts(body.text) }));
route('POST', '/api/press/releases', ({ body }) => {
  if (!String(body.text || '').trim() && !body.facts?.title) throw new HttpError(400, 'Paste the press release, or at least give it a title');
  const id = saveRelease({ text: body.text || '', facts: body.facts, title: body.title, kind: body.kind });
  return { id, release: get('SELECT * FROM press_releases WHERE id = ?', id) };
});
route('GET', '/api/press/releases/:id', ({ params }) => ({ release: need(get('SELECT * FROM press_releases WHERE id = ?', +params.id), 'Release not found'), kinds: RELEASE_KINDS }));
route('PATCH', '/api/press/releases/:id', ({ params, body }) => {
  const r = need(get('SELECT * FROM press_releases WHERE id = ?', +params.id), 'Release not found');
  const facts = body.facts && typeof body.facts === 'object' ? Object.fromEntries(Object.entries({ ...r.facts, ...body.facts }).map(([k, v]) => [k, typeof v === 'string' ? v.slice(0, 4000) : v])) : r.facts;
  saveRelease({ id: r.id, text: body.text ?? r.body, facts, title: body.title ?? facts.title ?? r.title, kind: body.kind ?? facts.kind ?? r.kind });
  return { ok: true };
});
route('POST', '/api/press/releases/:id/reextract', ({ params }) => { const r = need(get('SELECT * FROM press_releases WHERE id = ?', +params.id)); saveRelease({ id: r.id, text: r.body, facts: extractFacts(r.body) }); return { ok: true }; });
route('DELETE', '/api/press/releases/:id', ({ params }) => { run('DELETE FROM press_releases WHERE id = ?', +params.id); return { ok: true }; });
route('GET', '/api/press/releases/:id/draft', ({ params, q }) => pressDraft(+params.id, q.get('contact_id') ? +q.get('contact_id') : null, q.get('template') || null));
route('POST', '/api/press/outreach', ({ body }) => {
  if (!body.subject && !body.body) throw new HttpError(400, 'Nothing to log');
  return { id: logPressSent(body) };
});
route('PATCH', '/api/press/outreach/:id', ({ params, body }) => { updatePressOutreach(+params.id, body); return { ok: true }; });
route('DELETE', '/api/press/outreach/:id', ({ params }) => { run('DELETE FROM press_outreach WHERE id = ?', +params.id); return { ok: true }; });
route('PATCH', '/api/press/templates/:key', ({ params, body }) => {
  const saved = { ...(getSetting('press_templates', {}) || {}) };
  if (body.reset) { delete saved[params.key]; }
  else {
    if (typeof body.body !== 'string' || !body.body.trim()) throw new HttpError(400, 'The message is empty');
    if (!DEFAULT_PRESS_TEMPLATES[params.key] && !DEFAULT_LABEL_TEMPLATES[params.key] && !/^(press|label)_[a-z0-9_]{2,40}$/.test(params.key)) throw new HttpError(400, 'Unknown template');
    saved[params.key] = { ...(saved[params.key] || {}), subject: String(body.subject || '').slice(0, 300), body: body.body.slice(0, 6000), ...(body.label ? { label: String(body.label).slice(0, 80) } : {}) };
  }
  setSetting('press_templates', saved); return { ok: true, templates: Object.values(pressTemplates()) };
});
route('PATCH', '/api/press/style', ({ body }) => {
  const cur = getSetting('house_style', {}) || {};
  setSetting('house_style', { ...cur, ...(body.sign_off !== undefined ? { sign_off: String(body.sign_off || '').slice(0, 120) || null } : {}), ...(body.notes !== undefined ? { notes: String(body.notes || '').slice(0, 4000) || null } : {}) });
  return { ok: true };
});

// Private import (e.g. built from the band's own email history). ?dry=1 previews without saving.
route('POST', '/api/data-import', ({ body, q }) => { const r = importData(body, { dry: q.get('dry') === '1' }); resetCaches(); return r; });
route('GET', '/api/data-import', () => ({ format: IMPORT_FORMAT, imports: listImports() }));
route('POST', '/api/data-import/:id/undo', ({ params }) => { const r = undoImport(params.id); resetCaches(); return r; });

/** How much of what matters has actually been researched (upcoming Main and Moonshot shows that still qualify). */
function researchCoverage() {
  const today = todayBoston();
  const arts = all(`SELECT DISTINCT a.id, a.research_confidence, a.last_researched_at, a.identity_confidence, a.instagram_status, a.tags, a.locality, a.agents, a.management,
      MAX(CASE WHEN e.category = 'moonshot' AND ep.role IN ('headliner','co_headliner') THEN 1 ELSE 0 END) moon_head
    FROM artists a JOIN event_performers ep ON ep.artist_id = a.id JOIN events e ON e.id = ep.event_id
    WHERE e.date >= ? AND e.category IN ('main','moonshot') AND ep.removed = 0 AND e.dismissed = 0 AND IFNULL(json_extract(e.eligibility, '$.status'), '') != 'excluded' GROUP BY a.id`, today);
  const pct = (n, d) => d ? Math.round(100 * n / d) : null;
  const n = arts.length; const heads = arts.filter(a => a.moon_head);
  const evs = all(`SELECT research_completed_at FROM events WHERE date >= ? AND category IN ('main','moonshot') AND dismissed = 0 AND IFNULL(json_extract(eligibility, '$.status'), '') != 'excluded'`, today);
  return {
    artists: n,
    researched: pct(arts.filter(a => a.last_researched_at).length, n),
    genre_known: pct(arts.filter(a => (a.tags || []).length).length, n),
    locality_known: pct(arts.filter(a => a.locality && a.locality !== 'unknown').length, n),
    identity_ambiguous: arts.filter(a => a.identity_confidence === 'ambiguous').length,
    instagram_verified: pct(arts.filter(a => a.instagram_status === 'verified').length, n),
    shows: evs.length, shows_fully_researched: pct(evs.filter(e => e.research_completed_at).length, evs.length),
    moonshot_headliners: heads.length, moonshot_reps_found: pct(heads.filter(a => [...(a.agents || []), ...(a.management || [])].some(c => c.status !== 'historic')).length, heads.length),
  };
}

route('GET', '/api/sources', () => ({ coverage: researchCoverage(), exports: EXPORT_KINDS, automated: sourceHealth(), manual: MANUAL_SOURCES, last_refresh: getSetting('last_refresh'), refreshing: isRunning(), baseline_at: getSetting('baseline_at') }));

let lastRefreshPromise = null;
route('POST', '/api/refresh', ({ body }) => {
  if (isRunning()) return { ok: true, running: true, message: 'A refresh is already running.' };
  lastRefreshPromise = refresh({ research: body.research !== false, researchBudget: body.budget || getSetting('research_budget', 40), only: body.only || undefined }).catch(e => console.error('refresh failed', e));
  return { ok: true, running: true };
});
route('GET', '/api/refresh', () => ({ running: isRunning(), last: getSetting('last_refresh') }));
route('POST', '/api/research-queue', async ({ body }) => { const n = await researchQueue(body.budget || 20); evaluateAll(); return { ok: true, researched: n }; });

// ---------------------------------------------------------------------------------------------
// Manual gigs: import from a link, paste a description, or type one in. Previews save nothing.

const wrapImport = async fn => { try { return await fn(); } catch (e) { if (e.status) throw new HttpError(e.status, e.message); if (e.name === 'BlockedError') throw new HttpError(422, `That site can't be read automatically (${e.message}). Paste the description instead.`); throw new HttpError(422, `Couldn't read that page: ${e.message}`); } };
route('POST', '/api/import/url', ({ body }) => wrapImport(() => previewFromUrl(body.url)));
route('POST', '/api/import/text', ({ body }) => { if (!body.text?.trim()) throw new HttpError(400, 'Paste the event description'); return { method: 'pasted text', candidates: [previewFromText(body.text)] }; });
route('POST', '/api/gigs', ({ body }) => {
  const g = { ...body };
  if (body.artwork?.data) g.image = saveUpload(body.artwork).url;
  const r = wrapSync(() => saveManualGig(g));
  resetScoringCache(); evaluate(r.event_id);
  return { ok: true, ...r };
});
route('PATCH', '/api/events/:id/artwork', ({ params, body }) => {
  const id = +params.id; need(get('SELECT id FROM events WHERE id = ?', id));
  if (!body.artwork?.data) throw new HttpError(400, 'Choose an image');
  const img = saveUpload(body.artwork); update('events', id, { image: img.url, updated_at: now() }); logChange(id, 'manual', 'Artwork uploaded by you');
  return { ok: true, image: img.url };
});
function wrapSync(fn) { try { return fn(); } catch (e) { if (e.status) throw new HttpError(e.status, e.message); throw e; } }

// ---------------------------------------------------------------------------------------------
// Instagram / poster submissions

const UPLOADS = path.join(DATA_DIR, 'uploads');
function saveUpload(img) {
  const mt = String(img.mediaType || '');
  if (!/^image\/(png|jpeg|webp|gif)$/.test(mt)) throw new HttpError(400, 'Upload a PNG, JPEG, WebP or GIF image');
  const buf = Buffer.from(img.data, 'base64');
  if (buf.length > 8 * 1024 * 1024) throw new HttpError(413, 'Image too large (8 MB max)');
  fs.mkdirSync(UPLOADS, { recursive: true });
  const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${mt.split('/')[1].replace('jpeg', 'jpg')}`;
  fs.writeFileSync(path.join(UPLOADS, name), buf);
  return { path: name, mediaType: mt, data: img.data, url: `/uploads/${name}` };
}
route('POST', '/api/submissions', async ({ body }) => {
  const image = body.image?.data ? saveUpload(body.image) : null;
  const url = body.url ? String(body.url).trim() : null;
  if (url && !/^https:\/\/(www\.)?instagram\.com\/(p|reel|tv)\//i.test(url) && body.kind === 'instagram_post') throw new HttpError(400, 'That does not look like an Instagram post link');
  if (!url && !body.text && !image) throw new HttpError(400, 'Paste a post link with its caption, some text, or upload a poster');
  const kind = image ? 'poster' : url ? 'instagram_post' : 'text';
  const r = await applySubmission({ kind, url, text: body.text || '', image, eventId: body.event_id ? +body.event_id : null, author: body.author || null });
  return r;
});
route('GET', '/api/submissions', ({ q }) => all(`SELECT s.*, e.title event_title, e.date event_date FROM submissions s LEFT JOIN events e ON e.id = s.event_id WHERE (? = '' OR s.status = ?) ORDER BY s.id DESC LIMIT 200`, q.get('status') || '', q.get('status') || ''));
route('POST', '/api/submissions/:id/accept', ({ params, body }) => {
  if (!Array.isArray(body.performers) || !body.performers.length) throw new HttpError(400, 'Confirm at least one performer');
  const eid = acceptSubmission(+params.id, { performers: body.performers, eventId: body.event_id ? +body.event_id : null });
  resetScoringCache(); evaluate(eid);
  return { ok: true, event_id: eid };
});
route('PATCH', '/api/submissions/:id', ({ params, body }) => { update('submissions', +params.id, { status: body.status || 'rejected' }); return { ok: true }; });

// ---------------------------------------------------------------------------------------------
// Search (global) + meta

route('GET', '/api/search', ({ q }) => {
  const t = norm(q.get('q') || ''); if (t.length < 2) return { events: [], artists: [] };
  const artists = all('SELECT id, name, country, locality FROM artists').filter(a => norm(a.name).includes(t)).slice(0, 12);
  const evs = all('SELECT * FROM events WHERE date >= ?', todayBoston()).filter(e => norm(e.title + ' ' + (e.venue_raw || '')).includes(t) || (e.eligibility?.performers || []).some(p => norm(p.name).includes(t))).slice(0, 20);
  return { events: summaries(evs), artists };
});
route('GET', '/api/meta', () => ({
  version: VERSION,
  venues: all('SELECT slug, name, category FROM venues ORDER BY name'),
  promoters: all('SELECT slug, name FROM promoters ORDER BY name'),
  adapters: ADAPTERS.map(a => ({ id: a.id, name: a.name })),
  today: todayBoston(), ai: aiEnabled(),
}));
