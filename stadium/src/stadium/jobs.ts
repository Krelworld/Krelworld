// The story of jobs (owner, 9 Dec: "Model b"; docs/redesign/OPTIONS.md sections 3 and 5). One job at a time, in one
// line of eight words or fewer with one marker; a fight on the way to each; paid off at once. The line says what to
// achieve, never how: a job is done when its end is true, however it came about, and nothing here fails him for
// doing it another way.
//
// This is a mode beside the sandbox, not a change to it: nothing in this file runs unless `startJobs` was called on
// the day (the view does, for a new story; the tests and the scripted sessions don't unless they ask). The sandbox
// is Free Roam, untouched. No new world rule: the men he fights are ordinary people put where the job is, and the
// offence he doesn't commit by hitting them is the "fair game" flag the referee's match already uses (security.ts).
//
// The quarter-final is five jobs (OPTIONS section 5). Between them the match waits for him (play held at a restart,
// the clock stopped), and each job's end starts an ACT of the match, watched from his seat: the job's payoff, under
// black bars, with one caption saying whose doing it is. The score follows the jobs: 1-0, 2-0, 2-0, 3-0.
//   1 tea   the bag in England's tea             the cut-away to England's drinks
//   2 in    into the ground                      act 1: kick-off, the punch and the stamp, 1-0
//   3 bomb  a bomb on the pitch                  act 2: their man over the ticking ball, the blast, 2-1, half-time
//   4 ref   the referee (half-time, at the bar)  act 3: the linesman has the whistle; the second half
//   5 arm   something for England to hit with    act 4: the hammer, their side running, the empty net, 3-0, the whistle
import type { World } from "../core/world";
import type { Actor, Id } from "../core/types";
import { ITEM_DEFS, moveItem, spawnItem } from "../core/items";
import { specialBall } from "../football/api";
import { sendAfter } from "../football/ai";
import { shootAt } from "../football/ball";
import { FORMATIONS, HL, HW } from "../football/config";
import { endPeriod, GOAL_PAUSE } from "../football/match";
import { beginRestart } from "../football/restarts";
import type { MatchState, TeamIdx } from "../football/types";
import { dirOf } from "../football/util";
import { incapacitated, pickFight } from "./combat";
import { promoteAssistant } from "./fstates";
import { calmDown, isSecurity } from "./security";
import { say, spawnStaff } from "./npc";
import { areaAt, BALLWORKS, SPOTS, VENUE } from "./layout";
import { englandArmed, spiked, TICKET } from "./missions";
import { blowEarly, type Beat } from "./script";
import { armName, armsOn, plantSpots } from "./scheme_special";
import { saveCheckpoint, type Game } from "./game";
import type { Step } from "./guide";

export type JobId = "tea" | "in" | "bomb" | "ref" | "arm" | "watch" | "over";
/** The jobs he is given, in order. ("watch" is an act of the match between two of them; "over" is full time.) */
export const JOBS: JobId[] = ["tea", "in", "bomb", "ref", "arm"];
export interface JobsState {
  id: JobId;
  /** When this job (or act) began. */
  since: number;
  done: JobId[];
  /** The man minding the drinks machine, and the man with the ticket money. */
  minder: Id; mark: Id;
  /** When the minder last had a go (he comes again after a breath, while Grozz is at his machine). */
  minderAt?: number;
  /** The first stamp on his powder: when it landed. */
  stampAt?: number;
  /** When the man with the money last had a go; and whether it was his money that got Grozz in (the payoff says so). */
  markAt?: number; robbed?: boolean;
  barked?: Record<string, number>;
  // ---- The match between the jobs ----
  /** Watching: which act (1 to 4), how far into it, and since when. */
  act?: number; step?: string; stepAt?: number;
  /** The set piece is on the screen: black bars, and the one caption (whose doing it is). */
  bars?: boolean; cap?: string;
  /** What the thing itself has landed: a tap skips the rest of the act. And the tap. */
  tail?: boolean; skip?: boolean;
  /** The beats of the written match that may start now (script.ts). */
  allow?: Beat[];
  /** A goal being walked in for this side, and since when. */
  force?: TeamIdx; forceAt?: number;
  /** Where the picture is, while he watches (the view obeys it: stadium.ts, the seated camera): on a man (and another
   *  with him), or a place; this many metres across; until this tick. `hard`: over whatever else has the picture.
   *  (Cold read of the film, 10 Dec: half of every scene was dots, and no goal was seen being scored.) */
  shot?: { key: string; who?: Id; with?: Id; x?: number; y?: number; span: number; until: number; hard?: boolean };
  /** A goal staged in front of the camera: who has it, which side of the goal he is, when he shoots, when he shot. */
  goal?: { by: Id; side: number; team: TeamIdx; at: number; shotAt?: number; dived?: boolean };
  /** Who scored the job's goal: the picture goes to him once the net has been seen. */
  scorer?: Id;
  /** Which side of the goal the last staged goal was struck from (1 or -1). */
  goalSide?: number;
  /** When their side ran; when the weapon went over the rail. */
  fleeAt?: number; armedAt?: number;
  /** When the bomb went down the hatch; when it went off. */
  bombAt?: number; blastAt?: number;
  /** The referee's act: who of England's went for one of theirs in front of the new man, and when it landed. */
  fouled?: Id; blowAt?: number; victim?: Id;
  /** Portugal's firm at the hatch; the officials at the bar (the referee first); the man with the hammer. */
  firm?: Id[]; refs?: Id[]; hammer?: Id;
  /** When one of the job's men last had a go at him. */
  fightAt?: number;
  /** The lads stood with each job's man (ordinary ones: two blows each, and they come at him together). */
  lads?: Partial<Record<JobId, Id[]>>;
  /** This job's retry point has been moved up to its men (nearSave): once a job. */
  nearSaved?: boolean;
  /** Bystanders the story has given a line (the screen shows what they say: stadium.ts). */
  said?: Id[];
  /** What he had in his hand when the referee went down ("YOUR HAMMER", or his fists). */
  refWith?: string;
  /** What England were given. */
  armed?: string;
  /** The bill, for full time: what each job of his cost them. */
  tally: { stamped: number; blown: number; killed: number; fled: number };
}
/** The line on the screen: what to achieve, in eight words or fewer. */
export const JOB_LINE: Record<JobId, string> = {
  tea: "Get the bag in England's tea", in: "Get into the ground", bomb: "Put a bomb on the pitch",
  ref: "Get rid of the referee", arm: "Give England something to hit with", watch: "", over: "",
};
/** What he starts the story with: a fiver (Kev: "Ticket's forty-five. You've got a fiver.") and the bag. */
export const JOB_MONEY = 5;
/** What Kev pays for each job, the moment it is done. (The first is a tenner: he is still short of a ticket.) */
export const JOB_PAY: Partial<Record<JobId, number>> = { tea: 10, in: 20, bomb: 40, ref: 60, arm: 100 };
/** Kev rings with each job before it starts: who, where, and why (k is Kev, g is Grozz; the clip is
 *  v_jb_<job>_<n>, tools/job_calls.py). The line on the card says what to achieve; this says what it is about.
 *  (Owner, 10 Dec: "the objectives aren't clear enough", not enough "cutscenes or dialog".) */
export const JOB_BRIEF: Partial<Record<JobId, ["k" | "g", string][]>> = {
  tea: [["k", "Grozz. That bag I gave you. England's drinks come out of the machine in the yard. Pipe marked HOME."], ["g", "You want me to drug England."], ["k", "I want England angry. Three Portuguese are minding it. Batter them, pour it in."], ["g", "Was gonna batter them anyway."]],
  in: [["k", "Lovely. Now get in the ground. Ticket's forty-five quid off Dodgy Del."], ["g", "Forty-five quid? For football?"], ["k", "Flash Nuno's counting sixty out in the open, him and two mates. Help yourself."], ["g", "Sorted, then."]],
  bomb: [["k", "One nil. Not enough. Portugal's firm brought a ball that isn't a ball. Fat Zé's holding it."], ["g", "What is it, then?"], ["k", "It's a bomb, Grozz. Take it off him and drop it down the ball hatch. It comes out on the pitch."], ["g", "Like a vending machine."]],
  ref: [["k", "Half-time. That referee's seen all of it and he's writing it down. He's at the bar with his linesmen."], ["g", "Want me to have a word?"], ["k", "I want him unconscious. The fourth official's a mate of mine. He'll see nothing."], ["g", "Lovely bloke."]],
  arm: [["k", "Last one. England need something to hit with. A lad called Martelo's brought a claw hammer to the football."], ["g", "That's not allowed."], ["k", "Take it off him. Pass it over the rail to our lad on the throw-in. He'll know what it's for."], ["g", "Ah, bless him."]],
};
/** The score when each act is over, and the minute on the clock (it moves at job boundaries, and nowhere else). */
const SCORE: Record<number, [number, number]> = { 1: [1, 0], 2: [2, 0], 3: [2, 0], 4: [3, 0] };
/** Where the hatch to the pitch-side magazine is (inside, on the south concourse: layout.ts BALLWORKS). */
export const HATCH = BALLWORKS.hatchStand;

export const jobsOf = (w: World): JobsState | undefined => w.state.stadium?.jobs;
export const jobsOn = (w: World): boolean => !!w.state.stadium?.jobs;

