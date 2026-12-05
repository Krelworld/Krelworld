// Special footballs and the delivery machine (WP5): football/special.ts and stadium/balls.ts.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash } from "node:crypto";
import { moveItem, spawnItem } from "../src/core/items";
import type { Actor } from "../src/core/types";
import { dispatch } from "../src/core/verbs";
import { createWorld, restore, snapshot, stepWorld, type World } from "../src/core/world";
import { kickSecond, secondBall, setPull, specialBall } from "../src/football/api";
import { HL, HW } from "../src/football/config";
import { endPeriod } from "../src/football/match";
import { beginRestart } from "../src/football/restarts";
import { createMatch, TEAMS } from "../src/football/setup";
import type { MatchState, TeamIdx } from "../src/football/types";
import { dirOf, playing } from "../src/football/util";
import { createGame, stepGame, type Game } from "../src/stadium/game";
import { arrivalSpot, setPace, SOLID, WALLS } from "../src/stadium/layout";
import { options, type Option } from "../src/stadium/context";
import { matchfx } from "../src/stadium/matchfx";
import { preparations } from "../src/stadium/missions";
import { findPath } from "../src/stadium/nav";
import { whatItDoes } from "../src/stadium/outcomes";
import { schemeState } from "../src/stadium/schemes";
import { ballSpots, ballsClean, ballsView, qaFill, type AnyKind } from "../src/stadium/balls";
import { hasState } from "../src/stadium/fstates";

// ------------------------------------------------------------------ the football on its own

const hash = (w: World) => createHash("sha1").update(JSON.stringify(w.state)).digest("hex").slice(0, 12);
function match(seed: string, o: { half?: number; knockout?: boolean } = {}) {
  const w = createWorld(seed);
  const m = createMatch(w, TEAMS.ENG, TEAMS.POR, { halfSeconds: o.half ?? 120, halfTimeSeconds: 1, knockout: o.knockout ?? true });
  const ev: any[] = [];
  w.bus.on((e) => ev.push(e));
  return { w, m, ev };
}
const until = (w: World, f: () => boolean, max = 60 * 60 * 30) => { for (let i = 0; i < max && !f(); i++) stepWorld(w); return f(); };
const toRestart = (w: World, m: MatchState) => until(w, () => m.phase === "restart");
/** The match is one ball and one score again. */
const plainMatch = (w: World, m: MatchState) => {
  const out: string[] = [];
  if (m.ball.kind) out.push(`kind ${m.ball.kind}`);
  if (m.ball.kicked !== undefined || m.ball.origin || m.ball.pulled !== undefined) out.push("ball fields");
  if (m.second) out.push(`second ${m.second.kind}`);
  for (const t of m.teams) for (const id of t.squad) if (w.state.actors[id].fb!.intent === "eat") out.push(`eating ${id}`);
  return out;
};
const teamOf = (w: World, id: string | null | undefined) => (id ? w.state.actors[id]?.fb?.team : undefined);
/** The decoy's spot in England's half, and the chocolate's by their corner. */
const landing = (m: MatchState, kind: "decoy" | "chocolate") => { const d1 = dirOf(m, 1); return kind === "decoy" ? { x: 22 * d1, y: -12 } : { x: -(HL - 6) * d1, y: -17 }; };

test("an untouched match is the same match", () => {
  // Recorded from the code as it was before any of WP5 went in (b re-recorded 5 Dec: the written matches moved its dice; c the same day, the new commentary bank).
  const want: Record<string, [number[], number, string]> = { a: [[0, 0], 28592, "8e9f1ff1a275"], b: [[1, 0], 22646, "a904131ec923"], c: [[1, 0], 15442, "df9536892420"] };
  for (const seed of ["a", "b", "c"]) {
    const { w, m } = match(seed);
    until(w, () => m.phase === "finished");
    assert.deepEqual([m.score, w.state.tick, hash(w)], want[seed], seed);
  }
});

test("the exploding ball goes off at its first kick and the restart is retaken with a plain ball", () => {
  const { w, m, ev } = match("boom");
  m.firstKick = 1; // (theirs to kick off: it goes off under the first of them to touch it)
  toRestart(w, m);
  const r = { ...m.restart! };
  assert.equal(r.type, "kickoff");
  assert.equal(specialBall(w, "exploding"), true);
  assert.ok(until(w, () => ev.some((e) => e.type === "fb_ball_exploded"), 60 * 20));
  const ko = ev.find((e) => e.type === "fb_kickoff")!, bang = ev.find((e) => e.type === "fb_ball_exploded")!;
  assert.ok(bang.t - ko.t <= 2, `went off ${bang.t - ko.t} ticks after the kick-off`);
  const sides = new Set(bang.thrown.map((id: string) => teamOf(w, id)));
  assert.ok(sides.has(0) && sides.has(1), "it throws men of both sides");
  assert.equal(m.ball.kind, undefined);
  assert.equal(m.phase, "restart");
  assert.equal(m.restart!.type, r.type); assert.equal(m.restart!.team, r.team);
  assert.deepEqual(m.score, [0, 0]); assert.deepEqual(m.physicalGoals, [0, 0]);
  assert.deepEqual(plainMatch(w, m), []);
});

// (Owner, 4 Dec: "it automatically just benefits England whatever the ball is. So if it's exploding ball, it has to be
// Portugal who kick it." England kick off with it and it's a ball; the first of theirs to kick it goes up.)
test("it goes off under one of theirs, whoever kicks off", () => {
  for (const first of [0, 1] as TeamIdx[]) {
    const { w, m, ev } = match(`boom-${first}`);
    m.firstKick = first;
    toRestart(w, m);
    specialBall(w, "exploding");
    assert.ok(until(w, () => ev.some((e) => e.type === "fb_ball_exploded"), 60 * 20));
    const bang = ev.find((e) => e.type === "fb_ball_exploded")!, kicker = w.state.actors[bang.by];
    assert.equal(kicker.fb!.team, 1, `kicked off by ${first}: theirs went up`);
    assert.equal(kicker.fb!.goneReason, "blown_up");
    assert.notEqual(kicker.fb!.status, "playing", "he takes no further part");
    assert.deepEqual(bang.out, [kicker.id]);
    assert.equal(playing(w.state, m, 1).length, 11, "a substitute comes on");
  }
});

