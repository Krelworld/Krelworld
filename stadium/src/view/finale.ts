// Caught and killed, shown (WP3). The owner's rule: capture and death happen on screen, in a short
// animation (grabbed, cuffed, dragged, splattered); the newspaper is the punchline afterwards, never a
// substitute for the event; no flicker.
//
// Two kinds of moment:
//  - A grab that doesn't end the day (warned, thrown out, held in the cabin). The sim settles it in one tick
//    behind a fade; here the fade waits a second while the hand lands on his collar where he stood.
//    (A streaker on the pitch is not taken by the collar: the steward comes in from behind and brings him down,
//    a rugby tackle, and lies on him. "tackle": the same moment, longer.)
//  - An ending (arrested, shot, off the roof, through the wall in a coach). The sim has stopped; three seconds
//    of what happened to him, then the dip to black, then the paper.
//
// How: "puppets". For as long as a moment lasts, the people in it are drawn where and how the moment says,
// not where the sim has them: `staged()` lends each one's place to the drawing of a frame and takes it back
// (the sim is never stepped in between, and nothing here is saved), and the scene's placeSprite() asks
// `pose()` for the picture. Everything is in the game's own sprites (recoil, bent over, the fall, lying) and
// its own blood, shake and sound. Timed by the frame clock, with a hard stop, so it can never strand the day.
import type Phaser from "phaser";
import type { Actor } from "../core/types";
import { dirIndex, feetOf, cellOf } from "./sprites";
import type { StadiumScene } from "./stadium";
import type { Clip } from "./audio";

type Pose = "strip" | "stand" | "walk" | "hit" | "bent" | "fall" | "lying" | "run" | "cheer" | "punch" | "kick";
export interface Puppet { x: number; y: number; facing: number; pose: Pose; k: number; lift?: number; /** Lying, with the head stamped off (the lion, after the match). */ headless?: boolean }
type Kind = "grab" | "tackle" | "arrested" | "shot" | "fell" | "hospital" | "beaten";
const DUR: Record<Kind, number> = { grab: 1500, tackle: 2500, arrested: 2900, shot: 3000, fell: 2900, hospital: 2300, beaten: 3600 };
/** A catch that does not end the day: it ends in a dip to black, and the day goes on from wherever he was put. */
const held = (k: Kind) => k === "grab" || k === "tackle";
const SHOUTS = ["IT WAS LIKE THAT WHEN I GOT HERE!", "I'VE GOT RIGHTS! I THINK!", "TELL SHEZ I'LL BE LATE!", "ENG-ER-LAND! ENG-ER-LAND!", "I KNOW PEOPLE! NOT GOOD ONES!"];

export class Finale {
  constructor(private sc: StadiumScene) {}
  puppets = new Map<string, Puppet>();
  /** Is a moment (a grab, an arrest, a shooting) playing? */
  get playing(): boolean { return !!this.act; }
  private act: { kind: Kind; t0: number; dur: number; pc0: { x: number; y: number; facing: number }; g?: { id: string; x0: number; y0: number; ax: number; ay: number }; away: { x: number; y: number }; focus: { x: number; y: number }; done: Set<string>; from?: { x: number; y: number } } | null = null;
  /** Who last got a hand on him (or shot at him), for the ending that follows. */
  private last: { id: string; at: number } | null = null;
  private endKind: string | null = null;
  /** For looking at it (a scripted browser draws too slowly to catch three seconds in the act): hold the moment at
   *  this many milliseconds in. Set from a test session only; undefined in play. */
  freeze: number | undefined;
  private endDone = false;

  get on(): boolean { return !!this.act; }
  /** A passer-by standing between the camera and the moment is left out of the picture while it lasts. */
  hides(a: Actor): boolean {
    const m = this.act;
    if (!m || this.puppets.has(a.id) || a.dead || a.downUntil > this.sc.s.tick) return false;
    const pc = this.puppets.get(this.sc.s.stadium!.pc), fx = pc?.x ?? m.focus.x, fy = pc?.y ?? m.focus.y;
    return a.y > fy - 0.25 && a.y < fy + 3.2 && Math.abs(a.x - fx) < 1.5;
  }

