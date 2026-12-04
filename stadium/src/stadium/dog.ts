// Ronson: Grozz's own pit bull (his "therapy dog"), a nutcase. A bloke off the coach walks him and
// leaves him tied up outside the Three Lions. Untie him and he's yours again.
import { chainLink, knockOn } from "./kegs";
import { ITEM_DEFS, hasProp, moveItem } from "../core/items";
import { appearance } from "../core/identity";
import { chance, pick, rndRange } from "../core/rng";
import { DT, type Actor } from "../core/types";
import { registerVerb } from "../core/verbs";
import type { World } from "../core/world";
import { haltPlay, intruderKick, removePlayer, resumePlay } from "../football/api";
import { areaAt, SPOTS, VENUE, dogPost, PACE } from "./layout";
import { follow, goTo, newNpc, say } from "./npc";
import { lineOfSight } from "./nav";
import { canSee, crime, isSecurity } from "./security";
import { kill } from "./knife";

export function createDog(w: World): void {
  const s = w.state, st = s.stadium!;
  const id = "dog";
  const p = dogPost();
  const dog: Actor = {
    id, kind: "npc", name: "Ronson", faceId: id, x: p.x, y: p.y, vx: 0, vy: 0, facing: Math.PI / 2, radius: 0.4, speed: 2,
    moveX: 0, moveY: 0, hand: null, pockets: [], worn: {}, money: 0, downUntil: 0, effects: {},
    npc: newNpc("dog", "none", { lines: ["Grrrr.", "WOOF.", "*growls*"] }),
  };
  s.actors[id] = dog;
  // He's Grozz's. Nobody minds you untying your own dog.
  st.dog = { id, state: "tied", target: null, owner: st.pc, bitten: 0, nextBite: 0 };
  // A guard dog's memory: who last hit his owner, for three seconds.
  w.bus.on((e) => { const d = w.state.stadium?.dog; if (d && e.type === "struck" && e.who === w.state.stadium!.pc && e.by !== d.id) d.threat = { id: e.by, until: e.t + 180 }; });
}

const near = (a: { x: number; y: number }, b: { x: number; y: number }, r: number) => Math.hypot(a.x - b.x, a.y - b.y) <= r;

/** Near enough to untie him: measured from the post he is tied to as well as from the dog, who lunges about on
 *  the end of his rope (measured from the dog alone, the button came and went with every lunge). */
export function canUntie(actor: Actor, dog: Actor): boolean { const p = dogPost(); return near(actor, dog, 1.8) || Math.hypot(actor.x - p.x, actor.y - p.y) < 2.7; }

