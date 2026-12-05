// Special footballs (WP5). Whoever is interfering puts a ball on (api.ts: specialBall, secondBall); from then on
// it is the football's own business, and the match carries on by itself around it.
//
//   exploding  the official ball. Goes off at its first kick, from anybody: everyone near is thrown, the kicker
//              is out of the match (unless somebody is at his controls), and the same restart is retaken with
//              an ordinary ball.
//   magnetic   the official ball. Once kicked in play it flies to whatever is pulling it (m.pull), if anything.
//              Everything else (deflections, saves, what counts as a goal) is the engine's own. Plain again at
//              its first dead ball, a goal, 45 seconds, or the end of the period.
//   decoy      a second ball (m.second). One side's outfield take it for the real one and play with it; the
//              other side never touch it. It goes in the net and it never counts: the referee goes over and
//              says so, and while that side stand at the corner flag arguing, the other side have the real ball
//              to themselves and their keeper is watching the wrong end. It stays on until they've scored with
//              it (the owner, 5 Dec: "the decoy ball did nothing for England. Well it needs to").
//   chocolate  a second ball. One side's outfield stop and eat it, and get up again when it's gone.
//
// The guarantees: only m.ball scores (this file never writes m.score, m.physicalGoals, m.pending or m.next);
// every special ball ends, and any phase but play or a restart ends them all; and with no special ball on, the
// first line of stepSpecial returns, so a match nobody has interfered with rolls exactly the dice it always did.
import { chance, gauss, rndRange } from "../core/rng";
import { DT, type Actor, type Id } from "../core/types";
import { clamp } from "../core/vec";
import type { World } from "../core/world";
import { offsideLine, slotTarget, steer } from "./ai";
import { refereeAvailable } from "./authority";
import { HL, HW, PITCH, TUNE } from "./config";
import { kick, shootAt } from "./ball";
import { beginRestart, queueSub } from "./restarts";
import type { BallKind, MatchState, RestartType, SecondBall, SecondKind, TeamIdx } from "./types";
import { dirOf, isDown, keeperOf, lured, other, playing, topSpeed } from "./util";
import { gridlock, routine } from "./prep";

/** Blast radius, metres. */
export const BLAST_R = 13;
const PULL_ACC = 30, PULL_BLEND = 0.1, PULL_MAX = 24, PULL_Z = 1.0, PULL_WAIT = 6;
/** Seconds each lasts at most. */
export const MAG_SECS = 45, DECOY_SECS = 80, CHOC_SECS = 25, EAT_SECS = 12;
/** Decoy, in ticks from its goal: the ruling no sooner than RULE_TICKS, when the referee has got within REF_NEAR
 *  metres of them, and RULE_MAX at the latest; the other side's go at the empty net SHOT_AFTER the ruling; and the
 *  whole thing over HOLD_MAX after the goal, whatever has happened. */
// (SHOT_AFTER is longer than the picture stays on the referee, ballsView's 280 ticks: at 150 England had scored before
// the camera got there. Critic, 5 Dec.)
const KEEPER_GOES = 300; // (ballsView turns to the real ball at 280)
const RULE_TICKS = 150, RULE_MAX = 480, SHOT_AFTER = 380, HOLD_MAX = 60 * 45;
export const REF_NEAR = 8;
const SHOOT_FROM = 22, BOARDS = 2.5;

const ev = (w: World, type: string, o: Record<string, unknown>) => w.bus.emit({ type, t: w.state.tick, ...o });

/** The ball is an ordinary match ball again. */
export function plain(w: World, m: MatchState, why: string): void {
  const b = m.ball, was = b.kind;
  delete b.kind; delete b.kicked; delete b.origin; delete b.pulled; delete b.first;
  if (was) ev(w, "fb_ball_plain", { was, why });
}

/** Play has stopped (a goal, the end of a period): every special ball is over. */
export function clearSpecial(w: World, m: MatchState, why = m.phase === "goal_pause" ? "goal" : "play_stopped"): void {
  plain(w, m, why);
  if (m.second) endSecond(w, m, "play_stopped");
}

