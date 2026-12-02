// After the final whistle, when England have won and Grozz is in the ground (WP6; bible, section 12).
//
//  1. Victory: the supporters come over the barriers and onto the pitch, flags, confetti, the chant, and
//     Grozz in the middle of it punching the air. A few seconds to enjoy.
//  2. It turns. Grozz puts a glass into the face of the man next to him, for no reason, and goes back to
//     singing. Across the pitch, dozens of them are kicking Lenny the Lion. No cause, only effect. The
//     commentators treat it as routine, and then the paper comes up.
//
// The day has ended by now and the sim has stopped, so this is told with the same "puppets" as the
// captures and deaths (finale.ts): for as long as it lasts the people in it are drawn where and how the
// film says, in the game's own sprites, blood, shake and sound. Timed by the frame clock with a hard stop;
// a tap after the first few seconds goes straight to the paper.
import type Phaser from "phaser";
import { appearance } from "../core/identity";
import type { Actor } from "../core/types";
import { HL, HW } from "../football/config";
import { VENUE } from "../stadium/layout";
import type { Clip } from "./audio";
import type { Puppet } from "./finale";
import type { StadiumScene } from "./stadium";

// The glass is on the clock. What follows waits for the commentators: the cut to the lion comes when they have
// finished with the glass, and the paper when they have handed back to the studio (each with a limit).
const T = { glass: 4500, lennyHeld: 9000, endHeld: 17000, stop: 40000 };
const hash = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
interface Fan { id: string; from: { x: number; y: number }; home: { x: number; y: number }; go: number; ring?: { x: number; y: number } }

export class Afterparty {
  constructor(private sc: StadiumScene) {}
  done = true;
  /** For looking at it: hold the film at this many milliseconds in (a test session's camera). */
  freeze: number | undefined;
  private act: { t0: number; c: { x: number; y: number }; l: { x: number; y: number } | null; lenny: string | null; pcIsLenny: boolean; fans: Fan[]; victim: string | null; from: { x: number; y: number }; done: Set<string>; lennyAt?: number; endCued?: number; endAt?: number; cutAt: number; skip: () => void } | null = null;
  get on(): boolean { return !!this.act; }
  /** From the film's first frame until the next day: nobody's speech bubble over it, or in the paper's photograph. */
  quiet = false;

  /** England are through: is there a film to show? Starts it if so; if not, the paper may come at once. */
  begin(): void {
    const sc = this.sc, s = sc.s, st = s.stadium!, pc = sc.pc;
    this.done = true;
    if (!pc || pc.dead || pc.hiddenIn || pc.heldBy || st.custody || st.detainedUntil || !VENUE.inside(pc.x, pc.y)) return;
    const c = { x: Math.max(-HL + 14, Math.min(HL - 14, pc.x)), y: Math.max(-6, Math.min(6, pc.y * 0.3)) };
    const up = (a: Actor) => !a.dead && !a.hiddenIn && !a.heldBy && a.downUntil <= s.tick && !a.roof && a.id !== pc.id;
    const crowd = Object.values(s.actors).filter((a) => a.npc?.job === "fan" && up(a))
      .sort((p, q) => Math.hypot(p.x - c.x, p.y - c.y) - Math.hypot(q.x - c.x, q.y - c.y)).slice(0, 34);
    if (crowd.length < 6) return;
    const side = pc.y >= 0 ? 1 : -1;
    const mascot = Object.values(s.actors).find((a) => a.npc?.job === "mascot" && !a.hiddenIn && appearance(s, a).role === "mascot");
    const pcIsLenny = appearance(s, pc).role === "mascot";
    const l = pcIsLenny ? c : mascot ? { x: c.x + (c.x > 0 ? -7.5 : 7.5), y: c.y - 1.2 } : null;
    const fans: Fan[] = crowd.map((a, i) => {
      // The first is the man beside him. The rest are scattered round, further out as they go.
      const ang = i * 2.399, r = 1.7 + Math.sqrt(i) * 1.3;
      const home = i === 0 ? { x: c.x + 0.95, y: c.y + 0.1 } : { x: c.x + Math.cos(ang) * r * 1.25, y: c.y + Math.sin(ang) * r * 0.8 };
      const sd = hash(i, 1) < 0.75 ? side : -side;
      // (Nobody stands between the camera and the lion: he has to be seen waving.)
      if (l && Math.abs(home.x - l.x) < 2.4 && home.y > l.y - 0.4 && home.y < l.y + 5) home.x = l.x + (home.x >= l.x ? 2.6 : -2.6) + (hash(i, 7) - 0.5);
      return { id: a.id, home, from: { x: home.x + (hash(i, 2) - 0.5) * 8, y: sd * (HW + 2 + hash(i, 3) * 3) }, go: 100 + i * 60 };
    });
    // Whoever is going to be kicked gets most of them round him.
    if (l) { const ring = fans.slice(pcIsLenny ? 1 : 5); ring.forEach((f, j) => { const a = Math.PI * 0.97 + (j / Math.max(1, ring.length - 1)) * Math.PI * 1.06, r = 1.3 + (j % 4) * 0.5; f.ring = { x: l.x + Math.cos(a) * r * 1.15, y: l.y + Math.sin(a) * r * 0.75 }; }); }
    const skip = () => { const a = this.act; if (a && performance.now() - a.t0 > 2500 && this.freeze === undefined && a.endAt === undefined) { a.endAt = performance.now() - a.t0 + 450; sc.boothView?.booth.hush(); } };
    this.act = { t0: performance.now(), c, l, lenny: pcIsLenny ? pc.id : mascot?.id ?? null, pcIsLenny, fans, victim: fans[0]?.id ?? null, from: { x: c.x - 3, y: side * (HW + 2) }, done: new Set(), cutAt: 0, skip };
    this.done = false; this.quiet = true;
    document.body.classList.add("after");
    document.addEventListener("pointerdown", skip, true);
    if (sc.speed !== 1) sc.setSpeed(1);
    sc.closeRing(); if (sc.sheetKind) sc.closeSheet();
    sc.walkTo = null; sc.pursue = null;
    sc.roomSnap = true;
    this.step();
  }

