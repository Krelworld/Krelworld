// Preparations: stadium/preparations.ts (the things in the dressing rooms, the kit room and the officials' room),
// the per-man states in fstates.ts, football/prep.ts.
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
import { appearance } from "../src/core/identity";
import { moveItem, spawnItem } from "../src/core/items";
import { areaAt, arrivalSpot, setPace, SOLID } from "../src/stadium/layout";
import { spawnStaff } from "../src/stadium/npc";
import { prepCurrent, prepFixtures, prepSlots, slotOf } from "../src/stadium/preparations";
import { belongsIn, coverBlown } from "../src/stadium/roles";
import { preparations } from "../src/stadium/missions";
import { findPath } from "../src/stadium/nav";
import { whatItDoes } from "../src/stadium/outcomes";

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

// ------------------------------------------------------------------ the rooms, in the game

const calm = <T>(f: () => T, kickoffAt = 540): T => { setPace({ kickoffAt, calm: true }); try { return f(); } finally { setPace({ kickoffAt: 330, calm: false }); } };
const run = (g: Game, seconds: number) => { for (let i = 0; i < seconds * 60; i++) stepGame(g); };
const opt = (g: Game, pc: Actor, re: RegExp) => options(g.w, pc, null).find((o: Option) => re.test(o.label));
const at = (pc: Actor, p: { x: number; y: number }) => { pc.x = p.x; pc.y = p.y; pc.moveX = pc.moveY = 0; pc.vx = pc.vy = 0; };
const ANY = /^(Pin |Play (them|ME)|Spring their boots|Issue the celebration|Complain about)/;
/** Stand at a thing and press what the main button offers for it. Returns what the line over the button said. */
function press(g: Game, kind: string, team: TeamIdx, re: RegExp): string {
  const w = g.w, pc = w.state.actors[w.state.stadium!.pc];
  at(pc, slotOf(kind, team).stand);
  const o = opt(g, pc, re);
  assert.ok(o?.action, `at ${kind}/${team}: ${options(w, pc, null).map((x) => x.label).join(" | ")}`);
  const said = whatItDoes(w, pc, o!);
  dispatch(w, o!.action!);
  return said;
}
function start(seed: string) {
  const g = createGame(seed), w = g.w, s = w.state, st = s.stadium!, pc = s.actors[st.pc], ev: any[] = [];
  w.bus.on((e) => ev.push(e));
  run(g, 0.5);
  return { g, w, s, st, pc, ev, m: s.match! };
}
const kickOff = (g: Game, until: () => boolean, max = 60 * 2400) => { g.w.state.stadium!.flags.koGo = g.w.state.tick; for (let i = 0; i < max && !until(); i++) stepGame(g); };

test("every thing is in its room, stands clear, and can be walked to; the plaza where the works stood is open", () => calm(() => {
  createGame("rooms-clear");
  const fx = prepFixtures();
  assert.deepEqual(fx.map((f) => `${f.source}:${f.room}`).sort(), ["board:dress_away", "board:dress_home", "rack:kitroom", "rack:kitroom", "tape:dress_away", "tape:dress_home", "telex:ref_room"]);
  const own = (q: { x: number; y: number; w: number; h: number }) => fx.some((f) => f.y0 !== undefined && q.x >= f.x - f.w / 2 - 0.01 && q.x + q.w <= f.x + f.w / 2 + 0.01 && q.y >= f.y0 - 0.01 && q.y + q.h <= f.y1! + 0.01);
  const hits = (r: { x0: number; y0: number; x1: number; y1: number }) => SOLID.filter((q) => !own(q) && q.x < r.x1 && q.x + q.w > r.x0 && q.y < r.y1 && q.y + q.h > r.y0);
  for (const f of fx) if (f.y0 !== undefined) assert.deepEqual(hits({ x0: f.x - f.w / 2, x1: f.x + f.w / 2, y0: f.y0, y1: f.y1! }), [], `${f.source} in ${f.room} overlaps something`);
  const from = arrivalSpot();
  for (const q of prepSlots()) {
    const p = q.stand;
    assert.equal(areaAt(p.x, p.y).id, q.room, `${q.kind}/${q.team} is stood at in ${q.room}`);
    assert.deepEqual(SOLID.filter((b) => b.x < p.x + 0.3 && b.x + b.w > p.x - 0.3 && b.y < p.y + 0.3 && b.y + b.h > p.y - 0.3), [], `${q.kind}/${q.team}: ${p.x},${p.y} is in something`);
    assert.ok(findPath(from.x, from.y, p.x, p.y).length > 0, `a way to ${q.kind}/${q.team}`);
  }
  // Open ground again north of the pub: the same plaza as beside it, and nothing as tall as a building.
  assert.equal(areaAt(-37, 51).id, areaAt(-45, 51).id);
  assert.deepEqual(SOLID.filter((b) => b.x < -31 && b.x + b.w > -42.5 && b.y < 55.3 && b.y + b.h > 46.3 && (b.h3 ?? 0) > 3.5), []);
}));

