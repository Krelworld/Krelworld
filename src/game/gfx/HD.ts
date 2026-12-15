import Phaser from "phaser";

/**
 * PixelLab art support.
 *
 * Generated art lives in public/art and is listed in public/art/manifest.json. It is loaded
 * under the same texture keys as the old procedural art, so every scene picks it up.
 *
 * The new sprites are bigger than the old ones (e.g. 64x64 characters vs 16x24). Each texture
 * can carry `customData.hd`, a factor applied when scale is SET (setScale / scaleX = ...), so
 * existing code like `setScale(2)` keeps working and draws the new art at native size. Reading
 * scaleX returns the real scale. Tweens on scale should use scaleOf()/hdScale() below.
 */

export interface CharMeta {
  frame: number;
  idle: Record<string, number>;
  walk: Record<string, number[]>;
  attack?: Record<string, number[]>;
  /** standing still: a breathing loop per facing (the lads; without it, the one idle frame) */
  breathe?: Record<string, number[]>;
  /** taking a hit, cheering, collapsing (south + east; west is east flipped) */
  hurt?: Record<string, number[]>;
  victory?: Record<string, number[]>;
  death?: Record<string, number[]>;
  /** performance loops (south; some also east): dancing, singing into a mic, wonking (always drawn behind a censor bar) */
  dance?: Record<string, number[]>;
  sing?: Record<string, number[]>;
  wonk?: Record<string, number[]>;
}

export interface ArtManifest {
  chars: Record<string, { file: string } & CharMeta>;
  images: Record<string, { file: string; hd?: number }>;
  /** Animated sheets that replace procedural combat sprites (enemies, bosses). */
  sheets?: Record<string, { file: string; frameWidth: number; frameHeight: number; hd?: number }>;
}

/** `big` on an object (side-scrolling rooms draw everyone larger) multiplies on top of the art factor. */
const hdOf = (o: { texture?: Phaser.Textures.Texture; big?: number }) => ((o.texture?.customData as { hd?: number } | undefined)?.hd ?? 1) * (o.big ?? 1);

/** A lad's height factor (data/heights.ts), carried on his sheet's texture as `customData.tall`; 1 for everything else. */
export function tallOf(o: { texture?: Phaser.Textures.Texture }) {
  return (o.texture?.customData as { tall?: number } | undefined)?.tall ?? 1;
}

let installed = false;
export function installHdScale() {
  if (installed) return;
  installed = true;
  // Height: a lad's sheet carries `tall` (folded into its hd, so he is drawn bigger or smaller). Shift his
  // display origin so he scales about the bottom of the frame: wherever the code puts him, his feet (and so
  // his shadow, hitbox and depth sort) land exactly where they did before, and only his head moves.
  // For origin oy: (H - oy*H) * s == (H - oy'*H) * s * tall  =>  oy'*H = H - (1 - oy) * H / tall.
  for (const C of [Phaser.GameObjects.Sprite, Phaser.GameObjects.Image] as unknown as { prototype: { updateDisplayOrigin: () => unknown } }[]) {
    const orig = C.prototype.updateDisplayOrigin;
    C.prototype.updateDisplayOrigin = function (this: { texture?: Phaser.Textures.Texture; originY: number; height: number; _displayOriginY: number }) {
      const r = orig.call(this);
      const t = tallOf(this);
      if (t !== 1) this._displayOriginY = this.height - ((1 - this.originY) * this.height) / t;
      return r;
    };
  }
  for (const C of [Phaser.GameObjects.Sprite, Phaser.GameObjects.Image, Phaser.GameObjects.TileSprite] as unknown as { prototype: object }[]) {
    for (const prop of ["scaleX", "scaleY"]) {
      let proto: object | null = C.prototype;
      let d: PropertyDescriptor | undefined;
      while (proto && !(d = Object.getOwnPropertyDescriptor(proto, prop))) proto = Object.getPrototypeOf(proto);
      if (!d?.get || !d.set) continue;
      const get = d.get;
      const set = d.set;
      Object.defineProperty(C.prototype, prop, {
        configurable: true,
        // reads return the real scale (the renderer and physics read it); writes apply the factor
        get(this: { texture?: Phaser.Textures.Texture }) {
          return get.call(this);
        },
        set(this: { texture?: Phaser.Textures.Texture }, v: number) {
          set.call(this, v * hdOf(this));
        },
      });
    }
    for (const prop of ["displayWidth", "displayHeight"]) {
      let proto: object | null = C.prototype;
      let d: PropertyDescriptor | undefined;
      while (proto && !(d = Object.getOwnPropertyDescriptor(proto, prop))) proto = Object.getPrototypeOf(proto);
      if (!d?.get || !d.set) continue;
      const get = d.get;
      const set = d.set;
      Object.defineProperty(C.prototype, prop, {
        configurable: true,
        get(this: { texture?: Phaser.Textures.Texture }) {
          return get.call(this);
        },
        // the original setter assigns scaleX/Y, which now multiplies by hd; undo that
        set(this: { texture?: Phaser.Textures.Texture }, v: number) {
          set.call(this, v / hdOf(this));
        },
      });
    }
  }
}

