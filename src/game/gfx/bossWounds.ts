import Phaser from "phaser";
import { G } from "../G";
import { synth } from "../audio/Synth";
import { hasVfx, vfx } from "./Vfx";

/**
 * A boss shows the fight on them. Every hit that lands draws a little blood; at three quarters, half and a quarter of
 * their health a wound opens with a gush and stays: a gash on the body that drips, leaving a trail where they walk, and
 * the last one pumps. Gore off (Settings): none of it. Machines don't bleed.
 */

/** What this needs of a boss (combat/Bosses.ts), so it can't pull the fight code in. */
type Hurt = Phaser.GameObjects.Sprite & {
  bossId: string;
  hp: number;
  maxHp: number;
  dead: boolean;
  side?: number;
  sides?: number;
  front?: () => { key: string; frame: string | number };
};

const NO_BLOOD = new Set(["tank", "krex", "feedback", "machine", "banhammer", "spectre", "concept"]);
const STAGES = [0.75, 0.5, 0.25];
const WOUND = "fx_boss_wound";
/** Where on the body each wound goes, as a share of the frame from its middle: chest, brow, gut. */
const SPOTS: Array<[number, number]> = [
  [0.07, -0.06],
  [-0.05, -0.27],
  [-0.08, 0.1],
];
const MAX_POOLS = 26;

interface Gash {
  spr: Phaser.GameObjects.Image;
  /** offset from the boss's middle, in frame pixels (facing out) */
  ox: number;
  oy: number;
  nextDrip: number;
}
interface State {
  stage: number;
  gashes: Gash[];
  lastHit: number;
  nextPump: number;
  off: () => void;
}
const states = new WeakMap<Hurt, State>();
const pools: Phaser.GameObjects.Sprite[] = [];

const goreOn = () => G.meta?.settings?.gore !== false;

/** Three gashes, drawn once: dark in the middle, raw at the edges, and what has run down from each. */
function woundArt(sc: Phaser.Scene) {
  if (sc.textures.exists(WOUND)) return;
  const t = sc.textures.createCanvas(WOUND, 36, 14);
  if (!t) return;
  const g = t.getContext();
  const rows = [
    ["...xxxxxx...", "..xXXXXXXxx.", ".xXDDDDDDXXx", "..xXDDDDXXx.", "...xxXXXx...", "....x.X.x...", "....x.X.....", "......X.....", "......X.....", "......x.....", "............", "......x.....", "............", "............"],
    [".xxx........", "xXXXxx......", ".xDDXXXxx...", "..xXDDDDXx..", "....xxXDDXx.", "......xXXXXx", "...x....xXx.", "...X.....X..", "...X.....X..", "...x.....x..", ".........x..", "............", ".........x..", "............"],
    ["....xxxx....", "...xXXXXx...", "..xXDDDDXx..", ".xXDDDDDDXx.", "..xXXDDXXx..", "...xXXXXx...", "....X..X....", "....X..X....", "....x..X....", ".......X....", ".......x....", "............", ".......x....", "............"],
  ];
  const ink: Record<string, string> = { x: "#7d0f1c", X: "#b5182a", D: "#3d050c" };
  rows.forEach((r, k) =>
    r.forEach((line, y) =>
      [...line].forEach((c, x) => {
        if (!ink[c]) return;
        g.fillStyle = ink[c];
        g.fillRect(k * 12 + x, y, 1, 1);
      }),
    ),
  );
  t.refresh();
  for (let k = 0; k < 3; k++) t.add(k, 0, k * 12, 0, 12, 14);
}

