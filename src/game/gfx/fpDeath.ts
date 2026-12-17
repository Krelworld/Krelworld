import type Phaser from "phaser";
import { G } from "../G";

/**
 * Dying, seen from your own eyes. The 2D room plays its collapse underneath as it always has (its sounds are what you
 * hear, its timing is what this keeps to); this is what the first-person picture does for those two seconds. Gore on:
 * the hit, the red, you go over sideways and land with your cheek on the floor, blood runs down the lens, a pool
 * spreads from the floor side and your eyes close. Gore off: a knockout. You spin, see stars, flop, a puff of dust.
 * It only ever touches the first-person picture.
 */
const SW = 960;
const SH = 540;
const LIE = 1.47; // how far over you end up (radians)

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export class FpDeath {
  private at = -1;
  private gore = true;
  private land = 1000;
  private dir = 1;
  private tmp: HTMLCanvasElement | null = null;
  private blots: Array<{ x: number; y: number; r: number; at: number; run: number; lobes: Array<[number, number, number]> }> = [];
  /** The game's own blood burst (the one the 2D death throws at the screen), played on the lens. */
  private burst: { pic: CanvasImageSource; w: number; h: number; n: number } | null = null;
  private bursts: Array<{ x: number; y: number; k: number; at: number; flip: boolean }> = [];
  private said: { text: string; color: string; size: number; at: number; hold: number } | null = null;

  get active() {
    return this.at >= 0;
  }

  /** `land`: how long after `now` the body hits the floor (the 2D collapse decides). */
  begin(sc: Phaser.Scene, gore: boolean, land: number) {
    if (this.at >= 0) return;
    const now = sc.time.now;
    this.at = now;
    this.gore = gore;
    this.land = Math.max(500, land);
    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.blots = [];
    if (gore) {
      for (let i = 0; i < 6; i++) {
        const r = 13 + Math.random() * 20;
        const lobes: Array<[number, number, number]> = [[0, 0, r]];
        for (let j = 0; j < 4; j++) {
          const a = Math.random() * Math.PI * 2;
          lobes.push([Math.cos(a) * r * (0.7 + Math.random() * 0.7), Math.sin(a) * r * (0.6 + Math.random() * 0.6), r * (0.3 + Math.random() * 0.4)]);
        }
        this.blots.push({ x: 70 + Math.random() * (SW - 140), y: 40 + Math.random() * (SH - 140), r, at: 230 + i * 80 + Math.random() * 60, run: 0.5 + Math.random(), lobes });
      }
      this.bursts = [];
      if (sc.textures.exists("vfx_blood")) {
        const tex = sc.textures.get("vfx_blood");
        const pic = tex.getSourceImage() as HTMLImageElement;
        const h = pic.height;
        const n = Math.max(1, tex.frameTotal - 1);
        this.burst = { pic, w: pic.width / n, h, n };
        for (let i = 0; i < 5; i++) this.bursts.push({ x: 110 + Math.random() * (SW - 220), y: 90 + Math.random() * (SH - 220), k: 3.2 + Math.random() * 2.4, at: 200 + i * 75, flip: Math.random() < 0.5 });
      }
    }
  }

  /** The big words the 2D death slams up, said here too (they're drawn under this picture otherwise). */
  say(now: number, text: string, color: string, size: number, hold: number) {
    if (this.at < 0) return;
    this.said = { text, color, size, at: now, hold };
  }

  /** How far the hand has dropped out of the picture. */
  hand(now: number) {
    const t = now - this.at;
    return t <= 0 ? 0 : Math.min(520, (t / 330) * (t / 330) * 420);
  }

  /** How far over the picture is tipped at this moment. */
  private roll(t: number) {
    const fallFrom = this.gore ? 200 : 860;
    let a = 0;
    if (this.gore) {
      // the blow rocks you first
      if (t < 200) return this.dir * 0.075 * Math.sin((t / 200) * Math.PI);
    } else if (t < fallFrom) {
      // seeing stars: right round, twice, slowing
      const u = clamp01((t - 160) / (fallFrom - 160));
      return this.dir * Math.PI * 4 * (1 - Math.pow(1 - u, 3));
    }
    const u = clamp01((t - fallFrom) / Math.max(1, this.land - fallFrom));
    a = LIE * u * u;
    if (t > this.land) {
      const v = t - this.land;
      a = LIE + 0.11 * Math.exp(-v / 150) * Math.cos(v / 55);
    }
    return this.dir * a;
  }

  /** Tip the finished picture over (and bring the floor up to your face). */
  warp(g: CanvasRenderingContext2D, pic: HTMLCanvasElement, now: number) {
    const t = now - this.at;
    if (t < 0) return;
    if (!this.tmp) {
      this.tmp = document.createElement("canvas");
      this.tmp.width = SW;
      this.tmp.height = SH;
    }
    const x = this.tmp.getContext("2d")!;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalAlpha = 1;
    x.globalCompositeOperation = "copy";
    x.drawImage(pic, 0, 0);
    const a = this.roll(t);
    const c = Math.abs(Math.cos(a));
    const s = Math.abs(Math.sin(a));
    const fallFrom = this.gore ? 200 : 860;
    const e = clamp01((t - fallFrom) / Math.max(1, this.land - fallFrom));
    // the floor comes up: the picture slides towards the side the floor's gone to, and you're closer to it
    const near = e * e;
    const ox = this.dir * near * 150;
    let oy = 0;
    let zoom = 1;
    if (this.gore && t < 200) zoom += 0.06 * Math.sin((t / 200) * Math.PI);
    if (t > this.land) {
      const v = t - this.land;
      oy = 16 * Math.exp(-v / 110) * Math.sin(v / 24);
    }
    // big enough that no corner shows however it's turned or slid
    const cover = Math.max((SW * c + SH * s + Math.abs(ox) * 2) / SW, (SW * s + SH * c + 40) / SH);
    const k = cover * zoom * (1 + near * 0.12) * 1.01;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
    g.fillStyle = "#000";
    g.fillRect(0, 0, SW, SH);
    g.imageSmoothingEnabled = false;
    g.translate(SW / 2 + ox, SH / 2 + oy);
    g.rotate(a);
    g.scale(k, k);
    g.drawImage(this.tmp, -SW / 2, -SH / 2);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  /** What's on top of the tipped picture: blood (or stars and dust), your eyelids, the words. */
  over(g: CanvasRenderingContext2D, now: number) {
    const t = now - this.at;
    if (t < 0) return;
    const calm = !!G.meta?.settings?.calmFlash;
    const a = this.roll(t);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "source-over";
    const v = t - this.land;
    if (this.gore) {
      // the hit
      if (t < 300) {
        g.globalAlpha = (1 - t / 300) * (calm ? 0.12 : 0.55);
        g.fillStyle = "#ff0000";
        g.fillRect(0, 0, SW, SH);
      }
      // red closing in from the edges, for good
      const edge = clamp01(t / 900) * 0.6;
      const rg = g.createRadialGradient(SW / 2, SH / 2, 150, SW / 2, SH / 2, 560);
      rg.addColorStop(0, "rgba(120,0,0,0)");
      rg.addColorStop(1, `rgba(120,0,0,${edge.toFixed(3)})`);
      g.globalAlpha = 1;
      g.fillStyle = rg;
      g.fillRect(0, 0, SW, SH);
      // blood on the lens: each lands, then runs the way down is (which turns as you go over)
      const gx = -Math.sin(a);
      const gy = Math.cos(a);
      for (const b of this.blots) {
        const age = t - b.at;
        if (age < 0) continue;
        const grow = 0.45 + 0.55 * Math.min(1, age / 110);
        const run = Math.min(150, age * 0.07 * b.run);
        g.globalAlpha = 0.72;
        g.fillStyle = "#76040a";
        g.beginPath();
        for (const [dx, dy, r] of b.lobes) {
          g.moveTo(b.x + dx * grow + r * grow, b.y + dy * grow);
          g.arc(b.x + dx * grow, b.y + dy * grow, r * grow, 0, Math.PI * 2);
        }
        g.fill();
        g.lineCap = "round";
        g.strokeStyle = "#76040a";
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(b.x, b.y);
        g.lineTo(b.x + gx * (b.r + run), b.y + gy * (b.r + run));
        const l = b.lobes[1];
        g.moveTo(b.x + l[0], b.y + l[1]);
        g.lineTo(b.x + l[0] + gx * run * 0.6, b.y + l[1] + gy * run * 0.6);
        g.stroke();
        g.globalAlpha = 0.25;
        g.fillStyle = "#ff5a5a";
        g.beginPath();
        g.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.22 * grow, 0, Math.PI * 2);
        g.fill();
      }
      // ...and the bursts themselves, as the 2D death throws them at the screen
      const bu = this.burst;
      if (bu) {
        g.imageSmoothingEnabled = false;
        g.globalAlpha = 1;
        for (const b of this.bursts) {
          const f = Math.floor(((t - b.at) / 1000) * 13);
          if (f < 0 || f >= bu.n) continue;
          const w = bu.w * b.k;
          const h = bu.h * b.k;
          if (b.flip) {
            g.setTransform(-1, 0, 0, 1, b.x * 2, 0);
            g.drawImage(bu.pic, f * bu.w, 0, bu.w, bu.h, b.x - w / 2, b.y - h * 0.68, w, h);
            g.setTransform(1, 0, 0, 1, 0, 0);
          } else g.drawImage(bu.pic, f * bu.w, 0, bu.w, bu.h, b.x - w / 2, b.y - h * 0.68, w, h);
        }
      }
      // on the floor: the pool spreads across from the side the floor's on
      if (v > 120) {
        const w = Math.min(0.4, ((v - 120) / 1500) * 0.4) * SW;
        g.globalAlpha = 0.86;
        g.fillStyle = "#6b0810";
        g.beginPath();
        const x0 = this.dir > 0 ? 0 : SW;
        g.moveTo(x0, -10);
        for (let y = -10; y <= SH + 10; y += 30) {
          const wob = Math.sin(y * 0.021 + 1.3) * 26 + Math.sin(y * 0.057) * 11;
          g.lineTo(x0 + this.dir * Math.max(0, w + wob * Math.min(1, w / 60)), y);
        }
        g.lineTo(x0, SH + 10);
        g.closePath();
        g.fill();
      }
    } else {
      // BONK
      if (t < 240) {
        g.globalAlpha = (1 - t / 240) * (calm ? 0.13 : 0.6);
        g.fillStyle = "#fff";
        g.fillRect(0, 0, SW, SH);
      }
      // stars, going round your head
      if (t > 160) {
        const n = 6;
        for (let i = 0; i < n; i++) {
          const ph = t / 260 + (i / n) * Math.PI * 2;
          const sx = SW / 2 + Math.cos(ph) * 250;
          const sy = 150 + Math.sin(ph) * 46;
          const big = 13 + 7 * Math.sin(ph);
          g.globalAlpha = 0.6 + 0.4 * Math.sin(ph);
          star(g, sx, sy, big, "#fde047");
        }
      }
      // the puff as you land
      if (v > 0 && v < 700) {
        const u = v / 700;
        const x0 = this.dir > 0 ? 0 : SW;
        for (let i = 0; i < 7; i++) {
          g.globalAlpha = (1 - u) * 0.5;
          g.fillStyle = i % 2 ? "#cbd5e1" : "#94a3b8";
          g.beginPath();
          g.arc(x0 + this.dir * (40 + u * 150 + (i % 3) * 38), 60 + i * 70 + Math.sin(i * 2.1) * 20, 50 + u * 90, 0, Math.PI * 2);
          g.fill();
        }
      }
    }
    // your eyes: a blink once you're down, then they close
    let lid = 0;
    if (v > 200) {
      const w = v - 200;
      if (w < 260) lid = (w / 260) * 0.8;
      else if (w < 520) lid = 0.8 - ((w - 260) / 260) * 0.55;
      else lid = 0.25 + clamp01((w - 520) / 700) * 0.7;
      if (!this.gore) lid *= 0.8;
    }
    if (lid > 0) {
      const h = lid * (SH / 2);
      g.globalAlpha = 1;
      const top = g.createLinearGradient(0, 0, 0, h + 26);
      top.addColorStop(0, "#000");
      top.addColorStop(h / (h + 26), "#000");
      top.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = top;
      g.fillRect(0, 0, SW, h + 26);
      const bot = g.createLinearGradient(0, SH, 0, SH - h - 26);
      bot.addColorStop(0, "#000");
      bot.addColorStop(h / (h + 26), "#000");
      bot.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = bot;
      g.fillRect(0, SH - h - 26, SW, h + 26);
    }
    // the words
    const s = this.said;
    if (s) {
      const age = now - s.at;
      const out = age - 160 - s.hold;
      if (age >= 0 && out < 450) {
        const k = age < 160 ? 3 - 2 * (age / 160) : 1;
        g.globalAlpha = age < 160 ? age / 160 : out > 0 ? 1 - out / 450 : 1;
        g.font = `${Math.round(s.size * k)}px Impact, sans-serif`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.lineJoin = "round";
        g.lineWidth = Math.max(4, Math.round((s.size * k) / 6));
        g.strokeStyle = "#000";
        const y = 190 - (out > 0 ? (out / 450) * 20 : 0);
        g.strokeText(s.text, SW / 2, y);
        g.fillStyle = s.color;
        g.fillText(s.text, SW / 2, y);
        g.textBaseline = "alphabetic";
      }
    }
    g.globalAlpha = 1;
  }
}

function star(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  g.fillStyle = color;
  g.strokeStyle = "#000";
  g.lineWidth = 2;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const q = i % 2 ? r * 0.45 : r;
    if (i) g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    else g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
  g.fill();
  g.stroke();
}
