import Phaser from "phaser";
import { fpSound } from "./fpSounds";
import { G } from "../G";
import type { Controls } from "../combat/Controls";

/**
 * First person: the lad's hand and whatever he's holding, at the bottom of the screen, seen from behind the gun: it
 * points straight away from you, its muzzle under the crosshair. It sways as you walk; when
 * you fire it kicks back toward you on a spring, flashes at the muzzle (and lights the room for a moment), throws a
 * shell casing and leaves a curl of smoke. It knows you fired by seeing your shot appear in the 2D room.
 *
 * Nothing in here uses Math.random.
 */

const SW = 960;
const SH = 540;

/** How a gun goes off: a bang (flash, shell, smoke), gas (the Fart Blaster's green puff), a beam, a flame, or a saw (it just shakes). */
type Fire = "bang" | "gas" | "beam" | "flame" | "saw";

interface Vm {
  file: string;
  /** drawn this many times its size */
  z: number;
  /** the muzzle, as a fraction of the picture */
  mx: number;
  my: number;
  fire: Fire;
  /** how hard it kicks (1 = a pistol) */
  kick: number;
  /** this much of the bottom of the picture (its own pixels) stays below the screen: where the sleeve is cut off */
  sink: number;
  /** nudge its resting place (pixels) */
  dx?: number;
  dy?: number;
  /** the colour of its flash, if it isn't gunpowder (r,g,b) */
  glow?: [number, number, number];
  /** no shell casing (rockets, beams) */
  caseless?: boolean;
}

/** Gun id (the Fart Blaster is "blaster") -> its picture. A gun without one borrows `like`. */
const VMS: Record<string, Vm> = {
  blaster: { file: "art/fp/vm_blaster.png", z: 2.3, mx: 0.368, my: 0.025, sink: 22, fire: "gas", kick: 0.8 },
  pistol: { file: "art/fp/vm_pistol.png", z: 2.3, mx: 0.243, my: 0.025, sink: 25, fire: "bang", kick: 1 },
  smg: { file: "art/fp/vm_smg.png", z: 2.3, mx: 0.718, my: 0.027, sink: 19, fire: "bang", kick: 0.5 },
  shotgun: { file: "art/fp/vm_shotgun.png", z: 2.3, mx: 0.738, my: 0.026, sink: 19, fire: "bang", kick: 1.9 },
  rail: { file: "art/fp/vm_rail.png", z: 2.3, mx: 0.302, my: 0.026, sink: 19, fire: "beam", kick: 1.3, glow: [90, 200, 255], caseless: true },
  rocket: { file: "art/fp/vm_rocket.png", z: 2.3, mx: 0.547, my: 0.024, sink: 25, fire: "bang", kick: 2.3, caseless: true },
  gatling: { file: "art/fp/vm_gatling.png", z: 2.3, mx: 0.328, my: 0.025, sink: 20, fire: "bang", kick: 0.45 },
  sniper: { file: "art/fp/vm_sniper.png", z: 2.3, mx: 0.606, my: 0.025, sink: 20, fire: "bang", kick: 1.7, glow: [235, 245, 255], caseless: true },
  flamer: { file: "art/fp/vm_flamer.png", z: 2.3, mx: 0.475, my: 0.025, sink: 22, fire: "flame", kick: 0.25 },
  bfk: { file: "art/fp/vm_bfk.png", z: 2.3, mx: 0.327, my: 0.025, sink: 19, fire: "beam", kick: 2.4, glow: [110, 255, 90], caseless: true },
  chainsaw: { file: "art/fp/vm_chainsaw.png", z: 2.3, mx: 0.31, my: 0.023, sink: 28, fire: "saw", kick: 0.2 },
};
/** The other guns borrow the nearest of those. */
const LIKE: Record<string, string> = {
  boggor_lens: "sniper",
  chem_flamer: "flamer",
  kreddler: "gatling",
  disco: "rocket",
  flush: "pistol",
  slots: "smg",
  roulette: "shotgun",
  chips: "rocket",
  loan: "sniper",
  dice: "pistol",
};

interface Shell {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  life: number;
}
interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  max: number;
  col: string;
}

