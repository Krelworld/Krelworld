// Acceptance report (brief §34): finds a real example of each scenario in the current database, or says plainly
// that none exists right now, and measures coverage, duplication, lineup and eligibility behaviour and research.
// Usage: DATA_DIR=/path/to/data node --no-warnings scripts/acceptance.mjs > report.md
// Read-only apart from the normal schema migration. Prints only what is already in the database.
import { db, all, get } from '../server/db.js';
import { routeMain, routeMoonshot } from '../server/outreach.js';
import { todayBoston, addMonths } from '../server/util.js';

db();
const today = todayBoston();
const out = [];
const p = s => out.push(s);
const firstUrl = id => get("SELECT url FROM event_sources WHERE event_id = ? AND url IS NOT NULL ORDER BY id LIMIT 1", id)?.url || '';
const perf = id => all(`SELECT a.id, a.name, a.locality, a.country, ep.role FROM event_performers ep JOIN artists a ON a.id = ep.artist_id
  WHERE ep.event_id = ? AND ep.removed = 0 ORDER BY ep.billing_order`, id);
const line = e => {
  const el = e.eligibility || {};
  const names = perf(e.id).map(x => `${x.name}${x.role === 'headliner' ? '' : ` (${x.role})`}${x.locality !== 'unknown' ? ` [${x.locality}${x.country ? ' ' + x.country : ''}]` : ''}`).join(', ');
  return `- **${e.title}** — ${e.date} · ${e.venue_slug || e.venue_raw || '?'} · lineup: ${e.lineup_status} · ${el.status || '—'}${el.category ? ` (${el.category})` : ''}\n  - Bill: ${names || '—'}\n  - Source: ${firstUrl(e.id) || '—'}${(el.reasons || []).length ? `\n  - Why: ${(el.reasons || []).slice(0, 3).join(' · ')}` : ''}`;
};
const upcoming = `date >= '${today}' AND dismissed = 0`;
const ev = (where, n = 3, order = 'date') => all(`SELECT * FROM events WHERE ${upcoming} AND ${where} ORDER BY ${order} LIMIT ${n}`);
const scenario = (title, rows, none, extra = r => '') => {
  p(`\n### ${title}`);
  if (!rows.length) { p(`_None found right now._ ${none}`); return; }
  for (const r of rows) p(line(r) + extra(r));
};
const headOf = e => perf(e.id).find(x => x.role === 'headliner' || x.role === 'co_headliner');
const byPerf = (pred, n = 3) => all(`SELECT * FROM events WHERE ${upcoming} AND kind = 'music' ORDER BY date`).filter(e => pred(perf(e.id), e)).slice(0, n);

p(`# Support Slot — acceptance report`);
p(`Generated ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC from the live database (today in Boston: ${today}). Every example below is a real listing as scraped; nothing is invented. "None found right now" means the current listings contain no such case.`);

// ---------------------------------------------------------------- metrics
p(`\n## Coverage`);
const runs = all(`SELECT r.* FROM source_runs r JOIN (SELECT source, max(id) id FROM source_runs GROUP BY source) m ON m.id = r.id ORDER BY r.source`);
p(`| Source | Last run | Items | Note |\n|---|---|---|---|`);
for (const r of runs) p(`| ${r.source} | ${r.ok ? 'ok' : '**failed**'} | ${r.items} | ${(r.message || '').replace(/\|/g, '/').slice(0, 110)} |`);
const total = get(`SELECT count(*) n FROM events WHERE ${upcoming}`).n;
const byVenue = all(`SELECT venue_slug v, count(*) n FROM events WHERE ${upcoming} GROUP BY venue_slug ORDER BY n DESC`);
p(`\nUpcoming events stored: **${total}** across ${byVenue.length} venues (${byVenue.slice(0, 12).map(v => `${v.v || 'unmatched'} ${v.n}`).join(', ')}).`);

