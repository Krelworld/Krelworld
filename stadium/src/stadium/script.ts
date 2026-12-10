// THE WRITTEN MATCH. Owner, 5 Dec, after his brother played it: "the match was way too long and the violence became
// redundant because it happened dozens and dozens of times"; "script the match better, so there aren't a million
// possibilities"; "England should obviously definitely win"; "the bit where the referee sends off an England player and
// the player responds by killing him". This overrules, for a plan that has taken, the old rule that nothing scripts a
// result (DECISION_LOG 5 Dec). With no plan taken the football is as free as ever, and England can still lose.
//
// What has taken, by the time the match is under way, are the INGREDIENTS (owner, 5 Dec: "account for mixtures of match
// paths ... obviously you can't both bribe and impersonate the ref"):
//   pills  England's HOME pipe took the gear (scheme_special.ts).
//   bent   the referee has been paid, or had a word (phone.ts, rules.ts).
//   grozz  Grozz is the referee.
// Each mixture is one written match, beat after beat, each worse than the last, and over early:
//   pills          punch, stamp, blade, red, keeper, flee, empty, spite, whistle
//   bent           foreign, gay, paedo, reds, empty, spite, whistle
//   pills + bent   punch, stamp, foreign, gay, paedo, blade, red, keeper, flee, empty, spite, whistle
//   grozz          walkout, empty, spite                      (the whistle is his to blow)
//   pills + grozz  punch, stamp, blade, rage, keeper, flee, empty, spite
// The beats:
//   PUNCH    Shawcross lamps Vitinho.                      STAMP    Fodder floors Felisberto, and goes back for his head.
//   BLADE    Bellingham-Smythe has a blade (Grozz's; if not, his own, down his sock) and kills Bacalhau.
//   RED      the referee shows him red (the bent one: out of the wrong pocket), and he isn't having it: the referee dies.
//   FOREIGN  the bent referee sends Diaspora off for being foreign.     GAY  Bernardim, for running like a gay man.
//   PAEDO    Pepino, "under suspicion": and the crowd stone him to death where he stands. (Owner, 5 Dec.)
//   REDS     and the rest, one after another, for less and less, the keeper last: nobody left.
//   RAGE     one of theirs goes for the referee (Grozz); two wired England lads get to him first.
//   WALKOUT  they've had enough of the referee (Grozz): the lot of them walk off.
//   KEEPER   their keeper has seen enough: off up the tunnel; the bench goes with him. England score into an empty net.
//   FLEE     the rest of them go, every one (owner, 5 Dec: "literally no one on pitch and England are just scoring").
//   EMPTY    England put them into the empty net till they're four up.
//   SPITE    then into their own, twice, "for the hell of it", "to rub it in".
//   WHISTLE  the referee blows early. Nobody objects. There is nobody to object.
// An ingredient that comes later (the referee bought at half-time, Grozz in the black after the real one's dead) rewrites
// what is left; what has happened has happened. A beat that can't happen any more (the bent referee is dead) is passed.
// Between the beats nothing else happens (football/ai.ts: with `script` on, nobody goes after anybody unless sent), and
// the view runs the clock on at speed (stadium.ts reads `scriptQuiet`). While one of Grozz's special balls is about, the
// next beat waits for it a while: one thing at a time.
//
// The football still plays itself: who has the ball, who scores and when is its own business. The script sends men after
// men, holds up cards, and makes their side run.
import type { World } from "../core/world";
import type { Actor, Id } from "../core/types";
import { moveItem, spawnItem } from "../core/items";
import { rnd } from "../core/rng";
import { bendReferee, boltPlayer, removePlayer } from "../football/api";
import { shootAt } from "../football/ball";
import { HW } from "../football/config";
import { armOf, sendAfter } from "../football/ai";
import { redAndRefused } from "../football/authority";
import type { MatchMods, TeamMods } from "../football/types";
import { dirOf, isDown } from "../football/util";
import { schemeState } from "./schemes";
import { grozzWhistle, hasState } from "./fstates";
import { kill } from "./knife";
import { storyBusy, storyGoing, storyNeedsThem } from "./story";