/** First thing every match tick. */
export function stepSpecial(w: World, m: MatchState): void {
  const b = m.ball;
  if (b.kind === undefined && b.kicked === undefined && b.origin === undefined && b.pulled === undefined && !m.second) return;
  if (m.phase !== "live" && m.phase !== "restart") return clearSpecial(w, m);
  if (b.kind === "exploding") { if (b.kicked !== undefined && w.state.tick > b.kicked) detonate(w, m); }
  else if (b.kind === "magnetic") stepMagnetic(w, m);
  else if (!b.kind) plain(w, m, "stray");
  if (m.second) stepSecond(w, m);
}

// ------------------------------------------------------------------ putting them on

/** The official ball becomes this, at a restart (it's on the spot, waiting to be taken). */
export function putSpecial(w: World, m: MatchState, kind: BallKind): boolean {
  const r = m.restart;
  if (m.phase !== "restart" || !r) return false;
  const b = m.ball;
  b.kind = kind; delete b.kicked; delete b.pulled; delete b.first;
  b.origin = { type: r.type, team: r.team, x: r.x, y: r.y };
  ev(w, "fb_ball_in", { kind, x: b.x, y: b.y, second: false, team: r.team });
  return true;
}

/** A second ball lands at (x, y). `team`'s outfield go for it. */
export function putSecond(w: World, m: MatchState, kind: SecondKind, team: TeamIdx, x: number, y: number): boolean {
  if ((m.phase !== "live" && m.phase !== "restart") || m.second) return false;
  const s = w.state, tick = s.tick;
  const men = playing(s, m, team).filter((a) => a.fb!.role !== "GK" && !a.fb!.controlled && !a.fb!.boltAt).map((a) => a.id);
  m.second = {
    kind, team, men, x: clamp(x, -HL + 1, HL - 1), y: clamp(y, -HW + 1, HW - 1), z: 0, vx: 0, vy: 0, vz: 0,
    owner: null, lastTouch: null, freeUntil: tick + 20, from: tick, until: tick + 60 * (kind === "decoy" ? DECOY_SECS : CHOC_SECS), eaten: 0,
    g0: m.score[other(team)],
  };
  // A man holding the real ball lets go of it: there's a better one.
  const b = m.ball;
  if (b.owner && men.includes(b.owner)) { const o = s.actors[b.owner]; b.owner = null; b.held = false; b.vx = (o?.vx ?? 0) * 0.5; b.vy = (o?.vy ?? 0) * 0.5; b.freeUntil = tick + 6; }
  if (m.passTo && men.includes(m.passTo)) m.passTo = null;
  for (const id of men) { const fb = s.actors[id].fb!; fb.intent = "chase"; fb.sprint = true; }
  ev(w, "fb_ball_in", { kind, x: m.second.x, y: m.second.y, second: true, team });
  return true;
}

/** Anybody kicks the second ball (within reach). */
export function kickSecondBall(w: World, m: MatchState, actorId: Id, dx: number, dy: number, speed: number, vz = 0): boolean {
  const s = w.state, a = s.actors[actorId], sec = m.second;
  if (!sec || !a || a.downUntil > s.tick || sec.goalAt !== undefined) return false;
  if (Math.hypot(sec.x - a.x, sec.y - a.y) > 1.3 || sec.z > 1.2) return false;
  const l = Math.hypot(dx, dy) || 1;
  sec.owner = null; sec.vx = (dx / l) * speed; sec.vy = (dy / l) * speed; sec.vz = vz; if (vz > 0 && sec.z < 0.05) sec.z = 0.05;
  sec.lastTouch = actorId; sec.freeUntil = s.tick + 12;
  // Whoever was eating it gets up and goes after it.
  for (const id of sec.men) { const fb = s.actors[id]?.fb; if (fb?.intent === "eat") fb.intent = "chase"; }
  ev(w, "fb_second_kicked", { kind: sec.kind, by: actorId });
  return true;
}

// ------------------------------------------------------------------ exploding

