import test from 'node:test';
import assert from 'node:assert/strict';
import { freshDb, makeEvent } from './helpers.js';
import { venueIntel, addLog, introDraft, epk, epkText, epkHtml, relationshipFollowUps } from '../server/relations.js';
import { get, run, insert, getSetting, setSetting } from '../server/db.js';
import { draft, routeMain } from '../server/outreach.js';
import { evaluate } from '../server/pipeline.js';
import { todayBoston, addDays } from '../server/util.js';

freshDb();
// Fictional acts only (demonstration data).

test('venue page lists booking contacts and an honest public route; no relationship is assumed', () => {
  const d = venueIntel('the-sinclair');
  assert.equal(d.relationship.level, 'none');
  assert.ok(d.contacts.some(c => c.role === 'talent_buyer'));
  assert.ok(!d.contacts.some(c => ['private_events', 'venue_rental'].includes(c.role)));
  assert.ok(d.approaches.some(a => /public booking route/.test(a.text)));
  assert.ok(!d.approaches.some(a => a.strength === 'strong'));
});

test('logging contact suggests a follow-up, and a later entry closes it', () => {
  const c = venueIntel('the-sinclair').contacts.find(x => x.role === 'talent_buyer');
  assert.throws(() => addLog('the-sinclair', { contact_id: c.id, kinds: [] }), e => e.status === 400);
  const date = addDays(todayBoston(), -50);
  const id = addLog('the-sinclair', { contact_id: c.id, kinds: ['intro', 'record', 'future'], date });
  assert.equal(get('SELECT follow_up_at FROM contact_log WHERE id = ?', id).follow_up_at, addDays(date, 42));
  assert.ok(relationshipFollowUps().some(l => l.id === id));
  addLog('the-sinclair', { contact_id: c.id, kinds: ['reply'], summary: 'Thanks — keep us posted', date: todayBoston() });
  assert.equal(get('SELECT follow_up_at FROM contact_log WHERE id = ?', id).follow_up_at, null);
  assert.equal(venueIntel('the-sinclair').relationship.level, 'started');
});

test('familiarity is only recorded when the band says so', () => {
  const c = venueIntel('the-sinclair').contacts.find(x => x.role === 'talent_buyer');
  addLog('the-sinclair', { contact_id: c.id, kinds: ['meeting'] });
  assert.equal(get('SELECT relationship FROM contacts WHERE id = ?', c.id).relationship, 'none');
  addLog('the-sinclair', { contact_id: c.id, kinds: ['meeting'], familiar: true });
  assert.equal(get('SELECT relationship FROM contacts WHERE id = ?', c.id).relationship, 'some');
  const d = venueIntel('the-sinclair');
  assert.equal(d.relationship.level, 'known');
  assert.match(d.approaches[0].text, /know Viruette/);
});

test('introduction drafts keep missing facts visible and never appear as show templates', () => {
  const d = introDraft('brighton-music-hall');
  assert.match(d.body, /future support slots at Brighton Music Hall/);
  assert.match(d.body, /\[EPK\]/);
  assert.ok(d.notes.some(n => /EPK/.test(n)));
  assert.ok(d.notes.some(n => /phone/.test(n)), 'phone-only public route is named');
  setSetting('profile', { ...getSetting('profile'), epk_url: 'https://example.com/epk' });
  assert.match(introDraft('brighton-music-hall').body, /EPK: https:\/\/example\.com\/epk/);
  const id = makeEvent({ venue: 'the-rockwell', promoter: 'get-to-the-gig', performers: [{ name: 'Glass Harbor', locality: 'touring' }] });
  evaluate(id); const e = get('SELECT * FROM events WHERE id = ?', id);
  const show = draft(e, e.eligibility, routeMain(e), 'main', { template: 'venue_intro' });
  assert.notEqual(show.template, 'venue_intro');
  assert.ok(!show.options.some(o => o.key.startsWith('venue_')));
});

test('mini-EPK uses verified facts only and lists what it left out', () => {
  const e = epk();
  assert.ok(e.bio.length > 20);
  assert.ok(e.supports.every(s => s.headliner));
  assert.ok(e.left_out.some(l => /not verified/.test(l)) || !get("SELECT 1 FROM performances WHERE viruette_role = 'support' AND verified = 0"));
  assert.equal(e.draw, null);
  assert.ok(e.left_out.some(l => /Ticket draw/.test(l)));
  assert.match(epkText(e), /^VIRUETTE/);
  run("UPDATE performances SET headliner = '<script>x</script>' WHERE id = (SELECT id FROM performances WHERE viruette_role = 'support' AND verified = 1 LIMIT 1)");
  const html = epkHtml();
  assert.ok(!html.includes('<script>x'), 'profile text is escaped');
  assert.match(html, /^<!DOCTYPE html>/);
});
