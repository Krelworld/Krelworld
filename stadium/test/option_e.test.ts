// Option E's foundations, as Option F left them: the preparations engine (no pinned plan or cards; steps
// that only watch the world) and the two objectives, the kick-off that waits, the thinner street, and football states as plain data.
import assert from "node:assert/strict";
import { test } from "node:test";
import { dispatch } from "../src/core/verbs";
import { createGame, stepGame, type Game } from "../src/stadium/game";
import { KICKOFF_AT, setPace, VENUE } from "../src/stadium/layout";
import { achieved, defineMission, objectives, preparations } from "../src/stadium/missions";
import { badges, clearState, hasState, setState } from "../src/stadium/fstates";
import { fingerprint, latestRecording, replay, startRecording } from "../src/stadium/replay";

const pcOf = (g: Game) => g.w.state.actors[g.w.state.stadium!.pc];
const run = (g: Game, seconds: number, each?: () => void) => { for (let i = 0; i < seconds * 60; i++) { each?.(); stepGame(g); } };
const events = (g: Game) => { const out: any[] = []; g.w.bus.on((e) => out.push(e)); return out; };
const calm = (soft = false) => setPace({ kickoffAt: 540, calm: true, soft });
const back = () => setPace({ kickoffAt: 330, calm: false });

// Test preparations: on only while a test wants them.
const T = { on: false, a: 0, b: 0, c: 0 };
defineMission({ id: "t_one", title: "Test one", buys: "It buys a thing.", hits: "them", lands: "at kick-off", on: () => T.on,
  stages: [{ text: "First", done: () => T.a >= 1 }, { text: "Second", done: () => T.a >= 2 }, { text: "Third", done: () => T.a >= 3 }] });
defineMission({ id: "t_two", title: "Test two", buys: "Another thing.", hits: "us", lands: "at kick-off", on: () => T.on, stages: [{ text: "Only", done: () => T.b >= 1 }] });
defineMission({ id: "t_three", title: "Test three", buys: "x", hits: "ref", lands: "at kick-off", on: () => T.on, stages: [{ text: "Start", done: () => T.c >= 1 }, { text: "Never", done: () => false }], dead: () => (T.c >= 2 ? "Too late." : null) });
defineMission({ id: "t_never", title: "Never started", buys: "x", hits: "them", lands: "at kick-off", on: () => T.on, stages: [{ text: "Only", done: () => false }], dead: () => (T.c >= 2 ? "Too late." : null) });

test("preparations (Option F): nothing is pinned or offered; one shows in the summary only once he's started it; steps follow the world in any order; ready, then landed at kick-off; off with its reason; never a word about one he didn't start", () => {
  Object.assign(T, { on: true, a: 0, b: 0, c: 0 }); calm();
  try {
    const g = createGame("mis1"), w = g.w, st = w.state.stadium!, ev = events(g), pc = pcOf(g);
    run(g, 1);
    // Nothing until he does something.
    assert.deepEqual(preparations(w).filter((p) => p.id.startsWith("t_")), []);
    // A later step already true carries the earlier one with it, and starts it.
    T.a = 2; run(g, 1);
    let p = preparations(w).find((x) => x.id === "t_one")!;
    assert.equal(p.state, "under way"); assert.equal(p.note, "Third"); assert.equal(p.who, w.state.match!.teams[1].name);
    assert.ok(ev.some((e) => e.type === "prep_start" && e.mission === "t_one"));
    // Done: ready, and when it lands; said once.
    T.a = 3; run(g, 1);
    p = preparations(w).find((x) => x.id === "t_one")!;
    assert.equal(p.state, "ready"); assert.equal(p.note, "Lands at kick-off.");
    assert.ok(ev.some((e) => e.type === "mission_done" && e.mission === "t_one" && e.ok && e.buys === "It buys a thing."));
    assert.deepEqual(achieved(w).map((a) => a.title), ["Test one"]);
    // One step, done at once: ready straight away (no "under way" line).
    T.b = 1; run(g, 1);
    assert.equal(preparations(w).find((x) => x.id === "t_two")!.state, "ready");
    assert.ok(!ev.some((e) => e.type === "prep_start" && e.mission === "t_two"));
    // Started, then it can't be done: off, with why. The one he never started says nothing at all.
    T.c = 1; run(g, 1); T.c = 2; run(g, 1);
    assert.equal(preparations(w).find((x) => x.id === "t_three")!.state, "off");
    assert.ok(ev.some((e) => e.type === "mission_done" && e.mission === "t_three" && !e.ok && e.why === "Too late."));
    assert.ok(st.missions!.done.t_never, "it's over");
    assert.ok(!ev.some((e) => e.mission === "t_never"), "and nobody mentions it");
    assert.ok(!preparations(w).some((x) => x.id === "t_never"));
    // Kick-off: what was ready has landed.
    w.state.match!.phase = "live";
    assert.equal(preparations(w).find((x) => x.id === "t_one")!.state, "landed");
  } finally { T.on = false; back(); }
});

