// Worse things to do to a man in a fight (owner, 2 Dec: "breaking people's arms/legs, ripping their heads off and
// then chucking the disembodied heads at others in mass brawls, all keeping the fluid kinetic feel").
//
//   snap (arm | leg)  A limb, broken. An arm: he cannot hit back or grab. A leg: he is on the floor and stays there,
//                     awake and saying so. On a standing man or a man already down.
//   rip               A man who is down has his head pulled off. It is in Grozz's hand afterwards: a thing to hit
//                     people with, and to throw. Whoever it hits goes down, and the men round him flinch.
//
// No menus: the fist does these by itself as a fight goes on (view/hands.ts decides which comes next).
import { hasProp, canPocket, moveItem, spawnItem } from "../core/items";
import { pick } from "../core/rng";
import type { Actor } from "../core/types";
import { registerVerb } from "../core/verbs";
import type { World } from "../core/world";
import { incapacitated, knockOut } from "./combat";
import { kill } from "./knife";
import { say } from "./npc";
import { crime } from "./security";

const FOREVER = Number.MAX_SAFE_INTEGER;
const target = (w: World, act: { target?: { k: string; id?: string } }): Actor | undefined => (act.target?.k === "actor" && act.target.id ? w.state.actors[act.target.id] : undefined);
export const armBroken = (a: Actor) => !!a.effects.armBroken;
export const legBroken = (a: Actor) => !!a.effects.legBroken;
const ARM = ["MY ARM! MY FUCKING ARM!", "It's not meant to bend that way!", "AAAARGH! You've snapped it!", "That's my wanking arm!"];
const LEG = ["MY LEG!", "I can see the bone! I can see the BONE!", "AAAARGH! I can't get up!", "Me knee's on backwards!"];

export function installMaim(): void {
  registerVerb("snap", {
    check: (w, act, actor) => {
      const t = target(w, act);
      if (!t || !t.npc || t.hiddenIn || t.npc.job === "dog" || t.fb) return "nobody to break";
      if (Math.hypot(t.x - actor.x, t.y - actor.y) > 1.9) return "too far";
      if (act.arg !== "arm" && act.arg !== "leg") return "which?";
      return t.effects[act.arg === "arm" ? "armBroken" : "legBroken"] ? "it's already broken" : null;
    },
    perform: (w, act, actor) => {
      const s = w.state, t = target(w, act)!, arm = act.arg === "arm";
      actor.facing = Math.atan2(t.y - actor.y, t.x - actor.x);
      t.effects[arm ? "armBroken" : "legBroken"] = FOREVER;
      t.hurt = (t.hurt ?? 0) + 1;
      if (t.npc) { t.npc.retaliateAt = 0; t.npc.plan = []; t.npc.goal = null; t.npc.path = []; }
      // Anybody he had hold of is let go; a man with a broken leg is on the floor for the rest of the day.
      if (arm) { for (const id in s.actors) if (s.actors[id].heldBy === t.id) s.actors[id].heldBy = undefined; }
      else { t.downUntil = FOREVER; t.seated = false; t.moveX = t.moveY = 0; if (t.npc) { t.npc.mode = "routine"; t.npc.target = null; } }
      if (!t.dead && !incapacitated(w, t)) say(w, t, pick(s.rng.world, arm ? ARM : LEG), 2.6);
      w.bus.emit({ type: "snapped", t: s.tick, who: t.id, by: actor.id, part: arm ? "arm" : "leg", x: t.x, y: t.y });
      crime(w, actor, arm ? "breaking a man's arm" : "breaking a man's leg", 3, t);
    },
  });
  registerVerb("rip", {
    check: (w, act, actor) => {
      const t = target(w, act);
      if (!t || !t.npc || t.hiddenIn || t.npc.job === "dog" || t.fb || t.splat || t.headless) return "nothing to pull off";
      if (!incapacitated(w, t) && !legBroken(t)) return "he's still standing";
      return Math.hypot(t.x - actor.x, t.y - actor.y) > 1.9 ? "too far" : null;
    },
    perform: (w, act, actor) => {
      const s = w.state, t = target(w, act)!;
      actor.facing = Math.atan2(t.y - actor.y, t.x - actor.x);
      if (!t.dead) kill(w, t, actor);
      // (Drawn as the stamped are: his own body with the head gone. There is nothing left to stamp on.)
      t.headless = true; t.splat = s.tick || 1;
      actor.effects.bloody = Math.max(actor.effects.bloody ?? 0, s.tick + 60 * 240);
      // It is in his hand: whatever was there goes in a pocket, or on the floor.
      if (actor.hand) { const old = s.items[actor.hand]; moveItem(s, old.id, canPocket(actor, old) ? { k: "pocket", a: actor.id } : { k: "ground", x: actor.x, y: actor.y }); }
      const head = spawnItem(s, "head", { k: "hand", a: actor.id });
      head.stolenFrom = t.id; head.label = `${t.name}'s head`;
      delete s.stadium!.flags.fists;
      w.bus.emit({ type: "beheaded", t: s.tick, who: t.id, by: actor.id, item: head.id, x: t.x, y: t.y });
      crime(w, actor, "pulling a man's head off", 4, t);
    },
  });
}

/** A thrown head: whoever it hits goes down, the men round him flinch, and it is on the floor to be thrown again. */
export function watchMaim(w: World): void {
  w.bus.on((e) => {
    if (e.type !== "item_hit" || e.itemDef !== "head") return;
    const s = w.state, t = s.actors[e.target], by = s.actors[e.by];
    if (!t?.npc || t.dead || t.npc.job === "dog") return;
    knockOut(w, t, by ?? null, false);
    t.effects.bloody = Math.max(t.effects.bloody ?? 0, s.tick + 60 * 120);
    let n = 0;
    for (const id in s.actors) {
      const a = s.actors[id];
      if (a === t || a === by || !a.npc || a.dead || a.npc.job === "dog" || a.downUntil > s.tick || Math.hypot(a.x - t.x, a.y - t.y) > 2.6) continue;
      a.downUntil = Math.max(a.downUntil, s.tick + 40); n++;
    }
    w.bus.emit({ type: "head_hit", t: s.tick, who: t.id, by: e.by, x: e.x, y: e.y, flinched: n });
    if (by) crime(w, by, "throwing a man's head at people", 3, t);
  });
}
void hasProp;
