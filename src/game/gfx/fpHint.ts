import Phaser from "phaser";
import { FONT } from "../ui/theme";
import { padGlyph } from "../ui/padGlyphs";
import { FP_KEY } from "./firstPerson";

/** Shown once a sitting. */
let shown = false;

const W = 286;
const H = 40;
const KEY = "fp_hint";

/**
 * The first top-down room of a sitting: a few seconds of "this key gives you first person", and then it's gone for
 * good. Returns a way to take it down early (the key got pressed). Drawn onto one small picture, not a Text object, so
 * it draws nothing from Math.random.
 */
export function fpHint(sc: Phaser.Scene, already: boolean, pad: boolean): (() => void) | null {
  if (shown) return null;
  shown = true;
  // (it's on already: the view says for itself how to get back)
  if (already) return null;
  if (sc.textures.exists(KEY)) sc.textures.remove(KEY);
  const tex = sc.textures.createCanvas(KEY, W, H);
  if (!tex) return null;
  const g = tex.getContext();
  const round = (x: number, y: number, w: number, h: number, r: number) => {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };
  round(0.5, 0.5, W - 1, H - 1, 9);
  g.fillStyle = "rgba(9, 12, 24, 0.86)";
  g.fill();
  g.strokeStyle = "rgba(250, 204, 21, 0.75)";
  g.lineWidth = 1;
  g.stroke();
  // the keycap
  round(10, 7, 26, 26, 5);
  g.fillStyle = "#cbd5e1";
  g.fill();
  round(11, 8, 24, 22, 4);
  g.fillStyle = "#f8fafc";
  g.fill();
  g.fillStyle = "#0f172a";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `bold 16px ${FONT}`;
  g.fillText(FP_KEY, 23, 19.5);
  g.textAlign = "left";
  g.fillStyle = "#f8fafc";
  g.font = `bold 14px ${FONT}`;
  if (pad) {
    // a controller has no button spare for it: it's a switch in Settings
    g.fillText("First person", 46, 13);
    g.font = `12px ${FONT}`;
    g.fillStyle = "#cbd5e1";
    // (Start pauses: that one is fixed, button 9)
    const start = padGlyph(sc, 9);
    let x = 46;
    g.fillText("or", x, 28);
    x += g.measureText("or ").width;
    if (start && sc.textures.exists(start)) {
      g.drawImage(sc.textures.get(start).getSourceImage() as CanvasImageSource, x, 19, 17, 17);
      x += 21;
    } else {
      g.fillText("Pause", x, 28);
      x += g.measureText("Pause ").width;
    }
    g.fillText("\u203a Settings \u203a First person view", x, 28);
  } else {
    g.fillText("First person view", 46, 13);
    g.font = `12px ${FONT}`;
    g.fillStyle = "#cbd5e1";
    g.fillText("play this room through your own eyes", 46, 28);
  }
  tex.refresh();
  const img = sc.add.image(480, 132, KEY).setScrollFactor(0).setDepth(4900).setAlpha(0);
  let gone = false;
  const off = (ms: number) => {
    if (gone) return;
    gone = true;
    sc.tweens.killTweensOf(img);
    sc.tweens.add({ targets: img, alpha: 0, y: img.y - 6, duration: ms, onComplete: () => img.destroy() });
  };
  sc.tweens.add({ targets: img, alpha: 1, y: { from: 124, to: 132 }, delay: 700, duration: 260, ease: "Quad.out" });
  const t = sc.time.delayedCall(6200, () => off(600));
  sc.events.once("shutdown", () => {
    gone = true;
    t.remove();
  });
  return () => off(160);
}