function detonate(w: World, m: MatchState): void {
  const s = w.state, tick = s.tick, b = m.ball, R = BLAST_R;
  const x = b.x, y = b.y, by = b.lastTouch, kicker = by ? s.actors[by] : undefined;
  const origin: { type: RestartType; team: TeamIdx; x: number; y: number } = b.origin ?? { type: "drop_ball", team: m.possession === -1 ? 0 : m.possession, x, y };
  const thrown: Id[] = [], out: Id[] = [];
  for (const t of [0, 1] as TeamIdx[]) for (const a of playing(s, m, t)) {
    const d = Math.hypot(a.x - x, a.y - y);
    if (d > R) continue;
    const k = 1 - d / R, fb = a.fb!, sp = 18 + 50 * k;
    const ang = d > 0.05 ? Math.atan2(a.y - y, a.x - x) : a.facing + Math.PI;
    fb.stunUntil = Math.max(fb.stunUntil, tick + 90 + Math.round(240 * k));
    a.vx = Math.cos(ang) * sp; a.vy = Math.sin(ang) * sp;
    fb.fatigue = Math.min(1, fb.fatigue + 0.25 * k);
    thrown.push(a.id);
  }
  for (const id of [m.officials.referee, ...m.officials.assistants, m.officials.fourth]) {
    const a = s.actors[id];
    if (!a) continue;
    const d = Math.hypot(a.x - x, a.y - y);
    if (d <= R) a.downUntil = Math.max(a.downUntil, tick + Math.round(60 * (1.5 + 2.5 * (1 - d / R))));
  }
  let team: TeamIdx | -1 = -1;
  if (kicker?.fb && kicker.fb.status === "playing") {
    team = kicker.fb.team;
    if (!kicker.fb.controlled) { kicker.fb.stunUntil = tick + 420; queueSub(w, m, kicker, "blown_up"); out.push(kicker.id); }
  }
  b.owner = null; b.held = false; b.shot = null;
  m.stoppage += 8;
  ev(w, "fb_ball_exploded", { x, y, by, team, r: R, thrown, out, restart: origin.type });
  plain(w, m, "exploded");
  // The same restart, with a ball that isn't going to go off.
  beginRestart(w, m, origin.type, origin.team, origin.x, origin.y, 7);
}

// ------------------------------------------------------------------ magnetic

function stepMagnetic(w: World, m: MatchState): void {
  const tick = w.state.tick, b = m.ball;
  if (b.kicked === undefined) return;
  const first = b.first ?? b.kicked;
  if (tick - first > MAG_SECS * 60) return plain(w, m, "time");
  if (m.phase === "restart") {
    // Gone dead before the magnet had it (out of play, a stoppage). With no magnet about it was only ever a
    // ball; with one, it is still that ball at the restart, and goes again when it's next kicked. (He paid for it.)
    // (A magnet off the pitch, in a pocket in the stand say, drags it out of play once, and that is that.)
    if (!m.pull || Math.abs(m.pull.x) > HL + 2.5 || Math.abs(m.pull.y) > HW + 0.5) return plain(w, m, "dead");
    b.first = first; delete b.kicked; delete b.pulled;
    return;
  }
  const p = m.pull;
  if (!p || b.owner || tick < b.kicked + PULL_WAIT) return;
  const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy);
  if (b.pulled === undefined) { b.pulled = tick; ev(w, "fb_ball_pulled", { x: b.x, y: b.y, tx: p.x, ty: p.y }); }
  if (d < 0.35) {
    // Stuck to it.
    b.x = p.x; b.y = p.y; b.vx = b.vy = 0; b.vz = 0; b.z += (PULL_Z - b.z) * 0.2;
    return;
  }
  const ux = dx / d, uy = dy / d;
  let sp = Math.hypot(b.vx, b.vy);
  if (sp > 0.01) {
    // It homes rather than orbits: the way it's going turns a tenth of the way towards the pull each tick.
    let hx = b.vx / sp, hy = b.vy / sp;
    hx += (ux - hx) * PULL_BLEND; hy += (uy - hy) * PULL_BLEND;
    const hl = Math.hypot(hx, hy) || 1;
    b.vx = (hx / hl) * sp; b.vy = (hy / hl) * sp;
  }
  b.vx += ux * PULL_ACC * DT; b.vy += uy * PULL_ACC * DT;
  sp = Math.hypot(b.vx, b.vy);
  if (sp > PULL_MAX) { b.vx *= PULL_MAX / sp; b.vy *= PULL_MAX / sp; }
  // Close in, it doesn't overshoot: no faster than gets it there.
  if (d < 3 && sp > d * 8) { const k = (d * 8) / sp; b.vx *= k; b.vy *= k; }
  b.z += (PULL_Z - b.z) * 0.2; b.vz = 0;
}

// ------------------------------------------------------------------ the second ball

