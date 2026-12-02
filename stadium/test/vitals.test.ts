// Health and what the dead leave behind (vitals.ts), and the armed police who have to come and get him (knife.ts).
import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnItem } from "../src/core/items";
import { createGame, stepGame } from "../src/stadium/game";
import { callArmed, kill } from "../src/stadium/knife";
import { damage, health, HEALTH_MAX, stepVitals } from "../src/stadium/vitals";

const game = (seed: string) => { const g = createGame(seed); const s = g.w.state, st = s.stadium!, pc = s.actors[st.pc]; return { g, w: g.w, s, st, pc }; };
const fanNear = (s: ReturnType<typeof game>["s"], pc: { x: number; y: number }, far = 0) => Object.values(s.actors).filter((a) => a.npc?.job === "fan" && !a.dead).sort((p, q) => Math.hypot(p.x - pc.x, p.y - pc.y) - Math.hypot(q.x - pc.x, q.y - pc.y))[far];

test("he starts on full health; blows take it away; enough of them and he is dead, not asleep", () => {
  const { w, st, pc, s } = game("vitals-1");
  assert.equal(health(w), HEALTH_MAX);
  const lad = fanNear(s, pc);
  const seen: string[] = [];
  w.bus.on((e) => { if (e.type === "hurt" || e.type === "ending") seen.push(e.type); });
  w.bus.emit({ type: "struck", t: s.tick, by: lad.id, who: pc.id, weapon: false, dx: 1, dy: 0 });
  assert.equal(health(w), 88);
  for (let i = 0; i < 7; i++) w.bus.emit({ type: "struck", t: s.tick, by: lad.id, who: pc.id, weapon: false, dx: 1, dy: 0 });
  assert.equal(health(w), 4);
  assert.equal(st.ending, null);
  w.bus.emit({ type: "struck", t: s.tick, by: lad.id, who: pc.id, weapon: false, dx: 1, dy: 0 });
  assert.equal(health(w), 0);
  assert.equal(st.ending!.kind, "beaten");
  assert.match(st.ending!.text, new RegExp(lad.name));
  assert.equal(seen.filter((x) => x === "ending").length, 1);
  // His own punches cost him nothing.
  const b = game("vitals-1b");
  b.w.bus.emit({ type: "struck", t: 0, by: b.pc.id, who: fanNear(b.s, b.pc).id, weapon: false, dx: 1, dy: 0 });
  assert.equal(health(b.w), HEALTH_MAX);
});

test("a pie puts some back; left alone it comes back slowly; never over the top", () => {
  const { g, w, st, pc, s } = game("vitals-2");
  damage(w, "blow", undefined, 50);
  assert.equal(health(w), 50);
  const pie = spawnItem(s, "pie", { k: "hand", a: pc.id });
  w.bus.emit({ type: "action", t: s.tick, action: { actor: pc.id, verb: "consume", item: pie.id } });
  assert.equal(health(w), 75);
  const before = health(w);
  for (let i = 0; i < 60 * 10; i++) stepGame(g);
  assert.equal(health(w), before, "nothing comes back in the first quarter of a minute");
  for (let i = 0; i < 60 * 30; i++) stepGame(g);
  assert.ok(health(w) > before && health(w) <= HEALTH_MAX);
  st.health = 99;
  const p2 = spawnItem(s, "pie", { k: "hand", a: pc.id });
  w.bus.emit({ type: "action", t: s.tick, action: { actor: pc.id, verb: "consume", item: p2.id } });
  assert.equal(health(w), HEALTH_MAX);
});

test("bullets take health too: three hits are survived, a fifth is not, and the report says what he was holding", () => {
  const { w, st } = game("vitals-3");
  for (let i = 0; i < 4; i++) assert.equal(damage(w, "shot"), false);
  assert.equal(health(w), 12);
  assert.equal(damage(w, "shot"), true);
  assert.equal(st.ending!.kind, "shot");
  assert.doesNotMatch(st.ending!.text, /knife/i, "he had nothing in his hands");
  const k = game("vitals-3b");
  spawnItem(k.s, "knife", { k: "hand", a: k.pc.id });
  damage(k.w, "shot", undefined, 100);
  assert.match(k.st.ending!.text, /knife/i);
});

test("the dead spill their pockets: things on the ground round them, money beside, and he collects by walking over it", () => {
  const { w, st, pc, s } = game("vitals-4");
  const lad = fanNear(s, pc, 3);
  lad.money = 37;
  const flare = spawnItem(s, "flare", { k: "pocket", a: lad.id });
  const brick = spawnItem(s, "chair", { k: "hand", a: lad.id });
  const shirt = Object.values(lad.worn)[0];
  kill(w, lad, pc);
  assert.equal(lad.money, 0);
  assert.equal(flare.loc.k, "ground");
  assert.equal(brick.loc.k, "ground");
  if (shirt) assert.equal(s.items[shirt].loc.k, "worn", "what he is wearing stays on him");
  assert.equal(st.cash!.length, 1);
  assert.equal(st.cash![0].amount, 37);
  assert.ok(Math.hypot(st.cash![0].x - lad.x, st.cash![0].y - lad.y) < 1.2);
  // Nothing happens from a distance.
  const had = pc.money;
  pc.x = lad.x + 6; pc.y = lad.y;
  stepVitals(w);
  assert.equal(pc.money, had);
  // Over the money: it is his.
  pc.x = st.cash![0].x; pc.y = st.cash![0].y;
  stepVitals(w);
  assert.equal(pc.money, had + 37);
  assert.equal(st.cash!.length, 0);
  // Over the flare: in his pocket. The chair is too big for a pocket and stays to be picked up by hand.
  const fl = flare.loc as { x: number; y: number };
  pc.x = fl.x; pc.y = fl.y;
  stepVitals(w);
  assert.equal(flare.loc.k, "pocket");
  const br = brick.loc as { x: number; y: number };
  pc.x = br.x; pc.y = br.y;
  stepVitals(w);
  assert.equal(brick.loc.k, "ground");
  // Killing him twice spills nothing more.
  kill(w, lad, pc);
  assert.equal(st.cash!.length, 0);
});

test("armed police cannot arrest him from across the ground: he stands still, one of them walks up, and only then", () => {
  const { g, w, st, pc, s } = game("vitals-5");
  // As after a rampage: blood on him, and the armed response called to where he is.
  pc.effects.bloody = s.tick + 1e7;
  callArmed(w, pc.x, pc.y);
  st.flags.armedAt = s.tick + 1;
  let challenged = 0, arrestedAt = 0, closest = Infinity;
  w.bus.on((e) => { if (e.type === "armed_challenge" && !challenged) challenged = s.tick; });
  for (let i = 0; i < 60 * 240 && !st.ending; i++) {
    pc.moveX = pc.moveY = 0;
    stepGame(g);
    if (challenged) for (const a of Object.values(s.actors)) if (a.npc?.job === "armed") closest = Math.min(closest, Math.hypot(a.x - pc.x, a.y - pc.y));
    if (st.ending && !arrestedAt) arrestedAt = s.tick;
  }
  assert.ok(challenged, "they found him and challenged him");
  assert.equal(st.ending?.kind, "arrested", "standing still with empty hands ends in an arrest, not a shooting");
  assert.ok(closest < 1.6, `an officer came to him before the arrest (closest ${closest.toFixed(1)} m)`);
  assert.equal(health(w), HEALTH_MAX, "nobody shot a man who did as he was told");
});
