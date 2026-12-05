// The pub's waste vat (src/stadium/vat.ts), the pint it fills, the pipes it goes down, and what the `sick` state
// then does on the pitch (src/stadium/fstates.ts). And the beer line's two cut-aways.
import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnItem } from "../src/core/items";
import type { Actor } from "../src/core/types";
import { dispatch } from "../src/core/verbs";
import { createGame, stepGame, type Game } from "../src/stadium/game";
import { arrivalSpot, hasVat, setPace, SOLID, VAT, VENUE, areaAt } from "../src/stadium/layout";
import { options, type Option } from "../src/stadium/context";
import { hasState, setState } from "../src/stadium/fstates";
import { findPath } from "../src/stadium/nav";
import { whatItDoes } from "../src/stadium/outcomes";
import { schemeState, schemeOptionsAll } from "../src/stadium/schemes";
import { plantSpots, SERVE_SECS, TOKENS } from "../src/stadium/scheme_special";
import { atVat, BAR_CUT, HOSE_CUT, vatView } from "../src/stadium/vat";
import { hoseAt } from "../src/stadium/beer";
import { present } from "../src/football/present";

const run = (g: Game, seconds: number, each?: () => void) => { for (let i = 0; i < seconds * 60; i++) { each?.(); stepGame(g); } };
const events = (g: Game) => { const out: any[] = []; g.w.bus.on((e) => out.push(e)); return out; };
/** The game as the build runs it: nine minutes to kick-off, the calm street. */
const calm = <T>(f: () => T): T => { setPace({ kickoffAt: 540, calm: true }); try { return f(); } finally { setPace({ kickoffAt: 330, calm: false }); } };
// (The pipes' own buttons live in the drinks machine's sheet since 5 Dec: these merge them back in, as the sheet offers them.)
const all = (g: Game, pc: Actor): Option[] => [...options(g.w, pc, null).filter((o) => o.sheet?.kind !== "plant"),
  ...schemeOptionsAll(g.w, pc).filter((o) => o.arg.startsWith("special:") && !options(g.w, pc, null).some((x) => x.action?.arg === o.arg)).map((o) => ({ label: o.label, priority: o.priority, action: { verb: "scheme", actor: pc.id, arg: o.arg } }) as Option)];
const main = (g: Game, pc: Actor): Option | undefined => all(g, pc).filter((o) => o.priority > 0).sort((a, b) => b.priority - a.priority)[0];
const opt = (g: Game, pc: Actor, re: RegExp) => all(g, pc).find((o) => re.test(o.label));
const carrying = (g: Game, pc: Actor) => [pc.hand, ...pc.pockets].filter((x): x is string => !!x).map((id) => g.w.state.items[id].def);

function start(seed: string) {
  const g = createGame(seed), w = g.w, s = w.state, st = s.stadium!, pc = s.actors[st.pc], ev = events(g);
  run(g, 1);
  const stand = (p: { x: number; y: number }) => { pc.x = p.x; pc.y = p.y; pc.moveX = pc.moveY = 0; };
  const empty = () => { for (const id of [pc.hand, ...pc.pockets]) if (id) delete s.items[id]; pc.hand = null; pc.pockets = []; };
  const give = (def: string, where: "hand" | "pocket" = "hand") => spawnItem(s, def, where === "hand" ? { k: "hand", a: pc.id } : { k: "pocket", a: pc.id });
  return { g, w, s, st, pc, ev, stand, empty, give };
}

