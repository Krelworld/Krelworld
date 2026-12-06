// Gig cards: compact summary → expandable details → action buttons.
import { api, esc, attr, stars, nat, chip, fmtDate, fmtTime, relDays, LINEUP, ELIG, MOON, PIPE_LABEL, OUTREACH_STATUS, igSearch, spotifySearch, toast, fail, copy, sheet, formData, locLabel, ago } from './lib.js';

export const detailCache = new Map();
export async function loadDetail(id, force = false) {
  if (!force && detailCache.has(id)) return detailCache.get(id);
  const d = await api(`/events/${id}`);
  detailCache.set(id, d);
  return d;
}

function artHtml(e) {
  if (e.image) return `<div class="art"><img loading="lazy" src="${attr(e.image)}" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('noimg');this.parentNode.textContent='★'"></div>`;
  return `<div class="art noimg">★</div>`;
}

function ratingsHtml(e) {
  const s = e.scores || {};
  if (e.category === 'moonshot') {
    return `<div class="ratings">
      <span>Fit</span>${stars(s.music_stars)}
      <span>Booking</span>${stars(s.booking_stars)}
      <span>Strategic</span>${stars(s.strategic_stars)}</div>`;
  }
  if (s.overall == null) return '';
  return (s.provisional
    ? `<span class="provisional" title="Musical fit not researched yet — total shown for sorting only">unrated · ${s.overall}</span>`
    : `<div>${stars(s.stars)}</div><div class="score num" title="Judgement aid, not a probability">${s.overall}<span class="faint" style="font-size:.7rem">/100</span></div>`)
    + (s.music != null ? `<div class="small faint" title="Musical fit ${s.music}/100">fit ${stars(s.music_stars)}</div>` : '<div class="small faint">fit not researched</div>');
}

export function cardHtml(e, { open = false } = {}) {
  const head = e.headliner;
  const lu = LINEUP[e.lineup_status] || [e.lineup_status, ''];
  const el = ELIG[e.eligibility] || [e.eligibility || '—', ''];
  const chips = [
    e.eligibility ? chip(el[0], el[1]) : '',
    e.category === 'moonshot' && e.moonshot ? chip(MOON[e.moonshot.class] || e.moonshot.class, e.moonshot.actionable ? 'gold' : 'blue') : '',
    chip(lu[0], lu[1]),
    e.bill_type && e.bill_type !== 'unknown' ? chip(e.bill_type === 'touring' ? 'Touring bill' : 'Local bill') : '',
    e.status && e.status !== 'scheduled' ? chip(e.status.replace('_', ' '), e.status === 'cancelled' ? 'red' : 'amber') : '',
    e.pipeline && !['discovered', 'dismissed'].includes(e.pipeline) ? chip(PIPE_LABEL[e.pipeline], 'gold') : '',
    e.overridden ? chip('Manual override', 'gold') : '',
    e.needs_review ? chip('Needs review', 'amber') : '',
    ...(e.band_warnings || []).filter(w => w.level !== 'info').slice(0, 2).map(w => `<span class="chip ${w.level === 'warn' ? 'amber' : 'red'}" title="${attr(w.text)}">${w.kind === 'spacing' ? '⇆ Close to another gig' : w.kind === 'booking' ? '⚠ Date clash' : '⚠ Unavailable'}</span>`),
  ].join('');
  const conf = e.scores?.confidence != null ? Math.round(e.scores.confidence * 100) : null;
  const supports = (e.performers || []).filter(p => p.role !== 'headliner' && p.role !== 'co_headliner');
  return `<article class="card${open ? ' open' : ''}${e.dismissed ? ' dismissed' : ''}" data-id="${e.id}">
    <div class="card-main" data-act="toggle">
      ${artHtml(e)}
      <div style="min-width:0">
        <div class="when">${esc(fmtDate(e.date))}${e.time ? ` · ${esc(fmtTime(e.time))}` : ''} <span class="dim">· ${esc(relDays(e.date))}</span></div>
        <h3>${esc(head?.name || e.title)} ${nat(head?.country)}${head?.base ? ` <span class="faint small" style="font-family:var(--sans)">${esc(head.base)}</span>` : ''}</h3>
        <div class="venue">${esc(e.venue)}${e.room && e.room !== e.venue ? ` · ${esc(e.room)}` : ''} · ${e.promoter_slug ? esc(e.promoter_name || e.promoter_raw || e.promoter_slug) : '<span class="faint">promoter unknown</span>'}</div>
        ${supports.length ? `<div class="venue">with ${supports.slice(0, 4).map(p => `${esc(p.name)} <span class="loc-${p.locality}" title="${attr(p.basis)}">(${p.locality === 'unknown' ? '?' : p.locality})</span>`).join(', ')}${supports.length > 4 ? ` +${supports.length - 4}` : ''}</div>` : ''}
        ${e.scores?.summary ? `<div class="summary">${esc(e.scores.summary)}</div>` : ''}
        <div class="small faint">${e.dates?.discovered ? `Found ${esc(ago(e.dates.discovered))}` : ''}${conf != null ? ` · research confidence ${conf}%` : ''}${e.headliner?.locality && e.headliner.locality !== 'unknown' ? ` · headliner ${locLabel(e.headliner.locality)}` : ''}</div>
        <div class="chips">${chips}</div>
      </div>
      <div class="right">${ratingsHtml(e)}</div>
    </div>
    <div class="card-actions">${actionsHtml(e)}</div>
    <div class="card-body ${open ? '' : 'hidden'}"></div>
  </article>`;
}

