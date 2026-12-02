// Liquids on the ground: a pool of blood (or of milk) drawn as a pool, not as an oval. An uneven outline that is
// the same every frame for the same pool, a darker rim where it is thin, a wetter middle, a glint of light on it,
// a few fingers running off along the ground and some drops that landed clear of it.
// Drawn only with triangles and ellipses, so it works on the flat canvas and on the 3D ground alike.
interface G { fillStyle(c: number, a?: number): G; fillTriangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number): G; fillEllipse(x: number, y: number, w: number, h: number): G }
const h = (s: number, k: number) => { const x = Math.sin(s * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/** An uneven blob about (cx, cy), `rx` by `ry`, its outline fixed by `seed`. */
export function blob(g: G, cx: number, cy: number, rx: number, ry: number, seed: number, colour: number, alpha: number, wob = 0.16): void {
  const n = rx < 8 ? 12 : rx < 30 ? 20 : 28, a = h(seed, 1) * 6.3, b = h(seed, 2) * 6.3, c = h(seed, 3) * 6.3;
  const rad = (t: number) => 1 + wob * (0.5 * Math.sin(2 * t + a) + 0.32 * Math.sin(3 * t + b) + 0.18 * Math.sin(5 * t + c));
  g.fillStyle(colour, alpha);
  let px = cx + rx * rad(0), py = cy;
  for (let i = 1; i <= n; i++) {
    const t = (i / n) * Math.PI * 2, r = rad(t), x = cx + Math.cos(t) * rx * r, y = cy + Math.sin(t) * ry * r;
    g.fillTriangle(cx, cy, px, py, x, y); px = x; py = y;
  }
}

const BLOOD = { rim: 0x360404, body: 0x6a0808, wet: 0x8f1111, glint: 0xe07a7a, spark: 0xffd9d9 };
const MILK = { rim: 0xc9c5b4, body: 0xf3f0e3, wet: 0xffffff, glint: 0xffffff, spark: 0xffffff };
/** Other things that end up on the floor (vatView.ts): what comes out of a man at one end, and at the other. */
export type Liquid = typeof BLOOD;
export const FILTH: Liquid = { rim: 0x2a1a06, body: 0x5a3c14, wet: 0x7a5a22, glint: 0xb89a5a, spark: 0xe8d8a8 };
export const BILE: Liquid = { rim: 0x4a4a10, body: 0x9a9a2a, wet: 0xc4b83a, glint: 0xe8e08a, spark: 0xffffd8 };

/** A pool at screen (x, y), `r` pixels across the ground and squashed by `k` up the screen. Returns how many
 *  shapes it drew (the ground layer keeps count). */
export function pool(g: G, x: number, y: number, r: number, k: number, seed: number, what: boolean | Liquid = false): number {
  const milk = what === true, c = typeof what === "object" ? what : milk ? MILK : BLOOD, ry = r * k, big = r > 9;
  let n = 0;
  if (big) {
    // Fingers: where the ground let it run.
    for (let i = 0; i < 3; i++) {
      const t = h(seed, 10 + i) * 6.3, len = r * (0.35 + h(seed, 20 + i) * 0.45), fx = x + Math.cos(t) * (r + len * 0.35), fy = y + Math.sin(t) * (ry + len * 0.35 * k);
      g.fillStyle(c.body, milk ? 0.75 : 0.9).fillEllipse(fx, fy, Math.abs(Math.cos(t)) * len + r * 0.16, (Math.abs(Math.sin(t)) * len + r * 0.16) * k); n++;
    }
    // Drops that landed clear of it.
    for (let i = 0; i < 6; i++) {
      const t = h(seed, 30 + i) * 6.3, d = 1.2 + h(seed, 40 + i) * 0.55, s = Math.max(1.5, r * (0.05 + h(seed, 50 + i) * 0.07));
      g.fillStyle(i % 2 ? c.body : c.rim, milk ? 0.7 : 0.9).fillEllipse(x + Math.cos(t) * r * d, y + Math.sin(t) * ry * d, s * 2, s * 2 * k); n++;
    }
  }
  blob(g, x, y, r * 1.05, ry * 1.05, seed, c.rim, milk ? 0.45 : 0.9); n++;
  blob(g, x, y, r * 0.97, ry * 0.97, seed, c.body, milk ? 0.88 : 0.94); n++;
  blob(g, x + r * 0.08, y + ry * 0.06, r * 0.62, ry * 0.6, seed + 7, c.wet, milk ? 0.85 : 0.62, 0.22); n++;
  if (r > 5) {
    // The light on it: one soft glint and a hard little one, up and to the left.
    g.fillStyle(c.glint, milk ? 0.5 : 0.3).fillEllipse(x - r * 0.3, y - ry * 0.32, r * 0.42, ry * 0.2); n++;
    g.fillStyle(c.spark, milk ? 0.7 : 0.5).fillEllipse(x - r * 0.36, y - ry * 0.36, Math.max(2, r * 0.12), Math.max(1, ry * 0.07)); n++;
  }
  return n;
}