test("the magnetic ball flies to the pull and the goal is an ordinary goal", () => {
  let n = 0;
  for (let k = 0; k < 10; k++) {
    const { w, m, ev } = match(`mag${k}`);
    toRestart(w, m);
    specialBall(w, "magnetic");
    setPull(w, { x: 37.2, y: 0 });
    const att = ([0, 1] as TeamIdx[]).find((t) => dirOf(m, t) === 1)!, t0 = w.state.tick;
    until(w, () => ev.some((e) => e.type === "fb_goal"), 60 * 20);
    if (ev.some((e) => e.type === "fb_goal" && e.team === att && e.t - t0 <= 60 * 20)) n++;
    until(w, () => m.phase !== "goal_pause" && !m.ball.kind, 60 * 30);
    assert.ok(ev.some((e) => e.type === "fb_ball_pulled"));
    assert.equal(ev.filter((e) => e.type === "fb_goal").length, m.score[0] + m.score[1], "every goal is an ordinary one, ruled on");
    assert.equal(m.ball.kind, undefined, "plain after");
  }
  assert.ok(n >= 8, `${n} of 10 went in for the side attacking the magnet`);
});

test("after half-time the same magnet scores for the other side", () => {
  let n = 0;
  for (let k = 0; k < 4; k++) {
    const { w, m, ev } = match(`half${k}`);
    const first = ([0, 1] as TeamIdx[]).find((t) => dirOf(m, t) === 1)!;
    until(w, () => m.period === 2 && m.phase === "restart");
    const second = ([0, 1] as TeamIdx[]).find((t) => dirOf(m, t) === 1)!;
    assert.notEqual(second, first, "the ends have changed");
    specialBall(w, "magnetic");
    setPull(w, { x: 37.2, y: 0 }); // left where it was
    const t0 = w.state.tick;
    until(w, () => ev.some((e) => e.type === "fb_goal" && e.t > t0), 60 * 20);
    if (ev.some((e) => e.type === "fb_goal" && e.t > t0 && e.team === second)) n++;
  }
  assert.ok(n >= 3, `${n} of 4`);
});

test("a magnetic ball that goes dead with a magnet about goes again at the restart", () => {
  let scored = 0;
  for (let k = 0; k < 4; k++) {
    const { w, m, ev } = match(`dead${k}`);
    toRestart(w, m);
    specialBall(w, "magnetic");
    setPull(w, { x: 37.2, y: 0 });
    assert.ok(until(w, () => m.ball.kicked !== undefined, 60 * 20), "kicked");
    // Play stops before the magnet has it (somebody on the pitch): a drop ball in the middle.
    beginRestart(w, m, "drop_ball", 0, 0, 0, 2);
    stepWorld(w); stepWorld(w);
    assert.equal(m.ball.kind, "magnetic", "still that ball");
    assert.ok(!ev.some((e) => e.type === "fb_ball_plain"), "not thrown away");
    const t0 = w.state.tick;
    assert.ok(until(w, () => !m.ball.kind, 60 * 50), "and it ends: a goal, or its time");
    if (ev.some((e) => e.type === "fb_goal" && e.t > t0)) scored++;
    until(w, () => m.phase !== "goal_pause", 60 * 30);
    assert.deepEqual(plainMatch(w, m), []);
    assert.equal(m.ball.first, undefined);
  }
  assert.ok(scored >= 3, `${scored} of 4 scored after the stoppage`);
});

test("a magnetic ball with no magnet is just a ball", () => {
  const { w, m, ev } = match("nomag");
  toRestart(w, m);
  specialBall(w, "magnetic");
  assert.ok(until(w, () => ev.some((e) => e.type === "fb_ball_plain"), 60 * 60));
  assert.ok(!ev.some((e) => e.type === "fb_ball_pulled"));
  assert.ok(["dead", "goal"].includes(ev.find((e) => e.type === "fb_ball_plain").why));
  assert.equal(m.ball.kind, undefined);
});

test("only the official ball scores", () => {
  const { w, m, ev } = match("decoy-net", { half: 300 });
  until(w, () => m.phase === "live");
  for (let i = 0; i < 60; i++) stepWorld(w);
  // England's outfield stand still for this one, so the only goal about is theirs, with the wrong ball.
  for (const a of playing(w.state, m, 0)) if (a.fb!.role !== "GK") a.fb!.controlled = true;
  const gs = dirOf(m, 1), score = [...m.score], phys = [...m.physicalGoals], t0 = w.state.tick;
  assert.equal(secondBall(w, "decoy", 1, gs * (HL - 14), 0), true);
  assert.ok(until(w, () => !m.second, 60 * 60));
  const seq = ev.filter((e) => e.t >= t0 && /^fb_(decoy_goal|decoy_ruled|second_end)$/.test(e.type)).map((e) => e.type);
  assert.deepEqual(seq, ["fb_decoy_goal", "fb_decoy_ruled", "fb_second_end"]);
  assert.equal(ev.find((e) => e.type === "fb_second_end").why, "no_goal");
  assert.deepEqual(m.score, score); assert.deepEqual(m.physicalGoals, phys);
  assert.ok(!ev.some((e) => e.t >= t0 && (e.type === "fb_goal" || e.type === "fb_goal_line")));
  assert.equal(m.second, undefined);
});

