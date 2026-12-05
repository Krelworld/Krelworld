// The officials. Things physically happen on the pitch; they only count once an
// official has seen them and ruled. The scoreboard, cards and restarts all come
// from rulings, never directly from the physics.
import { chance, gauss, rnd, rndRange } from "../core/rng";
import { DT, type Actor } from "../core/types";
import { clamp } from "../core/vec";
import type { World } from "../core/world";
import { HL, HW } from "./config";
import { beginRestart, queueSub } from "./restarts";
import type { Candidate, MatchState, TeamIdx } from "./types";
import { dirOf, inBox, isDown, other, playing } from "./util";
import { celebrateGoal, stepVarPen, varGoal, varPenalty } from "./prep";
import { armOf } from "./ai";
import { stepVarRaid } from "./varraid";
import { decoyRefBusy, decoyRefSpot } from "./special";

const available = (a: Actor | undefined, tick: number): boolean =>
  !!a && !!a.off && !a.off.incapacitated && a.downUntil <= tick;
const attentive = (a: Actor | undefined, tick: number): boolean =>
  available(a, tick) && a!.off!.distractedUntil <= tick;

/** How much the referee leans towards `team` (-1..1). */
function favour(ref: Actor, team: TeamIdx): number {
  const b = ref.off!.bias;
  return clamp(b[team] - b[other(team)], -1, 1);
}

export function sendOff(w: World, m: MatchState, a: Actor, reason: string): void {
  const fb = a.fb!;
  fb.status = "gone"; fb.goneReason = reason;
  if (m.ball.owner === a.id) { m.ball.owner = null; m.ball.held = false; }
  a.x = 0; a.y = -HW - 8; a.vx = a.vy = 0;
}

/** A card for a man with a blade in his hand, or on the KILL talk: now and then he isn't having it. The referee holds
 *  it up; the man looks at it, and goes for him (ai.ts defying). It comes out of what he is (armed, wired, told to
 *  kill) and a roll, never a plan: most cards are still taken. True if this one isn't. */
function defies(w: World, m: MatchState, offender: Actor, card: "yellow" | "second_yellow" | "red"): boolean {
  const s = w.state, tick = s.tick, md = m.mods, fb = offender.fb!, ref = s.actors[m.officials.referee];
  // (Not Grozz with the whistle: his own sent-off man coming for him is refmode.ts's.)
  if (!md || md.lawless || m.defy || m.refKilled || m.halted || fb.controlled || fb.boltAt || !available(ref, tick) || !ref.off || ref.id === s.stadium?.pc) return false;
  if (m.phase !== "live" && m.phase !== "restart") return false;
  const tm = md.team[fb.team], arm = armOf(w, offender), blade = arm?.kind === "stab", kill = tm.men?.[offender.id]?.talk === "kill";
  // (A written match: this man's card is refused, and nobody else's. Stadium/script.ts.)
  if (md.script) { if (md.defyBy !== offender.id || card === "yellow") return false; }
  else {
    if (tick - (m.defyAt ?? -1e9) < 60 * 60) return false;
    if (!arm && !kill) return false;
    // (Armed, told to kill and wired: seven times in ten for a red. One of the three: a good deal less. A booking: less
    // again. A hammer or a bottle in his hand counts, a little less than a blade.)
    const p = ((blade ? 0.4 : arm ? 0.3 : 0) + (kill ? 0.2 : 0) + (tm.hyper > 0 ? 0.1 : 0)) * (card === "yellow" ? 0.6 : 1);
    if (!chance(s.rng.match, p)) return false;
  }
  m.defy = { by: offender.id, on: ref.id, card, at: tick, until: tick + 60 * 10 };
  m.defyAt = tick;
  fb.assault = undefined; fb.stunUntil = Math.min(fb.stunUntil, tick);
  w.bus.emit({ type: "fb_ref_defied", t: tick, by: offender.id, on: ref.id, team: fb.team, card, blade, item: arm?.def, x: ref.x, y: ref.y });
  return true;
}
/** The script's red card (stadium/script.ts): the referee holds it up to this man whatever he has or hasn't done, and he
 *  isn't having it. False if there is no referee fit to, or a card is already up. */
export function redAndRefused(w: World, a: Actor): boolean {
  const m = w.state.match;
  if (!m || !a.fb || a.fb.status !== "playing" || !m.mods?.script) return false;
  m.mods.defyBy = a.id;
  // (Whatever he was at, he leaves it: the card is up.)
  a.fb.finish = undefined; a.fb.butcher = undefined; a.fb.assault = undefined;
  return defies(w, m, a, "red");
}
/** While that lasts: the referee stands where he is with the card up, the kick waits, and if the man is stopped some
 *  other way (floored, the referee got at by somebody else, too long about it) the card is a card again. */
