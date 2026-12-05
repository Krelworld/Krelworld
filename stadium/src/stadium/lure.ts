// The referee likes a big girl. Owner, 5 Dec: Grozz in the frock chats the referee up, gets him somewhere
// private, and kills him there with nobody to see it.
//
// One press at the tunnel mouth before kick-off (or in the break): he takes the lady back to his room, the
// officials' room, with Grozz on his arm past the man on the door (his guest: nobody asks). In there he turns
// to the wall and counts to ten. That is the window. Do nothing and he turns round, sees what he's brought
// back, and the lady is a trespasser in a restricted room again. Nothing sexual is shown: a line and a wall.
// While he's off with her the kick-off waits (the clock holds above the line-up), for two minutes at most.
import type { World } from "../core/world";
import type { Actor } from "../core/types";
import { registerVerb } from "../core/verbs";
import { areaAt, SPOTS } from "./layout";
import { say as say0 } from "./npc";
import { inDrag } from "./roles";

/** Said to her: it's the scene, so it gets the bubble (the view's text budget counts a line said to Grozz). */
const say = (w: World, a: Actor, text: string, secs = 3.5): void => { say0(w, a, text, secs); if (a.npc) a.npc.told = w.state.tick + Math.round(secs * 60); };

export interface Lure { ref: string; until: number; phase: "walk" | "count" | "done"; countAt?: number; farAt?: number }

const LURE_SECS = 120, COUNT_SECS = 20, LOSE_AT = 12;
/** Where he stands in his room to count: facing the far wall, his back to the door. */
const WALL = () => ({ x: SPOTS.refRoom.x + 2.4, y: SPOTS.refRoom.y - 2.6 });

const refOf = (w: World): Actor | undefined => { const m = w.state.match; return m ? w.state.actors[m.officials.referee] : undefined; };
const up = (w: World, a: Actor | undefined): a is Actor => !!a && !a.dead && a.downUntil <= w.state.tick && !a.hiddenIn && !a.heldBy && !a.off?.incapacitated;
const open = (w: World) => { const m = w.state.match; return !!m && (m.phase === "pre" || m.phase === "break"); };

/** Is the referee off with the lady just now? */
export function lured(w: World, a?: Actor): boolean {
  const l = w.state.stadium?.lure;
  return !!l && l.phase !== "done" && l.until > w.state.tick && (!a || a.id === l.ref);
}

/** Can Grozz chat this man up, here and now? (context.ts offers it; the verb checks it again.) */
export function canLure(w: World, pc: Actor, a: Actor): boolean {
  const ref = refOf(w);
  return !!ref && a.id === ref.id && up(w, ref) && inDrag(w, pc) && open(w) && !w.state.stadium!.lure && !pc.seated && !pc.heldBy
    && Math.hypot(a.x - pc.x, a.y - pc.y) < 3.4;
}

/** Counting at the wall, his back to her: the moment. */
export function counting(w: World, a: Actor): boolean {
  const l = w.state.stadium?.lure;
  return !!l && l.phase === "count" && l.ref === a.id && lured(w, a);
}

/** Where the lured referee walks (npc.ts teamWalk), or null when he isn't. */
export function lureGoal(w: World, a: Actor): { x: number; y: number } | null {
  // (The other officials give them the room: they wait in the tunnel till he's done.)
  if (a.off && lured(w) && !lured(w, a)) return { x: SPOTS.tunnelTop.x - 1 + (a.off.line > 0 ? 0 : 1.6), y: SPOTS.tunnelTop.y - 5 };
  if (!lured(w, a)) return null;
  const l = w.state.stadium!.lure!;
  if (l.phase === "count") return WALL();
  // (A gentleman: he waits for her when she's dropped behind, and looks round.)
  const pc = w.state.actors[w.state.stadium!.pc];
  const toRoom = (p: { x: number; y: number }) => Math.hypot(p.x - SPOTS.refRoom.x, p.y - SPOTS.refRoom.y);
  if (pc && Math.hypot(pc.x - a.x, pc.y - a.y) > 2.6 && toRoom(pc) > toRoom(a) && toRoom(a) > 1) { a.facing = Math.atan2(pc.y - a.y, pc.x - a.x); return { x: a.x, y: a.y }; }
  return SPOTS.refRoom;
}

