// Footage of what he did, for the news after the match (owner, 3 Dec: "is it possible, in the news report after
// the match, for the show to play some highlights of the match chaos that you specifically did? … don't do it if
// it's too much"). Not a recording of the game: a few small stills off the screen as it was drawn, about seven a
// second for two and a half seconds after something he caused, kept as small JPEGs (each about 5 KB). At most five
// clips, one per thing the news can read out, so the day's footage is well under a megabyte and nothing is
// decoded until the bulletin plays it. If the browser won't hand over a frame, there is simply no footage.

export interface Clip { facts: string[]; tick: number; frames: (Blob | null)[] }

const W = 240, H = 180, FRAMES = 17, EVERY = 140, MAX = 5;

export class Highlights {
  clips: Clip[] = [];
  private cur: { clip: Clip; next: number; under: boolean } | null = null;
  private cv: HTMLCanvasElement | null = null;
  private cx: CanvasRenderingContext2D | null = null;
  /** Off for good after a fault (a tainted canvas, no 2D context): the day goes on without footage. */
  private off = false;

  /** Something he caused, that the news can read out as one of `facts`. Starts a clip unless one is running, there
   *  is already one for it, or there are enough. */
  want(facts: string[], tick: number, delay = 200): void {
    if (this.off || this.cur || this.clips.length >= MAX || this.clips.some((c) => c.facts.some((f) => facts.includes(f)))) return;
    const clip: Clip = { facts, tick, frames: [] };
    this.clips.push(clip);
    this.cur = { clip, next: performance.now() + delay, under: false };
  }
  /** Is a frame wanted now? */
  due(): boolean { return !!this.cur && performance.now() >= this.cur.next; }
  private ctx(): CanvasRenderingContext2D | null {
    if (!this.cv) { this.cv = document.createElement("canvas"); this.cv.width = W; this.cv.height = H; this.cx = this.cv.getContext("2d", { alpha: false }); }
    return this.cx;
  }
  /** The middle of the screen, 4:3, from a canvas that has just been drawn (a phone held upright: the whole width
   *  and the band round the middle, where the camera keeps what it is on). */
  private lay(c: CanvasRenderingContext2D, src: HTMLCanvasElement): void {
    const sw = src.width, sh = Math.min(src.height, Math.round((sw * H) / W)), sy = Math.max(0, Math.round((src.height - sh) / 2));
    c.drawImage(src, 0, sy, sw, sh, 0, 0, W, H);
  }
  /** The 3D world, straight after it is drawn (before the page shows it, while it can still be read). */
  under(src: HTMLCanvasElement): void {
    const cur = this.cur, c = this.ctx();
    if (!cur || !c || !this.due()) return;
    try { c.fillStyle = "#000"; c.fillRect(0, 0, W, H); this.lay(c, src); cur.under = true; } catch { this.off = true; this.cur = null; }
  }
  /** What is drawn over it (people's words, blood in 2D), after that is drawn; the frame is then kept. */
  over(src: HTMLCanvasElement, has3d: boolean): void {
    const cur = this.cur, c = this.ctx();
    if (!cur || !c || !this.due()) return;
    // (With the 3D world on, a frame needs its 3D half from this same frame.)
    if (has3d && !cur.under) return;
    try {
      if (!has3d) { c.fillStyle = "#000"; c.fillRect(0, 0, W, H); }
      this.lay(c, src);
      const i = cur.clip.frames.length;
      cur.clip.frames.push(null);
      this.cv!.toBlob((b) => { cur.clip.frames[i] = b; }, "image/jpeg", 0.62);
    } catch { this.off = true; this.cur = null; return; }
    cur.under = false;
    cur.next = performance.now() + EVERY;
    if (cur.clip.frames.length >= FRAMES) this.cur = null;
  }
  /** The frames for a fact the news is reading, if there is footage of it. */
  forFact(f: string): Blob[] | null {
    const c = this.clips.find((x) => x.facts.includes(f));
    const fr = c?.frames.filter((b): b is Blob => !!b) ?? [];
    return fr.length >= 6 ? fr : null;
  }
  /** Back to a checkpoint: what happened after it never did. */
  dropAfter(tick: number): void {
    this.clips = this.clips.filter((c) => c.tick <= tick);
    if (this.cur && this.cur.clip.tick > tick) this.cur = null;
  }
  reset(): void { this.clips = []; this.cur = null; }
}
