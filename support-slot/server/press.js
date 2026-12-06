// Press: music-media contacts, the band's press releases, and pitches written in the band's own style.
// Nothing here sends email. Drafts open in Gmail; a pitch is recorded only when you say you sent it.
// Familiarity is never invented: the "we've spoken before" template is chosen only when a contact has
// actually written back (received > 0), and "thanks for featuring" lines only appear for recorded coverage.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { all, get, run, insert, update, now, getSetting, setSetting } from './db.js';
import { todayBoston, addDays } from './util.js';
import { gmailLinks } from './outreach.js';

export const PRESS_ROLES = ['writer', 'editor', 'music_editor', 'producer', 'dj', 'curator', 'publicist', 'a_and_r', 'founder', 'label_manager', 'other'];
export const CONTACT_KINDS = { press: 'Press', label: 'Record label' };
export const SUBMISSIONS = { yes: 'Accepts submissions', pr_only: 'Through publicists / PR only', no: 'Not accepting submissions', unclear: 'Submission policy unclear' };
export const SUBMISSION_METHODS = { email: 'Email', form: 'Web form', submithub: 'SubmitHub', groover: 'Groover', other: 'Other route', none: 'None' };
export const EMAIL_STATUS = { listed: 'Published on their own site', verified: 'Confirmed by a reply', unverified: 'Not checked', bounced: 'Bounced' };
export const PRESS_STATUS = { sent: 'Sent', follow_up_sent: 'Follow-up sent', replied: 'Replied', covered: 'Covered', passed: 'Passed', no_reply: 'No reply' };
export const RELEASE_KINDS = ['single', 'EP', 'album', 'video', 'show', 'tour', 'news'];

// ---------------------------------------------------------------------------------------------
// Press contact rating: a transparent priority, not a prediction. Four parts, each explained:
//  reach    — how many people the outlet reaches (your judgement of its tier; unknown stays unknown)
//  fit      — how well what they cover matches Viruette's sound (from their "covers" notes and tags)
//  stature  — how realistic coverage is for a band at Viruette's current level (smaller outlets are likelier)
//  history  — whether they've featured or replied to Viruette before (only recorded facts count)
export const REACH = {
  major: { label: 'Major national / international', value: 100, stature: 20 },
  national: { label: 'National', value: 80, stature: 45 },
  regional: { label: 'Regional (New England / Northeast)', value: 62, stature: 70 },
  local: { label: 'Local (Boston)', value: 50, stature: 92 },
  niche: { label: 'Niche blog, podcast or playlist', value: 40, stature: 88 },
  radio: { label: 'College / community radio', value: 45, stature: 90 },
};
// Labels: size instead of reach. "Stature" is the same idea: how realistic a deal is for a self-releasing band.
export const LABEL_TIERS = {
  major: { label: 'Major or major-owned', value: 100, stature: 8 },
  large_indie: { label: 'Large independent', value: 88, stature: 28 },
  indie: { label: 'Established independent', value: 72, stature: 55 },
  small_indie: { label: 'Small independent', value: 58, stature: 80 },
  micro: { label: 'Micro / tape / 7" label', value: 46, stature: 92 },
};
export const tiersFor = kind => kind === 'label' ? LABEL_TIERS : REACH;
const RATING_W = { reach: 0.25, fit: 0.3, stature: 0.2, history: 0.25 };
const starsOf = s => s >= 82 ? 5 : s >= 68 ? 4 : s >= 54 ? 3 : s >= 40 ? 2 : 1;
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, '').toLowerCase(); } catch { return null; } };
export const normOutlet = s => String(s || '').toLowerCase().replace(/^the\s+/, '').replace(/[^a-z0-9]/g, '');

/** Outlets that have verifiably covered Viruette (profile press quotes), by name and web domain. */
export function knownCoverage() {
  const p = getSetting('profile', {}) || {};
  const out = [];
  for (const q of p.press_quotes || []) if (q.confidence !== 'unverified') out.push({ outlet: q.publication, key: normOutlet(q.publication), host: hostOf(q.source_url), title: q.subject, date: q.date, url: q.source_url });
  return out;
}

