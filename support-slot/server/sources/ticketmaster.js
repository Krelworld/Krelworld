// Ticketmaster Discovery API (official, free key from developer.ticketmaster.com; 5,000 calls/day).
// Covers Live Nation / Crossroads rooms (Brighton Music Hall, Paradise) and other TM-ticketed
// Boston rooms. Attractions carry headliner + support acts and official external links
// (Instagram, Spotify, homepage) which feed artist identity.
import { fetchJson } from '../http.js';
import { getSetting, setSetting } from '../db.js';
import { todayBoston, addMonths } from '../util.js';
import { extractLineup, classifyKind } from '../lineup.js';

const API = 'https://app.ticketmaster.com/discovery/v2';
export const TM_VENUES = (process.env.TM_VENUES || 'Paradise Rock Club|Brighton Music Hall|Crystal Ballroom|The Sinclair|Royale').split('|');

const key = () => process.env.TICKETMASTER_API_KEY || getSetting('ticketmaster_api_key');

export async function tm(path, params = {}) {
  const k = key(); if (!k) throw new Error('No Ticketmaster API key configured');
  const qs = new URLSearchParams({ ...params, apikey: k });
  return fetchJson(`${API}/${path}?${qs}`, { skipRobots: true, gapMs: 250 });
}

async function resolveVenueIds() {
  const cache = getSetting('tm_venue_ids', {});
  for (const name of TM_VENUES) {
    if (cache[name]) continue;
    const r = await tm('venues.json', { keyword: name, stateCode: 'MA', countryCode: 'US', size: 5 });
    const v = (r._embedded?.venues || []).find(v => /boston|cambridge|somerville|allston/i.test(v.city?.name || ''));
    if (v) cache[name] = v.id;
  }
  setSetting('tm_venue_ids', cache);
  return cache;
}

export function attractionLinks(a) {
  const ext = a.externalLinks || {};
  const one = k => ext[k]?.[0]?.url || null;
  return { instagram: one('instagram'), spotify: one('spotify'), website: one('homepage'), youtube: one('youtube'), facebook: one('facebook'), musicbrainz: ext.musicbrainz?.[0]?.id || null };
}

export function parseEvent(e) {
  const atts = e._embedded?.attractions || [];
  const venue = e._embedded?.venues?.[0];
  const headliners = atts.length ? [atts[0].name] : [];
  const supports = atts.slice(1).map(a => a.name);
  const lu = extractLineup({ title: e.name, headliners, supports, source: 'Ticketmaster Discovery API' });
  const tbaText = `${e.name} ${e.info || ''} ${e.pleaseNote || ''}`;
  if (/(support|guests?)\s*(tba|to be announced)/i.test(tbaText)) lu.supportTBA = true;
  const code = e.dates?.status?.code;
  const genre = atts[0]?.classifications?.[0];
  return {
    source_event_id: e.id,
    url: e.url,
    title: e.name,
    venue_raw: venue?.name || null,
    date: e.dates?.start?.localDate, time: e.dates?.start?.localTime?.slice(0, 5) || null,
    lineup: lu,
    lineup_text: [e.name, supports.length ? `Support: ${supports.join(', ')}` : '', e.info || ''].filter(Boolean).join('\n'),
    promoter_raw: e.promoter?.name || e.promoters?.[0]?.name || null,
    status: code === 'cancelled' ? 'cancelled' : code === 'postponed' ? 'postponed' : code === 'rescheduled' ? 'rescheduled' : 'scheduled',
    image: (e.images || []).sort((a, b) => (b.width || 0) - (a.width || 0)).find(i => i.ratio === '16_9' || i.ratio === '3_2')?.url || null,
    ticket_url: e.url,
    kind: classifyKind(`${e.name} ${genre?.genre?.name === 'Comedy' ? 'comedy' : ''}`),
    extra: {
      city: venue?.city?.name, state: venue?.state?.stateCode,
      onsale: e.sales?.public?.startDateTime || null,
      attractions: atts.map(a => ({ name: a.name, tm_id: a.id, links: attractionLinks(a), genre: a.classifications?.[0]?.genre?.name, subgenre: a.classifications?.[0]?.subGenre?.name })),
    },
  };
}

export default {
  id: 'ticketmaster',
  name: 'Ticketmaster Discovery API',
  kind: 'official ticketing API (key required)',
  homepage: 'https://developer.ticketmaster.com/',
  requires: ['TICKETMASTER_API_KEY'],
  enabled: () => !!key(),
  async fetch() {
    const ids = await resolveVenueIds();
    const start = todayBoston(); const end = addMonths(start, 12);
    const out = [];
    for (const [name, id] of Object.entries(ids)) {
      for (let page = 0; page < 5; page++) {
        const r = await tm('events.json', { venueId: id, size: 200, page, sort: 'date,asc', startDateTime: `${start}T00:00:00Z`, endDateTime: `${end}T23:59:59Z` });
        out.push(...(r._embedded?.events || []).map(parseEvent));
        if ((r.page?.totalPages || 1) <= page + 1) break;
      }
    }
    return out;
  },
};

// Tour itinerary for an attraction (used by On the Radar).
export async function attractionEvents(attractionId) {
  const r = await tm('events.json', { attractionId, size: 200, sort: 'date,asc', countryCode: 'US' });
  const r2 = await tm('events.json', { attractionId, size: 100, sort: 'date,asc', countryCode: 'CA' }).catch(() => ({}));
  return [...(r._embedded?.events || []), ...(r2._embedded?.events || [])].map(e => ({
    date: e.dates?.start?.localDate, city: e._embedded?.venues?.[0]?.city?.name, region: e._embedded?.venues?.[0]?.state?.stateCode,
    country: e._embedded?.venues?.[0]?.country?.countryCode, venue: e._embedded?.venues?.[0]?.name, url: e.url,
    with_artists: (e._embedded?.attractions || []).map(a => a.name),
    billing: (e._embedded?.attractions || [])[0]?.id === attractionId ? 'headliner' : 'support',
  }));
}

export async function searchAttraction(name) {
  const r = await tm('attractions.json', { keyword: name, size: 5, classificationName: 'music' });
  return r._embedded?.attractions || [];
}
