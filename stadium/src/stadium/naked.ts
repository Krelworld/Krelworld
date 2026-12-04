// Getting it all out. Grozz strips off (his clothes go in a heap where he stands) and walks about
// starkers, with a very small black bar where it matters. Everybody has something to say about it;
// every steward is an enforcer; and the pitch is right there.
// Streaking stops the match (Saints Row's streaking is a timed shock-the-public activity; here the
// payoff is the stoppage, and the crowd).
import type { World } from "../core/world";
import type { Actor } from "../core/types";
import { chance, pick, rnd } from "../core/rng";
import { registerVerb } from "../core/verbs";
import { defOf, moveItem, spawnItem } from "../core/items";
import { haltPlay, resumePlay } from "../football/api";
import { say, wardenOf } from "./npc";
import { canSee, crime, isSecurity, alert } from "./security";
import { areaAt } from "./layout";
import { fresh } from "./chatter";
import { isWoman } from "./lech";
import { found } from "./scenarios";

export const isNaked = (a: Actor) => !!a.naked && !a.worn.outer && !a.worn.inner;

export const NAKED_SHOUTS = [
  "He's got his willy out!", "He's a pervert!", "Put it away, you dirty bastard!", "Is that it?!", "Oh my God, there's a naked man!",
  "Someone get a steward! Or a magnifying glass!", "That's not a willy, that's a rumour.", "Mate! MATE! Your knob's out!",
  "My kids are here, you animal!", "Honestly? I've seen bigger on a hamster.", "Get him a bigger censor bar. No, wait. Smaller.",
  "Is it cold out or is he just like that?", "I'm filming this. For the police. Mainly.", "Legend! Absolute legend!",
  "Zoom in! ZOOM IN! ...No. Still nothing.", "All that belly, and THAT'S what it's been hiding?", "Stewards! Bring tweezers!",
  "Put it on the big screen! It needs the big screen!", "I've seen more meat on a cocktail stick.", "Where is it? Mate! WHERE IS IT?",
];
export const WOMEN_SHOUTS = ["Eurgh! Put it away!", "Is that a chipolata?", "My husband's is bigger, and he's got nothing.", "Pervert! PERVERT!", "Oh, bless him. Bless.",
  "Is that the whole thing?", "His poor wife. His poor, poor wife.", "I've had bigger disappointments. Not many."];
/** The footballers nearest him, with the match stopped: they stand and look, and one of them says so. */
export const PLAYER_SHOUTS = [
  "Ref. REF. There's a... no. It's gone. I've lost it.", "I've got more than that in my shin pad.", "Is that a streaker or a thumb?",
  "Gaffer! Do we mark him? There's nothing to mark!", "My lad's got more than that. He's four.", "Don't laugh at it. It's doing its best.",
  "Somebody get him a sock. A small sock.", "Mate. It's not even cold.",
];
/** The custody steward, handing him his clothes in the cabin. */
const CABIN_CLOTHES = ["Your clothes. Off the pitch. Put them on. Then we can all stop looking for it.", "Get dressed. The lads brought your things in. They drew straws for the pants.", "Trousers. On. I've had to write 'small' on a form because of you."];

export function installNaked(): void {
  registerVerb("strip", {
    check: (w, _act, actor) => (actor.naked ? "you've nothing left to take off" : actor.heldBy ? "not now" : null),
    perform: (w, _act, actor) => {
      const s = w.state, r = s.rng.world;
      // Everything off, in a heap at your feet.
      const heap: { id: string; slot: string }[] = [];
      for (const slot of ["outer", "inner", "head", "face", "body"] as const) {
        const id = actor.worn[slot];
        if (id) { moveItem(s, id, { k: "ground", x: actor.x + (rnd(r) - 0.5) * 0.4, y: actor.y + 0.3 }); heap.push({ id, slot }); }
      }
      if (actor.id === s.stadium?.pc) s.stadium.heap = heap;
      actor.naked = true;
      w.bus.emit({ type: "stripped", t: s.tick, by: actor.id });
    },
  });
  registerVerb("dress", {
    check: (_w, _act, actor) => (actor.naked ? null : "you're dressed"),
    perform: (w, _act, actor) => { actor.naked = false; w.bus.emit({ type: "dressed", t: w.state.tick, by: actor.id }); },
  });
}

