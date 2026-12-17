import Phaser from "phaser";
import { closeupBars } from "./ClubCloseup";

/**
 * THE WONKY POLE from your seat in the front row (first person; laptops only, P flips it like everywhere else).
 * The club itself carries on underneath exactly as it was: this is only a different picture of it. The stage and
 * the pole ahead of you, whoever's dancing (her own frames, big), the backs of the lads' heads either side, your
 * hand with a few notes in it.
 *
 * Her doll frames are NEVER drawn without their bars: the bars come from the same frame that's being drawn, every
 * frame (closeupBars), not from anything the room remembers.
 */

const SW = 960;
const SH = 540;
const BG = "club_pov";
const BG_FILE = "art/fp/club_pov.png";
const CASH = "fp_vm_cash";
const CASH_FILE = "art/fp/vm_cash.png";
const CAN_FILTER = typeof CanvasRenderingContext2D !== "undefined" && "filter" in CanvasRenderingContext2D.prototype;
/** Where the pole stands and the stage floor is in the picture, and how big she's drawn (screen pixels per frame pixel). */
const POLE = 480;
const FLOOR = 372;
const BIG = 4.6;
/** Frame pixels added round each bar. */
const PAD = 2;

export interface ClubPovWorld {
  dancer: () => Phaser.GameObjects.Sprite | null;
  /** Where the pole is in the 2D room (she's drawn this far either side of ours). */
  poleX: number;
  row: () => Phaser.GameObjects.Sprite[];
  ally: () => Phaser.GameObjects.Sprite | null;
  prompt: () => Phaser.GameObjects.Text | null;
  /** Something else has the screen (the booth, a cut-away). */
  hidden: () => boolean;
}

export class ClubPov {
  private sc: Phaser.Scene;
  private w: ClubPovWorld;
  private can: HTMLCanvasElement;
  private g: CanvasRenderingContext2D;
  private tex: Phaser.Textures.CanvasTexture;
  private img: Phaser.GameObjects.Image;
  private since = 0;
  private look = 0;
  private gone = false;

