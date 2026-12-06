// The Rockwell (Somerville) — WordPress "The Events Calendar" public REST API.
// Descriptions often embed Spotify artist players, which give an unambiguous artist identity.
import { fetchJson } from '../http.js';
import { htmlToLines, todayBoston, addMonths, decodeEntities } from '../util.js';
import { extractLineup, detectStatus, classifyKind } from '../lineup.js';

const BASE = 'https://therockwell.org/wp-json/tribe/events/v1/events';

export function tribeAdapter({ id, name, base, venue, homepage, months = 12 }) {
  return {
    id, name, kind: 'venue calendar (The Events Calendar REST)', homepage,
    async fetch() {
      const start = todayBoston(); const end = addMonths(start, months);
      const out = []; let page = 1; let pages = 1;
      do {
        const data = await fetchJson(`${base}?per_page=50&page=${page}&start_date=${start}&end_date=${end}`);
        pages = data.total_pages || 1;
        out.push(...parse(data, venue));
        page++;
      } while (page <= pages && page <= 20);
      return out;
    },
  };
}

export function parse(data, venueName) {
  const out = [];
  for (const e of data.events || []) {
    const title = decodeEntities(e.title);
    const lines = htmlToLines(e.description);
    const html = e.description || '';
    const lu = extractLineup({ title, text: lines.join('\n'), source: `${venueName} calendar` });
    const spotify = [...html.matchAll(/open\.spotify\.com\/(?:embed\/)?artist\/([A-Za-z0-9]{22})/g)].map(m => m[1]);
    const cats = (e.categories || []).map(c => c.name);
    const kindText = `${title} ${cats.join(' ')} ${lines.slice(0, 3).join(' ')}`;
    out.push({
      source_event_id: String(e.id),
      url: e.url,
      title,
      venue_raw: e.venue?.venue ? decodeEntities(e.venue.venue) : venueName,
      date: e.start_date.slice(0, 10), time: e.all_day ? null : e.start_date.slice(11, 16),
      lineup: lu,
      lineup_text: lines.slice(0, 12).join('\n'),
      promoter_raw: (e.organizer || []).map(o => decodeEntities(o.organizer)).join(', ') || lu.presenter || null,
      status: detectStatus(title) || 'scheduled',
      image: e.image?.url || null,
      ticket_url: e.website || null,
      kind: cats.length && !cats.some(c => /music|concert|show/i.test(c)) ? classifyKind(kindText) === 'music' ? 'unknown' : classifyKind(kindText) : classifyKind(kindText),
      extra: { categories: cats, spotify_artist_ids: [...new Set(spotify)], modified: e.modified_utc },
    });
  }
  return out;
}

export default tribeAdapter({ id: 'rockwell', name: 'The Rockwell (official calendar)', base: BASE, venue: 'The Rockwell', homepage: 'https://therockwell.org/calendar/' });
