// What stewards and police notice, how suspicious they get, and what they do about it.
import { shrugOff } from "./coke";
import { maybeSnitch } from "./witness";
import { climb, ladderNear, roofOf, roofs } from "./roofs";
import { appearance, looksPermitted } from "../core/identity";
import { blowCover, coverBlown, outOfPlace, seesThrough } from "./roles";
import { hearLead } from "./entries";
import { defOf, hasProp, moveItem } from "../core/items";
import { registerVerb } from "../core/verbs";
import { chance, pick } from "../core/rng";
import { DT, type Actor, type Id } from "../core/types";
import type { World } from "../core/world";
import { areaAt, arrivalSpot, BOUNDS, PACE, SPOTS, VENUE, type Area } from "./layout";
import { findPath, GH, GW, lineOfSight, navGrid } from "./nav";
import { follow, goTo, say, wardenOf, wardenWatching } from "./npc";
import type { Npc } from "./state";

export const SECURITY_JOBS = new Set(["turnstile", "doorguard", "gateguard", "pitchsteward", "patrol", "corridor", "chief", "police", "warden"]);
export const isSecurity = (a: Actor) => !!a.npc && SECURITY_JOBS.has(a.npc.job);

/** People the stadium keeps an eye on: the player, and later his echoes. */
export function suspects(w: World): Actor[] {
  const pc = w.state.actors[w.state.stadium!.pc];
  return pc ? [pc] : [];
}

/** Can `v` see `t` right now? */
export function canSee(w: World, v: Actor, t: Actor, range = 14): boolean {
  if (t.hiddenIn || v.downUntil > w.state.tick) return false;
  const ta = areaAt(t.x, t.y);
  if (ta.private && areaAt(v.x, v.y).id !== ta.id) return false;
  const dx = t.x - v.x, dy = t.y - v.y, d = Math.hypot(dx, dy);
  // Up on a roof (or looking down from one): walls don't get in the way, but people rarely look up,
  // so a man on a roof is only seen from nearer, and well in front of them (Dishonored's squashed cone).
  const above = !!t.roof !== !!v.roof || (t.roof && v.roof);
  if (t.roof && !v.roof) {
    range = Math.min(range, isSecurity(v) ? 20 : 12);
    // Nobody indoors sees through their own ceiling.
    const r = roofOf(t);
    if (r && v.x > r.x0 && v.x < r.x1 && v.y > r.y0 && v.y < r.y1) return false;
  }
  if (d > range) return false;
  // Lost in the gate rush (game.ts): packed in, a steward more than a few metres off can't pick you out.
  if (PACE.calm && t.id === w.state.stadium!.pc && (w.state.stadium!.flags.crowdCover ?? 0) > w.state.tick && isSecurity(v) && d > 4) return false;
  if (d > (isSecurity(v) ? 4.5 : 2.5)) {
    const ang = Math.atan2(dy, dx) - v.facing;
    const c = Math.cos(ang);
    if (c < (t.roof && !v.roof ? 0.55 : 0.2)) return false; // roughly 160 degrees of vision; less looking up
  }
  if (!above && !lineOfSight(v.x, v.y, t.x, t.y)) return false;
  return !smokeBetween(w, v.x, v.y, t.x, t.y);
}

/** Does a smoke cloud lie between two points (or swallow either)? */
export function smokeBetween(w: World, ax: number, ay: number, bx: number, by: number): boolean {
  for (const c of w.state.stadium!.smoke) {
    if (c.kind === "stench") continue; // you can see through a smell
    if (c.until < w.state.tick) continue;
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((c.x - ax) * dx + (c.y - ay) * dy) / l2));
    if (Math.hypot(ax + dx * t - c.x, ay + dy * t - c.y) < c.r) return true;
  }
  return false;
}

export const inVest = (w: World, t: Actor) => !!t.worn.outer && w.state.items[t.worn.outer]?.def === "hivis";
/** Seen doing something in the vest: they know he's not one of theirs now. (Every uniform: roles.ts coverBlown.) */
export const vestBlown = (w: World, t: Actor) => inVest(w, t) && coverBlown(w, t);

/** The worst thing this person looks like they are doing just by being here, to this onlooker: the role
 *  table's judgement (roles.ts). Nobody can see whether you have a ticket in your pocket: only the turnstiles check. */
export function trespass(w: World, t: Actor, area: Area, viewer?: Actor): number {
  return outOfPlace(w, t, area, viewer);
}

/** Does this person match a description going round? */
export function wantedMatch(w: World, v: Actor, t: Actor): number {
  const st = w.state.stadium!, ap = appearance(w.state, t), d = Math.hypot(t.x - v.x, t.y - v.y);
  const outer = t.worn.outer ? w.state.items[t.worn.outer].def : null;
  let m = 0;
  const seenFace = 1 - ap.faceCover;
  for (const wd of st.wanted) {
    if (wd.until < w.state.tick) continue;
    if (wd.face === ap.faceId && d < 5) m = Math.max(m, 0.9 * wd.severity * seenFace);
    // The same outfit is a strong match; the same shirt with a new hat or glasses, a weak one.
    if (wd.look === ap.look) m = Math.max(m, 0.45 * wd.severity);
    else if (wd.team === ap.team && wd.outer === outer && wd.role === ap.role) m = Math.max(m, 0.18 * wd.severity);
  }
  if (st.banned.includes(ap.faceId) && d < 4 && areaAt(t.x, t.y).access !== "public") m = Math.max(m, 0.8 * seenFace);
  // Up close, a borrowed face or a pair of hands is noticed.
  if (ap.grisly && d < 3) m = Math.max(m, 1.2);
  if (ap.sinister) m = Math.max(m, 0.5);
  return m;
}

// ---------- Crimes and witnesses ----------
/** Staff who would object to minor things that a passing fan would not care about. */
const STAFFISH = new Set(["worker", "driver", "barman", "cook", "cleaner", "seller"]);

/** A footballer or an official who is not at this moment playing or refereeing: before kick-off, at a break,
 *  after full time, or sat on the bench. */
export function offDuty(w: World, a: Actor): boolean {
  const m = w.state.match;
  if (!m || (!a.fb && !a.off)) return false;
  if (m.phase === "pre" || m.phase === "break" || m.phase === "finished") return true;
  return !!a.fb && a.fb.status !== "playing";
}

/** Who could see a spot. `everyone` false means only staff and security care. */
export function witnessesOf(w: World, x: number, y: number, exclude: Id[], everyone = true, of?: Actor): Actor[] {
  const out: Actor[] = [];
  const probe = { x, y, hiddenIn: undefined, roof: of?.roof, roofId: of?.roofId } as unknown as Actor;
  for (const id in w.state.actors) {
    const a = w.state.actors[id];
    if (!a.npc || exclude.includes(id) || a.downUntil > w.state.tick) continue;
    if (a.npc.job === "cleanup") continue; // the clean-up crew saw nothing
    // Footballers and officials have eyes when they are not at work (in the dressing rooms, the hotel, the tunnel,
    // on the bench): six men stabbed in front of ten team-mates used to be seen by nobody (audit, 3 Dec). In play
    // they are looking at the ball, and the stewards round the pitch are the witnesses.
    if ((a.npc.job === "player" || a.npc.job === "official") && (a.dead || !offDuty(w, a))) continue;
    if (!everyone && !isSecurity(a) && !STAFFISH.has(a.npc.job)) continue;
    if (canSee(w, a, probe, 16)) out.push(a);
  }
  return out;
}

/**
 * Something bad happened. Whoever saw it reacts; a description goes round; the
 * incident is blamed on whichever supporters the culprit looked like.
 */
