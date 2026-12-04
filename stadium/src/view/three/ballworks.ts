// The ball works in the 3D miniature (the sim's side is stadium/balls.ts): an oxblood vending cabinet of
// OFFICIAL EXPERIMENTAL BALLS in the top corner of the pub yard, west of the yellow hydration plant; a feeder
// beside it with a brass hopper, a glass column for three balls and a big lever; a bucket-lift tower up its
// back; an open cage run on stilts over the plaza, along the outer wall, over it and the concourse and down
// over the South Stand; a hatch on the concourse with a pipe up to the run; and, on the south verge, the
// launcher: a base, a coil spring and a rack of three. Built once with the town; everything that moves (the
// balls, the lever, the buckets, the gears, the lamps, the launcher's arm) is drawn over it by view/ballsView.ts.
import * as THREE from "three";
import { PACE } from "../../stadium/layout";
import { ballSpots } from "../../stadium/balls";
import type { Builder, V3 } from "./mesh";
import { H, hex, pixText, rect, shade, css, type Ctx } from "./paint";
import type { World3D } from "./world3d";

/** The works' own colours, shared with the 2D drawing. Oxblood and brass: not the plant's yellow. */
export const WORKS = { body: 0x7a1c1c, bodyDark: 0x581212, brass: 0xc8a040, brassDark: 0x8a6a24, cream: 0xf0e6c8, ink: 0x15171a, steel: 0x8f959c, glass: 0x1c2630, rail: 0x3a3f46 };
/** The lift tower: half its width and depth, and the radius of the two wheels on its face (ballsView draws the buckets and the spokes over them). */
export const LIFT = { hw: 0.4, hd: 0.32, gear: 0.42 };
/** Ball colours: the same four as the icons and the pitch. */
export const BALL_COL: Record<string, { a: number; b: number }> = {
  exploding: { a: 0x1c1c1c, b: 0x3a3a3a }, magnetic: { a: 0xc8102e, b: 0x1b4fd8 }, decoy: { a: 0xff7a1a, b: 0x15171a }, chocolate: { a: 0x5a3418, b: 0xd8b040 },
};
/** Where things are on the feeder, launcher and hatch (shared with the view so the moving parts line up). */
/** (The column stands on the feeder's top, beside the funnel, so it shows over the head of whoever is stood at it.) */
/** (The glass column is as wide as a ball seen from across the yard needs to be: owner, 4 Dec, "too small visually".) */
export const FEED = { bodyTop: 1.3, column: { dx: 0.42, back: 0.25, w: 0.48, z0: 1.34, z1: 2.9, ball: 0.4, step: 0.5 }, lamp: 1.08, /** the three lamps' spacing: big enough to count from the yard (critic, 4 Dec) */ lampGap: 0.15 };
export const LAUNCH = { base: 0.2, rack: [-0.55, -0.25, 0.05], rackZ: 0.62, pivot: { dx: 0.45, z: 0.62 }, arm: 0.95 };
const col = (c: number, c2?: number) => ({ c, c2 });
const shade3 = (c: number, k: number) => { const [r, g, b] = shade(hex(c), k); return (Math.min(255, r | 0) << 16) | (Math.min(255, g | 0) << 8) | Math.min(255, b | 0); };

/** A thin four-sided rod from p to q (no end caps: 8 triangles), for the cage. */
function rod(B: Builder, p: V3, q: V3, t: number, c: number) {
  const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
  if (d.lengthSq() < 1e-6) return;
  d.normalize();
  const up = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const a = new THREE.Vector3().crossVectors(d, up).normalize().multiplyScalar(t / 2), b = new THREE.Vector3().crossVectors(d, a).normalize().multiplyScalar(t / 2);
  const P = (o: V3, sa: number, sb: number): V3 => [o[0] + a.x * sa + b.x * sb, o[1] + a.y * sa + b.y * sb, o[2] + a.z * sa + b.z * sb];
  const ring: [number, number][] = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let i = 0; i < 4; i++) {
    const [a0, b0] = ring[i], [a1, b1] = ring[(i + 1) % 4];
    B.quad(P(p, a0, b0), P(p, a1, b1), P(q, a1, b1), P(q, a0, b0), col(i === 0 ? shade3(c, 1.25) : c), { double: true });
  }
}
/** A disc facing south (a gear, a lamp socket), centred at (x, h, z), `t` thick. */
function disc(B: Builder, x: number, h: number, z: number, r: number, t: number, side: number, face: number, segs = 12) {
  const m = new THREE.Matrix4().makeRotationX(Math.PI / 2);
  m.setPosition(x, h, z);
  B.xf(m); B.cyl(0, 0, t, 0, r, segs, col(side), col(face)); B.end();
}

