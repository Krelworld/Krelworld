// The two objectives and the preparations (Option F, WP2).
//
// Grozz has two objectives, always, and only two: get into the ground, and make England win. Everything
// else is an opportunity. A preparation is one of those opportunities with a name, what it does to the
// match and to whom. It is never handed out, pinned or listed in advance (the Option E plan cards and step
// lists are gone): it turns up in the pause menu's summary once Grozz has started it himself, however he
// managed it, and from then on the summary says in one line what changed, who it hits, whether it's ready,
// when it lands, and (while it's under way) the one thing still to do.
//
// A preparation never does anything itself: its steps only watch the world (usually a scheme's state), so
// any way of making a step true counts, in any order, and wandering off costs nothing.
import type { World } from "../core/world";
import { registerVerb } from "../core/verbs";
import { areaAt, PACE, VENUE } from "./layout";
import { schemeState, type SchemeState } from "./schemes";
import { can as roleCan } from "./roles";
import { appearance } from "../core/identity";
import { ITEM_DEFS } from "../core/items";

export interface Stage {
  /** The thing still to do, as an instruction, under 60 characters ("Put it in the VISITORS pipe"). */
  text: string;
  done: (w: World, sc: SchemeState | undefined) => boolean;
}
export type Hits = "them" | "us" | "ref" | "both";
export interface MissionDef {
  id: string;
  /** The scheme whose state the steps read, if any. */
  scheme?: string;
  /** Its name in the summary: "The Visitors' Special". */
  title: string;
  /** What it does to the match, one line, said as if done: "Portugal play on whatever went in their pipe." */
  buys: string;
  /** Who it hits. */
  hits: Hits;
  /** When it lands, once it's ready: "at kick-off", "first shot on their goal". */
  lands: string;
  on: () => boolean;
  /** The first step coming true is what puts it in the summary (he's started it). */
  stages: Stage[];
  /** It's over (well or badly) whatever the steps say: the scheme played out, say. */
  over?: (w: World, sc: SchemeState | undefined) => boolean;
  /** It can't be done any more, and why. */
  dead?: (w: World, sc: SchemeState | undefined) => string | null;
  /** Its line in the summary worked out afresh (one entry for something with many parts: balls.ts). Applied last. */
  live?: (w: World) => Partial<Pick<Prep, "what" | "who" | "state" | "note">>;
}
export interface MissionState {
  /** Preparation -> how many steps are done. */
  stage: Record<string, number>;
  /** Preparation -> the tick it was started (its first step came true). */
  started: Record<string, number>;
  /** Preparation -> the tick it was over (pulled off or not). */
  done: Record<string, number>;
  /** Preparation -> why it came to nothing ("" if it was pulled off). */
  why: Record<string, string>;
}

const DEFS: MissionDef[] = [];
export function defineMission(d: MissionDef): void { const i = DEFS.findIndex((x) => x.id === d.id); if (i >= 0) DEFS[i] = d; else DEFS.push(d); }
const ms = (w: World): MissionState | undefined => w.state.stadium!.missions;
const scOf = (w: World, d: MissionDef) => (d.scheme ? schemeState(w, d.scheme) : undefined);

export function installMissions(): void {
  // "Head in": stop the kick-off waiting (the soft clock, game.ts).
  registerVerb("headin", {
    check: (w) => (PACE.soft && !w.state.stadium!.flags.koGo ? null : "it's already on its way"),
    perform: (w) => { w.state.stadium!.flags.koGo = w.state.tick; w.bus.emit({ type: "ko_go", t: w.state.tick, why: "chose" }); },
  });
}

export function initMissions(w: World): void {
  w.state.stadium!.missions = { stage: {}, started: {}, done: {}, why: {} };
}

