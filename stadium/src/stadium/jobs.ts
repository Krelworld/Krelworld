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
// Built so far, the first slice (OPTIONS section 7): jobs 1 and 2 of the quarter-final, kick-off, and the first
// stamp on his powder. After that the story stops and says so.
import type { World } from "../core/world";
import type { Actor, Id } from "../core/types";
import { spawnItem } from "../core/items";
import { incapacitated, pickFight } from "./combat";
import { say, spawnStaff } from "./npc";
import { SPOTS, VENUE } from "./layout";
import { spiked, TICKET } from "./missions";
import { plantSpots } from "./scheme_special";
import { saveCheckpoint, type Game } from "./game";
import type { Step } from "./guide";

export type JobId = "tea" | "in" | "watch" | "end" | "rest";
export interface JobsState {
  id: JobId;
  /** When this job began. */
  since: number;
  done: JobId[];
  /** The man minding the drinks machine, and the man with the ticket money. */
  minder: Id; mark: Id;
  /** When the minder last had a go (he comes again after a breath, while Grozz is at his machine). */
  minderAt?: number;
  /** The first stamp on his powder: when it landed (the story's first slice ends a few seconds after). */
  stampAt?: number;
  /** When the match was first under way with him watching (no stamp in two and a half minutes: the slice ends anyway). */
  liveAt?: number;
  /** The VAR room is looking at it (the set piece's tail: the slice doesn't end across it), and when it stopped. */
  varOn?: boolean; varEndAt?: number;
  /** When the man with the money last had a go; and whether it was his money that got Grozz in (the payoff says so). */
  markAt?: number; robbed?: boolean;
  barked?: Record<string, number>;
}
/** The line on the screen: what to achieve, in eight words or fewer. */
export const JOB_LINE: Record<JobId, string> = { tea: "Get the bag in England's tea", in: "Get into the ground", watch: "", end: "", rest: "" };
/** What he starts the story with: a fiver (Kev: "Ticket's forty-five. You've got a fiver.") and the bag. */
export const JOB_MONEY = 5;

export const jobsOf = (w: World): JobsState | undefined => w.state.stadium?.jobs;
export const jobsOn = (w: World): boolean => !!w.state.stadium?.jobs;

/** Start the story on a day just made (before its first step). The quarter-final only: nothing else is written. */
export function startJobs(g: Game): void {
  const w = g.w, s = w.state, st = s.stadium!, pc = s.actors[st.pc];
  if (st.jobs || !pc || VENUE.id !== "qf") return;
  pc.money = JOB_MONEY;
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
  for (const a of [minder, mark]) st.flags[`fair_${a.id}`] = 1;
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
  st.jobs = { id: "tea", since: s.tick, done: [], minder: minder.id, mark: mark.id };
  // (The day's first checkpoint is the story's: a retry starts the job again, not the sandbox.)
  saveCheckpoint(g, "arrival", "Arrival outside the ground");
  w.bus.emit({ type: "job_start", t: s.tick, job: "tea", line: JOB_LINE.tea });
}

const up = (w: World, a: Actor | undefined): a is Actor => !!a && !a.dead && !a.heldBy && !a.hiddenIn && !incapacitated(w, a);
const inside = (w: World, pc: Actor) => !!w.state.stadium!.admitted || (VENUE.inside(pc.x, pc.y) && !pc.hiddenIn);
const hasTicket = (w: World, pc: Actor) => [pc.hand, ...pc.pockets].some((id) => !!id && w.state.items[id]?.def === "ticket");
/** Is the minder still between him and England's hatch: on his feet and at the machine. */
export function minded(w: World): Actor | null {
  const j = jobsOf(w); if (!j || j.id !== "tea") return null;
  const m = w.state.actors[j.minder], sp = plantSpots();
  return up(w, m) && Math.hypot(m.x - sp.atHome.x, m.y - sp.atHome.y) < 3.2 ? m : null;
}

