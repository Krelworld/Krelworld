// Get To The Gig Boston — their public gig calendar (get2thegigbos.com/home) is an Elfsight
// Event Calendar widget. The widget's public boot endpoint serves the same event data every
// visitor's browser downloads, including the full lineup text, venue, artwork and ticket link.
import { fetchJson, fetchText } from '../http.js';
import { htmlToLines, todayBoston } from '../util.js';
import { extractLineup, detectStatus, classifyKind } from '../lineup.js';

const PAGE = 'https://www.get2thegigbos.com/home';
const FALLBACK_WIDGET = '4e09de31-e966-4802-8dbe-53cecc8533ca';

export default {
  id: 'g2g',
  name: 'Get To The Gig Boston (gig calendar)',
  kind: 'promoter calendar',
  homepage: PAGE,
  promoter: 'get-to-the-gig',
  async fetch() {
    let widget = FALLBACK_WIDGET;
    try {
      const html = await fetchText(PAGE);
      const m = html.match(/elfsight-app-([0-9a-f-]{36})/);
      if (m) widget = m[1];
    } catch { /* use known widget id */ }
    const url = `https://core.service.elfsight.com/p/boot/?page=${encodeURIComponent(PAGE)}&w=${widget}`;
    const data = await fetchJson(url, { headers: { Referer: PAGE } });
    return parse(data);
  },
};

export function parse(data) {
  const w = Object.values(data?.data?.widgets || {})[0]?.data?.settings;
  if (!w) throw new Error('Unexpected Elfsight payload shape');
  const locs = Object.fromEntries((w.locations || []).map(l => [l.id, l.name]));
  const today = todayBoston();
  const out = [];
  for (const e of w.events || []) {
    const date = e.start?.date; if (!date || date < today) continue;
    const lines = htmlToLines(e.description);
    const lu = extractLineup({ title: e.name, lines, source: 'Get To The Gig calendar' });
    const ticket = (e.actions || []).map(a => a?.link?.value).find(Boolean) || null;
    const venue = (e.location || []).map(id => locs[id]).filter(Boolean)[0] || null;
    out.push({
      source_event_id: e.id,
      url: ticket || PAGE,
      title: e.name.replace(/^sold out:\s*/i, ''),
      venue_raw: venue,
      date, time: e.start?.time || null,
      lineup: lu,
      lineup_text: lines.join('\n'),
      promoter_raw: 'Get To The Gig Boston',
      status: detectStatus(e.name) || detectStatus(lines.join(' ')) || 'scheduled',
      image: e.coverImage?.url || e.images?.[0]?.url || null,
      ticket_url: ticket,
      kind: classifyKind(`${e.name} ${lines.join(' ')}`),
      extra: { tags: (e.tags || []).map(t => t.tagName) },
    });
  }
  return out;
}
