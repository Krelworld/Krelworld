// Knives. A sharp weapon kills; the dead can be relieved of their face and hands;
// a killing that is seen, or a body that is found, brings armed police, who shoot.
import { damage } from "./vitals";
import { appearance } from "../core/identity";
import { defOf, hasProp, moveItem, pocketSlots, shedWig, spawnItem } from "../core/items";
import { chance, pick, rndRange } from "../core/rng";
import type { Action, Actor, Item } from "../core/types";
import { registerVerb } from "../core/verbs";
import type { World } from "../core/world";
import { removePlayer } from "../football/api";
import { raiseSecurity } from "./kickoff";
import { PACE, SPOTS, VENUE } from "./layout";
import { follow, goTo, say, spawnStaff } from "./npc";
import { alert, canSee, crime, finishArrest, isSecurity } from "./security";
import { hasKey } from "./roles";
import { uniformOf } from "./combat";
import { hearLead } from "./entries";

/** Seconds from the call to armed officers arriving. */
const ARMED_DELAY = 40;
/** Seconds they give you to drop it and get down. */
const COMPLY_SECONDS = 2.2;

export const sharpInHand = (w: World, a: Actor): Item | undefined => {
  const it = a.hand ? w.state.items[a.hand] : undefined;
  return it && hasProp(it, "sharp") && hasProp(it, "weapon") ? it : undefined;
};
const sharp = (it: Item | undefined) => !!it && hasProp(it, "sharp") && hasProp(it, "weapon");
/** A blade on him anywhere: in his hand, or in a pocket (out it comes when it's wanted). */
export const bladeOn = (w: World, a: Actor): Item | undefined =>
  sharpInHand(w, a) ?? a.pockets.map((id) => w.state.items[id]).find(sharp);
/** The blade out, whatever was in his hand going in the pocket it came from. */
function drawBlade(w: World, a: Actor): void {
  if (sharpInHand(w, a)) return;
  const b = bladeOn(w, a); if (!b) return;
  const old = a.hand;
  moveItem(w.state, b.id, { k: "hand", a: a.id });
  if (old) moveItem(w.state, old, a.pockets.length < pocketSlots(a) ? { k: "pocket", a: a.id } : { k: "ground", x: a.x, y: a.y });
}

/** Security may get the knife off him first if they saw it coming. True if they did. */
export function disarmed(w: World, by: Actor, t: Actor): boolean {
  const s = w.state, tick = s.tick, r = s.rng.world;
  const facing = Math.cos(Math.atan2(by.y - t.y, by.x - t.x) - t.facing) > 0.3;
  if (!(isSecurity(t) && t.downUntil <= tick && facing && t.npc!.target === by.id && chance(r, 0.4))) return false;
  const knife = by.hand!;
  moveItem(s, knife, { k: "ground", x: t.x + 1.5, y: t.y + 0.8 });
  by.downUntil = tick + 90;
  say(w, t, "KNIFE! He's got a KNIFE!", 2.5);
  crime(w, by, "attacking a steward with a knife", 3, t);
  w.bus.emit({ type: "disarmed", t: tick, who: by.id, by: t.id });
  return true;
}

/** Stabbed. */
export function stab(w: World, by: Actor, t: Actor): void {
  const s = w.state, st = s.stadium!, tick = s.tick;
  if (disarmed(w, by, t)) return;
  kill(w, t, by);
  by.effects.bloody = tick + 60 * 240;
  st.flags.bloodyOuter = by.worn.outer ? Number(by.worn.outer.slice(1)) : -1;
  const seen = crime(w, by, t.fb ? "stabbing a footballer" : t.off ? "stabbing the referee" : "murder", 4, t);
  if (seen) callArmed(w, by.x, by.y);
}

