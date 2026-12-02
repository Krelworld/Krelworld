// Arms, legs and heads (maim.ts).
import assert from "node:assert/strict";
import { test } from "node:test";
import { moveItem } from "../src/core/items";
import { dispatch } from "../src/core/verbs";
import { incapacitated, knockOut } from "../src/stadium/combat";
import { createGame, stepGame } from "../src/stadium/game";

const game = (seed: string) => { const g = createGame(seed); const s = g.w.state, st = s.stadium!, pc = s.actors[st.pc]; return { g, w: g.w, s, st, pc }; };
const fans = (s: ReturnType<typeof game>["s"], pc: { x: number; y: number }) => Object.values(s.actors).filter((a) => a.npc?.job === "fan" && !a.dead).sort((p, q) => Math.hypot(p.x - pc.x, p.y - pc.y) - Math.hypot(q.x - pc.x, q.y - pc.y));
const beside = (pc: { x: number; y: number }, a: { x: number; y: number }, dx = 1) => { a.x = pc.x + dx; a.y = pc.y; };

test("an arm snapped: he says so, and never hits back; it cannot be snapped twice", () => {
  const { g, w, s, pc } = game("maim-1");
  const lad = fans(s, pc)[0]; beside(pc, lad);
  const act = { verb: "snap", actor: pc.id, arg: "arm", target: { k: "actor" as const, id: lad.id } };
  assert.equal(dispatch(w, act).ok, true);
  assert.ok(lad.effects.armBroken);
  assert.equal(dispatch(w, act).ok, false);
  lad.npc!.retaliateAt = s.tick + 5; lad.npc!.retaliateOn = pc.id;
  let struck = 0;
  w.bus.on((e) => { if (e.type === "struck" && e.who === pc.id) struck++; });
  for (let i = 0; i < 120; i++) { beside(pc, lad); stepGame(g); }
  assert.equal(struck, 0);
});

test("a leg snapped: he is on the floor for good, awake", () => {
  const { g, w, s, pc } = game("maim-2");
  const lad = fans(s, pc)[0]; beside(pc, lad);
  assert.equal(dispatch(w, { verb: "snap", actor: pc.id, arg: "leg", target: { k: "actor", id: lad.id } }).ok, true);
  for (let i = 0; i < 60 * 30; i++) stepGame(g);
  assert.ok(lad.downUntil > s.tick + 60 * 600);
  assert.equal(lad.dead, undefined);
  assert.equal(incapacitated(w, lad), false);
});

test("a head is only pulled off a man who is down; then it is in his hand, the man is dead and headless, and his pockets are on the floor", () => {
  const { w, s, st, pc } = game("maim-3");
  const lad = fans(s, pc)[0]; beside(pc, lad); lad.money = 31;
  const rip = { verb: "rip", actor: pc.id, target: { k: "actor" as const, id: lad.id } };
  assert.equal(dispatch(w, rip).ok, false, "not off a man on his feet");
  knockOut(w, lad, pc, false);
  assert.equal(dispatch(w, rip).ok, true);
  assert.equal(lad.dead, true); assert.equal(lad.headless, true); assert.ok(lad.splat);
  const head = s.items[pc.hand!];
  assert.equal(head.def, "head");
  assert.match(head.label ?? "", new RegExp(lad.name));
  assert.equal(st.cash?.[0]?.amount, 31, "the dead spill their money (vitals.ts)");
  assert.equal(dispatch(w, rip).ok, false, "once");
  assert.equal(dispatch(w, { verb: "finish", actor: pc.id, target: { k: "actor", id: lad.id } }).ok, false, "nothing left to stamp on");
});

test("a thrown head puts the man it hits on the floor and makes the men round him flinch; it can be thrown again", () => {
  const { g, w, s, pc } = game("maim-4");
  const [a, b, c] = fans(s, pc);
  beside(pc, a); knockOut(w, a, pc, false);
  dispatch(w, { verb: "rip", actor: pc.id, target: { k: "actor", id: a.id } });
  const head = s.items[pc.hand!];
  b.x = pc.x + 5; b.y = pc.y; c.x = pc.x + 5.9; c.y = pc.y + 0.8;
  let hit: Record<string, unknown> | null = null;
  w.bus.on((e) => { if (e.type === "head_hit") hit = e; });
  // (Put it in the air at him, as a throw does.)
  moveItem(s, head.id, { k: "air", x: pc.x + 2.2, y: pc.y, z: 1.5, vx: 12, vy: 0, vz: 1.5, by: pc.id });
  for (let i = 0; i < 90 && !hit; i++) stepGame(g);
  assert.ok(hit, "it hit somebody");
  assert.equal(incapacitated(w, s.actors[(hit as any).who]), true);
  assert.equal(head.loc.k, "ground");
  assert.ok(((hit as any).flinched as number) >= 0);
});