  /** Lend the puppets' places to one frame's drawing. */
  staged(draw: () => void): void {
    if (!this.puppets.size) { draw(); return; }
    // (A puppet is never drawn sat down, whatever he was doing when the film began.)
    const s = this.sc.s, saved: [Actor, number, number, number, Actor["seated"]][] = [];
    for (const [id, p] of this.puppets) { const a = s.actors[id]; if (!a) continue; saved.push([a, a.x, a.y, a.facing, a.seated]); a.x = p.x; a.y = p.y; a.facing = p.facing; a.seated = false; }
    try { draw(); } finally { for (const [a, x, y, f, sat] of saved) { a.x = x; a.y = y; a.facing = f; a.seated = sat; } }
  }

  /** The picture for a puppet (called by placeSprite once it has sized and placed the sprite). */
  pose(sp: Phaser.GameObjects.Sprite, p: Puppet, key: string, base: string, x: number, y: number): void {
    const sc = this.sc, has = (sheet: string) => sc.bank.sheetReady(key, sheet, true), n = (sheet: string) => sc.frames(`${key}-${sheet}`), d = dirIndex(p.facing);
    sp.setAngle(0).setOrigin(0.5, feetOf(base) / cellOf(base)).setCrop().clearTint().setPosition(x, y);
    switch (p.pose) {
      // (Her shirt, up and over her head: the film after a win.)
      case "strip": if (has("strip")) { const m = n("strip"); sp.setTexture(`${key}-strip`, d * m + Math.min(m - 1, Math.floor(p.k * m))); } else sp.setTexture(`${key}-rot`, d); break;
      case "walk": if (has("walk")) sp.setTexture(`${key}-walk`, d * 8 + (Math.floor(performance.now() / 110) % 8)); else sp.setTexture(`${key}-rot`, d); break;
      case "hit": if (has("hit")) { const m = n("hit"); sp.setTexture(`${key}-hit`, d * m + Math.min(m - 1, Math.floor(p.k * m))); } else sp.setTexture(`${key}-rot`, d).setAngle(10 + p.k * 14); break;
      case "bent": if (has("drag")) { const m = n("drag"); sp.setTexture(`${key}-drag`, d * m + Math.min(m - 1, Math.round(m * 0.7))); } else sp.setTexture(`${key}-rot`, d).setAngle(16); break;
      case "fall": case "lying":
        if (p.headless && p.pose === "lying") { const own = sc.bank.headless(key); if (own) { sp.setTexture(own, d).setTint(0xc4a8a8); break; } }
        if (has("fall")) { const m = n("fall"); sp.setTexture(`${key}-fall`, d * m + (p.pose === "lying" ? m - 1 : Math.min(m - 1, Math.floor(p.k * m)))); }
        else sp.setTexture(`${key}-rot`, 2).setOrigin(0.5, 0.5).setAngle(90);
        break;
      // (The crowd's pictures are made only as memory allows: without one, the standing figure hops, or leans in.)
      case "run": if (has("run")) sp.setTexture(`${key}-run`, d * n("run") + (Math.floor(performance.now() / 85) % n("run"))); else if (has("walk")) sp.setTexture(`${key}-walk`, d * 8 + (Math.floor(performance.now() / 70) % 8)); else sp.setTexture(`${key}-rot`, d); break;
      case "cheer": {
        const sheet = has("cheer") ? "cheer" : has("rage") ? "rage" : "";
        if (sheet) { const m = n(sheet); sp.setTexture(`${key}-${sheet}`, d * m + (Math.floor(performance.now() / 120 + p.k * 7) % m)); }
        else sp.setTexture(`${key}-rot`, d).setPosition(x, y - Math.abs(Math.sin(performance.now() / 170 + p.k * 6.3)) * 7 * sp.scaleY);
        break;
      }
      case "punch": case "kick": {
        const sheet = p.pose === "kick" && has("kick") ? "kick" : has("punch") ? "punch" : "";
        if (sheet) { const m = n(sheet); sp.setTexture(`${key}-${sheet}`, d * m + Math.min(m - 1, Math.floor(p.k * m))); }
        else sp.setTexture(`${key}-rot`, d).setAngle((p.k < 0.5 ? p.k : 1 - p.k) * 36 * (d >= 1 && d <= 3 ? 1 : -1));
        break;
      }
      default: sp.setTexture(`${key}-rot`, d);
    }
  }