function next(w: World, j: JobsState, id: JobId): void {
  const tick = w.state.tick, was = j.id;
  j.done.push(was); j.id = id; j.since = tick;
  // (A job starts on a whole man: two fights in, the second job was begun "nearly dead", sent off after a pie.)
  delete w.state.stadium!.health;
  w.bus.emit({ type: "job_done", t: tick, job: was, line: JOB_LINE[was], next: id });
  if (JOB_LINE[id]) w.bus.emit({ type: "job_start", t: tick, job: id, line: JOB_LINE[id] });
}

/** Each step: is the job's end true; and the two men doing what they're there for. */
export function stepJobs(w: World): void {
  const s = w.state, st = s.stadium, j = st?.jobs, tick = s.tick;
  if (!st || !j || j.id === "end" || j.id === "rest" || tick % 6 !== 3) return;
  const pc = s.actors[st.pc]; if (!pc) return;
  const bark = (a: Actor, k: string, text: string) => { j.barked ??= {}; if (j.barked[k]) return; j.barked[k] = tick; say(w, a, text, 3); };
  if (j.id === "tea") {
    // Done when England's pipe has it, by whatever hand.
    if (spiked(w)[0]) { next(w, j, "in"); return; }
    // (The job can always be done: a bag taken off him, sold, dropped down a drain or gone up his own nose is
    // another bag in his pocket once he is his own man again. Kev has plenty.)
    if (!st.custody && !pc.heldBy && tick % 60 === 3 && !Object.values(s.items).some((it) => it.def === "powder" && ((it.loc.k === "pocket" || it.loc.k === "hand") ? it.loc.a === pc.id : it.loc.k === "ground" || it.loc.k === "air"))) spawnItem(s, "powder", { k: "pocket", a: pc.id });
    // The minder: says his piece as Grozz comes to the machine, then swings first; and comes again while he's stood there.
    const m = minded(w);
    // (Not before the job has been read: he is three strides from where the coach drops Grozz.)
    const near = m ? Math.hypot(pc.x - m.x, pc.y - m.y) : 99;
    if (m && near < 4.2 && tick > j.since + 60 * 5) bark(m, "minder", "Not for you, English. Fuck off.");
    if (m && !st.custody && !pc.heldBy && !m.npc!.fight && near < 2.4 && tick > Math.max(j.minderAt ?? 0, j.since + 60 * 6)) {
      j.minderAt = tick + 60 * 9;
      pickFight(w, m, pc, tick - (j.barked?.minder ?? 0) < 60 ? 45 : 10);
    }
    return;
  }
  if (j.id === "in") {
    const mk = s.actors[j.mark];
    // The man with the money: says what he's got as Grozz comes up, then starts on the England shirt, as the minder
    // did. (Critic, round 1: two presses on a man who never hit back was not a fight, and the button said "Talk".)
    if (up(w, mk) && mk.money > 0 && !st.custody && !pc.heldBy) {
      const near = Math.hypot(pc.x - mk.x, pc.y - mk.y);
      if (near < 5) bark(mk, "mark", "Sixty on Portugal. Easy money.");
      if (!mk.npc!.fight && near < 2.6 && j.barked?.mark && tick > Math.max(j.markAt ?? 0, j.barked.mark + 75)) {
        j.markAt = tick + 60 * 9;
        if (!j.barked.mark2) { j.barked.mark2 = tick; say(w, mk, "Fuck you looking at, fat lad?", 2.2); }
        pickFight(w, mk, pc, 40);
      }
    }
    // Any way in counts: a ticket, the lorry, a door, a uniform.
    if (inside(w, pc) && !pc.hiddenIn) { j.robbed = !!mk && mk.money === 0; next(w, j, "watch"); }
    return;
  }
  if (j.id === "watch") {
    // The first stamp on his powder, and a breath after it: that is as far as the story is written.
    // (Or the match has gone on without one, or is over: he came in late, or their man kept out of the way.)
    const m = s.match; if (m && m.phase !== "pre") j.liveAt ??= tick;
    const long = !!m && (m.phase === "finished" || (!!j.liveAt && tick > j.liveAt + 60 * 150));
    // (Not across the VAR room: what comes of the stamp is the end of the same set piece. Film 3 cut it off.)
    const tail = !!j.stampAt && tick > j.stampAt + 60 * 10 && ((!j.varOn && tick > (j.varEndAt ?? 0) + 60 * 2) || tick > j.stampAt + 60 * 45);
    if (tail || long) { j.done.push("watch"); j.id = "end"; j.since = tick; w.bus.emit({ type: "jobs_end", t: tick }); }
  }
}

