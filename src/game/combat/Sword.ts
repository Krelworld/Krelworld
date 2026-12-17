import Phaser from "phaser";
import { G } from "../G";
import { fpSound, fpSoundsWarm } from "../gfx/fpSounds";
import { swoosh } from "./Super";
import type { Player } from "./Player";

/**
 * KRELCALIBUR seen from above (first person has its own: gfx/fpSword.ts). Tap attack to swing: left, right, then a
 * heavier one. Hold attack to charge, let go for a spin that goes through everything round you.
 */

/** A swing: how far it reaches, how wide (radians), what it does, how long before the next. */
const SWINGS = [
  { R: 84, arc: 2.0, dmg: 26, knock: 150, cd: 300, side: 1 },
  { R: 84, arc: 2.0, dmg: 26, knock: 150, cd: 300, side: -1 },
  { R: 96, arc: 2.4, dmg: 42, knock: 320, cd: 420, side: 1 },
] as const;
const CHAIN_MS = 750;
/** Hold attack this long and it's a spin when you let go. */
export const CHARGE_MS = 650;
export const SPIN = { R: 132, dmg: 48, knock: 420, cd: 520 };

function strike(p: Player, now: number, a: number, R: number, arc: number, base: number, knock: number): number {
  const w = p.world;
  let hits = 0;
  for (const e of [...w.enemies]) {
    if (e.dead) continue;
    const d = Phaser.Math.Distance.Between(p.x, p.y, e.x, e.y);
    if (d > R + e.radius) continue;
    const ang = Math.atan2(e.y - p.y, e.x - p.x);
    if (arc < 6 && Math.abs(Phaser.Math.Angle.Wrap(ang - a)) > arc / 2 + 0.2 && d > 44) continue;
    hits++;
    // (it always takes a fair bite out of whatever it meets, however far into the game that is)
    const dmg = e.isBoss ? p.dmg(base, now) : Math.max(p.dmg(base, now), e.maxHp * 0.3 * (base / 26));
    w.damageEnemy(e, dmg, { knock: e.isBoss ? knock * 0.25 : knock, angle: ang, crit: base > 40, source: "sword" });
  }
  // enemy shots in the way are knocked out of the air
  const shots = (w as unknown as { shots?: Array<{ spr: { x: number; y: number }; o: { owner?: string } }>; killShot?: (s: unknown) => void }).shots;
  const kill = (w as unknown as { killShot?: (s: unknown) => void }).killShot;
  let turned = 0;
  if (shots && kill) {
    for (const sh of [...shots]) {
      if (sh.o.owner !== "enemy") continue;
      const d = Phaser.Math.Distance.Between(p.x, p.y, sh.spr.x, sh.spr.y);
      if (d > R + 6) continue;
      if (arc < 6 && Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(sh.spr.y - p.y, sh.spr.x - p.x) - a)) > arc / 2 + 0.2) continue;
      kill.call(w, sh);
      turned++;
    }
  }
  if (turned) fpSound("fp_clang", 0.8, undefined, 50);
  return hits;
}

/** One swing of the combo, where you're aiming. */
export function swingSword(p: Player, now: number) {
  const w = p.world;
  const sc = w.sc;
  const step = now - p.swordLastAt < CHAIN_MS ? (p.swordStep + 1) % SWINGS.length : 0;
  const m = SWINGS[step];
  p.swordStep = step;
  p.swordLastAt = now;
  p.attackCd = now + m.cd;
  p.attackAnimUntil = now + 160;
  fpSoundsWarm();
  fpSound("fp_slash", 0.8, step === 2 ? 0.82 : step === 1 ? 1.08 : 1);
  const a = p.aim;
  // the blade goes round from one side of your aim to the other
  p.swordSwing = (-m.arc / 2) * m.side;
  sc.tweens.add({ targets: p, swordSwing: (m.arc / 2) * m.side, duration: 130, ease: "Cubic.out", onComplete: () => sc.tweens.add({ targets: p, swordSwing: 0, duration: 140, delay: 40 }) });
  sc.time.delayedCall(55, () => {
    if (p.dead) return;
    swoosh(p, a, m.R * 1.15, m.arc, m.side > 0 ? 0 : 1);
    const hits = strike(p, now, a, m.R, m.arc, m.dmg, m.knock);
    if (hits) {
      fpSound("fp_slice", 0.9, undefined, 40);
      w.hitStop(step === 2 ? 60 : 36);
      w.shake(step === 2 ? 150 : 90, step === 2 ? 0.01 : 0.006);
    }
  });
}

/** The charged spin: all the way round, through everything near. */
export function spinSword(p: Player, now: number) {
  const w = p.world;
  const sc = w.sc;
  p.attackCd = now + SPIN.cd;
  p.attackAnimUntil = now + 380;
  p.swordLastAt = now;
  p.swordStep = SWINGS.length - 1;
  fpSoundsWarm();
  fpSound("fp_slash", 1, 0.7);
  fpSound("swing", 0.8, 0.7);
  p.swordSwing = 0;
  sc.tweens.add({ targets: p, swordSwing: Math.PI * 2, duration: 340, ease: "Cubic.out", onComplete: () => (p.swordSwing = 0) });
  swoosh(p, p.aim + Math.PI, SPIN.R * 1.1, Math.PI * 2, 2);
  sc.time.delayedCall(90, () => {
    if (p.dead) return;
    const hits = strike(p, now, p.aim, SPIN.R, 7, SPIN.dmg, SPIN.knock);
    w.shake(hits ? 220 : 90, hits ? 0.014 : 0.005);
    if (hits) {
      fpSound("fp_cleave", 1, undefined, 60);
      w.hitStop(80);
    }
  });
}

/** Every frame the sword's in your hand (top-down): taps swing, a long hold charges, letting go of a full charge spins. */
export function swordTick(p: Player, now: number, dt: number, held: boolean) {
  const sc = p.world.sc;
  const was = p.swordHeld;
  p.swordHeld = held;
  if (held && !was && now >= p.attackCd && now >= p.dodgeUntil) {
    p.swordCharge = 0;
    swingSword(p, now);
  } else if (held && now >= p.attackCd) p.swordCharge += dt;
  else if (!held) {
    if (was && p.swordCharge >= CHARGE_MS && now >= p.dodgeUntil) spinSword(p, now);
    p.swordCharge = 0;
  }
  // charging: a ring closes in on you, and goes gold when it's ready
  const k = Phaser.Math.Clamp((p.swordCharge - 180) / (CHARGE_MS - 180), 0, 1);
  if (k > 0 && G.s.hp > 0) {
    if (!p.swordGlow || !p.swordGlow.scene) p.swordGlow = sc.add.circle(p.x, p.y, 10, 0xffffff, 0).setDepth(498);
    const full = k >= 1;
    if (full && p.swordGlow.getData("full") !== true) fpSound("crit", 0.5, 1.4);
    p.swordGlow.setData("full", full);
    p.swordGlow
      .setVisible(true)
      .setPosition(p.x, p.y + 6)
      .setRadius(full ? 30 + Math.sin(now / 60) * 3 : 58 - 28 * k)
      .setStrokeStyle(full ? 4 : 2, full ? 0xffd23f : 0xe0f2fe, full ? 0.95 : 0.3 + 0.5 * k);
  } else p.swordGlow?.setVisible(false);
}