  /** From the bus: somebody has hold of him, or has fired at him. */
  event(e: { type: string; [k: string]: any }): void {
    const sc = this.sc, pcId = sc.s.stadium!.pc;
    if (e.type === "gunshot" && e.by) this.last = { id: e.by, at: performance.now() };
    if (e.type !== "caught" || e.who !== pcId) return;
    this.last = { id: e.by, at: performance.now() };
    // An arrest is an ending: that has its own, longer, moment. And one at a time.
    if (e.intent === "arrest" || this.act || sc.s.stadium!.ending) return;
    this.start(e.tackle ? "tackle" : "grab");
  }

  private start(kind: Kind): void {
    const sc = this.sc, s = sc.s, pc = sc.pc, now = performance.now();
    if (!pc) return;
    const pc0 = { x: pc.x, y: pc.y, facing: pc.facing };
    const act: NonNullable<Finale["act"]> = { kind, t0: now, dur: DUR[kind], pc0, away: { x: 1, y: 0.25 }, focus: { x: pc.x, y: pc.y }, done: new Set() };
    // The one with his hand on him: whoever caught him just now, else the nearest steward or copper on his feet.
    if (held(kind) || kind === "arrested" || kind === "shot") {
      let g = this.last && now - this.last.at < 4000 ? s.actors[this.last.id] : undefined;
      if (!g || g.dead || g.hiddenIn) g = kind === "shot" ? undefined : Object.values(s.actors).filter((a) => a.npc && ["police", "armed", "patrol", "turnstile", "doorguard", "gateguard", "pitchsteward", "corridor", "chief"].includes(a.npc.job) && !a.dead && !a.hiddenIn && a.downUntil <= s.tick)
        .map((a) => ({ a, d: Math.hypot(a.x - pc.x, a.y - pc.y) })).filter((o) => o.d < 14).sort((p, q) => p.d - q.d)[0]?.a;
      if (g) {
        const dx = g.x - pc.x, dy = g.y - pc.y, l = Math.hypot(dx, dy) || 1;
        // (A man on a horse stops a horse's length off.)
        // He takes him from the side he came from and a touch behind, so Grozz is never hidden by the man who has him.
        const off = g.npc?.mounted ? 1.7 : 0.85, side = dx >= 0 ? 1 : -1;
        act.g = { id: g.id, x0: g.x, y0: g.y, ax: pc.x + side * off, ay: pc.y - 0.14 };
        // (The man who shot him stays where he fired from; if that is a long way off, the picture leans his way.)
        if (kind === "shot") { act.g.ax = g.x; act.g.ay = g.y; const lean = Math.min(0.4, 2.2 / l); act.focus = { x: pc.x + dx * lean, y: pc.y + dy * lean }; }
        // Dragged off the way the man came.
        act.away = { x: side * 0.97, y: 0.24 };
        act.from = { x: g.x, y: g.y };
      }
    }
    this.act = act;
    if (sc.speed > 1) sc.setSpeed(1);
    sc.closeRing(); if (sc.sheetKind) sc.closeSheet();
    sc.walkTo = null; sc.pursue = null;
    document.body.classList.toggle("grab", held(kind));
    sc.startCine(act.dur + 400, { focus: act.focus, zoomAdd: held(kind) ? 0.6 : kind === "shot" ? 0.4 : 1, caption: "" });
    this.step();
  }

