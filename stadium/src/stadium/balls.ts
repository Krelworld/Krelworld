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
//   magnetic    the official ball, altered    specialBall + magnetPull: kicked, it flies to the magnet
//   decoy       a second ball                 secondBall: their outfield play with it; goals don't count
//   chocolate   a second ball                 secondBall: their outfield stop and eat it
//
// Only the official ball scores; after every special ball the match is one ball and one score again
// (`ballsClean`). Game build only (`PACE.calm`): the short test day has no ball works.
//
// Events (the view and the tests read these):
//   ball_bought   { kind, by, item }                     bought at the machine
//   ball_loaded   { kind, at, n }                        into the feeder (at "feeder": n in the hopper) or down the
//                                                        hatch (at "hatch": n in the magazine and on the way to it)
//   ball_unloaded { kind }                               taken back out of the feeder
//   ball_sent     { kinds, t1 }                          the lever: everything in the hopper sets off; the last arrives at t1
//   ball_queued   { kind, n }                            arrived in the pitch-side magazine; n now in it
//   ball_turned   { next }                               the magazine turned: `next` is the head now
//   ball_fired    { kind, fx, fy, tx, ty, t1, restart, first }   the launcher fires; lands at (tx, ty) at t1
//   magnet_set    { x, y, end }                          the magnet put down (end: 1 or -1 for a net, 0 elsewhere)
// From the football (football/special.ts):
//   fb_ball_in { kind, x, y, second, team }, fb_ball_exploded { x, y, by, team, r, thrown, out, restart },
//   fb_ball_pulled { x, y, tx, ty }, fb_ball_plain { was, why }, fb_decoy_shot { by },
//   fb_decoy_goal { team, by, x, y }, fb_decoy_ruled { official }, fb_choc_bite { n, team },
//   fb_second_end { kind, why, x, y, team }, fb_second_kicked { kind, by }
import type { World } from "../core/world";
import type { Actor, Id, Item } from "../core/types";
import { canPocket, moveItem, spawnItem } from "../core/items";
import type { BallKind, SecondKind, TeamIdx } from "../football/types";
import { HL, HW } from "../football/config";
import { BLAST_R } from "../football/special";
import { dirOf, other } from "../football/util";
import { BALLWORKS, PACE, VENUE } from "./layout";
import { matchfx } from "./matchfx";
import { linkCause, rootCause } from "./cause";
import { setState } from "./fstates";
import { defineMission, type Prep } from "./missions";
import { defineScheme, type SchemeAction, type SchemeDef, type SchemeState, type Thing } from "./schemes";
import { SHOPS } from "./rules";
import { say } from "./npc";

export type AnyKind = BallKind | SecondKind;
export interface BallsState {
  /** In the yard feeder, lever not pulled. */
  hopper: AnyKind[];
  /** On the run (from the yard) or down the hatch: arrives in the magazine at t1. */
  transit: { kind: AnyKind; t0: number; t1: number; from: "yard" | "hatch" }[];
  /** The pitch-side magazine, next first. */
  queue: AnyKind[];
  /** Fired: in the air from the launcher to (tx, ty), landing at t1. `cause` is its chain. */
  flight?: { kind: AnyKind; t0: number; t1: number; tx: number; ty: number; cause?: number };
  /** On the pitch now, since `from`; `cause` is its chain. */
  live?: { kind: AnyKind; from: number; cause: number };
  /** The tick the launcher will try to fire (a restart it may fire at). */
  wantAt?: number;
  /** Nothing fires before this tick (twenty seconds after the last ball ended). */
  coolUntil: number;
  /** Balls that have been on the pitch and ended. */
  used: number;
  /** How many decoy goals the referee has ruled out (he says something different each time). */
  decoyRuled?: number;
  /** The one magnet's item id, once bought. */
  magnet?: Id;
  /** The tick each kind was last fired. */
  fired: Partial<Record<AnyKind, number>>;
  /** The tick the lever was last pulled (the view drops it for a moment). */
  leverAt?: number;
  /** Where exploding balls went off: a scorch mark for the rest of the match. */
  scorch?: { x: number; y: number }[];
  /** Something has been sent up the run before (the first trip is the long one). */
  sent?: number;
  /** Balls gone up the run or down the hatch this match: three's the lot, however many pulls it took. */
  spent?: number;
  /** The lever pulled itself before kick-off (nobody had). */
  autoPulled?: boolean;
}