export function crime(w: World, by: Actor, what: string, severity: number, victim?: Actor, everyone = true): number {
  const s = w.state, st = s.stadium!;
  // A man Grozz sent off who then went for him (refmode.ts): whatever's done to him is the referee's business.
  if (victim && by.id === st.pc && st.flags[`fair_${victim.id}`]) return 0;
  const seen = witnessesOf(w, by.x, by.y, [by.id, ...(victim ? [victim.id] : [])], everyone, by);
  if (victim?.npc && victim.npc.job !== "player" && victim.npc.job !== "official" && victim.downUntil <= s.tick) seen.push(victim);
  const ap = appearance(s, by);
  st.incidents.push({ t: s.tick, what, by: by.id, blamed: ap.team, severity, seenBy: seen.length });
  w.bus.emit({ type: "incident", t: s.tick, what, by: by.id, blamed: ap.team, severity, seen: seen.length, victim: victim?.id });
  if (!seen.length) return 0;
  // Seen at it in a uniform: it's blown (roles.ts).
  if (by.id === st.pc) blowCover(w, by);
  // From a roof, unless somebody was close, all they saw was a fat bloke up there: no face to go on.
  const faceless = !!by.roof && !seen.some((a) => Math.hypot(a.x - by.x, a.y - by.y) < 9);
  st.wanted.push({
    face: faceless ? "" : ap.faceId, team: ap.team, role: ap.role, outer: by.worn.outer ? s.items[by.worn.outer].def : null, look: ap.look,
    severity: Math.min(1, 0.35 + severity * 0.25) * (faceless ? 0.5 : 1), until: s.tick + 60 * (faceless ? 120 : 300), what,
  });
  let shouted = false;
  let radioed = false;
  for (const wtn of seen) {
    const n = wtn.npc!;
    if (isSecurity(wtn)) {
      alert(w, wtn, by, severity, 1.8);
      // A steward who saw it himself gets on the radio: his mates nearby come to where it happened.
      // He reaches for his radio: a second and a half to flatten him before backup's on its way.
      if (!radioed && severity >= 2 && wtn.npc!.job !== "turnstile") {
        radioed = true;
        (st.pendingRadio ??= []).push({ by: wtn.id, target: by.id, x: by.x, y: by.y, severity, at: s.tick + 90 });
      }
    } else if (!shouted) {
      // Only security within earshot come running: close, and not through a wall.
      const heard = Object.values(s.actors).filter((g) => { const d = Math.hypot(g.x - wtn.x, g.y - wtn.y); return isSecurity(g) && g.downUntil <= s.tick && (d < 7 || (d < EARSHOT && lineOfSight(g.x, g.y, wtn.x, wtn.y))); });
      if (!heard.length) {
        // Nobody to shout to: he might go and find one (or cheer, or look away).
        if (by.id === st.pc && maybeSnitch(w, wtn, by, what, severity, victim)) { shouted = true; n.nextBark = s.tick + 300; continue; }
      }
      shouted = true;
      // (More ways of saying it in the game; the tests' day keeps its two lines and its dice.)
      // (A footballer or an official who is not at work has his own words for it: rules.ts. One shout, not two.)
      if (!((wtn.npc?.job === "player" || wtn.npc?.job === "official") && offDuty(w, wtn))) say(w, wtn, !PACE.calm ? (severity >= 2 ? "Oi! Somebody stop him!" : "Oi! Did you see that?") : pick(s.rng.world, severity >= 2 ? ["Oi! Somebody stop him!", "He's gone mad!", "Get security! Now!", "Somebody do something!", "Jesus Christ!"] : ["Oi! Did you see that?", "Cheeky sod.", "You can't do that!", "Here! Pack it in!"]));
      for (const g of heard) alert(w, g, by, severity, 1.1);
    }
    n.nextBark = s.tick + (PACE.calm ? 900 : 300);
  }
  return seen.length;
}

/** What stewards say at each step: a few ways of saying it, so it isn't the same line every time. */
export const STW_LINES = {
  detain: ["You're coming with me.", "Right, you. That's you held.", "Got you, you little sod.", "That's enough of that. You're coming with me."],
  eject: ["Right. Out you go.", "You're done, pal. Out.", "Come on. Out. Now."],
  warn: ["You can't be in here, pal. Come on.", "Wrong way, mate. Back you go.", "Staff only, sunshine. Out."],
  // A warning where he's allowed to be, for something he did (the fruit machine): a word, no march anywhere.
  word: ["Seen you. Pack it in.", "I've got my eye on you, sunshine. Behave.", "One more of those and it's the van."],
  arrest: ["You're nicked, sunshine."],
  struggle: ["Stop wriggling!", "Pack it in!", "Don't make this worse, son."],
  seat: ["Sit there and don't move. The police are on their way.", "Sit down. Don't touch anything.", "Wait there. Old Bill'll be along."],
  seatSoft: ["Sit there and have a think about what you've done.", "You can sit there till you've calmed down."],
  barred: ["You're barred. Don't come back.", "And stay out.", "Go on. Hop it."],
  spot: ["Oi! You!", "Oi! Stop right there!", "Hoy! Come here!"],
  // A streaker, brought down on the pitch.
  balk: ["I'm not grabbing him. YOU grab him.", "Get hold of him! ...By what?", "Gloves. I'm not doing it without gloves."],
  tackle: ["Got him! Somebody fetch a coat. And a thimble.", "Down you go, sunshine. Nobody wants to see that. Nobody CAN see that.", "Come here, you dirty sod. All that fuss, over THAT."],
};
/** A line from the pool, not the one this steward said last. */
function line(w: World, g: Actor, kind: keyof typeof STW_LINES): string {
  const pool = STW_LINES[kind], n = g.npc!;
  let i = Math.floor(w.state.rng.world.a % pool.length + (w.state.tick % 7)) % pool.length;
  if (pool.length > 1 && pool[i] === n.lastLine) i = (i + 1) % pool.length;
  n.lastLine = pool[i];
  return pool[i];
}

/** How far a shout carries, and a radio call. */
const EARSHOT = 16, RADIO_RANGE = 38;

/** Backup calls that were waiting on a steward getting his radio out: sent, unless he's been stopped. */
export function stepRadio(w: World): void {
  const s = w.state, st = s.stadium!;
  if (!st.pendingRadio?.length) return;
  for (const r of st.pendingRadio) {
    if (s.tick < r.at) continue;
    const wtn = s.actors[r.by], by = s.actors[r.target];
    r.at = -1;
    if (!wtn || !by || wtn.dead || wtn.downUntil > s.tick || wtn.hiddenIn) { w.bus.emit({ type: "radio_stopped", t: s.tick, by: r.by }); continue; }
    let told = 0;
    for (const id in s.actors) {
      const g = s.actors[id];
      if (g === wtn || !isSecurity(g) || g.downUntil > s.tick || Math.hypot(g.x - r.x, g.y - r.y) > RADIO_RANGE) continue;
      alert(w, g, by, r.severity, 1.0); told++;
    }
    if (told) { say(w, wtn, "Control, I need backup!", 2.5); w.bus.emit({ type: "radioed", t: s.tick, by: wtn.id, x: r.x, y: r.y, n: told }); }
  }
  st.pendingRadio = st.pendingRadio.filter((r) => r.at >= 0);
}

/** The game build, and it's Grozz: stewards are slower to twig and slower to act (the creator, on his phone:
 *  "you're caught too easily and too quickly"). Tests and other people keep the stricter numbers. */
const soft = (w: World, t: Actor | undefined) => PACE.calm && !!t && t.id === w.state.stadium!.pc;

