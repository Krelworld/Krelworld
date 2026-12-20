import Phaser from "phaser";
import type { Controls } from "../combat/Controls";
import { fpSound, fpSoundsWarm } from "./fpSounds";
import { hasSword, swordOut } from "../systems/sword";

/**
 * KRELCALIBUR in first person (from above it's combat/Sword.ts). Once you've pulled it out of its stone in Krelford,
 * 1 draws it and puts it away (it's in the weapon swap too). Tap fire to swing: a slash to the left, a backhand to
 * the right, then a chop straight down, each flowing into the next. Hold fire to charge and let go to spin right
 * round, through everything near you. A swing takes off whatever it meets (see FpBodies.slash), knocks enemy shots
 * out of the air, and the blade gets bloodier as it goes.
 *
 * Nothing in here uses Math.random.
 */

const SW = 960;
const SH = 540;
const FILE = "art/fp/vm_sword.png";
const TEX = "fp_vm_sword";
/** Drawn this many times its size. */
const Z = 2.3;
/** Where the hand holds it, the blade's tip and where the blade meets the guard (fractions of the picture). */
const GRIP: [number, number] = [0.47, 0.83];
const TIP: [number, number] = [0.47, 0.04];
const ROOT: [number, number] = [0.47, 0.66];

/** What a swing needs of the room it's in. */
export interface SwordWorld {
  /** The blade goes through everything this near (room units) and this far either side of dead ahead (radians): how many it met. */
  strike(reach: number, arc: number, side: number, dmg: number): number;
  /** Enemy shots the blade is in the way of are knocked out of the air: how many. */
  parry(reach: number, arc: number): number;
}

interface Pose {
  x: number;
  y: number;
  rot: number;
  /** The blade's length as you see it (1 = side on; less as it points away from you). */
  len: number;
}
interface Swing {
  /** 0 a slash to the left, 1 a backhand to the right, 2 a chop down. */
  kind: number;
  t: number;
  hit: boolean;
  from: Pose;
}
interface Drop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
}

const REST: Pose = { x: 742, y: 596, rot: -0.36, len: 1 };
/** Each swing: how long it takes (ms), where it's drawn back to, where the cut ends, when it lands (0..1), what it does. */
const SWINGS = [
  { ms: 330, wind: { x: 905, y: 468, rot: 0.8, len: 0.9 }, end: { x: 300, y: 528, rot: -1.9, len: 1.05 }, at: 0.38, side: -1, dmg: 26, reach: 118, arc: 0.72 },
  { ms: 330, wind: { x: 236, y: 512, rot: -1.95, len: 0.95 }, end: { x: 940, y: 505, rot: 1.05, len: 1.05 }, at: 0.38, side: 1, dmg: 26, reach: 118, arc: 0.72 },
  { ms: 430, wind: { x: 640, y: 452, rot: -0.1, len: 1.15 }, end: { x: 612, y: 650, rot: -0.2, len: 0.3 }, at: 0.5, side: 0, dmg: 42, reach: 128, arc: 0.34 },
];
const WIND = 0.24;
const CUT = 0.6;
/** Hold fire this long and it's a spin when you let go; how long the spin takes; held back like this while it charges. */
const CHARGE_MS = 650;
const SPIN_MS = 560;
const SPIN = { reach: 150, dmg: 48 };
const COILED: Pose = { x: 880, y: 566, rot: 1.05, len: 0.85 };
const WHIRL: Pose = { x: 650, y: 486, rot: -1.74, len: 1.08 };

/** Kept for the session, from room to room. */
const kept = { bloody: 0, hint: 0 };

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const mix = (a: Pose, b: Pose, k: number): Pose => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), rot: lerp(a.rot, b.rot, k), len: lerp(a.len, b.len, k) });

export class FpSword {
  /** 1 the moment a swing starts, easing to 0 (the sight opens with it). */
  kick = 0;
  /** How far to turn you round this frame (radians): the spin takes the whole view with it. */
  turn = 0;
  private sc: Phaser.Scene;
  private asked = false;
  private wasOut = false;
  private charge = 0;
  private spin: { t: number; hit: boolean } | null = null;
  private up = 0;
  private swing: Swing | null = null;
  private next = 0;
  private queued = false;
  private lastSwing = -1e9;
  private wasHeld = false;
  private stop = 0;
  private shake = 0;
  private sway = 0;
  private since = 0;
  private toggledAt = -1e9;
  private pose: Pose = { ...REST };
  private trail: Array<{ tx: number; ty: number; bx: number; by: number; age: number }> = [];
  private drops: Drop[] = [];
  private skin: HTMLCanvasElement | null = null;
  private skinLevel = -1;
  private dry = 0;
  private seed = 0x2f6b1c9d;

