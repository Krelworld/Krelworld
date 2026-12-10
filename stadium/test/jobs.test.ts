// The story of jobs (owner, 9 Dec, Model B): one job at a time, a fight on the way, done however it comes about.
// All five: the bag in England's tea; into the ground; a bomb on the pitch; the referee; something for England to hit
// with. The match waits for him between them, and the score follows them: 0-1, 1-1, 2-1, 4-1.
import assert from "node:assert/strict";
import { test } from "node:test";
import { dispatch } from "../src/core/verbs";
import { ITEM_DEFS, spawnItem } from "../src/core/items";
import { incapacitated } from "../src/stadium/combat";
import { options, primary } from "../src/stadium/context";
import { createGame, loadCheckpoint, saveCheckpoint, stepGame } from "../src/stadium/game";
import { nextStep } from "../src/stadium/guide";
import { HATCH, JOB_LINE, JOB_MONEY, JOBS, jobsOf, minded, startJobs } from "../src/stadium/jobs";
import { kill } from "../src/stadium/knife";
import { KICKOFF_AT, setPace, SPOTS } from "../src/stadium/layout";
import { plantSpots } from "../src/stadium/scheme_special";
import { isSecurity } from "../src/stadium/security";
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
  assert.equal(g.checkpoints.at(-1)!.id, "job2", "battered on the second job, it is the second job again");
  assert.equal(g.checkpoints.at(-1)!.state.stadium!.jobs!.id, "in"); assert.equal(g.checkpoints.at(-1)!.label, `Job: ${JOB_LINE.in}`);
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