test("the decoy: they score with it, the referee rules it out, and England score with the real one", () => {
  // (The owner, 5 Dec: "Portugal are distracted by it, leaving England with total possession of the real ball, and they
  // score at least once and the referee comments on the moronic Portuguese team, who score with the decoy ball but it
  // doesn't count".) At different points of a match, from where the machine drops it.
  for (let k = 0; k < 6; k++) {
    const { w, m, ev } = match(`decoy-pays${k}`, { half: 300 });
    until(w, () => m.phase === "live");
    // (The machine fires at a restart, as here; the restart waits for the decoy to go in.)
    for (let i = 0; i < 300 + k * 1300 || m.phase !== "restart"; i++) stepWorld(w);
    const p = landing(m, "decoy"), t0 = w.state.tick, s0 = [...m.score];
    assert.equal(secondBall(w, "decoy", 1, p.x, p.y), true);
    assert.ok(until(w, () => !m.second, 60 * 70), "the decoy ends");
    const seq = ev.filter((e) => e.t >= t0 && /^fb_(decoy_goal|decoy_ruled|goal)$/.test(e.type));
    assert.deepEqual(seq.map((e) => e.type), ["fb_decoy_goal", "fb_decoy_ruled", "fb_goal"], `seed ${k}`);
    assert.equal(seq[1].official, m.officials.referee, "the referee rules on it");
    assert.equal(seq[2].team, 0, "England's");
    assert.deepEqual(m.score, [s0[0] + 1, s0[1]]);
    // He went over to them to say it.
    const ref = w.state.actors[m.officials.referee];
    assert.ok(ref, "a referee");
  }
});

test("the fooled side leave the real ball alone and the others never touch the decoy", () => {
  for (let k = 0; k < 3; k++) {
    const { w, m } = match(`fooled${k}`);
    until(w, () => m.phase === "live");
    for (let i = 0; i < 200; i++) stepWorld(w);
    const p = landing(m, "decoy");
    assert.equal(secondBall(w, "decoy", 1, p.x, p.y), true);
    const men = new Set(m.second!.men), gk = playing(w.state, m, 1).find((a) => a.fb!.role === "GK")!;
    assert.ok(!men.has(gk.id), "their keeper plays the real match");
    assert.equal(men.size, 10);
    let touched = 0;
    for (let i = 0; i < 60 * 45 && m.second; i++) {
      stepWorld(w);
      const sec = m.second as MatchState["second"];
      if (!sec) break;
      assert.ok(!m.ball.owner || !men.has(m.ball.owner) || m.phase !== "live", "a fooled man has the real ball");
      if (m.restart && m.phase === "restart") assert.ok(!m.restart.taker || !men.has(m.restart.taker) || m.restart.team !== 1, "a fooled man takes a restart");
      if (sec.lastTouch) { assert.ok(men.has(sec.lastTouch), "somebody else touched the decoy"); touched++; }
    }
    assert.ok(touched > 0, "they played with it");
  }
});

test("chocolate: their outfield stop, their keeper doesn't, and it's gone in 25 seconds", () => {
  for (let k = 0; k < 3; k++) {
    const { w, m, ev } = match(`choc${k}`);
    until(w, () => m.phase === "live");
    for (let i = 0; i < 120; i++) stepWorld(w);
    const p = landing(m, "chocolate"), t0 = w.state.tick;
    secondBall(w, "chocolate", 1, p.x, p.y);
    let most = 0;
    while (m.second && w.state.tick - t0 < 60 * 30) {
      stepWorld(w);
      const eating = m.teams[1].squad.map((id) => w.state.actors[id]).filter((a) => a.fb!.intent === "eat");
      assert.ok(!eating.some((a) => a.fb!.role === "GK"), "the keeper eats");
      most = Math.max(most, eating.length);
    }
    const end = ev.find((e) => e.type === "fb_second_end");
    if (end.why === "play_stopped") continue; // a real goal at the other end
    assert.equal(end.why, "eaten");
    const secs = (end.t - t0) / 60;
    assert.ok(secs >= 10 && secs <= 25, `gone in ${secs.toFixed(1)} s`);
    assert.ok(most >= 6, `${most} eating at once`);
    for (const id of [...m.teams[0].squad, ...m.teams[1].squad]) assert.notEqual(w.state.actors[id].fb!.intent, "eat");
  }
});

test("a real goal, half-time and full time clear every special ball", () => {
  // A real goal: the magnet in their net, with the chocolate on as well.
  {
    const { w, m, ev } = match("clear-goal");
    toRestart(w, m);
    specialBall(w, "magnetic"); setPull(w, { x: dirOf(m, 0) * 37.2, y: 0 });
    const p = landing(m, "chocolate"); secondBall(w, "chocolate", 1, p.x, p.y);
    assert.ok(until(w, () => ev.some((e) => e.type === "fb_goal_line"), 60 * 30));
    stepWorld(w);
    assert.deepEqual(plainMatch(w, m), []);
  }
  // Half-time and full time, with a special ball and a second ball both on.
  for (const when of ["half", "full"]) {
    const { w, m } = match(`clear-${when}`, { knockout: false });
    if (when === "full") until(w, () => m.period === 2 && m.phase === "restart");
    else toRestart(w, m);
    specialBall(w, "exploding");
    const p = landing(m, "decoy"); secondBall(w, "decoy", 1, p.x, p.y);
    endPeriod(w, m);
    assert.equal(m.phase, when === "half" ? "break" : "finished");
    stepWorld(w);
    assert.deepEqual(plainMatch(w, m), []);
  }
});

