// Grozz's phone. A cracked Nokia that's in his name, so anything dodgy rung in on it gets traced back
// to him. Find (or buy) a burner and nobody knows it was you, though a burner's only good for one
// hoax before the SIM gets snapped.
//
// Who you can ring:
//   999      tip off the police about anyone you can see (a footballer you've planted gear on, the
//            steward on a door you want left unguarded); or ring in a bomb threat, which holds the
//            kick-off or stops the match.
//   Shezleigh  the wife. She says hello. You say something unforgivable and hang up.
//   Spliff Ricky  a dealer who comes to you, wherever you are, inside the ground too. Only once someone's
//            given you his number. A promise is kept or visibly broken: he turns up and says so, and every
//            way his errand ends (sold, bored, nicked, flattened, can't get to you) is said out loud.
//   Bare-Knuckle Brendan  pay him and he'll flatten anyone you point at. Same.
// (GTA IV's phonebook that fills as you meet people; Watch Dogs 2's police hoax; Hitman 3's burner.)
import type { World } from "../core/world";
import type { Actor, Item } from "../core/types";
import { pick } from "../core/rng";
import { registerVerb } from "../core/verbs";
import { moveItem } from "../core/items";
import { bendReferee, haltPlay } from "../football/api";
import { findPath } from "./nav";
import { say, spawnStaff } from "./npc";
import { alert, crime, isSecurity } from "./security";
import { incapacitated, land } from "./combat";
import { overhear as overheard } from "./fixes";
import { raiseSecurity } from "./kickoff";
import { SPOTS, VENUE } from "./layout";

export interface PhoneState {
  calls: number;
  /** Your own phone was used for a hoax: the police know where you are from this tick. */
  traceAt?: number;
  trackUntil?: number;
  bombs?: number;
  dealer?: DealerErrand;
  boxer?: { id: string; target: string; until: number; stage: number; nextHit: number };
}

/** Ricky's errand: on his way (following Grozz to wherever he is now), then here (waiting by him). */
export interface DealerErrand {
  id: string;
  stage: "coming" | "here";
  /** Rung at; here since; the last tick he got closer to Grozz (on his way), and how close that was. */
  at: number; hereAt: number; gained: number; best: number;
  /** Something bought off him (his takings rose above `till`): he goes a few seconds after the last buy. */
  soldAt: number; till: number;
  /** Where he was at the last look (to notice him stuck in a crowd). */
  lx?: number; ly?: number;
}
export type DealerEnd = "sold" | "bored" | "nicked" | "flattened" | "stuck";
/** How long he'll try to get to you without getting any closer; how long he waits once he's there. */
export const DEALER = { stuckSecs: 25, comingSecs: 100, waitSecs: 60, afterSaleSecs: 6 } as const;

export const BOXER_FEE = 50;
export const CONTACTS = {
  police: "999",
  wife: "Shezleigh",
  dealer: "Spliff Ricky",
  boxer: "Bare-Knuckle Brendan",
  ref: "The Ref",
} as const;
/** What the referee will do for England, and what it costs (owner, 4 Dec: "greater sums of money can result in greater
 *  corruption (from the ref awarding dubious penalties to the ref literally attacking and killing players on the other
 *  side)"). Football/authority.ts stepBent does it, when he sees his chance. */
export const REF_TIERS = [
  { price: 20, name: "A drink", does: "Every close call goes England's way" },
  { price: 60, name: "A brown envelope", does: "And a penalty, whether anyone touched anyone or not" },
  { price: 120, name: "A fat envelope", does: "And their best man sent off, for nothing" },
  { price: 200, name: "Everything you've got", does: "And he does a couple of theirs himself. With his feet" },
] as const;
export type Contact = keyof typeof CONTACTS;

const ph = (w: World): PhoneState => (w.state.stadium!.phone ??= { calls: 0 });
export const burnerOn = (w: World, a: Actor): Item | undefined =>
  [a.hand, ...a.pockets].map((id) => (id ? w.state.items[id] : undefined)).find((it) => it?.def === "burner");
