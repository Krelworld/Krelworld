// PREPARATIONS: where matches get fixed (bible section 11). What used to be a works on the plaza is now in the
// rooms behind the Main Stand, behind the access the game already has (roles.ts says who belongs in each):
//
//   ROOM                         THING               MAIN BUTTON                                 STATE IT WRITES (fstates.ts)
//   each dressing room           tactics board       Pin ALL OUT ATTACK / PARK THE BUS /         shape: attack, bus, keeper
//                                                    MARK THEIR KEEPER
//                                tape player         Play (them) MANNERS / TEAMWORK / ME ME ME / talk: polite, team, me, kill, drill
//                                                    KILL / DISCIPLINE
//   kit room (a rack a side)     boots               Spring their boots                          springs
//                                celebration card    Issue the celebration programme             party
//   match officials' room        VAR telex           Complain about England / the visitors       VAR on that side
//
// Whatever is set off in a dressing room is that room's team's, all of them; a boot rack is its side's; the telex
// has a key for each. There is nothing to carry and nowhere to send it: it is in the room, and comes into force at
// kick-off, or once the match is on at the next break; VAR at once. A later one from the same thing replaces the
// earlier for that side. A formation or a team talk lasts the half it lands for. Getting into the room is the cost.
// What the states do is the football's own business (football/prep.ts, ai.ts). Game build only (`PACE.calm`).
//
// Events: prep_sent { source, kind, team, label, first, when }, prep_landed { source, kind, team, label, x, y },
//   prep_on { source, kind, team, label, ids }, prep_wasted { source, kind, label, why }.
//   The combinations' first time: fcombo (as fstates.ts's).
import type { Actor, Id } from "../core/types";
import type { World } from "../core/world";
import type { TeamIdx } from "../football/types";
import { linkCause, rootCause } from "./cause";
import { setManState, setVar, sideName, type ManStateId } from "./fstates";
import { FIXTURES, PACE, VENUE } from "./layout";
import { defineMission, type Prep } from "./missions";
import { defineScheme, type SchemeAction, type SchemeDef, type Thing } from "./schemes";
import { crime } from "./security";

export type Source = "board" | "tape" | "boots" | "card" | "telex";
export const SOURCES: Source[] = ["board", "tape", "boots", "card", "telex"];
/** What each thing can do, in the order it is laid out (left to right as you read it). */
export const KINDS: Record<Source, string[]> = {
  board: ["attack", "bus", "keeper"],
  tape: ["polite", "team", "me", "kill", "drill"],
  boots: ["springs"],
  card: ["party"],
  telex: ["var"],
};
/** What is written on each card, tape and key. */
export const CARD: Record<string, string> = {
  springs: "SPRINGS", attack: "ALL OUT ATTACK", bus: "PARK THE BUS", keeper: "MARK THEIR KEEPER", party: "CELEBRATE EVERYTHING",
  polite: "MANNERS", team: "TEAMWORK", me: "ME ME ME", kill: "KILL", drill: "DISCIPLINE", var: "VAR COMPLAINT",
};
const sourceOf = (kind: string): Source => SOURCES.find((m) => KINDS[m].includes(kind))!;
const STATE_OF: Record<Source, ManStateId | "var"> = { boots: "springs", board: "shape", card: "party", tape: "talk", telex: "var" };
/** A formation or a team talk lasts the half it lands for: at the break the manager sorts it out. */
const HALF: Record<Source, boolean> = { board: true, tape: true, boots: false, card: false, telex: false };
/** The main button, thing by thing. (Four words at most: the button shows the first four.) */
const LABEL: Record<string, string> = {
  attack: "Pin ALL OUT ATTACK", bus: "Pin PARK THE BUS", keeper: "Pin MARK THEIR KEEPER",
  polite: "Play them MANNERS", team: "Play them TEAMWORK", me: "Play ME ME ME", kill: "Play them KILL", drill: "Play them DISCIPLINE",
  springs: "Spring their boots", party: "Issue the celebration programme",
};
/** What it does to the side whose it is. */
const DOES: Record<string, string> = {
  springs: "Springs in their boots: they bounce, they fly, they land on their faces. Headers are theirs.",
  attack: "They play up front and never come back, until it costs them a goal.",
  bus: "They stand in their own box and never leave it.",
  keeper: "They stand round the other side's keeper. All game.",
  party: "They celebrate passes, throw-ins and nothing at all, and stop playing to do it.",
  polite: "Manners: they wait their turn to tackle and hand the ball over if asked.",
  team: "Teamwork: nobody shoots till they've strung six passes together.",
  me: "Me me me: nobody passes. Shots from anywhere.",
  kill: "Kill: they go in like animals. Fouls, cards.",
  drill: "Discipline: they hold their places like soldiers. Nobody chases anything.",
  var: "VAR reviews every goal they score, and their penalties. Most don't survive it.",
};
/** What it is, if a steward or anybody else who works here sees him at it (security.ts: cheek, not a capital crime). */
const OFFENCE: Record<Source, string> = {
  board: "tampering with a team's tactics board", tape: "tampering with a team talk", boots: "tampering with a team's boots",
  card: "tampering with a team's kit", telex: "filing a false VAR complaint",
};
/** What was done, in a word (the strip). */
export const DONE_WORD: Record<Source, string> = { board: "PINNED UP", tape: "PLAYING", boots: "SPRUNG", card: "HANDED OUT", telex: "FILED" };
const WHERE: Record<Source, string> = { board: "pinned up in the dressing room", tape: "played in the dressing room", boots: "in the kit room", card: "from the kit room", telex: "filed in the officials' room" };

