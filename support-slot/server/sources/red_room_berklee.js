// Red Room at Cafe 939 (Berklee) — official Drupal calendar page. PARTIAL by design:
// berklee.edu robots.txt sets Crawl-delay: 10 (honoured by http.js) and disallows "/*?page=*",
// which is the only way to reach later pages of this calendar (infinite-scroll pager). So only the
// first page (~10 nearest events) is read. The ticketing site (Etix) answers with an AWS WAF
// challenge, so it is not used. Student recitals (free, single-performer, no support slots) are
// skipped. Each teaser carries title, presenter, ISO start time, blurb, admission and ticket link.
import * as cheerio from 'cheerio';
import { fetchText } from '../http.js';
import { todayBoston, decodeEntities } from '../util.js';
import { extractLineup, detectStatus, classifyKind } from '../lineup.js';

const BASE = 'https://www.berklee.edu';
const CAL = `${BASE}/red-room-cafe-939/calendar`;
const SRC = 'Red Room at Cafe 939 calendar';

export default {
  id: 'red_room_berklee',
  name: 'Red Room at Cafe 939 (Berklee calendar, first page)',
  kind: 'venue calendar (HTML, first page only — robots.txt disallows ?page=)',
  homepage: CAL,
  async fetch() {
    const html = await fetchText(CAL);
    const items = parse(html);
    if (!items.length && !/views-row/.test(html)) throw new Error('Red Room calendar layout changed (no event rows found)');
    return items;
  },
};

const abs = u => (!u ? null : /^https?:/i.test(u) ? u : `${BASE}${u.startsWith('/') ? '' : '/'}${u}`);

export function parse(html, today = todayBoston(), { includeRecitals = false } = {}) {
  const $ = cheerio.load(html);
  const out = []; const seen = new Set();
  $('.views-row .event.teaser').each((_, el) => {
    const s = $(el);
    const a = s.find('.title a').first();
    const title = decodeEntities(a.text().replace(/\s+/g, ' ').trim());
    const href = abs(a.attr('href'));
    const dt = s.find('time[datetime]').first().attr('datetime') || '';
    const date = dt.slice(0, 10);
    if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today) return;
    if (!includeRecitals && /\brecital\b/i.test(title)) return;
    const id = href?.match(/\/events\/([^/?#]+)/)?.[1] || `${date}:${title}`;
    if (seen.has(id)) return; seen.add(id);
    const presenter = s.find('.field--name-field-event-sponsorship .field__item').first().text().replace(/\s+/g, ' ').trim() || null;
    const blurb = s.find('.text > p').map((_, p) => $(p).text().replace(/\s+/g, ' ').trim()).get().filter(Boolean).join('\n');
    const admission = s.find('.field--name-field-admission .field__item').first().text().trim() || null;
    const ticket = s.find('.fieldgroup-event-ticket a[href]').first().attr('href') || null;
    const room = s.find('.field--name-field-event-venue-title').first().text().trim() || 'Red Room at Cafe 939';
    const lu = extractLineup({ title, text: blurb, source: SRC });
    if (presenter) lu.presenter = presenter.replace(/\s+presents?$/i, '') || presenter;
    out.push({
      source_event_id: id,
      url: href,
      title,
      venue_raw: room,
      date, time: dt.match(/T(\d{2}:\d{2})/)?.[1] || null,
      lineup: lu,
      lineup_text: [presenter, title, blurb].filter(Boolean).join('\n'),
      promoter_raw: presenter, // e.g. "Crossroads Presents" (a known promoter alias)
      status: detectStatus(`${title} ${admission || ''}`) || 'scheduled',
      image: s.find('img[data-full-src]').first().attr('data-full-src') || abs(s.find('img').first().attr('src')),
      ticket_url: ticket,
      kind: classifyKind(`${title} ${blurb}`),
      extra: { admission, presenter_raw: presenter, partial_calendar: true },
    });
  });
  return out;
}
