// The broadcast camera's director (view/broadcast.ts). Owner, 4 Dec: the cut-aways were "spazzy", and the captions
// should name the players. One incident is one sequence: the run-up, the blow, the hold on the two men, and what the
// same men do next all carry one shot on; the way back to the ball goes through a middle width; and the ordinary
// picture stays a while before anything but a goal takes it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnItem } from "../src/core/items";
import { createGame, stepGame } from "../src/stadium/game";
import { setPace } from "../src/stadium/layout";
import { Broadcast } from "../src/view/broadcast";

function setup(seed = "cam-a") {
  setPace({ kickoffAt: 60, calm: true });
  const g = createGame(seed), w = g.w, s = w.state, m = s.match!;
  for (let i = 0; i < 200 * 60 && m.phase === "pre"; i++) stepGame(g);
  const eng = m.teams[0].squad.map((id) => s.actors[id]).filter((a) => a.fb?.status === "playing" && a.fb.role !== "GK");
  const opp = m.teams[1].squad.map((id) => s.actors[id]).filter((a) => a.fb?.status === "playing" && a.fb.role !== "GK");
  const b = new Broadcast();
  // (A cut is the flag being up after a frame; a run of frames a twentieth of a second apart.)
  let now = 100000, cuts = 0;
  const run = (ms: number) => { const shots = []; for (const end = now + ms; now < end; now += 50) { const sh = b.frame(w, now, true); if (b.takeCut()) cuts++; shots.push(sh); } return shots; };
  const hear = (e: any, speed = 1) => b.hear({ t: s.tick, ...e }, w, now, speed, true);
  const sur = (a: { name: string }) => a.name.split(" ").pop()!.toUpperCase();
  return { g, w, s, m, eng, opp, b, run, hear, sur, cuts: () => cuts, now: () => now };
}

test("a knifeman: followed from the moment he sets off, the stabbing is the same shot, held on the two of them, and named", () => {
  const { s, eng, opp, b, run, hear, sur, cuts } = setup();
  const a = eng[3], v = opp[2];
  a.hand = spawnItem(s, "knife", { k: "hand", a: a.id }).id;
  a.x = 0; a.y = 0; v.x = 9; v.y = 0;
  a.fb!.assault = { on: v.id, until: s.tick + 360 };
  hear({ type: "fb_rage", by: a.id, on: v.id, team: 0, official: false });
  const r = run(1500);
  assert.ok(r[0] && r[0].x > 0 && r[0].x < 9, "on the runner, leading towards his man");
  assert.equal(b.caption, "", "no caption on the run-up");
  assert.ok(b.slow, "the speed comes down for it");
  assert.equal(cuts(), 1, "one cut, to the run-up");
  // He gets there.
  a.x = 8.2; a.fb!.assault = undefined;
  hear({ type: "fb_assault", by: a.id, on: v.id, kind: "stab", team: 0, x: v.x, y: v.y, official: false, fatal: true });
  hear({ type: "fb_stabbed", by: a.id, on: v.id, team: 0, x: v.x, y: v.y, stays: false, how: "throat" });
  assert.equal(b.caption, `${sur(a)} CUTS ${sur(v)}'S THROAT`);
  // Held five seconds at least, and he walks off meanwhile: the shot stays on the body.
  const h = run(5000);
  assert.equal(cuts(), 1, "the blow is not another cut");
  assert.ok(h.every((x) => x && x.out === undefined), "held five seconds");
  a.x = 30;
  const h2 = run(100);
  assert.ok(h2[0] && Math.abs(h2[0].x - v.x) < 0.01, "on the body once he has gone");
  // VAR's look at it carries the same shot on; so does its verdict.
  a.x = 10;
  hear({ type: "fb_var_start", team: 0, by: a.id, on: v.id, what: "conduct", x: v.x, y: v.y });
  assert.equal(b.caption, "", "VAR's own strip is the writing");
  assert.ok(!b.slow, "his speed again for the review");
  assert.ok(run(9000).every((x) => x && x.out === undefined), "on it for the whole look");
  hear({ type: "fb_var_end", team: 0, by: a.id, on: v.id, given: false, conduct: true, reason: "the laws do not mention it" });
  run(3400);
  assert.equal(cuts(), 1, "still one cut");
  // And back to the ball: a pull back, then the ball's picture widening out.
  const out = run(2500);
  const pull = out.filter((x) => x && x.out === undefined), settle = out.filter((x) => x && x.out !== undefined);
  assert.ok(pull.length > 5 && pull[pull.length - 1]!.span > pull[0]!.span, "pulls back first");
  assert.ok(settle.length > 10 && settle[0]!.span >= 20, "then the ball at a middle width");
  assert.equal(out[out.length - 1], null, "and the ordinary picture");
  assert.deepEqual(b.shown.filter((x) => !x.more).map((x) => x.key), ["rage_blade"]);
});

