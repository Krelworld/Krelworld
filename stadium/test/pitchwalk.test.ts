// Nobody walks across the pitch to get somewhere else (owner, 3 Dec: "so many people additional to the players
// on the pitch"), and the way round never leaves anyone stood at a door he can't open (a copper going round to
// the tunnel got stuck at the staff door and never arrived).
import assert from "node:assert/strict";
import { test } from "node:test";
import { createGame, stepGame } from "../src/stadium/game";
import { areaAt, SOLID } from "../src/stadium/layout";

/** People with no business on the grass. */
const PASSERS = new Set(["fan", "local", "police", "barman", "seller", "cleaner", "worker", "cook", "press", "patrol", "corridor", "turnstile", "doorguard", "gateguard", "driver"]);

test("from the gates opening to well into the first half, nobody crosses the pitch and nobody is stuck at a door", () => {
  const g = createGame("walk-a"), s = g.w.state;
  let worst = 0, worstAt = "";
  const still = new Map<string, { x: number; y: number; since: number }>();
  const stuck = new Set<string>();
  // (Crowds at the bars stand for minutes on end: only a man stood at a gate is stuck.)
  const gates = SOLID.filter((wl) => wl.gate && !wl.gate.startsWith("turnstile")); // (queues there are normal)
  const atGate = (x: number, y: number) => gates.find((wl) => x > wl.x - 2 && x < wl.x + wl.w + 2 && y > wl.y - 2 && y < wl.y + wl.h + 2)?.gate;
  for (let i = 0; i < 60 * 840; i++) {
    stepGame(g);
    if (i % 30) continue;
    const on = Object.values(s.actors).filter((a) => a.npc && !a.dead && !a.hiddenIn && PASSERS.has(a.npc.job) && areaAt(a.x, a.y).id === "pitch");
    if (on.length > worst) { worst = on.length; worstAt = `${s.tick} ${s.match?.phase}: ${on.map((a) => `${a.id} ${a.npc!.job} (${a.x.toFixed(0)},${a.y.toFixed(0)})`).join(", ")}`; }
    // Walking somewhere (a path to follow) and not moved a metre in a minute, at a gate.
    for (const a of Object.values(s.actors)) {
      const n = a.npc;
      if (!n || !PASSERS.has(n.job) || a.dead || a.hiddenIn || a.heldBy || !n.goal || !n.path.length || n.mode !== "routine") { still.delete(a.id); continue; }
      const k = still.get(a.id);
      if (!k || Math.hypot(a.x - k.x, a.y - k.y) > 1) still.set(a.id, { x: a.x, y: a.y, since: s.tick });
      else if (s.tick - k.since > 60 * 60 && atGate(a.x, a.y)) stuck.add(`${a.id} ${n.job} at the ${atGate(a.x, a.y)} (${a.x.toFixed(1)},${a.y.toFixed(1)})`);
    }
  }
  assert.ok(worst <= 1, `people crossing the pitch: ${worstAt}`);
  assert.deepEqual([...stuck].slice(0, 8), []);
});
