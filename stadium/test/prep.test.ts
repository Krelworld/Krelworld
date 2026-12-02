// The Preparation Centre (WP7): stadium/prepcentre.ts, the per-man states in fstates.ts, football/prep.ts.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Actor } from "../src/core/types";
import { dispatch } from "../src/core/verbs";
import { createWorld, stepWorld, type World } from "../src/core/world";
import { secondBall, setMods } from "../src/football/api";
import { HL } from "../src/football/config";
import { createMatch, TEAMS } from "../src/football/setup";
import type { ManMods, MatchMods, MatchState, TeamIdx, TeamMods } from "../src/football/types";
import { dirOf, playing } from "../src/football/util";
import { options, type Option } from "../src/stadium/context";
import { createGame, stepGame, type Game } from "../src/stadium/game";
import { arrivalSpot, setPace, SOLID } from "../src/stadium/layout";
import { preparations } from "../src/stadium/missions";
import { findPath } from "../src/stadium/nav";
import { whatItDoes } from "../src/stadium/outcomes";
import { plateLabel, prepSpots } from "../src/stadium/prepcentre";

// ------------------------------------------------------------------ the football on its own

const blank = (): TeamMods => ({ hyper: 0, slow: 0, lost: 0, ragged: 0, keen: 0, swarm: 0, feed: 0, clumsy: [], shun: null });
function match(seed: string, half = 240) {
  const w = createWorld(seed);
  const m = createMatch(w, TEAMS.ENG, TEAMS.POR, { halfSeconds: half, halfTimeSeconds: 1, knockout: true });
  const ev: any[] = [];
  w.bus.on((e) => ev.push(e));
  return { w, m, ev };
}
const until = (w: World, f: () => boolean, max = 60 * 60 * 30) => { for (let i = 0; i < max && !f(); i++) stepWorld(w); return f(); };
/** Write men mods for a side (as the stadium's states would), and VAR. */
function give(w: World, m: MatchState, team: TeamIdx, f: (a: Actor) => ManMods | null, varOn = false) {
  const mods: MatchMods = m.mods ?? { team: [blank(), blank()], lawless: 0, card: [0, 0], see: [1, 1] };
  const men: Record<string, ManMods> = {};
  for (const a of playing(w.state, m, team)) { const mm = f(a); if (mm) men[a.id] = mm; }
  mods.team[team].men = men;
  if (varOn) mods.var = [{ team, ids: null }];
  setMods(w, mods);
}
const count = (ev: any[], type: string) => ev.filter((e) => e.type === type).length;

test("springs: they go up, they come down, sometimes on their faces, and headers are theirs", () => {
  const { w, m, ev } = match("springs");
  until(w, () => m.phase === "live");
  give(w, m, 1, () => ({ spring: true }));
  until(w, () => m.phase === "finished");
  assert.ok(count(ev, "fb_spring_leap") >= 5, `leaps ${count(ev, "fb_spring_leap")}`);
  assert.ok(count(ev, "fb_spring_fall") >= 1);
  assert.ok(count(ev, "fb_spring_header") >= 1);
  // Nobody stays in the air.
  for (const t of m.teams) for (const id of t.squad) { const l = w.state.actors[id].fb!.leap; assert.ok(!l || l.until <= w.state.tick + 300); }
});

test("the printed shapes are where they say", () => {
  const depth: Record<string, number> = {};
  for (const shape of ["none", "attack", "bus", "keeper"] as const) {
    const { w, m } = match("shape");
    until(w, () => m.phase === "live");
    if (shape !== "none") give(w, m, 1, (a) => (a.fb!.role === "GK" ? null : { shape }));
    let n = 0, sum = 0, ring = 0;
    for (let i = 0; i < 60 * 60; i++) {
      stepWorld(w);
      if (i % 30 || m.phase !== "live") continue;
      // (ALL OUT ATTACK comes back when the ball is in its own third: that's measured elsewhere.)
      if (m.ball.x * dirOf(m, 1) < -HL + 20) continue;
      const dir = dirOf(m, 1), gk = playing(w.state, m, 0).find((a) => a.fb!.role === "GK")!;
      for (const a of playing(w.state, m, 1)) if (a.fb!.role !== "GK") { n++; sum += a.x * dir; if (Math.hypot(a.x - gk.x, a.y - gk.y) < 5) ring++; }
    }
    const mean = sum / n;
    depth[shape] = mean;
    if (shape === "attack") assert.ok(mean > depth.none + 8, `attack: mean depth ${mean.toFixed(1)} against ${depth.none.toFixed(1)} untouched`);
    if (shape === "bus") assert.ok(mean < -HL + 16, `bus: mean depth ${mean.toFixed(1)}`);
    if (shape === "keeper") assert.ok(ring / n > 0.3, `keeper: ${(ring / n).toFixed(2)} of the time round him`);
  }
});