export function rateContact(c, ctx = {}) {
  const fp = ctx.fp || getSetting('fingerprint', {}) || {};
  const cov = ctx.coverage || knownCoverage();
  const reasons = [];
  const parts = {};
  const isLabel = c.kind === 'label';
  const tier = tiersFor(c.kind)[c.reach];
  if (tier) { parts.reach = tier.value; parts.stature = tier.stature; reasons.push(`${isLabel ? 'Size' : 'Reach'}: ${tier.label}${c.reach_note ? ` (${c.reach_note})` : ''}`); }
  else reasons.push(isLabel ? 'Label size not set — choose its tier to rate it fully' : 'Reach not set — choose the outlet\'s tier to rate it fully');
  // Genre fit.
  if (c.fit_override != null) { parts.fit = Math.max(0, Math.min(100, +c.fit_override)); reasons.push(`Genre fit set by you: ${parts.fit}`); }
  else {
    const text = [c.beat, ...(c.tags || []), c.outlet, isLabel ? (c.roster || []).join(' ') : ''].filter(Boolean).join(' ').toLowerCase();
    const hits = Object.entries(fp).filter(([k]) => k.length > 2 && new RegExp(`(^|[^a-z])${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`).test(text));
    // Keep the most specific matches ("post-punk" rather than also "punk").
    const best = hits.filter(([k]) => !hits.some(([o]) => o !== k && o.includes(k)));
    if (best.length) {
      const avg = best.reduce((a, [, v]) => a + v, 0) / best.length, top = Math.max(...best.map(([, v]) => v));
      parts.fit = Math.round(Math.max(0, Math.min(100, 50 + 50 * (0.6 * top + 0.4 * avg))));
      reasons.push(`Covers: ${best.slice(0, 4).map(([k]) => k).join(', ')} → fit ${parts.fit}`);
    } else if (text.trim()) { reasons.push(`What they ${isLabel ? 'release' : 'cover'} doesn't name genres the app knows — fit unknown`); }
    else reasons.push(`What they ${isLabel ? 'release' : 'cover'} is unknown — add it to rate genre fit`);
  }
  // History with Viruette: recorded facts only.
  const featured = (c.coverage || []).length > 0
    || cov.some(k => (k.key && k.key === normOutlet(c.outlet)) || (k.host && (hostOf(c.url) === k.host || (c.email || '').toLowerCase().endsWith('@' + k.host))));
  const covNote = cov.find(k => k.key && k.key === normOutlet(c.outlet));
  if (featured) { parts.history = 100; reasons.push(`Has featured Viruette${(c.coverage || [])[0]?.title ? `: ${c.coverage[0].title}` : covNote ? ` (${covNote.outlet}${covNote.date ? `, ${covNote.date.slice(0, 7)}` : ''})` : ''}`); }
  else if (c.received > 0) { parts.history = 80; reasons.push(`Has replied to you before (${c.received} message${c.received === 1 ? '' : 's'})`); }
  else if (c.sent >= 3) { parts.history = 25; reasons.push(`Pitched ${c.sent} times with no reply on record`); }
  else if (c.sent > 0) { parts.history = 42; reasons.push(`Pitched ${c.sent === 1 ? 'once' : 'twice'}, no reply on record`); }
  else { parts.history = 50; reasons.push('No history with Viruette yet'); }
  // A past feature or reply makes coverage more realistic, whatever the outlet's size.
  if (parts.stature != null && parts.history >= 80) parts.stature = Math.min(100, parts.stature + 25);
  const keys = Object.keys(parts);
  const wsum = keys.reduce((a, k) => a + RATING_W[k], 0);
  const score = Math.round(keys.reduce((a, k) => a + parts[k] * RATING_W[k], 0) / wsum);
  const provisional = parts.reach == null || parts.fit == null;
  let stars = starsOf(score);
  if (provisional) stars = Math.min(stars, 3);
  // Whether they can be reached at all. A known relationship (they've replied or featured you) outweighs a closed inbox.
  const blocked = [];
  if (c.accepts_submissions === 'no') blocked.push(`Not accepting submissions${c.verified_at ? ` (checked ${String(c.verified_at).slice(0, 10)})` : ''}`);
  if (c.accepts_submissions === 'pr_only') blocked.push('Only takes music through publicists or PR firms');
  if (c.email_status === 'bounced' && c.submission_method !== 'form') blocked.push('Their email address bounced — find a current one');
  if (blocked.length && parts.history < 80) { stars = Math.min(stars, 2); reasons.push(...blocked.map(b => `${b} → capped at 2★`)); }
  else if (blocked.length) reasons.push(...blocked);
  else if (c.accepts_submissions === 'yes') reasons.push(`Accepts submissions${c.submission_method && SUBMISSION_METHODS[c.submission_method] ? ` by ${SUBMISSION_METHODS[c.submission_method].toLowerCase()}` : ''}`);
  else if (c.accepts_submissions === 'unclear') reasons.push('Submission policy unclear');
  const out = { score, stars, computed_stars: stars, parts, reasons, provisional, featured, blocked: blocked.length > 0 };
  if (c.stars_override) { out.stars = Math.max(1, Math.min(5, +c.stars_override)); out.override = true; reasons.unshift(`Your rating: ${out.stars}★ (computed ${stars}★)`); }
  if (provisional) reasons.push('Provisional: capped at 3★ until reach and genre fit are known');
  return out;
}

export function ratedContacts(where = '1=1', ...params) {
  const ctx = { fp: getSetting('fingerprint', {}) || {}, coverage: knownCoverage() };
  return all(`SELECT * FROM press_contacts WHERE ${where}`, ...params).map(c => ({ ...c, rating: rateContact(c, ctx) }))
    .sort((a, b) => (b.active - a.active) || (b.rating.stars - a.rating.stars) || (b.rating.score - a.rating.score) || String(a.outlet || a.name || '').localeCompare(String(b.outlet || b.name || '')));
}

