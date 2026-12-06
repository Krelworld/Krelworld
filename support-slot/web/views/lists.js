// Main / Moonshots / Newly Announced / Shortlist / Review Queue — one list view with per-list defaults.
import { api, esc, attr, store } from '../lib.js';
import { renderCards } from '../card.js';
import { refreshCounts } from '../app.js';

const CONF = {
  main: { list: 'main', title: 'Main Opportunities', eyebrow: 'Next six months', intro: 'Support slots at Crystal Ballroom, Sonia, the Middle East, The Rockwell, Deep Cuts, Arts at the Armory and the Red Room: touring bills with no identified local opener, and small local bills. Only shows that pass every rule appear here; uncertain bills wait in the Review Queue.', sorts: ['score', 'date', 'music', 'confidence', 'discovered'] },
  moonshots: { list: 'moonshot', title: 'Moonshots', eyebrow: 'Next twelve months', intro: 'Brighton Music Hall, The Sinclair and Paradise. Musical fit and booking potential are rated separately — a great fit is not the same as a gettable slot.', sorts: ['score', 'music', 'booking', 'strategic', 'date'] },
  new: { list: 'new', title: 'Newly Announced', eyebrow: 'Fresh listings', intro: 'Shows first announced (or first seen by Support Slot) recently. Early contact matters.', sorts: ['announced', 'score', 'date'] },
  shortlist: { list: 'shortlist', title: 'Shortlist', eyebrow: 'Your picks', intro: 'Shows you have starred. Move them into the pipeline once you reach out.', sorts: ['date', 'score'] },
  review: { list: 'review', title: 'Review Queue', eyebrow: 'Needs a human', intro: 'Bills where the sources cannot settle the question — usually whether an act is local or travelling. Confirm from Instagram, a poster or the venue, then correct it once; Support Slot remembers.', sorts: ['review', 'date', 'music'] },
};
const SORT_LABEL = { score: 'Best match', date: 'Soonest', music: 'Musical fit', booking: 'Booking potential', strategic: 'Strategic value', confidence: 'Confidence', discovered: 'Recently found', announced: 'Newest first', review: 'Most promising' };
const WINDOWS = [[1, '24h'], [3, '3 days'], [7, '7 days'], [14, '14 days'], [30, '30 days']];

