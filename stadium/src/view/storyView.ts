// What the story's beats look and sound like (stadium/story.ts): the poses (a man on his knees at a body, a hug, a
// dance, his shorts round his ankles, a kiss, the couple), the broadcaster's mosaic over what wants one, a man in
// pieces, an invader shot, and forty thousand people booing a kiss.
import type { Actor, WorldState } from "../core/types";
import type { Pose } from "./prepView";
import { dirIndex } from "./sprites";
import { HW as HWp } from "../football/config";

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
  pleadAt: Map<string, number>; pleadDown: Map<string, number>; burgerMen: Map<string, number>; crowdBooUntil: number;
  /** Throw a piece of a man (an arm, a leg, the head...) from x, y: the PixelLab gibs, flying and landing. */
  limb(x: number, y: number, kind: "arm" | "leg" | "head" | "torso" | "guts", variant: number, speed: number): boolean;
  litter(fx: number, fy: number, tx: number, ty: number): void;
}

/** The eat sheet's row for a facing. Its SE and SW rows lie face down nearly flat and its N row is a back bent over
 *  nothing: from the stands he was hard to see at all (Stage 4 left-over). Those use the side-on rows next to them,
 *  where he is on all fours with his head in it. (Rows: S, SE, E, NE, N, NW, W, SW.) */
export const EAT_ROW = [0, 2, 2, 3, 3, 5, 6, 6];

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
      const since = Math.max(0, tick - (p.until - 14 * 60)); // (story.ts: fourteen seconds at it)
      const f = since < drop * 6 ? Math.floor(since / 6) : drop + [0, 1, 2, 3, 2, 1][t % 6] % loop;
      return { tex: `${key}-eat`, frame: EAT_ROW[toO] * n + Math.min(n - 1, f) };
    }
    case "hug": {
      // Arms out and round him (the hug sheet: the reach, then the hold, rocking between its two best frames). Side-on
      // reads best, so each faces the other. (PixelLab, Stage 4: frames 6 on fold his arms back onto his own chest.)
      if (!has("hug")) return { tex: `${key}-rot`, frame: toO, angle: (Math.cos(a.facing) >= 0 ? 1 : -1) * 8 + Math.sin((now + off) / 380) * 4 };
      const n = frames(`${key}-hug`), since = Math.max(0, tick - (p.until - 6 * 60)), f = since < 24 ? Math.floor(since / 6) : 4 + (Math.floor((now + off) / 420) % 2);
      return { tex: `${key}-hug`, frame: toO * n + Math.min(n - 1, f), angle: Math.sin((now + off) / 380) * 3 };
    }
    case "kiss": {
      // Bent at the hips, head pushed out to meet his: the kiss sheet, the lean and then the last frames slowly.
      // (Leaning right in, the heads meeting over the gap: upright, the two read as one man with two heads. Critic, 5 Dec.)
      if (!has("kiss")) return { tex: `${key}-rot`, frame: toO, angle: (Math.cos(a.facing) >= 0 ? 1 : -1) * 16 };
      const n = frames(`${key}-kiss`), since = Math.max(0, tick - (p.until - 22 * 60)), f = since < 40 ? Math.floor(since / 10) : 4 + [0, 1, 2, 3, 4, 3, 2, 1][Math.floor((now + off) / 260) % 8] % Math.max(1, n - 4);
      return { tex: `${key}-kiss`, frame: toO * n + Math.min(n - 1, f) };
    }
    case "dance": {
      // Fists in the air and bouncing (the dance sheet), turning slowly round on the spot; a hop on the beat.
      const beat = (now + off * 3) / 230;
      if (has("dance")) {
        const n = frames(`${key}-dance`), loop = Math.max(1, n - 3), f = 3 + (Math.floor((now + off) / 115) % loop);
        return { tex: `${key}-dance`, frame: (Math.floor((now + off * 7) / 1400) % 8) * n + Math.min(n - 1, f), dy: -Math.round(Math.abs(Math.sin(beat * Math.PI)) * 4) };
      }
      // (Before the sheet arrives: round and round, all of him swaying.)
      return { tex: `${key}-rot`, frame: Math.floor(beat / 2) % 8, angle: Math.sin(beat * Math.PI) * 12, dy: -Math.round(Math.abs(Math.sin(beat * Math.PI)) * 7) };
    }
    case "flash": {
      // To the camera, shorts and pants round his ankles, hips going.
      return { tex: `${key}-rot`, frame: 0, angle: Math.sin(now / 160) * 7 };
    }
    case "sex": {
      // The first of the two on his back; the other on him, going at it. The mosaic does the rest.
      // (Not down till the other is there too: one man lying alone on the grass while the other walked over read as an
      // injury. Critic, Stage 4.)
      const op = o?.fb?.pose;
      if (o && op && Math.hypot(op.x - o.x, op.y - o.y) > 0.35) return { tex: `${key}-rot`, frame: toO };
      const under = !!o && a.id < o.id;
      if (under) return has("fall") ? { tex: `${key}-fall`, frame: dirIndex(a.facing) * frames(`${key}-fall`) + frames(`${key}-fall`) - 1 } : { tex: `${key}-rot`, frame: 2, angle: 90 };
      return { tex: `${key}-rot`, frame: toO, angle: (Math.cos(a.facing) >= 0 ? 1 : -1) * (38 + Math.sin(now / 120) * 8), dy: Math.round(Math.sin(now / 120) * 3) + 6 };
    }
  }
  return null;
}