export function installDog(): void {
  registerVerb("untie", {
    check: (w, act, actor) => {
      const d = w.state.stadium!.dog, dog = d && w.state.actors[d.id];
      return d && dog && d.state === "tied" && canUntie(actor, dog) ? null : "no dog to untie";
    },
    perform: (w, act, actor) => {
      const s = w.state, d = s.stadium!.dog!;
      d.state = "led";
      const owner = s.actors[d.owner];
      if (owner && owner.id !== actor.id && canSee(w, owner, actor, 14)) { say(w, owner, "Oi! That's my dog!"); crime(w, actor, "stealing a dog", 1, owner); }
      w.bus.emit({ type: "dog_untied", t: s.tick, by: actor.id });
    },
  });
  registerVerb("release", {
    check: (w, act, actor) => (w.state.stadium!.dog?.state === "led" ? null : "you haven't got the dog"),
    perform: (w, act, actor) => {
      const s = w.state, d = s.stadium!.dog!;
      d.state = "loose"; d.target = null;
      const dog = s.actors[d.id];
      say(w, dog, "WOOF!", 2);
      w.bus.emit({ type: "dog_loose", t: s.tick, by: actor.id, x: dog.x, y: dog.y });
      if (Object.values(s.actors).some((a) => a.npc && a.id !== d.id && a.npc.job !== "player" && canSee(w, a, actor, 14))) crime(w, actor, "setting a dog on people", 2);
    },
  });
  // "Get him." The dog goes for one person, mauls them, and comes back.
  registerVerb("sic", {
    check: (w, act, actor) => {
      const s = w.state, d = s.stadium!.dog, dog = d && s.actors[d.id];
      if (!d || !dog || (d.state !== "led" && d.state !== "returning")) return "you haven't got the dog";
      const t = act.target?.k === "actor" ? s.actors[act.target.id] : undefined;
      if (!t || t === actor || t === dog || t.hiddenIn || t.dead) return "nobody to set it on";
      return Math.hypot(t.x - actor.x, t.y - actor.y) < 20 ? null : "too far away";
    },
    perform: (w, act, actor) => {
      const s = w.state, d = s.stadium!.dog!, dog = s.actors[d.id];
      const t = s.actors[(act.target as { id: string }).id];
      d.state = "sicced"; d.target = t.id; d.maul = 0;
      say(w, actor, pick(s.rng.world, ["Get him, Ronson!", "RONSON. KILL.", "Go on, Ronson, you nutter!"]), 1.5);
      say(w, dog, "GRRRRRAAAH!", 1.5);
      w.bus.emit({ type: "dog_sicced", t: s.tick, by: actor.id, on: t.id, x: dog.x, y: dog.y });
      const big = isSecurity(t) || !!t.off;
      if (Object.values(s.actors).some((a) => a.npc && a.id !== d.id && a.id !== t.id && a.npc.job !== "player" && canSee(w, a, actor, 16)) || (t.npc && canSee(w, t, actor, 16)))
        crime(w, actor, big ? "setting a dog on an official" : "setting a dog on someone", big ? 3 : 2, t);
    },
  });
  // "Fetch." For a meat pie, he'll go after anybody, anywhere, however far (owner, 4 Dec: "set him on someone random
  // far away as a means of taking someone out undetected. He just demands to be fed a meat pie to do it"). He finds
  // his own way there and doesn't stop at a mauling. Grozz is nowhere near it: it is his crime only if somebody
  // watches him send the dog.
  registerVerb("hunt", {
    check: (w, act, actor) => {
      const s = w.state, d = s.stadium!.dog, dog = d && s.actors[d.id];
      if (!d || !dog || (d.state !== "led" && d.state !== "returning")) return "you haven't got the dog";
      const t = act.target?.k === "actor" ? s.actors[act.target.id] : undefined;
      if (!t || t === actor || t === dog || t.hiddenIn || t.dead || t.roof || (t.fb && t.fb.status === "gone")) return "nobody to send him after";
      // (Owner, 4 Dec: "it can't be someone in an area you're not in (ie inside the stadium if you're outside)".)
      if (VENUE.inside(t.x, t.y) !== VENUE.inside(actor.x, actor.y)) return VENUE.inside(actor.x, actor.y) ? "he's outside the ground" : "he's inside the ground";
      return huntPie(w, actor) ? null : "he wants a meat pie first";
    },
    perform: (w, act, actor) => {
      const s = w.state, d = s.stadium!.dog!, dog = s.actors[d.id], t = s.actors[(act.target as { id: string }).id];
      const pie = huntPie(w, actor)!;
      moveItem(s, pie.id, { k: "gone" });
      d.state = "sicced"; d.target = t.id; d.maul = 0; d.hunt = true; d.guard = undefined; d.food = undefined; d.eatUntil = 0;
      d.nextBite = s.tick + 50; // (the pie, in two bites, then he's off)
      say(w, actor, pick(s.rng.world, ["There's your pie. Now go and get 'im.", "Pie first. Then 'im. Go on, son.", "Ronson. Fetch."]), 2);
      say(w, dog, "*wolfs it down* GRRRRRR.", 1.5);
      w.bus.emit({ type: "dog_hunt", t: s.tick, by: actor.id, on: t.id, x: dog.x, y: dog.y, far: Math.round(Math.hypot(t.x - actor.x, t.y - actor.y)) });
      // Seen sending him: that's on Grozz. Nobody saw: nobody knows whose dog it was.
      const big = isSecurity(t) || !!t.off;
      // (Only the law counts: a bloke in the yard seeing a man give his dog a pie has seen nothing.)
      if (Object.values(s.actors).some((a) => a.npc && a.id !== d.id && (isSecurity(a) || a.npc.job === "police") && canSee(w, a, actor, 12)))
        crime(w, actor, big ? "setting a dog on an official" : "setting a dog on someone", big ? 3 : 2, t);
    },
  });
  // At the turnstile, with a dog: there is a form of words.
  registerVerb("servicedog", {
    check: (w, act, actor) => {
      const s = w.state, d = s.stadium!.dog;
      if (d?.state !== "led") return "you haven't got the dog";
      if (s.stadium!.flags.serviceDog) return "already sorted";
      const t = act.target?.k === "actor" ? s.actors[act.target.id] : undefined;
      if (!t?.npc || t.npc.job !== "turnstile") return "nobody to explain it to";
      if (t.npc.refused.includes(actor.id)) return "he's heard it";
      return Math.hypot(t.x - actor.x, t.y - actor.y) < 3.8 ? null : "too far";
    },
    perform: (w, act, actor) => {
      const s = w.state, st = s.stadium!, t = s.actors[(act.target as { id: string }).id], n = t.npc!;
      say(w, actor, "He's a service dog. For my autism.", 2.5);
      // Nobody wants to be the one who got it wrong. Fewer here than at the semi-final, and fewer once they're on edge.
      const p = (VENUE.features.faceCameras ? 0.5 : 0.75) - (st.flags.securityLevel ?? 0) * 0.06 - (appearance(s, actor).sinister ? 0.3 : 0);
      if (chance(s.rng.world, p)) {
        st.flags.serviceDog = 1;
        say(w, t, pick(s.rng.world, ["Oh. Right. Sorry. Does he need some water?", "Course. Sorry, mate. Go on, both of you.", "...Fair enough. Sorry. Has he got a vest or anything? Never mind."]), 3);
        w.bus.emit({ type: "service_dog", t: s.tick, ok: true, by: actor.id });
      } else {
        n.refused.push(actor.id);
        n.sus[actor.id] = Math.max(n.sus[actor.id] ?? 0, 0.6);
        say(w, t, pick(s.rng.world, ["Service dog. It's got a Stone Island collar.", "He's just bitten the bloke behind you, pal.", "My cousin's got autism. He hasn't got a pit bull."]), 3);
        w.bus.emit({ type: "service_dog", t: s.tick, ok: false, by: actor.id });
      }
    },
  });
  // "Watch 'em." On the lead and told to guard, he goes for whoever lays a hand on Grozz (WP3). Said again, he's at heel.
  registerVerb("guard", {
    check: (w) => { const d = w.state.stadium!.dog; return d && (d.state === "led" || d.state === "returning") ? null : "you haven't got the dog"; },
    perform: (w, act, actor) => {
      const s = w.state, d = s.stadium!.dog!;
      // (On by default: undefined is on. "Guard" again puts him at heel, and again back on.)
      d.guard = act.arg ? act.arg === "on" : d.guard === false;
      say(w, actor, d.guard ? pick(s.rng.world, ["Watch 'em, Ronson.", "Ronson. Anyone touches me, you have 'em.", "Eyes open, boy."]) : pick(s.rng.world, ["Easy, Ronson. Heel.", "Leave it, boy. Heel."]), 2);
      w.bus.emit({ type: "dog_guard", t: s.tick, on: d.guard, by: actor.id });
    },
  });
  // "RONSON! HERE!" Off the lead or on somebody, he comes back and the lead's in your hand again. Not from his
  // dinner, though, unless you've a pie in your hand yourself: then he drops anything, and the pie's his.
  registerVerb("recall", {
    check: (w, _act, actor) => {
      const d = w.state.stadium!.dog, dog = d && w.state.actors[d.id];
      if (!d || !dog || (d.state !== "loose" && d.state !== "sicced")) return "he's not off the lead";
      return Math.hypot(dog.x - actor.x, dog.y - actor.y) < 45 ? null : "he can't hear you from there";
    },
    perform: (w, _act, actor) => {
      const s = w.state, d = s.stadium!.dog!, dog = s.actors[d.id];
      const bait = actor.hand && hasProp(s.items[actor.hand], "food") ? s.items[actor.hand] : undefined;
      const busy = !!d.food || (d.eatUntil ?? 0) > s.tick;
      say(w, actor, pick(s.rng.world, bait ? ["RONSON! PIE!", "Ronson! Look what I've got!"] : ["RONSON! HERE!", "RONSON! Get back 'ere!", "Ronson! Heel, you nutter!"]), 2);
      if (busy && !bait) { w.bus.emit({ type: "dog_recall", t: s.tick, ok: false, by: actor.id, why: "eating" }); return; }
      d.state = "returning"; d.target = null; d.maul = 0; d.food = undefined;
      if (bait) d.eatUntil = 0;
      say(w, dog, "Woof.", 1.2);
      w.bus.emit({ type: "dog_recall", t: s.tick, ok: true, by: actor.id, bait: !!bait });
    },
  });
  registerVerb("leash", {
    check: (w, act, actor) => {
      const d = w.state.stadium!.dog, dog = d && w.state.actors[d.id];
      return d && dog && (d.state === "loose" || d.state === "sicced") && near(actor, dog, 1.5) ? null : "no loose dog in reach";
    },
    perform: (w, act, actor) => { const d = w.state.stadium!.dog!; d.state = "led"; d.target = null; },
  });
}