test("the vat: it stands in the alley by the pub toilets, clear of the wall, and he can walk to it", () => calm(() => {
  const { g } = start("vat-place");
  assert.ok(hasVat());
  const body = SOLID.filter((q) => q.prop && Math.abs(q.x - VAT.x0) < 0.01 && Math.abs(q.y - VAT.y0) < 0.01);
  assert.equal(body.length, 1, "it's solid");
  // Outside: in the alley, not in the pub or its toilets; and nothing else solid is stood in it.
  for (const [x, y] of [[VAT.x0, VAT.y0], [VAT.x1, VAT.y0], [VAT.x0, VAT.y1], [VAT.x1, VAT.y1], [VAT.stand.x, VAT.stand.y]]) assert.ok(!/pub|toilet|cubicle/.test(areaAt(x, y).id), `(${x}, ${y}) is in ${areaAt(x, y).id}`);
  for (const q of SOLID) if (q !== body[0]) assert.ok(!(q.x < VAT.x1 && q.x + q.w > VAT.x0 && q.y < VAT.y1 && q.y + q.h > VAT.y0), "nothing overlaps it");
  // The pipe comes from the toilets' wall, and the tank is beside the toilets.
  assert.ok(VAT.pipeY > 62 && VAT.pipeY < 68 && VAT.wallX === -62.5);
  // He can walk to it from where the coach drops him, and the alley is still an alley either side of it.
  const a = arrivalSpot();
  const path = findPath(a.x, a.y, VAT.stand.x, VAT.stand.y);
  assert.ok(path && path.length > 1, "a way from the yard to the vat");
  assert.ok(findPath(-66, 84, -66, 50), "the alley still goes through, north to south");
  assert.ok(VAT.wallX - VAT.x1 > 3, "room to pass between it and the pub");
  // Empty glasses where he'll see them: by the tank, and by where he's dropped.
  const glasses = Object.values(g.w.state.items).filter((i) => i.def === "pint_glass" && i.loc.k === "ground").map((i) => i.loc as { x: number; y: number });
  assert.ok(glasses.filter((p) => Math.hypot(p.x - VAT.stand.x, p.y - VAT.stand.y) < 3).length >= 2, "two by the vat");
  assert.ok(glasses.some((p) => Math.hypot(p.x - a.x, p.y - a.y) < 3), "one by the coach stop");
  // The older tests' alley is as it was.
  setPace({ kickoffAt: 330, calm: false });
  createGame("vat-old");
  assert.ok(!hasVat() && !SOLID.some((q) => q.prop && Math.abs(q.x - VAT.x0) < 0.01 && Math.abs(q.y - VAT.y0) < 0.01), "no tank in the old tests' world");
}));

test("filling a glass: only at the vat, only with an empty glass; the button says what it is for", () => calm(() => {
  const { g, w, s, pc, ev, stand, empty, give } = start("vat-fill");
  empty();
  // At the vat with nothing: no button.
  stand(VAT.stand);
  assert.ok(atVat(pc));
  assert.ok(!opt(g, pc, /Fill glass/), "no glass, no button");
  assert.equal(dispatch(w, { verb: "scheme", actor: pc.id, arg: "vat:fill" }).ok, false);
  // With a full pint: no. With an empty glass a long way off: no.
  give("pint");
  assert.ok(!opt(g, pc, /Fill glass/), "a pint of lager is not an empty glass");
  empty(); give("pint_glass");
  stand(arrivalSpot());
  assert.ok(!atVat(pc) && !opt(g, pc, /Fill glass/), "not from the yard");
  assert.equal(dispatch(w, { verb: "scheme", actor: pc.id, arg: "vat:fill" }).ok, false);
  // Nor from the cubicle on the other side of the wall.
  stand({ x: -61.4, y: 63.4 });
  assert.ok(!atVat(pc) && !opt(g, pc, /Fill glass/), "not through the wall");
  // At the vat, glass in hand: it is the big button, and the line over it says what it's for.
  stand(VAT.stand);
  const m = main(g, pc);
  assert.equal(m?.label, "Fill glass from vat");
  const hint = whatItDoes(w, pc, m!);
  assert.match(hint, /pub waste/i); assert.match(hint, /pipe/i); assert.match(hint, /team/i);
  assert.equal(dispatch(w, m!.action!).ok, true);
  assert.deepEqual(carrying(g, pc), ["pint_filth"], "the glass is now a pint of pub waste, in the same hand");
  assert.equal(s.items[pc.hand!].def, "pint_filth");
  assert.ok(ev.some((e) => e.type === "vat_fill" && e.first));
  assert.ok(!opt(g, pc, /Fill glass/), "nothing left to fill");
  // A glass in his pocket fills in his pocket.
  empty(); give("brick"); give("pint_glass", "pocket");
  assert.equal(main(g, pc)?.label, "Fill glass from vat");
  assert.equal(dispatch(w, { verb: "scheme", actor: pc.id, arg: "vat:fill" }).ok, true);
  assert.deepEqual(carrying(g, pc), ["brick", "pint_filth"]);
  // The pipe coughs on a clock: about every seventeen seconds, never faster than every ten.
  const before = ev.filter((e) => e.type === "vat_gush").length;
  run(g, 40);
  const gushes = ev.filter((e) => e.type === "vat_gush");
  assert.ok(gushes.length - before >= 2);
  for (let i = 1; i < gushes.length; i++) assert.ok(gushes[i].t - gushes[i - 1].t >= 60 * 10, "not on a short loop");
  assert.ok(vatView(w)!.since < 20);
}));