export function actionsHtml(e, d = null) {
  const head = e.headliner;
  const ig = head?.instagram;
  const listing = (e.ticket_urls || [])[0] || d?.sources?.find(s => s.url)?.url;
  return [
    head ? (ig ? `<a class="btn btn-ig btn-sm" href="${attr(ig)}" target="_blank" rel="noopener">Instagram${head.instagram_status === 'unverified' ? ' <span class="faint">(unverified)</span>' : ''}</a>`
      : `<a class="btn btn-ig btn-sm" href="${attr(igSearch(head.name))}" target="_blank" rel="noopener" title="No verified handle yet — opens an Instagram search">Find on Instagram</a>`) : '',
    head ? `<a class="btn btn-sm" href="${attr(head.spotify || spotifySearch(head.name))}" target="_blank" rel="noopener">Spotify</a>` : '',
    listing ? `<a class="btn btn-sm" href="${attr(listing)}" target="_blank" rel="noopener">Listing</a>` : '',
    `<button class="btn-sm ${e.pipeline === 'shortlisted' ? 'on' : ''}" data-act="shortlist">${e.pipeline === 'shortlisted' ? '★ Shortlisted' : '☆ Shortlist'}</button>`,
    `<button class="btn-sm" data-act="copy">Copy message</button>`,
    `<button class="btn-sm" data-act="gmail">Open in Gmail</button>`,
    `<button class="btn-sm" data-act="contacted">Mark contacted</button>`,
    `<button class="btn-sm" data-act="research">Request research</button>`,
    `<a class="btn btn-sm" href="#/event/${e.id}?correct=1">Correct</a>`,
    `<button class="btn-sm btn-ghost" data-act="dismiss">${e.dismissed ? 'Restore' : 'Dismiss'}</button>`,
  ].join('');
}

