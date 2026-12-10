// THE MATCH AS A STORY (owner, 5 Dec, the redesign: "Matches need to have more of a feeling of narrative and flow, taking
// into account the potential combination of happenings"; "make the chain of events ... as entertaining as possible").
//
// The written match (script.ts) is a ladder of beats per plan. This is the other half: beats that answer what Grozz has
// set going, whatever the plan, one at a time and never on top of the script's own:
//   WHISTLE2  the referee is dead and his assistant has the whistle. Coked England: the new man cards the one who did
//             it, and goes the same way. Two dead: THERE ARE NO RULES (fstates.ts, `anarchy`) to the final whistle.
//   PLEAS     Portugal's manager on the touchline, from the second of Grozz's balls: "Don't fucking do it! It's a trick!"
//   MUTINY    the third: they won't have it from him any more, and his own players kick his head in.
//   BURGERS   the referee is sponsored by McDonald's, for reasons nobody has explained. He stops play to hand out
//             vouchers, and two of them are off up the tunnel for a free burger. Their manager: "What the fuck?"
//   FLASH     a goal for a side on the gear: the scorer's shorts and pants come down. The referee comes to book him for
//             it and is flattened.
//   BRAINS    a coked man who has stamped a head in or opened a man up goes down on the body: "Mmm... brains!"
//   HUGS, DANCE, COMEOUT  MDMA: a side loved up. They hug, they dance, and two of them come out, hand in hand in the
//             centre circle. The crowd boos. (The boos are the joke.)
//   COUPLE    two men, one from each side, nothing in their drinks, who have been keeping it quiet: once there are no
//             rules at all, they stop keeping it quiet. Consensual, on the halfway line, pixelated.
//   INVADER   something outrageous, and a man comes out of the crowd onto the grass: armed police shoot him, or the
//             players he's come for see to him.
// And the gibs: one of Grozz's balls going off takes the nearest of them with it, in pieces.
// Nothing here picks a score. Men are sent, cards are held up, a manager shouts; the football plays itself.
import type { World } from "../core/world";
import type { Actor, Id } from "../core/types";
import type { MatchMods, TeamMods, TeamIdx } from "../football/types";
import { chance, rnd } from "../core/rng";
import { redAndRefused } from "../football/authority";
import { sendAfter } from "../football/ai";
import { boltPlayer, haltPlay, removePlayer, resumePlay } from "../football/api";
import { isDown } from "../football/util";
import { HL, HW } from "../football/config";
import { scriptBeat, scriptOn } from "./script";
import { hasState } from "./fstates";
import { goTo, say, spawnStaff } from "./npc";
import { kill } from "./knife";

export type StoryBeat = "whistle2" | "pleas" | "mutiny" | "burgers" | "flash" | "brains" | "hugs" | "dance" | "comeout" | "couple" | "invader";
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
  /** The beat's men. */
  by?: Id; on?: Id; men?: Id[];
  /** Lines said, or steps taken, so far in a beat. */
  n?: number;
  /** Waiting to be told: the scorer with his shorts to come down; the man with a body; an outrage for an invader. */
  /** The last thing on the pitch worth letting sink in (a goal, a killing, a ball going off): the clock slows after it. */
  breathAt?: number;
  /** The pace of each half: where this half started (tick), and how many ticks the first half took per clock second. */
  half?: { p: number; t0: number; r1?: number };
  /** When the last beat ended (tick); since when a beat that is due has been waiting for a lull. */
  endAt?: number; waitFrom?: number;
  /** Whether the last thing to sink in was a goal. */
  breathGoal?: boolean;
  flashBy?: Id; flashAt?: number; brains?: { by: Id; on: Id }; outrage?: { x: number; y: number; on?: Id; at: number };
  /** How many times: the cannibal, the invader. */
  nBrains?: number; nInvaders?: number;
  /** The invader and his shooter. */
  inv?: Id; cop?: Id;
}

const BALL_PLEA: Record<string, string> = {
  exploding: "Don't kick it! It's going to explode! It's a fucking BOMB!",
  magnetic: "Don't touch it! It's a trick! It goes in the net by itself!",
  chocolate: "Don't eat it! Don't EAT it! England will fuck us!",
};
const PLEAS = ["Don't fucking do it! It's a trick!", "Leave it! LEAVE IT! Kick it out! Kick it into the crowd!", "Why does nobody listen to me? I have a badge!"];
const MUTINY = ["No! NO! Not that one! I'm begging you!", "Boys? Boys, what are you doing? I'm your manager!", "I picked you! I PICKED you!"];
/** The secret couple: one of each. (Setup.ts squads: England's 7, Portugal's 9.) */
const COUPLE: [string, string] = ["Ricketts", "Leandro"];

