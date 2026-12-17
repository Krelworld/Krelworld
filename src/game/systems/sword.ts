import { G } from "../G";
import type { GameState } from "../../data/types";

/**
 * KRELCALIBUR: a sword stuck in a lump of council concrete in Krelford. Pull it out and it's yours for good: it's in
 * your weapon swap after the Fart Blaster (and on 1), it never runs out, and it takes bits off people.
 */
export const SWORD = { name: "Krelcalibur", flag: "krelcalibur", tex: "p_wpn_sword" };

export function hasSword(s: GameState = G.s): boolean {
  return !!s?.flags?.[SWORD.flag];
}

/** Is it in your hand right now? */
export function swordOut(s: GameState = G.s): boolean {
  return !!G.rt.sword && hasSword(s);
}

export function setSword(on: boolean, s: GameState = G.s) {
  G.rt.sword = on && hasSword(s);
}
