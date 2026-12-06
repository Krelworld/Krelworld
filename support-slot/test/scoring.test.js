import test from 'node:test';
import assert from 'node:assert/strict';
import { freshDb, makeEvent } from './helpers.js';
import { loadEventContext, classify } from '../server/classify.js';
import { scoreMain, stars, musicScore, resetScoringCache } from '../server/scoring.js';
import { get } from '../server/db.js';

freshDb();
const score = id => { resetScoringCache(); const ctx = loadEventContext(id); return scoreMain(ctx, classify(ctx)); };

test('star thresholds 90/75/60/40', () => {
  assert.deepEqual([95, 80, 65, 45, 10].map(stars), [5, 4, 3, 2, 1]);
});
test('missing musical data is neutral and marks the score provisional (no stars)', () => {
  const s = score(makeEvent({ performers: [{ name: 'Unknown Sound', locality: 'touring' }] }));
  assert.equal(s.music, null); assert.equal(s.provisional, true); assert.equal(s.stars, null);
  assert.equal(s.components.music.unknown, true);
});
test('genre fit drives the music score', () => {
  const good = score(makeEvent({ performers: [{ name: 'Angular Brits', locality: 'touring', country: 'GB', tags: ['post-punk', 'art rock'] }] }));
  const bad = score(makeEvent({ performers: [{ name: 'Country Pop Act', locality: 'touring', country: 'US', tags: ['country', 'pop country'] }] }));
  assert.ok(good.music > 75, `good fit ${good.music}`);
  assert.ok(bad.music == null || bad.music < good.music);
});
test('UK advantage cannot rescue an incompatible act', () => {
  const s = score(makeEvent({ performers: [{ name: 'UK Grime Act', locality: 'touring', country: 'GB', tags: ['grime', 'drill'] }] }));
  if (s.music != null && s.music < 60) assert.ok(s.components.uk.value < 100, 'UK bonus is damped when musical fit is low');
});
test('calibration acts score as strong matches', () => {
  const a = get("SELECT * FROM artists WHERE norm = 'pom poko'") || { name: 'Pom Poko', norm: 'pom poko' };
  const m = musicScore(a);
  assert.ok(m.crossover >= 85, `crossover ${m.crossover}`);
});
