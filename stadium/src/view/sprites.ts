// PixelLab characters in the game: five base sheets (8 directions standing, 8 x 8 walk
// frames, 88px cells), recoloured at load time so one fat fan can be every supporter,
// barman and disguise, and one steward can be police. A workable stopgap until the full
// 48px cast is generated.
import Phaser from "phaser";
import { assetURL } from "./packs";
import EXTRAS from "../../assets/art/extras.json";
import HEADS_JSON from "../../assets/art/heads.json";
/** Where the head is in each base's lying picture, per direction: [x, y, radius] in the cell (measured from the art). */
export const HEADS: Record<string, number[][]> = HEADS_JSON as Record<string, number[][]>;

/** Extra animation sheets each base has (punch, hit, fall, ...): one row per direction, frames across. */
export const EXTRA: Record<string, string[]> = EXTRAS as Record<string, string[]>;

export const CELL = 88;
/** Frames a row in the stands' atlas (SpriteBank.crowdAtlas): sitting, arms up, booing; four facings each. */
export const CROWD_COLS = 12;
export const BASES = ["fan", "steward", "england", "portugal", "referee", "fanbare", "fandress", "fannaked", "lad", "woman", "oldboy", "police", "suit", "bigman", "horse", "horsefree", "horsefan", "mascot", "womanbare", "englandbare"] as const;
export type Base = (typeof BASES)[number];
/** Pixel rows (within a cell) of the figure's feet and the top of the head. */
export const FEET = 73, HEAD = 13;
/** Cell size and foot row per base (the mounted officer needs a bigger cell). */
export const cellOf = (b: string) => (b.startsWith("horse") ? 128 : CELL);
export const feetOf = (b: string) => (b.startsWith("horse") ? 108 : FEET);

/** Which of the 8 directions a facing angle (radians, y down) is closest to. Sheet order: S, SE, E, NE, N, NW, W, SW. */
let DIR_YAW = 0;
/** The 3D view is turned about the vertical: which of a sprite's eight pictures shows for a facing turns with it. */
export function setDirYaw(yaw: number): void { DIR_YAW = yaw; }
export function dirIndex(a: number): number {
  const order = [2, 1, 0, 7, 6, 5, 4, 3];
  a += DIR_YAW;
  const k = Math.round(((a % (2 * Math.PI)) + 2 * Math.PI) / (Math.PI / 4)) % 8;
  return order[k];
}

export interface Recolour {
  shirt?: number;
  trim?: number;
  legs?: number;
  vest?: number;
  skin?: number;
  /** Trousers off (the fat fan with no shirt): everything from the waist to the ankles goes this skin tone. */
  naked?: number;
  /** A footballer's shorts and pants round his ankles: waistband to hem painted this skin tone (wristbands too, on a
   *  Portugal man: the same green). The ring at his ankles and the mosaic are drawn over him (storyView.ts). */
  bare?: number;
  /** A stick-on moustache, painted on the face in every frame (so it moves with the head). */
  tache?: number;
  /** A wig, painted over the head in every frame; `wigLong` 1 for the long one down to the shoulders. */
  wig?: number;
  wigLong?: number;
  /** Blood on him: spattered into every frame of every sheet, so it is on his body however he moves. */
  blood?: number;
  /** Grozz: bald as a coot. The crown's stubble painted out to skin, with a shine on top. */
  bald?: number;
  /** Somebody else's face, worn (WP3): its skin tone. Painted onto the head in every frame and every
   *  direction, so it is part of him however he turns or moves: from the front a slack, sagging face a size
   *  too big with holes cut for his eyes; from the side its edge and the bootlace; from behind the lace's knot. */
  mask?: number;
  /** While it is going on: how many pixels above its place it still sits (the transformation's in-between frames). */
  maskUp?: number;
}

/** Blood on somebody: blots and flecks painted onto the figure in every frame, placed by the figure's own outline
 *  in that frame (so they sit on his chest, belly, arms and boots whichever way he faces and however he moves),
 *  and only where there is figure to paint on. Blocks, not soft circles: it is pixel art. */
function spatter(cx: CanvasRenderingContext2D, cv: HTMLCanvasElement, C: number, sheet: string): void {
  const img = cx.getImageData(0, 0, cv.width, cv.height), d = img.data, W = cv.width;
  // [across, down, size, drip] within the figure's box. A splash across the chest and belly that has run, and
  // flecks further out (a forearm, a thigh, a boot). From behind, only the flecks: it went on his front.
  const SPLASH = [[0.5, 0.4, 4, 5], [0.42, 0.45, 3, 3], [0.57, 0.36, 3, 4], [0.54, 0.5, 2, 6], [0.46, 0.33, 2, 0]];
  const FLECKS = [[0.3, 0.52, 1, 2], [0.7, 0.48, 1, 0], [0.38, 0.7, 1, 2], [0.62, 0.76, 1, 0], [0.5, 0.93, 2, 0], [0.44, 0.24, 1, 0], [0.26, 0.4, 1, 0], [0.74, 0.6, 1, 2]];
  const DARK = [96, 8, 8], RED = [158, 18, 16];
  const dot = (cx0: number, cy0: number, X: number, Y: number, c: number[]) => {
    if (X < 0 || Y < 0 || X >= C || Y >= C) return;
    const i = ((cy0 + Y) * W + cx0 + X) * 4;
    // (Only on him, and the outline stays the outline.)
    if (d[i + 3] < 100 || d[i] + d[i + 1] + d[i + 2] < 70) return;
    const sh = 0.72 + 0.28 * ((d[i] + d[i + 1] + d[i + 2]) / 765);
    d[i] = c[0] * sh; d[i + 1] = c[1] * sh; d[i + 2] = c[2] * sh;
  };
  for (let cy0 = 0; cy0 < cv.height; cy0 += C) for (let cx0 = 0; cx0 < W; cx0 += C) {
    let x0 = C, x1 = -1, y0 = C, y1 = -1;
    for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) if (d[((cy0 + y) * W + cx0 + x) * 4 + 3] > 100) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) continue;
    // Which way he faces in this cell (sheets run S, SE, E, NE, N, NW, W, SW): his back for the three northerly ones.
    const dir = sheet === "rot" ? cx0 / C : cy0 / C, back = dir >= 3 && dir <= 5, side = dir === 2 || dir === 6 ? (dir === 2 ? 0.1 : -0.1) : 0;
    for (const [fx, fy, sz, drip] of back ? FLECKS : [...SPLASH, ...FLECKS]) {
      const bx = Math.round(x0 + (x1 - x0) * (fx + (sz > 1 ? side : 0))), by = Math.round(y0 + (y1 - y0) * fy);
      // A ragged diamond, darker in the middle; then where it has run.
      for (let y = -sz; y <= sz; y++) for (let x = -sz; x <= sz; x++) {
        const m = Math.abs(x) + Math.abs(y) * 1.25;
        if (m > sz + ((x * 5 + y * 3 + bx) % 3 === 0 ? 0.6 : 0)) continue;
        dot(cx0, cy0, bx + x, by + y, m <= sz * 0.45 ? DARK : RED);
      }
      for (let k = 1; k <= drip; k++) dot(cx0, cy0, bx + ((bx + by) % 2 ? 1 : -1), by + sz + k - 1, k === drip ? DARK : RED);
    }
  }
  cx.putImageData(img, 0, 0);
}

