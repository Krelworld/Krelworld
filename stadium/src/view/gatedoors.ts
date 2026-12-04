// Gate doors seen to open (owner, 4 Dec: "There should also be animations of doors opening etc"). The staff door and
// the office door (one steel leaf) and the players' double doors go from shut to open over a few frames, and back,
// with a sound each way, instead of flipping in one frame. The in-between pictures are made here, once, from the ones
// there already are: the shut leaf cut out and squashed towards its hinge, darker as it turns away from the light.
// (The side gate stands open by design: it starts open and never moves.)
import type Phaser from "phaser";

type Img = CanvasImageSource & { width: number; height: number };
interface Box { x: number; y: number; w: number; h: number }

/** Seconds from shut to open. */
const SWING = 0.28;
// door_shut.png: its leaf. door_open.png: the doorway it opens into (with the leaf drawn swung in at about 0.6 of its width).
const STEEL_LEAF: Box = { x: 18, y: 16, w: 31, h: 63 }, STEEL_HOLE: Box = { x: 18, y: 21, w: 29, h: 59 };
// door_players.png (96 x 96): the two leaves meeting in the middle, hung on the jambs at x 22 and 74.
const PL_L: Box = { x: 22, y: 29, w: 26, h: 57 }, PL_R: Box = { x: 48, y: 29, w: 26, h: 57 };
// staffdoor.png (116 x 120), the steel double doors with the card reader that stand in front of the staff door's gap.
const SD_L: Box = { x: 23, y: 28, w: 35, h: 78 }, SD_R: Box = { x: 58, y: 28, w: 35, h: 78 };
// turnstile_shut.png / turnstile_open.png (192 x 160): the two flaps, hung on the posts at x 81 and 111.
const TS_L: Box = { x: 81, y: 105, w: 15, h: 19 }, TS_R: Box = { x: 96, y: 105, w: 15, h: 19 };
/** How far across each frame's leaf still reaches, and how lit it is. */
const STEEL_K: [number, number][] = [[0.82, 0.18], [0.62, 0.4]], PL_K: [number, number][] = [[0.7, 0.15], [0.42, 0.35], [0.16, 0.55]];

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const c = cv.getContext("2d")!; c.imageSmoothingEnabled = false; return [cv, c];
}
/** A leaf cut from `src` drawn `k` of its width into `to`, hung on its left (or right) edge, darkened by `dark`. */
function leaf(c: CanvasRenderingContext2D, src: Img, from: Box, to: Box, k: number, dark: number, right = false) {
  const w = Math.max(2, Math.round(to.w * k)), x = right ? to.x + to.w - w : to.x;
  c.drawImage(src, from.x, from.y, from.w, from.h, x, to.y, w, to.h);
  c.fillStyle = `rgba(6,8,16,${dark})`; c.fillRect(x, to.y, w, to.h);
  c.fillStyle = "rgba(8,10,20,0.9)"; c.fillRect(right ? x : x + w - 1, to.y, 1, to.h); // its edge, catching no light
}

export class GateDoors {
  /** How open each gate's picture is (0 shut, 1 open), and when it was last drawn. */
  private p = new Map<string, number>();
  private seen = new Map<string, number>();
  private made = false;