p(`\n## Duplication`);
const multi = get(`SELECT count(*) n FROM (SELECT event_id FROM event_sources es JOIN events e ON e.id = es.event_id WHERE e.date >= '${today}' GROUP BY event_id HAVING count(DISTINCT source) > 1)`).n;
const listings = get(`SELECT count(*) n FROM event_sources es JOIN events e ON e.id = es.event_id WHERE e.date >= '${today}'`).n;
const sameSlot = all(`SELECT venue_slug, date, group_concat(id) ids FROM events WHERE ${upcoming} AND venue_slug IS NOT NULL AND status != 'cancelled' GROUP BY venue_slug, date HAVING count(*) > 1`);
const STOP = new Set(['with', 'presents', 'present', 'live', 'the', 'and', 'tour', 'night', 'show', 'special', 'guests', 'guest', 'from', 'featuring', 'feat', 'plus', 'band', 'music', 'evening', 'boston', 'somerville']);
const words = t => new Set(String(t).toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(w => w.length > 3 && !STOP.has(w)));
const suspects = [];
for (const s of sameSlot) {
  const rows = s.ids.split(',').map(id => get('SELECT id, title, time FROM events WHERE id = ?', +id));
  for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) {
    if (rows[i].time && rows[j].time && rows[i].time !== rows[j].time) continue;   // early and late shows
    const a = words(rows[i].title), shared = [...words(rows[j].title)].filter(w => a.has(w));
    if (shared.length) suspects.push(`${s.date} ${s.venue_slug}: "${rows[i].title}"${rows[i].time ? ` ${rows[i].time}` : ''} / "${rows[j].title}"${rows[j].time ? ` ${rows[j].time}` : ''}`);
  }
}
p(`${listings} source listings resolved to ${total} events; **${multi}** events are confirmed by more than one source. ${sameSlot.length} venue/date slots hold more than one event (mostly separate rooms or day-and-evening events). Pairs at the same time (or with no time) whose titles share a name, i.e. possible missed merges: **${suspects.length}**${suspects.length ? '' : '.'}`);
for (const x of suspects.slice(0, 15)) p(`- ${x}`);

p(`\n## Lineup and eligibility distribution (upcoming)`);
const dist = (col) => all(`SELECT ${col} k, count(*) n FROM events WHERE ${upcoming} GROUP BY k ORDER BY n DESC`).map(r => `${r.k ?? 'null'} ${r.n}`).join(' · ');
p(`- Lineup status: ${dist('lineup_status')}`);
p(`- Category: ${dist("json_extract(eligibility,'$.category')")}`);
p(`- Eligibility: ${dist("json_extract(eligibility,'$.status')")}`);
p(`- Kind: ${dist('kind')}`);
p(`- Flagged for manual review: ${get(`SELECT count(*) n FROM events WHERE ${upcoming} AND needs_manual_review = 1`).n}`);

p(`\n## Research`);
const inPlay = all(`SELECT DISTINCT a.* FROM artists a JOIN event_performers ep ON ep.artist_id = a.id JOIN events e ON e.id = ep.event_id
  WHERE e.date >= '${today}' AND json_extract(e.eligibility,'$.category') IN ('main','moonshot') AND ep.removed = 0`);
const cnt = f => inPlay.filter(f).length;
p(`Artists on Main/Moonshot bills: ${inPlay.length}. Researched: ${cnt(a => a.last_researched_at)}. Identity verified/likely: ${cnt(a => ['verified', 'likely', 'manual'].includes(a.identity_confidence))}; ambiguous: ${cnt(a => a.identity_confidence === 'ambiguous')}; unresolved: ${cnt(a => a.identity_confidence === 'unresolved')}. Locality known: ${cnt(a => a.locality !== 'unknown')} (local ${cnt(a => a.locality === 'local')}, touring ${cnt(a => a.locality === 'touring')}). Genre tags: ${cnt(a => (a.tags || []).length)}. Agent on record: ${cnt(a => (a.agents || []).length)}; management: ${cnt(a => (a.management || []).length)}.`);

// ---------------------------------------------------------------- scenarios
p(`\n## Scenarios`);
const tour = x => x.locality === 'touring';
scenario('Touring headliner, no support announced', ev(`lineup_status = 'headliner_only' AND json_extract(eligibility,'$.category') IN ('main','moonshot')`, 50)
  .filter(e => tour(headOf(e) || {})).slice(0, 3), 'Headliner-only bills exist, but none with a headliner confirmed as touring.');
