import Phaser from "phaser";

/**
 * Drawn floors for the painted side-view rooms. A room with a backdrop `<key>` and a floor picture `sf_<key>` (a strip
 * drawn to match that backdrop: its deck along the top, what holds it up underneath) stands on that instead of the
 * flat dark band, and its platforms are cut from the same deck so they belong to the same building.
 *
 * The strip is drawn at the backdrop's own pixel size, so floor and painting read as one picture.
 */

/** Rows of the floor strip that are its deck: a platform is just the deck. */
const DECK_ROWS = 13;

type Room = { backdrop?: string };

/** The floor picture for this room, if it has one. */
export function sideFloorKey(sc: Phaser.Scene, r: Room): string | null {
  const k = `sf_${r.backdrop}`;
  return r.backdrop && sc.textures.exists(k) ? k : null;
}

/** Screen pixels per art pixel: the same as the backdrop the strip was drawn for (they are all 288 tall). */
const SCALE = 540 / 288;

/** A stretch of floor from x = a to b, its top at gy. */
export function sideFloor(sc: Phaser.Scene, key: string, a: number, b: number, gy: number, h: number) {
  const fl = sc.add.tileSprite(a, gy, b - a, h, key).setOrigin(0).setDepth(2);
  fl.setTileScale(SCALE);
  // (every stretch starts the strip from the room's left edge, so the pattern carries on across a pit)
  fl.tilePositionX = a / SCALE;
  // a lit lip, so you can see exactly where the feet go; and the dark under the deck deepens towards the bottom
  sc.add.rectangle(a, gy, b - a, 2, 0xffe9c4, 0.3).setOrigin(0).setDepth(3);
  sc.add.rectangle(a, gy + h * 0.45, b - a, h * 0.55, 0x000000, 0.28).setOrigin(0).setDepth(3);
  return fl;
}

/** The picture of a platform w wide cut from this floor (made once per floor and width). */
function platformTex(sc: Phaser.Scene, key: string, w: number) {
  w = Math.round(w);
  const dh = Math.round(DECK_ROWS * SCALE);
  const tk = `sp:${key}:${w}`;
  if (!sc.textures.exists(tk)) {
    const src = sc.textures.get(key).getSourceImage() as HTMLImageElement;
    const c = sc.textures.createCanvas(tk, w, dh + 6)!;
    const g = c.context;
    g.imageSmoothingEnabled = false;
    const tw = src.width * SCALE;
    for (let dx = 0; dx < w; dx += tw) g.drawImage(src, 0, 0, src.width, DECK_ROWS, dx, 0, tw, dh);
    // capped ends, a hard underside, and the shadow it throws on whatever is behind
    g.fillStyle = "rgba(8,4,6,0.85)";
    g.fillRect(0, 0, 2, dh);
    g.fillRect(w - 2, 0, 2, dh);
    g.fillRect(0, dh - 2, w, 2);
    g.clearRect(0, dh, w, 6);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = `rgba(0,0,0,${0.34 - i * 0.055})`;
      g.fillRect(4 + i, dh + i, w - 8 - i * 2, 1);
    }
    // a bright lip: against a busy painting, this is what says "you can stand on me"
    g.fillStyle = "rgba(255,226,160,0.8)";
    g.fillRect(2, 0, w - 4, 2);
    c.refresh();
  }
  return tk;
}

/**
 * A platform w wide, cut from the floor's deck, its top edge where a 14-deep platform centred on (x, y) has its own.
 * One picture (made once per width), so a moving platform can carry it about.
 */
export function sidePlatform(sc: Phaser.Scene, key: string, x: number, y: number, w: number) {
  const dh = Math.round(DECK_ROWS * SCALE);
  // (its top edge sits a pixel proud of the platform's, as the old gold line did)
  return sc.add
    .image(x, y, platformTex(sc, key, w))
    .setOrigin(0.5, 8 / (dh + 6))
    .setDepth(4)
    .setData("deckW", w);
}

/** The set has changed under a standing room (a boss rush): its floor and platforms change with it, where drawn. */
export function restyleDeck(sc: Phaser.Scene, pieces: Phaser.GameObjects.GameObject[], backdrop: string | undefined) {
  const key = sideFloorKey(sc, { backdrop });
  if (!key) return;
  for (const p of pieces) {
    if (!p.active) continue;
    if (p instanceof Phaser.GameObjects.TileSprite) p.setTexture(key);
    else if (p instanceof Phaser.GameObjects.Image) p.setTexture(platformTex(sc, key, p.getData("deckW") as number));
  }
}