const st = (w: World): StoryState | undefined => w.state.stadium?.story;
const playing = (a: Actor | undefined, tick: number): a is Actor => !!a?.fb && a.fb.status === "playing" && !isDown(a, tick) && !a.fb.boltAt && !a.fb.pose;
export const managerOf = (w: World, team: TeamIdx): Actor | undefined => { const x = st(w); const a = x?.mgr ? w.state.actors[x.mgr[team]] : undefined; return a && !a.dead ? a : undefined; };
const outfield = (w: World, t: TeamIdx): Actor[] => { const s = w.state, m = s.match!; return m.teams[t].squad.map((id) => s.actors[id]).filter((a): a is Actor => playing(a, s.tick) && a.fb!.slot !== 0); };
const surname = (a: Actor) => a.name.split(" ").pop()!;
/** The side that's had the MDMA, if either has. */
const lovedSide = (w: World): TeamIdx | -1 => (hasState(w, "loved", 1) ? 1 : hasState(w, "loved", 0) ? 0 : -1);
const wired = (w: World, t: TeamIdx) => !!w.state.match?.mods?.team[t].hyper || hasState(w, "hyper", t);
/** Hold him where he is (or take him to x, y) doing it till `secs` from now: football/ai.ts reads `pose`. */
function pose(w: World, a: Actor, kind: NonNullable<NonNullable<Actor["fb"]>["pose"]>["kind"], secs: number, at?: { x: number; y: number }, other?: Id): void {
  const s = w.state, b = s.match!.ball;
  if (b.owner === a.id) { b.owner = null; b.held = false; }
  a.fb!.pose = { kind, until: s.tick + Math.round(secs * 60), x: at?.x ?? a.x, y: at?.y ?? a.y, with: other };
  a.fb!.assault = undefined;
}

const hooked = new WeakSet<object>();
function hook(w: World): void {
  if (hooked.has(w.bus)) return;
  hooked.add(w.bus);
  w.bus.on((e) => {
    const x = st(w), m = w.state.match, s = w.state;
    if (!x || !m) return;
    if (e.type === "ball_fired") { x.balls++; x.lastBall = e.kind; }
    // (Not a goal into a side that has gone: ten goals against nobody each kept the story off the pitch for twenty
    // seconds, and the manager's pleas waited a hundred. Film, 6 Dec. A tap-in is a small beat.)
    const romp = e.type === "fb_goal" && (m.teams[e.team === 0 ? 1 : 0].squad.filter((id) => s.actors[id]?.fb?.status === "playing").length < 5 || Math.abs(m.score[0] - m.score[1]) > 4);
    if ((e.type === "fb_goal" && !romp) || e.type === "fb_stabbed" || e.type === "fb_ref_killed" || e.type === "fb_ball_exploded" || e.type === "story_mutiny_done" || (e.type === "fb_headstamp" && e.final)) { x.breathAt = s.tick; x.breathGoal = e.type === "fb_goal"; }
    if (e.type === "fb_ref_killed") { if (!x.killer1) x.killer1 = e.by; outrage(x, s.tick, e.x, e.y, e.by); }
    if (e.type === "ref_replaced" && e.assistant) x.upAt = s.tick;
    // The manager's head, stamped till it went (football/ai.ts finishOff, `prey`): he's dead.
    if (e.type === "fb_headstamp" && e.final && e.what === "manager") { const v = s.actors[e.on]; if (v && !v.dead) kill(w, v, s.actors[e.by]); w.bus.emit({ type: "story_mutiny_done", t: s.tick, on: e.on, by: e.by }); outrage(x, s.tick, v?.x ?? 0, v?.y ?? 0, e.by); }
    // A goal for a side on the gear: his shorts come down (owner: "sometimes").
    if (e.type === "fb_goal" && e.legit && !e.og && e.by && !x.flashBy && !x.did.includes("flash")) { const a = s.actors[e.by]; if (a?.fb && wired(w, a.fb.team) && chance(s.rng.world, 0.75)) { x.flashBy = a.id; x.flashAt = s.tick; } }
    // A head stamped in, a man opened up, by a coked man: he may go down on him.
    if ((e.type === "fb_headstamp" && e.final && !e.what && !e.official) || e.type === "fb_mutilate" || (e.type === "fb_stabbed" && (e.how === "gut" || e.how === "behead"))) {
      const by = s.actors[e.by], on = s.actors[e.on];
      if (by?.fb && on?.fb && wired(w, by.fb.team) && !x.brains && (x.nBrains ?? 0) < 2 && chance(s.rng.world, 0.6)) x.brains = { by: by.id, on: on.id };
      if (on) outrage(x, s.tick, on.x, on.y, e.by);
    }
    // One of Grozz's balls going off: the nearest of them in pieces (owner: "nearby players exploding, disembodied
    // limbs and viscera flying outward").
    if (e.type === "fb_ball_exploded") gibs(w, e.x, e.y, [...(e.out ?? []), ...(e.thrown ?? [])]);
  });
}
/** Something for the crowd to be outraged at: the newest, unless one's only just happened. */
function outrage(x: StoryState, tick: number, px: number, py: number, on?: Id): void { if (!x.outrage || tick - x.outrage.at > 60 * 12) x.outrage = { x: px, y: py, on, at: tick }; }

