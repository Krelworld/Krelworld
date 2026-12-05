// The ball works and the four balls on screen (the sim's side is stadium/balls.ts and football/special.ts; the
// static machine is three/ballworks.ts). Here: everything that moves (the ball dropping into the tray, the balls
// in the glass column, the lever, the lift's buckets and gears, each ball travelling the run, the lamps, the
// rack, the launcher's arm, the flight), the four balls and the magnet on the pitch, the payoffs and their
// noises, and the whole machine drawn flat for when the 3D world is off. Read-only over the sim.
// Drawn with the same Pen as prankView.ts: Phaser Graphics in the flat picture, the same calls re-targeted
// into the world (three/gfx.ts) in the 3D one, stood up at their own depth.
import type Phaser from "phaser";
import type { Actor, WorldState } from "../core/types";
import type { World } from "../core/world";
import { VENUE } from "../stadium/layout";
import { ballSpots, ballsView, qaFill, type AnyKind } from "../stadium/balls";
import { BLAST_R } from "../football/special";
import { HL, HW } from "../football/config";
import type { Audio } from "./audio";
import type { Projection } from "./projection";
import type { Paint3D } from "./three/gfx";
import type { Stage3D } from "./three/stage";
import { BALL_COL, FEED, LAUNCH, LIFT, WORKS } from "./three/ballworks";

/** What this needs of the scene. */
export interface BallsHost {
  w: World; s: WorldState; P: Projection; pc: Actor; stage: Stage3D | null;
  boom(x: number, y: number, m: number, z?: number): void;
  add: Phaser.GameObjects.GameObjectFactory; cameras: Phaser.Cameras.Scene2D.CameraManager; audio: Audio;
  lookAt: { x: number; y: number; until: number; max?: number } | null;
  spews: { x: number; y: number; t0: number }[];
  react: Map<string, { sheet: string; at: number; dur: number; face?: { x: number; y: number } }>;
  playScene(steps: { ms: number; focus: { x: number; y: number }; caption: string; zoomAdd?: number; go?: () => void; long?: boolean }[]): void;
}
/** A held moment, for a test session's camera: the flight at `flight` (0..1 of the way), the blast at `blast` seconds. */
export interface BallsHold { flight?: number; blast?: number }
type G = Phaser.GameObjects.Graphics;
type P3 = { x: number; y: number; z: number };
const INK = 0x15171a, GOLD = 0xffd75a;
const DPR = Math.max(1, Math.min(3, (typeof window !== "undefined" && window.devicePixelRatio) || 1));

interface View {
  prop: G; top: G; stage: Stage3D | null;
  /** The bought ball dropping into the tray. */
  bought: { kind: AnyKind; x: number; t0: number } | null;
  /** The lever pulled: lean the camera after the lead ball till then. */
  leanUntil: number;
  /** the look at the launcher as this pull's lead ball arrives, had */
  arriveCut: boolean;
  /** The launcher's arm whipped over (wall clock), and the flight it threw (kept for a held picture). */
  armAt: number; fired: { kind: AnyKind; fx: number; fy: number; tx: number; ty: number } | null;
  blast: { x: number; y: number; t0: number; tick: number } | null;
  /** Boots left where the kicker stood, smoking (sim ticks). */
  boots: { x: number; y: number; tick: number }[];
  /** The magnetic ball pulled: since when, its last few places, and stuck to the magnet after the goal. */
  pulledAt: number; trail: { x: number; y: number; z: number }[]; stuck: { t0: number } | null;
  puffs: { x: number; y: number; t0: number; c: number }[];
  gulped: boolean; secondFrom: number;
  /** Who the blast threw, and when (wall clock): up in the air for the first of it, scorched for a while after. */
  thrown: Map<string, number>;
  /** The feast: when each man went down to it (sim tick), and when each of the three began to bring it up (wall clock). */
  ate: Map<string, number>; sick: Map<string, number>;
  /** The decoy's goal waved off: a red cross over the net (wall clock). */
  cross: { x: number; y: number; t0: number } | null;
  hold: BallsHold;
  frame: number;
}
const VIEWS = new WeakMap<object, View>();

function view(h: BallsHost): View {
  let v = VIEWS.get(h);
  const pens = () => ({
    prop: h.stage ? (h.stage.paint({ mode: "up", order: 5.25 }) as unknown as G) : h.add.graphics().setDepth(0.64),
    top: h.stage ? (h.stage.paint({ mode: "up", order: 5.75 }) as unknown as G) : h.add.graphics().setDepth(9.69e6),
  });
  if (!v) { v = { ...pens(), stage: h.stage, bought: null, leanUntil: 0, arriveCut: false, armAt: -1e9, fired: null, blast: null, boots: [], pulledAt: 0, trail: [], stuck: null, puffs: [], gulped: false, secondFrom: -1, cross: null, thrown: new Map(), ate: new Map(), sick: new Map(), hold: {}, frame: 0 }; VIEWS.set(h, v); }
  else if (v.stage !== h.stage) { if (!v.stage) { v.prop.destroy(); v.top.destroy(); } Object.assign(v, pens()); v.stage = h.stage; }
  return v;
}

/** One pen: its foot on the ground, and shapes measured from there in art pixels (32 to the metre). */
export class Pen {
  fx = 0; fy = 0; u = 1; hz = 1;
  constructor(public g: G, public p3: Paint3D | null, public P: Projection) { this.u = P.S / 32; this.hz = this.u * P.KZ; }
  at(x: number, y: number, bias = 0.06): this { this.p3?.at(x, y, bias); this.fx = this.P.sx(x, y); this.fy = this.P.sy(x, y); return this; }
  flat(lift = 0.045): this { this.p3?.flat(lift); return this; }
  box(dx: number, up: number, w: number, h: number, col: number, a = 1): this { this.g.fillStyle(col, a).fillRect(this.fx + (dx - w / 2) * this.u, this.fy - (up + h) * this.hz, w * this.u, h * this.hz); return this; }
  slab(dx: number, up: number, w: number, h: number, col: number): this { return this.box(dx, up - 1, w + 2, h + 2, INK).box(dx, up, w, h, col); }
  dot(dx: number, up: number, r: number, col: number, a = 1): this { this.g.fillStyle(col, a).fillCircle(this.fx + dx * this.u, this.fy - up * this.hz, r * this.u); return this; }
  ring(dx: number, up: number, r: number, col: number, a: number, w = 2): this { this.g.lineStyle(w * this.u, col, a).strokeCircle(this.fx + dx * this.u, this.fy - up * this.hz, r * this.u); return this; }
  line(x0: number, u0: number, x1: number, u1: number, w: number, col: number, a = 1): this { this.g.lineStyle(w * this.u, col, a).lineBetween(this.fx + x0 * this.u, this.fy - u0 * this.hz, this.fx + x1 * this.u, this.fy - u1 * this.hz); return this; }
  tri(x0: number, u0: number, x1: number, u1: number, x2: number, u2: number, col: number, a = 1): this { this.g.fillStyle(col, a).fillTriangle(this.fx + x0 * this.u, this.fy - u0 * this.hz, this.fx + x1 * this.u, this.fy - u1 * this.hz, this.fx + x2 * this.u, this.fy - u2 * this.hz); return this; }
  half(dx: number, up: number, r: number, a0: number, col: number): this { const pts: { x: number; y: number }[] = [{ x: this.fx + dx * this.u, y: this.fy - up * this.hz }]; for (let i = 0; i <= 8; i++) { const t = a0 + (i / 8) * Math.PI; pts.push({ x: this.fx + (dx + Math.cos(t) * r) * this.u, y: this.fy - (up + Math.sin(t) * r) * this.hz }); } this.g.fillStyle(col, 1).fillPoints(pts as Phaser.Math.Vector2[], true); return this; }
  /** A ring or a puddle lying on the ground at (x, y), `w` by `d` metres. */
  pool(x: number, y: number, w: number, d: number, col: number, a: number): this { this.g.fillStyle(col, a).fillEllipse(this.P.sx(x, y), this.P.sy(x, y), w * this.P.S, d * this.P.S * this.P.K); return this; }
  oval(x: number, y: number, w: number, d: number, col: number, a: number, lw = 2): this { this.g.lineStyle(lw * this.u, col, a).strokeEllipse(this.P.sx(x, y), this.P.sy(x, y), w * this.P.S, d * this.P.S * this.P.K); return this; }
}

