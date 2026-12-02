// Work package 3 (hands-on quality), the sim's side: Ronson's orders (guard, call back, the pie), and the
// glass a drunk pint leaves. The thumbs' side (fight mode, the bag's tabs, the smaller HUD) is played and
// measured on a phone-sized screen: tools/qa/scenarios/{rampage,bag,ronson,hudsize}.json.
import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnItem } from "../src/core/items";
import { dispatch } from "../src/core/verbs";
import { createGame, stepGame, type Game } from "../src/stadium/game";
import { setPace } from "../src/stadium/layout";
import { whatItDoes } from "../src/stadium/outcomes";

const pcOf = (g: Game) => g.w.state.actors[g.w.state.stadium!.pc];
const run = (g: Game, seconds: number, each?: () => void) => { for (let i = 0; i < seconds * 60; i++) { each?.(); stepGame(g); } };
const events = (g: Game) => { const out: any[] = []; g.w.bus.on((e) => out.push(e)); return out; };
const calm = () => setPace({ kickoffAt: 540, calm: true, soft: true });
const back = () => setPace({ kickoffAt: 330, calm: false });
/** Grozz with Ronson on the lead, somewhere with room. */
function withDog(seed: string) {
  const g = createGame(seed), w = g.w, s = w.state, st = s.stadium!, pc = pcOf(g), dog = s.actors[st.dog!.id];
  run(g, 1);
  pc.x = dog.x + 1; pc.y = dog.y;
  assert.ok(dispatch(w, { verb: "untie", actor: pc.id }).ok, "he unties his own dog");
  assert.equal(st.dog!.state, "led");
  return { g, w, s, st, pc, dog };
}

test("Ronson guards (WP3): told to, on the lead, he goes for the man who hits Grozz and comes back; not told to, he stays at heel; it is Grozz's crime", () => {
  calm();
  try {
    for (const guard of [false, true]) {
      const { g, w, s, st, pc, dog } = withDog("guard" + guard), ev = events(g);
      // Somewhere empty, with one man who's about to regret it.
      const fan = Object.values(s.actors).find((a) => a.npc?.job === "fan" && !a.seated && !a.hiddenIn)!;
      pc.x = -66; pc.y = 40; dog.x = pc.x - 1; dog.y = pc.y; fan.x = pc.x + 1.2; fan.y = pc.y; fan.npc!.plan = [{ k: "wait", s: 60 }];
      for (const id in s.actors) { const a = s.actors[id]; if (a !== pc && a !== dog && a !== fan && Math.hypot(a.x - pc.x, a.y - pc.y) < 25) { a.x = 80; a.y = 90; if (a.npc) a.npc.plan = [{ k: "wait", s: 120 }]; } }
      if (guard) { assert.ok(dispatch(w, { verb: "guard", actor: pc.id }).ok); assert.equal(st.dog!.guard, true); assert.ok(ev.some((e) => e.type === "dog_guard" && e.on)); }
      // He's hit.
      w.bus.emit({ type: "struck", t: s.tick, by: fan.id, who: pc.id, weapon: false, dx: -1, dy: 0 });
      run(g, 1);
      if (!guard) { assert.equal(st.dog!.state, "led", "at heel he leaves it"); assert.ok(!ev.some((e) => e.type === "dog_sicced")); continue; }
      assert.ok(ev.some((e) => e.type === "dog_sicced" && e.on === fan.id && e.guard), "the guard dog goes for him");
      assert.ok(st.incidents.some((i) => i.by === pc.id && /his dog went for/.test(i.what)), "his dog, his crime");
      run(g, 12, () => { fan.x = Math.min(fan.x, pc.x + 3); });
      assert.ok(ev.some((e) => e.type === "dog_bite" && e.who === fan.id), "and bites him");
      assert.ok(ev.some((e) => e.type === "mauled" && e.who === fan.id), "three bites: mauled");
      run(g, 6);
      assert.equal(st.dog!.state, "led", "then he's back on the lead");
      // Told again: heel.
      assert.ok(dispatch(w, { verb: "guard", actor: pc.id }).ok); assert.equal(st.dog!.guard, false);
    }
  } finally { back(); }
});

