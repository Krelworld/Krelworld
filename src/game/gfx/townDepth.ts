import Phaser from "phaser";

/**
 * TOWN DEPTH: makes Krelford read as a place with height, without redrawing any of it.
 *
 *  - roads sit below the grass: a kerb along every edge (its top, its face on the far side, the shadow it throws on
 *    the tarmac), a dashed line down the middle of the long ones; the plaza is a raised slab
 *  - everything standing throws a shadow the same way (the sun's low in the west): buildings as blocks, street
 *    furniture and trees as sheared silhouettes
 *  - whatever is drawn in front of the lad (he's walked behind a building or a tree) goes see-through while he's there
 *  - a building with a turning sheet shows a little more of one side or the other as it crosses the screen
 *
 * Nothing here blocks, moves or owns anything in the town: it only adds flat drawings on the ground, and turns other
 * things' alpha down and back up.
 */

type Rect = [x: number, y: number, w: number, h: number];
type Pic = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;

export interface TownDepthOpts {
  /** Tarmac (lower than the ground around it). */
  roads: Rect[];
  /** The paved square (higher than the ground around it). */
  plaza: Rect;
  /** The buildings' pictures, by id. */
  buildings: Record<string, Phaser.GameObjects.Image>;
  /** The lad (or whoever is being walked about). */
  avatar: () => Phaser.GameObjects.Sprite | undefined;
}

// which way shadows fall, per pixel of height: mostly east, a little towards us
const SUN_X = 0.5;
const SUN_Y = 0.2;
const SHADOW = 0x150b2b;
const SHADOW_ALPHA = 0.34;

/** Flat things: no shadow, and they can't hide anybody. */
const FLAT = new Set(["hd_puddle", "hd_flowerbed", "hd_carpet", "hd_crack", "hd_hole", "hd_sandpit", "hd_damp", "hd_mould", "hd_kr_litter", "hd_gate", "hd_pigeon"]);

const inRect = (r: Rect, x: number, y: number) => x >= r[0] && x < r[0] + r[2] && y >= r[1] && y < r[1] + r[3];

// ------------------------------------------------------------------------------------------------------ the ground

/**
 * Walk one side of a rectangle in small steps and hand back the stretches where `keep` holds, as [from, to] along it
 * (so a kerb is a handful of long rectangles, not thousands of little ones).
 */
function runs(from: number, to: number, keep: (t: number) => boolean, step = 4): [number, number][] {
  const out: [number, number][] = [];
  let start: number | null = null;
  for (let t = from; t < to; t += step) {
    const ok = keep(t + step / 2);
    if (ok && start === null) start = t;
    if (!ok && start !== null) {
      out.push([start, t]);
      start = null;
    }
  }
  if (start !== null) out.push([start, to]);
  return out;
}

