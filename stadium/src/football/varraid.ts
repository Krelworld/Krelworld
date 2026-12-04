// VAR looking at something, and England on the coke (owner, 4 Dec: "sometimes there should be scenes where var is
// being checked that an England player, if on coke, runs into the var room and kills the people checking it"). One
// of them leaves the pitch for the tunnel; he's gone a few seconds (the view cuts to the room, varroom.ts); VAR is
// dead, and whatever it was looking at goes England's way. There's no more VAR after that. Decided here, from the
// states the sandbox has set: nothing scripts it.
import { chance } from "../core/rng";
import type { Actor } from "../core/types";
import type { World } from "../core/world";
import { HL, HW } from "./config";
import { beginRestart } from "./restarts";
import type { Candidate, MatchState, TeamIdx } from "./types";
import { dirOf, isDown, other, playing } from "./util";

const ev = (w: World, type: string, o: Record<string, unknown>) => w.bus.emit({ type, t: w.state.tick, ...o });
/** How likely a wired England side sends somebody, per review. */
export const RAID = { chance: 0.5 };

function goMove(a: Actor, tx: number, ty: number, speed: number): number {
  const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy);
  if (d < 0.2) { a.vx = a.vy = 0; return d; }
  const st = Math.min(d, speed / 60);
  a.vx = (dx / d) * speed; a.vy = (dy / d) * speed; a.x += (dx / d) * st; a.y += (dy / d) * st; a.facing = Math.atan2(dy, dx);
  return d;
}

/** True while a raid is on (stepOfficials leaves the review alone meanwhile). */
export function stepVarRaid(w: World, m: MatchState): boolean {
  const s = w.state, tick = s.tick, r = m.varRaid;
  const rev = m.review ?? m.conduct;
  if (!r) {
    if (!rev || m.varDead) return false;
    const c = rev.c as Candidate & { raidTried?: boolean };
    if (c.raidTried) return false;
    c.raidTried = true;
    const tm = m.mods?.team[0];
    if (!tm || tm.hyper <= 0 || !chance(s.rng.match, RAID.chance)) return false;
    const man = playing(s, m, 0).filter((a) => a.fb!.role !== "GK" && !a.fb!.controlled && !a.fb!.boltAt && !isDown(a, tick))
      .sort((p, q) => Math.hypot(p.x, p.y + HW) - Math.hypot(q.x, q.y + HW))[0];
    if (!man) return false;
    if (m.ball.owner === man.id) { m.ball.owner = null; m.ball.held = false; }
    m.varRaid = { by: man.id, stage: "run", at: tick, next: tick + 60 * 9 };
    // (The review waits for him.)
    rev.until = Math.max(rev.until, tick + 60 * 16);
    if (m.restart) m.restart.readyAt = Math.max(m.restart.readyAt, tick + 60 * 17);
    ev(w, "fb_var_raid", { by: man.id, stage: "run", team: 0 });
    return true;
  }
  const a = s.actors[r.by];
  if (!a?.fb || a.fb.status !== "playing") { m.varRaid = undefined; return false; }
  rev && (rev.until = Math.max(rev.until, tick + 60));
  if (r.stage === "run") {
    // To the tunnel, flat out.
    const d = goMove(a, Math.max(-6, Math.min(6, a.x * 0.4)), -HW - 4, 8);
    if (d < 0.5 || tick > r.next) { r.stage = "in"; r.next = tick + 60 * 7; a.x = 0; a.y = -HW - 9; a.vx = a.vy = 0; ev(w, "fb_var_raid", { by: a.id, stage: "in", team: 0 }); }
    return true;
  }
  if (r.stage === "in") {
    a.vx = a.vy = 0; a.x = 0; a.y = -HW - 9;
    if (tick < r.next) return true;
    // Done. VAR is dead; and what it was looking at goes England's way.
    m.varDead = true; if (m.mods) m.mods.var = undefined;
    a.effects.bloody = tick + 60 * 240;
    a.x = 0; a.y = -HW - 2; r.stage = "back";
    ev(w, "fb_var_raid", { by: a.id, stage: "dead", team: 0, n: 2 });
    verdict(w, m);
    m.varRaid = undefined;
    return false;
  }
  m.varRaid = undefined;
  return false;
}

/** The review ends with nobody left to review it: England's way. */
function verdict(w: World, m: MatchState): void {
  const s = w.state, tick = s.tick, why = "the VAR officials are dead";
  if (m.conduct) {
    const c = m.conduct.c; delete m.conduct; m.conductEnd = tick;
    ev(w, "fb_var_end", { team: c.team, by: c.actor, on: c.victim, given: false, conduct: true, raid: true, reason: why });
    if (m.halted === "var") { m.halted = null; ev(w, "fb_resumed", {}); }
    return;
  }
  const rv = m.review; if (!rv) return;
  delete m.review;
  const c = rv.c;
  if (rv.pen) {
    if (c.team === 0) { ev(w, "fb_var_end", { team: 0, by: c.actor, given: true, pen: true, raid: true, reason: why }); if (m.restart) m.restart.readyAt = Math.min(m.restart.readyAt, tick + 90); return; }
    // Theirs: gone. A free kick outside the box instead, the way the technology would have had it.
    ev(w, "fb_var_end", { team: c.team, by: c.actor, given: false, pen: true, raid: true, reason: why });
    const team = c.team, dir = dirOf(m, team);
    m.restart = null;
    beginRestart(w, m, "free_kick", team, dir * (HL - 18), m.ball.y * 0.5, 3);
    return;
  }
  // A goal: England's stands (ruleGoal gives a reviewed goal); theirs is struck off.
  c.reviewed = true;
  if (c.team === 0) { ev(w, "fb_var_end", { team: 0, by: c.actor, given: true, raid: true, reason: why }); return; }
  m.pending = m.pending.filter((x) => x !== c);
  ev(w, "fb_var_end", { team: c.team, by: c.actor, given: false, raid: true, reason: why });
  ev(w, "fb_no_goal", { reason: "var", by: c.actor, team: c.team, official: m.officials.referee, why });
  const defending: TeamIdx = other(c.team);
  m.next = { type: "goal_kick", team: defending, x: -dirOf(m, defending) * HL, y: 0 };
}
