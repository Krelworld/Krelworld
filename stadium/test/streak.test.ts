// Owner, 4 Dec: "if you streak naked on pitch you just get detained and it's noted by commentators and the news
// reader afterwards, with footage, and everyone noting how 'small' your 'willy' is". The streak (stadium/naked.ts),
// the catch (security.ts), what the booth is asked to say (football/present.ts) and what the evening reads out
// (aftermath.ts). The tackle itself and the footage are the view's: filmed, not tested here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dispatch } from "../src/core/verbs";
import { parseBank } from "../src/football/booth";
import { present } from "../src/football/present";
import { bulletin, digest, LINES, type Digest } from "../src/stadium/aftermath";
import { createGame, stepGame } from "../src/stadium/game";
import { areaAt, setPace } from "../src/stadium/layout";
import { isNaked, NAKED_SHOUTS, PLAYER_SHOUTS, WOMEN_SHOUTS } from "../src/stadium/naked";
import { newsReport } from "../src/stadium/news";
import { whatItDoes } from "../src/stadium/outcomes";

function setup(seed: string) {
  setPace({ kickoffAt: 60, calm: true });
  const g = createGame(seed), w = g.w, s = w.state, m = s.match!, st = s.stadium!, pc = s.actors[st.pc];
  for (let i = 0; i < 200 * 60 && m.phase === "pre"; i++) stepGame(g);
  for (let i = 0; i < 600; i++) stepGame(g);
  st.admitted = true;
  const ev: any[] = [], cues: string[] = [];
  w.bus.on((e: any) => { ev.push({ ...e, at: s.tick }); const c = present(e, w); if (c && /^(streak|halt|invasion)/.test(c.key)) cues.push(`${c.key}:${c.rank}`); });
  const of = (type: string) => ev.filter((e) => e.type === type);
  return { g, w, s, m, st, pc, ev, cues, of };
}

test("streaking: the match stops, the stewards bring him down, and it is the cabin: dressed there, let out, not arrested", () => {
  const t = setup("streak-a"), { g, w, s, m, st, pc } = t;
  // By the touchline, in his own clothes: the button says what it will get him before he presses it.
  pc.x = 0; pc.y = 26;
  const does = whatItDoes(w, pc, { label: "", priority: 1, action: { verb: "strip", actor: pc.id } });
  assert.match(does, /match stops/); assert.match(does, /cabin/); assert.match(does, /[Ee]veryone sees/);
  const shirt = pc.worn.inner ?? pc.worn.outer;
  assert.ok(shirt, "he starts in a shirt");
  assert.equal(dispatch(w, { verb: "strip", actor: pc.id }).ok, true);
  assert.ok(isNaked(pc));
  // On he goes, and round in circles until somebody has him.
  const t0 = s.tick;
  let looked = 0;
  for (let i = 0; i < 60 * 60 && !st.custody && !st.ending; i++) {
    if (pc.y > 2) { pc.moveX = 0; pc.moveY = -1; } else { pc.moveX = Math.sin(s.tick / 60); pc.moveY = Math.cos(s.tick / 60); }
    pc.speed = 3.4;
    stepGame(g);
    if (m.halted === "streaker") for (const id in s.actors) { const a = s.actors[id]; if (a.fb?.status === "playing" && Math.hypot(a.x - pc.x, a.y - pc.y) < 6 && Math.hypot(a.vx, a.vy) < 0.01 && Math.abs(Math.atan2(pc.y - a.y, pc.x - a.x) - a.facing) < 0.01) looked++; }
  }
  assert.equal(t.of("streak").length, 1, "one streak");
  assert.ok(t.of("fb_halted").some((e) => e.reason === "streaker"), "play is stopped for him");
  assert.ok(looked > 0, "the footballers nearest him stand and look");
  const said = t.of("say").filter((e) => s.actors[e.by]?.fb).map((e) => e.text);
  assert.ok(said.some((l) => PLAYER_SHOUTS.includes(l)), "and one of them says something");
  // Caught: a tackle, and detention. Never an arrest, never the armed police.
  const caught = t.of("caught").find((e) => e.who === pc.id)!;
  assert.ok(caught, `caught within a minute (${(s.tick - t0) / 60}s)`);
  assert.equal(caught.intent, "detain");
  assert.equal(caught.tackle, true);
  assert.equal(s.actors[caught.by].npc!.job, "pitchsteward", "by a pitch steward");
  assert.ok(st.custody, "held in the cabin");
  assert.equal(areaAt(pc.x, pc.y).id, "cabin");
  assert.equal(st.ending, null);
  assert.ok(!st.flags.armedAt, "nobody rang for the armed police");
  assert.equal(t.of("arrested").length, 0);
  stepGame(g);
  const over = t.of("streak_over")[0];
  assert.ok(over?.caught, "the streak ended in a catch");
  assert.equal(m.halted, null, "and play goes on");
  // What the booth was asked to say: the streak (not "we have not been told why", not "a supporter is on the
  // pitch"), and that he was caught.
  assert.equal(t.cues[0], "streak:4");
  assert.ok(t.cues.includes("streak_caught:4"));
  assert.ok(!t.cues.some((c) => /^(halt|invasion)/.test(c)), t.cues.join(" "));
  // In the cabin: his clothes come in after him, nobody adds to his stay for having nothing on, and he is let out.
  const until = st.custody!.until;
  for (let i = 0; i < 60 * 12; i++) stepGame(g);
  assert.ok(!pc.naked, "dressed in the cabin");
  assert.ok(Object.values(pc.worn).includes(shirt), "in his own shirt, fetched off the pitch");
  assert.equal(st.custody!.until, until, "no time added");
  assert.equal(st.incidents.filter((i) => i.what === "indecent exposure").length, 1, "one offence, however many saw it");
  for (let i = 0; i < 60 * 60 && st.custody; i++) stepGame(g);
  const end = t.of("custody_end")[0];
  assert.ok(end && !end.escaped, "time served");
  assert.equal(st.ending, null, "and the day goes on");
  assert.ok(Object.values(pc.worn).includes(shirt), "the steward did not take his shirt back off him");
  assert.ok(st.wanted.every((x) => x.until <= s.tick), "nobody is looking for him");
  // The evening has it.
  const d = digest(w);
  assert.ok(d.facts.includes("streak"));
  assert.equal(d.look, "plain");
  const keys = bulletin(d).studio.map((b) => b.key);
  assert.ok(keys.includes("f_streak") && keys.indexOf("f_streak_size") === keys.indexOf("f_streak") + 1, keys.join(" "));
  assert.ok(newsReport(w).lines.some((l) => /naked man/.test(l) && /one word/.test(l)));
  assert.ok(!newsReport(w).lines.some((l) => /A spectator ran onto the pitch/.test(l)), "the paper says it once");
});

