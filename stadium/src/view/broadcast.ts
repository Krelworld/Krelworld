// The broadcast camera (WP6). While Grozz sits and watches, the match is shown as television shows it: the
// camera on the ball, and cuts to whoever the moment belongs to (the scorer; England's keeper when he is beaten; the man
// being booked; the player running for the tunnel; the place the ball went off). It goes by the presentation
// director's ranks (football/present.ts), the same ones the commentary goes by.
//
// The director's rules: one shot at a time; a shot gives way only to something that ranks higher; whatever
// else happens meanwhile is not queued up to be shown afterwards (simultaneous effects are never shown one
// after another); and none of it happens unless he is sat watching. When he is on the pitch, or anywhere else, the
// camera stays with him.
//
// One incident is one sequence (owner, 4 Dec: the cut-aways were "spazzy"; the match audit counted twenty hard cuts
// in 138 s, six of them in 14 s). A man going after another with a blade is followed from the moment he sets off; the
// blow is the same shot; it is held on the two of them; whatever the same men do next (the boot on the head, the
// carving, the card, VAR's look at it) carries the shot on instead of cutting again. The way back to the ball is a
// pull back and then the ball at a middle width, widening: not a jump from a close-up to the whole pitch. And then
// the ordinary picture for six seconds before anything but a goal takes it away again.
import type { GameEvent } from "../core/bus";
import type { World } from "../core/world";
import { hasProp } from "../core/items";
import { present, type Rank } from "../football/present";
import { matchMinute } from "../football/match";
/** The minute as a caption has it: in added time, "45+6", not "51" (a first-half goal and a second-half one both read
 *  51'. Critic, 6 Dec, round 2). */
const minuteMark = (m: Parameters<typeof matchMinute>[0]): string => {
  const mm = matchMinute(m), end = m.period === 1 ? 45 : m.period === 2 ? 90 : m.period === 3 ? 105 : m.period === 4 ? 120 : Infinity;
  return mm >= end ? `${end}+${mm - end + 1}` : `${mm}`;
};
import { playing } from "../football/util";
import { HL, HW } from "../football/config";
import { managerOf } from "../stadium/story";

/** `with`: the other man of the two, kept in the picture while he's near. `run`: the run-up (on the runner, leading
 *  towards his man). `push`: cut in a little wide and close in, over half a second. */
interface Part { who?: string; with?: string; at?: { x: number; y: number }; span: number; ms: number; run?: boolean; push?: boolean; react?: boolean }
/** `out`: on the way back to the ordinary picture. The place is the ordinary one (the ball); the width is this far
 *  (0 to 1) from `span` to the ordinary width. */
export interface Shot { x: number; y: number; span: number; out?: number }
/** `slow`: the speed is down for this shot until then (0: it is not). */
interface Plan { rank: Rank; parts: Part[]; i: number; until: number; key: string; from: number; men: string[]; cap: string; slow: number; fits?: RegExp; story?: { e: GameEvent; speed: number; left: number } }
/** What one man does to another, for the camera: who, whether it's a killing, whether the speed comes down for it,
 *  how long it's held, and its caption. */
interface Blow { by: string; on: string; kill: boolean; slow: boolean; hold: number; cap: string; fits: RegExp }

/** The run-up is given up on after this long with no blow (he gives it up himself after six seconds, ai.ts). */
/** The story's beats (stadium/story.ts), and those the speed comes down for. */
const STORY = /^(anarchy|pleas|mutiny|mutiny_done|burgers|burgers_go|flash|flash_card|brains|hugs|dance|comeout|couple|invader|invader_brawl|invader_shot|gibs)$/;
const KILL_KEY = /^(stabbed|stamp|ref_stamp|ref_killed|ref_kills_player|kill_pitch|mascot_killed|gibs|mutiny_done)/;
const STORY_BIG = /^(pleas|mutiny|mutiny_done|burgers|flash|brains|dance|comeout|couple|gibs|invader_shot)$/;
const STORY_SLOW = /^(mutiny|burgers|flash|brains|dance|comeout|couple|invader_shot|gibs)$/;
const RUN_MS = 6200;
/** Pulling back from a shot; then the ball's picture widening out from the middle width. */
const OUT_MS = 700, SETTLE_MS = 1300, MID = 22;
/** The ordinary picture stays this long after a shot before anything but a goal takes it. */
const WIDE_MS = 6000;
/** A shot is on this long before anything but a goal replaces it. */
const MIN_ON = 2500;
/** VAR's look at a body is held until its verdict comes, or this long. */
const VAR_MS = 22000;
const GOAL = /^(goal_|pen_in_|og_)/, CARD = /^(yellow|dissent_yellow|red|second_yellow|dissent_second|bent_red|bent_corpse)$/;

