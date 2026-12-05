// The game's own health. Nothing is allowed to leave it stopped.
//
// A phone can stop this game in three ways the sim never sees:
//   1. something throws inside a frame, and the engine never asks for another one (it asks for the next
//      frame only after this one returns);
//   2. a pause (a sheet, a phone call, a mini-game) whose way back never arrives, so the clock sits at 0;
//   3. the frames keep coming but the sim's clock does not move.
// This file watches for all three from a timer of its own (so it still runs when the frames have stopped),
// puts the game back in motion, and keeps a record of what it found: a short trail of what led up to it,
// kept on the phone and sent to the error service if one is set up. The record can be read and copied from
// the menu (Diagnostics), which is plain HTML and works whatever state the game is in.
//
// The judging (`Watch`) knows nothing of the browser, so it can be tested on its own.

export interface Crumb { at: number; k: string; d?: string }
export interface Report {
  kind: string; msg: string; when: string; tick: number; n: number;
  state: Record<string, unknown>; crumbs: Crumb[]; stack?: string;
}

/** What the watchdog is told about the game, twice a second. */
export interface Probe {
  /** The page is on screen (a hidden page gets no frames, and that is not a fault). */
  visible: boolean;
  /** Play has begun (the start button has been pressed) and has not ended. */
  playing: boolean;
  /** When the scene last drew a frame (ms, same clock as `now`). */
  frameAt: number;
  /** The browser is handing out frames at all (a plain frame request of the watch's own came back lately).
   *  When it is not (the phone's own menus over the page, the page half away), nobody gets frames and no
   *  frame loop is to blame. */
  browserFrames: boolean;
  tick: number;
  speed: number;
  /** Whatever is on screen and entitled to hold the game still: "sheet:bag", "call", "mini", "drain"... */
  pausers: string[];
  /** A phone call: how long its card has been up, and how long since it last moved on (0 when none). */
  callAge: number; callIdle: number;
  /** A cutscene is marked as running, and whether it has a shot on screen. */
  scene: boolean; cine: boolean;
}
export type FindingKind = "loop" | "pause" | "sim" | "call" | "scene";
export interface Finding { kind: FindingKind; msg: string }

export const LIMITS = {
  /** No frame for this long, on a visible page: the frames have stopped. */
  loopMs: 2500,
  /** Speed 0 with nothing on screen holding it, for this long: a stranded pause. */
  pauseMs: 1500,
  /** Frames arriving and speed above 0, but the same tick for this long: the sim is stuck. */
  simMs: 4000,
  /** A call that has not moved on (no new line, no answer) for this long, or has been up this long in all. */
  callIdleMs: 15000, callMs: 90000,
  /** A cutscene flagged as running with no shot on screen for this long. */
  sceneMs: 3000,
};

/** Decides whether the game is stuck. Call `check` regularly; it reports each jam once, and again only
 *  if it is still jammed after the cure has had time to work. */
