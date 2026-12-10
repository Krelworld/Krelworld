// The commentary booth (WP6). Two voices, authored and pre-recorded: A, the relentlessly professional
// ex-pro, and B, who starts as a summariser and loses his grip (or hides in corporate language) as the
// afternoon gets stranger. This file decides what is said and when; it makes no sound itself (the view
// plays the clip it is handed, and a test hands it a clock), and it never changes the match.
//
// The rules it keeps:
//  - One voice at a time. A line starts only when the last has finished and a breath has passed.
//  - Priorities: the director's ranks (present.ts). The highest-ranked waiting line goes first.
//  - Interruption: a big payoff, a goal or a ruling cuts across anything less; a reply is abandoned if
//    something more important is waiting.
//  - Expiry: a line that could not start in time is dropped. Nobody describes a save twenty seconds late.
//  - No repeats: no recording is used twice in a match, and the ones heard least recently in earlier
//    matches are preferred (the view keeps that list on the phone).
//  - Restraint: routine events are only called some of the time, and never straight after another line.
import type { GameEvent } from "../core/bus";
import { rnd, seedRng, type RngState } from "../core/rng";
import type { World } from "../core/world";
import { obvious, present, refGone, type Cue, type Rank } from "./present";
import { playing } from "./util";

export interface Utter { clip: string; who: "A" | "B"; text: string }
export interface Exchange { id: string; key: string; tier: number; utts: Utter[] }
export interface Bank { lines: Record<string, Exchange[]>; tags: Record<string, Utter> }
export interface Said extends Utter { key: string; rank: Rank; dur: number; at: number; first: boolean }
export interface BoothIO {
  /** Start this recording now (nothing else is playing). */
  say(u: Said): void;
  /** Stop whatever is playing, at once. */
  cut(): void;
  /** These will be wanted in a moment: fetch them. */
  prepare?(clips: string[]): void;
  /** Can this one start without a wait? */
  ready?(clip: string): boolean;
}

/** The name of a recording: from who says it and what is said, so editing a line makes a new recording
 *  and nothing else moves. (FNV-1a; `tools/commentary.py` works it out the same way.) */
export function clipId(who: string, text: string): string {
  let h = 0x811c9dc5;
  const s = `${who}:${text}`;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return `cm_${h.toString(36)}`;
}
const utter = (s: string): Utter => {
  const m = /^\s*([AB]):\s*(.+?)\s*$/.exec(s);
  if (!m) throw new Error(`commentary: not "A: ..." or "B: ...": ${s}`);
  return { who: m[1] as "A" | "B", text: m[2], clip: clipId(m[1], m[2]) };
};
/** The line bank as written ("[1] A: ... | B: ...") into exchanges. */
export function parseBank(raw: { lines: Record<string, string[]>; tags?: Record<string, string> }): Bank {
  const lines: Record<string, Exchange[]> = {};
  for (const key in raw.lines) lines[key] = raw.lines[key].map((s) => {
    const t = /^\s*\[(\d)\]\s*/.exec(s), utts = (t ? s.slice(t[0].length) : s).split("|").map(utter);
    return { id: utts[0].clip, key, tier: t ? +t[1] : 0, utts };
  });
  const tags: Record<string, Utter> = {};
  for (const k in raw.tags ?? {}) tags[k] = utter(raw.tags![k]);
  return { lines, tags };
}