export function kill(w: World, t: Actor, by?: Actor): void {
  const s = w.state, st = s.stadium!, tick = s.tick;
  t.dead = true;
  t.downUntil = Number.MAX_SAFE_INTEGER;
  t.heldBy = undefined; t.seated = false; t.moveX = t.moveY = 0; t.vx = t.vy = 0;
  if (t.npc) { t.npc.plan = []; t.npc.goal = null; t.npc.path = []; t.npc.mode = "routine"; t.npc.bubble = null; }
  // Taken off the team sheet, but the body stays where it fell.
  if (t.fb && t.fb.status === "playing") { const x = t.x, y = t.y; removePlayer(w, t.id, "killed"); t.x = x; t.y = y; }
  // A substitute killed on the bench is off it for good (he used to be brought on, dead: audit, 3 Dec).
  else if (t.fb && t.fb.status === "bench") {
    t.fb.status = "gone"; t.fb.goneReason = "killed";
    const m = s.match; if (m) m.teams[t.fb.team].pendingSubs = m.teams[t.fb.team].pendingSubs.filter((p) => p.on !== t.id);
  }
  if (t.off) t.off.incapacitated = true;
  // Anyone he was holding is free.
  for (const id in s.actors) if (s.actors[id].heldBy === t.id) s.actors[id].heldBy = undefined;
  st.flags.killings = (st.flags.killings ?? 0) + 1;
  w.bus.emit({ type: "killed", t: tick, who: t.id, by: by?.id, x: t.x, y: t.y, footballer: !!t.fb, referee: t.off?.job === "referee" });
}

/** A footballer with a blade (football/ai.ts stab, strike): whoever he gets to is dead. The match only says it
 *  happened; the dying is the stadium's (the body stays where it fell; no description of Grozz goes round). */
export function installKnifeWatch(w: World): void {
  w.bus.on((e: any) => {
    // A head stamped flat by a footballer (football/ai.ts finishOff): he's dead, and the view bursts it (headsplat).
    if (e.type === "fb_headstamp" && e.final) {
      const t = w.state.actors[e.on], by = w.state.actors[e.by];
      if (!t) return;
      if (by) by.effects.bloody = w.state.tick + 60 * 240;
      if (!t.dead) kill(w, t, by);
      w.bus.emit({ type: "headsplat", t: w.state.tick, who: t.id, by: e.by, x: t.x, y: t.y });
      w.state.stadium!.flags[`found_${t.id}`] = 1;
      return;
    }
    if (e.type !== "fb_stabbed") return;
    const t = w.state.actors[e.on], by = w.state.actors[e.by];
    if (!t || t.dead) return;
    t.effects.bloody = w.state.tick + 60 * 240;
    if (by) by.effects.bloody = w.state.tick + 60 * 240;
    kill(w, t, by);
    // Done in front of forty thousand people and the cameras: nobody "finds" this body, and nobody comes for Grozz.
    w.state.stadium!.flags[`found_${t.id}`] = 1;
  });
}

/** The armed response is on its way. */
export function callArmed(w: World, x: number, y: number): void {
  const st = w.state.stadium!, tick = w.state.tick;
  st.flags.lastSeenX = x; st.flags.lastSeenY = y; st.flags.lastSeenAt = tick;
  if (st.flags.armedAt) return;
  st.flags.armedAt = tick + 60 * ARMED_DELAY;
  raiseSecurity(w, 2);
  w.bus.emit({ type: "armed_called", t: tick });
}

const NAMES = ["Officer Pike", "Officer Hale", "Officer Crane", "Officer Rook", "Officer Stannard", "Officer Doyle"];

function deployArmed(w: World): void {
  const s = w.state, st = s.stadium!, tick = s.tick;
  const n = 4 + Math.min(2, (st.flags.killings ?? 1) - 1);
  const from = SPOTS.policeVan;
  for (let i = 0; i < n; i++) {
    const a = spawnStaff(w, "armed", "police", NAMES[i % NAMES.length], from.x + (i % 3) - 1, from.y + Math.floor(i / 3), {}, { speed: 3.2 });
    a.npc!.lines = [];
    a.npc!.stage = 0;
  }
  st.flags.armedDeployed = 1;
  w.bus.emit({ type: "armed_deployed", t: tick, n });
}

/** Has this officer good reason to think this is the man? */
export function identifies(w: World, o: Actor, pc: Actor): boolean {
  const s = w.state, st = s.stadium!, ap = appearance(s, pc), d = Math.hypot(pc.x - o.x, pc.y - o.y);
  if (ap.alarming || ap.bloody || (ap.grisly && d < 8)) return true;
  // They came in a van with a description: what he had on. None of them has seen his face, and a body on the floor
  // is not a reason to shoot the man walking past it. A new outfit, clean and empty-handed, is a new man to them,
  // however close they get. (Owner, 4 Dec, again: "I went and bought a new outfit, got changed. And then suddenly the
  // armed police came and killed me. Even tho I was disguised." They knew his face at five metres and anyone within
  // two and a half of a body, and after a rampage they search the bodies.) The stewards who saw it still know his face.
  return st.wanted.some((wd) => wd.severity >= 1 && wd.until > s.tick && wd.look === ap.look);
}

