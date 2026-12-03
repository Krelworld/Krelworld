// Knock-ons, chains, and the pawn-shop comeback.
//
// (This file used to hold the drayman's rolling kegs, the first contraption. The owner had the keg puzzle
// removed in Option F (WP2): it didn't say what it was for. The beer lorry, the drayman and stowing away
// in the lorry stay, as their own opportunity; the kegs in the yard are scenery now.)
//
// What's left is shared: knockOn() names a knock-on as a chain ("CHUTE → STEVE GOES AFTER IT → POST LEFT
// EMPTY") and counts it as someone leaving their post; the pawn shop sends whoever's stolen thing turned up
// in the window to get it back.
import type { World } from "../core/world";
import type { Actor } from "../core/types";
import { ITEM_DEFS, moveItem } from "../core/items";
import { PACE } from "./layout";
import { say, sayOnce } from "./npc";
import { pick } from "../core/rng";
import { chainLink, chainStart } from "./cause";

export type { Chain } from "./cause";
export { chainStart, chainLink } from "./cause";
type At = { x: number; y: number };

/** The football's own knock-ons: Grozz puts it in, and whether it stands is up to the officials. */
export function installChainHooks(w: World): void {
  w.bus.on((e: any) => {
    const st = w.state.stadium;
    if (!st || (e.type !== "fb_goal" && e.type !== "fb_no_goal") || e.by !== st.pc) return;
    knockOn(w, undefined, "search", 0, "GROZZ PUTS IT IN", e.type === "fb_no_goal" ? "THE REF SAW HIM: NO GOAL" : "THE REF NEVER SAW: IT STANDS");
  });
}

/** A knock-on somewhere else (Steve's chute, Lenny, Wally's card, the press pass): name it as a chain
 *  (joining one already running), badge whoever's broken off, and count it as someone leaving their post. */
export function knockOn(w: World, who: Actor | At | undefined, why: "search" | "report" | "angry", secs: number, first: string, ...links: string[]): void {
  const s = w.state, st = s.stadium!, tick = s.tick, c = st.chain;
  if (!c || tick - c.t0 > 60 * 14) chainStart(w, st.pc, first, who); else chainLink(w, first, who);
  for (const l of links) chainLink(w, l, who);
  if (who && "npc" in who && who.npc) {
    who.npc.why = why; who.npc.whyUntil = tick + 60 * secs;
    // In the game, a beat to react before he goes (the double-take the view plays), so you see the cause land.
    if (PACE.calm && who.npc.plan.length && who.npc.plan[0].k !== "wait") who.npc.plan.unshift({ k: "wait", s: 0.75 });
    w.bus.emit({ type: "post_left", t: tick, by: who.id, why, x: who.x, y: who.y });
  }
}

/** The drayman says where his lorry's going, so you know what it is before you know what to do about it
 *  (it's the way in nobody checks: stow away in the back). */
export function stepDrayman(w: World): void {
  const s = w.state, st = s.stadium!, tick = s.tick;
  if (!PACE.calm || tick % 10 !== 0) return;
  const dray = Object.values(s.actors).find((a) => a.npc?.job === "worker" && !a.dead);
  if (dray?.npc && !dray.hiddenIn && dray.npc.mode === "routine" && !dray.npc.duty && !dray.npc.bubble && (tick === 60 * 8 || (tick > 60 * 8 && tick % (60 * 24) === 0))) {
    const lorry = Object.values(st.vehicles).find((v) => v.kind === "lorry");
    if (lorry && lorry.state === "loading") sayOnce(w, dray, pick(s.rng.world, ["Six more for the ground, then I'm round the back with this lot.", "Service gate, straight in. No queueing for me.", "Last run to the ground before kick-off, this.", "Straight into the loading bay, me. Nobody checks a beer lorry."]), 4);
  }
}