export const knows = (w: World, c: Contact) => c === "police" || c === "wife" || c === "ref" || !!w.state.stadium!.flags[`contact_${c}`];
/** The referee you'd be ringing: the man in charge, if there is one and it's not you. */
export function bentRef(w: World): Actor | undefined {
  const m = w.state.match, st = w.state.stadium!;
  const r = m ? w.state.actors[m.officials.referee] : undefined;
  return r && !r.dead && r.off?.job === "referee" && r.id !== st.pc ? r : undefined;
}

/** Somewhere a few dozen steps away along the walk to you: where a contact turns up from. */
function arrivalPoint(x: number, y: number, from: { x: number; y: number }): { x: number; y: number } {
  const p = findPath(x, y, from.x, from.y);
  let left = 16, cx = x, cy = y;
  for (let i = 0; i + 1 < p.length; i += 2) {
    const d = Math.hypot(p[i] - cx, p[i + 1] - cy);
    if (d >= left) { const k = left / d; return { x: cx + (p[i] - cx) * k, y: cy + (p[i + 1] - cy) * k }; }
    left -= d; cx = p[i]; cy = p[i + 1];
  }
  return { x: cx, y: cy };
}

/** What he says when the money's down (the referee, from the pitch, out of breath). */
const REF_SAYS = [
  "\"I don't know who this is. Close ones go your way. Don't ring again.\"",
  "\"Envelope under the dugout. Watch for something in the box. Or near it.\"",
  "\"Their best player. He's been mouthy all afternoon. He won't be for much longer.\"",
  "\"Say no more. I've got studs on. I've always wanted to.\"",
];