/** Within a few yards of it: dead, in bits. The kicker first. Three at most. */
function gibs(w: World, bx: number, by: number, ids: Id[]): void {
  const s = w.state, tick = s.tick, gone: Id[] = [];
  for (const id of ids) {
    const a = s.actors[id];
    if (!a?.fb || a.dead || gone.length >= 3) continue;
    if (gone.length > 0 && Math.hypot(a.x - bx, a.y - by) > 4.5) continue;
    a.x = bx + (a.x - bx) * 0.2; a.y = by + (a.y - by) * 0.2; a.vx = a.vy = 0;
    a.splat = tick; a.effects.bloody = tick + 60 * 240;
    if (a.fb.status !== "playing") { a.fb.status = "playing"; }
    kill(w, a);
    gone.push(id);
  }
  if (gone.length) w.bus.emit({ type: "story_gibs", t: tick, x: bx, y: by, who: gone });
  const x = st(w); if (x && gone.length) outrage(x, tick, bx, by);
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
  const anarchy = !!f.fsAnarchy, mutiny = x.cur === "mutiny" && !!x.mgr, brawl = x.cur === "invader" && !!x.inv && !x.cop;
  if (!anarchy && !mutiny && !brawl) return mods;
  const blank = (): TeamMods => ({ hyper: 0, slow: 0, lost: 0, ragged: 0, keen: 0, swarm: 0, feed: 0, clumsy: [], shun: null });
  const out: MatchMods = mods ?? { team: [blank(), blank()], lawless: 0, card: [0, 0], see: [1, 1] };
  // NO RULES AT ALL: two referees dead. Nothing is judged from here to the end, and it's rough from the start.
  if (anarchy) { out.lawless = Math.max(out.lawless, 0.85); out.anarchy = true; }
  const prey = (id: Id, what: string) => { const v = s.actors[id]; if (v && !v.dead) out.prey = [...(out.prey ?? []).filter((q) => q.id !== id), { id, what }]; };
  // Their manager is fair game to his own men, for as long as they're at it; the invader, to the men he came for.
  if (mutiny) prey(x.mgr![1], "manager");
  if (brawl) prey(x.inv!, "invader");
  return out;
}

const LIMIT: Record<StoryBeat, number> = { whistle2: 30, pleas: 9, mutiny: 30, burgers: 12, flash: 14, brains: 16, hugs: 8, dance: 8, comeout: 32, couple: 22, invader: 16 };
const GAP: Record<StoryBeat, number> = { whistle2: 6, pleas: 3, mutiny: 6, burgers: 6, flash: 5, brains: 4, hugs: 8, dance: 8, comeout: 6, couple: 6, invader: 4 };
/** In order of who goes first when two are ready at once: a story already begun goes on before a new one starts (film,
 *  5 Dec: the hug, then the dance and the kiss lost every turn to invaders and brains until Portugal had run off). */
const ORDER: StoryBeat[] = ["whistle2", "couple", "mutiny", "comeout", "dance", "flash", "pleas", "hugs", "burgers", "brains", "invader"];
const REPEAT = new Set<StoryBeat>(["brains", "invader"]);

/** Can it start now? */
function ready(w: World, x: StoryState, b: StoryBeat): boolean {
  const s = w.state, m = s.match!, f = s.stadium!.flags, tick = s.tick, live = m.phase === "live" && !m.halted;
  if (x.did.includes(b) && !REPEAT.has(b)) return false;
  // (The story of jobs: a job's set piece is the one thing on. A burger advert cut in between his powder's punch and its stamp.)
  if (s.stadium!.jobs) return false;
  const secs = m.clock, half = m.cfg.halfSeconds;
  switch (b) {
    case "whistle2": {
      // (The second half: the no-rules end of it is the second half's story, not a pile-up in the first. Critic, 5 Dec.)
      if (m.period < 2 || (f.fsRefKills ?? 0) !== 1 || f.fsAnarchy || !x.upAt || tick - x.upAt < 60 * 14 || !scriptOn(w) || scriptBeat(w)) return false;
      if (!m.officials.assistants.includes(m.officials.referee)) return false;
      return !!culprit(w, x);
    }
    case "pleas": return x.balls >= 2 && !!managerOf(w, 1);
    case "mutiny": return x.balls >= 3 && x.did.includes("pleas") && !!managerOf(w, 1) && mutineers(w).length > 0;
    // (A while in, with a referee there to do it, whichever: it's his sponsorship. Only the first referee's, it never
    // happened, since he's killed inside the first minute and a half when England are wired. Critic, 6 Dec.)
    case "burgers": return live && (m.period > 1 || secs > half * 0.2) && !f.fsAnarchy && refFit(w) && !scriptBeat(w) && (!wired(w, 0) || !wired(w, 1));
    // (In the celebration or not at all: a man dropping his shorts a minute after his goal, or at half-time, is nothing.)
    case "flash": { const a = x.flashBy ? s.actors[x.flashBy] : undefined; if (!a?.fb || a.fb.status !== "playing" || tick - (x.flashAt ?? 0) > 60 * 20) { x.flashBy = undefined; return false; } return true; }
    case "brains": { const b2 = x.brains; if (!b2) return false; const a = s.actors[b2.by], v = s.actors[b2.on]; if (!a?.fb || a.fb.status !== "playing" || !v) { x.brains = undefined; return false; } return !a.fb.finish && !a.fb.butcher && !a.fb.strike; }
    case "hugs": return live && lovedSide(w) >= 0 && secs > 15 && outfield(w, lovedSide(w) as TeamIdx).length >= 4;
    case "dance": return live && lovedSide(w) >= 0 && x.did.includes("hugs") && outfield(w, lovedSide(w) as TeamIdx).length >= 4;
    case "comeout": return live && lovedSide(w) >= 0 && x.did.includes("dance") && outfield(w, lovedSide(w) as TeamIdx).length >= 3;
    // (After the kiss, if there's a kiss to come: the kiss after two men having sex on the pitch fell flat. Critic,
    // 6 Dec. Not waiting for ever on it.)
    case "couple": return !!f.fsAnarchy && tick - f.fsAnarchy > 60 * 8 && m.phase === "live" && !!couple(w) && (!kissDue(w, x) || tick - f.fsAnarchy > 60 * 40);
    case "invader": { const o = x.outrage; if (!o) return false; if (tick - o.at > 60 * 40 || (x.nInvaders ?? 0) >= 2) { x.outrage = undefined; return false; } return m.phase !== "finished"; }
  }
}
/** Is the kiss still to come (the MDMA side started on it, and enough of them left to do it)? */
const kissDue = (w: World, x: StoryState) => lovedSide(w) >= 0 && x.did.includes("hugs") && !x.did.includes("comeout") && x.cur !== "comeout" && outfield(w, lovedSide(w) as TeamIdx).length >= 3;
const refFit = (w: World) => { const s = w.state, r = s.actors[s.match!.officials.referee]; return !!r?.off && !r.dead && !r.off.incapacitated && r.downUntil <= s.tick; };
/** The man for the second referee: whoever did the first, if he's still out there; any wired England lad if not. */
function culprit(w: World, x: StoryState): Actor | undefined {
  const s = w.state, m = s.match!, tick = s.tick, k = x.killer1 ? s.actors[x.killer1] : undefined;
  if (playing(k, tick) && k.fb!.team === 0) return k;
  return m.mods?.team[0].hyper ? outfield(w, 0)[0] : undefined;
}
/** Portugal's outfield, nearest their manager first: three of them go. */
function mutineers(w: World): Actor[] {
  const mg = managerOf(w, 1);
  if (!mg) return [];
  return outfield(w, 1).sort((a, b) => Math.hypot(a.x - mg.x, a.y - mg.y) - Math.hypot(b.x - mg.x, b.y - mg.y)).slice(0, 3);
}
/** The two of them, if they're both still out there; if not, any one of each. */
function couple(w: World): [Actor, Actor] | null {
  const e = outfield(w, 0), p = outfield(w, 1);
  const a = e.find((o) => surname(o) === COUPLE[0]) ?? e[e.length - 1], b = p.find((o) => surname(o) === COUPLE[1]) ?? p[p.length - 1];
  // (Both on their feet: two men floored in a brawl read as two injured men, not a couple. Critic, Stage 4.)
  const t = w.state.tick;
  return a && b && a.downUntil <= t && b.downUntil <= t ? [a, b] : null;
}
/** Two of them close together, for a hug. */
function pairOf(men: Actor[]): [Actor, Actor] | null {
  let best: [Actor, Actor] | null = null, bd = 1e9;
  for (let i = 0; i < men.length; i++) for (let j = i + 1; j < men.length; j++) { const d = Math.hypot(men[i].x - men[j].x, men[i].y - men[j].y); if (d < bd) { bd = d; best = [men[i], men[j]]; } }
  return best;
}

