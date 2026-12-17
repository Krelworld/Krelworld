import { diffFor } from "../systems/difficulty";
import Phaser from "phaser";
import { synth } from "../audio/Synth";
import { TOUCH } from "../ui/TouchControls";
import { activeMods } from "../../data/historicalRevisions";
import { G } from "../G";
import { addWrist, wristLook } from "../gfx/Wrist";
import { perfCycle } from "../gfx/HD";
import { addCensorBar, censorRect } from "../gfx/Censor";
import { playerKey, sanmikYee } from "../gfx/sanmikForm";
import { CHARACTERS } from "../../data/characters";
import type { Player } from "./Player";
import { kd } from "../systems/kreddle";
import { isMobile } from "../mobile/flag";

/**
 * WONK YOUR THANG. Replaces the old Krezz Burst on the same button (R / WONK / LB) once the Wonk
 * meter is full. A mash mini-game: keep the gauge in the KREZZ ZONE long enough before time runs
 * out. Over the top = over-wonked, too little = under-wonked, just right = the white jet stream.
 */

import { OVER, fall, flap, gradeWonk, styledZone, styleGauge, sweetSpot, wonkForm, wonkStyleFor, zoneAt, WONK_LABEL, WONK_POWER, type Flappy, type WonkGrade } from "./wonkGrade";
import { padHeld } from "../systems/padbinds";
export { OVER, FLAP, GRAV, randomZone, flap, fall, styledZone, styleGauge, wonkStyleFor, zoneAt, WONK_STYLES } from "./wonkGrade";
export type { WonkZone, Flappy, WonkStyle } from "./wonkGrade";

