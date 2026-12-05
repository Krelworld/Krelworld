// The Visitors' Special: the first mission, and the hydration plant it runs on (src/stadium/scheme_special.ts).
import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnItem } from "../src/core/items";
import type { Actor } from "../src/core/types";
import { dispatch } from "../src/core/verbs";
import { createGame, stepGame, type Game } from "../src/stadium/game";
import { arrivalSpot, PLANT, setPace, SOLID, VENUE } from "../src/stadium/layout";
import { options, type Option } from "../src/stadium/context";
import { hasState } from "../src/stadium/fstates";
import { preparations } from "../src/stadium/missions";
import { findPath } from "../src/stadium/nav";
import { whatItDoes } from "../src/stadium/outcomes";
import { schemeOptionsAll, schemeState, schemeThings } from "../src/stadium/schemes";
import { afterKey, doseAsk, nearPlant, pipeChoices, plantSpots, plantView, SERVE_SECS, TOASTS, TOKENS, VOICED_AFTER } from "../src/stadium/scheme_special";
import { existsSync } from "node:fs";

const run = (g: Game, seconds: number, each?: () => void) => { for (let i = 0; i < seconds * 60; i++) { each?.(); stepGame(g); } };
const events = (g: Game) => { const out: any[] = []; g.w.bus.on((e) => out.push(e)); return out; };
/** The game as the build runs it: nine minutes to kick-off, the calm street. */
const calm = <T>(f: () => T, soft = false): T => { setPace({ kickoffAt: 540, calm: true, soft }); try { return f(); } finally { setPace({ kickoffAt: 330, calm: false }); } };
// (Since 5 Dec the plant's own actions are on its sheet, not the big button, which says "Use the drinks machine": these
// helpers put them back in the list, so the tests still say what the sheet would do at each hatch.)
const all = (g: Game, pc: Actor): Option[] => [...options(g.w, pc, null).filter((o) => o.sheet?.kind !== "plant"),
  ...schemeOptionsAll(g.w, pc).filter((o) => o.arg.startsWith("special:") && !options(g.w, pc, null).some((x) => x.action?.arg === o.arg)).map((o) => ({ label: o.label, priority: o.priority, action: { verb: "scheme", actor: pc.id, arg: o.arg } }) as Option)];
const main = (g: Game, pc: Actor): Option | undefined => all(g, pc).filter((o) => o.priority > 0).sort((a, b) => b.priority - a.priority)[0];
const opt = (g: Game, pc: Actor, re: RegExp) => all(g, pc).find((o) => re.test(o.label));

/** A game with Grozz stood at the plant and the drayman out of the way (sat in his cab), the pipes already looked at. */
function atPlant(seed: string, o: { looked?: boolean; dray?: "gone" | "here" } = {}) {
  const g = createGame(seed), w = g.w, s = w.state, st = s.stadium!, pc = s.actors[st.pc], ev = events(g), sp = plantSpots();
  const dray = Object.values(s.actors).find((a) => a.npc?.job === "worker")!, lorry = st.vehicles.lorry;
  run(g, 1);
  if ((o.dray ?? "gone") === "gone") { dray.hiddenIn = lorry.cargo; lorry.until = s.tick + 60 * 3600; }
  const sc = schemeState(w, "special")!;
  const stand = (p: "home" | "away" | "front") => { const q = p === "home" ? sp.atHome : p === "away" ? sp.atAway : sp.front; pc.x = q.x; pc.y = q.y; pc.moveX = pc.moveY = 0; };
  const give = (def: string) => { if (pc.hand) { delete s.items[pc.hand]; pc.hand = null; } return spawnItem(s, def, { k: "hand", a: pc.id }); };
  const press = (re: RegExp) => { const q = opt(g, pc, re); assert.ok(q?.action, `no option matching ${re} (there are: ${all(g, pc).map((x) => x.label).join(" | ")})`); return dispatch(w, q!.action!); };
  stand("front");
  if (o.looked ?? true) { assert.equal(press(/^Look at the pipes$/).ok, true); assert.ok(sc.clues.pipes); }
  return { g, w, s, st, pc, ev, sp, sc, dray, stand, give, press };
}

/** A new player at the plant (Option F: no plan tells him to go there; it's the strange machine beside where
 *  the coach drops him): walks to the VISITORS hatch and presses the big button whenever it's one of the
 *  plant's. Returns what he pressed and when Portugal's drinks were served. */
