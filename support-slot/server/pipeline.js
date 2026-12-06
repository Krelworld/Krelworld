// Refresh pipeline: sources → canonical events → artist research → classification → scoring.
import { scanAlerts } from './alerts.js';
import { all, get, update, now, getSetting, setSetting, run } from './db.js';
import { todayBoston, addMonths } from './util.js';
import { ADAPTERS, adapterEnabled, runAdapter } from './sources/index.js';
import { ingestListing, markMissing, recordTourDate, logChange, mergeDuplicates } from './events.js';
import { researchArtist, needsResearch, refreshLocality, tourDateEvidence } from './artists.js';
import { loadEventContext, classify } from './classify.js';
import { scoreMain, scoreMoonshot, resetScoringCache } from './scoring.js';
import { resetIndexes, resolveVenue } from './resolve.js';
import { scanInstagram } from './instagram.js';
import { updateRadar } from './radar.js';

let running = null;
export const isRunning = () => !!running;

export async function refresh(opts = {}) {
  if (running) return running;
  running = (async () => {
    const log = []; const t0 = Date.now();
    resetIndexes(); resetScoringCache();
    const today = todayBoston(); const maxH = addMonths(today, 12);
    const adapters = ADAPTERS.filter(a => adapterEnabled(a) && (!opts.only || opts.only.includes(a.id)));
    const results = await Promise.all(adapters.map(async a => [a, await runAdapter(a, opts)]));
    let created = 0, seen = 0; const outOfTown = [];
    for (const [a, r] of results) {
      if (!r.ok) { log.push(`${a.name}: FAILED — ${r.error}`); continue; }
      const ids = new Set(); let offDirectory = 0; let made = 0;
      const changeMark = get('SELECT IFNULL(max(id), 0) m FROM event_changes').m;
      for (const l of r.items) {
        if (l.date > maxH) continue;
        if (a.secondary) {
          const slug = resolveVenue(l.venue_raw); const v = slug && get('SELECT category FROM venues WHERE slug = ?', slug);
          if (!v || !['main', 'moonshot'].includes(v.category)) { offDirectory++; continue; }
        }
        const local = l.region_ok !== false && (l.extra?.state ? /^MA$/i.test(l.extra.state) : true);
        if (!local || (a.id === 'aeg_bowery' && !resolveVenue(l.venue_raw) && !/MA/.test(l.extra?.state || ''))) { outOfTown.push([l, a.id]); continue; }
        try {
          const x = ingestListing(a.id, l, { sourceName: a.name });
          ids.add(String(l.source_event_id)); seen++; if (x.created) { created++; made++; }
        } catch (e) { log.push(`${a.name}: could not ingest "${l.title}" — ${e.message}`); }
      }
      // Only a complete, successful run may mark listings missing.
      if (r.items.length) markMissing(a.id, ids, today);
      // Events this source changed (lineup, date, status, promoter…), not counting the ones it created.
      const changed = get(`SELECT count(DISTINCT event_id) n FROM event_changes WHERE id > ? AND kind NOT IN ('discovered','source_added')`, changeMark).n;
      if (r.runId) update('source_runs', r.runId, { created: made, updated: changed });
      log.push(`${a.name}: ${r.items.length} listings${offDirectory ? ` (${offDirectory} at venues outside the directory skipped)` : ''}`);
    }
    const merged = mergeDuplicates({ from: today });
    if (merged) log.push(`Merged ${merged} duplicate event${merged === 1 ? '' : 's'}`);
    // Second pass: out-of-town listings, matched against every artist now known (tour cross-reference).
    for (const [l, sid] of outOfTown) recordTourDate(l, sid);
    log.push(`${seen} Boston-area listings processed, ${created} new events; ${outOfTown.length} out-of-town listings used for tour cross-reference`);

    if (opts.research !== false) {
      const n = await researchQueue(opts.researchBudget ?? Number(process.env.RESEARCH_BUDGET || 40));
      log.push(`Researched ${n} artists`);
    }
    // A priority scan (a few high-value sources, between full refreshes) skips Instagram and tour radar.
    if (!opts.priority) {
      try { const ig = await scanInstagram(); if (ig) log.push(ig); } catch (e) { log.push(`Instagram: ${e.message}`); }
      try { const rr = await updateRadar(); if (rr) log.push(rr); } catch (e) { log.push(`Radar: ${e.message}`); }
    }
    const ev = evaluateAll();
    log.push(`Evaluated ${ev} events · whole refresh took ${Math.round((Date.now() - t0) / 1000)}s`);
    try { const n = scanAlerts(); if (n) log.push(`${n} new alert${n === 1 ? '' : 's'}`); } catch (e) { log.push(`Alerts: ${e.message}`); }
    if (opts.priority) { setSetting('last_priority_scan', { at: now(), sources: opts.only, log }); return log; }
    setSetting('last_refresh', { at: now(), log });
    // Everything found by the very first run is the baseline: it is not "newly announced".
    if (!getSetting('baseline_at')) setSetting('baseline_at', now());
    return log;
  })();
  try { return await running; } finally { running = null; }
}

