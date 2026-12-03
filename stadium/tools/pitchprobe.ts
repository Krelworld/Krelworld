// Probe: who's on the pitch during play who isn't playing or officiating (owner, 3 Dec: "so many people additional
// to the players on the pitch"). Counts by kind and job, every ten seconds of the first fifteen minutes of play.
import { createGame, stepGame } from "../src/stadium/game";
import { areaAt, setPace } from "../src/stadium/layout";
import { PITCH } from "../src/football/config";
setPace({ kickoffAt: 540, calm: true });
const g = createGame(process.argv[2] ?? "qa-pitch"), s = g.w.state;
let t = 0;
while (s.match?.phase !== "live" && t < 60 * 60 * 15) { stepGame(g); t++; }
console.log("kick-off at", (t / 60).toFixed(0), "s");
for (let k = 0; k < 90; k++) {
  for (let i = 0; i < 600; i++) stepGame(g);
  const on = Object.values(s.actors).filter((a) => !a.hiddenIn && !a.dead && areaAt(a.x, a.y).pitch);
  const tally: Record<string, number> = {};
  for (const a of on) { const key = a.fb ? `fb:${a.fb.status}${a.fb.role === "GK" ? ":gk" : ""}` : a.off ? `off:${(a.off as any).role ?? "?"}` : `${a.kind}:${a.npc?.job ?? "-"}:${a.npc?.mode ?? ""}`; tally[key] = (tally[key] ?? 0) + 1; }
  const inLines = on.filter((a) => !a.fb && !a.off && a.npc?.job === "fan");
  if (k % 6 === 0 && inLines.length) console.log("   inside the lines:", inLines.map((a) => `${a.npc?.job}@${a.x.toFixed(0)},${a.y.toFixed(0)}${a.npc?.goal ? `->${a.npc.goal.x.toFixed(0)},${a.npc.goal.y.toFixed(0)}` : ""} ${a.seated ? "S" : ""}${(a.npc as any)?.plan?.[0]?.k ?? ""}`).join(" "));
  if (k % 6 === 0) console.log(((t + (k + 1) * 600) / 60).toFixed(0), s.match?.phase, JSON.stringify(tally));
}
