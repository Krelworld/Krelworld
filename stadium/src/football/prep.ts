// What the preparations do to footballers (stadium/preparations.ts; WP7, docs/WP7_BUILD_SPEC.md). The match reads plain
// per-man words (`TeamMods.men`: springs, a printed shape, celebrate everything, the team talk he heard) and
// per-side VAR (`MatchMods.var`); it never asks who did it. With none of them in force nothing here runs and
// no dice are rolled: a match nobody has interfered with plays exactly as it always did.
//
// Here: the leaps, the celebrations (and the man in the crowd), the pass chain, VAR's reviews and its gridlock.
// The AI's own changes (positions, tackling, passing, shooting) are in ai.ts, each behind `men`.
import { chance, rnd, rndRange } from "../core/rng";
import { DT, type Actor, type Id } from "../core/types";
import type { World } from "../core/world";
import { HL, HW, PITCH, TUNE } from "./config";
import { beginRestart } from "./restarts";
import type { Candidate, ManMods, MatchState, TeamIdx } from "./types";
import { dirOf, hash01, isDown, lured, other, playing } from "./util";

const ev = (w: World, type: string, o: Record<string, unknown>) => w.bus.emit({ type, t: w.state.tick, ...o });

/** What has been done to this man, if anything. */
export function manOf(m: MatchState, a: Actor): ManMods | undefined {
  const md = m.mods;
  if (!md || !a.fb) return undefined;
  return md.team[a.fb.team].men?.[a.id];
}
/** Anybody on either side has had something done to him by name. */
export const anyMen = (m: MatchState): boolean => !!m.mods && (!!m.mods.team[0].men || !!m.mods.team[1].men);

/** Out of the play this tick: in the air on springs, celebrating, or in the crowd. */
export function busy(a: Actor, tick: number): boolean {
  const fb = a.fb!;
  return (fb.leap !== undefined && fb.leap.until > tick) || (fb.partyUntil ?? 0) > tick || (fb.orbitUntil ?? 0) > tick;
}

// ------------------------------------------------------------------ springs

const LEAP_P = 1 / (60 * 240);
/** Up he goes: `h` metres at the top, carried on by whatever speed he had (or `vx, vy`). */
export function leap(w: World, m: MatchState, a: Actor, h: number, opts: { fall?: boolean; flip?: boolean; vx?: number; vy?: number; ball?: boolean } = {}): void {
  const tick = w.state.tick, fb = a.fb!, t = 2 * Math.sqrt((2 * h) / TUNE.gravity);
  fb.leap = { from: tick, until: tick + Math.round(t * 60), h, fall: opts.fall, flip: opts.flip };
  if (opts.vx !== undefined) { a.vx = opts.vx; a.vy = opts.vy ?? 0; }
  if (m.ball.owner === a.id) { m.ball.owner = null; m.ball.held = false; m.ball.vx = a.vx * 0.6; m.ball.vy = a.vy * 0.6; m.ball.freeUntil = tick + 10; m.passTo = null; }
  ev(w, "fb_spring_leap", { by: a.id, team: fb.team, h: Math.round(h * 10) / 10, ball: !!opts.ball });
}
/** A man in the air: carried along, and down at the end (on his feet, or not). True while he is up. */
function stepLeap(w: World, m: MatchState, a: Actor): boolean {
  const tick = w.state.tick, fb = a.fb!, l = fb.leap!;
  if (tick < l.until) {
    a.x += a.vx * DT; a.y += a.vy * DT;
    if (!fb.orbitUntil) { a.x = Math.max(-HL - 3, Math.min(HL + 3, a.x)); a.y = Math.max(-HW - 3, Math.min(HW + 3, a.y)); }
    return true;
  }
  delete fb.leap;
  if (l.fall) { fb.stunUntil = Math.max(fb.stunUntil, tick + 100); a.vx *= 0.3; a.vy *= 0.3; ev(w, "fb_spring_fall", { by: a.id, team: fb.team }); }
  return false;
}

// ------------------------------------------------------------------ celebrations

const PARTY_GAP = 18 * 60, PARTY_MAX = 2, ORBIT_SECS = 40, ROUTINE_SECS = 25;
const KINDS = ["slide", "plane", "flag", "shirt", "kiss"] as const;
const corner = (a: Actor) => ({ x: (a.x >= 0 ? 1 : -1) * (HL - 0.6), y: (a.y >= 0 ? 1 : -1) * (HW - 0.6) });

