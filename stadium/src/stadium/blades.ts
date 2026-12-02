// Knife work, and things thrown hard (owner, 2 Dec: "knife play ... stabbing, stabbing in the head, slitting
// throats ... and make throwing bricks and glasses feel very kinetic and violent").
//
//   knife gut      A standing man, from the front: in the belly. He folds, gets up holding it in, and is dead on
//                  his feet: a few seconds later he drops, unless something quicker happens to him first.
//   knife throat   From behind, or a man already gutted: across the throat. He is dead; he just hasn't finished.
//   knife skull    A man on the floor, or a gutted man: down through the top of his head.
//
// A plain strike with a blade (combat.ts, knife.ts `stab`) is unchanged and still kills in one. These are what
// the fist does with a knife out as a fight goes on (view/hands.ts picks which): no menus.
//
// Thrown hard: a throw aimed at somebody (the action's arg "hard") goes flat and fast instead of being lobbed.
// A bottle or a glass goes to pieces on whatever it meets, a face or the floor; a thrown knife goes in and stays.
import { hasProp, moveItem } from "../core/items";
import { pick } from "../core/rng";
import type { Actor } from "../core/types";
import { registerVerb } from "../core/verbs";
import type { World } from "../core/world";
import { incapacitated } from "./combat";
import { callArmed, disarmed, kill, sharpInHand } from "./knife";
import { say } from "./npc";
import { crime } from "./security";

export type KnifePart = "gut" | "throat" | "skull";
/** Seconds a gutted man lasts. */
export const BLEED_OUT = 6;
const GUT = ["Oh God. Oh God, that's mine.", "He's STABBED me!", "It's all coming out!", "Mum. I want me mum."];
const target = (w: World, act: { target?: { k: string; id?: string } }): Actor | undefined => (act.target?.k === "actor" && act.target.id ? w.state.actors[act.target.id] : undefined);
export const gutted = (a: Actor) => !!a.effects.gutted;
const behind = (by: Actor, t: Actor) => Math.cos(Math.atan2(by.y - t.y, by.x - t.x) - t.facing) < -0.2;

/** Which of the three a blade would do to this man now (null: none of them). */
export function knifeMove(w: World, by: Actor, t: Actor, alt = false): KnifePart | null {
  if (t.dead || t.splat || t.hiddenIn || t.npc?.job === "dog") return null;
  if (incapacitated(w, t) || t.effects.legBroken) return "skull";
  if (gutted(t)) return alt ? "skull" : "throat";
  return behind(by, t) ? "throat" : "gut";
}

function mark(w: World, by: Actor, t: Actor, what: string): void {
  const s = w.state, st = s.stadium!;
  by.effects.bloody = Math.max(by.effects.bloody ?? 0, s.tick + 60 * 240);
  st.flags.bloodyOuter = by.worn.outer ? Number(by.worn.outer.slice(1)) : -1;
  if (crime(w, by, what, 4, t)) callArmed(w, by.x, by.y);
}

