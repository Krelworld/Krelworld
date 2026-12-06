// Add a gig: import from a link, paste a description, or type it in. Every field is shown for
// confirmation before anything is saved, and the result is marked as added by you.
import { api, esc, attr, toast, fail, sheet, prepareImage } from '../lib.js';

let metaCache = null;
const getMeta = async () => (metaCache ||= await api('/meta'));

export async function addGigSheet({ onDone } = {}) {
  const meta = await getMeta();
  sheet('Add a gig', `<div class="segmented" style="margin-bottom:.8rem"><button data-mode="url" class="on">From a link</button><button data-mode="text">Paste description</button><button data-mode="manual">Type it in</button></div>
    <div data-pane="url"><form class="stack" data-url-form><label>Event page or ticket link</label><input name="url" type="url" inputmode="url" placeholder="https://…" required>
      <p class="small faint">Support Slot reads the page once, politely (robots.txt respected). Instagram links can't be read — use Post / poster for those.</p>
      <button class="btn-gold">Read page</button></form></div>
    <div data-pane="text" hidden><form class="stack" data-text-form><label>Event description</label><textarea name="text" rows="8" placeholder="Paste a listing, newsletter blurb or email. Include the date, venue and acts."></textarea>
      <button class="btn-gold">Read description</button></form></div>
    <div data-pane="manual" hidden></div>
    <div data-result></div>`, {
    onMount: (b, close) => {
      const panes = b.querySelectorAll('[data-pane]');
      b.querySelectorAll('[data-mode]').forEach(btn => btn.onclick = () => {
        b.querySelectorAll('[data-mode]').forEach(x => x.classList.toggle('on', x === btn));
        panes.forEach(p => { p.hidden = p.dataset.pane !== btn.dataset.mode; });
        b.querySelector('[data-result]').innerHTML = '';
        if (btn.dataset.mode === 'manual') showForm(b.querySelector('[data-result]'), blank(), meta, 'typed in', close, onDone);
      });
      const busy = (form, on) => { const btn = form.querySelector('button'); btn.disabled = on; btn.innerHTML = on ? '<span class="spinner"></span> Reading…' : btn.dataset.label || btn.textContent; };
      b.querySelectorAll('form').forEach(f => { f.querySelector('button').dataset.label = f.querySelector('button').textContent; });
      b.querySelector('[data-url-form]').onsubmit = async e => {
        e.preventDefault(); busy(e.target, true);
        try { const r = await api('/import/url', { method: 'POST', body: { url: e.target.url.value } }); pick(b, r, meta, 'imported from a link', close, onDone); }
        catch (err) { fail(err); } finally { busy(e.target, false); }
      };
      b.querySelector('[data-text-form]').onsubmit = async e => {
        e.preventDefault(); busy(e.target, true);
        try { const r = await api('/import/text', { method: 'POST', body: { text: e.target.text.value } }); pick(b, r, meta, 'pasted description', close, onDone, e.target.text.value); }
        catch (err) { fail(err); } finally { busy(e.target, false); }
      };
    },
  });
}

const blank = () => ({ title: '', date: '', time: '', venue_slug: '', venue_raw: '', url: '', performers: [{ name: '', role: 'headliner' }], support_tba: false, promoter_raw: '', status: 'scheduled', warnings: [] });

function pick(b, r, meta, how, close, onDone, description) {
  const out = b.querySelector('[data-result]');
  if (r.candidates.length === 1) return showForm(out, r.candidates[0], meta, how, close, onDone, r.method, description);
  out.innerHTML = `<p class="small muted">Found ${r.candidates.length} events (${esc(r.method)}). Choose one:</p>
    ${r.candidates.map((c, i) => `<button class="btn-ghost" style="display:block;width:100%;text-align:left;margin:.2rem 0" data-c="${i}">${esc(c.date)} · ${esc(c.title)} <span class="faint">${esc(c.venue_raw || '')}</span></button>`).join('')}`;
  out.querySelectorAll('[data-c]').forEach(x => x.onclick = () => showForm(out, r.candidates[+x.dataset.c], meta, how, close, onDone, r.method, description));
}

function perfRow(p = { name: '', role: 'support' }) {
  return `<div class="row" data-perf style="margin:.2rem 0"><input class="grow" name="pname" value="${attr(p.name)}" placeholder="Act name">
    <select name="prole" style="width:auto">${['headliner', 'co_headliner', 'support', 'special_guest'].map(r => `<option value="${r}" ${p.role === r ? 'selected' : ''}>${r.replace('_', ' ')}</option>`).join('')}</select>
    <button type="button" class="btn-sm btn-ghost" data-del>✕</button></div>`;
}

