// THE VAT. The Three Lions' toilets do not go to a sewer. They go through the wall, out of a pipe, into an open
// tank in the alley, and every so often the pipe coughs up some more. A man stood at it with an empty pint glass
// can fill it: a "Pint of pub waste". That is a token for the hydration plant (scheme_special.ts): down the
// VISITORS pipe, or the HOME one, and whoever's drinks it reaches spend a portion of the match on their knees on
// the grass (the `sick` state: fstates.ts). Drunk by Grozz himself it does to him what it would do to anyone.
//
// Also here, because it is the same plumbing told the same way: the two short cut-aways that make the beer line's
// cause and effect plain (beer.ts calls `hoseCut` when the hose goes down the drain, and `barCut` when the first
// foul pint is pulled inside the ground). The view's side of all of it is view/vatView.ts and three/vat.ts.
//
// Game build only (`hasVat`), and not at the semi-final, where the pub is a fan zone with no walls.
import type { World } from "../core/world";
import type { Actor, Item } from "../core/types";
import { canPocket, moveItem, spawnItem } from "../core/items";
import { hasVat, SOLID, SPOTS, VAT, VENUE } from "./layout";
import { defineScheme, learn, type SchemeDef, type SchemeState, type Thing } from "./schemes";

type P = { x: number; y: number };
/** Seconds between one cough of the pipe and the next, and how long each lasts. */
export const GUSH_EVERY = 17, GUSH_SECS = 2.6;
const REACH = 1.5;
const mx = (x: number) => (VENUE.id === "sf" ? -x : x);

/** Is he stood at it (outside, against the tank: not the other side of the wall in the cubicle)? */
export function atVat(pc: Actor): boolean {
  if (pc.seated || pc.hiddenIn || pc.heldBy || pc.x >= VAT.wallX) return false;
  const dx = Math.max(VAT.x0 - pc.x, 0, pc.x - VAT.x1), dy = Math.max(VAT.y0 - pc.y, 0, pc.y - VAT.y1);
  return Math.hypot(dx, dy) <= REACH;
}
/** The empty glass he would fill: the one in his hand, else one in his pockets. */
export function emptyGlass(w: World, pc: Actor): Item | undefined {
  const s = w.state, hand = pc.hand ? s.items[pc.hand] : undefined;
  if (hand?.def === "pint_glass") return hand;
  return pc.pockets.map((id) => s.items[id]).find((i) => i?.def === "pint_glass");
}

function fill(w: World, pc: Actor, sc: SchemeState): void {
  const s = w.state, g = emptyGlass(w, pc);
  if (!g) return;
  const inHand = pc.hand === g.id;
  moveItem(s, g.id, { k: "gone" });
  const it = spawnItem(s, "pint_filth", inHand ? { k: "hand", a: pc.id } : { k: "pocket", a: pc.id });
  sc.vars.fills = (sc.vars.fills ?? 0) + 1;
  learn(w, DEF, sc, "vat", true);
  w.bus.emit({ type: "vat_fill", t: s.tick, by: pc.id, item: it.id, x: (VAT.x0 + VAT.x1) / 2, y: (VAT.y0 + VAT.y1) / 2, first: sc.vars.fills === 1 });
}

/** What the view needs: is there one, and how long since the pipe last coughed (seconds; a big number for never). */
export function vatView(w: World): { since: number; fills: number } | null {
  const sc = w.state.stadium?.schemes?.vat;
  if (!sc || !hasVat()) return null;
  return { since: sc.vars.gushAt ? (w.state.tick - sc.vars.gushAt) / 60 : 1e6, fills: sc.vars.fills ?? 0 };
}

// ---------------------------------------------------------------- the beer line, shown

/** Where the cut-aways look. */
export const cutSpots = () => ({
  /** The cubicle in the pub gents, and the man in it. */
  gents: { x: mx(-60.5), y: 63.6 },
  /** The standpipe in the pub yard that the drayman's hose couples to (beer.ts: beside the drain it now draws from). */
  tap: { x: mx(-30.0), y: 70.25 },
  /** The bar on the south concourse. */
  bar: { x: SPOTS.barS.x, y: SPOTS.barS.y },
});
/** The kegs the hose is filling: on the back of the lorry while it stands in the yard (`lorry`), else on the ground
 *  by the standpipe. `z` is the height of their tops. */