export function installLure(): void {
  registerVerb("lure", {
    check: (w, act, actor) => {
      const t = act.target?.k === "actor" ? w.state.actors[act.target.id] : undefined;
      return t && canLure(w, actor, t) ? null : "he's not interested";
    },
    perform: (w, act, actor) => {
      const s = w.state, st = s.stadium!, t = s.actors[(act.target as { id: string }).id];
      st.lure = { ref: t.id, until: s.tick + 60 * LURE_SECS, phase: "walk" };
      t.facing = Math.atan2(actor.y - t.y, actor.x - t.x);
      if (t.npc) { t.npc.staged = 0; t.npc.goal = null; t.npc.path = []; }
      w.bus.emit({ type: "pc_say", t: s.tick, by: actor.id, text: "Ooh, referee. I've been ever so naughty." });
      say(w, t, "Have you now, darling. Come back to my room. Nobody'll bother us.", 4);
      w.bus.emit({ type: "lured", t: s.tick, by: actor.id, who: t.id });
      const mate = s.match!.officials.assistants.map((id) => s.actors[id]).find((a) => a && !a.dead && areaAt(a.x, a.y).id === "ref_room");
      if (mate) say(w, mate, "We'll wait in the tunnel, shall we, ref.", 3);
    },
  });
}

/** Every tick: the walk to his room, the count, and how it ends. */
export function stepLure(w: World): void {
  const s = w.state, st = s.stadium!, l = st.lure, tick = s.tick;
  if (!l || l.phase === "done") return;
  const ref = s.actors[l.ref], pc = s.actors[st.pc];
  const end = (line?: string) => {
    l.phase = "done";
    if (ref?.npc) { ref.npc.staged = 0; ref.npc.goal = null; ref.npc.path = []; }
    if (line && up(w, ref)) say(w, ref, line, 3.5);
    w.bus.emit({ type: "lure_over", t: tick, who: l.ref });
  };
  if (!up(w, ref) || !pc || pc.dead) return void end();
  if (pc.heldBy || !inDrag(w, pc)) return void end("You're a bloke. You're a fat bald bloke.");
  if (tick > l.until || !open(w)) return void end("Sod this. I've a match to run.");
  // (The match clock waits for him: kickoff.ts holds it while he's off with her.)
  const d = Math.hypot(ref.x - pc.x, ref.y - pc.y);
  if (d > LOSE_AT) { l.farAt ??= tick; if (tick - l.farAt > 60 * 4) return void end("Suit yourself, love."); } else l.farAt = undefined;
  const inRoom = (a: Actor) => areaAt(a.x, a.y).id === "ref_room";
  if (l.phase === "walk") {
    if (tick % 60 === 0 && d > 3.5 && d <= LOSE_AT && ref.npc && !ref.npc.bubble) say(w, ref, "Keep up, darling. This way.", 2.2);
    if (inRoom(ref) && inRoom(pc) && Math.hypot(ref.x - SPOTS.refRoom.x, ref.y - SPOTS.refRoom.y) < 1.2) {
      l.phase = "count"; l.countAt = tick;
      say(w, ref, "Right. I'll face the wall and count to ten. No peeking.", 4);
      w.bus.emit({ type: "lure_count", t: tick, who: ref.id });
    }
    return;
  }
  // Counting, his back to her. Long enough to walk up behind him; then he turns round.
  const w0 = WALL();
  if (Math.hypot(ref.x - w0.x, ref.y - w0.y) < 0.4) ref.facing = Math.atan2(-1, 0.4);
  const n = Math.floor((tick - l.countAt!) / (60 * COUNT_SECS / 10)) + 1;
  if (ref.npc && (tick - l.countAt!) % Math.round(60 * COUNT_SECS / 10) === 0 && n >= 2 && n <= 9) { ref.npc.bubble = { text: ["", "", "Two...", "Three...", "Four...", "Five...", "Six...", "Seven...", "Eight...", "Nine..."][n], until: tick + 70 }; ref.npc.told = tick + 70; }
  if (tick - l.countAt! >= 60 * COUNT_SECS) {
    ref.facing = Math.atan2(pc.y - ref.y, pc.x - ref.x);
    end(inRoom(pc) ? "Ten. Ready or n... You're a bloke. Out. OUT!" : "Ten. Darling? Oh, for God's sake.");
  }
}
