// The phone (src/stadium/phone.ts): Ricky's errand is kept or visibly broken, wherever Grozz is; and the wife
// never rings unbidden (src/view/stadium.ts, callTriggers).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Actor } from "../src/core/types";
import { dispatch } from "../src/core/verbs";
import { createGame, stepGame, type Game } from "../src/stadium/game";
import { setPace, SPOTS, VENUE } from "../src/stadium/layout";
import { findPath } from "../src/stadium/nav";
import { DEALER } from "../src/stadium/phone";

const calm = <T>(f: () => T): T => { setPace({ kickoffAt: 540, calm: true, soft: true }); try { return f(); } finally { setPace({ kickoffAt: 330, calm: false }); } };
const events = (g: Game) => { const out: any[] = []; g.w.bus.on((e) => out.push(e)); return out; };
const run = (g: Game, secs: number, until?: () => boolean) => { for (let i = 0; i < secs * 60; i++) { stepGame(g); if (until?.()) return true; } return false; };

/** A calm game, twenty seconds in, Grozz with Ricky's number, stood at (x, y). */
function setup(seed: string, at?: { x: number; y: number }) {
  const g = createGame(seed), s = g.w.state, st = s.stadium!, pc = s.actors[st.pc], ev = events(g);
  run(g, 20);
  if (at) { pc.x = at.x; pc.y = at.y; pc.vx = pc.vy = 0; pc.moveX = pc.moveY = 0; }
  st.flags.contact_dealer = 1;
  const ring = () => dispatch(g.w, { verb: "call", actor: pc.id, arg: "dealer" });
  const ricky = (): Actor | undefined => { const id = st.phone?.dealer?.id; return id ? s.actors[id] : undefined; };
  const near = (r = 2.6) => { const d = ricky(); return !!d && Math.hypot(d.x - pc.x, d.y - pc.y) < r; };
  return { g, s, st, pc, ev, ring, ricky, near };
}

test("Ricky follows Grozz: rung outside, Grozz walks twenty metres off, Ricky still reaches him and says so", () => calm(() => {
  const t = setup("ph-walk");
  assert.equal(t.ring().ok, true);
  const d = t.ricky()!;
  assert.ok(d, "he's on his way");
  // Grozz walks off at once, twenty-odd metres along the street (a walk's pace along a real path).
  const from = { x: t.pc.x, y: t.pc.y }, path = findPath(t.pc.x, t.pc.y, SPOTS.arrival.x, SPOTS.arrival.y + 4);
  const pts: { x: number; y: number }[] = []; for (let i = 0; i + 1 < path.length; i += 2) pts.push({ x: path[i], y: path[i + 1] });
  run(t.g, 30, () => {
    const p = pts[0]; if (!p) return true;
    const dx = p.x - t.pc.x, dy = p.y - t.pc.y, dd = Math.hypot(dx, dy);
    if (dd < 0.1) { pts.shift(); return false; }
    const k = Math.min(1, 0.06 / dd); t.pc.x += dx * k; t.pc.y += dy * k; t.pc.facing = Math.atan2(dy, dx);
    return Math.hypot(t.pc.x - from.x, t.pc.y - from.y) > 20;
  });
  assert.ok(Math.hypot(t.pc.x - from.x, t.pc.y - from.y) > 15, "Grozz has moved well away");
  assert.ok(run(t.g, 60, () => t.ev.some((e) => e.type === "dealer_here")), "Ricky arrives where Grozz is");
  // (He may have caught him up on the way. Either way, give him a few seconds once Grozz has stopped.)
  run(t.g, 8);
  assert.ok(Math.hypot(d.x - t.pc.x, d.y - t.pc.y) < 3.2, `and he's next to him where he's stopped (${Math.hypot(d.x - t.pc.x, d.y - t.pc.y).toFixed(1)} m)`);
  assert.ok(t.ev.some((e) => e.type === "say" && e.by === d.id), "he says he's here");
}));

test("Ricky comes into the ground: rung from the stand, he reaches Grozz there", () => calm(() => {
  const t = setup("ph-in", { x: 30, y: 30 });
  assert.ok(VENUE.inside(t.pc.x, t.pc.y));
  assert.equal(t.ring().ok, true);
  assert.ok(t.ev.some((e) => e.type === "phone_result" && /find you/.test(e.text)), "he says he'll find him");
  assert.ok(run(t.g, 90, () => t.ev.some((e) => e.type === "dealer_here")), "he gets to Grozz inside");
  assert.ok(t.near(3));
}));