const lerp = (a: P3, b: P3, t: number): P3 => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
/** A point `t` (0..1) of the way along a run of straight legs. */
function along(pts: P3[], t: number): P3 {
  const len = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y, p.z - pts[i].z)), total = len.reduce((a, b) => a + b, 0);
  let d = Math.max(0, Math.min(1, t)) * total;
  for (let i = 0; i < len.length; i++) { if (d <= len[i] || i === len.length - 1) return lerp(pts[i], pts[i + 1], len[i] ? Math.min(1, d / len[i]) : 0); d -= len[i]; }
  return pts[0];
}

/** The machine's shape in world terms (from ballSpots), for the moving parts. */
function shape() {
  const sp = ballSpots(), s = sp.flip ? -1 : 1, f = sp.feeder, colX = sp.mouth.x + s * FEED.column.dx, colY = f.y1 - FEED.column.back, L = sp.lift, run: P3[] = sp.run.map(([x, y, z]) => ({ x, y, z }));
  const lx = sp.launcher.x, ly = sp.launcher.y;
  return {
    sp, s, colX, front: f.y1, glass: colY + FEED.column.w / 2 + 0.02,
    /** Up the lift from the column's foot to the top of the tower, then along the run. */
    yard: { lift: [{ x: colX, y: colY, z: FEED.column.z0 + 0.15 }, { x: L.x, y: L.y + 0.3, z: FEED.bodyTop + 0.2 }, { x: L.x, y: L.y + 0.3, z: L.h }, { x: L.x, y: L.y, z: L.h }] as P3[], run },
    /** Into the hatch's funnel, up its pipe into the run, and along the rest of it. */
    hatch: [{ x: sp.hatch.x, y: sp.hatch.y, z: 1.5 }, { x: sp.hatch.x, y: sp.hatch.y, z: 1.2 }, { x: sp.hatch.x, y: sp.hatch.y - 0.12, z: run[3].z }, ...run.slice(3)] as P3[],
    rack: LAUNCH.rack.map((dx) => ({ x: lx + s * dx, y: ly, z: LAUNCH.rackZ + 0.15 })),
    pivot: { x: lx + s * LAUNCH.pivot.dx, y: ly, z: LAUNCH.pivot.z },
  };
}
type Shape = ReturnType<typeof shape>;

/** Where a ball on its way is: up the lift for the first part, then the run (or the hatch's way). */
function transitAt(sh: Shape, from: "yard" | "hatch", k: number): P3 {
  if (from === "hatch") return k < 0.15 ? along(sh.hatch.slice(0, 2), k / 0.15) : k < 0.4 ? along(sh.hatch.slice(1, 3), (k - 0.15) / 0.25) : along(sh.hatch.slice(2), (k - 0.4) / 0.6);
  const KL = 0.16;
  return k < KL ? along(sh.yard.lift, k / KL) : along(sh.yard.run, (k - KL) / (1 - KL));
}

/** One ball, `d` metres across, its foot at height `z` (metres): the look of each kind. `t` is seconds (for the flicker). */
function ballPic(pen: Pen, kind: AnyKind | "plain", z: number, d: number, t: number, frame: number, eaten = 0): void {
  const r = (d * 32) / 2, up = z * 32 + r, C = BALL_COL[kind] ?? { a: 0xf4f4f4, b: INK };
  pen.dot(0, up, r + Math.max(1.4, r * 0.18), INK);
  switch (kind) {
    case "exploding": {
      pen.dot(0, up, r, C.a).dot(-r * 0.35, up + r * 0.35, r * 0.28, 0x5a5a5a);
      // The fuse, and its spark: white and yellow, every other frame.
      const lw = Math.max(1.2, r * 0.24);
      pen.line(r * 0.4, up + r * 0.8, r * 0.75, up + r * 1.5, lw * 1.6, INK).line(r * 0.75, up + r * 1.5, r * 0.55, up + r * 1.95, lw, 0x9a8a6a);
      if (frame % 2 === 0) pen.dot(r * 0.55, up + r * 2.05, r * 0.4, 0xffe24a).dot(r * 0.55, up + r * 2.05, r * 0.2, 0xffffff);
      else for (let i = 0; i < 4; i++) { const a = i * 1.7 + t * 9; pen.line(r * 0.55, up + r * 2.05, r * 0.55 + Math.cos(a) * r * 0.6, up + r * 2.05 + Math.sin(a) * r * 0.6, lw * 0.8, i % 2 ? 0xffffff : 0xffd23a); }
      break;
    }
    case "magnetic":
      // One red half, one blue, a steel band round the middle.
      pen.half(0, up, r, Math.PI / 2, C.a).half(0, up, r, -Math.PI / 2, C.b).box(0, up - r * 0.18, r * 2, r * 0.36, 0xa9afb6).dot(-r * 0.35, up + r * 0.4, r * 0.22, 0xffffff, 0.5);
      break;
    case "decoy":
      pen.dot(0, up, r, C.a);
      for (const [dx, du] of [[0, 0], [-r * 0.62, r * 0.42], [r * 0.62, r * 0.42], [-r * 0.45, -r * 0.55], [r * 0.45, -r * 0.55]]) pen.dot(dx, up + du, r * 0.24, C.b);
      pen.dot(-r * 0.3, up + r * 0.55, r * 0.16, 0xffffff, 0.55);
      break;
    case "chocolate": {
      pen.dot(0, up, r, C.a).dot(-r * 0.3, up + r * 0.3, r * 0.45, 0x7a4a24);
      // The torn gold foil collar round its middle (what's left of it).
      if (eaten < 0.7) { pen.box(0, up - r * 0.25, r * 2.05, r * 0.5, C.b); for (let i = 0; i < 4; i++) pen.tri(-r + i * r * 0.5, up + r * 0.25, -r + i * r * 0.5 + r * 0.5, up + r * 0.25, -r + i * r * 0.5 + r * 0.25, up + r * 0.45, C.b); }
      // Bites out of it.
      for (let i = 0; i < Math.floor(eaten * 6); i++) { const a = 0.6 + i * 1.9; pen.dot(Math.cos(a) * r, up + Math.sin(a) * r, r * 0.38, 0x1d6a30); }
      break;
    }
    default: pen.dot(0, up, r, 0xf4f4f4).dot(-1, up + 1, r * 0.3, INK);
  }
}