/** The four balls, in window order. */
export const BALLS: { kind: AnyKind; def: string; name: string; price: number; second: boolean }[] = [
  { kind: "exploding", def: "ball_exploding", name: "exploding", price: 75, second: false },
  { kind: "magnetic", def: "ball_magnetic", name: "magnetic", price: 95, second: false },
  { kind: "decoy", def: "ball_decoy", name: "decoy", price: 50, second: true },
  { kind: "chocolate", def: "ball_chocolate", name: "chocolate", price: 60, second: true },
];
/** The most the feeder, the run and the magazine hold between them. */
export const BALLS_MAX = 3;
/** Seconds up the run: the first ball of the day, after that, and down the hatch. */
const RUN_FIRST = 12, RUN_AFTER = 6, RUN_HATCH = 2, RUN_GAP = 1.2;
/** Seconds before kick-off the lever pulls itself: the first run up and over, and the gaps between three balls. */
const AUTO_PULL_SECS = 20;
/** Ticks the launcher's ball is in the air. */
export const FLIGHT_TICKS = 84;
/** Seconds after a ball ends before the next can go on. */
const COOL_SECS = 20;
const REACH = 1.7;

type P = { x: number; y: number };
const mx = (x: number) => (VENUE.id === "sf" ? -x : x);
const m2 = (p: P): P => ({ x: mx(p.x), y: p.y });
const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
const kindOfDef = (def: string | undefined) => BALLS.find((b) => b.def === def);
const ballOf = (kind: AnyKind) => BALLS.find((b) => b.kind === kind)!;
const isSecond = (kind: AnyKind) => ballOf(kind).second;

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

// ------------------------------------------------------------------ where he's stood

const free = (w: World, pc: Actor) => pc.id === w.state.stadium!.pc && !pc.seated && !pc.hiddenIn && !pc.heldBy && !pc.roof && !pc.dead;
/** The nearest window within reach, unless he's nearer the feeder. */
export function windowAt(pc: Actor): AnyKind | null {
  const sp = ballSpots();
  if (pc.seated || pc.hiddenIn || pc.y < sp.vend.y1 - 0.1) return null;
  let best: AnyKind | null = null, bd = REACH;
  for (const wdw of sp.windows) { const d = dist(pc, wdw.stand); if (d < bd) { bd = d; best = wdw.kind; } }
  return best && dist(pc, sp.feedStand) >= bd ? best : null;
}
function atFeeder(pc: Actor): boolean {
  const sp = ballSpots();
  if (pc.y < sp.feeder.y1 - 0.1) return false;
  const d = dist(pc, sp.feedStand);
  if (d > REACH) return false;
  return !sp.windows.some((wd) => dist(pc, wd.stand) < d);
}
/** Anywhere in front of the machine and its feeder (the station sheet's reach: owner, 4 Dec, "the circles to click it
 *  are too small"). */
export function atWorks(pc: Actor): boolean {
  const sp = ballSpots();
  if (pc.seated || pc.hiddenIn || pc.y < sp.vend.y1 - 0.2 || pc.y > sp.vend.y1 + 2.6) return false;
  const x0 = Math.min(sp.vend.x0, sp.feeder.x0) - 0.6, x1 = Math.max(sp.vend.x1, sp.feeder.x1) + 0.6;
  return pc.x > x0 && pc.x < x1;
}
const atHatch = (pc: Actor) => dist(pc, ballSpots().hatchStand) < REACH;
const atLauncher = (pc: Actor) => dist(pc, ballSpots().launcher) < 2;
/** The ball in his hand, if he's holding one. */
const ballIn = (w: World, pc: Actor): Item | undefined => { const it = pc.hand ? w.state.items[pc.hand] : undefined; return it && kindOfDef(it.def) ? it : undefined; };
const held = (w: World, pc: Actor): Item[] => [pc.hand, ...pc.pockets].filter((x): x is string => !!x).map((id) => w.state.items[id]).filter((i) => !!i);
const magnetOn = (w: World, pc: Actor): Item | undefined => held(w, pc).find((i) => i.def === "magnet");
const loaded = (b: BallsState) => b.hopper.length + b.transit.length + b.queue.length;
/** Six a match in all, three slots at the lever at a time (owner, 4 Dec: "6 balls is fine"). */
export const BALLS_MATCH = 6;
export const ballsLeft = (b: BallsState): number => Math.max(0, Math.min(BALLS_MAX - b.hopper.length, BALLS_MATCH - (b.spent ?? 0) - b.hopper.length, BALLS_MATCH - loaded(b)));
/** The net spot he's close enough to lob into, if any: within 6.5 m of it and level with the goal. */
function netNear(pc: Actor): { x: number; y: number; end: number } | null {
  if (Math.abs(pc.y) > 5) return null;
  return ballSpots().nets.find((n) => dist(pc, n) <= 6.5) ?? null;
}

const oppName = (w: World) => w.state.match?.teams[1].name ?? "They";
const teamName = (w: World, t: TeamIdx) => w.state.match?.teams[t].name ?? (t === 0 ? "England" : "They");

/** What each ball does, said before it's bought (and on its bag tile). */
export function ballDoes(w: World, kind: AnyKind): string {
  const opp = oppName(w);
  // (Owner, 4 Dec: "I don't think that the items need to necessarily say what will explicitly happen when on pitch."
  // What it is, not what it'll do: the pitch shows that.)
  void opp;
  return kind === "exploding" ? "Packed with something it shouldn't be. Don't head it."
    : kind === "magnetic" ? "Thinks the goal frame's a magnet. It isn't wrong."
    : kind === "decoy" ? "The spit of the match ball. It isn't."
    : "Solid chocolate, in a foil kit.";
}
/** The magnet's line (its bag tile, and "Put the magnet down"). */
export const MAGNET_DOES = "The magnetic ball flies to it, wherever it's lying.";