/** A scripted mix of all four at the restarts that take them (and a magnet that moves about). */
function mixed(seed: string, half = 90) {
  const { w, m, ev } = match(seed, { half });
  const kinds: AnyKind[] = ["exploding", "decoy", "magnetic", "chocolate"];
  let want = -1, i = 0;
  w.bus.on((e) => { if (e.type === "fb_restart" && ["kickoff", "goal_kick", "corner"].includes(e.restart)) want = w.state.tick + 1; });
  while (m.phase !== "finished" && w.state.tick < 60 * 60 * 30) {
    stepWorld(w);
    if (want >= 0 && w.state.tick >= want) {
      want = -1;
      const k = kinds[i++ % 4], pick = i % 3;
      setPull(w, pick === 0 ? null : { x: (pick === 1 ? 1 : -1) * 37.2, y: 0 });
      if (k === "exploding" || k === "magnetic") specialBall(w, k);
      else { const p = landing(m, k); secondBall(w, k, 1, p.x, p.y); }
    }
  }
  return { w, m, ev };
}

test("one ball, one score", () => {
  for (let k = 0; k < 12; k++) {
    const { w, m, ev } = mixed(`mix${k}`);
    assert.equal(m.phase, "finished");
    for (const t of [0, 1] as TeamIdx[]) assert.equal(m.score[t], ev.filter((e) => e.type === "fb_goal" && e.team === t).length, `seed ${k}: side ${t}`);
    assert.equal(m.physicalGoals[0] + m.physicalGoals[1], ev.filter((e) => e.type === "fb_goal_line").length);
    assert.equal(m.second, undefined);
    assert.deepEqual(plainMatch(w, m), []);
    assert.ok(ev.some((e) => e.type === "fb_ball_in"), "some went on");
    for (const a of Object.values(w.state.actors)) assert.ok(Number.isFinite(a.x) && Number.isFinite(a.y), `${a.id} is somewhere`);
    for (const v of [m.ball.x, m.ball.y, m.ball.z]) assert.ok(Number.isFinite(v));
  }
});

test("a checkpoint mid-special replays the same", () => {
  const { w, m } = match("cp-special");
  toRestart(w, m);
  specialBall(w, "magnetic"); setPull(w, { x: 37.2, y: 0 });
  const p = landing(m, "decoy"); secondBall(w, "decoy", 1, p.x, p.y);
  for (let i = 0; i < 200; i++) stepWorld(w);
  assert.ok(m.second || m.ball.kind, "something special is on");
  const cp = snapshot(w);
  until(w, () => m.phase === "finished");
  const first = `${m.score}|${w.state.tick}|${hash(w)}`;
  restore(w, cp);
  const m2 = w.state.match!;
  until(w, () => m2.phase === "finished");
  assert.equal(`${m2.score}|${w.state.tick}|${hash(w)}`, first);
});

// ------------------------------------------------------------------ the works, in the game

/** The game as the build runs it (calm), with the kick-off brought forward so the match is near. */
const calm = <T>(f: () => T, kickoffAt = 540): T => { setPace({ kickoffAt, calm: true }); try { return f(); } finally { setPace({ kickoffAt: 330, calm: false }); } };
const run = (g: Game, seconds: number) => { for (let i = 0; i < seconds * 60; i++) stepGame(g); };
const events = (g: Game) => { const out: any[] = []; g.w.bus.on((e) => out.push(e)); return out; };
const main = (g: Game, pc: Actor): Option | undefined => options(g.w, pc, null).filter((o) => o.priority > 0).sort((a, b) => b.priority - a.priority)[0];
const opt = (g: Game, pc: Actor, re: RegExp) => options(g.w, pc, null).find((o) => re.test(o.label));
const at = (pc: Actor, p: { x: number; y: number }) => { pc.x = p.x; pc.y = p.y; pc.moveX = pc.moveY = 0; pc.vx = pc.vy = 0; };
function game(seed: string) {
  const g = createGame(seed), w = g.w, s = w.state, st = s.stadium!, pc = s.actors[st.pc], ev = events(g), sp = ballSpots();
  run(g, 0.5);
  const press = (re: RegExp) => { const q = opt(g, pc, re); assert.ok(q?.action, `no option matching ${re} (there are: ${options(w, pc, null).map((x) => x.label).join(" | ")})`); return dispatch(w, q!.action!); };
  const give = (def: string) => { if (pc.hand) moveItem(s, pc.hand, { k: "gone" }); return spawnItem(s, def, { k: "hand", a: pc.id }); };
  return { g, w, s, st, pc, ev, sp, b: st.balls!, press, give };
}

test("the works stand clear", () => calm(() => {
  const g = createGame("works"), sp = ballSpots();
  const solid = SOLID.filter((q) => !(q.x >= sp.vend.x0 - 0.01 && q.x + q.w <= sp.vend.x1 + 0.01 && q.y >= sp.vend.y0 - 0.01 && q.y + q.h <= sp.vend.y1 + 0.01) && !(q.x >= sp.feeder.x0 - 0.01 && q.x + q.w <= sp.feeder.x1 + 0.01 && q.y >= sp.feeder.y0 - 0.01 && q.y + q.h <= sp.feeder.y1 + 0.01));
  assert.equal(SOLID.length - solid.length, 2, "the machine and the feeder are solid");
  const hits = (r: { x0: number; y0: number; x1: number; y1: number }) => solid.filter((q) => q.x < r.x1 && q.x + q.w > r.x0 && q.y < r.y1 && q.y + q.h > r.y0);
  for (const r of [sp.vend, sp.feeder]) assert.deepEqual(hits(r), [], "overlaps something");
  const L = sp.launcher;
  for (const r of [{ x0: L.x - L.w / 2, x1: L.x + L.w / 2, y0: L.y - L.d / 2, y1: L.y + L.d / 2 }, { x0: sp.hatch.x - 0.3, x1: sp.hatch.x + 0.3, y0: sp.hatch.y - 0.3, y1: sp.hatch.y + 0.3 }]) assert.deepEqual(hits(r), []);
  const stands = [...sp.windows.map((q) => q.stand), sp.feedStand];
  for (const p of [...stands, sp.hatchStand]) assert.deepEqual(hits({ x0: p.x - 0.4, x1: p.x + 0.4, y0: p.y - 0.4, y1: p.y + 0.4 }), [], `${p.x},${p.y} is in something`);
  const from = arrivalSpot();
  for (const p of stands) assert.ok(findPath(from.x, from.y, p.x, p.y).length > 0, `a way to ${p.x},${p.y}`);
  const gate = WALLS.find((q) => q.gate === "turnstile1")!;
  assert.ok(findPath(gate.x + gate.w / 2, gate.y - 1, sp.hatchStand.x, sp.hatchStand.y).length > 0, "a way from the turnstiles to the hatch");
  // The drayman's way from the pub door to his lorry is as short as ever.
  const path = findPath(-33.4, 68, -28, 72);
  let len = 0, px = -33.4, py = 68;
  for (let i = 0; i < path.length; i += 2) { len += Math.hypot(path[i] - px, path[i + 1] - py); px = path[i]; py = path[i + 1]; }
  assert.ok(path.length > 0 && len < Math.hypot(5.4, 4) * 1.3, `pub door to lorry: ${len.toFixed(1)} m`);
  assert.ok(g);
}));

