// Lineup extraction from listing titles and descriptions.
// Produces performers with billing roles plus flags such as "support TBA".
// Deliberately conservative: anything that does not look like an act name is dropped,
// and every performer keeps the raw text it was derived from as evidence.

import { norm, decodeEntities } from './util.js';

const TBA_RE = /\b(support|openers?|special guests?|guests?|more|others?|local support|direct support|supporting acts?)\b[^.\n]{0,25}\b(tba|t\.b\.a\.?|tbd|to be announced|to be confirmed|tbc)\b|\b(tba|tbd)\b\s*(support|guests?)?$/i;
const NON_ACT_LINE = [
  /^\d{1,2}(:\d{2})?\s*(am|pm)\b/i, /\b(doors?|show)\s*(at|:)?\s*\d/i, /\b(all ages|21\+|18\+|ages \d+\+)\b/i,
  /tickets?\s+(on sale|available|at the door|here)/i, /\bon sale\b/i, /^\$\d/, /https?:\/\//i, /^presented by\b/i,
  /\bpresents?:?$/i, /^(get to the gig|crossroads|bowery|massconcerts|the middle east)\b.*present/i,
  /^benefit+ing\b/i, /^(free|rsvp|cover|admission)\b/i, /^(tickets|info|more info|buy tickets|get tickets)$/i,
  /^(sold out|cancelled|canceled|postponed|rescheduled|new date|moved to)\b/i, /^(with|w\/)$/i, /^\W+$/,
  /\b(standing room only|seated show|general admission)\b/i, /^(and|&)$/i,
];
const PAREN_NOTE = /^\d{1,2}\+$|\b(all ages|full band|solo|acoustic|dj set|record release|album release|ep release|single release|release show|live|reunion|farewell|tour|duo|trio|band|set|20\d\d|anniversary|performing|plays|in the round)\b/i;
const NON_MUSIC = /\b(trivia|comedy|comedian|stand[- ]?up|bellydance|belly dance|burlesque|drag (brunch|show|night)|karaoke|open mic|film|screening|movie|market|small mart|flea|ceilidh|book (launch|reading)|lecture|podcast|workshop|class|yoga|brunch|bingo|wrestling|craft|auction|private event|dance party|silent disco|game night|poetry|story ?slam|storytelling|the moth|improv|spelling bee|magic show)\b/i;
const TRIBUTE = /\b(tribute|tributes|plays (?:the )?music of|celebrating the music|a night of .* music|cover band|covers night)\b/i;
const DJ_NIGHT = /\b(dj night|dance night|\d0s night|emo night|emo nite|pop punk night|club night|rave|disco night|goth night|dance party)\b/i;
const FESTIVAL = /\b(fest(ival)?|day ?fest|full festival pass|showcase|battle of the bands|marathon)\b/i;

export function classifyKind(text) {
  const t = text || '';
  if (NON_MUSIC.test(t)) return 'non_music';
  if (TRIBUTE.test(t)) return 'tribute';
  if (DJ_NIGHT.test(t)) return 'dj';
  if (FESTIVAL.test(t)) return 'festival';
  return 'music';
}

export function detectStatus(text) {
  const t = text || '';
  if (/\b(cancell?ed)\b/i.test(t)) return 'cancelled';
  if (/\bpostponed\b/i.test(t)) return 'postponed';
  if (/\b(new date|rescheduled|moved to)\b/i.test(t)) return 'rescheduled';
  if (/\bsold out\b/i.test(t)) return 'sold_out';
  return null;
}

export function hasSupportTBA(text) { return TBA_RE.test(text || ''); }

