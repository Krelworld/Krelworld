// What a disguise says Grozz is, and what that gets him. One table, and everything that judges a uniform
// reads it: the areas' role lists (layout.ts builds them from here), the HUD's "you shouldn't be here"
// (context.ts), the gates (npc.ts mayPass), security's eye (security.ts trespass), the staff door's
// doorman, rulings and arrests (rules.ts, police.ts), the pitch (rules.ts, kickoff.ts) and the wardrobe.
//
// A uniform says WHAT you are; a face says WHO you are. A uniform is neither worthless nor invincible:
//  - misconduct seen in it blows it for four minutes (coverBlown), for every uniform that can be blown;
//  - its own kind, close up, know their colleagues' faces (seesThrough), unless the face he has on is one
//    of theirs. Gate staff look at the clothes, not the face.
// A worn face (knife.ts) also takes Grozz's own face off him: descriptions and bans go by appearance().faceId,
// which is the dead man's, so they no longer fit. Nobody bats an eyelid at the face itself in the game
// build (DEADPAN, identity.ts).
//
// The design bible (section 8) is the spec: steward, normal entrances and staff areas, not the pitch;
// police, broader authority; Lenny the Lion, almost everywhere including the pitch; referee, authority over
// the match; footballer, either side. Where it is silent the rules are what the game already did.
//
// This file imports nothing from layout.ts at run time: layout.ts reads the table while it builds its areas.
import { appearance, type Appearance } from "../core/identity";
import { defOf } from "../core/items";
import type { Access, Actor, Item, Role } from "../core/types";
import type { World } from "../core/world";

/** The gates in the walls. "turnstile" stands for all three turnstiles. */
export type Gate = "turnstile" | "staffdoor" | "playersdoor" | "servicegate" | "officedoor";
/** Things a role lets him do: flash it at a turnstile, arrest, referee, play. */
export type Power = "colleague" | "arrest" | "rule" | "play";
/** On the playing surface: plays in the match, referees it, is put up with, or is a pitch invader. */
export type OnPitch = "plays" | "rules" | "tolerated" | "invader";

export interface RoleRule {
  name: string;
  /** What makes him look it (the wardrobe item), if anything in the game does. */
  wear: string | null;
  /** Areas behind the turnstiles that are not stands or concourses (staff, restricted, pitch), by area id,
   *  where this role belongs. Public areas are everyone's. */
  areas: string[];
  /** In the stands and concourses with no ticket: the clothes are the ticket. (Nobody can see a ticket in a
   *  pocket, so nobody is out of place there; this is whether he is entitled to be.) */
  ticketless: boolean;
  pitch: OnPitch;
  /** Gates it opens for Grozz dressed as it, and how. An empty string: it opens, but it is not worth a line. */
  gates: Partial<Record<Gate, string>>;
  /** Gates real staff of this role walk through (their passes and keys). */
  keys: Gate[];
  /** Standing: 0 the public, 1 staff, 2 the police, 3 a match official. Orders go down the ranks (social.ts);
   *  the wardrobe item lends this much authority (items.ts). */
  rank: number;
  powers: Power[];
  /** What it gives, who sees through it, what blows it: said once here, for the reader and the wardrobe. */
  authority: string;
  seenThrough: string;
  blown: string;
  /** Misconduct seen in it blows it for a while. */
  blowable: boolean;
  /** Its own kind know each other's faces close up (acted on by security: see seesThrough). */
  colleagues: boolean;
  /** The wardrobe: who to watch for, how much he stands out (1 to 5), the one line about it. */
  watched: string[];
  sus: number;
  perk: string;
}

const ALL_KEYS: Gate[] = ["turnstile", "staffdoor", "playersdoor", "servicegate", "officedoor"];
const BACK_KEYS: Gate[] = ["staffdoor", "playersdoor", "servicegate", "officedoor"];
const MISBEHAVE = "Kick off in it where anyone can see and it's blown: for four minutes it covers nothing.";

