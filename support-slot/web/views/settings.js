// Settings & Source Health: weights, thresholds, keys, schedule, sources.
import { api, esc, attr, chip, toast, fail, ago, shortDate, copy } from '../lib.js';
import { refreshCounts } from '../app.js';

const STATE = { ok: ['ok', 'green'], empty: ['no listings', ''], layout: ['layout changed?', 'amber'], blocked: ['blocked', 'red'], failed: ['failed', 'red'], running: ['running', 'amber'], never: ['never run', ''] };
const EXPORT_LABEL = { events: 'Shows', artists: 'Artists', contacts: 'Contacts', outreach: 'Outreach', band_dates: 'Band dates', contact_log: 'Venue contact log', press_contacts: 'Press contacts', press_outreach: 'Press pitches' };
const MAIN_W = { music: 'Musical fit', slot: 'Slot openness', promoter: 'Promoter relationship', venue: 'Venue', uk: 'UK / Irish connection', timing: 'Timing' };
const MOON_W = { openness: 'Bill openness', scale: 'Artist scale', party: 'Touring party size', notice: 'Notice', local_history: 'Uses local openers', credentials: 'Viruette credentials', connections: 'Connections' };

export async function render(el) {
  const [s, src, tpls, meta] = await Promise.all([api('/settings'), api('/sources'), api('/templates'), api('/meta').catch(() => ({}))]);
  const v = meta.version || {};
  const st = s.status;
  const slider = (group, k, label, v, max = 60) => `<div class="bar" style="grid-template-columns:10rem 1fr 2.4rem"><span>${esc(label)}</span><input type="range" min="0" max="${max}" step="1" value="${v}" data-w="${group}.${k}"><span class="num" data-wv="${group}.${k}">${v}</span></div>`;
  const keyRow = (k, label, help, link) => { const x = s[k]; return `<div class="src"><div class="row" style="justify-content:space-between"><strong>${esc(label)}</strong>${x.from_env ? chip('set in environment', 'green') : x.set ? chip(`saved ${x.hint}`, 'green') : chip('not set', 'amber')}</div>
    <div class="small muted">${help} ${link ? `<a href="${attr(link)}" target="_blank" rel="noopener">Get one →</a>` : ''}</div>
    ${x.from_env ? '' : `<div class="row" style="margin-top:.4rem"><input type="password" class="grow" data-key="${k}" placeholder="Paste key" autocomplete="off"><button data-save-key="${k}">Save</button>${x.set ? `<button class="btn-ghost btn-danger" data-clear-key="${k}">Remove</button>` : ''}</div>`}</div>`; };
  el.innerHTML = `<div class="page-head"><div class="eyebrow">Control room</div><h1>Settings &amp; Source Health</h1><p>Tune the scoring, connect optional data sources and see what every source returned on its last run.</p>
    <p class="small faint" data-version>Version ${v.commit ? `<strong>${esc(v.commit)}</strong> · ${esc(String(v.date || '').slice(0, 10))} · ${esc(v.subject || '')}` : 'unknown'}</p></div>
  <div class="grid2"><div class="stack">
    <section class="panel"><h3>Refresh</h3>
      <p class="small">${src.refreshing ? '<span class="spinner"></span> Refresh running…' : `Last refresh ${src.last_refresh ? esc(ago(src.last_refresh.at)) : 'never'}`}</p>
      <div class="row"><button class="btn-gold" data-refresh ${src.refreshing ? 'disabled' : ''}>Refresh now</button><button data-refresh-quick ${src.refreshing ? 'disabled' : ''}>Quick (no research)</button></div>
      <label>Automatic refresh hours (Boston time, comma-separated)</label><div class="row"><input data-hours value="${attr((s.refresh_hours || []).join(', '))}" class="grow"><button data-save-hours>Save</button></div>
      <label>Artists researched per refresh</label><div class="row"><input type="number" data-budget value="${s.research_budget ?? 40}" style="width:6rem"><button data-save-budget>Save</button></div>
      ${src.last_refresh ? `<details style="margin-top:.6rem"><summary class="small muted" style="cursor:pointer">Last refresh log</summary><ul class="reasons">${src.last_refresh.log.map(l => `<li>${esc(l)}</li>`).join('')}</ul></details>` : ''}
    </section>
    <section class="panel"><h3>Main Opportunities weights</h3>${Object.entries(MAIN_W).map(([k, l]) => slider('weights_main', k, l, s.weights_main?.[k] ?? 0)).join('')}
      <h4 class="eyebrow" style="margin:1rem 0 .4rem">Nationality advantage (never overrides musical fit)</h4>
      ${slider('nationality_bonus', 'GB', 'UK acts', s.nationality_bonus?.GB ?? 100, 100)}${slider('nationality_bonus', 'IE', 'Irish acts', s.nationality_bonus?.IE ?? 60, 100)}
      <div class="row" style="margin-top:.6rem"><button data-save-w="weights_main,nationality_bonus" class="btn-gold">Save &amp; re-score</button></div></section>
    <section class="panel"><h3>Moonshot booking-potential weights</h3>${Object.entries(MOON_W).map(([k, l]) => slider('weights_moonshot_booking', k, l, s.weights_moonshot_booking?.[k] ?? 0)).join('')}
      <div class="row" style="margin-top:.6rem"><button data-save-w="weights_moonshot_booking" class="btn-gold">Save &amp; re-score</button></div></section>
    <section class="panel"><h3>Stars &amp; horizons</h3>
      <label>Star thresholds (5★, 4★, 3★, 2★)</label><input data-thr value="${attr((s.star_thresholds || []).join(', '))}">
      <div class="grid2"><div><label>Main horizon (months)</label><input type="number" data-mh value="${s.main_horizon_months ?? 6}"></div><div><label>Moonshot horizon (months)</label><input type="number" data-msh value="${s.moonshot_horizon_months ?? 12}"></div></div>
      <label>Hide from review queue when musical fit is below</label><input type="number" data-rmin value="${s.review_min_music ?? 45}">
      <button data-save-thr style="margin-top:.6rem">Save</button></section>
  </div><div class="stack">
    <section class="panel" data-alerts-panel><h3>Alerts &amp; digest</h3>
      <label><input type="checkbox" data-al-on ${s.alerts.enabled ? 'checked' : ''}> Alerts on</label>
      <div class="grid2"><div><label>Alert for Main shows rated at least</label><select data-al-stars>${[3, 4, 5].map(n => `<option value="${n}" ${s.alerts.min_stars === n ? 'selected' : ''}>${n}★</option>`).join('')}</select></div>
        <div><label>Moonshots: musical fit at least</label><input type="number" min="0" max="100" data-al-moon value="${s.alerts.moonshot_min_music}"></div></div>
      <label>Count shows as newly announced for (days)</label><input type="number" min="1" max="60" data-al-days value="${s.alerts.new_days}" style="width:6rem">
      <label style="margin-top:.6rem">Alert me about</label>
      <div class="stack" style="gap:.15rem">${Object.entries(s.alert_kinds).map(([k, l]) => `<label class="small" style="margin:0"><input type="checkbox" data-al-kind="${k}" ${s.alerts.kinds[k] ? 'checked' : ''}> ${esc(l)}</label>`).join('')}</div>
      <h4 class="eyebrow" style="margin:1rem 0 .3rem">Priority scans</h4>
      <p class="small muted">Check a few high-value sources more often than the three daily refreshes. Requests stay polite (robots.txt and crawl delays are respected) and never run more often than every 30 minutes.</p>
      <div class="stack" style="gap:.15rem;max-height:10rem;overflow:auto">${s.adapters.map(a => `<label class="small" style="margin:0"><input type="checkbox" data-pr-src="${a.id}" ${s.priority_scan.sources.includes(a.id) ? 'checked' : ''}> ${esc(a.name)}</label>`).join('')}</div>
      <div class="grid2"><div><label>Every (minutes)</label><input type="number" min="30" step="15" data-pr-every value="${s.priority_scan.every_min}"></div>
        <div><label>Between (Boston hours)</label><div class="row"><input type="number" min="0" max="23" data-pr-from value="${s.priority_scan.from_hour}" style="width:4.5rem">–<input type="number" min="1" max="24" data-pr-to value="${s.priority_scan.to_hour}" style="width:4.5rem"></div></div></div>
      <div class="small faint">${s.last_priority_scan ? `Last priority scan ${esc(ago(s.last_priority_scan.at))}.` : 'No priority scan yet.'}</div>
      <p class="small muted" style="margin-top:.6rem">Alerts appear under the bell. Email: the digest page can open a Gmail draft to yourself — nothing is sent automatically. Phone notifications: see the note on the Alerts page.</p>
      <button data-save-alerts style="margin-top:.4rem">Save</button>
    </section>
    <section class="panel"><h3>Calendar</h3>
      <label>Warn when two Boston-area gigs are fewer than this many days apart</label><div class="row"><input type="number" min="0" data-spacing value="${s.spacing_days ?? 10}" style="width:6rem"><button data-save-spacing>Save</button></div>
      <div class="small faint">0 turns the warning off. Shows are never excluded for this — only flagged.</div>
      <label style="margin-top:.8rem">Subscribe from your phone's calendar</label>
      ${s.ics_token ? `<div class="row"><input readonly class="grow" data-ics value="${attr(location.origin + '/cal/' + s.ics_token + '.ics')}"><button data-copy-ics>Copy</button></div>
        <div class="small faint">Anyone with this link can read your calendar (band dates and shows you're pursuing), so keep it private. It only works where the app is reachable — over Tailscale if you host it that way.</div>
        <div class="row" style="margin-top:.4rem"><button class="btn-sm" data-ics-new>New link</button><button class="btn-sm btn-ghost btn-danger" data-ics-off>Turn off</button></div>`
      : `<button data-ics-new>Create a subscription link</button> <span class="small faint">or download a one-off file from the Calendar page.</span>`}
    </section>
    <section class="panel"><h3>Outreach</h3>
      <div class="grid2"><div><label>Follow up after (days)</label><input type="number" min="1" data-fud value="${s.follow_up_days ?? 7}"></div>
        <div><label>Follow-ups before suggesting "no response"</label><input type="number" min="0" data-mfu value="${s.max_follow_ups ?? 1}"></div></div>
      <label>Gmail account to open (optional)</label><input data-authuser value="${attr(s.gmail_authuser ?? '')}" placeholder="e.g. 1, or the band's Gmail address">
      <div class="small faint">If you're signed in to several Google accounts, this picks which one Gmail opens in. Stored only on your server.</div>
      <button data-save-outreach style="margin-top:.6rem">Save</button>
      <h4 class="eyebrow" style="margin:1.2rem 0 .4rem">Message templates</h4>
      <p class="small muted">Placeholders: [Name] [Artist] [Artists] [Venue] [Date] [ShortDate] [Month] [Link]. <code>{{fan:A|B}}</code> uses A only when you've ticked "We're genuinely fans", and B otherwise.</p>
      ${tpls.map(t => `<details class="src" data-tpl-edit="${t.key}"><summary style="cursor:pointer"><strong>${esc(t.label)}</strong>${t.customised ? ' ' + chip('edited', 'gold') : ''}<div class="small muted">${esc(t.when)}</div></summary>
        <label>Subject</label><input data-tsub value="${attr(t.subject)}">
        <label>Message</label><textarea data-tbody rows="9">${esc(t.body)}</textarea>
        <div class="row" style="margin-top:.4rem"><button class="btn-sm btn-gold" data-tsave>Save</button>${t.customised ? '<button class="btn-sm btn-ghost" data-treset>Restore original</button>' : ''}</div></details>`).join('')}
    </section>
    <section class="panel"><h3>Data connections</h3>
      ${keyRow('ticketmaster_api_key', 'Ticketmaster Discovery API', 'Free key. Adds Brighton Music Hall, Paradise and other Ticketmaster/Crossroads/MassConcerts listings, plus touring itineraries for the Radar.', 'https://developer.ticketmaster.com/')}
      ${keyRow('lastfm_api_key', 'Last.fm API', 'Free key. Adds genre tags and "similar artists" — greatly improves musical-fit scoring.', 'https://www.last.fm/api/account/create')}
      ${keyRow('ig_access_token', 'Instagram Graph API token', 'Needs an Instagram professional account linked to a Facebook Page. Reads public posts of venue, promoter and artist business accounts (Business Discovery). Personal accounts cannot be read.', 'https://developers.facebook.com/docs/instagram-platform/')}
      <div class="row" style="margin-top:.4rem"><label style="margin:0">Instagram user ID</label><input data-iguid class="grow" value="${attr(s.ig_user_id || '')}"><button data-save-iguid>Save</button></div>
      <div class="src"><div class="row" style="justify-content:space-between"><strong>App password</strong>${st.password ? chip('on', 'green') : chip('off', 'red')}</div><div class="small muted">Set APP_PASSWORD on the server. Without it anyone who can reach the address can use the app.</div></div>
    </section>
    <section class="panel"><h3>Automated sources</h3>
      <p class="small muted">${src.automated.filter(a => a.enabled && a.state === 'ok').length} healthy · ${src.automated.filter(a => a.enabled && a.attention).length} need attention. A failed or blocked scan never removes shows found earlier — only a complete, successful scan can mark a listing as gone.</p>
      ${src.automated.map(a => { const [lab, cls] = STATE[a.state] || [a.state, '']; const l = a.last || {};
        return `<div class="src ${a.attention && a.enabled ? 'attention' : ''}"><div class="row" style="justify-content:space-between"><strong>${esc(a.name)}</strong>
        <span class="row" style="gap:.4rem">${chip(a.state === 'ok' ? `${l.items} listings` : lab, cls)}<label class="small" style="margin:0"><input type="checkbox" data-src="${attr(a.id)}" ${a.enabled ? 'checked' : ''} ${a.requires.length && !a.enabled ? 'disabled' : ''}> on</label></span></div>
        <div class="small muted">${esc(a.kind || '')}${a.secondary ? ' · aggregator (directory venues only)' : ''}${a.homepage ? ` · <a href="${attr(a.homepage)}" target="_blank" rel="noopener">site</a>` : ''}${a.requires.length ? ` · needs ${esc(a.requires.join(', '))}` : ''}</div>
        ${a.state !== 'ok' && a.state !== 'never' ? `<div class="small ${a.attention ? 'red' : 'faint'}">${esc(a.state_text)}</div>` : ''}
        ${l.message && a.state !== 'ok' ? `<div class="small faint">${esc(l.message)}</div>` : ''}
        ${a.attention && a.enabled ? `<div class="small gold">Needs you: ${a.state === 'layout' ? 'the adapter probably needs updating for a new page layout.' : a.state === 'blocked' ? 'the site is refusing automated reads. Check it by hand, or turn this source off.' : 'check the site is up; if it keeps failing, the adapter may need fixing.'}</div>` : ''}
        <div class="small faint">Last attempted ${l.started_at ? esc(ago(l.started_at)) : 'never'} · last success ${a.last_ok_at ? esc(ago(a.last_ok_at)) : 'never'}${a.typical != null ? ` · usually ~${a.typical}` : ''}${l.ok === 1 && l.created != null ? ` · last scan: ${l.created} new, ${l.updated ?? 0} updated` : ''}</div>
        <div class="small faint">Recent: ${a.recent.map(r => `<span title="${attr(`${(r.at || '').slice(0, 16).replace('T', ' ')} — ${r.ok === 1 ? `${r.items} listings${r.created != null ? `, ${r.created} new, ${r.updated ?? 0} updated` : ''}` : r.ok === 0 ? r.message || 'failed' : 'running'}`)}" class="${r.ok === 0 ? 'red' : r.ok === 1 && !r.items ? 'amber' : ''}">${r.ok === 1 ? '●' : r.ok === 0 ? '●' : '○'}</span>`).join('')}</div></div>`; }).join('')}
    </section>
    <section class="panel"><h3>Research coverage</h3>
      <p class="small muted">Across ${src.coverage.artists} acts on ${src.coverage.shows} upcoming Main and Moonshot shows that still qualify.</p>
      ${[['Researched at least once', src.coverage.researched], ['Genre / style known', src.coverage.genre_known], ['Local or touring established', src.coverage.locality_known], ['Instagram verified', src.coverage.instagram_verified], ['Shows with every act researched', src.coverage.shows_fully_researched], [`Moonshot headliners with an agent or manager found (${src.coverage.moonshot_headliners})`, src.coverage.moonshot_reps_found]]
        .map(([l, v]) => `<div class="bar" style="grid-template-columns:1fr 6rem 2.6rem"><span class="small">${esc(l)}</span><span class="track"><span class="fill" style="width:${v ?? 0}%"></span></span><span class="num small">${v == null ? '—' : v + '%'}</span></div>`).join('')}
      ${src.coverage.identity_ambiguous ? `<p class="small amber">${src.coverage.identity_ambiguous} act${src.coverage.identity_ambiguous === 1 ? '' : 's'} with an ambiguous identity (another act shares the name) — check them on the Artists page.</p>` : ''}
    </section>
    <section class="panel"><h3>Export &amp; backup</h3>
      <p class="small muted">Spreadsheet-ready CSV files (open in Excel, Numbers or Google Sheets).</p>
      <div class="row" style="gap:.35rem;flex-wrap:wrap">${src.exports.map(k => `<a class="btn btn-sm" href="/api/export/${k}.csv" download>${esc(EXPORT_LABEL[k] || k)}</a>`).join('')}</div>
      <p class="small muted" style="margin-top:.8rem">A complete copy of the database — everything, including your notes, outreach and settings. Keep it somewhere private: it contains contact details and any API keys you saved.</p>
      <a class="btn btn-sm btn-gold" href="/api/backup" download>Download full backup</a>
      <p class="small faint">The server also keeps its own nightly backups (see the README). To restore, stop the app and replace <code>data/support-slot.db</code> with the downloaded file.</p>
    </section>
    <section class="panel" data-ai-panel><h3>AI assistant (Claude API)</h3><p class="small muted">Loading…</p></section>
    <section class="panel" data-import-panel><h3>Import your own records</h3>
      <p class="small muted">Load a private import file (for example, the one made from the band's email history): past correspondence with venues, promoters, press and labels, press contacts, and message templates in your own style. You'll see exactly what it would change before anything is saved, and every import can be undone.</p>
      <p class="small faint">Only two-way correspondence marks someone as known to the band; one-way emails are kept as history, not as a relationship.</p>
      <input type="file" accept=".json,application/json" data-import-file>
      <div data-import-preview></div>
      <div data-import-list></div>
    </section>
    <section class="panel"><h3>Sources checked but not automated</h3><p class="small muted">Investigated and deliberately left manual — usually because terms, robots.txt or bot protection rule it out. Use them by hand and paste what you find.</p>
      ${src.manual.map(m => `<div class="src"><a href="${attr(m.url)}" target="_blank" rel="noopener">${esc(m.name)}</a><div class="small muted">${esc(m.reason)}</div></div>`).join('')}</section>
  </div></div>`;

  const patch = (body, msg = 'Saved') => api('/settings', { method: 'PATCH', body }).then(() => { toast(msg); render(el); }).catch(fail);
  el.querySelector('[data-save-alerts]').onclick = () => {
    const q = x => el.querySelector(x);
    patch({
      alerts: { enabled: q('[data-al-on]').checked, min_stars: +q('[data-al-stars]').value, moonshot_min_music: +q('[data-al-moon]').value || 0, new_days: Math.max(1, +q('[data-al-days]').value || 14),
        kinds: Object.fromEntries([...el.querySelectorAll('[data-al-kind]')].map(c => [c.dataset.alKind, c.checked])) },
      priority_scan: { sources: [...el.querySelectorAll('[data-pr-src]:checked')].map(c => c.dataset.prSrc), every_min: +q('[data-pr-every]').value, from_hour: +q('[data-pr-from]').value, to_hour: +q('[data-pr-to]').value },
    });
  };
  el.querySelector('[data-save-spacing]').onclick = () => patch({ spacing_days: Math.max(0, +el.querySelector('[data-spacing]').value || 0) }, 'Saved — shows re-checked');
  el.querySelector('[data-copy-ics]')?.addEventListener('click', () => copy(el.querySelector('[data-ics]').value));
  el.querySelectorAll('[data-ics-new]').forEach(b => b.onclick = () => api('/calendar/token', { method: 'POST', body: {} }).then(() => { toast('New link created — the old one no longer works'); render(el); }).catch(fail));
  el.querySelector('[data-ics-off]')?.addEventListener('click', () => api('/calendar/token', { method: 'POST', body: { disable: true } }).then(() => { toast('Subscription link turned off'); render(el); }).catch(fail));
  el.querySelector('[data-save-outreach]').onclick = () => patch({ follow_up_days: Math.max(1, +el.querySelector('[data-fud]').value || 7), max_follow_ups: Math.max(0, +el.querySelector('[data-mfu]').value || 0), gmail_authuser: el.querySelector('[data-authuser]').value.trim() || null });
  el.querySelectorAll('[data-tpl-edit]').forEach(d => {
    const k = d.dataset.tplEdit;
    d.querySelector('[data-tsave]').onclick = () => api(`/templates/${k}`, { method: 'PUT', body: { subject: d.querySelector('[data-tsub]').value, body: d.querySelector('[data-tbody]').value } }).then(() => { toast('Template saved'); render(el); }).catch(fail);
    d.querySelector('[data-treset]')?.addEventListener('click', () => api(`/templates/${k}`, { method: 'PUT', body: { reset: true } }).then(() => { toast('Original restored'); render(el); }).catch(fail));
  });
  el.querySelectorAll('[data-w]').forEach(r => r.oninput = () => { el.querySelector(`[data-wv="${r.dataset.w}"]`).textContent = r.value; });
  el.querySelectorAll('[data-save-w]').forEach(b => b.onclick = () => {
    const body = {};
    for (const g of b.dataset.saveW.split(',')) { body[g] = { ...(s[g] || {}) }; el.querySelectorAll(`[data-w^="${g}."]`).forEach(r => { body[g][r.dataset.w.split('.')[1]] = +r.value; }); }
    patch(body, 'Saved — every show re-scored');
  });
  el.querySelector('[data-save-thr]').onclick = () => {
    const thr = el.querySelector('[data-thr]').value.split(',').map(Number).filter(n => !isNaN(n));
    if (thr.length !== 4) return toast('Enter four thresholds', 'err');
    patch({ star_thresholds: thr, main_horizon_months: +el.querySelector('[data-mh]').value, moonshot_horizon_months: +el.querySelector('[data-msh]').value, review_min_music: +el.querySelector('[data-rmin]').value });
  };
  el.querySelector('[data-save-hours]').onclick = () => patch({ refresh_hours: el.querySelector('[data-hours]').value.split(',').map(x => parseInt(x, 10)).filter(n => n >= 0 && n < 24) });
  el.querySelector('[data-save-budget]').onclick = () => patch({ research_budget: +el.querySelector('[data-budget]').value });
  el.querySelectorAll('[data-save-key]').forEach(b => b.onclick = () => { const v = el.querySelector(`[data-key="${b.dataset.saveKey}"]`).value.trim(); if (v) patch({ [b.dataset.saveKey]: v }, 'Key saved'); });
  el.querySelectorAll('[data-clear-key]').forEach(b => b.onclick = () => patch({ [b.dataset.clearKey]: '' }, 'Key removed'));
  el.querySelector('[data-save-iguid]').onclick = () => patch({ ig_user_id: el.querySelector('[data-iguid]').value.trim() || null });
  el.querySelectorAll('[data-src]').forEach(c => c.onchange = () => {
    const off = new Set(s.disabled_sources || []); c.checked ? off.delete(c.dataset.src) : off.add(c.dataset.src);
    patch({ disabled_sources: [...off] });
  });
  const go = async (research) => {
    try { await api('/refresh', { method: 'POST', body: { research } }); toast('Refresh started — this can take a few minutes'); render(el); poll(); } catch (e) { fail(e); }
  };
  const poll = () => setTimeout(async () => {
    const r = await api('/refresh').catch(() => null);
    if (r?.running) return poll();
    if (location.hash.startsWith('#/settings')) render(el);
    refreshCounts(); toast('Refresh finished');
  }, 5000);
  importPanel(el.querySelector('[data-import-panel]'));
  aiPanel(el.querySelector('[data-ai-panel]'), s, keyRow);
  el.querySelector('[data-refresh]').onclick = () => go(true);
  el.querySelector('[data-refresh-quick]').onclick = () => go(false);
  if (src.refreshing) poll();
}

// ---- Private data import: preview (dry run), confirm, list, undo.
const IMPORT_ROWS = [['correspondence', 'Correspondents'], ['contacts_added', 'Booking contacts added'], ['contacts_updated', 'Booking contacts updated'], ['familiar', 'Marked as known (two-way email)'],
  ['press_added', 'Press & label contacts added'], ['press_updated', 'Press & label contacts updated']];
const summaryHtml = r => `<ul class="reasons">${IMPORT_ROWS.filter(([k]) => r[k]).map(([k, l]) => `<li>${esc(l)}: <strong>${r[k]}</strong></li>`).join('')}
  ${r.templates?.length ? `<li>Templates: ${esc(r.templates.join(', '))}</li>` : ''}${r.style ? '<li>House-style notes</li>' : ''}</ul>
  ${r.skipped?.length ? `<details><summary class="small muted" style="cursor:pointer">${r.skipped.length} skipped</summary><ul class="reasons">${r.skipped.slice(0, 80).map(x => `<li class="small">${esc(x)}</li>`).join('')}</ul></details>` : ''}`;

async function importPanel(p) {
  const listEl = p.querySelector('[data-import-list]'), prev = p.querySelector('[data-import-preview]');
  const loadList = async () => {
    const { imports } = await api('/data-import').catch(() => ({ imports: [] }));
    listEl.innerHTML = imports.length ? `<h4 class="eyebrow" style="margin:1rem 0 .4rem">Previous imports</h4>${imports.slice().reverse().map(i => `<div class="src"><strong>${esc(i.source)}</strong> · ${esc(shortDate(i.at))}${i.note ? ` <span class="small muted">${esc(i.note)}</span>` : ''}
      ${i.undone ? chip('undone', '') : `<button class="btn-sm btn-ghost btn-danger" data-undo="${attr(i.id)}">Undo</button>`}
      <details><summary class="small muted" style="cursor:pointer">What it changed</summary>${summaryHtml(i.summary || {})}</details></div>`).join('')}` : '';
    listEl.querySelectorAll('[data-undo]').forEach(b => b.onclick = () => { if (confirm('Undo this import? Contacts it added are removed (unless you have since logged outreach to them) and templates are restored.')) api(`/data-import/${b.dataset.undo}/undo`, { method: 'POST' }).then(() => { toast('Import undone'); loadList(); }).catch(fail); });
  };
  p.querySelector('[data-import-file]').onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    let data; try { data = JSON.parse(await file.text()); } catch { return toast("That file isn't valid JSON", 'err'); }
    prev.innerHTML = '<p class="small"><span class="spinner"></span> Checking…</p>';
    try {
      const r = await api('/data-import?dry=1', { method: 'POST', body: data });
      prev.innerHTML = `<div class="src" style="margin-top:.6rem"><strong>Preview — nothing saved yet</strong>${data.note ? `<div class="small muted">${esc(data.note)}</div>` : ''}${summaryHtml(r)}
        <div class="row"><button class="btn-gold" data-go>Import</button><button class="btn-ghost" data-cancel>Cancel</button></div></div>`;
      prev.querySelector('[data-cancel]').onclick = () => { prev.innerHTML = ''; e.target.value = ''; };
      prev.querySelector('[data-go]').onclick = () => api('/data-import', { method: 'POST', body: data }).then(res => { prev.innerHTML = `<div class="src"><strong>Imported.</strong>${summaryHtml(res)}</div>`; e.target.value = ''; toast('Imported'); loadList(); }).catch(fail);
    } catch (err) { prev.innerHTML = ''; fail(err); }
  };
  loadList();
}

