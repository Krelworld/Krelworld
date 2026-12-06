// Feedback & learning UI (§28): rate a show's acts, promoter or venue; see and control what the app learned;
// and see outcome patterns from your own outreach. Every effect is visible, capped and reversible.
import { api, esc, attr, chip, toast, fail } from './lib.js';

let TAGS = null;
const tags = async () => TAGS ||= await api('/feedback/tags');

/** Event page: feedback already given for this show's acts/promoter/venue, and a form to add more. */
export async function feedbackPanel(box, eventId, performers, onChange) {
  const [all, list] = await Promise.all([tags(), api(`/events/${eventId}/feedback`)]);
  const acts = performers.map(p => p.artist).filter(Boolean);
  const scopes = { artist: 'About an act', promoter: 'About the promoter', venue: 'About the venue' };
  box.innerHTML = `<h3>Your feedback</h3>
    <p class="small muted">Teaches the app your taste. Each item nudges scores by a small, capped amount and shows up as a reason on the scores it changes; a lesson about a genre only applies once at least two acts agree.</p>
    ${list.length ? `<div class="chips" style="margin:.4rem 0">${list.map(f => `<span class="chip gold">${esc(f.label)}${f.artist_name ? ` · ${esc(f.artist_name)}` : ''} <a href="#" data-fb-del="${f.id}" aria-label="Remove" style="margin-left:.2rem">✕</a></span>`).join('')}</div>` : ''}
    <form data-fb class="stack">
      <div class="grid2"><div><label>Feedback</label><select name="tag" required><option value="">Choose…</option>${Object.entries(scopes).map(([s, lab]) => `<optgroup label="${attr(lab)}">${all.filter(t => t.scope === s).map(t => `<option value="${t.key}" data-scope="${s}">${esc(t.label)}</option>`).join('')}</optgroup>`).join('')}</select></div>
      <div data-fb-act><label>Which act</label><select name="artist_id">${acts.map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join('') || '<option value="">No acts on this bill yet</option>'}</select></div></div>
      <label>Note (optional)</label><input name="note" placeholder="Why — for your own reference">
      <button class="btn-sm btn-gold">Add feedback</button></form>`;
  const form = box.querySelector('[data-fb]');
  const actBox = box.querySelector('[data-fb-act]');
  const sync = () => { const o = form.tag.selectedOptions[0]; actBox.style.visibility = !o?.dataset.scope || o.dataset.scope === 'artist' ? 'visible' : 'hidden'; };
  form.tag.onchange = sync; sync();
  form.onsubmit = async e => {
    e.preventDefault();
    const scope = form.tag.selectedOptions[0]?.dataset.scope;
    try {
      const r = await api(`/events/${eventId}/feedback`, { method: 'POST', body: { tag: form.tag.value, note: form.note.value || null, artist_id: scope === 'artist' ? form.artist_id.value || null : null } });
      toast(r.duplicate ? 'Already recorded' : 'Saved — scores updated'); onChange?.();
    } catch (err) { fail(err); }
  };
  box.querySelectorAll('[data-fb-del]').forEach(a => a.onclick = async e => { e.preventDefault(); try { await api(`/feedback/${a.dataset.fbDel}`, { method: 'DELETE' }); toast('Removed — scores updated'); onChange?.(); } catch (err) { fail(err); } });
}

