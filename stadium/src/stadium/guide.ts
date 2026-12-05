// The first match is guided (owner, after his brother played it cold: "a touch more linear, while keeping the
// options"). One "Next" line under the objectives and an arrow at the edge of the screen, down the prime route,
// the two contraptions in the pub yard where the coach drops him: powder down England's pipe at the hydration
// plant, and a ball in the red machine beside it. Short of money, the fruit machine in the pub. Then the
// objectives' own line takes over (how to get in). Nothing is locked: anything else he does still works, and a
// step he has done another way (or can't afford) is passed.
//
// From the second play on (the view counts plays on the phone), Kev asks on the coach how he's doing it: a card with
// three plans and "I'll wing it" (owner's plan, 5 Dec). The plan picks the route; winging it, no guide at all:
//   1 PILLS  powder off Ricky, down England's pipe; a ball in the machine; in.
//   2 BENT   ring the referee and bung him; in.
//   3 KIT    a frock from the charity shop; in; round to the Main Stand by the tunnel; chat the referee up; take
//            him from behind in his room while he counts (lure.ts); his kit.
import type { World } from "../core/world";
import { appearance } from "../core/identity";
import { registerVerb } from "../core/verbs";
import { incapacitated } from "./combat";
import { counting, lured } from "./lure";
import { REF_TIERS } from "./phone";
import { inDrag } from "./roles";
import type { Actor } from "../core/types";
import { schemeState } from "./schemes";
import { pipesKnown, plantSpots } from "./scheme_special";
import { ballSpots, BALLS } from "./balls";
import { areaAt, areaById, SPOTS, VENUE } from "./layout";
import { TICKET } from "./missions";

/** A step: what the Next line says, where the arrow points, and (act) the words of the button that does it, which
 *  goes to the top of the big button whenever it is on offer (critic, 5 Dec: the line said hide, the button said
 *  Talk). */
export interface Step { id: string; text: string; at: { x: number; y: number } | null; act?: RegExp }

const POWDER = 30, FROCK = 15;

/** Kev's card (the view shows it from the second play on). id 0 is winging it: no guide. */
export const PLANS = [
  { id: 1, label: "Charlie in our pipe", line: "Powder off Spliff Ricky, down England's pipe. Our lads run through walls." },
  { id: 2, label: "Bung the ref", line: "Ring him and pay him. The more you pay, the further he goes." },
  { id: 3, label: "Be the ref", line: "Frock on, chat him up, do him in his room, wear his kit." },
  { id: 0, label: "I'll wing it", line: "No plan. It's all still out there." },
] as const;

export function installGuide(): void {
  registerVerb("plan", {
    check: (_w, act) => (PLANS.some((p) => String(p.id) === act.arg) ? null : "no such plan"),
    perform: (w, act) => { const st = w.state.stadium!, id = Number(act.arg); st.flags.plan = id; st.flags.guided = id ? 1 : 0; w.bus.emit({ type: "plan_picked", t: w.state.tick, plan: id }); },
  });
}
const carries = (w: World, pc: Actor, f: (def: string) => boolean) => [pc.hand, ...pc.pockets].some((id) => !!id && !!w.state.items[id] && f(w.state.items[id].def));
const balledUp = (w: World, pc: Actor) => { const b = w.state.stadium!.balls; return (!!b && (b.hopper.length + b.transit.length + b.queue.length + (b.spent ?? 0)) > 0) || carries(w, pc, (d) => d.startsWith("ball_")); };
const FRUIT = () => VENUE.furniture.find((f) => f.key === "fruitmachine" && f.room === "pub");