export function kegsSpot(w: World): { x: number; y: number; z: number; lorry: boolean } {
  const t = cutSpots().tap, v = Object.values(w.state.stadium!.vehicles).find((q) => q.kind === "lorry");
  if (v && (v.state === "loading" || v.state === "parked") && Math.hypot(v.x - t.x, v.y - t.y) < 8) return { x: v.x - Math.cos(v.facing) * 1.3, y: v.y - Math.sin(v.facing) * 1.3, z: 1.7, lorry: true };
  return { x: t.x - mx(1.3) , y: t.y - 0.6, z: 0.9, lorry: false };
}
export const HOSE_CUT = { gents: 2.6, drain: 2.2, kegs: 2.4 };
export const BAR_CUT = { pull: 2.2, drink: 2.0, after: 2.6 };

/** The hose has just gone down the drain. The first time today: the gents, the drain and the hose, the kegs. */
export function hoseCut(w: World): void {
  const sc = w.state.stadium?.schemes?.vat;
  if (!sc || !hasVat() || sc.vars.hoseCut) return;
  sc.vars.hoseCut = w.state.tick;
  const c = cutSpots(), H = HOSE_CUT, k = kegsSpot(w);
  w.bus.emit({ type: "beer_cut", t: w.state.tick, part: "hose" });
  w.bus.emit({ type: "scheme_play", t: w.state.tick, scheme: "vat", variant: "hose", beats: [
    { at: 0, ms: H.gents * 1000, cut: true, caption: "THE PUB GENTS", x: c.gents.x, y: c.gents.y },
    { at: H.gents, ms: H.drain * 1000, cut: true, caption: "UP THE HOSE", x: (c.tap.x + k.x) / 2, y: (c.tap.y + k.y) / 2 - 0.4 },
    { at: H.gents + H.drain, ms: H.kegs * 1000, cut: true, caption: "INTO THE KEGS", x: k.x, y: k.y - 0.6 },
  ] });
}
/** The first foul pint is being pulled inside the ground, for `who`, who is `secs` from finding out. Once. */
export function barCut(w: World, who: Actor): void {
  const sc = w.state.stadium?.schemes?.vat;
  if (!sc || !hasVat() || sc.vars.barCut) return;
  sc.vars.barCut = w.state.tick;
  const c = cutSpots(), B = BAR_CUT;
  w.bus.emit({ type: "beer_cut", t: w.state.tick, part: "bar", who: who.id, x: c.bar.x, y: c.bar.y });
  w.bus.emit({ type: "scheme_play", t: w.state.tick, scheme: "vat", variant: "bar", beats: [
    { at: 0, ms: B.pull * 1000, cut: true, caption: "ON AT THE BAR", x: c.bar.x, y: c.bar.y + 0.6 },
    { at: B.pull, ms: B.drink * 1000, cut: true, caption: "DOWN IN ONE", x: who.x, y: who.y },
    { at: B.pull + B.drink, ms: B.after * 1000, cut: true, caption: "AND BACK UP", x: who.x, y: who.y },
  ] });
}
/** How long after the pint is pulled the man who drank it brings it back (the cut's third beat is on him by then). */
export const BAR_CUT_SECS = BAR_CUT.pull + BAR_CUT.drink + 0.9;

// ---------------------------------------------------------------- the scheme