export function installPhone(): void {
  // Somebody rings you. Kev's half-time whisper counts as overheard; Ricky leaves you his number.
  registerVerb("callin", {
    check: (_w, act) => (act.arg ? null : "nobody"),
    perform: (w, act) => {
      const st = w.state.stadium!, [who, ...rest] = (act.arg ?? "").split("|"), text = rest.join("|");
      if (who === "ricky" && !st.flags.contact_dealer) { st.flags.contact_dealer = w.state.tick || 1; w.bus.emit({ type: "contact", t: w.state.tick, id: "dealer" }); }
      if (text) overheard(w, text);
    },
  });
  registerVerb("call", {
    check: (w, act, actor) => {
      const st = w.state.stadium!, [who, arg] = (act.arg ?? "").split(":") as [Contact | "bomb", string?];
      if (actor.heldBy || st.detainedUntil > w.state.tick) return "not while they've got hold of you";
      if (act.item && w.state.items[act.item]?.def !== "burner") return "that's not a phone";
      if (act.item && !burnerOn(w, actor)) return "you haven't got the burner";
      if (who === "bomb") {
        if ((ph(w).bombs ?? 0) >= 3) return "they've stopped taking you seriously";
        return w.state.match!.phase === "finished" ? "the match is over" : null;
      }
      if (!(who in CONTACTS) || !knows(w, who as Contact)) return "you haven't got that number";
      if (who === "police") {
        const t = arg ? w.state.actors[arg] : undefined;
        if (!t || t === actor) return "report who?";
        if (st.tipoffs.some((x) => x.target === t.id && x.stage !== "done")) return "they're already looking into it";
      }
      if (who === "boxer") {
        if (ph(w).boxer) return "Brendan's already on a job";
        const t = arg ? w.state.actors[arg] : undefined;
        if (!t || t === actor || incapacitated(w, t)) return "sort who out?";
        if (actor.money < BOXER_FEE) return `Brendan wants £${BOXER_FEE} up front`;
      }
      if (who === "dealer" && ph(w).dealer) return "Ricky's already on his way";
      if (who === "ref") {
        const r = bentRef(w), lvl = Number(arg), tier = REF_TIERS[lvl - 1];
        if (!r) return "there's no referee to ring";
        if (w.state.match!.phase === "finished") return "the match is over";
        if (!tier) return "how much?";
        if ((r.off!.bent?.team === 0 ? r.off!.bent.level : 0) >= lvl) return "he's already doing that for you";
        if (actor.money < tier.price) return `that's £${tier.price}. You've got £${Math.max(0, Math.floor(actor.money))}`;
      }
      return null;
    },
    perform: (w, act, actor) => {
      const s = w.state, st = s.stadium!, m = s.match!, P = ph(w), tick = s.tick;
      const [who, arg] = (act.arg ?? "").split(":") as [Contact | "bomb", string?];
      const burner = act.item ? s.items[act.item] : undefined;
      P.calls++;
      w.bus.emit({ type: "phone_call", t: tick, by: actor.id, to: who, burner: !!burner });

      if (who === "bomb") {
        P.bombs = (P.bombs ?? 0) + 1;
        st.flags.bombUntil = tick + 60 * 45;
        raiseSecurity(w);
        // Before kick-off it holds the start; during the match it stops play (kickoff.ts).
        if (m.phase !== "pre") haltPlay(w, "bomb");
        w.bus.emit({ type: "bomb_threat", t: tick, pre: m.phase === "pre" });
        if (burner) { moveItem(s, burner.id, { k: "gone" }); w.bus.emit({ type: "burner_snapped", t: tick }); }
        else { P.traceAt = tick + 60 * 30; }
        return;
      }
      if (who === "police") {
        const t = s.actors[arg!];
        // The nearest officer who isn't busy gets it from control.
        let cop: Actor | null = null, bd = 1e9;
        for (const id in s.actors) {
          const a = s.actors[id];
          if (a.npc?.job !== "police" || a.npc.mode !== "routine" || a.dead || a.downUntil > tick || a.hiddenIn) continue;
          const d = Math.hypot(a.x - t.x, a.y - t.y);
          if (d < bd) { bd = d; cop = a; }
        }
        if (!cop) { w.bus.emit({ type: "phone_result", t: tick, text: "\"All units are busy. Try again later, caller.\"" }); return; }
        // From your own phone the tip has your name on it; from a burner, it's anonymous.
        st.tipoffs.push({ target: t.id, by: burner ? "" : actor.id, officer: cop.id, at: tick, stage: "going" });
        say(w, cop, "Control, received. On my way.", 3);
        w.bus.emit({ type: "tipoff", t: tick, by: actor.id, on: t.id, phone: true });
        return;
      }
      if (who === "wife") { st.flags.wifeCalls = (st.flags.wifeCalls ?? 0) + 1; return; }
      if (who === "dealer") {
        const inside = VENUE.inside(actor.x, actor.y);
        // The one who's just left is still about: he turns round. Otherwise he comes from a way up the street.
        const back = Object.values(s.actors).find((a) => a.name === "Spliff Ricky" && a.npc && !incapacitated(w, a) && a.downUntil <= tick && !a.heldBy && a.npc.job === "seller");
        // (Inside the ground he comes in by a turnstile like anyone else: a point along the path back from
        // Grozz could be behind a staff door he'd never get through.)
        const gate = SPOTS.turnstiles.slice().sort((p, q) => Math.hypot(p.x - actor.x, p.y - actor.y) - Math.hypot(q.x - actor.x, q.y - actor.y))[0];
        const from = inside ? { x: gate.x, y: gate.y + 3 } : arrivalPoint(actor.x, actor.y, SPOTS.arrival);
        const d = back ?? spawnStaff(w, "seller", "none", "Spliff Ricky", from.x, from.y, { lines: ["Quick, quick. I'm parked on a double yellow.", "Cash only. Don't say my name.", "You never saw me."] });
        // (A ticket, so the turnstiles let him through: he knows a lad on the gate.)
        d.npc!.shop = "dealer"; d.npc!.post = undefined; d.npc!.hasTicket = true; d.npc!.mode = "routine";
        d.npc!.plan = [{ k: "go", x: actor.x + 0.9, y: actor.y + 0.4, run: true }];
        P.dealer = { id: d.id, stage: "coming", at: tick, hereAt: 0, gained: tick, best: Math.hypot(d.x - actor.x, d.y - actor.y), soldAt: 0, till: d.money };
        w.bus.emit({ type: "dealer_coming", t: tick, id: d.id, inside });
        w.bus.emit({ type: "phone_result", t: tick, text: inside ? "\"Inside? That's a favour on the gate. I'll find you.\"" : "\"On my way. I'll find you.\"" });
        return;
      }
      if (who === "ref") {
        const lvl = Number(arg), tier = REF_TIERS[lvl - 1];
        actor.money -= tier.price;
        bendReferee(w, 0, lvl);
        w.bus.emit({ type: "ref_paid", t: tick, level: lvl, price: tier.price });
        w.bus.emit({ type: "phone_result", t: tick, text: REF_SAYS[lvl - 1] });
        return;
      }
      if (who === "boxer") {
        const t = s.actors[arg!];
        actor.money -= BOXER_FEE;
        const from = arrivalPoint(t.x, t.y, SPOTS.arrival);
        const b = spawnStaff(w, "local", "fan", "Bare-Knuckle Brendan", from.x, from.y, { hasTicket: true, lines: ["Who's the lucky boy?", "Fifty quid's fifty quid."] });
        b.npc!.post = undefined;
        b.npc!.plan = [{ k: "go", x: t.x, y: t.y, run: true }];
        P.boxer = { id: b.id, target: t.id, until: tick + 60 * 90, stage: 0, nextHit: 0 };
        w.bus.emit({ type: "phone_result", t: tick, text: `"${t.name}? Consider it done. I'll be ten minutes. Five if he's fat."` });
      }
    },
  });
}

