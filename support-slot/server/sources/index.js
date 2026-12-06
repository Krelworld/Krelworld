// Source registry. Each adapter runs in isolation: a failure in one never affects the others,
// and every run is logged for the Source Health screen.
import { insert, update, now, all, getSetting } from '../db.js';
import { BlockedError } from '../http.js';
import g2g from './g2g_elfsight.js';
import aeg from './aeg_bowery.js';
import rockwell from './rockwell_tribe.js';
import crystal from './crystal_ballroom.js';
import middleEast from './middle_east_ticketweb.js';
import ticketmaster from './ticketmaster.js';
import generic from './jsonld_generic.js';
import deepCuts from './deep_cuts_dice.js';
import armory from './armory_ics.js';
import redRoom from './red_room_berklee.js';
import pushpin from './pushpin_ics.js';
import goSeeThis from './goseethis.js';

// Aggregators list shows at dozens of venues. Only listings at directory venues are kept, and they
// count as secondary evidence next to first-party venue and promoter calendars.
pushpin.secondary = true; goSeeThis.secondary = true;

export const ADAPTERS = [g2g, crystal, rockwell, middleEast, aeg, deepCuts, armory, redRoom, ticketmaster, goSeeThis, pushpin, generic];

// Sources investigated and deliberately NOT automated (documented for Source Health).
export const MANUAL_SOURCES = [
  { id: 'tixr', name: 'Tixr (Get To The Gig group page)', url: 'https://www.tixr.com/groups/gettothegigboston', reason: 'Protected by DataDome bot detection; automated access refused. G2G listings are covered via their own site calendar. Partner API needs a commercial agreement.' },
  { id: 'instagram_web', name: 'Instagram (web pages)', url: 'https://www.instagram.com/', reason: 'robots.txt disallows crawling and pages require login. Use the Instagram Graph API (Settings → Instagram) or paste posts/posters manually.' },
  { id: 'crossroads_site', name: 'Crossroads Presents website', url: 'https://crossroadspresents.com/', reason: 'Venue pages sit behind a Shopify bot checkpoint. Their listings come from Ticketmaster — covered by the Ticketmaster Discovery API with your own free key.' },
  { id: 'sinclair_site', name: 'The Sinclair website', url: 'https://www.sinclaircambridge.com/', reason: 'Returns HTTP 406 to automated clients; covered fully by the public Bowery/AEG feed.' },
  { id: 'bandcamp', name: 'Bandcamp', url: 'https://bandcamp.com/', reason: 'Blocks data-centre IPs (Varnish 403). Bandcamp links are recorded from other sources; no automated reads.' },
  { id: 'songkick', name: 'Songkick', url: 'https://www.songkick.com/developer', reason: 'API closed to new applicants; site refuses automated clients.' },
  { id: 'bandsintown', name: 'Bandsintown', url: 'https://help.artists.bandsintown.com/', reason: 'API requires an app_id issued per artist/partner under their terms; add one in Settings if obtained.' },
  { id: 'dice', name: 'DICE (other venues)', url: 'https://dice.fm/', reason: 'No public API. Deep Cuts is read from its public DICE venue page; the partner API key embedded in venue widgets is not used, because that would be unauthorised access.' },
  { id: 'axs', name: 'AXS', url: 'https://www.axs.com/', reason: 'AXS answers automated requests with an HTTP 403 block page (Cloudflare), so it cannot be read; the Bowery/AEG rooms it tickets are covered by the AEG public feed.' },
  { id: 'massconcerts', name: 'MassConcerts', url: 'https://www.massconcerts.com/', reason: "MassConcerts' website lists no events (only a directory of venue sites), and its Tixr ticketing is protected by DataDome; its Boston shows arrive through the venue calendars, Get To The Gig and the aggregators." },
  { id: 'red_room_pages', name: 'Red Room calendar, later pages', url: 'https://www.berklee.edu/red-room-cafe-939/calendar', reason: "berklee.edu's robots.txt disallows the calendar's ?page= pagination and Etix serves a bot challenge, so only the first page (about 10 nearest events) is read; go see this fills the gap." },
  { id: 'eventbrite', name: 'Eventbrite', url: 'https://www.eventbrite.com/platform/api', reason: 'Public event search was removed from the API; venue calendars are used instead.' },
  { id: 'sonia', name: 'Sonia (official site)', url: 'https://www.soniacambridge.com/', reason: 'Calendar endpoint to be confirmed — Sonia shows appearing on Get To The Gig and other promoter calendars are captured meanwhile.' },
];

export function adapterEnabled(a) {
  const disabled = getSetting('disabled_sources', []) || [];
  if (disabled.includes(a.id)) return false;
  return typeof a.enabled === 'function' ? a.enabled() : true;
}

export async function runAdapter(a, ctx = {}) {
  const started = now();
  const runId = insert('source_runs', { source: a.id, started_at: started, ok: null });
  try {
    const items = await a.fetch(ctx);
    const valid = items.filter(x => x && x.date && x.title);
    update('source_runs', runId, { finished_at: now(), ok: 1, items: valid.length, message: valid.length ? null : 'No upcoming listings returned (check source layout)' });
    return { ok: true, items: valid };
  } catch (e) {
    const msg = e instanceof BlockedError ? `Blocked: ${e.message}` : String(e?.message || e);
    update('source_runs', runId, { finished_at: now(), ok: 0, message: msg.slice(0, 500) });
    return { ok: false, items: [], error: msg };
  }
}

export function sourceHealth() {
  return ADAPTERS.map(a => {
    const runs = all('SELECT * FROM source_runs WHERE source = ? ORDER BY id DESC LIMIT 10', a.id);
    const lastOk = runs.find(r => r.ok === 1);
    return {
      id: a.id, name: a.name, kind: a.kind, homepage: a.homepage, requires: a.requires || [],
      enabled: adapterEnabled(a), last: runs[0] || null, last_ok_at: lastOk?.finished_at || null,
      recent: runs.map(r => ({ at: r.started_at, ok: r.ok, items: r.items, message: r.message })),
    };
  });
}
