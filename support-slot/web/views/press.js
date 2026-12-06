// Press & Record Labels: rated contacts, the band's releases, and pitches drafted in the band's own style.
// One view serves both sections (#/press and #/labels). Nothing is sent from here: drafts open in Gmail and a
// pitch is recorded only when you tap "Mark as sent".
import { api, esc, attr, chip, toast, fail, sheet, formData, shortDate, copy, confirmSheet, store } from '../lib.js';
import { openGmail } from '../card.js';

const SUB_CHIP = { yes: ['Open to submissions', 'green'], pr_only: ['PR only', 'red'], no: ['Closed', 'red'], unclear: ['Policy unclear', 'amber'] };
const EMAIL_CHIP = { listed: ['Address on their site', 'green'], verified: ['Has replied', 'green'], unverified: ['Address unchecked', 'amber'], bounced: ['Bounced', 'red'] };
const SRC = s => !s || s === 'manual' ? 'Added by you' : s === 'directory' ? 'Public directory' : /^import:/.test(s) ? 'Your email history' : s;
const starHtml = r => `<span class="stars" title="${attr(r.reasons.join('\n'))}">${'★'.repeat(r.stars)}<span class="off">${'★'.repeat(5 - r.stars)}</span></span>${r.provisional ? '<span class="small faint"> prov.</span>' : ''}`;

