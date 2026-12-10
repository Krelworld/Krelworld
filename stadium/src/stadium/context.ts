// What the player could do right now, given where he is and what he holds.
// The view shows the best one on the action button and the rest in a list.
import { canGoThrough, gateLabel, gateNear } from "./doors";
import { schemeOptions } from "./schemes";
import { doseAsk, nearPlant, plantChoices, plantSpots, sendable } from "./scheme_special";
import { atWorks, ballSpots, BALLS } from "./balls";
import { autoWeapon, can } from "./affordances";
import { alarmPointNear } from "./kickoff";
import { bladeOn, sharpInHand } from "./knife";
import { HARD_SPEED } from "../core/verbs";
import { canDropBomb, jobsOf, minded } from "./jobs";
import { nextStep } from "./guide";
import { fromBehind, stance, hasPile, hidingPlaceNear, incapacitated, knockedOut, PILE, uniformName } from "./combat";
import { hasRadio, reportable } from "./coverup";
import { isWoman } from "./lech";
import { edgeDrop, ladderNear } from "./roofs";
import { windowNear } from "./missiles";
import { snitchOf } from "./witness";
import { isSecurity } from "./security";
import { can as roleCan, outOfPlace } from "./roles";
import { canLure, counting } from "./lure";
import { carsNear } from "./cars";
import { horseNear, mountedOfficer, riding } from "./horse";
import { atCellar, atGrate, atScaffold } from "./routes";
import { hasChute } from "./entries";
import { detectorGate, dogWithYou, hasBar } from "./detector";
const hasItem = (s: { items: Record<string, Item> }, a: Actor, def: string) => [a.hand, ...a.pockets].some((id) => id && s.items[id]?.def === def);
import { appearance } from "../core/identity";
import { defOf, hasProp } from "../core/items";
import type { Action, Actor, Item } from "../core/types";
import { possibleVerbs } from "../core/verbs";
import type { World } from "../core/world";
import { areaAt, dogPost, PACE, SPOTS, VENUE } from "./layout";
import { climbPointNear, fruitNear, hasWord, turnstileNear, SHOPS, SENDOFF_REACH } from "./rules";
import { rigLabel, rigNear } from "./rigs";
import { hasBeerLine, hoseAt } from "./beer";
import { grudge, looNear } from "./social";
import { holeState, inCubicle, knifeOn } from "./gloryhole";

/** Who the referee's "Send off" button names, kept while he stays within reach (`SENDOFF_REACH`, rules.ts). */
const SENDOFF_PICK = new WeakMap<World, string>();

export interface Option {
  label: string;
  /** Higher goes on the main button. Zero or less never does. */
  priority: number;
  action?: Action;
  /** Opens a sheet instead of acting straight away. */
  sheet?: { kind: "shop" | "bribe" | "bet" | "report" | "loot" | "phone" | "scope" | "pipe" | "plant" | "balls"; who: string };
}

