// THE MATCH AS A STORY (owner, 5 Dec, the redesign: "Matches need to have more of a feeling of narrative and flow, taking
// into account the potential combination of happenings"; "make the chain of events ... as entertaining as possible").
//
// The written match (script.ts) is a ladder of beats per plan. This is the other half: beats that answer what Grozz has
// set going, whatever the plan, one at a time and never on top of the script's own:
//   WHISTLE2  the referee is dead and his assistant has the whistle. Coked England: the new man cards the one who did
//             it, and goes the same way. Two dead: THERE ARE NO RULES (fstates.ts, `anarchy`) to the final whistle.
//   PLEAS     Portugal's manager on the touchline, from the second of Grozz's balls: "Don't fucking do it! It's a trick!"
//   MUTINY    the third: they won't have it from him any more, and his own players kick his head in.
// Nothing here picks a score. Men are sent, cards are held up, a manager shouts; the football plays itself.
import type { World } from "../core/world";
import type { Actor, Id } from "../core/types";
import type { MatchMods, TeamMods, TeamIdx } from "../football/types";
import { rnd } from "../core/rng";
import { redAndRefused } from "../football/authority";
import { sendAfter } from "../football/ai";
import { isDown } from "../football/util";
import { HW } from "../football/config";
import { scriptBeat, scriptOn } from "./script";
import { say, spawnStaff } from "./npc";
import { kill } from "./knife";

export type StoryBeat = "whistle2" | "pleas" | "mutiny";
export interface StoryState {
  did: StoryBeat[];
  cur: StoryBeat | null;
  at: number;
  /** Not before this tick does the next beat start. */
  next: number;
  /** Grozz's balls fired this match (balls.ts ball_fired), and the kind of the last. */
  balls: number; lastBall?: string;
  /** Who killed the first referee; when the new one took the whistle. */
  killer1?: Id; upAt?: number;
  /** The managers on the touchline: England's, Portugal's. */
  mgr?: [Id, Id];
  /** The beat's man. */
  by?: Id;
  /** Lines said so far in a beat. */
  n?: number;
}

const BALL_PLEA: Record<string, string> = {
  exploding: "Don't kick it! It's going to explode! It's a fucking BOMB!",
  magnetic: "Don't touch it! It's a trick! It goes in the net by itself!",
  chocolate: "Don't eat it! Don't EAT it! England will fuck us!",
};
const PLEAS = ["Don't fucking do it! It's a trick!", "Leave it! LEAVE IT! Kick it out! Kick it into the crowd!", "Why does nobody listen to me? I have a badge!"];
const MUTINY = ["No! NO! Not that one! I'm begging you!", "Boys? Boys, what are you doing? I'm your manager!", "I picked you! I PICKED you!"];

const st = (w: World): StoryState | undefined => w.state.stadium?.story;
const playing = (a: Actor | undefined, tick: number): a is Actor => !!a?.fb && a.fb.status === "playing" && !isDown(a, tick) && !a.fb.boltAt;
export const managerOf = (w: World, team: TeamIdx): Actor | undefined => { const x = st(w); const a = x?.mgr ? w.state.actors[x.mgr[team]] : undefined; return a && !a.dead ? a : undefined; };

const hooked = new WeakSet<object>();
function hook(w: World): void {
  if (hooked.has(w.bus)) return;
  hooked.add(w.bus);
  w.bus.on((e) => {
    const x = st(w), m = w.state.match;
    if (!x || !m) return;
    if (e.type === "ball_fired") { x.balls++; x.lastBall = e.kind; }
    if (e.type === "fb_ref_killed" && !x.killer1) x.killer1 = e.by;
    if (e.type === "ref_replaced" && e.assistant) x.upAt = w.state.tick;
    // The manager's head, stamped till it went (football/ai.ts finishOff, `prey`): he's dead.
    if (e.type === "fb_headstamp" && e.final && e.what === "manager") { const v = w.state.actors[e.on]; if (v && !v.dead) kill(w, v, w.state.actors[e.by]); w.bus.emit({ type: "story_mutiny_done", t: w.state.tick, on: e.on, by: e.by }); }
  });
}