export const ROLES: Record<Role, RoleRule> = {
  steward: {
    name: "Steward", wear: "hivis",
    // Not the pitch; not the tunnel, the kit room, the dressing rooms, the officials' room or the security office.
    areas: ["verge", "medical", "backcorr", "players", "kitchen", "loading", "staffway", "cabin", "hotel"],
    ticketless: true, pitch: "invader",
    gates: { turnstile: "Turnstiles: flash the vest", staffdoor: "The staff door: the doorman waves you in", officedoor: "" },
    keys: ALL_KEYS, rank: 1, powers: ["colleague"],
    authority: "Move the public along; flash the vest at a turnstile and you're one of theirs.",
    seenThrough: "Other stewards close up behind the scenes: they know every face, unless it's a steward's face you've got on. Not the ones on the gates.",
    blown: MISBEHAVE, blowable: true, colleagues: true,
    watched: ["Stewards close up, behind the scenes", "Anyone, if you kick off in it"], sus: 2,
    perk: "Not the pitch, not the tunnel, the changing rooms or the security office. Misbehave in it and it's blown.",
  },
  police: {
    name: "Police", wear: "police_uniform",
    // Broader than a steward: everywhere off the pitch but the dressing rooms and the officials' room.
    areas: ["verge", "tunnel", "kitroom", "medical", "backcorr", "players", "kitchen", "security", "loading", "staffway", "cabin", "hotel"],
    ticketless: true, pitch: "invader",
    gates: { turnstile: "Turnstiles: flash the uniform", staffdoor: "The staff door: the doorman waves you in", officedoor: "The security office" },
    keys: ALL_KEYS, rank: 2, powers: ["arrest", "colleague"],
    authority: "Arrest anyone; send a steward off to see the chief; move the public along. People do as they're told.",
    seenThrough: "A real copper who sees you arrest someone, unless you've a copper's face on.",
    blown: MISBEHAVE, blowable: true, colleagues: false,
    watched: ["Real coppers", "Anyone, if you kick off in it"], sus: 3,
    perk: "Arrest anyone you like; stewards go where they're sent. A real officer will ask which station you're from.",
  },
  mascot: {
    name: "Lenny the Lion", wear: "mascot_suit",
    // Almost everywhere: not the officials' room, the security office or the stewards' cabin. The dressing rooms
    // too (owner, 3 Dec: dressed as the lion he was arrested; a mascot pops in for the photos).
    areas: ["verge", "pitch", "tunnel", "kitroom", "medical", "backcorr", "players", "dress_home", "dress_away", "kitchen", "loading", "staffway", "hotel"],
    ticketless: true, pitch: "tolerated",
    gates: { staffdoor: "The staff door: \"Afternoon, Lenny\"" },
    keys: [], rank: 1, powers: [],
    authority: "Move the public along. On the pitch nobody stops a lion.",
    seenThrough: "Nobody: your face is a lion's. Turnstile stewards want the head off.",
    blown: MISBEHAVE, blowable: true, colleagues: false,
    watched: ["Nobody: it's a lion", "Anyone, if you kick off in it"], sus: 2,
    perk: "Almost everywhere, the pitch and the dressing rooms included. Not the officials' room or the security office. Kids want a hug.",
  },
  referee: {
    name: "Referee", wear: "ref_kit",
    areas: ["verge", "pitch", "tunnel", "players", "ref_room"],
    ticketless: true, pitch: "rules",
    gates: {}, keys: [], rank: 3, powers: ["rule"],
    authority: "Rulings on the pitch: a penalty, a red card, a goal given or taken away, full time. Stewards and coppers do as they're told.",
    seenThrough: "The real referee, if he's on the pitch with you. Wearing his face, only the fourth official, close up.",
    blown: "Two referees: the real one objects, or a third ruling, and the stewards come for you.", blowable: false, colleagues: false,
    watched: ["The real referee", "The fourth official"], sus: 3,
    perk: "Blow the whistle and they listen. For a while. Without a whistle, nobody does.",
  },
  footballer: {
    name: "Footballer", wear: "kit_eng",
    areas: ["verge", "pitch", "tunnel", "kitroom", "backcorr", "players", "dress_home", "dress_away", "hotel"],
    ticketless: false, pitch: "plays",
    gates: {}, keys: [], rank: 0, powers: ["play"],
    authority: "Either side: on the pitch you're in the team whose kit you've got on. At the wheel of the team bus the service gate opens.",
    seenThrough: "The referee, counting heads: sooner or later he gets to twelve.",
    blown: "Twelve men: he stops play, any goal you just scored comes off, and the stewards come.", blowable: false, colleagues: false,
    watched: ["The referee, counting heads", "Your team-mates"], sus: 3,
    perk: "From a distance, you're one of the lads. Up close, you're very fat.",
  },
  catering: {
    name: "Catering", wear: "chef_whites",
    areas: ["kitroom", "backcorr", "players", "kitchen", "loading", "staffway", "hotel"],
    ticketless: true, pitch: "invader",
    gates: { staffdoor: "The staff door: \"Morning, chef\"" },
    keys: ALL_KEYS, rank: 1, powers: [],
    authority: "Move the public along.",
    seenThrough: "Stewards, anywhere a chef has no business being.",
    blown: MISBEHAVE, blowable: true, colleagues: false,
    watched: ["Stewards, anywhere chefs don't go"], sus: 2,
    perk: "Nobody looks twice at a chef. Nobody looks once.",
  },
  cleaner: {
    name: "Cleaner", wear: "overalls",
    areas: ["backcorr", "players", "kitchen", "loading", "staffway"],
    ticketless: true, pitch: "invader",
    gates: { staffdoor: "The staff door: \"In you go, love\"" },
    keys: ALL_KEYS, rank: 1, powers: [],
    authority: "Move the public along.",
    seenThrough: "Stewards, anywhere a cleaner has no business being.",
    blown: MISBEHAVE, blowable: true, colleagues: false,
    watched: ["Stewards, anywhere cleaners don't go"], sus: 1,
    perk: "The best disguise in the building: nobody sees cleaners.",
  },
  medic: {
    name: "Medic", wear: null,
    areas: ["verge", "tunnel", "kitroom", "medical", "backcorr", "players", "dress_home", "dress_away", "staffway"],
    ticketless: true, pitch: "invader",
    gates: {}, keys: BACK_KEYS, rank: 1, powers: [],
    authority: "Move the public along.",
    seenThrough: "Stewards, anywhere a medic has no business being.",
    blown: MISBEHAVE, blowable: true, colleagues: false,
    watched: ["Stewards, anywhere medics don't go"], sus: 2,
    perk: "Nobody stops a man running to an injury.",
  },
  broadcaster: {
    name: "Broadcaster", wear: null,
    areas: ["verge"],
    ticketless: false, pitch: "invader",
    gates: {}, keys: [], rank: 0, powers: [],
    authority: "Nothing: the press pass is what gets the telly through a turnstile.",
    seenThrough: "Stewards, anywhere but pitchside.",
    blown: MISBEHAVE, blowable: true, colleagues: false,
    watched: ["Stewards, anywhere but pitchside"], sus: 2,
    perk: "Pitchside with a camera.",
  },
  vip: {
    name: "VIP", wear: null,
    areas: [], ticketless: false, pitch: "invader",
    gates: {}, keys: [], rank: 0, powers: [],
    authority: "Nothing yet.", seenThrough: "Stewards, anywhere off the public side.", blown: "", blowable: false, colleagues: false,
    watched: ["Stewards who've seen your face before"], sus: 1, perk: "",
  },
  fan: {
    name: "Fan", wear: "shirt_eng",
    areas: [], ticketless: false, pitch: "invader",
    gates: {}, keys: [], rank: 0, powers: [],
    authority: "Nothing. A ticket gets you through a turnstile.", seenThrough: "Stewards, anywhere off the public side.", blown: "", blowable: false, colleagues: false,
    watched: ["Stewards who've seen your face before"], sus: 1, perk: "",
  },
  none: {
    name: "Just Grozz", wear: null,
    areas: [], ticketless: false, pitch: "invader",
    gates: {}, keys: [], rank: 0, powers: [],
    authority: "Nothing. A ticket gets you through a turnstile.", seenThrough: "Stewards, anywhere off the public side.", blown: "", blowable: false, colleagues: false,
    watched: ["Stewards who've seen your face before"], sus: 1, perk: "Just Grozz. God help us.",
  },
};