export function alert(w: World, g: Actor, by: Actor, severity: number, sus: number): void {
  const n = g.npc!;
  // Something minor, seen once: he clocks it and watches. Seen at it again, he comes over.
  if (soft(w, by) && severity < 2 && (n.mode === "routine" || n.mode === "watch")) {
    n.sus[by.id] = Math.min(2, Math.max(n.sus[by.id] ?? 0, 0.8) + 0.45);
    n.crime = Math.max(n.target === by.id ? n.crime : 0, severity);
    n.target = by.id; n.lastSeen = { x: by.x, y: by.y, t: w.state.tick };
    if (n.mode === "routine") { setMode(w, g, "watch"); say(w, g, "Oi. I saw that.", 2); }
    return;
  }
  // Spotted doing something: the moment to react (the view slows time for it).
  if (severity >= 1 && (n.mode === "routine" || n.mode === "watch" || n.mode === "search") && by.id === w.state.stadium!.pc && canSee(w, g, by, 26))
    w.bus.emit({ type: "spotted", t: w.state.tick, by: g.id, who: by.id });
  n.sus[by.id] = Math.max(n.sus[by.id] ?? 0, sus);
  n.crime = Math.max(n.target === by.id ? n.crime : 0, severity);
  n.target = by.id;
  n.lastSeen = { x: by.x, y: by.y, t: w.state.tick };
  if (n.mode === "routine" || n.mode === "watch" || n.mode === "search") { n.alertAt = w.state.tick; setMode(w, g, "approach"); }
}

function setMode(w: World, g: Actor, mode: Npc["mode"]): void {
  const n = g.npc!;
  if (n.mode === mode) return;
  if (n.mode === "routine") { n.plan = []; n.goal = null; }
  n.mode = mode;
  n.modeUntil = w.state.tick + 60 * (mode === "search" ? 12 : 6);
  n.goal = null; n.path = [];
  if (mode === "routine") { n.target = null; n.crime = 0; n.intent = null; }
}

/** What happens to someone once a steward gets hold of them. */
function decideIntent(w: World, g: Actor, t: Actor): Npc["intent"] {
  const n = g.npc!, st = w.state.stadium!, area = areaAt(t.x, t.y);
  if (n.crime >= 3) return n.job === "police" ? "arrest" : "detain";
  if (n.crime >= 2) return "detain";
  if (area.pitch && outOfPlace(w, t, area) > 0) return "detain";
  // In the game a first minor offence gets a talking-to, not the door.
  if (n.crime >= 1) return soft(w, t) && n.crime < 2 && st.warnings < 2 ? "warn" : "eject";
  if (st.banned.includes(appearance(w.state, t).faceId) && area.access !== "public") return "eject";
  if (st.warnings >= 2) return "eject";
  return "warn";
}

/** Where a warned trespasser is walked to: the nearest open spot where he is allowed to be. */
function warnDestination(w: World, t: Actor): { x: number; y: number } {
  const g = navGrid();
  for (let r = 2; r <= 40; r += 1.5) {
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2, x = t.x + Math.cos(a) * r, y = t.y + Math.sin(a) * r;
      const cx = Math.floor(x - BOUNDS.x), cy = Math.floor(y - BOUNDS.y);
      if (cx < 0 || cy < 0 || cx >= GW || cy >= GH || g[cy * GW + cx]) continue;
      const ar = areaAt(x, y);
      if (ar.private || ar.pitch) continue;
      if (ar.access === "public" || (ar.access === "ticket" && !areaAt(t.x, t.y).outside) || looksPermitted(w.state, t, ar as any)) {
        if (findPath(t.x, t.y, x, y).length) return { x, y };
      }
    }
  }
  return { x: SPOTS.ejectPoint.x, y: SPOTS.ejectPoint.y };
}

// ---------- Per-tick behaviour ----------
export function stepSecurity(w: World, g: Actor): void {
  const s = w.state, n = g.npc!, tick = s.tick, st = s.stadium!;
  if (g.downUntil > tick) { g.moveX = g.moveY = 0; return; }
  // Left up a roof with nobody to chase: back down.
  if (g.roof && n.mode !== "chase" && n.mode !== "escort") { const t0 = n.target ? s.actors[n.target] : undefined; roofChase(w, g, t0 ?? g, false); return; }

  // Perception, staggered so not everybody looks on the same tick.
  if ((tick + g.id.length * 7 + g.id.charCodeAt(g.id.length - 1)) % 6 === 0) {
    for (const t of suspects(w)) {
      if (t.heldBy || st.ending || (st.flags.graceUntil ?? 0) > tick) continue;
      const easy = soft(w, t);
      const range = (n.job === "pitchsteward" || n.job === "police" ? (easy ? 16 : 22) : easy ? 10.5 : 14) + Math.min(5, st.flags.securityLevel ?? 0) * 0.8;
      const sees = canSee(w, g, t, range);
      let sus = n.sus[t.id] ?? 0;
      if (sees) {
        const area = areaAt(t.x, t.y);
        let rate = 0;
        // The police are not interested in who is allowed where; only in crimes.
        const tr = n.job === "police" ? 0 : trespass(w, t, area, g);
        if (tr) rate += tr * (Math.hypot(t.vx, t.vy) > 3 ? 1.6 : 1);
        // The clothes are right and the face is wrong (roles.ts seesThrough): he says so, which is how the player
        // learns a uniform wants its owner's face (owner, 3 Dec). Once every couple of minutes, from whoever sees it.
        if (tr && PACE.calm && t.id === st.pc && tick > (st.flags.seenThroughSaid ?? 0) && !coverBlown(w, t) && seesThrough(w, g, t)) {
          st.flags.seenThroughSaid = tick + 60 * 120; st.flags.seenThroughAt = tick;
          const text = "That's one of our vests. That's not one of our faces.";
          say(w, g, text, 5); hearLead(w, text);
        }
        // A weapon out is a worry when it's big, a gun, or wet. A small one in a fist, in a crowd, nobody clocks (owner, 5 Dec:
        // with a ticket and a vest on, "constantly had stewards trying to kick me out": he'd a knife in his hand).
        { const ap = appearance(s, t), held = t.hand ? s.items[t.hand] : undefined;
          if (held && (hasProp(held, "gun") || (ap.alarming && (ap.bloody || defOf(held).size !== "small")))) rate += 1.4; }
        rate += wantedMatch(w, g, t);
        // Gate staff only worry about people near their post.
        if ((n.job === "turnstile" || n.job === "doorguard" || n.job === "gateguard") && Math.hypot(t.x - g.x, t.y - g.y) > 9) rate *= 0.3;
        // Every delay and every outrage puts them more on edge; a fire alarm has them looking elsewhere.
        rate *= 1 + 0.18 * Math.min(5, st.flags.securityLevel ?? 0);
        if ((st.flags.alarmUntil ?? 0) > tick && n.job !== "police") rate *= 0.45;
        // A steward who has been paid looks the other way, unless it is serious.
        if (n.paidUntil > tick && n.crime < 2) rate = 0;
        if (tr >= 3 && n.job === "pitchsteward" && !easy) { sus = 2; n.crime = Math.max(n.crime, 1); }
        // (On the pitch in the game: a second or two before the man in the bib believes his eyes.)
        if (easy) rate *= tr >= 3 ? 0.35 : 0.55;
        sus = Math.min(2, sus + rate * DT * 6);
        if (rate === 0) sus = Math.max(0, sus - 0.12 * DT * 6);
        n.lastSeen = { x: t.x, y: t.y, t: tick };
        if (rate > 0 && (n.mode === "routine" || n.mode === "watch")) n.target = t.id;
      } else sus = Math.max(0, sus - 0.06 * DT * 6);
      n.sus[t.id] = sus;
    }
  }

  const t = n.target ? s.actors[n.target] : undefined;
  const sus = t ? n.sus[t.id] ?? 0 : 0;

  switch (n.mode) {
    case "routine":
      if (t && sus >= (soft(w, t) ? 0.6 : 0.45)) { setMode(w, g, "watch"); say(w, g, "?", 1.5); }
      return;
    case "watch":
      g.moveX = g.moveY = 0;
      if (!t) return setMode(w, g, "routine");
      g.facing = Math.atan2(t.y - g.y, t.x - g.x);
      if (sus >= (soft(w, t) ? 1.3 : 0.9)) { n.alertAt = tick; setMode(w, g, "approach"); say(w, g, n.crime >= 1 ? line(w, g, "spot") : "Excuse me, sir."); }
      else if (sus < 0.25) setMode(w, g, "routine");
      return;
    case "approach":
    case "chase": {
      if (!t || t.heldBy) return setMode(w, g, "routine");
      const visible = canSee(w, g, t, 26);
      if (visible) n.lastSeen = { x: t.x, y: t.y, t: tick };
      // Left the area and did nothing wrong: job done.
      if (n.crime === 0 && !trespass(w, t, areaAt(t.x, t.y), g) && wantedMatch(w, g, t) < 0.3) {
        say(w, g, "And stay out.");
        n.sus[t.id] = 0.3;
        return setMode(w, g, "routine");
      }
      // Up a roof: get to the foot of his ladder, wait a moment, then go up after him. Up there,
      // straight at him; if he's dropped off, back down the way you came.
      if (roofChase(w, g, t, visible)) return;
      const tx = visible ? t.x : n.lastSeen!.x, ty = visible ? t.y : n.lastSeen!.y;
      const d = Math.hypot(tx - g.x, ty - g.y);
      const run = n.crime >= 1 || Math.hypot(t.vx, t.vy) > 2.6 || areaAt(t.x, t.y).pitch === true;
      // Re-plan towards the target every half second.
      if (!n.goal || (tick % 30 === 0)) goTo(g, tx, ty, run);
      if (n.goal) n.goal.run = run;
      if (d > 2.2 || !visible) follow(w, g);
      else { const k = 1 / (d || 1); g.speed = run ? (soft(w, t) ? 5.0 : 5.6) : 2.2; g.moveX = (tx - g.x) * k; g.moveY = (ty - g.y) * k; }
      // A streaker, once the pitch stewards have made their minds up (the ten seconds in apprehend): a sprint he
      // cannot match, and a dive from three metres. He does not get to run round the centre circle all afternoon.
      const dive = n.job === "pitchsteward" && t.id === st.pc && !!t.naked && soft(w, t) && !!st.flags.streaking && tick - st.flags.streaking >= 600;
      if (dive) g.speed = Math.max(g.speed, 8.4);
      if (visible && Math.hypot(t.x - g.x, t.y - g.y) < (dive ? 3.1 : soft(w, t) ? 0.95 : 1.15) && !t.hiddenIn) return apprehend(w, g, t);
      if (!visible && Math.hypot(n.lastSeen!.x - g.x, n.lastSeen!.y - g.y) < 1.5) { setMode(w, g, "search"); say(w, g, "Where's he gone?"); }
      return;
    }
    case "search": {
      if (t && canSee(w, g, t, 18) && sus > 0.6) return setMode(w, g, "chase");
      if (!n.goal) { const r = s.rng.world; goTo(g, n.lastSeen!.x + (r.a % 7) - 3, n.lastSeen!.y + (r.b % 7) - 3); }
      follow(w, g);
      // While they're hunting for him (the evasion countdown), they keep looking; stepHeat calls it off.
      if (tick > Math.max(n.modeUntil, st.flags.evadeUntil ?? 0)) { if (t) n.sus[t.id] = 0.4; say(w, g, "Lost him."); setMode(w, g, "routine"); }
      return;
    }
    case "escort":
      return escort(w, g);
  }
}

