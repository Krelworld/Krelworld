import Phaser from "phaser";
import { G } from "../G";
import { isMobile } from "../mobile/flag";
import { vfx } from "./Vfx";
import { sheenOn } from "./sheen";

/**
 * What moves in a painted side-view backdrop. The backdrops are single paintings: the fires in them don't burn, the
 * vats don't bubble. This lays a little life over the top of the paint, exactly where it's painted: a burning flame
 * on each fire, a breathing glow in each furnace and vat, bubbles up the glass, smoke off the chimneys, the odd spark.
 *
 * Every spot is given in the backdrop's own pixels and scrolls with it (boss rooms drift their backdrop, run rooms
 * lock it to the floor), so it stays glued to the paint. Nothing here is solid or gets in front of the fight.
 *
 * Under Reduce Flashing the glows hold steady and nothing sparks; with "Shadows & glow" off there are no glows at all. No Math.random: its own dice, so a room looks the
 * same every time and the game's own dice roll as they did.
 */

type Spot =
  /** a flame standing on (x, y), over a painted one: at scale 1 it is about 60 screen pixels tall */
  | { k: "fire"; x: number; y: number; s?: number }
  /** a soft light that breathes: radius r, colour c, strength a */
  | { k: "glow"; x: number; y: number; r: number; c: number; a?: number }
  /** bubbles rising up a tank: from the bottom of the box to its top */
  | { k: "bubbles"; x: number; y: number; w: number; h: number; c: number; n?: number }
  /** smoke or steam drifting up from (x, y) */
  | { k: "smoke"; x: number; y: number; s?: number; a?: number; tint?: number }
  /** embers floating up out of something hot */
  | { k: "embers"; x: number; y: number; w: number; c: number; n?: number; rise?: number }
  /** a spray of sparks now and then */
  | { k: "sparks"; x: number; y: number; every?: number }
  /** a drip falling from (x, y) to y2 */
  | { k: "drip"; x: number; y: number; y2: number; c: number; every?: number };

/** A backdrop painted as two mirrored halves (512 wide each): give the left half, get both. */
const mirrored = (w: number, spots: Spot[]): Spot[] => [...spots, ...spots.map((s) => ({ ...s, x: w - s.x }))];

const PINK = 0xf9a8d4;
const WARM = 0xffe9b0;
const BLOOD = 0xb91c1c;