export function stepArmed(w: World): void {
  const s = w.state, st = s.stadium!, tick = s.tick, f = st.flags, r = s.rng.world;
  const pc = s.actors[st.pc];
  if (!pc) return;
  {
    // The blood is on whatever top he had on when it landed, however it got there (a stabbing, a kicking, a glassing):
    // a different top, bought, nicked or swapped, and it's gone. (Owner, 4 Dec: bought a new outfit after a rampage and
    // was still covered in it: only a stabbing used to remember what he was wearing.)
    const b = pc.effects.bloody ?? 0, top = pc.worn.outer ?? pc.worn.inner, now = top ? Number(top.slice(1)) : -1;
    if (b > tick) {
      if (f.bloodyUntil !== b) { f.bloodyUntil = b; f.bloodyOuter = now; }
      else if (now !== f.bloodyOuter) { pc.effects.bloody = 0; f.bloodyUntil = 0; w.bus.emit({ type: "cleaned_up", t: tick }); }
    }
  }
  discoverBodies(w);
  if (f.armedAt && !f.armedDeployed && tick >= f.armedAt) deployArmed(w);
  if (!f.armedDeployed || st.ending) return;
  for (const id in s.actors) {
    const o = s.actors[id], n = o.npc;
    if (n?.job !== "armed" || o.dead || o.downUntil > tick) continue;
    const sees = !pc.hiddenIn && canSee(w, o, pc, 32) && identifies(w, o, pc);
    if (sees) {
      f.lastSeenX = pc.x; f.lastSeenY = pc.y; f.lastSeenAt = tick;
      o.facing = Math.atan2(pc.y - o.y, pc.x - o.x);
      // (They stand and aim; all but the one who is walking up to take him.)
      if (st.armedTaker !== o.id) { n.goal = null; n.path = []; o.moveX = o.moveY = 0; }
      if (!f.challengedAt || tick - f.challengedAt > 60 * 8) {
        f.challengedAt = tick;
        say(w, o, pick(r, ["ARMED POLICE! DROP THE WEAPON!", "ARMED POLICE! GET ON THE GROUND! NOW!", "ARMED POLICE! HANDS WHERE I CAN SEE THEM!"]), 2.5);
        w.bus.emit({ type: "armed_challenge", t: tick, by: o.id });
        continue;
      }
      if (tick - f.challengedAt < COMPLY_SECONDS * 60) continue;
      // Complied: empty hands, standing still. Otherwise, they fire.
      const armed = !!pc.hand && hasProp(s.items[pc.hand], "weapon");
      const still = Math.hypot(pc.vx, pc.vy) < 0.6 && !st.vehicles.bus?.drivenBy;
      if (!armed && still) {
        // He has done as he was told. One of them comes over to put the cuffs on: nobody is arrested from across
        // the concourse. If he moves before the hand is on him, that is not complying.
        const taker = st.armedTaker ? s.actors[st.armedTaker] : undefined;
        if (!taker || taker.dead || taker.downUntil > tick || taker.npc?.job !== "armed") st.armedTaker = o.id;
        if (st.armedTaker !== o.id) continue;
        if (Math.hypot(pc.x - o.x, pc.y - o.y) < 1.5) {
          say(w, o, "Stay down! Stay DOWN!", 2);
          finishArrest(w, pc, "Armed police. You lay on the concourse floor while a man knelt on your back and read you your rights, slowly, twice.");
          return;
        }
        if (!n.goal || tick % 30 === 0) { goTo(o, pc.x, pc.y, true); if (tick % 180 === 0) say(w, o, "Stay where you are! Don't move!", 2); }
        follow(w, o);
        continue;
      }
      if (st.armedTaker) { const tk = s.actors[st.armedTaker]; if (tk?.npc) { tk.npc.goal = null; tk.npc.path = []; tk.moveX = tk.moveY = 0; } st.armedTaker = undefined; }
      if (tick % 30 === 0) {
        const d = Math.hypot(pc.x - o.x, pc.y - o.y);
        const p = Math.max(0.12, 0.6 - d * 0.012 - (Math.hypot(pc.vx, pc.vy) > 4 ? 0.2 : 0));
        w.bus.emit({ type: "gunshot", t: tick, by: o.id, x: o.x, y: o.y });
        // A hit costs him health (vitals.ts); enough of them and he is dead.
        if (chance(r, p)) { if (damage(w, "shot", o)) return; continue; }
        // A miss hits whatever's behind.
        const behind = Object.values(s.actors).find((a) => !a.dead && a !== pc && a !== o && !a.hiddenIn && Math.hypot(a.x - pc.x, a.y - pc.y) < 3 && chance(r, 0.25));
        if (behind) kill(w, behind);
      }
      continue;
    }
    // Searching: the last place he was seen, then round the ground.
    if (!n.goal) {
      const fresh = f.lastSeenAt && tick - f.lastSeenAt < 60 * 40;
      const spot = fresh ? { x: f.lastSeenX + rndRange(r, -4, 4), y: f.lastSeenY + rndRange(r, -4, 4) } : pick(r, [...VENUE.patrolLoop, ...VENUE.policeSpots]);
      goTo(o, spot.x, spot.y, true);
    }
    if (follow(w, o)) n.goal = null;
  }
}