export function charMeta(scene: Phaser.Scene, key: string): CharMeta | null {
  if (!scene.textures.exists(key)) return null;
  return ((scene.textures.get(key).customData as { char?: CharMeta }).char ?? null) as CharMeta | null;
}

export type Facing = "south" | "east" | "north" | "west";

export function facingFrom(dx: number, dy: number, prev: Facing = "south"): Facing {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return prev;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "east" : "west";
  return dy > 0 ? "south" : "north";
}

/**
 * Animate a walking character. Works with both art styles: PixelLab sheets get 4-direction
 * walk cycles; the old procedural sprites flip and alternate frames 1/2 as before.
 */
export function animateWalker(spr: Phaser.GameObjects.Sprite, dx: number, dy: number, moving: boolean, now: number) {
  const meta = charMeta(spr.scene, spr.texture.key);
  const prev = (spr.getData("facing") as Facing) ?? "south";
  if (!meta) {
    if (moving) {
      if (Math.abs(dx) > 0.1) spr.setFlipX(dx < 0);
      spr.setFrame(Math.floor(now / 160) % 2 ? 1 : 2);
    } else spr.setFrame(0);
    return;
  }
  const f = moving ? facingFrom(dx, dy, prev) : prev;
  spr.setData("facing", f);
  spr.setFlipX(false);
  if (moving) {
    const cyc = meta.walk[f] ?? meta.walk.south;
    spr.setFrame(cyc[Math.floor(now / 100) % cyc.length]);
  } else spr.setFrame(meta.idle[f] ?? 0);
}

/** Attack pose for the current facing (old sprites: frame 3). */
export function attackFrame(spr: Phaser.GameObjects.Sprite, t = 0.5): number {
  const meta = charMeta(spr.scene, spr.texture.key);
  if (!meta?.attack) return 3;
  const f = (spr.getData("facing") as Facing) ?? "south";
  const cyc = meta.attack[f] ?? meta.attack.east ?? meta.attack.south;
  if (!cyc) return 3;
  return cyc[Math.min(cyc.length - 1, Math.floor(t * cyc.length))];
}

export type PerfKind = "dance" | "sing" | "wonk" | "victory";

/** The frames of a performance loop for this sprite's texture, or null when the art doesn't have it. */
export function perfCycle(spr: Phaser.GameObjects.Sprite, kind: PerfKind, dir = "south"): number[] | null {
  const meta = charMeta(spr.scene, spr.texture.key);
  const cyc = meta?.[kind]?.[dir] ?? meta?.[kind]?.south;
  return cyc?.length ? cyc : null;
}