const DEF: SchemeDef = {
  id: "vat", title: "The Vat",
  on: hasVat,
  clues: [{ id: "vat", note: "The pub's toilets empty into an open vat in the alley. A glass of it goes down a pipe like anything else.", mutter: "" }],
  conds: [],
  actions: [
    // (The big button shows a label's first four words.)
    { id: "fill", label: "Fill glass from vat", hint: "A pint of pub waste. Down a pipe at the plant in the yard, a whole team drinks it.", priority: 81,
      can: (w, pc) => (pc.id === w.state.stadium!.pc && atVat(pc) && emptyGlass(w, pc) ? null : "no"),
      run: fill },
  ],
  variants: [],
  init: (w, sc) => {
    const s = w.state;
    // Empties where he will see them: two on the ground by the tank, one by where the coach drops him.
    for (const [x, y] of [[VAT.x1 + 0.5, VAT.y1 + 0.5], [VAT.x1 - 0.5, VAT.y1 + 0.9], [-27.6, 67.3]] as const) spawnItem(s, "pint_glass", { k: "ground", x: mx(x), y });
    sc.vars.gushAt = 0; sc.vars.next = s.tick + 60 * 4;
    // Drunk by Grozz himself: up it comes (and the laxative in it does the rest, later: rules.ts). The glass is his again.
    w.bus.on((e) => {
      const st = w.state.stadium;
      if (!st || e.type !== "action" || e.action?.verb !== "consume" || e.itemDef !== "pint_filth") return;
      const a = w.state.actors[e.action.actor];
      if (!a) return;
      // Grozz savours it first (owner, 4 Dec: "mmm, lovely piss and shit", before projectile vomiting): the line now,
      // and up it comes, a jet of it, a second and a half later (step, below).
      if (a.id === st.pc) {
        w.bus.emit({ type: "sewage_relish", t: w.state.tick, who: a.id });
        sc.vars.spewAt = w.state.tick + 100;
        const g = spawnItem(w.state, "pint_glass", { k: "ground", x: a.x, y: a.y });
        if (!a.hand) moveItem(w.state, g.id, { k: "hand", a: a.id }); else if (canPocket(a, g)) moveItem(w.state, g.id, { k: "pocket", a: a.id });
        return;
      }
      w.bus.emit({ type: "spew", t: w.state.tick, who: a.id, x: a.x + Math.cos(a.facing) * 0.6, y: a.y + Math.sin(a.facing) * 0.6, self: a.id === st.pc });
      if (a.id !== st.pc) return;
      const g = spawnItem(w.state, "pint_glass", { k: "ground", x: a.x, y: a.y });
      if (!a.hand) moveItem(w.state, g.id, { k: "hand", a: a.id }); else if (canPocket(a, g)) moveItem(w.state, g.id, { k: "pocket", a: a.id });
    });
  },
  step: (w, sc) => {
    // The pipe coughs. (On the clock, not the dice: nothing else in the world moves because of it.)
    const tick = w.state.tick;
    if (sc.vars.spewAt && tick >= sc.vars.spewAt) {
      sc.vars.spewAt = 0;
      const pc = w.state.actors[w.state.stadium!.pc];
      // (Three metres out in front of him, where it lands.) He turns to open ground first, toward the camera if he can,
      // so the jet is seen rather than sprayed into the machine he was stood facing.
      if (pc && !pc.dead) pc.facing = clearWay(pc.x, pc.y);
      if (pc && !pc.dead) w.bus.emit({ type: "spew", t: tick, who: pc.id, x: pc.x + Math.cos(pc.facing) * 3, y: pc.y + Math.sin(pc.facing) * 3, self: true, jet: true, fx: pc.x, fy: pc.y, dir: pc.facing });
    }
    if (tick >= (sc.vars.next ?? 0)) {
      sc.vars.gushAt = tick; sc.vars.next = tick + 60 * GUSH_EVERY;
      w.bus.emit({ type: "vat_gush", t: tick, x: VAT.spoutX, y: VAT.pipeY });
    }
  },
  things: (w, sc) => {
    const out: Thing[] = [], pc = w.state.actors[w.state.stadium!.pc];
    if (!pc) return out;
    // For a man who goes looking (Instinct): what it is, and what he needs.
    out.push({ x: (VAT.x0 + VAT.x1) / 2, y: VAT.y1, z: 1.5, mark: emptyGlass(w, pc) ? "fill your glass" : sc.vars.fills ? "pub waste" : "pub waste. Bring an empty glass" });
    return out;
  },
};

export function installVat(): void { defineScheme(DEF); }

/** The first way with three metres of open ground: slant toward the camera (an arc reads; straight at it, a dribble), then square on, then sideways, then away. */
function clearWay(x: number, y: number): number {
  const hit = (px: number, py: number) => SOLID.some((wl) => px >= wl.x && px <= wl.x + wl.w && py >= wl.y && py <= wl.y + wl.h);
  for (const d of [Math.PI * 0.75, Math.PI * 0.25, Math.PI / 2, 0, Math.PI, -Math.PI / 2]) {
    let ok = true;
    for (let r = 0.5; r <= 3.2 && ok; r += 0.5) if (hit(x + Math.cos(d) * r, y + Math.sin(d) * r)) ok = false;
    if (ok) return d;
  }
  return Math.PI / 2;
}