/** Paint a moustache and a wig onto every frame of a sheet, found from the figure itself: the top
 *  of the head and its width a few rows down, and which way the frame faces (sheets run S, SE, E,
 *  NE, N, NW, W, SW: across for standing, down the rows for animations). A face that's turned
 *  away gets no moustache; a wig is all you see from behind. */
function dressHead(cx: CanvasRenderingContext2D, cv: HTMLCanvasElement, sheet: string, rc: Recolour, C: number): void {
  const weapon = /^w(hammer|wrench|brick|bottle|glass|chair|cue|flag)$/.test(sheet);
  if (rc.tache === undefined && rc.wig === undefined && rc.bald === undefined && rc.mask === undefined) return;
  const img = cx.getImageData(0, 0, cv.width, cv.height), d = img.data, W = cv.width;
  const cols = Math.floor(cv.width / C), rows = Math.floor(cv.height / C);
  const op = (x: number, y: number) => d[(y * W + x) * 4 + 3] > 100;
  const put = (x: number, y: number, c: number, k = 1) => {
    if (x < 0 || y < 0 || x >= W || y >= cv.height) return;
    const i = (y * W + x) * 4, [r, g, b] = rgb(c);
    d[i] = Math.min(255, r * k); d[i + 1] = Math.min(255, g * k); d[i + 2] = Math.min(255, b * k); d[i + 3] = 255;
  };
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    const dir = sheet === "rot" ? col : row;
    // Lying down (the back half of a fall): the head's not at the top any more; leave it.
    if (sheet === "fall" && col >= 4) continue;
    const x0 = col * C, y0 = row * C;
    let top = -1, xa = x0, xb = x0 + C;
    if (weapon) {
      // A weapon swung over his head is the top of the picture, not his head: find the head by its skin instead,
      // the first row of it with skin under it for a few rows, and look only either side of it.
      const skin = (x: number, y: number) => { const i = (y * W + x) * 4, r = d[i], g = d[i + 1], b = d[i + 2];
        return d[i + 3] > 100 && r > 120 && g > r * 0.45 && g < r * 0.8 && b > r * 0.3 && b < g; };
      const mid = (y: number) => { let n = 0, sx = 0; for (let x = x0; x < x0 + C; x++) if (skin(x, y)) { n++; sx += x; } return n >= 3 ? sx / n : -1; };
      for (let y = y0; y < y0 + C - 8 && top < 0; y++) {
        const m = mid(y); if (m < 0) continue;
        let ok = true; for (let k = 2; k <= 6 && ok; k += 2) { const m2 = mid(y + k); if (m2 < 0 || Math.abs(m2 - m) > 6) ok = false; }
        if (ok) { top = y; xa = Math.max(x0, Math.round(m) - 13); xb = Math.min(x0 + C, Math.round(m) + 14); }
      }
    } else for (let y = y0; y < y0 + C && top < 0; y++) for (let x = x0; x < x0 + C; x++) if (op(x, y)) { top = y; break; }
    if (top < 0) continue;
    // (The head's own outline sits a row or two above its first skin.)
    if (weapon && top > y0) for (let x = xa; x < xb; x++) if (op(x, top - 1)) { top--; break; }
    const span = (y: number) => { let l = -1, r = -1; for (let x = xa; x < xb; x++) if (op(x, y)) { if (l < 0) l = x; r = x; } return [l, r]; };
    const [hl, hr] = span(top + 6), hc = (hl + hr) / 2, hw = hr - hl;
    if (hl < 0 || hw > 26) continue;
    const front = dir === 0 || dir === 1 || dir === 7, back = dir === 3 || dir === 4 || dir === 5;
    const toward = dir === 1 || dir === 2 || dir === 3 ? 1 : dir === 5 || dir === 6 || dir === 7 ? -1 : 0;
    if (rc.bald !== undefined && rc.wig === undefined) {
      // The crown (and, from behind, the whole back of the head): anything darker than skin that
      // isn't the outline becomes skin, keeping its light and shade. Then a glint on top.
      const deep = back ? 10 : toward && !front ? 5 : 4;
      const skin = [214, 128, 94];
      for (let y = top + 1; y <= top + deep; y++) {
        const [l, r] = span(y);
        if (l < 0) continue;
        for (let x = l + 1; x < r; x++) {
          if (!back && toward && y > top + 2 && (x - hc) * toward > 0) continue; // the face side, from the side
          const i = (y * W + x) * 4, L = lum(d[i], d[i + 1], d[i + 2]);
          if (L < 0.1 || L > 0.5) continue;
          const k = 0.62 + (L - 0.1) * 1.1;
          d[i] = Math.min(255, skin[0] * k); d[i + 1] = Math.min(255, skin[1] * k); d[i + 2] = Math.min(255, skin[2] * k);
        }
      }
      const gx = Math.round(hc - toward * 2 - 1);
      put(gx, top + 2, 0xfad8be, 1); put(gx + 1, top + 2, 0xfad8be, 0.95); put(gx, top + 3, 0xf5ac83, 1);
    }
    if (rc.wig !== undefined) {
      // Hair, not a tiled pattern: strands running down from a parting, darker underneath and at the
      // edges, a sheen across the top.
      const deep = back ? 13 : 5, hash2 = (x: number) => ((x * 7919) % 13) / 13;
      for (let y = top - 1; y <= top + deep; y++) {
        const [l0, r0] = span(Math.max(top, y)), l = y < top ? l0 + 2 : l0, r = y < top ? r0 - 2 : r0;
        if (l0 < 0) continue;
        for (let x = l; x <= r; x++) {
          if (!back && y > top + 3 && toward !== 0 && (x - hc) * toward > hw * 0.15) continue;
          const edge = x === l || x === r || y === top - 1, strand = (x + Math.round(hc)) % 2 === 0 ? 0.9 : 1, depth = 1 - (y - top) * 0.025;
          const sheen = y === top + 1 && Math.abs(x - hc) < hw * 0.3 ? 1.18 : 1;
          put(x, y, rc.wig, edge ? 0.5 : strand * depth * sheen * (0.94 + hash2(x) * 0.1));
        }
      }
      if (rc.wigLong) {
        // Down past the ears to the shoulders: a curtain each side (round the back from behind), the
        // ends a little ragged.
        for (let y = top + 4; y <= top + 20; y++) {
          const fall = 1 - (y - top - 4) * 0.012;
          if (back) {
            for (let x = Math.round(hl - 1); x <= Math.round(hr + 1); x++) {
              if (y > top + 17 && hash2(x + y) > 0.6) continue;
              put(x, y, rc.wig, (x === Math.round(hl - 1) || x === Math.round(hr + 1) ? 0.55 : (x % 2 ? 0.9 : 1)) * fall);
            }
            continue;
          }
          for (const side of [-1, 1]) {
            if (toward === side) continue;
            const ex = side < 0 ? hl - 1 : hr + 1;
            if (y > top + 17 && hash2(ex + y) > 0.5) continue;
            for (let k = 0; k < 3; k++) put(Math.round(ex - side * k), y, rc.wig, (k === 0 ? 0.55 : k === 1 ? 0.95 : 0.82) * fall);
          }
        }
      }
    }
    if (rc.tache !== undefined && !back) {
      // Upper lip: about two-thirds of the way down the head; nudged the way he's facing.
      const ly = top + 12, mx = Math.round(hc + toward * (toward && !front ? hw * 0.38 : hw * 0.12));
      const half = front && toward === 0 ? 3 : 2;
      for (let x = mx - half; x <= mx + half; x++) { put(x, ly, rc.tache, 1); put(x, ly + 1, rc.tache, 0.7); }
      put(mx - half - 1, ly + 1, rc.tache, 0.7); put(mx + half + 1, ly + 1, rc.tache, 0.7);
    }
    if (rc.mask !== undefined) wornFace(put, span, rc.mask, Math.round(hc), top - (rc.maskUp ?? 0), hl, hr, dir, (rc.maskUp ?? 0) > 0);
  }
  cx.putImageData(img, 0, 0);
}