/** Contacts on their way, and the police tracing your phone. */
export function stepPhone(w: World): void {
  const s = w.state, st = s.stadium!, P = st.phone, tick = s.tick;
  if (!P) return;
  const pc = s.actors[st.pc];
  // Traced: every copper in the area knows where you're stood, for a while.
  if (P.traceAt && tick >= P.traceAt) {
    P.traceAt = undefined; P.trackUntil = tick + 60 * 40;
    w.bus.emit({ type: "traced", t: tick });
    if (pc) crime(w, pc, "making a hoax call", 3, undefined, false);
  }
  if (P.trackUntil && pc) {
    if (tick > P.trackUntil) P.trackUntil = undefined;
    else if (tick % 30 === 0) for (const id in s.actors) {
      const g = s.actors[id];
      if (g.npc?.job === "police" && !g.dead && g.downUntil <= tick && Math.hypot(g.x - pc.x, g.y - pc.y) < 120) { alert(w, g, pc, 3, 1.6); g.npc.lastSeen = { x: pc.x, y: pc.y, t: tick }; }
    }
  }
  if (P.dealer && tick % 30 === 0) stepDealer(w, P);
  if (P.boxer) stepBoxer(w, P);
}

const END_LINE: Record<DealerEnd, string[]> = {
  sold: ["Pleasure. You never saw me.", "Don't do it all at once.", "Laters. Don't ring me for a week."],
  bored: ["Time's money. Ring me.", "I'm not a bus stop. Ring me when you're serious.", "Can't stand here all day with this on me. Ring me."],
  nicked: [], flattened: [],
  stuck: ["Where the fuck are you? I'm off. Ring me when you're somewhere normal.", "Can't get to you, mate. Ring me when you're out of there."],
};
/** What the view says when it's over (one hint line; his own line is in his bubble). */
const END_HINT: Record<DealerEnd, string> = {
  sold: "Ricky's off.",
  bored: "Ricky's given up waiting. Ring him again if you want him.",
  nicked: "Ricky's been nicked. Ring him again later.",
  flattened: "Ricky's been flattened. That's the end of that errand.",
  stuck: "Ricky couldn't get to you. Ring him again from somewhere he can reach.",
};