/** The meat pie Ronson wants before he'll go hunting: in Grozz's hand or a pocket. */
export function huntPie(w: World, pc: Actor) { const s = w.state; return [pc.hand, ...pc.pockets].map((id) => (id ? s.items[id] : undefined)).find((i) => i?.def === "pie"); }

/** The nearest person within reach of a lunge (not the man holding the lead). */
function nearestVictim(w: World, dog: Actor, from: { x: number; y: number }, r: number): Actor | null {
  const s = w.state, pcId = s.stadium!.pc, led = s.stadium!.dog?.state === "led";
  let best: Actor | null = null, bd = r;
  for (const id in s.actors) {
    const a = s.actors[id];
    if (a === dog || a.hiddenIn || a.dead || a.seated || (led && a.id === pcId)) continue;
    const d = Math.hypot(a.x - from.x, a.y - from.y);
    if (d < bd) { bd = d; best = a; }
  }
  return best;
}

/** Who a guarding dog goes for: the one holding Grozz, the one who's just hit him, or a steward or copper who
 *  is after him for something and within a couple of strides. Nobody else: a guard dog is not a loose dog. */
function guardTarget(w: World, pc: Actor): Actor | null {
  const s = w.state, d = s.stadium!.dog!, tick = s.tick;
  const ok = (a: Actor | undefined): a is Actor => !!a && !a.dead && !a.hiddenIn && a.downUntil <= tick && a.id !== d.id && a.id !== pc.id;
  const holder = pc.heldBy ? s.actors[pc.heldBy] : undefined;
  if (ok(holder)) return holder;
  if (d.threat && d.threat.until > tick) { const a = s.actors[d.threat.id]; if (ok(a) && Math.hypot(a.x - pc.x, a.y - pc.y) < 9) return a; }
  for (const id in s.actors) {
    const a = s.actors[id], n = a.npc;
    if (!n || n.target !== pc.id || !ok(a)) continue;
    if ((n.mode === "chase" || n.mode === "approach") && n.crime >= 1 && Math.hypot(a.x - pc.x, a.y - pc.y) < 3.2) return a;
  }
  return null;
}

