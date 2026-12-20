import type { FpGore } from "./fpGore";
import type { FpFx } from "./fpFx";
import { fpSound } from "./fpSounds";

/**
 * First person: enemies with a body of their own (art/fp/bodies). Each has a sheet drawn for this view, at eye level:
 * eight rows (facing you, then round clockwise seen from above) of walk frames. Where a shot lands on one matters
 * here: enough in the head and it comes off, and so do arms and legs, each leaving a stump that pumps for a while.
 * What comes off flies, bounces and stays on the floor.
 *
 * They feel it, too: hits that add up (or one big one) make an enemy reel back and stop for a moment, a wounded leg
 * leaves it limping, and each of those (and every way of dying) is told to whoever is keeping score (`onEvent`).
 *
 * No two of a kind are quite the same: each is a little taller or shorter, broader or slighter, a shade off in its
 * colours, faces the other way round as often as not, and some kinds have more than one person drawn for them.
 *
 * Nothing in here uses Math.random.
 */

export const HEAD = 1;
/** Its own right arm (on your left when it faces you). */
export const ARM_R = 2;
export const ARM_L = 4;
export const LEGS = 8;

export interface BodyDef {
  /** How tall it stands, in room units (your eyes are at 56). */
  h: number;
  /** How far off the floor it floats. */
  lift?: number;
  /** The head is this much of it from the top; the legs start this far down. */
  head: number;
  legs: number;
  /** An arm is this much of its width. */
  arm: number;
  /** What can come off: h head, a arms, l legs. */
  cuts: string;
  /** What it bleeds, darkest first, and whether there's bone in it. */
  blood?: [string, string, string];
  bone?: boolean;
  /** How many other people are drawn for it (art/fp/bodies/<name>__b, __c). */
  alts?: number;
  /** How far round its colours can drift from one to the next, in degrees. */
  hue?: number;
}

/**
 * The sheets that come with a picture of where the clothes are (<name>.m.png beside them), so each one wearing
 * them can have them in a colour of its own.
 */
const CLOTHED = new Set<string>([
  "en_supply_teacher",
  "en_supply_teacher__c",
  "en_pe_teacher",
  "en_pe_teacher__b",
  "en_head_of_year",
  "en_gravy_lobber__b",
]);

const RED: [string, string, string] = ["#6f0308", "#b00710", "#d8343a"];
const CUSTARD: [string, string, string] = ["#a8780a", "#e0b21c", "#ffe26a"];
const MOULD: [string, string, string] = ["#2f5d12", "#5aa21e", "#a6e04a"];
const STUFFING: [string, string, string] = ["#b8a98c", "#e8dcc2", "#ffffff"];
const OIL: [string, string, string] = ["#15181f", "#3b4456", "#8fa0bd"];
const GLOW: [string, string, string] = ["#1c4fb8", "#3f8cff", "#bfe0ff"];
const GEMS: [string, string, string] = ["#5b21b6", "#22d3ee", "#fde047"];

const SWEET: [string, string, string] = ["#9d174d", "#ec4899", "#f9a8d4"];
const MEAT: [string, string, string] = ["#5a2a0c", "#8a4a1c", "#c98a4a"];

const person = (h: number): BodyDef => ({ h, head: 0.3, legs: 0.64, arm: 0.26, cuts: "hal", bone: true });

/** Every enemy with a body, by its 2D picture name. */
export const BODIES: Record<string, BodyDef> = {
  en_supply_teacher: { ...person(72), alts: 2 },
  en_pe_teacher: { ...person(76), alts: 2 },
  en_head_of_year: { ...person(76), alts: 2 },
  en_dinner_lady: { ...person(70), alts: 2, hue: 20 },
  en_gravy_lobber: { ...person(68), alts: 1 },
  en_trinket: { ...person(58), blood: GEMS, bone: false, hue: 70 },
  // the Crobley Factory's
  en_gobstopper: { ...person(78), alts: 2 },
  en_crobley_guard: { ...person(72), alts: 2 },
  en_crobley_minion: { h: 34, head: 0.5, legs: 1, arm: 0.2, cuts: "", blood: SWEET, hue: 30, alts: 1 },
  en_candy_drone: { h: 30, lift: 40, head: 0.5, legs: 1, arm: 0.2, cuts: "", blood: OIL, hue: 30 },
  en_crobage: { h: 64, head: 0.4, legs: 0.8, arm: 0.22, cuts: "hal", blood: MEAT, hue: 16, alts: 1 },
  en_leaping_crobage: { h: 56, head: 0.4, legs: 0.8, arm: 0.22, cuts: "hal", blood: MEAT, hue: 16, alts: 1 },
  en_jingle_turret: { h: 50, head: 0.55, legs: 1, arm: 0.2, cuts: "h", blood: OIL, hue: 40 },
  en_ai_pitbull: { h: 52, head: 0.44, legs: 0.66, arm: 0.24, cuts: "hl", bone: true, alts: 1, hue: 14 },
  en_ai_pitbull_spider: { h: 60, head: 0.42, legs: 0.62, arm: 0.26, cuts: "hal", bone: true, hue: 14, alts: 1 },
  en_ai_pitbull_twin: { h: 50, head: 0.44, legs: 0.64, arm: 0.24, cuts: "hl", bone: true, hue: 14, alts: 1 },
  en_cheese_mite: { h: 36, head: 0.4, legs: 0.76, arm: 0.22, cuts: "al", blood: CUSTARD, hue: 16 },
  en_custard_demon: { h: 74, head: 0.36, legs: 1, arm: 0.22, cuts: "ha", blood: CUSTARD, hue: 14 },
  en_leaping_plushie: { h: 50, head: 0.46, legs: 1, arm: 0.2, cuts: "h", blood: STUFFING, hue: 70 },
  en_mind_imp: { h: 50, head: 0.5, legs: 0.8, arm: 0.22, cuts: "hal", bone: true, hue: 40 },
  en_mould: { h: 34, head: 0.4, legs: 1, arm: 0.2, cuts: "h", blood: MOULD, hue: 30 },
  en_mould_pizza: { h: 60, head: 0.3, legs: 0.86, arm: 0.2, cuts: "hal", blood: MOULD, hue: 22 },
  en_plushie: { h: 46, head: 0.4, legs: 0.7, arm: 0.26, cuts: "hal", blood: STUFFING, hue: 70 },
  en_pudding_fiend: { h: 54, head: 0.3, legs: 0.82, arm: 0.2, cuts: "hal", blood: CUSTARD, hue: 16 },
  en_smolt: { h: 36, head: 0.4, legs: 0.8, arm: 0.2, cuts: "al", bone: true, hue: 30 },
  en_tray_turret: { h: 44, head: 0.5, legs: 1, arm: 0.2, cuts: "h", blood: OIL, hue: 30 },
  en_wisp: { h: 30, lift: 26, head: 0.4, legs: 1, arm: 0.28, cuts: "", blood: GLOW, hue: 70 },
};

const CAN_FILTER = typeof CanvasRenderingContext2D !== "undefined" && "filter" in CanvasRenderingContext2D.prototype;

const base = (key: string) => key.replace(/_(walk|atk|hurt|hit|die|idle)$/, "");

interface Sheet {
  img: HTMLImageElement;
  ok: boolean;
  /** One picture's side, and how many there are in a row. */
  s: number;
  n: number;
  /** What's drawn in each row's first picture: left, top, right, bottom. */
  box: Int16Array[];
  /** Where its clothes are, if it has that drawn (and it's arrived). */
  cloth: HTMLImageElement | null;
}

