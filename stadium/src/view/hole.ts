// The hole in the pub cubicle's partition, in the world where Grozz is standing (owner, 4 Dec: the close-up of its own
// was "weird. Is there any way that functionality can just be added to the main view, with the censor bar glory hole").
// The hole is a dark ring on the partition at his elbow; what comes through it is a black CENSORED bar, wobbling, at
// his height; the voice from the next stall is a bubble over the wall; a knife takes the bar off and the blood comes
// out of the hole at him and up the cubicle. What he can do is on the main button (context.ts, gloryhole.ts).
import Phaser from "phaser";
import type { Projection } from "./projection";

/** The hole: the cubicle's partition (layout.ts, wall x -59.2 to -59 from y 62 to 65), its face towards him. */
export const HOLE = { x: -59.22, y: 63.5, z: 0.82 };

const LINES: Record<string, string> = {
  offer: "Ooh, hello there. Want some fun?", no: "Suit yourself, sweetheart.", yes: "Ooh, lovely. Here it comes…",
  rude: "Well! Rude!", chop: "AAAAARGH! You absolute ANIMAL!", after: "…it's gone… it's actually gone…",
};

export interface HoleHooks {
  P: () => Projection;
  act: (arg: "leave") => void;
  play: (clip: string, vol?: number) => void;
  spray: (x: number, y: number, z: number, dx: number, dy: number, n: number, speed: number) => void;
  shake: (ms: number, k: number) => void;
}

export class HoleView {
  private g: Phaser.GameObjects.Graphics;
  private bar: Phaser.GameObjects.Text;
  private say: Phaser.GameObjects.Text;
  private state = 0;
  private barAt = 0;
  private chopAt = 0;
  private lineUntil = 0;
  private wasIn = false;
  private pumpAt = 0;

  constructor(private scene: Phaser.Scene, private hooks: HoleHooks, font: string, dpr: number) {
    this.g = scene.add.graphics().setDepth(1e7 + 0.3);
    this.bar = scene.add.text(0, 0, "CENSORED", { fontFamily: "Arial Black, Arial, sans-serif", fontStyle: "900", fontSize: "40px", color: "#ffffff" }).setOrigin(0.5).setDepth(1e7 + 0.31).setVisible(false);
    this.say = scene.add.text(0, 0, "", {
      fontFamily: font, fontStyle: "600", fontSize: `${Math.round(14 * dpr)}px`, color: "#12151a", backgroundColor: "#f6f3ea",
      padding: { x: 7 * dpr, y: 4 * dpr }, wordWrap: { width: 170 * dpr }, align: "center",
    }).setOrigin(0.5, 1).setDepth(1e7 + 1).setVisible(false);
  }

  /** Something was said or done at the hole (the sim's glory_hole event). */
  event(what: string): void {
    const h = this.hooks, now = performance.now();
    if (what === "offer" || what === "after") { h.play("gh_knock", 0.9); setTimeout(() => this.line(what), 650); }
    else this.line(what);
    if (what === "yes") this.barAt = now + 500;
    if (what === "chop") {
      this.chopAt = now; this.pumpAt = now;
      h.play("stab", 1); h.play("whoosh", 0.8); h.shake(320, 0.014);
      // A fountain out of the hole at him, then up the walls.
      // (Most of it lands by the partition, so it is plainly the hole bleeding, not him: critic, 4 Dec.)
      h.spray(HOLE.x - 0.05, HOLE.y, HOLE.z, -1, 0, 70, 0.7);
      h.spray(HOLE.x - 0.05, HOLE.y, HOLE.z, -1, -0.8, 30, 0.5);
      h.spray(HOLE.x - 0.05, HOLE.y, HOLE.z, -1, 0.8, 30, 0.5);
      h.spray(HOLE.x - 0.05, HOLE.y, HOLE.z, -1, 0, 20, 1.6);
    }
  }

  private line(what: string): void {
    this.hooks.play(`gh_${what}`, 1);
    if (!LINES[what]) return;
    this.say.setText(LINES[what]);
    this.lineUntil = performance.now() + 3800;
  }

