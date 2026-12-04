// The evening after the match (WP8; bible, section 12).
//
//   England through:  Krunch News (the result is the story; what happened is an afterthought), the coach (he
//                     hears himself described, Shezleigh rings, the police knock at her end), and home, which is
//                     played: the front room, the shotgun on the sofa, the landing (what is heard through the
//                     door), the bedroom (what is going on in it, shown) and what he does there, and
//                     what he tells the kids afterwards.
//   England out:      Krunch News in mourning, the coach, and four years to wait.
//
// What is said comes from `stadium/aftermath.ts` (every line authored and recorded). This file is the picture:
// a small stage of its own laid over the page, drawn on one plain canvas with the game's own art and played
// through the game's own sound, so a phone never holds a second game engine. A tap is "next line"; "Skip scene"
// moves on. The game underneath stands still until `done` is called.
import { bulletin, HOME_DEFAULT, kidsScene, LINES, STRAPS, type Digest, type HomeResult, type Who } from "../stadium/aftermath";
import type { Audio, Clip } from "./audio";
import { crumb } from "./health";
import { pool as drawPool } from "./liquid";
import { assetURL } from "./packs";

/** The game's pools of blood, on this stage's plain canvas. */
const onCanvas = (c: CanvasRenderingContext2D) => {
  const g = {
    fillStyle(col: number, a = 1) { c.fillStyle = `rgba(${(col >> 16) & 255},${(col >> 8) & 255},${col & 255},${a})`; return g; },
    fillTriangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x2, y2); c.fill(); return g; },
    fillEllipse(x: number, y: number, w: number, h: number) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, w / 2), Math.max(0.1, h / 2), 0, 0, 6.3); c.fill(); return g; },
  };
  return g;
};

const LW = 400, LH = 300, K = 3;
const NAMES: Record<Who, [string, string]> = {
  pen: ["Penelope Gristle", "#ff8f9c"], clive: ["Clive Bladder, at the ground", "#ffd166"], g: ["Grozz", "#ffffff"], w: ["Shezleigh", "#ff9ee0"],
  jr: ["Grozzy Jr", "#9be8ff"], scr: ["Screnton", "#b6ffb0"], cop: ["The officer", "#9db8ff"], radio: ["His radio", "#bdbdbd"],
};
// S, SE, E, NE, N, NW, W, SW
const DIR = { S: 0, SE: 1, E: 2, NE: 3, N: 4, NW: 5, W: 6, SW: 7 } as const;
const ease = (k: number) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

interface Node { z: number; on: boolean; draw(c: CanvasRenderingContext2D, now: number): void }
type Img = HTMLImageElement;

/** A picture, or one cell of a sheet, somewhere on the stage. */
class Pic implements Node {
  z = 10; on = true; x = 0; y = 0; ox = 0; oy = 0; scale = 1; rot = 0; alpha = 1; flip = false;
  /** A cut-out of the picture (source pixels); the whole of it if not given. */
  src: [number, number, number, number] | null = null;
  constructor(public img: Img | null) {}
  at(x: number, y: number) { this.x = x; this.y = y; return this; }
  set(o: Partial<Pic>) { Object.assign(this, o); return this; }
  draw(c: CanvasRenderingContext2D): void {
    const im = this.img;
    if (!im || !im.naturalWidth || this.alpha <= 0) return;
    const [sx, sy, sw, sh] = this.src ?? [0, 0, im.naturalWidth, im.naturalHeight];
    c.save(); c.globalAlpha = this.alpha; c.translate(this.x, this.y);
    if (this.rot) c.rotate(this.rot);
    c.scale(this.flip ? -this.scale : this.scale, this.scale);
    c.drawImage(im, sx, sy, sw, sh, -sw * this.ox, -sh * this.oy, sw, sh);
    c.restore();
  }
}

/** One of the cast: a sheet for each thing he does, a row of it for each way he faces. */
class Person implements Node {
  z = 100; on = true; x = 0; y = 0; dir = 0; alpha = 1; rot = 0;
  private anim = "rot"; private t0 = 0; private fps = 8; private loop = true;
  /** Rows of his picture not drawn, from the top (a head that is no longer there). */
  cropTop = 0;
  constructor(private ev: Evening, public base: string, x: number, y: number, dir: number, public scale = 1, private cell = 88) { this.x = x; this.y = y; this.dir = dir; }
  has(a: string) { return !!this.ev.img(`art/${this.base}-${a}.png`)?.naturalWidth; }
  face(d: number) { this.dir = d; this.play(this.has("idle") ? "idle" : "rot", true, 6); }
  play(a: string, loop = true, fps = 9) { if (!this.has(a)) a = "rot"; this.anim = a; this.loop = loop; this.fps = fps; this.t0 = performance.now(); }
  get head() { return { x: this.x, y: this.y - this.cell * this.scale * 0.72 }; }
  async walk(x: number, y: number, speed = 70): Promise<void> {
    const dx = x - this.x, dy = y - this.y, d = Math.hypot(dx, dy);
    if (d < 1) return;
    this.dir = ((Math.round((Math.PI / 2 - Math.atan2(dy, dx)) / (Math.PI / 4)) % 8) + 8) % 8;
    this.play(this.has("run") && speed > 150 ? "run" : "walk");
    await this.ev.tween(this, { x, y }, (d / speed) * 1000, false);
    this.face(this.dir);
  }
  draw(c: CanvasRenderingContext2D, now: number): void {
    const im = this.ev.img(`art/${this.base}-${this.anim}.png`) ?? this.ev.img(`art/${this.base}-rot.png`);
    if (!im || !im.naturalWidth || this.alpha <= 0) return;
    const cell = this.cell, single = im.naturalHeight <= cell;
    const n = single ? 1 : Math.max(1, Math.floor(im.naturalWidth / cell));
    let f = Math.floor(((now - this.t0) / 1000) * this.fps);
    f = this.loop ? f % n : Math.min(n - 1, f);
    const sx = single ? this.dir * cell : f * cell, sy = single ? 0 : this.dir * cell, top = Math.round(this.cropTop);
    c.save(); c.globalAlpha = this.alpha; c.translate(this.x, this.y);
    if (this.rot) c.rotate(this.rot);
    c.scale(this.scale, this.scale);
    c.drawImage(im, sx, sy + top, cell, cell - top, -cell * 0.5, -cell * 0.82 + top, cell, cell - top);
    c.restore();
    this.z = 100 + this.y;
  }
}

/** Anything drawn by a function. */
class Paint implements Node { on = true; constructor(public z: number, private f: (c: CanvasRenderingContext2D, now: number) => void) {} draw(c: CanvasRenderingContext2D, now: number) { this.f(c, now); } }

interface Option { id: string; label: string; hint: string }
export interface EveningOpts {
  audio: Audio; digest: Digest;
  /** A number that differs from day to day (which of a few alternatives is said). */
  salt: number;
  /** Is Shezleigh alive to ring him? (Not if an earlier evening went that way: then there is no call and no home.) */
  shez: boolean;
  /** Footage of a fact, if the day kept any (highlights.ts): played while it is read. */
  footage?: (fact: string) => Blob[] | null;
  /** Called every frame the evening draws (the game underneath is asleep, and this says the page is alive). */
  alive?: () => void;
  done: (home: HomeResult | null) => void;
}

export class Evening {
  private host: HTMLDivElement; private cv: HTMLCanvasElement; private c: CanvasRenderingContext2D;
  private cap!: HTMLDivElement; private nxt!: HTMLButtonElement; private capName: HTMLDivElement; private capText: HTMLDivElement; private opts: HTMLDivElement; private bar: HTMLDivElement;
  private nodes: Node[] = [];
  private imgs = new Map<string, Img>();
  private gen = 0; private raf = 0; private over = false;
  private tweens: { o: any; from: Record<string, number>; to: Record<string, number>; t0: number; ms: number; lin: boolean; done: () => void; gen: number }[] = [];
  private shake = 0; private flash = 0; private dark = 0;
  /** The camera: what it is centred on and how far in it is (1 shows the whole 400 by 300 picture). */
  private cam = { x: LW / 2, y: LH / 2, z: 1 };
  private look(x: number, y: number, z: number, ms = 0): Promise<void> { if (!ms) { Object.assign(this.cam, { x, y, z }); return Promise.resolve(); } return this.tween(this.cam, { x, y, z }, ms); }
  private camFit() { const z = Math.max(1, this.cam.z), hw = LW / (2 * z), hh = LH / (2 * z); return { z, x: Math.max(hw, Math.min(LW - hw, this.cam.x)), y: Math.max(hh, Math.min(LH - hh, this.cam.y)) }; }
  private nextLine: (() => void) | null = null; private lineAt = 0; private skipWait: (() => void) | null = null;
  private cut: (() => void) | null = null;
  private abort: (() => void) | null = null;
  private timers = new Set<number>();
  /** For a test session to read: where the film is, what has been said, what can be pressed. */
  state = { scene: "", mark: "", said: [] as string[], choices: [] as string[], home: null as HomeResult | null, over: false };
  home: HomeResult = { ...HOME_DEFAULT };

  constructor(private o: EveningOpts) {
    const host = (this.host = document.createElement("div"));
    host.id = "evening";
    Object.assign(host.style, { position: "fixed", inset: "0", zIndex: "90", background: "#000", display: "flex", flexDirection: "column", alignItems: "center", color: "#fff", touchAction: "manipulation", userSelect: "none", webkitUserSelect: "none",
      padding: "max(10px, env(safe-area-inset-top, 0px)) 0 max(10px, env(safe-area-inset-bottom, 0px))", boxSizing: "border-box" });
    const cv = (this.cv = document.createElement("canvas"));
    cv.width = LW * K; cv.height = LH * K;
    // As wide as the screen in portrait; on a wide screen, as tall as leaves room for the words and the buttons.
    Object.assign(cv.style, { width: "min(100vw, calc((100dvh - 250px) * 1.3333), 720px)", aspectRatio: "4 / 3", imageRendering: "pixelated", flex: "0 0 auto", background: "#000" });
    this.c = cv.getContext("2d")!;
    const cap = (this.cap = document.createElement("div"));
    Object.assign(cap.style, { width: "min(100vw, 720px)", boxSizing: "border-box", padding: "10px 16px 4px", minHeight: "96px", flex: "0 0 auto" });
    this.capName = document.createElement("div");
    Object.assign(this.capName.style, { font: '700 15px "Barlow Condensed", "Arial Narrow", sans-serif', letterSpacing: ".06em", textTransform: "uppercase", minHeight: "18px" });
    this.capText = document.createElement("div");
    Object.assign(this.capText.style, { font: '500 19px/1.25 "Barlow", system-ui, sans-serif', marginTop: "2px" });
    cap.append(this.capName, this.capText);
    this.opts = document.createElement("div");
    Object.assign(this.opts.style, { width: "min(100vw, 720px)", boxSizing: "border-box", padding: "8px 16px 0", display: "flex", flexDirection: "column", gap: "6px", flex: "1 1 auto", justifyContent: "flex-start" });
    this.bar = document.createElement("div");
    Object.assign(this.bar.style, { display: "flex", gap: "10px", justifyContent: "center", flex: "0 0 auto", padding: "6px 0 0" });
    const BTN = { font: '700 16px "Barlow Condensed", "Arial Narrow", sans-serif', padding: "12px 14px", minWidth: "96px", minHeight: "44px", background: "#2a2a2a", color: "#fff", border: "2px solid #000", boxShadow: "inset -3px -3px 0 rgba(0,0,0,.4), inset 3px 3px 0 rgba(255,255,255,.15)" };
    const nxt = (this.nxt = document.createElement("button")); nxt.textContent = "Next ▸"; nxt.dataset.ev = "next"; Object.assign(nxt.style, BTN);
    const skip = document.createElement("button"); skip.textContent = "Skip scene ▸▸"; skip.dataset.ev = "skip"; Object.assign(skip.style, BTN, { background: "#14213d" });
    nxt.addEventListener("click", () => this.next());
    skip.addEventListener("click", () => this.skipScene());
    this.bar.append(nxt, skip);
    // (On a tall phone the picture and its words sit lower than the top edge, with the most room left below for the
    // choices. With everything at the top, the news used the top 40% of the screen and black under it.)
    // (A fixed amount, so the picture doesn't jump when a list of choices comes up under it.)
    const lead = document.createElement("div"); Object.assign(lead.style, { flex: "0 0 auto", height: "clamp(0px, calc(100dvh - 620px), 64px)" });
    // (Behind it all, the picture itself, blurred and dark, rather than dead black above and below it on a tall phone:
    // as the news fills round a phone's footage. Critic, 3 Dec.)
    const amb = (this.amb = document.createElement("canvas")); amb.width = 40; amb.height = 30;
    Object.assign(amb.style, { position: "absolute", inset: "0", width: "100%", height: "100%", zIndex: "-1", filter: "blur(28px) brightness(.32) saturate(1.15)", transform: "scale(1.25)", pointerEvents: "none" });
    host.style.isolation = "isolate"; host.style.overflow = "hidden";
    host.append(amb, lead, cv, cap, this.opts, this.bar);
    document.body.appendChild(host);
    cv.addEventListener("pointerdown", (e) => this.tapped(e));
    cap.addEventListener("pointerdown", () => this.next());
    (window as unknown as { __ev?: unknown }).__ev = this;
    const loop = () => { if (this.over) return; this.raf = requestAnimationFrame(loop); try { this.frame(); } catch (err) { crumb("evening", String(err)); } };
    this.raf = requestAnimationFrame(loop);
    void this.run();
  }

