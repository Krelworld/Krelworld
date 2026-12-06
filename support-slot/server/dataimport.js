// Private data import: a JSON file (for example, built from the band's own Gmail history) that adds
// correspondence, booking contacts, press contacts, message templates and house-style notes.
// It lives only in this server's database — never in the code repository. Every import can be undone.
import crypto from 'node:crypto';
import { all, get, run, insert, update, now, getSetting, setSetting, tx } from './db.js';
import { DEFAULT_TEMPLATES } from './outreach.js';
import { DEFAULT_PRESS_TEMPLATES, DEFAULT_LABEL_TEMPLATES, PRESS_ROLES, tiersFor, normOutlet } from './press.js';

export const IMPORT_FORMAT = 'support-slot-import';
const KINDS = ['venue', 'promoter', 'agent', 'management', 'press', 'label', 'other'];
const CONTACT_ROLES = ['talent_buyer', 'promoter', 'booking_coordinator', 'venue_manager', 'management', 'agent', 'label', 'executive', 'marketing', 'org_route'];
const ROLE_FOR_KIND = { venue: 'booking_coordinator', promoter: 'promoter', agent: 'agent', management: 'management', label: 'label' };
const PERSONAL = /^(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|msn|aol|icloud|me|mac|protonmail|proton|gmx|comcast|verizon|att|sbcglobal|fastmail|hey)\.(com|net|me|co\.uk|de)$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const str = (v, n = 300) => v == null ? null : String(v).trim().slice(0, n) || null;
const int = v => Math.max(0, Math.min(100000, Number.parseInt(v, 10) || 0));
const iso = v => { const s = str(v, 40); return s && !Number.isNaN(Date.parse(s)) ? new Date(s).toISOString() : null; };
const domainOf = u => { try { return new URL(/^https?:/.test(u) ? u : `https://${u}`).hostname.replace(/^www\./, '').toLowerCase(); } catch { return null; } };

function domainMaps() {
  const venues = new Map(), promoters = new Map();
  for (const v of all('SELECT slug, website FROM venues WHERE website IS NOT NULL')) { const d = domainOf(v.website); if (d) venues.set(d, v.slug); }
  for (const p of all('SELECT slug, website FROM promoters WHERE website IS NOT NULL')) { const d = domainOf(p.website); if (d) promoters.set(d, p.slug); }
  return { venues, promoters };
}
const matchDomain = (map, dom) => { if (!dom) return null; for (const [d, s] of map) if (dom === d || dom.endsWith(`.${d}`) || d.endsWith(`.${dom}`)) return s; return null; };

