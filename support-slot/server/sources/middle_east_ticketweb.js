// The Middle East (Cambridge) — official site uses the TicketWeb WordPress plugin.
// Each listing has prefix ("X presents:"), act name, opening acts, room, date and a TicketWeb link.
import * as cheerio from 'cheerio';
import { fetchText, BlockedError } from '../http.js';
import { parseLooseDate, parseTime, todayBoston, decodeEntities, addMonths, htmlToText } from '../util.js';
import { extractLineup, detectStatus, classifyKind } from '../lineup.js';

export function ticketwebAdapter({ id, name, base, maxPages = 15 }) {
  return {
    id, name, kind: 'venue calendar (TicketWeb plugin HTML)', homepage: base,
    async fetch() {
      const out = []; const seen = new Set();
      for (let p = 1; p <= maxPages; p++) {
        const url = p === 1 ? base : `${base.replace(/\/$/, '')}/page/${p}/`;
        let html;
        try { html = await fetchText(url); } catch (e) { if (p === 1) throw e; break; }
        const items = parse(html);
        const fresh = items.filter(i => !seen.has(i.source_event_id));
        if (!fresh.length) break;
        fresh.forEach(i => seen.add(i.source_event_id));
        out.push(...fresh);
      }
      await enrich(out);
      return out;
    },
  };
}

export function parse(html) {
  const $ = cheerio.load(html);
  const today = todayBoston();
  const out = [];
  $('.tw-section').each((_, el) => {
    const s = $(el);
    const a = s.find('.tw-name a').first();
    const title = decodeEntities(a.text().trim());
    if (!title) return;
    const href = a.attr('href') || '';
    const evId = href.match(/\/(\d{6,})(\?|$)/)?.[1] || href;
    const dateTxt = s.find('.tw-event-date').first().text().trim();
    const label = a.attr('aria-label') || '';
    // aria-label: "Event Name - X | 06 December 5:00 PM"
    const date = parseLooseDate(label.split('|')[1] || '') || parseLooseDate(dateTxt);
    if (!date || date < today) return;
    const opening = s.find('.tw-opening-act').text().replace(/\s+/g, ' ').trim();
    const prefix = s.find('.tw-prefix').text().replace(/\s+/g, ' ').trim();
    const room = s.find('.tw-venue-name').text().replace(/^\s*@\s*/, '').replace(/\s+/g, ' ').trim();
    const text = [prefix, title, opening].filter(Boolean).join('\n');
    const lu = extractLineup({ title: opening ? `${title} w/ ${opening.replace(/^(with|w\/)\s+/i, '')}` : title, source: 'Middle East calendar' });
    lu.presenter = prefix.replace(/\s*presents?:?\s*$/i, '') || null;
    out.push({
      source_event_id: String(evId),
      url: href.split('?')[0] ? href : null,
      title, venue_raw: room || 'The Middle East', date,
      time: parseTime(s.find('.tw-event-time').text()) || parseTime(label),
      lineup: lu, lineup_text: text,
      promoter_raw: lu.presenter,
      status: detectStatus(`${title} ${s.find('.tw-price').text()}`) || 'scheduled',
      image: s.find('img.event-img').attr('src') || null,
      ticket_url: href || null,
      kind: classifyKind(`${title} ${prefix}`),
      extra: { age: s.find('.tw-age-restriction').text().trim() || null },
    });
  });
  return out;
}

// TicketWeb event pages carry schema.org JSON-LD with the full performer list and the promoter's
// description (often "with support from X", hometowns). robots.txt allows /event/ pages and asks for
// visits between 09:00 and 13:00 UTC; outside that window only cached copies are used.
const MAX_DETAIL = Number(process.env.TICKETWEB_MAX_DETAIL || 90);
async function enrich(items) {
  const horizon = addMonths(todayBoston(), 7);
  const todo = items.filter(i => i.kind === 'music' && i.date <= horizon && /ticketweb\.com\/event\//.test(i.url || '')).slice(0, MAX_DETAIL);
  let windowClosed = false;
  for (const it of todo) {
    let html;
    try { html = await fetchText(it.url.split('?')[0], { cacheTtlMin: 60 * 24 * 3, gapMs: 3000 }); }
    catch (e) { if (e instanceof BlockedError) windowClosed = true; continue; }
    const d = parseDetail(html);
    if (!d) continue;
    it.extra.detail = true;
    const names = d.performers.filter(n => n && n.toLowerCase() !== it.title.toLowerCase());
    const desc = d.description;
    if (names.length || /support|special guest|with /i.test(desc)) {
      const base = it.lineup.performers.map(p => p.name);
      const extra = names.filter(n => !base.some(b => b.toLowerCase() === n.toLowerCase()));
      const lu = extractLineup({ title: [it.title, ...base.slice(1), ...extra].length > 1 ? `${base[0] || it.title} w/ ${[...base.slice(1), ...extra].join(', ')}` : it.title, text: desc, source: 'TicketWeb event page' });
      lu.presenter = it.lineup.presenter;
      if (lu.performers.length >= it.lineup.performers.length) it.lineup = lu;
    }
    if (desc) it.lineup_text = `${it.lineup_text}\n${desc}`.slice(0, 4000);
    if (d.status) it.status = d.status;
  }
  if (windowClosed) items.detailNote = 'TicketWeb detail pages outside the robots.txt visit window — cached copies used';
}

export function parseDetail(html) {
  const $ = cheerio.load(html);
  let ev = null;
  $('script[type="application/ld+json"]').each((_, el) => {
    try { const j = JSON.parse($(el).contents().text()); for (const x of [].concat(j)) if (x['@type'] === 'Event') ev = x; } catch { /* ignore */ }
  });
  if (!ev) return null;
  return {
    performers: [].concat(ev.performers || ev.performer || []).map(p => decodeEntities(String(p.name || '').trim())).filter(Boolean),
    description: htmlToText(String(ev.description || '')).replace(/\n{2,}/g, '\n').trim(),
    status: /Cancelled/i.test(ev.eventStatus || '') ? 'cancelled' : /Postponed/i.test(ev.eventStatus || '') ? 'postponed' : /Rescheduled/i.test(ev.eventStatus || '') ? 'rescheduled' : null,
  };
}

export default ticketwebAdapter({ id: 'middle_east', name: 'The Middle East (official calendar)', base: 'https://mideastclub.com/' });
