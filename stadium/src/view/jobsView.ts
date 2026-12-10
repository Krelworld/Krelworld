// The story of jobs on the screen (stadium/jobs.ts; owner, 9 Dec, Model B). One line and one marker while he is on a
// job; Kev's card when a job is given; and when it is done, a cut to his seat and the job's payoff on the pitch under
// black bars, with one caption that says whose doing it is. Then "done", the next job, and he is on his feet. At full
// time, the bill. Nothing here runs in Free Roam.
import type { StadiumScene } from "./stadium";
import { JOB_BRIEF, JOB_LINE, JOB_PAY, JOBS, type JobId } from "../stadium/jobs";

const $ = (id: string) => document.getElementById(id)!;
interface Card { cls: string; who: string; text: string; ms: number; then?: () => void; say?: string; pay?: string; call?: JobId }

export class JobsView {
  constructor(private sc: StadiumScene) {}
  /** The job (and act) the screen last knew about: a new one, or a day gone back to a checkpoint, shows its card again. */
  private seen = "";
  private queue: Card[] = [];
  private up: { until: number; then?: () => void } | null = null;
  /** The cut to his seat is on its way (the fade is down). */
  private cutting = false;
  /** When this story began on this screen, and how many times a job was gone back to (the grade). */
  startedAt = 0; retries = 0;
  /** The jobs Kev has already rung about this play: a job gone back to is not explained twice. */
  private briefed = new Set<JobId>();
  /** The queue is waiting for a cut-away to have come and gone. */
  private holdFor: { saw: boolean; until: number } | null = null;
  private passedCard(job: JobId): Card {
    const n = JOBS.indexOf(job) + 1, p = JOB_PAY[job];
    return { cls: "passed", who: `Job ${n} of ${JOBS.length}: ${JOB_LINE[job]}`, text: "Job passed", pay: p ? `+£${p}` : "", ms: 2100 };
  }
  private show(c: Card, now: number): void {
    const sc = this.sc, el = $("jobCard");
    el.className = c.cls; el.querySelector("small")!.textContent = c.who; el.querySelector("b")!.textContent = c.text; el.querySelector("i")!.textContent = c.pay ?? ""; el.hidden = false;
    if (c.cls === "passed") { sc.jobSay("kaching"); sc.buzz([30, 40, 90]); }
    if (c.say) sc.jobSay(c.say);
    this.up = { until: now + c.ms, then: c.then };
  }
  /** A card is up or waiting: the strip keeps quiet (one piece of writing). */
  get busy(): boolean { return !!this.up || this.queue.length > 0; }
  /** The set piece is on (bars down): nothing else writes on the screen. */
  get paying(): boolean { const j = this.sc.jobs; return !!j && j.id === "watch"; }
  reset(): void {
    this.seen = ""; this.queue = []; this.up = null; this.cutting = false; this.holdFor = null;
    $("jobCard").hidden = true; $("jobEnd").hidden = true; $("jobCap").hidden = true;
    document.body.classList.remove("jobs", "jobwatch", "setpiece");
  }
  /** Every frame, from the HUD. */
  step(now: number): void {
    const sc = this.sc, j = sc.jobs, b = document.body.classList;
    b.toggle("jobs", !!j);
    if (!j) { if (this.seen) { this.reset(); this.briefed.clear(); } return; }
    if (!this.startedAt) this.startedAt = now;
    const watching = j.id === "watch" || j.id === "over";
    b.toggle("jobwatch", watching);
    const key = `${j.id}${j.act ?? ""}`;
    if (key !== this.seen) {
      const was = this.seen; this.seen = key;
      if (j.id === "watch") {
        // Done: a cut, and he is sat down with what he did about to happen in front of him.
        this.queue.length = 0; this.up = null; $("jobCard").hidden = true;
        // (Whatever the commentators were on about stops at the cut: the hammer's act opened under "The police have
        // confirmed a number of deaths". Critic, 10 Dec.)
        sc.boothView?.booth.hush(); sc.clearLine("Commentary");
        this.seat();
      } else if (JOBS.includes(j.id)) {
        // (The job is the one piece of writing now: whatever the commentators were saying, they stop.)
        sc.boothView?.booth.hush(); sc.clearLine("Commentary");
        const last = j.done.filter((d) => JOBS.includes(d)).pop();
        // (Only when nothing came between: after an act of the match the caption was the "done", and "Job done: Get into
        // the ground" came up a minute late, under England's equaliser. Critic, 10 Dec.)
        // (Its payoff first, where the payoff is a cut-away and not his seat: the bag's is the dressing room. The card
        // waits for that to have come and gone, or eight seconds.)
        if (was && !was.startsWith("watch") && last && JOB_LINE[last]) { this.queue.push(this.passedCard(last)); this.holdFor = { saw: sc.sceneOn, until: now + 8000 }; }
        // Kev rings with it (once: a job gone back to is only the card), then the job on its card, then he is on his feet.
        const n = JOBS.indexOf(j.id) + 1;
        if (JOB_BRIEF[j.id] && !this.briefed.has(j.id)) {
          this.briefed.add(j.id);
          this.queue.push({ cls: "call", who: "", text: "", ms: 0, call: j.id });
          this.queue.push({ cls: "kev", who: `Job ${n} of ${JOBS.length}`, text: JOB_LINE[j.id], ms: 2600, then: () => sc.jobStand() });
        } else this.queue.push({ cls: "kev", who: `Job ${n} of ${JOBS.length}`, text: JOB_LINE[j.id], ms: was ? 3200 : 3800, say: `v_job_${j.id}`, then: () => sc.jobStand() });
      }
    }
    // The set piece: bars, and the one caption, from the engine (whose doing it is).
    const piece = j.id === "watch" && !this.cutting && !!sc.pc?.seated && !sc.s.stadium!.ending;
    b.toggle("setpiece", piece && !!j.bars);
    const cap = $("jobCap"), text = piece ? j.cap ?? "" : "";
    if (cap.textContent !== text) cap.textContent = text;
    cap.hidden = !text;
    const el = $("jobCard");
    if (this.up && now >= this.up.until) { const t = this.up.then; this.up = null; el.hidden = true; t?.(); }
    // (Not over a cut-away, a sheet, the cabin, or before the top of the screen is in.)
    if (this.holdFor) { if (sc.sceneOn) this.holdFor.saw = true; else if (this.holdFor.saw || now > this.holdFor.until) this.holdFor = null; }
    if (!this.up && !this.holdFor && !watching && !this.cutting && this.queue.length && sc.started && now > sc.hudUpAt + 300 && !sc.sceneOn && !sc.cine && !sc.sheetKind && !sc.s.stadium!.custody && !sc.skipping) {
      const c = this.queue.shift()!;
      if (c.call) {
        // (The call holds the queue until it is hung up, however that happens: the card after it is the job.)
        const up = this.up = { until: Number.POSITIVE_INFINITY };
        void sc.jobCall(c.call).catch(() => {}).finally(() => { up.until = 0; });
      } else this.show(c, now);
    }
  }
  /** Done: black, "JOB PASSED" and what Kev paid on it, and then his seat and what he did about to happen. */
  private seat(): void {
    const sc = this.sc, f = $("fade"), j = sc.jobs, job = j?.done.filter((d) => JOBS.includes(d)).pop();
    this.cutting = true;
    f.classList.add("on", "mine");
    window.setTimeout(() => { if (job && this.cutting) this.show(this.passedCard(job), performance.now()); }, 380);
    window.setTimeout(() => { try { sc.jobSeat(); } finally { this.cutting = false; this.up = null; $("jobCard").hidden = true; window.setTimeout(() => f.classList.remove("on", "mine"), 250); } }, 1900);
  }
  /** A tap during the set piece, once the thing itself has landed: its tail is skipped. */
  tap(): void { const j = this.sc.jobs; if (j?.id === "watch" && j.tail && !j.skip) j.skip = true; }
  /** Full time: the bill (what each job of his cost them), a grade, and then the evening as it is. */
  bill(then: () => void): void {
    const sc = this.sc, j = sc.jobs, m = sc.s.match;
    if (!j || !m) { then(); return; }
    const n = (k: number, one: string, many: string) => `${["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"][Math.min(k, 11)]} ${k === 1 ? one : many}`;
    const t = j.tally, rows: [string, string][] = [];
    if (j.done.includes("tea")) rows.push(["Your powder", `${t.stamped ? "a punch, a skull" : "a punch"}, a goal`]);
    if (j.done.includes("bomb")) rows.push(["Your ball", t.blown ? n(t.blown, "Portuguese", "Portuguese") : "a hole in the centre circle"]);
    if (j.done.includes("ref")) rows.push([j.refWith ? `Your ${j.refWith}` : "Your fists", "one referee"]);
    if (j.done.includes("arm")) rows.push([`Your ${j.armed ?? "hammer"}`, `${t.killed ? n(t.killed, "dead", "dead") + ", " : ""}${t.fled ? n(t.fled, "running", "running") : "the rest running"}`]);
    const mins = Math.max(1, Math.round((performance.now() - this.startedAt) / 60000));
    const g = Math.min(3, (mins <= 8 ? 0 : mins <= 12 ? 1 : mins <= 17 ? 2 : 3) + this.retries);
    $("jobScore").textContent = `England ${m.score[0]}, ${m.teams[1].name} ${m.score[1]}`;
    $("jobBill").innerHTML = rows.map(([a, c]) => `<li><b>${a}</b><span>${c}</span></li>`).join("");
// (The grade by itself in the corner: with the time and the retries beside it the line ran off the card. Film, 10 Dec.)
    // (A word, not a letter: "a plain grade, not a joke". Critic, 10 Dec.)
    $("jobGrade").textContent = ["Menace", "Nuisance", "Passenger", "Liability"][g];
    $("jobTime").textContent = `${mins} minute${mins === 1 ? "" : "s"}. ${this.retries ? `${this.retries} ${this.retries === 1 ? "job" : "jobs"} tried again.` : "Nothing tried twice."}`;
    document.body.classList.remove("setpiece"); $("jobCap").hidden = true;
    this.billThen = then;
    $("jobEnd").hidden = false;
  }
  /** Back to a checkpoint: the job's card again, and it counts against the grade. */
  again(): void { const s0 = this.startedAt, r = this.retries + 1; this.reset(); this.startedAt = s0; this.retries = r; }
  private billThen: (() => void) | null = null;
  /** The bill's two buttons. */
  choose(what: "on" | "again"): void {
    const sc = this.sc, t = this.billThen;
    $("jobEnd").hidden = true; this.billThen = null;
    if (what === "again") { this.startedAt = 0; this.retries = 0; this.briefed.clear(); sc.jobAgain(); return; }
    t?.();
  }
}
