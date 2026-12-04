// Some of them fight back (owner, 4 Dec: "some NPCs should fight back if you attack them, while keeping combat feel fun
// and kinetic and powerful"). combat.ts: the big lad squares up; a jab into his guard is blocked and costs Grozz the
// swing; the swing is the counter's moment; a haymaker goes through; mashing the button no longer wins untouched.
import assert from "node:assert/strict";
import { test } from "node:test";
import { dispatch } from "../src/core/verbs";
import { incapacitated, scrapper, stance } from "../src/stadium/combat";
import { createGame, stepGame } from "../src/stadium/game";

function setUp(seed: string, hard: boolean) {
  const g = createGame(seed), w = g.w, s = w.state, pc = s.actors[s.stadium!.pc];
  const man = Object.values(s.actors).filter((a) => (a.npc?.job === "fan" || a.npc?.job === "local") && !a.dead && !a.female && scrapper(a) === hard)[0];
  assert.ok(man, "one of each about");
  const ev: any[] = [];
  w.bus.on((e: any) => { if (/^(struck|blocked|countered|knockout)$/.test(e.type)) ev.push(e); });
  // Face to face, a stride apart, every tick (nobody wanders off mid-test).
  const place = () => { man.x = pc.x + 1; man.y = pc.y; if (!incapacitated(w, man) && man.downUntil <= s.tick) man.facing = Math.PI; pc.facing = 0; };
  const step = (n: number) => { for (let i = 0; i < n; i++) { place(); stepGame(g); } };
  const punch = (arg?: string) => { place(); return dispatch(w, { verb: "strike", actor: pc.id, target: { k: "actor", id: man.id }, ...(arg ? { arg } : {}) }); };
  s.stadium!.flags.fists = 1;
  place();
  return { g, w, s, pc, man, ev, step, punch };
}

test("an ordinary fan still goes down in two", () => {
  const { w, man, punch, step } = setUp("scrap-0", false);
  punch(); step(6); punch();
  assert.ok(incapacitated(w, man));
});

test("a big lad squares up: the jab is blocked, he clouts Grozz, and Grozz cannot throw another till he has", () => {
  const { w, s, pc, man, ev, punch, step } = setUp("scrap-1", true);
  assert.equal(punch().ok, true);
  assert.equal(man.hurt, 1);
  step(16);
  assert.equal(stance(w, man, pc.id), "guard", "guard up once he has his feet");
  assert.equal(punch().ok, true);
  assert.equal(man.hurt, 1, "nothing landed");
  assert.ok(ev.some((e) => e.type === "blocked" && e.who === pc.id));
  assert.equal(punch().reason, "off balance");
  const t0 = s.tick;
  step(60);
  const hit = ev.find((e) => e.type === "struck" && e.who === pc.id && e.by === man.id);
  assert.ok(hit, "and he swings");
  assert.ok(!incapacitated(w, man));
  assert.ok(s.tick - t0 === 60);
});

test("wait for the swing and it is a counter: out cold", () => {
  const { w, pc, man, ev, punch, step } = setUp("scrap-2", true);
  punch();
  for (let i = 0; i < 80 && stance(w, man, pc.id) !== "swing"; i++) step(1);
  assert.equal(stance(w, man, pc.id), "swing");
  punch();
  assert.ok(ev.some((e) => e.type === "countered"));
  assert.ok(incapacitated(w, man));
  assert.equal(ev.filter((e) => e.type === "struck" && e.who === pc.id).length, 0, "untouched");
});

test("a haymaker goes through the guard", () => {
  const { w, pc, man, punch, step } = setUp("scrap-3", true);
  punch(); step(16);
  assert.equal(stance(w, man, pc.id), "guard");
  punch("haymaker");
  assert.ok(incapacitated(w, man), "one and three is four");
});

test("mashing the button gets Grozz hit; and the big lad comes again after his swing", () => {
  const { w, pc, man, ev, punch, step } = setUp("scrap-4", true);
  for (let i = 0; i < 8 && !incapacitated(w, man); i++) { punch(); step(15); }
  assert.ok(ev.some((e) => e.type === "struck" && e.who === pc.id && e.by === man.id), "he got one in");
  if (!incapacitated(w, man)) { step(70); assert.ok(man.npc!.fight || ev.filter((e) => e.type === "struck" && e.who === pc.id).length >= 2 || stance(w, man, pc.id), "still at it"); }
});

// The coke rampage (owner, 4 Dec: it "doesn't feel that much more powerful and violent than normal brawls").
test("the first seconds of a line: he bounds eight metres to a man, one punch takes the head off, each head buys a little more time, and a big lad's guard is nothing", async () => {
  const { spawnItem } = await import("../src/core/items");
  const { ULTRA_SECONDS } = await import("../src/stadium/coke");
  const { RAMPAGE_MAX_SECONDS } = await import("../src/stadium/combat");
  const { w, s, pc, man, ev, punch, step } = setUp("scrap-5", true);
  const heads: any[] = [];
  w.bus.on((e: any) => { if (e.type === "headsplat" || e.type === "rampage") heads.push(e); });
  // A big lad squared up, guard up.
  punch(); step(16);
  assert.equal(stance(w, man, pc.id), "guard");
  spawnItem(s, "powder", { k: "pocket", a: pc.id });
  assert.equal(dispatch(w, { verb: "line", actor: pc.id }).ok, true);
  const t0 = s.tick, until0 = pc.effects.ultra!;
  assert.equal(until0, t0 + ULTRA_SECONDS * 60);
  assert.equal(punch("haymaker").ok, true);
  assert.ok(man.dead && man.splat, "head off, through the guard");
  assert.ok(heads.some((e) => e.type === "headsplat" && e.punch && e.who === man.id));
  assert.ok(pc.effects.ultra! > until0, "and the seconds go on");
  assert.ok(!ev.some((e) => e.type === "struck" && e.who === pc.id), "untouched");
  // The next one, seven metres off across open ground: one bound.
  const next = Object.values(s.actors).filter((a) => a.npc?.job === "fan" && !a.dead && a.id !== man.id && !a.seated)[0];
  next.x = pc.x - 7; next.y = pc.y;
  assert.equal(dispatch(w, { verb: "strike", actor: pc.id, target: { k: "actor", id: next.id }, arg: "haymaker" }).ok, true);
  assert.ok(next.dead && next.splat);
  assert.ok(Math.hypot(pc.x - next.x, pc.y - next.y) < 1.2, "he is on him");
  assert.equal(s.stadium!.flags.rampage, 2);
  // It cannot be kept going for ever.
  for (let i = 0; i < 40; i++) { const v = Object.values(s.actors).find((a) => a.npc?.job === "fan" && !a.dead && !a.seated); if (!v || (pc.effects.ultra ?? 0) <= s.tick) break; v.x = pc.x + 1; v.y = pc.y; dispatch(w, { verb: "strike", actor: pc.id, target: { k: "actor", id: v.id }, arg: "haymaker" }); }
  assert.ok(pc.effects.ultra! <= t0 + RAMPAGE_MAX_SECONDS * 60);
  // And out of it, eight metres is out of reach again.
  pc.effects.ultra = 0;
  const far = Object.values(s.actors).find((a) => (a.npc?.job === "fan" || a.npc?.job === "local") && !a.dead && !a.hiddenIn)!;
  far.x = pc.x - 7; far.y = pc.y;
  assert.equal(dispatch(w, { verb: "strike", actor: pc.id, target: { k: "actor", id: far.id } }).ok, false);
});
