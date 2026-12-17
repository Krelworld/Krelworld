import Phaser from "phaser";

/**
 * TOWN DEPTH: makes Krelford read as a place with height, without redrawing any of it.
 *
 *  - roads sit below the grass, and aren't ruled lines: each has a wandering edge with a kerb of separate stones (their
 *    tops, their faces on the far side, the shadow they throw on the tarmac), repairs, cracks and a worn white line;
 *    the plaza is a raised slab
 *  - everything standing throws a shadow the same way (the sun's low in the west): buildings as blocks, street
 *    furniture and trees as sheared silhouettes
 *  - whatever is drawn in front of the lad (he's walked behind a building or a tree) goes see-through while he's there
 *  - a building with a turning sheet shows a little more of one side or the other as it crosses the screen
 *
 * Nothing here blocks, moves or owns anything in the town: it only adds flat drawings on the ground, and turns other
 * things' alpha down and back up.
 */

type Rect = [x: number, y: number, w: number, h: number];
type Pic = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;

export interface TownDepthOpts {
  /** Tarmac (lower than the ground around it). */
  roads: Rect[];
  /** The paved square (higher than the ground around it). */
  plaza: Rect;
  /** How big the town is. */
  world: [w: number, h: number];
  /** The buildings' pictures, by id. */
  buildings: Record<string, Phaser.GameObjects.Image>;
  /** The lad (or whoever is being walked about). */
  avatar: () => Phaser.GameObjects.Sprite | undefined;
}

// which way shadows fall, per pixel of height: mostly east, a little towards us
const SUN_X = 0.5;
const SUN_Y = 0.2;
const SHADOW = 0x150b2b;
const SHADOW_ALPHA = 0.34;

/** Flat things: no shadow, and they can't hide anybody. */
const FLAT = new Set(["hd_puddle", "hd_flowerbed", "hd_carpet", "hd_crack", "hd_hole", "hd_sandpit", "hd_damp", "hd_mould", "hd_kr_litter", "hd_gate", "hd_pigeon"]);

const inRect = (r: Rect, x: number, y: number) => x >= r[0] && x < r[0] + r[2] && y >= r[1] && y < r[1] + r[3];

// ------------------------------------------------------------------------------------------------------ the ground

/**
 * Walk one side of a rectangle in small steps and hand back the stretches where `keep` holds, as [from, to] along it
 * (so a kerb is a handful of long rectangles, not thousands of little ones).
 */
function runs(from: number, to: number, keep: (t: number) => boolean, step = 4): [number, number][] {
  const out: [number, number][] = [];
  let start: number | null = null;
  for (let t = from; t < to; t += step) {
    const ok = keep(t + step / 2);
    if (ok && start === null) start = t;
    if (!ok && start !== null) {
      out.push([start, t]);
      start = null;
    }
  }
  if (start !== null) out.push([start, to]);
  return out;
}

// Everything below is worked out from where a pixel is, never from Math.random: the town must come out the same
// every time, and nothing here may use up the game's dice.
const hash2 = (x: number, y: number) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Smooth noise, -1..1. */
const vnoise = (x: number, y: number) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy) * 2 - 1;
};
const mulberry = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

interface Pixels { w: number; h: number; d: Uint8ClampedArray }
function pixelsOf(sc: Phaser.Scene, key: string): Pixels | null {
  if (!sc.textures.exists(key)) return null;
  const src = sc.textures.get(key).getSourceImage() as HTMLImageElement;
  const c = document.createElement("canvas");
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(src, 0, 0);
  try {
    return { w: c.width, h: c.height, d: ctx.getImageData(0, 0, c.width, c.height).data };
  } catch {
    return null;
  }
}

/** A box blur, across then down, `src` into `dst` (and back into `src` as scratch). */
function boxBlur(src: Float32Array, dst: Float32Array, w: number, h: number, r: number) {
  const n = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = 0;
    for (let x = -r; x <= r; x++) sum += src[row + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      dst[row + x] = sum / n;
      sum += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let y = -r; y <= r; y++) sum += dst[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      src[y * w + x] = sum / n;
      sum += dst[Math.min(h - 1, y + r + 1) * w + x] - dst[Math.max(0, y - r) * w + x];
    }
  }
}