/** End the second ball, for whatever reason. Its men are simply let go, wherever they've got to. */
export function endSecond(w: World, m: MatchState, why: string): void {
  const s = w.state, sec = m.second;
  if (!sec) return;
  // (In the net and not yet ruled on, and play stops: it's ruled on now, so it's never left standing.)
  if (sec.kind === "decoy" && sec.goalAt !== undefined && !sec.ruled) {
    sec.ruled = true; sec.ruledAt = s.tick;
    ev(w, "fb_decoy_ruled", { official: refereeAvailable(w, m) ? m.officials.referee : null, team: sec.team });
  }
  for (const id of sec.men) {
    const fb = s.actors[id]?.fb;
    if (!fb) continue;
    if (fb.intent === "eat" || fb.intent === "celebrate" || fb.intent === "chase" || fb.intent === "carry") fb.intent = "position";
    fb.thinkAt = 0;
  }
  delete m.second;
  ev(w, "fb_second_end", { kind: sec.kind, why, x: sec.x, y: sec.y, team: sec.team });
}

/** The second ball's own physics: carried, in the air, or rolling. Nobody else's contact. */
function moveSecond(w: World, m: MatchState): void {
  const s = w.state, sec = m.second!, tick = s.tick;
  if (sec.owner) {
    const o = s.actors[sec.owner];
    if (!o || !lured(m, o) || isDown(o, tick)) { sec.owner = null; sec.vx = (o?.vx ?? 0) * 0.5; sec.vy = (o?.vy ?? 0) * 0.5; }
    else {
      const tx = o.x + Math.cos(o.facing) * 0.6, ty = o.y + Math.sin(o.facing) * 0.6;
      sec.x += (tx - sec.x) * 0.45; sec.y += (ty - sec.y) * 0.45; sec.vx = o.vx; sec.vy = o.vy; sec.z = 0; sec.vz = 0;
      return;
    }
  }
  if (sec.z > 0 || sec.vz > 0) {
    sec.vz -= TUNE.gravity * DT; sec.z += sec.vz * DT;
    const k = 1 - TUNE.airDrag * DT; sec.vx *= k; sec.vy *= k;
    if (sec.z <= 0) { sec.z = 0; sec.vz = -sec.vz * TUNE.bounce; if (sec.vz < 1.3) sec.vz = 0; sec.vx *= 0.82; sec.vy *= 0.82; }
  } else {
    const sp = Math.hypot(sec.vx, sec.vy);
    if (sp > 0) { const ns = Math.max(0, sp - TUNE.rollDecel * DT); sec.vx *= ns / sp; sec.vy *= ns / sp; }
  }
  sec.x += sec.vx * DT; sec.y += sec.vy * DT;
}

function stepSecond(w: World, m: MatchState): void {
  const s = w.state, sec = m.second!;
  const men = sec.men.map((id) => s.actors[id]).filter((a): a is Actor => !!a && lured(m, a));
  if (sec.kind === "decoy") stepDecoy(w, m, men); else stepChocolate(w, m, men);
}