/** How long a waiting line stays worth saying, by rank (seconds). */
const SUPERSEDES: Record<string, string[]> = {
  ref_attack: ["ref_charge"], ref_stamp: ["ref_charge", "ref_attack"], bent_corpse: ["ref_charge", "ref_attack"],
  start_2: ["end_ht"], // (the second half under way stands for the half-time call still waiting behind a goal's)
  var_raid_dead: ["var_raid_run"], var_raid_end: ["var_raid_run"], ref_killed: ["ref_defied", "ref_defied_blade"], mascot_killed: ["mascot_attack"], riot_burst: ["riot_stamp"],
};
const TTL: Record<Rank, number> = { 0: 3, 1: 2.5, 2: 6, 3: 10, 4: 10, 5: 16 };
/** If a key has nothing left unsaid, the nearest thing that will do. */
const FALLBACK: Record<string, string> = {
  shoot_in_eng: "shoot_in", shoot_in_opp: "shoot_in", shoot_miss_eng: "shoot_miss", shoot_miss_opp: "shoot_miss", shoot_run: "shoot_miss",
  match_eng_pens: "match_eng", match_opp_pens: "match_opp", goal_eng_lead: "goal_eng", goal_eng_level: "goal_eng", goal_opp_lead: "goal_opp", goal_opp_level: "goal_opp",
  pen_in_eng: "goal_eng", pen_in_opp: "goal_opp", goal_empty_eng: "goal_eng", goal_empty_opp: "goal_opp", pen_out_eng: "miss", pen_out_opp: "miss",
  held: "save", bar: "post", og_eng: "goal_opp", og_opp: "goal_eng", second_yellow: "red", dissent_second: "second_yellow", dissent_yellow: "yellow",
  clatter_light: "clatter_mid", clatter_mid: "clatter_light", clatter_heavy: "clatter_mid", offside_wrong: "offside", injury_off: "injury_down",
  heave_first_opp: "heave_more_opp", heave_second_opp: "heave_more_opp", heave_four_opp: "heave_more_opp", heave_first_eng: "heave_more_eng", heave_second_eng: "heave_more_eng", heave_four_eng: "heave_more_eng",
  // (Never a shove for a stabbing: with the knife lines used up, nothing. Critic, 3 Dec.)
  impostor_pen: "impostor_ruling", early_halftime: "impostor_ruling", early_fulltime_eng: "impostor_ruling", early_fulltime_lose: "impostor_ruling",
  stabbed_stays: "stabbed", stabbed_throat: "stabbed", stabbed_gut: "stabbed", stabbed_behead: "stabbed", stabbed_skull: "stabbed", stabbed_impale: "stabbed", assault_club: "assault", assault_glass: "assault", assault_swing: "assault", mutilate: "mutilate_more", mutilate_more: "mutilate",
  mutilate_ear: "mutilate_more", mutilate_nose: "mutilate_more", mutilate_fingers: "mutilate_more", mutilate_eyes: "mutilate_more", mutilate_throat: "mutilate_more", mutilate_scalp: "mutilate_more",
  // (A blow is said as what it was; with those used up, as a blow; with those used up, not at all. Never "a collision".)
  assault_punch: "assault", assault_kick: "assault", assault_headbutt: "assault", ref_replaced_dead: "ref_replaced", ref_defied_blade: "ref_defied",
  // The written match (stadium/script.ts): a reason with nothing left to say for it is said as one more red.
  bent_red_haircut: "bent_red_run", bent_red_related: "bent_red_run", bent_red_looked: "bent_red_run", bent_red_sat: "bent_red_run",
  bent_red_shorts: "bent_red_run", bent_red_name: "bent_red_run", bent_red_smiled: "bent_red_run", bent_red_keeper: "bent_red_run",
  bent_red_foreign: "bent_red", bent_red_gay: "bent_red", ref_defied_bent: "ref_defied_blade", script_walkout: "script_flee",
  halt_dog: "halt", halt_intruder: "halt", halt_smoke: "halt", halt_impostor: "halt", phantom_pen: "phantom_fk", goal_pc: "goal_odd", goal_late: "goal_odd",
};
/** A man has just been killed in front of them (the knife, the boot, the referee, the lion). For a dozen seconds
 *  nothing routine is said over it ("Yellow card." five seconds after a head came off. Audit, 4 Dec), and once the
 *  booth has gone quiet, now and then, the two of them try to carry on. */
const KILLING = /^(stabbed|stamp$|ref_stamp|ref_killed|ref_kills_player|kill_pitch|mascot_killed|script_stoned)/, HOLD_AFTER_KILL = 12, CARRY_ON_GAP = 40;
/** The story's lines (stadium/story.ts beats), and the big ones that stop lesser talk; how long a beat holds the floor (s). */
const STORY_LINE = /^(pleas|mutiny|mutiny_done|burgers|burgers_go|flash|flash_card|brains|hugs|dance|comeout|couple|invader|invader_brawl|invader_shot|gibs|anarchy)(@|$)/, STORY_BIG_LINE = /^(pleas|mutiny|mutiny_done|burgers|flash|brains|dance|comeout|couple|gibs|invader_shot|anarchy)(@|$)/, STORY_HOLD = 9;
/** Lines with a living referee in them, and the keys that are about him whatever state he is in. */
const LIVING_REF = /\breferee\b|\bthe officials\b|\bmatch official\b|\bwhistle\b|\bnotebook\b|\bbooked\b|\bcard\b/i, ABOUT_REF = /^(script_rage|script_walkout|script_whistle|ref_|noref|stabbed_ref|bent_|two_refs|impostor|halt_impostor|goal_pending|foul_unjudged|nogoal|st_biased|var_raid|after_kill|ball_hit_grozz)/;
const SUDDEN = /^(gibs|invader_shot|mutiny_done)(@|$)/;
const AFTER_BIG = /^(goal_|pen_in_|og_|stabbed|stamp$|ref_stamp|ref_killed|ref_kills_player|kill_pitch|mascot_killed|gibs|mutiny_done|brains)/;
/** At the same rank, a goal's call beats a killing's, a killing's beats a count, and a count beats the story's talk: the
 *  goal was called seven seconds late over the couple, and the first referee's stabbing never at all, under the
 *  manager's pleas. Critic, 6 Dec, round 2. A goal or a killing waiting also ends a story's exchange after the sentence
 *  being said. */
const GOALISH = /^(match_|goal_|og_|pen_in_)/;
// (A killing is called before anything but a goal, whatever its rank: a man gutted under "VAR's having a look", and
// never said himself. Film, 6 Dec, after round 2.)
// (And something sudden, a blast or a shot man, before the story's other talk: the blast that took three men went
// unsaid behind the mutiny's exchange and its replay. Film, after round 2.)
const pri = (q: { key: string; rank: Rank }): number => (KILLING.test(q.key) ? 52 : SUDDEN.test(q.key) ? Math.max(q.rank * 10, 51) : q.rank * 10 + (GOALISH.test(q.key) ? 3 : /^down_/.test(q.key) ? 1 : 0));
const HEARD_LATELY = 90, BREATH = 0.9, QUIET_BEFORE_ROUTINE = 2, LOAD_WAIT = 0.8, FILLER_AFTER = 16, FILLERS = 18, NEWS_AFTER = 13;