const sheets = new Map<string, Sheet | null>();

/**
 * One picture of an enemy's body, for views that draw it themselves (first person in side-on rooms): which way it
 * faces (0 towards you, 4 away) and how far through its walk. Null until its pictures have arrived.
 */
export function bodyCell(key: string, row: number, step: number, alt = 0): { img: HTMLImageElement; x: number; y: number; w: number; h: number } | null {
  let sh = sheetFor(key);
  if (!sh || !sh.ok) return null;
  if (alt > 0) {
    // (one of the other people drawn for this kind, once that's arrived)
    const other = load(`${base(key)}__${"abcdef"[alt]}`);
    if (other && other.ok) sh = other;
  }
  const b = sh.box[row] ?? sh.box[0];
  const f = ((step % sh.n) + sh.n) % sh.n;
  return { img: sh.img, x: f * sh.s + b[0], y: row * sh.s + b[1], w: b[2] - b[0], h: b[3] - b[1] };
}

/** How many other people are drawn for this kind. */
export function bodyAlts(key: string): number {
  return BODIES[base(key)]?.alts ?? 0;
}

/** What this kind of enemy bleeds (null: red). */
export function bodyBlood(key: string): [string, string, string] | null {
  return BODIES[base(key)]?.blood ?? null;
}

function sheetFor(key: string): Sheet | null {
  const b = base(key);
  if (!BODIES[b]) return null;
  return load(b);
}

/** The sheet in art/fp/bodies of this name: null until it's arrived (and for good if it never does). */
function load(b: string): Sheet | null {
  let sh = sheets.get(b);
  if (sh === undefined) {
    const img = new Image();
    const made: Sheet = { img, ok: false, s: 1, n: 1, box: [], cloth: null };
    if (CLOTHED.has(b) && CAN_FILTER) {
      const m = new Image();
      m.onload = () => (made.cloth = m);
      m.src = `art/fp/bodies/${b}.m.png`;
    }
    sh = made;
    img.onload = () => {
      made.s = Math.round(img.height / 8);
      made.n = Math.max(1, Math.round(img.width / made.s));
      const c = document.createElement("canvas");
      c.width = made.s;
      c.height = img.height;
      const x = c.getContext("2d", { willReadFrequently: true });
      if (!x) return;
      x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, made.s, img.height).data;
      for (let r = 0; r < 8; r++) {
        let x0 = made.s;
        let y0 = made.s;
        let x1 = 0;
        let y1 = 0;
        for (let yy = 0; yy < made.s; yy++)
          for (let xx = 0; xx < made.s; xx++)
            if (d[((r * made.s + yy) * made.s + xx) * 4 + 3] > 40) {
              if (xx < x0) x0 = xx;
              if (xx > x1) x1 = xx;
              if (yy < y0) y0 = yy;
              if (yy > y1) y1 = yy;
            }
        if (x1 <= x0 || y1 <= y0) {
          x0 = 0;
          y0 = 0;
          x1 = made.s - 1;
          y1 = made.s - 1;
        }
        made.box.push(Int16Array.of(x0, y0, x1 + 1, y1 + 1));
      }
      made.ok = true;
    };
    img.onerror = () => sheets.set(b, null);
    img.src = `art/fp/bodies/${b}.png`;
    sheets.set(b, sh);
  }
  return sh && sh.ok ? sh : null;
}

export interface Victim {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  dead?: boolean;
  active: boolean;
  displayHeight: number;
  displayWidth: number;
  texture: { key: string };
  speedMult?: number;
  dmgMult?: number;
  state?: string;
  facing?: number;
  isBoss?: boolean;
  stunUntil?: number;
}

interface State {
  def: BodyDef;
  sheet: Sheet;
  key: string;
  /** What's come off. */
  lost: number;
  /** Damage taken in the head, each arm, the legs. */
  zone: Float32Array;
  marks: Array<{ u: number; v: number; r: number }>;
  hp: number;
  x: number;
  y: number;
  /** How big it's drawn next to an ordinary one of its kind. */
  big: number;
  wide: number;
  walk: number;
  dir: number;
  frame: number;
  /** Where it was last hit (0 body, or a part), and when. */
  lastZone: number;
  lastAt: number;
  pumps: Array<{ part: number; until: number; next: number }>;
  /** 0 standing, 1 down on its stumps. */
  sunk: number;
  heading: number;
  hx: number;
  hy: number;
  /** What sets it apart from the rest of its kind. */
  look: Look;
  /** When it was last jolted by a shot, which way (as you see it) and how hard. */
  joltAt: number;
  joltSide: number;
  joltBy: number;
  /** The last thing a blade did to it (0 nothing, or one of the CUT_ kinds), when, and which way the blade was going. */
  cut: number;
  cutAt: number;
  cutSide: number;
  /** Hurt that hasn't made it reel yet (in shares of its health), and its last reel: when, how long, which way. */
  hurt: number;
  hits: number;
  reelAt: number;
  reelFor: number;
  reelSide: number;
  /** A leg's been hit hard enough that it limps. */
  limp: boolean;
}

/** What a killing blow from a blade does: the head comes off clean, it's cut in two at the waist, or split down the middle. */
export const CUT_HEAD = 1;
export const CUT_WAIST = 2;
export const CUT_SPLIT = 3;

/** One enemy's own look: which person, how tall and broad next to the usual, mirrored or not, and its colours. */
interface Look {
  sheet: string;
  tall: number;
  fat: number;
  flip: boolean;
  tone: string;
  /** Its clothes' own colour (a filter), or "" for as drawn. */
  cloth: string;
}

export interface Limb {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rot: number;
  vr: number;
  /** Its picture (cut from its owner as it looked), and how big that is. */
  img: HTMLCanvasElement;
  sw: number;
  sh: number;
  /** Room units per picture pixel. */
  u: number;
  life: number;
  landed: boolean;
  /** Still on its feet for this long (a body that's lost its head). */
  stand: number;
  /** Which edge is the wet one: 0 top, 1 bottom, 2 left, 3 right, -1 none. */
  cut: number;
  blood: [string, string, string];
  bone: boolean;
  trail: number;
  /** A whole body going over (gore off): it fades instead of staying. */
  whole: boolean;
  /** Drawn the other way round. */
  flip: boolean;
  /** Still twitching on the floor for this long. */
  twitch: number;
  /** An arm or a leg (they twitch). */
  limb: boolean;
  /** Half of a body split down the middle: which way (as you see it) it falls when it stops standing. */
  split?: number;
}

/** What the view needs to draw one enemy's body. */
export interface BodyPose {
  sheet: Sheet;
  def: BodyDef;
  st: State;
  dir: number;
  frame: number;
  big: number;
  wide: number;
  flip: boolean;
  /** How far through being knocked by a shot (1 just hit .. 0), and which way it rocks. */
  jolt: number;
  joltSide: number;
}

export class FpBodies {
  limbs: Limb[] = [];
  private gore: FpGore;
  private fx: FpFx;
  private states = new Map<Victim, State>();
  private looks = new WeakMap<object, Look>();
  private small = new Map<string, number>();
  private seed = 0x51ed270b;
  private can = document.createElement("canvas");
  private cx = this.can.getContext("2d")!;
  private can2 = document.createElement("canvas");
  private cx2 = this.can2.getContext("2d")!;
  /** Every enemy that's ever had a body here (their 2D remains aren't drawn in this view). */
  known = new WeakSet<object>();
  /** Told what happens to them: "reel", "limp", "limb", and a death as "kill", "kill_head", "kill_halved" or "kill_burst". */
  onEvent: ((kind: string) => void) | null = null;

