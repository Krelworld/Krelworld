import test from 'node:test';
import assert from 'node:assert/strict';
import { freshDb, makeEvent, future } from './helpers.js';
import { routeMain, chooseTemplate, draft, fill, outreachConflicts, pipelineMaintenance, gmailLinks } from '../server/outreach.js';
import { get, run, insert, now, setSetting, PIPELINE } from '../server/db.js';
import { evaluate } from '../server/pipeline.js';
import { match } from '../server/api.js';
import { todayBoston, addDays } from '../server/util.js';

freshDb();

// Fictional acts only (demonstration data).
const ev = id => get('SELECT * FROM events WHERE id = ?', id);
const call = (method, path, body = {}, q = new URLSearchParams()) => { const m = match(method, path); return m.fn({ params: m.params, body, q }); };

test('pipeline has the 14 stages from the brief', () => {
  assert.equal(PIPELINE.length, 14);
  assert.deepEqual(PIPELINE.slice(0, 4), ['discovered', 'investigating', 'shortlisted', 'ready']);
});

test('known promoter + touring headliner → existing-promoter touring template', () => {
  const id = makeEvent({ venue: 'the-rockwell', promoter: 'get-to-the-gig', performers: [{ name: 'Glass Harbor', locality: 'touring', country: 'US' }] });
  evaluate(id); const e = ev(id);
  const route = routeMain(e);
  assert.equal(route.primary.name, 'Annabeth Kelly');
  const t = chooseTemplate(e, e.eligibility, route, 'main');
  assert.equal(t.key, 'existing_touring');
  const d = draft(e, e.eligibility, route, 'main');
  assert.match(d.body, /^Hey Annabeth!/);
  assert.match(d.body, /Saw you've got Glass Harbor coming up at The Rockwell on \w+day, \w+ \d+\./);
  assert.ok(!/\[(Artist|Venue|Date)\]/.test(d.body));
});

test('known promoter + British touring act → British template with month', () => {
  const id = makeEvent({ venue: 'the-rockwell', promoter: 'get-to-the-gig', performers: [{ name: 'Pale Ribbons', locality: 'touring', country: 'GB' }] });
  evaluate(id); const e = ev(id);
  const d = draft(e, e.eligibility, routeMain(e), 'main');
  assert.equal(d.template, 'british_touring');
  assert.match(d.body, /coming over from the UK in \w+\./);
});

test('known promoter + local bill → local-bill template naming the acts', () => {
  const id = makeEvent({ venue: 'the-rockwell', promoter: 'get-to-the-gig', performers: [{ name: 'Static Oranges', locality: 'local' }, { name: 'Glass Harbor', locality: 'local' }] });
  evaluate(id); const e = ev(id);
  const d = draft(e, e.eligibility, routeMain(e), 'main');
  assert.equal(d.template, 'existing_local');
  assert.match(d.body, /the Static Oranges and Glass Harbor show at The Rockwell/);
});

test('no recorded relationship → unfamiliar-promoter template with record link', () => {
  const id = makeEvent({ venue: 'the-rockwell', performers: [{ name: 'Glass Harbor', locality: 'touring' }] });
  evaluate(id); const e = ev(id);
  const route = { primary: { name: 'Booking Team', role: 'org_route', email: 'x@example.com' }, alternatives: [], why: [] };
  const d = draft(e, e.eligibility, route, 'main');
  assert.equal(d.template, 'unfamiliar_local');
  assert.match(d.body, /I'm with Viruette/);
  assert.match(d.body, /\[Name\]/, 'generic inbox keeps a visible [Name] placeholder');
  assert.ok(d.notes.some(n => /\[Name\]/.test(n)));
  assert.match(d.body, /Here's our latest record: https:\/\//);
});

test('fandom is never claimed unless confirmed', () => {
  assert.equal(fill('{{fan:We are big fans and would love|We would love}} it', {}, false), 'We would love it');
  assert.equal(fill('{{fan:We are big fans and would love|We would love}} it', {}, true), 'We are big fans and would love it');
  const id = makeEvent({ venue: 'paradise', performers: [{ name: 'Pale Ribbons', locality: 'touring', country: 'GB' }] });
  evaluate(id); const e = ev(id);
  const route = { primary: { name: 'Sam Agent', role: 'agent', email: 'sam@example.com' } };
  const plain = draft(e, e.eligibility, route, 'moonshot');
  assert.equal(plain.template, 'moonshot');
  assert.ok(!/big fans/.test(plain.body));
  assert.match(plain.body, /We'd love to be considered/);
  assert.match(draft(e, e.eligibility, route, 'moonshot', { fan: true }).body, /We're big fans of what they're doing/);
});

test('template can be chosen manually and edited templates are used', () => {
  const id = makeEvent({ venue: 'the-rockwell', promoter: 'get-to-the-gig', performers: [{ name: 'Glass Harbor', locality: 'touring' }] });
  evaluate(id); const e = ev(id);
  const d = draft(e, e.eligibility, routeMain(e), 'main', { template: 'unfamiliar_local' });
  assert.equal(d.template, 'unfamiliar_local'); assert.equal(d.template_auto, 'existing_touring');
  call('PUT', '/api/templates/existing_touring', { body: 'Yo [Name], [Artist]?' });
  assert.equal(draft(e, e.eligibility, routeMain(e), 'main').body, 'Yo Annabeth, Glass Harbor?');
  call('PUT', '/api/templates/existing_touring', { reset: true });
  assert.match(draft(e, e.eligibility, routeMain(e), 'main').body, /^Hey Annabeth!/);
});

test('Gmail links: recipient-only omits the body; long drafts are flagged', () => {
  const l = gmailLinks({ to: 'a@example.com', subject: 'S', body: 'x'.repeat(3000) });
  assert.ok(!l.gmail_recipient.includes('body='));
  assert.ok(l.gmail.includes('body='));
  assert.equal(l.gmail_long, true);
});

test('duplicate outreach is blocked until confirmed; opening a draft records nothing', () => {
  const id = makeEvent({ venue: 'the-rockwell', promoter: 'get-to-the-gig', performers: [{ name: 'Glass Harbor', locality: 'touring' }] });
  evaluate(id);
  call('GET', `/api/events/${id}`);
  assert.equal(get('SELECT count(*) n FROM outreach WHERE event_id = ?', id).n, 0);
  assert.equal(ev(id).pipeline, 'discovered');
  call('POST', `/api/events/${id}/outreach`, { to_name: 'Annabeth Kelly', to_email: 'annabeth@get2thegigbos.com' });
  assert.equal(ev(id).pipeline, 'contacted');
  assert.equal(outreachConflicts(id).filter(c => c.level === 'block').length, 1);
  assert.throws(() => call('POST', `/api/events/${id}/outreach`, { to_name: 'Jordan Prange' }), e => e.status === 409);
  call('POST', `/api/events/${id}/outreach`, { to_name: 'Jordan Prange', confirm_duplicate: true });
  assert.equal(get('SELECT count(*) n FROM outreach WHERE event_id = ?', id).n, 2);
});

test('follow-up timing: contacted → awaiting → follow-up due, never auto "no response"', () => {
  setSetting('follow_up_days', 5);
  const id = makeEvent({ venue: 'the-rockwell', performers: [{ name: 'Static Oranges', locality: 'touring' }] });
  call('POST', `/api/events/${id}/outreach`, { to_name: 'Someone' });
  const o = get('SELECT * FROM outreach WHERE event_id = ?', id);
  assert.equal(o.follow_up_at, addDays(todayBoston(), 5));
  run('UPDATE outreach SET sent_at = ?, follow_up_at = ? WHERE id = ?', new Date(Date.now() - 6 * 864e5).toISOString(), addDays(todayBoston(), -1), o.id);
  pipelineMaintenance();
  assert.equal(ev(id).pipeline, 'follow_up_due');
  call('PATCH', `/api/outreach/${o.id}`, { follow_up_sent: true });
  assert.equal(ev(id).pipeline, 'awaiting');
  assert.equal(get('SELECT follow_up_count FROM outreach WHERE id = ?', o.id).follow_up_count, 1);
  pipelineMaintenance();
  assert.equal(ev(id).pipeline, 'awaiting');
  call('PATCH', `/api/outreach/${o.id}`, { status: 'replied', response: 'Maybe — will confirm next week' });
  assert.equal(ev(id).pipeline, 'in_discussion');
  call('PATCH', `/api/outreach/${o.id}`, { status: 'declined', outcome: 'Support already booked' });
  assert.equal(ev(id).pipeline, 'rejected');
});

test('legacy pipeline values are migrated', async () => {
  const { useDb } = await import('../server/db.js');
  const id = makeEvent({ venue: 'the-rockwell', performers: [{ name: 'Glass Harbor' }] });
  run("UPDATE events SET pipeline = 'replied' WHERE id = ?", id);
  const { db } = await import('../server/db.js');
  useDb(db());
  assert.equal(ev(id).pipeline, 'in_discussion');
});

test('Main list shows eligible shows only by default', () => {
  const r = call('GET', '/api/events', {}, new URLSearchParams('list=main'));
  assert.ok(r.items.every(e => e.eligibility === 'eligible'));
  const both = call('GET', '/api/events', {}, new URLSearchParams('list=main&status=eligible,investigate'));
  assert.ok(both.total >= r.total);
});
