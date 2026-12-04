// Owner, 4 Dec: "you should be able to bribe the ref etc via phone. And greater sums of money can result in greater
// corruption (from the ref awarding dubious penalties to the ref literally attacking and killing players on the other
// side)". The phone pays (stadium/phone.ts); the referee does it in his own time (football/authority.ts stepBent).
import { test } from "node:test";
import assert from "node:assert/strict";
import { dispatch } from "../src/core/verbs";
import { createGame, stepGame } from "../src/stadium/game";
import { setPace } from "../src/stadium/layout";
import { REF_TIERS } from "../src/stadium/phone";

function setup(seed: string, money: number) {
  setPace({ kickoffAt: 60, calm: true });
  const g = createGame(seed), w = g.w, s = w.state, m = s.match!, pc = s.actors[s.stadium!.pc];
  for (let i = 0; i < 200 * 60 && m.phase === "pre"; i++) stepGame(g);
  pc.money = money;
  const ev: any[] = [];
  w.bus.on((e: any) => { if (/^(fb_foul|fb_assault|fb_headstamp|fb_rage|killed|headsplat|phone_result|ref_paid|fb_restart)$/.test(e.type)) ev.push({ ...e, at: s.tick }); });
  const ring = (lvl: number) => dispatch(w, { verb: "call", actor: pc.id, arg: `ref:${lvl}` });
  const run = (mins: number, until?: () => boolean) => { for (let i = 0; i < mins * 3600 && m.phase !== "finished"; i++) { stepGame(g); if (until?.()) return true; } return false; };
  return { g, w, s, m, pc, ev, ring, run };
}

test("the price list: each tier costs what it says, he won't be paid twice for the same, and short is refused", () => {
  const t = setup("bent-a", 70);
  assert.equal(t.ring(3).ok, false, "£120 with £70");
  assert.equal(t.ring(2).ok, true);
  assert.equal(t.pc.money, 70 - REF_TIERS[1].price);
  assert.ok(t.ev.some((e) => e.type === "phone_result" && /envelope/i.test(e.text)));
  assert.equal(t.ring(1).ok, false, "already doing more than that");
  assert.equal(t.ring(2).ok, false, "already paid for that");
  const ref = t.s.actors[t.m.officials.referee];
  assert.equal(ref.off!.bent!.level, 2);
  assert.ok(ref.off!.bias[0] > 0.5 && ref.off!.bias[1] === 0);
});

test("£60: a penalty for England out of nothing, when the chance comes", () => {
  const t = setup("bent-b", 60);
  assert.equal(t.ring(2).ok, true);
  assert.ok(t.run(8, () => t.ev.some((e) => e.type === "fb_foul" && /^pen/.test(e.bent ?? ""))), "he gives one");
  const f = t.ev.find((e) => e.type === "fb_foul" && /^pen/.test(e.bent ?? ""));
  assert.equal(f.team, 1, "against them");
  assert.ok(t.ev.some((e) => e.type === "fb_restart" && e.restart === "penalty" && e.team === 0 && e.at === f.at), "England's penalty");
  t.run(8);
  assert.equal(t.ev.filter((e) => e.type === "fb_foul" && /^pen/.test(e.bent ?? "")).length, 1, "one, at this price");
});

test("£120: their best man walked up to and sent off for nothing", () => {
  const t = setup("bent-c", 120);
  assert.equal(t.ring(3).ok, true);
  assert.ok(t.run(4, () => t.ev.some((e) => e.type === "fb_foul" && e.bent === "red")), "he sends one off");
  const f = t.ev.find((e) => e.type === "fb_foul" && e.bent === "red"), man = t.s.actors[f.by];
  assert.equal(man.fb!.team, 1);
  assert.equal(man.fb!.status, "gone");
  const best = t.m.teams[1].squad.map((id) => t.s.actors[id]).filter((a) => a.fb!.slot >= 0 && a.fb!.role !== "GK");
  assert.ok(man.fb!.star || best.every((a) => a.fb!.shooting + a.fb!.pace <= man.fb!.shooting + man.fb!.pace + 1e-9) || best.some((a) => a.fb!.star) === false, "their best");
});

test("£200: the referee floors one of theirs, stamps his head in, and books the body", () => {
  const t = setup("bent-d", 200);
  assert.equal(t.ring(4).ok, true);
  assert.ok(t.run(6, () => t.ev.some((e) => e.type === "fb_foul" && e.bent === "corpse")), "he gets to it");
  const ref = t.m.officials.referee;
  const hit = t.ev.find((e) => e.type === "fb_assault" && e.by === ref);
  assert.ok(hit && t.s.actors[hit.on].fb!.team === 1, "he punches one of theirs");
  const st = t.ev.filter((e) => e.type === "fb_headstamp" && e.by === ref && e.on === hit.on);
  assert.deepEqual(st.map((e) => e.n), [0, 1, 2]);
  assert.ok(t.s.actors[hit.on].dead && t.s.actors[hit.on].splat, "dead, head burst");
  assert.ok(t.ev.some((e) => e.type === "headsplat" && e.who === hit.on));
  const book = t.ev.find((e) => e.type === "fb_foul" && e.bent === "corpse");
  assert.equal(book.by, hit.on, "the body booked");
  assert.ok(!t.s.actors[ref].dead, "and he carries on refereeing");
});
