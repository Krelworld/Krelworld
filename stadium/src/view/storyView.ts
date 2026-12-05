// What the story's beats look and sound like (stadium/story.ts): the poses (a man on his knees at a body, a hug, a
// dance, his shorts round his ankles, a kiss, the couple), the broadcaster's mosaic over what wants one, a man in
// pieces, an invader shot, and forty thousand people booing a kiss.
import type { Actor, WorldState } from "../core/types";
import type { Pose } from "./prepView";
import { dirIndex } from "./sprites";

/** What it needs of the scene. */
export interface StoryHost {
  s: WorldState;
  audio: { play(k: string, vol?: number, o?: { minGap?: number; rate?: number }): void };
  spray(x: number, y: number, z: number, dx: number, dy: number, n: number, speed: number): void;
  gibs(x: number, y: number, n: number): void;
  drops: { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; c?: number }[];
  pools: { x: number; y: number; r: number; max: number; grow: number }[];
  boom(x: number, y: number, m: number, z?: number): void;
  crowdUpUntil: number; crowdUpSide: "home" | "away" | "all"; crowdJump: number;
  distTo(x: number, y: number): number;
  flashAt: Map<string, number>;
}

const hashOf = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };

/** The sprite for a man in a story pose, or null to draw him as anything else. `dy` lifts him (pixels, up is minus). */
export function storyPose(s: WorldState, a: Actor, key: string, di: number, frames: (k: string) => number, has: (sheet: string) => boolean): (Pose & { dy?: number }) | null {
  const p = a.fb?.pose, tick = s.tick;
  if (!p || p.until <= tick) return null;
  // On his way there: walking as usual.
  if (Math.hypot(p.x - a.x, p.y - a.y) > 0.35) return null;
  const now = performance.now(), off = hashOf(a.id) % 997, o = p.with ? s.actors[p.with] : undefined;
  const toO = o ? dirIndex(Math.atan2(o.y - a.y, o.x - a.x)) : di;
  switch (p.kind) {
    case "eat": {
      // Down on his hands and knees at the body, face in it: the eat sheet, the drop and then the last frames over and over.
      if (!has("eat")) return { tex: `${key}-rot`, frame: toO, angle: 58 * Math.cos(a.facing) };
      const n = frames(`${key}-eat`), loop = Math.min(4, n - 1), drop = n - loop, t = Math.floor((now + off) / 110);
      const since = Math.max(0, tick - (p.until - 8 * 60));
      const f = since < drop * 6 ? Math.floor(since / 6) : drop + [0, 1, 2, 3, 2, 1][t % 6] % loop;
      return { tex: `${key}-eat`, frame: toO * n + Math.min(n - 1, f) };
    }
    case "hug": return { tex: `${key}-rot`, frame: toO, angle: (Math.cos(a.facing) >= 0 ? 1 : -1) * 8 + Math.sin((now + off) / 380) * 4 };
    // (Leaning right in, the heads meeting over the gap: upright, the two read as one man with two heads. Critic, 5 Dec.)
    case "kiss": return { tex: `${key}-rot`, frame: toO, angle: (Math.cos(a.facing) >= 0 ? 1 : -1) * 16 };
    case "dance": {
      // Round and round, a hop on every beat, arms (well, all of him) swaying.
      const beat = (now + off * 3) / 230;
      return { tex: `${key}-rot`, frame: Math.floor(beat / 2) % 8, angle: Math.sin(beat * Math.PI) * 12, dy: -Math.round(Math.abs(Math.sin(beat * Math.PI)) * 7) };
    }
    case "flash": {
      // To the camera, shorts and pants round his ankles, hips going.
      return { tex: `${key}-rot`, frame: 0, angle: Math.sin(now / 160) * 7 };
    }
    case "sex": {
      // The first of the two on his back; the other on him, going at it. The mosaic does the rest.
      const under = !!o && a.id < o.id;
      if (under) return has("fall") ? { tex: `${key}-fall`, frame: dirIndex(a.facing) * frames(`${key}-fall`) + frames(`${key}-fall`) - 1 } : { tex: `${key}-rot`, frame: 2, angle: 90 };
      return { tex: `${key}-rot`, frame: toO, angle: (Math.cos(a.facing) >= 0 ? 1 : -1) * (38 + Math.sin(now / 120) * 8), dy: Math.round(Math.sin(now / 120) * 3) + 6 };
    }
  }
  return null;
}

/** Where the mosaic goes, if he wants one: the crotch, from in front (his shorts down), or the pair of them (the couple). */
export function storyMosaic(s: WorldState, a: Actor): { x: number; y: number; z: number; cols: number; rows: number; big: number } | null {
  const p = a.fb?.pose;
  if (!p || p.until <= s.tick || Math.hypot(p.x - a.x, p.y - a.y) > 0.35) return null;
  if (p.kind === "flash") return { x: a.x, y: a.y, z: 0.47, cols: 3, rows: 3, big: 1.5 };
  if (p.kind === "sex") {
    const o = p.with ? s.actors[p.with] : undefined;
    // (Drawn once, by the one on top, over the two of them.)
    if (!o || a.id < o.id) return null;
    return { x: (a.x + o.x) / 2, y: (a.y + o.y) / 2 + 0.05, z: 0.3, cols: 5, rows: 3, big: 1.8 };
  }
  return null;
}
/** His shorts round his ankles (a band of his shorts' colour), and bare legs above: drawn under the mosaic. */
export function shortsDown(a: Actor): number | null {
  const p = a.fb?.pose;
  if (!p || p.kind !== "flash" || Math.hypot(p.x - a.x, p.y - a.y) > 0.35) return null;
  return a.fb!.team === 0 ? 0x1c2a5c : 0x1f6a3a;
}

