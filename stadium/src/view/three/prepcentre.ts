// The Preparation Centre in the 3D miniature (the sim's side is stadium/prepcentre.ts; WP7_BUILD_SPEC.md):
// five Heath Robinson machines in a row in the gap between Second Hand Rose and the Army & Navy, facing south,
// in bottle-green enamel and brass (not the hydration plant's yellow, not the ball works' oxblood); the gantry
// sign over them; the dial on its post in front; the brass tube up a lattice mast behind the row and on stilts
// north over the plaza into the ground; and the tube's outlet on a wall of the England dressing room, the away
// dressing room and the match officials' room. Built once with the town. Everything that moves or lights (the
// dial's needle and lit plate, the lamps, the press's ram, the paper, the pianola roll, the record on the
// platter, the stamp, the capsules) is drawn over it by view/prepView.ts, from the anchors exported here.
//
// Coordinates in every export are the game's, as PREPCENTRE.run gives them: [x, y, z] = east, south, height,
// in metres. Heights are model metres (the miniature stretches them on the way out, as it does everything).
import * as THREE from "three";
import { VENUE } from "../../stadium/layout";
import { CARD, MACHINE_NAME, prepSpots, type Machine } from "../../stadium/prepcentre";
import type { Builder, V3 } from "./mesh";
import { FONTS, H, css, hex, pixText, rect, shade, type Ctx, type Region } from "./paint";
import type { World3D } from "./world3d";

/** The centre's own colours (for the 2D drawing and the moving parts too). Bottle-green enamel, brass, cream
 *  labels. The lamps are painted dark (`lampRed` and so on); `litRed` and so on are what they show lit. */
export const PREP = {
  enamel: 0x1f4d36, enamelDark: 0x143424, enamelLite: 0x2f6a4c, brass: 0xc8a040, brassDark: 0x8a6a24, brassLite: 0xe8cc78,
  cream: 0xf0e6c8, ink: 0x15171a, iron: 0x2a2e32, steel: 0x8f959c, copper: 0xb0663a, rubber: 0x1c1c1e, paper: 0xf4f1ea, felt: 0x2a5a3a,
  lampRed: 0x4a1612, lampGreen: 0x16341a, lampAmber: 0x4a3612, litRed: 0xff4a30, litGreen: 0x7aff6a, litAmber: 0xffc040,
};
/** The plate colours on the dial: the opposition's plates and England's. */
export const DIAL_COL = { opp: 0xa8222e, oppInk: 0xf4f1ea, eng: 0xf4f1ea, engInk: 0x1b2a6b };
/** The dial's ten plates, clockwise from the top: the opposition's five, then England's. `group` as the sim names them. */
export const DIAL_PLATES = [
  ...(["lot", "defence", "midfield", "attack", "star"] as const).map((group) => ({ team: "opp" as const, group })),
  ...(["lot", "defence", "midfield", "attack", "star"] as const).map((group) => ({ team: "eng" as const, group })),
];
const PLATE_WORD: Record<string, string> = { lot: "LOT", defence: "DEF", midfield: "MID", attack: "ATT", star: "STAR" };

/** Fixed sizes the moving parts need (model metres). */
export const PREP_DIM = {
  /** The press: the ram hangs from the crosshead's underside (`works.press` is the middle of that, `crossLow` high) and
   *  comes down on the boots (the bed's top at `bed`, the boots' tops at `bootTop`); a ram `ramW` by `ramD` fits between
   *  the columns. `boots`: each boot's x from the press's middle (the semi-final mirrors these), toes south. */
  press: { crossLow: 2.0, bed: 1.07, bootTop: 1.2, ramW: 0.5, ramD: 0.24, boots: [-0.42, -0.14, 0.14, 0.42] },
  /** The printer: the paper comes out of a slot `slotW` wide (`works.printer` is its middle) and over a brass lip below it. */
  printer: { slotW: 1.0 },
  /** The pianola: a roll 0.96 m wide in a window 0.4 m high; `works.programmer` is the roll's middle, its axis east-west. */
  programmer: { rollW: 0.96, rollH: 0.4 },
  /** The gramophone: `works.gramophone` is the top of the platter (felt, brass rim): the record spins on it. */
  gramophone: { platterR: 0.3, recordR: 0.2 },
  /** The telex: `works.telex` is the top of the ink pad, where the stamp comes down (the stamp, at rest, is the view's). */
  telex: { padW: 0.2, padD: 0.14 },
  /** The dial: the tilt is the face's normal raised this far from level south (radians: 0 would face south, PI/2 straight up). */
  dial: { r: 0.62, tilt: (60 * Math.PI) / 180, hubLift: 0.05, plateR: 0.47 },
  tubeR: 0.08,
  /** A room's outlet: the mouth `z` high and `off` from the wall, `mouthR` across; the flap (shut, hanging from a hinge
   *  `hinge` above the mouth's middle, `flapW` by `flapH`) is in front of it. */
  outlet: { z: 1.45, off: 0.3, mouthR: 0.2, flapW: 0.26, flapH: 0.32, hinge: 0.17 },
};

/** A point on the dial's face, as the game's [x, y, z]: `a` radians clockwise from the top as you look at it from
 *  the front, `r` metres out from the centre, `lift` metres off the face (the needle sits at about PREP_DIM.dial.hubLift). */
export function dialPoint(a: number, r: number, lift = 0): V3 {
  const d = prepSpots().dial, t = PREP_DIM.dial.tilt, cz = DIAL_H;
  // Across the face: east. Up the face: north and up. Out of the face: south and up.
  const ux = Math.sin(a) * r, uu = Math.cos(a) * r;
  return [d.x + ux, d.y - uu * Math.sin(t) + lift * Math.cos(t), cz + uu * Math.cos(t) + lift * Math.sin(t)];
}
/** Where a capsule enters the tube: the top of the brass box at the mast's foot. */
const TUBE_FOOT = 0.6;
/** The lamp over a card. */
const cardLamp = (k: CardAt): V3 => [k.x, k.face, k.z1 + 0.06];
/** The height of the dial's centre: high enough that the wheel shows over the head of whoever stands at it. */
const DIAL_H = 2.5;

/** An outlet: `at` is the middle of its mouth (facing south, into the room, 0.3 m off the back wall); `lamp` its indicator. */
type Outlet = { at: V3; lamp: V3 };
/** Everything the moving parts line up with. All [x, y, z] (east, south, height). */
export interface PrepModel {
  /** Per machine, the thing that works. press: the middle of the crosshead's underside, where the ram hangs (it comes
   *  down to PREP_DIM.press.bootTop); printer: the middle of the paper slot on the front face (the paper comes out south
   *  over a brass lip 0.12 m deep just under it); programmer: the middle of the pianola roll, 0.02 m behind the glass of
   *  its window; gramophone: the middle of the platter's top (the record spins on it); telex: the middle of the ink
   *  pad's top (where the stamp lands; the stamp, at rest beside it, is the view's to draw). */
  works: Record<Machine, V3>;
  /** Indicator lamps, unlit: the middle of each one's face (a brass socket 0.1 m square, a dark round lens 0.076 m across on it,
   *  facing south). Per machine one over each window's card, in window order; for the gantry a row along the
   *  board's top. Light one by drawing over it. */
  lamps: Record<Machine | "gantry", V3[]>;
  /** Other unlit lamps, for show (the press's pair on its columns): flicker them if you like. */
  spare: V3[];
  /** The telex's own pipe (it stands apart from the row): from the back of its hood up, north over the gramophone and
   *  along under the gantry board to the mast, where it meets `tube` (whose capsules then go on up the mast). */
  telexPipe: V3[];
  /** The five records racked along the gramophone's front, in window order: each the centre of a disc facing south. */
  records: V3[];
  /** The dial: centre of the face, radius, tilt (see PREP_DIM.dial), and each plate's angle (radians clockwise from the
   *  top as you face it), in DIAL_PLATES order. Points on it: dialPoint(). */
  dial: { at: V3; r: number; tilt: number; plates: number[] };
  /** The tube: where capsules enter at the foot of the mast, the top of the mast, then the run over the plaza into the
   *  outer wall (PREPCENTRE.run). Straight lines between the points. */
  tube: V3[];
  /** Where each capsule comes out, by room: the outlet's mouth (a brass bell with a flap, on the wall, facing into the room). */
  outlets: Record<"dress_home" | "dress_away" | "ref_room", Outlet>;
}

/** The anchors, for this ground (the semi-final mirrors x as the sim does). */
export function prepModel(): PrepModel {
  const sp = prepSpots(), L = layoutOf(sp), { Y1, M, cx } = L;
  const works: Record<Machine, V3> = {
    press: [cx("press"), L.press.ramY, PREP_DIM.press.crossLow],
    printer: [cx("printer"), Y1, L.printer.mouth + 0.015],
    programmer: [cx("programmer"), L.programmer.face - 0.02, L.programmer.roll],
    gramophone: [L.gram.px, L.gram.py, L.gram.top],
    telex: [L.telex.padX, L.telex.padY, L.telex.padTop],
  };
  const lamps = {} as Record<Machine | "gantry", V3[]>;
  for (const m of sp.machines) lamps[m.id] = L.cards[m.id].map(cardLamp);
  lamps.gantry = L.gantryLamps;
  const d = sp.dial;
  return {
    works, lamps, spare: L.press.lamps, telexPipe: L.telex.pipe,
    records: M.gramophone.windows.map((wd) => [wd.x, L.gram.recY + 0.01, L.gram.recH] as V3),
    dial: { at: [d.x, d.y, DIAL_H], r: PREP_DIM.dial.r, tilt: PREP_DIM.dial.tilt, plates: DIAL_PLATES.map((_, i) => (i * Math.PI * 2) / DIAL_PLATES.length) },
    tube: [[sp.run[0][0], sp.run[0][1], TUBE_FOOT], ...sp.run.map((p) => [p[0], p[1], p[2]] as V3)],
    outlets: outletsOf(),
  };
}

