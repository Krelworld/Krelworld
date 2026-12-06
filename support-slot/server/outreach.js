// Contact routing + outreach drafting. Only verified facts from the band profile are used in drafts.
import { get, all, getSetting } from './db.js';

const fmtDate = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
const usable = c => c && c.active && !['historic'].includes(c.status) && (c.email || c.phone || c.url);
const BOOKING_ROLES = ['promoter', 'talent_buyer', 'booking_coordinator', 'org_route'];

/** Main Opportunities: who should receive the pitch? */
export function routeMain(ev) {
  const out = { primary: null, alternatives: [], why: [], warnings: [] };
  if (!ev.promoter_slug) {
    out.why.push('Promoter not yet identified — check the listing, ticket page or poster before contacting anyone.');
  } else {
    const rules = all(`SELECT r.*, c.* , r.id AS rule_id, r.note AS rule_note FROM routing_rules r JOIN contacts c ON c.id = r.contact_id
                       WHERE r.active = 1 AND r.promoter_slug = ? AND (r.venue_slug IS NULL OR r.venue_slug = ?) ORDER BY (r.venue_slug IS NULL), r.priority`, ev.promoter_slug, ev.venue_slug || '');
    const hit = rules.find(usable);
    if (hit) { out.primary = pick(hit); out.why.push(`Routing rule: ${hit.rule_note || ev.promoter_slug}${hit.venue_slug ? ` (${hit.venue_slug})` : ''}.`); }
    const promoterContacts = all('SELECT * FROM contacts WHERE promoter_slug = ? AND active = 1', ev.promoter_slug).filter(c => usable(c) && BOOKING_ROLES.includes(c.role));
    for (const c of promoterContacts) if (!out.primary) { out.primary = pick(c); out.why.push(`${c.name} books for ${c.org}.`); } else if (c.id !== out.primary.id) out.alternatives.push(pick(c));
  }
  const venueContacts = all('SELECT * FROM contacts WHERE active = 1').filter(c => (c.venue_slugs || []).includes(ev.venue_slug) && usable(c) && BOOKING_ROLES.includes(c.role));
  for (const c of venueContacts) {
    // A promoter's buyer is only right if that promoter runs this show. With the promoter unknown,
    // only the venue's own booker can be suggested (e.g. not every Crystal Ballroom show is G2G).
    const fits = c.promoter_slug ? c.promoter_slug === ev.promoter_slug : true;
    if (!out.primary && fits) { out.primary = pick(c); out.why.push(`${c.name} books ${ev.venue_slug}.`); }
    else if (c.promoter_slug && c.promoter_slug !== ev.promoter_slug) {
      if (!ev.promoter_slug && !out.alternatives.some(a => a.id === c.id)) { out.alternatives.push({ ...pick(c), note: `only if ${c.org || c.promoter_slug} is promoting this show` }); }
    } else if (!out.alternatives.some(a => a.id === c.id) && c.id !== out.primary?.id) out.alternatives.push(pick(c));
  }
  if (out.primary?.status === 'unconfirmed') out.warnings.push(`${out.primary.name}'s details are unconfirmed — verify before sending.`);
  return out;
}

/** Moonshots: recommend ONE best first point of contact and explain why (no scatter-gun outreach). */
export function routeMoonshot(ev, headliner, venue) {
  const out = { primary: null, alternatives: [], why: [], warnings: [] };
  const agents = (headliner?.agents || []).filter(a => a.status !== 'historic');
  const na = agents.find(a => /north america|us|usa|worldwide.*ex/i.test(a.territory || '') && (a.email || a.url));
  const mgmt = (headliner?.management || []).find(m => m.status !== 'historic' && (m.email || m.url));
  const policy = venue?.booking?.policy || '';
  if (na) { out.primary = { name: na.name || na.agency, org: na.agency, email: na.email, url: na.url, role: 'agent', status: na.status || 'verified', source_url: na.source_url }; out.why.push('North American booking agent — at these rooms touring artists usually choose or approve their own support, and the agent fields support requests for US dates.'); }
  else if (mgmt) { out.primary = { name: mgmt.name || mgmt.company, org: mgmt.company, email: mgmt.email, url: mgmt.url, role: 'management', status: mgmt.status || 'verified', source_url: mgmt.source_url }; out.why.push('Artist management — no verified North American agent found; management typically approves support choices.'); }
  else if (headliner?.links?.booking) { out.primary = { name: `${headliner.name} — booking contact`, url: headliner.links.booking, role: 'artist_contact' }; out.why.push("Artist's own published booking contact."); }
  if (agents.some(a => !/north america|us|usa/i.test(a.territory || ''))) out.warnings.push('A UK/European agent is listed — they normally do not book US dates. Use only if no NA contact exists.');
  const venueRoute = all('SELECT * FROM contacts WHERE active = 1').filter(c => (c.venue_slugs || []).includes(venue?.slug) && usable(c) && BOOKING_ROLES.includes(c.role) && c.status !== 'unconfirmed');
  for (const c of venueRoute) {
    if (!out.primary) { out.primary = pick(c); out.why.push(`No verified artist-side contact yet — use the venue's official booking route (${c.name}).${policy ? ' Policy: ' + policy : ''}`); }
    else out.alternatives.push(pick(c));
  }
  const prom = venue ? get('SELECT * FROM promoters WHERE slug = ?', (venue.promoters || [])[0]) : null;
  if (prom && prom.relationship !== 'none') out.why.push(`You have an existing relationship with ${prom.name} — mention it.`);
  if (!out.primary) out.why.push('No verified route yet — run "Research representation" or add the agent/manager manually.');
  out.why.push('Approach one route at a time; wait ~7–10 days before trying an alternative.');
  return out;
}

