// The pub waste's balance: England's results over N seeded whole days, untouched and with the visitors on it.
//   npx tsx tools/vat-balance.ts [N] [seed prefix] [eng | only-sick]     (about three minutes a day: run it alone)
// The whole stadium runs (the sick state lives in stadium/fstates.ts), with Grozz stood where the coach drops him.
import { createGame, stepGame } from "../src/stadium/game";
import { setState } from "../src/stadium/fstates";

export function day(seed: string, sick: 0 | 1 | null) {
  const g = createGame(seed), w = g.w, s = w.state;
  if (sick !== null) setState(w, "sick", sick, 0, "test");
  const ev: Record<string, number> = {};
  let down = 0, firstAt = 0, lastAt = 0, startAt = 0;
  w.bus.on((e) => {
    if (e.type === "fb_period_start" && e.period === 1) startAt = e.t;
    if (e.type === "fb_heave") { down++; firstAt = firstAt || e.t; lastAt = e.t; }
    if (/^(sick_wave|sick_up|fb_bolted|fb_heave)$/.test(e.type)) ev[e.type] = (ev[e.type] ?? 0) + 1;
    if (e.type === "sick_up" && e.off) ev.off = (ev.off ?? 0) + 1;
  });
  while (s.match!.phase !== "finished" && s.tick < 60 * 60 * 60) stepGame(g);
  const m = s.match!;
  return { winner: m.winner, score: m.score, down, ev, first: (firstAt - startAt) / 60, last: (lastAt - startAt) / 60, done: m.phase === "finished" };
}

if (process.argv[1]?.endsWith("vat-balance.ts")) {
  const N = Number(process.argv[2] ?? 8), pre = process.argv[3] ?? "vat";
  for (const [name, sick] of [["untouched", null], ["visitors on pub waste", 1], ...(process.argv[4] === "eng" ? [["England on pub waste", 0] as const] : [])] as const) {
    if (process.argv[4] === "only-sick" && sick !== 1) continue;
    let won = 0, lost = 0, gf = 0, ga = 0;
    const rows: string[] = [];
    const t0 = Date.now();
    for (let k = 0; k < N; k++) {
      const r = day(`${pre}-${k}`, sick);
      if (r.winner === 0) won++; else lost++;
      gf += r.score[0]; ga += r.score[1];
      rows.push(`${r.score[0]}-${r.score[1]}${r.winner === 0 ? "W" : "L"}${sick !== null ? `(${r.down} down, ${r.ev.off ?? 0} off, ${r.first.toFixed(0)}s..${r.last.toFixed(0)}s)` : ""}`);
    }
    console.log(`${name}: England won ${won} of ${N}, goals ${gf}-${ga}  [${((Date.now() - t0) / 1000).toFixed(0)}s]\n  ${rows.join("  ")}`);
  }
}
