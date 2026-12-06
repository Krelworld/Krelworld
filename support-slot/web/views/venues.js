import { api, esc, attr, chip, toast, fail, sheet, formData } from '../lib.js';

const CAT = { main: 'Main Opportunities', moonshot: 'Moonshots', proposed: 'Proposed — awaiting your decision', excluded: 'Excluded' };

export async function render(el) {
  const venues = await api('/venues');
  el.innerHTML = `<div class="page-head"><div class="eyebrow">Rooms</div><h1>Venues</h1><p>Approve proposed venues to start scoring their shows. Capacities and booking policies show their sources. Each venue page shows its talent buyers, contact history and ways in — the Moonshot rooms are where relationships are built over time.</p></div>
    ${Object.entries(CAT).map(([cat, label]) => {
      const vs = venues.filter(v => v.category === cat); if (!vs.length) return '';
      return `<div class="section-head"><h2>${esc(label)}</h2><span class="count">${vs.length}</span></div><div class="cards two">${vs.map(v => venueCard(v)).join('')}</div>`;
    }).join('')}
    <div style="margin-top:1.4rem"><button data-add>＋ Propose a venue</button></div>`;
  el.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => api(`/venues/${b.dataset.slug}`, { method: 'PATCH', body: { category: b.dataset.cat, ...(b.dataset.cat === 'main' ? { horizon_months: 6 } : {}) } }).then(() => { toast(b.dataset.cat === 'main' ? 'Approved — shows here are now evaluated' : 'Updated'); render(el); }).catch(fail));
  el.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => editSheet(venues.find(v => v.slug === b.dataset.edit), () => render(el)));
  el.querySelector('[data-add]').onclick = () => sheet('Propose a venue', `<form class="stack"><label>Name</label><input name="name" required><label>Area</label><input name="area" placeholder="Cambridge"><label>Capacity (if known)</label><input name="capacity" type="number"><label>Notes</label><textarea name="notes"></textarea><button class="btn-gold">Add as proposed</button></form>`, {
    onMount: (b, close) => b.querySelector('form').onsubmit = e => { e.preventDefault(); api('/venues', { method: 'POST', body: { ...formData(e.target), category: 'proposed' } }).then(() => { close(); render(el); }).catch(fail); },
  });
}

function venueCard(v) {
  const b = v.booking || {};
  return `<div class="panel">
    <div class="row" style="justify-content:space-between;align-items:flex-start"><div><h3>${esc(v.name)}</h3><div class="small muted">${esc(v.area || '')}${v.capacity ? ` · cap. ${v.capacity}` : ''}${v.capacity_source ? ` <a href="${attr(v.capacity_source)}" target="_blank" rel="noopener" class="faint">(source)</a>` : ''} · ${v.upcoming} upcoming</div></div>
      <div class="chips">${v.category === 'main' ? chip(`Priority ${v.priority}`, v.priority === 1 ? 'gold' : '') : ''}${v.played_before ? chip('Played here', 'green') : ''}</div></div>
    ${b.policy ? `<p class="small" style="margin-top:.5rem">${esc(b.policy)}</p>` : ''}
    ${v.notes ? `<p class="small muted">${esc(v.notes)}</p>` : ''}
    ${v.contacts.filter(c => c.active).length ? `<div class="small" style="margin-top:.4rem">${v.contacts.filter(c => c.active).slice(0, 4).map(c => `${esc(c.name)} <span class="faint">${esc((c.role || '').replace(/_/g, ' '))}</span>`).join(' · ')}</div>` : ''}
    <div class="row" style="margin-top:.7rem;gap:.35rem">
      ${v.instagram ? `<a class="btn btn-ig btn-sm" href="https://www.instagram.com/${attr(v.instagram)}/" target="_blank" rel="noopener">@${esc(v.instagram)}</a>` : ''}
      ${v.website ? `<a class="btn btn-sm" href="${attr(v.website)}" target="_blank" rel="noopener">Website</a>` : ''}
      ${v.calendar_url ? `<a class="btn btn-sm" href="${attr(v.calendar_url)}" target="_blank" rel="noopener">Calendar</a>` : ''}
      ${v.category === 'proposed' ? `<button class="btn-sm btn-gold" data-cat="main" data-slug="${attr(v.slug)}">Approve for Main</button><button class="btn-sm" data-cat="excluded" data-slug="${attr(v.slug)}">Reject</button>` : ''}
      ${v.category === 'excluded' ? `<button class="btn-sm" data-cat="proposed" data-slug="${attr(v.slug)}">Reconsider</button>` : ''}
      ${['main', 'moonshot'].includes(v.category) ? `<a class="btn btn-sm ${v.category === 'moonshot' ? 'btn-gold' : ''}" href="#/venue/${attr(v.slug)}">Venue page${v.category === 'moonshot' ? ' &amp; relationship' : ''} →</a>` : ''}
      <button class="btn-sm btn-ghost" data-edit="${attr(v.slug)}">Edit</button>
    </div></div>`;
}

function editSheet(v, done) {
  sheet(`Edit ${v.name}`, `<form class="stack">
    <div class="grid2"><div><label>Category</label><select name="category">${Object.keys(CAT).map(c => `<option value="${c}" ${v.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
    <div><label>Priority (1 = highest)</label><input name="priority" type="number" min="1" max="5" value="${v.priority}"></div></div>
    <div class="grid2"><div><label>Look-ahead (months)</label><input name="horizon_months" type="number" value="${v.horizon_months}"></div><div><label>Capacity</label><input name="capacity" type="number" value="${attr(v.capacity ?? '')}"></div></div>
    <div class="grid2"><div><label>Instagram handle</label><input name="instagram" value="${attr(v.instagram || '')}" placeholder="only a confirmed handle"></div><div><label>Website</label><input name="website" value="${attr(v.website || '')}"></div></div>
    <label><input type="checkbox" name="played_before" ${v.played_before ? 'checked' : ''}> Viruette has played here</label>
    <label>Notes</label><textarea name="notes">${esc(v.notes || '')}</textarea><button class="btn-gold">Save</button></form>`, {
    onMount: (b, close) => b.querySelector('form').onsubmit = e => {
      e.preventDefault(); const f = formData(e.target); f.played_before = f.played_before ? 1 : 0; if (!f.instagram) f.instagram = null;
      api(`/venues/${v.slug}`, { method: 'PATCH', body: f }).then(() => { close(); toast('Saved'); done(); }).catch(fail);
    },
  });
}
