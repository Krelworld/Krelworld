// THE WRITTEN MATCH. Owner, 5 Dec, after his brother played it: "the match was way too long and the violence became
// redundant because it happened dozens and dozens of times"; "script the match better, so there aren't a million
// possibilities"; "England should obviously definitely win"; "the bit where the referee sends off an England player and
// the player responds by killing him". This overrules, for a plan that has taken, the old rule that nothing scripts a
// result (DECISION_LOG 5 Dec). With no plan taken the football is as free as ever, and England can still lose.
//
// THE PILLS (England's HOME pipe took the gear, scheme_special.ts): one of each thing, each worse than the last, then
// the payoff, and the match is over in the first half:
//   1 PUNCH    a wired England man lamps one of theirs.
//   2 STAMP    another floors one and goes back for his head (ai.ts finishOff).
//   3 BLADE    a third has a blade (the one Grozz gave him; if not, his own, down his sock) and kills a man.
//   4 RED      the referee shows him red for it, and he isn't having it (authority.ts defies): the referee is killed.
//   5 KEEPER   their keeper has seen enough: off up the tunnel; the bench goes with him. England score into an empty net.
//   6 FLEE     the rest of them go, every one: nobody left on the pitch (owner, 5 Dec: "literally no one on pitch and
//              England are just scoring").
//   7 EMPTY    England put them into the empty net till they're four up.
//   8 SPITE    and then into their own, twice, "for the hell of it", "to rub it in": their keeper steps aside for it.
//   9 WHISTLE  the referee blows early. Nobody objects. There is nobody to object.
// Between the beats nothing else happens (football/ai.ts: with `script` on, nobody goes after anybody unless sent),
// and the view runs the clock on at speed (stadium.ts reads `scriptQuiet`).
//
// The football still plays itself: who has the ball, who scores and when is its own business. The script only sends men
// after men, holds up one card, and makes their side run. Each beat has a time limit: if it can't happen (nobody near
// enough, play stopped) it waits, and after a while it is skipped rather than holding up the rest.
import type { World } from "../core/world";
import type { Actor, Id } from "../core/types";
import { moveItem, spawnItem } from "../core/items";
import { boltPlayer, removePlayer } from "../football/api";
import { shootAt } from "../football/ball";
import { HW } from "../football/config";
import { armOf, sendAfter } from "../football/ai";
import { redAndRefused } from "../football/authority";
import type { MatchMods, TeamMods } from "../football/types";
import { dirOf, isDown } from "../football/util";
import { schemeState } from "./schemes";

export type ScriptKind = "pills";
export interface ScriptState {
  kind: ScriptKind;
  /** The beat under way (0: waiting for the first), and when it began. */
  beat: number; at: number;
  /** Not before this tick does the next beat start (the gap between them). */
  next: number;
  /** The beat's men: who was sent, and after whom. */
  by?: Id; on?: Id;
  /** England's goals when their keeper went. */
  goals0?: number;
  /** Own goals done for spite so far. */
  spite?: number;
  /** The referee at the start: once it's somebody else, the red card beat has happened (or can't). */
  ref0?: Id;
  done?: boolean;
}

const BEATS = ["", "punch", "stamp", "blade", "red", "keeper", "flee", "empty", "spite", "whistle"] as const;
/** Seconds of play between one beat's end and the next. */
const GAP = 14;
/** Seconds a beat may take before it is given up. */
const LIMIT = [0, 20, 25, 25, 40, 40, 20, 70, 40, 0];

/** Which written match, if any: what has taken (not what was picked on Kev's card: however it came about). */
export function scriptKind(w: World): ScriptKind | null {
  // (got_home: the token England's drinks carried, an index into TOKENS plus one; 4 is the gear.)
  return schemeState(w, "special")?.vars.got_home === 4 ? "pills" : null;
}
const sst = (w: World): ScriptState | undefined => w.state.stadium?.script;
export function scriptOn(w: World): boolean { const x = sst(w), m = w.state.match; return !!x && !x.done && !!m && m.phase !== "finished"; }
/** Nothing of the script's is happening, and nothing will for a while: the view may run the clock on. */
export function scriptQuiet(w: World): boolean {
  const x = sst(w), m = w.state.match, s = w.state;
  if (!x || x.done || !m || m.halted || m.defy || m.refKilled) return false;
  if (m.phase !== "live" && m.phase !== "restart") return false;
  const busy = (id?: Id) => { const a = id ? s.actors[id] : undefined; return !!a?.fb && (!!a.fb.assault || !!a.fb.finish || !!a.fb.butcher || (a.fb.strike?.until ?? 0) > s.tick); };
  if (busy(x.by)) return false;
  // (The last few seconds before a beat: back to normal speed, so it isn't missed.)
  return s.tick < x.next - 60 * 4 && x.beat !== 5 && x.beat !== 8;
}

