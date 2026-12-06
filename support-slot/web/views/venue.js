// Venue intelligence page and relationship building (brief §23). Nothing here sends email or marks anyone
// as familiar with Viruette on its own: drafts open in Gmail, and you log what actually happened.
import { api, esc, attr, chip, toast, fail, sheet, copy, todayStr, ago, stars, PIPE_LABEL } from '../lib.js';

const STRENGTH = { strong: ['Best route', 'green'], medium: ['Good', 'gold'], possible: ['Ask yourself first', 'amber'], 'starting point': ['Starting point', 'blue'], context: ['Context', ''] };
const ROLE = r => (r || '').replace(/_/g, ' ');
const TEMPLATE_KINDS = { venue_intro: ['intro', 'record', 'future'], venue_epk: ['epk'], venue_follow_up: ['follow_up'] };

export async function render(el, { arg }) {
  const d = await api(`/venues/${encodeURIComponent(arg)}`);
  const v = d.venue; const b = v.booking || {};
  const reload = () => render(el, { arg });
  el.innerHTML = `<div class="page-head"><div class="eyebrow"><a href="#/venues">Venues</a> · ${esc(v.category === 'moonshot' ? 'Moonshot room' : v.category)}</div><h1>${esc(v.name)}</h1>
      <p>${esc([v.area, v.capacity ? `capacity ${v.capacity}` : null].filter(Boolean).join(' · '))}${v.played_before ? ' · Viruette has played here' : ''}</p></div>
    <div class="note ${d.relationship.level === 'known' ? '' : 'warn'}" style="margin-bottom:1rem"><strong>Relationship:</strong> ${esc(d.relationship.text)}</div>
    ${d.follow_ups_due.length ? `<div class="note warn" style="margin-bottom:1rem">${d.follow_ups_due.map(l => `<div>Follow-up due with <strong>${esc(l.person || l.org)}</strong> — last contact ${esc(l.date)}.</div>`).join('')}</div>` : ''}
    <div class="row" style="gap:.4rem;flex-wrap:wrap;margin-bottom:1rem">
      <button class="btn-gold" data-draft="venue_intro">Draft an introduction</button>
      <button data-draft="venue_epk">Share the EPK</button>
      <button data-draft="venue_follow_up">Draft a follow-up</button>
      <button data-log>Log contact</button>
    </div>
    <div class="grid2" style="align-items:start">
      <div class="stack">
        <section class="panel"><h3>Booking organisation</h3>
          <p><strong>${esc(b.organisation || 'Not recorded')}</strong>${b.status ? ` <span class="faint small">${esc(b.status)}</span>` : ''}</p>
          ${b.email || b.phone || b.url ? `<p class="small">${[b.email && `<a href="mailto:${attr(b.email)}">${esc(b.email)}</a>`, b.phone && esc(b.phone), b.url && `<a href="${attr(b.url)}" target="_blank" rel="noopener">booking page</a>`].filter(Boolean).join(' · ')}</p>` : ''}
          ${b.policy ? `<p class="small">${esc(b.policy)}</p>` : ''}
          ${b.source_url ? `<p class="small faint"><a href="${attr(b.source_url)}" target="_blank" rel="noopener">Source</a></p>` : ''}
          ${v.notes ? `<p class="small muted">${esc(v.notes)}</p>` : ''}
        </section>
        <section class="panel"><h3>Talent buyers &amp; contacts</h3>
          ${d.contacts.length ? d.contacts.map(c => `<div class="src">
            <div class="row" style="justify-content:space-between;align-items:flex-start;gap:.5rem"><div><strong>${esc(c.name)}</strong>${c.title ? ` <span class="muted small">${esc(c.title)}</span>` : ''}<div class="small faint">${esc(ROLE(c.role))}${c.org ? ` · ${esc(c.org)}` : ''} · ${esc(c.status || '')}${c.verified_at ? ` ${esc(String(c.verified_at).slice(0, 10))}` : ''}${c.source_url ? ` · <a href="${attr(c.source_url)}" target="_blank" rel="noopener">source</a>` : ''}</div>
              ${c.email || c.phone ? `<div class="small">${[c.email && `<a href="mailto:${attr(c.email)}">${esc(c.email)}</a>`, c.phone && esc(c.phone)].filter(Boolean).join(' · ')}</div>` : ''}</div>
              <label class="small nowrap" style="margin:0" title="Only tick this if they genuinely know the band"><input type="checkbox" data-fam="${c.id}" ${c.familiar ? 'checked' : ''}> Knows Viruette</label></div></div>`).join('')
            : `<p class="small muted">No named talent buyer is verified for ${esc(v.name)}. Use the organisation's public route above — never a guessed address.</p>`}
          <p class="small faint" style="margin-top:.5rem">Add or correct people on <a href="#/people">Promoters &amp; Contacts</a>.</p>
        </section>
        <section class="panel"><h3>Ways in</h3>
          ${d.approaches.length ? d.approaches.map(a => `<div class="action" style="grid-template-columns:auto 1fr"><span>${chip(...(STRENGTH[a.strength] || [a.strength, '']))}</span><div class="small">${esc(a.text)}${a.event_id ? ` <a href="#/event/${a.event_id}">Open show →</a>` : ''}</div></div>`).join('') : '<p class="small muted">Nothing recorded yet.</p>'}
          <p class="small faint">One contact route at a time. Introductions only where a relationship is genuine.</p>
        </section>
      </div>
      <div class="stack">
        <section class="panel"><h3>Suitable upcoming shows</h3>
          ${d.upcoming.length ? d.upcoming.map(e => `<a class="mini" href="#/event/${e.id}"><span class="d">${esc(e.date.slice(5))}</span><span class="n">${esc(e.title)}<span class="s">${e.actionable ? 'Actionable' : esc(e.status || '')}${e.pipeline && e.pipeline !== 'discovered' ? ` · ${esc(PIPE_LABEL[e.pipeline] || e.pipeline)}` : ''}</span></span><span class="r">${e.music_stars != null ? stars(e.music_stars) : ''}</span></a>`).join('') : '<p class="small muted">No upcoming shows found here yet.</p>'}
        </section>
        <section class="panel"><h3>Contact history</h3>
          ${d.history.length ? d.history.map(h => `<div class="src"><div class="row" style="justify-content:space-between;gap:.5rem"><div><span class="small gold">${esc(h.date || '')}</span> <strong class="small">${esc(h.who || '')}</strong><div class="small">${h.event_id ? `<a href="#/event/${h.event_id}">${esc(h.what)}</a>` : esc(h.what)}</div>${h.detail ? `<div class="small muted" style="white-space:pre-line">${esc(h.detail)}</div>` : ''}${h.follow_up_at ? `<div class="small faint">Follow up ${esc(h.follow_up_at)}</div>` : ''}</div>
            ${h.type === 'log' ? `<div class="row" style="gap:.2rem">${h.follow_up_at ? `<button class="btn-sm btn-ghost" data-nofu="${h.id}" title="No follow-up needed">✓</button>` : ''}<button class="btn-sm btn-ghost btn-danger" data-del="${h.id}" title="Delete this entry">✕</button></div>` : ''}</div></div>`).join('') : '<p class="small muted">No contact recorded yet.</p>'}
        </section>
      </div>
    </div>`;
  el.querySelectorAll('[data-draft]').forEach(btn => btn.onclick = () => draftSheet(v, d, btn.dataset.draft, reload));
  el.querySelector('[data-log]').onclick = () => logSheet(v, d, {}, reload);
  el.querySelectorAll('[data-fam]').forEach(c => c.onchange = () => api(`/contacts/${c.dataset.fam}/familiar`, { method: 'PATCH', body: { familiar: c.checked } })
    .then(() => { toast(c.checked ? 'Recorded: they know Viruette — drafts will use the familiar templates' : 'Recorded: not familiar'); reload(); }).catch(fail));
  el.querySelectorAll('[data-del]').forEach(x => x.onclick = () => confirm('Delete this log entry?') && api(`/contact-log/${x.dataset.del}`, { method: 'DELETE' }).then(reload).catch(fail));
  el.querySelectorAll('[data-nofu]').forEach(x => x.onclick = () => api(`/contact-log/${x.dataset.nofu}`, { method: 'PATCH', body: { follow_up_at: null } }).then(reload).catch(fail));
}

const contactOptions = (d, sel) => `<option value="">${esc(d.venue.booking?.organisation || d.venue.name)} — public booking route</option>${d.contacts.map(c => `<option value="${c.id}" ${String(sel) === String(c.id) ? 'selected' : ''}>${esc(c.name)}${c.email ? '' : ' (no email)'}</option>`).join('')}`;

function draftSheet(v, d, template, reload) {
  sheet(`Message for ${v.name}`, `<div class="grid2"><div><label>To</label><select data-c>${contactOptions(d)}</select></div><div><label>Template</label><select data-t></select></div></div>
    <div data-out><div class="loading"><span class="spinner"></span></div></div>`, {
    onMount: (b, close) => {
      const load = async () => {
        const q = new URLSearchParams({ template: b.querySelector('[data-t]').value || template }); if (b.querySelector('[data-c]').value) q.set('contact_id', b.querySelector('[data-c]').value);
        const dr = await api(`/venues/${v.slug}/draft?${q}`);
        const t = b.querySelector('[data-t]');
        if (!t.options.length) { t.innerHTML = dr.options.map(o => `<option value="${o.key}" ${o.key === dr.template ? 'selected' : ''}>${esc(o.label)}</option>`).join(''); }
        b.querySelector('[data-out]').innerHTML = `<label>Email</label><input data-to value="${attr(dr.to)}" placeholder="No public email recorded">
          <label>Subject</label><input data-sub value="${attr(dr.subject)}"><label>Message</label><textarea data-body rows="11">${esc(dr.body)}</textarea>
          ${dr.notes.length ? `<ul class="reasons">${dr.notes.map(n => `<li class="loc-unknown">${esc(n)}</li>`).join('')}</ul>` : ''}
          <div class="row" style="gap:.35rem;flex-wrap:wrap;margin-top:.6rem"><button class="btn-sm" data-ce>Copy email address</button><button class="btn-sm" data-cm>Copy message</button>
          <button class="btn-sm btn-gold" data-gm>Open in Gmail</button><button class="btn-sm" data-sent>I sent it — log it</button></div>
          <p class="small faint">Opening Gmail doesn't record anything. Log it once you've actually sent it.</p>`;
        const cur = () => ({ to: b.querySelector('[data-to]').value.trim(), subject: b.querySelector('[data-sub]').value, body: b.querySelector('[data-body]').value });
        b.querySelector('[data-ce]').onclick = () => cur().to ? copy(cur().to) : toast('No email address', 'err');
        b.querySelector('[data-cm]').onclick = () => copy(`Subject: ${cur().subject}\n\n${cur().body}`);
        b.querySelector('[data-gm]').onclick = () => {
          const m = cur(); const params = new URLSearchParams({ view: 'cm', fs: '1', to: m.to, su: m.subject, body: m.body });
          let url = `https://mail.google.com/mail/?${params}`;
          if (url.length > 1800) { copy(m.body); url = `https://mail.google.com/mail/?${new URLSearchParams({ view: 'cm', fs: '1', to: m.to, su: m.subject })}`; toast('Long message — copied it; paste into Gmail'); }
          window.open(url, '_blank', 'noopener');
        };
        b.querySelector('[data-sent]').onclick = () => {
          const kinds = [...(TEMPLATE_KINDS[t.value] || ['note'])]; if (t.value === 'venue_intro' && !/\[EPK\]/.test(cur().body)) kinds.push('epk');
          close(); logSheet(v, d, { contact_id: b.querySelector('[data-c]').value, kinds, summary: `${cur().subject}` }, reload);
        };
      };
      b.querySelector('[data-c]').onchange = () => load().catch(fail);
      b.querySelector('[data-t]').onchange = () => load().catch(fail);
      load().catch(fail);
    },
  });
}

