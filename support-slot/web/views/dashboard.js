import { api, esc, ago, fmtDate } from '../lib.js';
import { renderCards } from '../card.js';
import { refreshCounts } from '../app.js';
import { alertRow, wireRead } from './alerts.js';

const KIND_ICO = { follow_up: '↺', pitch: '★', moonshot: '☾', new: '✦', review: '?' };

export async function render(el) {
  const d = await refreshCounts() || await api('/dashboard');
  const m = d.metrics;
  const tile = (v, l, href) => `<a class="metric" href="${href}"><div class="v">${v}</div><div class="l">${esc(l)}</div></a>`;
  const lr = d.last_refresh;
  el.innerHTML = `
    <div class="hero banner" style="background-image:url(/icons/header.png)"><div class="inner" style="grid-template-columns:1fr;min-height:120px;align-items:end;background:linear-gradient(180deg,transparent,rgba(18,18,17,.85))">
      <div><div class="eyebrow gold">${esc(fmtDate(d.today, { long: true }))}</div><h1>Support slots for Viruette</h1>
      <p class="muted small">${lr ? `Last checked ${esc(ago(lr.at))}` : 'Not refreshed yet'}${d.refreshing ? ' · <span class="spinner"></span> refreshing now' : ''} · ${m.sources_ok}/${m.sources_enabled} sources healthy</p></div></div></div>
    <div class="metrics">
      ${tile(m.main_eligible, `Main eligible · ${m.main_4plus} at 4★+`, '#/main')}
      ${tile(m.moonshots_actionable, `Actionable moonshots of ${m.moonshots_total}`, '#/moonshots')}
      ${tile(m.new_7d, 'Newly announced (7 days)', '#/new')}
      ${tile(m.review, 'In the review queue', '#/review')}
      ${tile(m.shortlisted, 'Shortlisted', '#/shortlist')}
      ${tile(m.contacted, 'Awaiting replies', '#/pipeline')}
      ${tile(m.follow_ups_due, 'Follow-ups due', '#/pipeline')}
      ${tile(m.radar, 'Radar leads', '#/radar')}
    </div>
    ${d.source_problems.length ? `<div class="note warn" style="margin-top:1rem">${d.source_problems.map(s => `<div><strong>${esc(s.name)}</strong>: ${esc(s.message)}</div>`).join('')}<a href="#/settings">Source health →</a></div>` : ''}
    ${d.alerts?.length ? `<div class="section-head"><h2>New alerts</h2><a href="#/alerts">All ${d.unread_alerts} →</a></div><div class="panel" data-alerts>${d.alerts.map(alertRow).join('')}</div>` : ''}
    <div class="section-head"><h2>Recommended next steps</h2></div>
    <div class="panel">${d.actions.length ? d.actions.map(a => `<div class="action"><span class="k">${KIND_ICO[a.kind] || '•'}</span><div><a class="t" href="#/event/${a.event_id}">${esc(a.text)}</a><div class="why">${esc(a.why)}</div></div><span></span></div>`).join('') : '<p class="muted">Nothing urgent. New shows are checked three times a day.</p>'}</div>
    <div class="section-head"><h2>Best Main Opportunities</h2><a href="#/main">All →</a></div><div data-top-main></div>
    <div class="section-head"><h2>Moonshots worth a try</h2><a href="#/moonshots">All →</a></div><div data-top-moon></div>
    <div class="section-head"><h2>Newly announced</h2><a href="#/new">All →</a></div><div data-new></div>`;
  const reload = () => render(el);
  const al = el.querySelector('[data-alerts]'); if (al) wireRead(al, reload);
  renderCards(el.querySelector('[data-top-main]'), d.top_main, { empty: 'No rated eligible shows yet — research fills in as refreshes run.', onChange: reload });
  renderCards(el.querySelector('[data-top-moon]'), d.top_moonshots, { empty: 'No actionable moonshots right now.', onChange: reload });
  renderCards(el.querySelector('[data-new]'), d.newly, { empty: 'Nothing announced in the last 7 days at the venues you track.', onChange: reload });
}
