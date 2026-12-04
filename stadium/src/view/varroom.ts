// The VAR room (owner, 4 Dec: "sometimes there should be scenes where var is being checked that an England player,
// if on coke, runs into the var room and kills the people checking it"). football/varraid.ts sends him; this shows
// what he does there, side on, on its own 400 x 240 canvas over the game (like the drain): the two of them at their
// screens with their backs to the door, the door going in, the knife, the screens going red, and him turning round.
// About seven seconds; a tap ends it.
import { assetURL } from "./packs";
import { report } from "./health";

const W = 400, H = 240, FLOOR = 228, A_X = 168, B_X = 258, DOOR_X = 350;
export type Cell = { img: CanvasImageSource; sx: number; sy: number; sw: number; sh: number };
export interface VarHooks {
  /** A frame of a sheet: "man" (the England player) or "off" (a VAR official), by direction (0 S .. 4 N .. 6 W). */
  cell: (who: "man" | "off", sheet: string, dir: number, frame: number) => Cell | null;
  frames: (who: "man" | "off", sheet: string) => number;
  play: (clip: string, vol?: number) => void;
  done: () => void;
}
interface Drop { x: number; y: number; vx: number; vy: number }

export class VarRoom {
  open = false;
  private host: HTMLDivElement;
  private cv: HTMLCanvasElement;
  private cx: CanvasRenderingContext2D;
  private stain: HTMLCanvasElement;
  private sx: CanvasRenderingContext2D;
  private bg = new Image();
  private cap: HTMLDivElement;
  private t0 = 0;
  private raf = 0;
  private drops: Drop[] = [];
  private fired = new Set<string>();
  private name = "";

  constructor(private hooks: VarHooks) {
    this.host = document.createElement("div");
    Object.assign(this.host.style, { position: "fixed", inset: "0", zIndex: "60", background: "#000", display: "none" });
    this.cv = document.createElement("canvas"); this.cv.width = W; this.cv.height = H;
    // (On a phone held upright the whole room is a strip with men ten pixels tall: it is drawn bigger than the
    // screen, cut to the part with the officials and the door. Filmed 4 Dec.)
    const wide = "min(165vw, 166vh)";
    Object.assign(this.cv.style, { position: "absolute", left: `calc(50vw - ${wide} * 0.64)`, top: "45%", transform: "translateY(-50%)", width: wide, imageRendering: "pixelated" });
    this.host.style.overflow = "hidden";
    this.host.appendChild(this.cv);
    this.cx = this.cv.getContext("2d")!; this.cx.imageSmoothingEnabled = false;
    this.stain = document.createElement("canvas"); this.stain.width = W; this.stain.height = H;
    this.sx = this.stain.getContext("2d")!;
    this.cap = document.createElement("div");
    Object.assign(this.cap.style, { position: "absolute", left: "50%", top: "max(14px, env(safe-area-inset-top))", transform: "translateX(-50%)", color: "#e8e0c0", font: '700 16px "Barlow", system-ui, sans-serif', textShadow: "2px 2px 0 #000", textAlign: "center", width: "90%" });
    this.host.appendChild(this.cap);
    this.host.addEventListener("pointerdown", () => this.end());
    document.body.appendChild(this.host);
    this.bg.src = assetURL("scenes/var_bg.png");
  }

  start(name: string): void {
    if (this.open) return;
    this.open = true; this.name = name; this.fired.clear(); this.drops = [];
    this.sx.clearRect(0, 0, W, H);
    this.host.style.display = "block";
    this.cap.textContent = "THE VAR ROOM · CHECK IN PROGRESS";
    this.t0 = performance.now();
    const loop = () => { if (!this.open) return; try { this.draw(performance.now() - this.t0); } catch (err) { report("varroom", String(err), {}, err); this.end(); return; } this.raf = requestAnimationFrame(loop); };
    loop();
  }
  end(): void {
    if (!this.open) return;
    this.open = false; cancelAnimationFrame(this.raf);
    this.host.style.display = "none";
    this.hooks.done();
  }

