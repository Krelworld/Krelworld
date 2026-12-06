// The action replay (owner, 6 Dec: "Goals aren't shown on-screen"; research, docs/research/broadcast-direction.md
// rules 7 to 9). The last twelve seconds of the pitch are kept: everyone on it (a copy of each
// man as he was) and the ball. A replay stops the match and plays a stretch of that back, slower, by putting those
// copies in the world for the length of one drawing and taking them out again straight after. The match itself is
// never touched: nothing steps while it plays, and every man, the ball and the clock are given back as they were.
import type { World } from "../core/world";
import type { Actor } from "../core/types";
import { HL, HW } from "../football/config";

interface Frame { tick: number; ball: Record<string, unknown>; men: Map<string, Actor> }
export interface ReplayOn {
  frames: Frame[]; t: number; rate: number; span: number; label: string;
  /** Real ms still to hold on the last picture once it gets there (the ball in the net, the man on the ground). */
  hold: number;
  /** Who the picture stays on (a copy's id), or the ball. */
  focus?: string;
  /** Keep the ball in the picture with the man (a goal: the scorer and his strike); or a fixed place (the blast). */
  ball?: boolean; spot?: { x: number; y: number };
  /** What it was a replay of: a goal, a killing. */
  of: string;
}

// (Fifteen times a second, the moves in between filled in; twenty seconds of it: a goal's replay starts after the
// live pictures of it, about five seconds on, and a killing's may wait for a story beat to finish.)
const EVERY = 4, KEEP = 20 * 60;
/** How far back a replay can reach, in ticks. */
export const REPLAY_KEEP = KEEP;

export class Replay {
  private buf: Frame[] = [];
  on: ReplayOn | null = null;
  private saved: { actors: Map<string, Actor | undefined>; ball: Record<string, unknown>; tick: number } | null = null;
  /** When the last one finished (one at a time, and not one straight after another). */
  endedAt = -1e9;

  /** After each step of the match, while it is being played (every fourth tick is kept). */
  record(w: World): void {
    const s = w.state, m = s.match;
    if (!m || m.phase === "pre" || m.phase === "break" || m.phase === "finished" || this.on) return;
    if (s.tick % EVERY) return;
    const men = new Map<string, Actor>();
    for (const id in s.actors) {
      const a = s.actors[id];
      if (a.hiddenIn || Math.abs(a.x) > HL + 7 || Math.abs(a.y) > HW + 5) continue;
      men.set(id, { ...a, fb: a.fb ? { ...a.fb } : a.fb } as Actor);
    }
    this.buf.push({ tick: s.tick, ball: { ...m.ball }, men });
    while (this.buf.length && this.buf[0].tick < s.tick - KEEP) this.buf.shift();
  }
  clear(): void { this.buf = []; this.on = null; }

  /** Play back from `from` ticks ago to `to` ticks ago, at `rate` (0.5: half speed). False if there's too little kept. */
  start(w: World, o: { from: number; to?: number; rate: number; span: number; focus?: string; ball?: boolean; spot?: { x: number; y: number }; label?: string; of: string; hold?: number }): boolean {
    const now = w.state.tick, frames = this.buf.filter((f) => f.tick >= now - o.from && f.tick <= now - (o.to ?? 0));
    if (frames.length < 8 || this.on) return false;
    this.on = { frames, t: frames[0].tick, rate: o.rate, span: o.span, focus: o.focus, ball: o.ball, spot: o.spot, label: o.label ?? "REPLAY", of: o.of, hold: o.hold ?? 0 };
    return true;
  }
  /** Real time passing: the replay's own clock, in ticks. True while it is still playing. */
  advance(dms: number): boolean {
    const r = this.on;
    if (!r) return false;
    const end = r.frames[r.frames.length - 1].tick;
    // (It ended as the ball reached the line: the critic saw the attack and never the ball in the net. Round 2, 6 Dec.
    // Now it runs on past it, and stays on the last picture a moment.)
    if (r.t >= end) { r.t = end; r.hold -= dms; if (r.hold > 0) return true; this.on = null; this.endedAt = performance.now(); return false; }
    r.t += (dms / 1000) * 60 * r.rate;
    return true;
  }
  /** Where the picture should be: the man it is on, or the ball, as they were at this moment of the replay. */
  focusAt(): { x: number; y: number; span?: number } | null {
    const r = this.on;
    if (!r) return null;
    if (r.spot) return { ...r.spot };
    const [f0, f1, k] = this.pair(r);
    const a0 = r.focus ? f0.men.get(r.focus) : undefined, a1 = r.focus ? f1.men.get(r.focus) : undefined;
    const b0 = f0.ball as { x: number; y: number }, b1 = f1.ball as { x: number; y: number };
    const bx = b0.x + (b1.x - b0.x) * k, by = b0.y + (b1.y - b0.y) * k;
    if (a0) {
      const ax = a0.x + ((a1?.x ?? a0.x) - a0.x) * k, ay = a0.y + ((a1?.y ?? a0.y) - a0.y) * k;
      if (!r.ball) return { x: ax, y: ay };
      // The man and the ball both, while they're within reach of one picture; the ball once it has gone beyond that.
      const d = Math.hypot(bx - ax, by - ay);
      if (d < 26) { const g = Math.max(0, (d - 20) / 6), mx = (ax + bx) / 2, my = (ay + by) / 2, sp = Math.max(r.span, Math.min(28, d * 1.15 + 8)); return { x: mx + (bx - mx) * g, y: my + (by - my) * g, span: sp + (r.span - sp) * g }; }
    }
    return { x: bx, y: by };
  }
  private pair(r: ReplayOn): [Frame, Frame, number] {
    let i = 0;
    while (i < r.frames.length - 2 && r.frames[i + 1].tick <= r.t) i++;
    const f0 = r.frames[i], f1 = r.frames[Math.min(i + 1, r.frames.length - 1)];
    const k = f1.tick > f0.tick ? Math.max(0, Math.min(1, (r.t - f0.tick) / (f1.tick - f0.tick))) : 0;
    return [f0, f1, k];
  }
  /** Put the copies in for one drawing. Always followed by `restore`. */
  apply(w: World): void {
    const r = this.on, s = w.state, m = s.match;
    if (!r || !m || this.saved) return;
    const [f0, f1, k] = this.pair(r);
    const actors = new Map<string, Actor | undefined>();
    for (const [id, a0] of f0.men) {
      const a1 = f1.men.get(id);
      actors.set(id, s.actors[id]);
      s.actors[id] = a1 ? { ...a0, x: a0.x + (a1.x - a0.x) * k, y: a0.y + (a1.y - a0.y) * k } : a0;
    }
    const b0 = f0.ball as { x: number; y: number; z: number }, b1 = f1.ball as { x: number; y: number; z: number };
    this.saved = { actors, ball: { ...m.ball }, tick: s.tick };
    Object.assign(m.ball, b0, { x: b0.x + (b1.x - b0.x) * k, y: b0.y + (b1.y - b0.y) * k, z: b0.z + (b1.z - b0.z) * k });
    s.tick = Math.round(r.t);
  }
  restore(w: World): void {
    const sv = this.saved, s = w.state, m = s.match;
    if (!sv) return;
    this.saved = null;
    for (const [id, a] of sv.actors) { if (a) s.actors[id] = a; else delete s.actors[id]; }
    if (m) { for (const k of Object.keys(m.ball)) if (!(k in sv.ball)) delete (m.ball as unknown as Record<string, unknown>)[k]; Object.assign(m.ball, sv.ball); }
    s.tick = sv.tick;
  }
}
