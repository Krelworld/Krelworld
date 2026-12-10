// Fighting, made simple and nasty. Blows add up until someone is knocked out (from behind it's one
// blow and nobody hears); the knocked out lie there for a good while and the dead for good. Either
// can be gone through for money, drugs, weapons and the clothes off their back, dragged somewhere
// quiet and stuffed in a bin or a cubicle. Some people hit back.
import { canPocket, defOf, moveItem, shedWig, spawnItem } from "../core/items";
import { chance, pick } from "../core/rng";
import type { Actor, Id, Item } from "../core/types";
import { registerVerb } from "../core/verbs";
import type { World } from "../core/world";
import { areaAt, SOLID } from "./layout";
import { ROLES } from "./roles";
import { say, unsaid } from "./npc";
import { alert, canSee, crime, isSecurity } from "./security";
import { stretcher } from "./routes";

/** How long someone stays knocked out. */
export const KO_SECONDS = 50;
/** How long a blow that doesn't knock you out keeps you staggering. */
const STAGGER_TICKS = 36;

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) >>> 0;

/** A SCRAPPER (owner, 4 Dec: "some NPCs should fight back if you attack them, while keeping combat feel fun and
 *  kinetic and powerful"). Before, nobody ever did: a second punch always landed inside the wind-up of the man's
 *  swing, which is a counter and a knockout, so mashing the button put everyone down untouched. One fan or local in
 *  five is a big lad (drawn as one: view/stadium.ts), and a big lad squares up when he is hit:
 *   - his guard comes up (GUARD ticks): a plain punch is blocked, and Grozz is off balance for a moment after it;
 *   - then he swings (the last SWING ticks, the flashing mark): hit him then and it is a counter, and he is out;
 *   - a haymaker, anything in the hand, a blow from behind or Grozz on the gear goes straight through the guard;
 *   - after his swing he is open, and then he comes again, up to four times, walking Grozz down if he backs off.
 *  So a fight with one is a rhythm (wait, counter; or wind up a big one), and everybody else still goes down in two. */
export const scrapper = (t: Actor): boolean => !!t.npc && !t.female && (t.name === "Bare-Knuckle Brendan" || !!t.npc.hard || ((t.npc.job === "fan" || t.npc.job === "local") && hash(t.id) % 5 === 0));
export const GUARD_TICKS = 26, SWING_TICKS = 18, OFF_BALANCE_TICKS = 24;
const FIGHT_SWINGS = 4, OPEN_TICKS = 50;
/** What he is doing about `on` right now: guard up, or the swing coming (the counter's moment). */
export function stance(w: World, a: Actor, on: Id): "guard" | "swing" | null {
  const n = a.npc, tick = w.state.tick;
  if (!n?.retaliateAt || n.retaliateOn !== on || n.retaliateAt <= tick || a.downUntil > tick) return null;
  const left = n.retaliateAt - tick, sq = !!n.fight && n.fight.on === on;
  if (left <= (sq ? SWING_TICKS : 30)) return "swing";
  return sq && !n.fight!.open && left <= SWING_TICKS + GUARD_TICKS ? "guard" : null;
}
/** He squares up to whoever hit him (or carries on): guard, then the swing. */
function squareUp(w: World, a: Actor, on: Actor, after = 0, open = false): void {
  const n = a.npc!, tick = w.state.tick;
  n.fight = { on: on.id, until: tick + 60 * 14, swings: n.fight?.on === on.id ? n.fight.swings : 0, ...(open || (n.fight?.on === on.id && n.fight.open) ? { open: true } : {}) };
  n.retaliateOn = on.id; n.retaliateAt = tick + after + GUARD_TICKS + SWING_TICKS;
  n.plan = []; n.goal = null; n.path = [];
}
/** He starts it (jobs.ts: the man minding the machine): guard up, then the swing, walking his man down. With `open`
 *  he has no guard: one of a gang, running in swinging, and down in two like anyone. */
