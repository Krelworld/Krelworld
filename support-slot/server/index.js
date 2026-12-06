// Support Slot web server: JSON API + static SPA + scheduled refreshes. One process, one SQLite file.
//   PORT            (default 8787)
//   APP_PASSWORD    password for the login screen (strongly recommended when exposed to the internet)
//   SESSION_SECRET  optional; derived from APP_PASSWORD if unset
//   DATA_DIR        where the database and uploads live (default ./data)
import { VERSION } from './version.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { db, getSetting, DATA_DIR } from './db.js';
import { seed } from './seed.js';
import { match, HttpError, calendarIcs } from './api.js';
import { refresh, isRunning } from './pipeline.js';
import { pipelineMaintenance } from './outreach.js';
import { scanAlerts, priorityScanDue } from './alerts.js';
import { scanNews, newsScanDue } from './news.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const WEB = path.join(here, '..', 'web');
const UPLOADS = path.join(DATA_DIR, 'uploads');
const PORT = Number(process.env.PORT || 8787);
const PASSWORD = process.env.APP_PASSWORD || '';
const SECRET = process.env.SESSION_SECRET || crypto.createHash('sha256').update('support-slot:' + PASSWORD).digest('hex');

db(); seed();

// ---- auth (signed cookie; works in iOS home-screen apps, unlike HTTP basic auth)
const sign = v => crypto.createHmac('sha256', SECRET).update(v).digest('base64url');
const token = () => { const v = `v1.${Date.now()}`; return `${v}.${sign(v)}`; };
function authed(req) {
  if (!PASSWORD) return true;
  const c = Object.fromEntries((req.headers.cookie || '').split(';').map(s => s.trim().split('=').map(decodeURIComponent)).filter(x => x.length === 2));
  const t = c.ss_session || '';
  const i = t.lastIndexOf('.'); if (i < 0) return false;
  const v = t.slice(0, i), sig = t.slice(i + 1);
  const ok = sig.length === sign(v).length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(sign(v)));
  return ok;
}
const attempts = new Map();
function rateLimited(ip) {
  const n = Date.now(); const a = (attempts.get(ip) || []).filter(t => n - t < 15 * 60e3);
  attempts.set(ip, a); return a.length >= 10;
}

