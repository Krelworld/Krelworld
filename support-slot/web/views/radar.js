import { api, esc, attr, stars, nat, toast, fail, shortDate, sheet } from '../lib.js';

const KIND = { itinerary_gap: 'Gap in a North-East run', northeast_dates: 'Playing the North-East', boston_announced: 'Boston date announced', tour_announced: 'Tour announced' };

export async function render(el) {
  const [r, news] = await Promise.all([api('/radar'), api('/news').catch(() => null)]);
  el.innerHTML = `<div class="page-head"><div class="eyebrow">Speculative</div><h1>On the Radar</h1><p>${esc(r.note)}</p></div>
    ${news ? newsHtml(news) : ''}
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
  el.querySelectorAll('[data-news-dismiss]').forEach(b => b.onclick = () => api(`/news/${b.dataset.newsDismiss}`, { method: 'PATCH', body: { dismissed: true } }).then(() => render(el)).catch(fail));
  el.querySelectorAll('[data-news-watch]').forEach(b => b.onclick = () => api('/artists', { method: 'POST', body: { name: b.dataset.newsWatch, reason: `Tour news: ${b.dataset.title}`.slice(0, 200), watch: true } })
    .then(() => { toast(`Watching ${b.dataset.newsWatch} — you'll be alerted when a Boston date appears`); render(el); }).catch(fail));
  el.querySelector('[data-news-scan]')?.addEventListener('click', e => { e.target.disabled = true; e.target.textContent = 'Checking…';
    api('/news/scan', { method: 'POST' }).then(s => { toast(`${s.stored} new tour stor${s.stored === 1 ? 'y' : 'ies'}${s.boston ? `, ${s.boston} naming Boston` : ''}`); render(el); }).catch(err => { fail(err); render(el); }); });
  el.querySelector('[data-news-toggle]')?.addEventListener('change', e => api('/news/settings', { method: 'PATCH', body: { enabled: e.target.checked } }).then(() => toast('Saved')).catch(fail));
  el.querySelectorAll('[data-feed]').forEach(c => c.onchange = () => { const off = new Set(news.settings.disabled); c.checked ? off.delete(c.dataset.feed) : off.add(c.dataset.feed); api('/news/settings', { method: 'PATCH', body: { disabled: [...off] } }).then(() => toast('Saved')).catch(fail); });
  el.querySelectorAll('[data-dismiss]').forEach(b => b.onclick = () => api(`/radar/${b.dataset.dismiss}`, { method: 'PATCH', body: { dismissed: true } }).then(() => render(el)).catch(fail));
  el.querySelectorAll('[data-unwatch]').forEach(b => b.onclick = () => api(`/artists/${b.dataset.unwatch}/watch`, { method: 'POST', body: { watch: false } }).then(() => render(el)).catch(fail));
  el.querySelector('[data-add]').onclick = () => sheet('Watch an artist', `<form class="stack"><label>Artist name</label><input name="name" required><label>Why (optional)</label><input name="reason" placeholder="e.g. touring the UK in spring, perfect fit"><button class="btn-gold">Add to watchlist</button></form>`, {
    onMount: (b, close) => b.querySelector('form').onsubmit = async e => { e.preventDefault(); try { await api('/artists', { method: 'POST', body: { name: e.target.name.value, reason: e.target.reason.value, watch: true } }); close(); toast('Watching'); render(el); } catch (err) { fail(err); } },
  });
}

function newsHtml(n) {
  const st = n.settings;
  return `<div class="section-head"><h2>Tour news <span class="muted small">${n.items.length}</span></h2><button class="btn-sm" data-news-scan>Check feeds now</button></div>
    <p class="small muted">Tour stories from music-news feeds that name Boston, or announce North American dates. Read ${st.enabled ? `every ${st.burst_every_min} min on weekday mornings (${st.burst_from}:00–${st.burst_to}:00, when most tours are announced) and every ${st.every_min / 60 >= 1 ? `${+(st.every_min / 60).toFixed(1)} h` : `${st.every_min} min`} otherwise` : 'only when you check'}${n.last_scan ? ` · last checked ${esc(shortDate(n.last_scan))} ${esc(new Date(n.last_scan).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }))}` : ''}. A story is a lead: it doesn't mean a support slot exists.</p>
    <div class="cards">${n.items.map(i => {
      const who = i.artists[0]?.name || i.subject;
      return `<div class="card"><div class="card-main" style="grid-template-columns:1fr auto;cursor:default"><div>
        <div class="when">${i.boston ? '<span class="gold">Names Boston</span>' : 'North American dates'} <span class="dim">· ${esc(i.feed_name)}${i.published_at ? ` · ${esc(shortDate(i.published_at))}` : ''}</span></div>
        <h3 style="font-size:1rem"><a href="${attr(i.url)}" target="_blank" rel="noopener">${esc(i.title)}</a></h3>
        ${i.venues.length ? `<div class="venue">${i.venues.map(v => `<a href="#/venue/${v.slug}">${esc(v.name)}</a>`).join(' · ')}</div>` : ''}
        ${i.boston_lines.length ? `<div class="summary">${i.boston_lines.slice(0, 3).map(l => esc(l)).join('<br>')}</div>` : ''}
        ${i.artists.length ? `<div class="small">${i.artists.map(a => `<a href="#/artist/${a.id}">${esc(a.name)}</a> ${nat(a.country)}`).join(', ')}</div>` : ''}</div>
        <div class="right">${i.music_stars ? stars(i.music_stars) : ''}
          ${i.watched ? '<span class="chip gold">Watching</span>' : who ? `<button class="btn-sm" data-news-watch="${attr(who)}" data-title="${attr(i.title)}">Watch ${esc(who.length > 22 ? 'act' : who)}</button>` : ''}
          <button class="btn-sm btn-ghost" data-news-dismiss="${i.id}">Dismiss</button></div></div></div>`;
    }).join('') || '<div class="empty small">No tour stories yet. They appear here as feeds publish them.</div>'}</div>
    <details style="margin:.4rem 0 1rem"><summary class="small muted" style="cursor:pointer">Feeds</summary><div class="panel" style="margin-top:.4rem">
      <label class="small"><input type="checkbox" data-news-toggle ${st.enabled ? 'checked' : ''}> Read feeds automatically</label>
      ${n.feeds.map(f => `<div class="src"><label class="small" style="margin:0"><input type="checkbox" data-feed="${attr(f.key)}" ${f.enabled ? 'checked' : ''}> <strong>${esc(f.name)}</strong></label>${f.note ? ` <span class="small faint">${esc(f.note)}</span>` : ''}
        <div class="small ${f.error ? 'red' : 'faint'}">${f.error ? esc(f.error) : f.ok_at ? `OK ${esc(shortDate(f.ok_at))} · ${f.items} stories in feed` : 'not read yet'}</div></div>`).join('')}
      <p class="note">BrooklynVegan and Consequence publish feeds but ask automated readers not to use them, so they're left out.</p></div></details>`;
}