export type Ingredient = "pills" | "bent" | "grozz";
export type Beat = "punch" | "stamp" | "blade" | "red" | "foreign" | "gay" | "paedo" | "reds" | "rage" | "walkout" | "keeper" | "flee" | "empty" | "spite" | "whistle";
export interface ScriptState {
  /** What has taken (it only grows; grozz puts bent out: he'd be dead). */
  has: Ingredient[];
  /** Beats done or passed. */
  did: Beat[];
  /** Since when the next beat has been waiting for something big to sink in. */
  waitFrom?: number;
  /** The beat under way, and when it began; null between beats. */
  cur: Beat | null; at: number;
  /** How many times the story's stamp has been gone for again (it has to land: jobs.ts). */
  retry?: number;
  /** Not before this tick does the next beat start (the gap between them). */
  next: number;
  /** The beat's men: who was sent, and after whom. (The blade's man is kept for his red.) */
  by?: Id; on?: Id;
  /** England's goals when their keeper went. */
  goals0?: number;
  /** Own goals done for spite so far; the reds shown in the run. */
  spite?: number;
  /** The referee when the script began. */
  ref0?: Id;
  /** The stoning: when he goes down, when he dies, when the last brick has landed. */
  stone?: { on: Id; until: number; flat: number; dead: number; fallen?: boolean };
  done?: boolean;
}

const PLANS: Record<string, Beat[]> = {
  pills: ["punch", "stamp", "blade", "red", "keeper", "flee", "empty", "spite", "whistle"],
  bent: ["foreign", "gay", "paedo", "reds", "empty", "spite", "whistle"],
  "pills+bent": ["punch", "stamp", "foreign", "gay", "paedo", "blade", "red", "keeper", "flee", "empty", "spite", "whistle"],
  grozz: ["walkout", "empty", "spite"],
  "pills+grozz": ["punch", "stamp", "blade", "rage", "keeper", "flee", "empty", "spite"],
};
/** Seconds a beat may take before it is given up. */
const LIMIT: Record<Beat, number> = { punch: 20, stamp: 25, blade: 25, red: 40, foreign: 25, gay: 25, paedo: 30, reds: 90, rage: 30, walkout: 25, keeper: 40, flee: 20, empty: 70, spite: 40, whistle: 0 };
/** Seconds of play after a beat before the next. */
const GAP: Record<Beat, number> = { punch: 12, stamp: 12, blade: 4, red: 8, foreign: 7, gay: 7, paedo: 10, reds: 3, rage: 8, walkout: 3, keeper: 6, flee: 3, empty: 4, spite: 5, whistle: 0 };
/** The written men (setup.ts squads): who does it to whom. With either of them not there, whoever is nearest. */
const CAST: Partial<Record<Beat, [string | null, string]>> = {
  punch: ["Shawcross", "Vitinho"], stamp: ["Fodder", "Felisberto"], blade: ["Bellingham-Smythe", "Bacalhau"],
  foreign: [null, "Diaspora"], gay: [null, "Bernardim"], paedo: [null, "Pepino"],
};

