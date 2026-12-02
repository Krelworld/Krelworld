// What the two commentators say across whole matches, with times: evidence for a critic, and for the ear.
// Usage: npx tsx tools/booth-transcript.ts [matches=3] > qa-out/booth-transcript.md
// The odd-numbered matches are got at (their star arrested, their keeper bribed, the referee floored), so the
// co-commentator's later tiers are heard too.
import { readFileSync } from "node:fs";
import { createWorld, stepWorld } from "../src/core/world";
import { bribePlayer, floorReferee, removePlayer } from "../src/football/api";
import { Booth, parseBank, type Said } from "../src/football/booth";
import { clockLabel } from "../src/football/match";
import { createMatch, TEAMS } from "../src/football/setup";
import { playing } from "../src/football/util";

const BANK = parseBank(JSON.parse(readFileSync(new URL("../assets/audio/commentary.json", import.meta.url), "utf8")));
const DUR = JSON.parse(readFileSync(new URL("../assets/audio/commentary.dur.json", import.meta.url), "utf8"));
const N = +(process.argv[2] ?? 3);
let recent: string[] = [];
for (let i = 0; i < N; i++) {
  const w = createWorld(`transcript-${i}`), m = createMatch(w, TEAMS.ENG, TEAMS.POR, { halfTimeSeconds: 2, knockout: true });
  const out: string[] = [], now = () => w.state.tick / 60;
  let last: Said | null = null;
  const booth = new Booth(BANK, DUR, {
    say: (u: Said) => { last = u; out.push(`| ${now().toFixed(1)} | ${clockLabel(m)} | ${u.who} | ${u.text} | ${u.key}${u.first ? "" : " (cont.)"} | ${u.dur.toFixed(1)} |`); },
    cut: () => { if (last) out.push(`| ${now().toFixed(1)} | | | *(cut off: "${last.text}")* | | |`); },
  }, { seed: `t${i}`, recent });
  w.bus.on((e) => booth.hear(e, w, now()));
  const got = i % 2 === 1;
  while (m.phase !== "finished" && w.state.tick < 60 * 60 * 40) {
    stepWorld(w); booth.tick(now(), m.phase === "live");
    if (got && w.state.tick === 60 * 120) { const s = playing(w.state, m, 1).find((a) => a.fb!.star); if (s) removePlayer(w, s.id, "arrested"); }
    if (got && w.state.tick === 60 * 240) { const g = playing(w.state, m, 1).find((a) => a.fb!.role === "GK"); if (g) bribePlayer(w, g.id); }
    if (got && w.state.tick === 60 * 400) floorReferee(w, 20);
  }
  for (let k = 0; k < 60 * 20; k++) { w.state.tick++; booth.tick(now()); }
  const lost = booth.log.filter((l) => l.dropped && l.obvious);
  console.log(`\n## Match ${i + 1}${got ? " (got at)" : ""}: England ${m.score[0]}, Portugal ${m.score[1]}; ${(w.state.tick / 3600).toFixed(0)} minutes of real time\n`);
  console.log(`Obvious events with nothing said: ${lost.length ? lost.map((l) => l.key).join(", ") : "none"}. Routine events let go by: ${booth.log.filter((l) => l.dropped === "busy").length}. Lines that went stale waiting: ${booth.log.filter((l) => l.dropped === "expired").length}.\n`);
  console.log("| real s | match clock | voice | said | about | length s |\n|---|---|---|---|---|---|");
  console.log(out.join("\n"));
  recent = booth.recent;
}
