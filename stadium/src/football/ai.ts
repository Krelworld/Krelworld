// What each footballer decides to do, and how he moves.
import { chance, gauss, rnd, rndRange } from "../core/rng";
import { DT, type Actor } from "../core/types";
import { clamp, pointSegment } from "../core/vec";
import type { World } from "../core/world";
import { maybePhantomFoul } from "./authority";
import { hasProp, moveItem } from "../core/items";
import { offField, queueSub } from "./restarts";
import { kick, passTo, shootAt } from "./ball";
import { FORMATIONS, HL, HW, PITCH, TUNE } from "./config";
import { busy, celebrate, chainOf, stepBusy } from "./prep";
import type { ManMods, MatchState, TeamIdx, TeamMods } from "./types";
import { dirOf, hash01, inBox, intercept, isDown, keeperOf, lured, other, playing, topSpeed } from "./util";

const tmp = { x: 0, y: 0 };

/** Rough chance of scoring from here: distance, angle, and bodies in the way. */
export function shotValue(x: number, y: number, dir: number, opps: Actor[]): number {
  const gx = dir * HL;
  const d = Math.hypot(gx - x, y);
  const a1 = Math.atan2(PITCH.goalW / 2 - y, Math.abs(gx - x)), a2 = Math.atan2(-PITCH.goalW / 2 - y, Math.abs(gx - x));
  const ang = Math.abs(a1 - a2);
  let v = 0.95 * Math.exp(-d / 6.5) * clamp(ang / 0.45, 0.2, 1);
  for (const o of opps) {
    if (o.fb!.role === "GK") continue;
    const ps = pointSegment(o.x, o.y, x, y, gx, 0);
    if (ps.d < 0.9 && ps.t * d < 9 && ps.t > 0.02) v *= 0.55;
  }
  return v;
}

/** The furthest forward an attacker of `team` can stand without being offside (team frame x). */
export function offsideLine(m: MatchState, opps: Actor[], dir: number): number {
  let a = -99, b = -99;
  for (const o of opps) { const x = o.x * dir; if (x > a) { b = a; a = x; } else if (x > b) b = x; }
  return Math.max(b, m.ball.x * dir, 0);
}

/** Where this player's formation slot wants him, given where the ball is. */
export function slotTarget(m: MatchState, a: Actor, attacking: boolean, offLine: number, ballX = m.ball.x, ballY = m.ball.y): { x: number; y: number } {
  const fb = a.fb!, team = m.teams[fb.team], dir = dirOf(m, fb.team);
  const slot = FORMATIONS[team.formation][fb.slot] ?? FORMATIONS[team.formation][6];
  const bx = ballX * dir, by = ballY * dir;
  const shift = clamp(bx * 0.55 + (attacking ? 5 : -4) + team.mentality * 4, -HL * 0.5, HL * 0.52);
  let px = slot.x * HL * 0.6 + shift;
  let py = slot.y * HW * (attacking ? 0.92 : 0.72) + by * 0.28;
  if (fb.role === "FWD") {
    if (attacking && bx > -12) px = Math.max(px, Math.min(offLine - 0.6, bx + 16));
    else px = Math.max(px, -4);
  } else if (fb.role === "DEF") {
    if (!attacking) px = Math.min(px, Math.max(bx - 5, -HL + 6));
    px = Math.min(px, HL * 0.15 + team.mentality * 6);
  } else if (attacking && bx > 8) {
    px = Math.max(px, bx - 9 + slot.x * 6);
  }
  if (attacking && px > bx) px = Math.min(px, offLine - 0.6 + (fb.role === "FWD" ? ((a.fb!.number * 7 + Math.floor(m.clock / 4)) % 5) * 0.32 - 0.3 : 0));
  px = clamp(px, -HL + 2.5, HL - 2.5);
  py = clamp(py, -HW + 1.5, HW - 1.5);
  return { x: px * dir, y: py * dir };
}

/** Move towards the player's target with limited acceleration. */
export function steer(a: Actor, tick: number, speedScale = 1, arrive = 1.2, accelScale = 1): void {
  const fb = a.fb!;
  if (fb.controlled) return; // whoever is at the controls moves him
  if (isDown(a, tick)) { a.vx *= 0.8; a.vy *= 0.8; a.x += a.vx * DT; a.y += a.vy * DT; return; }
  const dx = fb.tx - a.x, dy = fb.ty - a.y, d = Math.hypot(dx, dy);
  const max = topSpeed(a, tick) * (fb.sprint ? 1 : TUNE.jog) * speedScale;
  const want = d < 0.08 ? 0 : Math.min(max, (d / arrive) * max + 0.4);
  const wx = d > 0 ? (dx / d) * want : 0, wy = d > 0 ? (dy / d) * want : 0;
  const ax = wx - a.vx, ay = wy - a.vy, al = Math.hypot(ax, ay), lim = TUNE.accel * DT * accelScale;
  if (al > lim) { a.vx += (ax / al) * lim; a.vy += (ay / al) * lim; } else { a.vx = wx; a.vy = wy; }
  a.x += a.vx * DT; a.y += a.vy * DT;
  const sp = Math.hypot(a.vx, a.vy);
  if (sp > 0.6) a.facing = Math.atan2(a.vy, a.vx);
  // Running tires you out; standing lets you recover a little.
  const effort = sp / (TUNE.speedBase + TUNE.speedPace);
  fb.fatigue = clamp(fb.fatigue + (effort * effort * 0.0016 * (1.5 - fb.stamina) - 0.00012) * DT * 6, 0, 1);
}

interface PassOption { mate: Actor; x: number; y: number; u: number; loft: boolean; D: number }

/** Score every team-mate as a pass target and return the best. */
export function bestPass(w: World, m: MatchState, a: Actor, mates: Actor[], opps: Actor[], offLine: number, opts: { maxD?: number; noOffside?: boolean } = {}): PassOption | null {
  const fb = a.fb!, dir = dirOf(m, fb.team), rng = w.state.rng.match, b = m.ball;
  const tm = m.mods ? m.mods.team[fb.team] : null;
  let best: PassOption | null = null;
  for (const mate of mates) {
    if (mate.id === a.id || isDown(mate, w.state.tick)) continue;
    const mfb = mate.fb!;
    // Running off the pitch, or a man they've given up on: he doesn't get it.
    if (mfb.boltAt || (tm && tm.shun === mate.id)) continue;
    const variants = mfb.role === "FWD" && mate.x * dir > -5 && offLine < HL - 13 ? 2 : 1;
    for (let v = 0; v < variants; v++) {
      // v = 1: a ball into space behind the defence for him to run on to.
      const lead = v === 1 ? rndRange(rng, 6, 11) : 0;
      const tx = mate.x + mate.vx * 0.45 + dir * lead, ty = mate.y + mate.vy * 0.45;
      const D = Math.hypot(tx - b.x, ty - b.y);
      if (D < 4 || D > (opts.maxD ?? 44)) continue;
      const mg = mate.x * dir - offLine;
      if (!opts.noOffside && mate.x * dir > b.x * dir && mg > 0.3 + Math.abs(gauss(rng)) * 0.9) continue;
      const progress = clamp(((tx - b.x) * dir) / 20, -0.7, 1);
      let risk = 0, open = 8;
      for (const o of opps) {
        const ps = pointSegment(o.x, o.y, b.x, b.y, tx, ty);
        const reach = ps.d - ps.t * D * 0.27;
        if (ps.t > 0.04) risk += reach < 0.7 ? 1 : clamp(1 - (reach - 0.7) / 2.6, 0, 1) * 0.3;
        const od = Math.hypot(o.x - tx, o.y - ty);
        if (od < open) open = od;
      }
      let loft = false;
      if (risk >= 0.9 && D > 20 && open > 4) { loft = true; risk = 0.6 + (open < 5.5 ? 0.2 : 0); }
      if (D > 26) loft = true;
      let u = 0.3 + 0.42 * progress + 0.25 * (open / 8) - 0.78 * risk - (D > 28 ? 0.12 : 0) - (loft ? 0.18 : 0);
      u += shotValue(tx, ty, dir, opps) * 1.3;
      if (v === 1) u += 0.1;
      if (mfb.role === "GK") u -= 0.35;
      if (mfb.star) u += 0.06;
      if (tm && tm.feed > 0 && tm.clumsy.includes(mate.id)) u += 0.35 * tm.feed;
      if (!best || u > best.u) best = { mate, x: tx, y: ty, u, loft, D };
    }
  }
  return best;
}

/** How much worse (or better) this man's aim is for what's been done to his side. 1 = as he always was. */
function aimOf(tm: TeamMods | null, a: Actor): number {
  if (!tm) return 1;
  return (1 + 0.9 * tm.lost + 0.3 * tm.ragged + 0.25 * tm.hyper - 0.1 * tm.keen) * (tm.clumsy.includes(a.id) ? 2.2 : 1);
}

function doPass(w: World, m: MatchState, a: Actor, p: PassOption, pressure: boolean): void {
  const tm = m.mods ? m.mods.team[a.fb!.team] : null;
  passTo(w, m, a, p.x, p.y, { loft: p.loft, pressure, wild: tm ? aimOf(tm, a) : undefined });
  m.passTo = p.mate.id;
}

function doShoot(w: World, m: MatchState, a: Actor, opps: Actor[], pressure: boolean): void {
  const fb = a.fb!, dir = dirOf(m, fb.team), rng = w.state.rng.match;
  const gk = opps.find((o) => o.fb!.role === "GK");
  const side = gk ? (gk.y > 0 ? -1 : 1) : chance(rng, 0.5) ? 1 : -1;
  const aimY = (chance(rng, 0.78) ? side : -side) * rndRange(rng, PITCH.goalW / 2 - 1.3, PITCH.goalW / 2 - 0.55);
  const d = Math.hypot(dir * HL - a.x, a.y);
  const tm = m.mods ? m.mods.team[fb.team] : null, mm = tm?.men?.[a.id];
  // Springs: he gets everything behind it, and has no idea where it's going.
  const speed = rndRange(rng, 19, 23) + fb.shooting * 3 + (mm?.spring ? 3 : 0);
  // (ME ME ME from distance: blasted, and mostly nowhere near.)
  const spread = (pressure ? 1.35 : 1) * (1 + d / 60) * (mm?.spring ? 1.3 : 1) * (mm?.talk === "me" && d > 18 ? 2.2 : 1);
  if (mm?.talk === "me" && d > 18) w.bus.emit({ type: "fb_greedy", t: s0(w), by: a.id, team: fb.team });
  shootAt(w, m, a, dir, aimY, rndRange(rng, 0.15, 1.5), speed, "shot", tm ? spread * (0.6 + 0.4 * aimOf(tm, a)) : spread);
}

