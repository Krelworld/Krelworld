// The magnetic ball's balance: with it on from the kick-off and the magnet in their net, how often it scores and how
// often England go through, against untouched.   npx tsx tools/ball-balance.ts [N]
// Football alone, the game's half length (as tools/prep-balance.ts).
import { createWorld, stepWorld } from "../src/core/world";
import { setMods, setPull, specialBall } from "../src/football/api";
import type { MatchMods, TeamMods } from "../src/football/types";
import { createMatch, TEAMS } from "../src/football/setup";
import { dirOf } from "../src/football/util";

const blank = (): TeamMods => ({ hyper: 0, slow: 0, lost: 0, ragged: 0, keen: 0, swarm: 0, feed: 0, clumsy: [], shun: null });
/** `stung`: the side it was scored against come out up for it (the game: fstates "motivated"): 0 no, 1 to half-time, 2 to the end. */
function play(seed: string, magnet: boolean, stung = 0) {
  const w = createWorld(seed);
  const m = createMatch(w, TEAMS.ENG, TEAMS.POR, { halfSeconds: 450, halfTimeSeconds: 1, knockout: true });
  let set = false, pulled = 0, scored = 0;
  w.bus.on((e: any) => { if (e.type === "fb_ball_pulled") pulled++; if (e.type === "fb_goal" && e.team === 0 && pulled && !scored && m.clock < 60) scored = 1; });
  let on = false;
  while (m.phase !== "finished" && w.state.tick < 60 * 60 * 40) {
    stepWorld(w);
    if (stung && scored && !on && m.period === 1) { on = true; const mods: MatchMods = { team: [blank(), { ...blank(), keen: 1 }], lawless: 0, card: [0, 0], see: [1, 1] }; setMods(w, mods); }
    if (stung === 1 && on && m.period > 1 && m.mods) setMods(w, null);
    if (stung > 2 && on && m.mods && m.clock > 6 + stung) setMods(w, null);
    if (magnet && !set && m.phase === "restart") { set = true; specialBall(w, "magnetic"); setPull(w, { x: dirOf(m, 0) * 37.2, y: 0 }); }
  }
  return { won: m.winner === 0, scored, score: m.score };
}
const N = Number(process.argv[2] ?? 30);
for (const [magnet, stung] of [[false, 0], [true, 0], [true, 1], [true, 2], [true, 90], [true, 150]] as [boolean, number][]) {
  if (process.argv[3] && !process.argv[3].split(",").includes(String(stung + (magnet ? 1 : 0)))) continue;
  let won = 0, sc = 0, gf = 0, ga = 0;
  for (let k = 0; k < N; k++) { const r = play(`bal${k}`, magnet, stung); if (r.won) won++; sc += r.scored; gf += r.score[0]; ga += r.score[1]; }
  console.log(`${magnet ? `magnetic${["", ", they are stung to half-time", ", they are stung to the end"][stung] ?? `, they are stung for ${stung} s`} ` : "untouched"} England win ${won}/${N}  goals ${(gf / N).toFixed(1)}-${(ga / N).toFixed(1)}${magnet ? `  the magnet scored in the first minute ${sc}/${N}` : ""}`);
}