/** The scene's side of a beat: sound, the crowd, and what's left on the grass. */
export function storyEvent(h: StoryHost, e: { [k: string]: any }): void {
  const a = h.audio, s = h.s, now = performance.now();
  const k = (x: number, y: number, v: number) => Math.max(0.25, v * (1 - Math.min(1, h.distTo(x, y) / 90)));
  const up = (ms: number, side: "home" | "away" | "all" = "all", jump = 0) => { h.crowdUpUntil = Math.max(h.crowdUpUntil, now + ms); h.crowdUpSide = side; if (jump) h.crowdJump = jump; };
  switch (e.type) {
    case "story_burgers": a.play("whistle", 0.7, { minGap: 1 }); break;
    case "story_burgers_go": a.play("crowd_jeer", 0.6, { minGap: 2 }); break;
    case "story_flash": a.play("crowd_ooh", 0.8, { minGap: 2 }); setTimeout(() => a.play("crowd_jeer", 0.5, { minGap: 2 }), 1400); up(4000); break;
    case "story_brains": {
      // The crowd sees what he's at; and the eating, close to.
      a.play("gasp", 0.8, { minGap: 2 }); up(5000, "all");
      for (let i = 0; i < 5; i++) setTimeout(() => a.play("munch", k(e.x, e.y, 0.7), { minGap: 0.3 }), 900 + i * 1300);
      h.spray(e.x, e.y, 0.1, 1, 0, 10, 1); h.spray(e.x, e.y, 0.1, -1, 0, 10, 1);
      h.pools.push({ x: e.x, y: e.y, r: 0.2, max: 1.4, grow: 0.6 });
      break;
    }
    case "story_hugs": case "story_dance": break;
    // Two men kiss in the centre circle, and forty thousand people boo it. (The boos are the joke. Owner, 5 Dec.)
    case "story_comeout": setTimeout(() => { a.play("boo", 1, { minGap: 0.5 }); a.play("crowd_jeer", 0.8, { minGap: 0.5 }); }, 2600); setTimeout(() => a.play("boo", 0.9, { minGap: 0.5 }), 4200); up(7000, "all"); break;
    case "story_couple": a.play("crowd_ooh", 0.9, { minGap: 2 }); setTimeout(() => a.play("gasp", 0.7, { minGap: 1 }), 1500); up(6000, "all"); break;
    case "story_mutiny_done": a.play("crowd_ooh", 0.8, { minGap: 2 }); up(4200, "all", 200); break;
    case "story_invader": a.play("crowd_jeer", 0.7, { minGap: 2 }); up(4000, "all"); break;
    case "story_invader_shot": {
      const v = s.actors[e.on];
      a.play("scream", k(e.x, e.y, 0.7), { minGap: 1 });
      if (v) { h.spray(v.x, v.y, 1.2, 0, 1, 26, 2.2); h.pools.push({ x: v.x, y: v.y, r: 0.15, max: 1.3, grow: 0.8 }); h.flashAt.set(v.id, now); }
      setTimeout(() => a.play("gasp", 0.9, { minGap: 1 }), 600); up(4000, "all");
      break;
    }
    case "story_gibs": {
      // A man in pieces: everything out from where the ball went off, limbs and all.
      a.play("gore_burst", 1); a.play("flesh_rip", 0.8, { minGap: 0.1 }); setTimeout(() => a.play("head_splat", 0.7, { minGap: 0.1 }), 120);
      setTimeout(() => a.play("scream", 0.8, { minGap: 1 }), 700);
      for (const id of e.who ?? []) {
        const v = s.actors[id];
        if (!v) continue;
        const kit = v.fb?.team === 0 ? 0xf2f2f2 : 0xb0202a, SKIN = 0xd99a7e, GUT = [0x9c2020, 0xc24a5a, 0x7a1818, 0xd98c8c];
        for (let i = 0; i < 12; i++) { const an = (i / 12) * Math.PI * 2 + Math.random() * 0.4; h.spray(v.x, v.y, 0.8, Math.cos(an), Math.sin(an), 6, 3); }
        h.gibs(v.x, v.y, 40);
        // Limbs: an arm and a leg (skin and kit), the odd boot, thrown wide; and the viscera, nearer.
        const lump = (c: number, r: number, sp: number) => { const an = Math.random() * Math.PI * 2, v0 = sp * (0.6 + Math.random() * 0.8); h.drops.push({ x: v.x, y: v.y, z: 0.9, vx: Math.cos(an) * v0, vy: Math.sin(an) * v0, vz: 3 + Math.random() * 4, r, c }); };
        for (let i = 0; i < 3; i++) lump(SKIN, 0.16, 9);
        for (let i = 0; i < 2; i++) lump(kit, 0.17, 8);
        lump(0x151515, 0.12, 10);
        for (let i = 0; i < 14; i++) lump(GUT[i % GUT.length], 0.07 + Math.random() * 0.07, 5);
        h.pools.push({ x: v.x, y: v.y, r: 0.3, max: 2.6, grow: 1.6 });
      }
      up(5000, "all", 260);
      break;
    }
  }
}