/** How many steps are true right now (a later one true carries the earlier ones with it). */
function liveStage(w: World, d: MissionDef): number {
  const sc = scOf(w, d);
  let n = 0;
  for (let i = 0; i < d.stages.length; i++) if (d.stages[i].done(w, sc)) n = i + 1; else if (i >= n + 1) break;
  return n;
}
/** Pulled off (every step true), as opposed to over some other way. */
const pulledOff = (m: MissionState, d: MissionDef) => (m.stage[d.id] ?? 0) >= d.stages.length && !m.why[d.id];

export function stepMissions(w: World): void {
  const s = w.state, st = s.stadium!, m = st.missions;
  if (!m || s.tick % 15 !== 0) return;
  const pc = s.actors[st.pc];
  if (pc && VENUE.inside(pc.x, pc.y) && !pc.heldBy) st.flags.beenIn = st.flags.beenIn || s.tick;
  for (const d of DEFS) {
    if (m.done[d.id] || !d.on()) continue;
    const sc = scOf(w, d);
    // Steps are taken in order, but a later one already true carries the earlier ones with it (he found
    // another way round): the step he's on is the one after the last that's true.
    let n = liveStage(w, d);
    if (n > (m.stage[d.id] ?? 0)) m.stage[d.id] = n;
    n = m.stage[d.id] ?? 0;
    if (n > 0 && !m.started[d.id]) {
      m.started[d.id] = s.tick;
      if (n < d.stages.length) w.bus.emit({ type: "prep_start", t: s.tick, mission: d.id, title: d.title });
    }
    const dead = d.dead?.(w, sc) ?? null;
    if (n >= d.stages.length || d.over?.(w, sc) || dead) {
      m.done[d.id] = s.tick;
      const ok = n >= d.stages.length && !dead;
      m.why[d.id] = ok ? "" : dead ?? "";
      // Nothing is said about something he never started.
      if (m.started[d.id]) w.bus.emit({ type: "mission_done", t: s.tick, mission: d.id, title: d.title, buys: d.buys, ok, why: dead ?? "" });
    }
  }
}

// ---------------------------------------------------------------------------------------------------------
// The two objectives.