/** Start the story on a day just made (before its first step). The quarter-final only: nothing else is written. */
export function startJobs(g: Game): void {
  const w = g.w, s = w.state, st = s.stadium!, pc = s.actors[st.pc];
  if (st.jobs || !pc || VENUE.id !== "qf") return;
  pc.money = JOB_MONEY;
  // (Portugal kick off: they score first, and from their own kick-off it takes seconds.)
  if (s.match) s.match.firstKick = 1;
  // The bag is in his pocket: no shopping on the way to the first job.
  if (![pc.hand, ...pc.pockets].some((id) => !!id && s.items[id]?.def === "powder")) spawnItem(s, "powder", { k: "pocket", a: pc.id });
  // He knows which pipe is England's: it says HOME on it.
  const sc = st.schemes?.special; if (sc && !sc.clues.pipes) sc.clues.pipes = 1;
  const sp = plantSpots();
  // The man minding the machine: one of theirs, stood at England's hatch. He starts it, so finishing it is no offence.
  const minder = spawnStaff(w, "local", "fan", "Big Tiago", sp.atHome.x, sp.atHome.y + 0.5, { team: 1, hard: true, stay: true, lines: ["Sai daqui, gordo."] }, { id: "job_minder", money: 12 });
  minder.facing = Math.PI / 2;
  // The man with the ticket money, on the way to Del: counting it where anyone can see. (Open ground: the first
  // spot was under the charity shop's glass roof, and the fight was two grey shapes behind it.)
  const mark = spawnStaff(w, "local", "fan", "Flash Nuno", SPOTS.tout.x - 10, SPOTS.tout.y - 0.5, { team: 1, hard: true, stay: true, lines: ["Sixty on Portugal. Easy money."] }, { id: "job_mark", money: 60 });
  mark.facing = Math.PI;
  st.flags[`fair_${minder.id}`] = 1; st.flags[`fair_${mark.id}`] = 1;
  // Del sells in the open, on the way to the gate: where he stands in Free Roam the charity shop's roof is between
  // him and the camera, and Grozz bought his ticket as a grey shape behind it (critic, 10 Dec).
  const del = Object.values(s.actors).find((a) => a.npc?.shop === "tout");
  if (del) { del.x = -13; del.y = 52; del.npc!.post = { x: del.x, y: del.y }; del.facing = Math.PI / 2; }
  // (Room to fight in: the lads stood talking at the machine are stood talking up the yard instead. A fist that
  // misses its man into a stag party had him nicked twenty seconds into the first film.)
  for (const a of Object.values(s.actors)) {
    if (!a.npc || a === minder || a === mark || a.npc.job === "dog" || a.fb || a.off || !a.npc.post) continue;
    if (Math.hypot(a.x - sp.atHome.x, a.y - sp.atHome.y) < 6.5) { a.x -= 11; a.y += 3.5; a.npc.post = { x: a.x, y: a.y }; }
  }
  st.jobs = { id: "tea", since: s.tick, done: [], minder: minder.id, mark: mark.id, tally: { stamped: 0, blown: 0, killed: 0, fled: 0 } };
  lads(w, st.jobs, "tea", ["Zeca", "Tó"], minder.x, minder.y, [[-1.7, 1.1], [1.7, 1.1]], Math.PI / 2, "Portugal!");
  lads(w, st.jobs, "in", ["Beto", "Chico"], mark.x, mark.y, [[0.4, 1.5], [0.6, -1.5]], Math.PI, "Easy money.");
  // (The day's first checkpoint is the story's: a retry starts the job again, not the sandbox.)
  saveCheckpoint(g, "arrival", `Job: ${JOB_LINE.tea}`);
  w.bus.emit({ type: "job_start", t: s.tick, job: "tea", line: JOB_LINE.tea });
}

const up = (w: World, a: Actor | undefined): a is Actor => !!a && !a.dead && !a.heldBy && !a.hiddenIn && !incapacitated(w, a) && !a.off?.incapacitated;
const inside = (w: World, pc: Actor) => !!w.state.stadium!.admitted || (VENUE.inside(pc.x, pc.y) && !pc.hiddenIn);
const hasTicket = (w: World, pc: Actor) => [pc.hand, ...pc.pockets].some((id) => !!id && w.state.items[id]?.def === "ticket");
const standing = (w: World, a: Actor): boolean => up(w, a);
const gap = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
/** Is the minder still between him and England's hatch: on his feet and at the machine. */
export function minded(w: World): Actor | null {
  const j = jobsOf(w); if (!j || j.id !== "tea") return null;
  const m = w.state.actors[j.minder], sp = plantSpots();
  return up(w, m) && Math.hypot(m.x - sp.atHome.x, m.y - sp.atHome.y) < 3.2 ? m : null;
}
/** Portugal's firm at the hatch: whoever of them is still on his feet and near it. */
export function firmUp(w: World): Actor[] {
  const j = jobsOf(w); if (!j || j.id !== "bomb") return [];
  return (j.firm ?? []).map((id) => w.state.actors[id]).filter((a) => up(w, a) && gap(a, HATCH) < 14);
}
/** What he could hand an England player: the first weapon he is carrying. */
export function weaponOn(w: World, pc: Actor) {
  // (The hammer, if he has it: it is what Kev sent him for. With a knife off some lad's body in the next pocket, the
  // line said "kitchen knife", the button "knife", and the caption and the bill after it. Critic, 10 Dec.)
  return armsOn(w, pc)[0];
}
/** The lads stood with a job's man: ordinary Portuguese, no guard, who come at him two at a time. (Owner, 10 Dec:
 *  "you've completely ruined the combat, it no longer feels kinetic, you can no longer smash anyone up". Every job's
 *  man was a big lad behind a guard, met one at a time: a fight was waiting for a swing, once.) */
function lads(w: World, j: JobsState, job: JobId, names: string[], x: number, y: number, at: number[][], face: number, line: string): Id[] {
  const st = w.state.stadium!;
  const ids = names.map((nm, i) => { const a = spawnStaff(w, "local", "fan", nm, x + at[i][0], y + at[i][1], { team: 1, stay: true, lines: [line] }, { id: `job_${job}${i + 1}`, money: 4 + i * 3 }); a.facing = face; st.flags[`fair_${a.id}`] = 1; return a.id; });
  (j.lads ??= {})[job] = ids;
  return ids;
}
/** A job's men: the one with the name, and the lads with him. */
export function menOf(w: World, j: JobsState, id: JobId = j.id): Actor[] {
  const s = w.state, own = id === "tea" ? [j.minder] : id === "in" ? [j.mark] : id === "bomb" ? j.firm ?? [] : id === "ref" ? j.refs ?? [] : id === "arm" ? [j.hammer] : [];
  return [...own, ...(j.lads?.[id] ?? [])].map((x) => (x ? s.actors[x] : undefined)).filter((a): a is Actor => !!a);
}
const everyMan = (w: World, j: JobsState): Actor[] => JOBS.flatMap((id) => menOf(w, j, id));
/** The England man the throw-in is waiting on (the nearest of theirs to the south touchline, if the taker has gone). */
function taker(w: World): Actor | undefined {
  const s = w.state, m = s.match; if (!m) return undefined;
  const t = m.restart?.taker ? s.actors[m.restart.taker] : undefined;
  if (t?.fb && t.fb.team === 0 && t.fb.status === "playing" && !t.dead) return t;
  return m.teams[0].squad.map((id) => s.actors[id]).filter((a) => !!a?.fb && a.fb.status === "playing" && a.fb.role !== "GK" && !a.dead).sort((p, q) => q.y - p.y)[0];
}

// ---- The match: held between jobs, and walked on in acts ----
/** The minute on the clock (it stands still otherwise: story.ts leaves it to the jobs). */
function minute(m: MatchState, min: number): void {
  const per = m.cfg.halfSeconds / 45, c = (min - (m.period === 2 ? 45 : 0)) * per;
  if (c > m.clock) m.clock = Math.min(c, m.cfg.halfSeconds - 1);
}
/** Play waits for him: stopped where it stands (a restart doesn't get taken), and the clock with it. */
function hold(m: MatchState): void {
  m.clockRate = 0;
  if (m.phase === "live" || m.phase === "restart" || m.phase === "goal_pause") { if (!m.halted) m.halted = "job"; }
}
function release(m: MatchState): void { if (m.halted === "job") m.halted = null; }
/** One for `team`, now: whoever of theirs has it within range shoots past a keeper who doesn't move; the range grows
 *  while it's waited for, and after twenty seconds it is given anyway. */
function walkIn(w: World, j: JobsState, team: TeamIdx, quick = false): void {
  const s = w.state, m = s.match!, tick = s.tick;
  if (j.force !== team) { j.force = team; j.forceAt = tick; }
  m.goalFor = team;
  if (m.phase !== "live" || m.halted) return;
  const waited = (tick - (j.forceAt ?? tick)) / 60, dir = dirOf(m, team), gx = dir * HL;
  const b = m.ball, a = b.owner ? s.actors[b.owner] : undefined;
  const their = m.teams[team === 0 ? 1 : 0].squad.map((id) => s.actors[id]).find((k) => k?.fb?.role === "GK" && k.fb.status === "playing");
  if (a?.fb && a.fb.team === team && a.fb.role !== "GK" && a.fb.status === "playing" && Math.hypot(gx - a.x, a.y) < 24 + waited * (quick ? 9 : 4) && !b.shot) {
    if (their?.fb) { their.fb.kickLock = tick + 300; their.fb.diveAt = 0; their.fb.diveUntil = 0; }
    shootAt(w, m, a, dir, 0, 0.6, 27, "shot", 0.2);
    return;
  }
  if (waited > (quick ? 9 : 20)) {
    // (It has to be given: the next job is waiting on it.)
    const by = m.teams[team].squad.map((id) => s.actors[id]).filter((k) => !!k?.fb && k.fb.status === "playing" && k.fb.role !== "GK").sort((p, q) => Math.abs(gx - p.x) - Math.abs(gx - q.x))[0];
    b.vx = b.vy = b.vz = 0; b.z = 0; b.x = dir * (HL + 0.9); b.y = 0; b.owner = null; b.held = false; b.shot = null;
    m.pending.push({ kind: "goal", t: tick, x: b.x, y: b.y, team, actor: by?.id ?? "", ownGoal: false });
    m.phase = "goal_pause"; m.phaseUntil = tick + GOAL_PAUSE; m.next = null; m.offside = null; m.passTo = null;
    w.bus.emit({ type: "fb_goal_line", t: tick, team, by: by?.id });
    j.forceAt = tick;
  }
}
const stage = (j: JobsState, step: string, tick: number) => { j.step = step; j.stepAt = tick; j.force = undefined; j.forceAt = undefined; j.goal = undefined; };
/** Point the picture (JobsState.shot). Called every step while it should stay there: the same key carries the shot on. */
function look(j: JobsState, key: string, tick: number, secs: number, at: { who?: Id; with?: Id; x?: number; y?: number; span: number }, hard = false): void {
  j.shot = { key, ...at, until: tick + Math.round(secs * 60), hard };
}
/** A goal the job has earned, scored where it can be seen. At a cut to the goal-mouth the man with the ball is in the
 *  box, two of theirs behind him and their keeper on his line; he takes a touch, hits it across the keeper, who goes
 *  the wrong way; and the picture stays on the net. (Every goal of the first film was a cut to a ball already lying
 *  in the net: "it reads as teleported". Cold read, 10 Dec.) `open`: nobody is left to stop it, and he rolls it in. */
