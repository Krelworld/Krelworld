// Refereeing it himself (owner, 4 Dec: "the award penalty, send off and stop play functions are too static and there's
// not enough chaos on pitch or commentary like you might get punched by a player you send off (in which case you can
// beat and kill them without worrying) and the stop play needs to be replaced with half time whistle and full time
// whistle, which you can blow prematurely").
//
// What a ruling sets going, on top of the ruling itself (rules.ts impostorRuling):
//  - A penalty: the other side come for him, the lot of them round him in a ring, shouting, for a few seconds.
//  - A red card: the man sent off, now and then (more often on the gear), goes for him instead of the tunnel. From
//    his first swing he's fair game: nothing Grozz does to him is a crime (security.ts crime()), and the booth says so.
//  - The whistle, for half-time or for full time, whenever he likes. Early is the joke: the booth and the news have it.
import { chance, pick } from "../core/rng";
import type { Actor, Id } from "../core/types";
import type { World } from "../core/world";
import { say } from "./npc";
import { hitPlayerBack } from "./combat";

export interface RefScene {
  /** The other side round him. */
  mob?: { who: Id[]; until: number; why: string };
  /** A man he has sent off, coming for him. */
  rage?: { who: Id; until: number; nextHit: number; hits: number };
}

const PROTEST = [
  "PENALTY?! He never touched him!", "Are you blind, ref?! ARE YOU BLIND?!", "You fat cheating bastard!",
  "How much are they paying you?!", "That's never a pen! That's never a pen!", "He's not even a referee! Look at him!",
  "We know where you live, fatty!", "You're a disgrace! A fat disgrace!",
];
const SENT = ["For WHAT?! For fucking WHAT?!", "Right. You fat cunt. Come here.", "I'll fucking kill you, ref!", "You're dead. You're DEAD!"];
const WHISTLED = ["It's been ten minutes!", "Ref! REF! What time do you call this?!", "You can't do that! Can he do that?!", "Has he got somewhere to be?!"];

const sceneOf = (w: World): RefScene => ((w.state.stadium as unknown as { refScene?: RefScene }).refScene ??= {});
const fair = (w: World, id: Id) => !!w.state.stadium!.flags[`fair_${id}`];
export const isFairGame = fair;

function goMove(a: Actor, tx: number, ty: number, speed: number): number {
  const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy);
  if (d < 0.15) { a.vx = a.vy = 0; return d; }
  const st = Math.min(d, speed / 60);
  a.vx = (dx / d) * speed; a.vy = (dy / d) * speed; a.x += (dx / d) * st; a.y += (dy / d) * st; a.facing = Math.atan2(dy, dx);
  return d;
}

/** The ones on the other side nearest him (or both sides, for a whistle): up to n, within 35 m. */
function nearest(w: World, by: Actor, teams: number[], n: number): Actor[] {
  const s = w.state;
  return Object.values(s.actors).filter((a) => a.fb && teams.includes(a.fb.team) && a.fb.status === "playing" && a.fb.role !== "GK" && !a.dead && Math.hypot(a.x - by.x, a.y - by.y) < 35)
    .sort((p, q) => Math.hypot(p.x - by.x, p.y - by.y) - Math.hypot(q.x - by.x, q.y - by.y)).slice(0, n);
}

/** Round him: a ring, four seconds, one of them shouting (one line on screen, never five). */
export function mobReferee(w: World, by: Actor, why: "penalty" | "sendoff" | "whistle"): void {
  const s = w.state, men = nearest(w, by, why === "whistle" ? [0, 1] : [1], why === "penalty" ? 6 : 4);
  if (!men.length) return;
  sceneOf(w).mob = { who: men.map((a) => a.id), until: s.tick + 60 * 4, why };
  say(w, men[0], pick(s.rng.world, why === "whistle" ? WHISTLED : PROTEST), 2.6);
  w.bus.emit({ type: "ref_mobbed", t: s.tick, by: by.id, n: men.length, why, lead: men[0].id });
}

/** Sent off: does he go, or does he go for the referee? Returns true if he's coming (and is then not sent to the tunnel). */
export function sentOffRage(w: World, by: Actor, man: Actor): boolean {
  const s = w.state, wired = (man.effects.wired ?? 0) > s.tick || (s.match?.mods?.team[man.fb!.team]?.hyper ?? 0) > 0;
  if (!chance(s.rng.world, wired ? 0.85 : 0.55)) return false;
  sceneOf(w).rage = { who: man.id, until: s.tick + 60 * 30, nextHit: s.tick + 50, hits: 0 };
  s.stadium!.flags[`fair_${man.id}`] = 1;
  say(w, man, pick(s.rng.world, SENT), 2.4);
  w.bus.emit({ type: "ref_rage", t: s.tick, by: man.id, on: by.id, stage: "go" });
  return true;
}