export function barsHtml(components, weights, labels) {
  if (!components) return '';
  return `<div class="bars">${Object.entries(weights || {}).map(([k, w]) => {
    const c = components[k]; if (!c) return '';
    const v = c.value;
    return `<div class="bar ${v == null || c.unknown ? 'unknown' : ''}">
      <span>${esc(labels[k] || k)} <span class="w">×${w}</span></span>
      <span class="track"><span class="fill" style="width:${v == null ? 100 : Math.max(2, v)}%"></span></span>
      <span class="num" style="text-align:right">${v == null ? '?' : Math.round(v)}</span>
      <span class="why">${esc((c.reasons || []).slice(0, 2).join(' · '))}${c.unknown ? ' <span class="loc-unknown">(unknown — counted as neutral)</span>' : ''}</span>
    </div>`;
  }).join('')}</div>`;
}
export const MAIN_LABELS = { music: 'Musical fit', slot: 'Slot openness', promoter: 'Promoter', venue: 'Venue', uk: 'UK / Irish', timing: 'Timing' };
export const MOON_LABELS = { openness: 'Bill openness', scale: 'Artist scale', party: 'Touring party', notice: 'Notice', local_history: 'Local openers', credentials: 'Credentials', connections: 'Connections' };

function bodyHtml(d) {
  const s = d.scores_full || {};
  const perf = d.performers.map(p => {
    const a = p.artist; const b = p.bill || {};
    return `<div class="performer">
      <div><a class="name" href="#/artist/${a.id}">${esc(a.name)}</a> ${nat(a.country)} <span class="faint small">${esc(p.role.replace('_', ' '))}</span></div>
      <div class="small">${locLabel(b.locality || a.locality)} · fit ${a.music?.score ?? '?'}</div>
      <div class="basis">${esc(b.basis || '')}${a.identity_confidence === 'ambiguous' ? ' · <span class="loc-unknown">identity ambiguous</span>' : ''}</div>
    </div>`;
  }).join('') || '<p class="muted">No performers extracted from the listings yet.</p>';
  const score = d.category === 'moonshot'
    ? `<div class="grid3">
        <div><div class="eyebrow">Musical fit</div>${stars(s.music_stars, { lg: true })} <span class="num muted">${s.music ?? '?'}</span></div>
        <div><div class="eyebrow">Booking potential</div>${stars(s.booking_stars, { lg: true })} <span class="num muted">${s.booking ?? '?'}</span></div>
        <div><div class="eyebrow">Strategic value</div>${stars(s.strategic_stars, { lg: true })} <span class="num muted">${s.strategic ?? '?'}</span></div>
      </div><h4>Booking potential breakdown</h4>${barsHtml(s.components, s.weights, MOON_LABELS)}<p class="note">${esc(s.disclaimer || '')}</p>`
    : `${barsHtml(s.components, s.weights, MAIN_LABELS)}<p class="note">Scores are judgement aids, not probabilities. Confidence in this assessment: ${Math.round((s.confidence || 0) * 100)}%.</p>`;
  const route = d.route?.primary ? `<p><strong>${esc(d.route.primary.name)}</strong>${d.route.primary.title ? ` <span class="muted">— ${esc(d.route.primary.title)}</span>` : ''}${d.route.primary.org ? `, ${esc(d.route.primary.org)}` : ''}<br><span class="muted small">${esc(d.route.primary.email || d.route.primary.phone || d.route.primary.url || '')}${d.route.primary.status ? ` · ${esc(d.route.primary.status.replace('_', ' '))}` : ''}</span></p>` : '';
  return `
    <h4>Why</h4><ul class="reasons">${(d.reasons || []).map(r => `<li>${esc(r)}</li>`).join('')}${(d.review || []).map(r => `<li class="loc-unknown">Review: ${esc(r)}</li>`).join('')}${(d.event.eligibility?.hints || []).map(r => `<li class="muted">${esc(r)}</li>`).join('')}</ul>
    <h4>Lineup</h4>${perf}
    <h4>${d.category === 'moonshot' ? 'Ratings' : 'Score breakdown'}</h4>${score}
    ${researchHtml(d)}
    <h4>Promoter</h4>${promoterHtml(d)}
    ${repsHtml(d)}
    <h4>Contact route</h4>${route}<ul class="reasons">${(d.route?.why || []).map(r => `<li>${esc(r)}</li>`).join('')}${(d.route?.warnings || []).map(r => `<li class="loc-unknown">${esc(r)}</li>`).join('')}</ul>
    <h4>Sources (${d.sources.length})</h4>${d.sources.map(x => `<div class="small">${x.url ? `<a href="${attr(x.url)}" target="_blank" rel="noopener">${esc(x.source)}</a>` : esc(x.source)} · seen ${esc(ago(x.last_seen_at))}${x.missing_since ? ` · <span class="loc-unknown">no longer listed since ${esc(x.missing_since)}</span>` : ''}</div>`).join('')}
    ${d.notes ? `<h4>Notes</h4><p class="small" style="white-space:pre-line">${esc(d.notes)}</p>` : ''}
    <h4>Outreach history</h4>${d.outreach?.length ? d.outreach.map(o => `<div class="small">${esc((o.sent_at || '').slice(0, 10))} · ${esc(o.to_name || o.to_email || 'Contact')}${o.org ? `, ${esc(o.org)}` : ''} · <strong>${esc(OUTREACH_STATUS[o.status] || o.status)}</strong>${o.response ? ` — ${esc(o.response)}` : ''}</div>`).join('') : '<p class="small muted">No outreach recorded for this show.</p>'}
    <p style="margin-top:1rem"><a class="btn btn-sm" href="#/event/${d.id}">Full details, Instagram evidence &amp; corrections →</a></p>`;
}

