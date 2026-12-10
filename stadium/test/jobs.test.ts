// The story of jobs (owner, 9 Dec, Model B): one job at a time, a fight on the way, done however it comes about.
// All five: the bag in England's tea; into the ground; a bomb on the pitch; the referee; something for England to hit
// with. The match waits for him between them, and the score follows them: 1-0, 2-0, 2-0, 3-0.
import assert from "node:assert/strict";
import { test } from "node:test";
import { dispatch } from "../src/core/verbs";
import { ITEM_DEFS, spawnItem } from "../src/core/items";
import { incapacitated } from "../src/stadium/combat";
import { options, primary } from "../src/stadium/context";
import { createGame, loadCheckpoint, saveCheckpoint, stepGame } from "../src/stadium/game";
import { nextStep } from "../src/stadium/guide";
import { HATCH, JOB_BRIEF, JOB_LINE, JOB_MONEY, JOB_PAY, JOBS, jobsOf, menOf, minded, startJobs } from "../src/stadium/jobs";
import { HL } from "../src/football/config";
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

test("every job has Kev's call (who, where, why) and its pay", () => {
  for (const id of JOBS) { const b = JOB_BRIEF[id]!; assert.ok(b.length >= 3 && b[0][0] === "k" && b.some(([who]) => who === "g"), id); assert.ok((JOB_PAY[id] ?? 0) > 0, id); }
  assert.ok(JOB_MONEY + JOB_PAY.tea! < 45, "paid for the first job, he is still short of a ticket");
});