// ---------------------------------------------------------------------------------------------
// Where the parts of each machine go (shared by the model and the anchors).

type Spots = ReturnType<typeof prepSpots>;
/** A card: its middle x, width, bottom and top heights, the y of its face, its words, and how narrow they may be squeezed. */
interface CardAt { x: number; w: number; z0: number; z1: number; face: number; lines: string[]; kind: string; squash?: number }
function layoutOf(sp: Spots) {
  const s = sp.flip ? -1 : 1, Y0 = sp.y0, Y1 = sp.y1;
  const M = Object.fromEntries(sp.machines.map((m) => [m.id, m])) as Record<Machine, (typeof sp.machines)[number]>;
  const cx = (id: Machine) => (M[id].x0 + M[id].x1) / 2;
  const split = (t: string): string[] => {
    // Two lines, as even as the words allow (one if it is short).
    if (t.length <= 8 || !t.includes(" ")) return [t];
    const w = t.split(" "); let best = [t], bd = 1e9;
    for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(" "), b = w.slice(i).join(" "), dd = Math.abs(a.length - b.length); if (dd < bd) { bd = dd; best = [a, b]; } }
    return best;
  };
  const cards = {} as Record<Machine, CardAt[]>;
  // The press: one card standing on the crosshead.
  cards.press = M.press.windows.map((wd) => ({ x: cx("press"), w: 0.94, z0: 2.42, z1: 2.8, face: Y1 - 0.03, lines: [CARD[wd.kind]], kind: wd.kind }));
  // The printer: three picture cards standing along its top.
  cards.printer = M.printer.windows.map((wd) => ({ x: wd.x, w: 0.59, z0: 2.02, z1: 2.8, face: Y1 - 0.03, lines: split(CARD[wd.kind]), kind: wd.kind }));
  // The pianola: the card on its top, like music on a stand.
  cards.programmer = M.programmer.windows.map((wd) => ({ x: cx("programmer"), w: 1.2, z0: 2.02, z1: 2.44, face: Y1 - 0.26, lines: split(CARD[wd.kind]), kind: wd.kind }));
  // The gramophone: a card on a stalk over each record.
  // (In two rows, every other one higher, so each can be half again as wide as the records are apart.)
  cards.gramophone = M.gramophone.windows.map((wd, i) => ({ x: wd.x, w: 0.86, z0: i % 2 ? 1.72 : 1.36, z1: i % 2 ? 2.0 : 1.64, face: Y1 - 0.08, lines: [CARD[wd.kind]], kind: wd.kind, squash: 0.62 }));
  // The telex: the card up on two stalks from its hood (clear of the head of whoever stands at it), the ink pad beside it.
  // (The telex stands on its own, south of the row, with its own y: its hood's front is `hoodF`.)
  const tx0 = M.telex.x0, tx1 = M.telex.x1, TY0 = M.telex.y0, TY1 = M.telex.y1, hoodF = TY1 - 0.34, cardX = s > 0 ? tx0 + 0.38 : tx1 - 0.38;
  cards.telex = M.telex.windows.map((wd) => ({ x: cardX, w: 0.72, z0: 2.0, z1: 2.42, face: hoodF - 0.02, lines: split(CARD[wd.kind]), kind: wd.kind }));
  // Its own pipe: up from the back of the hood at the far corner, north over the gramophone at 3.05 m, then under the
  // gantry board along to the mast, where it joins the tube.
  const fx = s > 0 ? tx1 - 0.1 : tx0 + 0.1, fy = TY0 - 0.05, fz = 3.05, mast = sp.run[0], jx = mast[0] + Math.sign(fx - mast[0]) * 0.17;
  const telexPipe: V3[] = [[fx, fy, 1.3], [fx, fy, fz], [fx, mast[1], fz], [jx, mast[1], fz]];
  const gcx = cx("gramophone"), pm = M.press;
  // Bulbs along the gantry's top, leaving out any that would sit on the mast.
  const gantry = sp.gantry, gantryLamps: V3[] = [];
  for (let k = 0; k < 7; k++) { const x = gantry.x0 + 0.6 + (k * (gantry.x1 - gantry.x0 - 1.2)) / 6; if (Math.abs(x - sp.run[0][0]) > 0.4) gantryLamps.push([x, gantry.y + 0.2, gantry.z1 + 0.1]); }
  return {
    s, Y0, Y1, M, cx, cards, gantryLamps,
    press: { ramY: Y1 - 0.36, lamps: [[pm.x0 + 0.1, Y1 - 0.3, 1.74], [pm.x1 - 0.1, Y1 - 0.3, 1.74]] as V3[] },
    printer: { mouth: 1.38 },
    programmer: { face: Y1 - 0.25, roll: 1.46 },
    gram: { px: gcx, py: Y0 + 0.42, top: 1.9, pedTop: 1.86, recY: Y1 - 0.13, recH: 1.07 },
    telex: { padX: s > 0 ? tx1 - 0.18 : tx0 + 0.18, padY: hoodF - 0.16, padTop: 1.54, cardX, TY0, TY1, hoodF, pipe: telexPipe },
  };
}

/** The outlet in each room: on the back wall (the one a camera in the room looks at), clear of what stands against it. */
function outletsOf(): Record<"dress_home" | "dress_away" | "ref_room", Outlet> {
  const by = (id: string) => VENUE.areas.find((a) => a.id === id);
  const f = VENUE.id === "sf" ? -1 : 1;
  const home = by("dress_home"), away = by("dress_away"), ref = by("ref_room");
  // Back walls: the dressing rooms' stands 0.42 m north of the area, the officials' room's 0.55 m inside it (interiors.ts).
  // In a dressing room the outlet comes down between the first bank of lockers and the pegs (the rooms are each other's
  // mirror, and the semi-final mirrors them again); in the officials' room, down the pipe painted on the wall between the
  // mirror and the whiteboard (that picture is not mirrored, and the room is the same at both grounds). The mouth stands
  // 0.3 m off the wall.
  const O = PREP_DIM.outlet, mk = (x: number, wallY: number): Outlet => ({ at: [x, wallY + O.off, O.z], lamp: [x + 0.3, wallY + 0.01, O.z + 0.3] });
  const none: Outlet = { at: [0, 0, 0], lamp: [0, 0, 0] };
  return {
    dress_home: home ? mk(f > 0 ? home.x + 6.65 : home.x + home.w - 6.65, home.y - 0.42) : none,
    dress_away: away ? mk(f > 0 ? away.x + 6.65 : away.x + away.w - 6.65, away.y - 0.42) : none,
    ref_room: ref ? mk(ref.x + ref.w / 2 - 1.12, ref.y + 0.55) : none,
  };
}

// ---------------------------------------------------------------------------------------------
// Geometry helpers. Builder space is [x, height, y]; `b` turns the game's [x, y, z] into it.

const col = (c: number, c2?: number) => ({ c, c2 });
const shade3 = (c: number, k: number) => { const [r, g, b] = shade(hex(c), k); return (Math.min(255, r | 0) << 16) | (Math.min(255, g | 0) << 8) | Math.min(255, b | 0); };
const b = (p: V3): V3 => [p[0], p[2], p[1]];
const Yv = new THREE.Vector3(0, 1, 0);

/** A thin four-sided rod from p to q (Builder space; no end caps, outward faces only: 8 triangles). */
function rod(B: Builder, p: V3, q: V3, t: number, c: number) {
  const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
  if (d.lengthSq() < 1e-6) return;
  d.normalize();
  const up = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const a = new THREE.Vector3().crossVectors(d, up).normalize().multiplyScalar(t / 2), bb = new THREE.Vector3().crossVectors(d, a).normalize().multiplyScalar(t / 2);
  const P = (o: V3, sa: number, sb: number): V3 => [o[0] + a.x * sa + bb.x * sb, o[1] + a.y * sa + bb.y * sb, o[2] + a.z * sa + bb.z * sb];
  const ring: [number, number][] = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let i = 0; i < 4; i++) {
    const [a0, b0] = ring[i], [a1, b1] = ring[(i + 1) % 4];
    B.quad(P(p, a0, b0), P(p, a1, b1), P(q, a1, b1), P(q, a0, b0), col(i === 0 ? shade3(c, 1.25) : c));
  }
}
/** A round pipe from p to q (Builder space), radius r0 at p and r1 at q, optionally capped at q. */
function pipe(B: Builder, p: V3, q: V3, r0: number, segs: number, c: number, o: { r1?: number; cap?: number; c2?: number } = {}) {
  const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), len = d.length();
  if (len < 1e-4) return;
  const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(Yv, d.normalize()));
  m.setPosition(p[0], p[1], p[2]);
  B.xf(m); B.cyl(0, 0, len, 0, r0, segs, col(c, o.c2 ?? shade3(c, 1.2)), o.cap !== undefined ? col(o.cap) : undefined, o.r1 ?? r0); B.end();
}
/** A disc (a lamp, a gauge, a boss) centred at p (Builder space), facing along n, `t` thick. */
function disc(B: Builder, p: V3, n: V3, r: number, t: number, side: number, face: number | { r: Region }, segs = 10) {
  const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(Yv, new THREE.Vector3(n[0], n[1], n[2]).normalize()));
  m.setPosition(p[0], p[1], p[2]);
  B.xf(m); B.cyl(0, -t, 0, 0, r, segs, col(side), typeof face === "number" ? col(face) : face); B.end();
}
const SOUTH: V3 = [0, 0, 1];
/** The ground's south front (world3d.ts builds it at y 45): the tube goes into it. */
const WALL_Y = 45;
/** An indicator lamp on a south face (p, the game's [x, y, z], is the middle of its face): a brass socket 0.1 m
 *  square, and on it a round dark lens 0.076 m across (16 triangles). */