export function pickFight(w: World, a: Actor, on: Actor, after = 0, open = false): void { if (a.npc && !incapacitated(w, a)) squareUp(w, a, on, after, open); }
/** A plain punch into a raised guard: nothing, and the puncher is open for it. True if it was blocked. */
export function blocked(w: World, by: Actor, t: Actor, weapon: boolean, heavy: boolean): boolean {
  const tick = w.state.tick;
  if (weapon || heavy || (by.effects.wired ?? 0) > tick || fromBehind(by, t) || stance(w, t, by.id) !== "guard") return false;
  // (Open till the swing has landed: a jab into a raised guard is how you get hit. Any shorter and mashing the button
  // walked into the counter by itself.)
  by.effects.offBalance = Math.max(tick + OFF_BALANCE_TICKS, (t.npc!.retaliateAt ?? 0) + 2);
  t.facing = Math.atan2(by.y - t.y, by.x - t.x);
  w.bus.emit({ type: "blocked", t: tick, by: t.id, who: by.id, x: t.x, y: t.y });
  return true;
}

/** Is the attacker behind the victim (the victim facing away)? */
export function fromBehind(by: Actor, t: Actor): boolean {
  const toBy = Math.atan2(by.y - t.y, by.x - t.x);
  return Math.cos(toBy - t.facing) < -0.35;
}

/** Blows it takes to put someone down. */
export function toughness(t: Actor): number {
  const j = t.npc?.job;
  if (j === "armed") return 5;
  if (isSecurity(t)) return 3;
  if (t.fb || t.off) return 3;
  if (t.npc?.mounted) return 4;
  return scrapper(t) ? 4 : 2; // the odd big lad takes some putting down
}

export const knockedOut = (w: World, a: Actor): boolean => (a.effects.ko ?? 0) > w.state.tick;
export const incapacitated = (w: World, a: Actor): boolean => !!a.dead || knockedOut(w, a);

/** Knock someone out cold. */
export function knockOut(w: World, t: Actor, by: Actor | null, quiet: boolean): void {
  const s = w.state, until = s.tick + KO_SECONDS * 60;
  t.effects.ko = until;
  t.downUntil = Math.max(t.downUntil, until);
  t.heldBy = undefined;
  if (t.npc) { t.npc.plan = []; t.npc.goal = null; t.npc.mode = "routine"; t.npc.target = null; t.npc.gawk = undefined; t.npc.bubble = null; }
  for (const id in s.actors) { const h = s.actors[id]; if (h.heldBy === t.id) h.heldBy = undefined; }
  w.bus.emit({ type: "knockout", t: s.tick, who: t.id, by: by?.id, quiet });
}

/** A blow lands (the strike verb calls this). Returns whether they went down for good. */
export function land(w: World, by: Actor, t: Actor, weapon: boolean, heavy = false, sneak = false): "takedown" | "ko" | "hurt" {
  const s = w.state;
  // From behind, bare-handed: the choke. If you went for one, a target who has half turned still counts.
  const behind = fromBehind(by, t) || (sneak && Math.cos(Math.atan2(by.y - t.y, by.x - t.x) - t.facing) < 0.2);
  if (behind && !weapon && !t.fb) { knockOut(w, t, by, true); return "takedown"; }
  // On the gear, everything lands twice as hard.
  t.hurt = (t.hurt ?? 0) + (weapon || heavy ? 3 : 1) * ((by.effects.wired ?? 0) > s.tick ? 2 : 1);
  if (t.hurt >= toughness(t)) { knockOut(w, t, by, false); return "ko"; }
  // A big lad takes it and squares up (a fist: half the stagger; anything heavier rocks him like anyone else).
  const hard = scrapper(t) && !t.effects.armBroken;
  t.downUntil = Math.max(t.downUntil, s.tick + (hard && !weapon && !heavy ? 14 : STAGGER_TICKS));
  if (hard) { if (stance(w, t, by.id) === null) squareUp(w, t, by, t.downUntil - s.tick); return "hurt"; }
  // (One of a gang, jobs.ts: he comes again when he has his feet.)
  if (t.npc?.fight?.open && t.npc.fight.on === by.id) { t.npc.retaliateOn = by.id; t.npc.retaliateAt = t.downUntil + SWING_TICKS + 14; return "hurt"; }
  // An ordinary fan sometimes swings back, once. Security grab you instead.
  if (t.npc && (t.npc.job === "fan" || t.npc.job === "local") && chance(s.rng.world, 0.35)) {
    t.npc.retaliateAt = s.tick + STAGGER_TICKS + 12;
    t.npc.retaliateOn = by.id;
  }
  return "hurt";
}

