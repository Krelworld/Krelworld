import { createGame, stepGame } from "/home/user/Krelworld/stadium/src/stadium/game";
import { setPace } from "/home/user/Krelworld/stadium/src/stadium/layout";
setPace({ kickoffAt: 540, calm: true });
const g = createGame("qa-pitch"), s = g.w.state;
const t0 = Date.now();
for (const at of [300, 545, 620, 1100]) { while (s.tick < at * 60) stepGame(g); const fans = Object.values(s.actors).filter((a) => a.npc?.job === "fan"); console.log(at, "fans", fans.length, "seated", fans.filter((a) => a.seated).length); }
console.log("ms", Date.now() - t0);