  /** Once per frame, before the drawing. */
  step(): void {
    const a = this.act, sc = this.sc;
    if (!a) return;
    const pc = sc.pc, t = this.freeze ?? performance.now() - a.t0;
    if (!pc || !sc.s.stadium!.ending || t > T.stop) { this.finish(); return; }
    // The beats that wait for the words (held still for a test's camera, they are where they would usually fall).
    const booth = sc.boothView?.booth, held = this.freeze !== undefined;
    if (a.l) {
      if (held) a.lennyAt = T.lennyHeld;
      else if (a.lennyAt === undefined && t >= T.glass + 3600 && (!booth?.busy || t >= T.glass + 9500)) a.lennyAt = t;
    }
    const sinceTurn = a.l ? (a.lennyAt === undefined ? -1 : t - a.lennyAt - 3800) : t - T.glass - 3600;
    if (!held && a.endCued === undefined && sinceTurn >= 0 && (!booth?.busy || sinceTurn > 7000)) { a.endCued = t; sc.boothView?.cue("riot_end"); }
    // (The dark comes down as they hand back to the studio; the paper when they have said good night.)
    if (a.endCued !== undefined && t >= a.endCued + 700) document.getElementById("fade")?.classList.add("on", "mine");
    if (!held && a.endAt === undefined && a.endCued !== undefined && t >= a.endCued + 3000 && (!booth?.busy || t >= a.endCued + 9000)) a.endAt = t + 100;
    if (held) a.endAt = a.l ? T.endHeld : T.glass + 6000;
    const tl = a.lennyAt ?? Infinity, te = a.endAt ?? Infinity;
    const P = sc.finale.puppets, s = sc.s;
    const once = (name: string, at: number, f: () => void) => { if (t >= at && !a.done.has(name)) { a.done.add(name); try { f(); } catch { /* an effect is never worth a stuck ending */ } } };
    const play = (c: string, v: number) => sc.audio.play(c as Clip, v);
    const ease = (k: number) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
    const turned = t >= tl && !!a.l;
    // The camera: the pitch filling up; then close on him; then the lion.
    const focus = turned && !a.pcIsLenny ? a.l! : a.c, zoomAdd = t >= T.glass && t < tl ? 1 : turned ? 0 : -2;
    const shot = turned && !a.pcIsLenny ? 2 : t >= T.glass ? 1 : 0;
    if (shot !== a.cutAt) { a.cutAt = shot; sc.roomSnap = true; }
    sc.startCine(held ? 1e5 : Math.min(5000, te - t + 400), { focus, zoomAdd, caption: "" });
    if (sc.roomSnap) sc.setZoom();

    // The supporters: over the barriers at a run, then where they stand, arms up.
    a.fans.forEach((f, i) => {
      const k = ease((t - f.go) / (700 + Math.hypot(f.home.x - f.from.x, f.home.y - f.from.y) * 100));
      let x = f.from.x + (f.home.x - f.from.x) * k, y = f.from.y + (f.home.y - f.from.y) * k;
      let pose: Puppet["pose"] = k < 1 ? "run" : "cheer", facing = k < 1 ? Math.atan2(f.home.y - f.from.y, f.home.x - f.from.x) : Math.PI / 2 + (hash(i, 5) - 0.5) * 1.6, kk = hash(i, 6);
      if (f.ring && a.l && t >= tl + 700) {
        // No cause, only effect: they go for the lion.
        const k2 = ease((t - tl - 700 - (i % 6) * 70) / 1100);
        x = f.home.x + (f.ring.x - f.home.x) * k2; y = f.home.y + (f.ring.y - f.home.y) * k2;
        facing = Math.atan2(a.l.y - y, a.l.x - x);
        pose = k2 < 1 ? "run" : i % 2 ? "kick" : "punch"; kk = ((t + i * 137) % 520) / 520;
      }
      if (f.id === a.victim && t >= T.glass + 700) {
        const d = t - T.glass - 700;
        pose = d < 260 ? "hit" : d < 700 ? "fall" : "lying"; kk = d < 260 ? d / 260 : Math.min(1, (d - 260) / 440); facing = Math.PI;
        x = f.home.x + Math.min(0.35, d / 1500); y = f.home.y;
      }
      P.set(f.id, { x, y, facing, pose, k: kk });
    });
    // Grozz: onto the pitch with the rest, and both fists in the air.
    const kG = ease(t / 2200);
    let g: Puppet = { x: a.from.x + (a.c.x - a.from.x) * kG, y: a.from.y + (a.c.y - a.from.y) * kG, facing: kG < 1 ? Math.atan2(a.c.y - a.from.y, a.c.x - a.from.x) : Math.PI / 2, pose: kG < 1 ? "run" : "cheer", k: 0 };
    if (t >= T.glass + 350 && t < T.glass + 1250) g = { x: a.c.x, y: a.c.y, facing: 0, pose: "punch", k: Math.min(0.99, (t - T.glass - 350) / 520) };
    if (a.pcIsLenny && t >= tl + 1900) { const d = t - tl - 1900; g = { x: a.c.x, y: a.c.y, facing: Math.PI / 2, pose: d < 450 ? "fall" : "lying", k: Math.min(1, d / 450) }; }
    P.set(pc.id, g);
    // Lenny: waving at everybody, until they arrive.
    if (a.lenny && a.l && !a.pcIsLenny) {
      const la = s.actors[a.lenny], d = t - tl - 1900;
      if (la) P.set(la.id, la.dead ? { ...a.l, facing: Math.PI / 2, pose: "lying", k: 1 } : d < 0 ? { ...a.l, facing: Math.PI / 2, pose: "cheer", k: 0.3 } : { ...a.l, facing: Math.PI / 2, pose: d < 450 ? "fall" : "lying", k: Math.min(1, d / 450) });
    }

    // Sound, the commentators, and the blood.
    once("roar", 0, () => { play("goal_roar", 0.9); sc.buzz(40); });
    once("chant", 700, () => play("chant_eng", 0.9));
    once("clap", 2600, () => play("chant_clap", 0.8));
    once("glass", T.glass + 700, () => {
      const v = a.fans[0];
      play("glass_smash", 1); play("hit2", 0.8);
      // (For the evening news: it happened.)
      sc.s.stadium!.flags.riotGlass = 1;
      if (v) { sc.spray(v.home.x, v.home.y, 1.55, 1, 0.1, 26, 1.5); sc.pools.push({ x: v.home.x + 0.4, y: v.home.y + 0.12, r: 0.1, max: 1.3, grow: 0.5 }); }
      sc.cameras.main.shake(220, 0.009); sc.buzz([40, 30, 60]); sc.hitStopUntil = performance.now() + 110;
    });
    once("down", T.glass + 1350, () => play("bodyfall", 0.8));
    once("say2", T.glass + 700, () => sc.boothView?.cue("riot_glass"));
    once("chant2", T.glass + 1700, () => play("chant_eng", 0.8));
    if (a.l && tl < Infinity) {
      const l = a.l;
      once("say3", tl + 1500, () => sc.boothView?.cue("riot_lenny"));
      once("first", tl + 1900, () => { sc.s.stadium!.flags.riotLion = 1; play("haymaker", 0.9); play("bodyfall", 0.8); sc.cameras.main.shake(200, 0.007); sc.pools.push({ x: l.x, y: l.y + 0.1, r: 0.15, max: 2.4, grow: 0.35 }); });
      for (let n = 0; n < 60; n++) once(`boot${n}`, tl + 2300 + n * 265, () => {
        const an = hash(n, 9) * Math.PI * 2;
        play(["hit1", "hit2", "hit3", "weaponhit"][n % 4], 0.55); sc.spray(l.x, l.y, 0.35, Math.cos(an), Math.sin(an), 7, 1.1);
        if (n % 5 === 4) { sc.gibs(l.x, l.y, 3); sc.cameras.main.shake(120, 0.004); }
      });
    }
    if (te < Infinity) once("fade", te - 450, () => document.getElementById("fade")?.classList.add("on", "mine"));
    if (t >= te) this.finish();
  }

