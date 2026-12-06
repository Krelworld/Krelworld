// Shell + router. Desktop: sidebar with all sections. Mobile: bottom tab bar + "More" sheet.
import { $, esc, api, sheet, toast, fail } from './lib.js';

export const SECTIONS = [
  { id: 'dashboard', label: 'Dashboard', ico: '◆', group: 'Today' },
  { id: 'alerts', label: 'Alerts & Digest', short: 'Alerts', ico: '◉', group: 'Today' },
  { id: 'main', label: 'Main Opportunities', short: 'Main', ico: '★', group: 'Discover' },
  { id: 'moonshots', label: 'Moonshots', ico: '☾', group: 'Discover' },
  { id: 'new', label: 'Newly Announced', short: 'New', ico: '✦', group: 'Discover' },
  { id: 'radar', label: 'On the Radar', ico: '◎', group: 'Discover' },
  { id: 'calendar', label: 'Calendar', ico: '▦', group: 'Plan' },
  { id: 'shortlist', label: 'Shortlist', ico: '☆', group: 'Plan' },
  { id: 'pipeline', label: 'Booking Pipeline', ico: '⇢', group: 'Plan' },
  { id: 'review', label: 'Review Queue', ico: '?', group: 'Plan' },
  { id: 'artists', label: 'Artists', ico: '♪', group: 'Know' },
  { id: 'people', label: 'Promoters & Contacts', ico: '✉', group: 'Know' },
  { id: 'venues', label: 'Venues', ico: '⌂', group: 'Know' },
  { id: 'press', label: 'Press', ico: '❝', group: 'Promote' },
  { id: 'labels', label: 'Record Labels', short: 'Labels', ico: '◐', group: 'Promote' },
  { id: 'profile', label: 'Viruette Profile', ico: 'V', group: 'Band' },
  { id: 'settings', label: 'Settings & Source Health', short: 'Settings', ico: '⚙', group: 'Band' },
];
const TABS = ['dashboard', 'main', 'moonshots', 'new'];

const VIEWS = {
  dashboard: () => import('./views/dashboard.js'), alerts: () => import('./views/alerts.js'),
  main: () => import('./views/lists.js'), moonshots: () => import('./views/lists.js'), new: () => import('./views/lists.js'),
  shortlist: () => import('./views/lists.js'), review: () => import('./views/lists.js'),
  radar: () => import('./views/radar.js'), calendar: () => import('./views/calendar.js'), pipeline: () => import('./views/pipeline.js'),
  artists: () => import('./views/artists.js'), artist: () => import('./views/artists.js'),
  people: () => import('./views/people.js'), venues: () => import('./views/venues.js'), venue: () => import('./views/venue.js'),
  press: () => import('./views/press.js'), labels: () => import('./views/press.js'),
  profile: () => import('./views/profile.js'), settings: () => import('./views/settings.js'), event: () => import('./views/event.js'),
};

let counts = {};
function shell() {
  const groups = [...new Set(SECTIONS.map(s => s.group))];
  $('#app').innerHTML = `
  <div class="shell">
    <nav class="sidebar" aria-label="Sections">
      <a class="brand" href="#/dashboard"><img src="/icons/icon-192.png" alt=""><span>Support Slot<span class="sub">Viruette</span></span></a>
      ${groups.map(g => `<div class="nav-group eyebrow">${esc(g)}</div>${SECTIONS.filter(s => s.group === g).map(s => `<a class="navlink" data-nav="${s.id}" href="#/${s.id}"><span class="ico">${s.ico}</span>${esc(s.label)}<span class="badge hidden" data-count="${s.id}"></span></a>`).join('')}`).join('')}
    </nav>
    <header class="topbar">
      <a class="brand mobile-only" href="#/dashboard"><img src="/icons/icon-192.png" alt=""><span>Support Slot<span class="sub">Viruette</span></span></a>
      <span class="spacer"></span>
      <a class="btn btn-ghost bell" href="#/alerts" aria-label="Alerts" title="Alerts"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg><span class="badge hidden" data-bell-count></span></a>
      <button class="btn-ghost" data-global="search" aria-label="Search">⌕ <span class="small">Search</span></button>
      <button class="btn-ghost" data-global="addgig" title="Import a gig from a link, a pasted description, or type one in">＋ <span class="small">Add gig</span></button>
      <button class="btn-ghost" data-global="submit" title="Paste an Instagram post or upload a poster">◫ <span class="small">Post / poster</span></button>
    </header>
    <main class="main" id="view"></main>
    <nav class="tabbar" aria-label="Primary">
      ${TABS.map(id => { const s = SECTIONS.find(x => x.id === id); return `<a data-nav="${id}" href="#/${id}"><span class="ico">${s.ico}</span>${esc(s.short || s.label)}</a>`; }).join('')}
      <button data-global="more"><span class="ico">≡</span>More</button>
    </nav>
  </div>`;
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-global]'); if (!g) return;
    if (g.dataset.global === 'more') moreSheet();
    if (g.dataset.global === 'search') searchSheet();
    if (g.dataset.global === 'submit') import('./views/event.js').then(m => m.submissionSheet());
    if (g.dataset.global === 'addgig') import('./views/addgig.js').then(m => m.addGigSheet());
  });
}