const ROUND = 14; // how round a road's corners are
const BAND = 18; // how far outside a road its picture reaches
const KERB = 3; // a kerbstone's width
const STONE = 14; // and its length

/**
 * One picture per road, laid over the flat tarmac: its edge wanders a pixel or two either way and rounds its corners
 * (grass painted back over the tarmac where it's eaten in, tarmac over the grass where it's spread), with a kerb of
 * separate stones along it - some sunk, some mossy - grime in the gutter, a few repairs and cracks, and what's left
 * of the white line. Made once and kept: the roads never move.
 */
function roadPictures(sc: Phaser.Scene, o: TownDepthOpts): boolean {
  const grass = pixelsOf(sc, "tile_grass");
  const tar = pixelsOf(sc, "tile_road");
  if (!grass || !tar) return false;
  const [WW, WH] = o.world;
  const keyOf = (n: number) => `town:road${n}`;
  const place = (n: number, x: number, y: number) => sc.add.image(x, y, keyOf(n)).setOrigin(0).setDepth(0.5);
  const boxOf = (r: Rect) => {
    const x0 = Math.max(0, r[0] - BAND);
    const y0 = Math.max(0, r[1] - BAND);
    return { x0, y0, w: Math.min(WW, r[0] + r[2] + BAND) - x0, h: Math.min(WH, r[1] + r[3] + BAND) - y0 };
  };
  if (o.roads.every((_, n) => sc.textures.exists(keyOf(n)))) {
    o.roads.forEach((r, n) => place(n, boxOf(r).x0, boxOf(r).y0));
    return true;
  }
  // (off the edge of the world the road just carries on)
  const paved = (x: number, y: number) => {
    x = Math.min(WW - 1, Math.max(0, x));
    y = Math.min(WH - 1, Math.max(0, y));
    return inRect(o.plaza, x, y) || o.roads.some((r) => inRect(r, x, y));
  };
  const gap = (r: Rect, x: number, y: number) => Math.hypot(Math.max(r[0] - x, 0, x - (r[0] + r[2] - 1)), Math.max(r[1] - y, 0, y - (r[1] + r[3] - 1)));
  // who has already drawn on a pixel (roads cross)
  const owner = new Uint8Array(WW * WH);
  const M = 2 * ROUND;
  const SPAN = 2 * ROUND + 1;

  o.roads.forEach((r, n) => {
    const { x0, y0, w, h } = boxOf(r);
    const key = keyOf(n);
    if (sc.textures.exists(key)) sc.textures.remove(key);
    const tex = sc.textures.createCanvas(key, w, h);
    if (!tex) return;
    const img = tex.context.createImageData(w, h);
    const px = img.data;
    const me = n + 1;
    /** Paint a colour over what's there. */
    const over = (x: number, y: number, c: number, a: number) => {
      if (x < x0 || y < y0 || x >= x0 + w || y >= y0 + h || a <= 0) return;
      const at = x + y * WW;
      if (owner[at] && owner[at] !== me) return;
      owner[at] = me;
      const k = ((y - y0) * w + (x - x0)) * 4;
      const a0 = px[k + 3] / 255;
      const out = a + a0 * (1 - a);
      px[k] = (((c >> 16) & 255) * a + px[k] * a0 * (1 - a)) / out;
      px[k + 1] = (((c >> 8) & 255) * a + px[k + 1] * a0 * (1 - a)) / out;
      px[k + 2] = ((c & 255) * a + px[k + 2] * a0 * (1 - a)) / out;
      px[k + 3] = out * 255;
    };
    const tile = (t: Pixels, x: number, y: number) => {
      const k = ((((y % t.h) + t.h) % t.h) * t.w + (((x % t.w) + t.w) % t.w)) * 4;
      return (t.d[k] << 16) | (t.d[k + 1] << 8) | t.d[k + 2];
    };
    const shade = (c: number, f: number) => (Math.min(255, ((c >> 16) & 255) * f) << 16) | (Math.min(255, ((c >> 8) & 255) * f) << 8) | Math.min(255, (c & 255) * f);
    const mix = (c: number, d: number, t: number) =>
      ((((c >> 16) & 255) * (1 - t) + ((d >> 16) & 255) * t) << 16) | ((((c >> 8) & 255) * (1 - t) + ((d >> 8) & 255) * t) << 8) | ((c & 255) * (1 - t) + (d & 255) * t);

    // how much paving is round each pixel: 1 well inside a road, 0 well out on the grass, and the half-way line is
    // the road's edge with its corners rounded
    const mw = w + 2 * M;
    const mh = h + 2 * M;
    const F = new Float32Array(mw * mh);
    const tmp = new Float32Array(mw * mh);
    for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) F[j * mw + i] = paved(x0 + i - M, y0 + j - M) ? 1 : 0;
    boxBlur(F, tmp, mw, mh, ROUND);
    boxBlur(F, tmp, mw, mh, ROUND);

    const TOP = 0xb4aac8;
    const TOP_LIT = 0xcbc2de;
    const FACE = 0x74698f;
    const DARK = 0x150b2b;
    const DIRT = 0x1d2a1c;
    const MOSS = 0x6c9858;
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const at = (j + M) * mw + i + M;
        const f = F[at];
        if (f < 0.002 || f > 0.998) continue;
        const x = x0 + i;
        const y = y0 + j;
        if (inRect(o.plaza, x, y)) continue;
        // the square has its own edge: leave whatever is nearer to it than to a road
        let near = 1e9;
        for (const q of o.roads) near = Math.min(near, gap(q, x, y));
        if (gap(o.plaza, x, y) < near) continue;
        let gx = F[at + 1] - F[at - 1];
        let gy = F[at + mw] - F[at - mw];
        const gl = Math.hypot(gx, gy) || 1;
        gx /= gl;
        gy /= gl;
        // how far inside the road's edge, in pixels (the blur's ramp, undone), then pushed about
        const t = 1 - Math.sqrt(Math.max(0, 1 - 2 * Math.abs(f - 0.5)));
        const d = (f < 0.5 ? -t : t) * SPAN + 1.8 * vnoise(x / 130, y / 130) + 1.1 * vnoise(x / 41 + 20, y / 41 + 20) + 0.7 * vnoise(x / 11 + 50, y / 11 + 50);
        const wasRoad = paved(x, y);
        // which kerbstone this is, counting along the edge
        const along = Math.abs(gx) > Math.abs(gy) ? y : x;
        const side = Math.abs(gx) > Math.abs(gy) ? (gx > 0 ? 1 : 2) : gy > 0 ? 3 : 4;
        const stone = Math.floor(along / STONE);
        const seed = n * 8 + side;
        const joint = ((along % STONE) + STONE) % STONE === Math.floor(hash2(stone, seed) * 3);
        const sunk = hash2(stone, seed + 97) < 0.07;
        const mossy = hash2(stone, seed + 211) < 0.1;
        const grain = 0.94 + 0.12 * hash2(stone * 7 + 3, seed) + 0.05 * (hash2(x, y) - 0.5);
        if (d >= 0) {
          // tarmac
          if (!wasRoad) over(x, y, tile(tar, x - r[0], y - r[1]), 1);
          const face = gy > 0.45 ? 2.6 * gy : 0;
          if (d < face) over(x, y, shade(joint ? 0x5d5378 : FACE, sunk ? grain * 0.8 : grain), 1);
          else if (gy > 0.45 && d < face + 3.5) over(x, y, DARK, 0.32 * (1 - (d - face) / 3.5));
          else if (gx > 0.45 && d < 4) over(x, y, DARK, 0.28 * (1 - d / 4));
          // grime in the gutter
          if (d >= face && d < 11) over(x, y, DARK, 0.15 * (1 - d / 11) * (0.5 + 0.5 * vnoise(x / 9, y / 9 + 9)));
        } else if (d >= -KERB && !(sunk && d < -1.6)) {
          // the kerbstone's top
          let c = d < -KERB + 1 && (gy > 0.45 || gx > 0.45) ? TOP_LIT : TOP;
          if (joint) c = 0x8d83a6;
          if (mossy && hash2(x + 31, y) < 0.55) c = mix(c, MOSS, 0.55);
          over(x, y, shade(c, sunk ? grain * 0.78 : grain), 1);
        } else {
          // grass, worn to dirt against the kerb
          if (wasRoad) over(x, y, tile(grass, x, y), 1);
          const e = -KERB - d;
          if (e < 1 && (gy < -0.45 || gx < -0.45)) over(x, y, DARK, 0.3);
          else if (e < 4.5) over(x, y, DIRT, 0.26 * (1 - e / 4.5) * (0.45 + 0.55 * hash2(x, y + 77)));
        }
      }
    }

    // ---- the surface: only ever well inside this road, and never on the square
    const inside = (x: number, y: number) => inRect(r, x, y) && !inRect(o.plaza, x, y) && F[(y - y0 + M) * mw + x - x0 + M] > 0.998;
    const flat = r[2] >= r[3];
    const long = flat ? r[2] : r[3];
    const wide = flat ? r[3] : r[2];
    const rnd = mulberry(7001 + n * 131);
    // patched tarmac
    for (let k = 0, count = Math.floor(long / 210); k < count; k++) {
      const pl = Math.round(26 + rnd() * 46);
      const pw = Math.round(13 + rnd() * Math.min(22, wide * 0.3));
      const al = Math.round((k + 0.15 + rnd() * 0.7) * (long / count) - pl / 2);
      const ac = Math.round(8 + rnd() * Math.max(1, wide - pw - 16));
      const pale = rnd() < 0.3;
      const a = pale ? 0.07 : 0.1 + rnd() * 0.08;
      for (let v = 0; v < pw; v++) {
        for (let u = 0; u < pl; u++) {
          const x = r[0] + (flat ? al + u : ac + v);
          const y = r[1] + (flat ? ac + v : al + u);
          if (!inside(x, y)) continue;
          const e = Math.min(u, pl - 1 - u, v, pw - 1 - v) + 1.7 * vnoise(x / 6, y / 6 + n);
          if (e < 0.4) continue;
          if (e < 1.5) over(x, y, DARK, pale ? 0.12 : a + 0.13);
          else over(x, y, pale ? 0xc4b9ea : DARK, a * (0.85 + 0.3 * hash2(x, y + 5)));
        }
      }
    }
    // cracks
    for (let k = 0, count = Math.floor(long / 260); k < count; k++) {
      let cx = (k + rnd()) * (long / count);
      let cy = 6 + rnd() * (wide - 12);
      let dir = rnd() * Math.PI * 2;
      for (let step = 0, len = 16 + rnd() * 40; step < len; step++) {
        const x = Math.round(r[0] + (flat ? cx : cy));
        const y = Math.round(r[1] + (flat ? cy : cx));
        if (inside(x, y)) over(x, y, DARK, 0.3 + 0.2 * rnd());
        dir += (rnd() - 0.5) * 1.1;
        cx += Math.cos(dir);
        cy += Math.sin(dir) * 0.8;
      }
    }
    // what's left of the white line (long roads only; not through a junction or the square)
    if (long >= 420 && wide >= 60) {
      const others = o.roads.filter((q) => q !== r);
      const clear = (x: number, y: number) => !inRect(o.plaza, x, y) && !others.some((q) => inRect([q[0] - 12, q[1] - 12, q[2] + 24, q[3] + 24], x, y));
      const PAINT = 0xe6ddf5;
      for (let s = 20, k = 0; s < long - 36; s += 38, k++) {
        const len = 13 + Math.floor(hash2(k, n + 400) * 7);
        const wear = hash2(k, n + 500);
        const gone = hash2(k, n + 600) < 0.14;
        const ends = (u: number) => (flat ? clear(r[0] + s + u, r[1] + wide / 2) : clear(r[0] + wide / 2, r[1] + s + u));
        if (!ends(0) || !ends(len)) continue;
        for (let u = 0; u < len; u++) {
          const mid = Math.round(wide / 2 + 1.3 * vnoise((s + u) / 80, n + 0.5));
          for (let v = -1; v <= 1; v++) {
            const x = r[0] + (flat ? s + u : mid + v);
            const y = r[1] + (flat ? mid + v : s + u);
            let keep = gone ? 0.3 : 0.93 - 0.3 * (1 - wear);
            if (u < 2 || u >= len - 2) keep -= 0.35;
            if (v !== 0) keep -= 0.14;
            if (hash2(x, y + 900) < keep && inside(x, y)) over(x, y, PAINT, (0.3 + 0.22 * wear) * (0.8 + 0.4 * hash2(x + 3, y)));
          }
        }
      }
    }
    tex.context.putImageData(img, 0, 0);
    tex.refresh();
    place(n, x0, y0);
  });
  return true;
}