// Extract "X presents" promoter attribution.
export function detectPresenter(text) {
  if (!text) return null;
  const m = String(text).match(/(^|\n|\.\s)\s*([A-Z0-9][\w&.'’ -]{2,50}?)\s+presents?\b:?/i);
  if (!m) return null;
  const p = m[2].trim();
  if (/^(the band|tour|we|this|who|and)$/i.test(p)) return null;
  return p;
}

export function isActLine(line) {
  const l = line.trim();
  if (l.length < 2 || l.length > 90) return false;
  if (NON_ACT_LINE.some(re => re.test(l))) return false;
  if (hasSupportTBA(l)) return false;
  if (l.split(/\s+/).length > 12) return false; // prose
  if (/[.!?]$/.test(l) && l.split(/\s+/).length > 5) return false;
  return true;
}

// Clean an individual act name and split off parenthetical notes/aliases.
export function cleanName(raw) {
  let name = decodeEntities(String(raw)).replace(/\s+/g, ' ').trim();
  const notes = []; const aliases = [];
  name = name.replace(/^(sold out|cancell?ed|postponed|new date|moved)\s*[:!-]\s*/i, '');
  name = name.replace(/\s*[-–—:]\s*(sold out|cancell?ed|postponed|new date|moved)!?\s*$/i, '');
  name = name.replace(/\*[^*]+\*/g, m => { notes.push(m.replace(/\*/g, '').trim()); return ''; });
  name = name.replace(/\(([^)]+)\)|\[([^\]]+)\]/g, (m, a, b) => {
    const inner = (a || b).trim();
    if (PAREN_NOTE.test(inner) || /^(us|usa|uk|ca|nz|au|ie|fr|de|se|no|jp|from .+)$/i.test(inner)) notes.push(inner);
    else aliases.push(inner);
    return '';
  });
  // 'Thao "Show Me"': a quoted title after the name is the show or record, not part of the act's name.
  name = name.replace(/\s+["“]([^"”]{2,60})["”]\s*$/, (m, q) => { notes.push(q); return ''; });
  // "Artist: The Something Tour" / "Artist - Tour Name" / "ARTIST: PIECES MINI-TOUR"
  let tour = null;
  const tm = name.match(/^(.+?)\s*(?::|\s[-–—]\s)\s*(.*\b(tour|tours|mini-tour|world tour|headline|anniversary|release|live|in concert|evening with|celebration)\b.*)$/i);
  if (tm) { name = tm[1]; tour = tm[2].trim(); }
  name = name.replace(/^(an evening with|a night with|evening with)\s+/i, '');
  // A connector left at the front by an upstream split ("ft. X", "and X", "w/ X") is not part of the name.
  name = name.replace(/^(?:ft\.?|feat\.?|featuring|and|with|w\/)\s+/i, '');
  if (/^or\s/.test(name)) name = '';
  name = name.replace(/\s*[-–—:]\s*$/, '').replace(/^[-–—:\s]+/, '').trim();
  return { name, notes, aliases, tour };
}

// Split a run of names joined by separators. "&" and "and" are never split (band names use them).
export function splitNames(s) {
  return String(s)
    .split(/\s+\/\s+|\s+\+\s+|\s*\|\s*|,\s+(?![^()]*\))|\s+x\s+(?=[A-Z])|\s*•\s*|\s*·\s*/)
    .map(x => x.trim()).filter(Boolean);
}

// Parse a headline title like "A w/ B, C" / "A + B" / "Presenter presents: A".
export function parseTitle(title) {
  let t = decodeEntities(String(title || '')).trim();
  const out = { headliners: [], supports: [], tour: null, presenter: null, supportTBA: false };
  const pm = t.match(/^(.*?)\s+presents?:?\s+(.+)$/i);
  if (pm && pm[1].split(/\s+/).length <= 6) { out.presenter = pm[1].trim(); t = pm[2]; }
  if (hasSupportTBA(t)) { out.supportTBA = true; t = t.replace(TBA_RE, '').replace(/\s*(w\/|with|\+)\s*$/i, ''); }
  // strip status prefixes
  t = t.replace(/^(sold out|cancell?ed|postponed)\s*[:!-]\s*/i, '');
  // "An Evening With X" is X alone, not "An Evening" supported by X.
  t = t.replace(/^(?:an evening with|a night with|evening with)\s+/i, '');
  // "Artist: I Love You, Or Whatever Tour" — the tour name is not a list of acts.
  const tm = t.match(/^(.+?)\s*(?::|\s[-–—]\s)\s*([^:]*\b(?:tour|tours|mini-tour)\b[^:]*)$/i);
  if (tm) { out.tour = tm[2].trim(); t = tm[1]; }
  const wm = t.split(/\s+(?:w\/\s*|(?:with special guests?|with guests?|with|featuring|feat\.?|ft\.?|plus)\s+)/i);
  const head = wm[0]; const rest = wm.slice(1).join(', ');
  if (/\s\+\s/.test(head) && !/,|\s\/\s|\//.test(head)) for (const n of splitNames(head)) out.headliners.push(n);
  else {
    let parts = head.split(/,\s+(?![^()]*\))/).map(x => x.trim()).filter(Boolean);
    parts = parts.flatMap(p => { const sl = p.split(/\s*\/\s*/); return sl.length > 1 && sl.every(x => x.trim().length >= 3) ? sl : [p]; });
    const first = parts.shift();
    if (first) for (const n of splitNames(first)) out.headliners.push(n);
    for (const p of parts) for (const n of splitNames(p)) out.supports.push(n);
  }
  if (rest) for (const n of splitNames(rest.replace(/\s+and\s+(?=[A-Z])/g, ', '))) out.supports.push(n);
  return out;
}

/**
 * Generic lineup extraction.
 * @param {object} p {title, lines[], headliners[], supports[], text}
 * @returns {{performers: Array<{name, role, order, aliases, notes, evidence}>, supportTBA, tour, presenter}}
 */
export function extractLineup({ title = '', lines = [], headliners = null, supports = null, text = '', source = '' }) {
  const performers = []; let tour = null; let presenter = null;
  const allText = [title, ...lines, text].join('\n');
  let supportTBA = hasSupportTBA(allText);

  const push = (raw, role, evidence) => {
    const c = cleanName(raw);
    if (!c.name || !isActLine(c.name)) return;
    if (c.tour && !tour) tour = c.tour;
    const k = norm(c.name);
    if (!k) return;
    const existing = performers.find(p => norm(p.name) === k);
    if (existing) return;
    performers.push({ name: c.name, role, order: performers.length, aliases: c.aliases, notes: c.notes, evidence: `${source ? source + ': ' : ''}${evidence}` });
  };

  if (headliners || supports) {
    // A headliner field can itself hold a bill: "X Pre Party w/ Y".
    const fieldSupports = [];
    const heads = (headliners || []).flatMap(h => { const [a, ...b] = String(h).split(/\s+(?:w\/\s*|with\s+)/i); fieldSupports.push(...b); return splitNames(a); });
    supports = [...(supports || []), ...fieldSupports];
    for (const h of heads) push(h, (heads.length > 1 ? 'co_headliner' : 'headliner'), `headliner field "${h}"`);
    for (const s of supports || []) push(s.replace(/^(feat\.?|featuring|with|w\/)\s+/i, ''), 'support', `supporting field "${s}"`);
  } else if (lines.length) {
    // Line-per-act descriptions (e.g. Get To The Gig): first act line = headliner(s), rest = support.
    let first = true;
    for (const raw of lines) {
      const line = raw.trim();
      if (/presents?:?$/i.test(line) || /^presented by/i.test(line)) { presenter = presenter || line.replace(/\s+presents?:?$/i, ''); continue; }
      const wsf = line.match(/^(?:with\s+)?(?:support from|supported by|support by|with support from|w\/|with special guests?|special guests?:?|with)\s+(.+)$/i);
      if (wsf) { for (const n of splitNames(wsf[1].replace(/\s+and\s+/g, ', '))) push(n, 'support', `"${line}"`); first = false; continue; }
      if (!isActLine(line)) continue;
      const names = splitNames(line);
      if (first) {
        for (const n of names) push(n, names.length > 1 ? 'co_headliner' : 'headliner', `"${line}"`);
        first = false;
      } else for (const n of names) push(n, 'support', `"${line}"`);
    }
    if (!performers.length && title) return extractLineup({ title, text, source });
  } else {
    const p = parseTitle(title);
    presenter = p.presenter; supportTBA = supportTBA || p.supportTBA; if (p.tour && !tour) tour = p.tour;
    for (const h of p.headliners) push(h, p.headliners.length > 1 ? 'co_headliner' : 'headliner', `title "${title}"`);
    for (const s of p.supports) push(s, 'support', `title "${title}"`);
  }
  // Text mentions like "with support from X and Y" anywhere in prose.
  const sm = text && text.match(/(?:with support from|support from|supported by|special guests?:?)\s+([^\n]{2,120})/i);
  if (sm && !hasSupportTBA(sm[0])) {
    const list = sm[1].replace(/(?<![A-Z])\.\s.*$/, '').replace(/[!.]$/, m => /[A-Z]\.$/.test(sm[1].trim()) ? m : '');
    // Prose follows these phrases too ("and special guests Proceeds from…, which aims to…"): keep only name-like pieces.
    const nameLike = n => /^[\p{Lu}\p{N}'"“@]/u.test(n) && n.split(/\s+/).length <= 6 && !/^(proceeds|tickets|doors|this|all|the event|join|come|more|plus)\b/i.test(n);
    for (const n of splitNames(list.replace(/\s+and\s+/g, ', ')).filter(nameLike)) push(n, 'support', `"${sm[0].trim()}"`);
  }
  presenter = presenter || detectPresenter(text) || null;
  return { performers, supportTBA, tour, presenter };
}