// Placeholders: [Name] [Outlet] [Title] [Kind] [ReleaseDate] [Hook] [Quote] [Listen] [Stream] [Link] [Video]
// [Assets] [EPK] [Label] [Producer] [Shows] [FirstShow] [Tickets] [Coverage] [Band] [SignOff].
// [Key|fallback] uses the fallback when the fact is missing. A line starting with "?" is left out entirely
// when any placeholder in it is missing, so optional details never leave gaps.
export const DEFAULT_PRESS_TEMPLATES = {
  press_new: {
    label: 'New release — someone new',
    when: "A writer or outlet that hasn't corresponded with the band before",
    subject: 'New [Kind] from Viruette: "[Title]"',
    body: "Hi [Name|there],\n\nI'm with Viruette, a British-American indie/art-rock band based in Boston. We've got a new [Kind], \"[Title]\", out [ReleaseDate], and thought it might be one for [Outlet|you].\n\n?[Hook]\n\n?\"[Quote]\"\n\n?Listen: [Listen]\n?Video: [Video]\n?Press photos and assets: [Assets]\n?EPK: [EPK]\n\nHappy to send anything else that's useful.\n\n[SignOff|Thanks!]",
  },
  press_known: {
    label: "New release — someone you've spoken with",
    when: 'A press contact who has written back to the band before',
    subject: 'Viruette — new [Kind] "[Title]"',
    body: "Hey [Name|there]!\n\nHope you're well. We've got a new [Kind] coming out [ReleaseDate] — \"[Title]\" — and wanted to send it your way first.\n\n?[Hook]\n\n?Thanks again for featuring [Coverage] — really appreciated it.\n\n?Listen: [Listen]\n?Video: [Video]\n?Assets: [Assets]\n\nWould love to know what you think!\n\n[SignOff|Thanks!]",
  },
  press_premiere: {
    label: 'Premiere offer',
    when: 'Offering one outlet the first play of a single or video, before release',
    subject: 'Premiere offer: Viruette — "[Title]"',
    body: "Hi [Name|there],\n\nI'm with Viruette, a British-American indie/art-rock band from Boston. We have a new [Kind], \"[Title]\", due out [ReleaseDate], and we'd love to offer [Outlet|you] the premiere if it's of interest.\n\n?[Hook]\n\n?Private link: [Stream]\n?Assets: [Assets]\n\nHappy to work around your schedule — let us know!\n\n[SignOff|Thanks!]",
  },
  press_show: {
    label: 'Show announcement — listings and previews',
    when: 'A gig or tour you want in listings, previews or "shows this week" round-ups',
    subject: 'Viruette live — [FirstShow]',
    body: "Hi [Name|there],\n\nViruette, a British-American indie/art-rock band based in Boston, have a show coming up that might suit [Outlet|your] listings:\n\n[Shows]\n\n?[Hook]\n?Tickets: [Tickets]\n?Listen: [Listen]\n\n[SignOff|Thanks!]",
  },
  press_follow_up: {
    label: 'Follow-up',
    when: 'A gentle nudge after a pitch for the same release',
    subject: 'Re: Viruette — "[Title]"',
    body: "Hi [Name|there],\n\nJust following up on \"[Title]\" — no pressure at all, just wanted to make sure it reached you. It's out [ReleaseDate].\n\n?Listen: [Listen]\n\n[SignOff|Thanks!]",
  },
};

// Labels. [Credits] is the band's own verified track record (from the profile bio); never embellished.
export const DEFAULT_LABEL_TEMPLATES = {
  label_demo: {
    kind: 'label', label: 'Label submission',
    when: 'Introducing the band to a label that takes submissions',
    subject: 'Submission: Viruette — [Title|British-American indie/art-rock from Boston]',
    body: "Hi [Name|there],\n\nWe're Viruette, a British-American indie/art-rock band based in Boston. We've been self-releasing since 2022 and would love [Outlet|you] to hear what we're working on.\n\n?[Credits]\n\n?[Hook]\n\n?Private stream: [Stream]\n?Listen: [Link]\n?EPK: [EPK]\n\nIf it's a fit, we'd be glad to talk about a release. Thanks for listening!\n\n[SignOff|Thanks!]",
  },
  label_follow_up: {
    kind: 'label', label: 'Label follow-up',
    when: 'A single gentle follow-up after a submission, if their guidelines allow it',
    subject: 'Re: Submission: Viruette — [Title|new music]',
    body: "Hi [Name|there],\n\nJust following up on the music we sent over — no pressure at all, we know you get a lot of submissions. Here's the link again in case it's handy:\n\n?[Stream]\n?[Link]\n\n[SignOff|Thanks!]",
  },
};
export const isLabelTemplate = k => /^label_/.test(k);

export function pressTemplates() {
  const saved = getSetting('press_templates', {}) || {};
  const out = {};
  for (const [k, t] of Object.entries({ ...DEFAULT_PRESS_TEMPLATES, ...DEFAULT_LABEL_TEMPLATES })) out[k] = { kind: 'press', ...t, ...(saved[k] || {}), key: k, customised: !!saved[k] };
  for (const [k, t] of Object.entries(saved)) if (!out[k] && t?.body) out[k] = { label: t.label || k.replace(/_/g, ' '), when: t.when || '', ...t, kind: isLabelTemplate(k) ? 'label' : 'press', key: k, customised: true, custom: true };
  return out;
}

/** Fill placeholders; drop "?" lines with missing facts; return the text and the facts still missing. */
export function fillPress(text, vars) {
  const missing = new Set();
  const sub = s => s.replace(/\[([A-Za-z]+)(?:\|([^\]]*))?\]/g, (m, k, fb) => {
    const v = vars[k];
    if (v != null && String(v).trim() !== '') return String(v);
    if (fb !== undefined) return fb;
    missing.add(`[${k}]`); return `[${k}]`;
  });
  const lines = [];
  for (const line of String(text).split('\n')) {
    if (line.startsWith('?')) {
      const keys = [...line.matchAll(/\[([A-Za-z]+)(\|[^\]]*)?\]/g)].filter(m => !m[2]).map(m => m[1]);
      if (keys.some(k => vars[k] == null || String(vars[k]).trim() === '')) continue;
      lines.push(sub(line.slice(1)));
    } else lines.push(sub(line));
  }
  // Collapse blank lines left behind by dropped optional lines.
  const out = lines.join('\n').replace(/\n{3,}/g, '\n\n').replace(/^\n+|\n+$/g, '');
  return { text: out, missing: [...missing] };
}