/** The step he's on, or null (not guided, done, or past the point where it helps: inside, or kicked off). */
export function nextStep(w: World): Step | null {
  const s = w.state, st = s.stadium!, m = s.match, pc = s.actors[st.pc];
  if (!st.flags.guided || !pc || !m || st.custody || pc.heldBy) return null;
  const plan = st.flags.plan ?? 1;
  if (plan === 3) { const k = kitInside(w, pc); if (k !== undefined) return k; }
  if (m.phase !== "pre") return null;
  // In: to a seat, where the match is (critic, 5 Dec: he stood in the loading yard and watched a wall for the whole
  // match). Sat down, the view skips to kick-off on a guided play.
  if (st.admitted || VENUE.inside(pc.x, pc.y)) return pc.seated || pc.hiddenIn ? null : seatStep(pc);
  const fruit = FRUIT(), short = (n: number, what = ""): Step | null => (!st.flags.fruitKicked && fruit ? { id: "fruit", text: `Short of the £${n}${what ? " " + what : ""}. Boot the fruit machine in the pub till it pays.`, at: { x: fruit.x, y: fruit.y + 1 }, act: /fruit machine/i } : null);
  // BENT: a bung, on the phone. KIT: a frock, on.
  if (plan === 2) {
    const ref = s.actors[m.officials.referee];
    if (ref && !ref.dead && ref.off?.bent?.team !== 0) {
      if (pc.money >= REF_TIERS[0].price) return { id: "bung", text: `Ring the ref on your phone and bung him. £${REF_TIERS[0].price} buys every close call; more goes further.`, at: null };
      const f = short(REF_TIERS[0].price, "for the ref"); if (f) return f;
    }
  }
  if (plan === 3 && !inDrag(w, pc)) {
    const held = pc.hand ? s.items[pc.hand] : undefined;
    if (held?.def === "dress" || held?.def === "long_wig") return { id: "wear", text: "Put the frock on. The referee likes a big girl.", at: null, act: /^Put on the/ };
    if (carries(w, pc, (d) => d === "dress" || d === "long_wig")) return { id: "wear", text: "Put the frock on: it's in your bag. The referee likes a big girl.", at: null };
    if (pc.money >= FROCK) { const rose = Object.values(s.actors).find((a) => a.npc?.shop === "charity" && !a.dead); if (rose) return { id: "frock", text: `Buy a frock at Second Hand Rose, £${FROCK}. The referee likes a big girl.`, at: { x: rose.x, y: rose.y }, act: /^Buy from second hand rose/i }; }
    else { const f = short(FROCK, "for a frock"); if (f) return f; }
  }
  // (For a ticket, before the long walk: the fruit machine, if it's not been booted.)
  if (plan !== 1 && pc.money < TICKET && !carries(w, pc, (d) => d === "ticket")) { const f = short(TICKET, "for a ticket"); if (f) return f; }
  // 1. Powder down England's pipe.
  const sp = schemeState(w, "special")?.vars ?? {}, piped = !!sp.got_home || plan !== 1;
  if (!piped) {
    if (carries(w, pc, (d) => d === "powder")) {
      // (Still in the pub and short for a ticket: the fruit machine's on the way out. Not a ball first: the money
      // went on one that did nothing for England and he rode in a lorry for want of a ticket. Critic, 5 Dec.)
      if (pc.money < TICKET && !carries(w, pc, (d) => d === "ticket")) { const f = short(TICKET, "for a ticket"); if (f) return f; }
      // (The pipe takes nothing till he's had a look where it goes: that's the big button there.)
      return pipesKnown(w)
        ? { id: "pipe", text: "Put the powder in the HOME pipe: England's drinks.", at: plantSpots().atHome, act: /Put in HOME/ }
        : { id: "look", text: "Look at the pipes in the yard. The HOME one goes to England's drinks.", at: plantSpots().atHome, act: /Look at the pipes/ };
    }
    if (pc.money >= POWDER) {
      const ricky = Object.values(s.actors).find((a) => a.npc?.shop === "dealer" && !a.dead && !a.heldBy);
      if (ricky) return { id: "powder", text: `Buy a bag of powder off Spliff Ricky, £${POWDER}.`, at: { x: ricky.x, y: ricky.y }, act: /^Buy from spliff/i };
      // (Ricky delivers: his number's on the wall of the pub bogs, and he comes when you ring.)
      if (!st.flags.contact_dealer) { const t = areaById("pub_toilet"); if (t) return { id: "number", text: "Spliff Ricky sells powder. His number's on the wall of the pub bogs.", at: { x: t.x + t.w - 2.5, y: t.y + t.h - 1.2 } }; }
      else return { id: "ring", text: "Ring Spliff Ricky on your phone. He comes to you.", at: null };
    } else { const f = short(POWDER); if (f) return f; }
  }
  // 3. In: a ticket through any turnstile, a ticket off Del, or (skint, as he will be by now) the back of the beer lorry.
  if (carries(w, pc, (d) => d === "ticket")) {
    // (A ball in the red machine by the pipes, if there's the money for one that does England some good: it goes into
    // the ground by itself. The decoy only ever gave Portugal a goal that was ruled out. Critic, 5 Dec.)
    if (plan === 1 && !balledUp(w, pc)) {
      const good = BALLS.filter((x) => !x.second || x.kind === "chocolate").filter((x) => x.price <= pc.money).sort((p, q) => q.price - p.price)[0];
      const win = good && ballSpots().windows.find((x) => x.kind === good.kind);
      if (good && win) return { id: "ball", text: `Buy the ${good.name} ball at the red machine by the pipes, £${good.price}. It gets itself onto the pitch.`, at: win.stand, act: new RegExp(`^Buy ${good.name} ball`) };
    }
    const t = SPOTS.turnstiles.slice().sort((p, q) => Math.hypot(p.x - pc.x, p.y - pc.y) - Math.hypot(q.x - pc.x, q.y - pc.y))[0];
    if (t) return { id: "turnstile", text: "Ticket in your pocket. Through a turnstile.", at: { x: t.x, y: t.y + 1.5 }, act: /^Go through the turnstile|^Show your ticket/ };
  }
  if (pc.money >= TICKET) { const del = Object.values(s.actors).find((a) => a.npc?.shop === "tout" && !a.dead && !a.heldBy); if (del) return { id: "del", text: `Buy a ticket off Dodgy Del, £${TICKET}.`, at: { x: del.x, y: del.y }, act: /^Buy from (dodgy )?del/i }; }
  const v = Object.values(st.vehicles ?? {}).find((x) => !!x.cargo && s.items[x.cargo]?.def === "lorry_cargo"), lorry = v ? s.items[v.cargo!] : undefined;
  if (lorry && pc.hiddenIn === lorry.id) return { id: "ride", text: "Keep your head down. Climb out once it's stopped inside the ground.", at: null };
  // (The lorry goes back and forth: catch it loading in the yard, not chasing it up the road.)
  if (v && lorry?.loc.k === "ground") {
    const bay = VENUE.delivery.loadDoor, loading = v.state === "loading" && Math.hypot(lorry.loc.x - bay.x, lorry.loc.y - bay.y) < 12;
    return loading
      ? { id: "lorry", text: `Short of the £${TICKET} for a ticket. Hide in the back of the beer lorry: it drives into the ground.`, at: { x: lorry.loc.x, y: lorry.loc.y }, act: /^Hide in the back/ }
      : { id: "bay", text: `Short of the £${TICKET} for a ticket. Wait in the yard for the beer lorry, and hide in the back: it drives into the ground.`, at: { x: bay.x, y: bay.y + 1.5 } };
  }
  return null;
}

