// Alerts and the daily digest (brief §25–26).
// Alerts are derived from the change log and from the current state of each show, and are de-duplicated by a
// stable key, so the same fact never alerts twice. When alerts are first switched on, everything that already
// qualifies is recorded silently: the first digest is not a flood of old news.
import { all, get, run, now, getSetting, setSetting } from './db.js';
import { todayBoston, addDays, norm } from './util.js';
import { sourceHealth } from './sources/index.js';

export const ALERT_KINDS = {
  tracked_change: 'Changes to shows you are working on',
  new_top: 'New 4–5★ Main opportunities',
  uk_touring: 'Newly announced UK touring artists',
  moonshot: 'Promising Moonshots',
  rep: 'Newly identified agents or managers',
  watchlist: 'Watchlisted artists announcing Boston dates',
  news: 'Tour news naming Boston (music-news feeds)',
  no_longer: 'Shows that stopped qualifying',
  follow_up: 'Follow-ups due',
  source: 'Sources failing repeatedly',
};
const DEFAULTS = { enabled: true, min_stars: 4, moonshot_min_music: 75, new_days: 14, kinds: Object.fromEntries(Object.keys(ALERT_KINDS).map(k => [k, true])) };
export function alertSettings() {
  const s = getSetting('alerts', {}) || {};
  return { ...DEFAULTS, ...s, kinds: { ...DEFAULTS.kinds, ...(s.kinds || {}) } };
}

// Stages where the band has a stake in the show: any change to its bill matters.
export const ACTIVE_STAGES = ['shortlisted', 'ready', 'contacted', 'awaiting', 'follow_up_due', 'in_discussion', 'provisional', 'booked'];
const TRACKED = {
  lineup_added: 'Support added', lineup_dropped_by_source: 'Performer removed', local_support: 'Local support announced',
  date: 'Date or venue changed', status: 'Status changed', promoter: 'Promoter changed', source_missing: 'Listing disappeared from a source',
  eligibility: 'Eligibility changed', lineup_conflict: 'Sources disagree about the bill',
};

function notify(n, silent) {
  const r = run(`INSERT OR IGNORE INTO notifications (key, kind, level, event_id, artist_id, title, detail, created_at, read_at, silent)
    VALUES (?,?,?,?,?,?,?,?,?,?)`, n.key, n.kind, n.level || 'info', n.event_id ?? null, n.artist_id ?? null, n.title, n.detail ?? null, now(), silent ? now() : null, silent ? 1 : 0);
  return Number(r.changes) || 0;
}

const where = e => [e.venue_name || e.venue_raw, e.date].filter(Boolean).join(', ');
const liveReps = list => (list || []).filter(c => c && c.status !== 'historic' && (c.name || c.agency || c.company));