function stepDecoy(w: World, m: MatchState, men: Actor[]): void {
  const s = w.state, tick = s.tick, sec = m.second!, gs = dirOf(m, sec.team);
  if (sec.goalAt !== undefined) {
    // In the net. Off to the corner flag to celebrate until the referee gets there; then stood there, arguing.
    const t = tick - sec.goalAt, fy = decoyFlagY(sec);
    men.forEach((a, i) => {
      const fb = a.fb!;
      if (fb.partyKind === "routine") return; // (THE ROUTINE: prep.ts has them)
      fb.intent = !sec.ruled || tick - sec.ruledAt! < 60 ? "celebrate" : "position";
      fb.tx = gs * (HL - 1.5 - (i % 3)); fb.ty = fy * (HW - 1.5 - Math.floor(i / 3)); fb.sprint = true;
      steer(a, tick, 1, 0.6);
    });
    if (!sec.ruled && t >= RULE_TICKS) {
      const ref = s.actors[m.officials.referee], here = refereeAvailable(w, m), spot = decoyRefSpot(m, sec)!;
      if (!here || t >= RULE_MAX || Math.hypot(ref.x - spot.x, ref.y - spot.y) < REF_NEAR) {
        sec.ruled = true; sec.ruledAt = tick;
        ev(w, "fb_decoy_ruled", { official: here ? m.officials.referee : null, team: sec.team });
      }
    }
    if (sec.ruled) { keeperGoes(w, m, sec); emptyNet(w, m, sec); }
    loneKeeper(w, m, sec);
    if (t >= HOLD_MAX) endSecond(w, m, "no_goal");
    return;
  }
  if (tick >= sec.until) return endSecond(w, m, "cleared");
  loneKeeper(w, m, sec);
  moveSecond(w, m);
  // Out of play, or in England's net.
  if (Math.abs(sec.x) > HL + 0.11 || Math.abs(sec.y) > HW + 0.11) {
    if (Math.sign(sec.x) === gs && Math.abs(sec.y) < PITCH.goalW / 2 && sec.z < PITCH.goalH) {
      sec.goalAt = tick; sec.x = gs * (HL + 0.9); sec.vx = sec.vy = sec.vz = 0; sec.z = 0; sec.owner = null;
      ev(w, "fb_decoy_goal", { team: sec.team, by: sec.lastTouch, x: sec.x, y: sec.y });
      // WP7: a side that celebrates everything does the full routine; VAR, if it's watching them, takes it under review for good.
      if (m.mods?.team[sec.team].men) routine(w, m, sec.team, { x: sec.x, y: sec.y });
      if (m.mods?.var) gridlock(w, m, sec.team, sec.men);
      return;
    }
    // Wide: off the advertising boards and back on. It's their ball and they want it.
    if (Math.abs(sec.x) > HL + BOARDS) { sec.x = Math.sign(sec.x) * (HL + BOARDS); sec.vx = -sec.vx * 0.5; sec.vy *= 0.6; }
    if (Math.abs(sec.y) > HW + BOARDS) { sec.y = Math.sign(sec.y) * (HW + BOARDS); sec.vy = -sec.vy * 0.5; sec.vx *= 0.6; }
  }

  // Somebody takes it.
  if (!sec.owner && tick >= sec.freeUntil && sec.z < TUNE.controlHeight) {
    let best: Actor | null = null, bd = 0.9;
    for (const a of men) { if (isDown(a, tick)) continue; const d = Math.hypot(a.x - sec.x, a.y - sec.y); if (d < bd) { bd = d; best = a; } }
    if (best) { sec.owner = best.id; sec.lastTouch = best.id; best.fb!.gotBallAt = tick; }
  }
  // The nearest of the rest goes for it when it's loose.
  let chaser: Actor | null = null;
  if (!sec.owner) {
    let bt = 99;
    for (const a of men) { if (isDown(a, tick)) continue; const t = Math.hypot(a.x - sec.x, a.y - sec.y) / topSpeed(a, tick); if (t < bt) { bt = t; chaser = a; } }
  }
  const opps = playing(s, m, other(sec.team)), offLine = offsideLine(m, opps, gs);
  for (const a of men) {
    const fb = a.fb!;
    if (isDown(a, tick)) { steer(a, tick); continue; }
    if (a.id === sec.owner) {
      fb.intent = "carry";
      const gd = Math.hypot(gs * HL - a.x, a.y);
      if (gd < SHOOT_FROM && tick - fb.gotBallAt > 12) { shootDecoy(w, m, a, gs); steer(a, tick); continue; }
      fb.tx = clamp(a.x + gs * 7, -HL + 1, HL - 1); fb.ty = clamp(a.y * 0.85, -HW + 1.2, HW - 1.2); fb.sprint = true;
      steer(a, tick, TUNE.carrySlow, 0.6);
      continue;
    }
    if (a === chaser) {
      fb.intent = "chase";
      fb.tx = sec.x + sec.vx * 0.3; fb.ty = sec.y + sec.vy * 0.3; fb.sprint = true;
      steer(a, tick, 1, 0.35);
      continue;
    }
    fb.intent = "chase";
    const p = slotTarget(m, a, true, offLine, sec.x, sec.y);
    fb.tx = p.x; fb.ty = p.y; fb.sprint = Math.hypot(p.x - a.x, p.y - a.y) > 7;
    steer(a, tick);
  }
}

