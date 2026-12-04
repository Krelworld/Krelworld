// After the final whistle, when England have won and Grozz is in the ground (WP6; bible, section 12).
//
//  1. Victory: the supporters come over the barriers and onto the pitch, flags, confetti, the chant, and
//     Grozz in the middle of it punching the air. A few seconds to enjoy.
//  1a. The players (owner, 4 Dec): England's own celebration. Their shirts come off, and a black bar goes across
//     each bare chest, as if a man's chest could not be shown. The manager comes on to tell them to cover up;
//     they are covered. Everything said in the film is written under the picture, one line at a time, with who
//     is saying it (the owner again: "post-match dialogue on screen").
//  2. It turns. Grozz puts a glass into the face of the man next to him, for no reason, and goes back to
//     singing. Across the pitch, dozens of them are kicking Lenny the Lion. No cause, only effect. Then they
//     stand back, and one of them stamps on the lion's head, four times, until it bursts: stuffing, a plastic
//     eye, and the rest (owner, 4 Dec: "the mascot stamped till its head explodes"). The commentators hand back
//     to the studio, and then the paper comes up.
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
import type { Recolour } from "./sprites";
import type { StadiumScene } from "./stadium";

// The glass is on the clock. What follows waits for the commentators: the cut to the lion comes when they have
// finished with the glass, and the paper when they have handed back to the studio (each with a limit).
const T0 = { players: -1, tits: -1, glass: 4500, lennyHeld: 9000, endHeld: 22000, stop: 48000 };
// The lion: the kicking, then (once the commentators have said so) the ring stands back and one man does the head.
const STAMP_AFTER = 5600, STAMP_FIRST = 950, STAMP_GAP = 720, STAMPS = 4;
// The players' scene comes first, once the commentators have said that it is over: it starts here and lasts this
// long, and everything after it is that much later (with a moment back on the whole pitch in between).
const PLAYERS = 4400, PLAY = 10600, AFTER_PLAY = PLAYERS + PLAY - 3100;
/** What is said in the film: who says it (and the colour of the name), the words, when, for how long, and its
 *  recording if it has one (a line not yet recorded is still written). */
interface Line { at: number; ms: number; who: string; col: string; text: string; clip?: string }
const NAME = { player: "#ffffff", gaffer: "#b6ffb0", grozz: "#ffd166", lads: "#ffd166", girls: "#ff9ee0", lenny: "#f0b040" };
/** Scronson Flabbergast on the pitch: the fat man of the crowd in the manager's navy tracksuit. */
const GAFFER: Recolour = { shirt: 0x1f2a4a, trim: 0xd7263d, legs: 0x1f2a4a, skin: 0xe8b49a };
/** Where the England players stand for it, from the middle of them (metres; the front three, then three behind). */
const SPOTS = [[-0.55, 0], [0.7, 0.14], [1.95, 0], [0.05, -1.0], [1.3, -0.95], [2.5, -0.9]];
/** How far above the top of the shorts (or jeans) the middle of the chest is, how wide and deep the bar across it
 *  is, and the row it is on if the waistband cannot be found (cell pixels). The women's is over the whole of what
 *  their picture has there (it was drawn with a band across it, like a sports bra: under the bar, it is bare). */
const CHEST = { man: { up: 11.5, row: 34.5, w: 23, h: 8 }, woman: { up: 10, row: 41, w: 19, h: 8 } };
// With two women among the supporters there is a scene before the glass (owner, 2 Dec): the lads shout for them
// to get them out, they do (bars), Grozz asks for milk, and gets it, and so does everybody. Everything after it
// is that much later.
const MILK = 9300, TITS = 4300;
const hash = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
interface Fan { girl?: number; id: string; from: { x: number; y: number }; home: { x: number; y: number }; go: number; ring?: { x: number; y: number }; back?: { x: number; y: number }; stamper?: boolean }

