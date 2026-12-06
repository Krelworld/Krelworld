// Calendar: monthly grid and chronological agenda of tracked shows, plus Viruette's own dates
// (bookings, rehearsals, unavailability) with clash and spacing warnings, and ICS export.
import { api, esc, attr, todayStr, store, toast, fail, sheet, formData, fmtDate, PIPE_LABEL, chip } from '../lib.js';
import { renderCards } from '../card.js';

const KIND = { booking: ['Viruette gig', 'gold'], rehearsal: ['Rehearsal', 'blue'], unavailable: ['Unavailable', 'red'] };
const inRange = (d, b) => d >= b.date && d <= (b.end_date || b.date);
const addDays = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

export async function render(el) {
  let month = store.get('cal:month', todayStr().slice(0, 7));
  if (month < todayStr().slice(0, 7)) month = todayStr().slice(0, 7);
  let sel = null; let showAll = store.get('cal:all', false); let mode = store.get('cal:mode', 'month');
  el.innerHTML = `<div class="page-head"><div class="eyebrow">Plan</div><h1>Calendar</h1><p>Main Opportunities (gold) and Moonshots (blue), with your own gigs, rehearsals and unavailable dates. Clashes and gigs too close together are flagged, never hidden automatically — except dates you mark "whole band unavailable".</p></div>
    <div class="row" style="margin-bottom:.8rem;flex-wrap:wrap">
      <div class="segmented"><button data-mode="month">Month</button><button data-mode="agenda">Agenda</button></div>
      <span data-nav class="row"><button data-prev>‹</button><h2 data-title style="min-width:11rem;text-align:center;margin:0"></h2><button data-next>›</button></span>
      <span class="spacer" style="flex:1"></span>
      <label class="chip chip-toggle" style="margin:0"><input type="checkbox" data-all ${showAll ? 'checked' : ''}> Include excluded</label>
      <button class="btn-gold" data-add-band>＋ Band date</button>
      <a class="btn" href="/api/calendar.ics" download>⇩ .ics</a>
    </div>
    <div data-cal></div><div data-day style="margin-top:1rem"></div>
    <div class="section-head"><h2>Your dates</h2></div><div data-band></div>`;

  let band = [];
  const loadBand = async () => { band = await api('/band-dates'); drawBand(); };
  const drawBand = () => {
    el.querySelector('[data-band]').innerHTML = band.length ? `<div class="panel" style="padding:0"><div class="table-wrap"><table><tbody>${band.map(b => `<tr>
      <td class="nowrap">${esc(b.date)}${b.end_date && b.end_date !== b.date ? ' → ' + esc(b.end_date) : ''}${b.time ? ` <span class="faint">${esc(b.time)}</span>` : ''}</td>
      <td>${chip(KIND[b.kind][0], KIND[b.kind][1])}${b.kind === 'unavailable' && b.blocks ? ' ' + chip('excludes shows', 'red') : ''}</td>
      <td>${esc(b.title || '')}${b.venue ? ` <span class="muted">@ ${esc(b.venue)}</span>` : ''}${b.who ? ` <span class="muted">(${esc(b.who)})</span>` : ''}${b.notes ? `<div class="small faint">${esc(b.notes)}</div>` : ''}</td>
      <td class="nowrap"><button class="btn-sm btn-ghost" data-edit-band="${b.id}">Edit</button><button class="btn-sm btn-ghost btn-danger" data-del-band="${b.id}">Delete</button></td></tr>`).join('')}</tbody></table></div></div>`
      : '<p class="small muted">No band dates yet. Add your gigs, rehearsals and any dates someone is away.</p>';
    el.querySelectorAll('[data-del-band]').forEach(x => x.onclick = async () => { if (!confirm('Delete this date?')) return; try { await api(`/band-dates/${x.dataset.delBand}`, { method: 'DELETE' }); toast('Deleted'); await loadBand(); draw(); } catch (e) { fail(e); } });
    el.querySelectorAll('[data-edit-band]').forEach(x => x.onclick = () => bandSheet(band.find(b => b.id === +x.dataset.editBand), async () => { await loadBand(); draw(); }));
  };

  const draw = async () => {
    el.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
    el.querySelector('[data-nav]').style.visibility = mode === 'month' ? 'visible' : 'hidden';
    if (mode === 'agenda') return drawAgenda();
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
      const evs = byDay[ds] || []; const mine = band.filter(b => inRange(ds, b));
      const blocked = mine.some(b => b.kind === 'unavailable' && b.blocks);
      cells.push(`<div class="day${ds === todayStr() ? ' today' : ''}${ds === sel ? ' sel' : ''}${blocked ? ' blackout' : ''}" data-date="${ds}"><div class="d">${d}</div>
        ${mine.map(b => `<span class="ev band-${b.kind}">${b.kind === 'booking' ? '★ ' : b.kind === 'rehearsal' ? '♪ ' : '✕ '}${esc(b.title || KIND[b.kind][0])}</span>`).join('')}
        ${evs.slice(0, 4).map(e => `<span class="ev ${e.category}${(e.scores.stars || e.scores.music_stars || 0) >= 4 ? ' good' : ''}">${esc(e.headliner?.name || e.title)}</span>`).join('')}${evs.length > 4 ? `<span class="faint">+${evs.length - 4}</span>` : ''}</div>`);
    }
    el.querySelector('[data-cal]').innerHTML = `<div class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<div class="dow">${d}</div>`).join('')}${cells.join('')}</div>`;
    el.querySelectorAll('[data-date]').forEach(c => c.onclick = () => { sel = c.dataset.date; draw(); });
    const dayEl = el.querySelector('[data-day]');
    if (sel && sel.startsWith(month)) {
      const mine = band.filter(b => inRange(sel, b));
      dayEl.innerHTML = `<div class="section-head"><h2>${new Date(sel + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' })}</h2><button class="btn-sm" data-add-here>＋ Band date</button></div>
        ${mine.map(b => `<p>${chip(KIND[b.kind][0], KIND[b.kind][1])} ${esc(b.title || '')}${b.who ? ` (${esc(b.who)})` : ''}</p>`).join('')}<div data-list></div>`;
      dayEl.querySelector('[data-add-here]').onclick = () => bandSheet({ date: sel }, async () => { await loadBand(); draw(); });
      renderCards(dayEl.querySelector('[data-list]'), byDay[sel] || [], { empty: 'No tracked shows on this day.', onChange: draw });
    } else dayEl.innerHTML = '';
  };

  const drawAgenda = async () => {
    const from = todayStr(); const to = addDays(from, 365);
    const r = await api(`/events?list=calendar&from=${from}&to=${to}&sort=date&limit=1000${showAll ? '&dismissed=1' : ''}`);
    // Agenda: your own dates, plus shows you are acting on or rated 3★+, in date order.
    const items = r.items.filter(e => showAll ? true : e.eligibility !== 'excluded' && (!['discovered', 'dismissed'].includes(e.pipeline) || (e.scores.stars || e.scores.music_stars || 0) >= 3));
    const rows = [...items.map(e => ({ date: e.date, e })), ...band.filter(b => (b.end_date || b.date) >= from).map(b => ({ date: b.date, b }))].sort((a, b) => a.date.localeCompare(b.date) || (a.b ? -1 : 1));
    let lastMonth = '';
    el.querySelector('[data-day]').innerHTML = '';
    el.querySelector('[data-cal]').innerHTML = rows.length ? `<div class="agenda">${rows.map(x => {
      const mh = x.date.slice(0, 7) !== lastMonth ? `<h3 class="eyebrow" style="margin:1rem 0 .3rem">${new Date(x.date + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</h3>` : ''; lastMonth = x.date.slice(0, 7);
      if (x.b) return `${mh}<div class="src row"><span class="nowrap" style="width:6.5rem">${esc(fmtDate(x.date))}</span>${chip(KIND[x.b.kind][0], KIND[x.b.kind][1])}<span class="grow">${esc(x.b.title || '')}${x.b.venue ? ` @ ${esc(x.b.venue)}` : ''}${x.b.who ? ` (${esc(x.b.who)})` : ''}</span></div>`;
      const e = x.e; const w = (e.band_warnings || []).filter(w => w.level !== 'info');
      return `${mh}<div class="src row"><span class="nowrap" style="width:6.5rem">${esc(fmtDate(e.date))}</span><span class="chip ${e.category === 'moonshot' ? 'blue' : 'gold'}">${e.category === 'moonshot' ? 'Moonshot' : 'Main'}</span>
        <a class="grow" href="#/event/${e.id}">${esc(e.headliner?.name || e.title)} <span class="muted">· ${esc(e.venue)}</span></a>
        ${e.pipeline && !['discovered', 'dismissed'].includes(e.pipeline) ? chip(PIPE_LABEL[e.pipeline], 'gold') : ''}${w.map(x => `<span class="chip ${x.level === 'warn' ? 'amber' : 'red'}" title="${attr(x.text)}">${x.kind === 'spacing' ? '⇆' : '⚠'}</span>`).join('')}</div>`;
    }).join('')}</div>` : '<p class="muted">Nothing in the next twelve months yet.</p>';
  };

  const shift = n => { const [y, m] = month.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); month = d.toISOString().slice(0, 7); store.set('cal:month', month); sel = null; draw(); };
  el.querySelector('[data-prev]').onclick = () => shift(-1);
  el.querySelector('[data-next]').onclick = () => shift(1);
  el.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; store.set('cal:mode', mode); draw(); });
  el.querySelector('[data-all]').onchange = e => { showAll = e.target.checked; store.set('cal:all', showAll); draw(); };
  el.querySelector('[data-add-band]').onclick = () => bandSheet({ date: sel || todayStr() }, async () => { await loadBand(); draw(); });
  await loadBand();
  await draw();
}

export function bandSheet(b = {}, done) {
  const kind = b.kind || 'booking';
  sheet(b.id ? 'Edit band date' : 'Add band date', `<form class="stack">
    <div class="segmented" data-kinds>${Object.entries(KIND).map(([k, v]) => `<button type="button" data-k="${k}" class="${k === kind ? 'on' : ''}">${v[0]}</button>`).join('')}</div>
    <input type="hidden" name="kind" value="${kind}">
    <div class="grid2"><div><label>Date</label><input type="date" name="date" value="${attr(b.date || '')}" required></div><div><label>Until (optional)</label><input type="date" name="end_date" value="${attr(b.end_date && b.end_date !== b.date ? b.end_date : '')}"></div></div>
    <div class="grid2"><div><label>Title</label><input name="title" value="${attr(b.title || '')}" placeholder="e.g. Album release show / Tom away"></div><div><label>Time</label><input type="time" name="time" value="${attr(b.time || '')}"></div></div>
    <div data-only="booking"><label>Venue</label><input name="venue" value="${attr(b.venue || '')}">
      <label><input type="checkbox" name="local" ${b.local === 0 ? '' : 'checked'}> Boston-area gig (counts for spacing warnings)</label></div>
    <div data-only="unavailable"><label>Who is unavailable</label><input name="who" value="${attr(b.who || '')}" placeholder="Blank = whole band">
      <label><input type="checkbox" name="blocks" ${b.blocks ? 'checked' : ''}> Exclude shows on these dates (otherwise they're only flagged)</label></div>
    <label>Notes</label><textarea name="notes" rows="2">${esc(b.notes || '')}</textarea>
    <p class="small faint" data-warn></p>
    <button class="btn-gold">Save</button></form>`, {
    onMount: (body, close) => {
      const f = body.querySelector('form');
      const showKind = k => { f.kind.value = k; body.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', x.dataset.k === k)); body.querySelectorAll('[data-only]').forEach(x => { x.hidden = x.dataset.only !== k; }); };
      body.querySelectorAll('[data-k]').forEach(x => x.onclick = () => showKind(x.dataset.k));
      showKind(kind);
      f.onsubmit = async e => {
        e.preventDefault();
        const v = formData(f);
        const payload = { kind: v.kind, date: v.date, end_date: v.end_date || null, title: v.title || null, time: v.time || null, notes: v.notes || null,
          venue: v.kind === 'booking' ? v.venue || null : null, local: v.kind === 'booking' ? !!f.local.checked : true,
          who: v.kind === 'unavailable' ? v.who || null : null, blocks: v.kind === 'unavailable' ? !!f.blocks.checked : false };
        try {
          const r = b.id ? await api(`/band-dates/${b.id}`, { method: 'PATCH', body: payload }) : await api('/band-dates', { method: 'POST', body: payload });
          const w = r.warnings || [];
          toast(w.length ? `Saved — note: ${w[0].text}` : 'Saved — shows re-checked for clashes');
          close(); done?.();
        } catch (err) { fail(err); }
      };
    },
  });
}