function drawGround(sc: Phaser.Scene, o: TownDepthOpts) {
  roadPictures(sc, o);
  const g = sc.add.graphics().setDepth(0.5);
  const DARK = 0x150b2b;
  // the square: a slab a step up from everything round it
  const [px, py, pw, ph] = o.plaza;
  const road = (x: number, y: number) => o.roads.some((r) => inRect(r, x, y));
  for (const [a, b] of runs(px, px + pw, (t) => !road(t, py + ph + 4))) {
    g.fillStyle(0x8d7f95, 1).fillRect(a, py + ph, b - a, 5);
    g.fillStyle(DARK, 0.3).fillRect(a + 4, py + ph + 5, b - a, 4);
  }
  for (const [a, b] of runs(py, py + ph, (t) => !road(px + pw + 4, t))) g.fillStyle(DARK, 0.26).fillRect(px + pw, a + 4, 5, b - a);
  for (const [a, b] of runs(px, px + pw, (t) => !road(t, py - 4))) g.fillStyle(0xfff4f4, 0.55).fillRect(a, py, b - a, 2);
  for (const [a, b] of runs(py, py + ph, (t) => !road(px - 4, t))) g.fillStyle(0xfff4f4, 0.45).fillRect(px, a, 2, b - a);
  return g;
}

