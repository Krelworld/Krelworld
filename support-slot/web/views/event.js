// Full event page: evidence, lineup corrections, Instagram/poster submissions, outreach.
import { api, esc, attr, stars, nat, chip, fmtDate, fmtTime, relDays, LINEUP, ELIG, MOON, PIPE, PIPE_LABEL, toast, fail, copy, sheet, formData, locLabel, ago, shortDate, prepareImage, igSearch } from '../lib.js';
import { loadDetail, detailCache, actionsHtml, barsHtml, MAIN_LABELS, MOON_LABELS, runAction, contactedSheet } from '../card.js';
import { refreshCounts } from '../app.js';

export async function render(el, { arg, query }) {
  const id = +arg;
  detailCache.delete(id);
  const d = await loadDetail(id, true);
  const s = d.scores_full || {};
  const ev = d.event;
  const lu = LINEUP[d.lineup_status] || [d.lineup_status, ''];
  const elg = ELIG[d.eligibility] || [d.eligibility || '—', ''];
  const head = d.headliner;
  const reload = () => render(el, { arg, query: new URLSearchParams() });

  el.innerHTML = `
  <div class="hero">${d.image ? `<div class="bg" style="background-image:url('${attr(d.image)}')"></div>` : ''}
    <div class="inner">
      ${d.image ? `<div class="poster" style="background-image:url('${attr(d.image)}')"></div>` : ''}
      <div>
        <div class="eyebrow gold">${esc(fmtDate(d.date, { long: true, year: true }))}${d.time ? ' · ' + esc(fmtTime(d.time)) : ''} · ${esc(relDays(d.date))}</div>
        <h1>${esc(head?.name || d.title)} ${nat(head?.country)}</h1>
        ${head && head.name !== d.title ? `<p class="muted">${esc(d.title)}</p>` : ''}
        <p>${esc(d.venue)}${d.room && d.room !== d.venue ? ` · ${esc(d.room)}` : ''}${d.promoter ? ` · presented by ${esc(d.promoter.name)}` : d.promoter_raw ? ` · ${esc(d.promoter_raw)}` : ' · <span class="loc-unknown">promoter not identified</span>'}</p>
        <div class="chips">${chip(elg[0], elg[1])}${d.category === 'moonshot' && d.moonshot ? chip(MOON[d.moonshot.class], d.moonshot.actionable ? 'gold' : 'blue') : ''}${chip(lu[0], lu[1])}${d.bill_type ? chip(d.bill_type === 'touring' ? 'Touring bill' : d.bill_type === 'local' ? 'Local bill' : 'Bill type unclear') : ''}${d.status !== 'scheduled' ? chip(d.status, 'amber') : ''}${d.overridden ? chip('Manual override', 'gold') : ''}</div>
      </div>
      <div style="text-align:right">${d.category === 'moonshot'
        ? `<div class="eyebrow">Fit</div>${stars(s.music_stars, { lg: true })}<div class="eyebrow" style="margin-top:.3rem">Booking</div>${stars(s.booking_stars, { lg: true })}<div class="eyebrow" style="margin-top:.3rem">Strategic</div>${stars(s.strategic_stars, { lg: true })}`
        : s.provisional ? `<span class="provisional">unrated — research needed</span><div class="faint small">provisional ${s.overall}/100</div>` : `<div class="score lg">${s.overall ?? '—'}</div>${stars(s.stars, { lg: true })}`}</div>
    </div>
    <div class="card-actions" data-card-actions>${actionsHtml(d, d)}</div>
  </div>

  <div class="grid2">
    <div class="stack">
      <section class="panel"><h3>Why it's ${esc(elg[0].toLowerCase())}</h3>
        <ul class="reasons">${d.reasons.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
        ${d.review.length ? `<div class="note warn">${d.review.map(r => `<div>Review: ${esc(r)}</div>`).join('')}</div>` : ''}
        ${(ev.eligibility?.hints || []).map(h => `<div class="note">${esc(h)}</div>`).join('')}
      </section>

      <section class="panel"><h3>Lineup</h3>
        ${d.performers.map(p => performerRow(p)).join('') || '<p class="muted">No performers extracted yet. Add them below, or paste an Instagram post.</p>'}
        ${d.removed_performers.length ? `<p class="small faint">Removed manually: ${d.removed_performers.map(r => `${esc(r.name)} <a href="#" data-restore="${r.id}">restore</a>`).join(', ')}</p>` : ''}
        <details style="margin-top:.6rem"><summary class="small gold" style="cursor:pointer">Add a performer</summary>
          <form data-add-performer class="stack" style="margin-top:.5rem">
            <div class="grid2"><div><label>Name</label><input name="name" required></div>
            <div><label>Role</label><select name="role"><option value="support">Support</option><option value="special_guest">Special guest</option><option value="co_headliner">Co-headliner</option><option value="headliner">Headliner</option></select></div></div>
            <div class="grid2"><div><label>Locality (only if you know)</label><select name="locality"><option value="">Unknown</option><option value="local">Local (Boston area)</option><option value="touring">Touring</option></select></div>
            <div><label>Evidence</label><input name="evidence" placeholder="e.g. venue Instagram post 3 Dec"></div></div>
            <button class="btn-gold">Add to bill</button></form></details>
      </section>

      <section class="panel"><h3>Instagram &amp; poster evidence</h3>
        <p class="small muted">Paste a venue, promoter or artist post (link + caption) or upload a poster. The lineup is read for you, and nothing is applied until you confirm it.</p>
        <button data-submit>＋ Add post or poster</button>
        ${d.submissions.length ? `<ul class="clean" style="margin-top:.6rem">${d.submissions.map(x => `<li class="src">${x.url ? `<a href="${attr(x.url)}" target="_blank" rel="noopener">${esc(x.kind.replace('_', ' '))}</a>` : esc(x.kind)} · ${esc(x.status)} · ${esc(ago(x.created_at))}${x.parsed?.extra_mentions?.length ? `<br><span class="loc-unknown small">Tags not on listing: @${x.parsed.extra_mentions.map(esc).join(', @')}</span>` : ''}${x.status === 'pending' ? ` · <a href="#" data-review-sub="${x.id}">review</a>` : ''}</li>`).join('')}</ul>` : ''}
      </section>

      <section class="panel" id="correct"><h3>Manual corrections</h3>
        <p class="small muted">Overrides are labelled everywhere they appear and logged in the history.</p>
        <form data-override class="stack">
          <div class="grid2">
            <div><label>Eligibility</label><select name="eligibility"><option value="">Automatic (${esc(elg[0])})</option>${['eligible', 'investigate', 'excluded', 'watchlist'].map(x => `<option value="${x}" ${ev.override?.eligibility === x ? 'selected' : ''}>${ELIG[x][0]}</option>`).join('')}</select></div>
            <div><label>Lineup status</label><select name="lineup_status"><option value="">Automatic</option>${Object.entries(LINEUP).map(([k, v]) => `<option value="${k}" ${ev.override?.lineup_status === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></div>
            <div><label>Bill type</label><select name="bill_type"><option value="">Automatic</option><option value="touring" ${ev.override?.bill_type === 'touring' ? 'selected' : ''}>Touring</option><option value="local" ${ev.override?.bill_type === 'local' ? 'selected' : ''}>Local</option></select></div>
            <div><label>Support TBA announced?</label><select name="support_tba"><option value="">Automatic</option><option value="1" ${ev.override?.support_tba ? 'selected' : ''}>Yes</option></select></div>
          </div>
          <label>Reason (shown with the override)</label><input name="reason" value="${attr(ev.override?.reason || '')}" placeholder="e.g. Jordan confirmed the support is booked">
          <div class="grid2">
            <div><label>Promoter</label><select name="promoter_slug" data-promoter></select></div>
            <div><label>Show status</label><select name="status">${['scheduled', 'sold_out', 'postponed', 'rescheduled', 'cancelled'].map(x => `<option ${d.status === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
          </div>
          <label>Notes</label><textarea name="notes">${esc(d.notes || '')}</textarea>
          <div class="row"><button class="btn-gold">Save corrections</button><button type="button" data-clear-override class="btn-ghost">Clear all overrides</button></div>
        </form>
      </section>
    </div>

    <div class="stack">
      <section class="panel"><h3>${d.category === 'moonshot' ? 'Booking potential' : 'Score breakdown'}</h3>
        ${d.category === 'moonshot' ? `<p class="small">Musical fit: ${stars(s.music_stars)} <span class="muted">${s.music ?? '?'} · ${esc((s.music_reasons || []).slice(0, 2).join(' · '))}</span></p>${barsHtml(s.components, s.weights, MOON_LABELS)}<p class="note">${esc(s.disclaimer || '')}</p>`
          : `${barsHtml(s.components, s.weights, MAIN_LABELS)}<p class="note">Judgement aid, not a probability. Assessment confidence ${Math.round((s.confidence || 0) * 100)}%. Unknown components count as neutral (50) and are marked.</p>`}
      </section>

      <section class="panel"><h3>${d.category === 'moonshot' ? 'Recommended contact route' : 'Who to contact'}</h3>
        ${d.route?.primary ? contactBlock(d.route.primary) : '<p class="loc-unknown">No verified contact yet.</p>'}
        <ul class="reasons">${(d.route?.why || []).map(r => `<li>${esc(r)}</li>`).join('')}${(d.route?.warnings || []).map(r => `<li class="loc-unknown">${esc(r)}</li>`).join('')}</ul>
        ${d.route?.alternatives?.length ? `<details><summary class="small muted" style="cursor:pointer">Alternatives (use one at a time)</summary>${d.route.alternatives.map(contactBlock).join('')}</details>` : ''}
      </section>

      ${d.draft ? `<section class="panel"><h3>Draft message</h3>
        <p class="small muted">Built only from verified facts in the Viruette profile. Edit freely before sending.</p>
        <label>To</label><input data-d="to" value="${attr(d.draft.to)}" placeholder="Recipient email">
        <label>Subject</label><input data-d="subject" value="${attr(d.draft.subject)}">
        <label>Message</label><textarea class="draft" data-d="body">${esc(d.draft.body)}</textarea>
        <div class="row" style="margin-top:.6rem"><button data-copy-draft>Copy message</button><button data-gmail-draft>Open in Gmail</button><button class="btn-gold" data-contacted>Mark contacted</button></div>
      </section>` : ''}

      <section class="panel"><h3>Outreach</h3>
        <div class="row"><label style="margin:0">Pipeline stage</label><select data-pipeline style="width:auto">${['new', ...PIPE, 'dismissed'].map(p => `<option value="${p}" ${d.pipeline === p ? 'selected' : ''}>${PIPE_LABEL[p]}</option>`).join('')}</select></div>
        ${d.outreach.length ? d.outreach.map(o => `<div class="src"><strong>${esc(o.to_name || o.to_email || 'Contact')}</strong> · ${esc(o.channel)} · ${esc(shortDate(o.sent_at || o.created_at))}<br>
          <select data-outreach="${o.id}" style="width:auto;margin-top:.3rem">${['sent', 'follow_up', 'replied', 'declined', 'booked', 'no_response'].map(x => `<option ${o.status === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
          ${o.follow_up_at ? `<span class="small muted"> follow up ${esc(o.follow_up_at)}</span>` : ''}${o.notes ? `<div class="small muted">${esc(o.notes)}</div>` : ''}</div>`).join('') : '<p class="small muted">No outreach recorded.</p>'}
      </section>

      <section class="panel"><h3>Sources (${d.sources.length})</h3>
        ${d.sources.map(x => `<div class="src">${x.url ? `<a href="${attr(x.url)}" target="_blank" rel="noopener">${esc(x.source)}</a>` : esc(x.source)} — ${esc(x.title || '')}
          <div class="small muted">${esc((x.lineup || []).map ? (x.lineup || []).map(p => p.name).join(', ') : '')}</div>
          <div class="small faint">first seen ${esc(shortDate(x.first_seen_at))} · last seen ${esc(ago(x.last_seen_at))}${x.announced_at ? ` · announced ${esc(shortDate(x.announced_at))}` : ''}${x.missing_since ? ` · <span class="loc-unknown">not listed since ${esc(x.missing_since)} (not treated as removal)</span>` : ''}</div></div>`).join('')}
      </section>

      <section class="panel"><h3>Timeline</h3>
        <dl class="kv">
          <dt>First discovered</dt><dd>${esc(shortDate(d.dates.discovered))}</dd>
          <dt>Announced</dt><dd>${d.dates.announced ? esc(shortDate(d.dates.announced)) : '<span class="faint">not stated by sources</span>'}</dd>
          <dt>Last verified</dt><dd>${esc(ago(d.dates.verified))}</dd>
          <dt>Lineup changed</dt><dd>${d.dates.lineup_changed ? esc(shortDate(d.dates.lineup_changed)) : '—'}</dd>
          <dt>Research completed</dt><dd>${d.dates.research_completed ? esc(shortDate(d.dates.research_completed)) : '—'}</dd>
          <dt>Outreach</dt><dd>${d.outreach[0] ? esc(shortDate(d.outreach[d.outreach.length - 1].sent_at || d.outreach[d.outreach.length - 1].created_at)) : '—'}</dd>
        </dl>
        <ul class="clean timeline" style="margin-top:.8rem">${d.changes.map(c => `<li><span class="at">${esc(shortDate(c.at))}</span> ${esc(c.detail || c.kind)}</li>`).join('')}</ul>
      </section>
    </div>
  </div>`;

  // promoter select
  api('/meta').then(m => {
    const sel = el.querySelector('[data-promoter]');
    sel.innerHTML = `<option value="">Not identified</option>${m.promoters.map(p => `<option value="${p.slug}" ${d.promoter_slug === p.slug ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}`;
  });
  if (query?.get('correct')) setTimeout(() => el.querySelector('#correct').scrollIntoView({ behavior: 'smooth' }), 60);

  const act = async (fn, msg) => { try { await fn(); if (msg) toast(msg); detailCache.delete(id); await reload(); refreshCounts(); } catch (e) { fail(e); } };

  el.querySelector('[data-card-actions]').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    e.preventDefault(); runAction(b.dataset.act, id, b, { onChange: reload }).catch(fail);
  });
  el.querySelector('[data-add-performer]').onsubmit = e => { e.preventDefault(); act(() => api(`/events/${id}/performers`, { method: 'POST', body: formData(e.target) }), 'Performer added'); };
  el.querySelectorAll('[data-restore]').forEach(a => a.onclick = e => { e.preventDefault(); act(() => api(`/events/${id}/performers/${a.dataset.restore}`, { method: 'PATCH', body: { removed: false } }), 'Restored'); });
  el.querySelectorAll('[data-perf]').forEach(row => {
    const pid = row.dataset.perf; const aid = row.dataset.artist;
    row.querySelector('[data-role]')?.addEventListener('change', e => act(() => api(`/events/${id}/performers/${pid}`, { method: 'PATCH', body: { role: e.target.value } }), 'Role updated'));
    row.querySelector('[data-remove]')?.addEventListener('click', () => act(() => api(`/events/${id}/performers/${pid}`, { method: 'PATCH', body: { removed: true } }), 'Removed from bill'));
    row.querySelectorAll('[data-loc]').forEach(b => b.addEventListener('click', () => act(() => api(`/artists/${aid}`, { method: 'PATCH', body: { manual: { locality: b.dataset.loc || null, locality_note: b.dataset.loc ? `confirmed manually for ${d.title}` : null } } }), b.dataset.loc ? `Marked ${b.dataset.loc} — remembered for future shows` : 'Locality back to automatic')));
  });
  el.querySelector('[data-override]').onsubmit = e => {
    e.preventDefault();
    const f = formData(e.target);
    const override = { eligibility: f.eligibility || null, lineup_status: f.lineup_status || null, bill_type: f.bill_type || null, support_tba: f.support_tba ? true : null, reason: f.reason || null };
    act(() => api(`/events/${id}`, { method: 'PATCH', body: { override, promoter_slug: f.promoter_slug || null, status: f.status, notes: f.notes } }), 'Saved — re-evaluated');
  };
  el.querySelector('[data-clear-override]').onclick = () => act(() => api(`/events/${id}`, { method: 'PATCH', body: { override: { eligibility: null, lineup_status: null, bill_type: null, support_tba: null, reason: null, category: null } } }), 'Overrides cleared');
  el.querySelector('[data-submit]').onclick = () => submissionSheet({ eventId: id, onDone: reload });
  el.querySelectorAll('[data-review-sub]').forEach(a => a.onclick = async e => { e.preventDefault(); const subs = await api('/submissions'); const sub = subs.find(x => x.id === +a.dataset.reviewSub); confirmSubmission(sub, id, reload); });
  el.querySelector('[data-pipeline]').onchange = e => act(() => api(`/events/${id}`, { method: 'PATCH', body: e.target.value === 'dismissed' ? { dismissed: true } : { pipeline: e.target.value, dismissed: false } }), 'Stage updated');
  el.querySelectorAll('[data-outreach]').forEach(s => s.onchange = () => act(() => api(`/outreach/${s.dataset.outreach}`, { method: 'PATCH', body: { status: s.value } }), 'Updated'));
  const draftVal = () => ({ to: el.querySelector('[data-d=to]').value, subject: el.querySelector('[data-d=subject]').value, body: el.querySelector('[data-d=body]').value });
  el.querySelector('[data-copy-draft]')?.addEventListener('click', () => { const x = draftVal(); copy(`Subject: ${x.subject}\n\n${x.body}`); });
  el.querySelector('[data-gmail-draft]')?.addEventListener('click', () => {
    const x = draftVal(); const q = new URLSearchParams({ view: 'cm', fs: '1', to: x.to, su: x.subject, body: x.body });
    window.open(`https://mail.google.com/mail/?${q}`, '_blank', 'noopener');
  });
  el.querySelector('[data-contacted]')?.addEventListener('click', () => { const x = draftVal(); contactedSheet({ ...d, draft: { ...d.draft, ...x } }, reload); });
}

function performerRow(p) {
  const a = p.artist; const b = p.bill || {};
  const loc = b.locality || a.locality; const manual = a.manual?.locality;
  return `<div class="performer" data-perf="${p.performer_id}" data-artist="${a.id}">
    <div><a class="name" href="#/artist/${a.id}">${esc(a.name)}</a> ${nat(a.country)}
      ${a.links?.instagram ? `<a class="btn btn-ig btn-sm" href="${attr(a.links.instagram)}" target="_blank" rel="noopener">IG${a.instagram_status === 'unverified' ? '?' : ''}</a>` : `<a class="btn btn-sm" href="${attr(igSearch(a.name))}" target="_blank" rel="noopener" title="Search Instagram">IG search</a>`}</div>
    <div class="small">${a.music?.score != null ? `fit ${stars(a.music_stars)}` : '<span class="faint">fit unknown</span>'}</div>
    <div class="basis">${locLabel(loc)}${manual ? ' (your confirmation)' : ''} — ${esc(b.basis || '')}${a.base ? ` · based in ${esc(a.base)}` : ''}${p.manual ? ' · <span class="gold">added/edited manually</span>' : ''}</div>
    <div class="row" style="grid-column:1/-1;gap:.35rem">
      <select data-role style="width:auto;padding:.25rem .5rem;font-size:.78rem">${['headliner', 'co_headliner', 'support', 'special_guest', 'additional'].map(r => `<option value="${r}" ${p.role === r ? 'selected' : ''}>${r.replace('_', ' ')}</option>`).join('')}</select>
      <button class="btn-sm ${manual === 'local' ? 'on' : ''}" data-loc="local">Local</button>
      <button class="btn-sm ${manual === 'touring' ? 'on' : ''}" data-loc="touring">Touring</button>
      ${manual ? '<button class="btn-sm btn-ghost" data-loc="">Auto</button>' : ''}
      <button class="btn-sm btn-ghost btn-danger" data-remove>Remove</button>
    </div>
    ${(p.evidence || []).length ? `<div class="basis faint">Evidence: ${(p.evidence || []).slice(-2).map(x => esc(`${x.source || ''}${x.text ? ': ' + String(x.text).slice(0, 90) : ''}`)).join(' · ')}</div>` : ''}
  </div>`;
}

function contactBlock(c) {
  const status = { verified: ['verified', 'green'], user_supplied: ['from you', 'gold'], unconfirmed: ['unconfirmed', 'amber'], historic: ['historic', 'red'] }[c.status] || [c.status, ''];
  return `<div class="src"><strong>${esc(c.name)}</strong>${c.title ? ` — ${esc(c.title)}` : ''}${c.org ? `, ${esc(c.org)}` : ''} ${c.status ? chip(status[0], status[1]) : ''}${c.note ? `<div class="small loc-unknown">${esc(c.note)}</div>` : ''}
    <div class="small">${c.email ? `<a href="mailto:${attr(c.email)}">${esc(c.email)}</a>` : ''}${c.phone ? ` · ${esc(c.phone)}` : ''}${c.url ? ` · <a href="${attr(c.url)}" target="_blank" rel="noopener">link</a>` : ''}</div>
    ${c.source_url ? `<div class="small faint">source: <a href="${attr(c.source_url)}" target="_blank" rel="noopener">${esc(new URL(c.source_url, location.href).host)}</a></div>` : ''}</div>`;
}

// ---- Instagram post / poster submission (also used from the top bar)
export function submissionSheet({ eventId = null, onDone } = {}) {
  sheet('Add Instagram post or poster', `<form class="stack">
    <p class="small muted">Use posts you can see yourself. Paste the post link and its caption (Instagram does not allow the app to read posts directly unless the Graph API is configured), or upload a screenshot or poster.</p>
    <div><label>Instagram post link</label><input name="url" type="url" placeholder="https://www.instagram.com/p/…" inputmode="url"></div>
    <div><label>Caption / text</label><textarea name="text" placeholder="Paste the caption, including @tags and dates"></textarea></div>
    <div><label>Poster or screenshot</label><input name="image" type="file" accept="image/*"></div>
    ${eventId ? '' : `<div><label>Which show? (optional — you can choose after reading)</label><input name="event_q" placeholder="Search by artist or date" list="ev-opts"><datalist id="ev-opts"></datalist></div>`}
    <button class="btn-gold">Read lineup</button><p class="small faint" data-status></p></form>`, {
    onMount: (b, close) => {
      const form = b.querySelector('form');
      let evOpts = [];
      if (!eventId) api('/events?list=all&sort=date&limit=1000').then(r => { evOpts = r.items; b.querySelector('#ev-opts').innerHTML = r.items.map(e => `<option value="${attr(`${e.date} · ${e.title} · ${e.venue}`)}">`).join(''); });
      form.onsubmit = async e => {
        e.preventDefault();
        const st = b.querySelector('[data-status]'); st.innerHTML = '<span class="spinner"></span> Reading…';
        try {
          const file = form.image.files[0];
          const image = file ? await prepareImage(file) : null;
          let eid = eventId;
          if (!eid && form.event_q?.value) eid = evOpts.find(x => `${x.date} · ${x.title} · ${x.venue}` === form.event_q.value)?.id || null;
          const r = await api('/submissions', { method: 'POST', body: { url: form.url.value || null, text: form.text.value, image, event_id: eid, kind: form.url.value ? 'instagram_post' : undefined } });
          close();
          confirmSubmission({ id: r.id, parsed: { ...r.parsed, method: r.method } }, eid, onDone, evOpts);
        } catch (err) { st.textContent = ''; fail(err); }
      };
    },
  });
}

async function confirmSubmission(sub, eventId, onDone, evOpts = null) {
  const p = sub.parsed || {};
  const perf = p.performers || [];
  if (!eventId && !evOpts) evOpts = (await api('/events?list=all&sort=date&limit=1000')).items;
  const guess = !eventId && p.event_date ? evOpts.filter(e => e.date === p.event_date) : [];
  sheet('Confirm lineup', `<form class="stack">
    <p class="small muted">Read by ${esc(p.method === 'claude' ? 'Claude' : p.method || 'parser')}. Check every name against the post — untick anything that isn't a billed act.</p>
    ${!eventId ? `<div><label>Show</label><select name="event_id" required><option value="">Choose…</option>${(guess.length ? guess : evOpts).map(e => `<option value="${e.id}">${esc(`${e.date} · ${e.title} · ${e.venue}`)}</option>`).join('')}</select></div>` : ''}
    <div data-rows>${perf.map((x, i) => perfEditRow(x, i)).join('')}</div>
    <button type="button" class="btn-sm" data-add-row>+ Add a name</button>
    ${p.mentions?.length ? `<p class="small muted">Tagged accounts: @${p.mentions.map(esc).join(', @')}</p>` : ''}
    ${p.support_tba ? '<p class="small gold">The post says support is TBA.</p>' : ''}
    <div class="row" style="justify-content:flex-end"><button type="button" data-reject class="btn-ghost">Discard</button><button class="btn-gold">Apply to show</button></div></form>`, {
    onMount: (b, close) => {
      const form = b.querySelector('form');
      b.querySelector('[data-add-row]').onclick = () => b.querySelector('[data-rows]').insertAdjacentHTML('beforeend', perfEditRow({ name: '', role: 'support', locality_hint: 'unknown' }, Date.now()));
      b.querySelector('[data-reject]').onclick = async () => { await api(`/submissions/${sub.id}`, { method: 'PATCH', body: { status: 'rejected' } }); close(); onDone?.(); };
      form.onsubmit = async e => {
        e.preventDefault();
        const rows = [...b.querySelectorAll('.perf-edit')].filter(r => r.querySelector('[name=keep]').checked && r.querySelector('[name=name]').value.trim());
        const performers = rows.map(r => ({ name: r.querySelector('[name=name]').value.trim(), role: r.querySelector('[name=role]').value, locality_hint: r.querySelector('[name=loc]').value, instagram_handle: r.querySelector('[name=ig]').value.trim() || null, evidence: r.dataset.evidence || 'confirmed from post' }));
        try {
          const r = await api(`/submissions/${sub.id}/accept`, { method: 'POST', body: { performers, event_id: eventId || form.event_id?.value } });
          toast('Lineup evidence applied — show re-evaluated'); close();
          if (onDone) onDone(); else location.hash = `#/event/${r.event_id}`;
        } catch (err) { fail(err); }
      };
    },
  });
}

function perfEditRow(x, i) {
  return `<div class="perf-edit src" data-evidence="${attr(x.evidence || '')}"><div class="row">
    <input type="checkbox" name="keep" checked aria-label="Keep">
    <input name="name" class="grow" value="${attr(x.name)}" placeholder="Act name">
    <select name="role" style="width:auto">${['headliner', 'co_headliner', 'support', 'special_guest'].map(r => `<option value="${r}" ${x.role === r ? 'selected' : ''}>${r.replace('_', ' ')}</option>`).join('')}</select></div>
    <div class="row" style="margin-top:.35rem"><select name="loc" style="width:auto"><option value="unknown">locality unknown</option><option value="local" ${x.locality_hint === 'local' ? 'selected' : ''}>post says local</option><option value="touring" ${x.locality_hint === 'touring' ? 'selected' : ''}>post says touring</option></select>
    <input name="ig" class="grow" value="${attr(x.instagram_handle || '')}" placeholder="@handle only if tagged in the post"></div>
    ${x.evidence ? `<div class="small faint">“${esc(x.evidence.slice(0, 120))}”</div>` : ''}</div>`;
}
