// The role table (src/stadium/roles.ts) is what the game does: every role, dressed for, stood in every area of
// the quarter-final ground, is judged the same by the HUD, by looksPermitted and by security; every gate opens
// for whoever the table says; a worn face says who you are; misconduct blows a uniform.
import assert from "node:assert/strict";
import { test } from "node:test";
import { appearance, DEADPAN, looksPermitted } from "../src/core/identity";
import { ITEM_DEFS, moveItem, spawnItem } from "../src/core/items";
import type { Actor, Item, Role } from "../src/core/types";
import { dispatch } from "../src/core/verbs";
import { looksOutOfPlace } from "../src/stadium/context";
import { createGame, type Game } from "../src/stadium/game";
import { AREAS, areaAt, SPOTS, VENUE, VENUES, type Area } from "../src/stadium/layout";
import { mayPass, spawnStaff } from "../src/stadium/npc";
import { coverBlown, invades, outfitSummary, rolesIn, ROLES, type Gate } from "../src/stadium/roles";
import { stepRules } from "../src/stadium/rules";
import { crime, trespass, wantedMatch } from "../src/stadium/security";
import { stepGame } from "../src/stadium/game";

const pcOf = (g: Game) => g.w.state.actors[g.w.state.stadium!.pc];
const find = (g: Game, pred: (a: Actor) => boolean) => Object.values(g.w.state.actors).find(pred)!;
const ROLE_IDS = Object.keys(ROLES) as Role[];

// No wardrobe item makes him a medic, the telly or a VIP yet: a test tabard each, lending what the table says.
for (const role of ROLE_IDS) {
  if (ROLES[role].wear || role === "none") continue;
  ITEM_DEFS[`test_${role}`] = { id: `test_${role}`, name: `Test ${role} tabard`, props: ["wearable"], size: "large", slot: "outer", role, authority: ROLES[role].rank };
}
const wearFor = (role: Role) => ROLES[role].wear ?? (role === "none" ? null : `test_${role}`);

/** Everything off him, then the clothes for this role. */
function dress(g: Game, role: Role): void {
  const s = g.w.state, pc = pcOf(g);
  for (const id of [pc.hand, ...pc.pockets, ...Object.values(pc.worn)]) if (id) moveItem(s, id, { k: "gone" });
  pc.naked = false; pc.effects = {};
  const def = wearFor(role);
  if (def) spawnItem(s, def, { k: "worn", a: pc.id, slot: ITEM_DEFS[def].slot! });
  assert.equal(appearance(s, pc).role, role, `dressed as ${role}`);
}
const unblow = (g: Game) => { const f = g.w.state.stadium!.flags; for (const k of Object.keys(f)) if (k === "vestBlown" || k.startsWith("blown_")) delete f[k]; };
/** A point that is in this area and no later one. */
function spotIn(a: Area): { x: number; y: number } {
  for (let y = a.y + 0.25; y < a.y + a.h; y += 0.5) for (let x = a.x + 0.25; x < a.x + a.w; x += 0.5) if (areaAt(x, y).id === a.id) return { x, y };
  throw new Error(`no spot in ${a.id}`);
}
function wearFace(g: Game, of: Actor): Item {
  const s = g.w.state, pc = pcOf(g);
  if (pc.worn.face) moveItem(s, pc.worn.face, { k: "gone" });
  const f = spawnItem(s, "face", { k: "worn", a: pc.id, slot: "face" });
  f.of = of.faceId; f.label = `${of.name}'s face`;
  return f;
}
function deadpan<T>(f: () => T): T { const was = DEADPAN.on; DEADPAN.on = true; try { return f(); } finally { DEADPAN.on = was; } }

