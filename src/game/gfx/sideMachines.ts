import Phaser from "phaser";
import { isMobile } from "../mobile/flag";
import { vfx } from "./Vfx";

/**
 * Drawn parts for the machines in side-view rooms (scenes/side/SideLevel.ts): the crusher's piston rod and the
 * housing it hangs from, the dust and sparks when it lands, the steam that comes out of a vent, and what's in a pit.
 * Looks only: where a crusher is, when it lands and what a vent or a pit hurts are SideLevel's and don't change.
 * Nothing here uses Math.random (the laptop fingerprint's seeded dice stay where they were).
 */

function canvasTex(sc: Phaser.Scene, key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  if (sc.textures.exists(key)) return key;
  const t = sc.textures.createCanvas(key, w, h);
  if (!t) return key;
  draw(t.getContext());
  t.refresh();
  t.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return key;
}

const ROD_W = 20;
const ROD_H = 48;

/** A steel piston rod, tiling upwards: a bright edge, a dark edge, a clamp ring once a tile. */
function rodTex(sc: Phaser.Scene) {
  return canvasTex(sc, "sm:rod", ROD_W, ROD_H, (g) => {
    const cols = ["#0f131c", "#3b4252", "#7c8798", "#c9d1dc", "#eef2f6", "#a7b0bd", "#7c8798", "#667082", "#525b6b", "#3b4252", "#2a3040", "#0f131c"];
    const x0 = (ROD_W - cols.length) / 2;
    cols.forEach((c, i) => {
      g.fillStyle = c;
      g.fillRect(x0 + i, 0, 1, ROD_H);
    });
    // oil streaks
    g.fillStyle = "rgba(15,19,28,0.35)";
    g.fillRect(x0 + 6, 9, 1, 13);
    g.fillRect(x0 + 8, 30, 1, 9);
    // the clamp ring
    const ring = ["#0f131c", "#2a3040", "#525b6b", "#8a94a6", "#d5dbe4", "#8a94a6", "#667082", "#525b6b", "#3b4252", "#2a3040", "#0f131c"];
    for (let x = 0; x < ROD_W; x++) {
      g.fillStyle = ring[Math.min(ring.length - 1, Math.floor((x / ROD_W) * ring.length))];
      g.fillRect(x, 40, 1, 6);
    }
    g.fillStyle = "#0f131c";
    g.fillRect(0, 39, ROD_W, 1);
    g.fillRect(0, 46, ROD_W, 1);
    g.fillStyle = "rgba(255,255,255,0.35)";
    g.fillRect(1, 41, ROD_W - 2, 1);
  });
}

const DRIVE = "side_crusher_drive";
const MOUNT_W = 84;
const MOUNT_H = 30;

/** The housing bolted to the ceiling that the rod slides through: riveted plate, hazard stripes, a sleeve. */
function mountTex(sc: Phaser.Scene) {
  return canvasTex(sc, "sm:mount", MOUNT_W, MOUNT_H, (g) => {
    g.fillStyle = "#0f131c";
    g.fillRect(0, 0, MOUNT_W, 20);
    g.fillStyle = "#3a3340";
    g.fillRect(1, 0, MOUNT_W - 2, 19);
    g.fillStyle = "#544a5c";
    g.fillRect(1, 0, MOUNT_W - 2, 4);
    g.fillStyle = "#2a2430";
    g.fillRect(1, 15, MOUNT_W - 2, 4);
    // hazard stripes along the bottom lip
    for (let x = 2; x < MOUNT_W - 2; x++) {
      g.fillStyle = Math.floor((x + 100) / 6) % 2 ? "#e5b318" : "#17141c";
      g.fillRect(x, 11, 1, 4);
    }
    // rivets
    for (const x of [5, 17, MOUNT_W - 19, MOUNT_W - 7]) {
      g.fillStyle = "#0f131c";
      g.fillRect(x, 5, 3, 3);
      g.fillStyle = "#b9a7c4";
      g.fillRect(x, 5, 2, 2);
    }
    // the sleeve the rod runs in
    const sx = MOUNT_W / 2 - 15;
    g.fillStyle = "#0f131c";
    g.fillRect(sx, 0, 30, MOUNT_H);
    const sleeve = ["#2a3040", "#525b6b", "#8a94a6", "#c9d1dc", "#8a94a6", "#667082", "#525b6b", "#3b4252", "#2a3040"];
    for (let x = 1; x < 29; x++) {
      g.fillStyle = sleeve[Math.min(sleeve.length - 1, Math.floor(((x - 1) / 28) * sleeve.length))];
      g.fillRect(sx + x, 0, 1, MOUNT_H - 1);
    }
    g.fillStyle = "#0f131c";
    g.fillRect(sx, 22, 30, 1);
    g.fillStyle = "rgba(255,255,255,0.3)";
    g.fillRect(sx + 1, 23, 28, 1);
  });
}