/** He has just done something (or nothing): if he celebrates everything, he celebrates it. */
export function celebrate(w: World, m: MatchState, a: Actor, why: "pass" | "tackle" | "throw" | "nothing"): boolean {
  const s = w.state, tick = s.tick, fb = a.fb!, mm = manOf(m, a), r = s.rng.match;
  if (!mm?.party || fb.role === "GK" || fb.controlled || fb.boltAt || busy(a, tick) || isDown(a, tick) || (fb.partyNext ?? 0) > tick) return false;
  // (A man after the other ball has his mind on that: special.ts has him.)
  if (m.second && lured(m, a)) return false;
  if (m.phase !== "live" && why !== "throw") return false;
  const mates = playing(s, m, fb.team);
  if (mates.filter((o) => (o.fb!.partyUntil ?? 0) > tick).length >= PARTY_MAX) return false;
  if (!chance(r, why === "pass" ? 0.18 : why === "tackle" ? 0.5 : why === "throw" ? 0.6 : 1)) return false;
  // On springs: a backflip, and now and then one that clears the advertising boards.
  if (mm.spring && chance(r, 0.15) && !mates.some((o) => (o.fb!.orbitUntil ?? 0) > tick)) return orbit(w, m, a);
  const kind = KINDS[Math.floor(rnd(r) * KINDS.length)];
  const secs = kind === "flag" ? 4.5 : kind === "kiss" ? 2.2 : rndRange(r, 2.6, 3.6);
  fb.partyUntil = tick + Math.round(secs * 60); fb.partyKind = kind; fb.partyNext = tick + PARTY_GAP;
  const f = a.facing;
  if (kind === "slide") { fb.partyX = a.x + Math.cos(f) * 6; fb.partyY = a.y + Math.sin(f) * 6; }
  else if (kind === "flag") { const c = corner(a); fb.partyX = c.x; fb.partyY = c.y; }
  else if (kind === "shirt") { fb.partyX = a.x + Math.cos(f) * 14; fb.partyY = a.y + Math.sin(f) * 14; }
  else { fb.partyX = a.x; fb.partyY = a.y; }
  if (m.ball.owner === a.id) { m.ball.owner = null; m.ball.vx = a.vx * 0.3; m.ball.vy = a.vy * 0.3; m.ball.freeUntil = tick + 6; }
  ev(w, "fb_celebrate", { by: a.id, team: fb.team, kind, why });
  // Team-mates who celebrate everything pile on, now and then.
  let piled = 0;
  for (const o of mates) {
    if (o === a || piled >= 2 || !manOf(m, o)?.party || o.fb!.role === "GK" || busy(o, tick) || isDown(o, tick) || (o.fb!.partyNext ?? 0) > tick) continue;
    if (Math.hypot(o.x - a.x, o.y - a.y) > 8 || !chance(r, 0.45)) continue;
    o.fb!.partyUntil = fb.partyUntil; o.fb!.partyKind = "pile"; o.fb!.partyNext = tick + PARTY_GAP; o.fb!.partyX = fb.partyX; o.fb!.partyY = fb.partyY;
    if (m.ball.owner === o.id) { m.ball.owner = null; m.ball.freeUntil = tick + 6; }
    piled++;
  }
  if (piled) ev(w, "fb_celebrate", { by: a.id, team: fb.team, kind: "pile", why, n: piled });
  return true;
}

/** A goal, given (authority.ts ruleGoal): the scorer is away with it (down on his knees in a slide, arms out like an
 *  aeroplane, off to the corner flag, or the shirt over his head) and the nearest of his side go after him and pile on.
 *  Every real goal, whatever has or hasn't been done to the side (owner, 4 Dec: "ball into net, cheering,
 *  celebrations"). No dice: which one comes from who he is and what the score is, so a match nobody has interfered
 *  with rolls what it always rolled. */