/** What has taken: not what was picked on Kev's card, however it came about. */
export function ingredients(w: World): Ingredient[] {
  const s = w.state, m = s.match, out: Ingredient[] = [];
  // (got_home: the token England's drinks carried, an index into TOKENS plus one; 4 is the gear.)
  if (schemeState(w, "special")?.vars.got_home === 4) out.push("pills");
  // Grozz has the whistle for good: not while the real one's only caught short and on his way back (rules.ts,
  // refBackAt), nor while the two of them are arguing it out in front of the fourth official (scheme_referee.ts).
  const ref = schemeState(w, "referee"), back = (s.stadium?.flags.refBackAt ?? 0) > 0 || (!!ref?.variant && !ref.done);
  if (hasState(w, "grozz") || (grozzWhistle(w) && !back)) out.push("grozz");
  else if (m) {
    const ref = s.actors[m.officials.referee];
    if (ref?.off && !ref.dead && (ref.off.bent?.team === 0 || hasState(w, "biased", 0))) out.push("bent");
  }
  return out;
}
/** For the plan card and the ending: the mixture's name. */
export const scriptKind = (w: World): string | null => { const h = ingredients(w); return h.length ? h.join("+") : null; };
const planOf = (has: Ingredient[]): Beat[] => {
  const k = (["pills", "bent", "grozz"] as Ingredient[]).filter((i) => has.includes(i)).join("+");
  return PLANS[k] ?? PLANS.pills;
};
const sst = (w: World): ScriptState | undefined => w.state.stadium?.script;
export function scriptOn(w: World): boolean { const x = sst(w), m = w.state.match; return !!x && !x.done && !!m && m.phase !== "finished"; }
/** The beat under way (present.ts: the own goal for spite is said as that). */
export const scriptBeat = (w: World): Beat | null => sst(w)?.cur ?? null;
/** Nobody left: their side walked, fled, or was sent off to a man. */
export const scriptEmptied = (w: World): boolean => { const d = sst(w)?.did ?? []; return d.includes("flee") || d.includes("reds") || d.includes("walkout"); };
/** Nothing of the script's is happening, and nothing will for a while: the view may run the clock on. */
export function scriptQuiet(w: World): boolean {
  const x = sst(w), m = w.state.match, s = w.state;
  if (!x || x.done || x.cur || x.stone || !m || m.halted || m.defy || m.refKilled) return false;
  if (m.phase !== "live" && m.phase !== "restart") return false;
  const busy = (id?: Id) => { const a = id ? s.actors[id] : undefined; return !!a?.fb && (!!a.fb.assault || !!a.fb.finish || !!a.fb.butcher || (a.fb.strike?.until ?? 0) > s.tick); };
  if (busy(x.by)) return false;
  // (The last few seconds before a beat: back to normal speed, so it isn't missed.)
  return s.tick < x.next - 60 * 4;
}

const blankTeam = (): TeamMods => ({ hyper: 0, slow: 0, lost: 0, ragged: 0, keen: 0, swarm: 0, feed: 0, clumsy: [], shun: null });
/** What the written match adds to whatever the states make of it (fstates.ts stepStates hands it over). */
export function scriptMods(w: World, mods: MatchMods | null): MatchMods | null {
  const x = sst(w);
  if (!x || x.done) return mods;
  const out: MatchMods = mods ?? { team: [blankTeam(), blankTeam()], lawless: 0, card: [0, 0], see: [1, 1] };
  out.script = true; out.mustWin = 0;
  const m = w.state.match, did = x.did;
  if ((x.cur === "blade" || x.cur === "red" || (did.includes("blade") && !did.includes("red"))) && x.by) out.defyBy = x.by;
  // With their keeper gone: England sharp, and the rest of them looking over their shoulders.
  const late = did.includes("keeper") || did.includes("reds") || did.includes("walkout") || x.cur === "keeper";
  if (late) { out.team[0].keen = 1; out.team[1].slow = Math.max(out.team[1].slow, 0.7); out.team[1].lost = Math.max(out.team[1].lost, 0.5); }
  // (England's own fouls are nobody's business: the written red is the only one. A straight red for the stamp took
  // the stamper off before the blade, 5 Dec.)
  if (m) { out.see[0] = 0; out.card[0] = -1; }
  return out;
}

const playingOf = (w: World, t: 0 | 1): Actor[] => {
  const m = w.state.match!, s = w.state;
  return m.teams[t].squad.map((id) => s.actors[id]).filter((a) => a?.fb && a.fb.status === "playing" && !a.dead && !a.fb.boltAt);
};
const fit = (a: Actor | undefined, tick: number, used: Id[]) => !!a?.fb && a.fb.role !== "GK" && !isDown(a, tick) && !a.fb.finish && !a.fb.butcher && !used.includes(a.id);
const named = (w: World, t: 0 | 1, name: string | null) => (name ? playingOf(w, t).find((a) => a.name === name) : undefined);
/** One of ours, fit and on his feet, and one of theirs near him (the nearer the ball the better: it's where the picture
 *  is). Not the keepers. The written pair if both are there and not too far apart. */
