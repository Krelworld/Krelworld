// The preparations' balance (WP7): England's win rate with each preparation alone, against untouched.
//   npx tsx tools/prep-balance.ts [N] [only]     N seeded matches per setting (default 12); only: a setting's name
// Football alone, the game's half length; each setting's men mods written once at kick-off (as the game would).
import { createWorld, stepWorld } from "../src/core/world";
import { setMods } from "../src/football/api";
import { createMatch, TEAMS } from "../src/football/setup";
import type { ManMods, MatchMods, TeamIdx, TeamMods } from "../src/football/types";

const blank = (): TeamMods => ({ hyper: 0, slow: 0, lost: 0, ragged: 0, keen: 0, swarm: 0, feed: 0, clumsy: [], shun: null });
type Setting = { name: string; /** Torn up once it has cost them this many goals (the game: preparations.ts). */ cap?: number; men?: (role: string, star: boolean) => ManMods | null; team?: TeamIdx; var?: boolean; both?: ManMods; half?: boolean };
export const SETTINGS: Setting[] = [
  { name: "untouched" },
  { name: "springs", men: () => ({ spring: true }) },
  // (As the game has it since 3 Dec: torn down at the first goal it costs them. Uncapped, for comparison: 26 in 30.)
  { name: "attack", half: true, cap: 1, men: (r) => (r === "GK" ? null : { shape: "attack" }) },
  { name: "attack-uncapped", half: true, men: (r) => (r === "GK" ? null : { shape: "attack" }) },
  { name: "bus", half: true, men: (r) => (r === "GK" ? null : { shape: "bus" }) },
  { name: "keeper", half: true, men: (r) => (r === "GK" ? null : { shape: "keeper" }) },
  { name: "party", men: () => ({ party: true }) },
  { name: "polite", half: true, men: () => ({ talk: "polite" }) },
  { name: "team", half: true, men: () => ({ talk: "team" }) },
  { name: "me", half: true, men: () => ({ talk: "me" }) },
  { name: "kill", half: true, men: () => ({ talk: "kill" }) },
  { name: "drill", half: true, men: () => ({ talk: "drill" }) },
  { name: "var", var: true },
  { name: "bus-eng", half: true, team: 0, men: (r) => (r === "GK" ? null : { shape: "bus" }) },
  { name: "springs+bus-eng", team: 0, men: (r) => (r === "GK" ? { spring: true } : { spring: true, shape: "bus" }) },
  { name: "springs+party", men: () => ({ spring: true, party: true }) },
];

export function play(seed: string, st: Setting) {
  const w = createWorld(seed);
  const m = createMatch(w, TEAMS.ENG, TEAMS.POR, { halfSeconds: 450, halfTimeSeconds: 1, knockout: true });
  const team: TeamIdx = st.team ?? 1;
  const ev: Record<string, number> = {};
  w.bus.on((e) => { if (/^fb_(spring|celebrate|polite|pass_chain|greedy|var|orbit|trampoline|foul$|goal$|no_goal|shot)/.test(e.type)) ev[e.type] = (ev[e.type] ?? 0) + 1; });
  let set = false;
  while (m.phase !== "finished") {
    stepWorld(w);
    if (w.state.tick > 60 * 60 * 40) { ev.STUCK = 1; console.error(`stuck ${seed} ${st.name} phase ${m.phase} p${m.period} clock ${m.clock.toFixed(0)}`); break; }
    if (!set && m.phase !== "pre") {
      set = true;
      const mods: MatchMods = { team: [blank(), blank()], lawless: 0, card: [0, 0], see: [1, 1] };
      if (st.men) { const men: Record<string, ManMods> = {}; for (const id of m.teams[team].squad) { const a = w.state.actors[id]; if (a.fb!.status !== "playing") continue; const mm = st.men(a.fb!.role, a.fb!.star); if (mm) men[id] = mm; } mods.team[team].men = men; }
      if (st.var) mods.var = [{ team, ids: null }];
      if (st.men || st.var) setMods(w, mods);
    }
    // (Substitutes coming on later get nothing, as in the game.)
    // (A printed shape or a team talk lasts the first half: the manager sorts it out at the break.)
    if (st.cap && m.mods?.team[team].men && m.score[team ? 0 : 1] >= st.cap) { delete m.mods.team[team].men; setMods(w, null); }
    if (st.half && m.mods?.team[team].men && m.period > 1) { delete m.mods.team[team].men; if (!st.var) setMods(w, null); }
    if (m.mods?.team[team].men && st.men && w.state.tick % 30 === 0) { const men = m.mods.team[team].men!; for (const id of Object.keys(men)) if (w.state.actors[id].fb!.status !== "playing") delete men[id]; }
  }
  return { winner: m.winner, score: m.score, phys: m.physicalGoals, stats: m.stats, ev };
}

if (process.argv[1]?.endsWith("prep-balance.ts")) {
  const N = Number(process.argv[2] ?? 12), only = process.argv[3];
  for (const st of SETTINGS) {
    if (only && !only.split(",").includes(st.name)) continue;
    let won = 0, gf = 0, ga = 0, shots = [0, 0], passes = [0, 0], fouls = [0, 0];
    const evs: Record<string, number> = {};
    for (let k = 0; k < N; k++) {
      const r = play(`bal${k}`, st);
      if (r.winner === 0) won++;
      gf += r.score[0]; ga += r.score[1];
      for (const t of [0, 1]) { shots[t] += r.stats[t].shots; passes[t] += r.stats[t].passes; fouls[t] += r.stats[t].fouls; }
      for (const [k2, v] of Object.entries(r.ev)) evs[k2] = (evs[k2] ?? 0) + v;
    }
    const per = (x: number) => (x / N).toFixed(1);
    console.log(`${st.name.padEnd(16)} England win ${won}/${N}  goals ${per(gf)}-${per(ga)}  shots ${per(shots[0])}-${per(shots[1])}  passes ${per(passes[0])}-${per(passes[1])}  fouls ${per(fouls[0])}-${per(fouls[1])}  ${Object.entries(evs).filter(([k]) => !/^fb_(foul|goal|shot)$/.test(k)).map(([k, v]) => `${k.slice(3)} ${per(v)}`).join(" ")}`);
  }
}