function start(w: World, x: StoryState, b: StoryBeat): boolean {
  const s = w.state, m = s.match!, tick = s.tick, mg = managerOf(w, 1);
  x.n = 0; x.men = undefined; x.on = undefined;
  switch (b) {
    case "whistle2": {
      const a = culprit(w, x);
      if (!a || !redAndRefused(w, a)) return false;
      x.by = a.id;
      w.bus.emit({ type: "story_whistle2", t: tick, by: a.id, ref: m.officials.referee });
      return true;
    }
    case "pleas": {
      if (!mg) return false;
      // Out of the dugout and down on his knees on the grass a metre inside the touchline, clear of the boards, where he stays (and
      // where they come for him). (Behind the board he was a man from the waist up wringing his hands. Critic, Stage 4.)
      const spot = { x: mg.x, y: -HW + 1 };
      goTo(mg, spot.x, spot.y); if (mg.npc) mg.npc.post = spot;
      w.bus.emit({ type: "story_pleas", t: tick, by: mg.id, kind: x.lastBall, x: spot.x, y: spot.y });
      return true;
    }
    case "mutiny": {
      if (!mg) return false;
      const men = mutineers(w);
      // (Sent in the next step: `prey` only takes once the mods have been made with him in.)
      w.bus.emit({ type: "story_mutiny", t: tick, by: men[0]?.id, on: mg.id, men: men.map((a) => a.id) });
      return true;
    }
    case "burgers": {
      const ref = s.actors[m.officials.referee];
      haltPlay(w, "burgers");
      say(w, ref, "Stop! Stop! This match is brought to you by McDonald's! Free burger vouchers, lads!", 3.6);
      w.bus.emit({ type: "story_burgers", t: tick, by: ref.id, x: ref.x, y: ref.y });
      return true;
    }
    case "flash": {
      const a = s.actors[x.flashBy!];
      x.flashBy = undefined;
      if (!a?.fb) return false;
      // (Not the slide or the pile-on: he stops where he is and they come to him. The celebration had him till the pose
      // was over, and nobody saw it. Film, 5 Dec.)
      a.fb.partyKind = undefined; a.fb.partyUntil = 0; a.fb.leap = undefined;
      pose(w, a, "flash", 9);
      x.by = a.id;
      w.bus.emit({ type: "story_flash", t: tick, by: a.id, team: a.fb.team, x: a.x, y: a.y });
      return true;
    }
    case "brains": {
      const { by, on } = x.brains!, a = s.actors[by], v = s.actors[on];
      x.brains = undefined; x.nBrains = (x.nBrains ?? 0) + 1;
      const dx = a.x - v.x, dy = a.y - v.y, dd = Math.hypot(dx, dy) || 1;
      // (On the far side of the body from the camera, so the body is seen in front of him: in front, he hid it and was a man
      // checking a pulse. Critic, 5 Dec.)
      // (Fourteen seconds, not eight: both lines are nine, and he had got up and gone before "he's having his brains". Film, 6 Dec.)
      pose(w, a, "eat", 14, { x: v.x + Math.sign(dx || 1) * 0.2, y: v.y - 0.6 }, v.id);
      x.by = a.id; x.on = v.id;
      w.bus.emit({ type: "story_brains", t: tick, by: a.id, on: v.id, team: a.fb!.team, x: v.x, y: v.y });
      return true;
    }
    case "hugs": {
      const t = lovedSide(w) as TeamIdx, men = outfield(w, t), p = pairOf(men);
      if (!p) return false;
      const mx = (p[0].x + p[1].x) / 2, my = (p[0].y + p[1].y) / 2;
      // (Into each other, not a yard apart: at 0.3 m it read as squaring up. Critic, 5 Dec.)
      pose(w, p[0], "hug", 6, { x: mx - 0.17, y: my }, p[1].id); pose(w, p[1], "hug", 6, { x: mx + 0.17, y: my }, p[0].id);
      x.men = [p[0].id, p[1].id];
      w.bus.emit({ type: "story_hugs", t: tick, by: p[0].id, on: p[1].id, team: t, x: mx, y: my });
      return true;
    }
    case "dance": {
      const t = lovedSide(w) as TeamIdx, men = outfield(w, t).slice(0, 4);
      if (men.length < 3) return false;
      const cx = men.reduce((q, a) => q + a.x, 0) / men.length, cy = men.reduce((q, a) => q + a.y, 0) / men.length;
      men.forEach((a, i) => pose(w, a, "dance", 6.5, { x: cx + Math.cos(i * 1.6) * 1.2, y: cy + Math.sin(i * 1.6) * 0.9 }));
      x.men = men.map((a) => a.id);
      w.bus.emit({ type: "story_dance", t: tick, by: men[0].id, team: t, x: cx, y: cy });
      return true;
    }
    case "comeout": {
      const t = lovedSide(w) as TeamIdx, men = outfield(w, t).sort((a, c) => Math.hypot(a.x, a.y) - Math.hypot(c.x, c.y)), p = pairOf(men.slice(0, 4));
      if (!p) return false;
      // Hand in hand, into the centre circle, and a kiss.
      // (Said, filmed and booed when they get there, not when they set off: the camera was on an empty circle. Film, 5 Dec.)
      pose(w, p[0], "kiss", 22, { x: -0.3, y: 0 }, p[1].id); pose(w, p[1], "kiss", 22, { x: 0.3, y: 0 }, p[0].id);
      x.men = [p[0].id, p[1].id];
      return true;
    }
    case "couple": {
      const c = couple(w);
      if (!c) return false;
      const mx = (c[0].x + c[1].x) / 2, my = (c[0].y + c[1].y) / 2;
      pose(w, c[0], "sex", 20, { x: mx - 0.2, y: my }, c[1].id); pose(w, c[1], "sex", 20, { x: mx + 0.2, y: my }, c[0].id);
      x.men = [c[0].id, c[1].id];
      w.bus.emit({ type: "story_couple", t: tick, by: c[0].id, on: c[1].id, x: mx, y: my });
      return true;
    }
    case "invader": {
      const o = x.outrage!;
      x.outrage = undefined; x.nInvaders = (x.nInvaders ?? 0) + 1;
      // Out of the stand on the near side, level with it.
      const from = { x: Math.max(-40, Math.min(40, o.x)), y: -HW - 1.8 };
      const inv = spawnStaff(w, "fan", "fan", "Pitch invader", from.x, from.y, { lines: [] }, { speed: 5 });
      say(w, inv, pick(w, ["Oi! OI! You fucking animal!", "Come on then! COME ON!", "I'll fucking have you!"]), 2.6);
      x.inv = inv.id; x.on = o.on; x.cop = undefined;
      // A wired side near it and he's theirs; otherwise the armed police are already at the front of the stand.
      const theirs = o.on ? s.actors[o.on] : undefined;
      if (!(theirs?.fb && wired(w, theirs.fb.team) && theirs.fb.status === "playing")) {
        const cop = spawnStaff(w, "pitchsteward", "police", "Armed officer", from.x + 3, -HW - 1.4, { lines: [] });
        x.cop = cop.id;
      }
      w.bus.emit({ type: "story_invader", t: tick, by: inv.id, on: o.on, x: from.x, y: from.y, shot: !!x.cop });
      return true;
    }
  }
}
const pick = (w: World, xs: string[]) => xs[Math.floor(rnd(w.state.rng.world) * xs.length)];