function pair(w: World, beat: Beat, used: Id[], armed = false): [Actor, Actor] | null {
  const s = w.state, m = s.match!, tick = s.tick, b = m.ball, c = CAST[beat];
  const ok0 = (a: Actor) => fit(a, tick, used) && (!armed || !!armOf(w, a));
  const ok1 = (v: Actor) => v.fb!.role !== "GK" && !isDown(v, tick);
  if (c) {
    const a = named(w, 0, c[0]), v = named(w, 1, c[1]);
    if (a && v && ok0(a) && ok1(v) && Math.hypot(a.x - v.x, a.y - v.y) < 25) return [a, v];
  }
  const ours = playingOf(w, 0).filter(ok0), theirs = playingOf(w, 1).filter(ok1);
  let best: [Actor, Actor] | null = null, bd = 1e9;
  for (const a of ours) for (const v of theirs) {
    const d = Math.hypot(a.x - v.x, a.y - v.y);
    if (d > 18) continue;
    const score = d + 0.35 * Math.hypot(v.x - b.x, v.y - b.y);
    if (score < bd) { bd = score; best = [a, v]; }
  }
  return best;
}
/** The bent referee, if there is one still standing (and it is still him). */
function bentRef(w: World): Actor | undefined {
  const s = w.state, m = s.match!, ref = s.actors[m.officials.referee];
  if (!ref?.off || ref.dead || ref.off.incapacitated || ref.id === s.stadium!.pc) return undefined;
  if (!ref.off.bent || ref.off.bent.team !== 0) { if (!hasState(w, "biased", 0)) return undefined; bendReferee(w, 0, 1); }
  return ref;
}
/** A special ball (machine.ts, special.ts) about the pitch: the next beat waits for it, a while. */
const specialAbout = (w: World): boolean => { const m = w.state.match!; return !!m.second || !!m.ball.kind; };

/** The run of reds, for less and less (present.ts says each; the keeper's is his own). */
const REASONS = ["haircut", "related", "looked", "sat", "shorts", "name", "smiled"];

