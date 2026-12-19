import Phaser from "phaser";
import { G } from "../G";
import { isMobile } from "../mobile/flag";
import { lockCursor, overlayOpen, regrabLock } from "../systems/mouseLock";
import type { Controls } from "../combat/Controls";
import { FpGore } from "./fpGore";
import { FpBodies, type BodyPose, type Victim } from "./fpBodies";
import { FpFx, METAL_BOSSES, SPARKS } from "./fpFx";
import { FpHand } from "./fpHand";
import { KEY, WALLED, wallsFor, type WallPix } from "./fpWalls";
import { FpSpecials } from "./fpSpecials";
import { FpSword, type SwordWorld } from "./fpSword";
import { fpFoeArt, fpSide, type FoeLook } from "./fpFoes";
import { FpTown3d, fpPropModels } from "./fpTown3d";
import { FpStyle } from "./fpStyle";
import { FpHold } from "./fpHold";
import { fpSound } from "./fpSounds";
import { FpDoor } from "./fpDoor";
import { FpDeath } from "./fpDeath";

/**
 * First-person view of a top-down room (laptops only, off unless you switch it on with its key).
 *
 * The room itself doesn't change: the same 2D room keeps running underneath with the same rules, enemies and shots.
 * This only draws it from the lad's eyes, the old way: a small software picture (floor and ceiling cast row by row,
 * the walls and the tall props column by column) scaled up, with everything else standing in the room drawn over it
 * as cut-outs that face you. The floor and the back wall are photographed from the 2D room a few times a second, so
 * blood, pools, litter, warnings on the ground and the door show up here too.
 *
 * Nothing in here uses Math.random.
 */

/** The key that switches it on and off (not a bindable action; unused elsewhere). */
export const FP_KEY = "P";

/**
 * Per-room touches. `plain` is a stretch of the room's back wall (2D room x, from and to) with nothing one-off on it:
 * the other three walls, which the 2D room only shows as thin strips, are papered with it (without one they get the
 * room's plain wall tile). `sky` rooms are outdoors: no ceiling, low walls.
 */
const ROOMS: Record<string, { plain?: [number, number]; sky?: boolean; off?: boolean }> = {
  "wildern:0": { plain: [28, 196] },
  // out in the open: the Citadel's roof, and what's left of Krelford
  "citadel:7": { sky: true },
  "krelford_finale:0": { sky: true },
  "krelford_finale:1": { sky: true },
};

export const fpAllowed = (dungeon: string, room: number, side: boolean) => !isMobile() && !side && !ROOMS[`${dungeon}:${room}`]?.off;
/**
 * First person is for top-down dungeon rooms and nowhere else. The side-on rooms, the town, the Strip, the raid's
 * street and the club all have a working first-person view behind this switch, and it is off.
 */
const ELSEWHERE: boolean = false;
/** Side-on rooms that can be seen in first person too (gfx/fpSide.ts). */
/** Side-on rooms that stay side-on: none yet. (Rooms you climb, taller than they are long, always do.) */
const SIDE_OFF = new Set<string>([]);
/** Rooms you climb that have it all the same (the Citadel's two towers). */
const SIDE_TALL = new Set<string>(["citadel:2", "citadel:5"]);
export const fpSideAllowed = (dungeon: string, room: number, side: boolean, w = 2, h = 1) =>
  ELSEWHERE && !isMobile() && side && (w >= h * 1.5 || SIDE_TALL.has(`${dungeon}:${room}`)) && !SIDE_OFF.has(`${dungeon}:${room}`);
/** The town and the streets like it (laptops). */
export const fpTownAllowed = () => ELSEWHERE && !isMobile();
/** The club. */
export const fpClubAllowed = () => ELSEWHERE && !isMobile();
export const fpWanted = () => !!G.meta?.settings?.firstPerson;

const SW = 960;
const SH = 540;
/** The 3D picture is drawn at half size and doubled, for the chunky look (and the speed). */
const VW = 480;
const VH = 270;
/** Focal length in small-picture pixels (about a 77 degree view). */
const F = 300;
const F2 = F * 2;
export const EYE = 56;
/** Enemies keep their distance in the picture: one on top of you is drawn as if a couple of steps off, not as a wall. */
const SPACE = 150;
const WALL = 112;
/** The back wall's face in the 2D room: the top rows of the room picture. */
const FACE = 62;
/** A painted wall fills the part of the wall the back strip's tile does (56 of those rows); below it, the wall's foot. */
const KEYV = FACE / 56;
const NEAR = 30;
/** Litter that lies flat: part of the floor here, not a cut-out. */
/** Left alone, the view settles looking a little down (a level shot would be at head height). */
const REST = -20;
/** How far up or down you can look, in small-picture rows. */
const LOOK = 104;
const FLAT = /^ddk_paper/;
/** Everything the 2D room draws below this depth lies on the floor or the wall (its props start here). */
const STANDING = 6;
/** ...and from this depth up it's markers and labels, not things in the room. */
const TOPMOST = 862;
/** Lying flat whatever its depth (the town's puddles). */
const FLAT_ANY = /^hd_puddle/;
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
export type Foe = Phaser.GameObjects.Sprite & { hp: number; maxHp: number; dead?: boolean; isBoss?: boolean; hpBar?: Phaser.GameObjects.Graphics };

export interface FpWorld {
  player: () => { spr: Phaser.GameObjects.Sprite };
  enemies: () => Foe[];
  shots: () => Array<{ spr: Phaser.GameObjects.Image; o: { owner?: string } }>;
  pickups: () => Array<{ spr: Phaser.GameObjects.Image }>;
  obstacles: () => Phaser.GameObjects.GameObject[];
  controls: () => Controls;
  /** The room's way out, and whether it's open yet (it slides up when it opens). */
  door?: () => Phaser.GameObjects.Image | null;
  exitOpen?: () => boolean;
  /** Outdoors (the town): a sky down to the horizon, no walls, and the ground carries on past the edges. */
  open?: boolean;
  /** Everything the 2D scene draws below this depth lies flat (rooms: 6). */
  standing?: number;
  /** No gun in hand. */
  unarmed?: boolean;
  /** Things this view leaves out (markers that only make sense from above). */
  skip?: (o: object) => boolean;
  /** The "press this" prompt: shown at the foot of the screen in here. */
  prompt?: () => Phaser.GameObjects.Text | null;
  /** Which way the objective is (an angle in the 2D world), when there is one. */
  guide?: () => number | null;
  /** Outdoors: ground that buildings mustn't grow over (roads, squares, where people stand). */
  keepClear?: () => Array<{ x: number; y: number; w: number; h: number }>;
  /** Hurt an enemy (rooms you fight in): with this, there's a sword. */
  hurt?: (e: Foe, amount: number, opts: { crit?: boolean; knock?: number; angle?: number; source?: string }) => void;
  /** Outdoors: the ground only starts this far down the 2D picture (above it is the scene's backdrop): it carries on north from there. */
  groundTop?: number;
  /** Outdoors: how high up the 2D scene's layers the things standing in it go (a street with a night laid over it). */
  topmost?: number;
  /** A street fight: warning rings and bars drawn with shapes show too (on the ground, or hung where they're drawn). */
  marks?: boolean;
  /** Things in the air at chest height that aren't shots (a jet of fire). */
  floats?: () => object[];
  /** A picture of the far skyline, wrapped round the horizon (outdoors). */
  skyline?: string;
  /** Something of the scene's own is up over the view (a machine's panel): the mouse and keys are for that. */
  busy?: () => boolean;
  /** Knock an enemy's shot out of the air. */
  parry?: (sh: { spr: Phaser.GameObjects.Image }) => void;
  /** `dungeon:room`, as in ROOMS. */
  id: string;
  theme: string;
  w: number;
  h: number;
}

interface Item {
  o: Obj | null;
  t: number;
  s: number;
  kind: 0 | 1 | 2 | 4 | 5 | 6 | 7; // 0 standing sprite, 1 floating (shots, effects), 2 text, 4 a drop or chunk, 5 something shot off, 6 a gore animation, 7 a shape
  shadow: boolean;
  foe: Foe | null;
  bit: number;
  /** A sign: how far up off the ground it hangs. */
  up?: number;
}

/**
 * Something solid. A tall prop is a box with its 2D picture on the front (its footprint from its collision box);
 * crates are cubes with their face on every side, barrels are round. Ones lower than your eyes have a top.
 */
interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  h: number;
  spr: Phaser.GameObjects.Sprite | null;
  pic: Pix | null;
  round: boolean;
  cx: number;
  cy: number;
  r: number;
  top: number;
  /** The same face on every side (a crate), not a picture with plain sides. */
  cube: boolean;
  obj: { active: boolean };
  /** A building's own right, back and left walls (art/fp/bld), where it has them. */
  sides?: Array<Pix | null>;
  /** A building with a 3D model of its own (gfx/fpTown3d.ts): which. */
  mesh?: string;
  /** A prop with a model (you can walk into some of these: from inside one it isn't drawn at all). */
  prop?: boolean;
}

interface Pix {
  w: number;
  h: number;
  d: Uint32Array;
}

/**
 * A building's other three walls (right, back, left as the town sees it), drawn from its model and coloured to match
 * its picture. Fetched the first time the building is seen in first person; until then its sides are its picture again.
 */
const SIDES = new Map<string, Array<Pix | null>>();
function sidesFor(id: string): Array<Pix | null> {
  let had = SIDES.get(id);
  if (!had) {
    const made: Array<Pix | null> = [null, null, null];
    had = made;
    SIDES.set(id, made);
    ["r", "b", "l"].forEach((n, i) => {
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement("canvas");
          c.width = img.width;
          c.height = img.height;
          const x = c.getContext("2d", { willReadFrequently: true })!;
          x.drawImage(img, 0, 0);
          made[i] = { w: c.width, h: c.height, d: new Uint32Array(x.getImageData(0, 0, c.width, c.height).data.buffer) };
        } catch {
          /* stays its picture */
        }
      };
      img.src = `art/fp/bld/${id}_${n}.png`;
    });
  }
  return had;
}
/** How much bigger a building stands in first person than its 2D picture, where there's room for it. */
const BLD_GROW = 1.6;
const BLD_KEY = /^bld(?:3dp?)?_([A-Z_]+)$/;

