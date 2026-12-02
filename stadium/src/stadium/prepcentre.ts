// THE PREPARATION CENTRE (WP7, bible section 11; docs/WP7_BUILD_SPEC.md). A works building on the plaza by the pub:
// five machines inside, and a dial that says who gets what they make:
//
//   MACHINE          WINDOWS (main button)                                  STATE IT WRITES (fstates.ts)
//   boot press       Spring the boots                                       springs
//   tactics printer  Print ALL OUT ATTACK / PARK THE BUS / MARK THEIR KEEPER shape: attack, bus, keeper
//   programmer       Programme the celebrations                             party
//   gramophone       Play MANNERS / TEAMWORK / ME ME ME / KILL / DISCIPLINE  talk: polite, team, me, kill, drill
//   VAR telex        File a VAR complaint                                   VAR on that side (or those men)
//
// The dial (WHO GETS IT) points at one of ten plates: a side, its defence, midfield or attack, or its star.
// Pressing at a window sends the product up the tube (a few seconds; one at a time a machine). It reaches the
// side's dressing room (VAR: the officials' room) and is put into force at kick-off, or once the match is on, at
// the next break; VAR at once. A later product from the same machine replaces the earlier for the men it names.
// What the states do is the football's own business (football/prep.ts, ai.ts). Game build only (`PACE.calm`).
//
// Events: prep_dial { plate, label }, prep_sent { machine, kind, plate, label, t0, t1, first },
//   prep_landed { machine, kind, plate, label, team, x, y }, prep_on { machine, kind, plate, label, team, ids },
//   prep_wasted { machine, kind, label, why }. The combinations' first time: fcombo (as fstates.ts's).
import type { Actor, Id } from "../core/types";
import type { World } from "../core/world";
import type { TeamIdx } from "../football/types";
import { linkCause, rootCause } from "./cause";
import { setManState, setVar, sideName, type ManStateId } from "./fstates";
import { chance, pick } from "../core/rng";
import { PACE, PREPCENTRE, VENUE } from "./layout";
import { say as say0 } from "./npc";
import { defineMission, type Prep } from "./missions";
import { defineScheme, type SchemeAction, type SchemeDef, type Thing } from "./schemes";