function showForm(out, d, meta, how, close, onDone, method = null, description = null) {
  const venues = meta.venues.filter(v => v.category !== 'excluded');
  out.innerHTML = `<form class="stack" data-gig>
    ${method ? `<p class="small muted">Read from ${esc(method)}. Check everything before saving.</p>` : ''}
    ${(d.warnings || []).length ? `<ul class="reasons">${d.warnings.map(w => `<li class="loc-unknown">${esc(w)}</li>`).join('')}</ul>` : ''}
    <label>Title</label><input name="title" value="${attr(d.title || '')}" placeholder="Usually the headliner">
    <div class="grid2"><div><label>Date</label><input name="date" type="date" value="${attr(d.date || '')}" required></div><div><label>Show time</label><input name="time" type="time" value="${attr(d.time || '')}"></div></div>
    <label>Venue</label><select name="venue_slug"><option value="">Not in the list…</option>${venues.map(v => `<option value="${v.slug}" ${d.venue_slug === v.slug ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select>
    <input name="venue_raw" value="${attr(d.venue_slug ? '' : d.venue_raw || '')}" placeholder="Venue name, if not in the list" ${d.venue_slug ? 'hidden' : ''}>
    <label>Lineup</label><div data-perfs>${(d.performers?.length ? d.performers : [{ name: '', role: 'headliner' }]).map(perfRow).join('')}</div>
    <button type="button" class="btn-sm btn-ghost" data-addp>＋ Add act</button>
    <label><input type="checkbox" name="support_tba" ${d.support_tba ? 'checked' : ''}> "Support TBA" announced</label>
    <div class="grid2"><div><label>Promoter</label><select name="promoter_slug"><option value="">Unknown${d.promoter_raw ? ` (listing says “${esc(d.promoter_raw)}”)` : ''}</option>${meta.promoters.map(p => `<option value="${p.slug}">${esc(p.name)}</option>`).join('')}</select></div>
      <div><label>Status</label><select name="status">${['scheduled', 'sold_out', 'postponed', 'cancelled'].map(s => `<option ${d.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div></div>
    <label>Link</label><input name="url" type="url" value="${attr(d.url || '')}" placeholder="Listing or ticket page (optional)">
    <label>Artwork</label>${d.image ? `<p class="small faint">The page's image will be used unless you upload one.</p>` : ''}<input name="artwork" type="file" accept="image/*">
    <label>Notes</label><textarea name="notes" rows="2"></textarea>
    <button class="btn-gold">Save gig</button></form>`;
  const f = out.querySelector('[data-gig]');
  f.venue_slug.onchange = () => { f.venue_raw.hidden = !!f.venue_slug.value; };
  const perfs = f.querySelector('[data-perfs]');
  const wireDel = () => perfs.querySelectorAll('[data-del]').forEach(x => x.onclick = () => x.closest('[data-perf]').remove());
  wireDel();
  f.querySelector('[data-addp]').onclick = () => { perfs.insertAdjacentHTML('beforeend', perfRow()); wireDel(); };
  if (d.promoter_raw) { const m = meta.promoters.find(p => d.promoter_raw.toLowerCase().includes(p.name.toLowerCase().split(' (')[0])); if (m) f.promoter_slug.value = m.slug; }
  f.onsubmit = async e => {
    e.preventDefault();
    const body = {
      title: f.title.value.trim(), date: f.date.value, time: f.time.value || null, venue_slug: f.venue_slug.value || null, venue_raw: f.venue_raw.value.trim() || null,
      performers: [...perfs.querySelectorAll('[data-perf]')].map(r => ({ name: r.querySelector('[name=pname]').value.trim(), role: r.querySelector('[name=prole]').value })).filter(p => p.name),
      support_tba: f.support_tba.checked, promoter_slug: f.promoter_slug.value || null, promoter_raw: d.promoter_raw || null, status: f.status.value,
      url: f.url.value.trim() || null, notes: f.notes.value.trim() || null, image: d.image || null, description, how: how,
    };
    try {
      if (f.artwork.files[0]) body.artwork = await prepareImage(f.artwork.files[0]);
      const r = await api('/gigs', { method: 'POST', body });
      toast(r.created ? 'Gig added' : 'Matched an existing listing — your details were added to it');
      close(); onDone?.(r.event_id); location.hash = `#/event/${r.event_id}`;
    } catch (err) { fail(err); }
  };
}