/** A worn face (see Recolour.mask), drawn a pixel at a time onto one frame's head. `hc` is the middle of the
 *  head, `top` its top row, `hl`..`hr` its width a few rows down; `dir` is the frame's direction (S, SE, E,
 *  NE, N, NW, W, SW). The same few colours everywhere: dead skin, its shade, the wet red edge, the holes,
 *  Grozz's own eyes far back in them, teeth, and the bootlace that holds it on. */
const FACE_FRONT = [ // one eye hole small and high, the other big and low; nostrils; the mouth a long slack hole running downhill
  ".ESESESESESE.",
  "EMMMMMMMMMMME",
  "SMMMMMMMMMMME",
  "EMHHHMMMMMMMS",
  "SMHwHMMMHHHME",
  "EMMMMMMMHHwME",
  "SMMMMMsMHHHMS",
  "EMMMMsMsMMMME",
  "SMMMMHMHMMMME",
  "EMMMMMMMMMMMS",
  "EMHHHHHHMMMME",
  "EMMHTHHHHHMME",
  ".EMMHHHHHHHE.",
  "..EMMMMHHME..",
  "...EMMsMME...",
  "....EEMEE....",
  "......E......",
  "......E......",
];
const FACE_SIDE = [ // facing right; mirrored for left. Column 0 is three pixels behind the middle of the head.
  "BBBE......",
  "..EMMMMMM.",
  "..SMMMMMME",
  "BBEMMMHHME",
  "..SMMMHwME",
  "..EMMMMMMM",
  "BBSMMMMMMs",
  "..EMMMMMMH",
  "..SMMMMMMM",
  "..EMMMHHHH",
  "..EMMMHTHH",
  "...EMMMHHH",
  "...EMMMMMM",
  "....EMMMME",
  ".....EMME.",
  "......EE..",
];
const kxOf = (hc: number, toward: number) => hc - toward * 2;
function wornFace(put: (x: number, y: number, c: number, k?: number) => void, span: (y: number) => number[], tone: number, hc: number, top: number, hl: number, hr: number, dir: number, loose: boolean): void {
  // Dead skin: the borrowed tone, greyed and darkened.
  const [r0, g0, b0] = rgb(tone), grey = 0.3 * r0 + 0.59 * g0 + 0.11 * b0;
  const mix = (v: number) => Math.round((v * 0.62 + grey * 0.38) * 0.84);
  const M = (mix(r0) << 16) | (mix(g0) << 8) | mix(b0);
  const COL: Record<string, [number, number]> = { M: [M, 1], s: [M, 0.74], E: [0x7a0a0a, 1], S: [0x1a0c08, 1], H: [0x160608, 1], w: [0xd8d2c0, 0.92], T: [0xd8ccae, 1], B: [0x1a1208, 1] };
  const cell = (ch: string, x: number, y: number, row: number, rows: number) => {
    const c = COL[ch]; if (!c) return;
    // A little light from above: the brow is paler than the jowls.
    put(x, y, c[0], c[1] * (ch === "M" ? 1.06 - (row / rows) * 0.2 : 1));
  };
  const back = dir === 3 || dir === 4 || dir === 5, toward = dir === 1 || dir === 2 || dir === 3 ? 1 : dir === 5 || dir === 6 || dir === 7 ? -1 : 0;
  // While it's still going on it sits high and crooked.
  const skew = loose ? 2 : 0;
  if (back) {
    // From behind: the bootlace twice round the back of his head with a knot and two ends, and the edges of the
    // thing past his ears (more of it on the side he's turned towards), wet at the bottom.
    { const [l, r] = span(top + 7); if (l >= 0) for (let x = l; x <= r; x++) put(x, top + 7, 0x1a1208, 1); }
    const kx = kxOf(hc, toward);
    for (const [dx, dy] of [[-1, 6], [1, 6], [-1, 8], [1, 8], [-1, 9], [2, 9], [-2, 10], [2, 10]]) put(kx + dx, top + dy, 0x1a1208, 1);
    // The edges of the thing past his ears: a pixel of dead skin and a wet line, on the side he's turned towards (both, from square behind).
    for (const side of [-1, 1]) {
      if (toward !== 0 && toward !== side) continue;
      for (let y = top + 5; y <= top + 14; y++) {
        const [l, r] = span(y); if (l < 0) continue;
        const ex = side < 0 ? l : r;
        put(ex + side, y, 0x7a0a0a, 1); put(ex, y, M, 0.92 - (y - top) * 0.012);
      }
      const [l, r] = span(top + 15), ex = side < 0 ? l : r;
      if (l >= 0) put(ex, top + 16, 0x7a0a0a, 1);
    }
    return;
  }
  if (dir === 2 || dir === 6) {
    // In profile: the face hangs off the front of his head, an eye hole, the slack mouth, the wet edge by his
    // ear with its stitches, and the lace running back.
    const rows = FACE_SIDE.length, x0 = hc - toward * 3;
    for (let j = 0; j < rows; j++) for (let i = 0; i < FACE_SIDE[j].length; i++) {
      const ch = FACE_SIDE[j][i];
      if (ch === ".") continue;
      if (ch === "B") { // the lace: from here back to the edge of his head
        const [l, r] = span(top + 3 + j); if (l < 0) continue;
        const from = x0, to = toward > 0 ? l : r;
        for (let x = Math.min(from, to); x <= Math.max(from, to); x++) put(x, top + 3 + j, 0x1a1208, 1);
        continue;
      }
      cell(ch, x0 + toward * (i + skew), top + 3 + j, j, rows);
    }
    return;
  }
  // From the front (and the two front quarters, slid round the way he's looking): a size too big and slipped.
  const rows = FACE_FRONT.length, w = FACE_FRONT[0].length, ox = hc - 6 + toward * 2 + (toward === 0 ? 1 : 0) + skew;
  for (let j = 0; j < rows; j++) for (let i = 0; i < w; i++) {
    // The quarters: the far cheek is round the corner, so the pattern loses its far columns.
    if (toward > 0 && i < 2) continue;
    if (toward < 0 && i > w - 3) continue;
    const ch = FACE_FRONT[j][toward < 0 ? w - 1 - i : i];
    if (ch !== ".") cell(ch, ox + (toward < 0 ? i - 2 : i), top + 3 + j + (loose && i > 6 ? 1 : 0), j, rows);
  }
  void hl; void hr;
}