export type Machine = "press" | "printer" | "programmer" | "gramophone" | "telex";
export const MACHINES: Machine[] = ["press", "printer", "programmer", "gramophone", "telex"];
/** What each window makes, machine by machine, in window order (left to right). */
export const WINDOWS: Record<Machine, string[]> = {
  press: ["springs"],
  printer: ["attack", "bus", "keeper"],
  programmer: ["party"],
  gramophone: ["polite", "team", "me", "kill", "drill"],
  telex: ["var"],
};
/** The machines' names as painted on them. */
export const MACHINE_NAME: Record<Machine, string> = {
  press: "THE BOOT PRESS", printer: "THE TACTICS PRINTER", programmer: "THE CELEBRATION PROGRAMMER", gramophone: "THE TEAM TALK GRAMOPHONE", telex: "THE VAR TELEX",
};
/** What is painted on each window's card. */
export const CARD: Record<string, string> = {
  springs: "SPRINGS", attack: "ALL OUT ATTACK", bus: "PARK THE BUS", keeper: "MARK THEIR KEEPER", party: "CELEBRATE EVERYTHING",
  polite: "MANNERS", team: "TEAMWORK", me: "ME ME ME", kill: "KILL", drill: "DISCIPLINE", var: "VAR COMPLAINT",
};
const machineOf = (kind: string): Machine => MACHINES.find((m) => WINDOWS[m].includes(kind))!;
const STATE_OF: Record<Machine, ManStateId | "var"> = { press: "springs", printer: "shape", programmer: "party", gramophone: "talk", telex: "var" };
/** The main button, window by window. */
const LABEL: Record<string, string> = {
  springs: "Spring the boots", attack: "Print ALL OUT ATTACK", bus: "Print PARK THE BUS", keeper: "Print MARK THEIR KEEPER", party: "Programme the celebrations",
  polite: "Play MANNERS", team: "Play TEAMWORK", me: "Play ME ME ME", kill: "Play KILL", drill: "Play DISCIPLINE", var: "File a VAR complaint",
};
/** What it does to whoever gets it ("they" are the men named on the dial). */
const DOES: Record<string, string> = {
  springs: "Springs in their boots: they bounce, they fly, they land on their faces. Headers are theirs.",
  attack: "They play up front and never come back.",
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

// ------------------------------------------------------------------ the dial

export const GROUPS = ["lot", "def", "mid", "fwd", "star"] as const;
export type Group = (typeof GROUPS)[number];
export const PLATES = 10;
/** Plate 0..9: Portugal first (the obvious target), then England. */
export const plateTeam = (p: number): TeamIdx => (p < 5 ? 1 : 0);
export const plateGroup = (p: number): Group => GROUPS[p % 5];
const GROUP_WORD: Record<Group, string> = { lot: "the lot", def: "defence", mid: "midfield", fwd: "attack", star: "star" };
const ROLE: Record<Group, string | null> = { lot: null, def: "DEF", mid: "MID", fwd: "FWD", star: null };

/** The men a plate names just now (starters still playing; their star if he is). */
export function plateMen(w: World, p: number): Actor[] {
  const m = w.state.match;
  if (!m) return [];
  const g = plateGroup(p), role = ROLE[g];
  return m.teams[plateTeam(p)].squad.map((id) => w.state.actors[id]).filter((a) => a?.fb && a.fb.status === "playing" && !a.fb.controlled
    && (g === "lot" || (g === "star" ? a.fb.star : a.fb.role === role)));
}
const starOf = (w: World, t: TeamIdx) => { const m = w.state.match; return m?.teams[t].squad.map((id) => w.state.actors[id]).find((a) => a?.fb?.star); };
/** "Portugal's defence", "England's star (No. 10)", "Portugal: the lot". */
export function plateLabel(w: World, p: number): string {
  const side = sideName(w, plateTeam(p)) || (plateTeam(p) === 0 ? "England" : "They"), g = plateGroup(p);
  if (g === "lot") return `${side}: the lot`;
  if (g === "star") { const st = starOf(w, plateTeam(p)); return `${side}'s star${st?.fb ? ` (No. ${st.fb.number})` : ""}`; }
  return `${side}'s ${GROUP_WORD[g]}`;
}
/** For the plates painted on the dial (and the view's lit plate). */
export const plateShort = (w: World, p: number): string => `${(w.state.match?.teams[plateTeam(p)].short ?? (plateTeam(p) === 0 ? "ENG" : "OPP"))}: ${plateGroup(p) === "lot" ? "THE LOT" : plateGroup(p) === "star" ? "STAR" : GROUP_WORD[plateGroup(p)].toUpperCase()}`;

// ------------------------------------------------------------------ the state

export interface Product { machine: Machine; kind: string; plate: number; t0: number; t1: number; cause?: number }
export interface PrepState {
  /** Which plate the dial points at. */
  dial: number;
  dialAt?: number;
  /** In the tube now: arrives at t1. */
  tube: Product[];
  /** Arrived, waiting for kick-off or the break. */
  waiting: Product[];
  /** In force: what, at whom, from when. */
  done: (Product & { team: TeamIdx; ids: Id[]; on: number })[];
  /** Tick each machine was first used (its cut-away is shown once), and last worked (the view). */
  used: Partial<Record<Machine, number>>;
  workAt: Partial<Record<Machine, number>>;
}
const ps = (w: World) => w.state.stadium!.prep;
const TUBE_FIRST = 7, TUBE_AFTER = 5;
const CUT_MACHINE = 1.6, CUT_ROOM = 3.2;
const REACH = 0.9;

const mx = (x: number) => (VENUE.id === "sf" ? -x : x);
/** Where everything is at this ground (the semi-final mirrors x). */
export function prepSpots() {
  const P = PREPCENTRE, flip = VENUE.id === "sf";
  const machines = MACHINES.map((id) => {
    const mc = P.machines[id], y0 = mc.y0 ?? P.y0, y1 = mc.y1 ?? P.y1, standY = mc.standY ?? P.standY;
    return {
      id, x0: Math.min(mx(mc.x0), mx(mc.x1)), x1: Math.max(mx(mc.x0), mx(mc.x1)), y0, y1, standY, h: mc.h,
      /** Each window: what it makes, where it is on the machine's front, and where to stand at it. */
      windows: mc.windows.map((x, i) => ({ kind: WINDOWS[id][i], x: mx(x), y: y1, stand: { x: mx(x), y: standY } })),
    };
  });
  const B = P.building;
  return {
    flip, y0: P.y0, y1: P.y1, standY: P.standY, machines,
    /** The building's outline and its doorway (in the south wall). */
    building: { x0: Math.min(mx(B.x0), mx(B.x1)), x1: Math.max(mx(B.x0), mx(B.x1)), y0: B.y0, y1: B.y1, h: B.h, door: { x0: Math.min(mx(B.door.x0), mx(B.door.x1)), x1: Math.max(mx(B.door.x0), mx(B.door.x1)), y: B.y1 } },
    gantry: { x0: Math.min(mx(P.gantry.x0), mx(P.gantry.x1)), x1: Math.max(mx(P.gantry.x0), mx(P.gantry.x1)), y: P.gantry.y, z0: P.gantry.z0, z1: P.gantry.z1 },
    dial: { x: mx(P.dial.x), y: P.dial.y, stand: { x: mx(P.dial.stand.x), y: P.dial.stand.y } },
    /** The tube, [x, y, height], from the top of the mast into the outer wall. */
    run: P.run.map(([x, y, z]) => [mx(x), y, z] as [number, number, number]),
    /** Where each product comes out inside the ground (the cut-away looks here): the dressing rooms, the officials' room. */
    rooms: { home: { x: flip ? 19.35 : -19.35, y: -59.6 }, away: { x: flip ? -14.65 : 14.65, y: -59.6 }, ref: { x: -1.12, y: -56.6 } },
  };
}
const roomFor = (kind: string, team: TeamIdx) => { const r = prepSpots().rooms; return kind === "var" ? r.ref : team === 0 ? r.home : r.away; };

const free = (w: World, pc: Actor) => pc.id === w.state.stadium!.pc && !pc.seated && !pc.hiddenIn && !pc.heldBy && !pc.roof && !pc.dead;
/** The window he's stood at, if any: in front of the row, within reach of one. */
export function windowAt(pc: Actor): { machine: Machine; kind: string } | null {
  const sp = prepSpots();
  let best: { machine: Machine; kind: string } | null = null, bd = REACH;
  for (const mc of sp.machines) for (const wd of mc.windows) {
    if (pc.y < mc.y1 - 0.1 || pc.y > mc.standY + 0.9) continue;
    // A machine with one window answers anywhere along its front.
    const d = mc.windows.length === 1 ? Math.max(0, Math.abs(pc.x - (mc.x0 + mc.x1) / 2) - (mc.x1 - mc.x0) / 2) : Math.abs(pc.x - wd.x);
    const lim = mc.windows.length === 1 ? REACH : 0.31;
    if (d < lim && d < bd) { bd = d; best = { machine: mc.id, kind: wd.kind }; }
  }
  return best;
}
const atDial = (pc: Actor) => { const d = prepSpots().dial; return Math.hypot(pc.x - d.x, pc.y - d.y) < 1.5 && !pc.seated; };
/** Stood on the dial's left (as you face it): there the button turns it back. */
const leftOfDial = (pc: Actor) => { const d = prepSpots().dial; return (pc.x - d.x) * (VENUE.id === "sf" ? -1 : 1) < -0.35; };

const refuse = (w: World, pc: Actor, arg: string, reason: string): void => {
  w.bus.emit({ type: "action_failed", t: w.state.tick, action: { verb: "scheme", actor: pc.id, arg: `prep:${arg}` }, reason });
};

// ------------------------------------------------------------------ doing it

function turnDial(w: World, by = 1): void {
  const p = ps(w)!;
  p.dial = (p.dial + by + PLATES) % PLATES; p.dialAt = w.state.tick;
  w.bus.emit({ type: "prep_dial", t: w.state.tick, plate: p.dial, label: plateLabel(w, p.dial) });
}

function send(w: World, pc: Actor, kind: string): void {
  const s = w.state, p = ps(w)!, machine = machineOf(kind), m = s.match, tick = s.tick;
  if (m?.phase === "finished") return refuse(w, pc, `send_${kind}`, "It's over. Nobody's reading anything now.");
  if (p.tube.some((q) => q.machine === machine)) return refuse(w, pc, `send_${kind}`, "It's still going up the tube. Give it a second.");
  if (plateGroup(p.dial) === "star" && !plateMen(w, p.dial).length) return refuse(w, pc, `send_${kind}`, "Their star's not playing. Turn the dial.");
  const first = !p.used[machine];
  const t1 = tick + Math.round((first ? TUBE_FIRST : TUBE_AFTER) * 60);
  const label = plateLabel(w, p.dial), team = plateTeam(p.dial);
  const sp = prepSpots(), mc = sp.machines.find((q) => q.id === machine)!, at = { x: (mc.x0 + mc.x1) / 2, y: mc.y1 };
  const cause = rootCause(w, `GROZZ ${kind === "var" ? "FILES A VAR COMPLAINT ABOUT" : `SENDS ${CARD[kind]} TO`} ${label.toUpperCase()}`, at, "process");
  p.tube.push({ machine, kind, plate: p.dial, t0: tick, t1, cause });
  p.workAt[machine] = tick;
  w.bus.emit({ type: "prep_sent", t: tick, machine, kind, plate: p.dial, label, t0: tick, t1, first });
  w.bus.emit({ type: "scheme_did", t: tick, scheme: "prep", what: kind, x: at.x, y: at.y });
  // The very first send of the day: the camera follows it up the tube and out at the far end. After that the capsule
  // going up the tube, and the strip, say it.
  if (first && !Object.keys(p.used).length) {
    const room = roomFor(kind, team), side = (sideName(w, team) || "THEIR").toUpperCase();
    const cap = kind === "var" ? "MEANWHILE: THE VAR ROOM" : `MEANWHILE: ${side}'S DRESSING ROOM`;
    w.bus.emit({ type: "scheme_play", t: tick, scheme: "prep", variant: kind, beats: [
      { at: 0, ms: CUT_MACHINE * 1000, cut: true, caption: "UP THE TUBE", x: sp.run[0][0], y: sp.run[0][1] + 1.5 },
      { at: (t1 - tick) / 60 - 0.8, ms: CUT_ROOM * 1000, cut: true, caption: cap, x: room.x, y: room.y },
    ] });
  }
  if (first) p.used[machine] = tick;
}

/** Into force: the men named now, the state written. */
function apply(w: World, q: Product): void {
  const s = w.state, p = ps(w)!, team = plateTeam(q.plate), group = GROUP_WORD[plateGroup(q.plate)];
  const men = plateMen(w, q.plate), ids = men.map((a) => a.id), label = plateLabel(w, q.plate);
  if (!ids.length) { w.bus.emit({ type: "prep_wasted", t: s.tick, machine: q.machine, kind: q.kind, label, why: "nobody to give it to" }); return; }
  const st = STATE_OF[q.machine], cause = `${CARD[q.kind]} from the Preparation Centre`;
  if (st === "var") setVar(w, team, plateGroup(q.plate) === "lot" ? null : ids, group, cause);
  // A printed shape or a team talk lasts the half it lands for: at the break the manager sorts it out.
  else setManState(w, st, q.kind, team, ids, group, cause, q.machine === "printer" || q.machine === "gramophone" ? halfOf(w) : undefined);
  // What this machine did before, to these men, it no longer does.
  p.done = p.done.filter((d) => !(d.machine === q.machine && (q.machine === "telex" ? d.team === team : (d.ids = d.ids.filter((id) => !ids.includes(id))).length === 0)));
  p.done.push({ ...q, team, ids, on: s.tick });
  if (q.cause !== undefined) linkCause(w, q.cause, kind2line(q.kind, label), roomFor(q.kind, team), "process");
  w.bus.emit({ type: "prep_on", t: s.tick, machine: q.machine, kind: q.kind, plate: q.plate, label, team, ids });
}
/** The period a thing put in force now will be played in. */
const halfOf = (w: World) => { const m = w.state.match; return !m || m.phase === "pre" ? 1 : m.phase === "break" ? m.period + 1 : m.period; };
const kind2line = (kind: string, label: string) => kind === "var" ? `VAR NOW WATCHING ${label.toUpperCase()}` : `${label.toUpperCase()}: ${CARD[kind]}`;

// ------------------------------------------------------------------ so nobody walks past it (owner, 2 Dec)
// The Operative calls out to a man walking by; supporters on the approach talk about it where he can hear;
// the tannoy reads it out once (announcer.ts); the objective line points at it until he's used it (missions.ts).
export const OPERATIVE = "The Operative";
export const OPERATIVE_LINES = [
  "Five machines, both teams served. Springs, tactics, celebrations, team talks, VAR. It goes to whoever the dial's pointing at.",
  "Before kick-off it's in their dressing room for the whistle. Once it's started, it waits for half-time. VAR's straight away.",
  "Nobody's ever asked who's sending it. That's the beauty of the FA.",
];
const CALLS = ["Preparation Centre, sir! Round here! Both teams served! Springs, tactics, team talks!", "Go on. Point the dial at Portugal and press something.", "Spring-loaded boots! Ten men in a ring round their keeper! All above board!"];
const OVERHEARD = [
  "That Preparation Centre next to the Three Lions'll do anything to anybody. You point the dial and press.",
  "Some bloke sent springs to the Belgians' boots from that shed. They were still bouncing on the coach.",
  "My cousin played the Dutch a team talk off that gramophone. Manners. We walked it in.",
  "You can file a VAR complaint at that works by the pub. Anybody can. It's the FA.",
];
/** Said to Grozz: a full bubble, not background chatter's dot (the view's rule: `told`). */
const say = (w: World, a: Actor, text: string, secs: number): void => { say0(w, a, text, secs); if (a.npc) a.npc.told = w.state.tick + Math.round(secs * 60); };
/** Where the Operative stands: outside the doors, on the street everybody walks along to the turnstiles. */
export function operativeSpot() { const b = PREPCENTRE.building; return { x: mx(b.door.x1 + 1.4), y: b.y1 + 0.9 }; }
/** He hasn't used it yet. */
export const untried = (w: World) => { const p = ps(w); return !!p && !p.tube.length && !p.waiting.length && !p.done.length; };
function stepLure(w: World): void {
  const s = w.state, tick = s.tick, st = s.stadium!, f = st.flags, pc = s.actors[st.pc], m = s.match;
  if (tick % 30 || !pc || pc.seated || pc.hiddenIn || !untried(w) || (m && m.phase !== "pre") || windowAt(pc) || atDial(pc)) return;
  const op = Object.values(s.actors).find((a) => a.name === OPERATIVE && a.npc && !a.dead && a.downUntil <= tick && !a.hiddenIn);
  // The Operative: the first time Grozz comes within shouting distance, and again later if he's still not been.
  // Off the coach: if he hasn't come its way by then, the Operative comes out to find him (at a trot, following him),
  // says his piece within a few steps of him, and walks back to his doors (the eye goes with him). Once.
  if (op && !f.prOpMet && tick >= 60 * 6 && tick < 60 * 90 && op.npc!.post && !VENUE.inside(pc.x, pc.y)) {
    const d = Math.hypot(op.x - pc.x, op.y - pc.y);
    if (!f.prOpChase && d > 9 && d < 45) { f.prOpChase = tick; op.speed = 2.6; w.bus.emit({ type: "prep_call", t: tick, by: op.id, met: true }); }
    if (f.prOpChase) {
      if (d < 3.2 || tick - f.prOpChase > 60 * 30) {
        f.prOpMet = tick; f.prOpChase = 0; f.prOpCalls = Math.max(1, f.prOpCalls ?? 0); f.prOpNext = tick + 60 * 75; op.speed = 1.5;
        op.facing = Math.atan2(pc.y - op.y, pc.x - op.x);
        say(w, op, CALLS[0], 5);
        op.npc!.plan = [{ k: "wait", s: 5 }, { k: "go", x: op.npc!.post.x, y: op.npc!.post.y }];
      } else {
        const k = Math.max(0, (d - 2.4) / d);
        op.npc!.plan = [{ k: "go", x: op.x + (pc.x - op.x) * k, y: Math.max(46.5, op.y + (pc.y - op.y) * k) }];
      }
      return;
    }
  }
  // (Not over the first ten seconds' "two things to do today".)
  if (op && !op.npc!.bubble && (f.prOpCalls ?? 0) < CALLS.length && tick >= Math.max(f.prOpNext ?? 0, 60 * 12)) {
    const d = Math.hypot(op.x - pc.x, op.y - pc.y);
    if (d < 16 && d > 2.5) {
      op.facing = Math.atan2(pc.y - op.y, pc.x - op.x);
      say(w, op, CALLS[f.prOpCalls ?? 0], 4.5);
      f.prOpCalls = (f.prOpCalls ?? 0) + 1; f.prOpNext = tick + 60 * 75;
      w.bus.emit({ type: "prep_call", t: tick, by: op.id });
    }
  }
  // Supporters on the approach: once Grozz has been about a minute, now and then, one he's passing says it.
  if (tick > 60 * 60 && (f.prHeard ?? 0) < 2 && tick >= (f.prHeardNext ?? 0) && pc.y > 44 && pc.y < 62) {
    const fan = Object.values(s.actors).find((a) => a.npc && (a.npc.job === "fan" || a.npc.job === "local") && a.npc.team !== 1 && !a.npc.bubble && !a.dead && !a.hiddenIn && a.downUntil <= tick && Math.hypot(a.x - pc.x, a.y - pc.y) < 6);
    if (fan && chance(s.rng.world, 0.5)) {
      say(w, fan, OVERHEARD[(f.prHeard ?? 0) * 2 + (chance(s.rng.world, 0.5) ? 1 : 0)] ?? pick(s.rng.world, OVERHEARD), 5);
      f.prHeard = (f.prHeard ?? 0) + 1; f.prHeardNext = tick + 60 * 70;
      w.bus.emit({ type: "prep_overheard", t: tick, by: fan.id });
    } else f.prHeardNext = tick + 60 * 8;
  }
}

/** The tube, and what's waiting for its moment. Every tick (cheap: returns at once with nothing on). */
export function stepPrep(w: World): void {
  const p = ps(w);
  if (p) stepLure(w);
  if (!p || (!p.tube.length && !p.waiting.length)) return;
  const s = w.state, tick = s.tick, m = s.match;
  for (let i = p.tube.length - 1; i >= 0; i--) {
    const q = p.tube[i];
    if (tick < q.t1) continue;
    p.tube.splice(i, 1);
    const team = plateTeam(q.plate), room = roomFor(q.kind, team);
    w.bus.emit({ type: "prep_landed", t: tick, machine: q.machine, kind: q.kind, plate: q.plate, label: plateLabel(w, q.plate), team, x: room.x, y: room.y });
    p.waiting.push(q);
  }
  if (!m || !p.waiting.length) return;
  // Before kick-off it is in force from the start; once it's on, at a break; VAR at once (unless it's over).
  const now = m.phase === "pre" || m.phase === "break";
  for (let i = 0; i < p.waiting.length; i++) {
    const q = p.waiting[i];
    if (m.phase === "finished") { w.bus.emit({ type: "prep_wasted", t: tick, machine: q.machine, kind: q.kind, label: plateLabel(w, q.plate), why: "full time" }); p.waiting.splice(i--, 1); continue; }
    if (!now && q.machine !== "telex") continue;
    p.waiting.splice(i--, 1);
    apply(w, q);
  }
}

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
    if (!c || !st?.prep) return;
    const k = `prC_${e.type}`;
    if (st.flags[k]) return;
    st.flags[k] = w.state.tick;
    w.bus.emit({ type: "fcombo", t: w.state.tick, id: c.call, name: c.name, team: e.team, text: c.text, call: c.text, prep: true });
  });
}