function lamp(B: Builder, p: V3, lens: number) {
  const [x, y, z] = p, r = 0.038, f = y + 0.004, v = (k: number): V3 => [x + Math.sin((k * Math.PI) / 3) * r, z + Math.cos((k * Math.PI) / 3) * r, f];
  B.box(x - 0.05, z - 0.05, y - 0.03, x + 0.05, z + 0.05, y, { all: col(PREP.brassDark, PREP.brass), s: col(PREP.brass, PREP.brassLite) });
  for (let k = 0; k < 6; k++) B.tri([x, z, f], v(k + 1), v(k), col(lens), [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5]]);
}

// ---------------------------------------------------------------------------------------------
// Painting (64 px to the metre, as signs are; the dial's face at 128).

function rivets(c: Ctx, x0: number, y0: number, x1: number, y1: number, step: number, base: number) {
  const dk = css(shade(hex(base), 0.55)), lt = css(shade(hex(base), 1.45));
  const dot = (x: number, y: number) => { rect(c, x, y, 2, 2, dk); rect(c, x, y, 1, 1, lt); };
  for (let x = x0; x <= x1 + 0.5; x += step) { dot(x, y0); dot(x, y1); }
  for (let y = y0 + step; y < y1; y += step) { dot(x0, y); dot(x1, y); }
}
/** Bottle-green enamel with brass edging, a lit top and a dark foot, rivets round the edge. */
function enamel(c: Ctx, w: number, h: number, base = PREP.enamel, trim = true) {
  const e = hex(base);
  rect(c, 0, 0, w, h, css(e));
  // a few chips and a run of grime: it has been used
  for (let k = 0; k < Math.round(w / 9); k++) { const x = (k * 37) % (w - 3), y = (k * 53) % (h - 3); rect(c, x, y, 2, 1, css(shade(e, 0.8))); }
  rect(c, 0, h - 5, w, 5, css(shade(e, 0.72)));
  if (trim) { rect(c, 0, 0, w, 2, H(PREP.brass)); rect(c, 0, 0, 2, h, H(PREP.brass)); rect(c, w - 2, 0, 2, h, H(PREP.brassDark)); rect(c, 0, h - 2, w, 2, H(PREP.brassDark)); rivets(c, 4, 4, w - 6, h - 6, 10, base); }
}
/** A cream label in a brass frame with the words on it in ink, one or two lines, as big as fits. */
function label(c: Ctx, x: number, y: number, w: number, h: number, lines: string[], cap: number, o: { ink?: number; bg?: number } = {}) {
  rect(c, x, y, w, h, H(PREP.brassDark)); rect(c, x + 1, y + 1, w - 2, h - 2, H(PREP.brass)); rect(c, x + 2, y + 2, w - 4, h - 4, H(o.bg ?? PREP.cream));
  rect(c, x + 2, y + h - 3, w - 4, 1, "rgba(0,0,0,0.12)");
  const n = lines.length, gap = Math.max(2, Math.round(cap * 0.35)), tot = n * cap + (n - 1) * gap, top = y + (h - tot) / 2;
  lines.forEach((t, i) => pixText(c, t, x + w / 2, Math.round(top + cap + i * (cap + gap)), cap, H(o.ink ?? PREP.ink), { align: "center", maxW: w - 8 }));
}
function gauge(c: Ctx, x: number, y: number, r: number, k = 0.3) {
  c.fillStyle = H(PREP.brassDark); c.beginPath(); c.arc(x, y, r + 1, 0, 7); c.fill();
  c.fillStyle = H(PREP.brass); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.fillStyle = H(PREP.cream); c.beginPath(); c.arc(x, y, r - 2, 0, 7); c.fill();
  for (let i = 0; i < 7; i++) { const a = Math.PI * (0.8 + (i / 6) * 1.4); rect(c, x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3), 1, 1, H(PREP.ink)); }
  const a = Math.PI * (0.8 + k * 1.4); c.strokeStyle = "#c8281e"; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3)); c.stroke();
  rect(c, x - 1, y - 1, 2, 2, H(PREP.ink));
}
/** A small copper pipe painted along the face, with a joint every so often. */
function pipeLine(c: Ctx, pts: [number, number][]) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], x = Math.min(ax, bx), y = Math.min(ay, by);
    if (ay === by) { rect(c, x, y - 1, Math.abs(bx - ax) + 3, 3, H(PREP.copper)); rect(c, x, y - 1, Math.abs(bx - ax) + 3, 1, H(0xd8935a)); }
    else { rect(c, x, y, 3, Math.abs(by - ay) + 3, H(PREP.copper)); rect(c, x, y, 1, Math.abs(by - ay) + 3, H(0xd8935a)); }
  }
  for (const [x, y] of pts) rect(c, x - 1, y - 2, 5, 5, H(PREP.brassDark));
}
function louvres(c: Ctx, x: number, y: number, w: number, n: number) { for (let k = 0; k < n; k++) { rect(c, x, y + k * 4, w, 2, H(PREP.enamelDark)); rect(c, x, y + k * 4 + 2, w, 1, H(PREP.enamelLite)); } }

