// The Preparation Centre in the view (WP7; the sim is stadium/prepcentre.ts and football/prep.ts; the static
// machines are three/prepcentre.ts). Here, on the pitch: men on springs bouncing and going up, the celebrations
// posed from the sheets there are (a knee slide, the aeroplane, the corner flag, a shirt over the head, the
// badge kissed, a pile, the routine), the backflip over the boards and the man in the crowd, the VAR strap.
// At the centre: what moves (drawPrepWorks, once the static model's anchors are known), the noises.
import type Phaser from "phaser";
import type { Actor, WorldState } from "../core/types";
import type { World } from "../core/world";
import type { ManMods } from "../football/types";
import { CARD, MACHINE_NAME, plateLabel, prepSpots, type Machine } from "../stadium/prepcentre";
import type { Audio } from "./audio";
import { Pen } from "./ballsView";
import { drawPrepWorks } from "./prepWorks";
import type { Projection } from "./projection";
import type { Paint3D } from "./three/gfx";
import type { Stage3D } from "./three/stage";

export interface PrepHost {
  w: World; s: WorldState; P: Projection; pc: Actor; stage: Stage3D | null;
  add: Phaser.GameObjects.GameObjectFactory; audio: Audio;
  stripLine(mark: string, text: string, ms?: number, tries?: number): void;
}
type G = Phaser.GameObjects.Graphics;
interface View { top: G; prop: G; stage: Stage3D | null; landed: { x: number; y: number; t0: number }[]; var: string | null }
const VIEWS = new WeakMap<object, View>();
function view(h: PrepHost): View {
  let v = VIEWS.get(h);
  const pens = () => ({
    prop: h.stage ? (h.stage.paint({ mode: "up", order: 5.3 }) as unknown as G) : h.add.graphics().setDepth(0.65),
    top: h.stage ? (h.stage.paint({ mode: "up", order: 5.8 }) as unknown as G) : h.add.graphics().setDepth(9.7e6),
  });
  if (!v) { v = { ...pens(), stage: h.stage, landed: [], var: null }; VIEWS.set(h, v); }
  else if (v.stage !== h.stage) { if (!v.stage) { v.prop.destroy(); v.top.destroy(); } Object.assign(v, pens()); v.stage = h.stage; }
  return v;
}

/** What has been done to this footballer by name, if anything. */
export function menOf(s: WorldState, a: Actor): ManMods | undefined {
  const m = s.match;
  return a.fb && m?.mods ? m.mods.team[a.fb.team].men?.[a.id] : undefined;
}
const hashOf = (id: string) => { let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0; return Math.abs(h); };

/** How far above the ground a footballer is drawn for the Preparation Centre's doings (metres), or 0. */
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
  const tick = s.tick, now = performance.now(), walk = (rate = 0.2) => ({ tex: `${key}-walk`, frame: di * 8 + (Math.floor((tick + hashOf(a.id) % 50) * rate) % 8) });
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
  // No 3D world (the fallback): the machines as green slabs with brass tops, and the dial, so there is something there.
  if (!h.stage) {
    const sp = prepSpots(), pg = new Pen(g, null, P);
    for (const mc of sp.machines) { const cx = (mc.x0 + mc.x1) / 2, w32 = (mc.x1 - mc.x0) * 32; pg.at(cx, mc.y1).slab(0, 0, w32, mc.h * 32, 0x1f4d36).box(0, mc.h * 32 - 4, w32, 4, 0xc8a040); for (const wd of mc.windows) pg.at(wd.x, mc.y1).box(0, mc.h * 16, 14, 10, 0xf0e6c8); }
    pg.at(sp.dial.x, sp.dial.y).box(0, 0, 3, 40, 0x1f4d36).dot(0, 48, 14, 0xc8a040).dot(0, 48, 11, 0xf0e6c8);
  }
  // The machines' moving parts (when he's anywhere near, or a cut-away is looking there) and the capsules in the tube.
  { const sp = prepSpots(), pc = h.pc, cine = (h as unknown as { cine?: { focus?: { x: number; y: number } } }).cine;
    const near = (!!pc && Math.hypot(pc.x - sp.dial.x, pc.y - sp.dial.y) < 28) || (!!cine?.focus && Math.hypot(cine.focus.x - sp.dial.x, cine.focus.y - sp.dial.y) < 28);
    if (h.stage) drawPrepWorks(h.s, new Pen(g, g as unknown as Paint3D, P), near); }
  // The capsule's pop at the far end: a puff for a second.
  // At the far end: a puff at the outlet's mouth and the brass capsule dropping out of it onto the floor (it stays a while).
  v.landed = v.landed.filter((q) => now - q.t0 < 6000);
  for (const q of v.landed) {
    const k = Math.min(1, (now - q.t0) / 450), up = 46 * (1 - k * k), pf = (now - q.t0) / 1200;
    if (pf < 1) pen.at(q.x, q.y, 0.3).dot(0, 48 + pf * 26, 7 + pf * 14, 0xf0e6c8, 0.75 * (1 - pf));
    pen.at(q.x, q.y + 0.35, 0.3).box(0, up, 14, 7, 0x15171a).box(0, up + 1, 12, 5, 0xe8cc78).box(0, up + 2, 2, 3, 0xff4a30);
  }
}