// ---------------------------------------------------------------------------------------------
// Facts from a pasted press release. Everything extracted is shown for checking and can be edited;
// nothing missing is guessed.
const MONTHS = 'Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?';
const DATE_RE = new RegExp(`\\b(?:(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day,?\\s+)?(?:${MONTHS})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?\\b|\\b\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?\\b`, 'g');
const URL_RE = /https?:\/\/[^\s<>()"'\]]+[^\s<>()"'\].,;:!?]/g;

function classifyLink(u) {
  if (/soundcloud\.com\/[^/]+\/[^/]+\/s-|\/s-[A-Za-z0-9]+/i.test(u) || /private|disco\.ac|\/\/(?:www\.)?box\.com|privatelink/i.test(u)) return 'stream';
  if (/youtube\.com|youtu\.be|vimeo\.com/i.test(u)) return 'video';
  if (/dropbox\.com|drive\.google\.com|wetransfer|we\.tl|photos?|press-?kit|assets/i.test(u)) return 'assets';
  if (/spotify\.com|music\.apple\.com|bandcamp\.com|soundcloud\.com|tidal\.com|deezer|lnk\.to|linktr\.ee|ffm\.to|smarturl|found\.ee|distrokid/i.test(u)) return 'link';
  if (/ticket|dice\.fm|eventbrite|axs\.com|seetickets|tixr/i.test(u)) return 'tickets';
  return 'other';
}

export function extractFacts(raw) {
  const text = String(raw || '').replace(/\r/g, '').trim();
  const facts = {};
  if (!text) return facts;
  const paras = text.split(/\n\s*\n/).map(p => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
  const boiler = /^(for immediate release|press release|embargo|contact|media contact|###|-{3,})/i;
  const head = text.slice(0, 600);
  const quoted = head.match(/[“"]([^”"\n]{2,80})[”"]/) || head.match(/[‘']([^’'\n]{2,60})[’']/);
  const firstLine = text.split('\n').map(s => s.trim()).find(s => s && !boiler.test(s)) || '';
  facts.title = (quoted ? quoted[1] : firstLine).replace(/^viruette\s*[-–—:]\s*/i, '').slice(0, 120).trim();
  const kind = text.match(/\b(debut (?:single|EP|album)|single|EP|album|LP|music video|video|tour|headline show|show)\b/i);
  if (kind) {
    const k = kind[1].toLowerCase().replace('debut ', '');
    facts.kind = k === 'lp' ? 'album' : k === 'ep' ? 'EP' : k === 'music video' ? 'video' : k === 'headline show' ? 'show' : k;
  }
  // Release date: prefer a date close to "out / release / available / premieres / drops".
  const dates = [...text.matchAll(DATE_RE)];
  const near = dates.find(m => /\b(out|release[sd]?|available|premiere[sd]?|drops?|arrives?|due)\b/i.test(text.slice(Math.max(0, m.index - 70), m.index + m[0].length + 20)));
  if (near || dates[0]) facts.release_date = (near || dates[0])[0].replace(/,$/, '');
  const label = text.match(/\b(?:via|on|through)\s+((?:[A-Z][\w&'.-]*\s+){0,3}(?:Records|Recordings|Music|Label|Tapes|Sounds))\b/) || text.match(/\b((?:[A-Z][\w&'.-]*\s+){1,3}(?:Records|Recordings))\b/);
  if (label) facts.label = label[1].trim();
  const prod = text.match(/\b[Pp]roduced (?:by|with)\s+([A-Z][\w.'-]+(?:\s+(?:[A-Z][\w.'-]+|de|van|von|da)(?=[\s,.;)]|$))*)/);
  if (prod) facts.producer = prod[1].trim();
  const mixed = text.match(/\b[Mm]ixed by\s+([A-Z][\w.'-]+(?:\s+[A-Z][\w.'-]+)*)/); if (mixed) facts.mixed_by = mixed[1];
  const studio = text.match(/\b[Rr]ecorded (?:at|in)\s+([A-Z][\w.'&-]+(?:\s+[A-Z][\w.'&-]+)*)/); if (studio) facts.recorded_at = studio[1];
  // A quote from the band: quoted text of some length next to says/explains/adds…
  const qre = /[“"]([^”"]{40,600})[”"]/g; let q;
  while ((q = qre.exec(text))) {
    const ctx = text.slice(Math.max(0, q.index - 80), q.index + q[0].length + 80);
    if (/\b(says?|said|explains?|adds?|notes?|shares?|reflects?|describes?)\b/i.test(ctx)) { facts.quote = q[1].trim(); break; }
  }
  // Hook: the first real paragraph's first one or two sentences.
  const body = paras.find(p => p.length >= 60 && !boiler.test(p) && !p.startsWith(facts.quote ? `“${facts.quote.slice(0, 20)}` : '\u0000')) || '';
  if (body) {
    const sents = body.match(/[^.!?]+[.!?]+(\s|$)/g) || [body];
    let h = sents[0].trim(); if (h.length < 120 && sents[1]) h += ' ' + sents[1].trim();
    facts.hook = h.slice(0, 400);
  }
  const links = [...new Set(text.match(URL_RE) || [])];
  for (const u of links) {
    const c = classifyLink(u);
    const key = { stream: 'stream', video: 'video', assets: 'assets', link: 'link', tickets: 'tickets' }[c];
    if (key && !facts[key]) facts[key] = u;
  }
  facts.links = links;
  // Show lines: a date plus a venue or city on the same line.
  const showLines = text.split('\n').map(s => s.trim()).filter(s => s.length < 160 && (s.match(DATE_RE) || []).length && /(@|\bat\b|–|—|-|,|\|)/.test(s) && /[A-Z][a-z]/.test(s.replace(DATE_RE, '')));
  if (showLines.length && /show|tour|live|tickets|perform|play/i.test(text)) facts.shows = showLines.slice(0, 12).join('\n');
  return facts;
}