function moreSheet() {
  const s = sheet('All sections', `<ul class="clean">${SECTIONS.filter(x => !TABS.includes(x.id)).map(x => `<li><a class="navlink" href="#/${x.id}" data-close><span class="ico">${x.ico}</span>${esc(x.label)}${counts[x.id] ? `<span class="badge">${counts[x.id]}</span>` : ''}</a></li>`).join('')}
    <li><a class="navlink" href="#" data-logout><span class="ico">⏻</span>Sign out</a></li></ul>`);
  s.el.querySelector('[data-logout]').onclick = async e => { e.preventDefault(); await fetch('/api/logout'); location.reload(); };
}

function searchSheet() {
  sheet('Search', `<input type="search" placeholder="Artist, venue or show…" autofocus><div class="results" style="margin-top:.8rem"></div>`, {
    onMount: (b, close) => {
      let t; const inp = b.querySelector('input'); const out = b.querySelector('.results');
      inp.oninput = () => { clearTimeout(t); t = setTimeout(async () => {
        if (inp.value.trim().length < 2) { out.innerHTML = ''; return; }
        const r = await api(`/search?q=${encodeURIComponent(inp.value)}`).catch(() => null); if (!r) return;
        out.innerHTML = `${r.artists.length ? `<div class="eyebrow">Artists</div><ul class="clean">${r.artists.map(a => `<li><a class="navlink" href="#/artist/${a.id}">${esc(a.name)} <span class="faint small">${esc(a.country || '')} ${esc(a.locality)}</span></a></li>`).join('')}</ul>` : ''}
          ${r.events.length ? `<div class="eyebrow" style="margin-top:.6rem">Shows</div><ul class="clean">${r.events.map(e => `<li><a class="navlink" href="#/event/${e.id}">${esc(e.date)} · ${esc(e.title)} <span class="faint small">${esc(e.venue)}</span></a></li>`).join('')}</ul>` : ''}
          ${!r.artists.length && !r.events.length ? '<p class="muted">No matches.</p>' : ''}`;
        out.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
      }, 220); };
    },
  });
}

function parseHash() {
  const h = location.hash.replace(/^#\/?/, '') || 'dashboard';
  const [p, qs] = h.split('?');
  const [view, arg] = p.split('/');
  return { view: VIEWS[view] ? view : 'dashboard', arg, query: new URLSearchParams(qs || '') };
}

let current = 0;
async function render() {
  const r = parseHash(); const token = ++current;
  document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === r.view || (r.view === 'artist' && a.dataset.nav === 'artists') || (r.view === 'venue' && a.dataset.nav === 'venues')));
  const el = $('#view');
  el.innerHTML = '<div class="loading"><span class="spinner"></span></div>';
  try {
    const mod = await VIEWS[r.view]();
    if (token !== current) return;
    const s = SECTIONS.find(x => x.id === r.view);
    document.title = `${s ? s.label : 'Support Slot'} · Support Slot`;
    await mod.render(el, { ...r, isCurrent: () => token === current });
    if (!r.query.get('keep')) window.scrollTo(0, 0);
  } catch (e) {
    if (token === current && e.message !== 'Login required') el.innerHTML = `<div class="empty"><p class="red">${esc(e.message)}</p><button onclick="location.reload()">Reload</button></div>`;
  }
}
export const rerender = render;

export async function refreshCounts() {
  try { return applyCounts(await api('/dashboard')); } catch { return null; }
}
export function applyCounts(d) {
  if (!d) return null;
  counts = { press: d.metrics.press_follow_ups || 0, alerts: d.unread_alerts, review: d.metrics.review, new: d.metrics.new_7d, shortlist: d.metrics.shortlisted, pipeline: d.metrics.follow_ups_due || 0 };
    document.querySelectorAll('[data-count]').forEach(b => { const n = counts[b.dataset.count]; b.textContent = n || ''; b.classList.toggle('hidden', !n); });
    document.querySelectorAll('[data-bell-count]').forEach(b => { const n = d.unread_alerts; b.textContent = n > 99 ? '99+' : n || ''; b.classList.toggle('hidden', !n); });
    return d;
}

function login() {
  $('#app').innerHTML = `<div class="login"><form class="box">
    <img src="/icons/icon-192.png" alt=""><h1>Support Slot</h1><p class="muted">Private booking intelligence for Viruette</p>
    <input type="password" name="password" placeholder="Password" autocomplete="current-password" style="margin-top:1.2rem" required>
    <button class="btn-gold" style="width:100%;justify-content:center;margin-top:.7rem">Sign in</button><p class="red small" data-err></p></form></div>`;
  $('.login form').onsubmit = async e => {
    e.preventDefault();
    const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: e.target.password.value }) });
    if (r.ok) { boot(); } else { const d = await r.json().catch(() => ({})); $('[data-err]').textContent = d.error || 'Sign-in failed'; }
  };
}
window.addEventListener('ss:login', login);

async function boot() {
  const r = await fetch('/api/meta', { credentials: 'same-origin' });
  if (r.status === 401) return login();
  shell(); render(); refreshCounts();
}
window.addEventListener('hashchange', render);
boot().catch(fail);
export { toast };
