// Detention in the game build: held in the stewards' cabin, outside the ground. It stays playable and has
// things to do in it, and it is never the best way in: every way it ends leaves him outside the ground, by the
// cabin door, with nothing he could not have got by walking up to the cabin without being caught.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Id } from "../src/core/types";
import { dispatch } from "../src/core/verbs";
import { createGame, stepGame, type Game } from "../src/stadium/game";
import { areaAt, KICKOFF_AT, setPace, setVenue, SPOTS, VENUE, type Venue } from "../src/stadium/layout";
import { mayPass } from "../src/stadium/npc";
import { crime } from "../src/stadium/security";

const run = (g: Game, seconds: number, each?: () => void) => { for (let i = 0; i < seconds * 60; i++) { each?.(); stepGame(g); if (g.w.state.stadium!.ending) return; } };
const events = (g: Game) => { const out: any[] = []; g.w.bus.on((e) => out.push(e)); return out; };
const warden = (g: Game) => Object.values(g.w.state.actors).find((a) => a.npc?.job === "warden")!;

/** A game in the game build's pace, Grozz inside the ground with a knife in his pocket, then caught for a
 *  brawl: held in the cabin. Returns what was on the cabin floor beforehand (what anyone could pick up). */
function held(seed: string, venue: Venue["id"] = "qf") {
  setVenue(venue);
  const g = createGame(seed, venue), s = g.w.state, st = s.stadium!, pc = s.actors[st.pc], ev = events(g);
  // (How long nobody may look at him, as it stood the moment custody ended.)
  g.w.bus.on((e) => { if (e.type === "custody_end") (e as any).grace = st.flags.graceUntil ?? 0; });
  st.admitted = true;
  const knife = Object.values(s.items).find((i) => i.def === "knife")!;
  knife.loc = { k: "pocket", a: pc.id }; pc.pockets.push(knife.id);
  const stw = Object.values(s.actors).find((a) => a.npc?.job === "pitchsteward" && !a.dead)!;
  pc.x = stw.x + Math.cos(stw.facing) * 2; pc.y = stw.y + Math.sin(stw.facing) * 2;
  assert.ok(VENUE.inside(pc.x, pc.y), "caught inside the ground");
  run(g, 1);
  crime(g.w, pc, "brawling", 2, undefined);
  run(g, 12, () => void 0);
  for (let i = 0; i < 60 * 10 && !st.custody; i++) stepGame(g);
  assert.ok(st.custody, "held");
  // Everything lying in the cabin that a man who walked in off the street could pick up.
  const inCabin = (i: { loc: any }) => i.loc.k === "ground" && areaAt(i.loc.x, i.loc.y).id === "cabin";
  const free = new Set<Id>(Object.values(s.items).filter(inCabin).map((i) => i.id));
  const before = new Set<Id>([...(st.custody.had ?? []), ...(st.custody.mine ?? [])]);
  return { g, s, st, pc, ev, knife, free, before };
}

/** Every ending: outside the ground, by the cabin door, carrying only what he had or what the cabin holds for anyone. */
function outsideAndNoBetterOff(r: ReturnType<typeof held>, how: string) {
  const { s, st, pc, free, before } = r;
  assert.ok(!st.custody, `${how}: let out`);
  assert.ok(!st.ending, `${how}: not the end of his day`);
  assert.ok(!VENUE.inside(pc.x, pc.y), `${how}: outside the ground, at ${pc.x.toFixed(1)},${pc.y.toFixed(1)}`);
  assert.ok(Math.hypot(pc.x - SPOTS.cabinDoor.x, pc.y - SPOTS.cabinDoor.y) < 6, `${how}: by the cabin door, at ${pc.x.toFixed(1)},${pc.y.toFixed(1)}`);
  const end = r.ev.filter((e) => e.type === "custody_end").pop();
  assert.ok(end.grace <= end.t + 60 * 3, `${how}: no minute of nobody looking at him bought by being held`);
  for (const id of [pc.hand, ...pc.pockets, ...Object.values(pc.worn)]) {
    if (!id) continue;
    assert.ok(before.has(id) || free.has(id), `${how}: he came out with a ${s.items[id].def} that wasn't his and wasn't lying in the cabin`);
  }
}

