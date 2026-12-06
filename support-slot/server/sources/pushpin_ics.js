// Pushpin Boston (pushpin.city) — a hand-curated, non-commercial aggregator of ~26 Boston/Cambridge/
// Somerville music venues (many small rooms: The Lilypad, The Burren, Plough and Stars, Toad, Sally
// O'Brien's, Club Passim, Deep Cuts …). It publishes a public subscription calendar for music
// (calendar/music.ics, REFRESH-INTERVAL 6h). robots.txt: "Allow: /". One request per run.
// Times are UTC in the feed and converted to Boston local. Secondary source: every listing links back
// to the venue's own page, and venue_raw is the venue name so listings merge with first-party ones.
import { fetchText } from '../http.js';
import { todayBoston } from '../util.js';
import { extractLineup, detectStatus, classifyKind } from '../lineup.js';
import { parseIcs, icsText, icsDateTime } from './ics.js';

const FEED = 'https://pushpin.city/calendar/music.ics';
const SRC = 'Pushpin Boston';

export default {
  id: 'pushpin_ics',
  name: 'Pushpin Boston (music iCal feed)',
  kind: 'aggregator (public iCal feed)',
  homepage: 'https://pushpin.city/',
  async fetch() {
    const ics = await fetchText(FEED, { headers: { Accept: 'text/calendar,*/*' } });
    if (!/BEGIN:VCALENDAR/.test(ics)) throw new Error('Pushpin feed did not return a calendar');
    return parse(ics);
  },
};

export function parse(ics, today = todayBoston()) {
  const out = [];
  for (const ev of parseIcs(ics)) {
    const when = icsDateTime(ev.DTSTART); if (!when || when.date < today) continue;
    const title = icsText(ev.SUMMARY).replace(/\s+/g, ' ').trim(); if (!title) continue;
    // LOCATION: "Venue, street, town, MA zip" (commas escaped in the raw feed, so split after unescaping).
    const loc = icsText(ev.LOCATION).split(',').map(s => s.trim());
    const url = icsText(ev.URL).trim() || null;
    const lines = icsText(ev.DESCRIPTION).split('\n').map(l => l.trim())
      .filter(l => l && !/^from pushpin boston:/i.test(l) && !/^https?:\/\/\S+$/i.test(l));
    const lu = extractLineup({ title, text: lines.join('\n'), source: SRC });
    out.push({
      source_event_id: icsText(ev.UID).replace(/@.*/, ''),
      url,
      title,
      venue_raw: loc[0] || null,
      date: when.date, time: when.time,
      lineup: lu,
      lineup_text: [title, ...lines].slice(0, 12).join('\n'),
      promoter_raw: lu.presenter || null,
      status: detectStatus(`${title} ${lines[0] || ''}`) || 'scheduled',
      image: null,
      ticket_url: url,
      kind: classifyKind(`${title} ${lines.slice(0, 2).join(' ')}`),
      extra: { address: loc.slice(1).join(', ') || null, via: 'pushpin.city' },
    });
  }
  return out;
}
