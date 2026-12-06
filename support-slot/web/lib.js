// Shared helpers: API client, escaping, formatting, sheets, toasts.
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const attr = esc;

export async function api(path, { method = 'GET', body } = {}) {
  const r = await fetch('/api' + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' });
  let data = null;
  try { data = await r.json(); } catch { /* empty */ }
  if (r.status === 401 && data?.login) { window.dispatchEvent(new CustomEvent('ss:login')); throw new Error('Login required'); }
  if (!r.ok) { const e = new Error(data?.error || `Request failed (${r.status})`); e.status = r.status; e.data = data; throw e; }
  return data;
}

let toastTimer;
export function toast(msg, kind = '') {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div');
  t.className = `toast ${kind}`; t.textContent = msg; document.body.appendChild(t);
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.remove(), kind === 'err' ? 5000 : 2600);
}
export const fail = e => toast(e.message || String(e), 'err');

// ---- formatting
const D = d => new Date(d + 'T12:00:00Z');
export const todayStr = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
export function daysFrom(d) { return Math.round((D(d) - D(todayStr())) / 864e5); }
export function fmtDate(d, { long = false, year = false } = {}) {
  if (!d) return '';
  const opts = long ? { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' } : { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' };
  if (year || d.slice(0, 4) !== todayStr().slice(0, 4)) opts.year = 'numeric';
  return D(d).toLocaleDateString('en-US', opts);
}
export function fmtTime(t) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}${m ? ':' + String(m).padStart(2, '0') : ''}${h >= 12 ? 'pm' : 'am'}`;
}
export function ago(iso) {
  if (!iso) return '';
  const s = (Date.now() - Date.parse(iso)) / 1000;
  if (s < 90) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  if (s < 86400 * 45) return `${Math.round(s / 86400)} d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
export const shortDate = iso => iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' }) : '—';
export function relDays(d) {
  const n = daysFrom(d);
  return n === 0 ? 'tonight' : n === 1 ? 'tomorrow' : n < 0 ? `${-n} d ago` : n < 14 ? `in ${n} days` : n < 70 ? `in ${Math.round(n / 7)} wks` : `in ${Math.round(n / 30.4)} mo`;
}

export function stars(n, { lg = false, title = '' } = {}) {
  if (n == null) return `<span class="provisional" title="Not enough information to rate yet">unrated</span>`;
  return `<span class="stars${lg ? ' lg' : ''}" title="${attr(title || n + ' of 5')}" aria-label="${n} of 5 stars">${'★'.repeat(n)}<span class="off">${'★'.repeat(5 - n)}</span></span>`;
}
export function nat(cc) {
  if (!cc) return '';
  const label = cc === 'GB' ? 'UK' : cc;
  return `<span class="nat ${cc === 'GB' || cc === 'IE' ? 'uk' : ''}" title="${attr(cc)}">${esc(label)}</span>`;
}
export const LINEUP = {
  headliner_only: ['Headliner only', 'gold'], complete: ['Lineup complete', ''], support_tba: ['Support TBA', 'gold'], unknown: ['Lineup unknown', 'amber'],
  conflicting: ['Conflicting sources', 'red'], local_support_confirmed: ['Local support confirmed', 'red'],
};
export const ELIG = { eligible: ['Eligible', 'green'], investigate: ['Investigate', 'amber'], excluded: ['Excluded', 'red'], watchlist: ['Watchlist', 'blue'], override: ['Override', 'gold'] };
export const MOON = {
  support_tba: 'Support TBA', no_local_announced: 'No local support announced', touring_support_only: 'Travelling support only',
  unknown_lineup: 'Support unverified', existing_local_support: 'Local support on bill', apparently_complete: 'Bill looks complete',
};
// The 14 booking-pipeline stages (matches server/db.js PIPELINE).
export const PIPE_ALL = ['discovered', 'investigating', 'shortlisted', 'ready', 'contacted', 'awaiting', 'follow_up_due', 'in_discussion', 'provisional', 'booked', 'rejected', 'no_response', 'unavailable', 'dismissed'];
// Stages shown as Pipeline board columns (everything you have acted on).
export const PIPE = PIPE_ALL.filter(p => !['discovered', 'dismissed'].includes(p));
export const PIPE_LABEL = { discovered: 'Discovered', investigating: 'Under investigation', shortlisted: 'Shortlisted', ready: 'Ready to contact', contacted: 'Contacted', awaiting: 'Awaiting response', follow_up_due: 'Follow-up due', in_discussion: 'In discussion', provisional: 'Provisionally offered', booked: 'Booked', rejected: 'Rejected', no_response: 'No response', unavailable: 'Unavailable', dismissed: 'Dismissed' };
export const OUTREACH_STATUS = { sent: 'Sent', follow_up_sent: 'Follow-up sent', replied: 'Replied', in_discussion: 'In discussion', provisional: 'Provisionally offered', declined: 'Declined', booked: 'Booked', no_response: 'No response', unavailable: "We're unavailable" };
export const chip = (text, cls = '') => `<span class="chip ${cls}">${esc(text)}</span>`;
export const locLabel = l => `<span class="loc-${l || 'unknown'}">${l === 'local' ? 'Local' : l === 'touring' ? 'Touring' : 'Unknown'}</span>`;