const s0 = (w: World) => w.state.tick;

/** The man on the ball chooses: shoot, pass, run with it, or get rid. */
function carrierThink(w: World, m: MatchState, a: Actor, mates: Actor[], opps: Actor[], offLine: number): void {
  const s = w.state, tick = s.tick, fb = a.fb!, rng = s.rng.match, dir = dirOf(m, fb.team), team = m.teams[fb.team];
  const held = tick - fb.gotBallAt;
  let dn = 99, nearest: Actor | null = null;
  for (const o of opps) { const d = Math.hypot(o.x - a.x, o.y - a.y); if (d < dn) { dn = d; nearest = o; } }
  const pressure = dn < 2.7;
  const xg = shotValue(a.x, a.y, dir, opps);
  const ment = team.mentality;
  const tm = m.mods ? m.mods.team[fb.team] : null, mm: ManMods | undefined = tm?.men?.[a.id];
  let bar = 0.105 - ment * 0.02;
  if (mm && fb.role !== "GK") {
    // MANNERS: somebody close wants it, and it would be rude not to.
    if (mm.talk === "polite" && nearest && dn < 1.5 && chance(rng, 0.04)) {
      m.ball.owner = nearest.id; m.ball.lastTouch = nearest.id; m.ball.lastTouchTeam = nearest.fb!.team; m.possession = nearest.fb!.team; nearest.fb!.gotBallAt = tick; m.passTo = null;
      w.bus.emit({ type: "fb_polite", t: tick, by: a.id, on: nearest.id, team: fb.team, kind: "give" });
      return;
    }
    // ME ME ME: from anywhere at all.
    if (mm.talk === "me") bar = 0.016;
    // TEAMWORK: nobody shoots until it's been round everybody.
    if (mm.talk === "team" && chainOf(m, fb.team) < 6) bar = 9;
  }
  if (tm) {
    // Up for it: he'll have a go from further out than is wise.
    bar -= 0.03 * tm.keen + 0.02 * tm.hyper;
    if (fb.role !== "GK" && held >= 4) {
      // Wrong boots: the ball gets away from him.
      if (tm.clumsy.length && tm.clumsy.includes(a.id) && chance(rng, 0.1)) {
        kick(w, m, a, a.x + Math.cos(a.facing) * 5 + gauss(rng) * 2, a.y + Math.sin(a.facing) * 5 + gauss(rng) * 2, rndRange(rng, 4.5, 7), 0, "clear");
        fb.kickLock = tick + 34; m.passTo = null;
        w.bus.emit({ type: "fb_heavy_touch", t: tick, by: a.id, team: fb.team });
        return;
      }
      // No idea what he's doing, and once in a while that's unplayable: a hit from nowhere the keeper never saw coming.
      if (tm.lost > 0 && a.x * dir > 2 && a.x * dir < HL - 9 && chance(rng, 0.006 * tm.lost)) {
        const aimY = (chance(rng, 0.5) ? 1 : -1) * rndRange(rng, 1.2, PITCH.goalW / 2 - 0.5);
        shootAt(w, m, a, dir, aimY, rndRange(rng, 0.4, 1.7), rndRange(rng, 23, 26), "shot", 0.7);
        const gk = keeperOf(s, m, other(fb.team));
        if (gk && gk.fb!.diveAt) gk.fb!.diveAt += 16;
        w.bus.emit({ type: "fb_fluke", t: tick, by: a.id, team: fb.team });
        return;
      }
    }
  }

  if (held >= 6) {
    const want = xg > bar || (xg > 0.035 && chance(rng, 0.035 + 0.03 * Math.max(0, ment) + (fb.star ? 0.02 : 0)));
    if (want) {
      // Square it if someone is much better placed.
      let better: PassOption | null = null;
      if (xg < 0.3) {
        const p = bestPass(w, m, a, mates, opps, offLine, { maxD: 16 });
        if (p && shotValue(p.x, p.y, dir, opps) > xg * 1.8 && p.u > 0.5) better = p;
      }
      if (better) doPass(w, m, a, better, pressure); else doShoot(w, m, a, opps, pressure);
      return;
    }
  }

  // Take a touch or two before looking up, unless someone is closing in.
  const settle = 26 + ((a.fb!.number * 13 + fb.gotBallAt) % 40);
  const look = held >= (pressure ? 16 : settle);
  let pass = look || held >= 22 ? bestPass(w, m, a, mates, opps, offLine) : null;
  // ME ME ME: he passes when there's nothing else left in the world to do.
  if (mm?.talk === "me" && fb.role !== "GK" && pass && !(pressure && held > 40)) pass = null;
  // TEAMWORK: any pass at all beats keeping it.
  // TEAMWORK: any pass at all beats keeping it, and the sooner the better.
  if (mm?.talk === "team" && fb.role !== "GK") { if (!pass && held >= 10) pass = bestPass(w, m, a, mates, opps, offLine); if (pass) pass.u += 0.8; }
  // Confused: he's sure somebody was meant to be there. He passes to whoever is.
  if (tm && tm.lost > 0 && pass && mates.length > 2 && chance(rng, 0.3 * tm.lost)) {
    const o = mates[Math.floor(rnd(rng) * mates.length)];
    if (o !== a && o.fb!.role !== "GK" && !o.fb!.boltAt) pass = { mate: o, x: o.x, y: o.y, u: 9, loft: false, D: Math.hypot(o.x - a.x, o.y - a.y) };
  }

  // Out wide in the final third with bodies in the box: swing a cross in.
  if (look && fb.role !== "GK" && a.x * dir > HL - 17 && Math.abs(a.y) > 8.5) {
    let inBoxMates = 0;
    for (const o of mates) if (o !== a && inBox(o.x, o.y, dir)) inBoxMates++;
    if (inBoxMates >= 1 && chance(rng, 0.2 + 0.08 * inBoxMates + (pressure ? 0.15 : 0))) {
      passTo(w, m, a, dir * (HL - rndRange(rng, 4.5, 9)), -Math.sign(a.y) * rndRange(rng, -2.5, 3), { loft: true, kind: "cross", pressure });
      m.passTo = null;
      return;
    }
  }
  // How inviting is the grass ahead?
  let ahead = 12;
  for (const o of opps) {
    const fx = (o.x - a.x) * dir, fy = Math.abs(o.y - a.y);
    if (fx > 0 && fy < 3.5 && fx < ahead) ahead = fx;
  }
  const ownThird = a.x * dir < -HL / 3;
  let dribbleU = 0.44 + 0.24 * clamp(ahead / 10, 0, 1) + 0.25 * (fb.control - 0.6) + (fb.role === "FWD" ? 0.08 : 0)
    - (pressure ? 0.28 : 0) - Math.min(held / 260, 0.3) - (ownThird ? 0.12 : 0) + (fb.wiredUntil > tick ? 0.25 : 0);
  if (fb.role === "GK") dribbleU = -1;

  if (pass && pass.u > dribbleU + (look ? 0 : 0.35)) { doPass(w, m, a, pass, pressure); return; }
  if (pressure && ownThird && (!pass || pass.u < 0.2)) {
    // Row Z. Near his own byline he will settle for a corner or a throw.
    if (a.x * dir < -HL + 9 && chance(rng, 0.5)) kick(w, m, a, a.x - dir * 6, a.y + (a.y > 0 ? 1 : -1) * 14, rndRange(rng, 12, 16), rndRange(rng, 2, 5), "clear");
    else kick(w, m, a, a.x + dir * rndRange(rng, 22, 34), a.y + (a.y > 0 ? 1 : -1) * rndRange(rng, 0, 14), rndRange(rng, 17, 21), rndRange(rng, 6, 9), "clear");
    return;
  }
  if (fb.role === "GK" && pass) { doPass(w, m, a, pass, pressure); return; }

  // Run with it: towards goal, bending away from the nearest defender in the way.
  let ty = a.y + (0 - a.y) * (a.x * dir > HL * 0.45 ? 0.5 : 0.08);
  if (nearest && (nearest.x - a.x) * dir > -0.5 && dn < 5) ty += (a.y >= nearest.y ? 1 : -1) * (5.5 - dn) * 1.4;
  fb.tx = clamp(a.x + dir * 7, -HL + 1, HL - 1);
  fb.ty = clamp(ty, -HW + 1.2, HW - 1.2);
  fb.sprint = ahead > 4 || dn > 3.5;
}

/** One man sends another flying: nobody is going to rule on it, so it's settled on the spot. Cartoon physics:
 *  he goes a long way and he gets up again. */
function clatter(w: World, m: MatchState, a: Actor, victim: Actor, power: number, offBall: boolean): void {
  const tick = w.state.tick, vf = victim.fb!;
  const dx = victim.x - a.x, dy = victim.y - a.y, d = Math.hypot(dx, dy) || 1, sp = 16 + 34 * power;
  vf.stunUntil = Math.max(vf.stunUntil, tick + 60 + Math.floor(150 * power));
  victim.vx = (dx / d) * sp; victim.vy = (dy / d) * sp;
  w.bus.emit({ type: "fb_clattered", t: tick, by: a.id, on: victim.id, team: a.fb!.team, power, offBall });
}

/** A man stamping on a head or carrying on at a body sees it through, whistle or no whistle (restarts.ts asks
 *  this too: at a stoppage he was walking off to his place for the free kick, leaving the body). True while he is. */