test("the table covers every role and every area, and the grounds read their role lists from it", () => {
  for (const v of Object.values(VENUES)) {
    const ids = new Set(v.areas.map((a) => a.id));
    for (const role of ROLE_IDS) for (const id of ROLES[role].areas) assert.ok(ids.has(id), `${role}: ${id} is not an area at ${v.id}`);
    for (const a of v.areas) {
      if (a.access === "public" || a.access === "ticket") { assert.ok(!a.roles?.length, `${v.id} ${a.id}: the public side has no role list`); continue; }
      assert.deepEqual([...(a.roles ?? [])].sort(), rolesIn(a.id).sort(), `${v.id} ${a.id}: role list is the table's`);
    }
  }
  // The wardrobe item for each role makes him look it, with the authority the table gives it.
  for (const role of ROLE_IDS) {
    const def = wearFor(role);
    if (!def) continue;
    assert.equal(ITEM_DEFS[def].role, role);
    assert.equal(ITEM_DEFS[def].authority ?? 0, ROLES[role].rank, `${def}'s authority`);
    // A ticketless role is one whose clothes lend authority: that is what looksPermitted checks in the stands.
    assert.equal(ROLES[role].ticketless, ROLES[role].rank >= 1, `${role}: ticketless`);
  }
  // The bible's table.
  assert.ok(!ROLES.steward.areas.includes("pitch") && invades("steward"), "steward: not the pitch");
  assert.ok(ROLES.steward.areas.includes("staffway") && "turnstile" in ROLES.steward.gates && "staffdoor" in ROLES.steward.gates, "steward: normal entrances and staff areas");
  assert.ok(ROLES.steward.areas.every((a) => ROLES.police.areas.includes(a)) && ROLES.police.areas.length > ROLES.steward.areas.length, "police: broader than a steward");
  assert.ok(ROLES.mascot.areas.includes("pitch") && !invades("mascot") && ROLES.mascot.areas.length >= 10, "Lenny: almost everywhere, the pitch included");
  assert.ok(ROLES.referee.powers.includes("rule") && ROLES.footballer.powers.includes("play"));
});

test("every role in every area of the quarter-final ground: the HUD, looksPermitted and security agree with the table", () => {
  const g = createGame("roles-areas"), s = g.w.state, pc = pcOf(g);
  assert.equal(VENUE.id, "qf");
  let checked = 0;
  for (const role of ROLE_IDS) {
    dress(g, role);
    unblow(g);
    const rule = ROLES[role];
    for (const a of AREAS) {
      const p = spotIn(a);
      pc.x = p.x; pc.y = p.y;
      const where = `${role} in ${a.id}`;
      if (a.access === "public") {
        assert.equal(looksOutOfPlace(g.w, pc), false, where); assert.equal(trespass(g.w, pc, a), 0, where); assert.equal(looksPermitted(s, pc, a), true, where);
      } else if (a.access === "ticket") {
        // Nobody can see a ticket in a pocket: nobody is out of place. Entitled with a ticket, or in clothes that are one.
        assert.equal(looksOutOfPlace(g.w, pc), false, where); assert.equal(trespass(g.w, pc, a), 0, where);
        assert.equal(looksPermitted(s, pc, a), rule.ticketless, `${where}, no ticket`);
        const t = spawnItem(s, "ticket", { k: "pocket", a: pc.id });
        assert.equal(looksPermitted(s, pc, a), true, `${where}, with a ticket`);
        moveItem(s, t.id, { k: "gone" });
      } else {
        const belongs = rule.areas.includes(a.id);
        assert.equal(looksOutOfPlace(g.w, pc), !belongs, `${where}: the HUD`);
        assert.equal(trespass(g.w, pc, a) > 0, !belongs, `${where}: security`);
        assert.equal(looksPermitted(s, pc, a), belongs, `${where}: looksPermitted`);
      }
      checked++;
    }
  }
  assert.equal(checked, ROLE_IDS.length * AREAS.length);
});

