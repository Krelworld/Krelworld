import Phaser from "phaser";
import { isMobile } from "../mobile/flag";

/**
 * How one shot of each gun feels in the normal (2D) view: how far the camera is kicked back, whether a spent case
 * drops, and the low thump under the gun's own sound. Looks and sound only: nothing here touches damage or timing.
 */
export interface ShotFeel {
  /** camera kick in pixels (of the 960-wide view), straight back from the aim (0: none; the gun has a kick of its own) */
  cam: number;
  /** 0 none, 1 a brass case, 2 a shotgun shell */
  casing: 0 | 1 | 2;
  /** volume of the thump under the shot (0: none) */
  thump: number;
  /** playback rate of the thump: lower for the big guns */
  pitch: number;
}

const F = (cam: number, casing: 0 | 1 | 2, thump: number, pitch: number): ShotFeel => ({ cam, casing, thump, pitch });
const FEEL: Record<string, ShotFeel> = {
  pistol: F(3, 1, 0.38, 1),
  smg: F(2, 1, 0.22, 1.25),
  gatling: F(2, 1, 0.22, 1.15),
  kreddler: F(2.2, 1, 0.24, 1.1),
  slots: F(2.5, 1, 0.3, 1.1),
  shotgun: F(7, 2, 0.6, 0.8),
  roulette: F(7, 2, 0.6, 0.85),
  rocket: F(8, 0, 0.6, 0.7),
  bfk: F(10, 0, 0.68, 0.6),
  disco: F(6, 0, 0.45, 0.8),
  dice: F(5, 0, 0.38, 0.9),
  loan: F(5.5, 0, 0.45, 0.85),
  chips: F(3, 0, 0.3, 1.1),
  flush: F(2.5, 0, 0.22, 1.3),
  boggor_lens: F(4, 0, 0.22, 1.2),
  // these two already shove you back, freeze and shake when they fire: only the thump is added
  rail: F(0, 0, 0.45, 0.75),
  sniper: F(0, 1, 0.56, 0.85),
  // a steady stream, not shots
  flamer: F(0, 0, 0, 1),
  chem_flamer: F(0, 0, 0, 1),
  chainsaw: F(0, 0, 0, 1),
};
export const shotFeel = (id: string): ShotFeel => FEEL[id] ?? F(3, 0, 0.34, 1);

const CASE_TEX = "fx_casing";

/**
 * The 2D view's shot effects for one room: the camera kick, the spent cases on the floor and the muzzle smoke.
 * Made the first time a gun is fired in the room (nothing exists before that), and gone with the room.
 */
export class ShotFx {
  private kx = 0;
  private ky = 0;
  private cases: Phaser.GameObjects.Image[] = [];
  private lastSmoke = 0;
  private readonly cap = isMobile() ? 20 : 60;

  constructor(private sc: Phaser.Scene) {
    // The kick is a nudge of the finished camera view, added where the camera adds its own shake, so it works
    // whatever the camera is following and however far it is zoomed. It eases itself back to nothing.
    const cam = sc.cameras.main as Phaser.Cameras.Scene2D.Camera & { matrix: Phaser.GameObjects.Components.TransformMatrix };
    const fx = cam.shakeEffect as unknown as { preRender: () => void };
    const own = fx.preRender.bind(fx);
    fx.preRender = () => {
      own();
      if (!this.kx && !this.ky) return;
      cam.matrix.translate(Math.round(this.kx), Math.round(this.ky));
      const k = Math.pow(0.5, sc.game.loop.delta / 38);
      this.kx *= k;
      this.ky *= k;
      if (Math.abs(this.kx) < 0.2 && Math.abs(this.ky) < 0.2) this.kx = this.ky = 0;
    };
  }

  /** Kick the view `px` along the aim (the camera recoils the other way). Rapid fire adds up, to a limit. */
  kick(aim: number, px: number) {
    if (px <= 0) return;
    let x = this.kx + Math.cos(aim) * px;
    let y = this.ky + Math.sin(aim) * px;
    const m = Math.hypot(x, y);
    const cap = Math.max(3, px * 1.5);
    if (m > cap) {
      x *= cap / m;
      y *= cap / m;
    }
    this.kx = x;
    this.ky = y;
  }

