// Probe: the pipe's payoff, coke x3 down the VISITORS pipe before kick-off. Where the captain and the lad he decks are.
import { spawnItem } from "../src/core/items";
import { dispatch } from "../src/core/verbs";
import { createGame, stepGame } from "../src/stadium/game";
import { setPace } from "../src/stadium/layout";
import { options } from "../src/stadium/context";
import { doseAsk, plantSpots } from "../src/stadium/scheme_special";
setPace({ kickoffAt: 540, calm: true });
const g = createGame(process.argv[2] ?? "qa-special"), w = g.w, s = w.state, pc = s.actors[s.stadium!.pc], sp = plantSpots();
const ev: any[] = []; w.bus.on((e: any) => ev.push(e));
for (let i = 0; i < 60 * 60; i++) stepGame(g);
pc.x = sp.front.x; pc.y = sp.front.y;
dispatch(w, options(w, pc, null).find((o) => /^Look at the pipes$/.test(o.label))!.action!);
spawnItem(s, "powder", { k: "pocket", a: pc.id });
pc.x = sp.atAway.x; pc.y = sp.atAway.y;
const dz = doseAsk(w, pc)!;
console.log("dose", JSON.stringify(dz), dispatch(w, { verb: "scheme", actor: pc.id, arg: dz.arg, amount: 3 }));
let cap = "", vic = "";
for (let i = 0; i < 60 * 12; i++) {
  stepGame(g);
  const d = ev.find((e) => e.type === "special_drunk"), c = ev.find((e) => e.type === "fb_clattered");
  if (d) cap = d.by; if (c) vic = c.on;
  if (i % 20 === 0 && (cap || i > 200)) {
    const a = s.actors[cap], v = s.actors[vic];
    console.log((i / 60).toFixed(2), a ? `${a.name} ${a.x.toFixed(1)},${a.y.toFixed(1)}` : "-", v ? `| ${v.name} ${v.x.toFixed(1)},${v.y.toFixed(1)} down ${v.downUntil - s.tick} stun ${v.fb!.stunUntil - s.tick} hid ${v.hiddenIn ?? ""}` : "");
  }
}
