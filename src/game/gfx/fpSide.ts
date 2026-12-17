import Phaser from "phaser";
import { G } from "../G";
import { lockCursor, overlayOpen, regrabLock } from "../systems/mouseLock";
import type { Controls } from "../combat/Controls";
import { bodyAlts, bodyBlood, bodyCell } from "./fpBodies";
import { FpFx, METAL_BOSSES, SPARKS } from "./fpFx";
import { FpHand } from "./fpHand";
import { FpStyle } from "./fpStyle";
import { FpHold } from "./fpHold";
import { FpSpecials } from "./fpSpecials";
import { FpSword, type SwordWorld } from "./fpSword";
import { fpSound } from "./fpSounds";
import { FpDoor } from "./fpDoor";
import { FpDeath } from "./fpDeath";

/**
 * First person in a side-on room (laptops only, off unless you switch it on with its key; a trial in one room).
 *
 * A side-on room is a line: everything in it has a place along the room and a height, and nothing else. Seen from the
 * lad's eyes that line becomes a corridor running away from you. The floor, its pits, the platforms, the presses and
 * the steam all lie across it where the 2D room has them; the room's backdrop is painted down both walls; enemies,
 * shots and pickups are cut-outs standing in it. The 2D room carries on underneath with the same rules: you can only
 * face up the room or back down it, and aiming up or down is the same aim the 2D room already has.
 *
 * Nothing in here uses Math.random.
 */

const SW = 960;
const SH = 540;
const VW = 480;
const VH = 270;
const CX = VW / 2;
const F = 250;
/** Half the corridor's width, in room units. */
const HW = 150;
const NEAR = 10;
/** Nothing alive is drawn nearer than this, however near it is. */
const CLOSE = 92;
const FAR = 2600;
const LOOK = 86;

export interface FpSlab {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** 0 a platform, 1 a press, 2 its rod. */
  kind: number;
  warn?: boolean;
  /** A press's own picture (whatever frame it's on), for the end of it you see coming. */
  head?: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;
  label?: string;
}

const PRESS = { top: 0xb3243a, face: 0x8a1c2b, trim: 0xf2c94c, slat: 24 };
const ROD = { top: 0x9ca3af, face: 0x6b7280, trim: 0x9ca3af, slat: 40 };
/** What the room's platforms are made of, by the kind of room. */
const PLAT: Record<string, { top: number; face: number; trim: number; slat: number }> = {
  "": { top: 0x7b8494, face: 0x4b5563, trim: 0xf2c94c, slat: 14 },
  citadel: { top: 0x4a2f59, face: 0x2a1a33, trim: 0xd4a017, slat: 30 },
  colon: { top: 0xc0627a, face: 0x8a3348, trim: 0xf2a7b5, slat: 24 },
  plane: { top: 0x64748b, face: 0x1f2937, trim: 0xef4444, slat: 18 },
  trip: { top: 0xf472b6, face: 0xa78bfa, trim: 0xfacc15, slat: 24 },
  wood: { top: 0x9a7b4a, face: 0x6a5a3a, trim: 0xffd23f, slat: 20 },
};

export interface FpSideWorld {
  player: () => { spr: Phaser.GameObjects.Sprite; dropUntil?: number };
  enemies: () => Array<Phaser.GameObjects.Sprite & { hp: number; maxHp: number; dead?: boolean }>;
  shots: () => Array<{ spr: Phaser.GameObjects.Image; o: { owner?: string } }>;
  pickups: () => Array<{ spr: Phaser.GameObjects.Image }>;
  controls: () => Controls;
  /** Hurt an enemy: with this, there's a sword. */
  hurt?: (e: Phaser.GameObjects.Sprite, amount: number, opts: { crit?: boolean; knock?: number; angle?: number; source?: string }) => void;
  /** Knock an enemy's shot out of the air. */
  parry?: (sh: { spr: Phaser.GameObjects.Image }) => void;
  groundY: number;
  w: number;
  h: number;
  gaps: () => Array<[number, number]>;
  slabs: () => FpSlab[];
  /** Steam vents: where, and 0 off, 1 about to blow, 2 blowing. */
  vents: () => Array<{ x: number; on: number }>;
  backdrop: string | null;
  /** What the platforms are made of (a key of PLAT). */
  style?: string;
  /** What shows through holes in the wall picture (a plane's windows). */
  sky?: number;
  pitColor: number;
  /** A room you climb: the picture its walls are tiled with all the way up (asked for once the room's built). */
  tower?: () => { key: string; scale: number } | null;
  door: () => Phaser.GameObjects.Image | null;
  exitOpen: () => boolean;
}

type Obj = Phaser.GameObjects.GameObject & { scrollFactorX: number; cameraFilter: number };

interface Thing {
  /** How far ahead its far end is (what it's sorted by). */
  far: number;
  draw: () => void;
}

const rgb = (c: number, m: number) => `rgb(${Math.min(255, (((c >> 16) & 255) * m) | 0)},${Math.min(255, (((c >> 8) & 255) * m) | 0)},${Math.min(255, ((c & 255) * m) | 0)})`;
const fog = (d: number) => Math.max(0.16, 1 - d / 1500);

export class FpSide {
  private sc: Phaser.Scene;
  private world: FpSideWorld;
  private hi: HTMLCanvasElement;
  private hx: CanvasRenderingContext2D;
  private lo: HTMLCanvasElement;
  private lx: CanvasRenderingContext2D;
  private tex: Phaser.Textures.CanvasTexture;
  private img: Phaser.GameObjects.Image;
  private cam: Phaser.Cameras.Scene2D.Camera;
  private hand: FpHand;
  private doorway: FpDoor;
  private sword: FpSword | null = null;
  /** The style meter, who it's seen alive, and the instant the room stops for the blade (as in gfx/firstPerson.ts). */
  private style: FpStyle | null = null;
  private living = new Set<object>();
  private holder: FpHold;
  private blade: SwordWorld = { strike: (r, _a, s, d) => this.slashAll(r, s, d), parry: (r) => this.parryAll(r) };
  private gone = false;
  /** Which way you face: 1 up the room, -1 back down it. */
  private dir = 1;
  /** A turn in progress: 1 just begun, 0 done. */
  private spin = 0;
  private pitch = 0;
  private bob = 0;
  private since = 0;
  private hurt = 0;
  private lastHp = -1;
  private mouseTurn = 0;
  private mouseLook = 0;
  private turned = 0;
  private grabbedAt = 0;
  private onMouse: (e: MouseEvent) => void;
  private onLock: () => void;
  private onKey: (e: KeyboardEvent) => void;
  private death = new FpDeath();
  private keys: Record<string, Phaser.Input.Keyboard.Key> = {};
  private was: Record<string, boolean> = {};
  private lanes = new WeakMap<object, number>();
  private laneN = 0;
  private ex = 0;
  private ey = 0;
  private bg: CanvasImageSource | null = null;
  private bgW = 1;
  private bgH = 1;
  /** A tower's wall tile, and how many room pixels each of its pixels covers. */
  private tile: CanvasImageSource | null = null;
  private tileW = 1;
  private tileH = 1;
  private tileS = 1;
  /** The floor's and the ceiling's colours, taken from the foot and the head of the room's backdrop. */
  /** Drawn gore: here x runs down the room, y is how high (as the room has it) and z is across. */
  private fx = new FpFx();
  private hits = new WeakMap<object, { at: number; by: number; side: number }>();
  /** No two alike: which of its kind's people it is, how tall, and whether it's mirrored. */
  private looks = new WeakMap<object, { alt: number; tall: number; flip: boolean }>();
  private alive = new Map<Phaser.GameObjects.Sprite & { dead?: boolean; isBoss?: boolean }, { x: number; y: number; h: number; z: number; key: string }>();
  private specials!: FpSpecials;
  private hy2 = SH / 2;
  private floorCol = 0x4a4350;
  private ceilCol = 0x241f29;