const REL = { established: 'Established relationship', some: 'Some contact before', none: 'No relationship recorded', unknown: 'Relationship unknown' };
function promoterHtml(d) {
  const p = d.promoter;
  if (!p) return `<p class="small muted">Not identified${d.promoter_raw ? ` — the listing says “${esc(d.promoter_raw)}”` : ''}. Routing falls back to the venue's booking contact.</p>`;
  return `<p class="small"><strong>${esc(p.name)}</strong> · ${esc(REL[p.relationship] || p.relationship || '')}${p.website ? ` · <a href="${attr(p.website)}" target="_blank" rel="noopener">website</a>` : ''}${d.event?.override?.promoter_slug ? ' · <span class="gold">set by you</span>' : ''}</p>`;
}
function researchHtml(d) {
  const rows = d.performers.filter(p => p.artist && (p.role === 'headliner' || p.role === 'co_headliner' || p.artist.music?.score != null)).slice(0, 4);
  if (!rows.length) return '';
  return `<h4>Musical research</h4>${rows.map(({ artist: a, role }) => {
    const tags = [...new Set((a.tags || []).map(t => t.tag || t))].slice(0, 6);
    return `<div class="small" style="margin-bottom:.5rem"><a href="#/artist/${a.id}"><strong>${esc(a.name)}</strong></a> <span class="faint">${esc(role.replace('_', ' '))}</span> · fit ${a.music?.score ?? '?'}${a.music?.confidence != null ? ` (confidence ${Math.round(a.music.confidence * 100)}%)` : ''}
      ${(a.music?.reasons || []).slice(0, 2).map(r => `<div class="muted">${esc(r)}</div>`).join('')}
      ${tags.length ? `<div class="faint">${tags.map(esc).join(' · ')}</div>` : ''}
      <div class="faint">${a.last_researched_at ? `Researched ${esc(ago(a.last_researched_at))}` : 'No external research run yet — assessment uses listing data'}${a.research_confidence ? ` · research confidence ${Math.round(a.research_confidence * 100)}%` : ''}</div></div>`;
  }).join('')}`;
}
function repsHtml(d) {
  const head = d.performers.find(p => p.role === 'headliner')?.artist;
  if (!head) return '';
  const fmt = (c, kind) => `<div class="small">${esc(kind)}: <strong>${esc([c.name, c.agency || c.company].filter(Boolean).join(', '))}</strong>${c.territory ? ` (${esc(c.territory)})` : ''}${c.status && c.status !== 'current' ? ` <span class="loc-unknown">${esc(c.status)}</span>` : ''}${c.source_url ? ` · <a href="${attr(c.source_url)}" target="_blank" rel="noopener">source</a>` : ''}</div>`;
  const list = [...(head.agents || []).filter(c => c.status !== 'historic').map(c => fmt(c, 'Agent')), ...(head.management || []).filter(c => c.status !== 'historic').map(c => fmt(c, 'Management'))];
  if (!list.length && d.category !== 'moonshot') return '';
  return `<h4>Management &amp; agents (${esc(head.name)})</h4>${list.join('') || `<p class="small muted">None found yet. Add them from <a href="#/artist/${head.id}">the artist page</a> when you find a public source.</p>`}`;
}