// ------------------------------------------------------------------ the actions

const refuse = (w: World, pc: Actor, arg: string, reason: string): void => {
  w.bus.emit({ type: "action_failed", t: w.state.tick, action: { verb: "scheme", actor: pc.id, arg: `balls:${arg}` }, reason });
};
const bs = (w: World) => w.state.stadium!.balls;

/** Bought: and straight into one of the three slots by the lever (owner, 4 Dec: "when you buy a ball … it should just
 *  automatically put it in one of the slots of the three ball array in the lever"). Nothing to carry or post. */
function buy(w: World, pc: Actor, kind: AnyKind): void { stock(w, pc, kind); }

/** Bought and straight into the feeder, from the station sheet: the one press for what was a window, a walk and the
 *  feeder's button. */
function stock(w: World, pc: Actor, kind: AnyKind): void {
  const s = w.state, b = bs(w)!, ball = ballOf(kind);
  if (!ballsLeft(b)) return refuse(w, pc, `stock_${kind}`, (b.spent ?? 0) + b.hopper.length >= BALLS_MATCH ? "Six's the lot for one match." : "The lever's three slots are full. Pull it.");
  if (pc.money < ball.price) return refuse(w, pc, `stock_${kind}`, `£${ball.price}. You've got £${Math.max(0, Math.floor(pc.money))}.`);
  pc.money -= ball.price;
  const it = spawnItem(s, ball.def, { k: "ground", x: pc.x, y: pc.y + 0.3 });
  w.bus.emit({ type: "ball_bought", t: s.tick, kind, by: pc.id, item: it.id });
  moveItem(s, it.id, { k: "gone" });
  b.hopper.push(kind);
  w.bus.emit({ type: "ball_loaded", t: s.tick, kind, at: "feeder", n: b.hopper.length });
}

function load(w: World, pc: Actor, at: "feeder" | "hatch"): void {
  const s = w.state, b = bs(w)!, it = ballIn(w, pc)!, kind = kindOfDef(it.def)!.kind;
  if (!ballsLeft(b)) return refuse(w, pc, at === "feeder" ? "load" : "drop", b.hopper.length >= BALLS_MAX ? "The lever's three slots are full. Pull it." : "Six's the lot for one match.");
  moveItem(s, it.id, { k: "gone" });
  if (at === "feeder") {
    b.hopper.push(kind);
    w.bus.emit({ type: "ball_loaded", t: s.tick, kind, at, n: b.hopper.length });
  } else {
    const last = b.transit.reduce((t, q) => Math.max(t, q.t1), 0);
    const t0 = s.tick, t1 = Math.max(t0 + RUN_HATCH * 60, last + Math.round(RUN_GAP * 60));
    b.transit.push({ kind, t0, t1, from: "hatch" }); b.spent = (b.spent ?? 0) + 1;
    w.bus.emit({ type: "ball_loaded", t: s.tick, kind, at, n: b.transit.length + b.queue.length });
  }
}

function unload(w: World, pc: Actor): void {
  const s = w.state, b = bs(w)!, kind = b.hopper.pop()!;
  const it = spawnItem(s, ballOf(kind).def, { k: "ground", x: pc.x, y: pc.y + 0.3 });
  if (!pc.hand) moveItem(s, it.id, { k: "hand", a: pc.id });
  w.bus.emit({ type: "ball_unloaded", t: s.tick, kind });
}

function lever(w: World, auto = false): void {
  const s = w.state, b = bs(w)!, tick = s.tick, dur = Math.round((b.sent ? RUN_AFTER : RUN_FIRST) * 60);
  const kinds = [...b.hopper];
  const last = b.transit.reduce((t, q) => Math.max(t, q.t1), 0);
  let t1 = 0;
  kinds.forEach((kind, i) => {
    const t0 = tick + Math.round(i * RUN_GAP * 60);
    t1 = Math.max(t0 + dur, last + Math.round(RUN_GAP * 60) * (i + 1));
    b.transit.push({ kind, t0, t1, from: "yard" });
  });
  b.spent = (b.spent ?? 0) + kinds.length;
  b.hopper = []; b.sent = 1; b.leverAt = tick;
  w.bus.emit({ type: "ball_sent", t: tick, kinds, t1, auto });
}

function turn(w: World): void {
  const b = bs(w)!;
  b.queue.push(b.queue.shift()!);
  w.bus.emit({ type: "ball_turned", t: w.state.tick, next: b.queue[0] });
}