function stepDefy(w: World, m: MatchState): void {
  const s = w.state, tick = s.tick, d = m.defy!, a = s.actors[d.by], ref = s.actors[d.on];
  const off = !a?.fb || a.fb.status !== "playing" || a.fb.stunUntil > tick + 150 || tick > d.until || (m.phase !== "live" && m.phase !== "restart")
    || !ref || ref.id !== m.officials.referee || (!d.struck && !available(ref, tick)) || (!!m.halted && m.halted !== "ref_killed");
  if (off) {
    delete m.defy;
    if (a?.fb) a.fb.finish = undefined;
    if (a?.fb && a.fb.status === "playing" && d.card !== "yellow") { m.stats[a.fb.team].reds++; sendOff(w, m, a, "sent_off"); }
    return;
  }
  if (m.restart) m.restart.readyAt = Math.max(m.restart.readyAt, tick + 90);
  if (!d.struck) { ref.vx = ref.vy = 0; ref.facing = Math.atan2(a.y - ref.y, a.x - ref.x); }
}
/** The referee has been killed by a player and play is stopped (ai.ts refKilled). Whoever is given the whistle next
 *  (the stadium sends the fourth official on: fstates.ts) walks to where he lies, takes it off him, and restarts it.
 *  With nobody sent, play goes on after a while with nobody. True while the new man is on his way over. */
function stepRefKilled(w: World, m: MatchState): boolean {
  const s = w.state, tick = s.tick, k = m.refKilled!;
  if (m.halted !== "ref_killed") { delete m.refKilled; return false; }
  const ref = s.actors[m.officials.referee], fresh = !!ref && ref.id !== k.ref && available(ref, tick);
  if (fresh && !k.arrived) {
    if (Math.hypot(ref.x - k.x, ref.y - k.y) > 1.4) moveTo(ref, k.x, k.y, 5);
    else { ref.vx = ref.vy = 0; k.arrived = tick; }
  }
  if ((k.arrived && tick >= k.arrived + 120) || tick >= k.at + 60 * 26 || (!fresh && tick >= k.at + 60 * 14)) {
    m.halted = null; delete m.refKilled;
    w.bus.emit({ type: "fb_resumed", t: tick });
    return false;
  }
  return fresh;
}

/** A red card at a stoppage for something done in play, if the referee is there to see it and it's still his to give. */
function lateRed(w: World, m: MatchState, c: Candidate): void {
  const s = w.state, tick = s.tick, ref = s.actors[m.officials.referee], offender = c.actor ? s.actors[c.actor] : undefined;
  if (!offender?.fb || offender.fb.status !== "playing" || !available(ref, tick)) return;
  if (!chance(s.rng.match, clamp(1.12 - Math.hypot(ref.x - c.x, ref.y - c.y) / 50, 0.45, 0.95))) { w.bus.emit({ type: "fb_foul_missed", t: tick, by: c.actor, on: c.victim, severity: c.severity, team: c.team }); return; }
  m.stats[c.team].fouls++; m.stoppage += 3;
  // (He may not be having it: authority.ts defies.)
  const defied = defies(w, m, offender, "red");
  if (!defied) { m.stats[c.team].reds++; sendOff(w, m, offender, "sent_off"); }
  w.bus.emit({ type: "fb_foul", t: tick, by: c.actor, on: c.victim, team: c.team, card: "red", penalty: false, phantom: false, late: true, defied });
}

function ruleFoul(w: World, m: MatchState, c: Candidate): void {
  const s = w.state, tick = s.tick, rng = s.rng.match;
  const ref = s.actors[m.officials.referee];
  const offender = s.actors[c.actor!], victim = c.victim ? s.actors[c.victim] : undefined;
  const fav = favour(ref, c.team);
  const d = Math.hypot(ref.x - c.x, ref.y - c.y);
  let pSee = clamp(1.12 - d / 50 + (c.severity ?? 0) * 0.15, 0.45, 0.985);
  if (!attentive(ref, tick)) pSee *= 0.08;
  // Off the ball and away from it: he's watching the ball.
  if (c.offBall) pSee *= d > 14 ? 0.3 : 0.75;
  if (!available(ref, tick)) pSee = 0;
  pSee *= 1 - 0.8 * Math.max(0, fav);
  if (m.mods) pSee = Math.min(0.99, pSee * m.mods.see[c.team]);
  if (c.phantom) pSee = 1;
  if (!chance(rng, pSee)) {
    w.bus.emit({ type: "fb_foul_missed", t: tick, by: c.actor, on: c.victim, severity: c.severity, team: c.team });
    return;
  }
  let sev = (c.severity ?? 0) + 0.35 * (ref.off!.strictness - 0.5) - 0.5 * fav;
  if (m.mods) sev += m.mods.card[c.team];
  m.stats[c.team].fouls++;
  const penalty = inBox(c.x, c.y, -dirOf(m, c.team));
  let card: "none" | "yellow" | "second_yellow" | "red" = "none", defied = false;
  if (offender?.fb && !c.phantom) {
    if (sev > 1.38) card = "red";
    else if (sev > 0.84) card = offender.fb.yellows >= 1 ? "second_yellow" : "yellow";
    if (card !== "none") m.stoppage += 3;
    if (card === "yellow" || card === "second_yellow") { offender.fb.yellows++; m.stats[c.team].yellows++; }
    // (A card for a man with a blade, or one told to kill: he may not take it. Then he isn't off: he's coming.)
    if (card !== "none") defied = defies(w, m, offender, card);
    if ((card === "red" || card === "second_yellow") && !defied) { m.stats[c.team].reds++; sendOff(w, m, offender, "sent_off"); }
  }
  w.bus.emit({ type: "fb_foul", t: tick, by: c.actor, on: c.victim, team: c.team, card, penalty, phantom: !!c.phantom, defied });

  // Is he hurt?
  if (victim?.fb && !c.phantom && (c.severity ?? 0) > 0.9 && chance(rng, 0.18)) {
    const leaves = chance(rng, 0.4);
    victim.fb.stunUntil = tick + 360;
    m.stoppage += 6;
    w.bus.emit({ type: "fb_injury", t: tick, id: victim.id, team: victim.fb.team, leaves });
    if (leaves) queueSub(w, m, victim, "injured");
  }
  beginRestart(w, m, penalty ? "penalty" : "free_kick", other(c.team), c.x, c.y, penalty ? 5 : card !== "none" ? 4 : 2.4);
  if (penalty && m.mods?.var && !c.phantom) varPenalty(w, m, other(c.team), c.victim);
  if (m.mods && offender?.fb && victim?.fb && !c.phantom && !defied) confront(w, m, offender, victim, card !== "none");
}