export const igSearch = name => `https://www.instagram.com/explore/search/keyword/?q=${encodeURIComponent(name)}`;
export const spotifySearch = name => `https://open.spotify.com/search/${encodeURIComponent(name)}/artists`;

// ---- sheet (bottom sheet on mobile, modal on desktop)
export function sheet(title, html, { onMount } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'sheet-backdrop';
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${attr(title)}"><div class="sheet-head"><h2>${esc(title)}</h2><button class="btn-ghost" data-close aria-label="Close">✕</button></div><div class="sheet-body">${html}</div></div>`;
  const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  wrap.addEventListener('click', e => { if (e.target === wrap || e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(wrap);
  onMount?.(wrap.querySelector('.sheet-body'), close);
  wrap.querySelector('input, textarea, select')?.focus({ preventScroll: true });
  return { el: wrap, close };
}

export function confirmSheet(title, text) {
  return new Promise(res => {
    const s = sheet(title, `<p>${esc(text)}</p><div class="row" style="justify-content:flex-end;margin-top:1rem"><button data-no>Cancel</button><button class="btn-gold" data-yes>Confirm</button></div>`, {
      onMount: (b, close) => { b.querySelector('[data-yes]').onclick = () => { close(); res(true); }; b.querySelector('[data-no]').onclick = () => { close(); res(false); }; },
    });
    s.el.addEventListener('click', e => { if (e.target === s.el) res(false); });
  });
}

export async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('Copied to clipboard'); }
  catch {
    const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('Copied to clipboard'); } catch { toast('Copy failed — select and copy manually', 'err'); }
    ta.remove();
  }
}

export function formData(form) {
  const o = {};
  for (const el of form.elements) {
    if (!el.name) continue;
    if (el.type === 'checkbox') o[el.name] = el.checked;
    else if (el.type === 'number' || el.type === 'range') o[el.name] = el.value === '' ? null : Number(el.value);
    else o[el.name] = el.value;
  }
  return o;
}

export function fileToBase64(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1]);
    r.onerror = rej; r.readAsDataURL(file);
  });
}

// Downscale large photos before upload (iPhone photos are huge).
export async function prepareImage(file, max = 2000) {
  if (!/^image\//.test(file.type)) throw new Error('Choose an image file');
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp || (bmp.width <= max && bmp.height <= max && file.size < 3e6 && /png|jpeg|webp|gif/.test(file.type))) return { mediaType: file.type, data: await fileToBase64(file) };
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const url = c.toDataURL('image/jpeg', 0.86);
  return { mediaType: 'image/jpeg', data: url.split(',')[1] };
}

export const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem('ss:' + k)) ?? d; } catch { return d; } },
  set: (k, v) => localStorage.setItem('ss:' + k, JSON.stringify(v)),
};
