import Phaser from "phaser";

/**
 * First person: what your special moves look like through your own eyes. The moves themselves are the 2D game's and
 * play out exactly as they always do; they announce themselves on the scene's events ("fp", kind, ...) and this
 * draws them on the first-person picture (the full-size one, 960x540): gas rolling up round you for a fart, your arm
 * going under a censor bar for a wonk and the jet after it, golden fists and flames for the Golden Juice, cupped
 * hands and a beam for the CUMEHAMEHA, a thrown palm for a lad's own special, a bottle tipped back for a drink.
 * Looks only: nothing here hits, heals or moves anything.
 */

const SW = 960;
const SH = 540;
const CAN_FILTER = typeof CanvasRenderingContext2D !== "undefined" && "filter" in CanvasRenderingContext2D.prototype;
const GOLD = "sepia(1) saturate(4.2) hue-rotate(-12deg) brightness(1.18)";
/** A golden jab: how long it lasts in all, how long going out, how long held at full stretch (ms). */
const JAB = 300;
const JAB_OUT = 70;
const JAB_HOLD = 45;
/** A wonk that comes off: a beat, then you spin right round, and the jet fires as you come back to the front. */
const SPIN_WAIT = 330;
const SPIN_MS = 540;

const pics = new Map<string, HTMLImageElement>();
function pic(name: string): HTMLImageElement | null {
  let im = pics.get(name);
  if (!im) {
    im = new Image();
    im.src = `art/fp/${name}.png`;
    pics.set(name, im);
  }
  return im.complete && im.naturalWidth > 0 ? im : null;
}

interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  life: number;
  rot: number;
}
interface Drop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
}

/** What a lad's own special looks like going off: the colour of its pulse, and anything more. */
const CAST: Record<string, { col: [number, number, number]; lines?: boolean; boom?: boolean }> = {
  banishment_dash: { col: [120, 220, 255], lines: true },
  runescape_slam: { col: [255, 200, 90], lines: true },
  nuclear_option: { col: [255, 170, 60], boom: true },
  krez_loan: { col: [250, 204, 21] },
  breaking_news: { col: [248, 113, 113] },
  terrible_prophecy: { col: [192, 132, 252] },
  experimental_wonker: { col: [224, 144, 42] },
  vengeful_krunch: { col: [134, 239, 172] },
  lulon_lurk: { col: [148, 163, 184] },
};

export class FpSpecials {
  private sc: Phaser.Scene;
  private who: () => { superUntil?: number } | null;
  /** Where something in the room is on the screen (null: behind you). */
  private project: (x: number, y: number) => { sx: number; sy: number } | null;
  private rndSeed = 7;
  // a fart
  private gasAge = -1;
  private gasLife = 0;
  private gasLevel = 0;
  private puffs: Puff[] = [];
  // a wonk
  private wonk = false;
  private wonkKick = 0;
  private wonkBeat = 0;
  private wonkEase = 0;
  private pump = 0;
  /** A wonk that's come off spins you right round before it fires: how long ago that began (-1: it hasn't)... */
  private spinT = -1;
  /** ...and how far to turn this frame (radians). */
  turn = 0;
  // a fart, seen from behind
  private cutAge = -1;
  private cutLife = 0;
  private blasts: Array<{ age: number; life: number; ang: number; sp: number; r: number; rot: number }> = [];
  /** Where your backside is on the screen while the eye is out behind you (gfx/firstPerson.ts says), and how big you are. */
  bum: { x: number; y: number; k: number } | null = null;
  // the jet after it
  private jetAge = -1;
  private jetLife = 0;
  private jetAt: { x: number; y: number } | null = null;
  private drops: Drop[] = [];
  // golden
  private goldFlash = -1;
  /** Each hand's own jab: how far into it (ms; -1 at rest) and whether it's the big one. [right, left] */
  private jab: Array<{ age: number; big: boolean }> = [{ age: -1, big: false }, { age: -1, big: false }];
  private gold = 0;
  // CUMEHAMEHA
  private cumeAge = -1;
  private cumeCharge = 0;
  private cumeBeam = 0;
  // a lad's own special
  private castAge = -1;
  private castId = "";
  // a drink
  private drinkAge = -1;
  private time = 0;
  private on: (kind: string, a?: unknown, b?: unknown) => void;

  constructor(sc: Phaser.Scene, who: () => { superUntil?: number } | null, project: (x: number, y: number) => { sx: number; sy: number } | null) {
    this.sc = sc;
    this.who = who;
    this.project = project;
    for (const n of ["vm_fist", "vm_cume", "vm_palm", "vm_bottle", "vm_arm"]) pic(n);
    this.on = (kind, a, b) => this.heard(kind, a, b);
    sc.events.on("fp", this.on);
  }

  destroy() {
    this.sc.events.off("fp", this.on);
  }