export class Watch {
  private pauseSince = 0; private simSince = 0; private sceneSince = 0;
  private lastTick = -1;
  private quietUntil: Partial<Record<FindingKind, number>> = {};
  private wasHidden = true;
  check(now: number, p: Probe): Finding[] {
    if (!p.visible) { this.wasHidden = true; this.reset(); return []; }
    // Just back on screen: frames take a moment to start again.
    if (this.wasHidden) { this.wasHidden = false; this.reset(); this.quietUntil.loop = now + LIMITS.loopMs; return []; }
    const out: Finding[] = [];
    const say = (kind: FindingKind, msg: string, again: number) => {
      if (now < (this.quietUntil[kind] ?? 0)) return;
      this.quietUntil[kind] = now + again; out.push({ kind, msg });
    };
    const framesStopped = now - p.frameAt > LIMITS.loopMs;
    if (framesStopped && p.browserFrames) say("loop", `no frame for ${Math.round(now - p.frameAt)} ms`, LIMITS.loopMs * 2);

    if (p.playing && p.speed === 0 && p.pausers.length === 0) {
      if (!this.pauseSince) this.pauseSince = now;
      else if (now - this.pauseSince >= LIMITS.pauseMs) { say("pause", `speed 0 with nothing on screen for ${Math.round(now - this.pauseSince)} ms`, LIMITS.pauseMs * 2); }
    } else this.pauseSince = 0;

    if (p.playing && p.speed > 0 && !framesStopped && p.tick === this.lastTick) {
      if (!this.simSince) this.simSince = now;
      else if (now - this.simSince >= LIMITS.simMs) say("sim", `tick ${p.tick} has not moved for ${Math.round(now - this.simSince)} ms at speed ${p.speed}`, LIMITS.simMs * 2);
    } else this.simSince = 0;
    this.lastTick = p.tick;

    if (p.callAge > LIMITS.callMs) say("call", `a call has been up for ${Math.round(p.callAge / 1000)} s`, 5000);
    else if (p.callIdle > LIMITS.callIdleMs) say("call", `a call has not moved on for ${Math.round(p.callIdle / 1000)} s`, 5000);

    if (p.scene && !p.cine) {
      if (!this.sceneSince) this.sceneSince = now;
      else if (now - this.sceneSince >= LIMITS.sceneMs) say("scene", "a cutscene is marked as running with nothing showing", LIMITS.sceneMs * 2);
    } else this.sceneSince = 0;
    return out;
  }
  private reset(): void { this.pauseSince = 0; this.simSince = 0; this.sceneSince = 0; this.lastTick = -1; }
}

// ---------- The record ----------

const CRUMBS = 60, REPORTS = 30, KEPT = 8, STORE = "kd-health";
const crumbs: Crumb[] = [];
const reports: Report[] = [];
const lastSent = new Map<string, number>();
let tickOf: () => number = () => 0;
let sink: ((r: Report, err?: unknown) => void) | null = null;
let onReport: ((r: Report) => void) | null = null;
const clock = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

/** Something worth knowing afterwards: a sheet opened, a call began, the speed changed. Cheap. */
export function crumb(k: string, d?: string): void {
  const last = crumbs[crumbs.length - 1];
  if (last && last.k === k && last.d === d) { last.at = Math.round(clock()); return; }
  crumbs.push({ at: Math.round(clock()), k, d });
  if (crumbs.length > CRUMBS) crumbs.shift();
}

/** Record a fault. The same fault inside twenty seconds is counted, not recorded again. */
export function report(kind: string, msg: string, state: Record<string, unknown> = {}, err?: unknown): Report | null {
  const key = `${kind}|${msg.replace(/\d+/g, "#")}`, now = clock();
  const prev = reports.find((r) => `${r.kind}|${r.msg.replace(/\d+/g, "#")}` === key);
  if (prev && now - (lastSent.get(key) ?? -1e9) < 20000) { prev.n++; return null; }
  lastSent.set(key, now);
  const stack = err instanceof Error && err.stack ? String(err.stack).split("\n").slice(0, 12).join("\n") : undefined;
  const r: Report = { kind, msg: msg.slice(0, 300), when: new Date().toISOString(), tick: tickOf(), n: 1, state, crumbs: crumbs.slice(-25), stack };
  reports.push(r);
  if (reports.length > REPORTS) reports.shift();
  crumb("report", `${kind}: ${msg.slice(0, 80)}`);
  // Kept on the phone, so a report survives the reload a frozen game usually gets.
  try { localStorage.setItem(STORE, JSON.stringify(reports.slice(-KEPT).map((x) => ({ ...x, crumbs: x.crumbs.slice(-12) })))); } catch { /* storage full or blocked */ }
  try { sink?.(r, err); } catch { /* the error service must never be the error */ }
  try { onReport?.(r); } catch { /* nor the panel */ }
  return r;
}