  /** Once per frame, before the drawing. */
  step(): void {
    const a = this.act, sc = this.sc;
    if (!a) return;
    const now = performance.now(), t = this.freeze ?? now - a.t0, pc = sc.pc;
    if (this.freeze !== undefined) sc.startCine(1e5, { focus: a.focus, zoomAdd: held(a.kind) ? 0.6 : a.kind === "shot" ? 0.4 : 1, caption: "" });
    const once = (name: string, at: number, f: () => void) => { if (t >= at && !a.done.has(name)) { a.done.add(name); try { f(); } catch { /* an effect is never worth a stuck ending */ } } };
    const ease = (k: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);
    const play = (c: string, v: number) => sc.audio.play(c as Clip, v);
    if (!pc || t > a.dur + 1500) { this.finish(); return; }
    const p0 = a.pc0, P = this.puppets;
    const toG = a.g ? Math.atan2(a.g.ay - p0.y, a.g.ax - p0.x) : p0.facing;
    const grabber = (x: number, y: number, facing: number, pose: Pose) => { if (a.g) P.set(a.g.id, { x, y, facing, pose, k: 0 }); };
    // A grab ends in a dip to black (the cut happens in the dark). An ending does not: the picture greys and holds,
    // and the word lands on it (owner, 3 Dec: "a short animation of death or arrest, similar to GTA", no newspaper).
    const fade = (at: number) => once("fade", at, () => { if (held(a.kind)) { const f = document.getElementById("fade")!; f.classList.add("on", "mine"); } else document.body.classList.add("dying", ...(a.kind === "arrested" ? [] : ["bled"])); });

    if (a.kind === "tackle") {
      // Brought down: he runs, the steward comes in behind him at a sprint, leaves the ground, and takes him round
      // the middle; the two of them go along the grass, and the steward stays on top of him.
      const gx = a.g?.x0 ?? p0.x - 1, gy = a.g?.y0 ?? p0.y, bl = Math.hypot(p0.x - gx, p0.y - gy) || 1, ux = (p0.x - gx) / bl, uy = (p0.y - gy) / bl, fa = Math.atan2(uy, ux);
      const HIT = 520, DOWN = 940, SLIDE = 0.8;
      // Him: three more strides, then over on his front, and along.
      const ran = 1.1 * Math.min(1, t / HIT), slid = t < HIT ? 0 : SLIDE * ease((t - HIT) / (DOWN - HIT));
      const px = p0.x + ux * (ran + slid), py = p0.y + uy * (ran + slid);
      P.set(pc.id, t < HIT ? { x: px, y: py, facing: fa, pose: "run", k: 0 } : t < DOWN ? { x: px, y: py, facing: fa, pose: "fall", k: (t - HIT) / (DOWN - HIT) } : { x: px, y: py, facing: fa, pose: "lying", k: 1 });
      // The steward: from three metres back, flat out; airborne from 300 ms; on him at the hit; lying across his legs after.
      const back = 3.1 - 2.0 * Math.min(1, t / 300), dive = t < 300 ? 0 : Math.min(1, (t - 300) / (HIT - 300));
      const sd = t < HIT ? ran - back * (1 - dive) - 0.45 * dive : ran + slid - 0.45;
      if (a.g) P.set(a.g.id, { x: p0.x + ux * sd, y: p0.y + uy * sd + 0.02, facing: fa, pose: t < 300 ? "run" : t < DOWN ? "fall" : "lying", k: t < 300 ? 0 : Math.min(0.99, 0.35 + 0.65 * (t - 300) / (DOWN - 300)), lift: t >= 300 && t < HIT ? Math.sin(dive * Math.PI) * 0.4 : 0 });
      a.focus.x = p0.x + ux * (ran + slid) * 0.7; a.focus.y = p0.y + uy * (ran + slid) * 0.7;
      once("hit", HIT, () => { play("bodyfall", 1); play("punch", 0.6); sc.cameras.main.shake(260, 0.01); sc.buzz([50, 30, 60]); sc.hitStopUntil = performance.now() + 110; });
      once("down", DOWN, () => { play("bodyfall", 0.6); sc.cameras.main.shake(120, 0.004); play("goal_roar", 0.5); });
      fade(a.dur - 420);
    } else if (a.kind === "grab" || a.kind === "arrested") {
      // Grabbed: he's on him in a stride; Grozz rocks back.
      const kIn = ease(t / 170);
      if (a.g) grabber(a.g.x0 + (a.g.ax - a.g.x0) * kIn, a.g.y0 + (a.g.ay - a.g.y0) * kIn, toG + Math.PI, t < 170 ? "walk" : "stand");
      once("grab", 150, () => { play("punch", 0.7); play("bodyfall", 0.5); sc.cameras.main.shake(180, 0.006); sc.buzz(40); sc.hitStopUntil = performance.now() + 70; });
      // (An arrest ends with him bent over in the cuffs, the copper's hand on him, where it happened: dragged off, he
      // went behind the bunting and the word landed on a flag. Owner, 3 Dec: "similar to GTA".)
      const cuffAt = a.kind === "grab" ? 480 : 520, dragAt = 1e9;
      if (a.kind === "arrested") once("shout", 1250, () => { sc.pcLine = { text: SHOUTS[Math.floor(Math.random() * SHOUTS.length)], until: performance.now() + 1500 }; play("bodyfall", 0.4); });
      if (t < cuffAt) P.set(pc.id, { x: p0.x, y: p0.y, facing: toG, pose: "hit", k: Math.min(0.99, t / 420) });
      else if (t < dragAt) {
        // Cuffed: bent over with his back to him, two clicks.
        P.set(pc.id, { x: p0.x, y: p0.y, facing: toG + Math.PI, pose: "bent", k: 0 });
        this.cuffs = { x: p0.x + Math.cos(toG) * 0.24, y: p0.y + Math.sin(toG) * 0.24, on: t >= cuffAt + 260 ? 2 : t >= cuffAt + 60 ? 1 : 0, at: a.t0 + cuffAt + (t >= cuffAt + 260 ? 260 : 60) };
        once("click1", cuffAt + 60, () => { play("tap", 1); sc.cameras.main.shake(60, 0.002); });
        once("click2", cuffAt + 260, () => { play("tap", 1); sc.cameras.main.shake(60, 0.002); sc.buzz(15); sc.popup(p0.x, p0.y - 0.2, "CLICK", "#e8edf2"); });
      } else {
        // Dragged: off the way they came, Grozz on his back behind, having his say.
        const d = ((t - dragAt) / 1000) * 2.1, gx = (a.g?.ax ?? p0.x) + a.away.x * d, gy = (a.g?.ay ?? p0.y) + a.away.y * d, fa = Math.atan2(a.away.y, a.away.x);
        grabber(gx, gy, fa, "walk");
        this.cuffs = null;
        const lag = Math.max(0, d - 0.25);
        P.set(pc.id, { x: p0.x + a.away.x * lag, y: p0.y + a.away.y * lag, facing: fa + Math.PI, pose: "lying", k: 1 });
        a.focus.x = p0.x + a.away.x * lag * 0.6; a.focus.y = p0.y + a.away.y * lag * 0.6;
        once("shout", dragAt + 250, () => { sc.pcLine = { text: SHOUTS[Math.floor(Math.random() * SHOUTS.length)], until: performance.now() + 2200 }; play("bodyfall", 0.5); });
      }
      fade(a.dur - 420);
    } else if (a.kind === "shot") {
      // Three rounds, then down, then still.
      const from = a.from ?? { x: p0.x - 6, y: p0.y }, away = Math.atan2(p0.y - from.y, p0.x - from.x), dx = Math.cos(away), dy = Math.sin(away);
      if (a.g) grabber(a.g.x0, a.g.y0, away, "stand");
      [0, 190, 380].forEach((at, i) => once(`shot${i}`, at, () => {
        this.tracer = { x0: from.x, y0: from.y, x1: p0.x, y1: p0.y, at: performance.now(), ms: at }; play("gunshot", 0.8);
        sc.spray(p0.x, p0.y, 1.1 + i * 0.1, dx, dy, 22 + i * 10, 1.6); sc.cameras.main.shake(140, 0.007); sc.buzz(30); sc.hitStopUntil = performance.now() + 50;
        // (The third is the head: out of the back of it, in bits.)
        if (i === 2) { play("head_splat", 0.9); play("gore_burst", 0.8); sc.spray(p0.x, p0.y, 1.65, dx, dy, 46, 2.2); sc.gibs(p0.x + dx * 0.3, p0.y + dy * 0.3, 7); }
      }));
      if (t < 560) P.set(pc.id, { x: p0.x + dx * 0.12 * (t / 560), y: p0.y + dy * 0.12 * (t / 560), facing: away + Math.PI, pose: "hit", k: ((t % 190) / 190) * 0.99 });
      else if (t < 980) P.set(pc.id, { x: p0.x + dx * 0.3, y: p0.y + dy * 0.3, facing: away + Math.PI, pose: "fall", k: (t - 560) / 420 });
      else P.set(pc.id, { x: p0.x + dx * 0.3, y: p0.y + dy * 0.3, facing: away + Math.PI, pose: "lying", k: 1 });
      once("down", 960, () => { play("bodyfall", 0.9); sc.pools.push({ x: p0.x + dx * 0.3, y: p0.y + dy * 0.3 + 0.1, r: 0.14, max: 2.1, grow: 0.7 }); sc.cameras.main.shake(200, 0.004); });
      once("gurgle", 1500, () => play("gasp", 0.6));
      fade(a.dur - 450);
    } else if (a.kind === "beaten") {
      // The last one lands; he goes over like a wardrobe, and stays there.
      // (Owner, 3 Dec: "gory if appropriate". Three more as he reels, then the last, then the boot when he's down.)
      const side = Math.cos(p0.facing) >= 0 ? 1 : -1;
      // (Spaced so each one is seen: a blow, a stagger and a spurt, three times, before the last.)
      [0, 420, 840].forEach((at, i) => once(`blow${i}`, at, () => { play(i === 1 ? "hit2" : "hit3", 0.9); sc.spray(p0.x, p0.y, 1.45, side * (i % 2 ? -1 : 1), 0.1, 18 + i * 8, 1.4); sc.cameras.main.shake(160, 0.007); sc.buzz(35); sc.hitStopUntil = performance.now() + 60; }));
      once("last", 1250, () => { play("haymaker", 1); play("hit3", 0.9); sc.spray(p0.x, p0.y, 1.5, side, 0.1, 36, 1.9); sc.gibs(p0.x + side * 0.3, p0.y, 3); sc.cameras.main.shake(260, 0.01); sc.buzz([50, 30, 80]); sc.hitStopUntil = performance.now() + 120; });
      if (t < 1250) P.set(pc.id, { x: p0.x + side * 0.12 * Math.min(1, (t % 420) / 160) * (Math.floor(t / 420) % 2 ? -1 : 1), y: p0.y, facing: p0.facing, pose: "hit", k: ((t % 420) / 420) * 0.99 });
      else if (t < 1730) P.set(pc.id, { x: p0.x, y: p0.y, facing: p0.facing, pose: "fall", k: (t - 1250) / 480 });
      else P.set(pc.id, { x: p0.x, y: p0.y, facing: p0.facing, pose: "lying", k: 1 });
      once("down", 1710, () => { play("bodyfall", 1); sc.pools.push({ x: p0.x, y: p0.y + 0.1, r: 0.14, max: 2, grow: 0.6 }); sc.cameras.main.shake(200, 0.005); });
      once("stamp", 2250, () => { play("stomp_crunch", 0.9); play("gore_spurt", 0.7); for (let i = 0; i < 5; i++) { const an = (i / 5) * Math.PI * 2; sc.spray(p0.x, p0.y, 0.25, Math.cos(an), Math.sin(an), 10, 1.4); } sc.cameras.main.shake(180, 0.008); sc.buzz(40); });
      fade(a.dur - 450);
    } else if (a.kind === "fell") {
      // The last second of the drop, and what the ground made of him.
      const fallMs = 620, k = Math.min(1, t / fallMs);
      if (t < fallMs) P.set(pc.id, { x: p0.x, y: p0.y, facing: Math.PI / 2, pose: "hit", k: 0.6, lift: 9 * (1 - k * k) });
      else P.set(pc.id, { x: p0.x, y: p0.y, facing: Math.PI / 2, pose: "lying", k: 1 });
      once("scream", 0, () => play("scream", 0.5));
      once("splat", fallMs, () => {
        play("splat", 1); play("bodyfall", 1);
        for (let i = 0; i < 8; i++) { const an = (i / 8) * Math.PI * 2; sc.spray(p0.x, p0.y, 0.3, Math.cos(an), Math.sin(an), 14, 1.7); }
        sc.gibs(p0.x, p0.y, 9); sc.pools.push({ x: p0.x, y: p0.y + 0.1, r: 0.3, max: 2.2, grow: 1.6 });
        sc.cameras.main.shake(420, 0.014); sc.buzz([60, 40, 90]); sc.hitStopUntil = performance.now() + 110;
      });
      fade(a.dur - 450);
    } else {
      // Through the wall in their coach.
      once("crash", 0, () => { play("bodyfall", 1); sc.cameras.main.shake(600, 0.016); sc.buzz([80, 40, 120]); sc.gibs(p0.x, p0.y, 6); const h = document.getElementById("hurt"); if (h) { h.classList.remove("on"); void h.offsetWidth; h.classList.add("on"); } });
      once("settle", 700, () => { play("splat", 0.6); sc.cameras.main.shake(200, 0.004); });
      fade(a.dur - 450);
    }
    if (t >= a.dur) this.finish();
  }

