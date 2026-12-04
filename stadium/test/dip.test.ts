// The dip (owner, 4 Dec: "if you successfully pickpocket someone in the green bar it should be low risk. Like right now
// it seems as risky as killing someone for money"). A clean dip in a crowd is rarely a crime; a lucky one more often.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createGame, stepGame } from "../src/stadium/game";
import { dispatch } from "../src/core/verbs";

function dips(arg: "clean" | "lucky", n: number): number {
  let caught = 0;
  for (let k = 0; k < n; k++) {
    const g = createGame("dip" + arg + k), w = g.w, s = w.state, st = s.stadium!, pc = s.actors[st.pc];
    for (let i = 0; i < 30; i++) stepGame(g);
    let hit = false;
    w.bus.on((e: any) => { if (e.type === "incident" && e.what === "pickpocketing") hit = true; });
    // A packed crowd round him, all facing every which way, as on the concourse before kick-off.
    const fans = Object.values(s.actors).filter((a) => a.npc && !a.dead && a.id !== pc.id && (a.npc.job === "fan" || !a.npc.job)).slice(0, 14);
    const mark = fans[0];
    mark.x = pc.x + 0.8; mark.y = pc.y; mark.money = 40; mark.facing = 0;
    fans.slice(1).forEach((a, i) => { const ang = (i / 13) * Math.PI * 2, d = 2 + (i % 4) * 1.3; a.x = pc.x + Math.cos(ang) * d; a.y = pc.y + Math.sin(ang) * d; a.facing = ang * 3.7 + k; });
    const r = dispatch(w, { verb: "pickpocket", actor: pc.id, target: { k: "actor", id: mark.id }, arg });
    assert.equal(r.ok, true, String(r.reason));
    if (hit) caught++;
  }
  return caught;
}

test("a clean dip in a crowd is rarely seen as a crime; a lucky one is riskier", () => {
  const n = 40, clean = dips("clean", n), lucky = dips("lucky", n);
  assert.ok(clean <= n * 0.25, `clean dips caught ${clean}/${n}`);
  assert.ok(lucky > clean, `lucky ${lucky} should be riskier than clean ${clean}`);
});
