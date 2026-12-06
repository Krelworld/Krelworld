// Generic adapter for any calendar page that publishes schema.org Event JSON-LD.
// Configure extra pages in Settings → Sources ("generic_jsonld_pages": [{url, venue}]).
// Lets new venues be added without code when their site exposes structured data.
import { fetchText } from '../http.js';
import { getSetting } from '../db.js';
import { todayBoston, htmlToLines, decodeEntities } from '../util.js';
import { extractLineup, detectStatus, classifyKind } from '../lineup.js';

export function extractJsonLdEvents(html) {
  const out = [];
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data; try { data = JSON.parse(m[1].trim()); } catch { continue; }
    const stack = Array.isArray(data) ? [...data] : [data];
    while (stack.length) {
      const n = stack.shift(); if (!n || typeof n !== 'object') continue;
      if (Array.isArray(n)) { stack.push(...n); continue; }
      if (n['@graph']) stack.push(...[].concat(n['@graph']));
      const t = [].concat(n['@type'] || []);
      if (t.some(x => /Event$/.test(x))) out.push(n);
    }
  }
  return out;
}

export function parseJsonLd(ev, venueFallback, sourceName) {
  const start = String(ev.startDate || '');
  const date = start.match(/\d{4}-\d{2}-\d{2}/)?.[0]; if (!date) return null;
  const performers = [].concat(ev.performer || []).map(p => typeof p === 'string' ? p : p?.name).filter(Boolean);
  const title = decodeEntities(ev.name || performers.join(', '));
  const lu = performers.length
    ? extractLineup({ title, headliners: performers.slice(0, 1), supports: performers.slice(1), source: sourceName })
    : extractLineup({ title, text: htmlToLines(ev.description || '').join('\n'), source: sourceName });
  const status = /Cancelled/i.test(ev.eventStatus || '') ? 'cancelled' : /Postponed/i.test(ev.eventStatus || '') ? 'postponed' : /Rescheduled/i.test(ev.eventStatus || '') ? 'rescheduled' : (detectStatus(title) || 'scheduled');
  const offer = [].concat(ev.offers || [])[0];
  return {
    source_event_id: ev['@id'] || ev.url || `${date}:${title}`,
    url: ev.url || null, title, venue_raw: ev.location?.name || venueFallback, date,
    time: start.match(/T(\d{2}:\d{2})/)?.[1] || null,
    lineup: lu, lineup_text: htmlToLines(ev.description || '').slice(0, 10).join('\n'),
    promoter_raw: [].concat(ev.organizer || [])[0]?.name || lu.presenter || null,
    status, image: [].concat(ev.image || [])[0]?.url || [].concat(ev.image || [])[0] || null,
    ticket_url: offer?.url || null, kind: classifyKind(title), extra: {},
  };
}

export default {
  id: 'generic_jsonld',
  name: 'Other venue pages (schema.org Event data)',
  kind: 'configurable JSON-LD pages',
  homepage: null,
  enabled: () => (getSetting('generic_jsonld_pages', []) || []).length > 0,
  async fetch() {
    const pages = getSetting('generic_jsonld_pages', []) || [];
    const today = todayBoston(); const out = [];
    for (const p of pages) {
      const html = await fetchText(p.url);
      for (const ev of extractJsonLdEvents(html)) {
        const x = parseJsonLd(ev, p.venue, p.venue || p.url);
        if (x && x.date >= today) out.push(x);
      }
    }
    return out;
  },
};