function drawGround(sc: Phaser.Scene, o: TownDepthOpts) {
  const g = sc.add.graphics().setDepth(0.5);
  const paved = (x: number, y: number) => inRect(o.plaza, x, y) || o.roads.some((r) => inRect(r, x, y));
  const TOP = 0xcdc3e2; // the kerbstone's top
  const FACE = 0x7d7396; // its face (seen on the far side of a road, where it looks at us)
  const DARK = 0x150b2b;
  for (const r of o.roads) {
    const [x, y, w, h] = r;
    // far side (north): top, then face, then its shadow on the tarmac
    for (const [a, b] of runs(x, x + w, (t) => !paved(t, y - 4))) {
      g.fillStyle(TOP, 0.9).fillRect(a, y - 3, b - a, 3);
      g.fillStyle(FACE, 0.95).fillRect(a, y, b - a, 3);
      g.fillStyle(DARK, 0.28).fillRect(a, y + 3, b - a, 3);
    }
    // near side (south): just its top, with a dark line where it meets the grass
    for (const [a, b] of runs(x, x + w, (t) => !paved(t, y + h + 4))) {
      g.fillStyle(TOP, 0.9).fillRect(a, y + h, b - a, 3);
      g.fillStyle(DARK, 0.3).fillRect(a, y + h + 3, b - a, 1);
    }
    // west side: top, and the shadow it throws east across the tarmac
    for (const [a, b] of runs(y, y + h, (t) => !paved(x - 4, t))) {
      g.fillStyle(TOP, 0.9).fillRect(x - 3, a, 3, b - a);
      g.fillStyle(DARK, 0.28).fillRect(x, a, 3, b - a);
    }
    // east side: top, lit
    for (const [a, b] of runs(y, y + h, (t) => !paved(x + w + 4, t))) {
      g.fillStyle(TOP, 0.9).fillRect(x + w, a, 3, b - a);
      g.fillStyle(DARK, 0.3).fillRect(x + w + 3, a, 1, b - a);
    }
    // a dashed line down the middle of a long road (not through a junction or the square)
    const long = Math.max(w, h);
    const wide = Math.min(w, h);
    if (long < 420 || wide < 60) continue;
    const others = o.roads.filter((q) => q !== r);
    const clear = (px: number, py: number) => !inRect(o.plaza, px, py) && !others.some((q) => inRect([q[0] - 12, q[1] - 12, q[2] + 24, q[3] + 24], px, py));
    g.fillStyle(0xe9e0f7, 0.3);
    if (w > h) {
      for (let px = x + 20; px < x + w - 20; px += 38) if (clear(px, y + h / 2) && clear(px + 16, y + h / 2)) g.fillRect(px, Math.round(y + h / 2) - 1, 16, 3);
    } else {
      for (let py = y + 20; py < y + h - 20; py += 38) if (clear(x + w / 2, py) && clear(x + w / 2, py + 16)) g.fillRect(Math.round(x + w / 2) - 1, py, 3, 16);
    }
  }
  // the square: a slab a step up from everything round it
  const [px, py, pw, ph] = o.plaza;
  const road = (x: number, y: number) => o.roads.some((r) => inRect(r, x, y));
  for (const [a, b] of runs(px, px + pw, (t) => !road(t, py + ph + 4))) {
    g.fillStyle(0x8d7f95, 1).fillRect(a, py + ph, b - a, 5);
    g.fillStyle(DARK, 0.3).fillRect(a + 4, py + ph + 5, b - a, 4);
  }
  for (const [a, b] of runs(py, py + ph, (t) => !road(px + pw + 4, t))) g.fillStyle(DARK, 0.26).fillRect(px + pw, a + 4, 5, b - a);
  for (const [a, b] of runs(px, px + pw, (t) => !road(t, py - 4))) g.fillStyle(0xfff4f4, 0.55).fillRect(a, py, b - a, 2);
  for (const [a, b] of runs(py, py + ph, (t) => !road(px - 4, t))) g.fillStyle(0xfff4f4, 0.45).fillRect(px, a, 2, b - a);
  return g;
}

// ----------------------------------------------------------------------------------------------------- shadows

interface Box { x: number; y: number; w: number; h: number }
const boxes = new Map<string, Box>();

/** Where the drawing actually is inside a picture's frame (they have empty margins), in frame pixels. */
function drawnBox(fr: Phaser.Textures.Frame): Box {
  const id = `${fr.texture.key}/${fr.name}`;
  const had = boxes.get(id);
  if (had) return had;
  const w = fr.cutWidth;
  const h = fr.cutHeight;
  let box: Box = { x: 0, y: 0, w, h };
  try {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const cx = cv.getContext("2d", { willReadFrequently: true })!;
    cx.drawImage(fr.source.image as CanvasImageSource, fr.cutX, fr.cutY, w, h, 0, 0, w, h);
    const px = cx.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (px[(y * w + x) * 4 + 3] > 40) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    if (x1 >= x0 && y1 >= y0) box = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  } catch {
    // (can't be read: take the whole frame)
  }
  boxes.set(id, box);
  return box;
}

/**
 * A standing thing's shadow, baked once per picture: its silhouette laid over to the east, its foot where the
 * thing's foot is. Returns the texture's key and how far the shadow's own corner is from the frame's.
 */