let meta = null;
export async function render(el, { view }) {
  const c = CONF[view];
  meta ||= await api('/meta');
  const key = `filters:${view}`;
  const f = store.get(key, { sort: c.sorts[0], days: 7 });
  const venues = meta.venues.filter(v => view === 'moonshots' ? v.category === 'moonshot' : view === 'main' ? v.category === 'main' : ['main', 'moonshot'].includes(v.category));
  el.innerHTML = `
    <div class="page-head"><div class="eyebrow">${esc(c.eyebrow)}</div><h1>${esc(c.title)}</h1><p>${esc(c.intro)}</p></div>
    ${view === 'new' ? `<div class="segmented" style="margin-bottom:.8rem">${WINDOWS.map(([d, l]) => `<button data-days="${d}" class="${+f.days === d ? 'on' : ''}">${l}</button>`).join('')}</div>` : ''}
    <div class="filters">
      <input type="search" name="q" placeholder="Filter…" value="${attr(f.q || '')}">
      <select name="sort">${c.sorts.map(s => `<option value="${s}" ${f.sort === s ? 'selected' : ''}>${SORT_LABEL[s]}</option>`).join('')}</select>
      <select name="venue"><option value="">All venues</option>${venues.map(v => `<option value="${v.slug}" ${f.venue === v.slug ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select>
      ${view === 'main' ? `<select name="status"><option value="">Eligible</option><option value="eligible,investigate" ${f.status === 'eligible,investigate' ? 'selected' : ''}>Eligible + investigate</option><option value="investigate" ${f.status === 'investigate' ? 'selected' : ''}>Investigate only</option><option value="excluded" ${f.status === 'excluded' ? 'selected' : ''}>Excluded (and why)</option></select>` : ''}
      ${view === 'moonshots' ? `<select name="status"><option value="">Shortlist + watchlist</option><option value="eligible" ${f.status === 'eligible' ? 'selected' : ''}>Actionable only</option><option value="watchlist" ${f.status === 'watchlist' ? 'selected' : ''}>Watchlist</option><option value="excluded" ${f.status === 'excluded' ? 'selected' : ''}>Excluded</option></select>` : ''}
      <select name="min_stars"><option value="">Any rating</option>${[5, 4, 3, 2].map(n => `<option value="${n}" ${+f.min_stars === n ? 'selected' : ''}>${n}★ and up</option>`).join('')}</select>
      <select name="bill"><option value="">Any bill</option><option value="touring" ${f.bill === 'touring' ? 'selected' : ''}>Touring</option><option value="local" ${f.bill === 'local' ? 'selected' : ''}>Local</option><option value="unknown" ${f.bill === 'unknown' ? 'selected' : ''}>Unclear</option></select>
      <select name="lineup"><option value="">Any lineup</option><option value="support_tba" ${f.lineup === 'support_tba' ? 'selected' : ''}>Support TBA</option><option value="headliner_only" ${f.lineup === 'headliner_only' ? 'selected' : ''}>Headliner only</option><option value="complete" ${f.lineup === 'complete' ? 'selected' : ''}>Complete</option><option value="unknown" ${f.lineup === 'unknown' ? 'selected' : ''}>Unknown</option><option value="conflicting" ${f.lineup === 'conflicting' ? 'selected' : ''}>Conflicting</option><option value="local_support_confirmed" ${f.lineup === 'local_support_confirmed' ? 'selected' : ''}>Local support confirmed</option></select>
      <label class="chip chip-toggle" style="margin:0"><input type="checkbox" name="uk" ${f.uk ? 'checked' : ''}> UK / Irish</label>
      <label class="chip chip-toggle" style="margin:0"><input type="checkbox" name="rated" ${f.rated ? 'checked' : ''}> Rated only</label>
      <label class="chip chip-toggle" style="margin:0"><input type="checkbox" name="dismissed" ${f.dismissed ? 'checked' : ''}> Show dismissed</label>
    </div>
    <div class="count" data-count></div>
    <div data-list style="margin-top:.5rem"><div class="loading"><span class="spinner"></span></div></div>`;

  const listEl = el.querySelector('[data-list]');
  const load = async () => {
    const p = new URLSearchParams({ list: c.list, sort: f.sort || c.sorts[0] });
    for (const k of ['q', 'venue', 'status', 'min_stars', 'bill', 'lineup']) if (f[k]) p.set(k, f[k]);
    if (f.uk) p.set('uk', '1'); if (f.rated) p.set('unrated', '0'); if (f.dismissed) p.set('dismissed', '1');
    if (view === 'new') p.set('days', f.days || 7);
    const r = await api(`/events?${p}`);
    el.querySelector('[data-count]').textContent = `${r.total} show${r.total === 1 ? '' : 's'}`;
    renderCards(listEl, r.items, { empty: emptyText(view), onChange: () => { load(); refreshCounts(); } });
  };
  let t;
  el.querySelector('.filters').addEventListener('input', e => {
    const n = e.target.name; if (!n) return;
    f[n] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    store.set(key, f); clearTimeout(t); t = setTimeout(load, n === 'q' ? 250 : 0);
  });
  el.querySelectorAll('[data-days]').forEach(b => b.onclick = () => { f.days = +b.dataset.days; store.set(key, f); el.querySelectorAll('[data-days]').forEach(x => x.classList.toggle('on', x === b)); load(); });
  await load();
}

function emptyText(v) {
  return {
    main: 'No shows match these filters.', moonshots: 'No moonshots match these filters.',
    new: 'Nothing newly announced in this window. Shows found on the very first refresh count as the baseline, not as new.',
    shortlist: 'Your shortlist is empty — tap ☆ Shortlist on any gig card.', review: 'Nothing waiting for review.',
  }[v];
}