// ------------------------------------------------------------------ where everything is

/** One place to stand and press: a card on a board, a tape in the rack, a rack's boots or its card, a telex key. */
export interface Slot {
  source: Source; kind: string; team: TeamIdx; room: string;
  /** The thing itself (its face), where to stand at it, and how far along it he may be off. */
  x: number; y: number; stand: { x: number; y: number }; reach: number;
}
export interface Fixture {
  source: "board" | "tape" | "rack" | "telex"; team?: TeamIdx; room: string;
  /** Its middle, its width, and its face (the side he stands on). Solid ones: y0..y1 and a height. */
  x: number; w: number; y: number; y0?: number; y1?: number; h?: number;
  slots: Slot[];
}
const mx = (x: number) => (VENUE.id === "sf" ? -x : x);
/** Where everything is at this ground (the semi-final mirrors x; the officials' room is the same at both). */
export function prepFixtures(): Fixture[] {
  const F = FIXTURES, out: Fixture[] = [];
  const area = (id: string) => VENUE.areas.find((a) => a.id === id);
  for (const team of [0, 1] as TeamIdx[]) {
    const room = team === 0 ? "dress_home" : "dress_away", a = area(room);
    // The board is on the back wall (the dressing rooms' stands 0.42 m north of the area: interiors.ts).
    const bx = mx(team === 0 ? F.board.home : F.board.away), by = (a?.y ?? -60) - 0.39;
    out.push({ source: "board", team, room, x: bx, w: F.board.w, y: by,
      slots: KINDS.board.map((kind, i) => ({ source: "board" as const, kind, team, room, x: bx + F.board.cards[i], y: by, stand: { x: bx + F.board.cards[i], y: F.board.standY }, reach: 0.47 })) });
    // The tape player's table: he stands on its north side, the tapes racked along its south edge.
    const tx = mx(team === 0 ? F.tape.home : F.tape.away);
    out.push({ source: "tape", team, room, x: tx, w: F.tape.w, y: F.tape.y0, y0: F.tape.y0, y1: F.tape.y1, h: F.tape.h,
      slots: KINDS.tape.map((kind, i) => ({ source: "tape" as const, kind, team, room, x: tx + F.tape.slots[i], y: F.tape.y1, stand: { x: tx + F.tape.slots[i], y: F.tape.standY }, reach: 0.3 })) });
    // The boot racks, in the kit room.
    const rx = mx(team === 0 ? F.rack.home : F.rack.away);
    out.push({ source: "rack", team, room: "kitroom", x: rx, w: F.rack.w, y: F.rack.y1, y0: F.rack.y0, y1: F.rack.y1, h: F.rack.h, slots: [
      { source: "boots", kind: "springs", team, room: "kitroom", x: rx + F.rack.boots, y: F.rack.y1, stand: { x: rx + F.rack.boots, y: F.rack.standY }, reach: 0.42 },
      { source: "card", kind: "party", team, room: "kitroom", x: rx + F.rack.card, y: F.rack.y1, stand: { x: rx + F.rack.card, y: F.rack.standY }, reach: 0.42 },
    ] });
  }
  // The telex: England's key on the left, the visitors' on the right.
  const T = F.telex;
  out.push({ source: "telex", room: "ref_room", x: T.x, w: T.w, y: T.y1, y0: T.y0, y1: T.y1, h: T.h,
    slots: ([0, 1] as TeamIdx[]).map((team) => ({ source: "telex" as const, kind: "var", team, room: "ref_room", x: T.x + T.keys[team], y: T.y1, stand: { x: T.x + T.keys[team], y: T.standY }, reach: 0.5 })) });
  return out;
}
let cache: { id: string; fixtures: Fixture[]; slots: Slot[] } | null = null;
function laidOut() {
  if (cache?.id !== VENUE.id) { const fixtures = prepFixtures(); cache = { id: VENUE.id, fixtures, slots: fixtures.flatMap((f) => f.slots) }; }
  return cache;
}
export const prepSlots = (): Slot[] => laidOut().slots;
/** The slot for a thing and a side (the view's, the tests'). */
export const slotOf = (kind: string, team: TeamIdx): Slot => prepSlots().find((q) => q.kind === kind && q.team === team)!;

