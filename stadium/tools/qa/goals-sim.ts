// How many goals a match has, and how long it lasts, at the game's pace (Grozz sat in the stand, nobody meddling).
import { createGame, stepGame } from "../../src/stadium/game";
import { setPace } from "../../src/stadium/layout";
setPace({ kickoffAt: 540, calm: true, soft: true });
const from = Number(process.argv[2] ?? 0), n = from + 1;
for (let i = from; i < n; i++) {
  const g = createGame(`goals-${i}`); const s = g.w.state, st = s.stadium!;
  const pc = s.actors[st.pc]; pc.x = 300; pc.y = 300; // (out of everyone's way)
  let ko = -1;
  for (let k = 0; k < 60 * 60 * 45 && !st.ending; k++) { stepGame(g); if (ko < 0 && s.match!.phase === "live") ko = s.tick; if (s.match!.phase === "finished") break; }
  const m = s.match!;
  console.log(`match ${i}: ${m.score[0]}-${m.score[1]}, ${((s.tick - ko) / 60).toFixed(0)} s from kick-off to the end, phase ${m.phase}, ending ${st.ending?.kind ?? "-"}`);
}