/** A man's name for a caption: the surname; the officials by what they are. */
function nm(w: World, id: unknown): string {
  const m = w.state.match, a = typeof id === "string" ? w.state.actors[id] : undefined;
  if (!a || !m) return "";
  if (a.id === m.officials.referee) return "THE REFEREE";
  if (m.officials.assistants.includes(a.id)) return "THE LINESMAN";
  return (a.name ?? "").split(" ").filter((x) => !/^(jr|jnr|sr|snr)\.?$/i.test(x)).pop()?.toUpperCase() ?? "";
}
function blowOf(e: GameEvent, w: World): Blow | null {
  const m = w.state.match;
  if (!m || !/^fb_(stabbed|assault|headstamp|mutilate)$/.test(e.type)) return null;
  const by = nm(w, e.by), on = nm(w, e.on), ref = e.on === m.officials.referee;
  if (!by || !on) return null;
  if (e.type === "fb_stabbed") {
    const cap = e.how === "throat" ? `${by} CUTS ${on}'S THROAT` : e.how === "gut" ? `${by} GUTS ${on}` : e.how === "behead" ? `${by} CUTS ${on}'S HEAD OFF` : e.how === "skull" ? `${by} CAVES IN ${on}'S HEAD` : e.how === "impale" ? `${by} RUNS ${on} THROUGH WITH THE CORNER FLAG` : `${by} STABS ${on}`;
    return { by: e.by, on: e.on, kill: true, slow: true, hold: e.stays ? 9800 : 5200, cap, fits: /^(stabbed|after_kill|ref_killed)/ };
  }
  if (e.type === "fb_assault") {
    // (A blade: the stabbing is said straight after, by fb_stabbed.)
    if (e.fatal) return null;
    // (A weapon by name: what he hit him with is the story.)
    const what = String(e.item ?? "").replace("_", " ").toUpperCase();
    const verb = ({ punch: "PUNCHES", kick: "BOOTS", headbutt: "NUTS", glass: e.item === "pint_glass" ? "GLASSES" : "BOTTLES", club: `TAKES A ${what || "HAMMER"} TO`, swing: `TAKES A ${what || "CHAIR"} TO` } as Record<string, string>)[e.kind] ?? "HITS";
    return { by: e.by, on: e.on, kill: false, slow: ref || !!e.referee, hold: ref ? 4200 : 3400, cap: `${by} ${verb} ${on}`, fits: /^(assault|ref_down|ref_attack|ref_killed)/ };
  }
  if (e.type === "fb_headstamp") return { by: e.by, on: e.on, kill: true, slow: true, hold: e.final ? 3800 : 3000, cap: `${by} STAMPS ON ${on}'S HEAD`, fits: /^(stamp|ref_stamp|after_kill)/ };
  return { by: e.by, on: e.on, kill: true, slow: true, hold: 3000, cap: `${by} CARVES UP ${on}`, fits: /^mutilate/ };
}
/** Which commentary lines may be written under a caption: those about the same thing. (Critic, 5 Dec: "SHAWCROSS
 *  PUNCHES LEANDRO" over "A dropped ball. Next to the last referee"; the line is still said, not written.) */
const CAP_FITS: [RegExp, RegExp][] = [[GOAL, /^(goal|og_|pen_in|fluke)/], [CARD, /^(yellow|red|second|dissent|bent_|ref_defied)/]];
const fitsOf = (key: string) => CAP_FITS.find(([k]) => k.test(key))?.[1];
/** The caption under a card or a goal: who. */
function capOf(e: GameEvent, w: World, key: string): string {
  const m = w.state.match, n = nm(w, e.by);
  if (!m || !n) return "";
  if (e.type === "fb_goal" && GOAL.test(key)) return `${e.og ? "OWN GOAL" : /^pen_in_/.test(key) ? "PENALTY" : "GOAL"} · ${n} ${minuteMark(m)}'`;
  if (CARD.test(key)) return `${/second/.test(key) ? "SECOND YELLOW, OFF" : /yellow$/.test(key) || key === "bent_corpse" ? "YELLOW CARD" : "RED CARD"} · ${n}`;
  return "";
}

export class Broadcast {
  /** The story's set pieces: shorter holds, and no cut to a face on the bench afterwards. */
  brisk = false;
  private plan: Plan | null = null;
  /** The way back: pulling out from where the shot was, then the ball's picture widening. */
  private back: { x: number; y: number; span: number; from: number } | null = null;
  /** Where the shot was last frame. */
  private at: Shot | null = null;
  /** A killing, or VAR's look at one, that came while the picture could not change: shown when it can, if that is
   *  soon (one, never a queue). */
  private late: { e: GameEvent; at: number; ttl: number; speed: number } | null = null;
  /** The story's beats that couldn't be shown when they happened (stadium/story.ts), oldest first. */
  private storyQ: { e: GameEvent; at: number; speed: number }[] = [];
  /** The last event of each of the story's beats, and when: so its line, when it is said, can bring the picture to it. */
  private storyLast = new Map<string, { e: GameEvent; at: number }>();
  private forceKey = "";
  /** A line about a beat of the story is being said (`ms` long): the picture is on that beat for as long as it lasts.
   *  On it already: held to the end of the line. Elsewhere: cut to it (not over a goal). (Critic, Stage 4: "their
   *  manager is begging" over a referee and a corpse; "a boot with a foot still in it" over a wide shot.) */
  lineFor(key: string, ms: number, w: World, now: number, watching: boolean): void {
    const k = key.replace(/@.*$/, "");
    if (!watching || !STORY.test(k) || k === "anarchy") return;
    const p = this.plan;
    if (p && p.key === k) { this.hold(p, now, ms); return; }
    if (p && GOAL.test(p.key)) return;
    const last = this.storyLast.get(k);
    if (!last || now - last.at > 25000) return;
    // (Never back from a newer beat to an older one's line: the burgers' reply over the blast. Stage 4.)
    for (const o of this.storyLast.values()) if (o.at > last.at) return;
    this.forceKey = k;
    try { this.hear(last.e, w, now, this.speed, true, true); } finally { this.forceKey = ""; }
    if (this.plan?.key === k) this.hold(this.plan, now, ms);
  }
  private hold(p: Plan, now: number, ms: number): void {
    // (The act held for the line, not the face after it: the brains line over the stand. Critic, 6 Dec, late.)
    let last = p.parts.length - 1;
    while (last > p.i && p.parts[last].react) last--;
    if (p.i >= last) { if (p.i === last) p.until = Math.max(p.until, now + ms); return; }
    const left = p.parts.slice(p.i + 1, last + 1).reduce((n, q) => n + q.ms, 0) + Math.max(0, p.until - now);
    if (left < ms) p.parts[last].ms += ms - left;
  }
  private cutFlag = false;
  private smallAt = -1e9;
  /** The last blow by a man Grozz got at that was shown close (owner, 3 Dec: "events that you have triggered need
   *  to be shown on screen ... players attacking each other"). */
  private blowAt = -1e9;
  /** When the picture last changed, and until when nothing short of a goal may change it again (owner, 3 Dec: the
   *  view "flashes through three or four views"; 4 Dec: "cut-aways slower"). Sitting down, three seconds; after a
   *  shot, six of the ordinary picture. */
  private cutAt = -1e9;
  private quietUntil = -1e9;
  quiet(now: number, ms: number): void { this.quietUntil = Math.max(this.quietUntil, now + ms); }
  /** For the QA log: what was shown (`more`: the same shot carried on, not a new one). */
  shown: { key: string; rank: Rank; at: number; more?: boolean }[] = [];