test("a punch and then the boot on his head are one shot; so is the card for it", () => {
  const { eng, opp, b, run, hear, sur, cuts } = setup("cam-b");
  const a = eng[1], v = opp[4];
  a.x = -10; a.y = 5; v.x = -9; v.y = 5;
  hear({ type: "fb_assault", by: a.id, on: v.id, kind: "punch", team: 0, x: v.x, y: v.y, official: false, fatal: false });
  assert.equal(b.caption, `${sur(a)} PUNCHES ${sur(v)}`);
  run(1700);
  hear({ type: "fb_headstamp", by: a.id, on: v.id, team: 0, n: 0, final: false, x: v.x, y: v.y });
  assert.equal(b.caption, `${sur(a)} STAMPS ON ${sur(v)}'S HEAD`);
  run(600); hear({ type: "fb_headstamp", by: a.id, on: v.id, team: 0, n: 1, final: false, x: v.x, y: v.y });
  run(600); hear({ type: "fb_headstamp", by: a.id, on: v.id, team: 0, n: 2, final: true, x: v.x, y: v.y });
  assert.ok(run(3500).every((x) => x && x.out === undefined), "held after the last of it");
  assert.equal(cuts(), 1, "one cut for all of it");
  hear({ type: "fb_foul", by: a.id, on: v.id, team: 0, card: "red", penalty: false, phantom: false });
  assert.equal(b.caption, `RED CARD · ${sur(a)}`);
  run(1000);
  assert.equal(cuts(), 1, "and the card is the same shot");
});

test("the ordinary picture stays six seconds between incidents; a goal takes it at once; a killing waits its turn", () => {
  const { eng, opp, b, run, hear, sur, cuts } = setup("cam-c");
  const a = eng[1], v = opp[4], a2 = eng[5], v2 = opp[6];
  a.x = -10; a.y = 5; v.x = -9; v.y = 5; a2.x = 20; a2.y = -8; v2.x = 21; v2.y = -8;
  hear({ type: "fb_assault", by: a.id, on: v.id, kind: "kick", team: 0, x: v.x, y: v.y, official: false, fatal: false });
  run(3400 + 700 + 1300 + 200);
  assert.ok(!b.on, "back on the ball");
  const n = cuts();
  // Two seconds later another pair: not shown.
  run(2000);
  hear({ type: "fb_assault", by: a2.id, on: v2.id, kind: "punch", team: 0, x: v2.x, y: v2.y, official: false, fatal: false });
  assert.ok(!b.on && cuts() === n, "the ordinary picture holds");
  // A stabbing in that time is shown when the six seconds are up.
  hear({ type: "fb_stabbed", by: a2.id, on: v2.id, team: 0, x: v2.x, y: v2.y, stays: false, how: "gut" });
  assert.ok(!b.on, "not yet");
  run(3500);
  assert.ok(b.on && b.caption === `${sur(a2)} GUTS ${sur(v2)}`, "now");
  // A goal takes the picture from it at once.
  const sc = eng[7];
  hear({ type: "fb_goal", team: 0, by: sc.id, og: false, legit: true, score: [1, 0] });
  assert.match(b.caption, new RegExp(`^GOAL · ${sur(sc)} \\d+'$`));
  assert.ok(b.slow, "and the speed comes down for a goal");
});

