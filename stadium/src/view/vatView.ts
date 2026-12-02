// The pub's waste on screen (the sim's side is stadium/vat.ts and the `sick` state in stadium/fstates.ts; the
// tank's 3D model is three/vat.ts). Here: what moves at the vat (the pipe coughing into it, the flies, the haze,
// the bubbles), the whole of it drawn flat for when the 3D world is off; footballers being ill on the pitch (which
// frame of the sick sheet, what lands on the grass at each end of them, what it does to their shorts, the noises,
// spaced out); and the things the beer line's two cut-aways need to look at (the man in the pub gents, the slug up
// the hose, the kegs, the pint at the bar and the man who drinks it). Read-only: nothing here changes the world.
import type Phaser from "phaser";
import type { World } from "../core/world";
import type { Actor } from "../core/types";
import { hasVat, VAT } from "../stadium/layout";
import { BAR_CUT, cutSpots, GUSH_SECS, HOSE_CUT, vatView } from "../stadium/vat";
import { BILE, FILTH, pool, type Liquid } from "./liquid";
import type { Projection } from "./projection";
import type { Paint3D } from "./three/gfx";
import { VATC } from "./three/vat";

/** What this file needs of the scene. */
interface Host {
  w: World; P: Projection; pc: Actor;
  stage: { paint(o: { mode?: "flat" | "up"; order?: number }): Paint3D } | null;
  add: Phaser.GameObjects.GameObjectFactory;
  audio: { play(name: any, volume?: number, opts?: { rate?: number; minGap?: number }): number };
  cameras: { main: { shake(ms: number, k: number): unknown } };
  pcLine: { text: string; until: number } | null;
  sceneOn: boolean;
}
type G = Phaser.GameObjects.Graphics;
interface Splat { x: number; y: number; r: number; max: number; what: Liquid; seed: number; t0: number }
interface View {
  g: G; ground: G; p3: Paint3D | null; for: unknown;
  /** Footballers being ill: the tick each began, and which way he was facing. */
  ill: Map<string, { from: number; facing: number }>;
  /** Whose shorts have had it. */
  soiled: Set<string>;
  splats: Splat[];
  /** A cut-away under way: which, when it began, and (the bar's) who drinks it. */
  cut: { part: "hose" | "bar"; t0: number; who?: string; told: Set<string> } | null;
}
const VIEWS = new WeakMap<object, View>();
function view(sc: Host): View {
  let v = VIEWS.get(sc);
  if (v && v.for === sc.stage) return v;
  if (v && !v.p3) { v.g.destroy(); v.ground.destroy(); }
  const p3 = sc.stage ? sc.stage.paint({ mode: "up", order: 5.35 }) : null;
  const ground = sc.stage ? (sc.stage.paint({ mode: "flat", order: 3.35 }) as unknown as G) : sc.add.graphics().setDepth(0.63);
  v = { g: p3 ? (p3 as unknown as G) : sc.add.graphics().setDepth(99), ground, p3, for: sc.stage, ill: v?.ill ?? new Map(), soiled: v?.soiled ?? new Set(), splats: v?.splats ?? [], cut: v?.cut ?? null };
  VIEWS.set(sc, v);
  return v;
}
const hash = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };
const INK = VATC.ink;

/** Which picture of a man being ill to show (the sick sheet: stood, down on his knees, then bringing it up): the
 *  drop, the heave over and over, and back on his feet at the end. The sheet's frame index for direction `di`. */
export function vatPose(sc: object, a: Actor, tick: number, di: number, n: number): number {
  const v = VIEWS.get(sc), from = v?.ill.get(a.id)?.from ?? tick - 600, el = (tick - from) / 60, left = ((a.fb?.ill ?? tick) - tick) / 60;
  const kneel = Math.min(4, n - 1), last = n - 1;
  let f: number;
  if (left < 0.5) f = Math.max(0, Math.min(kneel, Math.floor(left / 0.125)));
  else if (el < 0.6) f = Math.min(kneel, Math.floor(el / 0.12));
  else { const k = Math.floor((el - 0.6) / 0.2) % 12; f = Math.min(last, kneel + [1, 2, 3, 4, 4, 3, 4, 4, 3, 2, 1, 0][k]); }
  return di * n + f;
}

