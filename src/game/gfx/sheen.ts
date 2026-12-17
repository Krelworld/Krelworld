import Phaser from "phaser";
import { setVfxListener } from "./Vfx";
import { G } from "../G";
import { isMobile } from "../mobile/flag";

/**
 * SHEEN: shadows and glow for a top-down dungeon room, with no change to the art underneath or to how bright it is.
 *
 *  - blob shadows under everyone, and at the foot of the furniture
 *  - a glow map (added over the room): halos on shots and pickups, a pulse from the machines, flashes from explosions
 *
 * The glow map is one small render texture (half the screen's size) redrawn every frame from a single soft "light"
 * stamp, so the cost doesn't grow with what's on screen. The room's own objects are never touched.
 *
 * (It used to dim and tint the room as well, with pools of lamplight, dark corners and dust. That went: the rooms are
 * as bright as they were drawn.)
 */

/** How dark the shadows are (0..1) on an ordinary floor. */
const SHADOW = 0.38;

/** Whether a room gets its shadows and glow: the player can switch them off in SETTINGS. */
export function sheenOn(): boolean {
  return G.meta?.settings?.lighting !== false;
}

/** The flash the drawn effects (gfx/Vfx.ts) give off as they play: colour, radius, how long it lasts, strength. */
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

/** Things in the room that glow, by the picture they're drawn with. `pulse`: beats a second. */
const PROP_LIGHT: Record<string, { color: number; r: number; pulse?: number; glow: number }> = {
  p_wonking: { color: 0xff7ad9, r: 210, pulse: 0.5, glow: 0.16 },
  p_vending: { color: 0x9fe8ff, r: 150, glow: 0.12 },
  sp_barrel: { color: 0xff4a3a, r: 95, pulse: 1.4, glow: 0.2 },
};

const PICKUP_GLOW: Record<string, number> = { coin: 0xffd23f, krezz: 0xc084fc, heal: 0x86efac, crobley: 0xffd23f, quest: 0xffd23f, bottle: 0xff9ecf, bongo: 0xfbbf24, ammo: 0x93c5fd };

// --- dark rooms ---------------------------------------------------------------------------------------------------
// A shadow on a floor that's already dark (the Citadel, the gym, the range) only muddies it: the darker the floor, the
// lighter the shadows.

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

/** How dark the shadows are on a floor this bright. */
function shadowFor(luma: number): number {
  const k = Math.min(1, Math.max(0, (0.48 - luma) / 0.3));
  return SHADOW * (1 - 0.3 * k);
}

// the glow map's resolution against the screen's (phones: a smaller map; the look is the same)
const S = isMobile() ? 0.34 : 0.5;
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
}

/**
 * Shadows and glow for a dungeon room. `sc` is the DungeonScene (read through a loose type: its lists are private).
 * Everything made here goes when the scene shuts down.
 */
export function attachSheen(sc: Phaser.Scene) {
  ensureTextures(sc);
  const luma = floorLuma(sc);
  const shadow = shadowFor(luma);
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
    isFlyer?: (type: string) => boolean;
  };
  const cam = sc.cameras.main;
  const W = sc.scale.width + MARGIN * 2;
  const H = sc.scale.height + MARGIN * 2;
  const tw = Math.ceil(W * S);
  const th = Math.ceil(H * S);
  const ADD = Phaser.BlendModes.ADD;

  const glow = sc.add.renderTexture(0, 0, tw, th).setOrigin(0).setDepth(1901).setBlendMode(ADD);
  glow.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  glow.setDisplaySize(W, H);
  // (SCREEN: glow on glow builds up without burning out)
  const stamp = sc.make.image({ key: "sheen_light", add: false }).setBlendMode(Phaser.BlendModes.SCREEN);
  const shadows = sc.add.graphics().setDepth(2.6);
  const propShadows = sc.add.graphics().setDepth(2.5);

  // furniture: a flat shadow at the foot of each solid thing, drawn once
  const drawPropShadows = () => {
    propShadows.clear();
    propShadows.fillStyle(0x0b0614, shadow * 0.8);
    for (const o of (d.obstacles?.getChildren() ?? []) as Phaser.GameObjects.Rectangle[]) {
      if (!o.active || o.width < 8) continue;
      const b = o.getBounds();
      propShadows.fillEllipse(b.centerX, b.bottom - 1, b.width * 1.12, Math.min(26, Math.max(10, b.height * 0.36)));
    }
  };
  let propCount = -1;

  // effects flash as they play
  const flashes: Flash[] = [];
  setVfxListener((scene, key, x, y, scale) => {
    if (scene !== sc) return;
    const v = VFX_LIGHT[key];
    if (!v) return;
    const k = Math.min(2.2, Math.max(0.5, scale));
    flashes.push({ x, y, color: v.color, r: v.r * (0.6 + 0.4 * k), power: v.power, at: sc.time.now, ms: v.ms });
    if (flashes.length > 40) flashes.shift();
  });

  // what glows in the room is looked up now and then (barrels blow up, machines don't move)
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
    if (!glow.visible) return;
    const now = sc.time.now;
    const v = cam.worldView;
    // the map sits over the view (with a margin), on whole pixels of its own grid so the glow doesn't shimmer
    const ox = Math.floor((v.x - MARGIN) / 2) * 2;
    const oy = Math.floor((v.y - MARGIN) / 2) * 2;
    glow.setPosition(ox, oy);
    const inView = (x: number, y: number, r: number) => x + r > ox && x - r < ox + W && y + r > oy && y - r < oy + H;

    // ---- shadows
    shadows.clear();
    shadows.fillStyle(0x0b0614, shadow);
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

    if (now - propsAt > 400) {
      propsAt = now;
      findProps();
    }
    // (finished flashes go)
    for (let i = flashes.length - 1; i >= 0; i--) {
      const t = (now - flashes[i].at) / flashes[i].ms;
      if (t >= 1 || t < 0) flashes.splice(i, 1);
    }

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
      if (!pr.o.active || (pr.c && (!pr.c.active || !pr.c.visible))) continue;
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
    glow.endDraw();
  };

  // (for comparing by eye: the debug console can switch the whole thing off and on)
  (sc as unknown as { sheenInfo?: () => unknown }).sheenInfo = () => ({ luma: +luma.toFixed(3), shadow: +shadow.toFixed(3) });
  (sc as unknown as { sheenShow?: (on: boolean) => void }).sheenShow = (on) => {
    for (const o of [glow, shadows, propShadows]) o.setVisible(on);
  };
  sc.events.on(Phaser.Scenes.Events.POST_UPDATE, tick);
  sc.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    sc.events.off(Phaser.Scenes.Events.POST_UPDATE, tick);
    setVfxListener(null);
    // (the scene object is used again for the next room, which may not be lit)
    delete (sc as unknown as { sheenShow?: unknown }).sheenShow;
    delete (sc as unknown as { sheenInfo?: unknown }).sheenInfo;
    stamp.destroy();
  });
  tick();
}
