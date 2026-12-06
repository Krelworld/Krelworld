// Idempotent seeding: inserts what's missing, never overwrites edits made in the app.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { get, all, insert, run, getSetting, setSetting, now, tx } from './db.js';
import { norm } from './util.js';
import { refreshDirectory } from './press.js';
import { VENUES } from './seed/venues.js';
import { PROMOTERS, CONTACTS, ROUTING, FINGERPRINT, REFERENCE_FAMILIES, CALIBRATION, PERFORMANCES, DEFAULT_SETTINGS } from './seed/core.js';

const here = path.dirname(fileURLToPath(import.meta.url));

export function buildProfile() {
  const r = JSON.parse(fs.readFileSync(path.join(here, 'seed', 'viruette_research.json'), 'utf8'));
  const link = p => r.links.find(l => l.platform.toLowerCase() === p)?.url || null;
  return {
    name: 'Viruette',
    tagline: 'Boston-based British-American indie / art-rock band',
    base: 'Boston, Massachusetts',
    identity: 'British-American. Self-description (Apple Music bio): "We fuse US and UK indie rock."',
    formed: r.formed,
    bio: 'Viruette are a Boston-based British-American indie/art-rock band whose songs balance angular, dissonant guitar work with melodic accessibility, unconventional rhythms and literary, eccentric songwriting. Their second LP, MERIDIAN, was released in June 2026, following the debut LP Your Lacuna (2024) and the Waylaid in Aspic EP (2023). Boston Music Awards nominees in 2024 and 2025, they have opened for touring acts including Pom Poko, L.A. Witch, Big Special and Himalayas.',
    bio_note: 'Draft generated from verified research — edit freely. Every factual claim here is backed by an entry below.',
    reference_points: ['Cymbals Eat Guitars', 'Arctic Monkeys', 'Modest Mouse'],
    links: {
      instagram: link('instagram'), bandcamp: link('bandcamp'), spotify: link('spotify'), apple_music: link('apple music'),
      youtube: link('youtube'), meridian: 'https://viruette.bandcamp.com/album/meridian', twitter: link('twitter/x') || link('twitter'),
    },
    link_sources: r.links,
    members: r.members,
    discography: r.discography,
    press_quotes: r.press_quotes,
    descriptors: r.descriptors,
    identity_notes: r.identity_notes,
    footage: r.footage,
    open_questions: r.open_questions,
    recognition: [{ text: 'Boston Music Awards nominee — 2024 (New Artist; Song of the Year "Capture") and 2025 (Alt/Indie Artist; Video "PUNKTURED")', confidence: 'verified per research; wins not found' }],
    epk_url: null, photos: [], set_length_minutes: { typical: 35, min: 25, max: 45, note: 'Edit to match reality.' },
    availability: { available: [], blackout: [] },
    draw: { verified: null, note: 'Only enter figures you can stand behind — the app never estimates draw.' },
    preferred: ['Support slots for British & Irish touring indie/art-rock/post-punk acts', 'Crystal Ballroom, Sonia, Middle East, Rockwell', 'Breaking into Brighton Music Hall, The Sinclair, Paradise'],
    research_meta: r._meta,
    updated_at: now(),
  };
}

export function seed({ force = false } = {}) {
  tx(() => {
    for (const p of PROMOTERS) {
      if (!get('SELECT id FROM promoters WHERE slug = ?', p.slug))
        insert('promoters', { ...p, aliases: p.aliases || [], public_contact: {}, updated_at: now() });
    }
    for (const v of VENUES) {
      if (!get('SELECT id FROM venues WHERE slug = ?', v.slug))
        insert('venues', { ticketing: [], promoters: [], aliases: [], booking: {}, history: [], horizon_months: v.category === 'moonshot' ? 12 : 6, ...v, updated_at: now() });
    }
    const keyToId = {};
    for (const c of CONTACTS) {
      const { key, ...rest } = c;
      let row = get("SELECT id FROM contacts WHERE name = ? AND IFNULL(org,'') = IFNULL(?,'')", c.name, c.org || null);
      if (!row) row = { id: insert('contacts', { venue_slugs: [], active: 1, ...rest, updated_at: now() }) };
      keyToId[key] = row.id;
    }
    for (const r of ROUTING) {
      const cid = keyToId[r.contact];
      if (!get("SELECT id FROM routing_rules WHERE promoter_slug = ? AND IFNULL(venue_slug,'') = IFNULL(?,'') AND contact_id = ?", r.promoter_slug, r.venue_slug, cid))
        insert('routing_rules', { promoter_slug: r.promoter_slug, venue_slug: r.venue_slug, contact_id: cid, priority: r.priority, note: r.note, active: 1 });
    }
    for (const [family, f] of Object.entries(REFERENCE_FAMILIES)) {
      for (const [name, country] of f.artists) {
        if (!get('SELECT id FROM reference_artists WHERE norm = ?', norm(name)))
          insert('reference_artists', { name, norm: norm(name), family, weight: 1.0, country, kind: 'seed' });
      }
    }
    for (const [name, country, weight, note] of CALIBRATION) {
      const ex = get('SELECT id, kind FROM reference_artists WHERE norm = ?', norm(name));
      if (!ex) insert('reference_artists', { name, norm: norm(name), family: 'calibration', weight, country, kind: 'calibration', note });
      else if (ex.kind !== 'calibration' && ex.kind !== 'user') run('UPDATE reference_artists SET kind = ?, weight = MAX(weight, ?), note = ? WHERE id = ?', 'calibration', weight, note, ex.id);
    }
    if (!get('SELECT id FROM performances LIMIT 1')) {
      for (const p of PERFORMANCES) insert('performances', { assessment: 'unassessed', ...p, billed_with: p.billed_with || [] });
    }
    if (!getSetting('fingerprint')) setSetting('fingerprint', FINGERPRINT);
    for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) if (getSetting(k) === null) setSetting(k, v);
    if (force || !getSetting('profile')) setSetting('profile', buildProfile());
    if (!getSetting('last_checked_at')) setSetting('last_checked_at', now());
  });
  if (!getSetting('research_imported_v1')) { importResearch(); setSetting('research_imported_v1', now()); }
  if (!getSetting('artist_research_imported_v1')) { importArtistResearch(); setSetting('artist_research_imported_v1', now()); }
  tx(() => refreshDirectory({ force }));
}