function bakeShadow(sc: Phaser.Scene, fr: Phaser.Textures.Frame): { key: string; box: Box } | null {
  const key = `shd:${fr.texture.key}/${fr.name}`;
  const box = drawnBox(fr);
  if (sc.textures.exists(key)) return { key, box };
  const H = box.h;
  const W = Math.ceil(box.w + SUN_X * H) + 2;
  const Hs = Math.ceil(SUN_Y * H) + 2;
  const t = sc.textures.createCanvas(key, W, Hs);
  if (!t) return null;
  try {
    const cx = t.getContext();
    // (x, y) in the drawing -> (x + SUN_X * height above its foot, SUN_Y * height above its foot)
    cx.setTransform(1, 0, -SUN_X, -SUN_Y, SUN_X * H, SUN_Y * H);
    cx.drawImage(fr.source.image as CanvasImageSource, fr.cutX + box.x, fr.cutY + box.y, box.w, H, 0, 0, box.w, H);
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.globalCompositeOperation = "source-in";
    cx.fillStyle = "#" + SHADOW.toString(16).padStart(6, "0");
    cx.fillRect(0, 0, W, Hs);
    t.refresh();
  } catch {
    sc.textures.remove(key);
    return null;
  }
  return { key, box };
}

function drawShadows(sc: Phaser.Scene, o: TownDepthOpts, standing: Pic[]) {
  const made: Phaser.GameObjects.GameObject[] = [];
  // buildings are blocks on a diamond of ground: the diamond, slid along the way the sun throws it
  const g = sc.add.graphics().setDepth(1.2);
  made.push(g);
  g.fillStyle(SHADOW, SHADOW_ALPHA);
  for (const img of Object.values(o.buildings)) {
    if (!img.active || !img.visible) continue;
    const b = drawnBox(img.frame);
    const k = img.scaleX;
    const left = img.x - img.displayWidth * img.originX + b.x * k;
    const bottom = img.y - img.displayHeight * img.originY + (b.y + b.h) * k;
    const w = b.w * k;
    const tall = Math.max(20, b.h * k - w / 2);
    const dx = Math.min(120, tall * SUN_X);
    const dy = Math.min(48, tall * SUN_Y);
    const cx = left + w / 2;
    const mid = bottom - w / 4;
    // (the hull of the diamond and the diamond moved by (dx, dy): what it sweeps out)
    g.fillPoints(
      [
        { x: left, y: mid },
        { x: cx, y: bottom - w / 2 },
        { x: cx + dx, y: bottom - w / 2 + dy },
        { x: left + w + dx, y: mid + dy },
        { x: cx + dx, y: bottom + dy },
        { x: cx, y: bottom },
      ],
      true,
    );
  }
  // everything else that stands: its own silhouette, laid over
  for (const p of standing) {
    const baked = bakeShadow(sc, p.frame);
    if (!baked) continue;
    const k = p.scaleX;
    const left = p.x - p.displayWidth * p.originX + baked.box.x * k;
    const foot = p.y - p.displayHeight * p.originY + (baked.box.y + baked.box.h) * k;
    made.push(sc.add.image(left, foot - 2 * k, baked.key).setOrigin(0, 0).setScale(k).setAlpha(SHADOW_ALPHA).setDepth(1.2));
  }
  return made;
}

// ---------------------------------------------------------------------------------------------------- see-through

const THIN = 0.4;

function seeThrough(sc: Phaser.Scene, o: TownDepthOpts, tall: Pic[]) {
  // what each thing's alpha was last set to here (anything else that changes it takes it back off us)
  const ours = new Map<Pic, number>();
  const covers = (p: Pic, x: number, y: number) => {
    const fx = (x - (p.x - p.displayWidth * p.originX)) / p.scaleX;
    const fy = (y - (p.y - p.displayHeight * p.originY)) / p.scaleY;
    if (fx < 0 || fy < 0 || fx >= p.frame.width || fy >= p.frame.height) return false;
    return (sc.textures.getPixelAlpha(Math.floor(fx), Math.floor(fy), p.texture.key, p.frame.name) ?? 0) > 60;
  };
  const tick = () => {
    const av = o.avatar();
    if (!av?.active) return;
    const h = av.displayHeight;
    for (const p of tall) {
      if (!p.active) continue;
      const mine = ours.get(p);
      // (somebody else is fading it in or out: a cutscene, the bombing)
      if (mine === undefined ? p.alpha !== 1 : Math.abs(p.alpha - mine) > 0.001) {
        ours.delete(p);
        continue;
      }
      // hidden if it's drawn over him and has paint where his head, middle or feet are
      const hidden = p.visible && p.depth > av.depth && Math.abs(av.x - p.x) < p.displayWidth && (covers(p, av.x, av.y - h * 0.3) || covers(p, av.x, av.y) || covers(p, av.x, av.y + h * 0.3));
      const want = hidden ? THIN : 1;
      if (p.alpha === want) {
        if (want === 1) ours.delete(p);
        continue;
      }
      const next = Math.abs(want - p.alpha) < 0.04 ? want : p.alpha + (want - p.alpha) * 0.22;
      p.setAlpha(next);
      ours.set(p, next);
    }
  };
  sc.events.on(Phaser.Scenes.Events.POST_UPDATE, tick);
  sc.events.once(Phaser.Scenes.Events.SHUTDOWN, () => sc.events.off(Phaser.Scenes.Events.POST_UPDATE, tick));
}