scenario('Touring headliner with touring support', byPerf(ps => tour(ps.find(x => x.role === 'headliner') || {}) && ps.some(x => x.role !== 'headliner' && tour(x))), '');
scenario('Touring headliner with a local opener', ev(`lineup_status = 'local_support_confirmed'`, 3), 'No bill currently has a confirmed local opener.');
scenario('Touring headliner with unidentified support', byPerf(ps => tour(ps.find(x => x.role === 'headliner') || {}) && ps.some(x => x.role !== 'headliner' && x.locality === 'unknown')), '');
scenario('"Support TBA"', ev(`(lineup_status = 'support_tba' OR json_extract(eligibility,'$.supportTBA') = 1)`), 'No listing currently says support is TBA.');
for (const n of [1, 2, 3]) scenario(`Local show, ${n} band${n > 1 ? 's' : ''}`, byPerf(ps => ps.length === n && ps.every(x => x.locality === 'local')), `No upcoming bill of exactly ${n} artists all confirmed as local.`);
scenario('Duplicate listing merged across sources', all(`SELECT e.* FROM events e WHERE ${upcoming.replace(/date/, 'e.date').replace('dismissed', 'e.dismissed')} AND (SELECT count(DISTINCT source) FROM event_sources WHERE event_id = e.id) > 1 ORDER BY e.date LIMIT 3`), '',
  e => `\n  - Sources: ${all('SELECT source, url FROM event_sources WHERE event_id = ?', e.id).map(s => `${s.source} ${s.url || ''}`).join(' ; ')}`);
scenario('Conflicting lineups between sources', ev(`lineup_status = 'conflicting'`), 'Sources currently agree wherever they overlap.',
  e => `\n  - ${all('SELECT source, lineup_text FROM event_sources WHERE event_id = ?', e.id).map(s => `${s.source}: ${(s.lineup_text || '').slice(0, 90)}`).join(' ; ')}`);
const posters = all(`SELECT * FROM submissions WHERE kind IN ('poster','instagram_post') ORDER BY id DESC LIMIT 3`);
p(`\n### Poster or post revealing artists`);
p(posters.length ? posters.map(s => `- ${s.kind} #${s.id} → event ${s.event_id ?? '—'} (${s.status})`).join('\n') : '_None submitted in this database._ Posters are read only when you paste or upload one (Inbox → Paste a post or poster); the AI reader is off until a key is added, and the manual "who is on this poster" form works without it. Covered by tests: `test/acceptance.test.js`.');
const added = all(`SELECT c.*, e.title, e.date, e.venue_slug FROM event_changes c JOIN events e ON e.id = c.event_id WHERE (c.kind = 'local_support' OR (c.kind = 'lineup_added' AND c.detail LIKE '%(support)%')) AND e.date >= '${today}' ORDER BY (c.kind = 'local_support') DESC, c.id DESC LIMIT 3`);
p(`\n### Newly added (local) support`);
p(added.length ? added.map(c => `- ${c.title} — ${c.date} ${c.venue_slug}: ${c.kind} — ${c.detail}`).join('\n') : '_None in this run._ Needs two scans with a lineup change between them; a fresh database has had only one.');
const failed = all(`SELECT * FROM source_runs WHERE ok = 0 ORDER BY id DESC LIMIT 3`);
p(`\n### Failed scan`);
p(failed.length ? failed.map(r => `- ${r.source} at ${r.finished_at}: ${r.message}`).join('\n') : '_No failures in this run._');
scenario('Cancelled concert', all(`SELECT * FROM events WHERE status IN ('cancelled','postponed') ORDER BY date DESC LIMIT 3`), 'No listing is currently marked cancelled or postponed.');
scenario('British touring act', byPerf(ps => ps.some(x => x.country === 'GB' && x.role === 'headliner')), 'No headliner currently identified as British.');