interface Waiting extends Cue { at: number; until: number; again?: boolean }

export class Booth {
  private rng: RngState;
  private queue: Waiting[] = [];
  private cur: { cue: Waiting; utts: Utter[]; i: number; ends: number } | null = null;
  /** Chosen and being fetched: starts when its first recording is ready, or after a short wait regardless. */
  private loading: { cue: Waiting; utts: Utter[]; since: number } | null = null;
  private lastEnd = -99;
  /** Since when the ball has been near a goal in play (null: not). */
  private dangerFrom: number | null = null;
  private used = new Set<string>();
  private weird = 0;
  private fillers = 0;
  /** The day's news already read out (reports from around the ground). */
  private newsSaid = new Set<string>();
  /** Exchanges heard, oldest first, across matches (the view saves it). */
  recent: string[];
  /** What happened to every cue, for the tests and the QA log. */
  log: { key: string; rank: Rank; at: number; said?: number; dropped?: "expired" | "exhausted" | "busy" | "cut" | "held"; obvious: boolean }[] = [];
  private killAt = -99;
  private storyAt = -99;
  private fleeAt = -99;
  private carryDue = false;
  private carryAt = -99;
  private noRef = false;

  constructor(private bank: Bank, private dur: Record<string, number>, private io: BoothIO, opts: { seed?: string; recent?: string[] } = {}) {
    this.rng = seedRng(opts.seed ?? "booth");
    this.recent = [...(opts.recent ?? [])];
  }

  /** How far gone the co-commentator is: 0 a normal match, 1 uneasy, 2 lost. */
  get tier(): number { return this.weird < 3 ? 0 : this.weird < 9 ? 1 : 2; }
  get talking(): boolean { return !!this.cur; }
  /** Talking, about to, or with something waiting to be said. */
  get busy(): boolean { return !!this.cur || !!this.loading || this.queue.length > 0; }
  lengthOf(u: Utter): number { return this.dur[u.clip] ?? 0.5 + u.text.length * 0.062; }

