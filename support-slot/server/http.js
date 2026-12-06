// Polite HTTP client: identifies itself, honours robots.txt, rate-limits per host,
// retries transient errors and never attempts to defeat bot protection.
import { get, run, now } from './db.js';
import { sleep } from './util.js';

export const USER_AGENT = process.env.HTTP_USER_AGENT ||
  'SupportSlot/1.0 (private, low-volume booking research tool; respects robots.txt)';
// Some public calendars serve an empty page to unknown agents; a browser-like UA (still
// honest about being a bot in the comment) is used only for ordinary public HTML pages.
const BROWSERISH = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) SupportSlot/1.0';

const lastHit = new Map();
const robotsCache = new Map();
const MIN_GAP_MS = Number(process.env.HTTP_MIN_GAP_MS || 1500);

export class BlockedError extends Error {
  constructor(msg, status) { super(msg); this.name = 'BlockedError'; this.status = status; }
}

async function throttle(host, gap = MIN_GAP_MS) {
  const last = lastHit.get(host) || 0;
  const wait = last + gap - Date.now();
  if (wait > 0) await sleep(wait);
  lastHit.set(host, Date.now());
}

function parseRobots(txt) {
  const groups = []; let cur = null;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim(); if (!line) continue;
    const [k, ...v] = line.split(':'); const key = k.trim().toLowerCase(); const val = v.join(':').trim();
    if (key === 'user-agent') { if (!cur || cur.rules.length) { cur = { agents: [], rules: [] }; groups.push(cur); } cur.agents.push(val.toLowerCase()); }
    else if ((key === 'disallow' || key === 'allow') && cur) cur.rules.push({ allow: key === 'allow', path: val });
    else if (key === 'crawl-delay' && cur) cur.delay = Number(val) || null;
    else if (key === 'visit-time' && cur) { const m = val.match(/(\d{2})(\d{2})\s*-\s*(\d{2})(\d{2})/); if (m) cur.visit = [+m[1] * 60 + +m[2], +m[3] * 60 + +m[4]]; }
  }
  return groups;
}

async function robotsGroups(url) {
  const u = new URL(url);
  let groups = robotsCache.get(u.host);
  if (!groups) { await robotsAllowed(url); groups = robotsCache.get(u.host) || []; }
  const mine = groups.filter(g => g.agents.some(a => a !== '*' && USER_AGENT.toLowerCase().includes(a)));
  return mine.length ? mine : groups.filter(g => g.agents.includes('*'));
}

/** Non-standard but honoured: Crawl-delay (seconds) and Visit-time (UTC window, e.g. 0900-1300). */
export async function robotsPolicy(url) {
  const g = await robotsGroups(url);
  const delay = Math.max(0, ...g.map(x => x.delay || 0));
  const visit = g.find(x => x.visit)?.visit || null;
  const d = new Date(); const mins = d.getUTCHours() * 60 + d.getUTCMinutes();
  const inWindow = !visit || (visit[0] <= visit[1] ? mins >= visit[0] && mins < visit[1] : mins >= visit[0] || mins < visit[1]);
  return { delayMs: delay * 1000, visit, inWindow };
}

export async function robotsAllowed(url) {
  if (process.env.IGNORE_ROBOTS === '1') return true;
  const u = new URL(url);
  let groups = robotsCache.get(u.host);
  if (!groups) {
    try {
      const r = await fetch(`${u.protocol}//${u.host}/robots.txt`, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(15000) });
      groups = r.ok ? parseRobots(await r.text()) : [];
    } catch { groups = []; }
    robotsCache.set(u.host, groups);
  }
  const mine = groups.filter(g => g.agents.some(a => a !== '*' && USER_AGENT.toLowerCase().includes(a)));
  const applicable = mine.length ? mine : groups.filter(g => g.agents.includes('*'));
  const p = u.pathname + u.search;
  let best = null;
  for (const g of applicable) for (const r of g.rules) {
    if (!r.path) continue;
    const re = new RegExp('^' + r.path.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
    if (re.test(p) && (!best || r.path.length > best.path.length)) best = r;
  }
  return !best || best.allow;
}

