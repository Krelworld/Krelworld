// Grozz's health, and what the dead leave behind (owner, 2 Dec, after a stamping rampage: "a health meter, like
// GTA, so you can either be killed or arrested", and "if you kill someone then all their stuff/money falls out
// their pockets and you can just easily collect it").
//
//  - He has 100 health. Blows, bites and bullets take it away; at nothing he is dead, and the day ends there.
//    A pie or a pint puts some back, and it comes back slowly by itself once he has been left alone a while.
//  - Anybody who is killed spills what was in his hands and pockets onto the ground round him, and his money
//    beside it. Walking over the money takes it; walking over the things pockets them while there is room.
import { canPocket, defOf, hasProp, moveItem } from "../core/items";
import type { Actor, Id } from "../core/types";
import type { World } from "../core/world";
import { lootable } from "./combat";

export const HEALTH_MAX = 100;
export type Harm = "blow" | "shot" | "bite";
const COST: Record<Harm, number> = { blow: 12, shot: 22, bite: 15 };
/** Left alone this long, it starts to come back (a point every two seconds). */
const REST_TICKS = 60 * 15;

export const health = (w: World): number => w.state.stadium!.health ?? HEALTH_MAX;

/** Hurt him. Returns true if that was the end of him. */
export function damage(w: World, cause: Harm, by?: Actor, amount = COST[cause]): boolean {
  const s = w.state, st = s.stadium!, pc = s.actors[st.pc];
  if (!pc || st.ending) return false;
  // (On the gear he barely feels a fist.)
  if (cause === "blow" && (pc.effects.wired ?? 0) > s.tick) amount = Math.ceil(amount * 0.4);
  const left = Math.max(0, health(w) - amount);
  st.health = left; st.hurtAt = s.tick;
  w.bus.emit({ type: "hurt", t: s.tick, amount, left, cause, by: by?.id });
  if (left > 0) return false;
  const held = pc.hand ? s.items[pc.hand] : null, thing = held && hasProp(held, "weapon") ? defOf(held).name.toLowerCase() : "";
  st.ending = cause === "shot"
    ? { kind: "shot", title: "Shot dead", text: thing
      ? `Armed police. You were holding a ${thing} and not standing still, which in the training video is the bit where they shoot.`
      : `Armed police. The inquest heard that you had been asked to stand still "several times", and that you had replied "several things".` }
    : cause === "bite"
      ? { kind: "beaten", title: "Eaten by a dog", text: "The dog was yours. He has been described as \"a registered therapy animal\" and \"full\"." }
      : { kind: "beaten", title: "Beaten to death", text: `${by?.name ?? "Somebody"} hit you until you stopped. Witnesses have described it as "about time".` };
  w.bus.emit({ type: "ending", t: s.tick, kind: st.ending.kind });
  return true;
}

/** Everything in a dead man's hands and pockets goes on the ground round him, and his money beside it. */
export function spill(w: World, t: Actor): void {
  const s = w.state, st = s.stadium!;
  if (t.id === st.pc || t.spilt) return;
  t.spilt = true;
  let n = 0;
  for (const it of lootable(w, t)) {
    if (it.loc.k !== "hand" && it.loc.k !== "pocket") continue;
    const an = (n * 2.4 + (t.x * 7 + t.y * 3)) % 6.28, r = 0.55 + (n % 3) * 0.28;
    it.stolenFrom = t.id;
    moveItem(s, it.id, { k: "ground", x: t.x + Math.cos(an) * r, y: t.y + Math.sin(an) * r });
    (st.spilt ??= []).push(it.id); n++;
  }
  const money = t.money;
  if (money > 0) { t.money = 0; (st.cash ??= []).push({ id: s.nextId++, x: t.x - 0.75, y: t.y + 0.6, amount: money }); }
  if (n || money) w.bus.emit({ type: "spilled", t: s.tick, who: t.id, n, money, x: t.x, y: t.y });
}