function apprehend(w: World, g: Actor, t: Actor): void {
  const n = g.npc!, st = w.state.stadium!;
  // In the game nobody lays a hand on Grozz in the first four seconds after clocking him, however close
  // he's stood (a copper at his elbow had him in the cabin 1.9 seconds after one punch). Four seconds is
  // a second punch, or a head start.
  if (soft(w, t) && n.alertAt !== undefined && w.state.tick - n.alertAt < 240) return;
  // A naked man on the pitch: for ten seconds nobody wants to be the one who takes hold of him. They run with him,
  // and one of them says so. (It is also what gives the commentators, the players and the crowd time to look.)
  const streaker = t.id === st.pc && !!t.naked && !t.worn.outer && !t.worn.inner && !!areaAt(t.x, t.y).pitch;
  if (streaker && soft(w, t) && st.flags.streaking && w.state.tick - st.flags.streaking < 600) {
    if (st.flags.streakBalk !== st.flags.streaking && w.state.tick - st.flags.streaking > 150) { st.flags.streakBalk = st.flags.streaking; say(w, g, line(w, g, "balk"), 3); }
    return;
  }
  // A man with a broken arm cannot hold anybody (owner, 4 Dec: "I'm not sure the snap arm/leg has much utility").
  // He stays on him and shouts for somebody who can; the leg, and he does not follow at all (maim.ts).
  if (g.effects.armBroken) { if (!g.effects.armSaid) { g.effects.armSaid = 1; say(w, g, "My arm! I can't hold him! Somebody GRAB him!", 3); } return; }
  // On the gear he's as likely to throw them off as be held.
  if (t.id === st.pc && shrugOff(w, g, t)) { n.crime = Math.max(n.crime, 1); setMode(w, g, "chase"); return; }
  n.intent = decideIntent(w, g, t);
  // A naked man on the pitch is not led off by the elbow: he is brought down (the view shows the tackle), and it is
  // the stewards' cabin for him whoever has him, never the police (owner, 4 Dec: "you just get detained").
  if (streaker && n.crime < 3) n.intent = "detain";
  t.heldBy = g.id; t.seated = false;
  t.moveX = t.moveY = 0;
  const word = n.intent === "warn" && !trespass(w, t, areaAt(t.x, t.y), g);
  say(w, g, line(w, g, streaker && n.intent === "detain" ? "tackle" : word ? "word" : n.intent as "warn" | "eject" | "detain" | "arrest"));
  w.bus.emit({ type: "caught", t: w.state.tick, by: g.id, who: t.id, intent: n.intent, tackle: streaker && n.intent === "detain" });
  if (n.intent === "arrest") { finishArrest(w, t, "Arrested at the ground."); return; }
  if (n.intent === "warn") st.warnings++;
  // The game: no march, no side-on room. The report's consequence ladder, resolved behind a fade:
  // warned back to where you're allowed; ejected outside (re-entry possible); detained = time passes
  // and the world moves on while you're held; the worst of it is an arrest.
  if (PACE.calm && t.id === st.pc) { resolveNow(w, g, t); return; }
  setMode(w, g, "escort");
  const dest = n.intent === "warn" ? warnDestination(w, t) : n.intent === "detain" ? SPOTS.holding : SPOTS.ejectPoint;
  n.escortTo = { x: dest.x, y: dest.y };
  n.escortAt = w.state.tick; n.grip = 0;
  goTo(g, dest.x, dest.y);
  // Caught soon after climbing out of a bus that has been mowing people down: it was him.
  if (st.flags.leftBusAt && w.state.tick - st.flags.leftBusAt < 60 * 120 && t.id === st.pc) {
    let changed = false;
    for (const inc of st.incidents) if (inc.by === t.id && inc.what.includes("bus") && inc.blamed !== appearance(w.state, t).team) { inc.blamed = appearance(w.state, t).team ?? "ENG"; changed = true; }
    if (changed) w.bus.emit({ type: "unmasked", t: w.state.tick, who: t.id, was: w.state.stadium!.vehicles.bus?.team, now: "ENG", outer: "a bus", football: false });
  }
  // Pull off an outer layer and see what is underneath, if it was a shirt that did the talking.
  if (n.intent !== "warn" && t.worn.outer && n.crime >= 1) revealShirt(w, g, t);
}

/** Security pull the outer shirt off. If the blame was going to the other lot, it comes back. */
function revealShirt(w: World, g: Actor, t: Actor): void {
  const s = w.state, st = s.stadium!;
  const outerId = t.worn.outer!, before = appearance(s, t).team, outerName = defOf(s.items[outerId]).name;
  moveItem(s, outerId, { k: "in", c: st.locker });
  const after = appearance(s, t).team;
  if (before !== after) {
    say(w, g, after === "ENG" ? "Hang on. He's English!" : "Hang on a minute.");
    for (const inc of st.incidents) if (inc.by === t.id && inc.blamed === before) inc.blamed = after;
    w.bus.emit({ type: "unmasked", t: s.tick, who: t.id, was: before, now: after, outer: outerName, football: !!before });
  }
}

