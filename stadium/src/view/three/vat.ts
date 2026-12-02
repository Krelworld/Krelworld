// The pub's waste vat in the 3D miniature (the sim's side is stadium/vat.ts): an open steel tank in the alley
// beside The Three Lions, full to the brim and brown, with the soil pipe coming out through the toilet wall on a
// post and turning down over it. Streaks down its sides where it has gone over, a wet patch on the tarmac round
// it. Built once with the town; what moves (the gush, the flies, the haze, the bubbles) is view/vatView.ts.
import * as THREE from "three";
import { hasVat, VAT } from "../../stadium/layout";
import { patch } from "./ground";
import type { Builder } from "./mesh";
import { H, PXM, hex, pixText, rect, shade, css, type Ctx } from "./paint";
import type { World3D } from "./world3d";

/** The vat's own colours, shared with the flat drawing and everything brown that comes out of it. */
export const VATC = { steel: 0x5f6f66, steelDark: 0x3f4b45, rust: 0x8a4a22, rim: 0x2a302d, filth: 0x5a3c14, filthDark: 0x3a260c, filthLight: 0x8a6a2a, scum: 0xa89a4a, pipe: 0x9a5a3a, pipeDark: 0x6a3a22, collar: 0x8f959c, ink: 0x15171a, bile: 0x9aa82a, fill: 0.93 };
const col = (c: number, c2?: number) => ({ c, c2 });
const rnd = (seed: number) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s & 0xffff) / 0x10000; }; };

/** A side of the tank, 32 px to the metre times `d`: plate steel, a seam, rust, and what has run down it from the rim. */
function sidePaint(seed: number, word: boolean) {
  return (c: Ctx, w: number, h: number) => {
    const body = hex(VATC.steel), r = rnd(seed);
    rect(c, 0, 0, w, h, css(body));
    for (let x = 0; x < w; x += Math.round(w / 3)) { rect(c, x, 0, 1, h, css(shade(body, 0.7))); rect(c, x + 1, 0, 1, h, css(shade(body, 1.2))); for (let y = 5; y < h; y += 9) rect(c, x + 3, y, 2, 2, css(shade(body, 0.6))); }
    // Rust along the bottom and in patches.
    for (let k = 0; k < 26; k++) { const x = r() * w, y = h - r() * r() * h * 0.6, s = 2 + r() * 5; c.fillStyle = H(VATC.rust, 0.25 + r() * 0.4); c.fillRect(x, y, s * 1.6, s); }
    rect(c, 0, h - 3, w, 3, H(VATC.rust, 0.7));
    if (word) {
      // One stencil, on the side the street sees.
      rect(c, w * 0.18, h * 0.36, w * 0.64, h * 0.34, H(0xe8d24a)); rect(c, w * 0.18 + 2, h * 0.36 + 2, w * 0.64 - 4, h * 0.34 - 4, H(VATC.ink));
      pixText(c, "PUB WASTE", w / 2, h * 0.36 + h * 0.34 * 0.72, Math.round(h * 0.17), "#e8d24a", { align: "center", maxW: w * 0.58 });
    }
    // What has gone over the rim: long brown runs, wider at the top, a bead at the bottom of each.
    for (let k = 0; k < 9; k++) {
      const x = 3 + r() * (w - 6), len = h * (0.3 + r() * 0.65), ww = 2 + r() * 4;
      c.fillStyle = H(VATC.filthDark, 0.9); c.fillRect(x - 1, 0, ww + 2, len * 0.5);
      c.fillStyle = H(VATC.filth, 0.95); c.fillRect(x, 0, ww, len); c.fillRect(x + ww * 0.25, len, ww * 0.5, 3);
      c.fillStyle = H(VATC.filthLight, 0.8); c.fillRect(x + 1, 0, 1, len * 0.8);
    }
    rect(c, 0, 0, w, 3, H(VATC.filthDark));
  };
}
/** The surface: brown, lumpy, a skin of scum, and things that should have been flushed twice. */
export function surfacePaint(c: Ctx, w: number, h: number) {
  const r = rnd(77);
  rect(c, 0, 0, w, h, H(VATC.filth));
  for (let k = 0; k < 70; k++) { const x = r() * w, y = r() * h, s = 3 + r() * 9; c.fillStyle = H(r() < 0.5 ? VATC.filthDark : VATC.filthLight, 0.5); c.beginPath(); c.ellipse(x, y, s, s * 0.6, 0, 0, 7); c.fill(); }
  for (let k = 0; k < 16; k++) { const x = r() * w, y = r() * h, s = 4 + r() * 8; c.fillStyle = H(VATC.scum, 0.55); c.beginPath(); c.ellipse(x, y, s, s * 0.45, r() * 3, 0, 7); c.fill(); }
  // Floaters.
  for (let k = 0; k < 6; k++) { const x = 6 + r() * (w - 12), y = 5 + r() * (h - 10), a = r() * 3; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = H(VATC.ink, 0.8); c.fillRect(-6, -3, 12, 6); c.fillStyle = H(0x3a2408); c.fillRect(-5, -2, 10, 4); c.fillStyle = H(0x6a4a1e); c.fillRect(-4, -2, 6, 1); c.restore(); }
  // A bog roll, gone grey.
  c.fillStyle = H(VATC.ink); c.fillRect(w * 0.62 - 1, h * 0.3 - 1, 12, 9); c.fillStyle = H(0xcfc8b0); c.fillRect(w * 0.62, h * 0.3, 10, 7); c.fillStyle = H(0x6a5a3a); c.fillRect(w * 0.62 + 3, h * 0.3 + 2, 4, 3);
  c.fillStyle = "rgba(255,255,255,0.18)"; c.beginPath(); c.ellipse(w * 0.3, h * 0.3, w * 0.16, h * 0.08, -0.3, 0, 7); c.fill();
}