function setMagnet(w: World, pc: Actor, at: { x: number; y: number }, end: number): void {
  const s = w.state, mg = magnetOn(w, pc)!;
  moveItem(s, mg.id, { k: "ground", x: at.x, y: at.y });
  w.bus.emit({ type: "magnet_set", t: s.tick, x: at.x, y: at.y, end });
  // The magnet's where it'll pull from, now, not at the next half-second.
  pullNow(w);
}

function actions(): SchemeAction[] {
  const on = (w: World) => !!bs(w);
  const out: SchemeAction[] = BALLS.map((ball) => ({
    // Always offered at its window (so he can read it): too poor is said when he presses it.
    id: `buy_${ball.kind}`, label: `Buy ${ball.name} ball £${ball.price}`, hint: "", priority: 82,
    can: (w, pc) => (on(w) && free(w, pc) && windowAt(pc) === ball.kind ? null : "no"),
    run: (w, pc) => buy(w, pc, ball.kind),
  }));
  // The station sheet's: buy and load in one, from anywhere in front of the machine (not on the big button: the sheet is).
  for (const ball of BALLS) out.push({
    id: `stock_${ball.kind}`, label: `Buy and load ${ball.name} ball £${ball.price}`, hint: "", priority: 0, sheetOnly: true,
    can: (w, pc) => (on(w) && free(w, pc) && atWorks(pc) ? null : "no"),
    run: (w, pc) => stock(w, pc, ball.kind),
  });
  out.push(
    { id: "load", label: "Put ball in feeder", hint: "Into one of the lever's three slots.", priority: 83,
      can: (w, pc) => (on(w) && free(w, pc) && atFeeder(pc) && ballIn(w, pc) ? null : "no"),
      run: (w, pc) => load(w, pc, "feeder") },
    { id: "load_any", label: "Put the ball you're holding in", hint: "", priority: 0, sheetOnly: true,
      can: (w, pc) => (on(w) && free(w, pc) && atWorks(pc) && ballIn(w, pc) ? null : "no"),
      run: (w, pc) => load(w, pc, "feeder") },
    { id: "unload", label: "Take ball back out", hint: "Back in your hands.", priority: 0,
      can: (w, pc) => (on(w) && free(w, pc) && atFeeder(pc) && bs(w)!.hopper.length && !pc.hand ? null : "no"),
      run: (w, pc) => unload(w, pc) },
    { id: "lever", label: "Pull the lever", hint: "Up, over the wall, into the ground, and onto the pitch at the next kick-off, goal kick or corner. Left alone, it pulls itself before kick-off.", priority: 81,
      can: (w, pc) => (on(w) && free(w, pc) && (atFeeder(pc) || atWorks(pc)) && bs(w)!.hopper.length ? null : "no"),
      run: (w) => lever(w) },
    { id: "drop", label: "Drop ball down hatch", hint: "Straight to the pitch-side magazine. No getting it back.", priority: 83,
      can: (w, pc) => (on(w) && free(w, pc) && atHatch(pc) && ballIn(w, pc) ? null : "no"),
      run: (w, pc) => load(w, pc, "hatch") },
    { id: "turn", label: "Turn the magazine", hint: "", priority: 76,
      can: (w, pc) => (on(w) && free(w, pc) && (atHatch(pc) || atLauncher(pc)) && bs(w)!.queue.length >= 2 ? null : "no"),
      run: (w) => turn(w) },
    { id: "lob", label: "Lob magnet in net", hint: "", priority: 80,
      can: () => "no", // (No magnet since 4 Dec: the ball goes for the goal by itself.)
      run: (w, pc) => { const n = netNear(pc)!; setMagnet(w, pc, n, n.end); } },
    { id: "put", label: "Put the magnet down", hint: MAGNET_DOES, priority: 0,
      can: () => "no",
      run: (w, pc) => setMagnet(w, pc, { x: pc.x, y: pc.y }, 0) },
  );
  return out;
}

/** What pressing it will do, for the line over the button (outcomes.ts). Null: not one of this file's. */
export function ballsHint(w: World, _pc: Actor, arg: string | undefined): string | null {
  const [sid, aid] = (arg ?? "").split(":");
  if (sid !== "balls") return null;
  const buyK = /^buy_(\w+)$/.exec(aid ?? "");
  if (buyK) return ballDoes(w, buyK[1] as AnyKind);
  if (aid === "turn") { const q = bs(w)?.queue ?? []; return `The next ball goes to the back. Next up: the ${q[1] ?? q[0] ?? "next"} one.`; }
  if (aid === "lob") return "The magnetic ball flies here. After half-time this is the other lot's net.";
  return DEF.actions.find((a) => a.id === aid)?.hint ?? "";
}