test("each thing can only be set off in its room, says what it does to whom, and is that room's team's; in force at kick-off", () => calm(() => {
  const { g, w, s, st, pc, ev, m } = start("rooms");
  // Out on the street, and in a room that isn't one of them: nothing on offer.
  assert.equal(opt(g, pc, ANY), undefined);
  at(pc, { x: 34, y: -55 });
  assert.equal(opt(g, pc, ANY), undefined, "nothing in the security office");
  // The away dressing room: the board says who and when before he presses.
  at(pc, slotOf("bus", 1).stand);
  const o = opt(g, pc, /^Pin PARK THE BUS$/);
  assert.ok(o?.action, options(w, pc, null).map((x) => x.label).join(" | "));
  assert.match(whatItDoes(w, pc, o!), /^Portugal\. They stand in their own box and never leave it\. From kick-off, for the first half\.$/);
  dispatch(w, o!.action!);
  assert.equal(count(ev, "prep_sent"), 1);
  assert.equal(ev.find((e) => e.type === "prep_sent").first, true);
  assert.equal(count(ev, "prep_landed"), 1, "it is in the room: landed at once");
  assert.equal(count(ev, "scheme_play"), 0, "no tube, no cut-away");
  // Before kick-off it goes into force at once (from the start), for every man of that room's side.
  const on = ev.find((e) => e.type === "prep_on");
  assert.ok(on && on.team === 1 && on.ids.length >= 10 && on.ids.every((id: string) => s.actors[id].fb!.team === 1));
  // It is up: the button for it has gone, its neighbours are still on offer.
  assert.equal(opt(g, pc, /^Pin PARK THE BUS$/), undefined);
  assert.deepEqual(prepCurrent(w, "board", 1)?.kind, "bus");
  at(pc, slotOf("attack", 1).stand);
  assert.ok(opt(g, pc, /^Pin ALL OUT ATTACK$/));
  // The same card in England's room is England's.
  at(pc, slotOf("bus", 0).stand);
  assert.match(whatItDoes(w, pc, opt(g, pc, /^Pin PARK THE BUS$/)!), /^England\. /);
  // The pause menu: one entry, called Preparations.
  run(g, 0.5);
  const p = preparations(w).find((x) => x.id === "prep");
  assert.ok(p, "in the summary");
  assert.equal(p!.title, "Preparations");
  assert.ok(p!.what.startsWith("PARK THE BUS → Portugal: "), p!.what);
  assert.equal(p!.state, "ready");
  // A tape for England, springs and the programme off the visitors' rack, a complaint about the visitors.
  assert.match(press(g, "kill", 0, /^Play them KILL$/), /^England\. Kill: /);
  assert.match(press(g, "springs", 1, /^Spring their boots$/), /^Portugal\. Springs in their boots/);
  press(g, "party", 1, /^Issue the celebration programme$/);
  at(pc, slotOf("var", 1).stand);
  assert.equal(opt(g, pc, /^Complain about England$/), undefined, "the other key is the other side's");
  assert.match(press(g, "var", 1, /^Complain about the visitors$/), /^Portugal\. VAR reviews every goal they score.* From now\.$/);
  assert.deepEqual((st.vstates ?? []).map((x) => x.team), [1]);
  assert.equal(count(ev, "prep_sent"), 5);
  assert.equal(ev.filter((e) => e.type === "prep_sent" && e.first).length, 1, "the day's first is said once");
  // At kick-off and in play: in the match's numbers, each side its own.
  kickOff(g, () => m.phase === "live" && !!m.mods?.team[1].men, 60 * 900);
  assert.equal(m.phase, "live");
  const men1 = Object.values(m.mods!.team[1].men!), men0 = Object.values(m.mods!.team[0].men!);
  assert.ok(men1.length >= 10 && men1.every((x) => x.spring && x.party && x.shape === "bus" && !x.talk), JSON.stringify(men1[0]));
  assert.ok(men0.length >= 10 && men0.every((x) => x.talk === "kill" && !x.spring && !x.shape), JSON.stringify(men0[0]));
  assert.deepEqual(m.mods!.var?.map((x) => x.team), [1]);
  // (The commentators notice one at a time, twenty seconds apart.)
  run(g, 25);
  assert.ok(count(ev, "prep_seen") >= 2);
}));