test("drunk by Grozz himself: up it comes, the glass is his again, and the rest follows", () => calm(() => {
  const { g, w, s, st, pc, ev, stand, empty, give } = start("vat-drink");
  empty(); stand({ x: -66, y: 70 });
  const it = give("pint_filth");
  assert.equal(dispatch(w, { verb: "consume", actor: pc.id, item: it.id }).ok, true);
  // He savours it first, then it comes up as a jet in front of him (owner, 4 Dec).
  assert.ok(ev.some((e) => e.type === "sewage_relish" && e.who === pc.id), "he says how lovely it is");
  assert.ok(!ev.some((e) => e.type === "spew" && e.who === pc.id), "not straight away");
  run(g, 2);
  const sp = ev.find((e) => e.type === "spew" && e.who === pc.id && e.self && e.jet);
  assert.ok(sp, "up it comes, a jet of it");
  assert.ok(Math.hypot(sp.x - pc.x, sp.y - pc.y) > 2, "landing metres in front of him");
  assert.deepEqual(carrying(g, pc), ["pint_glass"]);
  assert.ok((st.flags.pcLax ?? 0) > s.tick, "and the laxative in it is on its way");
  run(g, 50);
  assert.ok(ev.some((e) => e.type === "accident" && e.who === pc.id), "which arrives");
}));

test("down the tubes: either pipe takes it, the hint says what and to whom, and that side is sick", () => calm(() => {
  assert.ok(TOKENS.some((t) => t.def === "pint_filth" && t.away === "sick" && t.home === "sick" && t.whole));
  for (const pipe of ["away", "home"] as const) {
    const { g, w, s, st, pc, ev, stand, empty, give } = start(`vat-pipe-${pipe}`);
    const dray = Object.values(s.actors).find((a) => a.npc?.job === "worker")!, lorry = st.vehicles.lorry;
    dray.hiddenIn = lorry.cargo; lorry.until = s.tick + 60 * 3600;
    const sp = plantSpots(), sc = schemeState(w, "special")!;
    stand(sp.front);
    assert.equal(dispatch(w, opt(g, pc, /^Look at the pipes$/)!.action!).ok, true);
    empty(); give("pint_filth");
    stand(pipe === "home" ? sp.atHome : sp.atAway);
    const m = main(g, pc), name = pipe === "home" ? "HOME" : "VISITORS", side = pipe === "home" ? "England" : "Portugal";
    assert.equal(m?.label, `Put in ${name} pipe`);
    const hint = whatItDoes(w, pc, m!);
    assert.match(hint, new RegExp(`^${side} drink the Pub Waste\\.`)); assert.match(hint, /spew/); assert.match(hint, /shit themselves/); assert.match(hint, /on the pitch/);
    assert.equal(dispatch(w, m!.action!).ok, true);
    assert.deepEqual(carrying(g, pc), []);
    assert.ok(ev.some((e) => e.type === "special_in" && e.token === "pint_filth" && e.pipe === pipe));
    run(g, SERVE_SECS + 1);
    assert.ok(ev.some((e) => e.type === "special_served" && e.token === "pint_filth" && e.state === "sick"));
    assert.ok(hasState(w, "sick", pipe === "home" ? 0 : 1) && !hasState(w, "sick", pipe === "home" ? 1 : 0));
    assert.ok(sc.vars[`done_${pipe}`]);
  }
}));