/**
 * A wound-up side doesn't take a decision quietly. One of them (the nearest who isn't already involved) runs
 * over while the free kick waits: at the man who did it if their own lad is on the floor, at the referee if
 * the decision went against them. A referee who is doing his job books him for it now and then.
 */
function confront(w: World, m: MatchState, offender: Actor, victim: Actor, carded: boolean): void {
  const s = w.state, tick = s.tick, rng = s.rng.match, md = m.mods!;
  const vt = victim.fb!.team, ot = offender.fb!.team;
  // The fouled side squares up to the man who did it; the punished side has it out with the referee.
  const side: TeamIdx | -1 = md.team[vt].hyper > 0 && chance(rng, 0.3 * md.team[vt].hyper) ? vt
    : md.team[ot].hyper > 0 && chance(rng, (carded ? 0.4 : 0.15) * md.team[ot].hyper) ? ot : -1;
  if (side === -1) return;
  const target = side === vt ? offender : s.actors[m.officials.referee];
  if (!target || (target.fb && target.fb.status !== "playing")) return;
  let who: Actor | null = null, bd = 30;
  for (const a of playing(s, m, side)) {
    if (a === offender || a === victim || a.fb!.role === "GK" || a.fb!.controlled || a.fb!.boltAt || a.fb!.stunUntil > tick) continue;
    const d = Math.hypot(a.x - target.x, a.y - target.y);
    if (d < bd) { bd = d; who = a; }
  }
  if (!who) return;
  who.fb!.beefWith = target.id; who.fb!.beefUntil = tick + 210;
  if (m.restart) m.restart.readyAt += 90;
  // Booked for it, if the referee is in any mood to (a compromised one lets his favourites shout).
  let card: "none" | "yellow" | "second_yellow" = "none";
  const ref = s.actors[m.officials.referee];
  if (chance(rng, clamp(0.08 + 0.4 * (ref.off!.strictness - 0.5) + 0.5 * md.card[side] - 0.4 * favour(ref, side), 0, 0.8))) {
    card = who.fb!.yellows >= 1 ? "second_yellow" : "yellow";
    who.fb!.yellows++; m.stats[side].yellows++; m.stoppage += 3;
    // (Booked for shouting at the referee, with a blade in his hand: the same question. authority.ts defies.)
    if (defies(w, m, who, card)) { w.bus.emit({ type: "fb_foul", t: tick, by: who.id, on: null, team: side, card, penalty: false, phantom: false, defied: true, dissent: true }); return; }
    if (card === "second_yellow") { m.stats[side].reds++; sendOff(w, m, who, "sent_off"); }
  }
  w.bus.emit({ type: "fb_confrontation", t: tick, by: who.id, on: target.id, team: side, card });
}

/** A referee who favours the team that just lost the ball may see a foul that was not there. */
export function maybePhantomFoul(w: World, m: MatchState, tackler: Actor, carrier: Actor): void {
  const s = w.state, ref = s.actors[m.officials.referee];
  if (!attentive(ref, s.tick)) return;
  const fav = favour(ref, carrier.fb!.team);
  if (fav > 0.05 && chance(s.rng.match, 0.3 * fav)) {
    m.pending.push({ kind: "foul", t: s.tick, x: carrier.x, y: carrier.y, team: tackler.fb!.team, actor: tackler.id, victim: carrier.id, severity: 0.3, phantom: true });
  }
}

function ruleOffside(w: World, m: MatchState, c: Candidate): void {
  const s = w.state, tick = s.tick;
  const ref = s.actors[m.officials.referee];
  const ars = m.officials.assistants.map((id) => s.actors[id]);
  const ar = ars.find((a) => a.off!.half === (Math.sign(c.x) || 1)) ?? ars[0];
  const margin = c.margin ?? 0;
  const perceived = margin + gauss(s.rng.match) * 0.3 - 0.6 * favour(ref, c.team);
  if (attentive(ar, tick) && available(ref, tick) && perceived > 0.12) {
    m.stats[c.team].offsides++;
    w.bus.emit({ type: "fb_offside", t: tick, by: c.actor, team: c.team, wrong: margin <= 0, margin });
    beginRestart(w, m, "free_kick", other(c.team), c.x, c.y, 2.2);
  } else if (margin > 0.12) {
    w.bus.emit({ type: "fb_offside_missed", t: tick, by: c.actor, team: c.team, margin });
  }
}