// ---- AI: key, switch, spending caps, models, freshness, usage, batch research.
async function aiPanel(p, s, keyRow) {
  const u = await api('/ai').catch(() => null);
  if (!u) { p.innerHTML = '<h3>AI assistant (Claude API)</h3><p class="small red">Could not load AI status.</p>'; return; }
  const L = u.limits; const money = n => `$${(+n || 0).toFixed(2)}`;
  const bar = (label, used, cap) => `<div class="bar" style="grid-template-columns:9rem 1fr 6rem"><span class="small">${label}</span><span class="track"><span class="fill" style="width:${Math.min(100, used / Math.max(cap, 0.01) * 100)}%"></span></span><span class="num small">${money(used)} / ${money(cap)}</span></div>`;
  const models = sel => Object.entries(u.models).map(([k, v]) => `<option value="${k}" ${sel === k ? 'selected' : ''}>${esc(v)}</option>`).join('');
  const b = u.batch;
  p.innerHTML = `<h3>AI assistant (Claude API)</h3>
    <p class="small muted">Optional. Reads lineups from pasted posts and posters, and runs Deep Research for agents and management (every item keeps its source link). Everything else works without it. API usage is billed by Anthropic separately from any Claude.ai subscription; it stays off until you add a key.</p>
    ${keyRow('anthropic_api_key', 'Anthropic API key', 'From the Claude Console (API keys). Stored on your server only.', 'https://console.anthropic.com/settings/keys')}
    <label style="margin-top:.5rem"><input type="checkbox" data-ai ${s.ai_enabled !== false ? 'checked' : ''}> Use the AI assistant ${u.configured ? '' : '(once a key is added)'}</label>
    ${u.configured ? `${bar('This month', u.month_usd, L.monthly_usd)}${bar('Last 24 hours', u.day_usd, L.daily_usd)}
      <p class="small faint">${esc(u.note)} Typical cost: reading a lineup ${money(u.typical.lineup)}, Deep Research ${money(u.typical.representation)}.</p>` : ''}
    <details style="margin-top:.4rem"><summary class="small gold" style="cursor:pointer">Limits, models &amp; freshness</summary><form data-ai-limits class="stack" style="margin-top:.5rem">
      <div class="grid2"><div><label>Monthly cap (USD)</label><input type="number" step="0.5" min="0" name="monthly_usd" value="${L.monthly_usd}"></div><div><label>Daily cap (USD)</label><input type="number" step="0.25" min="0" name="daily_usd" value="${L.daily_usd}"></div></div>
      <div class="grid2"><div><label>Calls per hour, at most</label><input type="number" min="1" name="per_hour" value="${L.per_hour}"></div><div><label>Seconds between calls</label><input type="number" min="0" name="min_gap_sec" value="${L.min_gap_sec}"></div></div>
      <label>Research stays fresh for (days); older results are re-researched only when asked</label><input type="number" min="1" name="freshness_days" value="${L.freshness_days}">
      <div class="grid2"><div><label>Model for reading lineups</label><select name="model_lineup">${models(L.model_lineup)}</select></div>
        <div><label>Model for Deep Research</label><select name="model_research">${models(L.model_research)}</select></div></div>
      <div class="row"><button class="btn-gold">Save limits</button><button type="button" class="btn-ghost" data-ai-clear>Clear cached results (${u.cached})</button></div></form></details>
    ${u.configured ? `<details style="margin-top:.4rem"><summary class="small gold" style="cursor:pointer">Batch research</summary><div style="margin-top:.5rem">
      <p class="small muted">Researches agents and managers for upcoming Moonshot headliners that have none on record, one at a time in the background. Skips anything still fresh and stops at your caps.</p>
      <button data-ai-batch>Research up to 10 Moonshot headliners</button>
      <p class="small">${b.running ? `Running · ${b.pending} waiting` : b.stopped_reason ? `<span class="red">Stopped: ${esc(b.stopped_reason)}</span>` : b.done.length ? `${b.done.length} done${b.failed.length ? `, ${b.failed.length} failed` : ''}` : ''}</p></div></details>
    <details style="margin-top:.4rem"><summary class="small muted" style="cursor:pointer">Recent AI calls</summary><ul class="reasons">${u.recent.map(r => `<li class="small">${esc(shortDate(r.at))} · ${esc(r.task)}${r.subject ? ` · ${esc(r.subject)}` : ''} · ${money(r.cost_usd)}${r.ok ? '' : ` · <span class="red">${esc(r.error || 'failed')}</span>`}</li>`).join('') || '<li class="small faint">None yet.</li>'}</ul></details>` : ''}`;
  const reload = () => aiPanel(p, s, keyRow);
  const saveSetting = (body, msg, after) => api('/settings', { method: 'PATCH', body }).then(() => { toast(msg); after?.(); }).catch(fail);
  p.querySelector('[data-ai]').onchange = e => saveSetting({ ai_enabled: e.target.checked }, 'Saved');
  p.querySelectorAll('[data-save-key]').forEach(btn => btn.onclick = () => {
    const v = p.querySelector(`[data-key="${btn.dataset.saveKey}"]`).value.trim();
    if (v) saveSetting({ [btn.dataset.saveKey]: v }, 'Key saved', () => { s.anthropic_api_key = { set: true, hint: '••••' + v.slice(-4) }; reload(); });
  });
  p.querySelectorAll('[data-clear-key]').forEach(btn => btn.onclick = () => saveSetting({ [btn.dataset.clearKey]: '' }, 'Key removed', () => { s.anthropic_api_key = { set: false }; reload(); }));
  p.querySelector('[data-ai-limits]').onsubmit = e => { e.preventDefault(); api('/ai/limits', { method: 'PATCH', body: Object.fromEntries(new FormData(e.target)) }).then(() => { toast('Saved'); reload(); }).catch(fail); };
  p.querySelector('[data-ai-clear]').onclick = () => {
    if (window.confirm('Clear cached AI results? Research already saved to artists is kept.')) api('/ai/cache/clear', { method: 'POST', body: {} }).then(() => { toast('Cleared'); reload(); }).catch(fail);
  };
  p.querySelector('[data-ai-batch]')?.addEventListener('click', () => api('/ai/batch', { method: 'POST', body: { scope: 'moonshot_missing', max: 10 } })
    .then(r => { toast(r.queued ? `${r.queued} queued` : 'Nothing needs research right now'); setTimeout(reload, 1500); }).catch(fail));
}