/** While a ball or the magnet is in his hand: where it would go (itemhelp.ts lights these up). */
export function ballTargets(w: World, pc: Actor, it: Item): { x: number; y: number; label: string }[] {
  const b = bs(w);
  if (!b || !DEF.on()) return [];
  const sp = ballSpots();
  if (kindOfDef(it.def)) {
    // The feeder from outside, the hatch from inside; not once he's stood at it (the button says it there).
    if (VENUE.inside(pc.x, pc.y)) return dist(pc, sp.hatchStand) < 3.5 ? [] : [{ ...sp.hatchStand, label: "The hatch" }];
    return dist(pc, sp.feedStand) < 3.5 ? [] : [{ ...sp.feedStand, label: "The feeder" }];
  }
  if (it.def === "magnet") {
    const m = w.state.match;
    if (!m) return [];
    // Each net, named for whoever's defending it now.
    return sp.nets.filter((n) => dist(pc, n) > 6.5).map((n) => {
      const def = ([0, 1] as TeamIdx[]).find((t) => dirOf(m, t) === -n.end)!;
      return { x: n.x, y: n.y, label: `${teamName(w, def)}'s net` };
    });
  }
  return [];
}

// ------------------------------------------------------------------ the queue and the release

/** Where a second ball lands: the decoy in England's half, thirty yards out (they're in on goal with it before England
 *  have got anywhere with the real one), the chocolate by their own corner. */
function landing(w: World, kind: AnyKind): P {
  const m = w.state.match!, d1 = dirOf(m, 1);
  return kind === "decoy" ? { x: 22 * d1, y: -12 } : { x: -(HL - 6) * d1, y: -17 };
}
const CAUSE: Record<AnyKind, string> = {
  exploding: "GROZZ SENDS AN EXPLODING BALL TO THE PITCH", magnetic: "GROZZ SENDS A MAGNETIC BALL TO THE PITCH",
  decoy: "GROZZ SENDS A DECOY BALL TO THE PITCH", chocolate: "GROZZ SENDS A CHOCOLATE BALL TO THE PITCH",
};

/** Per game: the restarts the launcher may fire at, and the end of each ball. */
export function installBallsWatch(w: World): void {
  w.bus.on((e) => {
    const s = w.state, b = s.stadium?.balls;
    if (!b) return;
    const tick = s.tick;
    switch (e.type) {
      case "fb_restart":
        // A kick-off, goal kick or corner (a tick later, so the ball coming to Grozz can claim it first).
        if (e.restart === "kickoff" || e.restart === "goal_kick" || e.restart === "corner") b.wantAt = tick + 1;
        break;
      case "fb_ball_exploded": blast(w, e as any); if (b.live) linkCause(w, b.live.cause, `${nameUp(w, e.by)} KICKS IT. IT EXPLODES`, { x: e.x, y: e.y }, "process"); break;
      case "fb_goal_line": if (b.live?.kind === "decoy" && s.match?.second?.ruled && e.team !== s.match.second.team) linkCause(w, b.live.cause, `${teamName(w, e.team).toUpperCase()} SCORE WITH THE REAL ONE`, undefined, "process");
        if (b.live?.kind === "magnetic" && s.match?.ball.kind === "magnetic") { const def = other(e.team); linkCause(w, b.live.cause, `IT FLIES INTO ${teamName(w, def).toUpperCase()}'S NET`, undefined, "process");
        // The goal stands, and the side it went in against have seen how: up for it for a minute and a half. (Until 3 Dec
        // it cost them nothing more, and one magnetic ball took England from 13 wins in 30 to 28; the owner: "slightly
        // less OP". Now 23: tools/ball-balance.ts.)
        setState(w, "motivated", def, 90, "a football that flew into their net by itself"); } break;
      case "fb_decoy_goal": if (b.live) linkCause(w, b.live.cause, `${teamName(w, e.team).toUpperCase()} SCORE WITH THE WRONG BALL`, { x: e.x, y: e.y }, "process"); break;
      case "fb_decoy_ruled": {
        // The referee, over at the corner flag, tells them; and the side that kept the real ball have it to themselves.
        const sec = s.match?.second, side = e.team ?? sec?.team ?? 1, ref = e.official ? s.actors[e.official] : undefined;
        // (Staged: he stands and says it, and it's a line that matters, not crowd chatter the view leaves out.)
        if (ref) { const n = (b.decoyRuled = (b.decoyRuled ?? 0) + 1) - 1; say(w, ref, refLine(w, side, n), 4.5); if (ref.npc) ref.npc.staged = tick + 270; }
        if (b.live) linkCause(w, b.live.cause, `NO GOAL. ${teamName(w, other(side)).toUpperCase()} HAVE THE REAL BALL TO THEMSELVES`, sec ? { x: sec.x, y: sec.y } : undefined, "process");
        break;
      }
      case "fb_choc_bite": if (b.live) linkCause(w, b.live.cause, `${teamName(w, e.team ?? 1).toUpperCase()} STOP TO EAT THE BALL`, undefined, "process"); break;
      case "fb_ball_plain": if (b.live && b.live.kind === e.was) {
        // Gone off without a moment (it ran out, or the time was up): say so, and that the game's back to normal.
        if (e.why === "time" || e.why === "dead" || e.why === "stray") linkCause(w, b.live.cause, `THE ${e.was.toUpperCase()} BALL FIZZLES. A PLAIN ONE'S BACK`, undefined, "process");
        ended(w);
      } break;
      case "fb_second_end": if (b.live && b.live.kind === e.kind) ended(w); break;
      // The ball that comes to Grozz is an ordinary one.
      case "ball_kept": case "ball_hoofed": matchfx.plainBall(w, "kept"); break;
    }
  });
}
/** What the referee says to a side that's scored with the decoy: a different one each time. */
const ADJ: Record<string, string> = { Portugal: "Portuguese", Brazil: "Brazilian", Argentina: "Argentinian", England: "English" };
function refLine(w: World, side: TeamIdx, n: number): string {
  const name = teamName(w, side), adj = ADJ[name] ?? name;
  return [
    `NO GOAL! Wrong ball, you moronic ${adj} bastards!`,
    `That is NOT the match ball! Moronic! The whole bloody lot of you!`,
    `AGAIN?! The wrong ball AGAIN! ${name}: the most moronic side I've ever reffed!`,
  ][Math.min(n, 2)];
}
const nameUp = (w: World, id: Id | null | undefined) => (id ? w.state.actors[id]?.name.split(" ").pop()?.toUpperCase() : undefined) ?? "SOMEBODY";
function ended(w: World): void {
  const b = bs(w)!;
  delete b.live;
  b.coolUntil = w.state.tick + COOL_SECS * 60;
  b.used++;
}