export async function render(el, { view, arg }) {
  const kind = view === 'labels' ? 'label' : 'press';
  const d = await api('/press');
  if (arg && /^\d+$/.test(arg)) return workspace(el, d, kind, +arg);
  const L = kind === 'label';
  const list = d.lists[kind];
  const tiers = L ? d.label_tiers : d.reach;
  const pitches = d.outreach.filter(o => (d.contacts.find(c => c.id === o.contact_id)?.kind || 'press') === kind);
  const due = d.follow_ups_due.filter(o => (d.contacts.find(c => c.id === o.contact_id)?.kind || 'press') === kind);
  const f = store.get(`press-filter-${kind}`, { q: '', tier: '', sub: 'open', stars: 0, hist: '' });

  el.innerHTML = `<div class="page-head"><div class="eyebrow">${L ? 'Labels' : 'Press'}</div><h1>${L ? 'Record Labels' : 'Press'}</h1>
    <p>${L
      ? 'Independent labels whose rosters fit Viruette, ranked by size, genre fit, how realistic a deal is at the band’s current level, and any history with you. Only submission routes the labels publish themselves are listed.'
      : 'Writers, outlets, radio and playlists, ranked by reach, genre fit, how realistic coverage is at the band’s current level, and whether they’ve featured or replied to you. Paste a press release and each pitch is written in your own style with that release’s details.'}
    Ratings are priorities, not predictions — tap the stars to see why.</p></div>

    ${due.length ? `<div class="panel" style="border-color:var(--gold-dim)"><h3>Follow-ups due (${due.length})</h3>${due.map(o => `<div class="src"><strong>${esc(o.to_name || o.to_email)}</strong>${o.outlet ? ` · ${esc(o.outlet)}` : ''} · “${esc(o.release_title || o.subject || '')}” · sent ${esc(shortDate(o.sent_at))}
      <div class="row" style="margin-top:.3rem">${o.release_id ? `<a class="btn btn-sm" href="#/${view}/${o.release_id}">Write follow-up</a>` : ''}<button class="btn-sm" data-o-status="${o.id}:no_reply">No reply — stop</button></div></div>`).join('')}</div>` : ''}

    <div class="section-head"><h2>${L ? 'What you’re pitching' : 'Releases & announcements'}</h2><button class="btn-gold" data-new-release>＋ Paste a press release</button></div>
    ${d.releases.length ? `<div class="cards">${d.releases.map(r => `<a class="panel" href="#/${view}/${r.id}" style="display:block;text-decoration:none">
      <div class="eyebrow">${esc(r.kind || 'release')}${r.facts?.release_date ? ` · ${esc(r.facts.release_date)}` : ''}</div><h3>${esc(r.title)}</h3>
      <div class="small muted">${(n => `${n} ${L ? (n === 1 ? 'submission' : 'submissions') : (n === 1 ? 'pitch' : 'pitches')}`)(pitches.filter(o => o.release_id === r.id).length)} logged · added ${esc(shortDate(r.created_at))}</div>
      <div class="small gold" style="margin-top:.3rem">${L ? 'Write submissions →' : 'Write pitches →'}</div></a>`).join('')}</div>`
      : `<div class="empty"><p class="muted">Paste a press release (or a few lines about a single, video, show or tour). The app pulls out the title, date, links and quote, and writes each ${L ? 'submission' : 'pitch'} with them.</p></div>`}

    <div class="section-head"><h2>${L ? 'Labels' : 'Contacts'} <span class="muted small">${list.length}</span></h2>
      <div class="row"><button data-add>＋ ${L ? 'Label' : 'Contact'}</button></div></div>
    <div class="filters">
      <input type="search" data-f="q" placeholder="Search name, outlet, genre" value="${attr(f.q)}">
      <select data-f="tier"><option value="">${L ? 'Any size' : 'Any reach'}</option>${Object.entries(tiers).map(([k, v]) => `<option value="${k}" ${f.tier === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>
      <select data-f="sub"><option value="">Any policy</option><option value="open" ${f.sub === 'open' ? 'selected' : ''}>Hide closed</option><option value="yes" ${f.sub === 'yes' ? 'selected' : ''}>Open only</option></select>
      <select data-f="stars"><option value="0">Any rating</option>${[5, 4, 3, 2].map(n => `<option value="${n}" ${+f.stars === n ? 'selected' : ''}>${n}★ and up</option>`).join('')}</select>
      <select data-f="hist"><option value="">Any history</option><option value="known" ${f.hist === 'known' ? 'selected' : ''}>Featured or replied</option><option value="new" ${f.hist === 'new' ? 'selected' : ''}>Never contacted</option></select>
    </div>
    <div data-list></div>

    <div class="section-head"><h2>${L ? 'Submissions' : 'Pitches'} sent <span class="muted small">${pitches.length}</span></h2></div>
    ${pitches.length ? `<div class="panel" style="padding:0"><div class="table-wrap"><table class="stack-sm"><thead><tr><th>To</th><th>Release</th><th>Sent</th><th>Status</th></tr></thead><tbody>
      ${pitches.slice(0, 60).map(o => `<tr><td><strong>${esc(o.to_name || o.to_email || '?')}</strong><div class="small faint">${esc(o.outlet || '')}</div></td><td class="small">${esc(o.release_title || o.subject || '')}</td>
        <td class="small">${esc(shortDate(o.sent_at))}${o.follow_up_at ? `<div class="faint">follow up ${esc(o.follow_up_at)}</div>` : ''}</td>
        <td><select data-status="${o.id}" style="width:auto">${Object.entries(d.status).map(([k, v]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        ${o.coverage_url ? `<div class="small"><a href="${attr(o.coverage_url)}" target="_blank" rel="noopener">coverage</a></div>` : ''}</td></tr>`).join('')}</tbody></table></div></div>`
      : `<p class="muted small">Nothing logged yet. A ${L ? 'submission' : 'pitch'} is recorded when you tap “Mark as sent” after sending it yourself.</p>`}

    <div class="section-head"><h2>Templates &amp; house style</h2></div>
    <div class="panel"><p class="small muted">${d.style?.notes ? esc(d.style.notes) : 'No house-style notes yet. Importing your email history adds notes on how you usually write; you can also write them yourself.'}</p>
      <div class="row" style="flex-wrap:wrap">${d.templates.filter(t => (t.kind || 'press') === kind).map(t => `<button class="btn-sm" data-tpl="${attr(t.key)}">${esc(t.label)}${t.customised ? ' ✎' : ''}</button>`).join('')}
      <button class="btn-sm btn-ghost" data-style>House style &amp; sign-off</button></div></div>
    ${!L && d.directory ? `<p class="note">Public directory checked ${esc(d.directory.checked_at || '?')}: ${d.directory.entries} outlets and labels. Edited or deleted entries are left alone when it refreshes.</p>` : ''}`;

  const draw = () => {
    const q = f.q.toLowerCase();
    const rows = list.filter(c => (!q || [c.name, c.outlet, c.beat, c.email, c.location, ...(c.roster || []), ...(c.tags || [])].join(' ').toLowerCase().includes(q))
      && (!f.tier || c.reach === f.tier) && (f.sub !== 'open' || !['no', 'pr_only'].includes(c.accepts_submissions)) && (f.sub !== 'yes' || c.accepts_submissions === 'yes')
      && c.rating.stars >= +f.stars && (!f.hist || (f.hist === 'known' ? (c.rating.featured || c.received > 0) : !c.sent && !c.received)));
    el.querySelector('[data-list]').innerHTML = contactTable(rows, d, kind);
    el.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => contactSheet(list.find(c => c.id === +b.dataset.edit), d, kind, () => render(el, { view, arg })));
    el.querySelectorAll('[data-why]').forEach(b => b.onclick = () => { const c = list.find(x => x.id === +b.dataset.why); sheet(`${c.outlet || c.name}: ${c.rating.stars}★`, `<ul class="reasons">${c.rating.reasons.map(r => `<li>${esc(r)}</li>`).join('')}</ul><p class="note">Score ${c.rating.score}/100 from ${L ? 'size' : 'reach'}, genre fit, stature and history. Edit the ${L ? 'label' : 'contact'} to change any input or set your own rating.</p>`); });
  };
  draw();
  el.querySelectorAll('[data-f]').forEach(i => i.oninput = () => { f[i.dataset.f] = i.value; store.set(`press-filter-${kind}`, f); draw(); });
  el.querySelector('[data-add]').onclick = () => contactSheet(null, d, kind, () => render(el, { view, arg }));
  el.querySelector('[data-new-release]').onclick = () => releaseSheet(null, d, id => { location.hash = `#/${view}/${id}`; });
  el.querySelectorAll('[data-status]').forEach(s => s.onchange = () => setStatus(+s.dataset.status, s.value, () => render(el, { view, arg })));
  el.querySelectorAll('[data-o-status]').forEach(b => b.onclick = () => { const [id, st] = b.dataset.oStatus.split(':'); setStatus(+id, st, () => render(el, { view, arg })); });
  el.querySelectorAll('[data-tpl]').forEach(b => b.onclick = () => templateSheet(d.templates.find(t => t.key === b.dataset.tpl), () => render(el, { view, arg })));
  el.querySelector('[data-style]').onclick = () => styleSheet(d.style, () => render(el, { view, arg }));
}

function contactTable(rows, d, kind) {
  const L = kind === 'label';
  if (!rows.length) return `<div class="empty"><p class="muted">No ${L ? 'labels' : 'contacts'} match. ${L ? 'Labels arrive with the public directory, or add your own.' : 'Contacts arrive from the public directory and from importing your email history (Settings → Import), or add your own.'}</p></div>`;
  return `<div class="panel" style="padding:0"><div class="table-wrap"><table class="stack-sm"><thead><tr><th>Rating</th><th>${L ? 'Label' : 'Outlet / person'}</th><th>${L ? 'Releases' : 'Covers'}</th><th>How to reach</th><th>History</th><th></th></tr></thead><tbody>
  ${rows.map(c => { const sc = SUB_CHIP[c.accepts_submissions]; const ec = EMAIL_CHIP[c.email_status]; return `<tr class="${c.active ? '' : 'faint'}">
    <td><button class="btn-ghost btn-sm" data-why="${c.id}" style="padding:0">${starHtml(c.rating)}</button><div class="small faint">${esc((L ? d.label_tiers : d.reach)[c.reach] || '')}</div></td>
    <td><strong>${esc(c.outlet || c.name || c.email)}</strong>${c.outlet && c.name ? `<div class="small">${esc(c.name)}${c.role ? ` · ${esc(c.role.replace(/_/g, ' '))}` : ''}</div>` : ''}
      <div class="small faint">${esc([c.location, c.country].filter(Boolean).join(', '))}${c.url ? ` · <a href="${attr(c.url)}" target="_blank" rel="noopener">site</a>` : ''}</div></td>
    <td class="small">${esc(c.beat || '')}${(c.roster || []).length ? `<div class="faint">${esc(c.roster.slice(0, 4).join(', '))}</div>` : ''}</td>
    <td class="small">${sc ? chip(sc[0], sc[1]) : ''} ${ec ? chip(ec[0], ec[1]) : ''}
      ${c.email ? `<div><a href="mailto:${attr(c.email)}">${esc(c.email)}</a></div>` : ''}${c.submission_url ? `<div><a href="${attr(c.submission_url)}" target="_blank" rel="noopener">${esc(d.submission_methods[c.submission_method] || 'Submission page')}</a></div>` : ''}
      ${c.verified_at ? `<div class="faint">checked ${esc(c.verified_at)}</div>` : ''}</td>
    <td class="small">${c.rating.featured ? chip('Featured you', 'gold') + ' ' : ''}${c.sent || c.received ? `${c.sent} sent · ${c.received} ${c.received === 1 ? "reply" : "replies"}` : '<span class="faint">none</span>'}${c.last_contact_at ? `<div class="faint">last ${esc(shortDate(c.last_contact_at))}</div>` : ''}<div class="faint">${esc(SRC(c.source))}</div></td>
    <td><button class="btn-sm btn-ghost" data-edit="${c.id}">Edit</button></td></tr>`; }).join('')}
  </tbody></table></div></div>`;
}

// ---- Release workspace: facts, ranked recipients, and the draft for each.
async function workspace(el, d, kind, id) {
  const L = kind === 'label';
  const view = L ? 'labels' : 'press';
  const { release: r } = await api(`/press/releases/${id}`);
  const list = d.lists[kind].filter(c => c.active && (c.email || c.submission_url));
  const sentTo = new Map(d.outreach.filter(o => o.release_id === id).map(o => [o.contact_id, o]));
  // One suggestion per outlet: the best-rated person there, so an outlet isn't pitched several times at once.
  const byOutlet = new Map();
  for (const c of list) { const k = (c.outlet || c.email || c.id).toString().toLowerCase(); if (!byOutlet.has(k)) byOutlet.set(k, c); }
  const top = [...byOutlet.values()].filter(c => !['no', 'pr_only'].includes(c.accepts_submissions) && c.email_status !== 'bounced');
  const F = r.facts || {};
  const FIELDS = [['title', 'Title'], ['kind', 'Kind'], ['release_date', 'Release / show date'], ['hook', 'One-line hook'], ['quote', 'Quote'], ['stream', 'Private stream'], ['link', 'Public link'],
    ['video', 'Video'], ['assets', 'Press assets'], ['label', 'Label'], ['producer', 'Producer'], ['shows', 'Shows (one per line)'], ['tickets', 'Tickets']];

  el.innerHTML = `<div class="page-head"><div class="eyebrow"><a href="#/${view}">← ${L ? 'Record Labels' : 'Press'}</a></div><h1>${esc(r.title)}</h1>
    <p>${L ? 'Submissions' : 'Pitches'} for this ${esc(r.kind || 'release')}. Each draft uses the details below; anything missing is left out rather than guessed. Send them yourself — a few at a time, best fits first — and tap “Mark as sent” for each.</p></div>
    <details class="panel" ${Object.keys(F).length < 3 ? 'open' : ''}><summary style="cursor:pointer"><strong>Release details</strong> <span class="small muted">pulled from your text — check and correct</span></summary>
      <form data-facts class="stack" style="margin-top:.6rem">${FIELDS.map(([k, lab]) => `<label>${lab}</label>${['hook', 'quote', 'shows'].includes(k) ? `<textarea name="${k}" rows="2">${esc(F[k] || '')}</textarea>` : `<input name="${k}" value="${attr(F[k] || '')}">`}`).join('')}
      <div class="row"><button class="btn-gold">Save details</button><button type="button" data-reextract>Re-read from text</button><button type="button" class="btn-ghost" data-edit-text>Edit original text</button><button type="button" class="btn-ghost btn-danger" data-del-release>Delete</button></div></form></details>

    <div class="section-head"><h2>Suggested ${L ? 'labels' : 'recipients'} <span class="muted small">${top.length}</span></h2></div>
    <p class="small muted">Best-rated first, one per ${L ? 'label' : 'outlet'}. Closed inboxes and bounced addresses are left out${list.length > top.length ? ` (${list.length - top.length} hidden)` : ''}.</p>
    <div class="panel" style="padding:0"><div class="table-wrap"><table class="stack-sm"><tbody>
    ${top.map(c => { const s = sentTo.get(c.id); return `<tr><td>${starHtml(c.rating)}</td><td><strong>${esc(c.outlet || c.name)}</strong>${c.outlet && c.name ? `<div class="small">${esc(c.name)}</div>` : ''}<div class="small faint">${esc(c.beat || '')}</div></td>
      <td class="small">${s ? `${chip(d.status[s.status] || s.status, s.status === 'covered' ? 'gold' : '')}<div class="faint">${esc(shortDate(s.sent_at))}</div>` : c.received ? chip('Has replied before', 'green') : ''}</td>
      <td><button class="btn-sm ${s ? '' : 'btn-gold'}" data-draft="${c.id}">${s ? 'Follow-up' : 'Draft'}</button></td></tr>`; }).join('') || `<tr><td class="muted">No ${L ? 'labels' : 'contacts'} with an email or submission page yet.</td></tr>`}
    </tbody></table></div></div>
    <div data-draft-panel></div>`;

  const reload = () => workspace(el, d, kind, id);
  el.querySelector('[data-facts]').onsubmit = e => { e.preventDefault(); api(`/press/releases/${id}`, { method: 'PATCH', body: { facts: formData(e.target) } }).then(() => { toast('Saved'); reload(); }).catch(fail); };
  el.querySelector('[data-reextract]').onclick = () => api(`/press/releases/${id}/reextract`, { method: 'POST' }).then(reload).catch(fail);
  el.querySelector('[data-edit-text]').onclick = () => releaseSheet(r, d, reload);
  el.querySelector('[data-del-release]').onclick = async () => { if (await confirmSheet('Delete release?', 'Logged pitches stay in the history.')) api(`/press/releases/${id}`, { method: 'DELETE' }).then(() => { location.hash = `#/${view}`; }).catch(fail); };
  el.querySelectorAll('[data-draft]').forEach(b => b.onclick = () => showDraft(el.querySelector('[data-draft-panel]'), id, +b.dataset.draft, null, reload));
}

async function showDraft(panel, rid, cid, tpl, reload) {
  let dr;
  try { dr = await api(`/press/releases/${rid}/draft?${new URLSearchParams({ contact_id: cid, ...(tpl ? { template: tpl } : {}) })}`); } catch (e) { return fail(e); }
  panel.innerHTML = `<div class="panel" style="margin-top:1rem"><h3>Draft to ${esc(dr.to_name || dr.outlet || dr.to)}</h3>
    <div class="grid2"><div><label>Template</label><select data-tpl>${dr.options.map(o => `<option value="${o.key}" ${o.key === dr.template ? 'selected' : ''}>${esc(o.label)}${o.key === dr.template_auto ? ' (suggested)' : ''}</option>`).join('')}</select></div><div></div></div>
    <p class="small muted">${esc(dr.template_why)}</p>
    ${dr.warnings.map(w => `<p class="small loc-unknown">⚠ ${esc(w)}</p>`).join('')}
    ${dr.notes.length ? `<ul class="reasons">${dr.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    <label>To</label><input data-d="to" value="${attr(dr.to)}">
    <label>Subject</label><input data-d="subject" value="${attr(dr.subject)}">
    <label>Message</label><textarea class="draft" data-d="body">${esc(dr.body)}</textarea>
    <div class="row" style="margin-top:.6rem;flex-wrap:wrap">
      <button data-copy>Copy message</button><button data-gmail="full">Open in Gmail</button>
      ${dr.submission_url ? `<a class="btn" href="${attr(dr.submission_url)}" target="_blank" rel="noopener">Open submission page</a>` : ''}
      <button class="btn-gold" data-sent>Mark as sent</button></div>
    <p class="note">Opening Gmail records nothing. Tap “Mark as sent” once it has actually gone.</p></div>`;
  panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const val = () => ({ to: panel.querySelector('[data-d=to]').value.trim(), subject: panel.querySelector('[data-d=subject]').value, body: panel.querySelector('[data-d=body]').value });
  const links = () => {
    const x = val(); const u = new URL(dr.gmail_recipient); u.searchParams.set('to', x.to);
    const full = new URL(u); full.searchParams.set('su', x.subject); full.searchParams.set('body', x.body);
    return { ...dr, ...x, gmail_recipient: u.toString(), gmail: full.toString(), gmail_long: full.toString().length > 1800 };
  };
  panel.querySelector('[data-tpl]').onchange = e => showDraft(panel, rid, cid, e.target.value, reload);
  panel.querySelector('[data-copy]').onclick = () => { const x = val(); copy(`Subject: ${x.subject}\n\n${x.body}`); };
  panel.querySelector('[data-gmail]').onclick = () => openGmail(links(), 'full');
  panel.querySelector('[data-sent]').onclick = () => { const x = val();
    api('/press/outreach', { method: 'POST', body: { release_id: rid, contact_id: cid, to_email: x.to, to_name: dr.to_name, outlet: dr.outlet, subject: x.subject, body: x.body, template: dr.template, sent_at: new Date().toISOString() } })
      .then(() => { toast('Logged — follow-up reminder set'); reload(); }).catch(fail); };
}

function setStatus(id, status, done) {
  if (status === 'covered') {
    const url = prompt('Link to the coverage (optional):') || '';
    return api(`/press/outreach/${id}`, { method: 'PATCH', body: { status, coverage_url: url } }).then(() => { toast('Recorded — counts as featuring you'); done(); }).catch(fail);
  }
  api(`/press/outreach/${id}`, { method: 'PATCH', body: { status } }).then(() => { toast('Saved'); done(); }).catch(fail);
}

function releaseSheet(r, d, done) {
  sheet(r ? 'Edit release text' : 'Paste a press release', `<form class="stack">
    <p class="small muted">Paste the whole release or a few lines. Title, date, links, quote, label, producer and show dates are picked out — you can correct them next.</p>
    <textarea name="text" rows="12" required placeholder="Viruette share new single “…”, out …">${esc(r?.body || '')}</textarea>
    <div class="grid2"><div><label>Kind</label><select name="kind"><option value="">Detect</option>${d.kinds.map(k => `<option ${r?.kind === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div><div></div></div>
    <button class="btn-gold">${r ? 'Save' : 'Read it'}</button></form>`, {
    onMount: (b, close) => b.querySelector('form').onsubmit = e => {
      e.preventDefault(); const x = formData(e.target);
      const p = r ? api(`/press/releases/${r.id}`, { method: 'PATCH', body: { text: x.text, ...(x.kind ? { kind: x.kind } : {}) } }).then(() => api(`/press/releases/${r.id}/reextract`, { method: 'POST' })).then(() => r.id)
        : api('/press/releases', { method: 'POST', body: { text: x.text, ...(x.kind ? { kind: x.kind } : {}) } }).then(res => res.id);
      p.then(id => { close(); done(id); }).catch(fail);
    },
  });
}

function contactSheet(c, d, kind, done) {
  const L = kind === 'label';
  c ||= { kind, active: 1 };
  const tiers = L ? d.label_tiers : d.reach;
  const opt = (obj, v, blank = '—') => `<option value="">${blank}</option>${Object.entries(obj).map(([k, lab]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${esc(lab)}</option>`).join('')}`;
  sheet(c.id ? `Edit ${c.outlet || c.name}` : `Add ${L ? 'label' : 'press contact'}`, `<form class="stack">
    <p class="small muted">Only use addresses published by the ${L ? 'label' : 'outlet'} or given to you directly — never one guessed from a naming pattern.</p>
    <div class="grid2"><div><label>${L ? 'Label' : 'Outlet'}</label><input name="outlet" value="${attr(c.outlet || '')}"></div><div><label>Person (optional)</label><input name="name" value="${attr(c.name || '')}"></div></div>
    <div class="grid2"><div><label>Role</label><select name="role">${opt(Object.fromEntries(d.roles.map(r => [r, r.replace(/_/g, ' ')])), c.role)}</select></div><div><label>Email</label><input name="email" type="email" value="${attr(c.email || '')}"></div></div>
    <div class="grid2"><div><label>${L ? 'Size' : 'Reach'}</label><select name="reach">${opt(tiers, c.reach, 'Not set')}</select></div><div><label>${L ? 'Size' : 'Reach'} note</label><input name="reach_note" value="${attr(c.reach_note || '')}"></div></div>
    <label>${L ? 'What they release' : 'What they cover'}</label><input name="beat" value="${attr(c.beat || '')}" placeholder="e.g. post-punk, indie rock, Boston shows">
    ${L ? `<label>Roster examples (comma-separated)</label><input name="roster" value="${attr((c.roster || []).join(', '))}">` : ''}
    <div class="grid2"><div><label>Location</label><input name="location" value="${attr(c.location || '')}"></div><div><label>Website</label><input name="url" value="${attr(c.url || '')}"></div></div>
    <div class="grid2"><div><label>Submissions</label><select name="accepts_submissions">${opt(d.submissions, c.accepts_submissions, 'Unknown')}</select></div><div><label>How</label><select name="submission_method">${opt(d.submission_methods, c.submission_method)}</select></div></div>
    <div class="grid2"><div><label>Submission page</label><input name="submission_url" value="${attr(c.submission_url || '')}"></div><div><label>Email status</label><select name="email_status">${opt(d.email_status, c.email_status, 'Unknown')}</select></div></div>
    <label>Their guidelines</label><input name="submission_notes" value="${attr(c.submission_notes || '')}">
    <div class="grid2"><div><label>Genre fit (0–100, blank = automatic)</label><input name="fit_override" type="number" min="0" max="100" value="${c.fit_override ?? ''}"></div>
      <div><label>Your rating (blank = automatic)</label><select name="stars_override"><option value="">Automatic</option>${[5, 4, 3, 2, 1].map(n => `<option value="${n}" ${c.stars_override === n ? 'selected' : ''}>${'★'.repeat(n)}</option>`).join('')}</select></div></div>
    <label><input type="checkbox" name="active" ${c.active ? 'checked' : ''}> Active (suggested in ${L ? 'submissions' : 'pitches'})</label>
    <label>Notes</label><textarea name="notes" rows="3">${esc(c.notes || '')}</textarea>
    ${c.source_url ? `<p class="small faint">Source: <a href="${attr(c.source_url)}" target="_blank" rel="noopener">${esc(c.source_url)}</a>${c.verified_at ? ` · checked ${esc(c.verified_at)}` : ''}</p>` : ''}
    ${(c.coverage || []).length ? `<p class="small">Featured Viruette: ${c.coverage.map(x => x.url ? `<a href="${attr(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a>` : esc(x.title)).join(', ')}</p>` : ''}
    <div class="row"><button class="btn-gold">Save</button>${c.id ? '<button type="button" class="btn-ghost btn-danger" data-del>Delete</button>' : ''}</div></form>`, {
    onMount: (b, close) => {
      b.querySelector('form').onsubmit = e => {
        e.preventDefault(); const x = formData(e.target); x.kind = kind;
        if (x.fit_override === null) x.fit_override = '';
        (c.id ? api(`/press/contacts/${c.id}`, { method: 'PATCH', body: x }) : api('/press/contacts', { method: 'POST', body: x })).then(() => { close(); toast('Saved'); done(); }).catch(fail);
      };
      b.querySelector('[data-del]')?.addEventListener('click', async () => { if (await confirmSheet('Delete?', 'If this came from the public directory it won’t be added back.')) api(`/press/contacts/${c.id}`, { method: 'DELETE' }).then(() => { close(); done(); }).catch(fail); });
    },
  });
}

function templateSheet(t, done) {
  sheet(`Template: ${t.label}`, `<form class="stack"><p class="small muted">${esc(t.when || '')}</p>
    <p class="small faint">Placeholders: [Name] [Outlet] [Title] [Kind] [ReleaseDate] [Hook] [Quote] [Listen] [Stream] [Link] [Video] [Assets] [EPK] [Label] [Producer] [Shows] [FirstShow] [Tickets] [Coverage] [Credits] [SignOff]. Write [Name|there] for a fallback; start a line with ? to drop it when a detail is missing.</p>
    <label>Subject</label><input name="subject" value="${attr(t.subject)}"><label>Message</label><textarea name="body" class="draft">${esc(t.body)}</textarea>
    <div class="row"><button class="btn-gold">Save</button>${t.customised && !t.custom ? '<button type="button" data-reset>Reset to default</button>' : ''}</div></form>`, {
    onMount: (b, close) => {
      b.querySelector('form').onsubmit = e => { e.preventDefault(); api(`/press/templates/${t.key}`, { method: 'PATCH', body: formData(e.target) }).then(() => { close(); toast('Saved'); done(); }).catch(fail); };
      b.querySelector('[data-reset]')?.addEventListener('click', () => api(`/press/templates/${t.key}`, { method: 'PATCH', body: { reset: true } }).then(() => { close(); done(); }).catch(fail));
    },
  });
}

function styleSheet(s, done) {
  sheet('House style', `<form class="stack"><p class="small muted">How the band usually writes to press and promoters. Used as a guide; [SignOff] in templates uses the sign-off below.</p>
    <label>Notes</label><textarea name="notes" rows="6">${esc(s?.notes || '')}</textarea>
    ${(s?.phrases || []).length ? `<p class="small faint">Phrases you often use: ${s.phrases.map(esc).join(' · ')}</p>` : ''}
    <label>Sign-off</label><textarea name="sign_off" rows="3">${esc(s?.sign_off || '')}</textarea><button class="btn-gold">Save</button></form>`, {
    onMount: (b, close) => b.querySelector('form').onsubmit = e => { e.preventDefault(); api('/press/style', { method: 'PATCH', body: formData(e.target) }).then(() => { close(); toast('Saved'); done(); }).catch(fail); },
  });
}