  private finish(): void {
    const a = this.act, sc = this.sc;
    if (!a) return;
    this.act = null;
    // (An ending's last picture stays as it is under the newspaper, and in the paper's photograph.)
    if (held(a.kind)) this.puppets.clear();
    this.cuffs = null; this.tracer = null;
    document.body.classList.remove("grab");
    sc.cine = null; document.body.classList.remove("cine");
    const f = document.getElementById("fade")!;
    if (held(a.kind)) {
      // The cut happens in the dark: the camera is wherever he has been put by the time it lifts.
      f.classList.add("on", "mine"); sc.roomSnap = true;
      setTimeout(() => { sc.roomSnap = true; f.classList.remove("on", "mine"); }, 260);
    } else {
      this.endDone = true;
      // (No dip: the camera stays on him, grey, under the word, until he goes back to a checkpoint.)
      f.classList.remove("on", "mine");
      document.body.classList.add("dying", ...(a.kind === "arrested" ? [] : ["bled"]));
      sc.startCine(1e9, { focus: a.focus, zoomAdd: a.kind === "shot" ? 0.4 : 1, caption: "" });
    }
  }

  /** The cuffs going on: one bracelet, then the other, behind his back, with a glint as each one shuts. */
  private cuffs: { x: number; y: number; on: number; at: number } | null = null;
  private tracer: { x0: number; y0: number; x1: number; y1: number; at: number; ms: number } | null = null;
  /** Drawn with the other marks that stand on people (the scene's drawFaces). `u` is a thirty-second of a metre on screen. */
  paint(g: Phaser.GameObjects.Graphics, at: ((x: number, y: number, bias?: number) => unknown) | null, sx: (x: number, y: number) => number, sy: (x: number, y: number, z?: number) => number, u: number): void {
    const tr = this.tracer;
    if (tr) {
      const age = this.freeze !== undefined ? this.freeze - tr.ms : performance.now() - tr.at;
      if (age < 150) {
        at?.((tr.x0 + tr.x1) / 2, Math.max(tr.y0, tr.y1), 0.2);
        const ax = sx(tr.x0, tr.y0), ay = sy(tr.x0, tr.y0, 1.35), bx = sx(tr.x1, tr.y1), by = sy(tr.x1, tr.y1, 1.2), k = 1 - age / 150;
        g.lineStyle(5 * u, 0xffb84d, 0.55 * k).lineBetween(ax, ay, bx, by);
        g.lineStyle(2.4 * u, 0xfffbe0, Math.min(1, 0.5 + k)).lineBetween(ax, ay, bx, by);
        // The flash at the gun, and the round arriving: a white star on him.
        g.fillStyle(0xfff6c8, Math.min(1, 0.4 + k)).fillCircle(ax, ay, 7 * u * k + 3 * u).fillStyle(0xffb84d, k).fillCircle(ax, ay, 4 * u * k + 1.5 * u);
        g.fillStyle(0xffffff, Math.min(1, 0.4 + k)).fillRect(bx - 9 * u * k - 2 * u, by - 1.2 * u, 18 * u * k + 4 * u, 2.4 * u).fillRect(bx - 1.2 * u, by - 9 * u * k - 2 * u, 2.4 * u, 18 * u * k + 4 * u);
        g.fillStyle(0xd7263d, k).fillCircle(bx, by, 3.5 * u);
      }
    }
    const c = this.cuffs;
    if (!c || !c.on) return;
    at?.(c.x, c.y, 0.2);
    const x = sx(c.x, c.y), y = sy(c.x, c.y, 0.98), glint = Math.max(0, 1 - (performance.now() - c.at) / 260);
    for (let i = 0; i < c.on; i++) {
      const cx = x + (i ? 3.4 : -3.4) * u;
      g.fillStyle(0x15181c, 1).fillCircle(cx, y, 3 * u).fillStyle(0x8792a0, 1).fillCircle(cx, y, 2.2 * u).fillStyle(0x15181c, 1).fillCircle(cx, y, 1.3 * u);
    }
    if (c.on === 2) g.fillStyle(0x8f99a3, 1).fillRect(x - 1.6 * u, y - 0.6 * u, 3.2 * u, 1.2 * u);
    if (glint > 0) { const gx = x + (c.on === 2 ? 3.4 : -3.4) * u; g.fillStyle(0xffffff, glint).fillRect(gx - 5 * u * glint, y - 0.5 * u, 10 * u * glint, 1 * u).fillRect(gx - 0.5 * u, y - 5 * u * glint, 1 * u, 10 * u * glint); }
  }