const css = (c: number, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;

export class FirstPerson {
  yaw = -Math.PI / 2;
  /** Looking up and down: how far the horizon is moved, in small-picture pixels. */
  pitch = 0;
  px = 0;
  py = 0;
  private sc: Phaser.Scene;
  private world: FpWorld;
  private w: number;
  private h: number;
  private sky: boolean;
  private open: boolean;
  private standing: number;
  private topmost: number;
  /** The far skyline outdoors, all the way round: how high it stands, and whether a window is lit. */
  private ridge = new Uint8Array(1024);
  private skyPic: Pix | null = null;
  private readable = false;
  private wallH: number;
  /** The room's own painted walls (gfx/fpWalls.ts), where it has them: back, right, behind, left. */
  private walls: Array<WallPix | null> | null = null;
  /** The 2D room's back-wall strip, and what it looked like before it was swapped for the key colour. */
  private backStrip: Phaser.GameObjects.TileSprite | null = null;
  private keyed: { key: string; sx: number; sy: number; tint: number | null } | null = null;
  private hi: HTMLCanvasElement;
  private hx: CanvasRenderingContext2D;
  private lo: HTMLCanvasElement;
  private lx: CanvasRenderingContext2D;
  private frame: ImageData;
  private buf: Uint32Array;
  private zbuf = new Float32Array(VW);
  /** The nearest low solid in each column (how far, and the row its top starts at): things behind it show above that. */
  private lowZ = new Float32Array(VW);
  private lowTop = new Int16Array(VW);
  private hitL = new Float32Array(8);
  private hitT = new Float32Array(8);
  private hitI = new Int32Array(8);
  private hitF = new Int32Array(8);
  private tex: Phaser.Textures.CanvasTexture;
  private img: Phaser.GameObjects.Image;
  private cam: Phaser.Cameras.Scene2D.Camera;
  private rt: Phaser.GameObjects.RenderTexture;
  /** The room picture is taken at this scale (big rooms at half size). */
  private ss = 1;
  private sw: number;
  private sh: number;
  private bytes: Uint8Array;
  private snap: Uint32Array;
  private snapOk = false;
  private lastSnap = -1e9;
  private lastFull = -1e9;
  private sig = 0;
  private ceil!: Uint32Array;
  private light!: Uint8Array;
  private cw = 0;
  private ch = 0;
  private tile!: Uint32Array;
  private tw = 1;
  private th = 1;
  /** Tile pixels per step along a wall. */
  private tu = 1;
  private scratch = document.createElement("canvas");
  private scx = this.scratch.getContext("2d")!;
  private pix = new Map<string, Pix>();
  private boxes: Box[] = [];
  private boxed = new Set<Obj>();
  private lastBoxes = -1e9;
  private items: Item[] = [];
  private mouseTurn = 0;
  private mouseLook = 0;
  private onMouse: (e: MouseEvent) => void;
  private onLock: () => void;
  private onKey: (e: KeyboardEvent) => void;
  private grabbedAt = 0;
  private death = new FpDeath();
  /** How see-through each thing on the floor was when the floor was last photographed. */
  private alphaAt = new WeakMap<object, number>();
  /** How long a photograph of the floor has been taking on this machine (ms). */
  private snapCost = 0;
  private keys: { l: Phaser.Input.Keyboard.Key; r: Phaser.Input.Keyboard.Key; u: Phaser.Input.Keyboard.Key; d: Phaser.Input.Keyboard.Key } | null = null;
  private bob = 0;
  private since = 0;
  private lookedAt = -1e9;
  private gone = false;
  private gore: FpGore;
  private bodies: FpBodies;
  private fx = new FpFx();
  private specials!: FpSpecials;
  /** The town's buildings as 3D models (outdoors only). */
  private town3d: FpTown3d | null = null;
  /** The style meter (rooms you fight in). */
  style: FpStyle | null = null;
  private hpWas = 0;
  /** The room held still for an instant as the blade goes through something. */
  private holder: FpHold;
  /** A fart is seen from behind: how far back out of your head the eye is, this frame. */
  private back = 0;
  private hy2 = SH / 2;
  private bossHit = new WeakMap<object, { at: number; side: number; by: number }>();
  /** How steeply each of your shots was fired (up positive), by its picture. */
  private slopes = new WeakMap<object, number>();
  private hand: FpHand;
  private sword: FpSword | null = null;
  private blade: SwordWorld = { strike: (r, a, s, d) => this.slashAll(r, a, s, d), parry: (r, a) => this.parryAll(r, a) };
  private flying = new WeakMap<object, number>();
  private looks = new Map<string, FoeLook | null>();
  private smooth = new Map<string, HTMLCanvasElement | null>();
  private faces = new Map<string, Pix>();
  /** The way out: 0 shut, 1 open; it slides up into the wall in between. */
  private doorway: FpDoor;
  private leafOpen: Pix | null = null;
  private leaf: Pix | null = null;

  constructor(sc: Phaser.Scene, world: FpWorld) {
    this.sc = sc;
    this.world = world;
    this.w = world.w;
    this.h = world.h;
    this.open = !!world.open;
    this.sky = this.open || !!ROOMS[world.id]?.sky;
    this.standing = world.standing ?? STANDING;
    this.topmost = world.topmost ?? (this.open ? 3000 : TOPMOST);
    this.wallH = this.sky ? 58 : WALL;
    if (this.open) {
      // rolling hills with a few far-off blocks, the same every time
      let seed = 0x2f6e2b1;
      const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
      for (let i = 0; i < 1024; i++) this.ridge[i] = 9 + Math.sin(i * 0.0245) * 5 + Math.sin(i * 0.0859 + 1.3) * 3;
      for (let n = 0; n < 46; n++) {
        const at = (rnd() * 1024) | 0;
        const wide = 5 + ((rnd() * 12) | 0);
        const tall = 14 + ((rnd() * 22) | 0);
        for (let i = 0; i < wide; i++) this.ridge[(at + i) & 1023] = Math.max(this.ridge[(at + i) & 1023], tall);
      }
    }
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
    // (a big room's picture is taken at half size, since it's retaken as things change; the town's hardly ever is)
    this.ss = this.w * this.h > (this.open ? 4_000_000 : 1_700_000) ? 0.5 : 1;
    this.sw = Math.round(this.w * this.ss);
    this.sh = Math.round(this.h * this.ss);
    this.rt = sc.make.renderTexture({ x: 0, y: 0, width: this.sw, height: this.sh }, false);
    if (this.ss !== 1) {
      this.rt.camera.setZoom(this.ss);
      this.rt.camera.setScroll((this.w * (1 - this.ss)) / 2, (this.h * (1 - this.ss)) / 2);
    }
    this.bytes = new Uint8Array(this.sw * this.sh * 4);
    this.snap = new Uint32Array(this.bytes.buffer);
    // start out facing up the room, towards its door
    const ps = world.player().spr;
    const body = ps.body as Phaser.Physics.Arcade.Body | null;
    this.px = body ? body.center.x : ps.x;
    this.py = body ? body.center.y : ps.y;
    this.yaw = Math.atan2(FACE - this.py, this.w / 2 - this.px);
    if (this.open) {
      // outdoors: the way you were last walking
      const a = (world.controls() as unknown as { lastMoveAngle?: number }).lastMoveAngle;
      this.yaw = typeof a === "number" && isFinite(a) && a !== 0 ? a : -Math.PI / 2;
    }
    this.onMouse = (e) => {
      // (the first movement after the mouse is grabbed can be a jump from wherever it was: let it settle)
      const locked = document.pointerLockElement === sc.game.canvas;
      // (not grabbed, say after Esc: the mouse still turns you while it's over the game)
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
    window.addEventListener("mousemove", this.onMouse);
    window.addEventListener("keydown", this.onKey);
    document.addEventListener("pointerlockchange", this.onLock);
    const kb = sc.input.keyboard;
    if (kb) this.keys = { l: kb.addKey("LEFT", true), r: kb.addKey("RIGHT", true), u: kb.addKey("UP", true), d: kb.addKey("DOWN", true) };
    lockCursor.hide = true;
    lockCursor.scene = sc.scene.key;
    lockCursor.busy = world.busy ?? null;
    this.readable = !!world.groundTop;
    if (world.skyline && sc.textures.exists(world.skyline)) this.skyPic = this.pixels(sc.textures.getFrame(world.skyline));
    world.controls().fp = {
      yaw: this.yaw,
      point: () => ({ x: this.px + Math.cos(this.yaw) * 200, y: this.py + Math.sin(this.yaw) * 200 }),
    };
    this.buildTile();
    this.walls = this.open ? null : wallsFor(world.id);
    this.buildCeiling();
    this.gore = new FpGore(this.w, this.h, this.cw, this.ch, this.wallH);
    this.bodies = new FpBodies(this.gore, this.fx);
    // rooms you fight in keep score of how you go about it
    if (world.hurt) {
      this.style = new FpStyle();
      this.bodies.onEvent = (kind) => this.style?.add(kind, this.sword?.drawn ? "sword" : ((G.s?.gun as string | undefined) ?? "blaster"), this.sc.time.now);
    }
    this.hpWas = G.s?.hp ?? 0;
    this.holder = new FpHold(sc);
    FpFx.warm();
    this.pitch = REST;
    this.doorway = new FpDoor(sc);
    if (sc.textures.exists("p_door_locked")) this.leaf = this.pixels(sc.textures.getFrame("p_door_locked"));
    this.hand = new FpHand(sc);
    this.sword = world.hurt && !world.unarmed ? new FpSword(sc) : null;
    this.specials = new FpSpecials(sc, () => world.player() as unknown as { superUntil?: number }, (x, y) => this.project(x, y));
    if (this.open) this.town3d = new FpTown3d(VW, VH, F, EYE);
    sc.events.on("postupdate", this.step, this);
    sc.events.once("shutdown", this.destroy, this);
    this.step(0, 16);
  }

  /** Where a spot on the room's floor is on the screen (null: behind you). */
  private project(x: number, y: number): { sx: number; sy: number } | null {
    const dx = x - this.px;
    const dy = y - this.py;
    const t = dx * Math.cos(this.yaw) + dy * Math.sin(this.yaw);
    if (t < NEAR) return null;
    const s = -dx * Math.sin(this.yaw) + dy * Math.cos(this.yaw);
    return { sx: SW / 2 + (s * F2) / t, sy: this.hy2 + ((EYE - 30) * F2) / t };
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

  /**
   * A shot of yours has just landed on an enemy: where on it (from how high you were aiming and which side of it the
   * shot came in) decides what it does. Says how many times harder it hits (a head counts for more).
   */
  struck(e: Foe, sh: { spr: { x: number; y: number }; o: { damage?: number } }): number {
    const d = Math.hypot(e.x - this.px, e.y - this.py);
    const slope = this.slopes.get(sh.spr) ?? this.pitch / F;
    const z = EYE + slope * d;
    const rx = -Math.sin(this.yaw);
    const ry = Math.cos(this.yaw);
    const half = Math.max(6, Math.abs(e.displayWidth) * 0.3);
    const off = ((sh.spr.x - e.x) * rx + (sh.spr.y - e.y) * ry) / half;
    if (e.isBoss && !e.dead) {
      // a boss doesn't come apart, but it does feel it: it rocks, and something comes off where the shot lands
      const now = this.sc.time.now;
      const dmg = sh.o.damage ?? 1;
      this.bossHit.set(e, { at: now, side: off < 0 ? -1 : 1, by: Math.min(1, 0.4 + (dmg / Math.max(1, e.maxHp)) * 40) });
      const metal = METAL_BOSSES.has((e as unknown as { bossId?: string }).bossId ?? "");
      const zz = Phaser.Math.Clamp(z, 6, Math.max(12, Math.abs(e.displayHeight) * 0.9));
      if (metal) this.fx.play("bloodhit", sh.spr.x, sh.spr.y, zz, 20 + Math.random() * 10, { pal: SPARKS, rot: (Math.random() - 0.5) * 2 });
      else if (G.meta?.settings?.gore !== false) {
        this.fx.play("bloodhit", sh.spr.x, sh.spr.y, zz, 24 + Math.random() * 14, { rot: (Math.random() - 0.5) * 1.2 });
        for (let i = 0; i < 3; i++) {
          const a2 = Math.random() * Math.PI * 2;
          const sp = 20 + Math.random() * 90;
          this.gore.drop(sh.spr.x, sh.spr.y, zz, Math.cos(a2) * sp, Math.sin(a2) * sp, 30 + Math.random() * 120, 1 + Math.random() * 1.4, 0);
        }
      }
      return 1;
    }
    return this.bodies.struck(e as unknown as Victim, z, off, sh.o.damage ?? 1, this.sc.time.now, G.meta?.settings?.gore !== false, sh.spr.x, sh.spr.y);
  }

  /** Your sword goes through everything in reach in front of you: how many it met. */
  private slashAll(reach: number, arc: number, side: number, base: number): number {
    const now = this.sc.time.now;
    const gore = G.meta?.settings?.gore !== false;
    const pl = this.world.player() as unknown as { dmg?: (b: number, now: number) => number };
    let n = 0;
    for (const e of [...this.world.enemies()]) {
      if (e.dead || !e.active) continue;
      const dx = e.x - this.px;
      const dy = e.y - this.py;
      const d = Math.hypot(dx, dy);
      const rad = (e as unknown as { radius?: number }).radius ?? 14;
      if (d > reach + rad) continue;
      // (right on top of you, it's in the way whichever way you're facing)
      if (d > rad + 22 && Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - this.yaw)) > arc) continue;
      let dmg = pl.dmg ? pl.dmg(base, now) : base;
      const z = EYE + (this.pitch / F) * d;
      let mult = 1;
      if (e.isBoss) {
        this.bossHit.set(e, { at: now, side: side || 1, by: 1 });
        const zz = Phaser.Math.Clamp(z, 6, Math.max(12, Math.abs(e.displayHeight) * 0.9));
        const metal = METAL_BOSSES.has((e as unknown as { bossId?: string }).bossId ?? "");
        if (metal) this.fx.play("bloodhit", e.x, e.y, zz, 34, { pal: SPARKS, rot: side });
        else if (gore) this.fx.play("bloodhit", e.x, e.y, zz, 40, { rot: side });
      } else {
        // (it always takes a fair bite out of whatever it meets, however far into the game that is)
        dmg = Math.max(dmg, e.maxHp * 0.3 * (base / 26));
        mult = this.bodies.slash(e as unknown as Victim, z, dmg, now, gore, side, this.px, this.py);
      }
      this.world.hurt?.(e, dmg * mult, { crit: mult > 1.2 || side === 0, knock: side === 0 ? 50 : 150, angle: Math.atan2(dy, dx) + side * 0.5, source: "sword" });
      n++;
    }
    if (n && gore) this.gore.wet(1, 0.75);
    if (n) this.holder.hold(arc > 3 ? 110 : side === 0 ? 95 : 70);
    return n;
  }

  /** Enemy shots in the way of the blade are knocked out of the air. */
  private parryAll(reach: number, arc: number): number {
    if (!this.world.parry) return 0;
    let n = 0;
    for (const sh of [...this.world.shots()]) {
      if (sh.o.owner !== "enemy") continue;
      const dx = sh.spr.x - this.px;
      const dy = sh.spr.y - this.py;
      if (Math.hypot(dx, dy) > reach || Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - this.yaw)) > arc) continue;
      this.fx.play("bloodhit", sh.spr.x, sh.spr.y, EYE - 8, 18, { pal: SPARKS, rot: n });
      this.world.parry(sh);
      this.style?.add("parry", "sword", this.sc.time.now);
      n++;
    }
    return n;
  }

  /** May you go through the way out yet? (Its leaves have swung clear.) */
  doorReady(): boolean {
    return this.doorway.ready();
  }

  destroy() {
    if (this.gone) return;
    this.gone = true;
    const sc = this.sc;
    sc.events.off("postupdate", this.step, this);
    sc.events.off("shutdown", this.destroy, this);
    window.removeEventListener("keydown", this.onKey);
    this.specials?.destroy();
    this.sword?.destroy();
    this.town3d?.destroy();
    this.town3d = null;
    this.holder.release();
    this.unkey();
    window.removeEventListener("mousemove", this.onMouse);
    document.removeEventListener("pointerlockchange", this.onLock);
    lockCursor.hide = false;
    lockCursor.busy = null;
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

  /**
   * The back wall's painted picture has arrived: the 2D room's own strip (out of sight under this view) becomes one
   * flat colour nothing else is, so the photograph of the room shows where the bare wall is and where the room has
   * hung or stood something against it. The painted wall is drawn in the first; the room's own things in the second.
   */
  private key() {
    const back = this.backStrip;
    if (this.keyed || !back || !back.active) return;
    const sc = this.sc;
    if (!sc.textures.exists("fp:key")) {
      const c = sc.textures.createCanvas("fp:key", 8, 8);
      if (!c) return;
      c.context.fillStyle = `#${KEY.toString(16).padStart(6, "0")}`;
      c.context.fillRect(0, 0, 8, 8);
      c.refresh();
    }
    // (a tile sprite's own texture is its scratch canvas: the picture it tiles is its displayTexture)
    const shown = (back as unknown as { displayTexture?: Phaser.Textures.Texture }).displayTexture;
    if (!shown) return;
    this.keyed = { key: shown.key, sx: back.tileScaleX, sy: back.tileScaleY, tint: back.isTinted ? back.tintTopLeft : null };
    back.setTexture("fp:key").setTileScale(1).clearTint();
    this.sig = -1;
    this.lastFull = 0;
  }

  /** And back as it was, for the 2D room. */
  private unkey() {
    const k = this.keyed;
    const back = this.backStrip;
    this.keyed = null;
    if (!k || !back || !back.active || !this.sc.textures.exists(k.key)) return;
    back.setTexture(k.key).setTileScale(k.sx, k.sy);
    if (k.tint !== null) back.setTint(k.tint);
  }

  /** The room's plain wall tile, for the walls the 2D room only shows as thin strips. */
  private buildTile() {
    // (the back wall's own tile where the room has one; failing that, whatever the floor is tiled with)
    const strips = (this.sc.children.list as Obj[]).filter((o) => o.type === "TileSprite" && o.x === 0 && o.y === 0 && (o as unknown as Phaser.GameObjects.TileSprite).width === this.w) as unknown as Array<
      Phaser.GameObjects.TileSprite & { displayFrame?: Phaser.Textures.Frame }
    >;
    const back = strips.find((o) => o.height < 100);
    this.backStrip = back ?? null;
    const ts = back ?? strips[0];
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
    if (back && ok) {
      // a wall tile keeps its shape on the side walls (its height is the wall's), and its room's colour cast
      this.tu = this.th / this.wallH;
      const tint = back.isTinted ? back.tintTopLeft : 0xffffff;
      if (tint !== 0xffffff) {
        const r = (tint >> 16) & 255;
        const g = (tint >> 8) & 255;
        const b2 = tint & 255;
        const d = this.tile;
        for (let i = 0; i < d.length; i++) {
          const v = d[i];
          d[i] = (0xff000000 | ((((v >> 16) & 255) * b2) >> 8 << 16) | ((((v >> 8) & 255) * g) >> 8 << 8) | (((v & 255) * r) >> 8)) >>> 0;
        }
      }
    }
  }

  /** A ceiling to go with the room (or a night sky outdoors), and where its lights fall. */
  private buildCeiling() {
    if (this.open) {
      this.cw = this.w >> 1;
      this.ch = this.h >> 1;
      this.ceil = new Uint32Array(1);
      this.light = new Uint8Array(this.cw * this.ch).fill(128);
      return;
    }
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
    const theme = this.world.theme;
    // (a school gets pale panels; everywhere else something darker, with beams; a painted room says what it has)
    const style = WALLED[this.world.id]?.ceil ?? (theme === "school" ? "panels" : "beams");
    const pale = style === "panels";
    const k = pale ? 0.45 : 0.5;
    const base = pale ? 150 : 46;
    const mix = (v: number) => Math.round((v / n) * k + base * (1 - k));
    const c = document.createElement("canvas");
    this.cw = c.width = this.w >> 1;
    this.ch = c.height = this.h >> 1;
    const x = c.getContext("2d")!;
    x.fillStyle = `rgb(${mix(r)},${mix(g)},${mix(b)})`;
    x.fillRect(0, 0, c.width, c.height);
    const step = pale ? 24 : 48;
    x.fillStyle = pale ? "rgba(0,0,0,0.16)" : "rgba(0,0,0,0.34)";
    for (let i = 0; i < c.width; i += step) x.fillRect(i, 0, pale ? 1 : 5, c.height);
    for (let j = 0; j < c.height; j += step) x.fillRect(0, j, c.width, pale ? 1 : 2);
    x.fillStyle = "rgba(255,255,255,0.05)";
    for (let i = pale ? 1 : 5; i < c.width; i += step) x.fillRect(i, 0, 1, c.height);
    if (style === "plaster") {
      // a house's ceiling: plaster, with coving round the edge
      x.fillStyle = "#d8d1c2";
      x.fillRect(0, 0, c.width, c.height);
      x.fillStyle = "rgba(0,0,0,0.05)";
      for (let i = 0; i < c.width; i += 90) x.fillRect(i, 0, 1, c.height);
      x.strokeStyle = "rgba(0,0,0,0.2)";
      x.lineWidth = 8;
      x.strokeRect(4, 4, c.width - 8, c.height - 8);
      x.strokeStyle = "rgba(255,255,255,0.4)";
      x.lineWidth = 2;
      x.strokeRect(10, 10, c.width - 20, c.height - 20);
    } else if (style === "concrete") {
      // a cellar's: bare concrete with the marks of its shuttering, and the pipes that run across it
      x.fillStyle = "#4d4b4e";
      x.fillRect(0, 0, c.width, c.height);
      x.fillStyle = "rgba(0,0,0,0.22)";
      for (let i = 0; i < c.width; i += 64) x.fillRect(i, 0, 2, c.height);
      for (let j = 0; j < c.height; j += 96) x.fillRect(0, j, c.width, 1);
      for (const [fy, col, fat] of [
        [0.2, "#8a5a34", 7],
        [0.27, "#70767e", 5],
        [0.72, "#70767e", 9],
        [0.8, "#8a5a34", 5],
      ] as Array<[number, string, number]>) {
        const y = (c.height * fy) | 0;
        x.fillStyle = "rgba(0,0,0,0.35)";
        x.fillRect(0, y + 2, c.width, fat);
        x.fillStyle = col;
        x.fillRect(0, y, c.width, fat);
        x.fillStyle = "rgba(255,255,255,0.22)";
        x.fillRect(0, y + 1, c.width, 1);
        x.fillStyle = "rgba(0,0,0,0.4)";
        for (let i = 30; i < c.width; i += 84) x.fillRect(i, y - 1, 4, fat + 2);
      }
    }
    this.light = new Uint8Array(this.cw * this.ch);
    const tubes: Array<{ x: number; y: number; w: number }> = [];
    for (const o of this.sc.children.list as Array<Obj & { texture?: { key: string }; displayWidth?: number }>) {
      if (o.texture?.key !== "rf:tube") continue;
      tubes.push({ x: o.x, y: o.y, w: o.displayWidth ?? 78 });
      const tw = (o.displayWidth ?? 78) / 2;
      x.fillStyle = "rgba(255,250,225,0.28)";
      x.fillRect(o.x / 2 - tw / 2 - 5, o.y / 2 - 7, tw + 10, 14);
      x.fillStyle = "#3b3f46";
      x.fillRect(o.x / 2 - tw / 2 - 2, o.y / 2 - 4, tw + 4, 8);
      x.fillStyle = "#fffbe6";
      x.fillRect(o.x / 2 - tw / 2, o.y / 2 - 2, tw, 4);
    }
    if (!tubes.length && (style === "plaster" || style === "concrete")) {
      // no strip lights: a house hangs lamps from ceiling roses, a cellar bare bulbs
      const spots: Array<[number, number]> = this.w > this.h * 1.3 ? [[0.22, 0.5], [0.5, 0.5], [0.78, 0.5]] : [[0.5, 0.3], [0.5, 0.7]];
      for (const [fx, fy] of spots) {
        const lx = this.w * fx;
        const ly = this.h * fy;
        tubes.push({ x: lx, y: ly, w: 10 });
        const px = lx / 2;
        const py = ly / 2;
        if (style === "plaster") {
          x.fillStyle = "rgba(0,0,0,0.14)";
          x.beginPath();
          x.arc(px, py, 15, 0, Math.PI * 2);
          x.fill();
          x.fillStyle = "#e6dfd0";
          x.beginPath();
          x.arc(px, py, 12, 0, Math.PI * 2);
          x.fill();
          x.strokeStyle = "rgba(0,0,0,0.18)";
          x.lineWidth = 1;
          for (const r of [5, 9]) {
            x.beginPath();
            x.arc(px, py, r, 0, Math.PI * 2);
            x.stroke();
          }
        }
        x.fillStyle = "rgba(255,236,170,0.4)";
        x.beginPath();
        x.arc(px, py, style === "plaster" ? 7 : 6, 0, Math.PI * 2);
        x.fill();
        x.fillStyle = "#fff6d0";
        x.beginPath();
        x.arc(px, py, 3, 0, Math.PI * 2);
        x.fill();
      }
    }
    this.ceil = new Uint32Array(x.getImageData(0, 0, c.width, c.height).data.buffer);
    // light: an even glow, or pools under the room's strip lights with the gaps between left dimmer
    if (!tubes.length) this.light.fill(128);
    else {
      const L = new Float32Array(this.cw * this.ch).fill(86);
      const R = 150;
      for (const t of tubes) {
        const cx = t.x / 2;
        const cy = t.y / 2;
        for (let j = Math.max(0, (cy - R) | 0); j < Math.min(this.ch, cy + R); j++)
          for (let i = Math.max(0, (cx - R - 20) | 0); i < Math.min(this.cw, cx + R + 20); i++) {
            const dx = Math.max(0, Math.abs(i - cx) - t.w / 4);
            const d = Math.hypot(dx, j - cy) / R;
            if (d < 1) L[j * this.cw + i] += (1 - d) * (1 - d) * 78;
          }
      }
      for (let i = 0; i < L.length; i++) this.light[i] = L[i] > 176 ? 176 : L[i];
    }
  }

  /** A frame's pixels, kept. */
  private pixels(fr: Phaser.Textures.Frame): Pix | null {
    const id = `${fr.texture.key}|${fr.name}`;
    const had = this.pix.get(id);
    if (had) return had;
    const src = fr.source.image as CanvasImageSource | undefined;
    if (!src || !(src instanceof HTMLImageElement || src instanceof HTMLCanvasElement) || fr.cutWidth < 2 || fr.cutHeight < 2) return null;
    try {
      const c = document.createElement("canvas");
      c.width = fr.cutWidth;
      c.height = fr.cutHeight;
      const x = c.getContext("2d", { willReadFrequently: true })!;
      x.drawImage(src, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, 0, 0, fr.cutWidth, fr.cutHeight);
      const p = { w: c.width, h: c.height, d: new Uint32Array(x.getImageData(0, 0, c.width, c.height).data.buffer) };
      this.pix.set(id, p);
      return p;
    } catch {
      return null;
    }
  }

  /**
   * A building is bigger in here than the ground it blocks in 2D, so its walls stop you themselves: anyone inside one
   * is put back at the nearest wall.
   */
  private fend(ps: Phaser.GameObjects.Sprite) {
    const body = ps.body as Phaser.Physics.Arcade.Body | null;
    const x = body ? body.center.x : ps.x;
    const y = body ? body.center.y : ps.y;
    const m = 12;
    for (const b of this.boxes) {
      // (buildings, and outdoors anything that stands as a model: a car, a fountain, a lamp)
      if (!(b.sides || b.prop) || !b.obj.active) continue;
      if (x <= b.x0 - m || x >= b.x1 + m || y <= b.y0 - m || y >= b.y1 + m) continue;
      const l = x - (b.x0 - m);
      const r = b.x1 + m - x;
      const u = y - (b.y0 - m);
      const d = b.y1 + m - y;
      const least = Math.min(l, r, u, d);
      let nx = 0;
      let ny = 0;
      if (least === d) ny = d;
      else if (least === l) nx = -l;
      else if (least === r) nx = r;
      else ny = -u;
      ps.x += nx;
      ps.y += ny;
      if (body) {
        body.x += nx;
        body.y += ny;
        if (nx) body.velocity.x = 0;
        if (ny) body.velocity.y = 0;
      }
      return;
    }
  }

  /**
   * Tall props (lockers, cabinets, pillars) become solid boxes: where one's picture stands over a collision box about
   * its width, the box is its footprint and the picture goes on its front. Anything shorter stays a cut-out.
   */
  private findBoxes() {
    this.boxes.length = 0;
    this.boxed.clear();
    const solids: Phaser.Geom.Rectangle[] = [];
    for (const o of this.world.obstacles()) {
      const b = (o as unknown as { body?: Phaser.Physics.Arcade.StaticBody }).body;
      if (b && b.enable !== false && b.width > 8 && b.height > 4) solids.push(new Phaser.Geom.Rectangle(b.x, b.y, b.width, b.height));
    }
    this.findCrates();
    // props with a 3D model of their own (wherever they are, solid or not)
    const props = fpPropModels();
    if (props) {
      for (const o of this.sc.children.list as Array<Obj & Phaser.GameObjects.Sprite>) {
        if ((o.type !== "Sprite" && o.type !== "Image") || !o.visible || o.depth < this.standing || o.depth >= this.topmost || o.scrollFactorX !== 1 || !o.frame) continue;
        const model = props[o.texture?.key ?? ""];
        if (model) this.propBox(o, model);
      }
    }
    if (!solids.length) return;
    const open = this.open;
    const blds: Array<{ o: Phaser.GameObjects.Sprite; pic: Pix; mid: number; y1: number; sides: Array<Pix | null>; cw: number; ch: number; id: string }> = [];
    for (const o of this.sc.children.list as Array<Obj & Phaser.GameObjects.Sprite>) {
      if ((o.type !== "Sprite" && o.type !== "Image") || !o.visible || o.depth < this.standing || o.depth >= this.topmost || o.scrollFactorX !== 1) continue;
      if (o.displayHeight < 70 || o.displayWidth < 40 || !o.frame || this.boxed.has(o)) continue;
      const oy = o.originY ?? 0.5;
      const key = o.texture?.key ?? "";
      // (outdoors anything big and solid counts, wherever its picture is hung from; people and smoke never do)
      if (open ? /^(spr_|vfx_|hd_flag)/.test(key) || this.world.skip?.(o) : oy < 0.8) continue;
      const base = open ? o.y + (1 - oy) * o.displayHeight : o.y;
      const mid = o.x + (0.5 - (o.originX ?? 0.5)) * o.displayWidth;
      const up = open ? o.displayHeight * 0.5 : 44;
      let best: Phaser.Geom.Rectangle | null = null;
      for (const r of solids) {
        if (Math.abs(r.centerX - mid) > o.displayWidth * 0.2 + 8) continue;
        if (r.bottom < base - up || r.bottom > base + 14) continue;
        if (r.width < o.displayWidth * (open ? 0.4 : 0.5) || r.width > o.displayWidth * 1.3) continue;
        if (!best || r.width > best.width) best = r;
      }
      if (!best) continue;
      let pic: Pix | null = null;
      if (open && BLD_KEY.test(key) && o.texture.frameTotal <= 2) pic = this.pixels(o.frame);
      if (open && o.texture.frameTotal > 2) {
        // a building that turns with the camera in the 2D town: here it's a block, with its square-on picture
        const names = o.texture.getFrameNames();
        const fr = names.length ? o.texture.get(names[(names.length - 1) >> 1]) : null;
        pic = fr ? this.pixels(fr) : null;
      }
      const bld = open ? BLD_KEY.exec(key) : null;
      if (bld && pic) {
        blds.push({ o, pic, mid, y1: best.bottom, sides: sidesFor(bld[1]), cw: best.width, ch: best.height, id: bld[1] });
        this.boxed.add(o);
        continue;
      }
      const h = open ? o.displayHeight * 0.94 : Math.min(this.wallH - 4, o.displayHeight);
      // (a building is as deep as it's drawn, even where only its doorstep stops you; boards and stalls stay thin)
      const deep = open && best.height > 24 ? Math.max(best.height, best.width * 0.62) : best.height;
      this.boxes.push({ x0: best.x, x1: best.right, y0: best.bottom - deep, y1: best.bottom, h, spr: o, pic, round: false, cx: 0, cy: 0, r: 0, top: 0, cube: open && deep > 24, obj: o });
      this.boxed.add(o);
    }
    if (blds.length) this.raise(blds);
  }

  /**
   * A prop that has a 3D model: once the model is standing there it's that, the size its picture is tall, on the spot
   * its picture stands on. Until then (and if the graphics card won't play) it stays its flat picture.
   */
  private propBox(o: Obj & Phaser.GameObjects.Sprite, model: string) {
    if (!this.town3d) this.town3d = new FpTown3d(VW, VH, F, EYE, !this.open);
    const t = this.town3d;
    const d = t.ready ? (t.dims(model) as { w: number; h: number; d: number; stem?: boolean } | null) : null;
    if (!d) return;
    const base = o.y + (1 - (o.originY ?? 0.5)) * o.displayHeight;
    const mid = o.x + (0.5 - (o.originX ?? 0.5)) * o.displayWidth;
    const h = Math.min(this.open ? 1e9 : this.wallH - 2, o.displayHeight * 0.92);
    const k = h / d.h;
    const w = d.w * k;
    const deep = d.d * k;
    // (something on a stem, a tree or a lamp, stands on its middle; anything else on its front edge)
    const y1 = d.stem ? base + deep / 2 : base;
    const id = `${model}@${Math.round(mid)},${Math.round(base)}`;
    t.place(id, mid - w / 2, mid + w / 2, y1 - deep, y1, h, model);
    if (!t.code(id)) return;
    this.boxes.push({ x0: mid - w / 2, x1: mid + w / 2, y0: y1 - deep, y1, h, spr: o, pic: null, round: false, cx: 0, cy: 0, r: 0, top: 0, cube: true, obj: o, mesh: id, prop: true });
    this.boxed.add(o);
  }

  /**
   * Buildings stand bigger in first person than they're drawn in 2D (which is a map as much as a picture): each grows
   * about the middle of its front step, as far as it can without covering a road, a square, a prop, somebody's spot or
   * its neighbour. It gets its own side and back walls, and is as deep as those are.
   */
  private raise(blds: Array<{ o: Phaser.GameObjects.Sprite; pic: Pix; mid: number; y1: number; sides: Array<Pix | null>; cw: number; ch: number; id: string }>) {
    type R = { x0: number; x1: number; y0: number; y1: number };
    const hits = (a: R, b: R) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
    const keep: R[] = (this.world.keepClear?.() ?? []).map((r) => ({ x0: r.x, x1: r.x + r.w, y0: r.y, y1: r.y + r.h }));
    for (const b of this.boxes) keep.push({ x0: b.x0 - 6, x1: b.x1 + 6, y0: b.y0 - 6, y1: b.y1 + 6 });
    const at = (b: (typeof blds)[number], g: number): R & { h: number } => {
      const w = b.o.displayWidth * g;
      const h = b.o.displayHeight * 0.94 * g;
      const side = b.sides[0] ?? b.sides[2];
      // (as deep as its side wall is wide; never less than the ground it blocks, never so deep it's a warehouse)
      const deep = Phaser.Math.Clamp(side ? (side.w / side.h) * h : Math.max(b.ch, b.cw * 0.62) * g, b.ch, Math.max(b.ch, w * 0.8));
      return { x0: b.mid - w / 2, x1: b.mid + w / 2, y0: b.y1 - deep, y1: b.y1, h };
    };
    const grow = blds.map((b) => {
      const was = { x0: b.mid - b.cw / 2, x1: b.mid + b.cw / 2, y0: b.y1 - b.ch, y1: b.y1 };
      // (what it already stands on doesn't count against it)
      const mine = keep.filter((k) => !hits(k, was));
      let g = BLD_GROW;
      while (g > 1.001 && mine.some((k) => hits(k, at(b, g)))) g -= 0.05;
      return Math.max(1, g);
    });
    for (let pass = 0; pass < 14; pass++) {
      let clash = false;
      for (let i = 0; i < blds.length; i++)
        for (let j = i + 1; j < blds.length; j++) {
          const a = at(blds[i], grow[i]);
          const c = at(blds[j], grow[j]);
          if (!hits({ x0: a.x0 - 8, x1: a.x1 + 8, y0: a.y0 - 8, y1: a.y1 + 8 }, c)) continue;
          const k = grow[i] >= grow[j] ? i : j;
          if (grow[k] <= 1) continue;
          grow[k] = Math.max(1, grow[k] - 0.05);
          clash = true;
        }
      if (!clash) break;
    }
    blds.forEach((b, i) => {
      const r = at(b, grow[i]);
      const mesh = this.town3d?.has(b.id) ? b.id : undefined;
      if (mesh) this.town3d!.place(mesh, r.x0, r.x1, r.y0, r.y1, r.h);
      this.boxes.push({ x0: r.x0, x1: r.x1, y0: r.y0, y1: r.y1, h: r.h, spr: b.o, pic: b.pic, round: false, cx: 0, cy: 0, r: 0, top: 0, cube: true, obj: b.o, sides: b.sides, mesh });
    });
  }

  /** Barrels and crates (the breakable ones) are solid too: a drum and a cube, with tops. */
  private findCrates() {
    for (const o of this.sc.children.list as Obj[]) {
      if (o.type !== "Container" || !o.visible || !o.active || o.depth < this.standing || o.depth >= this.topmost || o.scrollFactorX !== 1) continue;
      const kids = (o as unknown as Phaser.GameObjects.Container).list as Array<Obj & { texture?: { key: string }; frame?: Phaser.Textures.Frame }>;
      const im = kids.find((k) => k.type === "Image" && (k.texture?.key === "sp_barrel" || k.texture?.key === "sp_crate"));
      if (!im || !im.frame) continue;
      const round = im.texture!.key === "sp_barrel";
      const pic = this.face(kids, im.frame);
      if (!pic) continue;
      const r = round ? 15 : 18;
      const y = o.y + 6;
      this.boxes.push({ x0: o.x - r, x1: o.x + r, y0: y - r, y1: y + r, h: round ? 40 : 31, spr: null, pic, round, cx: o.x, cy: y, r, top: round ? 0xff161a5e : 0xff2a5a86, cube: !round, obj: o });
      this.boxed.add(o);
    }
  }

  /** A crate's or barrel's face: its picture with its label on it. */
  private face(kids: Array<Obj & { texture?: { key: string } }>, fr: Phaser.Textures.Frame): Pix | null {
    const label = kids.find((k) => k.type === "Text" && Math.abs(k.y) < 10) as unknown as Phaser.GameObjects.Text | undefined;
    const id = `${fr.texture.key}|${label?.text ?? ""}`;
    const had = this.faces.get(id);
    if (had) return had;
    const src = fr.source.image as CanvasImageSource | undefined;
    if (!src || !(src instanceof HTMLImageElement || src instanceof HTMLCanvasElement)) return null;
    try {
      const c = document.createElement("canvas");
      const W = (c.width = fr.cutWidth);
      const H = (c.height = fr.cutHeight);
      const x = c.getContext("2d", { willReadFrequently: true })!;
      x.drawImage(src, fr.cutX, fr.cutY, W, H, 0, 0, W, H);
      for (const k of kids) {
        if (k.type === "Rectangle") {
          const q = k as unknown as Phaser.GameObjects.Rectangle;
          x.fillStyle = css(q.fillColor);
          x.fillRect(W / 2 + q.x - q.width / 2, H / 2 + q.y - q.height / 2, q.width, q.height);
        }
      }
      if (label?.canvas && label.canvas.width > 1) x.drawImage(label.canvas, W / 2 + label.x - label.displayWidth / 2, H / 2 + label.y - label.displayHeight / 2, label.displayWidth, label.displayHeight);
      const d = new Uint32Array(x.getImageData(0, 0, W, H).data.buffer);
      // (no holes in a solid face)
      for (let i = 0; i < d.length; i++) if (d[i] >>> 24 < 128) d[i] = 0xff10141c;
      const p = { w: W, h: H, d };
      this.faces.set(id, p);
      return p;
    } catch {
      return null;
    }
  }

  /**
   * A small picture drawn four times the size with its staircase edges rounded off (EPX, twice), for things seen
   * close up: a 30-pixel teacher filling the screen is otherwise a wall of squares.
   */
  private smoothed(fr: Phaser.Textures.Frame): HTMLCanvasElement | null {
    const id = `${fr.texture.key}|${fr.name}`;
    const had = this.smooth.get(id);
    if (had !== undefined) return had;
    let out: HTMLCanvasElement | null = null;
    const p = fr.cutWidth <= 96 && fr.cutHeight <= 96 ? this.pixels(fr) : null;
    if (p) {
      const twice = epx(epx(p));
      out = document.createElement("canvas");
      out.width = twice.w;
      out.height = twice.h;
      const x = out.getContext("2d")!;
      const im = x.createImageData(twice.w, twice.h);
      new Uint32Array(im.data.buffer).set(twice.d);
      x.putImageData(im, 0, 0);
    }
    if (this.smooth.size > 900) this.smooth.clear();
    this.smooth.set(id, out);
    return out;
  }

  /**
   * Photograph the 2D room's floor and wall layer (everything lying flat) into memory. It's the dear part of this
   * view, so it's only done when that layer looks different from last time (something added, removed, moved,
   * redrawn or swapped), and otherwise just now and then.
   */
  private shoot(now: number) {
    const sc = this.sc;
    const flat: Obj[] = [];
    const bars = new Set<unknown>();
    for (const e of this.world.enemies()) if (e.hpBar) bars.add(e.hpBar);
    let sig = 0;
    let faded = false;
    for (const o of sc.children.list as Array<Obj & { texture?: { key: string }; commandBuffer?: number[]; frame?: { name: string | number } }>) {
      if (!o.visible || o === (this.img as unknown as Obj) || o.scrollFactorX !== 1) continue;
      if (isShadowLayer(o) || bars.has(o) || o.depth >= this.topmost) continue;
      // (outdoors: not the shadows that walk about with people; they get their own here)
      if (this.open && ((o.type === "Ellipse" && o.depth === 2) || this.world.skip?.(o))) continue;
      // lying flat: the floor and wall layers, litter, and anything drawn with lines and shapes (warnings on the ground)
      const shape = !this.open && (o.type === "Graphics" || o.type === "Rectangle" || o.type === "Arc" || o.type === "Ellipse");
      if (o.depth < this.standing || shape || (o.texture && (FLAT_ANY.test(o.texture.key) || (o.depth < 30 && FLAT.test(o.texture.key))))) {
        flat.push(o);
        // (outdoors a blob shadow that wanders isn't worth a new photograph of the whole town)
        if (this.open && o.type === "Ellipse") continue;
        sig = (sig * 31 + ((o.x * 7 + o.y * 13) | 0)) | 0;
        // (a glow that breathes isn't worth a new photograph every time; one that's come or gone a good way is)
        const was = this.alphaAt.get(o);
        if (was === undefined || Math.abs(o.alpha - was) > 0.3) faded = true;
        const cb = o.commandBuffer;
        if (cb) {
          sig = (sig * 31 + cb.length) | 0;
          for (let i = 0; i < cb.length && i < 48; i += 3) sig = (sig * 31 + ((cb[i] * 16) | 0)) | 0;
        } else if (o.texture) sig = (sig * 31 + o.texture.key.length + String(o.frame?.name ?? "").length) | 0;
      }
    }
    sig = (sig * 31 + flat.length) | 0;
    if (this.snapOk && sig === this.sig && !faded && now - this.lastFull < (this.open ? 30000 : 900)) return;
    this.sig = sig;
    this.lastFull = now;
    for (const o of flat) this.alphaAt.set(o, o.alpha);
    const began = performance.now();
    flat.sort((a, b) => a.depth - b.depth);
    try {
      this.rt.clear();
      this.rt.draw(flat);
      const r = sc.renderer as unknown as { gl?: WebGLRenderingContext; currentFramebuffer?: { webGLFramebuffer: WebGLFramebuffer } | null };
      const dt = this.rt.texture as unknown as { renderTarget?: { framebuffer: { webGLFramebuffer: WebGLFramebuffer } }; context?: CanvasRenderingContext2D };
      if (r.gl && dt.renderTarget) {
        const gl = r.gl;
        gl.bindFramebuffer(gl.FRAMEBUFFER, dt.renderTarget.framebuffer.webGLFramebuffer);
        gl.readPixels(0, 0, this.sw, this.sh, gl.RGBA, gl.UNSIGNED_BYTE, this.bytes);
        gl.bindFramebuffer(gl.FRAMEBUFFER, r.currentFramebuffer ? r.currentFramebuffer.webGLFramebuffer : null);
      } else if (dt.context) {
        this.bytes.set(dt.context.getImageData(0, 0, this.sw, this.sh).data);
      } else return;
      this.snapOk = true;
      const took = performance.now() - began;
      this.snapCost = this.snapCost ? this.snapCost * 0.7 + took * 0.3 : took;
    } catch {
      /* keep the last picture */
    }
  }

  // ------------------------------------------------------------------ every frame

  private step(_time: number, delta: number) {
    if (this.gone) return;
    const sc = this.sc;
    let dt = Math.min(delta || 16, 50);
    const now = sc.time.now;
    this.since += dt;
    const ps = this.world.player().spr;
    const body = ps.body as Phaser.Physics.Arcade.Body | null;
    const ox = this.px;
    const oy = this.py;
    if (this.open) this.fend(ps);
    if (this.walls && this.walls[0] && !this.keyed) this.key();
    this.px = body ? body.center.x : ps.x;
    this.py = body ? body.center.y : ps.y;
    if (!this.death.active) this.turn(dt);
    else this.mouseTurn = this.mouseLook = 0;
    const c = this.world.controls();
    if (c?.fp) c.fp.yaw = this.yaw;
    // a little head bob while walking
    const moved = Math.hypot(this.px - ox, this.py - oy);
    if (moved > 0.4 && moved < 40) this.bob += moved * 0.045;
    // (the floor is looked at again a few times a second; less often in a very big room, where that costs more)
    // (and less often on a machine where each look is dear, so it can never take more than a sliver of the time)
    if (now - this.lastSnap > Math.min(900, Math.max(this.ss < 1 ? 520 : 200, this.snapCost * 14))) {
      this.lastSnap = now;
      this.shoot(now);
    }
    {
      // the way out: unlocked once the room's beaten, but it only swings open as you come up to it
      const dr = this.world.door?.();
      this.doorway.step(!!dr && !!this.world.exitOpen?.(), dr ? Math.hypot(dr.x - this.px, dr.y - this.py) : 1e9);
      if (!this.leafOpen) {
        const fr = this.doorway.frame();
        if (fr) this.leafOpen = this.pixels(fr);
      }
    }
    if (now - this.lastBoxes > (this.open ? 2500 : 600)) {
      this.lastBoxes = now;
      this.findBoxes();
    }
    if (!this.world.unarmed) {
      this.hand.watch(this.world.shots(), this.px, this.py, c);
      // each new shot of yours goes where you were looking
      for (const sh of this.world.shots()) if (sh.o.owner !== "enemy" && !this.slopes.has(sh.spr)) this.slopes.set(sh.spr, this.pitch / F);
    }
    // (held still by a blow: nothing in here moves on either, and it lets go on real time)
    if (this.holder.step()) dt = 0;
    if (this.style) {
      const hp = G.s?.hp ?? 0;
      if (hp < this.hpWas - 0.5) this.style.hurt(now);
      this.hpWas = hp;
      this.style.step(dt, now);
    }
    this.hand.step(dt, moved, this.yaw, this.pitch);
    this.specials.step(dt);
    this.back = this.eyeBack();
    if (this.sword) {
      this.sword.step(dt, c, moved, this.blade, this.specials.handsBusy || overlayOpen(this.sc.game));
      // (its spin takes you right round)
      if (this.sword.turn) this.yaw = Phaser.Math.Angle.Wrap(this.yaw + this.sword.turn);
    }
    const goreOn = G.meta?.settings?.gore !== false;
    this.gore.step(dt, this.world.enemies(), this.px, this.py, this.yaw, goreOn, G.s?.hp ?? 0);
    this.bodies.step(dt, this.world.enemies() as unknown as Victim[], this.px, this.py, now, goreOn, this.w, this.h);
    this.fx.step(dt);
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
    if (pad && Math.abs(pad.rightStick.y) > 0.3) this.pitch -= pad.rightStick.y * 0.16 * dt;
    let looked = !!pad && Math.abs(pad.rightStick.y) > 0.3;
    if (this.keys && !overlayOpen(sc.game)) {
      const v = (this.keys.u.isDown ? 1 : 0) - (this.keys.d.isDown ? 1 : 0);
      if (v) {
        this.pitch += v * 0.17 * dt;
        looked = true;
      }
    }
    const locked = document.pointerLockElement === sc.game.canvas;
    if (overlayOpen(sc.game)) {
      // (a conversation or a menu is up: the mouse is for that)
      rate = 0;
    } else if (locked) {
      this.yaw += this.mouseTurn * 0.0026;
      this.pitch -= this.mouseLook * 0.22;
    } else {
      // mouse not grabbed (the setting's off, or Esc let it go): it turns you just the same while it's over the game...
      this.yaw += this.mouseTurn * 0.0026;
      this.pitch -= this.mouseLook * 0.22;
      if (this.mouseLook) looked = true;
      // ...and since a loose cursor runs out of screen, resting it near a side keeps you turning that way
      const p = sc.input.mousePointer;
      const nx = p ? (p.x - SW / 2) / (SW / 2) : 0;
      if (p && Math.abs(nx) > 0.8 && Math.abs(nx) <= 1 && p.y >= 0 && p.y <= SH) rate += Math.sign(nx) * ((Math.abs(nx) - 0.8) / 0.2) * 2.6;
      // (and left alone, the view settles)
      if (!looked && this.since - this.lookedAt > 1400) this.pitch = REST + (this.pitch - REST) * Math.pow(0.994, dt);
    }
    if (looked) this.lookedAt = this.since;
    this.mouseTurn = 0;
    this.mouseLook = 0;
    this.pitch = Phaser.Math.Clamp(this.pitch, -LOOK, LOOK);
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

  /**
   * A fart is seen from behind: for a moment the eye goes back out of your head (never through a wall; if there's no
   * room behind you it stays where it is, and the gas is all you get).
   */
  private eyeBack(): number {
    const k = this.specials.behind;
    if (k <= 0.02) return 0;
    let room = 104;
    if (!this.open) {
      const fx = Math.cos(this.yaw);
      const fy = Math.sin(this.yaw);
      const m = 18;
      if (fx > 1e-3) room = Math.min(room, (this.px - m) / fx);
      else if (fx < -1e-3) room = Math.min(room, (this.w - m - this.px) / -fx);
      if (fy > 1e-3) room = Math.min(room, (this.py - m) / fy);
      else if (fy < -1e-3) room = Math.min(room, (this.h - m - this.py) / -fy);
    }
    if (room < 58) {
      this.specials.stayIn();
      return 0;
    }
    return room * k;
  }

  private draw(now: number) {
    const back = this.back;
    if (back <= 0) {
      this.specials.bum = null;
      return this.paint(now, 0);
    }
    const ox = this.px;
    const oy = this.py;
    this.px -= Math.cos(this.yaw) * back;
    this.py -= Math.sin(this.yaw) * back;
    try {
      this.paint(now, back);
    } finally {
      this.px = ox;
      this.py = oy;
    }
  }

  /** You, from behind (the lad's own back view), standing where you are, with the eye `back` behind you. */
  private backside(g: CanvasRenderingContext2D, hy2: number, back: number) {
    const me = this.world.player().spr;
    const tex = me.texture;
    const north = (tex.customData as { char?: { idle?: Record<string, number> } } | undefined)?.char?.idle?.north;
    const fr = north !== undefined && tex.has(String(north)) ? tex.get(north) : me.frame;
    const src = fr?.source?.image as CanvasImageSource | undefined;
    if (!fr || !src) return;
    const k = F2 / Math.max(40, back);
    const h = Math.abs(me.displayHeight) * k;
    const w = Math.abs(me.displayWidth) * k;
    const feet = hy2 + EYE * k;
    const x = SW / 2;
    g.save();
    g.imageSmoothingEnabled = false;
    g.globalAlpha = Phaser.Math.Clamp(this.specials.behind * 2.2, 0, 1);
    g.fillStyle = "rgba(0,0,0,0.35)";
    g.beginPath();
    g.ellipse(x, feet - h * 0.05, w * 0.26, w * 0.07, 0, 0, Math.PI * 2);
    g.fill();
    // (he clenches: a little shudder)
    const sh = Math.sin(this.sc.time.now / 28) * 2.5;
    try {
      g.drawImage(src, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, Math.round(x - w / 2 + sh), Math.round(feet - h), Math.round(w), Math.round(h));
    } catch {
      /* nothing */
    }
    g.restore();
    this.specials.bum = { x, y: feet - h * 0.36, k };
  }

  private paint(now: number, back: number) {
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
    const hy0 = VH / 2 + this.pitch + this.hand.view() + (this.sword?.view() ?? 0) + Math.sin(this.bob) * 1.6 + shY * 0.5 - this.specials.lookDown * 62;
    // (from behind, the eye looks a little down at you whichever way you were looking)
    const hy = back > 0 ? hy0 + (82 - hy0) * this.specials.behind : hy0;
    this.hy2 = hy * 2;
    const hyI = Math.floor(hy);
    const wallH = this.wallH;
    // the room's walls sit just outside where bodies can go
    const xl = 10;
    const xr = w - 10;
    const yt = 10;
    const yb = h - 10;
    const snap = this.snap;
    const ok = this.snapOk;
    const ss = this.ss;
    const sw = this.sw;
    const left = (0.5 - VW / 2) / F;
    const open = this.open;
    const light = this.light;
    const cw = this.cw;
    const chh = this.ch;
    const g0 = this.gore;
    const fdec = g0.floor;
    // the flash of your own gun lights what's near you
    const flash = this.hand.light();
    // the buildings' models, drawn by the graphics card from this same eye (outdoors, once they've arrived)
    const t3 = this.town3d;
    const t3pix = t3 && t3.render(cx, cy, fx, fy, hy) ? t3.pix : null;
    // ceiling (or sky)
    const ceil = this.ceil;
    if (this.sky) {
      // dusk: near-black overhead, a plum glow along the horizon
      for (let y = 0; y < hyI && y < VH; y++) {
        const v = Phaser.Math.Clamp((hy - y) / 170, 0, 1);
        const c = 0xff000000 | ((96 - v * 78) << 16) | ((34 - v * 31) << 8) | (78 - v * 70);
        buf.fill(c >>> 0, y * VW, y * VW + VW);
      }
      // a few stars, fixed to the sky
      for (let i = 0; i < 90; i++) {
        const a = Phaser.Math.Angle.Wrap(i * 2.399 - this.yaw);
        if (Math.abs(a) > 0.72) continue;
        const sx = (VW / 2 + Math.tan(a) * F) | 0;
        const sy = (hy - 30 - ((i * 53) % 150)) | 0;
        if (sx >= 0 && sx < VW && sy >= 0 && sy < VH && sy < hyI) buf[sy * VW + sx] = i % 5 ? 0xffd8d0c8 : 0xffffffff;
      }
      // ...and the moon
      const ma = Phaser.Math.Angle.Wrap(-2.1 - this.yaw);
      if (Math.abs(ma) < 0.8) {
        const mx = (VW / 2 + Math.tan(ma) * F) | 0;
        const my = (hy - 96) | 0;
        for (let j = -9; j <= 9; j++)
          for (let i = -9; i <= 9; i++) {
            const d = i * i + j * j;
            const X = mx + i;
            const Y = my + j;
            if (d > 81 || X < 0 || X >= VW || Y < 0 || Y >= hyI || Y >= VH) continue;
            // (a bite out of one side)
            buf[Y * VW + X] = (i - 5) * (i - 5) + (j + 3) * (j + 3) < 60 ? 0xff5a2a4a : d > 64 ? 0xffc9d4e0 : 0xffeef4fa;
          }
      }
    } else {
      for (let y = 0; y < hyI && y < VH; y++) {
        const dist = ((wallH - EYE) * F) / (hy - y);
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
          const di = iy * cw + ix;
          let mm = (m * light[di]) >> 7;
          if (mm > 256) mm = 256;
          buf[p] = lit(ceil[di], mm);
        }
      }
    }
    // floor
    const gTop = this.world.groundTop ?? 0;
    const fb = h - 25;
    const fr = w - 25;
    for (let y = Math.max(0, hyI + 1); y < VH; y++) {
      const dist = (EYE * F) / (y - hy);
      let m = open ? shadeOut(dist) : shade(dist);
      if (flash > 0 && dist < 420) m += (flash * 110 * (1 - dist / 420)) | 0;
      let wx = cx + dist * (fx + rx * left);
      let wy = cy + dist * (fy + ry * left);
      const ax = (dist * rx) / F;
      const ay = (dist * ry) / F;
      let p = y * VW;
      for (let x = 0; x < VW; x++, p++, wx += ax, wy += ay) {
        let ix = wx | 0;
        let iy = wy | 0;
        if (open) {
          // (past the edge of town: the same ground again, mirrored, off to the horizon)
          if (ix < 0) ix = -ix;
          else if (ix >= w) ix = 2 * w - 1 - ix;
          if (iy < gTop) {
            iy = 2 * gTop - iy;
            if (iy >= h) iy = h - 1;
          } else if (iy >= h) {
            iy = 2 * h - 1 - iy;
            if (iy < gTop) iy = gTop;
          }
        } else {
          // (the strips under the 2D room's wall art: carry the floor on underneath them)
          if (iy < FACE) iy = 2 * FACE - iy;
          else if (iy > fb) iy = 2 * fb - iy;
          if (ix < 24) ix = 48 - ix;
          else if (ix > fr) ix = 2 * fr - ix;
        }
        if (!ok || ix < 0 || iy < 0 || ix >= w || iy >= h) {
          buf[p] = open ? 0xff281a22 : 0xff101012;
          continue;
        }
        const di = (iy >> 1) * cw + (ix >> 1);
        let mm = (m * light[di]) >> 7;
        if (mm > 256) mm = 256;
        let c = ss === 1 ? snap[iy * sw + ix] : snap[((iy * ss) | 0) * sw + ((ix * ss) | 0)];
        const d = fdec[di];
        if (d) c = bloody(c, d);
        buf[p] = lit(c, mm);
      }
    }
    if (hyI >= 0 && hyI < VH) buf.fill(0xff000000, hyI * VW, hyI * VW + VW);
    // walls, then the tall props, a column at a time
    const tile = this.tile;
    const tw = this.tw;
    const th = this.th;
    const tu = this.tu;
    const walls = this.walls;
    const w0 = this.keyed && walls ? walls[0] : null;
    const plain = ROOMS[this.world.id]?.plain;
    const plain0 = plain ? plain[0] : 0;
    const plainW = plain ? Math.max(8, plain[1] - plain[0]) : 0;
    const faceRows = Math.max(1, (FACE * ss) | 0);
    const zbuf = this.zbuf;
    const boxes = this.boxes;
    const wdec = g0.walls;
    const whh = g0.wallRows;
    const hitT = this.hitT;
    const hitL = this.hitL;
    const hitI = this.hitI;
    const hitF = this.hitF;
    const lowZ = this.lowZ;
    const lowTop = this.lowTop;
    const ridge = this.ridge;
    lowZ.fill(1e9);
    // the way out, unlocked but not yet open: a shut door (no chains) drawn over the open one, its two leaves swinging
    // back from the middle as you come up to it
    const leaf = this.leafOpen ?? this.leaf;
    const door = this.doorway.open < 1 && leaf && this.world.exitOpen?.() ? this.world.door?.() : null;
    const dx0 = door ? door.x - door.displayWidth * door.originX : 0;
    const dW = door ? door.displayWidth : 1;
    const dy0 = door ? door.y - door.displayHeight * door.originY : 0;
    const dH = door ? door.displayHeight : 1;
    const dUp = this.doorway.open;
    const dWide = this.doorway.width;
    const dDim = 256 - ((dUp * 120) | 0);
    for (let x = 0; x < VW; x++) {
      const k = (x + 0.5 - VW / 2) / F;
      const dx = fx + rx * k;
      const dy = fy + ry * k;
      let t = 1e9;
      let wall = 0;
      let u = 0;
      let along = 0;
      if (dx > 1e-6) {
        const tt = (xr - cx) / dx;
        if (tt < t) {
          t = tt;
          wall = 1;
          along = cy + dy * tt;
          u = along;
        }
      } else if (dx < -1e-6) {
        const tt = (xl - cx) / dx;
        if (tt < t) {
          t = tt;
          wall = 3;
          along = cy + dy * tt;
          u = h - along;
        }
      }
      if (dy > 1e-6) {
        const tt = (yb - cy) / dy;
        if (tt < t) {
          t = tt;
          wall = 2;
          along = cx + dx * tt;
          u = w - along;
        }
      } else if (dy < -1e-6) {
        const tt = (yt - cy) / dy;
        if (tt < t) {
          t = tt;
          wall = 0;
          along = cx + dx * tt;
          u = along;
        }
      }
      if (t < 1) t = 1;
      if (open) t = 1e9;
      zbuf[x] = t;
      const top = hy - ((wallH - EYE) * F) / t;
      const bot = hy + (EYE * F) / t;
      const y0 = Math.max(0, Math.ceil(top));
      const y1 = Math.min(VH, Math.ceil(bot));
      const span = bot - top;
      // light where the ray lands, a step in from the wall
      const hx2 = open ? 0 : Phaser.Math.Clamp(cx + dx * t, 30, w - 30) >> 1;
      const hy2 = open ? 0 : Phaser.Math.Clamp(cy + dy * t, 30, h - 30) >> 1;
      let m = (shade(t) * light[hy2 * cw + hx2]) >> 7;
      if (flash > 0 && t < 420) m += (flash * 110 * (1 - t / 420)) | 0;
      if (wall === 1 || wall === 3) m = (m * 218) >> 8;
      if (m > 256) m = 256;
      const dec = wdec[wall];
      const decW = wall === 0 || wall === 2 ? cw : chh;
      const du = open ? 0 : Phaser.Math.Clamp(along >> 1, 0, decW - 1);
      // (outdoors the low wall shows the foot of the wall's face, not the whole of it squashed)
      const v0 = this.sky ? 0.45 : 0;
      if (open) {
        // no walls out here: the far skyline, hills and a few blocks with the odd window lit
        const ri = ((Math.atan2(dy, dx) / (Math.PI * 2)) * 1024 + 2048) & 1023;
        const rh = ridge[ri];
        const sp = this.skyPic;
        if (sp) {
          // a skyline of its own: the picture four times round, every other one turned over so the ends meet
          let su = ((Math.atan2(dy, dx) / (Math.PI * 2) + 1) * 4 * sp.w) % (2 * sp.w);
          if (su >= sp.w) su = 2 * sp.w - 1 - su;
          const ui = su | 0;
          const tall = 132;
          const top = hyI - tall;
          for (let y = Math.max(0, top); y <= hyI && y < VH; y++) {
            const v = (y - top) / tall;
            const c = sp.d[Math.min(sp.h - 1, (v * sp.h) | 0) * sp.w + ui];
            const p2 = y * VW + x;
            if (v >= 0.3) buf[p2] = c | 0xff000000;
            else {
              // (its top melts into the sky)
              const k2 = ((v / 0.3) * 256) | 0;
              const a = buf[p2];
              buf[p2] = (0xff000000 | ((((a >> 16) & 255) * (256 - k2) + ((c >> 16) & 255) * k2) >> 8 << 16) | ((((a >> 8) & 255) * (256 - k2) + ((c >> 8) & 255) * k2) >> 8 << 8) | (((a & 255) * (256 - k2) + (c & 255) * k2) >> 8)) >>> 0;
            }
          }
        } else for (let y = Math.max(0, hyI - rh); y <= hyI && y < VH; y++) buf[y * VW + x] = rh > 13 && ((ri * 7 + y * 13) % 23 === 0) && y < hyI - 2 ? 0xff7fd2ff : 0xff24101c;
      } else if (wall !== 0 && walls && walls[wall]) {
        // a wall with a picture of its own (gfx/fpWalls.ts), as long as the wall is
        const wp = walls[wall]!;
        const ux = u < 0 ? 0 : u >= wp.w ? wp.w - 1 : u | 0;
        for (let y = y0; y < y1; y++) {
          const v = (y + 0.5 - top) / span;
          const wv = v * KEYV;
          let c = wp.d[(wv < 1 ? (wv * wp.h) | 0 : wp.h - 1) * wp.w + ux];
          const d = dec[((v * whh) | 0) * decW + du];
          if (d) c = bloody(c, d);
          // (the foot of it in shadow, like the back wall's)
          buf[y * VW + x] = lit(c, wv >= 1 ? (m * 96) >> 8 : m);
        }
      } else if (ok && (wall === 0 || plain)) {
        let sx: number;
        if (wall === 0) sx = u < 0 ? 0 : u >= w ? w - 1 : u | 0;
        else {
          // back and forth along the plain stretch, so it joins up with itself
          const q = ((u % (2 * plainW)) + 2 * plainW) % (2 * plainW);
          sx = (plain0 + (q < plainW ? q : 2 * plainW - 1 - q)) | 0;
        }
        const scol = (sx * ss) | 0;
        let lcol = -1;
        // (light through the crack between the leaves while it's still shut: this one opens)
        let crack = false;
        if (door && leaf && wall === 0 && u >= dx0 && u < dx0 + dW) {
          const lt = (u - dx0) / dW;
          const half = lt < 0.5 ? lt : 1 - lt;
          // (each leaf is hinged at its outer edge: what's left of it is squeezed toward the hinge)
          if (half < 0.5 * dWide) lcol = ((lt < 0.5 ? half / dWide : 1 - half / dWide) * leaf.w) | 0;
          crack = dUp === 0 && half > 0.482;
        }
        for (let y = y0; y < y1; y++) {
          const v = (y + 0.5 - top) / span;
          const fv = v0 + v * (1 - v0);
          const sy = (fv * faceRows) | 0;
          let c = snap[sy * sw + scol];
          let mm = m;
          if (w0 && wall === 0) {
            // the key colour, or something of the room's blended into it at an edge: the painted wall shows there
            // (darker where the room has laid a shadow over it)
            const kr = c & 255;
            const kg = (c >> 8) & 255;
            const kb = (c >> 16) & 255;
            if ((kr < kb ? kr : kb) - kg > 36 && (kr > kb ? kr - kb : kb - kr) < 30) {
              const wv = v * KEYV;
              const wu = u < 0 ? 0 : u >= w0.w ? w0.w - 1 : u | 0;
              c = w0.d[(wv < 1 ? (wv * w0.h) | 0 : w0.h - 1) * w0.w + wu];
              if (kg < 40 && kr < 246) mm = (m * kr) >> 8;
            }
          }
          if (lcol >= 0 && leaf) {
            const lv = (fv * FACE - dy0) / dH;
            if (lv >= 0 && lv < 1) {
              const lc = leaf.d[((lv * leaf.h) | 0) * leaf.w + lcol];
              if (lc >>> 24 >= 128) {
                c = crack && lv > 0.08 ? 0xff7ad2ff : lc;
                mm = crack ? 256 : (m * dDim) >> 8;
              }
            }
          }
          const d = dec[((v * whh) | 0) * decW + du];
          if (d) c = bloody(c, d);
          buf[y * VW + x] = lit(c, mm);
        }
      } else {
        const tx = ((((u * tu) | 0) % tw) + tw) % tw;
        for (let y = y0; y < y1; y++) {
          const v = (y + 0.5 - top) / span;
          const ty = (v * th) | 0;
          let c = tile[(ty < th ? ty : th - 1) * tw + tx];
          const d = dec[((v * whh) | 0) * decW + du];
          if (d) c = bloody(c, d);
          // a skirting board and a rail, so a plain wall isn't just a slab
          buf[y * VW + x] = lit(c, v > 0.93 ? (m * 140) >> 8 : v > 0.56 && v < 0.585 ? (m * 190) >> 8 : m);
        }
      }
      // the boxes this ray meets, farthest first
      let nh = 0;
      for (let i = 0; i < boxes.length && nh < 8; i++) {
        const b = boxes[i];
        if (!b.obj.active) continue;
        if (b.round) {
          const ox = cx - b.cx;
          const oy = cy - b.cy;
          const qa = dx * dx + dy * dy;
          const qb = ox * dx + oy * dy;
          const disc = qb * qb - qa * (ox * ox + oy * oy - b.r * b.r);
          if (disc <= 0) continue;
          const sq = Math.sqrt(disc);
          const te = (-qb - sq) / qa;
          if (te < 2 || te >= t) continue;
          let j = nh++;
          while (j > 0 && hitT[j - 1] < te) {
            hitT[j] = hitT[j - 1];
            hitL[j] = hitL[j - 1];
            hitI[j] = hitI[j - 1];
            hitF[j] = hitF[j - 1];
            j--;
          }
          hitT[j] = te;
          hitL[j] = (-qb + sq) / qa;
          hitI[j] = i;
          hitF[j] = 4;
          continue;
        }
        let t1 = -1e9;
        let t2 = 1e9;
        let t3 = -1e9;
        let t4 = 1e9;
        if (Math.abs(dx) < 1e-6) {
          if (cx < b.x0 || cx > b.x1) continue;
        } else {
          t1 = (b.x0 - cx) / dx;
          t2 = (b.x1 - cx) / dx;
          if (t1 > t2) {
            const q = t1;
            t1 = t2;
            t2 = q;
          }
        }
        if (Math.abs(dy) < 1e-6) {
          if (cy < b.y0 || cy > b.y1) continue;
        } else {
          t3 = (b.y0 - cy) / dy;
          t4 = (b.y1 - cy) / dy;
          if (t3 > t4) {
            const q = t3;
            t3 = t4;
            t4 = q;
          }
        }
        const te = t1 > t3 ? t1 : t3;
        const tl = t2 < t4 ? t2 : t4;
        if (tl < te || te < 2 || te >= t) continue;
        // (which face: 0 its far side, 1 its right, 2 its near side, 3 its left, as the 2D room sees it)
        const face = t1 > t3 ? (dx > 0 ? 3 : 1) : dy > 0 ? 0 : 2;
        let j = nh++;
        while (j > 0 && hitT[j - 1] < te) {
          hitT[j] = hitT[j - 1];
          hitL[j] = hitL[j - 1];
          hitI[j] = hitI[j - 1];
          hitF[j] = hitF[j - 1];
          j--;
        }
        hitT[j] = te;
        hitL[j] = tl;
        hitI[j] = i;
        hitF[j] = face;
      }
      for (let q = 0; q < nh; q++) {
        const b = boxes[hitI[q]];
        const te = hitT[q];
        const face = hitF[q];
        if (b.prop && cx > b.x0 - 8 && cx < b.x1 + 8 && cy > b.y0 - 8 && cy < b.y1 + 8) continue;
        const code = t3pix && b.mesh ? t3!.code(b.mesh) : 0;
        if (code) {
          // a building with a model: its pixels from that picture go in here, at this block's place in the order
          let m3 = shadeOut(te);
          if (flash > 0 && te < 420) m3 += (flash * 110 * (1 - te / 420)) | 0;
          if (m3 > 256) m3 = 256;
          const foot = Math.min(VH, Math.ceil(hy + (EYE * F) / te) + 2);
          const from = hyI < 0 ? 0 : hyI;
          let solid3 = 0;
          for (let y = 0; y < foot; y++) {
            const i3 = (VH - 1 - y) * VW + x;
            const c = t3pix![i3];
            if (c >>> 24 !== code) continue;
            // (a dark line round its outline, like every other drawing in the game: where the pixel next door isn't this building's)
            const edge = (x > 0 && t3pix![i3 - 1] >>> 24 !== code) || (x < VW - 1 && t3pix![i3 + 1] >>> 24 !== code) || (y > 0 && t3pix![i3 + VW] >>> 24 !== code) || (y < VH - 1 && t3pix![i3 - VW] >>> 24 !== code);
            buf[y * VW + x] = lit(c, edge ? (m3 * 0.34) | 0 : m3);
            if (y >= from) solid3++;
          }
          // (it hides whoever is behind it where it stands across the column from eye level down)
          if (solid3 > (foot - from) * 0.5 && te < zbuf[x]) zbuf[x] = te;
          continue;
        }
        // (a building's own wall on that side, where it has one: 1 right, 0 back, 3 left)
        const own = b.sides && face !== 2 && face !== 4 ? b.sides[face === 1 ? 0 : face === 0 ? 1 : 2] : null;
        const pic = own ?? b.pic ?? (b.spr ? this.pixels(b.spr.frame) : null);
        if (!pic) continue;
        const low = b.h < EYE - 2;
        const btop = hy - ((b.h - EYE) * F) / te;
        const bbot = hy + (EYE * F) / te;
        const by0 = Math.max(0, Math.ceil(btop));
        const by1 = Math.min(VH, Math.ceil(bbot));
        const bspan = bbot - btop;
        let col: number;
        let bm = open ? shadeOut(te) : (shade(te) * light[Phaser.Math.Clamp((cy + dy * te) >> 1, 0, chh - 1) * cw + Phaser.Math.Clamp((cx + dx * te) >> 1, 0, cw - 1)]) >> 7;
        if (flash > 0 && te < 420) bm += (flash * 110 * (1 - te / 420)) | 0;
        if (face === 4) {
          // round: the picture wraps it, and it darkens as it turns away
          const nx = (cx + dx * te - b.cx) / b.r;
          const ny = (cy + dy * te - b.cy) / b.r;
          const vl = Math.hypot(cx - b.cx, cy - b.cy) || 1;
          const vx = (cx - b.cx) / vl;
          const vy = (cy - b.cy) / vl;
          col = ((0.5 + 0.5 * (nx * vy - ny * vx)) * pic.w) | 0;
          bm = (bm * (120 + ((136 * Math.max(0, nx * vx + ny * vy)) | 0))) >> 8;
        } else if (face === 0 || face === 2) {
          let f = (cx + dx * te - b.x0) / (b.x1 - b.x0);
          if (face === 0) f = 1 - f;
          if (b.spr?.flipX && !own) f = 1 - f;
          col = (f * pic.w) | 0;
          if (own) bm = (bm * 185) >> 8;
        } else if (own) {
          // its own side wall: the front of the building is at the picture's left on its right side, at its right on its left
          const f = (cy + dy * te - b.y0) / (b.y1 - b.y0);
          col = ((face === 1 ? 1 - f : f) * pic.w) | 0;
          bm = (bm * (face === 1 ? 205 : 170)) >> 8;
        } else if (b.cube) {
          // a cube: the same face on its sides, a shade darker
          let f = (cy + dy * te - b.y0) / (b.y1 - b.y0);
          // (a crate's face wraps round its corners; a building's side reads the right way round, like its front)
          if ((face === 3) !== this.readable) f = 1 - f;
          col = (f * pic.w) | 0;
          bm = (bm * (open ? 150 : 185)) >> 8;
        } else {
          // a side: the edge of the picture, in shadow
          const f = (cy + dy * te - b.y0) / (b.y1 - b.y0);
          col = face === 1 ? pic.w - 1 - ((f * pic.w * 0.08) | 0) : (f * pic.w * 0.08) | 0;
          bm = (bm * 170) >> 8;
        }
        if (bm > 256) bm = 256;
        if (col < 0) col = 0;
        else if (col >= pic.w) col = pic.w - 1;
        let solid = 0;
        for (let y = by0; y < by1; y++) {
          const row = (((y + 0.5 - btop) / bspan) * pic.h) | 0;
          const c = pic.d[(row < pic.h ? row : pic.h - 1) * pic.w + col];
          if (c >>> 24 < 128) continue;
          buf[y * VW + x] = lit(c, bm);
          solid++;
        }
        if (low) {
          // its top, from its far edge to its near one
          const ft = Math.max(0, Math.ceil(hy + ((EYE - b.h) * F) / hitL[q]));
          let tm = (shade(te) * 300) >> 8;
          if (tm > 256) tm = 256;
          const tc = lit(b.top, tm);
          for (let y = ft; y < by0; y++) buf[y * VW + x] = tc;
          if (te < lowZ[x]) {
            lowZ[x] = te;
            lowTop[x] = ft;
          }
        } else if (solid > (by1 - by0) * 0.5 && te < zbuf[x]) zbuf[x] = te;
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
    if (back > 0) this.backside(g, hy * 2, back);
    this.specials.under(g);
    // (dying: whatever you were holding drops out of the picture)
    const dead = this.death.active;
    const drop = dead ? this.death.hand(now) : 0;
    if (drop < 500) {
      if (drop) g.translate(0, drop);
      if (!this.world.unarmed && !this.specials.handsBusy && !this.sword?.drawn) this.hand.draw(g, this.bob);
      if (this.sword && !this.specials.handsBusy) this.sword.draw(g);
      if (drop) g.setTransform(1, 0, 0, 1, 0, 0);
    }
    this.specials.over(g);
    if (dead) {
      this.death.warp(g, this.hi, now);
      this.death.over(g, now);
    } else this.overlay(g, now, fx, fy, rx, ry);
  }

  /** You've died: the view goes down with you (`land`: how long until the body hits the floor). */
  die(gore: boolean, land: number) {
    this.death.begin(this.sc, gore, land);
  }

  /** The words the 2D death slams up, shown in here too. */
  dieSay(text: string, color: string, size: number, hold: number) {
    this.death.say(this.sc.time.now, text, color, size, hold);
  }

  // ------------------------------------------------------------------ the things in the room

  private look(e: Foe): FoeLook | null {
    const key = e.texture.key;
    let l = this.looks.get(key);
    if (l === undefined) {
      l = fpFoeArt(this.sc, key);
      // (null while its pictures are on their way: ask again next time)
      if (l !== null || !fpFoeArt.pending(key)) this.looks.set(key, l);
    }
    return l ?? null;
  }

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
    const boxed = this.boxed;
    const add = (o: Obj | null, wx: number, wy: number, kind: Item["kind"], shadow: boolean, foe: Foe | null, bit = -1, up = 0) => {
      const dx = wx - cx;
      const dy = wy - cy;
      const t = dx * fx + dy * fy;
      if (t < (kind === 4 ? 10 : kind === 5 ? 22 : kind === 6 ? 16 : NEAR)) return;
      items.push({ o, t, s: dx * rx + dy * ry, kind, shadow, foe, bit, up });
    };
    const promptObj = (this.world.prompt?.() ?? null) as unknown as Obj | null;
    const skip = this.world.skip;
    // (a street: anything drawn above where the street starts is up in the air over its near edge)
    const gTop = this.world.groundTop ?? 0;
    const marks = !!this.world.marks;
    const floats = this.world.floats ? new Set<object>(this.world.floats()) : null;
    const one = (o: Obj & { texture?: { key: string }; originY?: number }, box: Obj | null) => {
      if (!o.visible || o.alpha < 0.02 || o === me || o === (this.img as unknown as Obj) || o.name === "nofp" || skip?.(o)) return;
      if (box) {
        // a boxed-up prop (a barrel, a crate): its picture stands where the box is, its label floats over it
        if (o.type === "Text") add(o, box.x, box.y, 2, false, null);
        else if ((o.type === "Sprite" || o.type === "Image") && o.texture) {
          if (gTop) {
            // (on a street, something built of parts: each part where it's put, a turret up on its tank)
            const im = o as unknown as Phaser.GameObjects.Image;
            const base = box.y + im.y + (1 - (im.originY ?? 0.5)) * im.displayHeight;
            const row = Math.max(box.y, gTop + 6);
            add(o, box.x + im.x, row, 0, row === box.y && im.y === 0, null, -1, Math.max(0, row - base));
          } else add(o, box.x, box.y, 0, true, null);
        }
        return;
      }
      const x = o.x;
      const y = o.y;
      if (marks && (o.type === "Rectangle" || o.type === "Ellipse" || o.type === "Arc")) {
        if (o.depth < this.standing || o.depth >= this.topmost) return;
        const base = (o as unknown as { data?: { get(k: string): unknown } | null }).data?.get("fpBase");
        const hung = (o as unknown as { data?: { get(k: string): unknown } | null }).data?.get("fpUp");
        if (typeof base === "number") add(o, x, base, 7, false, null, -1, typeof hung === "number" ? hung : Math.max(1, base - y));
        else if (y < gTop) add(o, x, gTop + 6, 7, false, null, -1, gTop - y);
        else add(o, x, y, 7, false, null, -1, 0);
        return;
      }
      if (o.type === "Text") {
        // (a sign hung over something says where that something stands: it goes up there, not out on the ground)
        const base = (o as unknown as { data?: { get(k: string): unknown } | null }).data?.get("fpBase");
        const hung = (o as unknown as { data?: { get(k: string): unknown } | null }).data?.get("fpUp");
        if (typeof base === "number") add(o, x, base, 2, false, null, -1, typeof hung === "number" ? hung : Math.max(1, base - y));
        else if (o.depth >= this.standing && o !== promptObj) add(o, x, y + 34, 2, false, null);
        return;
      }
      if (o.depth < this.standing || o.depth >= this.topmost || boxed.has(o)) return;
      // (an enemy with a body of its own in here: its 2D remains aren't shown, what's left of the body is)
      if (this.bodies.known.has(o) ? !foes.has(o) || (o as unknown as Foe).dead : !foes.has(o) && !!o.texture && FpBodies.ready(o.texture.key)) return;
      if (o.type === "Sprite" || o.type === "Image") {
        if (!o.texture || o.texture.key === "fp:view" || FLAT_ANY.test(o.texture.key) || (o.depth < 30 && FLAT.test(o.texture.key))) return;
        if (shots.has(o) || floats?.has(o)) add(o, x, y, 1, false, null);
        else if (gTop && y + (1 - (o.originY ?? 0.5)) * (o as unknown as Phaser.GameObjects.Image).displayHeight < gTop - 4)
          add(o, x, gTop + 6, 0, false, null, -1, gTop - (y + (1 - (o.originY ?? 0.5)) * (o as unknown as Phaser.GameObjects.Image).displayHeight));
        else if (foes.has(o)) add(o, x, y, 0, true, o as unknown as Foe);
        else if (picks.has(o)) add(o, x, y, 0, true, null);
        // (in a room, anything drawn that high up is an effect in the air; in town, depth is just how far south it is)
        else if (o.depth >= 600 && !this.open) add(o, x, y, 1, false, null);
        // (things drawn from their base in the 2D room stand a little further up it than a body's middle would)
        else add(o, x, (o.originY ?? 0.5) >= 0.8 ? y - 20 : y, 0, this.open && o.texture.key.startsWith("spr_"), null);
      }
    };
    for (const o of sc.children.list as Obj[]) {
      if (o.scrollFactorX !== 1) continue;
      if (o.type === "Container") {
        if (!o.visible || o.depth < this.standing || o.depth >= this.topmost || boxed.has(o)) continue;
        for (const ch of (o as unknown as Phaser.GameObjects.Container).list as Obj[]) one(ch, o);
      } else one(o, null);
    }
    const bits = this.gore.bits;
    for (let i = 0; i < bits.length; i++) add(null, bits[i].x, bits[i].y, 4, false, null, i);
    const limbs = this.bodies.limbs;
    for (let i = 0; i < limbs.length; i++) add(null, limbs[i].x, limbs[i].y, 5, false, null, i);
    const fxs = this.fx.list;
    for (let i = 0; i < fxs.length; i++) add(null, fxs[i].x, fxs[i].y, 6, false, null, i);
    // (far to near; a gore animation goes over whatever it's coming out of)
    items.sort((a, b) => b.t - (b.kind === 6 ? 9 : 0) - (a.t - (a.kind === 6 ? 9 : 0)));
    const zbuf = this.zbuf;
    for (const it of items) {
      const sx = SW / 2 + (it.s * F2) / it.t;
      const k = it.foe && it.t < SPACE ? F2 / (SPACE - (SPACE - it.t) * 0.4) : F2 / it.t;
      if (it.kind === 4) {
        const b = bits[it.bit];
        const col = (sx / 2) | 0;
        if (col < 0 || col >= VW || zbuf[col] < it.t) continue;
        // (one that flies right past your face is a fleck, not a wall of red)
        const r = Math.min(18, Math.max(1.5, b.r * k));
        const y = hy + (EYE - b.z) * k;
        g.globalAlpha = Math.min(1, b.life / 300) * Math.min(1, it.t / 40);
        g.fillStyle = b.col;
        if (b.kind === 0) {
          g.beginPath();
          g.ellipse(sx, y, r, r * 1.25, 0, 0, Math.PI * 2);
          g.fill();
        } else {
          // a chunk: a lump with a dark underside and a wet highlight, turning as it flies
          g.save();
          g.translate(sx, y);
          g.rotate(b.spin);
          g.fillRect(-r, -r * 0.7, r * 2, r * 1.4);
          g.fillStyle = "rgba(0,0,0,0.45)";
          g.fillRect(-r, r * 0.2, r * 2, r * 0.5);
          g.fillStyle = b.kind === 2 ? "rgba(255,255,255,0.5)" : "rgba(255,120,120,0.55)";
          g.fillRect(-r * 0.5, -r * 0.6, r * 0.7, r * 0.3);
          g.restore();
        }
        g.globalAlpha = 1;
        continue;
      }
      if (it.kind === 6) {
        const f = fxs[it.bit];
        const col = (sx / 2) | 0;
        if (col < 0 || col >= VW || zbuf[col] < it.t - 10) continue;
        this.fx.draw(g, f, sx, hy + (EYE - f.z) * k, k, f.dx * rx + f.dy * ry, it.t / 60);
        continue;
      }
      if (it.kind === 5) {
        const l = limbs[it.bit];
        const col = (sx / 2) | 0;
        if (col < 0 || col >= VW || zbuf[col] < it.t) continue;
        const lw = l.sw * l.u * k;
        const lh = l.sh * l.u * k;
        if (lw < 1 || lh < 1) continue;
        g.save();
        g.translate(sx, hy + (EYE - l.z) * k);
        // (lying on the floor it's seen at a slant)
        if (l.landed) g.scale(1, 0.62);
        g.rotate(l.rot + (l.twitch > 0 ? Math.sin(now / 38 + it.bit * 2.1) * 0.16 * Math.min(1, l.twitch / 700) * (Math.sin(now / 310 + it.bit) > -0.2 ? 1 : 0) : 0));
        if (l.flip) g.scale(-1, 1);
        g.globalAlpha = l.whole ? Math.min(1, l.life / 9000) : Math.min(1, l.life / 1500);
        g.imageSmoothingEnabled = l.u * k < 1;
        try {
          g.drawImage(l.img, 0, 0, l.sw, l.sh, -lw / 2, -lh / 2, lw, lh);
        } catch {
          /* not drawable: leave it out */
        }
        g.imageSmoothingEnabled = false;
        if (l.cut >= 0) {
          // the wet end
          const ex = l.cut === 2 ? -lw / 2 : l.cut === 3 ? lw / 2 : 0;
          const ey = l.cut === 0 ? -lh / 2 : l.cut === 1 ? lh / 2 : 0;
          const across = l.cut < 2;
          const ew = across ? lw * 0.17 : Math.max(2, lw * 0.1);
          const eh = across ? Math.max(2, lh * 0.1) : lh * 0.2;
          g.fillStyle = l.blood[0];
          g.beginPath();
          g.ellipse(ex, ey, ew, eh, 0, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = l.blood[1];
          g.beginPath();
          g.ellipse(ex, ey, ew * 0.6, eh * 0.6, 0, 0, Math.PI * 2);
          g.fill();
          if (l.bone) {
            g.fillStyle = "#efe7d2";
            g.beginPath();
            g.ellipse(ex, ey, Math.max(1, ew * 0.2), Math.max(1, eh * 0.3), 0, 0, Math.PI * 2);
            g.fill();
          }
        }
        g.restore();
        continue;
      }
      const o = it.o as unknown as Spr;
      if (it.kind === 2) {
        if (this.open) {
          // outdoors: only the signs near you (a big one hung up high shows from further), and not through a building
          const col = Phaser.Math.Clamp((sx / 2) | 0, 0, VW - 1);
          if (it.t > (it.up ? 1500 : 560) || zbuf[col] < it.t - 90) continue;
        }
        this.text(g, it.o as unknown as Phaser.GameObjects.Text, sx, hy, k, it.up ?? 0);
        continue;
      }
      if (it.kind === 7) {
        this.shape(g, it, sx, hy, k, fx, fy, rx, ry);
        continue;
      }
      if (it.foe && !it.foe.dead) {
        const pose = this.bodies.pose(it.foe as unknown as Victim, this.px, this.py);
        if (pose) {
          this.body(g, it, pose, sx, k, hy, now);
          continue;
        }
      }
      // an enemy with first-person pictures of its own shows those; everything else, its picture from the 2D room
      const look = it.foe && !it.foe.dead ? this.look(it.foe) : null;
      let fr = o.frame;
      const W = Math.abs(o.displayWidth) * k;
      const H = Math.abs(o.displayHeight) * k;
      let flip = o.flipX;
      // turned away from you: its side or its back, bobbing as it goes
      let turned = false;
      // a boss whose sheet has it from every side (rendered from a model): the frame it's on, from the side you see
      const sides = it.foe && !it.foe.dead ? ((it.foe as unknown as { sides?: number }).sides ?? 1) : 1;
      const block = sides > 1 && fr ? (fr.texture.frameTotal - 1) / sides : 0;
      if (block >= 1 && Number.isInteger(block) && it.foe) {
        const d = fpSide(it.foe as unknown as Phaser.GameObjects.Sprite, this.px, this.py);
        fr = sc.textures.getFrame(fr.texture.key, d * block + (Number(fr.name) % block)) ?? fr;
        flip = false;
      } else if (look && it.foe) {
        const side = look.side(it.foe, this.px, this.py);
        if (side >= 0) {
          turned = true;
          fr = sc.textures.getFrame(look.key, side) ?? fr;
          flip = false;
        }
      }
      const src = fr?.source?.image as (CanvasImageSource & { width?: number }) | undefined;
      let sxr = fr ? fr.cutX : 0;
      let syr = fr ? fr.cutY : 0;
      let sw = fr ? fr.cutWidth : 0;
      let sh = fr ? fr.cutHeight : 0;
      if (!fr || !src || !(src instanceof HTMLImageElement || src instanceof HTMLCanvasElement)) continue;
      if (W < 1 || H < 1) continue;
      const cxs = sx + (0.5 - o.originX) * W;
      if (cxs + W < 0 || cxs - W > SW) continue;
      // hidden behind a wall-high prop? Draw only the columns in front of it
      const c0 = Math.max(0, ((cxs - W / 2) / 2) | 0);
      const c1 = Math.min(VW - 1, ((cxs + W / 2) / 2) | 0);
      let vis = 0;
      let part = 0;
      const lowZ = this.lowZ;
      const lowTop = this.lowTop;
      for (let c = c0; c <= c1; c++)
        if (zbuf[c] >= it.t) {
          vis++;
          if (lowZ[c] < it.t - 4) part++;
        }
      if (c1 >= c0 && !vis) continue;
      const clipped = c1 >= c0 && (vis < c1 - c0 + 1 || part > 0);
      // where the frame's top edge sits: standing things on the floor, floating things at chest height
      let top: number;
      const crop = o.isCropped ? o._crop : undefined;
      if (it.kind === 1) {
        const slope = this.slopes.get(it.o as object);
        const zz = slope === undefined ? 26 : Phaser.Math.Clamp(EYE - 14 + slope * it.t, 5, this.wallH - 6);
        top = hy + (EYE - zz) * k - H / 2;
      }
      else if (crop) {
        // a severed piece: it goes up and comes down as it flies
        let t0 = this.flying.get(o);
        if (t0 === undefined) this.flying.set(o, (t0 = now));
        const tau = (now - t0) / 1000;
        const lift = Math.max(0, 150 * tau - 260 * tau * tau);
        top = hy + (EYE - lift) * k - ((crop.ch / fr.cutHeight) * H) / 2 - o.originY * H;
      } else top = hy + (EYE - (it.up ?? 0)) * k - H - (turned ? Math.abs(Math.sin(now / 95 + it.foe!.x * 0.05)) * 2.2 * k : 0);
      if (it.shadow) {
        const r = Math.max(3, W * 0.3);
        g.fillStyle = "rgba(0,0,0,0.38)";
        g.beginPath();
        g.ellipse(cxs, hy + EYE * k, r, Math.max(1.5, (r * EYE) / it.t), 0, 0, Math.PI * 2);
        g.fill();
      }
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
      let from: CanvasImageSource = src;
      // seen close up, a small picture gets its edges rounded off
      if (it.kind === 0 && dw / sw > 2.6) {
        const sm = this.smoothed(fr);
        if (sm) {
          pic = from = sm;
          sxr = (sxr - fr.cutX) * 4;
          syr = (syr - fr.cutY) * 4;
          sw *= 4;
          sh *= 4;
        }
      }
      // standing things take the light of where they stand
      let dim = 256;
      if (it.kind === 0 && !this.open) {
        const li = this.light[Phaser.Math.Clamp(o.y >> 1, 0, this.ch - 1) * this.cw + Phaser.Math.Clamp(o.x >> 1, 0, this.cw - 1)];
        dim = Math.min(256, ((shade(it.t) * li) >> 7) + ((this.hand.light() * 90 * Math.max(0, 1 - it.t / 420)) | 0));
      }
      if (o.isTinted || dim < 232) {
        // a tint: redraw the frame through a scrap canvas (a flash fills it, a colour multiplies it)
        const sc2 = this.scratch;
        const x2 = this.scx;
        if (sc2.width < sw) sc2.width = Math.ceil(sw);
        if (sc2.height < sh) sc2.height = Math.ceil(sh);
        x2.globalCompositeOperation = "copy";
        x2.drawImage(from, sxr, syr, sw, sh, 0, 0, sw, sh);
        const fill = o.isTinted && !!o.tintFill;
        x2.globalCompositeOperation = fill ? "source-in" : "multiply";
        const tc = o.isTinted ? o.tintTopLeft : 0xffffff;
        x2.fillStyle = fill || dim >= 256 ? css(tc) : `rgb(${(((tc >> 16) & 255) * dim) >> 8},${(((tc >> 8) & 255) * dim) >> 8},${((tc & 255) * dim) >> 8})`;
        x2.fillRect(0, 0, sw, sh);
        if (!fill) {
          x2.globalCompositeOperation = "destination-in";
          x2.drawImage(from, sxr, syr, sw, sh, 0, 0, sw, sh);
        }
        pic = sc2;
        sxr = 0;
        syr = 0;
      }
      g.save();
      if (clipped) {
        g.beginPath();
        // (runs of columns that show down to the same row: all the way, or to the top of a crate in front)
        let run = -1;
        let runH = 0;
        for (let c = c0; c <= c1 + 1; c++) {
          const hh = c <= c1 && zbuf[c] >= it.t ? (lowZ[c] < it.t - 4 ? lowTop[c] * 2 : SH) : -1;
          if (run >= 0 && hh !== runH) {
            if (runH > 0) g.rect(run * 2, 0, (c - run) * 2, runH);
            run = -1;
          }
          if (hh >= 0 && run < 0) {
            run = c;
            runH = hh;
          }
        }
        g.clip();
      }
      g.translate(cxs, top + H / 2);
      if (it.kind === 0 && o.rotation && !turned) g.rotate(o.rotation);
      if (it.foe?.isBoss) {
        // rocked by the shot that just landed
        const bh = this.bossHit.get(it.foe);
        const bt = bh ? now - bh.at : 999;
        if (bh && bt >= 0 && bt < 190) {
          const j = (1 - bt / 190) * bh.by;
          g.translate(bh.side * j * W * 0.03, -j * H * 0.012);
          g.rotate(bh.side * j * 0.045);
        }
      }
      if (flip) g.scale(-1, 1);
      // (anything but an enemy thins out as it gets right in your face: effects at your feet, whoever's following you)
      // (and a burst going off at your feet would fill the screen: effects thin out sooner still; shots don't)
      const isShot = it.kind === 1 && shots.has(it.o as Obj);
      g.globalAlpha = (this.open && it.kind === 0 && o.alpha > 0.3 ? 1 : Math.min(1, o.alpha)) * (it.foe ? 1 : this.open && it.kind === 0 ? Phaser.Math.Clamp((it.t - NEAR) / 16, 0, 1) : it.kind === 1 && !isShot ? Phaser.Math.Clamp((it.t - 50) / 170, 0, 1) * (floats?.has(it.o as object) ? 0.42 : 1) : Phaser.Math.Clamp((it.t - NEAR) / 60, 0, 1));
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
  }

  /** An enemy with a body of its own: its picture for the side you see it from, walking, with what's been done to it. */
  private body(g: CanvasRenderingContext2D, it: Item, p: BodyPose, sx: number, k: number, hy: number, now: number) {
    const e = it.foe!;
    const o = e as unknown as Spr & { state?: string };
    const sh = p.sheet;
    const def = p.def;
    const b = sh.box[p.dir] ?? sh.box[0];
    const b0 = sh.box[0];
    // (sized by how tall it stands facing you, so it doesn't grow and shrink as it turns)
    const scale = ((def.h * p.big) / Math.max(1, b0[3] - b0[1])) * k;
    const S = sh.s;
    const W = S * scale;
    const fat = p.wide / p.big;
    const floats = (def.lift ?? 0) > 0;
    const lift = floats ? (def.lift! + Math.sin(now / 320 + e.x * 0.05) * 3) * k : 0;
    const ground = hy + EYE * k;
    const H0 = b[3] - b[1];
    const sunk = p.st.sunk * (b[3] - (b[1] + def.legs * H0)) * scale;
    const top = ground - lift - b[3] * scale + sunk;
    // (drawn about its own middle: broader or slighter, and the other way round for some)
    const left = -((b[0] + b[2]) / 2) * scale;
    const bl = sx - ((b[2] - b[0]) / 2) * scale * fat;
    const br = sx + ((b[2] - b[0]) / 2) * scale * fat;
    if (br < 0 || bl > SW) return;
    const zbuf = this.zbuf;
    const lowZ = this.lowZ;
    const lowTop = this.lowTop;
    const c0 = Math.max(0, (bl / 2) | 0);
    const c1 = Math.min(VW - 1, (br / 2) | 0);
    let vis = 0;
    let part = 0;
    for (let c = c0; c <= c1; c++)
      if (zbuf[c] >= it.t) {
        vis++;
        if (lowZ[c] < it.t - 4) part++;
      }
    if (c1 >= c0 && !vis) return;
    const clipped = c1 >= c0 && (vis < c1 - c0 + 1 || part > 0);
    // its shadow
    const r = Math.max(3, (br - bl) * 0.42);
    g.fillStyle = `rgba(0,0,0,${floats ? 0.26 : 0.4})`;
    g.beginPath();
    g.ellipse(sx, ground, r, Math.max(1.5, (r * EYE) / it.t), 0, 0, Math.PI * 2);
    g.fill();
    let dim = 256;
    if (!this.open) {
      const li = this.light[Phaser.Math.Clamp(e.y >> 1, 0, this.ch - 1) * this.cw + Phaser.Math.Clamp(e.x >> 1, 0, this.cw - 1)];
      dim = Math.min(256, ((shade(it.t) * li) >> 7) + ((this.hand.light() * 90 * Math.max(0, 1 - it.t / 420)) | 0));
    }
    const pic = this.bodies.paint(p, o.isTinted ? o.tintTopLeft : null, o.isTinted && !!o.tintFill, dim);
    g.save();
    if (clipped) {
      g.beginPath();
      let run = -1;
      let runH = 0;
      for (let c = c0; c <= c1 + 1; c++) {
        const hh = c <= c1 && zbuf[c] >= it.t ? (lowZ[c] < it.t - 4 ? lowTop[c] * 2 : SH) : -1;
        if (run >= 0 && hh !== runH) {
          if (runH > 0) g.rect(run * 2, 0, (c - run) * 2, runH);
          run = -1;
        }
        if (hh >= 0 && run < 0) {
          run = c;
          runH = hh;
        }
      }
      g.clip();
    }
    // winding up to hit you: it rears back, then comes forward
    if (o.state === "windup" || o.state === "dash") {
      g.translate(sx, ground);
      const lean = o.state === "dash" ? 1.1 : 1 + Math.sin(now / 45) * 0.03;
      g.scale(lean, lean);
      g.translate(-sx, -ground);
    }
    // reeling from a hit: right back on its heels, and a moment before it's upright again
    const reel = this.bodies.reel(p, now);
    if (reel > 0) {
      g.translate(sx, ground);
      g.rotate(-p.st.reelSide * 0.2 * reel);
      g.scale(1 + 0.05 * reel, 1 - 0.08 * reel);
      g.translate(-sx, -ground);
    }
    // limping: it drops onto the bad leg every other step
    const limp = this.bodies.limp(p);
    if (limp > 0) {
      g.translate(sx, ground);
      g.rotate(0.07 * limp * (p.flip ? -1 : 1));
      g.translate(-sx, -ground + 3.2 * limp * Math.min(3, k));
    }
    // knocked by a shot: it rocks away from where it landed
    const jolt = this.bodies.jolt(p, now);
    if (jolt > 0) {
      g.translate(sx, ground);
      g.rotate(-p.joltSide * 0.075 * jolt);
      g.translate(-sx, -ground - 2.5 * jolt * Math.min(3, k));
    }
    g.translate(sx, 0);
    g.scale(p.flip ? -fat : fat, 1);
    g.globalAlpha = Math.min(1, o.alpha);
    g.imageSmoothingEnabled = scale < 0.9;
    try {
      g.drawImage(pic, 0, 0, S, S, left, top, W, W);
    } catch {
      /* not drawable: leave it out */
    }
    g.imageSmoothingEnabled = false;
    g.restore();
    if (e.hp < e.maxHp && e.maxHp > 0) {
      const bw = Phaser.Math.Clamp((br - bl) * 0.8, 18, 130);
      const by = top + (p.st.lost & 1 ? b[1] + def.head * H0 : b[1]) * scale;
      g.fillStyle = "rgba(0,0,0,0.7)";
      g.fillRect(sx - bw / 2 - 1, by - 11, bw + 2, 6);
      g.fillStyle = "#ef4444";
      g.fillRect(sx - bw / 2, by - 10, (bw * Math.max(0, e.hp)) / e.maxHp, 4);
    }
  }

  /**
   * Something drawn with a shape on a street: a warning ring or lane lies on the ground where it's drawn; a bar or a
   * lamp that's hung up (drawn above the street, or told where it stands) faces you up there.
   */
  private shape(g: CanvasRenderingContext2D, it: Item, sx: number, hy: number, k: number, fx: number, fy: number, rx: number, ry: number) {
    const o = it.o as unknown as Phaser.GameObjects.Rectangle & { radius?: number };
    const col = Phaser.Math.Clamp((sx / 2) | 0, 0, VW - 1);
    if (this.zbuf[col] < it.t - 30) return;
    const w = Math.abs(o.displayWidth);
    const h = Math.abs(o.displayHeight);
    const round = o.type !== "Rectangle";
    const fill = o.isFilled ? css(o.fillColor, Math.min(1, o.fillAlpha * o.alpha)) : null;
    const stroke = o.isStroked ? css(o.strokeColor, Math.min(1, o.strokeAlpha * o.alpha)) : null;
    if (!fill && !stroke) return;
    g.save();
    if (o.blendMode === Phaser.BlendModes.ADD) g.globalCompositeOperation = "lighter";
    g.beginPath();
    if (it.up) {
      // (hung up: it's the size it is, near or far, like a sign)
      const z = Math.min(k, 2.4);
      const W = w * z;
      const H = h * z;
      const x0 = sx - o.originX * W;
      const y0 = hy + (EYE - it.up) * k - o.originY * H;
      if (round) g.ellipse(x0 + W / 2, y0 + H / 2, W / 2, H / 2, 0, 0, Math.PI * 2);
      else g.rect(x0, y0, W, H);
    } else {
      // flat on the ground: its outline, point by point
      const cx = o.x + (0.5 - o.originX) * w;
      const cy = o.y + (0.5 - o.originY) * h;
      const n = round ? 14 : 4;
      const rot = round ? 0 : o.rotation;
      const cr = Math.cos(rot);
      const sr = Math.sin(rot);
      let any = false;
      for (let i = 0; i < n; i++) {
        let lx: number;
        let ly: number;
        if (round) {
          lx = (Math.cos((i / n) * Math.PI * 2) * w) / 2;
          ly = (Math.sin((i / n) * Math.PI * 2) * h) / 2;
        } else {
          lx = (i === 0 || i === 3 ? -w : w) / 2;
          ly = (i < 2 ? -h : h) / 2;
        }
        const dx = cx + lx * cr - ly * sr - this.px;
        const dy = cy + lx * sr + ly * cr - this.py;
        let t = dx * fx + dy * fy;
        if (t >= NEAR) any = true;
        // (a small mark half behind you isn't drawn at all; a long lane is cut short)
        else if (round || w < 200) {
          any = false;
          break;
        }
        t = Math.max(t, 12);
        const px2 = SW / 2 + ((dx * rx + dy * ry) * F2) / t;
        const py2 = hy + (EYE * F2) / t;
        if (i) g.lineTo(px2, py2);
        else g.moveTo(px2, py2);
      }
      if (!any) {
        g.restore();
        return;
      }
      g.closePath();
    }
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = Math.max(1.5, Math.min(6, (o.lineWidth || 2) * k));
      g.stroke();
    }
    g.restore();
  }

  private text(g: CanvasRenderingContext2D, t: Phaser.GameObjects.Text, sx: number, hy: number, k: number, up = 0) {
    const cv = t.canvas;
    if (!cv || cv.width < 2 || cv.height < 2) return;
    // (a hung sign is part of the street: it's the size it is, near or far)
    const z = up ? Phaser.Math.Clamp(k, 0.3, 2.2) : Phaser.Math.Clamp(k, 0.75, 1.5);
    const W = t.displayWidth * z;
    const H = t.displayHeight * z;
    g.globalAlpha = Math.min(1, t.alpha);
    g.imageSmoothingEnabled = true;
    try {
      g.drawImage(cv, sx - W / 2, hy + (EYE - (up || 66)) * k - H / 2, W, H);
    } catch {
      /* nothing */
    }
    g.imageSmoothingEnabled = false;
    g.globalAlpha = 1;
  }

  // ------------------------------------------------------------------ over the top

  private overlay(g: CanvasRenderingContext2D, now: number, fx: number, fy: number, rx: number, ry: number) {
    // blood on your face, and the red of being hit
    this.gore.lens(g, SW, SH);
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
    if (this.world.unarmed) {
      this.wayfinding(g, now);
      return this.fades(g);
    }
    // crosshair (the drawn mouse cursor is hidden in here); it opens when you fire and crosses when you hit
    const kick = this.sword?.drawn ? this.sword.kick : this.hand.kick;
    const kx = SW / 2;
    const ky = SH / 2;
    const gap = 5 + kick * 6;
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
    const hit = this.gore.hitMark;
    if (hit > 0) {
      g.globalAlpha = Math.min(1, hit * 1.4);
      g.strokeStyle = "#ff3b3b";
      g.lineWidth = 3;
      g.beginPath();
      for (const [ax, ay] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        g.moveTo(kx + ax * 9, ky + ay * 9);
        g.lineTo(kx + ax * 17, ky + ay * 17);
      }
      g.stroke();
      g.globalAlpha = 1;
    }
    this.fades(g);
  }

  /** Unarmed (the town): a dot to look along, the prompt for whatever you're next to, and which way to go. */
  private wayfinding(g: CanvasRenderingContext2D, now: number) {
    g.fillStyle = "rgba(0,0,0,0.6)";
    g.fillRect(SW / 2 - 2, SH / 2 - 2, 4, 4);
    g.fillStyle = "#ffd23f";
    g.fillRect(SW / 2 - 1, SH / 2 - 1, 2, 2);
    const pr = this.world.prompt?.();
    if (pr && pr.visible && pr.canvas && pr.canvas.width > 2) {
      const W = pr.displayWidth * 1.35;
      const H = pr.displayHeight * 1.35;
      g.imageSmoothingEnabled = true;
      try {
        g.drawImage(pr.canvas, SW / 2 - W / 2, SH - 118 - H / 2, W, H);
      } catch {
        /* nothing */
      }
      g.imageSmoothingEnabled = false;
    }
    const way = this.world.guide?.();
    if (way !== null && way !== undefined) {
      // a solid arrow hanging in the air in the middle of the view, lying flat like a compass needle and seen from a
      // little above: it turns to point at the objective (away from you: dead ahead; towards you: it's behind you)
      const rel = Phaser.Math.Angle.Wrap(way - this.yaw);
      const ca = Math.cos(rel);
      const sa = Math.sin(rel);
      const ox = SW / 2;
      const oy = 136 + Math.sin(now / 260) * 4;
      const D = 250;
      const st = 0.62;
      const ct = 0.785;
      const Z = 1.3;
      const T = 8 * Z;
      const shape: Array<[number, number]> = [
        [0, 40],
        [27, -3],
        [10, -3],
        [10, -36],
        [-10, -36],
        [-10, -3],
        [-27, -3],
      ];
      const pt = (x: number, z: number, y: number): [number, number, number] => {
        const X = (x * ca + z * sa) * Z;
        const Zd = (-x * sa + z * ca) * Z;
        const d = D + Zd * ct - y * st;
        return [ox + (X * D) / d, oy - ((Zd * st + y * ct) * D) / d, d];
      };
      const top = shape.map(([x, z]) => pt(x, z, T));
      const bot = shape.map(([x, z]) => pt(x, z, -T));
      g.save();
      g.lineJoin = "round";
      // its shadow on nothing in particular, a little below it
      g.fillStyle = "rgba(0,0,0,0.28)";
      g.beginPath();
      shape.forEach(([x, z], i) => {
        const p = pt(x, z, -T * 4.2);
        if (i) g.lineTo(p[0], p[1]);
        else g.moveTo(p[0], p[1]);
      });
      g.closePath();
      g.fill();
      // its sides, the far ones first
      const n = shape.length;
      const sides = shape.map((_, i) => i).sort((a, b) => top[b][2] + top[(b + 1) % n][2] - (top[a][2] + top[(a + 1) % n][2]));
      for (const i of sides) {
        const j = (i + 1) % n;
        // (lit from the left)
        const ex = (shape[j][0] - shape[i][0]) * ca + (shape[j][1] - shape[i][1]) * sa;
        const lit3 = 0.5 + 0.5 * Phaser.Math.Clamp(-ex / 40, -1, 1);
        g.beginPath();
        g.moveTo(top[i][0], top[i][1]);
        g.lineTo(top[j][0], top[j][1]);
        g.lineTo(bot[j][0], bot[j][1]);
        g.lineTo(bot[i][0], bot[i][1]);
        g.closePath();
        g.lineWidth = 3;
        g.strokeStyle = "#000";
        g.stroke();
        g.fillStyle = `rgb(${(120 + 80 * lit3) | 0},${(78 + 60 * lit3) | 0},${(8 + 14 * lit3) | 0})`;
        g.fill();
      }
      // ...and its top
      g.beginPath();
      top.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      g.closePath();
      g.lineWidth = 3;
      g.strokeStyle = "#000";
      g.stroke();
      g.fillStyle = "#ffd23f";
      g.fill();
      // (a glint along its spine)
      const a0 = pt(0, 30, T);
      const a1 = pt(0, -30, T);
      g.strokeStyle = "rgba(255,255,255,0.55)";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(a0[0], a0[1]);
      g.lineTo(a1[0], a1[1]);
      g.stroke();
      g.restore();
    }
  }

  /** The scene camera's flashes and fades, which this view would otherwise cover; and the how-to line at first. */
  private fades(g: CanvasRenderingContext2D) {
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
    this.style?.draw(g, this.sc.time.now);
    if (this.since < 9000) {
      g.globalAlpha = Phaser.Math.Clamp((9000 - this.since) / 800, 0, 1);
      g.font = "bold 13px monospace";
      g.textAlign = "center";
      g.lineWidth = 4;
      g.strokeStyle = "#000";
      g.fillStyle = "#fde68a";
      const msg = `FIRST PERSON  ·  mouse looks (or ←/→ turn)  ·  W A S D moves  ·  ${FP_KEY} for top-down`;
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

/** ...and outdoors, where it only falls off a little, a long way away. */
function shadeOut(d: number): number {
  const v = 1.04 - d / 2300;
  return v >= 1 ? 256 : v <= 0.5 ? 128 : (v * 256) | 0;
}

/** A picture pixel (ABGR) at a brightness. */
function lit(c: number, m: number): number {
  if (m >= 256) return c | 0xff000000;
  return (0xff000000 | ((((c >> 16) & 255) * m) >> 8 << 16) | ((((c >> 8) & 255) * m) >> 8 << 8) | (((c & 255) * m) >> 8)) >>> 0;
}

/** A pixel with blood on it (how much, 0..255). */
function bloody(c: number, a: number): number {
  const r = c & 255;
  const g = (c >> 8) & 255;
  const b = (c >> 16) & 255;
  return (0xff000000 | ((b + (((12 - b) * a) >> 8)) << 16) | ((g + (((8 - g) * a) >> 8)) << 8) | (r + (((128 - r) * a) >> 8))) >>> 0;
}

/** A picture at twice the size, its staircase edges rounded (EPX). */
function epx(p: Pix): Pix {
  const { w, h, d } = p;
  const o = new Uint32Array(w * h * 4);
  const at = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return 0;
    const c = d[y * w + x];
    return c >>> 24 < 128 ? 0 : c;
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const P = at(x, y);
      const A = at(x, y - 1);
      const B = at(x + 1, y);
      const C = at(x - 1, y);
      const D = at(x, y + 1);
      const i = y * 2 * (w * 2) + x * 2;
      o[i] = C === A && C !== D && A !== B ? A : P;
      o[i + 1] = A === B && A !== C && B !== D ? B : P;
      o[i + w * 2] = D === C && D !== B && C !== A ? C : P;
      o[i + w * 2 + 1] = B === D && B !== A && D !== C ? D : P;
    }
  return { w: w * 2, h: h * 2, d: o };
}
