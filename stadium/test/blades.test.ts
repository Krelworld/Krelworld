// Knife work and things thrown hard (blades.ts).
import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnItem } from "../src/core/items";
import { dispatch } from "../src/core/verbs";
import { BLEED_OUT, knifeMove } from "../src/stadium/blades";
import { knockOut } from "../src/stadium/combat";
import { aimThrow } from "../src/stadium/context";
import { createGame, stepGame } from "../src/stadium/game";

const game = (seed: string) => { const g = createGame(seed); const s = g.w.state, st = s.stadium!, pc = s.actors[st.pc]; return { g, w: g.w, s, st, pc }; };
const fans = (s: ReturnType<typeof game>["s"], pc: { x: number; y: number }) => Object.values(s.actors).filter((a) => a.npc?.job === "fan" && !a.dead).sort((p, q) => Math.hypot(p.x - pc.x, p.y - pc.y) - Math.hypot(q.x - pc.x, q.y - pc.y));
const give = (s: ReturnType<typeof game>["s"], pc: { id: string; hand: string | null }, def: string) => { if (pc.hand) s.items[pc.hand].loc = { k: "gone" }; pc.hand = null; return spawnItem(s, def, { k: "hand", a: pc.id }); };
const knife = (pc: { id: string }, id: string, arg: string) => ({ verb: "knife", actor: pc.id, arg, target: { k: "actor" as const, id } });

test("no blade, no knife work", () => {
  const { w, s, pc } = game("blade-0");
  const lad = fans(s, pc)[0]; lad.x = pc.x + 1; lad.y = pc.y;
  assert.equal(dispatch(w, knife(pc, lad.id, "gut")).ok, false);
});

test("gutted from the front: not dead yet, then dead on his own a few seconds later", () => {
  const { g, w, s, pc } = game("blade-1");
  const lad = fans(s, pc)[0]; lad.x = pc.x + 1; lad.y = pc.y; lad.facing = Math.PI;
  give(s, pc, "knife");
  assert.equal(knifeMove(w, pc, lad), "gut");
  let bled = 0; w.bus.on((e) => { if (e.type === "bled_out" && e.who === lad.id) bled++; });
  assert.equal(dispatch(w, knife(pc, lad.id, "gut")).ok, true);
  assert.ok(lad.effects.gutted); assert.equal(lad.dead, undefined);
  assert.ok(["throat", "skull"].includes(knifeMove(w, pc, lad)!));
  for (let i = 0; i < 60 * (BLEED_OUT + 1); i++) stepGame(g);
  assert.equal(lad.dead, true); assert.equal(bled, 1);
});

test("from behind it is the throat, and that is that", () => {
  const { w, s, pc } = game("blade-2");
  const lad = fans(s, pc)[0]; lad.x = pc.x + 1; lad.y = pc.y; lad.facing = 0;
  give(s, pc, "knife");
  assert.equal(knifeMove(w, pc, lad), "throat");
  const parts: string[] = []; w.bus.on((e) => { if (e.type === "knifed") parts.push(e.part); });
  assert.equal(dispatch(w, knife(pc, lad.id, "throat")).ok, true);
  assert.equal(lad.dead, true); assert.deepEqual(parts, ["throat"]);
  assert.equal(knifeMove(w, pc, lad), null);
});

test("a man on the floor gets it in the head", () => {
  const { w, s, pc } = game("blade-3");
  const lad = fans(s, pc)[0]; lad.x = pc.x + 1; lad.y = pc.y;
  give(s, pc, "knife"); knockOut(w, lad, pc, false);
  assert.equal(knifeMove(w, pc, lad), "skull");
  assert.equal(dispatch(w, knife(pc, lad.id, "skull")).ok, true);
  assert.equal(lad.dead, true);
});

test("a glass thrown hard gets there in under half a second, goes to pieces on his face and takes him off his feet", () => {
  const { g, w, s, pc } = game("blade-4");
  const lad = fans(s, pc)[0]; lad.x = pc.x + 6; lad.y = pc.y; lad.moveX = lad.moveY = 0; if (lad.npc) { lad.npc.plan = [{ k: "wait", s: 30 }]; lad.npc.path = []; }
  for (const a of Object.values(s.actors)) if (a !== lad && a !== pc && Math.abs(a.y - pc.y) < 2 && a.x > pc.x - 1 && a.x < pc.x + 8) a.y += 6;
  const glass = give(s, pc, "pint_glass");
  let burst: { who?: string } | null = null; w.bus.on((e) => { if (e.type === "glass_burst") burst = e as never; });
  assert.equal(dispatch(w, { verb: "throw", actor: pc.id, item: glass.id, ...aimThrow(pc, lad, true) }).ok, true);
  let ticks = 0; while (!burst && ticks < 60) { stepGame(g); ticks++; }
  assert.ok(burst, "it arrived"); assert.ok(ticks <= 30, `in ${ticks} ticks`);
  assert.equal(burst!.who, lad.id);
  assert.equal(glass.loc.k, "gone");
  assert.ok(lad.effects.bloody); assert.ok(lad.downUntil > s.tick);
});