/**
 * The guns again as sheets rendered from 3D models of them (art/fp/vm3_<gun>.png, listed in art/fp/vm3.json): the
 * gun turned a little each way (7 across, 3 up and down: it lags behind you as you turn and tips as you look up and
 * down), then a reload (10 frames) and a look-it-over (6). A gun without a sheet does the same moves as a flat drawing.
 */
interface Sheet3 {
  fw: number;
  fh: number;
  ox: number;
  oy: number;
  /** Keep the hand-drawn picture when the gun is square on and still. */
  restDrawing?: boolean;
}
let vm3: Record<string, Sheet3> | null = null;
let vm3Asked = false;
/** How many shots before it wants topping up, by how it fires. */
const MAG: Record<string, number> = { shotgun: 6, rocket: 3, sniper: 4, rail: 5, bfk: 2, pistol: 10, blaster: 14, smg: 30, gatling: 60 };
const RELOAD_MS = 780;
const INSPECT_MS = 1700;

export class FpHand {
  /** 1 the moment you fire, easing back to 0. */
  kick = 0;
  /** Shots since the gun was last topped up, and how long since the last one. */
  private shots = 0;
  private quiet = 0;
  /** How far through a reload (or looking the gun over) you are: -1 not doing it. */
  private reload = -1;
  private inspect = -1;
  private looked = 0;
  private clacked = false;
  /** Which way the gun is lagging behind your turn (-1..1) and your look up and down. */
  private lean = 0;
  private nod = 0;
  private yaw0: number | null = null;
  private pitch0 = 0;
  private sc: Phaser.Scene;
  private seen = new WeakSet<object>();
  private asked = new Set<string>();
  private flash = 0;
  private spin = 0;
  private back = 0;
  private backV = 0;
  private shells: Shell[] = [];
  private puffs: Puff[] = [];
  private sway = 0;
  private seed = 0x51ed270b;
  private gun = "";
  private swap = 1;
  private held = 0;

  constructor(sc: Phaser.Scene) {
    this.sc = sc;
  }

