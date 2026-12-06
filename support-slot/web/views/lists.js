// Main / Moonshots / Newly Announced / Shortlist / Review Queue — one list view with per-list defaults.
import { api, esc, attr, store, PIPE_ALL, PIPE_LABEL } from '../lib.js';
import { renderCards } from '../card.js';
import { refreshCounts } from '../app.js';

const CONF = {
  main: { list: 'main', title: 'Main Opportunities', eyebrow: 'Next six months', intro: 'Support slots at Crystal Ballroom, Sonia, the Middle East, The Rockwell, Deep Cuts, Arts at the Armory and the Red Room: touring bills with no identified local opener, and small local bills. Only shows that pass every rule appear here; uncertain bills wait in the Review Queue.', sorts: ['score', 'date', 'music', 'confidence', 'discovered', 'updated', 'venue', 'uk'] },
  moonshots: { list: 'moonshot', title: 'Moonshots', eyebrow: 'Next twelve months', intro: 'Brighton Music Hall, The Sinclair and Paradise. Musical fit and booking potential are rated separately — a great fit is not the same as a gettable slot.', sorts: ['score', 'music', 'booking', 'strategic', 'date', 'discovered', 'updated', 'venue', 'uk'] },
  new: { list: 'new', title: 'Newly Announced', eyebrow: 'Fresh listings', intro: 'Shows first announced (or first seen by Support Slot) recently. Early contact matters.', sorts: ['announced', 'score', 'music', 'date', 'venue', 'uk'] },
  shortlist: { list: 'shortlist', title: 'Shortlist', eyebrow: 'Your picks', intro: 'Shows you have starred. Move them into the pipeline once you reach out.', sorts: ['date', 'score', 'music', 'updated'] },
  review: { list: 'review', title: 'Review Queue', eyebrow: 'Needs a human', intro: 'Bills where the sources cannot settle the question — usually whether an act is local or travelling. Confirm from Instagram, a poster or the venue, then correct it once; Support Slot remembers.', sorts: ['review', 'date', 'music'] },
};
const SORT_LABEL = { score: 'Best match', date: 'Soonest', music: 'Musical fit', booking: 'Booking potential', strategic: 'Strategic value', confidence: 'Confidence', discovered: 'Recently found', announced: 'Newest first', review: 'Most promising', updated: 'Recently updated', venue: 'Venue priority', uk: 'UK connection first' };
const WINDOWS = [[1, '24h'], [3, '3 days'], [7, '7 days'], [14, '14 days'], [30, '30 days']];