export function stepPawnSeek(w: World): void {
  const s = w.state, st = s.stadium!, tick = s.tick;
  if (!st.pawnSeek?.length || tick % 15 !== 0) return;
  const shop = Object.values(s.actors).find((a) => a.npc?.shop === "pawn" && !a.dead);
  const done = new Set<typeof st.pawnSeek[number]>();
  for (const p of st.pawnSeek.filter((q) => q.at <= tick)) {
    const a = s.actors[p.who], n = a?.npc;
    // Gone, or it's been ages: he's given up on it. Busy (after you, down, hiding): later.
    if (!a || !n || a.dead || !shop || tick - p.at > 60 * 120) { done.add(p); continue; }
    if (a.downUntil > tick || a.hiddenIn || n.mode !== "routine") continue;
    done.add(p);
    const thing = ITEM_DEFS[p.def]?.name.toLowerCase().replace(/^the /, "") ?? "stuff";
    n.plan = [{ k: "go", x: shop.x + 1.6, y: shop.y + 1.6 }, { k: "say", text: `Oi! That's MY ${thing} in your window!` }, { k: "wait", s: 15 }, ...(n.post ? [{ k: "go" as const, ...n.post }] : [])];
    say(w, a, pick(s.rng.world, [`Someone's pawned my ${thing}!`, `My ${thing}'s in the pawn shop?!`, `Right. Where's that pawn shop.`]), 3);
    knockOn(w, a, "angry", 30, `${thing.toUpperCase()} IN THE PAWN SHOP WINDOW`, `${a.name.split(" ").pop()!.toUpperCase()} GOES TO GET IT BACK`, ...(n.post ? ["POST LEFT EMPTY"] : []));
    if (p.item) (st.pawnBack ??= []).push({ who: a.id, item: p.item });
  }
  st.pawnSeek = st.pawnSeek.filter((q) => !done.has(q));
}

/** He's got there, and it's his: he walks out with it. Lionel's out of pocket, and remembers who sold it him. */
export function stepPawnBack(w: World): void {
  const s = w.state, st = s.stadium!, tick = s.tick;
  if (!st.pawnBack?.length || tick % 20 !== 0) return;
  const shop = Object.values(s.actors).find((a) => a.npc?.shop === "pawn" && !a.dead);
  st.pawnBack = st.pawnBack.filter((p) => {
    const a = s.actors[p.who], it = s.items[p.item];
    if (!a?.npc || a.dead || !it || !shop) return false;
    if (it.owner !== shop.id || it.loc.k !== "ground") return false; // sold on, or somebody's had it since
    if (Math.hypot(a.x - shop.x, a.y - shop.y) > 3.2 || a.npc.plan[0]?.k !== "wait") return a.npc.plan.length > 0;
    moveItem(s, it.id, { k: "pocket", a: a.id });
    it.owner = undefined; it.home = undefined; it.stolenFrom = undefined;
    say(w, a, "That's stolen, that. I'm having it back.", 3);
    shop.npc!.plan.unshift({ k: "say", text: pick(s.rng.world, ["Oi! I paid good money for that!", "That's twenty quid walking out my door!", "Who sold me that? ...The fat one."]) });
    st.flags.lionelBurned = (st.flags.lionelBurned ?? 0) + 1;
    a.npc.plan = a.npc.post ? [{ k: "wait", s: 2 }, { k: "go", ...a.npc.post }] : [{ k: "wait", s: 2 }];
    chainLink(w, "HE WALKS OUT WITH IT", a);
    chainLink(w, "LIONEL'S OUT OF POCKET, AND KNOWS WHO TO BLAME", shop);
    w.bus.emit({ type: "pawn_back", t: tick, who: a.id, item: it.id });
    return false;
  });
}

/** While he's off after something of his the lorry doesn't go without him: the back stays open. */
export function drayAway(w: World): boolean {
  const dray = Object.values(w.state.actors).find((a) => a.npc?.job === "worker" && !a.dead);
  return !!dray?.npc?.fetch;
}