export function stepScript(w: World): void {
  const s = w.state, st = s.stadium, m = s.match, tick = s.tick;
  if (!st || !m) return;
  // The bricks fly every few ticks; the rest of it twice a second.
  if (st.script?.stone) stepStone(w, st.script);
  if (tick % 30 !== 15) return;
  let x = st.script;
  if (!x) {
    const has = m.phase === "live" && m.period <= 2 ? ingredients(w) : [];
    if (!has.length) return;
    // (The story of jobs: the referee is a job of his own, and nobody scores into their own net. jobs.ts.)
    x = st.script = { has, did: st.jobs ? ["red", "spite"] : [], cur: null, at: tick, next: tick + 60 * 10, ref0: m.officials.referee };
    w.bus.emit({ type: "script_start", t: tick, kind: has.join("+") });
  }
  if (x.done) return;
  if (m.phase === "finished") { x.done = true; return; }
  // Something new has taken: what is left is rewritten.
  for (const i of ingredients(w)) if (!x.has.includes(i)) {
    x.has.push(i);
    if (i === "grozz") x.has = x.has.filter((h) => h !== "bent");
    w.bus.emit({ type: "script_start", t: tick, kind: x.has.join("+"), more: i });
  }
  const live = m.phase === "live" && !m.halted && !m.defy && !m.refKilled;
  // (The half-time break doesn't count against a beat: with 150 s halves the spite started near the whistle and ran out
  // in the dressing room, with no own goal. 5 Dec.)
  if (x.cur && m.phase === "break") x.at += 30;
  const age = (tick - x.at) / 60;
  if (x.cur) { stepBeat(w, x, x.cur, age); return; }

  const n = (st.jobs ? PLANS.pills : planOf(x.has)).find((b) => !x!.did.includes(b));
  if (!n) { x.done = true; return; }
  // (The story of jobs: a beat is a job's payoff, and waits for the job. jobs.ts says which may start.)
  if (st.jobs && !(st.jobs.allow ?? []).includes(n)) return;
  if (tick < x.next) return;
  // (Not on top of something still sinking in, for up to fifteen seconds: a stamping, a goal, a hammer killing, the
  // referee, the blast and another goal came inside seventy seconds. Critic, 6 Dec, late; comic-timing.md rule 18.)
  if (!st.jobs && storyBusy(w) && n !== "red" && n !== "whistle") { x.waitFrom ??= tick; if (tick - x.waitFrom < 60 * 15) { x.next = tick + 30; return; } }
  x.waitFrom = undefined;
  const late = (tick - x.next) / 60;
  const pass = () => { x!.did.push(n); x!.next = tick; };
  const go = (by?: Id, on?: Id) => {
    x!.cur = n; x!.at = tick; x!.by = by; x!.on = on;
    w.bus.emit({ type: "script_beat", t: tick, beat: n, by, on, kind: x!.has.join("+") });
  };
  // The red waits for a stoppage, so the ball isn't in the net behind it before he gets there: up to twenty seconds,
  // and then it's shown with play going on.
  if (n === "red") {
    const a = x.by ? s.actors[x.by] : undefined;
    if (x.has.includes("grozz") || m.officials.referee !== x.ref0 || !a?.fb || a.fb.status !== "playing") { x.by = undefined; return pass(); }
    const dead = m.phase === "restart" && !m.halted && !m.defy && !m.refKilled;
    if (!dead && !(live && late > 20)) return;
    go(a.id);
    if (!m.defy && !m.refKilled) redAndRefused(w, a);
    return;
  }
  if (!live) return;
  if (specialAbout(w) && late < 20 && ["punch", "stamp", "blade", "foreign", "gay", "paedo", "rage"].includes(n)) return;
  switch (n) {
    case "punch": case "stamp": {
      const p = pair(w, n, [x.by ?? ""]);
      if (!p) { if (late > 20) pass(); return; }
      if (sendAfter(w, p[0], p[1], n === "punch" ? "punch" : "kick", n === "stamp")) go(p[0].id, p[1].id);
      return;
    }
    case "blade": {
      // Armed already (Grozz saw to it)? Him. If not, the written man brought his own.
      let p = pair(w, n, [], true);
      if (!p) {
        p = pair(w, n, []);
        if (!p) { if (late > 25) pass(); return; }
        const a = p[0];
        if (a.hand && s.items[a.hand]) moveItem(s, a.hand, { k: "gone" });
        a.hand = spawnItem(s, "knife", { k: "hand", a: a.id }).id;
        w.bus.emit({ type: "script_sock", t: tick, by: a.id, team: 0 });
      }
      if (sendAfter(w, p[0], p[1])) go(p[0].id, p[1].id);
      return;
    }
    case "foreign": case "gay": case "paedo": {
      const ref = bentRef(w);
      if (!ref) return pass();
      const c = CAST[n]!, v = named(w, 1, c[1]) ?? playingOf(w, 1).filter((o) => o.fb!.role !== "GK" && !isDown(o, tick)).sort((p, q) => Math.hypot(p.x - ref.x, p.y - ref.y) - Math.hypot(q.x - ref.x, q.y - ref.y))[0];
      if (!v || isDown(v, tick)) { if (late > 20) pass(); return; }
      ref.off!.bent!.red = { on: v.id, why: n };
      go(ref.id, v.id);
      return;
    }
    case "reds": {
      const ref = bentRef(w);
      if (!ref) return pass();
      x.spite = 0;
      go(ref.id);
      return;
    }
    case "rage": {
      const pc = s.actors[st.pc];
      if (!pc || !x.has.includes("grozz")) return pass();
      // The nearest of theirs to him goes for him; the nearest two of ours to that man go for that man.
      const near = (t: 0 | 1, to: Actor, k: number) => playingOf(w, t).filter((o) => fit(o, tick, [])).sort((p, q) => Math.hypot(p.x - to.x, p.y - to.y) - Math.hypot(q.x - to.x, q.y - to.y)).slice(0, k);
      const man = near(1, pc, 1)[0];
      if (!man || Math.hypot(man.x - pc.x, man.y - pc.y) > 35) { if (late > 20) pass(); return; }
      man.fb!.assault = { on: pc.id, until: tick + 60 * 14, kind: "punch" }; man.fb!.assaultAt = tick;
      go(man.id, pc.id);
      w.bus.emit({ type: "script_rage", t: tick, by: man.id, on: pc.id });
      near(0, man, 2).forEach((a, i) => sendAfter(w, a, man, i ? "kick" : "punch", true));
      return;
    }
    case "walkout": {
      // He's sent two off, or it's been long enough: they've had enough of him.
      if ((m.stats[1].reds ?? 0) < 2 && late < 50) return;
      const left = playingOf(w, 1);
      const t1 = m.teams[1]; t1.subsLeft = 0; t1.pendingSubs = [];
      go();
      for (const a of left) boltPlayer(w, a.id);
      w.bus.emit({ type: "script_walkout", t: tick, team: 1, n: left.length });
      return;
    }
    case "keeper": {
      const gk = playingOf(w, 1).find((a) => a.fb!.role === "GK");
      // And nobody to come on for him, or for anyone after: the bench has gone with him.
      const t1 = m.teams[1]; t1.subsLeft = 0; t1.pendingSubs = [];
      x.goals0 = m.score[0];
      go(gk?.id);
      if (gk) boltPlayer(w, gk.id);
      w.bus.emit({ type: "script_terror", t: tick, team: 1, keeper: gk?.id });
      return;
    }
    case "flee": {
      // (Not while the story still has Portugal at something: the hug that's to be a kiss, the manager's last stand.)
      if (storyNeedsThem(w)) { x.next = tick + 60 * 2; return; }
      const left = playingOf(w, 1);
      go();
      for (const a of left) boltPlayer(w, a.id);
      w.bus.emit({ type: "script_flee", t: tick, team: 1, n: left.length });
      return;
    }
    case "empty": go(); return;
    case "spite": x.spite = 0; go(); return;
    // (Not while the story has something on or to come: the owner wants five or six minutes of it. 5 Dec.)
    case "whistle": if (storyGoing(w)) { x.next = tick + 60 * 2; return; } x.did.push("whistle"); whistle(w); return;
  }
}

