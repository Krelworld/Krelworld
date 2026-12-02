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
}
/** An event nobody watching could miss: the booth must never be silent on one of these. */
export const obvious = (c: Cue): boolean => c.rank >= 3 && c.p === undefined;

const STATES = new Set(["hyper", "lethargic", "confused", "sick", "late", "kitchaos", "motivated"]);

export function present(e: GameEvent, w: World): Cue | null {
  // (After the final whistle the view asks for its own lines: the pitch full of supporters, and what follows.)
  if (e.type === "after") return { key: e.key, rank: 5 };
  const m = w.state.match;
  if (!m || (m.phase === "pre" && e.type !== "fb_period_start")) return null;
  const side = (t: number) => (t === 0 ? "eng" : "opp");
  // (In a shoot-out each kick is called once, as a kick: not also as a save or a miss.)
  if (m.phase === "shootout" && /^fb_(save|miss|woodwork|shot|block)$/.test(e.type)) return null;
  const tag = `sc_${m.score[0]}_${m.score[1]}`;
  switch (e.type) {
    case "fb_period_start": return { key: e.period === 1 ? "start_1" : e.period === 2 ? "start_2" : e.period === 3 ? "start_et" : "start_et2", rank: 5 };
    case "fb_goal":
      if (e.late) return { key: "goal_late", rank: 5, weird: 2, tag };
      if (e.legit && e.by === "pc") return { key: "goal_pc", rank: 5, weird: 2, who: e.by, tag };
      if (!e.legit) return { key: "goal_odd", rank: 5, weird: 2, tag };
      return { key: e.og ? (e.team === 0 ? "og_opp" : "og_eng") : `goal_${side(e.team)}`, rank: 5, who: e.by, tag };
    case "fb_no_goal": return { key: e.reason === "unrecognised" ? "nogoal_unrec" : "nogoal_dis", rank: 5, weird: 1 };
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
    case "fb_bolted": return { key: "bolted", rank: 4, weird: 1, who: e.id };
    case "fb_pulled_up": return { key: "pulled_up", rank: 2, who: e.id };
    case "fb_save": return { key: e.held ? "held" : "save", rank: 1, p: 0.45 };
    case "fb_miss": return { key: "miss", rank: 1, p: 0.4 };
    case "fb_woodwork": return { key: e.bar ? "bar" : "post", rank: 2 };
    case "fb_foul":
      if (e.phantom) return e.penalty ? { key: "phantom_pen", rank: 5, weird: 1 } : { key: "phantom_fk", rank: 3, weird: 1 };
      if (e.card === "red") return { key: "red", rank: 5, who: e.by };
      if (e.card === "second_yellow") return { key: "second_yellow", rank: 5, who: e.by };
      if (e.penalty) return { key: `pen_${side(e.team === 0 ? 1 : 0)}`, rank: 5 };
      if (e.card === "yellow") return { key: "yellow", rank: 3, who: e.by };
      return { key: "freekick", rank: 1, p: 0.2 };
    case "fb_foul_missed": return (e.severity ?? 0) > 0.7 ? { key: "foul_missed", rank: 2 } : null;
    case "fb_offside": return e.wrong ? { key: "offside_wrong", rank: 2 } : { key: "offside", rank: 1, p: 0.35 };
    case "fb_injury": return e.leaves ? { key: "injury_off", rank: 3, who: e.id } : { key: "injury_down", rank: 2, who: e.id };
    case "fb_sub": return e.reason === "arrested" ? { key: "sub_arrested", rank: 3, weird: 1 } : { key: "sub", rank: 1, p: 0.6 };
    case "fb_removed": return { key: e.reason === "arrested" ? "removed_arrested" : "removed", rank: 4, weird: 1, who: e.id };
    case "fb_emergency_keeper": return { key: "keeper_emergency", rank: 3, weird: 1, who: e.id };
    case "fb_added": return { key: "added", rank: 2 };
    case "fb_period_end":
      if (e.period === 1) return { key: "end_ht", rank: 5, tag };
      if (e.period === 2) return m.score[0] === m.score[1] && m.cfg.knockout ? { key: "end_ft_et", rank: 5 } : { key: "end_ft", rank: 5, tag };
      if (e.period === 4 && m.score[0] === m.score[1]) return { key: "end_et_pens", rank: 5 };
      return null;
    case "fb_shootout_start": return { key: "shoot_start", rank: 5 };
    case "fb_shootout_kick": return { key: e.scored ? "shoot_in" : "shoot_miss", rank: 5, who: e.by };
    case "fb_match_end": return e.winner === 0 ? { key: "match_eng", rank: 5 } : e.winner === 1 ? { key: "match_opp", rank: 5 } : null;
    case "fb_ref_distracted": return { key: "ref_distracted", rank: 3, who: m.officials.referee };
    case "fb_ref_down": return { key: "ref_down", rank: 4, weird: 1, who: m.officials.referee };
    case "fb_ref_replaced": return { key: "ref_replaced", rank: 4, weird: 1, who: e.referee };
    case "fb_ball_hit": {
      // (A steward or a cameraman stood a pace behind the line is not news; somebody on the grass is.)
      const hit = w.state.actors[e.actor];
      if (!hit || (!hit.off && (Math.abs(hit.x) > HL || Math.abs(hit.y) > HW))) return null;
      return hit.off ? { key: "ball_hit_ref", rank: 1, p: 0.5 } : { key: "ball_hit_intruder", rank: 3, weird: 1, who: e.actor };
    }
    case "fb_halted": return { key: e.reason === "dog" ? "halt_dog" : e.reason === "intruder" ? "halt_intruder" : e.reason === "smoke" ? "halt_smoke" : e.reason === "impostor" ? "halt_impostor" : "halt", rank: 4, weird: e.reason ? 1 : 0 };
    case "fb_resumed": return { key: "resumed", rank: 1 };
    case "fb_dead_ball_net": return { key: "dead_net", rank: 3 };
    // ---- Special footballs. ----
    case "fb_ball_in": return ["exploding", "magnetic", "decoy", "chocolate"].includes(e.kind) ? { key: `ball_${e.kind}`, rank: 3, weird: 1 } : null;
    case "fb_ball_exploded": return { key: "exploded", rank: 4, weird: 2, who: e.by };
    case "fb_ball_pulled": return { key: "pulled", rank: 4, weird: 1 };
    case "fb_decoy_goal": return { key: "decoy_goal", rank: 4, weird: 1 };
    case "fb_decoy_ruled": return { key: e.official ? "decoy_no_official" : "decoy_no_nobody", rank: 5 };
    case "fb_choc_bite": return { key: "choc_bite", rank: 3, weird: 1 };
    case "fb_second_end": return e.kind === "decoy" && e.why === "out" ? { key: "decoy_out", rank: 2 } : e.kind === "chocolate" && e.why === "eaten" ? { key: "choc_gone", rank: 2 } : null;
    case "fb_intruder_kick": return w.state.actors[e.actor]?.fb ? null : { key: "intruder_kick", rank: 3, weird: 1, who: e.actor };
    // ---- From the stadium round the match. ----
    case "noref": return e.on ? { key: "noref_on", rank: 5, weird: 2 } : { key: "noref_off", rank: 5 };
    case "fstate_seen": return e.id === "biased" ? { key: "st_biased", rank: 3, weird: 1 } : STATES.has(e.id) && (e.team === 0 || e.team === 1) ? { key: `st_${e.id}_${side(e.team)}`, rank: 3, weird: 1 } : null;
    case "two_refs": return { key: "two_refs", rank: 4, weird: 1 };
    case "impostor_ruling": return { key: "impostor_ruling", rank: 5, weird: 2, who: e.by };
    case "streak": return { key: "streak", rank: 3, weird: 1 };
    case "pitch_invasion": return { key: "invasion", rank: 3, weird: 1, who: e.who };
    case "twelfth_man": return { key: "twelfth", rank: 4, weird: 1 };
    case "joined_match": return { key: "joined", rank: 3, weird: 1 };
  }
  return null;
}