const VAR_LEAD: Record<string, string> = { goal: "VAR · CHECKING", penalty: "VAR · CHECKING PENALTY" };
/** Noises, the strap, and the puff at the far end. */
export function prepEvent(h: PrepHost, e: any): void {
  const v = view(h), a = h.audio, s = h.s;
  const near = (x: number, y: number, r = 22) => { const pc = h.pc; return pc ? Math.max(0, 1 - Math.hypot(pc.x - x, pc.y - y) / r) : 0.5; };
  switch (e.type) {
    case "prep_sent": {
      const sp = prepSpots(), mc = sp.machines.find((q) => q.id === e.machine), x = mc ? (mc.x0 + mc.x1) / 2 : 0, vol = near(x, sp.y1, 16);
      const snd: Record<Machine, "press_thump" | "printer_chatter" | "pianola" | "gramophone" | "telex_stamp"> = { press: "press_thump", printer: "printer_chatter", programmer: "pianola", gramophone: "gramophone", telex: "telex_stamp" };
      if (vol > 0) { a.play(snd[e.machine as Machine], 0.4 + vol * 0.5); setTimeout(() => a.play("tube_whoosh", 0.3 + vol * 0.5), 900); }
      // What went, to whom, and when it is in force: every send, the first included.
      h.stripLine("SENT", `${CARD[e.kind]} for ${e.label}. ${e.kind === "var" ? "In force now." : s.match?.phase === "pre" ? "In force from kick-off." : "In force from the next break."}`, 4600);
      break;
    }
    case "prep_landed": a.play("tube_pop", 0.25 + near(e.x, e.y, 14) * 0.6); v.landed.push({ x: e.x, y: e.y, t0: performance.now() }); break;
    case "prep_wasted": h.stripLine("WASTED", `${CARD[e.kind]} for ${e.label}: ${e.why}.`, 4200); break;
    case "fb_spring_leap": { const b = s.actors[e.by]; if (b) a.play("spring_boing", 0.2 + near(b.x, b.y, 30) * 0.6, { minGap: 0.3, rate: 0.85 + Math.random() * 0.3 }); break; }
    case "fb_trampoline": { const b = s.actors[e.by]; if (b) a.play("spring_boing", 0.3 + near(b.x, b.y, 30) * 0.6, { minGap: 0.2, rate: 0.7 }); break; }
    case "fb_orbit": a.play("crowd_ooh", 0.6, { minGap: 2 }); break;
    case "fb_var_start": v.var = VAR_LEAD[e.what] ?? "VAR"; h.stripLine(v.var, e.what === "penalty" ? "Possible penalty" : "Goal", 3600, 99); break;
    case "fb_var_check": h.stripLine("VAR", e.text, 4200, 99); break;
    case "fb_var_end":
      v.var = null;
      h.stripLine(e.given ? "VAR · GOAL STANDS" : e.pen ? "VAR · NO PENALTY" : "VAR · NO GOAL", e.given ? (e.pen ? "Penalty stands." : "The goal stands.") : e.reason ? cap(e.reason) + "." : "", 6500, 99);
      break;
    case "fb_var_gridlock": h.stripLine("VAR GRIDLOCK", "Your complaint and your decoy: VAR can't decide which ball. Nothing is given till the break.", 9000, 99); break;
    case "fb_var_gridlock_end": h.stripLine("VAR · RULED", `${e.given?.[0] ?? 0} given to England, ${e.given?.[1] ?? 0} to them, ${e.struck ?? 0} struck off.`, 7000, 99); break;
  }
  void MACHINE_NAME; void plateLabel;
}
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
