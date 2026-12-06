import test from 'node:test';
import assert from 'node:assert/strict';
import { freshDb } from './helpers.js';
import { all, get, getSetting } from '../server/db.js';
import { extractFacts, fillPress, saveRelease, pressDraft, logPressSent, updatePressOutreach, savePressContact } from '../server/press.js';
import { importData, undoImport, listImports } from '../server/dataimport.js';
import { venueIntel } from '../server/relations.js';
import { match } from '../server/api.js';

freshDb();
// Fictional data only: invented people, outlets and addresses.
const RELEASE = `FOR IMMEDIATE RELEASE

Viruette share new single “Glass Orchard”, out March 14

Boston art-rock four-piece Viruette return with “Glass Orchard”, a wiry, restless song about leaving a city you still love. It arrives March 14 via Example Tapes Records.

Produced by Jo Example at Fictional Sound, the track pairs angular guitars with a drum machine. “We wanted it to feel like running for a train you know you'll miss,” says the band.

Private stream: https://soundcloud.com/viruette/glass-orchard/s-AbC123
Video: https://www.youtube.com/watch?v=example
Press assets: https://www.dropbox.com/sh/example
`;

test('press release facts are extracted, not guessed', () => {
  const f = extractFacts(RELEASE);
  assert.equal(f.title, 'Glass Orchard');
  assert.equal(f.kind, 'single');
  assert.match(f.release_date, /March 14/);
  assert.equal(f.label, 'Example Tapes Records');
  assert.equal(f.producer, 'Jo Example');
  assert.match(f.quote, /running for a train/);
  assert.match(f.hook, /Boston art-rock four-piece/);
  assert.match(f.stream, /s-AbC123/);
  assert.match(f.video, /youtube/);
  assert.match(f.assets, /dropbox/);
  assert.equal(extractFacts('A short note with no facts').release_date, undefined);
});

test('optional lines vanish when a fact is missing; fallbacks fill gaps', () => {
  const r = fillPress('Hi [Name|there],\n\n?Video: [Video]\nOut [ReleaseDate].', { ReleaseDate: 'May 2' });
  assert.equal(r.text, 'Hi there,\n\nOut May 2.');
  assert.deepEqual(r.missing, []);
  assert.deepEqual(fillPress('Out [ReleaseDate].', {}).missing, ['[ReleaseDate]']);
});