// ---- helpers
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
function send(req, res, status, body, headers = {}) {
  let buf = Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
  const h = { 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', ...headers };
  if (buf.length > 1024 && /\bgzip\b/.test(req.headers['accept-encoding'] || '') && /json|text|javascript|css|svg|manifest/.test(h['Content-Type'])) { buf = zlib.gzipSync(buf); h['Content-Encoding'] = 'gzip'; h.Vary = 'Accept-Encoding'; }
  h['Content-Length'] = buf.length;
  res.writeHead(status, h); res.end(req.method === 'HEAD' ? undefined : buf);
}
function readBody(req, limit = 12 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = []; let n = 0;
    req.on('data', c => { n += c.length; if (n > limit) { reject(new HttpError(413, 'Request too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { const s = Buffer.concat(chunks).toString('utf8'); if (!s) return resolve({}); try { resolve(JSON.parse(s)); } catch { reject(new HttpError(400, 'Invalid JSON')); } });
    req.on('error', reject);
  });
}
function serveFile(req, res, file, cache = 'no-cache') {
  fs.readFile(file, (err, data) => {
    if (err) return send(req, res, 404, { error: 'Not found' });
    send(req, res, 200, data, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': cache });
  });
}
const secureCookie = req => req.headers['x-forwarded-proto'] === 'https' || req.socket.encrypted;

// ---- server
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://local');
  const p = url.pathname;
  try {
    if (p === '/api/login' && req.method === 'POST') {
      const ip = req.headers['fly-client-ip'] || req.socket.remoteAddress;
      if (rateLimited(ip)) return send(req, res, 429, { error: 'Too many attempts — try again in 15 minutes.' });
      const body = await readBody(req, 4096);
      const ok = PASSWORD && typeof body.password === 'string' && body.password.length === PASSWORD.length && crypto.timingSafeEqual(Buffer.from(body.password), Buffer.from(PASSWORD));
      if (!ok) { attempts.get(ip)?.push(Date.now()) ?? attempts.set(ip, [Date.now()]); return send(req, res, 401, { error: 'Wrong password' }); }
      return send(req, res, 200, { ok: true }, { 'Set-Cookie': `ss_session=${encodeURIComponent(token())}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${secureCookie(req) ? '; Secure' : ''}` });
    }
    if (p === '/api/logout') return send(req, res, 200, { ok: true }, { 'Set-Cookie': 'ss_session=; Path=/; Max-Age=0' });
    if (p === '/api/health') return send(req, res, 200, { ok: true, refreshing: isRunning() });
    // Calendar subscription: a secret link (no login) so a phone calendar can subscribe. Regenerate or disable in Settings.
    if (p.startsWith('/cal/') && p.endsWith('.ics')) {
      const t = getSetting('ics_token'); const given = p.slice(5, -4);
      if (!t || given.length !== t.length || !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(t))) return send(req, res, 404, { error: 'Not found' });
      return send(req, res, 200, calendarIcs(), { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'no-store' });
    }

    if (p.startsWith('/api/')) {
      if (!authed(req)) return send(req, res, 401, { error: 'login required', login: true });
      const m = match(req.method, p);
      if (!m) return send(req, res, 404, { error: 'Not found' });
      const body = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) ? await readBody(req) : {};
      const out = await m.fn({ params: m.params, q: url.searchParams, body, req });
      // Raw downloads (calendar, CSV, backups).
      if (out && out.__raw !== undefined) return send(req, res, 200, out.__raw, { 'Content-Type': out.type, 'Cache-Control': 'no-store', ...(out.filename ? { 'Content-Disposition': `attachment; filename="${out.filename}"` } : {}) });
      return send(req, res, 200, out ?? { ok: true }, { 'Cache-Control': 'no-store' });
    }
    if (p.startsWith('/uploads/')) {
      if (!authed(req)) return send(req, res, 401, { error: 'login required' });
      const f = path.join(UPLOADS, path.basename(p));
      return serveFile(req, res, f, 'private, max-age=86400');
    }
    // Static SPA (no secrets in it; data is behind the API).
    const rel = path.normalize(decodeURIComponent(p)).replace(/^(\.\.[/\\])+/, '');
    const file = path.join(WEB, rel);
    if (file.startsWith(WEB) && fs.existsSync(file) && fs.statSync(file).isFile()) return serveFile(req, res, file, /\.(png|svg|woff2|ico)$/.test(file) ? 'public, max-age=604800' : 'no-cache');
    return serveFile(req, res, path.join(WEB, 'index.html'));
  } catch (e) {
    const status = e.status || 500;
    if (status >= 500) console.error(req.method, p, e);
    return send(req, res, status, { error: status >= 500 ? `Server error: ${e.message}` : e.message, ...(e.extra || {}) });
  }
});

// ---- scheduler: refresh at the configured Boston hours (default 7, 13, 19)
function bostonHour() { return Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23' }).format(new Date())); }
let lastSlot = null;
function tick() {
  try { pipelineMaintenance(); } catch (e) { console.error('pipeline maintenance failed', e); }
  try { if (!isRunning()) scanAlerts(); } catch (e) { console.error('alert scan failed', e); }
  if (process.env.DISABLE_SCHEDULER) return;
  const hours = getSetting('refresh_hours', [7, 13, 19]) || [];
  const h = bostonHour(); const slot = `${new Date().toISOString().slice(0, 10)}-${h}`;
  const last = getSetting('last_refresh')?.at;
  // Catch-up: if the machine was off or asleep through a scheduled run, refresh as soon as it is back.
  const overdue = hours.length && (!last || Date.now() - Date.parse(last) > 9 * 3600e3);
  if ((!hours.includes(h) && !overdue) || lastSlot === slot || isRunning()) return;
  if (last && Date.now() - Date.parse(last) < 45 * 60e3) { lastSlot = slot; return; }
  lastSlot = slot;
  console.log(new Date().toISOString(), 'scheduled refresh starting');
  refresh({ researchBudget: getSetting('research_budget', 40) }).then(log => console.log(log.join('\n'))).catch(e => console.error('scheduled refresh failed', e));
}
function priorityTick() {
  if (process.env.DISABLE_SCHEDULER || isRunning()) return;
  const only = priorityScanDue(bostonHour());
  if (!only) return;
  console.log(new Date().toISOString(), 'priority scan starting:', only.join(', '));
  refresh({ only, priority: true, researchBudget: 8 }).then(log => console.log(log.join('\n'))).catch(e => console.error('priority scan failed', e));
}
// Tour news: feeds are read on their own schedule, separately from the full refresh, so a morning announcement
// reaches the bell within minutes. Feed fetches are light (one request per feed).
let newsRunning = false;
function newsTick() {
  if (process.env.DISABLE_SCHEDULER || newsRunning || !newsScanDue(bostonHour())) return;
  newsRunning = true;
  scanNews().then(s => { if (s.stored) console.log(new Date().toISOString(), `news: ${s.stored} new tour stories (${s.boston} naming Boston)`); try { scanAlerts(); } catch { /* next tick */ } })
    .catch(e => console.error('news scan failed', e)).finally(() => { newsRunning = false; });
}
setInterval(() => { tick(); priorityTick(); newsTick(); }, 5 * 60e3).unref();
setTimeout(tick, 20e3).unref();

// HOST=127.0.0.1 keeps the app off every network interface except this machine (use with `tailscale serve`).
server.listen(PORT, process.env.HOST || undefined, () => {
  console.log(`Support Slot ${VERSION.commit || ""} running on http://${process.env.HOST || 'localhost'}:${PORT}${PASSWORD ? '' : '  (no APP_PASSWORD set — anyone who can reach this port can use it)'}`);
});