const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const lum = (r: number, g: number, b: number) => (0.3 * r + 0.59 * g + 0.11 * b) / 255;
function hsl(r: number, g: number, b: number): [number, number, number] {
  const mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255, l = (mx + mn) / 2, d = mx - mn;
  if (d < 1e-6) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  const R = r / 255, G = g / 255, B = b / 255;
  if (mx === R) h = ((G - B) / d) % 6; else if (mx === G) h = (B - R) / d + 2; else h = (R - G) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}

/** Paint a shade of `to`, as light or dark as the source pixel is relative to `ref` lightness. */
function shadeTo(data: Uint8ClampedArray, i: number, to: number, ref: number): void {
  const k = Math.max(0.2, Math.min(1.35, lum(data[i], data[i + 1], data[i + 2]) / ref));
  const [r, g, b] = rgb(to);
  data[i] = Math.min(255, r * k); data[i + 1] = Math.min(255, g * k); data[i + 2] = Math.min(255, b * k);
}

/** What each pixel of a base sheet is, by colour and by where it sits in the body. */
function classify(base: Base, r: number, g: number, b: number, y: number, lying = false): keyof Recolour | null {
  const [h, s, l] = hsl(r, g, b);
  const skin = h >= 8 && h <= 40 && s > 0.35 && l > 0.35 && l < 0.85 && r > b + 40;
  if (skin && base !== "mascot") return "skin";
  if (lying) {
    // On the floor the body isn't in its usual rows: go by colour alone.
    if (base === "steward" || base === "police") return h > 45 && h < 75 && s > 0.35 && l > 0.25 ? "vest" : null;
    // (Portugal's kit is its own colours: the red is the shirt, the green the shorts. Dark browns are what he has brought up.)
    if (base === "portugal") return (h < 12 || h > 335) && s > 0.45 && l > 0.2 ? "shirt" : h > 100 && h < 200 && s > 0.2 && l > 0.06 ? "legs" : null;
    if (s < 0.3 && l > 0.55) return base === "fanbare" ? null : "shirt";
    if (h > 190 && h < 250 && l > 0.08 && l < 0.3 && s > 0.25) return "trim";
    if (h > 190 && h < 250 && l >= 0.3) return "legs";
    return null;
  }
  switch (base) {
    case "lad":
    case "woman": {
      // A replica shirt over trackies or jeans.
      if (y >= 27 && y <= 50 && s < 0.3 && l > 0.5) return "shirt";
      if (y >= 27 && y <= 50 && h > 200 && h < 250 && l < 0.35 && l > 0.05) return "trim";
      return null;
    }
    case "fanbare":
      if (y > 53 && y <= 66 && h > 190 && h < 250 && l > 0.08) return "legs";
      return null;
    case "oldboy": case "police": case "suit": case "bigman": case "horse": case "horsefree": case "horsefan": case "mascot": case "fandress": case "fannaked": case "womanbare": case "englandbare":
      return null;
    case "fan":
    case "england": {
      const shirtRows = base === "fan" ? y >= 26 && y <= 53 : y >= 26 && y <= 50;
      const legRows = base === "fan" ? y > 53 && y <= 66 : y > 50 && y <= 60;
      if (shirtRows && s < 0.3 && l > 0.5) return "shirt";
      if (shirtRows && h > 200 && h < 250 && l < 0.35 && l > 0.05) return "trim";
      if (legRows && h > 190 && h < 250 && l > 0.08) return "legs";
      return null;
    }
    case "portugal": {
      if (y > 50 && y <= 60 && ((h > 100 && h < 200) || l < 0.25) && l > 0.04) return "legs";
      if (y >= 26 && y <= 50 && s > 0.3 && ((h < 15 || h > 330) || (h > 100 && h < 200))) return "shirt";
      return null;
    }
    case "steward":
      if (y >= 26 && y <= 52 && h > 45 && h < 75 && s > 0.35 && l > 0.25) return "vest";
      if (y > 52 && y <= 68 && l < 0.35) return "legs";
      return null;
    case "referee":
      if (y >= 26 && y <= 50 && l < 0.3) return "shirt";
      return null;
  }
}