test("every gate opens for whoever the table says, and for nobody else", () => {
  const g = createGame("roles-gates"), w = g.w, s = w.state, st = s.stadium!, pc = pcOf(g);
  const all = [...new Set(VENUE.walls.map((wl) => wl.gate).filter((x): x is string => !!x))];
  assert.deepEqual([...all].sort(), ["cabindoor", "officedoor", "playersdoor", "servicegate", "sidegate", "staffdoor", "turnstile1", "turnstile2", "turnstile3"]);
  // The stewards' cabin door is not a role's door: it is open to everybody, whatever he has on, unless he is being held in there (custody.test.ts).
  assert.ok(mayPass(w, pc, "cabindoor"), "the cabin door is open to a man who isn't held");
  // Nor is the side gate: it is shut while its three stewards are stood at it, whoever he looks like (sidegate.test.ts).
  assert.ok(!mayPass(w, pc, "sidegate"), "the side gate is shut while its stewards are on it");
  const gates = all.filter((x) => x !== "cabindoor" && x !== "sidegate");
  const key = (gate: string) => (gate.startsWith("turnstile") ? "turnstile" : gate) as Gate;
  const ts = find(g, (a) => a.npc?.job === "turnstile" && Math.abs(a.x) < 1);
  const dg = find(g, (a) => a.npc?.job === "doorguard");
  for (const role of ROLE_IDS) {
    dress(g, role);
    unblow(g);
    const rule = ROLES[role];
    // Nothing opened for him: only the security office door lets the right clothes walk in (from outside).
    st.gates = {}; st.doorPass = null;
    pc.x = 0; pc.y = 70;
    for (const gate of gates) assert.equal(mayPass(w, pc, gate), gate === "officedoor" && "officedoor" in rule.gates, `${role} at ${gate}, nothing opened`);
    // The turnstiles: flash it at the steward on the gate.
    pc.x = ts.x; pc.y = ts.y + 2;
    const flashed = dispatch(w, { verb: "colleague", actor: pc.id, target: { k: "actor", id: ts.id } }).ok;
    assert.equal(flashed, "turnstile" in rule.gates, `${role}: flash it at a turnstile`);
    const opened = Object.keys(st.gates).find((k) => k.startsWith("turnstile"));
    assert.equal(!!opened && mayPass(w, pc, opened), "turnstile" in rule.gates, `${role}: through the turnstile`);
    // The staff door: the doorman waves in whoever's dressed for it.
    st.gates = {}; st.doorPass = null;
    dg.x = SPOTS.doorPost.x; dg.y = SPOTS.doorPost.y; dg.npc!.mode = "routine"; dg.npc!.sus = {}; dg.npc!.bubble = null;
    pc.x = SPOTS.staffDoor.x; pc.y = SPOTS.staffDoor.y + 2;
    s.tick = Math.ceil((s.tick + 1) / 20) * 20;
    stepRules(w);
    assert.equal(mayPass(w, pc, "staffdoor"), "staffdoor" in rule.gates, `${role}: the staff door`);
    st.gates = {}; st.doorPass = null;
    // Real staff of this role: their own keys and passes.
    const npc = spawnStaff(w, "worker", role, `Test ${role}`, 0, 70);
    for (const gate of gates) assert.equal(mayPass(w, npc, gate), rule.keys.includes(key(gate)), `a real ${role} at ${gate}`);
    npc.npc!.hasTicket = true;
    assert.equal(mayPass(w, npc, "turnstile2"), true, `a ${role} with a ticket`);
    delete s.actors[npc.id];
  }
});

test("a face says who you are: descriptions and bans that go by Grozz's face don't fit him in someone else's", () => deadpan(() => {
  for (const venue of ["qf", "final"] as const) {
    const g = createGame(`roles-face-${venue}`, venue), w = g.w, s = w.state, st = s.stadium!, pc = pcOf(g);
    DEADPAN.on = true; // the game build: nobody bats an eyelid at the face itself
    dress(g, "none");
    st.banned.push(pc.faceId);
    st.wanted.push({ face: pc.faceId, team: null, role: "vip", outer: null, look: "nothing like this", severity: 1, until: s.tick + 60 * 600, what: "being Grozz" });
    const ts = find(g, (a) => a.npc?.job === "turnstile" && Math.abs(a.x) < 1);
    pc.x = ts.x; pc.y = ts.y + 2;
    assert.ok(wantedMatch(w, ts, pc) >= 0.5, "his own face: they know him");
    const local = find(g, (a) => a.npc?.job === "local");
    wearFace(g, local);
    const ap = appearance(s, pc);
    assert.equal(ap.faceId, local.faceId);
    assert.equal(ap.grisly, false, "nobody bats an eyelid");
    assert.ok(wantedMatch(w, ts, pc) < 0.3, "someone else's: the description doesn't fit");
    // At the turnstile, with a ticket: let in. (At the final the cameras would have flagged his own face.)
    const t1 = spawnItem(s, "ticket", { k: "pocket", a: pc.id });
    dispatch(w, { verb: "show", actor: pc.id, item: t1.id, target: { k: "actor", id: ts.id } });
    assert.equal(s.items[t1.id].used, true, `${venue}: in someone else's face he's let through`);
    // His own face, a fresh ticket, a fresh steward: turned away.
    moveItem(s, pc.worn.face!, { k: "gone" });
    const ts2 = find(g, (a) => a.npc?.job === "turnstile" && a.id !== ts.id);
    pc.x = ts2.x; pc.y = ts2.y + 2;
    const t2 = spawnItem(s, "ticket", { k: "pocket", a: pc.id });
    dispatch(w, { verb: "show", actor: pc.id, item: t2.id, target: { k: "actor", id: ts2.id } });
    assert.equal(s.items[t2.id].used, undefined, `${venue}: in his own he's not`);
  }
}));

