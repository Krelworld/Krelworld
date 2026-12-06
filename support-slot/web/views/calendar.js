import { api, esc, todayStr, store } from '../lib.js';
import { renderCards } from '../card.js';

export async function render(el) {
  let month = store.get('cal:month', todayStr().slice(0, 7));
  if (month < todayStr().slice(0, 7)) month = todayStr().slice(0, 7);
  let sel = null; let showAll = store.get('cal:all', false);
  const profile = (await api('/profile')).profile;
  const blackouts = profile.availability?.blackout || [];
  el.innerHTML = `<div class="page-head"><div class="eyebrow">Plan</div><h1>Calendar</h1><p>Main Opportunities (gold) and Moonshots (blue). Hatched days are your blackout dates.</p></div>
    <div class="row" style="margin-bottom:.8rem"><button data-prev>‹</button><h2 data-title style="min-width:11rem;text-align:center"></h2><button data-next>›</button><span class="spacer" style="flex:1"></span>
    <label class="chip chip-toggle" style="margin:0"><input type="checkbox" data-all ${showAll ? 'checked' : ''}> Include excluded</label></div>
    <div data-cal></div><div data-day style="margin-top:1rem"></div>`;
  const draw = async () => {
    const [y, m] = month.split('-').map(Number);
    const first = new Date(Date.UTC(y, m - 1, 1)); const last = new Date(Date.UTC(y, m, 0));
    const from = first.toISOString().slice(0, 10), to = last.toISOString().slice(0, 10);
    const r = await api(`/events?list=calendar&from=${from}&to=${to}&sort=date&limit=1000${showAll ? '&dismissed=1' : ''}`);
    const items = r.items.filter(e => showAll || e.eligibility !== 'excluded');
    const byDay = {}; for (const e of items) (byDay[e.date] ||= []).push(e);
    el.querySelector('[data-title]').textContent = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    const startDow = (first.getUTCDay() + 6) % 7; // Monday first
    const cells = [];
    for (let i = 0; i < startDow; i++) cells.push('<div class="day out"></div>');
    for (let d = 1; d <= last.getUTCDate(); d++) {
      const ds = `${month}-${String(d).padStart(2, '0')}`;
      const evs = byDay[ds] || [];
      const bo = blackouts.some(b => b.from && ds >= b.from && ds <= (b.to || b.from));
      cells.push(`<div class="day${ds === todayStr() ? ' today' : ''}${ds === sel ? ' sel' : ''}${bo ? ' blackout' : ''}" data-date="${ds}"><div class="d">${d}</div>${evs.slice(0, 4).map(e => `<span class="ev ${e.category}${(e.scores.stars || e.scores.music_stars || 0) >= 4 ? ' good' : ''}">${esc(e.headliner?.name || e.title)}</span>`).join('')}${evs.length > 4 ? `<span class="faint">+${evs.length - 4}</span>` : ''}</div>`);
    }
    el.querySelector('[data-cal]').innerHTML = `<div class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<div class="dow">${d}</div>`).join('')}${cells.join('')}</div>`;
    el.querySelectorAll('[data-date]').forEach(c => c.onclick = () => { sel = c.dataset.date; draw(); });
    const dayEl = el.querySelector('[data-day]');
    if (sel && sel.startsWith(month)) {
      dayEl.innerHTML = `<div class="section-head"><h2>${new Date(sel + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' })}</h2></div><div data-list></div>`;
      renderCards(dayEl.querySelector('[data-list]'), byDay[sel] || [], { empty: 'No tracked shows on this day.', onChange: draw });
    } else dayEl.innerHTML = '';
  };
  const shift = n => { const [y, m] = month.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); month = d.toISOString().slice(0, 7); store.set('cal:month', month); sel = null; draw(); };
  el.querySelector('[data-prev]').onclick = () => shift(-1);
  el.querySelector('[data-next]').onclick = () => shift(1);
  el.querySelector('[data-all]').onchange = e => { showAll = e.target.checked; store.set('cal:all', showAll); draw(); };
  await draw();
}