// ---- actions (event delegation; works for any container of cards)
export function bindCards(container, { onChange } = {}) {
  container.addEventListener('click', async ev => {
    const btn = ev.target.closest('[data-act]');
    if (!btn) return;
    const card = btn.closest('.card'); if (!card) return;
    const id = +card.dataset.id; const act = btn.dataset.act;
    if (act === 'toggle') {
      if (ev.target.closest('a')) return;
      const body = card.querySelector('.card-body');
      const opening = body.classList.contains('hidden');
      body.classList.toggle('hidden'); card.classList.toggle('open', opening);
      if (opening && !body.dataset.loaded) {
        body.innerHTML = '<div class="loading"><span class="spinner"></span></div>';
        try { body.innerHTML = bodyHtml(await loadDetail(id)); body.dataset.loaded = 1; } catch (e) { body.innerHTML = `<p class="red">${esc(e.message)}</p>`; }
      }
      return;
    }
    ev.preventDefault();
    try { await runAction(act, id, btn, { onChange, card }); } catch (e) { fail(e); }
  });
}

export async function runAction(act, id, btn, { onChange, card } = {}) {
  if (act === 'shortlist') {
    const d = await loadDetail(id);
    const on = d.pipeline !== 'shortlisted';
    await api(`/events/${id}`, { method: 'PATCH', body: { pipeline: on ? 'shortlisted' : 'discovered' } });
    toast(on ? 'Added to shortlist' : 'Removed from shortlist');
  } else if (act === 'dismiss') {
    const d = await loadDetail(id);
    await api(`/events/${id}`, { method: 'PATCH', body: { dismissed: !d.dismissed } });
    toast(d.dismissed ? 'Restored' : 'Dismissed — hidden from lists');
  } else if (act === 'copy') {
    const d = await loadDetail(id);
    if (!d.draft) return toast('No draft for this event type', 'err');
    await copy(`Subject: ${d.draft.subject}\n\n${d.draft.body}`);
    return;
  } else if (act === 'gmail') {
    const d = await loadDetail(id);
    if (!d.draft) return toast('No draft for this event type', 'err');
    return openGmail(d.draft, 'full');
  } else if (act === 'contacted') {
    const d = await loadDetail(id);
    return contactedSheet(d, onChange);
  } else if (act === 'research') {
    btn.disabled = true; const old = btn.innerHTML; btn.innerHTML = '<span class="spinner"></span> Researching…';
    try {
      const r = await api(`/events/${id}/research`, { method: 'POST', body: {} });
      sheet('Research results', `<ul class="reasons">${r.log.map(l => `<li>${esc(l)}</li>`).join('')}</ul><p class="note">Automated sources: MusicBrainz${'' /* Last.fm only if key */}, Last.fm (if a key is set), tour cross-reference. Use the artist page for agents &amp; management.</p>`);
    } finally { btn.disabled = false; btn.innerHTML = old; }
  } else return;
  detailCache.delete(id);
  onChange?.(id);
}

const blocking = dr => (dr?.conflicts || []).filter(c => c.level === 'block');
export const conflictHtml = list => list?.length ? `<div class="conflicts">${list.map(c => `<p class="small ${c.level === 'block' ? 'loc-unknown' : 'muted'}">${c.level === 'block' ? '⚠ ' : 'ℹ '}${esc(c.text)}</p>`).join('')}</div>` : '';

