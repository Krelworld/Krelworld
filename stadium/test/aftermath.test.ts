// After the match (WP8): the evening news made from the day, the home interlude's outcomes, and what carries on.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { applyHome, bulletin, digest, HOME_DEFAULT, homeCarry, homeNews, kidsScene, LINES, STRAPS, type Digest, type HomeResult } from "../src/stadium/aftermath";
import { afterMatch, newCampaign } from "../src/stadium/campaign";
import { createGame, stepGame } from "../src/stadium/game";
import { newsReport } from "../src/stadium/news";

const FACTS = Object.keys(STRAPS).filter((k) => k !== "none");
const base = (o: Partial<Digest> = {}): Digest => ({ round: "qf", win: true, pens: false, forfeit: false, facts: [], look: "plain", ...o });
const OUTCOMES: HomeResult[] = [
  { how: "watched", shez: true, officer: false, shots: 0 },
  { how: "spared", shez: true, officer: true, shots: 0 },
  { how: "shot", shez: true, officer: false, shots: 1 },
  { how: "shot", shez: false, officer: false, shots: 1 },
  { how: "shot", shez: false, officer: false, shots: 2 },
];

test("every fact the day can produce has a line to read and a strap to show", () => {
  for (const k of FACTS) { assert.ok(LINES[`f_${k}`], `no line for ${k}`); assert.ok(STRAPS[k].length <= 30, `strap too long: ${STRAPS[k]}`); }
  assert.ok(LINES.f_none);
});

test("every bulletin is made only of recorded lines, whatever the day was", () => {
  let n = 0;
  for (const round of ["qf", "sf", "final"] as const) for (const win of [true, false]) for (const pens of [false, true]) for (const forfeit of [false, true])
    for (const look of ["plain", "dress", "face", "lion", "naked"] as const) for (const facts of [[], FACTS.slice(0, 1), FACTS.slice(3, 8), FACTS]) for (const salt of [0, 1, 2, 3, 7]) {
      const b = bulletin(base({ round, win, pens, forfeit, look, facts }), salt);
      for (const beat of [...b.studio, ...b.phone]) { assert.ok(LINES[beat.key], `bulletin uses a line that does not exist: ${beat.key}`); n++; }
      // England's result is the story: it comes first, and what else happened is kept to a few afterthoughts.
      assert.match(b.studio[0].key, /^head_/);
      // (A streak is always read, with what the police say of it: among the two, or last, as the "and finally".)
      const read = [...new Set(b.studio.filter((x) => x.fact && x.fact !== "none").map((x) => x.fact!))];
      assert.ok(read.length <= 2 || (read.length === 3 && read[2] === "streak"), read.join(" "));
      assert.equal(read.includes("streak"), facts.includes("streak"));
      // Nobody speaks twice running with the same line, and no line is read twice in one bulletin.
      const keys = [...b.studio, ...b.phone].map((x) => x.key);
      assert.equal(new Set(keys).size, keys.length, `a line repeats: ${keys.join(" ")}`);
    }
  assert.ok(n > 1000);
});

test("after a win the police seek a fat, bald England fan, described as he was last seen; after a defeat he is blamed", () => {
  for (const look of ["plain", "dress", "face", "lion", "naked"] as const) {
    const b = bulletin(base({ look }));
    assert.equal(b.phone[0].key, `seek_${look}`);
    assert.match(LINES[b.phone[0].key].text, /fat, bald England fan/);
  }
  const out = bulletin(base({ win: false }));
  assert.equal(out.phone[0].key, "blame");
  assert.match(LINES.blame.text, /fat, bald England fan/);
  const fin = bulletin(base({ round: "final" })).studio;
  assert.equal(fin[fin.length - 1].key, "bye_final");
});

test("a quiet day is reported as suspicious; a busy one leads with the worst of it", () => {
  assert.ok(bulletin(base()).studio.some((b) => b.key === "f_none"));
  const b = bulletin(base({ facts: ["killed_many", "riot", "flares", "bet"] }));
  assert.deepEqual(b.studio.filter((x) => x.fact).map((x) => x.fact), ["killed_many", "riot"]);
  assert.equal(b.studio[b.studio.length - 1].key, "bye_win");
});

test("every line has its recording, and the recording is of the line as written", () => {
  const rec = JSON.parse(readFileSync("assets/audio/evening.rec.json", "utf8")) as Record<string, string>;
  // Written, and waiting for the session that records (they show as text until then). Once one is recorded this
  // fails until it is taken off the list.
  const PENDING = ["f_streak_size", "and_finally", "sz_streak"];
  for (const k of PENDING) assert.ok(LINES[k] && !existsSync(`assets/audio/ev_${k}.mp3`), `${k} is recorded now: take it off PENDING`);
  for (const [k, l] of Object.entries(LINES)) {
    if (PENDING.includes(k)) continue;
    assert.ok(existsSync(`assets/audio/ev_${k}.mp3`), `no recording for ${k}`);
    assert.ok(rec[k]?.endsWith(l.text), `the recording of ${k} is of different words: run tools/evening.py`);
  }
});