/** Scan for new alerts. Cheap (database only); safe to call after every refresh and on the scheduler tick. */
export function scanAlerts() {
  const cfg = alertSettings();
  if (!cfg.enabled) return 0;
  const silent = !getSetting('alerts_seeded_at');
  const today = todayBoston();
  let added = 0;
  const add = n => { if (cfg.kinds[n.kind]) added += notify(n, silent); };

  // 1. The change log since the last scan.
  const cursor = getSetting('alert_cursor', 0) || 0;
  const maxId = get('SELECT max(id) m FROM event_changes')?.m || 0;
  const changes = all(`SELECT c.id, c.event_id, c.kind, c.detail, e.title, e.date, e.pipeline, e.venue_raw, v.name venue_name
    FROM event_changes c JOIN events e ON e.id = c.event_id LEFT JOIN venues v ON v.slug = e.venue_slug
    WHERE c.id > ? AND e.date >= ? ORDER BY c.id`, cursor, today);
  const byEvent = new Map();
  for (const c of changes) {
    const detail = typeof c.detail === 'string' ? c.detail : JSON.stringify(c.detail);
    if (c.kind === 'watchlist') add({ key: `watchlist:${c.event_id}`, kind: 'watchlist', level: 'high', event_id: c.event_id, title: detail, detail: where(c) });
    if (ACTIVE_STAGES.includes(c.pipeline) && TRACKED[c.kind]) {
      const g = byEvent.get(c.event_id) || { c, lines: [], last: 0 };
      g.lines.push(`${TRACKED[c.kind]}: ${detail}`); g.last = c.id; byEvent.set(c.event_id, g);
    } else if (c.kind === 'eligibility' && /^eligible → /.test(detail)
      && get("SELECT 1 FROM notifications WHERE event_id = ? AND kind IN ('new_top','uk_touring','moonshot')", c.event_id)) {
      add({ key: `no_longer:${c.event_id}:${c.id}`, kind: 'no_longer', event_id: c.event_id, title: `No longer qualifies: ${c.title}`, detail: `${detail.replace('eligible → ', 'now ')} — ${where(c)}. It has left the active feed; its history is kept.` });
    }
  }
  for (const [eventId, g] of byEvent) {
    add({ key: `tracked:${eventId}:${g.last}`, kind: 'tracked_change', level: 'high', event_id: eventId, title: `${g.c.title} (${g.c.pipeline.replace(/_/g, ' ')})`, detail: `${g.lines.slice(0, 6).join('\n')}\n${where(g.c)}` });
  }
  setSetting('alert_cursor', maxId);

  // 2. Newly announced shows that qualify now (research may complete a refresh or two after discovery).
  const since = [getSetting('baseline_at'), `${addDays(today, -cfg.new_days)}T00:00:00`].filter(Boolean).sort().pop();
  const fresh = all(`SELECT e.id, e.title, e.date, e.venue_raw, e.category, e.eligibility, e.scores, e.dismissed, v.name venue_name
    FROM events e LEFT JOIN venues v ON v.slug = e.venue_slug
    WHERE e.date >= ? AND e.first_discovered_at >= ? AND e.dismissed = 0 AND e.status != 'cancelled' AND e.category IN ('main','moonshot')`, today, since);
  for (const e of fresh) {
    const el = e.eligibility || {}; const sc = e.scores || {};
    if (el.status === 'excluded') continue;
    const head = get(`SELECT a.id, a.name, a.country, a.locality FROM event_performers ep JOIN artists a ON a.id = ep.artist_id
      WHERE ep.event_id = ? AND ep.removed = 0 AND ep.role IN ('headliner','co_headliner') ORDER BY ep.role = 'headliner' DESC LIMIT 1`, e.id);
    const uk = head?.country === 'GB' && head.locality === 'touring';
    let main = null;
    if (e.category === 'main' && el.status === 'eligible' && !sc.provisional && (sc.stars || 0) >= cfg.min_stars)
      main = { key: `new_top:${e.id}`, kind: 'new_top', level: 'high', event_id: e.id, title: `${'★'.repeat(sc.stars)} ${e.title}`, detail: `${where(e)}${sc.summary ? ` — ${sc.summary}` : ''}` };
    else if (e.category === 'moonshot' && el.moonshot?.actionable && (sc.music ?? 0) >= cfg.moonshot_min_music)
      main = { key: `moonshot:${e.id}`, kind: 'moonshot', event_id: e.id, title: `Moonshot: ${e.title}`, detail: `${where(e)} — musical fit ${sc.music}. Research the right contact before writing.` };
    const ukAlert = uk && { key: `uk_touring:${e.id}`, kind: 'uk_touring', event_id: e.id, artist_id: head.id, title: `UK touring act: ${head.name}`, detail: `${where(e)} (${e.category === 'moonshot' ? 'Moonshot' : 'Main'})` };
    if (main && cfg.kinds[main.kind]) {
      // One alert per show: a UK act that is also a top opportunity is mentioned in that alert, not alerted twice.
      if (ukAlert) { main.detail = `UK touring act · ${main.detail}`; notify(ukAlert, true); }
      add(main);
    } else if (ukAlert) add(ukAlert);
  }

  // 3. Agents and managers newly found for acts on upcoming candidate shows.
  const reps = all(`SELECT DISTINCT a.id, a.name, a.agents, a.management FROM artists a JOIN event_performers ep ON ep.artist_id = a.id JOIN events e ON e.id = ep.event_id
    WHERE e.date >= ? AND e.category IN ('main','moonshot') AND ep.removed = 0 AND e.dismissed = 0`, today);
  for (const a of reps) {
    for (const [label, list] of [['Agent', a.agents], ['Management', a.management]]) {
      for (const r of liveReps(list)) {
        const who = [r.name, r.agency || r.company].filter(Boolean).join(', ');
        add({ key: `rep:${a.id}:${label}:${norm(who)}`, kind: 'rep', artist_id: a.id, title: `${label} found for ${a.name}`, detail: `${who}${r.territory ? ` (${r.territory})` : ''}${r.status === 'unconfirmed' ? ' — unconfirmed' : ''}` });
      }
    }
  }

  // 4. Follow-ups that fall due (never marks anything as "no response" by itself).
  for (const o of all(`SELECT o.id, o.event_id, o.to_name, o.to_email, o.follow_up_at, e.title FROM outreach o JOIN events e ON e.id = o.event_id
    WHERE o.status IN ('sent','follow_up_sent') AND o.follow_up_at IS NOT NULL AND o.follow_up_at <= ? AND e.pipeline IN ('contacted','awaiting','follow_up_due')`, today))
    add({ key: `follow_up:${o.id}:${o.follow_up_at}`, kind: 'follow_up', event_id: o.event_id, title: `Follow-up due: ${o.title}`, detail: `No reply recorded from ${o.to_name || o.to_email || 'your contact'} (due ${o.follow_up_at}).` });

  for (const l of all(`SELECT l.id, l.venue_slug, l.person, l.org, l.date, l.follow_up_at, v.name venue_name FROM contact_log l JOIN venues v ON v.slug = l.venue_slug
    WHERE l.follow_up_at IS NOT NULL AND l.follow_up_at <= ?`, today))
    add({ key: `rel_follow_up:${l.venue_slug}:${l.id}:${l.follow_up_at}`, kind: 'follow_up', title: `Relationship follow-up: ${l.person || l.org} (${l.venue_name})`, detail: `Last contact ${l.date}. Open the venue page to draft a short check-in.` });

  // 5. Sources that need you: repeated refusals, repeated failures, or a probable layout change.
  //    One failure can be a blip, and shows found earlier are always kept.
  for (const h of sourceHealth().filter(x => x.enabled && x.attention && x.last))
    add({ key: `source:${h.id}:${h.state}:${(h.last.started_at || '').slice(0, 10)}`, kind: 'source', title: `${h.name}: ${h.state === 'layout' ? 'probable layout change' : h.state === 'blocked' ? 'access refused' : 'failing'}`, detail: h.state_text });

  newsAlerts(add);

  if (silent) setSetting('alerts_seeded_at', now());
  return added;
}

