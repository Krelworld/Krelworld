// The presentation director's ranking (bible, section 10): every event the match throws up is put in one of
// six classes, and the commentary booth and the broadcast camera both go by it, so what is said and what is
// shown never disagree about what matters. Read-only: nothing here changes the match.
//
//   0 colour (a quiet spell)   1 ordinary play   2 minor incidents   3 preparation effects
//   4 big payoffs              5 goals and rulings
//
// A cue names the commentary key (the line bank in assets/audio/commentary.json) and, where there is
// somebody to look at, who. Events from the stadium around the match arrive on the same bus and are read
// by their type alone: the football never imports the stadium.
import type { GameEvent } from "../core/bus";
import type { World } from "../core/world";
import { appearance } from "../core/identity";
import { HL, HW } from "./config";

export type Rank = 0 | 1 | 2 | 3 | 4 | 5;
export interface Cue {
  key: string;
  rank: Rank;
  /** Routine lines are only said some of the time (restraint is the joke). */
  p?: number;
  /** How much stranger the afternoon has just become (the co-commentator loses his grip by degrees). */
  weird?: number;
  /** Somebody to look at. */
  who?: string;
  /** A recorded score to say straight after the first voice ("Two-one, England."). */
  tag?: string;
  /** The line bank to say it from, where that is finer than the director's key (a blow is one kind of moment to the
   *  camera; the booth says whether it was a fist, a boot or the head). */
  say?: string;
  /** A line bank written for the man in it by name (booth.ts named): tried first. */
  named?: string;
}
/** An event nobody watching could miss: the booth must never be silent on one of these. */
export const obvious = (c: Cue): boolean => c.rank >= 3 && c.p === undefined;

/** A penalty in open play, from the kick until its outcome is called, and the run of shoot-out kicks not
 *  scored: the only things the ranking has to remember. Kept beside the world, not in it (nothing is saved). */
const MEMO = new WeakMap<World, { pen?: { at: number; team: number }; dry: number; killAt?: number }>();
const memo = (w: World) => { let m = MEMO.get(w); if (!m) MEMO.set(w, (m = { dry: 0 })); return m; };

/** Nobody refereeing this minute: the referee dead, flat out or stood down. The booth leaves out any line that has a
 *  living referee in it (it said "The referee has stopped play. He is going to VAR" over his body. Audit, 4 Dec). */
export function refGone(w: World): boolean {
  const m = w.state.match, ref = m ? w.state.actors[m.officials.referee] : undefined;
  return !!m && (!ref || !!ref.dead || !!ref.off?.incapacitated || ref.downUntil > w.state.tick);
}

const STATES = new Set(["hyper", "lethargic", "confused", "sick", "late", "kitchaos", "motivated", "loved"]);