/** The blast, as the rest of the world feels it: anyone else near is flattened and thrown, and the grass is burnt. */
function blast(w: World, e: { x: number; y: number; by: Id | null; thrown: Id[] }): void {
  const s = w.state, tick = s.tick, b = bs(w)!, R = BLAST_R;
  (b.scorch ??= []).push({ x: e.x, y: e.y });
  const thrown = new Set(e.thrown);
  for (const id in s.actors) {
    const a = s.actors[id];
    if (a.dead || a.hiddenIn || a.seated || a.roof) continue;
    if (Math.abs(a.x) > HL + 4 || Math.abs(a.y) > HW + 4) continue;
    const d = Math.hypot(a.x - e.x, a.y - e.y), mine = id === e.by;
    if (d > R && !mine) continue;
    if (a.fb && !a.fb.controlled && !thrown.has(id)) continue; // a footballer the blast didn't reach
    const k = mine ? 1 : 1 - d / R, ang = d > 0.05 ? Math.atan2(a.y - e.y, a.x - e.x) : a.facing + Math.PI;
    const sp = a.fb && !a.fb.controlled ? 8 + 16 * k : 12 + 30 * k;
    a.knock = { vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, from: tick, until: tick + 40 };
    if (a.fb && !a.fb.controlled) continue; // the football has him down already
    // Everyone else: down where they land. Whoever kicked it, longest.
    a.downUntil = Math.max(a.downUntil, tick + (mine ? 300 : Math.round(60 * (1.5 + 2.5 * k))));
    if (mine) a.hurt = (a.hurt ?? 0) + 2;
  }
}

/** Where the magnet is pulling from: wherever it lies, or whoever has it. Null if it's gone or far away. */
function magnetAt(w: World): P | null {
  // (Owner, 4 Dec: "perhaps the magnet ball shouldn't come with the magnet, it just presumes the goal frame is magnet
  // so it goes straight to it.") The net England are attacking, whichever end that is this half. A magnet left over
  // from an old save does nothing.
  const m = w.state.match;
  if (!m) return null;
  const n = ballSpots().nets.find((q) => q.end === dirOf(m, 0));
  return n ? { x: n.x, y: n.y } : null;
}
function pullNow(w: World): void { if (w.state.match) matchfx.magnetPull(w, magnetAt(w)); }

