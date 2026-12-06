// Relationship development with venues and talent buyers (brief §23) and the mini-EPK.
// Everything here is built from what is recorded: verified profile facts, saved contacts, logged contact.
// Familiarity is only ever set by the band; nothing infers that someone "knows" Viruette.
import { venueCorrespondence } from './dataimport.js';
import { all, get, insert, update, run, now, getSetting } from './db.js';
import { todayBoston, addDays, norm } from './util.js';
import { templates, fill, firstName, gmailLinks } from './outreach.js';

export const LOG_KINDS = {
  intro: 'Introduced the band', record: 'Shared the latest record', epk: 'Sent the EPK', future: 'Asked to be considered for future support',
  introduction: 'Useful introduction made', feedback: 'Professional feedback', follow_up: 'Followed up', reply: 'They replied', meeting: 'Met in person', note: 'Note',
};
const KNOWN = ['established', 'some'];
const BOOKING_ROLES = ['talent_buyer', 'promoter', 'booking_coordinator', 'venue_manager', 'org_route', 'executive'];
const err = (status, m) => Object.assign(new Error(m), { status });

/** Interval before a relationship follow-up is suggested (default six weeks). */
export const relFollowUpDays = () => Number(getSetting('relationship_follow_up_days', 42)) || 42;

export function addLog(slug, b) {
  const v = get('SELECT slug, name FROM venues WHERE slug = ?', slug); if (!v) throw err(404, 'Unknown venue');
  const kinds = (b.kinds || []).filter(k => LOG_KINDS[k]);
  if (!kinds.length) throw err(400, 'Choose what happened');
  const c = b.contact_id ? get('SELECT id, name, org, relationship FROM contacts WHERE id = ?', b.contact_id) : null;
  if (!c && !b.person && !b.org) throw err(400, 'Who was it with? Choose a contact or type a name or organisation');
  const date = /^\d{4}-\d{2}-\d{2}$/.test(b.date || '') ? b.date : todayBoston();
  // Outgoing contact gets a suggested follow-up; a reply, feedback or note does not.
  const outgoing = kinds.some(k => ['intro', 'record', 'epk', 'future', 'follow_up'].includes(k));
  const follow = b.follow_up_at === '' || b.follow_up_at === null ? null : (b.follow_up_at || (outgoing ? addDays(date, relFollowUpDays()) : null));
  const id = insert('contact_log', { venue_slug: slug, promoter_slug: b.promoter_slug || null, contact_id: c?.id || null, person: c ? c.name : (b.person || null), org: b.org || c?.org || null,
    kinds, date, summary: b.summary ? String(b.summary).slice(0, 4000) : null, follow_up_at: follow, created_at: now() });
  // A reply or follow-up closes the earlier entries' follow-up for the same person.
  run(`UPDATE contact_log SET follow_up_at = NULL WHERE venue_slug = ? AND id != ? AND date <= ? AND IFNULL(contact_id, -1) = IFNULL(?, -1) AND IFNULL(person,'') = IFNULL(?,'')`, slug, id, date, c?.id || null, c ? c.name : (b.person || null));
  if (c && b.familiar === true && !KNOWN.includes(c.relationship)) setFamiliar(c.id, true);
  return id;
}

/** The band says this person knows (or no longer knows) Viruette. Changes which templates are suggested. */
export function setFamiliar(contactId, on) {
  const c = get('SELECT * FROM contacts WHERE id = ?', contactId); if (!c) throw err(404, 'Unknown contact');
  const relationship = on ? (KNOWN.includes(c.relationship) ? c.relationship : 'some') : 'none';
  update('contacts', c.id, { relationship, updated_at: now() });
  return relationship;
}

function venueContacts(v) {
  const orgs = [v.booking?.organisation, ...(v.promoters || [])].filter(Boolean).map(s => String(s).toLowerCase());
  return all('SELECT * FROM contacts WHERE active = 1').filter(c => (c.venue_slugs || []).includes(v.slug) || (c.promoter_slug && (v.promoters || []).includes(c.promoter_slug))
    || (c.org && orgs.some(o => o.includes(String(c.org).toLowerCase()) || String(c.org).toLowerCase().includes(o.split(' / ')[0]))))
    // Rentals, private events, marketing and box office don't book support acts.
    .filter(c => c.status !== 'historic' && !['private_events', 'venue_rental', 'marketing', 'box_office'].includes(c.role))
    .sort((a, b) => (BOOKING_ROLES.indexOf(a.role) + 1 || 99) - (BOOKING_ROLES.indexOf(b.role) + 1 || 99));
}

