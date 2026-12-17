import Phaser from "phaser";
import { isMobile } from "../mobile/flag";
import { sheenOn } from "./sheen";

/**
 * Top-down rooms: a floor painted for the room (one picture the size of the room, in place of one small tile
 * repeated across it) and shading where the floor meets the walls. Looks only: nothing here blocks or hurts.
 *
 * The paintings (public/art/floors/fl_<dungeon>_<room>.png, drawn at half the room's size) are not in the art
 * manifest: each is fetched when its room (or the room before it) is entered, so the game's start-up holds no more
 * than before, and nothing about how a room starts changes. A room whose painting is missing or fails to load keeps
 * its tiled floor.
 */
const PAINTED = new Set<string>([
  "wildern:0",
  "wildern:1",
  "wildern:2",
  "wildern:3",
  "polson_towers:0",
  "polson_towers:1",
  "polson_towers:2",
  "polson_towers:3",
  "ministry:1",
  "ministry:2",
  "citadel:0",
  "citadel:4",
  "arena_brand:0",
  "arena_troll:0",
  "arena_lukemind:0",
  "arena_lukemind:1",
  "arena_lukemind:2",
  "arena_flatmate:0",
  "arena_rival:0",
  "pit_gauntlet:0",
  "pit_range:0",
]);

const keyOf = (dungeon: string, room: number) => `fl_${dungeon}_${room}`;
const has = (dungeon: string, room: number) => PAINTED.has(`${dungeon}:${room}`);

/**
 * Once a top-down room is built on its tiled floor: put the room's painting down in its place. If the painting is in
 * memory it goes down now; if not it is fetched and goes down when it arrives (the tiled floor shows until then).
 * The next room's painting is fetched ahead of time, so only a dungeon's first room can ever show the change.
 * `put` hands the caller the painting to swap in (at most once), and says whether it came late. Returns true if
 * the painting is still on its way.
 */
export function paintFloor(sc: Phaser.Scene, dungeon: string, room: number, w: number, h: number, put: (img: Phaser.GameObjects.Image, late: boolean) => void): boolean {
  const mine = has(dungeon, room) ? keyOf(dungeon, room) : null;
  const next = has(dungeon, room + 1) ? keyOf(dungeon, room + 1) : null;
  // a phone keeps this room's painting and the next one's, and lets the others go
  if (isMobile()) for (const k of sc.textures.getTextureKeys()) if (k.startsWith("fl_") && k !== mine && k !== next) sc.textures.remove(k);
  const lay = (late: boolean) => {
    if (!mine || !sc.textures.exists(mine)) return;
    sc.textures.get(mine).setFilter(Phaser.Textures.FilterMode.NEAREST);
    put(sc.add.image(0, 0, mine).setOrigin(0).setDisplaySize(w, h).setDepth(0).setData("paintedFloor", true), late);
  };
  const want = [mine, next].filter((k): k is string => !!k && !sc.textures.exists(k));
  const pending = !!mine && want.includes(mine);
  if (mine && !pending) lay(false);
  else if (mine) sc.load.once(`filecomplete-image-${mine}`, () => lay(true));
  for (const k of want) sc.load.image(k, `art/floors/${k}.png`);
  if (want.length) sc.load.start();
  return pending;
}

/**
 * Shade where the floor meets the walls: deepest under the back wall, lighter along the sides, a lit lip on the
 * walls nearest the camera. Bands of whole pixels, in steps, so it sits with the pixel art. Follows the
 * "Shadows & glow" setting.
 */
export function roomShade(sc: Phaser.Scene, w: number, h: number, back = 62, side = 24) {
  if (!sheenOn()) return null;
  const g = sc.add.graphics().setDepth(1.2);
  const band = (x: number, y: number, bw: number, bh: number, a: number) => g.fillStyle(0x000000, a).fillRect(x, y, bw, bh);
  // under the back wall
  let y = back;
  for (const [t, a] of [[8, 0.2], [10, 0.13], [14, 0.07], [18, 0.035]] as const) {
    band(side, y, w - side * 2, t, a);
    y += t;
  }
  // along the side walls
  let d = 0;
  for (const [t, a] of [[6, 0.16], [8, 0.09], [12, 0.045]] as const) {
    band(side + d, back, t, h - back - side, a);
    band(w - side - d - t, back, t, h - back - side, a);
    d += t;
  }
  // in front of the wall nearest the camera
  d = 0;
  for (const [t, a] of [[5, 0.12], [8, 0.06]] as const) {
    band(side, h - side - d - t, w - side * 2, t, a);
    d += t;
  }
  // the lit top edge of the near walls (their top faces catch the light)
  g.fillStyle(0xffffff, 0.14).fillRect(side - 2, h - side - 2, w - side * 2 + 4, 2);
  g.fillStyle(0xffffff, 0.1).fillRect(side - 2, back, 2, h - back - side);
  g.fillStyle(0xffffff, 0.1).fillRect(w - side, back, 2, h - back - side);
  return g;
}

/** A fluorescent tube in its fitting, seen from above (dressing/kit.ts hangs these over the room). */
export function tubeTex(sc: Phaser.Scene) {
  const key = "rf:tube";
  if (sc.textures.exists(key)) return key;
  const t = sc.textures.createCanvas(key, 78, 11);
  if (!t) return key;
  const g = t.getContext();
  // the fitting
  g.fillStyle = "#1b2230";
  g.fillRect(0, 1, 78, 9);
  g.fillStyle = "#4b5567";
  g.fillRect(1, 2, 76, 7);
  g.fillStyle = "#788396";
  g.fillRect(1, 2, 76, 1);
  // end caps
  g.fillStyle = "#2a3242";
  g.fillRect(1, 2, 5, 7);
  g.fillRect(72, 2, 5, 7);
  // the tube
  g.fillStyle = "#b9dcff";
  g.fillRect(6, 3, 66, 5);
  g.fillStyle = "#e9f5ff";
  g.fillRect(6, 4, 66, 3);
  g.fillStyle = "#ffffff";
  g.fillRect(8, 5, 62, 1);
  t.refresh();
  t.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return key;
}
