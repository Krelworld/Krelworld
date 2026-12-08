/* Job Radar — static single-page app.
   Data:   data/jobs.json  (public, refreshed twice daily by GitHub Actions)
           data/vault.json (private tracker + CV profile, AES-GCM encrypted)
   State:  localStorage (hidden jobs, saved jobs, applications & edits) — survives refreshes. */
(() => {
"use strict";
const LS = "jr:v1:state", LS_PASS = "jr:v1:pass", LS_SEEN = "jr:v1:lastVisit";
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const today = () => new Date().toISOString().slice(0, 10);
const addDays = (d, n) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const fmtDate = d => d ? new Date(d.length === 10 ? d + "T12:00:00" : d).toLocaleDateString(undefined, {month: "short", day: "numeric"}) : "";
const money = v => v == null ? "" : "$" + Math.round(v / 1000) + "k";
const payText = s => !s || s.min == null ? "" : (s.min === s.max ? money(s.min) : money(s.min) + "–" + money(s.max));
const norm = s => String(s || "").toLowerCase().replace(/\(.*?\)/g, " ").replace(/&/g, " and ").replace(/\b(inc|llc|ltd|corp|corporation|co|the|sr|senior|na|us|north america)\b\.?/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
const tokens = s => new Set(norm(s).split(" ").filter(w => w.length > 1));
const jacc = (a, b) => { const A = tokens(a), B = tokens(b); let i = 0; A.forEach(x => B.has(x) && i++); return i / Math.max(1, A.size + B.size - i); };
const coTokens = s => new Set(String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" ").filter(w => w.length > 2 && !["inc", "llc", "the", "and", "company", "corp", "group", "usa", "america", "brands"].includes(w)));
const sameCompany = (a, b) => { const A = coTokens(a), B = coTokens(b); for (const x of A) if (B.has(x)) return true; return norm(a) === norm(b); };
const relTime = iso => { const m = (Date.now() - new Date(iso)) / 60000; if (m < 60) return Math.max(1, Math.round(m)) + " min ago"; if (m < 1440) return Math.round(m / 60) + " h ago"; return Math.round(m / 1440) + " d ago"; };
const hue = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };

let JOBS = {jobs: [], sources: {}}, VAULT = null, PROFILE = null, TRACKER = null;
let state = load();
let prevVisit = localStorage.getItem(LS_SEEN);
const ui = {q: "", track: "all", pay: state.settings.pay || "strict", unlisted: !!state.settings.unlisted,
            ws: Object.assign({onsite: true, hybrid: true, remote: state.settings.remote !== false, unknown: true}, state.settings.ws || {}),
            maxMin: state.settings.maxMin || 60, sort: state.settings.sort || "fit", newOnly: false, showDesc: {}, appFilter: "active", filtersOpen: false};

function load() {
  let s; try { s = JSON.parse(localStorage.getItem(LS)) || {}; } catch { s = {}; }
  return Object.assign({hidden: {}, hiddenCompanies: {}, saved: {}, apps: null, appsSeed: 0, passed: {}, settings: {}, deleted: {}}, s);
}
function save() { localStorage.setItem(LS, JSON.stringify(state)); }

/* ---------------- work style ---------------- */
const WS = {onsite: ["🏢", "In person"], hybrid: ["🔀", "Hybrid"], remote: ["🏠", "Remote"], unknown: ["❔", "Work style not stated"]};
const wsOf = j => (j.work && j.work.type) || (j.commute && j.commute.remote && !j.commute.minutes ? "remote" : "unknown");
function wsChip(w, title) {
  const t = (w && w.type) || "unknown", [ic, label] = WS[t] || WS.unknown;
  return `<span class="chip ws ws-${t}" title="${esc(title || "Work arrangement")}">${ic} ${label}${w && w.note ? ` · ${esc(w.note)}` : ""}</span>`;
}

/* ---------------- crypto ---------------- */
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function decryptVault(v, pass) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({name: "PBKDF2", salt: b64(v.salt), iterations: v.iter, hash: "SHA-256"}, base,
    {name: "AES-GCM", length: 256}, false, ["decrypt"]);
  const pt = await crypto.subtle.decrypt({name: "AES-GCM", iv: b64(v.iv)}, key, b64(v.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}

/* ---------------- boot ---------------- */
async function boot() {
  const [jobsRes, vaultRes] = await Promise.all([
    fetch("data/jobs.json?t=" + Date.now()).then(r => r.ok ? r.json() : null).catch(() => null),
    fetch("data/vault.json?t=" + Date.now()).then(r => r.ok ? r.json() : null).catch(() => null)]);
  JOBS = jobsRes || {jobs: [], sources: {}, generated_at: null};
  VAULT = vaultRes;
  const pass = localStorage.getItem(LS_PASS) || sessionStorage.getItem(LS_PASS);
  if (pass && VAULT) { try { return unlocked(await decryptVault(VAULT, pass)); } catch { localStorage.removeItem(LS_PASS); } }
  showLock();
}
function showLock() {
  $("#lock").hidden = false; $("#app").hidden = true; setTimeout(() => $("#pass").focus(), 50);
  $("#lockForm").onsubmit = async e => {
    e.preventDefault();
    const pass = $("#pass").value.trim(); $("#lockErr").hidden = true;
    const btn = e.target.querySelector("button"); btn.textContent = "Unlocking…"; btn.disabled = true;
    try {
      const data = await decryptVault(VAULT, pass);
      ($("#remember").checked ? localStorage : sessionStorage).setItem(LS_PASS, pass);
      unlocked(data);
    } catch { $("#lockErr").hidden = false; }
    btn.textContent = "Unlock"; btn.disabled = false;
  };
}
function unlocked(data) {
  PROFILE = data.profile; TRACKER = data.tracker;
  seedApps();
  $("#lock").hidden = true; $("#app").hidden = false;
  window.addEventListener("hashchange", render);
  render();
  localStorage.setItem(LS_SEEN, new Date().toISOString());
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}
function seedApps() {
  // fill in fields added to the tracker later (e.g. workStyle) without touching George's edits
  const byId = Object.fromEntries((TRACKER.applications || []).map(a => [a.id, a]));
  (state.apps || []).forEach(a => { const t = byId[a.id]; if (t && t.workStyle && !a.workStyle) a.workStyle = structuredClone(t.workStyle); });
  // Applications from the tracker are copied into local state once; later edits stay local.
  // If the tracker file gets a newer version, new records are merged in without touching edits.
  if (!state.apps) state.apps = [];
  if ((TRACKER.version || 1) > state.appsSeed) {
    const have = new Set(state.apps.map(a => a.id));
    TRACKER.applications.forEach(a => { if (!have.has(a.id) && !state.deleted[a.id]) state.apps.push(structuredClone(a)); });
    state.appsSeed = TRACKER.version || 1;
    (TRACKER.reviewedNotApplied || []).forEach(r => state.passed["seed:" + norm(r.company) + "|" + norm(r.title)] = r);
    save();
  }
}

/* ---------------- job helpers ---------------- */
function appForJob(j) {
  return state.apps.find(a => (a.url && a.url === j.url) || (a.jobId && a.jobId === j.id) ||
    (sameCompany(a.company, j.company) && (norm(a.title) === norm(j.title) || jacc(a.title, j.title) >= 0.75)));
}
function passedForJob(j) {
  return Object.values(state.passed).find(r => sameCompany(r.company, j.company) && jacc(r.title, j.title) >= 0.7);
}
function isHidden(j) { return !!state.hidden[j.id] || !!state.hiddenCompanies[norm(j.company)]; }
let FIRST_RUN = null;
function isNew(j) {
  if (FIRST_RUN === null) FIRST_RUN = JOBS.jobs.reduce((m, x) => x.first_seen < m ? x.first_seen : m, JOBS.generated_at || "9");
  if (j.first_seen <= FIRST_RUN) return false;            // the initial batch isn't "new"
  const fs = new Date(j.first_seen); return (Date.now() - fs) < 36 * 3600e3 || (prevVisit && fs > new Date(prevVisit));
}
function payPass(j) {
  const s = j.salary || {};
  if (s.min == null) return ui.unlisted;
  if (ui.pay === "strict") return s.min >= 100000;
  if (ui.pay === "mid") return (s.min + s.max) / 2 >= 100000;
  return s.max >= 100000;
}
function filteredJobs() {
  const q = ui.q.trim().toLowerCase();
  let list = JOBS.jobs.filter(j => !isHidden(j) && !appForJob(j) && !passedForJob(j));
  const counts = {total: list.length};
  list = list.filter(j => {
    if (ui.track !== "all" && j.track !== ui.track) return false;
    if (!payPass(j)) return false;
    const c = j.commute || {}, ws = wsOf(j);
    if (!ui.ws[ws]) return false;
    if (ws !== "remote" && c.minutes && c.minutes > ui.maxMin) return false;
    if (ui.newOnly && !isNew(j)) return false;
    if (q && !(j.title + " " + j.company + " " + j.location + " " + (j.reasons || []).join(" ")).toLowerCase().includes(q)) return false;
    return true;
  });
  const sorters = {
    fit: (a, b) => b.score - a.score,
    new: (a, b) => new Date(b.first_seen) - new Date(a.first_seen) || b.score - a.score,
    pay: (a, b) => ((b.salary?.max || 0) + (b.salary?.min || 0)) - ((a.salary?.max || 0) + (a.salary?.min || 0)),
    commute: (a, b) => (wsOf(a) === "remote" ? 0 : a.commute?.minutes ?? 99) - (wsOf(b) === "remote" ? 0 : b.commute?.minutes ?? 99) || b.score - a.score,
  };
  list.sort(sorters[ui.sort] || sorters.fit);
  counts.unlistedHidden = !ui.unlisted ? JOBS.jobs.filter(j => !isHidden(j) && !appForJob(j) && j.salary?.min == null).length : 0;
  return {list, counts};
}

/* ---------------- render ---------------- */
function tab() { return (location.hash || "#matches").slice(1).split("/")[0]; }
function render() {
  const t = tab();
  document.querySelectorAll("#tabs a").forEach(a => a.classList.toggle("on", a.dataset.tab === t));
  const {list} = filteredJobs();
  $("#c-matches").textContent = list.length;
  $("#c-saved").textContent = Object.keys(state.saved).length || "";
  $("#c-applied").textContent = state.apps.length;
  $("#c-hidden").textContent = (Object.keys(state.hidden).length + Object.keys(state.hiddenCompanies).length) || "";
  const views = {matches: viewMatches, saved: viewSaved, applied: viewApplied, network: viewNetwork, hidden: viewHidden, settings: viewSettings};
  (views[t] || viewMatches)();
  const g = JOBS.generated_at;
  $("#foot").innerHTML = g ? `Listings refreshed ${esc(relTime(g))} (${esc(new Date(g).toLocaleString())}) · refreshes twice daily · ${JOBS.stats?.sources_ok ?? "?"} of ${JOBS.stats?.sources_total ?? "?"} sources responded · <a href="#settings">sources</a>` : "No listings file yet — the first refresh hasn't run.";
}

function hero(title, sub, stats) {
  return `<div class="hero"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ""}</div>
    <div class="stats">${(stats || []).map(s => `<div class="stat"><b>${s[0]}</b><span>${s[1]}</span></div>`).join("")}</div></div>`;
}

function viewMatches() {
  const {list, counts} = filteredJobs();
  const newCount = list.filter(isNew).length;
  const awaiting = state.apps.filter(a => a.status === "awaiting" || a.status === "interviewing").length;
  const due = dueItems().filter(d => d.date <= addDays(today(), 0)).length;
  const hr = new Date().getHours(), greet = hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";
  const sub = `Marketing & operations roles within an hour of Jamaica Plain or remote, paying $100k+.`;
  $("#main").innerHTML = hero(`${greet}, ${esc(PROFILE.firstName)}`, sub,
    [[list.length, "matches"], [newCount, "new"], [awaiting, "in play"], [due, "follow-ups due"]]) +
    installHint() +
    `<div class="layout">${filtersHTML()}<section>
      <div class="listbar"><span class="count">${list.length} role${list.length === 1 ? "" : "s"}${counts.unlistedHidden ? ` · <button class="more" id="showUnlisted">+${counts.unlistedHidden} without a listed salary</button>` : ""}</span>
      <select class="sel" id="sort" style="width:auto">
        <option value="fit">Best fit</option><option value="new">Newest</option><option value="pay">Highest pay</option><option value="commute">Shortest commute</option></select></div>
      <div class="cards">${list.length ? list.map(jobCard).join("") : emptyMatches()}</div></section></div>`;
  bindFilters(); bindCards();
  $("#sort").value = ui.sort;
  $("#sort").onchange = e => { ui.sort = state.settings.sort = e.target.value; save(); render(); };
  const su = $("#showUnlisted"); if (su) su.onclick = () => { ui.unlisted = state.settings.unlisted = true; save(); render(); };
}
function emptyMatches() {
  return JOBS.jobs.length ? `<div class="empty"><h3>Nothing matches these filters</h3>Try widening pay, commute or work style.</div>`
    : `<div class="empty"><h3>No listings yet</h3>The first scheduled refresh hasn't produced a listings file.</div>`;
}
function installHint() {
  if (state.settings.installDismissed || matchMedia("(display-mode: standalone)").matches) return "";
  return `<div class="install no-print"><span>📌</span><span class="spacer"><b>Pin this as your homepage.</b> Phone: Share → Add to Home Screen. Computer: set it as the browser home page.</span>
    <button class="btn sm" id="copyUrl">Copy link</button><button class="btn ghost sm" id="dismissInstall">✕</button></div>`;
}
function filtersHTML() {
  const seg = (name, opts, cur) => `<div class="seg" data-seg="${name}">${opts.map(([v, l]) => `<button data-v="${v}" class="${v === cur ? "on" : ""}">${l}</button>`).join("")}</div>`;
  return `<aside class="filters ${ui.filtersOpen ? "" : "collapsed"}">
    <div class="fhead"><h3>Filters</h3><button class="btn ghost sm" id="ftoggle">${ui.filtersOpen ? "Hide" : "Show"}</button></div>
    <div class="fbody">
    <input class="search" id="q" placeholder="Search title, company…" value="${esc(ui.q)}">
    <div class="fgroup"><label class="lbl">Track</label>${seg("track", [["all", "All"], ["marketing", "Marketing"], ["ops", "Ops"], ["digital", "Product"]], ui.track)}</div>
    <div class="fgroup"><label class="lbl">Salary ≥ $100k</label>${seg("pay", [["strict", "Starting"], ["mid", "Midpoint"], ["reach", "Top of range"]], ui.pay)}
      <p class="small muted" style="margin:6px 0 0">${ui.pay === "strict" ? "Bottom of the range is $100k or more." : ui.pay === "mid" ? "Midpoint of the range is $100k or more." : "Range reaches $100k."}</p></div>
    <label class="toggle">Include unlisted salary<input type="checkbox" id="unlisted" ${ui.unlisted ? "checked" : ""}></label>
    <div class="fgroup"><label class="lbl">Max commute · ${ui.maxMin} min</label><input type="range" class="range" id="maxMin" min="15" max="60" step="5" value="${ui.maxMin}"></div>
    <div class="fgroup"><label class="lbl">Work style</label><div class="wsf">${Object.entries(WS).map(([k, [ic, l]]) =>
      `<button class="chip ws ws-${k} ${ui.ws[k] ? "on" : "off"}" data-ws="${k}" aria-pressed="${ui.ws[k]}">${ic} ${k === "unknown" ? "Not stated" : l}</button>`).join("")}</div></div>
    <label class="toggle">New since last visit<input type="checkbox" id="newOnly" ${ui.newOnly ? "checked" : ""}></label>
    </div></aside>`;
}
function bindFilters() {
  const q = $("#q"); q.oninput = () => { ui.q = q.value; renderListOnly(); };
  document.querySelectorAll("[data-seg]").forEach(s => s.onclick = e => {
    const b = e.target.closest("button"); if (!b) return; ui[s.dataset.seg] = b.dataset.v;
    if (s.dataset.seg === "pay") { state.settings.pay = ui.pay; save(); }
    render();
  });
  $("#unlisted").onchange = e => { ui.unlisted = state.settings.unlisted = e.target.checked; save(); render(); };
  document.querySelectorAll("[data-ws]").forEach(b => b.onclick = () => { const k = b.dataset.ws; ui.ws[k] = !ui.ws[k]; state.settings.ws = ui.ws; save(); render(); });
  $("#newOnly").onchange = e => { ui.newOnly = e.target.checked; render(); };
  $("#maxMin").oninput = e => { ui.maxMin = state.settings.maxMin = +e.target.value; e.target.previousElementSibling.textContent = `Max commute · ${ui.maxMin} min`; };
  $("#maxMin").onchange = () => { save(); render(); };
  $("#ftoggle").onclick = () => { ui.filtersOpen = !ui.filtersOpen; render(); };
  const cu = $("#copyUrl"); if (cu) cu.onclick = () => { navigator.clipboard.writeText(location.href.split("#")[0]); toast("Link copied"); };
  const di = $("#dismissInstall"); if (di) di.onclick = () => { state.settings.installDismissed = true; save(); render(); };
}
function renderListOnly() {
  const {list} = filteredJobs();
  $(".cards").innerHTML = list.length ? list.map(jobCard).join("") : emptyMatches();
  $(".listbar .count").firstChild.textContent = `${list.length} role${list.length === 1 ? "" : "s"}`;
  bindCards();
}

function scoreRing(score, grade) {
  const c = score >= 78 ? "var(--good)" : score >= 64 ? "var(--accent)" : score >= 50 ? "var(--warn)" : "var(--muted)";
  const r = 22, C = 2 * Math.PI * r;
  return `<div class="score" title="Fit score: ${grade}"><svg viewBox="0 0 52 52" width="100%" height="100%"><circle cx="26" cy="26" r="${r}" fill="none" stroke="var(--line)" stroke-width="4"/>
    <circle cx="26" cy="26" r="${r}" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${C * score / 100} ${C}"/></svg>
    <div class="inner">${score}<small>fit</small></div></div>`;
}
function logo(company) { const h = hue(company); return `<div class="logo" style="background:linear-gradient(135deg,hsl(${h} 62% 52%),hsl(${(h + 40) % 360} 62% 42%))">${esc((company || "?").replace(/[^A-Za-z0-9]/g, "").slice(0, 1).toUpperCase())}</div>`; }
const trackName = {marketing: "Marketing", ops: "Operations", digital: "Product"};
function jobChips(j) {
  const s = j.salary || {}, c = j.commute || {};
  return `${isNew(j) ? `<span class="chip new">New</span>` : ""}
    ${s.min != null ? `<span class="chip pay ${s.from === "estimated" ? "est" : ""}" title="${s.from === "estimated" ? "Estimated by the job board" : "Listed by employer"}">${payText(s)}${s.from === "estimated" ? " est." : ""}</span>` : `<span class="chip nopay">Salary not listed</span>`}
    ${wsChip(j.work || {type: wsOf(j)})}
    ${c.minutes ? `<span class="chip commute" title="Typical weekday door-to-door from Jamaica Plain">🚇 ~${c.minutes} min · ${esc(c.place || "")}</span>` : ""}
    <span class="chip ${j.track}">${trackName[j.track] || j.track}</span>
    ${(j.reasons || []).filter(r => !/^Pay/.test(r)).slice(0, 4).map(r => `<span class="chip why">${esc(r)}</span>`).join("")}
    ${(j.flags || []).map(f => `<span class="chip flag">${esc(f)}</span>`).join("")}`;
}
function jobCard(j) {
  const saved = !!state.saved[j.id];
  return `<article class="card" data-id="${j.id}">
    <div class="card-top">${logo(j.company)}
      <div class="card-main"><h3><a href="${esc(j.url)}" target="_blank" rel="noopener">${esc(j.title)}</a></h3>
        <div class="sub">${esc(j.company)} · ${esc(j.location)} ${j.posted ? `· posted ${fmtDate(j.posted)}` : ""}</div>
        <div class="chips">${jobChips(j)}</div></div>
      ${scoreRing(j.score, j.grade)}</div>
    ${ui.showDesc[j.id] ? `<div class="desc">${esc(j.desc || "No description captured.")}</div>` : ""}
    <div class="actions">
      <a class="btn primary" href="${esc(j.url)}" target="_blank" rel="noopener">View &amp; apply ↗</a>
      <button class="btn" data-act="letter">✍︎ Cover letter</button>
      <button class="btn ${saved ? "on" : ""}" data-act="save">${saved ? "★ Saved" : "☆ Save"}</button>
      <button class="btn" data-act="applied">✓ Mark applied</button>
      <span class="spacer"></span>
      <button class="btn ghost sm" data-act="desc">${ui.showDesc[j.id] ? "Less" : "Details"}</button>
      <div class="menu"><button class="btn ghost sm" data-act="hidemenu">Hide ▾</button></div>
    </div></article>`;
}
function jobById(id) { return JOBS.jobs.find(j => j.id === id) || state.saved[id]; }
function bindCards(root = document) {
  root.querySelectorAll(".card[data-id]").forEach(card => card.onclick = e => {
    const b = e.target.closest("[data-act]"); if (!b) return;
    const j = jobById(card.dataset.id); if (!j) return;
    const act = b.dataset.act;
    if (act === "desc") { ui.showDesc[j.id] = !ui.showDesc[j.id]; rerenderCard(card, j); }
    if (act === "save") { if (state.saved[j.id]) delete state.saved[j.id]; else state.saved[j.id] = j; save(); render(); }
    if (act === "letter") openLetter(j);
    if (act === "applied") markApplied(j);
    if (act === "hidemenu") hideMenu(b, j);
  });
}
function rerenderCard(card, j) { const t = document.createElement("div"); t.innerHTML = jobCard(j); card.replaceWith(t.firstElementChild); bindCards(); }
function hideMenu(btn, j) {
  document.querySelectorAll(".menu-pop").forEach(m => m.remove());
  const pop = document.createElement("div"); pop.className = "menu-pop";
  pop.innerHTML = `<button data-h="job">Hide this job</button><button data-h="co">Hide all jobs from ${esc(j.company)}</button>`;
  btn.parentElement.appendChild(pop);
  pop.onclick = e => {
    e.stopPropagation();
    const h = e.target.dataset.h; if (!h) return;
    if (h === "job") { state.hidden[j.id] = {t: Date.now(), title: j.title, company: j.company, url: j.url}; save(); render(); toast(`Hidden “${j.title}”`, () => { delete state.hidden[j.id]; save(); render(); }); }
    if (h === "co") { const k = norm(j.company); state.hiddenCompanies[k] = {t: Date.now(), company: j.company}; save(); render(); toast(`Hidden all ${j.company} jobs`, () => { delete state.hiddenCompanies[k]; save(); render(); }); }
  };
  setTimeout(() => document.addEventListener("click", function off(ev) { if (!pop.contains(ev.target)) { pop.remove(); document.removeEventListener("click", off); } }), 0);
}
function markApplied(j) {
  const a = {id: "local-" + j.id + "-" + Date.now().toString(36), jobId: j.id, company: j.company, title: j.title, req: "", url: j.url,
    track: j.track === "digital" ? "digital" : j.track, applied: today(), status: "awaiting", statusNote: "Applied via Job Radar.",
    role: "", pay: {min: j.salary?.min, max: j.salary?.max, note: j.salary?.from === "estimated" ? "estimate" : "listed"},
    location: j.location, commute: j.commute?.minutes ? `~${j.commute.minutes} min · ${j.commute.place}` : "", workStyle: j.work || {type: wsOf(j), note: null}, outreach: [], posting: {state: "listed", date: today(), note: "Listed when applied."},
    nextStep: "Find a business-side contact on the team and send a short note.", followUp: addDays(today(), 7), notes: ""};
  state.apps.unshift(a); delete state.saved[j.id]; save(); render();
  toast(`Moved to Applications · follow-up set for ${fmtDate(a.followUp)}`, () => { state.apps = state.apps.filter(x => x.id !== a.id); save(); render(); });
}

/* ---------------- saved / hidden ---------------- */
function viewSaved() {
  const list = Object.values(state.saved).filter(j => !appForJob(j));
  const live = new Set(JOBS.jobs.map(j => j.id));
  $("#main").innerHTML = hero("Saved roles", "Your shortlist. Saved roles stay here even if a refresh drops the listing.", [[list.length, "saved"]]) +
    `<div class="cards">${list.length ? list.map(j => jobCard(j).replace('<div class="chips">', `<div class="chips">${live.has(j.id) ? "" : `<span class="chip gone">No longer in feed</span>`}`)).join("") :
    `<div class="empty"><h3>Nothing saved yet</h3>Tap ☆ Save on any match to shortlist it.</div>`}</div>`;
  bindCards();
}
function viewHidden() {
  const jobs = Object.entries(state.hidden), cos = Object.entries(state.hiddenCompanies), passed = Object.values(state.passed);
  $("#main").innerHTML = hero("Hidden", "Hidden jobs and companies stay hidden through every refresh until you restore them.", [[jobs.length, "jobs"], [cos.length, "companies"]]) +
    `<div class="panel"><h3>Hidden companies</h3>${cos.length ? cos.map(([k, v]) => `<div class="due"><span class="spacer">${esc(v.company)}</span><button class="btn sm" data-unco="${esc(k)}">Restore</button></div>`).join("") : `<p class="muted small">None.</p>`}</div>
    <div class="panel"><h3>Hidden jobs</h3>${jobs.length ? jobs.sort((a, b) => b[1].t - a[1].t).map(([id, v]) => `<div class="due"><span class="spacer"><b>${esc(v.title)}</b> <span class="muted">· ${esc(v.company)}</span></span>${v.url ? `<a class="btn ghost sm" href="${esc(v.url)}" target="_blank" rel="noopener">Open ↗</a>` : ""}<button class="btn sm" data-unjob="${id}">Restore</button></div>`).join("") : `<p class="muted small">None.</p>`}</div>
    <div class="panel"><h3>Reviewed, not applied</h3><p class="small muted" style="margin-top:0">Roles already reviewed and passed on — automatically kept out of Matches.</p>${passed.map(r => `<div class="due"><span class="when">${fmtDate(r.date)}</span><span><b>${esc(r.company)}</b> — ${esc(r.title)}<br><span class="muted small">${esc(r.reason || "")}</span></span></div>`).join("") || `<p class="muted small">None.</p>`}</div>`;
  $("#main").onclick = e => {
    const j = e.target.dataset.unjob, c = e.target.dataset.unco;
    if (j) { delete state.hidden[j]; save(); render(); }
    if (c) { delete state.hiddenCompanies[c]; save(); render(); }
  };
}

/* ---------------- applications ---------------- */
const STATUSES = [["awaiting", "Awaiting response"], ["interviewing", "Interviewing"], ["offer", "Offer"], ["rejected", "Rejected"], ["withdrawn", "Withdrawn / closed"]];
function dueItems() {
  return state.apps.filter(a => a.followUp && (a.status === "awaiting" || a.status === "interviewing")).map(a => ({date: a.followUp, a})).sort((x, y) => x.date.localeCompare(y.date));
}
function liveListing(a) {
  return JOBS.jobs.find(j => (a.url && j.url === a.url) || (a.jobId && j.id === a.jobId) || (sameCompany(a.company, j.company) && jacc(a.title, j.title) >= 0.75));
}
function viewApplied() {
  const apps = state.apps;
  const by = s => apps.filter(a => a.status === s);
  const companies = new Set(apps.map(a => norm(a.company.split("(")[0]))).size;
  const due = dueItems().filter(d => d.date <= addDays(today(), 3));
  const f = ui.appFilter;
  const shown = apps.filter(a => f === "all" ? true : f === "active" ? ["awaiting", "interviewing", "offer"].includes(a.status) : a.status === f)
    .sort((a, b) => (b.applied || "").localeCompare(a.applied || ""));
  const pos = TRACKER.positioning || {};
  $("#main").innerHTML = hero("Applications", `${apps.length} applications across ${companies} companies. Edits save on this device.`,
    [[by("awaiting").length, "awaiting"], [by("interviewing").length, "interviewing"], [by("offer").length, "offers"], [by("rejected").length, "rejected"]]) +
    (due.length ? `<div class="duebar"><h3>Follow-ups due</h3>${due.map(d => `<div class="due"><span class="when ${d.date < today() ? "late" : ""}">${d.date <= today() ? (d.date < today() ? "Overdue" : "Today") : fmtDate(d.date)}</span><span><b>${esc(d.a.company)}</b> — ${esc(d.a.title)}<br><span class="ink2">${esc(d.a.nextStep || "")}</span></span></div>`).join("")}</div>` : "") +
    `<div class="listbar"><div class="seg" id="appSeg" style="width:auto">${[["active", "Active"], ["all", "All"], ...STATUSES].map(([v, l]) => `<button data-v="${v}" class="${v === f ? "on" : ""}">${l.split(" ")[0]}</button>`).join("")}</div>
      <button class="btn" id="addApp">＋ Add application</button></div>
    <div class="grid2">${shown.map(appCard).join("") || `<div class="empty"><h3>No applications here</h3></div>`}</div>
    <div class="section-h"><h3>Search positioning</h3></div>
    <div class="panel"><p style="margin-top:0"><b>${esc(pos.summary || "")}</b></p><p class="ink2">${esc(pos.strengths || "")}</p>
      <div class="kv"><dt>Geography</dt><dd>${esc(pos.geography || "")}</dd><dt>Salary target</dt><dd>${esc(pos.salaryTarget || "")}</dd><dt>Work style</dt><dd>${esc(pos.workStyle || "")}</dd></div></div>
    ${(TRACKER.registrations || []).length ? `<div class="panel"><h3>Recruiter registrations</h3>${TRACKER.registrations.map(r => `<div class="due"><span class="when">${fmtDate(r.date)}</span><span><b>${esc(r.name)}</b> — ${esc(r.status)}<br><span class="muted small">${esc(r.note)}</span></span></div>`).join("")}</div>` : ""}`;
  $("#appSeg").onclick = e => { const b = e.target.closest("button"); if (b) { ui.appFilter = b.dataset.v; render(); } };
  $("#addApp").onclick = () => editApp(null);
  bindApps();
}
function appCard(a) {
  const live = liveListing(a);
  const pay = a.pay && a.pay.min ? `${money(a.pay.min)}–${money(a.pay.max)}${a.pay.note ? ` <span class="muted">(${esc(a.pay.note)})</span>` : ""}` : "—";
  const post = a.posting || {};
  const postingChip = live ? `<span class="chip live">● Still listed (live feed)</span>` :
    post.state ? `<span class="chip ${post.state === "listed" ? "live" : "gone"}">${esc({listed: "Listed", closed: "Closed", removed: "Removed", unverified: "Unverified", "deadline-passed": "Deadline passed"}[post.state] || post.state)} · ${fmtDate(post.date)}</span>` : "";
  return `<article class="card app-card ${a.status}" data-app="${a.id}">
    <div class="card-top">${logo(a.company)}<div class="card-main">
      <h3>${a.url ? `<a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.title)}</a>` : esc(a.title)}</h3>
      <div class="sub">${esc(a.company)}${a.req ? ` · ${esc(a.req)}` : ""} · applied ${fmtDate(a.applied)}</div>
      <div class="chips"><span class="chip status-${a.status}">${esc((STATUSES.find(s => s[0] === a.status) || [, a.status])[1])}</span>
        ${wsChip(a.workStyle)}<span class="chip ${a.track}">${trackName[a.track] || a.track}</span>${postingChip}</div></div></div>
    <dl class="kv">
      ${a.role ? `<dt>Role</dt><dd>${esc(a.role)}</dd>` : ""}
      <dt>Pay</dt><dd>${pay}</dd>
      <dt>Location</dt><dd>${esc(a.location || "")}${a.commute ? `<br><span class="muted">${esc(a.commute)}</span>` : ""}</dd>
      ${a.statusNote ? `<dt>Status</dt><dd>${esc(a.statusNote)}</dd>` : ""}
      ${a.nextStep ? `<dt>Next step</dt><dd><b>${esc(a.nextStep)}</b>${a.followUp ? `<br><span class="muted">Follow up ${fmtDate(a.followUp)}</span>` : ""}</dd>` : ""}
    </dl>
    ${(a.outreach || []).length ? `<div class="contacts">${a.outreach.map(c => `<div class="contact"><span class="nm">${c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.name)}</a>` : esc(c.name)}</span><span class="rl">${esc(c.role)}${c.note ? " — " + esc(c.note) : ""}</span></div>`).join("")}</div>` : ""}
    ${a.notes ? `<div class="note">${esc(a.notes)}</div>` : ""}
    <div class="actions">
      <select data-status>${STATUSES.map(([v, l]) => `<option value="${v}" ${v === a.status ? "selected" : ""}>${l}</option>`).join("")}</select>
      <button class="btn sm" data-act="edit">Edit</button>
      <button class="btn sm" data-act="letter">✍︎ Letter</button>
      ${(a.altUrls || []).map((u, i) => `<a class="btn ghost sm" href="${esc(u)}" target="_blank" rel="noopener">Link ${i + 2} ↗</a>`).join("")}
    </div></article>`;
}
function bindApps() {
  document.querySelectorAll("[data-app]").forEach(card => {
    const a = state.apps.find(x => x.id === card.dataset.app);
    card.querySelector("[data-status]").onchange = e => {
      a.status = e.target.value; a.statusNote = `${(STATUSES.find(s => s[0] === a.status) || [])[1]} — updated ${fmtDate(today())}.`;
      if (a.status === "rejected" || a.status === "withdrawn") a.followUp = null;
      save(); render();
    };
    card.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      if (b.dataset.act === "edit") editApp(a);
      if (b.dataset.act === "letter") openLetter({title: a.title, company: a.company, desc: (a.role || "") + "\n" + (liveListing(a)?.desc || ""), track: a.track === "digital" ? "marketing" : a.track, url: a.url});
    };
  });
}
function editApp(a) {
  const isNewApp = !a;
  a = a || {id: "local-" + Date.now().toString(36), company: "", title: "", url: "", track: "marketing", applied: today(), status: "awaiting", pay: {}, outreach: [], followUp: addDays(today(), 7), nextStep: "", notes: "", location: ""};
  const contacts = (a.outreach || []).map(c => [c.name, c.role, c.url || "", c.note || ""].join(" | ")).join("\n");
  openModal(`<h2>${isNewApp ? "Add application" : "Edit application"}</h2>
    <div class="row"><div class="field"><label>Company</label><input id="f-company" value="${esc(a.company)}"></div><div class="field"><label>Title</label><input id="f-title" value="${esc(a.title)}"></div></div>
    <div class="row"><div class="field"><label>Posting URL</label><input id="f-url" value="${esc(a.url)}"></div><div class="field"><label>Requisition</label><input id="f-req" value="${esc(a.req || "")}"></div></div>
    <div class="row"><div class="field"><label>Applied</label><input type="date" id="f-applied" value="${esc(a.applied)}"></div>
      <div class="field"><label>Status</label><select class="sel" id="f-status">${STATUSES.map(([v, l]) => `<option value="${v}" ${v === a.status ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      <div class="field"><label>Track</label><select class="sel" id="f-track">${Object.entries(trackName).map(([v, l]) => `<option value="${v}" ${v === a.track ? "selected" : ""}>${l}</option>`).join("")}</select></div></div>
    <div class="row"><div class="field"><label>Work style</label><select class="sel" id="f-ws">${Object.entries(WS).map(([v, [, l]]) => `<option value="${v}" ${v === (a.workStyle?.type || "unknown") ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      <div class="field"><label>Work style detail</label><input id="f-wsnote" placeholder="e.g. Tue–Thu in office" value="${esc(a.workStyle?.note || "")}"></div></div>
    <div class="row"><div class="field"><label>Pay min</label><input type="number" id="f-pmin" value="${a.pay?.min ?? ""}"></div><div class="field"><label>Pay max</label><input type="number" id="f-pmax" value="${a.pay?.max ?? ""}"></div><div class="field"><label>Location</label><input id="f-loc" value="${esc(a.location || "")}"></div></div>
    <div class="row"><div class="field"><label>Next step</label><input id="f-next" value="${esc(a.nextStep || "")}"></div><div class="field" style="max-width:180px"><label>Follow up on</label><input type="date" id="f-fu" value="${esc(a.followUp || "")}"></div></div>
    <div class="field"><label>Contacts — one per line: name | role | LinkedIn URL | note</label><textarea id="f-contacts" rows="4">${esc(contacts)}</textarea></div>
    <div class="field"><label>Notes</label><textarea id="f-notes" rows="3">${esc(a.notes || "")}</textarea></div>
    <div class="actions"><button class="btn primary" id="f-save">Save</button><button class="btn" id="f-cancel">Cancel</button><span class="spacer"></span>${isNewApp ? "" : `<button class="btn ghost danger" id="f-del">Delete</button>`}</div>`);
  $("#f-cancel").onclick = closeModal;
  $("#f-save").onclick = () => {
    const v = id => $("#" + id).value.trim();
    Object.assign(a, {company: v("f-company"), title: v("f-title"), url: v("f-url"), req: v("f-req"), applied: v("f-applied"), status: v("f-status"), track: v("f-track"),
      pay: {...(a.pay || {}), min: +v("f-pmin") || null, max: +v("f-pmax") || +v("f-pmin") || null}, location: v("f-loc"), workStyle: {type: v("f-ws"), note: v("f-wsnote") || null}, nextStep: v("f-next"), followUp: v("f-fu") || null, notes: v("f-notes"),
      outreach: v("f-contacts").split("\n").map(l => l.split("|").map(x => x.trim())).filter(p => p[0]).map(([name, role, url, note]) => ({name, role: role || "", url: url || null, note: note || ""}))});
    if (!a.company || !a.title) return toast("Company and title are required");
    if (isNewApp) state.apps.unshift(a);
    save(); closeModal(); render();
  };
  const d = $("#f-del"); if (d) d.onclick = () => { if (confirm("Delete this application?")) { state.apps = state.apps.filter(x => x.id !== a.id); state.deleted[a.id] = 1; save(); closeModal(); render(); } };
}

/* ---------------- network ---------------- */
function viewNetwork() {
  const people = [];
  state.apps.forEach(a => (a.outreach || []).forEach(c => people.push({...c, company: a.company.split(" (")[0], ctx: a.title, status: a.status})));
  (TRACKER.networking || []).forEach(n => people.push({name: n.name, role: n.role, url: n.url, note: n.note, company: n.company, ctx: "Networking"}));
  const byCo = {};
  people.forEach(p => { const k = p.company; (byCo[k] = byCo[k] || {}); const key = p.name + "|" + (p.url || ""); const e = byCo[k][key] || (byCo[k][key] = {...p, ctxs: []}); e.ctxs.push(p.ctx); if (p.note && !e.note.includes(p.note)) e.note = p.note; });
  const cos = Object.keys(byCo).sort((a, b) => a.localeCompare(b));
  const total = cos.reduce((n, c) => n + Object.keys(byCo[c]).length, 0);
  $("#main").innerHTML = hero("Network", "Everyone contacted or earmarked, grouped by company. Reuse these when a new role opens.", [[total, "contacts"], [cos.length, "companies"]]) +
    `<input class="search" id="nq" placeholder="Filter by name or company…" style="max-width:360px;margin-bottom:14px">
    <div class="grid2" id="netgrid">${cos.map(co => `<div class="card" data-co="${esc(co.toLowerCase())}"><h3>${esc(co)}</h3><div class="contacts">${Object.values(byCo[co]).map(p => `<div class="contact" data-p="${esc((p.name + " " + p.role).toLowerCase())}"><div><span class="nm">${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.name)}</a>` : esc(p.name)}</span> <span class="rl">${esc(p.role || "")}</span><br><span class="small ink2">${esc(p.note || "")}</span><br><span class="small muted">Re: ${esc([...new Set(p.ctxs)].join("; "))}</span></div></div>`).join("")}</div></div>`).join("")}</div>`;
  $("#nq").oninput = e => { const q = e.target.value.toLowerCase(); document.querySelectorAll("#netgrid .card").forEach(c => c.hidden = q && !c.dataset.co.includes(q) && !c.textContent.toLowerCase().includes(q)); };
}

/* ---------------- settings ---------------- */
function viewSettings() {
  const src = Object.entries(JOBS.sources || {}).sort((a, b) => (b[1].count - a[1].count) || a[0].localeCompare(b[0]));
  const okN = src.filter(s => s[1].ok).length;
  $("#main").innerHTML = hero("Settings & sources", "", []) +
    `<div class="panel"><h3>Make it your homepage</h3><p class="ink2" style="margin-top:0">Phone: open this page in Safari/Chrome → Share → <b>Add to Home Screen</b>. Computer: browser Settings → On startup / Home page → paste this address.</p>
      <div class="actions"><button class="btn" id="copyUrl2">Copy this page's link</button></div></div>
    <div class="panel"><h3>Your data</h3><p class="ink2" style="margin-top:0">Hidden jobs, saved roles and application edits live in this browser. Export a backup to move them to another device.</p>
      <div class="actions"><button class="btn" id="exp">⬇︎ Export backup</button><label class="btn">⬆︎ Import backup<input type="file" id="imp" accept="application/json" hidden></label>
      <span class="spacer"></span><button class="btn ghost" id="lockBtn">Lock</button><button class="btn ghost danger" id="reset">Reset local data</button></div></div>
    <div class="panel"><h3>How matching works</h3><p class="ink2" style="margin-top:0">Twice a day a scheduled job pulls listings from ${src.length} sources, keeps marketing &amp; operations roles that are within ~60 minutes of Jamaica Plain (or remote in the US) and pay $100k+ (or don't list pay), then scores each against the CV: title fit, overlap with experience (automotive, consumer brands, forecasting, competitive analysis, vendor management…), pay, commute and work style (hybrid gets a small boost, five-day in-person a small penalty). Work style comes from the job board's own field where there is one, otherwise from the listing text (e.g. “3 days a week in our Boston office”); “Not stated” means the listing doesn't say. Commute times are typical-weekday estimates, best of driving or the T.</p></div>
    <div class="panel"><h3>Sources · ${okN}/${src.length} responded on the last run</h3><div style="max-height:420px;overflow:auto"><table class="src"><tr><th>Source</th><th>Matches</th><th>Status</th></tr>
      ${src.map(([n, s]) => `<tr><td>${esc(n)}</td><td>${s.count}</td><td class="${s.ok ? "ok" : "bad"}">${s.ok ? "ok" : esc(s.error || "error")}</td></tr>`).join("")}</table></div></div>`;
  $("#copyUrl2").onclick = () => { navigator.clipboard.writeText(location.href.split("#")[0]); toast("Link copied"); };
  $("#exp").onclick = () => download(`job-radar-backup-${today()}.json`, JSON.stringify(state, null, 1), "application/json");
  $("#imp").onchange = async e => { try { const s = JSON.parse(await e.target.files[0].text()); if (!s.apps) throw 0; state = Object.assign(load(), s); save(); toast("Backup imported"); render(); } catch { toast("That file isn't a Job Radar backup"); } };
  $("#lockBtn").onclick = () => { localStorage.removeItem(LS_PASS); sessionStorage.removeItem(LS_PASS); location.reload(); };
  $("#reset").onclick = () => { if (confirm("Clear hidden/saved jobs and application edits on this device? (Export a backup first if unsure.)")) { localStorage.removeItem(LS); location.reload(); } };
}

/* ---------------- cover letters ---------------- */
function tagScore(tag, text) {
  const t = tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = text.match(new RegExp("\\b" + t, "gi")); return m ? Math.min(3, m.length) : 0;
}
function buildLetter(job, track) {
  const P = PROFILE, jd = (job.title + "\n" + (job.desc || "")).toLowerCase();
  const scored = P.proofPoints.map(p => ({p, s: p.tags.reduce((n, t) => n + tagScore(t, jd), 0) + (p.tracks.includes(track) ? 3 : 0) + (p.tracks[0] === track ? 1 : 0)}))
    .sort((a, b) => b.s - a.s);
  let vw = scored.filter(x => x.p.org === "vw").map(x => x.p);
  const claim = P.claimProofId;
  if (track === "marketing" && vw.some(p => p.id === claim)) vw = [vw.find(p => p.id === claim), ...vw.filter(p => p.id !== claim)];
  else vw = vw.filter(p => p.id !== claim || /advertis|claim|campaign|legal/.test(jd));
  vw = vw.slice(0, 2);
  const lmc = scored.filter(x => x.p.org === "lmc").slice(0, track === "ops" ? 2 : 1).map(x => x.p);
  const brand = P.proofPoints.find(p => p.id === P.brandProofId);
  if (track === "marketing" && brand && !lmc.includes(brand)) { lmc.unshift(brand); lmc.splice(1); }
  const auto = /automotive|vehicle|\bev\b|mobility|dealer|oem/.test(jd);
  const consumer = /consumer|brand|cpg|retail|shopper|dtc|footwear|apparel/.test(jd);
  const themes = [];
  const th = [[/forecast/, "forecasting"], [/competitive|competitor/, "competitive analysis"], [/insight|research/, "consumer insight"], [/go-to-market|gtm|launch/, "go-to-market planning"],
    [/positioning|messaging/, "positioning"], [/cross-functional/, "cross-functional coordination"], [/pricing/, "pricing"], [/vendor|agenc|partner/, "partner and vendor management"],
    [/process|operational excellence|efficien/, "process improvement"], [/assortment|merchandis|inventory/, "assortment and inventory planning"], [/executive|leadership/, "executive communication"], [/brand/, "brand building"]];
  th.forEach(([rx, l]) => rx.test(jd) && themes.length < 3 && themes.push(l));
  const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  const H = P.hooks || {};
  const hook = auto && H.auto ? H.auto : track === "marketing" ? (H.marketing || "").replace("{consumer}", consumer ? (H.marketingConsumer || "") : "") : (H.ops || "");
  const date = new Date().toLocaleDateString(undefined, {year: "numeric", month: "long", day: "numeric"});
  return `${date}

Hiring Team
${job.company}

Re: ${job.title}

Dear Hiring Team,

I’m excited to apply for the ${job.title} position at ${job.company}. ${hook}

${vw.map(p => p.text).join(" ")}

${lmc.map(p => p.text).join(" ")}

${themes.length ? `The role’s emphasis on ${list(themes)} lines up closely with that experience. ` : ""}[Add one sentence on why ${job.company} specifically — a product, campaign or priority that genuinely interests you.]

I’d welcome the chance to talk about how I could contribute to ${job.company}. Thank you for your time and consideration.

Sincerely,
${P.name}
${P.phone} · ${P.email}`;
}
function aiPrompt(job, letter) {
  const P = PROFILE;
  const cv = P.roles.map(r => `${r.title}, ${r.company} (${r.dates})`).join("; ");
  let p = `Please polish this cover letter for the ${job.title} role at ${job.company}. Keep every claim truthful to the résumé facts below (do not invent metrics), keep it under 350 words, warm and specific, and replace the bracketed placeholder with a genuine reason to want ${job.company} based on the job description.

Résumé: ${cv}. ${P.education}. Skills: ${P.skills.join(", ")}.

Job description (excerpt):
${(job.desc || "").slice(0, 2500)}

Draft:
${letter}`;
  return p.slice(0, 7000);
}
function openLetter(job) {
  let track = job.track === "ops" ? "ops" : "marketing";
  const draw = () => {
    const letter = buildLetter(job, track);
    openModal(`<h2>Cover letter</h2><p class="muted" style="margin:0 0 12px">${esc(job.title)} · ${esc(job.company)} — tailored from the CV. Edit freely, then copy or download.</p>
      <div class="actions" style="margin:0 0 10px"><div class="seg" id="ltrack" style="width:auto"><button data-v="marketing" class="${track === "marketing" ? "on" : ""}">Marketing angle</button><button data-v="ops" class="${track === "ops" ? "on" : ""}">Operations angle</button></div></div>
      <textarea class="letter" id="letter">${esc(letter)}</textarea>
      <div class="actions"><button class="btn primary" id="lcopy">Copy</button><button class="btn" id="ldoc">⬇︎ Word (.doc)</button><button class="btn" id="lprint">Print / PDF</button>
        <span class="spacer"></span><button class="btn" id="lgpt">Polish in ChatGPT ↗</button><button class="btn" id="lclaude">Polish in Claude ↗</button></div>
      <p class="small muted">The “Polish” buttons open a new chat pre-filled with this draft, the job description and CV facts.</p>`);
    $("#ltrack").onclick = e => { const b = e.target.closest("button"); if (b) { track = b.dataset.v; draw(); } };
    const text = () => $("#letter").value;
    $("#lcopy").onclick = () => { navigator.clipboard.writeText(text()); toast("Copied to clipboard"); };
    $("#ldoc").onclick = () => download(`Cover Letter - ${job.company} - ${job.title}.doc`.replace(/[\\/:*?"<>|]/g, ""),
      `<html><head><meta charset="utf-8"></head><body style="font-family:Calibri,Arial;font-size:11pt;line-height:1.4">${esc(text()).split("\n\n").map(p => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("")}</body></html>`, "application/msword");
    $("#lprint").onclick = () => { const w = window.open("", "_blank"); w.document.write(`<html><head><title>Cover letter</title></head><body style="font-family:Georgia,serif;font-size:12pt;line-height:1.55;max-width:640px;margin:48px auto;white-space:pre-wrap">${esc(text())}</body></html>`); w.document.close(); w.focus(); w.print(); };
    $("#lgpt").onclick = () => window.open("https://chatgpt.com/?q=" + encodeURIComponent(aiPrompt(job, text())), "_blank", "noopener");
    $("#lclaude").onclick = () => window.open("https://claude.ai/new?q=" + encodeURIComponent(aiPrompt(job, text())), "_blank", "noopener");
  };
  draw();
}

/* ---------------- utils ---------------- */
function openModal(html) { $("#modalBody").innerHTML = html; $("#modal").hidden = false; document.body.style.overflow = "hidden"; }
function closeModal() { $("#modal").hidden = true; document.body.style.overflow = ""; }
$("#modalX").onclick = closeModal;
$("#modal").onclick = e => { if (e.target.id === "modal") closeModal(); };
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });
let toastTimer;
function toast(msg, undo) {
  const t = $("#toast"); t.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button>Undo</button>` : ""}`; t.hidden = false;
  if (undo) t.querySelector("button").onclick = () => { undo(); t.hidden = true; };
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, 5000);
}
function download(name, data, type) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], {type})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
boot();
})();