function stepBeat(w: World, x: ScriptState, beat: Beat, age: number): void {
  const s = w.state, m = s.match!, tick = s.tick;
  const by = x.by ? s.actors[x.by] : undefined;
  const end = (gap = GAP[beat], keepBy = false) => {
    // (The story's set piece: the stamp comes on the punch, not after nine seconds of ordinary play under the bars. Critic, 9 Dec.)
    if (beat === "punch" && s.stadium!.jobs?.id === "watch") gap = Math.min(gap, 5);
    x.did.push(beat); x.cur = null; x.at = tick; x.next = tick + 60 * gap; x.on = undefined;
    if (!keepBy) x.by = undefined;
  };
  const busy = !!by?.fb && (!!by.fb.assault || !!by.fb.finish || !!by.fb.butcher || (by.fb.strike?.until ?? 0) > tick);
  switch (beat) {
    case "punch": case "stamp": case "blade": {
      // (The blade: over once he has finished at the body as well; the card comes after that, for all of it.)
      // (The story of jobs: the hammer's payoff is the man dead of it, and then their side running. Not twenty seconds at the body.)
      const jobDead = beat === "blade" && !!s.stadium!.jobs && !!x.on && !!s.actors[x.on]?.dead && age > 3.5;
      if (jobDead || (!busy && age > (beat === "blade" ? 3 : 2)) || age > LIMIT[beat]) {
        // (The story's set piece ends on the stamp: one that never landed, because somebody else clattered the man
        // first, is gone for again at once and not written off. One seed in five, with the stamp close on the punch.)
        const on = x.on ? s.actors[x.on] : undefined, landed = !on || on.dead || on.fb?.status !== "playing";
        if (beat === "stamp" && s.stadium!.jobs?.id === "watch" && !landed && (x.retry ?? 0) < 3) { x.retry = (x.retry ?? 0) + 1; x.cur = null; x.at = tick; x.next = tick + 60; x.on = undefined; x.by = undefined; return; }
        end(GAP[beat], beat === "blade");
      }
      return;
    }
    case "rage": {
      // Over when the man who went for him is down (or dead, or gone), and the lads have finished with him.
      const lads = m.teams[0].squad.some((id) => { const a = s.actors[id]; return !!a?.fb && (a.fb.assault?.on === x.by || a.fb.finish?.on === x.by); });
      const down = !by || by.dead || by.fb?.status !== "playing" || isDown(by, tick);
      if ((down && !lads && age > 3) || age > LIMIT.rage) { if (by?.fb) by.fb.assault = undefined; end(); }
      return;
    }
    case "red":
      // Over when the referee is dead and somebody has the whistle again, or when it didn't come off.
      if ((m.refKilled === undefined && !m.defy && !m.halted && age > 6) || age > LIMIT.red) end();
      return;
    case "foreign": case "gay": case "paedo": {
      const ref = s.actors[m.officials.referee], r = ref?.off?.bent?.red;
      const shown = !!r && r.on === x.on && !!r.done;
      if (beat === "paedo") {
        // The card's up. A second of nothing; then the first brick.
        if (shown && !x.stone && age < LIMIT.paedo) {
          const v = x.on ? s.actors[x.on] : undefined;
          if (v && !v.dead) { x.stone = { on: v.id, until: tick + 60 * 6.5, flat: tick + 60 * 3.6, dead: tick + 60 * 5 }; w.bus.emit({ type: "script_stoning", t: tick, on: v.id, x: v.x, y: v.y }); }
          else end();
          return;
        }
        if ((x.stone && tick >= x.stone.until) || age > LIMIT.paedo || (!r && !x.stone)) { x.stone = undefined; end(); }
        return;
      }
      if ((shown && age > 2.5) || age > LIMIT[beat] || !r) end();
      return;
    }
    case "reds": {
      // One after another, the nearest first; the keeper last.
      const ref = bentRef(w), bt = ref?.off?.bent;
      if (!ref || !bt || age > LIMIT.reds) { end(); return; }
      if (bt.red && !bt.red.done) return;
      const left = playingOf(w, 1);
      if (!left.length) { x.goals0 = m.score[0]; end(); return; }
      if (tick < x.next) return;
      const field = left.filter((o) => o.fb!.role !== "GK"), pool = field.length ? field : left;
      const v = pool.sort((p, q) => Math.hypot(p.x - ref.x, p.y - ref.y) - Math.hypot(q.x - ref.x, q.y - ref.y))[0];
      const n = x.spite ?? 0; x.spite = n + 1;
      bt.red = { on: v.id, why: v.fb!.role === "GK" ? "keeper" : REASONS[Math.min(n, REASONS.length - 1)] };
      x.next = tick + 60 * 1.2;
      return;
    }
    case "walkout": case "flee":
      // They're off. Once they're all over the line, there is nobody.
      // (The story of jobs: nine seconds of them running is the picture; the net is already empty.)
      if ((!playingOf(w, 1).length && !anyBolting(w)) || age > LIMIT[beat] || (!!s.stadium!.jobs && age > 9)) { if (beat === "walkout") x.goals0 = m.score[0]; end(); }
      return;
    case "keeper":
      // England put one into the empty net, or it has gone on long enough.
      if (m.score[0] > (x.goals0 ?? 0) && m.phase === "live") end();
      else if (age > LIMIT.keeper) end(2);
      return;
    case "empty":
      // Four up and the net's still empty: the spite. Or the time's up.
      // (The story of jobs: four, and the whistle. jobs.ts walks them in.)
      if (s.stadium!.jobs) { if (m.score[0] >= 4 && m.phase !== "goal_pause") end(1); return; }
      if ((m.score[0] - m.score[1] >= 4 && m.phase === "live") || age > LIMIT.empty) end(m.score[0] - m.score[1] >= 3 ? 4 : 2);
      return;
    case "spite": {
      // (Only two or more up: one into their own and they still win it.)
      if (m.score[0] - m.score[1] < 2 || (x.spite ?? 0) >= 2 || age > LIMIT.spite) { end(); return; }
      if (m.phase !== "live" || tick < x.next) return;
      const b = m.ball, a = b.owner ? s.actors[b.owner] : undefined;
      if (!a?.fb || a.fb.team !== 0 || a.fb.role === "GK" || a.fb.status !== "playing") return;
      // He turns round and puts it in his own net. Their keeper, England's, steps out of the way for it.
      const gk = playingOf(w, 0).find((k) => k.fb!.role === "GK");
      if (gk) { gk.fb!.kickLock = tick + 60 * 5; gk.fb!.diveAt = 0; gk.fb!.diveUntil = 0; }
      const goal = -dirOf(m, 0), dx = goal * 52.5 - a.x;
      x.spite = (x.spite ?? 0) + 1; x.by = a.id; x.next = tick + 60 * 9;
      w.bus.emit({ type: "script_spite", t: tick, by: a.id, team: 0, n: x.spite, far: Math.abs(dx) > 30 });
      shootAt(w, m, a, goal, 0, 0.6, 27, "shot", 0.2);
      return;
    }
  }
}