function stageGoal(w: World, j: JobsState, team: TeamIdx, open = false): void {
  const s = w.state, m = s.match!, tick = s.tick;
  m.goalFor = team;
  if (m.phase !== "live" || m.halted) return;
  const dir = dirOf(m, team), gx = dir * HL, b = m.ball, g = j.goal;
  const fit = (a: Actor | undefined): a is Actor => !!a?.fb && a.fb.status === "playing" && !a.dead && a.downUntil <= tick && a.fb.stunUntil <= tick && !a.fb.boltAt && !a.hiddenIn;
  const them = m.teams[team === 0 ? 1 : 0].squad.map((id) => s.actors[id]).filter(fit);
  const gk = them.find((a) => a.fb!.role === "GK");
  if (!g) {
    const us = m.teams[team].squad.map((id) => s.actors[id]).filter((a): a is Actor => fit(a) && a.fb!.role !== "GK" && !a.hand).sort((p, q) => Math.abs(gx - p.x) - Math.abs(gx - q.x));
    const by = us[0] ?? m.teams[team].squad.map((id) => s.actors[id]).filter(fit)[0];
    if (!by) { walkIn(w, j, team, true); return; }
    // (The other side from the last one: the first two goals were the same picture. Critic, 10 Dec, round two.)
    const side = j.goalSide ? -j.goalSide : (tick >> 4) % 2 ? 1 : -1;
    j.goalSide = side;
    const put = (a: Actor, x: number, y: number, face: number) => { a.x = x; a.y = y; a.vx = a.vy = 0; a.facing = face; a.fb!.tx = x; a.fb!.ty = y; a.knock = undefined; };
    const on = dir > 0 ? 0 : Math.PI, back = dir > 0 ? Math.PI : 0;
    // (Closer in, and the picture tighter: at nineteen metres across the men were twenty pixels tall. Film, 10 Dec.)
    // (And closer again: "the whole penalty box is in frame and the scorer is a few pixels". Critic, 10 Dec.)
    // (And in the middle of the picture: he was half off its edge, the ball six pixels, the keeper stood while it went
    // past him and lay down afterwards. Critic, 10 Dec, round two.)
    put(by, gx - dir * (open ? 7.2 : 7.6), side * 2.4, on);
    if (us[1]) put(us[1], gx - dir * 10.4, -side * 4.2, on);
    if (gk) { put(gk, gx - dir * 1.3, 0, back); gk.fb!.diveAt = 0; gk.fb!.diveUntil = 0; }
    them.filter((a) => a !== gk).sort((p, q) => gap(p, by) - gap(q, by)).slice(0, 2).forEach((a, i) => { put(a, gx - dir * (15.5 + i * 1.4), side * 2.6 + (i ? -2.4 : 2), on); a.fb!.tackleLock = tick + 150; });
    b.x = by.x + dir * 0.7; b.y = by.y; b.z = 0; b.vx = b.vy = b.vz = 0; b.owner = by.id; b.held = false; b.shot = null; b.lastTouch = by.id; b.lastTouchTeam = team;
    // (He does not think for himself till it is struck: nearer in, he hit it nine ticks after the cut, wide, and the
    // goal was a second go from twenty-one metres. Test, 10 Dec.)
    m.possession = team; m.offside = null; m.passTo = null; by.fb!.gotBallAt = tick; by.fb!.kickLock = tick + 90; by.fb!.thinkAt = tick + 120;
    j.goal = { by: by.id, side, team, at: tick + (open ? 66 : 42) }; j.scorer = by.id;
    look(j, `goal${m.score[0]}${m.score[1]}`, tick, 9, { x: gx - dir * 4.3, y: side * 1.1, span: 10 }, true);
    w.bus.emit({ type: "job_cue", t: tick, cue: "goal", team, by: by.id, hold: 5 });
    return;
  }
  const by = s.actors[g.by];
  // (He goes full length the wrong way and stays down: stood on his line through three goals he read as a statue.)
  if (g.shotAt && !g.dived && tick >= g.shotAt + 5 && gk?.fb && !open) { g.dived = true; gk.vx = gk.vy = 0; gk.fb.stunUntil = Math.max(gk.fb.stunUntil, tick + 150); gk.fb.diveAt = 0; gk.fb.diveUntil = 0; }
  if (!g.shotAt) {
    if (tick < g.at) { if (by?.fb) { by.fb.kickLock = tick + 30; by.fb.thinkAt = tick + 60; } return; }
    g.shotAt = tick;
    if (!by || !fit(by)) return;
    // (Wherever the last half second took it: it is at his feet when he hits it.)
    if (b.owner !== by.id || gap(by, b as unknown as Actor) > 1.6) { b.x = by.x + dir * 0.6; b.y = by.y; b.z = 0; }
    shootAt(w, m, by, dir, -g.side * 2.2, 0.35, open ? 13 : 25, "shot", 0.12);
    // (Their keeper sees it late and goes the wrong way: a goal, and he was trying.)
    if (gk?.fb) { gk.fb.diveAt = tick + 5; gk.fb.diveX = gx - dir * 0.6; gk.fb.diveY = g.side * 2.7; gk.fb.kickLock = tick + 150; }
    return;
  }
  // It has to be given: off a post, over the bar, into a man who got back. (The job is waiting on it.)
  if (tick > g.shotAt + 60 * 2.4 && m.phase === "live") {
    b.vx = b.vy = b.vz = 0; b.z = 0; b.x = dir * (HL + 0.9); b.y = -g.side * 1.8; b.owner = null; b.held = false; b.shot = null;
    m.pending.push({ kind: "goal", t: tick, x: b.x, y: b.y, team, actor: g.by, ownGoal: false });
    m.phase = "goal_pause"; m.phaseUntil = tick + GOAL_PAUSE; m.next = null; m.offside = null; m.passTo = null;
    w.bus.emit({ type: "fb_goal_line", t: tick, team, by: g.by });
  }
}

/** The job is done: its act of the match begins (the screen cuts to his seat: jobsView.ts). */
/** Kev pays on the nail. */
function pay(w: World, job: JobId): void { const st = w.state.stadium!, pc = w.state.actors[st.pc], n = JOB_PAY[job] ?? 0; if (pc && n) pc.money += n; }
function watch(w: World, j: JobsState, act: number): void {
  const tick = w.state.tick, was = j.id;
  j.done.push(was); j.id = "watch"; j.since = tick; j.act = act; j.tail = false; j.skip = false; j.bars = true; j.allow = [];
  pay(w, was);
  stage(j, "cut", tick);
  delete w.state.stadium!.health;
  // A job passed wipes the slate: nobody is after him for how he did it, and nobody comes for him in his seat.
  // (He went into the fifth job with two stars for the fourth, was dragged out of his seat during the referee's
  // scene, and was arrested in the fifth with its men still up. Film, 10 Dec.)
  { const st = w.state.stadium!, pc = w.state.actors[st.pc]; st.wanted = []; if (pc) calmDown(w, pc, 8); }
  w.bus.emit({ type: "job_done", t: tick, job: was, line: JOB_LINE[was], act });
}
/** The act is over: the next job is given (and the match waits for it), or it is full time. */
function give(w: World, g: Game | undefined, j: JobsState, id: JobId): void {
  const s = w.state, st = s.stadium!, tick = s.tick, m = s.match, pc = s.actors[st.pc];
  const act = j.act;
  j.id = id; j.since = tick; j.act = undefined; j.step = undefined; j.bars = false; j.cap = ""; j.tail = false; j.skip = false; j.allow = []; j.force = undefined; j.fightAt = undefined; j.nearSaved = false; j.shot = undefined; j.goal = undefined;
  if (m && act && SCORE[act] && id !== "over") { m.score[0] = SCORE[act][0]; m.score[1] = SCORE[act][1]; m.goalFor = -1; }
  if (id === "bomb") {
    // Portugal's firm have the bit of concourse the hatch is on. They start it.
    // (Five of them: Fat Zé is the big lad, with the ball; the other four are ordinary, and come two at a time.)
    const names = ["Ruben", "Fat Zé", "Paulinho", "Quim", "Duarte"], at = [[-1.5, 1.2], [0, 1.6], [1.5, 1.2], [-2.8, 2.3], [2.8, 2.3]];
    j.firm = names.map((nm, i) => { const a = spawnStaff(w, "local", "fan", nm, HATCH.x + at[i][0], HATCH.y + at[i][1], { team: 1, hard: i === 1, stay: true, lines: ["Portugal!"] }, { id: `job_firm${i}`, money: 5 }); a.facing = -Math.PI / 2; st.flags[`fair_${a.id}`] = 1; return a.id; });
    // (The bomb is theirs, and one of them is holding it: it came from nowhere, "up his shirt since the coach". Critic, 10 Dec.)
    spawnItem(s, "ball_exploding", { k: "hand", a: j.firm[1] });
  }
  if (id === "ref" && m) {
    // Half-time, and the officials are at the concourse bar. The referee, and a linesman either side of him.
    const ids = [m.officials.referee, ...m.officials.assistants];
    const at = [[-13.2, 40.3], [-11.6, 40.5], [-14.8, 40.5]];
    j.refs = ids;
    ids.forEach((rid, i) => { const a = s.actors[rid]; if (!a?.npc) return; a.x = at[i][0]; a.y = at[i][1]; a.vx = a.vy = 0; a.facing = Math.PI / 2; a.npc.staged = Number.MAX_SAFE_INTEGER; a.npc.goal = null; a.npc.path = []; st.flags[`fair_${rid}`] = 1; });
  }
  if (id === "arm") {
    // One of theirs has brought a hammer to the football. He is on the concourse, showing it to people.
    const a = spawnStaff(w, "local", "fan", "Martelo", 3.5, 41.2, { team: 1, hard: true, stay: true, lines: ["Um martelo. Para os ingleses."] }, { id: "job_hammer", money: 8 });
    a.facing = Math.PI; st.flags[`fair_${a.id}`] = 1; j.hammer = a.id;
    spawnItem(s, "hammer", { k: "hand", a: a.id });
    lads(w, j, "arm", ["Nelo", "Vasco"], a.x, a.y, [[1.4, -1.0], [-1.3, -1.1]], Math.PI, "Portugal!");
  }
  // (A job starts on a whole man, with nobody after him for the last one.)
  delete st.health;
  if (pc && g && id !== "over") saveCheckpoint(g, id === "bomb" ? "job3" : id === "ref" ? "job4" : "job5", `Job: ${JOB_LINE[id]}`);
  if (JOB_LINE[id]) w.bus.emit({ type: "job_start", t: tick, job: id, line: JOB_LINE[id] });
  if (id === "over") w.bus.emit({ type: "jobs_end", t: tick });
}