test("a face says who you are: stewards close up know every steward's face; one of theirs fools them", () => deadpan(() => {
  const g = createGame("roles-colleague"), w = g.w, s = w.state, pc = pcOf(g);
  DEADPAN.on = true;
  dress(g, "steward");
  const corridor = AREAS.find((a) => a.id === "players")!;
  const brian = find(g, (a) => a.npc?.job === "corridor");
  const alan = find(g, (a) => a.npc?.job === "patrol");
  const gate = find(g, (a) => a.npc?.job === "turnstile");
  const local = find(g, (a) => a.npc?.job === "local");
  const at = (who: Actor, d: number) => { pc.x = who.x + d; pc.y = who.y; };
  brian.x = 0; brian.y = -43;
  at(brian, 1.5);
  assert.equal(areaAt(pc.x, pc.y).id, "players");
  assert.equal(trespass(w, pc, corridor), 0, "the vest belongs in the players' corridor");
  assert.ok(trespass(w, pc, corridor, brian) > 0, "but a steward close up knows that's not one of theirs");
  at(brian, 4);
  assert.equal(trespass(w, pc, corridor, brian), 0, "not from four metres");
  gate.x = 0; gate.y = -43; at(gate, 1.5);
  assert.equal(trespass(w, pc, corridor, gate), 0, "gate staff look at the clothes, not the face");
  at(brian, 1.5);
  wearFace(g, local);
  assert.ok(trespass(w, pc, corridor, brian) > 0, "a local's face doesn't help");
  wearFace(g, alan);
  assert.equal(trespass(w, pc, corridor, brian), 0, "Steward Alan's face: he's Alan");
  assert.match(outfitSummary(w, pc).perk, /take you for one of theirs/);
  // And in the running game: two seconds at Brian's elbow.
  const watch = (face: Actor | null) => {
    if (pc.worn.face) moveItem(s, pc.worn.face, { k: "gone" });
    if (face) wearFace(g, face);
    brian.npc!.sus = {}; brian.npc!.mode = "routine"; brian.npc!.target = null;
    for (let i = 0; i < 120; i++) { pc.x = brian.x + 1.2; pc.y = brian.y; pc.moveX = pc.moveY = 0; stepGame(g); }
    return brian.npc!.sus[pc.id] ?? 0;
  };
  assert.ok(watch(null) > 0.45, "his own face: Brian clocks him");
  assert.ok(watch(alan) < 0.1, "Alan's face: Brian doesn't look twice");
}));

test("a face says who you are: in a copper's face, a real copper doesn't ask which station you're from", () => deadpan(() => {
  const lines = (g: Game) => { const out: string[] = []; g.w.bus.on((e: any) => { if (e.type === "say") out.push(e.text); }); return out; };
  for (const theirs of [false, true]) {
    const g = createGame("roles-cop"), w = g.w, pc = pcOf(g), said = lines(g);
    DEADPAN.on = true;
    dress(g, "police");
    const corridor = find(g, (a) => a.npc?.job === "corridor");
    const cop = find(g, (a) => a.npc?.job === "police" && !a.npc.mounted);
    pc.x = corridor.x + 1; pc.y = corridor.y;
    cop.x = corridor.x + 2.5; cop.y = corridor.y; cop.facing = Math.PI;
    if (theirs) wearFace(g, find(g, (a) => a.npc?.job === "police" && a.id !== cop.id));
    dispatch(w, { verb: "arrest", actor: pc.id, target: { k: "actor", id: corridor.id } });
    assert.equal(said.includes("Oi! Which station are you from?"), !theirs, theirs ? "a copper's face: he's one of them" : "his own face: rumbled");
  }
}));

