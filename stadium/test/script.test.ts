// The written match (stadium/script.ts; owner, 5 Dec): what has taken by kick-off writes the match, one of each, worse
// each time, and England win it with nobody left on the other side. Each mixture of paths has its own:
//   pills          punch, stamp, blade, the red refused and the referee killed, keeper, flee, empty net, spite, whistle
//   bent           sent off for being foreign, for running like a gay man, "under suspicion" and stoned to death by the
//                  crowd, the rest sent off one after another, empty net, spite, whistle
//   pills + bent   the pills' first two, the bent referee's three, the blade, and his wrong-pocket red: he's killed
//   grozz          Grozz has the whistle: they walk off, empty net, spite (the final whistle is his)
//   pills + grozz  one of theirs goes for the referee (Grozz) and two wired England lads get to him first
// Nothing else violent in between.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnItem } from "../src/core/items";
import { createGame, stepGame } from "../src/stadium/game";
import { setPace } from "../src/stadium/layout";
import { setState } from "../src/stadium/fstates";
import { schemeState } from "../src/stadium/schemes";
import { bendReferee } from "../src/football/api";

const TYPES = /^(script_|story_|anarchy|fb_rage|fb_assault|fb_headstamp|fb_stabbed|fb_ref_defied|fb_ref_killed|fb_bolted|fb_goal$|fb_match_end|fb_injury|fb_removed|fb_foul$|killed|headsplat|ref_rage)/;

function play(seed: string, has: { pills?: boolean; bent?: boolean; grozz?: boolean }) {
  setPace({ kickoffAt: 60, calm: true });
  const g = createGame(seed), w = g.w, s = w.state, m = s.match!, st = s.stadium!, pc = s.actors[st.pc];
  if (has.grozz) {
    // Grozz in the referee's kit with a whistle, the real one out cold (refmode.test.ts).
    const ref = s.actors[m.officials.referee];
    ref.off!.incapacitated = true; ref.downUntil = Number.MAX_SAFE_INTEGER;
    spawnItem(s, "ref_kit", { k: "worn", a: pc.id, slot: "outer" });
    spawnItem(s, "whistle", { k: "pocket", a: pc.id });
    st.admitted = true; pc.x = 0; pc.y = 8;
  }
  const stand = () => { if (has.grozz) { pc.moveX = pc.moveY = 0; if (pc.downUntil <= s.tick && !pc.knock && !pc.heldBy) { pc.x = Math.max(-30, Math.min(30, m.ball.x)); pc.y = Math.max(-20, Math.min(20, m.ball.y + 6)); } } };
  for (let i = 0; i < 300 * 60 && !(m.phase === "live" && m.clock > 1); i++) { stand(); stepGame(g); }
  // What the HOME pipe does with the gear (scheme_special.ts): England wired, and the token on record.
  if (has.pills) { schemeState(w, "special")!.vars.got_home = 4; setState(w, "hyper", 0, 0, "test"); }
  // The phone bung (phone.ts): the lot.
  if (has.bent) bendReferee(w, 0, 4);
  const ev: any[] = [];
  w.bus.on((e: any) => { if (TYPES.test(e.type)) ev.push({ ...e, at: s.tick, clock: m.clock, period: m.period }); });
  for (let i = 0; i < 12 * 3600 && m.phase !== "finished" && !(has.grozz && st.script?.done); i++) { stand(); stepGame(g); }
  const beats = ev.filter((e) => e.type === "script_beat").map((e) => e.beat);
  console.log(seed, JSON.stringify(has), beats.join(","), "score", m.score.join("-"), "period", m.period, "clock", m.clock.toFixed(0), "assaults", ev.filter((e) => e.type === "fb_assault").length);
  for (const e of ev) if (!/fb_rage|fb_bolted|fb_removed/.test(e.type)) console.log("  ", (e.at / 60).toFixed(0), e.period, e.clock.toFixed(0), e.type, e.beat ?? e.why ?? e.kind ?? e.how ?? e.card ?? (e.og ? "og" : ""), e.by ? s.actors[e.by]?.name : "", (e.on ?? e.who) ? s.actors[e.on ?? e.who]?.name : "", e.score ? e.score.join("-") : "");
  return { ev, s, m, beats, st };
}

const nobodyLeft = (s: any, m: any) => m.teams[1].squad.filter((id: string) => s.actors[id].fb?.status === "playing").length;
const ownGoals = (ev: any[]) => ev.filter((e) => e.type === "fb_goal" && e.og && e.team === 1).length;

