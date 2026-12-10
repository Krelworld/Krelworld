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
import { ITEM_DEFS } from "../core/items";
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
import { areaAt, areaById, hasVat, SPOTS, VAT, VENUE } from "./layout";
import { balledUp, englandArmed, spiked, TICKET } from "./missions";
import { emptyGlass } from "./vat";
import { jobsOn, jobStep } from "./jobs";

/** A step: what the Next line says, where the arrow points, and (act) the words of the button that does it, which
 *  goes to the top of the big button whenever it is on offer (critic, 5 Dec: the line said hide, the button said
 *  Talk). */
export interface Step { id: string; text: string; at: { x: number; y: number } | null; act?: RegExp; short?: string; /** The story: what to do this minute, said plainly (the job's line is `text`). */ now?: string; /** The marker is on a person: it sits on his head, and follows him. */ who?: string }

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
const FRUIT = () => VENUE.furniture.find((f) => f.key === "fruitmachine" && f.room === "pub");
/** What a weapon costs at the Army & Navy, and what goes in Portugal's pipe for nothing (a glass of the pub's waste) or
 *  for £20 (Ricky's pills). */
const HAMMER = 14, PILLS = 20;
const WEAPONS = ["knife", "hammer", "wrench", "brick", "corner_flag", "bottle", "pint_glass", "chair", "pool_cue"];
/** Portugal's pipe takes anything that does them harm. */
const AWAY_OK = ["mdma", "pint_filth", "ronson_filth", "sleepy_syrup", "dodgy_electrolytes", "powder"];

/** The step he's on, or null (not guided, done, or past the point where it helps). Since 5 Dec (owner, the structural
 *  redesign) the route is the four things the game wants: both pipes, a crazy ball, a weapon for England, a seat. Each
 *  is skipped once done any way at all; short of money, the line says how to get it. Getting in comes before the seat. */
