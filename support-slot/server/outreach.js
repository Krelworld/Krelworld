// Contact routing + outreach drafting. Only verified facts from the band profile are used in drafts.
import { get, all, run, getSetting, now } from './db.js';
import { todayBoston, addDays } from './util.js';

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

// ---------------------------------------------------------------------------------------------
// Drafts: the band's own five templates. Placeholders: [Name] [Artist] [Artists] [Venue] [Date]
// [Month] [Link]. {{fan:A|B}} uses A only when the band has confirmed they are fans of the act,
// otherwise B — fandom is never claimed automatically.

export const DEFAULT_TEMPLATES = {
  existing_touring: {
    label: 'Existing promoter — touring support',
    when: 'A promoter or booker you already know, touring headliner',
    subject: '[Artist] at [Venue], [ShortDate]',
    body: "Hey [Name]!\n\nSaw you've got [Artist] coming up at [Venue] on [Date]. We'd love to open this one if there's scope for a local opener. Feels like it'd be a really good fit for us.\n\nLet us know!",
  },
  existing_local: {
    label: 'Existing promoter — local bill',
    when: 'A promoter or booker you already know, local bill with room',
    subject: '[Venue], [ShortDate]',
    body: "Hey [Name]!\n\nJust saw the [Artists] show at [Venue] on [Date]. We'd definitely be up for jumping on that if you're looking to add another band to the bill.\n\nLet us know!",
  },
  british_touring: {
    label: 'British touring act',
    when: 'A promoter you already know, UK headliner touring the US',
    subject: '[Artist] at [Venue], [ShortDate]',
    body: "Hey [Name]!\n\nSaw you've got [Artist] coming over from the UK in [Month]. We'd absolutely love to get on that one if there's room for local support. Think it'd be a particularly good fit for us.\n\nLet us know!",
  },
  unfamiliar_local: {
    label: 'Unfamiliar local promoter',
    when: "A promoter or booker who doesn't know Viruette yet",
    subject: 'Local support for [Artist] — [Venue], [ShortDate]',
    body: "Hey [Name],\n\nI'm with Viruette, a British-American indie/art-rock band based in Boston. We've previously opened for Pom Poko and L.A. Witch and played places including Crystal Ballroom, Sonia and the Middle East.\n\nSaw you've got [Artist] coming up at [Venue] and thought we'd be a really good fit if there's scope for local support.\n\nHere's our latest record: [Link]\n\nThanks!",
  },
  moonshot: {
    label: 'Moonshot — management or agent',
    when: "A Moonshot show, pitched to the headliner's agent or management",
    subject: 'Boston support for [Artist] — [Venue], [ShortDate]',
    body: "Hey [Name],\n\nI'm with Viruette, a British-American indie/art-rock band based in Boston.\n\nSaw that [Artist] is playing [Venue] on [Date]. {{fan:We're big fans of what they're doing and would love|We'd love}} to be considered for local support if there's any scope for it.\n\nWe've previously opened for touring acts including Pom Poko and L.A. Witch, and have played Crystal Ballroom, Sonia and the Middle East.\n\nHere's our latest record: [Link]\n\nThanks for considering us!",
  },
  venue_intro: {
    scope: 'relationship',
    label: 'Venue introduction — future support',
    when: "Introducing the band to a talent buyer (not about one show), asking to be kept in mind",
    subject: 'Viruette — Boston indie/art-rock, for future support at [Venue]',
    body: "Hi [Name],\n\nI'm with Viruette, a British-American indie/art-rock band based in Boston. We've previously opened for touring acts including Pom Poko and L.A. Witch, and have played Crystal Ballroom, Sonia and the Middle East.\n\nWe'd love to be considered for future support slots at [Venue] whenever a suitable touring bill comes up.\n\nHere's our latest record: [Link]\nAnd a short EPK: [EPK]\n\nThanks for your time!",
  },
  venue_epk: {
    scope: 'relationship',
    label: 'Sharing the EPK',
    when: 'Sending the EPK after a conversation or on request',
    subject: 'Viruette EPK',
    body: "Hi [Name],\n\nHere's Viruette's EPK: [EPK]\n\nIt has our latest record, live footage, press and previous support shows. Happy to send anything else that's useful.\n\nThanks!",
  },
  venue_follow_up: {
    scope: 'relationship',
    label: 'Relationship follow-up',
    when: 'A gentle follow-up some weeks after an introduction',
    subject: 'Re: Viruette — future support at [Venue]',
    body: "Hi [Name],\n\nJust following up on my note from [Sent] about Viruette. No rush at all — we'd still love to be kept in mind for a suitable support slot at [Venue].\n\nOur latest record, in case it's useful: [Link]\n\nThanks!",
  },
};

