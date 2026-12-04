// The face (owner, 3 Dec: "hint at the player about cutting the faces off of officials and wearing them"): said on
// the coach, overheard at the ground, thought by Grozz over a body with no blade out, said to his face by a steward
// who knows the vest isn't his, and written down as a lead each time. Every new coach line is recorded.
import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { spawnItem } from "../src/core/items";
import { createGame, stepGame } from "../src/stadium/game";
import { hearLead, LEADS } from "../src/stadium/entries";
import { kill } from "../src/stadium/knife";
import { PACE, setPace } from "../src/stadium/layout";
import { ITEM_TIPS } from "../src/view/itemhelp";

const calm = <T,>(f: () => T): T => {
  const was = { kickoffAt: PACE.base, calm: PACE.calm, soft: PACE.soft };
  setPace({ kickoffAt: 540, calm: true, soft: true });
  try { return f(); } finally { setPace(was); }
};
const start = (seed: string) => {
  const g = createGame(seed), s = g.w.state, st = s.stadium!, pc = s.actors[st.pc];
  const said: string[] = [], leads: string[] = [];
  g.w.bus.on((e: any) => { if (e.type === "pc_say" || e.type === "say") said.push(e.text); if (e.type === "lead") leads.push(e.id); });
  return { g, s, st, pc, said, leads, run: (secs: number) => { for (let i = 0; i < secs * 60; i++) stepGame(g); } };
};

test("the coach scene's ideas are all recorded, and say what to do", () => {
  const src = readFileSync("src/view/opening.ts", "utf8");
  for (const k of ["k20", "g11", "k21", "k22", "k23", "k24", "g10", "k25", "k26"]) {
    assert.ok(src.includes(`say("${k}"`), `${k} is not in the scene`);
    assert.ok(src.includes(`"${k}"`) && existsSync(`assets/audio/op_c_${k}.mp3`), `${k} has no recording`);
  }
  // (Owner, 4 Dec: the pipes and what goes in them, the ball machine, bribes, the ref's face, planting, gear and blades.)
  for (const re of [/Hydration plant/, /Spliff Ricky/, /waste tank/, /ball machine/, /ref takes calls/, /cut his face off/, /ring the Old Bill/, /knives/]) assert.match(src, re);
  assert.match(ITEM_TIPS.knife, /face/);
});

test("what's overheard about faces is written down as a lead, once", () => calm(() => {
  const { g, st, leads } = start("face-lead");
  assert.ok(LEADS.some((l) => l.id === "faces"));
  for (const line of ["Stewards all know each other's faces. Bloke last season wore a dead steward's face over his own.", "You'd want to cut his face off and wear that an' all.", "That's one of our vests. That's not one of our faces."]) {
    delete st.flags.lead_faces; leads.length = 0;
    hearLead(g.w, line);
    assert.deepEqual(leads, ["faces"], line);
  }
  hearLead(g.w, "You've got a face like a slapped arse.");
  assert.equal(leads.length, 1, "an insult is not a lead");
}));

test("over a dead steward with no blade out, Grozz has the thought, once; with one out he just gets on with it", () => calm(() => {
  const a = start("face-thought");
  a.run(5);
  const stw = Object.values(a.s.actors).find((x) => x.npc?.role === "steward" && !x.dead)!;
  kill(a.g.w, stw); a.st.flags[`found_${stw.id}`] = 1;
  a.pc.x = stw.x + 0.8; a.pc.y = stw.y;
  for (let i = 0; i < 90; i++) { a.pc.x = stw.x + 0.8; a.pc.y = stw.y; stepGame(a.g); }
  const thought = a.said.filter((t) => /Steward's face/.test(t));
  assert.equal(thought.length, 1, `said: ${a.said.join(" | ")}`);
  assert.ok(a.leads.includes("faces"));
  for (let i = 0; i < 60 * 30; i++) { a.pc.x = stw.x + 0.8; a.pc.y = stw.y; stepGame(a.g); }
  assert.equal(a.said.filter((t) => /Steward's face/.test(t)).length, 1, "he said it again");

  const b = start("face-thought");
  b.run(5);
  const stw2 = Object.values(b.s.actors).find((x) => x.npc?.role === "steward" && !x.dead)!;
  spawnItem(b.s, "knife", { k: "hand", a: b.pc.id });
  kill(b.g.w, stw2);
  for (let i = 0; i < 90; i++) { b.pc.x = stw2.x + 0.8; b.pc.y = stw2.y; stepGame(b.g); }
  assert.equal(b.said.filter((t) => /face/i.test(t) && /blade|knife/i.test(t)).length, 0, "blade in hand: the button says it");
}));

test("in a steward's vest with his own face, a steward close up behind the scenes says whose face it isn't", () => calm(() => {
  const a = start("face-vest");
  a.run(5);
  spawnItem(a.s, "hivis", { k: "worn", a: a.pc.id, slot: "outer" });
  a.st.admitted = true;
  // A steward who is not on a gate, somewhere a steward belongs but the public doesn't.
  const stw = Object.values(a.s.actors).find((x) => x.npc?.role === "steward" && !["turnstile", "doorguard", "gateguard"].includes(x.npc.job) && !x.dead)!;
  stw.x = 0; stw.y = -44; stw.npc!.plan = []; stw.npc!.goal = null; stw.npc!.post = { x: 0, y: -44 } as any;
  for (let i = 0; i < 60 * 12 && !a.said.some((t) => /not one of our faces/.test(t)); i++) { a.pc.x = stw.x + 1.4; a.pc.y = stw.y; stw.facing = 0; stepGame(a.g); }
  assert.ok(a.said.some((t) => /not one of our faces/.test(t)), `said: ${a.said.slice(-12).join(" | ")}`);
  assert.ok(a.leads.includes("faces"));
}));
