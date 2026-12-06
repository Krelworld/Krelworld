import { api, esc, ago, fmtDate, stars, nat, PIPE_LABEL, LINEUP } from '../lib.js';
import { renderCards } from '../card.js';
import { applyCounts } from '../app.js';
import { alertRow, wireRead } from './alerts.js';

const KIND_ICO = { follow_up: '↺', no_response: '…', change: '⇢', pitch: '★', moonshot: '☾', rep: '✉', new: '✦', review: '?' };
const short = d => fmtDate(d).replace(/^\w+,\s*/, '');

export async function render(el) {
  const d = applyCounts(await api('/dashboard?visit=1'));
  const m = d.metrics;
  const tile = (v, l, href) => `<a class="metric" href="${href}"><div class="v">${v}</div><div class="l">${esc(l)}</div></a>`;
  const lr = d.last_refresh;
  const mini = (href, date, name, sub, right = '') => `<a class="mini" href="${href}"><span class="d">${esc(short(date))}</span><span class="n">${name}<span class="s">${sub}</span></span><span class="r">${right}</span></a>`;
  const panel = (title, href, body, empty) => `<section class="panel dash-panel"><div class="section-head" style="margin:0 0 .4rem"><h3>${esc(title)}</h3>${Array.isArray(href) ? `<span class="small">${href.map(([h, l]) => `<a href="${h}">${l} →</a>`).join(' · ')}</span>` : href ? `<a href="${href}" class="small">All →</a>` : ''}</div>${body || `<p class="muted small">${esc(empty)}</p>`}</section>`;
  const actHref = a => a.href ? a.href : a.event_id ? `#/event/${a.event_id}` : a.artist_id ? `#/artist/${a.artist_id}` : '#/dashboard';

  el.innerHTML = `
    <div class="hero banner" style="background-image:url(/icons/header.png)"><div class="inner" style="grid-template-columns:1fr;min-height:120px;align-items:end;background:linear-gradient(180deg,transparent,rgba(18,18,17,.85))">
      <div><div class="eyebrow gold">${esc(fmtDate(d.today, { long: true }))}</div><h1>Support slots for Viruette</h1>
      <p class="muted small">${lr ? `Last checked ${esc(ago(lr.at))}` : 'Not refreshed yet'}${d.refreshing ? ' · <span class="spinner"></span> refreshing now' : ''} · ${m.sources_ok}/${m.sources_enabled} sources healthy</p></div></div></div>
    <div class="metrics">
      ${tile(m.main_eligible, `Main eligible · ${m.main_4plus} at 4★+`, '#/main')}
      ${tile(m.moonshots_actionable, `Actionable moonshots of ${m.moonshots_total}`, '#/moonshots')}
      ${tile(m.new_7d, 'Newly announced (7 days)', '#/new')}
      ${tile(m.uk_touring, 'UK & Irish touring acts', '#/main?sort=uk&uk=1&status=eligible,investigate')}
      ${tile(m.main_investigate, 'Main shows to investigate', '#/main?status=investigate')}
      ${tile(m.review, 'In the review queue', '#/review')}
      ${tile(m.shortlisted, 'Shortlisted', '#/shortlist')}
      ${tile(m.contacted, 'Awaiting replies', '#/pipeline')}
      ${tile(m.follow_ups_due, 'Follow-ups due', '#/pipeline')}
      ${tile(m.booked, 'Booked', '#/pipeline')}
    </div>
    ${d.source_problems.length ? `<div class="note warn" style="margin-top:1rem">${d.source_problems.map(s => `<div><strong>${esc(s.name)}</strong>: ${esc(s.message)}</div>`).join('')}<a href="#/settings">Source health →</a></div>` : ''}
    ${d.since_last ? `<div class="section-head"><h2>Since you last checked</h2><span class="small muted">${esc(ago(d.since_last.at))}</span></div>
      <div class="panel">${d.since_last.count ? `<p class="small muted" style="margin-top:0">${d.since_last.count} show${d.since_last.count === 1 ? '' : 's'} announced or found at the venues you track.</p>${d.since_last.items.map(e => mini(`#/event/${e.id}`, e.date, `${esc(e.headliner?.name || e.title)} ${nat(e.headliner?.country)}`, esc(e.venue), e.category === 'moonshot' ? '<span class="chip blue">Moonshot</span>' : e.scores.provisional ? '<span class="faint small">unrated</span>' : stars(e.scores.stars))).join('')}${d.since_last.count > d.since_last.items.length ? '<a class="small" href="#/new">See all newly announced →</a>' : ''}` : '<p class="muted small" style="margin:0">Nothing new since then.</p>'}</div>` : ''}
    ${d.alerts?.length ? `<div class="section-head"><h2>New alerts</h2><a href="#/alerts">All ${d.unread_alerts} →</a></div><div class="panel" data-alerts>${d.alerts.map(alertRow).join('')}</div>` : ''}
    <div class="section-head"><h2>Recommended next steps</h2></div>
    <div class="panel">${d.actions.length ? d.actions.map(a => `<div class="action"><span class="k">${KIND_ICO[a.kind] || '•'}</span><div><a class="t" href="${actHref(a)}">${esc(a.text)}</a><div class="why">${esc(a.why)}</div></div><span></span></div>`).join('') : '<p class="muted">Nothing urgent. New shows are checked three times a day.</p>'}</div>
    <div class="grid2 dash-grid">
      ${panel('British & Irish touring acts coming to Boston', [['#/main?sort=uk&uk=1&status=eligible,investigate', 'Main'], ['#/moonshots?sort=uk&uk=1', 'Moonshots']],
        d.uk_touring.map(e => mini(`#/event/${e.id}`, e.date, `${esc(e.name)} ${nat(e.country)}`, `${esc(e.venue)} · ${esc((LINEUP[e.lineup_status] || [e.lineup_status])[0] || '')}`, e.category === 'moonshot' ? '<span class="chip blue">Moonshot</span>' : e.provisional ? '<span class="faint small">unrated</span>' : stars(e.stars))).join(''),
        'No UK or Irish touring headliners at your venues yet.')}
      ${panel('Opportunities that changed (7 days)', null,
        d.changed.map(c => mini(`#/event/${c.event_id}`, c.date, esc(c.title), `${esc(c.kinds.join(' · '))} — ${esc(c.venue)}`, c.pipeline && !['discovered', 'dismissed'].includes(c.pipeline) ? `<span class="chip gold">${esc(PIPE_LABEL[c.pipeline])}</span>` : `<span class="faint small">${esc(ago(c.at))}</span>`)).join(''),
        'No changes to candidate shows in the last week.')}
      ${panel('Promoters you have contacted', '#/pipeline',
        d.promoters_contacted.map(p => `<a class="mini" href="#/event/${p.last_event_id}"><span class="d">${p.count}×</span><span class="n">${esc(p.who)}<span class="s">${esc(p.people.join(', ') || '')}${p.people.length ? ' · ' : ''}last: ${esc(p.last_title || '')}</span></span><span class="r faint small">${esc(p.last_at ? ago(p.last_at) : '')}</span></a>`).join(''),
        'No outreach recorded yet. Use "Mark contacted" after you send a message.')}
      ${panel('Needs further investigation', '#/main?status=investigate',
        d.investigate.map(e => mini(`#/event/${e.id}`, e.date, esc(e.name), `${esc(e.venue)}${e.why ? ` — ${esc(e.why)}` : ''}`)).join(''),
        'Nothing waiting on investigation.')}
    </div>
    <div class="section-head"><h2>Best Main Opportunities</h2><a href="#/main">All →</a></div><div data-top-main></div>
    <div class="section-head"><h2>Moonshots worth a try</h2><a href="#/moonshots">All →</a></div><div data-top-moon></div>
    <div class="section-head"><h2>Newly announced</h2><a href="#/new">All →</a></div><div data-new></div>`;
  const reload = () => render(el);
  const al = el.querySelector('[data-alerts]'); if (al) wireRead(al, reload);
  renderCards(el.querySelector('[data-top-main]'), d.top_main, { empty: 'No rated eligible shows yet — research fills in as refreshes run.', onChange: reload });
  renderCards(el.querySelector('[data-top-moon]'), d.top_moonshots, { empty: 'No actionable moonshots right now.', onChange: reload });
  renderCards(el.querySelector('[data-new]'), d.newly, { empty: 'Nothing announced in the last 7 days at the venues you track.', onChange: reload });
}
