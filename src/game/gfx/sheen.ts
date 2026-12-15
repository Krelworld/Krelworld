import Phaser from "phaser";
import { setVfxListener } from "./Vfx";
import { G } from "../G";
import { isMobile } from "../mobile/flag";

/**
 * SHEEN: lighting and glow for a top-down dungeon room, with no change to the art underneath.
 *
 *  - a light map (multiplied over the room): a dim, tinted ambient, pools of light under the ceiling lamps, a soft light
 *    on the player, and coloured light from shots, pickups, fires and explosions; a vignette round the edge
 *  - a glow map (added over the room): halos on shots and pickups, flashes from explosions, drifting dust in the light
 *  - blob shadows under everyone, and under the furniture
 *
 * Both maps are small render textures (half the screen's size) redrawn every frame from a single soft "light" stamp,
 * so the cost doesn't grow with what's on screen. The room's own objects are never touched.
 */

export interface SheenTheme {
  /** What the room is multiplied by where no light falls (a tinted grey; darker = moodier). */
  ambient: number;
  /** Ceiling lamps: colour, how far apart they hang, how wide each pool is, and how strong. */
  pool: { color: number; dx: number; dy: number; r: number; power: number; flicker?: number };
  /** The light the player carries. */
  self: { color: number; r: number; power: number };
  /** Dust drifting in the light (0 for none). */
  motes: { color: number; n: number };
  /** How dark the corners go (0..1). */
  vignette: number;
  /** Shadows under people and furniture (0..1). */
  shadow: number;
  /** A soft bloom over the whole picture (0 for none; 1 = no change in brightness, a little over = a gentle glow). */
  bloom: number;
}

const T = (ambient: number, pool: SheenTheme["pool"], self: SheenTheme["self"], motes: SheenTheme["motes"], vignette: number, shadow: number): SheenTheme => ({ ambient, pool, self, motes, vignette, shadow, bloom: 0 });

export const SHEEN_THEMES: Record<string, SheenTheme> = {
  // a school at dusk: the strip lights are on, the corners have gone blue
  school: T(0x77739c, { color: 0xffedc4, dx: 300, dy: 250, r: 200, power: 0.85 }, { color: 0xfff6e0, r: 150, power: 0.5 }, { color: 0xfff1c9, n: 26 }, 0.5, 0.36),
  // a big house by candlelight: amber pools a long way apart, deep brown-purple between them
  mansion: T(0x665a7c, { color: 0xffc98a, dx: 340, dy: 280, r: 210, power: 0.85, flicker: 0.14 }, { color: 0xffe2b8, r: 170, power: 0.55 }, { color: 0xffd9a0, n: 22 }, 0.6, 0.4),
  // a lounge with the lamps on: soft, close, a little pink
  lounge: T(0x86799a, { color: 0xffe3c2, dx: 280, dy: 240, r: 200, power: 0.8 }, { color: 0xfff1dc, r: 150, power: 0.45 }, { color: 0xffe9d0, n: 18 }, 0.45, 0.32),
  // a works at night: cold steel, sodium lamps, embers in the air
  industrial: T(0x5f6c8c, { color: 0xffbf7a, dx: 360, dy: 300, r: 220, power: 0.85, flicker: 0.08 }, { color: 0xfff0d8, r: 170, power: 0.55 }, { color: 0xff9a4a, n: 30 }, 0.6, 0.42),
  // a temple by torchlight: gold on violet, and the torches gutter
  temple: T(0x6a6088, { color: 0xffb968, dx: 320, dy: 260, r: 200, power: 0.9, flicker: 0.2 }, { color: 0xffe6b8, r: 165, power: 0.55 }, { color: 0xffd76a, n: 26 }, 0.58, 0.4),
  // inside somebody: wet, red and close
  colon: T(0x8c6470, { color: 0xffc9b8, dx: 300, dy: 260, r: 190, power: 0.7, flicker: 0.1 }, { color: 0xffe0d0, r: 165, power: 0.55 }, { color: 0xd4ff8a, n: 16 }, 0.62, 0.36),
  // inside somebody's head: pink and electric
  mind: T(0x8468ac, { color: 0xffc4f2, dx: 300, dy: 250, r: 210, power: 0.8, flicker: 0.12 }, { color: 0xf4e4ff, r: 170, power: 0.55 }, { color: 0x9ff3ff, n: 30 }, 0.55, 0.34),
  // the citadel: black stone, cold violet light
  citadel: T(0x5c5682, { color: 0xd9ccff, dx: 340, dy: 280, r: 210, power: 0.8, flicker: 0.06 }, { color: 0xeee6ff, r: 175, power: 0.6 }, { color: 0xc4a8ff, n: 24 }, 0.62, 0.42),
};

