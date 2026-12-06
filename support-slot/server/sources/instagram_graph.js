// Instagram — authorised access only, via Meta's Instagram Graph API "Business Discovery".
// Requirements (one-off, free): an Instagram professional (Business/Creator) account of the band's,
// linked to a Facebook Page, a Meta developer app, and a long-lived access token.
// Business Discovery reads public profile info + recent posts (captions, permalinks, media) of
// OTHER business/creator accounts — most venues, promoters and touring bands.
// No scraping, no login automation, no bypassing of Instagram's protections.
import { fetchJson } from '../http.js';
import { getSetting } from '../db.js';

const GRAPH = 'https://graph.facebook.com/v21.0';
const cfg = () => ({
  token: process.env.IG_ACCESS_TOKEN || getSetting('ig_access_token'),
  userId: process.env.IG_USER_ID || getSetting('ig_user_id'),
});

export const instagramConfigured = () => { const c = cfg(); return !!(c.token && c.userId); };

export function handleFromUrl(url) {
  if (!url) return null;
  const m = String(url).match(/instagram\.com\/([A-Za-z0-9._]{1,30})\/?/i);
  if (!m || ['p', 'reel', 'reels', 'explore', 'stories', 'accounts', 'tv'].includes(m[1].toLowerCase())) return null;
  return m[1].toLowerCase();
}

/** Recent public posts + bio for a business/creator handle. */
export async function businessDiscovery(handle, limit = 25) {
  const { token, userId } = cfg();
  if (!token || !userId) throw new Error('Instagram Graph API not configured');
  const fields = `business_discovery.username(${handle}){username,name,biography,website,followers_count,media.limit(${limit}){caption,permalink,timestamp,media_type,media_url,thumbnail_url}}`;
  const url = `${GRAPH}/${userId}?fields=${encodeURIComponent(fields)}&access_token=${encodeURIComponent(token)}`;
  const r = await fetchJson(url, { skipRobots: true, gapMs: 1000 });
  const bd = r.business_discovery || {};
  return {
    username: bd.username, name: bd.name, biography: bd.biography, website: bd.website,
    posts: (bd.media?.data || []).map(m => ({ caption: m.caption || '', permalink: m.permalink, timestamp: m.timestamp, media_url: m.media_url || m.thumbnail_url })),
  };
}

// Pull every "@handle" mention from a caption (gig posters tag every act on the bill).
export function mentionedHandles(caption) {
  return [...new Set([...(caption || '').matchAll(/@([A-Za-z0-9._]{2,30})/g)].map(m => m[1].replace(/\.$/, '').toLowerCase()))];
}

// Does this caption look like it announces a specific show? Return date hints for matching.
export function captionDates(caption, refYear) {
  const out = new Set();
  const MONTHS = 'jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec';
  for (const m of (caption || '').matchAll(new RegExp(`\\b(${MONTHS})[a-z]*\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`, 'gi'))) {
    const mo = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(m[1].toLowerCase().slice(0, 3)) + 1;
    out.add(`${String(mo).padStart(2, '0')}-${String(+m[2]).padStart(2, '0')}`);
  }
  for (const m of (caption || '').matchAll(/\b(\d{1,2})[./](\d{1,2})(?:[./]\d{2,4})?\b/g)) {
    if (+m[1] <= 12 && +m[2] <= 31) out.add(`${String(+m[1]).padStart(2, '0')}-${String(+m[2]).padStart(2, '0')}`);
  }
  return [...out];
}