test("celebrations: they stop to celebrate passes and nothing, and pile on", () => {
  const { w, m, ev } = match("party");
  until(w, () => m.phase === "live");
  give(w, m, 1, () => ({ party: true }));
  until(w, () => m.phase === "finished");
  const c = ev.filter((e) => e.type === "fb_celebrate");
  assert.ok(c.length >= 10, `celebrations ${c.length}`);
  assert.ok(c.some((e) => e.why === "pass") && c.some((e) => e.why === "nothing"));
  assert.ok(c.some((e) => e.kind === "pile"), "a pile");
});

test("springs and celebrations on one man: INTO THE CROWD, and back", () => {
  const { w, m, ev } = match("orbit");
  until(w, () => m.phase === "live");
  give(w, m, 1, () => ({ spring: true, party: true }));
  assert.ok(until(w, () => count(ev, "fb_orbit_back") > 0, 60 * 60 * 12), "one went over the boards and came back");
  const o = ev.find((e) => e.type === "fb_orbit"), b = ev.find((e) => e.type === "fb_orbit_back" && e.by === o.by);
  assert.ok(b && b.t - o.t > 60 * 30, "out for a good while");
});

test("the team talks change how they play", () => {
  const base = match("talk"), polite = match("talk"), team = match("talk"), me = match("talk");
  for (const r of [base, polite, team, me]) until(r.w, () => r.m.phase === "live");
  give(polite.w, polite.m, 1, () => ({ talk: "polite" }));
  give(team.w, team.m, 1, () => ({ talk: "team" }));
  give(me.w, me.m, 1, () => ({ talk: "me" }));
  for (const r of [base, polite, team, me]) until(r.w, () => r.m.phase === "finished");
  assert.ok(count(polite.ev, "fb_polite") >= 5, "manners shown");
  assert.ok(polite.m.stats[1].fouls < base.m.stats[1].fouls, `manners: fewer fouls (${polite.m.stats[1].fouls} v ${base.m.stats[1].fouls})`);
  assert.ok(team.m.stats[1].shots < base.m.stats[1].shots, `teamwork: fewer shots (${team.m.stats[1].shots} v ${base.m.stats[1].shots})`);
  assert.ok(me.m.stats[1].passes < base.m.stats[1].passes * 0.85, `me me me: fewer passes (${me.m.stats[1].passes} v ${base.m.stats[1].passes})`);
});

test("VAR: goals by the side it watches are held, checked, and stand or go; the score follows", () => {
  let given = 0, off = 0;
  for (let k = 0; k < 6 && (given === 0 || off === 0); k++) {
    const { w, m, ev } = match(`var${k}`);
    until(w, () => m.phase === "live");
    give(w, m, 0, () => null, false);
    give(w, m, 1, () => null, true);
    m.mods!.var = [{ team: 0, ids: null }, { team: 1, ids: null }];
    until(w, () => m.phase === "finished");
    for (const s of ev.filter((e) => e.type === "fb_var_start" && e.what === "goal")) {
      const end = ev.find((e) => e.type === "fb_var_end" && e.t > s.t && !e.pen);
      assert.ok(end, "every review ends");
      assert.ok(end.t - s.t >= 60 * 17, "and takes a while");
      if (end.given) given++; else off++;
    }
    // Only given goals are on the board.
    assert.equal(m.score[0] + m.score[1], count(ev, "fb_goal"));
    assert.equal(m.review, undefined);
  }
  assert.ok(given > 0 && off > 0, `given ${given}, struck off ${off}`);
});

test("VAR and a decoy: gridlock till the break, then it rules on the lot", () => {
  const { w, m, ev } = match("gridlock");
  until(w, () => m.phase === "live");
  give(w, m, 1, () => null, true);
  const d1 = dirOf(m, 1);
  // A decoy ball rolled into England's net by the visitors.
  assert.ok(secondBall(w, "decoy", 1, d1 * (HL - 6), 0));
  const sec = m.second!;
  sec.vx = d1 * 9; sec.vy = 0;
  assert.ok(until(w, () => count(ev, "fb_var_gridlock") > 0, 60 * 20), "gridlock");
  assert.ok(m.gridlock);
  // A goal by anybody now is not given.
  const before = [...m.score];
  until(w, () => count(ev, "fb_goal_pending") > 0 || m.phase === "break", 60 * 60 * 10);
  assert.deepEqual(m.score.slice(), before);
  until(w, () => m.phase === "break" || m.phase === "finished");
  assert.equal(m.gridlock, undefined, "over at the break");
  assert.equal(count(ev, "fb_var_gridlock_end"), 1);
});