function next(w: World, j: JobsState, id: JobId): void {
  const tick = w.state.tick, was = j.id;
  j.done.push(was); j.id = id; j.since = tick; j.nearSaved = false;
  pay(w, was);
  // (A job starts on a whole man: two fights in, the second job was begun "nearly dead", sent off after a pie.)
  delete w.state.stadium!.health;
  w.bus.emit({ type: "job_done", t: tick, job: was, line: JOB_LINE[was], next: id });
  if (JOB_LINE[id]) w.bus.emit({ type: "job_start", t: tick, job: id, line: JOB_LINE[id] });
}

/** A copper or a steward who stood and watched it: he says why he did, once a job (critic, 10 Dec: police stood idle
 *  beside each fight, and nothing said they had chosen to). */
const BLIND: Partial<Record<JobId, string>> = { tea: "Didn't see a thing.", in: "He had that coming.", bomb: "Not my end of the ground.", ref: "Never liked him.", arm: "I'm on my break." };
function lookAway(w: World, j: JobsState, pc: Actor): void {
  const s = w.state, k = `blind_${j.id}`, line = BLIND[j.id];
  if (!line || j.barked?.[k]) return;
  const a = Object.values(s.actors).filter((x) => !!x.npc && isSecurity(x) && up(w, x) && x.npc.mode === "routine" && gap(x, pc) < 11).sort((p, q) => gap(p, pc) - gap(q, pc))[0];
  if (!a) return;
  j.barked ??= {}; j.barked[k] = s.tick; (j.said ??= []).push(a.id);
  say(w, a, line, 3.6);
  // (And he turns his back on it for as long as it takes to say: stood facing three men in their own blood, he read as the next one to hit.)
  a.facing = Math.atan2(a.y - pc.y, a.x - pc.x); a.vx = a.vy = 0; if (a.npc) { a.npc.staged = Math.max(a.npc.staged ?? 0, s.tick + 60 * 6); a.npc.goal = null; a.npc.path = []; }
}

/** The law gives a job's fight room: a copper or a steward on his rounds who is stood within a few paces of the
 *  job's men walks off out of it, and stays off while Grozz is there (through the fight, and the going through of
 *  pockets after). Critic, 10 Dec, twice: "police and stewards stand inside the fights and do nothing"; a riot
 *  policeman touched his shoulder while he stamped a man to death, and one punch on that policeman was the cabin. */
function giveRoom(w: World, j: JobsState, pc: Actor): void {
  const s = w.state, tick = s.tick;
  if (tick % 20 !== 7 || j.id === "watch" || j.id === "over") return;
  const men = everyMan(w, j).filter((a) => !a.hiddenIn);
  const c = men.sort((p, q) => gap(p, pc) - gap(q, pc))[0];
  if (!c || gap(c, pc) > 10) return;
  j.barked ??= {};
  for (const a of Object.values(s.actors)) {
    if (!a.npc || !isSecurity(a) || !up(w, a) || (a.npc.mode !== "routine" && a.npc.mode !== "watch") || a.heldBy || a.hiddenIn) continue;
    const d = gap(a, c), k = `room_${a.id}`;
    if (d > 7) continue;
    // (One who has stopped to stare at Grozz, blood to the elbows, has seen enough: he goes back to his rounds, and
    // from there is walked off. Film 14: a riot policeman stood at his shoulder through the going through of pockets.
    // A blow on the law itself, or anything that makes him come over, is not a stare and is left alone.)
    if (a.npc.mode === "watch") { if (a.npc.target === pc.id) a.npc.sus[pc.id] = Math.min(a.npc.sus[pc.id] ?? 0, 0.2); continue; }
    if (j.barked[k] && tick < j.barked[k] + 60 * 6) continue;
    // Straight away from it if that is still the same sort of ground (not through the bar or a wall), else round a bit.
    const away = d > 0.3 ? Math.atan2(a.y - c.y, a.x - c.x) : Math.atan2(c.y - pc.y, c.x - pc.x), here = areaAt(a.x, a.y).id;
    let to: { x: number; y: number } | null = null;
    for (const r of [11, 9]) { for (const o of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) { const x = c.x + Math.cos(away + o) * r, y = c.y + Math.sin(away + o) * r; if (areaAt(x, y).id === here && gap({ x, y } as Actor, pc) > 7) { to = { x, y }; break; } } if (to) break; }
    j.barked[k] = tick;
    if (!to) { a.facing = away; continue; }
    a.npc.plan = [{ k: "go", x: to.x, y: to.y }, { k: "wait", s: 14 }]; a.npc.goal = null; a.npc.path = [];
  }
}

/** While a job's men are at him, the people who have come to watch stand back from it: nobody between him and the
 *  camera, nobody inside the ring who is not in the fight. They can still be hit: he has to walk over to do it.
 *  (He was hidden behind onlookers for whole seconds of the last fight, in a ring of men who looked like its three.
 *  Critic, 10 Dec.) */
function standBack(w: World, j: JobsState, pc: Actor): void {
  const s = w.state, tick = s.tick;
  if (tick % 20 !== 13 || j.id === "watch" || j.id === "over") return;
  const men = menOf(w, j);
  if (!men.some((a) => a.npc?.fight?.on === pc.id)) return;
  const mine = new Set(men.map((a) => a.id)), here = areaAt(pc.x, pc.y).id;
  j.barked ??= {};
  for (const a of Object.values(s.actors)) {
    if (!a.npc || mine.has(a.id) || isSecurity(a) || !up(w, a) || a.npc.mode !== "routine" || a.npc.fight || a.npc.job === "dog" || a.seated || a.fb || a.off) continue;
    const d = gap(a, pc), k = `back_${a.id}`;
    if (d > 4.2 || (a.npc.staged ?? 0) > tick || (j.barked[k] && tick < j.barked[k] + 60 * 5)) continue;
    const away = d > 0.2 ? Math.atan2(a.y - pc.y, a.x - pc.x) : a.facing + Math.PI;
    let to: { x: number; y: number } | null = null;
    for (const o of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) { const x = pc.x + Math.cos(away + o) * 6.5, y = pc.y + Math.sin(away + o) * 6.5; if (areaAt(x, y).id === here) { to = { x, y }; break; } }
    j.barked[k] = tick;
    if (!to) continue;
    a.npc.plan = [{ k: "go", x: to.x, y: to.y }, { k: "wait", s: 8 }]; a.npc.goal = null; a.npc.path = [];
    a.npc.gawk = { x: pc.x, y: pc.y, until: tick + 60 * 10, filming: true };
  }
}

/** A job tried again starts beside its men, not where Kev gave it: the walk is not the job (OPTIONS section 5,
 *  "retried at a checkpoint with the walk skipped"). The first time he comes up to them whole, unhurt, unwanted and
 *  with nobody swinging yet, the job's checkpoint is saved again from there. (Battered by the three at the hatch on
 *  film 15, he was back in his seat with the stairs to do again.) */
const CP: Partial<Record<JobId, "arrival" | "job2" | "job3" | "job4" | "job5">> = { tea: "arrival", in: "job2", bomb: "job3", ref: "job4", arm: "job5" };
function nearSave(w: World, g: Game | undefined, j: JobsState, pc: Actor): void {
  const s = w.state, st = s.stadium!, cp = CP[j.id];
  if (!g || !cp || j.nearSaved || s.tick < j.since + 60 * 4) return;
  const men = menOf(w, j).filter((a) => up(w, a));
  if (!men.length || men.some((a) => a.npc?.fight)) return;
  const near = Math.min(...men.map((a) => gap(a, pc)));
  if (near > 6.5 || near < 3.2 || pc.seated || pc.heldBy || pc.hiddenIn || st.custody || st.wanted.length || st.health !== undefined || st.ending) return;
  j.nearSaved = true;
  saveCheckpoint(g, cp, `Job: ${JOB_LINE[j.id]}`);
}

/** The job's men: whoever of them is nearest says his piece as Grozz comes up, then starts it; and when he is down,
 *  the next one does. One at a time: it is a fight, not a kicking. */
function brawl(w: World, j: JobsState, men: Actor[], boss: Actor | undefined, key: string, lines: string[], pc: Actor): void {
  const s = w.state, st = s.stadium!, tick = s.tick;
  const bark = (a: Actor, k: string, text: string) => { j.barked ??= {}; if (j.barked[k]) return; j.barked[k] = tick; say(w, a, text, 2.6); };
  // (One down: a breath. Not the whole bar back: there are more of them now, and they are not all big lads.)
  { const k = `${key.slice(0, 3)}Up`, was = j.barked?.[k]; j.barked ??= {};
    if (was !== undefined && men.length < was) { if (st.health !== undefined) { st.health = Math.min(100, st.health + 30 * (was - men.length)); if (st.health >= 100) delete st.health; } if (!men.length) lookAway(w, j, pc); }
    j.barked[k] = men.length; }
  if (!men.length || st.custody || pc.heldBy) return;
  const by = men.slice().sort((p, q) => gap(p, pc) - gap(q, pc)), near = gap(by[0], pc);
  const big = boss && men.includes(boss) ? boss : undefined;
  if (near < 6 && tick > j.since + 60 * 4) bark(big ?? by[0], key, lines[0]);
  // They start it when he is close, a breath after the line; once it is on they come after him (nine metres of it).
  if (!j.barked?.[key] || tick < j.barked[key] + 60) return;
  if (!j.barked[`${key}On`]) { if (near > 3.6) return; j.barked[`${key}On`] = tick; }
  if (near > 11 || tick < (j.fightAt ?? 0)) return;
  const idle = by.filter((x) => !x.npc?.fight && x.downUntil <= tick && !x.effects.armBroken), on = men.filter((x) => x.npc?.fight?.on === pc.id).length;
  const lad = idle.find((x) => x !== big), ladsUp = men.filter((x) => x !== big).length;
  // Two of the lads at him at a time, no guard, swinging as they come. The big lad waits till one or none is left:
  // his is the fight with a rhythm (guard, swing, counter), and what is in Grozz's hand goes straight through it.
  if (lad && on < 2) { j.fightAt = tick + 40; pickFight(w, lad, pc, on ? 30 : 10, true); return; }
  if (big && idle.includes(big) && ladsUp <= 1 && on < 2) {
    j.fightAt = tick + 50;
    const n = (j.barked[`${key}N`] ?? 0) + 1; j.barked[`${key}N`] = n;
    if (lines[n]) say(w, big, lines[n], 2.2);
    pickFight(w, big, pc, 40);
  }
}