export function startWonk(p: Player, now: number) {
  const w = p.world;
  const sc = w.sc;
  // a different wonk every time: the first one ever is gentle, later ones drift, go heavy or go floaty
  const nth = (G.s.flags.wonk_count as number | undefined) ?? 0;
  G.s.flags.wonk_count = nth + 1;
  // difficulty: a roomier (or tighter) zone and a longer (or shorter) clock
  const tm = diffFor(G.s).timing;
  const style0 = wonkStyleFor(nth);
  const style = tm === 1 ? style0 : { ...style0, width: style0.width * tm, time: Math.round(style0.time * tm) };
  const TIME = style.time;
  const Z0 = styledZone(style);
  let Z = Z0;
  let ZONE_LO = Z.lo;
  let ZONE_HI = Z.hi;
  const NEED = Z.need;
  // how high one flap carries this style's gauge (for grading form fairly whatever the physics)
  const ARC_S = (style.flap * style.flap) / (2 * style.grav);
  const fl: Flappy = styleGauge({ gauge: 0, vel: 0 }, style);
  let gauge = 0;
  let inZone = 0;
  // grading: time in the bright SWEET SPOT since you first reached the zone
  let SWEET = sweetSpot(Z);
  let sweet = 0;
  let entered = -1;
  let t = 0;
  let presses: number[] = [];
  let done = false;
  p.shieldUntil = Math.max(p.shieldUntil, now + TIME + 2500);
  // hazards that chase you (the Giant Mincer) wait while you're busy krezzing
  (sc as unknown as { wonkUntil?: number }).wonkUntil = now + TIME + 3000;
  w.hitStop(200);
  synth.charge();
  // each lad moans in their own register
  const pitch = ({ GRONNY: 0.75, KREZWONK: 0.85, KREBON: 0.9, KREZMAR: 0.95, SCROMBUS: 1, FLENKY: 1.05, MIKEY: 1.1, KREBLIS: 1.15, CRONGUS: 1.35 } as Record<string, number>)[p.id] ?? 1;
  let nextMoan = 0;

  // ---- the "cutscene"
  // (in first person it happens through your own eyes: gfx/fpSpecials.ts draws your arm and the bar; the gauge
  // goes over that picture, and the lad, his spotlight and his bar stay out of it)
  const fp = !!(sc as unknown as { fpView?: unknown; fpSide?: unknown }).fpView || !!(sc as unknown as { fpSide?: unknown }).fpSide;
  const ui = sc.add.container(0, 0).setScrollFactor(0).setDepth(fp ? 5600 : 3500);
  sc.events.emit("fp", "wonk-start");
  const dim = sc.add.rectangle(480, 270, 960, 540, 0x16001f, 0).setInteractive();
  ui.add(dim);
  sc.tweens.add({ targets: dim, fillAlpha: fp ? 0.42 : 0.82, duration: 200 });
  // pink spotlight and speed lines
  const stage: Phaser.GameObjects.GameObject[] = [sc.add.circle(320, 300, 170, 0xff4fa3, 0.18)];
  ui.add(stage[0]);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const ray = sc.add.rectangle(320 + Math.cos(a) * 230, 300 + Math.sin(a) * 230, 60, 3, 0xff9ad5, 0.35).setRotation(a);
    stage.push(ray);
    ui.add(ray);
  }
  // a SUPER_ sheet has no wonk row: wonk in his normal sheet instead (the real arm beats a stand-in wrist)
  const own = p.spr.texture.key;
  const base = playerKey(sc);
  const heroKey = sc.textures.exists(base) && !(sc.textures.get(own).customData as { char?: { wonk?: unknown } })?.char?.wonk ? base : own;
  const hero = sc.add.sprite(320, 300, heroKey, 0).setScale(5.5);
  ui.add(hero);
  // the real thing, when the art has it: his forearm down to the crotch, the hand going up and down under the bar
  const pump = perfCycle(hero, "wonk");
  let pumpPhase = 0;
  if (pump) hero.setFrame(pump[0]);
  // no art: a stand-in wrist going like the clappers under the bar
  const wr = censorRect(hero);
  const wrist = addWrist(sc, wr.x - wr.w * 0.08, wr.y - wr.h * 0.1, { ...wristLook(p.id, CHARACTERS as any), scale: 2.2 });
  ui.add(wrist.obj);
  if (pump) wrist.obj.setVisible(false);
  // keep it decent: the censor bar over the business end (and his hand), following him as he jiggles
  const bar = addCensorBar(sc, hero, { pad: 1 });
  ui.add(bar.obj);
  if (fp) {
    for (const o of [...stage, hero, wrist.obj]) (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(false);
    bar.obj.setAlpha(0);
  }
  const sweat: Phaser.GameObjects.Text[] = [];
  // (phones: a little right of centre, clear of the HUD's KREZZ / WONK lines beside the bars; src/game/mobile)
  const title = sc.add.text(isMobile() ? 548 : 480, 52, "WONK YOUR THANG", { fontFamily: "Impact, sans-serif", fontSize: "46px", color: "#ff9ad5", stroke: "#2a0030", strokeThickness: 8 }).setOrigin(0.5).setScale(0.2);
  ui.add(title);
  sc.tweens.add({ targets: title, scale: 1, duration: 300, ease: "Back.out" });
  const how = sc.add.text(480, 96, TOUCH.enabled ? "TAP to flap it up! Keep it in the KREZZ ZONE (bright middle = PERFECT)" : "TAP R / SPACE / CLICK / pad to flap it up! Keep it in the KREZZ ZONE (bright middle = PERFECT)", { fontFamily: "sans-serif", fontSize: "16px", color: "#ffffff", fontStyle: "bold" }).setOrigin(0.5);
  ui.add(how);
  // this time's twist, so a different-feeling wonk reads as deliberate
  if (style.name) {
    const twist = sc.add.text(480, 122, style.name, { fontFamily: "Impact, sans-serif", fontSize: "18px", color: style.id === "gentle" ? "#86efac" : "#fde68a", stroke: "#2a0030", strokeThickness: 5 }).setOrigin(0.5).setAlpha(0);
    ui.add(twist);
    sc.tweens.add({ targets: twist, alpha: 1, duration: 250, delay: 200 });
  }
  // gauge
  const GX = 640;
  const GY = 130;
  const GH = 330;
  ui.add(sc.add.rectangle(GX, GY + GH / 2, 64, GH + 8, 0x000000, 0.8).setStrokeStyle(3, 0xffffff, 0.8));
  const zoneR = sc.add.rectangle(GX, GY + GH * (1 - (ZONE_LO + ZONE_HI) / 2), 64, GH * (ZONE_HI - ZONE_LO), 0x22c55e, 0.35).setStrokeStyle(2, 0x86efac);
  ui.add(zoneR);
  // the sweet spot: hold it here for a PERFECT
  const sweetR = sc.add.rectangle(GX, GY + GH * (1 - (SWEET.lo + SWEET.hi) / 2), 64, GH * (SWEET.hi - SWEET.lo), 0x86efac, 0.45);
  const sweetLine = sc.add.rectangle(GX, GY + GH * (1 - (SWEET.lo + SWEET.hi) / 2), 70, 2, 0xffffff, 0.9);
  ui.add([sweetR, sweetLine]);
  ui.add(sc.add.rectangle(GX, GY + GH * (1 - (OVER + 1) / 2), 64, GH * (1 - OVER), 0xef4444, 0.5));
  const zoneLbl = sc.add.text(GX + 44, GY + GH * (1 - (ZONE_LO + ZONE_HI) / 2), "KREZZ\nZONE", { fontFamily: "Impact, sans-serif", fontSize: "18px", color: "#86efac", align: "left" }).setOrigin(0, 0.5);
  ui.add(zoneLbl);
  /** A drifting zone: move the bands to where it is now. */
  const moveZone = () => {
    Z = zoneAt(Z0, style, t);
    ZONE_LO = Z.lo;
    ZONE_HI = Z.hi;
    SWEET = sweetSpot(Z);
    const zy = GY + GH * (1 - (ZONE_LO + ZONE_HI) / 2);
    zoneR.setY(zy);
    zoneLbl.setY(zy);
    sweetR.setY(GY + GH * (1 - (SWEET.lo + SWEET.hi) / 2));
    sweetLine.setY(sweetR.y);
  };
  ui.add(sc.add.text(GX + 44, GY + 4, "OVER-WONK", { fontFamily: "Impact, sans-serif", fontSize: "14px", color: "#f87171" }).setOrigin(0, 0.5));
  const fill = sc.add.rectangle(GX, GY + GH, 54, 0, 0xff4fa3).setOrigin(0.5, 1);
  ui.add(fill);
  // krezz progress + time
  ui.add(sc.add.text(GX + 130, 170, "KREZZ", { fontFamily: "Impact, sans-serif", fontSize: "18px", color: "#ffffff" }).setOrigin(0.5));
  ui.add(sc.add.rectangle(GX + 130, 320, 26, 260, 0x000000, 0.8).setStrokeStyle(2, 0xffffff, 0.7));
  const prog = sc.add.rectangle(GX + 130, 450, 20, 0, 0xffffff).setOrigin(0.5, 1);
  ui.add(prog);
  ui.add(sc.add.rectangle(480, 500, 520, 12, 0x000000, 0.8));
  const timeBar = sc.add.rectangle(220, 500, 520, 10, 0xffd23f).setOrigin(0, 0.5);
  ui.add(timeBar);
  // first time: a free bounce off the top, and a pulse beside the gauge showing the tapping rhythm (not a mash)
  let freebies = style.freebies ?? 0;
  if (style.coach) {
    const beat = Math.round(((2 * style.flap) / style.grav) * 1000 * 0.9);
    const pulse = sc.add.circle(GX - 62, GY + GH * 0.5, 14, 0x86efac, 0.9);
    const pulseLbl = sc.add.text(GX - 62, GY + GH * 0.5 + 26, "tap…", { fontFamily: "Impact, sans-serif", fontSize: "16px", color: "#86efac", stroke: "#000", strokeThickness: 4 }).setOrigin(0.5);
    ui.add([pulse, pulseLbl]);
    sc.tweens.add({ targets: pulse, scale: { from: 1.5, to: 0.7 }, alpha: { from: 1, to: 0.35 }, duration: beat, repeat: -1, ease: "Quad.out" });
  }
  const status = sc.add.text(320, 470, "", { fontFamily: "Impact, sans-serif", fontSize: "22px", color: "#ffffff", stroke: "#000", strokeThickness: 5 }).setOrigin(0.5);
  ui.add(status);

  // ---- input: the same button, plus space / click / tap anywhere
  const press = () => {
    if (done) return;
    flap(fl);
    wrist.kick();
    sc.events.emit("fp", "wonk-press");
    presses.push(t);
    synth.wonkTick(gauge);
    hero.setY(300 + (Math.random() - 0.5) * 6);
    bar.follow();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === "r" || k === " " || k === "e") {
      e.preventDefault();
      press();
    }
  };
  window.addEventListener("keydown", onKey);
  dim.on("pointerdown", press);
  const pad = () => sc.input.gamepad?.total ? sc.input.gamepad.getPad(0) : null;
  let padWas = false;

  const tick = sc.time.addEvent({
    delay: 16,
    loop: true,
    callback: () => {
      if (done) return;
      const dt = 16;
      t += dt;
      w.hitStop(120);
      if (TOUCH.edges.has("burst")) {
        TOUCH.edges.delete("burst");
        press();
      }
      const gp = pad();
      const padNow = !!(gp && (padHeld(gp, "burst") || padHeld(gp, "attack") || gp.A));
      if (padNow && !padWas) press();
      padWas = padNow;
      fall(fl, dt);
      gauge = fl.gauge;
      if (style.drift) moveZone();
      presses = presses.filter((x) => t - x < 600);
      const zone = gauge >= ZONE_LO && gauge <= ZONE_HI;
      if (zone) {
        inZone += dt;
        if (entered < 0) entered = t;
      }
      if (entered >= 0 && gauge >= SWEET.lo && gauge <= SWEET.hi) sweet += dt;
      (sc as any).__wonk = { gauge, inZone, t, lo: ZONE_LO, hi: ZONE_HI, need: NEED };
      // visuals
      fill.setSize(54, GH * gauge);
      fill.setFillStyle(gauge > ZONE_HI ? 0xef4444 : zone ? 0x22c55e : 0xff4fa3);
      prog.setSize(20, 256 * Math.min(1, inZone / NEED));
      timeBar.setSize(520 * Math.max(0, 1 - t / TIME), 10);
      const rate = presses.length;
      // the moaning: more of it, louder and higher, the closer you get
      if (t > nextMoan && rate > 0) {
        nextMoan = t + 380 + Math.random() * 260 - Math.min(180, rate * 22);
        const k = Math.min(1, gauge * 1.1);
        synth.voice(gauge > ZONE_HI ? "grunt" : zone ? "oh" : Math.random() < 0.3 ? "grunt" : "mmm", 0.22 + k * 0.38, pitch * (0.88 + k * 0.4));
      }
      if (pump && rate > 0) {
        pumpPhase += (dt / 1000) * Math.min(20, 5 + rate * 2.5);
        hero.setFrame(pump[Math.floor(pumpPhase) % pump.length]);
      }
      hero.setX(320 + (Math.random() - 0.5) * Math.min(14, rate * 1.6));
      hero.setAngle((Math.random() - 0.5) * Math.min(6, rate));
      bar.follow();
      bar.obj.setAngle(hero.angle);
      status.setText(gauge > ZONE_HI ? "TOO MUCH! EASE OFF!" : zone ? "IN THE ZONE..." : gauge > ZONE_LO - 0.2 ? "MORE!" : "WONK IT!").setColor(gauge > ZONE_HI ? "#f87171" : zone ? "#86efac" : "#ffffff");
      if (rate > 4 && Math.random() < 0.08) {
        const d = sc.add.text(320 + (Math.random() - 0.5) * 120, 200, "💦", { fontSize: "20px" }).setOrigin(0.5);
        ui.add(d);
        sweat.push(d);
        sc.tweens.add({ targets: d, y: 300, alpha: 0, duration: 700, onComplete: () => d.destroy() });
      }
      if (gauge >= OVER && freebies > 0) {
        // the beginner's freebie: knocked back down into the zone, with a warning
        freebies--;
        fl.gauge = ZONE_HI;
        fl.vel = -0.25;
        gauge = fl.gauge;
        synth.play("tap_fail");
        sc.cameras.main.shake(120, 0.004);
        const warn = sc.add.text(GX, GY + GH + 20, "WHOA! EASE OFF! (that one's free)", { fontFamily: "Impact, sans-serif", fontSize: "18px", color: "#f87171", stroke: "#000", strokeThickness: 5 }).setOrigin(0.5);
        ui.add(warn);
        sc.tweens.add({ targets: warn, alpha: 0, y: GY + GH + 4, delay: 900, duration: 400, onComplete: () => warn.destroy() });
      } else if (gauge >= OVER) return finish("over");
      if (inZone >= NEED) {
        const form = wonkForm(sweet, t - entered, SWEET.hi - SWEET.lo, ARC_S);
        return finish("krezz", gradeWonk(form), form);
      }
      if (t >= TIME) return finish("under");
    },
  });

  const finish = (result: "krezz" | "over" | "under", grade: WonkGrade = "GOOD", form = 0) => {
    if (done) return;
    done = true;
    tick.remove();
    sc.events.emit("fp", "wonk-end", result);
    window.removeEventListener("keydown", onKey);
    const perfect = result === "krezz" && grade === "PERFECT";
    const label = result === "krezz" ? WONK_LABEL[grade] : { over: "OVER-WONKED YOUR THANG", under: "UNDER-WONKED YOUR THANG" }[result];
    status.setText("");
    const col = result !== "krezz" ? "#f9a8d4" : grade === "PERFECT" ? "#ffffff" : grade === "GREAT" ? "#86efac" : "#fde68a";
    const big = sc.add.text(480, 270, label, { fontFamily: "Impact, sans-serif", fontSize: perfect ? "64px" : result === "krezz" ? "54px" : "44px", color: col, stroke: "#2a0030", strokeThickness: 10, align: "center" }).setOrigin(0.5).setScale(0.3);
    ui.add(big);
    sc.tweens.add({ targets: big, scale: 1, duration: 260, ease: "Back.out" });
    if (result === "krezz") {
      // how tidy it was, and what the beam gets for it
      const sub = sc.add.text(480, 322, `FORM ${Math.round(form * 100)}%  ·  KREZZ POWER x${WONK_POWER[grade].toFixed(1)}${perfect ? "" : "  (stay in the bright middle for PERFECT)"}`, { fontFamily: "Impact, sans-serif", fontSize: "20px", color: col, stroke: "#2a0030", strokeThickness: 6 }).setOrigin(0.5).setAlpha(0);
      ui.add(sub);
      sc.tweens.add({ targets: sub, alpha: 1, duration: 200, delay: 150 });
    }
    if (result !== "krezz") synth.play("trombone");
    // SanMik krezzes with a YEE YEE YEE
    if (result !== "under") sanmikYee(sc, 320, 190, { times: 3, screen: true, size: 26, depth: 3600 });
    if (result === "krezz") {
      // the big finish
      synth.voice("oh", 0.8, pitch * 1.3);
      synth.voice("grunt", 0.6, pitch * 1.1, 0.25);
      synth.voice("oh", 0.75, pitch * 1.6, 0.45);
    } else if (result === "over") {
      synth.voice("grunt", 0.7, pitch * 0.8);
      synth.voice("oh", 0.45, pitch * 0.65, 0.2);
    } else synth.voice("mmm", 0.4, pitch * 0.75);
    sc.time.delayedCall(result === "krezz" ? 900 : 1100, () => {
      sc.tweens.add({ targets: ui, alpha: 0, duration: 220, onComplete: () => ui.destroy() });
      const n = w.now();
      // ...and while the beam is going
      (sc as unknown as { wonkUntil?: number }).wonkUntil = n + (result === "krezz" ? 1300 + 500 * kd(G.s, "kd_krezzlong") + 600 : 600);
      if (result === "krezz") jetStream(p, n, WONK_POWER[grade]);
      else if (result === "over") overWonk(p, n);
      else underWonk(p, n);
    });
  };
}

