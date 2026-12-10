// Worse things to do to a man in a fight (owner, 2 Dec: "breaking people's arms/legs, ripping their heads off and
// then chucking the disembodied heads at others in mass brawls, all keeping the fluid kinetic feel").
//
//   snap (arm | leg)  A limb, broken. An arm: he cannot hit back or grab. A leg: he is on the floor and stays there,
//                     awake and saying so. On a standing man or a man already down.
//
// (Pulling heads off and throwing them was here until 3 Dec. The owner: it "didn't feel good, and it spawned a load
// of silly looking heads"; some version of it comes back with swordplay at the next stadium.)
//
// No menus: the fist does these by itself as a fight goes on (view/hands.ts decides which comes next).
import { hasProp, canPocket, moveItem, spawnItem } from "../core/items";
import { pick } from "../core/rng";
import type { Actor } from "../core/types";
import { registerVerb } from "../core/verbs";
import type { World } from "../core/world";
import { incapacitated, knockOut } from "./combat";
import { kill } from "./knife";
import { say, unsaid } from "./npc";
import { crime } from "./security";
import { removePlayer } from "../football/api";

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
      // A footballer with a broken leg is out of the match (the game, 4 Dec: the leg had no job the boot had not).
      if (!arm && t.fb && t.fb.status === "playing") removePlayer(w, t.id, "injured");
      if (!t.dead && !incapacitated(w, t)) say(w, t, unsaid(w, arm ? ARM : LEG), 2.6);
      w.bus.emit({ type: "snapped", t: s.tick, who: t.id, by: actor.id, part: arm ? "arm" : "leg", x: t.x, y: t.y });
      crime(w, actor, arm ? "breaking a man's arm" : "breaking a man's leg", 3, t);
    },
  });
}
