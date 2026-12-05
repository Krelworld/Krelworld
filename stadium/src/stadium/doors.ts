// Doors and turnstiles, one press (owner, 4 Dec): "if you're a lion/steward/copper you should be able to just enter via
// the turnstiles and there should be a button to enter so it's not just like you have to walk through. That applies to
// all doors." Near a gate that would let him through (npc.ts mayPass), or a turnstile a uniform gets him waved through,
// the button says so; pressed, the gate is opened for him and he walks himself through (the view's walk, on the event).
import { appearance } from "../core/identity";
import type { Actor } from "../core/types";
import { registerVerb } from "../core/verbs";
import type { World } from "../core/world";
import { SOLID, TURNSTILES, VENUE, type Wall } from "./layout";
import { mayPass } from "./npc";
import { can as roleCan, coverBlown } from "./roles";
import { colleague } from "./rules";

const REACH = 2.0;

/** The gate he is standing at, if any. */
export function gateNear(a: Actor): Wall | null {
  let best: Wall | null = null, bd = REACH;
  for (const wl of SOLID) {
    if (!wl.gate) continue;
    const dx = Math.max(wl.x - a.x, 0, a.x - (wl.x + wl.w)), dy = Math.max(wl.y - a.y, 0, a.y - (wl.y + wl.h)), d = Math.hypot(dx, dy);
    if (d < bd) { bd = d; best = wl; }
  }
  return best;
}

/** Where he comes out: straight across the gate, a stride past its far face. */
export function farSide(wl: Wall, a: Actor): { x: number; y: number } {
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  if (wl.w >= wl.h) return { x: clamp(a.x, wl.x + 0.4, wl.x + wl.w - 0.4), y: a.y < wl.y + wl.h / 2 ? wl.y + wl.h + 1.6 : wl.y - 1.6 };
  return { x: a.x < wl.x + wl.w / 2 ? wl.x + wl.w + 1.6 : wl.x - 1.6, y: clamp(a.y, wl.y + 0.4, wl.y + wl.h - 0.4) };
}

const turnstile = (g: string) => TURNSTILES.includes(g);
/** In a uniform the turnstile stewards wave through: a steward's vest, a copper's uniform, the lion. */
const wavedThrough = (w: World, a: Actor) => { const ap = appearance(w.state, a); return roleCan(ap.role, "colleague") || ap.role === "mascot"; }; // (Blown, the steward says so: rules.ts colleague. A missing button said nothing.)

/** Would one press take him through this gate? (A turnstile only going in: the street side is the south.) */
export function canGoThrough(w: World, a: Actor, wl: Wall): boolean {
  const g = wl.gate!;
  if (a.seated || a.heldBy || a.hiddenIn || a.dragging) return false;
  if (turnstile(g) && a.y < wl.y) return false;
  if (mayPass(w, a, g)) return true;
  return turnstile(g) && wavedThrough(w, a) && !w.state.stadium!.admitted;
}

/** Is the far side of this gate further in (into the ground, or into the staff side of it)? */
export function goingIn(wl: Wall, a: Actor): boolean {
  const to = farSide(wl, a);
  if (wl.gate === "officedoor") return to.y < a.y; // (the office is north of the corridor)
  if (wl.gate === "cabindoor") return to.x > a.x;
  return VENUE.inside(to.x, to.y) && !VENUE.inside(a.x, a.y) || Math.hypot(to.x, to.y) < Math.hypot(a.x, a.y);
}

/** What the button says, and how much it matters: going in is the main thing; going back out is under "…". */
export function gateLabel(wl: Wall, a: Actor): { label: string; priority: number } {
  const g = wl.gate!, inn = goingIn(wl, a);
  const NAME: Record<string, string> = { sidegate: "the side gate", servicegate: "the service gate", playersdoor: "the players' door", officedoor: "the office door", cabindoor: "the cabin door", staffdoor: "the staff door" };
  if (turnstile(g)) return { label: "Go through the turnstile", priority: 88 };
  return inn ? { label: `In through ${NAME[g] ?? "the door"}`, priority: 88 } : { label: `Out through ${NAME[g] ?? "the door"}`, priority: 30 };
}

export function installDoors(): void {
  registerVerb("through", {
    check: (w, _act, actor) => { const wl = gateNear(actor); return wl && canGoThrough(w, actor, wl) ? null : "no way through here"; },
    perform: (w, _act, actor) => {
      const s = w.state, st = s.stadium!, wl = gateNear(actor)!, g = wl.gate!;
      if (!mayPass(w, actor, g)) {
        // The turnstile steward has a look: the vest, the uniform, the lion (rules.ts colleague). Nobody on it: in.
        const man = Object.values(s.actors).find((o) => o.npc?.job === "turnstile" && !o.dead && o.downUntil <= s.tick && !o.hiddenIn && Math.hypot(o.x - (wl.x + wl.w / 2), o.y - (wl.y + wl.h / 2)) < 4);
        if (man) colleague(w, actor, man); else st.gates[g] = { until: s.tick + 60 * 4, for: actor.id };
        if (!mayPass(w, actor, g)) return; // (he said no, and said why)
      }
      // Held open long enough to get through, and through he goes.
      const cur = st.gates[g];
      if (!cur || cur.until < s.tick + 60 * 3) st.gates[g] = { until: s.tick + 60 * 3, for: actor.id };
      const to = farSide(wl, actor);
      w.bus.emit({ type: "gate_through", t: s.tick, who: actor.id, gate: g, x: to.x, y: to.y });
    },
  });
}
