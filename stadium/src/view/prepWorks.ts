// The Preparation Centre's moving parts (WP7), over the static model in three/prepcentre.ts: the dial's needle and
// its lit plate, the lamp over the window last used, the gantry's lamps chasing while anything is in the tube, the
// press's ram coming down, the printer's paper, the pianola's roll, the record turning, the stamp, and each
// capsule going up the mast and along the run into the ground.
import type { WorldState } from "../core/types";
import type { Pen } from "./ballsView";
import { PREP, PREP_DIM, dialPoint, prepModel } from "./three/prepcentre";
import { MACHINES, WINDOWS } from "../stadium/prepcentre";

type P3 = [number, number, number];
const U = 32;
/** A point `t` (0..1) of the way along straight legs. */
function along(pts: P3[], t: number): P3 {
  const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1], p[2] - pts[i][2])), total = len.reduce((a, b) => a + b, 0);
  let d = Math.max(0, Math.min(1, t)) * total;
  for (let i = 0; i < len.length; i++) { if (d <= len[i] || i === len.length - 1) { const k = len[i] ? Math.min(1, d / len[i]) : 0, a = pts[i], b = pts[i + 1]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; } d -= len[i]; }
  return pts[0];
}
let lastDial = { plate: 0, from: 0, at: -1e9 };

export function drawPrepWorks(s: WorldState, pen: Pen, near: boolean): void {
  const st = s.stadium?.prep;
  if (!st) return;
  const md = prepModel(), now = performance.now(), tick = s.tick;
  const dot = (p: P3, r: number, col: number, a = 1) => pen.at(p[0], p[1], 0.25).dot(0, p[2] * U, r, col, a);
  // Capsules: brass, with a red band, up the mast and over the plaza (gone once into the wall).
  for (const q of st.tube) {
    const k = (tick - q.t0) / Math.max(1, q.t1 - q.t0);
    if (k > 0.85) continue;
    const p = along(md.tube, k / 0.85);
    dot(p, 4.2, PREP.ink); dot(p, 3.4, PREP.brassLite); dot([p[0], p[1], p[2] + 0.02], 1.6, PREP.litRed);
  }
  if (!near) return;
  // The dial: the needle swings to the plate (a quarter of a second a plate), and that plate's lamp is lit.
  if (st.dial !== lastDial.plate) lastDial = { plate: st.dial, from: lastDial.plate, at: now };
  const n = md.dial.plates.length, step = ((st.dial - lastDial.from + n) % n) || n;
  const k = Math.min(1, (now - lastDial.at) / (250 * step)), ease = 1 - (1 - k) * (1 - k);
  const a = md.dial.plates[lastDial.from] + ((md.dial.plates[st.dial] - md.dial.plates[lastDial.from] + Math.PI * 4) % (Math.PI * 2) || Math.PI * 2) * ease;
  for (let i = 0; i <= 6; i++) dot(dialPoint(a, (i / 6) * PREP_DIM.dial.plateR * 0.9, PREP_DIM.dial.hubLift + 0.02), 1.6 - i * 0.12, PREP.ink);
  dot(dialPoint(0, 0, PREP_DIM.dial.hubLift + 0.03), 2.4, PREP.brassLite);
  if (k >= 1) dot(dialPoint(md.dial.plates[st.dial], PREP_DIM.dial.plateR, 0.03), 2.6, PREP.litAmber, 0.75 + 0.25 * Math.sin(now / 160));
  // Each machine: busy while its product is in the tube (and a second or two after).
  for (const id of MACHINES) {
    const at = st.workAt[id] ?? -1e9, dt = (tick - at) / 60, busy = st.tube.some((q) => q.machine === id), w = md.works[id];
    // The lamp over the window last used: amber while it goes, green once it has.
    const last = [...st.tube, ...st.waiting, ...st.done].filter((q) => q.machine === id).sort((x, y) => y.t0 - x.t0)[0];
    if (last) { const i = WINDOWS[id].indexOf(last.kind), lp = md.lamps[id][i]; if (lp) dot(lp, 1.6, busy ? PREP.litAmber : PREP.litGreen, busy ? 0.5 + 0.5 * Math.sin(now / 120) : 1); }
    if (dt < 0 || dt > 2.2) continue;
    if (id === "press") {
      // The ram: down on the boots, twice, with a puff of steam.
      const down = Math.abs(Math.sin(Math.min(1, dt / 1.6) * Math.PI * 2)), z = w[2] - (w[2] - PREP_DIM.press.bootTop) * down;
      pen.at(w[0], w[1], 0.25).box(0, z * U, PREP_DIM.press.ramW * U, 6, PREP.iron).box(0, z * U + 6, 6, (w[2] - z) * U, PREP.steel);
      if (down > 0.8) pen.at(w[0], w[1], 0.3).dot(10, (z + 0.3) * U, 6, 0xffffff, 0.5);
    } else if (id === "printer") {
      // The paper coming out over the lip, longer and longer, with a formation on it.
      const len = Math.min(1, dt / 1.4) * 0.5;
      pen.at(w[0], w[1] + 0.05, 0.3).box(0, (w[2] - len) * U, 0.7 * U, len * U, PREP.paper).box(-6, (w[2] - len * 0.6) * U, 2, 2, PREP.ink).box(4, (w[2] - len * 0.4) * U, 2, 2, PREP.ink);
    } else if (id === "programmer") {
      // The roll: holes going past.
      for (let i = 0; i < 6; i++) { const x = (((i / 6 + dt * 0.8) % 1) - 0.5) * PREP_DIM.programmer.rollW * U; pen.at(w[0], w[1], 0.3).box(x, w[2] * U, 2, 3, PREP.ink); }
    } else if (id === "gramophone") {
      // The record turning: a highlight going round.
      const r = PREP_DIM.gramophone.recordR * U, t = dt * 5;
      pen.at(w[0], w[1], 0.3).dot(0, w[2] * U + 1, r, PREP.ink).dot(Math.cos(t) * r * 0.6, w[2] * U + 1 + Math.sin(t) * r * 0.25, 2, 0x8a8f96);
    } else if (id === "telex") {
      // The stamp: up, down, up.
      const z = w[2] + 0.25 * Math.abs(Math.cos(Math.min(1, dt / 1.2) * Math.PI * 1.5));
      pen.at(w[0], w[1], 0.3).box(0, z * U, 6, 8, PREP.rubber).box(0, (z + 0.25) * U, 3, 6, PREP.brass);
    }
  }
  // The gantry's lamps chase while anything is on its way.
  if (st.tube.length) md.lamps.gantry.forEach((p, i) => { if ((Math.floor(now / 140) + i) % 3 === 0) dot(p, 1.8, PREP.litAmber); });
}