function escort(w: World, g: Actor): void {
  const s = w.state, n = g.npc!, st = s.stadium!;
  const t = n.target ? s.actors[n.target] : undefined;
  if (!t || t.heldBy !== g.id) { setMode(w, g, "routine"); return; }
  n.goal && (n.goal.run = false);
  const to = n.escortTo ?? { x: g.x, y: g.y };
  // Nobody wants to watch a long walk: a moment to struggle, a fade to black, and the cut happens
  // while the screen is dark (the view snaps the camera there and fades back in).
  const held = s.tick - (n.escortAt ?? s.tick);
  if (held === Math.round(60 * 1.2)) w.bus.emit({ type: "escort_fade", t: s.tick, who: t.id, intent: n.intent });
  if (held > 60 * 1.6 && Math.hypot(g.x - to.x, g.y - to.y - 0.9) > 0.5) {
    g.x = to.x; g.y = to.y + 0.9; t.x = to.x; t.y = to.y; n.goal = null; n.path = [];
    w.bus.emit({ type: "escort_cut", t: s.tick, who: t.id, intent: n.intent });
  }
  if (!n.goal && Math.hypot(g.x - to.x, g.y - to.y) > 1.5) goTo(g, to.x, to.y);
  follow(w, g);
  g.speed = 2.6;
  if (!n.goal && Math.hypot(g.x - to.x, g.y - to.y) > 1.5) { g.moveX = g.moveY = 0; }
  const arrived = Math.hypot(g.x - to.x, g.y - to.y) < 1.5;
  // Drag him along just behind.
  const bx = g.x - Math.cos(g.facing) * 0.85, by = g.y - Math.sin(g.facing) * 0.85;
  t.x += (bx - t.x) * 0.3; t.y += (by - t.y) * 0.3; t.vx = g.vx; t.vy = g.vy; t.facing = g.facing;
  if (!arrived) return;
  t.heldBy = undefined;
  const intent = n.intent;
  if (intent === "warn") { say(w, g, "Don't let me see you back in there."); n.sus[t.id] = 0.35; calmDown(w, t, 8); }
  else if (intent === "eject") eject(w, g, t);
  else if (intent === "detain") {
    st.detainedUntil = s.tick + 60 * 45;
    if (n.crime >= 3 || st.incidents.some((i) => i.by === t.id && i.severity >= 3 && i.seenBy > 0)) st.policeCalled = true;
    say(w, g, line(w, g, st.policeCalled ? "seat" : "seatSoft"), 4);
    w.bus.emit({ type: "detained", t: s.tick, who: t.id });
  }
  setMode(w, g, "routine");
  // The steward goes back to his post.
  if (g.npc!.post) g.npc!.plan.push({ k: "go", ...g.npc!.post });
}

function resolveNow(w: World, g: Actor, t: Actor): void {
  const s = w.state, st = s.stadium!, n = g.npc!, intent = n.intent;
  // Already being held, and caught at something in the room: he's sat back down and it's ten minutes more.
  if (st.custody && t.id === st.pc && areaAt(t.x, t.y).id === "cabin") {
    t.heldBy = undefined;
    say(w, g, "Sit DOWN. That's another ten minutes on your stay.", 3.5);
    st.custody.until += 60 * 10;
    t.x = SPOTS.cabinBench.x; t.y = SPOTS.cabinBench.y;
    calmDown(w, t, 20);
    setMode(w, g, "routine");
    if (n.post) n.plan.push({ k: "go", ...n.post });
    return;
  }
  // (A word where he's allowed to be: let go on the spot, no fade, no march.)
  const word = intent === "warn" && !trespass(w, t, areaAt(t.x, t.y), g);
  if (!word) w.bus.emit({ type: "escort_fade", t: s.tick, who: t.id, intent });
  t.heldBy = undefined;
  if (intent === "warn") {
    if (!word) {
      const to = warnDestination(w, t);
      t.x = to.x; t.y = to.y; t.seated = false;
      say(w, g, "Don't let me see you back in there.");
    }
    n.sus[t.id] = 0.35;
    calmDown(w, t, 8);
    // (A word settles a small thing: the next copper along doesn't have it out with him all over again.)
    if (word) { const ap = appearance(s, t); st.wanted = st.wanted.filter((wd) => wd.severity > 0.6 || (wd.look !== ap.look && wd.face !== ap.faceId)); }
    if (!word) w.bus.emit({ type: "escort_cut", t: s.tick, who: t.id, intent });
  } else if (intent === "eject") {
    eject(w, g, t);
  } else {
    // Detained. Bad enough and the police take him (the day's over); otherwise he's held in the stewards'
    // cabin, outside the ground, while time passes, anything dodgy taken off him, and let out by the cabin
    // door to find the world moved on. Whichever way it ends he's outside: being held is never a way in.
    if (n.crime >= 3 || st.incidents.some((i) => i.by === t.id && i.severity >= 3 && i.seenBy > 0)) { finishArrest(w, t, "The police collected him from the stewards' cabin."); return; }
    holdInCabin(w, t);
  }
  setMode(w, g, "routine");
  if (n.post) n.plan.push({ k: "go", ...n.post });
}

/** Thrown out: tickets cancelled, anything nasty confiscated, face remembered. */
export function eject(w: World, g: Actor | null, t: Actor): void {
  const s = w.state, st = s.stadium!;
  // Before he's ever been inside, for something minor: walked back to where the coach dropped him,
  // ticket and face intact, and told to behave. Failing outside should change the situation, not end
  // it (the game itself; the tests keep the old, harsher rule).
  if (PACE.calm && !st.admitted && (g?.npc?.crime ?? 0) < 2 && !VENUE.inside(t.x, t.y)) {
    t.x = arrivalSpot().x; t.y = arrivalSpot().y; t.heldBy = undefined; t.seated = false;
    st.detainedUntil = 0; st.warnings = 0;
    if (g) say(w, g, pick(s.rng.world, ["Go on. Back where you came from, and behave.", "Off you go, big man. Sober up.", "Don't let me see you round here again."]));
    calmDown(w, t, 20);
    w.bus.emit({ type: "ejected", t: s.tick, who: t.id, taken: [], soft: true });
    return;
  }
  const taken: string[] = [];
  for (const id of [t.hand, ...t.pockets]) {
    if (!id) continue;
    const it = s.items[id];
    if (it.def === "ticket") { it.void = true; moveItem(s, id, { k: "in", c: st.locker }); taken.push("ticket"); }
    else if (hasProp(it, "weapon") || hasProp(it, "illicit") || hasProp(it, "substance")) { moveItem(s, id, { k: "in", c: st.locker }); taken.push(defOf(it).name.toLowerCase()); }
  }
  t.x = SPOTS.ejectPoint.x; t.y = SPOTS.ejectPoint.y + 1; t.heldBy = undefined; t.seated = false;
  const seenFace = appearance(s, t).faceId;
  if (!st.banned.includes(seenFace)) st.banned.push(seenFace);
  st.warnings = 0;
  st.detainedUntil = 0;
  if (g) say(w, g, line(w, g, "barred"));
  calmDown(w, t, 25);
  w.bus.emit({ type: "ejected", t: s.tick, who: t.id, taken });
}

/** Everyone stops being after him for a while: thrown out is thrown out, not thrown out again. */
export function calmDown(w: World, t: Actor, seconds: number): void {
  const s = w.state, st = s.stadium!;
  st.flags.graceUntil = s.tick + 60 * seconds;
  for (const id in s.actors) {
    const n = s.actors[id].npc;
    if (!n) continue;
    n.sus[t.id] = 0;
    if (n.target === t.id && n.mode !== "escort") { n.target = null; n.mode = "routine"; n.intent = null; n.crime = 0; n.plan = []; }
  }
}