/** Each step: is the job's end true; the job's men doing what they're there for; and, between jobs, the match. */
export function stepJobs(w: World, g?: Game): void {
  const s = w.state, st = s.stadium, j = st?.jobs, tick = s.tick;
  if (!st || !j || j.id === "over" || tick % 6 !== 3) return;
  const pc = s.actors[st.pc]; if (!pc) return;
  const m = s.match;
  // (A job's man who is laid out stays laid out for the day: one of the firm got up during the next job and
  // battered him on the way to the referee. Film, 10 Dec.)
  for (const a of everyMan(w, j)) {
    const ko = a.effects.ko ?? 0;
    if (a.dead || ko <= tick || ko === Number.MAX_SAFE_INTEGER) continue;
    a.effects.ko = Number.MAX_SAFE_INTEGER; a.downUntil = Number.MAX_SAFE_INTEGER;
    if (a.npc) { a.npc.plan = []; a.npc.goal = null; a.npc.fight = undefined; a.npc.retaliateAt = 0; a.npc.bubble = null; }
  }
  const bark = (a: Actor, k: string, text: string) => { j.barked ??= {}; if (j.barked[k]) return; j.barked[k] = tick; say(w, a, text, 3); };
  giveRoom(w, j, pc);
  standBack(w, j, pc);
  nearSave(w, g, j, pc);
  if (j.id === "tea") {
    // Done when England's pipe has it, by whatever hand.
    // (The second job has its own place to come back to: battered by the man with the money, he was sent to pour the tea again.)
    if (spiked(w)[0]) { next(w, j, "in"); if (g) saveCheckpoint(g, "job2", `Job: ${JOB_LINE.in}`); return; }
    // (The job can always be done: a bag taken off him, sold, dropped down a drain or gone up his own nose is
    // another bag in his pocket once he is his own man again. Kev has plenty.)
    if (!st.custody && !pc.heldBy && tick % 60 === 3 && !Object.values(s.items).some((it) => it.def === "powder" && ((it.loc.k === "pocket" || it.loc.k === "hand") ? it.loc.a === pc.id : it.loc.k === "ground" || it.loc.k === "air"))) spawnItem(s, "powder", { k: "pocket", a: pc.id });
    // The minder and his two: he says his piece as Grozz comes to the machine, the lads come first, then him.
    brawl(w, j, menOf(w, j).filter((a) => up(w, a)), s.actors[j.minder], "minder", ["Not for you, English. Fuck off.", "My machine, fat man."], pc);
    return;
  }
  if (j.id === "in") {
    const mk = s.actors[j.mark];
    // The man with the money and his two: he says what he's got as Grozz comes up, and they start on the England shirt.
    // (Not once the money has gone: they have nothing he wants, and he has their sixty quid.)
    if (mk && mk.money > 0) brawl(w, j, menOf(w, j).filter((a) => up(w, a)), mk, "mark", ["Sixty on Portugal. Easy money.", "Fuck you looking at, fat lad?"], pc);
    // Any way in counts: a ticket, the lorry, a door, a uniform.
    if (inside(w, pc) && !pc.hiddenIn) { j.robbed = !!mk && mk.money === 0; watch(w, j, 1); }
    return;
  }
  if (!m) return;
  if (j.id === "bomb") {
    hold(m);
    brawl(w, j, firmUp(w), s.actors[j.firm?.[1] ?? ""], "firm", ["Our bar, English. Fuck off.", "My turn, fat man.", "You're dead, English."], pc);
    // Done when it has gone down the hatch (rules.ts, the job's one press), or a bomb is on the pitch any other way.
    // (A second of it going down before the cut: the press cut straight to black, and the act was never seen. Cold read.)
    if (j.bombAt || m.ball.kind === "exploding") { j.bombAt ??= tick; if (tick >= j.bombAt + 60 || m.ball.kind === "exploding") watch(w, j, 2); }
    return;
  }
  if (j.id === "ref") {
    // (Half-time lasts as long as the job does; under half a minute to go, so both sides are out and lined up.)
    m.clockRate = 0; if (m.phase === "break") m.phaseUntil = tick + 60 * 25;
    const refs = (j.refs ?? []).map((id) => s.actors[id]).filter((a): a is Actor => !!a), ref = refs[0];
    for (const a of refs) if (a.npc && up(w, a) && !a.npc.fight) a.npc.staged = Number.MAX_SAFE_INTEGER;
    // Both linesmen get in the way first; the referee is the last of the three.
    brawl(w, j, refs.filter((a) => up(w, a)), ref, "ref", ["Officials only, pal. Hop it.", "I'll have you banned for life."], pc);
    // Done when the man who started the match with the whistle can't blow it: laid out, dead, or gone.
    if (!ref || !up(w, ref) || m.officials.referee !== ref.id) {
      const it = pc.hand ? s.items[pc.hand] : undefined;
      j.refWith = ref?.dead && it && (ITEM_DEFS[it.def]?.props ?? []).includes("weapon") ? ITEM_DEFS[it.def]!.name : "";
      if (ref?.off && !ref.dead) ref.off.incapacitated = true;
      watch(w, j, 3);
    }
    return;
  }
  if (j.id === "arm") {
    hold(m);
    const hm = j.hammer ? s.actors[j.hammer] : undefined;
    brawl(w, j, menOf(w, j).filter((a) => up(w, a)), hm, "hammer", ["See this, English? For you.", "Um martelo. Para ti."], pc);
    // Done when one of England's has something in his hand, however it got there.
    if (englandArmed(w)) {
      const a = m.teams[0].squad.map((id) => s.actors[id]).find((x) => !!x?.hand && (ITEM_DEFS[s.items[x.hand]?.def ?? ""]?.props ?? []).includes("weapon"));
      j.armed = a?.hand ? armName(s.items[a.hand].def) : "hammer";
      // (A second of England's man stood at the rail with it in his hand, and then the cut.)
      j.armedAt ??= tick;
      if (tick >= j.armedAt + 60) watch(w, j, 4);
    }
    return;
  }
  if (j.id === "watch") stepAct(w, g, j, m);
}