for (const seed of ["script-a", "script-b", "script-c"]) test(`pills, ${seed}: one of each, in order, and England's`, () => {
  const { ev, s, m, beats } = play(seed, { pills: true });
  assert.equal(m.phase, "finished");
  assert.equal(m.winner, 0, "England's");
  assert.ok(ev.some((e) => e.type === "script_whistle"), "blown up early");
  assert.deepEqual(beats.filter((b) => b !== "red"), ["punch", "stamp", "blade", "keeper", "flee", "empty", "spite"]);
  assert.equal(nobodyLeft(s, m), 0, "nobody left");
  assert.ok(ownGoals(ev) >= 1, "into their own, for spite");
  assert.ok(ev.some((e) => e.type === "fb_ref_killed"), "the referee is killed");
  // One of each: no more blows than the beats ask for (the punch, the stamp's floor, the blade, the referee).
  // (The story's own blows on top, stadium/story.ts: an invader seen to, the flasher at the referee, the assistant who took
  // the whistle. Owner, 5 Dec: the match as a story.)
  const flasher = ev.find((e) => e.type === "story_flash")?.by, up = ev.find((e) => e.type === "story_whistle2");
  const storyBlow = (e: any) => s.actors[e.on]?.name === "Pitch invader" || (flasher && e.by === flasher) || (up && e.at >= up.at && e.official);
  assert.ok(ev.filter((e) => e.type === "fb_assault" && !storyBlow(e)).length <= 5, "nothing in between");
  // The written men, where they could be.
  const punch = ev.find((e) => e.type === "script_beat" && e.beat === "punch");
  assert.ok(punch, "a punch");
  // Halves are 150 s now (owner, 5 Dec: the match is a 5-6 minute story), so it runs into the second; still short.
  assert.ok(m.period === 1 || m.clock < 140, "over well before time");
});

for (const seed of ["bent-a", "bent-b"]) test(`bent referee, ${seed}: foreign, gay, the stoning, the rest, and England's`, () => {
  const { ev, s, m, beats } = play(seed, { bent: true });
  assert.equal(m.phase, "finished");
  assert.equal(m.winner, 0);
  assert.deepEqual(beats, ["foreign", "gay", "paedo", "reds", "empty", "spite"]);
  const whys = ev.filter((e) => e.type === "fb_foul" && e.why).map((e) => e.why);
  assert.deepEqual(whys.slice(0, 3), ["foreign", "gay", "paedo"]);
  assert.equal(whys[whys.length - 1], "keeper", "the keeper last");
  const stoned = ev.find((e) => e.type === "script_stoned");
  assert.ok(stoned, "stoned to death");
  assert.ok(ev.some((e) => e.type === "headsplat" && e.who === stoned.on), "his head");
  assert.equal(nobodyLeft(s, m), 0, "nobody left");
  assert.ok(ownGoals(ev) >= 1, "spite");
  assert.equal(ev.filter((e) => e.type === "fb_assault").length, 0, "nobody hit anybody");
});

test("pills and the bent referee: both, and his own red kills him", () => {
  const { ev, m, beats } = play("mix-a", { pills: true, bent: true });
  assert.equal(m.winner, 0);
  assert.deepEqual(beats.filter((b) => b !== "red"), ["punch", "stamp", "foreign", "gay", "paedo", "blade", "keeper", "flee", "empty", "spite"]);
  assert.ok(ev.some((e) => e.type === "script_stoned"), "the stoning");
  assert.ok(ev.some((e) => e.type === "fb_ref_killed"), "the referee is killed");
});

test("Grozz the referee: they walk off, and England put them in", () => {
  const { ev, s, m, beats, st } = play("grozz-a", { grozz: true });
  assert.deepEqual(beats, ["walkout", "empty", "spite"]);
  assert.ok(st.script?.done);
  assert.equal(nobodyLeft(s, m), 0, "nobody left");
  assert.ok(m.score[0] > m.score[1], "England ahead");
  assert.ok(ev.some((e) => e.type === "script_walkout"));
});

test("pills and Grozz the referee: one of theirs goes for him, and the lads get there first", () => {
  const { ev, s, m, beats, st } = play("grozz-b", { grozz: true, pills: true });
  assert.deepEqual(beats, ["punch", "stamp", "blade", "rage", "keeper", "flee", "empty", "spite"]);
  assert.ok(st.script?.done);
  const rage = ev.find((e) => e.type === "script_rage");
  assert.ok(rage);
  assert.ok(ev.some((e) => e.type === "fb_assault" && e.on === rage.by && s.actors[e.by]?.fb?.team === 0), "an England man gets to him");
  assert.ok(!ev.some((e) => e.type === "fb_ref_killed"), "nobody kills the referee: he's Grozz");
  assert.ok(m.score[0] > m.score[1]);
});