test("buy off Ricky and he goes, saying so; the phone's free to ring him again", () => calm(() => {
  const t = setup("ph-sold");
  t.ring(); assert.ok(run(t.g, 60, () => t.ev.some((e) => e.type === "dealer_here")));
  const d = t.ricky()!; t.pc.money = 100;
  assert.equal(dispatch(t.g.w, { verb: "buy", actor: t.pc.id, target: { k: "actor", id: d.id }, arg: "laxative" }).ok, true);
  assert.ok(run(t.g, DEALER.afterSaleSecs + 2, () => t.ev.some((e) => e.type === "dealer_end")));
  assert.equal(t.ev.find((e) => e.type === "dealer_end").why, "sold");
  assert.equal(t.ring().ok, true, "he can be rung again");
}));

test("Ricky flattened on the way: the errand ends out loud, and he can be rung again", () => calm(() => {
  const t = setup("ph-flat");
  t.ring(); const d = t.ricky()!;
  run(t.g, 1);
  d.downUntil = t.s.tick + 60 * 30;
  assert.ok(run(t.g, 2, () => t.ev.some((e) => e.type === "dealer_end")), "a resolution");
  const e = t.ev.find((x) => x.type === "dealer_end");
  assert.equal(e.why, "flattened"); assert.ok(e.text);
  assert.equal(t.st.phone!.dealer, undefined);
  assert.equal(t.ring().ok, true);
}));

test("Ricky nicked on the way: said so", () => calm(() => {
  const t = setup("ph-nick");
  t.ring(); const d = t.ricky()!;
  run(t.g, 1);
  // What an arrest does to a man who isn't a footballer (police.ts): a local, marched to the gate.
  d.npc!.job = "local"; d.npc!.plan = [{ k: "go", x: SPOTS.ejectPoint.x, y: SPOTS.ejectPoint.y + 6 }, { k: "despawn" }];
  assert.ok(run(t.g, 2, () => t.ev.some((e) => e.type === "dealer_end")));
  assert.equal(t.ev.find((e) => e.type === "dealer_end").why, "nicked");
}));

test("Ricky waits a minute, then gives up out loud ('Ring me'), and he can be rung again", () => calm(() => {
  const t = setup("ph-bored");
  t.ring(); assert.ok(run(t.g, 60, () => t.ev.some((e) => e.type === "dealer_here")));
  const d = t.ricky()!;
  assert.ok(run(t.g, DEALER.waitSecs + 3, () => t.ev.some((e) => e.type === "dealer_end")));
  assert.equal(t.ev.find((e) => e.type === "dealer_end").why, "bored");
  assert.ok(t.ev.some((e) => e.type === "say" && e.by === d.id && /Ring me/.test(e.text)), "he says to ring him");
  assert.equal(t.ring().ok, true, "and the phone's free again");
}));

test("Ricky gets backstage too: rung from the referee's room, he reaches him there", () => calm(() => {
  const t = setup("ph-back", SPOTS.refRoom);
  t.ring();
  assert.ok(run(t.g, 90, () => t.ev.some((e) => e.type === "dealer_here")));
}));

test("Ricky can't get to him (Grozz hidden in a bin the whole time): he gives up out loud rather than vanishing", () => calm(() => {
  const t = setup("ph-stuck");
  t.ring();
  t.pc.hiddenIn = Object.keys(t.s.items)[0];
  assert.ok(run(t.g, DEALER.stuckSecs + 10, () => t.ev.some((e) => e.type === "dealer_end")), "an ending within the stuck time");
  assert.equal(t.ev.find((e) => e.type === "dealer_end").why, "stuck");
}));

test("Shezleigh never rings unbidden: no incoming call from her anywhere in the view", () => {
  const src = readFileSync(new URL("../src/view/stadium.ts", import.meta.url), "utf8");
  assert.ok(!/incomingCall\(\s*"shez/.test(src), "no incoming call keyed to the wife");
  assert.ok(/wifeCall\(\)/.test(src), "she can still be rung");
});
