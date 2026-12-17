/**
 * First person: drawn gore animations (art/fp/fx). Each is a strip of frames that plays at a point in the room and
 * is drawn as a picture facing you: a head bursting, a jet from a stump, a fountain from a neck, a body coming
 * apart, the puff where a shot lands. They're drawn in red and re-coloured for anything that bleeds something else.
 */

export type Pal = [string, string, string];

/** Bosses that are a machine: shot, they throw sparks, not blood. */
export const METAL_BOSSES = new Set(["machine", "tank", "banhammer", "feedback"]);
export const SPARKS: Pal = ["#a84a00", "#ffb020", "#fff2a8"];

interface Def {
  /** Frames, one frame's size, and how long each shows. */
  n: number;
  w: number;
  h: number;
  ms: number;
  loop: boolean;
  /** Where in a frame the thing comes from (0..1 across, 0..1 down). */
  ax: number;
  ay: number;
}

const DEFS: Record<string, Def> = {
  headburst: { n: 14, w: 122, h: 140, ms: 50, loop: false, ax: 0.443, ay: 0.293 },
  gibburst: { n: 17, w: 182, h: 272, ms: 50, loop: false, ax: 0.489, ay: 0.305 },
  neckfountain: { n: 14, w: 89, h: 87, ms: 50, loop: true, ax: 0.483, ay: 0.874 },
  bloodhit: { n: 8, w: 26, h: 31, ms: 33, loop: false, ax: 0.269, ay: 0.452 },
  limbspray: { n: 12, w: 144, h: 96, ms: 50, loop: true, ax: 0.028, ay: 0.167 },
};

interface Strip {
  img: HTMLImageElement;
  ok: boolean;
  tints: Map<string, HTMLCanvasElement | HTMLImageElement>;
}

const strips = new Map<string, Strip | null>();

function strip(name: string): Strip | null {
  let s = strips.get(name);
  if (s === undefined) {
    const img = new Image();
    const made: Strip = { img, ok: false, tints: new Map() };
    s = made;
    img.onload = () => (made.ok = true);
    img.onerror = () => strips.set(name, null);
    img.src = `art/fp/fx/${name}.png`;
    strips.set(name, s);
  }
  return s && s.ok ? s : null;
}

const rgb = (hex: string): [number, number, number] => {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
};

/** The strip in this blood's colours: what's red in it goes from the darkest to the lightest of the three. */
function tinted(s: Strip, pal: Pal | null): HTMLCanvasElement | HTMLImageElement {
  if (!pal || pal[1] === "#b00710") return s.img;
  const key = pal.join();
  let c = s.tints.get(key);
  if (c) return c;
  c = s.img;
  try {
    const can = document.createElement("canvas");
    can.width = s.img.width;
    can.height = s.img.height;
    const x = can.getContext("2d", { willReadFrequently: true })!;
    x.drawImage(s.img, 0, 0);
    const id = x.getImageData(0, 0, can.width, can.height);
    const d = id.data;
    const [a, b, e] = [rgb(pal[0]), rgb(pal[1]), rgb(pal[2])];
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      const r = d[i];
      // (bone and anything grey stays as drawn)
      if (r < d[i + 1] + 28 || r < d[i + 2] + 28) continue;
      const t = Math.min(1, Math.max(0, (r - 70) / 170)) * 2;
      const lo = t < 1 ? a : b;
      const hi = t < 1 ? b : e;
      const k = t < 1 ? t : t - 1;
      d[i] = lo[0] + (hi[0] - lo[0]) * k;
      d[i + 1] = lo[1] + (hi[1] - lo[1]) * k;
      d[i + 2] = lo[2] + (hi[2] - lo[2]) * k;
    }
    x.putImageData(id, 0, 0);
    c = can;
  } catch {
    /* can't read it back: it stays red */
  }
  s.tints.set(key, c);
  return c;
}

export interface Fx {
  name: string;
  def: Def;
  x: number;
  y: number;
  z: number;
  /** How tall a frame is, in room units. */
  size: number;
  age: number;
  /** A looping one stops after this long. */
  life: number;
  pal: Pal | null;
  /** Which way it sprays across the room (0, 0: nowhere in particular). */
  dx: number;
  dy: number;
  rot: number;
  /** Where it is now, if it's on something that moves; null once that's gone. */
  follow: (() => [number, number, number] | null) | null;
}

export interface FxOpts {
  pal?: Pal | null;
  dx?: number;
  dy?: number;
  rot?: number;
  life?: number;
  follow?: () => [number, number, number] | null;
}

export class FpFx {
  list: Fx[] = [];

  /** Fetch the pictures ahead of the first one being needed. */
  static warm() {
    for (const n of Object.keys(DEFS)) strip(n);
  }

  play(name: string, x: number, y: number, z: number, size: number, o: FxOpts = {}) {
    const def = DEFS[name];
    if (!def) return;
    strip(name);
    if (this.list.length >= 48) this.list.shift();
    this.list.push({
      name,
      def,
      x,
      y,
      z,
      size,
      age: 0,
      life: o.life ?? def.n * def.ms,
      pal: o.pal ?? null,
      dx: o.dx ?? 0,
      dy: o.dy ?? 0,
      rot: o.rot ?? 0,
      follow: o.follow ?? null,
    });
  }

  step(dt: number) {
    const l = this.list;
    for (let i = l.length - 1; i >= 0; i--) {
      const f = l[i];
      f.age += dt;
      if (f.follow) {
        const p = f.follow();
        if (p) {
          f.x = p[0];
          f.y = p[1];
          f.z = p[2];
        } else {
          f.follow = null;
          // (a loop with nothing left to be on dies away)
          if (f.def.loop) f.life = Math.min(f.life, f.age + 120);
        }
      }
      if (f.age >= f.life) l.splice(i, 1);
    }
  }

  /**
   * Draw one with its source at (sx, sy), `k` screen pixels to a room unit. `side` is how much of its spray runs
   * across your view (-1 all to the left .. 1 all to the right).
   */
  draw(g: CanvasRenderingContext2D, f: Fx, sx: number, sy: number, k: number, side: number, near: number) {
    const s = strip(f.name);
    if (!s) return;
    const d = f.def;
    const fr = d.loop ? ((f.age / d.ms) | 0) % d.n : Math.min(d.n - 1, (f.age / d.ms) | 0);
    const sc = (f.size / d.h) * k;
    const w = d.w * sc;
    const h = d.h * sc;
    if (h < 2) return;
    g.save();
    g.translate(sx, sy);
    if (f.dx || f.dy) g.scale((side < 0 ? -1 : 1) * Math.max(0.38, Math.abs(side)), 1);
    if (f.rot) g.rotate(f.rot);
    g.globalAlpha = Math.min(1, near) * (d.loop ? Math.min(1, (f.life - f.age) / 140) : 1);
    g.imageSmoothingEnabled = sc < 1;
    try {
      g.drawImage(tinted(s, f.pal), fr * d.w, 0, d.w, d.h, -d.ax * w, -d.ay * h, w, h);
    } catch {
      /* not drawable: leave it out */
    }
    g.imageSmoothingEnabled = false;
    g.restore();
  }
}
