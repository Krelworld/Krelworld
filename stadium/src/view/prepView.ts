// Preparations in the view (the sim is stadium/preparations.ts and football/prep.ts; the things in the rooms are
// built by three/preprooms.ts). Here, on the pitch: men on springs bouncing and going up, the celebrations
// posed from the sheets there are (a knee slide, the aeroplane, the corner flag, a shirt over the head, the
// badge kissed, a pile, the routine), the backflip over the boards and the man in the crowd, the VAR strap.
// In the rooms: what shows that a thing has been set off (the card pinned up, the tape in and turning, the boots
// on their springs, the programme gone from its clip, the flag up over a telex key), and the noises.
import type Phaser from "phaser";
import type { Actor, WorldState } from "../core/types";
import type { World } from "../core/world";
import type { ManMods, MatchState } from "../football/types";
import { HW } from "../football/config";
import { VAR_MONITOR } from "../football/authority";
import { CARD, DONE_WORD, prepCurrent, prepFixtures, type Fixture, type Source } from "../stadium/preparations";
import type { Audio } from "./audio";
import { Pen } from "./ballsView";
import type { Projection } from "./projection";
import type { Paint3D } from "./three/gfx";
import type { Stage3D } from "./three/stage";
import { FORMATION, KIND_COL, PR, PR_DIM } from "./three/preprooms";

export interface PrepHost {
  w: World; s: WorldState; P: Projection; pc: Actor; stage: Stage3D | null;
  add: Phaser.GameObjects.GameObjectFactory; audio: Audio;
  stripLine(mark: string, text: string, ms?: number, tries?: number): void;
}
type G = Phaser.GameObjects.Graphics;
/** `look`: VAR's look at a body (where its two lines go; when it began and ended, in ticks). `sign`: the referee
 *  drawing the screen in the air. */
interface View { top: G; prop: G; lines: G; stage: Stage3D | null; var: string | null; look: { x1: number; x2: number; y: number; t0: number; end: number | null } | null; sign: { by: string; t: number } | null }
const VIEWS = new WeakMap<object, View>();
function view(h: PrepHost): View {
  let v = VIEWS.get(h);
  const pens = () => ({
    prop: h.stage ? (h.stage.paint({ mode: "up", order: 5.3 }) as unknown as G) : h.add.graphics().setDepth(0.65),
    top: h.stage ? (h.stage.paint({ mode: "up", order: 5.8 }) as unknown as G) : h.add.graphics().setDepth(9.7e6),
    // (VAR's lines: over everything on the grass, the body included, the way television draws them.)
    lines: h.stage ? (h.stage.paint({ mode: "flat", order: 5.85, always: true }) as unknown as G) : h.add.graphics().setDepth(0.66),
  });
  if (!v) { v = { ...pens(), stage: h.stage, var: null, look: null, sign: null }; VIEWS.set(h, v); }
  else if (v.stage !== h.stage) { if (!v.stage) { v.prop.destroy(); v.top.destroy(); v.lines.destroy(); } Object.assign(v, pens()); v.stage = h.stage; }
  return v;
}

/** What has been done to this footballer by name, if anything. */
export function menOf(s: WorldState, a: Actor): ManMods | undefined {
  const m = s.match;
  return a.fb && m?.mods ? m.mods.team[a.fb.team].men?.[a.id] : undefined;
}
const hashOf = (id: string) => { let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0; return Math.abs(h); };

/** How far above the ground a footballer is drawn for what has been done to him (metres), or 0. */
export function prepLift(s: WorldState, a: Actor): number {
  const fb = a.fb;
  if (!fb) return 0;
  const tick = s.tick, l = fb.leap;
  if (l && l.until > tick) { const k = (tick - l.from) / Math.max(1, l.until - l.from); return l.h * 4 * k * (1 - k); }
  // On springs: a hop in every stride.
  if (menOf(s, a)?.spring && fb.status === "playing" && Math.hypot(a.vx, a.vy) > 1.2 && fb.stunUntil <= tick) {
    const ph = (tick + (hashOf(a.id) % 40)) * 0.32;
    return 0.32 * Math.abs(Math.sin(ph));
  }
  // A celebration starts with a jump, arms or no arms (the first half-second).
  if (fb.partyKind && fb.partyKind !== "routine" && fb.partyKind !== "pile" && (fb.partyUntil ?? 0) > tick) {
    const since = tick - ((fb.partyNext ?? 0) - 18 * 60);
    if (since >= 0 && since < 32) return 0.55 * Math.sin((since / 32) * Math.PI);
  }
  // The routine: a hop on the beat.
  if (fb.partyKind === "routine" && (fb.partyUntil ?? 0) > tick) return Math.floor(tick / 18) % 2 ? 0.12 : 0;
  if (fb.partyKind === "flag" && (fb.partyUntil ?? 0) > tick && Math.hypot((fb.partyX ?? a.x) - a.x, (fb.partyY ?? a.y) - a.y) < 1.5) return 0.2 * Math.abs(Math.sin(tick * 0.25));
  return 0;
}