/** The horseshoe magnet: red, 0.9 m tall, white tips; stood up, or flat where it was dropped. */
function magnetPic(pen: Pen, judder: number, k = 1): void {
  const j = judder;
  for (const [w, c] of [[9, INK], [6.5, 0xc8102e]] as const) {
    pen.line((-8 + j) * k, 10 * k, (-8 + j) * k, 24 * k, w * k, c).line((8 + j) * k, 10 * k, (8 + j) * k, 24 * k, w * k, c);
    for (let i = 0; i < 8; i++) { const a0 = Math.PI + (i / 8) * Math.PI, a1 = Math.PI + ((i + 1) / 8) * Math.PI; pen.line((Math.cos(a0) * 8 + j) * k, (10 + Math.sin(a0) * 8) * k, (Math.cos(a1) * 8 + j) * k, (10 + Math.sin(a1) * 8) * k, w * k, c); }
  }
  pen.box((-8 + j) * k, 23.5 * k, 8 * k, 6 * k, INK).box((8 + j) * k, 23.5 * k, 8 * k, 6 * k, INK).box((-8 + j) * k, 24 * k, 6 * k, 4.5 * k, 0xf4f4f4).box((8 + j) * k, 24 * k, 6 * k, 4.5 * k, 0xf4f4f4);
}