/** Reports from earlier sessions on this phone (read once at start-up). */
export function earlier(): Report[] {
  try { const v = JSON.parse(localStorage.getItem(STORE) ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
}
export const allReports = (): readonly Report[] => reports;
export const allCrumbs = (): readonly Crumb[] => crumbs;

/** Where reports go besides the phone (the error service), and who else wants to know. */
export function setSink(f: typeof sink): void { sink = f; }
export function setTickSource(f: () => number): void { tickOf = f; }
export function setOnReport(f: typeof onReport): void { onReport = f; }

/** Run a piece of a frame; if it throws, record it and carry on with the rest of the frame. False if it threw. */
export function guard(name: string, f: () => void): boolean {
  try { f(); return true; } catch (e) { report("error", `${name}: ${e instanceof Error ? e.message : String(e)}`, {}, e); return false; }
}
/** The same for a listener: one that throws must not stop whatever called it (the sim, mid-step). */
export function guarded<A extends unknown[]>(name: string, f: (...a: A) => void): (...a: A) => void {
  return (...a: A) => { try { f(...a); } catch (e) { report("error", `${name}: ${e instanceof Error ? e.message : String(e)}`, {}, e); } };
}

// ---------- The frame loop ----------

interface Raf { callback: ((t: number) => void) | null; start: (cb: (t: number) => void, ...rest: unknown[]) => void }
interface Loop { raf: Raf; sleep(): void; wake(seamless?: boolean): void }

/** The engine asks for the next frame only after this one returns, so one thing thrown in one frame
 *  stops the game for good. Catch it at the top instead: record it and let the next frame come. */
export function protectLoop(loop: Loop): void {
  const raf = loop.raf, wrapped = new WeakSet<object>();
  const wrap = (cb: (t: number) => void) => {
    if (wrapped.has(cb)) return cb;
    const w = (t: number) => { try { cb(t); } catch (e) { report("error", `frame: ${e instanceof Error ? e.message : String(e)}`, {}, e); } };
    wrapped.add(w);
    return w;
  };
  const start = raf.start;
  raf.start = function (this: Raf, cb: (t: number) => void, ...rest: unknown[]) { return start.call(this, wrap(cb), ...rest); };
  if (raf.callback) raf.callback = wrap(raf.callback);
}
/** Frames have stopped for some other reason: stop the loop properly and start it again. */
export function restartLoop(loop: Loop): void {
  try { loop.sleep(); loop.wake(true); } catch (e) { report("error", `restart: ${e instanceof Error ? e.message : String(e)}`, {}, e); }
}

/** Everything thrown anywhere that nobody caught, and every promise that failed unheard. */
let errorsOn = false;
export function watchErrors(): void {
  if (errorsOn) return;
  errorsOn = true;
  window.addEventListener("error", (e) => {
    // (Pictures and scripts that fail to load arrive here too, with no error object: not ours to report.)
    if (!e.error && !e.message) return;
    report("error", `uncaught: ${e.message || String(e.error)}`, { at: `${(e.filename ?? "").split("/").pop()}:${e.lineno}:${e.colno}` }, e.error);
  });
  window.addEventListener("unhandledrejection", (e) => {
    const r = e.reason;
    report("error", `promise: ${r instanceof Error ? r.message : String(r)}`, {}, r);
  });
}

// ---------- On screen ----------

const fmtAgo = (iso: string) => { const s = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000)); return s < 90 ? `${s}s ago` : s < 5400 ? `${Math.round(s / 60)}m ago` : iso.slice(0, 16).replace("T", " "); };

