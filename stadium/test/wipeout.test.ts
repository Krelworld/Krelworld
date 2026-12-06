// The owner's rulings of 3 Dec on the playability audit. A side killed to a man is still beaten on the pitch (the
// football stays autonomous: England just score), but the commentators and the evening news say so: baffled when
// the missing are simply not there, something else when they are lying on the pitch. A dead man is never sent on
// as a substitute. And footballers and officials who are not in play see what is done in front of them.
import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { present } from "../src/football/present";
import { digest, bulletin, LINES, STRAPS } from "../src/stadium/aftermath";
import { createGame, stepGame, type Game } from "../src/stadium/game";
import { kill } from "../src/stadium/knife";
import { areaAt, KICKOFF_AT, setPace } from "../src/stadium/layout";
import { offDuty, witnessesOf } from "../src/stadium/security";

const until = (g: Game, seconds: number, done: () => boolean) => { for (let i = 0; i < seconds * 60 && !done(); i++) stepGame(g); return done(); };
const run = (g: Game, seconds: number) => { for (let i = 0; i < seconds * 60; i++) stepGame(g); };
const quick = (f: () => void) => { const before = KICKOFF_AT; setPace({ kickoffAt: 120, calm: true }); try { f(); } finally { setPace({ kickoffAt: before, calm: false }); } };
function kickedOff(seed: string) {
  const g = createGame(seed), w = g.w, s = w.state, m = s.match!, st = s.stadium!, pc = s.actors[st.pc], cues: string[] = [], ev: any[] = [];
  assert.ok(until(g, 240, () => m.phase === "live" && m.clock > 5 && !m.halted), "it kicks off");
  w.bus.on((e) => { ev.push(e); const c = present(e, w); if (c) cues.push(c.key); });
  const squad = (t: 0 | 1) => m.teams[t].squad.map((id) => s.actors[id]);
  return { g, w, s, m, st, pc, cues, ev, squad };
}

test("every new thing the commentators and the newsreader can say about it is written and recorded", () => {
  const bank = JSON.parse(readFileSync("assets/audio/commentary.json", "utf8")).lines as Record<string, string[]>;
  const keys = ["men_short", "men_few", "men_none"].flatMap((k) => ["opp", "eng"].flatMap((sd) => (k === "men_short" ? [`${k}_${sd}`] : [`${k}_${sd}_pitch`, `${k}_${sd}_gone`])));
  for (const k of [...keys, "kill_pitch", "goal_empty_eng", "goal_empty_opp"]) {
    assert.ok(bank[k]?.length >= 3, `no lines for ${k}`);
    for (const l of bank[k]) assert.doesNotMatch(l, /Portug/i, "the bank says 'the visitors'");
  }
  for (const k of ["opp_wiped_pitch", "opp_wiped_gone", "opp_few", "eng_wiped_pitch", "eng_wiped_gone", "eng_few"]) {
    assert.ok(LINES[`f_${k}`] && STRAPS[k], k);
    assert.ok(existsSync(`assets/audio/ev_f_${k}.mp3`), `${k} has no recording`);
  }
});

test("the visitors killed on the pitch: horror in the booth, England play on, and it leads the evening's other news", () => quick(() => {
  const a = kickedOff("wipe-pitch");
  const on = a.squad(1).filter((p) => p.fb!.status === "playing");
  assert.equal(on.length, 11);
  a.pc.x = on[0].x + 1; a.pc.y = on[0].y;
  kill(a.w, on[0], a.pc);
  assert.ok(a.cues.includes("kill_pitch"), "a stranger killing a footballer in play is called");
  // (The bench first, somewhere else: otherwise the dead are replaced at the next stoppage, which is right.)
  for (const p of a.squad(1).filter((q) => q.fb!.status === "bench")) { kill(a.w, p); p.x = 60; p.y = -70; }
  for (const p of on.slice(1, 6)) kill(a.w, p, a.pc);
  assert.ok(until(a.g, 6, () => a.cues.includes("men_few_opp_pitch")), `under seven, lying on the pitch: ${a.cues.join(",")}`);
  for (const p of a.squad(1)) if (!p.dead) kill(a.w, p, a.pc);
  assert.ok(until(a.g, 6, () => a.cues.includes("men_none_opp_pitch")), "nobody left, and they are on the pitch");
  assert.equal(a.cues.filter((c) => /^men_/.test(c)).length, new Set(a.cues.filter((c) => /^men_/.test(c))).size, "each said once");
  // The match is not stopped and nothing awards it: England have to score.
  const before = a.m.score[0];
  assert.ok(until(a.g, 240, () => a.m.score[0] > before), "England score into the empty half");
  assert.ok(a.m.phase !== "finished", "nothing ended the match for them");
  assert.ok(until(a.g, 400, () => a.cues.includes("goal_empty_eng")), "and a goal against nobody is called as that");
  const d = digest(a.w);
  assert.equal(d.facts[0], "opp_wiped_pitch");
  assert.ok(!d.facts.includes("player_killed"), "the smaller version of the same news is not read as well");
  assert.ok(bulletin({ ...d, win: true }).studio.some((b) => b.key === "f_opp_wiped_pitch"));
}));

