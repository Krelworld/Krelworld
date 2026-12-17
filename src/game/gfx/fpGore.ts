/**
 * First person: the wet work. Blood that sprays in real arcs when an enemy is hit, chunks that fly and bounce when
 * one dies, splats that stay on the floor and run down the walls, and blood on your face when it happens up close.
 * It watches the enemies' health to know when (the 2D room isn't told anything). Gore off: none of it, bar the
 * hit mark on the crosshair and the red of being hurt.
 *
 * Nothing in here uses Math.random.
 */

export interface Bit {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** size, in room units */
  r: number;
  life: number;
  /** 0 a drop, 1 a chunk of meat, 2 a bit of bone */
  kind: 0 | 1 | 2;
  col: string;
  spin: number;
  vs: number;
}

interface Seen {
  hp: number;
  x: number;
  y: number;
  h: number;
}

interface Victim {
  x: number;
  y: number;
  hp: number;
  dead?: boolean;
  active: boolean;
  displayHeight: number;
}

const DROPS = ["#b00710", "#8e050c", "#c21420", "#6f0308"];

export class FpGore {
  bits: Bit[] = [];
  /** Blood on the floor (how much, per half-size floor cell). */
  floor: Uint8Array;
  /** Blood on the four walls (far, right, near, left), each `wallRows` high. */
  walls: Uint8Array[];
  wallRows: number;
  /** Counts down from 1 after a hit lands. */
  hitMark = 0;
  private w: number;
  private h: number;
  private cw: number;
  private ch: number;
  private wallH: number;
  private seen = new Map<Victim, Seen>();
  private drips: Array<{ wall: number; u: number; row: number; life: number; wait: number }> = [];
  private splats: Array<{ x: number; y: number; life: number; run: number; blobs: Array<[number, number, number]> }> = [];
  private hurt = 0;
  private lastHp = -1;
  private seed = 0x9e3779b9;

  constructor(w: number, h: number, cw: number, ch: number, wallH: number) {
    this.w = w;
    this.h = h;
    this.cw = cw;
    this.ch = ch;
    this.wallH = wallH;
    this.wallRows = Math.max(8, wallH >> 1);
    this.floor = new Uint8Array(cw * ch);
    this.walls = [new Uint8Array(cw * this.wallRows), new Uint8Array(ch * this.wallRows), new Uint8Array(cw * this.wallRows), new Uint8Array(ch * this.wallRows)];
  }