/** Each frame, once the world's drawn. */
export function drawVat(sc: Host): void {
  const v = view(sc), { g, ground, p3 } = v, P = sc.P, now = performance.now(), u = P.S / 32, s = sc.w.state, tick = s.tick;
  g.clear(); ground.clear();

  // ---- What's on the grass, and on them. ----
  if (v.splats.length) {
    if (v.splats.length > 40) v.splats.splice(0, v.splats.length - 40);
    (ground as unknown as Paint3D | G as any).flat?.(0.045);
    for (const q of v.splats) {
      const age = (now - q.t0) / 1000;
      q.r = Math.min(q.max, 0.08 + age * 0.45) * (age > 110 ? Math.max(0, 1 - (age - 110) / 15) : 1);
      if (q.r > 0.02) pool(ground as any, P.sx(q.x, q.y), P.sy(q.x, q.y), q.r * P.S, P.K, q.seed, q.what);
    }
    v.splats = v.splats.filter((q) => now - q.t0 < 125000);
  }
  for (const id of v.soiled) {
    const a = s.actors[id];
    if (!a?.fb || a.fb.status !== "playing" || a.hiddenIn) { if (!a?.fb || a.fb.status === "gone") v.soiled.delete(id); continue; }
    // Down the back of his shorts and the inside of a leg. Lower while he's on his knees.
    const z = (a.fb.ill ?? 0) > tick ? 0.42 : 0.74, x = P.sx(a.x, a.y), y = P.sy(a.x, a.y, z);
    p3?.at(a.x, a.y, 0.09);
    g.fillStyle(FILTH.rim, 0.95).fillEllipse(x, y, 11 * u, 7.5 * u);
    g.fillStyle(FILTH.body, 1).fillEllipse(x, y, 9 * u, 6 * u);
    g.fillStyle(FILTH.body, 0.95).fillRect(x - 3.5 * u, y, 2.2 * u, 9 * u).fillRect(x + 1.8 * u, y, 1.8 * u, 6 * u);
    g.fillStyle(FILTH.wet, 0.9).fillEllipse(x - 1 * u, y - 1 * u, 4 * u, 2.5 * u);
  }
  for (const [id, q] of v.ill) { const a = s.actors[id]; if (!a?.fb || (a.fb.ill ?? 0) <= tick) v.ill.delete(id); else {
    // Bringing it up: a rope of it from his mouth to the grass, every time he heaves.
    const el = (tick - q.from) / 60, k = Math.floor((el - 0.6) / 0.2) % 12;
    if (el > 0.7 && (k === 2 || k === 3 || k === 5 || k === 6)) {
      const fx = a.x + Math.cos(q.facing) * 0.5, fy = a.y + Math.sin(q.facing) * 0.5;
      p3?.at(fx, fy, 0.1);
      const x = P.sx(fx, fy), y0 = P.sy(fx, fy, 0.34), y1 = P.sy(fx, fy, 0.02), wob = Math.sin(now / 40) * u;
      g.fillStyle(BILE.rim, 0.9).fillRect(x - 2.4 * u + wob, y0, 4.8 * u, y1 - y0);
      g.fillStyle(BILE.wet, 1).fillRect(x - 1.5 * u + wob, y0, 3 * u, y1 - y0);
      for (let i = 0; i < 4; i++) { const an = now / 90 + i * 1.7, r = (3 + ((now / 30 + i * 9) % 9)) * u; g.fillStyle(i % 2 ? BILE.body : BILE.wet, 0.9).fillCircle(x + Math.cos(an) * r, y1 - Math.abs(Math.sin(an)) * r * 0.6, 1.3 * u); }
    }
  } }

  // ---- The cut-aways' props. ----
  if (v.cut) drawCut(sc, v, now, u);

  // ---- The vat. ----
  const vv = vatView(sc.w), pc = sc.pc;
  if (!vv) return;
  const cx = (VAT.x0 + VAT.x1) / 2, cy = (VAT.y0 + VAT.y1) / 2;
  if (!p3) flat(sc, g);
  if (pc && Math.hypot(pc.x - cx, pc.y - cy) > 45 && !(sc as unknown as { cine?: unknown }).cine) return;
  const X = (x: number, y: number) => P.sx(x, y), Y = (x: number, y: number, z: number) => P.sy(x, y, z);
  const top = VATC.fill, sx = VAT.spoutX, sy = VAT.pipeY, mouth = VAT.pipeZ - 0.62;

  // Bubbles coming up through it, each in its own time.
  p3?.at(cx, VAT.y1 - 0.12, 0.02);
  for (let i = 0; i < 5; i++) {
    const per = 2300 + i * 610, t = ((now + i * 977) % per) / per, bx = VAT.x0 + 0.3 + ((i * 0.37 + 0.11) % 1) * (VAT.x1 - VAT.x0 - 0.6), by = VAT.y0 + 0.3 + ((i * 0.61 + 0.2) % 1) * (VAT.y1 - VAT.y0 - 0.6);
    const x = X(bx, by), y = Y(bx, by, top + 0.01);
    if (t < 0.7) { const r = (1.5 + t * 5) * u; g.fillStyle(VATC.filthLight, 0.9).fillEllipse(x, y, r * 2, r * 1.3); g.fillStyle(0xe8d8a8, 0.7).fillEllipse(x - r * 0.3, y - r * 0.25, r * 0.6, r * 0.35); }
    else { const r = (5 + (t - 0.7) * 22) * u; g.lineStyle(1.2 * u, VATC.filthLight, 1 - (t - 0.7) / 0.3).strokeEllipse(x, y, r * 2, r * 1.2); }
  }

  // The pipe: a cough of it every so often (the sim says when), a drip the rest of the time.
  const k = vv.since < GUSH_SECS ? Math.sin(Math.PI * Math.min(1, vv.since / GUSH_SECS)) ** 0.5 : 0;
  p3?.at(sx, sy + 0.2, 0.05);
  const x0 = X(sx, sy), yTop = Y(sx, sy, mouth), yBot = Y(sx, sy, top);
  if (k > 0.02) {
    const wd = (5 + 7 * k) * u;
    for (let i = 0; i < 6; i++) {
      const a = yTop + ((yBot - yTop) * i) / 6, b = yTop + ((yBot - yTop) * (i + 1)) / 6, wob = Math.sin(now / 55 + i * 1.3) * 1.2 * u, wide = wd * (1 + i * 0.07);
      g.fillStyle(VATC.filthDark, 1).fillRect(x0 - wide / 2 - u + wob, a, wide + 2 * u, b - a + 1);
      g.fillStyle(VATC.filth, 1).fillRect(x0 - wide / 2 + wob, a, wide, b - a + 1);
      g.fillStyle(VATC.filthLight, 0.9).fillRect(x0 - wide / 4 + wob, a, wide * 0.22, b - a + 1);
    }
    // Lumps in it, and where it lands.
    for (let i = 0; i < 3; i++) { const t = ((now / 380 + i / 3) % 1), y = yTop + (yBot - yTop) * t; g.fillStyle(INK, 1).fillEllipse(x0 + Math.sin(i * 2.1) * 2 * u, y, 6.5 * u, 5 * u); g.fillStyle(0x3a2408, 1).fillEllipse(x0 + Math.sin(i * 2.1) * 2 * u, y, 5 * u, 3.6 * u); }
    for (let i = 0; i < 3; i++) { const t = ((now / 420 + i / 3) % 1), r = (6 + t * 20) * u * k; g.lineStyle(1.6 * u, VATC.filthLight, (1 - t) * 0.9).strokeEllipse(x0, yBot, r * 2, r * 1.1); }
    for (let i = 0; i < 7; i++) { const t = ((now / 300 + i * 0.37) % 1), an = i * 0.9 + 0.3, d = t * 13 * u * k; g.fillStyle(i % 2 ? VATC.filth : VATC.filthLight, 1 - t * 0.6).fillCircle(x0 + Math.cos(an) * d * 1.5, yBot - Math.sin(Math.PI * t) * (9 + (i % 3) * 4) * u * k, (1.6 + (i % 2)) * u); }
  } else {
    const t = (now % 2600) / 2600;
    if (t < 0.25) { const y = yTop + (yBot - yTop) * (t / 0.25) ** 2; g.fillStyle(VATC.filth, 1).fillEllipse(x0, y, 2.6 * u, 4.2 * u); }
    else if (t < 0.4) { const r = (2 + (t - 0.25) * 60) * u; g.lineStyle(1.1 * u, VATC.filthLight, 1 - (t - 0.25) / 0.15).strokeEllipse(x0, yBot, r * 2, r * 1.1); }
    g.fillStyle(VATC.filth, 1).fillEllipse(x0, yTop + 1.5 * u, 3.4 * u, (2 + 2 * Math.min(1, t * 1.2 + 0.2)) * u);
  }

  // The air over it: what you can smell from the street, going up; and the flies that like it.
  p3?.at(cx, VAT.y1 - 0.05, 0.03);
  for (let i = 0; i < 3; i++) {
    const hx = VAT.x0 + 0.45 + i * ((VAT.x1 - VAT.x0 - 0.9) / 2), hy = cy + 0.2, ph = now / 700 + i * 2.1, rise = ((now / 2600 + i * 0.33) % 1) * 0.5;
    let px = X(hx, hy), py = Y(hx, hy, top + 0.15 + rise);
    for (let j = 1; j <= 7; j++) {
      const z = top + 0.15 + rise + j * 0.2, nx = X(hx, hy) + Math.sin(ph + j * 0.9) * (3 + j * 0.9) * u, ny = Y(hx, hy, z);
      g.lineStyle((3.4 - j * 0.25) * u, VATC.bile, Math.max(0, 0.5 - j * 0.06 - rise * 0.3)).lineBetween(px, py, nx, ny);
      px = nx; py = ny;
    }
  }
  for (let i = 0; i < 8; i++) {
    const t = now / 1000, a = t * (2.1 + (i % 3) * 0.7) + i * 1.9, b = t * (3.3 + (i % 4) * 0.5) + i;
    const fx = cx + Math.cos(a) * (0.35 + (i % 3) * 0.28) + Math.sin(b * 2.3) * 0.08, fy = cy + 0.25, fz = top + 0.35 + (i % 4) * 0.22 + Math.sin(b) * 0.16 + Math.sin(t * 17 + i) * 0.03;
    const x = X(fx, fy), y = Y(fx, fy, fz);
    g.fillStyle(0x0a0a0a, 1).fillRect(x - 1.1 * u, y - 0.9 * u, 2.2 * u, 1.8 * u);
    if (Math.floor(now / 45 + i) % 2) g.fillStyle(0xd8dde2, 0.8).fillRect(x - 2.4 * u, y - 1.9 * u, 1.6 * u, 1.2 * u).fillRect(x + 0.8 * u, y - 1.9 * u, 1.6 * u, 1.2 * u);
  }
  // He's stood at it with nothing in the glass: the surface catches the light.
  if (pc && !pc.hiddenIn && Math.hypot(pc.x - cx, pc.y - cy) < 5 && !vv.fills) {
    const kk = 0.5 + 0.5 * Math.sin(now / 280);
    p3?.at(cx, VAT.y1 + 0.05, 0.06);
    g.lineStyle(2 * u, 0xffd75a, 0.25 + 0.35 * kk).strokeRect(X(VAT.x0, VAT.y1) - kk * u, Y(VAT.x0, VAT.y1, VAT.h) - kk * u, (VAT.x1 - VAT.x0) * P.S + 2 * kk * u, Y(VAT.x0, VAT.y1, 0.08) - Y(VAT.x0, VAT.y1, VAT.h) + 2 * kk * u);
  }
}

