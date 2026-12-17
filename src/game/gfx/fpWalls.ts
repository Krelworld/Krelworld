/**
 * First person: a room's own four walls (art/fp/walls), for the rooms that have had them painted. The 2D room shows
 * its back wall as a strip and the other three as thin edges; here each is a picture as long as the wall, with the
 * things a place like it would have along it (a school's lockers and classroom doors; a house's wallpaper, stairs and
 * furniture). Fetched the first time the room is seen in first person; until they arrive the room's plain tile stands in.
 */
export interface WallPix {
  w: number;
  h: number;
  d: Uint32Array;
}

/** What's overhead: a house's plaster and pendant lamps, a school's panels, a cellar's bare concrete and pipes. */
export type Ceiling = "plaster" | "panels" | "concrete";

export const WALLED: Record<string, { ceil: Ceiling }> = {
  "wildern:0": { ceil: "panels" },
  "wildern:1": { ceil: "panels" },
  "wildern:2": { ceil: "concrete" },
  "wildern:3": { ceil: "plaster" },
  "polson_towers:0": { ceil: "plaster" },
  "polson_towers:1": { ceil: "plaster" },
  "polson_towers:2": { ceil: "plaster" },
  "polson_towers:3": { ceil: "plaster" },
};

/** The colour the room's own back-wall strip is swapped for while its painted wall stands in (see FirstPerson.key). */
export const KEY = 0xff00ff;

const GOT = new Map<string, Array<WallPix | null>>();

/** The room's walls, back first and then round to the right (north, east, south, west): each null until it's arrived. */
export function wallsFor(id: string): Array<WallPix | null> | null {
  if (!WALLED[id]) return null;
  let had = GOT.get(id);
  if (!had) {
    const made: Array<WallPix | null> = [null, null, null, null];
    had = made;
    GOT.set(id, made);
    const name = id.replace(":", "_");
    ["n", "e", "s", "w"].forEach((n, i) => {
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement("canvas");
          c.width = img.width;
          c.height = img.height;
          const x = c.getContext("2d", { willReadFrequently: true })!;
          x.drawImage(img, 0, 0);
          made[i] = { w: c.width, h: c.height, d: new Uint32Array(x.getImageData(0, 0, c.width, c.height).data.buffer) };
        } catch {
          /* stays the plain tile */
        }
      };
      img.src = `art/fp/walls/${name}_${n}.png`;
    });
  }
  return had;
}