/** An act of the match: the job's payoff. Each waits on the thing itself, never on a timer alone, and none can stick. */
function stepAct(w: World, g: Game | undefined, j: JobsState, m: MatchState): void {
  const s = w.state, st = s.stadium!, tick = s.tick, x = st.script;
  const age = (tick - (j.stepAt ?? tick)) / 60, to = (step: string) => stage(j, step, tick);
  const soon = () => { if (x && !x.cur) x.next = Math.min(x.next, tick + 45); };
  m.clockRate = 0; m.varDead = true;
  // (Nobody comes for him while he watches what he did.)
  st.flags.graceUntil = Math.max(st.flags.graceUntil ?? 0, tick + 60 * 5);
  if (m.phase === "finished") { give(w, g, j, "over"); return; }
  // (A goal's celebration is three and a half seconds here, not seven: the next thing is waiting.)
  if (m.phase === "goal_pause" && j.step !== "theirs" ) m.phaseUntil = Math.min(m.phaseUntil, tick + 60 * 3.5);
  // (His seat; then where the thing is. The first two seconds of every act are under the "job passed" card.)
  const armedMan = () => m.teams[0].squad.map((id) => s.actors[id]).find((a) => !!a?.hand && !a.dead && (ITEM_DEFS[s.items[a.hand]?.def ?? ""]?.props ?? []).includes("weapon"));
  // (The beat that is on: close on the two of them from the moment he sets off, unless the broadcast has it closer.)
  // (The net, a second of it; then the man who scored, close, for the rest. It stayed on an empty goal-mouth for three
  // seconds while he ran off the top of the picture. Film, 10 Dec.)
  // (Not with his shirt over his head: close up, England's is a white box where his face was.)
  const cheer = () => { const by = j.scorer ? s.actors[j.scorer] : undefined; if (!by?.fb || by.dead) return; if (by.fb.partyKind === "shirt") by.fb.partyKind = "plane"; if (age > 1.1) look(j, `cheer${j.act}`, tick, 0.5, { who: by.id, span: 9 }, true); };
  const onBeat = () => { if (x?.cur && x.by && s.actors[x.by]) look(j, `beat_${x.cur}`, tick, 0.6, { who: x.on && s.actors[x.on] ? x.on : x.by, with: x.by, span: 11 }); };
  switch (j.act) {
    case 1: {
      // Kick-off; the punch and the stamp on his powder; and England score, in front of the camera.
      // (It was forty-seven seconds: a goal against, a punch, a stamp and an equaliser, "a highlight reel, not a payoff",
      // the one thing he caused buried forty-four seconds in. Cold read, 10 Dec. One cause, one incident, one goal.)
      if (j.step === "cut") {
        m.goalFor = -1; j.cap = j.robbed ? "HIS SIXTY QUID. YOUR SEAT." : "YOU'RE IN.";
        look(j, "ko", tick, 1, { x: 0, y: 0, span: 20 });
        if (m.phase === "pre") cutToKickoff(w, m);
        if (m.phase === "live") { minute(m, 12); j.allow = ["punch", "stamp"]; soon(); to("powder"); }
        return;
      }
      if (j.step === "powder") {
        soon(); onBeat();
        // (The caption comes with the punch.)
        if (x?.cur === "punch" || x?.did.includes("punch")) j.cap = "YOUR POWDER"; else if (age > 2.5) j.cap = "";
        // (The stamp has landed and he has stopped; or it never came: half a minute is long enough to wait for it.)
        const did = !!x?.did.includes("stamp") && !x.cur;
        if ((did && (!j.stampAt || tick > j.stampAt + 60 * 2.4)) || age > 30) { j.allow = []; j.tail = true; minute(m, 17); to("ours"); }
        return;
      }
      if (j.step === "ours") {
        if (j.skip) { m.score[0] = Math.max(m.score[0], 1); }
        if (m.score[0] >= 1) { minute(m, 21); m.goalFor = -1; j.cap = `YOUR POWDER. ${scoreOf(m)}`; if (j.shot?.hard) j.shot.until = Math.min(j.shot.until, tick + 80); to("out"); return; }
        stageGoal(w, j, 0);
        return;
      }
      if (j.step === "out") { cheer(); if (age > 1.4) hold(m); if (age > 3.6 || j.skip) { settle(w, m, 1); give(w, g, j, "bomb"); } }
      return;
    }
    case 2: {
      // Their man over the ticking ball, close; the blast; England score past what is left; half-time.
      j.cap = j.step === "out" ? `YOUR BALL. ${scoreOf(m)}` : "YOUR BALL";
      if (j.step === "cut") {
        m.goalFor = -1;
        look(j, "bomb", tick, 1, { x: 0, y: 0, span: 9 }, true);
        // (All of this is under the "job passed" card: when the picture comes up their man is over it already, and it
        // has started ticking. A restart that is held does not start: film 25, it began 3.6 s in.)
        if (age < 0.3) { hold(m); return; }
        minute(m, 36); release(m);
        // (It goes on at their restart. If play isn't waiting at one, it is now: theirs, in the middle.)
        if (m.phase !== "restart" || m.restart?.team !== 1) { if (m.phase !== "goal_pause") beginRestart(w, m, "kickoff", 1, 0, 0, 0.6); if (age < 1) return; }
        if (m.ball.kind !== "exploding") specialBall(w, "exploding");
        if (m.restart) { m.restart.readyAt = Math.min(m.restart.readyAt, tick + 40); const t = m.restart.taker ? s.actors[m.restart.taker] : undefined; if (t?.fb) { t.x = t.fb.tx; t.y = t.fb.ty; t.vx = t.vy = 0; } }
        to("tick");
        return;
      }
      if (j.step === "tick") {
        // Close on the ball and the man stood over it. (It was the whole centre circle, thirty-three metres of it, not
        // moving, for seven and a half seconds: the ball's own wide picture had the screen. Critic, 10 Dec.)
        if (!j.blastAt) look(j, "bomb", tick, 0.6, { x: m.ball.x, y: m.ball.y, span: 9 }, true);
        // (Three seconds of it ticking, said by the booth as it starts, is the joke; then he kicks it. The restart's
        // own wait is six. It went off 0.7 s after the line began, and the blast's own line was never said. Film 25.)
        const tk0 = m.restart?.ticking, due = tk0 !== undefined ? tick > tk0 + 60 * 3.3 : age > 8;
        if (!j.blastAt && tk0 !== undefined && !j.barked?.bombWay && tick > tk0 + 60 * 3) { (j.barked ??= {}).bombWay = tick; w.bus.emit({ type: "job_cue", t: tick, cue: "blast", hold: 4 }); }
        if (!j.blastAt && due && m.ball.kind === "exploding" && m.ball.kicked === undefined) {
          const t = (m.restart?.taker ? s.actors[m.restart.taker] : undefined) ?? m.teams[1].squad.map((id) => s.actors[id]).filter((a) => !!a?.fb && a.fb.status === "playing" && !a.dead).sort((p, q) => gap(p, m.ball as unknown as Actor) - gap(q, m.ball as unknown as Actor))[0];
          if (t) { m.ball.lastTouch = t.id; m.ball.lastTouchTeam = 1; }
          m.ball.kicked = tick;
        }
        if (j.blastAt || age > 12) { j.tail = true; minute(m, 39); to("blast"); }
        return;
      }
      if (j.step === "blast") {
        // (The blast's call is said alone: England's goal is five seconds off and has to be called as it goes in. Ken's
        // reply ran from just before it and the goal had no line. Film 29.)
        if (age > 1.4 && !j.barked?.bombSolo) { (j.barked ??= {}).bombSolo = tick; w.bus.emit({ type: "job_cue", t: tick, cue: "aftermath", solo: true }); }
        // (A second longer, with the restart no longer waited for: the goal lands as the blast's line ends. Film 32.)
        if (age > 3.4 || j.skip) to("ours");
        return;
      }
      if (j.step === "ours") {
        if (j.skip) m.score[0] = Math.max(m.score[0], 2);
        if (m.score[0] >= 2) { minute(m, 44); m.goalFor = -1; if (j.shot?.hard) j.shot.until = Math.min(j.shot.until, tick + 80); to("out"); return; }
        // (The kick-off after it is not waited for: five and a half seconds of men ambling about the crater, two of
        // them with nothing said. Critic, 10 Dec, round two.)
        if (m.phase === "restart" && m.restart) { m.restart.readyAt = Math.min(m.restart.readyAt, tick + 12); const t = m.restart.taker ? s.actors[m.restart.taker] : undefined; if (t?.fb) { t.x = t.fb.tx; t.y = t.fb.ty; t.vx = t.vy = 0; } }
        stageGoal(w, j, 0);
        return;
      }
      if (j.step === "out") {
        cheer();
        if (age > 3.6 || j.skip) {
          settle(w, m, 2);
          if (m.phase !== "break") endPeriod(w, m);
          give(w, g, j, "ref");
        }
      }
      return;
    }
    case 3: {
      // One of his linesmen has the whistle: seen close. One of England's lays out one of theirs beside him, and he gives
      // nothing: seen close. Then a throw to England, in front of his seat.
      // (It was nineteen seconds of dots, and "you cannot see that the referee has changed". Cold read, 10 Dec.)
      const mine = j.refWith ? `YOUR ${j.refWith.toUpperCase()}` : "YOUR FISTS";
      j.cap = j.step === "blind" || j.step === "throw" ? `${mine}. NO WHISTLE.` : mine;
      const newRef = () => { const r = s.actors[m.officials.referee]; return r && up(w, r) && r.id !== j.refs?.[0] ? r : undefined; };
      if (j.step === "cut") {
        if (m.phase === "break") m.phaseUntil = Math.max(m.phaseUntil, tick + 60 * 8);
        // (Not under the "job passed" card: "a change of referee" was said to a black screen. Critic, 10 Dec.)
        if (age < 2.3) return;
        // The officials go back to work (whoever of them can): out with the two sides, and one of them is the referee now.
        for (const id of j.refs ?? []) { const a = s.actors[id]; if (a?.npc) { a.npc.staged = 0; if (up(w, a) && a.id !== j.refs![0]) { a.x = (a.off?.line ?? 0) * 3; a.y = -18; a.vx = a.vy = 0; } } }
        if (m.officials.referee === j.refs?.[0]) promoteAssistant(w);
        const r = s.actors[m.officials.referee]; if (r && up(w, r)) { r.x = 0; r.y = -17; }
        if (m.phase === "break") m.phaseUntil = tick + 60;
        to("second");
        return;
      }
      if (j.step === "second") {
        m.goalFor = -1;
        { const r = newRef(); if (r) look(j, "newref", tick, 0.6, { who: r.id, span: 10 }); }
        if (m.phase === "break" && age > 3.5) m.phaseUntil = tick; // (it has to start)
        if (m.phase === "live" && m.period === 2) { minute(m, 47); to("play"); }
        return;
      }
      if (j.step === "play") {
        // The new man's first decision.
        m.cowed = true;
        const ref = s.actors[m.officials.referee];
        if (!j.fouled && ref && m.phase === "live") {
          const fit = (a: Actor | undefined): a is Actor => !!a?.fb && a.fb.status === "playing" && a.fb.role !== "GK" && !a.dead && a.downUntil <= tick && a.fb.stunUntil <= tick;
          const v = m.teams[1].squad.map((id) => s.actors[id]).filter(fit).sort((p, q) => gap(p, ref) - gap(q, ref))[0];
          const by = v && m.teams[0].squad.map((id) => s.actors[id]).filter(fit).sort((p, q) => gap(p, v) - gap(q, v))[0];
          if (v && by && sendAfter(w, by, v, "headbutt")) { j.fouled = by.id; j.victim = v.id; w.bus.emit({ type: "job_cue", t: tick, cue: "butt", hold: 7 }); }
        }
        // (Close on the two of them from the moment he sets off; the blow is the broadcast's.)
        { const v = j.victim; if (j.fouled && !j.blowAt && v && s.actors[v]) look(j, "butt", tick, 0.6, { who: v, with: j.fouled, span: 11 }); }
        if (j.blowAt) j.tail = true;
        if ((j.blowAt && tick > j.blowAt + 60 * 2.4) || age > 14 || j.skip) to("blind");
        return;
      }
      if (j.step === "blind") {
        // The man with the whistle, stood there, having seen it.
        // (With the man on the floor in the same picture where he is near enough, and his back to him.)
        const r = newRef(), v = j.victim ? s.actors[j.victim] : undefined;
        if (r) { look(j, "blind", tick, 0.6, { who: r.id, with: v && gap(r, v) < 7 ? v.id : undefined, span: 9 }, true); if (v) r.facing = Math.atan2(r.y - v.y, r.x - v.x); }
        if (age > 2.6 || j.skip) {
          minute(m, 52);
          // A throw to England on the near side, level with his seat: the man who goes to take it is who the next job is for.
          beginRestart(w, m, "throw_in", 0, -3, HW, 1.5);
          hold(m); to("throw");
        }
        return;
      }
      if (j.step === "throw") { hold(m); { const t = taker(w); if (t) look(j, "throw", tick, 0.6, { who: t.id, span: 13 }); } if (age > 2.6 || j.skip) { settle(w, m, 3); give(w, g, j, "arm"); } }
      return;
    }
    case 4: {
      // England's man has it in his hand, seen close; one of theirs gets it; their side runs, and the picture goes with
      // them; one rolled into the empty net, seen; the whistle.
      // (The best of it, ten Portuguese running, happened while the camera watched a manager stand still; the hammer was
      // never seen; the fourth goal was never on the screen. Cold read, 10 Dec.)
      const mine = `YOUR ${(j.armed ?? "hammer").toUpperCase()}`;
      j.cap = m.score[0] >= 3 ? `${mine}. ${scoreOf(m)}` : j.fleeAt ? `${mine}. THEY'RE OFF.` : mine;
      if (j.step === "cut") {
        hold(m); m.goalFor = -1;
        { const a = armedMan(); if (a) look(j, "armed", tick, 0.6, { who: a.id, span: 9 }); }
        // (Two seconds are the card's. He stood there with it for three more, and nothing moved. Critic, 10 Dec.)
        if (age < 2.2) return;
        // (Nobody comes on for anybody: when they go, they are gone.)
        m.teams[1].subsLeft = 0; m.teams[1].pendingSubs = [];
        minute(m, 58); release(m); j.allow = ["blade"]; soon(); to("blade"); return;
      }
      if (j.step === "blade") {
        soon(); onBeat();
        // (With him all the way, and close: the blow came while the picture was still on its way over from the rail,
        // at fifty-five pixels a man, and was one frame of a flash. Critic, 10 Dec, round two.)
        { const a = armedMan(); if (a) look(j, "armed", tick, 0.6, { who: a.id, span: 8 }, !!x?.cur); }
        // (One of theirs is dead of it, or the beat is over, or it never came off: on to the running.)
        if ((x?.did.includes("blade") && !x.cur) || age > 30 || !x) {
          // (Their keeper goes with the rest of them: one sight of it, not two. And the goal into the empty net is the
          // story's own, in front of the camera: not the written match's, wherever the picture happened to be.)
          if (x) for (const k of ["keeper", "empty", "spite"] as Beat[]) if (!x.did.includes(k)) x.did.push(k);
          j.tail = true; minute(m, 63); j.allow = ["blade", "flee"]; if (x) x.next = tick + 30; to("run");
        }
        return;
      }
      if (j.step === "run") {
        const end = () => { m.score[0] = 3; m.score[1] = 0; blowEarly(w); if ((m.phase as string) !== "finished") { m.phase = "finished"; m.winner = 0; m.halted = null; w.bus.emit({ type: "fb_match_end", t: tick, winner: 0, score: [...m.score], pens: null }); } };
        if (j.skip || age > 60) { end(); return; }
        if (x && !x.cur && !j.fleeAt) x.next = Math.min(x.next, tick + 30);
        if (!j.fleeAt && (x?.did.includes("flee") || !x || age > 10)) j.fleeAt = tick;
        if (!j.fleeAt) return;
        // Their side, running: the picture goes with them for three seconds.
        if (tick < j.fleeAt + 60 * 4.2 && m.score[0] < 3) {
          const run = m.teams[1].squad.map((id) => s.actors[id]).filter((a) => !!a?.fb?.boltAt && !a.dead && !a.hiddenIn && a.fb.status === "playing");
          if (run.length) { const cx = run.reduce((t, a) => t + a.x, 0) / run.length, cy = run.reduce((t, a) => t + a.y, 0) / run.length, lead = run.slice().sort((p, q) => Math.hypot(p.x - cx, p.y - cy) - Math.hypot(q.x - cx, q.y - cy))[0]; look(j, "flee", tick, 0.6, { who: lead.id, span: 15 }, true); }
          return;
        }
        // Into the empty net, where it can be seen. Then the whistle.
        if (m.score[0] < 3) { minute(m, 70); stageGoal(w, j, 0, true); return; }
        m.goalFor = -1; minute(m, 78);
        if (j.shot?.hard && j.shot.key.startsWith("goal")) j.shot.until = Math.min(j.shot.until, tick + 90);
        j.allow = ["whistle"];
        j.barked ??= {};
        // (Nothing is said after it but the goal and the whistle: "The ball's in play again" came after full time.)
        if (j.barked.lastGoal === undefined) { j.barked.lastGoal = tick; w.bus.emit({ type: "job_cue", t: tick, cue: "last", hold: 45, keep: true }); }
        // (The man who scored, close; not three and a half seconds of the centre circle.)
        { const by = j.scorer ? s.actors[j.scorer] : undefined; if (by?.fb && !by.dead && tick > j.barked.lastGoal + 66 && tick < j.barked.lastGoal + 60 * 7.2) { if (by.fb.partyKind === "shirt") by.fb.partyKind = "plane"; look(j, "cheer4", tick, 0.5, { who: by.id, span: 9 }, true); } }
        if (x && !x.cur) x.next = Math.min(x.next, j.barked.lastGoal + 60 * 3.4);
        if (tick > j.barked.lastGoal + 60 * 7) end();
      }
      return;
    }
  }
}
/** He is in: the next thing is the whistle. The teams and the officials are stood where a kick-off has them, and the
 *  day's clock is moved up to it, four seconds out (critic, 10 Dec: fifteen seconds of a card that said SKIPPING TO
 *  KICK-OFF over a countdown). The day slides the other way while it waits for him (game.ts softClock); this is that. */
