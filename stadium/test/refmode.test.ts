// Owner, 4 Dec: refereeing it himself "needs to feel more fun and absurd": the other side round him for a penalty, a
// man he sends off may punch him ("in which case you can beat and kill them without worrying"), and the half-time and
// full-time whistles, "which you can blow prematurely". And no kick-off delay for the referee while he is the referee.
import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnItem } from "../src/core/items";
import { dispatch } from "../src/core/verbs";
import { options } from "../src/stadium/context";
import { digest } from "../src/stadium/aftermath";
import { createGame, stepGame, type Game } from "../src/stadium/game";
import { KICKOFF_AT, setPace } from "../src/stadium/layout";
import { present } from "../src/football/present";

const until = (g: Game, seconds: number, done: () => boolean, each?: () => void) => { for (let i = 0; i < seconds * 60 && !done(); i++) { each?.(); stepGame(g); } return done(); };
const calm = (f: () => void) => { const before = KICKOFF_AT; setPace({ kickoffAt: 120, calm: true }); try { f(); } finally { setPace({ kickoffAt: before, calm: false }); } };

/** Grozz in the referee's kit with a whistle, the real one out cold, the match in play. */
function refereeing(seed: string) {
  const g = createGame(seed), w = g.w, s = w.state, m = s.match!, st = s.stadium!, pc = s.actors[st.pc], ev: any[] = [];
  const ref = s.actors[m.officials.referee];
  ref.off!.incapacitated = true; ref.downUntil = Number.MAX_SAFE_INTEGER;
  spawnItem(s, "ref_kit", { k: "worn", a: pc.id, slot: "outer" });
  spawnItem(s, "whistle", { k: "pocket", a: pc.id });
  st.admitted = true; pc.x = 0; pc.y = 8;
  w.bus.on((e) => ev.push(e));
  const stand = () => { pc.moveX = pc.moveY = 0; if (pc.downUntil <= s.tick && !pc.knock) { pc.x = 0; pc.y = 8; } };
  assert.ok(until(g, 300, () => m.phase === "live" && m.clock > 3 && !m.halted, stand), "it kicks off");
  const rule = (arg: string, target?: string) => {
    const o = options(w, pc, null).find((q) => q.action?.verb === "rule" && q.action.arg === arg && (!target || (q.action.target as any)?.id === target));
    assert.ok(o, `the black shirt offers "${arg}"`);
    return dispatch(w, o!.action!).ok;
  };
  return { g, w, s, m, st, pc, ev, rule, stand };
}

test("Grozz the referee: no kick-off delay for the real one; a penalty brings them round him; the whistles are his", () => calm(() => {
  const { g, w, s, m, st, pc, ev, rule, stand } = refereeing("refmode-a");
  assert.ok(!ev.some((e) => e.type === "kickoff_delayed" && e.reason === "referee"), "they weren't waiting for the man on the floor");
  const offered = options(w, pc, null).filter((q) => q.action?.verb === "rule").map((q) => q.action!.arg);
  assert.ok(offered.includes("halftime") && offered.includes("fulltime") && !offered.includes("stop"), `offered: ${offered.join(", ")}`);
  // A penalty: England's, and the other lot round him.
  assert.equal(rule("penalty"), true);
  if (ev.some((e) => e.type === "impostor_ruling" && e.kind === "penalty")) {
    const mob = ev.find((e) => e.type === "ref_mobbed");
    assert.ok(mob && mob.n >= 2, "they come for him");
    until(g, 2.5, () => false, stand);
    const round = Object.values(s.actors).filter((a) => a.fb?.team === 1 && a.fb.status === "playing" && Math.hypot(a.x - pc.x, a.y - pc.y) < 2.2).length;
    assert.ok(round >= 2, `round him: ${round}`);
    assert.equal(present(mob, w)?.key, "ref_mobbed");
  }
  // Half-time, minutes in.
  until(g, 8, () => m.phase === "live", stand);
  assert.equal(rule("halftime"), true);
  const ht = ev.find((e) => e.type === "impostor_ruling" && e.kind === "halftime");
  if (ht) {
    assert.equal(ht.early, true);
    assert.equal(m.phase, "break", "it's half-time because he says so");
    assert.ok(st.flags.earlyHalfTime, "and the day remembers it");
    assert.equal(present(ht, w)?.key, "early_halftime");
  }
}));