  hear(e: GameEvent, w: World, now: number): void {
    const c = present(e, w);
    this.noRef = refGone(w);
    if (c) this.cue(this.named(c, e, w), now);
    this.headcount(w, now);
  }
  // ---- The running story (research, 6 Dec, rules 17 and 18). Owner: "there was no commentary on how many men Portugal
  // were down to, no 'if I didn't know any better I'd say Portugal were on drugs!'". ----
  private counts: number[] | null = null;
  private countAt = -99;
  private low = [99, 99];
  /** Said once the horror has been said and a breath has passed: the numbers, the callbacks. Newest first. */
  private pend: { key: string; at: number }[] = [];
  private facts = new Map<string, number>();
  private once = new Set<string>();
  /** Each side's men still playing; a side that has lost one is told, a few seconds on ("Portugal are down to eight"). */
  private headcount(w: World, now: number): void {
    const m = w.state.match;
    if (!m || now - this.countAt < 0.5 || m.phase === "pre" || m.phase === "finished") return;
    this.countAt = now;
    const n = [0, 1].map((t) => playing(w.state, m, t as 0 | 1).length);
    if (this.counts) for (const t of [0, 1]) {
      const k = `down_${t ? "opp" : "eng"}_${n[t]}`;
      // (Only ever fewer than last said: a substitute coming on put them back to eleven, and "down to ten" was said twice.)
      if (n[t] < this.counts[t] && n[t] < this.low[t] && this.bank.lines[k]?.length) { this.low[t] = n[t]; this.pend = [{ key: k, at: now }, ...this.pend.filter((p) => !p.key.startsWith(`down_${t ? "opp" : "eng"}_`))]; }
    }
    this.counts = n;
  }
  /** What a beat says about a side (a fact kept for the match), and the callback it unlocks at a count. */
  private fact(key: string, now: number): void {
    const k = key.replace(/@.*$/, "");
    const add = (f: string) => { const v = (this.facts.get(f) ?? 0) + 1; this.facts.set(f, v); return v; };
    if (/^(hugs|dance|comeout|couple|st_(hyper|confused|sick|lethargic)_opp|heave_(first|second|four|more)_opp)$/.test(k) && add("drugs_opp") >= 2) this.pendOnce("drugs_opp", now);
    if (/^st_hyper_eng$/.test(k)) add("coke_eng");
    if (k === "mutiny_done") add("mgr_dead_opp");
    if (KILLING.test(k) && (this.facts.get("coke_eng") ?? 0) > 0 && add("kills_eng") >= 3) this.pendOnce("drugs_eng", now);
  }
  private pendOnce(key: string, now: number): void { if (!this.once.has(key) && this.bank.lines[key]?.length) { this.once.add(key); this.pend.push({ key, at: now }); } }
  /** An action replay is on: the match stands still, and the booth with it. The sentence being said finishes and nothing
   *  more of its exchange is said; nothing new starts but the replay's own word, which comes at the moment of impact.
   *  (Critic, 6 Dec, round 3: "The skull's gone!" over a replay of the man still walking about; the lines ran ahead of
   *  the replay and spoiled it. Research, comic-timing.md rule 12.) */
  private replaying = false;
  private stillAt = 0;
  replay(on: boolean, now: number): void {
    if (on === this.replaying) return;
    this.replaying = on;
    if (on) { this.stillAt = now; return; }
    // What was waiting waits on for as long as the match stood still.
    const d = now - this.stillAt;
    // (Not a lesser line that was already waiting before the replay began: its picture has gone. "There's an embrace in
    // the middle of the park" came fifteen seconds late, over open grass, after a goal and its replay. Critic, 6 Dec,
    // round 2 of the comic-timing audit, G5.)
    this.queue = this.queue.filter((q) => /^replay_/.test(q.key) || GOALISH.test(q.key) || KILLING.test(q.key) || q.rank >= 5 || this.stillAt - q.at < 2);
    for (const q of this.queue) if (!/^replay_/.test(q.key)) { q.at += d; q.until += d; }
    for (const p of this.pend) p.at += d;
    this.queue = this.queue.filter((q) => !/^replay_/.test(q.key));
    this.killAt += d; this.storyAt += d; this.incidentAt += d;
  }
  private replayTick(now: number): void {
    const c = this.cur;
    if (c) { if (now < c.ends) return; this.cur = null; this.lastEnd = c.ends; this.lastKey = c.cue.key; }
    if (this.loading) { const l = this.loading; if (!/^replay_/.test(l.cue.key) || (!(this.io.ready?.(l.utts[0].clip) ?? true) && now - l.since < LOAD_WAIT)) return; this.loading = null; this.cur = { cue: l.cue, utts: l.utts, i: 0, ends: now }; this.start(l.cue, l.utts[0], now, true); return; }
    const top = this.queue.find((q) => /^replay_/.test(q.key) && q.until >= now);
    if (!top || now < this.lastEnd + 0.6) return;
    this.queue = this.queue.filter((q) => q !== top);
    const ex = this.choose(top.key, top.rank);
    if (!ex) return;
    this.used.add(ex.id); this.recent = this.recent.filter((r) => r !== ex.id); this.recent.push(ex.id);
    const utts = ex.tier <= this.tier ? [...ex.utts] : [ex.utts[0]];
    this.io.prepare?.(utts.map((u) => u.clip));
    this.loading = { cue: top, utts, since: now };
  }
  /** A word from the co-commentator over what is on screen (a replay): said if the booth is free within `ttl` s. */
  aside(key: string, now: number, ttl = 2.5): void {
    if (!this.bank.lines[key]?.length) return;
    this.queue = this.queue.filter((q) => q.key !== key);
    this.queue.push({ key, rank: 4, at: now, until: now + ttl });
  }
  /** Lines written for a man by name ("stamp@Fodder", owner 5 Dec: "players should have names"): said when he is in it
   *  and one is left unsaid; the plain key otherwise. */
  private named(c: Cue, e: GameEvent, w: World): Cue {
    const base = c.say ?? c.key, ev = e as { by?: string; on?: string; who?: string };
    for (const id of [ev.by, ev.on, ev.who, c.who]) {
      const name = id ? w.state.actors[id]?.name : undefined, k = `${base}@${name}`;
      if (name && this.bank.lines[k]?.some((x) => !this.used.has(x.id))) return { ...c, named: k };
    }
    return c;
  }