// ----------------------------------------------------------------------------------------------------- shadows

interface Box { x: number; y: number; w: number; h: number }
const boxes = new Map<string, Box>();

/** Where the drawing actually is inside a picture's frame (they have empty margins), in frame pixels. */
function drawnBox(fr: Phaser.Textures.Frame): Box {
  const id = `${fr.texture.key}/${fr.name}`;
  const had = boxes.get(id);
  if (had) return had;
  const w = fr.cutWidth;
  const h = fr.cutHeight;
  let box: Box = { x: 0, y: 0, w, h };
  try {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const cx = cv.getContext("2d", { willReadFrequently: true })!;
    cx.drawImage(fr.source.image as CanvasImageSource, fr.cutX, fr.cutY, w, h, 0, 0, w, h);
    const px = cx.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (px[(y * w + x) * 4 + 3] > 40) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    if (x1 >= x0 && y1 >= y0) box = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  } catch {
    // (can't be read: take the whole frame)
  }
  boxes.set(id, box);
  return box;
}

/**
 * A standing thing's shadow, baked once per picture: its silhouette laid over to the east, its foot where the
 * thing's foot is. Returns the texture's key and how far the shadow's own corner is from the frame's.
 */
function bakeShadow(sc: Phaser.Scene, fr: Phaser.Textures.Frame): { key: string; box: Box } | null {
  const key = `shd:${fr.texture.key}/${fr.name}`;
  const box = drawnBox(fr);
  if (sc.textures.exists(key)) return { key, box };
  const H = box.h;
  const W = Math.ceil(box.w + SUN_X * H) + 2;
  const Hs = Math.ceil(SUN_Y * H) + 2;
  const t = sc.textures.createCanvas(key, W, Hs);
  if (!t) return null;
  try {
    const cx = t.getContext();
    // (x, y) in the drawing -> (x + SUN_X * height above its foot, SUN_Y * height above its foot)
    cx.setTransform(1, 0, -SUN_X, -SUN_Y, SUN_X * H, SUN_Y * H);
    cx.drawImage(fr.source.image as CanvasImageSource, fr.cutX + box.x, fr.cutY + box.y, box.w, H, 0, 0, box.w, H);
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.globalCompositeOperation = "source-in";
    cx.fillStyle = "#" + SHADOW.toString(16).padStart(6, "0");
    cx.fillRect(0, 0, W, Hs);
    t.refresh();
  } catch {
    sc.textures.remove(key);
    return null;
  }
  return { key, box };
}

