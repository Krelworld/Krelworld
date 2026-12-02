// SPECIAL DELIVERY: official experimental balls, and the machine that gets them onto the pitch.
//
// In the top corner of the pub yard, beside the hydration plant, a red vending machine sells four balls and a
// feeder takes them: put one in, pull the lever, and a bucket lift carries it up a tower and a chain drags it
// along an overhead cage run over the plaza and the outer wall into the ground, to a magazine by a spring
// launcher on the south verge. At the next kick-off, goal kick or corner the launcher flings the next ball
// onto the pitch, wherever Grozz is and whatever he is wearing. What each ball does is the football's own
// business (football/special.ts); this file is the shop, the machine, the queue and the release.
//
//   BALL        what it is                    doorway (matchfx)
//   exploding   the official ball, altered    specialBall: goes off at its first kick
//   magnetic    the official ball, altered    specialBall + pull: kicked, it flies to the magnet
//   decoy       a second ball                 secondBall: their outfield play with it; goals don't count
//   chocolate   a second ball                 secondBall: their outfield stop and eat it
//
// Only the official ball scores; after every special ball the match is one ball and one score again
// (`ballsClean`). Game build only (`PACE.calm`): the short test day has no ball works.
//
// Events (the view and the tests read these):
//   ball_bought   { kind, by, item }                     bought at the machine
//   ball_loaded   { kind, at, n }                        into the feeder (at "feeder") or down the hatch ("hatch"); n in the hopper
//   ball_unloaded { kind }                               taken back out of the feeder
//   ball_sent     { kinds, t1 }                          the lever: everything in the hopper sets off, arriving at t1
//   ball_queued   { kind, n }                            arrived in the pitch-side magazine; n now in it
//   ball_turned   { next }                               the magazine turned: `next` is the head now
//   ball_fired    { kind, fx, fy, tx, ty, t1, restart, first }   the launcher fires; lands at (tx, ty) at t1
//   magnet_set    { x, y, end }                          the magnet put down (end: 1 or -1 for a net, 0 elsewhere)
// From the football (football/special.ts):
//   fb_ball_in { kind, x, y, second, team }, fb_ball_exploded { x, y, by, team, r, thrown, out },
//   fb_ball_pulled { x, y, tx, ty }, fb_ball_plain { was, why }, fb_decoy_shot { by },
//   fb_decoy_goal { team, by, x, y }, fb_decoy_ruled { official }, fb_choc_bite { n },
//   fb_second_end { kind, why, x, y }
import type { World } from "../core/world";
import type { Actor, Id, Item } from "../core/types";
import type { BallKind, SecondKind } from "../football/types";
import { BALLWORKS, VENUE } from "./layout";

export type AnyKind = BallKind | SecondKind;
export interface BallsState {
  /** In the yard feeder, lever not pulled. */
  hopper: AnyKind[];
  /** On the run (from the yard) or down the hatch: arrives in the magazine at t1. */
  transit: { kind: AnyKind; t0: number; t1: number; from: "yard" | "hatch" }[];
  /** The pitch-side magazine, next first. */
  queue: AnyKind[];
  /** Fired: in the air from the launcher to (tx, ty), landing at t1. */
  flight?: { kind: AnyKind; t0: number; t1: number; tx: number; ty: number };
  /** On the pitch now, since `from`; `cause` is its chain. */
  live?: { kind: AnyKind; from: number; cause: number };
  /** The tick the launcher will try to fire (a restart it may fire at). */
  wantAt?: number;
  /** Nothing fires before this tick (twenty seconds after the last ball ended). */
  coolUntil: number;
  /** Balls that have been on the pitch and ended. */
  used: number;
  /** The one magnet's item id, once bought. */
  magnet?: Id;
  /** The tick each kind was last fired. */
  fired: Partial<Record<AnyKind, number>>;
  /** The tick the lever was last pulled (the view drops it for a moment). */
  leverAt?: number;
  /** Where exploding balls went off: a scorch mark for the rest of the match. */
  scorch?: { x: number; y: number }[];
}

/** The four balls, in window order. */
export const BALLS: { kind: AnyKind; def: string; name: string; price: number; second: boolean }[] = [
  { kind: "exploding", def: "ball_exploding", name: "exploding", price: 75, second: false },
  { kind: "magnetic", def: "ball_magnetic", name: "magnetic", price: 95, second: false },
  { kind: "decoy", def: "ball_decoy", name: "decoy", price: 50, second: true },
  { kind: "chocolate", def: "ball_chocolate", name: "chocolate", price: 60, second: true },
];

type P = { x: number; y: number };
const mx = (x: number) => (VENUE.id === "sf" ? -x : x);
const m2 = (p: P): P => ({ x: mx(p.x), y: p.y });