  /** A set piece is on (the story's payoffs): only what is happening is said. No routine talk, no news, no filler:
   *  a line about three pens or a boot by the dugout was being said when each goal went in, and the goal's own line
   *  came four seconds late or not at all (cold read of the film, 10 Dec). */
  brisk = false;
  /** Something is about to happen that must be said as it happens: whatever is waiting goes, and the line being said
   *  ends at its sentence. */
  /** `secs`: and for that long afterwards nothing lesser is begun: no small talk, no "the match goes on". (A killing's
   *  carry-on line began in the gap makeWay had made, and was being said when the goal went in: "You know where you are
   *  with a throw-in" was the first goal's only line. Critic, 10 Dec.) */
  /** `keep`: what is waiting and being said stays (a goal's own call, just cued); only the quiet after it is asked for. */
  makeWay(secs = 0, keep = false): void { if (!keep) { this.queue = []; this.loading = null; if (this.cur) this.finishOnly(this.cur); } this.wayFor = Math.max(this.wayFor, secs); }
  /** The line being said, or about to be, is said without its reply: a goal is seconds away and must be called as it
   *  goes in. (The blast's reply, the boot by the dugout, ran for five seconds from just before the story's second goal,
   *  and the goal had no line. Film 29, 10 Dec.) */
  solo(): void { if (this.cur) this.finishOnly(this.cur); if (this.loading && this.loading.utts.length > 1) this.loading.utts.length = 1; }
  private wayFor = 0;
  private wayUntil = 0;
  private way(now: number): boolean { if (this.wayFor) { this.wayUntil = Math.max(this.wayUntil, now + this.wayFor); this.wayFor = 0; } return now < this.wayUntil; }
  cue(c0: Cue, now: number): void {
    if (this.way(now) && (c0.rank <= 2 || c0.key === "after_kill")) return;
    // (Said from the finer line bank where the director's key has one: present.ts `say`.)
    const c = c0.say ? { ...c0, key: c0.say } : c0;
    if (this.brisk && c.rank <= 1) return;
    if (c.weird) this.weird += c.weird;
    if (c.p !== undefined && rnd(this.rng) >= c.p) return;
    const entry = { key: c.key, rank: c.rank, at: now, obvious: obvious(c) };
    if (c.rank >= 2) this.incidentAt = now;
    this.fact(c.key, now);
    // The story's beats (stadium/story.ts) hold the floor while they are on: no tackle called over the couple, no second
    // goal line over the man with his shorts down (critic, 5 Dec). A big one stops whatever lesser thing is being said.
    if (STORY_LINE.test(c.key)) {
      this.storyAt = now;
      if (STORY_BIG_LINE.test(c.key)) {
        // (And a lesser beat's reply still waiting goes too: "Listen to their manager" over the blast. Stage 4.)
        const base = (k: string) => k.replace(/@.*$/, ""), stale = (k: string) => STORY_LINE.test(k) && !STORY_BIG_LINE.test(k) && base(k) !== base(c.key);
        // (Never a goal's own call: the flash came with the first goal and the goal went unsaid. Critic, 6 Dec.)
        this.queue = this.queue.filter((q) => (STORY_LINE.test(q.key) && !stale(q.key)) || GOALISH.test(q.key) || KILLING.test(q.key));
        if (this.loading && (!STORY_LINE.test(this.loading.cue.key) || stale(this.loading.cue.key))) { this.log.push({ key: this.loading.cue.key, rank: this.loading.cue.rank, at: this.loading.cue.at, dropped: "cut", obvious: obvious(this.loading.cue) }); this.loading = null; }
        // (Never mid-sentence: the line being said finishes, and its reply is not said. Owner, 6 Dec: "The commentators
        // don't get to finish their sentences half of the time.")
        if (this.cur && !STORY_LINE.test(this.cur.cue.key)) this.finishOnly(this.cur);
        // (Something sudden, a blast or a shot man, over another beat's talk: that sentence finishes and its reply is
        // dropped, and the waiting lines of that other beat go, so this one is said while it's on the screen. The blast's
        // lines came late, over the next thing. Stage 4 left-over.)
        if (SUDDEN.test(c.key)) {
          if (this.cur && base(this.cur.cue.key) !== base(c.key)) this.finishOnly(this.cur);
          this.queue = this.queue.filter((q) => !STORY_LINE.test(q.key) || base(q.key) === base(c.key) || SUDDEN.test(q.key));
        }
      }
    } else if (c.rank <= 4 && !KILLING.test(c.key) && now - this.storyAt < STORY_HOLD) { this.log.push({ ...entry, dropped: "held" }); return; }
    // (While the lot of them are leaving, each man going is not news: "He's just walked off. Nobody sent him." straight
    // after "They're all leaving the field!". Critic, 6 Dec.)
    if (c.key === "script_flee") this.fleeAt = now;
    if (c.key === "removed" && now - this.fleeAt < 40) { this.log.push({ ...entry, dropped: "held" }); return; }
    if (KILLING.test(c.key)) { this.killAt = now; this.carryDue = now - this.carryAt > CARRY_ON_GAP; }
    // Straight after a killing: nothing lesser is said over it.
    else if (c.rank <= 3 && c.key !== "after_kill" && now - this.killAt < HOLD_AFTER_KILL) { this.log.push({ ...entry, dropped: "held" }); return; }
    // Routine talk only into a quiet booth.
    if (c.rank <= 1 && (this.queue.length || this.loading || this.cur || now - this.lastEnd < QUIET_BEFORE_ROUTINE)) { this.log.push({ ...entry, dropped: "busy" }); return; }
    // The whistle that ends it all: "full-time" and "they are through" are one thing to say, not two.
    if (/^match_/.test(c.key)) this.queue = this.queue.filter((q) => !/^end_/.test(q.key));
    // The same thing again while the first is still waiting: the newer one stands for both.
    this.queue = this.queue.filter((q) => q.key !== c.key);
    // A later stage of the same thing stands for the earlier ones still waiting: the paid referee's head-stamp is
    // not followed by "he's hit him" (filmed 4 Dec: the punch was called after the man was dead).
    const over = SUPERSEDES[c.key];
    if (over) {
      this.queue = this.queue.filter((q) => !over.includes(q.key));
      // (And if the earlier stage is being said, or is about to be, it stops: "He is holding the card up" went out over
      // the referee's body. Film, 4 Dec.)
      if (this.loading && over.includes(this.loading.cue.key)) { this.log.push({ key: this.loading.cue.key, rank: this.loading.cue.rank, at: this.loading.cue.at, dropped: "cut", obvious: obvious(this.loading.cue) }); this.loading = null; }
      // (What it says has just stopped being true: the sentence finishes and nothing more of it is said. It was cut, and
      // the critic heard the only cut of the match on the second referee's killing. 6 Dec.)
      if (this.cur && over.includes(this.cur.cue.key)) this.finishOnly(this.cur);
    }
    this.queue.push({ ...c, at: now, until: now + TTL[c.rank] });
  }

