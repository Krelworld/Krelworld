import Phaser from "phaser";
import { synth } from "../audio/Synth";
import { hasVfx } from "../gfx/Vfx";
import { isMobile } from "../mobile/flag";
import { bit, cutEdge, prop, stick, type Bit } from "./KrelArt";
import type { KrelCtx } from "./KrelFinishers";

/**
 * The HANDS-ON Kreltalities: you choose the tool (Kreltality.ts asks: the blaster, the blade or the boot) and every
 * blow is yours. Each one is five presses: K, Space, Enter, a click, a tap, or Ⓐ on a pad. Nothing happens until you
 * press (after a few seconds it goes without you, so the show never stalls), and each press takes a piece off: the
 * victim's own sprite is cut into head, torso, arms and legs where it stands, so it's them coming apart, whoever they are.
 *
 * Gore only: there is no tame version of these, so they are never offered with the gore off. They have no drawn
 * close-up either (the close-ups are one blow each; these are five), so the stage plays straight through.
 */
export const HANDS = ["gunned", "carved", "stomped"] as const;
export type Hands = (typeof HANDS)[number];
export const HANDS_NAMES: Record<Hands, string> = {
  gunned: "FIRING SQUAD OF ONE!",
  carved: "CARVED UP!",
  stomped: "CURB STOMPED!",
};
/** What the chooser calls them, and the word on the press prompt. */
export const HANDS_PICK: Record<Hands, { label: string; verb: string }> = {
  gunned: { label: "BLASTER", verb: "SHOOT" },
  carved: { label: "BLADE", verb: "SLASH" },
  stomped: { label: "BOOT", verb: "STOMP" },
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
const CUT: Record<Hands, string> = { gunned: "krel_cut_gun", carved: "krel_cut_blade", stomped: "krel_cut_boot" };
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
  // their drawn effects: asked for now, in by the first blow (one that isn't simply isn't drawn)
  if (!sc.load.isLoading()) {
    let any = false;
    for (const [key, d] of Object.entries(HFX)) {
      if (sc.textures.exists(key)) continue;
      sc.load.spritesheet(key, `art/vfx/${key}.png`, { frameWidth: d[0], frameHeight: d[1] });
      any = true;
    }
    if (!sc.textures.exists(CUT[which])) {
      sc.load.spritesheet(CUT[which], `art/vfx/${CUT[which]}.png`, { frameWidth: CUT_W, frameHeight: CUT_H });
      any = true;
    }
    if (any) sc.load.start();
  }
  /** The strip: it slides in on a slant, the tool swings through it, and it's gone on a white frame. Nothing at all if you're skipping. */
  const cutIn = async () => {
    const key = CUT[which];
    if (io.skipping() || !sc.textures.exists(key)) return;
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
  const part = (u0: number, v0: number, u1: number, v1: number, depth = D + 3): Part => {
    const tex = sc.textures.get(T.key);
    const base = tex.get(T.frame);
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
    return keep(sc.add.image(px, py, T.key, nm).setScale(T.scale).setFlipX(T.flip).setDepth(depth));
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
  }
  // (the name makes way for KRELTALITY)
  for (const o of cardBits) if (o.active) sc.tweens.add({ targets: o, alpha: 0, duration: 180 });
}
