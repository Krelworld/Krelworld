// Where matches get fixed, in the 3D rooms (the sim's side is stadium/preparations.ts): the tactics board on each
// dressing room's back wall with its three formation cards in a tray, the tape player on its table with the five
// team talks racked along the front, a boot rack for each side in the kit room with the celebration programme
// clipped up beside it, and the VAR telex in the officials' room with a key for each side. Built once with the
// rooms (interiors.ts calls this). Everything that changes when he has pressed something (the card that is pinned
// up, the tape that is in and turning, the boots on their springs, the programme gone from its clip, the flag up
// over a telex key) is drawn over this by view/prepView.ts, from the sizes exported here.
//
// Heights are model metres, as everywhere in the miniature. x is east, y is south (the game's).
import { CARD, prepFixtures, type Fixture } from "../../stadium/preparations";
import * as art2 from "./art2";
import type { Kit } from "./interiors";
import { H, pixText, rect, tiny, type Ctx } from "./paint";

/** Colours, shared with the drawing over the top (and the 2D fallback). */
export const PR = {
  cork: 0xb08a5a, corkDark: 0x8a6a40, frame: 0x5a4630, paper: 0xf4f1ea, ink: 0x15171a, grass: 0x3f8a4a, pin: 0xd8281e,
  table: 0x8a8f96, deck: 0x2a2c30, deckLite: 0x565c64, steel: 0xb9bec4, lampOff: 0x16341a, lampOn: 0x7aff6a, lampRed: 0xff4a30,
  rack: 0x4a5058, shelf: 0x8a6a48, boot: 0x15171a, bootAlt: 0xe8e0d0, spring: 0xc9cdd2, telex: 0x5a6a5c, telexDark: 0x3e4a40,
};
/** A colour for each card and tape. */
export const KIND_COL: Record<string, number> = {
  attack: 0xc8281e, bus: 0x2f6ab0, keeper: 0xe0a020,
  polite: 0xe58fb8, team: 0x3a9a5a, me: 0xf2c81e, kill: 0xb01020, drill: 0x6a7a94,
};
/** The men on a formation card, on a pitch drawn left (their own goal) to right: [along, across], 0..1. */
export const FORMATION: Record<string, [number, number][]> = {
  attack: [[0.72, 0.15], [0.8, 0.35], [0.76, 0.55], [0.82, 0.78], [0.9, 0.25], [0.92, 0.5], [0.88, 0.7], [0.66, 0.42], [0.7, 0.85], [0.95, 0.88]],
  bus: [[0.06, 0.25], [0.06, 0.5], [0.06, 0.75], [0.12, 0.15], [0.12, 0.38], [0.12, 0.62], [0.12, 0.85], [0.18, 0.3], [0.18, 0.5], [0.18, 0.7]],
  keeper: [[0.8, 0.5], [0.83, 0.3], [0.9, 0.2], [0.97, 0.3], [0.99, 0.5], [0.97, 0.7], [0.9, 0.8], [0.83, 0.7], [0.86, 0.42], [0.86, 0.58]],
};
/** Sizes the drawing over the top needs (metres). */
export const PR_DIM = {
  /** The board: from `z0` to `z1` up the wall; the tray cards (`cardW` by `cardH`, bottoms at `trayZ`); the place a
   *  card is pinned, top middle (`pinW` by `pinH`, bottom at `pinZ`). */
  board: { z0: 1.0, z1: 2.5, cardW: 0.8, cardH: 0.56, trayZ: 1.08, pinW: 0.9, pinH: 0.62, pinZ: 1.8 },
  /** The tape table: tapes stand on its south edge (`tapeW` wide, `tapeH` high, their faces `tapeIn` in from the edge);
   *  the deck sits on its north side (`deckW` wide, `deckH` high, its face `deckIn` south of the table's north edge),
   *  its window `winZ` above the table top and `winW` by `winH`, a lamp at its top right corner. */
  tape: { tapeW: 0.36, tapeH: 0.24, tapeIn: 0.08, deckW: 1.3, deckH: 0.56, deckIn: 0.36, winZ: 0.24, winW: 0.44, winH: 0.2 },
  /** A boot rack: boots on the left `bootsW` of it (three pairs to a shelf; the top shelf, `topZ`, is drawn over the
   *  top so its boots can stand up on springs), the programme on the panel on its right (`cardW` by `cardH`, bottom at `cardZ`). */
  rack: { bootsW: 1.12, shelves: [0.45, 1.0], topZ: 1.55, cardW: 0.4, cardH: 0.5, cardZ: 1.38, plateZ: 2.02 },
  /** The telex: a cabinet `deskZ` high, the machine on it, and a back panel up to `panelZ` with a key plate for each
   *  side (`keyW` by `keyH`, bottom at `keyZ`), a lamp over each at `lampZ`, a flag on a stalk above that. */
  telex: { deskZ: 0.86, panelZ: 2.02, keyW: 0.62, keyH: 0.4, keyZ: 1.42, lampZ: 1.92, flagZ: 2.06 },
};
const col = (c: number, c2?: number) => ({ c, c2 });
const two = (t: string): string[] => {
  if (t.length <= 8 || !t.includes(" ")) return [t];
  const w = t.split(" "); let best = [t], bd = 1e9;
  for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(" "), b = w.slice(i).join(" "), dd = Math.abs(a.length - b.length); if (dd < bd) { bd = dd; best = [a, b]; } }
  return best;
};