test("full time whenever he likes: in the first half it is the end of the match, and the news has it", () => calm(() => {
  const { w, s, m, st, pc, ev, rule } = refereeing("refmode-b");
  void pc;
  assert.equal(rule("fulltime"), true);
  const ft = ev.find((e) => e.type === "impostor_ruling" && e.kind === "fulltime");
  assert.ok(ft, "the whistle is believed with the real one out of it (seeded)");
  assert.equal(ft.early, true);
  // Level at nil-nil in a knockout: extra time or penalties come next; with a lead, that's the match.
  assert.ok(m.phase === "finished" || m.phase === "break", `phase ${m.phase}`);
  assert.ok(m.period >= 2, "the first half was the match");
  assert.ok(st.flags.earlyFullTime, "the day remembers it");
  assert.ok(/^early_fulltime_/.test(present(ft, w)?.key ?? ""), "the booth has a line for it");
  assert.ok(digest(w).facts.includes("early_ft"), "and so has the news");
  void s;
}));

test("a man he sends off may go for him; from then he is fair game, and killing him is no crime", () => calm(() => {
  // (Seeded: more than half of them go for him; try a few until one does.)
  for (const seed of ["refmode-c", "refmode-d", "refmode-e", "refmode-f"]) {
    const { g, w, s, m, st, pc, ev, rule, stand } = refereeing(seed);
    const opp = Object.values(s.actors).filter((a) => a.fb?.team === 1 && a.fb.status === "playing" && a.fb.role !== "GK").sort((p, q) => Math.hypot(p.x - pc.x, p.y - pc.y) - Math.hypot(q.x - pc.x, q.y - pc.y))[0];
    pc.x = opp.x + 2; pc.y = opp.y;
    const o = options(w, pc, null).find((q) => q.action?.verb === "rule" && q.action.arg === "sendoff");
    assert.ok(o, "a red card is offered");
    const target = s.actors[(o!.action!.target as { id: string }).id];
    dispatch(w, o!.action!);
    void rule; void stand;
    if (!ev.some((e) => e.type === "impostor_ruling" && e.kind === "sendoff")) continue;
    assert.equal(target.fb!.status, "gone", "he's off the team sheet either way");
    const go = ev.find((e) => e.type === "ref_rage" && e.stage === "go");
    if (!go) continue;
    assert.equal(go.by, target.id);
    assert.equal(present(go, w)?.key, "ref_rage");
    // He gets to him and swings.
    assert.ok(until(g, 12, () => ev.some((e) => e.type === "struck" && e.by === target.id && e.who === pc.id)), "he lands one on the referee");
    // Grozz does what he likes: down, and the boot. No incident with his name on it, nobody after him for it.
    const mine = () => st.incidents.filter((i) => i.by === pc.id).length, wanted = st.wanted.length, before = mine();
    target.downUntil = s.tick + 60 * 30; target.effects.ko = s.tick + 60 * 30; pc.downUntil = 0; pc.knock = undefined; pc.x = target.x + 0.8; pc.y = target.y;
    const fin = dispatch(w, { verb: "finish", actor: pc.id, target: { k: "actor", id: target.id } });
    assert.ok(fin.ok, `the stamp: ${JSON.stringify(fin)}`);
    assert.ok(target.dead, "dead");
    assert.equal(mine(), before, "no incident against him");
    assert.equal(st.wanted.length, wanted, "nobody wants him for it");
    const dead = ev.find((e) => e.type === "ref_kills_player");
    assert.ok(dead && dead.on === target.id, "it is noted");
    assert.equal(present(dead, w)?.key, "ref_kills_player");
    assert.ok(digest(w).facts.includes("ref_killer"), "the news has it");
    void m;
    return;
  }
  assert.fail("nobody went for him in four matches");
}));
