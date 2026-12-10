// THE VISITORS' SPECIAL. The first plan a new player meets, and the contraption it runs on.
//
// In the top corner of the pub yard, beside where the coach drops Grozz, stands the hydration plant: a
// ludicrous service manifold with two enormous pipes, HOME HYDRATION and VISITORS HYDRATION, each with a
// hatch. Nothing about it is plumbing. Whatever goes in a hatch reaches that team's drinks: the visitors'
// line comes up on the hotel's dock, England's in their dressing room. The machine takes anything and asks
// nothing. The things that go in are tokens, each worth exactly one football state (fstates.ts):
//
//   TOKEN               VISITORS pipe            HOME pipe                 lasts
//   Rocket Tonic        hyper                    motivated                 to half-time
//   Sleepy Syrup        lethargic                lethargic                 to half-time
//   Dodgy Electrolytes  confused                 confused                  to half-time
//   Powder              hyper                    hyper (cards)             the match
//   Ronson Filth        sick                     sick                      the match
//   Pint of pub waste   sick                     sick                      the match   (filled at the vat: vat.ts)
//
// One token per pipe at a time. The drinks are served seconds after a pipe is loaded, and he watches it: in
// at the hatch, poured at the far end, and their captain drinks it and shows what it does (owner, 3 Dec). Coke
// goes in by the line, as many as he says (DOSE_MAX). Served is when the state is written and the news says so. A side's drinks carry one thing: a
// later serving replaces an earlier one. Nobody minds it (WP2: the keg puzzle that used to stand between
// Grozz and the plant is gone; it is the first thing he can walk up to and use).
//
// Two preparations read this file's state (missions.ts): "special" (the visitors' pipe) and "home"
// (England's pipe).
// For other schemes to read (schemeState(w, "special")?.vars):
//   got_away / got_home     the token (1..5, the table's order) that side is playing on, 0 for none;
//   done_away / done_home   the tick a serving first reached that side.
import type { World } from "../core/world";
import { pick } from "../core/rng";
import type { Action, Actor, Item } from "../core/types";
import { sickenPlayer } from "../football/api";
import { canPocket, moveItem, spawnItem, pocketSlots } from "../core/items";
import { PACE, PLANT, VENUE } from "./layout";
import { say as say0 } from "./npc";
import { SHOPS } from "./rules";
import { linkCause, rootCause } from "./cause";
import { clearState, hasState, setManState, setState, sideName, type TeamIdx, type TeamStateId } from "./fstates";
import { defineMission } from "./missions";
import { defineScheme, learn, type SchemeAction, type SchemeDef, type SchemeState, type Thing } from "./schemes";

type P = { x: number; y: number };
export type Pipe = "home" | "away";
export interface Token { def: string; name: string; away: TeamStateId; home: TeamStateId; whole: boolean }
/** The table at the top of the file. A pipe's `in_`/`got_` var is an index into this, plus one. */
export const TOKENS: Token[] = [
  { def: "rocket_tonic", name: "Rocket Tonic", away: "hyper", home: "motivated", whole: false },
  { def: "sleepy_syrup", name: "Sleepy Syrup", away: "lethargic", home: "lethargic", whole: false },
  { def: "dodgy_electrolytes", name: "Dodgy Electrolytes", away: "confused", home: "confused", whole: false },
  { def: "powder", name: "Powder", away: "hyper", home: "hyper", whole: true },
  { def: "ronson_filth", name: "Ronson Filth", away: "sick", home: "sick", whole: true },
  { def: "pint_filth", name: "Pub Waste", away: "sick", home: "sick", whole: true },
  // (Owner, 5 Dec: MDMA makes them disinhibited, open-hearted: hugging, dancing, some of them coming out. Never sex: what
  // a spike leads to is never that. Stage 2 of WP10 gives the match its beats.)
  { def: "mdma", name: "MDMA", away: "loved", home: "loved", whole: true },
];
/** What each thing is, on the plant's sheet (owner, 4 Dec: "I don't think that the items need to necessarily say what
 *  will explicitly happen when on pitch"). The pitch shows what it does. */
export const FLAVOUR: Record<string, string> = {
  rocket_tonic: "Fizzy. Glows a bit in the dark.",
  sleepy_syrup: "Thick, sweet, smells like the dentist's.",
  dodgy_electrolytes: "Bright blue. Off a lad in a car park.",
  powder: "You know what it is.",
  ronson_filth: "Ronson's. Still warm.",
  pint_filth: "From the pub's drains. Hops, and worse.",
  mdma: "Pink, with a dove on. Ricky swears they're clean.",
};
const PIPES: Pipe[] = ["away", "home"];
const PIPE_NAME: Record<Pipe, string> = { home: "HOME", away: "VISITORS" };
/** The pipe's payoff, in one go (owner, 3 Dec: after the pipes, "it should show it being poured into drinks ... the
 *  captain saying 'now it's time for our special drink' and drinking it, showing the instant after effects"): in at
 *  the hatch, poured out at the far end, and their captain drinks it, where he is. */
const CUT_HATCH = 2.0, CUT_END = 3.6, CUT_DRINK = 4.8;
/** Seconds into his beat that the captain has it down him (the drinks are served then). 2.6: his toast (the visitors'
 *  run to 3.7 s) starts under the last of the far end and is over before what it does to him is said (they talked
 *  over each other at 1.8. Critic, 4 Dec). */
const DRINK_AT = 2.6;
/** How far ahead of his beat his toast starts: under the bottles, full and the filler stopped (the view plays it). */
export const TOAST_LEAD = 0.9;
/** Seconds from a pipe being loaded to the drinks being served: the moment the captain drinks. */
export const SERVE_SECS = CUT_HATCH + CUT_END + DRINK_AT;
/** Coke goes in by the line, up to the four in a bag: one, wired till half-time; two, all match; three or four,
 *  all match and out to hurt people (the KILL team talk, fstates.ts). */
export const DOSE_MAX = 4;
const linesOf = (it: Item) => it.uses ?? 4;
/** Seconds after loading that the far end's crate gets its mark (the view draws it from this). */
export const STAMP_SECS = CUT_HATCH + 0.9;
const REACH = 1.7;
const WORD: Record<TeamStateId, string> = { hyper: "Wired", lethargic: "Half asleep", confused: "Lost", sick: "Sick", motivated: "Up for it", loved: "Loved up", late: "Late", kitchaos: "In the wrong kit" };

