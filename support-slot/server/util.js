// Shared text/date helpers.

export function stripDiacritics(s) {
  return s.normalize('NFKD').replace(/[̀-ͯ]/g, '');
}

// Canonical comparison key for artist / event names.
export function norm(s) {
  if (!s) return '';
  return stripDiacritics(String(s))
    .toLowerCase()
    .replace(/&amp;/g, '&')
    .replace(/[’'`"“”]/g, '')
    .replace(/\s*&\s*/g, ' and ')
    .replace(/^the\s+/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function tokens(s) { return new Set(norm(s).split(' ').filter(t => t.length > 1 && !STOP.has(t))); }
const STOP = new Set(['and', 'the', 'with', 'w', 'live', 'presents', 'tour', 'night', 'show', 'special', 'guest', 'guests', 'feat', 'ft', 'of', 'in', 'at', 'a', 'an']);

export function jaccard(a, b) {
  const A = a instanceof Set ? a : tokens(a), B = b instanceof Set ? b : tokens(b);
  if (!A.size || !B.size) return 0;
  let i = 0; for (const t of A) if (B.has(t)) i++;
  return i / (A.size + B.size - i);
}

export function decodeEntities(s) {
  if (!s) return s;
  return s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&rsquo;|&lsquo;/g, "'").replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&ndash;/g, '–').replace(/&mdash;/g, '—').replace(/&hellip;/g, '…');
}

// HTML -> text preserving line breaks for block elements.
export function htmlToLines(html) {
  if (!html) return [];
  const t = decodeEntities(String(html)
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|tr|section|article)>/gi, '\n')
    .replace(/<[^>]+>/g, ''));
  return t.split(/\n+/).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

export function htmlToText(html) { return htmlToLines(html).join('\n'); }

// --- dates (America/New_York) -------------------------------------------
const TZ = 'America/New_York';
export function todayBoston(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
export function addMonths(ymd, n) {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + n, d));
  return dt.toISOString().slice(0, 10);
}
export function addDays(ymd, n) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
export function daysBetween(a, b) {
  const pa = Date.UTC(...a.split('-').map((x, i) => i === 1 ? +x - 1 : +x));
  const pb = Date.UTC(...b.split('-').map((x, i) => i === 1 ? +x - 1 : +x));
  return Math.round((pb - pa) / 86400000);
}

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
// Parse "Wed, Mar 10, 2027" / "March 10, 2027" / "12.6" (with reference year inference).
export function parseLooseDate(s, ref = todayBoston()) {
  if (!s) return null;
  s = String(s).trim();
  let m = s.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  // Drop clock times first: in "06 December 5:00 PM" the hour must not be read as the day.
  s = s.replace(/\b\d{1,2}:\d{2}(?::\d{2})?\s*(?:[ap]\.?m\.?)?/gi, ' ').replace(/\b\d{1,2}\s*[ap]\.?m\b\.?/gi, ' ').replace(/\s+/g, ' ').trim();
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s*(\d{4})?/);
  if (m && MONTHS[m[1].toLowerCase().slice(0, 4)] || (m && MONTHS[m[1].toLowerCase().slice(0, 3)])) {
    const mo = MONTHS[m[1].toLowerCase().slice(0, 4)] || MONTHS[m[1].toLowerCase().slice(0, 3)];
    return withYear(mo, +m[2], m[3] ? +m[3] : null, ref);
  }
  m = s.match(/(\d{1,2})\s+([A-Za-z]{3,9})\.?,?\s*(\d{4})?/);
  if (m && MONTHS[m[2].toLowerCase().slice(0, 3)]) return withYear(MONTHS[m[2].toLowerCase().slice(0, 3)], +m[1], m[3] ? +m[3] : null, ref);
  m = s.match(/^(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?$/);
  if (m) return withYear(+m[1], +m[2], m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : null, ref);
  return null;
}
function withYear(mo, d, y, ref) {
  if (!y) {
    const [ry, rm] = ref.split('-').map(Number);
    y = ry;
    if (mo < rm - 2) y = ry + 1; // listing calendars roll forward
  }
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function parseTime(s) {
  if (!s) return null;
  const m = String(s).match(/(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m/i);
  if (!m) { const h = String(s).match(/T(\d{2}):(\d{2})/); return h ? `${h[1]}:${h[2]}` : null; }
  let h = +m[1] % 12; if (m[3].toLowerCase() === 'p') h += 12;
  return `${String(h).padStart(2, '0')}:${m[2] || '00'}`;
}

export function slugify(s) { return norm(s).replace(/\s+/g, '-'); }

export function uniqBy(arr, fn) {
  const seen = new Set(); const out = [];
  for (const x of arr) { const k = fn(x); if (seen.has(k)) continue; seen.add(k); out.push(x); }
  return out;
}

export function clamp(x, lo = 0, hi = 100) { return Math.max(lo, Math.min(hi, x)); }
export const sleep = ms => new Promise(r => setTimeout(r, ms));