export function unfinished(w: World, m: MatchState, a: Actor, sp = 1): boolean {
  const fb = a.fb!;
  if (m.phase !== "live" && m.phase !== "restart") { fb.finish = undefined; if (fb.butcher) butcherDone(w, m, a); return false; }
  if (fb.finish && finishOff(w, m, a, sp)) return true;
  if (fb.butcher && butcher(w, m, a)) return true;
  return false;
}
function butcherDone(w: World, m: MatchState, a: Actor): void {
  const tick = w.state.tick, fb = a.fb!, v = w.state.actors[fb.butcher!.on];
  // (Done: now the referee takes it in. Or VAR. A moment after, so the booth has finished with it first.)
  if (v) m.pending.push({ kind: "foul", t: tick + 150, x: v.x, y: v.y, team: fb.team, actor: a.id, victim: v.id, severity: 2.4 });
  fb.butcher = undefined; fb.assaultAt = tick + 60 * 5;
}

/** Back to the man he floored, and the boot comes down on his head: twice, and the third time it goes (the stadium
 *  hears `fb_headstamp` final and he's dead, knife.ts). The referee, or VAR, takes it in afterwards. */
function finishOff(w: World, m: MatchState, a: Actor, sp: number): boolean {
  const s = w.state, tick = s.tick, fb = a.fb!, f = fb.finish!, v = s.actors[f.on];
  // (Gone, got up, or he's been at it too long: he leaves it. Not only a footballer's head: the referee's, when he has
  // floored him for a card, ai.ts defying; the lion's on the touchline.)
  const up = (o: Actor) => (o.fb ? o.fb.status === "playing" && !isDown(o, tick) : o.downUntil <= tick);
  if (!v || v.splat || v.hiddenIn || (!v.fb && !v.off && !f.what) || tick > f.until || (!v.dead && up(v))) { fb.finish = undefined; return false; }
  // (Beats, so it reads: he steps off him, looks, walks back; three stamps half a second apart; stands over it.
  // Critic, 3 Dec: "over in under a second; you cannot say who did it".)
  if (tick < f.at) {
    const dx = a.x - v.x, dy = a.y - v.y, dd = Math.hypot(dx, dy) || 1;
    fb.tx = v.x + (dx / dd) * 2; fb.ty = v.y + (dy / dd) * 2; fb.sprint = false; steer(a, tick, 0.35, 0.6);
    if (tick > f.at - 20) a.facing = Math.atan2(v.y - a.y, v.x - a.x);
    return true;
  }
  const d = Math.hypot(v.x - a.x, v.y - a.y);
  if (d > 0.85) { fb.intent = "press"; fb.sprint = false; fb.tx = v.x; fb.ty = v.y; steer(a, tick, 0.45, 0.3); return true; }
  a.vx = a.vy = 0; a.facing = Math.atan2(v.y - a.y, v.x - a.x);
  if (tick < f.next) return true;
  const last = f.n >= (f.of ?? 3) - 1;
  fb.strike = { kind: "kick", until: tick + 22, on: v.id };
  w.bus.emit({ type: "fb_headstamp", t: tick, by: a.id, on: v.id, team: fb.team, n: f.n, final: last, x: v.x, y: v.y, official: !!v.off || undefined, what: f.what, card: m.defy?.by === a.id || undefined });
  // (Whoever isn't a footballer stays down while it goes on.)
  if (!v.fb) v.downUntil = Math.max(v.downUntil, tick + 60 * (last ? 40 : 4));
  if (!last) { f.n++; f.next = tick + 34; return true; }
  v.splat = tick; if (v.fb) v.fb.stunUntil = Math.max(v.fb.stunUntil, tick + 60 * 40); v.vx = v.vy = 0;
  // (And he stands over it a moment before he goes.)
  fb.finish = undefined; fb.assaultAt = tick + 60 * 4; fb.strike = { kind: "kick", until: tick + 75, on: v.id };
  if (v.fb) m.pending.push({ kind: "foul", t: tick + 120, x: v.x, y: v.y, team: fb.team, actor: a.id, victim: v.id, severity: 2.4 });
  else if (v.id === m.officials.referee) refKilled(w, m, a, v, "stamp");
  return true;
}

/** The referee, killed by a player: there is nobody to play to, so it stops (owner, 4 Dec: "the referee killing as a set
 *  piece"; the audit: on screen three seconds, play never stopped, a goal given 45 s later). It stays stopped until
 *  somebody has taken the whistle (authority.ts stepRefKilled). */
function refKilled(w: World, m: MatchState, by: Actor, ref: Actor, how: "stab" | "stamp"): void {
  const tick = w.state.tick, card = m.defy?.by === by.id ? m.defy.card : undefined;
  if (ref.off) ref.off.incapacitated = true;
  delete m.defy;
  if (m.refKilled || (m.mods && m.mods.lawless) || (m.phase !== "live" && m.phase !== "restart")) return;
  m.refKilled = { ref: ref.id, by: by.id, at: tick, x: ref.x, y: ref.y };
  w.bus.emit({ type: "fb_ref_killed", t: tick, by: by.id, on: ref.id, team: by.fb!.team, how, card, x: ref.x, y: ref.y });
  if (!m.halted) { m.halted = "ref_killed"; w.bus.emit({ type: "fb_halted", t: tick, reason: "ref_killed" }); }
}

/** Taken up with something that isn't football (stadium/story.ts `pose`): to his spot, then still there, facing whoever
 *  it's with, till it's over (or he's knocked down). True while it lasts. */
export function posed(w: World, m: MatchState, a: Actor): boolean {
  const fb = a.fb!, p = fb.pose!, tick = w.state.tick, b = m.ball;
  if (tick >= p.until || fb.status !== "playing" || a.dead) { fb.pose = undefined; return false; }
  if (isDown(a, tick)) { steer(a, tick); return true; }
  if (b.owner === a.id) { b.owner = null; b.held = false; }
  const d = Math.hypot(p.x - a.x, p.y - a.y);
  if (d > 0.3) { fb.tx = p.x; fb.ty = p.y; fb.sprint = d > 6; fb.intent = "position"; steer(a, tick, 0.75, 0.4); return true; }
  a.vx = a.vy = 0; a.x += (p.x - a.x) * 0.2; a.y += (p.y - a.y) * 0.2;
  const o = p.with ? w.state.actors[p.with] : undefined;
  if (o) a.facing = Math.atan2(o.y - a.y, o.x - a.x);
  return true;
}

/** Gone for the lion on the touchline (assault, `prey`): a stoppage in a match he is no longer playing is nothing to
 *  him, and he carries on through it (restarts.ts). (Filmed and simmed 4 Dec: the whistle went for some other foul
 *  each time he was a yard from him, and he trotted back to his place.) True while he's at it. */
export function chasingPrey(w: World, m: MatchState, a: Actor): boolean {
  const fb = a.fb!, tick = w.state.tick, on = fb.assault?.on;
  if (!on || !m.mods?.prey?.some((q) => q.id === on)) return false;
  const t = w.state.actors[on];
  if (!t || t.dead || t.hiddenIn || t.downUntil > tick || tick > fb.assault!.until || isDown(a, tick)) { fb.assault = undefined; return false; }
  fb.intent = "press"; fb.sprint = true; fb.tx = t.x; fb.ty = t.y;
  if (Math.hypot(t.x - a.x, t.y - a.y) < 1.05) { a.vx = a.vy = 0; strike(w, m, a, t); fb.assault = undefined; fb.assaultAt = tick + 60 * 4; return true; }
  steer(a, tick, 1.1, 0.35);
  return true;
}

/** Shown a card and not having it (authority.ts defies): he looks at it for a second, the referee still holding it
 *  up; then he goes at him. The blade, if he has one; without, he puts him on the floor and the boot does the rest.
 *  True while he's at it (restarts.ts and stepPlayers ask: he isn't walking to his place for the free kick). */
export function defying(w: World, m: MatchState, a: Actor): boolean {
  const s = w.state, tick = s.tick, fb = a.fb!, d = m.defy;
  if (!d || d.by !== a.id) return false;
  const ref = s.actors[d.on];
  if (!ref) return false;
  if (isDown(a, tick)) { steer(a, tick); return true; }
  if (d.struck) {
    // The referee is on the floor: the boot, till his head goes (finishOff ends it: refKilled).
    if (fb.finish && finishOff(w, m, a, 1)) return true;
    delete m.defy;
    return false;
  }
  // (Two seconds of it: the card up, the man looking at it, and the booth with time to say so.)
  if (tick < d.at + 120) {
    // The card is up. He looks at it. He looks at the referee.
    a.vx *= 0.7; a.vy *= 0.7; a.x += a.vx * DT; a.y += a.vy * DT;
    a.facing = Math.atan2(ref.y - a.y, ref.x - a.x);
    return true;
  }
  fb.intent = "press"; fb.sprint = true; fb.tx = ref.x; fb.ty = ref.y;
  if (Math.hypot(ref.x - a.x, ref.y - a.y) < 1.05) {
    a.vx = a.vy = 0;
    strike(w, m, a, ref, true);
    // (No blade: he's down, and the boot follows. With one, strike has already ended it.)
    // (And the stand-off lasts while he finishes it: it ran out under him, and he was sent off with the man still alive. Test, 6 Dec.)
    if (m.defy) { m.defy.struck = true; m.defy.until = Math.max(m.defy.until, tick + 60 * 9); fb.finish = { on: ref.id, at: tick + 55, n: 0, next: tick + 55, until: tick + 60 * 8 }; }
    return true;
  }
  steer(a, tick, 1.12, 0.35);
  return true;
}

