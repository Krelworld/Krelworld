// The referee likes a big girl (owner, 5 Dec): Grozz in the frock chats him up at the tunnel mouth, he takes her
// back to his room past the man on the door, turns to the wall to count to ten, and gets a knife in the back with
// nobody to see it. Then the kit, and the wig off.
import assert from "node:assert/strict";
import { test } from "node:test";
import { appearance } from "../src/core/identity";
import { spawnItem } from "../src/core/items";
import { dispatch } from "../src/core/verbs";
import { options } from "../src/stadium/context";
import { createGame, stepGame } from "../src/stadium/game";
import { areaAt, KICKOFF_AT, setPace } from "../src/stadium/layout";
import { findPath } from "../src/stadium/nav";
import { whatItDoes } from "../src/stadium/outcomes";
import { inDrag } from "../src/stadium/roles";

test("in a frock by the tunnel: chat the referee up, follow him to his room, stab him in the back while he counts, unseen", () => {
  setPace({ kickoffAt: KICKOFF_AT, calm: true });
  const g = createGame("lure-test"), s = g.w.state, st = s.stadium!, pc = s.actors[st.pc];
  pc.x = 0; pc.y = 41; st.admitted = true;
  for (let i = 0; i < 60 * 20; i++) stepGame(g);
  const old = pc.worn.outer; if (old) s.items[old].loc = { k: "gone" } as never;
  pc.worn.outer = spawnItem(s, "dress", { k: "worn", a: pc.id, slot: "outer" }).id;
  pc.worn.head = spawnItem(s, "long_wig", { k: "worn", a: pc.id, slot: "head" }).id;
  const kn = spawnItem(s, "knife", { k: "pocket", a: pc.id }); if (!pc.pockets.includes(kn.id)) pc.pockets.push(kn.id);
  const ref = s.actors[s.match!.officials.referee];
  // Not in a shirt: only a lady gets the offer.
  pc.x = ref.x + 2.5; pc.y = ref.y - 0.3; stepGame(g);
  const o = options(g.w, pc).find((x) => x.action?.verb === "lure");
  assert.ok(o && o.label === "Chat up the referee", "offered by the tunnel");
  assert.ok(whatItDoes(g.w, pc, o!).length > 10, "and it says what it does");
  assert.equal(dispatch(g.w, o!.action!).ok, true);
  let stabbed = false;
  for (let t = 0; t < 60 * 60 && !stabbed; t++) {
    const d = Math.hypot(ref.x - pc.x, ref.y - pc.y);
    if (d > 1.4) { const f = findPath(pc.x, pc.y, ref.x, ref.y); const nx = f.length ? f[0] : ref.x, ny = f.length ? f[1] : ref.y; const dx = nx - pc.x, dy = ny - pc.y, dd = Math.hypot(dx, dy) || 1; const k = Math.min(dd, 0.04); pc.x += (dx / dd) * k; pc.y += (dy / dd) * k; }
    stepGame(g);
    assert.ok(!pc.heldBy, `nobody stops the referee's guest (${areaAt(pc.x, pc.y).id})`);
    if (st.lure?.phase === "count") {
      pc.x = ref.x - Math.cos(ref.facing) * 0.8; pc.y = ref.y - Math.sin(ref.facing) * 0.8; stepGame(g);
      const top = options(g.w, pc).sort((a, b) => b.priority - a.priority)[0];
      assert.equal(top.label, "Stab the referee in the back", "the big button while he counts");
      dispatch(g.w, top.action!); stabbed = true;
    }
  }
  assert.ok(stabbed, "he got to the counting");
  for (let i = 0; i < 60; i++) stepGame(g);
  assert.equal(ref.dead, true);
  assert.equal(areaAt(ref.x, ref.y).id, "ref_room");
  assert.equal(st.wanted.length, 0, "nobody saw it");
  const become = options(g.w, pc).find((x) => x.action?.arg === "become" || x.action?.arg === "wear");
  assert.ok(become, "the kit's there for the taking");
  dispatch(g.w, become!.action!);
  for (let i = 0; i < 60; i++) stepGame(g);
  assert.equal(appearance(s, pc).role, "referee");
  assert.equal(inDrag(g.w, pc), false, "and the wig's come off");
});

test("dressed as himself, the referee isn't interested; and left counting, he turns round", () => {
  setPace({ kickoffAt: KICKOFF_AT, calm: true });
  const g = createGame("lure-no"), s = g.w.state, st = s.stadium!, pc = s.actors[st.pc];
  pc.x = 0; pc.y = 41; st.admitted = true;
  for (let i = 0; i < 60 * 20; i++) stepGame(g);
  const ref = s.actors[s.match!.officials.referee];
  pc.x = ref.x + 2.5; pc.y = ref.y - 0.3; stepGame(g);
  assert.ok(!options(g.w, pc).some((x) => x.action?.verb === "lure"));
  pc.worn.outer = spawnItem(s, "dress", { k: "worn", a: pc.id, slot: "outer" }).id;
  assert.equal(dispatch(g.w, { verb: "lure", actor: pc.id, target: { k: "actor", id: ref.id } }).ok, true);
  const said: string[] = []; g.w.bus.on((e: { type: string; text?: string }) => { if (e.type === "say" && e.text) said.push(e.text); });
  for (let t = 0; t < 60 * 70 && st.lure?.phase !== "done"; t++) {
    if (Math.hypot(ref.x - pc.x, ref.y - pc.y) > 1.4) { const f = findPath(pc.x, pc.y, ref.x, ref.y); const nx = f.length ? f[0] : ref.x, ny = f.length ? f[1] : ref.y; const dx = nx - pc.x, dy = ny - pc.y, dd = Math.hypot(dx, dy) || 1; const k = Math.min(dd, 0.04); pc.x += (dx / dd) * k; pc.y += (dy / dd) * k; }
    stepGame(g);
  }
  assert.equal(st.lure?.phase, "done");
  assert.ok(said.some((l) => /You're a bloke/.test(l)), said.join(" / "));
  assert.ok(!ref.dead);
});