/** Where the bricks come from: anybody in a seat. */
function thrower(w: World): Actor | undefined {
  const s = w.state, ids = Object.keys(s.actors);
  for (let k = 0; k < 16; k++) {
    const a = s.actors[ids[Math.floor(rnd(s.rng.world) * ids.length)]];
    if (a?.npc && a.seated && !a.dead && (Math.abs(a.y) > HW + 6 || Math.abs(a.x) > 47)) return a;
  }
  return undefined;
}
/** The stoning (owner, 5 Dec: "the crowd all throwing bricks at the player, killing him and crushing his head"). Bricks
 *  from every stand, a dozen a second; he goes down; he stays down; the last ones land on his head. */
function stepStone(w: World, x: ScriptState): void {
  const s = w.state, m = s.match!, tick = s.tick, k = x.stone!, v = s.actors[k.on];
  if (!v || tick >= k.until) return;
  if (m.restart) m.restart.readyAt = Math.max(m.restart.readyAt, tick + 60);
  if (!v.dead && v.fb) { v.fb.stunUntil = Math.max(v.fb.stunUntil, tick + 60); v.vx = v.vy = 0; }
  if (tick % 5 === 0 && tick < k.dead + 50) {
    const by = thrower(w);
    if (by) {
      const z0 = 3, r = s.rng.world, tx = v.x + (rnd(r) - 0.5) * 1.6, ty = v.y + (rnd(r) - 0.5) * 1.2;
      const dx = tx - by.x, dy = ty - by.y, T = Math.max(0.9, Math.hypot(dx, dy) / 19);
      spawnItem(s, "brick", { k: "air", x: by.x, y: by.y, z: z0, vx: dx / T, vy: dy / T, vz: (0.4 - z0 + 0.5 * 9.8 * T * T) / T, by: by.id, only: v.id });
    }
  }
  if (!k.fallen && tick >= k.flat) {
    k.fallen = true; v.downUntil = Math.max(v.downUntil, tick + 60 * 60);
    w.bus.emit({ type: "script_stoned_down", t: tick, on: v.id, x: v.x, y: v.y });
  }
  if (!v.dead && tick >= k.dead) {
    kill(w, v);
    // (In front of the whole ground: nobody "finds" this body, and nobody comes for Grozz. knife.ts does the same.)
    w.state.stadium!.flags[`found_${v.id}`] = 1;
    v.splat = tick;
    w.bus.emit({ type: "headsplat", t: tick, who: v.id, x: v.x, y: v.y, stoned: true });
    w.bus.emit({ type: "script_stoned", t: tick, on: v.id, x: v.x, y: v.y });
  }
}