/** On with it; true when it's over. */
function step(w: World, x: StoryState, b: StoryBeat, age: number): boolean {
  const s = w.state, m = s.match!, f = s.stadium!.flags, tick = s.tick, mg = managerOf(w, 1), n = x.n ?? 0;
  const posed = (ids?: Id[]) => (ids ?? []).some((id) => !!s.actors[id]?.fb?.pose);
  switch (b) {
    case "whistle2": {
      // (Floored and left, not killed: film, 5 Dec. He goes back and finishes it.)
      const a = x.by ? s.actors[x.by] : undefined, ref = s.actors[m.officials.referee];
      if (age >= 5 && tick % 60 === 0 && a?.fb && ref && !ref.dead && !a.fb.assault && !a.fb.finish) sendAfter(w, a, ref, "kick", true);
      return (f.fsRefKills ?? 0) >= 2;
    }
    case "pleas": {
      if (!mg) return true;
      // One line as it lands, another as somebody goes for it.
      const lines = [BALL_PLEA[x.lastBall ?? ""] ?? PLEAS[0], PLEAS[(x.balls + 1) % PLEAS.length]];
      if (n < lines.length && age >= n * 3.5) { say(w, mg, lines[n], 3.2); x.n = n + 1; }
      return age >= 7;
    }
    case "mutiny": {
      if (!mg) return true;
      if (n === 0) { say(w, mg, BALL_PLEA[x.lastBall ?? ""] ?? PLEAS[0], 2.8); x.n = 1; return false; }
      if (n === 1 && age >= 2.5) {
        const men = mutineers(w);
        men.forEach((a, i) => sendAfter(w, a, mg, i === 0 ? "headbutt" : "punch", i === 0));
        say(w, mg, pick(w, MUTINY), 2.8);
        x.by = men[0]?.id; x.n = 2;
      }
      return false;
    }
    case "burgers": {
      const ref = s.actors[m.officials.referee];
      if (n === 0 && age >= 3) {
        // The two nearest him take one each and are off up the tunnel with it.
        // (Not a man on the gear, and not one with a weapon in his hand: the burger took the knifeman the script had for the
        // referee, and nobody killed him. Test, 5 Dec. A man who's wired doesn't want a burger.)
        // (Nor a man the police have been given a name for: the burger took their number 10 up the tunnel with the gear
        // in his boot bag before the copper got to him. Test, 6 Dec.)
        const tipped = new Set((s.stadium?.tipoffs ?? []).map((t) => t.target));
        const men = ([0, 1] as TeamIdx[]).filter((t) => !wired(w, t)).flatMap((t) => outfield(w, t)).filter((a) => !a.hand && !tipped.has(a.id)).sort((a, c) => Math.hypot(a.x - ref.x, a.y - ref.y) - Math.hypot(c.x - ref.x, c.y - ref.y)).slice(0, 2);
        for (const a of men) boltPlayer(w, a.id);
        x.men = men.map((a) => a.id); x.n = 1;
        w.bus.emit({ type: "story_burgers_go", t: tick, men: x.men, teams: men.map((a) => a.fb!.team) });
      }
      if (n === 1 && age >= 4.5) {
        for (const t of [0, 1] as TeamIdx[]) { const mm = managerOf(w, t); if (mm && (x.men ?? []).some((id) => s.actors[id]?.fb?.team === t)) say(w, mm, t === 0 ? "What the fuck are you doing? Get back on! GET BACK ON!" : "Where are you going? WHERE ARE YOU GOING?", 3); }
        x.n = 2;
      }
      // Off the end of the tunnel: gone, for a burger.
      for (const id of x.men ?? []) { const a = s.actors[id]; if (a?.fb?.status === "playing" && a.y < -HW - 2) removePlayer(w, id, "burgers"); }
      if (age >= 8 && m.halted === "burgers") resumePlay(w);
      return age >= 10;
    }
    case "flash": {
      const a = x.by ? s.actors[x.by] : undefined, ref = s.actors[m.officials.referee];
      if (!a?.fb || a.fb.status !== "playing") return true;
      // The referee over to book him for it; he isn't having that either.
      if (n === 0 && age >= 3 && refFit(w)) { w.bus.emit({ type: "story_flash_card", t: tick, by: a.id, ref: ref.id }); x.n = 1; }
      if (n === 1 && age >= 4.5) { a.fb.pose = undefined; sendAfter(w, a, ref, "punch"); x.n = 2; }
      return (n >= 2 && (ref.downUntil > tick || ref.dead)) || (n === 0 && !refFit(w) && age >= 6);
    }
    case "brains": return !posed(x.by ? [x.by] : []);
    case "hugs": case "dance": return !posed(x.men);
    case "comeout": {
      const [a, b] = (x.men ?? []).map((id) => s.actors[id]);
      if (n === 0 && a && b && ((Math.hypot(a.x, a.y) < 1.2 && Math.hypot(b.x, b.y) < 1.2) || age >= 20)) {  // (12 s was too short: "they've kissed" over two men still walking there. Film, 6 Dec.)
        w.bus.emit({ type: "story_comeout", t: tick, by: a.id, on: b.id, team: a.fb!.team, x: 0, y: 0 });
        x.n = 1;
      }
      return !posed(x.men);
    }
    case "couple": return !posed(x.men);
    case "invader": {
      const inv = x.inv ? s.actors[x.inv] : undefined, cop = x.cop ? s.actors[x.cop] : undefined;
      if (!inv || inv.dead) return age > 3;
      const tgt = x.on ? s.actors[x.on] : undefined, to = tgt && !tgt.dead ? tgt : { x: m.ball.x, y: m.ball.y };
      if (inv.downUntil <= tick && tick % 30 === 0) goTo(inv, to.x, to.y, true);
      if (cop && n === 0 && Math.abs(inv.y) < HW) {
        // On the grass: shot. Twice.
        cop.facing = Math.atan2(inv.y - cop.y, inv.x - cop.x);
        w.bus.emit({ type: "gunshot", t: tick, by: cop.id, x: cop.x, y: cop.y });
        w.bus.emit({ type: "gunshot", t: tick + 12, by: cop.id, x: cop.x, y: cop.y });
        inv.effects.bloody = tick + 60 * 240; kill(w, inv, cop);
        w.bus.emit({ type: "story_invader_shot", t: tick, by: cop.id, on: inv.id, x: inv.x, y: inv.y });
        x.n = 1;
      }
      if (!cop && n === 0 && Math.abs(inv.y) < HW + 1 && tgt?.fb) { sendAfter(w, tgt, inv, "headbutt", true); x.n = 1; }
      return age > LIMIT.invader - 1;
    }
  }
}