/** Open Gmail compose. Never records the message as sent — that is "Mark contacted". */
export async function openGmail(dr, mode = 'full') {
  if (blocking(dr).length && !confirm(`${blocking(dr).map(c => c.text).join('\n')}\n\nOpen a new message anyway?`)) return;
  let url = mode === 'full' ? dr.gmail : dr.gmail_recipient;
  if (mode === 'full' && dr.gmail_long) {
    await copy(`${dr.body}`);
    url = dr.gmail_recipient;
    toast('Message is long for a link — opened Gmail with the recipient only and copied the message. Paste it in.');
  } else if (!dr.to) toast('No verified email address — add the recipient in Gmail');
  if (mode === 'recipient') { await copy(dr.body); toast('Opened Gmail with the recipient; message copied — paste it in.'); }
  window.open(url, '_blank', 'noopener');
}

export function contactedSheet(d, onChange) {
  const r = d.route?.primary || {};
  const draft = d.draft || {};
  sheet('Mark as contacted', `<form>
    <p class="small muted">Record this only once the message has actually gone out.</p>
    ${conflictHtml(draft.conflicts)}
    <div class="grid2"><div><label>Name</label><input name="to_name" value="${attr(draft.to_name || r.name || '')}"></div><div><label>Email / handle</label><input name="to_email" value="${attr(draft.to || r.email || '')}"></div></div>
    <div class="grid2"><div><label>Organisation</label><input name="org" value="${attr(r.org || '')}"></div><div><label>Role</label><input name="role" value="${attr((r.role || '').replace(/_/g, ' '))}"></div></div>
    <div class="grid2"><div><label>Channel</label><select name="channel"><option value="email">Email</option><option value="instagram_dm">Instagram DM</option><option value="phone">Phone</option><option value="in_person">In person</option><option value="form">Web form</option></select></div>
    <div><label>Follow up on</label><input type="date" name="follow_up_at" placeholder="default"><div class="small faint">Blank = your default follow-up interval</div></div></div>
    <label>Subject</label><input name="subject" value="${attr(draft.subject || '')}">
    <label>Notes</label><textarea name="notes" placeholder="Anything worth remembering"></textarea>
    <div class="row" style="justify-content:flex-end;margin-top:1rem"><button type="button" data-close>Cancel</button><button class="btn-gold">Save</button></div></form>`, {
    onMount: (b, close) => b.querySelector('form').onsubmit = async e => {
      e.preventDefault();
      const f = formData(e.target); if (!f.follow_up_at) delete f.follow_up_at;
      const body = { ...f, role: f.role ? f.role.replace(/ /g, '_') : null, contact_id: r.id || null, body: draft.body || null, template: draft.template || null, status: 'sent', ...(draft.fan_available ? { fan_confirmed: !!draft.fan } : {}) };
      try {
        try { await api(`/events/${d.id}/outreach`, { method: 'POST', body }); }
        catch (err) {
          if (err.status !== 409) throw err;
          if (!confirm(`${err.message}\n\nRecord this as a separate contact anyway?`)) return;
          await api(`/events/${d.id}/outreach`, { method: 'POST', body: { ...body, confirm_duplicate: true } });
        }
        toast('Outreach recorded — follow-up reminder set'); close(); detailCache.delete(d.id); onChange?.(d.id);
      } catch (err) { fail(err); }
    },
  });
}

export function renderCards(el, items, { empty = 'Nothing here yet.', onChange } = {}) {
  el.innerHTML = items.length ? `<div class="cards">${items.map(e => cardHtml(e)).join('')}</div>` : `<div class="empty">${esc(empty)}</div>`;
  if (!el.dataset.bound) { bindCards(el, { onChange }); el.dataset.bound = 1; }
}