/** Wire the day's listeners: what hurts him, what heals him, and the dead spilling their pockets. */
export function watchVitals(w: World): void {
  w.bus.on((e) => {
    const s = w.state, st = s.stadium;
    if (!st) return;
    const pcId = st.pc;
    if (e.type === "struck" && e.who === pcId && e.by !== pcId) damage(w, "blow", s.actors[e.by], e.weapon || e.horse ? 20 : COST.blow);
    else if ((e.type === "dog_bite" || e.type === "mauled") && e.who === pcId) damage(w, "bite", undefined, e.type === "mauled" ? 30 : COST.bite);
    else if (e.type === "killed" && e.who !== pcId) { const t = s.actors[e.who]; if (t) spill(w, t); }
    else if (e.type === "action" && e.action?.actor === pcId && e.action.verb === "consume" && e.action.item) {
      const it = s.items[e.action.item];
      if (it && health(w) < HEALTH_MAX) {
        const back = hasProp(it, "food") ? 25 : hasProp(it, "liquid") ? 10 : 0;
        if (back) { st.health = Math.min(HEALTH_MAX, health(w) + back); w.bus.emit({ type: "healed", t: s.tick, amount: back, left: st.health }); }
      }
    }
  });
}

/** Each step: health coming back, and whatever he walks over coming with him. */
export function stepVitals(w: World): void {
  const s = w.state, st = s.stadium!, tick = s.tick, pc = s.actors[st.pc];
  if (!pc || st.ending) return;
  if (health(w) < HEALTH_MAX && tick - (st.hurtAt ?? 0) > REST_TICKS && tick % 120 === 0) st.health = health(w) + 1;
  if (pc.hiddenIn || pc.heldBy || pc.downUntil > tick || pc.dead) return;
  if (st.cash?.length) {
    for (const c of st.cash) if (Math.hypot(c.x - pc.x, c.y - pc.y) < 1.15) { pc.money += c.amount; w.bus.emit({ type: "cash", t: tick, amount: c.amount, x: c.x, y: c.y }); c.amount = 0; }
    st.cash = st.cash.filter((c) => c.amount > 0);
  }
  if (st.spilt?.length) {
    const keep: Id[] = [];
    for (const id of st.spilt) {
      const it = s.items[id];
      if (!it || it.loc.k !== "ground") continue;
      // (Not a weapon in the story: a knife he never chose to pick up put a face-cutting button on the screen and had him
      // detained for carrying it. He can still pick one up on purpose. Film, 10 Dec.)
      if (st.jobs && hasProp(it, "weapon")) { keep.push(id); continue; }
      if (Math.hypot(it.loc.x - pc.x, it.loc.y - pc.y) < 1.0 && canPocket(pc, it)) { moveItem(s, id, { k: "pocket", a: pc.id }); w.bus.emit({ type: "scooped", t: tick, item: id }); continue; }
      keep.push(id);
    }
    st.spilt = keep;
  }
  // Anything small lying about that he walks over comes with him (owner, 3 Dec: "walk over and pick up common items
  // intuitively"; the knife was hard to see and to get), one of a kind at a time: a man with a brick in his pocket
  // walks past the next brick. Not what he has just put down or thrown, till he has been a few strides off it; not
  // in the cabin, where the steward puts things back where they were.
  if (tick % 6 === 0 && !st.custody) {
    const has = new Set([pc.hand, ...pc.pockets].filter((id): id is Id => !!id).map((id) => s.items[id]?.def));
    for (const id in s.items) {
      const it = s.items[id], l = it.loc;
      if (l.k !== "ground") continue;
      const d = Math.hypot(l.x - pc.x, l.y - pc.y);
      if (it.leftByPc) { if (d > 2.5) it.leftByPc = undefined; continue; }
      if (d > 0.9 || has.has(it.def) || !canPocket(pc, it) || it.void) continue;
      if (st.jobs && hasProp(it, "weapon")) continue; // (as above: not a weapon, in the story)
      moveItem(s, id, { k: "pocket", a: pc.id }); has.add(it.def);
      w.bus.emit({ type: "scooped", t: tick, item: id });
    }
  }
}

/** What he lets go of himself is not scooped straight back up (see stepVitals). */
export function watchLetGo(w: World): void {
  w.bus.on((e) => {
    const s = w.state, pc = s.stadium?.pc;
    if (!pc) return;
    if (e.type === "action" && e.action.actor === pc && e.action.item && ["drop", "throw", "place", "plant", "give", "show"].includes(e.action.verb)) { const it = s.items[e.action.item]; if (it) it.leftByPc = true; }
    if ((e.type === "item_landed" || e.type === "item_hit") && e.by === pc) { const it = s.items[e.item]; if (it) it.leftByPc = true; }
  });
}
