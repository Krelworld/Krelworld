// The commentary booth in the game (WP6): hands the booth's lines (football/booth.ts) to the sound and to the
// one line of writing at the top of the screen, and decides where they can be heard at all. Commentary is
// heard in the ground and on the pub's telly, nowhere else; outside, a goal is a roar from inside.
import type { World } from "../core/world";
import { Booth, parseBank, type Said } from "../football/booth";
import { areaAt } from "../stadium/layout";
import { HL } from "../football/config";
import { digest } from "../stadium/aftermath";
import type { Clip } from "./audio";
import { guarded } from "./health";
import type { StadiumScene } from "./stadium";
import BANK_JSON from "../../assets/audio/commentary.json";
import DUR_JSON from "../../assets/audio/commentary.dur.json";

const BANK = parseBank(BANK_JSON as unknown as { lines: Record<string, string[]>; tags: Record<string, string> });
const DUR = DUR_JSON as Record<string, number>;
const KEEP = "kd-booth";
const now = () => performance.now() / 1000;

export class BoothView {
  booth: Booth;
  private off: () => void;
  constructor(private sc: StadiumScene, private w: World) {
    let recent: string[] = [];
    try { recent = JSON.parse(localStorage.getItem(KEEP) ?? "[]"); } catch { /* none kept */ }
    this.booth = new Booth(BANK, DUR, {
      say: (u) => this.say(u),
      cut: () => { sc.audio.hush(0.15); sc.clearLine("Commentary"); }, // (a 150 ms fade, research 6 Dec)
      prepare: (clips) => { if (this.where() !== "out") sc.audio.prepare(clips); },
      ready: (clip) => this.where() === "out" || sc.audio.has(clip),
    }, { seed: `booth:${Date.now()}`, recent: Array.isArray(recent) ? recent : [] });
    // (The story's scenes show what Grozz caused, not the stretcher: "He's carried off past the dugout. His manager
    // doesn't look up." was said over a man still lying in the centre circle, and its reply over empty grass.
    // Critic, 10 Dec, round two.)
    this.off = w.bus.on(guarded("booth", (e) => { if (e.type === "fb_injury" && w.state.stadium?.jobs?.id === "watch") return; this.booth.hear(e, w, now()); }));
  }
  stop(): void { this.off(); this.booth.hush(); }
  /** What has happened around the ground, as the booth's report keys (the same facts as the evening news). */
  private news = (): string[] => { try { return digest(this.w).facts.map((f) => `news_${f}`); } catch { return []; } };
  /** Once a frame. */
  frame(): void {
    const m = this.w.state.match;
    const b = m?.ball, danger = !!m && !!b && m.phase === "live" && Math.abs(b.x) > HL - 18 && Math.abs(b.y) < 20;
    // (In the story the caption carries the score once it is up: "The visitors lead one-nil." sat under "YOUR POWDER".
    // Critic, 10 Dec, round two. A tag that matches nothing is dropped by the booth.)
    const jb = this.w.state.stadium?.jobs;
    this.booth.scoreTag = m ? (jb && jb.id === "watch" && jb.cap ? "-" : `sc_${m.score[0]}_${m.score[1]}`) : "";
    this.booth.brisk = this.w.state.stadium?.jobs?.id === "watch";
    this.booth.tick(now(), !!m && m.phase === "live" && !this.w.state.stadium?.ending, this.news, danger);
  }
  /** A line of the booth's own asking (after the whistle: the pitch full of supporters, and what follows). */
  /** A word from the co-commentator over what's on screen (an action replay), if the booth is free soon enough. */
  aside(key: string, ttl?: number): void { this.booth.aside(key, now(), ttl); }
  cue(key: string, onlyIfQuiet = false): void { if (!onlyIfQuiet || !this.booth.busy) this.booth.cue({ key, rank: 5 }, now()); }

  private where(): "in" | "pub" | "radio" | "out" {
    const pc = this.sc.pc;
    if (!pc) return "out";
    const ar = areaAt(pc.x, pc.y), st = this.w.state.stadium;
    // Brought in off the pitch with nothing on (stadium/naked.ts): for twelve seconds the cabin's radio has the match
    // on, and what it has to say is about him. (Otherwise the commentators' verdict on it was said to nobody: he is
    // in the cabin the moment he is caught.)
    // (While the tackle is still being shown he is, to look at, on the pitch: it is the commentary, not a radio.)
    if (ar.id === "cabin" && st?.custody && this.w.state.tick - (st.flags.streakCaughtAt ?? -1e9) < 60 * 12) return this.sc.finale.playing ? "in" : "radio";
    return ar.id === "pub" ? "pub" : !ar.outside ? "in" : "out";
  }
  private say(u: Said): void {
    // (The story of jobs: on a job the match is waiting for him, and nobody talks over the job. Watching, they do.)
    { const jb = this.sc.jobs; if (jb && jb.id !== "watch" && jb.id !== "over") return; }
    const at = this.where();
    (globalThis as any).__qa?.events?.push({ type: "commentary", t: this.w.state.tick, who: u.who, key: u.key, rank: u.rank, text: u.text, heard: at, ms: Math.round(performance.now()), dur: u.dur });
    if (u.first) try { localStorage.setItem(KEEP, JSON.stringify(this.booth.recent)); } catch { /* storage may be blocked */ }
    if (at === "out") {
      if (u.first && /^(goal_|og_|pen_in_)/.test(u.key)) this.sc.say("A roar from inside the ground.", "Outside", true);
      return;
    }
    // What is said is also written, once, where the one passing line goes (a phone is often on silent).
    // (Who is speaking, by name, in the ground: on a phone on silent it read as one voice. Critic, 6 Dec.)
    const who = at === "in" ? (u.who === "A" ? "Gavin" : u.who === "B" ? "Ken" : undefined) : undefined;
    this.sc.say(u.text, at === "pub" ? "Pub telly" : at === "radio" ? "Cabin radio" : "Commentary", u.rank >= 4, true, u.dur * 1000 + 700, u.key, who);
    this.sc.audio.commentary(u.clip as Clip, at === "pub" ? 0.75 : at === "radio" ? 0.6 : 1, at === "pub" ? 0.3 : at === "radio" ? 0.5 : 0);
  }
}