  /** Once a frame (or a tick). `live`: the ball is in play, so a long silence may be filled. */
  /** `news`: what has happened around the ground today, as commentary keys (`news_<fact>`), the newest worth saying first. */
  tick(now: number, live = false, news?: () => string[], danger = false): void {
    if (this.replaying) return this.replayTick(now);
    this.dangerFrom = danger ? this.dangerFrom ?? now : null;
    for (const q of this.queue) if (q.until < now) this.log.push({ key: q.key, rank: q.rank, at: q.at, dropped: "expired", obvious: obvious(q) });
    this.queue = this.queue.filter((q) => q.until >= now);
    const top = this.queue.reduce<Waiting | null>((b, q) => (!b || pri(q) > pri(b) || (pri(q) === pri(b) && q.at < b.at) ? q : b), null);
    const c = this.cur;
    if (c) {
      // (No sentence is cut any more, not even routine talk under a goal: it finishes, and its reply is dropped. The fade
      // still cut "lunge" and the news with two seconds of them left. Owner, 6 Dec: "The commentators don't get to finish
      // their sentences".)
      // (And any incident waiting ends routine talk: a filler's reply held a booking and an injury past their time.)
      if (top && ((top.rank >= 4 && top.rank > c.cue.rank && c.cue.rank <= 3) || (top.rank >= 2 && c.cue.rank <= 1))) {
        // Something that matters, over something that does not: the sentence finishes, and nothing more of it is said.
        this.finishOnly(c);
        if (now >= c.ends) { this.cur = null; this.lastEnd = c.ends; }
      } else if (now >= c.ends) {
        // The next voice of the exchange, unless something more important is waiting to be said.
        // (A goal or a ruling waiting is always more important than a reply: the deciding kick's is never heard.)
        const bigger = !!top && ((top.rank === 5 && top.rank > c.cue.rank) || ((GOALISH.test(top.key) || KILLING.test(top.key)) && STORY_LINE.test(c.cue.key) && pri(top) >= pri(c.cue)) ||
          // (A fresh incident as big as this one: the reply waits no longer than the picture does. Pauses are longer
          // now, and an injury expired behind a booking's reply.)
          (top.rank >= 3 && c.cue.rank <= 3 && top.rank >= c.cue.rank && !STORY_LINE.test(c.cue.key)) ||
          (SUDDEN.test(top.key) && STORY_LINE.test(c.cue.key) && top.at > c.cue.at && top.key.replace(/@.*$/, "") !== c.cue.key.replace(/@.*$/, ""))), tagNext = c.utts[c.i + 1] && c.utts[c.i + 1].clip === this.tagClip;
        // (The other voice comes in after a breath, the same voice after a longer one. Research, 6 Dec: a handoff 0.3
        // to 0.6 s; the same man at least 0.8 s.)
        // (After the call of a goal or a killing, the crowd has it for a moment before the second voice: the critic counted
        // eighty gaps in ninety under 0.7 s, and nothing to take in. Round 2, 6 Dec. Two seconds: the silence is part of
        // the joke, and the dry line lands after it. Research, comic-timing.md rules 6 and 9.)
        const gap = (c.utts[c.i + 1] && c.utts[c.i + 1].who === c.utts[c.i].who ? 0.8 : 0.4) + (c.i === 0 && AFTER_BIG.test(c.cue.key) ? 1.7 : 0);
        // (A score that is no longer the score is not said: "Three-one, England." came three seconds after the fourth had gone in. Critic, 10 Dec.)
        if (tagNext && this.scoreTag && this.bank.tags[this.scoreTag]?.clip !== this.tagClip) { c.utts.length = c.i + 1; this.lastTag = ""; }
        if (c.i + 1 < c.utts.length && (!bigger || tagNext) && now >= c.ends + gap) { c.i++; this.start(c.cue, c.utts[c.i], now, false); }
        else if (c.i + 1 >= c.utts.length || (bigger && !tagNext)) { this.cur = null; this.lastEnd = c.ends; this.lastKey = c.cue.key; }
      }
    }
    if (this.cur) return;
    if (this.loading) {
      const l = this.loading;
      if ((this.io.ready?.(l.utts[0].clip) ?? true) || now - l.since >= LOAD_WAIT) {
        this.loading = null;
        this.cur = { cue: l.cue, utts: l.utts, i: 0, ends: now };
        this.start(l.cue, l.utts[0], now, true);
      }
      return;
    }
    // (After a killing or a goal, two seconds of nothing but the crowd before anyone speaks again. Research, 6 Dec:
    // Tyler's silence after Agüero; Davies, "the key is knowing when not to speak".)
    // (Not a goal's own call in the story's scenes, where the goal is seconds behind the thing that made it: England's
    // second went in as the blast's line ended, and was called three seconds late. Film 32, 10 Dec.)
    if (now < this.lastEnd + (AFTER_BIG.test(this.lastKey) && !(this.brisk && top && GOALISH.test(top.key)) ? 2.6 : BREATH)) return;
    // (The ball near a goal: nothing new is started but a goal's own call, for up to four seconds. A goal went in a second
    // into "if I didn't know better..." and was called four seconds late, the sentence not being cut. Owner, 6 Dec.)
    if (this.dangerFrom !== null && now - this.dangerFrom < 4 && !(top && GOALISH.test(top.key))) return;
    // The running story, when nothing else is waiting: after the horror and its silence, never over a beat still on.
    // (Within half a minute, or it is old news; the newest count stands for any before it.)
    // (A count goes stale; a suspicion doesn't. Film, 6 Dec: in a match of one beat after another, "on drugs" was
    // waited out of its half-minute and never said; it now waits for its gap however long, and the gap is shorter.)
    this.pend = this.pend.filter((p) => !p.key.startsWith("down_") || now - p.at < 45);
    // (A count is said as it stands when it is said, or not at all: "down to one man" thirteen seconds after "there's
    // nobody left on the pitch". Critic, 6 Dec, late.)
    this.pend = this.pend.filter((p) => { const c = /^down_(eng|opp)_(\d+)$/.exec(p.key); return !c || !this.counts || this.counts[c[1] === "opp" ? 1 : 0] === Number(c[2]); });
    // (A fresh count goes in ahead of the story's talk, once the killing's own call is done: "down to nine" came forty
    // seconds after the man, and the blast that took three got none. Critic, 6 Dec, round 2.)
    const fresh = this.pend.findIndex((p) => p.key.startsWith("down_") && now - p.at < 15);
    if (this.way(now) && !top) return;
    if (fresh >= 0 && now - this.killAt > 2.5 && (!top || pri(top) < 41)) {
      const [p] = this.pend.splice(fresh, 1);
      this.queue.push({ key: p.key, rank: 4, at: now, until: now + 6 });
      this.tick(now, live, news, this.dangerFrom !== null);
      return;
    }
    if (!top && this.pend.length && now - this.killAt > 3 && now - this.storyAt > 5 && now - this.lastEnd > 1.2) {
      const p = this.pend.shift()!;
      this.queue.push({ key: p.key, rank: 3, at: now, until: now + 3 });
      this.tick(now, live, news, this.dangerFrom !== null);
      return;
    }
    if (!top) {
      // The killing has been called and the booth has gone quiet: they try to carry on. (Whether or not the ball is in
      // play: after a killing it seldom is. Film, 4 Dec: never heard, the restart and the VAR check took the window.)
      if (this.carryDue && now - this.killAt > 5 && now - this.killAt < HOLD_AFTER_KILL + 14 && now - this.lastEnd > 1.4) { this.carryDue = false; this.carryAt = now; this.cue({ key: "after_kill", rank: 3, p: 1 }, now); return; }
      // A lull: the day's news first, what he has done around the ground coming back as reports (fun audit, 5 Dec: the
      // booth was silent 79% of a clean match); then the ordinary filler, sooner and more of it than before.
      const quiet = now - Math.max(this.lastEnd, this.fillAt);
      if (this.brisk) return;
      if (live && news && quiet > NEWS_AFTER && now - this.incidentAt > 12) {
        const k = news().find((x) => !this.newsSaid.has(x) && !!this.bank.lines[x]?.length);
        if (k) { this.newsSaid.add(k); this.fillAt = now; this.cue({ key: k, rank: 0 }, now); return; }
      }
      if (live && this.fillers < FILLERS && quiet > FILLER_AFTER + this.fillers * 2 && now - this.incidentAt > 16) { this.fillAt = now; this.fillers++; this.cue({ key: "filler", rank: 0 }, now); }
      return;
    }
    this.queue = this.queue.filter((q) => q !== top);
    const ex = (top.named ? this.choose(top.named, top.rank) : null) ?? this.choose(top.key, top.rank);
    if (!ex) { this.log.push({ key: top.key, rank: top.rank, at: top.at, dropped: top.rank <= 1 ? "busy" : "exhausted", obvious: obvious(top) }); return; }
    this.used.add(ex.id);
    this.recent = this.recent.filter((r) => r !== ex.id); this.recent.push(ex.id);
    if (this.recent.length > 400) this.recent.splice(0, this.recent.length - 400);
    // The co-commentator's state is in his replies. A reply written for a man further gone than he is, or for
    // the composed man he no longer is, is left out: the lead's call stands alone.
    // (A reply for a man less far gone is kept: dropping it left Gavin talking to himself for the whole second half.
    // Critic, 6 Dec.)
    const t = this.tier, whole = ex.tier <= t;
    const utts = whole ? [...ex.utts] : ex.utts.filter((u, i) => u.who === "A" && !ex.utts.slice(0, i).some((v) => v.who === "B"));
    if (!utts.length) utts.push(ex.utts[0]);
    // The score, unless it is the score he last said.
    // (After Ken's reply, not between the call and it: a goal or a ruling waiting cut him off at the score, and the
    // score came after every goal like a ticker. Critic, 6 Dec. Now the first two, then one in three: it's on the HUD.)
    const tagOn = !!top.tag && top.tag !== this.lastTag && (this.tagsSaid < 2 || this.tagsSaid % 3 === 2 || utts.length === 1);
    const tag = tagOn ? this.bank.tags[top.tag!] : undefined;
    if (top.tag && top.tag !== this.lastTag && !tag) this.tagsSaid++;
    if (tag) { utts.push(tag); this.lastTag = top.tag!; this.tagsSaid++; }
    this.tagClip = tag?.clip ?? "";
    this.io.prepare?.(utts.map((u) => u.clip));
    this.loading = { cue: top, utts, since: now };
    this.tick(now, live, undefined, this.dangerFrom !== null);
  }
  private fillAt = -99;
  private lastKey = "";
  /** The sentence being said finishes; the rest of its exchange is not said. */
  private finishOnly(c: { utts: Utter[]; i: number }): void { if (c.utts.length > c.i + 1) c.utts.length = c.i + 1; }
  private incidentAt = -99;
  private lastTag = "";
  private tagsSaid = 0;
  /** The score or tally in the exchange being said: it is always finished, whatever is waiting. */
  private tagClip = "";
  /** The score as it stands (`sc_3_1`), from whoever runs the booth: a score tag that has gone stale is dropped. */
  scoreTag = "";