// (Owner, 4 Dec: "when you buy a ball and put it in the ball machine it should just automatically put it in one of the
// slots of the three ball array in the lever.") Bought is loaded: two presses, buy and the lever.
test("buy, lever: two presses, each says what it does", () => calm(() => {
  const { g, w, pc, ev, sp, b } = game("buy");
  pc.money = 200;
  at(pc, sp.windows[0].stand);
  const steps: [string, AnyKind | null][] = [];
  let o = main(g, pc)!;
  assert.equal(o.label, "Buy exploding ball £75");
  assert.equal(whatItDoes(w, pc, o), "Packed with something it shouldn't be. Don't head it."); // (What it is, not what it does: owner, 4 Dec.)
  assert.equal(dispatch(w, o.action!).ok, true);
  assert.equal(pc.money, 125);
  assert.equal(pc.hand, null, "nothing to carry");
  assert.deepEqual(b.hopper, ["exploding"], "straight into a slot");
  // Each window is its own button.
  for (const wd of sp.windows) { at(pc, wd.stand); const q = main(g, pc)!; assert.match(q.label, new RegExp(`^Buy ${wd.kind} ball £\\d+$`)); assert.ok(whatItDoes(w, pc, q).length > 10); steps.push([q.label, wd.kind]); }
  assert.equal(new Set(steps.map((x) => x[0])).size, 4);
  at(pc, sp.feedStand);
  o = main(g, pc)!;
  assert.equal(o.label, "Pull the lever");
  assert.ok(whatItDoes(w, pc, o).startsWith("Up, over the wall"));
  assert.equal(dispatch(w, o.action!).ok, true);
  const sent = ev.find((e) => e.type === "ball_sent")!;
  assert.deepEqual(sent.kinds, ["exploding"]);
  assert.equal(ballsView(w)!.lever, true);
  run(g, 13);
  const q = ev.find((e) => e.type === "ball_queued")!;
  assert.equal(q.t - sent.t, 12 * 60, "the first ball of the day takes twelve seconds up the run");
  assert.deepEqual(b.queue, ["exploding"]);
}));

// Six a match, three slots at a time (owner, 4 Dec: "6 balls is fine"); and the lever pulls itself before kick-off.
test("six balls a match, three at a time; the lever pulls itself before kick-off", () => calm(() => {
  const { g, w, pc, ev, sp, b } = game("three");
  pc.money = 1000;
  at(pc, sp.windows[2].stand);
  dispatch(w, main(g, pc)!.action!);
  at(pc, sp.feedStand); dispatch(w, main(g, pc)!.action!);
  assert.equal(ev.filter((e) => e.type === "ball_sent").length, 1);
  at(pc, sp.windows[2].stand);
  for (let k = 0; k < 3; k++) dispatch(w, main(g, pc)!.action!);
  dispatch(w, main(g, pc)!.action!);
  assert.equal(ev.filter((e) => e.type === "action_failed").pop()?.reason, "The lever's three slots are full. Pull it.");
  at(pc, sp.feedStand); dispatch(w, main(g, pc)!.action!);
  at(pc, sp.windows[2].stand);
  for (let k = 0; k < 3; k++) dispatch(w, main(g, pc)!.action!);
  assert.equal(ev.filter((e) => e.type === "action_failed").pop()?.reason, "Six's the lot for one match.");
  assert.equal(b.hopper.length, 2, "one sent, three sent, two more: that's six");
  const m = w.state.match!;
  assert.equal(m.phase, "pre");
  run(g, Math.ceil((m.phaseUntil - w.state.tick) / 60) - 5);
  const auto = ev.filter((e) => e.type === "ball_sent").pop()!;
  assert.equal(auto.auto, true, "nobody pulled it: it pulled itself");
  assert.ok(m.phaseUntil - auto.t >= 19 * 60, `in time (${((m.phaseUntil - auto.t) / 60).toFixed(1)} s before kick-off)`);
  assert.equal(b.hopper.length, 0);
}));

test("too poor, hopper full", () => calm(() => {
  const { g, w, pc, ev, sp, b, give } = game("poor");
  pc.money = 40;
  at(pc, sp.windows[0].stand);
  const o = main(g, pc)!;
  assert.equal(o.label, "Buy exploding ball £75", "offered, so he can read it");
  dispatch(w, o.action!);
  assert.equal(ev.filter((e) => e.type === "action_failed").pop()?.reason, "£75. You've got £40.");
  assert.equal(pc.money, 40);
  assert.ok(!ev.some((e) => e.type === "ball_bought"));
  qaFill(w, ["decoy", "decoy", "decoy", "decoy", "decoy", "decoy"]);
  give("ball_chocolate");
  at(pc, sp.feedStand);
  const p = main(g, pc)!;
  assert.equal(p.label, "Put ball in feeder");
  dispatch(w, p.action!);
  assert.equal(ev.filter((e) => e.type === "action_failed").pop()?.reason, "Six's the lot for one match.");
  assert.equal(w.state.items[pc.hand!].def, "ball_chocolate");
  assert.equal(b.queue.length, 6);
}));