/** Snarling, barking, gnashing: a sound for the view, now and then. */
function noise(w: World, dog: Actor, kind: "growl" | "bark" | "gnash", every: number): void {
  const st = w.state.stadium!, tick = w.state.tick;
  if (tick < (st.flags.dogNoiseAt ?? 0)) return;
  // In the game he's tied up where Grozz starts, and was a third of every sound heard. On the post or the
  // lead he's heard now and then (every ten to twenty seconds); loose, less than half as often as he was.
  const quiet = PACE.calm && every > 1 ? (st.dog?.state === "tied" || st.dog?.state === "led" ? 6 : 2.5) : 1;
  // (Owner, 2 Dec: "obnoxious... it just loops and loops". In the game a floor under all of it: tied up, a
  // minute between noises; on the lead, most of a minute; set on somebody or loose, ten seconds or more.)
  const floor = !PACE.calm || every <= 1 ? 0 : st.dog?.state === "tied" ? 60 * 60 : st.dog?.state === "led" ? 60 * 45 : 60 * 10;
  st.flags.dogNoiseAt = tick + Math.max(floor, Math.round(every * quiet)) + (tick % 17);
  w.bus.emit({ type: "dog_noise", t: tick, kind, x: dog.x, y: dog.y });
}

/** Who the dog goes for: the nearest thing that moves, footballers and referees first. */
function pickTarget(w: World, dog: Actor): Actor | null {
  const s = w.state;
  let best: Actor | null = null, bestScore = 1e9;
  for (const id in s.actors) {
    const a = s.actors[id];
    if (a === dog || a.hiddenIn || a.downUntil > s.tick || (a.fb && a.fb.status !== "playing")) continue;
    const d = Math.hypot(a.x - dog.x, a.y - dog.y);
    if (d > 28) continue;
    const moving = Math.hypot(a.vx, a.vy);
    const score = d - moving * 1.5 - (a.fb ? 6 : 0) - (a.off?.job === "referee" ? 10 : 0) + (a.id === s.stadium!.pc ? 4 : 0);
    if (score < bestScore) { bestScore = score; best = a; }
  }
  return best;
}