/** Anyone who sees a body raises the alarm; the crowd near it scatters. */
function discoverBodies(w: World): void {
  const s = w.state, st = s.stadium!, tick = s.tick;
  if (tick % 20 !== 0) return;
  for (const id in s.actors) {
    const b = s.actors[id];
    const ko = !b.dead && (b.effects.ko ?? 0) > tick && b.npc?.job !== "dog";
    if ((!b.dead && !ko) || b.hiddenIn || st.flags[`found_${id}`]) continue;
    // (A man who started it, the story's men in jobs.ts: nobody runs for a steward over him. Found, Grozz was in the
    // cabin with the bag confiscated fifteen seconds into the first job.)
    if (!b.fb && st.flags[`fair_${id}`]) continue;
    // (In the story a footballer dead on the pitch died in front of forty thousand: nobody "finds" him and sends for
    // the armed police. The referee found the bomb's two, and Grozz was nicked in his seat a job later. Film, 10 Dec.)
    if (b.fb && st.jobs) { st.flags[`found_${id}`] = 1; continue; }
    for (const oid in s.actors) {
      const o = s.actors[oid];
      if (!o.npc || o.dead || o === b || o.npc.job === "dog" || o.npc.job === "player" || o.npc.job === "armed" || o.downUntil > tick) continue;
      if (!canSee(w, o, b, 12)) continue;
      st.flags[`found_${id}`] = 1;
      if (ko) {
        // Somebody out cold: "Man down!" Security come over, and anyone standing over him is the suspect.
        say(w, o, pick(s.rng.world, ["Man down! Man down!", "Oi, he's spark out here!", "Someone's been battered!", "Is he alright? MATE?"]), 3);
        w.bus.emit({ type: "ko_found", t: tick, who: id, by: o.id, x: b.x, y: b.y });
        const pc = s.actors[st.pc];
        for (const gid in s.actors) {
          const g = s.actors[gid];
          if (!isSecurity(g) || g.downUntil > tick || Math.hypot(g.x - b.x, g.y - b.y) > 25) continue;
          if (pc && Math.hypot(pc.x - b.x, pc.y - b.y) < 4 && !pc.hiddenIn) alert(w, g, pc, 2, 1.3);
          else if (g.npc!.mode === "routine") g.npc!.plan = [{ k: "go", x: b.x + 1, y: b.y, run: true }, { k: "wait", s: 6 }];
        }
        break;
      }
      say(w, o, pick(s.rng.world, ["Oh my God. OH MY GOD.", "Is he... is he breathing?", "SOMEBODY CALL AN AMBULANCE!", "Jesus Christ, there's a body!"]), 3);
      w.bus.emit({ type: "body_found", t: tick, who: id, by: o.id, x: b.x, y: b.y, footballer: !!b.fb });
      callArmed(w, b.x, b.y);
      for (const pid in s.actors) {
        const a = s.actors[pid];
        if (!a.npc || a.dead || isSecurity(a) || a.fb || a.off || a.npc.job === "armed" || Math.hypot(a.x - b.x, a.y - b.y) > 10) continue;
        const dx = a.x - b.x, dy = a.y - b.y, l = Math.hypot(dx, dy) || 1;
        a.npc.plan = [{ k: "go", x: a.x + (dx / l) * 10, y: a.y + (dy / l) * 10, run: true }];
        a.seated = false; a.npc.sitting = false;
      }
      break;
    }
  }
}

