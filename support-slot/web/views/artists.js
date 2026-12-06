// Artist database: list + profile (identity, locality evidence, music fit, representation, Instagram).
import { api, esc, attr, stars, nat, chip, toast, fail, formData, locLabel, ago, shortDate, igSearch, spotifySearch, store, sheet } from '../lib.js';
import { renderCards } from '../card.js';

export async function render(el, ctx) {
  if (ctx.view === 'artist') return profile(el, +ctx.arg);
  const f = store.get('filters:artists', { sort: 'music' });
  el.innerHTML = `
    <div class="page-head"><div class="eyebrow">Persistent database</div><h1>Artists</h1>
      <p>Every act seen on a bill, with identity, locality evidence, musical fit and representation. Research is cached and only repeated when it is stale.</p></div>
    <div class="filters">
      <input type="search" name="q" placeholder="Search any artist…" value="${attr(f.q || '')}">
      <select name="sort"><option value="music" ${f.sort === 'music' ? 'selected' : ''}>Musical fit</option><option value="upcoming" ${f.sort === 'upcoming' ? 'selected' : ''}>Most upcoming shows</option><option value="name" ${f.sort === 'name' ? 'selected' : ''}>Name</option></select>
      <select name="locality"><option value="">Any locality</option><option value="local" ${f.locality === 'local' ? 'selected' : ''}>Local</option><option value="touring" ${f.locality === 'touring' ? 'selected' : ''}>Touring</option><option value="unknown" ${f.locality === 'unknown' ? 'selected' : ''}>Unknown</option></select>
      <select name="identity"><option value="">Any identity status</option><option value="ambiguous" ${f.identity === 'ambiguous' ? 'selected' : ''}>Ambiguous name</option><option value="unresolved" ${f.identity === 'unresolved' ? 'selected' : ''}>Not yet researched</option><option value="likely" ${f.identity === 'likely' ? 'selected' : ''}>Likely</option><option value="verified" ${f.identity === 'verified' ? 'selected' : ''}>Verified</option><option value="manual" ${f.identity === 'manual' ? 'selected' : ''}>Confirmed by you</option></select>
      <label class="chip chip-toggle" style="margin:0"><input type="checkbox" name="watch" ${f.watch ? 'checked' : ''}> Watchlist</label>
      <label class="chip chip-toggle" style="margin:0"><input type="checkbox" name="all" ${f.all ? 'checked' : ''}> Include past-only</label>
    </div><div class="count" data-count></div>
    <div class="panel" style="padding:0;margin-top:.5rem"><div class="table-wrap"><table><thead><tr><th>Artist</th><th>Locality</th><th>Fit</th><th class="hide-sm">Identity</th><th>Shows</th><th>Researched</th></tr></thead><tbody data-rows></tbody></table></div></div>`;
  const load = async () => {
    const p = new URLSearchParams({ sort: f.sort || 'music' });
    for (const k of ['q', 'locality', 'identity']) if (f[k]) p.set(k, f[k]);
    if (f.watch) p.set('watch', '1'); if (f.all) p.set('upcoming', '0');
    const r = await api(`/artists?${p}`);
    el.querySelector('[data-count]').textContent = `${r.total} artists`;
    el.querySelector('[data-rows]').innerHTML = r.items.map(a => `<tr>
      <td><a href="#/artist/${a.id}" class="serif" style="font-size:1rem">${esc(a.name)}</a> ${nat(a.country)}${a.watch ? ' <span class="gold" title="On your watchlist">◎</span>' : ''}${a.links?.instagram ? ` <a href="${attr(a.links.instagram)}" target="_blank" rel="noopener" class="small">IG</a>` : ''}<div class="small faint">${esc(a.base || '')}</div></td>
      <td>${locLabel(a.locality)}${a.manual?.locality ? ' <span class="faint small">(you)</span>' : ''}</td>
      <td>${stars(a.music_stars)}</td>
      <td class="small">${esc(a.identity_confidence)}</td>
      <td class="num">${a.upcoming}</td>
      <td class="small muted">${a.last_researched_at ? esc(ago(a.last_researched_at)) : '—'}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">No artists match.</td></tr>';
  };
  let t;
  el.querySelector('.filters').addEventListener('input', e => {
    const n = e.target.name; f[n] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    store.set('filters:artists', f); clearTimeout(t); t = setTimeout(load, n === 'q' ? 250 : 0);
  });
  await load();
}

async function profile(el, id) {
  const a = await api(`/artists/${id}`);
  const m = a.music || {};
  const ig = a.links?.instagram;
  const reload = () => profile(el, id);
  el.innerHTML = `
    <div class="page-head"><a href="#/artists" class="small">← Artists</a>
      <h1>${esc(a.name)} ${nat(a.country)}</h1>
      <p>${[a.base && `Based in ${esc(a.base)}`, a.hometown && `from ${esc(a.hometown)}`, a.label && `on ${esc(a.label)}`, a.disambiguation && esc(a.disambiguation)].filter(Boolean).join(' · ') || '<span class="faint">No base or label on record yet</span>'}</p>
      <div class="row" style="margin-top:.8rem">
        ${ig ? `<a class="btn btn-ig" style="font-size:1rem;padding:.6rem 1.1rem" href="${attr(ig)}" target="_blank" rel="noopener">◉ Instagram ${a.instagram_status === 'unverified' ? '<span class="faint small">(unverified)</span>' : ''}</a>`
             : `<a class="btn btn-ig" style="font-size:1rem;padding:.6rem 1.1rem" href="${attr(igSearch(a.name))}" target="_blank" rel="noopener">◉ Find on Instagram</a>`}
        <button data-ig-edit>${ig ? 'Change handle' : 'Confirm handle'}</button>
        <a class="btn" href="${attr(a.links?.spotify || spotifySearch(a.name))}" target="_blank" rel="noopener">Spotify</a>
        ${a.links?.bandcamp ? `<a class="btn" href="${attr(a.links.bandcamp)}" target="_blank" rel="noopener">Bandcamp</a>` : ''}
        ${a.links?.website ? `<a class="btn" href="${attr(a.links.website)}" target="_blank" rel="noopener">Website</a>` : ''}
        ${a.mbid ? `<a class="btn" href="https://musicbrainz.org/artist/${attr(a.mbid)}" target="_blank" rel="noopener">MusicBrainz</a>` : ''}
        <button data-watch class="${a.watch ? 'on' : ''}">${a.watch ? '◎ Watching' : '◎ Watch'}</button>
      </div>
      ${ig && a.links?._instagram_source ? `<p class="small faint">Instagram source: ${esc(a.links._instagram_source)}</p>` : ''}
    </div>
    <div class="grid2">
      <div class="stack">
        <section class="panel"><h3>Musical fit ${stars(a.music_stars)} <span class="muted num small">${m.score ?? ''}</span></h3>
          <dl class="kv"><dt>Direct similarity</dt><dd>${m.direct ?? '<span class="faint">unknown</span>'}</dd><dt>Audience crossover</dt><dd>${m.crossover ?? '<span class="faint">unknown</span>'}</dd><dt>Confidence</dt><dd>${Math.round((m.confidence || 0) * 100)}%</dd></dl>
          <ul class="reasons">${(m.reasons || []).map(r => `<li>${esc(r)}</li>`).join('')}</ul>
          ${(a.tags || []).length ? `<div class="chips" style="margin-top:.5rem">${[...new Set(a.tags.map(t => String(t.tag).toLowerCase()))].slice(0, 14).map(t => chip(t)).join('')}</div>` : ''}
          ${(a.similar || []).length ? `<p class="small muted" style="margin-top:.5rem">Similar (Last.fm): ${a.similar.slice(0, 10).map(s => esc(s.name)).join(', ')}</p>` : ''}
          <form data-manual-music class="row" style="margin-top:.8rem"><input name="music_score" type="number" min="0" max="100" placeholder="Your fit score" value="${attr(a.manual?.music_score ?? '')}" style="width:9rem"><input name="music_note" class="grow" placeholder="Why (e.g. heard them live)" value="${attr(a.manual?.music_note || '')}"><button>Save</button></form>
          <p class="small faint">A score you enter here replaces the calculated one everywhere.</p>
        </section>
        <section class="panel"><h3>Locality: ${locLabel(a.locality)}</h3>
          <p class="small muted">Judged on where they are based now and their role on the tour — not where they come from.</p>
          <div class="row" style="margin:.5rem 0"><button class="btn-sm ${a.manual?.locality === 'local' ? 'on' : ''}" data-loc="local">Confirm local</button><button class="btn-sm ${a.manual?.locality === 'touring' ? 'on' : ''}" data-loc="touring">Confirm touring</button>${a.manual?.locality ? '<button class="btn-sm btn-ghost" data-loc="">Back to automatic</button>' : ''}</div>
          <ul class="reasons">${(a.locality_evidence || []).slice().reverse().map(e => `<li><span class="loc-${e.value}">${esc(e.value)}</span> (${Math.round((e.strength || 0) * 100)}%) — ${esc(e.note || e.kind)} <span class="faint">· ${esc(e.source || '')}</span></li>`).join('') || '<li class="muted">No evidence yet.</li>'}</ul>
        </section>
        <section class="panel"><h3>Identity</h3>
          <p class="small">Status: <strong>${esc(a.identity_confidence)}</strong>${a.research_confidence ? ` · research confidence ${Math.round(a.research_confidence * 100)}%` : ''} · last researched ${a.last_researched_at ? esc(ago(a.last_researched_at)) : 'never'}</p>
          ${a.identity_confidence === 'ambiguous' && a.compat?.mb_candidates?.length ? `<p class="small loc-unknown">Several artists share this name. Which one is playing?</p><ul class="clean">${a.compat.mb_candidates.map(c => `<li class="src"><button class="btn-sm" data-mbid="${attr(c.id)}">This one</button> ${esc(c.name)} ${c.country ? nat(c.country) : ''} <span class="small muted">${esc([c.disambiguation, c.area, c['life-span']?.begin].filter(Boolean).join(' · '))}</span></li>`).join('')}</ul><button class="btn-sm btn-ghost" data-none>None of these</button>` : ''}
          <div class="row" style="margin-top:.6rem"><button data-research>Re-run research</button>${a.ai?.enabled ? `<button data-rep title="Uses Claude with web search; every item keeps its source link">${a.ai.research && a.ai.research.days <= a.ai.research.fresh_days ? 'Deep Research again' : 'Deep Research: agents &amp; management'}</button>` : '<span class="small faint">AI research is off — add an Anthropic API key in Settings to enable Deep Research.</span>'}</div>
          ${a.ai?.enabled ? `<p class="small faint">${a.ai.research ? `Last AI research ${Math.round(a.ai.research.days)} days ago (${a.ai.research.days <= a.ai.research.fresh_days ? `fresh for ${a.ai.research.fresh_days} days; running again costs money` : 'older than your freshness window'}). ` : ''}Each Deep Research costs about $${(a.ai.typical_usd || 0.6).toFixed(2)} at list prices and counts toward your spending cap.</p>` : ''}
          <p class="small faint">Automated research uses MusicBrainz and (with a key) Last.fm. Representation research needs the AI assistant enabled in Settings.</p>
        </section>
      </div>
      <div class="stack">
        <section class="panel"><h3>Representation</h3>
          ${repList('Management', a.management)}${repList('Booking agents', a.agents)}
          ${a.compat?.representation_at ? `<p class="small faint">Web research ${esc(ago(a.compat.representation_at))}. Only items with a citing source are kept; verify before contacting.</p>` : ''}
          <details><summary class="small gold" style="cursor:pointer">Add manually</summary>
            <form data-add-rep class="stack" style="margin-top:.5rem">
              <div class="grid2"><div><label>Type</label><select name="kind"><option value="agents">Booking agent</option><option value="management">Management</option></select></div><div><label>Territory</label><input name="territory" placeholder="North America"></div></div>
              <div class="grid2"><div><label>Person</label><input name="name"></div><div><label>Company / agency</label><input name="company"></div></div>
              <div class="grid2"><div><label>Public email</label><input name="email" type="email"></div><div><label>Where you found it</label><input name="source_url" placeholder="URL or 'told in person'" required></div></div>
              <button class="btn-gold">Add</button></form></details>
        </section>
        <section class="panel"><h3>Scale &amp; notes</h3>
          <form data-details class="stack">
            <div class="grid2"><div><label>Typical headline room</label><select name="scale_tier"><option value="">Unknown</option>${['small', 'club', 'club_large', 'theatre', 'arena'].map(s => `<option ${a.scale_tier === s ? 'selected' : ''} value="${s}">${s.replace('_', ' ')}</option>`).join('')}</select></div>
            <div><label>Country (ISO)</label><input name="country" maxlength="2" value="${attr(a.country || '')}"></div></div>
            <div class="grid2"><div><label>Current base</label><input name="base" value="${attr(a.base || '')}"></div><div><label>Label</label><input name="label" value="${attr(a.label || '')}"></div></div>
            <label>Notes</label><textarea name="notes">${esc(a.notes || '')}</textarea><button>Save</button></form>
        </section>
        ${a.performances.length ? `<section class="panel"><h3>With Viruette</h3>${a.performances.map(p => `<div class="src">${esc(p.date || '')} · ${esc(p.venue_name || '')} · ${esc(p.assessment || '')}</div>`).join('')}</section>` : ''}
        ${a.tour_dates.length ? `<section class="panel"><h3>Tour dates</h3><div class="table-wrap"><table><tbody>${a.tour_dates.map(t => `<tr><td class="num">${esc(t.date)}</td><td>${esc(t.city || '')}${t.region ? ', ' + esc(t.region) : ''}</td><td class="small muted">${esc(t.venue || '')}</td><td class="small faint">${t.url ? `<a href="${attr(t.url)}" target="_blank" rel="noopener">${esc(t.source)}</a>` : esc(t.source)}</td></tr>`).join('')}</tbody></table></div></section>` : ''}
      </div>
    </div>
    <div class="section-head"><h2>Boston-area shows</h2></div><div data-events></div>`;
  renderCards(el.querySelector('[data-events]'), a.events, { empty: 'No Boston-area shows in the database.', onChange: reload });

  const patch = (body, msg) => api(`/artists/${id}`, { method: 'PATCH', body }).then(() => { toast(msg); reload(); }).catch(fail);
  el.querySelector('[data-ig-edit]').onclick = () => sheet('Instagram handle', `<form class="stack"><p class="small muted">Only enter a handle you have confirmed belongs to this act (linked from their site, Bandcamp or Spotify, or tagged by the venue). It is remembered.</p>
    <input name="ig" placeholder="@handle or profile URL" value="${attr(ig || '')}"><div class="row"><button class="btn-gold">Save as verified</button>${ig ? '<button type="button" class="btn-ghost btn-danger" data-clear>Remove</button>' : ''}</div></form>`, {
    onMount: (b, close) => {
      b.querySelector('form').onsubmit = e => {
        e.preventDefault(); const v = e.target.ig.value.trim().replace(/^@/, '');
        const h = v.match(/instagram\.com\/([A-Za-z0-9._]+)/)?.[1] || v;
        if (!/^[A-Za-z0-9._]{1,30}$/.test(h)) return toast('That is not a valid Instagram handle', 'err');
        close(); patch({ links: { instagram: `https://www.instagram.com/${h}/` }, instagram_status: 'verified' }, 'Instagram handle saved');
      };
      b.querySelector('[data-clear]')?.addEventListener('click', () => { close(); patch({ links: { instagram: null } }, 'Removed'); });
    },
  });
  el.querySelector('[data-watch]').onclick = () => api(`/artists/${id}/watch`, { method: 'POST', body: { watch: !a.watch } }).then(() => { toast(a.watch ? 'Removed from watchlist' : 'Watching — you will be alerted when a Boston date appears'); reload(); }).catch(fail);
  el.querySelectorAll('[data-loc]').forEach(b => b.onclick = () => patch({ manual: { locality: b.dataset.loc || null } }, 'Saved — all shows re-evaluated'));
  el.querySelector('[data-manual-music]').onsubmit = e => { e.preventDefault(); const f = formData(e.target); patch({ manual: { music_score: f.music_score, music_note: f.music_note || null } }, 'Saved'); };
  el.querySelector('[data-details]').onsubmit = e => { e.preventDefault(); const f = formData(e.target); patch({ scale_tier: f.scale_tier || null, country: f.country ? f.country.toUpperCase() : null, base: f.base || null, label: f.label || null, notes: f.notes, manual: { scale_tier: f.scale_tier || null } }, 'Saved'); };
  el.querySelectorAll('[data-mbid]').forEach(b => b.onclick = () => api(`/artists/${id}/identity`, { method: 'POST', body: { mbid: b.dataset.mbid } }).then(() => { toast('Identity confirmed'); reload(); }).catch(fail));
  el.querySelector('[data-none]')?.addEventListener('click', () => api(`/artists/${id}/identity`, { method: 'POST', body: { identity_confidence: 'manual', disambiguation: 'Not in MusicBrainz' } }).then(reload).catch(fail));
  const research = (rep, btn) => { btn.disabled = true; btn.innerHTML = '<span class="spinner"></span> Researching…'; api(`/artists/${id}/research`, { method: 'POST', body: { representation: rep, force: rep } }).then(r => { sheet('Research results', `<ul class="reasons">${r.log.map(l => `<li>${esc(l)}</li>`).join('')}</ul>`); reload(); }).catch(e => { fail(e); btn.disabled = false; }); };
  el.querySelector('[data-research]').onclick = e => research(false, e.target);
  el.querySelector('[data-rep]')?.addEventListener('click', e => research(true, e.target));
  el.querySelector('[data-add-rep]').onsubmit = e => {
    e.preventDefault(); const f = formData(e.target);
    const item = f.kind === 'agents' ? { name: f.name || null, agency: f.company || null, territory: f.territory || null, email: f.email || null, status: 'current', source_url: f.source_url, verified_at: new Date().toISOString(), origin: 'manual' }
      : { name: f.name || null, company: f.company || null, email: f.email || null, status: 'current', source_url: f.source_url, verified_at: new Date().toISOString(), origin: 'manual' };
    patch({ [f.kind]: [...(a[f.kind] || []), item] }, 'Added');
  };
}