/** The tank with no 3D world to stand in: boxes in its colours, the pipe as a thick line. */
function flat(sc: Host, g: G): void {
  const P = sc.P, S = P.S, { x0, x1, y0, y1, h, wallX, spoutX, pipeY, pipeZ } = VAT;
  const sx = (x: number, y: number) => P.sx(x, y), sy = (x: number, y: number, z = 0) => P.sy(x, y, z);
  g.fillStyle(0x000000, 0.3).fillEllipse(sx((x0 + x1) / 2, y1), sy(x0, y1), (x1 - x0 + 0.6) * S, 0.7 * S);
  g.fillStyle(VATC.filthDark, 0.4).fillEllipse(sx((x0 + x1) / 2, y1 + 0.4), sy(x0, y1 + 0.4), (x1 - x0 + 1) * S, 0.8 * S);
  g.fillStyle(VATC.rim, 1).fillRect(sx(x0, y0), sy(x0, y0, h), (x1 - x0) * S, sy(x0, y1, h) - sy(x0, y0, h));
  g.fillStyle(VATC.filth, 1).fillRect(sx(x0 + 0.09, y0), sy(x0, y0 + 0.09, h - 0.1), (x1 - x0 - 0.18) * S, sy(x0, y1 - 0.09, h - 0.1) - sy(x0, y0 + 0.09, h - 0.1));
  g.fillStyle(VATC.filthLight, 0.5).fillEllipse(sx((x0 + x1) / 2 - 0.3, y0), sy(x0, (y0 + y1) / 2, h - 0.1), 0.7 * S, 0.25 * S);
  g.fillStyle(VATC.steel, 1).fillRect(sx(x0, y1), sy(x0, y1, h), (x1 - x0) * S, sy(x0, y1, 0) - sy(x0, y1, h));
  for (let i = 0; i < 7; i++) { const x = x0 + 0.15 + i * 0.27, len = 0.3 + ((i * 37) % 10) * 0.06; g.fillStyle(VATC.filth, 1).fillRect(sx(x, y1), sy(x, y1, h), 0.07 * S, len * P.KZ * S); }
  g.fillStyle(VATC.rust, 0.7).fillRect(sx(x0, y1), sy(x0, y1, 0.1), (x1 - x0) * S, 0.1 * P.KZ * S);
  for (const [wd, c] of [[0.42, INK], [0.32, VATC.pipe]] as const) g.lineStyle(wd * S, c, 1).beginPath().moveTo(sx(wallX, pipeY), sy(wallX, pipeY, pipeZ)).lineTo(sx(spoutX, pipeY), sy(spoutX, pipeY, pipeZ)).lineTo(sx(spoutX, pipeY), sy(spoutX, pipeY, pipeZ - 0.6)).strokePath();
}

