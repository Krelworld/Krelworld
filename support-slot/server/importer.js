// Manual gig import: from a URL, from pasted text, or typed in by hand.
// Imported pages are untrusted data: they are parsed for dates and names only, never followed as instructions.
import net from 'node:net';
import crypto from 'node:crypto';
import { all, get, update, now } from './db.js';
import { fetchText } from './http.js';
import { extractJsonLdEvents, parseJsonLd } from './sources/jsonld_generic.js';
import { captionLineup } from './instagram.js';
import { extractLineup, classifyKind, detectStatus } from './lineup.js';
import { parseLooseDate, decodeEntities, htmlToLines, todayBoston, norm } from './util.js';
import { resolveVenue } from './resolve.js';
import { ingestListing, logChange } from './events.js';

const PRIVATE = /^(localhost|.*\.local|.*\.internal|metadata\.google\.internal)$/i;
function isPrivateIp(h) {
  if (!net.isIP(h)) return false;
  if (net.isIPv6(h)) return /^(::1|f[cd]|fe80)/i.test(h);
  const [a, b] = h.split('.').map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224;
}

export function checkImportUrl(raw) {
  let u; try { u = new URL(String(raw).trim()); } catch { throw Object.assign(new Error('That is not a valid link'), { status: 400 }); }
  if (!/^https?:$/.test(u.protocol)) throw Object.assign(new Error('Only http and https links can be imported'), { status: 400 });
  if (PRIVATE.test(u.hostname) || isPrivateIp(u.hostname.replace(/^\[|\]$/g, ''))) throw Object.assign(new Error('That address is not a public web page'), { status: 400 });
  if (/(^|\.)instagram\.com$/i.test(u.hostname)) throw Object.assign(new Error('Instagram pages cannot be read automatically — use "Post / poster" and paste the caption instead'), { status: 400 });
  return u.toString();
}