const ORDER = Object.keys(ALERT_KINDS);
/** Tour stories from the news feeds that name Boston: an early warning before venue listings catch up. */
function newsAlerts(add) {
  const cursor = getSetting('news_alert_cursor', 0) || 0;
  const rows = all('SELECT * FROM news_items WHERE id > ? AND boston = 1 AND dismissed = 0 ORDER BY id', cursor);
  for (const n of rows) {
    const where = (n.venues || []).map(v => v.name).join(', ') || 'Boston';
    add({ key: `news:${n.url}`, kind: 'news', level: (n.venues || []).length || (n.music ?? 0) >= 70 ? 'high' : 'info', artist_id: (n.artist_ids || [])[0] ?? null,
      title: `Tour news: ${n.subject || n.title} — ${where}`, detail: `${n.title}${(n.boston_lines || [])[0] ? ` · “${n.boston_lines[0].slice(0, 160)}”` : ''} · ${n.url}` });
  }
  if (rows.length) setSetting('news_alert_cursor', rows.at(-1).id);
}

export function listNotifications({ unread = false, limit = 100, hours = null } = {}) {
  const cond = ['silent = 0'];
  if (unread) cond.push('read_at IS NULL');
  if (hours) cond.push(`created_at >= '${new Date(Date.now() - hours * 3600e3).toISOString()}'`);
  return all(`SELECT n.*, e.date event_date, e.title event_title FROM notifications n LEFT JOIN events e ON e.id = n.event_id
    WHERE ${cond.join(' AND ')} ORDER BY n.created_at DESC, n.id DESC LIMIT ?`, limit)
    // A show that has since been dismissed or has passed is no longer news.
    .filter(n => !n.event_id || (n.event_date && n.event_date >= todayBoston()));
}
export const unreadCount = () => listNotifications({ unread: true, limit: 500 }).length;

