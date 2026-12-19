import Phaser from "phaser";

/**
 * First person: enemies drawn from eight sides (art/fp/foes), so one that isn't coming at you shows its side or its
 * back. Facing you it keeps its moving picture from the 2D room; the turned ones are stills that bob as they walk.
 * An enemy without a set keeps its 2D picture whichever way it faces.
 */

/**
 * Every enemy that has a set, by its 2D picture name (without _walk, _atk and the like). `side` is for the ones whose
 * 2D picture is a side view (the dogs): their set starts an eighth of a turn round, and they use it facing you too.
 */
const SETS: Record<string, { side?: boolean }> = {
  en_ai_pitbull: { side: true },
  en_ai_pitbull_spider: { side: true },
  en_ai_pitbull_twin: { side: true },
  en_cheese_mite: {},
  en_custard_demon: {},
  en_dinner_lady: {},
  en_gravy_lobber: {},
  en_head_of_year: {},
  en_leaping_plushie: {},
  en_mind_imp: {},
  en_mould: {},
  en_mould_pizza: {},
  en_pe_teacher: {},
  en_plushie: {},
  en_pudding_fiend: {},
  en_smolt: {},
  en_supply_teacher: {},
  en_tray_turret: {},
  en_trinket: {},
  en_wisp: {},
  // bosses: their own pictures facing you (they've plenty), these from the other sides
  boss_krandall: {},
  boss_hoard: {},
  boss_cronster: {},
  boss_drongus: {},
  boss_drongus2: {},
  boss_brand: {},
  boss_troll: {},
  boss_pudding_demon: {},
  boss_flatmate: {},
  boss_rival: {},
};

const base = (key: string) => key.replace(/^bossanim_/, "boss_").replace(/_(walk|atk|hurt|hit|die|idle)$/, "");
const asked = new Set<string>();
const heading = new WeakMap<object, { x: number; y: number; a: number }>();

export interface FoeLook {
  /** The strip of eight pictures: facing you, then round clockwise seen from above. */
  key: string;
  /** Which of the eight to show for this enemy seen from (px, py), or -1 for its own 2D picture (facing you). */
  side(e: Phaser.GameObjects.Sprite, px: number, py: number): number;
}

/** Which of eight sides of this enemy you're looking at from (px, py): 0 its front, 2 its face to your right, 4 its back. */
export function fpSide(e: Phaser.GameObjects.Sprite, px: number, py: number): number {
  // which way it's facing: where it says it is, or else the way it last moved
  let a = (e as unknown as { facing?: number }).facing;
  if (typeof a !== "number" || !isFinite(a)) {
    let h = heading.get(e);
    if (!h) heading.set(e, (h = { x: e.x, y: e.y, a: Math.atan2(py - e.y, px - e.x) }));
    const mx = e.x - h.x;
    const my = e.y - h.y;
    if (mx * mx + my * my > 9) {
      h.a = Math.atan2(my, mx);
      h.x = e.x;
      h.y = e.y;
    }
    a = h.a;
  }
  // towards you is 0; towards your right is a quarter turn clockwise
  const tx = px - e.x;
  const ty = py - e.y;
  const tl = Math.hypot(tx, ty) || 1;
  const hx = Math.cos(a);
  const hy = Math.sin(a);
  const fwd = (hx * tx + hy * ty) / tl;
  const right = (hx * ty - hy * tx) / tl;
  return ((Math.round(Math.atan2(right, fwd) / (Math.PI / 4)) % 8) + 8) % 8;
}

export function fpFoeArt(sc: Phaser.Scene, key: string): FoeLook | null {
  const b = base(key);
  const set = SETS[b];
  if (!set) return null;
  const tk = `fpfoe_${b}`;
  if (!sc.textures.exists(tk)) {
    if (!asked.has(tk) && sc.textures.exists(b)) {
      asked.add(tk);
      // (its pictures are the size of the enemy's own)
      const fr = sc.textures.getFrame(b, 0);
      sc.load.spritesheet(tk, `art/fp/foes/${b}.png`, { frameWidth: fr.cutWidth, frameHeight: fr.cutHeight });
      sc.load.start();
    }
    return null;
  }
  return {
    key: tk,
    side(e, px, py) {
      const d = fpSide(e, px, py);
      if (set.side) return (d + 7) % 8;
      return d === 0 ? -1 : d;
    },
  };
}
/** Is this enemy's set still on its way? */
fpFoeArt.pending = (key: string) => !!SETS[base(key)];
