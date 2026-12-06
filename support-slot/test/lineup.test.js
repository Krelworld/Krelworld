import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTitle, extractLineup, splitNames, classifyKind } from '../server/lineup.js';

const names = lu => lu.performers.map(p => [p.name, p.role]);

test('comma list: first act headlines, the rest support', () => {
  assert.deepEqual(names(extractLineup({ title: 'Himalayas, Slow Fiction, Glass Harbor' })), [['Himalayas', 'headliner'], ['Slow Fiction', 'support'], ['Glass Harbor', 'support']]);
});
test('"+" means co-headliners', () => {
  const r = names(extractLineup({ title: 'Pom Poko + Viruette' }));
  assert.equal(r.length, 2); assert.ok(r.every(([, role]) => role === 'co_headliner'));
});
test('slash inside a band name is not a split', () => {
  assert.deepEqual(names(extractLineup({ title: 'AC/DC' })), [['AC/DC', 'headliner']]);
});
test('"&" and "and" never split a name', () => {
  assert.deepEqual(splitNames('Florence and the Machine'), ['Florence and the Machine']);
  assert.deepEqual(splitNames('Simon & Garfunkel'), ['Simon & Garfunkel']);
});
test('"with support from" prose is read', () => {
  const lu = extractLineup({ title: 'Big Special', text: 'Big Special with support from Today Junior' });
  assert.deepEqual(names(lu), [['Big Special', 'headliner'], ['Today Junior', 'support']]);
});
test('support TBA is detected', () => {
  assert.equal(extractLineup({ title: 'Gurriers w/ support TBA' }).supportTBA, true);
});
test('non-music events are recognised', () => {
  assert.equal(classifyKind('Comedy Bakery: stand-up night'), 'non_music');
  assert.equal(classifyKind('Himalayas'), 'music');
});

test('titles seen in live listings: "An Evening With", tour names after a colon, "plus", storytelling nights', () => {
  assert.deepEqual(names(extractLineup({ title: 'An Evening With Möstly Maiden' })), [['Möstly Maiden', 'headliner']]);
  const k = extractLineup({ title: 'Katherine Li: I love you, or whatever Tour' });
  assert.deepEqual(names(k), [['Katherine Li', 'headliner']]);
  assert.equal(k.tour, 'I love you, or whatever Tour');
  assert.deepEqual(names(extractLineup({ title: 'MILLINGTON PLUS SUCKERPUNCH!' })), [['MILLINGTON', 'headliner'], ['SUCKERPUNCH!', 'support']]);
  assert.equal(classifyKind('The Moth: Boston StorySLAM'), 'non_music');
  assert.equal(classifyKind('Improv Comedy Night'), 'non_music');
  // Unchanged: a colon tour name with no comma, and "with" bills.
  assert.deepEqual(names(extractLineup({ title: 'Glass Harbor: The Long Way Tour' })), [['Glass Harbor', 'headliner']]);
  assert.deepEqual(names(extractLineup({ title: 'Pale Ribbons with Static Oranges' })), [['Pale Ribbons', 'headliner'], ['Static Oranges', 'support']]);
});

test('more live titles: "w/" with no space, quoted show titles, age limits, kids tribute shows', () => {
  assert.deepEqual(names(extractLineup({ title: 'BLOWW w/Astral Bitch / Pink Slip / Evan Greer' })).map(x => x[0]), ['BLOWW', 'Astral Bitch', 'Pink Slip', 'Evan Greer']);
  const t = extractLineup({ title: 'Thao "Show Me" (18+)' });
  assert.deepEqual(names(t), [['Thao', 'headliner']]);
  assert.deepEqual(t.performers[0].aliases, []);
  assert.equal(classifyKind('The Rock & Roll Playhouse Plays Music of The Beatles for Kids'), 'tribute');
});

test('prose after "special guests" is not read as act names', () => {
  const r = extractLineup({ title: "Let's Rock Cancer!", text: 'Muck & the Mires and special guests Proceeds from this all ages event benefit the Cancer Care Access Program, which aims to reduce disparities in cancer outcomes.' });
  assert.ok(!r.performers.some(p => /which aims|proceeds/i.test(p.name)), JSON.stringify(r.performers.map(p => p.name)));
  const ok = extractLineup({ title: 'Pale Ribbons', text: 'Doors 7pm. With support from Static Oranges and Hollow Orchard.' });
  assert.deepEqual(ok.performers.map(p => p.name), ['Pale Ribbons', 'Static Oranges', 'Hollow Orchard']);
});

test('connectors left on names are dropped, and a headliner field can hold a "w/" bill', () => {
  assert.deepEqual(names(extractLineup({ title: 'x', headliners: ['Glass Harbor w/ Static Oranges'], supports: ['and Hollow Orchard', 'ft. Pale Ribbons'] })),
    [['Glass Harbor', 'headliner'], ['Hollow Orchard', 'support'], ['Pale Ribbons', 'support'], ['Static Oranges', 'support']]);
});