/** Every tick (game.ts, after the football states). */
export function stepBalls(w: World): void {
  const s = w.state, st = s.stadium!, b = st.balls, m = s.match, tick = s.tick;
  if (!b || !m) return;
  if (tick % 30 === 0) pullNow(w);
  // Balls in the slots and nobody has pulled the lever: it goes by itself before kick-off, in time for them to be at the
  // launcher for it (owner, 4 Dec: "if you don't pull the lever before the match start it automatically pulls just before
  // kick off and shows you"). Game build only.
  if (PACE.calm && m.phase === "pre" && b.hopper.length && m.phaseUntil - tick <= AUTO_PULL_SECS * 60 && m.phaseUntil > tick) { b.autoPulled = true; lever(w, true); }
  // Arrivals in the magazine.
  if (b.transit.length) {
    const keep: BallsState["transit"] = [];
    for (const t of b.transit) {
      if (tick >= t.t1) { b.queue.push(t.kind); w.bus.emit({ type: "ball_queued", t: tick, kind: t.kind, n: b.queue.length }); }
      else keep.push(t);
    }
    b.transit = keep;
  }
  // In the air.
  const fl = b.flight;
  if (fl) {
    const r = m.restart;
    if (!isSecond(fl.kind)) {
      // The restart waits for it (the lever ballout.ts uses). Gone from under it: back in the magazine.
      if (!r || m.phase !== "restart" || m.period > 4) { b.queue.unshift(fl.kind); delete b.flight; }
      else {
        r.readyAt = Math.max(r.readyAt, fl.t1 + 45);
        if (tick >= fl.t1) land(w, fl, matchfx.specialBall(w, fl.kind as BallKind));
      }
    } else if (tick >= fl.t1) land(w, fl, (m.phase === "live" || m.phase === "restart") && m.period <= 4 && matchfx.secondBall(w, fl.kind as SecondKind, 1, fl.tx, fl.ty));
    else if (m.phase !== "live" && m.phase !== "restart") { b.queue.unshift(fl.kind); delete b.flight; }
  }
  // The launcher.
  if (b.wantAt !== undefined && tick >= b.wantAt) {
    delete b.wantAt;
    const r = m.restart;
    if (b.queue.length && r && (r.type === "kickoff" || r.type === "goal_kick" || r.type === "corner") && m.phase === "restart" && m.period <= 4 && !m.halted && !st.ballOut && !b.live && !b.flight && tick >= b.coolUntil) fire(w, r);
  }
  if (m.phase === "finished") delete b.wantAt;
}

function fire(w: World, r: NonNullable<NonNullable<World["state"]["match"]>["restart"]>): void {
  const s = w.state, b = bs(w)!, tick = s.tick, kind = b.queue.shift()!, sp = ballSpots();
  const to = isSecond(kind) ? landing(w, kind) : { x: r.x, y: r.y };
  const first = !Object.keys(b.fired).length;
  b.fired[kind] = tick;
  const cause = rootCause(w, CAUSE[kind], sp.launcher, "process");
  b.flight = { kind, t0: tick, t1: tick + FLIGHT_TICKS, tx: to.x, ty: to.y, cause };
  // (The restart waits for it to land; the decoy as well, so it's on the pitch before England's restart is.)
  if (!isSecond(kind) || kind === "decoy") r.readyAt = Math.max(r.readyAt, b.flight.t1 + 45);
  w.bus.emit({ type: "ball_fired", t: tick, kind, fx: sp.launcher.x, fy: sp.launcher.y, tx: to.x, ty: to.y, t1: b.flight.t1, restart: r.type, first });
}

function land(w: World, fl: NonNullable<BallsState["flight"]>, ok: boolean): void {
  const b = bs(w)!;
  delete b.flight;
  if (!ok) { b.queue.unshift(fl.kind); return; }
  b.live = { kind: fl.kind, from: w.state.tick, cause: fl.cause ?? 0 };
  // (Its arrival says so: nothing did until it was kicked, and a ball that never was went unremarked. Match audit, 4 Dec.)
  linkCause(w, b.live.cause, `THE ${fl.kind.toUpperCase()} BALL IS IN PLAY`, { x: fl.tx, y: fl.ty }, "process");
}

// ------------------------------------------------------------------ for the view and the tests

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
    const mb = s.match?.ball;
    if (at) magnet = { ...at, carried: !!holder, pulling: !!mb && mb.kind === "magnetic" && mb.pulled !== undefined && !!s.match!.pull };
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

/** What isn't clean about the match after a special ball: empty when it's one ball and one score again. */
export function ballsClean(w: World): string[] {
  const s = w.state, m = s.match, b = s.stadium?.balls, out: string[] = [];
  if (m) {
    if (m.ball.kind) out.push(`ball.kind ${m.ball.kind}`);
    if (m.ball.kicked !== undefined) out.push("ball.kicked");
    if (m.ball.origin) out.push("ball.origin");
    if (m.ball.pulled !== undefined) out.push("ball.pulled");
    if (m.second) out.push(`second ${m.second.kind}`);
    for (const t of m.teams) for (const id of t.squad) if (s.actors[id]?.fb?.intent === "eat") out.push(`eating ${id}`);
    for (const v of [m.ball.x, m.ball.y, m.ball.z, m.ball.vx, m.ball.vy]) if (!Number.isFinite(v)) { out.push("ball not finite"); break; }
  }
  if (b?.live) out.push(`live ${b.live.kind}`);
  if (b?.flight) out.push(`flight ${b.flight.kind}`);
  return out;
}

/** QA only: put these balls straight in the pitch-side magazine (as many as fit). */
export function qaFill(w: World, kinds: AnyKind[]): void {
  const b = w.state.stadium?.balls;
  if (!b) return;
  for (const k of kinds) if (loaded(b) < BALLS_MATCH) { b.queue.push(k); w.bus.emit({ type: "ball_queued", t: w.state.tick, kind: k, n: b.queue.length }); }
}

// ------------------------------------------------------------------ the scheme and the one line in the pause menu

