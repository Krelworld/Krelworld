// Arms, legs and heads (maim.ts).
import assert from "node:assert/strict";
import { test } from "node:test";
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

test("no heads come off (removed 3 Dec): a man with an arm and a leg broken gets the boot instead, and nothing turns up in Grozz's hand", () => {
  const { w, s, pc } = game("maim-3");
  const lad = fans(s, pc)[0]; beside(pc, lad);
  const at = (arg: string) => ({ verb: "snap", actor: pc.id, arg, target: { k: "actor" as const, id: lad.id } });
  assert.equal(dispatch(w, at("arm")).ok, true); assert.equal(dispatch(w, at("leg")).ok, true);
  assert.equal(dispatch(w, { verb: "rip", actor: pc.id, target: { k: "actor", id: lad.id } }).ok, false, "there is no such thing");
  assert.equal(dispatch(w, { verb: "finish", actor: pc.id, target: { k: "actor", id: lad.id } }).ok, true, "awake on a broken leg: the boot");
  assert.equal(pc.hand, null);
  assert.ok(!Object.values(s.items).some((i) => i.def === "head"));
});

test("a broken arm has a job (4 Dec): a steward whose arm Grozz has snapped cannot take hold of him, and says so once", async () => {
  const { createGame, stepGame } = await import("../src/stadium/game");
  const { dispatch } = await import("../src/core/verbs");
  const g = createGame("arm-job"), s = g.w.state, pc = s.actors[s.stadium!.pc];
  for (let i = 0; i < 60; i++) stepGame(g);
  const guard = Object.values(s.actors).find((a) => a.npc?.job === "turnstile")!;
  pc.x = guard.x + 0.9; pc.y = guard.y;
  const said: string[] = []; g.w.bus.on((e: any) => { if (e.type === "say" && (e.who === guard.id || e.by === guard.id || e.id === guard.id)) said.push(e.text); });
  assert.ok(dispatch(g.w, { verb: "snap", actor: pc.id, target: { k: "actor", id: guard.id }, arg: "arm" }).ok);
  let held = false;
  for (let i = 0; i < 60 * 20; i++) { pc.x = guard.x + 0.9; pc.y = guard.y; stepGame(g); if (pc.heldBy === guard.id) held = true; }
  assert.ok(!held, "he never gets a grip");
  assert.equal(said.filter((t) => /can't hold him/.test(t)).length, 1, `said once: ${said.join(" | ")}`);
});