test("a later one from the same thing replaces the earlier; once the match is on it waits for the break, VAR does not", () => calm(() => {
  const { g, w, st, ev, m } = start("replace");
  press(g, "attack", 1, /^Pin ALL OUT ATTACK$/);
  press(g, "bus", 1, /^Pin PARK THE BUS$/);
  assert.deepEqual((st.mstates ?? []).filter((x) => x.id === "shape").map((x) => `${x.team}:${x.kind}`), ["1:bus"]);
  assert.deepEqual(st.prep!.done.map((q) => `${q.source}:${q.team}:${q.kind}`), ["board:1:bus"]);
  // England's board is a different board.
  press(g, "attack", 0, /^Pin ALL OUT ATTACK$/);
  assert.deepEqual((st.mstates ?? []).filter((x) => x.id === "shape").map((x) => `${x.team}:${x.kind}`).sort(), ["0:attack", "1:bus"]);
  kickOff(g, () => m.phase === "live", 60 * 900);
  run(g, 2);
  // In play: pinned up, but not in force till the break; a second one takes the first one's place.
  const before = count(ev, "prep_on");
  press(g, "keeper", 1, /^Pin MARK THEIR KEEPER$/);
  assert.deepEqual(prepCurrent(w, "board", 1), { kind: "keeper", state: "waiting", t0: w.state.tick });
  press(g, "polite", 1, /^Play them MANNERS$/);
  press(g, "drill", 1, /^Play them DISCIPLINE$/);
  assert.deepEqual(st.prep!.waiting.map((q) => `${q.source}:${q.kind}`), ["board:keeper", "tape:drill"]);
  assert.equal(count(ev, "prep_on"), before);
  assert.ok(Object.values(m.mods!.team[1].men!).every((x) => x.shape === "bus" && !x.talk), "the first half is still the bus");
  // VAR is in force the moment it is filed.
  press(g, "var", 0, /^Complain about England$/);
  assert.equal(count(ev, "prep_on"), before + 1);
  run(g, 1);
  assert.deepEqual(m.mods!.var?.map((x) => x.team), [0]);
  // At the break the two that were waiting go in, for the second half.
  for (let i = 0; i < 60 * 2400 && !(m.period === 2 && m.phase === "live"); i++) stepGame(g);
  run(g, 1);
  assert.equal(st.prep!.waiting.length, 0);
  const men1 = Object.values(m.mods!.team[1].men!);
  assert.ok(men1.length >= 9 && men1.every((x) => x.shape === "keeper" && x.talk === "drill"), JSON.stringify(men1[0]));
  // England's first-half formation is over: their board is clear again.
  assert.equal(prepCurrent(w, "board", 0), null);
  assert.ok(!m.mods!.team[0].men || Object.values(m.mods!.team[0].men).every((x) => !x.shape));
}));

test("a team talk lasts the half; springs last the match", () => calm(() => {
  const { g, m } = start("halves");
  press(g, "polite", 1, /^Play them MANNERS$/);
  press(g, "springs", 1, /^Spring their boots$/);
  kickOff(g, () => m.period === 2 && m.phase === "live");
  run(g, 1);
  assert.equal(m.period, 2);
  const men = m.mods?.team[1].men ?? {};
  assert.ok(Object.values(men).length > 0 && Object.values(men).every((x) => x.spring && !x.talk), `springs still on, manners gone: ${JSON.stringify(Object.values(men).slice(0, 2))}`);
}));