/** How to draw a footballer who is celebrating, in the air, or in the crowd. Null: as usual. */
export interface Pose { tex: string; frame: number; angle?: number; crop?: number; overlay?: "shirt" }
export function prepPose(s: WorldState, a: Actor, key: string, di: number, frames: (k: string) => number, has: (sheet: string) => boolean): Pose | null {
  const fb = a.fb;
  if (!fb) return null;
  const tick = s.tick, now = performance.now(), walk = (rate = 0.2) => (has("walk") ? { tex: `${key}-walk`, frame: di * 8 + (Math.floor((tick + hashOf(a.id) % 50) * rate) % 8) } : { tex: `${key}-rot`, frame: di });
  const l = fb.leap;
  if (l && l.until > tick) {
    const k = (tick - l.from) / Math.max(1, l.until - l.from), side = Math.cos(a.facing) >= 0 ? 1 : -1;
    // A backflip all the way round; a man going to land on his face tips forward; otherwise legs apart, leaning in.
    const angle = l.flip ? -side * 360 * k : l.fall ? side * 70 * Math.max(0, k - 0.35) : side * -8;
    return { ...walk(0), frame: di * 8 + 2, angle };
  }
  if ((fb.orbitUntil ?? 0) > tick) {
    // In the crowd, being passed about over their heads.
    return { tex: `${key}-rot`, frame: Math.floor(now / 700) % 2 ? 0 : 4, angle: 90 + Math.sin(now / 320) * 25 };
  }
  if (!fb.partyKind || (fb.partyUntil ?? 0) <= tick) return null;
  const at = Math.hypot((fb.partyX ?? a.x) - a.x, (fb.partyY ?? a.y) - a.y) < 1;
  switch (fb.partyKind) {
    case "slide": return { tex: `${key}-rot`, frame: di, angle: (Math.cos(a.facing) >= 0 ? -1 : 1) * 14, crop: 46 };
    case "plane": return { ...walk(0.24), angle: Math.sin(now / 260) * 24 };
    case "flag": return at ? { tex: `${key}-rot`, frame: 0, angle: Math.sin(now / 140) * 10 } : walk(0.24);
    case "shirt": return { ...walk(0.24), overlay: "shirt" };
    case "kiss": return { tex: `${key}-rot`, frame: 0, angle: Math.sin(now / 200) * 4 };
    case "pile":
      // Down on top of him: lying, a little higher each.
      if (at && has("fall")) { const n = frames(`${key}-fall`); return { tex: `${key}-fall`, frame: di * n + n - 1 }; }
      return walk(0.24);
    case "routine": {
      // In step: all of them turn on the beat, lean on the off-beat.
      const beat = Math.floor(tick / 36) % 4, d = [1, 7, 3, 5][beat];
      return at ? { tex: `${key}-rot`, frame: d, angle: (beat % 2 ? 1 : -1) * 12 } : walk(0.24);
    }
  }
  return null;
}