  private once(k: string, f: () => void): void { if (!this.fired.has(k)) { this.fired.add(k); f(); } }
  private burst(x: number, y: number, n: number, dir: number): void {
    for (let i = 0; i < n; i++) this.drops.push({ x, y, vx: dir * (30 + Math.random() * 120) + (Math.random() - 0.5) * 60, vy: -60 - Math.random() * 140 });
  }
  /** Blood across the screens: red, wet, a long smear. */
  private onScreens(x: number): void {
    const s = this.sx;
    for (let i = 0; i < 14; i++) {
      s.fillStyle = Math.random() < 0.5 ? "rgba(150,8,8,0.85)" : "rgba(110,0,0,0.9)";
      const px = x + (Math.random() - 0.5) * 90, py = 92 + Math.random() * 60, r = 2 + Math.random() * 7;
      s.fillRect(Math.round(px), Math.round(py), Math.round(r), Math.round(r));
      s.fillRect(Math.round(px + r / 3), Math.round(py), 1, Math.round(6 + Math.random() * 20));
    }
  }
  private put(c: Cell | null, x: number, scale = 1): void {
    if (!c) return;
    const w = c.sw * scale, h = c.sh * scale;
    // (The cell's feet are 76 px down an 88 px cell.)
    this.cx.drawImage(c.img, c.sx, c.sy, c.sw, c.sh, Math.round(x - w / 2), Math.round(FLOOR - h * (76 / 88)), Math.round(w), Math.round(h));
  }
  private anim(who: "man" | "off", sheet: string, dir: number, t: number, ms: number, hold = true): Cell | null {
    const n = Math.max(1, this.hooks.frames(who, sheet)), f = Math.min(n - 1, Math.floor((Math.max(0, t) / ms) * n));
    return this.hooks.cell(who, sheet, dir, hold ? f : f % n);
  }

  private draw(t: number): void {
    const c = this.cx, h = this.hooks;
    c.fillStyle = "#000"; c.fillRect(0, 0, W, H);
    if (this.bg.complete) c.drawImage(this.bg, 0, 0, W, H);
    // The door: flung open at 0.7 s, a black gap and him in it.
    if (t > 700) { c.fillStyle = "#050505"; c.fillRect(DOOR_X - 16, 86, 34, 122); this.once("door", () => { h.play("barrier_clang", 1); h.play("crowd_ooh", 0.2); this.cap.textContent = `${this.name.toUpperCase()} HAS COME TO HELP WITH THE CHECK`; }); }
    c.drawImage(this.stain, 0, 0);
    // The officials: at their screens, backs to the room, until he gets to each.
    const B_HIT = 1750, A_HIT = 2950;
    this.put(t < B_HIT ? h.cell("off", "rot", 4, 0) : this.anim("off", "fall", 4, t - B_HIT, 700), B_X);
    this.put(t < A_HIT ? h.cell("off", "rot", 4, 0) : this.anim("off", "fall", 6, t - A_HIT, 700), A_X);
    // Him.
    let mx = DOOR_X, cell: Cell | null = null;
    const walk = (from: number, to: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); mx = from + (to - from) * k; cell = h.cell("man", "walk", 6, Math.floor(t / 90) % Math.max(1, h.frames("man", "walk"))); };
    if (t < 700) cell = null;
    else if (t < 1500) walk(DOOR_X, B_X + 22, 700, 1500);
    else if (t < 2150) { mx = B_X + 22; cell = this.anim("man", "stab", 6, t - 1500, 600); }
    else if (t < 2700) walk(B_X + 22, A_X + 22, 2150, 2700);
    else if (t < 5700) { mx = A_X + 22; cell = this.anim("man", "stab", 6, (t - 2700) % 600, 600); }
    else { mx = A_X + 22; cell = h.cell("man", "rot", 0, 0); }
    if (cell) this.put(cell, mx, 1.05);
    // The knife going in: the first of each, then again and again at the one on the floor.
    if (t > B_HIT) this.once("b", () => { this.burst(B_X, 170, 40, -1); this.onScreens(B_X); h.play("stab", 1); h.play("gasp", 0.7); h.play("gore_spurt", 0.9); });
    if (t > A_HIT) this.once("a", () => { this.burst(A_X, 172, 40, -1); this.onScreens(A_X); h.play("stab", 1); h.play("flesh_rip", 0.8); this.cap.textContent = "VAR: CHECKING"; });
    for (let k = 1; k <= 4; k++) if (t > A_HIT + k * 600) this.once(`a${k}`, () => { this.burst(A_X, 205, 22, k % 2 ? -1 : 1); if (k % 2) this.onScreens(A_X - 30 + k * 15); h.play("stab", 0.8); if (k === 2) h.play("gore_spurt", 0.7); });
    if (t > 5700) this.once("done", () => { this.cap.textContent = "VAR: CHECK COMPLETE"; h.play("crowd_ooh", 0.3); });
    // Blood in the air, and where it lands.
    const dt = 1 / 60;
    this.drops = this.drops.filter((d) => {
      d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 420 * dt;
      if (d.y >= FLOOR - 2 || d.x < 0 || d.x > W) { this.sx.fillStyle = "rgba(120,6,6,0.9)"; this.sx.fillRect(Math.round(d.x), Math.round(Math.min(d.y, FLOOR - 1)), 3, 2); return false; }
      c.fillStyle = "#a30d0d"; c.fillRect(Math.round(d.x), Math.round(d.y), 2, 2);
      return true;
    });
    // In and out of black.
    const fade = t < 250 ? 1 - t / 250 : t > 6600 ? Math.min(1, (t - 6600) / 400) : 0;
    if (fade > 0) { c.fillStyle = `rgba(0,0,0,${fade})`; c.fillRect(0, 0, W, H); }
    if (t > 7000) this.end();
  }
}