/** The woman (the dress or the long blonde wig): not a Role, the dress reads as a fan. What it already does
 *  (drag.ts, scenarios.ts, rules.ts): blokes leer and one gets handsy, and flattening him is self-defence;
 *  Lonely Len gives a lady in a wig his spare ticket; the stag do take you for Robbo and hand over the kitty;
 *  held by the chief, he's a patronising arse and a sob story works the same. */
export const DRESS = {
  name: "Woman",
  watched: "Blokes with a drink in them",
  perk: "Nobody looks at your face in a dress. The referee likes a big girl: chat him up by the tunnel and he takes you to his room. Blokes leer, one gets handsy: flatten him and nobody calls it assault. Lonely Len has a spare ticket for a lady in a wig; the stag do think you're Robbo.",
};

/** The face mask: a uniform says what you are, a face says who you are. */
export const FACE = {
  name: "Somebody's face",
  gives: "Descriptions and bans that go by Grozz's face don't fit him. In a uniform, its own kind take him for one of theirs if the face is one of theirs.",
  grisly: "Somebody else's face. Up close, people notice.",
};

/** Dressed as a woman: the frock, or the long blonde wig. */
export function inDrag(w: World, a: Actor): boolean {
  const s = w.state, outer = a.worn.outer ? s.items[a.worn.outer]?.def : undefined, head = a.worn.head ? s.items[a.worn.head]?.def : undefined;
  return outer === "dress" || head === "long_wig";
}