/** A card in its holder: cream, ink border, the words; the printer's with a little pitch showing the shape. */
/** The biggest cap height (up to `max`) at which every line fits `maxW` without being squeezed narrower than `squash`. */
function fitCap(c: Ctx, lines: string[], maxW: number, max: number, squash = 0.48): number {
  c.save(); c.font = `900 100px ${FONTS.block}`;
  const wide = Math.max(...lines.map((t) => c.measureText(t).width)) / 72; // width per pixel of cap height (pixText sets the font at cap / 0.72)
  c.restore();
  return Math.max(5, Math.min(max, Math.floor(maxW / (wide * squash))));
}
function card(c: Ctx, w: number, h: number, lines: string[], kind: string, squash?: number) {
  rect(c, 0, 0, w, h, H(PREP.brassDark)); rect(c, 1, 1, w - 2, h - 2, H(PREP.ink)); rect(c, 2, 2, w - 4, h - 4, H(PREP.cream));
  const diagram = ["attack", "bus", "keeper"].includes(kind);
  const tH = diagram ? Math.round(h * 0.62) : h - 4, n = lines.length, gap = 2;
  const cap = Math.min(fitCap(c, lines, w - 5, 16, squash), Math.floor((tH - 3 - (n - 1) * gap) / n));
  const tot = n * cap + (n - 1) * gap, top = 2 + (tH - tot) / 2;
  lines.forEach((t, i) => pixText(c, t, w / 2, Math.round(top + cap + i * (cap + gap)), cap, H(PREP.ink), { align: "center", maxW: w - 5 }));
  if (!diagram) return;
  // The pitch, our goal at the foot: where the eleven go.
  const px = 5, py = tH + 1, pw = w - 10, ph = h - py - 4;
  rect(c, px - 1, py - 1, pw + 2, ph + 2, H(PREP.ink)); rect(c, px, py, pw, ph, H(0x2f7a3a));
  rect(c, px, py + Math.round(ph / 2), pw, 1, "#e8f0e0"); rect(c, px + pw / 2 - 5, py, 10, 4, "#e8f0e0"); rect(c, px + pw / 2 - 4, py, 8, 3, H(0x2f7a3a));
  rect(c, px + pw / 2 - 5, py + ph - 4, 10, 4, "#e8f0e0"); rect(c, px + pw / 2 - 4, py + ph - 3, 8, 3, H(0x2f7a3a));
  const dot = (u: number, v: number, cc = 0xc8102e) => rect(c, Math.round(px + u * pw) - 1, Math.round(py + v * ph) - 1, 3, 3, H(cc));
  dot(0.5, 0.94, 0x1b2a6b);
  if (kind === "attack") for (let i = 0; i < 10; i++) dot(0.1 + (i % 5) * 0.2, 0.1 + Math.floor(i / 5) * 0.14);
  else if (kind === "bus") for (let i = 0; i < 10; i++) dot(0.1 + (i % 5) * 0.2, 0.7 + Math.floor(i / 5) * 0.12);
  else { dot(0.5, 0.06, 0xf2c81e); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; dot(0.5 + Math.cos(a) * 0.3, 0.12 + Math.sin(a) * 0.1); } }
}
/** A record's face: black, grooves, a coloured label. */
function recordFace(c: Ctx, w: number, h: number, lab: number) {
  rect(c, 0, 0, w, h, H(0x0c0c0e));
  const r = w / 2;
  c.fillStyle = "#101012"; c.beginPath(); c.arc(r, r, r, 0, 7); c.fill();
  c.strokeStyle = "rgba(120,120,130,0.35)"; c.lineWidth = 1; for (let k = 4; k < r - 2; k += 3) { c.beginPath(); c.arc(r, r, k + 3, 0, 7); c.stroke(); }
  c.fillStyle = "rgba(220,220,230,0.25)"; c.beginPath(); c.arc(r, r, r - 2, -2.4, -1.9); c.arc(r, r, r * 0.45, -1.9, -2.4, true); c.fill();
  c.fillStyle = H(lab); c.beginPath(); c.arc(r, r, r * 0.36, 0, 7); c.fill(); rect(c, r - 1, r - 1, 2, 2, "#0c0c0e");
}
/** Looking into a brass bell (the horn, an outlet): a bright rim, darker brass going in, black at the throat. */
function mouthRings(c: Ctx, w: number) {
  const r = w / 2, k = w / 48;
  ([[r, PREP.brassLite], [r - 2 * k, PREP.brass], [r - 7 * k, 0xa8842e], [r - 12 * k, PREP.brassDark], [r - 16 * k, 0x5a4214], [r - 19 * k, 0x2a1c08], [r - 21 * k, 0x120c04]] as [number, number][])
    .forEach(([rr, cc]) => { c.fillStyle = H(cc); c.beginPath(); c.arc(r, r, Math.max(1, rr), 0, 7); c.fill(); });
}
/** The dial's face, 128 px to the metre: brass bezel, cream ring of ten plates, green field, the hub's boss. */
function dialFace(c: Ctx, w: number, h: number, opp: string) {
  const R = w / 2, k = R / PREP_DIM.dial.r, pr = PREP_DIM.dial.plateR * k;
  rect(c, 0, 0, w, h, H(PREP.brassDark));
  const ring = (r: number, cc: string) => { c.fillStyle = cc; c.beginPath(); c.arc(R, R, r, 0, 7); c.fill(); };
  ring(R, H(PREP.brassDark)); ring(R - 2, H(PREP.brass)); ring(R - 5, H(PREP.brassDark)); ring(R - 6, H(PREP.cream)); ring(pr - 13, H(PREP.ink)); ring(pr - 14, H(PREP.enamel));
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 10; rect(c, R + Math.sin(a) * (R - 12), R - Math.cos(a) * (R - 12), 2, 2, H(PREP.ink)); }
  DIAL_PLATES.forEach((p, i) => {
    const a = (i / DIAL_PLATES.length) * Math.PI * 2, x = R + Math.sin(a) * pr, y = R - Math.cos(a) * pr, pw = 30, ph = 22;
    const bg = p.team === "opp" ? DIAL_COL.opp : DIAL_COL.eng, ink = p.team === "opp" ? DIAL_COL.oppInk : DIAL_COL.engInk;
    rect(c, x - pw / 2 - 1, y - ph / 2 - 1, pw + 2, ph + 2, H(PREP.ink)); rect(c, x - pw / 2, y - ph / 2, pw, ph, H(bg));
    pixText(c, p.team === "opp" ? opp : "ENG", x, y - 2, 7, H(ink), { align: "center", maxW: pw - 4 });
    pixText(c, PLATE_WORD[p.group], x, y + 9, 7, H(ink), { align: "center", maxW: pw - 4 });
  });
  // Rays out from the hub to between the plates, and a boss painted under the real one.
  c.strokeStyle = css(shade(hex(PREP.enamel), 1.35)); c.lineWidth = 1;
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 10; c.beginPath(); c.moveTo(R + Math.sin(a) * 10, R - Math.cos(a) * 10); c.lineTo(R + Math.sin(a) * (pr - 15), R - Math.cos(a) * (pr - 15)); c.stroke(); }
  ring(9, H(PREP.brassDark)); ring(7, H(PREP.brass));
}
/** The board over the row. */
function gantryBoard(c: Ctx, w: number, h: number) {
  enamel(c, w, h, PREP.enamelDark, false);
  rect(c, 0, 0, w, 3, H(PREP.brass)); rect(c, 0, h - 3, w, 3, H(PREP.brassDark)); rect(c, 0, 0, 3, h, H(PREP.brass)); rect(c, w - 3, 0, 3, h, H(PREP.brassDark));
  rect(c, 6, 6, w - 12, 1, H(PREP.brassDark)); rect(c, 6, h - 7, w - 12, 1, H(PREP.brass));
  rivets(c, 9, 9, w - 11, h - 11, 16, PREP.enamelDark);
  pixText(c, "PREPARATION CENTRE", w / 2, 37, 26, H(PREP.cream), { align: "center", maxW: w - 60, shadow: "rgba(0,0,0,0.55)" });
  pixText(c, "Matchday Operations. Both Teams Served.", w / 2, 55, 10, H(PREP.brassLite), { align: "center", maxW: w - 60, font: '"Georgia", "Times New Roman", serif', weight: 700 });
  for (const x of [24, w - 24]) { c.fillStyle = H(PREP.brass); c.beginPath(); c.arc(x, h / 2, 9, 0, 7); c.fill(); c.fillStyle = H(PREP.enamelDark); c.beginPath(); c.arc(x, h / 2, 6, 0, 7); c.fill(); rect(c, x - 1, h / 2 - 5, 2, 10, H(PREP.brass)); rect(c, x - 5, h / 2 - 1, 10, 2, H(PREP.brass)); }
}

// ---------------------------------------------------------------------------------------------