  // ---------- The stage ----------
  img(path: string): Img | undefined { return this.imgs.get(path); }
  private load(paths: string[]): Promise<void> {
    // A picture that will not load is not waited for beyond a few seconds: the scene plays without it.
    // (One already fetched at the whistle, by preloadEvening, is taken as it is.)
    const all = paths.filter((p) => !this.imgs.has(p)).map((p) => {
      const pre = PRE.get(p);
      if (pre) { this.imgs.set(p, pre.im); return pre.ready; }
      return new Promise<void>((res) => {
        const im = new Image(); this.imgs.set(p, im);
        im.onload = () => res(); im.onerror = () => res();
        im.src = assetURL(p);
      });
    });
    return Promise.race([Promise.all(all).then(() => {}), new Promise<void>((r) => setTimeout(r, 6000))]);
  }
  private add<T extends Node>(n: T): T { this.nodes.push(n); return n; }
  private pic(path: string, x = 0, y = 0, z = 0): Pic { const p = new Pic(this.img(path) ?? null).at(x, y); p.z = z; return this.add(p); }
  private person(base: string, x: number, y: number, dir: number, scale = 1, cell = 88): Person { return this.add(new Person(this, base, x, y, dir, scale, cell)); }
  private grozz(x: number, y: number, dir: number): Person { return this.person("grozzhd", x, y, dir, 0.5, 176); }
  private paint(z: number, f: (c: CanvasRenderingContext2D, now: number) => void): Paint { return this.add(new Paint(z, f)); }
  private clear(): void {
    this.nodes = []; this.tweens = []; this.shake = 0; this.flash = 0; this.pointer = null; this.onTap = null;
    this.cam = { x: LW / 2, y: LH / 2, z: 1 };
    for (const t of this.timers) clearInterval(t);
    this.timers.clear();
    this.caption(null, ""); this.choices([]);
  }
  private every(ms: number, f: () => void): number { const g = this.gen, id = window.setInterval(() => { if (g === this.gen && !this.over) f(); }, ms); this.timers.add(id); return id; }
  private stop(id: number): void { clearInterval(id); this.timers.delete(id); }