function shootDecoy(w: World, m: MatchState, a: Actor, gs: number): void {
  const s = w.state, rng = s.rng.match, sec = m.second!, fb = a.fb!;
  const aimY = (chance(rng, 0.5) ? 1 : -1) * rndRange(rng, 0.6, PITCH.goalW / 2 - 0.6);
  const gx = gs * HL, D = Math.hypot(gx - sec.x, aimY - sec.y) || 1;
  // (Nobody's in the way and nobody's in goal: it goes in. Sloppy shooting only sent it wide, and a decoy that went
  // out was over before anybody had scored with it.)
  const sigma = 0.3 * (0.065 + 0.16 * (1 - fb.shooting));
  const ang = Math.atan2(aimY - sec.y, gx - sec.x) + gauss(rng) * sigma;
  const speed = 21, t = D / speed, z = rndRange(rng, 0.2, 1.4);
  sec.owner = null; sec.vx = Math.cos(ang) * speed; sec.vy = Math.sin(ang) * speed; sec.vz = (z + 0.5 * TUNE.gravity * t * t) / t; sec.z = 0.05;
  sec.lastTouch = a.id; sec.freeUntil = s.tick + 30; fb.kickLock = s.tick + 20;
  ev(w, "fb_decoy_shot", { by: a.id });
}

/** Which corner flag the decoy's side celebrate at: the side of the pitch it went in. */
const decoyFlagY = (sec: SecondBall): number => (sec.y >= 0 ? 1 : -1);

/** Where the referee goes to rule on a decoy goal: just in from that corner flag. Null with no decoy goal to rule
 *  on, and a couple of seconds after the ruling (he has his say, then back to the match). */
export function decoyRefSpot(m: MatchState, sec = m.second): { x: number; y: number } | null {
  if (!sec || sec.kind !== "decoy" || sec.goalAt === undefined) return null;
  const gs = dirOf(m, sec.team), fy = decoyFlagY(sec);
  return { x: gs * (HL - 6), y: fy * (HW - 5) };
}
export function decoyRefBusy(m: MatchState, tick: number): boolean {
  const sec = m.second;
  return !!sec && sec.kind === "decoy" && sec.goalAt !== undefined && (!sec.ruled || tick - sec.ruledAt! < 150);
}

/** The decoy's been ruled out and its side are stood at the corner flag. The other side have the real ball to
 *  themselves, and the keeper is watching the wrong end: whoever has it goes in on goal and puts it in. Again,
 *  if he misses, until they've scored once. */
function emptyNet(w: World, m: MatchState, sec: SecondBall): void {
  const s = w.state, tick = s.tick, b = m.ball, team = other(sec.team);
  if (m.phase !== "live" || m.score[team] > (sec.g0 ?? 0)) return;
  if (tick - sec.ruledAt! < SHOT_AFTER || tick - (sec.shotAt ?? -1e9) < 90) return;
  // Whoever has it; or, loose, whoever of theirs is on it, first time.
  let a = b.owner ? s.actors[b.owner] : undefined;
  if (!a && b.z < 1) for (const p of playing(s, m, team)) if (p.fb!.role !== "GK" && !p.fb!.controlled && !isDown(p, tick) && Math.hypot(p.x - b.x, p.y - b.y) < 1.3) { a = p; break; }
  const fb = a?.fb;
  // (Not a man somebody else is steering: Grozz, in an England shirt, takes his own shots.)
  if (!a || !fb || fb.team !== team || fb.role === "GK" || fb.controlled || b.held || isDown(a, tick) || (b.owner === a.id && tick - fb.gotBallAt < 10)) return;
  const goal = dirOf(m, team), d = Math.hypot(goal * HL - a.x, a.y);
  // From thirty yards, or from forty-odd once he's had long enough to think about it. (A loose ball: from twenty-five.)
  // (A shot from thirty-eight went wide, and the goal kick was the start of their keeper's run. Seed e20, 5 Dec.)
  if (d > (b.owner === a.id ? (tick - sec.ruledAt! > SHOT_AFTER + 60 * 8 ? 42 : 30) : 26)) return;
  const gk = keeperOf(s, m, sec.team);
  if (gk) { gk.fb!.kickLock = tick + 60 * 3; gk.fb!.diveAt = 0; gk.fb!.diveUntil = 0; }
  const aimY = (gk && gk.y > 0 ? -1 : 1) * (PITCH.goalW / 2 - 1.4);
  sec.shotAt = tick;
  ev(w, "fb_empty_net", { by: a.id, team, d: Math.round(d) });
  shootAt(w, m, a, goal, aimY, 0.5, 24, "shot", 0.25);
}

/** Once the picture's on the real ball, their keeper goes up the other end to argue as well, so the net England
 *  shoot at is empty (critic, 5 Dec: "Not a soul between him and the goal" with a keeper stood on the line). Only in
 *  open play, and not with the ball at his feet; at a restart he's let go, so nobody waits on him. (He went a second
 *  after the ruling at first, and England's next shot went in before the camera had left the referee.) */