/** Over the top of the people: a shirt pulled over a man's head (his kit colour, where his head should be). */
export function drawPrep(h: PrepHost): void {
  const v = view(h), m = h.s.match;
  const g = v.prop.clear(), tg = v.top.clear();
  if (!m) return;
  const P = h.P, tick = h.s.tick, now = performance.now();
  const p3 = h.stage ? (tg as unknown as Paint3D) : null;
  const pen = new Pen(tg, p3, P);
  void g;
  drawVar(h, v, m, pen);
  for (const t of [0, 1] as const) {
    const col = m.teams[t].colour;
    for (const id of m.teams[t].squad) {
      const a = h.s.actors[id], fb = a?.fb;
      if (!fb || fb.status !== "playing") continue;
      if (fb.partyKind === "shirt" && (fb.partyUntil ?? 0) > tick) {
        // The shirt over his head: a tube of kit where the face was, the hem flapping.
        const z = prepLift(h.s, a) * 32;
        pen.at(a.x, a.y, 0.2).box(0, 44 + z, 13, 15, 0x15171a).box(0, 45 + z, 11, 13, col).box(0, 45 + z + Math.sin(now / 90) * 1.5, 12, 2, col);
      }
      // A shadow stays on the grass under a man in the air (so the height reads).
      const l = fb.leap;
      if (l && l.until > tick) { const k = (tick - l.from) / Math.max(1, l.until - l.from), hgt = l.h * 4 * k * (1 - k); pen.at(a.x, a.y, 0.02).flat(0.03); pen.pool(a.x, a.y, Math.max(0.35, 0.8 - hgt * 0.06), Math.max(0.2, 0.45 - hgt * 0.03), 0x000000, 0.28); }
    }
  }
  // The things in the rooms: what shows they've been set off (and, with no 3D world, the things themselves).
  { const pc = h.pc, cine = (h as unknown as { cine?: { focus?: { x: number; y: number } } }).cine;
    if ((!!pc && pc.y < -36) || (!!cine?.focus && cine.focus.y < -36)) drawFixtures(h, new Pen(g, h.stage ? (g as unknown as Paint3D) : null, P), !h.stage); }
}

/** VAR's look at a man done to death (football/authority.ts conductReview), as television would do it: the two lines
 *  drawn across the pitch straight through the body; the pitchside monitor by the halfway line, with the body on it
 *  while VAR looks; the referee drawing the screen in the air before the verdict. The verdict is VAR's and waits on
 *  none of this. (Fun audit, 5 Dec: "one still picture of a blood pool for eleven seconds".) */
function drawVar(h: PrepHost, v: View, m: MatchState, pen: Pen): void {
  const P = h.P, s = h.s, tick = s.tick, g = v.lines.clear(), look = v.look, mon = VAR_MONITOR;
  // The monitor: a hooded screen on a post at the touchline, there all match; the body on it while VAR looks.
  const on = !!m.conduct && !!look;
  pen.at(mon.x, mon.y, 0.1).box(0, 0, 3, 36, 0x2a2d33).box(0, 33, 32, 22, 0x2a2d33).box(0, 35, 28, 17, on ? 0x3f7d36 : 0x1c2c44).box(0, 55, 34, 3, 0x1a1c20);
  if (on) pen.dot(-3, 42, 3.4, 0x7e0d10).dot(-1, 44, 1.6, 0xd9c7a0).box(-4, 35, 1.2, 17, 0xff2a2a).box(2, 35, 1.2, 17, 0x3a8dff);
  // The lines: from the far touchline to the near one, the red through the body, the blue a stride off it.
  if (look) {
    const since = tick - look.t0, gone = look.end === null ? 0 : tick - look.end;
    if (gone > 260) v.look = null;
    else if (since >= 50) {
      const grow = Math.min(1, (since - 50) / 40), a = gone > 200 ? 1 - (gone - 200) / 60 : 1, y0 = -HW, y1 = -HW + 2 * HW * grow;
      const pt = (x: number, y: number) => ({ x: P.sx(x, y), y: P.sy(x, y) });
      const strip = (x: number, hw: number, col: number, al: number) => g.fillStyle(col, al).fillPoints([pt(x - hw, y0), pt(x + hw, y0), pt(x + hw, y1), pt(x - hw, y1)] as Phaser.Math.Vector2[], true);
      strip(look.x2, 0.28, 0x3a8dff, 0.2 * a); strip(look.x2, 0.07, 0x7ab4ff, 0.95 * a);
      strip(look.x1, 0.28, 0xff2a2a, 0.2 * a); strip(look.x1, 0.07, 0xff6a5a, 0.95 * a);
      // (The man the lines are about, ringed, the way they ring a striker's boot.)
      if (grow >= 1) g.lineStyle(0.09 * P.S, 0xffffff, 0.75 * a).strokeEllipse(P.sx(look.x1, look.y), P.sy(look.x1, look.y), 2.2 * P.S, 2.2 * P.S * P.K);
    }
  }
  // The referee drawing the screen in the air, as they do on television: both forefingers from the top middle, out,
  // down, and in to meet at the bottom; held a moment, and gone.
  const sg = v.sign, ref = sg ? s.actors[sg.by] : undefined;
  if (sg && (!ref || tick - sg.t > 175)) v.sign = null;
  else if (sg && ref) {
    const T = 54, B = 30, W = 25, k = Math.max(0, Math.min(1, (tick - sg.t - 15) / 75)), a = tick - sg.t > 145 ? Math.max(0, 1 - (tick - sg.t - 145) / 30) : 1;
    pen.at(ref.x, ref.y, 0.35);
    for (const sd of [-1, 1]) {
      const c: [number, number][] = [[0, T], [sd * W, T], [sd * W, B], [0, B]], len = [W, T - B, W], tot = W * 2 + T - B;
      let left = k * tot, tip = c[0];
      for (let i = 0; i < 3 && left > 0; i++) {
        const f = Math.min(1, left / len[i]), [x0, u0] = c[i], x1 = x0 + (c[i + 1][0] - x0) * f, u1 = u0 + (c[i + 1][1] - u0) * f;
        pen.line(x0, u0, x1, u1, 6, 0xffffff, 0.22 * a).line(x0, u0, x1, u1, 2.2, 0xffffff, 0.95 * a);
        tip = [x1, u1]; left -= len[i];
      }
      // (His arms out to his fingertips while he draws it: without them it was a box round his head.)
      if (k < 1) pen.line(sd * 6, 38, tip[0], tip[1], 3.6, 0x15171a).dot(tip[0], tip[1], 2.2, 0xd9b08a);
    }
  }
}

