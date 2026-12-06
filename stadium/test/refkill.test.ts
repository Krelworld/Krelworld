// Owner, 4 Dec: "the referee killing as a set piece". The referee books or sends off a man with a blade, or one on
// the KILL talk; now and then the man doesn't go: the card stays up, he comes back and does the referee, play stops,
// and the fourth official walks on to take it over (football/authority.ts defies, ai.ts defying and refKilled,
// stadium/fstates.ts). It comes out of the states the side is in, with a chance: not every card, and never in a match
// nobody has got at.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnItem } from "../src/core/items";
import { createGame, stepGame } from "../src/stadium/game";
import { setPace } from "../src/stadium/layout";
import { setManState, setState } from "../src/stadium/fstates";
import { createWorld, stepWorld } from "../src/core/world";
import { createMatch, TEAMS } from "../src/football/setup";

const TYPES = /^(fb_rage|killed|fb_ref_defied|fb_ref_killed|fb_ref_replaced|fb_halted|fb_resumed|fb_foul|fb_stabbed|fb_assault|fb_headstamp|fb_goal|fb_celebrate|fb_kickoff)$/;

function run(seed: string, mins: number, knives: number, got: boolean, stop: (ev: any[]) => boolean) {
  setPace({ kickoffAt: 60, calm: true });
  const g = createGame(seed), w = g.w, s = w.state, m = s.match!;
  for (let i = 0; i < 200 * 60 && m.phase === "pre"; i++) stepGame(g);
  const men = m.teams[0].squad.filter((id) => s.actors[id].fb?.status === "playing" && s.actors[id].fb?.role !== "GK");
  if (got) {
    setState(w, "hyper", 0, 0, "test");
    setManState(w, "talk", "kill", 0, men, "test", "test");
    for (let i = 0; i < knives; i++) spawnItem(s, "knife", { k: "hand", a: men[(4 + 2 * i) % men.length] });
  }
  const ev: any[] = [], first = m.officials.referee;
  w.bus.on((e: any) => { if (TYPES.test(e.type)) ev.push({ ...e, at: s.tick, status: e.by ? s.actors[e.by]?.fb?.status : undefined }); });
  for (let i = 0; i < mins * 3600 && m.phase !== "finished" && !stop(ev); i++) stepGame(g);
  return { ev, s, m, first };
}
const done = (ev: any[]) => { const k = ev.find((e) => e.type === "fb_ref_killed"); return !!k && ev.some((e) => e.type === "fb_resumed" && e.at > k.at); };

function setPiece(seed: string, knives: number, how: "stab" | "stamp") {
  const { ev, s, m, first } = run(seed, 5, knives, true, done);
  const defied = ev.find((e) => e.type === "fb_ref_defied"), killed = ev.find((e) => e.type === "fb_ref_killed");
  assert.ok(defied, "a card was not taken");
  assert.ok(killed, "and the referee was done for it");
  const man = s.actors[defied.by];
  assert.equal(man.fb!.team, 0);
  assert.equal(defied.on, first);
  // The card was shown (and said as not taken), and he was not sent off by it.
  const shown = ev.find((e) => e.type === "fb_foul" && e.defied && e.by === defied.by);
  assert.ok(shown && shown.at === defied.at && shown.card === defied.card, "the card is up");
  // The card is held up for a second and a half at the least before he gets there.
  assert.equal(killed.by, defied.by); assert.equal(killed.on, first); assert.equal(killed.how, how);
  const secs = (killed.at - defied.at) / 60;
  assert.ok(secs >= 1.5 && secs < 9, `card to killing: ${secs.toFixed(1)} s`);
  if (how === "stab") assert.ok(ev.some((e) => e.type === "fb_stabbed" && e.on === first && e.card && e.official && e.at === killed.at));
  else {
    // No blade: floored, and stamped till the head goes.
    assert.ok(ev.some((e) => e.type === "fb_assault" && e.on === first && e.card && e.at > defied.at && e.at < killed.at), "floored first");
    const stamps = ev.filter((e) => e.type === "fb_headstamp" && e.on === first);
    assert.equal(stamps.length, 3); assert.ok(stamps[2].final);
    assert.ok(s.actors[first].splat, "his head has gone");
  }
  assert.ok(s.actors[first].dead, "the referee is dead");
  // Play stops on it, and nothing is played till the next one has walked on to the body.
  const halt = ev.find((e) => e.type === "fb_halted" && e.reason === "ref_killed");
  assert.ok(halt && halt.at === killed.at, "play stops");
  const next = ev.find((e) => e.type === "fb_ref_replaced" && e.at > killed.at);
  assert.ok(next, "the fourth official takes over");
  assert.ok((next.at - killed.at) / 60 >= 3 && (next.at - killed.at) / 60 < 6, "after a look at the body");
  assert.notEqual(m.officials.referee, first);
  assert.ok(!s.actors[m.officials.referee].dead);
  const on = ev.find((e) => e.type === "fb_resumed" && e.at > killed.at);
  assert.ok(on && on.at > next.at && (on.at - killed.at) / 60 < 27, "and play goes on");
  assert.ok(!ev.some((e) => (e.type === "fb_goal" || e.type === "fb_kickoff") && e.at > killed.at && e.at < on.at), "nothing is played over the body");
  assert.equal(m.halted, null);
  assert.equal(m.defy, undefined);
  // The man who did it was never sent off by the card he didn't take.
  assert.ok(!ev.some((e) => e.type === "fb_foul" && e.by === defied.by && e.at >= defied.at && e.at <= on.at && !e.defied && /red|second/.test(e.card ?? "")));
  return ev;
}