/** A formation card, as it sits in the tray: its name on a coloured band over a little pitch with the men on it. */
export function formationCard(c: Ctx, x: number, y: number, w: number, h: number, kind: string) {
  rect(c, x, y, w, h, H(PR.ink)); rect(c, x + 1, y + 1, w - 2, h - 2, H(PR.paper));
  const lines = two(CARD[kind]), bandH = lines.length * 6 + 3;
  rect(c, x + 1, y + 1, w - 2, bandH, H(KIND_COL[kind]));
  lines.forEach((t, i) => tiny(c, t, Math.round(x + w / 2), y + 3 + i * 6, "#ffffff", 1, "center"));
  const px = x + 4, py = y + bandH + 3, pw = w - 8, ph = h - bandH - 6;
  rect(c, px, py, pw, ph, H(PR.grass)); rect(c, px + Math.floor(pw / 2), py, 1, ph, "rgba(255,255,255,0.6)");
  for (const [u, v] of FORMATION[kind]) rect(c, Math.round(px + u * (pw - 2)), Math.round(py + v * (ph - 2)), 2, 2, H(KIND_COL[kind] === 0xe0a020 ? PR.ink : 0xffffff));
}

export function buildPrepRooms(K: Kit): void {
  const v = K.w.host.venue, opp = art2Opp(v.opp);
  for (const f of prepFixtures()) {
    if (f.source === "board") board(K, f);
    else if (f.source === "tape") tape(K, f);
    else if (f.source === "rack") rack(K, f, f.team === 0 ? [0xf4f4f4, art2.BLUE] : opp, f.team === 0 ? "ENGLAND" : NAME[v.opp] ?? v.opp);
    else telex(K, f, opp, NAME[v.opp] ?? v.opp);
  }
}
const OPP: Record<string, [number, number]> = { POR: [0xa8222e, 0x1f6a3a], BRA: [0xf2d21e, 0x1f7a3a], ARG: [0x8ec8f0, 0xf4f4f4], GER: [0xf4f4f4, 0x15171a], FRA: [0x1b3a8a, 0xf4f4f4] };
const NAME: Record<string, string> = { POR: "PORTUGAL", BRA: "BRAZIL", ARG: "ARGENTINA", GER: "GERMANY", FRA: "FRANCE" };
const art2Opp = (code: string): [number, number] => OPP[code] ?? [0xa8222e, 0xf2c94c];

