import Phaser from "phaser";
import { G } from "../G";
import type { Controls } from "../combat/Controls";
import { FirstPerson, FP_KEY, fpTownAllowed, fpWanted } from "./firstPerson";

/**
 * First person on a street you walk along (Kreddle's Strip): laptops only, and off unless you switch it on with its
 * key, the same switch as the town and the dungeons. The street carries on as ever underneath.
 *
 * A street like this has nothing you bump into in 2D, so it says here what's solid: `solid` gives how deep (north to
 * south) something standing on the street is, by its picture's name. Those become blocks with their picture on the
 * front; everything else stays a cut-out.
 */
export function fpStrip(
  sc: Phaser.Scene,
  o: {
    me: () => Phaser.GameObjects.Sprite | null;
    controls: () => Controls;
    prompt: () => Phaser.GameObjects.Text | null;
    /** May it be up right now? (Not during a cutscene that takes the camera.) */
    can: () => boolean;
    /** A panel of the scene's own is up over the view. */
    busy: () => boolean;
    solid: (key: string) => number;
    skyline?: string;
    /** Where the street starts, down the 2D picture. */
    groundTop: number;
    /** A fight on the street: your gun's in your hand, and these are the shots in the air. */
    shots?: () => Array<{ spr: Phaser.GameObjects.Image; o: { owner?: string } }>;
    skip?: (o: object) => boolean;
    /** How high up the scene's layers things still stand in the street (default: under 3000). */
    topmost?: number;
    /** Rings, lanes and bars drawn with shapes show too. */
    marks?: boolean;
    /** Things in the air at chest height that aren't shots. */
    floats?: () => object[];
    /** Called just before the view goes up (show whatever the 2D scene had hidden off-screen). */
    prepare?: () => void;
    id: string;
    w: number;
    h: number;
  },
): void {
  if (!fpTownAllowed()) return;
  let view: FirstPerson | null = null;
  const solids = () => {
    const out: Array<{ active: boolean; body: { enable: boolean; x: number; y: number; width: number; height: number } }> = [];
    for (const c of sc.children.list as Array<Phaser.GameObjects.Image>) {
      if ((c.type !== "Image" && c.type !== "Sprite") || !c.texture || c.depth < 4 || c.scrollFactorX !== 1 || (c.originY ?? 0.5) < 0.8) continue;
      const deep = o.solid(c.texture.key);
      if (!deep) continue;
      const w = c.displayWidth * 0.92;
      out.push({ active: true, body: { enable: true, x: c.x - w / 2, y: c.y - deep, width: w, height: deep } });
    }
    return out as unknown as Phaser.GameObjects.GameObject[];
  };
  const sync = () => {
    const me = o.me();
    const want = fpWanted() && !!me && me.active && o.can();
    if (want === !!view) return;
    if (view) {
      view.destroy();
      view = null;
      return;
    }
    o.prepare?.();
    const blocks = solids();
    view = new FirstPerson(sc, {
      player: () => ({ spr: o.me()! }),
      enemies: () => [],
      shots: o.shots ?? (() => []),
      pickups: () => [],
      obstacles: () => blocks,
      controls: o.controls,
      open: true,
      // (the bridge and the puddles lie flat; what stands starts above them)
      standing: 4,
      unarmed: !o.shots,
      skip: o.skip,
      topmost: o.topmost,
      marks: o.marks,
      floats: o.floats,
      prompt: o.prompt,
      busy: o.busy,
      skyline: o.skyline,
      groundTop: o.groundTop,
      id: o.id,
      theme: "town",
      w: o.w,
      h: o.h,
    });
  };
  const key = () => {
    const set = G.meta.settings;
    set.firstPerson = !set.firstPerson;
    G.saveMeta();
  };
  sc.events.on("update", sync);
  sc.input.keyboard?.on(`keydown-${FP_KEY}`, key);
  sc.events.once("shutdown", () => {
    sc.events.off("update", sync);
    sc.input.keyboard?.off(`keydown-${FP_KEY}`, key);
    view?.destroy();
    view = null;
  });
}