/** Does the story still want Portugal on the pitch (the MDMA lads not yet out, the manager not yet dealt with)? The
 *  written match's walk-off waits for it. */
export function storyNeedsThem(w: World): boolean {
  const s = w.state, x = s.stadium?.story, m = s.match;
  if (!x || !m || m.phase === "finished" || s.stadium!.jobs) return false;
  if (x.cur && ["hugs", "dance", "comeout", "pleas", "mutiny", "burgers", "couple"].includes(x.cur)) return true;
  const d = x.did;
  const f = s.stadium!.flags;
  if (f.fsAnarchy && !d.includes("couple") && couple(w)) return true;
  // (The second referee is the second half's; with them gone it was goal after goal into an empty net, and a goal ends the
  // stand-off over the card, so he was sent off instead of killing the man. Test, 5 Dec.)
  if ((f.fsRefKills ?? 0) === 1 && !f.fsAnarchy && (!d.includes("whistle2") || x.cur === "whistle2")) return true;
  // (And the pleas due but waiting their turn: the beats wait longer now for a lull, and Portugal ran off before their
  // manager had begged, so the mutiny never came. Film, 6 Dec.)
  return (lovedSide(w) === 1 && d.includes("hugs") && !d.includes("comeout")) || (d.includes("pleas") && !d.includes("mutiny") && !!managerOf(w, 1)) ||
    (!d.includes("pleas") && x.balls >= 2 && !!managerOf(w, 1) && m.period <= 2);
}