/** Each frame, once the world's drawn. */
export function drawBalls(h: BallsHost): void {
  const bv = ballsView(h.w);
  if (!bv) { const v0 = VIEWS.get(h); v0?.prop.clear(); v0?.top.clear(); return; }
  const v = view(h);
  const g = v.prop.clear(), tg = v.top.clear();
  const P = h.P, pc = h.pc, s = h.s, m = s.match, now = performance.now(), tsec = now / 1000, tick = s.tick;
  const p3 = h.stage ? (g as unknown as Paint3D) : null, t3 = h.stage ? (tg as unknown as Paint3D) : null;
  const pen = new Pen(g, p3, P), fxp = new Pen(tg, t3, P);
  const sh = shape(), sp = sh.sp, u32 = 32;
  v.frame++;
  const cine = (h as unknown as { cine?: { focus?: { x: number; y: number } } }).cine;
  const near = (p: { x: number; y: number }, r: number) => (!!pc && Math.hypot(pc.x - p.x, pc.y - p.y) < r) || (!!cine?.focus && Math.hypot(cine.focus.x - p.x, cine.focus.y - p.y) < r);
  const pulse = 0.5 + 0.5 * Math.sin(now / 260);
  // Metres per screen point: what's on the pitch is never drawn smaller than a thumbnail can see (sat watching,
  // the TV camera has the whole width of the pitch, and a 0.45 m ball would be three points across).
  const mpp = DPR / (Math.max(0.05, h.cameras.main.zoom) * P.S), atLeast = (metres: number, points: number) => Math.max(metres, points * mpp);
  if (!p3) flat(h, g, sh);

  // ---- The yard.
  const yard = { x: (sp.vend.x0 + sp.feeder.x1) / 2, y: sp.vend.y1 };
  if (near(yard, 40)) {
    // The window he's stood at, ringed in gold.
    if (bv.window && !pc.hiddenIn) {
      const w0 = sp.windows.find((q) => q.kind === bv.window);
      if (w0) { pen.at(w0.x, sp.vend.y1 + 0.03, 0.1); const a = 0.45 + 0.5 * pulse; pen.line(-9, 33, 9, 33, 2.2, GOLD, a).line(-9, 52, 9, 52, 2.2, GOLD, a).line(-9, 33, -9, 52, 2.2, GOLD, a).line(9, 33, 9, 52, 2.2, GOLD, a); }
    }
    // Just bought: it drops out of the window into the tray, and sits there a moment till he's got it.
    if (v.bought) {
      const t = (now - v.bought.t0) / 1000;
      if (t > 1.1) v.bought = null;
      else { const k = Math.min(1, t / 0.4), z = 1.2 - (1.2 - 0.32) * k * k; pen.at(v.bought.x, sp.vend.y1 + 0.14, 0.12); ballPic(pen, v.bought.kind, z, 0.24, tsec, v.frame); }
    }
    // The hopper: up to three in the glass column, bottom first.
    bv.hopper.forEach((k, i) => { pen.at(sh.colX, sh.glass, 0.1); ballPic(pen, k, FEED.column.z0 + 0.04 + i * FEED.column.step, FEED.column.ball, tsec, v.frame); });
    // The lever: up, or down for a moment once it's pulled.
    { const lx = sp.lever.x, s1 = sh.s; pen.at(lx, sh.front + 0.1, 0.12);
      const a = bv.lever ? -0.55 : 1.05, L = 15, bx = s1 * Math.cos(a) * L, bu = 23 + Math.sin(a) * L;
      pen.line(0, 23, bx, bu, 4, INK).line(0, 23, bx, bu, 2.4, 0xb0b4ba).dot(bx, bu, 3.6, INK).dot(bx, bu, 2.8, 0xc8102e); }
    // The lamps: one green per ball waiting in the magazine.
    for (let i = 0; i < 3; i++) { const lx = sp.lever.x + sh.s * (i - 1) * FEED.lampGap, on = i < bv.queue.length; pen.at(lx, sh.front + 0.1, 0.12).dot(0, FEED.lamp * u32, 2.1, on ? 0x3fe060 : 0x1a2a1a); if (on) pen.dot(0, FEED.lamp * u32, 5, 0x3fe060, 0.3).dot(0, FEED.lamp * u32, 1, 0xeaffea); }
    // The lift: buckets climbing the tower's face and the gears turning while anything's on its way.
    { const L = sp.lift, moving = bv.transit.length > 0, ph = moving ? (now / 900) % 1 : 0.3, z0 = FEED.bodyTop + 0.35, z1 = L.h - 0.05;
      pen.at(L.x, L.y + LIFT.hd + 0.05, 0.1);
      pen.line(-7, z0 * u32, -7, z1 * u32, 1.6, 0x2a2d33).line(7, z0 * u32, 7, z1 * u32, 1.6, 0x2a2d33);
      for (let i = 0; i < 4; i++) { const z = z0 + ((ph + i / 4) % 1) * (z1 - z0); pen.slab(0, z * u32, 15, 4, WORKS.brass); }
      // (The two wheels: spokes out to the rim, turning while a ball is on its way up.)
      { const R = LIFT.gear * 32 * 0.86;
        for (const gz of [FEED.bodyTop + LIFT.gear + 0.1, L.h + 0.25 - 0.3]) { const a = moving ? now / 160 : 0.4; for (let k = 0; k < 4; k++) { const b = a + (k * Math.PI) / 4; pen.line(Math.cos(b) * R, gz * u32 + Math.sin(b) * R, -Math.cos(b) * R, gz * u32 - Math.sin(b) * R, 2, INK); } pen.dot(0, gz * u32, 3, INK); } } }
  }
  // ---- Each ball on its way: a picture of its own, travelling.
  {
    let waiting = 0;
    for (const t of bv.transit) {
      // (Sent with the lever but not off yet: still sat in the column, bottom first.)
      if (t.from === "yard" && t.k <= 0) { if (near(yard, 40)) { pen.at(sh.colX, sh.glass, 0.1); ballPic(pen, t.kind, FEED.column.z0 + 0.04 + waiting++ * FEED.column.step, FEED.column.ball, tsec, v.frame); } continue; }
      const q = transitAt(sh, t.from, t.k);
      if (!near(q, 34)) continue;
      // (Big enough to follow up the tower and along the run, with a gold ring round it so the eye finds it.)
      pen.at(q.x, q.y, 0.12); pen.ring(0, (q.z - 0.15) * 32 + 0.29 * 32, 0.29 * 32 + 5 + (v.frame % 2) * 2, GOLD, 0.9, 3); ballPic(pen, t.kind, q.z - 0.15, 0.58, tsec, v.frame);
    }
    // Past the lean's reach, the lead ball's arrival is a look of its own: the launcher, as it rolls into the rack.
    // (Critic, 4 Dec: "the ball cannot be followed after the lift". Once a pull; a tap skips it; never while chased.)
    { const lead = bv.transit.find((t) => t.from === "yard" && t.k > 0);
      if (lead && lead.k > 0.82 && !v.arriveCut && pc && !pc.seated && !VENUE.inside(pc.x, pc.y) && Math.hypot(pc.x - sp.launcher.x, pc.y - sp.launcher.y) > 12) {
        v.arriveCut = true; h.playScene([{ ms: 2600, focus: { x: sp.launcher.x, y: sp.launcher.y }, caption: "", zoomAdd: 0 }]);
      } }
    // The lever pulled: lean after the lead ball (where it shows on the screen, high up, not the ground under it).
    if (now < v.leanUntil && pc && bv.transit.length && !pc.seated) {
      const lead = bv.transit.find((t) => t.k > 0) ?? bv.transit[0], q = transitAt(sh, lead.from, lead.k), gy = q.y - (q.z * P.KZ) / P.K, d = Math.hypot(q.x - pc.x, gy - pc.y), f = d > 20 ? 20 / d : 1;
      h.lookAt = { x: pc.x + (q.x - pc.x) * f, y: pc.y + (gy - pc.y) * f, until: now + 300, max: 9 };
    }
  }

  // ---- The launcher on the verge: the rack, the arm, the flight.
  const L0 = { x: sp.launcher.x, y: sp.launcher.y };
  const restartWaiting = !!m && m.phase === "restart" && bv.queue.length > 0 && !bv.flight;
  if (near(L0, 45) || pc?.seated) {
    // (The head of the queue is in the arm's cup while it's cocked.)
    bv.queue.slice(restartWaiting ? 1 : 0, 3).forEach((k, i) => { const r = sh.rack[2 - i]; pen.at(r.x, r.y, 0.1); ballPic(pen, k, r.z - 0.15, 0.3, tsec, v.frame); });
    // The arm: lying back at rest, cocked hard when a ball's about to go, whipped over and back when it does.
    const held = v.hold.flight !== undefined && v.fired;
    const since = held ? 0.15 : (now - v.armAt) / 1000, rest = 2.75, cocked = 3.05, over = 1.0;
    let a = restartWaiting ? cocked : rest;
    if (since < 0.15) a = cocked + (over - cocked) * (since / 0.15);
    else if (since < 0.8) a = over + (rest - over) * ((since - 0.15) / 0.65);
    const pv = sh.pivot, Lp = LAUNCH.arm * u32, ex = sh.s * Math.cos(a) * Lp, eu = pv.z * u32 + Math.sin(a) * Lp;
    pen.at(pv.x, pv.y, 0.14).line(0, pv.z * u32, ex, eu, 4.5, INK).line(0, pv.z * u32, ex, eu, 3, 0x8f959c).dot(0, pv.z * u32, 3, INK);
    pen.half(ex, eu, 5.5, a - Math.PI / 2 + (sh.s < 0 ? Math.PI : 0), INK).half(ex, eu, 4.2, a - Math.PI / 2 + (sh.s < 0 ? Math.PI : 0), WORKS.brass);
    if (restartWaiting && bv.queue[0]) { pen.at(pv.x + sh.s * Math.cos(a) * LAUNCH.arm * 0.92, pv.y, 0.15); ballPic(pen, bv.queue[0], pv.z + Math.sin(a) * LAUNCH.arm - 0.12, 0.3, tsec, v.frame); }
  }
  // The flight (or, held for a test's camera, the flight as it was at a stated moment).
  {
    let fl = bv.flight as { kind: AnyKind; x: number; y: number; z: number } | null;
    if (v.hold.flight !== undefined && v.fired) {
      const k = v.hold.flight, f = v.fired;
      fl = { kind: f.kind, x: f.fx + (f.tx - f.fx) * k, y: f.fy + (f.ty - f.fy) * k, z: 1.9 * (1 - k) + 28 * k * (1 - k) };
    }
    if (fl) {
      if (h.stage) h.stage.blob(fl.x, fl.y, 0.5 + fl.z * 0.04, 0.35); else { fxp.flat(); fxp.pool(fl.x, fl.y, 0.55, 0.3, 0x000000, 0.3); }
      fxp.at(fl.x, fl.y, 0.2); ballPic(fxp, fl.kind, fl.z, atLeast(0.45, 11), tsec, v.frame);
      // A streak behind it, so it reads as thrown.
      for (let i = 1; i <= 4; i++) fxp.dot(0, fl.z * u32 + 7 - i * 3, 5 - i, 0xffffff, 0.25 - i * 0.05);
    }
  }

  // ---- On the pitch.
  if (m) {
    const b = m.ball, sec = m.second;
    // The scorch marks: three metres of black where each one went off, for the rest of the match.
    for (const q of bv.scorch) {
      pen.flat(0.035); pen.pool(q.x, q.y, 3, 3, 0x14110c, 0.55).pool(q.x, q.y, 1.8, 1.8, 0x0a0806, 0.6);
      for (let i = 0; i < 9; i++) { const a = i * 0.7 + q.x, r = 1.3 + (i % 3) * 0.35; pen.pool(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, 0.5, 0.35, 0x14110c, 0.45); }
    }
    // The magnet: stood up in a net, or flat where it was put down; it judders while it's pulling.
    const mg = bv.magnet;
    if (mg && !mg.carried) {
      // (Two points either way, every other frame.)
      const mk = atLeast(0.9, 22) / 0.9, inNet = Math.abs(Math.abs(mg.x) - 37.2) < 1.5 && Math.abs(mg.y) < 4, jud = mg.pulling && v.pulledAt ? ((v.frame % 2 ? 2 : -2) * mpp * u32) / mk : 0;
      if (inNet) { pen.at(mg.x, mg.y, 0.1); magnetPic(pen, jud, mk); } else { pen.flat(0.05); pen.at(mg.x, mg.y, 0.02).flat(0.05); magnetPic(pen, 0, mk); }
    }
    // The official ball, altered.
    if (b.kind) {
      if (h.stage) h.stage.blob(b.x, b.y, 0.55, 0.35); else { pen.flat(); pen.pool(b.x, b.y + 0.05, 0.6, 0.3, 0x000000, 0.3); }
      pen.flat(0.04);
      const rd = atLeast(1.2, 30);
      if (b.kind === "exploding") pen.oval(b.x, b.y, rd * (1 + pulse * 0.2), rd * (1 + pulse * 0.2), 0xe8202a, 0.55 + 0.4 * pulse, Math.max(2.4, (3 * mpp * 32))).oval(b.x, b.y, rd * 0.6, rd * 0.6, 0xe8202a, 0.25 + 0.3 * (1 - pulse), Math.max(1.6, 2 * mpp * 32));
      else pen.oval(b.x, b.y, rd, rd, 0x5aa0ff, 0.45, Math.max(1.8, 2.2 * mpp * 32));
      // Pulled: arcs to the magnet, and a fading trail.
      const pulled = b.kind === "magnetic" && v.pulledAt > 0 && !!mg;
      if (pulled) {
        v.trail.push({ x: b.x, y: b.y, z: b.z }); if (v.trail.length > 6) v.trail.shift();
        const zk = atLeast(0.45, 11) / 0.45;
        v.trail.forEach((q, i) => { fxp.at(q.x, q.y, 0.1).dot(0, q.z * u32 + 7 * zk, (2 + i * 0.8) * zk, 0x8ac8ff, 0.12 + i * 0.1); });
        for (let a = 0; a < 3; a++) {
          const pts: { x: number; y: number }[] = [];
          for (let i = 0; i <= 7; i++) { const t = i / 7, x = b.x + (mg!.x - b.x) * t, y = b.y + (mg!.y - b.y) * t, z = b.z + 0.25 + (0.5 - b.z) * t + Math.sin(t * Math.PI) * (0.5 + a * 0.3); const j = i && i < 7 ? (Math.random() - 0.5) * 0.7 : 0; pts.push({ x: P.sx(x + j, y), y: P.sy(x + j, y, z + j) }); }
          t3?.at(undefined, (b.y + mg!.y) / 2, 0.3);
          tg.lineStyle(Math.max(2.2 * (P.S / 32), 2 * mpp * P.S), a === 1 ? 0xffffff : 0x8ac8ff, 0.85).strokePoints(pts as Phaser.Math.Vector2[]);
        }
      } else v.trail.length = 0;
      pen.at(b.x, b.y, 0.08); ballPic(pen, b.kind, b.z, atLeast(0.45, 11), tsec, v.frame);
    } else v.trail.length = 0;
    // Stuck to the magnet after it went in, through the goal pause.
    if (v.stuck && mg && !b.kind) {
      if (m.phase !== "goal_pause" || now - v.stuck.t0 > 20000) v.stuck = null;
      else { const dx = mg.x > 0 ? -0.25 : 0.25; pen.at(mg.x + dx, mg.y + 0.05, 0.12); ballPic(pen, "magnetic", 0.35, atLeast(0.45, 11), tsec, v.frame); const t = (now - v.stuck.t0) / 1000; if (t < 1.4) { fxp.at(mg.x + dx, mg.y, 0.2); sparks(fxp, 0, 18, t, 10); } }
    } else if (v.stuck && !mg) v.stuck = null;
    // A second ball.
    if (sec) {
      if (v.secondFrom !== sec.from) { v.secondFrom = sec.from; v.gulped = false; }
      const dia = sec.kind === "chocolate" ? atLeast(0.5, 13) * (1 - 0.6 * sec.eaten) : atLeast(0.45, 11);
      if (sec.kind === "chocolate") { pen.flat(0.035); pen.pool(sec.x, sec.y, atLeast(0.7, 16) + 1.8 * sec.eaten, atLeast(0.5, 12) + 1.2 * sec.eaten, 0x4a2a12, 0.6); }
      if (h.stage) h.stage.blob(sec.x, sec.y, 0.5, 0.32); else { pen.flat(); pen.pool(sec.x, sec.y + 0.05, 0.6, 0.3, 0x000000, 0.3); }
      if (sec.kind === "decoy") { const rd = atLeast(1.1, 28); pen.flat(0.04); pen.oval(sec.x, sec.y, rd, rd, 0xff7a1a, 0.5, Math.max(1.8, 2.2 * mpp * 32)); }
      pen.at(sec.x, sec.y, 0.08); ballPic(pen, sec.kind, sec.z, dia, tsec, v.frame, sec.eaten);
      if (sec.kind === "chocolate") {
        // Crumbs popping up round it, and a brown dot at each mouth.
        const zk = atLeast(0.45, 11) / 0.45;
        if (sec.eaten > 0) for (let i = 0; i < 6; i++) { const k = (tsec * 1.6 + i / 6) % 1, a = i * 1.05 + Math.floor(tsec * 1.6 + i / 6) * 2.3; fxp.at(sec.x + Math.cos(a) * 0.4 * k * zk, sec.y + Math.sin(a) * 0.3 * k * zk, 0.15).dot(0, (6 + Math.sin(k * Math.PI) * 14) * zk, 1.8 * zk, 0x5a3418, 1 - k * 0.5); }
        if (sec.eaten >= 0.5 && !v.gulped) { v.gulped = true; h.audio.play("gulp", 0.5); }
        for (const id of sec.men) { const a = s.actors[id]; if (a?.fb?.intent !== "eat") continue; const f = a.facing; const mz = Math.min(2, zk), bob = v.frame % 2; fxp.at(a.x + Math.cos(f) * 0.62, a.y + Math.sin(f) * 0.62, 0.2).dot(0, 5 + bob, 3 * mz, 0x4a2a12).dot(2.5 * mz, 3 + bob, 1.8 * mz, 0x3a200c).dot(-2 * mz, 7 + bob, 1.4 * mz, 0x5a3418); } // (brown round the mouth, down at the grass where his face is)
      }
    }
  }

  // ---- One-off effects.
  // The blast: a flash of fire, then smoke rising, leather panels thrown about; his boots, smoking where he stood.
  if (v.blast) {
    const t = v.hold.blast ?? (now - v.blast.t0) / 1000, q = v.blast;
    if (t > 2.6 && v.hold.blast === undefined) v.blast = null;
    else {
      // (In metres, M art pixels to the metre: a fireball three metres across reads from the far stand.)
      const M = u32, pn = atLeast(0.32, 5) * M;
      // The shock going out across the grass, as far as it throws men; then the fire with its spikes.
      if (t < 0.7) { const k = t / 0.7, d = 2 * BLAST_R * (0.15 + 0.85 * k); pen.flat(0.05); pen.oval(q.x, q.y, d, d, 0xfff2a0, 0.8 * (1 - k), 5).oval(q.x, q.y, d * 0.86, d * 0.86, 0xff6a14, 0.5 * (1 - k), 3); }
      fxp.at(q.x, q.y, 0.3);
      if (t < 0.5) {
        const k = t / 0.5;
        for (let i = 0; i < 12; i++) { const a = i * 0.5236 + 0.2, r0 = (0.8 + k * 1.2) * M, r1 = (2.2 + (i % 3) * 0.9) * (0.5 + 1.5 * k) * M, w = 0.35 * M; fxp.tri(Math.cos(a - 0.16) * r0, 1.2 * M + Math.sin(a - 0.16) * r0 * 0.7, Math.cos(a + 0.16) * r0, 1.2 * M + Math.sin(a + 0.16) * r0 * 0.7 + w * 0, Math.cos(a) * r1, 1.2 * M + Math.sin(a) * r1 * 0.7, i % 2 ? 0xffb02a : 0xff4a10, 0.9 - k * 0.5); }
        for (let i = 0; i < 9; i++) { const a = i * 0.7, off = (0.4 + (i % 3) * 0.5) * (0.4 + k), rr = (0.9 + (i % 3) * 0.45) * (0.6 + 1.4 * k); fxp.dot(Math.cos(a) * off * M, (1.0 + Math.sin(a) * off * 0.7 + k * 1.6) * M, rr * M, i % 3 === 0 ? 0xfff2a0 : i % 3 === 1 ? 0xffb02a : 0xff6a14, 0.95 - k * 0.45); }
        fxp.dot(0, 1.2 * M, 2.2 * (1 - k) * M, 0xffffff, 0.75 * (1 - k));
      }
      if (t > 0.3) for (let i = 0; i < 8; i++) { const k = Math.min(1, (t - 0.3) / 2), a = i * 0.8; fxp.dot(Math.cos(a) * (0.6 + 2.4 * k) * M, (1.6 + 6 * k + (i % 3) * 0.5) * M, (0.7 + 1.3 * k) * M, i % 2 ? 0x1d1f24 : 0x34373d, 0.85 * (1 - k)); }
      if (t < 1.6) for (let i = 0; i < 10; i++) { const a = i * 0.63 + 0.2, x = Math.cos(a) * (3 + (i % 4) * 1.6) * t * M, up = (0.6 + 9 * t - 8 * t * t * (1 + (i % 3) * 0.25)) * M; if (up <= -2) continue; const u0 = Math.max(0, up); if (i % 3 === 0) fxp.box(x, u0, pn * 1.3, pn * 0.55, INK).box(x - pn * 0.4, u0 + pn * 0.5, pn * 0.5, pn * 0.7, INK); else if (i % 3 === 1) fxp.dot(x, u0 + pn * 0.5, pn * 0.5, 0xa01414).dot(x + pn * 0.5, u0 + pn * 0.2, pn * 0.3, 0xc82020); else fxp.tri(x - pn * 0.6, u0, x + pn * 0.6, u0 + pn * 0.2, x, u0 + pn, i % 2 ? 0xe9e9e9 : 0xc23030); }
    }
  }
  v.boots = v.boots.filter((b) => tick - b.tick < 20 * 60 && tick >= b.tick);
  for (const b of v.boots) {
    const k = atLeast(0.35, 7) / 0.35;
    pen.at(b.x, b.y, 0.08).slab(-5 * k, 0, 8 * k, 6 * k, 0x1d1f24).slab(-3 * k, 6 * k, 4 * k, 5 * k, 0x1d1f24).slab(6 * k, 0, 8 * k, 6 * k, 0x1d1f24).slab(8 * k, 6 * k, 4 * k, 5 * k, 0x1d1f24).box(-6 * k, 0, 8 * k, 1.5 * k, 0xf4f4f4).box(5 * k, 0, 8 * k, 1.5 * k, 0xf4f4f4);
    for (let i = 0; i < 3; i++) { const q = (tsec * 0.6 + i / 3) % 1; fxp.at(b.x, b.y, 0.1).dot(Math.sin(i * 2 + tsec) * 4 * k, (12 + q * 40) * k, (3 + q * 6) * k, 0x6a6e75, 0.5 * (1 - q)); }
  }
  if (v.cross) {
    const t = (now - v.cross.t0) / 1000;
    if (t > 2.4) v.cross = null;
    else { const k = Math.min(1, t / 0.18), a2 = t > 1.9 ? 1 - (t - 1.9) / 0.5 : 1, z = atLeast(2.4, 46) / 2.4, r = 38 * z * k; fxp.at(v.cross.x, v.cross.y, 0.4).line(-r, 40 * z - r, r, 40 * z + r, 13 * z, INK, a2).line(-r, 40 * z + r, r, 40 * z - r, 13 * z, INK, a2).line(-r, 40 * z - r, r, 40 * z + r, 8 * z, 0xe02828, a2).line(-r, 40 * z + r, r, 40 * z - r, 8 * z, 0xe02828, a2); }
  }
  v.puffs = v.puffs.filter((q) => now - q.t0 < 1600);
  for (const q of v.puffs) { if (now - q.t0 > 400) continue; const k = (now - q.t0) / 400, z = atLeast(0.45, 11) / 0.45; fxp.at(q.x, q.y, 0.2); for (let i = 0; i < 7; i++) { const a = i * 0.9; fxp.dot(Math.cos(a) * 14 * k * z, (8 + Math.sin(a) * 10 * k + k * 8) * z, 6 * (1 - k * 0.5) * z, q.c, 0.85 * (1 - k)); } }
}