/** Bolting men still on the grass, on their way: off the team sheet once they are over the line. */
function anyBolting(w: World): boolean {
  const s = w.state, m = s.match!;
  let any = false;
  for (const id of m.teams[1].squad) {
    const a = s.actors[id];
    if (!a?.fb || a.fb.status !== "playing" || !a.fb.boltAt) continue;
    if (a.y < -HW - 1.5) removePlayer(w, a.id, "fled"); else any = true;
  }
  return any;
}

/** The story of jobs: full time now, whatever is left of the script (a tap skipped the tail of the last set piece). */
export function blowEarly(w: World): void { const x = w.state.stadium!.script; if (x) { x.cur = null; whistle(w); } }
/** The referee has seen enough: full time, early. */
function whistle(w: World): void {
  const s = w.state, m = s.match!, x = s.stadium!.script!;
  x.done = true;
  if (m.phase === "finished") return;
  // (Only with England ahead: mustWin keeps it going otherwise, and so does this.)
  if (m.score[0] <= m.score[1]) { x.done = false; x.did = x.did.filter((b) => b !== "empty" && b !== "whistle"); x.next = s.tick + 60 * 2; return; }
  m.phase = "finished"; m.winner = 0; m.halted = null;
  w.bus.emit({ type: "script_whistle", t: s.tick, score: [...m.score] });
  w.bus.emit({ type: "fb_match_end", t: s.tick, winner: 0, score: [...m.score], pens: null });
}