test("misconduct blows the uniform for four minutes; the referee and the footballer have their own reckonings", () => {
  const g = createGame("roles-blown"), w = g.w, s = w.state, pc = pcOf(g);
  for (const role of ROLE_IDS) {
    const rule = ROLES[role];
    const id = ["staffway", "verge", "pitch"].find((a) => rule.areas.includes(a));
    if (!id) continue;
    dress(g, role); unblow(g);
    const area = AREAS.find((a) => a.id === id)!, p = spotIn(area);
    pc.x = p.x; pc.y = p.y;
    assert.equal(trespass(w, pc, area), 0, `${role} belongs in ${id}`);
    const witness = spawnStaff(w, "worker", "catering", "Witness", pc.x + 1, pc.y);
    witness.facing = Math.PI;
    assert.ok(crime(w, pc, "being a nuisance", 1) > 0, "somebody saw it");
    delete s.actors[witness.id];
    assert.equal(coverBlown(w, pc), rule.blowable, `${role}: blown`);
    assert.equal(trespass(w, pc, area) > 0, rule.blowable, `${role}: security`);
    assert.equal(looksOutOfPlace(w, pc), rule.blowable, `${role}: the HUD`);
    if (rule.blowable) assert.match(outfitSummary(w, pc).perk, /^Blown/);
    if (rule.powers.includes("colleague")) {
      const ts = find(g, (a) => a.npc?.job === "turnstile");
      const back = { x: pc.x, y: pc.y };
      pc.x = ts.x; pc.y = ts.y + 2;
      assert.equal(dispatch(w, { verb: "colleague", actor: pc.id, target: { k: "actor", id: ts.id } }).ok, false, `${role}: no flashing a blown uniform`);
      pc.x = back.x; pc.y = back.y;
    }
    s.tick += 60 * 241;
    assert.equal(coverBlown(w, pc), false, `${role}: four minutes on, it covers him again`);
    assert.equal(trespass(w, pc, area), 0);
  }
});

test("Lenny the Lion on the pitch is put up with; a steward on it is a pitch invader", () => {
  const g = createGame("roles-lenny"), w = g.w, pc = pcOf(g);
  const pitch = AREAS.find((a) => a.id === "pitch")!;
  pc.x = 10; pc.y = 5;
  dress(g, "mascot");
  assert.equal(trespass(w, pc, pitch), 0); assert.equal(looksOutOfPlace(w, pc), false);
  dress(g, "steward");
  assert.equal(trespass(w, pc, pitch), 3); assert.equal(looksOutOfPlace(w, pc), true);
  for (const role of ROLE_IDS) assert.equal(invades(role), !ROLES[role].areas.includes("pitch"), `${role}: the pitch`);
});

test("the wardrobe says what the table says", () => {
  const g = createGame("roles-wardrobe"), w = g.w, pc = pcOf(g);
  for (const role of ROLE_IDS) {
    dress(g, role);
    const o = outfitSummary(w, pc), rule = ROLES[role];
    assert.ok(o.opens.length >= 1 && o.opens.length <= 6 && o.sus >= 1 && o.sus <= 5, role);
    for (const how of Object.values(rule.gates)) if (how && o.opens.length < 6) assert.ok(o.opens.includes(how), `${role}: ${how}`);
    assert.equal(o.opens.includes("The pitch"), rule.areas.includes("pitch"), `${role}: the pitch`);
  }
  dress(g, "fan");
  spawnItem(g.w.state, "dress", { k: "worn", a: pc.id, slot: "outer" });
  assert.match(outfitSummary(w, pc).perk, /Robbo/);
});