  constructor(sc: Phaser.Scene, world: FpSideWorld) {
    this.sc = sc;
    this.world = world;
    this.hi = document.createElement("canvas");
    this.hi.width = SW;
    this.hi.height = SH;
    this.hx = this.hi.getContext("2d")!;
    this.lo = document.createElement("canvas");
    this.lo.width = VW;
    this.lo.height = VH;
    this.lx = this.lo.getContext("2d")!;
    FpFx.warm();
    if (sc.textures.exists("fp:view")) sc.textures.remove("fp:view");
    this.tex = sc.textures.addCanvas("fp:view", this.hi)!;
    this.img = sc.add.image(0, 0, "fp:view").setOrigin(0).setScrollFactor(0).setDepth(5000);
    this.cam = sc.cameras.add(0, 0, SW, SH);
    if (world.backdrop && sc.textures.exists(world.backdrop)) {
      const src = sc.textures.get(world.backdrop).getSourceImage();
      if (src instanceof HTMLImageElement || src instanceof HTMLCanvasElement) {
        this.bg = src;
        this.bgW = src.width;
        this.bgH = src.height;
        this.tones(src);
      }
    }
    this.onMouse = (e) => {
      const locked = document.pointerLockElement === sc.game.canvas;
      // (not grabbed, say after Esc: the mouse still works while it's over the game)
      if (locked ? performance.now() < this.grabbedAt + 150 : e.target !== sc.game.canvas) return;
      this.mouseTurn += Phaser.Math.Clamp(e.movementX || 0, -160, 160);
      this.mouseLook += Phaser.Math.Clamp(e.movementY || 0, -160, 160);
    };
    this.onLock = () => {
      this.grabbedAt = performance.now();
      this.mouseTurn = 0;
      this.mouseLook = 0;
    };
    // (the mouse let go by Esc or a pause comes back with the next key you press, not only the next click)
    this.onKey = (e) => {
      if (e.key !== "Escape" && !e.repeat && !this.gone && sc.scene.isActive() && !sc.scene.isPaused()) regrabLock(sc.game);
    };
    window.addEventListener("keydown", this.onKey);
    window.addEventListener("mousemove", this.onMouse);
    document.addEventListener("pointerlockchange", this.onLock);
    const kb = sc.input.keyboard;
    if (kb) for (const k of ["LEFT", "RIGHT", "UP", "DOWN", "A", "D", "C"]) this.keys[k] = kb.addKey(k, k.length > 1);
    lockCursor.hide = true;
    lockCursor.scene = sc.scene.key;
    const ps = world.player().spr;
    this.dir = ps.flipX ? -1 : 1;
    this.aim();
    this.hand = new FpHand(sc);
    this.doorway = new FpDoor(sc);
    this.sword = world.hurt ? new FpSword(sc) : null;
    if (world.hurt) this.style = new FpStyle();
    this.holder = new FpHold(sc);
    this.specials = new FpSpecials(sc, () => world.player() as unknown as { superUntil?: number }, (x, y) => {
      const d = (x - this.ex) * this.dir;
      return d < NEAR ? null : { sx: SW / 2, sy: this.hy2 + ((y - this.ey) * F * 2) / d };
    });
    sc.events.on("postupdate", this.step, this);
    sc.events.once("shutdown", this.destroy, this);
    this.step(0, 16);
  }

  /** May you go through the way out yet? (Its leaves have swung clear.) */
  doorReady(): boolean {
    return this.doorway.ready();
  }

  destroy() {
    if (this.gone) return;
    this.gone = true;
    this.holder.release();
    const sc = this.sc;
    sc.events.off("postupdate", this.step, this);
    sc.events.off("shutdown", this.destroy, this);
    window.removeEventListener("keydown", this.onKey);
    this.specials?.destroy();
    this.sword?.destroy();
    window.removeEventListener("mousemove", this.onMouse);
    document.removeEventListener("pointerlockchange", this.onLock);
    lockCursor.hide = false;
    const c = this.world.controls();
    if (c) c.fp = null;
    const bit = this.cam.id;
    for (const o of sc.children.list as Obj[]) o.cameraFilter &= ~bit;
    if (sc.cameras.cameras.includes(this.cam)) sc.cameras.remove(this.cam);
    this.img.destroy();
    if (sc.textures.exists("fp:view")) sc.textures.remove("fp:view");
  }

  /** The aim the 2D room is given: along the room, tilted by how far up or down you're looking. */
  private aim() {
    const a = Math.atan2(-this.pitch / F, this.dir);
    const c = this.world.controls();
    if (!c) return;
    c.fp = {
      yaw: a,
      move: this.dir > 0 ? 0 : Math.PI,
      corridor: true,
      point: () => ({ x: this.ex + Math.cos(a) * 220, y: this.ey + Math.sin(a) * 220 }),
    };
  }

  private pressed(k: string) {
    const d = !!this.keys[k]?.isDown;
    const hit = d && !this.was[k];
    this.was[k] = d;
    return hit;
  }