function pick(c) { return { id: c.id, name: c.name, title: c.title, org: c.org, email: c.email, phone: c.phone, url: c.url, role: c.role, status: c.status, source_url: c.source_url }; }

/** Build a draft pitch from verified facts only. */
export function draft(ev, cls, route, kind = 'main') {
  const p = getSetting('profile', {});
  const head = cls.headliner?.name || ev.title;
  const venue = ev.venue_slug ? get('SELECT name FROM venues WHERE slug = ?', ev.venue_slug)?.name : ev.venue_raw;
  const first = route.primary?.name && !/—|booking|submissions|route/i.test(route.primary.name) ? route.primary.name.split(' ')[0] : 'there';
  const supports = all("SELECT * FROM performances WHERE verified = 1 AND viruette_role = 'support' ORDER BY date DESC").slice(0, 4)
    .map(x => `${x.headliner || (x.billed_with || [])[0]} (${x.venue_name}${x.date ? ', ' + x.date.slice(0, 4) : ''})`);
  const links = [p.links?.spotify && `Spotify: ${p.links.spotify}`, p.links?.meridian && `MERIDIAN: ${p.links.meridian}`, p.links?.instagram && `Instagram: ${p.links.instagram}`, p.epk_url && `EPK: ${p.epk_url}`].filter(Boolean);
  const quote = (p.press_quotes || []).find(q => q.confidence === 'verified' && q.quote && q.quote.length < 160);
  const set = p.set_length_minutes?.typical ? `We can play anything from ${p.set_length_minutes.min || 25} to ${p.set_length_minutes.max || 45} minutes.` : '';
  const uk = cls.headliner?.country === 'GB' || cls.headliner?.country === 'IE';
  const subject = kind === 'main'
    ? `Support for ${head} — ${venue}, ${fmtDate(ev.date).split(',').slice(1).join(',').trim()}`
    : `Boston support for ${head} (${venue}, ${fmtDate(ev.date).split(',').slice(1).join(',').trim()})`;
  const lines = [
    `Hi ${first},`,
    '',
    kind === 'main'
      ? `I'm writing from Viruette — we'd love to be considered for the support slot when ${head} play${/s$/i.test(head) ? '' : 's'} ${venue} on ${fmtDate(ev.date)}.`
      : `I'm writing from Viruette, a Boston indie/art-rock band. If ${head} ${/s$/i.test(head) ? 'are' : 'is'} open to a local opener for ${venue} on ${fmtDate(ev.date)}, we'd love to be considered.`,
    '',
    `We're a British-American indie/art-rock band based in Boston${uk ? ' — the transatlantic connection has made us a natural fit for UK and Irish touring acts' : ''}. Our second album, MERIDIAN, came out in June 2026.`,
    supports.length ? `Recent support slots include ${supports.join(', ')}.` : '',
    quote ? `"${quote.quote}" — ${quote.publication}` : '',
    set,
    '',
    ...links,
    '',
    'Thanks for your time,',
    '[Your name] — Viruette',
  ].filter((l, i, arr) => !(l === '' && arr[i - 1] === ''));
  return { to: route.primary?.email || '', to_name: route.primary?.name || '', subject, body: lines.join('\n').trim() };
}

export function gmailUrl({ to, subject, body }) {
  const q = new URLSearchParams({ view: 'cm', fs: '1', to: to || '', su: subject || '', body: body || '' });
  return `https://mail.google.com/mail/?${q}`;
}