/** Reference lightness of each part on each base, so shading maps across. */
const REF: Record<Base, Partial<Record<keyof Recolour, number>>> = {
  fan: { shirt: 0.93, trim: 0.15, legs: 0.5, skin: 0.7 },
  england: { shirt: 0.95, trim: 0.15, legs: 0.15, skin: 0.7 },
  portugal: { shirt: 0.38, legs: 0.25, skin: 0.7 },
  steward: { vest: 0.82, legs: 0.15, skin: 0.7 },
  referee: { shirt: 0.12, skin: 0.7 },
  fanbare: { legs: 0.5, skin: 0.62 },
  fandress: { skin: 0.62 }, fannaked: { skin: 0.62 },
  lad: { shirt: 0.92, trim: 0.15, skin: 0.7 },
  woman: { shirt: 0.92, trim: 0.15, skin: 0.72 }, womanbare: { skin: 0.72 }, englandbare: { skin: 0.7 },
  oldboy: { skin: 0.7 }, police: { skin: 0.7 }, suit: { skin: 0.7 }, bigman: { skin: 0.7 }, horse: {}, horsefree: {}, horsefan: {}, mascot: {},
};

export class SpriteBank {
  constructor(private scene: Phaser.Scene) {}

  /** In the 3D world these sheets are drawn by Three, a frame at a time, straight from their canvases: this canvas's own
   *  copy of each on the graphics card is never looked at, and a phone has better uses for the memory. While this is set,
   *  a sheet's copy is let go as soon as it is made (and can be had back: see `holdGL`). */
  static noGL = false;
  private static dropGL(scene: Phaser.Scene, key: string): void {
    if (!scene.textures.exists(key)) return;
    for (const src of scene.textures.get(key).source as unknown as { glTexture: unknown; renderer: { deleteTexture?: (t: unknown) => void } | null }[]) {
      if (!src.glTexture || !src.renderer?.deleteTexture) continue;
      try { src.renderer.deleteTexture(src.glTexture); src.glTexture = null; } catch { /* leave it be */ }
    }
  }
  /** Let go of (or take back) the card's copies of every sheet made so far. */
  holdGL(hold: boolean): void {
    SpriteBank.noGL = !hold;
    const keys = [...this.painted.keys()];
    for (const k of this.vmade.keys()) keys.push(`${k}-rot`);
    for (const k of keys) {
      if (!hold) { SpriteBank.dropGL(this.scene, k); continue; }
      if (!this.scene.textures.exists(k)) continue;
      for (const src of this.scene.textures.get(k).source as unknown as { glTexture: unknown; init: (g: Phaser.Game) => void }[]) if (!src.glTexture) { try { src.init(this.scene.game); } catch { /* it will be drawn blank */ } }
    }
  }

  /** Sheets fetched up front: standing, walking, and the cheer the crowd atlas needs. The other
   *  animation sheets are big (8 directions of frames each) and most are never seen in a given match,
   *  so they're fetched and recoloured only when someone first does that thing. Loading and
   *  recolouring the lot up front came to over 700 MB of pictures: enough to crash a phone.
   *  The source sheets are only ever painted from, never drawn, so they stay plain images and never
   *  go to the graphics card. */
  static readonly EAGER = ["rot", "walk", "cheer"];

  static preload(scene: Phaser.Scene): void {
    scene.load.image("tiles-street", "art/tiles-street.png");
    scene.load.image("tiles-pitch", "art/tiles-pitch.png");
    for (const k of BASES) for (const x of EXTRA[k] ?? []) if (SpriteBank.EAGER.includes(x)) SpriteBank.fetch(k, x);
    // Reactions are over in a second: fetch them now, so the first one isn't missed waiting for its sheet.
    for (const k of BASES) for (const x of EXTRA[k] ?? []) if (SpriteBank.REACT.includes(x)) SpriteBank.fetch(k, x);
  }
  static readonly REACT = ["notice", "point", "shrug"];

  /** Source sheets: an image once it has arrived, "wait" while it's on its way. */
  private static lazy = new Map<string, HTMLImageElement | "wait" | "none">();
  private static fetch(base: string, sheet: string): HTMLImageElement | null {
    const k = `${base}-${sheet}`;
    const got = SpriteBank.lazy.get(k);
    if (got instanceof HTMLImageElement) return got;
    if (got) return null;
    SpriteBank.lazy.set(k, "wait");
    const img = new Image();
    img.onload = () => SpriteBank.lazy.set(k, img);
    img.onerror = () => SpriteBank.lazy.set(k, "none");
    img.src = assetURL(`art/${base}-${sheet}.png`);
    return null;
  }
  /** What each variant key was made from, so its other sheets can be painted when wanted. */
  private info = new Map<string, { base: Base; rc: Recolour }>();
  /** Recolouring a sheet takes a few milliseconds: only a couple a frame, so nothing stutters. */
  private budget = { frame: -1, left: 0 };

