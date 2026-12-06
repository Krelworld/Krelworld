// Bowery Boston / The Bowery Presents (AEG). AEG venue websites load listings from a public
// JSON file. It carries structured headliner/supporting fields, tour name, artist bio and the
// real public announcement time (announceDateTime) — valuable for "first announced" tracking.
import { fetchJson } from '../http.js';
import { htmlToText, todayBoston } from '../util.js';
import { extractLineup, detectStatus, classifyKind } from '../lineup.js';

// Feed 59 = The Bowery Presents' multi-region calendar (includes Boston venues).
const FEEDS = (process.env.AEG_FEEDS || '59').split(',').map(s => s.trim()).filter(Boolean);
// Boston-region venue names we keep. Others in the feed (NYC, Philly …) are still used for tour cross-referencing.
const BOSTON_CITIES = /^(boston|cambridge|somerville|allston|brighton|medford|portland|salem|providence)$/i;

export default {
  id: 'aeg_bowery',
  name: 'The Bowery Presents (AEG public feed)',
  kind: 'promoter feed',
  homepage: 'https://bowerypresents.com/the-sinclair/',
  promoter: 'bowery-boston',
  async fetch() {
    const out = [];
    for (const f of FEEDS) {
      const data = await fetchJson(`https://aegwebprod.blob.core.windows.net/json/events/${f}/events.json`, { skipRobots: false });
      out.push(...parse(data));
    }
    return out;
  },
};

export function parse(data) {
  const today = todayBoston();
  const out = [];
  for (const e of data.events || []) {
    const date = (e.eventDateTime || '').slice(0, 10);
    if (!date || date < today || e.active === false) continue;
    const city = e.venue?.city || '';
    const title = e.title || {};
    const headliners = splitList(title.headlinersText || title.eventTitleText);
    const supports = splitList(title.supportingText);
    const lu = extractLineup({ title: title.eventTitleText, headliners, supports, source: 'Bowery/AEG feed' });
    const tba = /tba|to be announced/i.test(title.supportingText || '');
    if (tba) lu.supportTBA = true;
    lu.tour = title.tour || lu.tour;
    out.push({
      source_event_id: String(e.eventId),
      url: e.ticketing?.eventUrl || e.ticketing?.url || null,
      title: title.eventTitleText || headliners.join(', '),
      venue_raw: e.venue?.title || e.venue?.name || null,
      date, time: (e.eventDateTime || '').slice(11, 16) || null,
      lineup: lu,
      lineup_text: [title.headlinersText, title.supportingText && `Support: ${title.supportingText}`, title.tour].filter(Boolean).join('\n'),
      promoter_raw: title.presentedByText || 'The Bowery Presents',
      status: e.ticketing?.statusId === 2 || /cancel/i.test(e.ticketing?.status || '') ? 'cancelled'
        : (/sold out/i.test(e.ticketing?.status || '') ? 'sold_out' : (detectStatus(title.eventTitleText) || 'scheduled')),
      image: e.media?.['17']?.file_name || Object.values(e.media || {})[0]?.file_name || null,
      ticket_url: e.ticketing?.url || null,
      announced_at: e.announceDateTimeUTC ? e.announceDateTimeUTC + 'Z' : null,
      kind: classifyKind(`${title.eventTitleText} ${title.tour || ''}`),
      region_ok: BOSTON_CITIES.test(city) || /MA$/i.test(e.venue?.state || ''),
      extra: {
        city, state: e.venue?.state, venue_id: e.venue?.venueId,
        bio: htmlToText(e.bio || '').slice(0, 4000),
        artist_links: extractArtistLinks(e),
      },
    });
  }
  return out;
}

function splitList(s) {
  if (!s) return [];
  return String(s).split(/,\s*(?![^()]*\))/).map(x => x.trim()).filter(x => x && !/^(tba|special guests? tba)$/i.test(x));
}

function extractArtistLinks(e) {
  const links = {};
  const html = e.bio || '';
  for (const m of html.matchAll(/href="(https?:\/\/(?:www\.)?(instagram\.com|open\.spotify\.com|[a-z0-9-]+\.bandcamp\.com|youtube\.com)[^"]*)"/gi)) {
    (links._bio ||= []).push(m[1]);
  }
  return links;
}