// ---------------------------------------------------------------------------------------------
export function saveRelease({ id, text, facts, title, kind }) {
  const f = facts || extractFacts(text);
  const row = { title: title || f.title || 'Untitled release', kind: kind || f.kind || null, body: text ?? undefined, facts: f, updated_at: now() };
  if (id) { if (!get('SELECT id FROM press_releases WHERE id = ?', id)) throw Object.assign(new Error('Release not found'), { status: 404 }); update('press_releases', id, row); return id; }
  return insert('press_releases', { ...row, body: text || '', created_at: now() });
}

/** The band's track record in one or two sentences: the profile's own pitch line, else the bio sentences that state it. */
function credits(p) {
  if (p.pitch_credits) return String(p.pitch_credits).trim() || undefined;
  const s = String(p.bio || '').match(/[^.]*(?:nominee|opened for|supported)[^.]*\./gi);
  return s ? s.map(x => x.trim()).join(' ') : undefined;
}

function varsFor(rel, c) {
  const f = rel.facts || {};
  const p = getSetting('profile', {}) || {};
  const style = getSetting('house_style', {}) || {};
  const shows = f.shows ? String(f.shows).trim() : '';
  const cov = (c?.coverage || []).filter(x => x?.title).at(-1);
  const name = c?.name && !/@|^(info|hello|music|editor|submissions?|news|press)\b/i.test(c.name) ? c.name.trim().split(/\s+/)[0] : undefined;
  return {
    Name: name, Outlet: c?.outlet || undefined, Title: f.title || rel.title, Kind: f.kind || rel.kind || undefined,
    ReleaseDate: f.release_date || undefined, Hook: f.hook || undefined, Quote: f.quote || undefined,
    Stream: f.stream || undefined, Link: f.link || p.outreach_link || undefined, Listen: f.stream || f.link || p.outreach_link || undefined,
    Video: f.video || undefined, Assets: f.assets || undefined, EPK: p.epk_url || undefined, Label: f.label || undefined,
    Producer: f.producer || undefined, Shows: shows || undefined, FirstShow: shows ? shows.split('\n')[0] : undefined,
    Tickets: f.tickets || undefined, Coverage: cov ? cov.title : undefined, Band: 'Viruette', SignOff: style.sign_off || undefined,
    Credits: credits(p),
  };
}

export function chooseTemplateFor(rel, c) {
  const k = (rel.facts?.kind || rel.kind || '').toLowerCase();
  const pitched = c && get('SELECT id FROM press_outreach WHERE release_id = ? AND contact_id = ?', rel.id, c.id);
  if (c?.kind === 'label') return pitched ? { key: 'label_follow_up', why: 'Already submitted this to them.' } : { key: 'label_demo', why: 'A label submission.' };
  if (pitched) return { key: 'press_follow_up', why: 'Already pitched this release to them.' };
  if (['show', 'tour'].includes(k)) return { key: 'press_show', why: 'A show or tour announcement.' };
  if (c?.received > 0) return { key: 'press_known', why: `${c.name || c.email} has written back to the band before.` };
  return { key: 'press_new', why: c?.sent > 0 ? 'You have emailed them before but they have not replied, so the message introduces the band again.' : 'No previous correspondence on record.' };
}

