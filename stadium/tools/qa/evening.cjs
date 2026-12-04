#!/usr/bin/env node
// Plays the evening after the match (WP8) by itself in a phone-sized browser, one branch at a time, and keeps a
// frame of every line and every choice.
//
//   node tools/qa/evening.cjs NAME '{"win":true,"facts":["riot","ball_exploding"]}' 'gun,up,oi,out' [--sound] [--real] [--from home] [--burst 6]
//
// The second argument is the day the news is about (laid over the real day's digest); the third is what the
// scripted player presses at each choice, in order (ids: gun, up, kids, oi, watch, shoot_him, shoot_her, out, leave,
// run; "wait" lets a choice time out by itself; "tapfloor" taps the carpet to walk). Each line is looked at and
// then moved on with Next, unless --real, which lets every line run its own length. --from SCENE skips the scenes
// before it (news, coach, home). --burst N keeps N more frames of every line upstairs (the landing and the bedroom),
// a twelfth of a second apart: what is going on up there is motion, and one frame does not show it.
// Frames, the lines said and the outcome go to qa-out/evening-NAME/.
const { chromium, devices } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const [name, dj = "{}", picks = ""] = process.argv.slice(2).filter((a, i, all) => !a.startsWith("--") && !["--film", "--from", "--burst"].includes(all[i - 1]));
const opt = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const from = opt("--from"), burst = Number(opt("--burst") ?? 0);
const real = process.argv.includes("--real"), sound = process.argv.includes("--sound");
const ROOT = path.resolve(__dirname, "../.."), OUT = path.join(ROOT, "qa-out", `evening-${name}`);
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const types = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".mp3": "audio/mpeg" };
const srv = http.createServer((q, r) => { const p = path.join(process.env.QA_DIST ? path.resolve(process.env.QA_DIST) : path.join(ROOT, "dist/stadium"), decodeURIComponent(q.url.split("?")[0])); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { "content-type": types[path.extname(p)] ?? "application/octet-stream" }); r.end(b); } }); });
srv.listen(0, async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ ...devices["iPhone 13"], deviceScaleFactor: 1 }), p = await ctx.newPage();
  const errors = [];
  await p.route(/sentry\.io\//, (r) => r.abort());
  p.on("pageerror", (e) => errors.push(String(e.message).slice(0, 300)));
  await p.goto(`http://127.0.0.1:${srv.address().port}/local.html?noopening${sound ? "" : "&mute"}&noswoop&seed=qa-evening&3d=0&noevening`, { waitUntil: "load" });
  await p.waitForFunction(() => window.__scene, null, { timeout: 240000 });
  await p.waitForFunction(() => window.__scene.started, null, { timeout: 60000 }); await p.waitForTimeout(2600);
  // --film FACT: two and a half seconds of whatever is on screen kept as footage of FACT first (highlights.ts), so the
  // news has something to play while that fact is read.
  { const fi = process.argv.indexOf("--film"); if (fi > 0) { await p.evaluate((f) => window.__hl.want([f], 0, 0), process.argv[fi + 1]); await p.waitForTimeout(3500); } }
  await p.evaluate((d) => window.__evening(d), JSON.parse(dj));
  const todo = picks.split(",").filter(Boolean), log = [];
  let n = 0, said = 0, lastChoice = "", t0 = Date.now(), lastMark = "";
  const shot = async (what) => { const f = `${String(++n).padStart(3, "0")}-${what.replace(/[^a-z0-9_:-]/gi, "_")}.png`; await p.screenshot({ path: path.join(OUT, f) }); log.push(f); };
  for (;;) {
    if (Date.now() - t0 > 600000) { errors.push("timed out"); break; }
    const st = await p.evaluate(() => (window.__eveningDone !== undefined ? { over: true, home: window.__eveningDone } : { ...window.__ev.state, cap: document.querySelector("#evening")?.innerText ?? "" }));
    if (st.over) { log.push(`OUTCOME ${JSON.stringify(st.home)}`); break; }
    if (from && st.scene !== from && ["news", "coach", "home"].indexOf(st.scene) < ["news", "coach", "home"].indexOf(from)) { await p.click("[data-ev=skip]").catch(() => {}); await p.waitForTimeout(250); continue; }
    if (st.said.length > said) {
      for (const k of st.said.slice(said, -1)) log.push(`  said ${k} (no frame: it was moved on before one was taken)`);
      said = st.said.length;
      await p.waitForTimeout(250);
      await shot(`${st.mark}--${st.said[said - 1]}`);
      log.push(`  said ${st.said[said - 1]}`);
      if (burst && /^home:(landing|bedroom|watch|oi)/.test(st.mark)) for (let k = 1; k <= burst; k++) { await p.waitForTimeout(60); await shot(`${st.mark}--${st.said[said - 1]}-b${k}`); }
      await p.waitForTimeout(300);
      if (!real) await p.click("[data-ev=next]").catch(() => {});
    } else if (st.choices.length && st.choices.join() + st.mark !== lastChoice) {
      lastChoice = st.choices.join() + st.mark;
      await p.waitForTimeout(300);
      await shot(`${st.mark}--CHOICE-${st.choices.join("-")}`);
      let pick = todo.shift() ?? st.choices[0];
      if (pick === "tapfloor") { const r = await p.evaluate(() => { const c = document.querySelector("#evening canvas").getBoundingClientRect(); return [c.left, c.top, c.width, c.height]; }); await p.mouse.click(r[0] + r[2] * 0.55, r[1] + r[3] * 0.5); await p.waitForTimeout(2500); await shot(`${st.mark}--walked`); pick = todo.shift() ?? st.choices[0]; }
      log.push(`CHOICE ${st.choices.join(" | ")} -> ${pick}`);
      if (pick !== "wait") await p.click(`[data-ev=${pick}]`);
    } else if (st.mark !== lastMark) {
      lastMark = st.mark;
      if (/window|shoot|card|out$|done|garden/.test(st.mark)) { await p.waitForTimeout(500); await shot(st.mark); }
    } else if (!real && !st.choices.length && !st.mark.startsWith('home:garden')) await p.click("[data-ev=next]").catch(() => {});
    // (The garden has no words: a frame every so often instead.)
    if (st.mark.startsWith('home:garden') && Date.now() - (shot.last ?? 0) > 450) { shot.last = Date.now(); await shot(st.mark + '-t'); }
    await p.waitForTimeout(180);
  }
  await p.waitForTimeout(600); await p.screenshot({ path: path.join(OUT, "zzz-after.png") });
  fs.writeFileSync(path.join(OUT, "log.txt"), log.join("\n") + (errors.length ? `\nERRORS\n${errors.join("\n")}` : "") + "\n");
  console.log(`${name}: ${n} frames, ${said} lines, ${errors.length} errors; ${log[log.length - 1]}`);
  await b.close(); srv.close(); process.exit(errors.length ? 1 : 0);
});
