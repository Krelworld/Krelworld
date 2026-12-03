// Probe (owner, 3 Dec: "I stealthily dressed as lion, as Portugal player, got arrested both times"): Grozz takes
// Lenny's suit or a Portugal player's kit (killing the man unseen, or from the hamper), stands somewhere, and waits.
// What comes for him, and why?
// npx tsx tools/disguiseprobe.ts [seed] [as: lion|por|porkill] [where: pitch|verge|stand|concourse|ball] [seconds]
import { spawnItem } from "../src/core/items";
import { kill } from "../src/stadium/knife";
import { createGame, stepGame } from "../src/stadium/game";
import { setPace } from "../src/stadium/layout";
const seed = process.argv[2] ?? "dprobe", as = process.argv[3] ?? "lion", where = process.argv[4] ?? "pitch", secs = +(process.argv[5] ?? 300);
setPace({ kickoffAt: 120, calm: true });
const g = createGame(seed), w = g.w, s = w.state, m = s.match!, st = s.stadium!, pc = s.actors[st.pc];
for (let i = 0; i < 240 * 60 && !(m.phase === "live" && m.clock > 3); i++) stepGame(g);
let victim: any = null;
if (as === "lion") {
  victim = Object.values(s.actors).find((a) => a.npc?.job === "mascot");
  victim.x = -60; victim.y = -60; kill(w, victim);
  spawnItem(s, "mascot_suit", { k: "worn", a: pc.id, slot: "outer" });
} else {
  if (as === "porkill") { const id = m.teams[1].squad.find((i) => s.actors[i].fb?.status === "playing" && s.actors[i].fb?.role !== "GK")!; victim = s.actors[id]; kill(w, victim); victim.x = 0; victim.y = -62; }
  spawnItem(s, "kit_opp", { k: "worn", a: pc.id, slot: "outer" });
}
if (process.env.KNIFE) spawnItem(s, "knife", { k: "hand", a: pc.id });
if (process.env.KNIFE) pc.hand = Object.values(s.items).find((i) => i.def === "knife" && i.loc.k === "hand" && (i.loc as any).a === pc.id)!.id;
const spots: Record<string, { x: number; y: number }> = { pitch: { x: 6, y: 8 }, verge: { x: 10, y: -21.5 }, stand: { x: -10, y: 30 }, concourse: { x: -9, y: 40 } };
const log: string[] = []; const t0 = s.tick;
const T = () => ((s.tick - t0) / 60).toFixed(1);
w.bus.on((e: any) => {
  const who = (id: string) => id ? `${s.actors[id]?.name ?? id}(${s.actors[id]?.npc?.job ?? s.actors[id]?.kind})` : "";
  if (process.env.ALL && s.tick - t0 > +process.env.ALL * 60 && !["say","step","fb_pass","fb_kick","fb_touch"].includes(e.type)) log.push(`${T()}s * ${e.type} ${JSON.stringify(e).slice(0, 200)}`);
  if (["spotted", "caught", "custody", "body_found", "crime", "arrested", "alert", "joined_match", "left_match", "twelfth_man", "blown", "cover_blown", "seen_through", "trespass", "misconduct"].includes(e.type) || /blown|through|suspic|sus_/.test(e.type))
    log.push(`${T()}s ${e.type} by=${who(e.by)} who=${who(e.who)} ${JSON.stringify({ ...e, t: undefined, type: undefined, by: undefined, who: undefined }).slice(0, 160)}`);
});
let custody = -1;
for (let i = 0; i < secs * 60; i++) {
  if (!pc.heldBy && !st.custody) { const b = m.ball; const p = where === "ball" ? { x: b.x - 4, y: b.y + 3 } : spots[where]; if (where !== "ball" || i % 30 === 0) { pc.x = p.x; pc.y = p.y; } pc.moveX = pc.moveY = 0; }
  stepGame(g);
  if (st.custody && custody < 0) { custody = s.tick; break; }
}
console.log(`seed ${seed} as ${as} at ${where}: custody ${custody < 0 ? "never" : T() + " s"}; phase ${m.phase} clock ${m.clock.toFixed(0)}`);
for (const l of log.slice(-20)) console.log("  " + l);
const pursuers = Object.values(s.actors).filter((a) => a.npc?.target === pc.id).map((a) => `${a.name}(${a.npc!.job}) mode ${a.npc!.mode} crime ${a.npc!.crime} sus ${JSON.stringify(a.npc!.sus?.[pc.id])}`);
console.log("  after: pursuers", pursuers.join("; "));