test("Ronson guards (WP3): the steward who gets a hand on Grozz gets the dog, and lets go", () => {
  calm();
  try {
    const { g, w, s, st, pc, dog } = withDog("guardheld"), ev = events(g);
    const stw = Object.values(s.actors).find((a) => a.npc?.job === "patrol" || a.npc?.job === "turnstile")!;
    pc.x = -66; pc.y = 40; dog.x = pc.x - 1; dog.y = pc.y; stw.x = pc.x + 0.9; stw.y = pc.y;
    dispatch(w, { verb: "guard", actor: pc.id });
    pc.heldBy = stw.id;
    run(g, 0.2);
    assert.ok(ev.some((e) => e.type === "dog_sicced" && e.on === stw.id && e.guard));
    run(g, 6, () => { stw.x = pc.x + 0.9; stw.y = pc.y; });
    assert.ok(ev.some((e) => e.type === "dog_bite" && e.who === stw.id));
    assert.equal(pc.heldBy, undefined, "a man being mauled lets go");
  } finally { back(); }
});

test("Ronson comes back when he's called (WP3): off the lead, then on it again; not from his dinner, unless there's a pie in Grozz's hand, and then the pie is his", () => {
  calm();
  try {
    const { g, w, s, st, pc, dog } = withDog("recall"), ev = events(g);
    pc.x = -66; pc.y = 40; dog.x = pc.x - 1; dog.y = pc.y;
    for (const id in s.actors) { const a = s.actors[id]; if (a !== pc && a !== dog && Math.hypot(a.x - pc.x, a.y - pc.y) < 30) { a.x = 80; a.y = 90; if (a.npc) a.npc.plan = [{ k: "wait", s: 300 }]; } }
    // (Somebody else for a loose dog to go for: with nobody about, he goes for Grozz.)
    const fan = Object.values(s.actors).find((a) => a.npc?.job === "fan" && !a.seated && !a.hiddenIn)!;
    fan.x = pc.x + 2.5; fan.y = pc.y; fan.npc!.plan = [{ k: "wait", s: 300 }];
    assert.equal(dispatch(w, { verb: "recall", actor: pc.id }).ok, false, "nothing to call back while he's on the lead");
    assert.ok(dispatch(w, { verb: "release", actor: pc.id }).ok);
    run(g, 0.8);
    assert.equal(st.dog!.state, "loose");
    assert.ok(dispatch(w, { verb: "recall", actor: pc.id }).ok);
    assert.equal(st.dog!.state, "returning");
    run(g, 8);
    assert.equal(st.dog!.state, "led", "back on the lead");
    assert.ok(ev.some((e) => e.type === "dog_recall" && e.ok));
    // At his dinner: he doesn't hear you.
    fan.x = pc.x + 2.5; fan.y = pc.y; fan.downUntil = 0; pc.downUntil = 0;
    dispatch(w, { verb: "release", actor: pc.id });
    st.dog!.eatUntil = s.tick + 600;
    assert.ok(dispatch(w, { verb: "recall", actor: pc.id }).ok, "he can shout");
    assert.notEqual(st.dog!.state, "returning", "but a dog at his dinner doesn't come");
    assert.ok(ev.some((e) => e.type === "dog_recall" && !e.ok && e.why === "eating"));
    // With a pie in his hand, he does; and the pie is gone.
    const pie = spawnItem(s, "pie", { k: "hand", a: pc.id });
    assert.ok(dispatch(w, { verb: "recall", actor: pc.id }).ok);
    assert.equal(st.dog!.state, "returning");
    run(g, 8, () => { dog.x += (pc.x - dog.x) * 0.02; });
    assert.equal(st.dog!.state, "led");
    assert.equal(s.items[pie.id].loc.k, "gone", "he's had the pie out of Grozz's hand");
    assert.ok(ev.some((e) => e.type === "dog_fed"));
  } finally { back(); }
});

test("the dog's orders say what they do before they're given (WP3)", () => {
  calm();
  try {
    const { w, pc } = withDog("says");
    for (const verb of ["guard", "recall", "release", "sic"]) assert.ok(whatItDoes(w, pc, { label: verb, priority: 1, action: { verb, actor: pc.id } }).length > 10, verb);
  } finally { back(); }
});