// ---------------------------------------------------------------- the beer line's cut-aways

/** A pint glass with so much in it (0..1), its foot at (x, y) on screen, `u` an art pixel. */
function pint(g: G, x: number, y: number, u: number, fill: number, tilt = 0): void {
  const w0 = 7 * u, w1 = 9.5 * u, hh = 15 * u, lean = tilt * 5 * u;
  const quad = (c: number, al: number, a: number, b: number, inset: number) => {
    const wa = w0 + (w1 - w0) * a - inset * 2, wb = w0 + (w1 - w0) * b - inset * 2, xa = x + lean * a, xb = x + lean * b;
    g.fillStyle(c, al).fillTriangle(xa - wa / 2, y - hh * a, xa + wa / 2, y - hh * a, xb + wb / 2, y - hh * b).fillTriangle(xa - wa / 2, y - hh * a, xb + wb / 2, y - hh * b, xb - wb / 2, y - hh * b);
  };
  quad(INK, 1, -0.04, 1.03, -1.2 * u);
  quad(0xd8e4e8, 0.55, 0, 1, 0);
  if (fill > 0.02) { quad(VATC.filth, 1, 0.04, Math.min(0.92, fill), 1 * u); quad(VATC.filthLight, 0.9, Math.max(0.04, Math.min(0.92, fill) - 0.1), Math.min(0.92, fill), 1 * u); quad(0x3a2408, 1, 0.2, Math.min(0.3, fill), 2.4 * u); }
  g.fillStyle(0xffffff, 0.6).fillRect(x - w0 / 2 + 1.2 * u + lean * 0.3, y - hh * 0.85, 1.2 * u, hh * 0.6);
}