/** One ball as painted in a window (and on the plates): `r` px. */
export function paintBall(c: Ctx, kind: string, x: number, y: number, r: number) {
  const C = BALL_COL[kind] ?? { a: 0xf4f4f4, b: 0x15171a };
  c.fillStyle = H(WORKS.ink); c.beginPath(); c.arc(x, y, r + 1, 0, 7); c.fill();
  c.fillStyle = H(C.a); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  if (kind === "magnetic") { c.fillStyle = H(C.b); c.beginPath(); c.arc(x, y, r, Math.PI / 2, Math.PI * 1.5); c.fill(); rect(c, x - r, y - 1, r * 2, 2, H(0xc9cdd2)); }
  if (kind === "decoy") { c.fillStyle = H(C.b); for (const [dx, dy] of [[0, 0], [-r * 0.6, -r * 0.45], [r * 0.6, -r * 0.45], [0, r * 0.7]]) { c.beginPath(); c.arc(x + dx, y + dy, r * 0.26, 0, 7); c.fill(); } }
  if (kind === "chocolate") { c.fillStyle = H(C.b); c.beginPath(); c.moveTo(x - r, y + 1); c.lineTo(x + r, y + 1); c.lineTo(x + r * 0.7, y + r * 0.75); c.lineTo(x - r * 0.7, y + r * 0.75); c.closePath(); c.fill(); rect(c, x - r * 0.5, y - r * 0.5, 2, 2, H(0x7a4a24)); }
  if (kind === "exploding") { c.strokeStyle = H(0x9a8a6a); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + r * 0.5, y - r * 0.8); c.quadraticCurveTo(x + r * 0.9, y - r * 1.5, x + r * 0.5, y - r * 1.8); c.stroke(); rect(c, x + r * 0.35, y - r * 2.1, 3, 3, "#ffe24a"); }
  c.fillStyle = "rgba(255,255,255,0.45)"; c.beginPath(); c.arc(x - r * 0.35, y - r * 0.35, r * 0.28, 0, 7); c.fill();
}