/** What someone has on them worth taking, made up once (from their id, so it's the same every time). */
function stock(w: World, t: Actor): void {
  if (t.looted) return;
  t.looted = true;
  if (!t.npc) return;
  const s = w.state, h = hash(t.id), job = t.npc.job;
  const add = (def: string) => spawnItem(s, def, { k: "pocket", a: t.id });
  if (job === "fan" || job === "local") {
    if (h % 4 === 0) add("powder");
    if (h % 11 === 3) add("knife");
    if (h % 5 === 1 && !t.pockets.some((id) => s.items[id].def === "ticket")) add("ticket");
  }
  if (isSecurity(t) && job !== "police" && job !== "armed" && h % 2 === 0) add("staff_pass");
  if (isSecurity(t) && job !== "armed" && job !== "cleanup") add("radio");
}

/** Everything that can be taken off someone, including what they're wearing. */
export function lootable(w: World, t: Actor): Item[] {
  stock(w, t);
  const s = w.state;
  return [t.hand, ...t.pockets, ...Object.values(t.worn)].filter((x): x is string => !!x).map((id) => s.items[id]).filter((it) => it && it.def !== "face");
}

/** How far round a body its pile reaches: what fell out of his hands, and his notes. */
export const PILE = 1.8;
/** What is lying by a man on the floor that one "take" picks up with his pockets: small things within the pile. */
export function dropsBy(w: World, t: Actor): Item[] {
  const out: Item[] = [];
  for (const id in w.state.items) { const it = w.state.items[id], l = it.loc; if (l.k === "ground" && !it.void && !it.leftByPc && defOf(it).size === "small" && Math.hypot(l.x - t.x, l.y - t.y) < PILE) out.push(it); }
  return out;
}
/** The uniform on a man on the floor: what he wears that makes him what he is (a steward's vest, a copper's helmet and
 *  uniform, the lion, the ref's black, a player's kit). Defs not yet made into items are made when he is stripped. */
export function uniformOf(w: World, t: Actor): { have: Item[]; make: string[] } {
  const s = w.state, have: Item[] = [];
  for (const slot of ["outer", "head"] as const) { const id = t.worn[slot], it = id ? s.items[id] : undefined; if (it && uniformRole(defOf(it).role)) have.push(it); }
  const make: string[] = [];
  const want = t.fb ? (t.fb.team === 0 ? "kit_eng" : "kit_opp") : t.npc ? ROLES[t.npc.role]?.wear ?? null : null;
  const ws = want && uniformRole(defOf({ def: want } as Item).role) ? defOf({ def: want } as Item).slot : undefined;
  if (want && ws && !t.effects.stripped && !have.some((it) => it.def === want) && !t.worn[ws]) make.push(want);
  return { have, make };
}
/** A role that comes with a uniform (a shirt makes you a fan, which is no disguise). */
const uniformRole = (r?: string) => !!r && r !== "fan" && r !== "none";
/** What to call it on the button. */
export function uniformName(w: World, t: Actor): string | null {
  const u = uniformOf(w, t), defs = [...u.have.map((it) => it.def), ...u.make];
  if (!defs.length) return null;
  const NAME: Record<string, string> = { hivis: "hi-vis", police_uniform: "uniform", police_hat: "uniform", mascot_suit: "lion suit", ref_kit: "kit", kit_eng: "kit", kit_opp: "kit", chef_whites: "whites", overalls: "overalls" };
  for (const d of defs) if (NAME[d]) return NAME[d];
  return "clothes";
}

/** Is there anything to take off him or from beside him? */
export function hasPile(w: World, t: Actor): boolean {
  return t.money > 0 || lootable(w, t).length > 0 || dropsBy(w, t).length > 0 || !!w.state.stadium?.cash?.some((c) => Math.hypot(c.x - t.x, c.y - t.y) < PILE);
}