  /** Every frame: where things stand. `near` is whether he is in the gents or the cubicle (the hole is only drawn then). */
  update(state: number, inCubicle: boolean, near: boolean, zoom: number): void {
    const now = performance.now(), h = this.hooks, g = this.g.clear();
    if (state !== this.state) { if (state === 2 && this.barAt < now - 1000) this.barAt = now; this.state = state; }
    // Walking out on him while it's offered or through is rude.
    if (this.wasIn && !inCubicle && (state === 1 || state === 2)) h.act("leave");
    this.wasIn = inCubicle;
    const P = h.P(), lift = (z: number) => P.sy(HOLE.x, HOLE.y) - P.sy(HOLE.x, HOLE.y, z);
    const at = (x: number, y: number, z: number) => [P.sx(x, y), P.sy(x, y, z)] as const;
    const [hx, hy] = at(HOLE.x, HOLE.y, HOLE.z), r = P.S * 0.11;
    this.bar.setVisible(false);
    if (!near) { this.say.setVisible(false); return; }
    // The hole: a rough ring of chipped board, dark inside.
    g.fillStyle(0x1a1510, 1).fillEllipse(hx, hy, r * 3.0, r * 3.4);
    g.fillStyle(0x3a3226, 1).fillEllipse(hx, hy, r * 2.6, r * 3);
    g.fillStyle(0x070605, 1).fillEllipse(hx, hy, r * 1.9, r * 2.3);
    // The bar: out through the hole at him, wobbling. After the knife, it drops.
    const out = Math.max(0, Math.min(1, (now - this.barAt) / 600));
    const falling = state === 3 && now - this.chopAt < 900;
    if ((state === 2 && out > 0) || falling) {
      let len = P.S * (0.2 + out * 0.55), ang = Math.PI + 0.25 + Math.sin(now / 170) * 0.14 * out, ox = hx, oy = hy;
      if (falling) { const f = (now - this.chopAt) / 900; len = P.S * 1.0; ox = hx - P.S * (0.1 + f * 0.35); oy = hy + f * f * lift(HOLE.z); ang = Math.PI + 0.4 + f * 3.4; }
      const t = P.S * 0.26, dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy * t / 2, ny = dx * t / 2;
      const quad = (pad: number) => [
        new Phaser.Math.Vector2(ox - dx * pad + nx * (1 + pad / t * 2), oy - dy * pad + ny * (1 + pad / t * 2)),
        new Phaser.Math.Vector2(ox + dx * (len + pad) + nx * (1 + pad / t * 2), oy + dy * (len + pad) + ny * (1 + pad / t * 2)),
        new Phaser.Math.Vector2(ox + dx * (len + pad) - nx * (1 + pad / t * 2), oy + dy * (len + pad) - ny * (1 + pad / t * 2)),
        new Phaser.Math.Vector2(ox - dx * pad - nx * (1 + pad / t * 2), oy - dy * pad - ny * (1 + pad / t * 2)),
      ];
      g.fillStyle(0xf4f4f4, 1).fillPoints(quad(t * 0.12), true);
      g.fillStyle(0x050505, 1).fillPoints(quad(0), true);
      // (Upright, whichever way it points, so CENSORED is never upside down.)
      const up = Math.cos(ang) < 0 ? ang + Math.PI : ang;
      this.bar.setRotation(up).setScale(1).setPosition(ox + dx * len / 2, oy + dy * len / 2);
      this.bar.setScale(Math.min((t * 0.62) / 40, (len * 0.9) / this.bar.width)).setVisible(true);
    }
    // After the knife: the slash, and the hole pumping, slower, for a while.
    if (now - this.chopAt < 140) { g.lineStyle(Math.max(2, P.S * 0.02), 0xffffff, 1).lineBetween(hx - P.S * 0.35, hy - P.S * 0.25, hx + P.S * 0.3, hy + P.S * 0.2); }
    const since = now - this.chopAt;
    if (state === 3 && since < 14000 && now - this.pumpAt > (since < 4000 ? 160 : 600)) {
      this.pumpAt = now;
      const pulse = since < 4000 ? Math.max(0.3, Math.sin(since / 140)) : 0.3;
      h.spray(HOLE.x - 0.04, HOLE.y, HOLE.z, -1, (Math.random() - 0.5) * 0.8, Math.round(4 + 8 * pulse), 0.25 + 0.4 * pulse);
    }
    // The voice from the next stall: a bubble over the partition.
    const talk = now < this.lineUntil;
    if (talk) {
      // Over the partition on the far side, with a tail down to the hole: it is the wall talking, not him (critic, 4 Dec).
      const [bx, by] = at(HOLE.x + 0.9, HOLE.y - 0.2, 2.1);
      this.say.setScale(1 / zoom);
      const v = this.scene.cameras.main.worldView, half = this.say.displayWidth / 2, m = 8 / zoom;
      this.say.setPosition(Math.round(Math.min(Math.max(bx, v.x + half + m), v.right - half - m)), Math.round(by));
      const b = this.say.getBounds(), tx = Math.min(Math.max(hx, b.left + 10 / zoom), b.right - 10 / zoom), w = 7 / zoom;
      g.fillStyle(0xf6f3ea, 1).fillTriangle(tx - w, b.bottom - 1, tx + w, b.bottom - 1, hx + (tx - hx) * 0.35, hy - r * 1.6);
    }
    this.say.setVisible(talk);
  }
}