  /**
   * A spent case hops out of the gun, bounces once and stays on the floor (the oldest go when there are too many).
   * `floorY`: in a side-on room, the floor under your feet, or null in mid-air (the case just drops away).
   */
  casing(x: number, y: number, aim: number, kind: 1 | 2, side: boolean, floorY: number | null) {
    const sc = this.sc;
    if (!sc.textures.exists(CASE_TEX)) {
      const g = sc.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xffffff, 1).fillRect(0, 0, 3, 1);
      g.fillStyle(0xd0d0d0, 1).fillRect(0, 1, 3, 1);
      g.fillStyle(0x9a9a9a, 1).fillRect(3, 0, 1, 2);
      g.generateTexture(CASE_TEX, 4, 2);
      g.destroy();
    }
    const left = Math.cos(aim) < 0;
    const img = sc.add.image(x, y, CASE_TEX).setTint(kind === 2 ? 0xd9463e : 0xe2b33c).setDepth(600);
    img.setDisplaySize(kind === 2 ? 8 : 6, kind === 2 ? 4 : 3);
    const r = Math.random;
    let x1: number, y1: number, x2: number, y2: number, h1: number;
    if (side) {
      const back = left ? 1 : -1;
      x1 = x + back * (10 + r() * 16);
      x2 = x1 + back * (4 + r() * 6);
      y1 = y2 = floorY ?? y + 70;
      h1 = 16 + r() * 10;
    } else {
      // out of the side of the gun and a touch behind it
      const a = aim + (left ? -1 : 1) * (Math.PI / 2 + 0.45) + (r() - 0.5) * 0.7;
      const d = 14 + r() * 12;
      const d2 = d + 4 + r() * 6;
      x1 = x + Math.cos(a) * d;
      y1 = y + 6 + Math.sin(a) * d;
      x2 = x + Math.cos(a) * d2;
      y2 = y + 6 + Math.sin(a) * d2;
      h1 = 9 + r() * 7;
    }
    const spin = (left ? -1 : 1) * (5 + r() * 6);
    const rest = r() * Math.PI;
    const o = { t: 0 };
    const falling = side && floorY === null;
    sc.tweens.add({
      targets: o,
      t: 1,
      duration: falling ? 380 : 430,
      onUpdate: () => {
        if (!img.active) return;
        const t = o.t;
        if (falling) {
          img.setPosition(x + (x1 - x) * t, y + (y1 - y) * t * t - Math.sin(Math.PI * Math.min(1, t * 2)) * 6).setAlpha(1 - t * t);
        } else if (t < 0.62) {
          const u = t / 0.62;
          img.setPosition(x + (x1 - x) * u, y + (y1 - y) * u - Math.sin(Math.PI * u) * h1);
        } else {
          const u = (t - 0.62) / 0.38;
          img.setPosition(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u - Math.sin(Math.PI * u) * h1 * 0.3);
        }
        img.setRotation(rest + spin * (1 - t));
      },
      onComplete: () => {
        if (!img.active) return;
        if (falling) {
          img.destroy();
          return;
        }
        // on the floor now: under the pickups and everyone's feet
        img.setPosition(x2, y2).setRotation(rest).setDepth(14).setAlpha(0.92);
      },
    });
    if (falling) return;
    this.cases.push(img);
    while (this.cases.length > this.cap) this.cases.shift()?.destroy();
  }

  /** A little grey smoke that hangs at the muzzle for a moment (not on every round of a fast gun). */
  smoke(x: number, y: number, aim: number, big: boolean) {
    const sc = this.sc;
    const now = sc.game.loop.time;
    if (now - this.lastSmoke < (isMobile() ? 200 : 110)) return;
    this.lastSmoke = now;
    const n = big && !isMobile() ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const puff = sc.add.circle(x + Math.cos(aim) * 4, y + Math.sin(aim) * 4, (big ? 4 : 3) + Math.random() * 1.5, 0xcbd5e1, big ? 0.34 : 0.26).setDepth(598);
      sc.tweens.add({
        targets: puff,
        x: puff.x + Math.cos(aim) * (5 + Math.random() * 6) + (Math.random() - 0.5) * 8,
        y: puff.y + Math.sin(aim) * 4 - 9 - Math.random() * 8,
        scale: 2.2 + Math.random() * 0.8,
        alpha: 0,
        duration: 650 + Math.random() * 300 + i * 120,
        ease: "Quad.out",
        onComplete: () => puff.destroy(),
      });
    }
  }
}
