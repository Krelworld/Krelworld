// Owner, 4 Dec: VAR looking at something, England on the coke, and one of them runs into the VAR room and kills the
// people checking it (football/varraid.ts). And the knifemen's ways: throat, gut, the head off (football/ai.ts stab).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnItem } from "../src/core/items";
import { createGame, stepGame } from "../src/stadium/game";
import { setPace } from "../src/stadium/layout";
import { setManState, setState } from "../src/stadium/fstates";
import { RAID } from "../src/football/varraid";

function run(seed: string, mins: number, stop: (ev: any[]) => boolean) {
  setPace({ kickoffAt: 60, calm: true });
  const g = createGame(seed), w = g.w, s = w.state, m = s.match!;
  for (let i = 0; i < 200 * 60 && m.phase === "pre"; i++) stepGame(g);
  setState(w, "hyper", 0, 0, "test");
  const men = m.teams[0].squad.filter((id) => s.actors[id].fb?.status === "playing" && s.actors[id].fb?.role !== "GK");
  setManState(w, "talk", "kill", 0, men, "test", "test");
  spawnItem(s, "knife", { k: "hand", a: men[4] });
  spawnItem(s, "knife", { k: "hand", a: men[6] });
  const ev: any[] = [];
  w.bus.on((e: any) => { if (/^(fb_stabbed|fb_var_start|fb_var_end|fb_var_raid|fb_halted|fb_resumed|killed)$/.test(e.type)) ev.push({ ...e, at: s.tick }); });
  for (let i = 0; i < mins * 3600 && m.phase !== "finished" && !stop(ev); i++) stepGame(g);
  return { ev, s, m };
}

test("a wired England man goes to the VAR room during a review; VAR is dead, it goes England's way, and play goes on", () => {
  RAID.chance = 1;
  try {
    const { ev, m, s } = run("raid-a", 8, (e) => e.some((x) => x.type === "fb_var_raid" && x.stage === "dead") && e.some((x) => x.type === "fb_resumed"));
    const go = ev.find((e) => e.type === "fb_var_raid" && e.stage === "run");
    assert.ok(go, `somebody went (${ev.filter((e) => e.type === "fb_var_start").length} reviews)`);
    assert.equal(s.actors[go.by].fb!.team, 0);
    assert.ok(ev.some((e) => e.type === "fb_var_raid" && e.stage === "in" && e.by === go.by), "into the room");
    const dead = ev.find((e) => e.type === "fb_var_raid" && e.stage === "dead");
    assert.ok(dead && dead.at > go.at, "and done");
    const end = ev.find((e) => e.type === "fb_var_end" && e.raid);
    assert.ok(end, "the review ends on it");
    assert.ok(m.varDead, "no more VAR");
    assert.ok(ev.some((e) => e.type === "fb_resumed" && e.at >= end.at), "play goes on");
    assert.equal(s.actors[go.by].fb!.status, "playing", "and he's back on");
  } finally { RAID.chance = 0.5; }
});

test("knifemen kill different ways: across the throat, opened up, the head off", () => {
  const seen = new Set<string>();
  for (const seed of ["kw-a", "kw-b", "kw-c", "kw-d"]) {
    const { ev, s } = run(seed, 5, (e) => e.filter((x) => x.type === "fb_stabbed").length >= 4);
    for (const e of ev.filter((x) => x.type === "fb_stabbed" && !x.official)) {
      seen.add(e.how);
      if (e.how === "behead") assert.ok(s.actors[e.on].splat, "the head's off");
    }
    if (seen.size >= 3) break;
  }
  assert.ok(seen.size >= 3, `ways seen: ${[...seen].join(", ")}`);
});