test("the day's events are counted as they happen, and the digest puts the worst first", () => {
  const g = createGame("aftermath-1");
  const w = g.w, st = w.state.stadium!;
  w.bus.emit({ type: "flayed", t: 1, by: st.pc, who: "x" });
  w.bus.emit({ type: "fb_ball_exploded", t: 2 });
  w.bus.emit({ type: "ball_fired", t: 3, kind: "chocolate" });
  w.bus.emit({ type: "killed", t: 4, who: "a", stamp: true });
  w.bus.emit({ type: "killed", t: 5, who: "b", stamp: true });
  w.bus.emit({ type: "killed", t: 6, who: st.pc, fall: true });
  st.flags.flares = 2; st.flags.riotGlass = 1; st.flags.riotLion = 1;
  assert.equal(st.flags.tl_stamped, 2);
  const d = digest(w);
  assert.deepEqual(d.facts, ["killed_many", "face", "riot", "ball_exploding", "ball_chocolate", "flares"]);
  st.flags.riotMilk = 1;
  assert.deepEqual(digest(w).facts.slice(0, 4), ["killed_many", "face", "riot", "milk"]);
  assert.equal(d.round, "qf");
  // The tally is part of the saved day: a checkpoint keeps it.
  assert.equal(structuredClone(w.state).stadium!.flags.tl_flayed, 1);
});

test("a day on which he did nothing has nothing to report, and the paper still comes out", () => {
  const g = createGame("aftermath-2");
  for (let i = 0; i < 600; i++) stepGame(g);
  const d = digest(g.w);
  assert.deepEqual(d.facts, []);
  assert.equal(d.look, "plain");
  assert.ok(newsReport(g.w).lines.length > 0);
});

test("the paper knows about the glass and the lion", () => {
  const g = createGame("aftermath-3");
  g.w.state.stadium!.flags.riotGlass = 1; g.w.state.stadium!.flags.riotLion = 1;
  assert.ok(newsReport(g.w).lines.some((l) => /Lenny/.test(l) && /glass/.test(l)));
});

test("every way the bedroom can go has something to tell the kids, the paper and the next match", () => {
  for (const h of OUTCOMES) {
    const ks = kidsScene(h);
    assert.ok(ks.length >= 2);
    for (const k of ks) assert.ok(LINES[k], k);
    // A child asks; he answers. The children are told nothing of the bedroom.
    assert.ok(["jr", "scr"].includes(LINES[ks[0]].who));
    assert.equal(LINES[ks[ks.length - 1]].who, "g");
    for (const k of ks) assert.doesNotMatch(LINES[k].text, /bedroom|shot|gun|naked|statement/i);
    assert.ok(homeNews(h).startsWith("In Basildon"));
    assert.ok(homeCarry(h).length > 20);
  }
  assert.notDeepEqual(kidsScene(OUTCOMES[0]), kidsScene(OUTCOMES[1]));
  assert.notDeepEqual(kidsScene(OUTCOMES[2]), kidsScene(OUTCOMES[3]));
  assert.equal(kidsScene(OUTCOMES[4]).length, 3);
});

test("the flags carry to the semi-final: who is alive, how wanted he is, and the helmet", () => {
  const g = createGame("aftermath-4");
  g.w.state.match!.score = [2, 0];
  const won = afterMatch(g.campaign, g.w, "test");
  assert.equal(won.fixture, 1);
  const spared = applyHome({ ...won, notoriety: 1 }, OUTCOMES[1]);
  assert.ok(spared.stash.includes("police_hat"));
  assert.equal(spared.notoriety, 0);
  assert.deepEqual(spared.home, OUTCOMES[1]);
  assert.equal(applyHome({ ...won, notoriety: 0 }, OUTCOMES[0]).notoriety, 0);
  assert.equal(applyHome({ ...won, notoriety: 0 }, OUTCOMES[2]).notoriety, 1);
  assert.equal(applyHome({ ...won, notoriety: 0 }, OUTCOMES[4]).notoriety, 2);
  assert.equal(applyHome({ ...won, notoriety: 3 }, OUTCOMES[4]).notoriety, 3);
  assert.equal(applyHome(won, OUTCOMES[3]).home!.shez, false);
  // The original is not changed, and the semi-final starts with the flags on its campaign, and keeps them after it.
  assert.equal(won.home, undefined);
  const dead = applyHome(won, OUTCOMES[4]);
  const sf = createGame("aftermath-5", "sf", dead);
  assert.equal(sf.campaign.home!.shez, false);
  assert.equal(sf.campaign.home!.officer, false);
  sf.w.state.match!.score = [1, 0];
  assert.deepEqual(afterMatch(sf.campaign, sf.w, "test").home, OUTCOMES[4]);
  // A campaign from before there was an evening has no flags, and starts as it always did.
  assert.equal(newCampaign().home, undefined);
  assert.equal(HOME_DEFAULT.how, "watched");
});
