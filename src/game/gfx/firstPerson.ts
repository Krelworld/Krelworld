import Phaser from "phaser";
import { G } from "../G";
import { isMobile } from "../mobile/flag";
import { lockCursor } from "../systems/mouseLock";
import type { Controls } from "../combat/Controls";

/**
 * First-person view of a top-down room (a sample: one room, laptops only, off unless you press the key).
 *
 * The room itself doesn't change: the same 2D room keeps running underneath with the same rules, enemies and shots.
 * This only draws it from the lad's eyes, the old way: a small software picture (floor and ceiling cast row by row,
 * the four walls column by column) scaled up, with everything standing in the room drawn over it as flat cut-outs
 * that face you. The floor and the back wall are photographed from the 2D room a few times a second, so blood,
 * litter, the door and anything else that lands on the floor shows up here too.
 *
 * Nothing in here uses Math.random.
 */

/**
 * Rooms that can be played in first person. `plain` is a stretch of the room's back wall (2D room x, from and to) with
 * nothing one-off on it: the other three walls, which the 2D room only shows as thin strips, are papered with it.
 */
const ROOMS: Record<string, { plain: [number, number] }> = { "wildern:0": { plain: [28, 196] } };
/** The key that switches it on and off (not a bindable action; unused elsewhere). */
export const FP_KEY = "P";

export const fpAllowed = (dungeon: string, room: number, side: boolean) => !isMobile() && !side && !!ROOMS[`${dungeon}:${room}`];
export const fpWanted = () => !!G.meta?.settings?.firstPerson;

const SW = 960;
const SH = 540;
/** The 3D picture is drawn at half size and doubled, for the chunky look (and the speed). */
const VW = 480;
const VH = 270;
/** Focal length in small-picture pixels (about a 77 degree view). */
const F = 300;
const F2 = F * 2;
const EYE = 44;
const WALL = 112;
/** The back wall's face in the 2D room: the top rows of the room picture. */
const FACE = 62;
const NEAR = 30;
/** The hand-and-blaster picture at the bottom of the screen. */
const HAND = "fp_hand";
/** Litter that lies flat: part of the floor here, not a cut-out. */
const FLAT = /^ddk_paper/;
/** Everything the 2D room draws below this depth lies on the floor or the wall (its props start here). */
const STANDING = 6;
/** ...except the shadow layers (gfx/sheen.ts), which move every frame: cut-outs get their own shadow here. */
const isShadowLayer = (o: { type: string; depth: number }) => o.type === "Graphics" && (o.depth === 2.5 || o.depth === 2.6);

type Obj = Phaser.GameObjects.GameObject & {
  x: number;
  y: number;
  depth: number;
  visible: boolean;
  alpha: number;
  scrollFactorX: number;
  cameraFilter: number;
  type: string;
};
type Spr = Phaser.GameObjects.Sprite & { _crop?: { cx: number; cy: number; cw: number; ch: number }; tintFill?: boolean };
type Foe = Phaser.GameObjects.Sprite & { hp: number; maxHp: number; dead?: boolean; isBoss?: boolean };

export interface FpWorld {
  player: () => { spr: Phaser.GameObjects.Sprite };
  enemies: () => Foe[];
  shots: () => Array<{ spr: Phaser.GameObjects.Image }>;
  pickups: () => Array<{ spr: Phaser.GameObjects.Image }>;
  controls: () => Controls;
  /** `dungeon:room`, as in ROOMS. */
  id: string;
  w: number;
  h: number;
}

interface Item {
  o: Obj;
  t: number;
  s: number;
  kind: 0 | 1 | 2 | 3; // 0 standing sprite, 1 floating (shots, effects), 2 text, 3 shape
  shadow: boolean;
  foe: Foe | null;
}

