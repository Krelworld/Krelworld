import { fpSound } from "./fpSounds";

/**
 * First person: a style meter. Kills fill it, and messier, more varied ones fill it faster: a head popped, a body
 * halved, a limb off, a staggered enemy finished, several at once, and above all NOT doing the same thing with the
 * same weapon over and over (that goes stale). It drains when nothing's happening and takes a knock when you're
 * hit. It's only for show: it changes nothing about the fight.
 *
 * It carries on from room to room, and starts again when first person is switched off.
 */

const SW = 960;

const RANKS: Array<{ at: number; name: string; col: string }> = [
  { at: 0, name: "", col: "#ffffff" },
  { at: 120, name: "DAMP", col: "#9ca3af" },
  { at: 340, name: "CHEEKY", col: "#7dd3fc" },
  { at: 700, name: "FILTHY", col: "#86efac" },
  { at: 1200, name: "UNHINGED", col: "#fbbf24" },
  { at: 1900, name: "KRELTASTIC", col: "#f472b6" },
];
const TOP = 2600;

const WHAT: Record<string, { text: string; pts: number; kill?: boolean; quiet?: boolean }> = {
  kill: { text: "KILL", pts: 60, kill: true },
  kill_head: { text: "HEAD POPPED", pts: 120, kill: true },
  kill_halved: { text: "HALVED", pts: 140, kill: true },
  kill_burst: { text: "MINCED", pts: 90, kill: true },
  kill_sword: { text: "SLICED", pts: 95, kill: true },
  limb: { text: "LIMB OFF", pts: 55 },
  limp: { text: "KNEECAPPED", pts: 30 },
  reel: { text: "", pts: 12, quiet: true },
  parry: { text: "RETURNED TO SENDER", pts: 45 },
};
const MANY = ["", "", "DOUBLE", "TRIPLE", "A CROWD", "A MASSACRE"];

interface Line {
  text: string;
  pts: number;
  at: number;
  col: string;
}

const kept = { score: 0, rank: 0, recent: [] as string[], lastAt: -1e9, chain: 0, chainAt: -1e9, lines: [] as Line[], upAt: -1e9, total: 0 };

/** Start again (first person switched off, or a new run). */
export function fpStyleReset() {
  kept.score = 0;
  kept.rank = 0;
  kept.recent.length = 0;
  kept.lines.length = 0;
  kept.chain = 0;
  kept.total = 0;
}

export class FpStyle {
  /** For tests: where the meter stands. */
  get state(): { score: number; rank: string; total: number; lines: string[] } {
    return { score: Math.round(kept.score), rank: RANKS[kept.rank].name, total: Math.round(kept.total), lines: kept.lines.map((l) => l.text) };
  }

  /** Something happened (see fpBodies' onEvent, plus "parry"), done with this weapon. */
  add(kind: string, weapon: string, now: number) {
    let k = kind;
    if (k === "kill" && weapon === "sword") k = "kill_sword";
    const w = WHAT[k];
    if (!w) return;
    let pts = w.pts;
    let text = w.text;
    let col = "#ffffff";
    if (w.kill) {
      // the same thing with the same weapon, again and again, goes stale; something else is worth more
      const tag = `${weapon}:${k}`;
      const same = kept.recent.filter((t) => t === tag).length;
      const fresh = kept.recent.length > 0 && kept.recent[kept.recent.length - 1] !== tag;
      if (same >= 3) {
        pts *= 0.45;
        text += "  (STALE)";
        col = "#9ca3af";
      } else if (fresh) {
        pts *= 1.5;
        col = "#fde68a";
      }
      kept.recent.push(tag);
      if (kept.recent.length > 4) kept.recent.shift();
      // several in quick succession
      kept.chain = now - kept.chainAt < 1100 ? kept.chain + 1 : 1;
      kept.chainAt = now;
      if (kept.chain >= 2) {
        const extra = 40 * kept.chain;
        this.line(MANY[Math.min(MANY.length - 1, kept.chain)], extra, now, "#f472b6");
        kept.score += extra;
        kept.total += extra;
      }
    }
    kept.score = Math.min(TOP, kept.score + pts);
    kept.total += pts;
    kept.lastAt = now;
    if (!w.quiet) this.line(text, pts, now, col);
    this.rerank(now, true);
  }

  /** You've been hit: it takes a knock. */
  hurt(now: number) {
    kept.score *= 0.65;
    kept.recent.length = 0;
    this.rerank(now, false);
  }

  private line(text: string, pts: number, at: number, col: string) {
    kept.lines.push({ text, pts: Math.round(pts), at, col });
    if (kept.lines.length > 4) kept.lines.shift();
  }

  private rerank(now: number, up: boolean) {
    let r = 0;
    for (let i = 0; i < RANKS.length; i++) if (kept.score >= RANKS[i].at) r = i;
    if (r > kept.rank && up) {
      kept.upAt = now;
      fpSound("fp_rankup", 0.45, 0.85 + r * 0.07, 300);
    }
    kept.rank = r;
  }

  step(dt: number, now: number) {
    // it holds for a moment after anything happens, then drains: faster the higher it is
    if (now - kept.lastAt > 1500 && kept.score > 0) {
      kept.score = Math.max(0, kept.score - (dt / 1000) * (45 + kept.rank * 40));
      this.rerank(now, false);
    }
    while (kept.lines.length && now - kept.lines[0].at > 2600) kept.lines.shift();
  }

  draw(g: CanvasRenderingContext2D, now: number) {
    if (kept.rank === 0 && !kept.lines.length) return;
    const x = SW - 16;
    const y = 204;
    g.save();
    g.textAlign = "right";
    g.lineJoin = "round";
    const r = RANKS[kept.rank];
    if (kept.rank > 0) {
      const pop = Math.max(0, 1 - (now - kept.upAt) / 260);
      g.font = `italic bold ${Math.round(26 + pop * 12)}px monospace`;
      g.lineWidth = 5;
      g.strokeStyle = "#000";
      g.strokeText(r.name, x, y);
      g.fillStyle = r.col;
      g.fillText(r.name, x, y);
      // how far to the next one
      const next = kept.rank + 1 < RANKS.length ? RANKS[kept.rank + 1].at : TOP;
      const f = Math.max(0, Math.min(1, (kept.score - r.at) / Math.max(1, next - r.at)));
      g.fillStyle = "rgba(0,0,0,0.7)";
      g.fillRect(x - 122, y + 6, 124, 8);
      g.fillStyle = r.col;
      g.fillRect(x - 120, y + 8, Math.round(120 * f), 4);
    }
    g.font = "bold 12px monospace";
    g.lineWidth = 3;
    let ly = y + 30;
    for (let i = kept.lines.length - 1; i >= 0; i--) {
      const l = kept.lines[i];
      const age = now - l.at;
      g.globalAlpha = Math.max(0, Math.min(1, (2600 - age) / 500));
      const t = `${l.text}  +${l.pts}`;
      g.strokeStyle = "#000";
      g.strokeText(t, x, ly);
      g.fillStyle = l.col;
      g.fillText(t, x, ly);
      ly += 14;
    }
    g.restore();
  }
}