function logSheet(v, d, pre, reload) {
  const kinds = d.log_kinds;
  sheet(`Log contact — ${v.name}`, `<form class="stack" data-f>
    <label>With</label><select name="contact_id"><option value="">Someone else (type below)</option>${d.contacts.map(c => `<option value="${c.id}" ${String(pre.contact_id) === String(c.id) ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
    <div class="grid2" data-other><div><label>Person</label><input name="person"></div><div><label>Organisation</label><input name="org" value="${attr(pre.contact_id ? '' : (v.booking?.organisation || ''))}"></div></div>
    <label>Date</label><input type="date" name="date" value="${todayStr()}">
    <label>What happened</label><div class="stack" style="gap:.15rem">${Object.entries(kinds).map(([k, l]) => `<label class="small" style="margin:0"><input type="checkbox" name="k_${k}" ${(pre.kinds || []).includes(k) ? 'checked' : ''}> ${esc(l)}</label>`).join('')}</div>
    <label>Notes</label><textarea name="summary" rows="3" placeholder="What was said, feedback, who introduced you…">${esc(pre.summary || '')}</textarea>
    <label>Follow up on</label><input type="date" name="follow_up_at"><p class="small faint" style="margin:0">Leave blank to use the default (six weeks after an outgoing message), or tick below for none.</p>
    <label class="small"><input type="checkbox" name="no_follow"> No follow-up needed</label>
    <label class="small" data-famrow><input type="checkbox" name="familiar"> They now know Viruette (tick only if that's genuinely true)</label>
    <button class="btn-gold">Save</button></form>`, {
    onMount: (b, close) => {
      const f = b.querySelector('[data-f]');
      const sync = () => { const c = !!f.contact_id.value; b.querySelector('[data-other]').hidden = c; b.querySelector('[data-famrow]').hidden = !c; };
      f.contact_id.onchange = sync; sync();
      f.onsubmit = async e => {
        e.preventDefault();
        const body = { contact_id: f.contact_id.value ? +f.contact_id.value : null, person: f.person.value.trim() || null, org: f.org.value.trim() || null, date: f.date.value,
          kinds: Object.keys(kinds).filter(k => f[`k_${k}`].checked), summary: f.summary.value.trim() || null, familiar: f.familiar.checked };
        if (f.no_follow.checked) body.follow_up_at = null; else if (f.follow_up_at.value) body.follow_up_at = f.follow_up_at.value;
        try { await api(`/venues/${v.slug}/log`, { method: 'POST', body }); toast('Logged'); close(); reload(); } catch (err) { fail(err); }
      };
    },
  });
}