/** The cabinet's front, 64 px to the metre: the banner, four windows with a ball in each, a price plate under each, the tray's mouth. */
function cabinetFront(c: Ctx, w: number, h: number, wins: { kind: string; u: number }[], prices: Record<string, number>) {
  const body = hex(WORKS.body);
  rect(c, 0, 0, w, h, css(body));
  rect(c, 0, 0, w, 2, css(shade(body, 1.35))); rect(c, 0, 0, 2, h, css(shade(body, 1.2))); rect(c, w - 2, 0, 2, h, css(shade(body, 0.7)));
  // The banner: cream on ink, brass rule.
  rect(c, 3, 4, w - 6, 18, H(WORKS.ink)); rect(c, 4, 5, w - 8, 16, H(WORKS.cream));
  pixText(c, "OFFICIAL EXPERIMENTAL BALLS", w / 2, 17, 8, H(WORKS.body), { align: "center", maxW: w - 14 });
  rect(c, 3, 23, w - 6, 2, H(WORKS.brass));
  for (const { kind, u } of wins) {
    const x = Math.round(u * w);
    // The window: brass frame, dark glass, the ball sat inside, a glint across the glass.
    rect(c, x - 16, 30, 32, 38, H(WORKS.brassDark)); rect(c, x - 15, 31, 30, 36, H(WORKS.brass)); rect(c, x - 13, 33, 26, 32, H(WORKS.glass));
    rect(c, x - 13, 58, 26, 7, "#10161c");
    paintBall(c, kind, x, 52, 8);
    c.fillStyle = "rgba(220,236,246,0.22)"; c.beginPath(); c.moveTo(x - 13, 46); c.lineTo(x - 2, 33); c.lineTo(x + 4, 33); c.lineTo(x - 13, 52); c.closePath(); c.fill();
    // The price plate, and a brass button under it.
    rect(c, x - 14, 71, 28, 13, H(WORKS.ink)); rect(c, x - 13, 72, 26, 11, H(WORKS.cream));
    pixText(c, `£${prices[kind] ?? ""}`, x, 81, 7, H(WORKS.ink), { align: "center", maxW: 23 });
    c.fillStyle = H(WORKS.ink); c.beginPath(); c.arc(x, 91, 4, 0, 7); c.fill(); c.fillStyle = H(WORKS.brass); c.beginPath(); c.arc(x, 91, 3, 0, 7); c.fill();
  }
  // The coin slot and the tray's dark mouth above the plinth.
  rect(c, w - 12, 31, 6, 20, H(WORKS.ink)); rect(c, w - 10, 34, 2, 14, "#05070a");
  rect(c, 10, h - 28, w - 20, 14, H(WORKS.ink)); rect(c, 12, h - 26, w - 24, 10, "#07090c");
  for (let x = 6; x < w; x += 14) { rect(c, x, h - 9, 2, 2, css(shade(body, 0.6))); rect(c, x, h - 9, 1, 1, css(shade(body, 1.4))); }
}
function cabinetSide(c: Ctx, w: number, h: number) {
  const body = hex(WORKS.bodyDark);
  rect(c, 0, 0, w, h, css(body)); rect(c, 0, 0, w, 1, css(shade(body, 1.4)));
  for (let y = 12; y < h * 0.45; y += 7) rect(c, 6, y, w - 12, 2, css(shade(body, 0.6)));
  // somebody's sticker, half picked off
  rect(c, w / 2 - 7, h * 0.6, 14, 10, H(0xf4f1ea)); rect(c, w / 2 - 5, h * 0.6 + 3, 10, 2, H(0x1b3a8a)); rect(c, w / 2 + 3, h * 0.6, 4, 4, css(body));
}
/** The feeder's front: brass edging, rivets, a dial nobody reads. */
function feederFront(c: Ctx, w: number, h: number) {
  const body = hex(WORKS.body);
  rect(c, 0, 0, w, h, css(body)); rect(c, 0, 0, w, 3, H(WORKS.brass)); rect(c, 0, h - 4, w, 4, H(WORKS.brassDark));
  for (let x = 5; x < w; x += 12) { rect(c, x, 6, 2, 2, css(shade(body, 0.6))); rect(c, x, h - 9, 2, 2, css(shade(body, 0.6))); }
  const dx = Math.round(w * 0.3), dy = Math.round(h * 0.4);
  c.fillStyle = H(WORKS.ink); c.beginPath(); c.arc(dx, dy, 9, 0, 7); c.fill(); c.fillStyle = H(WORKS.cream); c.beginPath(); c.arc(dx, dy, 7, 0, 7); c.fill();
  rect(c, dx, dy - 6, 1, 6, "#c8102e"); rect(c, dx - 1, dy - 1, 3, 3, H(WORKS.ink));
  rect(c, 10, h - 26, w * 0.45, 10, H(WORKS.ink)); rect(c, 12, h - 24, w * 0.45 - 4, 6, "#07090c");
}
/** The column of glass: a dark tube with highlights down it (the balls sat in it are the view's). */
function glassColumn(c: Ctx, w: number, h: number) {
  rect(c, 0, 0, w, h, "#24323c");
  rect(c, 2, 0, 3, h, "rgba(220,240,250,0.55)"); rect(c, w - 5, 0, 2, h, "rgba(220,240,250,0.25)");
  for (let y = 0; y < h; y += Math.round(h / 3)) rect(c, 0, y, w, 2, H(WORKS.brass));
  rect(c, 0, h - 2, w, 2, H(WORKS.brass));
}