/** The whole record as text, for the clipboard: this is what gets sent to whoever is fixing it. */
export function reportText(build: string, live: Record<string, unknown>, old: Report[]): string {
  const one = (r: Report) => `[${r.when}] ${r.kind}${r.n > 1 ? ` x${r.n}` : ""} at tick ${r.tick}: ${r.msg}\n  state ${JSON.stringify(r.state)}${r.stack ? `\n  ${r.stack.replace(/\n/g, "\n  ")}` : ""}\n  trail ${r.crumbs.map((c) => `${(c.at / 1000).toFixed(1)}s ${c.k}${c.d ? `(${c.d})` : ""}`).join(" > ")}`;
  return [
    `Quest of Glory diagnostics, build ${build}`,
    `${new Date().toISOString()}  ${navigator.userAgent}`,
    `screen ${window.innerWidth}x${window.innerHeight} @${window.devicePixelRatio}  ${location.search || "(no switches)"}`,
    `now ${JSON.stringify(live)}`,
    `trail ${crumbs.slice(-30).map((c) => `${(c.at / 1000).toFixed(1)}s ${c.k}${c.d ? `(${c.d})` : ""}`).join(" > ")}`,
    reports.length ? `THIS SESSION (${reports.length})` : "THIS SESSION: nothing recorded",
    ...reports.map(one),
    ...(old.length ? [`EARLIER ON THIS PHONE (${old.length})`, ...old.map(one)] : []),
  ].join("\n");
}

export interface PanelHooks { build: string; live: () => Record<string, unknown>; unstick: () => void; old: Report[] }