/** Returns true once someone has ruled. */
function ruleGoal(w: World, m: MatchState, c: Candidate): boolean {
  const s = w.state, tick = s.tick, rng = s.rng.match;
  const ref = s.actors[m.officials.referee];
  let by = ref;
  if (m.mods && m.mods.lawless) {
    // No recognised referee at all. The ball's in the net and everybody saw it, but nobody can give it: the
    // goal goes on a list for whoever takes charge next, and they kick off again among themselves.
    (m.unrecognised ??= []).push(c);
    w.bus.emit({ type: "fb_goal_pending", t: tick, team: c.team, by: c.actor, og: !!c.ownGoal, pending: pendingCount(m) });
    m.next = { type: "kickoff", team: other(c.team), x: 0, y: 0 };
    return true;
  }
  if (!available(ref, tick)) {
    // Nobody in charge. After a while the fourth official takes it upon himself.
    if (tick < c.t + 240) return false;
    by = s.actors[m.officials.fourth];
  }
  // VAR (WP7): this side's goals are being looked at. With nobody's being looked at, this is "give" at once.
  if (m.mods?.var || m.gridlock || m.review) { const v = varGoal(w, m, c); if (v === "wait") return false; if (v === "off") return true; }
  const scorer = c.actor ? s.actors[c.actor] : undefined;
  const legit = !!scorer?.fb && scorer.fb.status === "playing";
  if (!legit) {
    const noticed = chance(rng, by === ref ? (attentive(ref, tick) ? 0.97 : 0.4) : 0.6);
    if (noticed) {
      w.bus.emit({ type: "fb_no_goal", t: tick, reason: "intruder", by: c.actor, team: c.team, official: by.id });
      const defending = other(c.team);
      m.next = { type: "goal_kick", team: defending, x: -dirOf(m, defending) * HL, y: 0 };
      return true;
    }
  }
  m.score[c.team]++;
  if (legit && !c.ownGoal) scorer!.fb!.goals++;
  m.stoppage += 4.5;
  // Given: he's away to celebrate it, and the kick-off waits for that (prep.ts). (Before it's said, so whoever shows
  // it knows where he's gone.)
  delete m.party;
  if (legit && !c.ownGoal && m.phase === "goal_pause") { celebrateGoal(w, m, scorer!); if (m.party) m.phaseUntil = Math.max(m.phaseUntil, tick + 400); }
  w.bus.emit({ type: "fb_goal", t: tick, team: c.team, by: c.actor, og: !!c.ownGoal, legit, score: [m.score[0], m.score[1]], official: by.id });
  m.next = { type: "kickoff", team: other(c.team), x: 0, y: 0 };
  return true;
}

const pendingCount = (m: MatchState): [number, number] => {
  const n: [number, number] = [0, 0];
  for (const c of m.unrecognised ?? []) n[c.team]++;
  return n;
};

/**
 * Somebody with authority finally rules on the goals that went in while there was nobody to give them:
 * each one stands or it never happened. Returns how many were given to each side.
 */
export function settleUnrecognised(w: World, m: MatchState, official: string | null, give: (c: Candidate) => boolean, only?: TeamIdx): [number, number] {
  const s = w.state, tick = s.tick, given: [number, number] = [0, 0];
  // Any goal still waiting for a ruling the ordinary way is in the same boat.
  const waiting = m.pending.filter((c) => c.kind === "goal");
  if (waiting.length) { m.pending = m.pending.filter((c) => c.kind !== "goal"); (m.unrecognised ??= []).push(...waiting); if (m.phase === "goal_pause" && !m.next) m.next = { type: "kickoff", team: other(waiting[0].team), x: 0, y: 0 }; }
  // One side's goals only, if asked: the rest stay on the list for somebody else.
  const all = m.unrecognised ?? [], list = only === undefined ? all : all.filter((c) => c.team === only);
  const rest = only === undefined ? [] : all.filter((c) => c.team !== only);
  if (rest.length) m.unrecognised = rest; else delete m.unrecognised;
  for (const c of list) {
    const scorer = c.actor ? s.actors[c.actor] : undefined;
    if (give(c)) {
      m.score[c.team]++; given[c.team]++;
      if (scorer?.fb && !c.ownGoal) scorer.fb.goals++;
      w.bus.emit({ type: "fb_goal", t: tick, team: c.team, by: c.actor, og: !!c.ownGoal, legit: !!scorer?.fb, score: [m.score[0], m.score[1]], official, late: true });
    } else {
      w.bus.emit({ type: "fb_no_goal", t: tick, reason: "unrecognised", by: c.actor, team: c.team, official });
    }
  }
  return given;
}

