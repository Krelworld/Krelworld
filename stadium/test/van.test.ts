// The burger van (owner, 4 Dec: "what's the purpose of exploding that van? Maybe it should create a hole that you can
// crawl through to get to the stadium?"): the gas bottle goes through the ground's outer wall behind it, and Grozz
// walks in through the hole. Played on a phone-sized screen: tools/qa/scenarios/van-hole.json.
import assert from "node:assert/strict";
import { test } from "node:test";
import { dispatch } from "../src/core/verbs";
import { createGame, stepGame } from "../src/stadium/game";
import { RIGS } from "../src/stadium/rigs";
import { VENUE } from "../src/stadium/layout";

test("the burger van's gas blows a crawl-sized hole in the ground's wall, and he walks in through it", () => {
  const g = createGame("van"), w = g.w, s = w.state, st = s.stadium!, pc = s.actors[st.pc], ev: any[] = [];
  w.bus.on((e) => ev.push(e));
  for (let i = 0; i < 60; i++) stepGame(g);
  const at = RIGS.burger.at();
  pc.x = at.x; pc.y = at.y + 1.5;
  assert.ok(dispatch(w, { verb: "rig", actor: pc.id, arg: "burger" }).ok);
  pc.x = at.x + 8; pc.y = at.y + 4; // (stood back)
  for (let i = 0; i < 60 * 6; i++) stepGame(g);
  assert.ok(ev.some((e) => e.type === "rig" && e.rocket), "the bottle goes up: " + JSON.stringify(ev.filter((e) => e.type === "rig")));
  const hole = st.breaches.find((b) => Math.abs(b.x - at.x) < 4.5);
  assert.ok(hole, "and there is a hole in the wall behind the van");
  assert.ok(hole!.r < 2, "crawl-sized, not a coach's");
  assert.ok(!st.admitted);
  // Through it: straight north from the pavement into the ground.
  pc.x = hole!.x; pc.y = hole!.y + 2.5;
  for (let i = 0; i < 60 * 3 && !VENUE.inside(pc.x, pc.y); i++) { pc.moveX = 0; pc.moveY = -1; stepGame(g); }
  assert.ok(VENUE.inside(pc.x, pc.y), `he's in (at ${pc.x.toFixed(1)}, ${pc.y.toFixed(1)})`);
  for (let i = 0; i < 30; i++) stepGame(g);
  assert.ok(st.admitted, "and the ground counts him as in");
});
