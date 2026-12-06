// Crystal Ballroom (Somerville Theatre) — official WordPress event listing.
// The grid gives title/date/link; each detail page carries a schema.org Event block and a
// description that usually states the promoter ("MassConcerts presents …").
import * as cheerio from 'cheerio';
import { fetchText } from '../http.js';
import { parseLooseDate, parseTime, todayBoston, htmlToLines, decodeEntities } from '../util.js';
import { extractLineup, detectStatus, classifyKind, detectPresenter } from '../lineup.js';

const LIST = 'https://www.crystalballroomboston.com/events/';

export default {
  id: 'crystal_ballroom',
  name: 'Crystal Ballroom (official calendar)',
  kind: 'venue calendar (HTML + schema.org)',
  homepage: LIST,
  async fetch(ctx = {}) {
    const items = [];
    let url = LIST; let n = 0;
    while (url && n < 10) {
      const html = await fetchText(url);
      const { events, next } = parseList(html);
      items.push(...events); url = next; n++;
    }
    const today = todayBoston();
    const out = [];
    for (const it of items.filter(i => i.date >= today)) {
      // Detail pages are cached for 12h: they rarely change and this keeps traffic low.
      try {
        const html = await fetchText(it.url, { cacheTtlMin: ctx.full ? 0 : 720 });
        out.push(parseDetail(html, it));
      } catch (e) { out.push(fromListOnly(it, e)); }
    }
    return out;
  },
};

export function parseList(html) {
  const $ = cheerio.load(html);
  const events = [];
  $('article.event-grid-item').each((_, el) => {
    const a = $(el).find('h2.entry-title a');
    const label = a.attr('aria-label') || '';
    const metaText = $(el).find('.event-meta').text().replace(/\s+/g, ' ');
    const date = parseLooseDate(label.match(/[A-Z][a-z]{2}, [A-Z][a-z]{2} \d{1,2}, \d{4}/)?.[0] || metaText);
    const img = $(el).find('img').attr('data-src') || $(el).find('noscript img').attr('src') || null;
    events.push({
      id: ($(el).attr('id') || '').replace('event-', ''),
      url: a.attr('href'), title: decodeEntities(a.text().trim()), date,
      time: parseTime(metaText.match(/Show\s+([\d:]+\s*[ap]m)/i)?.[1] || ''),
      age: /21\+/.test(metaText) ? '21+' : (/all ages/i.test(metaText) ? 'All ages' : null),
      image: img,
    });
  });
  const next = $('a.next.page-numbers').attr('href') || $('.pagination a.next').attr('href') || null;
  return { events, next };
}

export function parseDetail(html, it) {
  const $ = cheerio.load(html);
  const main = $('main').length ? $('main') : $('body');
  const descHtml = main.find('.entry-content').html() || main.html() || '';
  const lines = htmlToLines(descHtml).filter(l => !/^(purchase tickets|tickets)$/i.test(l));
  const text = lines.join('\n');
  const ticket = main.find('a.button[href*="ticket"], a[href*="ticketmaster.com"], a[href*="tixr.com"], a[href*="eventbrite"], a[href*="dice.fm"], a[href*="axs.com"], a[href*="etix.com"]').first().attr('href') || null;
  const presenter = detectPresenter(text);
  // Title-based lineup plus "with …"/"special guest" prose in the description.
  const lu = extractLineup({ title: it.title, text, source: 'Crystal Ballroom calendar' });
  lu.presenter = presenter || lu.presenter;
  return {
    source_event_id: it.id || it.url,
    url: it.url, title: it.title.replace(/\s*\*new date\*\s*/i, ''),
    venue_raw: 'Crystal Ballroom', date: it.date, time: it.time,
    lineup: lu, lineup_text: lines.slice(0, 15).join('\n'),
    promoter_raw: presenter || null,
    status: detectStatus(it.title) || detectStatus(lines.slice(0, 4).join(' ')) || 'scheduled',
    image: it.image, ticket_url: ticket,
    kind: classifyKind(`${it.title} ${lines.slice(0, 4).join(' ')}`),
    extra: { age: it.age },
  };
}

function fromListOnly(it, err) {
  const lu = extractLineup({ title: it.title, source: 'Crystal Ballroom calendar (list only)' });
  return { source_event_id: it.id || it.url, url: it.url, title: it.title, venue_raw: 'Crystal Ballroom', date: it.date, time: it.time,
    lineup: lu, lineup_text: '', promoter_raw: null, status: detectStatus(it.title) || 'scheduled', image: it.image, ticket_url: null,
    kind: classifyKind(it.title), extra: { detail_error: String(err?.message || err) } };
}