function moveTo(a: Actor, tx: number, ty: number, speed: number): void {
  const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy);
  if (d < 0.3) { a.vx = a.vy = 0; return; }
  const st = Math.min(d, speed * DT);
  a.vx = (dx / d) * speed; a.vy = (dy / d) * speed;
  a.x += (dx / d) * st; a.y += (dy / d) * st; a.facing = Math.atan2(dy, dx);
}

/** What VAR looks at, when it looks at a man done to death on the pitch: one at a time on the strap, and none of them
 *  twice in a match (the order starts somewhere different for each fixture). The procedure, followed to the letter.
 *  (Fun audit, 5 Dec: one still picture of a blood pool and "CHECKING: VIOLENT CONDUCT" for eleven seconds.) */
export const CONDUCT_CHECKS = [
  "CHECKING: POSSIBLE HANDBALL", "CHECKING: WAS THE HEAD OFFSIDE", "CHECKING: WHO TOUCHED IT LAST", "CHECKING: IS HE STILL A PLAYER",
  "CHECKING: WAS THE BALL IN PLAY", "CHECKING: CLEAR AND OBVIOUS ERROR", "CHECKING: WAS HE MAKING THE MOST OF IT", "CHECKING: STUDS SHOWING",
  "CHECKING: IS HE INTERFERING WITH PLAY", "CHECKING: DOES THE BODY COUNT AS PART OF THE WALL", "CHECKING: ATTEMPT TO PLAY THE BALL",
  "CHECKING: IS HE TIME-WASTING", "CHECKING: WHICH PARTS OF HIM ARE ONSIDE", "LAW 12: READING IT AGAIN", "CHECKING: SHOULD THE LINESMAN HAVE FLAGGED",
  "CHECKING: PERSISTENT INFRINGEMENT", "CHECKING: DOES HE NEED TO LEAVE THE FIELD FOR TREATMENT", "CONTACTING THE GOVERNING BODY",
];
/** Where the pitchside monitor stands: the tunnel side, by the halfway line, between the tunnel and the home dugout. */
export const VAR_MONITOR = { x: 3, y: -HW - 1.3 };
/** How long before the verdict the referee turns from the monitor and draws the screen in the air (ticks). */
const SIGN_TICKS = 170;
const CONDUCT_WHY = ["no specific law against this", "no specific law against this", "nothing in the laws covers it", "the laws do not mention it"];
/** A stabbing or a head stamped flat, about to be ruled on: now and then VAR takes it instead. Play stops while it
 *  looks; it finds no law against it, and play goes on: no card. (Owner, 3 Dec: "sometimes a pause in play for VAR
 *  review and it can come back like saying VAR can't find a specific rule against this so play continues".) */
function conductReview(w: World, m: MatchState, c: Candidate): boolean {
  const s = w.state, tick = s.tick;
  if (m.varDead || m.conduct || m.review || m.gridlock || m.halted || (m.phase !== "live" && m.phase !== "restart")) return false;
  if (tick - (m.conductAt ?? -1e9) < 60 * 150 || !chance(s.rng.match, 0.6)) return false;
  // (About ten seconds, three or four checks: at 15 to 20 it was a long look at nothing. Critic, 3 Dec.)
  m.conduct = { c, until: tick + Math.round(rndRange(s.rng.match, 10, 13) * 60), next: tick + 120, step: 0, at: tick };
  m.conductAt = tick;
  m.halted = "var";
  w.bus.emit({ type: "fb_halted", t: tick, reason: "var" });
  w.bus.emit({ type: "fb_var_start", t: tick, team: c.team, by: c.actor, on: c.victim, what: "conduct", x: c.x, y: c.y });
  return true;
}
function stepConduct(w: World, m: MatchState): void {
  const cr = m.conduct!, s = w.state, tick = s.tick, r = s.rng.match;
  if (tick >= cr.next && tick < cr.until) {
    cr.step++; cr.next = tick + Math.round(rndRange(r, 2.6, 3.2) * 60);
    // (Once the whole procedure has been gone through this match, the strap stays on the last of it: nothing again. And
    // nothing new once the referee has drawn the screen: the verdict is next.)
    const n = m.conductChecks ?? 0;
    if (n < CONDUCT_CHECKS.length && !cr.signed) { m.conductChecks = n + 1; w.bus.emit({ type: "fb_var_check", t: tick, team: cr.c.team, conduct: true, n: cr.step, text: CONDUCT_CHECKS[(n + fixtureHash(m)) % CONDUCT_CHECKS.length] }); }
  }
  // The referee, at the monitor (or wherever he has got to), turns and draws the screen in the air: the verdict is coming.
  if (!cr.signed && tick >= cr.until - SIGN_TICKS) {
    const ref = s.actors[m.officials.referee];
    cr.signed = true;
    if (available(ref, tick)) w.bus.emit({ type: "fb_var_sign", t: tick, by: ref.id, x: ref.x, y: ref.y, atMonitor: Math.hypot(ref.x - VAR_MONITOR.x, ref.y - VAR_MONITOR.y) < 2.5 });
  }
  if (tick < cr.until) return;
  delete m.conduct; m.conductEnd = tick;
  w.bus.emit({ type: "fb_var_end", t: tick, team: cr.c.team, by: cr.c.actor, on: cr.c.victim, given: false, conduct: true, reason: CONDUCT_WHY[Math.floor(rnd(r) * CONDUCT_WHY.length)] });
  if (m.halted === "var") { m.halted = null; w.bus.emit({ type: "fb_resumed", t: tick }); }
}