  private rnd(): number {
    let t = (this.seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  private vm(): { id: string; vm: Vm } {
    const raw = (G.s?.gun as string | undefined) ?? "blaster";
    const id = VMS[raw] ? raw : LIKE[raw] && VMS[LIKE[raw]] ? LIKE[raw] : "blaster";
    return { id, vm: VMS[id] };
  }

  private tex(id: string, vm: Vm): HTMLImageElement | null {
    const key = `fp_vm_${id}`;
    const sc = this.sc;
    if (!sc.textures.exists(key)) {
      // fetched the first time it's needed in first person, never otherwise
      if (!this.asked.has(key)) {
        this.asked.add(key);
        sc.load.image(key, vm.file);
        sc.load.start();
      }
      return null;
    }
    const src = sc.textures.get(key).getSourceImage() as HTMLImageElement;
    return src && src.width ? src : null;
  }

  /** Did you just fire? (A shot of yours has appeared near you.) */
  watch(shots: Array<{ spr: object; o: { owner?: string } }>, px: number, py: number, c: Controls | null): boolean {
    let fired = false;
    for (const s of shots) {
      if (this.seen.has(s.spr)) continue;
      this.seen.add(s.spr);
      const p = s.spr as { x: number; y: number };
      if (s.o.owner === "enemy" || Math.hypot(p.x - px, p.y - py) > 90) continue;
      fired = true;
    }
    // (guns that don't throw anything: go by the trigger)
    const { vm } = this.vm();
    if (!fired && (vm.fire === "flame" || vm.fire === "saw") && c?.attackHeld()) {
      this.held += 1;
      if (this.held % 5 === 1) fired = true;
    } else if (!c?.attackHeld()) this.held = 0;
    if (fired) this.fire(vm);
    return fired;
  }

  private fire(vm: Vm) {
    this.shots++;
    this.quiet = 0;
    this.reload = -1;
    this.inspect = -1;
    this.kick = 1;
    this.flash = 1;
    this.spin = this.rnd() * Math.PI;
    this.backV += 520 * vm.kick;
    const m = this.muzzle();
    if (vm.fire === "saw") {
      // (no flash: it shakes, and spits a spark or two)
      this.flash = 0;
      this.backV -= 380 * vm.kick;
      this.puff(m.x + (this.rnd() - 0.5) * 30, m.y + this.rnd() * 30, (this.rnd() - 0.5) * 220, -120 - this.rnd() * 80, 2 + this.rnd() * 2, 200, "255,220,120");
    } else if (vm.fire === "bang") {
      if (!vm.caseless && this.shells.length < 24) this.shells.push({ x: m.x + 34, y: m.y + 60, vx: 190 + this.rnd() * 160, vy: -260 - this.rnd() * 140, rot: this.rnd() * 6, vr: 9 + this.rnd() * 12, life: 900 });
      for (let i = 0; i < 3; i++) this.puff(m.x, m.y, (this.rnd() - 0.5) * 40, -30 - this.rnd() * 50, 8 + this.rnd() * 8, 520, "190,190,190");
    } else if (vm.fire === "gas") {
      for (let i = 0; i < 6; i++) this.puff(m.x + (this.rnd() - 0.5) * 20, m.y + (this.rnd() - 0.5) * 20, (this.rnd() - 0.5) * 120, -70 - this.rnd() * 100, 9 + this.rnd() * 13, 420, i % 2 ? "120,210,60" : "70,160,40");
    } else if (vm.fire === "flame") {
      for (let i = 0; i < 3; i++) this.puff(m.x, m.y, (this.rnd() - 0.5) * 90, -70 - this.rnd() * 70, 10 + this.rnd() * 12, 260, i % 2 ? "255,170,40" : "255,90,20");
    }
  }

  private puff(x: number, y: number, vx: number, vy: number, r: number, life: number, col: string) {
    if (this.puffs.length < 40) this.puffs.push({ x, y, vx, vy, r, life, max: life, col });
  }

  /** How bright your gun's flash is right now (0..1): it lights the room. */
  light(): number {
    const { vm } = this.vm();
    return vm.fire === "gas" ? this.flash * 0.25 : this.flash;
  }

  /** The view kicks up a touch with the gun (small-picture pixels). */
  view(): number {
    return this.back * 0.16;
  }

  /** The 3D-rendered sheet for a gun, once it and the list have arrived (asked for the first time a gun is drawn). */
  private sheet3(id: string): { img: HTMLImageElement; s: Sheet3 } | null {
    if (!vm3Asked) {
      vm3Asked = true;
      fetch("art/fp/vm3.json")
        .then((r) => (r.ok ? r.json() : {}))
        .then((j) => (vm3 = j as Record<string, Sheet3>))
        .catch(() => (vm3 = {}));
    }
    const s3 = vm3?.[id];
    if (!s3) return null;
    const key = `fp_vm3_${id}`;
    const sc = this.sc;
    if (!sc.textures.exists(key)) {
      if (!this.asked.has(key)) {
        this.asked.add(key);
        sc.load.image(key, `art/fp/vm3_${id}.png`);
        sc.load.start();
      }
      return null;
    }
    const img = sc.textures.get(key).getSourceImage() as HTMLImageElement;
    return img && img.width ? { img, s: s3 } : null;
  }

  step(dt: number, moved: number, yaw = 0, pitch = 0) {
    const s = dt / 1000;
    // the gun lags behind a turn and catches up; it tips with your look up and down
    if (this.yaw0 === null) this.yaw0 = yaw;
    let dy = yaw - this.yaw0;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    this.yaw0 = yaw;
    const dp = pitch - this.pitch0;
    this.pitch0 = pitch;
    if (dt > 0) {
      const k = Math.min(1, dt / 90);
      this.lean += (Math.max(-1, Math.min(1, (-dy / s) * 0.42)) - this.lean) * k;
      this.nod += (Math.max(-1, Math.min(1, (dp / s) * 0.004)) - this.nod) * k;
    }
    this.quiet += dt;
    const { id: gid, vm: gvm } = this.vm();
    const mag = gvm.fire === "bang" || gvm.fire === "gas" ? MAG[gid] ?? 12 : 0;
    if (this.reload < 0 && mag && this.shots >= mag && this.quiet > 850) {
      // a lull after enough shots: it gets topped up (firing again cuts it short, so it never holds you up)
      this.reload = 0;
      this.inspect = -1;
      this.clacked = false;
    }
    if (this.reload >= 0) {
      this.reload += dt / RELOAD_MS;
      if (!this.clacked && this.reload > 0.42) {
        this.clacked = true;
        fpSound("fp_reload", 0.7, gvm.kick > 1.2 ? 0.85 : 1.1);
      }
      if (this.reload >= 1) {
        this.reload = -1;
        this.shots = 0;
      }
    } else if (this.inspect >= 0) {
      this.inspect += dt / INSPECT_MS;
      if (this.inspect >= 1 || moved > 2) this.inspect = -1;
    } else if (this.quiet > 9000 && moved < 0.4 && this.quiet - this.looked > 9000) {
      // nothing doing for a while: you look the gun over
      this.inspect = 0;
      this.looked = this.quiet;
    }
    if (this.quiet < this.looked) this.looked = 0;
    this.kick = Math.max(0, this.kick - dt / 150);
    this.flash = Math.max(0, this.flash - dt / 70);
    // the gun on a spring: thrown back by the shot, pulled home, settling
    this.backV += (-this.back * 260 - this.backV * 18) * s;
    this.back += this.backV * s;
    if (this.back < 0) {
      this.back = 0;
      this.backV = Math.max(0, this.backV);
    }
    if (moved > 0.4 && moved < 40) this.sway += moved * 0.045;
    const { id } = this.vm();
    if (id !== this.gun) {
      // a different gun: it comes up from below
      this.gun = id;
      this.swap = 1;
    }
    this.swap = Math.max(0, this.swap - dt / 220);
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const q = this.shells[i];
      q.x += q.vx * s;
      q.y += q.vy * s;
      q.vy += 1500 * s;
      q.rot += q.vr * s;
      q.life -= dt;
      if (q.life <= 0 || q.y > SH + 20) this.shells.splice(i, 1);
    }
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const q = this.puffs[i];
      q.x += q.vx * s;
      q.y += q.vy * s;
      q.vx *= 1 - 2.2 * s;
      q.r += 26 * s;
      q.life -= dt;
      if (q.life <= 0) this.puffs.splice(i, 1);
    }
  }