/** Whichever way Ricky's errand ends, it's said: his line in his bubble, one hint line, and the phone's free again. */
function endDealer(w: World, P: PhoneState, why: DealerEnd): void {
  const s = w.state, E = P.dealer!, d = s.actors[E.id], tick = s.tick;
  P.dealer = undefined;
  if (d?.npc && !d.dead) {
    const up = !incapacitated(w, d) && d.downUntil <= tick;
    if (END_LINE[why].length && up) say(w, d, pick(s.rng.world, END_LINE[why]), 3.5);
    d.npc.shop = undefined;
    // Off the way he came, unless the law or the floor has him (he gets up and goes when he can: npc routine).
    if (why !== "nicked" && !incapacitated(w, d)) d.npc.plan = [{ k: "wait", s: up ? 1.5 : 3 }, { k: "go", x: SPOTS.arrival.x, y: SPOTS.arrival.y + 10 }, { k: "despawn" }];
  }
  w.bus.emit({ type: "dealer_end", t: tick, id: E.id, why, text: END_HINT[why] });
}

/** Ricky's errand: follow Grozz to where he is now; once there, wait by him; and whichever way it ends, say so. */
function stepDealer(w: World, P: PhoneState): void {
  const s = w.state, st = s.stadium!, tick = s.tick, E = P.dealer!, d = s.actors[E.id], pc = s.actors[st.pc];
  if (!d?.npc || d.dead || incapacitated(w, d) || d.downUntil > tick) return endDealer(w, P, "flattened");
  // Marched off by the law (an arrest turns him into a local on his way out), or being held.
  if (d.npc.job !== "seller" || d.heldBy || d.npc.mode !== "routine") return endDealer(w, P, "nicked");
  if (!pc) return endDealer(w, P, "bored");
  // A sale (the buy verb puts the money in his pocket): he's done his job.
  if (d.money > E.till) { E.till = d.money; E.soldAt = tick; if (E.stage === "coming") { E.stage = "here"; E.hereAt = tick; } }
  const dist = Math.hypot(d.x - pc.x, d.y - pc.y);
  // Grozz can't be got to just now: in custody, being held, hidden somewhere.
  const away = !!st.custody || !!pc.heldBy || !!pc.hiddenIn || st.detainedUntil > tick;
  // Right by him (close enough to be the first person the big button offers in a crowd, phone-wise).
  // (On his own side of Grozz, a step off, so he walks up to him rather than through him.)
  const ux = dist > 0.01 ? (d.x - pc.x) / dist : 1, uy = dist > 0.01 ? (d.y - pc.y) / dist : 0;
  const to = { x: pc.x + ux * 1.1, y: pc.y + uy * 1.1 };
  // Not moved since the last look while he's meant to be walking (a crowd, a corner): a fresh path, from a
  // slightly different spot so the walker takes it as a new errand.
  const stalled = E.lx !== undefined && Math.hypot(d.x - E.lx, d.y - (E.ly ?? 0)) < 0.15;
  E.lx = d.x; E.ly = d.y;
  const aim = (run: boolean) => {
    const g = d.npc!.plan[0];
    if (stalled && g?.k === "go") { const a = (tick / 30) % 6; d.npc!.plan = [{ k: "go", x: to.x + Math.cos(a) * 0.4, y: to.y + Math.sin(a) * 0.4, run }]; return; }
    if (!g || g.k !== "go" || Math.hypot(g.x - to.x, g.y - to.y) > 1) d.npc!.plan = [{ k: "go", x: to.x, y: to.y, run }];
  };
  // Stood still a step off him; never on top of him (a man who walks into Ricky gets a Ricky who steps back).
  const stand = () => {
    if (dist < 0.8) { if (d.npc!.plan[0]?.k !== "go") d.npc!.plan = [{ k: "go", x: to.x, y: to.y }]; return; }
    if (d.npc!.plan[0]?.k !== "wait") d.npc!.plan = [{ k: "wait", s: 2 }]; d.facing = Math.atan2(pc.y - d.y, pc.x - d.x);
  };
  if (E.stage === "coming") {
    if (dist < 2.4 && !away) {
      E.stage = "here"; E.hereAt = tick;
      if (dist <= 1.7) stand(); else aim(false);
      say(w, d, pick(s.rng.world, ["Alright. Quick. What d'you want?", "Here. Don't look at me. What you after?", "Ricky's here. Cash only."]), 3.5);
      w.bus.emit({ type: "dealer_here", t: tick, id: d.id, x: d.x, y: d.y });
      return;
    }
    // (Getting closer to a man who's been taken somewhere he can't follow isn't getting anywhere.)
    if (dist < E.best - 0.5 && !away) { E.best = dist; E.gained = tick; }
    if (tick - E.gained > 60 * DEALER.stuckSecs || tick - E.at > 60 * DEALER.comingSecs) return endDealer(w, P, "stuck");
    if (!away) aim(true);
    return;
  }
  // Here: a buy and he's off a few seconds later; otherwise he waits a minute, keeping up with Grozz.
  if (E.soldAt && tick - E.soldAt > 60 * DEALER.afterSaleSecs) return endDealer(w, P, "sold");
  if (tick - E.hereAt > 60 * DEALER.waitSecs) return endDealer(w, P, "bored");
  if (away) return;
  if (dist > 1.7) aim(dist > 6);
  else stand();
}

