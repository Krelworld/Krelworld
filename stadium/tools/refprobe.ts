// Probe: Grozz kills the referee unseen, wears his kit and his face, and waits. What comes for him, and why?
// npx tsx tools/refprobe.ts [seed] [where: centre|touch|tunnel] [seconds]
import { spawnItem } from "../src/core/items";
import { kill } from "../src/stadium/knife";
import { createGame, stepGame } from "../src/stadium/game";
import { KICKOFF_AT, setPace } from "../src/stadium/layout";
import { installReferee } from "../src/stadium/scheme_referee";
import { schemeState } from "../src/stadium/schemes";
installReferee();
const seed = process.argv[2] ?? "refprobe", where = process.argv[3] ?? "centre", secs = +(process.argv[4] ?? 300);
setPace({ kickoffAt: 120, calm: true }); void KICKOFF_AT;
const g = createGame(seed), w = g.w, s = w.state, m = s.match!, st = s.stadium!, pc = s.actors[st.pc];
for (let i = 0; i < 240 * 60 && !(m.phase === "live" && m.clock > 3); i++) stepGame(g);
const ref = s.actors[m.officials.referee], fourth = s.actors[m.officials.fourth];
ref.x = 0; ref.y = -54; kill(w, ref);
const face = spawnItem(s, "face", { k: "worn", a: pc.id, slot: "face" }); face.of = ref.faceId; face.label = `${ref.name}'s face`;
spawnItem(s, "ref_kit", { k: "worn", a: pc.id, slot: "outer" });
const spot = where === "touch" ? { x: 10, y: -21 } : where === "tunnel" ? { x: 0, y: -30 } : { x: 2, y: 4 };
const log: string[] = []; const t0 = s.tick;
const T = () => ((s.tick - t0) / 60).toFixed(1);
w.bus.on((e: any) => {
  const who = (id: string) => id ? `${s.actors[id]?.name ?? id}(${s.actors[id]?.npc?.job ?? s.actors[id]?.kind})` : "";
  if (["spotted", "caught", "custody", "incident", "body_found", "crime", "heat", "suspicion", "radioed", "radio_call", "arrest", "recognised", "chased"].includes(e.type) || (e.type === "say" && (e.by === fourth.id || /face|ref/i.test(e.text ?? ""))))
    log.push(`${T()}s ${e.type} by=${who(e.by)} who=${who(e.who)} ${e.text ?? e.kind ?? e.crime ?? e.reason ?? ""} ${e.mode ?? ""} ${e.was ?? ""}`);
});
let custody = -1;
for (let i = 0; i < secs * 60; i++) {
  if (!pc.heldBy && !st.custody) { const b = m.ball; const p = where === "ball" ? { x: b.x - 5, y: b.y + 4 } : spot; pc.x = p.x; pc.y = p.y; pc.moveX = pc.moveY = 0; }
  stepGame(g);
  if (st.custody && custody < 0) { custody = s.tick; break; }
}
const sc = schemeState(w, "referee");
console.log(`seed ${seed} at ${where}: custody ${custody < 0 ? "never" : T() + " s"}; scheme variant ${sc?.variant} vars ${JSON.stringify(sc?.vars)}; fourth at ${fourth.x.toFixed(1)},${fourth.y.toFixed(1)}`);
for (const l of log.slice(-25)) console.log("  " + l);
const pursuers = Object.values(s.actors).filter((a) => a.npc?.target === pc.id).map((a) => `${a.name}(${a.npc!.job}) mode ${a.npc!.mode} sus ${JSON.stringify(a.npc!.sus?.[pc.id])} why ${a.npc!.why ?? ""}`);
console.log("  after: pursuers", pursuers.join("; "));