function drawShadows(sc: Phaser.Scene, o: TownDepthOpts, standing: Pic[]) {
  const made: Phaser.GameObjects.GameObject[] = [];
  // buildings are blocks on a diamond of ground: the diamond, slid along the way the sun throws it
  const g = sc.add.graphics().setDepth(1.2);
  made.push(g);
  g.fillStyle(SHADOW, SHADOW_ALPHA);
  for (const img of Object.values(o.buildings)) {
    if (!img.active || !img.visible) continue;
    const b = drawnBox(img.frame);
    const k = img.scaleX;
    const left = img.x - img.displayWidth * img.originX + b.x * k;
    const bottom = img.y - img.displayHeight * img.originY + (b.y + b.h) * k;
    const w = b.w * k;
    const tall = Math.max(20, b.h * k - w / 2);
    const dx = Math.min(120, tall * SUN_X);
    const dy = Math.min(48, tall * SUN_Y);
    const cx = left + w / 2;
    const mid = bottom - w / 4;
    // (the hull of the diamond and the diamond moved by (dx, dy): what it sweeps out)
    g.fillPoints(
      [
        { x: left, y: mid },
        { x: cx, y: bottom - w / 2 },
        { x: cx + dx, y: bottom - w / 2 + dy },
        { x: left + w + dx, y: mid + dy },
        { x: cx + dx, y: bottom + dy },
        { x: cx, y: bottom },
      ],
      true,
    );
  }
  // everything else that stands: its own silhouette, laid over
  for (const p of standing) {
    const baked = bakeShadow(sc, p.frame);
    if (!baked) continue;
    const k = p.scaleX;
    const left = p.x - p.displayWidth * p.originX + baked.box.x * k;
    const foot = p.y - p.displayHeight * p.originY + (baked.box.y + baked.box.h) * k;
    made.push(sc.add.image(left, foot - 2 * k, baked.key).setOrigin(0, 0).setScale(k).setAlpha(SHADOW_ALPHA).setDepth(1.2));
  }
  return made;
}