function repList(title, list) {
  list = list || [];
  return `<h4 class="eyebrow" style="margin:.6rem 0 .3rem">${esc(title)}</h4>${list.length ? list.map(x => `<div class="src"><strong>${esc(x.name || x.company || x.agency || '—')}</strong>${x.company || x.agency ? ` <span class="muted">${esc(x.company || x.agency)}</span>` : ''}${x.territory ? ` · ${esc(x.territory)}` : ''} ${chip(x.status || 'unconfirmed', x.status === 'current' ? 'green' : x.status === 'historic' ? 'red' : 'amber')}
    <div class="small">${x.email ? `<a href="mailto:${attr(x.email)}">${esc(x.email)}</a>` : ''}${x.url ? ` <a href="${attr(x.url)}" target="_blank" rel="noopener">link</a>` : ''}</div>
    <div class="small faint">${x.source_url ? (/^https?:/.test(x.source_url) ? `source: <a href="${attr(x.source_url)}" target="_blank" rel="noopener">${esc(x.source_url.replace(/^https?:\/\//, '').slice(0, 50))}</a>` : `source: ${esc(x.source_url)}`) : 'no source recorded'}${x.verified_at ? ` · checked ${esc(shortDate(x.verified_at))}` : ''}</div></div>`).join('') : '<p class="small muted">None on record.</p>'}`;
}