  private start(cue: Waiting, u: Utter, now: number, first: boolean): void {
    const dur = this.lengthOf(u);
    this.cur!.ends = now + dur;
    if (first) this.log.push({ key: cue.key, rank: cue.rank, at: cue.at, said: now, obvious: obvious(cue) });
    // (A goal called: anything lesser that was waiting from before it is old news. Critic, 6 Dec, G5.)
    if (first && GOALISH.test(cue.key)) this.queue = this.queue.filter((q) => q.at >= cue.at || GOALISH.test(q.key) || KILLING.test(q.key) || q.rank >= 5 || /^replay_/.test(q.key));
    this.io.say({ ...u, key: cue.key, rank: cue.rank, dur, at: now, first });
  }

  /** An exchange for this key that has not been said today: as far gone as the afternoon is and no further if
   *  there is a choice, and the one heard longest ago in earlier matches. */
  private choose(key: string, rank: Rank, hops = 0): Exchange | null {
    let free = (this.bank.lines[key] ?? []).filter((x) => !this.used.has(x.id));
    // Nobody refereeing: no line that has him watching, booking or stopping anything.
    if (this.noRef && !ABOUT_REF.test(key)) free = free.filter((x) => !x.utts.some((u) => LIVING_REF.test(u.text)));
    // Their manager dead: no line that has him shouting, counting or watching. (Critic, 6 Dec: "Listen to their manager"
    // twenty-seven seconds after his own players had stamped him to death.)
    if (this.facts.has("mgr_dead_opp")) { const alive = free.filter((x) => !x.utts.some((u) => /\btheir manager\b|\bmanager's (counting|head)/i.test(u.text))); if (alive.length || rank <= 3) free = alive; }
    // Routine talk heard in the last match or two is not worth saying again: let it go by.
    if (rank <= 1) { const lately = new Set(this.recent.slice(-HEARD_LATELY)); free = free.filter((x) => !lately.has(x.id)); }
    // ("Another head stoved in!" was the first killing of the match: the tier goes by how strange the afternoon is,
    // not by how many of these there have been. Critic, 5 Dec.) Nothing that says "another" before the first.
    if (!this.log.some((l) => l.key === key && l.said !== undefined)) { const fresh = free.filter((x) => !/\b(another|again)\b/i.test(x.utts[0]?.text ?? "")); if (fresh.length) free = fresh; }
    if (!free.length) { const f = FALLBACK[key]; return f && hops < 2 && rank >= 2 ? this.choose(f, rank, hops + 1) : null; }
    const t = this.tier, fit = free.filter((x) => x.tier <= t);
    let pool = fit.length ? fit : free.filter((x) => x.tier === Math.min(...free.map((y) => y.tier)));
    // Once he has started to go, he does not recover: the furthest-gone lines that fit come first.
    if (fit.length && t > 0) { const top = Math.max(...fit.map((x) => x.tier)); if (top > 0) pool = fit.filter((x) => x.tier === top); }
    const age = (x: Exchange) => { const i = this.recent.indexOf(x.id); return i < 0 ? -1 : i; };
    const oldest = Math.min(...pool.map(age));
    pool = pool.filter((x) => age(x) === oldest);
    return pool[Math.floor(rnd(this.rng) * pool.length)];
  }

  /** Silence, and nothing waiting (a new day, a checkpoint). */
  hush(): void { if (this.cur) this.io.cut(); this.cur = null; this.loading = null; this.queue = []; }
}