test("a pint drunk leaves its glass in his hand (WP3; the game build only)", () => {
  for (const game of [true, false]) {
    if (game) calm(); else back();
    try {
      const g = createGame("glass" + game), w = g.w, s = w.state, pc = pcOf(g);
      run(g, 0.5);
      const pint = spawnItem(s, "pint", { k: "hand", a: pc.id });
      assert.ok(dispatch(w, { verb: "consume", actor: pc.id, item: pint.id }).ok);
      const held = pc.hand ? s.items[pc.hand] : undefined;
      if (game) { assert.equal(held?.def, "pint_glass", "an empty glass, in his hand"); assert.ok((pc.effects.drunk ?? 0) > s.tick, "and he's had a drink"); }
      else assert.equal(held, undefined, "the older tests' world is as it was");
    } finally { back(); }
  }
});

// ---- From the owner's phone (2 Dec): done for a knife he did not have; clothes that stayed on the man they were taken off. ----
test("blood on him is not an offence, at the turnstile or anywhere; a weapon in his hand is named", async () => {
  const { createGame } = await import("../src/stadium/game");
  const { dispatch } = await import("../src/core/verbs");
  const { spawnItem, moveItem } = await import("../src/core/items");
  const g = createGame("gate-blood"), s = g.w.state, st = s.stadium!, pc = s.actors[st.pc];
  const steward = Object.values(s.actors).find((a) => a.npc?.job === "turnstile")!;
  pc.x = steward.x; pc.y = steward.y + 1;
  const ticket = Object.values(s.items).find((i) => i.def === "ticket" && (i.loc.k === "pocket" || i.loc.k === "hand") && (i.loc as any).a === pc.id) ?? spawnItem(s, "ticket", { k: "pocket", a: pc.id });
  if (pc.hand) moveItem(s, pc.hand, { k: "gone" });
  pc.effects.bloody = s.tick + 60 * 100;
  dispatch(g.w, { verb: "show", actor: pc.id, item: ticket.id, target: { k: "actor", id: steward.id } });
  assert.deepEqual(st.incidents.filter((i) => i.by === pc.id).map((i) => i.what), [], "no crime for blood alone");
  const { appearance } = await import("../src/core/identity");
  assert.ok(appearance(s, pc).bloody && !appearance(s, pc).alarming, "blood is blood, not a weapon");
  assert.ok(ticket.used, "and he is let in, with a remark");
  ticket.used = false; ticket.usedBy = undefined; st.gates = {};
  pc.effects.bloody = 0;
  const knife = spawnItem(s, "knife", { k: "hand", a: pc.id });
  dispatch(g.w, { verb: "show", actor: pc.id, item: ticket.id, target: { k: "actor", id: steward.id } });
  const what = st.incidents.filter((i) => i.by === pc.id).map((i) => i.what);
  assert.equal(what.length, 1);
  assert.match(what[0], /knife/, "named for what it is");
  void knife;
});

test("clothes taken off a man on the floor are marked as gone from him", async () => {
  const { createGame, stepGame } = await import("../src/stadium/game");
  const { dispatch } = await import("../src/core/verbs");
  const g = createGame("strip"), s = g.w.state, st = s.stadium!, pc = s.actors[st.pc];
  const steward = Object.values(s.actors).find((a) => a.npc?.job === "patrol" && a.worn.outer)!;
  for (let i = 0; i < 5; i++) stepGame(g);
  const { knockOut } = await import("../src/stadium/combat");
  knockOut(g.w, steward, null, true); pc.x = steward.x + 0.6; pc.y = steward.y;
  const vest = steward.worn.outer!;
  assert.ok(!steward.effects.stripped);
  assert.equal(dispatch(g.w, { verb: "loot", actor: pc.id, target: { k: "actor", id: steward.id }, arg: vest }).ok, true);
  assert.ok(!steward.worn.outer);
  assert.ok((steward.effects.stripped ?? 0) > s.tick, "seen without it from now on");
});
