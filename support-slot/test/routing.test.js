import test from 'node:test';
import assert from 'node:assert/strict';
import { freshDb } from './helpers.js';
import { routeMain } from '../server/outreach.js';
import { all } from '../server/db.js';

freshDb();

test('G2G show at Crystal Ballroom routes to Jordan Prange', () => {
  const r = routeMain({ promoter_slug: 'get-to-the-gig', venue_slug: 'crystal-ballroom' });
  assert.equal(r.primary.name, 'Jordan Prange'); assert.equal(r.primary.email, 'jordan@get2thegigbos.com');
});
test('G2G show elsewhere routes to Annabeth Kelly', () => {
  for (const v of ['the-rockwell', 'sonia', 'middle-east-upstairs']) {
    const r = routeMain({ promoter_slug: 'get-to-the-gig', venue_slug: v });
    assert.equal(r.primary.name, 'Annabeth Kelly'); assert.equal(r.primary.email, 'annabeth@get2thegigbos.com');
  }
});
test('Alex Pickert is never suggested', () => {
  for (const v of ['crystal-ballroom', 'the-rockwell', null]) {
    const r = routeMain({ promoter_slug: 'get-to-the-gig', venue_slug: v });
    assert.ok(![r.primary, ...r.alternatives].some(c => /pickert/i.test(c?.name || '')));
  }
  assert.ok(all("SELECT * FROM contacts WHERE name LIKE '%Pickert%'").every(c => !c.active || c.status === 'historic'));
});
test('a Crystal Ballroom show without a G2G promoter does not go to Jordan', () => {
  const r = routeMain({ promoter_slug: null, venue_slug: 'crystal-ballroom' });
  assert.notEqual(r.primary?.name, 'Jordan Prange');
  assert.ok(r.why.some(w => /promoter not yet identified/i.test(w)));
});
test('no contact email is invented: every active email has a source or came from the band', () => {
  for (const c of all('SELECT * FROM contacts WHERE active = 1 AND email IS NOT NULL'))
    assert.ok(c.source_url || c.status === 'user_supplied', `${c.name} has no provenance`);
});