export function buildPrepCentre(w: World3D): void {
  const sp = prepSpots();
  // Only where the layout has put it (its dial post is a solid prop).
  if (!w.host.walls.some((q) => q.prop && Math.abs(q.x + q.w / 2 - sp.dial.x) < 0.05 && Math.abs(q.y + q.h - (sp.dial.y + 0.15)) < 0.05)) return;
  const L = layoutOf(sp), { s, Y0, Y1, M, cx } = L, a = w.atlas;
  const opp = w.host.venue.opp ?? "POR";
  const paint2 = (wm: number, hm: number, fn: (c: Ctx, w: number, h: number) => void) => a.paintM(wm, hm, fn, 2);

  const p = w.part("prepcentre"), A = p.A;
  /** A body: an enamel box with a painted front; the plinth under it. */
  const body = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, front?: (c: Ctx, w: number, h: number) => void, top = shade3(PREP.enamel, 0.85)) => {
    A.box(x0, z0, y0, x1, z1, y1, { all: col(PREP.enamelDark, PREP.enamel), s: front ? paint2(x1 - x0, z1 - z0, front) : col(PREP.enamel), top: col(top) });
  };
  const plinth = (m: { x0: number; x1: number }) => A.box(m.x0 - 0.04, 0, Y0 - 0.02, m.x1 + 0.04, 0.1, Y1 + 0.06, { all: col(PREP.iron, 0x3a3f46), top: col(0x3a3f46) });
  /** A card in its brass holder, standing at `face` (its front), and the lamp socket on top. */
  const cardUp = (k: CardAt, lens: number) => {
    const x0 = k.x - k.w / 2, x1 = k.x + k.w / 2;
    A.box(x0, k.z0, k.face - 0.04, x1, k.z1, k.face, { all: col(PREP.brassDark, PREP.brass), s: paint2(k.w, k.z1 - k.z0, (c, ww, hh) => card(c, ww, hh, k.lines, k.kind, k.squash)), top: col(PREP.brass) });
    A.box(k.x - 0.015, k.z1, k.face - 0.03, k.x + 0.015, k.z1 + 0.03, k.face - 0.01, col(PREP.brassDark));
    lamp(A, cardLamp(k), lens);
  };

  // ---- THE BOOT PRESS: a cabinet, a bed of boots, two iron columns, the crosshead with the name, the steam cylinder.
  {
    const m = M.press, x0 = m.x0, x1 = m.x1, c0 = cx("press"), D = PREP_DIM.press;
    plinth(m);
    body(x0, x1, 0.1, 1.0, Y0, Y1, (c, ww, hh) => {
      enamel(c, ww, hh);
      // the firebox door, a grate, two gauges, a pipe
      const dx = Math.round(ww / 2 - 18);
      rect(c, dx, 12, 36, 30, H(PREP.ink)); rect(c, dx + 2, 14, 32, 26, H(PREP.iron)); for (let k = 0; k < 4; k++) rect(c, dx + 5, 18 + k * 5, 26, 2, "#7a2a14");
      rect(c, dx + 30, 24, 3, 6, H(PREP.brass));
      gauge(c, 13, 16, 7, 0.8); gauge(c, ww - 14, 16, 7, 0.45);
      louvres(c, 8, hh - 16, ww - 16, 2);
    });
    A.box(x0 + 0.04, 1.0, Y0 + 0.25, x1 - 0.04, D.bed, Y1 + 0.1, { all: col(PREP.brassDark, PREP.brass), top: col(PREP.brass) });
    for (const dx of D.boots) {
      const bx = c0 + s * dx;
      A.box(bx - 0.055, D.bed, Y1 - 0.32, bx + 0.055, D.bed + 0.03, Y1 + 0.02, col(0x3a3d44)); // sole
      A.box(bx - 0.05, D.bed + 0.03, Y1 - 0.32, bx + 0.05, D.bootTop, Y1 - 0.12, { all: col(PREP.ink, 0x2a2d33), e: col(0xe8e8e4, 0xffffff), w: col(0xe8e8e4, 0xffffff), top: col(0xe8e8e4) });
      A.box(bx - 0.05, D.bed + 0.03, Y1 - 0.12, bx + 0.05, D.bed + 0.09, Y1 + 0.0, { all: col(PREP.ink, 0x2a2d33), top: col(0x2a2d33) });
    }
    for (const x of [x0 + 0.04, x1 - 0.16]) A.box(x, D.bed, Y1 - 0.44, x + 0.12, D.crossLow, Y1 - 0.3, { all: col(PREP.iron, 0x4a505a), top: col(PREP.iron) });
    body(x0, x1, D.crossLow, 2.4, Y0 + 0.15, Y1, (c, ww, hh) => { enamel(c, ww, hh); label(c, 6, 4, ww - 12, hh - 8, [MACHINE_NAME.press], 11); });
    // The steam cylinder at the back of the crosshead, its cap, a whistle, and the copper steam pipe down its side.
    const cy0 = Y0 + 0.42;
    A.cyl(c0, 2.4, 2.88, cy0, 0.21, 12, col(PREP.brassDark, PREP.brass), col(PREP.brass));
    A.cyl(c0, 2.88, 2.94, cy0, 0.24, 12, col(PREP.brassDark), col(shade3(PREP.brass, 0.9)));
    A.cyl(c0 + s * 0.1, 2.94, 3.12, cy0, 0.03, 6, col(PREP.brass), col(PREP.brassLite));
    A.cyl(c0 + s * 0.1, 3.12, 3.18, cy0, 0.045, 6, col(PREP.brassDark), col(PREP.brass), 0.01);
    { const px = s > 0 ? x0 + 0.08 : x1 - 0.08; rod(A, [c0 - s * 0.2, 2.7, cy0], [px, 2.7, cy0], 0.05, PREP.copper); rod(A, [px, 2.7, cy0], [px, 1.0, cy0], 0.05, PREP.copper); }
    for (const k of L.cards.press) cardUp(k, PREP.lampRed);
    // Lamps on the columns.
    for (const q of L.press.lamps) lamp(A, q, PREP.lampGreen);
    w.spec.ao.push([x0 - 0.1, Y0 - 0.1, x1 + 0.1, Y1 + 0.2, 1.6]);
    w.shaders.push([x0, Y0, x1, Y1, 2.4]);
  }

  // ---- THE TACTICS PRINTER: a wardrobe of a dot-matrix printer; the paper slot with its lip; the three cards on top.
  {
    const m = M.printer, x0 = m.x0, x1 = m.x1, c0 = cx("printer"), mouth = L.printer.mouth;
    plinth(m);
    body(x0, x1, 0.1, 2.0, Y0, Y1, (c, ww, hh) => {
      enamel(c, ww, hh);
      const Y = (z: number) => Math.round(hh - (z - 0.1) * 64);
      label(c, 6, Y(1.98), ww - 12, Y(1.72) - Y(1.98), [MACHINE_NAME.printer], 11);
      // the platen behind glass, the print head's rail, the slot the paper comes out of
      const gx = Math.round(ww / 2 - 0.66 * 64), gw = Math.round(1.32 * 64);
      rect(c, gx - 2, Y(1.68), gw + 4, Y(1.45) - Y(1.68), H(PREP.brassDark)); rect(c, gx, Y(1.66), gw, Y(1.47) - Y(1.66), "#1a2228");
      rect(c, gx + 2, Y(1.6), gw - 4, 6, "#0a0a0c"); rect(c, gx + 2, Y(1.6), gw - 4, 1, "#3a3d44"); rect(c, gx + 2, Y(1.52), gw - 4, 2, H(PREP.steel));
      c.fillStyle = "rgba(220,236,246,0.2)"; c.beginPath(); c.moveTo(gx + 8, Y(1.47)); c.lineTo(gx + 20, Y(1.66)); c.lineTo(gx + 28, Y(1.66)); c.lineTo(gx + 16, Y(1.47)); c.fill();
      const sx = Math.round(ww / 2 - 0.5 * 64);
      rect(c, sx - 2, Y(mouth + 0.06), 68, Y(mouth - 0.01) - Y(mouth + 0.06), H(PREP.ink)); rect(c, sx, Y(mouth + 0.04), 64, 2, "#050506");
      // the lower half: two doors, a dial of lines per minute, louvres, pipes
      rect(c, 8, Y(1.2), ww / 2 - 12, Y(0.2) - Y(1.2), H(PREP.enamelDark)); rect(c, ww / 2 + 4, Y(1.2), ww / 2 - 12, Y(0.2) - Y(1.2), H(PREP.enamelDark));
      rect(c, 9, Y(1.2) + 1, ww / 2 - 14, 1, H(PREP.enamelLite)); rect(c, ww / 2 + 5, Y(1.2) + 1, ww / 2 - 14, 1, H(PREP.enamelLite));
      rect(c, ww / 2 - 8, Y(0.75), 3, 10, H(PREP.brass)); rect(c, ww / 2 + 6, Y(0.75), 3, 10, H(PREP.brass));
      gauge(c, 26, Y(1.0), 9, 0.9); gauge(c, ww - 26, Y(1.0), 9, 0.2);
      louvres(c, 16, Y(0.55), ww / 2 - 30, 4); louvres(c, ww / 2 + 14, Y(0.55), ww / 2 - 30, 4);
      pipeLine(c, [[4, Y(1.3)], [ww - 8, Y(1.3)]]);
    });
    // the lip under the slot
    A.box(c0 - 0.52, mouth - 0.04, Y1, c0 + 0.52, mouth - 0.01, Y1 + 0.12, { all: col(PREP.brassDark, PREP.brass), top: col(PREP.brass) });
    // the carriage hood behind the cards, its platen knobs, a ribbon spool
    A.box(x0 + 0.08, 2.0, Y0 + 0.08, x1 - 0.08, 2.2, Y1 - 0.12, { all: col(PREP.enamelDark, PREP.enamel), top: col(shade3(PREP.enamel, 0.8)) });
    for (const [xa, xb] of [[x1 - 0.08, x1 + 0.02], [x0 + 0.08, x0 - 0.02]]) pipe(A, [xa, 2.12, Y0 + 0.45], [xb, 2.12, Y0 + 0.45], 0.07, 8, PREP.rubber, { cap: 0x2a2a2e });
    A.cyl(c0 + s * 0.6, 2.2, 2.28, Y0 + 0.3, 0.09, 8, col(PREP.ink), col(0x3a3d44));
    for (const k of L.cards.printer) cardUp(k, PREP.lampAmber);
    w.spec.ao.push([x0 - 0.1, Y0 - 0.1, x1 + 0.1, Y1 + 0.2, 1.6]);
    w.shaders.push([x0, Y0, x1, Y1, 2.2]);
  }

  // ---- THE CELEBRATION PROGRAMMER: an upright pianola: knee board and pedals, the keyboard, the roll window, the card on top.
  {
    const m = M.programmer, x0 = m.x0, x1 = m.x1, c0 = cx("programmer"), F = L.programmer.face, roll = L.programmer.roll, D = PREP_DIM.programmer;
    plinth(m);
    body(x0, x1, 0.1, 0.78, Y0, Y1 - 0.12, (c, ww, hh) => { enamel(c, ww, hh); rect(c, 10, 8, ww - 20, hh - 18, H(PREP.enamelDark)); rect(c, 12, 10, ww - 24, hh - 22, H(PREP.enamel)); gauge(c, ww / 2, hh / 2 - 2, 8, 0.6); });
    for (const dx of [-0.2, 0.2]) A.box(c0 + dx - 0.07, 0.1, Y1 - 0.12, c0 + dx + 0.07, 0.15, Y1 + 0.12, { all: col(PREP.brassDark, PREP.brass), top: col(PREP.brass) });
    // the keyboard: a shelf with the keys painted on its top
    A.box(x0, 0.78, Y0, x1, 0.9, Y1 + 0.04, {
      all: col(PREP.enamelDark, PREP.enamel),
      top: paint2(x1 - x0, Y1 + 0.04 - Y0, (c, ww, hh) => {
        rect(c, 0, 0, ww, hh, H(PREP.enamelDark)); const ky = hh - 18;
        rect(c, 4, ky, ww - 8, 14, "#f1ece0"); for (let x = 4; x < ww - 4; x += 4) rect(c, x, ky, 1, 14, "#9a968a");
        for (let x = 6, i = 0; x < ww - 6; x += 4, i++) if (![2, 6].includes(i % 7)) rect(c, x + 1, ky, 3, 8, "#15171a");
        rect(c, 4, ky - 2, ww - 8, 2, H(PREP.brass));
      }),
    });
    body(x0, x1, 0.9, 2.0, Y0, F, (c, ww, hh) => {
      enamel(c, ww, hh);
      const Y = (z: number) => Math.round(hh - (z - 0.9) * 64);
      // the roll window: a brass frame round the dark where the roll turns (the roll is the view's), spools either side
      const rw = Math.round(D.rollW * 64) + 6, rx = Math.round(ww / 2 - rw / 2);
      rect(c, rx - 3, Y(roll + D.rollH / 2 + 0.04), rw + 6, Y(roll - D.rollH / 2 - 0.04) - Y(roll + D.rollH / 2 + 0.04), H(PREP.brassDark));
      rect(c, rx - 1, Y(roll + D.rollH / 2 + 0.02), rw + 2, Y(roll - D.rollH / 2 - 0.02) - Y(roll + D.rollH / 2 + 0.02), H(PREP.brass));
      rect(c, rx + 1, Y(roll + D.rollH / 2), rw - 2, Y(roll - D.rollH / 2) - Y(roll + D.rollH / 2), "#0e1210");
      rect(c, rx + 1, Y(roll - D.rollH / 2) - 4, rw - 2, 3, "#2a2a22"); // the tracker bar
      // the name, two lines under the cornice
      label(c, 6, Y(1.98), ww - 12, Y(1.7) - Y(1.98), ["THE CELEBRATION", "PROGRAMMER"], 8);
      // the lower panel: tempo lever, two gauges
      gauge(c, 16, Y(1.05), 7, 0.2); gauge(c, ww - 16, Y(1.05), 7, 0.95); rect(c, ww / 2 - 18, Y(1.08), 36, 3, H(PREP.brassDark)); rect(c, ww / 2 + 6, Y(1.12), 3, 8, H(PREP.brass));
    });
    for (const dx of [-1, 1]) disc(A, [c0 + dx * (D.rollW / 2 + 0.06), roll, F + 0.03], SOUTH, 0.05, 0.03, PREP.brassDark, PREP.brass, 8);
    // a cornice, and the bellows pipe looping off its side
    A.box(x0 - 0.03, 2.0, Y0 - 0.03, x1 + 0.03, 2.05, F + 0.04, { all: col(PREP.brassDark, PREP.brass), top: col(shade3(PREP.enamel, 0.8)) });
    { const px = s > 0 ? x1 + 0.02 : x0 - 0.02; pipe(A, [px, 0.5, Y0 + 0.5], [px, 1.85, Y0 + 0.5], 0.035, 6, PREP.copper); pipe(A, [px, 1.85, Y0 + 0.5], [px - s * 0.2, 1.85, Y0 + 0.5], 0.035, 6, PREP.copper); }
    for (const k of L.cards.programmer) cardUp(k, PREP.lampGreen);
    w.spec.ao.push([x0 - 0.1, Y0 - 0.1, x1 + 0.1, Y1 + 0.2, 1.5]);
    w.shaders.push([x0, Y0, x1, Y1, 2.0]);
  }

  // ---- THE TEAM TALK GRAMOPHONE: a sideboard, a back board with the name, a platter on a pedestal, the horn, five records racked
  // along the front with a card over each.
  {
    const m = M.gramophone, x0 = m.x0, x1 = m.x1, G = L.gram, top = 0.85;
    plinth(m);
    body(x0, x1, 0.1, top, Y0, Y1, (c, ww, hh) => {
      enamel(c, ww, hh);
      // a fretwork grille under each record
      for (const wd of m.windows) {
        const x = Math.round((wd.x - x0) * 64);
        rect(c, x - 14, 10, 28, 24, H(PREP.brassDark)); rect(c, x - 12, 12, 24, 20, "#0e1210");
        for (let k = 0; k < 4; k++) rect(c, x - 11, 14 + k * 5, 22, 2, H(PREP.brass));
      }
      louvres(c, 8, hh - 12, ww - 16, 1);
    });
    // The back board, full width: the name along its top, pipes and a volume dial set to the end below.
    body(x0 + 0.04, x1 - 0.04, top, 2.4, Y0, Y0 + 0.08, (c, ww, hh) => {
      enamel(c, ww, hh);
      const Y = (z: number) => Math.round(hh - (z - top) * 64);
      label(c, 4, Y(2.38), ww - 8, Y(2.08) - Y(2.38), [MACHINE_NAME.gramophone], 12);
      pipeLine(c, [[8, Y(1.3)], [ww - 10, Y(1.3)]]); pipeLine(c, [[ww - 10, Y(1.3)], [ww - 10, Y(0.95)]]);
      gauge(c, 22, Y(1.62), 10, 1); gauge(c, ww - 22, Y(1.62), 10, 0.15);
    });
    // The platter on its pedestal in the middle (felt in a brass rim: the record on it is the view's), a crank, the tone arm.
    const px = G.px, py = G.py;
    A.box(px - 0.24, top, py - 0.22, px + 0.24, G.pedTop, py + 0.22, { all: col(PREP.enamelDark, PREP.enamel), top: col(PREP.enamelDark) });
    A.box(px - 0.26, G.pedTop - 0.04, py - 0.24, px + 0.26, G.pedTop, py + 0.24, col(PREP.brassDark, PREP.brass));
    A.cyl(px, G.pedTop, G.top, py, PREP_DIM.gramophone.platterR, 16, col(PREP.brassDark, PREP.brass), col(PREP.felt));
    A.cyl(px, G.top, G.top + 0.03, py, 0.02, 6, col(PREP.steel), col(PREP.steel));
    rod(A, [px - s * 0.24, 1.25, py], [px - s * 0.4, 1.25, py], 0.04, PREP.steel); rod(A, [px - s * 0.4, 1.25, py], [px - s * 0.4, 1.38, py + 0.08], 0.04, PREP.steel);
    A.box(px - s * 0.4 - 0.03, 1.36, py + 0.06, px - s * 0.4 + 0.03, 1.4, py + 0.16, col(PREP.ink));
    const ax = px + s * 0.38, ay = py - 0.1;
    A.cyl(ax, G.pedTop, G.top + 0.12, ay, 0.045, 8, col(PREP.brassDark, PREP.brass), col(PREP.brass));
    rod(A, [ax, G.top + 0.1, ay], [px + s * 0.14, G.top + 0.07, py + 0.1], 0.035, PREP.brass);
    A.box(px + s * 0.14 - 0.035, G.top + 0.02, py + 0.06, px + s * 0.14 + 0.035, G.top + 0.08, py + 0.14, col(PREP.brassDark));
    // The horn: the neck up from the arm's pivot, back through the board, up behind it to the middle, and the bell over
    // the board's top, opening up and towards you.
    const hy = Y0 - 0.12, nz = G.top + 0.12, throat: V3 = [px, 2.44, hy], mouth: V3 = [px + s * 0.04, 3.0, Y0 + 0.16];
    A.box(ax - 0.06, nz - 0.05, ay - 0.06, ax + 0.06, nz + 0.06, ay + 0.06, col(PREP.brassDark, PREP.brass));
    pipe(A, [ax, nz, ay], [ax, nz, hy], 0.05, 8, PREP.brass);
    pipe(A, [ax, nz, hy], throat, 0.055, 8, PREP.brass, { r1: 0.065 });
    const rM = a.paint(48, 48, (c, ww) => mouthRings(c, ww));
    pipe(A, throat, mouth, 0.065, 16, PREP.brassDark, { r1: 0.36, c2: PREP.brassLite });
    { const d = new THREE.Vector3(mouth[0] - throat[0], mouth[1] - throat[1], mouth[2] - throat[2]).normalize(); disc(A, [mouth[0] + d.x * 0.01, mouth[1] + d.y * 0.01, mouth[2] + d.z * 0.01], [d.x, d.y, d.z], 0.38, 0.02, PREP.brassLite, { r: rM }, 16); }
    // The record rack along the front: a brass rail, a divider either side of each record, the records (faces painted).
    A.box(x0 + 0.08, top, G.recY - 0.07, x1 - 0.08, top + 0.05, G.recY + 0.07, { all: col(PREP.brassDark, PREP.brass), top: col(PREP.brass) });
    const labs = [0xc8102e, 0x1b4fd8, 0xf2c81e, 0x15171a, 0x2f7a3a];
    m.windows.forEach((wd, i) => {
      const rf = a.paint(28, 28, (c, ww, hh) => recordFace(c, ww, hh, labs[i % labs.length]));
      disc(A, [wd.x, G.recH, G.recY + 0.01], SOUTH, PREP_DIM.gramophone.recordR, 0.02, 0x0c0c0e, { r: rf }, 16);
      for (const dx of [-0.25, 0.25]) rod(A, [wd.x + dx, top, G.recY], [wd.x + dx, top + 0.3, G.recY], 0.03, PREP.brassDark);
    });
    // The cards, each on a stalk up from behind its record.
    for (const k of L.cards.gramophone) { rod(A, [k.x, G.recH, k.face - 0.04], [k.x, k.z0, k.face - 0.04], 0.03, PREP.brassDark); cardUp(k, PREP.lampAmber); }
    w.spec.ao.push([x0 - 0.1, Y0 - 0.1, x1 + 0.1, Y1 + 0.2, 1.2]);
    w.shaders.push([x0, Y0, x1, Y1, 1.5]);
  }

  // ---- THE VAR TELEX, on its own south of the row: a desk on four legs with a back and a drawer pedestal, the keyboard,
  // the hood with the name, the card on the hood, the ink pad, an in-tray of complaints, and its own pipe to the mast.
  {
    const m = M.telex, x0 = m.x0, x1 = m.x1, c0 = cx("telex"), T = L.telex, TY0 = T.TY0, TY1 = T.TY1, desk = 0.78, hoodF = T.hoodF;
    // the desk: top, legs with brass feet, a back panel, a pedestal of drawers at the near end
    A.box(x0, desk - 0.06, TY0, x1, desk, TY1, { all: col(PREP.brassDark, PREP.brass), top: col(PREP.enamelDark), bot: col(PREP.iron) });
    for (const lx of [x0 + 0.03, x1 - 0.09]) for (const ly of [TY0 + 0.03, TY1 - 0.09]) {
      A.box(lx, 0.04, ly, lx + 0.06, desk - 0.06, ly + 0.06, col(PREP.iron, 0x4a505a));
      A.box(lx - 0.015, 0, ly - 0.015, lx + 0.075, 0.04, ly + 0.075, col(PREP.brassDark, PREP.brass));
    }
    A.box(x0 + 0.09, 0.2, TY0 + 0.03, x1 - 0.09, desk - 0.06, TY0 + 0.06, { all: col(PREP.enamelDark, PREP.enamel), s: col(PREP.enamelDark, PREP.enamel) });
    { const px0 = s > 0 ? x0 + 0.09 : x1 - 0.5, px1 = px0 + 0.41;
      body(px0, px1, 0.06, desk - 0.06, TY0 + 0.06, TY1 - 0.06, (c, ww, hh) => { enamel(c, ww, hh); for (let k = 0; k < 3; k++) { const y = 5 + k * Math.floor((hh - 8) / 3); rect(c, 4, y, ww - 8, Math.floor((hh - 8) / 3) - 3, H(PREP.enamelDark)); rect(c, ww / 2 - 4, y + 4, 8, 2, H(PREP.brass)); } }); }
    const kx = c0 - s * 0.1;
    A.box(kx - 0.28, desk, TY1 - 0.3, kx + 0.28, desk + 0.06, TY1 - 0.05, {
      all: col(PREP.enamelDark, PREP.enamel),
      top: paint2(0.56, 0.25, (c, ww, hh) => { rect(c, 0, 0, ww, hh, H(PREP.iron)); for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const x = 3 + i * 4 + (j % 2) * 2, y = 1 + j * 4; rect(c, x, y, 3, 3, "#e8e0c8"); rect(c, x, y + 2, 3, 1, "#8a8678"); } }),
    });
    body(x0 + 0.03, x1 - 0.03, desk, 1.5, TY0 + 0.02, hoodF, (c, ww, hh) => {
      enamel(c, ww, hh, PREP.enamel);
      const Y = (z: number) => Math.round(hh - (z - desk) * 64);
      label(c, 4, Y(1.48), ww - 8, Y(1.25) - Y(1.48), [MACHINE_NAME.telex], 10);
      rect(c, 10, Y(1.2), ww - 20, Y(1.0) - Y(1.2), H(PREP.brassDark)); rect(c, 12, Y(1.18), ww - 24, Y(1.02) - Y(1.18), "#0e1210"); rect(c, 12, Y(1.1), ww - 24, 5, "#0a0a0c");
      gauge(c, 14, Y(0.88), 6, 0.95); rect(c, 28, Y(0.92), ww - 40, 2, H(PREP.brassDark));
    });
    for (const k of L.cards.telex) { for (const dx of [-0.26, 0.26]) rod(A, [k.x + dx, 1.5, k.face - 0.02], [k.x + dx, k.z0, k.face - 0.02], 0.03, PREP.brassDark); cardUp(k, PREP.lampRed); }
    // The ink pad (the stamp that comes down on it is the view's).
    A.box(T.padX - 0.1, 1.5, T.padY - 0.07, T.padX + 0.1, T.padTop, T.padY + 0.07, { all: col(PREP.ink, 0x2a2d33), top: col(0x4a2a6a) });
    // The in-tray on the desk, with the complaints in it.
    { const ix = s > 0 ? x1 - 0.17 : x0 + 0.17, ya = TY1 - 0.32, yb = TY1 - 0.06;
      A.box(ix - 0.14, desk, ya, ix + 0.14, desk + 0.02, yb, col(PREP.steel));
      for (const dx of [-0.14, 0.14]) A.box(ix + dx - 0.01, desk, ya, ix + dx + 0.01, desk + 0.08, yb, col(PREP.steel));
      A.box(ix - 0.12, desk + 0.02, ya + 0.02, ix + 0.12, desk + 0.07, yb - 0.02, { all: col(0xd8d4c8), top: col(PREP.paper) });
      A.box(ix - 0.1, desk + 0.07, ya + 0.04, ix + 0.11, desk + 0.075, yb - 0.04, col(0xe8e0d0)); }
    // Its pipe to the mast: copper, an elbow at each turn, hung from the gantry board where it runs under it.
    { const P = T.pipe.map(b);
      for (let i = 0; i < P.length - 1; i++) pipe(A, P[i], P[i + 1], 0.04, 6, PREP.copper);
      for (const e of P.slice(1)) A.box(e[0] - 0.06, e[1] - 0.06, e[2] - 0.06, e[0] + 0.06, e[1] + 0.06, e[2] + 0.06, col(PREP.brassDark, PREP.brass));
      const g = sp.gantry, [ha, hb] = [P[2][0], P[3][0]];
      for (let k = 1; k <= 3; k++) { const hx = ha + ((hb - ha) * k) / 4; rod(A, [hx, P[2][1] + 0.04, P[2][2]], [hx, g.z0, P[2][2]], 0.025, PREP.iron); } }
    w.spec.ao.push([x0 - 0.1, TY0 - 0.1, x1 + 0.1, TY1 + 0.15, 1]);
    w.shaders.push([x0, TY0, x1, TY1, 1.5]);
  }

  // ---- The gantry: a post at each back corner, the board between them (the mast holds its middle), bulbs along the top.
  {
    const g = sp.gantry, gy = g.y, gw = g.x1 - g.x0;
    for (const x of [g.x0, g.x1]) {
      A.box(x - 0.07, 0, gy - 0.07, x + 0.07, g.z1 + 0.1, gy + 0.07, { all: col(PREP.iron, 0x4a505a), top: col(PREP.iron) });
      A.box(x - 0.12, 0, gy - 0.12, x + 0.12, 0.12, gy + 0.12, { all: col(PREP.iron, 0x3a3f46), top: col(0x3a3f46) });
    }
    A.box(g.x0, g.z0, gy - 0.1, g.x1, g.z1, gy + 0.15, { all: col(PREP.enamelDark, PREP.enamel), s: paint2(gw, g.z1 - g.z0, gantryBoard), top: col(PREP.brassDark) });
    for (const q of L.gantryLamps) { A.box(q[0] - 0.02, g.z1, q[1] - 0.06, q[0] + 0.02, q[2] - 0.05, q[1] - 0.02, col(PREP.brassDark)); lamp(A, q, PREP.lampAmber); }
    w.spec.ao.push([g.x0 - 0.15, gy - 0.15, g.x0 + 0.15, gy + 0.15, 1]); w.spec.ao.push([g.x1 - 0.15, gy - 0.15, g.x1 + 0.15, gy + 0.15, 1]);
  }

  // ---- The dial: a post on a foot, the wheel tilted back on a yoke, its painted face, a boss for the needle, WHO GETS IT over it.
  {
    const d = sp.dial, D = PREP_DIM.dial, t = D.tilt;
    A.box(d.x - 0.2, 0, d.y - 0.2, d.x + 0.2, 0.08, d.y + 0.2, { all: col(PREP.iron, 0x3a3f46), top: col(0x3a3f46) });
    const postTop = DIAL_H - 0.5;
    A.cyl(d.x, 0.08, postTop, d.y, 0.08, 8, col(PREP.enamelDark, PREP.enamel), col(PREP.brass));
    A.cyl(d.x, 0.08, 0.3, d.y, 0.12, 8, col(PREP.brassDark, PREP.brass), col(PREP.brass), 0.09);
    // the wheel: a matrix whose x is east, y out of the face, z down the face, so the painted face reads the right way up
    const X = new THREE.Vector3(1, 0, 0), N = new THREE.Vector3(0, Math.sin(t), Math.cos(t)), Dn = new THREE.Vector3(0, -Math.cos(t), Math.sin(t));
    const mm = new THREE.Matrix4().makeBasis(X, N, Dn).setPosition(d.x, DIAL_H, d.y);
    const face = a.paintM(D.r * 2, D.r * 2, (c, ww, hh) => dialFace(c, ww, hh, opp), 4);
    A.xf(mm); A.cyl(0, -0.07, 0, 0, D.r, 24, col(PREP.brassDark, PREP.brass), { r: face }); A.cyl(0, -0.1, -0.07, 0, D.r - 0.06, 12, col(PREP.iron)); A.cyl(0, 0, D.hubLift, 0, 0.05, 8, col(PREP.brassDark, PREP.brass), col(PREP.brassLite)); A.end();
    // the yoke from the post's head to the wheel's back
    const back = (u: number, v: number, o: number): V3 => [d.x + u, DIAL_H + N.y * o + Dn.y * v, d.y + N.z * o + Dn.z * v];
    rod(A, [d.x, postTop, d.y], back(0, 0, -0.1), 0.09, PREP.iron);
    // WHO GETS IT on two stalks from the wheel's top edge
    const tp = back(0, -D.r, -0.04), sz = 0.32, swd = 0.96;
    for (const dx of [-0.3, 0.3]) rod(A, [tp[0] + dx, tp[1], tp[2]], [tp[0] + dx, tp[1] + 0.12, tp[2]], 0.03, PREP.brassDark);
    A.box(tp[0] - swd / 2, tp[1] + 0.1, tp[2] - 0.03, tp[0] + swd / 2, tp[1] + 0.1 + sz, tp[2] + 0.01, { all: col(PREP.brassDark, PREP.brass), s: paint2(swd, sz, (c, ww, hh) => label(c, 0, 0, ww, hh, ["WHO GETS IT"], 12)), top: col(PREP.brass) });
    w.spec.ao.push([d.x - 0.3, d.y - 0.3, d.x + 0.3, d.y + 0.3, 1]);
    w.shaders.push([d.x - 0.15, d.y - 0.15, d.x + 0.15, d.y + 0.15, 1.5]);
  }

  // ---- The manifold behind the row: a copper pipe out of each machine's back into a brass box at the mast's foot.
  {
    const r0 = sp.run[0], mx0 = r0[0], my = r0[1], hy = 0.45;
    A.box(mx0 - 0.16, 0, my - 0.16, mx0 + 0.16, TUBE_FOOT, my + 0.16, { all: col(PREP.brassDark, PREP.brass), top: col(PREP.brass) });
    const xs = sp.machines.filter((m) => m.y0 === Y0).map((m) => (m.x0 + m.x1) / 2), xa = Math.min(...xs), xb = Math.max(...xs);
    pipe(A, [xa, hy, Y0 - 0.1], [xb, hy, Y0 - 0.1], 0.04, 6, PREP.copper);
    for (const x of xs) pipe(A, [x, hy, Y0 + 0.01], [x, hy, Y0 - 0.1], 0.04, 6, PREP.copper);
    pipe(A, [mx0, hy, Y0 - 0.1], [mx0, hy, my + 0.16], 0.05, 6, PREP.copper);
  }
  w.finish(p, false);

  // ---- The tube (one part, no shadow): the lattice mast, the tube up it, then over the plaza on stilts into the outer wall.
  {
    const q = w.part("prepcentre-tube"), T = q.A, run = sp.run, R = PREP_DIM.tubeR;
    const [mx0, my] = [run[0][0], run[0][1]], top = run[0][2] + 0.15, hw = 0.15;
    for (const [dx, dy] of [[-hw, -hw], [hw, -hw], [-hw, hw], [hw, hw]]) T.box(mx0 + dx - 0.025, 0, my + dy - 0.025, mx0 + dx + 0.025, top, my + dy + 0.025, col(PREP.iron, 0x4a505a));
    for (let z = 0.6; z < top - 0.4; z += 0.9) {
      for (const dy of [-hw, hw]) { rod(T, [mx0 - hw, z, my + dy], [mx0 + hw, z + 0.9, my + dy], 0.03, PREP.iron); rod(T, [mx0 - hw, z, my + dy], [mx0 + hw, z, my + dy], 0.03, PREP.iron); }
      for (const dx of [-hw, hw]) rod(T, [mx0 + dx, z, my - hw], [mx0 + dx, z + 0.9, my + hw], 0.03, PREP.iron);
    }
    // The tube: a bundle (the capsules' brass tube, a thinner brass one and a copper one either side of it), a clamp
    // round the three every couple of metres, a fat box at each turn.
    const pts: V3[] = [[mx0, TUBE_FOOT, my], ...run.map((r) => b(r))], off = 0.11;
    for (let i = 0; i < pts.length - 1; i++) {
      const pa = pts[i], pb = pts[i + 1], len = Math.hypot(pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]);
      const d = new THREE.Vector3(pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]).normalize();
      const sd = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3().crossVectors(d, Yv).normalize();
      const sh = (p: V3, k: number): V3 => [p[0] + sd.x * off * k, p[1] + sd.y * off * k, p[2] + sd.z * off * k];
      pipe(T, pa, pb, R, 8, PREP.brass, { c2: PREP.brassLite });
      pipe(T, sh(pa, -1), sh(pb, -1), 0.035, 6, PREP.brassDark, { c2: PREP.brass });
      pipe(T, sh(pa, 1), sh(pb, 1), 0.035, 6, PREP.copper);
      const n = Math.max(1, Math.round(len / 2));
      for (let k = 1; k < n; k++) { const f = k / n, c: V3 = [pa[0] + (pb[0] - pa[0]) * f, pa[1] + (pb[1] - pa[1]) * f, pa[2] + (pb[2] - pa[2]) * f], e: V3 = [c[0] + d.x * 0.07, c[1] + d.y * 0.07, c[2] + d.z * 0.07]; pipe(T, c, e, off + 0.06, 6, PREP.iron, { c2: 0x4a505a }); }
    }
    for (const e of pts.slice(1, -1)) { const h = off + 0.07; T.box(e[0] - h, e[1] - h, e[2] - h, e[0] + h, e[1] + h, e[2] + h, { all: col(PREP.brassDark, PREP.brass), bot: col(PREP.brassDark) }); }
    // where it goes into the ground's front wall (at y 45): a flange on the wall
    { const e = pts[pts.length - 1], f = pts[pts.length - 2], k = Math.max(0, Math.min(1, (f[2] - WALL_Y) / (f[2] - e[2] || 1))), at: V3 = [f[0] + (e[0] - f[0]) * k, f[1] + (e[1] - f[1]) * k, WALL_Y + 0.03];
      disc(T, at, [0, 0, 1], R + 0.1, 0.03, PREP.brassDark, PREP.brass, 10);
      for (const dx of [-1, 1]) T.box(at[0] + dx * 0.16 - 0.03, at[1] - 0.03, WALL_Y, at[0] + dx * 0.16 + 0.03, at[1] + 0.03, WALL_Y + 0.05, col(PREP.brassDark)); }
    // Stilts: an A-frame across the run at each corner and between, the feet on the plaza.
    const legs = (x: number, y: number, z: number, ux: number, uy: number) => {
      const nx = -uy, ny = ux, sp2 = 0.7;
      rod(T, [x - nx * sp2, 0, y - ny * sp2], [x, z - R, y], 0.08, PREP.iron); rod(T, [x + nx * sp2, 0, y + ny * sp2], [x, z - R, y], 0.08, PREP.iron);
      rod(T, [x - nx * sp2 * 0.5, z * 0.5, y - ny * sp2 * 0.5], [x + nx * sp2 * 0.5, z * 0.5, y + ny * sp2 * 0.5], 0.05, PREP.iron);
      for (const k of [-1, 1]) T.box(x + k * nx * sp2 - 0.1, 0, y + k * ny * sp2 - 0.1, x + k * nx * sp2 + 0.1, 0.06, y + k * ny * sp2 + 0.1, col(PREP.iron, 0x3a3f46));
    };
    const along = (i: number, f: number) => { const ra = run[i], rb = run[i + 1], dx = rb[0] - ra[0], dy = rb[1] - ra[1], l = Math.hypot(dx, dy) || 1; legs(ra[0] + dx * f, ra[1] + dy * f, ra[2] + (rb[2] - ra[2]) * f, dx / l, dy / l); };
    along(0, 0.5); along(0, 1); along(1, 0.33); along(1, 0.67); along(1, 1);
    w.finish(q, false, "always", false);
  }

  // ---- The outlets, one in each room (shown only inside the ground): a pipe down the wall from above, the brass bell, its flap, a wire basket under.
  {
    const q = w.part("prepcentre-rooms"), O = q.A, rMouth = a.paint(32, 32, (c, ww) => mouthRings(c, ww));
    for (const o of Object.values(outletsOf())) {
      const OD = PREP_DIM.outlet, [x, y, z] = o.at, wallY = y - OD.off;
      if (!x && !y) continue;
      pipe(O, [x, 3.0, wallY + 0.08], [x, z + 0.2, wallY + 0.08], 0.06, 8, PREP.brass, { c2: PREP.brassLite });
      for (const zz of [2.6, 1.95]) O.box(x - 0.1, zz, wallY, x + 0.1, zz + 0.05, wallY + 0.16, col(PREP.brassDark)); // wall brackets
      O.box(x - 0.09, z + 0.1, wallY + 0.0, x + 0.09, z + 0.28, wallY + 0.17, { all: col(PREP.brassDark, PREP.brass), top: col(PREP.brass) }); // the elbow
      pipe(O, [x, z, wallY + 0.08], [x, z, y], 0.08, 12, PREP.brass, { r1: OD.mouthR, c2: PREP.brassLite });
      disc(O, [x, z, y + 0.012], SOUTH, OD.mouthR + 0.03, 0.03, PREP.brassLite, { r: rMouth }, 14); // the rim, and the dark of the mouth
      // the flap: a brass plate hinged at the mouth's top, hanging shut (a capsule pushes it open: the view's)
      const fh = OD.flapH, fw = OD.flapW, hz = z + OD.hinge;
      O.quad([x - fw / 2, hz - fh, y + 0.07], [x + fw / 2, hz - fh, y + 0.07], [x + fw / 2, hz, y + 0.03], [x - fw / 2, hz, y + 0.03], col(PREP.brass, PREP.brassLite), { double: true });
      O.box(x - fw / 2 - 0.02, hz - 0.03, y + 0.02, x + fw / 2 + 0.02, hz + 0.02, y + 0.06, col(PREP.brassDark, PREP.brass)); // the hinge
      O.box(x - 0.04, hz - fh - 0.02, y + 0.07, x + 0.04, hz - fh + 0.03, y + 0.1, col(PREP.ink)); // its knob
      lamp(O, o.lamp, PREP.lampGreen);
      // the basket it drops into
      O.box(x - 0.22, 0, y - 0.25, x + 0.22, 0.04, y + 0.3, col(0x5a5e64));
      const net = { r: w.sw.net, c: 0xb8bcc2 };
      for (const [xa, ya, xb, yb] of [[x - 0.22, y + 0.3, x + 0.22, y + 0.3], [x + 0.22, y + 0.3, x + 0.22, y - 0.25], [x + 0.22, y - 0.25, x - 0.22, y - 0.25], [x - 0.22, y - 0.25, x - 0.22, y + 0.3]] as [number, number, number, number][]) {
        O.quad([xa, 0.04, ya], [xb, 0.04, yb], [xb, 0.32, yb], [xa, 0.32, ya], net, { double: true });
        rod(O, [xa, 0.32, ya], [xb, 0.32, yb], 0.025, PREP.steel);
      }
    }
    w.finish(q, false, "inside", false);
  }
}