export function present(e: GameEvent, w: World): Cue | null {
  // (After the final whistle the view asks for its own lines: the pitch full of supporters, and what follows.)
  if (e.type === "after") return { key: e.key, rank: 5 };
  const m = w.state.match;
  if (!m || (m.phase === "pre" && e.type !== "fb_period_start")) return null;
  const side = (t: number) => (t === 0 ? "eng" : "opp");
  // (In a shoot-out each kick is called once, as a kick: not also as a save or a miss.)
  if (m.phase === "shootout" && /^fb_(save|miss|woodwork|shot|block)$/.test(e.type)) return null;
  const tag = `sc_${m.score[0]}_${m.score[1]}`;
  const mem = memo(w);
  if (e.type === "fb_shot" && e.kind === "penalty" && m.phase !== "shootout") { mem.pen = { at: e.t, team: e.team }; return null; }
  // The penalty's outcome is called as a penalty: scored, or not (never how).
  const pen = mem.pen && e.t - mem.pen.at < 60 * 6 ? mem.pen : undefined;
  if (pen && e.type === "fb_goal" && !e.og && e.team === pen.team && e.legit !== false) { mem.pen = undefined; return { key: `pen_in_${side(pen.team)}`, rank: 5, who: e.by, tag }; }
  if (pen && /^fb_(save|miss|woodwork)$/.test(e.type)) { mem.pen = undefined; return { key: `pen_out_${side(pen.team)}`, rank: 5, who: e.by }; }
  switch (e.type) {
    case "fb_period_start": return { key: e.period === 1 ? "start_1" : e.period === 2 ? "start_2" : e.period === 3 ? "start_et" : "start_et2", rank: 5 };
    case "fb_goal":
      if (e.late) return { key: "goal_late", rank: 5, weird: 2, tag };
      if (e.legit && e.by === "pc") return { key: "goal_pc", rank: 5, weird: 2, who: e.by, tag };
      if (!e.legit) return { key: "goal_odd", rank: 5, weird: 2, tag };
      // Scored against a side with nobody left on the pitch (the owner: England "just decimate it"): called as that,
      // some of the time, for as long as there are ways left of saying it.
      if ((e.team === 0 || e.team === 1) && !m.teams[e.team === 0 ? 1 : 0].squad.some((id) => w.state.actors[id]?.fb?.status === "playing")) return { key: `goal_empty_${side(e.team)}`, rank: 5, weird: 1, who: e.by }; // (Every one called: two in a row went unsaid. Critic, 6 Dec, late.)
      // (England's own goal for spite, in the written match: stadium/script.ts. Owner, 5 Dec: "for the hell of it", "to
      // rub it in".)
      if (e.og && e.team === 1 && w.state.stadium?.script?.cur === "spite") return { key: "og_spite", rank: 5, weird: 2, who: e.by, tag };
      if (e.og) return { key: e.team === 0 ? "og_opp" : "og_eng", rank: 5, who: e.by, tag };
      // A goal that changes who is going through is called as that: the lead taken, or the equaliser.
      { const mine = m.score[e.team as 0 | 1], theirs = m.score[e.team === 0 ? 1 : 0];
        return { key: `goal_${side(e.team)}${mine === theirs ? "_level" : mine === theirs + 1 ? "_lead" : ""}`, rank: 5, who: e.by, tag }; }
    case "fb_no_goal": return e.reason === "var" ? null : { key: e.reason === "unrecognised" ? "nogoal_unrec" : "nogoal_dis", rank: 5, weird: 1 };
    case "fb_goal_pending": return { key: "goal_pending", rank: 4, weird: 1, who: e.by };
    case "fb_foul_unjudged": return (e.severity ?? 0) > 0.8 ? { key: "foul_unjudged", rank: 1, p: 0.5 } : null;
    case "fb_clattered": {
      const p = e.power ?? 0;
      return p < 0.5 ? { key: "clatter_light", rank: 1, p: 0.5, who: e.on } : p < 0.8 ? { key: "clatter_mid", rank: 1, p: 0.7, who: e.on } : { key: "clatter_heavy", rank: 2, weird: 1, who: e.on };
    }
    case "fb_lunge": return { key: "lunge", rank: 1, p: 0.3, who: e.by };
    case "fb_confrontation":
      return e.card === "second_yellow" ? { key: "dissent_second", rank: 5, who: e.by } : e.card === "yellow" ? { key: "dissent_yellow", rank: 3, who: e.by } : { key: "confront", rank: 1, p: 0.7, who: e.by };
    case "fb_slip": return { key: "slip", rank: 1, p: 0.5, who: e.by };
    case "fb_heavy_touch": return { key: "heavy_touch", rank: 1, p: 0.3, who: e.by };
    case "fb_fluke": return { key: "fluke", rank: 3, who: e.by };
    case "fb_bolted": return w.state.stadium?.script && !w.state.stadium.script.done ? null : { key: "bolted", rank: 4, weird: 1, who: e.id };
    // The written match's own moments (stadium/script.ts).
    case "script_sock": return { key: "script_sock", rank: 4, weird: 2, who: e.by };
    case "script_terror": return { key: "script_keeper", rank: 5, weird: 2, who: e.keeper };
    case "script_flee": return { key: "script_flee", rank: 5, weird: 2 };
    case "script_spite": return e.n === 1 ? { key: "script_turn", rank: 4, weird: 2, who: e.by } : null;
    case "script_whistle": return { key: "script_whistle", rank: 5, weird: 2 };
    case "script_rage": return { key: "script_rage", rank: 5, weird: 2, who: e.by };
    case "script_walkout": return { key: "script_walkout", rank: 5, weird: 2 };
    case "script_stoning": return { key: "script_stoning", rank: 5, weird: 3, who: e.on };
    case "script_stoned": return { key: "script_stoned", rank: 5, weird: 3, who: e.on };
    case "fb_pulled_up": return { key: "pulled_up", rank: 2, who: e.id };
    case "fb_save": return { key: e.held ? "held" : "save", rank: 1, p: 0.45 };
    case "fb_miss": return { key: "miss", rank: 1, p: 0.4 };
    case "fb_woodwork": return { key: e.bar ? "bar" : "post", rank: 2 };
    case "fb_foul":
      // A paid referee earning it (authority.ts stepBent): the penalty out of nothing, the red for nothing, the body booked.
      if (e.bent === "pen") return { key: "bent_pen", rank: 5, weird: 2, who: e.on };
      if (e.bent === "pen_far") return { key: "bent_pen_far", rank: 5, weird: 2, who: e.on };
      // (The written match's reds, each with its reason: stadium/script.ts. The three that matter are rank 5; the run of
      // them after, each a short line if there's a gap for it.)
      if (e.bent === "red" && e.why) return { key: `bent_red_${e.why}`, rank: /^(foreign|gay|paedo)$/.test(e.why) ? 5 : e.why === "keeper" ? 4 : 3, weird: 2, who: e.by };
      if (e.bent === "red") return { key: "bent_red", rank: 5, weird: 2, who: e.by };
      if (e.bent === "corpse") return { key: "bent_corpse", rank: 5, weird: 3, who: e.by };
      if (e.phantom) return e.penalty ? { key: "phantom_pen", rank: 5, weird: 1 } : { key: "phantom_fk", rank: 3, weird: 1 };
      // (A card shown to a man who isn't going, authority.ts defies: `fb_ref_defied` is the call. Not "He is off.")
      if (e.defied) return null;
      // (Not straight after VAR has found no law against a killing: "He has been sent off" read as the game going back
      // on its verdict, though it was another man. Critic, 3 Dec.)
      if ((e.card === "red" || e.card === "second_yellow") && m.conductEnd !== undefined && w.state.tick - m.conductEnd < 600) return null;
      if (e.card === "red") return { key: "red", rank: 5, who: e.by };
      if (e.card === "second_yellow") return { key: "second_yellow", rank: 5, who: e.by };
      if (e.penalty) return { key: `pen_${side(e.team === 0 ? 1 : 0)}`, rank: 5 };
      if (e.card === "yellow") return { key: "yellow", rank: 3, who: e.by };
      return { key: "freekick", rank: 1, p: 0.2 };
    // (With the referee dead or flat out, nobody "waves play on": the lines with nobody to give it. Critic, 3 Dec.)
    case "fb_foul_missed": {
      const gone = refGone(w);
      return (e.severity ?? 0) > 0.7 ? { key: gone ? "foul_unjudged" : "foul_missed", rank: gone ? 1 : 2 } : null;
    }
    case "fb_offside": return e.wrong ? { key: "offside_wrong", rank: 2 } : { key: "offside", rank: 1, p: 0.35 };
    // A head stamped (ai.ts finishOff): the last time the boot comes down. Carrying on at a body (ai.ts butcher): the
    // first cut, then now and then.
    // (A player's boot on the lion's head, or on the referee's: their own lines, when the head goes.)
    case "fb_headstamp": if (e.referee) return e.final ? { key: "ref_stamp", rank: 5, weird: 3, who: e.on } : null;
      if (e.what === "mascot") return e.final ? { key: "mascot_killed", rank: 5, weird: 3, who: e.on } : null;
      if (e.official) return e.final && e.on === m.officials.referee ? { key: "ref_killed", rank: 5, weird: 3, who: e.on } : null;
      return e.final ? { key: "stamp", rank: 5, weird: 2, who: e.on } : null;
    // (The third cut: the booth says what he's at, from the part. Critic, 3 Dec: "no line ever says what he is doing".)
    case "fb_mutilate": return e.n === 0 ? { key: "mutilate", rank: 5, weird: 2, who: e.on } : e.n === 2 ? { key: `mutilate_${e.part}`, rank: 4, weird: 2, who: e.on } : null;
    // (Its own lines: "He is down and needs treatment. He is moving." went over a dead man. Critic, 3 Dec.)
    // (Staying at the body: a short line, so the one about what he does next comes while he's doing it.)
    // (How: across the throat, opened up, the head off. Owner, 4 Dec: "according commentary lines".)
    case "fb_stabbed": if (e.what === "mascot") return { key: "mascot_attack", rank: 4, weird: 2, who: e.on };
      // (Done for the card he was shown, authority.ts defies: the set piece's own lines.)
      if (e.official && e.card && e.on === m.officials.referee) return { key: "ref_killed", rank: 5, weird: 3, who: e.on };
      // (The referee's head stoved in by a hammer is said as that, not as a knife: "skull" and "impale" first.)
      return { key: e.how === "skull" || e.how === "impale" ? `stabbed_${e.how}` : e.official && e.on === w.state.match?.officials.referee ? "stabbed_ref" : e.how && e.how !== "stab" ? `stabbed_${e.how}` : e.stays ? "stabbed_stays" : "stabbed", rank: 4, weird: e.how === "behead" ? 3 : 2, who: e.on };
    // Got at (ai.ts assault): a man goes after one of the other lot, or an official. (A blade: fb_stabbed above.)
    // (What with: a fist, a boot, the head. It all went to "Several players down after a collision". Audit, 4 Dec.)
    case "fb_assault": if (e.referee) return { key: "ref_attack", rank: 4, weird: 2, who: e.on };
      if (e.what === "mascot") return e.fatal ? null : { key: "mascot_attack", rank: 4, weird: 2, who: e.on };
      // (Flooring the referee who has just carded him: the stamp that follows is the call.)
      if (e.official && e.card) return null;
      // (A linesman is not the referee: "the referee has gone down" went over one. 4 Dec.)
      return e.fatal ? null : e.official && e.on === w.state.match?.officials.referee ? { key: "ref_down", rank: 4, weird: 1, who: e.on }
        : e.item && ["club", "glass", "swing"].includes(e.kind) ? { key: `assault_${e.kind}`, rank: 4, weird: 2, who: e.on }
        : { key: "assault", say: /^(punch|kick|headbutt)$/.test(e.kind) ? `assault_${e.kind}` : undefined, rank: 3, weird: 1, who: e.on };
    // The paid referee leaving the play to go after one of theirs.
    case "fb_rage": return e.referee ? { key: "ref_charge", rank: 4, weird: 2, who: e.by } : null;
    case "fb_injury": return e.leaves ? { key: "injury_off", rank: 3, who: e.id } : { key: "injury_down", rank: 2, who: e.id };
    case "fb_sub": return e.reason === "arrested" ? { key: "sub_arrested", rank: 3, weird: 1 } : { key: "sub", rank: 1, p: 0.6 };
    // (A man stabbed dead: fb_stabbed has already said it. "He has left the field. Nobody sent him." went over the
    // body. A man carried off: the injury line, not the walk-off one. Critic, 3 Dec.)
    case "fb_removed": return e.reason === "killed" ? null
      : { key: e.reason === "arrested" ? "removed_arrested" : e.reason === "injured" ? "injury_off" : "removed", rank: 4, weird: 1, who: e.id };
    // The first-aiders have gone over in the blood and dropped him (stadium/stretchers.ts: a side on the KILL talk).
    case "stretcher_dropped": return { key: "stretcher_dropped", rank: 3, weird: 2, who: e.who };
    // A side short, under seven, or gone (match.ts headcount): baffled when they are simply not there, something
    // else when they are lying on the pitch.
    case "fb_headcount": {
      if (e.team !== 0 && e.team !== 1) return null;
      const key = e.level === 1 ? `men_short_${side(e.team)}` : `men_${e.level === 3 ? "none" : "few"}_${side(e.team)}_${e.where === "pitch" ? "pitch" : "gone"}`;
      return { key, rank: e.level === 1 ? 4 : 5, weird: e.level === 1 ? 1 : 3 };
    }
    // Somebody who is not a footballer has killed one on the pitch, in play (a footballer doing it is fb_stabbed).
    case "killed": {
      const v = w.state.actors[e.who], by = e.by ? w.state.actors[e.by] : undefined;
      if (!v?.fb || !by || by.fb || by.off?.bent || e.fall || (m.phase !== "live" && m.phase !== "restart" && m.phase !== "goal_pause")) return null;
      if (Math.abs(v.x) > HL + 3 || Math.abs(v.y) > HW + 3) return null;
      if (mem.killAt !== undefined && e.t - mem.killAt < 60 * 9) return null;
      mem.killAt = e.t;
      return { key: "kill_pitch", rank: 4, weird: 2, who: e.who };
    }
    case "fb_emergency_keeper": return { key: "keeper_emergency", rank: 3, weird: 1, who: e.id };
    case "fb_added": return { key: "added", rank: 2 };
    case "fb_period_end":
      if (e.period === 1) return { key: "end_ht", rank: 5, tag };
      if (e.period === 2) return m.score[0] === m.score[1] && m.cfg.knockout ? { key: "end_ft_et", rank: 5 } : { key: "end_ft", rank: 5, tag };
      if (e.period === 4 && m.score[0] === m.score[1]) return { key: "end_et_pens", rank: 5 };
      return null;
    case "fb_shootout_start": mem.dry = 0; return { key: "shoot_start", rank: 5 };
    case "fb_shootout_kick": {
      // Whose kick, whether it went in, and the count: a shoot-out has to be followable by ear.
      mem.dry = e.scored ? 0 : mem.dry + 1;
      const pk = Array.isArray(e.tally) ? `pk_${e.tally[0]}_${e.tally[1]}` : undefined;
      return { key: mem.dry === 3 ? "shoot_run" : `shoot_${e.scored ? "in" : "miss"}_${side(e.team)}`, rank: 5, who: e.by, tag: pk };
    }
    case "fb_match_end": { const pens = m.shootout ? "_pens" : ""; return e.winner === 0 ? { key: `match_eng${pens}`, rank: 5 } : e.winner === 1 ? { key: `match_opp${pens}`, rank: 5 } : null; }
    case "fb_ref_distracted": return { key: "ref_distracted", rank: 3, who: m.officials.referee };
    case "fb_ref_down": return e.card ? null : { key: "ref_down", rank: 4, weird: 1, who: m.officials.referee };
    // (Over the body of the last one, authority.ts refKilled: he has to take the whistle off him first.)
    // (The linesman, with the first one dead: owner, 5 Dec. He has dropped the flag for the whistle.)
    case "fb_ref_replaced": if (m.officials.assistants.includes(e.referee) && (w.state.stadium?.flags.fsRefKills ?? 0) >= 1) return { key: "ref_assistant", rank: 5, weird: 2, who: e.referee };
      return { key: "ref_replaced", say: m.refKilled ? "ref_replaced_dead" : undefined, rank: 4, weird: 1, who: e.referee };
    // The card held up to a man with a blade, or on the KILL talk, who isn't going (authority.ts defies).
    // (The bent referee's red to one of the side he's paid for: out of the wrong pocket. Stadium/script.ts.)
    case "fb_ref_defied": return { key: "ref_defied", say: w.state.actors[e.on]?.off?.bent?.team === e.team ? "ref_defied_bent" : e.blade ? "ref_defied_blade" : undefined, rank: 5, weird: 2, who: e.by };
    case "fb_ball_hit": {
      // (A steward or a cameraman stood a pace behind the line is not news; somebody on the grass is.)
      const hit = w.state.actors[e.actor];
      if (!hit || (!hit.off && (Math.abs(hit.x) > HL || Math.abs(hit.y) > HW))) return null;
      // (Nor the first-aiders on with the stretcher: they are meant to be there. stadium/stretchers.ts)
      if (hit.npc?.job === "cleanup") return null;
      // (Grozz in the black is the referee as far as the booth knows: he isn't an intruder, he's a referee who's been hit.)
      if (!hit.off && hit.id === w.state.stadium?.pc && appearance(w.state, hit).role === "referee") return { key: "ball_hit_grozz_ref", rank: 3, weird: 1, who: e.actor };
      return hit.off ? { key: "ball_hit_ref", rank: 1, p: 0.5 } : { key: "ball_hit_intruder", rank: 3, weird: 1, who: e.actor };
    }
    // (A streaker: the line about him says play has stopped. "We have not been told why" went over a naked man.)
    case "fb_halted": if (e.reason === "var" || e.reason === "streaker" || e.reason === "ref_killed") return null; return { key: e.reason === "dog" ? "halt_dog" : e.reason === "intruder" ? "halt_intruder" : e.reason === "smoke" ? "halt_smoke" : e.reason === "impostor" ? "halt_impostor" : "halt", rank: 4, weird: e.reason ? 1 : 0 };
    case "fb_resumed": return { key: "resumed", rank: 1 };
    case "fb_dead_ball_net": return { key: "dead_net", rank: 3 };
    // ---- Special footballs. ----
    // (An exploding ball one of theirs is about to take: said when he stands over it, below, not twice.)
    case "fb_ball_in": return e.kind === "exploding" && e.team === 1 && !e.second ? null : ["exploding", "magnetic", "chocolate"].includes(e.kind) ? { key: `ball_${e.kind}`, rank: 3, weird: 1 } : null;
    case "fb_ball_ticking": return { key: "ball_exploding", rank: 4, weird: 1, who: e.by };
    case "fb_ball_exploded": return { key: "exploded", rank: 4, weird: 2, who: e.by };
    case "fb_ball_pulled": return { key: "pulled", rank: 4, weird: 1 };
    case "fb_choc_bite": return { key: "choc_bite", rank: 3, weird: 1 };
    case "fb_second_end": return e.kind === "chocolate" && e.why === "eaten" ? { key: "choc_gone", rank: 2 } : null;
    case "fb_intruder_kick": return w.state.actors[e.actor]?.fb ? null : { key: "intruder_kick", rank: 3, weird: 1, who: e.actor };
    // ---- Preparations (stadium/preparations.ts, WP7). ----
    case "fb_spring_leap": return { key: "spring_leap", rank: 2, p: 0.35, weird: 1, who: e.by };
    case "fb_spring_fall": return { key: "spring_fall", rank: 2, p: 0.6, weird: 1, who: e.by };
    case "fb_spring_header": return { key: "spring_header", rank: 2, p: 0.4, who: e.by };
    // (A goal's own celebration, prep.ts celebrateGoal: the goal is the call. "For the pass" went over a goal.)
    case "fb_celebrate": if (e.why === "goal") return null;
      return e.kind === "pile" ? { key: "celebrate_pile", rank: 2, p: 0.3, weird: 1, who: e.by } : e.why === "nothing" ? { key: "celebrate_nothing", rank: 2, p: 0.2, weird: 1, who: e.by } : { key: "celebrate_pass", rank: 2, p: 0.12, who: e.by };
    case "fb_polite": return { key: "polite", rank: 2, p: 0.35, who: e.by };
    case "fb_pass_chain": return { key: "pass_chain", rank: 2, p: 0.7, who: m.ball.owner ?? undefined };
    // (DISCIPLINE: a man stood still in his place as it goes past him. The camera's, not the booth's: no lines.)
    case "fb_drill": return { key: "drill_hold", rank: 2, p: 0, who: e.by };
    case "fb_greedy": return { key: "greedy", rank: 2, p: 0.6, who: e.by };
    // VAR on a man done to death (authority.ts conductReview): it looks, and finds no law against it.
    case "fb_var_start": return e.what === "penalty" ? null : e.what === "conduct" ? { key: "var_conduct", rank: 5, weird: 2, who: e.on ?? e.by } : { key: "var_start", rank: 5, weird: 1, who: m.officials.referee };
    // (Partway through that look, while the strap goes through the procedure: a line about the procedure.)
    case "fb_var_check": return e.conduct && e.n === 2 ? { key: "var_check", rank: 3, p: 0.9 } : null;
    // An England man gone to the VAR room (varraid.ts): off down the tunnel, the room's feed, and the verdict nobody gave.
    case "fb_var_raid": return e.stage === "run" ? { key: "var_raid_run", rank: 5, weird: 2, who: e.by } : e.stage === "dead" ? { key: "var_raid_dead", rank: 5, weird: 3 } : null;
    case "fb_var_end": if (e.raid) return { key: "var_raid_end", rank: 5, weird: 2 };
      if (e.conduct) return { key: "var_conduct_end", rank: 5, weird: 2, who: e.on ?? e.by }; return e.pen ? (e.given ? null : { key: "var_pen_off", rank: 5, weird: 1, who: m.officials.referee }) : e.given ? { key: "var_given", rank: 4 } : { key: "var_off", rank: 5, weird: 1, who: m.officials.referee };
    case "fb_orbit": return { key: "orbit", rank: 4, weird: 2, who: e.by };
    case "fb_orbit_back": return { key: "orbit_back", rank: 2, who: e.by };
    case "fb_trampoline": return { key: "trampoline", rank: 3, p: 0.35, weird: 1, who: e.by };
    case "prep_seen": return (e.team === 0 || e.team === 1) ? { key: `pr_${e.machine === "springs" ? "springs" : e.machine === "party" ? "party" : e.kind}_${side(e.team)}`, rank: 3, weird: 1 } : null;
    // ---- From the stadium round the match. ----
    // The match as a story (stadium/story.ts): Portugal's manager at the second ball, and his own men at the third.
    case "story_pleas": return { key: "pleas", rank: 4, weird: 1 };
    case "story_mutiny": return { key: "mutiny", rank: 5, weird: 2, who: e.by };
    case "story_mutiny_done": return { key: "mutiny_done", rank: 5, weird: 2, who: e.by };
    case "story_burgers": return { key: "burgers", rank: 5, weird: 2 };
    case "story_burgers_go": return { key: "burgers_go", rank: 5, weird: 2, who: e.men?.[0] };
    case "story_flash": return { key: "flash", rank: 5, weird: 2, who: e.by };
    case "story_flash_card": return { key: "flash_card", rank: 4, weird: 1, who: e.by };
    case "story_brains": return { key: "brains", rank: 5, weird: 2, who: e.by };
    case "story_hugs": return { key: "hugs", rank: 4, weird: 1, who: e.by };
    case "story_dance": return { key: "dance", rank: 3, weird: 1, who: e.by };
    case "story_comeout": return { key: "comeout", rank: 5, weird: 2, who: e.by };
    case "story_couple": return { key: "couple", rank: 5, weird: 2, who: e.by };
    case "story_invader": return { key: e.shot ? "invader" : "invader_brawl", rank: 4, weird: 1, who: e.on };
    case "story_invader_shot": return { key: "invader_shot", rank: 5, weird: 2 };
    case "story_gibs": return { key: "gibs", rank: 5, weird: 2, who: e.who?.[0] };
    // Two referees dead: no rules at all from here to the final whistle (fstates.ts).
    case "anarchy": return { key: "anarchy", rank: 5, weird: 2 };
    case "noref": return e.on ? { key: "noref_on", rank: 5, weird: 2 } : { key: "noref_off", rank: 5 };
    case "fstate_seen": return e.id === "biased" ? { key: "st_biased", rank: 3, weird: 1 } : STATES.has(e.id) && (e.team === 0 || e.team === 1) ? { key: `st_${e.id}_${side(e.team)}`, rank: 3, weird: 1 } : null;
    // A side that drank something: men on their knees on the grass, in waves (fstates.ts). The first man, the back
    // line all at once (or a second man), and after that the state of the pitch; and the ones who get up and play on.
    case "sick_wave": {
      if (e.team !== 0 && e.team !== 1) return null;
      const who = Array.isArray(e.who) ? e.who[0] : undefined;
      return e.wave === 1 ? { key: `heave_first_${side(e.team)}`, rank: 4, weird: 1, who } : e.wave === 2 ? { key: `heave_${e.line ? "four" : "second"}_${side(e.team)}`, rank: 4, weird: e.line ? 2 : 1, who } : { key: `heave_more_${side(e.team)}`, rank: 3, weird: 1, who };
    }
    case "sick_up": return e.off || (e.team !== 0 && e.team !== 1) ? null : { key: `heave_carry_${side(e.team)}`, rank: 2, p: 0.5, who: e.id };
    case "two_refs": return { key: "two_refs", rank: 4, weird: 1 };
    // Grozz as the referee (stadium/refmode.ts): the penalty out of nothing, the whistle long before time.
    case "impostor_ruling": {
      const early = e.early ? (e.kind === "halftime" ? "early_halftime" : e.score && e.score[0] > e.score[1] ? "early_fulltime_eng" : "early_fulltime_lose") : null;
      return { key: early ?? (e.kind === "penalty" ? "impostor_pen" : "impostor_ruling"), rank: 5, weird: early ? 3 : 2, who: e.by };
    }
    case "ref_mobbed": return { key: "ref_mobbed", rank: 3, weird: 1, who: e.by, p: 0.7 };
    case "ref_rage": return e.stage === "go" ? { key: "ref_rage", rank: 5, weird: 2, who: e.by } : null;
    case "ref_kills_player": return { key: "ref_kills_player", rank: 5, weird: 3, who: e.on };
    // A naked man on the pitch (stadium/naked.ts): it stops the match, so it is called as a big thing; while he is
    // still out there they come back to it; and then how it ended. (Not also as "a supporter is on the pitch".)
    case "streak": return { key: "streak", rank: 4, weird: 1 };
    case "streak_on": return { key: "streak", rank: 3 };
    case "streak_over": return { key: e.caught ? "streak_caught" : "streak_away", rank: 4 };
    case "pitch_invasion": if (w.state.actors[e.who]?.naked) return null; return { key: "invasion", rank: 3, weird: 1, who: e.who };
    case "twelfth_man": return { key: "twelfth", rank: 4, weird: 1 };
    case "joined_match": return { key: "joined", rank: 3, weird: 1 };
  }
  return null;
}
