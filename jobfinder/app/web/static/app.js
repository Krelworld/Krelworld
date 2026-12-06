"use strict";
/* Job Finder single-page UI. All server data is treated as untrusted: every value is escaped before it reaches the DOM,
   and only http(s) links are rendered (opened with rel="noopener noreferrer"). */

const $ = (sel, el = document) => el.querySelector(sel);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = (u) => (typeof u === "string" && /^https?:\/\//i.test(u) ? u : null);
const link = (u, text, cls = "") => { const s = safeUrl(u); return s ? `<a class="${cls}" href="${esc(s)}" target="_blank" rel="noopener noreferrer">${text}</a>` : ""; };
const money = (v) => (v || v === 0 ? "$" + Math.round(v).toLocaleString("en-US") : "");
const fmtDate = (d) => { if (!d) return ""; const x = new Date(d.length === 10 ? d + "T12:00:00" : d); return isNaN(x) ? esc(d) : x.toLocaleDateString("en-US", { month: "short", day: "numeric", year: x.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined }); };
const fmtTime = (d) => { if (!d) return ""; const x = new Date(d); return isNaN(x) ? "" : x.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); };
const daysUntil = (d) => (d ? Math.round((new Date(d + "T23:59:00") - new Date()) / 86400000) : null);

async function api(method, url, body) {
  const opt = { method, credentials: "same-origin", headers: { "X-Requested-With": "jobfinder" } };
  if (body !== undefined) { opt.headers["Content-Type"] = "application/json"; opt.body = JSON.stringify(body); }
  const r = await fetch(url, opt);
  if (r.status === 401) { location.href = "/login"; throw new Error("signed out"); }
  const ct = r.headers.get("content-type") || "";
  const data = ct.includes("json") ? await r.json() : await r.text();
  if (!r.ok) throw new Error((data && data.error) || `Request failed (${r.status})`);
  return data;
}

function toast(msg, undo) {
  const old = $(".toast"); if (old) old.remove();
  const t = document.createElement("div");
  t.className = "toast";
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button">Undo</button>' : ""}`;
  document.body.appendChild(t);
  if (undo) t.querySelector("button").onclick = async () => { t.remove(); await undo(); };
  setTimeout(() => t.remove(), undo ? 8000 : 4000);
}

/* ---------------------------------------------------------------- state & navigation */
const NAV = [
  ["best", "Best Matches"], ["new", "New Vacancies"], ["all", "All Suitable"], ["saved", "Saved Jobs"], ["applied", "Applied Jobs"],
  ["hidden", "Hidden Jobs"], ["sep"], ["salary_unconfirmed", "Salary Unconfirmed"], ["conditional", "Conditional Salary"],
  ["stretch", "Stretch Opportunities"], ["remote", "Remote"], ["reposted", "Reposted"], ["sep"],
  ["employers", "Employer Directory"], ["settings", "Settings"], ["health", "Source Health & Coverage"],
];
const VIEW_HELP = {
  best: "Strongest current matches (score 70+, salary within or consistent with $60k–$95k).",
  new: "Suitable vacancies discovered in the last 7 days that you have not opened yet.",
  all: "Every vacancy scoring 50+ that passes the salary and distance rules.",
  saved: "Your shortlist.", hidden: "Jobs you hid. Restore any of them here.",
  salary_unconfirmed: "Relevant vacancies whose salary is not published and could not be inferred from an official pay scale.",
  conditional: "Ranges that start below $60k but extend into the target range – the offer would need to be at or above $60k.",
  stretch: "Worth a look but with a noticeable gap (score 50–59, or more senior than the current level).",
  remote: "Fully remote positions (listed separately from the 25–30 mile local search).",
  reposted: "Vacancies that look substantially identical to one already applied for – check whether it is a repost before reapplying.",
};
const SECTORS = { higher_ed: "Higher education", k12: "K-12 education", government: "Government", nonprofit: "Nonprofit", healthcare: "Healthcare admin", healthcare_admin: "Healthcare admin", other: "Other" };
const SAL_STATUS = { advertised: ["Advertised", "good"], pay_scale: ["Official pay scale", "good"], estimated: ["Estimated", "warn"], unknown: ["Not stated", "bad"] };
const ARR = { on_site: "On-site", hybrid: "Hybrid", remote: "Remote" };
const state = { view: "best", sort: "score", filters: {}, q: "", showFilters: false, stats: null, settings: null, hideReasons: null, polling: null };

function renderNav() {
  const c = (state.stats && state.stats.counts) || {};
  $("#nav").innerHTML = NAV.map(([k, label]) => k === "sep" ? '<li class="sep"></li>' :
    `<li><button data-view="${k}" class="${state.view === k ? "active" : ""}"><span>${esc(label)}</span>${c[k] !== undefined ? `<span class="count">${c[k]}</span>` : ""}</button></li>`).join("")
    + '<li class="sep show-mobile"></li><li class="show-mobile"><button id="nav-logout"><span>Sign out</span></button></li>';
  $("#nav-logout").onclick = () => $("#logout-btn").onclick();
  $("#nav").querySelectorAll("button[data-view]").forEach((b) => (b.onclick = () => go(b.dataset.view)));
}

function go(view) {
  state.view = view;
  location.hash = view;
  $("#sidebar").classList.remove("open");
  $("#view-title").textContent = (NAV.find((n) => n[0] === view) || [, "Job Finder"])[1];
  renderNav();
  render();
  window.scrollTo(0, 0);
}