/** A little burst of sparks. */
function sparks(pen: Pen, dx: number, up: number, t: number, n = 7): void {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + 0.5, k = (t * 2.2 + i * 0.13) % 1, r = 4 + k * 22;
    pen.dot(dx + Math.cos(a) * r, up + Math.sin(a) * r * 0.7 - k * k * 14, 1.8 - k, i % 2 ? 0xfff2a0 : 0x8ac8ff, 1 - k);
  }
}

/** The works with no 3D world to stand in: boxes and thick lines in their colours, no words. */
function flat(h: BallsHost, g: G, sh: Shape): void {
  const P = h.P, sp = sh.sp, S = P.S;
  const sx = (x: number, y: number) => P.sx(x, y), sy = (x: number, y: number, z = 0) => P.sy(x, y, z);
  const box = (x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, front: number, top: number) => {
    g.fillStyle(top, 1).fillRect(sx(x0, y0), sy(x0, y0, z1), (x1 - x0) * S, sy(x0, y1, z1) - sy(x0, y0, z1));
    g.fillStyle(front, 1).fillRect(sx(x0, y1), sy(x0, y1, z1), (x1 - x0) * S, sy(x0, y1, z0) - sy(x0, y1, z1));
  };
  const line = (pts: P3[], w: number, c: number) => { g.lineStyle(w * S, c, 1).beginPath().moveTo(sx(pts[0].x, pts[0].y), sy(pts[0].x, pts[0].y, pts[0].z)); for (const q of pts.slice(1)) g.lineTo(sx(q.x, q.y), sy(q.x, q.y, q.z)); g.strokePath(); };
  const near = (x: number, y: number) => !!h.pc && Math.hypot(h.pc.x - x, h.pc.y - y) < 45;
  if (near(sp.vend.x0, sp.vend.y1)) {
    const v = sp.vend, f = sp.feeder, L = sp.lift;
    g.fillStyle(0x000000, 0.3).fillEllipse(sx((v.x0 + f.x1) / 2, v.y1), sy(0, v.y1), (f.x1 - v.x0 + 0.6) * S, 0.7 * S);
    box(v.x0, v.y0, v.x1, v.y1, 0, v.h, WORKS.body, WORKS.bodyDark);
    g.fillStyle(WORKS.cream, 1).fillRect(sx(v.x0 + 0.05, v.y1), sy(v.x0, v.y1, v.h - 0.05), (v.x1 - v.x0 - 0.1) * S, 0.25 * S);
    for (const w0 of sp.windows) { g.fillStyle(WORKS.brass, 1).fillRect(sx(w0.x - 0.25, v.y1), sy(w0.x, v.y1, 1.62), 0.5 * S, 0.6 * S); g.fillStyle(WORKS.glass, 1).fillRect(sx(w0.x - 0.2, v.y1), sy(w0.x, v.y1, 1.57), 0.4 * S, 0.5 * S); g.fillStyle(BALL_COL[w0.kind]?.a ?? 0xffffff, 1).fillCircle(sx(w0.x, v.y1), sy(w0.x, v.y1, 1.25), 0.13 * S); }
    line([{ x: L.x, y: L.y, z: FEED.bodyTop }, { x: L.x, y: L.y, z: L.h + 0.5 }], 0.5, WORKS.rail);
    box(f.x0, f.y0, f.x1, f.y1, 0, FEED.bodyTop, WORKS.body, WORKS.bodyDark);
    box(sh.colX - FEED.column.w / 2, sh.glass - FEED.column.w - 0.02, sh.colX + FEED.column.w / 2, sh.glass, FEED.column.z0, FEED.column.z1, 0x24323c, WORKS.brass);
  }
  const run = sh.yard.run;
  line(run, 0.42, WORKS.rail); line(run, 0.3, WORKS.brassDark);
  const L0 = sp.launcher;
  if (near(L0.x, L0.y) || h.pc?.seated) box(L0.x - L0.w / 2, L0.y - L0.d / 2, L0.x + L0.w / 2, L0.y + L0.d / 2, 0, LAUNCH.base, WORKS.body, 0x3a3f46);
  if (near(sp.hatch.x, sp.hatch.y)) { box(sp.hatch.x - 0.14, sp.hatch.y - 0.14, sp.hatch.x + 0.14, sp.hatch.y + 0.14, 0, 1.1, WORKS.body, WORKS.bodyDark); line([{ ...sp.hatch, z: 1.4 }, { ...sp.hatch, z: run[3].z }], 0.14, WORKS.rail); }
}