/** Dressed again (or covered up): nobody is looking for a naked man any more. They were not looking at his face. */
function covered(w: World): void {
  const st = w.state.stadium!, tick = w.state.tick, f = st.flags;
  for (const wd of st.wanted) if (wd.what === "indecent exposure") wd.until = Math.min(wd.until, tick);
  f.exposed = 0; f.nakedSeenUntil = 0;
}

/** Held in the cabin with nothing on: a few seconds in, the custody steward gives him his clothes back (the heap
 *  he left, if it is still lying where he left it), and has something to say. He goes back out dressed. */
function cabinClothes(w: World, pc: Actor): void {
  const s = w.state, st = s.stadium!, tick = s.tick, f = st.flags, c = st.custody!;
  // (Ten seconds: room first for a word from whoever else is in there, and for the cabin radio's verdict on him,
  // so the steward's line is not up beside either of them. Filmed 4 Dec: at four seconds it was all three at once.)
  if (!f.cabinClothesAt) { f.cabinClothesAt = tick + 60 * 10; return; }
  if (tick < f.cabinClothesAt) return;
  f.cabinClothesAt = 0;
  for (const h of st.heap ?? []) {
    const it = s.items[h.id], slot = h.slot as keyof Actor["worn"];
    if (!it || it.loc.k !== "ground" || pc.worn[slot] || defOf(it).slot === undefined) continue;
    moveItem(s, h.id, { k: "worn", a: pc.id, slot });
    // (His own, back on him: not something he has helped himself to in here.)
    c.had?.push(h.id);
  }
  st.heap = undefined;
  pc.naked = false;
  const wd = wardenOf(w);
  if (wd?.npc && wd.downUntil <= tick && !wd.hiddenIn && areaAt(wd.x, wd.y).id === "cabin") { say(w, wd, pick(s.rng.world, CABIN_CLOTHES), 4.5); wd.npc.told = tick + 270; }
  w.bus.emit({ type: "dressed", t: tick, by: pc.id, cabin: true });
}