const blankTeam = (): TeamMods => ({ hyper: 0, slow: 0, lost: 0, ragged: 0, keen: 0, swarm: 0, feed: 0, clumsy: [], shun: null });
/** What the written match adds to whatever the states make of it (fstates.ts stepStates hands it over). */
export function scriptMods(w: World, mods: MatchMods | null): MatchMods | null {
  const x = sst(w);
  if (!x || x.done) return mods;
  const out: MatchMods = mods ?? { team: [blankTeam(), blankTeam()], lawless: 0, card: [0, 0], see: [1, 1] };
  out.script = true; out.mustWin = 0;
  const m = w.state.match;
  const b = Math.abs(x.beat);
  if (b >= 3 && b <= 4 && x.by) out.defyBy = x.by;
  // With their keeper gone: England sharp, and the rest of them looking over their shoulders.
  if (b >= 5) { out.team[0].keen = 1; out.team[1].slow = Math.max(out.team[1].slow, 0.7); out.team[1].lost = Math.max(out.team[1].lost, 0.5); }
  // (England's own fouls in the run-in are nobody's business: one more red and there was no run-in.)
  if (m && b >= 5) { out.see[0] = 0; out.card[0] = -1; }
  return out;
}

const playingOf = (w: World, t: 0 | 1): Actor[] => {
  const m = w.state.match!, s = w.state;
  return m.teams[t].squad.map((id) => s.actors[id]).filter((a) => a?.fb && a.fb.status === "playing" && !a.dead && !a.fb.boltAt);
};
/** One of ours, fit and on his feet, and one of theirs near him (the nearer the ball the better: it's where the picture
 *  is). Not the keepers. */
function pair(w: World, used: Id[], armed = false): [Actor, Actor] | null {
  const s = w.state, m = s.match!, tick = s.tick, b = m.ball;
  const ours = playingOf(w, 0).filter((a) => a.fb!.role !== "GK" && !isDown(a, tick) && !a.fb!.finish && !a.fb!.butcher && !used.includes(a.id) && (!armed || !!armOf(w, a)));
  const theirs = playingOf(w, 1).filter((a) => a.fb!.role !== "GK" && !isDown(a, tick));
  let best: [Actor, Actor] | null = null, bd = 1e9;
  for (const a of ours) for (const v of theirs) {
    const d = Math.hypot(a.x - v.x, a.y - v.y);
    if (d > 18) continue;
    const score = d + 0.35 * Math.hypot(v.x - b.x, v.y - b.y);
    if (score < bd) { bd = score; best = [a, v]; }
  }
  return best;
}

