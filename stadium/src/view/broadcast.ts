// The broadcast camera (WP6). While Grozz sits and watches, the match is shown as television shows it: the
// camera on the ball, and cuts to whoever the moment belongs to (the scorer; England's keeper when he is beaten; the man
// being booked; the player running for the tunnel; the place the ball went off). It goes by the presentation
// director's ranks (football/present.ts), the same ones the commentary goes by.
//
// The director's rules: one shot at a time; a shot gives way only to something that ranks higher; whatever
// else happens meanwhile is not queued up to be shown afterwards (simultaneous effects are never shown one
// after another); a cut is a cut, not a pan; and none of it happens unless he is sat watching. When he is on
// the pitch, or anywhere else, the camera stays with him.
import type { GameEvent } from "../core/bus";
import type { World } from "../core/world";
import { present, type Rank } from "../football/present";
import { playing } from "../football/util";
import { HL, HW } from "../football/config";

interface Part { who?: string; at?: { x: number; y: number }; span: number; ms: number }
export interface Shot { x: number; y: number; span: number }

export class Broadcast {
  private plan: { rank: Rank; parts: Part[]; i: number; until: number; key: string } | null = null;
  private cutFlag = false;
  private smallAt = -1e9;
  /** The last blow by a man Grozz got at that was shown close (owner, 3 Dec: "events that you have triggered need
   *  to be shown on screen ... players attacking each other"). */
  private blowAt = -1e9;
  /** When the picture last changed, and until when nothing short of a goal may change it again (owner, 3 Dec: the
   *  view "flashes through three or four views"). A shot is held a second and a half before anything but a goal
   *  takes it over; back on the ball, it stays there two seconds; sitting down, three. */
  private cutAt = -1e9;
  private quietUntil = -1e9;
  quiet(now: number, ms: number): void { this.quietUntil = Math.max(this.quietUntil, now + ms); }
  /** For the QA log: what was shown. */
  shown: { key: string; rank: Rank; at: number }[] = [];