const css = (c: number, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;

export class FirstPerson {
  yaw = -Math.PI / 2;
  private sc: Phaser.Scene;
  private world: FpWorld;
  private w: number;
  private h: number;
  private hi: HTMLCanvasElement;
  private hx: CanvasRenderingContext2D;
  private lo: HTMLCanvasElement;
  private lx: CanvasRenderingContext2D;
  private frame: ImageData;
  private buf: Uint32Array;
  private tex: Phaser.Textures.CanvasTexture;
  private img: Phaser.GameObjects.Image;
  private cam: Phaser.Cameras.Scene2D.Camera;
  private rt: Phaser.GameObjects.RenderTexture;
  private bytes: Uint8Array;
  private snap: Uint32Array;
  private snapOk = false;
  private flip = false;
  private lastSnap = -1e9;
  private lastFull = -1e9;
  private sig = 0;
  private ceil!: Uint32Array;
  private cw = 0;
  private ch = 0;
  private tile!: Uint32Array;
  private tw = 1;
  private th = 1;
  private scratch = document.createElement("canvas");
  private scx = this.scratch.getContext("2d")!;
  private items: Item[] = [];
  private mouseTurn = 0;
  private onMouse: (e: MouseEvent) => void;
  private onLock: () => void;
  private grabbedAt = 0;
  private keys: { l: Phaser.Input.Keyboard.Key; r: Phaser.Input.Keyboard.Key } | null = null;
  private bob = 0;
  private kick = 0;
  private wasDown = false;
  private since = 0;
  private gone = false;
  private px = 0;
  private py = 0;

  constructor(sc: Phaser.Scene, world: FpWorld) {
    this.sc = sc;
    this.world = world;
    this.w = world.w;
    this.h = world.h;
    this.hi = document.createElement("canvas");
    this.hi.width = SW;
    this.hi.height = SH;
    this.hx = this.hi.getContext("2d")!;
    this.lo = document.createElement("canvas");
    this.lo.width = VW;
    this.lo.height = VH;
    this.lx = this.lo.getContext("2d")!;
    this.frame = this.lx.createImageData(VW, VH);
    this.buf = new Uint32Array(this.frame.data.buffer);
    if (sc.textures.exists("fp:view")) sc.textures.remove("fp:view");
    this.tex = sc.textures.addCanvas("fp:view", this.hi)!;
    this.img = sc.add.image(0, 0, "fp:view").setOrigin(0).setScrollFactor(0).setDepth(5000);
    // its own camera on top: this picture and the scene's fixed overlays, nothing else (see hide())
    this.cam = sc.cameras.add(0, 0, SW, SH);
    this.rt = sc.make.renderTexture({ x: 0, y: 0, width: this.w, height: this.h }, false);
    this.bytes = new Uint8Array(this.w * this.h * 4);
    this.snap = new Uint32Array(this.bytes.buffer);
    // start out facing the way the lad was aiming, or up the room
    const ps = world.player().spr;
    const body = ps.body as Phaser.Physics.Arcade.Body | null;
    this.px = body ? body.center.x : ps.x;
    this.py = body ? body.center.y : ps.y;
    this.yaw = Math.atan2(FACE - this.py, this.w / 2 - this.px);
    this.onMouse = (e) => {
      // (the first movement after the mouse is grabbed can be a jump from wherever it was: let it settle)
      if (document.pointerLockElement !== sc.game.canvas || performance.now() < this.grabbedAt + 150) return;
      this.mouseTurn += Phaser.Math.Clamp(e.movementX || 0, -160, 160);
    };
    this.onLock = () => {
      this.grabbedAt = performance.now();
      this.mouseTurn = 0;
    };
    window.addEventListener("mousemove", this.onMouse);
    document.addEventListener("pointerlockchange", this.onLock);
    const kb = sc.input.keyboard;
    if (kb) this.keys = { l: kb.addKey("LEFT", true), r: kb.addKey("RIGHT", true) };
    lockCursor.hide = true;
    world.controls().fp = {
      yaw: this.yaw,
      point: () => ({ x: this.px + Math.cos(this.yaw) * 200, y: this.py + Math.sin(this.yaw) * 200 }),
    };
    this.buildTile();
    this.buildCeiling();
    // the lad's hand and blaster: fetched the first time first person is switched on, never otherwise
    if (!sc.textures.exists(HAND)) {
      sc.load.image(HAND, "art/fp/vm_blaster.png");
      sc.load.start();
    }
    sc.events.on("postupdate", this.step, this);
    sc.events.once("shutdown", this.destroy, this);
    this.step(0, 16);
  }

  /** The Auto-Aim upgrade in first person: it only pulls your shot onto an enemy that's already near the crosshair. */
  assist(c: Controls, ne: { x: number; y: number } | null) {
    if (!ne) return;
    const a = Math.atan2(ne.y - this.py, ne.x - this.px);
    if (Math.abs(Phaser.Math.Angle.Wrap(a - this.yaw)) > 0.14) {
      c.autoAim = null;
      c.autoAimPoint = null;
    }
  }

  destroy() {
    if (this.gone) return;
    this.gone = true;
    const sc = this.sc;
    sc.events.off("postupdate", this.step, this);
    sc.events.off("shutdown", this.destroy, this);
    window.removeEventListener("mousemove", this.onMouse);
    document.removeEventListener("pointerlockchange", this.onLock);
    lockCursor.hide = false;
    const c = this.world.controls();
    if (c) c.fp = null;
    const bit = this.cam.id;
    for (const o of sc.children.list as Obj[]) o.cameraFilter &= ~bit;
    if (sc.cameras.cameras.includes(this.cam)) sc.cameras.remove(this.cam);
    this.img.destroy();
    this.rt.destroy();
    if (sc.textures.exists("fp:view")) sc.textures.remove("fp:view");
  }

  // ------------------------------------------------------------------ set-up

  /** The wall tile, for the three walls the 2D room only shows as thin strips. */
  private buildTile() {
    const ts = (this.sc.children.list as Obj[]).find((o) => o.type === "TileSprite" && o.x === 0 && o.y === 0 && (o as unknown as Phaser.GameObjects.TileSprite).width === this.w) as
      | (Phaser.GameObjects.TileSprite & { displayFrame?: Phaser.Textures.Frame })
      | undefined;
    const fr = ts?.displayFrame;
    const src = fr?.source?.image as CanvasImageSource | undefined;
    const c = document.createElement("canvas");
    let ok = false;
    if (fr && src && fr.cutWidth > 1) {
      c.width = fr.cutWidth;
      c.height = fr.cutHeight;
      try {
        c.getContext("2d")!.drawImage(src, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, 0, 0, fr.cutWidth, fr.cutHeight);
        ok = true;
      } catch {
        ok = false;
      }
    }
    if (!ok) {
      c.width = c.height = 32;
      const x = c.getContext("2d")!;
      x.fillStyle = "#6b6f78";
      x.fillRect(0, 0, 32, 32);
      x.fillStyle = "#5a5e66";
      x.fillRect(0, 15, 32, 2);
      x.fillRect(15, 0, 2, 32);
    }
    this.tw = c.width;
    this.th = c.height;
    this.tile = new Uint32Array(c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data.buffer);
  }

  /** A ceiling to go with the room: panels in the wall's colour, with the room's strip lights on it. */
  private buildCeiling() {
    let r = 0;
    let g = 0;
    let b = 0;
    for (let i = 0; i < this.tile.length; i++) {
      const c = this.tile[i];
      r += c & 255;
      g += (c >> 8) & 255;
      b += (c >> 16) & 255;
    }
    const n = Math.max(1, this.tile.length);
    const mix = (v: number) => Math.round((v / n) * 0.45 + 150 * 0.55);
    const c = document.createElement("canvas");
    this.cw = c.width = this.w >> 1;
    this.ch = c.height = this.h >> 1;
    const x = c.getContext("2d")!;
    x.fillStyle = `rgb(${mix(r)},${mix(g)},${mix(b)})`;
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = "rgba(0,0,0,0.16)";
    for (let i = 0; i < c.width; i += 24) x.fillRect(i, 0, 1, c.height);
    for (let j = 0; j < c.height; j += 24) x.fillRect(0, j, c.width, 1);
    x.fillStyle = "rgba(255,255,255,0.05)";
    for (let i = 1; i < c.width; i += 24) x.fillRect(i, 0, 1, c.height);
    for (const o of this.sc.children.list as Array<Obj & { texture?: { key: string }; displayWidth?: number }>) {
      if (o.texture?.key !== "rf:tube") continue;
      const tw = (o.displayWidth ?? 78) / 2;
      x.fillStyle = "rgba(255,250,225,0.28)";
      x.fillRect(o.x / 2 - tw / 2 - 5, o.y / 2 - 7, tw + 10, 14);
      x.fillStyle = "#3b3f46";
      x.fillRect(o.x / 2 - tw / 2 - 2, o.y / 2 - 4, tw + 4, 8);
      x.fillStyle = "#fffbe6";
      x.fillRect(o.x / 2 - tw / 2, o.y / 2 - 2, tw, 4);
    }
    this.ceil = new Uint32Array(x.getImageData(0, 0, c.width, c.height).data.buffer);
  }

  /**
   * Photograph the 2D room's floor and wall layer (everything lying flat) into memory. It's the dear part of this
   * view, so it's only done when that layer looks different from last time (something added, removed, moved,
   * redrawn or swapped), and otherwise just now and then.
   */
  private shoot(now: number) {
    const sc = this.sc;
    const flat: Obj[] = [];
    let sig = 0;
    for (const o of sc.children.list as Array<Obj & { texture?: { key: string }; commandBuffer?: number[]; frame?: { name: string | number } }>) {
      if (!o.visible || o === (this.img as unknown as Obj) || o.scrollFactorX !== 1) continue;
      if (isShadowLayer(o)) continue;
      if (o.depth < STANDING || (o.depth < 30 && o.texture && FLAT.test(o.texture.key))) {
        flat.push(o);
        sig = (sig * 31 + ((o.x * 7 + o.y * 13 + o.alpha * 101) | 0)) | 0;
        const cb = o.commandBuffer;
        if (cb) {
          sig = (sig * 31 + cb.length) | 0;
          for (let i = 0; i < cb.length && i < 48; i += 3) sig = (sig * 31 + ((cb[i] * 16) | 0)) | 0;
        } else if (o.texture) sig = (sig * 31 + o.texture.key.length + String(o.frame?.name ?? "").length) | 0;
      }
    }
    sig = (sig * 31 + flat.length) | 0;
    if (this.snapOk && sig === this.sig && now - this.lastFull < 900) return;
    this.sig = sig;
    this.lastFull = now;
    flat.sort((a, b) => a.depth - b.depth);
    try {
      this.rt.clear();
      this.rt.draw(flat);
      const r = sc.renderer as unknown as { gl?: WebGLRenderingContext; currentFramebuffer?: { webGLFramebuffer: WebGLFramebuffer } | null };
      const dt = this.rt.texture as unknown as { renderTarget?: { framebuffer: { webGLFramebuffer: WebGLFramebuffer } }; context?: CanvasRenderingContext2D };
      if (r.gl && dt.renderTarget) {
        const gl = r.gl;
        gl.bindFramebuffer(gl.FRAMEBUFFER, dt.renderTarget.framebuffer.webGLFramebuffer);
        gl.readPixels(0, 0, this.w, this.h, gl.RGBA, gl.UNSIGNED_BYTE, this.bytes);
        gl.bindFramebuffer(gl.FRAMEBUFFER, r.currentFramebuffer ? r.currentFramebuffer.webGLFramebuffer : null);
        this.flip = false;
      } else if (dt.context) {
        this.bytes.set(dt.context.getImageData(0, 0, this.w, this.h).data);
        this.flip = false;
      } else return;
      this.snapOk = true;
    } catch {
      /* keep the last picture */
    }
  }

  // ------------------------------------------------------------------ every frame

  private step(_time: number, delta: number) {
    if (this.gone) return;
    const sc = this.sc;
    const dt = Math.min(delta || 16, 50);
    const now = sc.time.now;
    this.since += dt;
    const ps = this.world.player().spr;
    const body = ps.body as Phaser.Physics.Arcade.Body | null;
    const ox = this.px;
    const oy = this.py;
    this.px = body ? body.center.x : ps.x;
    this.py = body ? body.center.y : ps.y;
    this.turn(dt);
    const c = this.world.controls();
    if (c?.fp) c.fp.yaw = this.yaw;
    // a little head bob while walking, and a kick when you fire
    const moved = Math.hypot(this.px - ox, this.py - oy);
    if (moved > 0.4) this.bob += moved * 0.045;
    const down = !!sc.input.activePointer.isDown;
    if (down && !this.wasDown) this.kick = 1;
    this.wasDown = down;
    this.kick = Math.max(0, this.kick - dt / 140);
    if (now - this.lastSnap > 200) {
      this.lastSnap = now;
      this.shoot(now);
    }
    this.hide();
    this.draw(now);
    this.tex.refresh();
  }

  private turn(dt: number) {
    const sc = this.sc;
    let rate = 0;
    if (this.keys) rate += ((this.keys.r.isDown ? 1 : 0) - (this.keys.l.isDown ? 1 : 0)) * 2.5;
    const pad = sc.input.gamepad && sc.input.gamepad.total ? sc.input.gamepad.getPad(0) : null;
    if (pad && Math.abs(pad.rightStick.x) > 0.2) rate += pad.rightStick.x * 3;
    const locked = document.pointerLockElement === sc.game.canvas;
    if (locked) {
      this.yaw += this.mouseTurn * 0.0026;
    } else {
      // mouse not grabbed: push it towards a side of the screen to turn that way
      const p = sc.input.mousePointer;
      const nx = p ? (p.x - SW / 2) / (SW / 2) : 0;
      if (p && Math.abs(nx) > 0.22 && Math.abs(nx) <= 1 && p.y >= 0 && p.y <= SH) rate += Math.sign(nx) * ((Math.abs(nx) - 0.22) / 0.78) * 2.6;
    }
    this.mouseTurn = 0;
    this.yaw = Phaser.Math.Angle.Wrap(this.yaw + (rate * dt) / 1000);
  }

  /** Keep the 2D room out of this view's camera, and this view out of the room's camera. */
  private hide() {
    const bit = this.cam.id;
    const me = this.img as unknown as Obj;
    for (const o of this.sc.children.list as Obj[]) {
      if (o === me) o.cameraFilter = this.sc.cameras.main.id;
      else if (o.scrollFactorX !== 0) o.cameraFilter |= bit;
    }
  }

  private draw(now: number) {
    const w = this.w;
    const h = this.h;
    const buf = this.buf;
    const cx = this.px;
    const cy = this.py;
    const fx = Math.cos(this.yaw);
    const fy = Math.sin(this.yaw);
    const rx = -fy;
    const ry = fx;
    const main = this.sc.cameras.main as Phaser.Cameras.Scene2D.Camera & { shakeEffect: { isRunning: boolean; _offsetX?: number; _offsetY?: number } };
    const shY = main.shakeEffect.isRunning ? (main.shakeEffect._offsetY ?? 0) : 0;
    const shX = main.shakeEffect.isRunning ? (main.shakeEffect._offsetX ?? 0) : 0;
    const hy = VH / 2 + Math.sin(this.bob) * 1.6 + shY * 0.5;
    const hyI = Math.floor(hy);
    // the room's walls sit just outside where bodies can go
    const xl = 10;
    const xr = w - 10;
    const yt = 10;
    const yb = h - 10;
    const snap = this.snap;
    const ok = this.snapOk;
    const flip = this.flip;
    const left = (0.5 - VW / 2) / F;
    // ceiling
    const ceil = this.ceil;
    const cw = this.cw;
    const chh = this.ch;
    for (let y = 0; y < hyI && y < VH; y++) {
      const dist = ((WALL - EYE) * F) / (hy - y);
      const m = shade(dist);
      let wx = cx + dist * (fx + rx * left);
      let wy = cy + dist * (fy + ry * left);
      const ax = (dist * rx) / F;
      const ay = (dist * ry) / F;
      let p = y * VW;
      for (let x = 0; x < VW; x++, p++, wx += ax, wy += ay) {
        const ix = wx >> 1;
        const iy = wy >> 1;
        if (ix < 0 || iy < 0 || ix >= cw || iy >= chh) {
          buf[p] = 0xff000000;
          continue;
        }
        buf[p] = lit(ceil[iy * cw + ix], m);
      }
    }
    // floor
    const fb = h - 25;
    const fr = w - 25;
    for (let y = Math.max(0, hyI + 1); y < VH; y++) {
      const dist = (EYE * F) / (y - hy);
      const m = shade(dist);
      let wx = cx + dist * (fx + rx * left);
      let wy = cy + dist * (fy + ry * left);
      const ax = (dist * rx) / F;
      const ay = (dist * ry) / F;
      let p = y * VW;
      for (let x = 0; x < VW; x++, p++, wx += ax, wy += ay) {
        let ix = wx | 0;
        let iy = wy | 0;
        // (the strips under the 2D room's wall art: carry the floor on underneath them)
        if (iy < FACE) iy = 2 * FACE - iy;
        else if (iy > fb) iy = 2 * fb - iy;
        if (ix < 24) ix = 48 - ix;
        else if (ix > fr) ix = 2 * fr - ix;
        if (!ok || ix < 0 || iy < 0 || ix >= w || iy >= h) {
          buf[p] = 0xff101012;
          continue;
        }
        buf[p] = lit(snap[(flip ? h - 1 - iy : iy) * w + ix], m);
      }
    }
    if (hyI >= 0 && hyI < VH) buf.fill(0xff000000, hyI * VW, hyI * VW + VW);
    // walls, a column at a time
    const tile = this.tile;
    const tw = this.tw;
    const th = this.th;
    const plain = ROOMS[this.world.id]?.plain ?? [24, 120];
    const plain0 = plain[0];
    const plainW = Math.max(8, plain[1] - plain[0]);
    for (let x = 0; x < VW; x++) {
      const k = (x + 0.5 - VW / 2) / F;
      const dx = fx + rx * k;
      const dy = fy + ry * k;
      let t = 1e9;
      let wall = 0;
      let u = 0;
      if (dx > 1e-6) {
        const tt = (xr - cx) / dx;
        if (tt < t) {
          t = tt;
          wall = 1;
          u = cy + dy * tt;
        }
      } else if (dx < -1e-6) {
        const tt = (xl - cx) / dx;
        if (tt < t) {
          t = tt;
          wall = 3;
          u = h - (cy + dy * tt);
        }
      }
      if (dy > 1e-6) {
        const tt = (yb - cy) / dy;
        if (tt < t) {
          t = tt;
          wall = 2;
          u = w - (cx + dx * tt);
        }
      } else if (dy < -1e-6) {
        const tt = (yt - cy) / dy;
        if (tt < t) {
          t = tt;
          wall = 0;
          u = cx + dx * tt;
        }
      }
      if (t < 1) t = 1;
      const top = hy - ((WALL - EYE) * F) / t;
      const bot = hy + (EYE * F) / t;
      const y0 = Math.max(0, Math.ceil(top));
      const y1 = Math.min(VH, Math.ceil(bot));
      const span = bot - top;
      let m = shade(t);
      if (wall === 1 || wall === 3) m = (m * 218) >> 8;
      if (ok) {
        let sx: number;
        if (wall === 0) sx = u < 0 ? 0 : u >= w ? w - 1 : u | 0;
        else {
          // back and forth along the plain stretch, so it joins up with itself
          const q = ((u % (2 * plainW)) + 2 * plainW) % (2 * plainW);
          sx = (plain0 + (q < plainW ? q : 2 * plainW - 1 - q)) | 0;
        }
        for (let y = y0; y < y1; y++) {
          const sy = (((y + 0.5 - top) / span) * FACE) | 0;
          buf[y * VW + x] = lit(snap[(flip ? h - 1 - sy : sy) * w + sx], m);
        }
      } else {
        const tx = (((u | 0) % tw) + tw) % tw;
        for (let y = y0; y < y1; y++) {
          const v = (y + 0.5 - top) / span;
          const ty = (v * th) | 0;
          buf[y * VW + x] = lit(tile[(ty < th ? ty : th - 1) * tw + tx], v > 0.93 ? (m * 150) >> 8 : m);
        }
      }
    }
    this.lx.putImageData(this.frame, 0, 0);
    const g = this.hx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
    g.imageSmoothingEnabled = false;
    g.drawImage(this.lo, 0, 0, VW, VH, Math.round(shX), 0, SW, SH);
    this.things(g, hy * 2, fx, fy, rx, ry, now);
    this.hand(g);
    this.overlay(g, now, fx, fy, rx, ry);
  }

  /** The lad's hand and blaster: sways as you walk, kicks and flashes when you fire. */
  private hand(g: CanvasRenderingContext2D) {
    const sc = this.sc;
    if (!sc.textures.exists(HAND)) return;
    const src = sc.textures.get(HAND).getSourceImage() as HTMLImageElement;
    if (!src || !src.width) return;
    const z = 2.4;
    const W = src.width * z;
    const H = src.height * z;
    const kick = this.kick;
    const x = SW - W - 96 + Math.cos(this.bob * 0.5) * 9 + kick * 10;
    const y = SH - H + 46 + Math.abs(Math.sin(this.bob * 0.5)) * 9 + kick * 16;
    if (kick > 0.45) {
      // a flash at the muzzle
      const mx = x + W * 0.13;
      const my = y + H * 0.12;
      const r = 26 + kick * 34;
      const gr = g.createRadialGradient(mx, my, 2, mx, my, r);
      gr.addColorStop(0, "rgba(240,255,170,0.95)");
      gr.addColorStop(0.4, "rgba(150,230,60,0.55)");
      gr.addColorStop(1, "rgba(90,200,40,0)");
      g.globalCompositeOperation = "lighter";
      g.fillStyle = gr;
      g.fillRect(mx - r, my - r, r * 2, r * 2);
      g.globalCompositeOperation = "source-over";
    }
    g.imageSmoothingEnabled = false;
    g.drawImage(src, Math.round(x), Math.round(y), Math.round(W), Math.round(H));
  }

  // ------------------------------------------------------------------ the things in the room

  private things(g: CanvasRenderingContext2D, hy: number, fx: number, fy: number, rx: number, ry: number, now: number) {
    const sc = this.sc;
    const items = this.items;
    items.length = 0;
    const cx = this.px;
    const cy = this.py;
    const me = this.world.player().spr as unknown as Obj;
    const foes = new Set<Obj>(this.world.enemies() as unknown as Obj[]);
    const shots = new Set<Obj>(this.world.shots().map((s) => s.spr as unknown as Obj));
    const picks = new Set<Obj>(this.world.pickups().map((s) => s.spr as unknown as Obj));
    const add = (o: Obj, wx: number, wy: number, kind: Item["kind"], shadow: boolean, foe: Foe | null) => {
      const dx = wx - cx;
      const dy = wy - cy;
      const t = dx * fx + dy * fy;
      if (t < NEAR) return;
      items.push({ o, t, s: dx * rx + dy * ry, kind, shadow, foe });
    };
    const one = (o: Obj & { texture?: { key: string }; originY?: number }, box: Obj | null) => {
      if (!o.visible || o.alpha < 0.02 || o === me || o === (this.img as unknown as Obj)) return;
      if (box) {
        // a boxed-up prop (a barrel, a crate): its picture stands where the box is, its label floats over it
        if (o.type === "Text") add(o, box.x, box.y, 2, false, null);
        else if ((o.type === "Sprite" || o.type === "Image") && o.texture) add(o, box.x, box.y, 0, true, null);
        return;
      }
      const x = o.x;
      const y = o.y;
      if (o.type === "Text") {
        if (o.depth >= STANDING) add(o, x, y + 34, 2, false, null);
        return;
      }
      if (o.depth < STANDING || o.depth >= 862) return;
      if (o.type === "Sprite" || o.type === "Image") {
        if (!o.texture || o.texture.key === "fp:view" || (o.depth < 30 && FLAT.test(o.texture.key))) return;
        if (shots.has(o)) add(o, x, y, 1, false, null);
        else if (foes.has(o)) add(o, x, y, 0, true, o as unknown as Foe);
        else if (picks.has(o)) add(o, x, y, 0, true, null);
        else if (o.depth >= 600) add(o, x, y, 1, false, null);
        // (things drawn from their base in the 2D room stand a little further up it than a body's middle would)
        else add(o, x, (o.originY ?? 0.5) >= 0.8 ? y - 20 : y, 0, false, null);
      }
    };
    for (const o of sc.children.list as Obj[]) {
      if (o.scrollFactorX !== 1) continue;
      if (o.type === "Container") {
        if (!o.visible || o.depth < STANDING || o.depth >= 862) continue;
        for (const ch of (o as unknown as Phaser.GameObjects.Container).list as Obj[]) one(ch, o);
      } else one(o, null);
    }
    items.sort((a, b) => b.t - a.t);
    for (const it of items) {
      const k = F2 / it.t;
      const sx = SW / 2 + it.s * k;
      const o = it.o as unknown as Spr;
      if (it.kind === 2) {
        this.text(g, it.o as unknown as Phaser.GameObjects.Text, sx, hy, k);
        continue;
      }
      if (it.kind === 3) {
        const sh = it.o as unknown as Phaser.GameObjects.Rectangle;
        if (!sh.isFilled) continue;
        const sw2 = Math.max(2, sh.displayWidth * k);
        const sh2 = Math.max(2, sh.displayHeight * k);
        g.globalAlpha = Math.min(1, sh.fillAlpha * sh.alpha);
        g.fillStyle = css(sh.fillColor);
        g.fillRect(sx - sw2 / 2, hy + (EYE - 24) * k - sh2 / 2, sw2, sh2);
        g.globalAlpha = 1;
        continue;
      }
      const fr = o.frame;
      const src = fr?.source?.image as (CanvasImageSource & { width?: number }) | undefined;
      if (!fr || !src || !(src instanceof HTMLImageElement || src instanceof HTMLCanvasElement)) continue;
      const W = Math.abs(o.displayWidth) * k;
      const H = Math.abs(o.displayHeight) * k;
      if (W < 1 || H < 1) continue;
      const cxs = sx + (0.5 - o.originX) * W;
      if (cxs + W < 0 || cxs - W > SW) continue;
      // where the frame's top edge sits: standing things on the floor, floating things at chest height
      let top: number;
      const crop = o.isCropped ? o._crop : undefined;
      if (it.kind === 1) top = hy + (EYE - 26) * k - H / 2;
      else if (crop) top = hy + EYE * k - ((crop.ch / fr.cutHeight) * H) / 2 - (o.originY * H);
      else top = hy + EYE * k - H;
      if (it.shadow) {
        const r = Math.max(3, W * 0.3);
        g.fillStyle = "rgba(0,0,0,0.38)";
        g.beginPath();
        g.ellipse(cxs, hy + EYE * k, r, Math.max(1.5, (r * EYE) / it.t), 0, 0, Math.PI * 2);
        g.fill();
      }
      let sxr = fr.cutX;
      let syr = fr.cutY;
      let sw = fr.cutWidth;
      let sh = fr.cutHeight;
      let dx = -W / 2;
      let dy = -H / 2;
      let dw = W;
      let dh = H;
      if (crop) {
        dx += ((crop.cx - fr.cutX) / fr.cutWidth) * W;
        dy += ((crop.cy - fr.cutY) / fr.cutHeight) * H;
        dw = (crop.cw / fr.cutWidth) * W;
        dh = (crop.ch / fr.cutHeight) * H;
        sxr = crop.cx;
        syr = crop.cy;
        sw = crop.cw;
        sh = crop.ch;
      }
      if (sw < 1 || sh < 1) continue;
      let pic: CanvasImageSource = src;
      if (o.isTinted) {
        // a tint: redraw the frame through a scrap canvas (a flash fills it, a colour multiplies it)
        const sc2 = this.scratch;
        const x2 = this.scx;
        if (sc2.width < sw) sc2.width = Math.ceil(sw);
        if (sc2.height < sh) sc2.height = Math.ceil(sh);
        x2.globalCompositeOperation = "copy";
        x2.drawImage(src, sxr, syr, sw, sh, 0, 0, sw, sh);
        x2.globalCompositeOperation = o.tintFill ? "source-in" : "multiply";
        x2.fillStyle = css(o.tintTopLeft);
        x2.fillRect(0, 0, sw, sh);
        if (!o.tintFill) {
          x2.globalCompositeOperation = "destination-in";
          x2.drawImage(src, sxr, syr, sw, sh, 0, 0, sw, sh);
        }
        pic = sc2;
        sxr = 0;
        syr = 0;
      }
      g.save();
      g.translate(cxs, top + H / 2);
      if (it.kind === 0 && o.rotation) g.rotate(o.rotation);
      if (o.flipX) g.scale(-1, 1);
      // (anything but an enemy thins out as it gets right in your face: effects at your feet, whoever's following you)
      // (and a burst going off at your feet would fill the screen: effects thin out sooner still; shots don't)
      const isShot = it.kind === 1 && shots.has(it.o);
      g.globalAlpha = Math.min(1, o.alpha) * (it.foe ? 1 : it.kind === 1 && !isShot ? Phaser.Math.Clamp((it.t - 50) / 170, 0, 1) : Phaser.Math.Clamp((it.t - NEAR) / 60, 0, 1));
      if (o.blendMode === Phaser.BlendModes.ADD) g.globalCompositeOperation = "lighter";
      try {
        g.drawImage(pic, sxr, syr, sw, sh, dx, dy, dw, dh);
      } catch {
        /* a texture that can't be drawn here: leave it out */
      }
      g.restore();
      const foe = it.foe;
      if (foe && !foe.dead && foe.hp < foe.maxHp && foe.maxHp > 0) {
        const bw = Phaser.Math.Clamp(W * 0.8, 18, 130);
        g.fillStyle = "rgba(0,0,0,0.7)";
        g.fillRect(cxs - bw / 2 - 1, top - 9, bw + 2, 6);
        g.fillStyle = "#ef4444";
        g.fillRect(cxs - bw / 2, top - 8, (bw * Math.max(0, foe.hp)) / foe.maxHp, 4);
      }
    }
    void now;
  }

  private text(g: CanvasRenderingContext2D, t: Phaser.GameObjects.Text, sx: number, hy: number, k: number) {
    const cv = t.canvas;
    if (!cv || cv.width < 2 || cv.height < 2) return;
    const z = Phaser.Math.Clamp(k, 0.75, 1.5);
    const W = t.displayWidth * z;
    const H = t.displayHeight * z;
    g.globalAlpha = Math.min(1, t.alpha);
    g.imageSmoothingEnabled = true;
    try {
      g.drawImage(cv, sx - W / 2, hy + (EYE - 66) * k - H / 2, W, H);
    } catch {
      /* nothing */
    }
    g.imageSmoothingEnabled = false;
    g.globalAlpha = 1;
  }

  // ------------------------------------------------------------------ over the top

  private overlay(g: CanvasRenderingContext2D, now: number, fx: number, fy: number, rx: number, ry: number) {
    // enemies you can't see: a red mark on the side they're on
    let nl = 0;
    let nr = 0;
    for (const e of this.world.enemies()) {
      if (e.dead || !e.active) continue;
      const dx = e.x - this.px;
      const dy = e.y - this.py;
      const t = dx * fx + dy * fy;
      const s = dx * rx + dy * ry;
      if (t > NEAR && Math.abs((s * F2) / t) < SW / 2) continue;
      const near = Phaser.Math.Clamp(1.15 - Math.hypot(dx, dy) / 520, 0.25, 1);
      if (s < 0) nl = Math.max(nl, near);
      else nr = Math.max(nr, near);
    }
    const mark = (left: boolean, a: number) => {
      const x = left ? 14 : SW - 14;
      const d = left ? 1 : -1;
      g.globalAlpha = a * (0.75 + 0.25 * Math.sin(now / 110));
      g.fillStyle = "#ef4444";
      g.strokeStyle = "#000";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x, SH / 2);
      g.lineTo(x + d * 20, SH / 2 - 24);
      g.lineTo(x + d * 20, SH / 2 + 24);
      g.closePath();
      g.stroke();
      g.fill();
      g.globalAlpha = 1;
    };
    if (nl > 0) mark(true, nl);
    if (nr > 0) mark(false, nr);
    // crosshair (the drawn mouse cursor is hidden in here)
    const kx = SW / 2;
    const ky = SH / 2 - this.kick * 5;
    const gap = 5 + this.kick * 5;
    g.lineCap = "round";
    for (const [col, lw] of [
      ["#000", 5],
      ["#ffd23f", 2],
    ] as Array<[string, number]>) {
      g.strokeStyle = col;
      g.lineWidth = lw;
      g.beginPath();
      g.moveTo(kx - gap - 8, ky);
      g.lineTo(kx - gap, ky);
      g.moveTo(kx + gap, ky);
      g.lineTo(kx + gap + 8, ky);
      g.moveTo(kx, ky - gap - 8);
      g.lineTo(kx, ky - gap);
      g.moveTo(kx, ky + gap);
      g.lineTo(kx, ky + gap + 8);
      g.stroke();
    }
    g.fillStyle = "#fff";
    g.fillRect(kx - 1, ky - 1, 2, 2);
    // the room camera's flashes and fades, which this view would otherwise cover
    const main = this.sc.cameras.main as unknown as {
      flashEffect: { isRunning: boolean; red: number; green: number; blue: number; _alpha?: number; alpha: number };
      fadeEffect: { isRunning: boolean; isComplete: boolean; red: number; green: number; blue: number; alpha: number };
    };
    const fl = main.flashEffect;
    if (fl?.isRunning) {
      g.fillStyle = `rgba(${fl.red},${fl.green},${fl.blue},${Phaser.Math.Clamp(fl._alpha ?? fl.alpha, 0, 1)})`;
      g.fillRect(0, 0, SW, SH);
    }
    const fd = main.fadeEffect;
    if (fd && (fd.isRunning || fd.isComplete) && fd.alpha > 0) {
      g.fillStyle = `rgba(${fd.red},${fd.green},${fd.blue},${Phaser.Math.Clamp(fd.alpha, 0, 1)})`;
      g.fillRect(0, 0, SW, SH);
    }
    if (this.since < 9000) {
      g.globalAlpha = Phaser.Math.Clamp((9000 - this.since) / 800, 0, 1);
      g.font = "bold 13px monospace";
      g.textAlign = "center";
      g.lineWidth = 4;
      g.strokeStyle = "#000";
      g.fillStyle = "#fde68a";
      const msg = `FIRST PERSON (test)  ·  mouse or ←/→ turns  ·  W A S D moves  ·  ${FP_KEY} for top-down`;
      g.strokeText(msg, SW / 2, 104);
      g.fillText(msg, SW / 2, 104);
      g.globalAlpha = 1;
    }
  }
}

/** Brightness (0..256) at a distance. */
function shade(d: number): number {
  const v = 1.06 - d / 1150;
  return v >= 1 ? 256 : v <= 0.34 ? 87 : (v * 256) | 0;
}

/** A picture pixel (ABGR) at a brightness. */
function lit(c: number, m: number): number {
  if (m >= 256) return c | 0xff000000;
  return (0xff000000 | ((((c >> 16) & 255) * m) >> 8 << 16) | ((((c >> 8) & 255) * m) >> 8 << 8) | (((c & 255) * m) >> 8)) >>> 0;
}