export function celebrateGoal(w: World, m: MatchState, a: Actor, secs = 4.4): void {
  const s = w.state, tick = s.tick, fb = a.fb!;
  if (fb.status !== "playing" || fb.controlled || fb.boltAt || (fb.orbitUntil ?? 0) > tick || fb.leap) return;
  const GOAL = ["slide", "plane", "flag", "shirt"] as const, kind = GOAL[Math.floor(hash01(fb.number * 7 + m.score[0] * 3 + m.score[1], m.period * 131 + fb.goals) * GOAL.length)];
  // Away from the goal he has just scored in, to the touchline in front of the main stand (the dugouts' side),
  // unless he is right over by the other one.
  const gs = Math.sign(a.x) || 1, side = a.y > 14 ? 1 : -1;
  const until = tick + Math.round(secs * 60);
  fb.stunUntil = Math.min(fb.stunUntil, tick); fb.partyUntil = until; fb.partyKind = kind; fb.partyNext = tick + PARTY_GAP;
  a.facing = Math.atan2(side * 0.8, -gs * 0.6);
  if (kind === "flag") { fb.partyX = gs * (HL - 0.6); fb.partyY = side * (HW - 0.6); }
  else if (kind === "slide") { fb.partyX = a.x - gs * 5; fb.partyY = Math.max(-HW + 2, Math.min(HW - 2, a.y + side * 7)); }
  else { fb.partyX = Math.max(-HL + 2, Math.min(HL - 2, a.x - gs * 9)); fb.partyY = Math.max(-HW + 1.5, Math.min(HW - 1.5, a.y + side * 12)); }
  m.party = { team: fb.team, x: fb.partyX, y: fb.partyY, until };
  ev(w, "fb_celebrate", { by: a.id, team: fb.team, kind, why: "goal" });
  // The nearest four who can: after him, and on top of him when they get there.
  let piled = 0;
  const mates = playing(s, m, fb.team).filter((o) => o !== a && o.fb!.role !== "GK" && !o.fb!.controlled && !o.fb!.boltAt && !busy(o, tick) && !isDown(o, tick))
    .sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y));
  for (const o of mates.slice(0, 4)) {
    if (Math.hypot(o.x - a.x, o.y - a.y) > 34) break;
    o.fb!.partyUntil = until; o.fb!.partyKind = "pile"; o.fb!.partyNext = tick + PARTY_GAP; o.fb!.partyX = fb.partyX; o.fb!.partyY = fb.partyY;
    piled++;
  }
  if (piled) ev(w, "fb_celebrate", { by: a.id, team: fb.team, kind: "pile", why: "goal", n: piled });
}

/** INTO THE CROWD: springs and celebrations on the one man. A backflip that clears the boards. */
function orbit(w: World, m: MatchState, a: Actor): boolean {
  const tick = w.state.tick, fb = a.fb!, side = a.y >= 0 ? 1 : -1;
  // Towards the nearer touchline, and over it: into the front rows.
  const ty = side * (HW + 6.5), dy = ty - a.y, t = 2 * Math.sqrt((2 * 7) / TUNE.gravity);
  fb.partyNext = tick + PARTY_GAP * 3; fb.partyKind = "flip"; fb.partyUntil = 0;
  leap(w, m, a, 7, { flip: true, vx: (a.vx || 0) * 0.3, vy: dy / t });
  fb.orbitUntil = tick + Math.round(ORBIT_SECS * 60);
  ev(w, "fb_orbit", { by: a.id, team: fb.team, x: a.x, y: ty });
  return true;
}

/** A celebrating man: where he goes and how. True while he is at it. */
function stepParty(w: World, m: MatchState, a: Actor): boolean {
  const s = w.state, tick = s.tick, fb = a.fb!;
  if ((fb.partyUntil ?? 0) <= tick) { if (fb.partyKind) { delete fb.partyKind; fb.thinkAt = 0; if (fb.intent === "celebrate") fb.intent = "position"; } return false; }
  fb.intent = "celebrate";
  const k = fb.partyKind;
  let speed = 1;
  if (k === "kiss") { fb.tx = a.x; fb.ty = a.y; speed = 0.2; }
  else if (k === "plane") {
    // (After a goal: the ones coming to pile on follow him round.)
    if (m.party && m.party.until > tick && m.party.team === fb.team) { m.party.x = a.x; m.party.y = a.y; }
    // Arms out, a wide banking curve.
    const ang = a.facing + 0.045;
    fb.tx = a.x + Math.cos(ang) * 4; fb.ty = a.y + Math.sin(ang) * 4; speed = 0.95;
  } else if (k === "pile") {
    // Onto whoever started it.
    fb.tx = fb.partyX ?? a.x; fb.ty = fb.partyY ?? a.y; speed = 1;
    // (After a goal: wherever the scorer has got to, and not all on the one blade of grass.)
    if (m.party && m.party.until > tick && m.party.team === fb.team) { fb.tx = m.party.x + ((fb.number % 3) - 1) * 0.7; fb.ty = m.party.y + ((fb.number % 2) - 0.5) * 0.9; }
  } else { fb.tx = fb.partyX ?? a.x; fb.ty = fb.partyY ?? a.y; speed = k === "slide" ? 1.15 : 1; }
  fb.sprint = k !== "kiss";
  steerTo(a, tick, speed);
  return true;
}
/** Plain movement for a man the match isn't thinking for (a celebration). */
function steerTo(a: Actor, tick: number, speedScale: number): void {
  const fb = a.fb!, dx = fb.tx - a.x, dy = fb.ty - a.y, d = Math.hypot(dx, dy);
  const max = (TUNE.speedBase + TUNE.speedPace * fb.pace) * speedScale * (fb.sprint ? 1 : TUNE.jog);
  const want = d < 0.1 ? 0 : Math.min(max, (d / 0.8) * max + 0.3);
  const wx = d > 0 ? (dx / d) * want : 0, wy = d > 0 ? (dy / d) * want : 0;
  const ax = wx - a.vx, ay = wy - a.vy, al = Math.hypot(ax, ay), lim = TUNE.accel * DT;
  if (al > lim) { a.vx += (ax / al) * lim; a.vy += (ay / al) * lim; } else { a.vx = wx; a.vy = wy; }
  a.x += a.vx * DT; a.y += a.vy * DT;
  if (Math.hypot(a.vx, a.vy) > 0.6) a.facing = Math.atan2(a.vy, a.vx);
  void tick;
}