const free = (w: World, pc: Actor) => pc.id === w.state.stadium!.pc && !pc.seated && !pc.hiddenIn && !pc.heldBy && !pc.roof && !pc.dead;
/** The one he's stood at, if any: in front of it, within reach along it. */
export function slotAt(pc: Actor): Slot | null {
  let best: Slot | null = null, bd = 1e9;
  for (const q of prepSlots()) {
    if (Math.abs(pc.y - q.stand.y) > 0.8) continue;
    const d = Math.abs(pc.x - q.stand.x);
    if (d < q.reach && d < bd) { bd = d; best = q; }
  }
  return best;
}

// ------------------------------------------------------------------ the state

export interface Product { source: Source; kind: string; team: TeamIdx; t0: number; cause?: number }
export interface PrepState {
  /** Set off, waiting for kick-off or the break. */
  waiting: Product[];
  /** In force: what, on whom, from when; `upto` the half it lasts (a formation, a team talk). */
  done: (Product & { ids: Id[]; on: number; upto?: number })[];
  /** The tick he first set anything off today, and the tick each thing was last worked (the view; `source` + team). */
  first?: number;
  workAt: Record<string, number>;
}
const ps = (w: World) => w.state.stadium!.prep;
/** He hasn't used any of them yet. */
export const untried = (w: World) => { const p = ps(w); return !!p && !p.first; };
/** The period a thing put in force now will be played in. */
const halfOf = (w: World) => { const m = w.state.match; return !m || m.phase === "pre" ? 1 : m.phase === "break" ? m.period + 1 : m.period; };
/** What a thing shows for a side just now: the card that's up, the tape that's in, whether the boots are sprung. */
export function prepCurrent(w: World, source: Source, team: TeamIdx): { kind: string; state: "waiting" | "on"; t0: number } | null {
  const p = ps(w);
  if (!p) return null;
  const wq = p.waiting.find((q) => q.source === source && q.team === team);
  if (wq) return { kind: wq.kind, state: "waiting", t0: wq.t0 };
  const d = p.done.find((q) => q.source === source && q.team === team && (q.upto === undefined || halfOf(w) <= q.upto));
  return d ? { kind: d.kind, state: "on", t0: d.t0 } : null;
}

const refuse = (w: World, pc: Actor, arg: string, reason: string): void => {
  w.bus.emit({ type: "action_failed", t: w.state.tick, action: { verb: "scheme", actor: pc.id, arg: `prep:${arg}` }, reason });
};
const label = (w: World, team: TeamIdx) => sideName(w, team) || (team === 0 ? "England" : "The visitors");
/** The starters still playing. */
function men(w: World, team: TeamIdx): Actor[] {
  const m = w.state.match;
  return m ? m.teams[team].squad.map((id) => w.state.actors[id]).filter((a) => a?.fb && a.fb.status === "playing" && !a.fb.controlled) : [];
}

// ------------------------------------------------------------------ doing it