/** Where the works' parts are at this ground (mirrored for the semi-final, as plantSpots is). */
export function ballSpots() {
  const B = BALLWORKS, flip = VENUE.id === "sf";
  const rect = (r: { x0: number; y0: number; x1: number; y1: number; h: number }) => ({ x0: Math.min(mx(r.x0), mx(r.x1)), x1: Math.max(mx(r.x0), mx(r.x1)), y0: r.y0, y1: r.y1, h: r.h });
  return {
    flip,
    /** The vending machine (faces south), and each window with the spot to stand at it. */
    vend: rect(B.vend),
    windows: BALLS.map((b) => ({ kind: b.kind, x: mx(B.windows[b.kind]), y: B.vend.y1, stand: { x: mx(B.windows[b.kind]), y: B.windowY } })),
    feeder: rect(B.feeder),
    mouth: m2(B.mouth), lever: m2(B.lever), feedStand: m2(B.feedStand),
    lift: { x: mx(B.lift.x), y: B.lift.y, h: B.lift.h },
    /** The overhead run, [x, y, height], from the top of the lift to the launcher's cup. */
    run: B.run.map(([x, y, z]) => [mx(x), y, z] as [number, number, number]),
    hatch: m2(B.hatch), hatchStand: m2(B.hatchStand),
    launcher: { x: mx(B.launcher.x), y: B.launcher.y, w: B.launcher.w, d: B.launcher.d },
    /** Where a magnet lies in each net. */
    nets: [{ x: -37.2, y: 0, end: -1 }, { x: 37.2, y: 0, end: 1 }],
  };
}

export interface BallsView {
  on: boolean;
  /** The window he's stood at, if any. */
  window: AnyKind | null;
  hopper: AnyKind[];
  /** Each ball on its way, k 0..1 along the run (from the yard) or down the hatch. */
  transit: { kind: AnyKind; k: number; from: "yard" | "hatch" }[];
  queue: AnyKind[];
  /** Down for a moment after it's pulled. */
  lever: boolean;
  flight: { kind: AnyKind; x: number; y: number; z: number } | null;
  magnet: { x: number; y: number; carried: boolean; pulling: boolean } | null;
  scorch: { x: number; y: number }[];
}

/** The window he's stood at (the nearest within 1.7 m, in front of the machine), if any. */
export function windowAt(pc: Actor): AnyKind | null {
  const sp = ballSpots();
  if (pc.seated || pc.hiddenIn || pc.y < sp.vend.y1 - 0.1 || pc.x < sp.vend.x0 - 0.5 || pc.x > sp.vend.x1 + 0.5) return null;
  let best: AnyKind | null = null, bd = 1.7;
  for (const wdw of sp.windows) { const d = Math.hypot(pc.x - wdw.stand.x, pc.y - wdw.stand.y); if (d < bd) { bd = d; best = wdw.kind; } }
  return best;
}

/** The works as the view needs them. Null with no ball works (the short test day). */
export function ballsView(w: World): BallsView | null {
  const s = w.state, st = s.stadium, b = st?.balls;
  if (!st || !b) return null;
  const tick = s.tick, pc = s.actors[st.pc];
  const fl = b.flight;
  let flight: BallsView["flight"] = null;
  if (fl) {
    const sp = ballSpots(), k = Math.max(0, Math.min(1, (tick - fl.t0) / Math.max(1, fl.t1 - fl.t0)));
    const fx = sp.launcher.x, fy = sp.launcher.y;
    flight = { kind: fl.kind, x: fx + (fl.tx - fx) * k, y: fy + (fl.ty - fy) * k, z: 1.9 * (1 - k) + 4 * 7 * k * (1 - k) };
  }
  let magnet: BallsView["magnet"] = null;
  const mg = b.magnet ? s.items[b.magnet] : undefined;
  if (mg) {
    const l = mg.loc, holder = l.k === "hand" || l.k === "pocket" ? s.actors[l.a] : undefined;
    const at = l.k === "ground" ? { x: l.x, y: l.y } : holder ? { x: holder.x, y: holder.y } : null;
    if (at) magnet = { ...at, carried: !!holder, pulling: !!s.match?.ball.kind && s.match.ball.kind === "magnetic" && !!s.match.pull };
  }
  return {
    on: true,
    window: pc ? windowAt(pc) : null,
    hopper: [...b.hopper],
    transit: b.transit.map((t) => ({ kind: t.kind, k: Math.max(0, Math.min(1, (tick - t.t0) / Math.max(1, t.t1 - t.t0))), from: t.from })),
    queue: [...b.queue],
    lever: !!b.leverAt && tick - b.leverAt < 60,
    flight,
    magnet,
    scorch: [...(b.scorch ?? [])],
  };
}

/** While a ball or the magnet is in his hand: where it would go (itemhelp.ts lights these up). */
export function ballTargets(_w: World, _pc: Actor, _it: Item): { x: number; y: number; label: string }[] {
  return [];
}

/** What isn't clean about the match after a special ball: empty when it's one ball and one score again. */
export function ballsClean(w: World): string[] {
  const s = w.state, m = s.match, b = s.stadium?.balls, out: string[] = [];
  if (m) {
    if (m.ball.kind) out.push(`ball.kind ${m.ball.kind}`);
    if (m.ball.kicked !== undefined) out.push("ball.kicked");
    if (m.ball.origin) out.push("ball.origin");
    if (m.second) out.push(`second ${m.second.kind}`);
    for (const t of m.teams) for (const id of t.squad) if (s.actors[id]?.fb?.intent === "eat") out.push(`eating ${id}`);
  }
  if (b?.live) out.push(`live ${b.live.kind}`);
  if (b?.flight) out.push(`flight ${b.flight.kind}`);
  return out;
}

/** QA only: put these balls straight in the pitch-side magazine (at most three). */
export function qaFill(w: World, kinds: AnyKind[]): void {
  const b = w.state.stadium?.balls;
  if (!b) return;
  for (const k of kinds) if (b.hopper.length + b.transit.length + b.queue.length < 3) b.queue.push(k);
}