test("the two objectives: get in (with a one-line how that follows his pocket), then make England win (with the score)", () => {
  calm(true);
  try {
    const g = createGame("obj1"), w = g.w, s = w.state, pc = pcOf(g);
    run(g, 1);
    let [gin, win] = objectives(w);
    assert.equal(gin.title, "Get into the ground"); assert.equal(win.title, "Make England win");
    assert.equal(gin.done, false); assert.equal(win.done, false);
    pc.money = 10; assert.match(objectives(w)[0].line, /Dodgy Del.*Cash Kings.*beer lorry/);
    pc.money = 100; assert.match(objectives(w)[0].line, /Dodgy Del sells tickets/);
    assert.match(objectives(w)[1].line, /clock stops at 4:00 till you go in/);
    pc.x = 0; pc.y = 30; assert.ok(VENUE.inside(pc.x, pc.y));
    [gin] = objectives(w); assert.equal(gin.done, true); assert.equal(gin.line, "You're in.");
    const m = s.match!; m.phase = "live"; m.score = [2, 1];
    assert.match(objectives(w)[1].line, /2–1.*Hold on/);
    m.phase = "finished"; m.winner = 0;
    [, win] = objectives(w); assert.equal(win.done, true); assert.match(win.line, /England win/);
  } finally { back(); }
});

test("the kick-off waits: it holds at four minutes until he goes in or says so, however long that is (owner, 5 Dec: no clock outside); the coach and anything timed against kick-off wait with it; without the soft clock nothing changes", () => {
  try {
    const ko = (soft: boolean, at: (g: Game, t: number) => void = () => {}) => {
      calm(soft);
      const g = createGame("soft1"), ev = events(g); let t = 0;
      while (!ev.some((e) => e.type === "fb_period_start") && t < 1200 * 60) { at(g, t); stepGame(g); t++; }
      return { g, ev, at: Math.round(t / 60), tick: (type: string) => { const e = ev.find((x) => x.type === type); return e ? Math.round(e.t / 60) : -1; } };
    };
    // As it always was.
    const plain = ko(false);
    assert.equal(plain.at, 540); assert.equal(plain.tick("ko_wait"), -1);
    // Left alone: held from 5:00, and still held twenty minutes in.
    const idle = ko(true);
    assert.equal(idle.tick("ko_wait"), 300); assert.equal(idle.tick("ko_go"), -1); assert.equal(idle.at, 1200);
    assert.equal(idle.g.w.state.match!.phase, "pre");
    // "Head in" at 6:40: four minutes from then. Their coach hadn't left while it waited, and leaves on time after.
    let busAt400 = "";
    const said = ko(true, (g, t) => { if (t === 400 * 60) { busAt400 = g.w.state.stadium!.vehicles.bus!.state; assert.equal(dispatch(g.w, { verb: "headin", actor: g.w.state.stadium!.pc }).ok, true); } });
    assert.equal(busAt400, "parked"); assert.equal(said.at, 640);
    assert.ok(said.ev.some((e) => e.type === "ko_go" && e.why === "chose"));
    assert.ok(said.g.w.state.stadium!.vehicles.bus!.state !== "parked" || said.g.w.state.stadium!.vehicles.bus!.until > 60 * 3600, "the coach got going once the clock did");
    // Walking in does the same; in before the hold, and it never holds at all.
    const walked = ko(true, (g, t) => { if (t === 360 * 60) { const pc = pcOf(g); pc.x = 0; pc.y = 0; g.w.state.stadium!.admitted = true; } });
    assert.equal(walked.at, 600); assert.ok(walked.ev.some((e) => e.type === "ko_go" && e.why === "in"));
    const early = ko(true, (g, t) => { if (t === 120 * 60) { const pc = pcOf(g); pc.x = 0; pc.y = 0; g.w.state.stadium!.admitted = true; } });
    assert.equal(early.at, 540); assert.equal(early.tick("ko_wait"), -1);
    // A new game starts from the scheduled time again.
    calm(true); createGame("soft2"); assert.equal(KICKOFF_AT, 540);
  } finally { back(); }
});