test("at 4x a punch is not shown, a stabbing is shown at its full length, and a card's shot is short but not a flash", () => {
  const { eng, opp, b, run, hear } = setup("cam-d");
  const a = eng[1], v = opp[4];
  a.x = -10; a.y = 5; v.x = -9; v.y = 5;
  hear({ type: "fb_assault", by: a.id, on: v.id, kind: "punch", team: 0, x: v.x, y: v.y, official: false, fatal: false }, 4);
  assert.ok(!b.on, "no punch at 4x");
  hear({ type: "fb_foul", by: a.id, on: v.id, team: 0, card: "red", penalty: false, phantom: false }, 4);
  assert.ok(b.on && !b.slow, "the card is shown, at his speed");
  assert.ok(run(1700).every((x) => x && x.out === undefined), "for most of two seconds");
  // (At 4x the ordinary picture between incidents is half as long again: nine seconds after the pull back.)
  run(10000);
  hear({ type: "fb_stabbed", by: a.id, on: v.id, team: 0, x: v.x, y: v.y, stays: false, how: "stab" }, 4);
  assert.ok(b.slow, "the speed comes down for the stabbing");
  assert.ok(run(4000).every((x) => x && x.out === undefined), "and it is held, not for a fifth of its time");
  assert.ok(b.slow, "the speed is down for four seconds of it");
  run(1000);
  assert.ok(b.on && !b.slow, "and then his speed again, with the shot still up");
  // Another killing straight after: shown, but the speed does not come down again so soon (a side out for blood
  // kills every ten seconds at 4x: his speed would never be his).
  run(700 + 6200);
  const a2 = eng[5], v2 = opp[6];
  a2.x = 20; a2.y = -8; v2.x = 21; v2.y = -8;
  hear({ type: "fb_stabbed", by: a2.id, on: v2.id, team: 0, x: v2.x, y: v2.y, stays: false, how: "gut" }, 4);
  assert.ok(!b.on, "not over the ordinary picture's nine seconds");
  run(3050);
  assert.ok(b.on && !b.slow, "then shown, at his speed (the speed came down for a killing under half a minute ago)");
});

test("pressing a speed while a killing is up: it is his at once", () => {
  const { eng, opp, b, hear } = setup("cam-e");
  const a = eng[1], v = opp[4];
  a.x = -10; a.y = 5; v.x = -9; v.y = 5;
  hear({ type: "fb_stabbed", by: a.id, on: v.id, team: 0, x: v.x, y: v.y, stays: true, how: "throat" });
  assert.ok(b.slow);
  b.unslow();
  assert.ok(b.on && !b.slow, "the shot stays; the speed is his");
  hear({ type: "fb_mutilate", by: a.id, on: v.id, team: 0, n: 0, part: "face", x: v.x, y: v.y }, 4);
  assert.ok(!b.slow, "and what he does next to the body does not take it back");
});

test("VAR's look at a body: the referee drawing the screen at the monitor is on screen till the verdict, then the body", () => {
  const { m, s, eng, opp, run, hear } = setup("cam-v");
  const a = eng[3], v = opp[2], ref = s.actors[m.officials.referee];
  a.x = 0; a.y = 0; v.x = 1; v.y = 0; ref.x = 2; ref.y = -23.5;
  hear({ type: "fb_var_start", team: 0, by: a.id, on: v.id, what: "conduct", x: v.x, y: v.y });
  const look = run(6000);
  assert.ok(look.every((x) => x && Math.hypot(x.x - v.x, x.y - v.y) < 3), "on the body while VAR looks");
  hear({ type: "fb_var_sign", by: ref.id, x: ref.x, y: ref.y, atMonitor: true });
  const sign = run(2500);
  assert.ok(sign.every((x) => x && Math.hypot(x.x - ref.x, x.y - ref.y) < 0.01), "on the referee drawing it");
  hear({ type: "fb_var_end", team: 0, by: a.id, on: v.id, given: false, conduct: true, reason: "no specific law against this" });
  const after = run(2000);
  assert.ok(after.every((x) => x && Math.hypot(x.x - v.x, x.y - v.y) < 3), "the verdict over the body");
});