/** Bosses and shields still respond to a burst whatever the outcome. */
function burstEffect(p: Player, now: number, r: number) {
  p.burstUntil = now + 1400;
  p.world.sc.events.emit("krezz-burst", r);
}

function overWonk(p: Player, now: number) {
  const w = p.world;
  burstEffect(p, now, 160);
  w.floatText(p.x, p.y - 60, "OVER-WONKED YOUR THANG", "#f9a8d4", 18);
  w.floatText(p.x, p.y - 40, "(a bit early, mate)", "#ffffff", 12);
  splats(p, 3, 18);
  w.aoe(p.x, p.y, 80, p.dmg(14, now) * 1.5, { knock: 140, noWonk: true, color: 0xffffff });
}

function underWonk(p: Player, now: number) {
  const w = p.world;
  burstEffect(p, now, 180);
  w.floatText(p.x, p.y - 60, "UNDER-WONKED YOUR THANG", "#f9a8d4", 18);
  w.floatText(p.x, p.y - 40, "*dribble*", "#ffffff", 12);
  w.sc.events.emit("fp", "dribble");
  const d = p.world.sc.add.circle(p.x + Math.cos(p.aim) * 14, p.y + 10, 5, 0xf5f5f0).setDepth(520);
  p.world.sc.tweens.add({ targets: d, y: d.y + 18, alpha: 0, duration: 700, onComplete: () => d.destroy() });
  w.aoe(p.x, p.y, 100, p.dmg(14, now) * 2.5, { knock: 160, noWonk: true, color: 0xffffff });
}