/**
 * The lighting for a room of this theme, or undefined for none: the player can switch it off in SETTINGS, and a theme
 * nobody has lit yet gets the school's.
 */
export function sheenFor(theme: string): SheenTheme | undefined {
  if (G.meta?.settings?.lighting === false) return undefined;
  return SHEEN_THEMES[theme] ?? SHEEN_THEMES.school;
}

/** Light thrown by the drawn effects (gfx/Vfx.ts) as they play: colour, radius, how long it lasts, strength. */
const VFX_LIGHT: Record<string, { color: number; r: number; ms: number; power: number }> = {
  vfx_barrelboom: { color: 0xffc27a, r: 330, ms: 1000, power: 1 },
  vfx_rift: { color: 0xd58bff, r: 130, ms: 800, power: 0.7 },
  vfx_impact: { color: 0xfff2c4, r: 55, ms: 150, power: 0.55 },
  vfx_boom: { color: 0xffc27a, r: 230, ms: 700, power: 1 },
  vfx_bigboom: { color: 0xffc27a, r: 330, ms: 900, power: 1 },
  vfx_mushroom: { color: 0xffc46b, r: 520, ms: 2200, power: 1 },
  vfx_blastsmoke: { color: 0xff9a3a, r: 260, ms: 500, power: 0.7 },
  vfx_muzzle: { color: 0xffe08a, r: 95, ms: 110, power: 0.8 },
  vfx_hit: { color: 0xffffff, r: 60, ms: 120, power: 0.6 },
  vfx_crit: { color: 0xffe14d, r: 110, ms: 220, power: 0.9 },
  vfx_sparks: { color: 0xffd98a, r: 90, ms: 260, power: 0.7 },
  vfx_shock: { color: 0x8be9ff, r: 170, ms: 300, power: 0.9 },
  vfx_heal: { color: 0x86efac, r: 130, ms: 700, power: 0.7 },
  vfx_fart: { color: 0xb6f23a, r: 120, ms: 600, power: 0.45 },
  vfx_coins: { color: 0xffd23f, r: 90, ms: 500, power: 0.5 },
  vfx_fire: { color: 0xff8a2a, r: 120, ms: 900, power: 0.7 },
  vfx_pixeldeath: { color: 0xffffff, r: 100, ms: 260, power: 0.5 },
};

/** Things in the room that give off light of their own, by the picture they're drawn with. `pulse`: beats a second. */
const PROP_LIGHT: Record<string, { color: number; r: number; power: number; pulse?: number; glow?: number; dy?: number }> = {
  p_wonking: { color: 0xff7ad9, r: 210, power: 0.55, pulse: 0.5, glow: 0.16 },
  p_vending: { color: 0x9fe8ff, r: 150, power: 0.5, glow: 0.12 },
  sp_barrel: { color: 0xff4a3a, r: 95, power: 0.45, pulse: 1.4, glow: 0.2 },
  dd_servery_anim: { color: 0xffd9a0, r: 170, power: 0.4, dy: 20 },
};

