import { api, esc, fmtDate, PIPE, PIPE_ALL, PIPE_LABEL, toast, fail, stars, shortDate } from '../lib.js';
import { refreshCounts } from '../app.js';
import { insightsPanel } from '../feedback.js';

export async function render(el) {
  const [r, outreach] = await Promise.all([api('/events?list=pipeline&sort=date&limit=1000'), api('/outreach')]);
  const byStage = Object.fromEntries(PIPE.map(p => [p, []]));
  for (const e of r.items) (byStage[e.pipeline] ||= []).push(e);
  const lastOut = {}; for (const o of outreach) if (!lastOut[o.event_id]) lastOut[o.event_id] = o;
  const today = new Date().toISOString().slice(0, 10);
  // Core stages always show; the rest appear only when something is in them.
  const CORE = ['shortlisted', 'ready', 'contacted', 'awaiting', 'follow_up_due', 'in_discussion', 'booked'];
  const cols = PIPE.filter(p => CORE.includes(p) || byStage[p].length);
  el.innerHTML = `<div class="page-head"><div class="eyebrow">Plan</div><h1>Booking Pipeline</h1><p>From shortlist to booked. A show moves to <em>Follow-up due</em> when its follow-up date arrives with no reply recorded. Nothing is ever marked as no response automatically.</p></div>
    <div class="kanban">${cols.map(p => `<div class="col"><h4>${PIPE_LABEL[p]} <span>${byStage[p].length}</span></h4>
      ${byStage[p].map(e => { const o = lastOut[e.id]; const due = o?.follow_up_at && o.follow_up_at <= today && ['sent', 'follow_up_sent'].includes(o.status); return `<div class="mini">
        <a class="t" href="#/event/${e.id}">${esc(e.headliner?.name || e.title)}</a>
        <div class="small muted">${esc(fmtDate(e.date))} · ${esc(e.venue)}</div>
        <div class="small">${e.category === 'moonshot' ? `fit ${stars(e.scores.music_stars)}` : stars(e.scores.stars)}</div>
        ${o ? `<div class="small ${due ? 'gold' : 'faint'}">${due ? '↺ Follow-up due' : `Contacted ${esc(o.to_name || '')} ${esc(shortDate(o.sent_at))}`}</div>` : ''}
        <select data-move="${e.id}" style="margin-top:.4rem;padding:.25rem .4rem;font-size:.78rem">${PIPE_ALL.map(x => `<option value="${x}" ${x === p ? 'selected' : ''}>${PIPE_LABEL[x]}</option>`).join('')}</select>
      </div>`; }).join('') || '<p class="small faint" style="padding:.3rem">—</p>'}</div>`).join('')}</div>
    <section class="panel" data-insights style="margin-top:1rem"></section>`;
  insightsPanel(el.querySelector('[data-insights]')).catch(() => {});
  el.querySelectorAll('[data-move]').forEach(s => s.onchange = async () => {
    try { await api(`/events/${s.dataset.move}`, { method: 'PATCH', body: s.value === 'dismissed' ? { dismissed: true } : { pipeline: s.value } }); toast(`Moved to ${PIPE_LABEL[s.value]}`); refreshCounts(); render(el); } catch (e) { fail(e); }
  });
}
