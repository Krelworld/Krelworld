// The two stations in the yard corner (owner, 4 Dec: "audit the hydration pipes and the ball machine. I still feel
// like maybe the circles to click it are too small and it's awkward to do all that clicking to use it"). One tap on
// either opens a sheet that does the lot: a ball is bought and loaded in one press from anywhere in front of the
// machine; both pipes are offered at once from anywhere in front of the plant. Played on a phone-sized screen:
// tools/qa/scenarios/station-sheets.json.
import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnItem } from "../src/core/items";
import { dispatch } from "../src/core/verbs";
import { createGame, stepGame, type Game } from "../src/stadium/game";
import { setPace } from "../src/stadium/layout";
import { options } from "../src/stadium/context";
import { whatItDoes } from "../src/stadium/outcomes";
import { atWorks, ballSpots } from "../src/stadium/balls";
import { schemeOptions } from "../src/stadium/schemes";
import { plantChoices, plantSpots } from "../src/stadium/scheme_special";

const calm = <T>(f: () => T): T => { setPace({ kickoffAt: 540, calm: true }); try { return f(); } finally { setPace({ kickoffAt: 330, calm: false }); } };
const run = (g: Game, s: number) => { for (let i = 0; i < s * 60; i++) stepGame(g); };

test("the ball machine: a ball is bought and loaded in one press from anywhere in front of it; three is its lot; the lever from there too", () => calm(() => {
  const g = createGame("station-balls"), w = g.w, s = w.state, st = s.stadium!, pc = s.actors[st.pc], ev: any[] = [];
  w.bus.on((e) => ev.push(e));
  run(g, 0.5);
  const sp = ballSpots();
  pc.money = 400;
  // Between two windows, a step back: not at any one window, not at the feeder.
  pc.x = (sp.windows[1].x + sp.windows[2].x) / 2; pc.y = sp.windows[1].stand.y + 1.2; pc.moveX = pc.moveY = 0;
  assert.ok(atWorks(pc));
  const station = options(w, pc, null).find((o) => o.sheet?.kind === "balls");
  assert.ok(station, "the machine is a button of its own here: " + options(w, pc, null).map((o) => o.label).join(" | "));
  assert.ok(whatItDoes(w, pc, station!).length > 10, "and says what it does");
  // Sheet-only: none of the three is in the list.
  assert.ok(!schemeOptions(w, pc).some((o) => /stock_/.test(o.arg)));
  for (const k of ["magnetic", "exploding", "chocolate"]) assert.equal(dispatch(w, { verb: "scheme", actor: pc.id, arg: `balls:stock_${k}` }).ok, true);
  assert.deepEqual(st.balls!.hopper, ["magnetic", "exploding", "chocolate"]);
  assert.ok(pc.money < 400);
  assert.equal(pc.hand, null, "nothing left in his hand");
  dispatch(w, { verb: "scheme", actor: pc.id, arg: "balls:stock_chocolate" });
  assert.equal(st.balls!.hopper.length, 3, "a fourth is refused: three's the lot");
  assert.ok(ev.some((e) => e.type === "action_failed" && e.reason === "Three's the lot. Pull the lever."));
  assert.equal(dispatch(w, { verb: "scheme", actor: pc.id, arg: "balls:lever" }).ok, true);
  assert.ok(ev.some((e) => e.type === "ball_sent" && e.kinds.length === 3));
  // Too far off: not offered.
  pc.y += 6;
  assert.ok(!atWorks(pc));
  assert.ok(!options(w, pc, null).some((o) => o.sheet?.kind === "balls"));
}));

test("the plant: both pipes at once from in front of it, each with what's on him and what it would do; the look comes with it", () => calm(() => {
  const g = createGame("station-plant"), w = g.w, s = w.state, st = s.stadium!, pc = s.actors[st.pc];
  run(g, 1);
  const sp = plantSpots();
  pc.x = sp.front.x; pc.y = sp.front.y + 1; pc.moveX = pc.moveY = 0;
  spawnItem(s, "powder", { k: "pocket", a: pc.id });
  spawnItem(s, "ronson_filth", { k: "pocket", a: pc.id });
  const station = options(w, pc, null).find((o) => o.sheet?.kind === "plant");
  assert.ok(station, "the plant is a button of its own: " + options(w, pc, null).map((o) => o.label).join(" | "));
  // Before the look, the sheet's look works from here (it used to want him at a hatch).
  assert.equal(dispatch(w, { verb: "scheme", actor: pc.id, arg: "special:look" }).ok, true);
  const ch = plantChoices(w, pc)!;
  assert.deepEqual(ch.map((c) => c.pipe), ["home", "away"]);
  for (const c of ch) {
    assert.equal(c.full, null);
    assert.deepEqual(c.items.map((i) => i.def).sort(), ["powder", "ronson_filth"]);
    for (const i of c.items) assert.ok(i.does.length > 10, `${c.pipe} ${i.def} says what it is`);
  }
  assert.ok(ch[0].items.find((i) => i.def === "powder")!.lines! >= 1);
  // Put in at the VISITORS hatch: that column then says what's in it.
  pc.x = sp.atAway.x + 0.45; pc.y = sp.atAway.y - 0.1;
  const arg = ch[1].items.find((i) => i.def === "ronson_filth")!.arg;
  assert.equal(dispatch(w, { verb: "scheme", actor: pc.id, arg }).ok, true);
  pc.x = sp.front.x; pc.y = sp.front.y;
  const after = plantChoices(w, pc)!;
  assert.ok(after[1].full, "the VISITORS pipe has something in it");
  assert.equal(after[1].items.length, 0);
  assert.ok(after[0].items.some((i) => i.def === "powder"));
}));
