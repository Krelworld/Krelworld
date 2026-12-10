// Hands-on quality (WP3): what the player's thumbs do, kept out of the scene file.
//
//  - Fight mode. A fist switch by the main button. On, every tap on a person is a blow (he walks in and
//    lands it), the main button is the blow at whoever he's squared up to, and holding either keeps him
//    swinging: the same man till he's down, then the next. No ring, no sheet, no list. It comes on by
//    itself when blows are traded and goes off again when it's quiet; switched on by hand, it stays on.
//  - One piece of passing writing at a time. Tips, ticks, cards and straps share one slot under the top
//    row; the newest takes it. The line over the main button gives way when two other things are talking.
//  - Ronson's orders (heel, guard, call back, let off), over the hand slot while he's yours.
import { knifeMove } from "../stadium/blades";
import type { Actor, Item } from "../core/types";
import { defOf, hasProp, pocketSlots } from "../core/items";
import { dispatch, LUNGE, ULTRA_LUNGE, possibleVerbs } from "../core/verbs";
import { lineOfSight } from "../stadium/nav";
import { can } from "../stadium/affordances";
import { doseAsk } from "../stadium/scheme_special";
import { incapacitated } from "../stadium/combat";
import { isSecurity } from "../stadium/security";
import { menOf } from "../stadium/jobs";
import { itemName, itemOptions, personName, type Option } from "../stadium/context";
import { icon, type StadiumScene } from "./stadium";
import { LEADS } from "../stadium/entries";
import { ITEM_TIPS, type ItemTarget } from "./itemhelp";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const short = (n: string) => n.replace(/ \(.*\)$/, "").split(" ").pop() ?? n;

/** How far off he'll go for somebody when the main button is the blow. */
const REACH = 6.5;
/** Seconds of quiet before a fight mode that came on by itself goes off again. */
const CALM_SECS = 7;
/** The rhythm of a held swing, in milliseconds. */
// (4 Dec, the fight film: punch, arm, arm, leg, leg, head in a second and a half, and nobody could say which was the
// stamp. A snap is a beat of its own now, and the boot is the longest thing in a fight: up, held, down, and a breath
// before the next man.)
const SWING_MS = 430, STAMP_MS = 1150, SNAP_MS = 540, KNIFE_MS = 300;
/** From the fist going back to the blow landing (the punch sheet's contact frame, at the view's PUNCH_MS). */
const WIND_MS = 110;
/** What the fist throws at a man out of reach rather than carrying over to him. */
const LOBBED = new Set(["brick", "bottle", "pint_glass"]);

export class Hands {
  constructor(private sc: StadiumScene) {}

  // ---------- Fight mode ----------
  combat = false;
  /** It came on by itself (blows were traded): it goes off again when things are quiet. */
  auto = false;
  private lastBlow = 0;
  /** In the middle of it: fight mode, and a blow in the last couple of seconds (nothing else is written then). */
  get fighting(): boolean { return this.combat && performance.now() - this.lastBlow < 2200; }
  /** A finger is down on the main button, or on somebody. */
  private hold: { who?: string } | null = null;
  private nextSwing = 0;
  private chain = 0;
  private told = false;