  private step(_t: number, delta: number) {
    if (this.gone) return;
    const sc = this.sc;
    let dt = Math.min(delta || 16, 50);
    if (this.holder.step()) dt = 0;
    this.since += dt;
    this.fx.step(dt);
    this.deaths();
    const p = this.world.player();
    const ps = p.spr;
    const body = ps.body as Phaser.Physics.Arcade.Body | null;
    const ox = this.ex;
    this.ex = body ? body.center.x : ps.x;
    this.ey = (body ? body.center.y : ps.y) - 16;
    const moved = Math.abs(this.ex - ox);
    const grounded = !!body && (body.blocked.down || body.touching.down);
    if (grounded && moved > 0.4 && moved < 40) this.bob += moved * 0.05;
    // looking and turning
    const busy = overlayOpen(sc.game) || this.death.active;
    let flip = false;
    if (!busy) {
      if (this.pressed("A") || this.pressed("D") || this.pressed("LEFT") || this.pressed("RIGHT")) flip = true;
      const v = (this.keys.UP?.isDown ? 1 : 0) - (this.keys.DOWN?.isDown ? 1 : 0);
      this.pitch += v * 0.16 * dt;
      // (on the room's own clock, which is what the platforms go by)
      if (this.pressed("C")) p.dropUntil = ((sc as unknown as { now?: () => number }).now?.() ?? sc.time.now) + 220;
      const pad = sc.input.gamepad && sc.input.gamepad.total ? sc.input.gamepad.getPad(0) : null;
      if (pad && Math.abs(pad.rightStick.y) > 0.3) this.pitch -= pad.rightStick.y * 0.14 * dt;
      if (pad && Math.abs(pad.rightStick.x) > 0.75) {
        if (!this.was.stick) flip = true;
        this.was.stick = true;
      } else this.was.stick = false;
      {
        this.pitch -= this.mouseLook * 0.2;
        // (a good sweep of the mouse either way is a turn round)
        this.turned += this.mouseTurn;
        if (Math.abs(this.mouseTurn) < 0.5) this.turned *= Math.pow(0.992, dt);
        if (Math.abs(this.turned) > 260) {
          flip = true;
          this.turned = 0;
        }
      }
    }
    this.mouseTurn = 0;
    this.mouseLook = 0;
    // (in a tower you look a good way up and down: that's where you're going)
    const look = this.world.tower ? LOOK * 2.1 : LOOK;
    this.pitch = Phaser.Math.Clamp(this.pitch, -look, look);
    if (flip && this.spin <= 0) {
      this.dir = -this.dir;
      this.spin = 1;
    }
    this.spin = Math.max(0, this.spin - dt / 170);
    this.aim();
    // being hit
    const hp = (G.s as unknown as { hp?: number }).hp ?? -1;
    if (this.lastHp >= 0 && hp < this.lastHp) {
      this.hurt = 1;
      this.style?.hurt(this.sc.time.now);
    }
    if (this.style) {
      // whoever was alive and isn't: a kill, with whatever's in your hand
      const now = this.sc.time.now;
      const foes = this.world.enemies() as Array<{ dead?: boolean; active: boolean }>;
      for (const e of foes) if (!e.dead && e.active) this.living.add(e);
      for (const e of this.living) {
        const f = e as { dead?: boolean; active: boolean };
        if (!f.dead && f.active) continue;
        this.living.delete(e);
        if (f.dead) this.style.add("kill", this.sword?.drawn ? "sword" : ((G.s?.gun as string | undefined) ?? "blaster"), now);
      }
      this.style.step(dt, now);
    }
    this.lastHp = hp;
    this.hurt = Math.max(0, this.hurt - dt / 420);
    {
      const dr = this.world.door();
      this.doorway.step(!!dr && this.world.exitOpen(), dr ? Math.abs(dr.x - this.ex) : 1e9);
    }
    this.hand.watch(this.world.shots(), this.ex, this.ey, this.world.controls());
    this.hand.step(dt, grounded ? moved : 0);
    this.specials.step(dt);
    this.sword?.step(dt, this.world.controls(), grounded ? moved : 0, this.blade, this.specials.handsBusy || busy);
    this.hide();
    this.draw();
    this.tex.refresh();
  }

  /** A shot of yours has landed on this enemy: it rocks, and something comes off it. */
  struck(e: Phaser.GameObjects.Sprite & { maxHp: number; dead?: boolean; isBoss?: boolean; bossId?: string }, sh: { spr: { x: number; y: number }; o: { damage?: number } }) {
    if (e.dead) return;
    const now = this.sc.time.now;
    const z = this.lane(e, HW * 0.62);
    const side = Math.random() < 0.5 ? -1 : 1;
    const dmg = sh.o.damage ?? 1;
    this.hits.set(e, { at: now, side, by: Math.min(1, 0.45 + (dmg / Math.max(1, e.maxHp)) * (e.isBoss ? 40 : 2.2)) });
    const half = Math.abs(e.displayWidth) * 0.2;
    const x = e.x - this.dir * 3;
    const y = Phaser.Math.Clamp(sh.spr.y, e.y - Math.abs(e.displayHeight) * 0.4, e.y + Math.abs(e.displayHeight) * 0.3);
    const zz = z + (Math.random() - 0.5) * half;
    const big = e.isBoss ? 1.6 : 1;
    if (e.isBoss && METAL_BOSSES.has(e.bossId ?? "")) this.fx.play("bloodhit", x, y, zz, (20 + Math.random() * 10) * big, { pal: SPARKS, rot: (Math.random() - 0.5) * 2 });
    else if (G.meta?.settings?.gore !== false) this.fx.play("bloodhit", x, y, zz, (15 + Math.random() * 9) * big, { pal: e.isBoss ? null : bodyBlood(e.texture.key), rot: (Math.random() - 0.5) * 1.2 });
  }

