// The first match is guided (owner, after his brother played it cold: "a touch more linear, while keeping the
// options"). One "Next" line under the objectives and an arrow at the edge of the screen, down the prime route,
// the two contraptions in the pub yard where the coach drops him: powder down England's pipe at the hydration
// plant, and a ball in the red machine beside it. Short of money, the fruit machine in the pub. Then the
// objectives' own line takes over (how to get in). Nothing is locked: anything else he does still works, and a
// step he has done another way (or can't afford) is passed. From the second match on, no guide.
import type { World } from "../core/world";
import type { Actor } from "../core/types";
import { schemeState } from "./schemes";
import { pipesKnown, plantSpots } from "./scheme_special";
import { ballSpots, BALLS } from "./balls";
import { areaById, SPOTS, VENUE } from "./layout";
import { TICKET } from "./missions";

export interface Step { id: string; text: string; at: { x: number; y: number } | null }

const POWDER = 30;
const carries = (w: World, pc: Actor, f: (def: string) => boolean) => [pc.hand, ...pc.pockets].some((id) => !!id && !!w.state.items[id] && f(w.state.items[id].def));
const CHEAPEST = () => Math.min(...BALLS.map((x) => x.price));
const balledUp = (w: World, pc: Actor) => { const b = w.state.stadium!.balls; return (!!b && (b.hopper.length + b.transit.length + b.queue.length + (b.spent ?? 0)) > 0) || carries(w, pc, (d) => d.startsWith("ball_")); };
const FRUIT = () => VENUE.furniture.find((f) => f.key === "fruitmachine" && f.room === "pub");

/** The step he's on, or null (not guided, done, or past the point where it helps: inside, or kicked off). */
export function nextStep(w: World): Step | null {
  const s = w.state, st = s.stadium!, m = s.match, pc = s.actors[st.pc];
  if (!st.flags.guided || !pc || !m || m.phase !== "pre" || st.admitted || st.custody || pc.heldBy || VENUE.inside(pc.x, pc.y)) return null;
  const fruit = FRUIT(), short = (n: number, what = ""): Step | null => (!st.flags.fruitKicked && fruit ? { id: "fruit", text: `Short of the £${n}${what ? " " + what : ""}. Boot the fruit machine in the pub till it pays.`, at: { x: fruit.x, y: fruit.y + 1 } } : null);
  // 1. Powder down England's pipe.
  const sp = schemeState(w, "special")?.vars ?? {}, piped = !!sp.got_home;
  if (!piped) {
    if (carries(w, pc, (d) => d === "powder")) {
      // (Still in the pub and short for a ball: the fruit machine's on the way out, and the pipe and the ball
      // machine stand side by side in the yard.)
      if (!balledUp(w, pc) && pc.money < CHEAPEST()) { const f = short(CHEAPEST(), "for a ball"); if (f) return f; }
      // (The pipe takes nothing till he's had a look where it goes: that's the big button there.)
      return pipesKnown(w)
        ? { id: "pipe", text: "Put the powder in the HOME pipe: England's drinks.", at: plantSpots().atHome }
        : { id: "look", text: "Look at the pipes in the yard. The HOME one goes to England's drinks.", at: plantSpots().atHome };
    }
    if (pc.money >= POWDER) {
      const ricky = Object.values(s.actors).find((a) => a.npc?.shop === "dealer" && !a.dead && !a.heldBy);
      if (ricky) return { id: "powder", text: `Buy a bag of powder off Spliff Ricky, £${POWDER}.`, at: { x: ricky.x, y: ricky.y } };
      // (Ricky delivers: his number's on the wall of the pub bogs, and he comes when you ring.)
      if (!st.flags.contact_dealer) { const t = areaById("pub_toilet"); if (t) return { id: "number", text: "Spliff Ricky sells powder. His number's on the wall of the pub bogs.", at: { x: t.x + t.w - 2.5, y: t.y + t.h - 1.2 } }; }
      else return { id: "ring", text: "Ring Spliff Ricky on your phone. He comes to you.", at: null };
    } else { const f = short(POWDER); if (f) return f; }
  }
  // 2. A ball in the red machine: it goes into the ground by itself and onto the pitch at a restart.
  const cheapest = CHEAPEST();
  if (!balledUp(w, pc)) {
    if (pc.money >= cheapest) { const win = ballSpots().windows.find((x) => (BALLS.find((y) => y.kind === x.kind)?.price ?? 1e9) <= pc.money); if (win) return { id: "ball", text: "Buy a ball at the red machine by the pipes. It gets itself onto the pitch.", at: win.stand }; }
    else { const f = short(cheapest); if (f) return f; }
  }
  // 3. In: a ticket through any turnstile, a ticket off Del, or (skint, as he will be by now) the back of the beer lorry.
  if (carries(w, pc, (d) => d === "ticket")) {
    const t = SPOTS.turnstiles.slice().sort((p, q) => Math.hypot(p.x - pc.x, p.y - pc.y) - Math.hypot(q.x - pc.x, q.y - pc.y))[0];
    if (t) return { id: "turnstile", text: "Ticket in your pocket. Through a turnstile.", at: { x: t.x, y: t.y + 1.5 } };
  }
  if (pc.money >= TICKET) { const del = Object.values(s.actors).find((a) => a.npc?.shop === "tout" && !a.dead && !a.heldBy); if (del) return { id: "del", text: `Buy a ticket off Dodgy Del, £${TICKET}.`, at: { x: del.x, y: del.y } }; }
  const lorry = Object.values(st.vehicles ?? {}).map((v) => (v.cargo ? s.items[v.cargo] : undefined)).find((it) => it?.def === "lorry_cargo" && it.loc.k === "ground");
  if (lorry && pc.hiddenIn === lorry.id) return { id: "ride", text: "Keep your head down. Climb out once it's stopped inside the ground.", at: null };
  if (lorry && lorry.loc.k === "ground") return { id: "lorry", text: `Short of the £${TICKET} for a ticket. Hide in the back of the beer lorry: it drives into the ground.`, at: { x: lorry.loc.x, y: lorry.loc.y } };
  return null;
}