/** The works' noises (each once; nothing loops or repeats on a timer), the payoffs, and the camera's lean and cut. */
export function ballsEvent(h: BallsHost, e: any): void {
  if (!h.s.stadium?.balls) return;
  const v = view(h), a = h.audio, now = performance.now(), pc = h.pc, later = (ms: number, f: () => void) => setTimeout(f, ms);
  const dist = (x: number, y: number) => (pc ? Math.hypot(pc.x - x, pc.y - y) : 99);
  const byDist = (x: number, y: number, vol: number, r = 40) => Math.max(0.12, vol * (1 - Math.min(1, dist(x, y) / r)));
  const sp = ballSpots();
  switch (e.type) {
    case "ball_bought": {
      const w0 = sp.windows.find((q) => q.kind === e.kind);
      if (w0) v.bought = { kind: e.kind, x: w0.x, t0: now };
      a.play("kaching", 0.6); later(450, () => a.play("pickup", 0.5));
      break;
    }
    case "ball_loaded": a.play("turnstile_clunk", 0.5); if (e.at === "hatch") later(300, () => a.play("keg_roll", 0.4)); break;
    case "ball_unloaded": a.play("pickup", 0.5); break;
    case "ball_sent": a.play("barrier_clang", 0.55); later(250, () => a.play("keg_roll", byDist(sp.lift.x, sp.lift.y, 0.5))); v.leanUntil = now + 7000; v.arriveCut = false;
      // Nobody pulled it, so it pulled itself before kick-off: a look at it going (owner, 4 Dec: "and shows you").
      if (e.auto && pc && !pc.seated && dist(sp.lever.x, sp.lever.y) > 8) h.playScene([{ ms: 2600, focus: { x: sp.lift.x, y: sp.lift.y }, caption: `The ball machine. ${e.kinds.length === 1 ? "One ball" : `${e.kinds.length} balls`} on the way to the pitch`, zoomAdd: 0 }]);
      break;
    case "ball_queued": a.play("detector_ok", byDist(sp.launcher.x, sp.launcher.y, 0.45, 60)); break;
    case "ball_turned": a.play("scan_beep", 0.45); break;
    case "ball_fired": {
      a.play("whoosh", byDist(e.fx, e.fy, 0.6, 70));
      v.armAt = now; v.fired = { kind: e.kind, fx: e.fx, fy: e.fy, tx: e.tx, ty: e.ty };
      // Outside the ground when it goes: a look at it, launcher then landing (a tap skips; never while he's chased).
      if (pc && !pc.seated && !VENUE.inside(pc.x, pc.y)) h.playScene([{ ms: 1200, focus: { x: e.fx, y: e.fy }, caption: "", zoomAdd: 0 }, { ms: e.kind === "exploding" || e.kind === "magnetic" ? 4000 : 2600, focus: { x: e.tx, y: e.ty }, caption: "", zoomAdd: 0, long: true }]); // (long enough to see it kicked: the bang, or the pull)
      break;
    }
    case "fb_ball_in": a.play("kick", byDist(e.x, e.y, 0.55, 70)); break;
    case "fb_ball_exploded": {
      const near = dist(e.x, e.y) < 80;
      if (near) { h.cameras.main.flash(80); h.cameras.main.shake(350, 0.012); }
      a.play("gas_whoomph", byDist(e.x, e.y, 0.9, 90)); a.play("wall_crash", byDist(e.x, e.y, 0.6, 90), { rate: 0.8 }); later(500, () => a.play("crowd_ooh", 0.7));
      v.blast = { x: e.x, y: e.y, t0: now, tick: h.s.tick };
      h.boom(e.x, e.y, 4.5, 0.3);
      const k = e.by ? h.s.actors[e.by] : undefined;
      v.thrown.clear(); for (const id of [...(e.thrown ?? []), ...(e.out ?? [])]) v.thrown.set(id, now);
      v.boots.push({ x: k ? k.x : e.x, y: k ? k.y : e.y, tick: h.s.tick }); if (v.boots.length > 6) v.boots.shift();
      break;
    }
    case "fb_ball_pulled": {
      a.play("whoosh", 0.55, { rate: 0.6 });
      v.pulledAt = now;
      for (const id in h.s.actors) { const p = h.s.actors[id]; if (p.fb && Math.hypot(p.x - e.x, p.y - e.y) < 8 && !h.react.has(id)) h.react.set(id, { sheet: "notice", at: now, dur: 900, face: { x: e.x, y: e.y } }); }
      break;
    }
    case "fb_goal": {
      // Pulled into the net the magnet's lying in: it slams into it and stays stuck there through the goal pause.
      const mg = v.pulledAt && h.s.stadium?.balls?.magnet ? h.s.items[h.s.stadium.balls.magnet] : undefined, b = h.s.match?.ball;
      if (mg && mg.loc.k === "ground" && b && Math.hypot(b.x - mg.loc.x, b.y - mg.loc.y) < 6) { v.stuck = { t0: now }; a.play("barrier_clang", 0.6); }
      v.pulledAt = 0;
      break;
    }
    case "fb_ball_plain": if (e.why !== "goal") v.pulledAt = 0; break;
    case "fb_decoy_goal": a.play("crowd_jeer", 0.6); break;
    case "fb_decoy_ruled": {
      // Waved off: the whistle, a red cross over the net, and the men at the corner flag stop dancing and look.
      const sec = h.s.match?.second;
      a.play("whistle", 0.6);
      if (sec) { v.cross = { x: sec.x, y: sec.y, t0: now }; for (const id of sec.men) if (!h.react.has(id)) h.react.set(id, { sheet: "notice", at: now, dur: 1100, face: { x: sec.x, y: sec.y } }); }
      break;
    }
    case "fb_choc_bite": a.play("munch", 0.55); later(700, () => a.play("munch", 0.5)); later(1500, () => a.play("munch", 0.5)); break;
    case "fb_second_end": {
      // (Not when play's stopped: that's a goal at the other end, and the picture belongs to it.)
      if (e.kind === "decoy" && e.why !== "play_stopped") v.puffs.push({ x: e.x, y: e.y, t0: now, c: 0xff7a1a });
      if (e.kind === "chocolate" && e.why === "eaten") {
        // Three of them bring it back up, one after another, where they kneel.
        const near: { p: Actor; d: number }[] = [];
        for (const id in h.s.actors) { const p = h.s.actors[id]; if (!p.fb || !((p.fb.full ?? 0) > h.s.tick)) continue; near.push({ p, d: Math.hypot(p.x - e.x, p.y - e.y) }); }
        near.sort((x, y) => x.d - y.d);
        near.slice(0, 3).forEach((q, i) => later(i * 650, () => { v.sick.set(q.p.id, performance.now()); h.spews.push({ x: q.p.x + Math.cos(q.p.facing) * 0.6, y: q.p.y + Math.sin(q.p.facing) * 0.6, t0: performance.now() }); if (i === 0) a.play("spew", byDist(e.x, e.y, 0.8, 70)); }));
      }
      break;
    }
    case "action_failed": if (e.action?.actor === h.s.stadium?.pc && e.action?.verb === "scheme" && String(e.action?.arg ?? "").startsWith("balls:")) a.play("nope", 0.5); break;
  }
}