/** The two managers, out on the touchline in front of their benches, once the sides are out. */
function managers(w: World, x: StoryState): void {
  const s = w.state, m = s.match!;
  if (x.mgr || !s.stadium) return;
  const at = (t: TeamIdx) => { const dir = t === 0 ? m.dir0 : -m.dir0; return { x: -dir * 9, y: -HW - 2.6 }; };
  const eng = spawnStaff(w, "manager", "vip", "Scronson Flabbergast", at(0).x, at(0).y, { lines: ["Get it forward! FORWARD!", "Ee, what a load of rubbish."] });
  const por = spawnStaff(w, "manager", "vip", "Rui Tremoço", at(1).x, at(1).y, { lines: ["Calma! Calma!", "Pressing! PRESSING!"] });
  for (const a of [eng, por]) a.facing = Math.PI / 2;
  x.mgr = [eng.id, por.id];
}

/** What the story adds to whatever the states and the script make of it (fstates.ts stepStates). */
export function storyMods(w: World, mods: MatchMods | null): MatchMods | null {
  const s = w.state, x = st(w), f = s.stadium?.flags;
  if (!x || !f) return mods;
  const anarchy = !!f.fsAnarchy, mutiny = x.cur === "mutiny" && !!x.mgr;
  if (!anarchy && !mutiny) return mods;
  const blank = (): TeamMods => ({ hyper: 0, slow: 0, lost: 0, ragged: 0, keen: 0, swarm: 0, feed: 0, clumsy: [], shun: null });
  const out: MatchMods = mods ?? { team: [blank(), blank()], lawless: 0, card: [0, 0], see: [1, 1] };
  // NO RULES AT ALL: two referees dead. Nothing is judged from here to the end, and it's rough from the start.
  if (anarchy) { out.lawless = Math.max(out.lawless, 0.85); out.anarchy = true; }
  // Their manager is fair game to his own men, for as long as they're at it.
  if (mutiny) { const mg = s.actors[x.mgr![1]]; if (mg && !mg.dead) out.prey = [...(out.prey ?? []).filter((q) => q.id !== mg.id), { id: mg.id, what: "manager" }]; }
  return out;
}

const LIMIT: Record<StoryBeat, number> = { whistle2: 30, pleas: 9, mutiny: 30 };
const GAP: Record<StoryBeat, number> = { whistle2: 6, pleas: 3, mutiny: 6 };

/** Can it start now? */
function ready(w: World, x: StoryState, b: StoryBeat): boolean {
  const s = w.state, m = s.match!, f = s.stadium!.flags, tick = s.tick;
  if (x.did.includes(b)) return false;
  switch (b) {
    case "whistle2": {
      if ((f.fsRefKills ?? 0) !== 1 || f.fsAnarchy || !x.upAt || tick - x.upAt < 60 * 14 || !scriptOn(w) || scriptBeat(w)) return false;
      if (!m.officials.assistants.includes(m.officials.referee)) return false;
      return !!culprit(w, x);
    }
    case "pleas": return x.balls >= 2 && !!managerOf(w, 1);
    case "mutiny": return x.balls >= 3 && x.did.includes("pleas") && !!managerOf(w, 1) && mutineers(w).length > 0;
  }
}
/** The man for the second referee: whoever did the first, if he's still out there; any wired England lad if not. */
function culprit(w: World, x: StoryState): Actor | undefined {
  const s = w.state, m = s.match!, tick = s.tick, k = x.killer1 ? s.actors[x.killer1] : undefined;
  if (playing(k, tick) && k.fb!.team === 0) return k;
  const hyper = !!m.mods?.team[0].hyper;
  return hyper ? m.teams[0].squad.map((id) => s.actors[id]).filter((a) => playing(a, tick) && a.fb!.slot !== 0)[0] : undefined;
}
/** Portugal's outfield, nearest their manager first: three of them go. */
function mutineers(w: World): Actor[] {
  const s = w.state, m = s.match!, mg = managerOf(w, 1);
  if (!mg) return [];
  return m.teams[1].squad.map((id) => s.actors[id]).filter((a): a is Actor => playing(a, s.tick) && a.fb!.slot !== 0)
    .sort((a, b) => Math.hypot(a.x - mg.x, a.y - mg.y) - Math.hypot(b.x - mg.x, b.y - mg.y)).slice(0, 3);
}