/** What the folded objectives strip says for each step: a few words, the arrow over his head does the rest. */
const SHORT: Record<string, string> = {
  fruit: "Get money: boot the fruit machine", money: "Get money: pick a pocket", ricky: "Buy off Spliff Ricky",
  number: "Ricky's number: pub bogs", ring: "Ring Spliff Ricky", pipe: "Powder in the HOME pipe",
  pipe2: "Something in the VISITORS pipe", vat: "Fill a glass at the waste vat", ball: "Buy a crazy ball",
  send: "Send England a weapon", hammer: "Buy England a hammer", turnstile: "Through a turnstile",
  del: "Buy a ticket off Del", ride: "Head down", lorry: "Hide in the beer lorry", bay: "Wait for the beer lorry", seat: "Find a seat",
};
export function nextStep(w: World): Step | null {
  // (The story of jobs has its own one marker: jobs.ts.)
  if (jobsOn(w)) return jobStep(w);
  const st = stepOf(w);
  return st ? { ...st, short: SHORT[st.id] ?? st.text } : null;
}
function stepOf(w: World): Step | null {
  const s = w.state, st = s.stadium!, m = s.match, pc = s.actors[st.pc];
  if (!st.flags.guided || !pc || !m || st.custody || pc.heldBy) return null;
  if (m.phase !== "pre") return null;
  const inside = !!st.admitted || VENUE.inside(pc.x, pc.y);
  const plant = plantSpots(), atPlant = { x: plant.cx, y: plant.y1 + 1.2 };
  // Short of money: the three ways (owner, 5 Dec: "pickpocketing (low risk), taking out people (high risk) or
  // miscellaneous achievements"), and the fruit machine first if it hasn't been booted, since it's in the pub.
  const broke = (n: number, what: string): Step => {
    const fruit = FRUIT(), short = n - pc.money;
    if (!inside && !st.flags.fruitKicked && fruit) return { id: "fruit", text: `£${short} short for ${what}. Boot the fruit machine in the pub, pick a pocket (low risk), or rob a man you've flattened (high risk).`, at: { x: fruit.x, y: fruit.y + 1 }, act: /fruit machine/i };
    return { id: "money", text: `£${short} short for ${what}. Pick a pocket (low risk), rob a man you've flattened (high risk), or a side job (menu).`, at: null };
  };
  const ricky = (what: string, n: number): Step => {
    const r = Object.values(s.actors).find((a) => a.npc?.shop === "dealer" && !a.dead && !a.heldBy);
    if (pc.money < n) return broke(n, what);
    if (r) return { id: "ricky", text: `Buy ${what} off Spliff Ricky${/£/.test(what) ? "" : `, £${n}`}.`, at: { x: r.x, y: r.y }, act: /^Buy from spliff/i };
    // (Ricky delivers: his number's on the wall of the pub bogs, and he comes when you ring.)
    if (!st.flags.contact_dealer) { const t = areaById("pub_toilet"); if (t) return { id: "number", text: `Spliff Ricky sells ${what}. His number's on the wall of the pub bogs.`, at: { x: t.x + t.w - 2.5, y: t.y + t.h - 1.2 } }; }
    return { id: "ring", text: `Ring Spliff Ricky on your phone for ${what}. He comes to you.`, at: null };
  };
  if (!inside) {
    // 1. Both pipes: England's on the powder (it's what makes them use a weapon), Portugal's on anything that hurts.
    const [home, away] = spiked(w);
    if (!home) {
      if (carries(w, pc, (d) => d === "powder")) return { id: "pipe", text: "Use the drinks machine: the powder in the HOME pipe, England's.", at: atPlant, act: /^Use the drinks machine/ };
      return ricky(!away && pc.money >= POWDER + PILLS ? `powder (£${POWDER}) for England and pills (£${PILLS}) for Portugal` : "powder for England", !away && pc.money >= POWDER + PILLS ? POWDER + PILLS : POWDER);
    }
    if (!away) {
      if (carries(w, pc, (d) => AWAY_OK.includes(d))) return { id: "pipe2", text: "Use the drinks machine: something in the VISITORS pipe, Portugal's.", at: atPlant, act: /^Use the drinks machine/ };
      if (hasVat() && emptyGlass(w, pc)) return { id: "vat", text: "Fill your glass at the pub's waste vat, round the side of the pub. Portugal can drink that.", at: { x: VAT.stand.x, y: VAT.stand.y }, act: /vat|Fill/i };
      return ricky("pills for Portugal", PILLS);
    }
    // 2. A crazy ball at the red machine.
    if (!balledUp(w)) {
      const cheap = BALLS.slice().sort((p, q) => p.price - q.price)[0], sp = ballSpots();
      const at = { x: (sp.vend.x0 + sp.vend.x1) / 2, y: sp.windows[0]?.stand.y ?? sp.vend.y1 + 0.8 };
      if (cheap && pc.money < cheap.price) return broke(cheap.price, "a crazy ball");
      if (cheap) return { id: "ball", text: "Use the ball machine: buy a crazy ball. It goes onto the pitch by itself at kick-off.", at, act: /^Use the ball machine/ };
    }
    // 3. A weapon for England, down their pipe.
    if (!englandArmed(w)) {
      const armId = [pc.hand, ...pc.pockets].find((id) => !!id && !!w.state.items[id] && WEAPONS.includes(w.state.items[id].def)), arm = armId ? w.state.items[armId] : undefined;
      if (arm) return { id: "send", text: `Use the drinks machine: send England your ${(arm.label ?? ITEM_DEFS[arm.def]?.name ?? "weapon").toLowerCase()} down their pipe. A weapon's a weapon.`, at: atPlant, act: /^Use the drinks machine/ };
      const sarge = Object.values(s.actors).find((a) => a.npc?.shop === "surplus" && !a.dead && !a.heldBy);
      if (pc.money < HAMMER) return broke(HAMMER, "a hammer");
      if (sarge) return { id: "hammer", text: `Buy England a hammer at the Army & Navy, £${HAMMER}. Or take one off somebody.`, at: { x: sarge.x, y: sarge.y }, act: /^Buy from (sarge|army)/i };
    }
  }
  // 4. In, and sat down. (Sat down, the view skips to kick-off on a guided play.)
  if (inside) return pc.seated || pc.hiddenIn ? null : seatStep(pc);
  if (carries(w, pc, (d) => d === "ticket")) {
    const t = SPOTS.turnstiles.slice().sort((p, q) => Math.hypot(p.x - pc.x, p.y - pc.y) - Math.hypot(q.x - pc.x, q.y - pc.y))[0];
    if (t) return { id: "turnstile", text: "Ticket in your pocket. Through a turnstile, then find a seat.", at: { x: t.x, y: t.y + 1.5 }, act: /^Go through the turnstile|^Show your ticket/ };
  }
  if (pc.money >= TICKET) { const del = Object.values(s.actors).find((a) => a.npc?.shop === "tout" && !a.dead && !a.heldBy); if (del) return { id: "del", text: `Buy a ticket off Dodgy Del, £${TICKET}.`, at: { x: del.x, y: del.y }, act: /^Buy from (dodgy )?del/i }; }
  const v = Object.values(st.vehicles ?? {}).find((x) => !!x.cargo && s.items[x.cargo]?.def === "lorry_cargo"), lorry = v ? s.items[v.cargo!] : undefined;
  if (lorry && pc.hiddenIn === lorry.id) return { id: "ride", text: "Keep your head down. Climb out once it's stopped inside the ground.", at: null };
  // (The lorry goes back and forth: catch it loading in the yard, not chasing it up the road.)
  if (v && lorry?.loc.k === "ground") {
    const bay = VENUE.delivery.loadDoor, loading = v.state === "loading" && Math.hypot(lorry.loc.x - bay.x, lorry.loc.y - bay.y) < 12;
    return loading
      ? { id: "lorry", text: `No ticket? Hide in the back of the beer lorry: it drives into the ground.`, at: { x: lorry.loc.x, y: lorry.loc.y }, act: /^Hide in the back/ }
      : { id: "bay", text: `No ticket? Wait in the yard for the beer lorry and hide in the back: it drives into the ground.`, at: { x: bay.x, y: bay.y + 1.5 } };
  }
  return broke(TICKET, "a ticket");
}

/** In and not sat down: the nearest seat with a view (the stands either side of halfway). */
function seatStep(pc: Actor): Step {
  const spots = [{ x: -3, y: 30.6 }, { x: 3, y: -31 }, { x: -20, y: 30.6 }, { x: 20, y: -31 }].filter((p) => areaAt(p.x, p.y).seats);
  const at = spots.sort((p, q) => Math.hypot(p.x - pc.x, p.y - pc.y) - Math.hypot(q.x - pc.x, q.y - pc.y))[0] ?? null;
  return { id: "seat", text: "You're in. Find a seat in the stand and sit down: the match is on its way.", at, act: /^Sit down/ };
}