/** Is something big still sinking in (a beat of the story on, or a goal, a killing or a blast in the last twenty
 *  seconds)? The written match's next beat waits for it. */
export function storyBusy(w: World): boolean {
  const s = w.state, x = s.stadium?.story;
  return !!x && (!!x.cur || s.tick - (x.breathAt ?? -1e9) < 60 * 20);
}

/** Is the story still going (a beat on, or one ready to start)? The written match's early whistle waits for it. */
export function storyGoing(w: World): boolean {
  const s = w.state, x = s.stadium?.story, m = s.match;
  if (!x || !m || m.phase === "finished") return false;
  return !!x.cur || ORDER.some((b) => ready(w, x, b));
}

/** The match clock while something's being let play out (owner, 6 Dec: "too much weight placed on the match timer, not
 *  enough on letting things play out"; research rule 20, docs/research/broadcast-direction.md). A beat of the story on,
 *  play stopped, a goal being celebrated, or a killing or a goal in the last eight seconds: the clock goes at half
 *  speed, so the minutes aren't spent while everyone's watching something else. The football itself is not
 *  touched: only how much of the half it uses up. */
function breathe(w: World, x: StoryState | undefined): void {
  const s = w.state, m = s.match!;
  if (!m.cfg.venue) return;
  // (The story of jobs: the clock moves at job boundaries, and jobs.ts moves it.)
  if (s.stadium!.jobs) return;
  // (At 0.4 for twelve seconds after each, a film of a coked match ran at under half speed nearly throughout: thirteen
  // minutes for a five-minute match. Half speed, eight seconds.)
  const slow = !!x?.cur || !!m.halted || m.phase === "goal_pause" || (x?.breathAt !== undefined && s.tick - x.breathAt < 60 * 8);
  // (The second half went by in two thirds of the first's time: fewer beats to slow it. Critics, 6 Dec. It now runs
  // no faster to watch than the first did: the clock at 0.7 while it is ahead of the first half's pace.)
  // (From the goal to the kick-off the clock stands still; ordinary play with nothing on for a while and nothing just
  // gone, a quarter as fast again: the time goes to the moments, not the football between them. Owner, 6 Dec: "give the
  // humor and absurdity time to breathe ... I still don't want matches to feel tediously long"; research,
  // docs/research/comic-timing.md rules 14 and 20.)
  // (Not while something Grozz set up is on its way, a copper he tipped off walking on: that is the build-up to a
  // payoff, not routine. Test, 6 Dec: half-time came first and the copper never got his man.)
  const st0 = s.stadium!, his = st0.tipoffs.some((t) => t.stage !== "done") || Object.values(st0.schemes ?? {}).some((sc) => sc.variant && !sc.done);
  const routine = !slow && !his && !scriptOn(w) && !!x && s.tick - (x.breathAt ?? -1e9) > 60 * 20 && s.tick - (x.endAt ?? -1e9) > 60 * 10 && m.phase === "live";
  // (Not for a goal in a rout: the clock runs on through those. Critic, 6 Dec, late: 12-2, three minutes of goals.)
  const men = (t: 0 | 1) => m.teams[t].squad.filter((id) => s.actors[id]?.fb?.status === "playing").length;
  const rout = Math.abs(m.score[0] - m.score[1]) > 4 || men(0) < 5 || men(1) < 5;
  // (Nor the slower clock after it: the slowing is for what has to sink in, and the sixth goal doesn't.)
  const afterRoutGoal = rout && !!x?.breathGoal && !x.cur && !m.halted && m.phase !== "goal_pause";
  let rate = m.phase === "goal_pause" ? (rout ? 1 : 0) : slow && !afterRoutGoal ? 0.5 : routine ? 1.25 : 1;
  if (x && (m.period === 1 || m.period === 2) && m.phase !== "break") {
    const h = x.half;
    if (!h || h.p !== m.period) x.half = { p: m.period, t0: s.tick - Math.round(m.clock * 60), r1: m.period === 2 && h?.p === 1 ? h.r1 : undefined };
    else if (m.period === 1 && m.clock > 10) h.r1 = (s.tick - h.t0) / m.clock;
    else if (m.period === 2 && h.r1 && !slow && m.clock > 5 && (s.tick - h.t0) / m.clock < h.r1 * 0.92) rate = 0.7;
  }
  m.clockRate = rate;
}