export function venueIntel(slug) {
  const v = get('SELECT * FROM venues WHERE slug = ?', slug); if (!v) throw err(404, 'Unknown venue');
  const today = todayBoston();
  const contacts = venueContacts(v).map(c => ({ id: c.id, name: c.name, title: c.title, role: c.role, org: c.org, email: c.email, phone: c.phone, url: c.url,
    status: c.status, source_url: c.source_url, verified_at: c.verified_at, relationship: c.relationship, familiar: KNOWN.includes(c.relationship), notes: c.notes }));
  const log = all('SELECT * FROM contact_log WHERE venue_slug = ? ORDER BY date DESC, id DESC', slug).map(l => ({ ...l, kind_labels: (l.kinds || []).map(k => LOG_KINDS[k]) }));
  const outreach = all(`SELECT o.id, o.event_id, o.to_name, o.to_email, o.org, o.status, o.sent_at, o.response, o.outcome, e.title, e.date FROM outreach o JOIN events e ON e.id = o.event_id
    WHERE e.venue_slug = ? AND o.status != 'draft' ORDER BY o.sent_at DESC`, slug);
  const corr = venueCorrespondence(slug, v.promoters || []);
  const history = [
    ...log.map(l => ({ type: 'log', id: l.id, date: l.date, who: l.person || l.org, what: l.kind_labels.join(', '), detail: l.summary, follow_up_at: l.follow_up_at })),
    ...outreach.map(o => ({ type: 'outreach', id: o.id, event_id: o.event_id, date: (o.sent_at || '').slice(0, 10), who: o.to_name || o.to_email || o.org, what: `Pitched for ${o.title} (${o.date}) — ${o.status.replace(/_/g, ' ')}`, detail: [o.response, o.outcome].filter(Boolean).join(' · ') || null })),
    ...corr.map(c => ({ type: 'email', id: c.id, date: (c.last_at || '').slice(0, 10), who: c.name ? `${c.name} <${c.email}>` : c.email,
      what: `Email history: ${c.sent} sent, ${c.received} received${c.first_at ? ` since ${c.first_at.slice(0, 7)}` : ''}`, detail: c.last_subject ? `Last: “${c.last_subject}”` : null })),
  ].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const due = log.filter(l => l.follow_up_at && l.follow_up_at <= today);
  const upcoming = all(`SELECT id, date, title, category, eligibility, scores, pipeline FROM events WHERE venue_slug = ? AND date >= ? AND dismissed = 0 AND status != 'cancelled'
    AND IFNULL(json_extract(eligibility, '$.status'), '') != 'excluded' ORDER BY date LIMIT 60`, slug, today)
    .map(e => ({ id: e.id, date: e.date, title: e.title, pipeline: e.pipeline, actionable: !!e.eligibility?.moonshot?.actionable, music: e.scores?.music ?? null, music_stars: e.scores?.music_stars ?? null, booking_stars: e.scores?.booking_stars ?? null, status: e.eligibility?.status }))
    .sort((a, b) => (b.actionable - a.actionable) || (b.music ?? -1) - (a.music ?? -1)).slice(0, 10);
  const familiar = contacts.filter(c => c.familiar);
  const status = familiar.length ? { level: 'known', text: `${familiar.map(c => c.name).join(', ')} ${familiar.length === 1 ? 'knows' : 'know'} Viruette (recorded by you or from two-way email history).` }
    : corr.some(c => c.received > 0) ? { level: 'started', text: `You've corresponded with ${corr.filter(c => c.received > 0).map(c => c.name || c.email).join(', ')} (email history) — mark them as knowing Viruette if that's fair.` }
    : log.length || outreach.length || corr.length ? { level: 'started', text: `Contact started (${log.length + outreach.length + corr.length} recorded), no one marked as familiar with Viruette yet.` }
    : { level: 'none', text: 'No relationship yet. Viruette has not played here and no contact is recorded.' };
  return { venue: v, contacts, history, follow_ups_due: due, upcoming, relationship: status, approaches: approaches(v, contacts, log, upcoming), log_kinds: LOG_KINDS, correspondence: corr };
}

