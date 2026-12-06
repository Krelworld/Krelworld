// SQLite persistence. Uses Node's built-in node:sqlite (no native build step).
// JSON columns are stored as TEXT and (de)serialised by the helpers below.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = process.env.DATA_DIR || path.join(here, '..', 'data');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);

CREATE TABLE IF NOT EXISTS venues (
  id INTEGER PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  aliases TEXT DEFAULT '[]',
  parent_slug TEXT,              -- e.g. middle-east-upstairs -> middle-east
  area TEXT,
  address TEXT,
  website TEXT,
  calendar_url TEXT,
  capacity INTEGER,
  capacity_source TEXT,
  ticketing TEXT DEFAULT '[]',
  promoters TEXT DEFAULT '[]',
  instagram TEXT,
  booking TEXT DEFAULT '{}',     -- {policy, phone, email, url, source_url, verified_at}
  priority INTEGER DEFAULT 3,    -- 1 = highest
  played_before INTEGER DEFAULT 0,
  category TEXT DEFAULT 'main',  -- main | moonshot | excluded | proposed
  horizon_months INTEGER DEFAULT 6,
  notes TEXT,
  history TEXT DEFAULT '[]',
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS promoters (
  id INTEGER PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  aliases TEXT DEFAULT '[]',
  website TEXT,
  instagram TEXT,
  relationship TEXT DEFAULT 'none',  -- established | some | none | unknown
  notes TEXT,
  public_contact TEXT DEFAULT '{}',
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS contacts (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  title TEXT,
  role TEXT NOT NULL,             -- talent_buyer | promoter | booking_coordinator | venue_manager | management | agent | private_events | box_office | label | artist_contact | org_route | executive | marketing | venue_rental
  org TEXT,
  promoter_slug TEXT,
  venue_slugs TEXT DEFAULT '[]',
  artist_id INTEGER,
  territory TEXT,                 -- e.g. North America, UK/EU
  email TEXT,
  phone TEXT,
  url TEXT,
  instagram TEXT,
  active INTEGER DEFAULT 1,
  status TEXT DEFAULT 'verified', -- verified | user_supplied | historic | unconfirmed
  source_url TEXT,
  verified_at TEXT,
  relationship TEXT DEFAULT 'none',
  notes TEXT,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS routing_rules (
  id INTEGER PRIMARY KEY,
  promoter_slug TEXT NOT NULL,
  venue_slug TEXT,                -- NULL = any venue
  contact_id INTEGER NOT NULL,
  priority INTEGER DEFAULT 10,    -- lower wins
  active INTEGER DEFAULT 1,
  note TEXT
);

CREATE TABLE IF NOT EXISTS artists (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  norm TEXT NOT NULL,
  aliases TEXT DEFAULT '[]',
  disambiguation TEXT,
  mbid TEXT,
  spotify_id TEXT,
  tm_attraction_id TEXT,
  country TEXT,                   -- ISO-2
  hometown TEXT,
  base TEXT,                      -- current base city/region
  locality TEXT DEFAULT 'unknown',-- local | touring | unknown  (relative to Greater Boston)
  locality_evidence TEXT DEFAULT '[]',
  tags TEXT DEFAULT '[]',         -- [{tag, weight, source}]
  descriptors TEXT DEFAULT '[]',  -- free-text press/bio descriptors [{text, source}]
  similar TEXT DEFAULT '[]',      -- [{name, match, source}]
  links TEXT DEFAULT '{}',        -- {instagram, spotify, bandcamp, youtube, website, ...}
  instagram_status TEXT,          -- verified | unverified | none
  management TEXT DEFAULT '[]',
  agents TEXT DEFAULT '[]',
  label TEXT,
  scale_tier TEXT,                -- small | club | club_large | theatre | arena
  bio TEXT,
  notes TEXT,
  compat TEXT DEFAULT '{}',       -- cached compatibility breakdown
  manual TEXT DEFAULT '{}',       -- user overrides (take precedence)
  identity_confidence TEXT DEFAULT 'unresolved', -- verified | likely | ambiguous | unresolved | manual
  research_confidence REAL DEFAULT 0,
  sources TEXT DEFAULT '[]',
  last_researched_at TEXT,
  last_verified_at TEXT,
  created_at TEXT,
  updated_at TEXT
);
CREATE INDEX IF NOT EXISTS artists_norm ON artists(norm);

CREATE TABLE IF NOT EXISTS reference_artists (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  norm TEXT UNIQUE NOT NULL,
  family TEXT NOT NULL,
  weight REAL DEFAULT 1.0,        -- 0..1.5 relevance
  country TEXT,
  kind TEXT DEFAULT 'seed',       -- seed | calibration | emerging | user
  note TEXT,
  active INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY,
  venue_slug TEXT,
  venue_raw TEXT,
  room TEXT,
  date TEXT NOT NULL,             -- YYYY-MM-DD (America/New_York)
  time TEXT,
  title TEXT NOT NULL,
  promoter_slug TEXT,
  promoter_raw TEXT,
  status TEXT DEFAULT 'scheduled',-- scheduled | cancelled | postponed | rescheduled | sold_out
  image TEXT,
  ticket_urls TEXT DEFAULT '[]',
  tour_name TEXT,
  kind TEXT DEFAULT 'music',      -- music | non_music | tribute | dj | festival | unknown
  lineup_status TEXT DEFAULT 'unknown',
  category TEXT,                  -- main | moonshot | none
  eligibility TEXT DEFAULT '{}',  -- {status, reasons[], bill_type}
  scores TEXT DEFAULT '{}',
  first_discovered_at TEXT,
  first_announced_at TEXT,
  last_verified_at TEXT,
  last_lineup_change_at TEXT,
  research_completed_at TEXT,
  updated_at TEXT,
  pipeline TEXT DEFAULT 'discovered', -- see PIPELINE below
  dismissed INTEGER DEFAULT 0,
  notes TEXT,
  override TEXT DEFAULT '{}',     -- manual overrides {eligibility, lineup_status, local_support, ...}
  needs_manual_review INTEGER DEFAULT 0,
  review_reasons TEXT DEFAULT '[]'
);
CREATE INDEX IF NOT EXISTS events_date ON events(date);
CREATE INDEX IF NOT EXISTS events_venue_date ON events(venue_slug, date);

CREATE TABLE IF NOT EXISTS event_sources (
  id INTEGER PRIMARY KEY,
  event_id INTEGER,
  source TEXT NOT NULL,
  source_event_id TEXT NOT NULL,
  url TEXT,
  title TEXT,
  venue_raw TEXT,
  date TEXT,
  time TEXT,
  lineup TEXT DEFAULT '[]',       -- [{name, role, evidence}]
  lineup_text TEXT,
  promoter_raw TEXT,
  status TEXT,
  image TEXT,
  ticket_url TEXT,
  announced_at TEXT,
  extra TEXT DEFAULT '{}',
  first_seen_at TEXT,
  last_seen_at TEXT,
  missing_since TEXT,
  UNIQUE(source, source_event_id)
);
CREATE INDEX IF NOT EXISTS es_event ON event_sources(event_id);

CREATE TABLE IF NOT EXISTS event_performers (
  id INTEGER PRIMARY KEY,
  event_id INTEGER NOT NULL,
  artist_id INTEGER NOT NULL,
  role TEXT NOT NULL,             -- headliner | co_headliner | support | special_guest | additional
  billing_order INTEGER DEFAULT 0,
  evidence TEXT DEFAULT '[]',     -- [{source, url, text, at}]
  manual INTEGER DEFAULT 0,
  removed INTEGER DEFAULT 0,      -- manually removed (kept for history)
  UNIQUE(event_id, artist_id)
);

CREATE TABLE IF NOT EXISTS event_changes (
  id INTEGER PRIMARY KEY,
  event_id INTEGER NOT NULL,
  at TEXT NOT NULL,
  kind TEXT NOT NULL,             -- discovered | lineup_added | lineup_conflict | status | date | local_support | score
  detail TEXT
);
CREATE INDEX IF NOT EXISTS ec_event ON event_changes(event_id);

CREATE TABLE IF NOT EXISTS performances (
  id INTEGER PRIMARY KEY,
  date TEXT,
  venue_slug TEXT,
  venue_name TEXT,
  billed_with TEXT DEFAULT '[]',
  headliner TEXT,
  viruette_role TEXT,             -- support | headliner | co_bill
  promoter_slug TEXT,
  assessment TEXT,                -- excellent | good | neutral | poor | unassessed
  draw TEXT,                      -- only if supplied by the band
  notes TEXT,
  source_url TEXT,
  verified INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS relationships (
  id INTEGER PRIMARY KEY,
  a_type TEXT NOT NULL, a_ref TEXT NOT NULL,
  b_type TEXT NOT NULL, b_ref TEXT NOT NULL,
  kind TEXT NOT NULL,             -- shared_bill | supported | represented_by | managed_by | promotes_at | label_mate | toured_with | relationship
  date TEXT,
  evidence TEXT,
  source_url TEXT,
  personal INTEGER DEFAULT 0,     -- only true when the band confirms a genuine relationship
  UNIQUE(a_type, a_ref, b_type, b_ref, kind, date)
);

CREATE TABLE IF NOT EXISTS outreach (
  id INTEGER PRIMARY KEY,
  event_id INTEGER,
  artist_id INTEGER,
  contact_id INTEGER,
  to_email TEXT,
  to_name TEXT,
  channel TEXT DEFAULT 'email',
  subject TEXT,
  body TEXT,
  status TEXT DEFAULT 'draft',    -- draft | sent | follow_up_sent | replied | in_discussion | provisional | declined | booked | no_response | unavailable
  sent_at TEXT,
  follow_up_at TEXT,
  notes TEXT,
  created_at TEXT,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS watchlist (
  id INTEGER PRIMARY KEY,
  artist_id INTEGER UNIQUE NOT NULL,
  reason TEXT,
  created_at TEXT,
  last_alert_at TEXT
);

CREATE TABLE IF NOT EXISTS radar (
  id INTEGER PRIMARY KEY,
  artist_id INTEGER NOT NULL,
  kind TEXT NOT NULL,             -- northeast_dates | itinerary_gap | tour_announced
  window_start TEXT,
  window_end TEXT,
  detail TEXT DEFAULT '{}',
  first_seen_at TEXT,
  last_seen_at TEXT,
  dismissed INTEGER DEFAULT 0,
  UNIQUE(artist_id, kind, window_start)
);

CREATE TABLE IF NOT EXISTS tour_dates (
  id INTEGER PRIMARY KEY,
  artist_id INTEGER NOT NULL,
  date TEXT NOT NULL,
  city TEXT,
  region TEXT,
  country TEXT,
  venue TEXT,
  source TEXT,
  url TEXT,
  billing TEXT,                   -- headliner | support
  with_artists TEXT DEFAULT '[]',
  seen_at TEXT,
  UNIQUE(artist_id, date, city, source)
);

CREATE TABLE IF NOT EXISTS submissions (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,             -- instagram_post | poster | text
  url TEXT,
  text TEXT,
  image_path TEXT,
  event_id INTEGER,
  parsed TEXT DEFAULT '{}',
  status TEXT DEFAULT 'pending',  -- pending | applied | rejected
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS source_runs (
  id INTEGER PRIMARY KEY,
  source TEXT NOT NULL,
  started_at TEXT,
  finished_at TEXT,
  ok INTEGER,
  items INTEGER DEFAULT 0,
  message TEXT
);

CREATE TABLE IF NOT EXISTS http_cache (
  key TEXT PRIMARY KEY,
  fetched_at TEXT,
  status INTEGER,
  body TEXT
);
-- Viruette's own calendar: bookings, rehearsals and unavailability.
CREATE TABLE IF NOT EXISTS band_dates (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,             -- booking | rehearsal | unavailable
  date TEXT NOT NULL,
  end_date TEXT,                  -- inclusive; null = single day
  time TEXT,
  title TEXT,
  venue TEXT,
  who TEXT,                       -- unavailable: which members (blank = whole band)
  blocks INTEGER DEFAULT 0,       -- unavailable: 1 = exclude shows on these dates; 0 = warn only
  local INTEGER DEFAULT 1,        -- booking: counts towards local-gig spacing warnings
  event_id INTEGER,               -- booking created from a tracked show
  notes TEXT,
  created_at TEXT
);
-- Relationship building with venues and talent buyers (mostly Moonshot rooms), separate from show pitches.
CREATE TABLE IF NOT EXISTS contact_log (
  id INTEGER PRIMARY KEY,
  venue_slug TEXT,
  promoter_slug TEXT,
  contact_id INTEGER,
  person TEXT,                    -- who, if not a saved contact
  org TEXT,
  kinds TEXT DEFAULT '[]',        -- intro | record | epk | future | introduction | feedback | follow_up | reply | meeting | note
  date TEXT NOT NULL,
  summary TEXT,
  follow_up_at TEXT,
  created_at TEXT
);
CREATE INDEX IF NOT EXISTS cl_venue ON contact_log(venue_slug);
-- Feedback on shows and acts (brief §28). Effects are computed transparently in feedback.js.
CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY,
  event_id INTEGER,
  artist_id INTEGER,
  promoter_slug TEXT,
  venue_slug TEXT,
  tag TEXT NOT NULL,
  note TEXT,
  created_at TEXT
);
-- Press (music media) contacts, the band's press releases and pitches. Filled by hand or by a private import.
CREATE TABLE IF NOT EXISTS press_contacts (
  id INTEGER PRIMARY KEY,
  name TEXT,
  email TEXT,
  outlet TEXT,                    -- publication, blog, radio show, playlist, PR company
  role TEXT,                      -- writer | editor | music_editor | producer | dj | curator | publicist | other
  beat TEXT,                      -- what they cover, in their own terms
  location TEXT,
  url TEXT,
  tags TEXT DEFAULT '[]',
  coverage TEXT DEFAULT '[]',     -- [{title, url, date}] things they actually covered
  reach TEXT,                     -- major | national | regional | local | niche | radio (your judgement; see press.js)
  reach_note TEXT,
  fit_override INTEGER,           -- 0-100 genre fit set by you
  stars_override INTEGER,         -- 1-5 overall rating set by you
  source TEXT DEFAULT 'manual',   -- manual | import:<id>
  first_contact_at TEXT,
  last_contact_at TEXT,
  sent INTEGER DEFAULT 0,
  received INTEGER DEFAULT 0,
  last_subject TEXT,
  notes TEXT,
  active INTEGER DEFAULT 1,
  created_at TEXT,
  updated_at TEXT
);
CREATE TABLE IF NOT EXISTS press_releases (
  id INTEGER PRIMARY KEY,
  title TEXT,
  kind TEXT,
  body TEXT,
  facts TEXT DEFAULT '{}',
  created_at TEXT,
  updated_at TEXT
);
CREATE TABLE IF NOT EXISTS press_outreach (
  id INTEGER PRIMARY KEY,
  release_id INTEGER,
  contact_id INTEGER,
  to_name TEXT,
  to_email TEXT,
  outlet TEXT,
  subject TEXT,
  body TEXT,
  template TEXT,
  status TEXT DEFAULT 'sent',     -- sent | follow_up_sent | replied | covered | passed | no_reply
  sent_at TEXT,
  follow_up_at TEXT,
  coverage_url TEXT,
  notes TEXT,
  created_at TEXT
);
-- Past email correspondence (who, when, how often — never message bodies), from a private import.
CREATE TABLE IF NOT EXISTS correspondence (
  id INTEGER PRIMARY KEY,
  email TEXT UNIQUE,
  name TEXT,
  org TEXT,
  kind TEXT,                      -- venue | promoter | agent | management | press | label | other
  venue_slug TEXT,
  promoter_slug TEXT,
  contact_id INTEGER,
  press_contact_id INTEGER,
  first_at TEXT,
  last_at TEXT,
  sent INTEGER DEFAULT 0,
  received INTEGER DEFAULT 0,
  last_direction TEXT,
  last_subject TEXT,
  subjects TEXT DEFAULT '[]',
  source TEXT,
  imported_at TEXT
);
CREATE INDEX IF NOT EXISTS corr_venue ON correspondence(venue_slug);
-- In-app alerts. key de-duplicates: the same fact never alerts twice.
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  kind TEXT NOT NULL,             -- new_top | uk_touring | moonshot | rep | tracked_change | no_longer | watchlist | source | follow_up
  level TEXT DEFAULT 'info',      -- high | info
  event_id INTEGER,
  artist_id INTEGER,
  title TEXT NOT NULL,
  detail TEXT,
  created_at TEXT NOT NULL,
  read_at TEXT,
  silent INTEGER DEFAULT 0        -- recorded when alerts were first switched on; never shown
);
CREATE INDEX IF NOT EXISTS notif_created ON notifications(created_at);
-- Claude API metering and result cache (ai.js). Costs are estimates at list prices.
CREATE TABLE IF NOT EXISTS ai_usage (
  id INTEGER PRIMARY KEY, at TEXT NOT NULL, task TEXT, model TEXT, subject TEXT,
  input_tokens INTEGER, output_tokens INTEGER, cache_read INTEGER, cache_write INTEGER, web_searches INTEGER,
  cost_usd REAL, ok INTEGER, error TEXT
);
CREATE INDEX IF NOT EXISTS ai_usage_at ON ai_usage(at);
CREATE TABLE IF NOT EXISTS ai_cache (key TEXT PRIMARY KEY, task TEXT, created_at TEXT, value TEXT);
-- Tour stories from music-news RSS feeds (news.js). Leads only.
CREATE TABLE IF NOT EXISTS news_items (
  id INTEGER PRIMARY KEY,
  feed TEXT NOT NULL,
  url TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  published_at TEXT,
  subject TEXT,                   -- who the headline is about, as written
  artist_ids TEXT DEFAULT '[]',   -- known artists it names
  venues TEXT DEFAULT '[]',       -- [{slug, name}] directory venues on a Boston line
  boston INTEGER DEFAULT 0,       -- names Boston or a nearby city
  boston_lines TEXT DEFAULT '[]', -- the lines that do, as published
  music INTEGER,                  -- best musical-fit score of the named artists
  seen_at TEXT,
  dismissed INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS ep_artist ON event_performers(artist_id);
CREATE INDEX IF NOT EXISTS ep_event ON event_performers(event_id);
CREATE INDEX IF NOT EXISTS td_artist ON tour_dates(artist_id, date);
`;

let _db;
export function db() {
  if (_db) return _db;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const file = process.env.DB_FILE || path.join(DATA_DIR, 'support-slot.db');
  _db = new DatabaseSync(file);
  _db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  _db.exec(SCHEMA); migrate(_db);
  return _db;
}

export function useDb(instance) { _db = instance; _db.exec(SCHEMA); migrate(_db); return _db; }

/** The 14 booking-pipeline stages, in order. */
export const PIPELINE = ['discovered', 'investigating', 'shortlisted', 'ready', 'contacted', 'awaiting', 'follow_up_due',
  'in_discussion', 'provisional', 'booked', 'rejected', 'no_response', 'unavailable', 'dismissed'];
const LEGACY_PIPELINE = { new: 'discovered', researching: 'investigating', follow_up: 'follow_up_due', replied: 'in_discussion', declined: 'rejected' };
const OUTREACH_COLS = { org: 'TEXT', role: 'TEXT', template: 'TEXT', response: 'TEXT', outcome: 'TEXT', responded_at: 'TEXT', follow_up_count: 'INTEGER DEFAULT 0', last_follow_up_at: 'TEXT' };

/** Additive, idempotent migrations for databases created by earlier versions. */
const RUN_COLS = { created: 'INTEGER', updated: 'INTEGER' };
// kind: 'press' (music media) or 'label' (record labels). Submission fields record whether and how an outlet or label
// takes unsolicited music, and email_status whether the address was checked (listed on their own site), bounced, or unknown.
const PRESS_COLS = { reach: 'TEXT', reach_note: 'TEXT', fit_override: 'INTEGER', stars_override: 'INTEGER', kind: "TEXT DEFAULT 'press'",
  accepts_submissions: 'TEXT', submission_method: 'TEXT', submission_url: 'TEXT', submission_notes: 'TEXT', email_status: 'TEXT',
  verified_at: 'TEXT', source_url: 'TEXT', country: 'TEXT', outlet_type: 'TEXT', roster: "TEXT DEFAULT '[]'", directory_key: 'TEXT', user_edited: 'INTEGER DEFAULT 0' };
function addCols(d, table, cols) {
  const have = new Set(d.prepare(`PRAGMA table_info(${table})`).all().map(c => c.name));
  for (const [c, t] of Object.entries(cols)) if (!have.has(c)) d.exec(`ALTER TABLE ${table} ADD COLUMN ${c} ${t}`);
}
function migrate(d) {
  addCols(d, 'outreach', OUTREACH_COLS);
  addCols(d, 'source_runs', RUN_COLS);
  addCols(d, 'press_contacts', PRESS_COLS);
  addCols(d, 'correspondence', { bounced: 'INTEGER DEFAULT 0' });
  d.prepare("UPDATE press_contacts SET kind = 'press' WHERE kind IS NULL").run();
  for (const [o, n] of Object.entries(LEGACY_PIPELINE)) d.prepare('UPDATE events SET pipeline = ? WHERE pipeline = ?').run(n, o);
  d.prepare("UPDATE events SET pipeline = 'discovered' WHERE pipeline IS NULL").run();
  d.prepare("UPDATE outreach SET status = 'follow_up_sent' WHERE status = 'follow_up'").run();
  // Profile blackout dates move into the band calendar as "whole band unavailable — exclude shows".
  const prof = d.prepare("SELECT value FROM settings WHERE key = 'profile'").get();
  if (prof) {
    let p; try { p = JSON.parse(prof.value); } catch { p = null; }
    const bl = p?.availability?.blackout || [];
    if (bl.length) {
      const ins = d.prepare("INSERT INTO band_dates (kind, date, end_date, title, blocks, created_at) VALUES ('unavailable', ?, ?, ?, 1, ?)");
      for (const b of bl) if (b.from) ins.run(b.from, b.to || b.from, b.note || 'Blackout', new Date().toISOString());
      p.availability.blackout = [];
      d.prepare("UPDATE settings SET value = ? WHERE key = 'profile'").run(JSON.stringify(p));
    }
  }
}
export function memoryDb() { const d = new DatabaseSync(':memory:'); return useDb(d); }

export const now = () => new Date().toISOString();

// --- JSON helpers -------------------------------------------------------
const JSON_COLS = new Set(['aliases', 'ticketing', 'promoters', 'booking', 'history', 'public_contact', 'venue_slugs',
  'locality_evidence', 'tags', 'descriptors', 'similar', 'links', 'management', 'agents', 'compat', 'manual', 'sources',
  'ticket_urls', 'eligibility', 'scores', 'override', 'review_reasons', 'lineup', 'extra', 'evidence', 'billed_with',
  'detail', 'parsed', 'with_artists', 'value', 'kinds', 'facts', 'subjects', 'coverage', 'roster', 'artist_ids', 'venues', 'boston_lines']);

export function decode(row) {
  if (!row) return row;
  const out = { ...row };
  for (const k of Object.keys(out)) {
    if (JSON_COLS.has(k) && typeof out[k] === 'string') {
      try { out[k] = JSON.parse(out[k]); } catch { /* leave as string */ }
    }
  }
  return out;
}

function enc(v) {
  if (v === undefined) return null;
  if (v === null) return null;
  if (typeof v === 'object') return JSON.stringify(v);
  if (typeof v === 'boolean') return v ? 1 : 0;
  return v;
}

export function all(sql, ...params) { return db().prepare(sql).all(...params.map(enc)).map(decode); }
export function get(sql, ...params) { return decode(db().prepare(sql).get(...params.map(enc))); }
export function run(sql, ...params) { return db().prepare(sql).run(...params.map(enc)); }

export function insert(table, obj) {
  const keys = Object.keys(obj).filter(k => obj[k] !== undefined);
  const sql = `INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`;
  const r = db().prepare(sql).run(...keys.map(k => enc(obj[k])));
  return Number(r.lastInsertRowid);
}

export function update(table, id, obj) {
  const keys = Object.keys(obj).filter(k => obj[k] !== undefined && k !== 'id');
  if (!keys.length) return;
  const sql = `UPDATE ${table} SET ${keys.map(k => `${k} = ?`).join(', ')} WHERE id = ?`;
  db().prepare(sql).run(...keys.map(k => enc(obj[k])), id);
}

export function tx(fn) {
  const d = db();
  d.exec('BEGIN');
  try { const r = fn(); d.exec('COMMIT'); return r; }
  catch (e) { d.exec('ROLLBACK'); throw e; }
}

// --- settings -----------------------------------------------------------
export function getSetting(key, fallback = null) {
  const r = db().prepare('SELECT value FROM settings WHERE key = ?').get(key);
  if (!r) return fallback;
  try { return JSON.parse(r.value); } catch { return r.value; }
}
export function setSetting(key, value) {
  db().prepare('INSERT INTO settings(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, JSON.stringify(value));
}