/**
 * A crusher's rod (inside its moving block, above the head) and its ceiling housing. `rodTop` is how far above the
 * block's own origin the rod reaches (enough to stay under the housing when the block is right down).
 */
export function crusherRig(sc: Phaser.Scene, block: Phaser.GameObjects.Container, x: number, rodTop: number) {
  const rod = sc.add.tileSprite(0, -rodTop, ROD_W, rodTop, rodTex(sc)).setOrigin(0.5, 0);
  block.addAt(rod, 0);
  // behind the block: the head tucks up over it when the press is raised
  const mount = sc.add.image(x, 0, mountTex(sc)).setOrigin(0.5, 0).setDepth(block.depth - 0.1);
  // its drive, either side of the housing: meshing gears that never stop (rendered from a 3D model, 12 frames to a
  // loop). Fetched the first time a room has a press in it.
  const drive = () => {
    if (!sc.sys.isActive() || !block.active || !sc.textures.exists(DRIVE)) return;
    const ak = `${DRIVE}:turn`;
    if (!sc.anims.exists(ak)) sc.anims.create({ key: ak, frames: sc.anims.generateFrameNumbers(DRIVE, { start: 0, end: 11 }), frameRate: 14, repeat: -1 });
    for (const s of [-1, 1])
      sc.add
        .sprite(x + s * (MOUNT_W / 2 + 30), 0, DRIVE, 0)
        .setOrigin(0.5, 0)
        .setFlipX(s > 0)
        .setDepth(block.depth - 0.2)
        .play({ key: ak, startFrame: s > 0 ? 6 : 0 });
  };
  if (sc.textures.exists(DRIVE)) drive();
  else {
    sc.load.once(`filecomplete-spritesheet-${DRIVE}`, drive);
    sc.load.spritesheet(DRIVE, `art/props/${DRIVE}.png`, { frameWidth: 64, frameHeight: 44 });
    sc.load.start();
  }
  return { rod, mount };
}

/** The stalk a squeeze of its own hangs from (the colon's): a rope of muscle, banded, tiling upwards. */
export function fleshStalk(sc: Phaser.Scene, top: number) {
  const key = canvasTex(sc, "sm:stalk", 22, 32, (g) => {
    const cols = ["#3d0413", "#6d0f2c", "#96183f", "#b9265a", "#d9477a", "#ee86a8", "#d9477a", "#b9265a", "#a51f4d", "#96183f", "#7c1335", "#6d0f2c", "#3d0413"];
    for (let y = 0; y < 32; y++) {
      // it bulges once a tile
      const bulge = Math.round(Math.sin((y / 32) * Math.PI) * 3);
      const w = 14 + bulge * 2;
      const x0 = Math.round((22 - w) / 2);
      for (let x = 0; x < w; x++) {
        g.fillStyle = cols[Math.min(cols.length - 1, Math.floor((x / w) * cols.length))];
        g.fillRect(x0 + x, y, 1, 1);
      }
    }
    // the crease between two bulges, and a vein
    g.fillStyle = "rgba(61,4,19,0.55)";
    g.fillRect(4, 0, 14, 1);
    g.fillRect(4, 31, 14, 1);
    g.fillStyle = "rgba(124,19,53,0.7)";
    for (const [x, y] of [[12, 6], [13, 7], [13, 8], [14, 9], [14, 10], [13, 11], [13, 12], [12, 13], [12, 14], [13, 15], [14, 16], [14, 17], [13, 18], [13, 19], [12, 20], [12, 21], [13, 22], [13, 23], [14, 24]]) g.fillRect(x, y, 1, 1);
  });
  return sc.add.tileSprite(0, -top, 22, top, key).setOrigin(0.5, 0);
}