/** Somewhere solid on the boss's picture near (fx, fy) (shares of the frame from its middle), in frame pixels. */
function spotOn(sc: Phaser.Scene, b: Hurt, fx: number, fy: number): [number, number] | null {
  const f = b.front ? b.front() : { key: b.texture.key, frame: b.frame.name };
  const fr = sc.textures.getFrame(f.key, f.frame);
  if (!fr) return null;
  const w = fr.cutWidth;
  const h = fr.cutHeight;
  const solid = (x: number, y: number) => (sc.textures.getPixelAlpha(Math.round(w / 2 + x), Math.round(h / 2 + y), f.key, f.frame) ?? 0) > 200;
  for (let i = 0; i < 14; i++) {
    const x = fx * w + (i ? (Math.random() - 0.5) * w * 0.16 : 0);
    const y = fy * h + (i ? (Math.random() - 0.5) * h * 0.12 : 0);
    if (solid(x, y) && solid(x - 4, y) && solid(x + 4, y) && solid(x, y - 3) && solid(x, y + 3)) return [x, y];
  }
  return null;
}

/** Screen pixels per frame pixel, as the boss is drawn. */
const px = (b: Hurt) => b.displayHeight / b.frame.height;

/** Where a gash is on screen right now, or null while it can't be seen (their back is to you, or they're mid-swing). */
function where(b: Hurt, g: Gash): { x: number; y: number } | null {
  if (!b.visible || !b.active) return null;
  const anim = b.anims?.currentAnim?.key ?? "";
  if (anim && !/:(idle|move|daze)(@\d)?$/.test(anim)) return null;
  let turn = b.flipX ? -1 : 1;
  if ((b.sides ?? 1) > 1) {
    const d = b.side ?? 0;
    if (d >= 3 && d <= 5) return null;
    turn = Math.cos((d * Math.PI) / 4);
  }
  const k = px(b);
  return { x: b.x + g.ox * turn * k, y: b.y + g.oy * k };
}

function pool(sc: Phaser.Scene, x: number, y: number, scale: number) {
  const p = vfx(sc, "vfx_bloodpool", x, y, { scale, depth: 6, hold: true });
  if (!p) return;
  pools.push(p);
  p.once(Phaser.GameObjects.Events.DESTROY, () => {
    const i = pools.indexOf(p);
    if (i >= 0) pools.splice(i, 1);
  });
  sc.tweens.add({ targets: p, alpha: 0, delay: 9000, duration: 2500, onComplete: () => p.destroy() });
  while (pools.length > MAX_POOLS) pools.shift()?.destroy();
}

/** A drop off a wound, down to the floor at their feet. */
function drip(sc: Phaser.Scene, b: Hurt, at: { x: number; y: number }, floor: number, big: boolean) {
  const d = sc.add.rectangle(at.x, at.y, 2, big ? 4 : 3, 0xb5182a).setDepth(b.depth + 1);
  const to = Math.max(at.y + 6, floor);
  sc.tweens.add({
    targets: d,
    y: to,
    duration: 160 + (to - at.y) * 4,
    ease: "Quad.in",
    onComplete: () => {
      d.destroy();
      if (Math.random() < (big ? 0.8 : 0.35)) pool(sc, at.x + (Math.random() - 0.5) * 6, to, 0.22 + Math.random() * 0.16 + (big ? 0.1 : 0));
    },
  });
}

/**
 * A boss just lost health (it had `hpBefore`). `floor`: the ground line in a side-on room (top-down: their own feet).
 * `quiet`: something else is already painting blood for every hit (EXTRA VIOLENCE).
 */