function start(w: World, x: StoryState, b: StoryBeat): boolean {
  const s = w.state, tick = s.tick, mg = managerOf(w, 1);
  switch (b) {
    case "whistle2": {
      const a = culprit(w, x);
      if (!a || !redAndRefused(w, a)) return false;
      x.by = a.id;
      w.bus.emit({ type: "story_whistle2", t: tick, by: a.id, ref: s.match!.officials.referee });
      return true;
    }
    case "pleas": {
      if (!mg) return false;
      x.n = 0;
      w.bus.emit({ type: "story_pleas", t: tick, by: mg.id, kind: x.lastBall });
      return true;
    }
    case "mutiny": {
      if (!mg) return false;
      const men = mutineers(w);
      // (Sent in the next step: `prey` only takes once the mods have been made with him in.)
      x.n = 0;
      w.bus.emit({ type: "story_mutiny", t: tick, by: men[0]?.id, on: mg.id, men: men.map((a) => a.id) });
      return true;
    }
  }
}

/** On with it; true when it's over. */
function step(w: World, x: StoryState, b: StoryBeat, age: number): boolean {
  const s = w.state, f = s.stadium!.flags, mg = managerOf(w, 1);
  switch (b) {
    case "whistle2": return (f.fsRefKills ?? 0) >= 2;
    case "pleas": {
      if (!mg) return true;
      // One line as it lands, another as somebody goes for it.
      const lines = [BALL_PLEA[x.lastBall ?? ""] ?? PLEAS[0], PLEAS[(x.balls + 1) % PLEAS.length]];
      if ((x.n ?? 0) < lines.length && age >= (x.n ?? 0) * 3.5) { say(w, mg, lines[x.n ?? 0], 3.2); x.n = (x.n ?? 0) + 1; }
      return age >= 7;
    }
    case "mutiny": {
      if (!mg) return true;
      if ((x.n ?? 0) === 0) { say(w, mg, BALL_PLEA[x.lastBall ?? ""] ?? PLEAS[0], 2.8); x.n = 1; return false; }
      if (x.n === 1 && age >= 2.5) {
        const men = mutineers(w);
        men.forEach((a, i) => sendAfter(w, a, mg, i === 0 ? "headbutt" : "punch", i === 0));
        say(w, mg, MUTINY[Math.floor(rnd(s.rng.world) * MUTINY.length)], 2.8);
        x.by = men[0]?.id; x.n = 2;
      }
      return false;
    }
  }
}

/** Every quarter of a second: a beat under way goes on, or the next one starts if it's time and nothing else is on. */
export function stepStory(w: World): void {
  const s = w.state, m = s.match, stadium = s.stadium, tick = s.tick;
  if (!m || !stadium || m.phase === "finished" || tick % 15 !== 0) return;
  hook(w);
  const x = (stadium.story ??= { did: [], cur: null, at: tick, next: 0, balls: 0 });
  if (m.phase === "pre") return;
  managers(w, x);
  if (x.cur) {
    const age = (tick - x.at) / 60;
    if (step(w, x, x.cur, age) || age > LIMIT[x.cur]) { x.did.push(x.cur); x.next = tick + 60 * GAP[x.cur]; x.cur = null; x.by = undefined; }
    return;
  }
  if (tick < x.next || scriptBeat(w)) return;
  for (const b of ["whistle2", "pleas", "mutiny"] as StoryBeat[]) {
    if (ready(w, x, b) && start(w, x, b)) { x.cur = b; x.at = tick; return; }
  }
}