test("who belongs in which room is the role table's; seen at it by somebody who works there, it is an incident and his cover is blown", () => calm(() => {
  const { g, w, s, st, pc } = start("seen");
  // Nobody about: it is logged, nobody saw.
  press(g, "springs", 1, /^Spring their boots$/);
  assert.deepEqual(st.incidents.filter((x) => /tampering/.test(x.what)).map((x) => x.seenBy), [0]);
  // The table: the kit of either side for the dressing rooms and the kit room; the referee's for the officials' room;
  // a copper, a chef or the lion for the kit room only; a steward's vest for none of them.
  assert.ok(belongsIn("footballer", "dress_home") && belongsIn("footballer", "dress_away") && belongsIn("footballer", "kitroom") && !belongsIn("footballer", "ref_room"));
  assert.ok(belongsIn("referee", "ref_room") && !belongsIn("referee", "dress_away") && !belongsIn("referee", "kitroom"));
  assert.ok(belongsIn("police", "kitroom") && belongsIn("catering", "kitroom") && belongsIn("mascot", "kitroom") && !belongsIn("police", "dress_away") && !belongsIn("police", "ref_room"));
  assert.ok(["kitroom", "dress_home", "dress_away", "ref_room"].every((r) => !belongsIn("steward", r) && !belongsIn("cleaner", r) && !belongsIn("fan", r)));
  // Dressed as a copper in the kit room, a steward stood beside him sees him give out the programme.
  for (const id of Object.values(pc.worn)) if (id) moveItem(s, id, { k: "gone" });
  spawnItem(s, "police_uniform", { k: "worn", a: pc.id, slot: "outer" });
  assert.equal(appearance(s, pc).role, "police");
  const sl = slotOf("party", 1);
  at(pc, sl.stand);
  const stw = spawnStaff(w, "patrol", "steward", "Steward", sl.stand.x + 1.5, sl.stand.y + 1.5);
  stw.facing = Math.atan2(pc.y - stw.y, pc.x - stw.x);
  assert.ok(!coverBlown(w, pc));
  press(g, "party", 1, /^Issue the celebration programme$/);
  const inc = st.incidents.filter((x) => /tampering with a team's kit/.test(x.what));
  assert.ok(inc.length === 1 && inc[0].seenBy >= 1, JSON.stringify(inc));
  assert.ok(coverBlown(w, pc), "the uniform is blown");
}));

// (3 Dec, the owner on the audit: "make single preparations slightly less OP". ALL OUT ATTACK alone won England 26 in 30.)
test("ALL OUT ATTACK says it lasts until it costs them a goal, and their manager tears it down when it does", () => calm(() => {
  const { g, w, m, ev } = start("attack-cost");
  assert.match(press(g, "attack", 1, /^Pin ALL OUT ATTACK$/), /until it costs them a goal/);
  kickOff(g, () => m.phase === "live" && m.clock > 2);
  const shaped = () => Object.values(m.mods?.team[1].men ?? {}).filter((x) => x.shape === "attack").length;
  assert.ok(shaped() >= 9, `they are all up front (${shaped()})`);
  assert.equal(prepCurrent(w, "board", 1)?.kind, "attack");
  // A goal for them changes nothing; one against them ends it.
  w.bus.emit({ type: "fb_goal", t: w.state.tick, team: 1, by: m.teams[1].squad[9] });
  run(g, 1);
  assert.ok(shaped() >= 9, "their own goal leaves it up");
  w.bus.emit({ type: "fb_goal", t: w.state.tick, team: 0, by: m.teams[0].squad[9] });
  run(g, 1);
  assert.equal(shaped(), 0, "the sheet is off the board");
  assert.equal(prepCurrent(w, "board", 1), null);
  assert.equal(ev.filter((e) => e.type === "prep_off" && e.kind === "attack" && e.team === 1).length, 1);
}));
