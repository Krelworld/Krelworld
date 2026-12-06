// Instagram intelligence: automated (Graph API Business Discovery, if configured) + manual
// submissions (pasted post URL/text or uploaded poster). Both feed the same evidence path.
import { all, get, insert, update, now, getSetting } from './db.js';
import { norm, todayBoston, addDays } from './util.js';
import { instagramConfigured, businessDiscovery, mentionedHandles, captionDates, handleFromUrl } from './sources/instagram_graph.js';
import { ingestListing, logChange } from './events.js';
import { extractLineup as heuristicLineup } from './lineup.js';
import { aiEnabled, extractLineup as aiLineup } from './ai.js';

function eventsOn(mmdd, today) {
  const y = +today.slice(0, 4);
  const dates = [`${y}-${mmdd}`, `${y + 1}-${mmdd}`].filter(d => d >= today);
  return dates.flatMap(d => all('SELECT * FROM events WHERE date = ?', d));
}

/** Attach a post/poster to an event as evidence; optionally parse a lineup from it. */
export async function applySubmission({ kind, url = null, text = '', image = null, eventId = null, author = null }) {
  const subId = insert('submissions', { kind, url, text, image_path: image?.path || null, event_id: eventId, status: 'pending', created_at: now() });
  let parsed = null, method = 'none';
  if (aiEnabled() && (text || image)) {
    try {
      const ev = eventId ? get('SELECT title, date, venue_raw FROM events WHERE id = ?', eventId) : null;
      parsed = await aiLineup({ text, image, context: ev ? `Listing: ${ev.title} on ${ev.date} at ${ev.venue_raw}` : '' }); method = 'claude';
    } catch (e) { parsed = null; method = `ai-error: ${e.message}`; }
  }
  if (!parsed && text) {
    parsed = captionLineup(text);
    method = method.startsWith('ai-error') ? method + ' → heuristic' : 'heuristic';
  }
  update('submissions', subId, { parsed: { ...(parsed || {}), method, author } });
  return { id: subId, parsed, method };
}