test("celebrations and a decoy goal: THE ROUTINE, keeper and all", () => {
  const { w, m, ev } = match("routine");
  until(w, () => m.phase === "live");
  give(w, m, 1, () => ({ party: true }));
  const d1 = dirOf(m, 1);
  assert.ok(secondBall(w, "decoy", 1, d1 * (HL - 6), 0));
  m.second!.vx = d1 * 9; m.second!.vy = 0;
  assert.ok(until(w, () => count(ev, "fb_routine") > 0, 60 * 20), "the routine");
  for (let i = 0; i < 60 * 8; i++) stepWorld(w);
  const gk = playing(w.state, m, 1).find((a) => a.fb!.role === "GK")!;
  assert.equal(gk.fb!.partyKind, "routine");
  assert.ok(Math.abs(gk.x - dirOf(m, 1) * HL) > 20 || Math.abs(gk.y) > 14, "their keeper has left his goal");
});

test("springs and the bus: THE TRAMPOLINE", () => {
  let n = 0;
  for (let k = 0; k < 4 && !n; k++) {
    const { w, m, ev } = match(`tramp${k}`);
    until(w, () => m.phase === "live");
    give(w, m, 1, (a) => (a.fb!.role === "GK" ? null : { spring: true, shape: "bus" }));
    until(w, () => m.period >= 2);
    n = count(ev, "fb_trampoline");
  }
  assert.ok(n > 0, "shots blocked by men going up");
});

// ------------------------------------------------------------------ the centre, in the game

const calm = <T>(f: () => T, kickoffAt = 540): T => { setPace({ kickoffAt, calm: true }); try { return f(); } finally { setPace({ kickoffAt: 330, calm: false }); } };
const run = (g: Game, seconds: number) => { for (let i = 0; i < seconds * 60; i++) stepGame(g); };
const opt = (g: Game, pc: Actor, re: RegExp) => options(g.w, pc, null).find((o: Option) => re.test(o.label));
const at = (pc: Actor, p: { x: number; y: number }) => { pc.x = p.x; pc.y = p.y; pc.moveX = pc.moveY = 0; pc.vx = pc.vy = 0; };

test("the centre stands clear, and every window and the dial can be walked to", () => calm(() => {
  createGame("centre-clear");
  const sp = prepSpots();
  const inside = (q: { x: number; y: number; w: number; h: number }) => sp.machines.some((mc) => q.x >= mc.x0 - 0.01 && q.x + q.w <= mc.x1 + 0.01 && q.y >= mc.y0 - 0.01 && q.y + q.h <= mc.y1 + 0.01);
  const hits = (r: { x0: number; y0: number; x1: number; y1: number }) => SOLID.filter((q) => !inside(q) && q.x < r.x1 && q.x + q.w > r.x0 && q.y < r.y1 && q.y + q.h > r.y0);
  for (const mc of sp.machines) assert.deepEqual(hits({ x0: mc.x0, x1: mc.x1, y0: mc.y0, y1: mc.y1 }), [], `${mc.id} overlaps something`);
  const from = arrivalSpot();
  for (const p of [...sp.machines.flatMap((mc) => mc.windows.map((wd) => wd.stand)), sp.dial.stand]) {
    assert.deepEqual(hits({ x0: p.x - 0.35, x1: p.x + 0.35, y0: p.y - 0.35, y1: p.y + 0.35 }).filter((q) => !(Math.abs(q.x + q.w / 2 - sp.dial.x) < 0.3 && Math.abs(q.y + q.h / 2 - sp.dial.y - 0.1) < 0.4)), [], `${p.x},${p.y} is in something`);
    assert.ok(findPath(from.x, from.y, p.x, p.y).length > 0, `a way to ${p.x},${p.y}`);
  }
}));