/** A round pipe along x from x0 to x1 at height y, depth z. */
function pipeX(B: Builder, x0: number, x1: number, y: number, z: number, r: number) {
  const m = new THREE.Matrix4().makeRotationZ(-Math.PI / 2); m.setPosition(x0, y, z);
  B.xf(m);
  const len = x1 - x0;
  for (let t = 0; t < len - 1e-6; t += 0.6) { const t1 = Math.min(len, t + 0.5); B.cyl(0, t, t1, 0, r, 10, col(VATC.pipe, VATC.pipeDark)); if (t1 < len) B.cyl(0, t1, Math.min(len, t + 0.6), 0, r + 0.02, 10, col(VATC.collar)); }
  B.end();
}

export function buildVat(w: World3D): void {
  if (!hasVat() || !w.host.areas.some((a) => a.id === "pub_toilet")) return;
  const a = w.atlas, { x0, x1, y0: z0, y1: z1, h, wallX, spoutX, pipeY, pipeZ } = VAT, t = 0.09, R = 0.17;
  const p = w.part("vat"), { A } = p;
  const rS = a.paintM(x1 - x0, h, sidePaint(11, true), 2), rE = a.paintM(z1 - z0, h, sidePaint(23, false), 2), rW = a.paintM(z1 - z0, h, sidePaint(31, false), 1), rTop = a.paintM(x1 - x0 - 2 * t, z1 - z0 - 2 * t, surfacePaint, 2);
  const rim = col(VATC.rim, 0x3a423e), inner = col(VATC.filthDark);
  // A slab, then four plate walls with the inside showing above the fill, and the fill.
  A.box(x0 - 0.15, 0, z0 - 0.15, x1 + 0.15, 0.08, z1 + 0.18, col(0x8c8e8a, 0xa6a8a4));
  A.box(x0, 0.08, z1 - t, x1, h, z1, { all: inner, s: rS, top: rim });
  A.box(x0, 0.08, z0, x1, h, z0 + t, { all: inner, n: col(VATC.steelDark), top: rim });
  A.box(x1 - t, 0.08, z0 + t, x1, h, z1 - t, { all: inner, e: rE, top: rim });
  A.box(x0, 0.08, z0 + t, x0 + t, h, z1 - t, { all: inner, w: rW, top: rim });
  A.quad([x0 + t, VATC.fill, z1 - t], [x1 - t, VATC.fill, z1 - t], [x1 - t, VATC.fill, z0 + t], [x0 + t, VATC.fill, z0 + t], rTop);
  // Angle-iron at the corners, and a lip where it has been topped up with a board.
  for (const [cx, cz] of [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]) A.box(cx - 0.05, 0.08, cz - 0.05, cx + 0.05, h + 0.04, cz + 0.05, col(VATC.rim, 0x4a524e));
  w.spec.ao.push([x0 - 0.15, z0 - 0.15, x1 + 0.15, z1 + 0.18, 1.4]);

  // The soil pipe: a flange on the pub wall, out over the alley on a post, and down at the end.
  A.box(wallX - 0.06, pipeZ - 0.3, pipeY - 0.3, wallX, pipeZ + 0.3, pipeY + 0.3, col(VATC.collar, 0xb4bac0));
  pipeX(A, spoutX, wallX - 0.06, pipeZ, pipeY, R);
  A.box(spoutX - R - 0.04, pipeZ - R - 0.04, pipeY - R - 0.04, spoutX + R + 0.04, pipeZ + R + 0.04, pipeY + R + 0.04, col(VATC.pipeDark, VATC.pipe));
  A.cyl(spoutX, pipeZ - 0.55, pipeZ - R, pipeY, R, 10, col(VATC.pipeDark, VATC.pipe));
  A.cyl(spoutX, pipeZ - 0.62, pipeZ - 0.55, pipeY, R + 0.04, 10, col(VATC.collar), col(VATC.filthDark));
  { const px = (x1 + wallX) / 2 + 0.2;
    A.box(px - 0.06, 0, pipeY - 0.06, px + 0.06, pipeZ - R, pipeY + 0.06, col(VATC.rim, 0x4a524e));
    A.box(px - 0.2, pipeZ - R - 0.06, pipeY - 0.2, px + 0.2, pipeZ - R, pipeY + 0.2, col(VATC.rim, 0x4a524e));
    A.box(px - 0.2, 0, pipeY - 0.2, px + 0.2, 0.06, pipeY + 0.2, col(0x8c8e8a, 0xa6a8a4)); }
  w.finish(p, false);

  // The ground round it: where it has gone over and nobody has hosed it down.
  const M = (m: number) => Math.round(m * PXM);
  patch(w.spec, x0 - 1.4, z0 - 1, x1 - x0 + 2.8, z1 - z0 + 2.8, (c) => {
    const r = rnd(5), blot = (x: number, y: number, rx: number, ry: number, colr: number, al: number) => { c.fillStyle = H(colr, al); c.beginPath(); c.ellipse(M(x), M(y), M(rx), M(ry), 0, 0, 7); c.fill(); };
    blot((x0 + x1) / 2, z1 + 0.25, (x1 - x0) / 2 + 0.5, 0.75, VATC.filthDark, 0.38);
    blot((x0 + x1) / 2 + 0.3, z1 + 0.35, 0.8, 0.4, VATC.filth, 0.5);
    blot(x1 + 0.3, (z0 + z1) / 2 + 0.3, 0.5, 1.0, VATC.filthDark, 0.34);
    blot(x0 - 0.2, z1 - 0.2, 0.45, 0.6, VATC.filthDark, 0.3);
    for (let k = 0; k < 22; k++) blot(x0 - 0.9 + r() * (x1 - x0 + 1.9), z1 - 0.2 + r() * 1.6, 0.04 + r() * 0.1, 0.03 + r() * 0.06, r() < 0.5 ? VATC.filth : VATC.filthDark, 0.6);
    // A run of it towards the gutter.
    c.fillStyle = H(VATC.filth, 0.45); c.fillRect(M((x0 + x1) / 2 + 0.2), M(z1 + 0.5), M(0.14), M(1.1));
  });
}