const DEF: SchemeDef = {
  id: "balls", title: "Special Delivery",
  on: () => PACE.calm,
  clues: [], conds: [], variants: [],
  actions: actions(),
  init: (w, _sc) => {
    w.state.stadium!.balls = { hopper: [], transit: [], queue: [], coolUntil: 0, used: 0, fired: {} };
    // Elsewhere: the chocolate one at the snack kiosk inside, the decoy at the merch stall.
    SHOPS.kiosk.stock.ball_chocolate = 60; SHOPS.merch.stock.ball_decoy = 50;
  },
  step: () => {},
  things: (w, _sc: SchemeState) => {
    const b = bs(w), out: Thing[] = [];
    if (!b || w.state.match?.phase === "finished") return out;
    const sp = ballSpots();
    out.push({ x: (sp.vend.x0 + sp.vend.x1) / 2, y: sp.vend.y1, z: 2.4, mark: "experimental balls" });
    if (b.queue.length) out.push({ x: sp.launcher.x, y: sp.launcher.y, z: 1.6, mark: `next: ${b.queue[0]}` });
    return out;
  },
};

const NEXT: Record<AnyKind, (opp: string) => string> = {
  exploding: () => "The next ball explodes at its first kick.",
  magnetic: () => "The next ball goes for the goal frame once it's kicked.",
  decoy: (opp) => `A second ball goes on. ${opp} chase that one; England get the real one to themselves.`,
  chocolate: (opp) => `A chocolate ball goes on. ${opp} stop to eat it.`,
};
/** Every ball he has going, next first: in the magazine, on its way, in the feeder, in his hand. */
function line(w: World): AnyKind[] {
  const b = bs(w)!, pc = w.state.actors[w.state.stadium!.pc];
  const out: AnyKind[] = [...b.queue, ...b.transit.slice().sort((p, q) => p.t1 - q.t1).map((t) => t.kind), ...b.hopper];
  if (b.flight) out.unshift(b.flight.kind);
  if (b.live) out.unshift(b.live.kind);
  const h = pc ? ballIn(w, pc) : undefined;
  if (h) out.push(kindOfDef(h.def)!.kind);
  return out;
}
/** The pause menu's one line for all of it. */
function liveLine(w: World): Partial<Pick<Prep, "what" | "who" | "state" | "note">> {
  const s = w.state, b = bs(w), m = s.match;
  if (!b || !m) return {};
  const opp = oppName(w), all = line(w);
  const next = all[0];
  // Nothing more on its way: the summary's own line, landed (or off at full time).
  if (!next) return b.used > 0 ? { state: m.phase === "finished" ? "off" : "landed" } : {};
  const rest = all.slice(1);
  const what = NEXT[next](opp) + (rest.length ? ` Then: ${rest.join(", ")}.` : "");
  let who: string;
  if (next === "exploding") who = "Both sides";
  else who = opp;
  const state: Prep["state"] = m.phase === "finished" ? "off" : b.used > 0 || b.live ? "landed" : b.queue.length || b.flight ? "ready" : "under way";
  const out: Partial<Pick<Prep, "what" | "who" | "state" | "note">> = { what, who, state };
  if (state === "ready") {
    let note = m.phase === "pre" ? `Lands at kick-off. ${teamName(w, m.firstKick)} take it.`
      : m.phase === "break" && m.period === 1 ? `Lands when the second half starts. ${teamName(w, other(m.firstKick))} take it.`
      : "Lands at the next kick-off, goal kick or corner.";
    out.note = note;
  }
  return out;
}

function mission(): void {
  const inMachine = (w: World) => { const b = bs(w); return !!b && (loaded(b) > 0 || !!b.flight || !!b.live || b.used > 0); };
  const past = (w: World) => { const b = bs(w); return !!b && (b.transit.length + b.queue.length > 0 || !!b.flight || !!b.live || b.used > 0); };
  defineMission({
    id: "balls", scheme: "balls", title: "Special Delivery",
    buys: "A special ball goes onto the pitch at a restart.",
    hits: "both", lands: "at the next kick-off, goal kick or corner",
    on: () => PACE.calm,
    stages: [
      { text: "Buy a ball from the machine", done: (w) => { const pc = w.state.actors[w.state.stadium!.pc]; return (!!pc && !!ballIn(w, pc)) || inMachine(w); } },
      { text: "Put it in the feeder", done: (w) => inMachine(w) },
      { text: "Pull the lever", done: (w) => past(w) },
      // (Done when it is in the rack, not when it is fired: "ready" said as the ball went off was a stale word
      // sat in the one message slot while the thing it had been waiting for happened.)
      { text: "Wait for it to reach the rack by the pitch", done: (w) => { const b = bs(w); return !!b && (b.queue.length > 0 || !!b.flight || !!b.live || b.used > 0); } },
    ],
    over: (w) => w.state.match?.phase === "finished",
    live: liveLine,
  });
}

export function installBalls(): void { defineScheme(DEF); mission(); }