/** When what's set off now takes hold. */
function whenLands(w: World, kind: string): string {
  const m = w.state.match, half = HALF[sourceOf(kind)];
  if (kind === "var") return "From now.";
  if (!m || m.phase === "pre") return half ? "From kick-off, for the first half." : "From kick-off.";
  if (m.phase === "break") return half ? "From the restart, for that half." : "From the restart.";
  return half ? "From the next break, for a half." : "From the next break.";
}
/** The first link of the chain he gets the credit for. */
function headline(source: Source, kind: string, who: string): string {
  const W = who.toUpperCase();
  return source === "board" ? `GROZZ PINS UP ${CARD[kind]} FOR ${W}` : source === "tape" ? `GROZZ PLAYS ${W} THE ${CARD[kind]} TAPE`
    : source === "boots" ? `GROZZ PUTS SPRINGS IN ${W}'S BOOTS` : source === "card" ? `GROZZ GIVES ${W} THE CELEBRATION PROGRAMME` : `GROZZ FILES A VAR COMPLAINT ABOUT ${W}`;
}

function setOff(w: World, pc: Actor, slot: Slot): void {
  const s = w.state, p = ps(w)!, { source, kind, team } = slot, m = s.match, tick = s.tick, aid = actionId(kind, team);
  if (m?.phase === "finished") return refuse(w, pc, aid, "It's over. Nobody's reading anything now.");
  if (prepCurrent(w, source, team)?.kind === kind) return refuse(w, pc, aid, "That's already done.");
  const first = !p.first, who = label(w, team);
  const cause = rootCause(w, headline(source, kind, who), { x: slot.x, y: slot.y }, "process");
  // A later one from the same thing replaces what was waiting there.
  p.waiting = p.waiting.filter((q) => !(q.source === source && q.team === team));
  p.waiting.push({ source, kind, team, t0: tick, cause });
  p.workAt[`${source}${team}`] = tick;
  if (first) p.first = tick;
  // It is in the room: sent and landed are the same moment (the menu, the commentators and the strips go by these).
  w.bus.emit({ type: "prep_sent", t: tick, source, kind, team, label: who, first, when: whenLands(w, kind) });
  w.bus.emit({ type: "prep_landed", t: tick, source, kind, team, label: who, x: slot.x, y: slot.y });
  w.bus.emit({ type: "scheme_did", t: tick, scheme: "prep", what: kind, x: slot.x, y: slot.y });
  // Seen at it by somebody who works here: they clock him, and whatever he's dressed as is blown (security.ts, roles.ts).
  crime(w, pc, OFFENCE[source], 1, undefined, false);
  settle(w);
}

/** Into force: the side's men as they are now, the state written. */
function apply(w: World, q: Product): void {
  const s = w.state, p = ps(w)!, { team, source } = q, who = label(w, team);
  const ids = men(w, team).map((a) => a.id);
  if (!ids.length) { w.bus.emit({ type: "prep_wasted", t: s.tick, source, kind: q.kind, label: who, why: "nobody to give it to" }); return; }
  const st = STATE_OF[source], cause = `${CARD[q.kind]}, ${WHERE[source]}`, upto = HALF[source] ? halfOf(w) : undefined;
  if (st === "var") setVar(w, team, null, "the lot", cause);
  else setManState(w, st, q.kind, team, ids, "the lot", cause, upto);
  // What this thing did to this side before, it no longer does.
  p.done = p.done.filter((d) => !(d.source === source && d.team === team));
  p.done.push({ ...q, ids, on: s.tick, upto });
  if (q.cause !== undefined) linkCause(w, q.cause, q.kind === "var" ? `VAR NOW WATCHING ${who.toUpperCase()}` : `${who.toUpperCase()}: ${CARD[q.kind]}`, slotOf(q.kind, team), "process");
  w.bus.emit({ type: "prep_on", t: s.tick, source, kind: q.kind, team, label: who, ids });
}