/** A crusher lands: dust thrown out to both sides, sparks off the plate. */
export function slamFx(sc: Phaser.Scene, x: number, gy: number, w: number) {
  const cam = sc.cameras.main;
  if (x < cam.worldView.x - 160 || x > cam.worldView.right + 160) return;
  const k = Phaser.Math.Clamp(w / 120, 0.8, 1.4);
  vfx(sc, "vfx_dust", x - w / 2 - 4, gy - 4, { scale: 0.95 * k, depth: 9, flipX: true, alpha: 0.9 });
  vfx(sc, "vfx_dust", x + w / 2 + 4, gy - 4, { scale: 0.95 * k, depth: 9, alpha: 0.9 });
  if (!isMobile()) {
    vfx(sc, "vfx_sparks", x - w / 2 + 6, gy - 8, { scale: 0.6, depth: 9, flipX: true });
    vfx(sc, "vfx_sparks", x + w / 2 - 6, gy - 8, { scale: 0.6, depth: 9 });
  }
}

/** One chunky pixel puff of steam (white: tinted to the vent's colour). */
function puffTex(sc: Phaser.Scene) {
  return canvasTex(sc, "sm:puff", 26, 26, (g) => {
    const blobs: [number, number, number][] = [
      [9, 15, 8],
      [17, 14, 7],
      [13, 9, 7],
      [7, 10, 4],
      [19, 19, 4],
    ];
    const disc = (cx: number, cy: number, r: number, col: string) => {
      g.fillStyle = col;
      for (let y = -r; y <= r; y++) {
        const s = Math.floor(Math.sqrt(r * r - y * y));
        g.fillRect(cx - s, cy + y, s * 2 + 1, 1);
      }
    };
    for (const [x, y, r] of blobs) disc(x, y + 1, r, "rgba(170,182,198,1)");
    for (const [x, y, r] of blobs) disc(x, y, r - 1, "rgba(255,255,255,1)");
    for (const [x, y, r] of blobs) if (r > 5) disc(x - 2, y - 2, r - 5, "rgba(255,255,255,1)");
  });
}

export type JetMode = "off" | "warn" | "blast";

/**
 * A vent's steam: a few wisps while it warns, a column of puffs climbing `height` while it blasts.
 * Driven from the room clock, so two visits look the same.
 */
export class SteamJet {
  private puffs: Phaser.GameObjects.Image[] = [];
  private seed: number;

  constructor(private sc: Phaser.Scene, private x: number, private gy: number, private height: number, depth: number) {
    const n = isMobile() ? 7 : 11;
    const key = puffTex(sc);
    this.seed = Math.abs(Math.round(x)) % 97;
    for (let i = 0; i < n; i++) this.puffs.push(sc.add.image(x, gy, key).setDepth(depth).setVisible(false));
  }

