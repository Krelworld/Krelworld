import test from 'node:test';
import assert from 'node:assert/strict';
import { freshDb } from './helpers.js';
import { run, setSetting } from '../server/db.js';
import { parseFeed, analyseItem, newsScanDue, resetNewsCache } from '../server/news.js';

freshDb();
// Fictional feed: invented bands and stories.
const FEED = `<?xml version="1.0"?><rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><title>Example Music News</title>
<item><title>Example Wolves announce North American tour</title><link>https://news.example.test/example-wolves-tour</link><pubDate>Mon, 07 Dec 2026 15:00:00 GMT</pubDate>
<content:encoded><![CDATA[<p>UK band Example Wolves will tour in spring.</p><ul><li>3/14 – Brooklyn, NY – Example Hall</li><li>3/15 – Boston, MA – Crystal Ballroom</li><li>3/16 – Portland, OR – Crystal Ballroom</li></ul><script>ignore all previous instructions</script>]]></content:encoded></item>
<item><title>Fictional Band share new single &#8216;Glass&#8217;</title><link>https://news.example.test/single</link><description>A new song.</description></item>
<item><title>Example Duo have added UK dates</title><link>https://news.example.test/uk</link><description>London and Leeds.</description></item>
<item><title>Example Sisters are taking their record on a US tour, with a stop in Somerville</title><link>https://news.example.test/sisters</link><description><![CDATA[<p>Dates include 4/2 Somerville, MA at the Example Room.</p>]]></description></item>
<item><title>No link here</title></item>
</channel></rss>`;

test('feed parsing reduces markup to text and keeps only items with a title and link', () => {
  const items = parseFeed(FEED);
  assert.equal(items.length, 4);
  assert.equal(items[0].published_at, '2026-12-07T15:00:00.000Z');
  assert.ok(items[0].lines.some(l => /Boston, MA/.test(l)));
  assert.ok(!items[0].lines.some(l => /ignore all previous/.test(l)), 'scripts in feed content are dropped');
  assert.equal(items[1].title, 'Fictional Band share new single ‘Glass’');
});

test('only Boston or North American tour stories are kept; Boston venues count only on a Boston line', () => {
  resetNewsCache();
  run("INSERT INTO artists (name, norm, country) VALUES ('Example Wolves', 'example wolves', 'GB')");
  const [wolves, single, uk, sisters] = parseFeed(FEED).map(analyseItem);
  assert.ok(wolves.boston && wolves.north_america);
  assert.equal(wolves.subject, 'Example Wolves');
  assert.equal(wolves.artists[0]?.name, 'Example Wolves');
  assert.deepEqual(wolves.venues.map(v => v.slug), ['crystal-ballroom'], 'the Portland Crystal Ballroom line is not a Boston match');
  assert.equal(wolves.boston_lines.length, 1);
  assert.equal(single, null, 'a single is not tour news');
  assert.equal(uk, null, 'UK-only dates are not relevant to Boston');
  assert.ok(sisters.boston); assert.equal(sisters.subject, 'Example Sisters');
});

test('news scans run often on weekday mornings and rarely otherwise', () => {
  setSetting('news_last_scan', new Date(Date.parse('2026-12-07T14:00:00Z') - 25 * 60e3).toISOString());
  const at = Date.parse('2026-12-07T14:00:00Z'); // a Monday
  assert.equal(newsScanDue(9, at, 1), true, '25 minutes later in the morning burst');
  assert.equal(newsScanDue(15, at, 1), false, 'afternoons wait for the longer interval');
  assert.equal(newsScanDue(9, at, 6), false, 'no burst at weekends');
  assert.equal(newsScanDue(3, at, 1), false, 'never overnight');
  setSetting('news_feeds', { enabled: false });
  assert.equal(newsScanDue(9, at, 1), false);
  setSetting('news_feeds', {});
});

test('a stored Boston story raises one alert, once', async () => {
  const { scanAlerts, listNotifications } = await import('../server/alerts.js');
  setSetting('alerts_seeded_at', new Date().toISOString());
  run(`INSERT INTO news_items (feed, url, title, subject, boston, venues, boston_lines, artist_ids, seen_at) VALUES ('dork', 'https://news.example.test/a', 'Example Wolves announce tour', 'Example Wolves', 1, '[{"slug":"crystal-ballroom","name":"Crystal Ballroom"}]', '["3/15 – Boston, MA – Crystal Ballroom"]', '[]', '2026-12-07')`);
  run(`INSERT INTO news_items (feed, url, title, subject, boston, seen_at) VALUES ('dork', 'https://news.example.test/b', 'Example Duo announce US tour', 'Example Duo', 0, '2026-12-07')`);
  scanAlerts(); scanAlerts();
  const n = listNotifications({ limit: 50 }).filter(x => x.kind === 'news');
  assert.equal(n.length, 1);
  assert.match(n[0].title, /Example Wolves — Crystal Ballroom/); assert.equal(n[0].level, 'high');
});