/** Does the view draw the match ball just now (so the scene's own plain ball stays off)? */
export function ballsOwnBall(h: BallsHost): boolean {
  const m = h.s.match;
  if (m?.ball.kind) return true;
  const v = VIEWS.get(h);
  return !!v?.stuck && !!m && m.phase === "goal_pause";
}

/** Sat watching while there are two balls on the pitch: the whole width, centred between them. */
export function ballsSeat(h: BallsHost): { span: number; x: number; y: number; edge?: number } | null {
  const m = h.s.match, sec = m?.second;
  if (!m) return null;
  const v = VIEWS.get(h), now = performance.now(), tick = h.s.tick, b = m.ball;
  // Each ball's moment is the payoff: go in on it, so it isn't a dot from the back of the stand.
  if (v?.blast && (v.hold.blast !== undefined || now - v.blast.t0 < 3200)) return { span: 19, x: v.blast.x, y: v.blast.y };
  if (v?.stuck && now - v.stuck.t0 < 3500) return { span: 20, x: b.x, y: b.y };
  if (b.kind === "magnetic" && v && v.pulledAt > 0) return { span: 24, x: b.x, y: b.y };
  // (Sat waiting on the spot, ticking or humming: near enough to see which ball it is.)
  if (b.kind && b.kicked === undefined && Math.hypot(b.vx, b.vy) < 0.5) return { span: 22, x: b.x, y: b.y };
  if (sec) {
    // The feast from the first bite to the last; a decoy all the while it is live (it is the joke, not the match).
    if (sec.kind === "chocolate" && sec.eatFrom !== undefined) return { span: 15, x: sec.x, y: sec.y };
    // (In the net: the picture takes in the net and the corner flag they have run to, to dance.)
    if (sec.kind === "decoy" && sec.goalAt !== undefined) {
      // (Ruled out and the referee's had his say: back to the real ball, which the other lot have to themselves.)
      // (Critic, 5 Dec: the goal itself was missed. So: on the real ball, close, till they've scored.)
      // (280: after the referee's line, 270 ticks, is off: else it is cut at the edge. Sooner if the real ball is
      // already within thirty metres of their goal: one in eleven went in before then, unseen.)
      const gs = Math.sign(sec.x) || 1;
      if (sec.ruled && (tick - (sec.ruledAt ?? 0) > 280 || Math.hypot(b.x + gs * HL, b.y) < 30)) return { span: 28, x: b.x, y: b.y };
      const fy = sec.y >= 0 ? 1 : -1; return { span: 22, x: gs * (HL - 2.5), y: sec.y * 0.5 + fy * 8, edge: HL };
    }
    if (sec.kind === "decoy") return { span: 26, x: sec.x, y: sec.y };
    return { span: 60, x: (b.x + sec.x) / 2, y: (b.y + sec.y) / 2 };
  }
  // (And for a moment after it goes, so the puff it goes in is still in the picture.)
  const q = v?.puffs[v.puffs.length - 1];
  if (q && now - q.t0 < 1600) return { span: 24, x: q.x, y: q.y };
  return null;
}

