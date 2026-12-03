// The dead stay dead (owner, 3 Dec: "dead characters continue talking or acting"; police arresting him when no
// living officer has hold of him). A knife rampage through the crowd and the security, watched for anything a
// dead actor says or does afterwards.
import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnItem } from "../src/core/items";
import { dispatch } from "../src/core/verbs";
import { createGame, stepGame } from "../src/stadium/game";
import { isSecurity } from "../src/stadium/security";

test("after a rampage, nobody dead speaks, moves, holds anyone or arrests anyone", () => {
  const g = createGame("dead-b"), w = g.w, s = w.state, st = s.stadium!, pc = s.actors[st.pc];
  const bad: string[] = [];
  w.bus.on((e) => {
    const by = "by" in e && typeof e.by === "string" ? s.actors[e.by] : undefined;
    if (by?.dead && (e.type === "say" || e.type === "caught" || e.type === "armed_challenge" || e.type === "gunshot" || e.type === "radioed" || e.type === "crime_reported")) bad.push(`${e.type} by dead ${by.id}`);
    if (e.type === "arrested" && !Object.values(s.actors).some((a) => a.npc && (isSecurity(a) || a.npc.job === "armed") && !a.dead && a.downUntil <= s.tick && Math.hypot(a.x - pc.x, a.y - pc.y) < 3)) bad.push(`arrested with no living officer near: ${st.ending?.text}`);
  });
  for (let i = 0; i < 60 * 20; i++) stepGame(g);
  let killed = 0;
  for (let i = 0; i < 60 * 90 && !st.ending; i++) {
    if (i % 25 === 0) {
      if (!pc.hand) spawnItem(s, "knife", { k: "hand", a: pc.id });
      const t = Object.values(s.actors).filter((a) => a.npc && !a.dead && !a.hiddenIn && a.npc.job !== "dog" && !a.fb).sort((p, q) => Math.hypot(p.x - pc.x, p.y - pc.y) - Math.hypot(q.x - pc.x, q.y - pc.y))[0];
      if (t) { pc.x = t.x - 0.9; pc.y = t.y; pc.downUntil = 0; pc.heldBy = undefined; dispatch(w, { verb: "strike", actor: pc.id, target: { k: "actor", id: t.id } }); if (t.dead) killed++; }
    }
    stepGame(g);
    if (i % 30 === 0) for (const a of Object.values(s.actors)) {
      if (!a.dead) continue;
      if (a.npc?.bubble) bad.push(`dead ${a.id} has a speech bubble: ${a.npc.bubble.text}`);
      if (Math.hypot(a.moveX, a.moveY) > 0.01) bad.push(`dead ${a.id} walking`);
      if (pc.heldBy === a.id) bad.push(`held by dead ${a.id}`);
    }
  }
  assert.ok(killed > 20, `a rampage (${killed} dead)`);
  assert.deepEqual([...new Set(bad)].slice(0, 10), []);
});
