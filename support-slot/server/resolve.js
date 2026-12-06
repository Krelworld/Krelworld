// Resolve free-text venue/promoter names from sources onto directory entries.
import { all } from './db.js';
import { norm } from './util.js';

let venueIndex = null, promoterIndex = null;
export function resetIndexes() { venueIndex = null; promoterIndex = null; }

function buildVenueIndex() {
  const idx = new Map();
  for (const v of all('SELECT slug, name, aliases FROM venues')) {
    for (const n of [v.name, ...(v.aliases || [])]) idx.set(norm(n), v.slug);
  }
  return idx;
}

export function resolveVenue(raw) {
  if (!raw) return null;
  venueIndex ||= buildVenueIndex();
  const k = norm(raw);
  if (venueIndex.has(k)) return venueIndex.get(k);
  // "Crystal Ballroom at Somerville Theatre", "The Sinclair - Cambridge"
  let best = null;
  for (const [alias, slug] of venueIndex) {
    if (alias.length >= 5 && (k.startsWith(alias + ' ') || k === alias)) if (!best || alias.length > best[0].length) best = [alias, slug];
  }
  return best ? best[1] : null;
}

function buildPromoterIndex() {
  const idx = [];
  for (const p of all('SELECT slug, name, aliases FROM promoters')) {
    for (const n of [p.name, ...(p.aliases || [])]) idx.push([norm(n).replace(/\s+presents?$/, ''), p.slug]);
  }
  return idx.sort((a, b) => b[0].length - a[0].length);
}

// Promoter attribution can be several organisations ("Get To The Gig & MassConcerts").
export function resolvePromoters(raw) {
  if (!raw) return [];
  promoterIndex ||= buildPromoterIndex();
  const k = ' ' + norm(raw).replace(/\s+presents?\b/g, '') + ' ';
  const found = [];
  for (const [alias, slug] of promoterIndex) {
    if (alias && k.includes(' ' + alias + ' ') && !found.includes(slug)) found.push(slug);
  }
  return found;
}