  /** Your sword goes through everything in reach along the room: how many it met. */
  private slashAll(reach: number, side: number, base: number): number {
    const now = this.sc.time.now;
    const pl = this.world.player() as unknown as { dmg?: (b: number, now: number) => number };
    const gore = G.meta?.settings?.gore !== false;
    let n = 0;
    for (const e of [...this.world.enemies()] as Array<Phaser.GameObjects.Sprite & { hp: number; maxHp: number; dead?: boolean; isBoss?: boolean; bossId?: string; radius?: number }>) {
      if (e.dead || !e.active) continue;
      const rad = e.radius ?? 14;
      const d = (e.x - this.ex) * this.dir;
      if (d < -rad - 8 || d > reach + rad) continue;
      if (Math.abs(e.y - this.ey) > 64 + Math.abs(e.displayHeight) / 2) continue;
      let dmg = pl.dmg ? pl.dmg(base, now) : base;
      if (!e.isBoss) dmg = Math.max(dmg, e.maxHp * 0.3 * (base / 26));
      this.struck(e, { spr: { x: e.x, y: this.ey + this.pitch * 0.2 }, o: { damage: dmg * 3 } });
      if (gore && !(e.isBoss && METAL_BOSSES.has(e.bossId ?? ""))) {
        const z = this.lane(e, HW * 0.62);
        for (let i = 0; i < 2; i++) this.fx.play("bloodhit", e.x - this.dir * 3, e.y - Math.abs(e.displayHeight) * (0.1 + 0.2 * i), z + (side || 1) * (6 + i * 8), 26 + i * 10, { pal: e.isBoss ? null : bodyBlood(e.texture.key), rot: side * 0.9 });
        fpSound("blood_spray", 0.4, undefined, 160);
      }
      this.world.hurt?.(e, dmg, { crit: side === 0, knock: side === 0 ? 50 : 150, angle: this.dir > 0 ? 0 : Math.PI, source: "sword" });
      n++;
    }
    if (n) this.holder.hold(side === 0 ? 95 : 70);
    return n;
  }

  /** Enemy shots in the way of the blade are knocked out of the air. */
  private parryAll(reach: number): number {
    if (!this.world.parry) return 0;
    let n = 0;
    for (const sh of [...this.world.shots()]) {
      if (sh.o.owner !== "enemy") continue;
      const d = (sh.spr.x - this.ex) * this.dir;
      if (d < -6 || d > reach || Math.abs(sh.spr.y - this.ey) > 60) continue;
      this.fx.play("bloodhit", sh.spr.x, sh.spr.y, 0, 18, { pal: SPARKS, rot: n });
      this.world.parry(sh);
      n++;
    }
    return n;
  }

  /** Whoever's died since last time goes with a burst. */
  private deaths() {
    const gore = G.meta?.settings?.gore !== false;
    const live = new Set<object>();
    for (const e of this.world.enemies() as Array<Phaser.GameObjects.Sprite & { dead?: boolean; isBoss?: boolean }>) {
      if (e.dead || !e.active) continue;
      live.add(e);
      if (e.isBoss) continue;
      const h = Math.abs(e.displayHeight);
      const at = this.alive.get(e);
      const z = this.lane(e, HW * 0.62);
      if (at) {
        at.x = e.x;
        at.y = e.y;
        at.h = h;
        at.z = z;
      } else this.alive.set(e, { x: e.x, y: e.y, h, z, key: e.texture.key });
    }
    for (const [e, at] of this.alive) {
      if (live.has(e)) continue;
      this.alive.delete(e);
      const d = (at.x - this.ex) * this.dir;
      if (gore && d > NEAR && d < FAR) {
        this.fx.play("gibburst", at.x, at.y, at.z, Math.max(34, at.h * 1.5), { pal: bodyBlood(at.key) });
        const near = Math.max(0.3, 1 - d / 900);
        fpSound("splat", 0.9 * near, undefined, 70);
        fpSound("squelch", 0.5 * near, undefined, 130);
      }
    }
  }

  private hide() {
    const bit = this.cam.id;
    const me = this.img as unknown as Obj;
    for (const o of this.sc.children.list as Obj[]) {
      if (o === me) o.cameraFilter = this.sc.cameras.main.id;
      else if (o.scrollFactorX !== 0 || (o as unknown as { depth: number }).depth < 0) o.cameraFilter |= bit;
    }
  }

  private lane(o: object, spread: number) {
    let n = this.lanes.get(o);
    if (n === undefined) {
      n = this.laneN++;
      this.lanes.set(o, n);
    }
    return (((n * 0.6180339) % 1) - 0.5) * 2 * spread;
  }

