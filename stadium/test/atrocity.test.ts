// Owner, 3 Dec: head stamps on the coke, a knifeman carrying on at the body ("he's cutting off his face!"), and VAR
// stopping play to look at it and finding no law against it. All of it autonomous: nothing here scripts a result.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnItem } from "../src/core/items";
import { createGame, stepGame } from "../src/stadium/game";
import { setPace } from "../src/stadium/layout";
import { setManState, setState } from "../src/stadium/fstates";
import { RAID } from "../src/football/varraid";
import { CONDUCT_CHECKS, VAR_MONITOR } from "../src/football/authority";

function run(seed: string, knife: boolean, mins: number) {
  setPace({ kickoffAt: 60, calm: true });
  const g = createGame(seed), w = g.w, s = w.state, m = s.match!;
  for (let i = 0; i < 200 * 60 && m.phase === "pre"; i++) stepGame(g);
  setState(w, "hyper", 0, 0, "test");
  const men = m.teams[0].squad.filter((id) => s.actors[id].fb?.status === "playing" && s.actors[id].fb?.role !== "GK");
  setManState(w, "talk", "kill", 0, men, "test", "test");
  if (knife) spawnItem(s, "knife", { k: "hand", a: men[4] });
  const ev: any[] = [];
  w.bus.on((e: any) => { if (/^(fb_headstamp|fb_mutilate|fb_var_start|fb_var_check|fb_var_sign|fb_var_end|fb_foul|killed|headsplat|fb_halted|fb_resumed)$/.test(e.type)) ev.push({ ...e, at: s.tick }); });
  for (let i = 0; i < mins * 3600 && m.phase !== "finished"; i++) stepGame(g);
  return { ev, s, m };
}

test("a knifeman carries on at the body, the face first; VAR looks and finds no law, play goes on", () => {
  // (Seeded: on "b", since the crowd started giving Grozz lip, the knifeman stabs one and is sent off before he can
  // carry on, which is a fair match too. "b3" is a day he is left at it.)
  // ("b1" since 6 Dec, late: the match clock now slows while things play out, and on "b9" VAR never looked.)
  // ("b9" since 6 Dec: "b4" had stopped cutting before Stage 4 went in, the dice moved again.)
  // ("b4" since 4 Dec: the knifemen's new ways of killing moved the dice, and on "b3" he now takes a head off and
  // walks away. And no VAR-room raid in this one: it is the review itself that is being looked at.)
  RAID.chance = 0;
  const { ev, s } = run("b1", true, 5);
  RAID.chance = 0.5;
  const cuts = ev.filter((e) => e.type === "fb_mutilate");
  assert.ok(cuts.length >= 3, `cuts ${cuts.length}`);
  assert.equal(cuts[0].part, "face");
  assert.ok(s.actors[cuts[0].on].dead, "the man cut at is dead");
  const st = ev.find((e) => e.type === "fb_var_start" && e.what === "conduct");
  assert.ok(st, "VAR looked at something");
  assert.ok(ev.some((e) => e.type === "fb_halted" && e.reason === "var" && e.at === st.at), "play stopped for it");
  const end = ev.find((e) => e.type === "fb_var_end" && e.conduct);
  assert.ok(end && end.given === false && /law/.test(end.reason), "no law against it");
  assert.ok(ev.some((e) => e.type === "fb_resumed" && e.at === end.at), "play goes on");
  assert.ok(!ev.some((e) => e.type === "fb_foul" && e.by === st.by && e.card === "red" && e.at >= st.at && e.at <= end.at + 60), "no card for it");
  // (Fun audit, 5 Dec: what it looks at goes up on the strap one check at a time, none of them twice in the match; the
  // referee jogs to the pitchside monitor and draws the screen in the air before the verdict.)
  const checks = ev.filter((e) => e.type === "fb_var_check" && e.conduct).map((e) => e.text);
  assert.ok(checks.length >= 2 && new Set(checks).size === checks.length && checks.every((t) => CONDUCT_CHECKS.includes(t)), `checks: ${checks.join(" / ")}`);
  const sign = ev.find((e) => e.type === "fb_var_sign" && e.at > st.at && e.at < end.at);
  assert.ok(sign && !!s.actors[sign.by]?.off && sign.atMonitor, `the referee at the monitor (${VAR_MONITOR.x}, ${VAR_MONITOR.y}): ${JSON.stringify(sign)}`);
  assert.ok(!ev.some((e) => e.type === "fb_var_check" && e.at > sign.at && e.at <= end.at), "nothing more to check once he has drawn it");
});

test("on the coke, a floored man's head is stamped till it goes: three times, dead, burst", () => {
  const { ev, s } = run("c", false, 4);
  const st = ev.filter((e) => e.type === "fb_headstamp");
  const last = st.find((e) => e.final);
  assert.ok(last, "a head stamped");
  // (Three for a footballer; the odd one, the lion or an official, takes a fourth: ai.ts finishOff `of`.)
  const ns = st.filter((e) => e.on === last.on).map((e) => e.n);
  assert.ok(ns.length >= 3 && ns.every((n, i) => n === i), ns.join());
  assert.ok(s.actors[last.on].dead && s.actors[last.on].splat);
  assert.ok(ev.some((e) => e.type === "headsplat" && e.who === last.on && e.by === last.by));
});