test("at each window the button says what it does to whom; the dial turns; it lands at kick-off", () => calm(() => {
  const g = createGame("centre"), w = g.w, s = w.state, st = s.stadium!, pc = s.actors[st.pc], sp = prepSpots();
  const ev: any[] = [];
  w.bus.on((e) => ev.push(e));
  run(g, 0.5);
  const win = (kind: string) => sp.machines.flatMap((mc) => mc.windows).find((wd) => wd.kind === kind)!;
  // The dial: Portugal's defence.
  at(pc, sp.dial.stand);
  const turn = opt(g, pc, /^Turn the dial$/);
  assert.ok(turn?.action);
  assert.match(whatItDoes(w, pc, turn!), /Points it at Portugal's defence/);
  dispatch(w, turn!.action!);
  assert.equal(st.prep!.dial, 1);
  // Springs for Portugal's defence.
  at(pc, win("springs").stand);
  const o = opt(g, pc, /^Spring the boots$/);
  assert.ok(o?.action, `options: ${options(w, pc, null).map((x) => x.label).join(" | ")}`);
  assert.match(whatItDoes(w, pc, o!), /^Portugal's defence\. Springs in their boots.*From kick-off\.$/);
  dispatch(w, o!.action!);
  assert.equal(count(ev, "prep_sent"), 1);
  assert.equal(count(ev, "scheme_play"), 1, "the first time: the cut-away");
  // Busy: one at a time.
  dispatch(w, o!.action!);
  assert.equal(st.prep!.tube.length, 1);
  run(g, 8);
  assert.equal(count(ev, "prep_landed"), 1);
  // Before kick-off it goes into force at once (from the start).
  assert.equal(count(ev, "prep_on"), 1);
  const on = ev.find((e) => e.type === "prep_on");
  assert.ok(on.ids.length >= 3 && on.ids.every((id: string) => s.actors[id].fb!.role === "DEF" && s.actors[id].fb!.team === 1));
  // The pause menu says so.
  const p = preparations(w).find((x) => x.id === "prep");
  assert.ok(p, "in the summary");
  assert.ok(p!.what.startsWith(`SPRINGS → ${plateLabel(w, 1)}: `), p!.what);
  assert.equal(p!.state, "ready");
  // A team talk for England's attack (five more turns of the dial).
  at(pc, sp.dial.stand);
  for (let i = 0; i < 7; i++) dispatch(w, opt(g, pc, /^Turn the dial$/)!.action!);
  assert.equal(plateLabel(w, st.prep!.dial), "England's attack");
  at(pc, win("kill").stand);
  dispatch(w, opt(g, pc, /^Play KILL$/)!.action!);
  run(g, 7);
  // At kick-off and in play: both in the match's numbers, and the commentators told once each.
  st.flags.koGo = s.tick;
  const m = s.match!;
  for (let i = 0; i < 60 * 900 && !(m.phase === "live" && m.mods?.team[1].men); i++) stepGame(g);
  assert.equal(m.phase, "live");
  const men1 = m.mods!.team[1].men!, men0 = m.mods!.team[0].men!;
  assert.ok(Object.values(men1).every((x) => x.spring) && Object.keys(men1).length === on.ids.length);
  assert.ok(Object.values(men0).every((x) => x.talk === "kill") && Object.keys(men0).every((id) => s.actors[id].fb!.role === "FWD"));
  // (Noticed one at a time, twenty seconds apart.)
  run(g, 25);
  const seen = ev.filter((e) => e.type === "prep_seen");
  assert.deepEqual(seen.map((e) => `${e.machine}:${e.kind}:${e.team}`).sort(), ["springs:springs:1", "talk:kill:0"]);
}));

test("a team talk lasts the half; springs last the match", () => calm(() => {
  const g = createGame("halves"), w = g.w, s = w.state, st = s.stadium!, pc = s.actors[st.pc], sp = prepSpots();
  run(g, 0.5);
  const win = (kind: string) => sp.machines.flatMap((mc) => mc.windows).find((wd) => wd.kind === kind)!;
  at(pc, win("polite").stand); dispatch(w, opt(g, pc, /^Play MANNERS$/)!.action!);
  at(pc, win("springs").stand); dispatch(w, opt(g, pc, /^Spring the boots$/)!.action!);
  run(g, 9);
  st.flags.koGo = s.tick;
  const m = s.match!;
  for (let i = 0; i < 60 * 2000 && !(m.period === 2 && m.phase === "live"); i++) stepGame(g);
  run(g, 1);
  assert.equal(m.period, 2);
  const men = m.mods?.team[1].men ?? {};
  assert.ok(Object.values(men).length > 0 && Object.values(men).every((x) => x.spring && !x.talk), `springs still on, manners gone: ${JSON.stringify(Object.values(men).slice(0, 2))}`);
}));