// -------------------------------------------------------------------------------------------------------- turning

/**
 * Buildings that turn as you walk past: each has a sheet `bld3d_<ID>` of the same building seen from a row of angles
 * (rendered from a 3D model of it, then put back into the sprite's own colours), the middle frame square on.
 * `foot`: the row of the frame its front doorstep is on.
 */
const TURNING: Record<string, { foot: number }> = { TOWN_HALL: { foot: 181 } };

function turnBuildings(sc: Phaser.Scene, o: TownDepthOpts) {
  const turning: { img: Phaser.GameObjects.Image; n: number; at: number }[] = [];
  for (const [id, img] of Object.entries(o.buildings)) {
    const t = TURNING[id];
    const key = `bld3d_${id}`;
    if (!t || !sc.textures.exists(key) || img.texture.key !== `bld_${id}`) continue;
    const n = sc.textures.get(key).frameTotal - 1; // (the last one is the whole sheet)
    const mid = n >> 1;
    // its doorstep stays on the spot the flat picture's bottom edge was
    const bottom = img.y + img.displayHeight * (1 - img.originY);
    img.setTexture(key, mid);
    img.setOrigin(0.5, (t.foot + 1) / img.frame.height).setY(bottom);
    turning.push({ img, n, at: mid });
  }
  if (!turning.length) return;
  const cam = sc.cameras.main;
  const tick = () => {
    const v = cam.worldView;
    for (const t of turning) {
      if (!t.img.active || t.img.texture.key.indexOf("bld3d_") !== 0) continue;
      // to the right of the middle of the screen we see more of its left side, and the other way about
      const off = Phaser.Math.Clamp((t.img.x - v.centerX) / (v.width * 0.55), -1, 1);
      const mid = t.n >> 1;
      const want = Phaser.Math.Clamp(Math.round(mid + off * mid), 0, t.n - 1);
      if (want !== t.at) {
        t.at = want;
        t.img.setFrame(want);
      }
    }
  };
  sc.events.on(Phaser.Scenes.Events.POST_UPDATE, tick);
  sc.events.once(Phaser.Scenes.Events.SHUTDOWN, () => sc.events.off(Phaser.Scenes.Events.POST_UPDATE, tick));
}

// ------------------------------------------------------------------------------------------------------------------

/** Call once the town has been drawn. */
export function townDepth(sc: Phaser.Scene, o: TownDepthOpts) {
  drawGround(sc, o);
  turnBuildings(sc, o);
  const buildings = new Set<Pic>(Object.values(o.buildings));
  // street furniture, trees, the tower: anything drawn from the generated props that stands up
  const standing: Pic[] = [];
  for (const c of sc.children.list) {
    if (!(c instanceof Phaser.GameObjects.Image) && !(c instanceof Phaser.GameObjects.Sprite)) continue;
    const key = c.texture.key.replace(/_anim$/, "");
    if (!key.startsWith("hd_") || FLAT.has(key) || buildings.has(c)) continue;
    if (c.scrollFactorX !== 1 || !c.visible || c.displayHeight < 20 || c.depth < 2) continue;
    standing.push(c);
  }
  drawShadows(sc, o, standing);
  seeThrough(sc, o, [...buildings, ...standing.filter((p) => p.displayHeight >= 60)]);
}
