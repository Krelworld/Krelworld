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
import { BAR_CUT, cutSpots, GUSH_SECS, HOSE_CUT, kegsSpot, vatView } from "../stadium/vat";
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
  cut: { part: "hose" | "bar"; t0: number; who?: string; told: Set<string>; lid?: boolean } | null;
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
  if (!v.cut && (globalThis as any).__vatCut) v.cut = { part: "hose", t0: now, told: new Set() };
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
  // (QA: `window.__vatGush = seconds` holds the cough at one moment for a still.)
  const since = ((globalThis as any).__vatGush as number | undefined) ?? vv.since;
  const k = since < GUSH_SECS ? Math.sin(Math.PI * Math.min(1, since / GUSH_SECS)) ** 0.5 : 0;
  p3?.at(sx, sy + 0.2, 0.05);
  const x0 = X(sx, sy), yTop = Y(sx, sy, mouth), yBot = Y(sx, sy, top);
  if (k > 0.02) {
    const wd = (8 + 10 * k) * u;
    for (let i = 0; i < 6; i++) {
      const a = yTop + ((yBot - yTop) * i) / 6, b = yTop + ((yBot - yTop) * (i + 1)) / 6, wob = Math.sin(now / 55 + i * 1.3) * 1.2 * u, wide = wd * (1 + i * 0.07);
      g.fillStyle(VATC.filthDark, 1).fillRect(x0 - wide / 2 - u + wob, a, wide + 2 * u, b - a + 1);
      g.fillStyle(VATC.filth, 1).fillRect(x0 - wide / 2 + wob, a, wide, b - a + 1);
      g.fillStyle(0xc8a85a, 1).fillRect(x0 - wide / 4 + wob, a, wide * 0.22, b - a + 1);
    }
    // Lumps in it, and where it lands.
    for (let i = 0; i < 3; i++) { const t = ((now / 380 + i / 3) % 1), y = yTop + (yBot - yTop) * t; g.fillStyle(INK, 1).fillEllipse(x0 + Math.sin(i * 2.1) * 2 * u, y, 6.5 * u, 5 * u); g.fillStyle(0x3a2408, 1).fillEllipse(x0 + Math.sin(i * 2.1) * 2 * u, y, 5 * u, 3.6 * u); }
    for (let i = 0; i < 3; i++) { const t = ((now / 420 + i / 3) % 1), r = (6 + t * 20) * u * k; g.lineStyle(2.2 * u, 0xd8c078, (1 - t) * 0.95).strokeEllipse(x0, yBot, r * 2.4, r * 1.3); }
    for (let i = 0; i < 7; i++) { const t = ((now / 300 + i * 0.37) % 1), an = i * 0.9 + 0.3, d = t * 13 * u * k; g.fillStyle(i % 2 ? VATC.filth : 0xd8c078, 1 - t * 0.5).fillCircle(x0 + Math.cos(an) * d * 2.2, yBot - Math.sin(Math.PI * t) * (14 + (i % 3) * 6) * u * k, (2.2 + (i % 2)) * u); }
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
  // (QA: `window.__vatCut = { part, t, who }` holds a cut-away at one moment for a still. sc.qaBalls does the same for a ball in flight.)
  const hold = (globalThis as any).__vatCut as { part: "hose" | "bar"; t: number; who?: string } | undefined;
  const c = v.cut!, t = hold ? hold.t : (now - c.t0) / 1000, P = sc.P, g = v.g, p3 = v.p3, a = sc.audio, sp = cutSpots();
  if (hold) { c.part = hold.part; c.who = hold.who ?? c.who; }
  const once = (k: string, at: number, f: () => void) => { if (t >= at && !c.told.has(k) && !hold) { c.told.add(k); f(); } };
  // The pub's lid comes off for the shot of the gents, and goes back on after.
  const room = sc as unknown as { roomShown: string | null; roomId: string | null; roomSnap: boolean };
  const lid = (off: boolean) => { const want = off ? "pub" : room.roomId; if (off !== c.lid) { c.lid = off; room.roomShown = want; room.roomSnap = true; } };
  // (The scene was refused, or skipped, or is over: nothing to dress.)
  const total = c.part === "hose" ? HOSE_CUT.gents + HOSE_CUT.drain + HOSE_CUT.kegs : BAR_CUT.pull + BAR_CUT.drink + BAR_CUT.after;
  if (!hold && ((t > 0.15 && !sc.sceneOn) || t > total + 0.3)) { lid(false); v.cut = null; return; }
  const X = (x: number, y: number) => P.sx(x, y), Y = (x: number, y: number, z = 0) => P.sy(x, y, z);
  if (c.part === "hose") {
    const H = HOSE_CUT;
    lid(t < H.gents);
    if (t < H.gents) {
      // The pub gents: a man on the pan with the paper, giving it everything. Then the chain.
      const q = sp.gents, x = X(q.x, q.y), strain = t < 1.45 ? Math.sin(now / 38) * 0.7 * u : 0, done = t >= 1.45;
      p3?.at(q.x, q.y, 0.05);
      const y0 = Y(q.x, q.y, 0), yz = (z: number) => Y(q.x, q.y, z);
      // The pan, and the man on it: bald, red in the face, England shirt, bare knees, trousers round his ankles, the paper.
      const U = u * 1.5, r = (c: number, dx: number, zt: number, zb: number, w: number, dy = 0) => g.fillStyle(c, 1).fillRect(x + dx * U, yz(zt) + dy, w * U, yz(zb) - yz(zt));
      const sy = strain, skin = done ? 0xe8b89a : 0xe8705a;
      r(INK, -9, 0.5, 0, 18); r(0xf4f6f7, -8, 0.47, 0.03, 16); r(0xc9d0d4, -8, 0.14, 0.08, 16);                       // pan
      r(INK, -10.5, 0.24, 0, 21); r(0x2b3b55, -9.5, 0.21, 0.03, 19); r(0x1b2a45, -9.5, 0.12, 0.08, 19);                 // trousers, down
      r(INK, -9.5, 0.62, 0.2, 8.5); r(INK, 1, 0.62, 0.2, 8.5); r(0xe8b89a, -8.5, 0.6, 0.22, 6.5); r(0xe8b89a, 2, 0.6, 0.22, 6.5); // legs
      r(INK, -10.5, 1.16, 0.56, 21, sy); r(0xf2f2ee, -9.5, 1.13, 0.58, 19, sy); r(0xc8102e, -1.2, 1.13, 0.58, 2.4, sy); r(0x1b2a6b, -9.5, 1.13, 1.06, 19, sy); // shirt
      const hy = yz(1.4) + sy;
      g.fillStyle(INK, 1).fillCircle(x, hy, 8.2 * U); g.fillStyle(skin, 1).fillCircle(x, hy, 7.2 * U);
      g.fillStyle(INK, 1).fillCircle(x - 7.6 * U, hy + U, 2.4 * U).fillCircle(x + 7.6 * U, hy + U, 2.4 * U); g.fillStyle(skin, 1).fillCircle(x - 7.6 * U, hy + U, 1.6 * U).fillCircle(x + 7.6 * U, hy + U, 1.6 * U);
      g.fillStyle(0xffffff, 0.35).fillEllipse(x - 2.5 * U, hy - 4.5 * U, 5 * U, 2.4 * U);
      g.fillStyle(INK, 1).fillRect(x - 4.6 * U, hy - 1.2 * U, 3 * U, (done ? 2.2 : 1) * U).fillRect(x + 1.6 * U, hy - 1.2 * U, 3 * U, (done ? 2.2 : 1) * U);
      if (done) g.fillStyle(INK, 1).fillRect(x - 2.5 * U, hy + 3.4 * U, 5 * U, 1 * U).fillRect(x + 2.5 * U, hy + 2.6 * U, 1 * U, 1 * U).fillRect(x - 3.5 * U, hy + 2.6 * U, 1 * U, 1 * U);
      else { g.fillStyle(INK, 1).fillRect(x - 3 * U, hy + 2.6 * U, 6 * U, 2.6 * U); g.fillStyle(0xf4f4f0, 1).fillRect(x - 2.4 * U, hy + 3.1 * U, 4.8 * U, 1.4 * U); g.fillStyle(INK, 1).fillRect(x - 5.2 * U, hy - 3 * U, 3.6 * U, 0.9 * U).fillRect(x + 1.6 * U, hy - 3 * U, 3.6 * U, 0.9 * U); }
      if (!done) {
        r(INK, -12.5, 1.08, 0.5, 25, sy); r(0xe8e2d0, -11.5, 1.05, 0.53, 23, sy); r(INK, -0.5, 1.08, 0.5, 1, sy);
        for (let i = 0; i < 5; i++) { r(0x5a5a52, -10, 0.86 - i * 0.065, 0.84 - i * 0.065, 8, sy); r(0x5a5a52, 2, 0.98 - i * 0.065, 0.96 - i * 0.065, 8, sy); }
        r(INK, -10, 1.01, 0.91, 8, sy);
        r(skin, -13.5, 0.9, 0.74, 3, sy); r(skin, 10.5, 0.9, 0.74, 3, sy);
        for (let i = 0; i < 4; i++) { const an = now / 130 + i * 1.6; g.fillStyle(0x9ad8f0, 0.95).fillCircle(x + Math.cos(an) * 12 * U, hy - 3 * U - Math.abs(Math.sin(an)) * 7 * U, 1.3 * U); }
      } else {
        // It goes: the chain, the water, and what was in it, round and down.
        const k = Math.min(1, (t - 1.45) / 0.9);
        r(INK, -13.5, 0.95, 0.6, 3.5); r(INK, 10, 0.95, 0.6, 3.5); r(skin, -12.8, 0.93, 0.62, 2.2); r(skin, 10.6, 0.93, 0.62, 2.2);
        for (let i = 0; i < 7; i++) { const an = now / 70 + i * 0.9, rr = (11 - k * 7) * U; g.fillStyle(i % 2 ? 0x9ad8f0 : VATC.filth, 1).fillCircle(x + Math.cos(an) * rr * 1.5, yz(0.04) + 5 * U + Math.sin(an) * rr * 0.45 + k * 4 * U, (3 - k * 1.5) * U); }
        g.fillStyle(INK, 1).fillRect(x + 13 * U, yz(1.95) + k * 8 * U, 1.6 * U, 12 * U); g.fillStyle(0xd8b040, 1).fillCircle(x + 13.8 * U, yz(1.95) + 13 * U + k * 8 * U, 2.6 * U);
      }
      once("strain", 0.5, () => a.play("fart", 0.7, { minGap: 2 }));
      once("flush", 1.45, () => a.play("drain", 0.9, { minGap: 2 }));
    } else {
      // Out of the ground at the standpipe, up the drayman's hose and into the kegs for the ground: fat slugs of it,
      // one after another. Drawn in front of the lorry and whoever is stood by it: the hose is what this shot is of.
      const ks = kegsSpot(sc.w), tap = sp.tap, filling = t >= H.gents + H.drain, k = Math.min(1, (t - H.gents) / H.drain), kk = Math.max(0, (t - H.gents - H.drain) / H.kegs);
      p3?.at(ks.x, Math.max(ks.y, tap.y) + 2.6, 0.5);
      if (!ks.lorry) {
        // No lorry in the yard: the kegs stand on the ground where he left them.
        for (let i = 0; i < 3; i++) { const kx = ks.x - 0.55 + i * 0.55, x = X(kx, ks.y), yb = Y(kx, ks.y, 0), yt = Y(kx, ks.y, ks.z); g.fillStyle(INK, 1).fillRect(x - 8.5 * u, yt - u, 17 * u, yb - yt + 2 * u); g.fillStyle(0xaeb4ba, 1).fillRect(x - 7.5 * u, yt, 15 * u, yb - yt); g.fillStyle(0xd9dde2, 1).fillRect(x - 7.5 * u, yt, 3 * u, yb - yt); g.fillStyle(0x6f757c, 1).fillRect(x - 7.5 * u, yt + (yb - yt) * 0.3, 15 * u, 1.5 * u).fillRect(x - 7.5 * u, yt + (yb - yt) * 0.7, 15 * u, 1.5 * u); g.fillStyle(INK, 1).fillEllipse(x, yt, 17 * u, 7 * u); g.fillStyle(0xc9cdd2, 1).fillEllipse(x, yt, 15 * u, 5.5 * u); }
      }
      const x0 = X(tap.x, tap.y), y0 = Y(tap.x, tap.y, 0.1), x1 = X(ks.x, ks.y), y1 = Y(ks.x, ks.y, ks.z + 0.05), mx = (x0 + x1) / 2, my = Math.min(y0, y1) - P.S * 0.9;
      const at = (q: number) => { const r = 1 - q; return [r * r * x0 + 2 * r * q * mx + q * q * x1, r * r * y0 + 2 * r * q * my + q * q * y1] as const; };
      for (const [wd, colr] of [[8, INK], [5.4, 0x3f7a4a], [1.6, 0x8ac89a]] as const) { g.lineStyle(wd * u, colr, 1).beginPath().moveTo(x0, y0 - (wd === 1.6 ? 1.4 * u : 0)); for (let i = 1; i <= 18; i++) { const [x, y] = at(i / 18); g.lineTo(x, y - (wd === 1.6 ? 1.4 * u : 0)); } g.strokePath(); }
      // The slugs: the first one sets off as the shot begins; after that they keep coming.
      for (let i = 0; i < 4; i++) {
        const q = filling ? ((now / 900 + i / 4) % 1) : k * 1.25 - i * 0.24;
        if (q <= 0 || q >= 1) continue;
        const [x, y] = at(q), r = (9.5 - (filling ? 2 : i * 1.2)) * u, wob = 1 + 0.12 * Math.sin(now / 50 + i);
        g.fillStyle(INK, 1).fillEllipse(x, y, r * 2.4 * wob, (r * 1.7) / wob); g.fillStyle(0x8a5a1e, 1).fillEllipse(x, y, r * 2 * wob, (r * 1.35) / wob); g.fillStyle(0xc89a4a, 1).fillEllipse(x - r * 0.3, y - r * 0.3, r * 0.9, r * 0.45);
      }
      // Where it comes up: the ground coughs it out round the coupling.
      for (let i = 0; i < 7; i++) { const q = ((now / 300 + i * 0.29) % 1), an = i * 0.9; g.fillStyle(i % 2 ? VATC.filth : VATC.filthDark, 1 - q).fillCircle(x0 + Math.cos(an) * q * 16 * u, y0 - Math.sin(Math.PI * q) * 10 * u + Math.sin(an) * q * 4 * u, (2.8 - q) * u); }
      g.fillStyle(VATC.filthDark, 0.85).fillEllipse(x0, y0 + 2 * u, 26 * u, 9 * u); g.fillStyle(VATC.filth, 0.9).fillEllipse(x0 + u, y0 + 2 * u, 18 * u, 5.5 * u);
      once("gush", H.gents + 0.05, () => a.play("sewer_gush", 1, { minGap: 3 }));
      if (filling) {
        // Into the kegs. They take it, and it comes back out of the top of them: a slick across the lot, bubbling, and running down.
        const x = X(ks.x, ks.y), y = Y(ks.x, ks.y, ks.z), gr = Math.min(1, kk * 2.2), w = (ks.lorry ? 58 : 50) * u * (0.35 + 0.65 * gr), hh = (ks.lorry ? 30 : 16) * u * (0.35 + 0.65 * gr);
        const drips = [-0.42, -0.2, 0.05, 0.27, 0.44];
        drips.forEach((dx, i) => { const len = Math.max(0, Math.min(1, kk * 2.4 - 0.4 - i * 0.12)) * (10 + ((i * 7) % 9)) * u; if (len > 0) { g.fillStyle(INK, 1).fillRect(x + dx * w - 2.2 * u, y + hh * 0.3, 4.4 * u, len + u); g.fillStyle(VATC.filth, 1).fillRect(x + dx * w - 1.3 * u, y + hh * 0.3, 2.6 * u, len); g.fillStyle(VATC.filth, 1).fillCircle(x + dx * w, y + hh * 0.3 + len, 2.2 * u); } });
        g.fillStyle(INK, 1).fillEllipse(x, y, w + 3 * u, hh + 3 * u); g.fillStyle(VATC.filthDark, 1).fillEllipse(x, y, w, hh); g.fillStyle(VATC.filth, 1).fillEllipse(x - u, y - u, w * 0.86, hh * 0.8); g.fillStyle(VATC.filthLight, 0.9).fillEllipse(x - w * 0.18, y - hh * 0.2, w * 0.3, hh * 0.22);
        for (let i = 0; i < 5; i++) { const per = 700 + i * 130, q = ((now + i * 311) % per) / per, bx = x + (((i * 0.37 + 0.13) % 1) - 0.5) * w * 0.7, by = y + (((i * 0.61 + 0.3) % 1) - 0.5) * hh * 0.6; if (q < 0.7) { const rr = (1.5 + q * 5) * u; g.fillStyle(VATC.filthLight, 1).fillEllipse(bx, by, rr * 2, rr * 1.4); g.fillStyle(0xe8d8a8, 0.8).fillEllipse(bx - rr * 0.3, by - rr * 0.3, rr * 0.6, rr * 0.4); } else g.lineStyle(1.3 * u, VATC.filthLight, 1 - (q - 0.7) / 0.3).strokeEllipse(bx, by, (10 + (q - 0.7) * 30) * u, (6 + (q - 0.7) * 18) * u); }
        for (let j = 0; j < 8; j++) { const an = -0.3 - j * 0.38, q = ((now / 520 + j * 0.17) % 1), d = q * 26 * u; g.fillStyle(j % 2 ? VATC.filth : VATC.filthLight, 1 - q * 0.8).fillCircle(x1 + Math.cos(an) * d, y1 + Math.sin(an) * d * 0.9 + q * q * 20 * u, 2.2 * u); }
        once("kegs", H.gents + H.drain + 0.15, () => { a.play("keg_slip", 0.7, { rate: 0.7 }); sc.cameras.main.shake(260, 0.003); });
        once("kegs2", H.gents + H.drain + 0.9, () => a.play("splat", 0.6, { minGap: 1 }));
        once("heh", H.gents + H.drain + 1.3, () => { sc.pcLine = { text: "Heh heh heh.", until: performance.now() + 1800 }; });
      }
    }
    return;
  }
  // The bar on the concourse: one pulled, one handed over, one drunk.
  const B = BAR_CUT, who = c.who ? sc.w.state.actors[c.who] : undefined;
  if (t < B.pull) {
    // (On the counter: the bar's spot is where the barman stands, behind it.)
    const q = { x: sp.bar.x, y: sp.bar.y + 0.95 }, x = X(q.x, q.y), y = Y(q.x, q.y, 1.1), k = Math.min(1, t / (B.pull - 0.5));
    p3?.at(q.x, q.y + 0.3, 0.12);
    // The tap, and what comes out of it.
    g.fillStyle(INK, 1).fillRect(x - 3.5 * u, y - 58 * u, 7 * u, 16 * u); g.fillStyle(0xd8b040, 1).fillRect(x - 2.3 * u, y - 57 * u, 4.6 * u, 14 * u); g.fillStyle(INK, 1).fillRect(x - 6 * u, y - 43 * u, 12 * u, 4 * u);
    if (k < 1) { g.fillStyle(VATC.filthDark, 1).fillRect(x - 2.6 * u, y - 39 * u, 5.2 * u, 37 * u - 28 * u * k); g.fillStyle(VATC.filth, 1).fillRect(x - 1.7 * u + Math.sin(now / 40) * 0.5 * u, y - 39 * u, 3.4 * u, 37 * u - 28 * u * k); }
    pint(g, x, y, u * 2.2, k);
    if (k >= 1) for (let i = 0; i < 2; i++) { const hx = x + (i ? 6 : -6) * u, ph = now / 600 + i * 2; let px = hx, py = y - 36 * u; for (let j = 1; j <= 4; j++) { const nx = hx + Math.sin(ph + j) * 3 * u, ny = y - (36 + j * 7) * u; g.lineStyle(2 * u, VATC.bile, 0.55 - j * 0.1).lineBetween(px, py, nx, ny); px = nx; py = ny; } }
    once("pull", 0.1, () => a.play("sewer_gush", 0.55, { rate: 1.5, minGap: 3 }));
  } else if (who) {
    const drink = t < B.pull + B.drink, k = Math.min(1, (t - B.pull) / (B.drink - 0.3));
    if (drink) {
      // Down in one.
      const hx = who.x + 0.2, x = X(hx, who.y), y = Y(hx, who.y, 1.3 + 0.12 * Math.min(1, k * 3));
      p3?.at(who.x, who.y + 0.6, 0.3);
      pint(g, x, y, u * 1.5, 1 - k, -Math.min(1, k * 2.5));
      once("gulp1", B.pull + 0.15, () => a.play("gulp", 0.9, { minGap: 0.3 }));
      once("gulp2", B.pull + 0.85, () => a.play("gulp", 0.8, { rate: 0.9, minGap: 0.3 }));
    } else {
      // The empty at his feet. The sim does the rest to him (and the scene's own handler shows it).
      const gx = who.x + 0.45, x = X(gx, who.y + 0.1), y = Y(gx, who.y + 0.1, 0);
      p3?.at(gx, who.y + 0.1, 0.02);
      pint(g, x, y, u * 1.6, 0, 0.4);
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