/** In the crowd: sat in the front row until he's passed back down; then he runs back on. True while away. */
function stepOrbit(w: World, m: MatchState, a: Actor): boolean {
  const tick = w.state.tick, fb = a.fb!;
  if ((fb.orbitUntil ?? 0) > tick) {
    if (!fb.leap) { a.vx = a.vy = 0; fb.intent = "celebrate"; }
    return true;
  }
  delete fb.orbitUntil; delete fb.partyKind;
  // Passed down to the edge of the pitch, and he jogs back on.
  a.y = Math.sign(a.y || 1) * (HW + 0.8); a.x = Math.max(-HL + 2, Math.min(HL - 2, a.x));
  fb.thinkAt = 0; fb.intent = "position"; fb.stunUntil = Math.max(fb.stunUntil, tick + 30);
  ev(w, "fb_orbit_back", { by: a.id, team: fb.team, x: a.x, y: a.y });
  return false;
}

/** THE ROUTINE: a decoy "goal" by a side that celebrates everything: all of them, keeper too, at the corner flag. */
export function routine(w: World, m: MatchState, team: TeamIdx, at: { x: number; y: number }): void {
  const s = w.state, tick = s.tick;
  const men = playing(s, m, team).filter((a) => !a.fb!.controlled && !a.fb!.boltAt && !(a.fb!.orbitUntil ?? 0));
  if (!men.some((a) => manOf(m, a)?.party)) return;
  const cx = Math.sign(at.x || 1) * (HL - 3), cy = Math.sign(at.y || 1) * (HW - 3);
  men.forEach((a, i) => {
    const fb = a.fb!;
    fb.partyUntil = tick + ROUTINE_SECS * 60; fb.partyKind = "routine"; fb.partyNext = fb.partyUntil + PARTY_GAP;
    // Two lines of five and the keeper at the front, by the flag.
    fb.partyX = cx - Math.sign(cx) * (1.2 + (i % 5) * 1.3); fb.partyY = cy - Math.sign(cy) * (1 + Math.floor(i / 5) * 1.5);
    if (m.ball.owner === a.id) { m.ball.owner = null; m.ball.held = false; m.ball.freeUntil = tick + 6; }
  });
  ev(w, "fb_routine", { team, x: cx, y: cy, n: men.length });
}

// ------------------------------------------------------------------ the pass chain (TEAMWORK)

/** A pass has reached a team-mate (ball.ts, at the moment of control). */
export function received(w: World, m: MatchState, a: Actor, from: Id): void {
  const s = w.state, fb = a.fb!, passer = s.actors[from];
  if (!passer?.fb || passer.fb.team !== fb.team) return;
  if (m.chain && m.chain.team === fb.team) {
    m.chain.n++;
    const team = playing(s, m, fb.team);
    if (m.chain.n >= 4 && m.chain.n % 3 === 1 && team.some((o) => manOf(m, o)?.talk === "team")) ev(w, "fb_pass_chain", { team: fb.team, n: m.chain.n });
  }
  celebrate(w, m, passer, "pass");
}
/** Passes strung together by this side since they won it. */
export const chainOf = (m: MatchState, t: TeamIdx): number => (m.chain && m.chain.team === t ? m.chain.n : 0);