/** White splats: some on the floor, some right on the screen. */
function splats(p: Player, onScreen: number, onFloor: number) {
  const sc = p.world.sc;
  const tex = sc.textures.exists("fx_splat_white") ? "fx_splat_white" : null;
  for (let i = 0; i < onScreen; i++) {
    sc.time.delayedCall(i * 70, () => {
      const x = 80 + Math.random() * 800;
      const y = 60 + Math.random() * 400;
      const s = tex ? sc.add.image(x, y, tex) : sc.add.circle(x, y, 30, 0xf8f8f2);
      s.setScrollFactor(0).setDepth(2950).setAlpha(0.92).setRotation(Math.random() * Math.PI * 2);
      if (tex) (s as Phaser.GameObjects.Image).setDisplaySize(90 + Math.random() * 90, 90 + Math.random() * 90);
      s.setScale(s.scaleX * 0.2, s.scaleY * 0.2);
      sc.tweens.add({ targets: s, scaleX: s.scaleX * 5, scaleY: s.scaleY * 5, duration: 120, ease: "Back.out" });
      synth.play("splat");
      // drip, then fade
      sc.tweens.add({ targets: s, y: y + 50, delay: 600, duration: 2600, ease: "Sine.in" });
      sc.tweens.add({ targets: s, alpha: 0, delay: 2400, duration: 900, onComplete: () => s.destroy() });
    });
  }
  for (let i = 0; i < onFloor; i++) {
    const a = p.aim + (Math.random() - 0.5) * 0.6;
    const d = 30 + Math.random() * onFloor * 8;
    const x = p.x + Math.cos(a) * d;
    const y = p.y + Math.sin(a) * d;
    const s = tex ? sc.add.image(x, y, tex).setDisplaySize(26, 26) : sc.add.circle(x, y, 8, 0xf8f8f2);
    s.setDepth(4).setAlpha(0.85).setRotation(Math.random() * 6);
    sc.tweens.add({ targets: s, alpha: 0.35, delay: 8000, duration: 3000 });
  }
}