const calm = (f: () => void) => () => {
  const was = KICKOFF_AT;
  setPace({ kickoffAt: 540, calm: true });
  try { f(); } finally { setPace({ kickoffAt: was, calm: false }); setVenue("qf"); }
};

test("held in the stewards' cabin, outside the ground: a room he can walk about in, with the steward, another detainee and the locker", calm(() => {
  const r = held("cab-room"), { g, st, pc, ev, knife } = r;
  assert.equal(areaAt(pc.x, pc.y).id, "cabin");
  assert.ok(!VENUE.inside(pc.x, pc.y), "the cabin is outside the ground");
  assert.ok(!pc.hiddenIn && !pc.heldBy, "in the room, free to move");
  assert.equal(knife.loc.k === "in" && knife.loc.c, st.locker, "the knife's in the locker");
  const lk = g.w.state.items[st.locker].loc as { k: string; x: number; y: number };
  assert.equal(areaAt(lk.x, lk.y).id, "cabin", "and the locker's in the cabin");
  const wd = warden(g);
  assert.equal(areaAt(wd.x, wd.y).id, "cabin", "the custody steward is at his desk");
  assert.ok(st.custody!.mate && areaAt(g.w.state.actors[st.custody!.mate].x, g.w.state.actors[st.custody!.mate].y).id === "cabin", "someone else is in with him");
  assert.ok(!mayPass(g.w, pc, "cabindoor"), "the door's shut to him while the steward's watching");
  assert.ok(ev.some((e) => e.type === "caught") && ev.some((e) => e.type === "custody"));
  const order = ev.filter((e) => ["caught", "escort_fade", "custody"].includes(e.type)).map((e) => e.type);
  assert.deepEqual(order.slice(0, 3), ["caught", "escort_fade", "custody"], "caught, the fade, then custody");
  // Pick up what's lying in there in front of him, and he has it off you.
  const vest = Object.values(g.w.state.items).find((i) => i.def === "hivis" && i.loc.k === "ground" && areaAt((i.loc as any).x, (i.loc as any).y).id === "cabin")!;
  assert.ok(vest, "the hi-vis on the cabin hook");
  pc.x = SPOTS.cabinHook.x - 0.5; pc.y = SPOTS.cabinHook.y;
  assert.equal(dispatch(g.w, { verb: "take", actor: pc.id, item: vest.id }).ok, true);
  run(g, 1);
  assert.ok(![pc.hand, ...pc.pockets].includes(vest.id) && vest.loc.k === "ground", "taken back off him: being held is not the way to a uniform");
}));

test("time served: let out by the cabin door, outside, with nothing extra", calm(() => {
  const r = held("cab-served"), { g, ev } = r;
  run(g, 70);
  assert.ok(ev.some((e) => e.type === "custody_beat"), "the steward was called away partway through");
  assert.ok(ev.some((e) => e.type === "custody_end" && !e.escaped));
  outsideAndNoBetterOff(r, "served");
  const wd = warden(g);
  run(g, 25);
  assert.ok(Math.hypot(wd.x - SPOTS.cabinBack.x, wd.y - SPOTS.cabinBack.y) < 2.5, "and the steward's back round the back: the cabin is as open as it was");
}));

test("sign the form: less time, same door", calm(() => {
  const r = held("cab-form"), { g, st, pc, ev } = r;
  const until = st.custody!.until;
  const wd = warden(g);
  pc.x = wd.x - 1; pc.y = wd.y + 1.5;
  assert.equal(dispatch(g.w, { verb: "form", actor: pc.id }).ok, true);
  assert.ok(st.custody!.until < until);
  run(g, 60);
  assert.ok(ev.some((e) => e.type === "form_signed") && ev.some((e) => e.type === "custody_end" && !e.escaped));
  outsideAndNoBetterOff(r, "signed");
}));