// ---------------------------------------------------------------- reading the table

export const ruleOf = (role: Role): RoleRule => ROLES[role] ?? ROLES.none;
export const can = (role: Role, p: Power): boolean => ruleOf(role).powers.includes(p);
export const belongsIn = (role: Role, areaId: string): boolean => ruleOf(role).areas.includes(areaId);
/** The roles that belong in an area (layout.ts: each staff, restricted or pitch area's `roles`). */
export const rolesIn = (areaId: string): Role[] => (Object.keys(ROLES) as Role[]).filter((r) => ROLES[r].areas.includes(areaId));
/** Does dressing as this role open this gate (in the wall's own name: turnstile1 is a turnstile)? */
export const opens = (role: Role, gate: string): boolean => gateKey(gate) in ruleOf(role).gates;
/** Do real staff of this role walk through this gate? */
export const hasKey = (role: Role, gate: string): boolean => ruleOf(role).keys.includes(gateKey(gate));
const gateKey = (gate: string): Gate => (gate.startsWith("turnstile") ? "turnstile" : gate) as Gate;
/** On the pitch without a reason to be: play stops for him, the crowd notices, kick-off waits. */
export const invades = (role: Role): boolean => ruleOf(role).pitch === "invader";

/** How bad it is to be found where you don't belong: the pitch worst, then pitchside, the restricted rooms,
 *  the staff areas. */
export function offLimits(area: { id: string; access: Access; pitch?: boolean }): number {
  if (area.pitch) return area.id === "pitch" ? 3 : 1.2;
  return area.access === "restricted" ? 1 : area.access === "staff" ? 0.7 : 0.4;
}