function follow(g: Game, maxSecs: number) {
  const w = g.w, s = w.state, st = s.stadium!, pc = s.actors[st.pc], sc = schemeState(w, "special")!, to = plantSpots().atAway;
  const WANT = /^(Look at the pipes|Take a Rocket Tonic|Put in VISITORS pipe)$/;
  const pressed: { label: string; hint: string; t: number; ok: boolean }[] = [];
  let wait = 0;
  for (let i = 0; i < maxSecs * 60 && !sc.vars.done_away; i++) {
    pc.moveX = pc.moveY = 0;
    const m = main(g, pc);
    if (wait > 0) wait--;
    else if (m?.action && WANT.test(m.label)) { pressed.push({ label: m.label, hint: whatItDoes(w, pc, m), t: s.tick / 60, ok: dispatch(w, m.action).ok }); wait = 60; }
    else {
      const dx = to.x - pc.x, dy = to.y - pc.y, d = Math.hypot(dx, dy);
      // (An amble, not a run: under the 0.9 that makes him sprint.)
      if (d > 0.3) { pc.moveX = (dx / d) * 0.5; pc.moveY = (dy / d) * 0.5; }
    }
    stepGame(g);
  }
  return { pressed, doneAt: (sc.vars.done_away ?? 0) / 60 };
}