/** Whose hands these are, and would a palm reader take them? */
export function staffHands(w: World, it: Item): boolean {
  const who = it.of ? w.state.actors[it.of] : undefined;
  return !!who?.npc && hasKey(who.npc.role, "staffdoor");
}

export function installKnife(): void {
  registerVerb("flay", {
    check: (w, act, actor) => {
      if (!bladeOn(w, actor)) return "you need a blade";
      const t = act.target?.k === "actor" ? w.state.actors[act.target.id] : undefined;
      if (!t?.dead) return "they're not dead";
      if (Math.hypot(t.x - actor.x, t.y - actor.y) > 1.8) return "too far";
      if (w.state.stadium!.flags[`${act.arg}_${t.id}`]) return "already done";
      return act.arg === "face" || act.arg === "hands" || act.arg === "become" ? null : "what?";
    },
    perform: (w, act: Action, actor) => {
      const s = w.state, st = s.stadium!, t = s.actors[(act.target as { id: string }).id];
      // "Become him" (owner, 4 Dec: "cutting off/collecting/wearing someone's face needs to be so much more
      // straightforward"): one press cuts the face, puts it on, and puts his uniform on over Grozz's own, if he had
      // one. The knife comes out of the pocket for it.
      const become = act.arg === "become", part = become ? "face" : act.arg!;
      drawBlade(w, actor);
      st.flags[`${part}_${t.id}`] = 1;
      const it = spawnItem(s, part === "face" ? "face" : "hands", { k: "ground", x: actor.x, y: actor.y });
      it.of = t.faceId === t.id ? t.id : t.faceId;
      it.label = `${t.name}'s ${part}`;
      const got: string[] = [];
      if (become) {
        const old = actor.worn.face;
        if (old) moveItem(s, old, actor.pockets.length < pocketSlots(actor) ? { k: "pocket", a: actor.id } : { k: "ground", x: actor.x, y: actor.y });
        moveItem(s, it.id, { k: "worn", a: actor.id, slot: "face" });
        const u = uniformOf(w, t);
        for (const d of u.make) u.have.push(spawnItem(s, d, { k: "worn", a: t.id, slot: defOf({ def: d } as Item).slot ?? "outer" }));
        for (const k of u.have) {
          const slot = defOf(k).slot!, was = actor.worn[slot];
          if (was) moveItem(s, was, { k: "ground", x: actor.x, y: actor.y });
          k.stolenFrom = t.id;
          moveItem(s, k.id, { k: "worn", a: actor.id, slot });
          shedWig(s, actor, k);
          if (was && actor.pockets.length < pocketSlots(actor)) moveItem(s, was, { k: "pocket", a: actor.id });
          got.push(k.def);
        }
        if (got.length) t.effects.stripped = Number.MAX_SAFE_INTEGER;
        actor.naked = false;
      }
      // Straight into a pocket if there's room, otherwise the other hand's full.
      else if (actor.pockets.length < pocketSlots(actor)) moveItem(s, it.id, { k: "pocket", a: actor.id });
      // In the game it takes as long as it would: five seconds of hard, wet work with the wrong sort of knife.
      const secs = PACE.calm ? (part === "face" ? 4.2 : 3.6) : 2;
      actor.downUntil = s.tick + Math.round(60 * secs);
      // (Busy, not flat on his back: the view shows him bent over it, working.)
      if (PACE.calm) actor.effects.carving = s.tick + Math.round(60 * secs);
      actor.effects.bloody = s.tick + 60 * 240;
      st.flags.bloodyOuter = actor.worn.outer ? Number(actor.worn.outer.slice(1)) : -1;
      st.flags.trophies = (st.flags.trophies ?? 0) + 1;
      w.bus.emit({ type: "flayed", t: s.tick, by: actor.id, who: t.id, part, secs, name: t.name, become, got });
      const seen = crime(w, actor, "mutilating a body", 4, undefined);
      if (seen) callArmed(w, actor.x, actor.y);
    },
  });
}

/** Stood over a body with no blade out, Grozz has the thought (owner, 3 Dec: "hint at the player about cutting the
 *  faces off of officials and wearing them"). Once for somebody in a uniform, once for anybody else; said in his
 *  own bubble and written down as a lead. Game build only; no dice. */