const blownKey = (role: Role) => (role === "steward" ? "vestBlown" : `blown_${role}`);
/** Seen misbehaving in this uniform lately: they know he's not one of theirs. */
export function coverBlown(w: World, t: Actor, ap: Appearance = appearance(w.state, t)): boolean {
  return ruleOf(ap.role).blowable && (w.state.stadium?.flags[blownKey(ap.role)] ?? 0) > w.state.tick;
}
/** Misconduct in a uniform: it's blown for four minutes. */
export function blowCover(w: World, t: Actor): void {
  const ap = appearance(w.state, t), st = w.state.stadium;
  if (st && ruleOf(ap.role).blowable) st.flags[blownKey(ap.role)] = w.state.tick + 60 * 240;
}

/** How close a colleague has to be to know a face. */
export const KNOWS_FACES_AT = 2.5;
/** Gate staff look at the clothes and wave you on; they don't study faces. */
const GATE_JOBS = new Set(["turnstile", "doorguard", "gateguard"]);

/** Is this the face of a real one of these (a steward's face for a steward)? */
export function faceOfOne(w: World, faceId: string, role: Role): boolean {
  const o = w.state.actors[faceId];
  if (!o) return false;
  if (role === "referee") return !!o.off;
  if (role === "footballer") return !!o.fb;
  return o.npc?.role === role && o.npc.job !== "player";
}

/** Does this person, close up, know Grozz isn't one of theirs? Only his own kind, close enough to see his
 *  face, and not if the face he has on is one of theirs. */
export function seesThrough(w: World, viewer: Actor, t: Actor, ap: Appearance = appearance(w.state, t)): boolean {
  const n = viewer.npc;
  if (!ruleOf(ap.role).colleagues || !n || n.role !== ap.role || GATE_JOBS.has(n.job) || ap.faceHidden) return false;
  if (Math.hypot(viewer.x - t.x, viewer.y - t.y) > KNOWS_FACES_AT) return false;
  return !faceOfOne(w, ap.faceId, ap.role);
}

/** Security's judgement of someone standing here: 0 he belongs (or nobody can tell), else how bad it is.
 *  The stands, concourses and the street are 0 (nobody can see a ticket in a pocket). Elsewhere it's the
 *  table, unless the uniform is blown or this onlooker sees through it. */
/** On the referee's arm while he's off with her (lure.ts), within reach of him: his guest, not a trespasser. */
export function escorted(w: World, t: Actor): boolean {
  const s = w.state, st = s.stadium, l = st?.lure;
  if (!st || !l || t.id !== st.pc || l.phase === "done" || l.until <= s.tick) return false;
  const ref = s.actors[l.ref];
  return !!ref && !ref.dead && ref.downUntil <= s.tick && Math.hypot(ref.x - t.x, ref.y - t.y) < 12; // (the man on the door saw them go through together)
}

export function outOfPlace(w: World, t: Actor, area: { id: string; access: Access; pitch?: boolean }, viewer?: Actor): number {
  if (area.access === "ticket" || area.access === "public") return 0;
  // (On the referee's arm, in his part of the ground: his guest. lure.ts.)
  if (escorted(w, t)) return 0;
  // (The story's last job is a hand-over across the hoarding: a step onto the grass beside it is the job, not a
  // trespass. On the pitch itself he is still a man on the pitch. jobs.ts.)
  if (area.id === "verge" && t.id === w.state.stadium?.pc && w.state.stadium.jobs?.id === "arm") return 0;
  const ap = appearance(w.state, t);
  if (!belongsIn(ap.role, area.id) || coverBlown(w, t, ap) || (viewer && seesThrough(w, viewer, t, ap))) return offLimits(area);
  return 0;
}

// ---------------------------------------------------------------- the wardrobe

