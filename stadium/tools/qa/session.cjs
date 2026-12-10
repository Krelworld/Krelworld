#!/usr/bin/env node
// Plays a scripted session of the real game in a phone-sized browser and keeps the evidence: frames taken
// when something happens (and every few seconds), the event log, the cause tree, how much text was on the
// screen, where everyone was, the input recording, and a contact sheet. Critics and metrics work from this
// folder, never from the code.
//
//   node tools/qa/session.cjs tools/qa/scenarios/yard.json [--3d] [--landscape] [--out DIR] [--url URL] [--sound] [--audio-hang]
//
// Stress scenarios (a "stress" block in the scenario) are judged, and the exit code says pass or fail:
//   "stress": { "maxStill": 12, "expect": ["audio"], "allowErrors": false }
//   maxStill  the longest the game clock may stand still, in seconds of real time (a phone call or a sheet
//             is allowed to hold it for a while; nothing may hold it for longer than this)
//   expect    kinds of fault report (health.ts) that this scenario sets off on purpose and must see;
//             any other kind of report fails the run ("expect3d": the same, for --3d runs only)
// "sound": true plays with the sound on (the scripted sessions are otherwise muted, which skips every path
// that waits on audio). "audioHang": true makes sound decoding never answer, as an iPhone's can: from the
// start, or from the moment a step sets window.__hang = true if "audioHang" is "later".
//
// "evening": true plays the evening after the match (Krunch News, the coach, home) before the paper; otherwise
// a scripted session goes straight to the paper, as it did before there was an evening.
//
// Needs a built game served somewhere (default: it serves dist/stadium itself on a free port).
// A scenario is { name, seed, steps: [...] }. Steps:
//   { "do": "wait", "s": 5 }                       let the game run
//   { "do": "hold", "keys": "WD", "s": 2 }         hold movement keys (W A S D)
//   { "do": "walk", "x": -28, "y": 70, "max": 20 } walk there the way a tap on the ground would
//   { "do": "tap", "x": -30, "y": 69 }             tap a world point (the game's own tap handling)
//   { "do": "follow", "max": 60 }                   walk to where the Next line points (the guide's own target)
//   { "do": "dip" }                                 pick the nearest pocket worth picking
//   { "do": "act" }                                press the main button, if it is showing
//   { "do": "option", "match": "Roll the keg" }    press whichever action (main or in "...") matches
//   { "do": "speed", "n": 6 }                      run the clock faster (1, 2, 4, 6)
//   { "do": "until", "event": "scheme_play", "max": 400, "speed": 6 }  run until an event (or max seconds)
//     ("every": 1 also takes a frame every real second while it waits)
//   { "do": "shot", "name": "label" }              an extra frame
//   { "do": "click", "sel": "[data-buy=tankard]" } click something in the HUD or a sheet
//   { "do": "close" }                              close whatever sheet is open
//   { "do": "tp", "x": 17, "y": -53, "admit": true } put Grozz somewhere (for looking at places, not for play tests)
//   { "do": "fast", "s": 300 }                     skip game time (breaks exact replay)
//   { "do": "eval", "js": "sc.pc.money = 200" }      set something up from inside the page (sc is the scene; breaks replay)
//   { "do": "strike" }                             punch whoever is nearest (for noise and mayhem checks)
//   { "do": "hud", "name": "idle" }                measure how much of the screen the HUD covers just now (hud.json)
//   { "do": "menus", "name": "rampage", "reset": true }  note how many taps, sheets and rings there have been (and start counting again)
//   { "do": "press", "sel": "#act", "s": 2 }       hold a finger on something in the HUD for a while
//   { "do": "tapwho", "job": "fan", "s": 0 }       tap the nearest person (of a job, if given) on the picture; "s" holds the finger down
const { chromium, devices } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const { execFileSync } = require("child_process");

const args = process.argv.slice(2);
const scenFile = args.find((a) => a.endsWith(".json"));
if (!scenFile) { console.error("usage: session.cjs SCENARIO.json [--3d] [--landscape] [--out DIR] [--url URL]"); process.exit(1); }
const flag = (f) => args.includes(f), opt = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const scen = JSON.parse(fs.readFileSync(scenFile, "utf8"));
const ROOT = path.resolve(__dirname, "../..");
const tag = `${scen.name}${flag("--3d") ? "-3d" : ""}${flag("--landscape") ? "-land" : ""}`;
const OUT = path.resolve(opt("--out") ?? path.join(ROOT, "qa-out", tag));
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, "frames"), { recursive: true });