export function stepDog(w: World): void {
  const s = w.state, st = s.stadium!, d = st.dog, tick = s.tick, r = s.rng.world, m = s.match!;
  if (!d) return;
  const dog = s.actors[d.id];
  if (!dog) return;
  const pc = s.actors[st.pc];
  const move = (tx: number, ty: number, speed: number, stopAt = 0.3) => {
    const dx = tx - dog.x, dy = ty - dog.y, dist = Math.hypot(dx, dy);
    if (dist < stopAt) { dog.vx = dog.vy = 0; return; }
    const st2 = Math.min(dist - stopAt, speed * DT);
    dog.vx = (dx / dist) * speed; dog.vy = (dy / dist) * speed;
    dog.x += (dx / dist) * st2; dog.y += (dy / dist) * st2; dog.facing = Math.atan2(dy, dx);
  };
  dog.moveX = dog.moveY = 0;
  /** Straight at them if there's a clear run; round the walls if not. */
  const chase = (tx: number, ty: number, speed: number, stopAt: number) => {
    if (lineOfSight(dog.x, dog.y, tx, ty) || near(dog, { x: tx, y: ty }, 2)) { dog.npc!.goal = null; return move(tx, ty, speed, stopAt); }
    const n = dog.npc!;
    if (!n.goal || Math.hypot(n.goal.x - tx, n.goal.y - ty) > 3) goTo(dog, tx, ty, true);
    follow(w, dog);
    const l = Math.hypot(dog.moveX, dog.moveY);
    if (l > 0.01) { dog.x += (dog.moveX / l) * speed * DT; dog.y += (dog.moveY / l) * speed * DT; dog.facing = Math.atan2(dog.moveY, dog.moveX); dog.vx = (dog.moveX / l) * speed; dog.vy = (dog.moveY / l) * speed; }
    dog.moveX = dog.moveY = 0;
  };
  // Food on the floor: a dog goes for it (the second rule of the day). On the lead he yanks it out of
  // your hand; loose, he drops whatever he was doing. Everyone between him and it is in the way.
  if ((d.state === "led" || d.state === "loose") && tick % 15 === 0 && !d.food && (d.eatUntil ?? 0) < tick) {
    const grub = Object.values(s.items).find((i) => hasProp(i, "food") && i.loc.k === "ground" && !i.onRoof && Math.hypot(i.loc.x - dog.x, i.loc.y - dog.y) < 14);
    if (grub) {
      if (d.state === "led" && pc) say(w, pc, pick(r, ["RONSON! Get back 'ere!", "Ronson, NO! ...Oh, go on then."]), 2.5);
      d.state = "loose"; d.target = null; d.food = grub.id;
      w.bus.emit({ type: "dog_lured", t: tick, item: grub.id });
      knockOn(w, grub.loc as { x: number; y: number }, "search", 0, `${ITEM_DEFS[grub.def]?.name.split(" ").pop()?.toUpperCase() ?? "FOOD"} ON THE FLOOR`, "RONSON GOES FOR IT");
    }
  }
  switch (d.state) {
    case "tied": {
      // Straining at the end of its rope at anyone who comes close: lunge, choke, back, lunge.
      const p = dogPost(), t = nearestVictim(w, dog, p, 6);
      if (t) {
        const ang = Math.atan2(t.y - p.y, t.x - p.x), phase = (tick % 50) / 50;
        const reach = phase < 0.35 ? 1.8 : 1.1;
        move(p.x + Math.cos(ang) * reach, p.y + Math.sin(ang) * reach, phase < 0.35 ? 9 : 3, 0.05);
        dog.facing = ang;
        // Tied outside a busy pub it would never stop; it kicks off now and then, not every second.
        noise(w, dog, phase < 0.35 ? "gnash" : "bark", near(t, dog, 3) ? 120 : 260);
      } else {
        move(p.x + Math.sin(tick * 0.02) * 0.6, p.y, 1);
        if (pc && near(pc, dog, 9)) noise(w, dog, "growl", 150);
      }
      break;
    }
    case "led": {
      if (!pc) break;
      if (pc.hiddenIn) { dog.x = pc.x; dog.y = pc.y; break; }
      // On a lead it stays on a lead: through gates, over turnstiles, wherever.
      if (!near(pc, dog, 3.5)) { dog.x = pc.x - Math.cos(pc.facing) * 1.2; dog.y = pc.y - Math.sin(pc.facing) * 1.2; }
      // Told to guard: whoever has hold of Grozz, has just hit him, or is coming to take him and is nearly on
      // him, gets the dog (the lead goes with him). It is still Grozz's dog and Grozz's crime.
      // (On the lead he looks after him unless told to heel: anyone who grabs or hits Grozz gets the dog. Owner, 4 Dec:
      // "Ronson should be added protection for you if you're walking him like he'll go for people who attack you but
      // he can also be arrested." Set on somebody, stewards can take him off to the van: stewardsGrab.)
      if (d.guard !== false && tick >= d.nextBite) {
        const foe = guardTarget(w, pc);
        if (foe) {
          d.state = "sicced"; d.target = foe.id; d.maul = 0; d.threat = undefined;
          say(w, dog, "GRRRRRAAAH!", 1.5);
          w.bus.emit({ type: "dog_sicced", t: tick, by: pc.id, on: foe.id, x: dog.x, y: dog.y, guard: true });
          crime(w, pc, isSecurity(foe) || !!foe.off ? "his dog went for an official" : "his dog went for someone", 2, foe);
          break;
        }
      }
      // It pulls towards anyone near, lunging to the end of the lead; people give you room.
      const t = nearestVictim(w, dog, pc, 4.5);
      if (t) {
        const ang = Math.atan2(t.y - pc.y, t.x - pc.x), phase = (tick % 45) / 45;
        const reach = phase < 0.3 ? 2.4 : 1.5;
        move(pc.x + Math.cos(ang) * reach, pc.y + Math.sin(ang) * reach, phase < 0.3 ? 9 : 4, 0.05);
        dog.facing = ang;
        noise(w, dog, phase < 0.3 ? "gnash" : chance(r, 0.5) ? "bark" : "growl", 70);
        if (t.npc && !isSecurity(t) && !t.fb && !t.off && !t.seated && tick % 30 === 0) {
          const dx = t.x - dog.x, dy = t.y - dog.y, l = Math.hypot(dx, dy) || 1;
          t.npc.plan = [{ k: "go", x: t.x + (dx / l) * 5, y: t.y + (dy / l) * 5, run: true }];
          if (chance(r, 0.3)) say(w, t, pick(r, ["Keep that thing away from me!", "Is that even legal?", "Jesus! Control your dog!"]), 1.5);
        }
      } else if (PACE.calm) {
        // At heel: at his left side and half a pace back (the game; so the lead is a line you can see, not hidden behind him).
        const hx = pc.x - Math.cos(pc.facing) * 0.5 + Math.sin(pc.facing) * 0.95, hy = pc.y - Math.sin(pc.facing) * 0.5 - Math.cos(pc.facing) * 0.95;
        move(hx, hy, Math.max(3, Math.hypot(pc.vx, pc.vy) * 1.15), 0.3);
      } else move(pc.x - Math.cos(pc.facing) * 1.2, pc.y - Math.sin(pc.facing) * 1.2, Math.max(3, Math.hypot(pc.vx, pc.vy) * 1.1), 0.5);
      break;
    }
    case "sicced": {
      noise(w, dog, chance(r, 0.6) ? "bark" : "gnash", 40);
      const t = d.target ? s.actors[d.target] : null;
      if (!t || t.hiddenIn || t.dead || (t.fb && t.fb.status === "gone")) { d.state = "returning"; d.target = null; d.hunt = false; break; }
      if (d.hunt && tick < d.nextBite - 10 && d.maul === 0 && near(dog, pc ?? dog, 2.5)) { dog.vx = dog.vy = 0; break; } // (the pie first)
      chase(t.x, t.y, d.hunt ? 8.6 : 8, 0.5);
      // Holding someone back, a steward lets go of them to deal with this.
      if (near(dog, t, 0.9) && tick >= d.nextBite) maul(w, dog, t);
      stewardsGrab(w, dog);
      if (t.fb && areaAt(dog.x, dog.y).pitch && (m.phase === "live") && Math.hypot(m.ball.x - dog.x, m.ball.y - dog.y) < 30) haltPlay(w, "dog");
      break;
    }
    case "returning":
      if (!pc || pc.hiddenIn) { d.state = "loose"; break; }
      chase(pc.x, pc.y, 6.5, 1);
      if (near(pc, dog, 1.6)) {
        d.state = "led";
        // Called back with a pie: he has it out of your hand before you've got the lead.
        const bait = pc.hand && hasProp(s.items[pc.hand], "food") ? s.items[pc.hand] : undefined;
        if (bait && PACE.calm) { moveItem(s, bait.id, { k: "gone" }); d.eatUntil = tick + 60 * 2; noise(w, dog, "gnash", 1); w.bus.emit({ type: "dog_fed", t: tick, item: bait.def }); }
      }
      // (Back from a hunt he comes the whole way: he knows where his pie came from.)
      if (!near(pc, dog, 45) && !d.homing) d.state = "loose";
      if (near(pc, dog, 1.6)) d.homing = false;
      break;
    case "loose": {
      noise(w, dog, chance(r, 0.5) ? "bark" : "growl", 80);
      // On the pitch it plays with the ball; anywhere else it goes for people.
      const onPitch = areaAt(dog.x, dog.y).pitch === true;
      const b = m.ball;
      const grub = d.food ? s.items[d.food] : undefined;
      if (d.food && (!grub || grub.loc.k !== "ground")) d.food = undefined;
      if (grub && grub.loc.k === "ground") {
        // Straight for it, through whoever's in the way; then it's gone in two bites.
        chase(grub.loc.x, grub.loc.y, 8.4, 0.5);
        if (near(dog, grub.loc, 0.9)) {
          moveItem(s, grub.id, { k: "gone" });
          d.food = undefined; d.eatUntil = tick + 60 * 3;
          noise(w, dog, "gnash", 1);
          chainLink(w, "RONSON SCOFFS IT", dog);
        }
      } else if ((d.eatUntil ?? 0) > tick) {
        dog.vx = dog.vy = 0;
      } else if (onPitch && !b.held && chance(r, 0.4) && Math.hypot(b.x - dog.x, b.y - dog.y) < 12) {
        move(b.x, b.y, 7.5, 0.6);
        if (Math.hypot(b.x - dog.x, b.y - dog.y) < 1.3 && tick % 20 === 0) intruderKick(w, dog.id, Math.cos(rndRange(r, 0, 6.28)), Math.sin(rndRange(r, 0, 6.28)), rndRange(r, 4, 9), 0.5);
      } else {
        let t = d.target ? s.actors[d.target] : null;
        if (!t || t.downUntil > tick || tick % 90 === 0) { t = pickTarget(w, dog); d.target = t?.id ?? null; }
        if (t) {
          move(t.x, t.y, 7.2, 0.5);
          if (near(dog, t, 0.9) && tick >= d.nextBite) bite(w, dog, t);
        } else move(dog.x + Math.cos(tick * 0.03) * 3, dog.y + Math.sin(tick * 0.03) * 3, 2);
      }
      // Panic: people near a loose dog get out of the way.
      if (tick % 15 === 0) for (const id in s.actors) {
        const a = s.actors[id];
        if (!a.npc || a === dog || a.fb || a.off || isSecurity(a) || a.seated || !near(a, dog, 5)) continue;
        const ax = a.x - dog.x, ay = a.y - dog.y, l = Math.hypot(ax, ay) || 1;
        a.npc.plan = [{ k: "go", x: a.x + (ax / l) * 8, y: a.y + (ay / l) * 8, run: true }];
        if (chance(r, 0.2)) say(w, a, pick(r, ["Aaargh!", "Get it off me!", "Whose dog is that?!"]), 1.5);
      }
      // The referee stops play for a dog near the action.
      if (onPitch && m.phase === "live" && Math.hypot(b.x - dog.x, b.y - dog.y) < 30) { haltPlay(w, "dog"); chainLink(w, "PLAY STOPPED", dog); }
      stewardsGrab(w, dog);
      break;
    }
    case "caught":
      // Led away and handed to the police.
      move(SPOTS.ejectPoint.x, SPOTS.ejectPoint.y + 4, 2);
      if (near(dog, { x: SPOTS.ejectPoint.x, y: SPOTS.ejectPoint.y + 4 }, 1)) { delete s.actors[dog.id]; st.dog = null; }
      break;
  }
  if (m.halted === "dog" && (!st.dog || (st.dog.state !== "loose" && st.dog.state !== "sicced") || !areaAt(dog.x, dog.y).pitch)) resumePlay(w);
}

