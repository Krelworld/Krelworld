import { describe, expect, it } from "vitest";
import { ALL_EPISODES } from "../src/content/television/channels";
import { cleanFeed, type TVEpisode } from "../src/game/systems/tv";

const ep = (id: string) => ALL_EPISODES.find((e) => e.id === id) as TVEpisode;
const kinds = (e: TVEpisode, n: number) => e.beats.slice(0, n).map((b) => (b.type === "titleCard" ? `title:${b.text}` : b.type === "music" ? `music:${b.mode}` : b.type));

describe("cleanFeed (the programme without the channel's front matter)", () => {
  it("opens a bulletin on the studio and keeps its headline, without the ident or the theme", () => {
    const c = cleanFeed(ep("krews_wildern"), ["KRUNCHE NEWS"]);
    expect(kinds(c, 3)).toEqual(["shot", "title:BREAKING: WILDERN ACADEMY DESTROYED", "speaker"]);
  });

  it("drops a show's title cards", () => {
    const c = cleanFeed(ep("sketch_grocery"));
    expect(c.beats[0].type).toBe("shot");
    expect(c.beats.some((b) => b.type === "titleCard" && /KREZZ SKETCH SHOW|AISLE NINE/.test(b.text))).toBe(false);
  });

  it("keeps music that plays under the programme", () => {
    const c = cleanFeed(ep("creation_myth"));
    expect(kinds(c, 2)).toEqual(["music:start", "shot"]);
  });

  it("loses nothing but front matter, and leaves the episode itself alone", () => {
    for (const e of ALL_EPISODES as TVEpisode[]) {
      const before = e.beats.length;
      const c = cleanFeed(e, ["KRUNCHE NEWS", "KRUNCHE NEWS SPORT"]);
      const count = (x: TVEpisode, t: string) => x.beats.filter((b) => b.type === t).length;
      expect(count(c, "speaker")).toBe(count(e, "speaker"));
      expect(count(c, "direction")).toBe(count(e, "direction"));
      expect(count(c, "shot")).toBe(count(e, "shot"));
      expect(e.beats.length).toBe(before);
    }
  });
});