// ------------------------------------------------------------------ the rooms

const U = 32;
/** A patch on a south-looking face at depth y, from x0 to x1 and z0 to z1 (metres): in narrow strips, each stood at
 *  its own place along the wall, so it lies along the wall whatever way the camera is turned. */
function face(pen: Pen, x0: number, x1: number, y: number, z0: number, z1: number, col: number, a = 1, bias = 0.12): void {
  const n = Math.max(1, Math.ceil((x1 - x0) / 0.16)), dw = (x1 - x0) / n;
  for (let i = 0; i < n; i++) pen.at(x0 + dw * (i + 0.5), y, bias).box(0, z0 * U, dw * U + 0.8, (z1 - z0) * U, col, a);
}
const spot = (pen: Pen, x: number, y: number, z: number, r: number, col: number, a = 1, bias = 0.16) => { pen.at(x, y, bias).dot(0, z * U, r, col, a); };

function drawFixtures(h: PrepHost, pen: Pen, flat2d: boolean): void {
  const w = h.w, now = performance.now();
  if (!h.s.stadium?.prep) return;
  for (const f of prepFixtures()) {
    if (flat2d) slab(pen, f);
    if (f.source === "board") {
      const B = PR_DIM.board, cur = prepCurrent(w, "board", f.team!);
      if (!cur) continue;
      // Its place in the tray is empty, and it is up at the top with a pin through it.
      const s = f.slots.find((q) => q.kind === cur.kind)!;
      face(pen, s.x - B.cardW / 2, s.x + B.cardW / 2, f.y, B.trayZ + 0.02, B.trayZ + B.cardH + 0.01, PR.corkDark);
      face(pen, s.x - B.cardW / 2 + 0.03, s.x + B.cardW / 2 - 0.03, f.y, B.trayZ + 0.05, B.trayZ + B.cardH - 0.02, PR.cork, 1, 0.13);
      const x0 = f.x - B.pinW / 2, x1 = f.x + B.pinW / 2, z0 = B.pinZ, z1 = B.pinZ + B.pinH, kc = KIND_COL[cur.kind];
      face(pen, x0 - 0.02, x1 + 0.02, f.y, z0 - 0.02, z1 + 0.02, PR.ink, 1, 0.13);
      face(pen, x0, x1, f.y, z0, z1, PR.paper, 1, 0.14);
      face(pen, x0, x1, f.y, z1 - 0.16, z1, kc, 1, 0.15);
      face(pen, x0 + 0.06, x1 - 0.06, f.y, z0 + 0.05, z1 - 0.2, PR.grass, 1, 0.15);
      for (const [u, v] of FORMATION[cur.kind]) spot(pen, x0 + 0.09 + u * (B.pinW - 0.18), f.y, z0 + 0.08 + (1 - v) * (B.pinH - 0.31), 1.5, cur.kind === "keeper" ? PR.ink : 0xffffff, 1, 0.17);
      spot(pen, f.x, f.y, z1 - 0.03, 2.6, PR.pin, 1, 0.19); spot(pen, f.x - 0.01, f.y, z1 - 0.02, 1, 0xffb0a0, 1, 0.2);
    } else if (f.source === "tape") {
      const T = PR_DIM.tape, cur = prepCurrent(w, "tape", f.team!), hT = f.h!;
      if (!cur) continue;
      // Its cradle is empty; it is in the deck, the reels going round, the lamp lit.
      const s = f.slots.find((q) => q.kind === cur.kind)!, ty = f.y1! - T.tapeIn + 0.01;
      face(pen, s.x - T.tapeW / 2 - 0.01, s.x + T.tapeW / 2 + 0.01, ty, hT + 0.05, hT + 0.05 + T.tapeH, 0x3a3d44, 1, 0.06);
      face(pen, s.x - T.tapeW / 2 + 0.03, s.x + T.tapeW / 2 - 0.03, ty, hT + 0.07, hT + T.tapeH + 0.02, 0x1c1d20, 1, 0.07);
      const dy = f.y0! + T.deckIn + 0.01, wz = hT + T.winZ;
      face(pen, f.x - T.winW / 2, f.x + T.winW / 2, dy, wz, wz + T.winH, KIND_COL[cur.kind], 1, 0.06);
      for (const d of [-0.11, 0.11]) {
        spot(pen, f.x + d, dy, wz + T.winH / 2, 2.4, PR.paper, 1, 0.08); spot(pen, f.x + d, dy, wz + T.winH / 2, 1, PR.ink, 1, 0.09);
        const t = now / 260 + d * 20; spot(pen, f.x + d + Math.cos(t) * 0.045, dy, wz + T.winH / 2 + Math.sin(t) * 0.045, 0.8, PR.ink, 1, 0.1);
      }
      spot(pen, f.x + T.deckW / 2 - 0.1, dy, hT + T.deckH - 0.08, 2, PR.lampOn, 0.75 + 0.25 * Math.sin(now / 200), 0.08);
    } else if (f.source === "rack") {
      const R = PR_DIM.rack, sprung = prepCurrent(w, "boots", f.team!), given = prepCurrent(w, "card", f.team!), x0 = f.x - f.w / 2, y = f.y1! - 0.04;
      // The top shelf's boots: stood on the shelf, or up on their springs and nodding; a slip in each once they have the programme.
      for (let i = 0; i < 3; i++) for (const d of [0, 0.13]) {
        const bx = x0 + 0.25 + i * 0.34 + d, up = sprung ? 0.2 + 0.035 * Math.sin(now / 170 + i * 1.3 + d * 9) : 0, col = i % 2 ? PR.boot : PR.bootAlt;
        if (sprung) { const n = 4; pen.at(bx, y, 0.1); for (let k = 0; k < n; k++) pen.line((k % 2 ? 1.6 : -1.6), (R.topZ + (up * k) / n) * U, (k % 2 ? -1.6 : 1.6), (R.topZ + (up * (k + 1)) / n) * U, 1, PR.spring); }
        face(pen, bx - 0.05, bx + 0.05, y, R.topZ + up, R.topZ + up + 0.2, col, 1, 0.12);
        if (given) face(pen, bx - 0.03, bx + 0.03, y, R.topZ + up + 0.2, R.topZ + up + 0.3, PR.paper, 1, 0.13);
      }
      // The programme on its clip, until it has been handed out.
      const cx = f.slots[1].x;
      if (!given) {
        face(pen, cx - R.cardW / 2, cx + R.cardW / 2, f.y1!, R.cardZ, R.cardZ + R.cardH, PR.paper, 1, 0.13);
        face(pen, cx - R.cardW / 2, cx + R.cardW / 2, f.y1!, R.cardZ + R.cardH - 0.1, R.cardZ + R.cardH, 0xe0a020, 1, 0.14);
        for (const [dx, dz, c] of [[-0.1, 0.1, 0xc8281e], [0.06, 0.2, 0x2f6ab0], [-0.02, 0.28, 0x3a9a5a], [0.11, 0.07, 0xe58fb8]]) spot(pen, cx + dx, f.y1!, R.cardZ + dz, 1.5, c, 1, 0.16);
      }
    } else {
      // The telex: a lamp lit and a red flag up over the key of the side complained about.
      const T = PR_DIM.telex;
      for (const s of f.slots) {
        if (!prepCurrent(w, "telex", s.team)) continue;
        const y = f.y0! + 0.07;
        spot(pen, s.x, y, T.lampZ, 3, PR.lampRed, 0.7 + 0.3 * Math.sin(now / 150), 0.1);
        face(pen, s.x - 0.015, s.x + 0.015, y, T.panelZ, T.flagZ + 0.22, PR.steel, 1, 0.1);
        face(pen, s.x + 0.015, s.x + 0.3, y, T.flagZ + 0.04, T.flagZ + 0.22, PR.pin, 1, 0.1);
      }
    }
  }
}
/** With no 3D world: each thing as a plain block in its colours, so there is something there to stand at. */
function slab(pen: Pen, f: Fixture): void {
  if (f.source === "board") {
    const B = PR_DIM.board;
    pen.at(f.x, f.y).slab(0, B.z0 * U, f.w * U, (B.z1 - B.z0) * U, PR.cork);
    for (const s of f.slots) pen.at(s.x, f.y).box(0, B.trayZ * U, B.cardW * U, B.cardH * U, PR.paper).box(0, (B.trayZ + B.cardH) * U - 6, B.cardW * U, 6, KIND_COL[s.kind]);
  } else if (f.source === "tape") {
    const T = PR_DIM.tape;
    pen.at(f.x, f.y1!).slab(0, 0, f.w * U, f.h! * U, PR.table).box(0, f.h! * U, T.deckW * U, T.deckH * U, PR.deck);
    for (const s of f.slots) pen.at(s.x, f.y1!).box(0, f.h! * U, T.tapeW * U, T.tapeH * U, KIND_COL[s.kind]);
  } else if (f.source === "rack") {
    const R = PR_DIM.rack;
    pen.at(f.x, f.y1!).slab(0, 0, f.w * U, f.h! * U, PR.rack);
    for (const z of [...R.shelves, R.topZ]) pen.at(f.x - (f.w - R.bootsW) / 2, f.y1!).box(0, z * U - 2, R.bootsW * U, 2, PR.shelf);
    pen.at(f.slots[1].x, f.y1!).box(0, 1.15 * U, (f.w - R.bootsW - 0.12) * U, 0.9 * U, PR.cork);
  } else {
    const T = PR_DIM.telex;
    pen.at(f.x, f.y1!).slab(0, 0, f.w * U, T.deskZ * U, PR.telex).slab(0, (T.deskZ + 0.3) * U, f.w * U, (T.panelZ - T.deskZ - 0.3) * U, PR.telexDark);
    f.slots.forEach((s, i) => pen.at(s.x, f.y1!).box(0, T.keyZ * U, T.keyW * U, T.keyH * U, i ? 0xa8222e : 0xf4f4f4));
  }
}