export function finishArrest(w: World, t: Actor, text: string): void {
  const st = w.state.stadium!;
  if (st.ending) return;
  st.ending = { kind: "arrested", title: "Arrested", text };
  w.bus.emit({ type: "arrested", t: w.state.tick, who: t.id });
}

/** The player tries to wriggle free. */
export function struggle(w: World, t: Actor): boolean {
  const g = t.heldBy ? w.state.actors[t.heldBy] : undefined;
  if (!g) return false;
  const s = w.state, st = s.stadium!, n0 = g.npc!;
  // One proper heave a second; frantic tapping does nothing extra.
  if (s.tick - (st.flags.lastStruggle ?? -999) < 50) return false;
  st.flags.lastStruggle = s.tick;
  const coked = t.effects.wired > s.tick;
  let p = 0.1 + (coked ? 0.4 : 0) - (t.effects.drunk > s.tick ? 0.04 : 0);
  p *= Math.pow(coked ? 0.8 : 0.55, n0.grip ?? 0);
  // A second steward close by makes it harder still.
  for (const id in s.actors) { const o = s.actors[id]; if (o !== g && isSecurity(o) && Math.hypot(o.x - t.x, o.y - t.y) < 4) { p *= 0.4; break; } }
  if (!chance(s.rng.world, p)) {
    n0.grip = (n0.grip ?? 0) + 1;
    // (Not at every wriggle: he's hammering the button.)
    if (!PACE.calm || n0.grip % 4 === 1) say(w, g, line(w, g, "struggle"), 1.2);
    w.bus.emit({ type: "struggle_failed", t: s.tick, who: t.id });
    return false;
  }
  t.heldBy = undefined;
  g.downUntil = w.state.tick + 50;
  const n = g.npc!;
  n.crime = Math.max(n.crime, 1); n.sus[t.id] = 2;
  setMode(w, g, "chase");
  say(w, g, "Oi! Come back!");
  w.bus.emit({ type: "broke_free", t: w.state.tick, who: t.id, from: g.id });
  return true;
}

/** Held in the stewards' cabin, outside the ground (the game's detention): a room, not a screen. Anything
 *  dodgy goes in the locker, he's sat on the bench, the custody steward is fetched to his desk (behind the
 *  fade) and another supporter is in with him. He can sit it out, or not. */
function holdInCabin(w: World, t: Actor): void {
  const s = w.state, st = s.stadium!;
  const taken: string[] = [];
  for (const id of [t.hand, ...t.pockets]) {
    if (!id) continue;
    const it = s.items[id];
    if (hasProp(it, "weapon") || hasProp(it, "illicit") || hasProp(it, "substance")) { moveItem(s, id, { k: "in", c: st.locker }); taken.push(defOf(it).name.toLowerCase()); }
  }
  const b = SPOTS.cabinBench, d = SPOTS.cabinDesk;
  t.x = b.x; t.y = b.y; t.facing = Math.atan2(d.y - b.y, d.x - b.x); t.seated = false; t.moveX = t.moveY = 0;
  // What he has on him now, and what's his in the locker: anything else he picks up in here in front of the
  // steward is taken off him again.
  const had = [t.hand, ...t.pockets, ...Object.values(t.worn)].filter((id): id is Id => !!id);
  const mine = Object.values(s.items).filter((i) => i.loc.k === "in" && i.loc.c === st.locker).map((i) => i.id);
  st.custody = { until: s.tick + 60 * 45, taken, had, mine };
  st.detainedUntil = 0; st.policeCalled = false;
  calmDown(w, t, 70);
  const wd = wardenOf(w);
  if (wd?.npc && !wd.heldBy && !wd.hiddenIn) {
    setMode(w, wd, "routine");
    wd.x = d.x; wd.y = d.y; wd.moveX = wd.moveY = 0; wd.npc.goal = null; wd.npc.path = [];
    wd.npc.post = { x: d.x, y: d.y }; wd.npc.face = wd.facing = Math.atan2(b.y - d.y, b.x - d.x); wd.npc.plan = [{ k: "wait", s: 3 }];
    wd.npc.nextBark = st.custody.until; // (his idle chat is for his break: in here he has his own lines)
    if (wd.downUntil <= s.tick) say(w, wd, "Bench. Sit. Your stuff's in that locker, and that's where it's staying.", 4);
  }
  // You're not the only one in today: a supporter who's been in here a while, with opinions.
  const mate = Object.values(s.actors).filter((a) => a.npc?.job === "fan" && a.npc.mode === "routine" && !a.dead && !a.hiddenIn && !a.seated && a.downUntil <= s.tick && !a.npc.duty && !a.npc.need)
    .sort((p, q) => Math.hypot(p.x - t.x, p.y - t.y) - Math.hypot(q.x - t.x, q.y - t.y))[0];
  if (mate?.npc) {
    mate.x = SPOTS.cabinMate.x; mate.y = SPOTS.cabinMate.y; mate.facing = t.facing; mate.npc.group = undefined;
    mate.npc.plan = [{ k: "wait", s: 70 }];
    mate.npc.lines = ["They leave that locker wide open when he's on his radio. Just saying.", "My mate walked out of here once. Just walked. Matey was round the side on the phone.", "Sign his form and he knocks a bit off. Sign it 'M. Mouse' and he doesn't even read it.", "Twenty quid and he goes deaf. Forty and he goes blind."];
    mate.npc.said = 0; mate.npc.nextBark = st.custody.until;
    st.custody.mate = mate.id;
  }
  w.bus.emit({ type: "custody", t: s.tick, who: t.id, until: st.custody.until, taken });
}

/** Just outside the cabin door, facing away from it: where every way out of the cabin leaves him. */
export function cabinOutside(): { x: number; y: number; facing: number } {
  const o = SPOTS.cabinDoor, c = SPOTS.cabinDesk;
  // (Two steps clear of the doorway, so the view counts him as out of the building.)
  return { x: o.x + (o.x < c.x ? -0.6 : 0.6), y: o.y, facing: o.x < c.x ? Math.PI : 0 };
}

/** The custody steward looks the other way (paid, or talked round): the door's his for the walking, and
 *  walking through it isn't a crime. */
export function letOut(w: World, line: string): void {
  const st = w.state.stadium!, c = st.custody;
  if (!c) return;
  c.bribed = true;
  const wd = wardenOf(w);
  if (wd) say(w, wd, line, 4);
  w.bus.emit({ type: "released", t: w.state.tick, who: st.pc });
}

/** Custody's over, however it ended: the other one and the steward go back to what they were doing. */
function endCustody(w: World, pc: Actor, how: "served" | "walked"): void {
  const s = w.state, st = s.stadium!, c = st.custody!;
  st.custody = undefined; st.detainedUntil = 0;
  // The quiet that came with being held ends with it: out of the cabin, he is watched like anyone else
  // (otherwise walking out early would buy a minute nobody could see him: a way in).
  st.flags.graceUntil = Math.min(st.flags.graceUntil ?? 0, s.tick + 60 * 3);
  const mate = c.mate ? s.actors[c.mate] : undefined;
  if (mate?.npc && !mate.dead) mate.npc.plan = [{ k: "wait", s: how === "served" ? 6 : 20 }, { k: "go", ...SPOTS.cabinDoor }, { k: "go", x: SPOTS.ejectPoint.x, y: SPOTS.ejectPoint.y + 4 }];
  const wd = wardenOf(w);
  if (wd?.npc) {
    wd.npc.post = { ...SPOTS.cabinBack }; wd.npc.face = SPOTS.cabinBack.x > SPOTS.cabinDesk.x ? 0 : Math.PI;
    if (wd.npc.mode === "routine") wd.npc.plan = [{ k: "wait", s: how === "served" ? 4 : 2 }];
  }
  w.bus.emit({ type: "custody_end", t: s.tick, who: pc.id, taken: c.taken, escaped: how === "walked", bribed: !!c.bribed });
}