export class Afterparty {
  constructor(private sc: StadiumScene) {}
  done = true;
  private T = { ...T0 };
  private girls: string[] = [];
  /** For looking at it: hold the film at this many milliseconds in (a test session's camera). */
  freeze: number | undefined;
  /** The England players in it; whose shirts are off (from the moment each comes off until the next day). */
  private menBare = new Set<string>();
  private cap: HTMLDivElement | null = null;
  private capOf: Line | null = null;
  private gaffer: Phaser.GameObjects.Sprite | null = null;
  private act: { h: { x: number; y: number } | null; men: { id: string; from: { x: number; y: number }; home: { x: number; y: number } }[]; lines: Line[]; t0: number; c: { x: number; y: number }; l: { x: number; y: number } | null; lenny: string | null; pcIsLenny: boolean; fans: Fan[]; victim: string | null; from: { x: number; y: number }; done: Set<string>; lennyAt?: number; stampAt?: number; head?: { x: number; y: number }; endCued?: number; endAt?: number; cutAt: number; skip: () => void } | null = null;
  get on(): boolean { return !!this.act; }
  /** Has this woman taken her shirt off (from the moment it is over her head until the next day)? */
  private bareAt = 0;
  bare(id: string): boolean { return (this.bareAt > 0 && this.girls.includes(id)) || this.menBare.has(id); }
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
    // Two women for the scene before the glass: from those nearest, or from anywhere in the ground.
    const women = [...crowd.filter((x) => x.female), ...Object.values(s.actors).filter((x) => x.npc?.job === "fan" && x.female && up(x) && !crowd.includes(x))].slice(0, 2);
    const milk = women.length === 2;
    // England's players, wherever on the pitch the whistle left them: the six nearest come together for their scene,
    // on the side of him away from the lion. (Fewer than two fit to stand: no scene.)
    const h = { x: Math.max(-HL + 6, Math.min(HL - 6, c.x + (c.x > 0 ? 10 : -10))), y: c.y - 0.6 };
    const lads = Object.values(s.actors).filter((x) => x.fb && x.fb.team === 0 && !x.fb.controlled && x.fb.status === "playing" && up(x) && Math.abs(x.x) < HL + 5 && Math.abs(x.y) < HW + 5)
      .sort((p, q) => Math.hypot(p.x - h.x, p.y - h.y) - Math.hypot(q.x - h.x, q.y - h.y)).slice(0, SPOTS.length);
    const play = lads.length >= 2, sh = (milk ? MILK : 0) + (play ? AFTER_PLAY : 0);
    this.T = { players: play ? PLAYERS : -1, tits: milk ? TITS + (play ? AFTER_PLAY : 0) : -1, glass: T0.glass + sh, lennyHeld: T0.lennyHeld + sh, endHeld: T0.endHeld + sh, stop: T0.stop + sh };
    this.girls = milk ? women.map((x) => x.id) : [];
    if (milk) { for (const wm of women) { const i = crowd.indexOf(wm); if (i >= 0) crowd.splice(i, 1); } crowd.splice(1, 0, ...women); crowd.length = Math.min(crowd.length, 34); }
    const side = pc.y >= 0 ? 1 : -1;
    const mascot = Object.values(s.actors).find((a) => a.npc?.job === "mascot" && !a.hiddenIn && !a.splat && appearance(s, a).role === "mascot");
    const pcIsLenny = appearance(s, pc).role === "mascot";
    const l = pcIsLenny ? c : mascot ? { x: c.x + (c.x > 0 ? -7.5 : 7.5), y: c.y - 1.2 } : null;
    const fans: Fan[] = crowd.map((a, i) => {
      // The first is the man beside him. The rest are scattered round, further out as they go.
      const ang = i * 2.399, r = 1.7 + Math.sqrt(i) * 1.3, girl = this.girls.indexOf(a.id);
      if (girl >= 0) return { id: a.id, girl, home: { x: c.x - 1.55 - girl * 1.05, y: c.y + 0.8 - girl * 0.15 }, from: { x: c.x - 4 - girl, y: side * (HW + 2.5) }, go: 150 + girl * 120 };
      const home = i === 0 ? { x: c.x + 0.95, y: c.y + 0.1 } : { x: c.x + Math.cos(ang) * r * 1.25, y: c.y + Math.sin(ang) * r * 0.8 };
      const sd = hash(i, 1) < 0.75 ? side : -side;
      // (Nobody stands between the camera and the lion: he has to be seen waving.)
      if (l && Math.abs(home.x - l.x) < 2.4 && home.y > l.y - 0.4 && home.y < l.y + 5) home.x = l.x + (home.x >= l.x ? 2.6 : -2.6) + (hash(i, 7) - 0.5);
      return { id: a.id, home, from: { x: home.x + (hash(i, 2) - 0.5) * 8, y: sd * (HW + 2 + hash(i, 3) * 3) }, go: 100 + i * 60 };
    });
    // (Nobody stands where the players and the manager are going to, or between them and the camera: the supporters
    // who would have are behind them instead, a crowd for them to stand in front of.)
    if (play) fans.forEach((f, i) => { const dx = f.home.x - h.x, dy = f.home.y - h.y; if (f.girl === undefined && Math.abs(dx) < 5.4 && dy > -1.9 && dy < 8) f.home = { x: f.home.x + (hash(i, 12) - 0.5), y: h.y - 2.1 - hash(i, 11) * 2.2 }; });
    const men = play ? lads.map((x, i) => ({ id: x.id, from: { x: x.x, y: x.y }, home: { x: h.x + SPOTS[i][0], y: h.y + SPOTS[i][1] } })) : [];
    // What is said, in order. (The shouts before the milk have their recordings and are started with their scene.)
    const lines: Line[] = [];
    if (play) {
      const who = `England's number ${lads[0].fb!.number}`, TP = PLAYERS;
      lines.push({ at: TP + 500, ms: 2200, who, col: NAME.player, text: "Tops off, lads! Tops off for England!", clip: "ev_ap_tops" },
        { at: TP + 3100, ms: 2900, who: "Scronson Flabbergast", col: NAME.gaffer, text: "Nay, lads, nay. Cover thi chests. There's bairns watchin'.", clip: "ev_ap_nay" },
        { at: TP + 6200, ms: 1800, who, col: NAME.player, text: "They are covered, gaffer.", clip: "ev_ap_covered" },
        { at: TP + 8200, ms: 2200, who: "Scronson Flabbergast", col: NAME.gaffer, text: "Aye. So they are. Carry on, then.", clip: "ev_ap_carryon" });
    }
    if (milk) {
      const TT = this.T.tits;
      lines.push({ at: TT + 300, ms: 2100, who: "Grozz, and then all of them", col: NAME.grozz, text: "Get your fucking tits out!" },
        { at: TT + 2600, ms: 1600, who: "The two of them", col: NAME.girls, text: "Wahey! Go on then! Have a look at these, boys!" },
        { at: TT + 4300, ms: 1500, who: "Grozz", col: NAME.grozz, text: "'Ow about some breast milk!" },
        { at: TT + 5900, ms: 1400, who: "The lads", col: NAME.lads, text: "Yeah! Breast milk!" });
    }
    // Whoever is going to be kicked gets most of them round him.
    // (A horseshoe, open towards the camera: behind him and at his sides, nobody in front. The audit's frames had him
    // under a wall of backs. And where they stand back to, when one of them steps up to the head.)
    if (l) { const ring = fans.filter((f) => f.girl === undefined).slice(pcIsLenny ? 1 : 5); ring.forEach((f, j) => { const a = Math.PI * 1.07 + (j / Math.max(1, ring.length - 1)) * Math.PI * 0.86, r = 1.45 + (j % 4) * 0.55; f.ring = { x: l.x + Math.cos(a) * r * 1.2, y: l.y + Math.sin(a) * r * 0.8 - 0.25 }; f.back = { x: l.x + Math.cos(a) * (r + 1.5) * 1.25, y: l.y + Math.sin(a) * (r + 1.2) * 0.85 - 0.5 }; }); if (!pcIsLenny && ring.length) ring[Math.floor(ring.length / 2)].stamper = true; }
    const skip = () => { const a = this.act; if (a && performance.now() - a.t0 > 2500 && this.freeze === undefined && a.endAt === undefined) { a.endAt = performance.now() - a.t0 + 450; sc.boothView?.booth.hush(); } };
    this.act = { h: play ? h : null, men, lines, t0: performance.now(), c, l, lenny: pcIsLenny ? pc.id : mascot?.id ?? null, pcIsLenny, fans, victim: fans[0]?.id ?? null, from: { x: c.x - 3, y: side * (HW + 2) }, done: new Set(), cutAt: 0, skip };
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
    if (!pc || !sc.s.stadium!.ending || t > this.T.stop) { this.finish(); return; }
    // The beats that wait for the words (held still for a test's camera, they are where they would usually fall).
    const booth = sc.boothView?.booth, held = this.freeze !== undefined;
    if (a.l) {
      if (held) a.lennyAt = this.T.lennyHeld;
      else if (a.lennyAt === undefined && t >= this.T.glass + 3600 && (!booth?.busy || t >= this.T.glass + 9500)) a.lennyAt = t;
    }
    // The head: once they have finished saying he is being kicked (or have been long enough about it).
    const stamps = !!a.l && !a.pcIsLenny && a.fans.some((f) => f.stamper);
    if (stamps && a.lennyAt !== undefined && a.stampAt === undefined && t >= a.lennyAt + STAMP_AFTER && (held || !booth?.busy || t >= a.lennyAt + 9500)) a.stampAt = held ? a.lennyAt + STAMP_AFTER : t;
    const ts = a.stampAt ?? Infinity, burst = ts + STAMP_FIRST + (STAMPS - 1) * STAMP_GAP;
    const sinceTurn = a.l ? (a.lennyAt === undefined ? -1 : stamps ? t - burst - 2600 : t - a.lennyAt - 3800) : t - this.T.glass - 3600;
    if (!held && a.endCued === undefined && sinceTurn >= 0 && (!booth?.busy || sinceTurn > 7000)) { a.endCued = t; sc.boothView?.cue("riot_end"); }
    // (The picture stays up while they hand back to the studio; the dark comes down only as the film ends, a moment
    // before the news. It used to come down with the hand-back, and the critic sat through seconds of black with only
    // the commentary in it, 3 Dec.)
    if (!held && a.endAt === undefined && a.endCued !== undefined && t >= a.endCued + 3000 && (!booth?.busy || t >= a.endCued + 9000)) a.endAt = t + 450;
    if (!held && a.endAt !== undefined && t >= a.endAt - 450) document.getElementById("fade")?.classList.add("on", "mine");
    if (held) a.endAt = a.l ? this.T.endHeld : this.T.glass + 6000;
    const tl = a.lennyAt ?? Infinity, te = a.endAt ?? Infinity;
    const P = sc.finale.puppets, s = sc.s;
    const once = (name: string, at: number, f: () => void) => { if (t >= at && !a.done.has(name)) { a.done.add(name); try { f(); } catch { /* an effect is never worth a stuck ending */ } } };
    const play = (c: string, v: number) => sc.audio.play(c as Clip, v);
    const ease = (k: number) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
    const turned = t >= tl && !!a.l;
    // The camera: the pitch filling up; then close on him; then the lion.
    const TT = this.T.tits, inMilk = TT >= 0 && t >= TT && t < this.T.glass - 250, dm = t - TT;
    const TP = this.T.players, dp = t - TP, inPlay = !!a.h && TP >= 0 && dp >= 0 && dp < PLAY;
    const focus = turned && !a.pcIsLenny ? a.l! : inPlay ? { x: a.h!.x + 0.15, y: a.h!.y + 0.2 } : inMilk ? { x: a.c.x - 1.5, y: a.c.y + 0.3 } : a.c, zoomAdd = inPlay ? 0.1 : (t >= this.T.glass && t < tl) || inMilk ? 1 : turned ? 0 : -2;
    if (TT >= 0 && dm >= 3500 && !this.bareAt) this.bareAt = 1;
    const shot = turned && !a.pcIsLenny ? 2 : inPlay ? 3 : t >= this.T.glass ? 1 : 0;
    if (shot !== a.cutAt) { a.cutAt = shot; sc.roomSnap = true; }
    // (The film's words are written by `say`, below, with who says them: the game's own caption stays empty.)
    sc.startCine(held ? 1e5 : Math.min(5000, te - t + 400), { focus, zoomAdd, caption: "" });
    if (sc.roomSnap) sc.setZoom();
    // The lion has a line of his own before they get to him (unless there is a man who is not the lion inside him).
    if (a.l && tl < Infinity && a.lenny && !a.pcIsLenny && !s.actors[a.lenny]?.dead && !a.done.has("lennyline")) { a.done.add("lennyline"); a.lines.push({ at: tl + 250, ms: 1650, who: "Lenny the Lion", col: NAME.lenny, text: "Well done, everybody! Lenny loves you all!", clip: "ev_ap_lenny" }); }
    // One line at a time, under the picture. While one is up the commentators' line is not.
    const line = a.lines.find((l) => t >= l.at && t < l.at + l.ms) ?? null;
    a.lines.forEach((l, i) => once(`line${i}`, l.at, () => { sc.boothView?.booth.hush(); sc.clearLine("Commentary"); if (l.clip) play(l.clip, 1); }));
    this.say(line);