p(`\n### Routing`);
const route = (where, label, expect) => {
  const rows = ev(where, 2);
  if (!rows.length) { p(`- ${label}: _none upcoming right now_.`); return; }
  for (const e of rows) { const r = routeMain(e); const who = r.primary?.name || 'no primary contact';
    p(`- ${label}: **${e.title}** ${e.date} → ${who} ${expect ? (who === expect ? '✓' : `✗ expected ${expect}`) : ''}${r.alternatives.length ? ` (alternatives: ${r.alternatives.map(a => a.name + (a.note ? ` — ${a.note}` : '')).join(', ')})` : ''}`); }
};
route(`promoter_slug = 'get-to-the-gig' AND venue_slug = 'crystal-ballroom'`, 'G2G at Crystal Ballroom', 'Jordan Prange');
route(`promoter_slug = 'get-to-the-gig' AND venue_slug != 'crystal-ballroom'`, 'G2G elsewhere', 'Annabeth Kelly');
route(`venue_slug = 'crystal-ballroom' AND COALESCE(promoter_slug,'') != 'get-to-the-gig'`, 'Crystal Ballroom, not G2G', null);

p(`\n### Moonshot at each aspirational venue`);
for (const v of all(`SELECT * FROM venues WHERE category = 'moonshot'`)) {
  const e = ev(`venue_slug = '${v.slug}' AND json_extract(eligibility,'$.category') = 'moonshot' AND kind = 'music'`, 1, "json_extract(scores,'$.total') DESC")[0];
  if (!e) { p(`- ${v.name}: _no upcoming listing in range_.`); continue; }
  const h = headOf(e); const ha = h ? get('SELECT * FROM artists WHERE id = ?', h.id) : null; const r = routeMoonshot(e, ha, v);
  p(`- ${v.name}: **${e.title}** ${e.date} · ${e.eligibility?.status} · first contact: ${r.primary ? `${r.primary.name} (${r.primary.role})` : 'none verified yet'} · ${firstUrl(e.id)}`);
}
const withAgent = all(`SELECT * FROM artists WHERE agents != '[]'`).filter(a => (a.agents || []).some(x => /north america|us|usa/i.test(x.territory || '') && x.status !== 'historic'));
p(`\n### Artist with a verified North American agent`);
p(withAgent.length ? withAgent.slice(0, 3).map(a => { const x = a.agents.find(y => /north america|us|usa/i.test(y.territory || '')); return `- ${a.name}: ${x.agency || x.name} (${x.territory}, ${x.status || 'unverified'}) — ${x.source_url || 'no source'}`; }).join('\n') : '_None on record yet._ Agents are found by Deep Research (AI, off until configured) or added by hand; the free sources rarely publish them.');
const noRoute = inPlay.filter(a => a.last_researched_at && !(a.agents || []).length && !(a.management || []).length && !a.links?.booking);
p(`\n### Artist with no discoverable contact`);
p(noRoute.length ? `${noRoute.length} researched artists have no agent, manager or booking link on record, e.g. ${noRoute.slice(0, 5).map(a => a.name).join(', ')}. For these the app recommends the venue's or promoter's public booking route instead.` : '_None._');
const beyond = all(`SELECT e.* FROM events e JOIN venues v ON v.slug = e.venue_slug WHERE e.dismissed = 0 AND v.category IN ('main','moonshot')
  AND e.date > (CASE v.category WHEN 'main' THEN '${addMonths(today, 6)}' ELSE '${addMonths(today, 12)}' END) ORDER BY e.date LIMIT 3`);
scenario('Gig outside the horizon', beyond, 'No listing at a Main or Moonshot venue is beyond its horizon.');
const manual = all(`SELECT * FROM artists WHERE manual != '{}' LIMIT 3`);
p(`\n### Manually corrected artist`);
p(manual.length ? manual.map(a => `- ${a.name}: ${JSON.stringify(a.manual).slice(0, 140)}`).join('\n') : '_None in this database._ Corrections are made from an artist page; they override scraped data and survive refreshes (covered by tests: `test/acceptance.test.js`).');
const sent = get(`SELECT count(*) n FROM outreach WHERE status != 'draft'`).n;
p(`\n### Gmail draft and duplicate-outreach prevention`);
p(`${sent} pitches logged as sent. Opening a Gmail draft never logs a send; only "Mark as sent" does, and a second pitch to the same contact for the same show is blocked with a warning (covered by tests: \`test/outreach.test.js\`).`);

console.log(out.join('\n'));