  setCombat(on: boolean, auto = false): void {
    if (on === this.combat) { if (on && !auto) this.auto = false; return; }
    this.combat = on; this.auto = on && auto; this.hold = null; this.chain = 0;
    this.lastBlow = performance.now();
    document.body.classList.toggle("combat", on);
    const b = $("combatBtn"); b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on));
    if (on) { this.sc.closeRing(); if (this.sc.sheetKind === "more" || this.sc.sheetKind === "item") this.sc.closeSheet(); }
    if (on && !this.told) { this.told = true; this.sc.hint("The fist always hits. Hold it to keep going; in a fight a tap on anyone is a blow."); }
  }

  /** Is fight mode on offer at all (not sat down, shut in somewhere, held in the cabin, driving, or out there in a kit)? */
  private allowed(): boolean {
    const sc = this.sc, pc = sc.pc, st = sc.s.stadium!;
    return !!pc && !pc.hiddenIn && !pc.seated && !st.custody && !st.recover && !st.ending && !sc.inCab() && !pc.fb;
  }
  /** Can he swing this instant? (A hand on his collar or a cut to something else holds the blows; the mode stays.) */
  private able(): boolean {
    const sc = this.sc;
    return this.allowed() && !sc.pc.heldBy && !sc.cine && !sc.sceneOn;
  }

  /** Is this man on his level, so a fist can reach him? Free Roam: the very same height (a man on a roof is not hit
   *  from the street). The story: the terracing does not count, only roofs and parachutes do. Each row of seats is its
   *  own height, so up in the stand the fist found only men on his own row: on films 26 and 28 the last fight went up
   *  the steps, the job's men a row above could not be hit, and the blows went into a fan sat beside him (four stars,
   *  the cabin, all three of the job's men still up). 10 Dec. */
  private level(a: Actor, lift: number): boolean {
    const pc = this.sc.pc;
    if (!this.sc.jobs || a.roof || pc.roof || a.chute || pc.chute) return this.sc.liftOf(a) === lift;
    return true;
  }

  /** Who the main button would hit: somebody standing within a few strides (the one he's facing, or the one
   *  he last tapped or hit, before the one who's merely nearest); failing that, a man on the floor at his feet. */
  target(): Actor | null {
    const sc = this.sc, pc = sc.pc, s = sc.s, st = s.stadium!, now = performance.now();
    if (!this.able()) return null;
    // Whoever he is laying into stays the target while he is still up and still about (owner, 3 Dec: the ring
    // "flickers wildly in big brawls, jumping between targets"). A blow locks him for a second and a half; the
    // ring itself holds whoever it last showed for a beat, so people shuffling past do not snatch it.
    if (this.lock && now < this.lock.until) {
      const a = s.actors[this.lock.id];
      if (a && !a.dead && !a.hiddenIn && !a.heldBy && !incapacitated(sc.w, a) && !a.effects.legBroken && this.level(a, sc.liftOf(pc)) && Math.hypot(a.x - pc.x, a.y - pc.y) < REACH + 1.2) return a;
      this.lock = null;
    }
    const fx = Math.cos(pc.facing), fy = Math.sin(pc.facing), lift = sc.liftOf(pc), fightId = sc.fight && performance.now() < sc.fight.until ? sc.fight.id : null;
    let best: Actor | null = null, bs = 1e9, floor: Actor | null = null, fd = 2.6;
    // (The story: while one of the job's men is up, the fist finds him before a man stood watching. Anyone can still be
    // hit: he is tapped, or he is the only one there. "Hit Dennis" came up with three of the job's men on him. Film, 10 Dec.)
    const mine = sc.jobs ? new Set(menOf(sc.w, sc.jobs).filter((a) => !incapacitated(sc.w, a)).map((a) => a.id)) : null;
    // (And while one of them is within the fist's reach it is one of them, or a man going for him, or the man he
    // tapped: the steward stood at his elbow took the first three blows of the last fight, and that was three stars
    // and the cabin with all three of the job's men still up. Film, 10 Dec.)
    const gang = !!mine && [...mine].some((id) => { const a = s.actors[id]; return !!a && !a.dead && !a.hiddenIn && this.level(a, lift) && Math.hypot(a.x - pc.x, a.y - pc.y) <= REACH; });
    for (const id in s.actors) {
      const a = s.actors[id];
      if (a.id === pc.id || a.hiddenIn || !a.npc || a.npc.job === "dog" || a.fb || !this.level(a, lift)) continue;
      const dx = a.x - pc.x, dy = a.y - pc.y, d = Math.hypot(dx, dy);
      // (On the floor: knocked out, dead, or awake with a broken leg.)
      if (incapacitated(sc.w, a) || a.effects.legBroken) { if (!a.splat && d < fd) { fd = d; floor = a; } continue; }
      // (In the first seconds of a line the fist finds anyone within twelve metres: he goes man to man.)
      if (a.dead || d > (sc.ultraWas ? 12 : REACH)) continue;
      // (Not a man through a wall: the bound is across open ground, and "Nobody in reach" came up over and over.)
      if (sc.ultraWas && d > LUNGE && !lineOfSight(pc.x, pc.y, a.x, a.y)) continue;
      // (The man squared up to him is the man the fist finds, not whoever is stood nearer: jobs.ts, the first film.)
      const onHim = a.npc.fight?.on === pc.id || (a.npc.retaliateOn === pc.id && (a.npc.retaliateAt ?? 0) > s.tick);
      // (While one of a job's men is in reach, the law is never what the fist finds unless he taps it, and the job's men
      // come before anybody else who has turned on him: on film 26 the last fight went up into the seats, a steward
      // came over, the fist found him, and it was three stars and the cabin with all three of the job's men up.)
      if (gang && !mine!.has(a.id) && sc.picked !== a.id && (!onHim || isSecurity(a))) continue;
      const score = d - 1.4 * ((dx * fx + dy * fy) / (d || 1)) - (sc.picked === a.id ? 3 : 0) - (fightId === a.id ? 2 : 0) - (onHim ? 4 : 0) - (mine?.has(a.id) ? (gang ? 7 : 3) : 0);
      if (score < bs) { bs = score; best = a; }
    }
    if (best) this.lock = { id: best.id, until: now + 450 };
    return best ?? floor;
  }
  /** In a fight, the man the next press would throw at (what is in his hand is for throwing, and the target is out
   *  of reach); else null. The crosshair shows only this, so it does not wander about the crowd. */
  throwMark(): Actor | null {
    const pc = this.sc.pc, held = pc.hand ? this.sc.s.items[pc.hand] : undefined;
    if (!held || !LOBBED.has(held.def)) return null;
    const t = this.target();
    return t && this.lobs(t) ? t : null;
  }
  /** Who the target is held on, and till when (see target()). */
  private lock: { id: string; until: number } | null = null;

  /** What the main button says in fight mode. */
  label(t: Actor | null): string {
    if (!t) return "Swing";
    const pc = this.sc.pc, held = pc.hand ? this.sc.s.items[pc.hand] : undefined, w = held && hasProp(held, "weapon");
    const km = w && hasProp(held!, "sharp") ? knifeMove(this.sc.w, pc, t, this.chain % 2 === 1) : null;
    if (km) return km === "gut" ? `Gut ${short(personName(t))}` : km === "throat" ? `Slit ${short(personName(t))}'s throat` : `Knife ${short(personName(t))} in the head`;
    if (w && LOBBED.has(held!.def) && this.lobs(t)) return `${held!.def === "brick" ? "Brick" : "Glass"} ${short(personName(t))}`;
    const fl = this.floorMove(t);
    if (fl) return fl === "snaparm" ? `Snap ${short(personName(t))}'s arm` : fl === "snapleg" ? `Snap ${short(personName(t))}'s leg` : `Stamp on ${short(personName(t))}`;
    // ("Hit referee": every other man on the button has a name. Critic, 10 Dec.)
    const nm = short(personName(t));
    return `${w ? (hasProp(held!, "sharp") ? "Stab" : "Hit") : "Hit"} ${/^[a-z]/.test(nm) ? "the " : ""}${nm}`;
  }

  /** A man on the floor within a stride who still has something to break or pull off. */
  private floorNear(): Actor | null {
    const sc = this.sc, pc = sc.pc;
    // (The one he has done most to already comes first: he finishes what he started, and the head comes off.)
    let best: Actor | null = null, bs = -1e9;
    for (const id in sc.s.actors) {
      const a = sc.s.actors[id];
      if (a.id === pc.id || a.hiddenIn || !a.npc || a.npc.job === "dog" || a.fb || a.splat) continue;
      if (!(incapacitated(sc.w, a) || a.effects.legBroken)) continue;
      const d = Math.hypot(a.x - pc.x, a.y - pc.y);
      if (d > 2.3) continue;
      const score = (a.effects.armBroken ? 3 : 0) + (a.effects.legBroken ? 3 : 0) - d;
      if (score > bs) { bs = score; best = a; }
    }
    return best;
  }

  /** What the fist does to a man on the floor: the boot on his head if he is out cold; if he is down but awake, his
   *  arm, his leg, then the boot. Null for a man on his feet. */
  floorMove(t: Actor | null): "snaparm" | "snapleg" | "stamp" | null {
    if (!t || t.splat) return null;
    const sc = this.sc, down = incapacitated(sc.w, t) || !!t.effects.legBroken;
    if (!down) return null;
    // (Ultra violence: no time for arms and legs. Straight to the head.)
    if (sc.ultraWas) return "stamp";
    // A man out cold: the boot, at once. (Owner, 4 Dec: "I'm not sure the snap arm/leg has much utility (stamping on
    // heads definitely does)"; held down in a ring of six it was eight snaps to two heads.) An arm or a leg is for a
    // man who can still use it: one sat up with a broken leg loses his arm first, and the third and fifth blows of a
    // run take them off a man on his feet (swing, below), where it stops him hitting back and stops him running.
    if (t.effects.ko > sc.s.tick || t.dead) return "stamp";
    if (!t.effects.armBroken) return "snaparm";
    if (!t.effects.legBroken) return "snapleg";
    return "stamp";
  }

  /** Is this man one to throw what is in his hand at: on his feet, and out of reach but not out of range. */
  private lobs(t: Actor): boolean {
    const pc = this.sc.pc, d = Math.hypot(t.x - pc.x, t.y - pc.y);
    return !(incapacitated(this.sc.w, t) || t.effects.legBroken) && !t.dead && d > 2.4 && d < 12;
  }

  /** One blow at this man: land it if he's in reach, walk in and land it if he's not; a stamp if he's down. */
  swing(t: Actor | null): void {
    const sc = this.sc, pc = sc.pc, now = performance.now();
    if (!this.able()) return;
    // (A run of blows is a run until he has stopped for a couple of seconds, however many presses it took.)
    if (now - this.lastBlow > 2500) this.chain = 0;
    this.lastBlow = now;
    if (!t) { // Nobody there: he swings at the air (so the button always answers).
      const wb0 = sc.weaponBlow(); sc.fp.punchAt = now; sc.lunge.set(pc.id, { dx: Math.cos(pc.facing), dy: Math.sin(pc.facing), at: now, wb: wb0 }); sc.audio.play("whoosh" as never, 0.5); this.nextSwing = now + (wb0 ? wb0.ms + 120 : SWING_MS); return;
    }
    // The follow-through: every third swing of a run, if there is a man on the floor at his feet, goes into him
    // (an arm, a leg, his head) and then it is back to whoever is standing. That is what keeps a brawl moving.
    const standing = !(incapacitated(sc.w, t) || t.effects.legBroken);
    // (With a blade out he does not leave a live man for a dead one's arm: the knife keeps to whoever is breathing.)
    const hand0 = pc.hand ? sc.s.items[pc.hand] : undefined, blade = !!hand0 && hasProp(hand0, "sharp");
    if (standing && this.chain % 2 === 1) { const fl0 = this.floorNear(); if (fl0 && !(blade && fl0.dead)) { this.chain++; t = fl0; } }
    // A head, a brick, a bottle or a glass in his hand and the next man out of reach: he throws it, hard.
    const held0 = pc.hand ? sc.s.items[pc.hand] : undefined;
    if (held0 && LOBBED.has(held0.def) && this.lobs(t)) {
      sc.picked = t.id; (sc as unknown as { throwAt: Actor | null }).throwAt = t; sc.throwNow(); sc.bark("lob", 1);
      this.chain++; this.nextSwing = now + SWING_MS; return;
    }
    sc.picked = t.id;
    if (!(incapacitated(sc.w, t) || t.effects.legBroken)) this.lock = { id: t.id, until: now + 1500 };
    const base = { actor: pc.id, target: { k: "actor" as const, id: t.id } }, d = Math.hypot(t.x - pc.x, t.y - pc.y);
    // A blade out: the belly, the throat, the top of the head, whichever he is offering.
    const km = held0 && hasProp(held0, "sharp") && hasProp(held0, "weapon") ? knifeMove(sc.w, pc, t, this.chain % 2 === 1) : null;
    if (km) {
      const action = { verb: "knife", ...base, arg: km };
      this.chain++;
      if (d < 1.7) { sc.pursue = null; sc.walkTo = null; sc.run({ label: "", priority: 1, action }); }
      else sc.setPursue({ id: t.id, kind: "opt", opt: { label: "", priority: 1, action }, until: now + (this.hold ? 1500 : 6000), path: [], pathAt: 0 });
      this.nextSwing = now + (km === "gut" ? KNIFE_MS : SWING_MS); return;
    }
    const fl = this.floorMove(t);
    if (fl) {
      // A man on the floor: an arm, a leg, then his head (to throw); with a head already in his hand, the boot.
      const action = fl === "snaparm" ? { verb: "snap", ...base, arg: "arm" } : fl === "snapleg" ? { verb: "snap", ...base, arg: "leg" } : { verb: "finish", ...base };
      if (d < 1.7) { sc.pursue = null; sc.run({ label: "", priority: 1, action }); }
      else sc.setPursue({ id: t.id, kind: fl, until: now + 5000, path: [], pathAt: 0 });
      this.nextSwing = now + (fl === "stamp" ? (sc.ultraWas ? 700 : STAMP_MS) : SNAP_MS); return;
    }
    if (t.splat) return;
    this.lock = { id: t.id, until: now + 1500 };
    this.chain++;
    const heavy = this.chain % 3 === 0 || sc.ultraWas;
    // On a man still on his feet: the third blow of a run breaks his arm (he stops hitting back), and if he is
    // somehow still up for the fifth, his leg goes and so does he. The haymaker is every third otherwise.
    const snap = sc.ultraWas ? "" : heavy && !t.effects.armBroken ? "arm" : this.chain % 5 === 0 && !t.effects.legBroken ? "leg" : "";
    if (snap && d <= LUNGE - 0.4) { sc.pursue = null; sc.walkTo = null; sc.run({ label: "", priority: 1, action: { verb: "snap", ...base, arg: snap } }); this.nextSwing = now + SWING_MS; return; }
    if (d <= (sc.ultraWas ? ULTRA_LUNGE : LUNGE) - 0.4) {
      sc.pursue = null; sc.walkTo = null;
      // The wind-up: the fist goes back first, and the blow is only struck as it comes through (the punch sheet's
      // fourth frame). Before, the man was on the floor before the arm went out (critic, 4 Dec).
      // (A weapon goes up and over first: the blow lands at its own contact frame, later and harder.)
      const l = d || 1, id = t.id, act0 = { verb: "strike", ...base, ...(heavy ? { arg: "haymaker" } : {}) }, wb = sc.weaponBlow();
      sc.lunge.set(pc.id, { dx: (t.x - pc.x) / l, dy: (t.y - pc.y) / l, at: now, wb }); sc.fp.punchAt = now; sc.windUpAt = now;
      window.setTimeout(() => { if (sc.s.actors[id] && this.able()) sc.run({ label: "", priority: 1, action: act0 }); }, wb ? wb.ms * wb.land : WIND_MS);
    }
    // (With a finger held down he gives up a man who's running after a second and a half and takes whoever's nearer.)
    else sc.setPursue({ id: t.id, kind: heavy ? "haymaker" : "punch", until: now + (this.hold ? 1500 : 6000), path: [], pathAt: 0 });
    // (On the rampage the next one comes sooner: a head, a bound, a head.)
    // (A weapon is heavier: the next one waits for this one to come all the way through.)
    const wbN = sc.weaponBlow();
    this.nextSwing = now + (wbN ? wbN.ms + (sc.ultraWas ? 40 : 120) : sc.ultraWas ? 300 : SWING_MS);
    const act = $("act"); act.classList.add("swing"); setTimeout(() => act.classList.remove("swing"), 110);
  }

  /** A finger went down on somebody in the picture. True if fight mode took it (no ring, no walking). */
  tapPerson(a: Actor, holdable: boolean): boolean {
    if (!this.combat || !this.able()) return false;
    const sc = this.sc;
    // The dead and the burst are for going through, dragging and worse: their ring, as ever.
    if (a.dead || a.splat || a.fb) return false;
    sc.closeRing();
    this.swing(a);
    if (holdable) this.hold = { who: a.id };
    return true;
  }
  /** The finger came up (anywhere). */
  release(): void { this.hold = null; }
  pressAct(): void { if (!this.combat) return; this.swing(this.target()); this.hold = {}; }

  /** The attack button went down. */
  attack(): void {
    if (!this.able()) return;
    this.sc.closeRing();
    if (!this.combat) this.setCombat(true, true);
    this.swing(this.target());
    this.hold = {};
  }

  // ---------- The weapon slot ----------
  // Beside the fist: what a blow will be made with. Fists, or any weapon he is carrying. A tap goes to the next.
  // It is not the hand slot: giving a weapon away, planting it or throwing it is still done from the bag.
  private weapons(): Item[] {
    const pc = this.sc.pc, s = this.sc.s;
    // (In a fixed order, whichever of them is in his hand, so that a tap always goes on to the next and round to fists.)
    return [pc.hand, ...pc.pockets].map((id) => (id ? s.items[id] : undefined)).filter((it): it is Item => !!it && hasProp(it, "weapon")).sort((p, q) => (p.id < q.id ? -1 : 1));
  }
  /** What the next blow uses: the weapon in his hand; else, unless he has chosen fists, the first that would do. */
  weaponNow(): Item | null {
    const pc = this.sc.pc, s = this.sc.s, held = pc.hand ? s.items[pc.hand] : undefined;
    if (held && hasProp(held, "weapon")) return held;
    if (s.stadium!.flags.fists) return null;
    return this.weapons().find((it) => it.def !== "knife") ?? null;
  }
  cycleWeapon(): void {
    const sc = this.sc, pc = sc.pc, s = sc.s, ws = this.weapons(), cur = this.weaponNow();
    const next = cur ? ws[ws.indexOf(cur) + 1] ?? null : ws[0] ?? null;
    if (!ws.length) { sc.hint("Fists. Anything you pick up that'll do for a weapon goes here."); return; }
    if (next) {
      dispatch(sc.w, { verb: "fists", actor: pc.id, arg: "off" });
      if (pc.hand !== next.id) dispatch(sc.w, { verb: "hold", actor: pc.id, item: next.id });
      sc.hint(`${itemName(next)}.`);
    } else {
      // Back to fists: the thing goes away if it will go in a pocket.
      const held = pc.hand ? s.items[pc.hand] : undefined;
      if (held && hasProp(held, "weapon")) { const r = dispatch(sc.w, { verb: "pocket", actor: pc.id, item: held.id }); if (!r.ok) { sc.hint(`Nowhere to put the ${itemName(held).toLowerCase()}. It stays in your hand.`); return; } }
      dispatch(sc.w, { verb: "fists", actor: pc.id, arg: "on" });
      sc.hint("Fists.");
    }
  }
  private weaponShown = "?";
  private weaponSlot(show: boolean): void {
    const b = $("weaponBtn");
    b.hidden = !show;
    if (!show) return;
    const w = this.weaponNow(), key = w ? w.def : "fist";
    if (key !== this.weaponShown) { this.weaponShown = key; b.innerHTML = w ? icon(w.def) : "FISTS"; b.setAttribute("aria-label", w ? itemName(w) : "Fists"); }
  }

  /** The fist waits this long before its next blow (a stamp or a snap is being looked at). */
  holdOff(ms: number): void { this.nextSwing = Math.max(this.nextSwing, performance.now() + ms); }

  /** A blow landed, his or theirs. */
  struck(byPc: boolean, hitPc: boolean): void {
    if (!byPc && !hitPc) return;
    this.lastBlow = performance.now();
    if (byPc) this.nextSwing = Math.max(this.nextSwing, performance.now() + SWING_MS);
    if (!this.combat && this.allowed()) this.setCombat(true, true);
  }

  /** Each frame, after the buttons have been worked out. */
  step(): void {
    const sc = this.sc, pc = sc.pc, now = performance.now();
    if (!pc) return;
    const able = this.able(), allowed = this.allowed();
    const btn = $("combatBtn");
    btn.hidden = !allowed || !!sc.ring || document.body.classList.contains("refmode");
    this.weaponSlot(!btn.hidden);
    if (this.combat) {
      if (!allowed) { this.setCombat(false); }
      else if (able) {
        // Held: keep swinging. The man under the finger while he's worth hitting, then whoever's next.
        if (this.hold && now >= this.nextSwing && pc.downUntil <= sc.s.tick && !(sc.pursue && now < sc.pursue.until)) {
          const held = this.hold.who ? sc.s.actors[this.hold.who] : null;
          const t = held && !held.hiddenIn && !held.splat && Math.hypot(held.x - pc.x, held.y - pc.y) < REACH + 2 ? held : this.target();
          this.swing(t);
        }
        // Came on by itself and it's gone quiet: off again.
        if (this.auto && !this.hold && now - this.lastBlow > CALM_SECS * 1000 && !sc.fightOn()) this.setCombat(false);
        // (On a job, with nobody left standing to hit: the fight is over, and the job's line and marker are back. It sat
        // red-edged over "Stamp on Tiago" for nine seconds with the line gone: critic, 9 Dec. The fist still stamps.)
        else if (this.auto && !this.hold && sc.jobs && now - this.lastBlow > 3200) { const t = this.target(); if (!t || incapacitated(sc.w, t) || t.effects.legBroken) this.setCombat(false); }
      }
    }
    // Somebody's coming for him and the switch is off: it beats, so he knows it's there.
    btn.classList.toggle("nudge", !this.combat && allowed && sc.fightOn());
    this.dogBar();
    this.quiet();
  }

  wire(): void {
    const sc = this.sc;
    // The fist is the attack button: down is a blow at whoever he is squared up to, held is blow after blow.
    // It never toggles anything and never does anything else (owner, 2 Dec).
    const fist = $("combatBtn");
    fist.addEventListener("pointerdown", (e) => { e.preventDefault(); sc.buzz(12); this.attack(); });
    for (const ev of ["pointerup", "pointercancel", "pointerleave"]) fist.addEventListener(ev, () => { if (this.hold && !this.hold.who) this.release(); });
    $("weaponBtn").addEventListener("click", () => { sc.audio.play("tap", 0.6); this.cycleWeapon(); });
    const act = $("act");
    act.addEventListener("pointerdown", () => { if (this.combat) { sc.buzz(10); this.pressAct(); } });
    for (const ev of ["pointerup", "pointercancel", "pointerleave"]) act.addEventListener(ev, () => { if (this.hold && !this.hold.who) this.release(); });
    for (const ev of ["pointerup", "pointercancel"]) window.addEventListener(ev, () => { if (this.hold?.who) this.release(); });
    window.addEventListener("blur", () => this.release());
    $("dogBar").addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest("button") as HTMLElement | null; if (b?.dataset.dog) this.dogOrder(b.dataset.dog); });
  }

  // ---------- The bag: two tabs, Items and Wardrobe ----------
  // Items: one tile each, at least 44 points, and a tap does the obvious thing with it at once. Food and
  // drink go down. Something you use on the world closes the bag with it in his hand and the places and
  // people it's for lit up: tap one. Anything else goes into his hand. Hold a tile down to drop it. No
  // lists of verbs, no "are you sure". Wardrobe (the scene's openWardrobe): him in the mirror and
  // everything that goes on a body; tap to put it on or take it off.
  tab: "items" | "wardrobe" = "items";
  tabs(on: "items" | "wardrobe" | "ideas"): string {
    // (Ideas is somewhere you look, not somewhere the bag opens next time.)
    if (on !== "ideas") this.tab = on;
    return `<div class="tabs"><button data-tab="items" aria-pressed="${on === "items"}">Items</button><button data-tab="wardrobe" aria-pressed="${on === "wardrobe"}">Wardrobe</button><button data-tab="ideas" aria-pressed="${on === "ideas"}">Ideas</button><span class="cash">£${this.sc.pc.money}</span><button class="x" data-close="1" aria-label="Close">✕</button></div>`;
  }
  /** What a tap on this thing does, in a word or two, and how. */
  obvious(it: Item): { say: string; go: "eat" | "use" | "hold" | "opt" | "phone"; opt?: Option } {
    const sc = this.sc, pc = sc.pc, def = defOf(it), inHand = pc.hand === it.id;
    if (it.def === "knife") { const o = itemOptions(sc.w, pc, it)[0]; return { say: inHand ? "Put it away" : "Get it out", go: "opt", opt: o }; }
    // At an open pipe, the bag goes in the pipe (how much is asked: stadium.ts openDose), not up his nose.
    const dz = it.def === "powder" ? doseAsk(sc.w, pc) : null;
    if (dz) return { say: "Put it in the pipe", go: "opt", opt: { label: "pipe", priority: 1, action: { verb: "scheme", actor: pc.id, arg: dz.arg } } };
    if (it.def === "powder" && possibleVerbs(sc.w, { actor: pc.id }).includes("line")) return { say: "Do a line", go: "opt", opt: { label: "line", priority: 1, action: { verb: "line", actor: pc.id } } };
    if (it.def === "radio") { const o = itemOptions(sc.w, pc, it).find((x) => x.action?.verb === "radio"); if (o) return { say: /dealt/.test(o.label) ? "Call it in" : "Send them away", go: "opt", opt: o }; }
    if (can(it, "consume")) return { say: def.props.includes("food") ? "Eat it" : "Drink it", go: "eat" };
    // (The word on the tile is the verb: what it does to whatever he taps next.)
    const verb = can(it, "show") ? "Show it" : can(it, "spike") ? "Slip it in" : can(it, "throw") || can(it, "smash") ? "Throw it" : can(it, "plant") ? "Plant it" : can(it, "give") ? "Give it" : "";
    if (verb || (can(it, "tool") && !["rifle", "parachute", "whistle"].includes(it.def))) return { say: verb || "Use it", go: "use" };
    return { say: inHand ? "In your hand" : "Take it out", go: "hold" };
  }
  openItems(): void {
    const sc = this.sc, s = sc.s, pc = sc.pc;
    sc.pt?.bag();
    const items = [pc.hand, ...pc.pockets].filter((x): x is string => !!x).map((id) => s.items[id]).filter((it) => it && !defOf(it).slot);
    const tiles = items.map((it) => {
      const o = this.obvious(it), left = it.uses ?? 4, extra = it.def === "ticket" ? (it.void ? " (cancelled)" : it.used ? " (scanned)" : "") : it.spiked ? " (spiked)" : it.def === "powder" ? ` (${left} line${left === 1 ? "" : "s"} left)` : "";
      return `<button class="tile${pc.hand === it.id ? " hand" : ""}" data-tile="${it.id}" data-def="${it.def}">${pc.hand === it.id ? "<s>In hand</s>" : ""}${icon(it.def)}<b>${esc(itemName(it))}${extra}</b><i>${esc(o.say)}</i></button>`;
    }).join("");
    const worn = [pc.hand, ...pc.pockets, ...Object.values(pc.worn)].filter((x): x is string => !!x).filter((id) => s.items[id] && defOf(s.items[id]).slot).length;
    // (Owner, 4 Dec: "way more slots. Like maybe you can scroll through it left to right": two rows that run off to
    // the right, every slot drawn, the empty ones as outlines, so how much room there is can be seen.)
    const room = pocketSlots(pc) + 1, empty = Math.max(0, room - items.length);
    const blanks = `<span class="tile none" aria-hidden="true"><span class="ico"></span></span>`.repeat(empty);
    sc.sheet("bag", `${this.tabs("items")}<div class="tiles strip">${tiles}${blanks}</div><p class="dim foot">${items.length ? "Tap to use" : `Nothing on you but your clothes${worn ? " (they're in Wardrobe)" : ""}`} · ${items.length} of ${room}${room > 8 ? " · swipe for more" : ""}</p>`, false);
    // Held down: dropped, there and then (the secondary thing; no menu for it).
    for (const b of document.querySelectorAll<HTMLElement>("#sheet .tile")) {
      let timer = 0;
      const id = b.dataset.tile!;
      // (Only what dropping does something with: food for the dog, or a thing too big to pocket.)
      const it0 = s.items[id], droppable = !!it0 && (defOf(it0).props.includes("food") || defOf(it0).size !== "small");
      b.addEventListener("pointerdown", () => { clearTimeout(timer); if (droppable) timer = window.setTimeout(() => { b.dataset.dropped = "1"; this.drop(id); }, 520); });
      for (const ev of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(ev, () => clearTimeout(timer));
    }
  }
  /** Ideas (owner, 3 Dec: "some way of seeing ideas and what to do with items that's intuitive and not too much of
   *  a text dump"): what he has on him and what each is for, a line apiece; then the ways in he has heard about, a
   *  line apiece, newest first. Tap a thing to get it out (where it works lights up); tap a way in to be shown it.
   *  Nothing he hasn't got or hasn't heard is listed, so it is never long. `fresh`: the one just had, at the top. */
  openIdeas(fresh?: string): void {
    const sc = this.sc, s = sc.s, pc = sc.pc, st = s.stadium!;
    const seen = new Set<string>();
    const mine = [pc.hand, ...pc.pockets, ...Object.values(pc.worn)].filter((x): x is string => !!x).map((id) => s.items[id])
      .filter((it) => it && ITEM_TIPS[it.def] && !seen.has(it.def) && !!seen.add(it.def));
    const first = (t: string) => t.split(/(?<=[.!?])\s+/)[0];
    const rows: { key: string; html: string }[] = mine.map((it) => ({ key: `item:${it.def}`,
      html: `<button class="idea" data-idea="${it.id}">${icon(it.def)}<span><b>${esc(itemName(it))}</b>${esc(ITEM_TIPS[it.def])}</span></button>` }));
    if (!st.admitted) {
      const heard = LEADS.filter((l) => st.flags[`lead_${l.id}`]).sort((a, b) => st.flags[`lead_${b.id}`] - st.flags[`lead_${a.id}`]).slice(0, 6);
      for (const l of heard) {
        const on = sc.tracked?.kind === "lead" && sc.tracked.id === l.id;
        rows.push({ key: `lead:${l.id}`, html: `<button class="idea lead" data-track="lead:${l.id}"><i class="bulb">!</i><span><b>${esc(l.title)}</b>${esc(first(l.how))}</span><em>${on ? "Showing" : "Show me"}</em></button>` });
      }
    }
    rows.sort((a, b) => (a.key === fresh ? -1 : b.key === fresh ? 1 : 0));
    const html = rows.map((r) => (r.key === fresh ? r.html.replace('class="idea', 'class="idea new') : r.html)).join("");
    sc.sheet("bag", `${this.tabs("ideas")}<div class="ideas">${html || `<p class="dim">Nothing yet. Pick things up. Listen to what people say.</p>`}</div>`, false);
  }
  /** A thing tapped in Ideas: out it comes, and where it would be some use lights up. (Clothes: to the wardrobe.) */
  useIdea(id: string): void {
    const sc = this.sc, pc = sc.pc, it = sc.s.items[id];
    if (!it || it.loc.k === "gone") return;
    if (defOf(it).slot) { sc.openBag("wardrobe"); return; }
    if (pc.hand !== id) { const r = dispatch(sc.w, { verb: "hold", actor: pc.id, item: id }); if (!r.ok) { sc.audio.play("nope", 0.8); if (r.reason) sc.hint(r.reason); return; } }
    sc.audio.play("tap", 0.7);
    sc.closeSheet();
    if (ITEM_TIPS[it.def]) sc.hint(ITEM_TIPS[it.def]);
  }
  private drop(id: string): void {
    const sc = this.sc, it = sc.s.items[id];
    if (!it) return;
    const r = dispatch(sc.w, { verb: "drop", actor: sc.pc.id, item: id });
    if (!r.ok) { sc.audio.play("nope", 0.8); sc.hint(r.reason ?? "Can't drop that here"); } else { sc.audio.play("tap", 0.7); sc.buzz(20); }
    if (sc.sheetKind === "bag") this.openItems();
  }
  /** A tile was tapped: the obvious thing, now. */
  useTile(id: string, el?: HTMLElement): void {
    const sc = this.sc, pc = sc.pc, it = sc.s.items[id];
    if (el?.dataset.dropped || !it || it.loc.k === "gone") return;
    const o = this.obvious(it);
    const fail = (why?: string) => { sc.audio.play("nope", 0.8); if (why) sc.hint(why); };
    if (o.go === "phone") { sc.openPhone(); return; }
    if (o.go === "eat") {
      const drink = defOf(it).props.includes("liquid");
      const r = dispatch(sc.w, { verb: "consume", actor: pc.id, item: id });
      if (!r.ok) fail(r.reason); else sc.audio.play(drink ? "gulp" : "munch", 0.9);
      this.openItems(); return;
    }
    if (o.go === "opt" && o.opt?.action) {
      const r = dispatch(sc.w, o.opt.action);
      if (!r.ok) { fail(r.reason); this.openItems(); return; }
      sc.audio.play("tap", 0.7);
      if (o.opt.action.verb === "radio" || o.opt.action.verb === "line") sc.closeSheet(); else this.openItems();
      return;
    }
    if (o.go === "use") { sc.closeSheet(); sc.startUse(id); return; }
    if (pc.hand !== id) { const r = dispatch(sc.w, { verb: "hold", actor: pc.id, item: id }); if (!r.ok) { fail(r.reason); return; } }
    sc.audio.play("tap", 0.7);
    sc.closeSheet();
    if (ITEM_TIPS[it.def]) sc.hint(ITEM_TIPS[it.def]);
  }
  /** While he's choosing where to use the thing in his hand: the people it could go to, lit like the places. */
  peopleFor(it: Item): ItemTarget[] {
    const sc = this.sc, pc = sc.pc, s = sc.s;
    const toAnyone = can(it, "give") || can(it, "plant") || can(it, "throw"), toStaff = can(it, "show");
    if (!toAnyone && !toStaff) return [];
    const out: { t: ItemTarget; d: number }[] = [];
    for (const id in s.actors) {
      const a = s.actors[id];
      if (a.id === pc.id || !a.npc || a.npc.job === "dog" || a.hiddenIn || a.dead || a.downUntil > s.tick || a.seated) continue;
      if (!toAnyone && !["turnstile", "doorguard", "steward", "police"].includes(a.npc.job)) continue;
      const d = Math.hypot(a.x - pc.x, a.y - pc.y);
      if (d < 10) out.push({ t: { x: a.x, y: a.y, label: personName(a) }, d });
    }
    return out.sort((p, q) => p.d - q.d).slice(0, 5).map((o) => o.t);
  }

  // ---------- Ronson's orders ----------
  // While he's yours: Guard (he goes for anyone who lays a hand on Grozz), Get (set him on the man named on
  // the button), Let off; and once he's off or on somebody, Here (back onto the lead; a pie in the hand
  // always works). The lead itself is drawn by the scene.
  private dogKey = "";
  private dogSaid = new Set<string>();
  private dogFoe(): Actor | null {
    const sc = this.sc, pc = sc.pc, p = sc.picked ? sc.s.actors[sc.picked] : null;
    if (p && p.id !== pc.id && p.npc && p.npc.job !== "dog" && !p.dead && !p.hiddenIn && Math.hypot(p.x - pc.x, p.y - pc.y) < 18) return p;
    const t = this.target();
    return t && !incapacitated(sc.w, t) ? t : null;
  }
  private dogBar(): void {
    const sc = this.sc, pc = sc.pc, st = sc.s.stadium!, d = st.dog, el = $("dogBar"), dog = d ? sc.s.actors[d.id] : null;
    const free = !pc.heldBy && !pc.hiddenIn && !pc.seated && !st.custody && !st.recover && !st.ending && !sc.cine && !sc.sceneOn && !pc.fb && !sc.sheetKind && !sc.ring && !sc.huntPick;
    let key = "";
    if (d && dog && free) {
      if (d.state === "led") { const foe = this.dogFoe(); key = `led|${d.guard !== false ? 1 : 0}|${foe?.id ?? ""}`; }
      else if ((d.state === "loose" || d.state === "sicced") && Math.hypot(dog.x - pc.x, dog.y - pc.y) < 45) key = "off";
    }
    if (key === this.dogKey) return;
    this.dogKey = key;
    el.hidden = !key;
    if (!key) return;
    if (key === "off") el.innerHTML = `<button class="hit44" data-dog="here">Here!</button>`;
    else {
      const foe = this.dogFoe();
      el.innerHTML = `${foe ? `<button class="hit44" data-dog="get">Get ${esc(short(personName(foe)).slice(0, 10))}</button>` : ""}<button class="hit44${d!.guard !== false ? " on" : ""}" data-dog="guard">Guard</button><button class="hit44" data-dog="off">Let off</button><button class="hit44" data-dog="hunt">Hunt</button>`;
    }
  }
  private dogOrder(k: string): void {
    const sc = this.sc, pc = sc.pc, base = { actor: pc.id };
    if (k === "hunt") { sc.audio.play("tap", 0.6); sc.openHunt(); return; }
    const foe = k === "get" ? this.dogFoe() : null;
    const act = k === "guard" ? { verb: "guard", ...base } : k === "off" ? { verb: "release", ...base } : k === "here" ? { verb: "recall", ...base } : foe ? { verb: "sic", ...base, target: { k: "actor" as const, id: foe.id } } : null;
    if (!act) return;
    const r = dispatch(sc.w, act);
    sc.audio.play("tap", 0.6); sc.buzz(15);
    if (!r.ok) { sc.hint(r.reason ?? "He's not listening"); return; }
    // The first time each order is given, what it does (after that, the button's word is enough).
    const says: Record<string, string> = { guard: sc.s.stadium!.dog?.guard !== false ? "Ronson goes for anyone who lays a hand on you" : "Ronson's back at heel", get: "He mauls him, then comes back to you", off: "Off the lead: he goes for whoever's nearest", here: "Back onto the lead. A pie in your hand always works" };
    if (!this.dogSaid.has(k) || k === "guard") { this.dogSaid.add(k); sc.hint(says[k]); }
    this.dogKey = "?";
  }

  // ---------- One piece of passing writing at a time ----------
  private seen = new Map<Element, number>();
  private noteTop = 0; private noteN = 0; private noteUp = false;
  /** How far down the screen (CSS px) the top row and whatever is in the message slot reach: speech in the world stays below it. */
  bandBottom(): number { return Math.max(this.noteTop || 74, this.noteBottom); }
  private noteBottom = 0;
  /** Is something in the message slot just now? (Lesser labels in the world wait for it.) */
  get slotBusy(): boolean { return this.noteUp; }
  /** Who Ronson would be set on, for the mark over the man (only while he's on the lead). */
  dogMark(): Actor | null { const d = this.sc.s.stadium!.dog; return d?.state === "led" && this.dogKey.startsWith("led") ? this.dogFoe() : null; }
  private quiet(): void {
    const sc = this.sc, now = performance.now();
    // The slot sits just under the top row, however many lines the objectives chip is showing.
    if (this.noteN++ % 3 === 0) { const b = Math.round($("top").getBoundingClientRect().bottom + 6); if (b > 20 && b !== this.noteTop) { this.noteTop = b; document.documentElement.style.setProperty("--note-top", `${b}px`); } }
    const up: HTMLElement[] = [];
    for (const id of ["hint", "chainStrap", "itemCard", "toast", "roomCard"]) { const el = $(id); if (el && !el.hidden) up.push(el); }
    for (const el of document.querySelectorAll<HTMLElement>(".ticked")) up.push(el);
    for (const el of up) if (!this.seen.has(el)) this.seen.set(el, now);
    for (const el of [...this.seen.keys()]) if (!up.includes(el as HTMLElement)) this.seen.delete(el);
    if (up.length > 1) {
      // (What he just caused keeps the slot for its first two seconds, whatever else turns up meanwhile.)
      const strap = up.find((el) => el.id === "chainStrap" && now - (this.seen.get(el) ?? now) < 2200);
      // (Nor does a clue tick land on a line that was marked as needing reading: "Down the pipe it goes", 5 Dec.)
      const held = up.find((el) => el.id === "hint" && now < sc.hintHold);
      const newest = strap ?? held ?? up.reduce((a, b) => ((this.seen.get(b) ?? 0) >= (this.seen.get(a) ?? 0) ? b : a));
      for (const el of up) if (el !== newest) { if (el.classList.contains("ticked")) el.remove(); else el.hidden = true; this.seen.delete(el); }
    }
    // Nothing in the slot while a sheet is open (it would lie across the sheet's own heading).
    // (Nor while picking who Ronson goes after: the banner says what to do, and it's the only thing that does.)
    if (sc.huntPick) for (const el of up) { if (el.classList.contains("ticked")) el.remove(); else el.hidden = true; this.seen.delete(el); }
    if (sc.sheetKind) for (const el of up) { if (el.id === "hint") continue; if (el.classList.contains("ticked")) el.remove(); else el.hidden = true; this.seen.delete(el); }
    const note = up.some((el) => el.isConnected && !el.hidden);
    this.noteUp = note;
    // (Where the slot's piece ends, measured: a three-line strap is taller than a one-line tip.)
    this.noteBottom = note ? Math.max(0, ...up.filter((el) => el.isConnected && !el.hidden).map((el) => el.getBoundingClientRect().bottom)) : 0;
    const ticker = $("ticker"), strip = $("custody");
    // The commentary card sits above the hand slot when there is one (it used to lie under the bag).
    if (this.noteN % 10 === 1) { const slot = window.innerWidth < 620 && [$("bagBtn"), $("useBtn")].some((el) => el && el.getClientRects().length > 0), bt = slot ? "calc(192px + env(safe-area-inset-bottom, 0px))" : ""; if (ticker.style.bottom !== bt) ticker.style.bottom = bt; }
    // (Nor does the commentary lie under the referee's row of rulings: the buttons are what he's there for.)
    const bar = $("refBar");
    let barred = false;
    if (bar && !bar.hidden && ticker.childElementCount > 0) { const a = ticker.getBoundingClientRect(), b = bar.getBoundingClientRect(); barred = b.height > 0 && a.bottom > b.top && a.top < b.bottom && a.right > b.left && a.left < b.right; }
    // (Two people talking at once is already two pieces: the tannoy and the commentary wait for them.)
    const want = note || barred || sc.talkN >= 2 ? "hidden" : "";
    if (ticker.style.visibility !== want) ticker.style.visibility = want;
    const tickerUp = !note && !barred && sc.talkN < 2 && ticker.childElementCount > 0;
    const stripUp = !strip.hidden && strip.classList.contains("strip");
    const world = sc.talkN > 0 || (sc.pcLine && sc.pcLine.until > now) || sc.boards.some((b) => b.visible);
    const pieces = (note ? 1 : 0) + (tickerUp ? 1 : 0) + (stripUp ? 1 : 0) + (world ? 1 : 0);
    // (The commentary card and the button's line share the bottom of the screen: where they would touch, the line waits.)
    const hint = $("actHint");
    let under = false;
    if (tickerUp && !hint.hidden) { const a = ticker.getBoundingClientRect(), b = hint.getBoundingClientRect(); under = b.width > 0 && a.right > b.left - 4 && a.left < b.right && a.bottom > b.top && a.top < b.bottom; }
    // (A thing just picked up or bought says what it does on its card: the button's line would say it twice.)
    const card = $("itemCard"), carded = !!card && !card.hidden;
    const hv = pieces >= 2 || this.combat || under || carded ? "hidden" : "";
    if (hint.style.visibility !== hv) hint.style.visibility = hv;
  }
}
