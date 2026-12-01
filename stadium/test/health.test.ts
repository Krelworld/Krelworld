// The health watch's judgement (src/view/health.ts): when is the game stuck, and when is it merely paused?
import { test } from "node:test";
import assert from "node:assert/strict";
import { Watch, LIMITS, report, crumb, allReports, guard, guarded, protectLoop, restartLoop, type Probe } from "../src/view/health";

const base: Probe = { visible: true, playing: true, frameAt: 0, browserFrames: true, tick: 0, speed: 1, pausers: [], callAge: 0, callIdle: 0, scene: false, cine: false };
/** Run the watch for `ms` of pretend time, twice a second, with the game described by `at(t)`. */
function run(w: Watch, from: number, ms: number, at: (t: number) => Partial<Probe>): string[] {
  const kinds: string[] = [];
  for (let t = from; t <= from + ms; t += 500) for (const f of w.check(t, { ...base, frameAt: t, tick: Math.floor(t / 16), ...at(t) })) kinds.push(f.kind);
  return kinds;
}

test("a healthy game is left alone", () => {
  assert.deepEqual(run(new Watch(), 0, 60000, () => ({})), []);
});
test("a pause with something on screen is a pause, however long", () => {
  assert.deepEqual(run(new Watch(), 0, 120000, () => ({ speed: 0, tick: 5, pausers: ["sheet:bag"] })), []);
});
test("speed 0 with nothing on screen is found within two seconds, and found again if it is not cured", () => {
  const w = new Watch();
  const k = run(w, 0, 2500, (t) => (t >= 1000 ? { speed: 0, tick: 62 } : {}));
  assert.deepEqual(k, ["pause"]);
  assert.ok(run(w, 3000, 6000, () => ({ speed: 0, tick: 62 })).filter((x) => x === "pause").length >= 1);
});
test("a pause that clears itself in time is not reported", () => {
  assert.deepEqual(run(new Watch(), 0, 10000, (t) => (t >= 2000 && t < 3000 ? { speed: 0, tick: 125 } : {})), []);
});
test("frames stopping is found, and not while the page is hidden or just back", () => {
  const w = new Watch();
  assert.deepEqual(run(w, 0, 5000, () => ({ frameAt: 0, tick: 0 })).filter((x) => x === "loop").slice(0, 1), ["loop"]);
  const hidden = new Watch();
  assert.deepEqual(run(hidden, 0, 60000, () => ({ visible: false, frameAt: 0, tick: 0 })), []);
  // Back on screen with an old frame time: a moment's grace, then it counts.
  assert.deepEqual(hidden.check(60500, { ...base, frameAt: 0 }), []);
  assert.deepEqual(hidden.check(61000, { ...base, frameAt: 0 }), []);
  assert.deepEqual(hidden.check(60500 + LIMITS.loopMs + 500, { ...base, frameAt: 0 }).map((f) => f.kind), ["loop"]);
});
test("no frames for anyone (the phone's own menus over the page) is not the game's fault", () => {
  assert.deepEqual(run(new Watch(), 0, 30000, () => ({ frameAt: 0, tick: 0, browserFrames: false })), []);
});
test("frames arriving but the clock not moving is found; not when the day has ended", () => {
  assert.deepEqual(run(new Watch(), 0, LIMITS.simMs + 1500, () => ({ tick: 900 })), ["sim"]);
  assert.deepEqual(run(new Watch(), 0, 60000, () => ({ tick: 900, playing: false })), []);
});
test("a call that stops moving on is found; a call that keeps moving is not", () => {
  assert.deepEqual(run(new Watch(), 0, 3000, () => ({ speed: 0, tick: 1, pausers: ["call"], callAge: 20000, callIdle: LIMITS.callIdleMs + 1 })).slice(0, 1), ["call"]);
  assert.deepEqual(run(new Watch(), 0, 30000, (t) => ({ speed: 0, tick: 1, pausers: ["call"], callAge: t, callIdle: t % 5000 })), []);
  assert.deepEqual(run(new Watch(), 0, 1000, () => ({ speed: 0, tick: 1, pausers: ["call"], callAge: LIMITS.callMs + 1, callIdle: 100 })).slice(0, 1), ["call"]);
});
test("a cutscene flagged on with nothing showing is found; one with a shot on screen is not", () => {
  assert.deepEqual(run(new Watch(), 0, LIMITS.sceneMs + 1000, () => ({ scene: true, cine: false })), ["scene"]);
  assert.deepEqual(run(new Watch(), 0, 20000, () => ({ scene: true, cine: true })), []);
});

test("reports: the same fault inside twenty seconds is counted, not repeated; the trail comes with it", () => {
  const n0 = allReports().length;
  crumb("sheet", "bag"); crumb("speed", "0");
  const r = report("pause", "speed 0 with nothing on screen for 1500 ms", { speed: 0 });
  assert.ok(r && r.crumbs.some((c) => c.k === "sheet" && c.d === "bag"));
  assert.equal(report("pause", "speed 0 with nothing on screen for 2000 ms"), null);
  assert.equal(allReports().length, n0 + 1);
  assert.equal(allReports()[n0].n, 2);
});
test("a guarded piece that throws is recorded and does not stop what follows", () => {
  const n0 = allReports().length;
  let after = false;
  guard("draw", () => { throw new Error("test: draw fault"); });
  guarded("events", (_e: number) => { throw new Error("test: listener fault"); })(1);
  after = true;
  assert.ok(after);
  assert.equal(allReports().length, n0 + 2);
  assert.match(allReports()[n0].msg, /^draw: test: draw fault/);
  assert.ok(allReports()[n0].stack);
});
test("the frame loop: a frame that throws is caught, later starts are wrapped too, and a restart sleeps then wakes", () => {
  const calls: string[] = [];
  const raf = { callback: ((_t: number) => { throw new Error("test: frame fault"); }) as ((t: number) => void) | null, start(cb: (t: number) => void) { this.callback = cb; calls.push("start"); } };
  const loop = { raf, sleep() { calls.push("sleep"); }, wake() { calls.push("wake"); raf.start(() => { throw new Error("test: frame fault after restart"); }); } };
  protectLoop(loop);
  assert.doesNotThrow(() => raf.callback!(0));
  restartLoop(loop);
  assert.deepEqual(calls, ["sleep", "wake", "start"]);
  assert.doesNotThrow(() => raf.callback!(0));
});