const LIFE: Record<string, Spot[]> = {
  // THE FACTORY FLOOR: sweet pink steam off the pipes, the lanterns, the oven, the syrup jars, light through the windows
  cf_floor: mirrored(1024, [
    { k: "smoke", x: 75, y: 60, tint: PINK, a: 0.4 },
    { k: "smoke", x: 240, y: 94, tint: PINK, a: 0.32, s: 0.6 },
    { k: "glow", x: 40, y: 22, r: 22, c: 0xffc46b, a: 0.3 },
    { k: "glow", x: 208, y: 106, r: 20, c: 0xffc46b, a: 0.3 },
    { k: "glow", x: 252, y: 180, r: 18, c: 0xffc46b, a: 0.28 },
    { k: "glow", x: 80, y: 142, r: 28, c: 0xff8a3c, a: 0.32 },
    { k: "bubbles", x: 284, y: 166, w: 22, h: 26, c: 0xffe4f1, n: 4 },
    { k: "bubbles", x: 334, y: 166, w: 22, h: 26, c: 0xe6ffe0, n: 4 },
    { k: "bubbles", x: 372, y: 72, w: 26, h: 24, c: 0xf0dcff, n: 4 },
    { k: "bubbles", x: 456, y: 160, w: 24, h: 26, c: 0xf0dcff, n: 4 },
    { k: "glow", x: 150, y: 62, r: 70, c: WARM, a: 0.1 },
    { k: "glow", x: 350, y: 62, r: 70, c: WARM, a: 0.1 },
  ]),
  // THE PACKING LINE: steam off the big brass pipe, the filler tube, the panel lights, the tall windows
  cf_packing: mirrored(1024, [
    { k: "smoke", x: 200, y: 36, tint: PINK, a: 0.36 },
    { k: "smoke", x: 150, y: 62, tint: PINK, a: 0.3, s: 0.6 },
    { k: "bubbles", x: 312, y: 104, w: 12, h: 22, c: 0xffe4f1, n: 3 },
    { k: "glow", x: 410, y: 141, r: 10, c: 0xff4fa3, a: 0.5 },
    { k: "glow", x: 318, y: 222, r: 12, c: 0xff6a6a, a: 0.4 },
    { k: "glow", x: 40, y: 100, r: 70, c: WARM, a: 0.1 },
    { k: "glow", x: 235, y: 112, r: 70, c: WARM, a: 0.08 },
    { k: "glow", x: 490, y: 92, r: 70, c: WARM, a: 0.1 },
  ]),
  // THE SAUSAGE WORKS: the alarm lamps, steam off the mincer and the vat, and everything dripping
  cf_sausage: mirrored(1024, [
    { k: "glow", x: 116, y: 105, r: 22, c: 0xff3b30, a: 0.4 },
    { k: "glow", x: 10, y: 110, r: 18, c: 0xff3b30, a: 0.35 },
    { k: "glow", x: 303, y: 68, r: 20, c: 0xff3b30, a: 0.4 },
    { k: "glow", x: 377, y: 66, r: 20, c: 0xff3b30, a: 0.4 },
    { k: "smoke", x: 68, y: 98, a: 0.26, tint: 0xd4d4d8 },
    { k: "smoke", x: 462, y: 138, a: 0.3, s: 1.2, tint: 0xe4c4c8 },
    { k: "drip", x: 112, y: 160, y2: 192, c: BLOOD, every: 1900 },
    { k: "drip", x: 207, y: 160, y2: 198, c: BLOOD, every: 2600 },
    { k: "drip", x: 118, y: 216, y2: 244, c: BLOOD, every: 2300 },
    { k: "drip", x: 305, y: 248, y2: 272, c: BLOOD, every: 3100 },
    { k: "drip", x: 400, y: 236, y2: 252, c: BLOOD, every: 2100 },
  ]),
  // THE CROBLEY SHOWCASE (Flirt): chandeliers, neon, the love-potion tanks
  cf_flirt: mirrored(1024, [
    { k: "glow", x: 65, y: 50, r: 50, c: 0xffd9a0, a: 0.2 },
    { k: "glow", x: 256, y: 50, r: 50, c: 0xffd9a0, a: 0.2 },
    { k: "glow", x: 448, y: 50, r: 50, c: 0xffd9a0, a: 0.2 },
    { k: "glow", x: 70, y: 110, r: 46, c: 0xff4fa3, a: 0.24 },
    { k: "glow", x: 256, y: 132, r: 30, c: 0xff3355, a: 0.26 },
    { k: "glow", x: 408, y: 112, r: 34, c: 0xff3355, a: 0.24 },
    { k: "glow", x: 435, y: 136, r: 24, c: 0xff4fd8, a: 0.26 },
    { k: "glow", x: 298, y: 262, r: 30, c: 0xff3355, a: 0.26 },
    { k: "bubbles", x: 160, y: 138, w: 44, h: 28, c: 0xffd3e4, n: 5 },
    { k: "bubbles", x: 296, y: 112, w: 28, h: 38, c: 0xffd3e4, n: 5 },
    { k: "smoke", x: 204, y: 84, tint: PINK, a: 0.4, s: 0.6 },
    { k: "drip", x: 310, y: 216, y2: 234, c: 0xff5a9a, every: 2400 },
    { k: "drip", x: 498, y: 220, y2: 242, c: 0xff5a9a, every: 3000 },
  ]),
  // the lantern festival set: paper lanterns, the wall lamps, the little furnace
  cf_chinese: mirrored(1024, [
    { k: "glow", x: 85, y: 42, r: 20, c: 0xff5a3c, a: 0.22 },
    { k: "glow", x: 180, y: 40, r: 20, c: 0xff5a3c, a: 0.22 },
    { k: "glow", x: 157, y: 55, r: 20, c: 0xff5a3c, a: 0.22 },
    { k: "glow", x: 352, y: 35, r: 20, c: 0xff5a3c, a: 0.22 },
    { k: "glow", x: 412, y: 46, r: 20, c: 0xff5a3c, a: 0.22 },
    { k: "glow", x: 464, y: 72, r: 20, c: 0xff5a3c, a: 0.22 },
    { k: "glow", x: 46, y: 186, r: 20, c: 0xff5a3c, a: 0.22 },
    { k: "glow", x: 408, y: 188, r: 20, c: 0xff5a3c, a: 0.22 },
    { k: "glow", x: 32, y: 123, r: 16, c: 0xff7a3c, a: 0.3 },
    { k: "glow", x: 263, y: 128, r: 16, c: 0xff7a3c, a: 0.3 },
    { k: "glow", x: 301, y: 122, r: 16, c: 0xff7a3c, a: 0.3 },
    { k: "glow", x: 20, y: 222, r: 16, c: 0xff7a3c, a: 0.3 },
    { k: "glow", x: 273, y: 220, r: 16, c: 0xff7a3c, a: 0.3 },
    { k: "glow", x: 430, y: 100, r: 28, c: 0xff3b30, a: 0.3 },
    { k: "glow", x: 192, y: 198, r: 34, c: 0xff8a3c, a: 0.34 },
    { k: "embers", x: 192, y: 190, w: 22, c: 0xffb347, n: 4, rise: 50 },
  ]),
  // the marble set: the glitter ball throwing light about, the tanks, the tap
  cf_men: mirrored(1024, [
    { k: "glow", x: 256, y: 64, r: 86, c: 0xfff0fa, a: 0.16 },
    { k: "embers", x: 256, y: 150, w: 230, c: 0xffffff, n: 9, rise: 110 },
    { k: "bubbles", x: 136, y: 128, w: 28, h: 32, c: 0xffe4f1, n: 4 },
    { k: "bubbles", x: 368, y: 152, w: 40, h: 48, c: 0xffe4f1, n: 5 },
    { k: "bubbles", x: 424, y: 170, w: 40, h: 48, c: 0xfff6c8, n: 5 },
    { k: "drip", x: 343, y: 206, y2: 234, c: 0xff8ac0, every: 1700 },
  ]),
  // the wreck: what's still burning, and everything it throws up
  cf_destruction: mirrored(1024, [
    { k: "fire", x: 48, y: 112, s: 0.6 },
    { k: "glow", x: 48, y: 104, r: 34, c: 0xff8a3c, a: 0.3 },
    { k: "smoke", x: 48, y: 96, a: 0.24 },
    { k: "fire", x: 140, y: 200, s: 0.55 },
    { k: "glow", x: 140, y: 194, r: 30, c: 0xff8a3c, a: 0.28 },
    { k: "fire", x: 213, y: 244, s: 0.6 },
    { k: "glow", x: 213, y: 238, r: 34, c: 0xff8a3c, a: 0.3 },
    { k: "smoke", x: 213, y: 230, a: 0.22 },
    { k: "fire", x: 303, y: 168, s: 0.45 },
    { k: "embers", x: 70, y: 110, w: 70, c: 0xffb347, n: 6, rise: 80 },
    { k: "embers", x: 300, y: 170, w: 90, c: 0xffb347, n: 6, rise: 90 },
    { k: "embers", x: 200, y: 240, w: 70, c: 0xffb347, n: 5, rise: 80 },
  ]),
  // THE CORE (Reinhardt): the two reactor vats, the braziers up on the gantries, the furnaces under the floor
  cf_core: mirrored(1024, [
    { k: "fire", x: 50, y: 88, s: 1.5 },
    { k: "smoke", x: 50, y: 46, a: 0.28 },
    { k: "glow", x: 50, y: 70, r: 60, c: 0xff8a3c, a: 0.3 },
    { k: "fire", x: 466, y: 120, s: 1.4 },
    { k: "glow", x: 466, y: 104, r: 52, c: 0xff8a3c, a: 0.28 },
    { k: "fire", x: 297, y: 30, s: 0.45 },
    { k: "sparks", x: 297, y: 26, every: 5200 },
    { k: "glow", x: 256, y: 88, r: 70, c: 0xff5a1f, a: 0.26 },
    { k: "glow", x: 256, y: 166, r: 70, c: 0xff5a1f, a: 0.26 },
    { k: "bubbles", x: 236, y: 64, w: 42, h: 46, c: 0xffc27a, n: 5 },
    { k: "bubbles", x: 236, y: 142, w: 42, h: 50, c: 0xffc27a, n: 5 },
    { k: "glow", x: 374, y: 250, r: 46, c: 0xffa03c, a: 0.34 },
    { k: "embers", x: 374, y: 246, w: 30, c: 0xffb347, n: 5, rise: 70 },
  ]),
};