function stepBoxer(w: World, P: PhoneState): void {
  const s = w.state, tick = s.tick, B = P.boxer!, b = s.actors[B.id], t = s.actors[B.target], r = s.rng.world;
  const leave = () => { if (b?.npc && !incapacitated(w, b)) b.npc.plan = [{ k: "go", x: SPOTS.arrival.x, y: SPOTS.arrival.y + 10, run: true }, { k: "despawn" }]; P.boxer = undefined; };
  if (!b || incapacitated(w, b) || b.heldBy) { P.boxer = undefined; return; }
  if (!t || t.hiddenIn || tick > B.until) { if (b) say(w, b, "Can't find him. No refunds.", 3); leave(); return; }
  if (incapacitated(w, t)) { say(w, b, pick(r, ["Pleasure doing business.", "He'll not be getting up. Ta-ra.", "Sorted. Tell your mates."]), 3); w.bus.emit({ type: "boxer_done", t: tick, who: t.id }); leave(); return; }
  const d = Math.hypot(t.x - b.x, t.y - b.y);
  if (d > 1.7) {
    if (tick % 30 === 0) b.npc!.plan = [{ k: "go", x: t.x, y: t.y, run: true }];
    return;
  }
  b.npc!.plan = [{ k: "wait", s: 1 }];
  b.facing = Math.atan2(t.y - b.y, t.x - b.x);
  if (tick < B.nextHit) return;
  if (B.stage === 0) say(w, b, pick(r, [`${t.name}? Someone wants a word.`, "Nothing personal, pal.", "Fifty quid says you're going to sleep."]), 2);
  B.stage++;
  B.nextHit = tick + 26;
  // He does this for a living: every one's a haymaker. The stewards only get involved once it's done.
  if (land(w, b, t, false, true) !== "hurt") crime(w, b, "assault", 2, t);
  w.bus.emit({ type: "struck", t: tick, by: b.id, who: t.id, weapon: false, dx: Math.cos(b.facing), dy: Math.sin(b.facing) });
  // A steward he's beating up still radios for help; that's Brendan's problem, not yours.
  if (isSecurity(t) && B.stage === 1) say(w, t, "Oi! Get off me!", 2);
}