// ---------------------------------------------------------------------------------------------------- see-through

const THIN = 0.4;

function seeThrough(sc: Phaser.Scene, o: TownDepthOpts, tall: Pic[]) {
  // what each thing's alpha was last set to here (anything else that changes it takes it back off us)
  const ours = new Map<Pic, number>();
  const covers = (p: Pic, x: number, y: number) => {
    const fx = (x - (p.x - p.displayWidth * p.originX)) / p.scaleX;
    const fy = (y - (p.y - p.displayHeight * p.originY)) / p.scaleY;
    if (fx < 0 || fy < 0 || fx >= p.frame.width || fy >= p.frame.height) return false;
    return (sc.textures.getPixelAlpha(Math.floor(fx), Math.floor(fy), p.texture.key, p.frame.name) ?? 0) > 60;
  };
  const tick = () => {
    const av = o.avatar();
    if (!av?.active) return;
    const h = av.displayHeight;
    for (const p of tall) {
      if (!p.active) continue;
      const mine = ours.get(p);
      // (somebody else is fading it in or out: a cutscene, the bombing)
      if (mine === undefined ? p.alpha !== 1 : Math.abs(p.alpha - mine) > 0.001) {
        ours.delete(p);
        continue;
      }
      // hidden if it's drawn over him and has paint where his head, middle or feet are
      const hidden = p.visible && p.depth > av.depth && Math.abs(av.x - p.x) < p.displayWidth && (covers(p, av.x, av.y - h * 0.3) || covers(p, av.x, av.y) || covers(p, av.x, av.y + h * 0.3));
      const want = hidden ? THIN : 1;
      if (p.alpha === want) {
        if (want === 1) ours.delete(p);
        continue;
      }
      const next = Math.abs(want - p.alpha) < 0.04 ? want : p.alpha + (want - p.alpha) * 0.22;
      p.setAlpha(next);
      ours.set(p, next);
    }
  };
  sc.events.on(Phaser.Scenes.Events.POST_UPDATE, tick);
  sc.events.once(Phaser.Scenes.Events.SHUTDOWN, () => sc.events.off(Phaser.Scenes.Events.POST_UPDATE, tick));
}

// -------------------------------------------------------------------------------------------------------- turning

/**
 * Buildings that turn as you walk past. Each has a sheet of the same building seen from a row of angles, the middle
 * frame square on - and that middle frame IS the building's ordinary sprite, pixel for pixel: the others are the same
 * sprite with every pixel put at its depth (taken from a 3D model made of the sprite) and the camera swung up to 8
 * degrees either way. `bld3d_<art>` is the full sheet (17 angles), `bld3dp_<art>` the phones' (9); only one is loaded.
 * The number is the row of a frame that the sprite's bottom edge sits on.
 *
 * Not here, and so never turning: HOME, UNIVERSITY, CROBLEY_FACTORY and BOGGOR, whose models didn't match their
 * sprites well enough (parts tore when turned).
 */
