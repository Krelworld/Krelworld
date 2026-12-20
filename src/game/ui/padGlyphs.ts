import Phaser from "phaser";
import { padFor } from "../systems/padbinds";

/**
 * Controller button icons (Xbox layout: the W3C "standard" pad, which PlayStation pads report too), drawn once on a
 * canvas the first time one is asked for. Only ever asked for while a pad is connected, so with no controller nothing
 * here runs and no texture is made.
 *   0 A · 1 B · 2 X · 3 Y · 4 LB · 5 RB · 6 LT · 7 RT · 8 View · 9 Start · 10 L3 · 11 R3 · 12-15 d-pad ↑↓←→
 */
const SIZE = 64;
const FACE: Record<number, { letter: string; fill: string; ink: string }> = {
  0: { letter: "A", fill: "#3fb950", ink: "#ffffff" },
  1: { letter: "B", fill: "#e5534b", ink: "#ffffff" },
  2: { letter: "X", fill: "#2f81f7", ink: "#ffffff" },
  3: { letter: "Y", fill: "#e3b341", ink: "#1f1300" },
};
const SHOULDER: Record<number, string> = { 4: "LB", 5: "RB", 6: "LT", 7: "RT" };

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number | [number, number, number, number]) {
  const [tl, tr, br, bl] = Array.isArray(r) ? r : [r, r, r, r];
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, ink = "#ffffff") {
  ctx.font = `bold ${size}px Impact, "Arial Black", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  if (ink === "#ffffff") ctx.strokeText(text, x, y + 1);
  ctx.fillStyle = ink;
  ctx.fillText(text, x, y + 1);
}

function draw(ctx: CanvasRenderingContext2D, b: number) {
  const c = SIZE / 2;
  ctx.clearRect(0, 0, SIZE, SIZE);
  const face = FACE[b];
  if (face) {
    // a round face button: coloured, with a dark rim and a little shine
    ctx.beginPath();
    ctx.arc(c, c + 2, 27, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(c, c, 26, 0, Math.PI * 2);
    ctx.fillStyle = face.fill;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#0b0614";
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(c - 7, c - 11, 11, 6, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fill();
    label(ctx, face.letter, c, c, 34, face.ink);
    return;
  }
  const sh = SHOULDER[b];
  if (sh) {
    const trigger = b >= 6;
    // bumpers: a wide flat bar; triggers: taller, rounded on top
    const w = 58;
    const h = trigger ? 50 : 34;
    const x = (SIZE - w) / 2;
    const y = (SIZE - h) / 2;
    rounded(ctx, x, y + 2, w, h, trigger ? [20, 20, 6, 6] : [14, 14, 8, 8]);
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fill();
    rounded(ctx, x, y, w, h, trigger ? [20, 20, 6, 6] : [14, 14, 8, 8]);
    ctx.fillStyle = trigger ? "#374151" : "#4b5563";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#e5e7eb";
    ctx.stroke();
    label(ctx, sh, c, c, 26);
    return;
  }
  if (b === 8 || b === 9) {
    // View / Start: small round buttons with their marks
    ctx.beginPath();
    ctx.arc(c, c, 24, 0, Math.PI * 2);
    ctx.fillStyle = "#1f2937";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#e5e7eb";
    ctx.stroke();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    if (b === 9) {
      for (const dy of [-8, 0, 8]) {
        ctx.beginPath();
        ctx.moveTo(c - 11, c + dy);
        ctx.lineTo(c + 11, c + dy);
        ctx.stroke();
      }
    } else {
      ctx.strokeRect(c - 12, c - 9, 14, 11);
      ctx.strokeRect(c - 3, c - 2, 14, 11);
    }
    return;
  }
  if (b === 10 || b === 11) {
    // a stick seen from above, with "pressed in" rings
    ctx.beginPath();
    ctx.arc(c, c, 27, 0, Math.PI * 2);
    ctx.fillStyle = "#111827";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(c, c, 20, 0, Math.PI * 2);
    ctx.fillStyle = "#4b5563";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#e5e7eb";
    ctx.stroke();
    label(ctx, b === 10 ? "L3" : "R3", c, c, 22);
    return;
  }
  if (b >= 12 && b <= 15) {
    // the d-pad: a grey cross with the arm that matters lit up
    const arm = 18;
    const t = 9;
    const cross = () => {
      ctx.beginPath();
      ctx.moveTo(c - t, c - t - arm);
      ctx.lineTo(c + t, c - t - arm);
      ctx.lineTo(c + t, c - t);
      ctx.lineTo(c + t + arm, c - t);
      ctx.lineTo(c + t + arm, c + t);
      ctx.lineTo(c + t, c + t);
      ctx.lineTo(c + t, c + t + arm);
      ctx.lineTo(c - t, c + t + arm);
      ctx.lineTo(c - t, c + t);
      ctx.lineTo(c - t - arm, c + t);
      ctx.lineTo(c - t - arm, c - t);
      ctx.lineTo(c - t, c - t);
      ctx.closePath();
    };
    cross();
    ctx.fillStyle = "#374151";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#0b0614";
    ctx.stroke();
    const [dx, dy] = [[0, -1], [0, 1], [-1, 0], [1, 0]][b - 12];
    const ax = c + dx * (t + arm / 2 + 1);
    const ay = c + dy * (t + arm / 2 + 1);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(ax - t + 2, ay - t + 2, 2 * t - 4, 2 * t - 4);
    ctx.beginPath();
    ctx.moveTo(ax + dx * 6, ay + dy * 6);
    ctx.lineTo(ax - dy * 5 - dx * 3, ay - dx * 5 - dy * 3);
    ctx.lineTo(ax + dy * 5 - dx * 3, ay + dx * 5 - dy * 3);
    ctx.closePath();
    ctx.fillStyle = "#111827";
    ctx.fill();
    return;
  }
  // anything else (a pad's own extra buttons): a plain disc with its number
  ctx.beginPath();
  ctx.arc(c, c, 24, 0, Math.PI * 2);
  ctx.fillStyle = "#374151";
  ctx.fill();
  label(ctx, String(b), c, c, 22);
}

/** The texture key for a button's icon (made on first use). */
export function padGlyph(scene: Phaser.Scene, b: number): string {
  const key = `padglyph_${b}`;
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, SIZE, SIZE);
  if (!tex) return key;
  draw(tex.getContext(), b);
  tex.refresh();
  return key;
}

/** The icon for the first pad button bound to an action, or null if nothing is bound to it. */
export function actionGlyph(scene: Phaser.Scene, action: string): string | null {
  const b = padFor(action)[0];
  return b === undefined ? null : padGlyph(scene, b);
}
