import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { freshDb, makeEvent } from './helpers.js';
import { diagnose } from '../server/sources/index.js';
import { toCsv, exportCsv, backupDb } from '../server/export.js';
import { match } from '../server/api.js';

freshDb();
// Fictional data only.
const run = (ok, items, message = null) => ({ ok, items, message, started_at: new Date().toISOString() });

test('source diagnosis tells apart empty, layout change, blocked and failed', () => {
  assert.equal(diagnose([]).state, 'never');
  assert.equal(diagnose([run(1, 40), run(1, 42)]).state, 'ok');
  assert.equal(diagnose([run(1, 0)]).state, 'empty', 'no history: nothing listed is not an error');
  const layout = diagnose([run(1, 0), run(1, 38), run(1, 41), run(1, 40)]);
  assert.equal(layout.state, 'layout'); assert.ok(layout.attention); assert.equal(layout.typical, 40);
  assert.equal(diagnose([run(1, 5), run(1, 40), run(1, 41), run(1, 39)]).state, 'layout', 'sharp drop');
  const b1 = diagnose([run(0, 0, 'Blocked: bot check'), run(1, 30)]);
  assert.equal(b1.state, 'blocked'); assert.equal(b1.attention, false, 'one refusal is not yet an alarm');
  assert.equal(diagnose([run(0, 0, 'Blocked: bot check'), run(0, 0, 'Blocked: bot check'), run(1, 30)]).attention, true);
  const f = diagnose([run(0, 0, 'ECONNRESET'), run(0, 0, 'timeout'), run(0, 0, 'timeout'), run(1, 30)]);
  assert.equal(f.state, 'failed'); assert.equal(f.consecutive_failures, 3); assert.ok(f.attention);
});

test('CSV escapes quotes and neutralises spreadsheet formulas', () => {
  const csv = toCsv([{ a: '=HYPERLINK("http://x")', b: 'Say "hi", ok', c: '+1' }], [['A', 'a'], ['B', 'b'], ['C', 'c']]);
  assert.match(csv, /"'=HYPERLINK\(""http:\/\/x""\)"/);
  assert.match(csv, /"Say ""hi"", ok"/);
  assert.match(csv, /,'\+1\r\n$/);
});

test('every export downloads as CSV', () => {
  makeEvent({ venue: 'the-rockwell', performers: [{ name: 'Glass Harbor', locality: 'touring' }] });
  for (const k of ['events', 'artists', 'contacts', 'outreach', 'band_dates', 'contact_log']) {
    const m = match('GET', `/api/export/${k}.csv`); const r = m.fn({ params: m.params, q: new URLSearchParams(), body: {} });
    assert.match(r.type, /text\/csv/); assert.match(r.filename, new RegExp(`${k}-\\d{4}`));
  }
  assert.match(exportCsv('events').__raw, /Glass Harbor/);
  assert.throws(() => exportCsv('secrets'), e => e.status === 404);
});

test('backup is a complete, openable SQLite database', () => {
  const r = backupDb();
  const f = path.join(os.tmpdir(), `ss-test-${process.pid}.db`);
  fs.writeFileSync(f, r.__raw);
  const d = new DatabaseSync(f);
  assert.ok(d.prepare('SELECT count(*) n FROM venues').get().n > 5);
  d.close(); fs.rmSync(f, { force: true });
});