// ------------------------------------------------------------------ the per-tick part

/** Run from stepMatch every tick. Returns at once in a match nobody has interfered with. */
export function stepPrep(w: World, m: MatchState): void {
  if (!anyMen(m) && !m.review && !m.gridlock) return;
  const s = w.state, tick = s.tick, r = s.rng.match;
  if (m.possession !== -1 && (!m.chain || m.chain.team !== m.possession)) m.chain = { team: m.possession, n: 0 };
  if (m.phase === "live") for (const t of [0, 1] as TeamIdx[]) {
    if (!m.mods?.team[t].men) continue;
    for (const a of playing(s, m, t)) {
      const mm = manOf(m, a), fb = a.fb!;
      if (!mm || fb.controlled || fb.boltAt || busy(a, tick) || isDown(a, tick) || (m.second && lured(m, a))) continue;
      // DISCIPLINE: the ball goes past a few yards off and he stays exactly where he was put (for the camera, now and then).
      if (mm.talk === "drill" && fb.role !== "GK" && tick - (m.drillAt ?? -1e9) > 60 * 25) {
        const d = Math.hypot(m.ball.x - a.x, m.ball.y - a.y);
        if (d > 4 && d < 9 && Math.hypot(a.vx, a.vy) < 0.6 && m.ball.owner && s.actors[m.ball.owner]?.fb?.team !== t) { m.drillAt = tick; ev(w, "fb_drill", { by: a.id, team: t }); continue; }
      }
      // Springs: at full tilt, now and then, up he goes.
      if (mm.spring && fb.role !== "GK" && Math.hypot(a.vx, a.vy) > 4.3 && chance(r, LEAP_P)) leap(w, m, a, rndRange(r, 3.5, 6), { fall: chance(r, 0.35), ball: m.ball.owner === a.id });
      // Celebrate everything: including nothing.
      else if (mm.party && chance(r, 1 / (60 * 90))) celebrate(w, m, a, "nothing");
    }
  }
}

/** The men the match isn't thinking for this tick: in the air, celebrating, in the crowd. ai.ts asks first. */
export function stepBusy(w: World, m: MatchState, a: Actor): boolean {
  const fb = a.fb!;
  if (fb.leap && stepLeap(w, m, a)) return true;
  if (fb.orbitUntil !== undefined) return stepOrbit(w, m, a);
  if (fb.partyKind) return stepParty(w, m, a);
  return false;
}

// ------------------------------------------------------------------ VAR

const REASONS = [
  "the scorer's armpit was offside", "a boot was the wrong colour in the build-up", "the ball may have been over the line in the previous half",
  "a team-mate's shadow was offside", "there was a handball in the dressing room", "the attacker's intention could not be established",
  "the kick-off before it was taken from the wrong blade of grass", "an earring was in an offside position", "the move began with a throw-in that cannot be found",
];
const CHECKS = ["CHECKING: GOAL", "CHECKING: POSSIBLE OFFSIDE", "CHECKING: POSSIBLE HANDBALL", "DRAWING THE LINES", "CHECKING: THE BUILD-UP", "CONSULTING THE LAWS", "CHECKING: THE PREVIOUS MATCH", "REDRAWING THE LINES", "AWAITING ADVICE"];

/** VAR is looking at this side's goals (or this man's). */
export function varCovers(m: MatchState, team: TeamIdx, actor: Id | null | undefined): boolean {
  const v = m.mods?.var;
  if (!v) return false;
  return v.some((x) => x.team === team && (x.ids === null || (!!actor && x.ids.includes(actor))));
}

