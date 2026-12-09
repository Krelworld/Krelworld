// The story of jobs on the screen (stadium/jobs.ts; owner, 9 Dec, Model B). One line and one marker while he is on a
// job; a card when a job is given and when it is done, one at a time and never over a cut-away; then, in the ground,
// the cut to a seat and the match with black bars, one caption and one subtitle. Nothing here runs in Free Roam.
import type { StadiumScene } from "./stadium";
import { JOB_LINE, type JobId } from "../stadium/jobs";

const $ = (id: string) => document.getElementById(id)!;
interface Card { cls: string; who: string; text: string; ms: number; then?: () => void }

export class JobsView {
  constructor(private sc: StadiumScene) {}
  /** The job the screen last knew about (a new one, or a day gone back to a checkpoint, shows its card again). */
  private seen: JobId | "" = "";
  private queue: Card[] = [];
  private up: { until: number; then?: () => void } | null = null;
  private ended = false;
  /** Job two's payoff: bars and one caption at the gate he has just got through, before the card and the cut to his seat. */
  private payoff = 0;
  /** That moment is on (the bars are down for it). */
  get paying(): boolean { return this.payoff > 0; }
  /** A card is up or waiting: the strip keeps quiet (one piece of writing). */
  get busy(): boolean { return !!this.up || this.queue.length > 0; }
  reset(): void {
    this.seen = ""; this.queue = []; this.up = null; this.ended = false; this.payoff = 0;
    $("jobCard").hidden = true; $("jobEnd").hidden = true; $("jobCap").hidden = true;
    document.body.classList.remove("jobs", "jobwatch", "jobrest", "setpiece");
  }
  /** Every frame, from the HUD. */
  step(now: number): void {
    const sc = this.sc, j = sc.jobs, b = document.body.classList;
    b.toggle("jobs", !!j); b.toggle("jobwatch", !!j && (j.id === "watch" || j.id === "end")); b.toggle("jobrest", j?.id === "rest");
    if (!j) { if (this.seen) this.reset(); return; }
    // Watching the rest of it from his seat, quietly; up out of the seat, or the whistle gone, and the day is Free Roam's.
    if (j.id === "rest") {
      const pc = sc.pc, m = sc.s.match;
      if (!pc || !pc.seated || !m || m.phase === "finished" || sc.s.stadium!.ending) { delete sc.s.stadium!.jobs; this.reset(); sc.planAt = 0; }
      return;
    }
    if (j.id !== this.seen) {
      const was = this.seen; this.seen = j.id;
      if (was && j.done.includes(was) && JOB_LINE[was]) this.queue.push({ cls: "done", who: "Job done", text: JOB_LINE[was], ms: 1900 });
      if (JOB_LINE[j.id]) this.queue.push({ cls: "", who: "Kev", text: JOB_LINE[j.id], ms: was ? 3200 : 3800 });
      // In: the walk to a seat is not a job. A cut, and he is sat down with the whistle coming.
      // In: the moment at the gate first (whose money it was), then "done", then a cut and he is sat with the whistle coming.
      if (j.id === "watch") {
        this.queue.length = 0;
        this.payoff = now + 4600;
        const cap = $("jobCap"); cap.textContent = j.robbed ? "His sixty quid. Your seat." : "You're in."; cap.hidden = false;
        this.queue.push({ cls: "done", who: "Job done", text: JOB_LINE.in, ms: 1900, then: () => this.seat() });
      }
      if (j.id === "end") this.end();
    }
    // The set piece: bars from the first blow of it to the end card.
    if (this.payoff && now >= this.payoff) { this.payoff = 0; $("jobCap").hidden = true; }
    b.toggle("setpiece", j.id === "watch" && (sc.jobSetPiece || this.payoff > 0));
    const el = $("jobCard");
    if (this.up && now >= this.up.until) { const t = this.up.then; this.up = null; el.hidden = true; t?.(); }
    // (Not over a cut-away, a sheet, the cabin, or before the top of the screen is in.)
    if (!this.up && !this.payoff && this.queue.length && sc.started && now > sc.hudUpAt + 300 && !sc.sceneOn && !sc.cine && !sc.sheetKind && !sc.s.stadium!.custody && !sc.skipping) {
      const c = this.queue.shift()!;
      el.className = c.cls; el.querySelector("small")!.textContent = c.who; el.querySelector("b")!.textContent = c.text; el.hidden = false;
      this.up = { until: now + c.ms, then: c.then };
    }
  }
  private seat(): void {
    const sc = this.sc, f = $("fade");
    f.classList.add("on", "mine");
    window.setTimeout(() => { try { sc.jobSeat(); } finally { window.setTimeout(() => f.classList.remove("on", "mine"), 250); } }, 420);
  }
  /** A tap during the set piece, once the stamp has landed: its tail is skipped. */
  tap(): void { const j = this.sc.jobs; if (j?.id === "watch" && j.stampAt && this.sc.s.tick > j.stampAt + 90) this.end(); }
  /** As far as the story is written: say so, and offer the rest of the match as it was. */
  end(): void {
    if (this.ended) return;
    this.ended = true;
    const sc = this.sc;
    document.body.classList.remove("setpiece");
    sc.setSpeed(0);
    $("jobEnd").hidden = false;
  }
  /** The end card's two buttons. */
  choose(what: "free" | "again"): void {
    const sc = this.sc;
    $("jobEnd").hidden = true;
    if (what === "again") { sc.jobAgain(); return; }
    // The match he set up plays on, and he watches it as he has been: score, clock, the speed, and a way out of his seat.
    // (Not the whole of Free Roam's screen at once, with a phone call on top of it: critic, 9 Dec. That is his when he gets up.)
    sc.s.stadium!.jobs!.id = "rest";
    this.seen = "rest"; this.queue = []; this.up = null; this.ended = false;
    $("jobCard").hidden = true; document.body.classList.remove("setpiece");
    sc.planAt = 0; sc.setSpeed(1);
  }
}