export function buildBallWorks(w: World3D): void {
  if (!PACE.calm || !w.host.areas.some((a) => a.id === "pub_yard")) return;
  const sp = ballSpots(), a = w.atlas, s = sp.flip ? -1 : 1;
  const prices: Record<string, number> = { exploding: 75, magnetic: 95, decoy: 50, chocolate: 60 };

  // ---- In the yard: the cabinet, the feeder and the tower (one part).
  {
    const p = w.part("ballworks"), { A, U } = p, v = sp.vend, H1 = v.h;
    const wins = sp.windows.map((q) => ({ kind: q.kind as string, u: (q.x - v.x0) / (v.x1 - v.x0) }));
    const rF = a.paintM(v.x1 - v.x0, H1 - 0.1, (c, ww, hh) => cabinetFront(c, ww, hh, wins, prices), 2), rS = a.paintM(v.y1 - v.y0, H1 - 0.1, cabinetSide, 2);
    A.box(v.x0 - 0.08, 0, v.y0 - 0.08, v.x1 + 0.08, 0.1, v.y1 + 0.1, col(0x8c8e8a, 0xa6a8a4));
    A.box(v.x0, 0.1, v.y0, v.x1, H1, v.y1, { all: col(WORKS.bodyDark), s: rF, e: rS, w: rS, top: col(shade3(WORKS.body, 0.8)) });
    A.box(v.x0 - 0.06, H1, v.y0 - 0.06, v.x1 + 0.06, H1 + 0.09, v.y1 + 0.06, { all: col(WORKS.brass, shade3(WORKS.brass, 1.15)), top: col(shade3(WORKS.bodyDark, 0.9)) });
    // A lamp on top, like a taxi's, and the tray along the bottom (where the bought ball drops).
    A.box((v.x0 + v.x1) / 2 - 0.3, H1 + 0.09, v.y0 + 0.2, (v.x0 + v.x1) / 2 + 0.3, H1 + 0.27, v.y1 - 0.2, { all: col(WORKS.cream), top: col(WORKS.ink) });
    A.box(v.x0 + 0.14, 0.24, v.y1, v.x1 - 0.14, 0.3, v.y1 + 0.24, { all: col(WORKS.brassDark), top: col(0x2a2d33) });
    A.box(v.x0 + 0.14, 0.3, v.y1 + 0.2, v.x1 - 0.14, 0.38, v.y1 + 0.24, col(WORKS.brass));
    w.spec.ao.push([v.x0 - 0.1, v.y0 - 0.1, v.x1 + 0.1, v.y1 + 0.3, 1.6]);
    w.shaders.push([v.x0, v.y0, v.x1, v.y1, H1]);

    // The feeder.
    const f = sp.feeder, T = FEED.bodyTop, colX = sp.mouth.x + s * FEED.column.dx, cw = FEED.column.w, colY = f.y1 - FEED.column.back;
    const rFF = a.paintM(f.x1 - f.x0, T - 0.1, feederFront, 2);
    A.box(f.x0 - 0.06, 0, f.y0 - 0.06, f.x1 + 0.06, 0.1, f.y1 + 0.08, col(0x8c8e8a, 0xa6a8a4));
    A.box(f.x0, 0.1, f.y0, f.x1, T, f.y1, { all: col(WORKS.bodyDark), s: rFF, top: col(shade3(WORKS.body, 0.8)) });
    // The glass column, stood on the top: brass foot, cap and corners, dark glass (the balls in it are the view's).
    { const rG = a.paintM(cw, FEED.column.z1 - FEED.column.z0, glassColumn, 2), z0 = FEED.column.z0, z1 = FEED.column.z1, h = cw / 2;
      A.box(colX - h - 0.04, T, colY - h - 0.04, colX + h + 0.04, z0, colY + h + 0.04, col(WORKS.brass, shade3(WORKS.brass, 1.15)));
      A.box(colX - h, z0, colY - h, colX + h, z1, colY + h, { all: col(0x1e2a34, 0x2a3a46), s: rG, top: col(0x07090c) });
      for (const [x, z] of [[colX - h, colY - h], [colX + h, colY - h], [colX - h, colY + h], [colX + h, colY + h]]) A.box(x - 0.025, z0, z - 0.025, x + 0.025, z1, z + 0.025, col(WORKS.brass));
      A.box(colX - h - 0.04, z1, colY - h - 0.04, colX + h + 0.04, z1 + 0.07, colY + h + 0.04, { all: col(WORKS.brass), top: col(WORKS.brassDark) }); }
    // The hopper: a brass funnel on top over the mouth, open.
    { const hx = sp.mouth.x, hz = f.y1 - 0.32;
      A.cyl(hx, T, T + 0.32, hz, 0.12, 12, col(WORKS.brassDark, WORKS.brass), undefined, 0.3);
      A.cyl(hx, T + 0.3, T + 0.34, hz, 0.31, 12, col(WORKS.brass), col(0x07090c));
      A.bar([hx, T + 0.12, hz], [colX, T + 0.12, colY], 0.1, col(WORKS.brassDark)); }
    // The lever's backplate and boss (the lever's the view's), and the three lamp sockets over it.
    { const lx = sp.lever.x, z = f.y1;
      A.box(lx - 0.24, 0.5, z, lx + 0.24, 1.2, z + 0.04, col(0x3a3f46, 0x4a505a));
      disc(A, lx, 0.72, z + 0.04, 0.07, 0.06, WORKS.steel, 0xc9cdd2, 10);
      for (const k of [0, 1, 2]) disc(A, lx + s * (k - 1) * FEED.lampGap, FEED.lamp, z + 0.04, 0.06, 0.04, WORKS.ink, 0x1a2a1a, 10); }
    w.spec.ao.push([f.x0 - 0.1, f.y0 - 0.1, f.x1 + 0.1, f.y1 + 0.2, 1.4]);
    w.shaders.push([f.x0, f.y0, f.x1, f.y1, T]);

    // The lift tower up the feeder's back: four corners, braces on the sides, a head at the top, two gears on its face.
    // (A third bigger across, and its two wheels twice the size: owner, 4 Dec, "pulleys bigger".)
    const L = sp.lift, tx0 = L.x - LIFT.hw, tx1 = L.x + LIFT.hw, tz0 = L.y - LIFT.hd, tz1 = L.y + LIFT.hd, top = L.h + 0.25;
    for (const [x, z] of [[tx0, tz0], [tx1, tz0], [tx0, tz1], [tx1, tz1]]) A.box(x - 0.06, T, z - 0.06, x + 0.06, top, z + 0.06, col(WORKS.rail, 0x4a505a));
    for (let y = T + 0.2; y < top - 0.5; y += 1.1) {
      for (const x of [tx0, tx1]) { rod(A, [x, y, tz0], [x, y + 1.1, tz1], 0.04, WORKS.rail); rod(A, [x, y, tz1], [x, y + 1.1, tz0], 0.04, WORKS.rail); }
      rod(A, [tx0, y, tz0], [tx1, y, tz0], 0.04, WORKS.rail);
    }
    A.box(tx0 - 0.08, top, tz0 - 0.08, tx1 + 0.08, top + 0.35, tz1 + 0.08, { all: col(WORKS.body, shade3(WORKS.body, 1.15)), top: col(WORKS.bodyDark) });
    for (const gz of [T + LIFT.gear + 0.1, top - 0.3]) { disc(A, L.x, gz, tz1 + 0.02, LIFT.gear, 0.07, WORKS.brassDark, WORKS.brass, 18); disc(A, L.x, gz, tz1 + 0.09, LIFT.gear * 0.3, 0.04, WORKS.ink, WORKS.steel, 10); }
    w.finish(p, false);
  }

  // ---- The run (one part, no shadow): two rails, a hoop every 1.6 m, stilts and brackets.
  {
    const p = w.part("ballworks-run"), { A } = p, run = sp.run, R = 0.18, HT = 0.26;
    for (let i = 0; i < run.length - 1; i++) {
      const [ax, ay, az] = run[i], [bx, by, bz] = run[i + 1], dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      for (const k of [-1, 1]) rod(A, [ax + nx * R * k, az - 0.17, ay + ny * R * k], [bx + nx * R * k, bz - 0.17, by + ny * R * k], 0.05, WORKS.rail);
      const n = Math.max(1, Math.round(Math.hypot(len, bz - az) / 1.6));
      for (let j = i === 0 ? 0 : 1; j <= n; j++) {
        const t = j / n, x = ax + dx * t, y = ay + dy * t, z = az + (bz - az) * t;
        const L: V3 = [x - nx * R, z - 0.17, y - ny * R], Rr: V3 = [x + nx * R, z - 0.17, y + ny * R];
        rod(A, L, [L[0], z + HT, L[2]], 0.035, WORKS.brassDark); rod(A, Rr, [Rr[0], z + HT, Rr[2]], 0.035, WORKS.brassDark); rod(A, [L[0], z + HT, L[2]], [Rr[0], z + HT, Rr[2]], 0.035, WORKS.brassDark);
      }
    }
    // Stilts: the first leg over the plaza on A-frames; brackets off the outer wall along the second; one on the wall where it
    // crosses; a post on the stand's back wall and a thin one down to its front rows.
    const [p0, p1, p2, p3, p4] = run;
    const zAt = (a0: V3, b0: V3, t: number) => a0[2] + (b0[2] - a0[2]) * t;
    for (const t of [0.33, 0.68]) {
      const y = p0[1] + (p1[1] - p0[1]) * t, z = zAt(p0, p1, t) - 0.2;
      rod(A, [p0[0] - 0.6, 0, y], [p0[0], z, y], 0.08, WORKS.rail); rod(A, [p0[0] + 0.6, 0, y], [p0[0], z, y], 0.08, WORKS.rail); rod(A, [p0[0] - 0.3, z * 0.5, y], [p0[0] + 0.3, z * 0.5, y], 0.05, WORKS.rail);
    }
    rod(A, [p1[0], 0, p1[1]], [p1[0], p1[2] - 0.2, p1[1]], 0.09, WORKS.rail);
    const wallZ = 44.5, wallTop = 3;
    for (let k = 0; k <= 4; k++) {
      const t = (k + 0.5) / 5, x = p1[0] + (p2[0] - p1[0]) * t, z = zAt(p1, p2, t) - 0.2;
      rod(A, [x, wallTop, wallZ], [x, z, wallZ], 0.07, WORKS.rail); rod(A, [x, z, wallZ], [x, z, p1[1]], 0.06, WORKS.rail); rod(A, [x, wallTop + 1, wallZ], [x, z, p1[1]], 0.04, WORKS.rail);
    }
    { const t = (p2[1] - wallZ) / (p2[1] - p3[1]), z = zAt(p2, p3, t) - 0.2; rod(A, [p2[0] - 0.3, wallTop, wallZ], [p2[0], z, wallZ], 0.07, WORKS.rail); rod(A, [p2[0] + 0.3, wallTop, wallZ], [p2[0], z, wallZ], 0.07, WORKS.rail); }
    { const yb = 38.3, t = (p3[1] - yb) / (p3[1] - p4[1]), z = zAt(p3, p4, t) - 0.2; rod(A, [p3[0], 3.4, yb], [p3[0], z, yb], 0.07, WORKS.rail); }
    { const yf = 31.2, t = (p3[1] - yf) / (p3[1] - p4[1]), z = zAt(p3, p4, t) - 0.2; rod(A, [p3[0], 0.4, yf], [p3[0], z, yf], 0.05, WORKS.rail); }
    w.finish(p, false, "always", false);
  }

  // ---- In the ground: the hatch on the concourse and the launcher on the verge (one part).
  {
    const p = w.part("ballworks-pitch"), { A } = p, h = sp.hatch, run = sp.run;
    // The hatch: a post with a brass funnel and a crank, and a pipe from it straight up into the run overhead.
    A.box(h.x - 0.14, 0, h.y - 0.14, h.x + 0.14, 1.1, h.y + 0.14, { all: col(WORKS.body, shade3(WORKS.body, 1.15)), top: col(WORKS.bodyDark) });
    A.cyl(h.x, 1.1, 1.42, h.y, 0.1, 12, col(WORKS.brassDark, WORKS.brass), undefined, 0.28);
    A.cyl(h.x, 1.4, 1.44, h.y, 0.29, 12, col(WORKS.brass), col(0x07090c));
    A.cyl(h.x, 1.44, run[3][2] - 0.2, h.y - 0.12, 0.07, 6, col(WORKS.rail, 0x4a505a));
    A.bar([h.x + s * 0.14, 0.75, h.y], [h.x + s * 0.32, 0.75, h.y], 0.04, col(WORKS.steel)); A.bar([h.x + s * 0.32, 0.75, h.y], [h.x + s * 0.32, 0.55, h.y + 0.12], 0.04, col(WORKS.steel));
    A.box(h.x + s * 0.32 - 0.03, 0.5, h.y + 0.1, h.x + s * 0.32 + 0.03, 0.58, h.y + 0.22, col(0xc8102e));
    w.spec.ao.push([h.x - 0.25, h.y - 0.25, h.x + 0.25, h.y + 0.25, 1]);
    // The launcher: a base, a spring under the arm's pivot, a sloping rack of three, and a chute down to it from the run.
    const L = sp.launcher, lx = L.x, ly = L.y, bw = L.w / 2, bd = L.d / 2, B0 = LAUNCH.base;
    A.box(lx - bw, 0, ly - bd, lx + bw, B0, ly + bd, { all: col(WORKS.bodyDark, WORKS.body), top: col(0x3a3f46) });
    A.box(lx - bw, B0 - 0.04, ly - bd - 0.01, lx + bw, B0, ly + bd + 0.01, col(WORKS.brass));
    const px = lx + s * LAUNCH.pivot.dx;
    for (let k = 0; k < 7; k++) A.cyl(px, B0 + k * 0.055, B0 + k * 0.055 + 0.03, ly, 0.13, 10, col(k % 2 ? 0xb0b4ba : 0x8f959c), col(0x6f757c));
    A.box(px - 0.05, B0, ly - 0.2, px + 0.05, LAUNCH.pivot.z + 0.05, ly - 0.12, col(WORKS.rail)); A.box(px - 0.05, B0, ly + 0.12, px + 0.05, LAUNCH.pivot.z + 0.05, ly + 0.2, col(WORKS.rail));
    // the rack: a brass trough sloping down toward the arm, a stop at each slot
    const r0 = lx + s * LAUNCH.rack[0], r2 = lx + s * LAUNCH.rack[2], rz = LAUNCH.rackZ;
    for (const k of [-1, 1]) rod(A, [r0 - s * 0.2, rz + 0.08, ly + k * 0.14], [r2 + s * 0.2, rz - 0.06, ly + k * 0.14], 0.05, WORKS.brass);
    for (const rx of LAUNCH.rack) { const x = lx + s * rx; rod(A, [x, B0, ly - 0.16], [x, rz - 0.1, ly - 0.16], 0.04, WORKS.rail); rod(A, [x, B0, ly + 0.16], [x, rz - 0.1, ly + 0.16], 0.04, WORKS.rail); }
    { const e = run[run.length - 1]; rod(A, [e[0] - 0.12, e[2] - 0.15, e[1]], [r0 - s * 0.15, rz + 0.15, ly - 0.12], 0.05, WORKS.rail); rod(A, [e[0] + 0.12, e[2] - 0.15, e[1]], [r0 - s * 0.15, rz + 0.15, ly + 0.12], 0.05, WORKS.rail); }
    w.spec.ao.push([lx - bw - 0.1, ly - bd - 0.1, lx + bw + 0.1, ly + bd + 0.1, 1]);
    w.finish(p, false);
  }
}