const PARTS = ["ear", "nose", "fingers", "eyes", "throat", "scalp"] as const;
/** The man he's killed: he stays over him and carries on with the blade. Play goes on round him. */
function butcher(w: World, m: MatchState, a: Actor): boolean {
  const s = w.state, tick = s.tick, fb = a.fb!, b = fb.butcher!, v = s.actors[b.on], rng = s.rng.match;
  if (!v || v.hiddenIn || tick > b.until) { butcherDone(w, m, a); return false; }
  const d = Math.hypot(v.x - a.x, v.y - a.y);
  if (d > 0.8) { fb.tx = v.x; fb.ty = v.y; steer(a, tick, 2.5, 0.3); return true; }
  a.vx = a.vy = 0; a.facing = Math.atan2(v.y - a.y, v.x - a.x);
  if (tick < b.next) return true;
  // (The face first, so the booth has something to say; then wherever.)
  const part = b.n === 0 ? "face" : PARTS[Math.floor(rnd(rng) * PARTS.length)];
  fb.strike = { kind: "stab", until: tick + 24, on: v.id };
  w.bus.emit({ type: "fb_mutilate", t: tick, by: a.id, on: v.id, team: fb.team, n: b.n, part, x: v.x, y: v.y });
  b.n++; b.next = tick + Math.round(rndRange(rng, 26, 44));
  return true;
}

/** In him, in the middle of play. He goes down and stays down; he's carried off at the next stoppage, and the referee,
 *  if he sees it, sends the other one off (with the knife still in his hand). */
function stab(w: World, m: MatchState, a: Actor, victim: Actor, forced?: string): void {
  const tick = w.state.tick, vf = victim.fb!;
  vf.stunUntil = Math.max(vf.stunUntil, tick + 60 * 40);
  victim.vx = victim.vy = 0;
  // (Owner, 3 Dec: "sometimes they'll continue stabbing/mutilating players when they're dead".) Now and then he
  // stays and carries on at the body; the referee takes it all in when he's done. (Decided before it's said, so
  // the view knows to stay on it.)
  const mm = m.mods?.team[a.fb!.team].men?.[a.id];
  // How (owner, 4 Dec: "there should also be throat slitting, gutting and decapitation"): in, across the throat, opened
  // up, or the head off. With the head off there's nothing left to carry on at.
  const r = rnd(w.state.rng.match), how = forced ?? (r < 0.25 ? "stab" : r < 0.55 ? "throat" : r < 0.8 ? "gut" : "behead");
  if (how === "behead" || how === "skull") { victim.splat = tick; }
  const stays = !forced && how !== "behead" && chance(w.state.rng.match, mm?.talk === "kill" ? 0.55 : 0.35);
  // (A second between the thrust and the first cut: the stab gets its own beat. Critic, 3 Dec.)
  if (stays) a.fb!.butcher = { on: victim.id, until: tick + Math.round(rndRange(w.state.rng.match, 7, 9) * 60), next: tick + 60, n: 0 };
  w.bus.emit({ type: "fb_stabbed", t: tick, by: a.id, on: victim.id, team: a.fb!.team, x: victim.x, y: victim.y, stays, how });
  // (The referee stops it a few seconds later, when he's taken in what he's seen: the man on the floor first.)
  if (!stays) m.pending.push({ kind: "foul", t: tick + 150, x: victim.x, y: victim.y, team: a.fb!.team, actor: a.id, victim: victim.id, severity: 2.4 });
  // (Not straight off: he lies there a good while first. Carried off at the first stoppage after that.) The stadium
  // hears `fb_stabbed` and he's dead (scheme_special.ts): the body stays where it fell, and that's who's carried.
  vf.carryAt = tick + 60 * 12;
}

/** Whatever he has been handed (owner, 4 Dec: "give footballers any weapon, each with its own attack animation"), and
 *  what he does with it: a blade goes in; a hammer, a wrench or a brick comes down on the head; a bottle or a glass is
 *  broken over it; a chair, a cue or a corner flag is swung. */
export type ArmKind = "stab" | "club" | "glass" | "swing";
export function armOf(w: World, a: Actor): { kind: ArmKind; def: string; id: string } | null {
  const it = a.hand ? w.state.items[a.hand] : undefined;
  if (!it || it.loc.k !== "hand" || !hasProp(it, "weapon")) return null;
  const kind: ArmKind = hasProp(it, "sharp") ? "stab" : it.def === "bottle" || it.def === "pint_glass" ? "glass" : it.def === "chair" || it.def === "pool_cue" || it.def === "corner_flag" ? "swing" : "club";
  return { kind, def: it.def, id: it.id };
}
/** How likely a blow with it is to kill: a blade always; a hammer to the head, or a corner flag through him, mostly. */
const FATAL: Record<string, number> = { hammer: 0.6, wrench: 0.5, brick: 0.45, corner_flag: 0.7, chair: 0.15, pool_cue: 0.12, bottle: 0.1, pint_glass: 0.1 };

/** How far gone a man is, got at: 0 not at all; 1 his side is wired (coke, a tonic: he lumps whoever's near);
 *  2 the KILL talk (three lines: the officials as well, and more often); 3 a blade in his hand (it's fatal). */
function rageOf(w: World, a: Actor, tm: TeamMods, mm: ManMods | undefined): number {
  if (armOf(w, a) && (mm?.talk === "kill" || tm.hyper > 0)) return 3;
  if (mm?.talk === "kill") return 2;
  return tm.hyper > 0 && mm?.talk !== "polite" ? 1 : 0;
}
/** Seconds, on average, between one man going after somebody: by how far gone he is. */
const RAGE_EVERY = [0, 38, 28, 7];
/** How far he'll go to get at somebody, in metres. */
const RAGE_REACH = [0, 8, 12, 16];

/** Going after somebody: off he goes at him, and when he gets there he hits him (or worse). True while he's at it. */
function assault(w: World, m: MatchState, a: Actor, opps: Actor[], tm: TeamMods, mm: ManMods | undefined, sp: number): boolean {
  const s = w.state, tick = s.tick, fb = a.fb!, rng = s.rng.match;
  // (Not the keeper, unless he's got a blade: a coked keeper went to the centre circle to hit people at 0:16.)
  // (Unfinished business first: a man on the floor to stamp on, a body to carry on at.)
  if (unfinished(w, m, a, sp)) return true;
  // (A written match: only the man the script has sent goes after anybody. Stadium/script.ts. Owner, 5 Dec: the violence
  // "became redundant because it happened dozens and dozens of times".)
  // (Nor does a man sent after somebody beside the pitch need rage of his own: his manager, when his side turns on him.
  // Stadium/story.ts, the mutiny.)
  const forced = !!m.mods?.script || (!!fb.assault && !!m.mods?.prey?.some((q) => q.id === fb.assault!.on));
  if (!!m.mods?.script && !fb.assault) return false;
  const lvl1 = m.phase === "live" ? rageOf(w, a, tm, mm) : 0, lvl0 = forced ? Math.max(1, lvl1) : lvl1, lvl = fb.role === "GK" && lvl0 < 3 ? 0 : lvl0;
  if (!lvl) { fb.assault = undefined; return false; }
  let tgt = fb.assault ? s.actors[fb.assault.on] : undefined;
  const gone = (o: Actor | undefined) => !o || o.dead || (o.fb ? o.fb.status !== "playing" || isDown(o, tick) : o.downUntil > tick || !!o.off?.incapacitated);
  if (fb.assault && (gone(tgt) || tick > fb.assault.until)) {
    fb.assault = undefined; fb.assaultAt = tick + 60 * 3; tgt = undefined;
  }
  if (!fb.assault) {
    if (tick < (fb.assaultAt ?? 0) || !chance(rng, 1 / (RAGE_EVERY[lvl] * 60))) return false;
    // Not while they're coming at his own goal: even he knows that much. (A blade: he doesn't.)
    const own = m.ball.x * dirOf(m, fb.team) < -6 && m.possession !== fb.team;
    if (own && lvl < 3) { fb.assaultAt = tick + 60; return false; }
    const R = RAGE_REACH[lvl];
    let best: Actor | undefined, bd = R;
    // Wired, he waits till the referee's looking the other way (well away); out for blood, he doesn't care.
    const ref = s.actors[m.officials.referee], refOn = !!ref && !ref.dead && ref.downUntil <= tick && !ref.off?.incapacitated;
    for (const o of opps) {
      if ((o.fb!.role === "GK" && lvl < 2) || isDown(o, tick)) continue;
      // (Not two men in each other's arms, kissing, or dancing: they are what the camera is on, and a knifeman in front of
      // the kiss, then one of them dead under the line about the stand booing it, was all anyone saw. Critic, Stage 4.)
      const ps = o.fb!.pose;
      if (ps && ps.until > tick && (ps.kind === "kiss" || ps.kind === "hug" || ps.kind === "sex" || ps.kind === "dance")) continue;
      if (lvl === 1 && refOn && Math.hypot(ref.x - o.x, ref.y - o.y) < 9) continue;
      const d = Math.hypot(o.x - a.x, o.y - a.y);
      if (d < bd) { bd = d; best = o; }
    }
    // Out for blood: now and then it's the man in black.
    if (lvl >= 2 && chance(rng, 0.22)) {
      const offs = [m.officials.referee, ...m.officials.assistants].map((id) => s.actors[id]).filter((o) => o && !o.dead && o.downUntil <= tick && !o.off?.incapacitated && Math.hypot(o.x - a.x, o.y - a.y) < R);
      if (offs.length) best = offs[0];
    }
    // Or somebody beside the pitch who is nothing to do with it (the stadium says who: the lion on the touchline).
    if (lvl >= 2 && m.mods?.prey?.length && chance(rng, 0.45)) {
      const pr = m.mods.prey.map((q) => s.actors[q.id]).find((o) => o && !o.dead && !o.hiddenIn && o.downUntil <= tick && Math.abs(o.x) < HL + 4 && Math.abs(o.y) < HW + 4 && Math.hypot(o.x - a.x, o.y - a.y) < R + 4);
      if (pr) best = pr;
    }
    if (!best) { fb.assaultAt = tick + 90; return false; }
    tgt = best;
    fb.assault = { on: best.id, until: tick + 60 * 6 };
    w.bus.emit({ type: "fb_rage", t: tick, by: a.id, on: best.id, team: fb.team, official: !!best.off });
  }
  const t = tgt!, d = Math.hypot(t.x - a.x, t.y - a.y);
  fb.intent = "press"; fb.sprint = true;
  fb.tx = clamp(t.x, -HL - 4, HL + 4); fb.ty = clamp(t.y, -HW - 4, HW + 4);
  if (d < 1.05) { strike(w, m, a, t); fb.assault = undefined; fb.assaultAt = tick + 60 * rndRange(rng, 3, 6); }
  steer(a, tick, sp * 1.08, 0.35);
  return true;
}

