// The commentary booth (WP6): ten whole matches with a clock, and the rules it has to keep.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createWorld, stepWorld } from "../src/core/world";
import { Booth, clipId, parseBank, type Said } from "../src/football/booth";
import { createMatch, TEAMS } from "../src/football/setup";

const RAW = JSON.parse(readFileSync(new URL("../assets/audio/commentary.json", import.meta.url), "utf8"));
const DUR = JSON.parse(readFileSync(new URL("../assets/audio/commentary.dur.json", import.meta.url), "utf8"));
const BANK = parseBank(RAW);

test("the line bank: every utterance speakable, none written twice, every score has its tag", () => {
  const seen = new Set<string>();
  for (const key in BANK.lines) for (const x of BANK.lines[key]) for (const u of x.utts) {
    assert.ok(!seen.has(u.text), `written twice: ${u.text}`); seen.add(u.text);
    assert.ok(u.text.length <= 100, `too long: ${u.text}`);
    // (An exclamation mark is allowed since 4 Dec: the owner asked for the booth "shocked", and the voices take it.)
    assert.ok(!/[0-9()\[\]"]|Portugal/.test(u.text), `not speakable as recorded: ${u.text}`);
  }
  // (A score or a tally is said straight after the first voice: that voice has to be the lead's.)
  const tagged = ["goal_eng", "goal_opp", "og_eng", "og_opp", "goal_eng_lead", "goal_eng_level", "goal_opp_lead", "goal_opp_level", "pen_in_eng", "pen_in_opp",
    "shoot_in_eng", "shoot_in_opp", "shoot_miss_eng", "shoot_miss_opp", "shoot_run"];
  for (const k of tagged) { assert.ok(BANK.lines[k]?.length, `no lines for ${k}`); for (const x of BANK.lines[k]) assert.equal(x.utts[0].who, "A"); }
  for (const k of ["pen_out_eng", "pen_out_opp", "match_eng_pens", "match_opp_pens"]) assert.ok(BANK.lines[k]?.length, `no lines for ${k}`);
  for (let a = 0; a <= 6; a++) for (let b = 0; b <= 6; b++) if (a + b) assert.ok(BANK.tags[`pk_${a}_${b}`], `no shoot-out tally for ${a}-${b}`);
  for (let a = 0; a <= 5; a++) for (let b = 0; b <= 5; b++) if (a + b) assert.ok(BANK.tags[`sc_${a}_${b}`], `no tag for ${a}-${b}`);
  assert.equal(clipId("A", "Saved."), clipId("A", "Saved."));
  assert.notEqual(clipId("A", "Saved."), clipId("B", "Saved."));
});

test("ten matches: no silence on an obvious event, no recording twice in a match, never over each other", () => {
  let recent: string[] = [], lines = 0, obviousN = 0;
  const firsts: string[][] = [];
  for (let i = 0; i < 10; i++) {
    const w = createWorld(`booth-${i}`), m = createMatch(w, TEAMS.ENG, TEAMS.POR, { halfTimeSeconds: 2, knockout: true });
    const said: Said[] = [];
    const booth = new Booth(BANK, DUR, { say: (u) => said.push(u), cut: () => { const l = said[said.length - 1]; l.dur = Math.min(l.dur, now() - l.at); } }, { seed: `b${i}`, recent });
    const now = () => w.state.tick / 60;
    w.bus.on((e) => booth.hear(e, w, now()));
    while (m.phase !== "finished" && w.state.tick < 60 * 60 * 40) { stepWorld(w); booth.tick(now(), m.phase === "live"); }
    for (let k = 0; k < 60 * 30; k++) { w.state.tick++; booth.tick(now()); }
    // Never over each other.
    for (let k = 1; k < said.length; k++) assert.ok(said[k].at >= said[k - 1].at + said[k - 1].dur - 1e-6, `match ${i}: "${said[k].text}" started over "${said[k - 1].text}"`);
    // No recording twice (the spoken score is the score: it is said whenever it is the score).
    const clips = said.filter((u) => !Object.values(BANK.tags).some((t) => t.clip === u.clip)).map((u) => u.clip);
    assert.equal(new Set(clips).size, clips.length, `match ${i}: a line was said twice`);
    // No silence on an obvious event.
    const lost = booth.log.filter((l) => l.obvious && l.dropped);
    assert.deepEqual(lost.map((l) => `${l.key}:${l.dropped}`), [], `match ${i}: obvious events with nothing said`);
    const late = booth.log.filter((l) => l.obvious && l.said !== undefined && l.said - l.at > 12);
    assert.deepEqual(late.map((l) => l.key), [], `match ${i}: said too late`);
    obviousN += booth.log.filter((l) => l.obvious).length; lines += said.length;
    firsts.push(said.filter((u) => u.first).map((u) => u.clip));
    recent = booth.recent;
  }
  // From one match to the next, as little as possible is heard again.
  let again = 0, all = 0;
  for (let i = 1; i < firsts.length; i++) { const prev = new Set(firsts[i - 1]); for (const c of firsts[i]) { all++; if (prev.has(c)) again++; } }
  console.log(`  ${lines} utterances in ten matches (${(lines / 10).toFixed(0)} a match), ${obviousN} obvious events, ${again} of ${all} exchanges heard in the match before`);
  // (A match with nothing strange in it has only the straight half of the bank to draw on.)
  assert.ok(again / all < 0.45, "too much of one match is heard again in the next");
});

test("priorities, interruption, expiry", () => {
  const said: Said[] = []; let cuts = 0;
  const booth = new Booth(BANK, {}, { say: (u) => said.push(u), cut: () => cuts++ }, { seed: "p" });
  // A routine line is cut off by a goal.
  booth.cue({ key: "filler", rank: 0 }, 0); booth.tick(0);
  assert.equal(said.length, 1);
  booth.cue({ key: "goal_eng", rank: 5, tag: "sc_1_0" }, 0.5); booth.tick(0.5);
  assert.equal(cuts, 1);
  booth.tick(0.9);
  assert.equal(said[1].key, "goal_eng");
  // The score is said straight after the first voice.
  let t = 0.9; while (said.length < 3 && t < 30) { t += 0.05; booth.tick(t); }
  assert.equal(said[2].text, BANK.tags.sc_1_0.text);
  // Routine talk is not started into a busy booth, and a waiting line that goes stale is dropped.
  booth.cue({ key: "save", rank: 1 }, t);
  assert.equal(booth.log[booth.log.length - 1].dropped, "busy");
  while (booth.talking && t < 60) { t += 0.05; booth.tick(t); }
  const n = said.length;
  booth.cue({ key: "yellow", rank: 3 }, t); booth.cue({ key: "red", rank: 5 }, t);
  booth.tick(t + 0.5);
  assert.equal(said[n].key, "red", "the higher rank goes first");
  for (let k = 0; k < 400; k++) { t += 0.05; if (k === 2) booth.cue({ key: "post", rank: 2 }, t); booth.tick(t); }
  assert.ok(said.some((u) => u.key === "yellow"));
  booth.cue({ key: "exploded", rank: 4 }, t); booth.tick(t + 0.4); booth.cue({ key: "bar", rank: 2 }, t + 0.5);
  for (let k = 0; k < 200; k++) { t += 0.1; booth.tick(t); }
  assert.ok(booth.log.some((l) => l.key === "bar" && l.dropped === "expired"));
});

test("the broadcast camera: one shot at a time, only a higher rank replaces it, nothing unless he is sat watching", async () => {
  const { Broadcast } = await import("../src/view/broadcast");
  const w = createWorld("bc"), m = createMatch(w, TEAMS.ENG, TEAMS.POR, { halfTimeSeconds: 2, knockout: true });
  while (m.phase !== "live") stepWorld(w);
  const eng = Object.values(w.state.actors).filter((a) => a.fb?.team === 0 && a.fb.role !== "GK"), bc = new Broadcast();
  // Not watching: no shot.
  bc.hear({ type: "fb_goal", t: 0, team: 0, by: eng[0].id, legit: true }, w, 0, 1, false);
  assert.equal(bc.frame(w, 10, true), null);
  // A booking: on the man booked.
  bc.hear({ type: "fb_foul", t: 0, team: 0, by: eng[1].id, card: "yellow" }, w, 1000, 1, true);
  let s = bc.frame(w, 1100, true)!;
  assert.ok(Math.hypot(s.x - eng[1].x, s.y - eng[1].y) < 0.01);
  assert.ok(bc.takeCut()); assert.ok(!bc.takeCut());
  // Something lesser meanwhile is not shown now, and not shown afterwards either.
  bc.hear({ type: "fb_injury", t: 0, id: eng[2].id, leaves: false }, w, 1200, 1, true);
  s = bc.frame(w, 1300, true)!;
  assert.ok(Math.hypot(s.x - eng[1].x, s.y - eng[1].y) < 0.01);
  // A goal takes over at once: the scorer, then back to the ball.
  bc.hear({ type: "fb_goal", t: 0, team: 0, by: eng[3].id, legit: true }, w, 1400, 1, true);
  s = bc.frame(w, 1500, true)!;
  assert.ok(Math.hypot(s.x - eng[3].x, s.y - eng[3].y) < 0.01);
  assert.equal(bc.frame(w, 1400 + 3650, true), null);
  // The visitors score: their scorer, then England's keeper.
  const opp = Object.values(w.state.actors).find((a) => a.fb?.team === 1 && a.fb.role !== "GK")!;
  bc.hear({ type: "fb_goal", t: 0, team: 1, by: opp.id, legit: true }, w, 9000, 1, true);
  bc.frame(w, 9100, true);
  s = bc.frame(w, 9000 + 2400, true)!;
  const gk = Object.values(w.state.actors).find((a) => a.fb?.team === 0 && a.fb.role === "GK")!;
  assert.ok(Math.hypot(s.x - gk.x, s.y - gk.y) < 0.01);
  assert.equal(bc.frame(w, 9000 + 2300 + 1900 + 50, true), null);
  assert.equal(bc.shown.length, 3);
});

test("a shoot-out can be followed by ear, and a penalty gets its outcome", async () => {
  const { present } = await import("../src/football/present");
  const w = createWorld("pk"), m = createMatch(w, TEAMS.ENG, TEAMS.POR, { halfTimeSeconds: 2, knockout: true });
  while (m.phase !== "live") stepWorld(w);
  const t = w.state.tick;
  // Open play: the kick is remembered, and what follows is called as the penalty's outcome.
  assert.equal(present({ type: "fb_shot", t, kind: "penalty", team: 0, by: "x" }, w), null);
  assert.equal(present({ type: "fb_save", t: t + 40, by: "k" }, w)!.key, "pen_out_eng");
  assert.equal(present({ type: "fb_save", t: t + 80, by: "k" }, w)!.key, "save");
  present({ type: "fb_shot", t: t + 100, kind: "penalty", team: 1, by: "x" }, w);
  m.score = [0, 1];
  const g = present({ type: "fb_goal", t: t + 130, team: 1, by: "x", legit: true }, w)!;
  assert.equal(g.key, "pen_in_opp"); assert.equal(g.tag, "sc_0_1");
  // A goal is called for what it does to the tie.
  m.score = [1, 1]; assert.equal(present({ type: "fb_goal", t: t + 900, team: 0, by: "x", legit: true }, w)!.key, "goal_eng_level");
  m.score = [2, 1]; assert.equal(present({ type: "fb_goal", t: t + 1900, team: 0, by: "x", legit: true }, w)!.key, "goal_eng_lead");
  m.score = [3, 1]; assert.equal(present({ type: "fb_goal", t: t + 2900, team: 0, by: "x", legit: true }, w)!.key, "goal_eng");
  // The shoot-out: whose kick, whether it went in, the count; and a run of them not scored is remarked on once.
  present({ type: "fb_shootout_start", t }, w);
  const k = (team: number, scored: boolean, tally: number[]) => present({ type: "fb_shootout_kick", t, by: "x", team, scored, tally }, w)!;
  let c = k(0, true, [1, 0]); assert.equal(c.key, "shoot_in_eng"); assert.equal(c.tag, "pk_1_0");
  c = k(1, false, [1, 0]); assert.equal(c.key, "shoot_miss_opp");
  c = k(0, false, [1, 0]); assert.equal(c.key, "shoot_miss_eng");
  c = k(1, false, [1, 0]); assert.equal(c.key, "shoot_run");
  c = k(0, false, [1, 0]); assert.equal(c.key, "shoot_miss_eng");
  c = k(1, true, [1, 1]); assert.equal(c.key, "shoot_in_opp"); assert.equal(c.tag, "pk_1_1");
});