  /** The floor and ceiling take their colour from the room's own backdrop, so each room's corridor is its own. */
  private tones(src: CanvasImageSource & { width: number; height: number }) {
    try {
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 64;
      const x = c.getContext("2d", { willReadFrequently: true });
      if (!x) return;
      x.drawImage(src, 0, 0, src.width, src.height, 0, 0, 64, 64);
      const part = Math.min(1, this.world.groundY / this.world.h);
      const avg = (y0: number, y1: number) => {
        const d = x.getImageData(0, y0, 64, Math.max(1, y1 - y0)).data;
        let r = 0;
        let g = 0;
        let b = 0;
        let n = 0;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 128) continue;
          r += d[i];
          g += d[i + 1];
          b += d[i + 2];
          n++;
        }
        return n ? [r / n, g / n, b / n] : null;
      };
      const mix = (c3: number[] | null, grey: number, k: number, lift: number) => {
        if (!c3) return null;
        // (pulled towards a neutral so a loud wall doesn't make a loud floor, and kept light enough to see boards)
        const v = c3.map((ch) => Math.min(255, Math.max(0, (ch * k + grey * (1 - k)) * lift)));
        return ((v[0] | 0) << 16) | ((v[1] | 0) << 8) | (v[2] | 0);
      };
      const foot = (64 * part) | 0;
      this.floorCol = mix(avg(Math.max(0, foot - 7), foot), 84, 0.62, 1.12) ?? this.floorCol;
      this.ceilCol = mix(avg(0, 6), 40, 0.6, 0.72) ?? this.ceilCol;
    } catch {
      /* can't read it back: the plain colours stay */
    }
  }

  private draw() {
    const g = this.lx;
    const w = this.world;
    const gy = w.groundY;
    const ex = this.ex;
    const ey = Math.min(this.ey, gy - 6);
    const dir = this.dir;
    const now = this.sc.time.now;
    const hy = VH / 2 + this.pitch * 0.5 + Math.sin(this.bob) * 1.2 + this.hand.view() + (this.sword?.view() ?? 0) - this.specials.lookDown * 44;
    this.hy2 = hy * 2;
    const gaps = w.gaps();
    const inGap = (x: number) => {
      for (const [a, b] of gaps) if (x > a && x < b) return true;
      return x < 0 || x > w.w ? false : false;
    };
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.imageSmoothingEnabled = false;
    // the far end of the room, lost in the gloom
    g.fillStyle = "#0b0810";
    g.fillRect(0, 0, VW, VH);
    // the ceiling (the top of the 2D room) and its beams
    const up = ey + 20;
    for (let y = 0; y < hy && y < VH; y++) {
      const d = (up * F) / (hy - y);
      if (d > FAR) continue;
      const X = ex + dir * d;
      const beam = ((((X / 30) | 0) % 8) + 8) % 8 === 0;
      const panel = ((((X / 120) | 0) % 2) + 2) % 2;
      const m = fog(d);
      g.fillStyle = rgb(this.ceilCol, m * (beam ? 1.55 : panel ? 1 : 0.86));
      const hw = (HW * F) / d;
      g.fillRect(CX - hw, y, hw * 2, 1);
      // a girder down each side and one along the middle
      g.fillStyle = rgb(this.ceilCol, m * 0.55);
      for (const lat of [-0.62, 0, 0.62]) g.fillRect((CX + lat * hw) | 0, y, Math.max(1, (hw / 46) | 0), 1);
    }
    // the floor, row by row: boards across the room, and the pits where the 2D room has them
    const drop = gy - ey;
    for (let y = Math.max(0, Math.ceil(hy) + 1); y < VH; y++) {
      const d = (drop * F) / (y - hy);
      if (d > FAR) continue;
      const X = ex + dir * d;
      const hw = (HW * F) / d;
      const m = fog(d);
      let solid = false;
      if (X < 0 || X > w.w) g.fillStyle = "#050406";
      else if (inGap(X)) {
        // down in the pit: whatever's in it lies a little lower, with the pit's own walls round it
        const d2 = ((drop + 26) * F) / (y - hy);
        const X2 = ex + dir * d2;
        if (inGap(X2)) {
          const rip = Math.sin(X2 * 0.09 + now / 260) * 0.12 + Math.sin(X2 * 0.31 - now / 170) * 0.06;
          g.fillStyle = rgb(w.pitColor, Math.max(0.2, fog(d2) * (1.05 + rip)));
        } else g.fillStyle = rgb(0x1a120c, m);
      } else {
        const board = ((((X / 40) | 0) % 2) + 2) % 2;
        const seam = (((X % 40) + 40) % 40) < 1.6 + d / 260;
        const edge = gaps.some(([a, b]) => Math.abs(X - a) < 5 || Math.abs(X - b) < 5);
        g.fillStyle = edge ? rgb(0xf2c94c, m) : rgb(this.floorCol, m * (seam ? 0.62 : board ? 1 : 0.88));
        solid = !edge;
      }
      g.fillRect(CX - hw, y, hw * 2, 1);
      if (solid) {
        // the joins that run the length of the room, and a worn, lighter strip down the middle where everyone walks
        g.fillStyle = rgb(this.floorCol, m * 1.05);
        g.fillRect((CX - hw * 0.16) | 0, y, Math.max(1, (hw * 0.32) | 0), 1);
        g.fillStyle = rgb(this.floorCol, m * 0.6);
        for (const lat of [-0.66, -0.33, 0.33, 0.66]) g.fillRect((CX + lat * hw) | 0, y, 1, 1);
      }
    }
    // the walls: the room's backdrop, painted down both sides
    if (!this.tile && w.tower) {
      const t = w.tower();
      const src = t && this.sc.textures.exists(t.key) ? this.sc.textures.get(t.key).getSourceImage() : null;
      if (t && (src instanceof HTMLImageElement || src instanceof HTMLCanvasElement) && src.width > 1) {
        this.tile = src;
        this.tileW = src.width;
        this.tileH = src.height;
        this.tileS = t.scale || 1;
        this.tones(src);
        // (the 2D tower is seen from across the room in the dark; close to, its stone is lit by you)
        try {
          const c = document.createElement("canvas");
          c.width = src.width;
          c.height = src.height;
          const x = c.getContext("2d", { willReadFrequently: true });
          if (x && src.width * src.height <= 1 << 20) {
            x.drawImage(src, 0, 0);
            const im = x.getImageData(0, 0, c.width, c.height);
            const d = im.data;
            for (let i = 0; i < d.length; i += 4) {
              d[i] = Math.min(255, d[i] * 1.9 + 8);
              d[i + 1] = Math.min(255, d[i + 1] * 1.9 + 6);
              d[i + 2] = Math.min(255, d[i + 2] * 1.9 + 10);
            }
            x.putImageData(im, 0, 0);
            this.tile = c;
          }
        } catch {
          /* can't read it back: the wall stays as dark as it's drawn */
        }
      }
    }
    const tile = this.tile;
    const tw = this.tileW;
    const th = this.tileH;
    const ts = this.tileS;
    // (one screen column of a tiled wall `d` away, whose picture column is `u`)
    const tiled = (sx: number, d: number, u: number, y0: number, y1: number, dim: number) => {
      let y = Math.max(0, y0);
      const yb = Math.min(VH, y1);
      const per = (ts * F) / d;
      while (y < yb) {
        const Y = ey + ((y - hy) * d) / F;
        const v = (((Y / ts) % th) + th) % th;
        const seg = Math.max(0.5, Math.min(yb - y, (th - v) * per));
        g.drawImage(tile!, u | 0, v, 1, Math.max(0.01, seg / per), sx, y, 1, seg + 0.5);
        y += seg;
      }
      g.fillStyle = `rgba(8,6,12,${dim.toFixed(3)})`;
      g.fillRect(sx, Math.max(0, y0), 1, yb - Math.max(0, y0));
    };
    // (nose to the end wall, it still stands a step off: stone, not four huge squares)
    const endD = Math.max(70, dir > 0 ? w.w - ex : ex);
    const bg = this.bg;
    const part = Math.min(1, gy / w.h);
    const scale = this.bgH / w.h;
    for (let sx = 0; sx < VW; sx++) {
      const off = Math.abs(sx + 0.5 - CX);
      // (a tower has an end wall to fill the middle with; a long room's far end is lost in the gloom)
      if (off < 6 && !tile) continue;
      const d = (HW * F) / off;
      if (d > FAR && !tile) continue;
      const X = ex + dir * d;
      const top = hy - (up * F) / d;
      const bot = hy + (drop * F) / d;
      if (X < 0 || X > w.w) {
        if (tile) {
          // the tower's end wall, square on
          const z = ((sx + 0.5 - CX) * endD) / F;
          tiled(sx, endD, ((((z + HW) / ts) % tw) + tw) % tw, hy - (up * F) / endD, hy + (drop * F) / endD, 1 - fog(endD) * 0.62);
          continue;
        }
        g.fillStyle = "#050406";
        g.fillRect(sx, top, 1, bot - top);
        continue;
      }
      if (tile) {
        tiled(sx, d, (((X / ts) % tw) + tw) % tw, top, bot, 1 - fog(d) * 0.9);
      } else if (bg) {
        const u = (((X * scale) % this.bgW) + this.bgW) % this.bgW;
        if (w.sky !== undefined) {
          g.fillStyle = rgb(w.sky, 1);
          g.fillRect(sx, top, 1, bot - top);
        }
        g.drawImage(bg, u | 0, 0, 1, this.bgH * part, sx, top, 1, bot - top);
        const dark = 1 - fog(d) * 0.92;
        g.fillStyle = `rgba(8,6,12,${dark.toFixed(3)})`;
        g.fillRect(sx, top, 1, bot - top);
      } else {
        const stripe = ((((X / 120) | 0) % 2) + 2) % 2;
        g.fillStyle = rgb(stripe ? 0x5a4a66 : 0x4c3e58, fog(d));
        g.fillRect(sx, top, 1, bot - top);
      }
    }
    // everything standing in the room, farthest first
    const things: Thing[] = [];
    const depth = (x: number) => (x - ex) * dir;
    const px = (z: number, d: number) => CX + (z * F) / d;
    const py = (y: number, d: number) => hy + ((y - ey) * F) / d;
    const quad = (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) => {
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.lineTo(x2, y2);
      g.lineTo(x3, y3);
      g.closePath();
      g.fill();
    };
    const plat = PLAT[w.style ?? ""] ?? PLAT[""];
    for (const s of w.slabs()) {
      let near = dir > 0 ? s.x0 - ex : ex - s.x1;
      const far = dir > 0 ? s.x1 - ex : ex - s.x0;
      if (far < NEAR) continue;
      const inside = near < NEAR;
      if (inside) near = NEAR;
      // (a platform is a catwalk down the middle, so you can see past it; a press fills most of the room)
      const hw = s.kind === 2 ? 9 : s.kind === 1 ? HW * 0.82 : HW * 0.46;
      things.push({
        far,
        draw: () => {
          const pal = s.kind === 1 ? PRESS : s.kind === 2 ? ROD : plat;
          // a flat face of it (its top, or the underside you walk beneath), row by row so its slats stay put as you move
          const deck = (yw: number, under: boolean) => {
            const ya = py(yw, near);
            const yb = py(yw, far);
            const y0 = Math.max(0, Math.ceil(Math.min(ya, yb)));
            const y1 = Math.min(VH - 1, Math.floor(Math.max(ya, yb)));
            for (let y = y0; y <= y1; y++) {
              if (Math.abs(y - hy) < 0.5) continue;
              const d = ((yw - ey) * F) / (y - hy);
              if (d < near - 1 || d > far + 1) continue;
              const X = ex + dir * d;
              const m = fog(d) * (under ? 0.62 : 1.12);
              const w2 = (hw * F) / d;
              // (far off the slats are finer than a row: one even shade, not a shimmer)
              const fine = (d * d) / (Math.abs(yw - ey) * F) > pal.slat * 0.5;
              const local = ((X % pal.slat) + pal.slat) % pal.slat;
              const beam = !fine && local < Math.max(2, pal.slat * 0.2);
              if (s.kind === 1) {
                // the press's foot: black and yellow, so you know not to stand under it
                const n = 8;
                for (let i = 0; i < n; i++) {
                  g.fillStyle = rgb((i + ((X / 24) | 0)) % 2 ? 0x111111 : 0xf2c94c, m * 1.3);
                  g.fillRect(CX - w2 + (i * w2 * 2) / n, y, (w2 * 2) / n + 0.5, 1);
                }
                continue;
              }
              g.fillStyle = rgb(under ? pal.face : pal.top, m * (fine ? 0.95 : beam ? (under ? 1.5 : 0.62) : 1));
              g.fillRect(CX - w2, y, w2 * 2, 1);
              if (s.kind !== 0) continue;
              // its edges picked out, and underneath the girder it hangs on
              const e = Math.max(1, w2 * 0.07);
              g.fillStyle = rgb(pal.trim, m * (under ? 0.7 : 1));
              g.fillRect(CX - w2, y, e, 1);
              g.fillRect(CX + w2 - e, y, e, 1);
              if (under) {
                g.fillStyle = rgb(pal.face, m * 0.45);
                g.fillRect(CX - w2 * 0.1, y, w2 * 0.2, 1);
              } else if (!fine && !beam) {
                // grating: light through the gaps
                g.fillStyle = rgb(pal.top, m * 0.8);
                for (const lat of [-0.5, 0, 0.5]) g.fillRect((CX + lat * w2) | 0, y, 1, 1);
              }
            }
          };
          if (s.kind === 1 && s.warn) {
            // where it's about to come down
            g.fillStyle = `rgba(255,40,40,${(0.3 + 0.2 * Math.sin(now / 60)).toFixed(2)})`;
            quad(px(-hw, near), py(gy, near), px(hw, near), py(gy, near), px(hw, far), py(gy, far), px(-hw, far), py(gy, far));
          }
          if (ey < s.y0) deck(s.y0, false);
          else if (ey > s.y1) deck(s.y1, true);
          if (inside) return;
          const x0 = px(-hw, near);
          const x1 = px(hw, near);
          const y0 = py(s.y0, near);
          const y1 = py(s.y1, near);
          const m = fog(near);
          const fr = s.head?.frame;
          if (s.kind === 1 && fr) {
            // the press itself, end on
            try {
              g.drawImage(fr.source.image as CanvasImageSource, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, x0, y0, x1 - x0, y1 - y0);
            } catch {
              g.fillStyle = rgb(pal.top, m);
              g.fillRect(x0, y0, x1 - x0, y1 - y0);
            }
            if (s.label) {
              const fs = Math.max(6, Math.min(40, (y1 - y0) * 0.13)) | 0;
              g.font = `${fs}px Impact, sans-serif`;
              g.textAlign = "center";
              g.textBaseline = "middle";
              g.lineWidth = Math.max(1, fs / 5);
              g.strokeStyle = "#111827";
              g.strokeText(s.label, (x0 + x1) / 2, y0 + (y1 - y0) * 0.72);
              g.fillStyle = "#fff";
              g.fillText(s.label, (x0 + x1) / 2, y0 + (y1 - y0) * 0.72);
            }
            if (m < 0.98) {
              g.fillStyle = `rgba(8,6,12,${(1 - m).toFixed(3)})`;
              g.fillRect(x0, y0, x1 - x0, y1 - y0);
            }
          } else if (s.kind === 1) {
            g.fillStyle = rgb(pal.top, m);
            g.fillRect(x0, y0, x1 - x0, y1 - y0);
            const n = 10;
            const sw = (x1 - x0) / n;
            const fh = Math.max(1, (y1 - y0) * 0.22);
            for (let i = 0; i < n; i++) {
              g.fillStyle = rgb(i % 2 ? 0x111111 : 0xf2c94c, m);
              g.fillRect(x0 + i * sw, y1 - fh, sw + 0.5, fh);
            }
          } else if (s.kind === 2) {
            // the rod: a round steel bar, with a collar where it meets the press
            const ww = x1 - x0;
            g.fillStyle = rgb(pal.face, m);
            g.fillRect(x0, y0, ww, y1 - y0);
            g.fillStyle = rgb(pal.top, m * 1.25);
            g.fillRect(x0 + ww * 0.28, y0, Math.max(1, ww * 0.22), y1 - y0);
            g.fillStyle = rgb(pal.face, m * 0.55);
            g.fillRect(x0 + ww * 0.82, y0, Math.max(1, ww * 0.18), y1 - y0);
            const ch = Math.max(2, ww * 0.9);
            g.fillStyle = rgb(0x374151, m);
            g.fillRect(x0 - ww * 0.5, y1 - ch, ww * 2, ch);
            g.fillStyle = rgb(0x9ca3af, m);
            g.fillRect(x0 - ww * 0.5, y1 - ch, ww * 2, Math.max(1, ch * 0.3));
          } else {
            // the end of a platform: a lipped beam with its bolts
            const hh = Math.max(2, y1 - y0);
            g.fillStyle = rgb(pal.face, m);
            g.fillRect(x0, y0, x1 - x0, hh);
            g.fillStyle = rgb(pal.trim, m);
            g.fillRect(x0, y0, x1 - x0, Math.max(1, hh * 0.24));
            g.fillStyle = rgb(pal.face, m * 0.5);
            g.fillRect(x0, y0 + hh * 0.8, x1 - x0, Math.max(1, hh * 0.2));
            if (hh > 5) {
              g.fillStyle = rgb(pal.top, m * 1.3);
              const n = 5;
              const r = Math.max(1, hh * 0.12);
              for (let i = 0; i < n; i++) g.fillRect(x0 + ((i + 0.5) * (x1 - x0)) / n - r, y0 + hh * 0.52 - r, r * 2, r * 2);
            }
          }
        },
      });
    }
    for (const v of w.vents()) {
      const d = depth(v.x);
      if (d < NEAR || !v.on) continue;
      things.push({
        far: d,
        draw: () => {
          const k = F / d;
          const base = py(gy, d);
          const n = v.on === 2 ? 9 : 3;
          for (let i = 0; i < n; i++) {
            const t = (now / (v.on === 2 ? 420 : 900) + i / n) % 1;
            const r = (v.on === 2 ? 26 + t * 40 : 8 + t * 10) * k;
            const y = base - t * (v.on === 2 ? gy - 30 : 60) * k;
            const x = CX + Math.sin(i * 2.4 + now / 300) * (v.on === 2 ? 30 : 10) * k;
            g.fillStyle = `rgba(241,245,249,${((v.on === 2 ? 0.5 : 0.3) * (1 - t)).toFixed(3)})`;
            g.beginPath();
            g.ellipse(x, y, r, r * 0.8, 0, 0, Math.PI * 2);
            g.fill();
          }
        },
      });
    }
    // rocked by the shot that just landed on it (signed: which way)
    const jolt = (o: object) => {
      const hgot = this.hits.get(o);
      const t = hgot ? now - hgot.at : 999;
      return hgot && t >= 0 && t < 180 ? (1 - t / 180) * hgot.by * hgot.side : 0;
    };
    const sprite = (o: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite, z: number, grow = 1, rock = false, cap = 0, hold = 0) => {
      const d0 = depth(o.x);
      // (nothing is drawn right up against your face: a shot leaving the gun would fill the screen)
      if (d0 < (hold ? NEAR : 34) || d0 > FAR || !o.visible || !o.frame) return;
      // (and whatever's on top of you is held at arm's length, or it's a screen of six pixels)
      const d = Math.max(d0, hold);
      things.push({
        far: d0,
        draw: () => {
          const k = F / d;
          const fr = o.frame;
          const src = fr.source.image as CanvasImageSource;
          // (a shot is small however near it is: uncapped, one about to land is a wall of four pixels)
          const kk = cap ? Math.min(k * grow, cap) : k * grow;
          const ww = Math.abs(o.displayWidth) * kk;
          const hh = Math.abs(o.displayHeight) * kk;
          const bottom = py(o.y + (1 - (o.originY ?? 0.5)) * Math.abs(o.displayHeight), d) + (cap ? (hh - Math.abs(o.displayHeight) * k * grow) / 2 : 0);
          g.globalAlpha = Math.min(1, o.alpha) * (cap ? Math.max(0.5, Math.min(1, (d - 34) / 60)) : 1);
          const j = rock ? jolt(o) : 0;
          g.save();
          g.translate(px(z, d), bottom);
          if (j) g.rotate(j * 0.05);
          try {
            g.drawImage(src, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, -ww / 2, -hh, ww, hh);
          } catch {
            /* not drawable */
          }
          g.restore();
          g.globalAlpha = 1;
        },
      });
    };
    for (const e of w.enemies()) {
      if (e.dead || !e.visible) continue;
      const d = depth(e.x);
      if (d < NEAR || d > FAR) continue;
      const z = this.lane(e, HW * 0.62);
      const eb = e.body as Phaser.Physics.Arcade.Body | null;
      const vx = eb ? eb.velocity.x : 0;
      // (coming at you unless it's plainly going the other way)
      const away = vx * dir > 30;
      let lk = this.looks.get(e);
      if (!lk) {
        lk = { alt: (Math.random() * (bodyAlts(e.texture.key) + 1)) | 0, tall: 0.92 + Math.random() * 0.18, flip: Math.random() < 0.5 };
        this.looks.set(e, lk);
      }
      const look = lk;
      const cell = bodyCell(e.texture.key, away ? 4 : 0, Math.abs(vx) > 12 ? Math.floor(now / 95) : 0, look.alt);
      if (!cell) {
        sprite(e, z, 1, true, 0, CLOSE);
        continue;
      }
      things.push({
        far: d,
        draw: () => {
          const dv = Math.max(d, CLOSE);
          const k = F / dv;
          const hh = Math.abs(e.displayHeight) * 0.95 * k * look.tall;
          const ww = (cell.w / cell.h) * hh;
          const bottom = py(e.y + (1 - (e.originY ?? 0.5)) * Math.abs(e.displayHeight), dv);
          const x = px(z, dv);
          g.fillStyle = "rgba(0,0,0,0.35)";
          g.beginPath();
          g.ellipse(x, py(gy, dv), ww * 0.42, Math.max(1, ww * 0.1), 0, 0, Math.PI * 2);
          g.fill();
          g.imageSmoothingEnabled = k * (Math.abs(e.displayHeight) / cell.h) < 1;
          const j = jolt(e);
          g.save();
          g.translate(x, bottom);
          if (j) g.rotate(j * 0.1);
          if (look.flip) g.scale(-1, 1);
          g.drawImage(cell.img, cell.x, cell.y, cell.w, cell.h, -ww / 2, -hh, ww, hh);
          g.restore();
          g.imageSmoothingEnabled = false;
          if (e.hp < e.maxHp && e.hp > 0) {
            g.fillStyle = "#111";
            g.fillRect(x - 14, bottom - hh - 5, 28, 3);
            g.fillStyle = "#ef4444";
            g.fillRect(x - 14, bottom - hh - 5, 28 * Math.max(0, e.hp / e.maxHp), 3);
          }
        },
      });
    }
    for (const sh of w.shots()) sprite(sh.spr, sh.o.owner === "enemy" ? this.lane(sh.spr, HW * 0.2) : 14 * Math.max(0, 1 - depth(sh.spr.x) / 160), 1.5, false, 3);
    for (const pk of w.pickups()) sprite(pk.spr, this.lane(pk.spr, HW * 0.5), 1.2);
    for (const f of this.fx.list) {
      const d = depth(f.x);
      if (d < NEAR || d > FAR) continue;
      things.push({ far: d - 2, draw: () => this.fx.draw(g, f, px(f.z, d), py(f.y, d), F / d, 0, 1) });
    }
    const door = w.door();
    if (door) sprite(door, 0, 1.4);
    const shut = door && w.exitOpen() && this.doorway.open < 1 ? this.doorway.frame() : null;
    if (door && shut) {
      // unlocked but not open yet: a shut door over the open one, its leaves swinging back as you come up to it
      const d0 = depth(door.x);
      if (d0 >= 34 && d0 <= FAR && door.visible)
        things.push({
          far: d0 - 0.5,
          draw: () => {
            const k = (F / d0) * 1.4;
            const ww = Math.abs(door.displayWidth) * k;
            const hh = Math.abs(door.displayHeight) * k;
            const bottom = py(door.y + (1 - (door.originY ?? 0.5)) * Math.abs(door.displayHeight), d0);
            const cx = px(0, d0);
            const wide = (ww / 2) * this.doorway.width;
            const im = shut.source.image as CanvasImageSource;
            const hw = shut.cutWidth / 2;
            try {
              g.drawImage(im, shut.cutX, shut.cutY, hw, shut.cutHeight, cx - ww / 2, bottom - hh, wide, hh);
              g.drawImage(im, shut.cutX + hw, shut.cutY, hw, shut.cutHeight, cx + ww / 2 - wide, bottom - hh, wide, hh);
            } catch {
              /* not drawable */
            }
            if (this.doorway.open > 0) {
              // (they darken as they turn away)
              g.fillStyle = `rgba(0,0,0,${0.45 * this.doorway.open})`;
              g.fillRect(cx - ww / 2, bottom - hh, wide, hh);
              g.fillRect(cx + ww / 2 - wide, bottom - hh, wide, hh);
            }
          },
        });
    }
    things.sort((a, b) => b.far - a.far);
    for (const t of things) t.draw();
    // up to the screen: doubled, then the hand, the sight and the rest at full size
    const h = this.hx;
    h.setTransform(1, 0, 0, 1, 0, 0);
    h.globalAlpha = 1;
    h.imageSmoothingEnabled = false;
    if (this.spin > 0) {
      // turning round: the old view slides off one way as the new one comes in
      const s = this.spin * this.spin;
      h.fillStyle = "#0b0810";
      h.fillRect(0, 0, SW, SH);
      h.drawImage(this.lo, 0, 0, VW, VH, -dir * s * SW, 0, SW, SH);
    } else h.drawImage(this.lo, 0, 0, VW, VH, 0, 0, SW, SH);
    this.specials.under(h);
    // (dying: whatever you were holding drops out of the picture, and the view goes down with you)
    const dead = this.death.active;
    const sink = dead ? this.death.hand(this.sc.time.now) : 0;
    if (sink < 500) {
      if (sink) h.translate(0, sink);
      if (!this.specials.handsBusy && !this.sword?.drawn) this.hand.draw(h, this.bob);
      if (this.sword && !this.specials.handsBusy) this.sword.draw(h);
      if (sink) h.setTransform(1, 0, 0, 1, 0, 0);
    }
    if (dead) {
      this.specials.over(h);
      this.death.warp(h, this.hi, this.sc.time.now);
      this.death.over(h, this.sc.time.now);
      return;
    }
    this.style?.draw(h, this.sc.time.now);
    this.specials.over(h);
    h.strokeStyle = "rgba(255,255,255,0.85)";
    h.lineWidth = 2;
    h.beginPath();
    h.moveTo(SW / 2 - 9, SH / 2);
    h.lineTo(SW / 2 - 3, SH / 2);
    h.moveTo(SW / 2 + 3, SH / 2);
    h.lineTo(SW / 2 + 9, SH / 2);
    h.moveTo(SW / 2, SH / 2 - 9);
    h.lineTo(SW / 2, SH / 2 - 3);
    h.moveTo(SW / 2, SH / 2 + 3);
    h.lineTo(SW / 2, SH / 2 + 9);
    h.stroke();
    if (this.hurt > 0) {
      h.fillStyle = `rgba(200,0,0,${(this.hurt * 0.35).toFixed(3)})`;
      h.fillRect(0, 0, SW, SH);
    }
    if (this.since < 9000) {
      h.globalAlpha = Math.min(1, (9000 - this.since) / 800);
      h.font = "12px monospace";
      h.textAlign = "center";
      h.fillStyle = "rgba(0,0,0,0.6)";
      h.fillRect(SW / 2 - 250, 198, 500, 40);
      h.fillStyle = "#fde68a";
      h.fillText("FIRST PERSON (trial)  ·  W forward  S back  ·  Space jumps  ·  A or D turns round", SW / 2, 214);
      h.fillText("mouse aims up and down  ·  C drops through a platform  ·  P for side-on", SW / 2, 230);
      h.globalAlpha = 1;
    }
  }

  /** You've died: the view goes down with you (`land`: how long until the body hits the floor). */
  die(gore: boolean, land: number) {
    this.death.begin(this.sc, gore, land);
  }

  /** The words the 2D death slams up, shown in here too. */
  dieSay(text: string, color: string, size: number, hold: number) {
    this.death.say(this.sc.time.now, text, color, size, hold);
  }
}