/** The script sends him (stadium/script.ts): after this man, now, with this blow (a blade if he has one), and the boot
 *  after it if `stamp`. False if he's in no state to. */
export function sendAfter(w: World, a: Actor, on: Actor, kind?: "punch" | "kick" | "headbutt", stamp = false): boolean {
  const fb = a.fb, tick = w.state.tick, m = w.state.match;
  if (!m || !fb || fb.status !== "playing" || fb.boltAt || fb.controlled || isDown(a, tick) || fb.finish || fb.butcher) return false;
  fb.assault = { on: on.id, until: tick + 60 * 12, kind, stamp };
  fb.assaultAt = tick;
  w.bus.emit({ type: "fb_rage", t: tick, by: a.id, on: on.id, team: fb.team, official: !!on.off });
  return true;
}

/** He gets to him. A punch, a boot, the head; a blade if he has one, and that one doesn't get up. */
function strike(w: World, m: MatchState, a: Actor, v: Actor, card = false): void {
  const s = w.state, tick = s.tick, fb = a.fb!, rng = s.rng.match, b = m.ball;
  const want = fb.assault?.on === v.id ? fb.assault : undefined;
  const arm = armOf(w, a), r = rnd(rng), kind = arm ? arm.kind : want?.kind ?? (r < 0.5 ? "punch" : r < 0.8 ? "kick" : "headbutt");
  // Anything but a blade: it may or may not kill him (a blade always does). How it kills: the head stoved in, or run through.
  // (The story of jobs, where the score is written, `goalFor`: what Grozz handed him is his job's payoff, and it lands.)
  const lethal = !!arm && (arm.kind === "stab" || m.goalFor !== undefined || chance(rng, FATAL[arm.def] ?? 0.4));
  const how = !arm || arm.kind === "stab" ? undefined : arm.def === "corner_flag" ? "impale" : "skull";
  const blade = lethal;
  fb.strike = { kind, until: tick + 66, on: v.id, hold: !!v.fb };  // (Held there while the blow plays: the sheet runs about a second, and walking off mid-swing hid it. 4 Dec.)
  // A bottle, a glass, a chair, a cue: in bits over him (a corner flag goes in, and stays in if it kills).
  if (arm && (arm.def === "bottle" || arm.def === "pint_glass" || arm.def === "chair" || arm.def === "pool_cue")) moveItem(s, arm.id, { k: "gone" });
  else if (arm && how === "impale" && lethal) moveItem(s, arm.id, { k: "ground", x: v.x, y: v.y });
  if (b.owner === v.id) { b.owner = null; b.held = false; b.vx = v.vx * 0.4; b.vy = v.vy * 0.4; b.freeUntil = tick + 6; }
  const dx = v.x - a.x, dy = v.y - a.y, dd = Math.hypot(dx, dy) || 1;
  if (!v.fb) {
    // An official: on the floor, and nobody's refereeing while he's there. A blade, and he's dead (scheme_special.ts).
    // (Or the lion from the touchline: the same, and then the boot comes for his head.)
    const secs = blade ? 0 : arm ? 22 : kind === "headbutt" ? 14 : 9, what = v.off ? undefined : m.mods?.prey?.find((q) => q.id === v.id)?.what;
    const cd = card || undefined;
    if (!blade) { v.downUntil = Math.max(v.downUntil, tick + secs * 60); v.knock = { vx: (dx / dd) * 4, vy: (dy / dd) * 4, from: tick, until: tick + 18 }; }
    w.bus.emit({ type: "fb_assault", t: tick, by: a.id, on: v.id, kind, team: fb.team, x: v.x, y: v.y, official: !!v.off, fatal: blade, item: arm?.def, what, card: cd });
    if (v.id === m.officials.referee && !blade) w.bus.emit({ type: "fb_ref_down", t: tick, seconds: secs, card: cd });
    if (blade) w.bus.emit({ type: "fb_stabbed", t: tick, by: a.id, on: v.id, team: fb.team, x: v.x, y: v.y, official: !!v.off, how, item: arm?.def, what, card: cd });
    if (blade && v.id === m.officials.referee) refKilled(w, m, a, v, "stab");
    // The lion: on his back, and four stamps on that great head till it goes. Play goes on round it.
    if (what) fb.finish = { on: v.id, at: tick + 60, n: 0, next: tick + 60, until: tick + 60 * 9, of: 4, what };
    return;
  }
  w.bus.emit({ type: "fb_assault", t: tick, by: a.id, on: v.id, kind, team: fb.team, x: v.x, y: v.y, official: false, fatal: blade, item: arm?.def });
  if (blade) { stab(w, m, a, v, how); return; }
  const vf = v.fb;
  // He's out of it a good while (his side a man short till he's up): the head, longest.
  const mm = m.mods?.team[fb.team].men?.[a.id], out = mm?.talk === "kill" ? 1.6 : 1;
  vf.stunUntil = Math.max(vf.stunUntil, tick + Math.round(60 * out * (arm ? 18 : kind === "headbutt" ? 11 : kind === "kick" ? 6 : 7)));
  // Some of them don't get up again: off injured (and once the bench is empty, his side plays a man short).
  const finish = (arm ? 0.55 : kind === "headbutt" ? 0.35 : kind === "kick" ? 0.15 : 0.06) * (out > 1 ? 1.8 : 1);
  // (The script's stamp: the boot always follows, and nobody is carried off first.)
  if (want?.stamp) {
    fb.finish = { on: v.id, at: tick + 70, n: 0, next: tick + 70, until: tick + 60 * 9 };
    (m.stampAt ??= [-1e9, -1e9])[fb.team] = tick;
  }
  else if (chance(rng, finish)) {
    w.bus.emit({ type: "fb_injury", t: tick, id: v.id, team: vf.team, leaves: true });
    // (Off the team sheet there and then, and lying where he went down till the stretcher has him, restarts.ts offField:
    // he used to get up and play on till the next dead ball, then vanish. Audit, 5 Dec.)
    vf.status = "gone"; vf.goneReason = "injured"; if (b.owner === v.id) { b.owner = null; b.held = false; }
    offField(s, v, 0, -HW - 8); queueSub(w, m, v, "injured");
  }
  // (Owner, 3 Dec: the head stamp, "to potentially play when players are on coke".) Now and then he isn't done: once
  // the man's on the floor he goes back and stamps on his head till it goes. Likelier on the KILL talk.
  // (At most one a side every 40 s: three in a minute in the first phone session.)
  else if (!m.mods?.script && tick - (m.stampAt?.[fb.team] ?? -1e9) > 60 * 40 && chance(rng, out > 1 ? 0.25 : 0.1)) {
    fb.finish = { on: v.id, at: tick + 70, n: 0, next: tick + 70, until: tick + 60 * 7 };
    (m.stampAt ??= [-1e9, -1e9])[fb.team] = tick;
  }
  const fly = kind === "swing" ? 11 : kind === "kick" ? 7 : 5.5;
  v.vx = (dx / dd) * fly; v.vy = (dy / dd) * fly;
  // The referee may see it (it's off the ball: often he doesn't). Seen, it's a booking; the head, nearer a red.
  m.pending.push({ kind: "foul", t: tick + 40, x: v.x, y: v.y, team: fb.team, actor: a.id, victim: v.id, severity: arm ? 2.2 : kind === "headbutt" ? 1.05 : kind === "kick" ? 0.7 : 0.75, offBall: Math.hypot(b.x - v.x, b.y - v.y) > 6 });
}

function tackle(w: World, m: MatchState, a: Actor, carrier: Actor, tm: TeamMods | null = null, lunge = false): void {
  const s = w.state, tick = s.tick, fb = a.fb!, cf = carrier.fb!, rng = s.rng.match, b = m.ball;
  if (tm) {
    const had = b.owner;
    tackleMod(w, m, a, carrier, tm, lunge);
    if (tm.men && b.owner === a.id && had !== a.id) celebrate(w, m, a, "tackle");
    return;
  }
  fb.tackleLock = tick + TUNE.tackleCooldown;
  const wired = fb.wiredUntil > tick;
  // Coming from behind is harder to win and likelier to foul.
  const cdir = Math.atan2(carrier.vy, carrier.vx), toMe = Math.atan2(a.y - carrier.y, a.x - carrier.x);
  const behind = Math.hypot(carrier.vx, carrier.vy) > 1.5 && Math.abs(Math.atan2(Math.sin(toMe - cdir), Math.cos(toMe - cdir))) > 2.1;
  const pWin = clamp(0.3 + 0.5 * (fb.tackling - cf.control) + (behind ? -0.12 : 0.06) + (cf.star ? -0.06 : 0), 0.1, 0.72);
  let pFoul = clamp(0.1 + 0.26 * fb.aggression + (behind ? 0.16 : 0) - 0.14 * fb.tackling, 0.03, 0.7);
  // Defenders are careful in their own area. Unless they are off their heads.
  if (inBox(carrier.x, carrier.y, -dirOf(m, fb.team))) pFoul *= 0.4;
  if (wired) pFoul = Math.min(0.8, pFoul + 0.35);
  const r = rnd(rng);
  if (r < pWin) {
    cf.stunUntil = tick + 24;
    if (chance(rng, 0.55)) {
      b.owner = a.id; b.lastTouch = a.id; b.lastTouchTeam = fb.team; m.possession = fb.team; fb.gotBallAt = tick;
    } else {
      b.owner = null; const ang = Math.atan2(a.vy, a.vx) + gauss(rng) * 0.8, sp = rndRange(rng, 3, 7);
      b.vx = Math.cos(ang) * sp; b.vy = Math.sin(ang) * sp; b.lastTouch = a.id; b.lastTouchTeam = fb.team; b.freeUntil = tick + 6;
    }
    m.offside = null; m.passTo = null;
    maybePhantomFoul(w, m, a, carrier);
  } else if (r < pWin + (1 - pWin) * pFoul) {
    const severity = clamp(rnd(rng) * rnd(rng) * 1.3 + fb.aggression * 0.25 + (behind ? 0.2 : 0) + (wired ? 0.45 : 0), 0, 1.6);
    cf.stunUntil = tick + 50 + Math.floor(severity * 60);
    fb.stunUntil = tick + 20;
    b.owner = null; b.vx = carrier.vx * 0.4; b.vy = carrier.vy * 0.4; b.freeUntil = tick + 6;
    m.pending.push({ kind: "foul", t: tick, x: carrier.x, y: carrier.y, team: fb.team, actor: a.id, victim: carrier.id, severity });
  } else {
    fb.stunUntil = tick + 30; // sold
  }
}

