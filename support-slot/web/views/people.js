// Promoters & Contacts: relationships, contact directory with provenance, editable routing rules.
import { api, esc, attr, chip, toast, fail, sheet, formData, shortDate } from '../lib.js';

const REL = { established: ['Established', 'green'], some: ['Some contact', 'gold'], none: ['No relationship', ''], unknown: ['Unknown', 'amber'] };
const STATUS = { verified: ['Verified', 'green'], user_supplied: ['From you', 'gold'], unconfirmed: ['Unconfirmed', 'amber'], historic: ['Historic', 'red'] };
const ROLES = ['talent_buyer', 'promoter', 'booking_coordinator', 'org_route', 'venue_manager', 'management', 'agent', 'private_events', 'venue_rental', 'marketing', 'executive', 'box_office', 'label', 'artist_contact'];

export async function render(el) {
  const [promoters, contacts, routing, meta] = await Promise.all([api('/promoters'), api('/contacts'), api('/routing'), api('/meta')]);
  const active = contacts.filter(c => c.active && c.status !== 'historic');
  const inactive = contacts.filter(c => !c.active || c.status === 'historic');
  el.innerHTML = `<div class="page-head"><div class="eyebrow">Relationships</div><h1>Promoters &amp; Contacts</h1>
    <p>Who books what. Contacts carry their source and the date they were checked; nothing is guessed from naming patterns. Your own instructions override anything published online.</p></div>

    <div class="section-head"><h2>Routing rules</h2><button data-add-rule>＋ Rule</button></div>
    <div class="panel" style="padding:0"><div class="table-wrap"><table><thead><tr><th>Promoter</th><th>Venue</th><th>Send to</th><th>Priority</th><th>Note</th><th></th></tr></thead><tbody>
      ${routing.map(r => `<tr><td>${esc(meta.promoters.find(p => p.slug === r.promoter_slug)?.name || r.promoter_slug)}</td><td>${esc(meta.venues.find(v => v.slug === r.venue_slug)?.name || 'Any venue')}</td><td>${esc(r.contact_name || '?')}<div class="small muted">${esc(r.contact_email || '')}</div></td><td class="num">${r.priority}</td><td class="small muted">${esc(r.note || '')}</td>
        <td><label class="small" style="margin:0"><input type="checkbox" data-rule-active="${r.id}" ${r.active ? 'checked' : ''}> on</label> <button class="btn-sm btn-ghost btn-danger" data-rule-del="${r.id}">Delete</button></td></tr>`).join('')}
    </tbody></table></div></div>
    <p class="note">The rule with the venue match and the lowest priority number wins. Shows are matched to a promoter first — a Crystal Ballroom show is only routed to G2G if G2G is identified as its promoter.</p>

    <div class="section-head"><h2>Promoters</h2><button data-add-promoter>＋ Promoter</button></div>
    <div class="cards">${promoters.map(p => `<div class="panel"><div class="row" style="justify-content:space-between"><h3>${esc(p.name)}</h3>
      <select data-rel="${attr(p.slug)}" style="width:auto">${Object.entries(REL).map(([k, v]) => `<option value="${k}" ${p.relationship === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></div>
      <div class="small muted">${p.upcoming} upcoming shows${p.website ? ` · <a href="${attr(p.website)}" target="_blank" rel="noopener">website</a>` : ''}
      ${p.instagram ? ` · <a class="btn btn-ig btn-sm" href="https://www.instagram.com/${attr(p.instagram)}/" target="_blank" rel="noopener">@${esc(p.instagram)}</a>` : ` · <a href="#" data-ig="${attr(p.slug)}">add Instagram</a>`}</div>
      ${p.notes ? `<p class="small">${esc(p.notes)}</p>` : ''}</div>`).join('')}</div>

    <div class="section-head"><h2>Contacts</h2><button data-add-contact>＋ Contact</button></div>
    ${contactTable(active)}
    ${inactive.length ? `<details style="margin-top:1rem"><summary class="muted" style="cursor:pointer">Historic &amp; inactive (${inactive.length}) — never suggested</summary>${contactTable(inactive)}</details>` : ''}`;

  el.querySelectorAll('[data-rel]').forEach(s => s.onchange = () => api(`/promoters/${s.dataset.rel}`, { method: 'PATCH', body: { relationship: s.value } }).then(() => toast('Saved — scores updated')).catch(fail));
  el.querySelectorAll('[data-ig]').forEach(a => a.onclick = e => { e.preventDefault(); const h = prompt('Instagram handle (only one you have confirmed is theirs):'); if (h) api(`/promoters/${a.dataset.ig}`, { method: 'PATCH', body: { instagram: h.replace(/^@/, '').trim() } }).then(() => render(el)).catch(fail); });
  el.querySelectorAll('[data-rule-active]').forEach(c => c.onchange = () => api(`/routing/${c.dataset.ruleActive}`, { method: 'PATCH', body: { active: c.checked } }).then(() => toast('Saved')).catch(fail));
  el.querySelectorAll('[data-rule-del]').forEach(b => b.onclick = () => api(`/routing/${b.dataset.ruleDel}`, { method: 'DELETE' }).then(() => render(el)).catch(fail));
  el.querySelectorAll('[data-edit-contact]').forEach(b => b.onclick = () => contactSheet(contacts.find(c => c.id === +b.dataset.editContact), meta, () => render(el)));
  el.querySelector('[data-add-contact]').onclick = () => contactSheet(null, meta, () => render(el));
  el.querySelector('[data-add-promoter]').onclick = () => sheet('Add promoter', `<form class="stack"><label>Name</label><input name="name" required><label>Website</label><input name="website" type="url"><label>Instagram handle</label><input name="instagram"><label>Relationship</label><select name="relationship">${Object.entries(REL).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</select><button class="btn-gold">Add</button></form>`, {
    onMount: (b, close) => b.querySelector('form').onsubmit = e => { e.preventDefault(); api('/promoters', { method: 'POST', body: formData(e.target) }).then(() => { close(); render(el); }).catch(fail); },
  });
  el.querySelector('[data-add-rule]').onclick = () => sheet('Add routing rule', `<form class="stack">
    <label>Promoter</label><select name="promoter_slug">${meta.promoters.map(p => `<option value="${p.slug}">${esc(p.name)}</option>`).join('')}</select>
    <label>Venue (optional)</label><select name="venue_slug"><option value="">Any venue</option>${meta.venues.map(v => `<option value="${v.slug}">${esc(v.name)}</option>`).join('')}</select>
    <label>Contact</label><select name="contact_id">${active.map(c => `<option value="${c.id}">${esc(c.name)} — ${esc(c.org || '')}</option>`).join('')}</select>
    <label>Priority (lower wins)</label><input name="priority" type="number" value="5"><label>Note</label><input name="note"><button class="btn-gold">Add rule</button></form>`, {
    onMount: (b, close) => b.querySelector('form').onsubmit = e => { e.preventDefault(); api('/routing', { method: 'POST', body: formData(e.target) }).then(() => { close(); render(el); }).catch(fail); },
  });
}

function contactTable(list) {
  return `<div class="panel" style="padding:0"><div class="table-wrap"><table><thead><tr><th>Name</th><th>Role</th><th>Reach</th><th>Status</th><th>Source</th><th></th></tr></thead><tbody>
    ${list.map(c => { const st = STATUS[c.status] || [c.status, '']; return `<tr>
      <td><strong>${esc(c.name)}</strong>${c.title ? `<div class="small muted">${esc(c.title)}</div>` : ''}<div class="small faint">${esc(c.org || c.artist_name || '')}</div></td>
      <td class="small">${esc((c.role || '').replace(/_/g, ' '))}${c.territory ? `<div class="faint">${esc(c.territory)}</div>` : ''}</td>
      <td class="small">${c.email ? `<a href="mailto:${attr(c.email)}">${esc(c.email)}</a>` : ''}${c.phone ? `<div>${esc(c.phone)}</div>` : ''}${c.url ? `<div><a href="${attr(c.url)}" target="_blank" rel="noopener">form / page</a></div>` : ''}</td>
      <td>${chip(st[0], st[1])}${!c.active ? ' ' + chip('inactive', 'red') : ''}</td>
      <td class="small faint">${c.source_url ? `<a href="${attr(c.source_url)}" target="_blank" rel="noopener">${esc(c.source_url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0])}</a>` : c.status === 'user_supplied' ? 'you' : '—'}${c.verified_at ? `<div>${esc(shortDate(c.verified_at))}</div>` : ''}</td>
      <td><button class="btn-sm btn-ghost" data-edit-contact="${c.id}">Edit</button></td></tr>`; }).join('') || '<tr><td colspan="6" class="muted">None.</td></tr>'}
  </tbody></table></div></div>`;
}

function contactSheet(c, meta, done) {
  c ||= { active: 1, status: 'user_supplied', venue_slugs: [] };
  sheet(c.id ? `Edit ${c.name}` : 'Add contact', `<form class="stack">
    <p class="small muted">Use only professional contact details that are publicly listed or that you were given directly. Never guess an address from a naming pattern.</p>
    <div class="grid2"><div><label>Name</label><input name="name" value="${attr(c.name || '')}" required></div><div><label>Title</label><input name="title" value="${attr(c.title || '')}"></div></div>
    <div class="grid2"><div><label>Role</label><select name="role">${ROLES.map(r => `<option value="${r}" ${c.role === r ? 'selected' : ''}>${r.replace(/_/g, ' ')}</option>`).join('')}</select></div><div><label>Organisation</label><input name="org" value="${attr(c.org || '')}"></div></div>
    <div class="grid2"><div><label>Promoter</label><select name="promoter_slug"><option value="">—</option>${meta.promoters.map(p => `<option value="${p.slug}" ${c.promoter_slug === p.slug ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div>
    <div><label>Venues (hold ⌘/Ctrl for several)</label><select name="venue_slugs" multiple size="4">${meta.venues.map(v => `<option value="${v.slug}" ${(c.venue_slugs || []).includes(v.slug) ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></div></div>
    <div class="grid2"><div><label>Email</label><input name="email" type="email" value="${attr(c.email || '')}"></div><div><label>Phone</label><input name="phone" value="${attr(c.phone || '')}"></div></div>
    <div class="grid2"><div><label>Web form / page</label><input name="url" value="${attr(c.url || '')}"></div><div><label>Territory</label><input name="territory" value="${attr(c.territory || '')}"></div></div>
    <div class="grid2"><div><label>Status</label><select name="status">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${c.status === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></div><div><label>Source URL</label><input name="source_url" value="${attr(c.source_url || '')}" placeholder="Where this was published"></div></div>
    <label><input type="checkbox" name="active" ${c.active ? 'checked' : ''}> Active (suggested for outreach)</label>
    <label>Notes</label><textarea name="notes">${esc(c.notes || '')}</textarea>
    <button class="btn-gold">Save</button></form>`, {
    onMount: (b, close) => b.querySelector('form').onsubmit = e => {
      e.preventDefault();
      const f = formData(e.target);
      f.venue_slugs = [...e.target.venue_slugs.selectedOptions].map(o => o.value);
      for (const k of ['promoter_slug', 'email', 'phone', 'url', 'territory', 'source_url', 'title', 'org']) if (f[k] === '') f[k] = null;
      f.verified_at = new Date().toISOString().slice(0, 10);
      (c.id ? api(`/contacts/${c.id}`, { method: 'PATCH', body: f }) : api('/contacts', { method: 'POST', body: f })).then(() => { close(); toast('Saved'); done(); }).catch(fail);
    },
  });
}
