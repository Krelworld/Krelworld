// Doors and turnstiles in one press (doors.ts; owner, 4 Dec).
import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnItem } from "../src/core/items";
import { dispatch } from "../src/core/verbs";
import { options } from "../src/stadium/context";
import { createGame } from "../src/stadium/game";
import { SPOTS } from "../src/stadium/layout";

const game = (seed: string) => { const g = createGame(seed); const s = g.w.state, st = s.stadium!, pc = s.actors[st.pc]; return { g, w: g.w, s, st, pc }; };
const through = (w: any, pc: any) => options(w, pc, null).find((o) => o.action?.verb === "through");

for (const [def, who] of [["hivis", "steward"], ["police_uniform", "copper"], ["mascot_suit", "lion"]] as const) {
  test(`dressed as a ${who}, at a turnstile from the street: "Go through the turnstile" is the main thing, and it opens for him`, () => {
    const { w, s, st, pc } = game(`doors-${who}`);
    if (pc.worn.outer) delete s.items[pc.worn.outer];
    spawnItem(s, def, { k: "worn", a: pc.id, slot: "outer" });
    pc.x = SPOTS.turnstiles[1].x; pc.y = SPOTS.turnstiles[1].y + 1.4;
    const o = through(w, pc);
    assert.ok(o, options(w, pc, null).map((x) => x.label).join(" / "));
    assert.equal(o!.label, "Go through the turnstile");
    const evs: any[] = []; w.bus.on((e: any) => { if (e.type === "gate_through") evs.push(e); });
    assert.equal(dispatch(w, o!.action!).ok, true);
    assert.equal(evs.length, 1, "not let through");
    assert.ok(evs[0].y < 44, "comes out inside");
    assert.ok((st.gates.turnstile2?.until ?? 0) > s.tick);
  });
}

test("in his own clothes, no ticket, at a turnstile: no button to walk through", () => {
  const { w, pc } = game("doors-fan");
  pc.x = SPOTS.turnstiles[1].x; pc.y = SPOTS.turnstiles[1].y + 1.4;
  assert.equal(through(w, pc), undefined);
});

test("the side gate with nobody on it: \"In through the side gate\"", () => {
  const { w, s, pc } = game("doors-side");
  for (const a of Object.values(s.actors)) if (a.npc?.job === "gateguard") a.x += 200;
  pc.x = SPOTS.sideGate.x; pc.y = SPOTS.sideGate.y + 1.6;
  const o = through(w, pc);
  assert.equal(o?.label, "In through the side gate");
  assert.equal(dispatch(w, o!.action!).ok, true);
});
