// Work package 3 (hands-on quality), the sim's side: Ronson's orders (guard, call back, the pie), and the
// glass a drunk pint leaves. The thumbs' side (fight mode, the bag's tabs, the smaller HUD) is played and
// measured on a phone-sized screen: tools/qa/scenarios/{rampage,bag,ronson,hudsize}.json.
import assert from "node:assert/strict";
import { test } from "node:test";
import { PC_POCKET_SLOTS, spawnItem } from "../src/core/items";
import { dispatch } from "../src/core/verbs";
import { createGame, stepGame, type Game } from "../src/stadium/game";
import { setPace } from "../src/stadium/layout";
import { whatItDoes } from "../src/stadium/outcomes";
import { itemOptions } from "../src/stadium/context";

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

test("Ronson guards: on the lead, without being told (owner, 4 Dec), he goes for the man who hits Grozz and comes back; told to heel, he leaves it; it is Grozz's crime", () => {
  calm();
  try {
    for (const guard of [false, true]) { // (guard false: told to heel first)
      const { g, w, s, st, pc, dog } = withDog("guard" + guard), ev = events(g);
      // Somewhere empty, with one man who's about to regret it.
      const fan = Object.values(s.actors).find((a) => a.npc?.job === "fan" && !a.seated && !a.hiddenIn)!;
      pc.x = -66; pc.y = 40; dog.x = pc.x - 1; dog.y = pc.y; fan.x = pc.x + 1.2; fan.y = pc.y; fan.npc!.plan = [{ k: "wait", s: 60 }];
      for (const id in s.actors) { const a = s.actors[id]; if (a !== pc && a !== dog && a !== fan && Math.hypot(a.x - pc.x, a.y - pc.y) < 25) { a.x = 80; a.y = 90; if (a.npc) a.npc.plan = [{ k: "wait", s: 120 }]; } }
      if (!guard) { assert.ok(dispatch(w, { verb: "guard", actor: pc.id }).ok); assert.equal(st.dog!.guard, false); assert.ok(ev.some((e) => e.type === "dog_guard" && !e.on)); }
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
    pc.heldBy = stw.id; // (no order needed: on the lead, he looks after him)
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

test("a pint drunk leaves its glass on him: a pocket first, so supping a pint is not a weapon in his hand (WP3; 4 Dec)", () => {
  for (const game of [true, false]) {
    if (game) calm(); else back();
    try {
      const g = createGame("glass" + game), w = g.w, s = w.state, pc = pcOf(g);
      run(g, 0.5);
      const pint = spawnItem(s, "pint", { k: "hand", a: pc.id });
      assert.ok(dispatch(w, { verb: "consume", actor: pc.id, item: pint.id }).ok);
      const held = pc.hand ? s.items[pc.hand] : undefined;
      const pocketed = Object.values(s.items).some((i) => i.def === "pint_glass" && i.loc.k === "pocket" && i.loc.a === pc.id);
      if (game) { assert.ok(pocketed, "an empty glass, in his pocket"); assert.equal(held, undefined, "and nothing in his hand for a steward to object to"); assert.ok((pc.effects.drunk ?? 0) > s.tick, "and he's had a drink"); }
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

test("one take by a body (4 Dec): his pockets, what he dropped and his notes in one press; six pockets; what won't fit stays put and is named", async () => {
  const { knockOut } = await import("../src/stadium/combat");
  const { options } = await import("../src/stadium/context");
  const g = createGame("take-all"), s = g.w.state, st = s.stadium!, pc = pcOf(g);
  run(g, 1);
  const fan = Object.values(s.actors).find((a) => a.npc?.job === "fan" && !a.seated && !a.dead)!;
  for (const id of [...fan.pockets]) delete s.items[id]; fan.pockets = []; fan.looted = true; fan.money = 30;
  pc.x = fan.x + 0.7; pc.y = fan.y; pc.pockets = []; pc.hand = null;
  const lighter = spawnItem(s, "wallet", { k: "pocket", a: fan.id }), brick = spawnItem(s, "brick", { k: "ground", x: fan.x + 0.5, y: fan.y + 0.4 });
  (st.cash ??= []).push({ id: 99, x: fan.x - 0.4, y: fan.y, amount: 12 });
  knockOut(g.w, fan, pc, true);
  const labels = () => options(g.w, pc, null).map((o) => `${o.label} [${o.priority}]`);
  const take = options(g.w, pc, null).find((o) => o.action?.verb === "loot")!;
  assert.match(take.label, /^Take .*'s stuff$/, labels().join(" | "));
  assert.equal(options(g.w, pc, null).find((o) => o.priority > 0)!.label, take.label, "the taking is the big button");
  assert.ok(whatItDoes(g.w, pc, take), "it says what it does");
  assert.ok(!options(g.w, pc, null).some((o) => o.action?.verb === "take" && o.action.item === brick.id), "what lies by him has no button of its own");
  for (const v of ["drag", "finish"]) assert.equal(options(g.w, pc, null).find((o) => o.action?.verb === v)!.priority, 0, `${v} is under the menu, never the big button`);
  const evs = events(g), had = pc.money;
  assert.ok(dispatch(g.w, take.action!).ok);
  assert.equal(pc.money, had + 42, "his money and the notes by him");
  assert.ok(pc.pockets.includes(lighter.id) && pc.pockets.includes(brick.id), "his pocket and what he dropped");
  assert.deepEqual(evs.find((e) => e.type === "looted").left.filter((id: string) => s.items[id].loc.k !== "worn"), [], "room for all of it");
  // Pockets full and something in his hand: the next small thing stays where it is.
  const fan2 = Object.values(s.actors).find((a) => a.npc?.job === "fan" && !a.seated && !a.dead && a !== fan && a.downUntil <= s.tick)!;
  for (const id of [...fan2.pockets]) delete s.items[id]; fan2.pockets = []; fan2.looted = true; fan2.money = 0;
  for (const id of Object.values(fan2.worn)) if (id) delete s.items[id]; fan2.worn = {};
  while (pc.pockets.length < PC_POCKET_SLOTS) spawnItem(s, "flask", { k: "pocket", a: pc.id });
  assert.equal(pc.pockets.length, 16, "sixteen pockets");
  if (!pc.hand) spawnItem(s, "bottle", { k: "hand", a: pc.id });
  const watch = spawnItem(s, "wallet", { k: "pocket", a: fan2.id });
  pc.x = fan2.x + 0.7; pc.y = fan2.y; knockOut(g.w, fan2, pc, true); evs.length = 0;
  assert.ok(dispatch(g.w, { verb: "loot", actor: pc.id, target: { k: "actor", id: fan2.id }, arg: "all" }).ok);
  assert.deepEqual(evs.find((e) => e.type === "looted").left, [watch.id], "named as left");
  assert.ok(fan2.pockets.includes(watch.id), "and still in his pocket, not thrown on the floor");
});

test("ultra violence (4 Dec): a line gives Grozz a few seconds in which he covers the ground two and a half times as fast (the view runs the world at 0.4 of its speed, so he is as quick as ever and they are not); then it is over", async () => {
  const { ULTRA_SECONDS, ULTRA_SLOW, ultra } = await import("../src/stadium/coke");
  const g = createGame("ultra"), s = g.w.state, pc = pcOf(g);
  run(g, 1);
  // How far he gets along the street in a fifth of a second, flat out.
  const dash = () => { pc.x = -20; pc.y = 76.5; const x0 = pc.x; run(g, 0.2, () => { pc.moveX = 1; pc.moveY = 0; }); pc.moveX = 0; return pc.x - x0; };
  const plain = dash();
  spawnItem(s, "powder", { k: "pocket", a: pc.id });
  assert.ok(dispatch(g.w, { verb: "line", actor: pc.id }).ok);
  assert.ok(ultra(g.w, pc), "it is on");
  const fast = dash();
  // (Wired makes him 1.3 times as fast anyway; the rest is the slow world given back.)
  assert.ok(Math.abs(fast / plain - 1.3 / ULTRA_SLOW) < 0.15, `ratio ${(fast / plain).toFixed(2)}: ${plain.toFixed(2)} m then ${fast.toFixed(2)} m`);
  run(g, ULTRA_SECONDS);
  assert.ok(!ultra(g.w, pc), "and off again");
  assert.ok(Math.abs(dash() / plain - 1.3) < 0.1, "still wired, at his own speed");
  const fan = Object.values(s.actors).find((a) => a.npc?.job === "fan")!;
  assert.equal(fan.effects.ultra, undefined, "nobody else gets it");
});

test("a pie in his hand and a laxative in his pocket: the bag offers to lace it there, and it's laced", () => {
  const g = createGame("lace-carried"), s = g.w.state, st = s.stadium!, pc = s.actors[st.pc];
  const pie = spawnItem(s, "pie", { k: "hand", a: pc.id });
  const lax = spawnItem(s, "laxative", { k: "pocket", a: pc.id });
  const o = itemOptions(g.w, pc, pie).find((x) => /^Lace it with the laxative$/.test(x.label));
  assert.ok(o, itemOptions(g.w, pc, pie).map((x) => x.label).join(" | "));
  assert.equal(whatItDoes(g.w, pc, o!), "Whoever eats it gets it.");
  assert.equal(dispatch(g.w, o!.action!).ok, true);
  assert.equal(s.items[pie.id].spiked, "laxative");
  assert.equal(s.items[lax.id].loc.k, "gone");
  assert.ok(!itemOptions(g.w, pc, s.items[pie.id]).some((x) => /^Lace it/.test(x.label)), "laced once");
});

test("Ronson hunts (owner, 4 Dec): only for a meat pie; he finds a man far off and kills him; nobody saw, nobody knows", () => {
  calm();
  try {
    const { g, w, s, st, pc, dog } = withDog("hunt"), ev = events(g);
    pc.x = -66; pc.y = 45.4; dog.x = pc.x - 1; dog.y = pc.y;
    for (const id in s.actors) { const a = s.actors[id]; if (a !== pc && a !== dog && Math.hypot(a.x - pc.x, a.y - pc.y) < 30) { a.x = 80; a.y = 90; if (a.npc) a.npc.plan = [{ k: "wait", s: 120 }]; } }
    const mark = Object.values(s.actors).find((a) => a.npc?.job === "fan" && !a.seated && !a.hiddenIn && !a.dead)!;
    mark.x = pc.x + 36; mark.y = pc.y; mark.npc!.plan = [{ k: "wait", s: 60 }];
    const go = { verb: "hunt", actor: pc.id, target: { k: "actor" as const, id: mark.id } };
    assert.match(whatItDoes(w, pc, { label: "Hunt", priority: 1, action: go }), /pie/i, "the button says what it does");
    const no = dispatch(w, go);
    assert.ok(!no.ok && /meat pie/.test(no.reason ?? ""), "no pie, no hunt");
    const pie = spawnItem(s, "pie", { k: "hand", a: pc.id });
    pc.hand = pie.id;
    assert.ok(dispatch(w, go).ok, "with a pie he goes");
    assert.ok(!s.items[pie.id] || s.items[pie.id].loc.k === "gone", "the pie is eaten");
    assert.ok(ev.some((e) => e.type === "dog_hunt" && e.on === mark.id && e.far >= 30));
    run(g, 25, () => { mark.npc!.plan = [{ k: "wait", s: 60 }]; });
    const bites = ev.filter((e) => e.type === "dog_bite" && e.who === mark.id);
    assert.ok(bites.length >= 8, `a long mauling (${bites.length} bites)`);
    assert.ok(mark.dead, "and he is dead");
    assert.ok(ev.some((e) => e.type === "mauled" && e.who === mark.id && e.dead && e.hunt));
    assert.ok(!st.incidents.some((i) => i.by === pc.id && /dog/.test(i.what)), "nobody saw him send it: not his crime");
    assert.ok(["returning", "led", "loose"].includes(st.dog!.state), "he comes back afterwards");
  } finally { back(); }
});