/** What's waiting for its moment: before kick-off it is in force from the start; once it's on, at a break; VAR at once. */
function settle(w: World): void {
  const p = ps(w), m = w.state.match;
  if (!p || !m || !p.waiting.length) return;
  const now = m.phase === "pre" || m.phase === "break";
  for (let i = 0; i < p.waiting.length; i++) {
    const q = p.waiting[i];
    if (m.phase === "finished") { w.bus.emit({ type: "prep_wasted", t: w.state.tick, source: q.source, kind: q.kind, label: label(w, q.team), why: "full time" }); p.waiting.splice(i--, 1); continue; }
    if (!now && q.source !== "telex") continue;
    p.waiting.splice(i--, 1);
    apply(w, q);
  }
}
/** Every tick (cheap: returns at once with nothing waiting). */
export function stepPrep(w: World): void { if (ps(w)?.waiting.length) settle(w); }

// ------------------------------------------------------------------ the combinations, told the first time

const COMBO: Record<string, { name: string; text: string; call: string }> = {
  fb_orbit: { name: "INTO THE CROWD", text: "Springs and celebrations: a backflip clean over the boards. He's in the crowd.", call: "orbit" },
  fb_routine: { name: "THE ROUTINE", text: "Celebrations and a decoy: all of them at the corner flag. The keeper too.", call: "routine" },
  fb_var_gridlock: { name: "VAR GRIDLOCK", text: "VAR and a decoy: VAR can't work out which ball. Nothing given till the break.", call: "gridlock" },
  fb_trampoline: { name: "THE TRAMPOLINE", text: "Springs and the bus: their box is a trampoline. Shots come back out.", call: "trampoline" },
};
const hooked = new WeakSet<object>();
export function installPrepWatch(w: World): void {
  if (hooked.has(w.bus)) return;
  hooked.add(w.bus);
  w.bus.on((e) => {
    const c = COMBO[e.type], st = w.state.stadium;
    // ALL OUT ATTACK lasts until it has cost them a goal: their manager tears the sheet off the board. (Until 3 Dec it
    // lasted the half whatever happened, and England won 26 matches in 30 against it alone; the owner: "make single
    // preparations slightly less OP". Now 21 in 30: tools/prep-balance.ts.)
    if (e.type === "fb_goal" && st?.prep && (e.team === 0 || e.team === 1)) {
      const lost = (e.team === 0 ? 1 : 0) as TeamIdx, period = w.state.match?.period ?? 1;
      const x = (st.mstates ?? []).find((q) => q.id === "shape" && q.kind === "attack" && q.team === lost && (q.upto === undefined || period <= q.upto));
      if (x) {
        x.upto = 0;
        for (const d of st.prep.done) if (d.source === "board" && d.kind === "attack" && d.team === lost) d.upto = 0;
        w.bus.emit({ type: "prep_off", t: w.state.tick, source: "board", kind: "attack", team: lost, label: label(w, lost) });
      }
    }
    if (!c || !st?.prep) return;
    const k = `prC_${e.type}`;
    if (st.flags[k]) return;
    st.flags[k] = w.state.tick;
    w.bus.emit({ type: "fcombo", t: w.state.tick, id: c.call, name: c.name, team: e.team, text: c.text, call: c.text, prep: true });
  });
}

// ------------------------------------------------------------------ the scheme: actions, the line over the button

const actionId = (kind: string, team: TeamIdx) => (kind === "var" ? `var${team}` : `set_${kind}`);
function actions(): SchemeAction[] {
  const at = (w: World, pc: Actor, kind: string, team?: TeamIdx) => {
    if (!ps(w) || !free(w, pc) || w.state.match?.phase === "finished") return false;
    const q = slotAt(pc);
    // (Not on offer while it is the one that's up: the board, the deck and the rack show that it is.)
    return !!q && q.kind === kind && (team === undefined || q.team === team) && prepCurrent(w, q.source, q.team)?.kind !== kind;
  };
  const run = (w: World, pc: Actor) => { const q = slotAt(pc); if (q) setOff(w, pc, q); };
  const out: SchemeAction[] = Object.keys(LABEL).map((kind) => ({
    id: `set_${kind}`, label: LABEL[kind], hint: "", priority: 82,
    can: (w, pc) => (at(w, pc, kind) ? null : "no"), run,
  }));
  for (const team of [0, 1] as TeamIdx[]) out.push({
    id: `var${team}`, label: team === 0 ? "Complain about England" : "Complain about the visitors", hint: "", priority: 82,
    can: (w, pc) => (at(w, pc, "var", team) ? null : "no"), run,
  });
  return out;
}