  /** The day has ended: may the paper come up yet? Starts the ending's moment the first time it is asked. */
  endReady(kind: string): boolean {
    try {
      // England through, and he is there to see it: the pitch fills up, and then it turns (afterparty.ts).
      if (kind === "through") { if (this.endKind !== kind) { this.endKind = kind; this.endDone = false; if (this.act) this.finish(); this.sc.afterparty.begin(); } return this.sc.afterparty.done; }
      if (this.endKind !== kind) { this.endKind = kind; this.endDone = false; if (this.act) this.finish(); this.endDone = false; if (kind in DUR && !held(kind as Kind)) this.start(kind as Kind); else this.endDone = true; }
      return this.endDone;
    } catch { this.act = null; this.puppets.clear(); return true; }
  }
  /** No ending in force (a new day, a checkpoint): forget the last one. */
  reset(): void {
    if (!this.endKind) return;
    this.sc.afterparty.reset(); this.endKind = null; this.endDone = false;
    if (!this.act || !held(this.act.kind)) { this.act = null; this.puppets.clear(); }
    // (The held, grey picture of the end goes with it.)
    document.body.classList.remove("dying", "bled");
    if (this.sc.cine && this.sc.cine.until - performance.now() > 1e8) { this.sc.cine = null; document.body.classList.remove("cine", "cinenear"); }
  }
}