const MORE_TEXT = ['promoter', 'country', 'genre', 'min_confidence', 'contact', 'pipeline', 'new_days', 'blackout', 'category'];
const MORE_BOOL = ['support_tba', 'has_agent', 'has_mgmt', 'ig_review'];
const moreActive = f => [...MORE_TEXT, ...MORE_BOOL].filter(k => f[k]).length;
const COUNTRIES = [['GB', 'United Kingdom'], ['IE', 'Ireland'], ['US', 'United States'], ['CA', 'Canada'], ['AU', 'Australia'], ['NZ', 'New Zealand'], ['FR', 'France'], ['DE', 'Germany'], ['NL', 'Netherlands'], ['BE', 'Belgium'], ['SE', 'Sweden'], ['NO', 'Norway'], ['DK', 'Denmark'], ['IS', 'Iceland'], ['JP', 'Japan'], ['unknown', 'Unknown']];
let meta = null;
export async function render(el, { view, query }) {
  const c = CONF[view];
  meta ||= await api('/meta');
  const key = `filters:${view}`;
  let f = store.get(key, { sort: c.sorts[0], days: 7 });
  // Links from the dashboard (e.g. #/main?sort=uk&uk=1) set the filters they name and clear the rest.
  const linked = [...(query || [])].filter(([k]) => k !== 'keep');
  if (linked.length) { f = { sort: c.sorts[0], days: f.days || 7 }; for (const [k, v] of linked) f[k] = v === '1' && ['uk', 'rated', 'support_tba', 'has_agent', 'has_mgmt', 'ig_review', 'dismissed'].includes(k) ? true : v; store.set(key, f); history.replaceState(null, '', `#/${view}`); }
  const venues = meta.venues.filter(v => view === 'moonshots' ? v.category === 'moonshot' : view === 'main' ? v.category === 'main' : ['main', 'moonshot'].includes(v.category));
  el.innerHTML = `
    <div class="page-head"><div class="eyebrow">${esc(c.eyebrow)}</div><h1>${esc(c.title)}</h1><p>${esc(c.intro)}</p></div>
    ${view === 'new' ? `<div class="segmented" style="margin-bottom:.8rem">${WINDOWS.map(([d, l]) => `<button data-days="${d}" class="${+f.days === d ? 'on' : ''}">${l}</button>`).join('')}</div>` : ''}
    <div data-filterbox><div class="filters">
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
      <details class="more-filters" data-more ${moreActive(f) ? 'open' : ''}><summary class="chip" style="cursor:pointer">More filters${moreActive(f) ? ` (${moreActive(f)})` : ''}</summary>
        <div class="filters" style="margin-top:.5rem">
          <select name="promoter"><option value="">Any promoter</option><option value="unknown" ${f.promoter === 'unknown' ? 'selected' : ''}>Promoter unknown</option>${meta.promoters.map(p => `<option value="${p.slug}" ${f.promoter === p.slug ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
          <select name="country"><option value="">Any country</option>${COUNTRIES.map(([c, l]) => `<option value="${c}" ${f.country === c ? 'selected' : ''}>${l}</option>`).join('')}</select>
          <input name="genre" placeholder="Genre or style…" value="${attr(f.genre || '')}" style="width:9rem">
          <select name="min_confidence"><option value="">Any research confidence</option>${[[70, '70%+ (well researched)'], [50, '50%+'], [30, '30%+']].map(([v, l]) => `<option value="${v}" ${+f.min_confidence === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
          <select name="contact"><option value="">Contacted or not</option><option value="contacted" ${f.contact === 'contacted' ? 'selected' : ''}>Contacted</option><option value="uncontacted" ${f.contact === 'uncontacted' ? 'selected' : ''}>Not yet contacted</option></select>
          <select name="pipeline"><option value="">Any stage</option>${PIPE_ALL.map(p => `<option value="${p}" ${f.pipeline === p ? 'selected' : ''}>${PIPE_LABEL[p]}</option>`).join('')}</select>
          <select name="new_days"><option value="">Any announcement date</option>${[[1, 'Announced in 24h'], [7, 'Announced in 7 days'], [30, 'Announced in 30 days']].map(([v, l]) => `<option value="${v}" ${+f.new_days === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
          <select name="blackout"><option value="">Band dates: show all</option><option value="hide" ${f.blackout === 'hide' ? 'selected' : ''}>Hide clashes with band dates</option><option value="only" ${f.blackout === 'only' ? 'selected' : ''}>Only clashes</option></select>
          ${view === 'new' || view === 'shortlist' ? `<select name="category"><option value="">Main + Moonshots</option><option value="main" ${f.category === 'main' ? 'selected' : ''}>Main only</option><option value="moonshot" ${f.category === 'moonshot' ? 'selected' : ''}>Moonshots only</option></select>` : ''}
          <label class="chip chip-toggle" style="margin:0"><input type="checkbox" name="support_tba" ${f.support_tba ? 'checked' : ''}> Support TBA</label>
          <label class="chip chip-toggle" style="margin:0"><input type="checkbox" name="has_agent" ${f.has_agent ? 'checked' : ''}> Booking agent found</label>
          <label class="chip chip-toggle" style="margin:0"><input type="checkbox" name="has_mgmt" ${f.has_mgmt ? 'checked' : ''}> Management found</label>
          <label class="chip chip-toggle" style="margin:0"><input type="checkbox" name="ig_review" ${f.ig_review ? 'checked' : ''}> Instagram check needed</label>
          ${moreActive(f) ? '<button class="btn-sm btn-ghost" data-clear-more type="button">Clear</button>' : ''}
        </div></details></div>
    <div class="count" data-count></div>
    <div data-list style="margin-top:.5rem"><div class="loading"><span class="spinner"></span></div></div>`;

  const listEl = el.querySelector('[data-list]');
  const load = async () => {
    const p = new URLSearchParams({ list: c.list, sort: f.sort || c.sorts[0] });
    for (const k of ['q', 'venue', 'status', 'min_stars', 'bill', 'lineup', ...MORE_TEXT]) if (f[k]) p.set(k, f[k]);
    for (const k of MORE_BOOL) if (f[k]) p.set(k, '1');
    if (f.uk) p.set('uk', '1'); if (f.rated) p.set('unrated', '0'); if (f.dismissed) p.set('dismissed', '1');
    if (view === 'new') p.set('days', f.days || 7);
    const r = await api(`/events?${p}`);
    el.querySelector('[data-count]').textContent = `${r.total} show${r.total === 1 ? '' : 's'}`;
    renderCards(listEl, r.items, { empty: emptyText(view), onChange: () => { load(); refreshCounts(); } });
  };
  let t;
  el.querySelector('[data-filterbox]').addEventListener('input', e => {
    const n = e.target.name; if (!n) return;
    f[n] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    store.set(key, f); clearTimeout(t); t = setTimeout(load, ['q', 'genre'].includes(n) ? 300 : 0);
  });
  el.querySelector('[data-clear-more]')?.addEventListener('click', () => { for (const k of [...MORE_TEXT, ...MORE_BOOL]) delete f[k]; store.set(key, f); render(el, { view }); });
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
