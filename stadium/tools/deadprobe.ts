// Probe: a rampage that kills security and anyone near; flag anything a dead actor does afterwards.
import { createGame, stepGame } from "/home/user/Krelworld/stadium/src/stadium/game";
import { spawnItem } from "/home/user/Krelworld/stadium/src/core/items";
import { dispatch } from "/home/user/Krelworld/stadium/src/core/verbs";
import { isSecurity } from "/home/user/Krelworld/stadium/src/stadium/security";
const seeds = (process.argv[2] ?? "a,b,c,d").split(",");
const out: Record<string, number> = {};
const ex: string[] = [];
for (const seed of seeds) {
  const g = createGame("dead-" + seed), w = g.w, s = w.state, st = s.stadium!, pc = s.actors[st.pc];
  const flag = (k: string, d: string) => { out[k] = (out[k] ?? 0) + 1; if (ex.length < 40) ex.push(`${seed} t${s.tick} ${k}: ${d}`); };
  w.bus.on((e: any) => {
    for (const f of ["by", "who"]) {
      const a = e[f] && s.actors[e[f]];
      if (!a?.dead) continue;
      if (/^(killed|bled_out|body_found|knifed|struck|snapped|stamped|headsplat|looted|spilled|dragged|item_hit|smashed|glass_burst|flayed|face_cut|cash|got|searched|stolen|picked|loot|dog_bite|eaten|bus_hit|run_over|fall|splat|finished|dead_hit|corpse)/.test(e.type)) continue;
      if (f === "who" && /found|hidden|moved|drag/.test(e.type)) continue;
      if (/^(radio_stopped|snitch_stopped)$/.test(e.type)) continue;
      flag(`${e.type}.${f}`, `${a.id} ${a.npc?.job ?? (a.fb ? "fb" : "")} ${e.type === "say" ? (new Error().stack ?? "").split("\n").slice(3, 6).map((l) => l.trim().replace(/^at /, "").replace(/\(.*src\//, "(")).join(" < ") : ""}`);
    }
    if (e.type === "arrested") { const near = Object.values(s.actors).filter((a: any) => a.npc && isSecurity(a) && !a.dead && a.downUntil <= s.tick && Math.hypot(a.x - pc.x, a.y - pc.y) < 3); if (!near.length) flag("arrested_no_live_officer_near", JSON.stringify(st.ending?.text)); }
  });
  for (let i = 0; i < 60 * 20; i++) stepGame(g);
  spawnItem(s, "knife", { k: "hand", a: pc.id });
  let victims = 0;
  for (let i = 0; i < 60 * 240 && !st.ending; i++) {
    if (i % 25 === 0) {
      const t = Object.values(s.actors).filter((a: any) => a.npc && !a.dead && !a.hiddenIn && a.npc.job !== "dog" && !a.fb).sort((p: any, q: any) => Math.hypot(p.x - pc.x, p.y - pc.y) - Math.hypot(q.x - pc.x, q.y - pc.y))[0] as any;
      if (t) { pc.x = t.x - 0.9; pc.y = t.y; pc.downUntil = 0; pc.heldBy = undefined; const r = dispatch(w, { verb: "strike", actor: pc.id, target: { k: "actor", id: t.id } }); if (r.ok && t.dead) victims++; }
      if (!pc.hand) spawnItem(s, "knife", { k: "hand", a: pc.id });
    }
    stepGame(g);
    if (i % 60 === 0) for (const a of Object.values(s.actors) as any[]) {
      if (!a.dead) continue;
      if (a.npc?.bubble) flag("dead_bubble", `${a.id} ${a.npc.job}: ${a.npc.bubble.text}`);
      if (Math.hypot(a.moveX, a.moveY) > 0.01 || (a.npc?.mode && a.npc.mode !== "routine")) flag("dead_moving_or_mode", `${a.id} ${a.npc?.job} mode ${a.npc?.mode}`);
      if (pc.heldBy === a.id) flag("held_by_dead", a.id);
    }
  }
  console.log(seed, "victims", victims, "ending", st.ending?.kind, st.ending?.text?.slice(0, 60));
}
console.log(JSON.stringify(out)); console.log(ex.join("\n"));