/** Honest, ranked ways in. Only genuine, recorded relationships are suggested as introductions. */
function approaches(v, contacts, log, upcoming) {
  const out = [];
  const familiar = contacts.filter(c => c.familiar);
  if (familiar.length) out.push({ strength: 'strong', text: `Write to ${familiar[0].name} directly — you've recorded that they know Viruette.` });
  const promoterSlugs = (v.promoters || []).filter(Boolean);
  const knownPromoters = all('SELECT slug, name, relationship FROM promoters').filter(p => KNOWN.includes(p.relationship) && promoterSlugs.some(s => s === p.slug || String(s).toLowerCase().includes(p.name.toLowerCase())));
  for (const p of knownPromoters) out.push({ strength: 'strong', text: `Ask ${p.name} — you have ${p.relationship === 'established' ? 'an established' : 'some'} relationship and they book shows here.` });
  // Acts Viruette has supported (verified shows) who play this room. Only worth asking if the relationship is genuine:
  // a shared bill alone is not a friendship, so this is phrased as a question for the band.
  for (const sup of all("SELECT headliner, date FROM performances WHERE viruette_role = 'support' AND headliner IS NOT NULL AND verified = 1")) {
    const a = get('SELECT id, name FROM artists WHERE norm = ?', norm(sup.headliner)); if (!a) continue;
    const plays = get(`SELECT e.date FROM events e JOIN event_performers ep ON ep.event_id = e.id WHERE ep.artist_id = ? AND e.venue_slug = ? AND ep.removed = 0 ORDER BY e.date DESC LIMIT 1`, a.id, v.slug);
    if (plays) out.push({ strength: 'possible', text: `You supported ${a.name} (${sup.date.slice(0, 7)}), and they ${plays.date >= todayBoston() ? 'are booked to play' : 'have played'} here. If you're genuinely on good terms, an introduction from them could help — a shared bill on its own isn't a relationship.` });
  }
  const best = upcoming.find(e => e.actionable && (e.music ?? 0) >= 70);
  if (best) out.push({ strength: 'medium', text: `Pitch for a specific show: ${best.title} (${best.date}). Use the one recommended contact route on that show — not every representative at once.`, event_id: best.id });
  const b = v.booking || {};
  const route = b.email || b.phone || b.url;
  if (route) out.push({ strength: familiar.length ? 'medium' : 'starting point', text: `Introduce the band through the public booking route (${b.organisation || v.name}: ${[b.email, b.phone].filter(Boolean).join(' / ') || b.url}) and ask to be considered for future support. Keep it short and include the latest record and EPK.` });
  if (b.policy) out.push({ strength: 'context', text: `Booking policy: ${b.policy}` });
  if (log.some(l => (l.kinds || []).includes('feedback'))) out.push({ strength: 'context', text: 'You have professional feedback recorded here — re-read it before writing again.' });
  return out;
}