/** Places a body can go and not be seen: bins, the cubicles, lockers. */
export function hidingPlaceNear(w: World, a: Actor): string | null {
  const ar = areaAt(a.x, a.y);
  if (ar.private) return ar.id;
  for (const wl of SOLID) {
    if (!wl.prop || wl.w > 1.4 || wl.h > 1.0) continue; // bins and the like
    const cx = wl.x + wl.w / 2, cy = wl.y + wl.h / 2;
    if (Math.hypot(a.x - cx, a.y - cy) < 1.6 && wl.w > 0.6) return `bin@${cx.toFixed(1)},${cy.toFixed(1)}`;
  }
  return null;
}

export function installCombat(): void {
  registerVerb("loot", {
    check: (w, act, actor) => {
      const t = act.target?.k === "actor" ? w.state.actors[act.target.id] : undefined;
      if (!t || !incapacitated(w, t) || t.hiddenIn) return "they'd notice";
      if (Math.hypot(t.x - actor.x, t.y - actor.y) > 2.4) return "too far";
      return null;
    },
    perform: (w, act, actor) => {
      const s = w.state, t = s.actors[(act.target as { id: string }).id];
      // One press takes the lot (owner, 4 Dec: "yes to all"): his money, what is in his pockets, what he is wearing, what
      // fell out of his hands when he went down, and any notes lying by him. What Grozz has no room for stays where it
      // is (it used to be thrown at his own feet) and is named in the event, so the view can offer a swap.
      const left: string[] = [];
      const take = (it: Item) => {
        const worn = it.loc.k === "worn";
        if (!canPocket(actor, it) && actor.hand) { left.push(it.id); return; }
        it.stolenFrom = t.id;
        // (Clothes taken off his back: he is seen without them from now on.)
        if (worn && ((it.loc as { slot: string }).slot === "outer" || (it.loc as { slot: string }).slot === "inner")) t.effects.stripped = Number.MAX_SAFE_INTEGER;
        if (canPocket(actor, it)) moveItem(s, it.id, { k: "pocket", a: actor.id });
        else moveItem(s, it.id, { k: "hand", a: actor.id });
      };
      // One press: his uniform off his back and onto Grozz's (owner, 4 Dec: "search, then take" was two goes and the
      // button sat by the fist). What Grozz had on in that slot goes in the bag, or on the floor.
      if (act.arg === "wear") {
        const u = uniformOf(w, t);
        for (const d of u.make) u.have.push(spawnItem(s, d, { k: "worn", a: t.id, slot: defOf({ def: d } as Item).slot ?? "outer" }));
        const put: string[] = [];
        for (const it of u.have) {
          const slot = defOf(it).slot!, old = actor.worn[slot];
          if (old) moveItem(s, old, { k: "ground", x: actor.x, y: actor.y });
          it.stolenFrom = t.id;
          moveItem(s, it.id, { k: "worn", a: actor.id, slot });
          shedWig(s, actor, it);
          if (old && canPocket(actor, s.items[old])) moveItem(s, old, { k: "pocket", a: actor.id });
          put.push(it.def);
        }
        t.effects.stripped = Number.MAX_SAFE_INTEGER;
        w.bus.emit({ type: "looted", t: s.tick, by: actor.id, who: t.id, money: 0, what: "wear", got: put, left: [] });
        const seen = w.state.stadium && Object.values(s.actors).some((o) => o.npc && o !== t && !incapacitated(w, o) && o.npc.job !== "dog" && canSee(w, o, actor, 10));
        if (seen) crime(w, actor, "stripping someone lying on the floor", 2, t);
        return;
      }
      const items = lootable(w, t), by = dropsBy(w, t);
      let money = 0;
      if (act.arg === "money" || act.arg === "all") {
        money = t.money; actor.money += t.money; t.money = 0;
        const st = s.stadium;
        if (st?.cash) { for (const c of st.cash) if (Math.hypot(c.x - t.x, c.y - t.y) < PILE) { money += c.amount; actor.money += c.amount; c.amount = 0; } st.cash = st.cash.filter((c) => c.amount > 0); }
      }
      if (act.arg === "all") { for (const it of items) if (defOf(it).size === "small" || it.loc.k === "worn") take(it); for (const it of by) take(it); }
      // (The story's third job: their ball is what he came for, big as it is.)
      // (Whatever is in his hand goes in a pocket for it, or on the floor: with a ticket in his hand the press took the
      // man's change and left the bomb, and the job could not be done. Film, 10 Dec.)
      if (act.arg === "all" && s.stadium?.jobs) {
        // (Or on the next man down, a step away: the button is the nearest pile's, and with one of his lads lying on
        // top of the man with the ball the press took the lad's change, at the marker, under "Take the ball". Film 27.)
        const near = (x: number, y: number) => Math.hypot(x - actor.x, y - actor.y) < 3.5;
        const b = items.find((it) => it.def === "ball_exploding") ?? Object.values(s.items).find((it) => {
          if (it.def !== "ball_exploding") return false;
          if (it.loc.k === "ground") return near(it.loc.x, it.loc.y);
          if (it.loc.k !== "hand" && it.loc.k !== "pocket") return false;
          const o = s.actors[it.loc.a];
          return !!o && o.id !== actor.id && near(o.x, o.y) && (o.dead || incapacitated(w, o));
        });
        if (b) {
          const held = actor.hand ? s.items[actor.hand] : undefined;
          if (held && held.id !== b.id) { if (canPocket(actor, held)) moveItem(s, held.id, { k: "pocket", a: actor.id }); else moveItem(s, held.id, { k: "ground", x: actor.x + 0.4, y: actor.y + 0.3 }); actor.hand = actor.hand === held.id ? null : actor.hand; }
          if (!actor.hand) take(b);
        }
      }
      if (act.arg && act.arg !== "money" && act.arg !== "all") { const it = s.items[act.arg]; if (it && (items.includes(it) || by.includes(it))) take(it); }
      t.searched = true;
      w.bus.emit({ type: "looted", t: s.tick, by: actor.id, who: t.id, money, what: act.arg, got: [...items, ...by].filter((it) => it.stolenFrom === t.id && it.loc.k !== "worn" && it.loc.k !== "ground").map((it) => it.def), left });
      const seen = w.state.stadium && Object.values(s.actors).some((o) => o.npc && o !== t && !incapacitated(w, o) && o.npc.job !== "dog" && canSee(w, o, actor, 10));
      if (seen) crime(w, actor, "robbing someone lying on the floor", 2, t);
    },
  });
  registerVerb("drag", {
    check: (w, act, actor) => {
      if (actor.dragging) return null; // letting go
      const t = act.target?.k === "actor" ? w.state.actors[act.target.id] : undefined;
      if (!t || !incapacitated(w, t) || t.hiddenIn) return "nothing to drag";
      return Math.hypot(t.x - actor.x, t.y - actor.y) > 2.4 ? "too far" : null;
    },
    perform: (w, act, actor) => {
      if (actor.dragging) { w.bus.emit({ type: "dropped_body", t: w.state.tick, by: actor.id, who: actor.dragging }); actor.dragging = undefined; return; }
      actor.dragging = (act.target as { id: string }).id;
      w.bus.emit({ type: "dragging", t: w.state.tick, by: actor.id, who: actor.dragging });
    },
  });
  registerVerb("hidebody", {
    check: (w, _act, actor) => (actor.dragging && hidingPlaceNear(w, actor) ? null : "nowhere to put it"),
    perform: (w, _act, actor) => {
      const b = w.state.actors[actor.dragging!];
      b.hiddenIn = hidingPlaceNear(w, actor)!;
      // Out of sight, out of the match: a stashed body stays stashed.
      b.effects.ko = Number.MAX_SAFE_INTEGER; b.downUntil = Number.MAX_SAFE_INTEGER;
      actor.dragging = undefined;
      w.bus.emit({ type: "hid_body", t: w.state.tick, by: actor.id, who: b.id, where: b.hiddenIn });
    },
  });
  registerVerb("finish", {
    // Stamp on his head while he's down: it goes everywhere.
    check: (w, act, actor) => {
      const t = act.target?.k === "actor" ? w.state.actors[act.target.id] : undefined;
      return t && (incapacitated(w, t) || !!t.effects.legBroken) && !t.splat && !t.hiddenIn && Math.hypot(t.x - actor.x, t.y - actor.y) < 1.8 ? null : "not down";
    },
    perform: (w, act, actor) => burstHead(w, actor, w.state.actors[(act.target as { id: string }).id], false),
  });
}