const VAR_LEAD: Record<string, string> = { goal: "VAR · CHECKING", penalty: "VAR · CHECKING PENALTY", conduct: "VAR · CHECKING" };
/** Noises, the strap, and the puff at the far end. */
export function prepEvent(h: PrepHost, e: any): void {
  const v = view(h), a = h.audio, s = h.s;
  const near = (x: number, y: number, r = 22) => { const pc = h.pc; return pc ? Math.max(0, 1 - Math.hypot(pc.x - x, pc.y - y) / r) : 0.5; };
  switch (e.type) {
    case "prep_sent": {
      // What was done, for whom; the first time today, when it takes hold.
      const src = e.source as Source, vol = 0.9;
      if (src === "tape") a.play("gramophone", vol); else if (src === "boots") a.play("spring_boing", vol, { rate: 0.8 }); else if (src === "telex") a.play("telex_stamp", vol); else a.blip("note");
      const what = src === "boots" ? `${e.label}'s boots.` : src === "card" ? `The celebration programme, to ${e.label}.` : src === "telex" ? `A VAR complaint about ${e.label}.` : `${CARD[e.kind]}, for ${e.label}.`;
      // (A moment later: before kick-off the chain's own strap is set in the same instant, and says less.)
      setTimeout(() => h.stripLine(DONE_WORD[src], `${what}${e.first ? ` ${e.when}` : ""}`, e.first ? 5200 : 3600), 120);
      break;
    }
    case "prep_off": h.stripLine("TORN DOWN", `${CARD[e.kind]}: it has cost ${e.label} a goal. Their manager rips it off the board.`, 4600); break;
    case "prep_wasted": h.stripLine("WASTED", `${CARD[e.kind]} for ${e.label}: ${e.why}.`, 4200); break;
    case "fb_spring_leap": { const b = s.actors[e.by]; if (b) a.play("spring_boing", 0.2 + near(b.x, b.y, 30) * 0.6, { minGap: 0.3, rate: 0.85 + Math.random() * 0.3 }); break; }
    case "fb_trampoline": { const b = s.actors[e.by]; if (b) a.play("spring_boing", 0.3 + near(b.x, b.y, 30) * 0.6, { minGap: 0.2, rate: 0.7 }); break; }
    case "fb_orbit": a.play("crowd_ooh", 0.6, { minGap: 2 }); break;
    case "fb_var_sign": if (typeof e.by === "string") v.sign = { by: e.by, t: s.tick }; break;
    case "fb_var_start": v.var = VAR_LEAD[e.what] ?? "VAR";
      if (e.what === "conduct") {
        // Where the lines go: through the body (where it fell, if the man has since been moved), and through the man
        // who did it if he is a stride or two off, else a stride off.
        const on = typeof e.on === "string" ? s.actors[e.on] : undefined, by = typeof e.by === "string" ? s.actors[e.by] : undefined;
        const here = !!on && Math.hypot(on.x - e.x, on.y - e.y) < 8, x1 = here ? on!.x : e.x, d = by ? by.x - x1 : 0;
        v.look = { x1, x2: Math.abs(d) > 0.4 && Math.abs(d) < 4 ? by!.x : x1 + (x1 > 0 ? -0.7 : 0.7), y: here ? on!.y : e.y, t0: s.tick, end: null };
      } h.stripLine(v.var, e.what === "penalty" ? "Possible penalty" : e.what === "conduct" ? "What happened to the man on the floor" : "Goal", 3600, 99); break;
    case "fb_var_check": h.stripLine("VAR", e.text, 4200, 99); break;
    case "fb_var_end":
      v.var = null;
      if (e.conduct && v.look) v.look.end = s.tick;
      // (The VAR officials murdered by an England man: nobody to decide it, so it went England's way. Owner, 4 Dec.)
      if (e.raid) { h.stripLine("VAR · NO LONGER AVAILABLE", `The VAR officials are dead. ${e.team === 0 ? (e.given ? (e.pen ? "Penalty stands." : "Goal stands.") : "Play on.") : e.pen ? "No penalty." : e.given === false && !e.conduct ? "No goal." : "Play on."}`, 7000, 99); break; }
      // (A man done to death: no law against it. Owner, 3 Dec.)
      if (e.conduct) { h.stripLine("VAR · PLAY ON", `${cap(e.reason ?? "no specific law against this")}. Play continues.`, 6500, 99); break; }
      h.stripLine(e.given ? "VAR · GOAL STANDS" : e.pen ? "VAR · NO PENALTY" : "VAR · NO GOAL", e.given ? (e.pen ? "Penalty stands." : "The goal stands.") : e.reason ? cap(e.reason) + "." : "", 6500, 99);
      break;
    case "fb_var_gridlock": h.stripLine("VAR GRIDLOCK", "Your complaint and your decoy: VAR can't decide which ball. Nothing is given till the break.", 9000, 99); break;
    case "fb_var_gridlock_end": h.stripLine("VAR · RULED", `${e.given?.[0] ?? 0} given to England, ${e.given?.[1] ?? 0} to them, ${e.struck ?? 0} struck off.`, 7000, 99); break;
  }
}
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