function drawCut(sc: Host, v: View, now: number, u: number): void {
  const c = v.cut!, t = (now - c.t0) / 1000, P = sc.P, g = v.g, p3 = v.p3, a = sc.audio, sp = cutSpots();
  const once = (k: string, at: number, f: () => void) => { if (t >= at && !c.told.has(k)) { c.told.add(k); f(); } };
  // (The scene was refused, or skipped: nothing to dress.)
  const total = c.part === "hose" ? HOSE_CUT.gents + HOSE_CUT.drain + HOSE_CUT.kegs : BAR_CUT.pull + BAR_CUT.drink + BAR_CUT.after;
  if ((t > 0.15 && !sc.sceneOn) || t > total + 0.3) { v.cut = null; return; }
  const X = (x: number, y: number) => P.sx(x, y), Y = (x: number, y: number, z = 0) => P.sy(x, y, z);
  if (c.part === "hose") {
    const H = HOSE_CUT;
    if (t < H.gents) {
      // The pub gents: a man on the pan with the paper, giving it everything. Then the chain.
      const q = sp.gents, x = X(q.x, q.y), strain = t < 1.45 ? Math.sin(now / 38) * 0.7 * u : 0, done = t >= 1.45;
      p3?.at(q.x, q.y, 0.05);
      const y0 = Y(q.x, q.y, 0), yz = (z: number) => Y(q.x, q.y, z);
      // cistern, pipe, pan
      g.fillStyle(INK, 1).fillRect(x - 8 * u, yz(1.5), 16 * u, yz(1.1) - yz(1.5)); g.fillStyle(0xe8ecee, 1).fillRect(x - 7 * u, yz(1.5) + u, 14 * u, yz(1.1) - yz(1.5) - 2 * u);
      g.fillStyle(0xb8bec6, 1).fillRect(x - 1.5 * u, yz(1.1), 3 * u, yz(0.45) - yz(1.1));
      g.fillStyle(INK, 1).fillRect(x - 8 * u, yz(0.48), 16 * u, y0 - yz(0.48) + u); g.fillStyle(0xf4f6f7, 1).fillRect(x - 7 * u, yz(0.48) + u, 14 * u, y0 - yz(0.48) - u); g.fillStyle(0xc9d0d4, 1).fillRect(x - 7 * u, yz(0.14), 14 * u, 2 * u);
      // the man: head, shirt, bare knees, trousers round his ankles, the paper
      const sy = strain, hy = yz(1.22) + sy;
      g.fillStyle(INK, 1).fillRect(x - 8.5 * u, yz(1.02) + sy, 17 * u, yz(0.5) - yz(1.02)); g.fillStyle(0xf2f2ee, 1).fillRect(x - 7.5 * u, yz(1.02) + u + sy, 15 * u, yz(0.5) - yz(1.02) - u); g.fillStyle(0xc8102e, 1).fillRect(x - 1 * u, yz(1.02) + u + sy, 2 * u, yz(0.5) - yz(1.02) - u);
      g.fillStyle(INK, 1).fillCircle(x, hy, 6.4 * u); g.fillStyle(done ? 0xe8b89a : 0xe86a5a, 1).fillCircle(x, hy, 5.4 * u);
      g.fillStyle(INK, 1).fillRect(x - 3.4 * u, hy - 1.4 * u, 2 * u, (done ? 1.6 : 0.8) * u).fillRect(x + 1.4 * u, hy - 1.4 * u, 2 * u, (done ? 1.6 : 0.8) * u).fillRect(x - 2 * u, hy + 2.2 * u, 4 * u, (done ? 0.8 : 1.6) * u);
      g.fillStyle(INK, 1).fillRect(x - 8.5 * u, yz(0.52), 7.5 * u, yz(0.1) - yz(0.52)).fillRect(x + 1 * u, yz(0.52), 7.5 * u, yz(0.1) - yz(0.52));
      g.fillStyle(0xe8b89a, 1).fillRect(x - 7.5 * u, yz(0.52), 5.5 * u, yz(0.14) - yz(0.52)).fillRect(x + 2 * u, yz(0.52), 5.5 * u, yz(0.14) - yz(0.52));
      g.fillStyle(INK, 1).fillRect(x - 9.5 * u, yz(0.16), 19 * u, y0 - yz(0.16) + u); g.fillStyle(0x2b3b55, 1).fillRect(x - 8.5 * u, yz(0.16) + u, 17 * u, y0 - yz(0.16) - u);
      if (!done) {
        g.fillStyle(INK, 1).fillRect(x - 10.5 * u, yz(0.98) + sy, 21 * u, yz(0.56) - yz(0.98)); g.fillStyle(0xe8e2d0, 1).fillRect(x - 9.5 * u, yz(0.98) + u + sy, 19 * u, yz(0.56) - yz(0.98) - 2 * u);
        g.fillStyle(INK, 1).fillRect(x - 0.5 * u, yz(0.98) + sy, u, yz(0.56) - yz(0.98));
        for (let i = 0; i < 4; i++) g.fillStyle(0x5a5a52, 1).fillRect(x - 8 * u, yz(0.92 - i * 0.08) + sy, 6.5 * u, u).fillRect(x + 1.5 * u, yz(0.92 - i * 0.08) + sy, 6.5 * u, u);
        for (let i = 0; i < 3; i++) { const an = now / 130 + i * 2.1; g.fillStyle(0x9ad8f0, 0.9).fillCircle(x + Math.cos(an) * 9 * u, hy - 2 * u - Math.abs(Math.sin(an)) * 5 * u, 1.1 * u); }
      } else {
        // It goes: round, and down.
        const k = Math.min(1, (t - 1.45) / 0.9);
        for (let i = 0; i < 5; i++) { const an = now / 70 + i * 1.26, r = (7 - k * 5) * u; g.fillStyle(i % 2 ? 0x9ad8f0 : VATC.filth, 1).fillCircle(x + Math.cos(an) * r * 1.6, yz(0.02) + 5 * u + Math.sin(an) * r * 0.5 + k * 3 * u, (2.2 - k) * u); }
        g.fillStyle(INK, 1).fillRect(x + 8 * u, yz(1.3) + k * 6 * u, 1.4 * u, 7 * u); g.fillStyle(0xd8b040, 1).fillCircle(x + 8.7 * u, yz(1.3) + 8 * u + k * 6 * u, 1.8 * u);
      }
      once("strain", 0.5, () => a.play("fart", 0.7, { minGap: 2 }));
      once("flush", 1.45, () => a.play("drain", 0.9, { minGap: 2 }));
    } else if (t < H.gents + H.drain) {
      // Out of the drain in the yard and up the drayman's hose: one fat slug of it, and what it pushes ahead.
      const k = (t - H.gents) / H.drain, d = sp.drain, kg = sp.kegs;
      const dx = X(d.x, d.y), dy = Y(d.x, d.y), kx = X(kg.x, kg.y), ky = Y(kg.x, kg.y), mx = (dx + kx) / 2, my = Math.max(dy, ky) + P.S * 0.28;
      const at = (q: number) => { const r = 1 - q; return [r * r * dx + 2 * r * q * mx + q * q * kx, r * r * dy + 2 * r * q * my + q * q * ky] as const; };
      (g as any).flat?.(0.07);
      for (let i = 0; i < 4; i++) { const q = Math.max(0, Math.min(1, k * 1.15 - i * 0.06)), [x, y] = at(q), r = (9 - i * 1.6) * u, wob = 1 + 0.14 * Math.sin(now / 50 + i); g.fillStyle(INK, 1).fillEllipse(x, y, r * 2.3 * wob, (r * 1.5) / wob); g.fillStyle(i ? VATC.filth : VATC.filthLight, 1).fillEllipse(x, y, r * 1.9 * wob, (r * 1.15) / wob); }
      // The drain itself, coughing.
      for (let i = 0; i < 6; i++) { const q = ((now / 260 + i * 0.3) % 1), an = i * 1.05; g.fillStyle(i % 2 ? VATC.filth : VATC.filthDark, 1 - q).fillCircle(dx + Math.cos(an) * q * 14 * u, dy - Math.sin(Math.PI * q) * 8 * u + Math.sin(an) * q * 5 * u, (2.4 - q) * u); }
      once("gush", H.gents + 0.05, () => a.play("sewer_gush", 1, { minGap: 3 }));
    } else {
      // Into the kegs. They take it, and say so.
      const k = (t - H.gents - H.drain) / H.kegs, kg = sp.kegs;
      p3?.at(kg.x, kg.y + 0.4, 0.08);
      for (let i = 0; i < 3; i++) {
        const kx = kg.x - 0.5 + i * 0.5, ky = kg.y - 0.2 + (i % 2) * 0.25, x = X(kx, ky), y = Y(kx, ky, 0.92), ph = Math.max(0, Math.min(1, k * 2.2 - i * 0.35));
        if (ph <= 0) continue;
        const r = Math.sin(Math.PI * Math.min(1, ph * 1.4)) * 7 * u;
        g.fillStyle(INK, 1).fillEllipse(x, y - r * 0.5, r * 2.3, r * 1.6); g.fillStyle(VATC.filth, 1).fillEllipse(x, y - r * 0.5, r * 2, r * 1.3); g.fillStyle(VATC.filthLight, 1).fillEllipse(x - r * 0.3, y - r * 0.7, r * 0.7, r * 0.4);
        for (let j = 0; j < 5; j++) { const an = -0.4 - j * 0.6, d = ph * 20 * u; g.fillStyle(j % 2 ? VATC.filth : VATC.filthDark, Math.max(0, 1 - ph * 0.7)).fillCircle(x + Math.cos(an) * d, y + Math.sin(an) * d * 0.9 + ph * ph * 16 * u, 1.8 * u); }
        // It runs down the side.
        g.fillStyle(VATC.filth, 0.95).fillRect(x - 3 * u + i * 2 * u, y, 2 * u, Math.min(1, ph) * 16 * u);
      }
      once("kegs", H.gents + H.drain + 0.15, () => { a.play("keg_slip", 0.7, { rate: 0.7 }); sc.cameras.main.shake(260, 0.003); });
      once("kegs2", H.gents + H.drain + 0.9, () => a.play("splat", 0.6, { minGap: 1 }));
      once("heh", H.gents + H.drain + 1.3, () => { sc.pcLine = { text: "Heh heh heh.", until: performance.now() + 1800 }; });
    }
    return;
  }
  // The bar on the concourse: one pulled, one handed over, one drunk.
  const B = BAR_CUT, who = c.who ? sc.w.state.actors[c.who] : undefined;
  if (t < B.pull) {
    const q = sp.bar, x = X(q.x, q.y), y = Y(q.x, q.y, 1.12), k = Math.min(1, t / (B.pull - 0.5));
    p3?.at(q.x, q.y + 0.25, 0.1);
    // The tap, and what comes out of it.
    g.fillStyle(INK, 1).fillRect(x - 2.5 * u, y - 34 * u, 5 * u, 12 * u); g.fillStyle(0xd8b040, 1).fillRect(x - 1.5 * u, y - 33 * u, 3 * u, 10 * u); g.fillStyle(INK, 1).fillRect(x - 4 * u, y - 23 * u, 8 * u, 3 * u);
    if (k < 1) { g.fillStyle(VATC.filthDark, 1).fillRect(x - 1.8 * u, y - 20 * u, 3.6 * u, 19 * u - 14 * u * k); g.fillStyle(VATC.filth, 1).fillRect(x - 1.1 * u + Math.sin(now / 40) * 0.4 * u, y - 20 * u, 2.2 * u, 19 * u - 14 * u * k); }
    pint(g, x, y, u * 1.25, k);
    if (k >= 1) for (let i = 0; i < 2; i++) { const hx = x + (i ? 4 : -4) * u, ph = now / 600 + i * 2; let px = hx, py = y - 20 * u; for (let j = 1; j <= 4; j++) { const nx = hx + Math.sin(ph + j) * 3 * u, ny = y - (20 + j * 6) * u; g.lineStyle(2 * u, VATC.bile, 0.55 - j * 0.1).lineBetween(px, py, nx, ny); px = nx; py = ny; } }
    once("pull", 0.1, () => a.play("sewer_gush", 0.55, { rate: 1.5, minGap: 3 }));
  } else if (who) {
    const drink = t < B.pull + B.drink, k = Math.min(1, (t - B.pull) / (B.drink - 0.3));
    if (drink) {
      // Down in one.
      const hx = who.x + 0.28, x = X(hx, who.y), y = Y(hx, who.y, 1.42 + 0.14 * Math.min(1, k * 3));
      p3?.at(who.x, who.y, 0.12);
      pint(g, x, y, u * 1.1, 1 - k, -Math.min(1, k * 2.5));
      once("gulp1", B.pull + 0.15, () => a.play("gulp", 0.9, { minGap: 0.3 }));
      once("gulp2", B.pull + 0.85, () => a.play("gulp", 0.8, { rate: 0.9, minGap: 0.3 }));
    } else {
      // The empty at his feet. The sim does the rest to him (and the scene's own handler shows it).
      const gx = who.x + 0.45, x = X(gx, who.y + 0.1), y = Y(gx, who.y + 0.1, 0);
      p3?.at(gx, who.y + 0.1, 0.02);
      pint(g, x, y, u * 0.9, 0, 0.4);
      once("after", B.pull + B.drink + 1.5, () => { v.splats.push({ x: who.x - 0.2, y: who.y + 0.15, r: 0.05, max: 0.4, what: FILTH, seed: 3.1, t0: performance.now() }); a.play("fart", 0.8, { minGap: 2 }); });
      once("after2", B.pull + B.drink + 2.0, () => a.play("splat", 0.7, { minGap: 1 }));
    }
  }
}

