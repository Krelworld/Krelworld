// Bodies stay down. A footballer hurt badly enough to go off lies where he went down (football/restarts.ts offField),
// out of the match: then two first-aiders jog on from the tunnel with a stretcher, roll him on and carry him off,
// play going on round them, and he ends up where the off always went (the tunnel). (He used to vanish the tick he
// was hit: the blow had no aftermath. Audit, 5 Dec.) The dead are left where they lie: nobody runs for them.
//
// The first-aiders are the clean-up crew to the rest of the ground (job "cleanup": they see nothing, security.ts
// witnessesOf), and nothing here touches the football: the man is already off the team sheet.
//
// With a side on the KILL talk the grass is slick with it, and now and then a first-aider goes over in it and they
// drop him. They pick him up again.
import type { Actor, Id } from "../core/types";
import { DT } from "../core/types";
import { chance, pick, rndRange } from "../core/rng";
import type { World } from "../core/world";
import { HW } from "../football/config";
import type { MatchState } from "../football/types";
import { SPOTS } from "./layout";
import { goTo, spawnStaff } from "./npc";

export interface Stretcher {
  /** The man on it. */
  who: Id;
  /** Head end and foot end. */
  by: [Id, Id];
  phase: "out" | "load" | "carry" | "dropped";
  /** When this phase ends (out: when they give up walking and are simply there). */
  until: number;
  /** The middle of the stretcher, while it is carried. */
  x: number; y: number;
  /** Where they go over in the blood, if they do: a tick into the carry. */
  slipAt?: number;
}

/** Seconds from the man going down to the first-aiders leaving the tunnel. */
const CALL = 1.6;
/** Seconds to roll him on; to get him back on after they've dropped him; on the floor in between. */
const LOAD = 1.7, RELOAD = 1.3, DROPPED = 2.2;
/** Half the stretcher's length: where each first-aider stands from its middle. */
const HALF = 1.05;
/** Metres a second, with him on it. */
const CARRY = 1.9;
const NAMES = ["First-aider Barry", "First-aider Glenda", "First-aider Clive", "First-aider Pauline", "First-aider Terry", "First-aider Maureen", "First-aider Keith", "First-aider Sandra"];

const mouth = () => ({ x: SPOTS.tunnelTop.x, y: SPOTS.tunnelTop.y - 1.5 });
/** One side or other is on the KILL talk (fstates.ts): there is blood on the grass. */
const killTalk = (m: MatchState) => !!m.mods?.team.some((tm) => Object.values(tm.men ?? {}).some((mm) => mm?.talk === "kill"));

/** The stretcher he is on, if he is on one (the view draws it, and lifts him onto it). */
export const stretcherOf = (w: World, id: Id): Stretcher | undefined => w.state.stadium?.stretchers?.find((j) => j.who === id);

export function stepStretchers(w: World): void {
  const s = w.state, st = s.stadium!, m = s.match, tick = s.tick;
  if (!m) return;
  const jobs = (st.stretchers ??= []);
  // Somebody down who nobody has come for yet.
  if (tick % 15 === 0) for (const t of [0, 1] as const) for (const id of m.teams[t].squad) {
    const a = s.actors[id];
    if (!a?.fb || a.fb.lying === undefined || a.fb.status !== "gone" || tick - a.fb.lying < CALL * 60 || jobs.some((j) => j.who === id)) continue;
    if (a.dead) { a.fb.lying = undefined; continue; } // (left where he lies)
    jobs.push(send(w, a));
  }
  for (let i = jobs.length - 1; i >= 0; i--) if (!stepJob(w, m, jobs[i])) jobs.splice(i, 1);
}

/** Two of them out of the tunnel, at a jog, one for each end of him. */
function send(w: World, a: Actor): Stretcher {
  const s = w.state, r = s.rng.world, o = mouth(), tick = s.tick;
  const first = Math.floor(rndRange(r, 0, NAMES.length / 2)) * 2;
  const by = [0, 1].map((i) => {
    const b = spawnStaff(w, "cleanup", "medic", NAMES[first + i], o.x + (i ? 0.6 : -0.6), o.y - i * 0.6, { post: undefined, lines: [] });
    b.npc!.plan = [{ k: "go", x: a.x + (i ? HALF : -HALF), y: a.y, run: true }];
    return b.id;
  }) as [Id, Id];
  w.bus.emit({ type: "stretcher_out", t: tick, who: a.id, by });
  return { who: a.id, by, phase: "out", until: tick + 60 * 45, x: a.x, y: a.y };
}

