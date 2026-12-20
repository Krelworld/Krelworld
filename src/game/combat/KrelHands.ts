import Phaser from "phaser";
import { synth } from "../audio/Synth";
import { hasVfx } from "../gfx/Vfx";
import { isMobile } from "../mobile/flag";
import { bit, cutEdge, prop, stick, type Bit } from "./KrelArt";
import type { KrelCtx } from "./KrelFinishers";

/**
 * The MANUAL Kreltalities: pick MANUAL (Kreltality.ts asks) and one of these comes up at random, and every blow is
 * yours. Each one is five presses (K, Space, Enter, a click, a tap, or Ⓐ on a pad), or a few rounds of mashing.
 * Nothing happens until you press (after a few seconds it goes without you, so the show never stalls). The victim's
 * own sprite is cut into head, torso, arms and legs where it stands, so it's them coming apart, whoever they are; and
 * the ones done to a face have that boss's own face drawn through every stage of it, in a panel beside the action.
 *
 * Gore only: there is no tame version of these, so they are never offered with the gore off. They have no drawn
 * close-up either (the close-ups are one blow each; these are five), so the stage plays straight through.
 */
export const HANDS = ["gunned", "carved", "stomped", "screwed", "megastab", "boned", "throttled", "curbed", "peeled"] as const;
export type Hands = (typeof HANDS)[number];
export const HANDS_NAMES: Record<Hands, string> = {
  gunned: "FIRING SQUAD OF ONE!",
  carved: "CARVED UP!",
  stomped: "STOMPED FLAT!",
  screwed: "SCREWDRIVER!",
  megastab: "MEGA STAB!",
  boned: "BONE BREAKER!",
  throttled: "THROTTLED!",
  curbed: "CURB STOMP!",
  peeled: "PEELED!",
};
/** What the chooser calls them, and the word on the press prompt. */
export const HANDS_PICK: Record<Hands, { label: string; verb: string }> = {
  gunned: { label: "BLASTER", verb: "SHOOT" },
  carved: { label: "BLADE", verb: "SLASH" },
  stomped: { label: "BOOT", verb: "STOMP" },
  screwed: { label: "SCREWDRIVER", verb: "STAB" },
  megastab: { label: "KNIFE", verb: "STAB" },
  boned: { label: "BARE HANDS", verb: "SNAP" },
  throttled: { label: "BARE HANDS", verb: "SQUEEZE" },
  curbed: { label: "KERB", verb: "STOMP" },
  peeled: { label: "POTATO PEELER", verb: "PEEL" },
};
const BLOWS = 5;
/**
 * Their own drawn effects (PixelLab), fetched when one of these starts (they're in no other scene, so they aren't in
 * the art list): frame width, frame height, frames, frames a second, and where the effect "happens" in the frame.
 */
const HFX: Record<string, [number, number, number, number, number, number]> = {
  // a blade's cut: a steel crescent sweeping down the right-hand side, blood flung off it
  krel_slash: [76, 102, 10, 18, 0.355, 0.402],
  // everything that was in a head, going everywhere
  krel_headpop: [90, 80, 14, 15, 0.467, 0.325],
  // a stomp's splash along the floor, both ways
  krel_stomp: [111, 27, 10, 16, 0.486, 0.63],
  // a round coming out the far side: a cone of it, to the right
  krel_exit: [126, 89, 10, 16, 0.032, 0.247],
};

/**
 * The last thing they see: the tool itself, turning through a real arc across a strip of the screen before the final
 * blow. Rendered from models (the blaster's is the first-person one; the blade and the boot were built for this):
 * 256 x 72 a picture, 8 of them, one above the next.
 */
const CUT: Partial<Record<Hands, string>> = { gunned: "krel_cut_gun", carved: "krel_cut_blade", stomped: "krel_cut_boot", screwed: "krel_cut_blade", megastab: "krel_cut_blade", curbed: "krel_cut_boot" };
/**
 * A boss's own face through what's done to it (PixelLab, drawn from their VS portrait): thirteen 128px pictures in a
 * row, fetched when one of these starts on that boss. Anyone not listed simply has no panel.
 */
const MAN_FACES = new Set(["krozno", "krandall", "hoard", "cronster", "drongus1", "drongus2", "troll", "pudding_demon", "flatmate", "rival", "jam", "rik", "flirt", "lantern", "fruity", "tank", "reinhardt"]);
/** as they were; a screwdriver in one eye, both eyes gone, the face caved in; a knife through it, the hole it left; throttled red, blue, eyes out; the jaw broken, the head in two; skinned, and the skull that was under it */
const MF = { base: 0, s1: 1, s2: 2, s3: 3, m1: 4, m2: 5, t1: 6, t2: 7, t3: 8, c1: 9, c2: 10, p1: 11, p2: 12 } as const;
const mix = (a: number, b: number, k: number) => {
  const ch = (sh: number) => Math.round(((a >> sh) & 255) + (((b >> sh) & 255) - ((a >> sh) & 255)) * k);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
};
const CUT_W = 256;
const CUT_H = 72;
const CUT_N = 8;

type Part = Phaser.GameObjects.Image;
type Obj = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform;