  constructor(gore: FpGore, fx: FpFx) {
    this.gore = gore;
    this.fx = fx;
  }

  /** What sets this one apart: decided once, the first time it's seen. */
  private lookFor(e: Victim, key: string, def: BodyDef): Look {
    let lk = this.looks.get(e);
    if (lk) return lk;
    const pick = (this.rnd() * ((def.alts ?? 0) + 1)) | 0;
    const hue = (this.rnd() * 2 - 1) * (def.hue ?? 9);
    const sat = 0.84 + this.rnd() * 0.32;
    const lum = 0.9 + this.rnd() * 0.2;
    lk = {
      sheet: pick ? `${key}__${"abcdef"[pick]}` : key,
      tall: 0.91 + this.rnd() * 0.19,
      fat: 0.93 + this.rnd() * 0.16,
      flip: this.rnd() < 0.5,
      tone: `hue-rotate(${hue.toFixed(1)}deg) saturate(${sat.toFixed(2)}) brightness(${lum.toFixed(2)})`,
      cloth: "",
    };
    // (three in ten wear it as drawn; the rest have it in some other colour, or washed out, or dark)
    const turn = [0, 0, 0, 40, 75, 110, 160, 205, 250, 300][(this.rnd() * 10) | 0];
    const wash = this.rnd();
    if (turn || wash < 0.25)
      lk.cloth = `hue-rotate(${(turn + (this.rnd() - 0.5) * 24).toFixed(0)}deg) saturate(${(wash < 0.12 ? 0.12 : 0.8 + this.rnd() * 0.4).toFixed(2)}) brightness(${(wash > 0.88 ? 0.62 : 0.86 + this.rnd() * 0.28).toFixed(2)})`;
    this.looks.set(e, lk);
    return lk;
  }