/** The public reaction, the stewards' reaction, and the pitch. */
export function stepNaked(w: World): void {
  const s = w.state, st = s.stadium!, tick = s.tick, pc = s.actors[st.pc], m = s.match!, r = s.rng.world, f = st.flags;
  if (!pc) return;
  if (isNaked(pc)) { f.wasBare = 1; if (st.custody) cabinClothes(w, pc); }
  else if (f.wasBare) { f.wasBare = 0; f.cabinClothesAt = 0; covered(w); }
  const bare = isNaked(pc) && !pc.hiddenIn;
  const onPitch = bare && areaAt(pc.x, pc.y).pitch;
  // Caught: a hand on him, or already dealt with behind the fade (the game settles a catch in the tick it happens).
  // (Warned or put out instead, he is left alone for a while: that is a catch too.)
  const caught = !!pc.heldBy || !!st.custody || (!!f.streaking && (f.graceUntil ?? 0) > Math.max(tick, f.streakGrace ?? 0));
  // The match stops for a streaker, and starts when he's off (or caught).
  if (onPitch && !caught && !f.streaking && (m.phase === "live" || m.phase === "restart" || m.phase === "goal_pause")) {
    if (!m.halted) haltPlay(w, "streaker");
    f.streaking = tick; f.streakSaid = tick; f.streakGrace = f.graceUntil ?? 0;
    f.streaks = (f.streaks ?? 0) + 1;
    w.bus.emit({ type: "streak", t: tick, n: f.streaks });
    for (const id in s.actors) { const g = s.actors[id]; if (isSecurity(g) && g.npc!.job === "pitchsteward" && g.downUntil <= tick) alert(w, g, pc, 2, 1.8); }
  }
  if (f.streaking && (!onPitch || caught)) {
    if (m.halted === "streaker") resumePlay(w);
    if (caught) f.streakCaughtAt = tick;
    w.bus.emit({ type: "streak_over", t: tick, caught, secs: Math.round((tick - f.streaking) / 60) });
    f.streaking = 0;
  }
  if (f.streaking) {
    // Still out there: the commentators have more to say (present.ts), every so often.
    // (Not in the first twelve seconds: the first exchange, and then the catch, if they catch him when they mean to.)
    if (tick - (f.streakSaid ?? 0) >= 60 * (f.streakSaid === f.streaking ? 12 : 10)) { f.streakSaid = tick; w.bus.emit({ type: "streak_on", t: tick, secs: Math.round((tick - f.streaking) / 60) }); }
    // The footballers nearest him stop where they are and look. One of them says something.
    const near = Object.values(s.actors).filter((a) => a.fb?.status === "playing" && !a.dead && a.downUntil <= tick && a.fb.stunUntil <= tick && !a.fb.controlled && Math.hypot(a.x - pc.x, a.y - pc.y) < 10)
      .sort((p, q) => Math.hypot(p.x - pc.x, p.y - pc.y) - Math.hypot(q.x - pc.x, q.y - pc.y)).slice(0, 3);
    for (const a of near) { a.vx = a.vy = 0; a.facing = Math.atan2(pc.y - a.y, pc.x - a.x); }
    // (The one who speaks is near enough to be in the picture with him.)
    const who = near.find((a) => a.npc && !a.npc.bubble && Math.hypot(a.x - pc.x, a.y - pc.y) < 6.5);
    if (who && tick % 20 === 0 && tick > (f.nakedShoutAt ?? 0) && tick - f.streaking > 50) {
      f.nakedShoutAt = tick + 60 * 3.2;
      say(w, who, fresh(w, PLAYER_SHOUTS, who), 3);
      who.npc!.told = tick + 180; // (said at him, so it is a bubble and not passing chatter)
      w.bus.emit({ type: "naked_seen", t: tick, by: who.id, player: true });
    }
  }
  if (!bare || tick % 40 !== 0) return;
  // Onlookers: someone always has something to say.
  let shouted = false;
  for (const id in s.actors) {
    const a = s.actors[id], n = a.npc;
    if (!n || a.hiddenIn || a.dead || a.downUntil > tick || a === pc) continue;
    const d = Math.hypot(a.x - pc.x, a.y - pc.y);
    if (d > 9 || !canSee(w, a, pc, 9)) continue;
    if (isSecurity(a)) {
      // Indecent exposure: they'll have you for it. One offence each time he has it out, however many of them see it
      // and however long he keeps it up (it used to be a fresh crime every eight seconds, in the cabin too); the rest
      // just come for him. Held for it already, nobody adds to it.
      if (st.custody || pc.heldBy || tick <= (f.nakedSeenUntil ?? 0)) continue;
      f.nakedSeenUntil = tick + 60 * 8;
      if (!f.exposed) { if (crime(w, pc, "indecent exposure", 2, undefined, false)) f.exposed = 1; }
      else alert(w, a, pc, 2, 1.8);
      continue;
    }
    if (n.job !== "fan" && n.job !== "local" && n.job !== "seller" && n.job !== "barman") continue;
    // (In the cabin, only in the first few seconds: the steward with his clothes has the last word.)
    const hush = !!st.custody && (!f.cabinClothesAt || tick > f.cabinClothesAt - 60 * 7);
    if (!shouted && !hush && !n.bubble && tick > (f.nakedShoutAt ?? 0) && chance(r, 0.6)) {
      shouted = true; f.nakedShoutAt = tick + 60 * 2.8;
      say(w, a, fresh(w, isWoman(a) && chance(r, 0.6) ? WOMEN_SHOUTS : NAKED_SHOUTS, a), 2.6);
      n.told = tick + 156; // (said at him: a bubble. As passing chatter nobody ever read these.)
      w.bus.emit({ type: "naked_seen", t: tick, by: a.id, female: isWoman(a) });
    }
    // Phones out.
    if (!n.gawk && n.mode === "routine" && chance(r, 0.3)) n.gawk = { until: tick + 60 * 5, x: pc.x, y: pc.y, filming: chance(r, 0.6) };
  }
  // The odd kindly soul lends you something. (Not in the cabin: the steward has his clothes for him, and took a
  // cellmate's top straight back off him, over the cellmate's line. Filmed 4 Dec.)
  if (!f.coatLent && !st.custody && chance(r, 0.03)) {
    const kind = Object.values(s.actors).find((a) => a.npc && (a.npc.job === "fan" || a.npc.job === "local") && !a.female && !a.dead && a.downUntil <= tick && Math.hypot(a.x - pc.x, a.y - pc.y) < 3);
    if (kind && !pc.hand) { f.coatLent = 1; say(w, kind, pick(r, ["Here, mate. Put this on. You're scaring the kids.", "Christ. Take my top. Please. I'm begging you."]), 3); spawnItem(s, "tracksuit", { k: "hand", a: pc.id }); w.bus.emit({ type: "gift", t: tick, by: kind.id, def: "tracksuit" }); found(w, "coat"); }
  }
}