export function installBlades(): void {
  registerVerb("knife", {
    check: (w, act, actor) => {
      const t = target(w, act);
      if (!sharpInHand(w, actor)) return "you need a blade";
      if (!t || t === actor || t.dead) return "nobody to cut";
      if (Math.hypot(t.x - actor.x, t.y - actor.y) > 1.9) return "too far";
      return act.arg === "gut" || act.arg === "throat" || act.arg === "skull" ? null : "where?";
    },
    perform: (w, act, actor) => {
      const s = w.state, t = target(w, act)!, part = act.arg as KnifePart;
      const dx = t.x - actor.x, dy = t.y - actor.y, l = Math.hypot(dx, dy) || 1;
      actor.facing = Math.atan2(dy, dx);
      // (A steward who saw it coming can still get it off him, as with any stab.)
      if (part === "gut" && disarmed(w, actor, t)) return;
      const who = t.fb ? "a footballer" : t.off ? "the referee" : "a man";
      if (part === "gut") {
        t.effects.gutted = s.tick + BLEED_OUT * 60;
        t.hurt = (t.hurt ?? 0) + 3;
        t.downUntil = Math.max(t.downUntil, s.tick + 55);
        t.effects.bloody = Math.max(t.effects.bloody ?? 0, s.tick + 60 * 240);
        if (t.npc) { t.npc.retaliateAt = 0; t.npc.plan = []; t.npc.goal = null; t.npc.path = []; say(w, t, pick(s.rng.world, GUT), 2.6); }
        if (t.fb) t.fb.stunUntil = s.tick + 600;
        t.knock = { vx: (dx / l) * 9, vy: (dy / l) * 9, from: s.tick, until: s.tick + 16 };
        w.bus.emit({ type: "knifed", t: s.tick, who: t.id, by: actor.id, part, x: t.x, y: t.y, dx: dx / l, dy: dy / l });
        mark(w, actor, t, `stabbing ${who} in the guts`);
        return;
      }
      delete t.effects.gutted;
      w.bus.emit({ type: "knifed", t: s.tick, who: t.id, by: actor.id, part, x: t.x, y: t.y, dx: dx / l, dy: dy / l });
      kill(w, t, actor);
      t.effects.bloody = Math.max(t.effects.bloody ?? 0, s.tick + 60 * 600);
      mark(w, actor, t, part === "throat" ? `cutting ${who === "a man" ? "a man's" : who === "a footballer" ? "a footballer's" : "the referee's"} throat` : `stabbing ${who} in the head`);
    },
  });
}

/** The gutted run out of time. */
export function stepBlades(w: World): void {
  const s = w.state;
  if (s.tick % 20) return;
  for (const id in s.actors) {
    const a = s.actors[id];
    if (!a.effects.gutted || a.effects.gutted > s.tick) continue;
    delete a.effects.gutted;
    if (a.dead) continue;
    kill(w, a);
    w.bus.emit({ type: "bled_out", t: s.tick, who: a.id, x: a.x, y: a.y });
  }
}

/** What a thing thrown hard does when it arrives. */
export function watchBlades(w: World): void {
  w.bus.on((e) => {
    if (e.type !== "item_hit" && e.type !== "item_landed") return;
    const s = w.state, it = s.items[e.item];
    if (!it) return;
    const t = e.type === "item_hit" ? s.actors[e.target] : undefined, by = s.actors[e.by];
    // Anything with weight that arrives fast takes him off his feet the way it was going.
    const sp = Math.hypot(e.vx ?? 0, e.vy ?? 0);
    if (t && !t.fb && !t.off && hasProp(it, "weapon") && sp > 12) t.knock = { vx: ((e.vx ?? 0) / sp) * 13, vy: ((e.vy ?? 0) / sp) * 13, from: s.tick, until: s.tick + 22 };
    if (it.def === "bottle" || it.def === "pint_glass") {
      // In pieces, whatever it met. A face it met is cut to ribbons, and the men beside him get the bits.
      moveItem(s, it.id, { k: "gone" });
      let n = 0;
      if (t && !t.dead) {
        t.effects.bloody = Math.max(t.effects.bloody ?? 0, s.tick + 60 * 180);
        t.hurt = (t.hurt ?? 0) + 2;
        for (const id in s.actors) {
          const a = s.actors[id];
          if (a === t || a === by || !a.npc || a.dead || a.npc.job === "dog" || a.downUntil > s.tick || Math.hypot(a.x - t.x, a.y - t.y) > 2.2) continue;
          a.downUntil = Math.max(a.downUntil, s.tick + 35); n++;
        }
      }
      w.bus.emit({ type: "glass_burst", t: s.tick, who: t?.id, by: e.by, what: it.def, x: e.x, y: e.y, vx: e.vx ?? 0, vy: e.vy ?? 0, flinched: n });
      return;
    }
    if (hasProp(it, "sharp") && t && by && !t.dead && t.npc && t.npc.job !== "dog") {
      // A thrown knife that finds a man goes in to the handle.
      w.bus.emit({ type: "knifed", t: s.tick, who: t.id, by: by.id, part: "thrown", x: t.x, y: t.y, dx: Math.sign(e.vx ?? 0), dy: Math.sign(e.vy ?? 0) });
      kill(w, t, by);
      mark(w, by, t, "throwing a knife into a man");
    }
  });
}