  /** The picture for a door this frame, given whether its gate is open: the plain picture when it's still, an
   *  in-between while it moves. `sound` is told when it starts to open and when it bangs shut. */
  pick(tm: Phaser.Textures.TextureManager, gate: string, kind: string, open: boolean, now: number, sound: (open: boolean) => void): string {
    const players = kind === "door_players", ts = kind === "turnstile", sd = kind === "staffdoor";
    if (!this.made) this.make(tm);
    if (!tm.exists(players ? "k-door_p3" : ts ? "k-turnstile_mid" : sd ? "k-staffdoor_3" : "k-door_s2")) return ts ? (open ? "k-turnstile_open" : "k-turnstile_shut") : `k-${kind}`;
    const was = this.p.get(gate), seen = this.seen.get(gate) ?? 0;
    this.seen.set(gate, now);
    // First sight (or back on the screen after a couple of seconds): as it is, no swing and no sound. (Not sooner: a
    // slow phone draws a frame every few hundred milliseconds, and each frame moves it at most a tenth of a second on.)
    let p = was === undefined || now - seen > 2000 ? (open ? 1 : 0) : was;
    const dt = Math.min(0.1, (now - seen) / 1000);
    if (open && p < 1) { if (p === 0) sound(true); p = Math.min(1, p + dt / SWING); }
    else if (!open && p > 0) { p = Math.max(0, p - dt / SWING); if (p === 0) sound(false); }
    this.p.set(gate, p);
    if (ts) return p <= 0 ? "k-turnstile_shut" : p >= 1 ? "k-turnstile_open" : "k-turnstile_mid";
    if (players || sd) { const b = players ? "k-door_p" : "k-staffdoor_"; return p <= 0 ? `k-${kind}` : p < 0.34 ? `${b}1` : p < 0.67 ? `${b}2` : `${b}3`; }
    return p <= 0 ? "k-door_shut" : p >= 1 ? "k-door_open" : p < 0.5 ? "k-door_s1" : "k-door_s2";
  }

  /** Make the in-between pictures (before the 3D world gathers the pictures on to its sheets, so they go too). */
  make(tm: Phaser.Textures.TextureManager) {
    if (this.made) return;
    this.made = true;
    const img = (k: string) => (tm.exists(k) ? (tm.get(k).getSourceImage() as Img) : null);
    const shut = img("k-door_shut"), opened = img("k-door_open"), pl = img("k-door_players");
    try {
      if (shut && opened) STEEL_K.forEach(([k, dark], i) => {
        const [cv, c] = canvas(opened.width, opened.height);
        c.drawImage(opened, 0, 0);
        leaf(c, shut, STEEL_LEAF, STEEL_HOLE, k, dark);
        tm.addCanvas(`k-door_s${i + 1}`, cv);
      });
      const double = (src: Img, L: Box, R: Box, name: string) => PL_K.forEach(([k, dark], i) => {
        const [cv, c] = canvas(src.width, src.height), x0 = L.x, x1 = R.x + R.w, y0 = L.y, h = L.h;
        c.drawImage(src, 0, 0);
        // The corridor behind: dark, the strip lights' glow on its floor coming out to the step.
        c.fillStyle = "#11131d"; c.fillRect(x0, y0, x1 - x0, h);
        const g = c.createLinearGradient(0, y0 + h * 0.45, 0, y0 + h); g.addColorStop(0, "rgba(254,246,157,0)"); g.addColorStop(1, "rgba(254,236,140,0.85)");
        c.fillStyle = g; c.fillRect(x0, y0 + Math.round(h * 0.45), x1 - x0, h - Math.round(h * 0.45));
        c.fillStyle = "rgba(220,230,240,0.5)"; c.fillRect(x0 + 8, y0 + 3, x1 - x0 - 16, 1);
        leaf(c, src, L, L, k, dark);
        leaf(c, src, R, R, k, dark, true);
        tm.addCanvas(`${name}${i + 1}`, cv);
      });
      if (pl) double(pl, PL_L, PL_R, "k-door_p");
      const sdi = img("k-staffdoor");
      if (sdi) double(sdi, SD_L, SD_R, "k-staffdoor_");
      // The turnstile's flaps half folded back to their posts.
      const tsS = img("k-turnstile_shut"), tsO = img("k-turnstile_open");
      if (tsS && tsO) {
        const [cv, c] = canvas(tsO.width, tsO.height);
        c.drawImage(tsO, 0, 0);
        leaf(c, tsS, TS_L, TS_L, 0.5, 0.2); leaf(c, tsS, TS_R, TS_R, 0.5, 0.2, true);
        tm.addCanvas("k-turnstile_mid", cv);
      }
    } catch (e) { console.warn("door frames failed", e); }
  }
}
