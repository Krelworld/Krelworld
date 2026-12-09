// The story of jobs (owner, 9 Dec, Model B): one job at a time, a fight on the way, done however it comes about.
// The first slice: the bag in England's tea, into the ground, kick-off and the first stamp on his powder.
import assert from "node:assert/strict";
import { test } from "node:test";
import { dispatch } from "../src/core/verbs";
import { spawnItem } from "../src/core/items";
import { incapacitated } from "../src/stadium/combat";
import { options, primary } from "../src/stadium/context";
import { createGame, stepGame } from "../src/stadium/game";
import { nextStep } from "../src/stadium/guide";
import { JOB_LINE, JOB_MONEY, jobsOf, minded, startJobs } from "../src/stadium/jobs";
import { KICKOFF_AT, setPace, SPOTS } from "../src/stadium/layout";
import { plantSpots } from "../src/stadium/scheme_special";
import { whatItDoes } from "../src/stadium/outcomes";

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

test("no story unless it is started: the sandbox is as it was", () => {
  setPace({ kickoffAt: KICKOFF_AT, calm: true });
  const g = createGame("jobs-off"), s = g.w.state;
  for (let i = 0; i < 120; i++) stepGame(g);
  assert.equal(s.stadium!.jobs, undefined);
  assert.equal(s.actors.job_minder, undefined, "nobody put at the machine");
  assert.equal(s.actors[s.stadium!.pc].money, 50);
});

test("job lines are eight words or fewer", () => { for (const l of Object.values(JOB_LINE)) assert.ok(words(l) <= 8, l); });

test("job 1: the minder starts it, then the bag goes in with one press; job 2: any way in", () => {
  setPace({ kickoffAt: KICKOFF_AT, calm: true, soft: true });
  const g = createGame("jobs-one"), w = g.w, s = w.state, st = s.stadium!, pc = s.actors[st.pc];
  const seen: any[] = []; w.bus.on((e) => { if (/^job/.test(e.type) || e.type === "struck" || e.type === "crime" || e.type === "incident" || e.type === "special_in") seen.push(e); });
  startJobs(g);
  const j = jobsOf(w)!;
  assert.equal(j.id, "tea"); assert.equal(pc.money, JOB_MONEY);
  assert.ok(pc.pockets.some((id) => s.items[id]?.def === "powder"), "the bag is in his pocket");
  assert.equal(g.checkpoints.find((c) => c.id === "arrival")!.state.stadium!.jobs!.id, "tea", "a retry is the story's, not the sandbox's");
  const m = s.actors[j.minder];
  assert.ok(minded(w), "a man at England's hatch");
  assert.equal(nextStep(w)!.id, "minder", "the one marker is on him");
  assert.equal(nextStep(w)!.text, JOB_LINE.tea);
  // Stood at the machine with him up: no pour on the button.
  const sp = plantSpots();
  pc.x = sp.atHome.x - 1.4; pc.y = sp.atHome.y + 0.6;
  for (let i = 0; i < 60 * 3; i++) stepGame(g);
  assert.ok(!m.npc!.fight, "not before the job has been read");
  for (let i = 0; i < 60 * 4; i++) stepGame(g);
  assert.ok(!options(w, pc).some((o) => /^Pour/.test(o.label)), "not while he's in the way");
  assert.equal((m.npc!.fight as { on: string } | undefined)?.on, pc.id, "he squares up to Grozz");
  // He swings first.
  let hit = false; for (let i = 0; i < 60 * 4 && !hit; i++) { stepGame(g); hit = seen.some((e) => e.type === "struck" && e.by === m.id && e.who === pc.id); }
  assert.ok(hit, "the minder lands the first blow");
  // Put him down (however: here, hit until he is out).
  for (let i = 0; i < 60 * 30 && !incapacitated(w, m); i++) {
    pc.downUntil = 0; pc.hurt = 0; pc.effects.offBalance = 0;
    if (i % 20 === 0) { pc.x = m.x - 0.9; pc.y = m.y; dispatch(w, { verb: "strike", actor: pc.id, target: { k: "actor", id: m.id }, arg: "heavy" }); }
    stepGame(g);
  }
  assert.ok(incapacitated(w, m), "he goes down");
  assert.equal(st.incidents.filter((x: any) => x.by === pc.id || x.who === pc.id).length, 0, "hitting him back is no offence");
  assert.ok(!st.wanted.length, "nobody is looking for anybody: it was between the two of them");
  assert.ok(!seen.some((e) => e.type === "incident"), "nothing reported");
  assert.equal(nextStep(w)!.id, "pipe", "the marker moves to the hatch");
  pc.x = sp.atHome.x; pc.y = sp.atHome.y; pc.downUntil = 0;
  const big = primary(options(w, pc))!;
  assert.equal(big.label, "Pour into England's tea"); assert.ok(nextStep(w)!.act!.test(big.label));
  assert.ok(whatItDoes(w, pc, big).length > 0, "says what it does");
  const r = dispatch(w, { verb: "scheme", actor: pc.id, arg: "special:put_home", amount: 4 });
  assert.ok(r.ok, r.reason ?? "");
  for (let i = 0; i < 12; i++) stepGame(g);
  assert.equal(j.id, "in"); assert.deepEqual(j.done, ["tea"]);
  assert.ok(seen.some((e) => e.type === "job_done" && e.job === "tea") && seen.some((e) => e.type === "job_start" && e.job === "in"));
  // Job 2: short of the ticket, the marker is the man with the money; with it, Del; with a ticket, the turnstile.
  assert.equal(nextStep(w)!.id, "mark"); assert.equal(nextStep(w)!.text, JOB_LINE.in);
  const mk = s.actors[j.mark]; assert.ok(mk.money >= 45 - JOB_MONEY);
  // The big button is not the last job's body, nor a chat: the job's button, or nothing.
  assert.ok(!primary(options(w, pc)), `nothing on the big button at the machine: ${primary(options(w, pc))?.label}`);
  // He starts it, as the minder did: says what he's holding, then squares up to the England shirt.
  pc.x = mk.x - 1.6; pc.y = mk.y; pc.downUntil = 0;
  for (let i = 0; i < 60 * 4 && !mk.npc!.fight; i++) stepGame(g);
  assert.equal((mk.npc!.fight as { on: string } | undefined)?.on, pc.id, "the man with the money squares up to him");
  assert.ok(seen.every((e) => e.type !== "incident"), "still nothing reported");
  // Laid out, the robbery is the big button, by his name.
  mk.effects.ko = Number.MAX_SAFE_INTEGER; mk.npc!.fight = undefined; pc.x = mk.x - 0.7; pc.downUntil = 0; pc.hurt = 0;
  for (let i = 0; i < 6; i++) stepGame(g);
  assert.match(primary(options(w, pc))?.label ?? "", /^Take Flash Nuno's (stuff|money)/);
  pc.money = 45; assert.equal(nextStep(w)!.id, "del");
  spawnItem(s, "ticket", { k: "pocket", a: pc.id }); assert.equal(nextStep(w)!.id, "turnstile");
  // Any way in: put inside by other means, and it is done.
  pc.x = SPOTS.turnstiles[1].x; pc.y = SPOTS.turnstiles[1].y - 6;
  for (let i = 0; i < 12; i++) stepGame(g);
  assert.equal(j.id, "watch", "inside: job done, whatever the way");
});