export function templates() {
  const saved = getSetting('outreach_templates', {}) || {};
  const out = {};
  for (const [k, t] of Object.entries(DEFAULT_TEMPLATES)) out[k] = { ...t, ...(saved[k] || {}), key: k, customised: !!saved[k] };
  return out;
}

const KNOWN = ['established', 'some'];

/** Which template fits this show and recipient? Returns { key, why }. */
export function chooseTemplate(ev, cls, route, kind = 'main') {
  if (kind === 'moonshot') return { key: 'moonshot', why: "Moonshot show — pitched to the headliner's team." };
  const c = route?.primary?.id ? get('SELECT relationship, promoter_slug FROM contacts WHERE id = ?', route.primary.id) : null;
  const prom = ev.promoter_slug ? get('SELECT name, relationship FROM promoters WHERE slug = ?', ev.promoter_slug) : null;
  const known = KNOWN.includes(c?.relationship) ? `you know ${route.primary.name}` : prom?.relationship === 'established' ? `you have an established relationship with ${prom.name}` : null;
  if (!known) return { key: 'unfamiliar_local', why: `No recorded relationship with ${route?.primary?.name || prom?.name || 'this contact'}, so the message introduces the band. Set the relationship in Promoters & Contacts if that's wrong.` };
  if (cls.billType === 'local') return { key: 'existing_local', why: `Local bill, and ${known}.` };
  if (cls.headliner?.country === 'GB' && cls.billType === 'touring') return { key: 'british_touring', why: `UK headliner touring here, and ${known}.` };
  return { key: 'existing_touring', why: `Touring headliner, and ${known}.` };
}

const join = names => names.length <= 1 ? (names[0] || '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
const GENERIC = /—|booking|submissions|route|info|team|office|inquir|general/i;

export function firstName(primary) {
  const n = primary?.name;
  if (!n || GENERIC.test(n) || ['org_route', 'artist_contact'].includes(primary.role)) return null;
  return n.trim().split(/\s+/)[0];
}

export function fill(text, vars, fan) {
  let out = text.replace(/\{\{fan:([^|}]*)\|([^}]*)\}\}/g, (_, yes, no) => (fan ? yes : no));
  out = out.replace(/\[(Name|Artist|Artists|Venue|Date|ShortDate|Month|Link|EPK|Sent)\]/g, (m, k) => vars[k] ?? m);
  return out;
}