test("the whole story: five jobs, the match waits for each, the score follows them, England 4 Portugal 1", () => {
  setPace({ kickoffAt: KICKOFF_AT, calm: true, soft: true });
  const g = createGame("jobs-all"), w = g.w, s = w.state, st = s.stadium!, pc = s.actors[st.pc];
  const seen: any[] = []; w.bus.on((e) => { if (/^(job_|jobs_end|fb_goal$|fb_ball_exploded|fb_period_end|ref_replaced|special_armed|script_beat|script_whistle|incident|killed)/.test(e.type)) seen.push({ ...e, score: [...(s.match?.score ?? [])] }); });
  startJobs(g);
  const j = jobsOf(w)!, m = s.match!;
  const run = (secs: number, until?: () => boolean) => { for (let i = 0; i < secs * 60; i++) { stepGame(g); if (until?.()) return true; } return !until; };
  const ko = (id: string) => { const a = s.actors[id]; a.effects.ko = Number.MAX_SAFE_INTEGER; a.downUntil = Number.MAX_SAFE_INTEGER; if (a.npc) a.npc.fight = undefined; };
  const sit = () => { pc.x = -3; pc.y = 30.6; pc.downUntil = 0; dispatch(w, { verb: "sit", actor: pc.id }); };
  const stand = (x: number, y: number) => { if (pc.seated) dispatch(w, { verb: "stand", actor: pc.id }); pc.x = x; pc.y = y; pc.downUntil = 0; pc.hurt = 0; };
  // Jobs 1 and 2, the short way.
  ko(j.minder); const sp = plantSpots(); pc.x = sp.atHome.x; pc.y = sp.atHome.y; run(1);
  assert.ok(dispatch(w, { verb: "scheme", actor: pc.id, arg: "special:put_home", amount: 4 }).ok);
  assert.ok(run(3, () => j.id === "in"));
  sit(); assert.ok(run(2, () => j.id === "watch")); assert.equal(j.act, 1);
  // Act 1: Portugal score first; the punch and the stamp; England level; and the match waits.
  assert.ok(run(700, () => j.id === "bomb"), `act 1 stuck at ${j.step}`);
  const goals = () => seen.filter((e) => e.type === "fb_goal").map((e) => e.team);
  assert.deepEqual(goals(), [1, 0], "Portugal, then England");
  assert.deepEqual(m.score, [1, 1]);
  const beats = () => seen.filter((e) => e.type === "script_beat").map((e) => e.beat);
  assert.deepEqual(beats(), ["punch", "stamp"], "his powder's two beats, and no more till he has done the next job");
  assert.equal(j.tally.stamped, 1);
  assert.equal(g.checkpoints.at(-1)!.id, "job3", "a retry is this job again");
  // It waits: a minute of him doing nothing, and nothing has moved.
  const clock = m.clock; run(60);
  assert.equal(m.clock, clock, "the clock stands still between jobs"); assert.deepEqual(m.score, [1, 1]); assert.equal(m.halted, "job");
  assert.deepEqual(beats(), ["punch", "stamp"]);
  // Job 3: Portugal's firm at the hatch start it; with them down, one press.
  assert.equal(nextStep(w)!.id, "firm"); assert.equal(nextStep(w)!.text, JOB_LINE.bomb);
  // Tried again, it starts beside them: the walk from his seat is not the job.
  { const cp = () => g.checkpoints.find((c) => c.id === "job3")!.state, at = (st0: typeof s) => st0.actors[st0.stadium!.pc];
    assert.ok(at(cp()).seated, "given in his seat");
    const f0 = s.actors[j.firm![0]]; stand(f0.x - 5, f0.y); run(0.3);
    assert.ok(!at(cp()).seated && Math.hypot(at(cp()).x - f0.x, at(cp()).y - f0.y) < 7, "the retry point has moved up to the hatch");
    assert.ok(!j.firm!.some((id) => !!cp().actors[id].npc!.fight), "and nobody has swung yet"); }
  stand(HATCH.x - 2.2, HATCH.y + 0.4); run(8);
  assert.ok(j.firm!.some((id) => (s.actors[id].npc!.fight as { on: string } | undefined)?.on === pc.id), "one of the firm squares up to him");
  assert.equal(j.firm!.filter((id) => !!s.actors[id].npc!.fight).length, 1, "one at a time");
  stand(HATCH.x, HATCH.y); run(0.2);
  assert.ok(!options(w, pc).some((o) => /^Drop the bomb/.test(o.label)), "not while they are stood over it");
  for (const id of j.firm!) ko(id);
  // The bomb is theirs: off the one who was holding it, then the hatch.
  run(0.5); assert.equal(nextStep(w)!.id, "ball");
  assert.ok(!options(w, pc).some((o) => /^Drop the bomb/.test(o.label)), "not without the bomb");
  { const at = nextStep(w)!.at!; stand(at.x - 0.7, at.y); run(0.5);
    const lift = primary(options(w, pc))!;
    assert.ok(nextStep(w)!.act!.test(lift.label), `the big button takes it: ${lift.label}`);
    assert.ok(dispatch(w, lift.action!).ok); run(0.5);
    assert.ok([pc.hand, ...pc.pockets].some((id) => !!id && s.items[id]?.def === "ball_exploding"), "he has their ball"); }
  assert.ok(![pc.hand, ...pc.pockets].some((id) => !!id && s.items[id]?.def !== "ball_exploding" && (ITEM_DEFS[s.items[id]!.def]?.props ?? []).includes("weapon")), "and nothing to hit with yet");
  assert.equal(nextStep(w)!.id, "hatch"); stand(HATCH.x, HATCH.y); run(0.3);
  const drop = primary(options(w, pc))!;
  assert.equal(drop.label, "Drop the bomb down the hatch"); assert.ok(nextStep(w)!.act!.test(drop.label));
  assert.ok(whatItDoes(w, pc, drop).length > 0, "says what it does");
  assert.ok(dispatch(w, drop.action!).ok);
  assert.ok(run(2, () => j.id === "watch")); assert.equal(j.act, 2); sit();
  // Act 2: the blast under one of theirs; England score; half-time.
  assert.ok(run(200, () => j.id === "ref"), `act 2 stuck at ${j.step}`);
  assert.ok(seen.some((e) => e.type === "fb_ball_exploded"), "it went off");
  assert.deepEqual(m.score, [2, 1]); assert.equal(m.phase, "break");
  // Job 4: the officials are at the concourse bar, and half-time lasts as long as he takes.
  const ref = s.actors[j.refs![0]], lino = s.actors[j.refs![1]];
  assert.equal(nextStep(w)!.who, ref.id, "the marker is the referee");
  run(60); assert.equal(m.phase, "break", "half-time waits for him");
  assert.ok(!st.flags.armedAt, "nobody sends for the armed police over the bomb's dead: forty thousand saw it");
  stand(ref.x + 0.6, ref.y - 1.4); run(9);
  assert.equal((lino.npc!.fight as { on: string } | undefined)?.on, pc.id, "the linesman gets in the way first");
  // A blow sends the referee at the wall behind the bar, and the wall stops him: on film he went through it, and the
  // job could not be finished.
  for (let n = 0; n < 3; n++) { ref.knock = { vx: -9, vy: -11, from: s.tick, until: s.tick + 26 }; run(0.6); }
  assert.ok(ref.y > 38.5, `the referee is still on the concourse (y ${ref.y.toFixed(1)})`);
  ko(lino.id); ko(ref.id);
  assert.ok(run(2, () => j.id === "watch")); assert.equal(j.act, 3); sit();
  assert.equal(st.incidents.filter((x: any) => x.by === pc.id).length, 0, "nothing reported: they started it");
  // Act 3: the linesman has the whistle; the second half; a throw to England in front of his seat, and it waits.
  assert.ok(run(200, () => j.id === "arm"), `act 3 stuck at ${j.step}`);
  assert.ok(seen.some((e) => e.type === "ref_replaced"), "somebody else has the whistle");
  assert.notEqual(m.officials.referee, ref.id); assert.equal(m.period, 2);
  assert.equal(m.restart?.type, "throw_in"); assert.equal(m.restart?.team, 0); assert.deepEqual(m.score, [2, 1]);
  // Job 5: the man with the hammer; then it goes over the hoarding to England's man at the throw.
  const hm = s.actors[j.hammer!];
  assert.equal(nextStep(w)!.who, hm.id);
  stand(hm.x - 1.5, hm.y); run(6);
  assert.equal((hm.npc!.fight as { on: string } | undefined)?.on, pc.id, "he starts it");
  ko(hm.id); stand(hm.x - 0.7, hm.y); run(0.5);
  const take = primary(options(w, pc))!;
  assert.match(take.label, /^Take Martelo's stuff/); assert.ok(nextStep(w)!.act!.test(take.label));
  assert.ok(dispatch(w, take.action!).ok); run(0.5);
  assert.ok([pc.hand, ...pc.pockets].some((id) => !!id && s.items[id]?.def === "hammer"), "he has the hammer");
  const to = nextStep(w)!; assert.equal(to.id, "give"); assert.equal(s.actors[to.who!].fb!.team, 0, "the marker is England's man at the throw");
  stand(to.at!.x, 28.6); run(0.5);
  const give = primary(options(w, pc))!;
  assert.match(give.label, /^Give him the hammer/); assert.ok(whatItDoes(w, pc, give).length > 0);
  assert.ok(dispatch(w, give.action!).ok);
  assert.ok(run(2, () => j.id === "watch")); assert.equal(j.act, 4); sit();
  // Act 4: the hammer, their side running, the empty net, the whistle.
  assert.ok(run(200, () => j.id === "over"), `act 4 stuck at ${j.step}`);
  assert.deepEqual(m.score, [4, 1]); assert.equal(m.phase, "finished"); assert.equal(m.winner, 0);
  assert.ok(!st.flags.armedAt, "and nobody has sent for them by full time");
  assert.ok(j.tally.killed >= 1, "what he handed over killed one of theirs");
  assert.deepEqual(j.done.filter((d) => JOBS.includes(d)), JOBS, "all five, in order");
  run(1); assert.equal(st.ending?.kind, "through");
  assert.deepEqual(beats(), ["punch", "stamp", "blade", "flee", "empty"], "each beat was a job's payoff");
});

test("the story never sticks: a tap skips each act's tail, and a job done another way still counts", () => {
  setPace({ kickoffAt: KICKOFF_AT, calm: true, soft: true });
  const g = createGame("jobs-skip"), w = g.w, s = w.state, st = s.stadium!, pc = s.actors[st.pc];
  startJobs(g);
  const j = jobsOf(w)!, m = s.match!;
  const run = (secs: number, until?: () => boolean) => { for (let i = 0; i < secs * 60; i++) { stepGame(g); if (j.id === "watch" && j.tail) j.skip = true; if (until?.()) return true; } return !until; };
  const ko = (id: string) => { const a = s.actors[id]; a.effects.ko = Number.MAX_SAFE_INTEGER; a.downUntil = Number.MAX_SAFE_INTEGER; if (a.npc) a.npc.fight = undefined; };
  ko(j.minder); const sp = plantSpots(); pc.x = sp.atHome.x; pc.y = sp.atHome.y; run(1);
  dispatch(w, { verb: "scheme", actor: pc.id, arg: "special:put_home", amount: 4 }); run(3, () => j.id === "in");
  pc.x = -3; pc.y = 30.6; run(2, () => j.id === "watch");
  assert.ok(run(700, () => j.id === "bomb")); assert.deepEqual(m.score, [1, 1]);
  // A bomb on the pitch any other way: it is on the pitch.
  j.bombAt = s.tick;
  assert.ok(run(120, () => j.id === "ref")); assert.deepEqual(m.score, [2, 1]);
  // The referee dead, by whatever hand.
  s.actors[j.refs![0]].dead = true;
  assert.ok(run(120, () => j.id === "arm")); assert.deepEqual(m.score, [2, 1]);
  // The man with the hammer stamped to death, not laid out: what he drops is still one press away.
  { const hm = s.actors[j.hammer!]; kill(w, hm, pc); pc.x = hm.x - 0.7; pc.y = hm.y; run(1);
    const step = nextStep(w)!, big = primary(options(w, pc));
    assert.equal(step.id, "hammer"); assert.ok(big && step.act!.test(big.label), `the big button takes it off a dead man: ${big?.label}`);
    assert.ok(dispatch(w, big!.action!).ok); run(0.5);
    assert.ok([pc.hand, ...pc.pockets].some((id) => !!id && s.items[id]?.def === "hammer"), "he has the hammer");
    // (And he need not use it: put down again, anything will do.)
    for (const id of [pc.hand, ...pc.pockets]) if (id && s.items[id]?.def === "hammer") { delete s.items[id]; if (pc.hand === id) pc.hand = null; pc.pockets = pc.pockets.filter((q) => q !== id); } }
  // England armed with anything: a pint glass will do.
  const a = m.teams[0].squad.map((id) => s.actors[id]).find((x) => x.fb!.status === "playing" && x.fb!.role !== "GK")!;
  a.hand = spawnItem(s, "pint_glass", { k: "hand", a: a.id }).id;
  assert.ok(run(120, () => j.id === "over")); assert.deepEqual(m.score, [4, 1]); assert.equal(m.winner, 0);
});

test("taken away by a steward in the story: the job has failed and the card comes; walked back out before he is in costs nothing", () => {
  setPace({ kickoffAt: KICKOFF_AT, calm: true, soft: true });
  const g = createGame("jobs-nick"), w = g.w, s = w.state, st = s.stadium!;
  startJobs(g);
  const j = jobsOf(w)!;
  w.bus.emit({ type: "ejected", t: s.tick, who: st.pc, taken: [] });
  assert.ok(!st.ending, "outside the ground, on the first job, an ejection is a walk");
  j.id = "bomb";
  w.bus.emit({ type: "ejected", t: s.tick, who: st.pc, taken: [], soft: true });
  assert.ok(!st.ending, "a soft one is a word in his ear");
  w.bus.emit({ type: "custody", t: s.tick, who: st.pc, until: s.tick + 60, taken: [] });
  const end = (st as { ending?: { kind: string; text: string } }).ending;
  assert.equal(end?.kind, "arrested"); assert.match(end!.text, /cabin/);
});

test("the law gives a job's fight room: a copper stood by the job's man walks off out of it", () => {
  setPace({ kickoffAt: KICKOFF_AT, calm: true, soft: true });
  const g = createGame("jobs-room"), w = g.w, s = w.state, st = s.stadium!, pc = s.actors[st.pc];
  startJobs(g);
  const j = jobsOf(w)!, md = s.actors[j.minder];
  const cop = Object.values(s.actors).filter((a) => !!a.npc && isSecurity(a) && a.npc.mode === "routine" && !a.dead)
    .sort((p, q) => Math.hypot(p.x - md.x, p.y - md.y) - Math.hypot(q.x - md.x, q.y - md.y))[0];
  assert.ok(cop, "there is a copper or a steward about");
  cop.x = md.x + 1.6; cop.y = md.y + 0.4; cop.npc!.plan = []; cop.npc!.goal = null; cop.npc!.path = [];
  pc.x = md.x - 4; pc.y = md.y;
  for (let i = 0; i < 60 * 12; i++) { stepGame(g); pc.x = md.x - 4; pc.y = md.y; }
  const d = Math.hypot(cop.x - md.x, cop.y - md.y);
  assert.ok(d > 5, `he has gone off out of it (${d.toFixed(1)} m, a ${cop.npc!.job})`);
  assert.equal(cop.npc!.mode, "routine", "and he is still only on his rounds");
});

test("battered twice on the same job, the job is still there to try again", () => {
  setPace({ kickoffAt: KICKOFF_AT, calm: true, soft: true });
  const g = createGame("jobs-twice");
  startJobs(g);
  for (const id of ["job2", "job3", "job4", "job5"] as const) saveCheckpoint(g, id, `Job: ${id}`);
  for (const id of ["job5", "job4", "job3", "job2", "arrival"] as const) {
    loadCheckpoint(g, id); loadCheckpoint(g, id);
    assert.equal(g.checkpoints.at(-1)?.id, id, `${id} is still the one to go back to`);
  }
});
