// Tour-announcement news feeds. Music sites publish tour news through public RSS feeds, often on the morning
// tours are announced; reading them catches a Boston date before the venue's own listing has caught up.
// Feeds are fetched politely (robots.txt, throttling, our own user agent) and read as plain text only: nothing
// in a feed can change what the app does. A story is a lead, never a booking or a confirmed lineup.
import { all, get, run, insert, now, getSetting, setSetting } from './db.js';
import { fetchUrl } from './http.js';
import { decodeEntities, htmlToLines, norm } from './util.js';
import { musicScore, stars } from './scoring.js';

export const NEWS_FEEDS = [
  // BrooklynVegan and Consequence are left out: their robots.txt asks automated readers not to fetch /feed/.
  { key: 'stereogum', name: 'Stereogum', url: 'https://stereogum.com/feed/' },
  { key: 'nme', name: 'NME', url: 'https://www.nme.com/news/music/feed', note: 'UK acts announcing US dates' },
  { key: 'diy', name: 'DIY', url: 'https://diymag.com/feed/', note: 'UK acts' },
  { key: 'dork', name: 'Dork', url: 'https://readdork.com/feed/', note: 'UK acts' },
  { key: 'clash', name: 'Clash', url: 'https://www.clashmusic.com/feed/' },
  { key: 'gorillavsbear', name: 'Gorilla vs. Bear', url: 'https://www.gorillavsbear.net/feed/' },
  { key: 'loudandquiet', name: 'Loud And Quiet', url: 'https://www.loudandquiet.com/feed/' },
  { key: 'vanyaland', name: 'Vanyaland', url: 'https://vanyaland.com/feed/', note: 'Boston' },
];
export const NEWS_DEFAULTS = { enabled: true, disabled: [], every_min: 120, burst_from: 8, burst_to: 12, burst_every_min: 20, from_hour: 7, to_hour: 23 };
export const newsSettings = () => ({ ...NEWS_DEFAULTS, ...(getSetting('news_feeds', {}) || {}) });

const TOURISH = /\b(tour|tours|touring|tour dates|live dates|north american (?:dates|run|shows|leg)|u\.?s\.? (?:shows|dates|run|leg)|headline (?:shows|dates)|east coast (?:dates|shows|run))\b/i;
const NOT_TOUR = /\b(dies|died|obituary|review:|album review|ranked|best (?:albums|songs) of)\b/i;
const BOSTON = /\b(boston|somerville|cambridge,? ma|allston|brighton,? ma|medford|jamaica plain|dorchester|massachusetts)\b|,\s*ma\b/i;
const VERBS = 'announce|announces|announced|add|adds|added|share|shares|shared|unveil|unveils|unveiled|reveal|reveals|revealed|confirm|confirms|confirmed|extend|extends|extended|expand|expands|expanded|detail|details|detailed|plot|plots|plotted|map out|maps out|mapped out|book|books|booked|set|sets|return|returns|returned|reschedule|reschedules|rescheduled|launch|launches|launched|bring|brings|bringing|take|takes|taking|head|heads|heading|line up|lines up|lined up|hit|hits|hitting|go|goes|going|tour|tours|touring|will';
const SUBJECT = new RegExp(`^(.{2,80}?)\\s+(?:(?:have|has|are|is|will)\\s+(?:also\\s+)?)?(?:${VERBS})\\b`, 'i');
const NORTH_AMERICA = /\b(north americ\w*|u\.?s\.?|usa|america\w*|east coast|west coast|canada|stateside)\b/i;

const tag = (x, n) => { const m = x.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, 'i')); return m ? m[1].replace(/^<!\[CDATA\[|\]\]>$/g, '').trim() : ''; };
const linkOf = x => tag(x, 'link') || (x.match(/<link[^>]*href="([^"]+)"/i) || [])[1] || '';