/** Every quarter of a second: a beat under way goes on, or the next one starts if it's time and nothing else is on. */
export function stepStory(w: World): void {
  const s = w.state, m = s.match, stadium = s.stadium, tick = s.tick;
  if (!m || !stadium || m.phase === "finished" || tick % 15 !== 0) return;
  breathe(w, stadium.story);
  hook(w);
  const x = (stadium.story ??= { did: [], cur: null, at: tick, next: 0, balls: 0 });
  if (m.phase === "pre") return;
  managers(w, x);
  // Anyone who ran for it and is over the line is gone, whether or not the beat that sent him is still on. (A man who
  // fled stopped a hand's breadth past the line after the flight's own sweep had finished, and stood there on the team
  // sheet to the end. Test, 6 Dec, late.)
  for (const t of [0, 1] as TeamIdx[]) for (const id of m.teams[t].squad) {
    const a = s.actors[id];
    if (a?.fb?.status === "playing" && a.fb.boltAt && tick - a.fb.boltAt > 60 && a.y < -HW - 1.5) removePlayer(w, id, (x.men ?? []).includes(id) && x.did.includes("burgers") ? "burgers" : "fled");
  }
  if (x.cur) {
    const age = (tick - x.at) / 60;
    if (step(w, x, x.cur, age) || age > LIMIT[x.cur]) {
      if (x.cur === "burgers" && m.halted === "burgers") resumePlay(w);
      // Spread over the match, not all in the first half (film, 5 Dec: every beat over by the 28th minute, and then
      // nothing but goals): the start of the next at least the time left shared out among the beats not yet seen.
      const half = m.cfg.halfSeconds, left = m.period === 1 ? 2 * half - m.clock : m.period === 2 ? half - m.clock : 0;
      const todo = ORDER.filter((b) => b !== x.cur && !x.did.includes(b)).length;
      // (And room after each to take it in: eight seconds at least of nothing new, eighteen from the start of one to the
      // start of the next. Owner, 6 Dec: "none of the plays are allowed to breathe".)
      const space = Math.max(18, Math.min(30, left / (todo + 1)));
      x.did.push(x.cur); x.next = Math.max(tick + 60 * Math.max(8, GAP[x.cur]), x.at + 60 * space); x.cur = null; x.by = undefined; x.endAt = tick; x.waitFrom = undefined;
    }
    return;
  }
  // (Not waiting on the written match: its later beats run to the whistle, and the story starved behind them. The two
  // that would fight it for the same men, the second referee and the burgers, ask for themselves.)
  // (Nothing new at half-time: nobody is watching the pitch, and nor is the camera. Film, 5 Dec.)
  if (m.phase === "break") return;
  // (Nothing new for twelve seconds after a goal, a killing or a blast: it has to be seen and said first. Critic, 6 Dec:
  // a stamping, a goal, a flash, a stabbing, the manager's pleas and the referee's murder inside a minute.)
  // (Twenty now: a peak, then a relax before the next. Research, comic-timing.md rule 18; critic, 6 Dec, round 3: the
  // referee's killing and the blast four seconds apart, the mutiny, a goal and the manager's death inside sixteen.)
  if (tick - (x.breathAt ?? -1e9) < 60 * 20) return;
  // The shorts come down in the celebration, whatever the spacing says.
  if (ready(w, x, "flash") && start(w, x, "flash")) { x.cur = "flash"; x.at = tick; return; }
  if (tick < x.next) return;
  // (Not in a goal's celebration: the camera and the booth are on the goal, and the beat went by unseen. Critic, 6 Dec.)
  if (m.phase === "goal_pause") return;
  // (Nor over something Grozz set up playing out: the burgers stopped play nine ticks after the real referee walked
  // back on, and the two referees never had their argument. Test, 6 Dec.)
  // (Schemes look every half second: two seconds after the real referee is back, so whatever it sets off goes first.)
  if (Object.values(s.stadium!.schemes ?? {}).some((sc) => sc.variant && !sc.done) || tick - (s.stadium!.flags.refBackTick ?? -1e9) < 120) return;
  // (Into a lull: not with the ball near a goal or a man in the middle of doing another in, for up to ten seconds. Three
  // goals went in off screen while the camera was on a beat, and a stamping came 2.7 s into the dance. Critic, 6 Dec,
  // round 3; research rules 16 and 17.)
  if (!lull(w)) { x.waitFrom ??= tick; if (tick - x.waitFrom < 60 * 10) return; }
  for (const b of ORDER) if (ready(w, x, b) && start(w, x, b)) { x.cur = b; x.at = tick; x.waitFrom = undefined; return; }
}
/** Nothing on the pitch that a beat would be shown over: the ball well away from both goals, and nobody at a man. */
function lull(w: World): boolean {
  const s = w.state, m = s.match!, b = m.ball;
  if (m.phase === "live" && Math.abs(b.x) > HL - 22) return false;
  for (const t of [0, 1] as TeamIdx[]) for (const a of outfield(w, t)) { const f = a.fb!; if (f.assault || f.finish || f.butcher) return false; }
  return true;
}