function cutToKickoff(w: World, m: MatchState): void {
  const s = w.state, st = s.stadium!, tick = s.tick, left = m.phaseUntil - tick, cut = left - 60 * 3;
  if (cut <= 0) return;
  m.phaseUntil -= cut; st.flags.koSlide = (st.flags.koSlide ?? 0) - cut; st.flags.koGo ??= tick;
  for (const id in st.dosed) st.dosed[id].at -= cut;
  for (const t of [0, 1] as TeamIdx[]) {
    const dir = dirOf(m, t), team = m.teams[t];
    for (const id of team.squad) {
      const a = s.actors[id], fb = a?.fb; if (!a || !fb || fb.status !== "playing" || a.dead) continue;
      const slot = FORMATIONS[team.formation][fb.slot] ?? FORMATIONS[team.formation][6];
      const px = fb.role === "GK" ? -(HL - 1.2) : Math.min(-0.9, slot.x * HL * 0.5 - 7), py = fb.role === "GK" ? 0 : slot.y * HW * 0.8;
      a.x = px * dir; a.y = py * dir; a.vx = a.vy = 0; a.hiddenIn = undefined; a.facing = dir > 0 ? 0 : Math.PI; fb.tx = a.x; fb.ty = a.y;
    }
  }
  const ref = s.actors[m.officials.referee]; if (ref && up(w, ref)) { ref.x = -2; ref.y = -6; ref.vx = ref.vy = 0; ref.hiddenIn = undefined; }
  for (const id of m.officials.assistants) { const ar = s.actors[id]; if (ar?.off && up(w, ar)) { ar.x = ar.off.half * HL / 2; ar.y = ar.off.line * (HW + 1); ar.vx = ar.vy = 0; ar.hiddenIn = undefined; } }
}
const scoreOf = (m: MatchState) => `${m.score[0]}–${m.score[1]}.`;
/** The act is over with the score it was written to have (a goal still being argued over is given). */
function settle(w: World, m: MatchState, act: number): void {
  const sc = SCORE[act];
  m.pending = m.pending.filter((p) => p.kind !== "goal");
  m.score[0] = sc[0]; m.score[1] = sc[1]; m.goalFor = -1;
}

/** The job's one press at the hatch (rules.ts, verb "job"): the bomb goes down it. */
export function dropBomb(w: World, pc: Actor): void {
  const j = jobsOf(w); if (!j || j.id !== "bomb" || j.bombAt) return;
  j.bombAt = w.state.tick;
  for (const id of [pc.hand, ...pc.pockets]) if (id && w.state.items[id]?.def === "ball_exploding") moveItem(w.state, id, { k: "gone" });
  w.bus.emit({ type: "job_bomb", t: w.state.tick, by: pc.id, x: BALLWORKS.hatch.x, y: BALLWORKS.hatch.y });
}
/** Their ball that ticks: in his hands, or wherever it is (none left anywhere, and he has one up his shirt after all). */
const bombOf = (w: World) => Object.values(w.state.items).find((i) => i.def === "ball_exploding" && i.loc.k !== "gone");
const bombOn = (w: World, pc: Actor) => [pc.hand, ...pc.pockets].some((id) => !!id && w.state.items[id]?.def === "ball_exploding");
/** May he: at the hatch with the thing in his hands, and none of their firm on his feet beside it. */
export function canDropBomb(w: World, pc: Actor): boolean {
  const j = jobsOf(w);
  return !!j && j.id === "bomb" && !j.bombAt && gap(pc, HATCH) < 1.7 && !pc.seated && !firmUp(w).length && (bombOn(w, pc) || !bombOf(w));
}

/** The story hears the match: what each job of his did to them, for the caption and for the bill. */
export function watchJobs(w: World): void {
  w.bus.on((e) => {
    const j = jobsOf(w), s = w.state;
    if (!j) return;
    const theirs = (id: string | undefined) => !!id && s.actors[id]?.fb?.team === 1;
    if (e.type === "fb_headstamp" && j.id === "watch") { if (!j.stampAt) { j.stampAt = s.tick; j.tally.stamped++; } }
    if (e.type === "fb_ball_exploded") j.blastAt = s.tick;
    if (e.type === "fb_assault" && j.id === "watch" && j.act === 3 && e.by === j.fouled && !j.blowAt) j.blowAt = s.tick;
    if (e.type === "story_gibs") j.tally.blown += (e.who as string[]).length;
    if (e.type === "killed" && j.id === "watch" && j.act === 4 && theirs(e.who)) j.tally.killed++;
    if (e.type === "script_flee") { j.tally.fled = e.n as number; if (j.id === "watch" && j.act === 4) j.fleeAt ??= s.tick; }
    // Taken away by a steward: in the story that is the job failed, and the card offers the job again. (Left to the
    // sandbox it was a cabin outside the ground, his ticket gone, "walking out of custody" and the same steward
    // again, six times in one film. 10 Dec.) Before he is in, being walked back out costs him nothing.
    { const st = s.stadium!, inside = j.id !== "tea" && j.id !== "in";
      if (j.id !== "over" && !st.ending && e.who === st.pc && (e.type === "custody" || (e.type === "ejected" && inside && !e.soft)))
        st.ending = { kind: "arrested", title: "Collared", text: e.type === "custody"
          ? "A steward took you to a cabin and gave you a form to fill in. The match went on without you."
          : "A steward walked you out of the ground and kept your ticket. The match went on without you." }; }
    // Full time (the day stops stepping on it): the story is over, and the bill comes.
    if (e.type === "fb_match_end" && j.id !== "over") { if (j.id !== "watch") j.done.push(j.id); j.id = "over"; j.since = s.tick; j.bars = false; j.cap = ""; j.allow = []; w.bus.emit({ type: "jobs_end", t: s.tick }); }
  });
}