// (A country or somebody's name keeps its capital: "Put on the England playing kit".)
const lc = (s: string) => (/^([A-Z][a-z]+'s\b|England|Portugal|Germany|Argentina|Brazil|France|Spain|Italy)/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
export const itemName = (it: Item) => it.label ?? defOf(it).name;
export const personName = (a: Actor) => (a.fb ? `${a.name} (${a.fb.team === 0 ? "England" : "opposition"} ${a.fb.number})` : a.off ? (a.off.job === "referee" ? "the referee" : a.name.toLowerCase()) : a.name);

/** The report defers free driving (and first-person) from the core game: off unless Extras is on. */
export let EXTRAS = false;
export function setExtras(on: boolean): void { EXTRAS = on; }

export function options(w: World, pc: Actor, picked?: string | null): Option[] {
  const s = w.state, out: Option[] = [];
  const base = { actor: pc.id };
  const ok = (a: Action) => possibleVerbs(w, a as Omit<Action, "verb">).includes(a.verb);
  const push = (label: string, priority: number, action: Action) => { if (ok(action)) out.push({ label, priority, action }); };

  if (pc.heldBy) {
    const held: Option[] = [{ label: "Struggle", priority: 100, action: { verb: "struggle", ...base } }];
    const holder = s.actors[pc.heldBy];
    if (s.stadium!.dog?.state === "led" && holder) held.push({ label: `Set Ronson on ${personName(holder)}`, priority: 101, action: { verb: "sic", ...base, target: { k: "actor", id: holder.id } } });
    return held;
  }
  const bus = s.stadium!.vehicles.bus;
  if (bus?.drivenBy === pc.id) return [{ label: "Get out of the bus", priority: 100, action: { verb: "getout", ...base } }];
  // The ball's come to you: the whole match is waiting.
  if (s.stadium!.ballOut?.phase === "held") return [
    { label: "Throw it back", priority: 100, action: { verb: "ballback", ...base } },
    { label: "Hoof it into row Z", priority: 99, action: { verb: "ballhoof", ...base } },
    { label: "Keep it", priority: 98, action: { verb: "ballkeep", ...base } },
  ];
  if (pc.hiddenIn) return [{ label: "Climb out", priority: 100, action: { verb: "unhide", ...base } }];
  if (pc.chute) return [];
  // At the penis detector.
  {
    const gi = detectorGate(w);
    if (gi && Math.hypot(pc.x - SPOTS.turnstiles[gi - 1].x, pc.y - SPOTS.turnstiles[gi - 1].y) < 3.5) {
      const det: Option[] = [{ label: "Insert your penis", priority: 40, action: { verb: "detector", ...base, arg: "own" } }];
      if (hasBar(w, pc)) det.push({ label: "Insert the censored bar", priority: 90, action: { verb: "detector", ...base, arg: "bar" } });
      if (dogWithYou(w, pc)) det.push({ label: "Hold Ronson up to the slot", priority: 95, action: { verb: "detector", ...base, arg: "dog" } });
      out.push(...det);
    }
  }
  const hand0 = pc.hand ? s.items[pc.hand] : undefined;
  if (pc.roof) {
    // Up top: the way down (the ladder, or over the edge), and the parachute off the stand.
    const roof: Option[] = [];
    if (ladderNear(pc)) roof.push({ label: "Climb back down the ladder", priority: 80, action: { verb: "ladder", ...base } });
    const e = edgeDrop(pc);
    if (e && e.d < 1.6) roof.push({ label: VENUE.inside(e.x, e.y) ? "Drop down into the ground" : "Drop off the edge", priority: 60, action: { verb: "dropdown", ...base } });
    if (hand0 && hasProp(hand0, "gun")) roof.push({ label: "Look through the scope", priority: 90, sheet: { kind: "scope", who: pc.id } });
    if (pc.roofId === "stand") roof.push(hasChute(w, pc) ? { label: "Jump, and pull the cord", priority: 100, action: { verb: "jump", ...base } } : { label: "Jump (no parachute)", priority: 20, action: { verb: "jump", ...base } });
    return roof;
  }
  // A window in the concourse wall: a brick through it, then climb in.
  if (!pc.seated && windowNear(pc) >= 0) {
    push(`Put the ${hand0 ? lc(itemName(hand0)) : "brick"} through the window`, 72, { verb: "smashwindow", ...base });
    push(VENUE.inside(pc.x, pc.y) ? "Climb out through the window" : "Climb in through the window", 75, { verb: "climbwindow", ...base });
  }
  if (hand0 && hasProp(hand0, "gun")) out.push({ label: "Look through the scope", priority: 66, sheet: { kind: "scope", who: pc.id } });
  if (!pc.seated && fruitNear(pc)) push("Kick the fruit machine till it pays", 60, { verb: "fruit", ...base });
  if (!pc.seated && ladderNear(pc)) push(`Climb the ladder: ${ladderNear(pc)!.roof.name.replace(/^The /, "the ")}`, 70, { verb: "ladder", ...base });
  if (pc.seated) out.push({ label: "Leave your seat", priority: 90, action: { verb: "stand", ...base } });
  // Gear on you: a line, there and then (it's in the ring; the view also offers one as it wears off).
  { const g = [pc.hand, ...pc.pockets].map((id) => (id ? s.items[id] : undefined)).find((i) => i?.def === "powder" && (i.uses ?? 4) > 0);
    // (Not by the hydration plant: there the bag is for the pipes. Owner, 4 Dec.)
    if (g && !nearPlant(w, pc)) push(`Do a line (${g.uses ?? 4} left)`, 0, { verb: "line", ...base }); }
  // Sat watching with a pint: a sup of it, right there on the main button's second row.
  if (pc.seated && hand0 && hasProp(hand0, "liquid")) push(`Sup your ${lc(itemName(hand0)).replace(/^pint of /, "")}`, 50, { verb: "consume", ...base, item: hand0.id });

  const hand = pc.hand ? s.items[pc.hand] : undefined;

  // The ball. In a kit, it's a shot; otherwise, a kick from someone who shouldn't.
  const m = s.match;
  if (m && !pc.seated) push(pc.fb ? (m.ball.owner === pc.id ? "Shoot" : "Kick it") : "Kick the ball", 85, { verb: "kick", ...base });

  // The forecourt contraptions, and the rest of the things that go off when touched (pranks.ts): one tap, and off it goes.
  { const rg = !pc.seated && !pc.roof ? rigNear(w, pc) : undefined; if (rg) push(rigLabel(w, rg), 78, { verb: "rig", ...base, arg: rg }); }

  // Clothes in his hand: putting them on is the obvious thing, so it's on the button, unless the place he's stood at
  // has its own (the audit, 4 Dec: "Put on" was the big button at the urn, the bus, the cellar, the hatch and the staff
  // door). Above the odd pickpocket and leer, below anything a place is for.
  // (On Kev's "Be the ref" plan, the frock just bought is the next thing: guide.ts.)
  if (hand0 && !pc.seated && can(hand0, "wear") && hand0.loc.k !== "worn") push(`Put on the ${lc(itemName(hand0))}`, s.stadium!.flags.plan === 3 && (hand0.def === "dress" || hand0.def === "long_wig") ? 84 : 9, { verb: "wear", ...base, item: hand0.id });
  // What an authored scheme adds, just here.
  if (!pc.seated) for (const o of schemeOptions(w, pc)) push(o.label, o.priority, { verb: "scheme", ...base, arg: o.arg });
  // The two stations in the yard corner: one big button each, opening a sheet that does the lot (owner, 4 Dec: "the
  // circles to click it are too small and it's awkward to do all that clicking to use it").
  if (!pc.seated && !pc.heldBy && pc.id === s.stadium?.pc) {
    const pl = !!plantChoices(w, pc), bw = !!s.stadium?.balls && atWorks(pc), sp = ballSpots();
    // (Both in reach by the feeder: the nearer is the big button.)
    // (Both in reach: the one the Next line names wins, then the nearer. Critic, 5 Dec: "Use the ball machine" over a
    // button that said the drinks machine.)
    const nx = pl && bw ? nextStep(w)?.id : undefined;
    const plantNearer = nx === "ball" ? false : nx === "pipe" || nx === "pipe2" || nx === "send" ? true : Math.abs(pc.x - plantSpots().cx) < Math.abs(pc.x - (Math.min(sp.vend.x0, sp.feeder.x0) + Math.max(sp.vend.x1, sp.feeder.x1)) / 2);
    // (Only the big button when there's something to do there: at the start, with £50 and nothing for a pipe, "Use the
    // drinks machine" sat under a Next line about Ricky's number. Critic, 5 Dec. Still in "..." to look.)
    const plUse = pl && (plantChoices(w, pc)!.some((c) => c.items.length > 0) || sendable(w, pc).length > 0);
    const b0 = s.stadium?.balls, bwUse = bw && (!!b0 && (b0.hopper.length > 0 || pc.money >= Math.min(...BALLS.map((x) => x.price)) || [pc.hand, ...pc.pockets].some((id) => !!id && s.items[id]?.def.startsWith("ball_"))));
    // (The story of jobs, jobs.ts: one press, no sheet and no question. Not while the man minding it is in the way.
    // The machines' own sheets stay in "..." for anyone who goes looking.)
    const job = jobsOf(w);
    if (job?.id === "tea" && pl && !minded(w) && plantChoices(w, pc)![0].items.some((c) => c.def === "powder")) out.push({ label: "Pour into England's tea", priority: 130, sheet: { kind: "plant", who: "pour" } });
    if (pl) out.push({ label: "Use the drinks machine", priority: job ? 8 : plUse ? (!bwUse || plantNearer ? 76 : 75.5) : 8, sheet: { kind: "plant", who: pc.id } });
    if (bw) out.push({ label: "Use the ball machine", priority: job ? 7.5 : bwUse ? (!plUse || !plantNearer ? 76 : 75.5) : 7.5, sheet: { kind: "balls", who: pc.id } });
  }
  // The drayman's filling hose, and the drain beside it.
  if (hasBeerLine() && !pc.seated && (s.stadium!.beer?.hose ?? "lorry") === "lorry" && Math.hypot(hoseAt().x - pc.x, hoseAt().y - pc.y) < 2.2) push("Hose into the drain", 77, { verb: "hose", ...base });

  // Things on the ground and fixtures.
  const bodies = pc.dragging ? [] : Object.values(s.actors).filter((a) => a.id !== pc.id && !a.hiddenIn && a.npc?.job !== "dog" && incapacitated(w, a) && Math.hypot(a.x - pc.x, a.y - pc.y) <= 2.4);
  for (const id in s.items) {
    const it = s.items[id], l = it.loc;
    if (l.k !== "ground") continue;
    const d = Math.hypot(l.x - pc.x, l.y - pc.y);
    if (d > 2.6) continue;
    const def = defOf(it);
    // (What is lying by a man on the floor is his pile: one "Take his stuff" picks it up with his pockets, so it has no
    // button of its own beside that one. Owner, 4 Dec: the pick-up, the search and the drag sat on top of each other.)
    const piled = def.size === "small" && bodies.some((b) => Math.hypot(l.x - b.x, l.y - b.y) < PILE);
    if (def.size !== "huge" && !piled) push(`Pick up ${lc(def.name)}`, 70 - d, { verb: "take", ...base, item: it.id });
    if (hasProp(it, "container") && it.def !== "locker" && it.def !== "police_box" && it.def !== "bus_cab" && it.def !== "kitbag") {
      const v = Object.values(s.stadium!.vehicles).find((vv) => vv.cargo === it.id);
      const label = it.def === "bus_hold" ? "Hide in the bus's luggage hold" : it.def === "laundry" || it.def === "kit_hamper" ? "Climb into the laundry hamper" : `Hide in the back of the ${VENUE.delivery.name}`;
      // (In, and it's unloading at the ground: riding it back to the pub is not the big button. Critic, 5 Dec: he'd
      // just climbed out and the button said ride it.)
      push(label, s.stadium!.admitted && v?.state === "unloading" ? 3 : 72 - d, { verb: "hide", ...base, target: { k: "item", id: it.id } });
    }
    // Containers with things inside: the police van, the confiscation locker.
    if (hasProp(it, "container") && d < 2.6) {
      for (const id2 in s.items) {
        const inner = s.items[id2];
        if (inner.loc.k === "in" && inner.loc.c === it.id) push(`Take ${lc(defOf(inner).name)} from the ${it.def === "locker" ? "locker" : it.def === "police_box" ? "police van" : it.def === "kitbag" ? "kit bag" : it.def === "kit_hamper" || it.def === "laundry" ? "hamper" : "box"}`, 55 - d, { verb: "takeout", ...base, item: inner.id });
      }
    }
    if (hasProp(it, "spikable")) {
      for (const sub of [pc.hand, ...pc.pockets]) {
        if (!sub || !hasProp(s.items[sub], "substance")) continue;
        push(`Put ${lc(defOf(s.items[sub]).name)} in ${lc(def.name)}`, 75 - d, { verb: "use", ...base, item: sub, target: { k: "item", id: it.id } });
      }
    }
  }

  // Cars: drive, get out, get in, drag a driver out of one that's stopped, or give one a kick.
  if (pc.hiddenIn === "car") return [{ label: "Get out of the car", priority: 50, action: { verb: "getoutcar", ...base } }];
  {
    const cars = carsNear(w, pc.x, pc.y, 2.8);
    const stopped = cars.find((c) => c.traffic && !c.moving);
    if (stopped && EXTRAS) push((s.stadium!.traffic ?? []).find((t) => t.id === stopped.id)?.kind === "policecar" ? "Drag the copper out and take his car" : "Drag the driver out and take the car", 62, { verb: "carjack", ...base, arg: stopped.id });
    if (EXTRAS && cars.some((c) => c.id === "mine")) push("Get in the car", 58, { verb: "getincar", ...base });
    if (cars[0]) push(cars[0].traffic ? "Kick the car" : "Kick the car (it's alarmed)", 4, { verb: "kickcar", ...base, arg: cars[0].id });
  }

  // People.
  const people = Object.values(s.actors)
    .filter((a) => a.id !== pc.id && !a.hiddenIn && !a.dead && !knockedOut(w, a) && a.npc?.job !== "dog" && (a.npc || a.fb || a.off) && (!a.fb || a.fb.status !== "gone"))
    .map((a) => ({ a, d: Math.hypot(a.x - pc.x, a.y - pc.y) }))
    .filter((p) => p.d < 3.6)
    .sort((p, q) => p.d - q.d)
    .slice(0, 3);
  for (const { a, d } of people) {
    const name = personName(a), n = a.npc;
    if (n?.shop === "bookies") out.push({ label: "Place a bet", priority: 80 - d, sheet: { kind: "bet", who: a.id } });
    else if (n?.shop === "tout" && s.stadium!.jobs?.id === "in" && pc.id === s.stadium!.pc && ([pc.hand, ...pc.pockets].some((id) => !!id && s.items[id]?.def === "ticket") || pc.money >= SHOPS.tout.stock.ticket)) {
      // (The story: the man with the tickets is one press, not a shop to read; and nothing to buy once he has one. Critic, 10 Dec.)
      if (![pc.hand, ...pc.pockets].some((id) => !!id && s.items[id]?.def === "ticket")) out.push({ label: `Buy a ticket (£${SHOPS.tout.stock.ticket})`, priority: 80 - d, action: { verb: "buy", ...base, target: { k: "actor", id: a.id }, arg: "ticket" } });
    }
    else if (n?.shop) out.push({ label: `Buy from ${n.shop === "ticket" ? "the ticket office" : SHOPS[n.shop].name.toLowerCase().replace(/^the /, "the ")}`, priority: 80 - d, sheet: { kind: "shop", who: a.id } });
    if (n?.job === "turnstile") {
      const ticket = [pc.hand, ...pc.pockets].find((id) => id && s.items[id].def === "ticket");
      if (ticket) push(`Show your ticket to ${name}`, 82 - d, { verb: "show", ...base, item: ticket, target: { k: "actor", id: a.id } });
      for (const [def, label] of [["press_pass", "Show your press pass"], ["warrant_card", "Flash the warrant card"]] as const) {
        const c = [pc.hand, ...pc.pockets].find((id) => id && s.items[id].def === def);
        if (c) push(`${label} to ${name}`, 83 - d, { verb: "show", ...base, item: c, target: { k: "actor", id: a.id } });
      }
      push(`"He's a service dog. For my autism."`, 84 - d, { verb: "servicedog", ...base, target: { k: "actor", id: a.id } });
      // (Inside, or with the one-press way through on offer (doors.ts), the flash is no use: it went on being the
      // main button after he was in.)
      if (!s.stadium!.admitted && !(gateNear(pc) && canGoThrough(w, pc, gateNear(pc)!))) push(roleCan(appearance(s, pc).role, "arrest") ? `Flash the uniform: "Police. Let me through."` : `Flash the vest: "I'm working"`, 86 - d, { verb: "colleague", ...base, target: { k: "actor", id: a.id } });
    }
    if (canLure(w, pc, a)) push(`Chat up the referee`, 66 - d, { verb: "lure", ...base, target: { k: "actor", id: a.id } });
    if (n && isWoman(a)) push(`Leer at ${name}`, 2, { verb: "lech", ...base, target: { k: "actor", id: a.id } });
    if (n && hasWord(w, pc, a)) push(`Talk to ${name}`, (n.job === "fan" ? 12 : n.job === "local" ? 25 : 40) - d, { verb: "talk", ...base, target: { k: "actor", id: a.id } });
    // (Never the big button on the pitch: a player or a referee has the game to play or run, and "Offer money" was what
    // the button said to both. Match audit, 4 Dec. Still in the list.)
    const why = bribeWhy(w, pc, a);
    if (pc.money > 0 && d < 2.2 && why) out.push({ label: why === "snitch" ? `Pay ${name} to keep quiet` : why === "ticket" ? `Buy ${name}'s ticket` : `Offer ${name} money`, priority: why === "snitch" ? 60 : pc.fb || areaAt(pc.x, pc.y).pitch ? -1 : 5, sheet: { kind: "bribe", who: a.id } });
    if (snitchOf(w, a.id)) push(`Lean on ${name}: "You saw nothing"`, 58 - d, { verb: "threaten", ...base, target: { k: "actor", id: a.id } });
    if (n && n.job !== "player" && n.job !== "official" && !n.shop) push(`Pickpocket ${name}`, 6, { verb: "pickpocket", ...base, target: { k: "actor", id: a.id } });
    if (hand && can(hand, "give") && d < 1.7) push(`Hand ${name} the ${lc(itemName(hand))}`, 3, { verb: "give", ...base, item: hand.id, target: { k: "actor", id: a.id } });
    for (const sid of [pc.hand, ...pc.pockets]) {
      const it = sid ? s.items[sid] : undefined;
      if (it && can(it, "plant") && d < 1.5) push(`Slip the ${lc(itemName(it))} into ${name}'s pocket`, 4, { verb: "plant", ...base, item: it.id, target: { k: "actor", id: a.id } });
    }
    if (n?.job === "police") out.push({ label: `Tip off ${name} about someone`, priority: 15, sheet: { kind: "report", who: a.id } });
    if (roleCan(appearance(s, pc).role, "arrest") && n?.job !== "police") push(`Arrest ${name}`, 22 - d, { verb: "arrest", ...base, target: { k: "actor", id: a.id } });
    const weapon = hand && hasProp(hand, "weapon") ? hand : [pc.hand, ...pc.pockets].map((id) => (id ? s.items[id] : undefined)).find((i) => autoWeapon(i));
    const sneak = !weapon && !a.fb && fromBehind(pc, a);
    const sharp = weapon && hasProp(weapon, "sharp");
    const glassIt = weapon && (weapon.def === "bottle" || weapon.def === "pint_glass"), chairIt = weapon?.def === "chair";
    // Someone winding up to hit you back: catch him first.
    const windup = stance(w, a, pc.id) === "swing";
    const label = windup ? `Counter ${name}!` : sharp ? `Stab ${name}` : glassIt ? `Glass ${name}` : chairIt ? `Chair ${name}` : weapon ? `Hit ${name} with the ${lc(itemName(weapon))}` : sneak ? `Take down ${name}` : `Punch ${name}`;
    // (A takedown from behind is the big button only on somebody in his way: a steward, a copper, a guard. Behind a
    // bystander it was the big button too, "Take down Sue" at the ticket office: the audit of 4 Dec. One press, custody.)
    push(label, windup ? 60 : sneak && isSecurity(a) ? 30 : -1, { verb: "strike", ...base, ...(sneak && !windup ? { arg: "takedown" } : {}), target: { k: "actor", id: a.id } });
  }

  // (His back to her, counting to ten (lure.ts): the one thing to do, on the big button, anywhere in his room.)
  { const l = s.stadium!.lure, r = l ? s.actors[l.ref] : undefined;
    if (r && counting(w, r) && areaAt(pc.x, pc.y).id === areaAt(r.x, r.y).id) { const blade = [pc.hand, ...pc.pockets].map((id) => (id ? s.items[id] : undefined)).find((i) => i && hasProp(i, "sharp"));
      push(blade ? `Stab the referee in the back` : `Take the referee down from behind`, 74, { verb: "strike", ...base, arg: blade ? "backstab" : "takedown", target: { k: "actor", id: r.id } }); } }
  // Dressed as the referee, on the pitch: make some decisions.
  if (roleCan(appearance(s, pc).role, "rule") && areaAt(pc.x, pc.y).pitch) {
    // (The same man while he stays within reach: the button changed its name seven times in seventy seconds and
    // came and went, as whoever was nearest changed. Audit and critic, 5 Dec.)
    const inReach = (a: Actor | undefined) => !!a && a.fb?.team === 1 && a.fb.status === "playing" && Math.hypot(a.x - pc.x, a.y - pc.y) < SENDOFF_REACH;
    const kept = s.actors[SENDOFF_PICK.get(w) ?? ""];
    const opp = inReach(kept) ? kept : Object.values(s.actors).filter(inReach).sort((p, q) => Math.hypot(p.x - pc.x, p.y - pc.y) - Math.hypot(q.x - pc.x, q.y - pc.y))[0];
    if (opp) SENDOFF_PICK.set(w, opp.id);
    push("Award England a penalty", 60, { verb: "rule", ...base, arg: "penalty" });
    if (opp) push(`Send off ${opp.name}`, 58, { verb: "rule", ...base, arg: "sendoff", target: { k: "actor", id: opp.id } });
    push("Disallow their goal", 62, { verb: "rule", ...base, arg: "disallow" });
    if (s.match?.unrecognised?.some((c) => c.team === 0)) push("Give England's goal", 64, { verb: "rule", ...base, arg: "give" }); // went in while nobody was refereeing (fstates.ts)
    // The whistles, whenever he likes (owner, 4 Dec: "half time whistle and full time whistle, which you can blow
    // prematurely"). Stop play is gone.
    const per = s.match?.period ?? 1;
    if (per === 1 || per === 3) push("Blow for half-time", 20, { verb: "rule", ...base, arg: "halftime" });
    push("Blow for full time", 18, { verb: "rule", ...base, arg: "fulltime" });
  }

  // The naughty ways in.
  if (atCellar(pc)) push(hasItem(s, pc, "wrench") || s.stadium!.flags.hatchOpen ? "Down the cellar and into the drain" : "Prise open the cellar hatch (needs a wrench)", 66, { verb: "drain", ...base });
  if (atGrate(pc)) push("Back down the drain", 40, { verb: "drain", ...base });
  if (atScaffold(pc)) push("Climb the scaffold onto the roof", 64, { verb: "scaffold", ...base });

  // The police horse.
  if (riding(w, pc)) push("Get off the horse", 60, { verb: "dismount", ...base });
  else if (horseNear(w, pc)) push("Get on the horse", 75, { verb: "mount", ...base });
  else { const o = mountedOfficer(w); if (o && o.downUntil <= s.tick && Math.hypot(o.x - pc.x, o.y - pc.y) < 2.4) push(`Pull ${personName(o)} off his horse`, 72, { verb: "unseat", ...base }); }

  // The knocked out and the dead: pockets, dragging, a stamp; somewhere to put them.
  if (pc.dragging) {
    const b = s.actors[pc.dragging];
    const spot = hidingPlaceNear(w, pc);
    if (spot) push(spot.startsWith("bin") ? `Stuff ${personName(b)} in the bin` : `Leave ${personName(b)} in here`, 70, { verb: "hidebody", ...base });
    push(`Let go of ${personName(b)}`, 20, { verb: "drag", ...base });
  } else for (const a of Object.values(s.actors)) {
    if (a.id === pc.id || a.hiddenIn || !incapacitated(w, a) || a.npc?.job === "dog" || Math.hypot(a.x - pc.x, a.y - pc.y) > 2.4) continue;
    const name = personName(a);
    // One press takes the lot: his money, what is in his pockets, what he is wearing. Offered only while there is
    // something to take (owner, 2 Dec: two menus for it, and sometimes nothing happened).
    // (4 Dec: the one big button by a body is the taking. Dragging him and stamping on him are under "…" and in his
    // own ring; the stamp is also what the fist does to a man on the floor.)
    // His uniform, in one press, on its own button away from the fist (view: #dressBtn). Priority 0: never the main one.
    { const un = uniformName(w, a); if (un) push(`Put on ${name}'s ${un}`, 0, { verb: "loot", ...base, arg: "wear", target: { k: "actor", id: a.id } }); }
    if (hasPile(w, a)) push(`Take ${name}'s stuff`, 72, { verb: "loot", ...base, arg: "all", target: { k: "actor", id: a.id } });
    push(`Drag ${name}`, 0, { verb: "drag", ...base, target: { k: "actor", id: a.id } });
    if (!a.splat) push(`Stamp on ${name}'s head`, 0, { verb: "finish", ...base, target: { k: "actor", id: a.id } });
  }

  // Got a steward's walkie-talkie? Call it in, and they'll tidy up for you.
  if (hasRadio(w, pc)) for (const b of reportable(w, pc).slice(0, 2)) {
    push(`Radio it in: "I've had to ${b.dead ? "kill" : "knock out"} a fan"`, 48, { verb: "radio", ...base, target: { k: "actor", id: b.id } });
  }

  // The dead, if you've a blade.
  if (bladeOn(w, pc)) {
    for (const a of Object.values(s.actors)) {
      if (!a.dead || Math.hypot(a.x - pc.x, a.y - pc.y) > 1.8) continue;
      const name = personName(a);
      // One press: his face on Grozz, and his uniform if he had one (knife.ts "become"). The knife comes out for it.
      if (!s.stadium!.flags[`face_${a.id}`]) {
        const un = uniformName(w, a);
        push(un ? `Become ${name}` : `Wear ${name}'s face`, un && PACE.calm ? 74 : 46, { verb: "flay", ...base, arg: "become", target: { k: "actor", id: a.id } });
      }
      if (!s.stadium!.flags[`hands_${a.id}`]) push(`Cut off ${name}'s hands`, 44, { verb: "flay", ...base, arg: "hands", target: { k: "actor", id: a.id } });
    }
  }

  // The dog.
  const dg = s.stadium!.dog, dogA = dg ? s.actors[dg.id] : undefined;
  if (dg && dogA) {
    const dd = Math.hypot(dogA.x - pc.x, dogA.y - pc.y);
    // (From the post as well as from the dog: he lunges about on his rope, and the button came and went with him.)
    const post = dogPost();
    if (dg.state === "tied" && (dd < 1.8 || Math.hypot(pc.x - post.x, pc.y - post.y) < 2.7)) push("Untie Ronson", 50, { verb: "untie", ...base });
    if (dg.state === "led" || dg.state === "returning") {
      // Whoever's after you first; otherwise whoever you've picked or are facing.
      const chaser = Object.values(s.actors).find((a) => a.npc && !a.dead && a.npc.target === pc.id && (a.npc.mode === "chase" || a.npc.mode === "approach") && Math.hypot(a.x - pc.x, a.y - pc.y) < 20);
      const t = chaser ?? throwTarget(w, pc, picked ?? null);
      // (Never the main button: his orders are on his own bar, and it got in the way of a punch.)
      if (t && t.id !== dg.id) push(`Set Ronson on ${personName(t)}`, chaser ? 0 : -1, { verb: "sic", ...base, target: { k: "actor", id: t.id } });
    }
    if (dg.state === "led") push("Let Ronson off the lead", 33, { verb: "release", ...base });
    if ((dg.state === "loose" || dg.state === "sicced") && dd < 1.5) push("Grab the dog's lead", 60, { verb: "leash", ...base });
  }

  // The team bus.
  if (bus && !bus.crashed && !bus.drivenBy) {
    if (EXTRAS) push(`Get in the driver's seat of the ${s.match!.teams[1].name} bus`, 45, { verb: "drive", ...base });
    if (pc.hand) push("Tamper with the bus", 20, { verb: "tamper", ...base, item: pc.hand });
  }

  // The hole in the pub cubicle's partition (gloryhole.ts), played out where he stands, on the main button: it was a
  // close-up of its own with its own buttons, and the owner found it weird (4 Dec: "can that functionality just be added
  // to the main view").
  if (inCubicle(pc) && !pc.hiddenIn) {
    const h = holeState(w), hole = (arg: string) => ({ verb: "hole", ...base, arg });
    if (h === 0 || h === 4) push("Knock on the hole", 62, hole("knock"));
    if (h === 3) push("Knock on the hole again", 0, hole("knock")); // (under "…": not the big button over a bleeding wall)
    if (h === 1) { push("Go on then", 66, hole("yes")); push("No ta", 0, hole("no")); }
    if (h === 2) { if (knifeOn(w, pc)) push("Chop it off", 80, hole("chop")); push("Back away from it", 0, hole("leave")); }
  }

  // (The story of jobs: the third job's one press. He has had it up his shirt since the coach.)
  if (pc.id === s.stadium!.pc && canDropBomb(w, pc)) out.push({ label: "Drop the bomb down the hatch", priority: 130, action: { verb: "job", ...base, arg: "bomb" } });
  // Places.
  // A gate that would let him through: one press and he goes (owner, 4 Dec: "a button to enter... all doors").
  { const gw = gateNear(pc); if (gw && canGoThrough(w, pc, gw)) { const gl = gateLabel(gw, pc); push(gl.label, gl.priority, { verb: "through", ...base }); } }
  if (turnstileNear(pc) && !pc.seated) out.push({ label: "Climb over the turnstile", priority: 4, action: { verb: "vault", ...base } });
  if (alarmPointNear(pc) >= 0 && !pc.seated) push("Break the glass on the fire alarm", 48, { verb: "alarm", ...base });
  if (climbPointNear(pc) && !pc.seated) out.push({ label: "Squeeze through the loose panel", priority: 50, action: { verb: "vault", ...base } });
  if (areaAt(pc.x, pc.y).seats && !pc.seated) push("Sit down and watch", 45, { verb: "sit", ...base });

  // The guide's step, if its button is on offer here, is the big button (guide.ts).
  if (pc.id === s.stadium!.pc) { const act = nextStep(w)?.act; if (act) for (const o of out) if (o.priority > -50 && act.test(o.label)) o.priority = Math.max(o.priority, 120); }
  // (The story of jobs: the big button is the job's, a way in or a thing to buy. Talking, pockets, leering and what is
  // lying about stay under "...". Critic, 9 Dec: "Pick up" was the biggest button on the first screen, "Talk" on the man to hit.)
  if (pc.id === s.stadium!.pc && s.stadium!.jobs) for (const o of out) if (o.priority > 0 && o.priority < 120 && /^(Talk to|Pick up|Pickpocket|Leer at|Offer|Pay |Buy .+'s ticket|Hand |Lean on|Chat up|Sup your|Pull |Put |Slip the|Tip off|Use the|Give|Ask|Tell|Sit down|Wear .+ face|Become |Cut off |Take (?!down))/.test(o.label)) o.priority = 0;
  // (Nor the forecourt's toys, nor his ticket once he is in: "Kebab for the horse" on the first job, "Show ticket" all through the third. Critic, 10 Dec.)
  if (pc.id === s.stadium!.pc && s.stadium!.jobs) for (const o of out) if (o.priority > 0 && o.priority < 120 && (o.action?.verb === "rig" || (o.action?.verb === "show" && s.stadium!.jobs.id !== "in") || o.action?.verb === "kick" || (o.sheet?.kind === "shop" && s.stadium!.jobs.id !== "in"))) o.priority = 0;
  out.sort((p, q) => q.priority - p.priority);
  return out;
}

export function primary(opts: Option[]): Option | null {
  return opts.find((o) => o.priority > 0) ?? null;
}

/** What the bag sheet offers for one item. */
/** Whether money means anything to this person, and why: a grass to shut up, a fan's spare ticket, a steward, a player or the referee. */
export function bribeWhy(w: World, pc: Actor, a: Actor): "snitch" | "ticket" | "staff" | "player" | "referee" | null {
  const s = w.state, n = a.npc;
  if (a.dead || a.downUntil > s.tick) return null;
  if (snitchOf(w, a.id)) return "snitch";
  // (Footballers aren't for sale any more: owner, 5 Dec, "take out the things about bribing the teams".)
  if (a.fb) return null;
  if (a.off) return a.off.job === "referee" ? "referee" : null;
  if (!n) return null;
  if (isSecurity(a) && n.job !== "police") return "staff";
  if (n.job === "fan" && n.hasTicket && !n.shop && ![pc.hand, ...pc.pockets].some((id) => id && s.items[id]?.def === "ticket")) return "ticket";
  return null;
}

export function itemOptions(w: World, pc: Actor, it: Item): Option[] {
  const base = { actor: pc.id, item: it.id }, s0 = w.state;
  const out: Option[] = [];
  const add = (label: string, verb: string) => { if (possibleVerbs(w, base).includes(verb)) out.push({ label, priority: 1, action: { verb, ...base } }); };
  const def = defOf(it);
  // Only what it's for (affordances.ts): no holding, pocketing or eating a wig.
  if (it.def === "knife") { if (pc.hand !== it.id) add("Get the knife out", "hold"); else add("Put the knife away", "pocket"); }
  if (can(it, "wear") && it.loc.k !== "worn") add(def.slot ? "Put on" : "Wear", "wear");
  if (it.loc.k === "worn") add("Take off", "remove");
  if (can(it, "consume")) add(def.props.includes("food") ? "Eat" : "Drink", "consume");
  if (it.def === "powder" && nearPlant(w, pc)) out.unshift({ label: "Put it in a pipe", priority: 2, sheet: { kind: "pipe", who: pc.id } });
  else if (it.def === "powder" && possibleVerbs(w, { actor: pc.id }).includes("line")) out.unshift({ label: `Do a line (${it.uses ?? 4} left)`, priority: 1, action: { verb: "line", actor: pc.id } });
  // At an open pipe it goes in the pipe first (the scene asks how much).
  { const dz = it.def === "powder" && !nearPlant(w, pc) ? doseAsk(w, pc) : null; if (dz) out.unshift({ label: `Put some in the ${dz.pipe === "home" ? "HOME" : "VISITORS"} pipe`, priority: 2, action: { verb: "scheme", actor: pc.id, arg: dz.arg } }); }
  // Dropping is offered only where it does something (owner, 2 Dec): food on the floor brings the dog; a thing too
  // big for a pocket has to be put down somewhere.
  if (def.props.includes("food")) add("Drop it for the dog", "drop");
  else if (def.size !== "small" && it.loc.k === "hand") add("Put it down", "drop");
  // Food or drink he's carrying, and something to put in it on him too: lace it here, then hand it over, drop it or
  // leave it. (The pie's own tip says "Lace it"; only a pie on the floor could be. Audit, 4 Dec.)
  if (hasProp(it, "spikable") && !it.spiked && (it.loc.k === "hand" || it.loc.k === "pocket"))
    for (const sub of [pc.hand, ...pc.pockets]) {
      const si = sub ? s0.items[sub] : undefined, act = si ? { verb: "use", actor: pc.id, item: si.id, target: { k: "item" as const, id: it.id } } : null;
      if (si && act && hasProp(si, "substance") && possibleVerbs(w, act).includes("use")) out.push({ label: `Lace it with the ${lc(defOf(si).name)}`, priority: 1, action: act });
    }
  // The walkie, from the bag: call in a body near you, or send the stewards somewhere else.
  if (it.def === "radio" && it.loc.k !== "ground") {
    const cover = { verb: "radio", actor: pc.id, arg: "cover" }, decoy = { verb: "radio", actor: pc.id, arg: "decoy" };
    if (possibleVerbs(w, { actor: pc.id, arg: "cover" }).includes("radio")) out.unshift({ label: "Radio: \"I've had to deal with one\"", priority: 1, action: cover });
    if (possibleVerbs(w, { actor: pc.id, arg: "decoy" }).includes("radio")) out.unshift({ label: "Radio: \"Trouble, all units\"", priority: 1, action: decoy });
  }
  return out;
}

/** Who the throw button would aim at: the nearest person roughly in front, or the referee if seated. */
export function throwTarget(w: World, pc: Actor, pickedId: string | null): Actor | null {
  const s = w.state;
  if (pickedId && s.actors[pickedId]) {
    const a = s.actors[pickedId];
    if (Math.hypot(a.x - pc.x, a.y - pc.y) < 22 && !a.hiddenIn) return a;
  }
  let best: Actor | null = null, bestScore = 1e9;
  for (const id in s.actors) {
    const a = s.actors[id];
    if (a.id === pc.id || a.hiddenIn || (a.fb && a.fb.status !== "playing")) continue;
    if (a.seated && !a.fb) continue;
    const dx = a.x - pc.x, dy = a.y - pc.y, d = Math.hypot(dx, dy);
    if (d < 1.5 || d > 20) continue;
    const ang = Math.cos(Math.atan2(dy, dx) - pc.facing);
    if (!pc.seated && ang < 0.75) continue;
    const score = d * (pc.seated ? 1 : 2 - ang) - (a.off?.job === "referee" ? 6 : 0) - (a.fb && s.match?.ball.owner === a.id ? 4 : 0);
    if (score < bestScore) { bestScore = score; best = a; }
  }
  return best;
}

/** The HUD's "you shouldn't be here": the same judgement security makes (roles.ts), minus whoever's looking. */
export function looksOutOfPlace(w: World, pc: Actor): boolean {
  return outOfPlace(w, pc, areaAt(pc.x, pc.y)) > 0;
}

/** Where to throw so it arrives where a moving target will be. */
export function aimThrow(pc: Actor, t: Actor, hard = false): { dirX: number; dirY: number; dist: number; arg?: string } {
  let x = t.x, y = t.y;
  for (let i = 0; i < 3; i++) {
    const d = Math.hypot(x - pc.x, y - pc.y), flight = hard ? Math.max(0.16, Math.min(0.5, d / HARD_SPEED)) : Math.min(1, d / Math.max(4, d / 0.95) + 0.05);
    x = t.x + t.vx * flight * 0.9; y = t.y + t.vy * flight * 0.9;
  }
  return { dirX: x - pc.x, dirY: y - pc.y, dist: Math.hypot(x - pc.x, y - pc.y), ...(hard ? { arg: "hard" } : {}) };
}