/** (The custody form went in the audit of 5 Dec: paperwork for twelve seconds off.) */
export function installCustody(): void { /* */ }

/** Detention: the police turn up, unless he has slipped away first. */
export function stepDetention(w: World): void {
  const s = w.state, st = s.stadium!, pc = s.actors[st.pc];
  // Out cold in the medical room (the game): time passes, the heat's off, and he comes round to a day that's moved on.
  if (st.recover && pc) {
    if (!st.recover.calmed) { st.recover.calmed = true; calmDown(w, pc, 45); }
    if (s.tick >= st.recover.until) { st.recover = undefined; pc.downUntil = Math.min(pc.downUntil, s.tick); w.bus.emit({ type: "recovered", t: s.tick, who: pc.id }); }
  }
  // Held in the stewards' cabin (the game's detention): let out when the time's up, by the cabin door.
  if (st.custody && pc) {
    const c = st.custody, tick = s.tick, inCabin = (a: Actor) => areaAt(a.x, a.y).id === "cabin";
    const wd = wardenOf(w), up = !!wd?.npc && wd.downUntil <= tick && !wd.hiddenIn && !wd.heldBy, inRoom = up && inCabin(wd!);
    if (!inCabin(pc) && !pc.hiddenIn) {
      // He's out of the door: while the steward's out on a call, or flat on the floor, or paid to look the
      // other way. If he saw him go (and wasn't paid not to), that's a matter of its own.
      const saw = up && !c.bribed && canSee(w, wd!, pc, 16);
      endCustody(w, pc, "walked");
      if (saw) crime(w, pc, "walking out of custody", 2);
      return;
    }
    // A quarter of a minute in, the radio goes and the steward has to step out: half a minute with the
    // cabin (and the locker) to yourself. What you do with it is up to you.
    if (!c.away && tick >= c.until - 60 * 30 && inRoom && wd!.npc!.mode === "routine") {
      c.away = tick;
      say(w, wd!, "Go for Malcolm. ...A what? In the car park? ...Right. YOU. Don't move.", 4);
      wd!.npc!.plan = [{ k: "wait", s: 1.5 }, { k: "go", ...SPOTS.cabinDoor, run: true }, { k: "go", ...SPOTS.cabinCall, run: true }, { k: "wait", s: 12 }, { k: "go", ...SPOTS.cabinDoor }, { k: "go", ...SPOTS.cabinDesk }];
      w.bus.emit({ type: "custody_beat", t: tick, who: pc.id });
    }
    const mate = c.mate ? s.actors[c.mate] : undefined;
    // In front of him, he doesn't let you help yourself: anything new on you goes back where it came from.
    if (tick % 20 === 0 && inRoom && !c.bribed && canSee(w, wd!, pc, 12)) {
      const keep = new Set([...(c.had ?? []), ...(c.mine ?? [])]);
      for (const id of [pc.hand, ...pc.pockets, ...Object.values(pc.worn)]) {
        if (!id || keep.has(id) || !s.items[id]) continue;
        const name = defOf(s.items[id]).name.toLowerCase();
        moveItem(s, id, { k: "ground", x: SPOTS.cabinHook.x, y: SPOTS.cabinHook.y });
        say(w, wd!, `Oi. That ${name}'s not yours. Back where it was.`, 3.5);
        break;
      }
    }
    // The match goes on without you, and you hear about it second-hand, on his radio.
    const m = s.match, goals = m ? m.score[0] + m.score[1] : 0;
    if (c.goals === undefined) c.goals = goals;
    if (goals !== c.goals && up) { const eng = m!.score[0] > (c.eng ?? 0); c.goals = goals; c.eng = m!.score[0]; say(w, wd!, eng ? "GET IN! ...I mean. Sit down. One of yours has scored." : "Oh, you are joking. They've scored. I blame you, personally.", 4); }
    // Him and the steward, and the forms. It doesn't need you.
    else if (tick % (60 * 6) === 0 && inRoom && wd!.npc!.mode === "routine") {
      const TALK: ["c" | "m", string][] = [["m", "I only asked the linesman if he wanted a pie."], ["c", "At his head."], ["m", "It was a gesture."], ["c", "It was a steak and kidney."],
        ["c", "Sign here. And here. And initial that."], ["m", "I've signed that one."], ["c", "That was the form to request this form."],
        ["m", "Can we have the match on?"], ["c", "Telly's broke. I'll tell you if anything happens."], ["c", "...Nothing's happened."],
        ["m", "What's the big lad in for?"], ["c", "Where do I start."]];
      for (let k = 0; k < TALK.length && (c.said ?? 0) + k < TALK.length; k++) {
        const [who, line] = TALK[(c.said ?? 0) + k], sp = who === "c" ? wd : mate;
        if (!sp?.npc || sp.npc.bubble || sp.downUntil > tick || !inCabin(sp)) continue;
        say(w, sp, line, 3.6); c.said = (c.said ?? 0) + k + 1; break;
      }
    }
    // A property dispute: with the steward out of the room, the other one helps himself to something of yours.
    if (c.away && !c.nicked && tick - c.away > 60 * 9 && !inRoom && mate?.npc && mate.downUntil <= tick && inCabin(mate)) {
      c.nicked = true;
      const mine = Object.values(s.items).find((i) => i.loc.k === "in" && i.loc.c === st.locker);
      if (mine) {
        moveItem(s, mine.id, { k: "pocket", a: mate.id }); mine.stolenFrom = pc.id;
        say(w, mate, `That ${defOf(mine).name.toLowerCase()}'s mine, as it happens. Finders keepers.`, 4);
        w.bus.emit({ type: "custody_dispute", t: tick, who: mate.id, item: mine.id });
      } else say(w, mate, "Nothing in that locker worth having. I've looked.", 3.5);
    }
    if (tick >= c.until) {
      const o = cabinOutside();
      pc.x = o.x; pc.y = o.y; pc.facing = o.facing; pc.moveX = pc.moveY = 0;
      if (inRoom) say(w, wd!, "Go on. Hop it. And behave.", 3);
      // Time served: what he was held for is dealt with, and his description stops going round (a face
      // known from before is still known).
      for (const wd0 of st.wanted) if (wd0.what !== "being a known troublemaker") wd0.until = Math.min(wd0.until, tick);
      endCustody(w, pc, "served");
    }
    return;
  }
  if (!st.detainedUntil || !pc || st.ending) return;
  const inOffice = areaAt(pc.x, pc.y).id === "security";
  if (!inOffice) { st.detainedUntil = 0; st.policeCalled = false; return; } // escaped
  if (s.tick < st.detainedUntil) return;
  if (st.policeCalled) return finishArrest(w, pc, "The police collected him from the security office.");
  const chief = Object.values(s.actors).find((a) => a.npc?.job === "chief");
  eject(w, chief ?? null, pc);
}



/** He's changed his clothes. Anyone after him who couldn't see him do it has lost him: they're
 *  looking for the old outfit now (Hitman's rule: a disguise change out of sight breaks the chase;
 *  one done in front of them doesn't). Seen doing it, the new look goes round too. */
export function changedClothes(w: World, pc: Actor): void {
  const s = w.state, st = s.stadium!, tick = s.tick;
  const after = Object.values(s.actors).filter((a) => isSecurity(a) && a.npc!.target === pc.id && a.downUntil <= tick && a.npc!.mode !== "escort");
  if (!after.length || pc.heldBy) return;
  const saw = after.filter((a) => canSee(w, a, pc, 20));
  if (saw.length) {
    const ap = appearance(s, pc);
    // Seen doing it: the description goes round with the new look, and the new face if he's put one on.
    for (const wd of st.wanted) if (wd.until > tick) { wd.look = ap.look; if (wd.face) wd.face = ap.faceId; }
    say(w, saw[0], "Getting changed won't help you, sunshine.");
    return;
  }
  for (const a of after) { const n = a.npc!; n.sus[pc.id] = 0.3; n.crime = 0; n.mode = "routine"; n.target = null; n.intent = null; n.goal = null; n.path = []; n.plan = []; say(w, a, pick(s.rng.world, ["Where's he gone?", "Lost him.", "He was right here."])); }
  st.flags.evadeUntil = 0;
  st.flags.cautionUntil = tick + 60 * 20;
  w.bus.emit({ type: "evaded", t: tick, disguise: true });
}