// Events worth a frame: something Grozz set off, a scheme moving, the match, trouble.
const TRIGGERS = new Set(["fb_spring_leap", "fb_trampoline", "fb_celebrate", "fb_orbit", "fb_orbit_back", "fb_var_start", "fb_var_end", "fb_polite", "fb_greedy", "fb_keeper_panic", "prep_landed", "chain", "scheme_clue", "scheme_cond", "scheme_play", "scheme_news", "scheme_did", "fb_goal", "fb_removed", "caught", "custody_start", "spew", "flayed", "hose", "kegs_foul", "tipoff_arrest", "bribed", "drawn", "post_left", "lorry_no", "keg_shoved", "ejected", "arrested"]);
const LATER = new Set(["fb_spring_leap", "fb_celebrate", "fb_polite", "fb_orbit", "fb_trampoline"]);
const QUIET = new Set(["action_failed", "tick", "step"]);

function serve(dir) {
  return new Promise((res) => {
    const types = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".mp3": "audio/mpeg", ".bin": "application/octet-stream" };
    const srv = http.createServer((q, r) => {
      const p = path.join(dir, decodeURIComponent(q.url.split("?")[0]));
      fs.readFile(p.endsWith("/") ? p + "index.html" : p, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { "content-type": types[path.extname(p)] ?? "application/octet-stream" }); r.end(b); } });
    });
    srv.listen(0, () => res(srv));
  });
}