/** The one marker, and the words of the button that does it (guide.ts: the arrow and the big button follow this). */
export function jobStep(w: World): Step | null {
  const s = w.state, st = s.stadium!, j = st.jobs, pc = s.actors[st.pc];
  if (!j || !pc) return null;
  // (Owner, 10 Dec: "the objectives aren't clear enough". The job's line is what it is for; `now` is what to do this
  // minute, said plainly, and it changes as he gets on with it. Doing it another way is still doing it.)
  const left = (men: Actor[]) => (men.length ? ` (${men.length} left)` : "");
  const nearest = (men: Actor[]) => men.slice().sort((p, q) => gap(p, pc) - gap(q, pc))[0];
  if (j.id === "tea") {
    const sp = plantSpots(), men = menOf(w, j).filter((a) => up(w, a) && gap(a, sp.atHome) < 12), m = minded(w);
    if (men.length) { const a = nearest(men); return { id: "minder", text: JOB_LINE.tea, now: `Batter the lads minding England's drinks${left(men)}`, at: { x: a.x, y: a.y }, who: a.id }; }
    void m;
    return { id: "pipe", text: JOB_LINE.tea, now: "Pour the bag into England's pipe", at: { x: sp.atHome.x, y: sp.atHome.y + 0.3 }, act: /^Pour into England's tea/ };
  }
  if (j.id === "in") {
    const text = JOB_LINE.in;
    if (hasTicket(w, pc)) {
      const t = SPOTS.turnstiles.slice().sort((p, q) => Math.hypot(p.x - pc.x, p.y - pc.y) - Math.hypot(q.x - pc.x, q.y - pc.y))[0];
      return { id: "turnstile", text, now: "Show your ticket at the turnstile", at: { x: t.x, y: t.y + 1.5 }, act: /^Go through the turnstile|^Show your ticket/ };
    }
    if (pc.money >= TICKET) {
      const del = Object.values(s.actors).find((a) => a.npc?.shop === "tout" && up(w, a));
      if (del) return { id: "del", text, now: `Buy a ticket off Dodgy Del (£${TICKET})`, at: { x: del.x, y: del.y }, act: /^Buy a ticket|^Buy from (dodgy )?del/i, who: del.id };
    }
    // Short of the ticket money: the man who has it, stood up or laid out.
    const need = TICKET - pc.money;
    // (Money on the floor where a dead man dropped it is the nearest money there is.)
    const pile = (st.cash ?? []).filter((c) => c.amount > 0).sort((a, b) => b.amount - a.amount)[0];
    if (pile && pile.amount >= Math.min(need, 20)) return { id: "cash", text, now: "Pick up the money", at: { x: pile.x, y: pile.y } };
    const mk = s.actors[j.mark];
    const takes = (a: Actor) => new RegExp("^Take " + a.name.replace(/[^A-Za-z0-9 ']/g, ".") + "'s (stuff|money)");
    if (mk && !mk.hiddenIn && mk.money >= need) {
      const men = menOf(w, j).filter((a) => up(w, a));
      const mkUp: boolean = up(w, mk);
      if (mkUp || men.length) { const a = mkUp ? mk : nearest(men); return { id: "mark", text, now: `Batter Flash Nuno. He has £${mk.money}${left(men)}`, at: { x: a.x, y: a.y }, who: a.id }; }
      return { id: "markdown", text, now: `Take Flash Nuno's £${mk.money}`, at: { x: mk.x, y: mk.y }, act: takes(mk), who: mk.id };
    }
    const rich = Object.values(s.actors).filter((a) => !!a.npc && a.id !== pc.id && !a.hiddenIn && !a.fb && !a.off && a.money >= need && !VENUE.inside(a.x, a.y) && Math.hypot(a.x - pc.x, a.y - pc.y) < 60)
      .sort((a, b) => Math.hypot(a.x - pc.x, a.y - pc.y) - Math.hypot(b.x - pc.x, b.y - pc.y))[0];
    if (rich) return { id: "rich", text, now: `You need £${need} more. He has it`, at: { x: rich.x, y: rich.y }, act: takes(rich), who: rich.id };
    const t = SPOTS.turnstiles[1];
    return { id: "turnstile", text, now: `Find £${need} for a ticket, or another way in`, at: { x: t.x, y: t.y + 1.5 } };
  }
  if (j.id === "bomb") {
    const text = JOB_LINE.bomb, men = firmUp(w), f = nearest(men);
    if (f) return { id: "firm", text, now: `Batter Portugal's firm${left(men)}`, at: { x: f.x, y: f.y }, who: f.id };
    // With them down: the ball off the one who had it (or off the floor beside him), then the hatch.
    const it = bombOf(w);
    if (it && !bombOn(w, pc)) {
      // (On the floor beside a man who is down it is in his pile, and the pile's one button is the taking of it.)
      if (it.loc.k === "ground") return { id: "ball", text, now: "Take their ball. It's a bomb", at: { x: it.loc.x, y: it.loc.y }, act: /^Take .+'s stuff|^Pick up .*exploding ball/i };
      const h = it.loc.k === "hand" || it.loc.k === "pocket" ? s.actors[it.loc.a] : undefined;
      if (h && h.id !== pc.id) return { id: "ball", text, now: `Take the ball off ${h.name}. It's a bomb`, at: { x: h.x, y: h.y }, act: /^Take .+'s (stuff|exploding ball)|^Pick up .*exploding ball/i, who: h.id };
    }
    return { id: "hatch", text, now: "Drop the bomb down the ball hatch", at: { x: HATCH.x, y: HATCH.y }, act: /^Drop the bomb down the hatch/ };
  }
  if (j.id === "ref") {
    const text = JOB_LINE.ref, refs = (j.refs ?? []).map((id) => s.actors[id]), ref = refs[0];
    // (The marker is whoever of them is at him; else the linesmen in the way; else the referee.)
    const upMen = refs.filter((a) => up(w, a)), fighting = nearest(upMen.filter((a) => a.npc?.fight?.on === pc.id));
    const linos = upMen.filter((a) => a !== ref), on = fighting ?? nearest(linos) ?? ref;
    if (!on) return null;
    // (One line for the three of them, counted down: it ticked at one linesman, became "Lay the referee out" ticked,
    // and went back to the linesmen unticked. Critic, 10 Dec.)
    return { id: "refs", text, now: `Batter the referee and his linesmen${left(upMen)}`, at: { x: on.x, y: on.y }, who: on.id };
  }
  if (j.id === "arm") {
    const text = JOB_LINE.arm, hm = j.hammer ? s.actors[j.hammer] : undefined;
    const men = menOf(w, j).filter((a) => up(w, a));
    const hammerHeld = [pc.hand, ...pc.pockets].some((id) => !!id && s.items[id]?.def === "hammer");
    // (Where to stand is the rail in front of him, not the pitch: the arrow walked him over the hoarding and a steward
    // took him to the cabin. The chevron is still on the man. Film, 10 Dec.)
    const give = (): Step | null => { const t = taker(w), it = weaponOn(w, pc); return t && it ? { id: "give", text, now: `Hand the ${armName(it.def)} to England's man at the rail`, at: { x: t.x, y: t.y > 0 ? Math.max(t.y, HW + 5.6) : t.y }, act: /^Give him the /, who: t.id } : null; };
    // (Handed over: the line stays as it was for the second before the cut. It went to "Hand the knife" for that second,
    // the knife being the next thing in his pocket. Film 29.)
    if (j.armed) return { id: "give", text, now: `Hand the ${j.armed} to England's man at the rail`, at: { x: pc.x, y: pc.y } };
    // (And while it is in the air between them, which is three frames of "Hand the knife". Critic, round two.)
    { const hi = Object.values(s.items).find((i) => i.def === "hammer"); if (hi && hi.loc.k === "hand" && s.actors[hi.loc.a]?.fb) return { id: "give", text, now: "Hand the hammer to England's man at the rail", at: { x: pc.x, y: pc.y } }; }
    if (hammerHeld) { const g0 = give(); if (g0) return g0; }
    // (Whatever else is in his pocket will do, and handing it over is the job done; but the hammer is what Kev said,
    // and its three are in the way: the marker is theirs while they stand.)
    if (men.length) { const a = hm && up(w, hm) ? hm : nearest(men); return { id: "hammer", text, now: `Batter Martelo. Take his hammer${left(men)}`, at: { x: a.x, y: a.y }, who: a.id }; }
    // Laid out: it is in his hand, or on the floor beside him.
    const it = Object.values(s.items).find((i) => i.def === "hammer" && (i.loc.k === "ground" || ((i.loc.k === "hand" || i.loc.k === "pocket") && i.loc.a === j.hammer)));
    // (Stamped to death, he drops it beside him: it is in his pile, with no button of its own. Film 12: the big button
    // was empty over him and the job could not be finished.)
    if (it && it.loc.k === "ground") return { id: "take", text, now: "Take Martelo's hammer", at: { x: it.loc.x, y: it.loc.y }, act: /^Take .+'s stuff|^Pick up .*hammer/i };
    if (it && hm) return { id: "take", text, now: "Take Martelo's hammer", at: { x: hm.x, y: hm.y }, act: /^Take Martelo's (stuff|hammer)|^Pick up .*hammer/i, who: hm.id };
    return give();
  }
  return null;
}