const mx = (x: number) => (VENUE.id === "sf" ? -x : x);
const m2 = (p: P): P => ({ x: mx(p.x), y: p.y });
const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
const say = (w: World, a: Actor, text: string, secs = 3): void => { say0(w, a, text, secs); if (a.npc) a.npc.told = w.state.tick + Math.round(secs * 60); };
const drayman = (w: World) => Object.values(w.state.actors).find((a) => a.npc?.job === "worker" && !a.dead);
const pcOf = (w: World) => w.state.actors[w.state.stadium!.pc];
const mmss = (t: number) => { const s = Math.max(0, Math.ceil(t / 60)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const teamOf = (p: Pipe): TeamIdx => (p === "home" ? 0 : 1);
const stateOf = (p: Pipe, i: number): TeamStateId => TOKENS[i - 1][p];

/** Where the plant's parts are at this ground. */
export function plantSpots() {
  const cx = mx((PLANT.x0 + PLANT.x1) / 2);
  return {
    x0: Math.min(mx(PLANT.x0), mx(PLANT.x1)), x1: Math.max(mx(PLANT.x0), mx(PLANT.x1)), y0: PLANT.y0, y1: PLANT.y1, cx, flip: VENUE.id === "sf",
    home: m2(PLANT.home), away: m2(PLANT.away), crate: m2(PLANT.crate), homeLeg: m2(PLANT.homeLeg), awayLeg: m2(PLANT.awayLeg), dock: m2(PLANT.dock), homeEnd: m2(PLANT.homeEnd),
    /** Where to stand to use it: in front of the middle, and in front of each hatch. */
    front: { x: cx, y: PLANT.y1 + 0.8 }, atHome: { x: mx(PLANT.home.x), y: PLANT.y1 + 0.8 }, atAway: { x: mx(PLANT.away.x), y: PLANT.y1 + 0.8 },
  };
}
const hatch = (p: Pipe): P => m2(PLANT[p]);
/** The far end of a pipe: the crate on the hotel's dock, the cooler in England's dressing room. */
const farEnd = (p: Pipe): P => m2(p === "home" ? PLANT.homeEnd : PLANT.dock);
/** Where the rack of bottles stands at a pipe's far end (the view draws it there, and the payoff's far-end shot is of it).
 *  (At the hotel it stands well out from the dispenser: closer, its rail and the mark lay across the VISITORS DRINKS sign.) */
export function rackSpot(p: Pipe): P {
  const end = farEnd(p), s = VENUE.id === "sf" ? -1 : 1;
  return p === "home" ? { x: end.x - s * 0.25, y: end.y + 0.45 } : { x: end.x + s * 0.15, y: end.y + 0.85 };
}

const carried = (w: World, a: Actor): Item[] => [a.hand, ...a.pockets].filter((x): x is string => !!x).map((id) => w.state.items[id]).filter((i) => !!i);
const tokenIdx = (it: Item | undefined) => (it ? TOKENS.findIndex((t) => t.def === it.def) + 1 : 0);
/** The tokens he could put in just now: everything on him the machine takes, what's in his hand first. (It was the
 *  one in his hand only, if he held one: the hatch now asks which, owner 4 Dec, "tap a hatch then choose the item".) */
function offerable(w: World, pc: Actor): Item[] {
  const ok = (i: Item | undefined) => !!tokenIdx(i) && (i!.def !== "powder" || linesOf(i!) > 0);
  return carried(w, pc).filter(ok);
}
/** Their star, who drinks first: the man nearest the far end of the pipe. */
function drinker(w: World, pipe: Pipe): Actor | undefined {
  const m = w.state.match, end = farEnd(pipe);
  if (!m) return undefined;
  const sq = m.teams[teamOf(pipe)].squad.map((id) => w.state.actors[id]).filter((a) => a?.fb && a.fb.status === "playing" && !a.dead && a.fb.role !== "GK");
  return sq.find((a) => a.fb!.star) ?? sq.sort((p, q) => dist(p, end) - dist(q, end))[0];
}
/** Before kick-off (or at the break) he comes out to the far end for it, and stands for the camera; in play, he
 *  has it where he is (a bottle off the touchline). */
const fetched = (w: World, a: Actor) => !!a.npc && !a.hiddenIn && (w.state.match?.phase === "pre" || w.state.match?.phase === "break");
// (The visitors' man stands east of the crate: west of it, the hotel's tall sign is between him and the camera.)
const drinkSpot = (pipe: Pipe): P => { const e = farEnd(pipe); return pipe === "away" ? { x: e.x + 1.7, y: e.y + 0.45 } : { x: e.x + 0.9, y: e.y + 1.1 }; };
/** Standing at a pipe with coke to put in: which pipe, and the most lines that could go in (the view asks how many). */
export function doseAsk(w: World, pc: Actor): { pipe: Pipe; max: number; arg: string } | null {
  const sc = w.state.stadium?.schemes?.special;
  if (!sc || !DEF.on() || !sc.clues.pipes) return null;
  const pipe = at(w, pc, sc);
  if (!pipe || sc.vars[`in_${pipe}`]) return null;
  const l = offerable(w, pc), it = l.find((i) => i.def === "powder");
  // (The scheme action that would put the bag in: the pipe's own if it's what he'd put in anyway, else the bag by name.)
  return it ? { pipe, max: Math.max(1, Math.min(DOSE_MAX, linesOf(it))), arg: `special:put_${pipe}${l[0] === it ? "" : `_${TOKENS.findIndex((k) => k.def === "powder") + 1}`}` } : null;
}
/** At a hatch with something the machine takes: which pipe, whose drinks, and each thing he could put in with what it
 *  does there (the view's chooser: tap a hatch, then choose). Null if he's not at an open hatch or has nothing for it. */
export function pipeChoices(w: World, pc: Actor): { pipe: Pipe; side: string; items: { def: string; name: string; arg: string; does: string; lines?: number }[] } | null {
  const sc = w.state.stadium?.schemes?.special;
  if (!sc || !DEF.on() || !sc.clues.pipes) return null;
  const pipe = at(w, pc, sc);
  if (!pipe || sc.vars[`in_${pipe}`]) return null;
  const l = offerable(w, pc), seen = new Set<string>(), items: { def: string; name: string; arg: string; does: string; lines?: number }[] = [];
  for (const it of l) {
    if (seen.has(it.def)) continue;
    seen.add(it.def);
    const k = tokenIdx(it), arg = `special:put_${pipe}${it.def === l[0].def ? "" : `_${k}`}`;
    items.push({ def: it.def, name: TOKENS[k - 1].name, arg, does: FLAVOUR[it.def] ?? specialHint(w, pc, arg) ?? "", ...(it.def === "powder" ? { lines: linesOf(it) } : {}) });
  }
  return items.length ? { pipe, side: sideName(w, teamOf(pipe)), items } : null;
}
/** The plant's station sheet (owner, 4 Dec: "the circles to click it are too small and it's awkward to do all that
 *  clicking"): both pipes at once, from anywhere in front of the plant. For each: whose drinks, what's in it already,
 *  and everything on him that would go in, with what it would do there. The view walks him to the hatch chosen. */
export function plantChoices(w: World, pc: Actor): { pipe: Pipe; side: string; full: string | null; items: { def: string; name: string; arg: string; does: string; lines?: number }[] }[] | null {
  const sc = w.state.stadium?.schemes?.special;
  if (!sc || !DEF.on() || !nearPlant(w, pc)) return null;
  const l = offerable(w, pc);
  // (HOME first: it is the left hatch, and the left column.)
  return (["home", "away"] as Pipe[]).map((pipe) => {
    const inIt = sc.vars[`in_${pipe}`], seen = new Set<string>(), items: { def: string; name: string; arg: string; does: string; lines?: number }[] = [];
    if (!inIt) for (const it of l) {
      if (seen.has(it.def)) continue;
      seen.add(it.def);
      const k = tokenIdx(it), arg = `special:put_${pipe}${it.def === l[0].def ? "" : `_${k}`}`;
      items.push({ def: it.def, name: TOKENS[k - 1].name, arg, does: FLAVOUR[it.def] ?? specialHint(w, pc, arg) ?? "", ...(it.def === "powder" ? { lines: linesOf(it) } : {}) });
    }
    return { pipe, side: sideName(w, teamOf(pipe)), full: inIt ? TOKENS[inIt - 1].name : null, items };
  });
}
/** By the plant (a few strides of its front), with the plant still working: a tap here is about the pipes, never a
 *  line up his own nose (owner, 4 Dec: "coke never snorted by a tap near a pipe"). */
export function nearPlant(w: World, pc: Actor): boolean {
  const sc = w.state.stadium?.schemes?.special;
  if (!sc || !DEF.on() || sc.vars.off || pc.seated || pc.hiddenIn) return false;
  const sp = plantSpots();
  return Math.abs(pc.x - sp.cx) < 4.5 && pc.y > sp.y1 - 0.6 && pc.y < sp.y1 + 4.5;
}
/** Has he had the look at the pipes that tells him which is which (the hatches take nothing till he has). */
export const pipesKnown = (w: World): boolean => !!w.state.stadium?.schemes?.special?.clues.pipes;
/** The pipe whose hatch he's stood at, if he's in front of the plant and in reach. The visitors' unless he's
 *  plainly at England's (the left third of the front): the wrong pipe should take walking to. */
function pipeAt(pc: Actor): Pipe | null {
  // (In front of it, not round the side: he's dropped off beside the thing, and that isn't "at" it.)
  if (pc.seated || pc.hiddenIn || pc.y < PLANT.y1 - 0.1 || Math.abs(pc.x - mx((PLANT.x0 + PLANT.x1) / 2)) > (PLANT.x1 - PLANT.x0) / 2 + 0.3) return null;
  const dh = dist(pc, hatch("home")), da = dist(pc, hatch("away"));
  return Math.min(dh, da) > REACH ? null : dh < da - 0.4 ? "home" : "away";
}
/** Something in England's pipe that will do England no good (anything but the tonic): the wrong pipe. */
const mistake = (_w: World, sc: SchemeState) => { const i = sc.vars.in_home; return !!i && TOKENS[i - 1].home !== "motivated"; };
/** Their captain, before it goes down. (A different line each time that side's drinks come round.) */
const TOAST = ["Now it's time for our special drink.", "Lads. Special drink. Get it down you.", "Another special drink? Go on, then.", "It's special drink time again, apparently."];
/** The visitors' captain has his own (critic, 4 Dec: both captains said the one sentence, 22 seconds apart). */
const TOAST_AWAY = ["My friends. The special drink. All of it.", "The English hotel gives us a special drink. How kind.", "Again the special drink? Okay. Okay.", "We drink the special drink now. It is tradition."];
/** What it does to him, said the instant it's down (England's captain, then theirs): coke by the line, the rest by
 *  what it is. Each is voiced, as the toasts are (tools/drink_lines.py: clips v_sd_<side>_<key>). */
export const VOICED_AFTER: Record<string, [string, string]> = {
  coke3: ["I wish someone would give me a weapon. Then England win. Guaranteed.", "Somebody give me a weapon. I will finish these English myself."],
  coke1: ["I can see through time, lads. I can see through TIME.", "Why is everybody so slow? WHY IS EVERYBODY SO SLOW?"],
  ronson: ["That's not Lucozade. That's... that's dog.", "Why does it taste of... dog?"],
  pint: ["It's warm. Why is it warm?", "This is beer? This is what English drink?"],
  tonic: ["I would die for this badge. I would die for it TODAY.", "More! MORE! Open the doors, I want to run!"],
  syrup: ["Lovely. I'm just going to have a little... a little...", "Lovely. I'm just going to have a little... a little..."],
  loved: ["Lads. I love you. I've never said it. I've wanted to say it for years. I love you.", "I love you, my brothers. And the English. Even the English, I love."],
  lytes: ["Which way are we kicking? Where's the pitch gone?", "Which way are we kicking? Where's the pitch gone?"],
};
export const TOASTS = TOAST.length;
/** Which of those a thing (and, for coke, how many lines of it) gets. */
export const afterKey = (def: string, dose: number): string =>
  def === "powder" ? (dose >= 3 ? "coke3" : "coke1") : ({ ronson_filth: "ronson", pint_filth: "pint", rocket_tonic: "tonic", sleepy_syrup: "syrup", dodgy_electrolytes: "lytes", mdma: "loved" } as Record<string, string>)[def] ?? "";
function afterLine(def: string, pipe: Pipe, dose: number): string {
  const r = VOICED_AFTER[afterKey(def, dose)];
  return r ? r[pipe === "home" ? 0 : 1] : "Mm.";
}
/** Ticks from the drink going down to his head landing on the lad beside him (the view plays his headbutt over them). */
const BLOW = 24;
/** The instant it's down him: the captain shows what the rest of them are in for. */
function drunk(w: World, sc: SchemeState, pipe: Pipe, def: string): void {
  const s = w.state, tick = s.tick, team = teamOf(pipe), cap = drinker(w, pipe), dose = sc.vars[`dose_${pipe}`] ?? 0;
  if (!cap) return;
  w.bus.emit({ type: "special_drunk", t: tick, pipe, token: def, by: cap.id, dose, team, x: cap.x, y: cap.y });
  if (def === "ronson_filth" || def === "pint_filth") { sickenPlayer(w, cap.id, 6); return; }
  if (def !== "powder" || dose < 3) return;
  // Three lines or the bag: out to hurt people (the KILL team talk) for the match, and he starts on his own side.
  const m = s.match!, mates = m.teams[team].squad.map((id) => s.actors[id]).filter((a) => a?.fb && a.fb.status === "playing" && !a.dead);
  setManState(w, "talk", "kill", team, mates.filter((a) => a.fb!.role !== "GK").map((a) => a.id), "special", pipe === "away" ? "The Visitors' Special" : "Home Advantage");
  const v = mates.filter((a) => a !== cap).sort((p, q) => dist(p, cap) - dist(q, cap))[0];
  if (v && dist(v, cap) < 6) {
    // His head goes into the lad beside him: seen first (the view plays the headbutt), landing BLOW ticks on (step()).
    sc.vars[`blow_${pipe}`] = tick + BLOW; sc.vars[`blowon_${pipe}`] = m.teams[team].squad.indexOf(v.id) + 1;
    w.bus.emit({ type: "fb_clattered", t: tick, by: cap.id, on: v.id, team, power: 0.8, offBall: true, lands: BLOW / 60 });
  }
}
/** The captain's head lands: the lad goes over. */
function blowLands(w: World, sc: SchemeState, pipe: Pipe): void {
  const s = w.state, tick = s.tick, m = s.match, team = teamOf(pipe), cap = drinker(w, pipe), v = m ? s.actors[m.teams[team].squad[(sc.vars[`blowon_${pipe}`] ?? 0) - 1]] : undefined;
  sc.vars[`blow_${pipe}`] = 0;
  if (!m || !cap || !v?.fb || v.dead) return;
  const dx = v.x - cap.x, dy = v.y - cap.y, d = Math.hypot(dx, dy) || 1;
  // (Stunned from the moment it lands, not before: stunned early he lay down, got up for the blow and lay down again.)
  v.fb.stunUntil = Math.max(v.fb.stunUntil, tick + 240);
  // (In play, sent flying the way a clattering does; before kick-off, put on the floor a stride from where he stood.)
  if (m.phase === "live") { v.vx = (dx / d) * 30; v.vy = (dy / d) * 30; }
  else { v.downUntil = Math.max(v.downUntil, tick + 300); v.knock = { vx: (dx / d) * 2.2, vy: (dy / d) * 2.2, from: tick, until: tick + 20 }; }
  if (m.ball.owner === v.id) { m.ball.owner = null; m.ball.held = false; }
}

function load(w: World, pc: Actor, sc: SchemeState, pipe: Pipe, it: Item, dose?: number): void {
  const s = w.state, tick = s.tick, i = tokenIdx(it), tk = TOKENS[i - 1], h = hatch(pipe), end = farEnd(pipe), first = !sc.vars[`cut_${pipe}`];
  // Coke by the line: what's left stays in the bag, in his pocket.
  let n = 0;
  if (it.def === "powder") { const have = linesOf(it); n = Math.max(1, Math.min(have, DOSE_MAX, Math.round(dose ?? have))); it.uses = have - n; if (it.uses <= 0) moveItem(s, it.id, { k: "gone" }); }
  else moveItem(s, it.id, { k: "gone" });
  sc.vars[`dose_${pipe}`] = n;
  // What he says as it goes in (the view says it in his voice).
  w.bus.emit({ type: "special_spike", t: tick, by: pc.id, pipe, token: tk.def, dose: n, team: teamOf(pipe) });
  sc.vars[`in_${pipe}`] = i; sc.vars[`at_${pipe}`] = tick; sc.vars[`due_${pipe}`] = tick + SERVE_SECS * 60; sc.vars[`put_${pipe}`] = tick; sc.vars[`cut_${pipe}`] = 1;
  sc.vars[`cause_${pipe}`] = rootCause(w, `GROZZ PUTS ${tk.name.toUpperCase()} IN THE ${PIPE_NAME[pipe]} PIPE`, h, "process");
  learn(w, DEF, sc, "any", true);
  w.bus.emit({ type: "special_in", t: tick, pipe, token: tk.def, first, x: h.x, y: h.y, ex: end.x, ey: end.y });
  w.bus.emit({ type: "scheme_did", t: tick, scheme: "special", what: "load", pipe, x: h.x, y: h.y });
  // The payoff, played whole (the view keeps every beat of a `whole` one): in at the hatch, poured out at the far
  // end, and their captain drinks it where he stands. (The hatch is skipped after the first time down that pipe.)
  // (What gets said is in the beats' captions: footballers have no bubbles, and only one line is up at a time.)
  const cap = `MEANWHILE: ${sideName(w, teamOf(pipe)).toUpperCase()}'S DRINKS`, cap2 = drinker(w, pipe), toasts = (sc.vars.toasts = (sc.vars.toasts ?? 0) + 1);
  const who = cap2 ? cap2.name.split(" ").filter((x) => !/^(jr|jnr|sr|snr)\.?$/i.test(x)).pop()!.toUpperCase() : "";
  // (Fetched, the camera sits between him and the lad beside him.)
  // (At the hotel, framed up toward the wall where the lad goes down: lower, the parked coach's roof took half of it.)
  const ds = cap2 && fetched(w, cap2) ? (pipe === "away" ? { x: drinkSpot(pipe).x + 0.8, y: drinkSpot(pipe).y - 0.2 } : { x: drinkSpot(pipe).x + 0.5, y: drinkSpot(pipe).y }) : cap2 ? { x: cap2.x, y: cap2.y } : end;
  if (cap2 && fetched(w, cap2)) sc.vars[`fetch_${pipe}`] = tick + Math.round((CUT_HATCH + CUT_END) * 60) - 6;
  const beats = [
    ...(first ? [{ at: 0, ms: CUT_HATCH * 1000, cut: true, caption: "", x: h.x, y: h.y - 0.6 }] : []),
    { at: CUT_HATCH, ms: CUT_END * 1000, cut: true, caption: cap, x: rackSpot(pipe).x, y: rackSpot(pipe).y + 0.25, zoom: 4 },
    ...(cap2 ? [
      { at: CUT_HATCH + CUT_END, ms: DRINK_AT * 1000, cut: true, caption: `${who}: "${(pipe === "home" ? TOAST : TOAST_AWAY)[(toasts - 1) % TOAST.length]}"`, x: ds.x, y: ds.y, zoom: 2 },
      { at: CUT_HATCH + CUT_END + DRINK_AT, ms: (CUT_DRINK - DRINK_AT) * 1000, cut: true, caption: `${who}: "${afterLine(tk.def, pipe, n)}"`, x: ds.x, y: ds.y, zoom: 2 },
    ] : []),
  ];
  w.bus.emit({ type: "scheme_play", t: tick, scheme: "special", variant: pipe, beats, whole: true, drinker: cap2?.id, token: tk.def, pipe, drinkAt: CUT_HATCH + CUT_END, toast: (toasts - 1) % TOAST.length, says: afterKey(tk.def, n), downAt: CUT_HATCH + CUT_END + DRINK_AT, toastAt: CUT_HATCH + CUT_END - TOAST_LEAD });
  // (Nothing more from him after: he's said his piece going in.)
  sc.vars.lineAt = 0;
  sc.vars.line = pipe === "away" ? 1 : mistake(w, sc) ? 2 : 3;
  if (sc.vars.line === 2) learn(w, DEF, sc, "wrong", true);
}

const NEWS: Record<TeamStateId, string> = {
  hyper: "'THE LADS CAN'T SIT STILL'", lethargic: "'HALF THE SQUAD'S ASLEEP'", confused: "'NOBODY CAN FIND THE COACH'", sick: "'A QUEUE FOR EVERY TOILET'",
  motivated: "'THEY'RE UP FOR IT'", loved: "'THEY KEEP HUGGING THE KIT MAN'", late: "", kitchaos: "",
};
const SCREEN: Record<TeamStateId, string> = {
  hyper: "HE HASN'T BLINKED YET", lethargic: "LYING DOWN", confused: "AT THE WRONG END", sick: "NEXT TO A BUCKET", motivated: "", loved: "STROKING A STEWARD'S FACE", late: "", kitchaos: "",
};
/** One of theirs, for the big screen to pick on: the same man every time for the same match. */
const theirMan = (w: World) => { const sq = w.state.match!.teams[1].squad.map((id) => w.state.actors[id]).filter((a) => a?.fb && a.fb.role !== "GK"); return (sq[3] ?? sq[0])?.name.split(" ").pop()?.toUpperCase() ?? "THEIR NUMBER SEVEN"; };
const inGround = (w: World) => { const pc = pcOf(w); return !!pc && VENUE.inside(pc.x, pc.y) && !pc.heldBy; };

/** The drinks go out: that side is playing on whatever was in the pipe. */
function serve(w: World, sc: SchemeState, pipe: Pipe): void {
  const s = w.state, tick = s.tick, i = sc.vars[`in_${pipe}`], tk = TOKENS[i - 1], team = teamOf(pipe), id = tk[pipe], side = sideName(w, team), ph = s.match?.phase;
  const old = sc.vars[`got_${pipe}`];
  if (old) clearState(w, stateOf(pipe, old), team);
  setState(w, id, team, 0, pipe === "away" ? "The Visitors' Special" : "Home Advantage");
  sc.vars[`in_${pipe}`] = 0; sc.vars[`due_${pipe}`] = 0; sc.vars[`got_${pipe}`] = i; sc.vars[`served_${pipe}`] = tick;
  sc.vars[`done_${pipe}`] = sc.vars[`done_${pipe}`] || tick;
  // A token that lasts a half runs out at the next half-time (there isn't one after the first).
  // (Coke, one line of it, is a half's worth.)
  const whole = tk.whole && !(tk.def === "powder" && (sc.vars[`dose_${pipe}`] ?? 4) < 2);
  sc.vars[`half_${pipe}`] = !whole && (ph === "pre" || s.match!.period === 1) && ph !== "break" ? 1 : 0;
  drunk(w, sc, pipe, tk.def);
  linkCause(w, sc.vars[`cause_${pipe}`], `${side.toUpperCase()} DRINK THE ${tk.name.toUpperCase()}`, farEnd(pipe), "process");
  w.bus.emit({ type: "special_served", t: tick, pipe, token: tk.def, state: id, team });
  // In the ground before kick-off he sees it for himself on the big screen; anywhere else, it's word from the hotel.
  if (pipe === "away" && ph === "pre" && inGround(w) && SCREEN[id]) screen(w, sc, id);
  else w.bus.emit({ type: "scheme_news", t: tick, scheme: "special", text: pipe === "away" ? `${side.toUpperCase()}'S HOTEL: ${NEWS[id]}` : `ENGLAND'S DRESSING ROOM: ${NEWS[id]}` });
}
function screen(w: World, sc: SchemeState, id: TeamStateId): void {
  sc.vars.tv = sc.vars.served_away;
  w.bus.emit({ type: "scheme_news", t: w.state.tick, scheme: "special", text: `BIG SCREEN: ${theirMan(w)} WARMING UP. ${SCREEN[id]}.` });
}

// ---------------------------------------------------------------- what he can do at it

const at = (w: World, pc: Actor, sc: SchemeState) => (pc.id === w.state.stadium!.pc && !sc.vars.off ? pipeAt(pc) : null);
function actions(): SchemeAction[] {
  const out: SchemeAction[] = [
    { id: "look", label: "Look at the pipes", hint: "A proper look at where they go.", priority: 78, sheetOnly: true,
      can: (w, pc, sc) => (!sc.clues.pipes && (at(w, pc, sc) || (pc.id === w.state.stadium!.pc && nearPlant(w, pc))) ? null : "no"),
      run: (w, pc, sc) => {
        learn(w, DEF, sc, "pipes");
        // Said plainly, once, where the tick for a condition goes.
        w.bus.emit({ type: "scheme_cond", t: w.state.tick, scheme: "special", cond: "pipes", on: true, how: "looked", text: `Whatever goes in here reaches ${sideName(w, 1)}'s drinks.` });
      } },
    { id: "take", label: "Take a Rocket Tonic", hint: "The first one's free.", priority: 77, sheetOnly: true,
      can: (w, pc, sc) => (sc.clues.pipes && (sc.vars.crate ?? 0) > 0 && at(w, pc, sc) && !carried(w, pc).some((i) => tokenIdx(i)) && (!pc.hand || pc.pockets.length < pocketSlots(pc)) ? null : "no"),
      run: (w, pc, sc) => {
        sc.vars.crate--;
        const it = spawnItem(w.state, "rocket_tonic", pc.hand ? { k: "pocket", a: pc.id } : { k: "hand", a: pc.id });
        w.bus.emit({ type: "special_take", t: w.state.tick, by: pc.id, item: it.id });
      } },
  ];
  for (const pipe of PIPES) {
    // (The big button shows a label's first four words, so the pipe's name is in them. The line over it names the token.)
    const open = (w: World, pc: Actor, sc: SchemeState) => !!sc.clues.pipes && !sc.vars[`in_${pipe}`] && at(w, pc, sc) === pipe;
    out.push({
      id: `put_${pipe}`, label: `Put in ${PIPE_NAME[pipe]} pipe`, hint: "", priority: 82, sheetOnly: true,
      can: (w, pc, sc) => (open(w, pc, sc) && offerable(w, pc).length ? null : "no"),
      run: (w, pc, sc, act) => load(w, pc, sc, pipe, offerable(w, pc)[0], act?.amount),
    });
    // With more than one token in his pockets, the others are in the list.
    TOKENS.forEach((tk, k) => out.push({
      id: `put_${pipe}_${k + 1}`, label: `Put in ${PIPE_NAME[pipe]} pipe: ${tk.name}`, hint: "", priority: 0, sheetOnly: true,
      can: (w, pc, sc) => (open(w, pc, sc) && offerable(w, pc).slice(1).some((i) => i.def === tk.def) && offerable(w, pc)[0].def !== tk.def ? null : "no"),
      run: (w, pc, sc, act) => load(w, pc, sc, pipe, offerable(w, pc).find((i) => i.def === tk.def)!, act?.amount),
    }));
    // (There was a lever to flush the wrong pipe while the drinks waited. They don't wait now: owner, 3 Dec, the
    // pipe's payoff runs straight on into the drinks being poured and drunk.)
  }
  // He asked for one (afterLine): a man out for blood, a weapon in Grozz's pocket, and a yard between them. Any weapon:
  // each one is used its own way (football/ai.ts armOf), and the button says how before it's pressed.
  ARMS.forEach(([def, name, what], k) => out.push({ id: def === "knife" ? "arm" : `arm_${def}`, label: `Give him the ${name}`, hint: `He's coked up: he goes looking for one of theirs with it. ${what}`, priority: 74 - k * 0.01,
    // (In the story there is one thing to hand over, and one button for it: the hammer if he has it. armsOn.)
    can: (w, pc) => (pc.id === w.state.stadium!.pc && armOf(w, pc, def) && armable(w, pc) && (!w.state.stadium!.jobs || armsOn(w, pc)[0]?.def === def) ? null : "no"),
    run: (w, pc) => {
      const it = armOf(w, pc, def)!, f = armable(w, pc)!;
      moveItem(w.state, it.id, { k: "hand", a: f.id });
      if (f.npc) say0(w, f, f.fb!.team === 0 ? (def === "knife" ? "Now we win. Now we definitely win." : pick(w.state.rng.world, ARM_THANKS)) : "Thank you, English. Very kind.", 3);
      if (f.fb!.team === 0) w.state.stadium!.flags.armedEng = 1;
      w.bus.emit({ type: "special_armed", t: w.state.tick, by: pc.id, to: f.id, team: f.fb!.team, item: it.id });
    } }));
  // Or down England's pipe from the machine's sheet (owner, 5 Dec: "acquire and give England at least one weapon"): it
  // turns up in their dressing room with the drinks, and one of theirs with empty hands keeps it. On the coke, he uses it.
  ARMS.forEach(([def, name]) => out.push({ id: `send_${def}`, label: `Send England the ${name}`, hint: "", priority: 0, sheetOnly: true,
    can: (w, pc) => (pc.id === w.state.stadium!.pc && nearPlant(w, pc) && armOf(w, pc, def) && englandHand(w) ? null : "no"),
    run: (w, pc) => {
      const it = armOf(w, pc, def)!, f = englandHand(w)!;
      moveItem(w.state, it.id, { k: "hand", a: f.id });
      w.state.stadium!.flags.armedEng = 1;
      w.bus.emit({ type: "special_sent", t: w.state.tick, by: pc.id, to: f.id, team: 0, item: it.id, def });
    } }));
  return out;
}
/** An England outfield man with nothing in his hands: who a weapon sent down the pipe goes to (the same one each time
 *  for the same squad, the first in the list: the captain's lot get first pick). */
function englandHand(w: World): Actor | undefined {
  const s = w.state, m = s.match; if (!m) return undefined;
  return m.teams[0].squad.map((id) => s.actors[id]).find((a) => !!a?.fb && a.fb.status === "playing" && a.fb.role !== "GK" && !a.dead && !a.hand);
}
/** What he could send England from here, for the plant's sheet. */
export function sendable(w: World, pc: Actor): { def: string; name: string; arg: string }[] {
  if (!nearPlant(w, pc) || !englandHand(w)) return [];
  const seen = new Set<string>();
  return ARMS.filter(([def]) => { if (seen.has(def) || !armOf(w, pc, def)) return false; seen.add(def); return true; }).map(([def, name]) => ({ def, name, arg: `special:send_${def}` }));
}
/** What he can hand over, the name on the button, and what it will do (said before it's pressed). */
const ARMS: [string, string, string][] = [
  ["knife", "knife", "Whoever he gets to is dead."],
  ["hammer", "hammer", "Down on the head: most don't get up."],
  ["wrench", "wrench", "Across the skull: half of them don't get up."],
  ["brick", "brick", "Into the face: some don't get up."],
  ["corner_flag", "flag", "Run through on the pole, most of them."], // ("Give him the corner" read as a corner kick, cut short. Critic, 5 Dec.)
  ["bottle", "bottle", "Smashed over a head, once."],
  ["pint_glass", "pint glass", "Glassed in the face, once."],
  ["chair", "chair", "Broken over somebody, once."],
  ["pool_cue", "pool cue", "Snapped across somebody, once."],
];
const ARM_THANKS = ["Oh, you beauty.", "Right. Who's first?", "Cheers, big man. Watch this.", "This is going in my autobiography."];
const armOf = (w: World, pc: Actor, def: string): Item | undefined => carried(w, pc).find((i) => i.def === def);
/** What he is carrying that an England player would take, the hammer first (it is what the story sends him for). */
export function armsOn(w: World, pc: Actor): Item[] {
  const all = carried(w, pc).filter((i) => ARMS.some(([d]) => d === i.def));
  return all.sort((a, b) => Number(b.def === "hammer") - Number(a.def === "hammer"));
}
/** What such a thing is called, everywhere it is named: the button, the story's step, its caption and its bill. */
export const armName = (def: string): string => ARMS.find(([d]) => d === def)?.[1] ?? def;
/** A footballer on the coke (his side wired, or on the KILL talk: three lines), hands empty, within reach. */
function armable(w: World, pc: Actor): Actor | undefined {
  const s = w.state, l = s.stadium?.mstates ?? [];
  // (The story of jobs, "Give England something to hit with": the man waiting to take the throw, over the hoarding.)
  if (s.stadium?.jobs?.id === "arm") return Object.values(s.actors).filter((a) => a.fb && a.fb.team === 0 && a.fb.status === "playing" && a.fb.role !== "GK" && !a.dead && !a.hand && dist(a, pc) < 7.5).sort((p, q) => dist(p, pc) - dist(q, pc))[0];
  const killers = new Set(l.filter((x) => x.id === "talk" && x.kind === "kill").flatMap((x) => x.who));
  const wired = ([0, 1] as TeamIdx[]).filter((t) => hasState(w, "hyper", t));
  return Object.values(s.actors).filter((a) => a.fb && a.fb.status === "playing" && a.fb.role !== "GK" && !a.dead && !a.hand && !a.hiddenIn && (killers.has(a.id) || wired.includes(a.fb.team)) && dist(a, pc) < 1.8).sort((p, q) => dist(p, pc) - dist(q, pc))[0];
}

/** What pressing it will do, for the line over the button (outcomes.ts). Null: not one of this file's. */
export function specialHint(w: World, pc: Actor, arg: string | undefined): string | null {
  const [sid, aid] = (arg ?? "").split(":");
  if (sid !== "special") return null;
  const put = /^put_(home|away)(?:_(\d))?$/.exec(aid);
  if (put) {
    const pipe = put[1] as Pipe, tk = put[2] ? TOKENS[Number(put[2]) - 1] : TOKENS[tokenIdx(offerable(w, pc)[0]) - 1], side = sideName(w, teamOf(pipe));
    if (!tk) return "";
    const st = tk[pipe];
    // (Said plainly: what, to whom, and where he will see it.)
    if (tk.def === "powder") return `${side} drink the ${tk.name}. One line: wired till half-time. Three: out for blood all match.`;  // (the words of the dose sheet: critic, 4 Dec)
    if (st === "sick") return `${side} drink the ${tk.name}. They spew and shit themselves on the pitch, a few at a time.`;
    return `${side} drink the ${tk.name}. ${WORD[st]} ${tk.whole ? "all match" : "till half-time"}${st === "hyper" ? ": they lump people" : ""}.`;
  }
  return DEF.actions.find((a) => a.id === aid)?.hint ?? "";
}

/** While a token's in his hand: where it would go (itemhelp.ts lights these up). */
export function specialTargets(w: World, pc: Actor, it: Item): { x: number; y: number; label: string }[] {
  const sc = w.state.stadium!.schemes?.special;
  if (!sc || !DEF.on() || !sc.clues.pipes || !tokenIdx(it)) return [];
  const sp = plantSpots();
  // One place, and not once he's stood at it (the button says it there): their pipe, until they've had a drink.
  if (dist(pc, sp.front) < 3.5) return [];
  return [sc.vars.done_away && !sc.vars.in_home ? { ...sp.atHome, label: "The HOME pipe" } : { ...sp.atAway, label: "The VISITORS pipe" }];
}

export interface PipeView { token: string; name: string; since: number; due: number; stamped: boolean }
/** The plant as the view needs it: what's in each pipe and since when, what each far end last got, the crate. */
export function plantView(w: World): { on: boolean; known: boolean; crate: number; pipes: Record<Pipe, PipeView | null>; got: Record<Pipe, string> } | null {
  const sc = w.state.stadium?.schemes?.special;
  if (!sc || !DEF.on()) return null;
  const tick = w.state.tick;
  const pv = (p: Pipe): PipeView | null => { const i = sc.vars[`in_${p}`]; return i ? { token: TOKENS[i - 1].def, name: TOKENS[i - 1].name, since: (tick - sc.vars[`at_${p}`]) / 60, due: (sc.vars[`due_${p}`] - tick) / 60, stamped: tick - sc.vars[`at_${p}`] >= STAMP_SECS * 60 } : null; };
  const got = (p: Pipe) => (sc.vars[`got_${p}`] ? TOKENS[sc.vars[`got_${p}`] - 1].def : "");
  return { on: true, known: !!sc.clues.pipes, crate: sc.vars.crate ?? 0, pipes: { home: pv("home"), away: pv("away") }, got: { home: got("home"), away: got("away") } };
}

// ---------------------------------------------------------------- the scheme

const DEF: SchemeDef = {
  id: "special", title: "The Visitors' Special",
  on: () => PACE.calm,
  clues: [
    { id: "pipes", note: "The VISITORS pipe runs to their drinks. The HOME pipe runs to ours.", mutter: "Useful." },
    { id: "any", note: "The machine takes anything. It doesn't ask.", mutter: "" },
    { id: "wrong", note: "What goes in is drunk straight away. Mind which pipe.", mutter: "" },
    { id: "filth", note: "Feed Ronson and he leaves something behind. The machine takes that too.", mutter: "" },
  ],
  conds: [],
  actions: actions(),
  variants: [],
  init: (w, sc) => {
    sc.vars.crate = 1;
    // Where the other tokens are sold (the free one's in the crate by the plant; the filth is Ronson's).
    SHOPS.pub.stock.rocket_tonic = 4; SHOPS.kiosk.stock.rocket_tonic = 4; SHOPS.kiosk.stock.dodgy_electrolytes = 3;
    SHOPS.charity.stock.sleepy_syrup = 5; SHOPS.surplus.stock.dodgy_electrolytes = 6; SHOPS.dealer.stock.sleepy_syrup = 10;
    missions();
  },
  step: (w, sc) => {
    const s = w.state, st = s.stadium!, tick = s.tick, pc = s.actors[st.pc], m = s.match;
    if (!pc) return;
    sc.vars.off = m?.phase === "finished" ? 1 : 0;
    // Their captain comes out for his drink, and stands there for it.
    for (const p of PIPES) if (sc.vars[`fetch_${p}`] && tick >= sc.vars[`fetch_${p}`]) {
      sc.vars[`fetch_${p}`] = 0;
      const a = drinker(w, p), q = drinkSpot(p);
      if (a && fetched(w, a)) {
        // (And one of the lads with him, for his drink too: coke has him lay into whoever's nearest.)
        const mate = s.match!.teams[teamOf(p)].squad.map((id) => s.actors[id]).filter((m) => m && m !== a && m.fb?.status === "playing" && !m.dead && fetched(w, m)).sort((m, n) => dist(m, a) - dist(n, a))[0];
        const put = (m: Actor, x: number, y: number, face: number) => { m.x = x; m.y = y; m.vx = m.vy = 0; m.facing = face; m.npc!.staged = tick + Math.round((CUT_DRINK + 1.5) * 60); m.npc!.bubble = null; m.npc!.told = 0; m.npc!.goal = null; m.npc!.path = []; if (m.fb) { m.fb.tx = m.x; m.fb.ty = m.y; } };
        // (Three-quarters on, toward the man beside him: square on, both his hands hid the bottle. Critic, 4 Dec.)
        put(a, q.x, q.y, Math.PI / 4);
        // (At the hotel he stands off the captain's shoulder toward the street, so the blow lays him on open paving:
        // knocked east he went down behind the coach's roof, knocked north behind the flower planter. Critic, 3 Dec.)
        // (With anything but three lines of coke nobody is hitting him: he stands well to one side, out of the way of
        // what the captain does next. Critic, 4 Dec: his back covered half the vomiting.)
        const blow = TOKENS[(sc.vars[`in_${p}`] ?? 1) - 1]?.def === "powder" && (sc.vars[`dose_${p}`] ?? 0) >= 3;
        if (mate) { if (!blow) put(mate, q.x + 1.35, q.y - 0.25, Math.PI * 0.9); else if (p === "away") put(mate, q.x + 0.85, q.y + 0.55, -Math.PI * 0.8); else put(mate, q.x + 0.9, q.y - 0.05, Math.PI * 0.9); }
      }
    }
    for (const p of PIPES) if (sc.vars[`blow_${p}`] && tick >= sc.vars[`blow_${p}`]) blowLands(w, sc, p);
    // The drinks go out.
    for (const p of PIPES) if (sc.vars[`in_${p}`] && tick >= sc.vars[`due_${p}`] && !sc.vars.off) serve(w, sc, p);
    // Half-time: what only lasts a half has worn off.
    if (m?.phase === "break" && m.period === 1 && !sc.vars.brk) {
      sc.vars.brk = tick;
      for (const p of PIPES) if (sc.vars[`half_${p}`] && sc.vars[`got_${p}`]) {
        const i = sc.vars[`got_${p}`];
        clearState(w, stateOf(p, i), teamOf(p)); sc.vars[`got_${p}`] = 0; sc.vars[`half_${p}`] = 0;
        w.bus.emit({ type: "scheme_news", t: tick, scheme: "special", text: `HALF-TIME: THE ${TOKENS[i - 1].name.toUpperCase()} HAS WORN OFF ${sideName(w, teamOf(p)).toUpperCase()}` });
      }
    }
    // He's in the ground before kick-off with their drinks already served: the big screen shows him his work.
    if (sc.vars.got_away && sc.vars.tv !== sc.vars.served_away && m?.phase === "pre" && inGround(w) && tick > sc.vars.served_away + 60 * 4) { const id = stateOf("away", sc.vars.got_away); if (SCREEN[id]) screen(w, sc, id); else sc.vars.tv = sc.vars.served_away; }

    // What he says once the cut's over.
    if (sc.vars.lineAt && tick >= sc.vars.lineAt) {
      w.bus.emit({ type: "scheme_line", t: tick, text: sc.vars.line === 1 ? "Heh heh heh." : sc.vars.line === 2 ? "...Wrong pipe. That's ours." : "Get that down you, lads." });
      sc.vars.lineAt = 0;
    }

    // Ronson, fed, leaves something where he ate. The machine takes anything.
    const dg = st.dog, dog = dg ? s.actors[dg.id] : undefined;
    if (dg && dog && (dg.eatUntil ?? 0) > tick && sc.vars.ate !== dg.eatUntil && (sc.vars.filths ?? 0) < 3) { sc.vars.ate = dg.eatUntil!; sc.vars.filthAt = dg.eatUntil! + 60 * 5; }
    if (sc.vars.filthAt && tick >= sc.vars.filthAt && dog) {
      sc.vars.filthAt = 0; sc.vars.filths = (sc.vars.filths ?? 0) + 1;
      const it = spawnItem(s, "ronson_filth", { k: "ground", x: dog.x - 0.5, y: dog.y + 0.3 });
      if (dist(pc, dog) < 14) learn(w, DEF, sc, "filth", true);
      w.bus.emit({ type: "special_filth", t: tick, item: it.id, x: dog.x, y: dog.y });
    }
  },
  things: (w, sc) => {
    const out: Thing[] = [], sp = plantSpots(), tick = w.state.tick;
    if (sc.vars.off) return out;
    const live = PIPES.filter((p) => sc.vars[`in_${p}`]).sort((a, b) => sc.vars[`due_${a}`] - sc.vars[`due_${b}`]);
    // One short board, and only when it has something to say that the button doesn't: when what's loaded is
    // served; or, once the free tin's gone and his hands are empty, what else the thing will take.
    let board: string | undefined;
    if (live.length) board = `${live.length > 1 ? "BOTH PIPES" : PIPE_NAME[live[0]]} · SERVED IN ${mmss(sc.vars[`due_${live[0]}`] - tick)}`;
    else if (sc.clues.pipes && !sc.vars.crate && !holding(w)) board = "ALSO TAKES SYRUP, POWDER, WORSE";
    out.push({ x: sp.cx, y: sp.y1, z: 2.5, board, mark: sc.clues.pipes ? (live.length ? "loaded" : "takes anything") : "where's that go?" });
    if (!sc.clues.pipes) return out;
    // Where the other tokens are, for a man who goes looking (Instinct).
    const who = (f: (a: Actor) => boolean) => Object.values(w.state.actors).find((a) => a.npc && !a.dead && f(a));
    for (const [shop, label] of [["pub", "Rocket Tonic, £4"], ["charity", "Sleepy Syrup, £5"], ["surplus", "Dodgy Electrolytes, £6"]] as const) { const a = who((q) => q.npc!.shop === shop); if (a) out.push({ x: a.x, y: a.y, z: 1.9, mark: label }); }
    const dg = w.state.stadium!.dog, dog = dg ? w.state.actors[dg.id] : undefined;
    if (dog && !(sc.vars.filths ?? 0)) out.push({ x: dog.x, y: dog.y, z: 1.1, mark: "feed him. Then wait" });
    return out;
  },
};

// ---------------------------------------------------------------- the two preparations

const holding = (w: World) => { const pc = pcOf(w); return !!pc && carried(w, pc).some((i) => tokenIdx(i)); };
function missions(): void {
  // Started once he's had a proper look at the pipes (the only reason anyone would).
  defineMission({
    id: "special", scheme: "special", title: "The Visitors' Special",
    buys: "Their drinks have something in them. They play on whatever went in the pipe.",
    hits: "them", lands: "at kick-off: they've drunk it",
    on: () => PACE.calm,
    stages: [
      { text: "Look at the pipes", done: (_w, sc) => !!sc?.clues.pipes },
      { text: "Take a Rocket Tonic from the crate, or find something worse", done: (w, sc) => holding(w) || !!sc?.vars.put_away },
      { text: "Put it in the VISITORS pipe", done: (_w, sc) => !!sc?.vars.put_away },
      { text: "Wait for their drinks to be served", done: (_w, sc) => !!sc?.vars.done_away },
    ],
    over: (w) => w.state.match?.phase === "finished",
  });
  // Started by putting something in England's pipe.
  defineMission({
    id: "home", scheme: "special", title: "Home Advantage",
    buys: "England play on whatever went in their pipe. It can go wrong.",
    hits: "us", lands: "at kick-off: they've drunk it",
    on: () => PACE.calm,
    stages: [
      { text: "Put something in the HOME pipe", done: (_w, sc) => !!sc?.vars.put_home },
      { text: "Wait for England's drinks to be served", done: (_w, sc) => !!sc?.vars.done_home },
    ],
    over: (w) => w.state.match?.phase === "finished",
  });
}

export function installSpecial(): void { defineScheme(DEF); }