  /** Confetti, standing in the world. `u` is a thirty-second of a metre on screen. */
  paint(g: Phaser.GameObjects.Graphics, at: ((x: number, y: number, bias?: number) => unknown) | null, sx: (x: number, y: number) => number, sy: (x: number, y: number, z?: number) => number, u: number): void {
    const a = this.act;
    if (!a) return;
    const t = (this.freeze ?? performance.now() - a.t0) / 1000, COL = [0xffffff, 0xd7263d, 0xf4f4f4, 0x24459c, 0xd7263d];
    const mid = a.l && !a.pcIsLenny ? { x: (a.c.x + a.l.x) / 2, y: a.c.y } : a.c;
    at?.(mid.x, mid.y + 9, 0.2);
    // The glass: in his fist from the moment he turns, until it is in the man's face.
    const tg = t * 1000 - T.glass;
    if (tg > 2300 - T.glass && tg < 700) {
      // (Up in his fist while he sings; down and across as he turns.)
      const k = Math.max(0, Math.min(1, (tg - 350) / 350)), up = Math.max(0, Math.min(1, -tg / 400)), gx = a.c.x + 0.34 + k * 0.42 + up * 0.08, gy = a.c.y + 0.06, gz = 1.3 + up * 0.5 + 0.25 * Math.sin(Math.min(1, Math.max(0, (tg + 300) / 650)) * Math.PI) * (1 - up);
      const x = sx(gx, gy), y = sy(gx, gy, gz);
      at?.(gx, gy, 0.3);
      g.fillStyle(0x1a1208, 1).fillRect(x - 2.6 * u, y - 4.6 * u, 5.2 * u, 8.2 * u);
      g.fillStyle(0xd9a441, 1).fillRect(x - 1.9 * u, y - 2.6 * u, 3.8 * u, 5.5 * u).fillStyle(0xf6f1df, 1).fillRect(x - 1.9 * u, y - 3.9 * u, 3.8 * u, 1.5 * u);
      at?.(mid.x, mid.y + 9, 0.2);
    }
    for (let i = 0; i < 110; i++) {
      const per = 2.6 + hash(i, 1) * 1.8, ph = (t / per + hash(i, 2)) % 1;
      if (t / per + hash(i, 2) < 1 && ph < hash(i, 2)) continue;
      const x = mid.x + (hash(i, 3) - 0.5) * 30 + Math.sin(t * 2.2 + i) * 0.35, y = mid.y + (hash(i, 4) - 0.5) * 15, z = 7.5 * (1 - ph);
      const w = (2.4 + hash(i, 5) * 1.6) * u, h = w * (0.35 + 0.65 * Math.abs(Math.sin(t * 5 + i * 1.7)));
      g.fillStyle(COL[i % COL.length], 0.95).fillRect(sx(x, y) - w / 2, sy(x, y, z) - h / 2, w, h);
    }
  }

  /** A test session's way to the paper. */
  finishNow(): void { this.freeze = undefined; if (this.act) { this.act.t0 = performance.now() - 30000; this.act.endAt = 30000; } }
  private finish(): void {
    const a = this.act, sc = this.sc;
    if (!a) return;
    this.act = null; this.done = true;
    document.removeEventListener("pointerdown", a.skip, true);
    sc.cine = null; document.body.classList.remove("cine");
    // (The last picture stays under the paper; the dark lifts once the paper is up.)
    const f = document.getElementById("fade");
    if (f) { f.classList.add("on", "mine"); setTimeout(() => f.classList.remove("on", "mine"), 500); }
  }
  /** A new day, a checkpoint: nothing of it left. */
  reset(): void { if (this.act) { document.removeEventListener("pointerdown", this.act.skip, true); this.act = null; this.sc.cine = null; document.body.classList.remove("cine"); } this.done = true; this.quiet = false; this.freeze = undefined; document.body.classList.remove("after"); }
}