const TURNING: Record<string, number> = {
  ABANDONED: 131, ARCHIVE: 165, BANK: 192, BAN_TRIBUNAL: 192, BONKY_TEMPLE: 178, BOOTH: 109, CITADEL: 545, FIXER_UPPER: 161,
  GYM: 152, MINISTRY: 204, OLD_FLAT: 130, POLICE: 134, POLSON_ROAD: 144, PUB: 175, TOWN_HALL: 176, WILDERN: 175,
};

function turnBuildings(sc: Phaser.Scene, o: TownDepthOpts) {
  const turning: { img: Phaser.GameObjects.Image; key: string; n: number; at: number }[] = [];
  for (const img of Object.values(o.buildings)) {
    // (by the picture it's wearing, not its id: the Krunch Pit wears the Bonky temple, and a ruin doesn't turn)
    const art = img.texture.key.startsWith("bld_") ? img.texture.key.slice(4) : "";
    const foot = TURNING[art];
    const full = sc.textures.exists(`bld3d_${art}`);
    const key = full ? `bld3d_${art}` : `bld3dp_${art}`;
    if (foot === undefined || !sc.textures.exists(key)) continue;
    // (counted here, not asked of the sheet: a sheet is a grid, and its last row has empty cells)
    const n = full ? 17 : 9;
    const mid = n >> 1;
    // the sprite's bottom edge stays where it was
    const bottom = img.y + img.displayHeight * (1 - img.originY);
    img.setTexture(key, mid);
    img.setOrigin(0.5, (foot + 1) / img.frame.height).setY(bottom);
    turning.push({ img, key, n, at: mid });
  }
  if (!turning.length) return;
  const cam = sc.cameras.main;
  const tick = () => {
    const v = cam.worldView;
    for (const t of turning) {
      // (something else has redressed it since - a building blown up, say: leave it be)
      if (!t.img.active || t.img.texture.key !== t.key) continue;
      // to the right of the middle of the screen we see more of its left side, and the other way about
      const off = Phaser.Math.Clamp((t.img.x - v.centerX) / (v.width * 0.55), -1, 1);
      const mid = t.n >> 1;
      const want = Phaser.Math.Clamp(Math.round(mid + off * mid), 0, t.n - 1);
      if (want !== t.at) {
        t.at = want;
        t.img.setFrame(want);
      }
    }
  };
  sc.events.on(Phaser.Scenes.Events.POST_UPDATE, tick);
  sc.events.once(Phaser.Scenes.Events.SHUTDOWN, () => sc.events.off(Phaser.Scenes.Events.POST_UPDATE, tick));
}

// ------------------------------------------------------------------------------------------------------------------

/** Call once the town has been drawn. */
export function townDepth(sc: Phaser.Scene, o: TownDepthOpts) {
  // (the town keeps its list of building pictures between visits, so a building that isn't standing this time is
  // still in it as a dead picture from last time: only the ones standing now count)
  o = { ...o, buildings: Object.fromEntries(Object.entries(o.buildings).filter(([, img]) => img.active && img.scene === sc)) };
  drawGround(sc, o);
  turnBuildings(sc, o);
  const buildings = new Set<Pic>(Object.values(o.buildings));
  // street furniture, trees, the tower: anything drawn from the generated props that stands up
  const standing: Pic[] = [];
  for (const c of sc.children.list) {
    if (!(c instanceof Phaser.GameObjects.Image) && !(c instanceof Phaser.GameObjects.Sprite)) continue;
    const key = c.texture.key.replace(/_anim$/, "");
    if (!key.startsWith("hd_") || FLAT.has(key) || buildings.has(c)) continue;
    if (c.scrollFactorX !== 1 || !c.visible || c.displayHeight < 20 || c.depth < 2) continue;
    standing.push(c);
  }
  drawShadows(sc, o, standing);
  seeThrough(sc, o, [...buildings, ...standing.filter((p) => p.displayHeight >= 60)]);
}