const PICKUP_GLOW: Record<string, number> = { coin: 0xffd23f, krezz: 0xc084fc, heal: 0x86efac, crobley: 0xffd23f, quest: 0xffd23f, bottle: 0xff9ecf, bongo: 0xfbbf24, ammo: 0x93c5fd };

// --- dark rooms ---------------------------------------------------------------------------------------------------
// The light map can only darken, so a room whose floor is already dark (the Citadel, the gym, the range) would go to
// mud under the same ambient as a bright one. The darker the floor, the nearer white the ambient and the lighter the
// corners; the pools, glows and shadows still do their work.

const lumaCache = new Map<string, number>();

/** How bright the room's floor is (0..1): the average of its tile, times its tint. 0.5 if it can't be read. */
function floorLuma(sc: Phaser.Scene): number {
  return floorOf.get(sc) ?? 0.5;
}

const floorOf = new WeakMap<Phaser.Scene, number>();

/** The room's floor, as it's laid (the dressing bakes it into one picture afterwards, so it's measured here). */
export function noteFloor(sc: Phaser.Scene, floor: Phaser.GameObjects.TileSprite) {
  floorOf.set(sc, tileLuma(floor));
}

function tileLuma(floor: Phaser.GameObjects.TileSprite): number {
  // (the tile it was made from: its own texture is a canvas Phaser fills in on the first draw)
  const f = (floor as unknown as { displayFrame?: Phaser.Textures.Frame }).displayFrame ?? floor.frame;
  const id = `${f.texture.key}/${f.name}`;
  let base = lumaCache.get(id);
  if (base === undefined) {
    base = 0.5;
    try {
      const c = document.createElement("canvas");
      c.width = c.height = 16;
      const g = c.getContext("2d", { willReadFrequently: true });
      if (g) {
        g.drawImage(f.source.image as CanvasImageSource, f.cutX, f.cutY, f.cutWidth, f.cutHeight, 0, 0, 16, 16);
        const px = g.getImageData(0, 0, 16, 16).data;
        let sum = 0;
        for (let i = 0; i < px.length; i += 4) sum += (px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11) / 255;
        base = sum / 256;
      }
    } catch {
      // (a floor that can't be read is lit as a middling one)
    }
    lumaCache.set(id, base);
  }
  const t = floor.tintTopLeft;
  const tint = (((t >> 16) & 255) * 0.3 + ((t >> 8) & 255) * 0.59 + (t & 255) * 0.11) / 255;
  return base * tint;
}

const mix = (a: number, b: number, k: number) => {
  const ch = (sh: number) => Math.round(((a >> sh) & 255) * (1 - k) + ((b >> sh) & 255) * k);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
};

/** The theme, eased off for a floor this dark. */
function easedFor(theme: SheenTheme, luma: number): SheenTheme {
  const k = Math.min(1, Math.max(0, (0.48 - luma) / 0.3));
  if (k <= 0) return theme;
  return { ...theme, ambient: mix(theme.ambient, 0xd6d2e4, k * 0.8), vignette: theme.vignette * (1 - 0.55 * k), shadow: theme.shadow * (1 - 0.3 * k), self: { ...theme.self, power: theme.self.power * (1 - 0.3 * k) } };
}

// the maps' resolution against the screen's (phones: smaller maps and half the dust; the look is the same)
const PHONE = isMobile();
const S = PHONE ? 0.34 : 0.5;
const MARGIN = 96; // world px beyond the view on every side (the camera moves after the scene's update)

interface Flash { x: number; y: number; color: number; r: number; power: number; at: number; ms: number }