export interface Objective { id: "in" | "win"; icon: string; title: string; done: boolean; line: string }
export const TICKET = 45;
const carriedDefs = (w: World): string[] => { const pc = w.state.actors[w.state.stadium!.pc]; return pc ? [pc.hand, ...pc.pockets].filter((x): x is string => !!x).map((id) => w.state.items[id]).filter((i) => i && !i.void && !i.used).map((i) => i.def) : []; };
const mmss = (secs: number) => { const t = Math.max(0, Math.ceil(secs)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };

// ---------------------------------------------------------------------------------------------------------
// The four things the game wants done (owner, 5 Dec, the structural redesign): spike both sides' drinks, buy a ball, get
// England a weapon, sit down and watch. All of it is still optional; this is the route the game pushes.

export interface Todo { id: "spike" | "ball" | "arm" | "seat"; title: string; short: string; done: boolean }
/** A crazy ball bought (in the machine, on its way, used, or in his hand). */
export function balledUp(w: World): boolean {
  const b = w.state.stadium!.balls;
  return (!!b && (b.hopper.length + b.transit.length + b.queue.length + (b.spent ?? 0)) > 0) || carriedDefs(w).some((d) => d.startsWith("ball_"));
}
/** England's pipe and Portugal's pipe each with something in (or already drunk). */
export function spiked(w: World): [boolean, boolean] {
  const v = schemeState(w, "special")?.vars ?? {};
  return [!!(v.in_home || v.got_home), !!(v.in_away || v.got_away)];
}
/** An England man with a weapon from Grozz (or any England man with one in his hand). */
export function englandArmed(w: World): boolean {
  const s = w.state, m = s.match;
  return !!s.stadium!.flags.armedEng || (!!m && m.teams[0].squad.some((id) => { const a = s.actors[id], it = a?.hand ? s.items[a.hand] : undefined; return !!it && !a.dead && (ITEM_DEFS[it.def]?.props ?? []).includes("weapon"); }));
}
export function todos(w: World): Todo[] {
  const s = w.state, st = s.stadium!, pc = s.actors[st.pc], m = s.match;
  const [h, a] = spiked(w);
  const sat = !!pc && pc.seated && VENUE.inside(pc.x, pc.y);
  return [
    { id: "spike", title: "Spike both teams' drinks", short: h && !a ? "Spike Portugal" : !h && a ? "Spike England" : "Spike both", done: h && a },
    { id: "ball", title: "Buy a crazy ball", short: "A crazy ball", done: balledUp(w) },
    { id: "arm", title: "Get England a weapon", short: "Arm England", done: englandArmed(w) },
    { id: "seat", title: "Sit down and watch", short: "Sit & watch", done: sat || (!!m && m.phase === "finished") },
  ];
}

/** Is he in the ground now (and free)? */
export function inTheGround(w: World): boolean {
  const st = w.state.stadium!, pc = w.state.actors[st.pc];
  return !!pc && VENUE.inside(pc.x, pc.y) && !st.custody && !pc.heldBy && !pc.hiddenIn;
}

/** The two objectives, each with a one-line state: what the pause menu leads with, and the HUD chip. */
/** Said in the "make England win" line until he has done anything at all to the match. (Owner, 4 Dec: it named three
 *  rooms and read as if bribes were the only way, when the players, their drinks, the ball and the referee are all
 *  there to be got at, any way you like.) */
const FIX_HINT = "Everything past the tunnel can be got at: the players, their drinks, the ball, the referee.";
/** Has he done anything to the match yet (a team or the referee changed, a room's preparation, a fix)? */
const meddled = (w: World): boolean => { const st = w.state.stadium!; return !!st.prep?.first || (st.fstates ?? []).length > 0 || Object.values(w.state.actors).some((a) => a.fb?.status === "gone" || (a.off && a.dead)); };
export function objectives(w: World): Objective[] {
  const s = w.state, st = s.stadium!, m = s.match!, pc = s.actors[st.pc];
  const inNow = inTheGround(w), been = !!st.flags.beenIn || !!st.admitted;
  let inLine: string;
  if (inNow) inLine = "You're in.";
  else if (st.custody || pc?.heldBy) inLine = "They've got hold of you.";
  else if (pc?.hiddenIn && VENUE.inside(pc.x, pc.y)) inLine = "You're in. Hiding.";
  else if (been) inLine = "Back outside. Find another way in.";
  else if (carriedDefs(w).includes("ticket")) inLine = "Ticket in your pocket. Any turnstile.";
  else if ((pc?.money ?? 0) >= TICKET) inLine = `Dodgy Del sells tickets, £${TICKET}. Or stow away on the beer lorry.`;
  else inLine = `Tickets £${TICKET} off Dodgy Del; Cash Kings buys anything. Or the beer lorry.`;

  const [e, o] = m.teams, sc = `${e.short} ${m.score[0]}–${m.score[1]} ${o.short}`;
  const lead = m.score[0] - m.score[1];
  let winLine: string, won = false;
  if (m.phase === "pre") {
    const left = Math.max(0, (m.phaseUntil - s.tick) / 60);
    winLine = PACE.soft && !st.flags.koGo ? "Kick-off waits till you're in. Get at them first." : `Kick-off in ${mmss(left)}. Get at them before it starts.`;
    // Until he's used any of them: where matches get fixed (preparations.ts). The one hint there is.
    if (!meddled(w)) winLine = `${PACE.soft && !st.flags.koGo ? "Kick-off waits till you're in." : `Kick-off in ${mmss(left)}.`} ${FIX_HINT}`;
    // (Guided, in and sat: the view skips to kick-off, so not "get at them" with nothing to get at them with. Critic, 5 Dec.)
    if (st.flags.guided && inNow && pc?.seated) winLine = "You're in. Sit back: kick-off's coming.";
  } else if (m.phase === "finished" || m.phase === "shootout") {
    won = m.phase === "finished" && m.winner === 0;
    winLine = m.phase === "shootout" ? `${sc}. Penalties.` : won ? `${sc}. England win.` : `${sc}. England lose.`;
  } else {
    // (On the pitch with the whistle, or in the kit, he is past being told where matches get fixed: the match audit, 4 Dec.)
    const onPitch = !!pc && areaAt(pc.x, pc.y).pitch, whistle = onPitch && roleCan(appearance(s, pc).role, "rule");
    const todo = whistle ? "You've got the whistle. Give England something." : onPitch && pc.fb ? "You're on. Get it in their net." : !meddled(w) ? FIX_HINT : "Do something.";
    winLine = `${sc}. ${lead > 0 ? (whistle ? "Hold on to it. Blow up when you like." : "Hold on to it.") : `${lead === 0 ? "Level." : "Losing."} ${todo}`}`;
    // (What he did, said while it works: the critic, 5 Dec, saw carnage and an "ENG WIRED" chip and nothing to tie the
    // one to the other.)
    const ref = s.actors[m.officials.referee];
    const cause = whistle ? "" : schemeState(w, "special")?.vars?.got_home ? "England have drunk your powder." : ref?.off?.bent?.team === 0 && !ref.dead ? "The ref's in your pocket." : "";
    if (cause && lead >= 0) winLine = `${sc}. ${cause}${lead > 0 ? " Hold on to it." : ""}`;
  }
  return [
    { id: "in", icon: "🏟", title: "Get into the ground", done: inNow || (!!pc?.hiddenIn && VENUE.inside(pc.x, pc.y)), line: inLine },
    { id: "win", icon: "⚽", title: "Make England win", done: won, line: winLine },
  ];
}

// ---------------------------------------------------------------------------------------------------------
// The preparations summary.

export interface Prep {
  id: string; title: string;
  /** What changed (or will), one line. */
  what: string;
  /** Who it hits, by name: "Portugal", "England", "The referee", "Both sides". */
  who: string;
  /** Under way, ready (waiting to land), landed (in the match), or off (came to nothing). */
  state: "under way" | "ready" | "landed" | "off";
  /** When it lands (ready), what's still to do (under way), or why not (off). */
  note: string;
}
/** What he's set going today, oldest first: never anything he hasn't started himself. */
export function preparations(w: World): Prep[] {
  const m = ms(w); if (!m) return [];
  const s = w.state, match = s.match!, kicked = match.phase !== "pre";
  const name = (h: Hits) => (h === "them" ? match.teams[1].name : h === "us" ? match.teams[0].name : h === "ref" ? "The referee" : "Both sides");
  return Object.keys(m.started).sort((a, b) => m.started[a] - m.started[b]).map((id) => DEFS.find((d) => d.id === id)).filter((d): d is MissionDef => !!d).map((d) => {
    const p = prep(w, m, d, kicked, name);
    return d.live ? { ...p, ...d.live(w) } : p;
  });
}
function prep(w: World, m: MissionState, d: MissionDef, kicked: boolean, name: (h: Hits) => string): Prep {
  const n = m.stage[d.id] ?? 0, base = { id: d.id, title: d.title, what: d.buys, who: name(d.hits) };
  if (m.done[d.id] && !pulledOff(m, d)) return { ...base, state: "off" as const, note: m.why[d.id] || "Came to nothing." };
  if (pulledOff(m, d)) return kicked ? { ...base, state: "landed" as const, note: "In the match." } : { ...base, state: "ready" as const, note: `Lands ${d.lands}.` };
  // (What's still to do now: a thing undone, a token flushed back out, puts it back a step.)
  return { ...base, state: "under way" as const, note: d.stages[Math.min(n, liveStage(w, d))]?.text ?? "" };
}

/** What's been pulled off today, for the full-time page. */
export function achieved(w: World): { title: string; buys: string }[] {
  const m = ms(w); if (!m) return [];
  return Object.keys(m.done).sort((a, b) => m.done[a] - m.done[b]).map((id) => DEFS.find((d) => d.id === id)).filter((d): d is MissionDef => !!d && pulledOff(m, d)).map((d) => ({ title: d.title, buys: d.buys }));
}