export function pressDraft(releaseId, contactId, templateKey) {
  const rel = get('SELECT * FROM press_releases WHERE id = ?', releaseId);
  if (!rel) throw Object.assign(new Error('Release not found'), { status: 404 });
  const c = contactId ? get('SELECT * FROM press_contacts WHERE id = ?', contactId) : null;
  const T = pressTemplates();
  const auto = chooseTemplateFor(rel, c);
  const kindOf = t => t.kind || 'press';
  const key = T[templateKey] && (!c || kindOf(T[templateKey]) === (c.kind || 'press')) ? templateKey : auto.key;
  const vars = varsFor(rel, c);
  const s = fillPress(T[key].subject, vars), b = fillPress(T[key].body, vars);
  const missing = [...new Set([...s.missing, ...b.missing])];
  const notes = [];
  if (missing.includes('[ReleaseDate]')) notes.push('No release date found — add it to the release facts.');
  if (missing.includes('[Title]')) notes.push('No title found — add it to the release facts.');
  if (missing.includes('[Shows]')) notes.push('No show dates found — add them to the release facts.');
  if (key === 'press_known' && !(c?.received > 0)) notes.push("This template assumes you've spoken before — only use it if that's true.");
  const warnings = [];
  if (c?.accepts_submissions === 'no') warnings.push(`${c.outlet || 'They'} say${c.outlet ? 's' : ''} they're not accepting submissions${c.verified_at ? ` (checked ${String(c.verified_at).slice(0, 10)})` : ''}.`);
  if (c?.email_status === 'bounced') warnings.push('A previous email to this address bounced — check for a current address before sending.');
  if (c && ['form', 'submithub', 'groover'].includes(c.submission_method)) notes.push(`${c.outlet || 'They'} take${c.outlet ? 's' : ''} submissions through ${SUBMISSION_METHODS[c.submission_method].toLowerCase()}${c.submission_url ? `: ${c.submission_url}` : ''} — paste this text there rather than emailing.`);
  if (c?.submission_notes) notes.push(`Their guidelines: ${c.submission_notes}`);
  if (c) {
    const prev = all('SELECT p.*, r.title FROM press_outreach p LEFT JOIN press_releases r ON r.id = p.release_id WHERE p.contact_id = ? ORDER BY p.sent_at DESC LIMIT 5', c.id);
    const same = prev.find(p => p.release_id === rel.id);
    if (same) warnings.push(`Already pitched "${rel.title}" to them on ${String(same.sent_at).slice(0, 10)}.`);
    const recent = prev.find(p => p.release_id !== rel.id && p.sent_at >= addDays(todayBoston(), -14));
    if (recent) warnings.push(`You pitched them "${recent.title || 'another release'}" on ${String(recent.sent_at).slice(0, 10)}.`);
  }
  const msg = { to: c?.email || '', subject: s.text, body: b.text };
  return { ...msg, to_name: c?.name || '', outlet: c?.outlet || '', contact_id: c?.id || null, template: key, template_auto: auto.key, template_why: auto.why,
    missing, notes, warnings, ...gmailLinks(msg), submission_url: c?.submission_url || null,
    options: Object.values(T).filter(t => !c || kindOf(t) === (c.kind || 'press')).map(t => ({ key: t.key, label: t.label })) };
}

export function logPressSent({ release_id, contact_id, to_email, to_name, outlet, subject, body, template, sent_at }) {
  const c = contact_id ? get('SELECT * FROM press_contacts WHERE id = ?', contact_id) : null;
  const at = sent_at || now();
  const follow = Number(getSetting('press_follow_up_days', 10)) || 10;
  const id = insert('press_outreach', { release_id: release_id || null, contact_id: c?.id || null, to_email: to_email || c?.email || null, to_name: to_name || c?.name || null,
    outlet: outlet || c?.outlet || null, subject, body, template, status: 'sent', sent_at: at, follow_up_at: addDays(at.slice(0, 10), follow), created_at: now() });
  if (c) update('press_contacts', c.id, { sent: (c.sent || 0) + 1, last_contact_at: at, last_subject: subject || c.last_subject, updated_at: now() });
  return id;
}

export function updatePressOutreach(id, b) {
  const o = get('SELECT * FROM press_outreach WHERE id = ?', id); if (!o) throw Object.assign(new Error('Not found'), { status: 404 });
  const patch = {};
  if (b.status && PRESS_STATUS[b.status]) {
    patch.status = b.status;
    if (['replied', 'covered', 'passed', 'no_reply'].includes(b.status)) patch.follow_up_at = null;
    if (b.status === 'follow_up_sent') patch.follow_up_at = addDays(todayBoston(), Number(getSetting('press_follow_up_days', 10)) || 10);
    if (['replied', 'covered'].includes(b.status) && o.contact_id && !['replied', 'covered'].includes(o.status)) {
      const c = get('SELECT * FROM press_contacts WHERE id = ?', o.contact_id);
      if (c) update('press_contacts', c.id, { received: (c.received || 0) + 1, updated_at: now() });
    }
  }
  if (b.coverage_url !== undefined) patch.coverage_url = b.coverage_url || null;
  if (b.notes !== undefined) patch.notes = b.notes || null;
  if (b.follow_up_at !== undefined) patch.follow_up_at = b.follow_up_at || null;
  update('press_outreach', id, patch);
  if (patch.status === 'covered' && o.contact_id) {
    const c = get('SELECT * FROM press_contacts WHERE id = ?', o.contact_id);
    const rel = o.release_id ? get('SELECT title FROM press_releases WHERE id = ?', o.release_id) : null;
    if (c && rel) update('press_contacts', c.id, { coverage: [...(c.coverage || []), { title: `"${rel.title}"`, url: b.coverage_url || o.coverage_url || null, date: todayBoston() }] });
  }
}

export function pressFollowUpsDue(today = todayBoston()) {
  return all(`SELECT p.*, r.title release_title FROM press_outreach p LEFT JOIN press_releases r ON r.id = p.release_id
    WHERE p.follow_up_at IS NOT NULL AND p.follow_up_at <= ? AND p.status IN ('sent','follow_up_sent') ORDER BY p.follow_up_at`, today);
}