/** A concise digest of the last `hours` (default 24), grouped by the brief's categories, plus follow-ups due soon. */
export function digest({ hours = 24 } = {}) {
  const items = listNotifications({ hours, limit: 500 }).filter(n => n.kind !== 'follow_up');
  const sections = ORDER.filter(k => k !== 'follow_up').map(k => ({ kind: k, title: ALERT_KINDS[k], items: items.filter(n => n.kind === k) })).filter(s => s.items.length);
  const today = todayBoston();
  const follow = all(`SELECT o.event_id, o.to_name, o.to_email, o.follow_up_at, e.title FROM outreach o JOIN events e ON e.id = o.event_id
    WHERE o.status IN ('sent','follow_up_sent') AND o.follow_up_at IS NOT NULL AND o.follow_up_at <= ? AND e.pipeline IN ('contacted','awaiting','follow_up_due')
    ORDER BY o.follow_up_at`, addDays(today, 3));
  if (follow.length) sections.push({ kind: 'follow_up', title: 'Upcoming follow-ups (next 3 days)', items: follow.map(o => ({ event_id: o.event_id, title: o.title, detail: `${o.to_name || o.to_email || 'Contact'} — ${o.follow_up_at <= today ? 'due now' : `due ${o.follow_up_at}`}` })) });
  const text = [`Support Slot digest — ${today}`, '',
    ...(sections.length ? sections.flatMap(s => [s.title.toUpperCase(), ...s.items.map(i => `• ${i.title}${i.detail ? ` — ${i.detail.split('\n')[0]}` : ''}`), '']) : ['Nothing new worth your attention.', ''])].join('\n');
  return { since: new Date(Date.now() - hours * 3600e3).toISOString(), hours, sections, text };
}

export function markRead(ids) {
  if (ids === 'all') return run('UPDATE notifications SET read_at = ? WHERE read_at IS NULL', now());
  for (const id of ids || []) run('UPDATE notifications SET read_at = ? WHERE id = ? AND read_at IS NULL', now(), id);
}

/** Priority sources (e.g. Get To The Gig, Crystal Ballroom) are scanned more often during the day. */
export const PRIORITY_DEFAULTS = { sources: ['g2g', 'crystal_ballroom'], every_min: 120, from_hour: 8, to_hour: 22 };
export const prioritySettings = () => ({ ...PRIORITY_DEFAULTS, ...(getSetting('priority_scan', {}) || {}) });
export function priorityScanDue(hour, at = Date.now()) {
  const p = prioritySettings();
  if (!p.sources?.length || !(p.every_min >= 30) || hour < p.from_hour || hour >= p.to_hour) return null;
  const last = [getSetting('last_priority_scan')?.at, getSetting('last_refresh')?.at].filter(Boolean).map(Date.parse);
  const latest = last.length ? Math.max(...last) : 0;
  if (at - latest < p.every_min * 60e3) return null;
  // A source that answered with a bot check or a refusal is left to the normal schedule, never retried more often.
  const ok = p.sources.filter(id => !/^Blocked:/.test(get('SELECT message FROM source_runs WHERE source = ? ORDER BY id DESC LIMIT 1', id)?.message || ''));
  return ok.length ? ok : null;
}