export async function runHands(c: KrelCtx, which: Hands, io: { skipping(): boolean; skip(): void }) {
  const { sc, cam, body, D, keep, act, me } = c;
  const T = c.tg;
  const f = c.fig;
  // real sizes: HD art is drawn at a fraction of the scale it's given, so read the scale back
  const sA = Math.abs(body.scaleX);
  const Wf = c.fw * sA;
  const Hf = c.fh * sA;
  const W = (f.u1 - f.u0) * Wf;
  const H = (f.v1 - f.v0) * Hf;
  const bx = body.x;
  const by = body.y;
  const top = by - Hf / 2 + f.v0 * Hf;
  const floor = top + H;
  /** the figure's left edge on screen (a flipped sprite's frame runs right to left) */
  const left = T.flip ? bx + Wf / 2 - f.u1 * Wf : bx - Wf / 2 + f.u0 * Wf;
  const cx = left + W / 2;
  /** figure fractions (u across the screen from its left, v down from its top) to the world */
  const X = (u: number) => left + u * W;
  const Y = (v: number) => top + v * H;
  const shakeK = c.calm ? 0.4 : 1;
  const vid = T.id ?? T.key.replace(/^(bossanim_|boss_|p_|krelvic_)/, "");
  const faceKey = MAN_FACES.has(vid) ? `krelman_${vid}` : null;
  // their drawn effects: asked for now, in by the first blow (one that isn't simply isn't drawn)
  if (!sc.load.isLoading()) {
    let any = false;
    for (const [key, d] of Object.entries(HFX)) {
      if (sc.textures.exists(key)) continue;
      sc.load.spritesheet(key, `art/vfx/${key}.png`, { frameWidth: d[0], frameHeight: d[1] });
      any = true;
    }
    const cut = CUT[which];
    if (cut && !sc.textures.exists(cut)) {
      sc.load.spritesheet(cut, `art/vfx/${cut}.png`, { frameWidth: CUT_W, frameHeight: CUT_H });
      any = true;
    }
    if (faceKey && which !== "gunned" && which !== "carved" && which !== "stomped" && !sc.textures.exists(faceKey)) {
      sc.load.spritesheet(faceKey, `art/krel/man/${vid}.png`, { frameWidth: 128, frameHeight: 128 });
      any = true;
    }
    if (which === "peeled") {
      for (const k of ["kp_peeler", "kp_peelings"]) {
        if (sc.textures.exists(k)) continue;
        sc.load.image(k, `art/krel/${k}.png`);
        any = true;
      }
    }
    if (any) sc.load.start();
  }
  /** The strip: it slides in on a slant, the tool swings through it, and it's gone on a white frame. Nothing at all if you're skipping. */
  const cutIn = async () => {
    const key = CUT[which];
    if (!key || io.skipping() || !sc.textures.exists(key)) return;
    sc.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    const kz = 1 / cam.zoom;
    const S = 3.75;
    const tilt = -5;
    const rad = Phaser.Math.DegToRad(tilt);
    const bh = CUT_H * S;
    const all: (Phaser.GameObjects.Rectangle | Phaser.GameObjects.Sprite)[] = [];
    /** (things fixed to the screen still take the camera's zoom, about its middle: so everything is laid out there and shrunk back) */
    const fix = <T extends Phaser.GameObjects.Rectangle | Phaser.GameObjects.Sprite>(o: T, dx: number, dy: number, depth: number) => {
      o.setPosition(480 + dx * kz, 270 + dy * kz).setScale(o.scaleX * kz, o.scaleY * kz).setScrollFactor(0).setDepth(D + depth).setAngle(tilt);
      keep(o);
      all.push(o);
      return o;
    };
    fix(sc.add.rectangle(0, 0, 1400, bh, 0x07070b), 0, 0, 11);
    // speed along it
    const lines = Array.from({ length: 9 }, (_, i) => {
      const y = ((i + 0.5) / 9 - 0.5) * bh * 0.9;
      const l = fix(sc.add.rectangle(0, 0, 180 + Math.random() * 260, i % 3 ? 2 : 4, 0xffffff, 0.1 + Math.random() * 0.16), -700 - Math.random() * 500 - Math.sin(rad) * y, y, 11.1);
      sc.tweens.add({ targets: l, x: l.x + 2200 * kz, y: l.y + 2200 * kz * Math.tan(rad), duration: 300 + Math.random() * 160, repeat: 1 });
      return l;
    });
    const pic = fix(sc.add.sprite(0, 0, key, 0).setScale(S), 0, 0, 11.2);
    for (const s of [-1, 1]) {
      const d = (s * bh) / 2;
      const ex = -Math.sin(rad) * d;
      const ey = Math.cos(rad) * d;
      fix(sc.add.rectangle(0, 0, 1400, 9, 0x000000), ex, ey, 11.3);
      fix(sc.add.rectangle(0, 0, 1400, 5, 0xdc2626), ex, ey, 11.4);
      fix(sc.add.rectangle(0, 0, 1400, 1.5, 0xffffff, 0.85), ex, ey, 11.5);
    }
    const still = all.filter((o) => !lines.includes(o as Phaser.GameObjects.Rectangle));
    for (const o of still) o.x -= 150 * kz;
    sc.tweens.add({ targets: still, x: `+=${150 * kz}`, duration: 110, ease: "Cubic.out" });
    synth.play("krel_cine", 0.7);
    for (let i = 0; i < CUT_N && !io.skipping(); i++) {
      pic.setFrame(i);
      await c.wait(i < CUT_N - 2 ? 46 : 70);
    }
    if (!io.skipping()) {
      sc.tweens.add({ targets: pic, scaleX: pic.scaleX * 1.12, scaleY: pic.scaleY * 1.12, duration: 110, ease: "Quad.out" });
      await c.wait(110);
      c.flash();
    }
    for (const o of all) {
      sc.tweens.killTweensOf(o);
      o.destroy();
    }
  };
  /** One of them, played once at (x, y) and gone. Null until its sheet is in. */
  const hfx = (key: keyof typeof HFX & string, x: number, y: number, scale: number, o: { angle?: number; flipX?: boolean; depth?: number; fps?: number } = {}) => {
    if (!sc.textures.exists(key)) return null;
    const d = HFX[key];
    if (!sc.anims.exists(key)) {
      sc.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
      sc.anims.create({ key, frames: sc.anims.generateFrameNumbers(key, { start: 0, end: d[2] - 1 }), frameRate: d[3], repeat: 0 });
    }
    const sp = keep(sc.add.sprite(x, y, key, 0).setOrigin(o.flipX ? 1 - d[4] : d[4], d[5]).setScale(scale).setDepth(o.depth ?? D + 6.6));
    if (o.flipX) sp.setFlipX(true);
    if (o.angle) sp.setAngle(o.angle);
    sp.play({ key, frameRate: o.fps ?? d[3] });
    sp.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sp.destroy());
    return sp;
  };

  // ------------------------------------------------------------------ pieces
  /** A rectangle of the victim (figure fractions, as seen on screen) as its own image, exactly where it sits. */
  const part = (u0: number, v0: number, u1: number, v1: number, depth = D + 3, alt?: string): Part => {
    const tex = sc.textures.get(alt ?? T.key);
    // (an `alt` texture is that one frame and nothing else, so its pieces are cut from its corner)
    const base = alt ? { sourceIndex: 0, cutX: 0, cutY: 0 } : tex.get(T.frame);
    // screen fractions -> frame pixels (shared edges round the same way, so neighbours meet with no gap)
    const fu = (u: number) => f.u0 + (T.flip ? 1 - u : u) * (f.u1 - f.u0);
    const pxU = (u: number) => Math.round(fu(u) * c.fw);
    const pxV = (v: number) => Math.round((f.v0 + v * (f.v1 - f.v0)) * c.fh);
    const xa = Math.min(pxU(u0), pxU(u1));
    const xb = Math.max(pxU(u0), pxU(u1));
    const ya = pxV(v0);
    const yb = pxV(v1);
    const w = Math.max(1, xb - xa);
    const h = Math.max(1, yb - ya);
    const nm = `krelhand:${String(T.frame)}:${xa},${ya},${w},${h}`;
    if (!tex.has(nm)) tex.add(nm, base.sourceIndex, base.cutX + xa, base.cutY + ya, w, h);
    const px = T.flip ? bx + Wf / 2 - (xa + w / 2) * sA : bx - Wf / 2 + (xa + w / 2) * sA;
    const py = by - Hf / 2 + (ya + h / 2) * sA;
    return keep(sc.add.image(px, py, alt ?? T.key, nm).setScale(T.scale).setFlipX(T.flip).setDepth(depth));
  };
  /**
   * Them with the skin off: the frame they're standing in redrawn as raw muscle (dark reds down the fibres, pale
   * sinew between), as a texture of its own, so whoever they are it's their own shape under there. Null if the
   * frame can't be read.
   */
  const flayed = (): string | null => {
    const nm = `krelflay:${T.key}:${String(T.frame)}`;
    if (sc.textures.exists(nm)) return nm;
    try {
      const src = sc.textures.get(T.key);
      const fr = src.get(T.frame);
      const w = c.fw;
      const h = c.fh;
      const ct = sc.textures.createCanvas(nm, w, h);
      if (!ct) return null;
      const g = ct.getContext();
      g.drawImage(fr.source.image as CanvasImageSource, fr.cutX, fr.cutY, w, h, 0, 0, w, h);
      const d = g.getImageData(0, 0, w, h);
      const px = d.data;
      // a fibre is a pixel or so of the art across, whatever size it's drawn at
      const fb = Math.max(1, Math.round(((f.u1 - f.u0) * w) / 40));
      const lum = (i: number) => (px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11) / 255;
      const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && px[(y * w + x) * 4 + 3] >= 40;
      // their own light and shade, stretched to the full range (a dark coat still has a shape under it)
      let lo = 1;
      let hi = 0;
      for (let i = 0; i < px.length; i += 4) {
        if (px[i + 3] < 40) continue;
        const l = lum(i);
        lo = Math.min(lo, l);
        hi = Math.max(hi, l);
      }
      const span = Math.max(0.08, hi - lo);
      const out = new Uint8ClampedArray(px.length);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          if (px[i + 3] < 40) continue;
          out[i + 3] = 255;
          // the edge of them stays a dark line
          if (!solid(x - fb, y) || !solid(x + fb, y) || !solid(x, y - fb) || !solid(x, y + fb)) {
            out[i] = 64;
            out[i + 1] = 6;
            out[i + 2] = 12;
            continue;
          }
          const l = Math.pow((lum(i) - lo) / span, 0.8);
          // the fibres run down them, bowing
          const u = Math.floor((x + Math.sin(y / (fb * 9)) * fb * 2.2) / fb);
          const v = Math.floor(y / (fb * 5));
          const m = u % 2 ? 1 : 0.84;
          let r = (92 + 150 * l) * m;
          let gr = (10 + 50 * l) * m;
          let bl = (16 + 42 * l) * m;
          if (u % 5 === 0 && (v + u * 3) % 4 !== 0 && l > 0.3) {
            // sinew, between the bundles
            r += (255 - r) * 0.5;
            gr += (196 - gr) * 0.5;
            bl += (176 - bl) * 0.5;
          }
          out[i] = r;
          out[i + 1] = gr;
          out[i + 2] = bl;
        }
      px.set(out);
      g.putImageData(d, 0, 0);
      ct.refresh();
      const hd = (src.customData as { hd?: number } | undefined)?.hd;
      if (hd) (ct.customData as { hd?: number }).hd = hd;
      ct.setFilter(Phaser.Textures.FilterMode.NEAREST);
      return nm;
    } catch {
      return null;
    }
  };
  // where a person's joints are, near enough (anything else just comes apart in six)
  const NECK = 0.27;
  const HIP = 0.62;
  const ARM = 0.28;
  interface Body {
    head: Part;
    torso: Part;
    /** the arm on your side, and the far one */
    armN: Part;
    armF: Part;
    legN: Part;
    legF: Part;
  }
  /** The whole of them, in six pieces, standing just as they were. */
  const split = (): Body => {
    c.vic.release();
    sc.tweens.killTweensOf(body);
    body.setVisible(false);
    return {
      legF: part(0.5, HIP, 1, 1, D + 2.9),
      legN: part(0, HIP, 0.5, 1, D + 2.9),
      armF: part(1 - ARM, NECK, 1, HIP, D + 2.95),
      torso: part(ARM, NECK, 1 - ARM, HIP, D + 3),
      armN: part(0, NECK, ARM, HIP, D + 3.05),
      head: part(0, 0, 1, NECK, D + 3.1),
    };
  };
  /** Thrown: an arc under gravity, spinning, until it lands at landY. */
  const toss = (o: Obj, vx: number, vy: number, landY: number, spin = 0, onLand?: () => void) => {
    const x0 = o.x;
    const y0 = o.y;
    const a0 = o.angle;
    const g = 900;
    const disc = vy * vy + 2 * g * (landY - y0);
    const tt = disc > 0 ? (-vy + Math.sqrt(disc)) / g : 0.5;
    const p = { t: 0 };
    sc.tweens.add({ targets: p, t: tt, duration: tt * 1000, onUpdate: () => {
      o.setPosition(x0 + vx * p.t, y0 + vy * p.t + 0.5 * g * p.t * p.t);
      o.setAngle(a0 + spin * p.t);
    }, onComplete: () => onLand?.() });
  };
  /** A thrown piece landing: a wet thud, a splat, a little pool. */
  const lands = (o: Obj) => () => {
    synth.play("splat", 0.7);
    c.blood(o.x, floor - 2, 10, 0.7);
  };
  /** The raw end where a piece came off, stuck to what's left (and bleeding for a bit). */
  const stump = (on: Part, x: number, y: number, len: number, angle: number, ms = 700) => {
    const e = cutEdge(sc, on, x, y, len, { angle, depth: D + 3.2 });
    if (e) keep(e);
    const x0 = on.x;
    const y0 = on.y;
    const ev = sc.time.addEvent({ delay: 160, repeat: Math.max(1, Math.round(ms / 160)), callback: () => on.active && on.visible && c.blood(x + (on.x - x0), y + (on.y - y0), 8, 0.8) });
    sc.time.delayedCall(ms + 400, () => ev.remove());
  };
  const bitk = (b: Bit, x: number, y: number, size: number, depth = D + 5) => {
    const s = bit(sc, b, x, y, size, depth);
    return s ? keep(s) : null;
  };

  // ------------------------------------------------------------------ the show's furniture
  /** The name on a black band across the top (it makes way for KRELTALITY). */
  const cardBits: Phaser.GameObjects.GameObject[] = [];
  const card = () => {
    const kz = 1 / cam.zoom;
    const y = 270 - 185 * kz;
    const band = keep(sc.add.rectangle(480, y, 1100 * kz, 56 * kz, 0x000000, 0.85).setScrollFactor(0).setDepth(D + 55).setScale(0, 1));
    const edge = [-1, 1].map((s) => keep(sc.add.rectangle(480, y + s * 28 * kz, 1100 * kz, 3 * kz, 0xb91c1c).setScrollFactor(0).setDepth(D + 56).setScale(0, 1)));
    const t = keep(sc.add.text(480 - 500 * kz, y, HANDS_NAMES[which], { fontFamily: "Impact, sans-serif", fontSize: "40px", color: "#ef4444", stroke: "#000", strokeThickness: 7 }).setOrigin(0.5).setScrollFactor(0).setDepth(D + 57).setScale(kz).setAlpha(0));
    cardBits.push(band, ...edge, t);
    sc.tweens.add({ targets: [band, ...edge], scaleX: 1, duration: 220, ease: "Quad.out" });
    sc.tweens.add({ targets: t, x: 480, alpha: 1, duration: 320, delay: 120, ease: "Back.out" });
    synth.play("smash", 0.6);
  };
  /** A blade's cut hanging in the air: a crescent, bowed, thick in the middle and gone to nothing at the tips. */
  const crescent = (x: number, y: number, ang: number, len: number, col: number, alpha: number, add = false) => {
    const g = keep(sc.add.graphics({ x, y }).setAngle(ang).setDepth(D + 6.5));
    if (add) g.setBlendMode(Phaser.BlendModes.ADD);
    g.fillStyle(col, alpha);
    const n = 16;
    const pts: Phaser.Types.Math.Vector2Like[] = [];
    for (let i = 0; i <= n; i++) pts.push({ x: (i / n - 0.5) * len, y: -Math.sin((i / n) * Math.PI) * len * 0.2 });
    for (let i = n; i >= 0; i--) pts.push({ x: (i / n - 0.5) * len, y: -Math.sin((i / n) * Math.PI) * len * 0.11 });
    g.fillPoints(pts, true);
    return g;
  };
  /**
   * OVERKILL: they're dead, and for a couple of seconds you can keep going anyway. Every press is another one into
   * what's left (up to `max`), counted on screen.
   */
  const overkill = (hit: (n: number) => void, ms = 2300, max = 8) =>
    new Promise<void>((res) => {
      if (io.skipping()) return res();
      const kz = 1 / cam.zoom;
      const key = isMobile() ? "TAP" : sc.input.gamepad?.total ? "K / Ⓐ" : "K";
      const t = sc.add.text(480, 270 + 208 * kz, `[ ${key} ]  KEEP GOING!`, { fontFamily: "Impact, sans-serif", fontSize: "26px", color: "#fca5a5", stroke: "#000", strokeThickness: 6 }).setOrigin(0.5).setScrollFactor(0).setDepth(D + 58).setScale(kz);
      const cnt = keep(sc.add.text(480, 270 + 150 * kz, "", { fontFamily: "Impact, sans-serif", fontSize: "44px", color: "#ef4444", stroke: "#000", strokeThickness: 8 }).setOrigin(0.5).setScrollFactor(0).setDepth(D + 58).setScale(kz));
      const pulse = sc.tweens.add({ targets: t, alpha: 0.45, yoyo: true, repeat: -1, duration: 200 });
      const t0 = performance.now();
      let last = 0;
      let n = 0;
      let done = false;
      const fin = () => {
        if (done) return;
        done = true;
        pulse.remove();
        sc.input.keyboard?.off("keydown", onKey);
        sc.input.off("pointerdown", go);
        sc.input.gamepad?.off("down", onPad);
        auto.remove();
        watch.remove();
        t.destroy();
        sc.tweens.add({ targets: cnt, alpha: 0, delay: 500, duration: 250 });
        res();
      };
      const go = () => {
        const now = performance.now();
        if (done || now - t0 < 200 || now - last < 130) return;
        last = now;
        n++;
        hit(n);
        cnt.setText(`OVERKILL ×${n}`).setScale(kz * 1.35);
        sc.tweens.add({ targets: cnt, scale: kz, duration: 120, ease: "Quad.out" });
        if (n >= max) fin();
      };
      const onKey = (e: KeyboardEvent) => {
        if (!e.repeat && ["k", "K", " ", "Enter"].includes(e.key)) go();
      };
      const onPad = (_p: Phaser.Input.Gamepad.Gamepad, btn: Phaser.Input.Gamepad.Button) => {
        if (btn.index !== 1) go();
      };
      sc.input.keyboard?.on("keydown", onKey);
      sc.input.on("pointerdown", go);
      sc.input.gamepad?.on("down", onPad);
      const auto = sc.time.delayedCall(ms, fin);
      const watch = sc.time.addEvent({ delay: 80, loop: true, callback: () => io.skipping() && fin() });
    });
  /** The blow landing: the camera kicks. */
  const punch = (k = 0.02, ms = 170) => {
    cam.shake(ms, k * shakeK);
    if (c.calm) return;
    const z = cam.zoom;
    sc.tweens.add({ targets: cam, zoom: z * 1.05, duration: 55, yoyo: true, ease: "Quad.out" });
  };

  /**
   * Wait for the press. The prompt sits at the bottom of the screen with a pip for each blow; after `ms` with nothing
   * pressed it goes on its own. (Under a skip it doesn't wait at all.)
   */
  let blow = 0;
  const press = (last = false, ms = 3200) =>
    new Promise<void>((res) => {
      blow++;
      if (io.skipping()) return res();
      const kz = 1 / cam.zoom;
      const key = isMobile() ? "TAP" : sc.input.gamepad?.total ? "K / Ⓐ" : "K";
      const y = 270 + 205 * kz;
      const verb = last ? "FINISH THEM" : HANDS_PICK[which].verb;
      const bits: Phaser.GameObjects.GameObject[] = [];
      const t = sc.add.text(480, y, `[ ${key} ]  ${verb}!`, { fontFamily: "Impact, sans-serif", fontSize: last ? "38px" : "32px", color: last ? "#ef4444" : "#fde047", stroke: "#000", strokeThickness: 7 }).setOrigin(0.5).setScrollFactor(0).setDepth(D + 58).setScale(kz);
      bits.push(t);
      for (let i = 0; i < BLOWS; i++) bits.push(sc.add.rectangle(480 + (i - (BLOWS - 1) / 2) * 22 * kz, y + 30 * kz, 16 * kz, 7 * kz, i < blow - 1 ? 0xdc2626 : 0x3f3f46).setStrokeStyle(1.5 * kz, 0x000000).setScrollFactor(0).setDepth(D + 58));
      const pulse = sc.tweens.add({ targets: t, scale: kz * 1.1, yoyo: true, repeat: -1, duration: 260, ease: "Sine.inOut" });
      const t0 = performance.now();
      let done = false;
      const fin = () => {
        if (done) return;
        done = true;
        pulse.remove();
        sc.input.keyboard?.off("keydown", onKey);
        sc.input.off("pointerdown", onTap);
        sc.input.gamepad?.off("down", onPad);
        auto.remove();
        watch.remove();
        for (const o of bits) o.destroy();
        res();
      };
      // (a moment's grace, so the press that landed the last blow can't land this one too)
      const go = () => performance.now() - t0 > 110 && fin();
      const onKey = (e: KeyboardEvent) => {
        if (!e.repeat && ["k", "K", " ", "Enter"].includes(e.key)) go();
      };
      const onTap = () => go();
      const onPad = (_p: Phaser.Input.Gamepad.Gamepad, btn: Phaser.Input.Gamepad.Button) => {
        if (btn.index !== 1) go();
      };
      sc.input.keyboard?.on("keydown", onKey);
      sc.input.on("pointerdown", onTap);
      sc.input.gamepad?.on("down", onPad);
      const auto = sc.time.delayedCall(ms, fin);
      const watch = sc.time.addEvent({ delay: 80, loop: true, callback: () => io.skipping() && fin() });
    });
  /** The last blow's own word, big, over them (the finisher's name is on the band already). */
  const label = (word: string) => {
    const x = keep(sc.add.text(cx, top - H * 0.28, word, { fontFamily: "Impact, sans-serif", fontSize: "34px", color: "#fde047", stroke: "#000", strokeThickness: 7 }).setOrigin(0.5).setDepth(D + 10).setScale(0.3 / cam.zoom));
    sc.tweens.add({ targets: x, scale: 1 / cam.zoom, duration: 250, ease: "Back.out" });
    sc.tweens.add({ targets: x, alpha: 0, delay: 1300, duration: 300 });
  };
  /** Everything that came out of a head. */
  const headBits = (x: number, y: number, n: number, spread = 1) => c.organs(x, y, n, ["brain", "eyeball", "tooth", "shred", "ear", "meat", "bonebroken", "tooth"], spread);
  /** What's left of them keels over backwards (away from you), each piece turning about their feet. */
  const keel = (ps: Part[], ms = 650) => {
    const P = { x: cx + W * 0.2, y: floor };
    const st = ps.filter((p) => p.active && p.visible).map((p) => ({ p, dx: p.x - P.x, dy: p.y - P.y, a: p.angle }));
    const k = { t: 0 };
    return c.tw({ targets: k, t: 1, duration: ms, ease: "Quad.in", onUpdate: () => {
      const th = (Math.PI / 2) * k.t;
      const co = Math.cos(th);
      const si = Math.sin(th);
      for (const s of st) {
        s.p.setPosition(P.x + s.dx * co - s.dy * si, P.y + s.dx * si + s.dy * co - W * 0.3 * k.t);
        s.p.setAngle(s.a + 90 * k.t);
      }
    } } as Phaser.Types.Tweens.TweenBuilderConfig).then(() => {
      synth.play("bodies_land");
      c.fx("vfx_dust", P.x + H * 0.4, floor, 1.2);
      cam.shake(180, 0.008 * shakeK);
    });
  };
  // ------------------------------------------------------------------ for the newer ones
  /** Turn pieces about a joint (world x, y) by `deg`, together: a forearm about its elbow, a whole top half about the waist. */
  const hinge = (ps: Obj[], jx: number, jy: number, deg: number, ms = 110, ease = "Quad.out") => {
    const st = ps.filter((o) => o.active).map((o) => ({ o, dx: o.x - jx, dy: o.y - jy, a: o.angle }));
    const k = { t: 0 };
    return c.tw({ targets: k, t: 1, duration: ms, ease, onUpdate: () => {
      const th = Phaser.Math.DegToRad(deg * k.t);
      const co = Math.cos(th);
      const si = Math.sin(th);
      for (const q of st) {
        q.o.setPosition(jx + q.dx * co - q.dy * si, jy + q.dx * si + q.dy * co);
        q.o.setAngle(q.a + deg * k.t);
      }
    } } as Phaser.Types.Tweens.TweenBuilderConfig);
  };
  /** A wound that stays on the piece it's in: a dark slit with a raw rim. */
  const wound = (on: Part, x: number, y: number, w: number, h: number, angle = 0) => {
    const e = sc.add.ellipse(x, y, w, h, 0x450a0a).setStrokeStyle(0.6, 0xdc2626).setAngle(angle).setDepth(D + 3.2);
    return keep(stick(sc, e, on));
  };
  /** A word knocked out of them: SNAP!, CRACK! */
  const pop = (word: string, x: number, y: number, col = "#ffffff") => {
    const t = keep(sc.add.text(x, y, word, { fontFamily: "Impact, sans-serif", fontSize: "22px", color: col, stroke: "#000", strokeThickness: 5 }).setOrigin(0.5).setDepth(D + 9).setScale(0.2 / cam.zoom).setAngle((Math.random() - 0.5) * 28));
    sc.tweens.add({ targets: t, scale: 1 / cam.zoom, duration: 120, ease: "Back.out" });
    sc.tweens.add({ targets: t, y: y - 10, alpha: 0, delay: 420, duration: 260, onComplete: () => t.destroy() });
  };
  /** A screwdriver, tip at (x, y), handle out towards you. */
  const screwdriver = (x: number, y: number, len: number) => {
    const box = keep(sc.add.container(x, y).setDepth(D + 3.3));
    box.add(sc.add.rectangle(-len * 0.3, 0, len * 0.6, 1.2, 0xd1d5db).setStrokeStyle(0.4, 0x111111));
    box.add(sc.add.rectangle(-len * 0.8, 0, len * 0.42, 3.4, 0xfacc15).setStrokeStyle(0.6, 0x111111));
    box.add(sc.add.rectangle(-len * 0.8, 0, len * 0.42, 0.8, 0xa16207));
    return box.setAngle(-8);
  };
  /**
   * Their face, in a panel at the side, as it is after this blow (`frame`: MF). The first call slides it in; each
   * later one knocks it. Nothing if this boss has no pictures (or they aren't in yet), or under a skip.
   */
  let faceBox: Phaser.GameObjects.Container | null = null;
  let faceImg: Phaser.GameObjects.Image | null = null;
  let faceHit: Phaser.GameObjects.Rectangle | null = null;
  /** (things fixed to the screen still take the camera's zoom: laid out for the zoom these are played at) */
  const FKZ = 1 / 2.7;
  const face = (frame: number, side: 1 | -1 = 1) => {
    if (!faceKey || !sc.textures.exists(faceKey) || io.skipping()) return;
    if (!faceBox || !faceImg) {
      sc.textures.get(faceKey).setFilter(Phaser.Textures.FilterMode.NEAREST);
      const S = 1.6;
      const px = 128 * S;
      const x = 480 + side * 338 * FKZ;
      const g = sc.add.graphics();
      g.fillStyle(0x000000, 0.5).fillRect(-px / 2 - 2, -px / 2 + 4, px + 18, px + 42);
      g.fillStyle(0x09090b, 1).fillRect(-px / 2 - 8, -px / 2 - 8, px + 16, px + 46);
      g.fillStyle(0x450a0a, 1).fillRect(-px / 2, -px / 2, px, px);
      // rays behind them, out to the frame
      g.fillStyle(0x7f1d1d, 1);
      const edge = (a: number) => {
        const k = px / 2 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
        return { x: Math.cos(a) * k, y: Math.sin(a) * k };
      };
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const p0 = edge(a);
        const p1 = edge(a + 0.2);
        g.fillTriangle(0, 0, p0.x, p0.y, p1.x, p1.y);
      }
      faceImg = sc.add.image(0, 0, faceKey, frame).setScale(S);
      faceHit = sc.add.rectangle(0, 0, px, px, 0xffffff, 0);
      const rim = sc.add.rectangle(0, 0, px, px).setStrokeStyle(4, 0xdc2626);
      const nm = sc.add.text(0, px / 2 + 16, T.name.toUpperCase(), { fontFamily: "Impact, sans-serif", fontSize: "30px", color: "#fca5a5" }).setOrigin(0.5);
      if (nm.width > px) nm.setScale(px / nm.width);
      faceBox = keep(sc.add.container(x + side * 280 * FKZ, 270 - 6 * FKZ, [g, faceImg, faceHit, rim, nm]).setScrollFactor(0).setDepth(D + 10.5).setScale(FKZ).setAngle(side * 3));
      sc.tweens.add({ targets: faceBox, x, duration: 220, ease: "Back.out" });
      cardBits.push(faceBox);
      return;
    }
    if (String(faceImg.frame.name) === String(frame)) return;
    faceImg.setFrame(frame);
    if (faceHit) {
      faceHit.setAlpha(0.85);
      sc.tweens.add({ targets: faceHit, alpha: 0, duration: 220 });
    }
    faceBox.setScale(FKZ * 1.16);
    sc.tweens.add({ targets: faceBox, scale: FKZ, duration: 170, ease: "Quad.out" });
    sc.tweens.add({ targets: faceBox, angle: faceBox.angle + (Math.random() < 0.5 ? -4 : 4), duration: 55, yoyo: true });
  };
  /** (it rattles while you're at them) */
  const faceShake = (k = 1) => {
    if (faceImg) sc.tweens.add({ targets: faceImg, x: (Math.random() - 0.5) * 7 * k, y: (Math.random() - 0.5) * 5 * k, duration: 40, yoyo: true });
  };
  /**
   * MASH: a bar to fill. Every press is a notch (`need` of them fill it); left alone it fills itself in `ms`, so the
   * show never stalls. `step` hears how full it is, and whether that was you.
   */
  const mash = (verb: string, step: (v: number, yours: boolean) => void, o: { need?: number; ms?: number; last?: boolean } = {}) =>
    new Promise<void>((res) => {
      blow++;
      if (io.skipping()) {
        step(1, false);
        return res();
      }
      const need = o.need ?? 9;
      const ms = o.ms ?? 4600;
      const kz = 1 / cam.zoom;
      const key = isMobile() ? "TAP" : sc.input.gamepad?.total ? "K / Ⓐ" : "K";
      const y = 270 + 196 * kz;
      const t = sc.add.text(480, y, `[ MASH ${key} ]  ${verb}!`, { fontFamily: "Impact, sans-serif", fontSize: o.last ? "36px" : "30px", color: o.last ? "#ef4444" : "#fde047", stroke: "#000", strokeThickness: 7 }).setOrigin(0.5).setScrollFactor(0).setDepth(D + 58).setScale(kz);
      const back = sc.add.rectangle(480, y + 32 * kz, 226 * kz, 14 * kz, 0x18181b).setStrokeStyle(2 * kz, 0x000000).setScrollFactor(0).setDepth(D + 58);
      const bar = sc.add.rectangle(480 - 110 * kz, y + 32 * kz, 220 * kz, 8 * kz, 0xdc2626).setOrigin(0, 0.5).setScrollFactor(0).setDepth(D + 59).setScale(0.001, 1);
      const t0 = performance.now();
      let v = 0;
      let last = 0;
      let done = false;
      const fin = () => {
        if (done) return;
        done = true;
        sc.input.keyboard?.off("keydown", onKey);
        sc.input.off("pointerdown", go);
        sc.input.gamepad?.off("down", onPad);
        auto.remove();
        for (const q of [t, back, bar]) q.destroy();
        res();
      };
      const set = (nv: number, yours: boolean) => {
        if (done) return;
        v = Math.min(1, nv);
        bar.setScale(Math.max(0.001, v), 1);
        step(v, yours);
        if (v >= 1) fin();
      };
      const go = () => {
        const now = performance.now();
        if (done || now - t0 < 110 || now - last < 45) return;
        last = now;
        t.setScale(kz * 1.14);
        sc.tweens.add({ targets: t, scale: kz, duration: 80 });
        set(v + 1 / need, true);
      };
      const onKey = (e: KeyboardEvent) => {
        if (!e.repeat && ["k", "K", " ", "Enter"].includes(e.key)) go();
      };
      const onPad = (_p: Phaser.Input.Gamepad.Gamepad, btn: Phaser.Input.Gamepad.Button) => {
        if (btn.index !== 1) go();
      };
      sc.input.keyboard?.on("keydown", onKey);
      sc.input.on("pointerdown", go);
      sc.input.gamepad?.on("down", onPad);
      const auto = sc.time.addEvent({ delay: 120, loop: true, callback: () => (io.skipping() ? fin() : set(v + 120 / ms, false)) });
    });
  /** A blade through the air and through them: the drawn cut if it's in, and what comes off it. */
  const swipe = (x: number, y: number, len: number, upright: boolean, big = false) => {
    synth.play("swing3", 0.9);
    synth.play("flesh_rip", 0.9);
    hfx("krel_slash", x, y, (len / 60) * (big ? 1.15 : 1), { angle: upright ? 0 : -72 });
    c.blood(x, y, big ? 50 : 24, big ? 1.6 : 1.2, true);
    punch(big ? 0.03 : 0.018);
  };
  /** A boot in the chest, and over they go: flat on their back along the floor, feet where they stood, head at the far end. */
  const floorThem = async () => {
    await c.tw({ targets: me, x: left - 18, duration: 240 });
    void act.play("kick", { fps: 24 });
    await c.wait(430);
    synth.play("punch_big");
    punch(0.02);
    c.fx("vfx_impact", cx, Y(0.42), 1, { depth: D + 7 });
    const b = split();
    const all = [b.legF, b.legN, b.armF, b.torso, b.armN, b.head];
    const st = all.map((q) => ({ q, dx: q.x - cx, dy: q.y - floor }));
    const k = { t: 0 };
    await c.tw({ targets: k, t: 1, duration: 360, ease: "Quad.in", onUpdate: () => {
      const th = (Math.PI / 2) * k.t;
      const co = Math.cos(th);
      const si = Math.sin(th);
      for (const q of st) {
        q.q.setPosition(cx + q.dx * co - q.dy * si, floor + q.dx * si + q.dy * co - W * 0.5 * k.t);
        q.q.setAngle(90 * k.t);
      }
    } } as Phaser.Types.Tweens.TweenBuilderConfig);
    synth.play("bodies_land");
    c.fx("vfx_dust", cx + H * 0.5, floor, 1.4);
    cam.shake(200, 0.01 * shakeK);
    return { b, hx: cx + H * (1 - NECK * 0.5), hy: floor - W * 0.5, neckX: cx + H * (1 - NECK) };
  };

  // the camera comes right in: this one's about them
  cam.pan(cx - W * 0.35, top + H * 0.52, 450, "Sine.easeInOut");
  cam.zoomTo(2.7, 450);
  await c.wait(480);
  card();
  // (taps are blows here, so the way out is a button of its own, top right; Esc and Ⓑ skip too)
  {
    const kz = 1 / cam.zoom;
    const sk = keep(sc.add.text(480 + 462 * kz, 270 - 250 * kz, isMobile() ? "SKIP ▸" : "SKIP (ESC) ▸", { fontFamily: "monospace", fontSize: "13px", color: "#e5e7eb", fontStyle: "bold", backgroundColor: "#000000aa", padding: { x: 10, y: 8 } }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(D + 59).setScale(kz).setInteractive({ useHandCursor: true }));
    sk.on("pointerdown", () => io.skip());
  }

  switch (which) {
    // ------------------------------------------------------------ the blaster: a piece a shot
    case "gunned": {
      // gun up, and held there
      void act.play("ray", { frames: [0, 4], hold: true });
      await c.tw({ targets: me, x: left - W * 0.55 - 14, duration: 260 });
      await c.wait(260);
      const b = split();
      const muzzle = () => ({ x: me.x + me.displayWidth * 0.36, y: me.y - me.displayHeight * 0.04 });
      const shot = (tx: number, ty: number, big = false) => {
        const m = muzzle();
        synth.play(big ? "gun_sniper" : "gun_pistol");
        synth.play("shot_thump", 0.8);
        c.fx("vfx_muzzle", m.x + 6, m.y, big ? 1.3 : 1, { depth: D + 7 });
        // the round, for a frame or two: a hot streak from the barrel to where it hits
        const len = Math.hypot(tx - m.x, ty - m.y);
        const tr = keep(sc.add.rectangle(m.x, m.y, len, big ? 3 : 2, 0xfff3b0).setOrigin(0, 0.5).setAngle(Phaser.Math.RadToDeg(Math.atan2(ty - m.y, tx - m.x))).setDepth(D + 6).setBlendMode(Phaser.BlendModes.ADD));
        sc.tweens.add({ targets: tr, alpha: 0, scaleY: 0.2, duration: 90, onComplete: () => tr.destroy() });
        sc.tweens.add({ targets: me, x: me.x - 3, duration: 45, yoyo: true });
        c.fx("vfx_impact", tx, ty, big ? 1.2 : 0.9, { depth: D + 7 });
        // out the back of them
        c.blood(tx + 8, ty, big ? 60 : 26, big ? 1.8 : 1.3);
        if (!hfx("krel_exit", tx + 2, ty, big ? 1.15 : 0.8)) c.fx("vfx_bloodspray", tx + 10, ty, 0.9, { depth: D + 6, angle: 90 });
        punch(big ? 0.035 : 0.02);
        if (hasVfx(sc, "vfx_sparks")) c.fx("vfx_sparks", m.x + 4, m.y, 0.5, { depth: D + 7 });
      };
      const jolt = (ps: Part[]) => ps.forEach((p) => p.active && sc.tweens.add({ targets: p, x: p.x + 3, duration: 40, yoyo: true }));

      // 1: the far arm
      await press();
      shot(X(0.86), Y(0.36));
      toss(b.armF, 190, -210, floor - 3, 620, lands(b.armF));
      stump(b.torso, X(1 - ARM), Y(0.36), H * 0.13, -90);
      jolt([b.torso, b.head, b.armN]);
      await c.wait(240);
      // 2: the near one
      await press();
      shot(X(0.14), Y(0.36));
      toss(b.armN, -70, -300, floor - 3, -700, lands(b.armN));
      stump(b.torso, X(ARM), Y(0.36), H * 0.13, 90);
      jolt([b.torso, b.head]);
      await c.wait(240);
      // 3: a kneecap, and down they go on the other one
      await press();
      shot(X(0.7), Y(0.8));
      synth.play("bonecrack");
      toss(b.legF, 150, -150, floor - 3, 500, lands(b.legF));
      c.bones(X(0.7), Y(0.8), 2);
      {
        const drop = H * (1 - HIP) * 0.5;
        for (const p of [b.torso, b.head]) sc.tweens.add({ targets: p, y: p.y + drop, duration: 220, ease: "Bounce.out" });
        // the leg that's left folds under them
        sc.tweens.add({ targets: b.legN, y: b.legN.y + drop * 0.5, angle: T.flip ? 60 : -60, duration: 220, ease: "Quad.in" });
        await c.wait(300);
        synth.play("bodies_land", 0.6);
        // 4: the gut
        await press();
        const gy = Y(0.5) + drop;
        shot(cx, gy);
        const hole = prop(sc, "kp_wound_belly", cx, gy, { w: W * 0.34, depth: D + 3.2 });
        if (hole) keep(stick(sc, hole, b.torso));
        for (let i = 0; i < 4; i++) c.guts(cx + 6, gy, (i - 1.5) * 0.35, 80 + Math.random() * 70);
        c.organs(cx + 6, gy, 5, ["gutrope", "guts", "liver", "kidney", "shred"], 0.8);
        jolt([b.torso, b.head]);
        await c.wait(280);
        // 5: the head
        await press(true);
        await cutIn();
        c.slow(0.4);
        const hy = Y(NECK * 0.5) + drop;
        shot(cx, hy, true);
        c.flash();
        b.head.setVisible(false);
        c.fx("vfx_gore", cx + 10, hy, 1.3, { depth: D + 7 });
        hfx("krel_headpop", cx, hy, 1.7, { depth: D + 7.1 });
        headBits(cx, hy, 9, 1.1);
        c.bones(cx, hy, 3);
        c.blood(cx, hy, 90, 2, true);
        // (the stump goes where the neck is now: they're on their knees)
        const st = prop(sc, "kp_neckstump", cx, Y(NECK) + drop, { w: W * 0.4, oy: 0.28, depth: D + 3.15 });
        if (st) keep(stick(sc, st, b.torso));
        c.fountain(cx, Y(NECK) + drop, 1500);
        label("HEADSHOT!");
        await c.wait(520);
        c.slow(1);
        await overkill(() => {
          shot(cx + (Math.random() - 0.5) * W * 0.3, Y(0.44) + drop + (Math.random() - 0.5) * H * 0.2);
          jolt([b.torso]);
          if (Math.random() < 0.5) c.organs(cx, Y(0.45) + drop, 2, ["shred", "meat", "bonebroken", "guts"], 0.8);
        });
        await keel([b.torso, b.legN]);
      }
      await c.wait(700);
      break;
    }

    // ------------------------------------------------------------ the blade: a piece a swing
    case "carved": {
      await c.tw({ targets: me, x: left - 15, duration: 260 });
      await c.wait(160);
      const b = split();
      /** One swing: the lad's own, and the cut it leaves in the air. Resolves as it lands. */
      const slash = async (x: number, y: number, ang: number, big = false) => {
        void act.play("katana", { fps: big ? 20 : 26 });
        synth.play("swing2");
        await c.wait(big ? 200 : 150);
        synth.play("swing3", 0.9);
        synth.play("flesh_rip", 0.9);
        const len = W * (big ? 1.5 : 1.1);
        // the cut, drawn: a steel crescent with the blood coming off it (a plain bright crescent until its sheet is in)
        const flat = Math.abs(ang) < 20 || Math.abs(ang) > 160;
        const k = (len / 60) * (big ? 1.15 : 1);
        const drawnCut = hfx("krel_slash", x, y, k, { angle: flat ? -72 : ang === 90 ? 0 : ang < 0 ? 8 : -8, flipX: !flat && ang < 0 });
        for (const [col, al, d, add] of [[0xb91c1c, 0.85, 30, false], [0xffffff, 0.95, 0, true]] as [number, number, number, boolean][]) {
          if (drawnCut) break;
          const s = crescent(x, y + len * 0.1, ang, len, col, al, add).setScale(0.15, add ? 1 : 1.25);
          sc.tweens.add({ targets: s, scaleX: 1, duration: 70, delay: d, ease: "Quad.out" });
          sc.tweens.add({ targets: s, alpha: 0, duration: 170, delay: 90 + d, onComplete: () => s.destroy() });
        }
        c.blood(x, y, big ? 50 : 24, big ? 1.6 : 1.2, true);
        punch(big ? 0.03 : 0.018);
      };
      // 1: the near arm, up and over
      await press();
      await slash(X(ARM), Y(0.34), -70);
      toss(b.armN, -90, -330, floor - 3, -760, lands(b.armN));
      stump(b.torso, X(ARM), Y(0.36), H * 0.13, 90);
      await c.wait(200);
      // 2: the far one
      await press();
      await slash(X(1 - ARM), Y(0.34), 70);
      toss(b.armF, 170, -300, floor - 3, 680, lands(b.armF));
      stump(b.torso, X(1 - ARM), Y(0.36), H * 0.13, -90);
      await c.wait(200);
      // 3: through at the hips. The top half comes down beside the bottom half.
      await press();
      await slash(cx, Y(HIP), 0, true);
      {
        const drop = H * (1 - HIP);
        const e = cutEdge(sc, b.torso, cx, Y(HIP), W * 0.46, { body: true, depth: D + 3.2 });
        if (e) keep(e);
        for (const p of [b.torso, b.head]) sc.tweens.add({ targets: p, x: p.x + W * 0.55, y: p.y + drop, duration: 380, ease: "Bounce.out" });
        await c.wait(140);
        // the legs stand there a moment, then go over
        for (const [p, a] of [[b.legN, -86], [b.legF, -80]] as [Part, number][]) sc.tweens.add({ targets: p, angle: a, x: p.x - H * 0.14, y: floor - W * 0.14, duration: 420, delay: 260, ease: "Quad.in" });
        c.organs(cx, Y(HIP), 4, ["gutrope", "guts", "shred", "meat"], 0.7);
        await c.wait(420);
        synth.play("bodies_land", 0.7);
        const tx = cx + W * 0.55;
        // 4: opened up
        await press();
        await slash(tx, Y(0.48) + drop, 90);
        const hole = prop(sc, "kp_wound_belly", tx, Y(0.48) + drop, { w: W * 0.34, depth: D + 3.2 });
        if (hole) keep(stick(sc, hole, b.torso));
        const pile = prop(sc, "kp_gutpile", tx - W * 0.1, floor + 2, { w: W * 0.9, oy: 1, depth: D + 3.3 });
        if (pile) {
          keep(pile).setAlpha(0);
          sc.tweens.add({ targets: pile, alpha: 1, duration: 260 });
        }
        for (let i = 0; i < 5; i++) c.guts(tx, Y(0.5) + drop, Math.PI + (i - 2) * 0.4, 70 + Math.random() * 80);
        c.organs(tx, Y(0.5) + drop, 6, ["gutrope", "guts", "liver", "kidney", "shred", "meat"], 0.9);
        await c.wait(260);
        // 5: and the head
        await press(true);
        await cutIn();
        c.slow(0.4);
        await slash(tx, Y(NECK) + drop, 0, true);
        c.flash();
        const e2 = cutEdge(sc, b.head, tx, Y(NECK) + drop, W * 0.34, { depth: D + 3.3 });
        if (e2) keep(e2);
        toss(b.head, 60, -340, floor - H * NECK * 0.5, 540, () => {
          lands(b.head)();
          // it rolls
          sc.tweens.add({ targets: b.head, x: b.head.x + 26, angle: b.head.angle + 300, duration: 700, ease: "Quad.out" });
        });
        const st = prop(sc, "kp_neckstump", tx, Y(NECK) + drop, { w: W * 0.4, oy: 0.28, depth: D + 3.15 });
        if (st) keep(stick(sc, st, b.torso));
        c.fountain(tx, Y(NECK) + drop, 1700);
        label("HEAD OFF!");
        await c.wait(560);
        c.slow(1);
        await overkill((n) => {
          void slash(tx + (Math.random() - 0.5) * W * 0.3, Y(0.44) + drop + (Math.random() - 0.5) * H * 0.16, n % 2 ? 35 : -35);
          sc.time.delayedCall(160, () => c.organs(tx, Y(0.45) + drop, 2, ["shred", "meat", "gutrope", "finger"], 0.8));
        });
        // what's left sits a second, then goes over on its back
        await c.tw({ targets: b.torso, angle: 90, x: b.torso.x + H * 0.14, y: floor - W * 0.2, duration: 520, ease: "Quad.in" });
        synth.play("bodies_land");
      }
      await c.wait(800);
      break;
    }

    // ------------------------------------------------------------ the boot: put them down, then the head
    case "stomped": {
      // a boot in the chest first
      await c.tw({ targets: me, x: left - 18, duration: 240 });
      void act.play("kick", { fps: 24 });
      await c.wait(430);
      synth.play("punch_big");
      punch(0.02);
      c.fx("vfx_impact", cx, Y(0.42), 1, { depth: D + 7 });
      const b = split();
      const all = [b.legF, b.legN, b.armF, b.torso, b.armN, b.head];
      // over they go, flat on their back, head away from you
      const P = { x: cx, y: floor };
      const st = all.map((p) => ({ p, dx: p.x - P.x, dy: p.y - P.y }));
      const k = { t: 0 };
      await c.tw({ targets: k, t: 1, duration: 360, ease: "Quad.in", onUpdate: () => {
        const th = (Math.PI / 2) * k.t;
        const co = Math.cos(th);
        const si = Math.sin(th);
        for (const s of st) {
          s.p.setPosition(P.x + s.dx * co - s.dy * si, P.y + s.dx * si + s.dy * co - W * 0.5 * k.t);
          s.p.setAngle(90 * k.t);
        }
      } } as Phaser.Types.Tweens.TweenBuilderConfig);
      synth.play("bodies_land");
      c.fx("vfx_dust", cx + H * 0.5, floor, 1.4);
      cam.shake(200, 0.01 * shakeK);
      // lying along the floor now: feet at cx, the head out at the far end
      const hx = cx + H * (1 - NECK * 0.5);
      const hy = floor - W * 0.5;
      const neckX = cx + H * (1 - NECK);
      cam.pan(hx - W * 0.5, floor - H * 0.3, 360, "Sine.easeInOut");
      // and you stand over it
      act.walk();
      await c.tw({ targets: me, x: hx - 4, y: floor - 30 - W * 0.2, duration: 420 });
      act.idle();
      me.setDepth(D + 4);
      const meY = me.y;
      // (the head lies on its side: squashing it into the floor is squashing its width)
      const squash = (q: number) => {
        b.head.setScale(T.scale * q, T.scale * (1 + (1 - q) * 0.45));
        b.head.y = hy + (W * (1 - q)) / 2;
      };
      const stomp = async (n: number, lastOne = false) => {
        void act.play("stomp", { fps: lastOne ? 18 : 26 });
        await c.tw({ targets: me, y: meY - (lastOne ? 34 : 20), duration: lastOne ? 170 : 100, ease: "Quad.out" });
        await c.tw({ targets: me, y: meY, duration: lastOne ? 90 : 70, ease: "Quad.in" });
        synth.play("punch_big");
        synth.play("bonecrack", 0.9);
        synth.play(n % 2 ? "squelch" : "splat");
        punch(lastOne ? 0.04 : 0.022 + n * 0.003);
        c.fx("vfx_impact", hx, hy, 0.9 + n * 0.1, { depth: D + 7 });
        hfx("krel_stomp", hx, floor - 1, 0.9 + n * 0.14, { depth: D + 6.9 });
        c.blood(hx, floor - 3, 20 + n * 10, 1 + n * 0.2);
        headBits(hx, hy, 1 + n, 0.55 + n * 0.08);
        // the rest of them jumps
        for (const p of [b.legN, b.legF]) sc.tweens.add({ targets: p, angle: 90 - 12 - n * 2, y: p.y - 3, duration: 70, yoyo: true });
        for (const p of [b.torso, b.armN, b.armF]) sc.tweens.add({ targets: p, y: p.y - 2, duration: 60, yoyo: true });
      };
      const SQ = [0.8, 0.62, 0.46, 0.33];
      for (let n = 0; n < BLOWS - 1; n++) {
        await press();
        await stomp(n);
        squash(SQ[n]);
        await c.wait(150);
      }
      await press(true);
      await cutIn();
      c.slow(0.4);
      await stomp(4, true);
      c.flash();
      b.head.setVisible(false);
      const mush = prop(sc, "kp_splat_mush", hx, floor + 3, { w: W * 1.5, oy: 0.8, depth: D + 2.5 });
      if (mush) keep(mush);
      c.fx("vfx_gore", hx, hy, 1.4, { depth: D + 7 });
      c.fx("vfx_gore", hx + 8, hy - 4, 1, { depth: D + 7, flipX: true, delay: 90 });
      hfx("krel_headpop", hx, hy, 1.9, { depth: D + 7.1 });
      headBits(hx, hy, 10, 1.3);
      c.bones(hx, hy, 4);
      c.blood(hx, hy, 90, 2, true);
      bitk("bloodyskull", hx + 3, floor - 5, 12, D + 2.6);
      const nk = prop(sc, "kp_neckstump", neckX, hy, { w: W * 0.4, oy: 0.28, depth: D + 3.15 });
      if (nk) keep(nk).setAngle(90);
      c.fountain(neckX + 4, hy, 1500);
      label("POP!");
      await c.wait(560);
      c.slow(1);
      await overkill((n) => {
        void act.play("stomp", { fps: 30 });
        sc.tweens.add({ targets: me, y: meY - 14, duration: 70, yoyo: true, ease: "Quad.out", onComplete: () => {
          synth.play("punch_big", 0.8);
          synth.play(n % 2 ? "squelch" : "splat");
          punch(0.02);
          hfx("krel_stomp", hx - 6, floor - 1, 1.2, { depth: D + 6.9 });
          c.blood(hx - 6, floor - 3, 26, 1.3);
          c.organs(hx - 4, hy, 2, ["shred", "meat", "tooth", "bonebroken"], 0.7);
          for (const p of [b.torso, b.armN, b.armF, b.legN, b.legF]) sc.tweens.add({ targets: p, y: p.y - 2, duration: 50, yoyo: true });
        } });
      });
      await c.wait(500);
      break;
    }

    // ------------------------------------------------------------ the screwdriver: the eyes, the face, then the knife
    case "screwed": {
      await c.tw({ targets: me, x: left - 13, duration: 260 });
      await c.wait(140);
      const b = split();
      const all = [b.legF, b.legN, b.armF, b.torso, b.armN, b.head];
      const ey = Y(NECK * 0.45);
      const eyes = [X(0.4), X(0.6)];
      const L = W * 0.5;
      face(MF.base);
      /** One jab: his arm, the wet of it, their head knocked back. Resolves as it lands. */
      const jab = async (x: number, y: number, deep = false) => {
        void act.play("punch", { fps: deep ? 20 : 30 });
        synth.play("swing2", 0.7);
        await c.wait(deep ? 170 : 110);
        synth.play("squelch");
        synth.play("flesh_rip", 0.6);
        c.blood(x, y, deep ? 40 : 20, deep ? 1.5 : 1.1, true);
        c.fx("vfx_impact", x, y, 0.6, { depth: D + 7 });
        punch(deep ? 0.028 : 0.016);
        faceShake(2);
        sc.tweens.add({ targets: b.head, x: b.head.x + 3, duration: 50, yoyo: true });
      };
      // 1: one eye, and it stays in
      await press();
      await jab(eyes[0], ey, true);
      let drv: Phaser.GameObjects.Container | null = stick(sc, screwdriver(eyes[0], ey, L), b.head);
      face(MF.s1);
      c.organs(eyes[0], ey, 1, ["eyeball"], 0.7);
      wound(b.head, eyes[0], ey, W * 0.1, W * 0.12);
      await c.wait(280);
      // 2: out, and into the other
      await press();
      drv?.destroy();
      synth.play("flesh_rip", 0.7);
      c.blood(eyes[0], ey, 26, 1.3, true);
      await c.wait(90);
      await jab(eyes[1], ey, true);
      drv = stick(sc, screwdriver(eyes[1], ey, L), b.head);
      face(MF.s2);
      c.organs(eyes[1], ey, 2, ["eyeball2", "shred"], 0.8);
      wound(b.head, eyes[1], ey, W * 0.1, W * 0.12);
      await c.wait(280);
      // 3: and again, and again, until there's no face to put it in
      await press();
      drv?.destroy();
      drv = null;
      for (let i = 0; i < 6 && !io.skipping(); i++) {
        const x = X(0.34 + Math.random() * 0.32);
        const y = Y(NECK * (0.3 + Math.random() * 0.5));
        await jab(x, y);
        wound(b.head, x, y, W * 0.09, W * 0.07, Math.random() * 180);
        if (i % 2) headBits(x, y, 1, 0.6);
      }
      face(MF.s3);
      synth.play("bonecrack");
      b.head.setTint(0xd98a8a);
      wound(b.head, X(0.5), Y(NECK * 0.5), W * 0.34, NECK * H * 0.5);
      headBits(X(0.5), ey, 5, 0.9);
      c.bones(X(0.5), ey, 2);
      c.blood(X(0.5), ey, 50, 1.6, true);
      punch(0.03);
      await c.wait(320);
      // 4: the knife, from the collar to the belt
      await press();
      void act.play("katana", { fps: 24 });
      synth.play("swing2");
      await c.wait(160);
      swipe(cx, Y((NECK + HIP) / 2), H * 0.5, true);
      {
        const line = sc.add.rectangle(cx, Y((NECK + HIP) / 2), 1.6, H * (HIP - NECK) * 0.92, 0x450a0a).setStrokeStyle(0.5, 0xdc2626).setDepth(D + 3.2);
        keep(stick(sc, line, b.torso));
      }
      for (let i = 0; i < 4; i++) sc.time.delayedCall(i * 90, () => c.blood(cx, Y(NECK + (HIP - NECK) * (0.15 + i * 0.25)), 10, 0.9));
      await c.wait(300);
      // 5: and everything that was in there comes out
      await press(true);
      await cutIn();
      c.slow(0.4);
      void act.play("rip", { fps: 16 });
      await c.wait(230);
      synth.play("flesh_rip");
      synth.play("squelch");
      synth.play("splat");
      c.flash();
      punch(0.04);
      {
        const gy = Y(0.46);
        const cav = prop(sc, "kp_cavity", cx, gy, { w: W * 0.56, depth: D + 3.25 });
        if (cav) keep(stick(sc, cav, b.torso));
        for (let i = 0; i < 7; i++) c.guts(cx - 3, gy + H * 0.05, Math.PI + (i - 3) * 0.3, 70 + Math.random() * 90);
        c.organs(cx, gy, 12, ["heart", "lungs", "liver", "kidney", "gutrope", "guts", "heart2", "meat", "shred", "gutrope", "kidney", "guts"], 1.2);
        const pile = prop(sc, "kp_gutpile", left - W * 0.1, floor + 2, { w: W * 0.95, oy: 1, depth: D + 3.3 });
        if (pile) {
          keep(pile).setAlpha(0);
          sc.tweens.add({ targets: pile, alpha: 1, duration: 260 });
        }
        c.blood(cx, gy, 90, 2, true);
        c.fountain(cx, gy - H * 0.06, 1400);
        label("GUTTED!");
        await c.wait(560);
        c.slow(1);
        await overkill((n) => {
          void act.play("rip", { fps: 30 });
          synth.play(n % 2 ? "squelch" : "flesh_rip", 0.8);
          punch(0.015);
          c.guts(cx - 3, gy, Math.PI + (Math.random() - 0.5), 70 + Math.random() * 60);
          c.organs(cx, gy, 2, ["gutrope", "guts", "liver", "meat", "shred", "kidney"], 0.9);
          sc.tweens.add({ targets: [b.torso, b.head], x: "-=2", duration: 45, yoyo: true });
        });
      }
      await keel(all);
      await c.wait(700);
      break;
    }

    // ------------------------------------------------------------ the knife: through the face first, then everywhere else
    case "megastab": {
      await c.tw({ targets: me, x: left - 13, duration: 260 });
      await c.wait(140);
      const b = split();
      const all = [b.legF, b.legN, b.armF, b.torso, b.armN, b.head];
      const fx0 = X(0.48);
      const fy0 = Y(NECK * 0.5);
      const holes: { x: number; y: number }[] = [];
      face(MF.base);
      /** One stab: in to the hilt and out the back. `stay` leaves the knife in (and hands it back). */
      const stab = async (on: Part, x: number, y: number, o: { stay?: boolean; big?: boolean } = {}) => {
        void act.play("punch", { fps: o.big ? 18 : 32 });
        synth.play("swing3", 0.7);
        await c.wait(o.big ? 180 : 90);
        synth.play("flesh_rip", 0.9);
        synth.play(o.big ? "squelch" : "splat", 0.8);
        c.blood(x, y, o.big ? 46 : 18, o.big ? 1.6 : 1.1, true);
        if (!hfx("krel_exit", x + W * 0.16, y, o.big ? 0.9 : 0.55)) c.fx("vfx_bloodspray", x + 8, y, 0.7, { depth: D + 6, angle: 90 });
        punch(o.big ? 0.03 : 0.015);
        faceShake(o.big ? 2.5 : 1);
        sc.tweens.add({ targets: on, x: on.x + 2.5, duration: 40, yoyo: true });
        wound(on, x, y, W * 0.05, W * 0.13);
        holes.push({ x, y });
        const kn = prop(sc, "kp_knife", x + W * 0.14, y, { w: W * 0.8, ox: 1, depth: D + 3.3 });
        if (!kn) return null;
        keep(kn);
        if (o.stay) return stick(sc, kn, on);
        sc.tweens.add({ targets: kn, x: kn.x - W * 0.55, alpha: 0, delay: 70, duration: 110, onComplete: () => kn.destroy() });
        return null;
      };
      // 1: straight through the face, and left there
      await press();
      const kn = await stab(b.head, fx0, fy0, { stay: true, big: true });
      face(MF.m1);
      c.flash();
      await c.wait(320);
      // 2: and dragged out of it
      await press();
      void act.play("pull", { fps: 22 });
      await c.wait(150);
      synth.play("flesh_rip");
      synth.play("squelch");
      kn?.destroy();
      face(MF.m2);
      wound(b.head, fx0, fy0, W * 0.12, NECK * H * 0.72);
      b.head.setTint(0xe3a3a3);
      c.blood(fx0, fy0, 60, 1.8, true);
      c.fountain(fx0, fy0, 1000);
      headBits(fx0, fy0, 3, 0.8);
      punch(0.026);
      await c.wait(300);
      // 3: the chest, three times
      await press();
      for (let i = 0; i < 3 && !io.skipping(); i++) await stab(b.torso, cx + (i - 1) * W * 0.1, Y(0.33 + i * 0.045));
      await c.wait(200);
      // 4: the gut, to the hilt, and up
      await press();
      await stab(b.torso, cx, Y(0.54), { big: true });
      {
        const hole = prop(sc, "kp_wound_belly", cx, Y(0.52), { w: W * 0.34, depth: D + 3.2 });
        if (hole) keep(stick(sc, hole, b.torso));
        for (let i = 0; i < 4; i++) c.guts(cx - 3, Y(0.54), Math.PI + (i - 1.5) * 0.4, 70 + Math.random() * 70);
        c.organs(cx, Y(0.54), 5, ["gutrope", "guts", "liver", "kidney", "shred"], 0.8);
      }
      await c.wait(280);
      // 5: everywhere
      await press(true);
      await cutIn();
      for (let i = 0; i < 9 && !io.skipping(); i++) {
        const on = i % 3 === 2 ? b.head : b.torso;
        await stab(on, cx + (Math.random() - 0.5) * W * 0.36, on === b.head ? Y(NECK * (0.25 + Math.random() * 0.5)) : Y(0.32 + Math.random() * 0.28));
        if (i % 3 === 1) c.organs(cx, Y(0.45), 1, ["shred", "meat", "finger"], 0.7);
      }
      c.slow(0.4);
      // the last one down through the top of the skull
      void act.play("punch", { fps: 13 });
      await c.wait(240);
      synth.play("bonecrack");
      synth.play("squelch");
      c.flash();
      punch(0.04);
      {
        const tk = prop(sc, "kp_knife", X(0.5), Y(NECK * 0.62), { w: W * 0.8, ox: 1, depth: D + 3.3 });
        if (tk) keep(stick(sc, tk.setAngle(90), b.head));
      }
      headBits(X(0.5), Y(0.04), 8, 1.1);
      c.bones(X(0.5), Y(0.04), 2);
      c.blood(X(0.5), Y(0.04), 80, 2, true);
      c.fountain(X(0.5), Y(0.02), 1300);
      label("PIN CUSHION!");
      await c.wait(560);
      c.slow(1);
      await overkill(() => {
        void stab(b.torso, cx + (Math.random() - 0.5) * W * 0.36, Y(0.32 + Math.random() * 0.28));
        if (Math.random() < 0.5) c.organs(cx, Y(0.45), 2, ["shred", "meat", "gutrope", "guts"], 0.8);
      });
      // they stand there a second, leaking from all of it
      for (let i = 0; i < 8; i++) {
        const h = holes[Math.floor(Math.random() * holes.length)];
        sc.time.delayedCall(i * 70, () => c.blood(h.x, h.y, 8, 0.9));
      }
      await c.wait(560);
      await keel(all);
      await c.wait(700);
      break;
    }

    // ------------------------------------------------------------ bare hands: every big bone they've got
    case "boned": {
      await c.tw({ targets: me, x: left - 12, duration: 260 });
      await c.wait(140);
      c.vic.release();
      sc.tweens.killTweensOf(body);
      body.setVisible(false);
      // arms cut at the elbow, legs at the knee, the trunk at the waist: everything that can be bent the wrong way
      const ELB = NECK + (HIP - NECK) * 0.52;
      const WST = NECK + (HIP - NECK) * 0.55;
      const KNEE = HIP + (1 - HIP) * 0.5;
      const q = {
        shinF: part(0.5, KNEE, 1, 1, D + 2.88),
        thighF: part(0.5, HIP, 1, KNEE, D + 2.9),
        shinN: part(0, KNEE, 0.5, 1, D + 2.88),
        thighN: part(0, HIP, 0.5, KNEE, D + 2.9),
        foreF: part(1 - ARM, ELB, 1, HIP, D + 2.94),
        upF: part(1 - ARM, NECK, 1, ELB, D + 2.95),
        belly: part(ARM, WST, 1 - ARM, HIP, D + 2.99),
        chest: part(ARM, NECK, 1 - ARM, WST, D + 3),
        foreN: part(0, ELB, ARM, HIP, D + 3.04),
        upN: part(0, NECK, ARM, ELB, D + 3.05),
        head: part(0, 0, 1, NECK, D + 3.1),
      };
      const everything = Object.values(q);
      const WORDS = ["SNAP!", "CRACK!", "CRUNCH!", "POP!"];
      let nSnap = 0;
      /** A bone going: the noise, the word, the end of it coming through the skin. */
      const snap = (on: Part, x: number, y: number, big = false) => {
        synth.play("bonecrack");
        if (big) synth.play("punch_big", 0.8);
        c.fx("vfx_impact", x, y, big ? 1 : 0.7, { depth: D + 7 });
        c.blood(x, y, big ? 26 : 12, big ? 1.3 : 0.9);
        c.bones(x, y, big ? 3 : 1);
        punch(big ? 0.032 : 0.02);
        pop(WORDS[nSnap++ % WORDS.length], x + (Math.random() - 0.5) * W * 0.3, y - H * 0.1);
        const sh = bitk("bonebroken", x, y, Math.max(7, W * 0.2), D + 3.15);
        if (sh) stick(sc, sh.setAngle(Math.random() * 360), on);
        faceShake(big ? 3 : 2);
        for (const o of [q.head, q.chest]) sc.tweens.add({ targets: o, x: "+=2", duration: 40, yoyo: true });
      };
      /** (it hangs there and swings) */
      const dangle = (o: Part, jx: number, jy: number) => void hinge([o], jx, jy, 16, 160, "Sine.inOut").then(() => hinge([o], jx, jy, -16, 200, "Sine.inOut"));
      face(MF.base);
      // 1: the near arm, at the elbow, the way it doesn't go
      await press();
      void act.play("pull", { fps: 26 });
      await c.wait(170);
      {
        const jx = X(ARM * 0.5);
        const jy = Y(ELB);
        await hinge([q.foreN], jx, jy, 150, 80);
        snap(q.foreN, jx, jy);
        dangle(q.foreN, jx, jy);
      }
      await c.wait(300);
      // 2: the far one: out of the shoulder, then the elbow
      await press();
      void act.play("rip", { fps: 26 });
      await c.wait(170);
      {
        const sx = X(1 - ARM * 0.5);
        const sy = Y(NECK + 0.03);
        await hinge([q.upF, q.foreF], sx, sy, -70, 80);
        snap(q.upF, sx, sy);
        await c.wait(140);
        // (where its elbow is now)
        const th = Phaser.Math.DegToRad(-70);
        const dy = Y(ELB) - sy;
        const ex = sx - dy * Math.sin(th);
        const ey = sy + dy * Math.cos(th);
        await hinge([q.foreF], ex, ey, -120, 80);
        snap(q.foreF, ex, ey);
        dangle(q.foreF, ex, ey);
      }
      await c.wait(300);
      // 3: both knees, and down they go on what's left of them
      await press();
      void act.play("kick", { fps: 26 });
      await c.wait(230);
      const drop = H * (1 - KNEE) * 0.9;
      {
        await hinge([q.shinN], X(0.25), Y(KNEE), -80, 70);
        snap(q.shinN, X(0.25), Y(KNEE));
        await c.wait(150);
        void act.play("kick", { fps: 30 });
        await c.wait(170);
        await hinge([q.shinF], X(0.75), Y(KNEE), 85, 70);
        snap(q.shinF, X(0.75), Y(KNEE), true);
        const up = everything.filter((o) => o !== q.shinN && o !== q.shinF);
        for (const o of up) sc.tweens.add({ targets: o, y: o.y + drop, duration: 240, ease: "Bounce.out" });
        // the shins end up flat on the floor, pointing wherever
        sc.tweens.add({ targets: q.shinN, y: floor - W * 0.1, x: q.shinN.x - W * 0.1, angle: -92, duration: 200, ease: "Quad.in" });
        sc.tweens.add({ targets: q.shinF, y: floor - W * 0.1, x: q.shinF.x + W * 0.1, angle: 96, duration: 200, ease: "Quad.in" });
        await c.wait(280);
        synth.play("bodies_land", 0.6);
      }
      await c.wait(240);
      // 4: the back: folded over the wrong way at the waist
      await press();
      void act.play("rip", { fps: 20 });
      await c.wait(230);
      {
        const wx = cx;
        const wy = Y(WST) + drop;
        const top3 = [q.chest, q.upN, q.foreN, q.upF, q.foreF, q.head];
        await hinge(top3, wx, wy, 112, 110, "Quad.in");
        snap(q.belly, wx, wy, true);
        c.organs(wx, wy, 3, ["vertebra", "bonebroken", "vertebra"], 0.8);
        pop("CRRRACK!", wx, wy - H * 0.2, "#fde047");
        // 5: and the neck, all the way round
        await c.wait(420);
        await press(true);
        c.slow(0.4);
        void act.play("rip", { fps: 16 });
        await c.wait(220);
        face(MF.c1);
        // (the neck is the middle of the head's bottom edge, wherever the head has got to)
        const hh = (NECK * H) / 2;
        const neck = () => {
          const a = Phaser.Math.DegToRad(q.head.angle);
          return { x: q.head.x - Math.sin(a) * hh, y: q.head.y + Math.cos(a) * hh };
        };
        for (let i = 0; i < 3; i++) {
          q.head.setFlipX(!q.head.flipX);
          synth.play("bonecrack", 0.8);
          await c.wait(70);
        }
        const n0 = neck();
        await hinge([q.head], n0.x, n0.y, 170, 100);
        snap(q.head, n0.x, n0.y, true);
        c.flash();
        c.blood(n0.x, n0.y, 40, 1.4, true);
        label("WARPED!");
        await c.wait(620);
        c.slow(1);
        // what's left folds up into a heap
        const heapX = cx + W * 0.25;
        for (const o of everything) {
          sc.tweens.add({ targets: o, x: heapX + (Math.random() - 0.5) * W * 0.9, y: floor - W * (0.08 + Math.random() * 0.22), angle: o.angle + (Math.random() - 0.5) * 160, duration: 380, ease: "Quad.in" });
        }
        await c.wait(400);
        synth.play("bodies_land");
        c.fx("vfx_dust", heapX, floor, 1.3);
        cam.shake(180, 0.008 * shakeK);
        await overkill((n) => {
          void act.play("stomp", { fps: 30 });
          synth.play("bonecrack", 0.9);
          synth.play("punch_big", 0.6);
          punch(0.018);
          c.bones(heapX + (Math.random() - 0.5) * W * 0.6, floor - 5, 2);
          c.blood(heapX, floor - 4, 12, 1);
          pop(WORDS[n % WORDS.length], heapX + (Math.random() - 0.5) * W * 0.8, floor - H * 0.3);
          for (const o of everything) sc.tweens.add({ targets: o, y: "-=2", angle: `+=${(Math.random() - 0.5) * 30}`, duration: 55, yoyo: true });
        });
      }
      await c.wait(700);
      break;
    }

    // ------------------------------------------------------------ bare hands again: round the throat, and don't let go
    case "throttled": {
      await c.tw({ targets: me, x: left - 5, duration: 260 });
      // (his arm straight out, and held there)
      void act.play("pull", { frames: [0, 3], hold: true });
      await c.wait(220);
      const b = split();
      const all = [b.legF, b.legN, b.armF, b.torso, b.armN, b.head];
      face(MF.base);
      // up off their heels by the neck
      for (const o of all) sc.tweens.add({ targets: o, y: o.y - H * 0.05, duration: 200, ease: "Quad.out" });
      await c.wait(220);
      const ey = Y(NECK * 0.45) - H * 0.05;
      const hs = b.head.scaleX;
      /** how it looks to be on the end of it: everything rattles, the legs go */
      const judder = (k: number) => {
        for (const o of [b.torso, b.head, b.armN, b.armF]) sc.tweens.add({ targets: o, x: o.x + (Math.random() < 0.5 ? -1 : 1) * (1 + k), duration: 40, yoyo: true });
        for (const [o, s] of [[b.legN, -1], [b.legF, 1]] as [Part, number][]) sc.tweens.add({ targets: o, angle: s * (8 + Math.random() * 16) * (0.5 + k), duration: 80, yoyo: true });
        faceShake(1 + k * 2);
      };
      // (something with no neck to speak of goes that colour all over)
      const flushed = W > H * 0.8 ? [b.head, b.torso, b.armN, b.armF] : [b.head];
      const grip = (v: number, yours: boolean, from: number, to: number) => {
        for (const o of flushed) o.setTint(mix(from, to, v));
        if (!yours) return;
        judder(v);
        synth.play("gurgle", 0.35 + v * 0.3);
        sc.tweens.add({ targets: me, x: me.x + 1.5, duration: 40, yoyo: true });
      };
      // 1: red
      await mash("SQUEEZE", (v, yours) => grip(v, yours, 0xffffff, 0xff6b6b));
      face(MF.t1);
      punch(0.016);
      await c.wait(260);
      // 2: blue. The arms stop fighting.
      await mash("HARDER", (v, yours) => {
        grip(v, yours, 0xff6b6b, 0x7c8cff);
        b.armN.setAngle(-14 * v);
        b.armF.setAngle(14 * v);
      });
      face(MF.t2);
      punch(0.016);
      await c.wait(260);
      // 3: and then something has to give
      await mash("FINISH THEM", (v, yours) => {
        grip(v, yours, 0x7c8cff, 0x9a5cf0);
        b.head.setScale(hs * (1 + v * 0.14), Math.abs(b.head.scaleY));
      }, { need: 11, last: true });
      c.slow(0.4);
      c.flash();
      face(MF.t3);
      synth.play("pop");
      synth.play("splat");
      synth.play("squelch", 0.8);
      punch(0.04);
      for (const [x, vx] of [[X(0.4), -150], [X(0.6), -70]] as [number, number][]) {
        const eye = bitk("eyeball", x, ey, Math.max(7, W * 0.17), D + 5);
        if (eye) toss(eye, vx - Math.random() * 40, -230 - Math.random() * 60, floor - 3, 500, lands(eye));
        wound(b.head, x, ey, W * 0.1, W * 0.11);
        c.blood(x, ey, 30, 1.5, true);
        c.fountain(x, ey, 900);
      }
      label("POP!");
      await c.wait(620);
      c.slow(1);
      let burst = false;
      await overkill((n) => {
        judder(1);
        synth.play("squelch", 0.8);
        punch(0.015);
        c.blood(X(0.5), ey, 20, 1.4, true);
        if (n < 6 || burst) return;
        // keep at it long enough and the whole head goes
        burst = true;
        b.head.setVisible(false);
        synth.play("splat");
        c.flash();
        c.fx("vfx_gore", X(0.5), ey, 1.3, { depth: D + 7 });
        hfx("krel_headpop", X(0.5), ey, 1.7, { depth: D + 7.1 });
        headBits(X(0.5), ey, 9, 1.1);
        c.blood(X(0.5), ey, 80, 2, true);
        const stp = prop(sc, "kp_neckstump", X(0.5), Y(NECK) - H * 0.05, { w: W * 0.4, oy: 0.28, depth: D + 3.15 });
        if (stp) keep(stick(sc, stp, b.torso));
        c.fountain(X(0.5), Y(NECK) - H * 0.05, 1300);
      }, 2600, 8);
      // and let go
      act.idle();
      for (const o of all) sc.tweens.add({ targets: o, y: o.y + H * 0.05, duration: 120, ease: "Quad.in" });
      await c.wait(140);
      await keel(all);
      await c.wait(700);
      break;
    }

    // ------------------------------------------------------------ the kerb: teeth on the edge of it, and the boot
    case "curbed": {
      const { b, hx, hy, neckX } = await floorThem();
      face(MF.base, -1);
      cam.pan(hx - W * 0.5, floor - H * 0.3, 360, "Sine.easeInOut");
      act.walk();
      await c.tw({ targets: me, x: hx - 4, y: floor - 30 - W * 0.2, duration: 420 });
      act.idle();
      me.setDepth(D + 4);
      const meY = me.y;
      // 1: the kerb goes down, and their teeth go on the edge of it
      await press();
      // (a kerb the size of a head, however wide the rest of them is)
      const bw = Math.min(W * 0.95, H * 0.4);
      const bh = bw * 0.6;
      const blk = prop(sc, "kp_block", hx + W * 0.12, floor - 40, { w: bw, h: bh, oy: 1, depth: D + 2.8 }) ?? sc.add.rectangle(hx + W * 0.12, floor - 40, bw, bh, 0x9ca3af).setOrigin(0.5, 1).setStrokeStyle(1, 0x111111).setDepth(D + 2.8);
      keep(blk);
      // (the head comes up off the floor as it lands, and is set down on it)
      const lift = bh * 0.62;
      void act.play("slam", { fps: 22 });
      sc.tweens.add({ targets: b.head, y: hy - lift - 6, angle: 74, duration: 150, ease: "Quad.out" });
      await c.tw({ targets: blk, y: floor + 1, duration: 170, ease: "Quad.in" });
      synth.play("smash", 0.7);
      c.fx("vfx_dust", hx, floor, 1);
      cam.shake(120, 0.006 * shakeK);
      await c.tw({ targets: b.head, y: hy - lift, angle: 80, duration: 110, ease: "Bounce.out" });
      synth.play("tap");
      pop("BITE DOWN.", hx, hy - lift - H * 0.22, "#fde047");
      const headY = hy - lift;
      await c.wait(320);
      const squash = (k: number) => {
        b.head.setScale(T.scale * k, T.scale * (1 + (1 - k) * 0.4));
        b.head.y = headY + (W * (1 - k)) / 2;
      };
      const teeth = (n: number) => {
        for (let i = 0; i < n; i++) {
          const t = bitk("tooth", hx + W * 0.2, headY + W * 0.2, Math.max(4, W * 0.08), D + 5);
          if (t) toss(t, 60 + Math.random() * 200, -120 - Math.random() * 220, floor - 2, 300 + Math.random() * 600);
        }
      };
      const stomp = async (n: number, lastOne = false) => {
        void act.play("stomp", { fps: lastOne ? 18 : 26 });
        await c.tw({ targets: me, y: meY - lift - (lastOne ? 34 : 20), duration: lastOne ? 170 : 100, ease: "Quad.out" });
        await c.tw({ targets: me, y: meY - lift * 0.5, duration: lastOne ? 90 : 70, ease: "Quad.in" });
        synth.play("punch_big");
        synth.play("bonecrack", 0.9);
        synth.play(n % 2 ? "squelch" : "splat");
        punch(lastOne ? 0.04 : 0.024 + n * 0.003);
        faceShake(3);
        c.fx("vfx_impact", hx, headY, 0.9 + n * 0.1, { depth: D + 7 });
        hfx("krel_stomp", hx, floor - 1, 0.9 + n * 0.14, { depth: D + 6.9 });
        c.blood(hx + W * 0.2, headY + W * 0.2, 20 + n * 10, 1 + n * 0.2);
        for (const o of [b.legN, b.legF]) sc.tweens.add({ targets: o, angle: 90 - 12 - n * 2, y: o.y - 3, duration: 70, yoyo: true });
        for (const o of [b.torso, b.armN, b.armF]) sc.tweens.add({ targets: o, y: o.y - 2, duration: 60, yoyo: true });
      };
      // 2: the teeth
      await press();
      await stomp(0);
      teeth(8);
      face(MF.c1, -1);
      squash(0.9);
      pop("CRUNCH!", hx + W * 0.3, headY - H * 0.16);
      await c.wait(200);
      // 3: the jaw
      await press();
      await stomp(1);
      teeth(5);
      squash(0.8);
      {
        const jaw = bitk("jaw", hx + W * 0.2, headY + W * 0.25, Math.max(8, W * 0.3), D + 5);
        if (jaw) toss(jaw, 110, -200, floor - 3, 420, lands(jaw));
        wound(b.head, hx, headY + W * 0.22, W * 0.3, W * 0.14, 80);
        pop("CRACK!", hx + W * 0.3, headY - H * 0.16);
      }
      await c.wait(200);
      // 4: the skull starts to go
      await press();
      await stomp(2);
      squash(0.68);
      b.head.setTint(0xd98a8a);
      {
        const crack = sc.add.rectangle(hx, headY, W * 0.5, 1.4, 0x450a0a).setStrokeStyle(0.5, 0xdc2626).setDepth(D + 3.2);
        keep(stick(sc, crack, b.head));
        headBits(hx, headY, 3, 0.7);
        c.bones(hx, headY, 2);
        // (and the kerb's wet now)
        const wet = sc.add.ellipse(hx + W * 0.12, floor - bh + 2, bw * 0.8, 4, 0x7f1d1d, 0.9).setDepth(D + 2.85);
        keep(wet);
      }
      await c.wait(200);
      // 5: and it comes apart down the middle
      await press(true);
      await cutIn();
      c.slow(0.4);
      await stomp(4, true);
      c.flash();
      face(MF.c2, -1);
      {
        // the head, in its two halves, lying where it lay: the crown and the jaw
        const hh = NECK * H;
        const halves: Part[] = [];
        for (const [v0, v1, d] of [[0, NECK / 2, -hh / 4], [NECK / 2, NECK, hh / 4]] as [number, number, number][]) {
          const a = Phaser.Math.DegToRad(b.head.angle);
          const pc = part(0, v0, 1, v1, D + 3.1).setPosition(b.head.x - Math.sin(a) * d, b.head.y + Math.cos(a) * d).setAngle(b.head.angle).setTint(0xd98a8a);
          halves.push(pc);
        }
        b.head.setVisible(false);
        const [crown, jawHalf] = halves;
        toss(crown, 150, -260, floor - hh * 0.25, 420, lands(crown));
        toss(jawHalf, -30, -150, floor - hh * 0.25, -260, lands(jawHalf));
        const e1 = cutEdge(sc, crown, crown.x, crown.y, W * 0.4, { angle: b.head.angle + 180, depth: D + 3.2 });
        if (e1) keep(e1);
        const mush = prop(sc, "kp_splat_mush", hx + W * 0.1, floor - bh + 4, { w: W * 1.3, oy: 0.8, depth: D + 2.86 });
        if (mush) keep(mush);
        c.fx("vfx_gore", hx, headY, 1.4, { depth: D + 7 });
        hfx("krel_headpop", hx, headY, 1.8, { depth: D + 7.1 });
        headBits(hx, headY, 10, 1.3);
        teeth(6);
        c.bones(hx, headY, 4);
        c.blood(hx, headY, 90, 2, true);
        const nk = prop(sc, "kp_neckstump", neckX, hy, { w: W * 0.4, oy: 0.28, depth: D + 3.15 });
        if (nk) keep(nk).setAngle(90);
        c.fountain(neckX + 4, hy, 1500);
        label("SPLIT!");
        await c.wait(580);
        c.slow(1);
        await overkill((n) => {
          void act.play("stomp", { fps: 30 });
          sc.tweens.add({ targets: me, y: me.y - 14, duration: 70, yoyo: true, ease: "Quad.out", onComplete: () => {
            synth.play("punch_big", 0.8);
            synth.play(n % 2 ? "squelch" : "splat");
            punch(0.02);
            hfx("krel_stomp", hx, floor - 1, 1.2, { depth: D + 6.9 });
            c.blood(hx, floor - bh, 26, 1.3);
            c.organs(hx, floor - bh, 2, ["shred", "meat", "tooth", "bonebroken", "brain"], 0.7);
            for (const o of [b.torso, b.armN, b.armF, b.legN, b.legF]) sc.tweens.add({ targets: o, y: o.y - 2, duration: 50, yoyo: true });
          } });
        });
      }
      await c.wait(500);
      break;
    }

    // ------------------------------------------------------------ a potato peeler: down to the muscle, then that comes off by hand
    case "peeled": {
      await c.tw({ targets: me, x: left - 13, duration: 260 });
      await c.wait(140);
      const b = split();
      const flay = flayed();
      type K = keyof Body;
      const SPEC: [K, number, number, number, number][] = [["legF", 0.5, HIP, 1, 1], ["legN", 0, HIP, 0.5, 1], ["armF", 1 - ARM, NECK, 1, HIP], ["torso", ARM, NECK, 1 - ARM, HIP], ["armN", 0, NECK, ARM, HIP], ["head", 0, 0, 1, NECK]];
      // the same six with the skin off, each under its own piece of skin; and the bones under those, for later
      const raw = {} as Record<K, Part>;
      const bone = {} as Record<K, Phaser.GameObjects.Image | null>;
      for (const [k, u0, v0, u1, v1] of SPEC) {
        raw[k] = flay ? part(u0, v0, u1, v1, b[k].depth - 0.02, flay) : b[k];
        const sk = prop(sc, "kp_skeleton", cx, top, { w: W, h: H, oy: 0, depth: D + 2.8 });
        if (sk) {
          const kw = sk.frame.width;
          const kh = sk.frame.height;
          sk.setCrop(Math.round(u0 * kw), Math.round(v0 * kh), Math.round((u1 - u0) * kw), Math.round((v1 - v0) * kh)).setVisible(false);
          keep(sk);
        }
        bone[k] = sk;
      }
      face(MF.base);
      /** the peeler, blade at (x, y), handle back towards you */
      const peeler = (x: number, y: number) => {
        const L = Math.max(16, W * 0.42);
        const im = prop(sc, "kp_peeler", x, y, { w: L, ox: 0.92, depth: D + 3.6 });
        if (im) return keep(im).setAngle(-12);
        const box = keep(sc.add.container(x, y).setDepth(D + 3.6));
        box.add(sc.add.rectangle(-L * 0.68, 0, L * 0.6, 3.2, 0xf97316).setStrokeStyle(0.6, 0x111111));
        box.add(sc.add.rectangle(-L * 0.2, 0, L * 0.4, 1, 0xd1d5db).setStrokeStyle(0.4, 0x111111));
        box.add(sc.add.rectangle(-L * 0.04, 0, 1.4, 5, 0xe5e7eb).setStrokeStyle(0.4, 0x111111));
        return box.setAngle(-12);
      };
      // what comes off lands in a heap at your feet
      const pileX = left - W * 0.3;
      // (a wide one's peelings would bury you)
      const pileW = Math.min(W, H * 0.5);
      let pile: Phaser.GameObjects.Image | null = null;
      let peels = 0;
      const heap = () => {
        peels++;
        if (!pile) {
          pile = prop(sc, "kp_peelings", pileX, floor + 2, { w: pileW * 0.4, oy: 1, depth: D + 2.85 });
          if (pile) keep(pile);
        }
        if (pile) {
          const w = pileW * (0.4 + 0.07 * Math.min(7, peels));
          pile.setDisplaySize(w, (w * pile.frame.height) / pile.frame.width);
        }
      };
      /** A ribbon of them off the blade: the same piece of skin, narrow, curling away, into the heap. */
      const ribbon = (sk: Part) => {
        const r = keep(sc.add.image(sk.x - sk.displayWidth * 0.5 - 2, sk.y, sk.texture.key, sk.frame.name).setScale(T.scale).setFlipX(T.flip).setDepth(D + 3.5));
        r.scaleX *= 0.3;
        r.setTint(0xffd9c9);
        toss(r, -30 - Math.random() * 50, -90 - Math.random() * 60, floor - 3, -260 + Math.random() * 120, () => {
          r.destroy();
          heap();
          synth.play("splat", 0.35);
        });
      };
      /** One stroke down a piece of them: the skin gone from the top down as the blade passes, the muscle left. */
      const peel = async (k: K, ms = 300) => {
        const sk = b[k];
        const kw = sk.frame.width;
        const kh = sk.frame.height;
        const y0 = sk.y - sk.displayHeight / 2;
        const tool = peeler(sk.x - sk.displayWidth * 0.22, y0);
        void act.play("katana", { fps: 26 });
        synth.play("flesh_rip", 0.55);
        const st = { t: 0 };
        let dripped = 0;
        if (!io.skipping())
          await c.tw({ targets: st, t: 1, duration: ms, ease: "Sine.in", onUpdate: () => {
            if (flay) sk.setCrop(0, kh * st.t, kw, kh * (1 - st.t));
            tool.setY(y0 + sk.displayHeight * st.t);
            if (st.t - dripped > 0.2) {
              dripped = st.t;
              c.blood(tool.x, tool.y, 6, 0.7);
            }
          } } as Phaser.Types.Tweens.TweenBuilderConfig);
        tool.destroy();
        if (flay) {
          sk.setCrop();
          ribbon(sk);
          sk.setVisible(false);
        } else {
          ribbon(sk);
          sk.setTint(0xc0392b);
        }
        synth.play("squelch", 0.7);
        c.blood(sk.x, sk.y, 16, 1, true);
        punch(0.014);
        faceShake(2);
        sc.tweens.add({ targets: [raw.head, b.head], x: "+=2", duration: 45, yoyo: true });
      };
      // 1: the near arm, shoulder to wrist
      await press();
      await peel("armN", 340);
      synth.voice("oh", 0.8, 1.8);
      await c.wait(240);
      // 2: the other one, and both legs
      await press();
      await peel("armF", 220);
      await peel("legN", 220);
      await peel("legF", 220);
      await c.wait(200);
      // 3: the body, a strip at a time: as fast as you can go
      {
        const sk = b.torso;
        const kw = sk.frame.width;
        const kh = sk.frame.height;
        const x0 = sk.x - sk.displayWidth / 2;
        const y0 = sk.y - sk.displayHeight / 2;
        let done = 0;
        await mash("PEEL", (v, yours) => {
          const to = Math.floor(v * 6 + 0.001) / 6;
          if (to <= done) return;
          // a strip the height of them, the next one along
          const strip = keep(sc.add.image(sk.x, sk.y, sk.texture.key, sk.frame.name).setScale(T.scale).setFlipX(T.flip).setDepth(D + 3.5));
          strip.setCrop(T.flip ? kw * (1 - to) : kw * done, 0, kw * (to - done), kh).setTint(0xffd9c9);
          toss(strip, -60 - Math.random() * 60, -110 - Math.random() * 50, floor - 3, -300, () => {
            strip.destroy();
            heap();
          });
          if (flay) sk.setCrop(T.flip ? 0 : kw * to, 0, kw * (1 - to), kh);
          const tool = peeler(x0 + sk.displayWidth * to, y0 + sk.displayHeight * 0.1);
          sc.tweens.add({ targets: tool, y: y0 + sk.displayHeight, duration: 110, onComplete: () => tool.destroy() });
          done = to;
          if (yours) void act.play("katana", { fps: 34 });
          synth.play("flesh_rip", 0.5);
          c.blood(x0 + sk.displayWidth * to, sk.y, 10, 0.9, true);
          punch(0.012);
          faceShake(1.5);
        }, { need: 12, ms: 4200 });
        if (flay) sk.setVisible(false);
        else sk.setTint(0xc0392b);
        synth.play("squelch");
      }
      await c.wait(220);
      // 4: and the face, hairline to chin, in one
      await press();
      await peel("head", 460);
      face(MF.p1);
      c.organs(X(0.5), Y(NECK * 0.5), 3, ["ear", "shred", "ear"], 0.7);
      c.blood(X(0.5), Y(NECK * 0.5), 40, 1.4, true);
      synth.voice("oh", 0.9, 2.1);
      label("PEELED!");
      // (raw all over: it drips)
      const drip = sc.time.addEvent({ delay: 170, loop: true, callback: () => c.blood(X(0.15 + Math.random() * 0.7), Y(0.2 + Math.random() * 0.6), 3, 0.5) });
      await c.wait(760);
      // 5: now the meat, off the bone, by the handful
      await press(true);
      c.slow(0.55);
      {
        const order: K[] = ["armN", "legN", "armF", "legF", "torso", "head"];
        let off = 0;
        const rip = (k: K) => {
          const m = raw[k];
          void act.play("rip", { fps: 26 });
          synth.play("flesh_rip");
          synth.play(off % 2 ? "squelch" : "splat", 0.8);
          bone[k]?.setVisible(true);
          c.organs(m.x, m.y, k === "torso" ? 8 : 3, k === "torso" ? ["heart", "lungs", "liver", "gutrope", "guts", "kidney", "meat", "shred"] : ["meat", "shred", "meat", "gutrope"], 1);
          c.blood(m.x, m.y, k === "torso" ? 60 : 26, 1.4, true);
          punch(k === "torso" || k === "head" ? 0.03 : 0.018);
          faceShake(2.5);
          if (m.active) {
            m.setDepth(D + 3.7).setVisible(true);
            toss(m, -90 - Math.random() * 110, -170 - Math.random() * 90, floor - 3, -340 + Math.random() * 200, lands(m));
          }
          if (k === "head") {
            face(MF.p2);
            c.organs(m.x, m.y, 2, ["eyeball", "tongue"], 0.6);
          }
        };
        await mash("RIP", (v) => {
          const to = Math.min(order.length, Math.floor(v * order.length + 0.001));
          while (off < to) rip(order[off++]);
        }, { need: 12, ms: 4400, last: true });
        while (off < order.length) rip(order[off++]);
      }
      drip.remove();
      c.flash();
      label("TO THE BONE!");
      synth.play("bonecrack", 0.7);
      await c.wait(620);
      c.slow(1);
      const bones = SPEC.map(([k]) => bone[k]).filter((o): o is Phaser.GameObjects.Image => !!o);
      await overkill((n) => {
        void act.play("punch", { fps: 30 });
        synth.play("bonecrack", 0.9);
        synth.play("punch_big", 0.5);
        punch(0.016);
        c.bones(cx + (Math.random() - 0.5) * W * 0.5, Y(0.2 + Math.random() * 0.5), 2);
        pop(["CLACK!", "RATTLE!", "CRACK!", "CLONK!"][n % 4], cx + (Math.random() - 0.5) * W, Y(0.1 + Math.random() * 0.3));
        for (const o of bones) sc.tweens.add({ targets: o, x: "+=2", duration: 40, yoyo: true });
      });
      // and what's left stands a moment, and falls in a heap
      await c.wait(260);
      synth.play("bonecrack");
      // (each is the whole skeleton cropped to its piece: down by however far that piece is off the floor)
      for (const [k, , v0, , v1] of SPEC) {
        const o = bone[k];
        if (o) sc.tweens.add({ targets: o, y: o.y + H * (1 - (v0 + v1) / 2) - 3 - Math.random() * H * 0.05, x: o.x + (Math.random() - 0.5) * W * 0.5, duration: 420, ease: "Bounce.out" });
      }
      c.bones(cx, floor - H * 0.3, 8);
      {
        const sk = bitk("bloodyskull", cx, Y(NECK * 0.5), Math.max(10, W * 0.34), D + 4);
        if (sk) toss(sk, -40, -120, floor - 4, -200);
      }
      await c.wait(460);
      synth.play("bodies_land");
      c.fx("vfx_dust", cx, floor, 1.2);
      cam.shake(160, 0.008 * shakeK);
      await c.wait(700);
      break;
    }
  }
  // (the name makes way for KRELTALITY)
  for (const o of cardBits) if (o.active) sc.tweens.add({ targets: o, alpha: 0, duration: 180 });
}