/**
 * Show frame `now` of a performance loop (dancing, singing, wonking) at `fps`. Returns false, and
 * leaves the sprite alone, when the texture has no such loop, so callers keep their old fake.
 * `offset` staggers several performers on the same loop.
 */
export function playPerf(spr: Phaser.GameObjects.Sprite, kind: PerfKind, now: number, fps = 9, offset = 0, dir = "south"): boolean {
  const cyc = perfCycle(spr, kind, dir);
  if (!cyc) return false;
  spr.setFrame(cyc[(Math.floor((now / 1000) * fps) + offset) % cyc.length]);
  return true;
}

/**
 * Put an arcade body at a sprite's feet: w x h in world pixels, its bottom `feet` px below the
 * sprite's centre. Independent of art style and scale.
 */
export function feetBody(spr: Phaser.Physics.Arcade.Sprite, w: number, h: number, feet: number) {
  const body = spr.body as Phaser.Physics.Arcade.Body;
  const sx = Math.abs(spr.scaleX) || 1;
  const sy = Math.abs(spr.scaleY) || 1;
  body.setSize(w / sx, h / sy, false);
  body.setOffset(spr.displayOriginX - w / sx / 2, spr.displayOriginY + (feet - h) / sy);
  return body;
}

/** The factor a texture's scale writes are multiplied by (1 for old art). */
export function hdFactor(o: { texture?: Phaser.Textures.Texture }) {
  return hdOf(o);
}

/**
 * Full-screen PixelLab backdrop (generated at 480x272, drawn at 2x). Returns null when the art
 * isn't installed so callers can keep their old background. `dim` darkens it for readability.
 */
export function backdrop(scene: Phaser.Scene, key: string, opts: { dim?: number; depth?: number; scroll?: boolean } = {}) {
  if (!scene.textures.exists(key)) return null;
  const img = scene.add.image(480, 270, key).setDepth(opts.depth ?? -10);
  const src = scene.textures.get(key).getSourceImage();
  img.setScale(Math.max(960 / src.width, 540 / src.height));
  if (!opts.scroll) img.setScrollFactor(0);
  if (opts.dim) scene.add.rectangle(480, 270, 960, 540, 0x0a0614, opts.dim).setDepth((opts.depth ?? -10) + 1).setScrollFactor(0);
  return img;
}

/**
 * Ease a body's velocity toward a target. Quick to start, quicker to stop, and turns around fast,
 * so movement feels responsive but not robotic. Times are in ms (time to cover ~63% of the gap).
 */
export function steer(body: Phaser.Physics.Arcade.Body, tx: number, ty: number, dt: number, accel = 45, decel = 30) {
  const vx = body.velocity.x;
  const vy = body.velocity.y;
  const stopping = Math.abs(tx) < 1 && Math.abs(ty) < 1;
  // reversing direction counts as stopping (no slidey turnarounds)
  const reversing = vx * tx + vy * ty < 0;
  const tau = stopping || reversing ? decel : accel;
  const k = 1 - Math.exp(-dt / tau);
  let nx = vx + (tx - vx) * k;
  let ny = vy + (ty - vy) * k;
  if (stopping && Math.hypot(nx, ny) < 8) nx = ny = 0;
  body.setVelocity(nx, ny);
}

/** Camera leads a little in the direction of travel. */
export function leadCamera(cam: Phaser.Cameras.Scene2D.Camera, vx: number, vy: number, dt: number, amount = 0.18, max = 48, biasY = 0) {
  const tx = Phaser.Math.Clamp(-vx * amount, -max, max);
  // biasY > 0 lifts the view (e.g. to show something tall at the top of the map)
  const ty = Phaser.Math.Clamp(-vy * amount, -max * 0.7, max * 0.7) + biasY;
  const k = 1 - Math.exp(-dt / 350);
  cam.setFollowOffset(cam.followOffset.x + (tx - cam.followOffset.x) * k, cam.followOffset.y + (ty - cam.followOffset.y) * k);
}