  constructor(sc: Phaser.Scene) {
    this.sc = sc;
    this.wasOut = swordOut();
    this.up = this.wasOut ? 1 : 0;
    if (this.wasOut) {
      fpSoundsWarm();
      this.tex();
    }
  }

  destroy() {
    /* nothing of its own to tidy */
  }

  get drawn(): boolean {
    return swordOut();
  }

  private rnd(): number {
    let t = (this.seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  private tex(): HTMLImageElement | null {
    const sc = this.sc;
    if (!sc.textures.exists(TEX)) {
      // fetched the first time it's needed in first person, never otherwise
      if (!this.asked) {
        this.asked = true;
        sc.load.image(TEX, FILE);
        sc.load.start();
      }
      return null;
    }
    const src = sc.textures.get(TEX).getSourceImage() as HTMLImageElement;
    return src && src.width ? src : null;
  }

  /** It's just been drawn or put away (the 2D game's 1 key, or the weapon swap). */
  private changed(out: boolean) {
    this.toggledAt = this.since;
    this.swing = null;
    this.spin = null;
    this.charge = 0;
    this.queued = false;
    if (out) {
      fpSoundsWarm();
      fpSound("fp_draw", 0.8);
      this.tex();
    } else fpSound("swing", 0.5, 0.8);
  }

  /** The view jolts when the blade lands (small-picture pixels). */
  view(): number {
    return this.shake * 3;
  }

  /** Where the sword is at this point of a swing. */
  private at(sw: Swing, t: number): Pose {
    const d = SWINGS[sw.kind];
    if (t < WIND) {
      const k = t / WIND;
      return mix(sw.from, d.wind, 1 - (1 - k) * (1 - k));
    }
    if (t < CUT) {
      const k = (t - WIND) / (CUT - WIND);
      // (it's quickest through the middle)
      return mix(d.wind, d.end, k * k * (3 - 2 * k));
    }
    const k = (t - CUT) / (1 - CUT);
    return mix(d.end, REST, k * k * (3 - 2 * k));
  }

  /** A point of the picture on the screen for this pose. */
  private spot(p: Pose, f: [number, number], W: number, H: number): [number, number] {
    const lx = (f[0] - GRIP[0]) * W;
    const ly = (f[1] - GRIP[1]) * H * p.len;
    const c = Math.cos(p.rot);
    const s = Math.sin(p.rot);
    return [p.x + lx * c - ly * s, p.y + lx * s + ly * c];
  }

  step(dt: number, c: Controls | null, moved: number, world: SwordWorld, busy: boolean) {
    this.since += dt;
    this.turn = 0;
    const s = dt / 1000;
    const out = swordOut();
    if (out !== this.wasOut) this.changed(out);
    this.wasOut = out;
    if (c?.fp) c.fp.blade = out;
    this.kick = Math.max(0, this.kick - dt / 170);
    this.shake = Math.max(0, this.shake - dt / 110);
    this.up = Phaser.Math.Clamp(this.up + (out ? dt : -dt) / 210, 0, 1);
    if (moved > 0.4 && moved < 40) this.sway += moved * 0.045;
    // the blade dries, slowly
    if (kept.bloody > 0) {
      this.dry += dt;
      if (this.dry > 26000) {
        this.dry = 0;
        kept.bloody = Math.max(0, kept.bloody - 1);
      }
    }
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].age += dt;
      if (this.trail[i].age > 150) this.trail.splice(i, 1);
    }
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const q = this.drops[i];
      q.x += q.vx * s;
      q.y += q.vy * s;
      q.vy += 1700 * s;
      q.life -= dt;
      if (q.life <= 0 || q.y > SH + 12) this.drops.splice(i, 1);
    }
    if (!out || busy) {
      this.swing = null;
      this.spin = null;
      this.charge = 0;
      this.wasHeld = false;
      return;
    }
    const held = !!c?.attackRaw();
    const pressed = held && !this.wasHeld;
    const letGo = !held && this.wasHeld;
    this.wasHeld = held;
    const img = this.tex();
    const W = (img ? img.width : 128) * Z;
    const H = (img ? img.height : 256) * Z;
    if (this.spin) {
      // right round: the view goes with it, and it goes through everything near
      const sp = this.spin;
      const ease = (k: number) => k * k * (3 - 2 * k);
      const t0 = sp.t;
      sp.t = Math.min(1, sp.t + dt / SPIN_MS);
      this.turn = (ease(sp.t) - ease(t0)) * Math.PI * 2;
      if (!sp.hit && sp.t >= 0.22) {
        sp.hit = true;
        const n = world.strike(SPIN.reach, 7, 1, SPIN.dmg);
        if (world.parry(SPIN.reach, 7)) fpSound("fp_clang", 0.9, undefined, 50);
        if (n) {
          fpSound("fp_cleave", 1, undefined, 60);
          this.shake = 1.6;
          kept.bloody = 4;
          this.dry = 0;
          for (let i = 0; i < 26; i++) this.drops.push({ x: this.rnd() * SW, y: 300 + this.rnd() * 160, vx: -500 - this.rnd() * 700, vy: -200 - this.rnd() * 300, r: 2 + this.rnd() * 5, life: 500 + this.rnd() * 400 });
        }
      }
      if (sp.t >= 1) this.spin = null;
      return;
    }
    if (!this.swing) {
      if (pressed && this.up >= 0.9) {
        // (leave it a moment and the next swing is the first one again)
        if (this.since - this.lastSwing > 750) this.next = 0;
        this.charge = 0;
        this.begin(this.next);
      } else if (held) {
        const was = this.charge;
        this.charge += dt;
        if (was < CHARGE_MS && this.charge >= CHARGE_MS) fpSound("crit", 0.5, 1.4);
      } else {
        if (letGo && this.charge >= CHARGE_MS) {
          this.spin = { t: 0, hit: false };
          this.kick = 1;
          this.lastSwing = this.since;
          fpSound("fp_slash", 1, 0.7);
          fpSound("swing", 0.8, 0.7);
        }
        this.charge = 0;
      }
    } else if (pressed) this.queued = true;
    const sw = this.swing;
    if (!sw) return;
    if (this.stop > 0) {
      // (the blade catches for an instant as it goes through something)
      this.stop -= dt;
      return;
    }
    const d = SWINGS[sw.kind];
    const t0 = sw.t;
    sw.t = Math.min(1, sw.t + dt / d.ms);
    // the streak the blade leaves, a few points a frame so it's a curve however slow the frame
    if (sw.t > WIND && t0 < CUT) {
      const a = Math.max(t0, WIND);
      const b = Math.min(sw.t, CUT);
      const n = Math.max(1, Math.ceil((b - a) / 0.03));
      for (let i = 1; i <= n; i++) {
        const p = this.at(sw, a + ((b - a) * i) / n);
        const tip = this.spot(p, TIP, W, H);
        const root = this.spot(p, ROOT, W, H);
        this.trail.push({ tx: tip[0], ty: tip[1], bx: root[0], by: root[1], age: 0 });
      }
      if (this.trail.length > 48) this.trail.splice(0, this.trail.length - 48);
    }
    if (!sw.hit && sw.t >= d.at) {
      sw.hit = true;
      const n = world.strike(d.reach, d.arc, d.side, d.dmg);
      const turned = world.parry(d.reach + 10, d.arc + 0.2);
      if (turned) fpSound("fp_clang", 0.9, undefined, 50);
      if (n) {
        fpSound("fp_slice", 1, undefined, 40);
        this.stop = sw.kind === 2 ? 70 : 46;
        this.shake = sw.kind === 2 ? 1.5 : 1;
        kept.bloody = Math.min(4, kept.bloody + (n > 1 || sw.kind === 2 ? 2 : 1));
        this.dry = 0;
        // what's on the blade comes off it the way it's going
        const p = this.at(sw, sw.t);
        for (let i = 0; i < 9 + n * 4; i++) {
          const f = this.rnd();
          const at = this.spot(p, [ROOT[0], lerp(ROOT[1], TIP[1], f)], W, H);
          this.drops.push({ x: at[0], y: at[1], vx: d.side * (260 + this.rnd() * 620) + (this.rnd() - 0.5) * 240, vy: -160 - this.rnd() * 420 + (d.side === 0 ? 300 : 0), r: 2 + this.rnd() * 4.5, life: 500 + this.rnd() * 400 });
        }
      }
    }
    if (sw.t >= 1 || (this.queued && sw.t >= CUT + 0.08)) {
      const again = this.queued;
      this.swing = null;
      this.queued = false;
      if (again) this.begin(this.next);
    }
  }

  private begin(kind: number) {
    this.swing = { kind, t: 0, hit: false, from: { ...this.pose } };
    this.next = (kind + 1) % SWINGS.length;
    this.lastSwing = this.since;
    this.kick = 1;
    fpSound("fp_slash", kind === 2 ? 1 : 0.85, kind === 2 ? 0.8 : kind === 1 ? 1.08 : 1);
  }

  /** The picture with the blood that's on it now. */
  private dressed(img: HTMLImageElement): HTMLCanvasElement | HTMLImageElement {
    const lv = kept.bloody;
    if (lv <= 0) return img;
    if (this.skin && this.skinLevel === lv) return this.skin;
    const c = this.skin ?? document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext("2d");
    if (!g) return img;
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0);
    // only where there's blade: streaks from the edge in, runs down towards the guard
    g.globalCompositeOperation = "source-atop";
    let sd = 0x9e3779b1;
    const r = () => {
      sd = Math.imul(sd ^ (sd >>> 15), 0x2c1b3c6d) + 0x1b873593;
      return ((sd ^ (sd >>> 13)) >>> 0) / 4294967296;
    };
    const top = TIP[1] * img.height;
    const bottom = ROOT[1] * img.height - 2;
    const cx = TIP[0] * img.width;
    for (let i = 0; i < 9 * lv; i++) {
      const y = lerp(top, bottom, r() * r());
      const x = cx + (r() - 0.5) * 34;
      const w = 2 + r() * 7;
      const h = 3 + r() * (10 + lv * 7);
      g.fillStyle = i % 3 === 0 ? "rgba(90,6,10,0.9)" : i % 3 === 1 ? "rgba(170,14,20,0.88)" : "rgba(214,32,36,0.8)";
      g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
      g.fillRect(Math.round(x + w / 2), Math.round(y + h), 1, Math.round(2 + r() * 9));
    }
    g.globalCompositeOperation = "source-over";
    // (the hand and the hilt are below the guard: back as they were)
    g.clearRect(0, Math.round(bottom), c.width, c.height);
    g.drawImage(img, 0, Math.round(bottom), img.width, img.height - Math.round(bottom), 0, Math.round(bottom), img.width, img.height - Math.round(bottom));
    this.skin = c;
    this.skinLevel = lv;
    return c;
  }

  draw(g: CanvasRenderingContext2D) {
    // the words: which key, for a while after first person opens and after each change
    const showFor = !hasSword() ? 0 : this.since < 8000 && kept.hint < 16000 ? 1 : this.since - this.toggledAt < 3200 ? 1 : 0;
    if (showFor) {
      kept.hint += 16;
      g.font = "bold 13px monospace";
      g.textAlign = "left";
      const text = swordOut() ? "1 puts KRELCALIBUR away  ·  tap fire to swing  ·  hold and let go to spin" : "1 draws KRELCALIBUR";
      g.fillStyle = "rgba(0,0,0,0.55)";
      g.fillRect(14, SH - 128, g.measureText(text).width + 16, 22);
      g.fillStyle = "#fde68a";
      g.fillText(text, 22, SH - 112);
    }
    if (this.up <= 0) return;
    const img = this.tex();
    if (!img) return;
    const W = img.width * Z;
    const H = img.height * Z;
    let p: Pose;
    const ck = Phaser.Math.Clamp((this.charge - 160) / (CHARGE_MS - 160), 0, 1);
    if (this.spin) {
      const k = Math.min(1, this.spin.t / 0.16);
      const back = Math.max(0, (this.spin.t - 0.8) / 0.2);
      p = mix(mix(COILED, WHIRL, k), REST, back * back);
    } else if (this.swing) p = this.at(this.swing, this.swing.t);
    else if (ck > 0) {
      // coiled back, shaking harder the longer you hold it
      p = mix(REST, COILED, 1 - (1 - ck) * (1 - ck));
      p.x += Math.sin(this.since / 23) * 3 * ck;
      p.y += Math.cos(this.since / 19) * 3 * ck;
    } else {
      p = { ...REST };
      p.x += Math.cos(this.sway * 0.5) * 10;
      p.y += Math.abs(Math.sin(this.sway * 0.5)) * 10 + Math.sin(this.since / 900) * 3;
      p.rot += Math.sin(this.since / 1300) * 0.012;
    }
    // coming up from below, or going back down
    const down = 1 - this.up;
    p.y += down * down * 470;
    p.rot += down * 0.7;
    this.pose = p;
    g.imageSmoothingEnabled = false;
    // the streak
    if (this.trail.length > 1) {
      g.save();
      g.globalCompositeOperation = "lighter";
      const wet = kept.bloody > 0;
      for (let i = 1; i < this.trail.length; i++) {
        const a = this.trail[i - 1];
        const b = this.trail[i];
        if (b.age > a.age) continue;
        const k = 1 - b.age / 150;
        g.fillStyle = wet ? `rgba(255,${Math.round(150 + 80 * k)},${Math.round(150 + 80 * k)},${(0.34 * k).toFixed(3)})` : `rgba(215,240,255,${(0.34 * k).toFixed(3)})`;
        g.beginPath();
        g.moveTo(a.tx, a.ty);
        g.lineTo(b.tx, b.ty);
        g.lineTo(lerp(b.tx, b.bx, 0.62), lerp(b.ty, b.by, 0.62));
        g.lineTo(lerp(a.tx, a.bx, 0.62), lerp(a.ty, a.by, 0.62));
        g.closePath();
        g.fill();
        g.strokeStyle = `rgba(255,255,255,${(0.75 * k).toFixed(3)})`;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(a.tx, a.ty);
        g.lineTo(b.tx, b.ty);
        g.stroke();
      }
      g.restore();
    }
    if (this.spin) {
      // the whole room going past: streaks right across
      const a = Math.sin(Math.PI * this.spin.t);
      g.save();
      g.globalCompositeOperation = "lighter";
      for (let i = 0; i < 7; i++) {
        const y = 250 + i * 34 + Math.sin(this.since / 40 + i * 2.1) * 10;
        g.fillStyle = kept.bloody > 0 && i % 2 ? `rgba(255,150,150,${(0.14 * a).toFixed(3)})` : `rgba(215,240,255,${(0.16 * a).toFixed(3)})`;
        g.fillRect(0, y, SW, 5 + (i % 3) * 5);
      }
      g.restore();
    }
    const pic = this.dressed(img);
    g.save();
    g.translate(Math.round(p.x), Math.round(p.y));
    g.rotate(p.rot);
    g.scale(1, p.len);
    g.drawImage(pic, Math.round(-GRIP[0] * W), Math.round(-GRIP[1] * H), Math.round(W), Math.round(H));
    if (ck > 0 && !this.spin && !this.swing) {
      // charging: the blade lights up, gold when it's ready
      g.globalCompositeOperation = "lighter";
      g.globalAlpha = (ck >= 1 ? 0.55 + 0.2 * Math.sin(this.since / 50) : 0.4 * ck);
      g.drawImage(pic, 0, 0, img.width, Math.round(ROOT[1] * img.height), Math.round(-GRIP[0] * W), Math.round(-GRIP[1] * H), Math.round(W), Math.round(ROOT[1] * H));
      g.globalAlpha = 1;
      g.globalCompositeOperation = "source-over";
    }
    g.restore();
    // what's flying off the blade
    for (const q of this.drops) {
      g.fillStyle = "#3f0508";
      g.fillRect(Math.round(q.x - q.r - 1), Math.round(q.y - q.r - 1), Math.round(q.r * 2 + 2), Math.round(q.r * 2 + 2));
      g.fillStyle = "#b3121a";
      g.fillRect(Math.round(q.x - q.r), Math.round(q.y - q.r), Math.round(q.r * 2), Math.round(q.r * 2));
    }
  }
}