/** The good ending: a white jet stream that ploughs through everything in its path. */
/** The krezz beam itself (exported for the debug hooks). */
export function jetStream(p: Player, now: number, power = WONK_POWER.PERFECT) {
  const w = p.world;
  const sc = w.sc;
  const id = p.id;
  burstEffect(p, now, 320 * power * activeMods(G.s).burstRadiusMult);
  // aim it at the boss if there is one, else the nearest enemy, else where you're facing
  const boss = w.enemies.find((e) => e.isBoss && !e.dead);
  const tgt = boss ?? w.nearestEnemy(p.x, p.y, 900);
  let ang = tgt ? Math.atan2(tgt.y - p.y, tgt.x - p.x) : p.aim;
  const LEN = 1100;
  // the grade scales the beam: thicker, harder and pushier for a PERFECT
  const WIDTH = 34 * (0.75 + 0.25 * power);
  synth.laser((1300 + 500 * kd(G.s, "kd_krezzlong")) / 1000 + 0.3);
  w.shake(1300, 0.012);
  sc.cameras.main.flash(120, 255, 255, 255);
  w.floatText(p.x, p.y - 70, power >= WONK_POWER.PERFECT ? "PERFECT KREZZ!!!" : "WONK IT 'TIL YOU KREZZ!", "#ffffff", power >= WONK_POWER.PERFECT ? 28 : 24);
  const g = sc.add.graphics().setDepth(590);
  const st = { len: 0, life: 1 };
  sc.tweens.add({ targets: st, len: LEN, duration: 220, ease: "Quad.out" });
  // Kreddle EXTENDED KREZZ: half a second more per level
  const beamMs = 1300 + 500 * kd(G.s, "kd_krezzlong");
  sc.events.emit("fp", "jet", beamMs, tgt ?? null);
  sc.tweens.add({ targets: st, life: 0, delay: beamMs, duration: 300 });
  const hit = new Map<unknown, number>();
  let ticks = 0;
  const ev = sc.time.addEvent({
    delay: 16,
    loop: true,
    callback: () => {
      // a slight wobble as it goes
      const a = ang + Math.sin(sc.time.now / 70) * 0.04;
      g.clear();
      const x2 = p.x + Math.cos(a) * st.len;
      const y2 = p.y + Math.sin(a) * st.len;
      // Kreddle NEON KREZZ: a pink neon glow round the beam
      const neon = kd(G.s, "kd_krezz") > 0;
      g.lineStyle(WIDTH * (neon ? 3 : 2.2) * st.life, neon ? 0xff4fd8 : 0xffffff, neon ? 0.35 : 0.22);
      g.lineBetween(p.x, p.y, x2, y2);
      g.lineStyle(WIDTH * st.life, neon ? 0xffd1f3 : 0xf8f8f2, 0.9);
      g.lineBetween(p.x, p.y, x2, y2);
      g.lineStyle(WIDTH * 0.35 * st.life, 0xffffff, 1);
      g.lineBetween(p.x, p.y, x2, y2);
      // droplets peeling off
      if (Math.random() < 0.6) {
        const k = Math.random();
        const dx = p.x + (x2 - p.x) * k;
        const dy = p.y + (y2 - p.y) * k;
        const drop = sc.add.circle(dx, dy, 3 + Math.random() * 4, 0xffffff).setDepth(591);
        sc.tweens.add({ targets: drop, x: dx + (Math.random() - 0.5) * 60, y: dy + 20 + Math.random() * 40, alpha: 0, duration: 500, onComplete: () => drop.destroy() });
      }
      // damage everything in the beam, a few times a second
      if (++ticks % 7 === 0 && st.life > 0.2) {
        for (const e of [...w.enemies]) {
          if (e.dead) continue;
          const ex = e.x - p.x;
          const ey = e.y - p.y;
          const along = ex * Math.cos(a) + ey * Math.sin(a);
          const across = Math.abs(-ex * Math.sin(a) + ey * Math.cos(a));
          if (along < 0 || along > st.len || across > WIDTH + e.radius) continue;
          const n = (hit.get(e) ?? 0) + 1;
          hit.set(e, n);
          // bosses only take the first ten hits (about a quarter of their health); STD KREZZ upgrades push that up
          if (e.isBoss && n > 10) continue;
          const jet = power * (1 + 0.25 * (G.s.upgrades.pk_jet ?? 0)) * (1 + 0.25 * kd(G.s, "kd_krezz"));
          const dmg = (e.isBoss ? p.dmg(14, now) * 1.2 + e.maxHp * 0.012 : p.dmg(14, now) * 4.5) * jet;
          w.damageEnemy(e, dmg, { knock: 220 * power, angle: a, crit: n === 1, noWonk: true, label: id === "KREBLIS" ? "99" : undefined });
          if (n === 1) w.burst(e.x, e.y, 0xffffff, 10);
        }
      }
      if (st.life <= 0.01) {
        ev.remove();
        g.destroy();
      }
    },
  });
  // nudge it towards the target as it moves
  sc.time.addEvent({
    delay: 50,
    repeat: Math.round(beamMs / 50) + 4,
    callback: () => {
      const t2 = boss && !boss.dead ? boss : w.nearestEnemy(p.x, p.y, 900);
      if (t2) {
        const want = Math.atan2(t2.y - p.y, t2.x - p.x);
        ang += Phaser.Math.Angle.Wrap(want - ang) * 0.12;
      }
    },
  });
  splats(p, 10, 26);
  // STD KREZZ: angry little bacteria riding the stream
  const lvl = G.s.upgrades.pk_jet ?? 0;
  if (lvl > 0) bacteria(p, () => ang, lvl);
  if (kd(G.s, "kd_sperm")) sperms(p, () => ang, beamMs);
}