  /** The source picture of one sheet of a base, or null if it isn't here (yet). */
  srcOf(base: Base, sheet: string): HTMLImageElement | null {
    if (!(EXTRA[base] ?? []).includes(sheet)) return null;
    return SpriteBank.fetch(base, sheet);
  }

  /** Is this sheet of a variant ready to draw? Fetches and paints it on first asking. */
  /** `mine`: the player's own sheet, made even over the allowance (Grozz always gets his punch). */
  sheetReady(key: string, sheet: string, mine = false): boolean {
    const tkey = `${key}-${sheet}`;
    const now = performance.now();
    const have = this.painted.get(tkey);
    if (have) { have.used = now; return true; }
    if (this.scene.textures.exists(tkey)) return true;
    const inf = this.info.get(key);
    if (!inf) return false;
    const src = this.srcOf(inf.base, sheet);
    if (!src) return false;
    const fr = this.scene.game.loop.frame;
    if (this.budget.frame !== fr) this.budget = { frame: fr, left: 2 };
    if (this.budget.left <= 0 && !mine) return false;
    const bytes = src.width * src.height * 4;
    // Over the memory allowance: let go of sheets nobody has used for a while, oldest first. If
    // everything is in use, do without (the standing frame stands in) rather than grow.
    if (this.paintedBytes + bytes > SpriteBank.LAZY_BYTES && !this.evict(now, bytes) && !mine) return false;
    this.budget.left--;
    const cv = this.paint(inf.base, sheet, inf.rc, src);
    this.scene.textures.addSpriteSheet(tkey, cv as unknown as HTMLImageElement, { frameWidth: cellOf(inf.base), frameHeight: cellOf(inf.base) });
    if (SpriteBank.noGL) SpriteBank.dropGL(this.scene, tkey);
    this.painted.set(tkey, { cv, bytes, used: now, rot: `${key}-rot` });
    this.paintedBytes += bytes;
    return true;
  }

  /** How much the on-demand sheets (walking among them) may take between them. */
  static readonly LAZY_BYTES = 80e6;
  private painted = new Map<string, { cv: HTMLCanvasElement; bytes: number; used: number; rot: string }>();
  private paintedBytes = 0;

  /** Free room for `need` more bytes by dropping sheets unused for two seconds. False if that's not enough. */
  private evict(now: number, need: number): boolean {
    const old = [...this.painted].filter(([, p]) => now - p.used > 2000).sort((a, b) => a[1].used - b[1].used);
    for (const [tkey, p] of old) {
      if (this.paintedBytes + need <= SpriteBank.LAZY_BYTES) break;
      // Anything still showing it (off screen, say) goes back to standing first.
      for (const o of this.scene.children.list) {
        const sp = o as Phaser.GameObjects.Sprite;
        if (sp.texture?.key === tkey) sp.setTexture(p.rot, 0);
      }
      this.scene.textures.remove(tkey);
      p.cv.width = p.cv.height = 0; // hand the pixels back now (phones count canvas memory strictly)
      this.painted.delete(tkey);
      this.paintedBytes -= p.bytes;
    }
    return this.paintedBytes + need <= SpriteBank.LAZY_BYTES;
  }

  /** Is this base's art here? */
  has(base: Base): boolean { return !!this.srcOf(base, "rot") && !!this.srcOf(base, "walk"); }
  /** A base that has no walking sheet (the horse with nobody on it, the horse with Grozz on it): is its standing one here? */
  hasRot(base: Base): boolean { return !!this.srcOf(base, "rot"); }

  /** Everything fetched up front has arrived (or failed): the crowd atlas needs the cheers too. */
  ready(): boolean {
    if (!this.has("fan")) return false;
    for (const k of BASES) for (const x of EXTRA[k] ?? []) if (SpriteBank.EAGER.includes(x) && SpriteBank.lazy.get(`${k}-${x}`) === "wait") return false;
    return true;
  }