test('drafts pick the honest template and warn about repeat pitches', () => {
  const rid = saveRelease({ text: RELEASE });
  const fresh = savePressContact({ name: 'Riley Example', email: 'riley@example-zine.test', outlet: 'Example Zine' });
  const d = pressDraft(rid, fresh);
  assert.equal(d.template, 'press_new', 'no reply on record → introduce the band');
  assert.match(d.subject, /Glass Orchard/); assert.match(d.body, /^Hi Riley,/); assert.match(d.body, /Example Zine/);
  assert.match(d.body, /s-AbC123/); assert.doesNotMatch(d.body, /\[/, 'no unfilled placeholders');
  assert.ok(d.gmail.startsWith('https://mail.google.com/'));
  // Opening a draft records nothing; logging does.
  assert.equal(all('SELECT * FROM press_outreach').length, 0);
  const oid = logPressSent({ release_id: rid, contact_id: fresh, subject: d.subject, body: d.body, template: d.template });
  assert.equal(get('SELECT sent FROM press_contacts WHERE id = ?', fresh).sent, 1);
  const again = pressDraft(rid, fresh);
  assert.equal(again.template, 'press_follow_up'); assert.ok(again.warnings.some(w => /Already pitched/.test(w)));
  updatePressOutreach(oid, { status: 'covered', coverage_url: 'https://example-zine.test/glass-orchard' });
  const c = get('SELECT * FROM press_contacts WHERE id = ?', fresh);
  assert.equal(c.received, 1); assert.equal(c.coverage.length, 1);
  // A different release to someone who has written back → the "we've spoken" template, thanking real coverage.
  const r2 = saveRelease({ text: 'Viruette — new EP “Second Example”, out June 3.' });
  const d2 = pressDraft(r2, fresh);
  assert.equal(d2.template, 'press_known'); assert.match(d2.body, /Thanks again for featuring "Glass Orchard"/);
});

const IMPORT = {
  format: 'support-slot-import', version: 1, source: 'gmail',
  correspondence: [
    { email: 'booker@crystalballroomboston.com', name: 'Sam Example', kind: 'venue', first_at: '2024-02-01', last_at: '2025-03-10', sent: 4, received: 3, last_subject: 'Re: hold for March' },
    { email: 'one.way@massconcerts.com', name: 'Pat Example', kind: 'promoter', sent: 2, received: 0, last_at: '2025-01-05' },
    { email: 'someone@gmail.com', name: 'Personal Example', kind: 'venue', sent: 1, received: 1 },
    { email: 'writer@example-blog.test', name: 'Lee Example', kind: 'press', org: 'Example Blog', sent: 2, received: 1 },
    { email: 'not-an-address', kind: 'venue' },
  ],
  press_contacts: [{ name: 'Morgan Example', email: 'Morgan@Example-Radio.test', outlet: 'Example Radio', role: 'dj', coverage: [{ title: 'Session on Example Radio', date: '2024-11-01' }], sent: 1, received: 1 }],
  templates: { existing_touring: { subject: 'Support for [Artist]?', body: 'Hiya [Name]! Fancy us for [Artist]?' }, press_new: { subject: 'New one: [Title]', body: 'Hiya [Name|there] — [Title] is out [ReleaseDate].' }, bogus: { body: 'x' } },
  house_style: { notes: 'Short, warm, exclamation marks.', sign_off: 'Cheers,\nViruette', phrases: ['Let us know!'] },
};

test('import: dry run changes nothing; real import matches domains and only marks two-way contacts familiar', () => {
  const before = all('SELECT count(*) n FROM contacts')[0].n;
  const dry = importData(IMPORT, { dry: true });
  assert.equal(dry.dry, true); assert.equal(dry.correspondence, 4);
  assert.equal(all('SELECT count(*) n FROM contacts')[0].n, before);
  assert.equal(all('SELECT count(*) n FROM correspondence')[0].n, 0);
  assert.equal(listImports().length, 0);

  const r = importData(IMPORT);
  assert.equal(r.correspondence, 4); assert.ok(r.skipped.some(s => /not-an-address/.test(s))); assert.ok(r.skipped.some(s => /bogus/.test(s)));
  const sam = get("SELECT * FROM contacts WHERE email = 'booker@crystalballroomboston.com'");
  assert.deepEqual(sam.venue_slugs, ['crystal-ballroom'], 'matched by venue website domain');
  assert.equal(sam.relationship, 'some', 'two-way correspondence');
  assert.equal(get("SELECT relationship FROM contacts WHERE email = 'one.way@massconcerts.com'").relationship, 'none', 'one-way pitches are not familiarity');
  assert.equal(get("SELECT * FROM contacts WHERE email = 'someone@gmail.com'"), undefined, 'personal address with no venue named is not made a booking contact');
  assert.ok(get("SELECT id FROM press_contacts WHERE email = 'writer@example-blog.test'"));
  assert.equal(get("SELECT outlet FROM press_contacts WHERE email = 'morgan@example-radio.test'").outlet, 'Example Radio');
  assert.equal(getSetting('outreach_templates').existing_touring.subject, 'Support for [Artist]?');
  assert.equal(getSetting('house_style').sign_off, 'Cheers,\nViruette');
  const vi = venueIntel('crystal-ballroom');
  assert.ok(vi.history.some(h => h.type === 'email' && /3 received/.test(h.what)));
  assert.equal(vi.relationship.level, 'known');

  undoImport(r.id);
  assert.equal(get("SELECT * FROM contacts WHERE email = 'booker@crystalballroomboston.com'"), undefined);
  assert.equal(all('SELECT count(*) n FROM correspondence')[0].n, 0);
  assert.equal(getSetting('outreach_templates').existing_touring, undefined, 'templates restored');
  assert.ok(listImports()[0].undone);
  assert.throws(() => importData({ format: 'other' }), e => e.status === 400);
});

test('press API: release → draft → log, and exports', () => {
  const m = match('POST', '/api/press/releases');
  const { id } = m.fn({ params: m.params, body: { text: RELEASE }, q: new URLSearchParams() });
  const c = match('POST', '/api/press/contacts').fn({ params: {}, body: { name: 'Alex Example', email: 'alex@example.test', outlet: 'Example Weekly' }, q: new URLSearchParams() });
  const dm = match('GET', `/api/press/releases/${id}/draft`);
  const d = dm.fn({ params: dm.params, q: new URLSearchParams({ contact_id: String(c.id) }), body: {} });
  assert.match(d.body, /Example Weekly/);
  const ov = match('GET', '/api/press').fn({ params: {}, q: new URLSearchParams(), body: {} });
  assert.ok(ov.contacts.length >= 1 && ov.releases.length >= 1 && ov.templates.length >= 5);
  for (const k of ['press_contacts', 'press_outreach']) { const e = match('GET', `/api/export/${k}.csv`); assert.match(e.fn({ params: e.params, q: new URLSearchParams(), body: {} }).type, /csv/); }
  assert.throws(() => match('POST', '/api/press/contacts').fn({ params: {}, body: { email: 'alex@example.test' }, q: new URLSearchParams() }), e => e.status === 409);
});

test('press contact rating: reach, genre fit, stature and history, all explained', async () => {
  const { rateContact, knownCoverage } = await import('../server/press.js');
  const base = { active: 1, sent: 0, received: 0, coverage: [], tags: [] };
  const local = rateContact({ ...base, outlet: 'Example Local Zine', reach: 'local', beat: 'Boston post-punk and indie rock' });
  const major = rateContact({ ...base, outlet: 'Example Global Mag', reach: 'major', beat: 'pop and hip hop' });
  assert.ok(local.parts.fit > major.parts.fit, 'post-punk fits better than pop/hip hop');
  assert.ok(local.parts.stature > major.parts.stature, 'a local outlet is more realistic than a major one');
  assert.ok(local.score > major.score);
  const unknown = rateContact({ ...base, outlet: 'Mystery Blog' });
  assert.ok(unknown.provisional && unknown.stars <= 3 && unknown.reasons.some(r => /Reach not set/.test(r)));
  const replied = rateContact({ ...base, outlet: 'Example Local Zine', reach: 'local', beat: 'post-punk', received: 2, sent: 3 });
  const ignored = rateContact({ ...base, outlet: 'Example Local Zine', reach: 'local', beat: 'post-punk', sent: 4 });
  assert.ok(replied.score > ignored.score && ignored.reasons.some(r => /no reply/.test(r)));
  // Outlets that covered the band (from the profile's verified press quotes) count as having featured Viruette.
  const cov = knownCoverage()[0];
  if (cov) { const f = rateContact({ ...base, outlet: cov.outlet, reach: 'local', beat: 'indie' }); assert.ok(f.featured && f.parts.history === 100); }
  const mine = rateContact({ ...base, outlet: 'X', reach: 'niche', beat: 'indie', stars_override: 5 });
  assert.equal(mine.stars, 5); assert.ok(mine.override && /computed/.test(mine.reasons[0]));
});