/** Where in the procedure a fixture starts (the same match, the same order; the next match, somewhere else). */
const fixtureHash = (m: MatchState): number => { let h = 0; for (const c of `${m.teams[0].name}|${m.teams[1].name}`) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
/** The referee during VAR's look at a body: a moment to take it in, a jog to the pitchside monitor, his head in it; from
 *  the sign till the verdict, stood still facing the pitch. His feet only: the verdict is VAR's, and was always going
 *  to be the same. */
function stepMonitor(m: MatchState, ref: Actor, tick: number): void {
  const cr = m.conduct!, tx = VAR_MONITOR.x - 1, ty = VAR_MONITOR.y + 0.75;
  if (cr.signed || tick < (cr.at ?? 0) + 40) { ref.vx = ref.vy = 0; if (cr.signed) ref.facing = Math.PI / 2; return; }
  if (Math.hypot(tx - ref.x, ty - ref.y) > 0.3) moveTo(ref, tx, ty, 6.8);
  else { ref.vx = ref.vy = 0; ref.facing = Math.atan2(VAR_MONITOR.y - ref.y, VAR_MONITOR.x - ref.x); }
}

/** How many penalties out of nothing he'll give, by how much he's had. */
const BENT_PENS = [0, 0, 1, 2, 3];
/** How many of theirs he'll do himself, top whack. */
const BENT_KILLS = 2;
/** A paid referee (types.ts Bent), earning it. He waits for his chance: their man near the England lad on the ball in
 *  the last third, and it's a penalty, wherever it was; their best man, and he walks over and sends him off for
 *  nothing; top whack, he goes after one of them himself, puts him down, stamps on his head till it goes, and books
 *  the body. True while he's busy (his own feet, not the ball's). */
function stepBent(w: World, m: MatchState): boolean {
  const s = w.state, tick = s.tick, ref = s.actors[m.officials.referee], bt = ref?.off?.bent;
  if (!bt || !available(ref, tick) || m.halted || m.conduct || m.review) return false;
  const opp = other(bt.team), live = m.phase === "live";
  // Top whack: he does one of them himself. (Through a restart as well, once he's started: the kick waits for him.)
  if (bt.kill) {
    const k = bt.kill, v = s.actors[k.on];
    if (!v?.fb || tick > k.until || (m.phase !== "live" && m.phase !== "restart")) { bt.kill = undefined; bt.nextKill = tick + 60 * 50; return false; }
    if (m.restart) m.restart.readyAt = Math.max(m.restart.readyAt, tick + 60);
    const d = Math.hypot(v.x - ref.x, v.y - ref.y);
    if (k.stage === "go") {
      if (v.fb.status !== "playing" || v.dead) { bt.kill = undefined; return false; }
      if (d > 0.95) { moveTo(ref, v.x, v.y, 7.2); return true; }
      ref.vx = ref.vy = 0; ref.facing = Math.atan2(v.y - ref.y, v.x - ref.x);
      // Down he goes: a punch he never saw coming. (The ball's taken off him if he had it.)
      const dx = v.x - ref.x, dy = v.y - ref.y, dd = Math.hypot(dx, dy) || 1;
      if (m.ball.owner === v.id) { m.ball.owner = null; m.ball.held = false; m.ball.freeUntil = tick + 6; }
      v.fb.stunUntil = Math.max(v.fb.stunUntil, tick + 60 * 40); v.vx = (dx / dd) * 5.5; v.vy = (dy / dd) * 5.5;
      w.bus.emit({ type: "fb_assault", t: tick, by: ref.id, on: v.id, kind: "punch", team: bt.team, x: v.x, y: v.y, official: false, fatal: false, referee: true });
      k.stage = "down"; k.next = tick + 80; k.n = 0;
      return true;
    }
    if (k.stage === "down") {
      if (d > 0.85) { moveTo(ref, v.x, v.y, 2.5); return true; }
      ref.vx = ref.vy = 0; ref.facing = Math.atan2(v.y - ref.y, v.x - ref.x);
      if (tick < k.next) return true;
      const last = k.n >= 2;
      w.bus.emit({ type: "fb_headstamp", t: tick, by: ref.id, on: v.id, team: bt.team, n: k.n, final: last, x: v.x, y: v.y, referee: true });
      if (!last) { k.n++; k.next = tick + 36; return true; }
      v.splat = tick; v.vx = v.vy = 0; v.fb.stunUntil = Math.max(v.fb.stunUntil, tick + 60 * 40);
      bt.kills++; k.stage = "book"; k.next = tick + 100;
      return true;
    }
    // And the body's booked: for going down too easily. A free kick to England, where he lies.
    ref.vx = ref.vy = 0;
    if (tick < k.next) return true;
    w.bus.emit({ type: "fb_foul", t: tick, by: v.id, on: ref.id, team: opp, card: "yellow", penalty: false, phantom: true, bent: "corpse" });
    m.stats[opp].fouls++;
    bt.kill = undefined; bt.nextKill = tick + 60 * 45;
    if (m.phase === "live") beginRestart(w, m, "free_kick", bt.team, v.x, v.y, 4);
    return false;
  }
  // A written match (stadium/script.ts): he does what it hands him, a red with a reason, and nothing of his own.
  const scripted = !!m.mods?.script;
  if (scripted) return bentScripted(w, m, ref, bt);
  if (!live) return false;
  // A penalty, out of nothing: their man near ours on the ball in the last third, and he points to the spot.
  const car = m.ball.owner ? s.actors[m.ball.owner] : undefined;
  if (bt.pens < BENT_PENS[Math.min(4, bt.level)] && tick >= bt.nextPen && car?.fb?.team === bt.team && car.x * dirOf(m, bt.team) > HL - 30) {
    const near = playing(s, m, opp).find((o) => o.fb!.role !== "GK" && Math.hypot(o.x - car.x, o.y - car.y) < 5);
    if (near) {
      bt.pens++; bt.nextPen = tick + 60 * 50;
      m.stats[opp].fouls++;
      w.bus.emit({ type: "fb_foul", t: tick, by: near.id, on: car.id, team: opp, card: "none", penalty: true, phantom: true, bent: inBox(car.x, car.y, dirOf(m, bt.team)) ? "pen" : "pen_far" });
      beginRestart(w, m, "penalty", bt.team, car.x, car.y, 5);
      return false;
    }
  }
  // Their best man, off, for nothing: he walks up to him and shows it.
  if (bt.level >= 3 && !bt.red?.done) {
    let t = bt.red ? s.actors[bt.red.on] : undefined;
    if (!t?.fb || t.fb.status !== "playing") {
      const men = playing(s, m, opp).filter((o) => o.fb!.role !== "GK" && !isDown(o, tick));
      t = men.sort((p, q) => (+q.fb!.star - +p.fb!.star) || (q.fb!.shooting + q.fb!.pace - p.fb!.shooting - p.fb!.pace))[0];
      if (!t) return false;
      bt.red = { on: t.id };
    }
    const d = Math.hypot(t.x - ref.x, t.y - ref.y);
    if (d > 2.2) { moveTo(ref, t.x, t.y, 6.8); return true; }
    ref.vx = ref.vy = 0; ref.facing = Math.atan2(t.y - ref.y, t.x - ref.x);
    bt.red!.done = true;
    m.stats[opp].fouls++; m.stats[opp].reds++; m.stoppage += 3;
    w.bus.emit({ type: "fb_foul", t: tick, by: t.id, on: null, team: opp, card: "red", penalty: false, phantom: true, bent: "red" });
    const x = t.x, y = t.y;
    sendOff(w, m, t, "sent_off");
    beginRestart(w, m, "free_kick", bt.team, x, y, 4);
    return false;
  }
  // Top whack: one of theirs, himself. The nearest who's up and about.
  if (bt.level >= 4 && bt.kills < BENT_KILLS && tick >= bt.nextKill) {
    let v: Actor | undefined, bd = 26;
    for (const o of playing(s, m, opp)) {
      if (isDown(o, tick)) continue;
      const d = Math.hypot(o.x - ref.x, o.y - ref.y);
      if (d < bd) { bd = d; v = o; }
    }
    if (!v) { bt.nextKill = tick + 60 * 3; return false; }
    bt.kill = { on: v.id, stage: "go", n: 0, next: 0, until: tick + 60 * 16 };
    w.bus.emit({ type: "fb_rage", t: tick, by: ref.id, on: v.id, team: bt.team, official: false, referee: true });
    return true;
  }
  return false;
}

/** The script's red (stadium/script.ts sets `bt.red` with a reason): he walks up to the man and shows it, at a stoppage
 *  as well as in play. A man shown it "under suspicion" stays where he is: what happens to him is the crowd's. */
function bentScripted(w: World, m: MatchState, ref: Actor, bt: NonNullable<NonNullable<Actor["off"]>["bent"]>): boolean {
  const s = w.state, tick = s.tick, r = bt.red;
  if (!r?.why || r.done || (m.phase !== "live" && m.phase !== "restart")) return false;
  const t = s.actors[r.on];
  if (!t?.fb || t.fb.status !== "playing" || t.dead) { bt.red = undefined; return false; }
  if (m.restart) m.restart.readyAt = Math.max(m.restart.readyAt, tick + 60);
  const d = Math.hypot(t.x - ref.x, t.y - ref.y);
  if (d > 2.2) { moveTo(ref, t.x, t.y, 7.4); return true; }
  ref.vx = ref.vy = 0; ref.facing = Math.atan2(t.y - ref.y, t.x - ref.x);
  r.done = true;
  const opp = t.fb.team;
  m.stats[opp].fouls++; m.stats[opp].reds++;
  w.bus.emit({ type: "fb_foul", t: tick, by: t.id, on: null, team: opp, card: "red", penalty: false, phantom: true, bent: "red", why: r.why });
  const x = t.x, y = t.y;
  if (r.why === "paedo") { t.fb.stunUntil = Math.max(t.fb.stunUntil, tick + 60 * 30); t.vx = t.vy = 0; if (m.ball.owner === t.id) { m.ball.owner = null; m.ball.held = false; } }
  else sendOff(w, m, t, "sent_off");
  if (m.phase === "live") beginRestart(w, m, "free_kick", bt.team, x, y, 4);
  return false;
}

export function stepOfficials(w: World, m: MatchState): void {
  const s = w.state, tick = s.tick, b = m.ball;
  // (A man gone to the VAR room: the review waits for him, and he decides it.)
  const raid = stepVarRaid(w, m);
  if (!raid && m.review?.pen) stepVarPen(w, m);
  if (!raid && m.conduct) stepConduct(w, m);
  if (m.defy) stepDefy(w, m);
  const walkingOn = m.refKilled ? stepRefKilled(w, m) : false;

  // Rulings.
  if (m.pending.length) {
    const keep: Candidate[] = [];
    for (const c of m.pending) {
      // (One that's to be ruled on in a moment: the referee takes it in first.)
      if (c.t > tick) { keep.push(c); continue; }
      if (c.kind === "goal") { if (!ruleGoal(w, m, c)) keep.push(c); }
      // (A card up to a man who isn't going, and the man coming: he sees nothing else. He was sending a second man
      // off with the first three yards away.)
      else if (m.defy) continue;
      else if (c.kind === "foul" && (c.severity ?? 0) >= 2 && !(m.mods && m.mods.lawless) && conductReview(w, m, c)) continue;
      else if (m.phase !== "live") {
        // Play had already stopped. Violent conduct (a stabbing) is still a red at the stoppage, if he saw it.
        if (c.kind === "foul" && (c.severity ?? 0) >= 2 && !(m.mods && m.mods.lawless)) lateRed(w, m, c);
      }
      else if (m.mods && m.mods.lawless) {
        // Nobody to rule on it. It happened; that's all anyone can say.
        if (c.kind === "foul") w.bus.emit({ type: "fb_foul_unjudged", t: tick, by: c.actor, on: c.victim, severity: c.severity, team: c.team });
      }
      else if (c.kind === "foul") ruleFoul(w, m, c);
      else ruleOffside(w, m, c);
    }
    m.pending = keep;
  }

  // Positions. (A paid referee about his business goes where that takes him.)
  const ref = s.actors[m.officials.referee];
  if (stepBent(w, m) || walkingOn || m.defy) { /* his own feet */ }
  else if (m.conduct && available(ref, tick)) stepMonitor(m, ref, tick);
  else if (available(ref, tick) && decoyRefBusy(m, tick)) {
    // A goal with the wrong ball: over to the corner flag, to tell them.
    const p = decoyRefSpot(m)!;
    if (Math.hypot(p.x - ref.x, p.y - ref.y) > 1.5) moveTo(ref, p.x, p.y, 6.2); else ref.vx = ref.vy = 0;
  }
  else if (available(ref, tick) && !(m.cfg.venue && (m.phase === "pre" || m.phase === "break"))) {
    if (m.phase === "live" || m.phase === "restart") {
      const tx = clamp(b.x - Math.sign(b.x || 1) * 4, -HL + 3, HL - 3), ty = clamp(b.y + (b.y > 0 ? -7 : 7), -HW + 2, HW - 2);
      if (Math.hypot(tx - ref.x, ty - ref.y) > 2.5) moveTo(ref, tx, ty, 5.6); else ref.vx = ref.vy = 0;
    } else if (m.phase === "break" || m.phase === "finished") moveTo(ref, 0, -HW - 6, 3);
    else ref.vx = ref.vy = 0;
  }
  for (const id of m.officials.assistants) {
    const ar = s.actors[id], off = ar.off!;
    if (!available(ar, tick)) continue;
    // (Walked out with the teams, he goes to his touchline before the kick-off, not after it: at kick-off one stood in
    // the centre circle beside the referee. Critic, 3 Dec. Still in the tunnel or the dressing room, he stays put.)
    if (m.cfg.venue && (m.phase === "pre" || m.phase === "break")) {
      if (m.phase === "pre" && Math.abs(ar.x) < HL && Math.abs(ar.y) < HW) moveTo(ar, clamp(ar.x, -HL / 2, HL / 2), off.line * (HW + 1), 3);
      continue;
    }
    const defTeam = ([0, 1] as TeamIdx[]).find((t) => dirOf(m, t) === -off.half)!;
    const xs = playing(s, m, defTeam).map((p) => p.x * off.half).sort((p, q) => q - p);
    const line = Math.max(xs.length > 1 ? xs[1] : 0, b.x * off.half, 0);
    moveTo(ar, clamp(line, 0, HL) * off.half, off.line * (HW + 1), 6.5);
  }
}

/** Something unpleasant happens to an official; used by the sandbox later. */
export function refereeAvailable(w: World, m: MatchState): boolean {
  return available(w.state.actors[m.officials.referee], w.state.tick);
}