  /** Back to the ball. `pull`: from where the shot is, pulling back first; otherwise straight to the ball's picture
   *  at a middle width. */
  private release(now: number, pull: boolean): void {
    const a = this.at;
    this.plan = null; this.cutAt = now;
    // (At 4x the things worth a shot come four times as often: half as long again between them.)
    this.quietUntil = Math.max(this.quietUntil, now + (pull ? OUT_MS : 0) + WIDE_MS * (this.speed >= 4 ? 1.5 : 1));
    if (!a || a.out !== undefined || a.span >= MID + 8) { this.back = null; this.cutFlag = true; return; }
    this.back = { x: a.x, y: a.y, span: a.span, from: pull ? now : now - OUT_MS };
    if (!pull) this.cutFlag = true;
  }
  /** Until when the speed may be down for a shot that starts now. At the normal speed it makes no odds. Sped up, a
   *  goal has the whole of its shot; a killing, or the referee going down, four and a half seconds, and then not
   *  again for half a minute: with a side out for blood the killings come every ten seconds at 4x, and his speed
   *  would be 1x half the time (seen: 31 s of 60; on his own phone, 4 Dec, ten drops in a minute; and with this at a
   *  quarter of a minute, filmed, a drop every eleven to fifteen seconds). */
  private slowFor(now: number, speed: number, goal: boolean): number {
    if (speed <= 1 || goal) return Infinity;
    if (now - this.slowAt < 30000) return 0;
    this.slowAt = now;
    return now + 4500;
  }
  private slowAt = -1e9;
  private clock = 0; private speed = 1;
  /** He has just picked a speed: it is his at once, whatever is on. */
  unslow(): void { if (this.plan) this.plan.slow = 0; this.slowAt = this.clock; }
  private begin(now: number, c: { key: string; rank: Rank }, parts: Part[], men: string[], cap: string, slow: number): void {
    this.plan = { rank: c.rank, parts, i: 0, until: now + parts[0].ms, key: c.key, from: now, men, cap, slow };
    this.back = null; this.late = null; this.cutFlag = true; this.cutAt = now;
    this.shown.push({ key: c.key, rank: c.rank, at: now });
  }
  /** The same shot, carried on: on this man (and the other, while he's near), for this long from now. A cut only
   *  if he is somewhere else. */
  private carry(w: World, now: number, who: string, other: string | undefined, span: number, ms: number, key: string): void {
    const p = this.plan!, a = w.state.actors[who], at = this.at;
    if (!a) return;
    if (at && Math.hypot(a.x - at.x, a.y - at.y) > 11) { this.cutFlag = true; this.cutAt = now; }
    p.parts = [{ who, with: other, span, ms }]; p.i = 0; p.until = Math.max(p.until, now + ms);
    this.shown.push({ key, rank: p.rank, at: now, more: true });
  }