  private rnd(): number {
    let t = (this.seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Does this 2D picture belong to a kind that has a body (whether or not it's arrived yet)? */
  static has(key: string): boolean {
    return !!BODIES[base(key)];
  }

  /** ...and has it arrived? */
  static ready(key: string): boolean {
    const b = base(key);
    return !!BODIES[b] && !!sheets.get(b)?.ok;
  }

  private state(e: Victim): State | null {
    let st = this.states.get(e);
    if (st) return st;
    const key = base(e.texture.key);
    const def = BODIES[key];
    if (!def) return null;
    const look = this.lookFor(e, key, def);
    // (the other person drawn for it never turned up: it's the usual one)
    if (look.sheet !== key && sheets.get(look.sheet) === null) look.sheet = key;
    const sheet = load(look.sheet);
    if (!sheet) return null;
    st = {
      def,
      sheet,
      key,
      lost: 0,
      zone: new Float32Array(4),
      marks: [],
      hp: e.hp,
      x: e.x,
      y: e.y,
      big: 1,
      wide: 1,
      walk: this.rnd() * 8,
      dir: 0,
      frame: 0,
      lastZone: 0,
      lastAt: -1e9,
      pumps: [],
      sunk: 0,
      heading: 0,
      hx: e.x,
      hy: e.y,
      look,
      joltAt: -1e9,
      joltSide: 1,
      joltBy: 0,
      cut: 0,
      cutAt: -1e9,
      cutSide: 0,
      hurt: 0,
      hits: 0,
      reelAt: -1e9,
      reelFor: 0,
      reelSide: 1,
      limp: false,
    };
    this.states.set(e, st);
    this.known.add(e);
    return st;
  }

  /** This enemy's body as it stands now, seen from (px, py); null if it hasn't one (yet). */
  pose(e: Victim, px: number, py: number): BodyPose | null {
    const st = this.state(e);
    if (!st) return null;
    // how big next to the smallest of its kind seen (elites are drawn larger; a squash shows too)
    const k = st.key;
    const low = this.small.get(k);
    const dh = Math.abs(e.displayHeight);
    if (low === undefined || dh < low) this.small.set(k, dh);
    const ref = this.small.get(k) || dh || 1;
    st.big = Math.min(2.4, Math.max(0.6, dh / ref)) * st.look.tall;
    st.wide = st.big * st.look.fat;
    // which way it's facing: where it says, or the way it last moved
    let a = e.facing;
    const mx = e.x - st.hx;
    const my = e.y - st.hy;
    if (mx * mx + my * my > 9) {
      st.heading = Math.atan2(my, mx);
      st.hx = e.x;
      st.hy = e.y;
    }
    if (typeof a !== "number" || !isFinite(a)) a = st.heading;
    const tx = px - e.x;
    const ty = py - e.y;
    const tl = Math.hypot(tx, ty) || 1;
    const hx = Math.cos(a);
    const hy = Math.sin(a);
    const fwd = (hx * tx + hy * ty) / tl;
    const right = (hx * ty - hy * tx) / tl;
    st.dir = ((Math.round(Math.atan2(right, fwd) / (Math.PI / 4)) % 8) + 8) % 8;
    // (one drawn the other way round shows the opposite side's picture, mirrored)
    if (st.look.flip) st.dir = (8 - st.dir) % 8;
    st.frame = ((st.walk | 0) % st.sheet.n + st.sheet.n) % st.sheet.n;
    return { sheet: st.sheet, def: st.def, st, dir: st.dir, frame: st.frame, big: st.big, wide: st.wide, flip: st.look.flip, jolt: 0, joltSide: st.joltSide };
  }

  /** How far through being knocked by its last shot it is (1 just hit .. 0 steady). */
  jolt(p: BodyPose, now: number): number {
    const t = now - p.st.joltAt;
    return t >= 0 && t < 170 ? (1 - t / 170) * p.st.joltBy : 0;
  }

  /** How far through reeling from a hit it is (0 steady, up to 1 at the furthest back, and down again). */
  reel(p: BodyPose, now: number): number {
    const t = (now - p.st.reelAt) / Math.max(1, p.st.reelFor);
    return t >= 0 && t < 1 ? Math.sin(Math.PI * Math.pow(t, 0.6)) : 0;
  }

  /** How far into a limping step it is (0 between them). */
  limp(p: BodyPose): number {
    if (!p.st.limp || p.st.lost & LEGS) return 0;
    const ph = ((p.st.walk % 2) + 2) % 2;
    return ph < 1 ? Math.sin(ph * Math.PI) : 0;
  }

  /**
   * It's been hurt this much (a share of its health): enough of that since it last reeled, or one big hit, and it
   * reels back and can't do anything for a moment. It can't be kept reeling: there's a gap before the next one.
   */
  private pain(e: Victim, st: State, share: number, now: number, side: number, always = false) {
    st.hurt += share;
    st.hits++;
    if (now - st.reelAt < 850 && !always) return;
    // (enough hurt since the last time, one big hit, or simply the fourth hit running: a weak gun gets there too)
    if (st.hurt < 0.14 && share < 0.1 && st.hits < 4 && !always) return;
    st.hits = 0;
    const hard = Math.min(1, Math.max(share, st.hurt) * 2.2);
    st.hurt = 0;
    st.reelAt = now;
    st.reelFor = 300 + 260 * hard;
    st.reelSide = side || 1;
    if (typeof e.stunUntil === "number") {
      // (an enemy keeps its own time, the room's, which stops while the game's paused: `now` here is the scene's, and
      // the two drift apart, so a stun set by the wrong one could last many seconds)
      const clock = (e as unknown as { world?: { now?: () => number } }).world?.now?.() ?? now;
      e.stunUntil = Math.max(e.stunUntil, clock + st.reelFor * 0.85);
    }
    fpSound(["fp_grunt_1", "fp_grunt_2", "fp_grunt_3"][(this.rnd() * 3) | 0], 0.5, 0.9 + this.rnd() * 0.3, 120);
    this.onEvent?.("reel");
  }

  /**
   * A shot of yours has landed on this enemy at height z, `off` to the side of its middle as you see it (in units
   * of its half-width, right positive). Says how much harder (or not) the shot hits for where it landed.
   */
  struck(e: Victim, z: number, off: number, dmg: number, now: number, gore: boolean, sx = e.x, sy = e.y): number {
    if (e.isBoss || e.dead) return 1;
    const st = this.state(e);
    if (!st) return 1;
    const d = st.def;
    st.joltAt = now;
    st.joltSide = off < 0 ? -1 : 1;
    st.joltBy = Math.min(1, 0.45 + (dmg / Math.max(1, e.maxHp)) * 2.2);
    if (gore) this.fx.play("bloodhit", sx, sy, z, 15 + this.rnd() * 9, { pal: d.blood ?? null, rot: (this.rnd() - 0.5) * 1.2 });
    // (from here on it's where the shot landed in its picture)
    if (st.look.flip) off = -off;
    const tall = d.h * st.big * (1 - st.sunk * (1 - d.legs));
    const v = Math.min(1, Math.max(0, (z - (d.lift ?? 0)) / tall));
    let part = 0;
    if (v > 1 - d.head && d.cuts.includes("h")) part = HEAD;
    else if (v < 1 - d.legs && d.cuts.includes("l") && !(st.lost & LEGS)) part = LEGS;
    else if (Math.abs(off) > 0.42 && d.cuts.includes("a")) {
      // (facing you, its own right arm is on your left)
      const front = st.dir === 0 || st.dir === 1 || st.dir === 7;
      const back = st.dir === 3 || st.dir === 4 || st.dir === 5;
      const mine = front ? (off < 0 ? ARM_R : ARM_L) : back ? (off < 0 ? ARM_L : ARM_R) : st.dir === 2 ? ARM_R : ARM_L;
      if (!(st.lost & mine)) part = mine;
    }
    st.lastZone = part;
    st.lastAt = now;
    if (gore && st.marks.length < 9) st.marks.push({ u: Math.min(0.9, Math.max(-0.9, off)) * 0.4, v: 1 - v, r: 0.022 + this.rnd() * 0.02 });
    if (dmg < e.hp) this.pain(e, st, dmg / Math.max(1, e.maxHp), now, off < 0 ? -1 : 1);
    // a leg that's taken a fair bit (but is still on) and it limps from then on
    if (!st.limp && !(st.lost & LEGS) && d.cuts.includes("l") && v < 1 - d.legs && st.zone[3] + dmg >= e.maxHp * 0.12 && dmg < e.hp) {
      st.limp = true;
      if (typeof e.speedMult === "number") e.speedMult *= 0.72;
      this.onEvent?.("limp");
    }
    if (!part) return 1;
    const i = part === HEAD ? 0 : part === ARM_R ? 1 : part === ARM_L ? 2 : 3;
    const mult = part === HEAD ? 1.5 : 1;
    st.zone[i] += dmg * mult;
    if (!gore) return mult;
    if (part === HEAD) {
      fpSound("bonecrack", 0.3, 1.25, 140);
      // enough in the head and it's coming off whatever's left in the rest of it
      if (st.zone[0] >= e.maxHp * 0.5 && dmg * mult < e.hp) return (e.hp + 1) / Math.max(0.01, dmg);
      return mult;
    }
    if (st.zone[i] >= e.maxHp * (part === LEGS ? 0.34 : 0.28)) this.sever(e, st, part, now);
    return mult;
  }

  /**
   * A blade of yours has gone through this enemy at height z: `side` is which way the blade was travelling as you see
   * it (-1 leftwards, 1 rightwards, 0 straight down). Across, it takes off what it meets: the head if that's where
   * you were looking, the legs if you were looking low, otherwise the arm it reaches first. Says how many times
   * harder the blow lands for that, and remembers the cut, so a killing blow leaves the right pieces.
   */
  slash(e: Victim, z: number, dmg: number, now: number, gore: boolean, side: number, px: number, py: number): number {
    if (e.isBoss || e.dead) return 1;
    const st = this.state(e);
    if (!st) return 1;
    const d = st.def;
    st.joltAt = now;
    st.joltSide = side || 1;
    st.joltBy = 1.5;
    const tall = d.h * st.big * (1 - st.sunk * (1 - d.legs));
    const lift = d.lift ?? 0;
    const zz = Math.min(lift + tall * 0.96, Math.max(lift + 3, z));
    const v = Math.min(1, Math.max(0, (zz - lift) / tall));
    if (gore) {
      this.fx.play("bloodhit", e.x, e.y, zz, 34, { pal: d.blood ?? null, rot: side * 0.9 });
      // (what the blade carries off goes the way it was going)
      const a0 = Math.atan2(e.y - py, e.x - px) + Math.PI / 2;
      for (let i = 0; i < 14; i++) {
        const a = side ? a0 + (side > 0 ? 0 : Math.PI) + (this.rnd() - 0.5) * 1.2 : this.rnd() * Math.PI * 2;
        const sp = 60 + this.rnd() * 230;
        this.gore.drop(e.x, e.y, zz, Math.cos(a) * sp, Math.sin(a) * sp, 40 + this.rnd() * 220, 1.2 + this.rnd() * 2, 0, d.blood?.[1]);
      }
      if (st.marks.length < 9) st.marks.push({ u: (this.rnd() - 0.5) * 0.3, v: 1 - v, r: 0.03 + this.rnd() * 0.02 });
    }
    let part = 0;
    if (side === 0) {
      // straight down: through the top of it
      part = d.cuts.includes("h") && !(st.lost & HEAD) ? HEAD : 0;
    } else if (v > 1 - d.head - 0.04 && d.cuts.includes("h")) part = HEAD;
    else if (v < 1 - d.legs + 0.04 && d.cuts.includes("l") && !(st.lost & LEGS)) part = LEGS;
    else if (d.cuts.includes("a")) {
      // the arm on the side the blade comes in from, or the other one if that's gone already
      const front = st.dir === 0 || st.dir === 1 || st.dir === 7;
      const from = (st.look.flip ? -side : side) < 0 ? 1 : -1;
      const first = front ? (from < 0 ? ARM_R : ARM_L) : from < 0 ? ARM_L : ARM_R;
      const other = first === ARM_R ? ARM_L : ARM_R;
      part = !(st.lost & first) ? first : !(st.lost & other) ? other : 0;
    }
    st.lastZone = part;
    st.lastAt = now;
    let mult = part === HEAD ? 2 : 1;
    // through the neck, and it isn't getting up from that unless it's a very big one
    if (part === HEAD && e.hp <= dmg * 3.2) mult = (e.hp + 1) / Math.max(0.01, dmg);
    const kills = dmg * mult >= e.hp;
    st.cut = !kills ? 0 : side === 0 ? CUT_SPLIT : part === HEAD ? CUT_HEAD : CUT_WAIST;
    st.cutAt = now;
    st.cutSide = side;
    if (!kills) this.pain(e, st, 0.3, now, side || 1, true);
    if (!gore) return mult;
    if (!kills && part && part !== HEAD) this.sever(e, st, part, now);
    return mult;
  }

  /** Cut in two by a blade: at the waist (the top slides off; the legs stand there a moment), or down the middle. */
  private cleave(st: State, cut: number, px: number, py: number) {
    const sh = st.sheet;
    const b = sh.box[st.dir] ?? sh.box[0];
    const d = st.def;
    const W = b[2] - b[0];
    const H = b[3] - b[1];
    const pal = d.blood ?? null;
    const tall = d.h * st.big;
    const lift = d.lift ?? 0;
    const away = Math.atan2(st.y - py, st.x - px);
    // (to your right, across the room)
    const rx = -Math.sin(away);
    const ry = Math.cos(away);
    const u = tall / Math.max(1, H);
    const blood = (z: number, n: number, up: number) => {
      for (let i = 0; i < n; i++) {
        const a = this.rnd() * Math.PI * 2;
        const sp = 40 + this.rnd() * 240;
        this.gore.drop(st.x, st.y, z, Math.cos(a) * sp, Math.sin(a) * sp, up + this.rnd() * 260, 1.4 + this.rnd() * 2.2, d.bone && i % 5 === 0 ? 2 : 1, d.bone && i % 5 === 0 ? undefined : (d.blood?.[0] ?? undefined));
      }
    };
    fpSound("fp_cleave", 1, undefined, 80);
    fpSound("splat", 0.8, undefined, 70);
    if (cut === CUT_SPLIT) {
      // two halves, falling away from each other
      const hw = W >> 1;
      const flip = st.look.flip ? -1 : 1;
      this.fx.play("gibburst", st.x, st.y, lift + tall * 0.55, tall * 1.25, { pal });
      for (const k of [-1, 1]) {
        this.fling(st.x, st.y, st, k < 0 ? [b[0], b[1], hw, H, 3] : [b[0] + hw, b[1], W - hw, H, 2], 0, 0, 240);
        const half = this.limbs[this.limbs.length - 1];
        const out = k * flip;
        half.x += rx * out * hw * 0.5 * u;
        half.y += ry * out * hw * 0.5 * u;
        half.vx = rx * out * 26;
        half.vy = ry * out * 26;
        half.split = out;
      }
      blood(lift + tall * 0.7, 30, 120);
      blood(lift + tall * 0.3, 16, 40);
      return;
    }
    // at the waist: the top half slides off the way the blade went, the legs stand there pumping, then go over
    const wy = Math.round(b[1] + Math.min(d.legs, 0.62) * H);
    const lostLegs = !!(st.lost & LEGS);
    const waistZ = lift + (b[3] - wy) * u;
    this.fx.play("bloodhit", st.x, st.y, waistZ, 52, { pal });
    this.fling(st.x, st.y, st, [b[0], b[1], W, wy - b[1], 1], 0, 0.5);
    const top = this.limbs[this.limbs.length - 1];
    const go = away + (st.cutSide || 1) * (Math.PI / 2) * 0.85;
    top.vx = Math.cos(go) * 70;
    top.vy = Math.sin(go) * 70;
    top.vz = 60;
    top.vr = (st.cutSide || 1) * 3.4;
    if (!lostLegs && wy < b[3]) {
      this.fling(st.x, st.y, st, [b[0], wy, W, b[3] - wy, 0], 0, 0, 1100);
      const legs = this.limbs[this.limbs.length - 1];
      const z = legs.z + (legs.sh * legs.u) / 2 - 1;
      this.fx.play("neckfountain", st.x, st.y, z, tall * 0.7, { pal, life: 1300, follow: () => (legs.stand > 0 ? [legs.x, legs.y, z] : null) });
      fpSound("blood_spray", 0.7, undefined, 140);
    }
    blood(waistZ, 30, 80);
  }

  /** Off it comes. */
  private sever(e: Victim, st: State, part: number, now: number) {
    if (st.lost & part) return;
    st.lost |= part;
    const src = this.region(st, part, st.dir);
    if (src) this.fling(e.x, e.y, st, src, part, 1);
    if (part === LEGS && typeof e.speedMult === "number") e.speedMult *= 0.5;
    if (part !== LEGS && part !== HEAD && typeof e.dmgMult === "number") e.dmgMult *= 0.75;
    st.pumps.push({ part, until: now + 5200, next: now + 520 });
    st.joltBy = 1.6;
    this.onEvent?.("limb");
    this.pain(e, st, 0.3, now, st.joltSide, true);
    fpSound("flesh_rip", 0.9, undefined, 60);
    fpSound("blood_spray", 0.55, undefined, 140);
    const [zx, zy, zz] = this.stump(e, st, part);
    // the joint goes with a burst, and the stump lets fly
    this.fx.play("bloodhit", zx, zy, zz, 34, { pal: st.def.blood ?? null });
    this.spurt(e, st, part, 46);
    for (let i = 0; i < 26; i++) {
      const a = this.rnd() * Math.PI * 2;
      const sp = 30 + this.rnd() * 200;
      this.gore.drop(zx, zy, zz, Math.cos(a) * sp, Math.sin(a) * sp, 60 + this.rnd() * 260, 1.2 + this.rnd() * 2, 0, st.def.blood?.[1]);
    }
  }

  /** Which way an arm's stump points across the room. */
  private outOf(st: State, part: number): number {
    return st.heading + ((part === ARM_R) !== st.look.flip ? Math.PI / 2 : -Math.PI / 2);
  }

  /** A jet from a stump, staying on it as its owner moves. */
  private spurt(e: Victim, st: State, part: number, size: number) {
    const a = part === LEGS ? this.rnd() * Math.PI * 2 : this.outOf(st, part) + (this.rnd() - 0.5) * 0.5;
    this.fx.play("limbspray", e.x, e.y, 0, part === LEGS ? size * 0.7 : size, {
      pal: st.def.blood ?? null,
      dx: Math.cos(a),
      dy: Math.sin(a),
      rot: part === LEGS ? 0.2 : -0.25 + this.rnd() * 0.3,
      follow: () => (this.states.get(e) === st && e.active && !e.dead ? this.stump(e, st, part) : null),
    });
  }

  /** Where a stump is in the room. */
  private stump(e: Victim, st: State, part: number): [number, number, number] {
    const d = st.def;
    const tall = d.h * st.big;
    const lift = d.lift ?? 0;
    if (part === HEAD) return [e.x, e.y, lift + tall * (1 - d.head)];
    if (part === LEGS) return [e.x, e.y, lift + 3];
    // (out to the side it faces across)
    const a = this.outOf(st, part);
    const r = Math.abs(e.displayWidth) * 0.22;
    return [e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, lift + tall * (1 - d.head - 0.08) * (1 - st.sunk * (1 - d.legs))];
  }

  /** Where a part is in its picture: x, y, w, h and which edge was cut; null if it doesn't show from this side. */
  private region(st: State, part: number, dir: number): [number, number, number, number, number] | null {
    const b = st.sheet.box[dir] ?? st.sheet.box[0];
    const d = st.def;
    const W = b[2] - b[0];
    const H = b[3] - b[1];
    const hy = Math.round(b[1] + d.head * H);
    const ly = Math.round(b[1] + d.legs * H);
    if (part === HEAD) return [b[0], b[1], W, hy - b[1], 1];
    if (part === LEGS) return [b[0], ly, W, b[3] - ly, 0];
    const left = this.armSide(part, dir);
    if (left === 0) return null;
    const aw = Math.round(W * d.arm);
    return left < 0 ? [b[0], hy, aw, ly - hy, 3] : [b[2] - aw, hy, aw, ly - hy, 2];
  }

  /** Which side of the picture an arm is on from this side: -1 left, 1 right, 0 it's edge-on. */
  private armSide(part: number, dir: number): number {
    if (dir === 0 || dir === 1 || dir === 7) return part === ARM_R ? -1 : 1;
    if (dir === 3 || dir === 4 || dir === 5) return part === ARM_R ? 1 : -1;
    return 0;
  }

  /** A piece of its picture as it looks right now (its own colours), on a canvas of its own. */
  private snip(st: State, src: [number, number, number, number, number]): HTMLCanvasElement {
    this.cell(st, st.dir, st.frame);
    const c = document.createElement("canvas");
    c.width = Math.max(1, src[2]);
    c.height = Math.max(1, src[3]);
    c.getContext("2d")?.drawImage(this.can, src[0], src[1], c.width, c.height, 0, 0, c.width, c.height);
    return c;
  }

  /** One of its pictures in its own colours, onto the scratch canvas (the whole of it: nothing cut away). */
  private cell(st: State, dir: number, frame: number) {
    const sheet = st.sheet;
    const S = sheet.s;
    const c = this.can;
    const x = this.cx;
    if (c.width !== S || c.height !== S) {
      c.width = S;
      c.height = S;
    }
    const ox = frame * S;
    const oy = dir * S;
    x.globalAlpha = 1;
    x.globalCompositeOperation = "copy";
    if (CAN_FILTER) x.filter = st.look.tone;
    x.drawImage(sheet.img, ox, oy, S, S, 0, 0, S, S);
    if (CAN_FILTER) x.filter = "none";
    if (sheet.cloth && st.look.cloth) {
      // its clothes in its own colour: the same picture turned to that colour, kept only where the clothes are
      const c2 = this.can2;
      const y = this.cx2;
      if (c2.width !== S || c2.height !== S) {
        c2.width = S;
        c2.height = S;
      }
      y.globalCompositeOperation = "copy";
      y.filter = st.look.cloth;
      y.drawImage(sheet.img, ox, oy, S, S, 0, 0, S, S);
      y.filter = "none";
      y.globalCompositeOperation = "destination-in";
      y.drawImage(sheet.cloth, ox, oy, S, S, 0, 0, S, S);
      x.globalCompositeOperation = "source-over";
      x.drawImage(c2, 0, 0);
    }
  }

  private fling(x: number, y: number, st: State, src: [number, number, number, number, number], part: number, force: number, stand = 0) {
    if (this.limbs.length >= 44) this.limbs.shift();
    const sh = st.sheet;
    const b = sh.box[st.dir] ?? sh.box[0];
    const d = st.def;
    const u = (d.h * st.big) / Math.max(1, b[3] - b[1]);
    const a = this.rnd() * Math.PI * 2;
    const sp = (50 + this.rnd() * 150) * force;
    // (it starts where it was on the body)
    const z0 = (d.lift ?? 0) + (b[3] - (src[1] + src[3] / 2)) * u;
    this.limbs.push({
      x,
      y,
      z: Math.max(2, z0),
      vx: stand ? 0 : Math.cos(a) * sp,
      vy: stand ? 0 : Math.sin(a) * sp,
      vz: stand ? 0 : (part === HEAD ? 230 : 130) * force + this.rnd() * 120,
      rot: 0,
      vr: stand ? 0 : (this.rnd() - 0.5) * 16,
      img: this.snip(st, src),
      sw: Math.max(1, src[2]),
      sh: Math.max(1, src[3]),
      u,
      life: 34000,
      landed: false,
      stand,
      cut: src[4],
      blood: d.blood ?? RED,
      bone: !!d.bone,
      trail: 0,
      whole: false,
      flip: st.look.flip,
      twitch: 0,
      limb: part === ARM_R || part === ARM_L || part === LEGS,
    });
  }

  /**
   * Every frame: who's moved, who's been hurt some other way (a blast, a fart), who's died; stumps pump; what's
   * come off flies and lands.
   */
  step(dt: number, foes: Victim[], px: number, py: number, now: number, gore: boolean, w: number, h: number) {
    const here = new Set<Victim>(foes);
    for (const e of foes) {
      if (!e.active || e.dead) continue;
      const st = this.state(e);
      if (!st) continue;
      const moved = Math.hypot(e.x - st.x, e.y - st.y);
      if (moved < 40) st.walk += moved * (st.lost & LEGS ? 0.05 : st.limp ? 0.07 : 0.105);
      st.x = e.x;
      st.y = e.y;
      st.hp = e.hp;
      if (st.lost & LEGS) st.sunk = Math.min(1, st.sunk + dt / 180);
      for (let i = st.pumps.length - 1; i >= 0; i--) {
        const p = st.pumps[i];
        if (now > p.until) {
          st.pumps.splice(i, 1);
          continue;
        }
        if (now < p.next) continue;
        // (a heartbeat: two quick jets, a gap)
        p.next = now + (this.rnd() < 0.5 ? 110 : 420);
        const [zx, zy, zz] = this.stump(e, st, p.part);
        const out = p.part === LEGS ? this.rnd() * Math.PI * 2 : this.outOf(st, p.part) + (this.rnd() - 0.5);
        const left = (p.until - now) / 5200;
        if (gore && this.rnd() < 0.55) {
          this.spurt(e, st, p.part, 18 + 22 * left);
          fpSound("blood_spray", 0.14 + 0.1 * left, 1.25, 700);
        }
        for (let n = 0; n < 3; n++) {
          const sp = (40 + this.rnd() * 110) * (0.4 + left);
          this.gore.drop(zx, zy, zz, Math.cos(out) * sp, Math.sin(out) * sp, (p.part === LEGS ? 30 : 90) + this.rnd() * 120 * left, 1 + this.rnd() * 1.4, 0, st.def.blood?.[1]);
        }
      }
    }
    for (const [e, st] of this.states) {
      if (here.has(e) && e.active && !e.dead) continue;
      this.states.delete(e);
      if (!(e.hp <= 0 || e.dead)) continue;
      this.death(st, now, gore, px, py);
    }
    // what's come off: fly, bounce, lie there
    const s = dt / 1000;
    const limbs = this.limbs;
    for (let i = limbs.length - 1; i >= 0; i--) {
      const l = limbs[i];
      l.life -= dt * (l.whole ? 12 : 1);
      if (l.life <= 0) {
        limbs.splice(i, 1);
        continue;
      }
      if (l.stand > 0) {
        // a body with no head: on its feet a moment, pumping, then over it goes
        l.stand -= dt;
        if (gore && this.rnd() < dt / 60) {
          const a = this.rnd() * Math.PI * 2;
          const sp = 20 + this.rnd() * 70;
          this.gore.drop(l.x, l.y, l.z + (l.sh * l.u) / 2, Math.cos(a) * sp, Math.sin(a) * sp, 190 + this.rnd() * 170, 1.2 + this.rnd() * 1.6, 0, l.blood[1]);
        }
        if (l.stand <= 0) {
          l.vr = (l.split ? (l.split > 0 ? 1 : -1) : this.rnd() < 0.5 ? -1 : 1) * 5.2;
          l.vz = 30;
          if (l.split) {
            l.vx *= 3;
            l.vy *= 3;
          }
        }
        continue;
      }
      if (l.landed) {
        if (l.twitch > 0) l.twitch -= dt;
        continue;
      }
      l.x += l.vx * s;
      l.y += l.vy * s;
      l.z += l.vz * s;
      l.vz -= 620 * s;
      l.rot += l.vr * s;
      if (l.x < 16 || l.x > w - 16) {
        l.vx = -l.vx * 0.5;
        l.x = Math.min(w - 16, Math.max(16, l.x));
      }
      if (l.y < 16 || l.y > h - 16) {
        l.vy = -l.vy * 0.5;
        l.y = Math.min(h - 16, Math.max(16, l.y));
      }
      if (gore && !l.whole) {
        l.trail -= dt;
        if (l.trail <= 0) {
          l.trail = 26;
          this.gore.drop(l.x, l.y, l.z, l.vx * 0.3, l.vy * 0.3, 20, 1 + this.rnd() * 1.2, 0, l.blood[1]);
        }
      }
      const rest = Math.max(2, (Math.min(l.sw, l.sh) * l.u) / 2);
      if (l.z <= rest && l.vz < 0) {
        if (l.vz < -150) {
          l.z = rest;
          l.vz = -l.vz * 0.34;
          l.vx *= 0.5;
          l.vy *= 0.5;
          l.vr *= 0.5;
        } else {
          // down: it lies on its side
          l.z = rest;
          l.landed = true;
          if (l.sh * l.u > 22) fpSound("bodies_land", 0.5, undefined, 160);
          else if (gore && !l.whole) fpSound("squelch", 0.22, 1.3, 220);
          if (l.limb && gore) l.twitch = 1500 + this.rnd() * 900;
          l.rot = l.sh > l.sw * 1.15 ? (l.vr < 0 ? -1 : 1) * (Math.PI / 2) : Math.round(l.rot / Math.PI) * Math.PI;
        }
      }
    }
  }

  private death(st: State, now: number, gore: boolean, px: number, py: number) {
    const sh = st.sheet;
    const b = sh.box[st.dir] ?? sh.box[0];
    const d = st.def;
    const W = b[2] - b[0];
    const H = b[3] - b[1];
    const hy = Math.round(b[1] + d.head * H);
    const ly = st.lost & LEGS ? Math.round(b[1] + d.legs * H) : b[3];
    if (!gore) {
      // it just goes over
      this.onEvent?.("kill");
      fpSound("bodies_land", 0.5, undefined, 160);
      this.fling(st.x, st.y, st, [b[0], b[1], W, ly - b[1], -1], 0, 0, 1);
      const l = this.limbs[this.limbs.length - 1];
      l.whole = true;
      return;
    }
    const cut = now - st.cutAt < 340 ? st.cut : 0;
    if (cut === CUT_SPLIT || cut === CUT_WAIST) {
      this.onEvent?.("kill_halved");
      return this.cleave(st, cut, px, py);
    }
    const sliced = cut === CUT_HEAD && !(st.lost & HEAD) && d.cuts.includes("h");
    const headshot = sliced || (st.lastZone === HEAD && now - st.lastAt < 260 && !(st.lost & HEAD) && d.cuts.includes("h"));
    const pal = d.blood ?? null;
    const tall = d.h * st.big;
    const lift = d.lift ?? 0;
    if (headshot) {
      this.onEvent?.("kill_head");
      const away = Math.atan2(st.y - py, st.x - px);
      const headZ = lift + tall * (1 - d.head / 2);
      if (!sliced && this.rnd() < 0.68) {
        // the head bursts: what's left of it goes everywhere
        fpSound("splat", 1, undefined, 60);
        fpSound("bonecrack", 0.8, undefined, 90);
        this.fx.play("headburst", st.x, st.y, headZ, tall * d.head * 3.4, { pal });
        const hw = W >> 1;
        const hh = (hy - b[1]) >> 1;
        for (let q = 0; q < 4; q++) {
          this.fling(st.x, st.y, st, [b[0] + (q & 1) * hw, b[1] + (q >> 1) * hh, hw, hh, -1], HEAD, 1.5);
          const bit = this.limbs[this.limbs.length - 1];
          const a = away + (this.rnd() - 0.5) * 3.4;
          const sp = 120 + this.rnd() * 220;
          bit.vx = Math.cos(a) * sp;
          bit.vy = Math.sin(a) * sp;
          bit.vz = 120 + this.rnd() * 260;
          bit.vr = (this.rnd() - 0.5) * 30;
          bit.life = 5200;
        }
        for (let i = 0; i < 16; i++) {
          const a = this.rnd() * Math.PI * 2;
          const sp = 60 + this.rnd() * 260;
          this.gore.drop(st.x, st.y, headZ, Math.cos(a) * sp, Math.sin(a) * sp, 90 + this.rnd() * 300, 1.6 + this.rnd() * 2.2, d.bone && i % 3 === 0 ? 2 : 1, d.bone && i % 3 === 0 ? undefined : (d.blood?.[0] ?? undefined));
        }
      } else {
        // or it comes off whole, and goes one way (a blade sends it the way the blade was going)
        fpSound("flesh_rip", 0.9, undefined, 60);
        this.fx.play("bloodhit", st.x, st.y, lift + tall * (1 - d.head), 40, { pal });
        this.fling(st.x, st.y, st, [b[0], b[1], W, hy - b[1], 1], HEAD, 1.25);
        const head = this.limbs[this.limbs.length - 1];
        const go = sliced ? away + st.cutSide * (Math.PI / 2) * 0.8 : away;
        const push = sliced ? 170 : 90;
        head.vx = Math.cos(go) * push + (this.rnd() - 0.5) * 120;
        head.vy = Math.sin(go) * push + (this.rnd() - 0.5) * 120;
        head.vr = (sliced ? st.cutSide || 1 : this.rnd() < 0.5 ? -1 : 1) * (9 + this.rnd() * 9);
      }
      fpSound("blood_spray", 0.7, undefined, 140);
      fpSound("gurgle", 0.5, undefined, 500);
      // the rest stands there a moment, the neck going like a fountain, then over it goes
      this.fling(st.x, st.y, st, [b[0], hy, W, ly - hy, 0], 0, 0, 980);
      const trunk = this.limbs[this.limbs.length - 1];
      const neckZ = trunk.z + (trunk.sh * trunk.u) / 2 - 1;
      this.fx.play("neckfountain", st.x, st.y, neckZ, tall * 0.62, {
        pal,
        life: 1500,
        follow: () => (trunk.stand > 0 ? [trunk.x, trunk.y, neckZ] : null),
      });
      return;
    }
    // otherwise it comes apart: head, what's left of the arms, the trunk, the legs
    const big = now - st.lastAt > 260 ? 1.5 : 1;
    this.onEvent?.(big > 1 ? "kill_burst" : "kill");
    fpSound("splat", big > 1 ? 1 : 0.8, undefined, 70);
    fpSound("squelch", 0.6, undefined, 130);
    if (big > 1) fpSound("bonecrack", 0.45, 0.85, 160);
    this.fx.play("gibburst", st.x, st.y, lift + tall * 0.5, tall * (big > 1 ? 1.8 : 1.4), { pal });
    if (!(st.lost & HEAD) && d.cuts.includes("h")) this.fling(st.x, st.y, st, [b[0], b[1], W, hy - b[1], 1], HEAD, big);
    const top = d.cuts.includes("h") ? hy : b[1];
    const legY = d.cuts.includes("l") ? Math.round(b[1] + d.legs * H) : b[3];
    const aw = Math.round(W * d.arm);
    let x0 = b[0];
    let x1 = b[2];
    if (d.cuts.includes("a")) {
      for (const part of [ARM_R, ARM_L]) {
        const side = this.armSide(part, st.dir);
        if (side < 0) x0 = b[0] + aw;
        if (side > 0) x1 = b[2] - aw;
        if (st.lost & part || side === 0) continue;
        this.fling(st.x, st.y, st, side < 0 ? [b[0], top, aw, legY - top, 3] : [b[2] - aw, top, aw, legY - top, 2], part, big);
      }
    }
    this.fling(st.x, st.y, st, [x0, top, x1 - x0, legY - top, 0], 0, big * 0.6);
    if (!(st.lost & LEGS) && legY < b[3]) this.fling(st.x, st.y, st, [b[0], legY, W, b[3] - legY, 0], LEGS, big * 0.7);
  }

  /**
   * This enemy's picture with what's missing cut away, the stumps and its wounds painted on, tinted and dimmed:
   * a canvas one picture big, and how far down it's sunk (as a share of its height).
   */
  paint(p: BodyPose, tint: number | null, fill: boolean, dim: number): HTMLCanvasElement {
    const { sheet, st, def } = p;
    const S = sheet.s;
    const c = this.can;
    const x = this.cx;
    const ox = p.frame * S;
    const oy = p.dir * S;
    this.cell(st, p.dir, p.frame);
    if (tint !== null) {
      x.globalCompositeOperation = fill ? "source-atop" : "multiply";
      x.fillStyle = `rgb(${(tint >> 16) & 255},${(tint >> 8) & 255},${tint & 255})`;
      x.fillRect(0, 0, S, S);
      if (!fill) {
        x.globalCompositeOperation = "destination-in";
        x.drawImage(sheet.img, ox, oy, S, S, 0, 0, S, S);
      }
    }
    const b = sheet.box[p.dir] ?? sheet.box[0];
    const W = b[2] - b[0];
    const H = b[3] - b[1];
    const hy = b[1] + def.head * H;
    const ly = b[1] + def.legs * H;
    const blood = def.blood ?? RED;
    // wounds
    if (st.marks.length && !fill) {
      x.globalCompositeOperation = "source-atop";
      for (const m of st.marks) {
        const mx = (b[0] + b[2]) / 2 + m.u * W * (p.dir > 2 && p.dir < 6 ? -1 : 1);
        const my = b[1] + m.v * H;
        const r = Math.max(1.5, m.r * H);
        // a ragged hole, wet round the edge, with a run down from it
        x.fillStyle = blood[0];
        for (let i = 0; i < 5; i++) {
          const a = i * 1.9 + m.u * 40;
          x.beginPath();
          x.ellipse(mx + Math.cos(a) * r * 0.55, my + Math.sin(a) * r * 0.5, r * (0.5 + (i % 3) * 0.14), r * (0.42 + (i % 2) * 0.2), a, 0, Math.PI * 2);
          x.fill();
        }
        x.fillRect(mx - r * 0.18, my, Math.max(1, r * 0.36), r * (1.6 + (m.v * 9) % 2));
        x.fillStyle = blood[1];
        x.beginPath();
        x.ellipse(mx, my, r * 0.42, r * 0.38, 0, 0, Math.PI * 2);
        x.fill();
        x.fillStyle = "rgba(20,0,0,0.85)";
        x.beginPath();
        x.ellipse(mx, my, r * 0.2, r * 0.18, 0, 0, Math.PI * 2);
        x.fill();
      }
    }
    if (st.lost) {
      const jag = (x0: number, y0: number, x1: number, y1: number) => {
        // a torn edge from (x0,y0) to (x1,y1)
        const len = Math.hypot(x1 - x0, y1 - y0) || 1;
        const n = Math.max(2, Math.round(len / 5));
        const nx = -(y1 - y0) / len;
        const ny = (x1 - x0) / len;
        for (let i = 1; i <= n; i++) {
          const k = i / n;
          const off = i === n ? 0 : (i % 2 ? 2.6 : -2.2) + ((i * 7) % 3) - 1;
          x.lineTo(x0 + (x1 - x0) * k + nx * off, y0 + (y1 - y0) * k + ny * off);
        }
      };
      const wet = (rx: number, ry: number, rw: number, rh: number, across: boolean) => {
        x.globalCompositeOperation = "source-atop";
        x.fillStyle = blood[0];
        x.fillRect(rx, ry, rw, rh);
        x.fillStyle = blood[1];
        if (across) x.fillRect(rx + rw * 0.18, ry + rh * 0.2, rw * 0.64, rh * 0.55);
        else x.fillRect(rx + rw * 0.2, ry + rh * 0.18, rw * 0.55, rh * 0.64);
        if (def.bone) {
          x.fillStyle = "#efe7d2";
          if (across) x.fillRect(rx + rw * 0.44, ry + rh * 0.2, rw * 0.12, rh * 0.5);
          else x.fillRect(rx + rw * 0.2, ry + rh * 0.42, rw * 0.5, rh * 0.16);
        }
      };
      const cutOut = () => {
        x.globalCompositeOperation = "destination-out";
        x.fillStyle = "#000";
        x.fill();
      };
      if (st.lost & HEAD) {
        x.beginPath();
        x.moveTo(0, 0);
        x.lineTo(S, 0);
        x.lineTo(S, hy);
        jag(S, hy, 0, hy);
        x.closePath();
        cutOut();
        wet(b[0], hy - 3, W, 9, true);
      }
      if (st.lost & LEGS) {
        x.beginPath();
        x.moveTo(0, S);
        x.lineTo(0, ly);
        jag(0, ly, S, ly);
        x.lineTo(S, S);
        x.closePath();
        cutOut();
        wet(b[0], ly - 7, W, 10, true);
      }
      for (const part of [ARM_R, ARM_L]) {
        if (!(st.lost & part)) continue;
        const side = this.armSide(part, p.dir);
        const top = st.lost & HEAD ? hy : hy - 2;
        if (side === 0) {
          // edge-on: only the near one shows, as a wound at the shoulder
          if ((p.dir === 2) === (part === ARM_R)) wet((b[0] + b[2]) / 2 - W * 0.12, hy + H * 0.03, W * 0.24, H * 0.12, false);
          continue;
        }
        const ax = side < 0 ? b[0] + W * def.arm : b[2] - W * def.arm;
        x.beginPath();
        if (side < 0) {
          x.moveTo(0, top);
          x.lineTo(ax, top);
          jag(ax, top, ax, ly);
          x.lineTo(0, ly);
        } else {
          x.moveTo(S, top);
          x.lineTo(ax, top);
          jag(ax, top, ax, ly);
          x.lineTo(S, ly);
        }
        x.closePath();
        cutOut();
        wet(side < 0 ? ax - 3 : ax - 6, hy + H * 0.02, 9, H * 0.16, false);
      }
    }
    if (dim < 250 && !fill) {
      x.globalCompositeOperation = "source-atop";
      x.fillStyle = `rgba(0,0,0,${1 - Math.max(0, dim) / 256})`;
      x.fillRect(0, 0, S, S);
    }
    x.globalCompositeOperation = "source-over";
    return c;
  }
}