/** Profile: everything feedback currently changes, with controls. */
export async function learnedPanel(box) {
  const p = await api('/preferences');
  const adj = (list, href) => list.length ? `<ul class="reasons">${list.map(x => `<li>${href ? `<a href="${href(x)}">${esc(x.name || x.slug || x.id)}</a>` : esc(x.name || x.slug)} <strong class="${x.delta > 0 ? 'green' : 'red'}">${x.delta > 0 ? '+' : ''}${x.delta}</strong> <span class="small faint">${esc(x.reasons.join(', '))}</span></li>`).join('')}</ul>` : '';
  box.innerHTML = `<h3>Learned from your feedback</h3>
    ${!p.count ? '<p class="small muted">Nothing yet. Add feedback on any show (“Too heavy”, “Excellent musical fit”, “Promoter unlikely to consider us”…) and what the app learns appears here, where you can switch it off.</p>' : `
    <p class="small muted">${p.count} piece${p.count === 1 ? '' : 's'} of feedback. Genre lessons apply only once ${p.min_agreement} different acts agree, and are capped.</p>
    ${p.tags.length ? `<h4 class="eyebrow" style="margin:.8rem 0 .3rem">Genre lessons</h4>${p.tags.map(t => `<div class="src" data-lesson="${attr(t.tag)}"><div class="row" style="justify-content:space-between;flex-wrap:wrap">
      <span><strong>${esc(t.tag)}</strong> <span class="${t.delta > 0 ? 'green' : t.delta < 0 ? 'red' : ''}">${t.delta > 0 ? '+' : ''}${t.delta}</span> ${chip(t.status, t.active ? 'gold' : '')}</span>
      <select data-mode style="width:auto"><option value="auto" ${t.override == null ? 'selected' : ''}>Automatic</option><option value="off" ${t.override === 'off' ? 'selected' : ''}>Off</option>${[-10, -5, 5, 10].map(n => `<option value="${n}" ${t.override === n ? 'selected' : ''}>Set to ${n > 0 ? '+' : ''}${n}</option>`).join('')}</select></div>
      <div class="small faint">${t.up} liked · ${t.down} disliked${t.from.length ? ` — ${esc(t.from.join('; '))}` : ''}</div></div>`).join('')}` : ''}
    ${p.artists.length ? `<h4 class="eyebrow" style="margin:.8rem 0 .3rem">Acts</h4>${adj(p.artists, x => `#/artist/${x.id}`)}` : ''}
    ${p.promoters.length ? `<h4 class="eyebrow" style="margin:.8rem 0 .3rem">Promoters</h4>${adj(p.promoters)}` : ''}
    ${p.venues.length ? `<h4 class="eyebrow" style="margin:.8rem 0 .3rem">Venues</h4>${adj(p.venues, x => `#/venue/${x.slug}`)}` : ''}
    <details style="margin-top:.6rem"><summary class="small muted" style="cursor:pointer">Recent feedback</summary><ul class="reasons">${p.recent.map(f => `<li>${esc(f.label)}${f.artist_name ? ` · ${esc(f.artist_name)}` : ''}${f.event_title ? ` <a class="small" href="#/event/${f.event_id}">${esc(f.event_title)}</a>` : ''} <a href="#" class="small red" data-fb-del="${f.id}">remove</a></li>`).join('')}</ul></details>`}`;
  box.querySelectorAll('[data-lesson]').forEach(r => r.querySelector('[data-mode]').onchange = e => api(`/preferences/tags/${encodeURIComponent(r.dataset.lesson)}`, { method: 'PATCH', body: { mode: e.target.value } }).then(() => { toast('Saved — every show re-scored'); learnedPanel(box); }).catch(fail));
  box.querySelectorAll('[data-fb-del]').forEach(a => a.onclick = e => { e.preventDefault(); api(`/feedback/${a.dataset.fbDel}`, { method: 'DELETE' }).then(() => { toast('Removed'); learnedPanel(box); }).catch(fail); });
}

/** Pipeline: what your own outreach history shows. Small groups are labelled; nothing is a probability. */
export async function insightsPanel(box) {
  const d = await api('/insights');
  box.innerHTML = `<h3>What your outreach shows</h3><p class="small muted">${esc(d.caution)}</p>
    ${d.breakdowns.length ? `<div class="grid2">${d.breakdowns.map(b => `<div><h4 class="eyebrow" style="margin:.6rem 0 .3rem">${esc(b.label)}</h4><ul class="reasons">${b.groups.slice(0, 8).map(g => `<li class="${g.small ? 'faint' : ''}"><strong>${esc(g.key)}</strong> — ${esc(g.note)}${g.booked ? ` · ${g.booked} booked` : ''}</li>`).join('')}</ul></div>`).join('')}</div>`
      : '<p class="small faint">Log outreach from a show page (“Mark as contacted”) and record replies to see patterns here.</p>'}`;
}