const clean = (v, n = 300) => v == null ? null : String(v).trim().slice(0, n) || null;
export function savePressContact(b, id = null) {
  const email = clean(b.email, 200)?.toLowerCase() || null;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Object.assign(new Error('That email address looks wrong'), { status: 400 });
  const prev = id ? get('SELECT * FROM press_contacts WHERE id = ?', id) : null;
  const has = k => !id || b[k] !== undefined;   // an edit only changes the fields it sends
  const pick = (k, v) => has(k) ? v : prev?.[k];
  if (!pick('email', email) && !pick('name', clean(b.name)) && !pick('outlet', clean(b.outlet))) throw Object.assign(new Error('Add at least a name, outlet or email'), { status: 400 });
  if (email && has('email')) { const dup = get('SELECT id FROM press_contacts WHERE lower(email) = ? AND id != ?', email, id || 0); if (dup) throw Object.assign(new Error('A press contact with that email already exists'), { status: 409 }); }
  const kind = CONTACT_KINDS[b.kind] ? b.kind : (prev?.kind || 'press');
  const row = { kind, name: clean(b.name), email, outlet: clean(b.outlet), role: PRESS_ROLES.includes(b.role) ? b.role : (b.role ? 'other' : null), beat: clean(b.beat, 500),
    location: clean(b.location), url: clean(b.url, 500), notes: clean(b.notes, 4000), tags: Array.isArray(b.tags) ? b.tags.map(t => String(t).slice(0, 40)).slice(0, 12) : undefined,
    active: b.active === undefined ? undefined : (b.active ? 1 : 0), updated_at: now() };
  if (b.reach !== undefined) row.reach = tiersFor(kind)[b.reach] ? b.reach : null;
  if (b.accepts_submissions !== undefined) row.accepts_submissions = SUBMISSIONS[b.accepts_submissions] ? b.accepts_submissions : null;
  if (b.submission_method !== undefined) row.submission_method = SUBMISSION_METHODS[b.submission_method] ? b.submission_method : null;
  if (b.email_status !== undefined) row.email_status = EMAIL_STATUS[b.email_status] ? b.email_status : null;
  for (const [k, n] of [['submission_url', 500], ['submission_notes', 1000], ['source_url', 500], ['country', 40], ['outlet_type', 60], ['verified_at', 20]]) if (b[k] !== undefined) row[k] = clean(b[k], n);
  if (b.roster !== undefined) row.roster = (Array.isArray(b.roster) ? b.roster : String(b.roster || '').split(',')).map(x => String(x).trim().slice(0, 80)).filter(Boolean).slice(0, 20);
  if (id) { for (const k of Object.keys(row)) if (row[k] === undefined || (!has(k) && !['updated_at', 'kind'].includes(k))) delete row[k]; row.user_edited = 1; }
  if (b.reach_note !== undefined) row.reach_note = clean(b.reach_note, 200);
  const num = (v, lo, hi) => v === '' || v == null ? null : Math.max(lo, Math.min(hi, Math.round(+v))) || null;
  if (b.fit_override !== undefined) row.fit_override = num(b.fit_override, 0, 100);
  if (b.stars_override !== undefined) row.stars_override = num(b.stars_override, 1, 5);
  if (id) { update('press_contacts', id, row); return id; }
  return insert('press_contacts', { ...row, source: 'manual', created_at: now() });
}

export function pressOverview() {
  const contacts = ratedContacts();
  const lists = { press: contacts.filter(c => (c.kind || 'press') === 'press'), label: contacts.filter(c => c.kind === 'label') };
  const outlets = [...contacts.reduce((m, c) => { const k = c.outlet || '(no outlet)'; m.set(k, (m.get(k) || 0) + 1); return m; }, new Map())].map(([outlet, n]) => ({ outlet, n }));
  return {
    contacts, lists, outlets, releases: all('SELECT id, title, kind, created_at, updated_at, facts FROM press_releases ORDER BY id DESC'),
    outreach: all('SELECT p.*, r.title release_title FROM press_outreach p LEFT JOIN press_releases r ON r.id = p.release_id ORDER BY p.sent_at DESC LIMIT 300'),
    follow_ups_due: pressFollowUpsDue(), templates: Object.values(pressTemplates()), style: getSetting('house_style', {}) || {},
    status: PRESS_STATUS, roles: PRESS_ROLES, kinds: RELEASE_KINDS, reach: Object.fromEntries(Object.entries(REACH).map(([k, v]) => [k, v.label])),
    label_tiers: Object.fromEntries(Object.entries(LABEL_TIERS).map(([k, v]) => [k, v.label])), submissions: SUBMISSIONS, submission_methods: SUBMISSION_METHODS,
    email_status: EMAIL_STATUS, contact_kinds: CONTACT_KINDS, directory: directoryInfo(),
  };
}

// ---------------------------------------------------------------------------------------------
// Public directory of music outlets and labels (server/seed/media_directory.json), researched from each
// outlet's own website: organisation-level submission routes and only addresses printed on official pages.
// Loading is idempotent: rows you've edited are never overwritten, rows you've deleted never come back,
// and your own history with a contact (counts, coverage, notes) is untouched.
const DIRECTORY_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'seed', 'media_directory.json');

const ROLE_MAP = [[/a\s*&\s*r|a and r|\bA&R\b/i, 'a_and_r'], [/label manager/i, 'label_manager'], [/founder|owner|co-?runs?|runs the label/i, 'founder'],
  [/music editor/i, 'music_editor'], [/editor|editorial/i, 'editor'], [/dj|host|presenter/i, 'dj'], [/producer/i, 'producer'],
  [/curator|playlist/i, 'curator'], [/publicist|\bpr\b|press officer/i, 'publicist'], [/writer|contributor|journalist|critic/i, 'writer']];
const mapRole = r => r ? (ROLE_MAP.find(([re]) => re.test(r))?.[1] || 'other') : null;
const dirKey = (kind, outlet, who) => `${kind}|${normOutlet(outlet)}|${String(who || 'route').toLowerCase()}`;
const okEmail = e => e && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? String(e).trim().toLowerCase() : null;

