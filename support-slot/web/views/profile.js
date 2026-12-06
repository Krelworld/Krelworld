// Viruette profile: identity, members, catalogue, press, EPK, availability, past gigs (rated), fingerprint.
import { api, esc, attr, chip, toast, fail, sheet, formData, shortDate, copy } from '../lib.js';

const ASSESS = { excellent: 'Excellent fit', good: 'Good fit', neutral: 'Neutral', poor: 'Poor fit', unassessed: 'Not rated' };

import { learnedPanel } from '../feedback.js';
export async function render(el) {
  const { profile: p, performances, fingerprint, references } = await api('/profile');
  const save = (patch, msg = 'Saved') => api('/profile', { method: 'PUT', body: patch }).then(() => { toast(msg); render(el); }).catch(fail);
  const families = {};
  for (const r of references) (families[r.family] ||= []).push(r);
  el.innerHTML = `
  <div class="page-head"><div class="eyebrow">The band</div><h1>Viruette</h1><p>${esc(p.tagline || '')}. Everything in outreach drafts comes from here, so only keep facts you can stand behind.</p></div>
  <div class="grid2">
    <div class="stack">
      <section class="panel"><h3>Identity &amp; bio</h3><form data-f="bio" class="stack">
        <label>Tagline</label><input name="tagline" value="${attr(p.tagline || '')}">
        <label>Base</label><input name="base" value="${attr(p.base || '')}">
        <label>Identity</label><input name="identity" value="${attr(p.identity || '')}">
        <label>Bio</label><textarea name="bio" style="min-height:9rem">${esc(p.bio || '')}</textarea>
        <p class="small faint">${esc(p.bio_note || '')}</p>
        <label>Reference points (comma-separated)</label><input name="reference_points" value="${attr((p.reference_points || []).join(', '))}">
        <button>Save</button></form></section>

      <section class="panel"><h3>Links &amp; EPK</h3><form data-f="links" class="stack">
        ${['instagram', 'spotify', 'bandcamp', 'meridian', 'apple_music', 'youtube', 'twitter', 'website'].map(k => `<div class="row"><label style="width:7rem;margin:0">${k.replace('_', ' ')}</label><input class="grow" name="${k}" value="${attr(p.links?.[k] || '')}"></div>`).join('')}
        <div class="row"><label style="width:7rem;margin:0">EPK</label><input class="grow" name="epk_url" value="${attr(p.epk_url || '')}" placeholder="Link to your EPK"></div>
        <div class="row"><label style="width:7rem;margin:0">Latest record</label><input class="grow" name="outreach_link" value="${attr(p.outreach_link || '')}" placeholder="Used for [Link] in messages (default: MERIDIAN link)"></div>
        <label>Photo links (one per line)</label><textarea name="photos">${esc((p.photos || []).join('\n'))}</textarea>
        <button>Save</button></form></section>

      <section class="panel"><h3>Mini-EPK</h3>
        <p class="small muted">Built only from verified facts on this page: bio, press, latest music, live footage, verified support shows and venues played. Unverified items are left out and listed below — nothing is padded or estimated.</p>
        <form data-f="booking" class="stack"><label>Booking contact for the EPK</label>
          <div class="grid3"><input name="name" placeholder="Name (optional)" value="${attr(p.booking_contact?.name || '')}"><input name="email" type="email" placeholder="Booking email" value="${attr(p.booking_contact?.email || '')}"><input name="phone" placeholder="Phone (optional)" value="${attr(p.booking_contact?.phone || '')}"></div>
          <button>Save contact</button></form>
        <div data-epk style="margin-top:.8rem"><div class="loading"><span class="spinner"></span></div></div>
      </section>

      <section class="panel"><h3>Members</h3>
        ${(p.members || []).map(m => `<div class="src"><strong>${esc(m.name)}</strong> <span class="muted small">${esc((m.roles || []).join(', '))}</span>${m.source_url ? ` <a class="small faint" href="${attr(m.source_url)}" target="_blank" rel="noopener">source</a>` : ''}</div>`).join('')}
        <details><summary class="small gold" style="cursor:pointer">Edit as text</summary><form data-f="members" class="stack" style="margin-top:.5rem"><textarea name="members" style="min-height:8rem">${esc((p.members || []).map(m => `${m.name} | ${(m.roles || []).join(', ')}`).join('\n'))}</textarea><p class="small faint">One per line: Name | roles</p><button>Save</button></form></details>
      </section>

      <section class="panel"><h3>Live</h3><form data-f="live" class="stack">
        <div class="grid3"><div><label>Typical set (min)</label><input type="number" name="typical" value="${attr(p.set_length_minutes?.typical ?? '')}"></div><div><label>Shortest</label><input type="number" name="min" value="${attr(p.set_length_minutes?.min ?? '')}"></div><div><label>Longest</label><input type="number" name="max" value="${attr(p.set_length_minutes?.max ?? '')}"></div></div>
        <label>Verified draw (leave blank unless you can stand behind it)</label><input name="draw" value="${attr(p.draw?.verified ?? '')}" placeholder="e.g. 85 paid, Middle East Upstairs, Mar 2026">
        <label>Preferred opportunities (one per line)</label><textarea name="preferred">${esc((p.preferred || []).join('\n'))}</textarea>
        <button>Save</button></form></section>

      <section class="panel"><h3>Availability</h3>
        <p class="small muted">Bookings, rehearsals and dates when the band (or a member) is unavailable now live in the <a href="#/calendar">Calendar</a>, which warns about clashes and gigs that are too close together.</p>
      </section>
    </div>

    <div class="stack">
      <section class="panel"><h3>Past gigs &amp; calibration</h3>
        <p class="small muted">Rate how well each bill suited Viruette. Ratings feed the musical-fit model for those artists and similar acts.</p>
        ${performances.map(x => `<div class="src"><div class="row" style="justify-content:space-between"><div><strong>${esc(x.headliner || (x.billed_with || [])[0] || '—')}</strong> <span class="muted small">${esc(x.date || '')} · ${esc(x.venue_name || '')}</span>${x.verified ? '' : ' ' + chip('unverified', 'amber')}</div>
          <select data-assess="${x.id}" style="width:auto;padding:.25rem .45rem;font-size:.78rem">${Object.entries(ASSESS).map(([k, v]) => `<option value="${k}" ${x.assessment === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
          <div class="small faint">${esc(x.viruette_role || '')}${(x.billed_with || []).length ? ' · with ' + esc(x.billed_with.join(', ')) : ''}${x.notes ? ' · ' + esc(x.notes) : ''}</div>
          <div class="row" style="gap:.3rem;margin-top:.2rem">${x.verified ? '' : `<button class="btn-sm" data-verify="${x.id}">Confirm this happened</button>`}<button class="btn-sm btn-ghost btn-danger" data-del-perf="${x.id}">Delete</button></div></div>`).join('')}
        <button data-add-perf style="margin-top:.6rem">＋ Add a past gig</button>
      </section>

      <section class="panel"><h3>Musical fingerprint</h3>
        <p class="small muted">Reference families describe who Viruette sounds like (direct similarity) and whose audiences overlap (crossover). Weights are 0–1.5.</p>
        ${Object.entries(families).map(([fam, rs]) => { const w = rs.reduce((a, r) => a + r.weight, 0) / rs.length; const on = rs.some(r => r.active); return `<div class="family">
          <div class="row" style="justify-content:space-between"><strong class="serif">${esc(rs[0].family_label || fam)}</strong>
            <span class="row" style="gap:.4rem"><input type="range" min="0" max="1.5" step="0.05" value="${w.toFixed(2)}" data-fam="${attr(fam)}" style="width:7rem"><span class="small num" data-famv="${attr(fam)}">${w.toFixed(2)}</span><label class="small" style="margin:0"><input type="checkbox" data-famon="${attr(fam)}" ${on ? 'checked' : ''}> on</label></span></div>
          <div class="small muted">${rs.map(r => `${esc(r.name)}${r.country ? ` <span class="faint">${esc(r.country)}</span>` : ''}${r.kind === 'emerging' ? ' <span class="gold" title="Emerging act found in research">◦</span>' : ''}`).join(', ')}</div></div>`; }).join('')}
        <form data-add-ref class="row" style="margin-top:.7rem"><input name="name" class="grow" placeholder="Add reference artist"><input name="family" placeholder="family" style="width:8rem" list="fams"><datalist id="fams">${Object.keys(families).map(f => `<option value="${attr(f)}">`).join('')}</datalist><input name="weight" type="number" step="0.1" value="1" style="width:4.5rem"><button>Add</button></form>
        <details style="margin-top:.8rem"><summary class="small gold" style="cursor:pointer">Genre tag weights (${Object.keys(fingerprint).length})</summary>
          <form data-fp class="stack" style="margin-top:.5rem"><textarea name="fp" style="min-height:14rem;font-family:var(--mono);font-size:.8rem">${esc(Object.entries(fingerprint).map(([k, v]) => `${k}: ${v}`).join('\n'))}</textarea><p class="small faint">One per line, tag: weight (−1 = clashes, 1 = core sound).</p><button>Save fingerprint</button></form></details>
      </section>

      <section class="panel" data-learned></section>
      <section class="panel"><h3>Discography</h3>${(p.discography || []).map(d => `<div class="src"><strong class="serif">${esc(d.title)}</strong> <span class="muted small">${esc(d.type || '')} · ${esc(d.release_date || '')}</span></div>`).join('')}</section>

      <section class="panel"><h3>Press</h3>${(p.press_quotes || []).map(q => `<div class="src"><span class="serif">“${esc(q.quote)}”</span><div class="small muted">— ${esc(q.publication || '')}${q.author ? `, ${esc(q.author)}` : ''}${q.date ? ` (${esc(q.date)})` : ''} ${q.source_url ? `<a href="${attr(q.source_url)}" target="_blank" rel="noopener">source</a>` : ''}</div></div>`).join('')}</section>

      <section class="panel"><h3>Footage</h3>${(p.footage || []).map(f => `<div class="src"><a href="${attr(f.url)}" target="_blank" rel="noopener">${esc(f.title)}</a> <span class="small muted">${esc(f.published || '')}</span></div>`).join('')}</section>

      ${(p.open_questions || []).length ? `<section class="panel"><h3>Open questions from research</h3><ul class="reasons">${p.open_questions.map(q => `<li>${esc(q.question || q)}</li>`).join('')}</ul></section>` : ''}
    </div>
  </div>`;

  learnedPanel(el.querySelector('[data-learned]')).catch(() => {});
  const form = n => el.querySelector(`[data-f="${n}"]`);
  form('bio').onsubmit = e => { e.preventDefault(); const f = formData(e.target); save({ ...f, reference_points: f.reference_points.split(',').map(s => s.trim()).filter(Boolean) }); };
  form('links').onsubmit = e => { e.preventDefault(); const f = formData(e.target); const { epk_url, photos, outreach_link, ...links } = f; save({ links: { ...p.links, ...links }, epk_url: epk_url || null, outreach_link: outreach_link || null, photos: photos.split('\n').map(s => s.trim()).filter(Boolean) }); };
  form('booking').onsubmit = e => { e.preventDefault(); const f = formData(e.target); save({ booking_contact: { name: f.name.trim() || null, email: f.email.trim() || null, phone: f.phone.trim() || null } }); };
  api('/epk').then(x => {
    const box = el.querySelector('[data-epk]');
    box.innerHTML = `<div class="row" style="gap:.35rem;flex-wrap:wrap"><button class="btn-sm" data-epk-copy>Copy as text</button><a class="btn btn-sm btn-gold" href="/api/epk.html" download="Viruette-EPK.html">Download EPK (web page)</a><a class="btn btn-sm btn-ghost" href="/api/epk.html" target="_blank" rel="noopener">Preview</a></div>
      <p class="small faint">To share by link: upload the downloaded page anywhere you already use (e.g. your website or a file host) and paste that address into the EPK field above — drafts then use it for [EPK]. Support Slot itself is private (Tailscale only), so it can't host a public link.</p>
      ${x.left_out.length ? `<details class="small"><summary class="muted" style="cursor:pointer">Left out (${x.left_out.length})</summary><ul class="reasons">${x.left_out.map(l => `<li>${esc(l)}</li>`).join('')}</ul></details>` : ''}
      <pre class="small" style="white-space:pre-wrap;max-height:16rem;overflow:auto;background:var(--surface-2);padding:.7rem;border-radius:8px">${esc(x.text)}</pre>`;
    box.querySelector('[data-epk-copy]').onclick = () => copy(x.text);
  }).catch(fail);
  form('members').onsubmit = e => { e.preventDefault(); const lines = e.target.members.value.split('\n').map(s => s.trim()).filter(Boolean); save({ members: lines.map(l => { const [name, roles = ''] = l.split('|'); const prev = (p.members || []).find(m => m.name === name.trim()); return { ...(prev || {}), name: name.trim(), roles: roles.split(',').map(s => s.trim()).filter(Boolean) }; }) }); };
  form('live').onsubmit = e => { e.preventDefault(); const f = formData(e.target); save({ set_length_minutes: { typical: f.typical, min: f.min, max: f.max }, draw: { ...(p.draw || {}), verified: f.draw || null }, preferred: f.preferred.split('\n').map(s => s.trim()).filter(Boolean) }); };
  el.querySelectorAll('[data-assess]').forEach(s => s.onchange = () => api(`/performances/${s.dataset.assess}`, { method: 'PATCH', body: { assessment: s.value } }).then(() => toast('Saved — musical fit recalculated')).catch(fail));
  el.querySelectorAll('[data-verify]').forEach(b => b.onclick = () => api(`/performances/${b.dataset.verify}`, { method: 'PATCH', body: { verified: 1 } }).then(() => render(el)).catch(fail));
  el.querySelectorAll('[data-del-perf]').forEach(b => b.onclick = () => api(`/performances/${b.dataset.delPerf}`, { method: 'DELETE' }).then(() => render(el)).catch(fail));
  el.querySelectorAll('[data-fam]').forEach(r => {
    r.oninput = () => { el.querySelector(`[data-famv="${r.dataset.fam}"]`).textContent = (+r.value).toFixed(2); };
    r.onchange = () => api(`/reference-families/${encodeURIComponent(r.dataset.fam)}`, { method: 'PATCH', body: { weight: +r.value } }).then(() => toast('Weight saved — scores updated')).catch(fail);
  });
  el.querySelectorAll('[data-famon]').forEach(c => c.onchange = () => api(`/reference-families/${encodeURIComponent(c.dataset.famon)}`, { method: 'PATCH', body: { active: c.checked } }).then(() => toast('Saved')).catch(fail));
  el.querySelector('[data-add-ref]').onsubmit = e => { e.preventDefault(); const f = formData(e.target); if (!f.name) return; api('/references', { method: 'POST', body: { ...f, family: f.family || 'user' } }).then(() => render(el)).catch(fail); };
  el.querySelector('[data-fp]').onsubmit = e => {
    e.preventDefault(); const fp = {};
    for (const line of e.target.fp.value.split('\n')) { const m = line.match(/^(.+?):\s*(-?[\d.]+)\s*$/); if (m) fp[m[1].trim().toLowerCase()] = Math.max(-1, Math.min(1, +m[2])); }
    api('/fingerprint', { method: 'PUT', body: fp }).then(() => toast(`Saved ${Object.keys(fp).length} tags — all shows re-scored`)).catch(fail);
  };
  el.querySelector('[data-add-perf]').onclick = () => sheet('Add a past gig', `<form class="stack">
    <div class="grid2"><div><label>Date</label><input type="date" name="date" required></div><div><label>Venue</label><input name="venue_name" required></div></div>
    <div class="grid2"><div><label>Headliner</label><input name="headliner"></div><div><label>Viruette's role</label><select name="viruette_role"><option value="support">Support</option><option value="headliner">Headliner</option><option value="co_bill">Co-bill</option></select></div></div>
    <label>Other acts (comma-separated)</label><input name="billed_with">
    <label>How well did it suit you?</label><select name="assessment">${Object.entries(ASSESS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
    <label>Draw (only if you know it)</label><input name="draw"><label>Notes</label><textarea name="notes"></textarea><button class="btn-gold">Add</button></form>`, {
    onMount: (b, close) => b.querySelector('form').onsubmit = e => {
      e.preventDefault(); const f = formData(e.target);
      api('/performances', { method: 'POST', body: { ...f, billed_with: f.billed_with.split(',').map(s => s.trim()).filter(Boolean), headliner: f.headliner || null, draw: f.draw || null, verified: 1 } }).then(() => { close(); render(el); }).catch(fail);
    },
  });
}