// Merge sourced venue/contact research without clobbering user edits.
const ROLE_MAP = [
  [/former/i, 'talent_buyer'], [/private/i, 'private_events'], [/rental/i, 'venue_rental'], [/marketing|press/i, 'marketing'],
  [/executive/i, 'executive'], [/venue_manager|operations/i, 'venue_manager'], [/talent|book/i, 'talent_buyer'],
];
export function importResearch() {
  const file = path.join(here, 'seed', 'venues_research.json');
  if (!fs.existsSync(file)) return { venues: 0, contacts: 0 };
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const slugFor = name => {
    const n = norm(name);
    const rows = all('SELECT slug, name, aliases FROM venues');
    const hit = rows.find(v => [v.name, ...(v.aliases || [])].some(a => norm(a) === n))
      || rows.find(v => n.startsWith(norm(v.name)) || [v.name, ...(v.aliases || [])].some(a => n.includes(norm(a)) && norm(a).length > 5));
    return hit?.slug || null;
  };
  let nv = 0, nc = 0;
  for (const v of data.venues || []) {
    const slug = slugFor(v.name); if (!slug) continue;
    const row = get('SELECT * FROM venues WHERE slug = ?', slug);
    const capText = v.capacity?.value ? String(v.capacity.value) : null;
    const cap = capText ? Number(capText.match(/\d{2,4}/)?.[0]) : null;
    const patch = {};
    if (row.capacity == null && cap) { patch.capacity = cap; patch.capacity_source = `${capText} — ${(v.capacity.sources || [])[0] || ''}`; }
    if (!row.instagram && v.instagram) patch.instagram = String(v.instagram).replace(/^@/, '').split(/\s/)[0];
    if (!row.website && v.official_website) patch.website = v.official_website;
    if (!row.calendar_url && v.calendar_url) patch.calendar_url = v.calendar_url;
    if (!row.address && v.address) patch.address = v.address;
    if (v.ticketing?.length && (!row.ticketing || !row.ticketing.length)) patch.ticketing = v.ticketing.map(t => String(t).split(/[(;]/)[0].trim());
    if (!row.notes && typeof v.promoters === 'string') patch.notes = v.promoters.slice(0, 600);
    if (Object.keys(patch).length) { run(`UPDATE venues SET ${Object.keys(patch).map(k => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`, ...Object.values(patch), now(), row.id); nv++; }
  }
  for (const t of data.talent_buyers || []) {
    const name = String(t.name || '').trim(); if (!name || /pickert|prange|annabeth kelly/i.test(name)) continue;
    if (get('SELECT id FROM contacts WHERE name = ?', name)) continue;
    const rt = String(t.role_type || '');
    const role = (ROLE_MAP.find(([re]) => re.test(rt)) || [null, 'promoter'])[1];
    const former = /former/i.test(rt) || /^FORMER/.test(t.title || '');
    const conf = String(t.confidence || '');
    let venues = [].concat(t.venues || []).flatMap(v => String(v).split(/,|\/| and /)).map(x => slugFor(x.trim()) || slugFor('Middle East ' + x.trim())).filter(Boolean);
    const orgTxt = `${t.organisation || t.organization || ''} ${t.title || ''} ${[].concat(t.venues || []).join(' ')}`;
    if (!venues.length) {
      if (/zuzu|corner/i.test(orgTxt)) venues = ['middle-east-zuzu', 'middle-east-corner'];
      else if (/middle east/i.test(orgTxt)) venues = ['middle-east-upstairs', 'middle-east-downstairs', 'sonia'];
      else if (/armory/i.test(orgTxt)) venues = ['arts-at-the-armory'];
      else if (/berklee|cafe 939|red room/i.test(orgTxt)) venues = ['red-room-cafe-939'];
      else if (/burren/i.test(orgTxt)) venues = ['burren-backroom'];
      else if (/rockwell/i.test(orgTxt)) venues = ['the-rockwell'];
      else if (/deep cuts/i.test(orgTxt)) venues = ['deep-cuts'];
      else if (/somerville theatre|crystal/i.test(orgTxt)) venues = ['crystal-ballroom'];
      else if (/brighton music hall/i.test(orgTxt)) venues = ['brighton-music-hall'];
      else if (/paradise/i.test(orgTxt)) venues = ['paradise-rock-club'];
    }
    venues = [...new Set(venues)];
    const dated = /\b(2019|2020|2021)\b/.test(`${t.title || ''} ${conf}`) && !/^high/i.test(conf);
    const org = t.organisation || t.organization || null;
    const promoter = /crossroads|live nation/i.test(org) ? 'crossroads-presents' : /bowery/i.test(org) ? 'bowery-boston' : /middle east/i.test(org) ? 'middle-east'
      : /get to the gig/i.test(org) ? 'get-to-the-gig' : /rockwell/i.test(org) ? 'rockwell' : /deep cuts|eye design/i.test(org) ? 'deep-cuts' : /somerville theatre/i.test(org) ? 'somerville-theatre' : null;
    const email = typeof t.email === 'string' && /@/.test(t.email) ? t.email.match(/[\w.+-]+@[\w.-]+\.\w+/)?.[0] : null;
    insert('contacts', {
      name: name.replace(/^\(generic\)\s*/i, ''), title: t.title || null, role, org, promoter_slug: promoter, venue_slugs: venues,
      email, active: former || dated ? 0 : 1,
      status: former ? 'historic' : dated ? 'historic' : /^high/i.test(conf) ? 'verified' : 'unconfirmed',
      source_url: (t.sources || [])[0] || null, verified_at: '2026-12-06',
      notes: [t.note, t.email_note, conf && `Research confidence: ${conf}`].filter(Boolean).join(' ').slice(0, 900), updated_at: now(),
    });
    nc++;
  }
  return { venues: nv, contacts: nc };
}

// Seed reference/emerging artists and announced North American tours from sourced research.
export function importArtistResearch() {
  const file = path.join(here, 'seed', 'artists_research.json');
  if (!fs.existsSync(file)) return 0;
  const d = JSON.parse(fs.readFileSync(file, 'utf8'));
  let n = 0;
  const ensureArtist = (name, x) => {
    let a = get('SELECT * FROM artists WHERE norm = ?', norm(name));
    if (!a) {
      const id = insert('artists', {
        name, norm: norm(name), aliases: [], country: x.country || null, base: x.base_city || null, mbid: x.musicbrainz_id || null,
        scale_tier: x.scale_tier || null, identity_confidence: x.musicbrainz_id ? 'likely' : 'unresolved', locality: 'unknown',
        sources: (x.sources || [x.source_url]).filter(Boolean).map(u => ({ kind: 'setup research', url: u, at: d.generated })),
        notes: x.status_note || null, created_at: now(), updated_at: now(),
      });
      a = get('SELECT * FROM artists WHERE id = ?', id); n++;
    }
    if (x.country && !/^(US)$/.test(x.country)) {
      const ev = a.locality_evidence || [];
      if (!ev.some(e => e.kind === 'country')) run('UPDATE artists SET locality_evidence = ? WHERE id = ?', JSON.stringify([...ev, { kind: 'country', value: 'touring', strength: 0.9, note: `based in ${x.base_city || x.country} (setup research)`, at: now() }]), a.id);
      run("UPDATE artists SET locality = 'touring' WHERE id = ? AND locality = 'unknown'", a.id);
    }
    return a;
  };
  for (const s of d.seeds || []) {
    ensureArtist(s.name, s);
    run('UPDATE reference_artists SET country = COALESCE(country, ?), note = COALESCE(note, ?) WHERE norm = ?', s.country || null, s.status_note || null, norm(s.name));
  }
  for (const e of d.emerging || []) {
    ensureArtist(e.name, e);
    if (!get('SELECT id FROM reference_artists WHERE norm = ?', norm(e.name)))
      insert('reference_artists', { name: e.name, norm: norm(e.name), family: e.family || 'uk_artrock_postpunk', weight: 0.8, country: e.country || null, kind: 'emerging', note: `${e.why_compatible || ''} (${e.source_url || 'research'})` });
  }
  for (const t of d.na_tours || []) {
    const a = ensureArtist(t.artist, { country: t.country, source_url: t.source_url });
    run(`INSERT OR IGNORE INTO radar (artist_id, kind, window_start, window_end, detail, first_seen_at, last_seen_at) VALUES (?,?,?,?,?,?,?)`,
      a.id, t.boston_venue ? 'boston_announced' : 'tour_announced', '2027', null,
      JSON.stringify({ dates: t.dates, northeast: t.northeast || [], boston_venue: t.boston_venue || null, scale: t.scale, confidence: t.confidence, source_url: t.source_url, secondary_source: t.secondary_source || null, country_note: t.country_note || null }),
      now(), now());
  }
  return n;
}