/** Loads the directory file when it's new or changed (by its checked_at date and size), e.g. after an update. */
export function refreshDirectory({ force = false } = {}) {
  if (!fs.existsSync(DIRECTORY_FILE)) return null;
  const data = JSON.parse(fs.readFileSync(DIRECTORY_FILE, 'utf8'));
  const m = getSetting('media_directory_meta', null);
  if (!force && m && m.checked_at === String(data.checked_at || '').slice(0, 10) && m.entries === (data.entries || []).length) return null;
  return loadDirectory(data);
}

export function directoryInfo() { return getSetting('media_directory_meta', null); }

export function loadDirectory(data = null) {
  if (!data) { if (!fs.existsSync(DIRECTORY_FILE)) return null; data = JSON.parse(fs.readFileSync(DIRECTORY_FILE, 'utf8')); }
  const dismissed = new Set(getSetting('directory_dismissed', []) || []);
  const sum = { added: 0, refreshed: 0, merged: 0, kept: 0, skipped: 0 };
  const checked = String(data.checked_at || '').slice(0, 10) || null;
  for (const e of data.entries || []) {
    const kind = e.kind === 'label' ? 'label' : 'press';
    if (!e.outlet) { sum.skipped++; continue; }
    const routeEmail = okEmail(e.submission_email);
    const unnamed = (e.contacts || []).filter(p => p.name && !okEmail(p.email)).map(p => `${p.name}${p.role ? ` (${p.role})` : ''}`);
    const base = {
      kind, outlet: clean(e.outlet), outlet_type: clean(e.type, 60), beat: clean(e.covers, 500), location: clean(e.location), country: clean(e.country, 40),
      url: clean(e.website, 500), roster: (e.roster_examples || []).map(x => String(x).slice(0, 80)).slice(0, 12),
      reach: tiersFor(kind)[e.reach] ? e.reach : null, reach_note: clean(e.reach_basis, 200),
      accepts_submissions: SUBMISSIONS[e.accepts_submissions] ? e.accepts_submissions : 'unclear',
      submission_method: SUBMISSION_METHODS[e.submission_method] ? e.submission_method : null, submission_url: clean(e.submission_url, 500),
      submission_notes: clean(e.submission_notes, 1000), source_url: clean((e.source_urls || [])[0], 500), verified_at: checked,
    };
    const status = e.confidence === 'unverified' ? 'unverified' : 'listed';
    const rows = [{ ...base, name: null, role: null, email: routeEmail, email_status: routeEmail ? status : null,
      notes: [e.notes, unnamed.length ? `Named on their site (no public email — use the route above): ${unnamed.join(', ')}` : null, e.active === 'no' ? 'Appears inactive.' : null,
        e.last_activity_seen ? `Most recent activity seen: ${e.last_activity_seen}` : null].filter(Boolean).join('\n') || null,
      directory_key: dirKey(kind, e.outlet, routeEmail || 'route') }];
    for (const p of e.contacts || []) {
      const em = okEmail(p.email);
      if (!em || em === routeEmail) continue;
      rows.push({ ...base, name: clean(p.name), role: mapRole(p.role), email: em, email_status: status, source_url: clean(p.source_url, 500) || base.source_url, notes: p.role ? `Role: ${p.role}` : null, directory_key: dirKey(kind, e.outlet, em) });
    }
    for (const r of rows) {
      if (dismissed.has(r.directory_key)) { sum.skipped++; continue; }
      const active = e.active === 'no' ? 0 : 1;
      const mine = get('SELECT * FROM press_contacts WHERE directory_key = ?', r.directory_key);
      if (mine) {
        if (mine.user_edited) { sum.kept++; continue; }
        update('press_contacts', mine.id, { ...r, active, updated_at: now() }); sum.refreshed++; continue;
      }
      const same = r.email && get('SELECT * FROM press_contacts WHERE lower(email) = ?', r.email);
      if (same) {
        // Someone you already have (e.g. from your email history): add the public facts they're missing.
        const patch = { directory_key: same.directory_key || r.directory_key };
        for (const k of ['outlet', 'outlet_type', 'beat', 'location', 'country', 'url', 'reach', 'reach_note', 'accepts_submissions', 'submission_method', 'submission_url', 'submission_notes', 'source_url', 'verified_at', 'role'])
          if (same[k] == null && r[k] != null) patch[k] = r[k];
        if (!(same.roster || []).length && r.roster.length) patch.roster = r.roster;
        if (same.email_status !== 'bounced' && same.email_status !== 'verified') patch.email_status = same.received > 0 ? 'verified' : r.email_status;
        if (same.kind !== kind && !same.user_edited) patch.kind = kind;
        update('press_contacts', same.id, { ...patch, updated_at: now() }); sum.merged++; continue;
      }
      insert('press_contacts', { ...r, active, source: 'directory', sent: 0, received: 0, coverage: [], tags: [], created_at: now(), updated_at: now() });
      sum.added++;
    }
  }
  setSetting('media_directory_meta', { checked_at: checked, loaded_at: now(), entries: (data.entries || []).length, ...sum });
  return sum;
}

/** Deleting a directory row remembers it, so a later directory refresh doesn't bring it back. */
export function deletePressContact(id) {
  const c = get('SELECT directory_key FROM press_contacts WHERE id = ?', id);
  if (c?.directory_key) setSetting('directory_dismissed', [...new Set([...(getSetting('directory_dismissed', []) || []), c.directory_key])]);
  run('DELETE FROM press_contacts WHERE id = ?', id);
}