/**
 * Fetch with robots check, throttling, retry and optional cache.
 * @param {string} url
 * @param {{json?: boolean, headers?: object, cacheTtlMin?: number, browserish?: boolean, gapMs?: number, skipRobots?: boolean}} opts
 */
export async function fetchUrl(url, opts = {}) {
  const u = new URL(url);
  if (!opts.skipRobots && !(await robotsAllowed(url))) throw new BlockedError(`robots.txt disallows ${u.pathname}`, 0);
  const cacheKey = `${opts.json ? 'j' : 't'}:${url}`;
  const cached = opts.cacheTtlMin ? get('SELECT * FROM http_cache WHERE key = ?', cacheKey) : null;
  if (cached && Date.now() - Date.parse(cached.fetched_at) < opts.cacheTtlMin * 60000) return opts.json ? JSON.parse(cached.body) : cached.body;
  const policy = opts.skipRobots ? { delayMs: 0, inWindow: true } : await robotsPolicy(url);
  if (!policy.inWindow) {
    if (cached) return opts.json ? JSON.parse(cached.body) : cached.body; // stale but polite
    throw new BlockedError(`${u.host} asks crawlers to visit only between ${fmtWindow(policy.visit)} UTC`, 0);
  }
  opts = { ...opts, gapMs: Math.max(opts.gapMs || MIN_GAP_MS, policy.delayMs) };
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    await throttle(u.host, opts.gapMs);
    try {
      const r = await fetch(url, {
        headers: { 'User-Agent': opts.browserish ? BROWSERISH : USER_AGENT, 'Accept': opts.json ? 'application/json' : 'text/html,application/xhtml+xml,*/*', ...(opts.headers || {}) },
        redirect: 'follow', signal: AbortSignal.timeout(30000),
      });
      if (r.status === 403 || r.status === 406 || r.status === 429 || r.status === 401) {
        const body = await r.text().catch(() => '');
        // Bot challenges (DataDome, Cloudflare, Shopify checkpoint) are respected, not bypassed.
        if (/captcha|enable js|verifying your connection|datadome|cf-chl|checkpoint/i.test(body) || r.status !== 429)
          throw new BlockedError(`${u.host} refused automated access (HTTP ${r.status})`, r.status);
        lastErr = new BlockedError(`rate limited by ${u.host}`, 429); await sleep(5000 * (attempt + 1)); continue;
      }
      if (r.status >= 500) { lastErr = new Error(`HTTP ${r.status} from ${u.host}`); await sleep(2000 * (attempt + 1)); continue; }
      if (!r.ok) throw new Error(`HTTP ${r.status} from ${url}`);
      const body = await r.text();
      // Challenge pages served with HTTP 200 (SiteGround, Cloudflare, Shopify) — respect, never solve.
      if (!opts.json && body.length < 5000 && /sgcaptcha|cf-chl|challenge-platform|verifying your connection|captcha/i.test(body))
        throw new BlockedError(`${u.host} served a bot-check page (captcha); will retry on the next scheduled run`, 200);
      if (opts.cacheTtlMin) run('INSERT OR REPLACE INTO http_cache(key, fetched_at, status, body) VALUES (?,?,?,?)', cacheKey, now(), r.status, body);
      return opts.json ? JSON.parse(body) : body;
    } catch (e) {
      if (e instanceof BlockedError) throw e;
      lastErr = e;
      if (attempt < 2) await sleep(1500 * (attempt + 1));
    }
  }
  throw lastErr;
}

const fmtWindow = v => v ? v.map(m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`).join('–') : '';

export const fetchText = (url, opts = {}) => fetchUrl(url, { browserish: true, ...opts });
export const fetchJson = (url, opts = {}) => fetchUrl(url, { json: true, ...opts });