test("off the pitch before they have him: he got away, and once he is dressed nobody is looking for a naked man", () => {
  const t = setup("streak-b"), { g, w, s, m, st, pc } = t;
  pc.x = 0; pc.y = 24;
  assert.equal(dispatch(w, { verb: "strip", actor: pc.id }).ok, true);
  for (let i = 0; i < 90; i++) { pc.moveX = 0; pc.moveY = -1; pc.speed = 3.4; stepGame(g); }
  assert.equal(m.halted, "streaker");
  assert.ok(st.wanted.some((x) => x.what === "indecent exposure" && x.until > s.tick), "a description is going round");
  // Out of the ground altogether, and his trousers back up.
  pc.x = -40; pc.y = 70; pc.moveX = pc.moveY = 0;
  for (let i = 0; i < 5; i++) stepGame(g);
  const over = t.of("streak_over")[0];
  assert.ok(over && !over.caught);
  assert.ok(t.cues.includes("streak_away:4"));
  assert.equal(m.halted, null);
  assert.equal(dispatch(w, { verb: "dress", actor: pc.id }).ok, true);
  for (let i = 0; i < 5; i++) stepGame(g);
  assert.ok(!st.wanted.some((x) => x.what === "indecent exposure" && x.until > s.tick), "it described a naked man");
  assert.equal(st.ending, null);
  assert.ok(digest(w).facts.includes("streak"));
});

test("the news always reads the streak: among the two worst, or last, as the and-finally; then the size of it", () => {
  const base = (facts: string[], win = true): Digest => ({ round: "qf", win, pens: false, forfeit: false, facts, look: "plain" });
  for (const win of [true, false]) {
    const first = bulletin(base(["streak", "flares"], win)).studio.map((b) => b.key);
    assert.deepEqual(first.slice(first.indexOf("f_streak"), first.indexOf("f_streak") + 2), ["f_streak", "f_streak_size"]);
    assert.ok(!first.includes("and_finally"));
    const last = bulletin(base(["killed_many", "riot", "flares", "streak"], win)).studio;
    assert.deepEqual(last.slice(-4, -1).map((b) => b.key), ["and_finally", "f_streak", "f_streak_size"]);
    // (Both lines are read over the same footage: they name the same fact.)
    assert.deepEqual(last.slice(-3, -1).map((b) => b.fact), ["streak", "streak"]);
    assert.ok(!bulletin(base(["killed_many", "riot", "flares"], win)).studio.some((b) => /streak|finally/.test(b.key)));
  }
  assert.match(LINES.f_streak_size.text, /small/);
  assert.equal(LINES.f_streak_size.who, "pen");
  assert.equal(LINES.sz_streak.who, "w");
  assert.match(LINES.sz_streak.text, /small/);
});

test("the booth has plenty to say about it, and the crowd and the players have more", () => {
  const bank = parseBank(JSON.parse(readFileSync(new URL("../assets/audio/commentary.json", import.meta.url), "utf8")));
  assert.ok(bank.lines.streak.length >= 12);
  assert.ok(bank.lines.streak_caught.length >= 3);
  assert.ok(bank.lines.streak_away.length >= 3);
  // Two voices every time: the lead keeps to protocol, and the reply is the co-commentator's.
  for (const k of ["streak", "streak_caught", "streak_away"]) for (const x of bank.lines[k]) { assert.equal(x.utts.length, 2); assert.equal(x.utts[0].who, "A"); assert.equal(x.utts[1].who, "B"); }
  // Something for him at every stage of the afternoon.
  for (const k of ["streak", "streak_caught", "streak_away"]) for (const tier of [0, 1, 2]) assert.ok(bank.lines[k].some((x) => x.tier === tier), `${k} tier ${tier}`);
  const all = [...NAKED_SHOUTS, ...WOMEN_SHOUTS, ...PLAYER_SHOUTS];
  assert.equal(new Set(all).size, all.length, "no line twice");
  assert.ok(PLAYER_SHOUTS.length >= 6);
});