test("bribe the custody steward: the door's yours, and walking out of it is no crime", calm(() => {
  const r = held("cab-bribe"), { g, s, st, pc, ev } = r;
  const wd = warden(g);
  pc.money = 500;
  let paid = false;
  for (let k = 0; k < 8 && !paid; k++) {
    pc.x = wd.x - 1; pc.y = wd.y + 1.4;
    dispatch(g.w, { verb: "bribe", actor: pc.id, target: { k: "actor", id: wd.id }, amount: 60 });
    paid = !!st.custody?.bribed;
    if (!paid) run(g, 0.5);
  }
  assert.ok(paid, "he took it");
  assert.ok(mayPass(g.w, pc, "cabindoor"));
  pc.x = SPOTS.cabinDoor.x + 1.6; pc.y = SPOTS.cabinDoor.y;
  for (let i = 0; i < 120 && st.custody; i++) { pc.moveX = SPOTS.cabinDoor.x < pc.x ? -1 : 1; stepGame(g); }
  pc.moveX = 0;
  assert.ok(ev.some((e) => e.type === "custody_end" && e.bribed));
  assert.ok(!wd.npc!.target, "nobody's after him for it");
  outsideAndNoBetterOff(r, "bribed");
  void s;
}));

test("a sob story: once; sometimes he's let go, and the door leads outside like every other", calm(() => {
  let freed = 0;
  for (let k = 0; k < 10 && !freed; k++) {
    const r = held(`cab-sob${k}`), { g, st, pc, ev } = r, wd = warden(g);
    assert.equal(dispatch(g.w, { verb: "talk", actor: pc.id, target: { k: "actor", id: wd.id } }).ok, true, "he can talk to him from the bench");
    if (!st.custody!.bribed) continue;
    freed++;
    pc.x = SPOTS.cabinDoor.x + 1.6; pc.y = SPOTS.cabinDoor.y;
    for (let i = 0; i < 120 && st.custody; i++) { pc.moveX = SPOTS.cabinDoor.x < pc.x ? -1 : 1; stepGame(g); }
    pc.moveX = 0;
    assert.ok(ev.some((e) => e.type === "custody_end" && e.bribed));
    outsideAndNoBetterOff(r, "talked round");
  }
  assert.ok(freed, "one of ten custody stewards fell for it");
}));

test("walk out while the steward's out on his call: out, outside the ground", calm(() => {
  const r = held("cab-walk"), { g, s, st, pc, ev } = r;
  // Wait for the call and for him to be out of the cabin, then walk to the door and through it.
  run(g, 40, () => { if (!st.custody) { pc.moveX = 0; return; } if (st.custody?.away && s.tick - st.custody.away > 60 * 8 && !mayPass(g.w, pc, "cabindoor")) assert.fail("the door's still shut to him with the steward gone"); if (st.custody?.away && s.tick - st.custody.away > 60 * 8) { pc.x = Math.min(pc.x, SPOTS.cabinDoor.x + 1.6); pc.y = SPOTS.cabinDoor.y; pc.moveX = SPOTS.cabinDoor.x < SPOTS.cabinDesk.x ? -1 : 1; } });
  pc.moveX = 0;
  assert.ok(ev.some((e) => e.type === "custody_beat"));
  assert.ok(ev.some((e) => e.type === "custody_end" && e.escaped), "out of the door while he's gone");
  outsideAndNoBetterOff(r, "walked out");
}));

test("flatten the custody steward and walk out: still outside the ground", calm(() => {
  const r = held("cab-flat"), { g, st, pc, ev } = r;
  const wd = warden(g);
  wd.downUntil = g.w.state.tick + 60 * 20;
  assert.ok(mayPass(g.w, pc, "cabindoor"), "with him on the floor, the door's open");
  pc.x = SPOTS.cabinDoor.x + 1.6; pc.y = SPOTS.cabinDoor.y;
  for (let i = 0; i < 120 && st.custody; i++) { pc.moveX = SPOTS.cabinDoor.x < pc.x ? -1 : 1; stepGame(g); }
  pc.moveX = 0;
  assert.ok(ev.some((e) => e.type === "custody_end" && e.escaped));
  outsideAndNoBetterOff(r, "escaped");
}));

test("the semi-final's mirrored ground: the same cabin, the same way out", calm(() => {
  const r = held("cab-sf", "sf"), { g, pc } = r;
  assert.equal(areaAt(pc.x, pc.y).id, "cabin");
  assert.ok(!VENUE.inside(pc.x, pc.y));
  run(g, 70);
  outsideAndNoBetterOff(r, "sf served");
}));