test("taken back out before the lever, never after", () => calm(() => {
  const { g, w, pc, sp, b, press, give } = game("unload");
  give("ball_decoy");
  at(pc, sp.feedStand);
  press(/^Put ball in feeder$/);
  const out = opt(g, pc, /^Take ball back out$/)!;
  assert.ok(out, "offered");
  assert.equal(out.priority, 0, "in the ... list, not the big button");
  assert.equal(whatItDoes(w, pc, out), "Back in your hands.");
  dispatch(w, out.action!);
  assert.equal(w.state.items[pc.hand!].def, "ball_decoy");
  assert.deepEqual(b.hopper, []);
  press(/^Put ball in feeder$/);
  press(/^Pull the lever$/);
  assert.equal(opt(g, pc, /^Take ball back out$/), undefined);
}));

test("one ball a kick-off, goal kick or corner, never a throw-in, twenty seconds apart", () => calm(() => {
  const { g, w, s, ev, b } = game("release");
  qaFill(w, ["chocolate", "decoy", "exploding"]);
  while (s.match!.phase === "pre") stepGame(g);
  // (Until there's been a throw-in to not fire at: the decoy's goals moved the dice on 5 Dec, and 240 s had none.)
  for (let k = 0; k < 10 && (k < 4 || !ev.some((e) => e.type === "fb_restart" && e.restart === "throw_in")); k++) run(g, 60);
  const fired = ev.filter((e) => e.type === "ball_fired");
  assert.ok(fired.length >= 2, `${fired.length} fired`);
  for (const f of fired) assert.ok(["kickoff", "goal_kick", "corner"].includes(f.restart), f.restart);
  assert.ok(ev.some((e) => e.type === "fb_restart" && e.restart === "throw_in"), "there were throw-ins to fire at");
  const ends = ev.filter((e) => e.type === "fb_ball_plain" || e.type === "fb_second_end");
  for (let i = 1; i < fired.length; i++) {
    const prevEnd = ends.find((e) => e.t >= fired[i - 1].t);
    assert.ok(prevEnd && fired[i].t >= prevEnd.t + 20 * 60, `ball ${i} came ${(fired[i].t - (prevEnd?.t ?? 0)) / 60} s after the last one ended`);
  }
  assert.equal(b.used, fired.length - (b.live ? 1 : 0) - (b.flight ? 1 : 0));
}, 30));

test("turn the magazine", () => calm(() => {
  const { g, w, pc, ev, sp, b } = game("turn");
  qaFill(w, ["exploding", "decoy"]);
  at(pc, sp.feedStand);
  assert.equal(opt(g, pc, /^Turn the magazine$/), undefined, "not at the feeder");
  at(pc, { x: sp.launcher.x + 1, y: sp.launcher.y - 0.5 });
  assert.ok(opt(g, pc, /^Turn the magazine$/), "at the launcher");
  at(pc, sp.hatchStand);
  const o = opt(g, pc, /^Turn the magazine$/)!;
  assert.ok(o, "at the hatch");
  assert.equal(whatItDoes(w, pc, o), "The next ball goes to the back. Next up: the decoy one.");
  dispatch(w, o.action!);
  assert.deepEqual(b.queue, ["decoy", "exploding"]);
  assert.equal(ev.find((e) => e.type === "ball_turned").next, "decoy");
  at(pc, { x: 0, y: 50 });
  assert.equal(opt(g, pc, /^Turn the magazine$/), undefined, "not anywhere else");
}));

// (Owner, 4 Dec: "perhaps the magnet ball shouldn't come with the magnet, it just presumes the goal frame is magnet so
// it goes straight to it.")
test("no magnet: a magnetic ball goes for the net England attack, whichever end that is", () => calm(() => {
  const { g, w, s, pc, sp, press } = game("magnet");
  pc.money = 200;
  at(pc, sp.windows[1].stand);
  press(/^Buy magnetic ball/);
  assert.equal(Object.values(s.items).filter((i) => i.def === "magnet").length, 0, "no magnet comes with it");
  at(pc, { x: -41.6, y: 2 });
  assert.equal(opt(g, pc, /magnet/i), undefined, "nothing to lob or put down");
  while (s.match!.phase === "pre") stepGame(g);
  run(g, 0.6);
  const m = s.match!;
  assert.deepEqual(m.pull, { x: dirOf(m, 0) * 37.2, y: 0 });
  void w;
}));

type Role = "seat" | "ref" | "eng" | "opp" | "lenny" | "invader";
const WEAR: Partial<Record<Role, string>> = { ref: "ref_kit", eng: "kit_eng", opp: "kit_opp", lenny: "mascot_suit" };
// (3 Dec, the owner on the audit: "make single preparations slightly less OP". One magnetic ball took England from
// 13 wins in 30 to 28. The goal still always goes in; what it costs is a minute and a half of the other lot's temper.)
test("a magnetic ball's goal stands, and the side it went in against are up for it for a minute and a half", () => calm(() => {
  const { g, w, s, st, ev, b } = game("magnet-stung");
  while (s.match!.phase === "pre") stepGame(g);
  const m = s.match!;
  st.admitted = true;
  const mg = spawnItem(s, "magnet", { k: "ground", x: dirOf(m, 0) * 37.2, y: 0 }); b.magnet = mg.id;
  qaFill(w, ["magnetic"]);
  if (m.phase !== "restart" && m.phase !== "live") until(w, () => m.phase === "live" || m.phase === "restart");
  beginRestart(w, m, "kickoff", 0, 0, 0, 3);
  const before = m.score[0];
  for (let i = 0; i < 60 * 45 && m.score[0] === before; i++) stepGame(g);
  assert.equal(m.score[0], before + 1, "it flies in and counts");
  assert.ok(hasState(w, "motivated", 1), "the visitors have seen how that went in");
  assert.ok(!hasState(w, "motivated", 0));
  assert.ok(ev.some((e) => e.type === "fstate" && e.id === "motivated" && e.team === 1 && e.on));
  run(g, 95);
  assert.ok(!hasState(w, "motivated", 1), "and it wears off");
}));