/** The tactics board: cork in a frame, TODAY'S SHAPE marked out at the top, three cards in the tray along its foot. */
function board(K: Kit, f: Fixture) {
  const B = PR_DIM.board, W = f.w, Hm = B.z1 - B.z0;
  const r = K.hd(W, Hm, (c, ww, h) => {
    const X = (dx: number) => Math.round((dx + W / 2) * 64), Y = (z: number) => Math.round(h - (z - B.z0) * 64);
    rect(c, 0, 0, ww, h, H(PR.frame)); rect(c, 3, 3, ww - 6, h - 6, H(PR.cork));
    for (let k = 0; k < 260; k++) rect(c, 3 + ((k * 37) % (ww - 6)), 3 + ((k * 53) % (h - 6)), 1, 1, H(k % 2 ? PR.corkDark : 0xc09a68));
    // Where the one for today goes: a chalked box with a pin hole, top middle.
    const px0 = X(-B.pinW / 2) - 2, py0 = Y(B.pinZ + B.pinH) - 2, pw = Math.round(B.pinW * 64) + 4, ph = Math.round(B.pinH * 64) + 4;
    c.strokeStyle = "rgba(244,241,234,0.75)"; c.setLineDash([4, 3]); c.strokeRect(px0 + 0.5, py0 + 0.5, pw - 1, ph - 1); c.setLineDash([]);
    pixText(c, "TODAY", X(-B.pinW / 2) - 6, py0 + 4, 6, "rgba(244,241,234,0.85)", { align: "right" });
    // The tray, and the three cards standing in it.
    rect(c, 6, Y(B.trayZ) - 1, ww - 12, 4, H(PR.frame)); rect(c, 6, Y(B.trayZ) - 1, ww - 12, 1, H(0x7a6040));
    f.slots.forEach((s) => formationCard(c, X(s.x - f.x - B.cardW / 2), Y(B.trayZ + B.cardH), Math.round(B.cardW * 64), Math.round(B.cardH * 64), s.kind));
  });
  K.onS(r, f.x, B.z0, W, Hm, f.y);
}

/** A cassette, face on: a coloured label over two reels. */
function cassette(c: Ctx, w: number, h: number, kind: string) {
  rect(c, 0, 0, w, h, H(PR.ink)); rect(c, 1, 1, w - 2, h - 2, H(0x3a3d44));
  rect(c, 2, 2, w - 4, Math.round(h * 0.5), H(KIND_COL[kind])); rect(c, 2, 2, w - 4, 1, "rgba(255,255,255,0.4)");
  tiny(c, CARD[kind].length > 6 ? CARD[kind].slice(0, 6) : CARD[kind], Math.round(w / 2), 3, kind === "me" || kind === "polite" ? "#15171a" : "#ffffff", 1, "center");
  for (const u of [0.3, 0.7]) { rect(c, Math.round(w * u) - 2, Math.round(h * 0.62), 4, 4, H(PR.paper)); rect(c, Math.round(w * u) - 1, Math.round(h * 0.62) + 1, 2, 2, H(PR.ink)); }
}

/** The tape player's table: the deck at the back, the five tapes stood along the front edge. */
function tape(K: Kit, f: Fixture) {
  const { w, A } = K, T = PR_DIM.tape, x0 = f.x - f.w / 2, x1 = f.x + f.w / 2, y0 = f.y0!, y1 = f.y1!, h = f.h!;
  K.table(x0, y0, x1, y1, h, { r: w.sw.formica }, K.pm(f.w, h, (c, ww, hh) => art2.counterFront(c, ww, hh, PR.table, 13)), col(0x6f757c, 0x8f959c));
  w.spec.ao.push([x0, y0, x1, y1, 0.8]);
  // The deck: two speakers, a window for the tape, a row of piano keys, a handle.
  const dz = y0 + T.deckIn, dx0 = f.x - T.deckW / 2, dx1 = f.x + T.deckW / 2;
  const face = K.hd(T.deckW, T.deckH, (c, ww, hh) => {
    rect(c, 0, 0, ww, hh, H(PR.ink)); rect(c, 1, 1, ww - 2, hh - 2, H(PR.deck));
    for (const u of [0.17, 0.83]) { const cx = Math.round(ww * u), cy = Math.round(hh * 0.5); c.fillStyle = H(PR.deckLite); c.beginPath(); c.arc(cx, cy, hh * 0.3, 0, 7); c.fill(); c.fillStyle = H(PR.ink); c.beginPath(); c.arc(cx, cy, hh * 0.22, 0, 7); c.fill(); c.fillStyle = H(0x45494f); c.beginPath(); c.arc(cx, cy, hh * 0.08, 0, 7); c.fill(); }
    const wx = Math.round(ww / 2 - T.winW * 32), wy = Math.round(hh - (T.winZ + T.winH) * 64), wwd = Math.round(T.winW * 64), wh = Math.round(T.winH * 64);
    rect(c, wx - 2, wy - 2, wwd + 4, wh + 4, H(PR.steel)); rect(c, wx, wy, wwd, wh, H(0x0c0d10));
    for (let k = 0; k < 5; k++) rect(c, wx + 2 + k * Math.floor((wwd - 2) / 5), hh - 11, Math.floor((wwd - 2) / 5) - 2, 7, H(k === 0 ? 0xb01020 : PR.steel));
    rect(c, 3, 3, ww - 6, 1, "rgba(255,255,255,0.25)");
  });
  A.box(dx0, h, dz - 0.28, dx1, h + T.deckH, dz, { all: col(PR.deck, PR.deckLite), s: face, top: col(0x3a3d44) });
  A.bar([dx0 + 0.2, h + T.deckH, dz - 0.14], [dx0 + 0.2, h + T.deckH + 0.12, dz - 0.14], 0.04, col(PR.steel)); A.bar([dx1 - 0.2, h + T.deckH, dz - 0.14], [dx1 - 0.2, h + T.deckH + 0.12, dz - 0.14], 0.04, col(PR.steel));
  A.bar([dx0 + 0.2, h + T.deckH + 0.12, dz - 0.14], [dx1 - 0.2, h + T.deckH + 0.12, dz - 0.14], 0.04, col(PR.steel));
  // The tapes: each stood in a little cradle on the front edge, label to the room.
  for (const s of f.slots) {
    const tz = y1 - T.tapeIn;
    A.box(s.x - T.tapeW / 2 - 0.03, h, tz - 0.1, s.x + T.tapeW / 2 + 0.03, h + 0.05, tz + 0.02, col(PR.deck, PR.deckLite));
    A.box(s.x - T.tapeW / 2, h + 0.04, tz - 0.07, s.x + T.tapeW / 2, h + 0.04 + T.tapeH, tz, { all: col(0x3a3d44), s: K.hd(T.tapeW, T.tapeH, (c, ww, hh) => cassette(c, ww, hh, s.kind)), top: col(0x565c64) });
  }
}

