// The side gate (owner, 4 Dec: "one of the entrances to the stadium should merely be guarded by two or three stewards,
// so if you dispose of them or distract or disperse them you can get in"). Shut while they're on it; open once
// they're not, however they went. Played on a phone-sized screen: tools/qa/scenarios/side-gate.json.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createGame, stepGame } from "../src/stadium/game";
import { SPOTS, VENUE } from "../src/stadium/layout";
import { mayPass, sideGuards } from "../src/stadium/npc";

test("the side gate: three stewards on it and he can't get through; flatten them and he walks in", () => {
  const g = createGame("side"), w = g.w, s = w.state, st = s.stadium!, pc = s.actors[st.pc], ev: any[] = [];
  w.bus.on((e) => ev.push(e));
  for (let i = 0; i < 60; i++) stepGame(g);
  assert.equal(sideGuards(w).length, 3, "three on it");
  assert.equal(mayPass(w, pc, "sidegate"), false);
  const gx = SPOTS.sideGate.x, gy = SPOTS.sideGate.y;
  const push = (secs: number) => { pc.x = gx + 0.2; pc.y = gy + 2.2; for (let i = 0; i < 60 * secs && !VENUE.inside(pc.x, pc.y); i++) { pc.moveX = 0; pc.moveY = -1; stepGame(g); } };
  push(2);
  assert.ok(!VENUE.inside(pc.x, pc.y), "shut while they're on it");
  assert.ok(ev.some((e) => e.type === "side_gate_refused"), "and one of them tells him");
  // Two down: still one on it.
  const gs = sideGuards(w);
  for (const a of gs.slice(0, 2)) a.downUntil = s.tick + 60 * 60;
  assert.equal(mayPass(w, pc, "sidegate"), false, "one's enough to keep it");
  gs[2].downUntil = s.tick + 60 * 60;
  assert.equal(mayPass(w, pc, "sidegate"), true, "none, and it's open");
  push(3);
  assert.ok(VENUE.inside(pc.x, pc.y), `he's in (at ${pc.x.toFixed(1)}, ${pc.y.toFixed(1)})`);
});

test("the side gate opens when they're drawn off it, not only when they're flattened", () => {
  const g = createGame("side2"), w = g.w, s = w.state, pc = s.actors[s.stadium!.pc];
  for (let i = 0; i < 60; i++) stepGame(g);
  for (const a of sideGuards(w)) { a.x -= 12; a.y += 6; }
  assert.equal(mayPass(w, pc, "sidegate"), true, "off somewhere else: open");
});