/** The vat's noises, the cut-aways' cues, and men being ill on the pitch: what is heard and what it leaves. */
export function vatEvent(sc: Host, e: any): void {
  const a = sc.audio, pc = sc.pc, later = (ms: number, f: () => void) => setTimeout(f, ms);
  switch (e.type) {
    case "vat_gush": {
      // (The pipe coughs every seventeen seconds; it is only heard from close by, and never twice in ten.)
      const d = pc ? Math.hypot(pc.x - e.x, pc.y - e.y) : 99;
      if (hasVat() && d < 14 && !pc.hiddenIn) a.play("sewer_gush", Math.max(0.15, 0.75 * (1 - d / 16)), { minGap: 10 });
      break;
    }
    case "vat_fill":
      a.play("gulp", 0.6, { rate: 0.7 });
      later(350, () => a.play("splat", 0.35, { minGap: 1 }));
      if (e.first) sc.pcLine = { text: "Lovely drop, that.", until: performance.now() + 2400 };
      break;
    case "beer_cut": view(sc).cut = { part: e.part, t0: performance.now(), who: e.who, told: new Set() }; break;
    case "fb_heave": {
      const v = view(sc), who = sc.w.state.actors[e.id];
      if (!who) break;
      v.ill.set(e.id, { from: e.t, facing: who.facing });
      // Heard from a seat, or from near enough; and each man in his own time, so four of them are not one noise.
      const d = pc ? Math.hypot(pc.x - e.x, pc.y - e.y) : 99, vol = pc?.seated ? 0.85 : Math.max(0, 1 - d / 45), lag = (hash(e.id) % 5) * 380, t0 = performance.now();
      const fx = e.x + Math.cos(who.facing) * 0.55, fy = e.y + Math.sin(who.facing) * 0.55, seed = (hash(e.id) % 97) + 0.5;
      const splat = (ms: number, x: number, y: number, max: number, what: Liquid) => later(ms, () => { v.splats.push({ x, y, r: 0.05, max, what, seed: seed + ms * 0.001, t0: performance.now() }); });
      splat(1000, fx, fy, 0.46, BILE);
      later(900 + lag, () => { if (vol > 0.05) a.play("spew", vol, { minGap: 1.6 }); });
      later(3000 + lag, () => { if (vol > 0.05) a.play("fart", vol * 0.9, { minGap: 2.5 }); });
      later(3700, () => { v.soiled.add(e.id); });
      splat(3800, e.x - Math.cos(who.facing) * 0.3, e.y - Math.sin(who.facing) * 0.3 + 0.1, 0.4, FILTH);
      later(3900 + lag, () => { if (vol > 0.05) a.play("splat", vol * 0.8, { minGap: 1.8 }); });
      if ((e.seconds ?? 0) > 9) { splat(6200, fx + 0.2, fy + 0.15, 0.3, BILE); later(6000 + lag, () => { if (vol > 0.05) a.play("spew", vol * 0.8, { minGap: 1.6 }); }); }
      void t0;
      break;
    }
  }
}