/** The same challenge by a man whose side has been got at (or with nobody refereeing). Kept apart from the
 *  ordinary one so that a match nobody has interfered with rolls exactly the dice it always did. */
function tackleMod(w: World, m: MatchState, a: Actor, carrier: Actor, tm: TeamMods, lunge: boolean): void {
  const s = w.state, tick = s.tick, fb = a.fb!, cf = carrier.fb!, rng = s.rng.match, b = m.ball;
  const law = m.mods!.lawless ? Math.min(1, m.mods!.lawless * (1 + 0.5 * tm.hyper)) : 0;
  const clumsy = tm.clumsy.length > 0 && tm.clumsy.includes(a.id);
  const mm = tm.men?.[a.id], gentle = mm?.talk === "polite";
  fb.tackleLock = tick + Math.round(TUNE.tackleCooldown * (1 - 0.2 * tm.hyper + 0.6 * tm.slow - 0.1 * tm.keen));
  const wired = fb.wiredUntil > tick, rage = mm?.talk === "kill" && !gentle;
  const cdir = Math.atan2(carrier.vy, carrier.vx), toMe = Math.atan2(a.y - carrier.y, a.x - carrier.x);
  const behind = Math.hypot(carrier.vx, carrier.vy) > 1.5 && Math.abs(Math.atan2(Math.sin(toMe - cdir), Math.cos(toMe - cdir))) > 2.1;
  const pWin = clamp(0.3 + 0.5 * (fb.tackling - cf.control) + (behind ? -0.12 : 0.06) + (cf.star ? -0.06 : 0)
    + 0.03 * tm.hyper + 0.06 * tm.keen - 0.1 * tm.slow - 0.08 * tm.lost - (clumsy ? 0.15 : 0) - (lunge ? 0.12 : 0), 0.06, 0.8);
  let pFoul = clamp(0.1 + 0.26 * fb.aggression + (behind ? 0.16 : 0) - 0.14 * fb.tackling + 0.08 * tm.hyper + 0.05 * tm.keen + (lunge ? 0.04 : 0) + (clumsy ? 0.1 : 0), 0.03, 0.85);
  // MANNERS: a tackle like a handshake.
  if (gentle) pFoul = 0.01;
  // Defenders are careful in their own area. Less so the more wound up they are.
  if (inBox(carrier.x, carrier.y, -dirOf(m, fb.team))) pFoul *= Math.min(1, 0.4 + 0.45 * tm.hyper + 0.1 * tm.keen);
  if (wired && !gentle) pFoul = Math.min(0.8, pFoul + 0.35);
  // KILL: he goes in to hurt.
  if (rage) pFoul = Math.min(0.6, pFoul + 0.07);
  // Nobody to blow up for it: they stop pretending to go for the ball.
  if (law) pFoul = Math.max(pFoul, 0.4 + 0.5 * law);
  if (lunge) {
    // He leaves the ground a couple of yards out and arrives studs first.
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    a.vx = (dx / d) * 9; a.vy = (dy / d) * 9;
    w.bus.emit({ type: "fb_lunge", t: tick, by: a.id, on: carrier.id, team: fb.team });
  }
  const r = rnd(rng);
  if (r < pWin) {
    cf.stunUntil = tick + 24;
    if (chance(rng, 0.55 + 0.1 * tm.hyper)) {
      b.owner = a.id; b.lastTouch = a.id; b.lastTouchTeam = fb.team; m.possession = fb.team; fb.gotBallAt = tick;
    } else {
      b.owner = null; const ang = Math.atan2(a.vy, a.vx) + gauss(rng) * 0.8, sp = rndRange(rng, 3, 7);
      b.vx = Math.cos(ang) * sp; b.vy = Math.sin(ang) * sp; b.lastTouch = a.id; b.lastTouchTeam = fb.team; b.freeUntil = tick + 6;
    }
    m.offside = null; m.passTo = null;
    maybePhantomFoul(w, m, a, carrier);
  } else if (r < pWin + (1 - pWin) * pFoul) {
    const severity = clamp(rnd(rng) * rnd(rng) * 1.3 + fb.aggression * 0.25 + (behind ? 0.2 : 0) + (wired ? 0.45 : 0) + (rage ? 0.1 : 0) + 0.05 * tm.hyper + 0.03 * tm.keen + (lunge ? 0.03 : 0) + 0.6 * law, 0, 1.9);
    cf.stunUntil = tick + 50 + Math.floor(severity * 60);
    fb.stunUntil = tick + (law ? 8 : 20);
    b.owner = null; b.vx = carrier.vx * 0.4; b.vy = carrier.vy * 0.4; b.freeUntil = tick + 6;
    if (law) clatter(w, m, a, carrier, law, false);
    m.pending.push({ kind: "foul", t: tick, x: carrier.x, y: carrier.y, team: fb.team, actor: a.id, victim: carrier.id, severity });
  } else {
    fb.stunUntil = tick + (lunge ? 70 : 30) + (mm?.spring && lunge ? 40 : 0); // sold, and if he dived in he's still sliding (on springs, a long way)
  }
}

/** Runs a keeper's planned dive. Returns true while he is committed to it. */
export function keeperDive(a: Actor, tick: number): boolean {
  const fb = a.fb!;
  if (fb.diveAt && tick >= fb.diveAt) { fb.diveUntil = tick + 42; fb.diveAt = 0; }
  if (fb.diveUntil <= tick) return false;
  const dx = fb.diveX - a.x, dy = fb.diveY - a.y, d = Math.hypot(dx, dy);
  if (d > 0.05) { const st = Math.min(d, TUNE.diveSpeed * DT); a.x += (dx / d) * st; a.y += (dy / d) * st; a.vx = (dx / d) * 3; a.vy = (dy / d) * 3; }
  return true;
}

function keeperLogic(w: World, m: MatchState, a: Actor, mates: Actor[], opps: Actor[], chaser: boolean, offLine: number): void {
  const s = w.state, tick = s.tick, fb = a.fb!, b = m.ball, rng = s.rng.match, dir = dirOf(m, fb.team);
  const gx = -dir * HL;
  if (keeperDive(a, tick)) return;
  if (b.owner === a.id) {
    if (b.held) {
      fb.tx = gx + dir * 5; fb.ty = a.y * 0.9; fb.sprint = false;
      if (tick >= fb.releaseAt) {
        // Crowded by men stood round him on somebody's orders (WP7): he panics and gives it to one of them.
        if (m.mods && opps.filter((o) => Math.hypot(o.x - a.x, o.y - a.y) < 3.5 && m.mods!.team[o.fb!.team].men?.[o.id]?.shape === "keeper").length >= 3 && chance(rng, 0.35)) {
          const o = opps.filter((q) => Math.hypot(q.x - a.x, q.y - a.y) < 3.5).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0];
          kick(w, m, a, o.x, o.y, 6, 0.5, "throw");
          w.bus.emit({ type: "fb_keeper_panic", t: tick, by: a.id, to: o.id, team: fb.team });
          steer(a, tick, 0.6);
          return;
        }
        const p = bestPass(w, m, a, mates, opps, offLine, { maxD: 24, noOffside: true });
        if (p && p.u > 0.25 && !p.loft && !fb.bribed) { passTo(w, m, a, p.x, p.y, { kind: "throw", maxSpeed: 13 }); m.passTo = p.mate.id; }
        else {
          const tgt = mates.filter((o) => o.fb!.role === "FWD" || o.fb!.role === "MID");
          const t = tgt.length ? tgt[Math.floor(rnd(rng) * tgt.length)] : a;
          passTo(w, m, a, clamp(t.x + dir * 4, -HL + 4, HL - 4) * 0.5 + dir * 6, t.y, { loft: true, kind: "clear" });
          m.offside = null;
        }
      }
      steer(a, tick, 0.6);
      return;
    }
    carrierThink(w, m, a, mates, opps, offLine);
    steer(a, tick, TUNE.carrySlow);
    return;
  }
  const bd = Math.hypot(b.x - gx, b.y);
  const inMyBox = inBox(b.x, b.y, -dir);
  if (chaser && !b.owner && inMyBox) {
    intercept(b, a, topSpeed(a, tick), tmp); fb.tx = tmp.x; fb.ty = tmp.y; fb.sprint = true;
  } else if (b.owner && inMyBox && bd < 10 && s.actors[b.owner]?.fb?.team !== fb.team) {
    // One on one: come out and make himself big.
    const k = clamp(1 - 3.2 / bd, 0.2, 0.75);
    fb.tx = gx + (b.x - gx) * k; fb.ty = b.y * k; fb.sprint = true;
  } else {
    const r = clamp(bd * 0.13, 0.9, 4.4);
    fb.tx = gx + ((b.x - gx) / (bd || 1)) * r; fb.ty = (b.y / (bd || 1)) * r;
    fb.sprint = bd < 22;
  }
  steer(a, tick, 1, 0.5);
}

