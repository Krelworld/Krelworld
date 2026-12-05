// The first match is guided (WP9a): one Next step at a time down the prime route, passed when done or not affordable.
import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnItem } from "../src/core/items";
import { createGame, stepGame } from "../src/stadium/game";
import { nextStep } from "../src/stadium/guide";
import { KICKOFF_AT, setPace } from "../src/stadium/layout";
import { schemeState } from "../src/stadium/schemes";

test("the guide: the number, Ricky, the fruit machine when short, the pipes, the ball; then the objectives' own line", () => {
  setPace({ kickoffAt: KICKOFF_AT, calm: true });
  const g = createGame("guide-test"), s = g.w.state, st = s.stadium!, pc = s.actors[st.pc];
  st.flags.guided = 0; assert.equal(nextStep(g.w), null, "unguided: nothing");
  st.flags.guided = 1; for (let i = 0; i < 240; i++) stepGame(g);
  assert.equal(pc.money, 50);
  assert.equal(nextStep(g.w)?.id, "number");
  st.flags.contact_dealer = 1;
  assert.equal(nextStep(g.w)?.id, "ring");
  assert.equal(nextStep(g.w)?.at, null, "no arrow for the phone");
  const p = spawnItem(s, "powder", { k: "pocket", a: pc.id }); if (!pc.pockets.includes(p.id)) pc.pockets.push(p.id);
  pc.money = 20;
  assert.equal(nextStep(g.w)?.id, "fruit", "short for a ball while still in the pub");
  st.flags.fruitKicked = 1;
  assert.equal(nextStep(g.w)?.id, "look", "the pipe takes nothing till he's looked");
  const sp = schemeState(g.w, "special")!; sp.clues.pipes = 1;
  assert.equal(nextStep(g.w)?.id, "pipe");
  sp.vars.got_home = 1; pc.money = 60;
  assert.equal(nextStep(g.w)?.id, "ball");
  pc.money = 10;
  assert.equal(nextStep(g.w)?.id, "lorry", "can't afford a ball, fruit gone: on to getting in, skint");
  pc.money = 45;
  assert.ok(["del", "ball"].includes(nextStep(g.w)?.id ?? ""), "or a ticket off Del");
  const t = spawnItem(s, "ticket", { k: "pocket", a: pc.id }); if (!pc.pockets.includes(t.id)) pc.pockets.push(t.id);
  pc.money = 0;
  assert.equal(nextStep(g.w)?.id, "turnstile");
  st.admitted = true; pc.money = 60;
  assert.equal(nextStep(g.w), null, "inside: no guide");
});