function keeperGoes(w: World, m: MatchState, sec: SecondBall): void {
  const gk = keeperOf(w.state, m, sec.team);
  if (!gk?.fb || w.state.tick - sec.ruledAt! < KEEPER_GOES) return;
  const i = sec.men.indexOf(gk.id), go = m.phase === "live" && m.ball.owner !== gk.id && !gk.fb.controlled;
  if (go && i < 0) sec.men.push(gk.id);
  else if (!go && i >= 0) sec.men.splice(i, 1);
}

/** Their keeper, with the ball and not a team-mate to give it to (they're all after the other one): he doesn't
 *  go on a run with it (one did, the length of the pitch, and scored). He boots it into the stand. */
function loneKeeper(w: World, m: MatchState, sec: SecondBall): void {
  const s = w.state, b = m.ball, a = b.owner ? s.actors[b.owner] : undefined;
  if (m.phase !== "live" || !a?.fb || a.fb.team !== sec.team || a.fb.role !== "GK" || b.held || a.fb.controlled) return;
  if (s.tick - a.fb.gotBallAt < 20) return;
  const dir = dirOf(m, sec.team), side = a.y >= 0 ? 1 : -1;
  kick(w, m, a, clamp(a.x + dir * 22, -HL + 2, HL - 2), side * (HW + 6), 21, 7, "clear");
  m.offside = null;
  ev(w, "fb_keeper_hoof", { by: a.id, team: sec.team });
}

function stepChocolate(w: World, m: MatchState, men: Actor[]): void {
  const s = w.state, tick = s.tick, sec = m.second!;
  if (tick >= sec.until) return endSecond(w, m, "time");
  moveSecond(w, m);
  if (Math.abs(sec.x) > HL + 0.11 || Math.abs(sec.y) > HW + 0.11) return endSecond(w, m, "out");
  const still = Math.hypot(sec.vx, sec.vy) < 1 && sec.z < 0.3;
  const eaters: Actor[] = [];
  men.forEach((a, i) => {
    const fb = a.fb!, d = Math.hypot(a.x - sec.x, a.y - sec.y);
    if (isDown(a, tick)) { steer(a, tick); return; }
    // His place in the ring round it: he kneels once he's there (or, late on, wherever he has got to), so
    // they end up all round it, not heaped on the side they came from.
    const ang = (i / Math.max(1, men.length)) * Math.PI * 2, rr = 1.3 + (i % 2) * 0.6; // (on hands and knees, faces at it: two rows, staggered)
    // (Deeper than it is wide: the picture looks down the pitch at a slant, and a round ring of men is a heap in it.)
    const px = sec.x + Math.cos(ang) * rr, py = sec.y + Math.sin(ang) * rr * 1.35;
    if (still && ((fb.intent === "eat" && d < 3.6) || Math.hypot(a.x - px, a.y - py) < 0.45 || (d < 2.4 && tick - sec.from > 60 * 7))) {
      // Down on his knees at it.
      fb.intent = "eat"; fb.tx = a.x; fb.ty = a.y; fb.sprint = false;
      a.facing = Math.atan2(sec.y - a.y, sec.x - a.x);
      a.vx *= 0.5; a.vy *= 0.5; a.x += a.vx * DT; a.y += a.vy * DT;
      eaters.push(a);
      return;
    }
    fb.intent = "chase";
    fb.tx = sec.x + sec.vx * 0.3 + Math.cos(ang) * rr; fb.ty = sec.y + sec.vy * 0.3 + Math.sin(ang) * rr; fb.sprint = true;
    steer(a, tick, 1, 0.35);
  });
  if (!eaters.length) return;
  if (sec.eatFrom === undefined) { sec.eatFrom = tick; ev(w, "fb_choc_bite", { n: men.length, team: sec.team }); }
  sec.eaten = Math.min(1, sec.eaten + 1 / (EAT_SECS * 60));
  if (sec.eaten >= 1) {
    // (Three and a half seconds stuffed, on their hands and knees: long enough to see three of them bring it up.)
    for (const a of eaters) { a.fb!.stunUntil = Math.max(a.fb!.stunUntil, tick + 210); a.fb!.full = tick + 210; a.fb!.fatigue = Math.min(1, a.fb!.fatigue + 0.1); }
    endSecond(w, m, "eaten");
  }
}