/** A boot rack: steel uprights, slatted shelves of boots (the top shelf is left for the drawing over it), the side's
 *  name over them, and a cork panel on the right for the celebration programme. */
function rack(K: Kit, f: Fixture, kit: [number, number], name: string) {
  const { w, A } = K, R = PR_DIM.rack, x0 = f.x - f.w / 2, x1 = f.x + f.w / 2, y0 = f.y0!, y1 = f.y1!, h = f.h!, bx1 = x0 + R.bootsW;
  const dark = kit[0] > 0xc0c0c0 && (kit[0] & 0xff) > 0xc0 ? kit[1] : kit[0], lite = dark === kit[0] ? kit[1] : kit[0];
  // The back, in the side's colour, and the uprights.
  A.box(x0, 0, y0, x1, h, y0 + 0.06, { all: col(PR.rack), s: col(dark), top: col(PR.rack) });
  for (const x of [x0, bx1, x1 - 0.06]) A.box(x, 0, y0, x + 0.06, h, y1, col(PR.rack, 0x6a7078));
  for (const z of [...R.shelves, R.topZ]) A.box(x0, z - 0.05, y0, bx1 + 0.06, z, y1, { all: col(0x5a4630, 0x7a5a3c), top: { r: w.sw.slats, uv: [0, 0, 0.3, 1] } });
  // Boots on the two lower shelves: three pairs each, black and white turn about.
  R.shelves.forEach((z, k) => { for (let i = 0; i < 3; i++) { const bx = x0 + 0.2 + i * 0.34, c = (i + k) % 2 ? PR.bootAlt : PR.boot; for (const d of [0, 0.13]) { A.box(bx + d, z, y1 - 0.34, bx + d + 0.1, z + 0.1, y1 - 0.04, col(c)); A.box(bx + d, z + 0.1, y1 - 0.34, bx + d + 0.1, z + 0.2, y1 - 0.22, col(c)); } } });
  // Whose they are.
  K.onS(K.hd(R.bootsW, 0.2, (c, ww, hh) => art2.plate(c, ww, hh, name, dark, lite)), (x0 + bx1) / 2 + 0.03, R.plateZ, R.bootsW, 0.2, y1 + 0.01);
  // The panel for the programme: cork, a bulldog clip.
  const cx = f.slots[1].x, pw = x1 - bx1 - 0.12;
  K.onS(K.hd(pw, 0.9, (c, ww, hh) => { rect(c, 0, 0, ww, hh, H(PR.frame)); rect(c, 2, 2, ww - 4, hh - 4, H(PR.cork)); for (let k = 0; k < 60; k++) rect(c, 2 + ((k * 29) % (ww - 4)), 2 + ((k * 47) % (hh - 4)), 1, 1, H(PR.corkDark)); rect(c, Math.round(ww / 2) - 5, 4, 10, 6, H(PR.steel)); rect(c, Math.round(ww / 2) - 3, 2, 6, 3, H(PR.ink)); }), cx, 1.15, pw, 0.9, y1 + 0.01);
  w.spec.ao.push([x0, y0, x1, y1, 1.4]);
}