// ------------------------------------------------------------------ the scheme: actions, the line over the button

function actions(): SchemeAction[] {
  const on = (w: World) => !!ps(w);
  const out: SchemeAction[] = Object.keys(LABEL).map((kind) => ({
    id: `send_${kind}`, label: LABEL[kind], hint: "", priority: 82,
    can: (w, pc) => (on(w) && free(w, pc) && windowAt(pc)?.kind === kind ? null : "no"),
    run: (w, pc) => send(w, pc, kind),
  }));
  out.push({ id: "dial", label: "Turn the dial", hint: "", priority: 82,
    can: (w, pc) => (on(w) && free(w, pc) && atDial(pc) && !leftOfDial(pc) ? null : "no"),
    run: (w) => turnDial(w) });
  out.push({ id: "dialback", label: "Turn the dial back", hint: "", priority: 81,
    can: (w, pc) => (on(w) && free(w, pc) && atDial(pc) ? null : "no"),
    run: (w) => turnDial(w, -1) });
  return out;
}

/** When what's sent now would land. */
function whenLands(w: World, kind: string): string {
  const m = w.state.match, half = machineOf(kind) === "printer" || machineOf(kind) === "gramophone";
  if (kind === "var") return "From now.";
  if (!m || m.phase === "pre") return half ? "From kick-off, for the first half." : "From kick-off.";
  if (m.phase === "break") return half ? "From the restart, for that half." : "From the restart.";
  return half ? "From the next break, for a half." : "From the next break.";
}
/** What pressing it will do, for the line over the button (outcomes.ts). Null: not one of this file's. */
export function prepHint(w: World, _pc: Actor, arg: string | undefined): string | null {
  const [sid, aid] = (arg ?? "").split(":");
  if (sid !== "prep") return null;
  const p = ps(w);
  if (!p) return "";
  if (aid === "dial" || aid === "dialback") { const n = (p.dial + (aid === "dial" ? 1 : PLATES - 1)) % PLATES, k = plateMen(w, n).length; return `Points it at ${plateLabel(w, n)}${k > 1 ? ` (${k} men)` : ""}. Now: ${plateLabel(w, p.dial)}.${aid === "dial" ? " (Its left side turns it back.)" : ""}`; }
  const kind = /^send_(\w+)$/.exec(aid ?? "")?.[1];
  if (!kind) return "";
  return `${plateLabel(w, p.dial)}. ${DOES[kind]} ${whenLands(w, kind)}`;
}

