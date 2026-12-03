// The gobby ones (chatter.ts `stepGobs`; owner, 3 Dec: "make certain NPCs get gobby with Grozz, call him a fat
// cunt, and to scream etc when you kill them"): some of them, now and then, never the same line twice, never at a
// man in somebody else's clothes; and every word of it, and every death scream, recorded.
import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { spawnItem } from "../src/core/items";
import { createGame, stepGame } from "../src/stadium/game";
import { GOBS } from "../src/stadium/chatter";
import { PACE, setPace } from "../src/stadium/layout";

const calm = <T,>(f: () => T): T => {
  const was = { kickoffAt: PACE.base, calm: PACE.calm, soft: PACE.soft };
  setPace({ kickoffAt: 540, calm: true, soft: true });
  try { return f(); } finally { setPace(was); }
};
/** Grozz stood beside one fan or local after another, a second each, for a while. */
const walkAbout = (seed: string, secs: number, dress?: (g: ReturnType<typeof createGame>) => void) => {
  const g = createGame(seed), s = g.w.state, st = s.stadium!, pc = s.actors[st.pc];
  dress?.(g);
  const said: { text: string; t: number; by: string }[] = [];
  g.w.bus.on((e) => { if (e.type === "gob") said.push({ text: e.text, t: e.t, by: e.by }); });
  for (let i = 0; i < secs * 60 && !st.ending; i++) {
    if (i % 60 === 0) {
      const folk = Object.values(s.actors).filter((a) => a.npc && (a.npc.job === "fan" || a.npc.job === "local") && !a.dead && !a.hiddenIn);
      const a = folk[(i / 60) % folk.length];
      if (a) { pc.x = a.x + 1.2; pc.y = a.y; pc.moveX = pc.moveY = 0; }
    }
    stepGame(g);
  }
  return said;
};

test("some of them have a go at him as he passes: a fat cunt, never the same line twice, twenty seconds apart", () => calm(() => {
  const said = walkAbout("gobs-1", 240);
  assert.ok(said.length >= 4, `only ${said.length} said anything in four minutes`);
  assert.equal(new Set(said.map((x) => x.text)).size, said.length, "a line came round twice");
  assert.equal(new Set(said.map((x) => x.by)).size, said.length, "the same man had two goes");
  for (const x of said) assert.ok(GOBS.includes(x.text));
  for (let i = 1; i < said.length; i++) assert.ok(said[i].t - said[i - 1].t >= 60 * 22, "two came too close together");
  assert.ok(said.some((x) => /fat cunt/i.test(x.text)) || said.length < GOBS.length);
}));

test("in a steward's coat he gets no lip", () => calm(() => {
  const said = walkAbout("gobs-2", 180, (g) => {
    const s = g.w.state, pc = s.actors[s.stadium!.pc];
    if (pc.worn.outer) delete pc.worn.outer;
    spawnItem(s, "hivis", { k: "worn", a: pc.id, slot: "outer" });
  });
  assert.equal(said.length, 0);
}));

test("every gob is recorded in a man's voice and a woman's, and so is every death scream", () => {
  const voices = JSON.parse(readFileSync("assets/audio/voices.json", "utf8")) as Record<string, string>;
  for (const t of GOBS) {
    assert.ok(voices[t], `no recording listed for "${t}"`);
    for (const v of ["", "_f"]) assert.ok(existsSync(`assets/audio/${voices[t]}${v}.mp3`), `${voices[t]}${v}.mp3 missing`);
  }
  for (const k of "abcd") for (const v of ["", "_f"]) assert.ok(existsSync(`assets/audio/v_die_${k}${v}.mp3`), `v_die_${k}${v}.mp3 missing`);
});
