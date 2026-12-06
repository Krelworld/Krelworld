// Alerts (the bell) and the daily digest. Alerts are de-duplicated on the server; nothing here sends email.
import { api, esc, attr, ago, toast, fail, copy } from '../lib.js';

export const KIND = {
  tracked_change: ['⇢', 'Show you are working on'], new_top: ['★', 'New top opportunity'], uk_touring: ['✦', 'UK touring act'],
  moonshot: ['☾', 'Moonshot'], rep: ['✉', 'Agent / manager found'], watchlist: ['◎', 'Watchlist'], no_longer: ['↓', 'No longer qualifies'],
  follow_up: ['↺', 'Follow-up due'], source: ['!', 'Source problem'],
};
const link = n => n.key?.startsWith('rel_follow_up:') ? `#/venue/${n.key.split(':')[1]}` : n.event_id ? `#/event/${n.event_id}` : n.artist_id ? `#/artist/${n.artist_id}` : n.kind === 'source' ? '#/settings' : null;

export function alertRow(n) {
  const [ico, label] = KIND[n.kind] || ['•', n.kind];
  const href = link(n);
  const title = href ? `<a class="t" href="${href}" data-read="${n.id ?? ''}">${esc(n.title)}</a>` : `<span class="t">${esc(n.title)}</span>`;
  return `<div class="action alert ${n.read_at ? '' : 'unread'} ${n.level === 'high' ? 'high' : ''}"><span class="k" title="${attr(label)}">${ico}</span>
    <div>${title}${n.detail ? `<div class="why" style="white-space:pre-line">${esc(n.detail)}</div>` : ''}<div class="why faint">${esc(label)}${n.created_at ? ` · ${esc(ago(n.created_at))}` : ''}</div></div>
    <span>${n.id && !n.read_at ? `<button class="btn-sm btn-ghost" data-mark="${n.id}" title="Mark as read">✓</button>` : ''}</span></div>`;
}

export async function render(el, { query }) {
  const tab = query.get('tab') === 'digest' ? 'digest' : 'alerts';
  el.innerHTML = `<div class="page-head"><div class="eyebrow">Today</div><h1>Alerts</h1>
    <p>Changes worth your attention, without repeats. Low-rated and duplicate listings don't alert; thresholds are in <a href="#/settings">Settings</a>.</p></div>
    <div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:.5rem;margin-bottom:.8rem">
      <div class="segmented"><button data-tab="alerts" class="${tab === 'alerts' ? 'on' : ''}">Alerts</button><button data-tab="digest" class="${tab === 'digest' ? 'on' : ''}">Daily digest</button></div>
      <div class="row" style="gap:.4rem"><button class="btn-sm btn-ghost" data-scan>Check now</button>${tab === 'alerts' ? '<button class="btn-sm" data-all>Mark all read</button>' : ''}</div>
    </div><div data-body><div class="loading"><span class="spinner"></span></div></div>
    <details class="panel small" style="margin-top:1.2rem"><summary style="cursor:pointer"><strong>Getting alerts on your phone</strong></summary>
      <p class="muted">Add Support Slot to your Home Screen (Safari → Share → Add to Home Screen) and the bell shows what's new whenever you open it.
      For a daily email, open the digest and use “Email it to myself”: it opens a Gmail draft for you to send — the app never sends email on its own.</p></details>`;
  el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { location.hash = b.dataset.tab === 'digest' ? '#/alerts?tab=digest' : '#/alerts'; });
  el.querySelector('[data-scan]').onclick = async () => {
    try { const r = await api('/notifications/scan', { method: 'POST', body: {} }); toast(r.added ? `${r.added} new alert${r.added === 1 ? '' : 's'}` : 'Nothing new'); render(el, { query }); refreshBell(); } catch (e) { fail(e); }
  };
  const body = el.querySelector('[data-body]');
  if (tab === 'digest') return renderDigest(body, Number(query.get('hours') || 24));
  const r = await api('/notifications');
  body.innerHTML = r.items.length ? `<div class="panel">${r.items.map(alertRow).join('')}</div>`
    : '<div class="empty"><p class="muted">No alerts yet. New shows are checked three times a day; priority sources more often.</p></div>';
  el.querySelector('[data-all]').onclick = () => api('/notifications/read', { method: 'POST', body: { all: true } }).then(() => { render(el, { query }); refreshBell(); }).catch(fail);
  wireRead(body, () => render(el, { query }));
}

export function wireRead(root, after) {
  root.querySelectorAll('[data-mark]').forEach(b => b.onclick = () => api('/notifications/read', { method: 'POST', body: { ids: [+b.dataset.mark] } }).then(() => { refreshBell(); after?.(); }).catch(fail));
  root.querySelectorAll('[data-read]').forEach(a => a.addEventListener('click', () => { if (a.dataset.read) api('/notifications/read', { method: 'POST', body: { ids: [+a.dataset.read] } }).then(refreshBell).catch(() => {}); }));
}

async function renderDigest(body, hours) {
  const d = await api(`/digest?hours=${hours}`);
  body.innerHTML = `<div class="row" style="gap:.4rem;flex-wrap:wrap;margin-bottom:.8rem">
      <select data-hours style="width:auto">${[[24, 'Last 24 hours'], [72, 'Last 3 days'], [168, 'Last 7 days']].map(([h, l]) => `<option value="${h}" ${h === hours ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <button class="btn-sm" data-copy>Copy digest</button>
      <a class="btn btn-sm" data-gmail href="${attr(d.gmail)}" target="_blank" rel="noopener">Email it to myself</a></div>
    ${d.gmail_long ? '<p class="small faint">This digest is long, so the Gmail draft may be cut short — copying it also puts the full text on your clipboard.</p>' : ''}
    ${d.sections.length ? d.sections.map(s => `<section class="panel" style="margin-bottom:.8rem"><h3>${esc(s.title)} <span class="count">${s.items.length}</span></h3>${s.items.map(alertRow).join('')}</section>`).join('')
      : '<div class="empty"><p class="muted">Nothing new worth your attention in this period.</p></div>'}`;
  body.querySelector('[data-hours]').onchange = e => { location.hash = `#/alerts?tab=digest&hours=${e.target.value}`; };
  body.querySelector('[data-copy]').onclick = () => copy(d.text).then(() => toast('Digest copied'));
  body.querySelector('[data-gmail]').addEventListener('click', () => { if (d.gmail_long) copy(d.text); });
  wireRead(body);
}

export async function refreshBell() {
  try { const r = await api('/notifications?unread=1&limit=1'); setBell(r.unread); } catch { /* signed out */ }
}
export function setBell(n) {
  document.querySelectorAll('[data-bell-count]').forEach(b => { b.textContent = n > 99 ? '99+' : n || ''; b.classList.toggle('hidden', !n); });
}