(async () => {
  let srv, base = opt("--url");
  // (QA_DIST: play a frozen copy of the build, so the game can be rebuilt while sessions are running.)
  if (!base) { srv = await serve(process.env.QA_DIST ? path.resolve(process.env.QA_DIST) : path.join(ROOT, "dist/stadium")); base = `http://127.0.0.1:${srv.address().port}/local.html`; }
  const dev = devices[flag("--landscape") ? "iPhone 13 landscape" : "iPhone 13"];
  const b = await chromium.launch();
  // "film": true records the whole session as video (film.webm), with a timeline of real time against game ticks, and
  // cuts it into frames (film/NNNN.png, "filmFps" a second, default 10): for judging things too quick for stills, such
  // as a fight (owner, 4 Dec: "it can be so lightning fast").
  const ctx = await b.newContext({ ...dev, deviceScaleFactor: 1, ...(scen.film ? { recordVideo: { dir: path.join(OUT, "video"), size: dev.viewport } } : {}) });
  const p = await ctx.newPage();
  const filmT0 = Date.now(), timeline = [];
  const filmTimer = scen.film ? setInterval(async () => { try { const k = await p.evaluate(() => window.__scene?.s?.tick ?? -1); timeline.push({ ms: Date.now() - filmT0, tick: k }); } catch {} }, 200) : null;
  const errors = [];
  // A scripted session never reports to the error service, whatever the build would do.
  await p.route(/sentry\.io\//, (route) => route.abort());
  p.on("pageerror", (e) => errors.push(String(e.message).slice(0, 300)));
  await p.addInitScript(() => { try { localStorage.clear(); } catch {} window.__audioLog = []; });
  const sound = flag("--sound") || !!scen.sound || !!scen.audioHang, hang = flag("--audio-hang") ? true : scen.audioHang;
  if (hang) await p.addInitScript((fromStart) => {
    window.__hang = fromStart;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const real = AC.prototype.decodeAudioData;
    AC.prototype.decodeAudioData = function (...a) { if (window.__hang) return new Promise(() => {}); return real.apply(this, a); };
  }, hang !== "later");
  const url = `${base}?noopening${sound ? "" : "&mute"}&noswoop&seed=${encodeURIComponent(scen.seed ?? "qa")}${flag("--3d") ? "&3d=1" : "&3d=0"}${scen.diag ? "&diag" : ""}${scen.evening ? "" : "&noevening"}${scen.query ? "&" + scen.query : ""}`;
  await p.goto(url, { waitUntil: "load" });
  await p.waitForFunction(() => window.__scene, null, { timeout: 240000 });
  // (No Start button since 4 Dec: the day begins when the ground has drawn.)
  await p.waitForFunction(() => window.__scene.started, null, { timeout: 60000 });
  // (The HUD comes in over the first two and a half seconds after Start.)
  await p.waitForTimeout(2600);
  // Listen to the game: events (compact), and once a second the camera, the text on screen and everyone's whereabouts.
  await p.evaluate((quiet) => {
    const sc = window.__scene, Q = new Set(quiet);
    window.__qa = { events: [], samples: [], npcs: [] };
    // Does the game keep moving? The longest the clock stood still while play was on and the page showing.
    { const st = (window.__qa.still = { max: 0, at: 0, why: "", tick: sc.s.tick, since: performance.now() });
      setInterval(() => {
        const now = performance.now(), playing = sc.started && !sc.s.stadium.ending && !document.hidden;
        if (!playing || sc.s.tick !== st.tick) { st.tick = sc.s.tick; st.since = now; st.cur = ""; return; }
        // (Why it stood still is noted a second in, while it is still standing, not at the moment it moves again.)
        if (!st.cur && now - st.since > 1000) st.cur = `speed ${sc.speed}, ${sc.pausers ? sc.pausers().join("+") || "nothing on screen" : "?"}`;
        if (now - st.since > st.max) { st.max = now - st.since; st.at = sc.s.tick; st.why = st.cur || ""; }
      }, 250); }
    const small = (e) => { const o = {}; for (const k in e) { const v = e[k]; if (v === null || ["string", "number", "boolean"].includes(typeof v)) o[k] = typeof v === "string" ? v.slice(0, 120) : v; else if (Array.isArray(v) && v.length < 12 && v.every((x) => typeof x !== "object")) o[k] = v; } return o; };
    sc.w.bus.on((e) => { if (!Q.has(e.type)) window.__qa.events.push(small(e)); });
    const vis = (id) => { const el = document.getElementById(id); if (!el || el.hidden) return false; const cs = getComputedStyle(el); return cs.display !== "none" && cs.visibility !== "hidden" && el.offsetParent !== null && (el.textContent ?? "").trim().length > 0; };
    // Menus: every sheet and every ring of buttons round a person that opens, and every tap it took (for "no menus" and "three taps" checks).
    { const m = (window.__qa.menus = { sheets: [], rings: 0, taps: 0 });
      const s0 = sc.sheet.bind(sc); sc.sheet = (k, h, c) => { m.sheets.push(k); return s0(k, h, c); };
      const r0 = sc.openPerson.bind(sc); sc.openPerson = (...a) => { m.rings++; return r0(...a); };
      window.addEventListener("pointerdown", () => { m.taps++; }, true); }
    setInterval(() => {
      const s = sc.s, cam = sc.cameras.main, v = cam.worldView, pc = sc.pc, P = sc.P;
      // Text on screen: HUD lines, sheets, and the world's bubbles and boards.
      const dom = ["actHint", "custody", "chainStrap", "hint", "where", "itemCard", "toast", "cineCap", "sheet"].filter(vis);
      const words = dom.reduce((n, id) => n + (document.getElementById(id).textContent ?? "").trim().split(/\s+/).length, 0);
      const bubbles = (sc.bubbles ?? []).filter((t) => t.visible && t.text);
      const boards = (sc.boards ?? []).filter((t) => t.visible && t.text);
      const bw = [...bubbles, ...boards].reduce((n, t) => n + String(t.text).split(/\s+/).length, 0);
      // Every consequence since the last sample: was it on screen when it happened (near enough: now)?
      const cs = s.stadium.causes ?? [], seenN = window.__qa.causeN ?? 0;
      for (const c of cs.slice(seenN)) { const x = P.sx(c.x, c.y), y = P.sy(c.x, c.y); (window.__qa.onscreen ??= {})[c.id] = x >= v.x && x <= v.right && y >= v.y && y <= v.bottom ? 1 : 0; }
      window.__qa.causeN = cs.length;
      window.__qa.samples.push({ t: s.tick, view: [v.x, v.y, v.width, v.height], S: P.S, K: P.K, pc: pc ? [pc.x, pc.y] : null, text: dom.length + bubbles.length + boards.length, words: words + bw, dom, bubbles: bubbles.length, boards: boards.length, cine: !!sc.cine, speed: sc.speed });
      if (s.tick % 120 < 60) window.__qa.npcs.push({ t: s.tick, a: Object.values(s.actors).filter((a) => a.npc && !a.dead).map((a) => [a.id, a.npc.job, Math.round(a.x * 10) / 10, Math.round(a.y * 10) / 10, a.npc.mode, a.npc.plan?.[0]?.k === "go" || (a.npc.path?.length ?? 0) > 0 ? 1 : 0, a.hiddenIn ? 1 : 0, a.downUntil > s.tick ? 1 : 0]) });
    }, 1000);
  }, [...QUIET]);

  let shots = 0, lastShot = 0, seen = 0;
  const shot = async (name) => { if (shots >= (scen.maxShots ?? 70)) return; shots++; const f = `${String(shots).padStart(3, "0")}-${name.replace(/[^a-z0-9_-]+/gi, "_").slice(0, 40)}.png`; await p.screenshot({ path: path.join(OUT, "frames", f) }); };
  const tick = () => p.evaluate(() => window.__scene.s.tick);
  // Watch for trigger events and take a frame (not more than one every 1.2 s of real time).
  const watch = async () => {
    const ev = await p.evaluate((n) => window.__qa.events.slice(n), seen);
    seen += ev.length;
    for (const e of ev) if (TRIGGERS.has(e.type) && Date.now() - lastShot > 1200) {
      lastShot = Date.now();
      // (A man going up on springs, a celebration, a backflip: a moment later, when there is something to see.)
      if (LATER.has(e.type)) await p.waitForTimeout(650);
      await shot(`t${Math.round(e.t / 60)}-${e.type}`);
    }
    return ev;
  };
  let periodic = Date.now();
  let lastEvery = 0;
  const run = async (ms, until, every) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      await p.waitForTimeout(250);
      const ev = await watch();
      if (until && ev.some(until)) return true;
      if (every && Date.now() - lastEvery > every * 1000) { lastEvery = Date.now(); await shot(`t${Math.round((await tick()) / 60)}-every`); }
      if (Date.now() - periodic > (scen.everyMs ?? 12000)) { periodic = Date.now(); await shot(`t${Math.round((await tick()) / 60)}-frame`); }
    }
    return false;
  };
  const keys = { W: "KeyW", A: "KeyA", S: "KeyS", D: "KeyD" };
  const toClient = (x, y) => p.evaluate(([x, y]) => { const sc = window.__scene, cam = sc.cameras.main, P = sc.P, d = window.devicePixelRatio || 1; return { cx: (P.sx(x, y) - cam.worldView.x) * cam.zoom / d, cy: (P.sy(x, y) - cam.worldView.y) * cam.zoom / d }; }, [x, y]);
  const setSpeed = (n) => p.evaluate((n) => window.__scene.setSpeed(n), n);

  let prevSeen = 0, curSeen = 0, untilMark = 0;
  for (const st of scen.steps) {
    const t0 = Date.now();
    prevSeen = curSeen; curSeen = seen;
    // (`ifStep`: only while the story's step is that one. A press that took the wrong man's pockets is pressed again.)
    if (st.ifStep) { const id = await p.evaluate(() => { const n = window.__qaNext && window.__qaNext(); return n ? n.id : ""; }); if (id !== st.ifStep) continue; }
    // (`ifNotStep`: not once the story's step is that one. "Take" found "Take down Trev" when the money was already his.)
    if (st.ifNotStep) { const id = await p.evaluate(() => { const n = window.__qaNext && window.__qaNext(); return n ? n.id : ""; }); if (id === st.ifNotStep) continue; }
    if (st.do === "wait") await run(st.s * 1000);
    else if (st.do === "speed") await setSpeed(st.n);
    else if (st.do === "profile") {
      // CPU profile for st.s seconds: the functions with the most time of their own, and the longest frames (Stage 4: the
      // kick-off stutter). Written to profile.json and summarised in the log.
      const cdp = await ctx.newCDPSession(p);
      await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 200 }); await cdp.send("Profiler.start");
      await run(st.s * 1000);
      const { profile } = await cdp.send("Profiler.stop");
      fs.writeFileSync(path.join(OUT, `profile${st.name ? "-" + st.name : ""}.json`), JSON.stringify(profile));
      const self = new Map(), byId = new Map(profile.nodes.map((n) => [n.id, n]));
      const dt = profile.timeDeltas; let i = 0;
      for (const id of profile.samples) { const n = byId.get(id), f = n.callFrame, k = `${f.functionName || "(anon)"} ${(f.url || "").split("/").pop()}:${f.lineNumber + 1}`; self.set(k, (self.get(k) ?? 0) + (dt[i++] ?? 0) / 1000); }
      const total = [...self.values()].reduce((a, b) => a + b, 0);
      fs.appendFileSync(path.join(OUT, "steps.log"), `profile ${st.s}s: ` + [...self].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, ms]) => `${(ms / total * 100).toFixed(1)}% ${k}`).join(" | ") + "\n");
    }
    else if (st.do === "shot") await shot(st.name ?? "shot");
    else if (st.do === "hold") { for (const k of st.keys) await p.keyboard.down(keys[k]); await run(st.s * 1000); for (const k of st.keys) await p.keyboard.up(keys[k]); }
    else if (st.do === "walk") {
      // The game's own tap-to-walk (it finds a path round buildings), re-issued until he's there.
      const end = Date.now() + (st.max ?? 30) * 1000;
      while (Date.now() < end) {
        const d = await p.evaluate(([x, y]) => { const sc = window.__scene, pc = sc.pc; if (!sc.walkTo) sc.walkTo = { x, y, path: [], pathAt: 0, until: performance.now() + 20000 }; return Math.hypot(pc.x - x, pc.y - y); }, [st.x, st.y]);
        if (d < (st.r ?? 1.2)) break;
        await run(300);
      }
      await p.evaluate(() => { const sc = window.__scene; sc.walkTo = null; sc.pc.moveX = sc.pc.moveY = 0; });
    } else if (st.do === "follow") {
      // Walk to wherever the Next line points (window.__qaNext().at), re-read as he goes; logs the line it followed.
      const end = Date.now() + (st.max ?? 60) * 1000; let line = "";
      while (Date.now() < end) {
        const r = await p.evaluate((rr) => { const sc = window.__scene, pc = sc.pc, n = window.__qaNext && window.__qaNext(); if (!n || !n.at) return { done: true, line: n ? n.id + ": " + n.text : "none" }; const d = Math.hypot(pc.x - n.at.x, pc.y - n.at.y); if (d < rr) return { done: true, line: n.id + ": " + n.text }; if (!sc.walkTo || Math.hypot(sc.walkTo.x - n.at.x, sc.walkTo.y - n.at.y) > 0.3) sc.walkTo = { x: n.at.x, y: n.at.y, path: [], pathAt: 0, until: performance.now() + 20000 }; return { done: false, line: n.id + ": " + n.text }; }, st.r ?? 1.2);
        line = r.line; if (r.done) break;
        await run(300);
      }
      await p.evaluate(() => { const sc = window.__scene; sc.walkTo = null; sc.pc.moveX = sc.pc.moveY = 0; });
      fs.appendFileSync(path.join(OUT, "steps.log"), `follow: ${line}\n`);
    } else if (st.do === "dip") {
      // Pick the nearest pocket worth picking (no police, stewards, shopkeepers or players): walk up behind him, press it.
      // With "upto", keep at it (a different man each time where there is one) till he has that much or time's up.
      const upto = st.upto ?? 0, hardEnd = Date.now() + (st.upto ? (st.max ?? 300) : 0) * 1000;
      do {
      const end = Date.now() + 40 * 1000; let res = "nobody";
      while (Date.now() < end) {
        const r = await p.evaluate(() => { const sc = window.__scene, pc = sc.pc, s = sc.s; const ok = (a) => a.npc && !a.dead && !a.hiddenIn && !a.heldBy && a.money > 0 && !a.fb && !a.npc.shop && !/police|steward|dog|official/.test(a.npc.job || "") && a.downUntil <= s.tick; const t = Object.values(s.actors).filter(ok).sort((a, b) => Math.hypot(a.x - pc.x, a.y - pc.y) - Math.hypot(b.x - pc.x, b.y - pc.y))[0]; if (!t) return { done: true, res: "nobody" }; const d = Math.hypot(t.x - pc.x, t.y - pc.y); if (d < 1.3) { const o = sc.opts.find((q) => /pocket/i.test(q.label)); if (o) { const m0 = pc.money; sc.run(o); return { done: true, res: o.label + " (had £" + m0 + ")" }; } } sc.walkTo = { x: t.x, y: t.y, path: [], pathAt: 0, until: performance.now() + 20000 }; return { done: false, res: "walking to " + (t.name || t.id) }; });
        res = r.res; if (r.done) break;
        await run(300);
      }
      await p.evaluate(() => { const sc = window.__scene; sc.walkTo = null; sc.pc.moveX = sc.pc.moveY = 0; });
      await run(1500);
      const m = await p.evaluate(() => window.__scene.pc.money);
      fs.appendFileSync(path.join(OUT, "steps.log"), `dip: ${res} -> £${m}\n`);
      if (m >= upto || res === "nobody") break;
      } while (Date.now() < hardEnd);
    } else if (st.do === "tap") { const c = await toClient(st.x, st.y); await p.mouse.click(c.cx, c.cy); await run(400); }
    else if (st.do === "tp") { await p.evaluate(([x, y, adm]) => { const sc = window.__scene; sc.pc.x = x; sc.pc.y = y; sc.pc.moveX = sc.pc.moveY = 0; if (adm) sc.s.stadium.admitted = true; }, [st.x, st.y, !!st.admit]); await run((st.settle ?? 7) * 1000); }
    else if (st.do === "strike") { await p.evaluate(() => { const sc = window.__scene, pc = sc.pc; const t = Object.values(sc.s.actors).filter((a) => a.npc && !a.dead && !a.hiddenIn && a.id !== pc.id).sort((a, b) => Math.hypot(a.x - pc.x, a.y - pc.y) - Math.hypot(b.x - pc.x, b.y - pc.y))[0]; if (t) { pc.x = t.x + 0.8; pc.y = t.y; sc.run({ label: "Punch", priority: 1, action: { verb: "strike", actor: pc.id, target: { k: "actor", id: t.id } } }); } }); await run(st.ms ?? 700); }
    else if (st.do === "eval") { const r = await p.evaluate(async (js) => { try { return String(await new Function("sc", js)(window.__scene)); } catch (e) { return "ERROR " + e.message; } }, st.js); fs.appendFileSync(path.join(OUT, "steps.log"), `eval: ${r}\n`); await run(st.ms ?? 500); }
    else if (st.do === "fast") { await p.evaluate((n) => window.__fast(n), st.s); await run(1500); }
    else if (st.do === "click") { if (await p.isVisible(st.sel)) await p.click(st.sel, { timeout: 3000 }).catch(() => fs.appendFileSync(path.join(OUT, "steps.log"), `click ${st.sel}: WENT AWAY\n`)); else fs.appendFileSync(path.join(OUT, "steps.log"), `click ${st.sel}: NOT VISIBLE\n`); await run(500); }
    else if (st.do === "hud") {
      // The HUD's footprint: the share of the screen under any visible piece of it (a 2 px grid over the union of their boxes).
      const m = await p.evaluate(() => {
        const sel = "#score,#plan,#fst,#where,#eye,#track,#todo,#money,#right button,#radarBox,#ticker .line,#hint,#toast,#speed,#refBar button,#actHint,#instBtn,#hit,#throw,#bagBtn,#useBtn,#moreBtn,#act,#custody,#itemCard,#chainStrap,#useBanner,#lineBtn,#combatBtn,#dogBar button,#ring .rb,#ring .who,.ticked";
        const W = window.innerWidth, H = window.innerHeight, G = 2, cols = Math.ceil(W / G), rows = Math.ceil(H / G), grid = new Uint8Array(cols * rows), parts = [];
        for (const el of document.querySelectorAll(sel)) {
          const cs = getComputedStyle(el), r = el.getBoundingClientRect();
          if (el.hidden || cs.display === "none" || cs.visibility === "hidden" || +cs.opacity < 0.05 || r.width < 2 || r.height < 2 || el.closest("[hidden]")) continue;
          const x0 = Math.max(0, Math.floor(r.left / G)), x1 = Math.min(cols, Math.ceil(r.right / G)), y0 = Math.max(0, Math.floor(r.top / G)), y1 = Math.min(rows, Math.ceil(r.bottom / G));
          for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) grid[y * cols + x] = 1;
          // What a finger can land on: the button's own box, plus the invisible margin round it where it has one (.hit44).
          const btn = el.tagName === "BUTTON", bf = btn ? getComputedStyle(el, "::before") : null, has = !!bf && bf.content !== "none" && bf.position === "absolute";
          const m = has ? parseFloat(bf.top) || 0 : 0, mx = has ? parseFloat(bf.left) || 0 : 0;
          parts.push({ id: el.id || el.className || el.tagName, w: Math.round(r.width), h: Math.round(r.height), ...(btn ? { hitW: Math.round(r.width - 2 * mx), hitH: Math.round(r.height - 2 * m) } : {}), text: (el.textContent || "").trim().slice(0, 40) });
        }
        let n = 0; for (const v of grid) n += v;
        const sc = window.__scene, world = [...(sc.bubbles ?? []), ...(sc.boards ?? [])].filter((t) => t.visible && t.text).length;
        const btns = parts.filter((q) => q.hitW !== undefined), small = btns.filter((q) => q.hitW < 44 || q.hitH < 44);
        return { pct: Math.round((n / grid.length) * 1000) / 10, pieces: parts.length, worldText: world, buttons: btns.length, under44: small.map((q) => `${q.id} ${q.hitW}x${q.hitH}`), parts };
      });
      const f = path.join(OUT, "hud.json"), all = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : [];
      all.push({ name: st.name ?? "hud", ...m }); fs.writeFileSync(f, JSON.stringify(all, null, 1));
      fs.appendFileSync(path.join(OUT, "steps.log"), `hud ${st.name ?? ""}: ${m.pct}% of the screen, ${m.pieces} pieces, ${m.worldText} in the world; ${m.buttons} buttons, touch targets under 44 points: ${m.under44.length ? m.under44.join(", ") : "none"}\n`);
      await shot(`hud-${st.name ?? "x"}`);
    }
    else if (st.do === "press") {
      const box = (await p.isVisible(st.sel)) ? await p.locator(st.sel).first().boundingBox() : null;
      if (!box) fs.appendFileSync(path.join(OUT, "steps.log"), `press ${st.sel}: NOT VISIBLE\n`);
      else { await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down(); await run((st.s ?? 1) * 1000); await p.mouse.up(); }
      await run(300);
    }
    else if (st.do === "tapwho") {
      // A finger on the nearest person in the picture (not a call into the game): what a player's tap does.
      const c = await p.evaluate(([job, max, held]) => {
        const sc = window.__scene, pc = sc.pc, cam = sc.cameras.main, P = sc.P, d = window.devicePixelRatio || 1, r = sc.game.canvas.getBoundingClientRect();
        const cs = Object.values(sc.s.actors).filter((a) => a.id !== pc.id && !a.hiddenIn && a.npc && a.npc.job !== "dog" && (!job || job.split("|").includes(a.npc.job)) && !(a.dead && job !== "dead"))
          .map((a) => ({ a, d: Math.hypot(a.x - pc.x, a.y - pc.y), cx: r.left + (P.sx(a.x, a.y) - cam.worldView.x) * cam.zoom / d, cy: r.top + (P.sy(a.x, a.y, 0.9) - cam.worldView.y) * cam.zoom / d }))
          .filter((q) => q.d < (max ?? 12) && q.cx > window.innerWidth * (held ? 0.47 : 0.08) && q.cx < window.innerWidth - 10 && q.cy > 110 && q.cy < window.innerHeight - 190).sort((p1, p2) => p1.d - p2.d);
        return cs[0] ? { cx: cs[0].cx, cy: cs[0].cy, id: cs[0].a.id, name: cs[0].a.name } : null;
      }, [st.job ?? null, st.max ?? null, false]);
      if (!c) fs.appendFileSync(path.join(OUT, "steps.log"), "tapwho: NOBODY ON SCREEN TO TAP\n");
      else { await p.mouse.move(c.cx, c.cy); await p.mouse.down(); await run((st.s ?? 0) * 1000 + 60); await p.mouse.up(); fs.appendFileSync(path.join(OUT, "steps.log"), `tapwho: ${c.name} (${c.id})\n`); }
      await run(st.after ?? 500);
    }
    else if (st.do === "menus") {
      const m = await p.evaluate((reset) => { const m = window.__qa.menus, out = { sheets: [...m.sheets], rings: m.rings, taps: m.taps }; if (reset) { m.sheets.length = 0; m.rings = 0; m.taps = 0; } return out; }, !!st.reset);
      fs.appendFileSync(path.join(OUT, "steps.log"), `menus ${st.name ?? ""}: ${m.taps} taps, ${m.sheets.length} sheets${m.sheets.length ? " (" + m.sheets.join(", ") + ")" : ""}, ${m.rings} rings\n`);
    }
    else if (st.do === "close") { await p.evaluate(() => window.__scene.closeSheet()); await run(300); }
    else if (st.do === "act") {
      // Press the main button if it's there and nothing is covering it (a first-timer would be stopped by a sheet too).
      try { if (await p.isVisible("#act")) await p.click("#act", { timeout: 1500 }); } catch { fs.appendFileSync(path.join(OUT, "steps.log"), "act: button covered or gone\n"); await p.evaluate(() => window.__scene.closeSheet && window.__scene.closeSheet()); }
      await run(500);
    }
    else if (st.do === "option") {
      const lab = await p.evaluate((m) => { const sc = window.__scene, o = sc.opts.find((q) => q.label.toLowerCase().includes(m.toLowerCase())); if (o) { sc.run(o); return o.label; } return null; }, st.match);
      fs.appendFileSync(path.join(OUT, "steps.log"), `option ${st.match}: ${lab ?? "NOT OFFERED"}\n`);
      await run(500);
    } else if (st.do === "until") {
      if (st.speed) await setSpeed(st.speed);
      // max is in game seconds (headless rendering is slow, so the real time it takes varies).
      const stopAt = (await tick()) + (st.max ?? 300) * 60;
      // (And a limit in real time: if the day ends or the clock is held, game seconds stop coming.)
      // (It may already have happened while the step before this one was settling: that counts.)
      // (Anything since the last wait counts, wherever in the steps between it fell.)
      const past = await p.evaluate((n) => window.__qa.events.slice(n).map((e) => e.type), untilMark), at = past.indexOf(st.event);
      let hit = at >= 0; if (hit) untilMark += at + 1; const giveUp = Date.now() + (st.max ?? 300) * 4000 + 60000;
      while (!hit && (await tick()) < stopAt && Date.now() < giveUp) hit = await run(3000, (e) => e.type === st.event, st.every);
      if (st.speed) await setSpeed(1);
      if (at < 0) untilMark = seen;
      fs.appendFileSync(path.join(OUT, "steps.log"), `until ${st.event}: ${hit ? "reached" : "NOT reached"}\n`);
    }
    fs.appendFileSync(path.join(OUT, "steps.log"), `${JSON.stringify(st)} ${((Date.now() - t0) / 1000).toFixed(1)}s\n`);
  }
  await shot("end");
  // The verdict for a stress scenario: did it keep moving, and did the health watch see only what was meant?
  let verdict = null;
  {
    const t0 = await tick(); await run(3000); const t1 = await tick();
    // (A day that has just ended is shown ending for a few seconds before the paper comes up.)
    for (let i = 0; i < 8 && (await p.evaluate(() => !!window.__scene.s.stadium.ending && document.getElementById("ending").hidden)); i++) await run(1000);
    const h = await p.evaluate(() => ({ still: window.__qa.still, reports: window.__health ? window.__health.reports().map((r) => ({ kind: r.kind, msg: r.msg, n: r.n, tick: r.tick, state: r.state, stack: r.stack })) : null, state: window.__health ? window.__health.state() : null, ending: !!window.__scene.s.stadium.ending, endingShown: !document.getElementById("ending").hidden || !(document.getElementById("dead")?.hidden ?? true) }));
    const cfg = scen.stress, fails = [];
    if (cfg) {
      const expect = new Set([...(cfg.expect ?? []), ...(flag("--3d") ? cfg.expect3d ?? [] : [])]), seen = new Set((h.reports ?? []).map((r) => r.kind));
      if (!h.reports) fails.push("this build has no health watch");
      if (h.still.max > (cfg.maxStill ?? 12) * 1000) fails.push(`the clock stood still for ${(h.still.max / 1000).toFixed(1)} s at tick ${h.still.at} (${h.still.why}); limit ${cfg.maxStill ?? 12} s`);
      for (const r of h.reports ?? []) if (!expect.has(r.kind)) fails.push(`unexpected ${r.kind} report: ${r.msg}`);
      for (const k of expect) if (!seen.has(k)) fails.push(`expected a ${k} report and saw none`);
      if (errors.length && !cfg.allowErrors) fails.push(`${errors.length} uncaught page error(s): ${errors[0]}`);
      if (h.ending && !h.endingShown) fails.push("the day has ended and the ending is not on screen");
      if (!h.ending && t1 <= t0 && !(h.state?.pausers ?? []).length) fails.push(`not moving at the end (tick ${t1}, speed ${h.state?.speed})`);
      verdict = { pass: fails.length === 0, fails };
    }
    fs.writeFileSync(path.join(OUT, "health.json"), JSON.stringify({ verdict, longestStillMs: Math.round(h.still.max), stillAtTick: h.still.at, stillWhy: h.still.why, movedAtEnd: t1 > t0, reports: h.reports, state: h.state, pageErrors: errors }, null, 1));
    console.log(`health: longest still ${(h.still.max / 1000).toFixed(1)} s (${h.still.why || "-"}), ${h.reports ? h.reports.length : "no"} report(s)${h.reports?.length ? ": " + h.reports.map((r) => `${r.kind}${r.n > 1 ? " x" + r.n : ""}`).join(", ") : ""}`);
  }
  // Everything the critics and the metrics need.
  const dump = await p.evaluate(() => { const st = window.__scene.s.stadium; return { qa: window.__qa, causes: (st.causes ?? []).map((c) => ({ ...c, onscreen: window.__qa.onscreen?.[c.id] ?? null })), chainBest: st.chainBest ?? null, rec: window.__recording ? window.__recording() : null, fp: window.__fingerprint ? window.__fingerprint() : null, tick: window.__scene.s.tick, schemes: st.schemes ?? {}, info: window.__three?.renderer?.info?.render ?? null }; });
  fs.writeFileSync(path.join(OUT, "events.jsonl"), dump.qa.events.map((e) => JSON.stringify(e)).join("\n"));
  fs.writeFileSync(path.join(OUT, "samples.json"), JSON.stringify(dump.qa.samples));
  fs.writeFileSync(path.join(OUT, "audio.json"), JSON.stringify(await p.evaluate(() => window.__audioLog ?? [])));
  fs.writeFileSync(path.join(OUT, "npcs.json"), JSON.stringify(dump.qa.npcs));
  fs.writeFileSync(path.join(OUT, "causes.json"), JSON.stringify({ causes: dump.causes, best: dump.chainBest }, null, 1));
  fs.writeFileSync(path.join(OUT, "schemes.json"), JSON.stringify(dump.schemes, null, 1));
  fs.writeFileSync(path.join(OUT, "recording.json"), JSON.stringify(dump.rec));
  fs.writeFileSync(path.join(OUT, "session.json"), JSON.stringify({ scenario: scen.name, seed: scen.seed, url, device: flag("--landscape") ? "iPhone 13 landscape" : "iPhone 13", threeD: flag("--3d"), endTick: dump.tick, fingerprint: dump.fp, errors, shots, renderInfo: dump.info }, null, 1));
  if (filmTimer) clearInterval(filmTimer);
  if (scen.film) {
    await ctx.close();
    try {
      const vd = path.join(OUT, "video"), f = fs.readdirSync(vd).find((x) => x.endsWith(".webm"));
      if (f) {
        fs.renameSync(path.join(vd, f), path.join(OUT, "film.webm")); fs.rmSync(vd, { recursive: true, force: true });
        fs.mkdirSync(path.join(OUT, "film"), { recursive: true });
        execFileSync("ffmpeg", ["-loglevel", "error", "-i", path.join(OUT, "film.webm"), "-vf", `fps=${scen.filmFps ?? 10}`, path.join(OUT, "film", "%04d.png")]);
        fs.writeFileSync(path.join(OUT, "timeline.json"), JSON.stringify({ fps: scen.filmFps ?? 10, note: "film frame N is at (N-1)/fps seconds of real time; ms/tick pairs map real time to game ticks (60 a second at 1x)", timeline }));
      }
    } catch (e) { console.error("film: " + String(e).slice(0, 200)); }
  }
  await b.close(); srv?.close();
  // The contact sheet and the numbers.
  try { execFileSync("python3", [path.join(__dirname, "sheet.py"), OUT], { stdio: "inherit" }); } catch (e) { console.error("contact sheet failed", e.message); }
  try { execFileSync("npx", ["tsx", path.join(__dirname, "metrics.ts"), OUT], { stdio: "inherit", cwd: ROOT }); } catch (e) { console.error("metrics failed", e.message); }
  console.log(`${OUT}  (${shots} frames, ${dump.qa.events.length} events, ${errors.length} page errors)`);
  if (verdict) { console.log(verdict.pass ? `PASS ${tag}` : `FAIL ${tag}\n  ${verdict.fails.join("\n  ")}`); if (!verdict.pass) process.exitCode = 1; }
})();