/** The diagnostics panel, and the one-line strip (`?diag`). Plain HTML over everything, on its own timer. */
export class Panel {
  el: HTMLDivElement | null = null;
  strip: HTMLDivElement | null = null;
  private timer = 0;
  constructor(private h: PanelHooks) {}
  get open(): boolean { return !!this.el; }
  show(): void {
    if (this.el) return;
    const el = document.createElement("div");
    el.id = "diag";
    Object.assign(el.style, { position: "fixed", inset: "0", zIndex: "95", overflow: "auto", background: "rgba(8,10,12,.96)", color: "#dfe6ee", font: "500 12px/1.45 ui-monospace, Menlo, monospace", padding: "max(12px, env(safe-area-inset-top, 0px)) 12px 24px", WebkitOverflowScrolling: "touch", userSelect: "text", WebkitUserSelect: "text" } as Partial<CSSStyleDeclaration>);
    const btn = "font:700 14px system-ui,sans-serif;padding:11px 14px;margin:0 8px 8px 0;border:2px solid #000;background:#f2c94c;color:#111";
    el.innerHTML = `<div style="font:800 16px system-ui,sans-serif;margin-bottom:8px">Diagnostics</div>
      <div><button data-d="copy" style="${btn}">Copy report</button><button data-d="unstick" style="${btn};background:#c8102e;color:#fff">Unstick the game</button><button data-d="close" style="${btn};background:#2a3340;color:#fff">Close</button></div>
      <div data-d="note" style="min-height:1.4em;color:#7dffa8"></div><pre data-d="live" style="white-space:pre-wrap;margin:6px 0"></pre><pre data-d="list" style="white-space:pre-wrap;margin:6px 0"></pre>`;
    const note = el.querySelector('[data-d="note"]') as HTMLElement;
    el.addEventListener("click", (ev) => {
      const k = ((ev.target as HTMLElement).closest("button") as HTMLElement | null)?.dataset.d;
      if (k === "close") this.hide();
      if (k === "unstick") { this.h.unstick(); note.textContent = "Done: everything that could be holding the game has been let go."; }
      if (k === "copy") {
        const text = reportText(this.h.build, this.h.live(), this.h.old);
        const fallback = () => { const pre = el.querySelector('[data-d="list"]') as HTMLElement; pre.textContent = text; const r = document.createRange(); r.selectNodeContents(pre); getSelection()?.removeAllRanges(); getSelection()?.addRange(r); note.textContent = "Could not copy by itself: the text is selected below, copy it by hand."; };
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => { note.textContent = "Copied. Paste it to whoever is fixing the game."; }, fallback); else fallback();
      }
    });
    document.body.appendChild(el);
    this.el = el;
    this.render();
    this.timer = window.setInterval(() => this.render(), 500);
  }
  hide(): void { clearInterval(this.timer); this.el?.remove(); this.el = null; }
  private render(): void {
    if (!this.el) return;
    const live = this.h.live();
    (this.el.querySelector('[data-d="live"]') as HTMLElement).textContent = `build ${this.h.build}\n` + Object.entries(live).map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`).join("\n");
    const list = this.el.querySelector('[data-d="list"]') as HTMLElement;
    if (getSelection()?.toString()) return; // he is selecting the text: leave it be
    const one = (r: Report) => `${fmtAgo(r.when)}  ${r.kind}${r.n > 1 ? ` x${r.n}` : ""}  tick ${r.tick}\n  ${r.msg}`;
    list.textContent = (reports.length ? `RECORDED THIS SESSION\n${reports.slice().reverse().map(one).join("\n")}` : "Nothing has gone wrong this session.") + (this.h.old.length ? `\n\nEARLIER ON THIS PHONE\n${this.h.old.slice().reverse().map(one).join("\n")}` : "");
  }
  /** One small line at the very top, for a test session: clock, speed, frames a second, faults so far. */
  showStrip(): void {
    if (this.strip) return;
    const s = document.createElement("div");
    s.id = "diagStrip";
    Object.assign(s.style, { position: "fixed", left: "0", right: "0", top: "0", zIndex: "94", padding: "max(2px, env(safe-area-inset-top, 0px)) 6px 2px", background: "rgba(0,0,0,.6)", color: "#7dffa8", font: "600 10px/1.2 ui-monospace, Menlo, monospace", pointerEvents: "none", whiteSpace: "nowrap", overflow: "hidden" } as Partial<CSSStyleDeclaration>);
    document.body.appendChild(s);
    this.strip = s;
  }
  setStrip(text: string, bad: boolean): void { if (this.strip) { this.strip.textContent = text; this.strip.style.color = bad ? "#ff8a70" : "#7dffa8"; } }
}

// ---------- The black box ----------
// A page iOS kills (out of memory, usually) leaves no error behind: the game is simply gone, and the next load starts
// afresh (owner, 4 Dec: "Game just crashed when I gave a knife to England", and nothing reached the error service). So
// every two seconds the page writes down what it is doing; leaving properly (the app put away, the tab closed) marks the
// note closed. A note still open at the next load is a page that died mid-play, and it is reported with that note.
const BOX = "kd-box";
// (Started at page load, before the ground is built, so a page that dies or sticks while building is reported too:
// owner, 5 Dec, a crash at kick-off and then a game stuck at "Still building the ground", and nothing ever arrived,
// because the box only opened once the ground was up. The scene hands over its fuller note when it can.)
let boxState: () => Record<string, unknown> = () => ({ stage: "building" });
let boxOn = false;
export function startBlackBox(state?: () => Record<string, unknown>): void {
  if (state) boxState = state;
  if (boxOn) return;
  boxOn = true;
  let old: { when: number; tick: number; state: Record<string, unknown>; crumbs: Crumb[]; closed: boolean } | null = null;
  try { old = JSON.parse(localStorage.getItem(BOX) ?? "null"); } catch { old = null; }
  if (old && !old.closed && Date.now() - old.when < 30 * 60 * 1000) {
    const was = crumbs.splice(0, crumbs.length, ...(old.crumbs ?? []));
    report("died", "the page died during play (killed by the phone, or frozen and reloaded)", { ...old.state, secsBeforeReload: Math.round((Date.now() - old.when) / 1000), lastTick: old.tick });
    crumbs.splice(0, crumbs.length, ...was);
  }
  let closed = false;
  const write = () => { try { localStorage.setItem(BOX, JSON.stringify({ when: Date.now(), tick: tickOf(), state: boxState(), crumbs: crumbs.slice(-20), closed })); } catch { /* storage full or blocked */ } };
  const close = () => { closed = true; write(); };
  addEventListener("pagehide", close);
  document.addEventListener("visibilitychange", () => { if (document.hidden) close(); else { closed = false; write(); } });
  setInterval(() => { if (!document.hidden) write(); }, 2000);
  write();
}