test("on the pitch: in waves over the first minutes, men of the side that drank it are ill where they stand, and get up or go off", () => {
  // (The old tests' day: five and a half minutes to kick-off. The state is written as a served pipe writes it.)
  const g = createGame("vat-pitch"), w = g.w, s = w.state, m = s.match!, ev = events(g);
  setState(w, "sick", 1, 0, "The Visitors' Special");
  while (m.phase === "pre" && s.tick < 60 * 600) stepGame(g);
  const ko = s.tick;
  const downAt: number[] = [];   // how many of them are on their knees, each half second
  let shortest = 11;
  run(g, 60 * 5.6, () => {
    if (s.tick % 30) return;
    const squad = m.teams[1].squad.map((id) => s.actors[id]);
    downAt.push(squad.filter((a) => a.fb!.status === "playing" && (a.fb!.ill ?? 0) > s.tick).length);
    if (m.phase === "live") shortest = Math.min(shortest, squad.filter((a) => a.fb!.status === "playing" && a.fb!.stunUntil <= s.tick && !a.fb!.boltAt).length);
  });
  const heaves = ev.filter((e) => e.type === "fb_heave"), waves = ev.filter((e) => e.type === "sick_wave"), ups = ev.filter((e) => e.type === "sick_up");
  const secs = (e: any) => (e.t - ko) / 60;
  console.log(`  waves at ${waves.map((e) => `${secs(e).toFixed(0)}s (${e.who.length}${e.line ? ", the back line" : ""})`).join(", ")}; ${heaves.length} men ill, ${ups.filter((e) => !e.off).length} carried on, ${ups.filter((e) => e.off).length} went off; fewest fit to play at once: ${shortest}`);
  // Within the stated time: the first inside half a minute of the kick-off, the last inside five minutes.
  assert.ok(waves.length >= 4 && waves.length <= 5, `four or five waves (${waves.length})`);
  assert.ok(secs(waves[0]) > 5 && secs(waves[0]) < 30, `the first one early (${secs(waves[0]).toFixed(0)}s)`);
  assert.ok(secs(waves[waves.length - 1]) > 150 && secs(waves[waves.length - 1]) < 60 * 5.2, `spread over three to five minutes (${secs(waves[waves.length - 1]).toFixed(0)}s)`);
  for (let i = 1; i < waves.length; i++) assert.ok(waves[i].t - waves[i - 1].t >= 60 * 40, "waves, not a stream");
  // Several of them, all theirs, all outfield, nobody twice; and it is on the pitch, where he stood.
  assert.ok(heaves.length >= 6 && heaves.length <= 9, `several men (${heaves.length})`);
  assert.equal(new Set(heaves.map((e) => e.id)).size, heaves.length, "nobody twice");
  for (const e of heaves) {
    const a = s.actors[e.id];
    assert.equal(a.fb!.team, 1); assert.notEqual(a.fb!.role, "GK");
    assert.ok(Math.abs(e.x) < 56 && Math.abs(e.y) < 38, "on the pitch");
    assert.ok(e.seconds >= 9 && e.seconds <= 18, "down for a while, not for good");
  }
  assert.ok(waves.some((e) => e.who.length >= 3), "one wave takes several at once");
  assert.ok(Math.max(...downAt) >= 3 && shortest <= 8, "they play on short-handed meanwhile");
  // England's men are untouched.
  assert.ok(!ev.some((e) => e.type === "fb_heave" && s.actors[e.id].fb!.team === 0));
  // Every one of them recovers or leaves: nobody is still on his knees, each got a `sick_up`, the ones who went
  // off went off down the tunnel the way a dose always ended, and at most four leave.
  assert.equal(downAt[downAt.length - 1], 0, "nobody is still down at the end");
  assert.equal(ups.length, heaves.length, "each of them got up or went");
  assert.ok(ups.some((e) => !e.off), "some carry on");
  const off = ups.filter((e) => e.off);
  assert.ok(off.length <= 4);
  for (const e of off) assert.ok(ev.some((q) => q.type === "fb_bolted" && q.id === e.id) && ev.some((q) => q.type === "fb_removed" && q.id === e.id && q.reason === "toilet"), "off at a run, and out");
  for (const e of ups.filter((q) => !q.off)) assert.equal(s.actors[e.id].fb!.status, "playing");
  // The commentators and the broadcast camera have somebody to look at for each wave.
  const cues = [...waves, ...ups].map((e) => present(e, w));
  assert.deepEqual(waves.map((e) => present(e, w)?.key.replace(/_opp$/, "")).slice(0, 2).map((k) => k?.replace(/four|second/, "two")), ["heave_first", "heave_two"]);
  for (const c of cues) if (c) assert.ok(c.who && s.actors[c.who]);
  // Nothing scripted a result: the scoreboard is whatever the football made it.
  assert.equal(m.score[0], ev.filter((e) => e.type === "fb_goal" && e.team === 0 && e.legit !== false).length);
});

