import { api, esc, attr, stars, nat, toast, fail, shortDate, sheet } from '../lib.js';

const KIND = { itinerary_gap: 'Gap in a North-East run', northeast_dates: 'Playing the North-East', boston_announced: 'Boston date announced', tour_announced: 'Tour announced' };

export async function render(el) {
  const r = await api('/radar');
  el.innerHTML = `<div class="page-head"><div class="eyebrow">Speculative</div><h1>On the Radar</h1><p>${esc(r.note)}</p></div>
    <div class="section-head"><h2>Leads</h2></div>
    <div class="cards">${r.leads.map(l => {
      const d = l.detail || {};
      return `<div class="card"><div class="card-main" style="grid-template-columns:1fr auto;cursor:default">
        <div><div class="when">${esc(KIND[l.kind] || l.kind)}${l.window_start ? ` <span class="dim">· ${esc(l.window_start)}${l.window_end ? ' → ' + esc(l.window_end) : ''}</span>` : ''}</div>
        <h3><a href="#/artist/${l.artist_id}">${esc(l.name)}</a> ${nat(l.country)}</h3>
        ${d.cities ? `<div class="venue">${d.cities.map(esc).join(' · ')}</div>` : ''}
        ${d.gaps?.length ? `<div class="summary">Open days: ${d.gaps.map(esc).join('; ')}</div>` : ''}
        ${d.dates ? `<div class="summary">${esc(d.dates)}</div>` : ''}${d.note ? `<div class="small faint" style="margin-top:.3rem">${esc(d.note)}</div>` : ''}
        ${d.source_url || d.sources ? `<div class="small faint">${d.source_url ? `<a href="${attr(d.source_url)}" target="_blank" rel="noopener">source</a>` : esc((d.sources || []).join(', '))}</div>` : ''}</div>
        <div class="right">${stars(l.music_stars)}<button class="btn-sm btn-ghost" data-dismiss="${l.id}">Dismiss</button></div></div></div>`;
    }).join('') || '<div class="empty">No leads right now. Leads come from tour itineraries (Ticketmaster key needed for automatic itineraries) and your watchlist.</div>'}</div>
    <div class="section-head"><h2>Watchlist</h2><button data-add>＋ Watch an artist</button></div>
    <div class="panel" style="padding:0"><div class="table-wrap"><table><thead><tr><th>Artist</th><th>Why</th><th>Tour dates</th><th>Next Boston show</th><th></th></tr></thead><tbody>
    ${r.watchlist.map(w => `<tr><td><a href="#/artist/${w.artist_id}">${esc(w.name)}</a> ${nat(w.country)}</td><td class="small muted">${esc(w.reason || '')}</td><td class="num">${w.tour_dates}</td><td>${w.next_boston ? `<span class="gold">${esc(w.next_boston)}</span>` : '<span class="faint">none yet</span>'}</td><td><button class="btn-sm btn-ghost" data-unwatch="${w.artist_id}">Remove</button></td></tr>`).join('') || '<tr><td colspan="5" class="muted">Nobody on the watchlist yet. You will be alerted when a watched artist announces a Boston date.</td></tr>'}
    </tbody></table></div></div>`;
  el.querySelectorAll('[data-dismiss]').forEach(b => b.onclick = () => api(`/radar/${b.dataset.dismiss}`, { method: 'PATCH', body: { dismissed: true } }).then(() => render(el)).catch(fail));
  el.querySelectorAll('[data-unwatch]').forEach(b => b.onclick = () => api(`/artists/${b.dataset.unwatch}/watch`, { method: 'POST', body: { watch: false } }).then(() => render(el)).catch(fail));
  el.querySelector('[data-add]').onclick = () => sheet('Watch an artist', `<form class="stack"><label>Artist name</label><input name="name" required><label>Why (optional)</label><input name="reason" placeholder="e.g. touring the UK in spring, perfect fit"><button class="btn-gold">Add to watchlist</button></form>`, {
    onMount: (b, close) => b.querySelector('form').onsubmit = async e => { e.preventDefault(); try { await api('/artists', { method: 'POST', body: { name: e.target.name.value, reason: e.target.reason.value, watch: true } }); close(); toast('Watching'); render(el); } catch (err) { fail(err); } },
  });
}