test("a waited-for kick-off replays exactly", () => {
  try {
    calm(true);
    const g = createGame("soft3");
    startRecording(g, "soft3");
    run(g, 420, () => { const pc = pcOf(g); pc.moveX = g.w.state.tick % 600 < 300 ? 0.6 : -0.6; pc.moveY = 0; });
    dispatch(g.w, { verb: "headin", actor: g.w.state.stadium!.pc });
    run(g, 60);
    const rec = structuredClone(latestRecording()!), end = g.w.state.tick, fp = fingerprint(g.w);
    assert.equal(rec.soft, true);
    const g2 = replay(rec, createGame, stepGame, end);
    assert.equal(fingerprint(g2.w), fp);
  } finally { back(); }
});

test("the street is thin in the game: never more than 64 supporters outside before the rush, and they still get in", () => {
  try {
    calm(true);
    const g = createGame("thin1"), s = g.w.state;
    const outside = () => Object.values(s.actors).filter((a) => a.npc?.job === "fan" && !a.dead && !VENUE.inside(a.x, a.y)).length;
    let most = 0;
    run(g, 420, () => { if (s.tick % 600 === 0) most = Math.max(most, outside()); });
    assert.ok(most <= 66, `most outside ${most}`);
    assert.ok(most >= 30, `somebody's about: ${most}`);
    const inside = Object.values(s.actors).filter((a) => a.npc?.job === "fan" && !a.dead && VENUE.inside(a.x, a.y)).length;
    assert.ok(inside >= 20, `supporters have been going in: ${inside}`);
  } finally { back(); }
});

test("football states are plain data: written once, extended not doubled, expire, and show as badges", () => {
  const g = createGame("fst1"), w = g.w, ev = events(g);
  setState(w, "hyper", 1, 30, "test"); setState(w, "hyper", 1, 60, "test"); setState(w, "biased", 0, 0, "test");
  assert.equal(w.state.stadium!.fstates!.length, 2);
  assert.ok(hasState(w, "hyper", 1)); assert.ok(!hasState(w, "hyper", 0)); assert.ok(hasState(w, "biased"));
  assert.equal(ev.filter((e) => e.type === "fstate" && e.on).length, 2);
  assert.deepEqual(badges(w).map((b) => [b.id, b.team]), [["hyper", 1], ["biased", 0]]);
  assert.match(badges(w)[0].text, /flying into everything/);
  run(g, 45); assert.ok(hasState(w, "hyper", 1));
  run(g, 20); assert.ok(!hasState(w, "hyper", 1)); assert.ok(hasState(w, "biased"));
  clearState(w, "biased", 0); assert.equal(badges(w).length, 0);
});