/** Draft a relationship message (not about one show). Missing facts stay as visible [Placeholders]. */
export function introDraft(slug, { contact_id = null, template = 'venue_intro' } = {}) {
  const v = get('SELECT * FROM venues WHERE slug = ?', slug); if (!v) throw err(404, 'Unknown venue');
  const T = templates(); const t = T[template]?.scope === 'relationship' ? T[template] : T.venue_intro;
  const c = contact_id ? get('SELECT * FROM contacts WHERE id = ?', contact_id) : null;
  const b = v.booking || {};
  const to = c?.email || (!c ? b.email : '') || '';
  const p = getSetting('profile', {}) || {};
  const lastIntro = get("SELECT date FROM contact_log WHERE venue_slug = ? AND (kinds LIKE '%intro%' OR kinds LIKE '%future%') ORDER BY date DESC LIMIT 1", slug);
  const vars = { Name: firstName(c) ?? undefined, Venue: v.name, Link: p.outreach_link || p.links?.meridian || undefined, EPK: p.epk_url || undefined,
    Sent: lastIntro ? new Date(lastIntro.date + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' }) : undefined };
  const subject = fill(t.subject, vars, false); const body = fill(t.body, vars, false);
  const missing = [...new Set([...`${subject}\n${body}`.matchAll(/\[(Name|Venue|Link|EPK|Sent)\]/g)].map(m => m[0]))];
  const notes = [];
  if (missing.includes('[Name]')) notes.push('No named person — replace [Name] or open with "Hi there".');
  if (missing.includes('[EPK]')) notes.push('No EPK link saved. Download the mini-EPK from the Profile page and attach it, or add a hosted EPK link to the profile.');
  if (missing.includes('[Link]')) notes.push('Add your latest record link in the Profile (outreach link).');
  if (missing.includes('[Sent]')) notes.push('No earlier introduction is logged for this venue — log it first, or edit the date in.');
  if (c && c.status && !['verified', 'user_supplied'].includes(c.status)) notes.push(`${c.name} is ${c.status} as a contact here — the public booking route may be safer.`);
  if (!to) notes.push(c ? `No public email recorded for ${c.name}.` : `No public booking email recorded for ${v.name}${b.phone ? ` — the public route is by phone: ${b.phone}` : ''}.`);
  const msg = { to, subject, body };
  return { ...msg, ...gmailLinks(msg), template: Object.entries(T).find(([, x]) => x === t)?.[0], to_name: c?.name || b.organisation || v.name, missing, notes,
    options: Object.values(T).filter(x => x.scope === 'relationship').map(x => ({ key: x.key, label: x.label })) };
}

export function relationshipFollowUps() {
  return all(`SELECT l.*, v.name venue_name FROM contact_log l JOIN venues v ON v.slug = l.venue_slug WHERE l.follow_up_at IS NOT NULL AND l.follow_up_at <= ? ORDER BY l.follow_up_at`, todayBoston());
}

// ---- Mini-EPK: verified profile facts only. Unverified items are listed as left out, never silently included.
const verified = x => x && (x.confidence === 'verified' || x.confidence == null && x.source_url);
export function epk() {
  const p = getSetting('profile', {}) || {};
  const left = [];
  const press = [...(p.press_quotes || [])].sort((a, b) => (b.date || '').localeCompare(a.date || '')).filter(q => { const ok = verified(q); if (!ok) left.push(`Press quote from ${q.publication || 'unknown'} (not verified)`); return ok; }).slice(0, 5);
  const releases = [...(p.discography || [])].filter(verified).sort((a, b) => (b.release_date || '').localeCompare(a.release_date || ''));
  const latest = releases.filter(r => /^(lp|ep|album|mini-album)\b/i.test(r.type || '')).slice(0, 2);
  const footage = (p.footage || []).filter(verified).slice(0, 3);
  const perf = all('SELECT * FROM performances ORDER BY date DESC');
  const supports = perf.filter(x => x.viruette_role === 'support' && x.headliner);
  for (const s of supports.filter(x => !x.verified)) left.push(`Support for ${s.headliner} on ${s.date} (not verified — confirm it in the Profile to include it)`);
  const venues = [...new Set(perf.filter(x => x.verified && x.venue_name && !/confirm/i.test(x.venue_name)).map(x => x.venue_name))];
  const contact = p.booking_contact || {};
  if (!contact.email) left.push('Booking contact (add a booking email to the Profile)');
  if (p.draw?.verified == null) left.push('Ticket draw (none supplied — the EPK never estimates one)');
  return {
    name: p.name || 'Viruette', tagline: p.tagline || '', base: p.base || '', bio: p.bio || '',
    links: Object.fromEntries(Object.entries(p.links || {}).filter(([k, u]) => u && ['bandcamp', 'spotify', 'apple_music', 'youtube', 'instagram'].includes(k))),
    latest_music: { url: p.outreach_link || p.links?.meridian || null, releases: latest.map(r => ({ title: r.title, type: r.type, date: r.release_date, url: r.url || r.source_url })) },
    press: press.map(q => ({ quote: q.quote, publication: q.publication, author: q.author, date: q.date, url: q.source_url })),
    footage: footage.map(f => ({ title: f.title, url: f.url, published: f.published })),
    supports: supports.filter(x => x.verified).map(x => ({ headliner: x.headliner, venue: x.venue_name, date: x.date })),
    venues, recognition: (p.recognition || []).map(r => r.text),
    draw: p.draw?.verified != null ? p.draw : null,
    contact: contact.email ? { name: contact.name || null, email: contact.email, phone: contact.phone || null } : null,
    photos: (p.photos || []).map(x => typeof x === 'string' ? x : x?.url).filter(u => /^https?:\/\//i.test(u || '')).slice(0, 2),
    left_out: left,
  };
}

const monthYear = d => d ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }) : '';
export function epkText(e = epk()) {
  return [
    `${e.name.toUpperCase()} — ${e.tagline}`, e.base, '', e.bio, '',
    e.latest_music.url ? `Latest music: ${e.latest_music.url}` : null,
    ...e.latest_music.releases.map(r => `• ${r.title} (${r.type}, ${monthYear(r.date)})`), '',
    e.supports.length ? 'Selected support shows:' : null, ...e.supports.map(s => `• ${s.headliner} — ${s.venue}, ${monthYear(s.date)}`), e.supports.length ? '' : null,
    e.venues.length ? `Boston-area venues played: ${e.venues.join(', ')}` : null, e.venues.length ? '' : null,
    e.press.length ? 'Press:' : null, ...e.press.map(q => `“${q.quote}” — ${q.publication}${q.author ? ` (${q.author})` : ''}`), e.press.length ? '' : null,
    e.recognition.length ? e.recognition.join('\n') : null, e.recognition.length ? '' : null,
    e.footage.length ? 'Live footage:' : null, ...e.footage.map(f => `• ${f.title}: ${f.url}`), e.footage.length ? '' : null,
    Object.keys(e.links).length ? `Links: ${Object.values(e.links).join(' · ')}` : null,
    e.contact ? `Booking: ${[e.contact.name, e.contact.email, e.contact.phone].filter(Boolean).join(' · ')}` : null,
  ].filter(x => x !== null).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => /^https?:\/\//i.test(u || '') ? h(u) : '#';
/** A self-contained one-page EPK (no external assets) that can be attached to an email or hosted anywhere. */
export function epkHtml(e = epk()) {
  const sec = (t, body) => body ? `<section><h2>${h(t)}</h2>${body}</section>` : '';
  const LINK_LABEL = { bandcamp: 'Bandcamp', spotify: 'Spotify', apple_music: 'Apple Music', youtube: 'YouTube', instagram: 'Instagram' };
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${h(e.name)} — EPK</title>
<style>body{margin:0;background:#121211;color:#ece8df;font:16px/1.55 Georgia,serif}main{max-width:720px;margin:0 auto;padding:2.2rem 1.3rem 3rem}
h1{font-size:2.4rem;margin:0;letter-spacing:.02em}h2{font:600 .78rem/1 system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#c2a467;margin:2rem 0 .7rem}
.tag{color:#b9b2a3;font-style:italic;margin:.2rem 0 0}a{color:#d8be86}ul{padding-left:1.1rem}li{margin:.25rem 0}blockquote{margin:.6rem 0;padding-left:.9rem;border-left:2px solid #c2a467}
blockquote footer{font:.85rem system-ui,sans-serif;color:#9c9584;margin-top:.2rem}.links a{margin-right:1rem;font-family:system-ui,sans-serif;font-size:.9rem}.small{font:.8rem system-ui,sans-serif;color:#9c9584}</style></head>
<body><main>${e.photos[0] ? `<img src="${safeUrl(e.photos[0])}" alt="${h(e.name)}" style="width:100%;border-radius:6px;margin-bottom:1.2rem">` : ''}<header><h1>${h(e.name)}</h1><p class="tag">${h(e.tagline)}${e.base ? ` · ${h(e.base)}` : ''}</p>
<p class="links">${Object.entries(e.links).map(([k, u]) => `<a href="${safeUrl(u)}">${h(LINK_LABEL[k] || k)}</a>`).join('')}</p></header>
${sec('About', `<p>${h(e.bio)}</p>`)}
${sec('Latest music', `${e.latest_music.url ? `<p><a href="${safeUrl(e.latest_music.url)}">Listen to the latest record</a></p>` : ''}${e.latest_music.releases.length ? `<ul>${e.latest_music.releases.map(r => `<li>${r.url ? `<a href="${safeUrl(r.url)}">${h(r.title)}</a>` : h(r.title)} — ${h(r.type)}, ${h(monthYear(r.date))}</li>`).join('')}</ul>` : ''}`)}
${sec('Live', e.footage.length ? `<ul>${e.footage.map(f => `<li><a href="${safeUrl(f.url)}">${h(f.title)}</a></li>`).join('')}</ul>` : '')}
${sec('Selected support shows', e.supports.length ? `<ul>${e.supports.map(s => `<li>${h(s.headliner)} — ${h(s.venue)}, ${h(monthYear(s.date))}</li>`).join('')}</ul>` : '')}
${sec('Boston-area venues played', e.venues.length ? `<p>${e.venues.map(h).join(' · ')}</p>` : '')}
${sec('Press', e.press.map(q => `<blockquote>“${h(q.quote)}”<footer>${q.url ? `<a href="${safeUrl(q.url)}">${h(q.publication)}</a>` : h(q.publication)}${q.author ? `, ${h(q.author)}` : ''}${q.date ? `, ${h(monthYear(q.date))}` : ''}</footer></blockquote>`).join(''))}
${sec('Recognition', e.recognition.length ? `<ul>${e.recognition.map(r => `<li>${h(r)}</li>`).join('')}</ul>` : '')}
${sec('Booking', e.contact ? `<p>${e.contact.name ? `${h(e.contact.name)}<br>` : ''}<a href="mailto:${h(e.contact.email)}">${h(e.contact.email)}</a>${e.contact.phone ? `<br>${h(e.contact.phone)}` : ''}</p>` : '')}
<p class="small">Every fact on this page links to, or is drawn from, a public source.</p></main></body></html>`;
}