/** Validate and apply (or, with dry, only count) an import. Returns a summary. */
export function importData(data, { dry = false } = {}) {
  if (!data || typeof data !== 'object' || data.format !== IMPORT_FORMAT) throw Object.assign(new Error(`Not a Support Slot import file (expected "format": "${IMPORT_FORMAT}")`), { status: 400 });
  if (Number(data.version) !== 1) throw Object.assign(new Error('Unsupported import version'), { status: 400 });
  const id = crypto.randomBytes(4).toString('hex');
  const src = `import:${id}`;
  const sum = { id, correspondence: 0, contacts_added: 0, contacts_updated: 0, familiar: 0, press_added: 0, press_updated: 0, templates: [], style: false, skipped: [] };
  const record = { id, at: now(), source: str(data.source, 60) || 'file', note: str(data.note, 300), summary: sum, rel_changes: [], press_changes: [],
    prev_templates: getSetting('outreach_templates', {}) || {}, prev_press_templates: getSetting('press_templates', {}) || {}, prev_style: getSetting('house_style', null) };
  const maps = domainMaps();
  const venueOk = s => s && get('SELECT slug FROM venues WHERE slug = ?', s) ? s : null;
  const promOk = s => s && get('SELECT slug FROM promoters WHERE slug = ?', s) ? s : null;

  const addedIds = new Set();
  const upsertPress = (p, fromCorr = false) => {
    const email = str(p.email, 200)?.toLowerCase();
    if (email && !EMAIL.test(email)) { sum.skipped.push(`press: ${email} (bad address)`); return null; }
    if (!email && !str(p.name)) return null;
    const kind = p.kind === 'label' ? 'label' : 'press';
    const row = { kind, name: str(p.name), outlet: str(p.outlet || p.org), role: PRESS_ROLES.includes(p.role) ? p.role : null, beat: str(p.beat, 500), location: str(p.location),
      url: str(p.url, 500), tags: Array.isArray(p.tags) ? p.tags.map(t => String(t).slice(0, 40)).slice(0, 12) : [],
      coverage: Array.isArray(p.coverage) ? p.coverage.filter(c => c && c.title).map(c => ({ title: str(c.title, 200), url: str(c.url, 500), date: str(c.date, 20) })).slice(0, 20) : [],
      first_contact_at: iso(p.first_contact_at || p.first_at), last_contact_at: iso(p.last_contact_at || p.last_at), sent: int(p.sent), received: int(p.received),
      last_subject: str(p.last_subject, 300), notes: str(p.notes, 4000),
      reach: tiersFor(kind)[p.reach] ? p.reach : null, reach_note: str(p.reach_note, 200),
      // A reply proves the address works; a bounce proves it doesn't.
      email_status: p.bounced ? 'bounced' : int(p.received) > 0 ? 'verified' : null };
    const ex = email ? get('SELECT * FROM press_contacts WHERE lower(email) = ?', email) : get('SELECT * FROM press_contacts WHERE email IS NULL AND name = ? AND coalesce(outlet,\'\') = coalesce(?,\'\')', row.name, row.outlet);
    if (ex) {
      // Fill gaps and take the larger counts; never overwrite what you've typed in.
      const patch = {}; for (const k of ['name', 'outlet', 'role', 'beat', 'location', 'url', 'first_contact_at', 'last_subject', 'notes', 'reach', 'reach_note']) if (!ex[k] && row[k]) patch[k] = row[k];
      if (row.email_status === 'bounced' ? ex.email_status !== 'bounced' : row.email_status && !['verified', 'bounced'].includes(ex.email_status)) patch.email_status = row.email_status;
      if (row.last_contact_at && (!ex.last_contact_at || row.last_contact_at > ex.last_contact_at)) patch.last_contact_at = row.last_contact_at;
      if (row.sent > (ex.sent || 0)) patch.sent = row.sent; if (row.received > (ex.received || 0)) patch.received = row.received;
      if (row.coverage.length) patch.coverage = [...(ex.coverage || []), ...row.coverage.filter(c => !(ex.coverage || []).some(x => x.title === c.title))];
      for (const k of ['country', 'outlet_type']) if (!ex[k] && row[k]) patch[k] = row[k];
      if (row.tags.length) patch.tags = [...new Set([...(ex.tags || []), ...row.tags])];
      if (Object.keys(patch).length) { record.press_changes.push({ id: ex.id, prev: Object.fromEntries(Object.keys(patch).map(k => [k, ex[k] ?? null])) }); update('press_contacts', ex.id, { ...patch, updated_at: now() }); if (!fromCorr && !addedIds.has(ex.id)) sum.press_updated++; }
      return ex.id;
    }
    // A person at an outlet the directory already knows inherits the outlet's facts (reach, beat, how it takes music),
    // so their rating isn't left provisional. Facts about the address itself are never copied.
    const key = normOutlet(row.outlet);
    const outlet = key && all('SELECT * FROM press_contacts WHERE kind = ? AND directory_key IS NOT NULL', kind).find(o => normOutlet(o.outlet) === key);
    if (outlet) {
      for (const k of ['reach', 'reach_note', 'beat', 'location', 'url', 'country', 'outlet_type', 'accepts_submissions', 'submission_method', 'submission_url', 'submission_notes']) if (!row[k] && outlet[k]) row[k] = outlet[k];
      row.tags = [...new Set([...(outlet.tags || []), ...row.tags])];
    }
    sum.press_added++;
    const nid = insert('press_contacts', { ...row, email, source: src, active: 1, created_at: now(), updated_at: now() });
    addedIds.add(nid);
    return nid;
  };

  const work = () => {
    for (const c of Array.isArray(data.correspondence) ? data.correspondence : []) {
      const email = str(c?.email, 200)?.toLowerCase();
      if (!email || !EMAIL.test(email)) { sum.skipped.push(`correspondence: ${email || '(no address)'}`); continue; }
      const kind = KINDS.includes(c.kind) ? c.kind : 'other';
      const dom = email.split('@')[1];
      const personal = PERSONAL.test(dom);
      const venue_slug = venueOk(c.venue_slug) || (personal ? null : matchDomain(maps.venues, dom));
      const promoter_slug = promOk(c.promoter_slug) || (personal ? null : matchDomain(maps.promoters, dom));
      const sent = int(c.sent), received = int(c.received);
      let contact_id = null, press_contact_id = null;
      if (kind === 'press' || kind === 'label') press_contact_id = upsertPress({ ...c, kind, outlet: c.outlet || c.org }, true);
      else if (['venue', 'promoter', 'agent', 'management'].includes(kind) && (venue_slug || promoter_slug || (!personal && str(c.org)))) {
        const ex = get('SELECT * FROM contacts WHERE lower(email) = ?', email);
        if (ex) {
          contact_id = ex.id; sum.contacts_updated++;
          // Two-way correspondence is real familiarity; one-way pitches are not.
          if (received > 0 && sent > 0 && ['none', 'unknown', null, ''].includes(ex.relationship ?? null)) {
            record.rel_changes.push({ id: ex.id, prev: ex.relationship ?? null }); update('contacts', ex.id, { relationship: 'some', updated_at: now() }); sum.familiar++;
          }
        } else {
          contact_id = insert('contacts', { name: str(c.name) || email, title: str(c.title), role: CONTACT_ROLES.includes(c.role) ? c.role : ROLE_FOR_KIND[kind], org: str(c.org),
            promoter_slug, venue_slugs: venue_slug ? [venue_slug] : [], email, status: 'user_supplied', source_url: src, verified_at: iso(c.last_at),
            relationship: received > 0 && sent > 0 ? 'some' : 'none', notes: `From your email history: ${sent} sent, ${received} received${c.last_at ? `, last ${String(c.last_at).slice(0, 10)}` : ''}.`, active: 1, updated_at: now() });
          sum.contacts_added++; if (received > 0 && sent > 0) sum.familiar++;
        }
      }
      const row = { name: str(c.name), org: str(c.org), kind, venue_slug, promoter_slug, contact_id, press_contact_id, first_at: iso(c.first_at), last_at: iso(c.last_at), sent, received,
        bounced: c.bounced ? 1 : 0, last_direction: ['sent', 'received'].includes(c.last_direction) ? c.last_direction : null, last_subject: str(c.last_subject, 300),
        subjects: Array.isArray(c.subjects) ? c.subjects.map(s => str(s, 200)).filter(Boolean).slice(0, 10) : [], source: src, imported_at: now() };
      const ex = get('SELECT id FROM correspondence WHERE email = ?', email);
      if (ex) update('correspondence', ex.id, row); else insert('correspondence', { email, ...row });
      sum.correspondence++;
    }
    for (const p of Array.isArray(data.press_contacts) ? data.press_contacts : []) upsertPress(p || {});
    const tpl = data.templates && typeof data.templates === 'object' ? data.templates : {};
    const out = { ...(getSetting('outreach_templates', {}) || {}) }, press = { ...(getSetting('press_templates', {}) || {}) };
    for (const [k, t] of Object.entries(tpl)) {
      if (!t || typeof t.body !== 'string' || !t.body.trim()) continue;
      const v = { subject: str(t.subject, 300) || '', body: String(t.body).slice(0, 6000) };
      if (DEFAULT_TEMPLATES[k]) { out[k] = v; sum.templates.push(k); }
      else if (DEFAULT_PRESS_TEMPLATES[k] || DEFAULT_LABEL_TEMPLATES[k] || /^(press|label)_[a-z0-9_]{2,40}$/.test(k)) { press[k] = { ...v, ...(DEFAULT_PRESS_TEMPLATES[k] || DEFAULT_LABEL_TEMPLATES[k] ? {} : { label: str(t.label, 80) || k.replace(/_/g, ' '), when: str(t.when, 200) || '' }) }; sum.templates.push(k); }
      else sum.skipped.push(`template: ${k} (unknown name)`);
    }
    setSetting('outreach_templates', out); setSetting('press_templates', press);
    if (data.house_style && typeof data.house_style === 'object') {
      const h = data.house_style;
      setSetting('house_style', { notes: str(h.notes, 4000), phrases: Array.isArray(h.phrases) ? h.phrases.map(x => str(x, 200)).filter(Boolean).slice(0, 30) : [],
        sign_off: str(h.sign_off, 120), greeting: str(h.greeting, 60), imported: id });
      sum.style = true;
    }
    if (!dry) setSetting('imports', [...(getSetting('imports', []) || []), record].slice(-20));
    if (dry) throw Object.assign(new Error('dry run'), { dryRun: true });
  };
  try { tx(work); } catch (e) { if (!e.dryRun) throw e; }
  return { ...sum, dry };
}

