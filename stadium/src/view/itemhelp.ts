// What a thing is for, said once when you first pick it up (Hitman's item card, in Grozz's words), and
// where it would work round here: while it's in your hand, those places light up. Read-only views of the
// sim; nothing here changes the world.
import type { World } from "../core/world";
import type { Actor, Item } from "../core/types";
import { hasProp } from "../core/items";
import { SPOTS, VENUE } from "../stadium/layout";
import { windows } from "../stadium/missiles";
import { roofs } from "../stadium/roofs";
import { itemAt } from "./guide";
import { specialTargets } from "../stadium/scheme_special";
import { ballTargets } from "../stadium/balls";

const WEAR = "Wear it (Bag). They won't know your face.";
export const ITEM_TIPS: Record<string, string> = {
  pint: "Drink it, chuck it, or slip something in it first.",
  pie: "Eat it. Lace it. Or drop it by a steward and let Ronson go and get it.",
  knife: "Tyres. Throats. And a dead man's face: cut it off, wear it, and you're him.",
  whistle: "Blow it on the pitch and see who listens.",
  ticket: "Show it at the turnstiles. The honest way in.",
  bicycle: "Faster than walking. Leave it and anyone can have it.",
  wallet: "Somebody's. Lionel at Cash Kings gives a few quid for it.",
  laxative: "In a drink, a pie, or the ref's tea. Then wait.",
  powder: "Slip it in someone's pocket, then grass them up to a copper.",
  radio: "Talk like a steward. Send them all the wrong way.",
  brick: "Through a window. Or someone's head.",
  fart_can: "Set it off in a crowd and watch them scatter.",
  rifle: "Get up high, then look through the scope.",
  burner: "Untraceable calls: Ricky, Brendan, 999, the wife.",
  staff_pass: "Keep it on you. The staff door lets you through.",
  kit_card: "Keep it on you. It swipes you through the players' door.",
  press_pass: "Flash it: the press get in anywhere.",
  hivis: "Wear it. Nobody stops a man in hi-vis. Except other stewards: they know it's not a steward's face.",
  hammer: "Hit things. Or do their bus.",
  flare: "Smoke. Cover to slip through, or just chaos.",
  wrench: "Prises open the pub's cellar hatch. There's a drain down there.",
  boot_bag: "His boots. Hide them, bin them, pawn them. See how he plays without.",
  match_ball: "The actual match ball. A souvenir, or worth a few quid to Lionel.",
  bottle: "Hit someone with it, or throw it.", pint_glass: "Hit someone with it, or throw it.", chair: "Hit someone with it.",
  pool_cue: "Hit someone with it. Long reach.", corner_flag: "Hit someone with it.",
  parachute: "Off the top of the stand, onto the pitch.",
  censored_bar: "For the detector at the final. Don't ask.",
  police_uniform: "Wear it. You're the law now. A dead copper's face on top and real ones stop asking.", police_hat: "Wear it with the uniform.",
  ref_kit: "Wear it, then walk onto the pitch like you own it. With the referee's own face on, you are him.",
  kit_eng: "Wear it and walk out with the team.", kit_opp: "Wear it and walk out with the team.",
  mascot_suit: "Wear it. Nobody checks inside the lion.",
  dress: "Wear it. A different kind of attention.", long_wig: "Wear it. A different kind of attention.",
  mask: WEAR, balaclava: WEAR, sunglasses: WEAR, flat_cap: WEAR, wig: WEAR, moustache: WEAR, tracksuit: WEAR, chef_whites: WEAR, overalls: WEAR,
  shirt_eng: "Wear it. One of the lads.", shirt_opp: "Wear it. Blend in with their lot.", shirt_por: "Wear it. Blend in with their lot.",
  face: "Grim. Somebody's face, for the scanners.", hands: "Grim. Somebody's hands.",
  rocket_tonic: "Fizzy and furious. It goes in a pipe.",
  sleepy_syrup: "One spoonful and goodnight. It goes in a pipe.",
  dodgy_electrolytes: "Best before 1991. It goes in a pipe.",
  ronson_filth: "Ronson's. Still warm. The machine takes anything.",
  // (The balls say what the machine's buttons say.)
  ball_exploding: "Goes off at its first kick. Whoever kicks it goes with it.",
  ball_magnetic: "Kicked, it flies to the magnet. The magnet comes with it.",
  magnet: "The magnetic ball flies to it, wherever it's lying.",
};
/** The things that open a way into the ground, or a way of getting at the match (owner, 3 Dec: "if you start any of
 *  those ways" there is a chime and something to press). Not the things that are only for hitting people with. */
