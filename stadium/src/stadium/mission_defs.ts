// The preparations (WP2): the authored opportunities the pause menu's summary can show once Grozz has
// started one himself. The engine is missions.ts; the schemes underneath are the scheme_*.ts files. Nothing
// here does anything to the world: every step only reads it, so however a thing came to be true, it counts.
//
// Rules these are written to:
//   - the first step is something he'd only do on purpose (it's what puts the thing in his summary);
//   - a step says what to press in the words on the button that does it;
//   - getting in is not a preparation: it's the first of the two objectives (missions.ts, objectives()).
import type { World } from "../core/world";
import type { Actor, Item } from "../core/types";
import { PACE, SPOTS } from "./layout";
import { defineMission } from "./missions";
import { schemeState } from "./schemes";
import { teachReferee } from "./scheme_referee";
import { teachTwelfth } from "./scheme_twelfth";

type P = { x: number; y: number };
const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
const stOf = (w: World) => w.state.stadium!;
const pcOf = (w: World): Actor => w.state.actors[stOf(w).pc];
const carried = (w: World, a: Actor): Item[] => [a.hand, ...a.pockets].filter((x): x is string => !!x).map((id) => w.state.items[id]).filter(Boolean);
const holds = (w: World, def: string) => carried(w, pcOf(w)).find((i) => i.def === def);
const lying = (w: World, f: (i: Item) => boolean): Item[] => Object.values(w.state.items).filter((i) => i.loc.k === "ground" && f(i));
const inPlay = (w: World) => ["live", "restart", "goal_pause"].includes(w.state.match!.phase);
const finished = (w: World) => w.state.match!.phase === "finished" || w.state.match!.phase === "shootout";
const fullTime = (w: World) => (finished(w) ? "It's full time." : null);
/** He's got as far as step n (counting from nought): the moment to tell him what he'd otherwise overhear. */
const reached = (w: World, id: string, n: number) => (stOf(w).missions?.stage[id] ?? 0) >= n;

/** What he's got ON (a kit over his arm makes him look the part to a steward, and nobody else). */
const wearing = (w: World, def: string) => { const o = pcOf(w).worn.outer; return !!o && w.state.items[o]?.def === def; };
const side = (w: World): 0 | 1 | null => (wearing(w, "kit_eng") ? 0 : wearing(w, "kit_opp") ? 1 : null);

const referee = (w: World) => w.state.actors[w.state.match!.officials.referee];
const fourth = (w: World) => w.state.actors[w.state.match!.officials.fourth];
const up = (w: World, a: Actor | undefined): a is Actor => !!a && !a.dead && a.downUntil <= w.state.tick && !a.hiddenIn && a.fb?.status !== "gone" && !a.off?.incapacitated;
const OWN_WHISTLE = "The referee's own whistle";
const ownWhistle = (w: World) => lying(w, (i) => i.def === "whistle" && i.label === OWN_WHISTLE && i.loc.k === "ground" && dist(i.loc, SPOTS.refRoom) < 8)[0];
const urn = (w: World) => lying(w, (i) => i.def === "tea_urn")[0];