/** Stewards go after a dog that is running about. */
function stewardsGrab(w: World, dog: Actor): void {
  const s = w.state, d = s.stadium!.dog!, tick = s.tick, r = s.rng.world;
  if (tick % 30 !== 0) return;
  for (const id in s.actors) {
    const g = s.actors[id];
    if (!isSecurity(g) || g.downUntil > tick || g.npc!.mode !== "routine" || !near(g, dog, 25) || !VENUE.inside(dog.x, dog.y) && g.npc!.job !== "police" && !near(g, dog, 10)) continue;
    // Off his post after it (outside the ground, only the ones it's come close to): that's the gap.
    if (g.npc!.why !== "search") {
      g.npc!.why = "search"; g.npc!.whyUntil = tick + 60 * 20;
      w.bus.emit({ type: "post_left", t: tick, by: g.id, why: "dog", x: g.x, y: g.y });
      chainLink(w, g.npc!.job === "turnstile" ? "TURNSTILE LEFT UNMANNED" : g.npc!.job === "pitchsteward" ? "STEWARDS OFF THE TOUCHLINE" : "A STEWARD GOES AFTER HIM", g);
    }
    g.npc!.whyUntil = Math.max(g.npc!.whyUntil ?? 0, tick + 60 * 4);
    g.npc!.plan = [{ k: "go", x: dog.x, y: dog.y, run: true }];
    // Not while he's charging for food or wolfing it down: you don't get between a dog and a pie.
    // Nor a dog sent to kill: fed and going flat out, nobody gets a hand on him till it is done.
    if (near(g, dog, 1.4) && !d.food && (d.eatUntil ?? 0) < tick && !d.hunt && (dog.vx === 0 || chance(r, 0.35))) {
      d.state = "caught"; d.target = null; say(w, g, "Got him! Good boy. GOOD boy.");
      w.bus.emit({ type: "dog_caught", t: tick, by: g.id });
      return;
    }
  }
}

