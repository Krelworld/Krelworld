// The first match is guided (owner, after his brother played it cold: "a touch more linear, while keeping the
// options"). One "Next" line under the objectives and an arrow at the edge of the screen, down the prime route,
// the two contraptions in the pub yard where the coach drops him: powder down England's pipe at the hydration
// plant, and a ball in the red machine beside it. Short of money, the fruit machine in the pub. Then the
// objectives' own line takes over (how to get in). Nothing is locked: anything else he does still works, and a
// step he has done another way (or can't afford) is passed. From the second match on, no guide.
import type { World } from "../core/world";
import type { Actor } from "../core/types";
import { schemeState } from "./schemes";
import { plantSpots } from "./scheme_special";
import { ballSpots, BALLS } from "./balls";
import { VENUE } from "./layout";

export interface Step { id: string; text: string; at: { x: number; y: number } | null }

const POWDER = 30;
const carries = (w: World, pc: Actor, f: (def: string) => boolean) => [pc.hand, ...pc.pockets].some((id) => !!id && !!w.state.items[id] && f(w.state.items[id].def));
const FRUIT = () => VENUE.furniture.find((f) => f.key === "fruitmachine" && f.room === "pub");

/** The step he's on, or null (not guided, done, or past the point where it helps: inside, or kicked off). */
export function nextStep(w: World): Step | null {
  const s = w.state, st = s.stadium!, m = s.match, pc = s.actors[st.pc];
  if (!st.flags.guided || !pc || !m || m.phase !== "pre" || st.admitted || st.custody || pc.heldBy || VENUE.inside(pc.x, pc.y)) return null;
  const fruit = FRUIT(), short = (n: number): Step | null => (!st.flags.fruitKicked && fruit ? { id: "fruit", text: `Short of the £${n}. Boot the fruit machine in the pub till it pays.`, at: { x: fruit.x, y: fruit.y + 1 } } : null);
  // 1. Powder down England's pipe.
  const sp = schemeState(w, "special")?.vars ?? {}, piped = !!sp.got_home;
  if (!piped) {
    if (carries(w, pc, (d) => d === "powder")) { const p = plantSpots(); return { id: "pipe", text: "Tip the powder down HOME HYDRATION, the England pipe in the yard.", at: p.atHome }; }
    if (pc.money >= POWDER) { const ricky = Object.values(s.actors).find((a) => a.npc?.shop === "dealer" && !a.dead); if (ricky) return { id: "powder", text: `Buy a bag of powder off Spliff Ricky, £${POWDER}.`, at: { x: ricky.x, y: ricky.y } }; }
    else { const f = short(POWDER); if (f) return f; }
  }
  // 2. A ball in the red machine: it goes into the ground by itself and onto the pitch at a restart.
  const b = st.balls, cheapest = Math.min(...BALLS.map((x) => x.price));
  const balled = (!!b && (b.hopper.length + b.transit.length + b.queue.length + (b.spent ?? 0)) > 0) || carries(w, pc, (d) => d.startsWith("ball_"));
  if (!balled) {
    if (pc.money >= cheapest) { const win = ballSpots().windows.find((x) => (BALLS.find((y) => y.kind === x.kind)?.price ?? 1e9) <= pc.money); if (win) return { id: "ball", text: "Buy a ball at the red machine by the pipes. It gets itself onto the pitch.", at: win.stand }; }
    else { const f = short(cheapest); if (f) return f; }
  }
  return null;
}