test("the visitors simply not there: the booth is baffled, and the news says they stopped being there", () => quick(() => {
  const a = kickedOff("wipe-gone");
  // Dead, and not on the pitch (dragged off, or done away with somewhere else).
  for (const p of a.squad(1)) { kill(a.w, p); p.x = 60; p.y = -70; }
  assert.ok(until(a.g, 6, () => a.cues.includes("men_none_opp_gone")), a.cues.join(","));
  assert.ok(!a.cues.includes("men_none_opp_pitch") && !a.cues.includes("kill_pitch"));
  assert.equal(digest(a.w).facts[0], "opp_wiped_gone");
}));

test("England run short the same way; a red card or two is not 'short'", () => quick(() => {
  const a = kickedOff("wipe-eng");
  const on = a.squad(0).filter((p) => p.fb!.status === "playing");
  // Two sent off: the cards were called, nothing more is said.
  for (const p of on.slice(0, 2)) { p.fb!.status = "gone"; p.fb!.goneReason = "red"; }
  run(a.g, 6);
  assert.ok(!a.cues.some((c) => /^men_/.test(c)), a.cues.join(","));
  for (const p of on.slice(2, 4)) kill(a.w, p);
  // (Said once the substitutes for the dead are on, at the next stoppage: two cards and two dead leaves nine.)
  assert.ok(until(a.g, 120, () => a.cues.includes("men_short_eng")), a.cues.join(","));
}));

test("a dead man is never sent on as a substitute", () => quick(() => {
  const a = kickedOff("dead-sub");
  const bench = a.squad(1).filter((p) => p.fb!.status === "bench");
  assert.ok(bench.length >= 3);
  for (const p of bench) kill(a.w, p);
  for (const p of bench) assert.equal(p.fb!.status, "gone", "the dead are off the team sheet");
  for (const p of a.squad(1).filter((q) => q.fb!.status === "playing").slice(0, 3)) kill(a.w, p);
  let wrong = "", walked = 0;
  // (Men can still walk off for their own reasons, the story's burgers among them (stadium/story.ts): none is replaced.)
  a.w.bus.on((e: any) => { if (e.type === "fb_removed" && e.team === 1) walked++; });
  for (let i = 0; i < 90 * 60 && !wrong; i++) { stepGame(a.g); const z = a.squad(1).find((p) => p.dead && (p.fb!.status === "playing" || p.fb!.status === "bench")); if (z) wrong = `${z.name} is dead and ${z.fb!.status}`; }
  assert.equal(wrong, "");
  assert.equal(a.squad(1).filter((p) => p.fb!.status === "playing").length, 8 - walked);
}));

test("a stabbing in the dressing room is seen by the team, who shout and get away from it; men in play still see nothing", () => quick(() => {
  const g = createGame("dressing-room"), w = g.w, s = w.state, m = s.match!, pc = s.actors[s.stadium!.pc], said: string[] = [];
  w.bus.on((e: any) => { if (e.type === "say") said.push(e.text); });
  run(g, 3);
  assert.equal(m.phase, "pre");
  const eng = m.teams[0].squad.map((id) => s.actors[id]).filter((p) => /dress_home/.test(areaAt(p.x, p.y).id));
  assert.ok(eng.length >= 6, `England are in their dressing room before the match (${eng.length})`);
  for (const p of eng) assert.ok(offDuty(w, p));
  const v = eng[0], mates = eng.slice(1);
  pc.x = v.x + 0.8; pc.y = v.y;
  assert.ok(witnessesOf(w, pc.x, pc.y, [pc.id, v.id]).some((x) => x.fb), "team-mates count as witnesses");
  const d0 = mates.map((p) => Math.hypot(p.x - v.x, p.y - v.y));
  kill(w, v, pc);
  assert.ok(mates.some((p) => (p.npc!.scared?.until ?? 0) > s.tick), "somebody is frightened");
  assert.ok(said.some((t) => /killed|dead|insides/.test(t)), `somebody says so: ${said.slice(-3).join(" / ")}`);
  run(g, 5);
  const moved = mates.filter((p, i) => Math.hypot(p.x - v.x, p.y - v.y) > d0[i] + 1).length;
  assert.ok(moved >= Math.min(3, mates.length), `they get away from it (${moved} of ${mates.length} moved off)`);
  // In play, nobody on the pitch is a witness to anything: the football does not look up.
  assert.ok(until(g, 240, () => m.phase === "live" && m.clock > 3), "and the match still kicks off");
  const playing = m.teams[1].squad.map((id) => s.actors[id]).filter((p) => p.fb!.status === "playing");
  for (const p of playing) assert.ok(!offDuty(w, p));
}));