const WANTS_FACE = {
  steward: "Steward's face, that. If I had a blade I'd have it off him. Then I'm him.",
  police: "Copper's face. Blade through that and it's mine. Then I'm the law.",
  referee: "The ref's face. Cut that off, put it on, and I'm the fucking referee.",
  official: "Official's face, that. A blade'd have it off. Then I'm him.",
  footballer: "His face'd fit. If I had a blade. Then I'm on the team sheet.",
  anyone: "Nice face. Shame to waste it. Wants a knife, that.",
};
export function stepFaceThought(w: World): void {
  const s = w.state, st = s.stadium!, tick = s.tick;
  if (!PACE.calm || tick % 30 !== 0 || st.ending || st.jobs || tick < (st.flags.faceThoughtAt ?? 0)) return;
  const pc = s.actors[st.pc];
  if (!pc || pc.dead || pc.heldBy || pc.hiddenIn || pc.downUntil > tick || sharpInHand(w, pc) || st.flags.trophies) return;
  for (const id in s.actors) {
    const b = s.actors[id];
    if (!b.dead || b.id === pc.id || st.flags[`face_${b.id}`] || Math.hypot(b.x - pc.x, b.y - pc.y) > 1.8) continue;
    const kind = b.off ? (b.off.job === "referee" ? "referee" : "official") : b.fb ? "footballer" : b.npc?.role === "steward" ? "steward" : b.npc?.role === "police" ? "police" : "anyone";
    const k = kind === "anyone" ? "faceThoughtAny" : "faceThoughtUniform";
    if (st.flags[k]) continue;
    st.flags[k] = tick; st.flags.faceThoughtAt = tick + 60 * 20;
    const text = WANTS_FACE[kind as keyof typeof WANTS_FACE];
    w.bus.emit({ type: "pc_say", t: tick, by: pc.id, text });
    hearLead(w, "a dead man's face");
    return;
  }
}

/** Wearing a man's face: it's on crooked, it's the wrong colour and it's stitched on with a bootlace, and
 *  everybody he meets is perfectly nice about it. Now and then whoever's nearest says so. */
const NICE = ["Morning, {n}. You look well.", "Alright, {n}? New moisturiser?", "You've caught the sun, {n}.", "Have you lost weight, {n}?", "Lovely to see you, {n}. You look tired.", "Had your hair done, {n}?", "{n}! Didn't recognise you. No, I did.", "You want to get some sleep, {n}."];
export function stepDeadpan(w: World): void {
  const s = w.state, st = s.stadium!, tick = s.tick;
  if (!PACE.calm || tick % 60 !== 0 || tick < (st.flags.niceAt ?? 0)) return;
  const pc = s.actors[st.pc], f = pc?.worn.face ? s.items[pc.worn.face] : undefined;
  if (!pc || !f || f.def !== "face" || pc.hiddenIn || pc.heldBy) { if (st.flags.faceOnAt) st.flags.faceOnAt = 0; return; }
  if (!st.flags.faceOnAt) { st.flags.faceOnAt = tick; st.flags.niceAt = Math.max(st.flags.niceAt ?? 0, tick + 60 * 14); return; }
  const owner = f.of ? s.actors[f.of] : undefined, n = (owner?.name ?? "mate").split(" ").pop()!;
  // (Each person says his kind word once: the same man admiring him three times in a minute was a running commentary.)
  const near = Object.values(s.actors).filter((a) => a.npc && !st.flags[`nice_${a.id}`] && !a.dead && !a.hiddenIn && a.downUntil <= tick && a.npc.mode === "routine" && a.npc.job !== "player" && !a.npc.bubble && Math.hypot(a.x - pc.x, a.y - pc.y) < 3.6)
    .sort((p, q) => Math.hypot(p.x - pc.x, p.y - pc.y) - Math.hypot(q.x - pc.x, q.y - pc.y))[0];
  if (!near) return;
  const k = (st.flags.niceN = (st.flags.niceN ?? 0) + 1);
  say(w, near, NICE[(k * 3) % NICE.length].replace("{n}", n), 3.2);
  near.npc!.told = tick + 190; near.facing = Math.atan2(pc.y - near.y, pc.x - near.x);
  st.flags[`nice_${near.id}`] = tick;
  st.flags.niceAt = tick + 60 * 25;
}
