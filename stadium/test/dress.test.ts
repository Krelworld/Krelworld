// A man on the floor in a uniform: one press puts it on Grozz (owner, 4 Dec).
import assert from "node:assert/strict";
import { test } from "node:test";
import { appearance } from "../src/core/identity";
import { dispatch } from "../src/core/verbs";
import { knockOut } from "../src/stadium/combat";
import { options } from "../src/stadium/context";
import { createGame } from "../src/stadium/game";

const game = (seed: string) => { const g = createGame(seed); const s = g.w.state, st = s.stadium!, pc = s.actors[st.pc]; return { g, w: g.w, s, st, pc }; };

for (const [job, role] of [["turnstile", "steward"], ["police", "police"]] as const) {
  test(`a ${job} knocked out: "Put on" is offered, never the main button, and one press dresses Grozz as ${role}`, () => {
    const { w, s, pc } = game(`dress-${job}`);
    const man = Object.values(s.actors).find((a) => a.npc?.job === job && !a.dead)!;
    assert.ok(man, `no ${job}`);
    man.x = pc.x + 1; man.y = pc.y;
    knockOut(w, man, pc, false);
    const opts = options(w, pc, null);
    const o = opts.find((x) => x.action?.verb === "loot" && x.action.arg === "wear");
    assert.ok(o, "no uniform option: " + opts.map((x) => x.label).join(" / "));
    assert.ok(o!.priority <= 0);
    assert.equal(dispatch(w, o!.action!).ok, true);
    assert.equal(appearance(s, pc).role, role);
    assert.ok(man.effects.stripped);
    assert.equal(options(w, pc, null).find((x) => x.action?.verb === "loot" && x.action.arg === "wear"), undefined, "offered twice");
  });
}

test("a fan on the floor has no uniform to put on", () => {
  const { w, s, pc } = game("dress-fan");
  const man = Object.values(s.actors).find((a) => a.npc?.job === "fan" && !a.dead)!;
  man.x = pc.x + 1; man.y = pc.y;
  knockOut(w, man, pc, false);
  assert.equal(options(w, pc, null).find((x) => x.action?.verb === "loot" && x.action.arg === "wear"), undefined);
});