  /** A recoloured copy of one sheet of a base, as a canvas. */
  private paint(base: Base, sheet: string, rc: Recolour, src = this.srcOf(base, sheet)!): HTMLCanvasElement {
    const cv = document.createElement("canvas");
    cv.width = src.width; cv.height = src.height;
    const cx = cv.getContext("2d", { willReadFrequently: true })!;
    cx.drawImage(src, 0, 0);
    if (Object.values(rc).some((v) => v !== undefined)) {
      const img = cx.getImageData(0, 0, cv.width, cv.height), d = img.data, W = cv.width;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 100) continue;
        const p = i / 4, y = Math.floor(p / W) % CELL;
        // (Down on the floor, or on hands and knees at the chocolate ball: from the fourth frame on.)
        const col = Math.floor((p % W) / CELL), lyingNow = (sheet === "fall" && col >= 4) || ((sheet === "eat" || sheet === "sick") && col >= 3);
        if (rc.naked !== undefined && base === "fanbare" && !lyingNow && y > 52 && y <= 66) {
          // Not skin already, and not the black outline: paint it pink.
          const [, , l] = hsl(d[i], d[i + 1], d[i + 2]);
          if (classify(base, d[i], d[i + 1], d[i + 2], y) !== "skin" && l > 0.1) {
            // A flat-ish pink: the trousers' own folds only faintly, so no camouflage pattern shows through.
            const k = Math.max(0.7, Math.min(1.12, 0.92 + (lum(d[i], d[i + 1], d[i + 2]) - 0.4) * 0.45)), [r0, g0, b0] = rgb(rc.naked);
            d[i] = Math.min(255, r0 * k); d[i + 1] = Math.min(255, g0 * k); d[i + 2] = Math.min(255, b0 * k);
            continue;
          }
        }
        if (rc.bare !== undefined && (base === "england" || base === "portugal") && !lyingNow && y >= 47 && y <= 56) {
          // Not skin, not white (socks, shirt, England's wristbands) and not the outline: bare.
          const [, sat, l] = hsl(d[i], d[i + 1], d[i + 2]);
          if (classify(base, d[i], d[i + 1], d[i + 2], y) !== "skin" && !(sat < 0.3 && l > 0.5) && l > 0.12) {
            const k = Math.max(0.72, Math.min(1.1, 0.9 + (lum(d[i], d[i + 1], d[i + 2]) - 0.2) * 0.6)), [r0, g0, b0] = rgb(rc.bare);
            d[i] = Math.min(255, r0 * k); d[i + 1] = Math.min(255, g0 * k); d[i + 2] = Math.min(255, b0 * k);
            continue;
          }
        }
        const part = classify(base, d[i], d[i + 1], d[i + 2], y, lyingNow);
        if (!part || part === "naked" || rc[part] === undefined) continue;
        shadeTo(d, i, rc[part]!, REF[base][part] ?? 0.6);
      }
      cx.putImageData(img, 0, 0);
    }
    // (Grozz's weapon blows are drawn bald already, and the weapon is often the highest thing in the frame: what is
    // painted on the top of a head would go on the hammer. A wig or a stick-on face is off for the half-second of one.)
    dressHead(cx, cv, sheet, rc, cellOf(base));
    if (rc.blood) spatter(cx, cv, cellOf(base), sheet);
    return cv;
  }

  /** The body of somebody whose head has been stamped flat, made from his own lying picture (so it is him: the
   *  lion, the steward, the footballer in his kit): the head cut away, a wet stump where the neck was. One frame
   *  per direction. Null if his sprite has no lying picture (the caller has an older stand-in). */
  headless(key: string): string | null {
    const tkey = `${key}-headless`;
    if (this.scene.textures.exists(tkey)) return tkey;
    const inf = this.info.get(key), heads = inf ? HEADS[inf.base] : undefined;
    if (!inf || !heads) return null;
    const src = this.srcOf(inf.base, "fall");
    if (!src) return null;
    const C = cellOf(inf.base), full = this.paint(inf.base, "fall", inf.rc, src), n = Math.round(full.width / C);
    const cv = document.createElement("canvas");
    cv.width = C * 8; cv.height = C;
    const cx = cv.getContext("2d", { willReadFrequently: true })!;
    cx.imageSmoothingEnabled = false;
    for (let d = 0; d < 8; d++) {
      const [hx, hy, r] = heads[d] ?? [C / 2, C * 0.7, 9], ox = d * C;
      cx.drawImage(full, (n - 1) * C, d * C, C, C, ox, 0, C, C);
      // Where the rest of him is from the head: the stump goes on that side.
      const px = cx.getImageData(ox, 0, C, C).data;
      let sx = 0, sy = 0, k = 0;
      for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) if (px[(y * C + x) * 4 + 3] > 100 && Math.hypot(x - hx, y - hy) > r) { sx += x; sy += y; k++; }
      const an = k ? Math.atan2(sy / k - hy, sx / k - hx) : Math.PI;
      cx.save(); cx.beginPath(); cx.rect(ox, 0, C, C); cx.clip();
      cx.globalCompositeOperation = "destination-out";
      cx.beginPath(); cx.arc(ox + hx, hy, r, 0, Math.PI * 2); cx.fill();
      // Ragged, not a clean circle: bites out of the edge.
      for (let i = 0; i < 7; i++) { const a2 = an + Math.PI + (i - 3) * 0.5; cx.fillRect(Math.round(ox + hx + Math.cos(a2) * r * 0.9) - 2, Math.round(hy + Math.sin(a2) * r * 0.9) - 2, 4, 4); }
      // What the head leaves behind is cleared away: threads of outline and hair round where it was (anything
      // near it that is only a pixel or two thick), and anything no longer joined to the body (a ponytail, a cap).
      cx.restore();
      {
        const im = cx.getImageData(ox, 0, C, C), q = im.data, on = (x: number, y: number) => x >= 0 && y >= 0 && x < C && y < C && q[(y * C + x) * 4 + 3] > 100;
        for (let pass = 0; pass < 3; pass++) {
          const kill: number[] = [];
          for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
            if (!on(x, y) || Math.hypot(x - hx, y - hy) > r + 7) continue;
            let nb = 0;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && on(x + dx, y + dy)) nb++;
            if (nb < 4) kill.push((y * C + x) * 4 + 3);
          }
          for (const i of kill) q[i] = 0;
        }
        const lab = new Int32Array(C * C).fill(-1), sizes: number[] = [];
        for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
          if (!on(x, y) || lab[y * C + x] >= 0) continue;
          const id = sizes.length, stack = [y * C + x]; let n = 0; lab[y * C + x] = id;
          while (stack.length) {
            const p = stack.pop()!, px0 = p % C, py0 = (p - px0) / C; n++;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = px0 + dx, Y = py0 + dy; if (on(X, Y) && lab[Y * C + X] < 0) { lab[Y * C + X] = id; stack.push(Y * C + X); } }
          }
          sizes.push(n);
        }
        const big = sizes.indexOf(Math.max(...sizes));
        for (let p = 0; p < C * C; p++) if (lab[p] >= 0 && lab[p] !== big) q[p * 4 + 3] = 0;
        cx.putImageData(im, ox, 0);
      }
      cx.save(); cx.beginPath(); cx.rect(ox, 0, C, C); cx.clip();
      // The stump: dark, then wet, then a nub of white, only where there is body to paint on.
      cx.globalCompositeOperation = "source-atop";
      const nx = ox + hx + Math.cos(an) * (r + 1), ny = hy + Math.sin(an) * (r + 1);
      const blot = (col: string, rad: number, off: number) => { cx.fillStyle = col; for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) if (x * x + y * y <= rad * rad) cx.fillRect(Math.round(nx + Math.cos(an) * off) + x, Math.round(ny + Math.sin(an) * off) + y, 1, 1); };
      blot("#4a0606", 6, 1); blot("#8a0e0e", 4, 0); blot("#c2261c", 2, -1); blot("#efe6d2", 1, -2);
      cx.restore();
    }
    this.scene.textures.addSpriteSheet(tkey, cv as unknown as HTMLImageElement, { frameWidth: C, frameHeight: C });
    if (SpriteBank.noGL) SpriteBank.dropGL(this.scene, tkey);
    return tkey;
  }

  /** The key of a recoloured copy of a base (its `-rot` sheet, the standing frames), made on first use.
   *  Its other sheets, walking included, are made by sheetReady() when somebody in it does that thing. */
  variant(base: Base, rc: Recolour = {}): string {
    const parts = Object.entries(rc).filter(([, v]) => v !== undefined).sort().map(([k, v]) => `${k}${(v as number).toString(16)}`);
    const key = parts.length ? `${base}~${parts.join("_")}` : base;
    const now = performance.now();
    const v = this.vmade.get(key);
    if (v) { v.used = now; return key; }
    this.info.set(key, { base, rc });
    // Too many outfits about: let go of ones nobody has been drawn in for a few seconds.
    if (this.variantBytes > SpriteBank.VARIANT_BYTES) this.evictVariants(now);
    // Standing now; the rest (walk, fall, punch, drink...) when first wanted: see sheetReady(). (The walking sheet
    // is eight times the standing one, and most of a crowd is sat or stood still: made for every outfit up front,
    // the walks alone came to 150 MB by kick-off, and the owner's phone killed the page in the skip to it. 5 Dec.)
    const cvs: HTMLCanvasElement[] = [];
    let bytes = 0;
    for (const sheet of ["rot"]) {
      const src = this.srcOf(base, sheet);
      if (!src) continue;
      const tkey = `${key}-${sheet}`;
      if (this.scene.textures.exists(tkey)) this.scene.textures.remove(tkey);
      const cv = this.paint(base, sheet, rc, src);
      cvs.push(cv); bytes += cv.width * cv.height * 4;
      this.scene.textures.addSpriteSheet(tkey, cv as unknown as HTMLImageElement, { frameWidth: cellOf(base), frameHeight: cellOf(base) });
      if (SpriteBank.noGL) SpriteBank.dropGL(this.scene, tkey);
    }
    this.vmade.set(key, { used: now, bytes, cvs });
    this.variantBytes += bytes;
    return key;
  }

  /** How much the standing sheets of all the outfits about may take (a quarter of a megabyte each). */
  static readonly VARIANT_BYTES = 30e6;
  private vmade = new Map<string, { used: number; bytes: number; cvs: HTMLCanvasElement[] }>();
  private variantBytes = 0;

  private evictVariants(now: number): void {
    const old = [...this.vmade].filter(([, v]) => now - v.used > 4000).sort((a, b) => a[1].used - b[1].used);
    const gone = new Set<string>();
    for (const [key, v] of old) {
      if (this.variantBytes <= SpriteBank.VARIANT_BYTES * 0.8) break;
      gone.add(`${key}-rot`);
      for (const [tkey, p] of this.painted) if (tkey.startsWith(`${key}-`) && tkey.slice(key.length + 1).indexOf("-") < 0) { gone.add(tkey); p.cv.width = p.cv.height = 0; this.paintedBytes -= p.bytes; this.painted.delete(tkey); }
      this.variantBytes -= v.bytes;
      this.vmade.delete(key);
      this.info.delete(key);
      v.cvs.forEach((cv) => { cv.width = cv.height = 0; });
    }
    if (!gone.size) return;
    // Nobody visible is wearing these, but a hidden sprite may still point at one: point it elsewhere.
    for (const o of this.scene.children.list) {
      const sp = o as Phaser.GameObjects.Sprite;
      if (sp.texture && gone.has(sp.texture.key)) sp.setTexture("__DEFAULT");
    }
    for (const k of gone) if (this.scene.textures.exists(k)) this.scene.textures.remove(k);
  }

  /** One sheet of seated supporters for the stands: a row per colour scheme, then
   *  facing south, east, north, west, cropped at the seat. Frame = row * 4 + facing. */
  crowdAtlas(key: string, rows: (Recolour & { base?: Base })[]): void {
    const SEAT = 52;
    const cv = document.createElement("canvas");
    // Twelve frames a row: sitting facing S, E, N, W; the same with arms up (from the cheer animation); and booing (from
    // the boo animation, Stage 4: the open mouth and the lean with a fist).
    cv.width = CELL * CROWD_COLS; cv.height = SEAT * rows.length;
    const cx = cv.getContext("2d")!;
    rows.forEach((rc, r) => {
      const { base = "fan", ...col } = rc;
      const b = this.has(base) ? base : "fan";
      const src = this.paint(b, "rot", col);
      [0, 2, 4, 6].forEach((cell, f) => cx.drawImage(src, cell * CELL, 0, CELL, SEAT, f * CELL, r * SEAT, CELL, SEAT));
      const up = this.srcOf(b, "cheer") ? this.paint(b, "cheer", col) : src;
      const n = Math.max(1, Math.round(up.width / CELL)), fr = up === src ? 0 : Math.min(3, n - 1);
      [0, 2, 4, 6].forEach((dir, f) => cx.drawImage(up, (up === src ? dir : fr) * CELL, up === src ? 0 : dir * CELL, CELL, SEAT, (4 + f) * CELL, r * SEAT, CELL, SEAT));
      const boo = this.srcOf(b, "boo") ? this.paint(b, "boo", col) : up;
      const nb = Math.max(1, Math.round(boo.width / CELL)), fb = boo === src ? 0 : boo === up ? fr : Math.min(5, nb - 1);
      [0, 2, 4, 6].forEach((dir, f) => cx.drawImage(boo, (boo === src ? dir : fb) * CELL, boo === src ? 0 : dir * CELL, CELL, SEAT, (8 + f) * CELL, r * SEAT, CELL, SEAT));
    });
    if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
    this.scene.textures.addSpriteSheet(key, cv as unknown as HTMLImageElement, { frameWidth: CELL, frameHeight: SEAT });
  }
}