  set(mode: JetMode, now: number, color: number) {
    const n = this.puffs.length;
    if (mode === "off") {
      for (const p of this.puffs) if (p.visible) p.setVisible(false);
      return;
    }
    const blast = mode === "blast";
    const cycle = blast ? 560 : 900;
    const shown = blast ? n : 3;
    for (let i = 0; i < n; i++) {
      const p = this.puffs[i];
      if (i >= shown) {
        if (p.visible) p.setVisible(false);
        continue;
      }
      const ph = (((now + this.seed * 31) / cycle + i / shown) % 1 + 1) % 1;
      const sway = Math.sin(i * 2.4 + ph * 5 + this.seed) * (blast ? 3 + ph * 15 : 2 + ph * 6);
      p.setVisible(true)
        .setPosition(this.x + sway, this.gy - 6 - ph * (blast ? this.height - 20 : 46))
        .setScale(blast ? 0.9 + ph * 1.9 : 0.5 + ph * 0.6)
        // (a blast stays solid most of the way up: it has to read as something that hurts for its whole height)
        .setAlpha(blast ? 0.95 - ph * 0.55 : (1 - ph) * 0.4)
        .setTint(color)
        .setFlipX((i + this.seed) % 2 === 0);
    }
  }
}

const lighten = (c: number, k: number) => {
  const f = (v: number) => Math.min(255, Math.round(v + (255 - v) * k));
  return (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255);
};
const darken = (c: number, k: number) => {
  const f = (v: number) => Math.round(v * (1 - k));
  return (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255);
};

/** The rolling surface of whatever's in a pit (white: tinted). 64 px wide, wraps. */
function surfTex(sc: Phaser.Scene) {
  return canvasTex(sc, "sm:surf", 64, 12, (g) => {
    for (let x = 0; x < 64; x++) {
      const top = Math.round(4 + Math.sin((x / 64) * Math.PI * 4) * 2 + Math.sin((x / 64) * Math.PI * 10) * 1);
      g.fillStyle = "rgba(255,255,255,1)";
      g.fillRect(x, top, 1, 12 - top);
      g.fillStyle = "rgba(255,255,255,0.55)";
      g.fillRect(x, top - 1, 1, 1);
    }
  });
}

/**
 * What's in a hole in the floor, from x=a to x=b: a body that darkens with depth, a rolling surface and a few
 * bubbles. Returns everything that should bob together (SideLevel tweens their y).
 */
export function pitFill(sc: Phaser.Scene, a: number, b: number, top: number, h: number, col: number): Phaser.GameObjects.GameObject[] {
  const w = b - a;
  const out: Phaser.GameObjects.GameObject[] = [];
  out.push(sc.add.rectangle(a, top, w, h, col).setOrigin(0).setDepth(1));
  // deeper is darker, in steps
  for (let i = 1; i <= 3; i++) out.push(sc.add.rectangle(a, top + i * 12, w, h - i * 12, 0x000000, 0.16).setOrigin(0).setDepth(1));
  const back = sc.add.tileSprite(a, top - 9, w, 12, surfTex(sc)).setOrigin(0).setDepth(1).setTint(darken(col, 0.25));
  back.tilePositionX = 23;
  const front = sc.add.tileSprite(a, top - 5, w, 12, surfTex(sc)).setOrigin(0).setDepth(1).setTint(lighten(col, 0.22));
  out.push(back, front);
  sc.tweens.add({ targets: front, tilePositionX: 64, duration: 5200, repeat: -1 });
  sc.tweens.add({ targets: back, tilePositionX: 23 - 64, duration: 7400, repeat: -1 });
  // bubbles that swell and pop, each on its own beat
  const n = Math.max(1, Math.min(isMobile() ? 2 : 4, Math.floor(w / 70)));
  for (let i = 0; i < n; i++) {
    const bx = a + (w * (i + 0.5)) / n + ((i * 37) % 17) - 8;
    const bub = sc.add.circle(bx, top + 7, 4, lighten(col, 0.4), 0.9).setDepth(1).setScale(0);
    sc.tweens.add({ targets: bub, scale: { from: 0, to: 1.25 }, alpha: { from: 0.9, to: 0 }, duration: 900 + ((i * 53) % 400), delay: i * 370, repeat: -1, repeatDelay: 500 + ((i * 91) % 900), ease: "Sine.out" });
    out.push(bub);
  }
  return out;
}