/** What pressing it will do, for the line over the button (outcomes.ts). Null: not one of this file's. */
export function prepHint(w: World, pc: Actor, arg: string | undefined): string | null {
  const [sid, aid] = (arg ?? "").split(":");
  if (sid !== "prep") return null;
  if (!ps(w)) return "";
  const v = /^var([01])$/.exec(aid ?? ""), kind = v ? "var" : /^set_(\w+)$/.exec(aid ?? "")?.[1];
  if (!kind || !DOES[kind]) return "";
  // Whose it is: the side whose room, rack or key he's stood at.
  const q = slotAt(pc), team = v ? (Number(v[1]) as TeamIdx) : q?.kind === kind ? q.team : undefined;
  return `${team === undefined ? "" : `${label(w, team)}. `}${DOES[kind]} ${whenLands(w, kind)}`;
}

// ------------------------------------------------------------------ the scheme and the lines in the pause menu

const MARK: Record<Fixture["source"], string> = { board: "their formation", tape: "their team talk", rack: "their boots", telex: "complaints to VAR" };
const DEF: SchemeDef = {
  id: "prep", title: "Preparations",
  on: () => PACE.calm,
  clues: [], conds: [], variants: [],
  actions: actions(),
  init: (w) => { w.state.stadium!.prep = { waiting: [], done: [], workAt: {} }; },
  step: () => {},
  things: (w) => {
    const out: Thing[] = [];
    if (!ps(w) || w.state.match?.phase === "finished") return out;
    for (const f of laidOut().fixtures) out.push({ x: f.x, y: f.y, z: f.source === "board" ? 2.7 : 2.2, mark: MARK[f.source] });
    return out;
  },
};

/** Everything he's set off, oldest first: where it has got to. */
function products(w: World): (Product & { where: "waiting" | "done" })[] {
  const p = ps(w);
  if (!p) return [];
  return [...p.done.map((q) => ({ ...q, where: "done" as const })), ...p.waiting.map((q) => ({ ...q, where: "waiting" as const }))].sort((a, b) => a.t0 - b.t0);
}
/** What each does, in the fewest words (the menu's line). */
const EFFECT: Record<string, string> = {
  springs: "they bounce, fly and fall over", attack: "up front, never back, till it costs a goal", bus: "all in their own box", keeper: "stood round the other keeper",
  party: "celebrate everything", polite: "too polite to tackle", team: "pass, won't shoot", me: "won't pass, shoot from anywhere",
  kill: "out to hurt people", drill: "stand in their places", var: "every goal reviewed",
};
/** The pause menu's one entry for all of it: each thing set off, on whom, and when it is in force. */
function liveLine(w: World): Partial<Pick<Prep, "what" | "who" | "state" | "note">> {
  const m = w.state.match, all = products(w);
  if (!all.length || !m) return {};
  const pre = m.phase === "pre", over = m.phase === "finished";
  const what = all.map((q) => `${CARD[q.kind]} → ${label(w, q.team)}: ${EFFECT[q.kind]}${HALF[q.source] ? " (a half)" : ""}`).join("; ") + ".";
  const sides = [...new Set(all.map((q) => q.team))].map((t) => sideName(w, t)).join(" and ");
  const waiting = all.some((q) => q.where === "waiting");
  const state: Prep["state"] = over ? "off" : pre || waiting ? "ready" : "landed";
  const note = pre ? "In force from kick-off (VAR from now)." : waiting ? "In force from the next break." : "In the match. A formation or a team talk lasts the half.";
  return { what, who: sides, state, note };
}
function missions(): void {
  defineMission({
    id: "prep", scheme: "prep", title: "Preparations",
    buys: "Whatever you set off, they play with it.",
    hits: "them", lands: "at kick-off, or the next break; VAR at once",
    on: () => PACE.calm,
    stages: [
      { text: "Set something off in a dressing room, the kit room or the officials' room", done: (w) => products(w).length > 0 },
      { text: "Wait for kick-off", done: (w) => products(w).some((q) => q.where === "done") && w.state.match?.phase !== "pre" },
    ],
    over: (w) => w.state.match?.phase === "finished",
    live: liveLine,
  });
}

export function installPrep(): void { defineScheme(DEF); missions(); }
