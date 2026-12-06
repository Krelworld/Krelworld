// Arts at the Armory (Somerville) — WordPress "Events Manager" plugin. Its REST namespace needs
// authentication, but the plugin's public iCal feed (/events.ics) carries every upcoming event with
// categories (Music, Performance Hall, Cafe …), description, image and the event page URL.
// robots.txt allows it; no crawl-delay. One request per run.
import { fetchText } from '../http.js';
import { todayBoston } from '../util.js';
import { extractLineup, detectStatus, classifyKind } from '../lineup.js';
import { parseIcs, icsText, icsDateTime } from './ics.js';

const FEED = 'https://artsatthearmory.org/events.ics';
const SRC = 'Arts at the Armory calendar';
const ROOMS = /^(performance hall|cafe|mezzanine|side lawn|b\d .*|not 2b)$/i;
const MUSIC_PROMOTER = /\b(bowery|massconcerts|crossroads|get to the gig|g2g)\b/i;

export default {
  id: 'armory_ics',
  name: 'Arts at the Armory (official iCal feed)',
  kind: 'venue calendar (Events Manager iCal)',
  homepage: 'https://artsatthearmory.org/upcoming-events/',
  async fetch() {
    const ics = await fetchText(FEED);
    if (!/BEGIN:VCALENDAR/.test(ics)) throw new Error('Armory iCal feed did not return a calendar');
    return parse(ics);
  },
};

// Drop the venue boilerplate and inline tracking JS that the feed copies from the page body.
function cleanDescription(t) {
  return t.split('\n').map(l => l.trim())
    .filter(l => l && !/\$\(|fbq\(|^\}\)|^\}\);?$|function\s*\(/.test(l))
    .filter(l => !/^Arts at the Armory serves delicious|Check out Parking\/Directions|^(get tickets( now)?!?|more information available here\.?)$/i.test(l));
}

export function parse(ics, today = todayBoston()) {
  const out = [];
  for (const ev of parseIcs(ics)) {
    const when = icsDateTime(ev.DTSTART); if (!when || when.date < today) continue;
    const title = icsText(ev.SUMMARY).trim(); if (!title) continue;
    const cats = icsText(ev.CATEGORIES).split(',').map(s => s.trim()).filter(Boolean);
    const rooms = cats.filter(c => ROOMS.test(c));
    const types = cats.filter(c => !ROOMS.test(c) && c !== 'Event Type');
    const lines = cleanDescription(icsText(ev.DESCRIPTION));
    const lu = extractLineup({ title, text: lines.join('\n'), source: SRC });
    const kindText = `${title} ${types.join(' ')} ${lines.slice(0, 2).join(' ')}`;
    const isMusic = types.some(c => /music/i.test(c)) || MUSIC_PROMOTER.test(lu.presenter || title);
    let kind = classifyKind(kindText);
    if (!isMusic && types.length && kind === 'music') kind = 'unknown';
    const uid = icsText(ev.UID).replace(/@.*/, '');
    out.push({
      source_event_id: `${uid}:${when.date}`,
      url: icsText(ev.URL).trim() || null,
      title,
      venue_raw: 'Arts at the Armory',
      date: when.date, time: when.time,
      lineup: lu,
      lineup_text: [title, ...lines].slice(0, 12).join('\n'),
      promoter_raw: lu.presenter || null,
      status: detectStatus(title) || 'scheduled',
      image: icsText(ev.ATTACH).trim() || null,
      ticket_url: null,
      kind,
      extra: { categories: types, room: rooms[0] || null, end: icsDateTime(ev.DTEND) },
    });
  }
  return out;
}