  private rest(): { x: number; y: number; W: number; H: number; vm: Vm; src: HTMLImageElement | null } {
    const { id, vm } = this.vm();
    const src = this.tex(id, vm);
    const W = (src ? src.width : 115) * vm.z;
    const H = (src ? src.height : 121) * vm.z;
    // (the muzzle sits under the crosshair; the cut end of the sleeve stays off the bottom of the screen)
    const x = SW / 2 - W * vm.mx + (vm.dx ?? 0) + Math.cos(this.sway * 0.5) * 9;
    const y = SH - H + vm.sink * vm.z + (vm.dy ?? 0) + Math.abs(Math.sin(this.sway * 0.5)) * 7 + this.swap * this.swap * 260;
    return { x, y, W, H, vm, src };
  }

  private muzzle(): { x: number; y: number } {
    const r = this.rest();
    return { x: r.x + r.W * r.vm.mx, y: r.y + r.H * r.vm.my };
  }

  draw(g: CanvasRenderingContext2D, _bob: number) {
    const r = this.rest();
    const { vm, src, W, H } = r;
    const back = this.back;
    // thrown straight back at you along the barrel: it comes down the screen and looms a little, the muzzle jumping up
    const grow = 1 + back * 0.0019;
    const x = r.x;
    const y = r.y + back * 0.55;
    const tip = Math.sin(this.spin * 2) * back * 0.0007;
    const gx = x + W * vm.mx;
    const gy = y + H;
    // where the muzzle is now
    const mx = gx;
    const my = gy - H * (1 - vm.my) * grow - back * 0.5;
    g.imageSmoothingEnabled = false;
    // smoke and gas behind the gun
    for (const q of this.puffs) {
      g.fillStyle = `rgba(${q.col},${0.5 * (q.life / q.max)})`;
      g.beginPath();
      g.arc(q.x, q.y, q.r, 0, Math.PI * 2);
      g.fill();
    }
    if (this.flash > 0 && vm.fire !== "gas") {
      const f = this.flash;
      const R = (vm.fire === "flame" ? 46 : 62) * (0.55 + 0.45 * f) * (0.8 + 0.3 * vm.kick);
      g.save();
      g.globalCompositeOperation = "lighter";
      const gr = g.createRadialGradient(mx, my, 2, mx, my, R * 1.9);
      const [cr, cg, cb] = vm.glow ?? [255, 150, 40];
      gr.addColorStop(0, `rgba(${Math.min(255, cr + 90)},${Math.min(255, cg + 86)},${Math.min(255, cb + 130)},${0.75 * f})`);
      gr.addColorStop(0.45, `rgba(${cr},${cg},${cb},${0.3 * f})`);
      gr.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      g.fillStyle = gr;
      g.fillRect(mx - R * 2, my - R * 2, R * 4, R * 4);
      // a ragged star: long and short spikes, turned differently every shot
      g.translate(mx, my);
      g.rotate(this.spin);
      for (const [col, k] of [
        [`rgba(${cr},${Math.min(255, cg + 10)},${cb},${0.95 * f})`, 1],
        [`rgba(${Math.min(255, cr + 40)},${Math.min(255, cg + 76)},${Math.min(255, cb + 80)},${f})`, 0.66],
        [`rgba(255,255,240,${f})`, 0.34],
      ] as Array<[string, number]>) {
        g.fillStyle = col;
        g.beginPath();
        const n = 9;
        for (let i = 0; i < n * 2; i++) {
          const a = (i / (n * 2)) * Math.PI * 2;
          const rr = (i % 2 ? 0.3 : i % 6 === 0 ? 1.25 : 0.85) * R * k;
          if (i) g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          else g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        g.closePath();
        g.fill();
      }
      g.restore();
    }
    if (src) {
      // which picture: the gun turned as far as it's lagging, or part-way through a reload or a look-over
      const s3 = this.sheet3(this.gun);
      const re = this.reload >= 0 ? Math.min(0.999, this.reload) : -1;
      const ins = this.inspect >= 0 ? Math.min(0.999, this.inspect) : -1;
      const col = Math.max(0, Math.min(6, Math.round(3 + this.lean * 3)));
      // (it trails your look: glance up and the muzzle is still on its way)
      const row = Math.max(0, Math.min(2, Math.round(1 + this.nod)));
      const still = re < 0 && ins < 0 && col === 3 && row === 1;
      const env = re >= 0 ? Math.sin(Math.PI * re) : 0;
      const roll = ins >= 0 ? Math.sin(Math.PI * 2 * ins) : 0;
      g.save();
      g.translate(gx, gy);
      let img: HTMLImageElement = src;
      let sx = 0;
      let sy = 0;
      let sw = src.width;
      let sh = src.height;
      let dx = Math.round(x - gx);
      let dy = Math.round(y - gy);
      let dw = Math.round(W);
      let dh = Math.round(H);
      if (s3 && !(still && s3.s.restDrawing)) {
        const c = re >= 0 ? (re * 10) | 0 : ins >= 0 ? (ins * 6) | 0 : col;
        const r = re >= 0 ? 3 : ins >= 0 ? 4 : row;
        img = s3.img;
        sx = c * s3.s.fw;
        sy = r * s3.s.fh;
        sw = s3.s.fw;
        sh = s3.s.fh;
        dx = Math.round(x - gx - s3.s.ox * vm.z);
        dy = Math.round(y - gy - s3.s.oy * vm.z);
        dw = Math.round(s3.s.fw * vm.z);
        dh = Math.round(s3.s.fh * vm.z);
        // (the sheet turns the gun; it still dips out of the way to be topped up)
        g.translate(0, env * 12);
        g.rotate(tip);
      } else {
        // a flat drawing: it swings aside and tips for the same moves
        g.translate(-this.lean * 16 - env * 70 + roll * 26, env * 86 + Math.abs(this.nod) * 6);
        g.rotate(tip + this.lean * 0.035 - env * 0.5 + roll * 0.16);
      }
      g.scale(grow, grow);
      g.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
      if (this.flash > 0.25 && vm.fire !== "gas") {
        // the flash lights the gun and the hand too
        g.globalCompositeOperation = "lighter";
        g.globalAlpha = 0.28 * this.flash;
        g.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
      }
      g.restore();
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
    for (const q of this.shells) {
      g.save();
      g.translate(q.x, q.y);
      g.rotate(q.rot);
      g.fillStyle = "#3a2a08";
      g.fillRect(-8, -4, 16, 8);
      g.fillStyle = "#d9a520";
      g.fillRect(-7, -3, 14, 6);
      g.fillStyle = "#fbe08a";
      g.fillRect(-7, -3, 14, 2);
      g.restore();
    }
  }
}