export function stepScript(w: World): void {
  const s = w.state, st = s.stadium, m = s.match, tick = s.tick;
  if (!st || !m || tick % 30 !== 15) return;
  let x = st.script;
  if (!x) {
    const k = m.phase === "live" && m.period <= 2 ? scriptKind(w) : null;
    if (!k) return;
    x = st.script = { kind: k, beat: 0, at: tick, next: tick + 60 * 10, ref0: m.officials.referee };
    w.bus.emit({ type: "script_start", t: tick, kind: k });
  }
  if (x.done) return;
  if (m.phase === "finished") { x.done = true; return; }
  const live = m.phase === "live" && !m.halted && !m.defy && !m.refKilled;
  const age = (tick - x.at) / 60, used = [x.by ?? ""];
  const go = (beat: number, by?: Id, on?: Id) => {
    x!.beat = beat; x!.at = tick; x!.by = by; x!.on = on;
    w.bus.emit({ type: "script_beat", t: tick, beat: BEATS[beat], by, on });
  };
  /** This beat is over: the next after the gap. */
  const after = (gap = GAP) => { x!.next = tick + 60 * gap; x!.by = x!.beat === 3 ? x!.by : undefined; x!.on = undefined; x!.at = tick; x!.beat = -x!.beat; };
  // A beat over and the gap still running: wait; then the next.
  if (x.beat <= 0) {
    const n = -x.beat + 1;
    // (The card waits for a stoppage, so the ball isn't in the net behind it before he gets there: up to twenty
    // seconds, and then it's shown with play going on.)
    const dead = m.phase === "restart" && !m.halted && !m.defy && !m.refKilled;
    if (n === 4 && tick >= x.next && (dead || (live && tick > x.next + 60 * 20))) { /* below */ }
    else if (tick < x.next || !live) return;
    if (n === 1 || n === 2) {
      const p = pair(w, used);
      if (!p) { if (tick > x.next + 60 * 20) { x.beat = -n; x.next = tick; } return; }
      if (sendAfter(w, p[0], p[1], n === 1 ? "punch" : "kick", n === 2)) go(n, p[0].id, p[1].id);
      return;
    }
    if (n === 3) {
      // Armed already (Grozz saw to it)? Him. If not, he brought his own.
      let p = pair(w, used, true);
      if (!p) {
        p = pair(w, used);
        if (!p) return;
        const a = p[0];
        if (a.hand && s.items[a.hand]) moveItem(s, a.hand, { k: "gone" });
        a.hand = spawnItem(s, "knife", { k: "hand", a: a.id }).id;
        w.bus.emit({ type: "script_sock", t: tick, by: a.id, team: 0 });
      }
      if (sendAfter(w, p[0], p[1])) go(3, p[0].id, p[1].id);
      return;
    }
    if (n === 4) {
      if (!dead && tick <= x.next + 60 * 20) return;
      // The knifeman's card. (Usually the stabbing has already brought it: authority.ts gives it, and defies, since
      // he is `defyBy`. This is for when the referee didn't see it.)
      // (Already done, the referee is somebody else: on to the keeper. Nor if the man has gone.)
      const a = x.by ? s.actors[x.by] : undefined;
      if (m.officials.referee !== x.ref0 || !a?.fb || a.fb.status !== "playing") { x.beat = -4; x.next = tick + 60 * 6; x.by = undefined; return; }
      go(4, a.id);
      if (!m.defy && !m.refKilled) redAndRefused(w, a);
      return;
    }
    if (n === 5) {
      const gk = playingOf(w, 1).find((a) => a.fb!.role === "GK");
      // And nobody to come on for him, or for anyone after: the bench has gone with him.
      const t1 = m.teams[1]; t1.subsLeft = 0; t1.pendingSubs = [];
      x.goals0 = m.score[0];
      go(5, gk?.id);
      if (gk) boltPlayer(w, gk.id);
      w.bus.emit({ type: "script_terror", t: tick, team: 1, keeper: gk?.id });
      return;
    }
    if (n === 6) {
      // The rest of them: every one.
      const left = playingOf(w, 1);
      go(6);
      for (const a of left) boltPlayer(w, a.id);
      w.bus.emit({ type: "script_flee", t: tick, team: 1, n: left.length });
      return;
    }
    if (n === 7) { go(7); return; }
    if (n === 8) { x.spite = 0; go(8); return; }
    if (n === 9) { whistle(w); return; }
    return;
  }

  // A beat under way.
  const by = x.by ? s.actors[x.by] : undefined, on = x.on ? s.actors[x.on] : undefined;
  switch (x.beat) {
    case 1: case 2: case 3: {
      // (The blade: over once he has finished at the body as well; the card comes after that, for all of it.)
      const busy = !!by?.fb && (!!by.fb.assault || !!by.fb.finish || !!by.fb.butcher || (by.fb.strike?.until ?? 0) > tick);
      const over = !busy && age > (x.beat === 3 ? 3 : 2);
      if (over || age > LIMIT[x.beat]) {
        // (The blade: a few seconds over the body before the card; the stamp and the punch: the gap.)
        if (x.beat === 3) { x.beat = -3; x.next = tick + 60 * 4; x.at = tick; x.on = undefined; }
        else after();
      }
      return;
    }
    case 4:
      // Over when the referee is dead and somebody has the whistle again, or when it didn't come off.
      if ((m.refKilled === undefined && !m.defy && !m.halted && age > 6) || age > LIMIT[4]) { x.by = undefined; after(8); }
      return;
    case 5:
      // England put one into the empty net, or it has gone on long enough.
      if (m.score[0] > (x.goals0 ?? 0) && m.phase === "live") after(6);
      else if (age > LIMIT[5]) after(2);
      return;
    case 6:
      // They're off. Once they're all over the line, there is nobody.
      if (!playingOf(w, 1).length && !anyBolting(w) || age > LIMIT[6]) after(3);
      return;
    case 7:
      // Three up and the net's still empty: the spite. Or the time's up.
      if ((m.score[0] - m.score[1] >= 4 && m.phase === "live") || age > LIMIT[7]) after(m.score[0] - m.score[1] >= 3 ? 4 : 2);
      return;
    case 8: {
      // (Only two or more up: one into their own and they still win it.)
      if (m.score[0] - m.score[1] < 2 || (x.spite ?? 0) >= 2 || age > LIMIT[8]) { after(5); return; }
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

/** The referee has seen enough: full time, early. */
function whistle(w: World): void {
  const s = w.state, m = s.match!, x = s.stadium!.script!;
  x.done = true;
  if (m.phase === "finished") return;
  // (Only with England ahead: mustWin keeps it going otherwise, and so does this.)
  if (m.score[0] <= m.score[1]) { x.done = false; x.beat = -7; x.next = s.tick + 60 * 2; return; }
  m.phase = "finished"; m.winner = 0; m.halted = null;
  w.bus.emit({ type: "script_whistle", t: s.tick, score: [...m.score] });
  w.bus.emit({ type: "fb_match_end", t: s.tick, winner: 0, score: [...m.score], pens: null });
}