/** One tick of one stretcher. False when it is over. */
function stepJob(w: World, m: MatchState, j: Stretcher): boolean {
  const s = w.state, tick = s.tick, a = s.actors[j.who], A = s.actors[j.by[0]], B = s.actors[j.by[1]];
  const fin = () => { for (const b of [A, B]) if (b?.npc) b.npc.plan = [{ k: "go", x: mouth().x + (b === A ? -0.6 : 0.6), y: mouth().y - 1.5 }, { k: "despawn" }]; return false; };
  if (!a?.fb) return fin();
  // Somebody has finished him off while they were on their way (ai.ts finishOff): he stays where he is, and they go.
  if (a.dead) { a.fb.lying = undefined; return fin(); }
  // One of them laid out (or gone): the other can't carry him alone. Down he goes, and somebody else will come.
  if (!A || !B || A.dead || B.dead || A.hiddenIn || B.hiddenIn || (j.phase !== "dropped" && (A.downUntil > tick || B.downUntil > tick))) {
    a.fb.lying = tick; return fin();
  }
  if (j.phase === "out") {
    const there = [A, B].every((b, i) => Math.hypot(b.x - (a.x + (i ? HALF : -HALF)), b.y - a.y) < 0.9);
    if (!there && tick < j.until) return true;
    // (Stuck, or arrived: either way, each at his end of him.)
    [A, B].forEach((b, i) => { b.x = a.x + (i ? HALF : -HALF); b.y = a.y; b.npc!.plan = [{ k: "wait", s: 600 }]; b.npc!.goal = null; b.facing = i ? Math.PI : 0; });
    a.facing = 0; j.x = a.x; j.y = a.y;
    j.phase = "load"; j.until = tick + Math.round(60 * LOAD);
    // On the KILL talk, there is blood on the grass, and now and then one of them goes over in it.
    if (killTalk(m) && chance(s.rng.world, 0.45)) j.slipAt = tick + Math.round(60 * (LOAD + rndRange(s.rng.world, 1.5, 4)));
    return true;
  }
  if (j.phase === "load") { hold(A, B, j); a.x = j.x; a.y = j.y; if (tick >= j.until) j.phase = "carry"; return true; }
  if (j.phase === "dropped") {
    hold(A, B, j);
    if (tick < j.until) return true;
    // Back on, and off they go again.
    j.phase = "load"; j.until = tick + Math.round(60 * RELOAD); a.facing = 0;
    return true;
  }
  // Carried: to the touchline in front of the tunnel, then in.
  const o = mouth(), wp = j.y > -HW - 1.2 ? { x: o.x, y: -HW - 1.5 } : o;
  const dx = wp.x - j.x, dy = wp.y - j.y, d = Math.hypot(dx, dy), stp = Math.min(d, CARRY * DT);
  if (d > 0.02) { j.x += (dx / d) * stp; j.y += (dy / d) * stp; }
  hold(A, B, j, d > 0.02 ? { x: (dx / d) * CARRY, y: (dy / d) * CARRY } : undefined);
  a.x = j.x; a.y = j.y; a.facing = 0;
  if (j.slipAt !== undefined && tick >= j.slipAt) {
    j.slipAt = undefined;
    const who = chance(s.rng.world, 0.5) ? A : B;
    who.downUntil = tick + Math.round(60 * (DROPPED - 0.3));
    a.x += rndRange(s.rng.world, -0.3, 0.3); a.y += 0.75; a.facing = pick(s.rng.world, [Math.PI / 2, -Math.PI / 2, Math.PI]);
    j.phase = "dropped"; j.until = tick + Math.round(60 * DROPPED);
    w.bus.emit({ type: "stretcher_dropped", t: tick, who: a.id, by: who.id, x: a.x, y: a.y });
    return true;
  }
  if (wp === o && d < 0.05) {
    // In the tunnel: where the off always went (football/api.ts removePlayer).
    a.fb.lying = undefined; a.x = 0; a.y = -26 - 8; a.vx = a.vy = 0; a.downUntil = tick;
    w.bus.emit({ type: "stretchered_off", t: tick, who: a.id, team: a.fb.team });
    return fin();
  }
  return true;
}

/** The two of them at their ends of it, facing the way it is going (or each other, standing). */
function hold(A: Actor, B: Actor, j: Stretcher, v?: { x: number; y: number }): void {
  [A, B].forEach((b, i) => {
    b.x = j.x + (i ? HALF : -HALF); b.y = j.y; b.moveX = b.moveY = 0;
    b.vx = v?.x ?? 0; b.vy = v?.y ?? 0;
    b.facing = v ? Math.atan2(v.y, v.x) : i ? Math.PI : 0;
  });
}