/* ---------------------------------------------------------------- stats / refresh */
async function loadStats() {
  try { state.stats = await api("GET", "/api/stats"); } catch (e) { return; }
  const s = state.stats;
  const last = s.last_refresh;
  $("#last-refresh").textContent = last ? `Last refresh ${fmtTime(last.finished_at || last.started_at)}` : "Not refreshed yet";
  const tiles = [
    ["Active suitable vacancies", s.active, "all"], ["New (unseen)", s.new, "new"], ["Exceptional matches (90+)", s.exceptional, "best"],
    ["Closing within 7 days", s.closing_soon, "closing"], ["Applications tracked", s.applied_total, "applied"],
    ["Last refresh", last ? fmtTime(last.finished_at || last.started_at) : "—", "health"],
  ];
  $("#stats").innerHTML = tiles.map(([l, v, t]) => `<div class="stat clickable" data-t="${t}"><div class="v">${esc(v)}</div><div class="l">${esc(l)}</div></div>`).join("");
  $("#stats").querySelectorAll(".stat").forEach((el) => (el.onclick = () => {
    if (el.dataset.t === "closing") { state.filters = { deadline_days: 7 }; state.showFilters = true; go("all"); } else go(el.dataset.t);
  }));
  const b = [];
  if (s.profile_is_example) b.push('<div class="banner">The example profile is loaded. Add the private profile file (see docs/INSTALL.md) so scoring and letters use the real CV.</div>');
  $("#banners").innerHTML = b.join("");
  const running = s.running;
  const btn = $("#refresh-btn");
  if (running) {
    const p = running.progress || {};
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span> ${p.step === "sources" ? `Checking ${p.done}/${p.total}` : esc(p.step || "Refreshing")}…`;
    if (!state.polling) state.polling = setInterval(loadStats, 5000);
  } else {
    btn.disabled = false; btn.textContent = "Refresh now";
    if (state.polling) { clearInterval(state.polling); state.polling = null; render(); }
  }
  renderNav();
}

$("#refresh-btn").onclick = async () => {
  try { const r = await api("POST", "/api/refresh", {}); toast(r.message); } catch (e) { toast(e.message); }
  setTimeout(loadStats, 800);
};
$("#logout-btn").onclick = async () => { await api("POST", "/api/logout", {}); location.href = "/login"; };
$("#menu-btn").onclick = () => $("#sidebar").classList.toggle("open");

/* ---------------------------------------------------------------- job list */
const JOB_VIEWS = ["best", "new", "all", "saved", "hidden", "salary_unconfirmed", "conditional", "stretch", "remote", "reposted"];

function render() {
  if (JOB_VIEWS.includes(state.view)) return renderJobs();
  if (state.view === "applied") return renderApplied();
  if (state.view === "employers") return renderEmployers();
  if (state.view === "settings") return renderSettings();
  if (state.view === "health") return renderHealth();
}

function filterBar() {
  const f = state.filters;
  const opt = (name, pairs) => `<select name="${name}"><option value="">Any</option>${pairs.map(([v, l]) => `<option value="${esc(v)}" ${String(f[name] ?? "") === String(v) ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
  return `
  <div class="toolbar">
    <input type="search" id="q" placeholder="Search title, employer or description" value="${esc(state.q)}">
    <select id="sort" aria-label="Sort">
      ${[["score", "Best match"], ["newest", "Newest"], ["salary", "Highest salary"], ["commute", "Shortest commute"], ["deadline", "Earliest deadline"]]
        .map(([v, l]) => `<option value="${v}" ${state.sort === v ? "selected" : ""}>Sort: ${l}</option>`).join("")}
    </select>
    <button class="btn ${state.showFilters ? "on" : ""}" id="toggle-filters">Filters${Object.keys(f).length ? ` (${Object.keys(f).length})` : ""}</button>
  </div>
  <form class="filters ${state.showFilters ? "" : "hidden"}" id="filters">
    <label>Minimum score<input type="number" name="min_score" min="0" max="100" step="5" value="${esc(f.min_score ?? "")}"></label>
    <label>Salary at least ($/yr)<input type="number" name="salary_min" step="5000" value="${esc(f.salary_min ?? "")}"></label>
    <label>Within miles<input type="number" name="max_distance" step="5" value="${esc(f.max_distance ?? "")}"></label>
    <label>Employer<input type="text" name="employer" value="${esc(f.employer ?? "")}"></label>
    <label>Sector${opt("sector", Object.entries(SECTORS).filter(([k]) => k !== "healthcare"))}</label>
    <label>Posted within${opt("posted_days", [[1, "1 day"], [3, "3 days"], [7, "7 days"], [14, "14 days"], [30, "30 days"]])}</label>
    <label>Deadline within${opt("deadline_days", [[3, "3 days"], [7, "7 days"], [14, "14 days"], [30, "30 days"]])}</label>
    <label>Work arrangement${opt("arrangement", [["on_site", "On-site"], ["hybrid", "Hybrid"], ["remote", "Remote"]])}</label>
    <label>Employment type${opt("employment", [["full_time", "Full-time"], ["part_time", "Part-time"], ["temporary", "Temporary"]])}</label>
    <label>Salary verification${opt("salary_status", [["advertised", "Advertised"], ["pay_scale", "Official pay scale"], ["estimated", "Estimated"], ["unknown", "Not stated"]])}</label>
    <label>Saved${opt("saved", [["yes", "Saved only"], ["no", "Not saved"]])}</label>
    <div class="actions"><button class="btn primary" type="submit">Apply</button><button class="btn" type="button" id="clear-filters">Clear</button></div>
  </form>`;
}

async function renderJobs() {
  const c = $("#content");
  c.innerHTML = filterBar() + `<p class="muted small">${esc(VIEW_HELP[state.view] || "")}</p><div class="cards" id="cards"><div class="empty">Loading…</div></div>`;
  let t;
  $("#q").oninput = (e) => { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value; loadJobs(); }, 350); };
  $("#sort").onchange = (e) => { state.sort = e.target.value; loadJobs(); };
  $("#toggle-filters").onclick = () => { state.showFilters = !state.showFilters; $("#filters").classList.toggle("hidden"); $("#toggle-filters").classList.toggle("on"); };
  $("#filters").onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target); state.filters = {};
    for (const [k, v] of fd.entries()) if (v !== "") state.filters[k] = v;
    renderJobs();
  };
  $("#clear-filters").onclick = () => { state.filters = {}; renderJobs(); };
  await loadJobs();
}

async function loadJobs() {
  const p = new URLSearchParams({ view: state.view, sort: state.sort, q: state.q, ...state.filters });
  let data;
  try { data = await api("GET", "/api/jobs?" + p.toString()); } catch (e) { $("#cards").innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  const el = $("#cards");
  if (!data.jobs.length) {
    el.innerHTML = `<div class="empty">No vacancies here${Object.keys(state.filters).length || state.q ? " with these filters" : " yet"}.${state.stats && !state.stats.last_refresh ? "<br>Run the first refresh with “Refresh now”." : ""}</div>`;
    return;
  }
  el.innerHTML = `<div class="muted small">${data.total} vacanc${data.total === 1 ? "y" : "ies"}</div>` + data.jobs.map(card).join("");
  el.querySelectorAll("[data-act]").forEach((b) => (b.onclick = () => act(b.dataset.act, Number(b.dataset.id), b)));
}

function scoreBadge(j) {
  const s = j.score ?? 0;
  const cls = s >= 90 ? "c90" : s >= 80 ? "c80" : s >= 70 ? "c70" : s >= 60 ? "c60" : s >= 50 ? "c50" : "c0";
  return `<div class="score ${cls}" title="Suitability score">${Math.round(s)}<small>${esc(j.classification || "")}</small></div>`;
}

function salaryChips(j) {
  const st = SAL_STATUS[j.salary_status] || SAL_STATUS.unknown;
  let range = "";
  if (j.salary_annual_min || j.salary_annual_max) {
    range = j.salary_annual_min && j.salary_annual_max && Math.round(j.salary_annual_min) !== Math.round(j.salary_annual_max)
      ? `${money(j.salary_annual_min)}–${money(j.salary_annual_max)}` : money(j.salary_annual_min || j.salary_annual_max);
    if (j.salary_period === "hour" && j.salary_min) range += ` (${money(j.salary_min)}/hr${j.hours_per_week ? ` × ${j.hours_per_week}h` : ""})`;
  }
  const tip = esc(j.salary_note || j.salary_text || "");
  return `<span class="chip" title="${tip}">${range ? esc(range) : "Salary not stated"}</span><span class="chip ${st[1]}" title="${tip}">${st[0]}</span>`;
}

function card(j) {
  const flags = j.flags || [];
  const dl = daysUntil(j.deadline);
  const loc = [j.city, j.state].filter(Boolean).join(", ") || j.location_raw || "Location not stated";
  const dist = j.work_arrangement === "remote" ? "Remote" : j.distance_miles != null ? `${Math.round(j.distance_miles)} mi` : "";
  const drive = j.drive_minutes ? ` · ~${Math.round(j.drive_minutes)} min drive${j.drive_source === "estimate" ? " (est.)" : ""}` : "";
  const reasons = (j.reasons || []).slice(0, 3), gaps = (j.gaps || []).slice(0, 3);
  const srcs = [...new Set((j.sources || []).map((s) => s.name).filter(Boolean))];
  const applyUrl = j.apply_url || j.canonical_url;
  const verif = j.verification_status === "suspected_expired" ? '<span class="chip warn">May have closed</span>' : j.verification_status === "expired" ? '<span class="chip bad">Closed</span>' : j.verification_status === "verify_failed" ? '<span class="chip warn">Could not re-check</span>' : "";
  return `<article class="card">
    <div class="card-head">
      <div class="t">
        <h3 class="card-title" data-act="details" data-id="${j.id}">${esc(j.title)}</h3>
        <div class="card-sub">${esc(j.employer_name || "Employer not stated")} · ${esc(loc)}</div>
      </div>
      ${scoreBadge(j)}
    </div>
    <div class="chips">
      ${salaryChips(j)}
      ${dist ? `<span class="chip">${esc(dist + drive)}</span>` : ""}
      ${j.sector ? `<span class="chip info">${esc(SECTORS[j.sector] || j.sector)}</span>` : ""}
      <span class="chip">${flags.includes("part_time") ? "Part-time" : flags.includes("temporary") ? "Temporary" : esc(j.employment_type || "Full-time (assumed)")}</span>
      <span class="chip">${esc(ARR[j.work_arrangement] || "On-site")}</span>
      ${j.saved ? '<span class="chip good">Saved</span>' : ""}
      ${j.eligibility === "reposted" ? '<span class="chip warn">Possible repost</span>' : ""}
      ${verif}
    </div>
    <div class="dates">
      ${j.date_posted ? `<span>Posted ${fmtDate(j.date_posted)}</span>` : ""}
      <span>Found ${fmtDate(j.first_seen_at)}</span>
      ${j.deadline ? `<span class="${dl !== null && dl <= 7 ? "nowrap" : ""}" style="${dl !== null && dl <= 7 ? "color:var(--bad);font-weight:600" : ""}">Deadline ${fmtDate(j.deadline)}${dl !== null && dl >= 0 && dl <= 14 ? ` (${dl} day${dl === 1 ? "" : "s"})` : ""}</span>` : ""}
      ${j.last_verified_at ? `<span>Verified ${fmtDate(j.last_verified_at)}</span>` : ""}
    </div>
    ${j.summary ? `<div class="summary">${esc(j.summary)}</div>` : ""}
    <div class="why">
      <div class="pos"><h4>Why it fits</h4><ul>${reasons.map((r) => `<li>${esc(r)}</li>`).join("") || "<li class='muted'>—</li>"}</ul></div>
      <div class="neg"><h4>Possible gaps</h4><ul>${gaps.map((r) => `<li>${esc(r)}</li>`).join("") || "<li class='muted'>None identified</li>"}</ul></div>
    </div>
    <div class="card-foot">Source: ${esc(srcs.join(", ") || "—")}</div>
    <div class="card-actions">
      ${applyUrl ? link(applyUrl, "View job / Apply ↗", "btn primary") : ""}
      <button class="btn" data-act="letter" data-id="${j.id}">Cover letter</button>
      <button class="btn ${j.saved ? "on" : ""}" data-act="save" data-id="${j.id}">${j.saved ? "Saved ✓" : "Save"}</button>
      ${state.view === "hidden" ? `<button class="btn" data-act="unhide" data-id="${j.id}">Restore</button>` :
        `<button class="btn" data-act="applied" data-id="${j.id}">Mark as applied</button><button class="btn" data-act="hide" data-id="${j.id}">Hide</button>`}
      <button class="btn" data-act="details" data-id="${j.id}">Details</button>
    </div>
  </article>`;
}

async function act(action, id, btn) {
  try {
    if (action === "details") return openDetails(id);
    if (action === "letter") return openLetter(id);
    if (action === "save") {
      const on = !btn.classList.contains("on");
      await api("POST", `/api/jobs/${id}/save`, { saved: on });
      toast(on ? "Saved to shortlist" : "Removed from shortlist", async () => { await api("POST", `/api/jobs/${id}/save`, { saved: !on }); refreshView(); });
    } else if (action === "hide") {
      return openHide(id);
    } else if (action === "unhide") {
      await api("POST", `/api/jobs/${id}/unhide`); toast("Restored to results");
    } else if (action === "applied") {
      return openApplied(id);
    }
    refreshView();
  } catch (e) { toast(e.message); }
}

function refreshView() { loadStats(); if (JOB_VIEWS.includes(state.view)) loadJobs(); else render(); }

/* ---------------------------------------------------------------- overlays */
function closeLayer() { $("#layer").innerHTML = ""; document.body.style.overflow = ""; }
function openLayer(html, cls = "modal") {
  $("#layer").innerHTML = `<div class="overlay"></div><div class="${cls}" role="dialog" aria-modal="true">${html}</div>`;
  $("#layer .overlay").onclick = closeLayer;
  document.body.style.overflow = "hidden";
  return $("#layer ." + cls.split(" ")[0]);
}
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeLayer(); });

async function openHide(id) {
  if (!state.hideReasons) { const s = await api("GET", "/api/settings"); state.hideReasons = s.hide_reasons; }
  const m = openLayer(`<h3>Hide this job</h3><p class="muted small">Optional: tell the finder why, so it can learn (one hide only nudges similar jobs slightly).</p>
    <form id="hide-form"><div class="radio-list">${Object.entries(state.hideReasons).map(([k, l]) => `<label><input type="radio" name="reason" value="${k}"> ${esc(l)}</label>`).join("")}</div>
    <input type="text" name="note" placeholder="Note (optional)" style="width:100%;margin-top:.5rem">
    <div class="row"><button type="button" class="btn" id="cancel">Cancel</button><button class="btn primary">Hide job</button></div></form>`);
  $("#cancel", m).onclick = closeLayer;
  $("#hide-form", m).onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    await api("POST", `/api/jobs/${id}/hide`, { reason: fd.get("reason"), note: fd.get("note") });
    closeLayer();
    toast("Job hidden", async () => { await api("POST", `/api/jobs/${id}/unhide`); refreshView(); });
    refreshView();
  };
}

function openApplied(id) {
  const today = new Date().toISOString().slice(0, 10);
  const m = openLayer(`<h3>Mark as applied</h3><p class="muted small">The job moves to Applied Jobs and is permanently excluded from results (it can be restored). A copy of the description is kept.</p>
    <form id="ap-form" class="form-grid"><label>Date applied<input type="date" name="applied_at" value="${today}"></label>
    <label style="grid-column:1/-1">Notes<textarea name="notes" rows="3"></textarea></label></form>
    <div class="row"><button class="btn" id="cancel">Cancel</button><button class="btn primary" id="ok">Mark as applied</button></div>`);
  $("#cancel", m).onclick = closeLayer;
  $("#ok", m).onclick = async () => {
    const fd = new FormData($("#ap-form", m));
    await api("POST", `/api/jobs/${id}/apply`, { applied_at: fd.get("applied_at"), notes: fd.get("notes") });
    closeLayer();
    toast("Moved to Applied Jobs", async () => { await api("POST", `/api/jobs/${id}/undo`); refreshView(); });
    refreshView();
  };
}

async function openDetails(id) {
  const d = openLayer(`<div class="drawer-head"><div class="t">Loading…</div><button class="btn" id="x">Close</button></div>`, "drawer");
  $("#x", d).onclick = closeLayer;
  let j;
  try { j = await api("GET", `/api/jobs/${id}`); } catch (e) { $(".t", d).textContent = e.message; return; }
  const b = j.score_breakdown || {}, sub = b.sub || {}, w = b.weights || {};
  const bars = ["experience", "trajectory", "qualifications", "salary", "geography"].map((k) =>
    `<span>${k[0].toUpperCase() + k.slice(1)} <span class="muted small">(${w[k] ?? ""}%)</span></span><div class="bar"><i style="width:${Math.max(0, Math.min(100, sub[k] || 0))}%"></i></div><span>${Math.round(sub[k] || 0)}</span>`).join("");
  const q = j.qualifications || {};
  const kr = (j.ai_eval && j.ai_eval.key_requirements) || [];
  const AS = { met: ["Met", "good"], transferable: ["Transferable", "info"], learnable_on_job: ["Learnable on the job", "info"], gap: ["Gap", "warn"], barrier: ["Genuine barrier", "bad"] };
  const reqHtml = kr.length ? kr.map((r) => `<div class="req"><div><b>${esc(r.requirement)}</b> <span class="muted small">(${esc(r.type)})</span><div class="small muted">${esc(r.evidence)}</div></div><span class="chip ${(AS[r.assessment] || ["", ""])[1]}">${esc((AS[r.assessment] || [r.assessment])[0])}</span></div>`).join("")
    : `<div class="small">${q.required_barriers && q.required_barriers.length ? `<p><b>Mandatory requirements not shown on the CV:</b> ${esc(q.required_barriers.join(", "))}</p>` : ""}
       ${q.preferred_barriers && q.preferred_barriers.length ? `<p><b>Preferred (not essential):</b> ${esc(q.preferred_barriers.join(", "))}</p>` : ""}
       ${(q.years || []).length ? `<p><b>Experience asked:</b> ${q.years.map((y) => esc(`${y.years}+ years ${y.context}${y.preferred ? " (preferred)" : ""}`)).join("; ")}</p>` : ""}
       ${q.degree ? `<p><b>Degree:</b> ${esc(q.degree)}${state.degree ? ` – CV: ${esc(state.degree)}` : ""}.</p>` : ""}
       <p class="muted">Detailed requirement-by-requirement analysis appears when AI evaluation is enabled.</p></div>`;
  const app = j.application;
  const statuses = [["new", "New"], ["viewed", "Viewed"], ["saved", "Saved"], ["preparing", "Preparing application"], ["applied", "Applied"], ["interview_scheduled", "Interview scheduled"], ["awaiting_response", "Awaiting response"], ["rejected", "Rejected"], ["offer", "Offer received"], ["withdrawn", "Withdrawn"], ["not_interested", "Not interested"], ["expired", "Expired"]];
  d.innerHTML = `<div class="drawer-head"><div class="t"><h2>${esc(j.title)}</h2><div class="muted">${esc(j.employer_name || "")} · ${esc([j.city, j.state].filter(Boolean).join(", ") || j.location_raw || "")}</div></div>${scoreBadge(j)}<button class="btn" id="x">Close</button></div>
  <div class="drawer-body">
    <div class="chips">${salaryChips(j)}${j.distance_miles != null ? `<span class="chip">${Math.round(j.distance_miles)} mi straight-line${j.drive_miles ? ` · ${Math.round(j.drive_miles)} mi / ~${Math.round(j.drive_minutes)} min drive${j.drive_source === "estimate" ? " (estimate)" : ""}` : ""}</span>` : ""}<span class="chip">${esc(ARR[j.work_arrangement] || "On-site")}</span></div>
    ${j.salary_note ? `<p class="small muted">Salary: ${esc(j.salary_note)}${j.salary_text ? ` — listing says “${esc(j.salary_text)}”` : ""}</p>` : j.salary_text ? `<p class="small muted">Listing says “${esc(j.salary_text)}”</p>` : ""}
    ${j.excluded_by_application ? `<div class="banner">Matches a previous application: ${esc(j.excluded_by_application.title)} at ${esc(j.excluded_by_application.employer)}.</div>` : ""}
    ${j.reposted_of_application ? `<div class="banner">Looks like a repost of a job already applied for (${esc(j.reposted_of_application.title)}, ${esc(j.reposted_of_application.employer)}${j.reposted_of_application.applied_at ? `, applied ${fmtDate(j.reposted_of_application.applied_at)}` : ""}).</div>` : ""}
    <div class="card-actions" style="border:0;padding-top:0">
      ${link(j.apply_url || j.canonical_url, "View job / Apply ↗", "btn primary")}
      <button class="btn" id="d-letter">Cover letter</button>
      <label class="small muted" style="display:flex;align-items:center;gap:.4rem">Status <select id="d-status">${statuses.map(([v, l]) => `<option value="${v}" ${(j.user_status || "new") === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      <button class="btn" id="d-undo" title="Undo the most recent status change">Undo last change</button>
    </div>
    <div class="section"><h3>Suitability assessment</h3>
      <div class="bars">${bars}</div>
      <p class="small muted">Weighted base ${Math.round(b.base || 0)}${b.learned ? ` · learned preference ${b.learned > 0 ? "+" : ""}${b.learned}` : ""}${b.penalty ? ` · part-time/temporary −${b.penalty}` : ""} · ${b.ai ? "AI-assisted evaluation" : "rule-based evaluation"}</p>
      <div class="why"><div class="pos"><h4>Why it fits</h4><ul>${(j.reasons || []).map((r) => `<li>${esc(r)}</li>`).join("")}</ul></div>
      <div class="neg"><h4>Possible gaps</h4><ul>${(j.gaps || []).map((r) => `<li>${esc(r)}</li>`).join("") || "<li>None identified</li>"}</ul></div></div>
    </div>
    <div class="section"><h3>Qualifications analysis</h3>${reqHtml}</div>
    ${app ? `<div class="section"><h3>Application</h3>
      <div class="form-grid" id="app-form">
        <label>Applied on<input type="date" name="applied_at" value="${esc((app.applied_at || "").slice(0, 10))}"></label>
        <label>Interview date<input type="date" name="interview_at" value="${esc((app.interview_at || "").slice(0, 10))}"></label>
        <label>Follow up on<input type="date" name="follow_up_at" value="${esc((app.follow_up_at || "").slice(0, 10))}"></label>
        <label style="grid-column:1/-1">Notes<textarea name="notes" rows="3">${esc(app.notes || "")}</textarea></label>
      </div><div class="row" style="display:flex;gap:.5rem;margin-top:.5rem"><button class="btn primary" id="app-save">Save application details</button><button class="btn danger" id="app-restore">Undo “applied” (restore to results)</button></div></div>` : ""}
    <div class="section"><h3>Job description</h3><div class="desc">${esc(j.description || "The source provided no description. Open the original listing for details.")}</div></div>
    <div class="section"><h3>Sources &amp; verification</h3>
      <table class="grid"><tr><th>Source</th><th>First seen</th><th>Last seen</th><th></th></tr>
      ${(j.sources || []).map((s) => `<tr><td>${esc(s.name || s.source_key)}</td><td>${fmtDate(s.first_seen_at)}</td><td>${fmtDate(s.last_seen_at)}</td><td>${link(s.url, "Open ↗")}</td></tr>`).join("")}</table>
      <p class="small muted">Status: ${esc(j.verification_status)}${j.last_verified_at ? `, last verified ${fmtTime(j.last_verified_at)}` : ""}. Requisition: ${esc(j.requisition_id || "—")}.</p>
    </div>
    ${(j.letters || []).length ? `<div class="section"><h3>Cover letter drafts</h3>${j.letters.map((l) => `<div class="small">Version ${l.version} · ${fmtTime(l.created_at)} · ${l.method === "ai" ? "AI" : "template"}${l.saved ? " · saved" : ""} <button class="btn sm" data-letter="${l.id}">Open</button></div>`).join("")}</div>` : ""}
    ${(j.history || []).length ? `<div class="section"><h3>History</h3>${j.history.map((h) => `<div class="small muted">${fmtTime(h.at)}: ${esc(h.old_status)} → ${esc(h.new_status)}${h.note ? ` (${esc(h.note)})` : ""}</div>`).join("")}</div>` : ""}
  </div>`;
  $("#x", d).onclick = () => { closeLayer(); refreshView(); };
  $("#d-letter", d).onclick = () => openLetter(id);
  d.querySelectorAll("[data-letter]").forEach((b) => (b.onclick = () => openLetter(id, Number(b.dataset.letter))));
  $("#d-status", d).onchange = async (e) => { try { await api("POST", `/api/jobs/${id}/status`, { status: e.target.value }); toast("Status updated"); openDetails(id); } catch (er) { toast(er.message); } };
  $("#d-undo", d).onclick = async () => { try { const r = await api("POST", `/api/jobs/${id}/undo`); toast(`Restored status: ${r.status}`); openDetails(id); } catch (er) { toast(er.message); } };
  if (app) {
    $("#app-save", d).onclick = async () => {
      const body = {}; d.querySelectorAll("#app-form [name]").forEach((el) => (body[el.name] = el.value || null));
      await api("PATCH", `/api/applications/${app.id}`, body); toast("Saved");
    };
    $("#app-restore", d).onclick = async () => { await api("POST", `/api/applications/${app.id}/restore`); toast("Restored to results"); openDetails(id); };
  }
}

/* ---------------------------------------------------------------- cover letter editor */
async function openLetter(jobId, letterId) {
  const m = openLayer(`<h3>Cover letter</h3><div id="lt-body"><p class="muted">${letterId ? "Loading…" : "Writing a tailored letter… this usually takes 20–60 seconds."}</p></div>`, "modal wide");
  let letter;
  try {
    letter = letterId ? await api("GET", `/api/letters/${letterId}`) : await api("POST", `/api/jobs/${jobId}/letters`, { mode: "generate" });
  } catch (e) { $("#lt-body", m).innerHTML = `<p class="err">${esc(e.message)}</p><div class="row"><button class="btn" id="cl">Close</button></div>`; $("#cl", m).onclick = closeLayer; return; }
  showLetter(m, jobId, letter);
}

function showLetter(m, jobId, letter) {
  const meta = letter.meta || {};
  $("#lt-body", m).innerHTML = `
    ${letter.method !== "ai" ? `<div class="banner info">Template draft${meta.fallback_reason ? ` (${esc(meta.fallback_reason)})` : ""}. It reuses the candidate's own paragraphs; add an Anthropic API key in Settings for fully tailored letters.</div>` : ""}
    ${(letter.warnings || []).length ? `<div class="warnings"><b>Please check before sending:</b><ul>${letter.warnings.map((w) => `<li>${esc(w)}</li>`).join("")}</ul></div>` : ""}
    ${(meta.requirements_addressed || []).length ? `<p class="small muted">Addresses: ${meta.requirements_addressed.map(esc).join(" · ")}</p>` : ""}
    <textarea class="letter-edit" id="lt-text" spellcheck="true">${esc(letter.body)}</textarea>
    ${(meta.notes || []).length ? `<p class="small muted">Notes: ${meta.notes.map(esc).join(" ")}</p>` : ""}
    <div class="letter-tools">
      <button class="btn" data-mode="regenerate">Regenerate</button>
      <button class="btn" data-mode="shorter">Make shorter</button>
      <button class="btn" data-mode="formal">More formal</button>
      <button class="btn" data-mode="original">Closer to the original letter</button>
      <button class="btn" data-mode="emphasize">Emphasize…</button>
    </div>
    <div style="display:flex;gap:.5rem;flex-wrap:wrap"><input type="text" id="lt-instr" placeholder="Additional instructions for the next version (optional)" style="flex:1;min-width:220px"><input type="text" id="lt-emph" placeholder="Skill/experience to emphasize" style="flex:1;min-width:180px"></div>
    <div class="row">
      <span class="muted small" style="margin-right:auto">Version ${letter.version}${letter.saved ? " · saved" : ""}. Nothing is sent anywhere – copy or download it and submit it yourself.</span>
      <button class="btn" id="lt-copy">Copy</button>
      <a class="btn" href="/api/letters/${letter.id}/export?fmt=pdf">PDF</a>
      <a class="btn" href="/api/letters/${letter.id}/export?fmt=docx">Word</a>
      <button class="btn primary" id="lt-save">Save draft</button>
      <button class="btn" id="lt-close">Close</button>
    </div>`;
  $("#lt-close", m).onclick = closeLayer;
  $("#lt-copy", m).onclick = async () => { try { await navigator.clipboard.writeText($("#lt-text", m).value); toast("Copied to clipboard"); } catch (_) { $("#lt-text", m).select(); document.execCommand("copy"); toast("Copied"); } };
  $("#lt-save", m).onclick = async () => { letter = await api("PUT", `/api/letters/${letter.id}`, { body: $("#lt-text", m).value }); toast("Draft saved"); showLetter(m, jobId, letter); };
  m.querySelectorAll("[data-mode]").forEach((b) => (b.onclick = async () => {
    const mode = b.dataset.mode;
    const emph = $("#lt-emph", m).value.trim();
    if (mode === "emphasize" && !emph) { $("#lt-emph", m).focus(); toast("Type the skill or experience to emphasize"); return; }
    m.querySelectorAll("button").forEach((x) => (x.disabled = true));
    b.innerHTML = '<span class="spinner"></span> Working…';
    try {
      const nl = await api("POST", `/api/jobs/${jobId}/letters`, { mode, instructions: $("#lt-instr", m).value, emphasis: emph, current: $("#lt-text", m).value });
      showLetter(m, jobId, nl);
    } catch (e) { toast(e.message); showLetter(m, jobId, letter); }
  }));
}

/* ---------------------------------------------------------------- applied */
async function renderApplied() {
  const c = $("#content");
  c.innerHTML = '<div class="empty">Loading…</div>';
  const data = await api("GET", "/api/applications");
  const st = data.statuses;
  c.innerHTML = `<div class="toolbar"><span class="muted small" style="flex:1">Every entry here is excluded from vacancy results, including the preloaded history. Change a status, add notes and dates, or restore an entry to let the vacancy appear again.</span><button class="btn" id="add-app">Add a past application</button></div>
  <div class="table-wrap"><table class="grid"><thead><tr><th>Position</th><th>Status</th><th>Applied</th><th>Interview</th><th>Follow-up</th><th>Notes</th><th></th></tr></thead><tbody>
  ${data.applications.map((a) => `<tr data-id="${a.id}">
    <td><b>${esc(a.title)}</b><div class="small muted">${esc(a.employer)}${a.requisition_id ? ` · ${esc(a.requisition_id)}` : ""}${a.origin === "seed" ? " · preloaded" : ""}</div>
      <div class="small">${a.job_id ? `<a href="#" data-open="${a.job_id}">Details</a> · ` : ""}${a.has_snapshot ? `<a href="#" data-snap="${a.id}">Saved description</a> · ` : ""}${(a.urls || []).slice(0, 1).map((u) => link(u, "Original listing ↗")).join("")}</div>
      ${(a.letters || []).length ? `<div class="small">${a.letters.map((l) => `<a href="#" data-letter="${l.id}" data-job="${a.job_id}">Letter v${l.version}</a>`).join(" · ")}</div>` : ""}</td>
    <td><select name="status">${["applied", "interview_scheduled", "awaiting_response", "rejected", "offer", "withdrawn", "not_interested", "expired", "preparing"].map((s) => `<option value="${s}" ${a.status === s ? "selected" : ""}>${esc(st[s] || s)}</option>`).join("")}</select></td>
    <td><input type="date" name="applied_at" value="${esc((a.applied_at || "").slice(0, 10))}"></td>
    <td><input type="date" name="interview_at" value="${esc((a.interview_at || "").slice(0, 10))}"></td>
    <td><input type="date" name="follow_up_at" value="${esc((a.follow_up_at || "").slice(0, 10))}"></td>
    <td><textarea name="notes" rows="2" style="min-width:180px">${esc(a.notes || "")}</textarea></td>
    <td><button class="btn sm" data-save="${a.id}">Save</button> <button class="btn sm danger" data-restore="${a.id}" title="Remove the exclusion so this vacancy can appear in results again">Restore</button></td>
  </tr>`).join("") || '<tr><td colspan="7" class="muted">No applications yet.</td></tr>'}
  </tbody></table></div>`;
  c.querySelectorAll("[data-save]").forEach((b) => (b.onclick = async () => {
    const tr = b.closest("tr"), body = {};
    tr.querySelectorAll("[name]").forEach((el) => (body[el.name] = el.value || null));
    await api("PATCH", `/api/applications/${b.dataset.save}`, body); toast("Saved");
  }));
  c.querySelectorAll("[data-restore]").forEach((b) => (b.onclick = async () => {
    const id = b.dataset.restore;
    await api("POST", `/api/applications/${id}/restore`);
    toast("Exclusion removed", async () => { await api("POST", `/api/applications/${id}/reinstate`); renderApplied(); loadStats(); });
    renderApplied(); loadStats();
  }));
  c.querySelectorAll("[data-open]").forEach((a) => (a.onclick = (e) => { e.preventDefault(); openDetails(Number(a.dataset.open)); }));
  c.querySelectorAll("[data-letter]").forEach((a) => (a.onclick = (e) => { e.preventDefault(); openLetter(Number(a.dataset.job), Number(a.dataset.letter)); }));
  c.querySelectorAll("[data-snap]").forEach((a) => (a.onclick = async (e) => {
    e.preventDefault();
    const s = await api("GET", `/api/applications/${a.dataset.snap}/snapshot`);
    const m = openLayer(`<h3>${esc(s.title)} – ${esc(s.employer)}</h3><p class="small muted">Description saved ${fmtTime(s.created_at)}</p><div class="desc">${esc(s.description_snapshot)}</div><div class="row"><button class="btn" id="cl">Close</button></div>`, "modal wide");
    $("#cl", m).onclick = closeLayer;
  }));
  $("#add-app").onclick = () => {
    const m = openLayer(`<h3>Add a past application</h3><p class="small muted">Adds a permanent exclusion so this vacancy never appears in results.</p>
      <form class="form-grid" id="aa"><label>Employer<input name="employer" required></label><label>Job title<input name="title" required></label>
      <label>Requisition / posting ID<input name="requisition_id"></label><label>Date applied<input type="date" name="applied_at"></label>
      <label style="grid-column:1/-1">Listing URL<input name="url" type="text"></label><label style="grid-column:1/-1">Notes<textarea name="notes" rows="2"></textarea></label></form>
      <div class="row"><button class="btn" id="cn">Cancel</button><button class="btn primary" id="ok">Add</button></div>`);
    $("#cn", m).onclick = closeLayer;
    $("#ok", m).onclick = async () => {
      const fd = new FormData($("#aa", m));
      try {
        await api("POST", "/api/applications", { employer: fd.get("employer"), title: fd.get("title"), requisition_id: fd.get("requisition_id"), applied_at: fd.get("applied_at"), urls: fd.get("url") ? [fd.get("url")] : [], notes: fd.get("notes") });
        closeLayer(); renderApplied(); loadStats();
      } catch (e) { toast(e.message); }
    };
  };
}

/* ---------------------------------------------------------------- employers */
async function renderEmployers() {
  const c = $("#content");
  c.innerHTML = '<div class="empty">Loading…</div>';
  const [emps, sugg] = await Promise.all([api("GET", "/api/employers"), api("GET", "/api/employers/suggestions")]);
  const counts = emps.reduce((a, e) => ((a[e.coverage.state] = (a[e.coverage.state] || 0) + 1), a), {});
  const STL = { monitored: "Monitored", covered: "Covered by shared board", pending: "Not yet checked", failing: "Failing", disabled: "Disabled", unmonitored: "Not monitored" };
  c.innerHTML = `
  <div class="panel small">${Object.entries(STL).filter(([k]) => counts[k]).map(([k, l]) => `<span class="nowrap" style="margin-right:1rem"><span class="status-dot st-${k}"></span>${l}: <b>${counts[k]}</b></span>`).join("")}</div>
  <div class="toolbar"><input type="search" id="emp-q" placeholder="Filter employers"><select id="emp-st"><option value="">All monitoring states</option>${Object.entries(STL).map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select><button class="btn primary" id="emp-add">Add employer</button></div>
  ${sugg.length ? `<details class="panel"><summary><b>Suggested employers (${sugg.length})</b> – organisations that posted suitable vacancies but are not in the directory</summary><table class="grid"><tr><th>Employer</th><th>Suitable posts</th><th>Best score</th><th></th></tr>${sugg.map((s) => `<tr><td>${esc(s.employer_name)} <span class="muted small">${esc([s.city, s.state].filter(Boolean).join(", "))}</span></td><td>${s.n}</td><td>${Math.round(s.best)}</td><td><button class="btn sm" data-sug="${esc(s.employer_name)}" data-sector="${esc(s.sector || "")}" data-city="${esc(s.city || "")}" data-state="${esc(s.state || "")}">Add</button></td></tr>`).join("")}</table></details>` : ""}
  <div class="table-wrap"><table class="grid"><thead><tr><th>Employer</th><th>Sector</th><th>Location</th><th>Platform</th><th>Monitoring</th><th>Last checked</th><th class="nowrap">Found / suitable</th><th>Priority</th><th></th></tr></thead><tbody id="emp-rows"></tbody></table></div>`;
  const draw = () => {
    const q = $("#emp-q").value.toLowerCase(), st = $("#emp-st").value;
    $("#emp-rows").innerHTML = emps.filter((e) => (!q || e.name.toLowerCase().includes(q) || (e.city || "").toLowerCase().includes(q)) && (!st || e.coverage.state === st)).map((e) => `<tr>
      <td><b>${esc(e.name)}</b>${e.careers_url ? `<div class="small">${link(e.careers_url, "Careers page ↗")}</div>` : ""}</td>
      <td>${esc(SECTORS[e.sector] || e.sector || "")}</td><td>${esc([e.city, e.state].filter(Boolean).join(", "))}</td><td class="small">${esc(e.platform || "")}</td>
      <td class="small"><span class="status-dot st-${e.coverage.state}"></span>${esc(e.coverage.label)}</td>
      <td class="small nowrap">${fmtTime(e.coverage.last_checked) || "—"}</td><td>${e.relevant_discovered} / <b>${e.suitable_now}</b></td>
      <td><select data-prio="${e.id}">${[1, 2, 3].map((p) => `<option ${e.priority === p ? "selected" : ""} value="${p}">${["", "High", "Normal", "Low"][p]}</option>`).join("")}</select></td>
      <td class="nowrap">${e.coverage.source_key ? `<button class="btn sm" data-test="${esc(e.coverage.source_key)}">Test</button> <button class="btn sm" data-mon="${e.id}" data-on="${e.coverage.state === "disabled" ? 1 : 0}">${e.coverage.state === "disabled" ? "Enable" : "Pause"}</button>` : ""} <button class="btn sm" data-url="${e.id}" data-cur="${esc(e.careers_url || "")}">Change URL</button> <button class="btn sm danger" data-del="${e.id}">Remove</button></td></tr>`).join("");
    $("#emp-rows").querySelectorAll("[data-prio]").forEach((s) => (s.onchange = async () => { await api("PATCH", `/api/employers/${s.dataset.prio}`, { priority: Number(s.value) }); toast("Priority updated"); }));
    $("#emp-rows").querySelectorAll("[data-mon]").forEach((b) => (b.onclick = async () => { await api("PATCH", `/api/employers/${b.dataset.mon}`, { monitoring: b.dataset.on === "1" }); renderEmployers(); }));
    $("#emp-rows").querySelectorAll("[data-del]").forEach((b) => (b.onclick = async () => { if (!confirm("Remove this employer from the directory?")) return; await api("DELETE", `/api/employers/${b.dataset.del}`); renderEmployers(); }));
    $("#emp-rows").querySelectorAll("[data-test]").forEach((b) => (b.onclick = () => testSource(b.dataset.test, b)));
    $("#emp-rows").querySelectorAll("[data-url]").forEach((b) => (b.onclick = async () => {
      const u = prompt("New careers page URL (the recruitment platform is detected automatically):", b.dataset.cur);
      if (!u || !/^https?:\/\//i.test(u.trim())) return;
      try { const r = await api("PATCH", `/api/employers/${b.dataset.url}`, { careers_url: u.trim(), detect_source: true }); toast(`Source updated – platform: ${r.source ? r.source.adapter : "?"}. Use Test to check it.`); renderEmployers(); } catch (e) { toast(e.message); }
    }));
  };
  $("#emp-q").oninput = draw; $("#emp-st").onchange = draw; draw();
  $("#emp-add").onclick = () => addEmployer({});
  c.querySelectorAll("[data-sug]").forEach((b) => (b.onclick = () => addEmployer({ name: b.dataset.sug, sector: b.dataset.sector, city: b.dataset.city, state: b.dataset.state })));
}

async function testSource(key, btn) {
  const old = btn.textContent; btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
  try {
    const r = await api("POST", `/api/sources/${encodeURIComponent(key)}/test`);
    const m = openLayer(r.ok ? `<h3>Found ${r.count} listing(s)</h3><ul>${r.sample.map((s) => `<li>${esc(s.title)} <span class="muted small">${esc(s.location || "")}</span></li>`).join("")}</ul><div class="row"><button class="btn" id="cl">Close</button></div>`
      : `<h3>The source did not respond as expected</h3><p class="err">${esc(r.error)}</p><div class="row"><button class="btn" id="cl">Close</button></div>`);
    $("#cl", m).onclick = closeLayer;
  } catch (e) { toast(e.message); }
  btn.disabled = false; btn.textContent = old;
}

function addEmployer(pre) {
  const m = openLayer(`<h3>Add employer</h3><p class="small muted">Paste the careers page URL. Common recruitment platforms (Workday, PeopleAdmin, NEOGOV, Paylocity, ADP, Greenhouse, Lever, iCIMS, CivicPlus…) are detected automatically; other pages are read as a list of links.</p>
    <form class="form-grid" id="ae"><label>Name<input name="name" value="${esc(pre.name || "")}" required></label>
    <label>Careers page URL<input name="careers_url" type="text"></label>
    <label>Sector<select name="sector">${Object.entries(SECTORS).filter(([k]) => k !== "healthcare").map(([k, l]) => `<option value="${k}" ${pre.sector === k ? "selected" : ""}>${l}</option>`).join("")}</select></label>
    <label>City<input name="city" value="${esc(pre.city || "")}"></label><label>State<input name="state" value="${esc(pre.state || "")}"></label>
    <label>Priority<select name="priority"><option value="1">High</option><option value="2" selected>Normal</option><option value="3">Low</option></select></label></form>
    <div class="row"><button class="btn" id="cn">Cancel</button><button class="btn primary" id="ok">Add</button></div>`);
  $("#cn", m).onclick = closeLayer;
  $("#ok", m).onclick = async () => {
    const body = Object.fromEntries(new FormData($("#ae", m)).entries());
    try { const r = await api("POST", "/api/employers", body); closeLayer(); toast(r.source ? `Added – detected platform: ${r.source.adapter}` : "Added"); renderEmployers(); } catch (e) { toast(e.message); }
  };
}

/* ---------------------------------------------------------------- settings */
async function renderSettings() {
  const c = $("#content");
  c.innerHTML = '<div class="empty">Loading…</div>';
  const [d, prof] = await Promise.all([api("GET", "/api/settings"), api("GET", "/api/profile")]);
  state.hideReasons = d.hide_reasons;
  const s = d.settings, ai = d.ai;
  const num = (k, l, step = 1) => `<label>${l}<input type="number" step="${step}" name="${k}" value="${esc(s[k])}"></label>`;
  const chk = (k, l) => `<label class="check"><input type="checkbox" name="${k}" ${s[k] ? "checked" : ""}> ${l}</label>`;
  const sel = (k, l, opts) => `<label>${l}<select name="${k}">${opts.map((o) => `<option ${String(s[k]) === String(o) ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></label>`;
  const SECRET_HELP = {
    ANTHROPIC_API_KEY: "AI evaluation and cover letters", ADZUNA_APP_ID: "Adzuna (free)", ADZUNA_APP_KEY: "Adzuna (free)",
    USAJOBS_API_KEY: "USAJOBS (free)", USAJOBS_USER_AGENT_EMAIL: "Email registered with USAJOBS", SERPAPI_KEY: "Google Jobs via SerpApi",
    JOOBLE_API_KEY: "Jooble (free)", JSEARCH_API_KEY: "Google Jobs via JSearch / RapidAPI", CAREERONESTOP_USER_ID: "CareerOneStop (free)",
    CAREERONESTOP_TOKEN: "CareerOneStop (free)", SMTP_HOST: "Email digest", SMTP_PORT: "Email digest", SMTP_USER: "Email digest",
    SMTP_PASSWORD: "Email digest", SMTP_FROM: "Email digest sender address",
  };
  c.innerHTML = `
  <form id="set-form">
  <div class="panel"><h3>Search criteria</h3><div class="form-grid">
    ${num("salary_min", "Minimum base salary ($/yr)", 1000)}${num("salary_max", "Maximum base salary ($/yr)", 1000)}
    ${num("radius_preferred_miles", "Preferred radius (miles)")}${num("radius_max_miles", "Maximum radius (miles)")}
    ${num("min_score_visible", "Hide jobs scoring below")}${chk("include_remote", "Include remote positions")}
  </div></div>
  <div class="panel"><h3>Scoring weights (%)</h3><div class="form-grid">
    ${num("w_experience", "Relevant experience")}${num("w_trajectory", "Career trajectory")}${num("w_qualifications", "Qualifications")}${num("w_salary", "Salary")}${num("w_geography", "Location")}
  </div><p class="small muted">Weights should add up to 100. Changing them re-scores every vacancy.</p></div>
  <div class="panel"><h3>Automatic updates</h3><div class="form-grid">
    <label>Daily full scan (Eastern time)<input type="time" name="daily_scan_time" value="${esc(s.daily_scan_time)}"></label>
    ${chk("incremental_enabled", "Extra daytime checks of high-priority employers")}${num("incremental_hours", "…every N hours", 1)}
  </div><p class="small muted">Next full scan: ${fmtTime(d.schedule.next_daily)} ET. Scans run on the server whether or not anyone's computer is on.</p></div>
  <div class="panel"><h3>AI (Anthropic Claude)</h3><div class="form-grid">
    ${chk("ai_enabled", "Use AI for evaluation and letters")}
    ${sel("ai_eval_model", "Evaluation model", d.models.evaluation)}${sel("ai_letter_model", "Cover-letter model", d.models.letters)}
    ${sel("ai_letter_effort", "Letter effort", ["low", "medium", "high"])}
    ${num("ai_monthly_budget_usd", "Monthly budget (USD)", 1)}${num("ai_daily_eval_limit", "Max automatic evaluations per day")}
    ${num("ai_eval_min_prescore", "Only evaluate jobs pre-scoring at least")}
  </div><p class="small muted">This month: $${(ai.month_to_date_usd || 0).toFixed(2)} of $${esc(ai.budget_usd)} · ${ai.configured ? "API key set" : "no API key – rule-based scoring and template letters are used"} · ${ai.cache_entries} cached evaluations. Automatic evaluation stops at 85% of the budget; letters can use the rest.</p>
  ${(ai.by_purpose || []).length ? `<table class="grid small"><tr><th>Purpose</th><th>Model</th><th>Calls</th><th>Cost</th></tr>${ai.by_purpose.map((r) => `<tr><td>${esc(r.purpose)}</td><td>${esc(r.model)}</td><td>${r.n}</td><td>$${(r.c || 0).toFixed(3)}</td></tr>`).join("")}</table>` : ""}</div>
  <div class="panel"><h3>Daily email digest</h3><div class="form-grid">
    ${chk("digest_enabled", "Send a digest")}${sel("digest_frequency", "Frequency", ["daily", "weekdays", "weekly", "off"])}
    <label>Send to<input type="email" name="digest_to" value="${esc(s.digest_to)}"></label>${num("digest_min_score", "Minimum score to include")}
  </div><div class="row" style="justify-content:flex-start"><button type="button" class="btn" id="dg-prev">Preview</button><button type="button" class="btn" id="dg-send">Send now</button></div></div>
  <div class="panel"><h3>Sign-in</h3><div class="form-grid">${num("session_days", "Stay signed in (days)")}${chk("trust_tailscale_header", "Sign in automatically on the tailnet (Tailscale identity)")}${chk("osrm_enabled", "Driving times from OpenStreetMap routing")}</div></div>
  <div class="row" style="justify-content:flex-start;margin-bottom:1rem"><button class="btn primary">Save settings</button></div>
  </form>
  <div class="panel"><h3>API keys</h3><p class="small muted">Stored only on the server (never shown again or sent to the browser). Leave a field blank to keep the current value; enter a single space to remove it.</p>
    <form id="sec-form" class="form-grid">${Object.entries(d.secrets).map(([k, on]) => `<label>${esc(k)} <span class="small">${on ? "✓ set" : "not set"} · ${esc(SECRET_HELP[k] || "")}</span><input type="password" autocomplete="off" name="${k}" placeholder="${on ? "••••••••" : ""}"></label>`).join("")}</form>
    <div class="row" style="justify-content:flex-start"><button class="btn primary" id="sec-save">Save keys</button></div></div>
  <div class="panel"><h3>Learned preferences</h3><p class="small muted">Small adjustments learned from hides, saves and applications (capped at ±8 points; salary and distance rules are never learned).</p>
    ${d.learned.length ? `<table class="grid small"><tr><th>Feature</th><th>Adjustment</th></tr>${d.learned.map((x) => `<tr><td>${esc(x.feature)}</td><td>${x.adjustment > 0 ? "+" : ""}${x.adjustment}</td></tr>`).join("")}</table>` : '<p class="muted small">Nothing learned yet.</p>'}
    <div class="row" style="justify-content:flex-start"><button class="btn" id="pref-reset">Reset learned preferences</button></div></div>
  <div class="panel"><h3>Candidate profile</h3>
    <p class="small">${esc(prof.name || "")}${prof.is_example ? " <b>(example profile)</b>" : ""} · ${esc(prof.career_goal || "")}</p>
    <label class="small muted">Profile summary used for AI evaluation (no contact details are sent)</label>
    <textarea id="ai-profile" rows="8">${esc(prof.ai_profile || "")}</textarea>
    <div class="row" style="justify-content:flex-start"><button class="btn" id="prof-save">Save profile summary</button></div></div>
  <div class="panel"><h3>Your data</h3><p class="small muted">Download everything (jobs, applications, letters, settings – no API keys) or delete stored data.</p>
    <div class="row" style="justify-content:flex-start"><a class="btn" href="/api/export">Export all data (.zip)</a><button class="btn danger" id="del-jobs">Delete job data</button><button class="btn danger" id="del-all">Delete everything incl. applications &amp; profile</button></div></div>`;
  $("#set-form").onsubmit = async (e) => {
    e.preventDefault();
    const body = {};
    e.target.querySelectorAll("[name]").forEach((el) => (body[el.name] = el.type === "checkbox" ? el.checked : el.value));
    try { const r = await api("PUT", "/api/settings", body); toast(`Saved (${r.changed.length} settings)`); loadStats(); } catch (er) { toast(er.message); }
  };
  $("#sec-save").onclick = async () => {
    const body = {}; $("#sec-form").querySelectorAll("input").forEach((el) => { if (el.value !== "") body[el.name] = el.value.trim(); });
    await api("PUT", "/api/secrets", body); toast("Keys saved"); renderSettings();
  };
  $("#pref-reset").onclick = async () => { if (confirm("Forget all learned preferences?")) { await api("DELETE", "/api/preferences"); renderSettings(); } };
  $("#prof-save").onclick = async () => { await api("PUT", "/api/profile", { ai_profile: $("#ai-profile").value }); toast("Profile saved"); };
  $("#dg-prev").onclick = async () => {
    const p = await api("GET", "/api/digest/preview");
    const m = openLayer(p.html ? `<h3>${esc(p.subject)}</h3><iframe sandbox="" style="width:100%;height:60vh;border:1px solid var(--line);border-radius:8px" srcdoc="${esc(p.html)}"></iframe><div class="row"><button class="btn" id="cl">Close</button></div>` : `<p>Nothing new to report right now.</p><div class="row"><button class="btn" id="cl">Close</button></div>`, "modal wide");
    $("#cl", m).onclick = closeLayer;
  };
  $("#dg-send").onclick = async () => { try { const r = await api("POST", "/api/digest/send"); toast(`Digest: ${r.result}`); } catch (e) { toast(e.message); } };
  const del = async (scope) => {
    const v = prompt(`Type DELETE to permanently remove ${scope === "everything" ? "all jobs, letters, application history, the private profile (CV) and local backups. Sign-in accounts and API keys are kept" : "all job listings and letters (application history is kept)"}.`);
    if (v !== "DELETE") return;
    await api("POST", "/api/data/delete", { confirm: "DELETE", scope }); toast("Deleted"); loadStats();
  };
  $("#del-jobs").onclick = () => del("jobs"); $("#del-all").onclick = () => del("everything");
}

/* ---------------------------------------------------------------- source health */
async function renderHealth() {
  const c = $("#content");
  c.innerHTML = '<div class="empty">Loading…</div>';
  const d = await api("GET", "/api/sources");
  const KIND = { ats: "Employer career sites", board: "Job boards", aggregator: "Aggregators (API keys)" };
  const byKind = {};
  d.sources.forEach((s) => (byKind[s.kind] = byKind[s.kind] || []).push(s));
  const okN = d.sources.filter((s) => s.enabled && s.last_status === "ok").length, enN = d.sources.filter((s) => s.enabled).length;
  const cov = d.employer_coverage;
  c.innerHTML = `
  <div class="panel"><h3>Coverage summary</h3>
    <p>${okN} of ${enN} enabled sources worked at their last check. Employer directory: ${cov.monitored || 0} monitored directly, ${cov.covered || 0} covered through shared boards (SchoolSpring, AISNE, State of RI Workday), ${(cov.pending || 0)} awaiting first check, ${(cov.failing || 0)} failing, ${(cov.disabled || 0)} disabled, ${(cov.unmonitored || 0)} not monitored (reasons in the Employer Directory).</p>
    <h3 style="margin-top:1rem">Recent refreshes</h3>
    <table class="grid small"><tr><th>Started</th><th>Type</th><th>Status</th><th>Sources ok/failed</th><th>Listings fetched</th><th>New relevant</th><th>AI evaluated</th><th>Expired</th></tr>
    ${d.runs.map((r) => `<tr><td>${fmtTime(r.started_at)}</td><td>${esc(r.kind)}</td><td>${esc(r.status)}</td><td>${r.stats.sources_ok ?? ""}/${r.stats.sources_failed ?? ""}</td><td>${r.stats.fetched ?? ""}</td><td>${r.stats.candidates_new ?? ""}</td><td>${r.stats.ai_evaluated ?? ""}</td><td>${r.stats.expired ?? ""}</td></tr>`).join("") || '<tr><td colspan="8" class="muted">No refreshes yet.</td></tr>'}</table></div>
  ${Object.entries(byKind).map(([k, list]) => `<div class="panel"><h3>${esc(KIND[k] || k)} (${list.length})</h3><div class="table-wrap"><table class="grid small"><thead><tr><th>Source</th><th>Platform</th><th>Status</th><th>Last success</th><th>Listings</th><th>Relevant</th><th></th></tr></thead><tbody>
    ${list.map((s) => `<tr><td>${esc(s.name)}${s.notes ? `<div class="muted">${esc(s.notes)}</div>` : ""}</td><td>${esc(s.adapter)}</td>
      <td><span class="status-dot st-${s.enabled ? (s.last_status || "none") : "disabled"}"></span>${s.enabled ? esc(s.last_status || "not yet run") : "disabled"}${s.last_error ? `<div class="muted">${esc(s.last_error.slice(0, 160))}</div>` : ""}</td>
      <td class="nowrap">${fmtTime(s.last_success_at) || "—"}</td><td>${s.last_count ?? ""}</td><td>${s.last_relevant ?? ""}</td>
      <td class="nowrap">${s.config && s.config.queries_per_run !== undefined ? `<label class="small" title="Searches sent to this provider per scan">Searches/scan <input type="number" min="1" max="30" style="width:4rem" data-qpr="${esc(s.key)}" value="${esc(s.config.queries_per_run)}"></label> ` : ""}<button class="btn sm" data-test="${esc(s.key)}">Test</button> <button class="btn sm" data-tog="${esc(s.key)}" data-on="${s.enabled ? 0 : 1}">${s.enabled ? "Disable" : "Enable"}</button></td></tr>`).join("")}
  </tbody></table></div></div>`).join("")}
  <div class="panel"><h3>Known limitations</h3><table class="grid small"><tr><th>Source</th><th>Status</th><th>Detail</th></tr>${d.limitations.map((l) => `<tr><td>${esc(l.source)}</td><td class="nowrap">${esc(l.status)}</td><td>${esc(l.detail)}</td></tr>`).join("")}</table></div>`;
  c.querySelectorAll("[data-test]").forEach((b) => (b.onclick = () => testSource(b.dataset.test, b)));
  c.querySelectorAll("[data-tog]").forEach((b) => (b.onclick = async () => { await api("PATCH", `/api/sources/${encodeURIComponent(b.dataset.tog)}`, { enabled: b.dataset.on === "1" }); renderHealth(); }));
  c.querySelectorAll("[data-qpr]").forEach((inp) => (inp.onchange = async () => {
    const src = d.sources.find((x) => x.key === inp.dataset.qpr), n = Math.max(1, Math.min(30, Number(inp.value) || 1));
    await api("PATCH", `/api/sources/${encodeURIComponent(src.key)}`, { config: { ...src.config, queries_per_run: n } });
    src.config.queries_per_run = n; toast("Saved");
  }));
}

/* ---------------------------------------------------------------- boot */
(async function boot() {
  const v = location.hash.slice(1);
  if (NAV.some((n) => n[0] === v)) state.view = v;
  try { const me = await api("GET", "/api/me"); state.degree = me.candidate_degree || ""; if (me.candidate_name) $("#brand-sub").textContent = `For ${me.candidate_name}`; } catch (_) { return; }
  go(state.view);
  loadStats();
  setInterval(loadStats, 120000);
})();
window.addEventListener("hashchange", () => { const v = location.hash.slice(1); if (v !== state.view && NAV.some((n) => n[0] === v)) go(v); });