/** How long the rampage can be kept going by killing (coke.ts ULTRA_SECONDS is what a line gives): each head in it
 *  buys him a bit more, up to this many seconds after the line. */
export const RAMPAGE_MAX_SECONDS = 9, RAMPAGE_PER_HEAD = 0.6;
/** A head goes: under the boot (the `finish` verb), or, in the first seconds of a line, off the end of his fist
 *  (rules.ts strike: owner, 4 Dec, the coke rampage "doesn't feel that much more powerful and violent than normal
 *  brawls"). In those seconds each one counts (the view's tally) and keeps the seconds going a little longer. */
export function burstHead(w: World, actor: Actor, t: Actor, punch: boolean): void {
  const s = w.state, st = s.stadium!;
  const wasAlive = !t.dead;
  t.splat = s.tick;
  actor.effects.bloody = Math.max(actor.effects.bloody ?? 0, s.tick + 60 * 240);
  actor.facing = Math.atan2(t.y - actor.y, t.x - actor.x);
  if (wasAlive) {
    t.dead = true; t.downUntil = Number.MAX_SAFE_INTEGER;
    if (punch) { t.effects.ko = Number.MAX_SAFE_INTEGER; if (t.npc) { t.npc.plan = []; t.npc.goal = null; t.npc.fight = undefined; t.npc.retaliateAt = 0; t.npc.bubble = null; } }
    st.flags.killings = (st.flags.killings ?? 0) + 1;
    w.bus.emit({ type: "killed", t: s.tick, who: t.id, by: actor.id, x: t.x, y: t.y, footballer: !!t.fb, referee: t.off?.job === "referee", stamp: true });
  }
  w.bus.emit({ type: "headsplat", t: s.tick, who: t.id, by: actor.id, x: t.x, y: t.y, punch });
  if (actor.id === st.pc && (actor.effects.ultra ?? 0) > s.tick && wasAlive) {
    st.flags.rampage = (st.flags.rampage ?? 0) + 1;
    const cap = (st.flags.rampageFrom ?? s.tick) + RAMPAGE_MAX_SECONDS * 60;
    actor.effects.ultra = Math.max(actor.effects.ultra!, Math.min(cap, actor.effects.ultra! + RAMPAGE_PER_HEAD * 60));
    w.bus.emit({ type: "rampage", t: s.tick, by: actor.id, n: st.flags.rampage, x: t.x, y: t.y });
  }
  crime(w, actor, wasAlive ? (punch ? "punching a man's head clean off" : "stamping on a man's head until it burst") : "stamping on a dead man's head", wasAlive ? 4 : 3, t);
}