/** Off up the tunnel with a burger: eating it as he goes (the burger sheet in place of his walk). Frames 0-2 are him
 *  finding it, so it loops on the rest. */
export function burgerWalk(key: string, di: number, frames: (k: string) => number, has: (sheet: string) => boolean, off: number): { tex: string; frame: number } | null {
  if (!has("burger")) return null;
  const n = frames(`${key}-burger`), loop = Math.max(1, n - 3);
  return { tex: `${key}-burger`, frame: di * n + Math.min(n - 1, 3 + (Math.floor((performance.now() + off) / 110) % loop)) };
}
/** A manager on his knees on the touchline, hands together (the plead sheet: down in the first five frames, then the
 *  begging over and over). `ms` since he started. Facing north he turns round to the camera, so he kneels to the pitch
 *  side-on or towards us. */
export function pleadPose(key: string, di: number, ms: number, frames: (k: string) => number, has: (sheet: string) => boolean): { tex: string; frame: number } | null {
  if (!has("plead")) return null;
  const n = frames(`${key}-plead`), d = [3, 4, 5].includes(di) ? 0 : di, f = ms < 600 ? Math.floor(ms / 120) : 5 + (Math.floor(ms / 140) % Math.max(1, n - 5));
  return { tex: `${key}-plead`, frame: d * n + Math.min(n - 1, f) };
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
    case "story_burgers_go": a.play("crowd_jeer", 0.6, { minGap: 2 }); for (const id of e.men ?? []) h.burgerMen.set(id, now); h.crowdBooUntil = Math.max(h.crowdBooUntil, now + 3500); break;
    case "story_pleas": if (e.by) { h.pleadAt.set(e.by, now); h.pleadDown.delete(e.by); } break;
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
    case "story_comeout": setTimeout(() => {
      a.play("boo", 1, { minGap: 0.5 }); a.play("crowd_jeer", 0.8, { minGap: 0.5 }); h.crowdBooUntil = Math.max(h.crowdBooUntil, performance.now() + 6500);
      // And the stands throw their pints and bottles at them: what tells a boo from a cheer at this size. (The booing faces
      // looked like the goal crowd's. Critic, Stage 4.)
      for (let i = 0; i < 18; i++) setTimeout(() => {
        const side = Math.random() < 0.6 ? -1 : 1, fx = (Math.random() - 0.5) * 50, d = Math.random();
        const tx = d < 0.45 ? (Math.random() - 0.5) * 5 : fx * 0.6, ty = d < 0.45 ? (Math.random() - 0.5) * 4 : side * (HWp - 2 - Math.random() * 7);
        h.litter(fx, side * (HWp + 6), tx, ty);
      }, i * 180 + Math.random() * 150);
    }, 2600); setTimeout(() => a.play("boo", 0.9, { minGap: 0.5 }), 4200); break;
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
        // (The PixelLab pieces where the 3D world can draw them, Stage 4: two arms, two legs in his own kit, the head, the
        // trunk and the tripes. The coloured lumps otherwise.)
        const t = v.fb?.team, leg = t === 0 ? 0 : s.match?.teams[1]?.short === "POR" ? 1 : 2, arm = t === 0 ? Math.floor(Math.random() * 2) : 2 + Math.floor(Math.random() * 2);
        const real = h.limb(v.x, v.y, "head", hashOf(v.id) % 3, 7);
        if (real) {
          h.limb(v.x, v.y, "arm", arm, 9); h.limb(v.x, v.y, "arm", arm === 0 ? 1 : arm === 2 ? 3 : arm - 1, 9);
          h.limb(v.x, v.y, "leg", leg, 8); h.limb(v.x, v.y, "leg", leg, 8);
          h.limb(v.x, v.y, "torso", Math.floor(Math.random() * 3), 4); h.limb(v.x, v.y, "guts", Math.floor(Math.random() * 3), 3);
        } else {
          for (let i = 0; i < 3; i++) lump(SKIN, 0.16, 9);
          for (let i = 0; i < 2; i++) lump(kit, 0.17, 8);
          lump(0x151515, 0.12, 10);
        }
        for (let i = 0; i < 14; i++) lump(GUT[i % GUT.length], 0.07 + Math.random() * 0.07, 5);
        h.pools.push({ x: v.x, y: v.y, r: 0.3, max: 2.6, grow: 1.6 });
      }
      up(5000, "all", 260);
      break;
    }
  }
}