const PLACES: [string, string][] = [
  ["pitch", "The pitch"], ["verge", "Pitchside"], ["tunnel", "The tunnel"], ["dress_home", "The dressing rooms"], ["dress_away", "The dressing rooms"],
  ["ref_room", "The officials' room"], ["security", "The security office"], ["kitroom", "The kit room"], ["kitchen", "The kitchen"],
  ["medical", "The medical room"], ["players", "The corridors behind the stand"], ["backcorr", "The corridors behind the stand"],
  ["staffway", "The corridors behind the stand"], ["loading", "The loading bay"], ["hotel", "The team hotel"], ["cabin", "The stewards' cabin"],
];
const MAX_OPENS = 6;

export interface OutfitSummary { look: string; opens: string[]; watched: string[]; sus: number; perk: string }

/** What the outfit says about him, for the wardrobe: what it gets him into (from the table's areas and gates),
 *  who sees through it, how much he stands out, and the one line about it. */
export function outfitSummary(w: World, pc: Actor): OutfitSummary {
  const s = w.state, ap = appearance(s, pc), rule = ruleOf(ap.role);
  const worn = Object.values(pc.worn).filter((x): x is string => !!x).map((id) => s.items[id]).filter((it): it is Item => !!it);
  if (pc.naked && !pc.worn.outer && !pc.worn.inner) return { look: "Nothing. Not a stitch.", opens: ["The pitch, if you're quick"], watched: ["Everybody", "Every steward", "Every phone camera"], sus: 5, perk: "A very small black bar. Indecent exposure if a steward sees it. Run on the pitch and they stop the match." };
  const look = worn.length ? worn.map((it) => it.label ?? defOf(it).name).join(" · ") : "Jeans and the belly";
  const home = s.match?.teams[0].short;
  const opens: string[] = [];
  if (rule.ticketless) opens.push("The stands, no ticket");
  else if (ap.role === "fan" && ap.team) opens.push(ap.team === home ? "The home end, with a ticket" : "The away end, with a ticket");
  else opens.push("The street", "The stands, with a ticket");
  for (const g of Object.values(rule.gates)) if (g) opens.push(g);
  for (const [id, label] of PLACES) if (rule.areas.includes(id) && !opens.includes(label)) opens.push(label);
  if (opens.length > MAX_OPENS) opens.splice(MAX_OPENS - 1, opens.length, `And ${opens.length - MAX_OPENS + 1} more places`);
  const watched = ap.role === "fan" && ap.team && ap.team !== home ? ["Every England fan you walk past"] : [...rule.watched];
  let sus = rule.sus, perk = rule.perk;
  if (inDrag(w, pc)) { perk = DRESS.perk; watched.push(DRESS.watched); }
  if (coverBlown(w, pc, ap)) { sus += 2; watched.unshift("Everyone: it's blown"); perk = `Blown. ${rule.blown}`; }
  if (ap.faceHidden) { sus += 1; watched.push("Turnstile stewards (masks off, please)"); perk = (perk ? perk + " " : "") + "Face hidden: the cameras can't see you."; }
  else if (ap.faceCover >= 0.5) perk = (perk ? perk + " " : "") + "Half your face covered: enough to fool a camera.";
  if (ap.sinister) { sus += 1; perk = "A balaclava. Subtle."; }
  const face = pc.worn.face ? s.items[pc.worn.face] : undefined;
  if (face?.def === "face" && ap.faceId !== pc.faceId) {
    const who = s.actors[ap.faceId], name = who?.name ?? "somebody else";
    if (ap.grisly) { sus = 5; perk = FACE.grisly; }
    else {
      const theirs = rule.colleagues && faceOfOne(w, ap.faceId, ap.role);
      perk = `You're ${name} now: descriptions and bans that go by your face don't fit you.${theirs ? ` Other ${rule.name.toLowerCase()}s take you for one of theirs.` : ""}`;
      if (theirs) { const i = watched.indexOf(rule.watched[0]); if (i >= 0) watched.splice(i, 1); }
    }
  } else if (ap.grisly) { sus = 5; perk = FACE.grisly; }
  return { look, opens, watched, sus: Math.max(1, Math.min(5, sus)), perk };
}