  hear(e: GameEvent, w: World, now: number, speed: number, watching: boolean, again = false): void {
    if (!watching) return;
    this.clock = now; this.speed = speed;
    const m = w.state.match;
    if (!m) return;
    // Fast-forwarding, a shot is shorter (but never a flash); not the ones the speed comes down for.
    const fast = (ms: number) => Math.max(Math.min(ms, 1800), ms / Math.max(1, Math.min(speed, 3)));
    // (A set piece: the body is held for under two seconds, not four or five. "Dead air": three- and four-second holds on
    // puddles and bodies. Cold read, 10 Dec.)
    const blow0 = blowOf(e, w), blow = blow0 && this.brisk ? { ...blow0, hold: Math.min(blow0.hold, 1900) } : blow0, p0 = this.plan;
    const mine = (id: unknown) => typeof id === "string" && !!this.plan && this.plan.men.includes(id);
    // ---- The same men again: the shot carries on (the run-up and then the blow; the punch and then the boot). ----
    if (p0 && blow && (mine(blow.by) || mine(blow.on))) {
      if (blow.slow && !p0.slow) p0.slow = this.slowFor(now, speed, false);
      const ms = p0.slow > now ? blow.hold : fast(blow.hold), first = !!p0.parts[p0.i].run || p0.key === "ref_charge";
      if (blow.kill || e.referee) p0.rank = 5;
      if (p0.key === "ref_charge") p0.key = "ref_attack";
      p0.men = [...new Set([...p0.men, blow.by, blow.on])];
      // (The carving keeps the stabbing's caption: that says who and whom.)
      if (e.type !== "fb_mutilate" || !p0.cap) p0.cap = blow.cap;
      p0.fits = p0.fits ? new RegExp(`${p0.fits.source}|${blow.fits.source}`) : blow.fits;
      if (first || p0.parts[p0.i].who !== blow.on) this.carry(w, now, blow.on, blow.by, 9, ms, e.type.slice(3));
      else p0.until = Math.max(p0.until, now + ms);
      // (The man dead: then the face. Research, comic-timing.md rule 7.)
      if (speed < 4 && (e.type === "fb_stabbed" || (e.type === "fb_headstamp" && e.final))) {
        p0.parts = p0.parts.filter((q, i) => i <= p0.i || !q.react);
        const r = this.brisk ? null : this.reaction(w, e.type.slice(3), blow, e);
        if (r) p0.parts.push({ ...r, ms: p0.slow > now ? r.ms : fast(r.ms) });
      }
      if (e.type === "fb_assault") this.blowAt = now;
      return;
    }
    // (The review over, whichever way: the look at the body does not wait out its time.)
    if (e.type === "fb_var_end" && p0 && p0.key === "var_conduct") p0.until = Math.min(p0.until, now + fast(3500));
    // (The referee at the pitchside monitor drawing the screen in the air: on him till the verdict takes it back to the body.)
    if (e.type === "fb_var_sign" && p0 && p0.key === "var_conduct" && typeof e.by === "string") { this.carry(w, now, e.by, undefined, 9, fast(4000), "var_sign"); return; }
    // A man going after another (the paid referee's run is `ref_charge`, below).
    if (e.type === "fb_rage" && !e.referee) { this.runUp(e, w, now, speed, again); return; }
    // (The boot on a head, the carving: the booth has a line for the first and the last of it; the camera can come to
    // it at any point, if it was not free to at the start.)
    const c0 = present(e, w) ?? (e.type === "fb_headstamp" && e.n === 0 ? { key: "stamp_go", rank: 5 as Rank, who: e.on } : blow?.kill ? { key: e.type.slice(3), rank: 5 as Rank, who: blow.on } : null);
    // (A man walking off or carried off: if the ball goes at goal meanwhile, back to the ball. The tunnel was on
    // screen under "Skewed away from goal". Critic, 3 Dec.)
    if (this.plan && /^(removed|injury_off|bolted)/.test(this.plan.key) && /^fb_(shot|miss|save|woodwork|block|goal|assault|foul)$/.test(e.type)) this.release(now, false);
    // A chance (fun audit, 5 Dec: in a clean match nothing was ever close; a shot and a save were specks): a shot on
    // target or one off the woodwork, the shooter and the goal in one picture, while the ball goes. Not at 4x.
    const chanceBy = speed < 4 && ((e.type === "fb_shot" && e.onTarget && e.kind !== "penalty") || e.type === "fb_woodwork") && typeof e.by === "string" ? w.state.actors[e.by] : undefined;
    if (chanceBy && (!c0 || c0.rank < 2) && Math.abs(chanceBy.x) > HL * 0.35) {
      if (this.plan?.key === "chance") { this.plan.until = Math.max(this.plan.until, now + 1800); return; }
      if (this.plan || now < this.quietUntil || now - this.cutAt < 2000) return;
      const gx = Math.sign(chanceBy.x) * HL, d = Math.abs(gx - chanceBy.x);
      this.begin(now, { key: "chance", rank: 2 }, [{ at: { x: (chanceBy.x + gx) / 2 + Math.sign(gx) * 1.5, y: chanceBy.y * 0.5 }, span: Math.min(24, Math.max(13, d * 0.9 + 6)), ms: 2600 }], [chanceBy.id], "", 0);
      return;
    }
    if (!c0 || c0.rank < 2) return;
    // A blow: the first, and then one every quarter of a minute, shown close whatever else is on; the rest when
    // there's nothing better, like any heavy challenge. (Not at 4x: a punch is not what the speed comes down for.)
    // A stabbing: close and held, over anything (critic, 3 Dec: from the seat it was a man crouched in blood, wide).
    // (And the boot coming down on a man's head, the first cut at a body: the same, close and held.)
    const stab = !!blow?.kill || (e.type === "fb_assault" && !!e.referee);
    const c = stab ? { ...c0, rank: 5 as Rank } : c0.key === "assault" && speed < 4 && now - this.blowAt > 15000 ? { ...c0, rank: 4 as Rank } : c0;
    const who = c.who, k = c.key, parts: Part[] = [];
    const goal = e.type === "fb_goal" && GOAL.test(k), plan = this.plan;
    // (The paid referee booking the body he has just made, over the stamp's own shot on the same spot; one of ours off
    // to the VAR room, over the shot of what VAR is looking at: those two take the picture whatever is on.)
    // (And VAR's look at a killing, once whatever is on has been up a moment: a second killing's shot held the picture
    // and the look waited, timed out, and the lines and the referee at the monitor were never seen. Critic, 5 Dec.)
    // (The story's big beats over anything but a goal or another of them, once what's on has been up a moment: the stamps
    // and stabbings came one on another and the manager, the kiss, the mutiny were never on screen. Film, 5 Dec.)
    // (And over a small one of its own, the wide "no rules" or a hug: the couple waited behind the wide shot of the whole
    // pitch and were six seconds as dots. Film, 5 Dec.)
    if (STORY.test(k) && !again) this.storyLast.set(k, { e, at: now });
    const storyOver = this.forceKey === k || STORY_BIG.test(k) && !!plan && (!STORY.test(plan.key) || !STORY_BIG.test(plan.key)) && !GOAL.test(plan.key) && now - plan.from >= (STORY.test(plan.key) ? 1500 : 2500);
    // (A killing over anything but a goal or another killing, once what's on has been up a moment: the stabbing, both
    // referees and the blast were missed while the picture held a begging manager or a man sat on the referee, and
    // only their pools were seen. Critic, 6 Dec.)
    const killOver = stab && !!plan && !GOAL.test(plan.key) && !KILL_KEY.test(plan.key) && now - plan.from >= 1200;
    const over = killOver || storyOver || k === "bent_corpse" || k === "var_raid_run" || k === "ref_defied" || (k === "var_conduct" && !!plan && now - plan.from >= 1500 && !mine(e.by) && !mine(e.on) && !mine(who));
    if (plan && !goal && !over && (mine(e.by) || mine(e.on) || mine(who))) {
      // VAR on it: the body, the man who did it (if he has gone off somewhere), the body again, for the whole look;
      // the verdict over the body. The same shot carries on. (Critic, 3 Dec: "15-20 s of a static wide shot with the
      // body as a dot". The audit, 4 Dec: the review's shot had the stabbing's own rank, and was dropped.)
      if (k === "var_conduct" && who) {
        const by = typeof e.by === "string" ? w.state.actors[e.by] : undefined, v = w.state.actors[who];
        plan.key = k; plan.cap = ""; plan.slow = 0; plan.rank = 5;
        this.carry(w, now, who, by?.id, 11, fast(4500), k);
        // (Until the verdict, however long the look takes: it came over the wide shot when the look outlasted the shot.)
        if (by && v && Math.hypot(by.x - v.x, by.y - v.y) > 10) { plan.until = now + fast(4500); plan.parts.push({ who: by.id, span: 10, ms: fast(3500) }, { who, span: 12, ms: VAR_MS }); }
        else plan.until = now + VAR_MS;
        return;
      }
      if (k === "var_conduct_end" && who) { plan.key = k; plan.cap = ""; plan.slow = 0; this.carry(w, now, who, typeof e.by === "string" ? e.by : undefined, 11, fast(3500), k); plan.until = now + fast(3500); return; }
      // The card for it: on the man it is shown to.
      if (CARD.test(k) && typeof e.by === "string" && w.state.actors[e.by]) {
        plan.key = k; plan.cap = capOf(e, w, k) || plan.cap; plan.fits = fitsOf(k) ?? plan.fits; plan.slow = 0;
        this.carry(w, now, e.by, plan.men.find((id) => id !== e.by), 11, fast(/^(yellow|dissent_yellow)$/.test(k) ? 2400 : 3200), k);
        return;
      }
      // (Anything else about the same men that matters no more than what's on: it is on already.)
      if (c.rank <= plan.rank) { if (c.rank >= 4) plan.until = Math.max(plan.until, now + 1800); return; }
    }
    // ---- Something else. ----
    // (A killing, or VAR's look at one, that can't be shown this moment: in a moment, if the picture is free then.)
    const wait = () => {
      if (again) return;
      // (A beat of the story waits its turn in a queue of its own, which a new shot doesn't clear: in a dense match the
      // one slot was taken by the next killing and the manager, the kiss, the mutiny went by unseen. Film, 5 Dec.)
      if (STORY.test(k)) { if (!this.storyQ.some((q) => q.e === e)) this.storyQ.push({ e, at: now, speed }); if (this.storyQ.length > 3) this.storyQ.shift(); return; }
      if (blow?.kill || k === "var_conduct") this.late = { e, at: now, ttl: k === "var_conduct" ? 7000 : 5000, speed };
    };
    if (goal) { if (plan && GOAL.test(plan.key)) return; }
    else if (!over) {
      if (plan && c.rank <= plan.rank) return wait();
      // (A shot that has only just come up stays up.)
      if (plan && now - plan.from < MIN_ON) return wait();
      // (The ordinary picture between one thing and the next, and for a moment after he sits down.)
      // (Not a big beat of the story: the couple waited six seconds behind the wide picture. Film, 6 Dec.)
      if (!plan && now < this.quietUntil && k !== "var_conduct_end" && !STORY_BIG.test(k)) return wait();
      if (c.rank < 4 && now - this.cutAt < 2000) return;
      // Fast-forwarding: only what matters.
      if (speed >= 4 && c.rank < 4) return;
    }
    const keeper = (t: 0) => playing(w.state, m, t).find((a) => a.fb!.role === "GK")?.id;
    // (A knifeman who stays at the body: the shot stays with him through it, 5 to 8 s; it had gone back to the ball.)
    if (stab) parts.push({ who, span: 8, ms: e.type === "fb_stabbed" && e.stays ? 9800 : 3400 });
    // VAR on it: the body, the man who did it, the body again, for the whole look; the verdict over the body.
    // (Critic, 3 Dec: "15-20 s of a static wide shot with the body as a dot; the verdict over an irrelevant bit of
    // pitch".)
    else if (k === "var_conduct") parts.push({ who, span: 11, ms: 4500 }, ...(e.by ? [{ who: e.by, span: 10, ms: 3500 }] : []), { who, span: 12, ms: 5000 });
    else if (k === "var_conduct_end") parts.push({ who, span: 11, ms: 3500 });
    // A goal (owner, 4 Dec: "momentum: ball into net, cheering, celebrations"): the ball in the net; the scorer away to
    // celebrate it and the rest of them after him (prep.ts celebrateGoal); the stand behind them, up and jumping.
    // (It was three and a half seconds of the scorer jogging back through midfield. Audit, 4 Dec.)
    else if (/^(goal_(eng|opp)(_lead|_level)?|goal_empty_(eng|opp)|goal_late|goal_odd|og_spite|pen_in_(eng|opp)|og_(eng|opp)|goal_pc)$/.test(k)) {
      const ours = /^(goal_eng|goal_empty_eng|pen_in_eng|og_opp|goal_pc)/.test(k) || (/^(goal_late|goal_odd)$/.test(k) && e.team === 0), b = m.ball, pt = m.party;
      // (The stand shot: its back rows at the top of the picture, the pile of them at the bottom, clear of the buttons.
      // Film, 4 Dec: aimed at the stand alone, the celebration was a pair of boots under "Stand up".)
      const sd = pt && pt.y > 0 ? 1 : -1, deep = pt ? Math.abs(pt.y - sd * (HW + 14)) : 0, wide = Math.max(1, Math.min(1.35, deep / 29.6));
      const stand = { x: Math.max(-22, Math.min(22, pt ? pt.x : b.x * 0.6)), y: pt ? pt.y + sd * 10.6 * wide : sd * (HW + 5) };
      // (On the ball itself, close: from the edge of the box, a white ball in a white net was a few pixels at the frame's
      // edge. Film, 4 Dec.)
      parts.push({ at: { x: Math.sign(b.x || 1) * (HL + 0.6), y: b.y }, span: 5.5, ms: 1700 });
      // (The slide and the pile-on close: at 13 m they were 25-pixel men. Critic, 5 Dec.)
      // (A goal in a rout: the net and the scorer, no more. Seven near-identical sequences wasted three minutes of a 12-2.
      // Critic, 6 Dec, late; comic-timing.md rule 21.)
      const t1 = e.team === 0 ? 1 : 0, rout = Math.abs(m.score[0] - m.score[1]) > 4 || playing(w.state, m, t1 as 0 | 1).length < 5;
      if (ours && rout) parts.push({ who, span: 9.5, ms: 2600 });
      else if (ours) parts.push({ who, span: 9.5, ms: 3800 }, { at: stand, span: 21 * wide, ms: 1500 });
      // (Theirs: the scorer, and England's keeper picking it out; no stand of ours is jumping.)
      // (On a point by him held inside the pitch: following him as he went for the ball behind the goal, the picture was
      // the concourse behind the stand. Critic, 5 Dec.)
      else {
        parts.push({ who, span: 13, ms: 2600 });
        const g = w.state.actors[keeper(0) ?? ""];
        if (g) parts.push({ at: { x: Math.max(-HL + 4, Math.min(HL - 4, g.x)), y: Math.max(-HW + 3, Math.min(HW - 3, g.y)) }, span: 12, ms: 1600 });
      }
    }
    // The card held up to a man with a blade who isn't going (authority.ts defies): the referee with it up, then the man
    // coming; the killing has its own shot (the stabbing's, the stamp's).
    else if (k === "ref_defied") parts.push({ who: m.officials.referee, span: 10, ms: 1300 }, { who, span: 10, ms: 2600 });
    else if (/^(red|second_yellow|dissent_second)$/.test(k)) parts.push({ who, span: 13, ms: 2600 });
    // The paid referee: his walk to the man and the card held up; the penalty, on the man "fouled"; the body booked.
    else if (k === "bent_red") parts.push({ who: w.state.match!.officials.referee, span: 11, ms: 3600 });
    else if (/^bent_pen/.test(k)) parts.push({ who: w.state.match!.officials.referee, span: 12, ms: 3000 });
    else if (k === "bent_corpse") parts.push({ who, span: 10, ms: 4200 });
    else if (k === "ref_charge") parts.push({ who, span: 12, ms: 3200 });
    // (One of ours off to the VAR room: him going, until he is in the tunnel.)
    else if (k === "var_raid_run") parts.push({ who, span: 12, ms: 2600 });
    else if (/^(yellow|dissent_yellow)$/.test(k)) parts.push({ who, span: 13, ms: 1800 });
    else if (k === "bolted") parts.push({ who, span: 16, ms: 4000 });
    else if (/^removed/.test(k)) parts.push({ who, span: 16, ms: 3500 });
    else if (/^(pulled_up|injury_down|injury_off|keeper_emergency|goal_pending|fluke|clatter_heavy)$/.test(k)) parts.push({ who, span: 14, ms: 2200 });
    // (Close enough to see the arm go: at the usual 14 m a footballer is ten pixels tall.)
    else if (k === "assault") parts.push({ who, span: 9, ms: 2400 });
    // (The next one walking on to the body of the last, authority.ts stepRefKilled: with him, then the body as he gets there.)
    else if (k === "ref_replaced" && m.refKilled) parts.push({ who, span: 13, ms: 3000 }, { who: m.refKilled.ref, span: 10, ms: 3200 });
    // (The linesman taking the whistle, close and long enough to see it: at 15 m for 2.5 s nothing showed him take it. Critic, 5 Dec.)
    else if (k === "ref_assistant") parts.push({ who, span: 8, ms: 4500 });
    else if (/^(ref_down|ref_distracted|ref_replaced|impostor_ruling)$/.test(k)) parts.push({ who, span: 15, ms: 2500 });
    else if (/^(ball_hit_intruder|intruder_kick|invasion)$/.test(k)) parts.push({ who, span: 16, ms: 2800 });
    else if (k === "noref_on") parts.push({ at: { x: 0, y: 0 }, span: 60, ms: 3500 });
    // The preparations' (WP7): a man in the air, a pile, a man going over the boards, VAR.
    // (Close: from the seat's wide view a man on springs or celebrating is twelve pixels tall.)
    else if (/^(spring_leap|spring_header|spring_fall|celebrate_pile|celebrate_nothing|celebrate_pass|polite|greedy|trampoline|orbit_back|pass_chain|drill_hold)$/.test(k)) {
      // (Not every one: a close look every quarter of a minute or so, or the match is all close-ups.)
      if (now - this.smallAt < 14000) return;
      this.smallAt = now; parts.push({ who, span: 9, ms: 2400 });
    }
    // A man being ill on the grass: close, and long enough to see all of it.
    else if (/^heave_(first|second|four|more)_/.test(k)) parts.push({ who, span: 9, ms: 4800 });
    else if (/^heave_carry_/.test(k)) { if (now - this.smallAt < 14000) return; this.smallAt = now; parts.push({ who, span: 9, ms: 2400 }); }
    else if (k === "orbit") parts.push({ who, span: 15, ms: 5200 });
    else if (/^(var_start|var_off|var_pen_off)$/.test(k)) parts.push({ who, span: 15, ms: 2600 });
    else if (/^(st|pr)_.*_(eng|opp)$/.test(k)) {
      // A side that has been got at: the nearest of them to the ball, close enough to see what is wrong with him.
      const t = k.endsWith("_eng") ? 0 : 1, b = m.ball;
      const near = playing(w.state, m, t).filter((a) => a.fb!.role !== "GK").sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0];
      if (near) parts.push({ who: near.id, span: 14, ms: 2600 });
    }
    // The match as a story (stadium/story.ts): on whoever it's about, close, long enough to see what they're at.
    else if (STORY.test(k)) {
      const id = (v: unknown) => (typeof v === "string" ? v : undefined);
      if (k === "anarchy") parts.push({ at: { x: 0, y: 0 }, span: 60, ms: 3500 });
      else if (k === "pleas") parts.push({ who: id(e.by), span: 9, ms: 7200 });
      else if (k === "mutiny") parts.push({ who: id(e.on), span: 11, ms: 7000 });
      else if (k === "mutiny_done") parts.push({ who: id(e.on), span: 9, ms: 3500 });
      else if (k === "burgers") parts.push({ who: id(e.by), span: 12, ms: 4200 });
      else if (k === "burgers_go") parts.push({ who, span: 9, ms: 4500 });
      else if (k === "flash") parts.push({ who, span: 7, ms: 5000 });
      else if (k === "flash_card") parts.push({ who, span: 9, ms: 3000 });
      else if (k === "brains") parts.push({ who, span: 7, ms: 6000 });
      else if (k === "hugs") parts.push({ who, span: 8, ms: 3600 });
      else if (k === "dance") parts.push(Number.isFinite(e.x) && Number.isFinite(e.y) ? { at: { x: Number(e.x), y: Number(e.y) }, span: 9, ms: 5000 } : { who, span: 9, ms: 5000 }); // (On the middle of the ring of them, close: from the wide shot it was a red smudge, and on the first dancer the rest were cut off. Critic, Stage 4.)
      // The kiss, then the stand booing it: the boos are the joke (owner, 5 Dec), and the critic never saw them.
      else if (k === "comeout") parts.push({ at: { x: 0, y: 0 }, span: 6, ms: 6000 }, { at: { x: 0, y: -(HW + 5) }, span: 21, ms: 3200 }); // (Closer and longer on the kiss itself, before the stand. Critic, Stage 4.)
      else if (k === "couple") parts.push({ who, span: 7, ms: 7000 });
      else if (k === "invader_shot") parts.push({ who: id(e.on), span: 10, ms: 3400 });
      else if (/^invader/.test(k)) parts.push({ who: id(e.by), span: 13, ms: 3200 });
      else if (k === "gibs") parts.push({ at: { x: Number(e.x) || 0, y: Number(e.y) || 0 }, span: 10, ms: 5000 }); // (Held while the pieces come down: it went wide with them in the air. Critic, Stage 4.)
    }
    const ok = parts.filter((p) => p.at || (p.who && w.state.actors[p.who]));
    // (Something that matters more than what's on, with no shot of its own, a penalty given: back to the ball, not
    // the tunnel left up under "The visitors will have a penalty". Critic, 3 Dec.)
    if (!ok.length) { if (this.plan && c.rank > this.plan.rank) this.release(now, false); return; }
    // The speed comes down for a goal, a killing and the referee going down, and those are shown at their full
    // length. (The audit, 4 Dec: a stabbing at 4x was on screen for 1.1 s.)
    const slow = goal || !!blow?.slow || STORY_SLOW.test(k) || (k === "ref_down" && who === m.officials.referee) ? this.slowFor(now, speed, goal) : 0;
    // One man on another: the two of them, held; cut in a little wide, and close in.
    if (blow && w.state.actors[blow.on] && w.state.actors[blow.by]) ok.splice(0, ok.length, { who: blow.on, with: blow.by, span: 9, ms: blow.hold, push: true });
    // The end of it: one face, held, before the way back (research, comic-timing.md rule 7: the loser's, or the least
    // fitting; the dry line lands on it, rule 9). A killing: the dead man's bench, the referee's killer's own manager; the
    // big beats: theirs; with no manager left to look at, the stand.
    // (Not the couple or the man eating brains: they walk to it first, and the face came while the act itself was on, the
    // lines about it over the stand. Critic, 6 Dec, late. Those are held on the act: comic-timing.md rule 11.)
    const react = !this.brisk && !again && speed < 4 && (blow?.kill || /^(mutiny_done|gibs)$/.test(k)) ? this.reaction(w, k, blow, e) : null;
    if (react) ok.push(react);
    if (!slow) for (const p of ok) p.ms = fast(p.ms);
    if (k === "var_conduct") ok[ok.length - 1].ms = VAR_MS;
    const men = blow ? [blow.by, blow.on] : /^var_conduct/.test(k) || k === "ref_charge" || k === "ref_defied" || CARD.test(k) ? [e.by, e.on].filter((x): x is string => typeof x === "string") : [];
    // (A beat of the story cut short by a goal, or by another beat: back in the queue, to be shown when the goal has
    // been, while there's still something to see. Critic, 6 Dec: the mutiny's kill, the brains and the boos for the kiss
    // were each lost under a goal at the same moment.)
    const cut = this.plan?.story;
    if (cut && cut.e !== e && now - this.plan!.from < cut.left - 1500) { this.storyQ = [{ e: cut.e, at: now, speed: cut.speed }, ...this.storyQ.filter((q) => q.e !== cut.e)].slice(0, 3); }
    this.begin(now, c, ok, men, blow?.cap ?? capOf(e, w, k), slow);
    this.plan!.fits = blow?.fits ?? fitsOf(k);
    if (STORY_BIG.test(k) && !again) this.plan!.story = { e, speed, left: ok.reduce((n, p) => n + p.ms, 0) };
    if (k === "assault") this.blowAt = now;
    // (The card held up to him: over anything, but the blow that follows is the same shot carried on, ai.ts defying.)
    if (k === "ref_defied") this.plan!.rank = 4;
  }

  private reaction(w: World, k: string, blow: Blow | null, e: GameEvent): Part | null {
    const s = w.state, m = s.match!, v = blow ? s.actors[blow.on] : undefined, by = blow ? s.actors[blow.by] : undefined;
    let team: 0 | 1 | -1 = -1;
    if (k === "mutiny_done") team = 0;
    else if (k === "brains") team = typeof e.team === "number" ? (e.team === 0 ? 1 : 0) : -1;
    else if (v?.fb) team = v.fb.team;
    else if (v && (v.id === m.officials.referee || m.officials.assistants.includes(v.id)) && by?.fb) team = by.fb.team;
    const mg = team >= 0 && !/^(couple|gibs)$/.test(k) ? managerOf(w, team as 0 | 1) : undefined;
    if (mg && mg.id !== blow?.by && Math.abs(mg.y) < HW + 12) return { who: mg.id, span: 9, ms: 2300, react: true };
    const x = Number(e.x ?? v?.x ?? 0) || 0;
    return { at: { x: Math.max(-30, Math.min(30, x)), y: -(HW + 5) }, span: 19, ms: 2300, react: true };
  }

  /** A man sets off after another (ai.ts assault): with a blade, always; at an official, always; with his fists,
   *  when the blow would be shown anyway and he hasn't far to go. The shot goes with him, and the blow is the same shot. */
  private runUp(e: GameEvent, w: World, now: number, speed: number, again: boolean): void {
    const s = w.state, a = s.actors[e.by], v = s.actors[e.on], m = s.match!;
    // (At 4x the run is over in half a second: the blow has its own cut.)
    if (!a || !v || a.fb?.assault?.on !== v.id || speed >= 4) return;
    const it = a.hand ? s.items[a.hand] : undefined, blade = !!it && it.loc.k === "hand" && hasProp(it, "weapon");  // (Any weapon: a hammer or the corner flag is followed in like a knife.)
    // (With a blade, or at an official, and the picture not free this moment: when it is, if he is still on his way.)
    if (this.plan || now < this.quietUntil) { if (!again && !this.late && (blade || e.official)) this.late = { e, at: now, ttl: 5000, speed }; return; }
    const d = Math.hypot(v.x - a.x, v.y - a.y);
    if (!blade && !e.official && (now - this.blowAt < 15000 || d > 10)) return;
    // (Sped up, the speed comes down at the blow, not for the run.)
    const slow = (blade || e.on === m.officials.referee) && speed <= 1 ? Infinity : 0;
    if (!blade) this.blowAt = now;
    this.begin(now, { key: blade ? "rage_blade" : e.official ? "rage_official" : "rage", rank: blade ? 5 : 4 }, [{ who: a.id, with: v.id, span: 10, ms: slow ? RUN_MS : RUN_MS / Math.max(1, Math.min(speed, 3)), run: true }], [a.id, v.id], "", slow);
  }

  /** Where a part looks: at its man; with another man named, at the two of them while they're near each other. */
  private aim(w: World, part: Part): Shot | null {
    if (part.at) return { ...part.at, span: part.span };
    const a = part.who ? w.state.actors[part.who] : undefined;
    if (!a || a.hiddenIn) return null;
    const b = part.with ? w.state.actors[part.with] : undefined;
    if (!b || b.hiddenIn) return { x: a.x, y: a.y, span: part.span };
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (part.run) {
      // On the runner, leading towards his man: both in the picture once he's within fourteen metres.
      const k = d < 14 ? 0.5 : 7 / d;
      return { x: a.x + dx * k, y: a.y + dy * k, span: Math.max(part.span, Math.min(22, d * 1.25 + 8)) };
    }
    // On the man (the body), taking in the other while he's within five metres; letting him go by ten.
    const k = d < 5 ? 0.5 : d < 10 ? (10 - d) / 10 : 0, wide = Math.max(part.span, 5 * 1.5 + 6);
    return { x: a.x + dx * k, y: a.y + dy * k, span: d < 5 ? Math.max(part.span, d * 1.5 + 6) : d < 10 ? wide + (part.span - wide) * (d - 5) / 5 : part.span };
  }

  /** The shot for this frame, or null for the ordinary camera on the ball. */
  frame(w: World, now: number, watching: boolean): Shot | null {
    if (!watching) { this.plan = null; this.back = null; this.late = null; this.storyQ = []; this.at = null; return null; }
    this.clock = now;
    // (A killing that had to wait: now, if the picture can change and it is not old news.)
    const l = this.late;
    if (l) {
      if (now - l.at > l.ttl) this.late = null;
      else if (this.plan ? this.plan.rank < 5 && now - this.plan.from >= MIN_ON : now >= this.quietUntil) { this.late = null; this.hear(l.e, w, now, l.speed, true, true); }
    }
    // (Then the story's, while still fresh: twelve seconds.)
    while (this.storyQ.length && now - this.storyQ[0].at > 12000) this.storyQ.shift();
    if (!this.late && this.storyQ.length && (this.plan ? (this.plan.rank < 5 && now - this.plan.from >= MIN_ON) || (!STORY_BIG.test(this.plan.key) && !GOAL.test(this.plan.key) && now - this.plan.from >= (STORY.test(this.plan.key) ? 1500 : 2500)) : now >= this.quietUntil || STORY_BIG.test(String(this.storyQ[0].e.type).replace(/^story_/, "")))) { const q = this.storyQ.shift()!; this.hear(q.e, w, now, q.speed, true, true); }
    const p = this.plan;
    if (!p) {
      // The way back: pull out from where it was, then the ball at a middle width, widening.
      const b = this.back;
      if (!b) { this.at = null; return null; }
      const t = now - b.from, mid = Math.max(b.span, MID), ease = (x: number) => x * x * (3 - 2 * x);
      if (t < OUT_MS) return (this.at = { x: b.x, y: b.y, span: b.span + (mid - b.span) * ease(t / OUT_MS) });
      if (this.at && this.at.out === undefined) {
        // (A cut, unless the ball is in the picture already.)
        const bl = w.state.match?.ball;
        if (!bl || Math.hypot(bl.x - b.x, bl.y - b.y) > mid * 0.45) this.cutFlag = true;
      }
      if (t < OUT_MS + SETTLE_MS) return (this.at = { x: b.x, y: b.y, span: mid, out: ease((t - OUT_MS) / SETTLE_MS) });
      this.back = null; this.at = null;
      return null;
    }
    while (now >= p.until) {
      p.i++;
      if (p.i >= p.parts.length) { p.i = p.parts.length - 1; this.release(now, true); return this.frame(w, now, watching); }
      this.cutFlag = true; this.cutAt = now;
      p.until += p.parts[p.i].ms;
    }
    const part = p.parts[p.i], a = part.who ? w.state.actors[part.who] : undefined;
    const shot = this.aim(w, part);
    if (!shot) { this.release(now, false); return this.frame(w, now, watching); }
    if (part.at || !a) return (this.at = shot);
    // (The run-up come to nothing: he has given it up, or his man has gone.)
    if (part.run && a.fb?.assault?.on !== part.with) { this.release(now, true); return this.frame(w, now, watching); }
    // (Gone off the pitch into the tunnel or the dugout: back to the ball, not a held shot of an empty doorway.
    // Critic, 3 Dec.)
    if (/^(removed|injury_off|bolted|red|second_yellow)/.test(p.key ?? "") && (Math.abs(a.x) > HL + 3 || Math.abs(a.y) > HW + 3)) { this.release(now, false); return this.frame(w, now, watching); }
    if (part.push && p.i === 0) { const t = (now - p.from) / 500; if (t < 1) shot.span += (Math.max(15, shot.span) - shot.span) * (1 - t) * (1 - t); }
    // A man in the air on springs: look up with him (a height reads on screen as a distance up the pitch).
    const lp = a.fb?.leap, t = w.state.tick;
    if (lp && lp.until > t && !part.with) { const k = (t - lp.from) / Math.max(1, lp.until - lp.from); shot.y = a.y - lp.h * 4 * k * (1 - k) * 0.9; }
    return (this.at = shot);
  }
  /** True once after every change of shot: the camera jumps, it does not travel. */
  takeCut(): boolean { const c = this.cutFlag; this.cutFlag = false; return c; }
  /** A shot is up (or the camera is pulling back from one). */
  get on(): boolean { return !!this.plan || (!!this.back && !!this.at && this.at.out === undefined); }
  /** A shot the speed comes down for is up: a goal, a killing, the referee going down. */
  get slow(): boolean { return !!this.plan && this.clock < this.plan.slow; }
  /** The names under the shot (a lower third), while it is up: who did what to whom, who was carded, who scored. */
  get caption(): string { const p = this.plan; return p && !p.parts[p.i]?.run ? p.cap : ""; }
  /** The commentary that belongs under the caption (by its key). */
  get captionFits(): RegExp | undefined { return this.plan?.fits; }
  /** The picture's clock stood still this long (an action replay was on, replay.ts): everything waits that much longer. */
  shift(ms: number): void {
    const p = this.plan;
    if (p) { p.until += ms; p.from += ms; if (p.slow) p.slow += ms; }
    if (this.back) this.back.from += ms;
    this.quietUntil += ms; this.cutAt += ms; this.smallAt += ms; this.blowAt += ms;
    if (this.late) this.late.at += ms;
    for (const q of this.storyQ) q.at += ms;
    for (const v of this.storyLast.values()) v.at += ms;
  }
  reset(): void { this.plan = null; this.back = null; this.late = null; this.storyQ = []; this.storyLast.clear(); this.at = null; this.cutFlag = false; }
}