export function installMissionDefs(): void {
  defineMission({
    id: "referee", scheme: "referee", title: "Whistleblower",
    buys: "You referee the match. England get penalties on demand, till they rumble you.",
    hits: "ref", lands: "at kick-off, when you walk on",
    on: () => PACE.calm,
    stages: [
      { text: "Put on the referee's kit, in his room backstage",
        done: (w) => wearing(w, "ref_kit") },
      { text: "Pick up the referee's whistle, on the bench by the urn",
        done: (w) => !!holds(w, "whistle") },
      { text: "Get the real referee out of it",
        done: (w, sc) => {
          if (reached(w, "referee", 2)) teachReferee(w, "tea", "alone", "owes", "fourth");
          const r = referee(w), b = schemeState(w, "bribe")?.vars;
          return !!sc?.variant || !!sc?.vars.nicked || !up(w, r) || r.off!.strictness >= 1 || !!stOf(w).dosed[r.id] || !!urn(w)?.spiked
            || (!!holds(w, "whistle") && !ownWhistle(w)) || !!(sc?.vars.paid || b?.fourthPaid);
        } },
      { text: "Wait in the tunnel. At kick-off, walk on",
        // (Not the instant it's counted: once the players have turned to look, and his word's being taken.)
        done: (_w, sc) => !!sc?.vars.stands },
      { text: "Award England a penalty",
        done: (w) => (stOf(w).flags.impostorRulings ?? 0) >= 1 },
    ],
    over: (_w, sc) => !!sc?.done && ["two", "peep", "fatman"].includes(sc.variant ?? ""),
    dead: (w) => fullTime(w),
  });

  defineMission({
    id: "twelfth", scheme: "twelfth", title: "Twelfth Man",
    buys: "England play with twelve till somebody counts. Counted cold, it's a free kick against them.",
    hits: "us", lands: "when you walk on",
    on: () => PACE.calm,
    stages: [
      { text: "Put on the England playing kit, from their dressing room",
        done: (w) => {
          if (side(w) === 0) teachTwelfth(w, "kit", "count", "spare");
          return side(w) === 0;
        } },
      { text: "At kick-off, break the glass on a fire alarm",
        // Nobody counts heads while the bell's going. (Nor if he's been paid, or filmed: then this is done already.)
        done: (w, sc) => !!sc?.variant || (inPlay(w) && (!!sc?.met.blind || (sc?.met.kit === "eng" && !!sc.met.gap))) },
      { text: "Walk on while nobody's counting",
        done: (_w, sc) => ["eleven", "twelve"].includes(sc?.variant ?? "") },
    ],
    over: (_w, sc) => !!sc?.variant && (sc.variant === "counted" || sc.vars.team === 1),
    dead: (w) => fullTime(w),
  });

  // A RANDOM DRUGS TEST. The gear, a man on the team sheet to carry it, and a copper with a name.
  defineMission({
    id: "drugs", scheme: "drugs", title: "A Random Drugs Test",
    buys: "Their number ten's led off in his boots. Put it on the wrong man and it's one of ours.",
    hits: "them", lands: "when the copper searches him",
    on: () => PACE.calm,
    stages: [
      { text: "Zip the gear into the boot bag by their coach",
        done: (_w, sc) => !!sc?.met.on || !!sc?.vars.placed },
      { text: "Tip off a copper about whose bag it is",
        done: (_w, sc) => !!sc?.met.told || !!sc?.variant },
      { text: "Watch him get his pockets turned out",
        done: (_w, sc) => !!sc?.variant },
    ],
    over: (_w, sc) => !!sc?.done,
    dead: (w) => fullTime(w),
  });

  // A WORD IN HIS EAR. Three men at every match are for sale. The cheapest is inside, and twenty quid.
  const bribeVars = (w: World) => schemeState(w, "bribe")?.vars ?? {};
  defineMission({
    id: "fourth", scheme: "bribe", title: "The Man with the Board",
    buys: "The fourth official stops counting heads, and backs whichever referee paid him.",
    hits: "ref", lands: "at the first restart",
    on: () => PACE.calm,
    stages: [
      { text: "Slip the fourth official a note (£20), nobody listening",
        done: (w) => !!bribeVars(w).fourthPaid },
    ],
    dead: (w) => fullTime(w) ?? (!up(w, fourth(w)) && !bribeVars(w).fourthPaid ? "He's in no state to take it." : null),
  });
  defineMission({
    id: "bribe", scheme: "bribe", title: "A Quiet Word",
    buys: "Their keeper's looking at his watch for the first shot on his goal.",
    hits: "them", lands: "at the first shot on their goal",
    on: () => PACE.calm,
    stages: [
      { text: "Offer their keeper a hundred when he's on his own",
        done: (w) => !!bribeVars(w).keeperPaid },
    ],
    dead: (w) => fullTime(w) ?? (inPlay(w) && !bribeVars(w).keeperPaid ? "He's on the pitch now. Too late for a word." : null),
  });
}