test("a man with a blade is shown the card, does not go, and does the referee; the fourth official walks on", () => {
  // ("pr-f" since 6 Dec: on "pr-b" he stamped instead; the story's beats moved the dice. "pr-a" since 6 Dec, late: the
  // clock slowing while things play out moved them again, and on "pr-f" the referee was knifed in open play instead.)
  const ev = setPiece("pr-a", 3, "stab");
  // With a chance: a card had been taken like any other before that one.
  const defied = ev.find((e) => e.type === "fb_ref_defied");
  assert.ok(ev.some((e) => e.type === "fb_foul" && !e.defied && e.card && e.card !== "none" && e.at < defied.at), "not every card");
});

test("no blade, on the KILL talk: he floors the referee and stamps on his head till it goes", () => {
  // ("rk-a" since 6 Dec, late: the slower clock moved the dice and on "rk-b" no card was refused; seven seeds of eight do.)
  setPiece("rk-a", 0, "stamp");
});

test("a side nobody has got at takes its cards", () => {
  const { ev } = run("pr-b", 3, 0, false, () => false);
  assert.ok(!ev.some((e) => /^fb_ref_(defied|killed)$/.test(e.type)));
});

// Owner, 4 Dec: goals need "momentum: ball into net, cheering, celebrations" (football/prep.ts celebrateGoal).
test("a goal: the scorer is away celebrating it, the nearest of his side pile on, and the kick-off waits for them", () => {
  const w = createWorld("booth-0"), m = createMatch(w, TEAMS.ENG, TEAMS.POR, { halfTimeSeconds: 2, knockout: true }), s = w.state;
  const ev: any[] = [];
  w.bus.on((e: any) => { if (TYPES.test(e.type)) ev.push({ ...e, at: s.tick }); });
  let goal: any, close = 99;
  while (m.phase !== "finished" && s.tick < 60 * 60 * 12) {
    stepWorld(w);
    goal ??= ev.find((e) => e.type === "fb_goal" && e.legit !== false);
    if (goal && s.tick === goal.at + 60 * 3.5) {
      assert.equal(m.phase, "goal_pause", "still celebrating three and a half seconds on");
      const pile = Object.values(s.actors).filter((a) => a.fb?.partyKind === "pile" && (a.fb.partyUntil ?? 0) > s.tick);
      assert.ok(pile.length >= 2, "men have gone after him");
      close = Math.min(...pile.map((a) => Math.hypot(a.x - m.party!.x, a.y - m.party!.y)));
    }
    if (goal && ev.some((e) => e.type === "fb_kickoff" && e.at > goal.at)) break;
  }
  assert.ok(goal, "a goal");
  const c = ev.filter((e) => e.type === "fb_celebrate" && e.why === "goal" && e.by === goal.by && e.at === goal.at);
  assert.ok(c.length === 2 && /^(slide|plane|flag|shirt)$/.test(c[0].kind) && c[1].kind === "pile" && c[1].n >= 2, "his own celebration, and the pile-on");
  assert.ok(ev.indexOf(c[0]) < ev.indexOf(goal), "he is away before it is called");
  assert.ok(close < 3, `they got to him: ${close.toFixed(1)} m`);
  const ko = ev.find((e) => e.type === "fb_kickoff" && e.at > goal.at);
  assert.ok(ko && (ko.at - goal.at) / 60 >= 6.5 && (ko.at - goal.at) / 60 < 12, `the kick-off waits for it: ${((ko.at - goal.at) / 60).toFixed(1)} s`);
  assert.equal(m.party, undefined);
});

// Owner, 4 Dec: "the mascot stamped till its head explodes". A man out for blood (on the KILL talk) near the touchline
// may go for Lenny the Lion instead, put him down, and stamp on his head four times till it goes; a stoppage for
// something else does not call him off (ai.ts chasingPrey). It comes out of the states: not every match.
test("on the KILL talk, a man may go for the lion on the touchline and stamp his head in", () => {
  // ("l5" since 4 Dec, late: a man now stands over his blow for a second, which moved the dice; 3 seeds in 4 still get the lion.)
  // ("l6" since 6 Dec: on "l5" nobody went for the lion any more.)
  const { ev, s } = run("l6", 4, 0, true, (e) => e.some((x) => x.type === "fb_headstamp" && x.what === "mascot" && x.final));
  const lion = Object.values(s.actors).find((a) => a.npc?.job === "mascot")!;
  assert.ok(lion.dead && lion.splat, "the lion is dead, his head gone");
  const rage = ev.find((e) => e.type === "fb_rage" && e.on === lion.id)!, hit = ev.find((e) => e.type === "fb_assault" && e.on === lion.id)!;
  assert.ok(rage && hit && hit.by === rage.by && hit.what === "mascot", "gone for, and put down");
  const stamps = ev.filter((e) => e.type === "fb_headstamp" && e.on === lion.id);
  assert.equal(stamps.length, 4); assert.ok(stamps[3].final && stamps.every((e) => e.by === hit.by && e.what === "mascot"));
  assert.equal(s.actors[hit.by].fb!.team, 0);
});
