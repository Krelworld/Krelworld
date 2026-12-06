import { DT } from "./types";

/** Turns uneven frame times into fixed simulation steps. timeScale gives fast-forward. */
export class Stepper {
  private acc = 0;
  timeScale = 1;
  /** How far into the next step the time is (0-1): for drawing between the last two. */
  get alpha(): number { return Math.min(1, Math.max(0, this.acc / DT)); }
  /** Returns how many steps were run. */
  /** budgetMs: stop stepping once a frame has spent this long on it and drop the rest of the debt, so a slow phone runs the
   *  game a little slower instead of falling further behind each frame (the kick-off stutter: three times speed while you
   *  sit, a step dearer than a frame could hold, and every frame owing more than the last). */
  advance(realSeconds: number, step: () => void, maxSteps = 240, budgetMs = Infinity, now: () => number = () => performance.now()): number {
    this.acc += Math.min(realSeconds, 0.25) * this.timeScale;
    let n = 0;
    const t0 = budgetMs < Infinity ? now() : 0;
    while (this.acc >= DT && n < maxSteps) {
      step(); this.acc -= DT; n++;
      if (budgetMs < Infinity && now() - t0 > budgetMs) { this.acc = Math.min(this.acc, DT); break; }
    }
    if (n === maxSteps) this.acc = 0;
    return n;
  }
}