/** Does this backdrop have anything moving in it? */
export const hasSideLife = (key: string | undefined) => !!key && !!LIFE[key];

interface Mote {
  img: Phaser.GameObjects.Image;
  /** where it starts, and how far it travels (screen pixels) */
  x: number;
  y: number;
  rise: number;
  sway: number;
  /** seconds for one trip, and where in the trip it is (0..1) */
  period: number;
  t: number;
  a: number;
}

interface Breather {
  img: Phaser.GameObjects.Image;
  a: number;
  s: number;
  /** its own rhythm */
  f: number;
  p: number;
  flicker: boolean;
}

export interface SideLifeOpts {
  /** screen pixels per backdrop pixel */
  scale: number;
  /** how fast the backdrop scrolls against the room: 1 in a run room, 0.35 in a boss room */
  factor: number;
  roomW: number;
}

export class SideLife {
  private things: Phaser.GameObjects.GameObject[] = [];
  private motes: Mote[] = [];
  private breathers: Breather[] = [];
  private timers: Phaser.Time.TimerEvent[] = [];
  private seed = 1;
  private clock = 0;
  private readonly calm = !!G.meta?.settings?.calmFlash;
  private readonly lite = isMobile();
  private readonly glows = sheenOn();

  constructor(
    private sc: Phaser.Scene,
    private o: SideLifeOpts,
  ) {
    sc.events.on(Phaser.Scenes.Events.POST_UPDATE, this.tick, this);
    sc.events.once(Phaser.Scenes.Events.SHUTDOWN, () => sc.events.off(Phaser.Scenes.Events.POST_UPDATE, this.tick, this));
  }