/** The written match's (script.ts): one of theirs has had enough of the referee and is coming for him, card or no card.
 *  Fair game from the off, as if sent off. */
export function forceRage(w: World, man: Actor): void {
  const s = w.state;
  sceneOf(w).rage = { who: man.id, until: s.tick + 60 * 30, nextHit: s.tick + 50, hits: 0 };
  s.stadium!.flags[`fair_${man.id}`] = 1;
  say(w, man, pick(s.rng.world, SENT), 2.4);
  w.bus.emit({ type: "ref_rage", t: s.tick, by: man.id, on: s.stadium!.pc, stage: "go" });
}
/** Who is coming for him, if anyone. */
export const ragingAt = (w: World): Id | undefined => (w.state.stadium as unknown as { refScene?: RefScene }).refScene?.rage?.who;

export function stepRefMode(w: World): void {
  const s = w.state, st = s.stadium!, tick = s.tick, sc = (st as unknown as { refScene?: RefScene }).refScene;
  if (!sc) return;
  const pc = s.actors[st.pc];
  if (sc.mob) {
    const mob = sc.mob;
    if (tick > mob.until || !pc || pc.heldBy) sc.mob = undefined;
    else mob.who.forEach((id, i) => {
      const a = s.actors[id];
      if (!a?.fb || a.fb.status !== "playing" || a.dead) return;
      // A ring round him, a stride off, each on his own side of him; jostling in and out.
      const ang = (i / mob.who.length) * Math.PI * 2 + 0.5, r = 1.35 + 0.25 * Math.sin(tick / 9 + i * 1.7);
      goMove(a, pc.x + Math.cos(ang) * r, pc.y + Math.sin(ang) * r * 0.8, 7.5);
      a.facing = Math.atan2(pc.y - a.y, pc.x - a.x);
      a.fb.stunUntil = Math.max(a.fb.stunUntil, tick + 3);
      if (s.match?.restart) s.match.restart.readyAt = Math.max(s.match.restart.readyAt, tick + 60);
    });
  }
  if (sc.rage) {
    const r = sc.rage, a = s.actors[r.who];
    const down = !a || a.dead || a.downUntil > tick || (a.effects.ko ?? 0) > tick;
    if (!a || !pc || a.dead || tick > r.until || pc.heldBy || st.custody) {
      // He's had enough (or he's dead): off he goes, if he can still walk.
      if (a && !a.dead && !down) { a.x = 0; a.y = -34; a.vx = a.vy = 0; w.bus.emit({ type: "ref_rage", t: tick, by: a.id, on: pc?.id, stage: "gone" }); }
      if (a?.dead) w.bus.emit({ type: "ref_rage", t: tick, by: a.id, on: pc?.id, stage: "dead" });
      sc.rage = undefined;
    } else if (!down) {
      // Up to him, a stride off; then he winds up (two thirds of a second, long enough to see and to counter: the
      // fist button says so) and swings. One swing every two seconds and a bit: a fight, not a mugging.
      const gap = Math.hypot(pc.x - a.x, pc.y - a.y);
      if (gap > 1.25) goMove(a, pc.x, pc.y, 6.8); else { a.vx = a.vy = 0; a.facing = Math.atan2(pc.y - a.y, pc.x - a.x); }
      if (gap < 1.6 && tick >= r.nextHit) {
        r.nextHit = tick + 140; r.hits++;
        if (a.npc) { a.npc.retaliateAt = tick + 40; a.npc.retaliateOn = pc.id; } else hitPlayerBack(w, a, pc);
        w.bus.emit({ type: "ref_rage", t: tick, by: a.id, on: pc.id, stage: "hit", n: r.hits });
      }
    }
  }
}

/** Grozz has killed the man who went for him. It was within the laws (he was the laws). */
export function fairKill(w: World, victim: Actor): void {
  const st = w.state.stadium!;
  if (!fair(w, victim.id) || st.flags[`fairdead_${victim.id}`]) return;
  // (The story's men are fair game too, and he is not the referee: the commentators said the referee had beaten a
  // footballer to death when he stamped on one of Portugal's firm. Film, 10 Dec.)
  if (st.jobs) return;
  st.flags[`fairdead_${victim.id}`] = 1;
  st.flags.refKilledPlayer = (st.flags.refKilledPlayer ?? 0) + 1;
  w.bus.emit({ type: "ref_kills_player", t: w.state.tick, on: victim.id, by: st.pc });
}

/** Hear the killings: one of the men who went for him, dead. */
export function installRefModeWatch(w: World): void {
  w.bus.on((e: any) => { if (e.type === "killed" && e.who) { const v = w.state.actors[e.who]; if (v) fairKill(w, v); } });
}