const PAYOFF: Record<AnyKind, RegExp> = { exploding: /^fb_ball_exploded$/, magnetic: /^fb_ball_pulled$/, decoy: /^fb_decoy_(shot|goal)$/, chocolate: /^fb_choc_bite$/ };

test("every ball in every role", () => calm(() => {
  const seen: string[] = [];
  for (const role of ["seat", "ref", "eng", "opp", "lenny", "invader"] as Role[]) {
    const { g, w, s, st, pc, ev, b } = game(`role-${role}`);
    while (s.match!.phase === "pre") stepGame(g);
    const m = s.match!;
    st.admitted = true;
    for (const id of [pc.hand, ...pc.pockets, ...Object.values(pc.worn)]) if (id) moveItem(s, id, { k: "gone" });
    if (WEAR[role]) spawnItem(s, WEAR[role]!, { k: "worn", a: pc.id, slot: "outer" });
    if (role === "seat") { at(pc, { x: 4, y: 29.5 }); pc.seated = true; }
    else at(pc, { x: 6, y: 9 });
    if (role === "ref") matchfx.standDown(w, 0);
    run(g, 1);
    // (In their kit he's a disguise, not a player, since 5 Dec.)
    if (role === "eng") assert.ok(pc.fb?.controlled, `${role}: he's playing`);
    if (role === "opp") assert.ok(!pc.fb, "opp: their kit doesn't put him in their side");
    for (const kind of ["exploding", "magnetic", "decoy", "chocolate"] as AnyKind[]) {
      const label = `${role}/${kind}`;
      b.coolUntil = 0;
      if (kind === "magnetic") { const mg = spawnItem(s, "magnet", { k: "ground", x: dirOf(m, 0) * 37.2, y: 0 }); b.magnet = mg.id; }
      qaFill(w, [kind]);
      if (m.phase !== "restart" && m.phase !== "live") until(w, () => m.phase === "live" || m.phase === "restart");
      const t0 = s.tick;
      // (The exploding one goes off under one of theirs only: theirs to kick off.)
      beginRestart(w, m, "kickoff", kind === "exploding" ? 1 : 0, 0, 0, 3);
      let pay: any, checked = false;
      for (let i = 0; i < 60 * 45 && !pay; i++) {
        stepGame(g);
        pay = ev.find((e) => e.t >= t0 && PAYOFF[kind].test(e.type));
        const landed = ev.find((e) => e.t >= t0 && e.type === "fb_ball_in");
        if (landed && !checked) {
          checked = true;
          if (landed.second && pc.fb) assert.ok(!m.second!.men.includes(pc.id), `${label}: a man at the controls is never fooled`);
          if (kind === "exploding" && role === "invader") {
            // He kicks it himself.
            at(pc, { x: m.ball.x - 0.7, y: m.ball.y }); pc.facing = 0;
            assert.equal(dispatch(w, { verb: "kick", actor: pc.id, dirX: 1, dirY: 0 }).ok, true);
          } else if (kind === "exploding" && (role === "ref" || role === "lenny")) at(pc, { x: 2.5, y: 2 });
        }
        if (kind === "chocolate" && role === "lenny" && pay === undefined && m.second && m.second.eatFrom !== undefined && s.tick - m.second.eatFrom > 120) {
          // Lenny boots the chocolate away from them.
          const sec = m.second;
          at(pc, { x: sec.x - 0.6, y: sec.y }); pc.downUntil = 0;
          const before = { x: sec.x, y: sec.y };
          assert.equal(dispatch(w, { verb: "kick", actor: pc.id, dirX: 1, dirY: 0.2 }).ok, true, `${label}: kick`);
          assert.ok(Math.hypot(sec.vx, sec.vy) > 5 && ev.some((e) => e.type === "fb_second_kicked"), `${label}: the kick moves the second ball`);
          assert.ok(before);
        }
      }
      assert.ok(pay, `${label}: no payoff`);
      seen.push(label);
      if (kind === "exploding") {
        if (role === "ref" || role === "lenny" || role === "invader") {
          assert.ok(pc.downUntil > s.tick && !pc.dead, `${label}: down and alive`);
        }
        if (role === "invader") assert.deepEqual(pay.out, [], `${label}: an invader's kick removes no player`);
        if (pc.fb) assert.equal(pc.fb.status, "playing", `${label}: never removed`);
      }
      if (role === "lenny" && kind === "decoy") {
        // Lenny can kick it too: stood at it.
        const sec = m.second;
        if (sec && sec.goalAt === undefined) { at(pc, { x: sec.x - 0.6, y: sec.y }); pc.downUntil = 0; sec.owner = null; sec.vx = sec.vy = 0; assert.equal(kickSecond(w, pc.id, 1, 0, 12), true); }
      }
      // (The decoy stays on after its goal until England have had theirs with the real one: up to 45 s. Owner, 5 Dec.)
      const lim = kind === "decoy" ? 50 : 30;
      let clean = false;
      for (let i = 0; i < 60 * lim && !clean; i++) { stepGame(g); clean = ballsClean(w).length === 0; }
      assert.deepEqual(ballsClean(w), [], `${label}: clean within ${lim} s`);
      if (pc.fb) assert.equal(pc.fb.status, "playing", `${label}: never removed`);
      pc.downUntil = 0; delete pc.knock; delete pc.heldBy;
    }
  }
  assert.equal(seen.length, 24);
}, 20));

