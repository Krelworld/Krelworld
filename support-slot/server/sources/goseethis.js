// go see this (goseethis.live) — independent Boston live-music listings (~30 venues incl. Deep Cuts,
// Red Room at Cafe 939, The Lilypad, O'Brien's, Zuzu, Warehouse XI). The home page is a Next.js
// server-rendered page whose React Server Components payload (self.__next_f.push chunks) embeds
// the complete upcoming list as structured JSON: headliner, supporting_artists[], event_date,
// doors/show time, status, venue and ticket link, plus added_on (first-listed date).
// robots.txt: "Allow: /". One request per run (~2 MB). Secondary/aggregator source.
import { fetchText } from '../http.js';
import { todayBoston, decodeEntities, norm } from '../util.js';
import { extractLineup, detectStatus, classifyKind } from '../lineup.js';

const HOME = 'https://goseethis.live/';
const SRC = 'go see this';

export default {
  id: 'goseethis',
  name: 'go see this (Boston gig listings)',
  kind: 'aggregator (Next.js page data)',
  homepage: HOME,
  async fetch() {
    const html = await fetchText(HOME);
    const shows = extractShows(html);
    if (!shows) throw new Error('go see this page layout changed (no shows array in page data)');
    return parse(shows);
  },
};

/** Concatenate the RSC flight chunks and pull out the first `"shows":[…]` array. */
export function extractShows(html) {
  let flight = '';
  for (const m of html.matchAll(/<script[^>]*>\s*self\.__next_f\.push\((\[[\s\S]*?\])\)\s*<\/script>/g)) {
    try { const c = JSON.parse(m[1]); if (typeof c[1] === 'string') flight += c[1]; } catch { /* skip */ }
  }
  const key = flight.indexOf('"shows":[');
  if (key < 0) return null;
  const start = key + '"shows":'.length;
  const end = matchBracket(flight, start);
  if (end < 0) return null;
  try { return JSON.parse(flight.slice(start, end + 1)); } catch { return null; }
}

function matchBracket(s, i) {
  let depth = 0; let inStr = false;
  for (let k = i; k < s.length; k++) {
    const ch = s[k];
    if (inStr) { if (ch === '\\') k++; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true;
    else if (ch === '[' || ch === '{') depth++;
    else if (ch === ']' || ch === '}') { depth--; if (depth === 0) return k; }
  }
  return -1;
}

const STATUS = { scheduled: 'scheduled', sold_out: 'sold_out', cancelled: 'cancelled', canceled: 'cancelled', postponed: 'postponed', rescheduled: 'rescheduled' };
const hhmm = t => (t && /^\d{2}:\d{2}/.test(t) ? t.slice(0, 5) : null);

export function parse(shows, today = todayBoston()) {
  const out = [];
  for (const s of shows || []) {
    const date = String(s.event_date || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today || s.retired_at) continue;
    const title = decodeEntities(String(s.title || s.headliner || '')).replace(/\s+/g, ' ').trim(); if (!title) continue;
    const head = decodeEntities(String(s.headliner || '').trim());
    const sups = (s.supporting_artists || []).map(x => decodeEntities(String(x).trim())).filter(Boolean);
    // Use the site's structured bill when it split one out (and the headliner really appears in the
    // title — the site's own split is occasionally wrong); otherwise parse the title ("A w/ B").
    const lu = sups.length || (head && head !== title && norm(title).includes(norm(head)))
      ? extractLineup({ title, headliners: [head || title], supports: sups, text: title, source: SRC })
      : extractLineup({ title, source: SRC });
    out.push({
      source_event_id: String(s.id),
      url: `https://goseethis.live/show/${s.id}`,
      title,
      venue_raw: s.venue?.name || null,
      date, time: hhmm(s.show_time) || hhmm(s.doors_time) || hhmm(s.listed_time),
      lineup: lu,
      lineup_text: [title, sups.length ? `with ${sups.join(', ')}` : null, s.age_restriction].filter(Boolean).join('\n'),
      promoter_raw: lu.presenter || null,
      status: STATUS[s.status] || detectStatus(title) || 'scheduled',
      image: null,
      ticket_url: s.ticket_url || null,
      kind: classifyKind(title),
      extra: { added_on: s.added_on || null, doors: hhmm(s.doors_time), show: hhmm(s.show_time), age: s.age_restriction || null, venue_slug: s.venue?.slug || null, via: 'goseethis.live' },
    });
  }
  return out;
}
