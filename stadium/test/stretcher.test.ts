// Bodies stay down (audit, 5 Dec): a footballer hurt off the match lies where he went down, out of it, till two
// first-aiders have carried him off to the tunnel; play goes on round them. Nothing here scripts a result.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, stepGame } from "../src/stadium/game";
import { setPace } from "../src/stadium/layout";
import { removePlayer } from "../src/football/api";
import { setManState, setState } from "../src/stadium/fstates";

function kickedOff(seed: string) {
  setPace({ kickoffAt: 60, calm: true });
  const g = createGame(seed), s = g.w.state, m = s.match!;
  for (let i = 0; i < 200 * 60 && m.phase === "pre"; i++) stepGame(g);
  return { g, w: g.w, s, m };
}

test("a man hurt on the pitch stays where he fell, out of the match, till the stretcher has carried him off", () => {
  const { g, w, s, m } = kickedOff("str1");
  for (let i = 0; i < 60 * 5; i++) stepGame(g);
  const v = m.teams[1].squad.map((id) => s.actors[id]).find((a) => a.fb!.status === "playing" && a.fb!.role === "MID")!;
  const ev: any[] = [];
  w.bus.on((e: any) => { if (/^(stretcher_out|stretchered_off|fb_sub)$/.test(e.type)) ev.push({ ...e, at: s.tick }); });
  const at = { x: v.x, y: v.y };
  assert.ok(removePlayer(w, v.id, "injured"));
  assert.equal(v.fb!.status, "gone");
  assert.equal(v.fb!.lying, s.tick, "lying there");
  assert.deepEqual({ x: v.x, y: v.y }, at, "where he went down");
  let carried = false, moved = false, played = 0;
  const ball0 = { x: m.ball.x, y: m.ball.y };
  for (let i = 0; i < 60 * 70 && !ev.some((e) => e.type === "stretchered_off"); i++) {
    stepGame(g);
    const j = s.stadium!.stretchers?.find((q) => q.who === v.id);
    if (j?.phase === "carry") carried = true;
    if (!j && v.fb!.lying !== undefined) assert.ok(Math.hypot(v.x - at.x, v.y - at.y) < 0.01, "nobody else moves him");
    if (Math.hypot(v.x - at.x, v.y - at.y) > 1) moved = true;
    assert.notEqual(m.ball.owner, v.id, "he never has the ball");
    if (Math.hypot(m.ball.x - ball0.x, m.ball.y - ball0.y) > 3) played++;
  }
  const out = ev.find((e) => e.type === "stretcher_out" && e.who === v.id);
  assert.ok(out, "the first-aiders came");
  assert.ok(out.at - (v.fb!.lying ?? 0) >= 0);
  assert.ok(carried && moved, "carried off on it");
  assert.ok(ev.some((e) => e.type === "stretchered_off" && e.who === v.id), "into the tunnel");
  assert.equal(v.fb!.lying, undefined);
  assert.deepEqual({ x: v.x, y: v.y }, { x: 0, y: -34 }, "where the off always went");
  assert.ok(played > 0, "play went on");
  // The first-aiders go back in and are gone.
  for (let i = 0; i < 60 * 15; i++) stepGame(g);
  for (const id of out.by) assert.ok(!s.actors[id], "back in the tunnel");
  // His substitute still comes on at a dead ball (queueSub).
  for (let i = 0; i < 60 * 240 && !ev.some((e) => e.type === "fb_sub" && e.off === v.id); i++) stepGame(g);
  assert.ok(ev.some((e) => e.type === "fb_sub" && e.off === v.id), "substituted");
});

test("arrested, he still goes at once; the dead stay where they fell, and nobody runs for them", () => {
  const { g, w, s, m } = kickedOff("str2");
  const [a, d] = m.teams[1].squad.map((id) => s.actors[id]).filter((q) => q.fb!.status === "playing" && q.fb!.role !== "GK");
  removePlayer(w, a.id, "arrested");
  assert.equal(a.fb!.lying, undefined);
  assert.deepEqual({ x: a.x, y: a.y }, { x: 0, y: -34 });
  const at = { x: d.x, y: d.y };
  d.dead = true;
  removePlayer(w, d.id, "injured");
  assert.deepEqual({ x: d.x, y: d.y }, at);
  for (let i = 0; i < 60 * 10; i++) stepGame(g);
  assert.ok(!s.stadium!.stretchers?.some((j) => j.who === d.id));
  assert.deepEqual({ x: d.x, y: d.y }, at);
});

test("on the KILL talk the men England put down stay down and are stretchered off", () => {
  const { g, w, s, m } = kickedOff("str3");
  setState(w, "hyper", 0, 0, "test");
  const men = m.teams[0].squad.filter((id) => s.actors[id].fb?.status === "playing" && s.actors[id].fb?.role !== "GK");
  setManState(w, "talk", "kill", 0, men, "test", "test");
  const ev: any[] = [];
  w.bus.on((e: any) => { if (/^(fb_injury|stretcher_out|stretchered_off|stretcher_dropped)$/.test(e.type)) ev.push({ ...e, at: s.tick }); });
  for (let i = 0; i < 60 * 240 && !ev.some((e) => e.type === "stretchered_off"); i++) stepGame(g);
  const hurt = ev.find((e) => e.type === "fb_injury" && e.leaves);
  assert.ok(hurt, "somebody hurt off");
  assert.ok(ev.some((e) => e.type === "stretcher_out" && e.who === hurt.id), "the stretcher came for him");
  assert.ok(ev.some((e) => e.type === "stretchered_off"), "somebody carried off");
});