/** The VAR telex: an enamel cabinet with the machine on it and a panel behind with a key plate and a lamp for each side. */
function telex(K: Kit, f: Fixture, opp: [number, number], oppName: string) {
  const { w, A } = K, T = PR_DIM.telex, x0 = f.x - f.w / 2, x1 = f.x + f.w / 2, y0 = f.y0!, y1 = f.y1!;
  K.table(x0, y0, x1, y1, T.deskZ, col(PR.telexDark, 0x56665a), K.pm(f.w, T.deskZ, (c, ww, hh) => art2.counterFront(c, ww, hh, PR.telex, 17)), col(PR.telexDark, PR.telex));
  // The machine: a hump with a keyboard sloping to the front, a roll of paper standing out of the top.
  A.box(f.x - 0.4, T.deskZ, y0 + 0.12, f.x + 0.4, T.deskZ + 0.26, y1 - 0.2, { all: col(PR.deck, PR.deckLite), top: col(0x3a3d44) });
  A.box(f.x - 0.36, T.deskZ, y1 - 0.2, f.x + 0.36, T.deskZ + 0.1, y1 - 0.04, { all: col(0x3a3d44), top: col(PR.steel) });
  A.box(f.x - 0.16, T.deskZ + 0.26, y0 + 0.2, f.x + 0.16, T.deskZ + 0.52, y0 + 0.24, col(PR.paper));
  // The panel behind: VAR over the top, a plate for each side's key.
  const pz0 = T.deskZ + 0.3, pH = T.panelZ - pz0;
  const cols: [number, number][] = [[0xf4f4f4, art2.BLUE], opp], names = ["ENGLAND", oppName];
  const r = K.hd(f.w, pH, (c, ww, hh) => {
    const Y = (z: number) => Math.round(hh - (z - pz0) * 64);
    rect(c, 0, 0, ww, hh, H(PR.ink)); rect(c, 2, 2, ww - 4, hh - 4, H(PR.telexDark));
    pixText(c, "VAR COMPLAINTS", Math.round(ww / 2), 5, 6, "#f2c81e", { align: "center", maxW: ww - 60 });
    f.slots.forEach((s, i) => {
      const kx = Math.round((s.x - x0 - T.keyW / 2) * 64), ky = Y(T.keyZ + T.keyH), kw = Math.round(T.keyW * 64), kh = Math.round(T.keyH * 64);
      rect(c, kx - 2, ky - 2, kw + 4, kh + 4, H(PR.ink)); rect(c, kx, ky, kw, kh, H(cols[i][0])); rect(c, kx, ky + kh - 5, kw, 5, H(cols[i][1]));
      pixText(c, names[i], kx + Math.round(kw / 2), ky + 6, 7, H(cols[i][0] > 0xc0c0c0 ? PR.ink : 0xffffff), { align: "center", maxW: kw - 4 });
      // The lamp's socket over it.
      const lx = Math.round((s.x - x0) * 64), ly = Y(T.lampZ);
      rect(c, lx - 5, ly - 5, 10, 10, H(PR.steel)); rect(c, lx - 3, ly - 3, 6, 6, H(0x4a1612));
    });
  });
  A.box(x0, pz0, y0 - 0.02, x1, T.panelZ, y0 + 0.06, { all: col(PR.telexDark), s: r, top: col(PR.telex) });
  for (const x of [x0 + 0.1, x1 - 0.1]) A.box(x - 0.03, T.deskZ, y0, x + 0.03, pz0, y0 + 0.06, col(PR.rack));
  w.spec.ao.push([x0, y0, x1, y1, 1.0]);
}