  tween(o: any, to: Record<string, number>, ms: number, eased = true): Promise<void> {
    return new Promise((done) => {
      const from: Record<string, number> = {};
      for (const k in to) from[k] = o[k];
      this.tweens.push({ o, from, to, t0: performance.now(), ms: Math.max(1, ms), lin: !eased, done, gen: this.gen });
    });
  }
  /** A pause. Next cuts a long one short. Never resolves once its scene has been skipped. */
  private wait(ms: number): Promise<void> {
    const g = this.gen;
    return new Promise((r) => {
      let done = false;
      const end = () => { if (done || g !== this.gen) return; done = true; if (this.skipWait === end) this.skipWait = null; r(); };
      if (ms >= 600) this.skipWait = end;
      setTimeout(end, ms);
    });
  }
  private frame(): void {
    const now = performance.now(), c = this.c;
    this.o.alive?.();
    for (const t of this.tweens.slice()) {
      const k = Math.min(1, (now - t.t0) / t.ms), e = t.lin ? k : ease(k);
      for (const p in t.to) t.o[p] = t.from[p] + (t.to[p] - t.from[p]) * e;
      if (k >= 1) { this.tweens.splice(this.tweens.indexOf(t), 1); if (t.gen === this.gen) t.done(); }
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = false;
    c.fillStyle = "#000"; c.fillRect(0, 0, LW * K, LH * K);
    const sh = this.shake > now ? 2.5 : 0;
    const cm = this.camFit();
    c.setTransform(K * cm.z, 0, 0, K * cm.z, Math.round((rnd(-sh, sh) + LW / 2 - cm.x * cm.z) * K), Math.round((rnd(-sh, sh) + LH / 2 - cm.y * cm.z) * K));
    for (const n of this.nodes.filter((n) => n.on).sort((p, q) => p.z - q.z)) n.draw(c, now);
    // Whoever is speaking: a small mark over his head.
    if (this.pointer) { const p = this.pointer, b = Math.sin(now / 160) * 1.5; c.fillStyle = "#000"; c.beginPath(); c.moveTo(p.x - 6, p.y - 9 + b); c.lineTo(p.x + 6, p.y - 9 + b); c.lineTo(p.x, p.y + 1 + b); c.fill(); c.fillStyle = p.col; c.beginPath(); c.moveTo(p.x - 4, p.y - 8 + b); c.lineTo(p.x + 4, p.y - 8 + b); c.lineTo(p.x, p.y - 1 + b); c.fill(); }
    c.setTransform(K, 0, 0, K, 0, 0);
    if (this.flash > now) { c.fillStyle = `rgba(255,255,255,${Math.min(0.85, (this.flash - now) / 160)})`; c.fillRect(0, 0, LW, LH); }
    if (this.dark > 0) { c.fillStyle = `rgba(0,0,0,${Math.min(1, this.dark)})`; c.fillRect(0, 0, LW, LH); }
    if (now - this.ambAt > 180) { this.ambAt = now; try { this.amb?.getContext("2d")?.drawImage(this.cv, 0, 0, 40, 30); } catch { /* not this frame */ } }
  }
  private amb: HTMLCanvasElement | null = null;
  private ambAt = 0;
  private pointer: { x: number; y: number; col: string } | null = null;
  private async fade(to: number, ms = 600): Promise<void> { await this.tween(this, { dark: to }, ms); }
  private jolt(ms = 220) { this.shake = performance.now() + ms; }
  private text(c: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, col: string, o: { bold?: boolean; align?: CanvasTextAlign; cond?: boolean } = {}) {
    c.font = `${o.bold === false ? 500 : 700} ${px}px ${o.cond === false ? '"Barlow"' : '"Barlow Condensed", "Arial Narrow"'}, sans-serif`;
    c.textAlign = o.align ?? "left"; c.textBaseline = "alphabetic"; c.fillStyle = col; c.fillText(s, x, y);
  }
  /** Bits flying off something: a burst head, a broken window, dust off the ceiling. */
  private bits(x: number, y: number, n: number, cols: string[], o: { vx?: number; vy?: number; spread?: number; g?: number; life?: number; size?: number; z?: number; stay?: boolean } = {}) {
    const born = performance.now(), life = o.life ?? 900, g = o.g ?? 300;
    const ps = Array.from({ length: n }, (_, i) => ({ vx: (o.vx ?? 0) + rnd(-1, 1) * (o.spread ?? 80), vy: (o.vy ?? -60) + rnd(-1, 1) * (o.spread ?? 80) * 0.7, col: cols[i % cols.length], s: rnd(1, o.size ?? 3), land: y + rnd(6, 34) }));
    const node = this.paint(o.z ?? 900, (c, now) => {
      const t = (now - born) / 1000;
      if (!o.stay && now - born > life) { node.on = false; return; }
      for (const p of ps) {
        const px = x + p.vx * Math.min(t, life / 1000), py = Math.min(o.stay ? p.land : 1e9, y + p.vy * t + 0.5 * g * t * t);
        c.fillStyle = p.col; c.globalAlpha = o.stay ? 1 : Math.max(0, 1 - (now - born) / life); c.fillRect(px, py, p.s, p.s); c.globalAlpha = 1;
      }
    });
  }

  // ---------- Sound ----------
  private sfx(name: string, vol = 1, o: { muffle?: number; rate?: number; minGap?: number } = {}) { try { this.o.audio.play(name as Clip, vol, o); } catch { /* a sound is never worth a stuck film */ } }
  private music(name: string | null) { try { void this.o.audio.music(name, false); } catch { /* as above */ } }

  // ---------- Words ----------
  private caption(who: Who | null, text: string, note = ""): void {
    this.capName.textContent = who ? NAMES[who][0] + note : "";
    this.capName.style.color = who ? NAMES[who][1] : "#fff";
    this.capText.textContent = text;
  }
  /** Say a recorded line: its words under the picture, a mark over whoever says it. Ends when the recording does
   *  (or, with no sound, after a time that fits its length), or at a tap. */
  private say(key: string, at?: { x: number; y: number } | null, o: { note?: string; vol?: number; hold?: number; act?: (on: boolean) => void } = {}): Promise<void> {
    const l = LINES[key], g = this.gen;
    if (!l) return Promise.resolve();
    this.state.said.push(key);
    crumb("evening", key);
    return new Promise((res) => {
      let done = false, stop: (() => void) | null = null, timer = 0;
      const end = () => {
        if (done) return; done = true;
        clearTimeout(timer); stop?.(); o.act?.(false);
        if (this.nextLine === end) this.nextLine = null;
        if (this.cut === end) this.cut = null;
        if (g !== this.gen) return;
        this.pointer = null;
        res();
      };
      this.caption(l.who, l.text, o.note ?? "");
      this.pointer = at ? { ...at, col: NAMES[l.who][1] } : null;
      o.act?.(true);
      this.nextLine = end; this.cut = end; this.lineAt = performance.now();
      const fallback = 900 + l.text.length * 52;
      timer = window.setTimeout(end, fallback + 6000);
      void this.o.audio.playCut(`ev_${key}` as Clip, o.vol ?? 1).then((p) => {
        if (done) { p.stop(); return; }
        stop = p.stop;
        clearTimeout(timer);
        timer = window.setTimeout(end, (p.dur > 0 ? p.dur * 1000 + 260 : fallback) + (o.hold ?? 0));
      }).catch(() => { clearTimeout(timer); timer = window.setTimeout(end, fallback); });
    });
  }
  next(): void {
    if (this.nextLine && performance.now() - this.lineAt > 450) this.nextLine();
    else if (!this.nextLine && this.skipWait) this.skipWait();
  }

  // ---------- Choices ----------
  private chosen: ((id: string) => void) | null = null;
  private choices(list: Option[], timeout?: { ms: number; id: string }): void {
    this.opts.textContent = "";
    this.state.choices = list.map((o) => o.id);
    // (While there is something to choose, the buttons come straight under the picture and Next is put away.)
    this.cap.style.display = list.length ? "none" : "";
    this.nxt.style.visibility = list.length ? "hidden" : "";
    // (Four or more: a little tighter, so the last one keeps clear of Skip on a short screen. Critic, 3 Dec.)
    const tight = list.length >= 4;
    this.opts.style.gap = tight ? "4px" : "6px";
    for (const o of list) {
      const b = document.createElement("button");
      b.dataset.ev = o.id;
      Object.assign(b.style, { position: "relative", overflow: "hidden", textAlign: "left", padding: tight ? "4px 14px" : "7px 14px", minHeight: tight ? "44px" : "48px", background: o.id.startsWith("shoot") ? "#8e1626" : "#1d2b4f", color: "#fff", border: "2px solid #000", boxShadow: "inset -3px -3px 0 rgba(0,0,0,.4), inset 3px 3px 0 rgba(255,255,255,.14)" });
      const a = document.createElement("div"); a.textContent = o.label; Object.assign(a.style, { font: '700 19px "Barlow Condensed", "Arial Narrow", sans-serif', letterSpacing: ".02em", position: "relative" });
      const h = document.createElement("div"); h.textContent = o.hint; Object.assign(h.style, { font: '500 13.5px "Barlow", system-ui, sans-serif', opacity: ".85", position: "relative" });
      if (timeout && timeout.id === o.id) {
        // (Doing nothing is a choice too: this one happens by itself when the bar runs out.)
        const bar = document.createElement("div");
        Object.assign(bar.style, { position: "absolute", left: "0", top: "0", bottom: "0", width: "100%", background: "rgba(255,255,255,.16)", transformOrigin: "left", transition: `transform ${timeout.ms}ms linear` });
        b.appendChild(bar);
        requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transform = "scaleX(0)"; }));
      }
      b.append(a, h);
      b.addEventListener("click", () => this.chosen?.(o.id));
      this.opts.appendChild(b);
    }
  }
  /** Offer some things to do and wait for one. Each says what it does. */
  private choose(list: Option[], timeout?: { ms: number; id: string }): Promise<string> {
    const g = this.gen;
    if (list.length === 1) return Promise.resolve(list[0].id);
    this.caption(null, "");
    this.choices(list, timeout);
    return new Promise((res) => {
      let t = 0;
      const pick = (id: string) => { if (g !== this.gen) return; clearTimeout(t); this.chosen = null; this.choices([]); crumb("evening", `chose ${id}`); res(id); };
      this.chosen = pick;
      if (timeout) t = window.setTimeout(() => pick(timeout.id), timeout.ms);
    });
  }
  /** A tap on the picture: next line, unless the scene wants taps for itself (walking about the room). */
  private onTap: ((x: number, y: number) => void) | null = null;
  private tapped(e: PointerEvent): void {
    const r = this.cv.getBoundingClientRect(), cm = this.camFit();
    const x = (((e.clientX - r.left) / r.width) * LW - LW / 2) / cm.z + cm.x, y = (((e.clientY - r.top) / r.height) * LH - LH / 2) / cm.z + cm.y;
    if (this.onTap && !this.nextLine) this.onTap(x, y); else this.next();
  }

  // ---------- The running order ----------
  private async run(): Promise<void> {
    const d = this.o.digest;
    const scenes: [string, () => Promise<void>][] = d.win
      ? this.o.shez ? [["news", () => this.news()], ["coach", () => this.coach()], ["home", () => this.homeScene()]] : [["news", () => this.news()], ["coach", () => this.coach()]]
      : [["news", () => this.news()], ["coach", () => this.coachOut()]];
    for (const [name, play] of scenes) {
      if (this.over) return;
      this.state.scene = name; this.mark(name);
      const skipped = await Promise.race([play().then(() => false, (err) => { crumb("evening", `fault in ${name}: ${String(err)}`); return false; }), new Promise<boolean>((r) => { this.abort = () => r(true); })]);
      this.abort = null;
      // A scene cut short: its unfinished steps wait on timers and tweens of an old generation, which never answer.
      this.gen++;
      this.cut?.(); this.nextLine = null; this.skipWait = null; this.chosen = null;
      this.o.audio.hush?.();
      this.clear();
      if (skipped) this.dark = 0;
    }
    this.finish();
  }
  skipScene(): void { this.abort?.(); }
  /** A test session's way out: straight to the end, with whatever has been decided at home so far. */
  skipAll(): void { this.finish(); }
  private mark(m: string) { this.state.mark = m; crumb("evening", m); }
  private finish(): void {
    if (this.over) return;
    this.over = true; this.state.over = true; this.gen++;
    cancelAnimationFrame(this.raf);
    this.cut?.();
    for (const t of this.timers) clearInterval(t);
    this.host.remove();
    const home = this.o.digest.win && this.o.shez ? this.home : null;
    this.state.home = home;
    this.o.done(home);
  }

  // ---------- Krunch News ----------
  private async news(): Promise<void> {
    const d = this.o.digest, Y = 38, b = bulletin(d, this.o.salt);
    await this.load(["scenes/tv_studio_bg.png", "scenes/tv_studio_front.png", "art/penelope-talk.png", "scenes/codec_clive.png"]);
    // (The studio fills the evening's picture, the same box as the scenes after it: the camera closes on it, and the
    // channel's furniture sits inside what it sees, L to Rt. It used to sit small in black bands. Critic, 3 Dec.)
    const ZN = LH / 224, L = Math.round(LW / 2 - LW / 2 / ZN), Rt = LW - L;
    void this.look(LW / 2, Y + 112, ZN);
    this.pic("scenes/tv_studio_bg.png", 0, Y, 0);
    // Penelope at her desk: the camera-facing frames, cut off where the desk begins.
    const pen = this.img("art/penelope-talk.png");
    let talking = false, clive = false, sub = "";
    // Footage of what he did, when the fact being read has any (owner, 3 Dec: "play some highlights of the match chaos
    // that you specifically did"). It takes the picture while she reads it and while Clive answers.
    let foot: { imgs: HTMLImageElement[]; urls: string[]; t0: number } | null = null, footFact = "";
    const dropFoot = () => { if (foot) for (const u of foot.urls) URL.revokeObjectURL(u); foot = null; footFact = ""; };
    const loadFoot = async (blobs: Blob[]) => {
      const urls = blobs.map((b) => URL.createObjectURL(b));
      const imgs = await Promise.all(urls.map((u) => new Promise<HTMLImageElement>((r) => { const im = new Image(); im.onload = im.onerror = () => r(im); im.src = u; setTimeout(() => r(im), 1500); })));
      return { imgs: imgs.filter((im) => im.naturalWidth), urls, t0: performance.now() };
    };
    const strap = d.win ? (d.round === "final" ? "England are world champions" : d.round === "sf" ? "England in the final" : "England in the semi-finals") : "England are out";
    this.paint(5, (c, now) => {
      if (!pen?.naturalWidth) return;
      const n = Math.max(1, Math.floor(pen.naturalWidth / 128)), f = talking ? Math.floor(now / 125) % n : 0, s = 1.04;
      const top = Y + 141 - 128 * s, keep = Math.min(128, (Y + 129 - top) / s);
      c.drawImage(pen, f * 128, 0, 128, keep, 200 - 64 * s, top, 128 * s, keep * s);
    });
    this.pic("scenes/tv_studio_front.png", 0, Y, 6);
    const cl = this.img("scenes/codec_clive.png");
    this.paint(20, (c, now) => {
      if (foot && foot.imgs.length) {
        // Viewer footage: the clip at about seven a second, round again with a beat on its last frame.
        const n = foot.imgs.length, per = 140, loop = n * per + 700, k = (now - foot.t0) % loop, im = foot.imgs[Math.min(n - 1, Math.floor(k / per))];
        // (Shot on a phone: the picture in the middle, itself enlarged and darkened down either side, as the news does.)
        const fw = Math.round((im.naturalWidth / im.naturalHeight) * 170), fx = Math.round((LW - fw) / 2), bh = (im.naturalWidth * 170) / LW;
        // (Down to the foot of the picture behind the straps, so no studio shows under them. Critic, 3 Dec.)
        c.fillStyle = "#000"; c.fillRect(0, Y, LW, 224);
        c.globalAlpha = 0.35; c.drawImage(im, 0, (im.naturalHeight - bh) / 2, im.naturalWidth, bh, 0, Y, LW, 224); c.globalAlpha = 1;
        c.drawImage(im, fx, Y, fw, 170);
        c.fillStyle = "rgba(0,0,0,.5)"; c.fillRect(fx - 2, Y, 2, 170); c.fillRect(fx + fw, Y, 2, 170);
        c.fillStyle = "rgba(0,0,0,.6)"; c.fillRect(Rt - 98, Y + 8, 92, 16);
        if (Math.floor(now / 500) % 2) { c.fillStyle = "#ff3b3b"; c.fillRect(Rt - 93, Y + 13, 5, 5); }
        this.text(c, "VIEWER FOOTAGE", Rt - 85, Y + 20, 10, "#f2c94c");
      }
      // The channel's furniture: its name, LIVE, and one strap saying what she is on.
      c.fillStyle = "#c8102e"; c.fillRect(L + 6, Y + 8, 66, 16);
      this.text(c, "KRUNCH NEWS", L + 10, Y + 20, 11.5, "#fff");
      // (Not LIVE over viewer footage of something that has already happened. Critic, 3 Dec.)
      if (!foot?.imgs.length) {
        c.fillStyle = "#111"; c.fillRect(L + 74, Y + 8, 27, 16);
        if (Math.floor(now / 600) % 2) { c.fillStyle = "#ff3b3b"; c.fillRect(L + 77, Y + 13, 5, 5); }
        this.text(c, "LIVE", L + 84, Y + 20, 10, "#fff");
      }
      c.fillStyle = "rgba(10,16,48,.94)"; c.fillRect(L, Y + 172, Rt - L, 24);
      c.fillStyle = "#c8102e"; c.fillRect(L, Y + 172, 6, 24);
      this.text(c, strap.toUpperCase(), L + 12, Y + 189, 15, "#fff");
      // (The result stays the headline. Whatever else happened goes underneath, smaller.)
      if (sub) { c.fillStyle = "rgba(0,0,0,.82)"; c.fillRect(L, Y + 196, Rt - L, 15); this.text(c, "ALSO: " + sub.toUpperCase(), L + 12, Y + 207.5, 10.5, "#f2c94c"); }
      if (clive && cl?.naturalWidth) {
        // Down the line from the ground: his picture in a box.
        const cx = Rt - 80;
        c.fillStyle = "#000"; c.fillRect(cx, Y + 34, 74, 82);
        c.drawImage(cl, 0, 0, 64, 64, cx + 5 + Math.round(Math.sin(now / 90) * 0.8), Y + 38, 64, 64);
        c.fillStyle = "#f2c94c"; c.fillRect(cx, Y + 103, 74, 13);
        this.text(c, "CLIVE BLADDER", cx + 37, Y + 113.5, 10, "#111", { align: "center" });
      }
      c.fillStyle = "rgba(0,0,0,.1)";
      for (let y = Y; y < Y + 224; y += 3) c.fillRect(0, y, LW, 1);
    });
    this.dark = 1;
    this.music("mus_news"); this.sfx("op_sting", 0.7);
    await this.fade(0, 500);
    for (const beat of b.studio) {
      const l = LINES[beat.key];
      if (!l) continue;
      // (A fact with footage puts it up; the next fact, or the sign-off, takes it down. Clive answers over it.)
      // (A second line on the same fact, the streak and what the police say of it, is read over the same footage.)
      const same = !!beat.fact && beat.fact === footFact;
      if (!same && (beat.fact || !/^brush/.test(beat.key))) dropFoot();
      const fb = beat.fact && !same ? this.o.footage?.(beat.fact) : null;
      if (fb) { try { const f = await loadFoot(fb); if (f.imgs.length >= 4) { foot = f; footFact = beat.fact!; this.mark(`news:footage:${beat.fact}`); } else for (const u of f.urls) URL.revokeObjectURL(u); } catch { /* no footage, then */ } }
      sub = beat.fact ? STRAPS[beat.fact] ?? "" : l.who === "clive" ? sub : "";
      this.mark(`news:${beat.key}`);
      clive = l.who === "clive";
      await this.say(beat.key, null, { act: (on) => { talking = on && l.who === "pen"; } });
      await this.wait(180);
    }
    clive = false;
    await this.fade(1, 450);
    dropFoot();
  }

  // ---------- The coach ----------
  /** The coach home: him in his seat with a can and his phone, the lads behind. Returns the handles the two
   *  versions of the scene share. */
  private async coachSet(win: boolean) {
    const Y = 30;
    await this.load(["scenes/coach_bg.png", "scenes/grozz_seat.png", "scenes/tv_studio_bg.png", "scenes/codec_shez.png", "art/penelope-talk.png"]);
    // (The coach fills the evening's picture too: the camera closes on it. Critic, 3 Dec.)
    void this.look(LW / 2, Y + 120, LH / 240);
    const bg = this.pic("scenes/coach_bg.png", 0, Y, 0);
    this.every(60, () => { bg.y = Y + Math.sin(performance.now() / 290) * 1.2; });
    if (!win) this.paint(2, (c) => { c.fillStyle = "rgba(8,14,40,.45)"; c.fillRect(0, Y, LW, 240); });
    const gz = this.pic("scenes/grozz_seat.png", 150, Y + 244, 100).set({ ox: 0.5, oy: 1 });
    let still = false;
    this.every(60, () => { if (!still) gz.y = Y + 244 + Math.sin(performance.now() / 290 + 1) * 1.6; });
    // His phone, big enough to see what is on it.
    const screen = { kind: "news" as "news" | "ring" | "call" | "dead", talk: false };
    const studio = this.img("scenes/tv_studio_bg.png"), pen = this.img("art/penelope-talk.png"), shez = this.img("scenes/codec_shez.png");
    this.paint(200, (c, now) => {
      const x = 236, y = Y + 58, w = 112, h = 150;
      c.fillStyle = "#0b0b0d"; c.fillRect(x - 5, y - 9, w + 10, h + 20);
      c.fillStyle = "#1c1c20"; c.fillRect(x - 3, y - 7, w + 6, h + 16);
      c.fillStyle = "#000"; c.fillRect(x, y, w, h);
      if (screen.kind === "news") {
        if (studio?.naturalWidth) c.drawImage(studio, 110, 0, 180, 224, x, y + 20, w, h - 20);
        if (pen?.naturalWidth) { const n = Math.max(1, Math.floor(pen.naturalWidth / 128)), f = screen.talk ? Math.floor(now / 125) % n : 0; c.drawImage(pen, f * 128, 0, 128, 100, x + 12, y + 34, 88, 69); }
        c.fillStyle = "#0a1030"; c.fillRect(x, y + 103, w, h - 103);
        c.fillStyle = "#c8102e"; c.fillRect(x, y, w, 20); c.fillRect(x, y + 103, 4, h - 103);
        this.text(c, "KRUNCH NEWS", x + w / 2, y + 15, 13, "#fff", { align: "center" });
        this.text(c, win ? "POLICE APPEAL" : "WHO IS TO", x + 10, y + 123, 14, "#fff");
        this.text(c, win ? "FAT. BALD." : "BLAME?", x + 10, y + 140, 14, "#f2c94c");
      } else if (screen.kind === "dead") {
        this.text(c, "CALL ENDED", x + w / 2, y + 80, 14, "#888", { align: "center" });
      } else {
        const jig = screen.kind === "ring" ? Math.round(Math.sin(now / 40) * 1.5) : screen.talk ? Math.round(Math.sin(now / 70) * 1) : 0;
        if (shez?.naturalWidth) c.drawImage(shez, 0, 0, 64, 64, x + 16 + jig, y + 26, 80, 80);
        this.text(c, "SHEZLEIGH", x + w / 2, y + 17, 14, "#ff9ee0", { align: "center" });
        this.text(c, screen.kind === "ring" ? "CALLING…" : "ON THE PHONE", x + w / 2, y + 128, 14, screen.kind === "ring" ? "#7dffa8" : "#bbb", { align: "center" });
      }
    });
    const G = { x: 150, y: Y + 118 }, P = { x: 318, y: Y + 50 };
    const chuckle = () => { void (async () => { for (let i = 0; i < 4; i++) { await this.tween(gz, { scale: 1.03 }, 70); await this.tween(gz, { scale: 1 }, 70); } })(); };
    const swig = async () => { this.sfx("gulp", 0.8); await this.tween(gz, { rot: -0.09 }, 240); await this.tween(gz, { rot: 0 }, 260); };
    const belch = async () => {
      this.sfx("evs_belch", 1); this.jolt(300);
      const born = performance.now();
      const cloud = this.paint(150, (c, now) => { const t = (now - born) / 1500; if (t > 1) { cloud.on = false; return; } c.fillStyle = `rgba(160,190,70,${0.35 * (1 - t)})`; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(G.x + 10 + i * 9 * t * 3, G.y + 6 - t * 30 - i * 3, 6 + t * 14 + i, 0, 6.3); c.fill(); } });
      await this.wait(700);
    };
    const freeze = () => { still = true; };
    return { Y, G, P, screen, chuckle, swig, belch, freeze, gz };
  }

  private async coach(): Promise<void> {
    const b = bulletin(this.o.digest, this.o.salt);
    const s = await this.coachSet(true);
    this.dark = 1;
    this.music(null); this.sfx("chant_eng", 0.35);
    await this.fade(0, 500);
    // He hears himself described.
    for (const beat of b.phone) {
      this.mark(`coach:${beat.key}`);
      await this.say(beat.key, s.P, { note: " (on his phone)", vol: 0.7, act: (on) => { s.screen.talk = on; } });
      if (beat.key.startsWith("seek")) { s.chuckle(); await this.say("co_smirk", s.G); await s.belch(); }
    }
    await s.swig();
    if (!this.o.shez) {
      // Nobody rings. He looks at the phone for a while.
      s.freeze();
      await this.wait(2600);
      await this.fade(1, 600);
      return;
    }
    // Shezleigh, about her nails money.
    this.mark("coach:ring");
    s.screen.kind = "ring"; this.sfx("v_ph_ring", 0.6);
    await this.wait(1900);
    s.screen.kind = "call";
    const shez = (k: string) => this.say(k, s.P, { note: " (on the phone)", act: (on) => { s.screen.talk = on; } });
    await shez("co_nails");
    await this.say("co_spent", s.G);
    if (this.o.digest.facts.includes("streak")) await shez("sz_streak");
    await shez("co_door");
    this.mark("coach:knock");
    this.sfx("evs_knock", 0.9);
    await this.wait(1100);
    await shez("co_bill");
    this.jolt(150);
    await shez("co_comein");
    s.screen.kind = "dead"; this.sfx("v_ph_hangup", 0.6);
    s.freeze();
    this.mark("coach:framed");
    // He has stopped swaying. Sweat.
    this.every(260, () => this.bits(s.G.x + rnd(-14, 14), s.G.y + 8, 1, ["#9fd4ff"], { vx: 0, vy: 10, spread: 4, g: 120, life: 700, size: 2, z: 160 }));
    await this.wait(1300);
    await this.say("co_framed", s.G, { hold: 500 });
    await this.fade(1, 600);
  }

  private async coachOut(): Promise<void> {
    const b = bulletin(this.o.digest, this.o.salt);
    const s = await this.coachSet(false);
    this.dark = 1;
    this.music(null);
    await this.fade(0, 500);
    for (const beat of b.phone) {
      this.mark(`coach:${beat.key}`);
      await this.say(beat.key, s.P, { note: " (on his phone)", vol: 0.7, act: (on) => { s.screen.talk = on; } });
      if (beat.key === "blame") await this.say("cl_slander", s.G);
    }
    this.mark("coach:ring");
    s.screen.kind = "ring"; this.sfx("v_ph_ring", 0.6);
    await this.wait(1900);
    s.screen.kind = "call";
    await this.say("cl_telly", s.P, { note: " (on the phone)", act: (on) => { s.screen.talk = on; } });
    if (this.o.digest.facts.includes("streak")) await this.say("sz_streak", s.P, { note: " (on the phone)", act: (on) => { s.screen.talk = on; } });
    await this.say("cl_fifa", s.G);
    s.screen.kind = "dead"; this.sfx("v_ph_hangup", 0.6);
    await this.wait(900);
    await s.belch();
    await s.swig();
    s.freeze();
    this.mark("coach:ready");
    await this.say("cl_ready", s.G, { hold: 500 });
    await this.fade(1, 700);
    this.clear(); this.dark = 0;
    this.caption("g", LINES.cl_ready.text);
    this.mark("out");
    this.paint(10, (c) => {
      this.text(c, "ENGLAND ARE OUT", LW / 2, LH / 2 - 4, 38, "#fff", { align: "center" });
      this.text(c, "Grozz will be back. Nobody has asked him to be.", LW / 2, LH / 2 + 22, 14, "#f2c94c", { align: "center", cond: false, bold: false });
    });
    // (Long enough to be read before a tap can move it on.)
    await this.wait(550); await this.wait(550); await this.wait(550);
    await this.wait(2200);
  }

  // ---------- Home ----------
  private async homeScene(): Promise<void> {
    const cast = ["grozzyjr", "screnton"].flatMap((b) => ["rot", "idle", "cry"].map((a) => `art/${b}-${a}.png`));
    await this.load(["scenes/room.png", "scenes/landing.png", "scenes/bedroom.png", "scenes/bed_parts.png", "scenes/shotgun.png", "scenes/crisps.png", "icons/police_hat.png", "scenes/garden.png", ...["rot", "walk", "run", "lunge", "chew"].map((a) => `art/ronson-${a}.png`),
      ...["rot", "idle", "walk", "rage", "punch"].map((a) => `art/grozzhd-${a}.png`), ...cast,
      ...["rot", "walk", "run"].map((a) => `art/copbare-${a}.png`), "art/shezleigh-rot.png", "art/shezleigh-shout.png"]);
    this.music(null);
    // A card, so that the cut from the coach reads as later, and elsewhere.
    this.dark = 0;
    this.paint(10, (c) => { this.text(c, "LATER. BASILDON.", LW / 2, LH / 2 + 6, 30, "#fff", { align: "center" }); });
    this.mark("home:card");
    await this.wait(1700);
    this.clear();
    const gun = await this.frontRoom();
    this.clear();
    await this.landing(gun);
    this.clear();
    await this.bedroom(gun);
    this.clear();
    await this.afterwards();
    if (this.fellOut) { this.clear(); await this.garden(); }
  }
  /** The officer left by the window (so there is something in the garden). */
  private fellOut = false;

  /** The gun in his hands, wherever he is and whichever way he faces. */
  private carry(g: Person, k = 1): Paint {
    const im = this.img("scenes/shotgun.png");
    const node: Paint = this.paint(0, (c) => {
      if (!im?.naturalWidth) return;
      const left = g.dir >= 5 && g.dir <= 7, away = g.dir === 4 || g.dir === 3 || g.dir === 5;
      c.save(); c.translate(g.x + (left ? -9 : 9) * k, g.y - 30 * k); c.scale((left ? -0.42 : 0.42) * k, 0.42 * k); c.rotate(-0.35);
      c.drawImage(im, -32, -32); c.restore();
      node.z = g.z + (away ? -1 : 1);
    });
    return node;
  }

  /** The front room: the kids have heard noises; there is a shotgun on the sofa; the stairs are through the door. */
  private async frontRoom(): Promise<boolean> {
    this.mark("home:front");
    this.pic("scenes/room.png", 0, 0, 0);
    void this.look(238, 158, 1.36);
    const jr = this.person("grozzyjr", 126, 140, DIR.E), scr = this.person("screnton", 158, 140, DIR.W);
    jr.face(DIR.E); scr.face(DIR.W);
    const g = this.grozz(352, 100, DIR.S);
    const gunIm = this.pic("scenes/shotgun.png", 200, 192, 90).set({ ox: 0.5, oy: 0.5, scale: 0.62, rot: 0.25 });
    // A glint on it, so that it is seen.
    const glint = this.paint(91, (c, now) => { const k = (now % 1300) / 1300; if (k > 0.4) return; const s = Math.sin((k / 0.4) * Math.PI) * 8; c.fillStyle = "#fff"; c.fillRect(208 - s, 184.5, s * 2, 1.5); c.fillRect(207.5, 185 - s, 1.5, s * 2); c.fillRect(208 - s / 3, 185 - s / 3, s / 1.5, s / 1.5); });
    // The ceiling: a thump every so often, the bulb swinging, dust coming down.
    const thump = () => { this.sfx("evs_creak", 0.45); for (let i = 0; i < 4; i++) setTimeout(() => this.state.mark.startsWith("home:front") && !this.over && this.bits(rnd(120, 300), 8, 5, ["#d8cbb0", "#a89878"], { vx: 0, vy: 20, spread: 10, g: 90, life: 1500, size: 2, z: 1200 }), i * 420); };
    thump();
    const thumps = this.every(4300, thump);
    const dim = this.paint(1500, (c, now) => { c.fillStyle = `rgba(0,0,0,${0.1 + 0.06 * Math.sin(now / 210)})`; c.fillRect(0, 0, LW, LH); });
    void dim;
    this.dark = 1;
    const fadeIn = this.fade(0, 500);
    await g.walk(300, 142, 80);
    await fadeIn;
    g.face(DIR.W);
    jr.face(DIR.E); scr.face(DIR.E);
    await this.say("h_noises", jr.head);
    await this.say("h_mum", scr.head);
    g.play("rage", false, 12);
    await this.say("h_listen", g.head);
    g.face(DIR.W);
    // Now it is his to play. The floor he can walk on is an L: the carpet in front of the telly, and down the right.
    const A = { x0: 112, x1: 335, y0: 128, y1: 170 }, B = { x0: 282, x1: 335, y0: 128, y1: 276 };
    const inR = (r: typeof A, x: number, y: number) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
    const clampTo = (r: typeof A, x: number, y: number) => ({ x: Math.max(r.x0, Math.min(r.x1, x)), y: Math.max(r.y0, Math.min(r.y1, y)) });
    const goTo = async (x: number, y: number) => {
      const a = clampTo(A, x, y), b = clampTo(B, x, y), to = Math.hypot(a.x - x, a.y - y) <= Math.hypot(b.x - x, b.y - y) ? a : b;
      // Round the corner of the L rather than over the furniture.
      if ((inR(A, g.x, g.y) && !inR(A, to.x, to.y) && g.x < B.x0) || (!inR(A, g.x, g.y) && to.x < B.x0)) await g.walk(Math.max(B.x0 + 6, Math.min(g.x, 320)), 160, 95);
      await g.walk(to.x, to.y, 95);
    };
    let walking = 0;
    this.onTap = (x, y) => { const mine = ++walking; this.tweens = this.tweens.filter((t) => t.o !== g); void goTo(x, y).then(() => { if (mine === walking) g.face(g.dir); }); };
    let has = false, talked = false, carried: Paint | null = null;
    for (;;) {
      const list: Option[] = [];
      if (!has) list.push({ id: "gun", label: "Take the shotgun", hint: "It's on the sofa. It's loaded. It comes upstairs with you." });
      list.push({ id: "up", label: "Go upstairs", hint: has ? "With the shotgun. See what the noise is." : "See what the noise is." });
      if (!talked) list.push({ id: "kids", label: "Talk to the kids", hint: "Hear what they want, and say no." });
      this.mark("home:front:choose");
      const pick = await this.choose(list);
      walking++; this.tweens = this.tweens.filter((t) => t.o !== g);
      const tap: ((x: number, y: number) => void) | null = this.onTap; this.onTap = null;
      if (pick === "gun") {
        await goTo(200, 168);
        g.face(DIR.S); g.play("punch", false, 12);
        await this.wait(260);
        gunIm.on = false; glint.on = false; has = true;
        carried = this.carry(g);
        this.sfx("evs_rack", 0.9);
        await this.say("h_gun", g.head);
      } else if (pick === "kids") {
        talked = true;
        await goTo(190, 150);
        g.face(DIR.W); jr.face(DIR.E); scr.face(DIR.E);
        await this.say("h_ipad", jr.head);
        await this.say("h_ipadno", g.head);
        jr.play("cry"); scr.play("cry"); this.sfx("op_wail", 0.5);
        setTimeout(() => { if (!this.over) { jr.face(DIR.E); scr.face(DIR.E); } }, 2600);
      } else {
        await goTo(330, 135);
        await g.walk(352, 122, 80);
        break;
      }
      this.onTap = tap;
    }
    void carried;
    this.stop(thumps);
    await this.fade(1, 450);
    return has;
  }

  /** The bed's rhythm. The landing hears it and the bedroom shows it: `s` is 0 as he draws back and 1 as the
   *  headboard meets the wall, and `hit` is called at each meeting. (The knocking is three knocks to a recording, so
   *  it is asked for every third time, a quarter of a second early, and slowed to the bed's own pace.) */
  private rhythm(muffle: number, hit: (n: number) => void): { s: number; rate: number; on: boolean; n: number } {
    const b = { s: 0, rate: 1, on: true, n: 0 };
    let ph = 0.6, last = performance.now();
    this.paint(-5, (_c, now) => {
      const dt = Math.min(80, now - last); last = now;
      if (!b.on) { b.s *= 0.7; return; }
      const was = ph % 1; ph += (dt / 340) * b.rate;
      const is = ph % 1;
      b.s = Math.pow(0.5 - 0.5 * Math.cos(is * 2 * Math.PI), 1.4);
      if (was < 0.75 && is >= 0.75 && b.n % 3 === 0) this.sfx("evs_knock", muffle ? 0.8 : 0.5, { rate: 0.6 * b.rate, muffle, minGap: 0.5 });
      if (was < 0.5 && is >= 0.5) hit(b.n++);
    });
    return b;
  }

  /** The landing (owner, 4 Dec: the noise through the door before he opens it). The door is shut, and what is behind
   *  it can be heard: the bed, the headboard, the two of them. He stands and listens to two lines of it, then goes in. */
  private async landing(gun: boolean): Promise<void> {
    const im = this.img("scenes/landing.png");
    // (No picture: straight in, as it used to be.)
    if (!im?.naturalWidth) return;
    this.mark("home:landing");
    this.pic("scenes/landing.png", 0, 0, 0);
    const DOOR = { x: 158, y: 33, w: 94, h: 162 };
    let open = false;
    const marks: { x: number; y: number; a: number; t: number }[] = [];
    // What a thump looks like from this side: the door jumps in its frame, lines fly off its edges, dust comes down.
    const beat = this.rhythm(0.75, (n) => {
      if (open) return;
      const t = performance.now();
      for (let i = 0; i < 6; i++) { const side = i % 2 ? -1 : 1; marks.push({ x: DOOR.x + DOOR.w / 2 + side * (DOOR.w / 2 + rnd(1, 5)), y: DOOR.y + rnd(8, DOOR.h - 24), a: (side < 0 ? Math.PI : 0) + rnd(-0.5, 0.5), t }); }
      marks.push({ x: DOOR.x + rnd(10, DOOR.w - 10), y: DOOR.y - 3, a: -Math.PI / 2 + rnd(-0.4, 0.4), t });
      while (marks.length > 40) marks.shift();
      if (n % 2 === 0) this.bits(DOOR.x + rnd(8, DOOR.w - 8), DOOR.y + 2, 3, ["#e8dcc0", "#b8a888"], { vx: 0, vy: 15, spread: 8, g: 120, life: 900, size: 2, z: 30 });
      if (n % 5 === 1) this.sfx("evs_creak", 0.4, { muffle: 0.75 });
    });
    this.paint(5, (c, now) => {
      if (open) { c.fillStyle = "#ffe2a0"; c.fillRect(DOOR.x + 5, DOOR.y + 5, DOOR.w - 10, DOOR.h - 6); c.fillStyle = "rgba(255,226,160,.35)"; c.fillRect(DOOR.x - 14, DOOR.y + DOOR.h - 2, DOOR.w + 28, 60); return; }
      // (The door, drawn again a pixel out of place at each thump.)
      if (beat.s > 0.6) c.drawImage(im, DOOR.x, DOOR.y, DOOR.w, DOOR.h, DOOR.x + (beat.n % 2 ? 2 : -2), DOOR.y - 1, DOOR.w, DOOR.h);
      // The light under it comes and goes with whatever is moving in there.
      c.fillStyle = `rgba(255,214,120,${0.2 + 0.6 * beat.s})`; c.fillRect(DOOR.x + 6, DOOR.y + DOOR.h - 5, DOOR.w - 12, 3);
      c.strokeStyle = "#fff3c4"; c.lineWidth = 2;
      for (const m of marks) {
        const k = (now - m.t) / 230;
        if (k > 1) continue;
        const r0 = 2 + 9 * k, r1 = r0 + 11;
        c.globalAlpha = 1 - k; c.beginPath(); c.moveTo(m.x + Math.cos(m.a) * r0, m.y + Math.sin(m.a) * r0); c.lineTo(m.x + Math.cos(m.a) * r1, m.y + Math.sin(m.a) * r1); c.stroke();
      }
      c.globalAlpha = 1;
    });
    // He comes up the stairs: seen close, from behind, with the door over him.
    const g = this.person("grozzhd", 150, 322, DIR.NE, 1, 176);
    if (gun) this.carry(g, 2);
    void this.look(205, 150, 1.12);
    this.dark = 1;
    const fadeIn = this.fade(0, 450);
    await g.walk(206, 262, 80);
    await fadeIn;
    g.face(DIR.N);
    const AT = { x: DOOR.x + DOOR.w / 2, y: DOOR.y + 12 };
    await this.say("b_better", AT, { note: ", through the door" });
    await this.say("b_trained", AT, { note: ", through the door" });
    // And in he goes.
    this.mark("home:landing:open");
    g.play("punch", false, 12);
    await this.wait(240);
    this.sfx("op_door", 0.9); this.jolt(160);
    open = true; this.flash = performance.now() + 110;
    await this.wait(380);
    await this.fade(1, 280);
  }

  /** Upstairs. It is shown (owner, 4 Dec: a block of squares over a duvet was too coy to read): the two of them on
   *  the bed and at it, played completely straight. The officer on top, helmet on, trousers and pants round his
   *  ankles, boots on; her under him, legs in the air, a cigarette going, talking to Grozz over his shoulder. The
   *  bed bounces, the headboard meets the wall and the plaster cracks. One very small black bar. The pictures of
   *  them are drawn by hand (tools/bed_art.py) and put together and moved here: it reads because it moves. */
  private async bedroom(gun: boolean): Promise<void> {
    this.mark("home:bedroom");
    const h = this.home;
    this.pic("scenes/bedroom.png", 0, 0, 0);
    const bedIm = this.img("scenes/bedroom.png"), parts = this.img("scenes/bed_parts.png");
    const BED = { x: 168, y: 60, w: 104, h: 134 };
    let going = true, dead = { shez: false, cop: false }, heads = false, copOut = false;
    /** Whose mouth is going. */
    const talk = { w: false, cop: false };
    // Each time the headboard meets the wall: sweat off him, plaster dust from behind it, a spring, and now and then
    // another crack up the wall.
    const cracks: { x: number; y: number }[][] = [];
    const beat = this.rhythm(0, (n) => {
      if (n % 2 === 0) this.bits(215 + rnd(-12, 12), 100, 2, ["#cfe8ff", "#ffffff"], { vx: rnd(-40, 40), vy: -60, spread: 30, g: 280, life: 480, size: 2, z: 75 });
      if (n % 2 === 1) this.bits(BED.x + rnd(8, BED.w - 8), BED.y + 2, 3, ["#d8cbb0", "#a89878", "#efe6d2"], { vx: 0, vy: -14, spread: 16, g: 130, life: 700, size: 2, z: 39 });
      if (n % 3 === 1) this.sfx("spring_boing", 0.2, { rate: 1.25 + (n % 2) * 0.15 });
      if (n % 5 === 3 && cracks.length < 7) {
        const cr = [{ x: BED.x + 10 + cracks.length * 13.5 + rnd(-3, 3), y: BED.y + 2 }];
        for (let i = 0; i < 4 + (cracks.length % 3); i++) cr.push({ x: cr[i].x + rnd(-6, 6), y: cr[i].y - rnd(5, 10) });
        cracks.push(cr);
      }
    });
    const bounce = () => (going ? Math.round(-3 * beat.s) : 0);
    // The plaster over the bed, as it goes.
    this.paint(21, (c) => {
      c.strokeStyle = "#120d0a"; c.lineWidth = 1;
      for (const cr of cracks) { c.beginPath(); c.moveTo(cr[0].x, cr[0].y); for (const p of cr.slice(1)) c.lineTo(p.x, p.y); c.stroke(); }
    });
    // The bed itself, bouncing: that part of the picture drawn again a pixel or two up and down. The headboard goes
    // a pixel further, into the wall; the lamp on the table beside it jumps.
    this.paint(40, (c) => {
      if (!bedIm?.naturalWidth) return;
      const o = bounce(), hit = going && beat.s > 0.8;
      if (hit) c.drawImage(bedIm, 143, 62, 24, 17, 143 + (beat.n % 2 ? 1 : -1), 61, 24, 17);
      c.drawImage(bedIm, BED.x, BED.y, BED.w, BED.h, BED.x, BED.y + o, BED.w, BED.h);
      if (!hit) return;
      c.drawImage(bedIm, BED.x, BED.y, BED.w, 13, BED.x, BED.y + o - 1, BED.w, 13);
      c.fillStyle = "#fff3c4";
      for (const [x, dx] of [[BED.x + 2, -1], [BED.x + BED.w - 3, 1]]) { c.fillRect(x + dx * 3, BED.y - 2, 2, 1); c.fillRect(x + dx * 5, BED.y - 5, 1, 2); c.fillRect(x + dx * 1, BED.y - 6, 1, 3); }
    });
    // The two of them. A part of the sheet, turned about its own joint.
    const part = (c: CanvasRenderingContext2D, i: number, x: number, y: number, px: number, py: number, rot = 0, flip = false, sy = 1) => {
      c.save(); c.translate(x, y);
      if (rot) c.rotate(rot);
      c.scale(flip ? -1 : 1, sy);
      c.drawImage(parts!, (i % 6) * 64, Math.floor(i / 6) * 64, 64, 64, -px, -py, 64, 64);
      c.restore();
    };
    this.paint(60, (c, now) => {
      if (!going || !parts?.naturalWidth) return;
      // `a`: how far back his hips are (they do the travelling; his feet stay where they are).
      const s = beat.s, HX = 215, HY = 138 + bounce(), a = 5 - 9 * s, mouth = Math.floor(now / 120) % 2 === 0;
      // Her arm out to the side, a cigarette in the hand, and its smoke.
      const sway = Math.sin(now / 800) * 0.05;
      part(c, 10, HX - 12, HY - 35 - s, 54, 32, 0.3 + sway);
      for (let i = 0; i < 6; i++) { const t = (now / 1500 + i / 6) % 1; c.fillStyle = `rgba(214,214,208,${0.55 * (1 - t)})`; c.fillRect(HX - 50 + Math.sin(t * 7 + i) * 3, HY - 53 - s - t * 30, 2 + t * 2, 2 + t * 2); }
      // Her thighs, either side of him.
      part(c, 7, HX + 7, HY - 4 - s, 8, 32, -0.25 - 0.06 * s);
      part(c, 7, HX - 7, HY - 4 - s, 8, 32, 0.25 + 0.06 * s, true);
      // Him: legs (trousers, pants and boots at the far end of them), arse, back.
      part(c, 0, HX, HY + a, 32, 6, 0, false, (51 - a) / 52);
      part(c, 1, HX, HY - 6 + a, 32, 32, 0, false, 1 + 0.05 * (1 - s));
      part(c, 2, HX, HY - 12 + a * 0.55, 32, 46, 0, false, 1 - 0.03 * s);
      // Her face, clear of his shoulder, and her other arm round his back with the nails in.
      part(c, talk.w && mouth ? 6 : 5, HX + 25, HY - 42 - 2.5 * s, 32, 40, 0.2 - 0.06 * s);
      part(c, 9, HX + 24, HY - 34 - s, 10, 32, 2.5);
      // His head: face down in the pillow, or (spoken to) turned to look back over his shoulder. The helmet stays on.
      part(c, talk.cop ? 4 : 3, HX - 2, HY - 40 + a * 0.35 + (talk.cop && mouth ? -1 : 0), 32, 44, talk.cop ? 0.08 : -0.12);
      // Her shins and feet in the air, going with it; a slipper still on the one.
      const r1 = 0.25 + 0.35 * s, r2 = -0.25 - 0.35 * (1 - s);
      part(c, 8, HX + 32, HY - 10 - s, 32, 54, r1);
      part(c, 8, HX - 32, HY - 10 - s, 32, 54, r2, true);
      part(c, 11, HX + 32 + Math.sin(r1) * 37, HY - 10 - s - Math.cos(r1) * 37, 32, 40, r1 + 0.5 + 0.5 * Math.sin(now / 90), false, 0.7);
      // What cannot be shown: a very small black bar, which goes where he goes.
      c.fillStyle = "#fff"; c.fillRect(HX - 7, HY + 4 + a, 14, 7);
      c.fillStyle = "#000"; c.fillRect(HX - 6, HY + 5 + a, 12, 5);
    });
    // His radio on the floor. (The helmet that hung on the bedpost is on his head now.)
    const hat = this.pic("icons/police_hat.png", 172, 64, 70).set({ ox: 0.5, oy: 0.5, scale: 0.5, rot: -0.3 });
    hat.on = false;
    this.paint(30, (c, now) => { c.fillStyle = "#15171c"; c.fillRect(146, 172, 9, 14); c.fillStyle = "#333"; c.fillRect(153, 166, 1, 7); if (Math.floor(now / 450) % 2) { c.fillStyle = "#ff3b3b"; c.fillRect(148, 174, 2, 2); } });
    // Where each of them is: at it, and afterwards with the duvet up to their chins.
    const SHEZ = { x: 240, y: 74 }, COPB = { x: 200, y: 74 }, RADIO = { x: 150, y: 164 }, SHEZ_ON = { x: 246, y: 72 }, COP_ON = { x: 213, y: 62 };
    // Their heads over the duvet, once they have stopped. (His helmet is still on.)
    const sz = this.img("art/shezleigh-rot.png"), nk = this.img("art/copbare-rot.png"), lidIm = this.img("icons/police_hat.png");
    this.paint(55, (c) => {
      if (!heads) return;
      if (!dead.shez && sz?.naturalWidth) c.drawImage(sz, 0, 8, 88, 30, SHEZ.x - 44, 70, 88, 30);
      if (!dead.cop && !copOut && nk?.naturalWidth) { c.drawImage(nk, 0, 8, 88, 28, COPB.x - 44, 72, 88, 28); if (lidIm?.naturalWidth) c.drawImage(lidIm, COPB.x - 12, 65, 24, 24); }
    });
    // The window: whole until somebody leaves by it.
    let broken = false;
    this.paint(20, (c, now) => {
      if (!broken) return;
      c.fillStyle = "#05070c"; c.beginPath(); c.moveTo(80, 22); c.lineTo(112, 18); c.lineTo(118, 44); c.lineTo(104, 66); c.lineTo(84, 60); c.lineTo(76, 40); c.fill();
      c.strokeStyle = "#cfe8ff"; c.lineWidth = 1; c.beginPath(); c.moveTo(80, 22); c.lineTo(70, 14); c.moveTo(118, 44); c.lineTo(126, 40); c.moveTo(84, 60); c.lineTo(78, 70); c.stroke();
      const s = Math.sin(now / 300) * 3; c.fillStyle = "#e8e2d4"; c.fillRect(70 + s, 16, 6, 44); c.fillRect(120 - s, 16, 6, 44);
    });
    const g = this.grozz(318, 118, DIR.S);
    if (gun) this.carry(g);
    void this.look(214, 124, 1.5);
    const creak = () => this.sfx("evs_creak", 0.8);
    creak();
    let creaks = this.every(4100, creak);
    this.dark = 1;
    const fadeIn = this.fade(0, 450);
    await g.walk(296, 168, 70);
    await fadeIn;
    g.face(DIR.W);
    await this.wait(700);
    // In close. She has seen him, over the officer's shoulder, and carries on: with the officer, and with Grozz.
    // The officer is embarrassed, and official, and does not stop either (he slows down to speak, as one would).
    void this.look(236, 124, 2, 700);
    const her = (on: boolean) => { talk.w = on; }, him = (on: boolean) => { talk.cop = on; void this.tween(beat, { rate: on ? 0.5 : 1 }, 250); };
    await this.say("b_seen", SHEZ_ON, { act: her });
    await this.say("b_evening", COP_ON, { act: him });
    this.sfx("radio_squelch", 0.6);
    await this.say("b_radio", RADIO);
    await this.say("b_ongoing", COP_ON, { act: him });
    await this.say("b_bins", SHEZ_ON, { act: her });

    // ----- what the branches are made of -----
    const stopIt = () => {
      if (!going) return;
      going = false; heads = true; beat.on = false; this.stop(creaks);
      // They are under the duvet before anybody sees how: feathers, and her slipper across the room.
      this.bits(215, 122, 46, ["#ffffff", "#f3e9e0", "#e58fb8", "#f6dfd2"], { vx: 0, vy: -80, spread: 130, g: 210, life: 950, size: 3, z: 70 });
      const sl = this.pic("scenes/bed_parts.png", 250, 100, 80).set({ src: [320, 64, 64, 64], ox: 0.5, oy: 0.5 });
      void this.tween(sl, { x: 282, y: 214, rot: 7 }, 650);
      this.sfx("spring_boing", 0.5);
    };
    const flashAt = (x: number, y: number, inBed = true) => {
      // The shot: a flash, a bang, and where the head was, nothing.
      g.play("punch", false, 14);
      this.flash = performance.now() + 160; this.jolt(420);
      this.sfx("evs_shotgun", 1); this.sfx("gore_burst", 0.9);
      this.bits(x, y, 70, ["#c8102e", "#8e1626", "#e8475a", "#f3d9c6", "#5a0b16"], { vx: -90, vy: -90, spread: 130, g: 420, life: 1100, size: 4 });
      this.bits(x, y, 26, ["#8e1626", "#5a0b16", "#c8102e"], { vx: -40, vy: -40, spread: 60, g: 300, size: 3, z: 45, stay: true });
      setTimeout(() => { if (!this.over) this.sfx("gore_spurt", 0.6); }, 350);
      // Up the wall behind the bed.
      const sp = Array.from({ length: 40 }, () => ({ x: x + rnd(-34, 20), y: y - rnd(8, 46), s: rnd(1, 4) }));
      this.paint(21, (c) => { c.fillStyle = "#8e1626"; for (const p of sp) c.fillRect(p.x, p.y, p.s, p.s); });
      if (!inBed) return;
      // What is left on the pillow, and running down the duvet.
      const drips = Array.from({ length: 7 }, (_, i) => ({ dx: -10 + i * 3.4 + rnd(-1, 1), len: rnd(6, 26) }));
      const born = performance.now();
      this.paint(57, (c, now) => {
        const k = Math.min(1, (now - born) / 2600);
        c.fillStyle = "#6e0c1a"; c.beginPath(); c.ellipse(x, y + 4, 13, 8, 0, 0, 6.3); c.fill();
        c.fillStyle = "#a3122a"; c.beginPath(); c.ellipse(x - 1, y + 3, 9, 5, 0, 0, 6.3); c.fill();
        for (const d of drips) c.fillRect(x + d.dx, y + 8, 2, d.len * k);
      });
    };
    let cop: Person | null = null, bar: Paint | null = null, lid: Paint | null = null;
    /** The officer out of bed: nothing on but the helmet, and a bar. */
    const copUp = async (x: number, y: number) => {
      copOut = true; hat.on = false;
      const p = (cop = this.person("copbare", 196, 150, DIR.S));
      const hatIm = this.img("icons/police_hat.png");
      lid = this.paint(0, (c) => { if (!hatIm?.naturalWidth || p.cropTop > 0 || p.alpha <= 0) return; c.drawImage(hatIm, p.x - 12, p.y - 70, 24, 24); lid!.z = p.z + 1; });
      // The bar: long, black, and hanging from where it hangs. It swings when he moves.
      let lastX = p.x, lastY = p.y, swing = 0;
      bar = this.paint(0, (c, now) => {
        if (p.alpha <= 0) return;
        // (On the floor it lies where it fell, still doing its job.)
        if (p.rot !== 0) { if (p.rot > -1.5) return; c.fillStyle = "#fff"; c.fillRect(p.x - 30, p.y + 2, 25, 8); c.fillStyle = "#000"; c.fillRect(p.x - 29, p.y + 3, 23, 6); bar!.z = p.z + 1; return; }
        const moving = Math.hypot(p.x - lastX, p.y - lastY) > 0.05; lastX = p.x; lastY = p.y;
        swing += ((moving ? 0.55 : 0.07) - swing) * 0.1;
        const a = Math.sin(now / (moving ? 70 : 420)) * swing, back = p.dir >= 3 && p.dir <= 5, side = p.dir === 2 ? 3 : p.dir === 6 ? -3 : 0;
        c.save(); c.translate(p.x + side, p.y - 24 * p.scale); c.rotate(a);
        c.fillStyle = "#fff"; c.fillRect(-4, -1, 8, 25);
        c.fillStyle = "#000"; c.fillRect(-3, 0, 6, 23);
        c.restore();
        bar!.z = p.z + (back ? -1 : 1);
      });
      await p.walk(x, y, 110);
      p.face(DIR.E);
    };
    /** Out of the window, and what is heard afterwards. */
    const window_ = async () => {
      if (!cop) await copUp(170, 150);
      const p = cop!;
      this.mark("home:window");
      void this.look(170, 100, 1.45, 350);
      await p.walk(120, 96, 210);
      p.play("run", true, 14); p.dir = DIR.NW;
      await this.tween(p, { x: 98, y: 52, scale: 0.8 }, 220, false);
      broken = true; p.alpha = 0;
      this.sfx("glass_smash", 1); this.jolt(250);
      this.bits(98, 44, 34, ["#cfe8ff", "#ffffff", "#7a9ab8"], { vx: 10, vy: -30, spread: 90, g: 380, life: 900, size: 3 });
      this.sfx("fall_scream", 0.8);
      // (The camera stays on the empty window for the fall, and him turning to look.)
      g.face(DIR.W);
      await this.wait(1150);
      this.sfx("splat", 1); this.sfx("bodyfall", 0.9); this.jolt(300);
      this.home.officer = false; this.fellOut = true;
      await this.wait(700);
    };
    const shootHim = async () => {
      this.mark("home:shoot-him");
      if (cop) {
        const p = cop;
        g.dir = p.x < g.x ? DIR.W : DIR.E;
        flashAt(p.x, p.y - 62, false);
        // What is left of him stands a moment, then goes over like a wardrobe.
        p.cropTop = 26; p.face(DIR.S); p.play("rot");
        if (lid) (lid as Paint).on = false;
        const neck = this.paint(0, (c, now) => { if (p.rot > 1.2) return; c.fillStyle = "#c8102e"; for (let i = 0; i < 5; i++) c.fillRect(p.x - 3 + i * 1.5, p.y - 48 - ((now / 30 + i * 7) % 16), 1.5, 3); neck.z = p.z + 2; });
        await this.wait(520);
        await this.tween(p, { rot: -Math.PI / 2, y: p.y + 6 }, 300, false);
        this.sfx("bodyfall", 0.9); this.jolt(160);
        const born = performance.now(), nx = p.x - 42, ny = p.y - 4;
        this.paint(35, (c, now) => { const k = Math.min(1, (now - born) / 3000); drawPool(onCanvas(c), nx - 4, ny + 2, 4 + 12 * k, 0.5, 9.1); });
      } else {
        stopIt();
        await this.wait(350);
        flashAt(COPB.x, COPB.y + 6);
        dead.cop = true;
      }
      dead.cop = true;
      h.officer = false; h.shots++; h.how = "shot";
      // His helmet, spinning on the floor.
      const lidPic = this.pic("icons/police_hat.png", 226, 200, 80).set({ ox: 0.5, oy: 0.5, scale: 0.5 });
      void this.tween(lidPic, { rot: 9, x: 214, y: 214 }, 1200);
      hat.on = false;
      await this.wait(900);
      g.face(DIR.W);
      await this.say("b_taken", g.head);
    };
    const shootHer = async () => {
      this.mark("home:shoot-her");
      stopIt();
      await this.wait(350);
      flashAt(SHEZ.x, SHEZ.y + 6);
      dead.shez = true;
      h.shez = false; h.shots++; h.how = "shot";
      await this.wait(900);
      g.face(DIR.W);
      await this.say("b_nails", g.head);
    };

    const first: Option[] = [{ id: "oi", label: "Shout “OI!”", hint: "They stop." }];
    if (gun) first.push({ id: "shoot_him", label: "Shoot him", hint: "The policeman. In the head." }, { id: "shoot_her", label: "Shoot her", hint: "Shezleigh. In the head." });
    first.push({ id: "watch", label: "Say nothing", hint: "Stand and watch. Waiting does this too." });
    this.mark("home:bedroom:choose");
    void this.look(232, 118, 1.6, 900);
    let pick = await this.choose(first, { ms: 12000, id: "watch" });

    if (pick === "watch") {
      // He finds it interesting. Crisps.
      this.mark("home:watch");
      h.how = "watched";
      const cr = this.pic("scenes/crisps.png", g.x - 12, g.y - 34, g.z + 2).set({ ox: 0.5, oy: 0.5, scale: 0.5 });
      this.sfx("munch", 0.8);
      await this.say("b_watch", g.head);
      this.sfx("munch", 0.8);
      await this.wait(1100);
      stopIt();
      this.sfx("scream", 0.6); this.jolt(150);
      await this.say("b_grozz", SHEZ);
      void this.say("b_cop_panic", COPB);
      await this.wait(700);
      await window_();
      cr.on = false;
      await this.say("b_notlook", SHEZ);
      await this.say("b_warm", g.head);
      await this.say("b_what", SHEZ);
      await this.say("b_along", g.head, { hold: 400 });
    } else {
      if (pick === "oi") {
        this.mark("home:oi");
        g.play("rage", false, 12); this.jolt(350);
        await this.say("b_oi", g.head);
        stopIt();
        this.sfx("scream", 0.6);
        await this.say("b_notlook", SHEZ);
        await copUp(170, 152);
        await this.say("b_statement", cop!.head);
        await this.say("b_thorough", SHEZ);
        g.face(DIR.W);
        const second: Option[] = [{ id: "out", label: "Tell him to get out", hint: "He goes. The helmet stays." }];
        if (gun) second.push({ id: "shoot_him", label: "Shoot him", hint: "The policeman. In the head." }, { id: "shoot_her", label: "Shoot her", hint: "Shezleigh. In the head." });
        this.mark("home:oi:choose");
        pick = await this.choose(second);
      }
      if (pick === "out") {
        this.mark("home:out");
        h.how = "spared"; h.officer = true;
        await this.say("b_out", g.head);
        // The helmet comes off and stays; he goes, past Grozz, to the door.
        const p = cop!;
        if (lid) (lid as Paint).on = false;
        const left = this.pic("icons/police_hat.png", p.x - 4, p.y - 58, 80).set({ ox: 0.5, oy: 0.5, scale: 0.5 });
        void this.tween(left, { y: p.y + 2, rot: 0.6 }, 320, false);
        await this.say("b_yessir", p.head);
        await p.walk(250, 190, 120);
        await p.walk(318, 122, 150);
        p.alpha = 0;
        this.sfx("op_door", 0.6);
        await this.wait(500);
        await this.say("b_sandwich", g.head, { hold: 400 });
      } else if (pick === "shoot_him") {
        await shootHim();
        this.sfx("scream", 0.7);
        await this.say("b_lunatic", SHEZ);
        this.mark("home:after-him:choose");
        const more = await this.choose([{ id: "shoot_her", label: "Shoot her too", hint: "No witnesses." }, { id: "leave", label: "Leave it", hint: "She can clean up." }]);
        if (more === "shoot_her") await shootHer(); else await this.say("b_fell", g.head, { hold: 400 });
      } else if (pick === "shoot_her") {
        await shootHer();
        if (!dead.cop) {
          if (!cop) await copUp(170, 152);
          await this.say("b_cop_jesus", cop!.head);
          this.mark("home:after-her:choose");
          const more = await this.choose([{ id: "shoot_him", label: "Shoot him too", hint: "The policeman. In the head." }, { id: "run", label: "Let him run", hint: "He is looking at the window." }], { ms: 6000, id: "run" });
          if (more === "shoot_him") await shootHim(); else await window_();
        }
        if (!h.shez) await this.say("b_quiet", g.head, { hold: 400 });
      }
    }
    void creaks; void bar;
    this.state.home = { ...h };
    this.mark("home:bedroom:done");
    await this.wait(500);
    await this.fade(1, 500);
  }

  /** Downstairs again. The children are told nothing true. */
  private async afterwards(): Promise<void> {
    this.mark("home:after");
    const h = this.home;
    this.pic("scenes/room.png", 0, 0, 0);
    void this.look(215, 140, 1.5);
    const jr = this.person("grozzyjr", 126, 140, DIR.E), scr = this.person("screnton", 158, 140, DIR.E);
    jr.face(DIR.E); scr.face(DIR.E);
    const g = this.grozz(372, 118, DIR.W);
    if (h.shots > 0) {
      // It is on him.
      const fl = Array.from({ length: 16 }, () => ({ x: rnd(-11, 11), y: rnd(-58, -14), s: rnd(1, 3) }));
      const blood = this.paint(0, (c) => { c.fillStyle = "#b3122a"; for (const p of fl) c.fillRect(g.x + p.x, g.y + p.y, p.s, p.s); blood.z = g.z + 1; });
    }
    this.dark = 1;
    const fadeIn = this.fade(0, 450);
    await g.walk(300, 142, 80);
    await fadeIn;
    g.face(DIR.W);
    for (const k of kidsScene(h)) {
      const who = LINES[k]?.who;
      this.mark(`home:after:${k}`);
      await this.say(k, who === "jr" ? jr.head : who === "scr" ? scr.head : g.head, { hold: who === "g" ? 300 : 0 });
      if (k === "k_left") { jr.play("cry"); scr.play("cry"); this.sfx("op_wail", 0.5); }
    }
    this.sfx("gulp", 0.8);
    await this.wait(900);
    await this.fade(1, 700);
  }

  /** Last of all, if the officer went out of the window: the back garden, what is left of him, and Ronson. Nobody
   *  speaks. The children are indoors and know nothing of it. */
  private async garden(): Promise<void> {
    this.mark("home:garden");
    this.pic("scenes/garden.png", 0, 0, 0);
    const im = this.img("art/copbare-rot.png"), hatIm = this.img("icons/police_hat.png");
    const B = { x: 190, y: 158 };
    // What is left of him, as it landed: on his back, head on backwards, one leg up over his chest and the other
    // out sideways the wrong way. Each part is cut from his own picture so that the dog can take them one at a time.
    const st = { tug: 0, gut: 0, gutSnap: 0, leg: 0, legX: 0, legY: 0, legRot: 1.9, head: 0, headX: 0, headY: 0, headRot: 2.6, bar: 23, barOn: true, barX: 0, barY: 0, barRot: 0, open: 0, twitch: 0 };
    const pool = { r: 6 };
    this.paint(20, (c) => {
      // The dent he made, glass round it, and what is coming out of him.
      c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.ellipse(B.x, B.y + 2, 40, 17, 0, 0, 6.3); c.fill();
      drawPool(onCanvas(c), B.x + 2, B.y + 4, pool.r * 1.9, 0.52, 3.7);
    });
    const glass = Array.from({ length: 26 }, () => ({ x: B.x + rnd(-52, 52), y: B.y + rnd(-22, 24), s: rnd(1, 3) }));
    this.paint(21, (c) => { for (const g of glass) { c.fillStyle = g.s > 2 ? "#cfe8ff" : "#7a9ab8"; c.fillRect(g.x, g.y, g.s, g.s); } });
    const ron = this.person("ronson", 300, 330, DIR.N, 0.74);
    const mouth = () => ({ x: ron.x - 17, y: ron.y - 13 });
    const body = this.paint(100 + B.y, (c, now) => {
      if (!im?.naturalWidth) return;
      const jx = st.tug * 3 + (st.twitch ? Math.sin(now / 35) * st.twitch : 0), jy = st.tug * Math.sin(now / 45) * 1.5;
      const part = (sx: number, sy: number, sw: number, sh: number, x: number, y: number, rot: number, px: number, py: number, frame = 0) => {
        c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(im, frame * 88 + sx, sy, sw, sh, -px, -py, sw, sh); c.restore();
      };
      // Torso, lying across (head end to the left).
      part(26, 30, 36, 24, B.x + jx, B.y + jy, -Math.PI / 2, 18, 12);
      // The belly, once opened: a red hole and what is in it.
      if (st.open > 0) {
        c.fillStyle = "#5a0b16"; c.beginPath(); c.ellipse(B.x + 4 + jx, B.y + jy, 7 * st.open, 6 * st.open, 0, 0, 6.3); c.fill();
        c.fillStyle = "#c8102e"; c.beginPath(); c.ellipse(B.x + 4 + jx, B.y + jy, 5 * st.open, 4 * st.open, 0, 0, 6.3); c.fill();
        c.fillStyle = "#f3a6b0"; for (let i = 0; i < 4; i++) c.fillRect(B.x + 1 + i * 2 + jx, B.y - 2 + (i % 2) * 3 + jy, 3, 2);
        c.fillStyle = "#f4f0e6"; c.fillRect(B.x - 2 + jx, B.y - 5 + jy, 1.5, 9); c.fillRect(B.x + 9 + jx, B.y - 4 + jy, 1.5, 8);
      }
      // The left leg, up over his own chest. The right one, out sideways, until it is taken.
      part(30, 52, 14, 24, B.x + 12 + jx, B.y - 5 + jy, -2.5, 7, 2);
      if (st.leg === 0) part(44, 52, 14, 24, B.x + 12 + jx, B.y + 6 + jy, 1.9, 7, 2);
      // An arm that bends twice.
      c.strokeStyle = "#000"; c.lineWidth = 6; c.lineCap = "round"; c.beginPath(); c.moveTo(B.x - 10 + jx, B.y + 9 + jy); c.lineTo(B.x - 2 + jx, B.y + 22 + jy); c.lineTo(B.x - 16 + jx, B.y + 26 + jy); c.stroke();
      c.strokeStyle = "#e9b596"; c.lineWidth = 4; c.stroke();
      // His head, on backwards (the back of it, from his own picture), until it comes away.
      if (st.head === 0) part(32, 10, 24, 22, B.x - 19 + jx, B.y + jy, 2.6, 12, 11, 4);
      // The bar. Still there.
      if (st.barOn && st.bar <= 23) { c.save(); c.translate(B.x + 12 + jx, B.y + jy); c.rotate(-0.25); c.fillStyle = "#fff"; c.fillRect(-1, -4, 25, 8); c.fillStyle = "#000"; c.fillRect(0, -3, 23, 6); c.restore(); }
    });
    void body;
    // The parts once they have left him.
    this.paint(400, (c) => {
      if (!im?.naturalWidth) return;
      if (st.leg > 0) {
        c.save(); c.translate(st.legX, st.legY); c.rotate(st.legRot); c.drawImage(im, 44, 52, 14, 24, -7, -2, 14, 24);
        c.fillStyle = "#8e1626"; c.fillRect(-4, -5, 8, 4); c.fillStyle = "#f4f0e6"; c.fillRect(-1.5, -8, 3, 4); c.restore();
      }
      if (st.head > 0) {
        c.save(); c.translate(st.headX, st.headY); c.rotate(st.headRot); c.drawImage(im, 32, 10, 24, 22, -12, -11, 24, 22);
        c.fillStyle = "#8e1626"; c.fillRect(-5, 9, 10, 4); c.restore();
      }
      // The bar, stretched between him and the dog, and afterwards wherever it went.
      if (st.barOn && st.bar > 23) {
        const m = mouth(), ax = B.x + 12, ay = B.y, d = Math.hypot(m.x - ax, m.y - ay), w = Math.max(2, 6 * (23 / Math.max(23, d)) + 1.2);
        c.save(); c.translate(ax, ay); c.rotate(Math.atan2(m.y - ay, m.x - ax)); c.fillStyle = "#fff"; c.fillRect(-1, -w / 2 - 1, d + 2, w + 2); c.fillStyle = "#000"; c.fillRect(0, -w / 2, d, w); c.restore();
      }
      if (!st.barOn) { c.save(); c.translate(st.barX, st.barY); c.rotate(st.barRot); c.fillStyle = "#fff"; c.fillRect(-13, -4, 25, 8); c.fillStyle = "#000"; c.fillRect(-12, -3, 23, 6); c.restore(); }
    });
    // What comes out when he pulls: a rope of it, sagging, from the hole to his teeth.
    this.paint(300, (c, now) => {
      if (st.gut <= 0 && st.gutSnap <= 0) return;
      const a = { x: B.x + 4, y: B.y }, m = st.gut > 0 ? mouth() : { x: B.x + 4 + st.gutSnap * 26, y: B.y + 10 };
      const sag = st.gut > 0 ? Math.max(2, 22 - Math.hypot(m.x - a.x, m.y - a.y) * 0.25) : 3, wob = Math.sin(now / 50) * 1.5;
      for (const [col, w] of [["#3a0710", 6], ["#d9607a", 4], ["#f3a6b0", 1.5]] as const) {
        c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(a.x, a.y);
        c.quadraticCurveTo((a.x + m.x) / 2, (a.y + m.y) / 2 + sag + wob, m.x, m.y); c.stroke();
      }
    });
    const hat = this.pic("icons/police_hat.png", B.x - 50, B.y + 22, 30).set({ ox: 0.5, oy: 0.5, scale: 0.5, rot: 2.2 });
    void hat; void hatIm;
    const spurt = (n = 14, big = false) => { const m = mouth(); this.bits(m.x, m.y, n, ["#c8102e", "#8e1626", "#e8475a", "#5a0b16"], { vx: 40, vy: -70, spread: big ? 120 : 70, g: 380, life: 800, size: big ? 4 : 3 }); this.bits(m.x, m.y + 6, Math.ceil(n / 3), ["#8e1626", "#5a0b16"], { vx: 20, vy: -20, spread: 50, g: 300, size: 3, z: 22, stay: true }); pool.r = Math.min(20, pool.r + (big ? 2 : 0.8)); };
    void this.look(B.x + 10, B.y - 4, 1.55);
    this.caption(null, "");
    this.dark = 1;
    await this.fade(0, 600);
    // He twitches. Once.
    await this.wait(550);
    st.twitch = 1.2; await this.wait(380); st.twitch = 0;
    await this.wait(500);
    // Ronson has smelt it.
    this.sfx("pit_growl", 0.8);
    await ron.walk(B.x + 44, B.y + 6, 190);
    ron.dir = DIR.W; ron.play("rot");
    this.sfx("sniff", 0.9);
    await this.wait(550);
    // In.
    this.mark("home:garden:in");
    ron.play("lunge", false, 14);
    await this.tween(ron, { x: B.x + 26, y: B.y + 8 }, 160, false);
    this.sfx("dog_savage", 1); this.sfx("gore_burst", 0.8); this.jolt(350);
    st.open = 1; st.tug = 1; spurt(26, true);
    ron.play("chew", true, 16);
    await this.wait(520);
    // And out again, with a length of him.
    this.mark("home:garden:rope");
    st.gut = 1;
    this.sfx("flesh_rip", 0.9);
    await this.tween(ron, { x: B.x + 86, y: B.y + 22 }, 1100);
    await this.wait(160);
    st.gut = 0; st.gutSnap = 1; st.tug = 0;
    this.sfx("gore_spurt", 1); this.jolt(200); spurt(18);
    await this.tween(st, { gutSnap: 0.55 }, 300);
    // Back for more.
    this.mark("home:garden:feast");
    await this.tween(ron, { x: B.x + 26, y: B.y + 8 }, 320, false);
    st.tug = 1.4;
    const chomp = this.every(230, () => { spurt(8); if (Math.random() < 0.5) this.sfx(Math.random() < 0.5 ? "munch" : "pit_gnash", 0.7); this.shake = performance.now() + 70; });
    this.sfx("dog_maul", 0.9);
    await this.wait(1500);
    this.stop(chomp);
    // The leg.
    this.mark("home:garden:leg");
    st.tug = 0;
    this.sfx("stomp_crunch", 1); this.jolt(260);
    st.leg = 1; st.legX = B.x + 16; st.legY = B.y + 8; spurt(20, true);
    const carry = this.every(30, () => { const m = mouth(); st.legX = m.x; st.legY = m.y; st.legRot = 1.6 + Math.sin(performance.now() / 55) * 1.1; });
    await this.tween(ron, { x: B.x + 70, y: B.y + 30 }, 420);
    const fling = this.every(140, () => spurt(5));
    this.sfx("dog_savage", 0.8);
    await this.wait(1100);
    this.stop(carry); this.stop(fling);
    void this.tween(st, { legX: B.x + 104, legY: B.y + 44, legRot: 4.4 }, 380);
    // The head.
    this.mark("home:garden:head");
    await ron.walk(B.x - 4, B.y + 16, 230);
    ron.dir = DIR.NW; ron.play("lunge", false, 14);
    await this.wait(200);
    this.sfx("head_splat", 1); this.sfx("flesh_rip", 0.8); this.jolt(320);
    st.head = 1; st.headX = B.x - 19; st.headY = B.y;
    this.bits(B.x - 16, B.y, 40, ["#c8102e", "#8e1626", "#e8475a", "#f3d9c6"], { vx: -30, vy: -100, spread: 130, g: 420, life: 1000, size: 4 });
    pool.r = Math.min(22, pool.r + 4);
    // It rolls down toward us and stops, looking up.
    await this.tween(st, { headX: B.x - 46, headY: B.y + 50, headRot: 2.6 + Math.PI * 3 }, 900);
    this.sfx("bodyfall", 0.5);
    // Last, the bar. He gets hold of the end of it and it does not want to come.
    this.mark("home:garden:bar");
    await ron.walk(B.x + 52, B.y + 4, 200);
    ron.dir = DIR.W; ron.play("chew", true, 16);
    st.bar = 24; st.tug = 0.8;
    this.sfx("pit_growl", 0.9);
    void this.look(B.x + 46, B.y + 2, 1.55, 900);
    await this.tween(ron, { x: B.x + 108, y: B.y + 20 }, 1500);
    await this.wait(250);
    this.sfx("whoosh", 1); this.sfx("flesh_rip", 0.7); this.jolt(220);
    st.barOn = false; st.tug = 0; const m0 = mouth(); st.barX = m0.x; st.barY = m0.y; spurt(16);
    // He has it. He sits down with it.
    const hold = this.every(30, () => { const m = mouth(); st.barX = m.x - 4; st.barY = m.y + 2; st.barRot = Math.sin(performance.now() / 300) * 0.08; });
    ron.dir = DIR.S; ron.play("rot");
    this.mark("home:garden:done");
    await this.wait(700);
    this.sfx("evs_belch", 0.9);
    await this.wait(1100);
    this.stop(hold);
    await this.fade(1, 800);
  }
}

/** Play the evening over the page. `done` is called once, when it is over or skipped. */
export function playEvening(o: EveningOpts): Evening { return new Evening(o); }

/** The pictures the evening opens with (the news, then the coach), fetched while the full-time scenes are still on,
 *  so the bulletin does not open on a black screen while they arrive (critic, 3 Dec: several seconds of black with
 *  only the commentary). Called once the day has ended in a result; harmless to call again. */
const PRE = new Map<string, { im: HTMLImageElement; ready: Promise<void> }>();
export function preloadEvening(): void {
  for (const p of ["scenes/tv_studio_bg.png", "scenes/tv_studio_front.png", "art/penelope-talk.png", "scenes/codec_clive.png", "scenes/coach_bg.png", "scenes/grozz_seat.png", "scenes/codec_shez.png"]) {
    if (PRE.has(p)) continue;
    const im = new Image();
    const ready = new Promise<void>((res) => { im.onload = () => res(); im.onerror = () => { PRE.delete(p); res(); }; });
    im.src = assetURL(p);
    PRE.set(p, { im, ready });
  }
}