export function bossBleed(sc: Phaser.Scene, b: Hurt, hpBefore: number, o: { floor?: number; quiet?: boolean } = {}) {
  if (!goreOn() || NO_BLOOD.has(b.bossId) || !b.active || !hasVfx(sc, "vfx_blood")) return;
  const now = sc.time.now;
  let st = states.get(b);
  if (!st) {
    const fresh: State = { stage: 0, gashes: [], lastHit: 0, nextPump: 0, off: () => {} };
    st = fresh;
    states.set(b, fresh);
    const feet = () => o.floor ?? b.y + b.displayHeight * 0.44;
    const tick = () => {
      if (!b.active || b.dead) return;
      const t = sc.time.now;
      for (const g of fresh.gashes) {
        const at = where(b, g);
        g.spr.setVisible(!!at);
        if (!at) continue;
        g.spr.setPosition(at.x, at.y).setScale(px(b)).setDepth(b.depth + 0.5);
        if (t < g.nextDrip) continue;
        g.nextDrip = t + 1100 - fresh.stage * 230 + Math.random() * 500;
        drip(sc, b, at, feet(), false);
      }
      // the last wound pumps
      const last = fresh.stage >= 3 ? fresh.gashes[fresh.gashes.length - 1] : null;
      if (last && t >= fresh.nextPump) {
        fresh.nextPump = t + 1150 + Math.random() * 300;
        const at = where(b, last);
        if (at) {
          vfx(sc, "vfx_blood", at.x, at.y, { scale: 0.5, depth: b.depth + 2, flipX: last.ox < 0, speed: 1.2 });
          drip(sc, b, at, feet(), true);
        }
      }
    };
    sc.events.on(Phaser.Scenes.Events.POST_UPDATE, tick);
    fresh.off = () => {
      sc.events.off(Phaser.Scenes.Events.POST_UPDATE, tick);
      for (const g of fresh.gashes) g.spr.destroy();
      fresh.gashes.length = 0;
    };
    b.once(Phaser.GameObjects.Events.DESTROY, fresh.off);
    sc.events.once(Phaser.Scenes.Events.SHUTDOWN, fresh.off);
  }
  const k = px(b);
  // every hit: a little blood off them
  if (!o.quiet && now - st.lastHit > 110) {
    st.lastHit = now;
    vfx(sc, "vfx_blood", b.x + (Math.random() - 0.5) * b.displayWidth * 0.3, b.y - b.displayHeight * 0.08 + (Math.random() - 0.5) * b.displayHeight * 0.3, {
      scale: 0.42 + st.stage * 0.07 + Math.random() * 0.2,
      depth: b.depth + 2,
      flipX: Math.random() < 0.5,
      speed: 1.3,
    });
  }
  // a new wound each time their health drops past a mark
  const frac = b.hp / b.maxHp;
  while (st.stage < STAGES.length && frac <= STAGES[st.stage] && hpBefore > 0) {
    const n = st.stage++;
    if (b.hp <= 0) continue;
    woundArt(sc);
    const spot = spotOn(sc, b, SPOTS[n][0], SPOTS[n][1]);
    const wx = b.x + (spot ? spot[0] : 0) * k * (b.flipX ? -1 : 1);
    const wy = b.y + (spot ? spot[1] : -b.frame.height * 0.06) * k;
    if (spot && sc.textures.exists(WOUND)) {
      const spr = sc.add.image(wx, wy, WOUND, n % 3).setOrigin(0.5, 0.2).setScale(k).setDepth(b.depth + 0.5);
      st.gashes.push({ spr, ox: spot[0], oy: spot[1], nextDrip: now + 500 });
    }
    // it opens with a gush
    vfx(sc, hasVfx(sc, "vfx_bloodspray") ? "vfx_bloodspray" : "vfx_blood", wx, wy, { scale: 0.75 + n * 0.2, depth: b.depth + 3, flipX: Math.random() < 0.5 });
    vfx(sc, "vfx_blood", wx, wy, { scale: 0.9 + n * 0.15, depth: b.depth + 2, delay: 90 });
    pool(sc, b.x + (Math.random() - 0.5) * 14, o.floor ?? b.y + b.displayHeight * 0.44, 0.7 + n * 0.25);
    synth.play("splat");
  }
}

/** Beaten and on their knees: what's left runs out under them. */
export function bossBleedOut(sc: Phaser.Scene, x: number, feetY: number, depth: number, bossId: string) {
  if (!goreOn() || NO_BLOOD.has(bossId)) return;
  const p = vfx(sc, "vfx_bloodpool", x, feetY - 2, { scale: 0.6, depth: Math.min(depth - 1, 6), hold: true, speed: 0.5 });
  if (p) sc.tweens.add({ targets: p, scaleX: 2.1, scaleY: 1.7, duration: 2400, ease: "Sine.out" });
}