// ---------- Heat ----------
/** How hot it is for him, MGS/GTA style. flags.heatMode: 0 clear, 1 noticed, 2 caution, 3 evasion,
 *  4 alert. flags.heat: 0 to 5 stars. While they're after him and none of them can see him, a countdown
 *  (flags.evadeUntil) runs; stay out of sight until it's done and they give up. */
export function stepHeat(w: World): void {
  const s = w.state, st = s.stadium!, tick = s.tick, pc = s.actors[st.pc];
  if (!pc) return;
  const after = Object.values(s.actors).filter((a) => isSecurity(a) && a.npc!.target === pc.id && a.downUntil <= tick);
  const hunting = after.filter((a) => ["approach", "chase", "search"].includes(a.npc!.mode) && a.npc!.crime >= 1);
  const holding = after.some((a) => a.npc!.mode === "escort") || !!pc.heldBy || !!st.detainedUntil;
  // Hysteresis: getting spotted is instant, but once they've got eyes on him it takes a second and a
  // half fully out of sight to drop to evasion. Without it, cover that blinks the line of sight on and
  // off (the hotel lobby's sofas and luggage) flickers alert/evasion and keeps restarting the countdown.
  const grace = st.flags.heatMode === 4 ? 90 : 20;
  const seen = hunting.some((a) => a.npc!.mode !== "search" && a.npc!.lastSeen && tick - a.npc!.lastSeen.t < grace);
  const worst = Math.max(0, ...after.map((a) => a.npc!.crime));
  const police = after.some((a) => a.npc!.job === "police" && a.npc!.mode !== "routine") || worst >= 3;
  let mode = 0;
  if (holding) { mode = 4; st.flags.evadeUntil = 0; st.flags.evadeLeft = 0; }
  else if (hunting.length && seen) {
    // Glimpsed again mid-evasion: remember what was left on the clock. A glimpse shouldn't hand them
    // the full countdown again; a proper sighting (five seconds and more) does.
    if (st.flags.heatMode !== 4) { st.flags.alertSince = tick; if ((st.flags.evadeUntil ?? 0) > tick) st.flags.evadeLeft = st.flags.evadeUntil! - tick; }
    if (tick - (st.flags.alertSince ?? tick) > 60 * 5) st.flags.evadeLeft = 0;
    mode = 4; st.flags.evadeUntil = 0;
  }
  else if (hunting.length) {
    // Out of sight: they've got this long to find him.
    if (!st.flags.evadeUntil) {
      const full = 60 * (10 + 3 * Math.min(4, worst)), left = st.flags.evadeLeft ?? 0;
      st.flags.evadeUntil = tick + (left ? Math.min(full, Math.max(60 * 6, left + 60 * 3)) : full);
      st.flags.evadeLeft = 0;
      w.bus.emit({ type: "evasion", t: tick });
    }
    mode = 3;
    for (const a of hunting) {
      const n = a.npc!;
      // The ones still running to where they last saw him carry on; then they comb the area.
      if (n.mode === "search") n.modeUntil = Math.max(n.modeUntil, st.flags.evadeUntil);
    }
    if (tick >= st.flags.evadeUntil) {
      for (const a of hunting) { const n = a.npc!; n.sus[pc.id] = 0.3; n.crime = 0; say(w, a, "Lost him."); n.mode = "routine"; n.target = null; n.intent = null; n.goal = null; n.path = []; n.plan = []; }
      // His description fades, too: they're not sure it was him any more.
      for (const wd of st.wanted) { wd.severity *= 0.5; wd.until = Math.min(wd.until, tick + 60 * 45); }
      st.flags.evadeUntil = 0;
      st.flags.cautionUntil = tick + 60 * 30;
      w.bus.emit({ type: "evaded", t: tick });
      mode = 2;
    }
  } else {
    st.flags.evadeUntil = 0; st.flags.evadeLeft = 0;
    if ((st.flags.cautionUntil ?? 0) > tick) mode = 2;
    else if (after.some((a) => a.npc!.mode !== "routine")) mode = 1;
  }
  // Stars go with what they've seen you do (GTA's rule): a pickpocket is one star however hard they
  // chase you; a punch is two; something serious is three; a killing four; armed police five. The
  // police joining in, or a spree (four crimes seen in two minutes), adds one, never past four.
  const spree = st.incidents.filter((i) => i.by === pc.id && i.seenBy > 0 && tick - i.t < 60 * 120).length >= 4;
  const sev = Math.max(1, Math.min(4, worst));
  let heat = mode >= 3 ? sev + ((police && sev >= 2) || spree ? 1 : 0) : mode === 2 ? 1 : mode;
  heat = Math.min(4, heat);
  if (st.flags.armedAt && (mode >= 3 || s.tick - st.flags.armedAt < 60 * 120)) heat = 5;
  if (mode !== st.flags.heatMode) w.bus.emit({ type: "heat", t: tick, mode, was: st.flags.heatMode ?? 0 });
  st.flags.heatMode = mode;
  st.flags.heat = Math.min(5, heat);
}

/** Chasing someone onto (or off) a roof. True if it took over this step. */
function roofChase(w: World, g: Actor, t: Actor, visible: boolean): boolean {
  const n = g.npc!, tick = w.state.tick;
  if (g.roof) {
    if (t.roof && t.roofId === g.roofId) {
      const dx = t.x - g.x, dy = t.y - g.y, d = Math.hypot(dx, dy) || 1;
      g.speed = 4.2; g.moveX = dx / d; g.moveY = dy / d;
      if (d < 1.15 && visible) {
        // Collared on the roof: both of you back down the ladder, then he walks you off.
        const r = roofOf(g)!, l = r.ladders[0];
        g.roof = t.roof = false; g.roofId = t.roofId = undefined;
        t.x = l.bx; t.y = l.by; g.x = l.bx + 0.6; g.y = l.by + 0.3;
        apprehend(w, g, t);
      }
      return true;
    }
    // He's gone: back down the ladder.
    const r = roofOf(g);
    const l = r?.ladders[0];
    if (!r || !l) { g.roof = false; g.roofId = undefined; return false; }
    if (t === g) { /* nobody to chase: just go down */ }
    if (Math.hypot(g.x - l.tx, g.y - l.ty) < 1.2) { climb(w, g, false, r, l); return true; }
    const dx = l.tx - g.x, dy = l.ty - g.y, d = Math.hypot(dx, dy) || 1;
    g.speed = 4.2; g.moveX = dx / d; g.moveY = dy / d;
    return true;
  }
  if (!t.roof) return false;
  const r = roofs().find((x) => x.id === t.roofId);
  if (!r) return false;
  const l = r.ladders.reduce((b, x) => (Math.hypot(x.bx - g.x, x.by - g.y) < Math.hypot(b.bx - g.x, b.by - g.y) ? x : b));
  const d = Math.hypot(l.bx - g.x, l.by - g.y);
  if (d > 1.5) {
    if (!n.goal || tick % 30 === 0) goTo(g, l.bx, l.by, true);
    follow(w, g);
    n.roofWait = 0;
    return true;
  }
  g.moveX = g.moveY = 0;
  g.facing = Math.atan2(t.y - g.y, t.x - g.x);
  // A few seconds at the bottom ("Come down, you idiot!"), then up he comes.
  if (!n.roofWait) { n.roofWait = tick + 60 * 4; say(w, g, "Come down from there, you idiot!", 2.5); }
  if (tick >= n.roofWait && ladderNear(g)) { n.roofWait = 0; climb(w, g, true, r, l); }
  return true;
}