/** At the chocolate ball: which picture of him to show. `down`: ticks since he went down to it (the drop, then the
 *  gobbling); `up`: ticks left till he is on his feet again; `sick`: seconds since he began to bring it up. */
export function ballsEater(h: object, a: Actor, tick: number): { down: number; up: number; sick: number | null } | null {
  const fb = a.fb, v = VIEWS.get(h);
  if (!fb || !v) return null;
  const eating = fb.intent === "eat", full = (fb.full ?? 0) > tick;
  if (!eating && !full) { if (v.ate.has(a.id)) { v.ate.delete(a.id); v.sick.delete(a.id); } return null; }
  if (!v.ate.has(a.id)) v.ate.set(a.id, tick);
  const s0 = v.sick.get(a.id);
  return { down: tick - v.ate.get(a.id)!, up: eating ? 1e9 : fb.full! - tick, sick: s0 === undefined ? null : (performance.now() - s0) / 1000 };
}

/** Thrown by the blast: how high off the grass he is just now (metres), and whether he is still black from it. */
export function ballsThrown(h: object, id: string): { lift: number; scorch: boolean } | null {
  const v = VIEWS.get(h), t0 = v?.thrown.get(id);
  if (t0 === undefined || !v) return null;
  const t = v.hold.blast !== undefined ? v.hold.blast : (performance.now() - t0) / 1000;
  if (t > 40) { v.thrown.delete(id); return null; }
  const k = t / 0.9;
  return { lift: k < 1 ? 2.6 * 4 * k * (1 - k) : 0, scorch: true };
}

/** QA only: put balls straight in the magazine, and hold a moment still for the camera (or let go, with `{}`). */
export function qaBallsView(h: BallsHost, kinds: AnyKind[], hold?: BallsHold): string {
  if (kinds.length) qaFill(h.w, kinds);
  if (hold) view(h).hold = hold;
  const b = h.s.stadium?.balls;
  return b ? `queue ${b.queue.join(",") || "-"}; hold ${JSON.stringify(view(h).hold)}` : "no ball works";
}