/** Each step: bodies follow whoever is dragging them; the knocked out wake; some hit back. */
export function stepCombat(w: World): void {
  const s = w.state, tick = s.tick;
  for (const id in s.actors) {
    const a = s.actors[id];
    // Dragging: the body comes along behind, feet first.
    if (a.dragging) {
      const b = s.actors[a.dragging];
      if (!b || b.hiddenIn || !incapacitated(w, b) || a.downUntil > tick || a.hiddenIn) a.dragging = undefined;
      else {
        const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 1;
        if (d > 0.9) { b.x += (dx / d) * (d - 0.9); b.y += (dy / d) * (d - 0.9); }
        b.facing = Math.atan2(dy, dx);
      }
    }
    // Waking up, groggy and angry: security come for you, fans leg it.
    if (a.effects.ko && tick >= a.effects.ko) {
      delete a.effects.ko; a.hurt = 0;
      w.bus.emit({ type: "woke", t: tick, who: a.id });
      const pc = s.actors[s.stadium!.pc];
      if (a.npc && pc) {
        say(w, a, pick(s.rng.world, ["Ugh... what hit me?", "My head...", "Where am I?", "Who did that? WHO DID THAT?"]), 3);
        if (isSecurity(a) && Math.hypot(pc.x - a.x, pc.y - a.y) < 15) alert(w, a, pc, 2, 1.5);
      }
    }
    // Hitting back.
    const n = a.npc;
    // A scrapper squared up: he faces his man and walks him down if he backs off; it ends when either is out of it,
    // when the other has gone, or when he has had his four swings.
    if (n?.fight) {
      const f = n.fight, t = s.actors[f.on], gap = t ? Math.hypot(t.x - a.x, t.y - a.y) : 99;
      if (!t || t.dead || t.heldBy || tick > f.until || gap > 9 || incapacitated(w, a) || a.heldBy || a.effects.armBroken || (t.id === s.stadium!.pc && !!s.stadium!.custody)) {
        n.fight = undefined; if (!incapacitated(w, a)) { a.moveX = a.moveY = 0; if (n.retaliateOn === f.on) n.retaliateAt = 0; }
      } else if (a.downUntil <= tick) {
        a.facing = Math.atan2(t.y - a.y, t.x - a.x);
        if (gap > 1.25) { a.speed = 3.4; a.moveX = (t.x - a.x) / gap; a.moveY = (t.y - a.y) / gap; } else a.moveX = a.moveY = 0;
        // (Out of reach when the swing is due: he holds it till he is there.)
        if (n.retaliateAt && n.retaliateAt - tick <= SWING_TICKS && gap > 2.2) n.retaliateAt = tick + SWING_TICKS;
      }
    }
    if (n?.retaliateAt && tick >= n.retaliateAt) {
      const t = s.actors[n.retaliateOn ?? ""];
      n.retaliateAt = 0;
      // (Knocked back as it was due: a scrapper's swing waits for him to get his feet. Anyone else's is lost.)
      if (n.fight && t && a.downUntil > tick && !incapacitated(w, a)) n.retaliateAt = a.downUntil + SWING_TICKS;
      // (A man with a broken arm does not hit back.)
      if (t && a.downUntil <= tick && !a.effects.armBroken && !incapacitated(w, a) && Math.hypot(t.x - a.x, t.y - a.y) < 2.2) {
        // (Not over what he is still saying: "It was HIM" was cut off by his own swing. 4 Dec.)
        { const line = unsaid(w, ["Have some of that!", "You what?!", "Come on then!", "Fuckin' 'ave that!", "You cunt!", "Come on then, you fat cunt!", "Is that it?", "My nan hits harder!", "Stand still, you fat bastard!", "That all you got?"]); if ((a.npc?.bubble?.until ?? 0) <= tick) say(w, a, line, 2); }
        a.facing = Math.atan2(t.y - a.y, t.x - a.x);
        hitPlayerBack(w, a, t);
        // And again, after a breath with his guard down (that is when to hit him), till he has had enough.
        if (n.fight) {
          n.fight.swings++;
          if (n.fight.swings >= FIGHT_SWINGS) { n.fight = undefined; a.moveX = a.moveY = 0; say(w, a, pick(s.rng.world, ["Fuck this. You're mental.", "Leave it. LEAVE IT.", "I'm done. I'm done!"]), 2.4); }
          else n.retaliateAt = tick + OPEN_TICKS + GUARD_TICKS + SWING_TICKS;
        }
      }
    }
  }
}

/** An NPC lands one on someone (usually you). */
export function hitPlayerBack(w: World, a: Actor, t: Actor): void {
  const s = w.state;
  const dx = t.x - a.x, dy = t.y - a.y, dl = Math.hypot(dx, dy) || 1;
  t.knock = { vx: (dx / dl) * 11, vy: (dy / dl) * 11, from: s.tick, until: s.tick + 22 };
  w.bus.emit({ type: "struck", t: s.tick, by: a.id, who: t.id, weapon: false, dx: dx / dl, dy: dy / dl });
  // Wired, he barely feels it.
  const numb = (t.effects.wired ?? 0) > s.tick;
  t.hurt = (t.hurt ?? 0) + (numb ? 0.4 : 1);
  // (What it costs Grozz is his health now: vitals.ts hears the blow. Enough of them and he is dead, not asleep.)
  void stretcher;
  t.downUntil = Math.max(t.downUntil, s.tick + (numb ? 8 : 24));
  // (A man who is fair game, the story's men in jobs.ts: the fight is between the two of them. Reported, a steward
  // had him out of the yard after his first swing, and that was the fight.)
  if (t.id === s.stadium!.pc && !s.stadium!.flags[`fair_${a.id}`]) crime(w, a, "brawling", 1, t);
}