function ensureTextures(sc: Phaser.Scene) {
  if (!sc.textures.exists("sheen_light")) {
    const n = 128;
    const t = sc.textures.createCanvas("sheen_light", n, n);
    if (t) {
      const ctx = t.getContext();
      const g = ctx.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.25, "rgba(255,255,255,0.78)");
      g.addColorStop(0.55, "rgba(255,255,255,0.32)");
      g.addColorStop(0.8, "rgba(255,255,255,0.08)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, n, n);
      t.refresh();
      t.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
  }
  if (!sc.textures.exists("sheen_px")) {
    const t = sc.textures.createCanvas("sheen_px", 4, 4);
    if (t) {
      const ctx = t.getContext();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 4, 4);
      t.refresh();
    }
  }
  if (!sc.textures.exists("sheen_vig")) {
    const w = 240;
    const h = 135;
    const t = sc.textures.createCanvas("sheen_vig", w, h);
    if (t) {
      const ctx = t.getContext();
      ctx.save();
      ctx.scale(1, h / w);
      const g = ctx.createRadialGradient(w / 2, w / 2, w * 0.3, w / 2, w / 2, w * 0.74);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(0.6, "rgba(0,0,0,0.35)");
      g.addColorStop(1, "rgba(0,0,0,1)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, w);
      ctx.restore();
      t.refresh();
      t.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
  }
}

/** A cheap, steady pseudo-random number in 0..1 from an integer. */
function rnd(i: number) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Light a dungeon room. `sc` is the DungeonScene (read through a loose type: its lists are private).
 * Everything made here goes when the scene shuts down.
 */
export function attachSheen(sc: Phaser.Scene, base: SheenTheme) {
  ensureTextures(sc);
  const luma = floorLuma(sc);
  const theme = easedFor(base, luma);
  const d = sc as unknown as {
    room: { w: number; h: number };
    player?: { spr: Phaser.GameObjects.Sprite };
    enemies?: Phaser.GameObjects.Sprite[];
    shots?: { spr: Phaser.GameObjects.Image; o: { color?: number; owner: string; scale?: number } }[];
    pickups?: { spr: Phaser.GameObjects.Image; kind: string }[];
    companion?: { spr: Phaser.GameObjects.Sprite } | null;
    boss?: Phaser.GameObjects.Sprite | { spr?: Phaser.GameObjects.Sprite } | null;
    bros?: { spr?: Phaser.GameObjects.Sprite }[];
    obstacles?: Phaser.Physics.Arcade.StaticGroup;
    door?: Phaser.GameObjects.Image;
    isFlyer?: (type: string) => boolean;
  };
  const cam = sc.cameras.main;
  const W = sc.scale.width + MARGIN * 2;
  const H = sc.scale.height + MARGIN * 2;
  const tw = Math.ceil(W * S);
  const th = Math.ceil(H * S);
  const ADD = Phaser.BlendModes.ADD;

  const light = sc.add.renderTexture(0, 0, tw, th).setOrigin(0).setDepth(1900).setBlendMode(Phaser.BlendModes.MULTIPLY);
  const glow = sc.add.renderTexture(0, 0, tw, th).setOrigin(0).setDepth(1901).setBlendMode(ADD);
  for (const rt of [light, glow]) {
    rt.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    rt.setDisplaySize(W, H);
  }
  // (SCREEN: light on light builds up without burning out, and it doesn't depend on what's in the map's alpha)
  const stamp = sc.make.image({ key: "sheen_light", add: false }).setBlendMode(Phaser.BlendModes.SCREEN);
  // (the maps are wiped with a drawn rectangle, not fill(): that one draws with whatever blend mode was last in use)
  const wipe = sc.make.image({ key: "sheen_px", add: false }).setOrigin(0).setDisplaySize(tw, th);
  const vig = sc.make.image({ key: "sheen_vig", add: false }).setOrigin(0);
  // (the camera's effects are cleared when a room starts, so this one goes with the room)
  const fx = (cam as unknown as { postFX?: { addBloom?: (c: number, ox: number, oy: number, blur: number, strength: number, steps: number) => unknown } }).postFX;
  if (theme.bloom > 0) fx?.addBloom?.(0xffffff, 1, 1, 1, theme.bloom, 4);
  const shadows = sc.add.graphics().setDepth(2.6);
  const propShadows = sc.add.graphics().setDepth(2.5);

  // furniture: a flat shadow at the foot of each solid thing, drawn once
  const drawPropShadows = () => {
    propShadows.clear();
    propShadows.fillStyle(0x0b0614, theme.shadow * 0.8);
    for (const o of (d.obstacles?.getChildren() ?? []) as Phaser.GameObjects.Rectangle[]) {
      if (!o.active || o.width < 8) continue;
      const b = o.getBounds();
      propShadows.fillEllipse(b.centerX, b.bottom - 1, b.width * 1.12, Math.min(26, Math.max(10, b.height * 0.36)));
    }
  };
  let propCount = -1;

  // effects throw light as they play
  const flashes: Flash[] = [];
  setVfxListener((scene, key, x, y, scale) => {
    if (scene !== sc) return;
    const v = VFX_LIGHT[key];
    if (!v) return;
    const k = Math.min(2.2, Math.max(0.5, scale));
    flashes.push({ x, y, color: v.color, r: v.r * (0.6 + 0.4 * k), power: v.power, at: sc.time.now, ms: v.ms });
    if (flashes.length > 40) flashes.shift();
  });

  // what gives off light in the room is looked up now and then (barrels blow up, machines don't move)
  let props: { o: Phaser.GameObjects.Image; c?: Phaser.GameObjects.Container; def: (typeof PROP_LIGHT)[string] }[] = [];
  let propsAt = -1e9;
  const findProps = () => {
    props = [];
    const look = (o: Phaser.GameObjects.GameObject, c?: Phaser.GameObjects.Container) => {
      const key = (o as Phaser.GameObjects.Image).texture?.key;
      const def = key ? PROP_LIGHT[key] : undefined;
      if (def) props.push({ o: o as Phaser.GameObjects.Image, c, def });
    };
    for (const o of sc.children.list) {
      if (o instanceof Phaser.GameObjects.Container) for (const k of o.list) look(k, o);
      else look(o);
    }
  };

  const put = (rt: Phaser.GameObjects.RenderTexture, ox: number, oy: number, x: number, y: number, r: number, color: number, power: number) => {
    if (power <= 0.01 || r <= 1) return;
    stamp.setScale((r * 2 * S) / 128).setTint(color).setAlpha(Math.min(1, power));
    rt.batchDraw(stamp, (x - ox) * S, (y - oy) * S);
  };

  const tick = () => {
    if (!light.visible) return;
    const now = sc.time.now;
    const v = cam.worldView;
    // the maps sit over the view (with a margin), on whole pixels of their own grid so the light doesn't shimmer
    const ox = Math.floor((v.x - MARGIN) / 2) * 2;
    const oy = Math.floor((v.y - MARGIN) / 2) * 2;
    light.setPosition(ox, oy);
    glow.setPosition(ox, oy);
    const inView = (x: number, y: number, r: number) => x + r > ox && x - r < ox + W && y + r > oy && y - r < oy + H;

    // ---- shadows
    shadows.clear();
    shadows.fillStyle(0x0b0614, theme.shadow);
    const blob = (s: Phaser.GameObjects.Sprite | undefined, lift = 0) => {
      if (!s || !s.active || !s.visible || s.alpha < 0.3) return;
      const w = Math.min(110, Math.max(26, s.displayWidth * 0.8));
      shadows.fillEllipse(s.x, s.y + s.displayHeight * (1 - s.originY) - 4 + lift, w * (lift ? 0.7 : 1), w * 0.34);
    };
    blob(d.player?.spr);
    blob(d.companion?.spr);
    // (a boss that is its own sprite is in the enemies' list or not, by boss: one shadow either way)
    const boss = d.boss as (Phaser.GameObjects.Sprite & { spr?: Phaser.GameObjects.Sprite }) | null | undefined;
    const bossSpr = boss?.spr ?? (boss && typeof boss.displayWidth === "number" ? boss : undefined);
    if (bossSpr && !(d.enemies ?? []).includes(bossSpr)) blob(bossSpr);
    for (const b of d.bros ?? []) blob(b.spr);
    for (const e of d.enemies ?? []) blob(e, d.isFlyer?.((e as unknown as { type: string }).type as string) ? 14 : 0);
    const n = d.obstacles?.getLength() ?? 0;
    if (n !== propCount) {
      propCount = n;
      drawPropShadows();
    }

    // ---- the light map
    light.beginDraw();
    light.batchDraw(wipe.setTint(theme.ambient), 0, 0);
    const p = theme.pool;
    // (lamps hum; candles and torches gutter: two sines that never quite line up)
    const fl = p.flicker ?? 0.06;
    const flick = (i: number) => 1 - fl + fl * (0.6 * Math.sin(now / (900 - fl * 2500) + i * 1.7) + 0.4 * Math.sin(now / 130 + i * 4.1) * (fl > 0.1 ? 1 : 0));
    for (let gx = Math.floor(ox / p.dx); gx * p.dx < ox + W + p.r; gx++)
      for (let gy = Math.floor(oy / p.dy); gy * p.dy < oy + H + p.r; gy++) {
        const x = gx * p.dx + p.dx / 2;
        const y = gy * p.dy + p.dy / 2;
        if (x < 0 || y < 0 || x > d.room.w || y > d.room.h) continue;
        put(light, ox, oy, x, y, p.r, p.color, p.power * flick(gx * 7 + gy * 13));
      }
    const me = d.player?.spr;
    if (me?.active) put(light, ox, oy, me.x, me.y, theme.self.r, theme.self.color, theme.self.power);
    if (d.door?.active) put(light, ox, oy, d.door.x, d.door.y + 10, 150, 0xfff0cf, 0.6);
    if (now - propsAt > 400) {
      propsAt = now;
      findProps();
    }
    for (const pr of props) {
      if (!pr.o.active || (pr.c && (!pr.c.active || !pr.c.visible))) continue;
      const x = pr.o.x + (pr.c?.x ?? 0);
      const y = pr.o.y + (pr.c?.y ?? 0) + (pr.def.dy ?? 0);
      if (!inView(x, y, pr.def.r)) continue;
      const beat = pr.def.pulse ? 0.75 + 0.25 * Math.sin((now / 1000) * pr.def.pulse * Math.PI * 2 + x) : 1;
      put(light, ox, oy, x, y, pr.def.r, pr.def.color, pr.def.power * beat);
    }
    for (const sh of d.shots ?? []) {
      const s = sh.spr;
      if (!s.active || !inView(s.x, s.y, 80)) continue;
      put(light, ox, oy, s.x, s.y, 78 * (sh.o.scale ?? 1), sh.o.color ?? (sh.o.owner === "enemy" ? 0xff6b6b : 0xfff2b0), 0.75);
    }
    for (const pk of d.pickups ?? []) {
      const s = pk.spr;
      if (!s.active || !inView(s.x, s.y, 60)) continue;
      put(light, ox, oy, s.x, s.y, 56, PICKUP_GLOW[pk.kind] ?? 0xffffff, 0.5);
    }
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i];
      const t = (now - f.at) / f.ms;
      if (t >= 1 || t < 0) {
        flashes.splice(i, 1);
        continue;
      }
      // (full for most of its life, then gone quickly: the effect itself must never sit in the dark)
      if (inView(f.x, f.y, f.r)) put(light, ox, oy, f.x, f.y, f.r * (0.8 + 0.2 * t), f.color, f.power * (1 - t * t * t));
    }
    // the corners fall away (drawn in the view's own frame, wherever the maps sit)
    if (theme.vignette > 0) {
      vig.setAlpha(theme.vignette).setDisplaySize(v.width * S, v.height * S);
      light.batchDraw(vig, (v.x - ox) * S, (v.y - oy) * S);
    }
    light.endDraw();

    // ---- the glow map
    glow.clear();
    glow.beginDraw();
    for (const sh of d.shots ?? []) {
      const s = sh.spr;
      if (!s.active || !inView(s.x, s.y, 40)) continue;
      const c = sh.o.color ?? (sh.o.owner === "enemy" ? 0xff6b6b : 0xfff2b0);
      put(glow, ox, oy, s.x, s.y, 30 * (sh.o.scale ?? 1), c, 0.55);
    }
    for (const pr of props) {
      if (!pr.def.glow || !pr.o.active || (pr.c && (!pr.c.active || !pr.c.visible))) continue;
      const x = pr.o.x + (pr.c?.x ?? 0);
      const y = pr.o.y + (pr.c?.y ?? 0);
      if (!inView(x, y, pr.def.r)) continue;
      const beat = pr.def.pulse ? 0.6 + 0.4 * Math.sin((now / 1000) * pr.def.pulse * Math.PI * 2 + x) : 1;
      put(glow, ox, oy, x, y, pr.def.r * 0.55, pr.def.color, pr.def.glow * beat);
    }
    for (const pk of d.pickups ?? []) {
      const s = pk.spr;
      if (!s.active || !inView(s.x, s.y, 40)) continue;
      put(glow, ox, oy, s.x, s.y, 26, PICKUP_GLOW[pk.kind] ?? 0xffffff, 0.22 + 0.12 * Math.sin(now / 260 + s.x));
    }
    for (const f of flashes) {
      const t = (now - f.at) / f.ms;
      if (t < 0 || t >= 1 || !inView(f.x, f.y, f.r)) continue;
      put(glow, ox, oy, f.x, f.y, f.r * 0.55 * (0.6 + 0.6 * t), f.color, f.power * 0.4 * (1 - t) * (1 - t));
      // a white-hot heart for the first moments of a big one
      if (f.r > 200 && t < 0.35) put(glow, ox, oy, f.x, f.y, f.r * 0.3, 0xfff6d8, 0.5 * (1 - t / 0.35));
    }
    // dust in the lamplight: each mote drifts on its own slow path, wrapping round the view
    const m = theme.motes;
    for (let i = 0; i < (PHONE ? m.n >> 1 : m.n); i++) {
      const sp = 4 + rnd(i) * 9;
      const wx = rnd(i + 50) * W + (now / 1000) * sp + Math.sin(now / 2300 + i) * 14;
      const wy = rnd(i + 90) * H - (now / 1000) * sp * 0.45 + Math.cos(now / 1900 + i * 2) * 10;
      const x = ox + ((((wx - ox) % W) + W) % W);
      const y = oy + ((((wy - oy) % H) + H) % H);
      const tw2 = 0.5 + 0.5 * Math.sin(now / 700 + i * 2.3);
      put(glow, ox, oy, x, y, 5 + rnd(i + 7) * 4, m.color, 0.1 + 0.16 * tw2);
    }
    glow.endDraw();
  };

  // (for comparing by eye: the debug console can switch the whole thing off and on)
  (sc as unknown as { sheenInfo?: () => unknown }).sheenInfo = () => ({ luma: +luma.toFixed(3), ambient: theme.ambient.toString(16) });
  (sc as unknown as { sheenShow?: (on: boolean) => void }).sheenShow = (on) => {
    for (const o of [light, glow, shadows, propShadows]) o.setVisible(on);
  };
  sc.events.on(Phaser.Scenes.Events.POST_UPDATE, tick);
  sc.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    sc.events.off(Phaser.Scenes.Events.POST_UPDATE, tick);
    setVfxListener(null);
    // (the scene object is used again for the next room, which may not be lit)
    delete (sc as unknown as { sheenShow?: unknown }).sheenShow;
    delete (sc as unknown as { sheenInfo?: unknown }).sheenInfo;
    stamp.destroy();
    wipe.destroy();
    vig.destroy();
  });
  tick();
}