    // The players: from wherever they were, to each other. Then the shirts come off, one after another, and stay off.
    a.men.forEach((m, i) => {
      const k = ease((t - 300 - i * 110) / 2900), off = TP + 900 + i * 320;
      const x = m.from.x + (m.home.x - m.from.x) * k, y = m.from.y + (m.home.y - m.from.y) * k;
      if (t >= off && k >= 1) this.menBare.add(m.id); else if (held) this.menBare.delete(m.id);
      P.set(m.id, { x, y, facing: k < 1 ? Math.atan2(m.home.y - m.from.y, m.home.x - m.from.x) : Math.PI / 2, pose: k < 1 ? "run" : "cheer", k: hash(i, 6) });
      once(`bar${i}`, off, () => { play("telex_stamp", 0.45); if (inPlay) sc.cameras.main.shake(70, 0.002); });
    });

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
        // They stand back and watch one of them do it; and when it goes, up go the arms.
        if (t >= ts && f.back && !f.stamper) {
          const k3 = ease((t - ts - (i % 5) * 60) / 650);
          x = f.ring.x + (f.back.x - f.ring.x) * k3; y = f.ring.y + (f.back.y - f.ring.y) * k3;
          facing = Math.atan2(a.l.y - y, a.l.x - x); pose = "cheer"; kk = t >= burst ? ((t + i * 91) % 600) / 600 : hash(i, 6) * 0.3;
        }
        if (t >= ts && f.stamper && a.head) {
          // The one: round to the head, and the boot, four times.
          const hx = a.head.x + 0.72, hy = a.head.y - 0.06, k3 = ease((t - ts) / 700), d = t - ts - STAMP_FIRST + 260, n = Math.floor(d / STAMP_GAP);
          x = f.ring.x + (hx - f.ring.x) * k3; y = f.ring.y + (hy - f.ring.y) * k3; facing = Math.PI;
          if (k3 < 1) pose = "run";
          else if (t >= burst + 500) { pose = "cheer"; kk = ((t + 40) % 600) / 600; }
          else { pose = "kick"; kk = d < 0 ? 0 : n >= STAMPS ? 0.99 : Math.min(0.99, (d - n * STAMP_GAP) / 460); }
        }
      }
      if (inMilk && k >= 1) {
        // The two of them face the camera, arms up; every man near enough has turned to look.
        // They take their shirts off, properly: up and over the head, one a moment after the other; then arms up.
        if (f.girl !== undefined) { const ds = dm - 2500 - f.girl * 180; facing = Math.PI / 2; if (ds < 0) { pose = "cheer"; kk = 0.2; } else if (ds < 1000) { pose = "strip"; kk = ds / 1000; } else { pose = "cheer"; kk = ((t + f.girl * 300) % 700) / 700; } }
        else if (Math.hypot(x - a.c.x, y - a.c.y) < 6) { facing = Math.atan2(a.c.y + 0.75 - y, a.c.x - 2.1 - x); pose = "cheer"; }
      }
      if (f.id === a.victim && t >= this.T.glass + 700) {
        const d = t - this.T.glass - 700;
        pose = d < 260 ? "hit" : d < 700 ? "fall" : "lying"; kk = d < 260 ? d / 260 : Math.min(1, (d - 260) / 440); facing = Math.PI;
        x = f.home.x + Math.min(0.35, d / 1500); y = f.home.y;
      }
      P.set(f.id, { x, y, facing, pose, k: kk });
    });
    // Grozz: onto the pitch with the rest, and both fists in the air.
    const kG = ease(t / 2200);
    let g: Puppet = { x: a.from.x + (a.c.x - a.from.x) * kG, y: a.from.y + (a.c.y - a.from.y) * kG, facing: kG < 1 ? Math.atan2(a.c.y - a.from.y, a.c.x - a.from.x) : Math.PI / 2, pose: kG < 1 ? "run" : "cheer", k: 0 };
    if (t >= this.T.glass + 350 && t < this.T.glass + 1250) g = { x: a.c.x, y: a.c.y, facing: 0, pose: "punch", k: Math.min(0.99, (t - this.T.glass - 350) / 520) };
    // He points and bellows, twice.
    if (inMilk && kG >= 1) { const sh = (dm >= 300 && dm < 1000) || (dm >= 4300 && dm < 5000); g = { x: a.c.x, y: a.c.y, facing: Math.PI * 0.86, pose: sh ? "punch" : "cheer", k: sh ? Math.min(0.99, ((dm >= 4300 ? dm - 4300 : dm - 300)) / 600) : 0 }; }
    if (a.pcIsLenny && t >= tl + 1900) { const d = t - tl - 1900; g = { x: a.c.x, y: a.c.y, facing: Math.PI / 2, pose: d < 450 ? "fall" : "lying", k: Math.min(1, d / 450) }; }
    P.set(pc.id, g);
    // Lenny: waving at everybody, until they arrive.
    if (a.lenny && a.l && !a.pcIsLenny) {
      const la = s.actors[a.lenny], d = t - tl - 1900;
      if (la) P.set(la.id, la.dead ? { ...a.l, facing: Math.PI / 2, pose: "lying", k: 1, headless: t >= burst } : d < 0 ? { ...a.l, facing: Math.PI / 2, pose: "cheer", k: 0.3 } : { ...a.l, facing: Math.PI / 2, pose: d < 450 ? "fall" : "lying", k: Math.min(1, d / 450), headless: t >= burst });
      // (Where his head lies, as he is drawn: the boot wants it, and so does what comes out.)
      if (la && !a.head) a.head = sc.headOf({ ...la, x: a.l.x, y: a.l.y, facing: Math.PI / 2, dead: true } as Actor);
    }

    // Sound, the commentators, and the blood.
    once("roar", 0, () => { play("goal_roar", 0.9); sc.buzz(40); });
    once("chant", 700, () => play("chant_eng", 0.9));
    once("clap", 2600, () => play("chant_clap", 0.8));
    if (TT >= 0) {
      once("m_hush", TT + 150, () => sc.boothView?.booth.hush());
      once("m_tits", TT + 300, () => { play("ev_ap_tits_g", 1); sc.buzz(30); });
      once("m_tits2", TT + 700, () => play("ev_ap_tits_lads", 0.9));
      once("m_out", TT + 2600, () => { play("ev_ap_goon", 1); play("goal_roar", 0.5); sc.cameras.main.shake(160, 0.005); s.stadium!.flags.riotMilk = 1; });
      once("m_milk", TT + 4300, () => play("ev_ap_milk_g", 1));
      once("m_milk2", TT + 5900, () => play("ev_ap_milk_lads", 0.9));
      once("m_squirt", TT + 6900, () => { play("evs_squirt", 1); play("goal_roar", 0.45); sc.buzz([30, 40, 30]); });
    }
    once("glass", this.T.glass + 700, () => {
      const v = a.fans[0];
      play("glass_smash", 1); play("hit2", 0.8);
      // (For the evening news: it happened.)
      sc.s.stadium!.flags.riotGlass = 1;
      if (v) { sc.spray(v.home.x, v.home.y, 1.55, 1, 0.1, 26, 1.5); sc.pools.push({ x: v.home.x + 0.4, y: v.home.y + 0.12, r: 0.1, max: 1.3, grow: 0.5 }); }
      sc.cameras.main.shake(220, 0.009); sc.buzz([40, 30, 60]); sc.hitStopUntil = performance.now() + 110;
    });
    once("down", this.T.glass + 1350, () => play("bodyfall", 0.8));
    once("say2", this.T.glass + 700, () => sc.boothView?.cue("riot_glass"));
    once("chant2", this.T.glass + 1700, () => play("chant_eng", 0.8));
    if (a.l && tl < Infinity) {
      const l = a.l;
      once("say3", tl + 2050, () => sc.boothView?.cue("riot_lenny"));
      once("first", tl + 1900, () => { sc.s.stadium!.flags.riotLion = 1; play("haymaker", 0.9); play("bodyfall", 0.8); sc.cameras.main.shake(200, 0.007); sc.pools.push({ x: l.x, y: l.y + 0.1, r: 0.15, max: 1.3, grow: 0.3 }); });
      for (let n = 0; n < 60; n++) once(`boot${n}`, tl + 2300 + n * 265, () => {
        if (t >= ts) return; // (they have stood back)
        const an = hash(n, 9) * Math.PI * 2;
        play(["hit1", "hit2", "hit3", "weaponhit"][n % 4], 0.55); sc.spray(l.x, l.y, 0.35, Math.cos(an), Math.sin(an), 7, 1.1);
        if (n % 5 === 4) { sc.gibs(l.x, l.y, 3); sc.cameras.main.shake(120, 0.004); }
      });
    }
    if (a.head && ts < Infinity) {
      const h = a.head;
      once("say4", ts + 150, () => sc.boothView?.cue("riot_stamp"));
      once("hushk", ts, () => play("crowd_ooh", 0.7));
      // Three that it takes: a crunch, a puff of stuffing, a little more red each time.
      for (let n = 0; n < STAMPS - 1; n++) once(`stamp${n}`, ts + STAMP_FIRST + n * STAMP_GAP, () => {
        play("stomp_crunch", 0.75 + n * 0.1); play("punch", 0.5);
        sc.shards(h.x, h.y, 0.3, -0.3, 1, 7 + n * 5, false); sc.spray(h.x, h.y, 0.25, -0.4, 0.8, 6 + n * 7, 1.3);
        sc.pools.push({ x: h.x, y: h.y + 0.05, r: 0.1, max: 0.3 + n * 0.15, grow: 0.6 });
        sc.cameras.main.shake(110 + n * 40, 0.004 + n * 0.002); sc.buzz(30 + n * 15);
      });
      // And the fourth: it goes.
      once("burst", burst, () => {
        play("stomp_crunch", 1); play("gore_burst", 1); play("head_splat", 0.8); play("bodyfall", 0.5);
        if (sc.textures.exists("fx-headburst")) {
          if (!sc.anims.exists("headburst")) sc.anims.create({ key: "headburst", frames: sc.anims.generateFrameNumbers("fx-headburst", { start: 0, end: 11 }), frameRate: 16 });
          const Pj = sc.P, fx = sc.add.sprite(Math.round(Pj.sx(h.x, h.y)), Math.round(Pj.sy(h.x, h.y) - Pj.S * 0.25), "fx-headburst", 0).setDepth(1e6 - 1).setScale(2.6 * (Pj.S / 32));
          fx.play("headburst"); fx.once("animationcomplete", () => fx.destroy());
        }
        for (let i = 0; i < 9; i++) { const an = (i / 9) * Math.PI * 2; sc.spray(h.x, h.y, 0.25, Math.cos(an), Math.sin(an), 12, 2.4); sc.shards(h.x, h.y, 0.4, Math.cos(an), Math.sin(an), 14, false); }
        sc.spray(h.x, h.y, 0.3, -0.5, 0.85, 44, 3.2);
        sc.gibs(h.x, h.y, 38);
        // (Not a lake: at this distance a two-metre pool filled half the picture and hid the lion in it. Film, 4 Dec.)
        sc.pools.push({ x: h.x, y: h.y, r: 0.15, max: 1.1, grow: 1.2 });
        sc.cameras.main.shake(320, 0.014); sc.buzz([70, 30, 140]); sc.hitStopUntil = performance.now() + 140;
        sc.s.stadium!.flags.riotLionHead = 1;
      });
      once("say5", burst + 250, () => sc.boothView?.cue("riot_burst"));
      once("cheer", burst + 600, () => { play("goal_roar", 0.8); play("chant_eng", 0.7); });
      // The neck, for a second or two.
      [380, 760, 1180].forEach((ms, i) => once(`neck${i}`, burst + ms, () => { if (i === 0) play("gore_spurt", 0.7); sc.spray(h.x, h.y, 0.2, -0.3, 0.9, 12 - i * 3, 1.5 - i * 0.3); }));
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
    // The lion's plastic eye: out of the burst, two bounces towards us, and it lies there looking up.
    if (a.head && a.stampAt !== undefined) {
      const tb = t - (a.stampAt + STAMP_FIRST + (STAMPS - 1) * STAMP_GAP) / 1000;
      if (tb > 0) {
        const k = 1 - Math.exp(-tb * 1.7), ex = a.head.x + 1.5 * k, ey = a.head.y + 1.9 * k, ez = 0.07 + 1.1 * Math.abs(Math.sin(tb * 5.2)) * Math.exp(-tb * 2.2);
        at?.(ex, ey, 0.5);
        const x = sx(ex, ey), y = sy(ex, ey, ez), roll = tb < 2.4 ? tb * 9 : 21.6;
        g.fillStyle(0x000000, 0.25).fillEllipse(sx(ex, ey), sy(ex, ey), 7 * u, 3 * u);
        g.fillStyle(0x1a1208, 1).fillCircle(x, y, 4.4 * u).fillStyle(0xfdfbf2, 1).fillCircle(x, y, 3.6 * u);
        g.fillStyle(0x15171a, 1).fillCircle(x + Math.cos(roll) * 1.5 * u, y + Math.sin(roll) * 1.2 * u - 0.3 * u, 1.7 * u);
        at?.(mid.x, mid.y + 9, 0.2);
      }
    }
    // The glass: in his fist from the moment he turns, until it is in the man's face.
    const tg = t * 1000 - this.T.glass;
    if (tg > 2300 - this.T.glass && tg < 700) {
      // (Up in his fist while he sings; down and across as he turns.)
      const k = Math.max(0, Math.min(1, (tg - 350) / 350)), up = Math.max(0, Math.min(1, -tg / 400)), gx = a.c.x + 0.34 + k * 0.42 + up * 0.08, gy = a.c.y + 0.06, gz = 1.3 + up * 0.5 + 0.25 * Math.sin(Math.min(1, Math.max(0, (tg + 300) / 650)) * Math.PI) * (1 - up);
      const x = sx(gx, gy), y = sy(gx, gy, gz);
      at?.(gx, gy, 0.3);
      g.fillStyle(0x1a1208, 1).fillRect(x - 2.6 * u, y - 4.6 * u, 5.2 * u, 8.2 * u);
      g.fillStyle(0xd9a441, 1).fillRect(x - 1.9 * u, y - 2.6 * u, 3.8 * u, 5.5 * u).fillStyle(0xf6f1df, 1).fillRect(x - 1.9 * u, y - 3.9 * u, 3.8 * u, 1.5 * u);
      at?.(mid.x, mid.y + 9, 0.2);
    }
    const TT = this.T.tits, dm = t * 1000 - TT, P = this.sc.finale.puppets, pg = P.get(this.sc.pc?.id ?? "");
    // A bar across a chest: placed from the figure's own picture (where it is on the screen, and how big), so it is
    // on the chest in the flat picture and in the 3D one alike. (Placed by height off the ground, it sat across the
    // women's faces in 3D.)
    // (Where on the figure: a fixed height above its waistband in the frame it is showing, so it stays on the chest
    // whichever way the figure faces and however it jumps.)
    const bar = (id: string, on: { up: number; row: number; w: number; h: number }, bob = 0) => {
      const sp = this.sc.spritePool.get(id), pp = P.get(id);
      if (!sp || !sp.visible || !pp) return;
      at?.(pp.x, pp.y, 0.35);
      // (Blue anywhere else, a shirt's trim or one half over her head, is not a waistband: then the usual row.)
      const found = this.waistOf(sp), wb = found && Math.abs(found.y - on.up - on.row) <= 7 ? found : null;
      const row = wb ? wb.y - on.up : on.row, cx = wb ? wb.x : sp.displayOriginX;
      const k = Math.abs(sp.scaleY), b = Math.max(1, Math.round(k * 0.9)), w = on.w * k, hh = on.h * k;
      const x = Math.round(sp.x + (cx - sp.displayOriginX) * k * (sp.flipX ? -1 : 1) - w / 2), y = Math.round(sp.y + (row - sp.displayOriginY) * k - hh / 2 + bob);
      g.fillStyle(0xffffff, 1).fillRect(x - b, y - b, w + 2 * b, hh + 2 * b);
      g.fillStyle(0x000000, 1).fillRect(x, y, w, hh);
    };
    // The players: each shirt goes up in the air as it comes off, and the bar is across his chest before it lands.
    const TP = this.T.players, tms = t * 1000;
    a.men.forEach((m, i) => {
      const off = TP + 900 + i * 320, ds = tms - off, pp = P.get(m.id);
      if (!pp || ds < 0 || !this.menBare.has(m.id)) return;
      if (ds < 950) { const k = ds / 950, tx = sx(pp.x, pp.y) + (i % 2 ? -11 : 11) * u * k, ty = sy(pp.x, pp.y, 1.5 + 3.4 * Math.sin(k * Math.PI)), w = 9 + 2 * Math.sin(k * 14); at?.(pp.x, pp.y, 0.3); g.fillStyle(0xffffff, 1).fillRect(tx - (w / 2) * u, ty - 3 * u, w * u, 6 * u).fillStyle(0x1b2a6b, 1).fillRect(tx - (w / 2) * u, ty - 3 * u, w * u, 1.2 * u); }
      bar(m.id, CHEST.man);
    });
    // The manager, come on from the touchline to say his piece: a picture of his own (he is nobody in the day).
    this.paintGaffer(tms, sx, sy);
    at?.(mid.x, mid.y + 9, 0.2);
    // The scene before the glass: the tops go up, the bars come down, and then the milk.
    if (TT >= 0 && dm >= 3100) {
      const girls = this.girls.map((id) => P.get(id)).filter((p): p is NonNullable<typeof p> => !!p);
      const men = a.fans.filter((f) => f.girl === undefined && f.id !== a.victim).slice(0, 7).map((f) => P.get(f.id)).filter((p): p is NonNullable<typeof p> => !!p);
      const targets = [...(pg ? [pg] : []), ...men];
      const spraying = dm >= 6900 && t * 1000 < this.T.glass - 300, wet = Math.max(0, Math.min(1, (dm - 6900) / 1800));
      girls.forEach((gp, gi) => {
        at?.(gp.x, gp.y, 0.35);
        const bob = Math.sin(t * 9 + gi) * 0.6 * u;
        // (The bar is there from the moment the shirt is past it; the shirt goes up in the air once it is off.)
        const ds = dm - 2500 - gi * 180;
        if (ds < 620) return;
        if (ds >= 1000 && ds < 1900) { const k = (ds - 1000) / 900, tx = sx(gp.x, gp.y) + (gi ? -9 : 9) * u * k, ty = sy(gp.x, gp.y, 1.4 + 3.2 * Math.sin(k * Math.PI)); g.fillStyle(gi ? 0xd7263d : 0xffffff, 1).fillRect(tx - 5 * u, ty - 3 * u, 10 * u, 6 * u); }
        bar(this.girls[gi], CHEST.woman, bob);
        if (spraying) for (let j = 0; j < 2; j++) {
          // Two jets each, swept back and forth across the lads: a stream that thins as it goes and breaks into drops.
          const tg = targets[Math.floor((t * 1.7 + gi * 2 + j * 3) % Math.max(1, targets.length))] ?? pg;
          if (!tg) continue;
          const sw = Math.sin(t * 6 + gi + j * 2) * 0.5, N = 34, flow = (t * 9) % 1;
          for (let n = 0; n <= N; n++) {
            const k = (n + flow) / (N + 1), px = gp.x + (j ? 0.16 : -0.16) + (tg.x + sw - gp.x) * k, py = gp.y + (tg.y - gp.y) * k, pz = 1.22 + (0.35 + j * 0.15) * k + 2.2 * k * (1 - k);
            // (Past three-quarters of the way it is drops, with gaps between.)
            if (k > 0.72 && (n + Math.floor(t * 9)) % 3 === 0) continue;
            const r = (2.5 - 1.2 * k) * u * (1 + 0.18 * Math.sin(n * 1.7 + t * 30));
            g.fillStyle(0xd9d4c2, 0.55).fillCircle(sx(px, py) + 0.5 * u, sy(px, py, pz) + 0.7 * u, r * 1.08);
            g.fillStyle(0xfbf8ee, 0.96).fillCircle(sx(px, py), sy(px, py, pz), r);
            if (n % 3 === 0) g.fillStyle(0xffffff, 1).fillCircle(sx(px, py) - 0.6 * u, sy(px, py, pz) - 0.6 * u, r * 0.4);
          }
          // Where it lands: a burst of drops off his face, thrown outward and falling.
          for (let n = 0; n < 12; n++) {
            const ph = (t * 3.2 + hash(n, gi * 7 + j)) % 1, an = hash(n, gi * 5 + j + 3) * 6.3, r = 0.08 + ph * 0.5, hx = tg.x + sw + Math.cos(an) * r, hz = 1.5 + Math.sin(an) * r * 0.8 + 0.5 * ph - 1.3 * ph * ph;
            g.fillStyle(0xfbf8ee, 0.95 * (1 - ph * 0.6)).fillCircle(sx(hx, tg.y), sy(hx, tg.y, hz), (1.9 - ph) * u);
          }
          // And it gathers on the grass under him.
          const key = `milk${Math.round(tg.x * 4)}_${Math.round(tg.y * 4)}`;
          if (!a.done.has(key)) { a.done.add(key); this.sc.pools.push({ x: tg.x + (hash(gi, j + 60) - 0.5) * 0.4, y: tg.y + 0.18, r: 0.08, max: 0.55 + hash(gi, j + 61) * 0.3, grow: 0.22, milk: true }); }
        }
      });
      // Soaked: it runs off them for the rest of the film.
      if (wet > 0) targets.forEach((tp, i) => {
        at?.(tp.x, tp.y, 0.36);
        // Runs of it down him, each a long drop with a bright head, and a sheen on his chest.
        for (let n = 0; n < Math.round(16 * wet); n++) {
          const dx = (hash(i * 13 + n, 21) - 0.5) * 0.62, z0 = 0.55 + hash(i * 13 + n, 22) * 1.1, fall = ((t * (0.35 + hash(i * 13 + n, 23) * 0.5)) % 1) * 0.45, x0 = sx(tp.x + dx, tp.y), y0 = sy(tp.x + dx, tp.y, z0 - fall);
          g.fillStyle(0xfbf8ee, 0.55).fillEllipse(x0, y0 - 2.2 * u, 1.3 * u, 5 * u);
          g.fillStyle(0xffffff, 0.95).fillCircle(x0, y0, 1.25 * u);
        }
      });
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

  /** The top of the shorts or jeans in the frame a figure is showing (cell pixels: its row, and the middle of it
   *  across), read off the picture once per frame and kept. */
  private waists = new Map<string, { x: number; y: number } | null>();
  private sheets = new Map<string, ImageData | null>();
  private waistOf(sp: Phaser.GameObjects.Sprite): { x: number; y: number } | null {
    const f = sp.frame, id = `${sp.texture.key}:${f.name}`;
    const got = this.waists.get(id);
    if (got !== undefined) return got;
    let out: { x: number; y: number } | null = null;
    try {
      let d = this.sheets.get(sp.texture.key);
      if (d === undefined) {
        const src = sp.texture.getSourceImage() as HTMLImageElement | HTMLCanvasElement;
        const cv = document.createElement("canvas"); cv.width = src.width; cv.height = src.height;
        const cx = cv.getContext("2d", { willReadFrequently: true })!;
        cx.drawImage(src, 0, 0);
        d = cx.getImageData(0, 0, cv.width, cv.height);
        this.sheets.set(sp.texture.key, d);
      }
      // (Navy or denim: blue well over red. The first row with a few of them, from the top, is the waistband.)
      for (let y = 0; d && y < f.cutHeight && !out; y++) {
        let n = 0, sum = 0;
        for (let x = 0; x < f.cutWidth; x++) {
          const i = ((f.cutY + y) * d.width + f.cutX + x) * 4, r = d.data[i], g = d.data[i + 1], bl = d.data[i + 2];
          if (d.data[i + 3] > 200 && bl > r + 25 && bl >= g) { n++; sum += x; }
        }
        if (n >= 4) out = { x: sum / n + 0.5, y };
      }
    } catch { this.sheets.set(sp.texture.key, null); }
    this.waists.set(id, out);
    return out;
  }

  /** One line of the film's dialogue under the picture, with who is saying it (or none). */
  private say(l: Line | null): void {
    if (l === this.capOf) return;
    this.capOf = l;
    let e = this.cap;
    if (!l) { if (e) e.style.display = "none"; return; }
    if (!e) {
      e = this.cap = document.createElement("div");
      e.id = "apCap";
      Object.assign(e.style, { position: "absolute", left: "50%", bottom: "max(1.4vh, env(safe-area-inset-bottom, 0px))", transform: "translateX(-50%)", zIndex: "5", width: "min(94vw, 560px)", boxSizing: "border-box", padding: "5px 10px 7px",
        background: "rgba(0,0,0,.82)", border: "2px solid #000", textAlign: "center", pointerEvents: "none", color: "#fff" });
      const n = document.createElement("div"), x = document.createElement("div");
      Object.assign(n.style, { font: "700 13px/1.2 var(--display)", letterSpacing: ".08em", textTransform: "uppercase" });
      Object.assign(x.style, { font: '600 17px/1.22 "Barlow", system-ui, sans-serif', marginTop: "1px" });
      e.append(n, x);
      (document.getElementById("cineCap")?.parentElement ?? document.body).appendChild(e);
    }
    const [n, x] = [e.children[0] as HTMLElement, e.children[1] as HTMLElement];
    n.textContent = l.who; n.style.color = l.col; x.textContent = `“${l.text}”`;
    e.style.display = "";
  }
  /** For a test session: the line that is up, if one is. */
  get said(): { who: string; text: string } | null { return this.capOf ? { who: this.capOf.who, text: this.capOf.text } : null; }

  /** Scronson Flabbergast. He walks on as the first shirt comes off, says his two lines to the players, and stays. */
  private paintGaffer(tms: number, sx: (x: number, y: number) => number, sy: (x: number, y: number, z?: number) => number): void {
    const a = this.act, sc = this.sc, TP = this.T.players;
    if (!a?.h || TP < 0 || tms < TP - 400) { this.gaffer?.setVisible(false); return; }
    const ref = sc.spritePool.get(a.men[0]?.id ?? "");
    if (!ref) return;
    const key = sc.bank.variant("fan", GAFFER);
    let sp = this.gaffer;
    if (!sp || !sp.scene) sp = this.gaffer = sc.add.sprite(0, 0, `${key}-rot`, 2);
    const home = { x: a.h.x - 2.15, y: a.h.y + 0.45 }, from = { x: home.x - 7, y: home.y + 1.6 };
    const k = Math.max(0, Math.min(1, (tms - TP + 400) / 3200)), x = from.x + (home.x - from.x) * k, y = from.y + (home.y - from.y) * k;
    // (Speaking, he jabs a finger at them; otherwise he stands with his arms by his sides, looking at them.)
    const mine = a.lines.find((l) => l.who === "Scronson Flabbergast" && tms >= l.at && tms < l.at + l.ms);
    const pup: Puppet = k < 1 ? { x, y, facing: 0, pose: "walk", k: 0 } : mine ? { x, y, facing: -0.2, pose: "punch", k: ((tms - mine.at) % 800) / 800 } : { x, y, facing: -0.2, pose: "stand", k: 0 };
    sp.setVisible(true).setDepth(ref.depth + 0.6).setScale(Math.abs(ref.scaleY) * 0.98).setAlpha(1).setFlipX(false);
    sc.finale.pose(sp, pup, key, "fan", Math.round(sx(x, y)), Math.round(sy(x, y, 0)));
  }

  /** A test session's way to the paper. */
  finishNow(): void { this.freeze = undefined; if (this.act) { this.act.t0 = performance.now() - 30000; this.act.endAt = 30000; } }
  private finish(): void {
    const a = this.act, sc = this.sc;
    if (!a) return;
    this.act = null; this.done = true;
    this.say(null); this.gaffer?.setVisible(false);
    document.removeEventListener("pointerdown", a.skip, true);
    sc.cine = null; document.body.classList.remove("cine");
    // (The last picture stays under the paper; the dark lifts once the paper is up.)
    const f = document.getElementById("fade");
    if (f) { f.classList.add("on", "mine"); setTimeout(() => f.classList.remove("on", "mine"), 500); }
  }
  /** A new day, a checkpoint: nothing of it left. */
  reset(): void { if (this.act) { document.removeEventListener("pointerdown", this.act.skip, true); this.act = null; this.sc.cine = null; document.body.classList.remove("cine"); } this.done = true; this.quiet = false; this.freeze = undefined; this.T = { ...T0 }; this.girls = []; this.bareAt = 0; this.menBare.clear(); this.say(null); if (this.gaffer?.scene) this.gaffer.destroy(); this.gaffer = null; document.body.classList.remove("after"); }
}