/** Research artists on candidate bills first (Moonshots and Main within horizon), within a budget. */
export async function researchQueue(budget = 40) {
  const today = todayBoston();
  const rows = all(`SELECT DISTINCT a.*, MIN(CASE WHEN v.category = 'moonshot' THEN 0 WHEN v.category = 'main' THEN 1 ELSE 2 END) pri, MIN(e.date) d
    FROM artists a JOIN event_performers ep ON ep.artist_id = a.id JOIN events e ON e.id = ep.event_id LEFT JOIN venues v ON v.slug = e.venue_slug
    WHERE e.date >= ? AND e.kind = 'music' AND e.status != 'cancelled' AND IFNULL(v.category, 'proposed') IN ('main', 'moonshot')
    GROUP BY a.id ORDER BY pri, d`, today);
  const todo = rows.filter(needsResearch).slice(0, budget);
  for (const a of todo) await researchArtist(a.id);
  return todo.length;
}

/** Classify + score one event and persist the result (also used after manual edits). */
export function evaluate(eventId, done = null) {
  const ctx = loadEventContext(eventId);
  for (const p of ctx.performers) {
    tourDateEvidence(p.artist_id, ctx.ev.date);
    if (!done || !done.has(p.artist_id)) { refreshLocality(p.artist_id); done?.add(p.artist_id); }
  }
  const ctx2 = loadEventContext(eventId);
  const cls = classify(ctx2);
  let scores = {};
  if (cls.category === 'main') scores = scoreMain(ctx2, cls);
  else if (cls.category === 'moonshot') scores = scoreMoonshot(ctx2, cls);
  const prev = ctx2.ev.eligibility || {};
  if (prev.lineupStatus && prev.lineupStatus !== 'local_support_confirmed' && cls.lineupStatus === 'local_support_confirmed')
    logChange(eventId, 'local_support', 'A local support act is now on this bill');
  if (prev.status && prev.status !== cls.status) logChange(eventId, 'eligibility', `${prev.status} → ${cls.status}`);
  const prevScore = ctx2.ev.scores?.overall;
  if (prevScore != null && scores.overall != null && Math.abs(prevScore - scores.overall) >= 8) logChange(eventId, 'score', `${prevScore} → ${scores.overall}`);
  update('events', eventId, {
    category: cls.category, eligibility: cls, lineup_status: cls.lineupStatus, scores,
    needs_manual_review: cls.review.length && cls.category !== 'none' && cls.status !== 'excluded' ? 1 : 0,
    research_completed_at: ctx2.performers.length && ctx2.performers.every(p => p.research_confidence > 0) ? (ctx2.ev.research_completed_at || now()) : null,
  });
  return { cls, scores };
}

export function evaluateAll() {
  resetScoringCache();
  const rows = all('SELECT id FROM events WHERE date >= ?', todayBoston());
  const done = new Set();
  for (const r of rows) evaluate(r.id, done);
  resetScoringCache();
  return rows.length;
}