/** Build a draft from the chosen template. Missing facts stay as visible [Placeholders] and are listed. */
export function draft(ev, cls, route, kind = 'main', opts = {}) {
  const p = getSetting('profile', {});
  const T = templates();
  const auto = chooseTemplate(ev, cls, route, kind);
  const key = T[opts.template] && !T[opts.template].scope ? opts.template : auto.key;
  const t = T[key];
  const venue = ev.venue_slug ? get('SELECT name FROM venues WHERE slug = ?', ev.venue_slug)?.name : ev.venue_raw;
  const head = cls.headliner?.name || ev.title;
  const names = (cls.performers || []).filter(x => !/^viruette$/i.test(x.name)).map(x => x.name);
  const headArtist = cls.headliner?.artist_id ? get('SELECT manual FROM artists WHERE id = ?', cls.headliner.artist_id) : null;
  const fan = opts.fan ?? !!headArtist?.manual?.fan_confirmed;
  const d = new Date(ev.date + 'T12:00:00Z');
  const vars = {
    Name: firstName(route?.primary) ?? undefined,
    Artist: head, Artists: join(names.length ? names : [head]), Venue: venue || undefined,
    Date: fmtDate(ev.date), ShortDate: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
    Month: d.toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' }),
    Link: p.outreach_link || p.links?.meridian || undefined,
  };
  const subject = fill(t.subject, vars, fan);
  const body = fill(t.body, vars, fan);
  const missing = [...new Set([...`${subject}\n${body}`.matchAll(/\[(Name|Artist|Artists|Venue|Date|ShortDate|Month|Link)\]/g)].map(m => m[0]))];
  const notes = [];
  if (missing.includes('[Name]')) notes.push('No named person for this contact — replace [Name] or use "Hey there".');
  if (missing.includes('[Link]')) notes.push('Add your latest record link in Profile (outreach link).');
  if (/\{\{fan:/.test(t.body) && !fan) notes.push(`Fan line left out. Tick "We're genuinely fans" only if that's true for ${head}.`);
  return {
    to: route?.primary?.email || '', to_name: route?.primary?.name || '', subject, body,
    template: key, template_label: t.label, template_auto: auto.key, template_why: auto.why,
    fan, fan_available: /\{\{fan:/.test(t.body), missing, notes,
    options: Object.values(T).filter(x => !x.scope).map(x => ({ key: x.key, label: x.label })),
  };
}

/** Duplicate-outreach guard. 'block' items need explicit confirmation; 'warn' items are advisory. */
export function outreachConflicts(eventId, { contact_id = null, to_email = null } = {}) {
  const out = [];
  const ev = get('SELECT id, date, eligibility FROM events WHERE id = ?', eventId);
  const same = all("SELECT * FROM outreach WHERE event_id = ? AND status != 'draft' ORDER BY id DESC", eventId);
  for (const o of same) out.push({ level: 'block', text: `Already contacted ${o.to_name || o.to_email || 'someone'} about this show on ${(o.sent_at || o.created_at || '').slice(0, 10)} (${o.status.replace(/_/g, ' ')}).` });
  const headId = ev?.eligibility?.headliner?.artist_id;
  if (headId) {
    const other = all(`SELECT o.*, e.date, e.title FROM outreach o JOIN events e ON e.id = o.event_id
      WHERE o.artist_id = ? AND o.event_id != ? AND o.status != 'draft' AND e.date >= date('now','-1 day')`, headId, eventId);
    for (const o of other) out.push({ level: 'warn', text: `You already asked about ${o.title} on ${o.date} (contacted ${o.to_name || o.to_email || 'someone'}). Mention both dates rather than sending two pitches.` });
  }
  const email = (to_email || '').trim().toLowerCase();
  if (contact_id || email) {
    const recent = all(`SELECT o.*, e.title, e.date FROM outreach o LEFT JOIN events e ON e.id = o.event_id
      WHERE o.status != 'draft' AND o.event_id != ? AND o.sent_at >= ? AND (o.contact_id = ? OR lower(o.to_email) = ?)`, eventId, new Date(Date.now() - 14 * 864e5).toISOString(), contact_id || -1, email || '#');
    for (const o of recent) out.push({ level: 'warn', text: `You emailed ${o.to_name || o.to_email} on ${o.sent_at.slice(0, 10)} about ${o.title || 'another show'}. Consider waiting or combining requests.` });
  }
  return out;
}

const GMAIL_SAFE = 1800;
export function gmailUrl({ to, subject, body }, mode = 'full') {
  const params = { view: 'cm', fs: '1', to: to || '' };
  if (mode === 'full') Object.assign(params, { su: subject || '', body: body || '' });
  const au = getSetting('gmail_authuser', null);
  if (au != null && au !== '') params.authuser = String(au);
  return `https://mail.google.com/mail/?${new URLSearchParams(params)}`;
}
export function gmailLinks(msg) {
  const full = gmailUrl(msg, 'full');
  return { gmail: full, gmail_recipient: gmailUrl(msg, 'recipient'), gmail_long: full.length > GMAIL_SAFE };
}

export const followUpDate = (from = todayBoston()) => addDays(from, Number(getSetting('follow_up_days', 7)) || 7);

/** Time-based stage moves: contacted → awaiting after a day; awaiting → follow-up due on the follow-up date.
 *  Never moves anything to "no response" on its own — that is the band's call. */
export function pipelineMaintenance() {
  const today = todayBoston(); const ts = now();
  const moved = [];
  for (const e of all(`SELECT e.id FROM events e WHERE e.pipeline = 'contacted' AND EXISTS
      (SELECT 1 FROM outreach o WHERE o.event_id = e.id AND o.status IN ('sent','follow_up_sent') AND o.sent_at < ?)`, addDays(today, -1) + 'T00:00:00Z')) {
    run("UPDATE events SET pipeline = 'awaiting', updated_at = ? WHERE id = ?", ts, e.id); moved.push(e.id);
  }
  for (const e of all(`SELECT DISTINCT e.id FROM events e JOIN outreach o ON o.event_id = e.id WHERE e.pipeline IN ('contacted','awaiting')
      AND o.status IN ('sent','follow_up_sent') AND o.follow_up_at IS NOT NULL AND o.follow_up_at <= ?`, today)) {
    run("UPDATE events SET pipeline = 'follow_up_due', updated_at = ? WHERE id = ?", ts, e.id);
    run("INSERT INTO event_changes (event_id, at, kind, detail) VALUES (?, ?, 'pipeline', ?)", e.id, ts, 'Follow-up due — no reply recorded');
    moved.push(e.id);
  }
  return moved;
}