/** In and not sat down: the nearest seat with a view (the stands either side of halfway). */
function seatStep(pc: Actor): Step {
  const spots = [{ x: -3, y: 30.6 }, { x: 3, y: -31 }, { x: -20, y: 30.6 }, { x: 20, y: -31 }].filter((p) => areaAt(p.x, p.y).seats);
  const at = spots.sort((p, q) => Math.hypot(p.x - pc.x, p.y - pc.y) - Math.hypot(q.x - pc.x, q.y - pc.y))[0] ?? null;
  return { id: "seat", text: "You're in. Find a seat in the stand and sit down: the match is on its way.", at, act: /^Sit down/ };
}

/** BE THE REF, once he's in (or undefined: not this plan's business yet). Round the concourse to the Main Stand by the
 *  tunnel, never across the pitch; the chat-up; on his arm to his room; the count; the kit. */
function kitInside(w: World, pc: Actor): Step | null | undefined {
  const s = w.state, st = s.stadium!, m = s.match!;
  const ref = s.actors[st.lure?.ref ?? m.officials.referee];
  if (appearance(s, pc).role === "referee") return null;
  if (ref && incapacitated(w, ref) && st.lure?.ref === ref.id) return { id: "kit", text: "Take his kit. You're the referee now.", at: { x: ref.x, y: ref.y }, act: /^Become |^Put on .*'s / };
  if (!VENUE.inside(pc.x, pc.y) || !inDrag(w, pc) || (m.phase !== "pre" && m.phase !== "break")) return undefined;
  if (!ref || ref.dead) return null;
  if (counting(w, ref)) return { id: "count", text: "He's counting to ten. Take him from behind.", at: { x: ref.x, y: ref.y }, act: /^Stab the referee/ };
  if (lured(w, ref)) return { id: "arm", text: "Go with him. On his arm, nobody stops you.", at: { x: ref.x, y: ref.y } };
  if (st.lure) return null;
  const by = { x: SPOTS.tunnelTop.x + 3.6, y: SPOTS.tunnelTop.y - 1.5 }, here = areaAt(pc.x, pc.y).id;
  if (here === "stand_n" && Math.hypot(pc.x - by.x, pc.y - by.y) < 8) {
    const near = Math.hypot(ref.x - SPOTS.tunnelTop.x, ref.y - SPOTS.tunnelTop.y) < 6;
    return near ? { id: "chat", text: "Chat up the referee. He likes a big girl.", at: { x: ref.x, y: ref.y }, act: /^Chat up/ }
      : { id: "wait", text: "Wait here by the tunnel. The referee comes out before kick-off.", at: null };
  }
  // (Round, not across: the pitch is the stewards'.)
  const side = pc.x < 0 ? -1 : 1, text = `Round the ${side < 0 ? "West" : "East"} concourse to the Main Stand, by the tunnel.`;
  if (here === "stand_n" || here === "corner_ne" || here === "corner_nw") return { id: "round", text, at: by };
  if (pc.y < -27 || Math.abs(pc.x) > 50) return { id: "round", text, at: { x: side * 45, y: -32 } };
  return { id: "round", text, at: { x: side * 53, y: 30 } };
}