/** Kreddle AGGRESSIVE SPERMS: furious swimmers peel off the beam and hunt the nearest enemy. */
function sperms(p: Player, angle: () => number, beamMs: number) {
  const w = p.world;
  const sc = w.sc;
  const swimmers: { g: Phaser.GameObjects.Graphics; x: number; y: number; a: number; life: number; phase: number }[] = [];
  const end = sc.time.now + beamMs;
  const ev = sc.time.addEvent({
    delay: 16,
    loop: true,
    callback: () => {
      const now = sc.time.now;
      if (now < end && Math.random() < 0.2 && swimmers.length < 16) {
        const k = 40 + Math.random() * 280;
        const a = angle();
        swimmers.push({ g: sc.add.graphics().setDepth(592), x: p.x + Math.cos(a) * k, y: p.y + Math.sin(a) * k, a: a + (Math.random() - 0.5) * 1.6, life: 2600, phase: Math.random() * 6 });
      }
      for (const s of [...swimmers]) {
        s.life -= 16;
        const t = w.nearestEnemy(s.x, s.y, 520);
        if (t) s.a += Phaser.Math.Angle.Wrap(Math.atan2(t.y - s.y, t.x - s.x) - s.a) * 0.16;
        s.phase += 0.55;
        s.x += Math.cos(s.a) * 5;
        s.y += Math.sin(s.a) * 5;
        // a head, a furiously wiggling tail and a tiny angry eyebrow
        const g = s.g.clear();
        g.fillStyle(0xffffff, 1).fillEllipse(s.x, s.y, 10, 7);
        g.lineStyle(2, 0xffffff, 0.9).beginPath();
        g.moveTo(s.x, s.y);
        for (let i = 1; i <= 6; i++) {
          const bx = s.x - Math.cos(s.a) * i * 3;
          const by = s.y - Math.sin(s.a) * i * 3;
          const off = Math.sin(s.phase - i * 0.9) * 3;
          g.lineTo(bx - Math.sin(s.a) * off, by + Math.cos(s.a) * off);
        }
        g.strokePath();
        g.lineStyle(1.5, 0xef4444, 1).lineBetween(s.x - 3, s.y - 4, s.x + 2, s.y - 2);
        if (t && Phaser.Math.Distance.Between(s.x, s.y, t.x, t.y) < t.radius + 6) {
          w.damageEnemy(t, p.dmg(9, w.now()) * (t.isBoss ? 0.5 : 1), { noWonk: true, label: "", knock: 40 });
          w.floatText(t.x, t.y - 26, "CHOMP", "#ffffff", 11);
          s.life = 0;
        }
        if (s.life <= 0) {
          g.destroy();
          swimmers.splice(swimmers.indexOf(s), 1);
        }
      }
      if (now > end && !swimmers.length) ev.remove();
    },
  });
}