  private rnd(): number {
    let t = (this.seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  step(dt: number, foes: Victim[], px: number, py: number, yaw: number, gore: boolean, hp: number) {
    const s = dt / 1000;
    this.hitMark = Math.max(0, this.hitMark - dt / 160);
    this.hurt = Math.max(0, this.hurt - dt / 520);
    if (this.lastHp >= 0 && hp < this.lastHp - 0.01) {
      this.hurt = 1;
      if (gore && this.lastHp - hp >= 8) this.splat(1, 0.6);
    }
    this.lastHp = hp;
    // who's been hit, who's died
    const here = new Set<Victim>(foes);
    for (const e of foes) {
      if (!e.active) continue;
      const rec = this.seen.get(e);
      if (!rec) {
        this.seen.set(e, { hp: e.hp, x: e.x, y: e.y, h: e.displayHeight });
        continue;
      }
      if (e.hp < rec.hp - 0.01) {
        this.hitMark = 1;
        if (gore) this.spray(e.x, e.y, e.displayHeight, rec.hp - e.hp, px, py);
      }
      rec.hp = e.hp;
      rec.x = e.x;
      rec.y = e.y;
      rec.h = e.displayHeight;
    }
    for (const [e, rec] of this.seen) {
      if (here.has(e) && e.active && !e.dead) continue;
      this.seen.delete(e);
      if (!(e.hp <= 0 || e.dead)) continue;
      this.hitMark = 1;
      if (!gore) continue;
      this.burst(rec.x, rec.y, rec.h, px, py);
      const d = Math.hypot(rec.x - px, rec.y - py);
      if (d < 170) this.splat(d < 90 ? 3 : 1, d < 90 ? 1 : 0.7);
    }
    // drops and chunks: fly, fall, land
    const g = 560;
    const bits = this.bits;
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.x += b.vx * s;
      b.y += b.vy * s;
      b.z += b.vz * s;
      b.vz -= g * s;
      b.spin += b.vs * s;
      b.life -= dt;
      let gone = b.life <= 0;
      if (b.x < 10 || b.x > this.w - 10 || b.y < 10 || b.y > this.h - 10) {
        const wall = b.y < 10 ? 0 : b.x > this.w - 10 ? 1 : b.y > this.h - 10 ? 2 : 3;
        this.onWall(wall, wall === 0 || wall === 2 ? b.x : b.y, b.z, b.r);
        gone = true;
      } else if (b.z <= 0) {
        this.onFloor(b.x, b.y, b.r);
        if (b.kind !== 0 && b.vz < -110) {
          // a chunk bounces once or twice, leaving a mark each time
          b.z = 0.5;
          b.vz = -b.vz * 0.36;
          b.vx *= 0.55;
          b.vy *= 0.55;
          b.vs *= 0.5;
        } else gone = true;
      }
      if (gone) {
        bits[i] = bits[bits.length - 1];
        bits.pop();
      }
    }
    // blood on the walls runs
    for (let i = this.drips.length - 1; i >= 0; i--) {
      const d = this.drips[i];
      d.wait -= dt;
      if (d.wait > 0) continue;
      d.wait = 45 + this.rnd() * 70;
      d.row++;
      d.life--;
      const W = d.wall === 0 || d.wall === 2 ? this.cw : this.ch;
      if (d.row >= this.wallRows || d.life <= 0) {
        this.drips.splice(i, 1);
        continue;
      }
      const a = this.walls[d.wall];
      const j = d.row * W + d.u;
      a[j] = Math.max(a[j], 120 + d.life * 4);
    }
    for (let i = this.splats.length - 1; i >= 0; i--) {
      const p = this.splats[i];
      p.life -= dt;
      p.run += dt * 0.012;
      if (p.life <= 0) this.splats.splice(i, 1);
    }
    void yaw;
  }

  drop(x: number, y: number, z: number, vx: number, vy: number, vz: number, r: number, kind: 0 | 1 | 2, col?: string) {
    if (this.bits.length > 520) return;
    this.bits.push({
      x,
      y,
      z,
      vx,
      vy,
      vz,
      r,
      kind,
      life: 2600,
      col: col ?? (kind === 2 ? "#e9e2d0" : kind === 1 ? "#8c1016" : DROPS[(this.rnd() * DROPS.length) | 0]),
      spin: this.rnd() * 6,
      vs: (this.rnd() - 0.5) * 14,
    });
  }

  /** A hit: blood out of the far side, and some back at you. */
  private spray(x: number, y: number, h: number, dmg: number, px: number, py: number) {
    const d = Math.hypot(x - px, y - py) || 1;
    const ax = (x - px) / d;
    const ay = (y - py) / d;
    const n = Math.min(30, Math.max(6, (5 + dmg * 0.6) | 0));
    for (let i = 0; i < n; i++) {
      const back = this.rnd() < 0.25 ? -0.5 : 1;
      const sp = 40 + this.rnd() * 190;
      this.drop(x, y, h * (0.35 + this.rnd() * 0.4), ax * sp * back + (this.rnd() - 0.5) * 150, ay * sp * back + (this.rnd() - 0.5) * 150, 40 + this.rnd() * 230, 1 + this.rnd() * 1.8, 0);
    }
  }

  /** A death: a fountain, and bits. */
  private burst(x: number, y: number, h: number, px: number, py: number) {
    const d = Math.hypot(x - px, y - py) || 1;
    const ax = (x - px) / d;
    const ay = (y - py) / d;
    for (let i = 0; i < 80; i++) {
      const a = this.rnd() * Math.PI * 2;
      const sp = 30 + this.rnd() * 260;
      this.drop(x, y, h * (0.2 + this.rnd() * 0.6), Math.cos(a) * sp + ax * 40, Math.sin(a) * sp + ay * 40, 80 + this.rnd() * 330, 1.2 + this.rnd() * 2.4, 0);
    }
    for (let i = 0; i < 11; i++) {
      const a = this.rnd() * Math.PI * 2;
      const sp = 60 + this.rnd() * 220;
      this.drop(x, y, h * (0.3 + this.rnd() * 0.4), Math.cos(a) * sp, Math.sin(a) * sp, 140 + this.rnd() * 260, 2.6 + this.rnd() * 3, i % 4 === 3 ? 2 : 1);
    }
  }

  private onFloor(x: number, y: number, r: number) {
    const cx = (x >> 1) | 0;
    const cy = (y >> 1) | 0;
    const rr = Math.min(4, Math.max(1, Math.round(r * 0.8 + this.rnd())));
    for (let j = -rr; j <= rr; j++)
      for (let i = -rr; i <= rr; i++) {
        const q = i * i + j * j;
        if (q > rr * rr + this.rnd()) continue;
        const u = cx + i;
        const v = cy + j;
        if (u < 0 || v < 0 || u >= this.cw || v >= this.ch) continue;
        const k = v * this.cw + u;
        const add = 210 - q * 22;
        if (add > this.floor[k]) this.floor[k] = add;
      }
  }

  private onWall(wall: number, along: number, z: number, r: number) {
    const W = wall === 0 || wall === 2 ? this.cw : this.ch;
    const u0 = (along >> 1) | 0;
    const v0 = (((this.wallH - Math.max(0, Math.min(this.wallH, z))) / this.wallH) * this.wallRows) | 0;
    const a = this.walls[wall];
    const rr = Math.min(4, Math.max(1, Math.round(r + this.rnd())));
    for (let j = -rr; j <= rr; j++)
      for (let i = -rr; i <= rr; i++) {
        const q = i * i + j * j;
        if (q > rr * rr + this.rnd()) continue;
        const u = u0 + i;
        const v = v0 + j;
        if (u < 0 || v < 0 || u >= W || v >= this.wallRows) continue;
        const k = v * W + u;
        const add = 225 - q * 20;
        if (add > a[k]) a[k] = add;
      }
    if (this.rnd() < 0.5 && u0 >= 0 && u0 < W && this.drips.length < 160) this.drips.push({ wall, u: u0, row: Math.min(this.wallRows - 1, v0 + rr), life: 6 + ((this.rnd() * 22) | 0), wait: 200 + this.rnd() * 600 });
  }

  /** Something wet has just come off a blade right in front of you. */
  wet(n = 1, size = 1) {
    this.splat(n, size);
  }

  /** Blood on your face. */
  private splat(n: number, size = 1) {
    for (let i = 0; i < n && this.splats.length < 5; i++) {
      const blobs: Array<[number, number, number]> = [];
      const big = (14 + this.rnd() * 26) * size;
      blobs.push([0, 0, big]);
      for (let k = 0; k < 7; k++) {
        const a = this.rnd() * Math.PI * 2;
        const d = big * (0.5 + this.rnd() * 0.9);
        blobs.push([Math.cos(a) * d, Math.sin(a) * d, big * (0.16 + this.rnd() * 0.34)]);
      }
      // (towards the edges: the middle of the picture is where you're aiming)
      const side = this.rnd() < 0.5 ? 0.04 + this.rnd() * 0.3 : 0.66 + this.rnd() * 0.3;
      this.splats.push({ x: side, y: 0.1 + this.rnd() * 0.62, life: 1500 + this.rnd() * 900, run: 0, blobs });
    }
  }

  /** Over the whole picture: blood on the lens, and the red edge of being hurt. */
  lens(g: CanvasRenderingContext2D, W: number, H: number) {
    for (const p of this.splats) {
      const a = Math.min(0.62, p.life / 900);
      g.fillStyle = `rgba(118,4,10,${a})`;
      const x = p.x * W;
      const y = p.y * H;
      g.beginPath();
      for (const [dx, dy, r] of p.blobs) {
        g.moveTo(x + dx + r, y + dy);
        g.arc(x + dx, y + dy, r, 0, Math.PI * 2);
      }
      g.fill();
      // and it runs
      g.fillRect(x - 3, y, 6, p.run * 5);
      g.fillRect(x + p.blobs[1][0] - 2, y + p.blobs[1][1], 4, p.run * 3.2);
      g.fillStyle = `rgba(255,90,90,${a * 0.35})`;
      g.beginPath();
      g.arc(x - p.blobs[0][2] * 0.3, y - p.blobs[0][2] * 0.3, p.blobs[0][2] * 0.22, 0, Math.PI * 2);
      g.fill();
    }
    if (this.hurt > 0) {
      const gr = g.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H * 1.0);
      gr.addColorStop(0, "rgba(190,0,0,0)");
      gr.addColorStop(1, `rgba(190,0,0,${0.5 * this.hurt})`);
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
    }
  }
}