const LEAD = /^(?:[^\p{L}\p{N}@]*)(?:tonight|tomorrow|this (?:mon|tues|wednes|thurs|fri|satur|sun)day|just announced|new show|on sale now|announcing|coming up|next week|see you)\b[^:]*:\s*/iu;
const VENUE_LEAD = /^.{0,60}?\b(?:at|@)\s+(?:the\s+)?[\w' .&-]{2,40}:\s*/i;
const LOCAL_RE = /\b(?:boston'?s own|local (?:heroes|faves|favou?rites|legends)|hometown heroes|from (?:boston|cambridge|somerville|allston|jamaica plain|quincy|medford|salem|worcester|lowell))\b\s*/i;

/** Heuristic caption reader (used when the AI assistant is off): never invents names, only reshapes text. */
export function captionLineup(text) {
  const mentions = mentionedHandles(text);
  const lines = text.split(/\n+/).map(l => l.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').trim()).filter(Boolean);
  let first = lines.find(l => /\b(with|w\/|feat|support|guests?|\+)\b/i.test(l)) || lines[0] || '';
  // "Headliner\nwith Support": a line that opens with the connector continues the line above it.
  const at = lines.indexOf(first);
  if (at > 0 && /^(?:with|w\/|\+|feat\.?|featuring|support from|special guests?)\b/i.test(first)) { first = `${lines[at - 1]} ${first}`; lines.splice(at - 1, 2, first); }
  const title = first.replace(LEAD, '').replace(VENUE_LEAD, '').replace(/\s*[-–—|]\s*(tickets?|doors|link in bio).*$/i, '').trim();
  const LOGISTICS = /\b(tickets?|link in bio|doors|presale|on sale|\d{1,2}[/.]\d{1,2}|\d{1,2}\s*(?:am|pm)|mon|tue|wed|thu|fri|sat|sun)(?:day|s|sday|nesday|rsday|urday)?\b|\bat (?:the )?[A-Z]|^#|all ages|\d+\+|\$\d/i;
  const actLines = lines.filter(l => l !== first && !LOGISTICS.test(l) && l.length < 60);
  const h = heuristicLineup({ title, lines: actLines, text, source: 'Instagram' });
  const performers = h.performers.map(p => {
    let name = p.name; let locality = 'unknown'; let handle = null;
    if (LOCAL_RE.test(name)) { locality = 'local'; name = name.replace(LOCAL_RE, '').trim(); }
    const at = name.match(/^@([A-Za-z0-9._]{1,30})$/);
    if (at) { handle = at[1]; name = at[1]; }
    // Only treat an @tag as the act's handle when the caption tags it right next to the name.
    if (!handle) { const m = text.match(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\(?@([A-Za-z0-9._]{1,30})', 'i')); if (m) handle = m[1]; }
    return { name, role: p.role, instagram_handle: handle, locality_hint: locality, evidence: p.evidence };
  }).filter(p => p.name && p.name.length > 1);
  return { performers, support_tba: h.supportTBA, mentions };
}

/** Accept a parsed submission into the event's evidence (creates an 'instagram'/'manual' source row). */
export function acceptSubmission(subId, { performers, eventId }) {
  const sub = get('SELECT * FROM submissions WHERE id = ?', subId);
  const ev = get('SELECT * FROM events WHERE id = ?', eventId || sub.event_id);
  if (!ev) throw new Error('Choose the event this post refers to');
  const listing = {
    source_event_id: sub.url || `submission-${subId}`, url: sub.url, title: ev.title, venue_raw: ev.venue_raw, date: ev.date, time: ev.time,
    lineup: { performers: performers.map((p, i) => ({ name: p.name, role: p.role === 'unknown' ? (i === 0 ? 'headliner' : 'support') : p.role, aliases: [], notes: [], evidence: p.evidence || 'manual verification' })), supportTBA: !!sub.parsed?.support_tba },
    lineup_text: sub.text, status: ev.status, kind: ev.kind, extra: {},
  };
  ingestListing(sub.kind === 'poster' ? 'poster' : sub.kind === 'instagram_post' ? 'instagram' : 'manual', listing, { sourceName: sub.kind === 'poster' ? 'Gig poster (manual)' : sub.url ? `Instagram post ${sub.url}` : 'Manual verification', eventId: ev.id });
  // Explicit locality hints from the post become artist evidence.
  for (const p of performers) {
    if (p.locality_hint && p.locality_hint !== 'unknown') {
      const a = get('SELECT id, locality_evidence FROM artists WHERE norm = ?', norm(p.name));
      if (a) update('artists', a.id, { locality_evidence: [...(a.locality_evidence || []), { kind: 'post_wording', value: p.locality_hint, strength: 0.8, note: `post says: ${p.evidence?.slice(0, 100)}`, source: sub.url || 'manual', at: now() }] });
    }
    if (p.instagram_handle) {
      const a = get('SELECT id, links FROM artists WHERE norm = ?', norm(p.name));
      // A tag on a venue/promoter poster is a strong hint but we still label it unverified until confirmed.
      if (a && !a.links?.instagram) update('artists', a.id, { links: { ...(a.links || {}), instagram: `https://www.instagram.com/${p.instagram_handle.replace(/^@/, '')}/` }, instagram_status: 'unverified' });
    }
  }
  update('submissions', subId, { status: 'applied', event_id: ev.id });
  logChange(ev.id, 'manual_verification', `Lineup evidence added from ${sub.kind.replace('_', ' ')}${sub.url ? ' ' + sub.url : ''}`);
  return ev.id;
}

/** Automated scan via Graph API: venue/promoter accounts + headliners of candidate shows. */
export async function scanInstagram() {
  if (!instagramConfigured()) return null;
  const today = todayBoston();
  const handles = new Map();
  for (const v of all("SELECT slug, instagram FROM venues WHERE category IN ('main','moonshot') AND instagram IS NOT NULL")) handles.set(v.instagram, { kind: 'venue', ref: v.slug });
  for (const p of all('SELECT slug, instagram FROM promoters WHERE instagram IS NOT NULL')) handles.set(p.instagram, { kind: 'promoter', ref: p.slug });
  const heads = all(`SELECT DISTINCT a.id, a.links FROM events e JOIN event_performers ep ON ep.event_id = e.id JOIN artists a ON a.id = ep.artist_id
                     WHERE e.date BETWEEN ? AND ? AND e.category IN ('main','moonshot') AND ep.role IN ('headliner','co_headliner') AND e.lineup_status IN ('headliner_only','support_tba','unknown')`, today, addDays(today, 200));
  for (const h of heads) { const hd = handleFromUrl(h.links?.instagram); if (hd) handles.set(hd, { kind: 'artist', ref: h.id }); }
  const max = Number(getSetting('ig_max_accounts_per_run', 40));
  let posts = 0, flagged = 0, errors = 0;
  for (const [handle, who] of [...handles].slice(0, max)) {
    let bd;
    try { bd = await businessDiscovery(handle, 20); } catch { errors++; continue; } // personal accounts are not readable — expected
    for (const post of bd.posts) {
      if (post.timestamp && post.timestamp.slice(0, 10) < addDays(today, -45)) continue;
      if (get('SELECT id FROM submissions WHERE url = ?', post.permalink)) continue;
      posts++;
      const mentions = mentionedHandles(post.caption);
      for (const mmdd of captionDates(post.caption)) {
        for (const ev of eventsOn(mmdd, today)) {
          if (who.kind === 'venue' && ev.venue_slug !== who.ref && !ev.venue_slug?.startsWith(who.ref)) continue;
          const perfHandles = all('SELECT a.links FROM event_performers ep JOIN artists a ON a.id = ep.artist_id WHERE ep.event_id = ?', ev.id).map(r => handleFromUrl(r.links?.instagram)).filter(Boolean);
          const names = all('SELECT a.norm FROM event_performers ep JOIN artists a ON a.id = ep.artist_id WHERE ep.event_id = ?', ev.id).map(r => r.norm);
          const relevant = who.kind !== 'artist' ? names.some(n => norm(post.caption).includes(n)) || mentions.some(m => perfHandles.includes(m)) : true;
          if (!relevant) continue;
          const extra = mentions.filter(m => !perfHandles.includes(m) && m !== handle && !handles.has(m));
          insert('submissions', { kind: 'instagram_post', url: post.permalink, text: post.caption, event_id: ev.id, status: 'pending', created_at: now(), parsed: { mentions, extra_mentions: extra, author: handle, method: 'graph-api' } });
          if (extra.length) {
            const rr = new Set(get('SELECT review_reasons FROM events WHERE id = ?', ev.id).review_reasons || []);
            rr.add(`Instagram post by @${handle} tags @${extra.slice(0, 4).join(', @')} — possible unlisted acts`);
            update('events', ev.id, { review_reasons: [...rr], needs_manual_review: 1 });
            logChange(ev.id, 'instagram', `@${handle} post tags accounts not on the listing: @${extra.join(', @')}`);
            flagged++;
          }
        }
      }
    }
  }
  return `Instagram: scanned ${Math.min(handles.size, max)} accounts, ${posts} new posts, ${flagged} shows flagged${errors ? `, ${errors} accounts not readable (personal accounts or rate limit)` : ''}`;
}