/** Scowling monster bacteria that swim down the jet stream and nibble whatever they hit. */
function bacteria(p: Player, angle: () => number, lvl: number) {
  const w = p.world;
  const sc = w.sc;
  if (!sc.textures.exists("fx_bacteria")) {
    const g = sc.make.graphics({ x: 0, y: 0 }, false);
    // a lumpy green germ with a tail, angry eyebrows and a frown
    g.lineStyle(2, 0x3f6212, 1);
    g.beginPath();
    g.moveTo(4, 14);
    for (let i = 0; i <= 6; i++) g.lineTo(4 - i * 0.6, 14 + Math.sin(i) * 3 + i);
    g.strokePath();
    g.fillStyle(0x4d7c0f, 1).fillEllipse(17, 13, 24, 18);
    g.fillStyle(0x84cc16, 1).fillEllipse(17, 12, 21, 15);
    for (const [x, y] of [[7, 5], [27, 6], [9, 21], [26, 20], [17, 3]]) g.fillStyle(0x84cc16, 1).fillCircle(x, y, 2.5);
    g.fillStyle(0xffffff, 1).fillCircle(13, 11, 3.2).fillCircle(21, 11, 3.2);
    g.fillStyle(0xdc2626, 1).fillCircle(13.5, 11.5, 1.6).fillCircle(20.5, 11.5, 1.6);
    g.lineStyle(2, 0x1a2e05, 1).lineBetween(9, 6, 15, 9).lineBetween(25, 6, 19, 9);
    g.lineStyle(2, 0x1a2e05, 1);
    g.beginPath();
    g.arc(17, 20, 4, Math.PI * 1.15, Math.PI * 1.85);
    g.strokePath();
    g.generateTexture("fx_bacteria", 34, 26);
    g.destroy();
  }
  const n = 5 + lvl * 4;
  for (let i = 0; i < n; i++) {
    sc.time.delayedCall(i * 70, () => {
      const a = angle();
      const b = sc.add.image(p.x, p.y, "fx_bacteria").setDepth(592).setScale(0.9 + Math.random() * 0.6).setFlipX(Math.cos(a) < 0);
      const side = (Math.random() - 0.5) * 50;
      const dist = 500 + Math.random() * 500;
      const st = { t: 0 };
      const hit = new Set<unknown>();
      sc.tweens.add({
        targets: st,
        t: 1,
        duration: 900 + Math.random() * 400,
        onUpdate: () => {
          const d = dist * st.t;
          const wob = Math.sin(st.t * 18 + i) * 10 + side;
          const x = p.x + Math.cos(a) * d - Math.sin(a) * wob;
          const y = p.y + Math.sin(a) * d + Math.cos(a) * wob;
          b.setPosition(x, y).setAngle(Math.sin(st.t * 30 + i) * 25);
          for (const e of w.enemies) {
            if (e.dead || hit.has(e)) continue;
            if (Math.abs(e.x - x) < e.radius + 12 && Math.abs(e.y - y) < e.radius + 12) {
              hit.add(e);
              w.damageEnemy(e, p.dmg(6, w.now()) * (1 + 0.25 * lvl) + (e.isBoss ? e.maxHp * 0.002 : 0), { noWonk: true, label: "INFECTED" });
            }
          }
        },
        onComplete: () => sc.tweens.add({ targets: b, alpha: 0, scale: 0.2, duration: 200, onComplete: () => b.destroy() }),
      });
    });
  }
}