/** authority.ts ruleGoal asks this first. "give": rule as usual; "wait": still under review (or gridlocked: said); "off": struck off. */
export function varGoal(w: World, m: MatchState, c: Candidate): "give" | "wait" | "off" {
  const s = w.state, tick = s.tick, r = s.rng.match;
  if (m.gridlock) {
    // Nothing can be given while VAR is stuck on the orange ball. It goes on the pile for the break.
    (m.unrecognised ??= []).push(c);
    ev(w, "fb_goal_pending", { team: c.team, by: c.actor, og: !!c.ownGoal, var: true });
    m.next = { type: "kickoff", team: other(c.team), x: 0, y: 0 };
    return "off";
  }
  if (m.review && m.review.c === c) {
    const rv = m.review;
    if (tick >= rv.next && tick < rv.until) { rv.step++; rv.next = tick + Math.round(rndRange(r, 3.5, 5.5) * 60); ev(w, "fb_var_check", { team: c.team, text: CHECKS[rv.step % CHECKS.length] }); }
    if (tick < rv.until) return "wait";
    delete m.review;
    if (chance(r, 0.6)) {
      const reason = REASONS[Math.floor(rnd(r) * REASONS.length)];
      ev(w, "fb_var_end", { team: c.team, by: c.actor, given: false, reason });
      ev(w, "fb_no_goal", { reason: "var", by: c.actor, team: c.team, official: m.officials.referee, why: reason });
      const defending = other(c.team);
      m.next = { type: "goal_kick", team: defending, x: -dirOf(m, defending) * HL, y: 0 };
      return "off";
    }
    ev(w, "fb_var_end", { team: c.team, by: c.actor, given: true });
    return "give";
  }
  if (c.reviewed || !varCovers(m, c.team, c.ownGoal ? null : c.actor)) return "give";
  if (m.review) return "wait";
  c.reviewed = true;
  m.review = { c, until: tick + Math.round(rndRange(r, 18, 30) * 60), next: tick + 150, step: 0 };
  ev(w, "fb_var_start", { team: c.team, by: c.actor, what: "goal", x: c.x, y: c.y });
  return "wait";
}

/** A penalty to a side VAR is watching: held while it looks, then overturned half the time (stepVarPen). */
export function varPenalty(w: World, m: MatchState, team: TeamIdx, victim: Id | null | undefined): boolean {
  if (!varCovers(m, team, victim) || m.review || !m.restart) return false;
  const tick = w.state.tick;
  m.restart.readyAt = Math.max(m.restart.readyAt, tick + 9 * 60);
  m.review = { c: { kind: "foul", t: tick, x: m.restart.x, y: m.restart.y, team, actor: victim ?? null }, until: tick + 8 * 60, next: tick + 150, step: 0, pen: true };
  ev(w, "fb_var_start", { team, by: victim ?? null, what: "penalty", x: m.restart.x, y: m.restart.y });
  return true;
}
/** The penalty review's end (from stepOfficials, every tick while one is on). */
export function stepVarPen(w: World, m: MatchState): void {
  const rv = m.review;
  if (!rv?.pen) return;
  const s = w.state, tick = s.tick, r = s.rng.match;
  if (m.phase !== "restart" || m.restart?.type !== "penalty") { delete m.review; return; }
  if (tick >= rv.next && tick < rv.until) { rv.step++; rv.next = tick + 200; ev(w, "fb_var_check", { team: rv.c.team, text: rv.step % 2 ? "CHECKING: POSSIBLE PENALTY" : "CHECKING: CONTACT" }); }
  if (tick < rv.until) return;
  delete m.review;
  if (!chance(r, 0.5)) { ev(w, "fb_var_end", { team: rv.c.team, by: rv.c.actor, given: true, pen: true }); m.restart.readyAt = Math.min(m.restart.readyAt, tick + 60); return; }
  const team = rv.c.team, dir = dirOf(m, team), y = Math.max(-PITCH.boxW / 2 + 1, Math.min(PITCH.boxW / 2 - 1, m.restart.y));
  ev(w, "fb_var_end", { team, by: rv.c.actor, given: false, pen: true, reason: "the contact began outside the area, in the opinion of the technology" });
  m.restart = null;
  beginRestart(w, m, "free_kick", team, dir * (HL - PITCH.boxL - 1), y, 3);
}

/** VAR GRIDLOCK: the decoy's "goal" by a side VAR is watching. VAR takes it under review and cannot get out. */
export function gridlock(w: World, m: MatchState, team: TeamIdx, men: Id[]): void {
  if (m.gridlock || !(m.mods?.var ?? []).some((v) => v.team === team && (v.ids === null || v.ids.some((id) => men.includes(id))))) return;
  m.gridlock = { team, from: w.state.tick };
  ev(w, "fb_var_gridlock", { team });
}
/** The break: VAR comes out of it and rules on the pile at once: the side it was watching struck off, the rest given. */
export function endGridlock(w: World, m: MatchState, settle: (give: (c: Candidate) => boolean) => [number, number]): void {
  const g = m.gridlock;
  if (!g) return;
  delete m.gridlock;
  const had = (m.unrecognised ?? []).length;
  const given = settle((c) => c.team !== g.team);
  ev(w, "fb_var_gridlock_end", { team: g.team, given, struck: had - given[0] - given[1] });
}
