// Doors that are seen to open (owner, 4 Dec: "There should also be animations of doors opening etc"). Each building's
// street door is a pair of leaves hung on its jambs in front of a doorway painted open (art.ts doorway): when anybody
// comes within a stride and a half, Grozz or anyone else, they swing out into the street in a quarter of a second,
// stay open while there's someone in the doorway, and swing shut behind them, a sound each way. One mesh per leaf,
// built once and only ever turned; a door off the screen is left shut and not looked at.
import * as THREE from "three";
import { Builder } from "./mesh";
import type { Region } from "./paint";

interface Leaf { mesh: THREE.Mesh; hinge: number; max: number }
interface Door { x0: number; x1: number; z: number; leaves: Leaf[]; p: number; open: boolean; idle: number }

/** Seconds to swing; seconds it stays open once the doorway is empty. */
const SWING = 0.25, HOLD = 0.45;
// The camera sits a little east of south, so a leaf hung on the west jamb is seen edge-on at about 73 degrees out and
// one hung on the east jamb never is: swung to 110 and 70 degrees, both show about the same width when open.
const OPEN_W = (110 * Math.PI) / 180, OPEN_E = (70 * Math.PI) / 180;
const T = 0.03;

export type DoorNear = (x0: number, y0: number, x1: number, y1: number) => boolean;
export type DoorSound = (open: boolean, x: number, y: number) => void;

export class DoorLeaves {
  doors: Door[] = [];
  private last = 0;
  constructor(private texW: number, private texH: number, private white: Region, private mat: THREE.Material, private keep: { dispose(): void }[]) {}

  /** A door across x0..x1 in a south-facing front at z, from y0 to y1 up: two leaves meeting in the middle (or one, hung on the
   *  west jamb), painted `face` (the east leaf is the same picture turned round). `edge`: the colour of their edges. */
  add(group: THREE.Group, x0: number, x1: number, z: number, y0: number, y1: number, face: Region, edge: number, single = false) {
    const d: Door = { x0, x1, z, leaves: [], p: 0, open: false, idle: HOLD };
    const n = single ? 1 : 2, w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const hinge = i === 0 ? 1 : -1, B = new Builder(this.texW, this.texH, this.white), e = { c: edge };
      // (Hung from its jamb: x runs from the hinge across the opening; the street side faces +z.)
      const a = hinge > 0 ? 0 : -w, b = hinge > 0 ? w : 0;
      B.box(a, y0, -T, b, y1, T, { all: e, s: { r: face, flip: hinge < 0 }, n: { r: face, flip: hinge > 0 } });
      const g = B.geometry(), m = new THREE.Mesh(g, this.mat);
      m.position.set(hinge > 0 ? x0 : x1, 0, z + T + 0.01); m.matrixAutoUpdate = false; m.updateMatrix();
      m.receiveShadow = true; m.castShadow = false; m.name = "doorleaf";
      group.add(m); this.keep.push(g);
      d.leaves.push({ mesh: m, hinge, max: hinge > 0 ? OPEN_W : OPEN_E });
    }
    this.doors.push(d);
  }

  /** Once a frame: `x0..z1` is the ground the camera can see; `near` says whether anybody stands in a box (game metres). */
  tick(now: number, x0: number, z0: number, x1: number, z1: number, near: DoorNear | undefined, sound: DoorSound | undefined) {
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0;
    this.last = now;
    if (!near) return;
    for (const d of this.doors) {
      if (d.x1 < x0 - 2 || d.x0 > x1 + 2 || d.z < z0 - 3 || d.z > z1 + 3) { if (d.p) this.set(d, 0); d.open = false; d.idle = HOLD; continue; }
      // In the doorway: a stride and a half out in the street (not the middle of the pavement, or every passer-by would
      // have it open), a stride in from it, and a little either side.
      if (near(d.x0 - 0.3, d.z - 1.0, d.x1 + 0.3, d.z + 1.2)) d.idle = 0; else d.idle += dt;
      const want = d.idle < HOLD;
      if (want && !d.open && sound) sound(true, (d.x0 + d.x1) / 2, d.z);
      d.open = want;
      const p = Math.max(0, Math.min(1, d.p + (want ? dt : -dt) / SWING));
      if (p === d.p) continue;
      if (p === 0 && sound) sound(false, (d.x0 + d.x1) / 2, d.z); // (shut: the bang is when it gets there)
      this.set(d, p);
    }
  }
  private set(d: Door, p: number) {
    d.p = p;
    const e = p * (2 - p); // quick to open; gathers speed as it swings shut
    for (const l of d.leaves) { l.mesh.rotation.y = -l.hinge * l.max * e; l.mesh.updateMatrix(); }
  }
}