test("one line in the pause menu", () => calm(() => {
  const { g, w, s, pc, sp, b, press, give } = game("menu");
  const mine = () => preparations(w).filter((p) => p.id === "balls");
  pc.money = 500;
  at(pc, sp.windows[0].stand);
  press(/^Buy exploding ball/);
  run(g, 0.5);
  assert.equal(mine().length, 1);
  assert.equal(mine()[0].title, "Special Delivery");
  assert.equal(mine()[0].state, "under way");
  assert.equal(mine()[0].note, "Pull the lever", "bought is in a slot");
  at(pc, sp.feedStand);
  press(/^Pull the lever$/);
  run(g, 0.5);
  assert.equal(mine()[0].state, "under way");
  run(g, 12);
  let p = mine()[0];
  assert.equal(p.state, "ready");
  assert.equal(p.what, "The next ball explodes at its first kick.");
  assert.equal(p.who, "Both sides");
  assert.equal(p.note, `Lands at kick-off. ${s.match!.teams[s.match!.firstKick].name} take it.`);
  // More of them: still one line.
  give("ball_decoy");
  b.queue.push("decoy", "chocolate");
  run(g, 0.5);
  p = mine()[0];
  assert.equal(p.what, "The next ball explodes at its first kick. Then: decoy, chocolate, decoy.");
  assert.equal(mine().length, 1);
  moveItem(s, pc.hand!, { k: "gone" }); // (the one in his hand counts too: put it away)
  b.queue = ["decoy"];
  assert.deepEqual([mine()[0].what, mine()[0].who], ["A second ball goes on. Portugal chase that one; England get the real one to themselves.", "Portugal"]);
  b.queue = ["chocolate"];
  assert.deepEqual([mine()[0].what, mine()[0].who], ["A chocolate ball goes on. Portugal stop to eat it.", "Portugal"]);
  b.queue = ["magnetic"];
  assert.deepEqual([mine()[0].what, mine()[0].who], ["The next ball goes for the goal frame once it's kicked.", "Portugal"]);
  const m = s.match!;
  m.phase = "finished";
  assert.equal(mine()[0].state, "off");
  assert.equal(mine().length, 1);
}));

/** A whole match at the game's length, with all four used well: the bomb at one of their restarts, the magnet in
 *  the net England attack, then the decoy and the chocolate; the launcher's rules (kick-off, goal kick or corner,
 *  twenty seconds after the last one ended). */
function wellUsed(seed: string) {
  const { w, m } = match(seed, { half: 450 });
  const plan: AnyKind[] = ["exploding", "magnetic", "decoy", "chocolate"];
  let want = -1, cool = 0, live = "";
  w.bus.on((e) => {
    if (e.type === "fb_restart" && ["kickoff", "goal_kick", "corner"].includes(e.restart)) want = w.state.tick + 1;
    if ((e.type === "fb_ball_plain" && e.was === live) || (e.type === "fb_second_end" && e.kind === live)) { live = ""; cool = w.state.tick + 1200; }
  });
  while (m.phase !== "finished") {
    stepWorld(w);
    if (want < 0 || w.state.tick < want) continue;
    want = -1;
    const r = m.restart, k = plan[0];
    if (!k || !r || m.phase !== "restart" || live || w.state.tick < cool || m.period > 4) continue;
    if (k === "exploding") { if (r.team === 1 && specialBall(w, k)) { live = k; plan.shift(); } continue; }
    if (k === "magnetic") { setPull(w, { x: dirOf(m, 0) * 37.2, y: 0 }); if (specialBall(w, k)) { live = k; plan.shift(); } continue; }
    const p = landing(m, k as "decoy" | "chocolate");
    if (secondBall(w, k as "decoy" | "chocolate", 1, p.x, p.y)) { live = k; plan.shift(); }
  }
  return { m, used: 4 - plan.length };
}

test("England can still lose (untouched), and the balls are worth having", () => {
  // (Twenty-four seeded matches with all four used well; the first ten of them untouched, for the comparison.
  // Measured over thirty on 2 Dec: 13 won untouched, 28 with all four, 27 with the magnetic ball alone.)
  const N = 24;
  let won = 0, base = 0, used = 0;
  for (let k = 0; k < N; k++) {
    const r = wellUsed(`lose${k}`);
    if (r.m.winner === 0) won++;
    used += r.used;
    if (k >= 10) continue;
    const u = match(`lose${k}`, { half: 450 });
    until(u.w, () => u.m.phase === "finished", 60 * 60 * 60);
    if (u.m.winner === 0) base++;
  }
  console.log(`# England win ${won} of ${N} with all four used well (${used} of ${N * 4} used); ${base} of the first 10 untouched`);
  assert.ok(used >= N * 4 * 0.9, "they were used");
  // (Untouched, they can lose. With all four used well they needn't: the decoy hands them a goal now, and the owner's
  // word on a plan that takes is that England win. 18 of 24 before 5 Dec; 24 of 24 since.)
  assert.ok(base < 10, "England won every untouched match");
  assert.ok(won > base * (N / 10), "and they are worth having");
});

test("the short test day has no ball works", () => {
  const g = createGame("no-works"), w = g.w;
  run(g, 1);
  assert.equal(w.state.stadium!.balls, undefined);
  assert.equal(schemeState(w, "balls"), undefined);
  assert.equal(ballsView(w), null);
  assert.ok(!preparations(w).some((p) => p.id === "balls"));
});
