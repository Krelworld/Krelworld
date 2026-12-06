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

export const ADAPTERS = [g2g, crystal, rockwell, middleEast, aeg, ticketmaster, generic];

// Sources investigated and deliberately NOT automated (documented for Source Health).
export const MANUAL_SOURCES = [
  { id: 'tixr', name: 'Tixr (Get To The Gig group page)', url: 'https://www.tixr.com/groups/gettothegigboston', reason: 'Protected by DataDome bot detection; automated access refused. G2G listings are covered via their own site calendar. Partner API needs a commercial agreement.' },
  { id: 'instagram_web', name: 'Instagram (web pages)', url: 'https://www.instagram.com/', reason: 'robots.txt disallows crawling and pages require login. Use the Instagram Graph API (Settings → Instagram) or paste posts/posters manually.' },
  { id: 'crossroads_site', name: 'Crossroads Presents website', url: 'https://crossroadspresents.com/', reason: 'Venue pages sit behind a Shopify bot checkpoint. Their listings come from Ticketmaster — covered by the Ticketmaster Discovery API with your own free key.' },
  { id: 'sinclair_site', name: 'The Sinclair website', url: 'https://www.sinclaircambridge.com/', reason: 'Returns HTTP 406 to automated clients; covered fully by the public Bowery/AEG feed.' },
  { id: 'bandcamp', name: 'Bandcamp', url: 'https://bandcamp.com/', reason: 'Blocks data-centre IPs (Varnish 403). Bandcamp links are recorded from other sources; no automated reads.' },
  { id: 'songkick', name: 'Songkick', url: 'https://www.songkick.com/developer', reason: 'API closed to new applicants; site refuses automated clients.' },
  { id: 'bandsintown', name: 'Bandsintown', url: 'https://help.artists.bandsintown.com/', reason: 'API requires an app_id issued per artist/partner under their terms; add one in Settings if obtained.' },
  { id: 'dice', name: 'DICE', url: 'https://dice.fm/', reason: 'No public API; listings for DICE-ticketed shows normally also appear on the venue calendar.' },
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