/** What a proper mauling does to a footballer. Some play on; most don't. */
const INJURIES: { what: string; off: boolean; w: number; gk?: boolean }[] = [
  { what: "a bite on the calf", off: false, w: 3 },
  { what: "a bitten backside", off: false, w: 2 },
  { what: "a torn hamstring from running away", off: true, w: 2 },
  { what: "a mauled hand", off: false, w: 2, gk: true },
  { what: "a bite to the face", off: true, w: 1 },
  { what: "a dislocated knee", off: true, w: 1 },
  { what: "concussion from the fall", off: true, w: 1 },
  { what: "what the club doctor would only call \"a groin injury\"", off: true, w: 1 },
];

/** A set-on dog doesn't nip; it hangs on and shakes, and keeps going back in: five bites (was three; owner, 4 Dec:
 *  "his mauling should be more violent and gruesome and lengthy"), eight on a hunt, which he finishes. */
const MAUL_BITES = 5, HUNT_BITES = 8;
const MAUL_SCREAMS = ["AAARGH!", "GET IT OFF! GET IT OFF!", "MY LEG!", "Not the face! NOT THE FACE!", "IT'S GOT MY ARM! IT'S EATING MY ARM!", "Mummy! MUMMY!", "Somebody shoot it! SHOOT IT!", "My fingers! Where are my fingers?!", "It won't let go! IT WON'T LET GO!", "Oh God, that's my bone. That's my BONE."];
const HUNT_LAST = ["*gurgling*", "...help...", "*a wet rattle*"];
function maul(w: World, dog: Actor, t: Actor): void {
  const s = w.state, st = s.stadium!, d = st.dog!, r = s.rng.world, tick = s.tick;
  const bites = d.hunt ? HUNT_BITES : MAUL_BITES;
  d.nextBite = tick + 34;
  d.maul = (d.maul ?? 0) + 1;
  d.bitten++;
  t.downUntil = Math.max(t.downUntil, tick + 120);
  if (t.fb) t.fb.stunUntil = tick + 120;
  // Whoever had hold of the player lets go.
  for (const id in s.actors) { const held = s.actors[id]; if (held.heldBy === t.id) { held.heldBy = undefined; w.bus.emit({ type: "broke_free", t: tick, who: held.id, from: t.id }); } }
  if (t.npc) say(w, t, d.hunt && d.maul >= bites - 2 ? pick(r, HUNT_LAST) : pick(r, MAUL_SCREAMS), 1.5);
  w.bus.emit({ type: "dog_bite", t: tick, who: t.id, footballer: !!t.fb, referee: t.off?.job === "referee", maul: true, n: d.maul, of: bites, hunt: !!d.hunt });
  if (d.maul < bites) return;
  if (d.hunt) {
    // Finished: what's left of him stays where it is, and the dog trots home with a bit of him.
    w.bus.emit({ type: "mauled", t: tick, who: t.id, injury: "savaged to death by a dog", footballer: !!t.fb, dead: true, hunt: true });
    kill(w, t, dog);
    // A dog did it, in front of whoever was there: nobody "finds" this body and calls the armed police on a man.
    st.flags[`found_${t.id}`] = 1;
    chainLink(w, `${(t.name.split(" ").pop() ?? "HIM").toUpperCase()}, SAVAGED TO DEATH BY A DOG`, t);
    st.flags.maulings = (st.flags.maulings ?? 0) + 1;
    d.maul = 0; d.target = null; d.hunt = false; d.state = "returning"; d.homing = true;
    return;
  }
  // Done: the damage, and back to heel.
  let injury = "bites to the legs and arms";
  if (t.fb) {
    const pool = INJURIES.filter((i) => !i.gk || t.fb!.role === "GK");
    let roll = rndRange(r, 0, pool.reduce((a, i) => a + i.w, 0));
    const inj = pool.find((i) => (roll -= i.w) < 0) ?? pool[0];
    injury = inj.what;
    const off = inj.off || (inj.gk && t.fb.role === "GK");
    if (off && t.fb.status === "playing") removePlayer(w, t.id, "injured");
    else { t.fb.fatigue = Math.min(1, t.fb.fatigue + 0.4); t.fb.stunUntil = tick + 300; }
  } else if (t.off) {
    injury = chance(r, 0.5) ? "a savaged ankle" : "bites to both arms";
    if (chance(r, 0.6)) t.off.incapacitated = true;
    t.downUntil = tick + 60 * 25;
  } else {
    t.downUntil = tick + 60 * (isSecurity(t) ? 30 : 20);
  }
  w.bus.emit({ type: "mauled", t: tick, who: t.id, injury, footballer: !!t.fb });
  st.flags.maulings = (st.flags.maulings ?? 0) + 1;
  d.maul = 0; d.target = null; d.state = "returning";
}

function bite(w: World, dog: Actor, t: Actor): void {
  const s = w.state, st = s.stadium!, d = st.dog!, r = s.rng.world;
  d.nextBite = s.tick + 90;
  d.bitten++;
  t.downUntil = s.tick + 120;
  if (t.fb) {
    t.fb.stunUntil = s.tick + 150;
    if (chance(r, 0.25) && t.fb.status === "playing") removePlayer(w, t.id, "injured");
  }
  if (t.npc) say(w, t, pick(r, ["Aaargh! My leg!", "It's got me!", "GET IT OFF!"]), 2);
  w.bus.emit({ type: "dog_bite", t: s.tick, who: t.id, footballer: !!t.fb, referee: t.off?.job === "referee" });
  d.target = null;
  void appearance;
}
