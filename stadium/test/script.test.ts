// The written match (stadium/script.ts; owner, 5 Dec): England's pipe took the gear, and the match goes one of each,
// worse each time: a punch, a stamp, a blade, the referee's red refused and the referee killed, their keeper off up the
// tunnel, the rest after him till there is nobody, England into the empty net, then into their own for spite, and the
// referee blows early. Nothing else violent in between.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, stepGame } from "../src/stadium/game";
import { setPace } from "../src/stadium/layout";
import { setState } from "../src/stadium/fstates";
import { schemeState } from "../src/stadium/schemes";

const TYPES = /^(script_|fb_rage|fb_assault|fb_headstamp|fb_stabbed|fb_ref_defied|fb_ref_killed|fb_bolted|fb_goal$|fb_match_end|fb_injury|fb_removed)/;

function play(seed: string) {
  setPace({ kickoffAt: 60, calm: true });
  const g = createGame(seed), w = g.w, s = w.state, m = s.match!;
  for (let i = 0; i < 200 * 60 && m.phase === "pre"; i++) stepGame(g);
  // What the HOME pipe does with the gear (scheme_special.ts): England wired, and the token on record.
  const sc = schemeState(w, "special")!; sc.vars.got_home = 4;
  setState(w, "hyper", 0, 0, "test");
  const ev: any[] = [];
  w.bus.on((e: any) => { if (TYPES.test(e.type)) ev.push({ ...e, at: s.tick, clock: m.clock, period: m.period }); });
  for (let i = 0; i < 12 * 3600 && m.phase !== "finished"; i++) stepGame(g);
  return { ev, s, m };
}

for (const seed of ["script-a", "script-b", "script-c", "script-d"]) test(`the written match, ${seed}: one of each, in order, and England's`, () => {
  const { ev, s, m } = play(seed);
  const beats = ev.filter((e) => e.type === "script_beat").map((e) => e.beat);
  console.log(seed, beats.join(","), "score", m.score.join("-"), "period", m.period, "clock", m.clock.toFixed(0), "assaults", ev.filter((e) => e.type === "fb_assault").length);
  for (const e of ev) if (!/fb_rage|fb_bolted|fb_removed/.test(e.type)) console.log("  ", (e.at / 60).toFixed(0), e.period, e.clock.toFixed(0), e.type, e.beat ?? e.kind ?? e.how ?? e.card ?? (e.og ? "og" : ""), e.by ? s.actors[e.by]?.name : "", e.on ? s.actors[e.on]?.name : "", e.score ? e.score.join("-") : "");
  assert.equal(m.phase, "finished");
  assert.equal(m.winner, 0, "England's");
  assert.ok(ev.some((e) => e.type === "script_whistle"), "blown up early");
  assert.deepEqual(beats.filter((b) => b !== "red"), ["punch", "stamp", "blade", "keeper", "flee", "empty", "spite"]);
  assert.equal(m.teams[1].squad.filter((id) => s.actors[id].fb?.status === "playing").length, 0, "nobody left");
  assert.ok(m.score[0] - m.score[1] >= 1, "England ahead");
  assert.ok(ev.filter((e) => e.type === "fb_goal" && e.og && e.team === 1).length >= 1, "into their own, for spite");
  assert.ok(ev.some((e) => e.type === "fb_ref_killed"), "the referee is killed");
  // One of each: no more blows than the beats ask for (the punch, the stamp's floor, the blade, the referee).
  assert.ok(ev.filter((e) => e.type === "fb_assault").length <= 5, "nothing in between");
  assert.equal(m.period, 1, "over in the first half");
});