/** The story hears the match: the first head stamped on is the end of the first slice. */
export function watchJobs(w: World): void {
  w.bus.on((e) => {
    const j = jobsOf(w);
    if (!j || j.id !== "watch") return;
    if (!j.stampAt && e.type === "fb_headstamp") j.stampAt = w.state.tick;
    if (e.type === "fb_var_start") j.varOn = true;
    if (e.type === "fb_var_end") { j.varOn = false; j.varEndAt = w.state.tick; }
  });
}

/** The one marker, and the words of the button that does it (guide.ts: the arrow and the big button follow this). */
export function jobStep(w: World): Step | null {
  const s = w.state, st = s.stadium!, j = st.jobs, pc = s.actors[st.pc];
  if (!j || !pc) return null;
  if (j.id === "tea") {
    const m = minded(w), sp = plantSpots();
    if (m) return { id: "minder", text: JOB_LINE.tea, at: { x: m.x, y: m.y }, who: m.id };
    return { id: "pipe", text: JOB_LINE.tea, at: { x: sp.atHome.x, y: sp.atHome.y + 0.3 }, act: /^Pour into England's tea/ };
  }
  if (j.id === "in") {
    const text = JOB_LINE.in;
    if (hasTicket(w, pc)) {
      const t = SPOTS.turnstiles.slice().sort((p, q) => Math.hypot(p.x - pc.x, p.y - pc.y) - Math.hypot(q.x - pc.x, q.y - pc.y))[0];
      return { id: "turnstile", text, at: { x: t.x, y: t.y + 1.5 }, act: /^Go through the turnstile|^Show your ticket/ };
    }
    if (pc.money >= TICKET) {
      const del = Object.values(s.actors).find((a) => a.npc?.shop === "tout" && up(w, a));
      if (del) return { id: "del", text, at: { x: del.x, y: del.y }, act: /^Buy a ticket|^Buy from (dodgy )?del/i, who: del.id };
    }
    // Short of the ticket money: the man who has it, stood up or laid out.
    const need = TICKET - pc.money;
    // (Money on the floor where a dead man dropped it is the nearest money there is.)
    const pile = (st.cash ?? []).filter((c) => c.amount > 0).sort((a, b) => b.amount - a.amount)[0];
    if (pile && pile.amount >= Math.min(need, 20)) return { id: "cash", text, at: { x: pile.x, y: pile.y } };
    const mk = s.actors[j.mark];
    const takes = (a: Actor) => new RegExp("^Take " + a.name.replace(/[^A-Za-z0-9 ']/g, ".") + "'s (stuff|money)");
    if (mk && !mk.hiddenIn && mk.money >= need) return { id: "mark", text, at: { x: mk.x, y: mk.y }, act: takes(mk), who: mk.id };
    const rich = Object.values(s.actors).filter((a) => !!a.npc && a.id !== pc.id && !a.hiddenIn && !a.fb && !a.off && a.money >= need && !VENUE.inside(a.x, a.y) && Math.hypot(a.x - pc.x, a.y - pc.y) < 60)
      .sort((a, b) => Math.hypot(a.x - pc.x, a.y - pc.y) - Math.hypot(b.x - pc.x, b.y - pc.y))[0];
    if (rich) return { id: "mark", text, at: { x: rich.x, y: rich.y }, act: takes(rich), who: rich.id };
    const t = SPOTS.turnstiles[1];
    return { id: "turnstile", text, at: { x: t.x, y: t.y + 1.5 } };
  }
  return null;
}
