// The match as a story (stadium/story.ts; owner, 5 Dec): the referee killed, his assistant takes the whistle, he's killed
// too and there are no rules; Portugal's manager pleads at the second ball and his own men kill him at the third.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, stepGame } from "../src/stadium/game";
import { setPace } from "../src/stadium/layout";
import { setState } from "../src/stadium/fstates";
import { schemeState } from "../src/stadium/schemes";

function start(seed: string) {
  setPace({ kickoffAt: 60, calm: true });
  const g = createGame(seed), w = g.w, s = w.state, m = s.match!;
  for (let i = 0; i < 300 * 60 && !(m.phase === "live" && m.clock > 1); i++) stepGame(g);
  const ev: any[] = [];
  w.bus.on((e: any) => { if (/^(story_|anarchy|fb_ref_killed|fb_ref_replaced|ref_replaced|fb_goal$|fb_match_end|killed)/.test(e.type)) ev.push({ ...e, at: s.tick }); });
  return { g, w, s, m, ev };
}

for (const seed of ["story-a", "story-b"]) test(`pills, ${seed}: the referee, then his assistant, then no rules`, () => {
  const { g, w, s, m, ev } = start(seed);
  schemeState(w, "special")!.vars.got_home = 4; setState(w, "hyper", 0, 0, "test");
  const t0 = s.tick;
  for (let i = 0; i < 12 * 3600 && m.phase !== "finished"; i++) stepGame(g);
  console.log(seed, ev.map((e) => `${((e.at - t0) / 60).toFixed(0)}s ${e.type}${e.assistant ? " (assistant)" : ""}`).join(" | "), "score", m.score.join("-"));
  const kills = ev.filter((e) => e.type === "fb_ref_killed");
  assert.ok(kills.length >= 1, "the referee is killed");
  const up = ev.find((e) => e.type === "ref_replaced");
  assert.ok(up?.assistant, "an assistant took the whistle");
  assert.ok(ev.some((e) => e.type === "story_whistle2"), "the new man cards the one who did it");
  assert.equal(kills.length, 2, "and goes the same way");
  assert.ok(ev.some((e) => e.type === "anarchy"), "no rules");
  assert.equal(m.phase, "finished", "the match still ends");
  assert.equal(m.winner, 0, "England's");
  assert.ok((m.clock + (m.period - 1) * 150) < 60 * 8, "not a long match");
});

test("Portugal's manager: pleads at the second ball, and his men kill him at the third", () => {
  const { g, w, s, m, ev } = start("story-mgr");
  const fire = (kind: string) => w.bus.emit({ type: "ball_fired", t: s.tick, kind, fx: 0, fy: 0, tx: 0, ty: 0, t1: s.tick, restart: "kickoff", first: false });
  const run = (secs: number) => { for (let i = 0; i < secs * 60 && m.phase !== "finished"; i++) stepGame(g); };
  run(2);
  const mgr = s.stadium!.story?.mgr;
  assert.ok(mgr, "the managers are out");
  fire("chocolate"); run(5);
  fire("exploding"); run(12);
  assert.ok(ev.some((e) => e.type === "story_pleas"), "he pleads");
  fire("magnetic"); run(35);
  console.log(ev.map((e) => e.type).join(","));
  assert.ok(ev.some((e) => e.type === "story_mutiny"), "a mutiny");
  assert.ok(s.actors[mgr![1]].dead, "Portugal's manager is dead");
  assert.ok(!s.actors[mgr![0]].dead, "England's isn't");
});