  private rnd() {
    // mulberry32
    let t = (this.seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** The backdrop has changed (a boss rush swaps sets): out with the old life, in with the new. */
  set(key: string | undefined, scale = this.o.scale) {
    this.clear();
    this.o.scale = scale;
    const spots = key ? LIFE[key] : undefined;
    if (!spots || !this.sc.textures.exists(key!)) return;
    this.seed = [...key!].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
    const tileW = this.sc.textures.get(key!).getSourceImage().width * scale;
    // how much of the (repeating) painting ever comes on screen
    const reach = this.o.factor >= 1 ? this.o.roomW : 960 + Math.max(0, this.o.roomW - 960) * this.o.factor;
    for (let ox = 0; ox < reach; ox += tileW) for (const s of spots) if (ox + s.x * scale < reach + 80) this.place(s, ox + s.x * scale, s.y * scale);
  }

  private keep<T extends Phaser.GameObjects.GameObject & { setScrollFactor(x: number, y?: number): unknown }>(obj: T, depth: number): T {
    obj.setScrollFactor(this.o.factor, 1);
    (obj as unknown as Phaser.GameObjects.Image).setDepth(depth);
    this.things.push(obj);
    return obj;
  }

  private place(s: Spot, x: number, y: number) {
    const sc = this.sc;
    const k = this.o.scale;
    switch (s.k) {
      case "fire": {
        // (added over the painted flame, not drawn on top of it: the paint is the fire, this is it moving)
        const f = vfx(sc, "vfx_fire", x, y, { scale: s.s ?? 1, depth: -8.6, alpha: 0.6, add: true });
        if (!f) break;
        this.keep(f, -8.6);
        // (each flame at its own point in the loop, or a row of them burns in step)
        f.anims.setProgress(this.rnd());
        if (this.calm) f.anims.pause();
        break;
      }
      case "glow": {
        // (glows go with the "Shadows & glow" setting; a phone skips the big soft ones, which cost it the most to draw)
        if (!this.glows || (this.lite && s.r >= 66)) break;
        const g = this.keep(sc.add.image(x, y, glowTex(sc)), -8.8);
        const sz = (s.r * k * 2) / 64;
        g.setBlendMode(Phaser.BlendModes.ADD).setTint(s.c).setScale(sz).setAlpha(s.a ?? 0.3);
        this.breathers.push({ img: g, a: s.a ?? 0.3, s: sz, f: 0.5 + this.rnd() * 0.5, p: this.rnd() * 6.28, flicker: s.r < 66 });
        break;
      }
      case "bubbles": {
        const n = Math.max(2, Math.round((s.n ?? 5) * (this.lite ? 0.6 : 1)));
        for (let i = 0; i < n; i++) {
          const img = this.keep(sc.add.image(0, 0, dotTex(sc)), -8.7);
          img.setTint(s.c).setScale(this.rnd() < 0.35 ? 2 : 1);
          this.motes.push({ img, x: x + this.rnd() * s.w * k, y: y + s.h * k, rise: s.h * k, sway: 1.5 + this.rnd() * 2, period: 2.2 + this.rnd() * 2.6, t: this.rnd(), a: 0.75 });
        }
        break;
      }
      case "embers": {
        const n = Math.max(2, Math.round((s.n ?? 5) * (this.lite ? 0.6 : 1)));
        for (let i = 0; i < n; i++) {
          const img = this.keep(sc.add.image(0, 0, dotTex(sc)), -8.5);
          img.setTint(s.c).setBlendMode(Phaser.BlendModes.ADD);
          this.motes.push({ img, x: x + (this.rnd() - 0.5) * s.w * k, y, rise: (s.rise ?? 60) * k * (0.6 + this.rnd() * 0.6), sway: 5 + this.rnd() * 7, period: 2.6 + this.rnd() * 2.8, t: this.rnd(), a: 0.9 });
        }
        break;
      }
      case "smoke": {
        const f = vfx(sc, "vfx_smokecol", x, y, { scale: s.s ?? 1, depth: -8.4, alpha: s.a ?? 0.3, tint: s.tint });
        if (!f) break;
        this.keep(f, -8.4);
        f.anims.setProgress(this.rnd());
        break;
      }
      case "sparks": {
        if (this.calm) break;
        const every = s.every ?? 5000;
        const go = () => {
          const f = vfx(sc, "vfx_sparks", x, y, { scale: 0.8, depth: -8.3, add: true });
          if (f) f.setScrollFactor(this.o.factor, 1);
        };
        this.timers.push(sc.time.addEvent({ delay: every, startAt: Math.floor(this.rnd() * every), loop: true, callback: go }));
        break;
      }
      case "drip": {
        const img = this.keep(sc.add.image(0, 0, dotTex(sc)), -8.5);
        img.setTint(s.c).setScale(1, 2);
        const every = (s.every ?? 1800) / 1000;
        // (a drip is a mote that falls: a negative rise, and it waits out most of its trip at the top)
        this.motes.push({ img, x, y, rise: -(s.y2 - s.y) * k, sway: 0, period: every, t: this.rnd(), a: 0.85 });
        break;
      }
    }
  }

  private tick(_t: number, dtMs: number) {
    if (!this.motes.length && !this.breathers.length) return;
    const dt = Math.min(0.05, dtMs / 1000);
    this.clock += dt;
    for (const m of this.motes) {
      m.t += dt / m.period;
      if (m.t >= 1) m.t -= 1;
      // a drip hangs for the first two thirds, then falls fast; a bubble or an ember just climbs
      const u = m.rise < 0 ? Math.max(0, (m.t - 0.66) / 0.34) ** 2 : m.t;
      m.img.setPosition(m.x + Math.sin((m.t + m.period) * 9) * m.sway, m.y - m.rise * u);
      m.img.setAlpha(m.rise < 0 ? m.a : m.a * Math.min(1, m.t * 6) * Math.min(1, (1 - m.t) * 3));
    }
    if (this.calm) return;
    for (const b of this.breathers) {
      const slow = Math.sin(this.clock * b.f * 2.1 + b.p);
      // a fire's light jitters; a vat's just swells
      const quick = b.flicker ? Math.sin(this.clock * 13.7 * b.f + b.p * 3) * Math.sin(this.clock * 7.3 + b.p) : 0;
      b.img.setAlpha(b.a * (1 + slow * 0.18 + quick * 0.16));
      b.img.setScale(b.s * (1 + slow * 0.04 + quick * 0.03));
    }
  }

  private clear() {
    for (const t of this.timers) t.remove();
    for (const o of this.things) o.destroy();
    this.timers = [];
    this.things = [];
    this.motes = [];
    this.breathers = [];
  }
}

/** A soft round light, made once. */
function glowTex(sc: Phaser.Scene) {
  const key = "sl:glow";
  if (sc.textures.exists(key)) return key;
  const c = sc.textures.createCanvas(key, 64, 64)!;
  const g = c.context.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.45)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.context.fillStyle = g;
  c.context.fillRect(0, 0, 64, 64);
  c.refresh();
  return key;
}

/** A two-pixel square, made once: a bubble, an ember, a drip. */
function dotTex(sc: Phaser.Scene) {
  const key = "sl:dot";
  if (sc.textures.exists(key)) return key;
  const c = sc.textures.createCanvas(key, 2, 2)!;
  c.context.fillStyle = "#ffffff";
  c.context.fillRect(0, 0, 2, 2);
  c.refresh();
  return key;
}