test("job 1: the minder's lads start it, then him, then the bag goes in with one press; job 2: any way in", () => {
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
  // A gang, not one man with a guard: the two lads come at him first, with no guard, and the big lad waits.
  const gang = menOf(w, j); assert.equal(gang.length, 3, "the minder and two lads");
  const onHim = () => gang.filter((a) => (a.npc!.fight as { on: string } | undefined)?.on === pc.id);
  assert.ok(onHim().length >= 1 && !onHim().includes(m), "a lad squares up to Grozz, and the big lad holds back");
  assert.ok(onHim().every((a) => (a.npc!.fight as { open?: boolean }).open), "the lads have no guard: any blow lands");
  // They swing first.
  let hit = false; for (let i = 0; i < 60 * 5 && !hit; i++) { stepGame(g); pc.downUntil = 0; hit = seen.some((e) => e.type === "struck" && gang.some((a) => a.id === e.by) && e.who === pc.id); }
  assert.ok(hit, "one of them lands the first blow");
  // An ordinary lad is down in two blows (the fist's every third is a haymaker; these are plain heavy ones).
  { const lad = gang.find((a) => a !== m)!; let blows = 0;
    for (let i = 0; i < 60 * 12 && !incapacitated(w, lad); i++) {
      pc.downUntil = 0; pc.hurt = 0; pc.effects.offBalance = 0; delete st.health;
      if (i % 30 === 0) { pc.x = lad.x - 0.9; pc.y = lad.y; if (dispatch(w, { verb: "strike", actor: pc.id, target: { k: "actor", id: lad.id }, arg: "heavy" }).ok) blows++; }
      stepGame(g);
    }
    assert.ok(incapacitated(w, lad), "a lad goes down"); assert.ok(blows <= 3, `in two or three blows, not a boss fight (${blows})`); }
  // Put the rest down (however: here, hit until each is out). The big lad comes when one lad or none is left.
  const batter = (a: typeof m) => {
    for (let i = 0; i < 60 * 30 && !incapacitated(w, a); i++) {
      pc.downUntil = 0; pc.hurt = 0; pc.effects.offBalance = 0; delete st.health;
      if (i % 20 === 0) { pc.x = a.x - 0.9; pc.y = a.y; dispatch(w, { verb: "strike", actor: pc.id, target: { k: "actor", id: a.id }, arg: "heavy" }); }
      stepGame(g);
    }
    assert.ok(incapacitated(w, a), `${a.name} goes down`);
  };
  for (const a of gang.filter((x) => x !== m)) batter(a);
  pc.x = m.x - 1.5; pc.y = m.y; for (let i = 0; i < 60 * 4 && !m.npc!.fight; i++) { stepGame(g); pc.downUntil = 0; delete st.health; }
  assert.equal((m.npc!.fight as { on: string } | undefined)?.on, pc.id, "then the big lad squares up");
  batter(m);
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
  assert.ok(pc.money >= JOB_MONEY + JOB_PAY.tea!, "Kev has paid for it");
  assert.equal(g.checkpoints.at(-1)!.id, "job2", "battered on the second job, it is the second job again");
  assert.equal(g.checkpoints.at(-1)!.state.stadium!.jobs!.id, "in"); assert.equal(g.checkpoints.at(-1)!.label, `Job: ${JOB_LINE.in}`);
  assert.ok(seen.some((e) => e.type === "job_done" && e.job === "tea") && seen.some((e) => e.type === "job_start" && e.job === "in"));
  // Job 2: short of the ticket, the marker is the man with the money; with it, Del; with a ticket, the turnstile.
  assert.equal(nextStep(w)!.id, "mark"); assert.equal(nextStep(w)!.text, JOB_LINE.in);
  const mk = s.actors[j.mark]; pc.money = JOB_MONEY + JOB_PAY.tea!; assert.ok(mk.money >= 45 - pc.money);
  assert.match(nextStep(w)!.now ?? "", /Flash Nuno/, "the step says who, by name");
  // The big button is not the last job's body, nor a chat: the job's button, or nothing.
  assert.ok(!primary(options(w, pc)), `nothing on the big button at the machine: ${primary(options(w, pc))?.label}`);
  // He starts it, as the minder did: says what he's holding, then squares up to the England shirt.
  pc.x = mk.x - 1.6; pc.y = mk.y; pc.downUntil = 0;
  const his = menOf(w, j); assert.equal(his.length, 3, "the man with the money and two mates");
  for (let i = 0; i < 60 * 6 && !his.some((a) => a.npc!.fight); i++) { stepGame(g); pc.downUntil = 0; delete st.health; }
  assert.ok(his.some((a) => (a.npc!.fight as { on: string } | undefined)?.on === pc.id), "they start on the England shirt");
  assert.ok(seen.every((e) => e.type !== "incident"), "still nothing reported");
  // Laid out, the robbery is the big button, by his name.
  for (const a of his) { a.effects.ko = Number.MAX_SAFE_INTEGER; a.downUntil = Number.MAX_SAFE_INTEGER; a.npc!.fight = undefined; }
  pc.x = mk.x - 0.7; pc.y = mk.y; pc.downUntil = 0; pc.hurt = 0; delete st.health;
  for (let i = 0; i < 6; i++) stepGame(g);
  assert.match(primary(options(w, pc))?.label ?? "", /^Take Flash Nuno's (stuff|money)/);
  pc.money = 45; assert.equal(nextStep(w)!.id, "del");
  spawnItem(s, "ticket", { k: "pocket", a: pc.id }); assert.equal(nextStep(w)!.id, "turnstile");
  // Any way in: put inside by other means, and it is done.
  pc.x = SPOTS.turnstiles[1].x; pc.y = SPOTS.turnstiles[1].y - 6;
  for (let i = 0; i < 12; i++) stepGame(g);
  assert.equal(j.id, "watch", "inside: job done, whatever the way");
});

test("the whole story: five jobs, the match waits for each, the score follows them, England 3 Portugal 0", () => {
  setPace({ kickoffAt: KICKOFF_AT, calm: true, soft: true });
  const g = createGame("jobs-all"), w = g.w, s = w.state, st = s.stadium!, pc = s.actors[st.pc];
  const seen: any[] = []; w.bus.on((e) => { if (/^(job_|jobs_end|fb_goal$|fb_shot$|fb_ball_exploded|fb_period_end|ref_replaced|special_armed|script_beat|script_whistle|incident|killed)/.test(e.type)) seen.push({ ...e, score: [...(s.match?.score ?? [])], shot: jobsOf(w)?.shot ? { ...jobsOf(w)!.shot! } : undefined }); });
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
  // Act 1: the punch and the stamp; England score where it can be seen; and the match waits.
  const t1 = s.tick;
  assert.ok(run(700, () => j.id === "bomb"), `act 1 stuck at ${j.step}`);
  assert.ok((s.tick - t1) / 60 < 34, `the payoff is one incident and one goal, not a highlight reel (${((s.tick - t1) / 60).toFixed(0)} s)`);
  const goals = () => seen.filter((e) => e.type === "fb_goal").map((e) => e.team);
  assert.deepEqual(goals(), [0], "England's, and nobody else's");
  assert.deepEqual(m.score, [1, 0]);
  // Every goal of the story is seen being scored: struck from inside the box, with the picture already on the goal-mouth.
  const seenScored = (n: number) => {
    const gs = seen.filter((e) => e.type === "fb_goal"), g0 = gs[n - 1]; assert.ok(g0, `goal ${n}`);
    const sh = seen.filter((e) => e.type === "fb_shot" && e.t <= g0.t && e.t > g0.t - 60 * 3).pop();
    assert.ok(sh && sh.dist < 16, `goal ${n} was struck from inside the box (${sh?.dist?.toFixed(0)} m), not rolled in from the halfway line`);
    assert.ok(sh.shot?.hard && Math.abs(Math.abs(sh.shot.x) - HL) < 8 && sh.shot.span <= 20, `and the camera was on the goal-mouth when he hit it: ${JSON.stringify(sh.shot)}`);
    assert.ok(g0.shot?.hard, "and still there when it went in");
  };
  seenScored(1);
  const beats = () => seen.filter((e) => e.type === "script_beat").map((e) => e.beat);
  assert.deepEqual(beats(), ["punch", "stamp"], "his powder's two beats, and no more till he has done the next job");
  assert.equal(j.tally.stamped, 1);
  assert.equal(g.checkpoints.at(-1)!.id, "job3", "a retry is this job again");
  // It waits: a minute of him doing nothing, and nothing has moved.
  const clock = m.clock; run(60);
  assert.equal(m.clock, clock, "the clock stands still between jobs"); assert.deepEqual(m.score, [1, 0]); assert.equal(m.halted, "job");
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
  { const n = j.firm!.filter((id) => !!s.actors[id].npc!.fight).length; assert.ok(n >= 1 && n <= 2, `two at a time at most, not a queue of one and not all five (${n})`); }
  assert.ok(!s.actors[j.firm![1]].npc!.fight, "the big lad with the ball holds back while his lads are up");
  stand(HATCH.x, HATCH.y); run(0.2);
  assert.ok(!options(w, pc).some((o) => /^Drop the bomb/.test(o.label)), "not while they are stood over it");
  for (const id of j.firm!) ko(id);
  // The bomb is theirs: off the one who was holding it, then the hatch.
  run(0.5); assert.equal(nextStep(w)!.id, "ball");
  assert.ok(!options(w, pc).some((o) => /^Drop the bomb/.test(o.label)), "not without the bomb");
  { const at = nextStep(w)!.at!; stand(at.x - 0.7, at.y); run(0.5);
    // (With his hand full, as it is on a phone: the ticket he just bought, or a chair off the floor. Film, 10 Dec.)
    if (!pc.hand) spawnItem(s, "chair", { k: "hand", a: pc.id });
    const lift = primary(options(w, pc))!;
    assert.ok(nextStep(w)!.act!.test(lift.label), `the big button takes it: ${lift.label}`);
    assert.ok(dispatch(w, lift.action!).ok); run(0.5);
    assert.ok([pc.hand, ...pc.pockets].some((id) => !!id && s.items[id]?.def === "ball_exploding"), "he has their ball"); }
  assert.equal(nextStep(w)!.id, "hatch"); stand(HATCH.x, HATCH.y); run(0.3);
  const drop = primary(options(w, pc))!;
  assert.equal(drop.label, "Drop the bomb down the hatch"); assert.ok(nextStep(w)!.act!.test(drop.label));
  assert.ok(whatItDoes(w, pc, drop).length > 0, "says what it does");
  // (Wanted for how he did it, say: the job passed wipes it, and nobody comes for him in his seat.)
  st.wanted.push({ face: "x", team: null, role: null, outer: null, look: "x", severity: 0.9, until: s.tick + 60 * 300, what: "assault" } as any);
  assert.ok(dispatch(w, drop.action!).ok);
  assert.ok(run(2, () => j.id === "watch")); assert.equal(j.act, 2); sit();
  assert.equal(st.wanted.length, 0, "a job passed wipes the slate"); assert.ok((st.flags.graceUntil ?? 0) > s.tick, "and the law leaves him be while he watches");
  // Act 2: the blast under one of theirs; England score; half-time.
  assert.ok(run(200, () => j.id === "ref"), `act 2 stuck at ${j.step}`);
  assert.ok(seen.some((e) => e.type === "fb_ball_exploded"), "it went off");
  assert.deepEqual(m.score, [2, 0]); assert.equal(m.phase, "break"); seenScored(2);
  // Job 4: the officials are at the concourse bar, and half-time lasts as long as he takes.
  const ref = s.actors[j.refs![0]], lino = s.actors[j.refs![1]];
  assert.ok(j.refs!.includes(nextStep(w)!.who!), "the marker is on the officials: his linesmen first, then him");
  assert.match(nextStep(w)!.now ?? "", /linesm|referee/i, "and the step says so");
  run(60); assert.equal(m.phase, "break", "half-time waits for him");
  assert.ok(!st.flags.armedAt, "nobody sends for the armed police over the bomb's dead: forty thousand saw it");
  stand(ref.x + 0.6, ref.y - 1.4); run(9);
  assert.ok(!(st as { ending?: unknown }).ending && (st.health ?? 100) > 20, `nine seconds stood still between two linesmen is a hiding, not a death (${st.health})`);
  delete st.health;
  assert.equal((lino.npc!.fight as { on: string } | undefined)?.on, pc.id, "the linesman gets in the way first");
  // A blow sends the referee at the wall behind the bar, and the wall stops him: on film he went through it, and the
  // job could not be finished.
  for (let n = 0; n < 3; n++) { ref.knock = { vx: -9, vy: -11, from: s.tick, until: s.tick + 26 }; run(0.6); }
  assert.ok(ref.y > 38.5, `the referee is still on the concourse (y ${ref.y.toFixed(1)})`);
  ko(lino.id); ko(ref.id);
  assert.ok(run(2, () => j.id === "watch"), `ref job: ${j.id} ${JSON.stringify(st.ending ?? null)} health ${st.health} custody ${JSON.stringify(st.custody ?? null)}`); assert.equal(j.act, 3); sit();
  assert.equal(st.incidents.filter((x: any) => x.by === pc.id).length, 0, "nothing reported: they started it");
  // Act 3: the linesman has the whistle; the second half; a throw to England in front of his seat, and it waits.
  assert.ok(run(200, () => j.id === "arm"), `act 3 stuck at ${j.step}`);
  assert.ok(seen.some((e) => e.type === "ref_replaced"), "somebody else has the whistle");
  assert.notEqual(m.officials.referee, ref.id); assert.equal(m.period, 2);
  assert.equal(m.restart?.type, "throw_in"); assert.equal(m.restart?.team, 0); assert.deepEqual(m.score, [2, 0]);
  // Job 5: the man with the hammer; then it goes over the hoarding to England's man at the throw.
  const hm = s.actors[j.hammer!];
  assert.equal(nextStep(w)!.who, hm.id);
  stand(hm.x - 1.5, hm.y); run(6);
  assert.ok(menOf(w, j).some((a) => (a.npc!.fight as { on: string } | undefined)?.on === pc.id), "his lot start it");
  for (const a of menOf(w, j)) ko(a.id);
  stand(hm.x - 0.7, hm.y); run(0.5);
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
  assert.deepEqual(m.score, [3, 0]); assert.equal(m.phase, "finished"); assert.equal(m.winner, 0); seenScored(3);
  assert.ok(j.fleeAt, "their side ran, and the picture went with them");
  assert.ok(!st.flags.armedAt, "and nobody has sent for them by full time");
  assert.ok(j.tally.killed >= 1, "what he handed over killed one of theirs");
  assert.deepEqual(j.done.filter((d) => JOBS.includes(d)), JOBS, "all five, in order");
  run(1); assert.equal(st.ending?.kind, "through");
  assert.deepEqual(beats(), ["punch", "stamp", "blade", "flee"], "each beat was a job's payoff");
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
  assert.ok(run(700, () => j.id === "bomb")); assert.deepEqual(m.score, [1, 0]);
  // A bomb on the pitch any other way: it is on the pitch.
  j.bombAt = s.tick;
  assert.ok(run(120, () => j.id === "ref")); assert.deepEqual(m.score, [2, 0]);
  // The referee dead, by whatever hand.
  s.actors[j.refs![0]].dead = true;
  assert.ok(run(120, () => j.id === "arm")); assert.deepEqual(m.score, [2, 0]);
  // The man with the hammer stamped to death, not laid out: what he drops is still one press away.
  { const hm = s.actors[j.hammer!]; for (const a of menOf(w, j)) if (a !== hm) ko(a.id);
    kill(w, hm, pc); pc.x = hm.x - 0.7; pc.y = hm.y; run(1);
    // (Stood over it he may already have it: a weapon on the floor is picked up as he walks, in the story as anywhere.)
    if (![pc.hand, ...pc.pockets].some((id) => !!id && s.items[id]?.def === "hammer")) {
      const step = nextStep(w)!, big = primary(options(w, pc));
      assert.ok(big && step.act!.test(big.label), `the big button takes it off a dead man: ${step.id} ${big?.label}`);
      assert.ok(dispatch(w, big!.action!).ok); run(0.5);
    }
    assert.ok([pc.hand, ...pc.pockets].some((id) => !!id && s.items[id]?.def === "hammer"), "he has the hammer");
    // (And he need not use it: put down again, anything will do.)
    for (const id of [pc.hand, ...pc.pockets]) if (id && s.items[id]?.def === "hammer") { delete s.items[id]; if (pc.hand === id) pc.hand = null; pc.pockets = pc.pockets.filter((q) => q !== id); } }
  // England armed with anything: a pint glass will do.
  const a = m.teams[0].squad.map((id) => s.actors[id]).find((x) => x.fb!.status === "playing" && x.fb!.role !== "GK")!;
  a.hand = spawnItem(s, "pint_glass", { k: "hand", a: a.id }).id;
  assert.ok(run(120, () => j.id === "over")); assert.deepEqual(m.score, [3, 0]); assert.equal(m.winner, 0);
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