test("the beer line's cut-aways: the gents, the hose and the kegs when the hose goes down; the bar, the pint and the man when it is served", () => calm(() => {
  const { g, w, s, st, pc, ev, stand } = start("vat-beer");
  const dray = Object.values(s.actors).find((a) => a.npc?.job === "worker")!, lorry = st.vehicles.lorry;
  dray.hiddenIn = lorry.cargo;
  stand({ x: hoseAt().x, y: hoseAt().y + 0.8 });
  assert.equal(dispatch(w, { verb: "hose", actor: pc.id }).ok, true);
  const plays = () => ev.filter((e) => e.type === "scheme_play" && e.scheme === "vat");
  assert.equal(plays().length, 1);
  const hose = plays()[0];
  assert.equal(hose.variant, "hose");
  assert.deepEqual(hose.beats.map((b: any) => b.caption), ["THE PUB GENTS", "UP THE HOSE", "INTO THE KEGS"]);
  // (Before the `hose` event, so the scene's older two-shot look stands aside.)
  assert.ok(ev.indexOf(hose) < ev.findIndex((e) => e.type === "hose"));
  const len = (p: any) => p.beats.reduce((n: number, b: any) => n + b.ms, 0) / 1000;
  assert.ok(len(hose) <= 10 && Math.abs(len(hose) - (HOSE_CUT.gents + HOSE_CUT.drain + HOSE_CUT.kegs)) < 0.01, "ten seconds at most");
  for (const p of [hose]) for (const b of p.beats) { assert.ok(b.cut); assert.ok(b.caption === b.caption.toUpperCase() && b.caption.split(" ").length <= 3, `a few words, in capitals: ${b.caption}`); }
  assert.equal(areaAt(hose.beats[0].x, hose.beats[0].y).id, "pub_cubicle", "the first shot is the cubicle in the pub gents");
  // Later, inside the ground: the first foul pint. (The lorry never leaves here: the kegs go round on the sack truck.)
  while (!ev.some((e) => e.type === "beer_cut" && e.part === "bar") && s.tick < 60 * 400) stepGame(g);
  const bar = plays().find((p) => p.variant === "bar");
  assert.ok(bar, "the second cut-away");
  assert.deepEqual(bar.beats.map((b: any) => b.caption), ["ON AT THE BAR", "DOWN IN ONE", "AND BACK UP"]);
  assert.ok(len(bar) <= 10 && Math.abs(len(bar) - (BAR_CUT.pull + BAR_CUT.drink + BAR_CUT.after)) < 0.01);
  assert.ok(VENUE.inside(bar.beats[0].x, bar.beats[0].y), "at the bar inside the ground");
  const cut = ev.find((e) => e.type === "beer_cut" && e.part === "bar"), served = cut.t;
  assert.ok(!ev.some((e) => e.type === "spew" && e.t <= served), "nobody is sick before the first pint is pulled");
  run(g, 8);
  const first = ev.find((e) => e.type === "spew" && !e.wee);
  assert.ok(first && first.first && first.who === cut.who, "the man who drank it is the first to bring it back");
  const lag = (first.t - served) / 60;
  assert.ok(lag > BAR_CUT.pull + BAR_CUT.drink && lag < BAR_CUT.pull + BAR_CUT.drink + BAR_CUT.after, `while the camera is on him (${lag.toFixed(1)}s)`);
  // Once a day: a second go at the hose shows nothing new.
  const b = st.beer!; b.hose = "lorry";
  assert.equal(dispatch(w, { verb: "hose", actor: pc.id }).ok, true);
  assert.equal(plays().filter((p) => p.variant === "hose").length, 1);
}));
