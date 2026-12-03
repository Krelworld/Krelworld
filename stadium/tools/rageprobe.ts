// Probe (owner, 3 Dec: "I gave England cocaine and a knife, there was no notable aggression"): a side on the coke,
// on the KILL talk, with a knife in one man's hand. What happens over a match?
// npx tsx tools/rageprobe.ts [seed] [level: wired|kill|knife] [team 0|1] [minutes of play]
import { spawnItem } from "../src/core/items";
import { createGame, stepGame } from "../src/stadium/game";
import { setPace } from "../src/stadium/layout";
import { setManState, setState } from "../src/stadium/fstates";
const seed = process.argv[2] ?? "rage", lvl = process.argv[3] ?? "wired", team = +(process.argv[4] ?? 0) as 0 | 1, mins = +(process.argv[5] ?? 10);
setPace({ kickoffAt: 60, calm: true });
const g = createGame(seed), w = g.w, s = w.state, m = s.match!;
for (let i = 0; i < 200 * 60 && m.phase === "pre"; i++) stepGame(g);
if (lvl !== "none") setState(w, "hyper", team, 0, "probe");
const men = m.teams[team].squad.filter((id) => s.actors[id].fb?.status === "playing" && s.actors[id].fb?.role !== "GK");
if (lvl === "kill" || lvl === "knife") setManState(w, "talk", "kill", team, men, "probe", "probe");
if (lvl === "knife") { const k = spawnItem(s, "knife", { k: "hand", a: men[4] }); void k; }
const c: Record<string, number> = {}; const first: Record<string, number> = {}; const t0 = s.tick;
w.bus.on((e: any) => {
  const k = e.type === "fb_assault" ? `assault_${e.official ? "official" : e.kind}` : e.type === "fb_foul" ? `foul_${e.card}` : e.type;
  if (e.type === "fb_headstamp" && !e.final || e.type === "fb_mutilate" && e.n > 0) return;
  if (e.type === "fb_var_start" && e.what !== "conduct") return;
  if (!/^(assault_|foul_|fb_stabbed|killed|fb_ref_down|fb_goal|fb_rage|fb_sub|fb_headstamp|fb_mutilate|fb_var_start|fb_var_end)/.test(k)) return;
  c[k] = (c[k] ?? 0) + 1; if (first[k] === undefined) first[k] = +((s.tick - t0) / 60).toFixed(1);
});
for (let i = 0; i < mins * 60 * 60 && m.phase !== "finished"; i++) stepGame(g);
const on = (t: 0 | 1) => m.teams[t].squad.filter((id) => s.actors[id].fb?.status === "playing").length;
console.log(`${seed} ${lvl} team ${team}, ${mins} min of real time: score ${m.score.join("-")}, on the pitch ${on(0)} v ${on(1)}, ref ${s.actors[m.officials.referee].dead ? "dead" : "alive"}`);
console.log("  counts", JSON.stringify(c)); console.log("  first (s)", JSON.stringify(first));
