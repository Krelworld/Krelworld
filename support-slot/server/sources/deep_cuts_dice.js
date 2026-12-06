// Deep Cuts (Medford) — the venue's own site (Square Online) only embeds a DICE event-list widget,
// so its shows are ticketed and listed on DICE. We read DICE's public, server-rendered venue page
// (dice.fm/venue/…), which carries the full upcoming list in its Next.js page data plus schema.org
// Event JSON-LD. dice.fm robots.txt allows "/" for general agents (Content-Signal: ai-train=no —
// nothing here trains models). We deliberately do NOT call the widget's partner API with the
// widget's embedded key; only public pages are read.
// Optional enrichment: each public event page lists the billed artists with a headliner flag and
// "Presented by …"; fetched politely (cached 3 days, small cap).
import { fetchText, BlockedError } from '../http.js';
import { todayBoston, addMonths, htmlToText, decodeEntities } from '../util.js';
import { extractLineup, detectStatus, classifyKind } from '../lineup.js';

const VENUE_URL = process.env.DEEP_CUTS_DICE_URL || 'https://dice.fm/venue/deep-cuts-nd6q';
const MAX_DETAIL = Number(process.env.DICE_MAX_DETAIL || 40);
const SRC = 'DICE (Deep Cuts venue page)';

export default {
  id: 'deep_cuts_dice',
  name: 'Deep Cuts (DICE venue page)',
  kind: 'ticketing venue page (DICE public HTML/JSON-LD)',
  homepage: 'https://www.deepcuts.rocks/events',
  async fetch() {
    const html = await fetchText(VENUE_URL);
    const items = parseVenuePage(html);
    if (!items.length && !/__NEXT_DATA__|ld\+json/.test(html)) throw new Error('DICE venue page layout changed (no page data found)');
    await enrich(items);
    return items;
  },
};

// "BLOWW w/Astral Bitch" → "BLOWW w/ Astral Bitch" so the title parser sees the support marker.
const normTitle = t => decodeEntities(String(t || '')).replace(/\s+w\/(?=\S)/gi, ' w/ ').replace(/\s+/g, ' ').trim();

function nextData(html) {
  const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) return null;
  try { return JSON.parse(m[1]); } catch { return null; }
}

function mapStatus(s, title) {
  const v = String(s || '').toLowerCase();
  if (/cancel/.test(v)) return 'cancelled';
  if (/postpon/.test(v)) return 'postponed';
  if (/reschedul/.test(v)) return 'rescheduled';
  if (/sold-?out/.test(v)) return 'sold_out';
  return detectStatus(title) || 'scheduled';
}

export function parseVenuePage(html, today = todayBoston()) {
  const nd = nextData(html);
  const sections = nd?.props?.pageProps?.profile?.sections || [];
  const venueName = nd?.props?.pageProps?.profile?.venue?.name || 'Deep Cuts';
  const out = []; const seen = new Set();
  const upcoming = sections.find(s => s.key === 'upcoming') || null;
  for (const it of upcoming?.items || upcoming?.events || []) {
    const e = it.event || it; if (!e?.id || seen.has(e.id)) continue;
    const start = e.dates?.event_start_date || '';
    const date = start.slice(0, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today) continue;
    seen.add(e.id);
    const title = normTitle(e.name);
    const venue = (e.venues || [])[0];
    out.push({
      source_event_id: String(e.id),
      url: `https://dice.fm/event/${e.id}`,
      title,
      venue_raw: venue?.name || venueName,
      date, time: /T\d{2}:\d{2}/.test(start) ? start.slice(11, 16) : null,
      lineup: extractLineup({ title, source: SRC }),
      lineup_text: title,
      promoter_raw: null,
      status: mapStatus(e.status, title),
      image: e.images?.square || e.images?.landscape || null,
      ticket_url: `https://dice.fm/event/${e.id}`,
      kind: classifyKind(title),
      announced_at: e.dates?.announcement_date ? new Date(e.dates.announcement_date).toISOString() : undefined,
      extra: { dice_id: e.id, price: e.price?.amount != null ? e.price.amount / 100 : null, currency: e.price?.currency || null, dice_status: e.status || null, address: venue?.address || null },
    });
  }
  if (out.length || upcoming) return out;
  // Fallback: schema.org JSON-LD on the same page.
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let j; try { j = JSON.parse(m[1]); } catch { continue; }
    for (const ev of [].concat(j?.event || [])) {
      const date = String(ev.startDate || '').slice(0, 10); if (!date || date < today) continue;
      const id = String(ev.url || '').match(/\/event\/([^/?#]+)/)?.[1] || `${date}:${ev.name}`;
      if (seen.has(id)) continue; seen.add(id);
      const title = normTitle(ev.name);
      out.push({
        source_event_id: id, url: ev.url || null, title, venue_raw: ev.location?.name || venueName,
        date, time: String(ev.startDate).match(/T(\d{2}:\d{2})/)?.[1] || null,
        lineup: extractLineup({ title, source: SRC }), lineup_text: title, promoter_raw: null,
        status: mapStatus(ev.eventStatus, title), image: [].concat(ev.image || [])[0] || null,
        ticket_url: ev.url || null, kind: classifyKind(title), extra: { via: 'json-ld' },
      });
    }
  }
  return out;
}

/** Public DICE event page → billed artists (with headliner flags), presenter and description. */
export function parseEventPage(html) {
  const nd = nextData(html); if (!nd) return null;
  let st = nd?.props?.pageProps?.initialState;
  if (typeof st === 'string') { try { st = JSON.parse(st); } catch { return null; } }
  const ev = st?.event; if (!ev) return null;
  const artists = (ev.lineup || []).filter(a => a && a.type !== 'free_text' && a.name)
    .map(a => ({ name: decodeEntities(a.name.trim()), headliner: !!a.is_headliner, slug: a.perm_name || a.slug || null }));
  const top = ev.event?.summary_lineup?.top_artists || [];
  const list = artists.length ? artists : top.map(a => ({ name: a.name, headliner: !!a.is_headliner, slug: null }));
  return {
    artists: list,
    presenter: String(ev.event?.presented_by || '').replace(/^presented by\s+/i, '').replace(/[.\s]+$/, '').trim() || null,
    description: htmlToText(String(ev.event?.about?.description || '')).trim(),
    status: ev.event?.status || null,
  };
}

async function enrich(items) {
  const horizon = addMonths(todayBoston(), 6);
  const todo = items.filter(i => i.kind === 'music' && i.date <= horizon).slice(0, MAX_DETAIL);
  for (const it of todo) {
    let html;
    try { html = await fetchText(it.url, { cacheTtlMin: 60 * 24 * 3, gapMs: 3000 }); }
    catch (e) { if (e instanceof BlockedError) break; continue; }
    const d = parseEventPage(html); if (!d) continue;
    it.extra.detail = true;
    if (d.artists.length) {
      const heads = d.artists.filter(a => a.headliner).map(a => a.name);
      const sups = d.artists.filter(a => !a.headliner).map(a => a.name);
      const lu = extractLineup({ title: it.title, headliners: heads.length ? heads : [d.artists[0].name], supports: heads.length ? sups : d.artists.slice(1).map(a => a.name), text: d.description, source: 'DICE event page' });
      if (lu.performers.length >= it.lineup.performers.length) it.lineup = lu;
      it.extra.dice_artists = d.artists;
    }
    if (d.presenter) { it.promoter_raw = d.presenter; it.lineup.presenter = d.presenter; }
    if (d.description) it.lineup_text = `${it.title}\n${d.description}`.slice(0, 4000);
    if (d.status) it.status = mapStatus(d.status, it.title);
  }
}