  hear(e: GameEvent, w: World, now: number, speed: number, watching: boolean): void {
    if (!watching) return;
    const c0 = present(e, w) ?? (e.type === "fb_headstamp" && e.n === 0 ? { key: "stamp_go", rank: 5 as Rank, who: e.on } : null), m = w.state.match;
    // (A man walking off or carried off: if the ball goes at goal meanwhile, back to the ball. The tunnel was on
    // screen under "Skewed away from goal". Critic, 3 Dec.)
    if (this.plan && /^(removed|injury_off|bolted)/.test(this.plan.key) && /^fb_(shot|miss|save|woodwork|block|goal|assault|foul)$/.test(e.type)) { this.plan = null; this.cutFlag = true; this.cutAt = now; }
    if (!c0 || !m || c0.rank < 2) return;
    // A blow: the first, and then one every quarter of a minute, shown close whatever else is on (at 4x too);
    // the rest when there's nothing better, like any heavy challenge.
    // A stabbing: close and held, over anything (critic, 3 Dec: from the seat it was a man crouched in blood, wide).
    // (And the boot coming down on a man's head, the first cut at a body: the same, close and held.)
    const stab = e.type === "fb_stabbed" || (e.type === "fb_headstamp" || e.type === "fb_mutilate") && e.n === 0 || (e.type === "fb_assault" && !!e.referee);
    const c = stab ? { ...c0, rank: 5 as Rank } : c0.key === "assault" && now - this.blowAt > 15000 ? { ...c0, rank: 4 as Rank } : c0;
    // (The paid referee booking the body he has just made, over the stamp's own shot on the same spot; one of ours off
    // to the VAR room, over the shot of what VAR is looking at.)
    if (this.plan && c.rank <= this.plan.rank && c.key !== "bent_corpse" && c.key !== "var_raid_run" && c.key !== "ref_defied") return;
    if (c.rank < 4 && (now < this.quietUntil || now - this.cutAt < (this.plan ? 1500 : 2000))) return;
    // Fast-forwarding: only what matters, and briefly.
    if (speed >= 4 && c.rank < 4) return;
    const who = c.who, k = c.key, parts: Part[] = [];
    const keeper = (t: 0) => playing(w.state, m, t).find((a) => a.fb!.role === "GK")?.id;
    // (England's goal stays on the scorer: the keeper he beat stands in front of a stand that is not reacting.)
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
    else if (/^(goal_(eng|opp)(_lead|_level)?|pen_in_(eng|opp)|og_(eng|opp)|goal_pc)$/.test(k)) {
      const ours = /^(goal_eng|pen_in_eng|og_opp|goal_pc)/.test(k), b = m.ball, pt = m.party;
      // (The stand shot: its back rows at the top of the picture, the pile of them at the bottom, clear of the buttons.
      // Film, 4 Dec: aimed at the stand alone, the celebration was a pair of boots under "Stand up".)
      const sd = pt && pt.y > 0 ? 1 : -1, deep = pt ? Math.abs(pt.y - sd * (HW + 14)) : 0, wide = Math.max(1, Math.min(1.35, deep / 29.6));
      const stand = { x: Math.max(-22, Math.min(22, pt ? pt.x : b.x * 0.6)), y: pt ? pt.y + sd * 10.6 * wide : sd * (HW + 5) };
      // (On the ball itself, close: from the edge of the box, a white ball in a white net was a few pixels at the frame's
      // edge. Film, 4 Dec.)
      parts.push({ at: { x: Math.sign(b.x || 1) * (HL + 0.2), y: b.y }, span: 8, ms: 1200 });
      if (ours) parts.push({ who, span: 13, ms: 3500 }, { at: stand, span: 21 * wide, ms: 1500 });
      // (Theirs: the scorer, and England's keeper picking it out; no stand of ours is jumping.)
      else { parts.push({ who, span: 13, ms: 2600 }); const g = keeper(0); if (g) parts.push({ who: g, span: 12, ms: 1600 }); }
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
    else if (/^(ref_down|ref_distracted|ref_replaced|impostor_ruling)$/.test(k)) parts.push({ who, span: 15, ms: 2500 });
    else if (/^(ball_hit_intruder|intruder_kick|invasion)$/.test(k)) parts.push({ who, span: 16, ms: 2800 });
    else if (k === "noref_on") parts.push({ at: { x: 0, y: 0 }, span: 60, ms: 3500 });
    // The preparations' (WP7): a man in the air, a pile, a man going over the boards, the routine, VAR.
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
    else if (k === "routine") parts.push({ who, span: 18, ms: 4500 });
    else if (/^(var_start|var_off|var_pen_off|gridlock)$/.test(k)) parts.push({ who, span: 15, ms: 2600 });
    else if (/^(st|pr)_.*_(eng|opp)$/.test(k)) {
      // A side that has been got at: the nearest of them to the ball, close enough to see what is wrong with him.
      const t = k.endsWith("_eng") ? 0 : 1, b = m.ball;
      const near = playing(w.state, m, t).filter((a) => a.fb!.role !== "GK").sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0];
      if (near) parts.push({ who: near.id, span: 14, ms: 2600 });
    }
    const ok = parts.filter((p) => p.at || (p.who && w.state.actors[p.who]));
    // (Something that matters more than what's on, with no shot of its own, a penalty given: back to the ball, not
    // the tunnel left up under "The visitors will have a penalty". Critic, 3 Dec.)
    if (!ok.length) { if (this.plan && c.rank > this.plan.rank) { this.plan = null; this.cutFlag = true; this.cutAt = now; } return; }
    for (const p of ok) p.ms /= Math.max(1, Math.min(speed, 3));
    this.plan = { rank: c.rank, parts: ok, i: 0, until: now + ok[0].ms, key: k };
    this.cutFlag = true; this.cutAt = now;
    if (k === "assault") this.blowAt = now;
    // (The card held up to him: over anything, but the killing that follows takes it over with its own close shot.)
    if (k === "ref_defied") this.plan.rank = 4;
    this.shown.push({ key: k, rank: c.rank, at: now });
  }

  /** The shot for this frame, or null for the ordinary camera on the ball. */
  frame(w: World, now: number, watching: boolean): Shot | null {
    const p = this.plan;
    if (!p) return null;
    if (!watching) { this.plan = null; return null; }
    while (now >= p.until) {
      p.i++; this.cutFlag = true; this.cutAt = now;
      if (p.i >= p.parts.length) { this.plan = null; return null; }
      p.until += p.parts[p.i].ms;
    }
    const part = p.parts[p.i], a = part.who ? w.state.actors[part.who] : undefined;
    if (part.at) return { ...part.at, span: part.span };
    if (!a || a.hiddenIn) { this.plan = null; this.cutFlag = true; return null; }
    // (Gone off the pitch into the tunnel or the dugout: back to the ball, not a held shot of an empty doorway.
    // Critic, 3 Dec.)
    if (/^(removed|injury_off|bolted|red|second_yellow)/.test(p.key ?? "") && (Math.abs(a.x) > HL + 3 || Math.abs(a.y) > HW + 3)) { this.plan = null; this.cutFlag = true; this.cutAt = now; return null; }
    // A man in the air on springs: look up with him (a height reads on screen as a distance up the pitch).
    const l = a.fb?.leap, t = w.state.tick;
    if (l && l.until > t) { const k = (t - l.from) / Math.max(1, l.until - l.from); return { x: a.x, y: a.y - l.h * 4 * k * (1 - k) * 0.9, span: part.span }; }
    return { x: a.x, y: a.y, span: part.span };
  }
  /** True once after every change of shot: the camera jumps, it does not travel. */
  takeCut(): boolean { const c = this.cutFlag; this.cutFlag = false; return c; }
  get on(): boolean { return !!this.plan; }
  reset(): void { this.plan = null; this.cutFlag = false; }
}