test("a lobbed glass is still lobbed (no arg), and breaks where it lands", () => {
  const { g, w, s, pc } = game("blade-5");
  for (const a of Object.values(s.actors)) if (a !== pc && Math.hypot(a.x - pc.x, a.y - pc.y) < 12) { a.x += 30; }
  const glass = give(s, pc, "pint_glass");
  let at = 0; w.bus.on((e) => { if (e.type === "glass_burst" && !at) at = s.tick; });
  const t0 = s.tick;
  assert.equal(dispatch(w, { verb: "throw", actor: pc.id, item: glass.id, dirX: 1, dirY: 0, dist: 6 }).ok, true);
  for (let i = 0; i < 120 && !at; i++) stepGame(g);
  assert.ok(at - t0 > 40, "a lob takes most of a second"); assert.equal(glass.loc.k, "gone");
});

test("a thrown knife that finds a man kills him", () => {
  const { g, w, s, pc } = game("blade-6");
  const lad = fans(s, pc)[0]; lad.x = pc.x + 5; lad.y = pc.y; if (lad.npc) { lad.npc.plan = [{ k: "wait", s: 30 }]; lad.npc.path = []; }
  for (const a of Object.values(s.actors)) if (a !== lad && a !== pc && Math.abs(a.y - pc.y) < 2 && a.x > pc.x - 1 && a.x < pc.x + 7) a.y += 6;
  const k = give(s, pc, "knife");
  assert.equal(dispatch(w, { verb: "throw", actor: pc.id, item: k.id, ...aimThrow(pc, lad, true) }).ok, true);
  for (let i = 0; i < 40; i++) stepGame(g);
  assert.equal(lad.dead, true);
});

test("a new top after a kicking: the blood goes with the old one, and armed police across the way don't know him", async () => {
  const { identifies } = await import("../src/stadium/knife");
  const { appearance } = await import("../src/core/identity");
  const { g, w, s, st, pc } = game("blade-top");
  for (let i = 0; i < 60; i++) stepGame(g);
  // Blood from fists, not a knife (it used to stay on whatever he changed into).
  pc.effects.bloody = s.tick + 60 * 240;
  for (let i = 0; i < 10; i++) stepGame(g);
  assert.ok((pc.effects.bloody ?? 0) > s.tick, "still on him in the same clothes");
  const before = appearance(s, pc);
  st.wanted.push({ face: before.faceId, team: before.team, role: before.role, outer: null, look: before.look, severity: 1, until: s.tick + 60 * 600, what: "murder" } as never);
  const cop = fans(s, pc)[0];
  cop.x = pc.x + 8; cop.y = pc.y;
  assert.equal(identifies(w, cop, pc), true, "bloody, and in the same clothes");
  const top = spawnItem(s, "tracksuit", { k: "pocket", a: pc.id });
  assert.equal(dispatch(w, { verb: "wear", actor: pc.id, item: top.id }).ok, true);
  for (let i = 0; i < 10; i++) stepGame(g);
  assert.ok(!((pc.effects.bloody ?? 0) > s.tick), "a clean top");
  for (const a of Object.values(s.actors)) if (a.dead) a.dead = false; // (nobody lying about to give him away)
  cop.x = pc.x + 8; cop.y = pc.y;
  assert.equal(identifies(w, cop, pc), false, "eight metres off, a man in a tracksuit");
  // (Owner, 4 Dec: changed, and the armed police came and killed him anyway. They have a description, not his face.)
  cop.x = pc.x + 2; cop.y = pc.y;
  assert.equal(identifies(w, cop, pc), false, "two metres off, still a man in a tracksuit: they never saw his face");
  const body = fans(s, pc)[1]; body.dead = true; body.x = pc.x + 1; body.y = pc.y;
  assert.equal(identifies(w, cop, pc), false, "walking past a body is no reason");
  give(s, pc, "knife");
  assert.equal(identifies(w, cop, pc), true, "a knife in his hand is");
});