export function listImports() {
  return (getSetting('imports', []) || []).map(r => ({ id: r.id, at: r.at, source: r.source, note: r.note, summary: r.summary, undone: !!r.undone }));
}

/** Undo an import: remove what it added, restore relationships, templates and style it changed. */
export function undoImport(id) {
  const list = getSetting('imports', []) || [];
  const r = list.find(x => x.id === id);
  if (!r) throw Object.assign(new Error('Import not found'), { status: 404 });
  if (r.undone) return { ok: true, already: true };
  const src = `import:${id}`;
  tx(() => {
    run('DELETE FROM correspondence WHERE source = ?', src);
    run('DELETE FROM contacts WHERE source_url = ? AND id NOT IN (SELECT contact_id FROM outreach WHERE contact_id IS NOT NULL)', src);
    run('DELETE FROM press_contacts WHERE source = ? AND id NOT IN (SELECT contact_id FROM press_outreach WHERE contact_id IS NOT NULL)', src);
    for (const ch of r.rel_changes || []) update('contacts', ch.id, { relationship: ch.prev ?? 'none' });
    for (const ch of r.press_changes || []) if (get('SELECT id FROM press_contacts WHERE id = ?', ch.id)) update('press_contacts', ch.id, ch.prev);
    setSetting('outreach_templates', r.prev_templates || {}); setSetting('press_templates', r.prev_press_templates || {});
    if (r.summary?.style) setSetting('house_style', r.prev_style || {});
    setSetting('imports', list.map(x => x.id === id ? { ...x, undone: now() } : x));
  });
  return { ok: true };
}

/** Correspondence for a venue (by venue or by the promoters who book it). */
export function venueCorrespondence(slug, promoterSlugs = []) {
  const ps = promoterSlugs.filter(Boolean);
  return all(`SELECT * FROM correspondence WHERE venue_slug = ? ${ps.length ? `OR promoter_slug IN (${ps.map(() => '?').join(',')})` : ''} ORDER BY last_at DESC`, slug, ...ps);
}
