// The commentary booth (WP6): ten whole matches with a clock, and the rules it has to keep.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createWorld, stepWorld } from "../src/core/world";
import { Booth, clipId, parseBank, type Said } from "../src/football/booth";
import { createMatch, TEAMS } from "../src/football/setup";
import { HL, HW } from "../src/football/config";

const RAW = JSON.parse(readFileSync(new URL("../assets/audio/commentary.json", import.meta.url), "utf8"));
const DUR = JSON.parse(readFileSync(new URL("../assets/audio/commentary.dur.json", import.meta.url), "utf8"));
const BANK = parseBank(RAW);

test("the line bank: every utterance speakable, none written twice, every score has its tag", () => {
  const seen = new Set<string>();
  for (const key in BANK.lines) for (const x of BANK.lines[key]) for (const u of x.utts) {
    assert.ok(!seen.has(u.text), `written twice: ${u.text}`); seen.add(u.text);
    assert.ok(u.text.length <= 100, `too long: ${u.text}`);
    // (An exclamation mark is allowed since 4 Dec: the owner asked for the booth "shocked", and the voices take it.)
    // (Portugal may be named: owner, 6 Dec, "it's fine if they say Portugal. The other games are going to have different mechanics".)
    assert.ok(!/[0-9()\[\]"]/.test(u.text), `not speakable as recorded: ${u.text}`);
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
  // A routine line under a goal: it finishes its sentence (owner, 6 Dec: no line is cut), its reply isn't said, and the
  // goal is called next.
  booth.cue({ key: "filler", rank: 0 }, 0); booth.tick(0);
  assert.equal(said.length, 1);
  booth.cue({ key: "goal_eng", rank: 5, tag: "sc_1_0" }, 0.5); booth.tick(0.5);
  let t0 = 0.5; while (said.length < 2 && t0 < 20) { t0 += 0.05; booth.tick(t0); }
  assert.equal(cuts, 0);
  assert.equal(said[1].key, "goal_eng");
  // The score is said at the end of the exchange, after the reply (critic, 6 Dec: between the call and the reply, it
  // was where the reply was cut off).
  let t = t0; while (booth.talking && t < 40) { t += 0.05; booth.tick(t); }
  const goalSaid = said.filter((u) => u.key === "goal_eng");
  assert.equal(goalSaid[goalSaid.length - 1].text, BANK.tags.sc_1_0.text);
  // Routine talk is not started into a busy booth, and a waiting line that goes stale is dropped.
  booth.cue({ key: "save", rank: 1 }, t);
  assert.equal(booth.log[booth.log.length - 1].dropped, "busy");
  while (booth.talking && t < 60) { t += 0.05; booth.tick(t); }
  const n = said.length;
  // (After a goal, two seconds of the crowd before anyone speaks: research, 6 Dec.)
  t += 2.4;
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
  // A goal takes over at once: the ball in the net, the scorer away celebrating, the stand up behind him, then
  // back to the ball.
  m.ball.x = HL + 0.5; m.ball.y = 2;
  bc.hear({ type: "fb_goal", t: 0, team: 0, by: eng[3].id, legit: true }, w, 1400, 1, true);
  s = bc.frame(w, 1500, true)!;
  assert.ok(Math.abs(s.x - (HL + 0.6)) < 0.01 && Math.abs(s.y - 2) < 0.01 && s.span <= 6, `the net first: ${JSON.stringify(s)}`);
  s = bc.frame(w, 1400 + 1800, true)!;
  assert.ok(Math.hypot(s.x - eng[3].x, s.y - eng[3].y) < 0.01, "then the scorer");
  s = bc.frame(w, 1400 + 1700 + 3800 + 100, true)!;
  assert.ok(Math.abs(Math.abs(s.y) - (HW + 5)) < 0.01 && s.span > 18, "then the stand");
  // (Then it pulls back off the stand: broadcast.ts release.)
  bc.frame(w, 1400 + 1700 + 3800 + 1500 + 50, true);
  // The visitors score: the net, their scorer, then England's keeper.
  const opp = Object.values(w.state.actors).find((a) => a.fb?.team === 1 && a.fb.role !== "GK")!;
  bc.hear({ type: "fb_goal", t: 0, team: 1, by: opp.id, legit: true }, w, 9000, 1, true);
  bc.frame(w, 9100, true);
  s = bc.frame(w, 9000 + 1800, true)!;
  assert.ok(Math.hypot(s.x - opp.x, s.y - opp.y) < 0.01, `their scorer: ${JSON.stringify(s)} ${opp.x},${opp.y} ${JSON.stringify(bc.shown.slice(-2))}`);
  s = bc.frame(w, 9000 + 1700 + 2700, true)!;
  const gk = Object.values(w.state.actors).find((a) => a.fb?.team === 0 && a.fb.role === "GK")!;
  // (On him, held inside the pitch: Critic, 5 Dec, the concourse behind the stand when he went for the ball.)
  assert.ok(Math.hypot(s.x - Math.max(-HL + 4, Math.min(HL - 4, gk.x)), s.y - Math.max(-HW + 3, Math.min(HW - 3, gk.y))) < 0.01, "then England's keeper");
  assert.equal(bc.shown.filter((x) => !x.more).length, 3);
  // The card held up to a man who isn't going: the referee with it up, then the man; and the killing takes it over.
  const ref = m.officials.referee;
  bc.hear({ type: "fb_ref_defied", t: 0, by: eng[4].id, on: ref, team: 0, card: "red" }, w, 20000, 1, true);
  s = bc.frame(w, 20100, true)!;
  assert.ok(Math.hypot(s.x - w.state.actors[ref].x, s.y - w.state.actors[ref].y) < 0.01);
  s = bc.frame(w, 20000 + 1400, true)!;
  assert.ok(Math.hypot(s.x - eng[4].x, s.y - eng[4].y) < 0.01);
  bc.hear({ type: "fb_stabbed", t: 0, by: eng[4].id, on: ref, team: 0, official: true, card: true, how: "throat" }, w, 22000, 1, true);
  s = bc.frame(w, 22100, true)!;
  assert.ok(Math.hypot(s.x - w.state.actors[ref].x, s.y - w.state.actors[ref].y) < 1.5 && s.span <= 10, `on the referee: ${JSON.stringify(s)}`);
  assert.ok(/^(ref_killed|stabbed)$/.test(bc.shown[bc.shown.length - 1].key));
});

test("what the booth is given for violence: the blow by its kind, the card not taken, the referee, the lion", async () => {
  const { present } = await import("../src/football/present");
  const w = createWorld("vio"), m = createMatch(w, TEAMS.ENG, TEAMS.POR, { halfTimeSeconds: 2, knockout: true });
  while (m.phase !== "live") stepWorld(w);
  const t = w.state.tick, ref = m.officials.referee, eng = Object.values(w.state.actors).filter((a) => a.fb?.team === 0 && a.fb.role !== "GK");
  const por = Object.values(w.state.actors).filter((a) => a.fb?.team === 1 && a.fb.role !== "GK");
  // A blow is one kind of moment to the camera, and said as what it was.
  for (const kind of ["punch", "kick", "headbutt"]) {
    const c = present({ type: "fb_assault", t, by: eng[0].id, on: por[0].id, team: 0, kind }, w)!;
    assert.equal(c.key, "assault"); assert.equal(c.say, `assault_${kind}`); assert.equal(c.who, por[0].id);
    assert.ok(BANK.lines[`assault_${kind}`].length >= 10, `too few lines for a ${kind}`);
  }
  assert.equal(present({ type: "fb_assault", t, by: eng[0].id, on: por[0].id, team: 0, kind: "shove" }, w)!.say, undefined);
  assert.equal(present({ type: "fb_assault", t, by: eng[0].id, on: por[0].id, team: 0, kind: "punch", fatal: true }, w), null);
  // The card not taken: its own call, and not "He is off".
  assert.equal(present({ type: "fb_foul", t, by: eng[1].id, on: por[1].id, team: 0, card: "red", defied: true }, w), null);
  let c = present({ type: "fb_ref_defied", t, by: eng[1].id, on: ref, team: 0, card: "red" }, w)!;
  assert.equal(c.key, "ref_defied"); assert.equal(c.rank, 5); assert.equal(c.who, eng[1].id); assert.equal(c.say, undefined);
  // (With a knife in his hand, the lines that say so; without one, none that say he has.)
  assert.equal(present({ type: "fb_ref_defied", t, by: eng[1].id, on: ref, team: 0, card: "red", blade: true }, w)!.say, "ref_defied_blade");
  for (const x of BANK.lines.ref_defied) for (const u of x.utts) assert.ok(!/knife|blade|armed/i.test(u.text), `a knife he may not have: ${u.text}`);
  // The referee done for it: by the blade, or floored (nothing said) and stamped flat (said when the head goes).
  assert.equal(present({ type: "fb_stabbed", t, by: eng[1].id, on: ref, team: 0, official: true, card: true, how: "gut" }, w)!.key, "ref_killed");
  assert.equal(present({ type: "fb_stabbed", t, by: eng[1].id, on: ref, team: 0, official: true, how: "gut" }, w)!.key, "stabbed_ref");
  assert.equal(present({ type: "fb_assault", t, by: eng[1].id, on: ref, team: 0, official: true, card: true, kind: "punch" }, w), null);
  assert.equal(present({ type: "fb_headstamp", t, by: eng[1].id, on: ref, team: 0, official: true, n: 1 }, w), null);
  assert.equal(present({ type: "fb_headstamp", t, by: eng[1].id, on: ref, team: 0, official: true, n: 2, final: true }, w)!.key, "ref_killed");
  assert.equal(present({ type: "fb_halted", t, reason: "ref_killed" }, w), null);
  // The next one walks on: over the body, if that is how the last one went.
  assert.equal(present({ type: "fb_ref_replaced", t, referee: m.officials.fourth }, w)!.say, undefined);
  m.refKilled = { ref, by: eng[1].id, at: t, x: 0, y: 0 };
  assert.equal(present({ type: "fb_ref_replaced", t, referee: m.officials.fourth }, w)!.say, "ref_replaced_dead");
  delete m.refKilled;
  // The lion: gone for, and finished.
  assert.equal(present({ type: "fb_stabbed", t, by: eng[2].id, on: "lenny", team: 0, what: "mascot", how: "gut" }, w)!.key, "mascot_attack");
  assert.equal(present({ type: "fb_assault", t, by: eng[2].id, on: "lenny", team: 0, what: "mascot", kind: "kick" }, w)!.key, "mascot_attack");
  assert.equal(present({ type: "fb_headstamp", t, by: eng[2].id, on: "lenny", team: 0, what: "mascot", n: 2 }, w), null);
  c = present({ type: "fb_headstamp", t, by: eng[2].id, on: "lenny", team: 0, what: "mascot", n: 3, final: true }, w)!;
  assert.equal(c.key, "mascot_killed"); assert.equal(c.rank, 5);
  // A goal's own celebration is not a second call over the goal.
  assert.equal(present({ type: "fb_celebrate", t, by: eng[3].id, team: 0, kind: "slide", why: "goal" }, w), null);
  // Every one of the new calls has enough to say.
  for (const [k, n] of [["ref_defied", 10], ["ref_defied_blade", 8], ["ref_killed", 12], ["mascot_killed", 12], ["mascot_attack", 6], ["after_kill", 12], ["stabbed", 15], ["stamp", 15], ["mutilate", 15], ["stabbed_ref", 15], ["ref_replaced_dead", 6]] as const)
    assert.ok((BANK.lines[k]?.length ?? 0) >= n, `too few lines for ${k}: ${BANK.lines[k]?.length}`);
});

test("after a killing: nothing routine over it, then the two of them try to carry on; and no living referee once he is dead", () => {
  const said: Said[] = [];
  const booth = new Booth(BANK, {}, { say: (u) => said.push(u), cut: () => { } }, { seed: "kill" });
  let t = 100;
  const run = (secs: number) => { for (let k = 0; k < secs * 20; k++) { t += 0.05; booth.tick(t, true); } };
  booth.cue({ key: "assault", say: "assault_headbutt", rank: 3, weird: 1 }, t); run(0.5);
  assert.equal(said[0].key, "assault_headbutt", "said from the finer bank");
  run(12);
  booth.cue({ key: "stabbed_throat", rank: 5, weird: 3 }, t); run(0.5);
  const kAt = t;
  assert.equal(said[said.length - 1].key, "stabbed_throat");
  // A booking and a corner, four seconds after a man's throat was cut: not said.
  run(3.5);
  booth.cue({ key: "yellow", rank: 3 }, t); booth.cue({ key: "corner", rank: 1 }, t);
  assert.equal(booth.log.filter((l) => l.dropped === "held").map((l) => l.key).join(), "yellow,corner");
  // A goal still is.
  booth.cue({ key: "goal_opp", rank: 5 }, t);
  run(20); // (the goal's exchange is not cut now, and two seconds of the crowd follow it: research, 6 Dec)
  assert.ok(said.some((u) => u.key === "goal_opp"));
  assert.ok(!said.some((u) => u.key === "yellow"));
  // And once it has gone quiet they try to carry on: once.
  const carry = said.filter((u) => u.key === "after_kill" && u.first);
  assert.equal(carry.length, 1, "one follow-up");
  assert.ok(carry[0].at - kAt > 5 && carry[0].at - kAt < 27) // (the window is longer since the goal is no longer cut short, 6 Dec);
  // After the hold, the ordinary run of things is said again.
  run(4);
  booth.cue({ key: "yellow", rank: 3 }, t); run(6);
  assert.ok(said.some((u) => u.key === "yellow"));

  // The referee dead: nothing that has him watching, booking or stopping anything.
  const w = createWorld("noref"), m = createMatch(w, TEAMS.ENG, TEAMS.POR, { halfTimeSeconds: 2, knockout: true });
  while (m.phase !== "live") stepWorld(w);
  const said2: Said[] = [], b2 = new Booth(BANK, {}, { say: (u) => said2.push(u), cut: () => { } }, { seed: "noref" });
  w.state.actors[m.officials.referee].dead = true;
  b2.hear({ type: "fb_nothing", t: w.state.tick }, w, 0);
  let t2 = 0;
  for (let i = 0; i < 40; i++) {
    b2.cue({ key: i % 2 ? "stabbed" : "assault", say: i % 2 ? undefined : "assault_punch", rank: 4, weird: 1 }, t2);
    for (let k = 0; k < 400; k++) { t2 += 0.05; b2.tick(t2, true); }
  }
  assert.ok(said2.length > 20);
  for (const u of said2) if (!/^(after_kill)/.test(u.key)) assert.ok(!/\breferee\b|\bwhistle\b|\bbooked\b|\bcard\b/i.test(u.text), `a living referee over a dead one: ${u.text}`);

  // The card held up, and the referee killed while that is still being said: the card line ends, the killing is called.
  // (Filmed 4 Dec: "He is holding the card up" went out three seconds after he was dead.)
  const said3: Said[] = [];
  let cuts = 0;
  const b3 = new Booth(BANK, {}, { say: (u) => said3.push(u), cut: () => { cuts++; } }, { seed: "defy" });
  let t3 = 10;
  b3.cue({ key: "ref_defied", rank: 5, weird: 2 }, t3);
  for (let k = 0; k < 30; k++) { t3 += 0.05; b3.tick(t3, true); }
  assert.equal(said3[said3.length - 1]?.key, "ref_defied");
  const n3 = said3.length;
  b3.cue({ key: "ref_killed", rank: 5, weird: 3 }, t3);
  for (let k = 0; k < 160; k++) { t3 += 0.05; b3.tick(t3, true); }
  // (Not cut: the sentence finishes, its reply isn't said, and the killing is called next. Owner, 6 Dec.)
  assert.equal(cuts, 0, "no sentence is cut");
  assert.ok(said3.slice(n3).every((u) => u.key === "ref_killed"), "nothing more of the card line");
  assert.equal(said3[said3.length - 1].key, "ref_killed");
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
