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

// (The three tiers' own deeds, a penalty out of nothing at £60, a red at £120, a stamped head at £200, were the
// referee's own until 5 Dec. Since the written matches (stadium/script.ts, owner: "England should obviously definitely
// win"), a paid referee plays the bent script instead, whatever he was paid: test/script.test.ts has that.)