/** One tick of thinking and moving for both teams during open play. */
export function stepPlayers(w: World, m: MatchState): void {
  const s = w.state, tick = s.tick, b = m.ball;
  const lists = [playing(s, m, 0), playing(s, m, 1)];
  const owner = b.owner ? s.actors[b.owner] : null;
  const ownerTeam: number = owner?.fb ? owner.fb.team : -1;
  const mods = m.mods;

  // The stabbed, once they've lain there long enough: carried off at the next stoppage.
  for (const l of lists) for (const a of l) if (a.fb!.carryAt && tick >= a.fb!.carryAt) { a.fb!.carryAt = 0; a.fb!.stunUntil = Math.max(a.fb!.stunUntil, tick + 60 * 60); queueSub(w, m, a, "stabbed"); }
  for (const t of [0, 1] as TeamIdx[]) {
    const mates = lists[t], opps = lists[other(t)], dir = dirOf(m, t);
    const offLine = offsideLine(m, opps, dir);
    const attacking = ownerTeam === t || (ownerTeam === -1 && m.possession === t);
    // What's been done to this side (nothing, in a match nobody has interfered with: every number below is
    // then exactly what it always was, and no extra dice are rolled).
    const tm: TeamMods | null = mods ? mods.team[t] : null;
    const law = mods ? mods.lawless : 0;
    const pace = tm ? 1 + 0.06 * tm.hyper + 0.03 * tm.keen - 0.16 * tm.slow - 0.08 * tm.ragged : 1;
    const think = tm ? Math.max(4, Math.round(TUNE.thinkEvery * (1 + 1.5 * tm.slow + 0.6 * tm.lost + 0.5 * tm.ragged - 0.35 * tm.keen - 0.2 * tm.hyper))) : TUNE.thinkEvery;
    const reach = tm ? TUNE.tackleReach * (1 + 0.85 * tm.hyper + 0.5 * law) : TUNE.tackleReach;

    // Who goes to the ball?
    let chaser: Actor | null = null, cover: Actor | null = null, bt = 99, ct = 99;
    if (ownerTeam !== t && !(b.held && ownerTeam !== -1)) {
      for (const a of mates) {
        if (isDown(a, tick)) continue;
        const fb = a.fb!;
        if (fb.boltAt) continue;
        if (m.second && lured(m, a)) continue; // after the other ball
        if (tm?.men && (busy(a, tick) || !willChase(m, a, tm.men[a.id], dir))) continue;
        let time: number;
        if (owner) time = Math.hypot(owner.x - a.x, owner.y - a.y) / topSpeed(a, tick);
        else time = intercept(b, a, topSpeed(a, tick), tmp) - (m.passTo === a.id ? 0.6 : 0);
        if (fb.role === "GK" && !(inBox(b.x, b.y, -dir) && !owner)) time += 50;
        if (time < bt) { cover = chaser; ct = bt; chaser = a; bt = time; }
        else if (time < ct) { cover = a; ct = time; }
      }
      // While a team-mate's pass is on its way, only the receiver (or anyone clearly nearer) goes.
      if (!owner && attacking && m.passTo && chaser && chaser.id !== m.passTo) {
        const rec = s.actors[m.passTo];
        if (rec?.fb?.team === t && rec.fb.status === "playing" && !isDown(rec, tick) && !(m.second && lured(m, rec))) {
          const rt = intercept(b, rec, topSpeed(rec, tick), tmp);
          if (rt < bt + 0.7) chaser = rec;
        }
      }
      if (attacking || cover?.fb!.role === "GK") cover = null;
      if (tm) {
        // Heavy legs: nobody bothers covering. Confused: now and then a loose ball is everybody's and nobody's
        // ("yours!" "no, yours!"), for a second at a time.
        if (tm.slow >= 0.5) cover = null;
        if (tm.lost > 0 && !owner && chaser && chaser.fb!.role !== "GK" && hash01(t + 3, Math.floor(tick / 70)) < 0.45 * tm.lost) chaser = null;
      }
    }

    for (const a of mates) {
      const fb = a.fb!;
      if (fb.controlled) continue;
      // Busy with something that isn't football (stadium/story.ts): he goes there and stays there.
      if (fb.pose && posed(w, m, a)) continue;
      // In the air, celebrating, or in the crowd (prep.ts moves him).
      if ((fb.leap || fb.partyKind || fb.orbitUntil !== undefined) && stepBusy(w, m, a)) continue;
      if (m.second && lured(m, a)) continue; // special.ts moves him
      if (fb.boltAt) {
        // Caught short: off towards the tunnel as fast as he can manage, and nothing else matters.
        if (b.owner === a.id) { b.owner = null; b.held = false; }
        fb.tx = clamp(a.x * 0.4, -6, 6); fb.ty = -HW - 3; fb.sprint = true; fb.intent = "position";
        if (isDown(a, tick)) fb.stunUntil = 0;
        steer(a, tick, 1.05);
        continue;
      }
      if (fb.role === "GK") { keeperLogic(w, m, a, mates, opps, chaser === a, offLine); continue; }
      if (isDown(a, tick)) { steer(a, tick); continue; }
      const clumsy = tm !== null && tm.clumsy.length > 0 && tm.clumsy.includes(a.id);
      const mm = tm?.men?.[a.id];
      // Springs: quicker in a straight line, hopeless at turning.
      const sp = (clumsy ? pace * 0.9 : pace) * (mm?.spring ? 1.15 : 1), acc = mm?.spring ? 0.85 : 1;
      // Wrong boots: every so often, at full tilt, his feet go from under him.
      if (clumsy && Math.hypot(a.vx, a.vy) > 4.2 && chance(s.rng.match, 0.0008)) {
        fb.stunUntil = tick + 60;
        if (b.owner === a.id) { b.owner = null; b.vx = a.vx * 0.7; b.vy = a.vy * 0.7; b.freeUntil = tick + 6; }
        w.bus.emit({ type: "fb_slip", t: tick, by: a.id, team: t });
        steer(a, tick);
        continue;
      }

      // (A blow just thrown: he stands there for it, facing the man, while it plays. Walking off mid-swing hid it.)
      if (fb.strike?.hold && tick < fb.strike.until) { a.vx = a.vy = 0; fb.tx = a.x; fb.ty = a.y; continue; }
      // Shown a card and not having it: he's going for the referee (authority.ts defies).
      if (m.defy && m.defy.by === a.id && defying(w, m, a)) continue;
      // GOT AT (owner, 3 Dec: "if you give them coke they're supposed to immediately start lumping the other team,
      // maybe even the ref, and if you give them a weapon it gets fatal"): he goes after one of them, ball or no ball.
      if (tm && b.owner !== a.id && assault(w, m, a, opps, tm, mm, sp)) continue;
      if (fb.strike && tick < fb.strike.until) { fb.tx = a.x; fb.ty = a.y; steer(a, tick, 0.2); continue; }

      if (b.owner === a.id) {
        fb.intent = "carry";
        if (tick >= fb.thinkAt) { fb.thinkAt = tick + think; carrierThink(w, m, a, mates, opps, offLine); }
        if (b.owner === a.id) steer(a, tick, TUNE.carrySlow * sp, 0.6, acc); else steer(a, tick, sp, 1.2, acc);
        continue;
      }
      if (chaser === a) {
        fb.sprint = true;
        if (owner) {
          fb.intent = "press";
          // Get goal-side of him rather than chasing his heels.
          const gx = -dir * HL;
          const gd = Math.hypot(gx - owner.x, owner.y) || 1;
          const lead = clamp(Math.hypot(owner.x - a.x, owner.y - a.y) * 0.25, 0, 1.6);
          fb.tx = b.x + owner.vx * 0.2 + ((gx - owner.x) / gd) * lead;
          fb.ty = b.y + owner.vy * 0.2 + ((0 - owner.y) / gd) * lead;
          if (!b.held && tick >= fb.tackleLock) {
            const bd = Math.hypot(b.x - a.x, b.y - a.y), rch = reach;
            // MANNERS: he waits his turn before he goes in.
            if (mm?.talk === "polite" && bd < rch + 1) {
              if (!fb.politeAt) { fb.politeAt = tick; if (chance(s.rng.match, 0.35)) w.bus.emit({ type: "fb_polite", t: tick, by: a.id, on: owner.id, team: t, kind: "wait" }); }
              if (tick - fb.politeAt < 60) { fb.tx = a.x; fb.ty = a.y; }
              else if (bd < rch) { fb.politeAt = 0; tackle(w, m, a, owner, tm, bd >= TUNE.tackleReach); }
            } else if (bd < rch) tackle(w, m, a, owner, tm, bd >= TUNE.tackleReach);
          }
        } else {
          fb.intent = attacking ? "receive" : "chase";
          intercept(b, a, topSpeed(a, tick), tmp); fb.tx = tmp.x; fb.ty = tmp.y;
        }
        steer(a, tick, sp, 0.35, acc);
        continue;
      }
      if (fb.politeAt) fb.politeAt = 0;
      if (cover === a && owner) {
        if (tm && tm.hyper >= 0.5) {
          // Relentless: the second man doesn't hold off and cover, he goes in as well.
          fb.tx = b.x + owner.vx * 0.2; fb.ty = b.y + owner.vy * 0.2; fb.sprint = true; fb.intent = "press";
          if (!b.held && tick >= fb.tackleLock) {
            const bd = Math.hypot(b.x - a.x, b.y - a.y);
            if (bd < reach) tackle(w, m, a, owner, tm, bd >= TUNE.tackleReach);
          }
          steer(a, tick, sp, 0.35);
          continue;
        }
        const gx = -dir * HL, gd = Math.hypot(gx - b.x, b.y) || 1;
        fb.tx = b.x + ((gx - b.x) / gd) * 4.5; fb.ty = b.y + ((0 - b.y) / gd) * 4.5; fb.sprint = true; fb.intent = "press";
        steer(a, tick, sp);
        continue;
      }

      fb.intent = "position";
      if (tick >= fb.thinkAt) {
        fb.thinkAt = tick + think;
        const p = slotTarget(m, a, attacking, offLine);
        // His wrong idea of the moment, if his side has been got at: a steady number per man per few seconds.
        const whim = tm && (tm.lost > 0 || tm.ragged > 0 || tm.swarm > 0) ? hash01(fb.number * 31 + t, Math.floor((tick + fb.number * 37) / 260)) : 1;
        const marks = (!tm || (whim >= 0.9 * tm.lost && whim >= 0.75 * tm.ragged)) && !(mm && (mm.shape === "attack" || mm.shape === "keeper"));
        if (!attacking && fb.role !== "FWD" && marks) {
          // Pick up the nearest runner in my area, goal-side.
          let mark: Actor | null = null, md = 8;
          for (const o of opps) {
            if (o.fb!.role === "GK") continue;
            const d = Math.hypot(o.x - p.x, o.y - p.y);
            if (d < md) { md = d; mark = o; }
          }
          if (mark) {
            const gx = -dir * HL, gd = Math.hypot(gx - mark.x, mark.y) || 1;
            let k = fb.role === "DEF" ? 0.6 : 0.4;
            if (tm) k *= 1 - 0.7 * tm.slow;
            p.x += (mark.x + ((gx - mark.x) / gd) * 1.4 - p.x) * k;
            p.y += (mark.y + ((0 - mark.y) / gd) * 1.4 - p.y) * k;
          }
        }
        if (tm) {
          // Late runs: a tired side's forwards and midfield arrive after the move has gone.
          if (tm.slow > 0 && attacking && fb.role !== "DEF") p.x -= dir * 6 * tm.slow;
          if (tm.ragged > 0) {
            // No warm-up, no team talk: he's roughly where he should be, give or take ten yards.
            const w2 = hash01(fb.number * 17 + t, Math.floor((tick + fb.number * 53) / 330));
            p.x += (whim - 0.5) * 28 * tm.ragged; p.y += (w2 - 0.5) * 22 * tm.ragged;
          }
          if (tm.lost > 0) {
            // Wrong runs: the wrong flank, or drawn to the ball like everybody else.
            if (whim < 0.38 * tm.lost) p.y = -p.y;
            else if (whim < 0.9 * tm.lost) { p.x += (b.x - p.x) * 0.72; p.y += (b.y - p.y) * 0.72; }
          }
          if (tm.swarm > 0 && Math.hypot(b.x - a.x, b.y - a.y) < 24 && whim < tm.swarm) { p.x = b.x + (whim - 0.5) * 5; p.y = b.y + (hash01(fb.number, 7) - 0.5) * 5; }
        }
        // Keep a little space between team-mates. (A confused side doesn't: that's the bunching.)
        if (!tm || tm.lost < 0.5) for (const o of mates) {
          if (o === a) continue;
          const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy);
          if (d < 2.2 && d > 0.01) { p.x += (dx / d) * (2.2 - d) * 0.5; p.y += (dy / d) * (2.2 - d) * 0.5; }
        }
        // A keeper with the ball in his hands gets some room.
        if (b.held && owner && ownerTeam !== t) {
          const d = Math.hypot(p.x - owner.x, p.y - owner.y);
          if (d < 9) { p.x += -dir * (9 - d); }
        }
        if (mm) placeMan(w, m, a, mm, p, dir, offLine, attacking, opps);
        if (tm) { p.x = clamp(p.x, -HL + 1.5, HL - 1.5); p.y = clamp(p.y, -HW + 1, HW - 1); }
        fb.tx = p.x; fb.ty = p.y;
        const d = Math.hypot(p.x - a.x, p.y - a.y);
        fb.sprint = tm ? d > 7 + 9 * tm.slow - 3 * tm.hyper || (attacking && fb.role === "FWD" && d > 2.5 + 6 * tm.slow) : d > 7 || (attacking && fb.role === "FWD" && d > 2.5);
        // No referee: whoever's standing nearest gets it, ball or no ball. More of it the longer it goes on.
        if (law > 0.3 && chance(s.rng.match, (0.035 + 0.11 * law) * (1 + tm!.hyper))) {
          for (const o of opps) {
            if (o.fb!.role === "GK" || isDown(o, tick) || Math.hypot(o.x - a.x, o.y - a.y) > 1.9) continue;
            if (b.owner === o.id) { b.owner = null; b.vx = o.vx * 0.4; b.vy = o.vy * 0.4; b.freeUntil = tick + 6; }
            clatter(w, m, a, o, law, true);
            break;
          }
        }
      }
      steer(a, tick, sp, 1.2, acc);
    }
  }
}