const meta = (html, prop) => decodeEntities(html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=["']([^"']*)`, 'i'))?.[1]
  || html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${prop}["']`, 'i'))?.[1] || '').trim();

/** Read a page and propose one or more gigs for the user to confirm. Nothing is saved here. */
export async function previewFromUrl(rawUrl) {
  const url = checkImportUrl(rawUrl);
  return previewFromHtml(await fetchText(url, { cacheTtlMin: 10 }), url);
}

export function previewFromHtml(html, url) {
  const site = meta(html, 'og:site_name');
  const found = extractJsonLdEvents(html).map(e => parseJsonLd(e, site, 'Imported page')).filter(Boolean).filter(l => l.date >= todayBoston());
  if (found.length) return { url, method: 'structured event data on the page', candidates: found.slice(0, 20).map(l => toDraft(l, url)) };
  const title = meta(html, 'og:title') || decodeEntities(html.match(/<title[^>]*>([^<]*)/i)?.[1] || '').trim();
  const desc = meta(html, 'og:description') || meta(html, 'description');
  const body = htmlToLines(html.replace(/<(script|style|nav|footer|header)[\s\S]*?<\/\1>/gi, '')).slice(0, 80).join('\n');
  const d = previewFromText([title, desc, body].filter(Boolean).join('\n'), { url, title });
  d.image ||= meta(html, 'og:image') || null;
  return { url, method: 'page text (no structured event data found — check every field)', candidates: [d] };
}

const TIME = /\b(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\.?\b/i;
const LOGISTICS = /\b(tickets?|doors|show\s*(?:at|:)?\s*\d|presale|on sale|link in bio|all ages|rsvp|free entry|cover)\b|\$\d|\b\d{1,2}\+|\b\d{1,2}(?::\d{2})?\s*[ap]\.?m\b|https?:\/\//i;
const PRESENTS = /^(.{2,60}?)\s+(?:presents?|proudly presents|&\s*friends present)\s*:?\s*$/i;
const to24 = m => `${String((+m[1] % 12) + (/p/i.test(m[3]) ? 12 : 0)).padStart(2, '0')}:${m[2] || '00'}`;

/** Turn pasted text (an event description, newsletter blurb or caption) into a draft gig. */
export function previewFromText(text, { url = null, title = null } = {}) {
  const lines = String(text || '').split(/\n+/).map(l => l.trim()).filter(Boolean).slice(0, 120);
  let date = null; for (const l of lines) { date = parseLooseDate(l); if (date) break; }
  const all = lines.join('\n');
  const showM = all.match(/\bshow\b[^\d\n]{0,10}(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m/i) || all.match(TIME);
  const time = showM ? to24(showM) : null;
  let venueSlug = null; let venueRaw = null;
  const venueLine = l => { for (const chunk of l.split(/\s(?:@|at)\s|[|•·–—,]/)) { const v = resolveVenue(chunk.trim()); if (v) return [v, chunk.trim()]; } return null; };
  for (const l of lines) { const v = venueLine(l); if (v) { [venueSlug, venueRaw] = v; break; } }
  // Act lines: not the presenter line, not dates, times, tickets or the venue.
  let presenter = null; const acts = [];
  for (const l of lines.slice(0, 30)) {
    const pm = l.match(PRESENTS); if (pm) { presenter ||= pm[1]; continue; }
    if (LOGISTICS.test(l) || parseLooseDate(l) || venueLine(l) || l.length > 90) continue;
    acts.push(l.replace(/^[-•*]\s*/, ''));
  }
  const joined = acts.length ? `${acts[0]}${acts.length > 1 ? ' with ' + acts.slice(1).map(x => x.replace(/^(with|w\/|\+|support(?:ed)? by|special guests?:?)\s*/i, '')).join(', ') : ''}` : '';
  const cap = captionLineup(joined || lines.slice(0, 3).join('\n'));
  const performers = cap.performers.slice(0, 8).map(p => ({ name: p.name, role: p.role || 'support', locality_hint: p.locality_hint }));
  return {
    title: (title || performers[0]?.name || acts[0] || lines[0] || '').slice(0, 200), date, time, venue_slug: venueSlug, venue_raw: venueRaw, url,
    performers, support_tba: !!cap.support_tba || /support\s*(tba|tbc|to be announced)/i.test(all), promoter_raw: presenter,
    status: detectStatus(lines.slice(0, 5).join(' ')) || 'scheduled', image: null,
    warnings: [!date && 'No date found', !venueSlug && 'Venue not recognised — choose it', !performers.length && 'No performers found — add them'].filter(Boolean),
  };
}

function toDraft(l, url) {
  const v = resolveVenue(l.venue_raw);
  return {
    title: l.title, date: l.date, time: l.time, venue_slug: v, venue_raw: l.venue_raw, url: l.url || url, image: l.image || null,
    performers: (l.lineup?.performers || []).map(p => ({ name: p.name, role: p.role || 'support' })), support_tba: !!l.lineup?.supportTBA,
    promoter_raw: l.promoter_raw, status: l.status || 'scheduled', warnings: v ? [] : ['Venue not recognised — choose it'],
  };
}

/** Save a confirmed gig. Everything in it is marked as supplied by the band. */
export function saveManualGig(g) {
  if (!g.date || !/^\d{4}-\d{2}-\d{2}$/.test(g.date)) throw Object.assign(new Error('A date is required'), { status: 400 });
  const venue = g.venue_slug ? get('SELECT slug, name FROM venues WHERE slug = ?', g.venue_slug) : null;
  if (!venue && !g.venue_raw) throw Object.assign(new Error('Choose a venue or type its name'), { status: 400 });
  const performers = (g.performers || []).map(p => ({ name: String(p.name || '').trim(), role: p.role || 'support' })).filter(p => p.name);
  if (!g.title && !performers.length) throw Object.assign(new Error('Give the gig a title or at least one performer'), { status: 400 });
  const title = String(g.title || performers.map(p => p.name).join(', ')).slice(0, 200);
  const listing = {
    source_event_id: `manual-${crypto.randomBytes(6).toString('hex')}`, url: g.url || null, title, venue_raw: venue?.name || g.venue_raw,
    date: g.date, time: g.time || null, lineup: { performers: performers.map(p => ({ ...p, evidence: 'Entered by the band' })), supportTBA: !!g.support_tba, presenter: g.promoter_raw || null },
    lineup_text: g.description ? String(g.description).slice(0, 2000) : null, promoter_raw: g.promoter_raw || null, status: g.status || 'scheduled',
    image: g.image || null, ticket_url: g.url || null, kind: classifyKind(title), extra: { manual: true, how: g.how || 'manual' },
  };
  const { eventId, created } = ingestListing('manual', listing, { sourceName: 'Added by you' });
  // Performers typed in by the band are user-supplied evidence and survive rescans.
  for (const p of performers) {
    const row = get('SELECT ep.id FROM event_performers ep JOIN artists a ON a.id = ep.artist_id WHERE ep.event_id = ? AND a.norm = ?', eventId, norm(p.name));
    if (row) update('event_performers', row.id, { manual: 1 });
  }
  const patch = {};
  if (g.promoter_slug) patch.promoter_slug = g.promoter_slug;
  if (g.image) patch.image = g.image;
  if (g.notes) patch.notes = g.notes;
  if (Object.keys(patch).length) { patch.override = { ...(get('SELECT override FROM events WHERE id = ?', eventId).override || {}), ...(g.promoter_slug ? { promoter_slug: g.promoter_slug } : {}) }; patch.updated_at = now(); update('events', eventId, patch); }
  logChange(eventId, 'manual', created ? `Added by you (${g.how || 'typed in'})` : `Your entry matched an existing listing and was added as evidence (${g.how || 'typed in'})`);
  return { event_id: eventId, created };
}

export const manualEventsCount = () => all("SELECT count(DISTINCT event_id) n FROM event_sources WHERE source = 'manual'")[0]?.n || 0;