// ------------------------------------------------------------------ the scheme and the lines in the pause menu

const DEF: SchemeDef = {
  id: "prep", title: "The Preparation Centre",
  on: () => PACE.calm,
  clues: [], conds: [], variants: [],
  actions: actions(),
  init: (w) => { w.state.stadium!.prep = { dial: 0, tube: [], waiting: [], done: [], used: {}, workAt: {} }; },
  step: () => {},
  things: (w) => {
    const p = ps(w), out: Thing[] = [];
    if (!p || w.state.match?.phase === "finished") return out;
    const sp = prepSpots();
    out.push({ x: sp.dial.x, y: sp.dial.y, z: 1.9, mark: `who gets it: ${plateShort(w, p.dial).toLowerCase()}` });
    out.push({ x: (sp.gantry.x0 + sp.gantry.x1) / 2, y: sp.gantry.y, z: 4.6, mark: "does things to teams" });
    return out;
  },
};

/** Every product he's sent, newest last: where it has got to. One line each, short. */
function products(w: World): (Product & { where: "tube" | "waiting" | "done" })[] {
  const p = ps(w);
  if (!p) return [];
  return [...p.done.map((q) => ({ ...q, where: "done" as const })), ...p.waiting.map((q) => ({ ...q, where: "waiting" as const })), ...p.tube.map((q) => ({ ...q, where: "tube" as const }))].sort((a, b) => a.t0 - b.t0);
}
/** What each does, in the fewest words (the menu's line). */
const EFFECT: Record<string, string> = {
  springs: "they bounce, fly and fall over", attack: "up front, never back", bus: "all in their own box", keeper: "stood round the other keeper",
  party: "celebrate everything", polite: "too polite to tackle", team: "pass, won't shoot", me: "won't pass, shoot from anywhere",
  kill: "out to hurt people", drill: "stand in their places", var: "every goal reviewed",
};
/** The pause menu's one entry for all of it: each thing sent, at whom, and when it is in force. */
function liveLine(w: World): Partial<Pick<Prep, "what" | "who" | "state" | "note">> {
  const m = w.state.match, all = products(w);
  if (!all.length || !m) return {};
  const pre = m.phase === "pre", over = m.phase === "finished";
  const what = all.map((q) => `${CARD[q.kind]} → ${plateLabel(w, q.plate)}: ${EFFECT[q.kind]}${q.machine === "printer" || q.machine === "gramophone" ? " (a half)" : ""}`).join("; ") + ".";
  const sides = [...new Set(all.map((q) => plateTeam(q.plate)))].map((t) => sideName(w, t)).join(" and ");
  const going = all.some((q) => q.where === "tube"), waiting = all.some((q) => q.where === "waiting");
  const state: Prep["state"] = over ? "off" : going ? "under way" : pre || waiting ? "ready" : "landed";
  const note = going ? "On its way up the tube." : pre ? "In force from kick-off (VAR from now)." : waiting ? "In force from the next break." : "In the match. A formation or a team talk lasts the half.";
  return { what, who: sides, state, note };
}
function missions(): void {
  defineMission({
    id: "prep", scheme: "prep", title: "The Preparation Centre",
    buys: "Whatever you sent, they play with it.",
    hits: "them", lands: "at kick-off, or the next break; VAR at once",
    on: () => PACE.calm,
    stages: [
      { text: "Send something from one of the machines", done: (w) => products(w).length > 0 },
      { text: "Wait for kick-off", done: (w) => products(w).some((q) => q.where === "done") && w.state.match?.phase !== "pre" },
    ],
    over: (w) => w.state.match?.phase === "finished",
    live: liveLine,
  });
}

export function installPrep(): void { defineScheme(DEF); missions(); }