/** Will this man go for the ball at all, given what he's been told (WP7)? */
function willChase(m: MatchState, a: Actor, mm: ManMods | undefined, dir: number): boolean {
  if (!mm || a.fb!.role === "GK") return true;
  const b = m.ball, d = Math.hypot(b.x - a.x, b.y - a.y), bx = b.x * dir;
  // (ALL OUT ATTACK: they come back when it's in their own third, which is too late.)
  if (mm.shape === "attack") return bx > -4 || d < 4 || bx < -HL + 20;
  if (mm.shape === "bus") return bx < -HL + PITCH.boxL + 10 || d < 5;
  if (mm.shape === "keeper") return d < 6;
  if (mm.talk === "drill") { const q = slotTarget(m, a, false, 0, 0, 0); return Math.hypot(b.x - q.x, b.y - q.y) < 10; }
  return true;
}

/** Where a man who has been told something stands (WP7): the printed shape, the drill, manners, the kill. */
function placeMan(w: World, m: MatchState, a: Actor, mm: ManMods, p: { x: number; y: number }, dir: number, offLine: number, attacking: boolean, opps: Actor[]): void {
  const s = w.state, tick = s.tick, fb = a.fb!, rng = s.rng.match;
  const slot = FORMATIONS[m.teams[fb.team].formation][fb.slot] ?? { x: 0, y: 0 };
  if (mm.shape === "attack") {
    // ALL OUT ATTACK: up on their last man, spread across, and never back past halfway.
    const bx = m.ball.x * dir, panic = !attacking && bx < -HL + 20;
    const fx = attacking ? Math.max(offLine - 0.8, HL * 0.4) : panic ? Math.max(bx + 4, -HL + 4) : Math.max(p.x * dir, HL * 0.45);
    p.x = Math.min(fx - (fb.number % 3) * 1.5, HL - 6) * dir; p.y = (slot.y * HW * 0.75 + (fb.number % 3 - 1) * 2) * dir;
  } else if (mm.shape === "bus") {
    // PARK THE BUS: in the box, the lot of them, across it; each with an eye on whoever comes into his bit of it.
    const depth = -HL + 2 + ((fb.number * 7) % 4) * 2.2;
    p.x = depth * dir; p.y = clamp(slot.y * (PITCH.boxW / 2 - 1.5) + ((fb.number % 2) - 0.5) * 1.6, -PITCH.boxW / 2 + 1, PITCH.boxW / 2 - 1) * dir;
    let mk: Actor | null = null, md = 7;
    for (const o of opps) { if (o.fb!.role === "GK" || !inBox(o.x, o.y, -dir)) continue; const d = Math.hypot(o.x - p.x, o.y - p.y); if (d < md) { md = d; mk = o; } }
    if (mk) { const gx = -dir * HL; p.x += (mk.x + (gx - mk.x) * 0.12 - p.x) * 0.6; p.y += (mk.y - p.y) * 0.6; }
  } else if (mm.shape === "keeper") {
    // MARK THEIR KEEPER: a ring round him.
    const gk = opps.find((o) => o.fb!.role === "GK");
    const gx = gk ? gk.x : dir * (HL - 1), gy = gk ? gk.y : 0, ang = (fb.number * 2.39) % (Math.PI * 2);
    p.x = gx - dir * Math.abs(Math.cos(ang)) * 2.6; p.y = gy + Math.sin(ang) * 2.6;
  } else if (mm.talk === "drill") {
    // DISCIPLINE: his slot, exactly, and he gets there square: along the line first, then across.
    const q = slotTarget(m, a, attacking, offLine, 0, 0);
    p.x = q.x; p.y = Math.abs(q.x - a.x) > 0.6 ? a.y : q.y;
  }
  if (mm.talk === "polite") {
    // MANNERS: one of theirs on the floor nearby, he goes and helps him up.
    const down = opps.find((o) => o.fb!.stunUntil > tick + 20 && Math.hypot(o.x - a.x, o.y - a.y) < 6);
    if (down) {
      p.x = down.x + 0.8; p.y = down.y;
      if (Math.hypot(down.x - a.x, down.y - a.y) < 1.2 && chance(rng, 0.2)) { down.fb!.stunUntil = Math.min(down.fb!.stunUntil, tick + 10); w.bus.emit({ type: "fb_polite", t: tick, by: a.id, on: down.id, team: fb.team, kind: "help" }); }
    }
  } else if (mm.talk === "kill" && m.phase === "live" && chance(rng, 0.012)) {
    // KILL: whoever's standing nearest gets it, ball or no ball. The referee may see.
    for (const o of opps) {
      if (o.fb!.role === "GK" || isDown(o, tick) || Math.hypot(o.x - a.x, o.y - a.y) > 1.9) continue;
      if (m.ball.owner === o.id) { m.ball.owner = null; m.ball.vx = o.vx * 0.4; m.ball.vy = o.vy * 0.4; m.ball.freeUntil = tick + 6; }
      // Somebody gave him a blade (stadium/scheme_special.ts): he uses it. (Anything else he swings: strike().)
      const arm = armOf(w, a);
      if (arm?.kind === "stab") { stab(w, m, a, o); break; }
      if (arm) { strike(w, m, a, o); break; }
      clatter(w, m, a, o, 0.55, true);
      m.pending.push({ kind: "foul", t: tick, x: o.x, y: o.y, team: fb.team, actor: a.id, victim: o.id, severity: rndRange(rng, 0.3, 0.9) });
      break;
    }
  }
}