  private rnd(): number {
    let t = (this.rndSeed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  private heard(kind: string, a?: unknown, b?: unknown) {
    switch (kind) {
      case "fart": {
        const level = Math.max(1, Number(a) || 1);
        this.gasAge = 0;
        this.gasLevel = level;
        this.gasLife = level >= 4 ? 4200 : 1300 + level * 500;
        const n = 10 + level * 7;
        for (let i = 0; i < n; i++) this.puff(i / n);
        // (seen from behind, for a moment)
        this.cutAge = 0;
        this.cutLife = level >= 4 ? 1700 : 1000 + level * 130;
        this.blasts.length = 0;
        break;
      }
      case "wonk-start":
        this.wonk = true;
        this.wonkKick = 0;
        break;
      case "wonk-press":
        this.wonkKick = 1;
        this.wonkBeat = Math.min(1, this.wonkBeat + 0.34);
        break;
      case "wonk-end":
        this.wonk = false;
        // (it came off: round you go, and then it fires)
        if (a === "krezz") this.spinT = 0;
        break;
      case "jet": {
        this.jetAge = 0;
        this.jetLife = Math.max(600, Number(a) || 1300) + 300;
        this.jetAt = (b as { x: number; y: number } | null) ?? null;
        break;
      }
      case "dribble":
        for (let i = 0; i < 7; i++) this.drops.push({ x: 300 + this.rnd() * 90, y: SH - 70, vx: (this.rnd() - 0.5) * 60, vy: -60 - this.rnd() * 90, r: 3 + this.rnd() * 4, life: 900 });
        break;
      case "golden":
        this.goldFlash = 0;
        break;
      case "punch":
        this.jab[Number(a) % 2 ? 1 : 0] = { age: 0, big: !!b };
        break;
      case "cume":
        this.cumeAge = 0;
        this.cumeCharge = Number(a) || 750;
        this.cumeBeam = Number(b) || 1060;
        break;
      case "special":
        this.castAge = 0;
        this.castId = String(a ?? "");
        break;
      case "drink":
        this.drinkAge = 0;
        break;
    }
  }

  private puff(delay: number) {
    const side = this.rnd();
    // (most of it comes up from below; some rolls in from the sides)
    const fromSide = side < 0.3;
    const left = this.rnd() < 0.5;
    this.puffs.push({
      x: fromSide ? (left ? -60 : SW + 60) : this.rnd() * SW,
      y: fromSide ? SH * (0.45 + this.rnd() * 0.5) : SH + 40 + this.rnd() * 60,
      vx: fromSide ? (left ? 1 : -1) * (90 + this.rnd() * 160) : (this.rnd() - 0.5) * 80,
      vy: fromSide ? -20 - this.rnd() * 60 : -150 - this.rnd() * 220,
      r: 70 + this.rnd() * 110,
      age: -delay * 420,
      life: 1300 + this.rnd() * 1500,
      rot: this.rnd() * 6.28,
    });
  }

  /** The hand with the gun is put away while one of these has your hands busy. */
  get handsBusy(): boolean {
    // (the gun stays down through the spin and the jet)
    return this.wonk || this.wonkEase > 0.05 || this.spinT >= 0 || this.jetAge >= 0 || this.behind > 0.02 || this.cumeAge >= 0 || this.drinkAge >= 0 || this.gold > 0.02;
  }

  /** A fart, seen from behind: how far out of your head the eye is (0..1; out quickly, held, back in). */
  get behind(): number {
    if (this.cutAge < 0) return 0;
    const sm = (v: number) => {
      const k = Phaser.Math.Clamp(v, 0, 1);
      return k * k * (3 - 2 * k);
    };
    return sm(this.cutAge / 190) * sm((this.cutLife - this.cutAge) / 260);
  }

  /** No room behind you to see it from: the eye stays in your head. */
  stayIn() {
    this.cutAge = -1;
    this.bum = null;
  }

  /** How far your eyes drop to what you're doing (0..1): a wonk has you looking down. */
  get lookDown(): number {
    return this.wonkEase;
  }

  step(dt: number) {
    this.time += dt;
    const s = dt / 1000;
    if (this.gasAge >= 0) {
      this.gasAge += dt;
      if (this.gasAge > this.gasLife + 900) this.gasAge = -1;
      // (it keeps coming for the first part of it)
      else if (this.gasAge < this.gasLife * 0.6 && this.rnd() < dt / (90 - this.gasLevel * 12)) this.puff(0);
    }
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i];
      p.age += dt;
      if (p.age < 0) continue;
      p.x += p.vx * s;
      p.y += p.vy * s;
      p.vy *= 1 - 0.9 * s;
      p.vx *= 1 - 0.6 * s;
      p.rot += 0.3 * s;
      if (p.age > p.life) this.puffs.splice(i, 1);
    }
    this.wonkEase += ((this.wonk ? 1 : 0) - this.wonkEase) * Math.min(1, dt / 140);
    // (going like the clappers: faster the harder you tap)
    this.pump += s * (11 + 30 * this.wonkBeat);
    this.turn = 0;
    if (this.spinT >= 0) {
      const at = (ms: number) => {
        const k = Phaser.Math.Clamp((ms - SPIN_WAIT) / SPIN_MS, 0, 1);
        return k * k * (3 - 2 * k);
      };
      const was = at(this.spinT);
      this.spinT += dt;
      this.turn = (at(this.spinT) - was) * Math.PI * 2;
      if (this.spinT >= SPIN_WAIT + SPIN_MS) this.spinT = -1;
    }
    if (this.cutAge >= 0) {
      this.cutAge += dt;
      if (this.cutAge < this.cutLife * 0.72 && this.rnd() < dt / (30 - this.gasLevel * 3)) {
        this.blasts.push({ age: 0, life: 620 + this.rnd() * 520, ang: Math.PI / 2 + (this.rnd() - 0.5) * 2.5, sp: 60 + this.rnd() * 210, r: 16 + this.rnd() * 22, rot: this.rnd() * 6.28 });
      }
      if (this.cutAge >= this.cutLife) this.cutAge = -1;
    }
    for (let i = this.blasts.length - 1; i >= 0; i--) if ((this.blasts[i].age += dt) > this.blasts[i].life) this.blasts.splice(i, 1);
    this.wonkKick = Math.max(0, this.wonkKick - dt / 150);
    this.wonkBeat = Math.max(0, this.wonkBeat - dt / 900);
    if (this.jetAge >= 0) {
      this.jetAge += dt;
      if (this.jetAge < this.jetLife - 300 && this.rnd() < dt / 22) {
        const k = this.rnd();
        const to = this.jetTo();
        this.drops.push({ x: 390 + (to.x - 390) * k + (this.rnd() - 0.5) * 30, y: SH - 40 + (to.y - (SH - 40)) * k, vx: (this.rnd() - 0.5) * 160, vy: -40 - this.rnd() * 120, r: (2 + this.rnd() * 6) * (1 - k * 0.7), life: 500 + this.rnd() * 400 });
      }
      if (this.jetAge > this.jetLife) this.jetAge = -1;
    }
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.x += d.vx * s;
      d.y += d.vy * s;
      d.vy += 620 * s;
      d.life -= dt;
      if (d.life <= 0) this.drops.splice(i, 1);
    }
    if (this.goldFlash >= 0 && (this.goldFlash += dt) > 1900) this.goldFlash = -1;
    for (const j of this.jab) if (j.age >= 0 && (j.age += dt) > JAB) j.age = -1;
    if (this.cumeAge >= 0 && (this.cumeAge += dt) > this.cumeCharge + this.cumeBeam + 250) this.cumeAge = -1;
    if (this.castAge >= 0 && (this.castAge += dt) > 900) this.castAge = -1;
    if (this.drinkAge >= 0 && (this.drinkAge += dt) > 1150) this.drinkAge = -1;
    // (his clock is the fight's, which stops for a freeze-frame: ask it, not the scene's)
    const p = this.who() as { superUntil?: number; world?: { now?: () => number } } | null;
    const golden = (p?.superUntil ?? 0) > (p?.world?.now?.() ?? this.sc.time.now);
    this.gold += ((golden ? 1 : 0) - this.gold) * Math.min(1, dt / 260);
  }

  private jetTo(): { x: number; y: number } {
    const at = this.jetAt ? this.project(this.jetAt.x, this.jetAt.y) : null;
    return at ? { x: Phaser.Math.Clamp(at.sx, 60, SW - 60), y: Phaser.Math.Clamp(at.sy, 90, SH - 150) } : { x: SW / 2, y: SH / 2 };
  }

  /** Behind your hands: flames, beams, the jet. */
  under(g: CanvasRenderingContext2D) {
    const t = this.time;
    g.save();
    if (this.gold > 0.02) this.flames(g, t, this.gold);
    if (this.cumeAge >= 0) this.beam(g, t);
    if (this.jetAge >= 0) this.jet(g, t);
    if (this.castAge >= 0) this.cast(g);
    g.restore();
  }

  /** Your hands, and whatever's over them. */
  over(g: CanvasRenderingContext2D) {
    const t = this.time;
    g.save();
    g.imageSmoothingEnabled = false;
    if (this.gold > 0.02 && this.cumeAge < 0 && !this.wonk) this.fists(g, t);
    if (this.cumeAge >= 0) this.cupped(g, t);
    if (this.castAge >= 0 && this.castAge < 520) this.palm(g);
    if (this.drinkAge >= 0) this.bottle(g);
    if (this.wonkEase > 0.05) this.arm(g, t);
    for (const d of this.drops) {
      g.globalAlpha = Math.min(1, d.life / 250);
      g.fillStyle = "#f8f8f2";
      g.fillRect(Math.round(d.x - d.r), Math.round(d.y - d.r), Math.round(d.r * 2), Math.round(d.r * 2));
    }
    g.globalAlpha = 1;
    if (this.blasts.length && this.bum) this.blast(g);
    if (this.gasAge >= 0 || this.puffs.length) this.gas(g, t);
    if (this.spinT >= SPIN_WAIT - 40) this.whirl(g);
    if (this.goldFlash >= 0) this.transform(g);
    if (this.drinkAge >= 0) {
      // it does you good
      const k = Math.sin(Math.min(1, this.drinkAge / 1150) * Math.PI);
      const grd = g.createRadialGradient(SW / 2, SH / 2, SH * 0.3, SW / 2, SH / 2, SH * 0.75);
      grd.addColorStop(0, "rgba(120,255,140,0)");
      grd.addColorStop(1, `rgba(120,255,140,${(0.3 * k).toFixed(3)})`);
      g.fillStyle = grd;
      g.fillRect(0, 0, SW, SH);
    }
    g.restore();
  }

  // ------------------------------------------------------------------ a fart

  private gasPic: HTMLCanvasElement | null = null;
  private gasTex(): HTMLCanvasElement {
    if (this.gasPic) return this.gasPic;
    // a lumpy cloud in big pixels, made once: blobs on a small canvas, scaled up without smoothing
    const c = document.createElement("canvas");
    c.width = 48;
    c.height = 48;
    const x = c.getContext("2d")!;
    const blobs: Array<[number, number, number, string]> = [
      [24, 26, 17, "#6f9a2a"],
      [15, 21, 11, "#86b83a"],
      [32, 20, 12, "#86b83a"],
      [24, 17, 11, "#a4d455"],
      [18, 30, 9, "#5b8222"],
      [31, 31, 9, "#5b8222"],
      [21, 14, 6, "#c8f07a"],
      [29, 24, 6, "#b6e268"],
    ];
    for (const [bx, by, r, col] of blobs) {
      x.fillStyle = col;
      x.beginPath();
      x.arc(bx, by, r, 0, Math.PI * 2);
      x.fill();
    }
    // (hard edges: whatever's faint goes, whatever isn't is solid)
    const id = x.getImageData(0, 0, 48, 48);
    for (let i = 3; i < id.data.length; i += 4) id.data[i] = id.data[i] > 120 ? 255 : 0;
    x.putImageData(id, 0, 0);
    this.gasPic = c;
    return c;
  }

  /** Seen from behind: it comes out of you in clouds that swell as they roll at the eye. */
  private blast(g: CanvasRenderingContext2D) {
    const b = this.bum!;
    const tex = this.gasTex();
    const z = b.k / 5.8;
    g.imageSmoothingEnabled = false;
    for (const p of this.blasts) {
      const k = p.age / p.life;
      const d = (p.sp * p.age) / 1000;
      const r = (p.r + k * 150) * z;
      g.save();
      g.globalAlpha = Math.min(1, p.age / 70) * (1 - k * k) * 0.85;
      g.translate(Math.round(b.x + Math.cos(p.ang) * d * z), Math.round(b.y + Math.sin(p.ang) * d * z * 0.8 + k * 30));
      g.rotate(Math.round(p.rot * 4) / 4);
      g.drawImage(tex, -r, -r, r * 2, r * 2);
      g.restore();
    }
    g.globalAlpha = 1;
  }

  /** The spin: the room streaks past. */
  private whirl(g: CanvasRenderingContext2D) {
    const k = Phaser.Math.Clamp((this.spinT - SPIN_WAIT) / SPIN_MS, 0, 1);
    const a = Math.sin(k * Math.PI);
    if (a <= 0.02) return;
    g.save();
    g.globalAlpha = 0.5 * a;
    g.fillStyle = "#ffffff";
    for (let i = 0; i < 26; i++) {
      const y = ((i * 97 + 31) % SH) | 0;
      const len = 120 + ((i * 53) % 260);
      const x = (((i * 211 + this.time * 3.1) % (SW + len)) - len) | 0;
      g.fillRect(x, y, len, 2 + (i % 3));
    }
    g.restore();
  }

  private gas(g: CanvasRenderingContext2D, t: number) {
    const life = this.gasLife;
    // (while you're being looked at from behind, the air round the eye is still clear: it thickens as the eye comes back)
    const a = (this.gasAge < 0 ? 0 : this.gasAge < 160 ? this.gasAge / 160 : Math.max(0, 1 - Math.max(0, this.gasAge - life) / 900)) * (1 - this.behind * 0.75);
    if (a > 0) {
      // the air goes green, thickest at the edges
      g.fillStyle = `rgba(110,160,40,${(0.16 * a).toFixed(3)})`;
      g.fillRect(0, 0, SW, SH);
      const grd = g.createRadialGradient(SW / 2, SH * 0.45, SH * 0.25, SW / 2, SH * 0.45, SH * 0.85);
      grd.addColorStop(0, "rgba(90,140,30,0)");
      grd.addColorStop(1, `rgba(70,115,20,${(0.5 * a).toFixed(3)})`);
      g.fillStyle = grd;
      g.fillRect(0, 0, SW, SH);
    }
    const tex = this.gasTex();
    g.imageSmoothingEnabled = false;
    for (const p of this.puffs) {
      if (p.age < 0) continue;
      const k = p.age / p.life;
      const r = p.r * (0.5 + k * 0.9);
      g.save();
      g.globalAlpha = Math.min(1, p.age / 120) * (1 - k) * 0.62 * (1 - this.behind * 0.8);
      g.translate(Math.round(p.x), Math.round(p.y));
      g.rotate(Math.round(p.rot * 4) / 4);
      g.drawImage(tex, -r, -r, r * 2, r * 2);
      g.restore();
    }
    if (a > 0.3) {
      // stink lines wobbling up the screen
      g.strokeStyle = `rgba(190,235,110,${(0.55 * a).toFixed(3)})`;
      g.lineWidth = 4;
      for (let i = 0; i < 5 + this.gasLevel; i++) {
        const x0 = 90 + ((i * 197) % (SW - 180));
        const rise = (t * 0.09 + i * 130) % 380;
        g.beginPath();
        for (let j = 0; j <= 6; j++) {
          const y = SH - 60 - rise - j * 16;
          const x = x0 + Math.sin((y + t * 0.3) / 22 + i) * 9;
          if (j) g.lineTo(Math.round(x), Math.round(y));
          else g.moveTo(Math.round(x), Math.round(y));
        }
        g.globalAlpha = Math.min(1, rise / 60) * Math.max(0, 1 - rise / 380);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
  }

  // ------------------------------------------------------------------ a wonk

  private arm(g: CanvasRenderingContext2D, t: number) {
    const e = this.wonkEase;
    const im = pic("vm_arm");
    const beat = this.wonkBeat;
    // where it all happens: low on the screen, left of the gauge, your forearm coming up from the bottom left corner
    const fx = 372;
    const fy = SH - 196 + (1 - e) * 340;
    // going like the clappers: further and faster the harder you tap, with a jolt on every press
    const amp = 14 + 32 * beat;
    const at = (ph: number) => Math.sin(ph) * amp - Math.sin(this.wonkKick * Math.PI) * 16;
    g.save();
    g.imageSmoothingEnabled = false;
    if (im) {
      const z = 4;
      const w = im.width * z;
      const h = im.height * z;
      // (the picture's fist is at its top left, the forearm running off down and right: turned round, so the arm
      // comes in from the left and stays clear of the gauge)
      const put = (dy: number, a: number) => {
        g.globalAlpha = a;
        g.save();
        g.translate(Math.round(fx + w * 0.25), Math.round(fy - h * 0.23 + dy));
        g.scale(-1, 1);
        g.drawImage(im, 0, 0, Math.round(w), Math.round(h));
        g.restore();
      };
      // a blur of where it's just been
      for (let i = 3; i >= 1; i--) put(at(this.pump - i * 0.55), 0.1 + 0.14 * beat);
      put(at(this.pump), 1);
      g.globalAlpha = 1;
    }
    // the effort of it: speed lines off the elbow, and sweat
    g.strokeStyle = `rgba(255,255,255,${(0.25 + 0.5 * beat).toFixed(3)})`;
    g.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const ph = (t / 90 + i * 0.37) % 1;
      const x = 40 + i * 44 + Math.sin(i * 7.1) * 14;
      const y = fy + 70 + ((i * 53) % 90) - ph * 46;
      g.globalAlpha = (1 - ph) * (0.3 + 0.7 * beat);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - 5, y - 20 - 18 * beat);
      g.stroke();
    }
    g.fillStyle = "#bfe6ff";
    for (let i = 0; i < 6; i++) {
      const ph = (t / 420 + i * 0.173) % 1;
      const a = -2.2 + i * 0.55;
      const d = 60 + ph * (90 + 80 * beat);
      g.globalAlpha = (1 - ph) * Math.min(1, beat * 1.6);
      g.fillRect(Math.round(fx + Math.cos(a) * d * 1.3), Math.round(fy - 20 + Math.sin(a) * d + ph * ph * 60), 5, 8);
    }
    g.globalAlpha = 1;
    g.restore();
    // keep it decent
    const bw = 250;
    const bh = 128;
    g.save();
    g.translate(fx + 4, fy + 6);
    g.rotate(Math.sin(t / 50) * 0.014 * beat);
    g.fillStyle = "#000";
    g.fillRect(-bw / 2, -bh / 2, bw, bh);
    g.fillStyle = "#fff";
    g.font = "34px Impact, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("CENSORED", 0, 2);
    g.restore();
    g.textAlign = "start";
    g.textBaseline = "alphabetic";
  }

  private jet(g: CanvasRenderingContext2D, t: number) {
    const life = this.jetLife;
    const grow = Math.min(1, this.jetAge / 200);
    const fade = Math.max(0, Math.min(1, (life - this.jetAge) / 300));
    const to = this.jetTo();
    const x0 = 390;
    const y0 = SH - 30;
    const x1 = x0 + (to.x - x0) * grow + Math.sin(t / 60) * 8;
    const y1 = y0 + (to.y - y0) * grow;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const band = (w0: number, w1: number, col: string) => {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(x0 + nx * w0, y0 + ny * w0);
      g.lineTo(x1 + nx * w1, y1 + ny * w1);
      g.lineTo(x1 - nx * w1, y1 - ny * w1);
      g.lineTo(x0 - nx * w0, y0 - ny * w0);
      g.fill();
    };
    // wide at your end, a point in the distance
    band(92 * fade, 14 * fade, `rgba(255,255,255,${(0.25 * fade).toFixed(3)})`);
    band(58 * fade, 8 * fade, `rgba(248,248,242,${(0.92 * fade).toFixed(3)})`);
    band(22 * fade, 3 * fade, "#ffffff");
    if (grow >= 1 && fade > 0.5) {
      // where it lands
      g.fillStyle = "rgba(255,255,255,0.85)";
      const r = 20 + Math.sin(t / 40) * 6;
      g.beginPath();
      g.arc(x1, y1, r, 0, Math.PI * 2);
      g.fill();
    }
    if (this.jetAge < 140) {
      g.fillStyle = `rgba(255,255,255,${(0.7 * (1 - this.jetAge / 140)).toFixed(3)})`;
      g.fillRect(0, 0, SW, SH);
    }
  }

  // ------------------------------------------------------------------ golden

  private flames(g: CanvasRenderingContext2D, t: number, a: number) {
    g.save();
    g.globalCompositeOperation = "lighter";
    // gold light coming up off you
    const grd = g.createLinearGradient(0, SH, 0, SH * 0.35);
    grd.addColorStop(0, `rgba(255,190,40,${(0.24 * a).toFixed(3)})`);
    grd.addColorStop(1, "rgba(255,190,40,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, SW, SH);
    // tongues of flame up both sides and along the bottom, in steps so they sit with the pixel art
    const tongue = (x: number, base: number, w: number, hgt: number, col: string) => {
      g.fillStyle = col;
      const steps = 6;
      for (let i = 0; i < steps; i++) {
        const k = i / steps;
        const ww = w * (1 - k) * (1 - k * 0.3);
        const lean = Math.sin(t / 130 + x * 0.05 + i * 0.7) * 10 * k;
        g.fillRect(Math.round(x - ww / 2 + lean), Math.round(base - (hgt * (i + 1)) / steps), Math.round(ww), Math.ceil(hgt / steps) + 1);
      }
    };
    for (let i = 0; i < 26; i++) {
      const edge = i < 9 ? 0 : i < 18 ? 1 : 2;
      const j = i % 9;
      const flick = 0.6 + 0.4 * Math.sin(t / 90 + i * 1.9) + 0.2 * Math.sin(t / 37 + i * 4.1);
      if (edge === 2) {
        const x = 60 + j * 105 + Math.sin(i * 7.3) * 30;
        tongue(x, SH + 6, 80, (70 + (i % 3) * 30) * flick * a, `rgba(255,170,20,${(0.5 * a).toFixed(3)})`);
        tongue(x + 8, SH + 6, 40, (46 + (i % 3) * 20) * flick * a, `rgba(255,240,150,${(0.6 * a).toFixed(3)})`);
      } else {
        // (up the sides only as far as your elbows, thinning as they climb: the room stays in view)
        if (j > 5) continue;
        const thin = 1 - j * 0.13;
        const x = edge ? SW - 16 - (j % 3) * 16 : 16 + (j % 3) * 16;
        const base = SH - j * 40;
        tongue(x, base, 56 * thin, (104 + (i % 4) * 26) * flick * a * thin, `rgba(255,170,20,${(0.34 * a * thin).toFixed(3)})`);
        tongue(x, base, 26 * thin, (66 + (i % 4) * 18) * flick * a * thin, `rgba(255,240,150,${(0.42 * a * thin).toFixed(3)})`);
      }
    }
    g.restore();
  }

  private fists(g: CanvasRenderingContext2D, t: number) {
    const im = pic("vm_fist");
    if (!im) return;
    const a = this.gold;
    const z = 2;
    // (in the picture the fist is the top part, its middle about here; the sleeve runs off below it)
    const FX = 40;
    const FY = 30;
    /** how far out a jab is: out in a snap, a beat at full stretch, back more gently */
    const reach = (age: number) => {
      if (age < 0) return 0;
      if (age < JAB_OUT) {
        const u = age / JAB_OUT;
        return 1 - (1 - u) * (1 - u);
      }
      if (age < JAB_OUT + JAB_HOLD) return 1;
      const u = (age - JAB_OUT - JAB_HOLD) / (JAB - JAB_OUT - JAB_HOLD);
      return Math.max(0, 1 - u * u * (3 - 2 * u));
    };
    const ext = [reach(this.jab[0].age), reach(this.jab[1].age)];
    const one = (hand: number, e: number, alpha: number) => {
      const side = hand ? -1 : 1;
      const big = this.jab[hand].big;
      // (as one goes out the other comes back to guard)
      const guard = ext[1 - hand] * (1 - e);
      const bob = Math.sin(t / 260 + (side > 0 ? 0 : 1.7)) * 5;
      // at rest: low in its corner, knuckles just up over the bottom of the screen. Thrown: in and up to just under
      // the sight, to one side of it, so what you're hitting stays in view
      const rx = SW / 2 + side * 255;
      const ry = SH - 46 + bob + (1 - a) * 260 + guard * 30;
      const tx = SW / 2 + side * (big ? 50 : 66);
      const ty = SH / 2 + (big ? 92 : 108);
      const cx = rx + (tx - rx) * e;
      const cy = ry + (ty - ry) * e;
      // going away from you it gets smaller, not bigger
      const k = z * (1 - e * (big ? 0.24 : 0.32));
      // the arm runs back from the fist to your shoulder, off the bottom corner
      const shx = SW / 2 + side * 380;
      const shy = SH + 240;
      const ang = Math.atan2(shy - cy, shx - cx) - Math.PI / 2;
      const len = Math.hypot(shx - cx, shy - cy);
      g.save();
      g.globalAlpha = alpha;
      g.translate(Math.round(cx), Math.round(cy));
      g.rotate(ang);
      if (side < 0) g.scale(-1, 1);
      // the sleeve, drawn out as far as the shoulder, then the fist over it
      const cuff = 8;
      const from = (im.height - cuff - FY) * k;
      if (len > from) g.drawImage(im, 0, im.height - cuff, im.width, cuff, Math.round(-FX * k), Math.round(from), Math.round(im.width * k), Math.round(len - from));
      g.drawImage(im, Math.round(-FX * k), Math.round(-FY * k), Math.round(im.width * k), Math.round(im.height * k));
      g.restore();
    };
    if (CAN_FILTER) g.filter = GOLD;
    for (const hand of [0, 1]) {
      const age = this.jab[hand].age;
      // a smear behind it on the way out
      if (age >= 0 && age < JAB_OUT + 30) {
        one(hand, reach(Math.max(0, age - 34)) * 0.8, 0.22);
        one(hand, reach(Math.max(0, age - 17)) * 0.92, 0.38);
      }
      one(hand, ext[hand], 1);
    }
    if (CAN_FILTER) g.filter = "none";
    g.globalAlpha = 1;
    for (const hand of [0, 1]) {
      const { age, big } = this.jab[hand];
      if (age < JAB_OUT - 15 || age > JAB_OUT + 120) continue;
      // it lands: a gold star off your knuckles, small enough to see past
      const side = hand ? -1 : 1;
      const k = (age - (JAB_OUT - 15)) / 135;
      const cx = SW / 2 + side * (big ? 30 : 44);
      const cy = SH / 2 + (big ? 34 : 50);
      const r = (big ? 78 : 50) * (0.45 + k * 0.75);
      g.save();
      g.globalCompositeOperation = "lighter";
      g.fillStyle = `rgba(255,225,120,${(0.8 * (1 - k)).toFixed(3)})`;
      g.translate(cx, cy);
      g.beginPath();
      for (let i = 0; i < 16; i++) {
        const rr = i % 2 ? r * 0.4 : r;
        const an = (i / 16) * Math.PI * 2 + 0.2 + side * 0.3;
        if (i) g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr);
        else g.moveTo(Math.cos(an) * rr, Math.sin(an) * rr);
      }
      g.fill();
      // (and a ring going out from it)
      g.strokeStyle = `rgba(255,240,170,${(0.55 * (1 - k)).toFixed(3)})`;
      g.lineWidth = big ? 7 : 5;
      g.beginPath();
      g.arc(0, 0, r * (0.9 + k * 0.9), 0, Math.PI * 2);
      g.stroke();
      g.restore();
      if (big && age < JAB_OUT + 40) {
        g.fillStyle = "rgba(255,240,180,0.12)";
        g.fillRect(0, 0, SW, SH);
      }
    }
  }

  private transform(g: CanvasRenderingContext2D) {
    const k = this.goldFlash / 1900;
    g.save();
    g.globalCompositeOperation = "lighter";
    // light bursting out from the middle, then settling
    const n = 22;
    g.translate(SW / 2, SH / 2);
    for (let i = 0; i < n; i++) {
      const an = (i / n) * Math.PI * 2 + k * 1.4;
      const wid = 0.05 + 0.04 * Math.sin(i * 5.1);
      g.fillStyle = `rgba(255,215,90,${(0.5 * (1 - k)).toFixed(3)})`;
      g.beginPath();
      g.moveTo(Math.cos(an) * 60, Math.sin(an) * 60);
      g.lineTo(Math.cos(an - wid) * 900, Math.sin(an - wid) * 900);
      g.lineTo(Math.cos(an + wid) * 900, Math.sin(an + wid) * 900);
      g.fill();
    }
    g.restore();
    if (k < 0.2) {
      g.fillStyle = `rgba(255,245,200,${(0.85 * (1 - k / 0.2)).toFixed(3)})`;
      g.fillRect(0, 0, SW, SH);
    }
  }

  // ------------------------------------------------------------------ CUMEHAMEHA

  private cupped(g: CanvasRenderingContext2D, t: number) {
    const im = pic("vm_cume");
    const charging = this.cumeAge < this.cumeCharge;
    const k = Math.min(1, this.cumeAge / this.cumeCharge);
    const shake = charging ? k * 3 : 7;
    const cx = SW / 2 + (this.rnd() - 0.5) * shake;
    // (drawn back to your hip while it charges, thrown out when it goes)
    const cy = SH - (charging ? 40 + k * 20 : 120) + (this.rnd() - 0.5) * shake;
    if (im) {
      const z = charging ? 3.2 : 3.8;
      const w = im.width * z;
      const h = im.height * z;
      if (CAN_FILTER && this.gold > 0.3) g.filter = GOLD;
      g.drawImage(im, Math.round(cx - w / 2), Math.round(cy - h * 0.55), Math.round(w), Math.round(h));
      if (CAN_FILTER) g.filter = "none";
    }
    // the light between your palms
    g.save();
    g.globalCompositeOperation = "lighter";
    const r = charging ? 14 + k * 62 : 120 + Math.sin(t / 30) * 16;
    const oy = cy - (charging ? 60 : 110);
    const grd = g.createRadialGradient(cx, oy, 2, cx, oy, r);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.35, "rgba(170,210,255,0.85)");
    grd.addColorStop(1, "rgba(90,150,255,0)");
    g.fillStyle = grd;
    g.fillRect(cx - r, oy - r, r * 2, r * 2);
    if (charging) {
      // drawn in from all round
      g.fillStyle = "rgba(200,225,255,0.9)";
      for (let i = 0; i < 12; i++) {
        const an = i * 0.52 + t / 300;
        const d = 150 * (1 - ((t / 260 + i * 0.37) % 1));
        g.fillRect(Math.round(cx + Math.cos(an) * d) - 3, Math.round(oy + Math.sin(an) * d) - 3, 6, 6);
      }
    }
    g.restore();
  }

  private beam(g: CanvasRenderingContext2D, t: number) {
    const b = this.cumeAge - this.cumeCharge;
    if (b < 0) return;
    const fade = Math.max(0, Math.min(1, (this.cumeBeam - b) / 260));
    const grow = Math.min(1, b / 140);
    const x0 = SW / 2;
    const y0 = SH - 210;
    const x1 = SW / 2;
    const y1 = y0 + (SH / 2 - y0) * grow;
    g.save();
    g.globalCompositeOperation = "lighter";
    const band = (w0: number, w1: number, col: string) => {
      const wob = Math.sin(t / 26) * 6;
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(x0 - w0, y0 + 40);
      g.lineTo(x1 - w1 + wob * 0.2, y1);
      g.lineTo(x1 + w1 + wob * 0.2, y1);
      g.lineTo(x0 + w0, y0 + 40);
      g.fill();
    };
    band(330 * fade, 60 * fade, `rgba(90,150,255,${(0.35 * fade).toFixed(3)})`);
    band(230 * fade, 40 * fade, `rgba(170,210,255,${(0.6 * fade).toFixed(3)})`);
    band(130 * fade, 22 * fade, `rgba(255,255,255,${(0.95 * fade).toFixed(3)})`);
    // the far end of it, blazing
    const r = (90 + Math.sin(t / 22) * 14) * fade * grow;
    if (r > 2) {
      const grd = g.createRadialGradient(x1, y1, 2, x1, y1, r);
      grd.addColorStop(0, "rgba(255,255,255,1)");
      grd.addColorStop(1, "rgba(120,170,255,0)");
      g.fillStyle = grd;
      g.fillRect(x1 - r, y1 - r, r * 2, r * 2);
    }
    if (b < 180) {
      g.fillStyle = `rgba(220,235,255,${(0.75 * (1 - b / 180)).toFixed(3)})`;
      g.fillRect(0, 0, SW, SH);
    }
    g.restore();
  }

  // ------------------------------------------------------------------ a lad's own special, and a drink

  private cast(g: CanvasRenderingContext2D) {
    const c = CAST[this.castId] ?? { col: [192, 132, 252] as [number, number, number] };
    const k = this.castAge / 900;
    const [r, gr, b] = c.col;
    g.save();
    g.globalCompositeOperation = "lighter";
    // a ring going out from where you're looking
    g.strokeStyle = `rgba(${r},${gr},${b},${(0.8 * (1 - k)).toFixed(3)})`;
    g.lineWidth = 16 * (1 - k) + 2;
    g.beginPath();
    g.arc(SW / 2, SH / 2, 30 + k * 520, 0, Math.PI * 2);
    g.stroke();
    if (c.lines && k < 0.5) {
      // everything streaks past
      g.fillStyle = `rgba(${r},${gr},${b},${(0.55 * (1 - k / 0.5)).toFixed(3)})`;
      for (let i = 0; i < 34; i++) {
        const an = i * 0.61;
        const d0 = 170 + ((i * 53) % 140) + k * 240;
        const d1 = d0 + 90 + ((i * 31) % 120);
        const wd = 0.012;
        g.beginPath();
        g.moveTo(SW / 2 + Math.cos(an) * d0, SH / 2 + Math.sin(an) * d0);
        g.lineTo(SW / 2 + Math.cos(an - wd) * d1, SH / 2 + Math.sin(an - wd) * d1);
        g.lineTo(SW / 2 + Math.cos(an + wd) * d1, SH / 2 + Math.sin(an + wd) * d1);
        g.fill();
      }
    }
    if (c.boom) {
      // the flash, then the glow of it
      const f = k < 0.25 ? 1 - k / 0.25 : 0;
      if (f > 0) {
        g.fillStyle = `rgba(255,255,255,${(0.95 * f).toFixed(3)})`;
        g.fillRect(0, 0, SW, SH);
      }
      const grd = g.createRadialGradient(SW / 2, SH * 0.55, 10, SW / 2, SH * 0.55, 420);
      grd.addColorStop(0, `rgba(255,220,120,${(0.8 * (1 - k)).toFixed(3)})`);
      grd.addColorStop(1, "rgba(255,90,20,0)");
      g.fillStyle = grd;
      g.fillRect(0, 0, SW, SH);
    } else {
      const grd = g.createRadialGradient(SW / 2, SH / 2, SH * 0.3, SW / 2, SH / 2, SH * 0.8);
      grd.addColorStop(0, `rgba(${r},${gr},${b},0)`);
      grd.addColorStop(1, `rgba(${r},${gr},${b},${(0.4 * (1 - k)).toFixed(3)})`);
      g.fillStyle = grd;
      g.fillRect(0, 0, SW, SH);
    }
    g.restore();
  }

  private palm(g: CanvasRenderingContext2D) {
    const im = pic("vm_palm");
    if (!im) return;
    const a = this.castAge;
    // thrown out from the bottom left, held, and back
    const e = a < 110 ? a / 110 : a < 330 ? 1 : Math.max(0, 1 - (a - 330) / 190);
    const z = 2.6 + e * 0.7;
    const w = im.width * z;
    const h = im.height * z;
    if (CAN_FILTER && this.gold > 0.3) g.filter = GOLD;
    g.drawImage(im, Math.round(40 + e * 150), Math.round(SH - h * (0.25 + e * 0.75) + 30), Math.round(w), Math.round(h));
    if (CAN_FILTER) g.filter = "none";
  }

  private bottle(g: CanvasRenderingContext2D) {
    const im = pic("vm_bottle");
    if (!im) return;
    const a = this.drinkAge;
    // up to your mouth, tipped back, and down again
    const e = a < 220 ? a / 220 : a < 850 ? 1 : Math.max(0, 1 - (a - 850) / 300);
    const tip = a < 220 ? 0 : a < 850 ? Math.min(1, (a - 220) / 200) : Math.max(0, 1 - (a - 850) / 200);
    const z = 3.1 + tip * 0.8;
    const w = im.width * z;
    const h = im.height * z;
    g.save();
    g.translate(Math.round(SW / 2 + 190 - e * 150), Math.round(SH + h * 0.5 - e * (h * 0.78) + tip * 40));
    g.rotate(-tip * 0.75);
    g.drawImage(im, Math.round(-w / 2), Math.round(-h * 0.5), Math.round(w), Math.round(h));
    g.restore();
  }
}