  constructor(sc: Phaser.Scene, w: ClubPovWorld) {
    this.sc = sc;
    this.w = w;
    this.can = document.createElement("canvas");
    this.can.width = SW;
    this.can.height = SH;
    this.g = this.can.getContext("2d")!;
    if (sc.textures.exists("club:pov")) sc.textures.remove("club:pov");
    this.tex = sc.textures.addCanvas("club:pov", this.can)!;
    this.img = sc.add.image(0, 0, "club:pov").setOrigin(0).setScrollFactor(0).setDepth(1990);
    // (fetched the first time this view is opened, never otherwise)
    let asked = false;
    for (const [k, f] of [
      [BG, BG_FILE],
      [CASH, CASH_FILE],
    ])
      if (!sc.textures.exists(k)) {
        sc.load.image(k, f);
        asked = true;
      }
    if (asked) sc.load.start();
    sc.events.on(Phaser.Scenes.Events.POST_UPDATE, this.step, this);
    sc.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this);
  }

  destroy() {
    if (this.gone) return;
    this.gone = true;
    this.sc.events.off(Phaser.Scenes.Events.POST_UPDATE, this.step, this);
    this.sc.events.off(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this);
    this.img.destroy();
    if (this.sc.textures.exists("club:pov")) this.sc.textures.remove("club:pov");
  }

  private pic(key: string): HTMLImageElement | null {
    if (!this.sc.textures.exists(key)) return null;
    const src = this.sc.textures.get(key).getSourceImage() as HTMLImageElement;
    return src && src.width ? src : null;
  }

  /** A sprite's current frame, drawn `k` times its size with its feet at (x, y). */
  private body(o: Phaser.GameObjects.Sprite, x: number, y: number, k: number, dim = ""): { x0: number; y0: number; fw: number; flip: boolean } | null {
    const f = o.frame;
    const src = f.source.image as CanvasImageSource | undefined;
    if (!src) return null;
    const g = this.g;
    const fw = f.cutWidth;
    const fh = f.cutHeight;
    const x0 = Math.round(x - (fw * k) / 2);
    const y0 = Math.round(y - fh * k);
    g.save();
    if (dim && CAN_FILTER) g.filter = dim;
    if (o.flipX) {
      g.translate(x0 + fw * k, y0);
      g.scale(-1, 1);
      g.drawImage(src, f.cutX, f.cutY, fw, fh, 0, 0, Math.round(fw * k), Math.round(fh * k));
    } else g.drawImage(src, f.cutX, f.cutY, fw, fh, x0, y0, Math.round(fw * k), Math.round(fh * k));
    g.restore();
    return { x0, y0, fw, flip: o.flipX };
  }

  private step(_t: number, delta: number) {
    if (this.gone) return;
    const hide = this.w.hidden();
    this.img.setVisible(!hide);
    if (hide) return;
    const dt = Math.min(delta || 16, 50);
    this.since += dt;
    const g = this.g;
    const now = this.since;
    // looking a little left or right with the mouse
    const want = Phaser.Math.Clamp((this.sc.input.activePointer.x - SW / 2) / (SW / 2), -1, 1);
    this.look += (want - this.look) * Math.min(1, dt / 160);
    const pan = this.look;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
    g.imageSmoothingEnabled = false;
    g.fillStyle = "#12060f";
    g.fillRect(0, 0, SW, SH);
    const bg = this.pic(BG);
    const bx = Math.round(-36 - pan * 30);
    if (bg) g.drawImage(bg, 0, 0, bg.width, bg.height, bx, -20, SW + 72, SH + 40);
    const cx = POLE - pan * 44;
    // the spotlight on the pole
    g.save();
    g.globalCompositeOperation = "lighter";
    const cone = g.createLinearGradient(0, 0, 0, FLOOR);
    cone.addColorStop(0, "rgba(255,200,235,0.26)");
    cone.addColorStop(1, "rgba(255,120,200,0.05)");
    g.fillStyle = cone;
    g.beginPath();
    g.moveTo(cx - 26 + Math.sin(now / 900) * 14, 0);
    g.lineTo(cx + 26 + Math.sin(now / 900) * 14, 0);
    g.lineTo(cx + 190, FLOOR + 12);
    g.lineTo(cx - 190, FLOOR + 12);
    g.closePath();
    g.fill();
    g.restore();
    // whoever's dancing
    const d = this.w.dancer();
    if (d && d.active && d.visible) {
      const x = cx + (d.x - this.w.poleX) * 1.7;
      const at = this.body(d, x, FLOOR + 8, BIG);
      const bars = at ? closeupBars(d.texture.key, Number(d.frame.name)) : null;
      if (at && bars) {
        const k = BIG;
        for (const b of bars) {
          let x0 = b[0] - PAD;
          let x1 = b[2] + PAD;
          if (at.flip) [x0, x1] = [at.fw - x1, at.fw - x0];
          const rx = Math.round(at.x0 + x0 * k);
          const ry = Math.round(at.y0 + (b[1] - PAD) * k);
          const rw = Math.round((x1 - x0) * k);
          const rh = Math.round((b[3] - b[1] + PAD * 2) * k);
          g.fillStyle = "#000";
          g.fillRect(rx, ry, rw, rh);
          g.fillStyle = "#fff";
          g.font = `${Math.max(10, Math.min(rh - 6, rw / 5.2)) | 0}px Impact, sans-serif`;
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.fillText("CENSORED", rx + rw / 2, ry + rh / 2 + 1);
          g.textBaseline = "alphabetic";
        }
      }
    }
    // the name over the stage
    g.save();
    g.font = "34px Impact, sans-serif";
    g.textAlign = "center";
    g.shadowColor = "#ff3fa4";
    g.shadowBlur = 18 + Math.sin(now / 260) * 6;
    g.fillStyle = Math.sin(now / 1900) > 0.94 ? "#7a2a5a" : "#ffd1ec";
    g.fillText("THE WONKY POLE", SW / 2 - pan * 30, 46);
    g.restore();
    // Alistair, down the front on the left, and the backs of the lads' heads either side of you
    const ally = this.w.ally();
    if (ally && ally.active && ally.visible) this.body(ally, 150 - pan * 70, SH + 96 + Math.sin(now / 700) * 3, 5.6, "brightness(0.55)");
    const row = this.w.row().filter((o) => o.active && o.visible);
    const seats = [64, 300, 660, 836, 420, 560];
    row.slice(0, 4).forEach((o, i) => {
      this.body(o, seats[i] - pan * 96, SH + 208 + Math.sin(now / 520 + i * 1.7) * 4, 6.6, "brightness(0.4)");
    });
    // your hand, and what's in it
    const cash = this.pic(CASH);
    if (cash) g.drawImage(cash, 0, 0, cash.width, cash.height, Math.round(SW - cash.width * 2.6 - 30 + Math.cos(now / 800) * 6), Math.round(SH - cash.height * 2.6 + 44 + Math.sin(now / 640) * 6), Math.round(cash.width * 2.6), Math.round(cash.height * 2.6));
    // smoke and the dark round the edges
    const haze = g.createRadialGradient(SW / 2, SH * 0.46, 150, SW / 2, SH * 0.5, 620);
    haze.addColorStop(0, "rgba(40,0,30,0)");
    haze.addColorStop(1, "rgba(12,0,14,0.72)");
    g.fillStyle = haze;
    g.fillRect(0, 0, SW, SH);
    const p = this.w.prompt();
    if (p && p.visible && p.text) {
      g.font = "bold 14px monospace";
      g.textAlign = "center";
      const lines = p.text.split("\n");
      const wide = Math.max(...lines.map((l) => g.measureText(l).width)) + 20;
      g.fillStyle = "rgba(0,0,0,0.8)";
      g.fillRect(SW / 2 - wide / 2, SH - 40 - lines.length * 18, wide, lines.length * 18 + 10);
      g.fillStyle = "#fff";
      lines.forEach((l, i) => g.fillText(l, SW / 2, SH - 26 - (lines.length - 1 - i) * 18));
    }
    if (this.since < 7000) {
      g.globalAlpha = Math.min(1, (7000 - this.since) / 800);
      g.font = "bold 13px monospace";
      g.textAlign = "center";
      g.fillStyle = "rgba(0,0,0,0.6)";
      g.fillRect(SW / 2 - 200, 62, 400, 22);
      g.fillStyle = "#fde68a";
      g.fillText("FIRST PERSON  ·  the front row  ·  P for the room", SW / 2, 78);
      g.globalAlpha = 1;
    }
    this.tex.refresh();
  }
}