/** RSS 2.0 or Atom → [{title, url, published_at, lines}]. Markup is reduced to text; scripts and styles are dropped. */
export function parseFeed(xml) {
  const items = [];
  for (const m of String(xml).matchAll(/<(item|entry)\b[\s\S]*?<\/\1>/gi)) {
    const x = m[0];
    const title = decodeEntities(tag(x, 'title').replace(/<[^>]+>/g, '')).trim();
    const url = decodeEntities(linkOf(x)).trim();
    if (!title || !/^https?:\/\//.test(url)) continue;
    const date = tag(x, 'pubDate') || tag(x, 'published') || tag(x, 'updated') || tag(x, 'dc:date');
    const html = [tag(x, 'content:encoded'), tag(x, 'description'), tag(x, 'summary'), tag(x, 'content')].sort((a, b) => b.length - a.length)[0] || '';
    const t = Date.parse(date);
    items.push({ title, url, published_at: isNaN(t) ? null : new Date(t).toISOString(), lines: htmlToLines(decodeEntities(html)).slice(0, 400) });
  }
  return items;
}

let venueCache = null;
function venues() {
  return venueCache ||= all('SELECT slug, name, aliases FROM venues').map(v => ({ slug: v.slug, name: v.name,
    res: [v.name, ...(v.aliases || [])].filter(n => n && n.length > 3).map(n => new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')}\\b`, 'i')) }));
}

/** Who and where a story is about. Boston venues count only on lines that also name Boston or a nearby city, because
 *  several venue names (Crystal Ballroom, Sonia, Paradise) exist in other cities too. */
export function analyseItem(it) {
  if (NOT_TOUR.test(it.title)) return null;
  const bostonLines = it.lines.filter(l => BOSTON.test(l) && l.length < 300).slice(0, 8);
  // Keep stories that name Boston on a tour line, or whose headline announces North American dates.
  const titleTour = TOURISH.test(it.title);
  const na = titleTour && NORTH_AMERICA.test(it.title);
  const bostonTour = bostonLines.length > 0 && (titleTour || it.lines.some(l => TOURISH.test(l)));
  if (!na && !bostonTour) return null;
  const venueHits = new Map();
  for (const l of bostonLines) for (const v of venues()) if (v.res.some(r => r.test(l))) venueHits.set(v.slug, v.name);
  const subject = (it.title.match(SUBJECT) || [])[1]?.replace(/^(?:watch|listen|hear):?\s+/i, '').trim() || null;
  const names = subject ? subject.split(/\s*(?:&|\band\b|,|\+|\bwith\b|\bx\b)\s*/i).map(s => s.replace(/^the\s+/i, 'the ').trim()).filter(s => s.length > 1) : [];
  const artists = [];
  for (const n of [subject, ...names].filter(Boolean)) {
    const a = get('SELECT id, name, country FROM artists WHERE norm = ?', norm(n));
    if (a && !artists.some(x => x.id === a.id)) artists.push(a);
  }
  return { subject, artists, boston: bostonTour, north_america: na, boston_lines: bostonTour ? bostonLines : [], venues: bostonTour ? [...venueHits].map(([slug, name]) => ({ slug, name })) : [] };
}

/** Fetch every enabled feed, store new tour stories, and alert for the ones that name Boston. */
export async function scanNews({ feeds = null } = {}) {
  const cfg = newsSettings();
  const health = getSetting('news_health', {}) || {};
  const sum = { feeds: 0, items: 0, stored: 0, boston: 0, errors: [] };
  for (const f of NEWS_FEEDS.filter(f => (!feeds || feeds.includes(f.key)) && !cfg.disabled.includes(f.key))) {
    const h = health[f.key] || {};
    try {
      const xml = await fetchUrl(f.url, { gapMs: 1500 });
      const items = parseFeed(xml);
      sum.feeds++; sum.items += items.length;
      let stored = 0;
      for (const it of items) {
        if (get('SELECT id FROM news_items WHERE url = ?', it.url)) continue;
        const a = analyseItem(it);
        if (!a) continue;
        const fit = a.artists.map(x => { try { return musicScore(get('SELECT * FROM artists WHERE id = ?', x.id)).score; } catch { return null; } }).filter(x => x != null);
        const music = fit.length ? Math.max(...fit) : null;
        insert('news_items', { feed: f.key, url: it.url, title: it.title.slice(0, 300), published_at: it.published_at, subject: a.subject,
          artist_ids: a.artists.map(x => x.id), venues: a.venues, boston: a.boston ? 1 : 0, boston_lines: a.boston_lines, music, seen_at: now(), dismissed: 0 });
        stored++; if (a.boston) sum.boston++;
      }
      sum.stored += stored;
      health[f.key] = { ...h, ok_at: now(), last_at: now(), items: items.length, stored: (h.stored || 0) + stored, error: null };
    } catch (e) {
      sum.errors.push(`${f.name}: ${e.message}`);
      health[f.key] = { ...h, last_at: now(), error: String(e.message).slice(0, 200) };
    }
  }
  setSetting('news_health', health);
  setSetting('news_last_scan', now());
  run("DELETE FROM news_items WHERE seen_at < datetime('now', '-60 days')");
  return sum;
}

/** Is a scan due? A tight loop on weekday mornings (when most tours are announced), otherwise every couple of hours. */
export function newsScanDue(hour, at = Date.now(), weekday = new Date(at).getUTCDay()) {
  const c = newsSettings();
  if (!c.enabled || hour < c.from_hour || hour >= c.to_hour) return false;
  const burst = weekday >= 1 && weekday <= 5 && hour >= c.burst_from && hour < c.burst_to;
  const every = Math.max(10, burst ? c.burst_every_min : c.every_min) * 60e3;
  const last = getSetting('news_last_scan');
  return !last || at - Date.parse(last) >= every - 30e3;
}

export function newsItems({ limit = 80, boston = false } = {}) {
  return all(`SELECT * FROM news_items WHERE dismissed = 0 ${boston ? 'AND boston = 1' : ''} ORDER BY boston DESC, COALESCE(published_at, seen_at) DESC LIMIT ?`, limit)
    .map(n => ({ ...n, feed_name: NEWS_FEEDS.find(f => f.key === n.feed)?.name || n.feed, music_stars: n.music == null ? null : stars(n.music),
      artists: (n.artist_ids || []).map(id => get('SELECT id, name, country FROM artists WHERE id = ?', id)).filter(Boolean) }))
    .map(n => ({ ...n, watched: !!get('SELECT w.id FROM watchlist w JOIN artists a ON a.id = w.artist_id WHERE a.norm = ?', norm(n.artists[0]?.name || n.subject || '')) }));
}

export function newsHealth() {
  const h = getSetting('news_health', {}) || {}; const c = newsSettings();
  return NEWS_FEEDS.map(f => ({ ...f, enabled: !c.disabled.includes(f.key), ...(h[f.key] || {}) }));
}
export const resetNewsCache = () => { venueCache = null; };