export const WAY_ITEMS = new Set(["ticket", "wrench", "kit_card", "staff_pass", "press_pass", "hivis", "police_uniform", "ref_kit", "kit_eng", "kit_opp",
  "mascot_suit", "parachute", "knife", "face", "whistle", "laxative", "powder", "radio", "rifle", "hammer", "flare", "fart_can", "boot_bag", "burner",
  "rocket_tonic", "sleepy_syrup", "dodgy_electrolytes", "ronson_filth", "ball_exploding", "ball_magnetic", "ball_decoy", "ball_chocolate", "magnet", "censored_bar"]);
const OPPN: Record<string, string> = { POR: "Portugal", BRA: "Brazil", ARG: "Argentina" };
Object.defineProperties(ITEM_TIPS, {
  ball_decoy: { enumerable: true, get: () => `A second ball. ${OPPN[VENUE.opp] ?? "They"} think it's the match ball. Goals with it don't count.` },
  ball_chocolate: { enumerable: true, get: () => `A second ball, all chocolate. ${OPPN[VENUE.opp] ?? "They"} stop and eat it.` },
});

export interface ItemTarget { x: number; y: number; label: string }

/** Where the thing in your hand would be some use near here, nearest first (a few at most). */
export function itemTargets(w: World, pc: Actor, it: Item): ItemTarget[] {
  const s = w.state, st = s.stadium!, out: ItemTarget[] = [], def = it.def;
  const add = (p: { x: number; y: number } | null | undefined, label: string) => { if (p) out.push({ x: p.x, y: p.y, label }); };
  const ofDef = (d: string) => Object.values(s.items).filter((i) => i.def === d && i.loc.k !== "gone" && i.id !== it.id);
  if (hasProp(it, "substance")) {
    for (const d of ["tea_urn", "cooler_away", "cooler_home"]) for (const i of ofDef(d)) add(itemAt(w, i), d === "tea_urn" ? "The ref's tea" : d === "cooler_away" ? "Their water" : "Our water");
    for (const i of ofDef("pint")) if (i.loc.k === "ground" && !i.spiked) add({ x: i.loc.x, y: i.loc.y }, "A pint");
    if (def === "powder") for (const a of Object.values(s.actors)) if (a.npc?.job === "police" && !a.dead) add(a, "A copper to tip off");
  }
  for (const t of specialTargets(w, pc, it)) add(t, t.label);
  for (const t of ballTargets(w, pc, it)) add(t, t.label);
  if (def === "brick" || def === "bottle" || def === "pint_glass") for (const p of windows()) add(p, "A window");
  if (def === "wrench") add((SPOTS as any).cellar, "The cellar hatch");
  if (def === "ticket" && !st.admitted) for (const p of SPOTS.turnstiles) add(p, "Turnstiles");
  if (def === "staff_pass" || def === "kit_card" || def === "hivis" || def === "press_pass") add(SPOTS.staffDoor, "The staff door");
  if ((def === "knife" || def === "hammer") && st.vehicles.bus) add(st.vehicles.bus, "Their bus");
  // A blade: the dead nearby who still have a face on them (a uniform's worth more with the right one).
  if (hasProp(it, "sharp")) for (const a of Object.values(s.actors)) if (a.dead && a.id !== pc.id && !st.flags[`face_${a.id}`]) add(a, a.off || a.npc?.role === "steward" || a.npc?.role === "police" ? "His face: cut it off, wear it" : "A face to cut off");
  if (def === "rifle") for (const r of roofs()) for (const l of r.ladders) add({ x: l.bx, y: l.by }, "Up high");
  if (def === "fart_can" || def === "flare") { add(SPOTS.pubBar, "A packed pub"); for (const p of SPOTS.turnstiles.slice(0, 1)) add(p, "The queue"); }
  // Food and a dog: by a steward at his post, Ronson does the rest.
  if (hasProp(it, "food") && st.dog && st.dog.state !== "caught") for (const a of Object.values(s.actors)) if (a.npc?.post && (a.npc.job === "turnstile" || a.npc.job === "doorguard" || a.npc.job === "pitchsteward") && !a.dead) add(a, "A steward, for Ronson");
  // Anything nicked: the pawn shop. And whoever it was nicked from will come looking for it there.
  if (it.stolenFrom) for (const a of Object.values(s.actors)) if (a.npc?.shop === "pawn" && !a.dead) add(a, "Pawn it. He'll come for it");
  if (def === "parachute") for (const r of roofs()) if (r.id === "stand") for (const l of r.ladders) add({ x: l.bx, y: l.by }, "The stand roof");
  void VENUE;
  return out.map((t) => ({ t, d: Math.hypot(t.x - pc.x, t.y - pc.y) })).filter((o) => o.d < 70).sort((a, b) => a.d - b.d).slice(0, 4).map((o) => o.t);
}