test("the Visitors' Special: walk up to the plant and press the big button; no keg, nobody minding it, Portugal's drinks served inside two minutes; then it's in his preparations", () => calm(() => {
  const g = createGame("special-1"), w = g.w, s = w.state, st = s.stadium!, ev = events(g), sc = schemeState(w, "special")!;
  run(g, 0.5);
  assert.ok(!Object.values(s.items).some((i) => i.def === "keg"), "no kegs to roll (the keg puzzle is gone)");
  assert.deepEqual(preparations(w), [], "nothing's handed out");
  const r = follow(g, 240);
  assert.deepEqual(r.pressed.map((p) => p.ok), r.pressed.map(() => true));
  assert.deepEqual(r.pressed.map((p) => p.label).filter((l, i, a) => a.indexOf(l) === i), ["Look at the pipes", "Take a Rocket Tonic", "Put in VISITORS pipe"]);
  assert.ok(r.doneAt > 0 && r.doneAt < 120, `served at ${r.doneAt.toFixed(1)}s`);
  // Every press said what it would do first, briefly.
  for (const p of r.pressed) { assert.ok(p.hint.length > 8 && p.hint.length <= 72, `"${p.label}": "${p.hint}"`); assert.ok(!/—/.test(p.hint + p.label)); }
  assert.equal(r.pressed.find((p) => p.label === "Put in VISITORS pipe")!.hint, "Portugal drink the Rocket Tonic. Wired till half-time: they lump people.");
  // What he was told in plain English, and what he made of it.
  assert.ok(ev.some((e) => e.type === "scheme_cond" && e.text === "Whatever goes in here reaches Portugal's drinks."));
  assert.ok(ev.some((e) => e.type === "scheme_clue" && e.scheme === "special" && e.mutter === "Useful."));
  // The payoff, played whole (owner, 3 Dec): the hatch, poured at the hotel dock, then their captain drinks it and
  // shows what it does. Under ten seconds; captions short enough to read.
  const cut = ev.find((e) => e.type === "scheme_play" && e.scheme === "special")!;
  const ms = cut.beats.reduce((n: number, b: any) => n + b.ms, 0);
  assert.ok(cut.whole && ms >= 6000 && ms <= 10500, `the cut is ${ms} ms`);  // (9.6 s since the far end was given the whole fill: critic, 4 Dec)
  assert.ok(cut.beats.every((b: any) => b.cut && b.caption.length < 96));
  assert.equal(cut.beats[1].caption, "MEANWHILE: PORTUGAL'S DRINKS");
  assert.ok(Math.hypot(cut.beats[1].x - PLANT.dock.x, cut.beats[1].y - PLANT.dock.y) < 1.5, "poured on the hotel's dock (the shot is on the rack of bottles there)");
  assert.match(cut.beats[2].caption, /^[A-Z' -]+: "My friends\. The special drink\. All of it\."$/);  // (the visitors' own toast)
  const drunk = ev.find((e) => e.type === "special_drunk")!;
  assert.ok(drunk && drunk.by === cut.drinker && drunk.team === 1, "and he drinks it");
  assert.ok(ev.some((e) => e.type === "special_spike" && e.pipe === "away" && e.token === "rocket_tonic"), "with a word from Grozz as it goes in");
  // The state: written when the drinks were served, half a minute after the token went in; announced; and his chain.
  const put = ev.find((e) => e.type === "special_in")!, served = ev.find((e) => e.type === "special_served")!, fs = ev.find((e) => e.type === "fstate" && e.id === "hyper")!;
  assert.ok(served.t - put.t >= SERVE_SECS * 60 && served.t - put.t < SERVE_SECS * 60 + 30, "half a minute after it went in");
  assert.equal(fs.t, served.t); assert.equal(fs.team, 1); assert.equal(fs.cause, "The Visitors' Special");
  assert.ok(hasState(w, "hyper", 1) && !hasState(w, "hyper", 0));
  assert.ok(ev.some((e) => e.type === "scheme_news" && e.t === served.t && /^PORTUGAL'S HOTEL/.test(e.text)));
  assert.ok(ev.some((e) => e.type === "chain" && e.links.join(" > ") === "GROZZ PUTS ROCKET TONIC IN THE VISITORS PIPE > PORTUGAL DRINK THE ROCKET TONIC"));
  assert.ok(ev.some((e) => e.type === "mission_done" && e.mission === "special" && e.ok));
  assert.equal(s.match!.phase, "pre", "all of it before kick-off");
  // In his preparations: who it hits, ready, and when it lands. England's pipe was never touched, so it isn't there.
  run(g, 1);
  const p = preparations(w);
  assert.deepEqual(p.map((x) => [x.id, x.who, x.state]), [["special", "Portugal", "ready"]]);
  assert.match(p[0].note, /kick-off/);
  assert.ok(sc.vars.done_away && !sc.vars.done_home);
  void st;
}, true)); // (with the kick-off that waits, as the game build has it)

test("the plant: stood at a hatch with a token, the hatch is the big button, and each pipe names itself", () => calm(() => {
  const { g, pc, stand, give, sc, w } = atPlant("special-2");
  // Nothing in his hands: the free tin is the big button. With one: the pipe he's stood at.
  assert.equal(main(g, pc)!.label, "Take a Rocket Tonic");
  give("sleepy_syrup");
  stand("away"); assert.equal(main(g, pc)!.label, "Put in VISITORS pipe");
  assert.equal(whatItDoes(w, pc, main(g, pc)!), "Portugal drink the Sleepy Syrup. Half asleep till half-time.");
  stand("front"); assert.equal(main(g, pc)!.label, "Put in VISITORS pipe", "in the middle it's still the visitors': the wrong pipe takes walking to");
  assert.ok(!opt(g, pc, /HOME pipe/), "one pipe at a time: the one he's stood at");
  stand("home"); assert.equal(main(g, pc)!.label, "Put in HOME pipe");
  assert.equal(whatItDoes(w, pc, main(g, pc)!), "England drink the Sleepy Syrup. Half asleep till half-time.");
  // (The big button shows a label's first four words: the pipe has to be among them.)
  for (const o of options(w, pc, null).filter((q) => q.action?.verb === "scheme")) assert.match(o.label.split(" ").slice(0, 4).join(" "), /pipes?$|Tonic$/, o.label);
  // Off the coach, beside it, nothing's offered: he hasn't walked up to it.
  const a = arrivalSpot(); pc.x = a.x; pc.y = a.y;
  assert.ok(!options(w, pc, null).some((o) => o.action?.verb === "scheme" && String(o.action.arg).startsWith("special:")));
  // The board: nothing while the button says it all; when it's served, once a pipe's loaded; and with the free
  // tin gone and his hands empty, what else the thing takes. One at a time, short.
  const board = (ww: typeof w) => schemeThings(ww).filter((t) => t.board && Math.abs(t.x - plantSpots().cx) < 0.1).map((t) => t.board!);
  const fresh = atPlant("special-2b", { looked: false });
  assert.deepEqual(board(fresh.w), [], "no board till he's looked");
  assert.equal(main(fresh.g, fresh.pc)!.label, "Look at the pipes");
  fresh.press(/^Look at the pipes$/);
  assert.deepEqual(board(fresh.w), [], "nor while the free tin's there to take");
  fresh.press(/^Take a Rocket Tonic$/);
  assert.deepEqual(board(fresh.w), [], "nor with it in his hand");
  fresh.press(/^Put in VISITORS pipe$/);
  assert.equal(board(fresh.w).length, 1); assert.match(board(fresh.w)[0], /^VISITORS · SERVED IN 0:0[5-9]$/);
  run(fresh.g, SERVE_SECS + 1);
  assert.deepEqual(board(fresh.w), ["ALSO TAKES SYRUP, POWDER, WORSE"]);
  void sc;
}));

test("the plant: each token is one football state, on whichever side's pipe it went down", () => calm(() => {
  const want: Record<string, [string, string, boolean]> = {
    rocket_tonic: ["hyper", "motivated", false], sleepy_syrup: ["lethargic", "lethargic", false], dodgy_electrolytes: ["confused", "confused", false],
    powder: ["hyper", "hyper", true], ronson_filth: ["sick", "sick", true], pint_filth: ["sick", "sick", true],
    mdma: ["loved", "loved", true],
  };
  assert.deepEqual(TOKENS.map((t) => t.def).sort(), Object.keys(want).sort());
  for (const tk of TOKENS) for (const pipe of ["away", "home"] as const) {
    const { g, w, pc, ev, stand, give, press, sc } = atPlant(`special-tk-${tk.def}-${pipe}`);
    const [away, home, whole] = want[tk.def], id = pipe === "away" ? away : home, team = pipe === "away" ? 1 : 0;
    const it = give(tk.def); stand(pipe);
    const o = main(g, pc)!;
    assert.equal(o.label, `Put in ${pipe === "away" ? "VISITORS" : "HOME"} pipe`);
    const hint = whatItDoes(w, pc, o);
    // (Sick says what will be seen and where, which takes a second line: the vat, WP after 8.)
    assert.ok(hint.startsWith(`${pipe === "away" ? "Portugal" : "England"} drink the ${tk.name}.`) && hint.length <= (id === "sick" || tk.def === "powder" ? 96 : 72), hint);
    if (id === "sick") assert.match(hint, /spew and shit themselves on the pitch/); else assert.equal(/all match/.test(hint), whole, hint);
    assert.equal(dispatch(w, o.action!).ok, true);
    assert.equal(it.loc.k, "gone", "it's gone into the machine");
    assert.equal(plantView(w)!.pipes[pipe]!.token, tk.def);
    run(g, SERVE_SECS - 1);
    assert.ok(!hasState(w, id as any, team), "not before the drinks are served");
    run(g, 2);
    assert.ok(hasState(w, id as any, team), `${tk.def} down the ${pipe} pipe: ${id}`);
    assert.ok(!hasState(w, id as any, team === 1 ? 0 : 1), "and only that side");
    assert.equal(!!sc.vars[`half_${pipe}`], !whole, "the cheap ones last a half");
    assert.equal(ev.filter((e) => e.type === "scheme_news" && e.scheme === "special").length, 1, "said once");
    assert.equal(plantView(w)!.pipes[pipe], null, "and the pipe's empty again");
    assert.equal(plantView(w)!.got[pipe], tk.def);
  }
}));

test("the plant: the wrong pipe does it to England, straight away; one token a pipe; the last drink wins", () => calm(() => {
  // Down the wrong pipe: England get it, there and then (no lever now: they drink it as he watches).
  { const { g, w, pc, ev, stand, give, press } = atPlant("special-wrong-1");
    give("sleepy_syrup"); stand("home");
    assert.equal(press(/^Put in HOME pipe$/).ok, true);
    assert.ok(ev.some((e) => e.type === "special_spike" && e.pipe === "home"), "he says something as it goes in");
    assert.ok(!opt(g, pc, /^Flush/), "there's no lever");
    run(g, SERVE_SECS + 1);
    assert.ok(hasState(w, "lethargic", 0), "England are half asleep"); assert.ok(!hasState(w, "lethargic", 1));
    assert.ok(ev.some((e) => e.type === "scheme_news" && /^ENGLAND'S DRESSING ROOM/.test(e.text)));
    assert.ok(preparations(w).some((p) => p.id === "home" && p.who === "England"), "and it's down as England's"); }
  // One token per pipe at a time; a later serving replaces an earlier one.
  { const { g, w, pc, stand, give, press } = atPlant("special-wrong-3");
    give("rocket_tonic"); stand("away"); press(/^Put in VISITORS pipe$/);
    give("ronson_filth"); run(g, 2);
    assert.ok(!opt(g, pc, /^Put in/), "the pipe's full");
    run(g, SERVE_SECS);
    assert.ok(hasState(w, "hyper", 1));
    press(/^Put in VISITORS pipe$/); run(g, SERVE_SECS + 1);
    assert.ok(hasState(w, "sick", 1) && !hasState(w, "hyper", 1), "the last drink wins"); }
}));

test("the plant: nobody minds it (WP2): with the drayman stood watching, looking, taking and loading all work, and he says nothing", () => calm(() => {
  const { g, w, pc, ev, sp, sc, dray, stand } = atPlant("special-watch", { looked: false, dray: "here" });
  dray.hiddenIn = undefined; dray.x = sp.cx - 0.5; dray.y = sp.y1 + 4; dray.facing = -Math.PI / 2; dray.npc!.plan = [{ k: "wait", s: 60 }]; dray.npc!.mode = "routine";
  const look = main(g, pc)!;
  assert.equal(look.label, "Look at the pipes");
  assert.equal(whatItDoes(w, pc, look), "A proper look at where they go.");
  assert.equal(dispatch(w, look.action!).ok, true); assert.ok(sc.clues.pipes);
  dispatch(w, main(g, pc)!.action!);
  assert.equal(w.state.items[pc.hand!]?.def, "rocket_tonic", "the free tin");
  stand("away");
  assert.equal(whatItDoes(w, pc, main(g, pc)!), "Portugal drink the Rocket Tonic. Wired till half-time: they lump people.");
  dispatch(w, main(g, pc)!.action!);
  assert.ok(plantView(w)!.pipes.away, "it's in");
  assert.ok(!ev.some((e) => e.type === "special_no"));
}));

test("the plant: seen from inside the ground before kick-off, it's on the big screen; a half's worth is gone at half-time", () => calm(() => {
  const { g, w, s, pc, ev, stand, give, press, sc } = atPlant("special-screen");
  give("dodgy_electrolytes"); stand("away"); press(/^Put in VISITORS pipe$/);
  give("powder"); stand("home"); press(/^Put in HOME pipe$/);
  // He's in his seat when they're served.
  pc.x = 0; pc.y = 33; s.stadium!.admitted = true;
  assert.ok(VENUE.inside(pc.x, pc.y));
  run(g, SERVE_SECS + 1);
  const news = ev.filter((e) => e.type === "scheme_news" && e.scheme === "special").map((e) => e.text);
  assert.ok(news.some((t) => /^BIG SCREEN: [A-Z' -]+ WARMING UP\. AT THE WRONG END\.$/.test(t)), news.join(" / "));
  assert.ok(news.some((t) => /^ENGLAND'S DRESSING ROOM/.test(t)));
  assert.ok(news.every((t) => t.length <= 64));
  assert.ok(hasState(w, "confused", 1) && hasState(w, "hyper", 0));
  // On to half-time: the electrolytes have worn off Portugal; England are on the powder till the end.
  // (The whistle's gone for the break. Playing fifteen minutes of football to get here would prove nothing more.)
  s.match!.phase = "break"; s.match!.period = 1; s.match!.phaseUntil = s.tick + 60 * 30;
  run(g, 1);
  assert.ok(!hasState(w, "confused", 1), "worn off"); assert.ok(hasState(w, "hyper", 0), "the powder hasn't");
  assert.ok(ev.some((e) => e.type === "scheme_news" && /^HALF-TIME: THE DODGY ELECTROLYTES HAS WORN OFF PORTUGAL$/.test(e.text)));
  assert.equal(sc.vars.got_away, 0); assert.equal(sc.vars.got_home, 4);
}));

test("Home Advantage: the same plant, England's pipe, any time; it's in his preparations as England's", () => calm(() => {
  const { g, w, s, pc, ev, stand, press } = atPlant("special-home");
  assert.ok(!preparations(w).some((p) => p.id === "home"));
  // The free tonic, down England's pipe: on purpose, so no "wrong pipe" and the lever isn't the big button.
  assert.equal(press(/^Take a Rocket Tonic$/).ok, true);
  stand("home");
  assert.equal(main(g, pc)!.label, "Put in HOME pipe");
  dispatch(w, main(g, pc)!.action!);
  run(g, 1);
  assert.ok(ev.some((e) => e.type === "scheme_play" && e.variant === "home" && e.beats.some((b: any) => b.caption === "MEANWHILE: ENGLAND'S DRINKS")));
  assert.ok(ev.some((e) => e.type === "special_spike" && e.pipe === "home" && e.token === "rocket_tonic"));
  // (Looking at the pipes started the Visitors' Special too: that's on his list as under way.)
  assert.deepEqual(preparations(w).filter((p) => p.id === "home").map((p) => [p.id, p.who, p.state]), [["home", "England", "under way"]]);
  run(g, SERVE_SECS);
  assert.ok(hasState(w, "motivated", 0));
  assert.ok(ev.some((e) => e.type === "mission_done" && e.mission === "home" && e.ok));
  assert.equal(preparations(w).find((p) => p.id === "home")!.state, "ready");
  void s;
}));

test("the plant: Ronson, fed, leaves a token behind; and the yard still works round it", () => calm(() => {
  const { g, w, s, st, pc, ev, sc, stand, press } = atPlant("special-filth");
  // (However he came by his dinner: dog.ts marks the three seconds he spends on it.)
  const dog = s.actors[st.dog!.id];
  st.dog!.eatUntil = s.tick + 180;
  run(g, 9);
  const filth = Object.values(s.items).find((i) => i.def === "ronson_filth");
  assert.ok(filth && filth.loc.k === "ground" && Math.hypot(filth.loc.x - dog.x, filth.loc.y - dog.y) < 2, "where he ate");
  assert.ok(ev.some((e) => e.type === "special_filth")); assert.ok(sc.clues.filth);
  pc.x = (filth!.loc as any).x; pc.y = (filth!.loc as any).y + 0.5;
  assert.equal(dispatch(w, { verb: "take", actor: pc.id, item: filth!.id }).ok, true);
  stand("away"); press(/^Put in VISITORS pipe$/);
  run(g, SERVE_SECS + 1);
  assert.ok(hasState(w, "sick", 1));

  // The plant stands clear of where he's dropped, of the lorry's run, and of the ways in and out of the yard.
  const a = arrivalSpot(), body = SOLID.filter((q) => q.prop && q.x < PLANT.x1 + 0.01 && q.x + q.w > PLANT.x0 - 0.01 && q.y < PLANT.y1 + 0.01 && q.y + q.h > PLANT.y0 - 0.01);
  assert.ok(body.length >= 1, "it's solid");
  for (const q of SOLID) assert.ok(!(a.x + 0.55 > q.x && a.x - 0.55 < q.x + q.w && a.y + 0.55 > q.y && a.y - 0.55 < q.y + q.h), "nothing's been built on the spot he arrives at");
  const R = VENUE.delivery.route;
  for (let i = 0; i + 3 < R.length; i += 2) for (const p of [PLANT.home, PLANT.homeLeg, PLANT.awayLeg, PLANT.dock]) {
    const [x0, y0, x1, y1] = [R[i], R[i + 1], R[i + 2], R[i + 3]], t = Math.max(0, Math.min(1, ((p.x - x0) * (x1 - x0) + (p.y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2 || 1)));
    assert.ok(Math.hypot(p.x - (x0 + (x1 - x0) * t), p.y - (y0 + (y1 - y0) * t)) > 2.5, "not on the lorry's road");
  }
  for (const [from, to] of [[{ x: -28, y: 72 }, { x: -20, y: 55 }], [{ x: -34.8, y: 68 }, { x: -28, y: 69.5 }], [{ x: -28, y: 70 }, { x: 0, y: 50 }], [{ x: 83, y: -7 }, { x: 76.2, y: -12.6 }]])
    assert.ok(findPath(from.x, from.y, to.x, to.y).length > 0, `a way from ${from.x},${from.y} to ${to.x},${to.y}`);
}));

test("coke at the pipe: he's asked how much (up to the four in a bag); three lines and their captain's out for blood", () => calm(() => {
  const { g, w, s, pc, ev, stand, give, sc } = atPlant("special-dose");
  const bag = give("powder"); bag.uses = 4;
  stand("away");
  const dz = doseAsk(w, pc)!;
  assert.deepEqual([dz.pipe, dz.max], ["away", 4]);
  // Three of the four go in; the last line stays in the bag, in his hand.
  assert.equal(dispatch(w, { verb: "scheme", actor: pc.id, arg: dz.arg, amount: 3 }).ok, true);
  assert.equal(bag.uses, 1); assert.equal(pc.hand, bag.id);
  assert.equal(ev.find((e) => e.type === "special_spike")!.dose, 3);
  run(g, SERVE_SECS + 1);
  assert.ok(hasState(w, "hyper", 1));
  const drunk = ev.find((e) => e.type === "special_drunk")!;
  assert.equal(drunk.dose, 3);
  const kill = (s.stadium!.mstates ?? []).find((x) => x.id === "talk" && x.kind === "kill" && x.team === 1);
  assert.ok(kill && kill.who.length >= 9, "out to hurt people, the lot of them");
  const play = ev.find((e) => e.type === "scheme_play" && e.scheme === "special")!;
  assert.match(play.beats[play.beats.length - 1].caption, /weapon/);
  // One line, England's pipe: wired till half-time, nobody hurt.
  const b = atPlant("special-dose-1"), bag2 = b.give("powder"); bag2.uses = 2;
  b.stand("home");
  const d2 = doseAsk(b.w, b.pc)!;
  assert.equal(d2.max, 2);
  dispatch(b.w, { verb: "scheme", actor: b.pc.id, arg: d2.arg, amount: 1 });
  run(b.g, SERVE_SECS + 1);
  assert.ok(hasState(b.w, "hyper", 0)); assert.equal(b.sc.vars.half_home, 1, "a half's worth");
  assert.ok(!(b.s.stadium!.mstates ?? []).some((x) => x.kind === "kill"));
  assert.equal(bag2.uses, 1);
  void sc;
}));

test("the Visitors' Special is the same every time for the same seed", () => calm(() => {
  const go = () => { const g = createGame("special-det"), ev = events(g), r = follow(g, 240), s = g.w.state, pc = s.actors[s.stadium!.pc]; run(g, 5);
    return JSON.stringify({ r, vars: schemeState(g.w, "special")!.vars, fs: s.stadium!.fstates, pc: [pc.x, pc.y], rng: s.rng.world, n: ev.length, news: ev.filter((e) => e.type === "scheme_news") }); };
  const a = go(), b = go();
  assert.equal(a, b);
  assert.ok(JSON.parse(a).r.doneAt > 0);
}, true));

test("three lines and a knife: give it him and, in play, he stabs one of theirs dead; the ref sends him off", () => {
  setPace({ kickoffAt: 20, calm: true });
  try {
    const g = createGame("special-knife"), w = g.w, s = w.state, pc = s.actors[s.stadium!.pc], ev = events(g);
    const eng = s.match!.teams[0].squad.map((id) => s.actors[id]).filter((a) => a.fb!.status === "playing" && a.fb!.role !== "GK");
    let man = eng[5];
    // (What three lines down England's pipe leave them on: fstates.ts's KILL team talk.)
    s.stadium!.mstates = [{ id: "talk", kind: "kill", team: 0, who: eng.map((a) => a.id), group: "special", from: s.tick, cause: "Home Advantage" }];
    const knife = spawnItem(s, "knife", { k: "pocket", a: pc.id });
    pc.x = man.x + 1; pc.y = man.y;
    const o = options(w, pc, null).find((x) => x.label === "Give him the knife");
    assert.ok(o, options(w, pc, null).map((x) => x.label).join(" | "));
    assert.equal(whatItDoes(w, pc, o!), "He's coked up: he goes looking for one of theirs with it. Whoever he gets to is dead.");
    assert.equal(dispatch(w, o!.action!).ok, true);
    assert.equal(knife.loc.k, "hand"); man = s.actors[(knife.loc as any).a];
    assert.ok(man.fb && man.fb.team === 0 && Math.hypot(man.x - pc.x, man.y - pc.y) < 1.8, "the nearest of them");
    pc.x = -60; pc.y = 60;
    let k = 0;
    while (s.match!.phase !== "live" && k++ < 60 * 900) stepGame(g);
    assert.equal(s.match!.phase, "live", "kicked off");
    assert.equal(man.hand, knife.id, "still got it");
    // In play: keep one of theirs at his elbow till it happens.
    const opp = s.match!.teams[1].squad.map((id) => s.actors[id]).find((a) => a.fb!.status === "playing" && a.fb!.role !== "GK")!;
    let n = 0;
    while (!ev.some((e) => e.type === "fb_stabbed") && n++ < 60 * 30) { if (s.match!.phase === "live") { opp.x = man.x + 1; opp.y = man.y; } stepGame(g); }
    const st = ev.find((e) => e.type === "fb_stabbed")!;
    assert.ok(st && st.by === man.id, "he used it");
    assert.ok(s.actors[st.on].dead, "and the other one's dead (owner, 3 Dec: \"if you give them a weapon it gets fatal\")");
    // (He may stay and carry on at the body first, 5 to 8 s: the ruling comes after. Owner, 3 Dec.)
    for (let i = 0; i < 14 * 60 && !ev.some((e) => (/^fb_foul(_missed|_unjudged)?$/.test(e.type) || e.type === "fb_var_start" && e.what === "conduct") && e.by === man.id); i++) stepGame(g);
    // (Seen, missed, nobody to see it, or VAR looking at it: the rest of them are out for blood too, and the referee
    // may be on the floor.)
    assert.ok(ev.some((e) => (/^fb_foul(_missed|_unjudged)?$/.test(e.type) || e.type === "fb_var_start" && e.what === "conduct") && e.by === man.id), `a foul, seen or not: ${ev.filter((e) => /foul|ref_down|halt|stabbed|var/.test(e.type)).map((e) => e.type + ":" + e.by).join(" ")} phase ${s.match!.phase}`);
  } finally { setPace({ kickoffAt: 330, calm: false }); }
});

// Owner, 4 Dec: "allow footballers to be given any weapon, each with its own attack animation".
for (const [def, label] of [["hammer", "Give him the hammer"], ["bottle", "Give him the bottle"], ["corner_flag", "Give him the flag"]] as const) {
  test(`three lines and a ${def}: give it him and he goes at one of theirs with it, his own way`, () => {
    setPace({ kickoffAt: 20, calm: true });
    try {
      const g = createGame(`special-${def}`), w = g.w, s = w.state, pc = s.actors[s.stadium!.pc], ev = events(g);
      const eng = s.match!.teams[0].squad.map((id) => s.actors[id]).filter((a) => a.fb!.status === "playing" && a.fb!.role !== "GK");
      s.stadium!.mstates = [{ id: "talk", kind: "kill", team: 0, who: eng.map((a) => a.id), group: "special", from: s.tick, cause: "Home Advantage" }];
      const it = spawnItem(s, def, { k: "pocket", a: pc.id });
      pc.x = eng[5].x + 1; pc.y = eng[5].y;
      const o = options(w, pc, null).find((x) => x.label === label);
      assert.ok(o, options(w, pc, null).map((x) => x.label).join(" | "));
      assert.match(whatItDoes(w, pc, o!), /^He's coked up: he goes looking for one of theirs with it\. /, "says what it does");
      assert.ok(!options(w, pc, null).some((x) => x.label === "Give him the knife"), "no knife on offer without one");
      assert.equal(dispatch(w, o!.action!).ok, true);
      const man = s.actors[(it.loc as any).a];
      assert.equal(it.loc.k, "hand"); assert.ok(man.fb && man.fb.team === 0);
      pc.x = -60; pc.y = 60;
      let k = 0;
      while (s.match!.phase !== "live" && k++ < 60 * 900) stepGame(g);
      const opp = s.match!.teams[1].squad.map((id) => s.actors[id]).find((a) => a.fb!.status === "playing" && a.fb!.role !== "GK")!;
      // (Up to a minute and a quarter: all of them on the KILL talk, another may refuse a card and do the referee
      // first, and play stops for that. authority.ts defies.)
      let n = 0;
      while (!ev.some((e) => e.type === "fb_assault" && e.by === man.id) && n++ < 60 * 75) { if (s.match!.phase === "live") { opp.x = man.x + 1; opp.y = man.y; } stepGame(g); }
      const hit = ev.find((e) => e.type === "fb_assault" && e.by === man.id)!;
      assert.ok(hit, `he went at somebody: item ${JSON.stringify(it.loc)} ${ev.filter((e) => e.by === man.id || e.who === man.id).map((e) => e.type).slice(-12).join(" ")}`);
      assert.equal(hit.item, def, "with it");
      assert.equal(hit.kind, def === "hammer" ? "club" : def === "bottle" ? "glass" : "swing", "his own way of using it");
      const st = ev.find((e) => e.type === "fb_stabbed" && e.by === man.id);
      if (st) { assert.equal(st.how, def === "corner_flag" ? "impale" : "skull"); assert.ok(s.actors[st.on].dead); }
      if (def === "bottle") assert.equal(it.loc.k, "gone", "a bottle goes over a head once");
      if (def === "corner_flag" && st) assert.equal(it.loc.k, "ground", "and the flag's left in him");
    } finally { setPace({ kickoffAt: 330, calm: false }); }
  });
}

// ---- Owner, 4 Dec: "tap a hatch then choose the item; coke never snorted by a tap near a pipe". ----
test("at a hatch the machine lists everything on him it takes, each with what it does; and no line by the plant", () => calm(() => {
  const { w, s, pc, stand, give } = atPlant("choose");
  give("rocket_tonic");
  spawnItem(s, "powder", { k: "pocket", a: pc.id }); spawnItem(s, "ronson_filth", { k: "pocket", a: pc.id }); spawnItem(s, "flask", { k: "pocket", a: pc.id });
  stand("away");
  const ch = pipeChoices(w, pc)!;
  assert.ok(ch, "a choice at the hatch");
  assert.equal(ch.pipe, "away");
  assert.deepEqual(ch.items.map((i) => i.def), ["rocket_tonic", "powder", "ronson_filth"], "what the machine takes, what's in his hand first; not the flask");
  assert.deepEqual(ch.items.map((i) => i.arg), ["special:put_away", "special:put_away_4", "special:put_away_5"]);
  for (const i of ch.items) assert.ok(i.does.length > 10, `${i.def} says what it is: ${i.does}`); // (Not what it does on the pitch: owner, 4 Dec.)
  assert.equal(ch.items[1].lines, 4, "the bag says how many lines are in it");
  assert.match(whatItDoes(w, pc, opt({ w } as Game, pc, /^Put in VISITORS pipe$/)!), /^Choose what goes in\./, "the button says it will ask");
  // The filth, chosen: it goes in, not the tonic in his hand.
  assert.equal(dispatch(w, { verb: "scheme", actor: pc.id, arg: ch.items[2].arg }).ok, true);
  assert.equal(schemeState(w, "special")!.vars.in_away, TOKENS.findIndex((t) => t.def === "ronson_filth") + 1);
  assert.ok(pc.hand && s.items[pc.hand].def === "rocket_tonic", "the tonic is still in his hand");
  // By the plant, the bag of powder is for the pipes: no line offered, from the ring or from the bag.
  assert.ok(nearPlant(w, pc));
  assert.ok(!options(w, pc, null).some((o) => /^Do a line/.test(o.label)), "no line by the plant");
  pc.x += 30;
  assert.ok(!nearPlant(w, pc));
  assert.ok(options(w, pc, null).some((o) => /^Do a line/.test(o.label)), "a line anywhere else");
}));

test("what a captain says over the special drink is recorded: every toast and every after-effect, for England and each of the three they play", () => {
  // (tools/drink_lines.py makes them; the view asks for v_sd_<side>_<key>.)
  for (const t of TOKENS) for (const dose of [1, 3]) assert.ok(VOICED_AFTER[afterKey(t.def, dose)], `${t.def} has a line`);
  const missing: string[] = [];
  for (const side of ["eng", "por", "bra", "arg"]) {
    for (let i = 1; i <= TOASTS; i++) if (!existsSync(`assets/audio/v_sd_${side}_t${i}.mp3`)) missing.push(`${side} t${i}`);
    for (const k of Object.keys(VOICED_AFTER)) if (!existsSync(`assets/audio/v_sd_${side}_${k}.mp3`)) missing.push(`${side} ${k}`);
  }
  assert.deepEqual(missing, []);
});

test("by the plant the big button only opens it: one tap to use the machine, then the choices (owner, 5 Dec)", () => calm(() => {
  const { g, pc, stand, give } = atPlant("plant-one-button", { looked: false });
  give("powder"); stand("home");
  const big = options(g.w, pc, null).filter((o) => o.priority > 0).sort((a, b) => b.priority - a.priority)[0];
  assert.equal(big?.label, "Use the drinks machine");
  assert.equal(big?.sheet?.kind, "plant");
  assert.ok(!options(g.w, pc, null).some((o) => /^(Look at the pipes|Put in )/.test(o.label)), "no pipe of its own on the buttons");
}));
