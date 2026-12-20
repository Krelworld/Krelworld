import type Phaser from "phaser";
import { fpSound } from "./fpSounds";

/**
 * First person: the blade's met something, and everything in the room stops dead for an instant (enemies, blood in
 * the air, the lot), which is what makes it feel like it went through something. It lets go on real time. Left
 * alone if anything else is already playing with time.
 */
export class FpHold {
  private sc: Phaser.Scene;
  private until = 0;
  private anim = 1;

  constructor(sc: Phaser.Scene) {
    this.sc = sc;
  }

  get held(): boolean {
    return this.until > 0;
  }

  hold(ms: number) {
    const sc = this.sc;
    const w = sc.physics?.world;
    if (!w || this.until || w.timeScale !== 1 || sc.tweens.timeScale !== 1 || sc.time.timeScale !== 1) return;
    this.until = performance.now() + ms;
    this.anim = sc.anims.globalTimeScale;
    w.timeScale = 40;
    sc.tweens.timeScale = 0.025;
    sc.anims.globalTimeScale = this.anim * 0.025;
    fpSound("fp_stop", 0.6, undefined, 60);
  }

  /** Every frame: is the room still being held? (Lets go when its time is up.) */
  step(): boolean {
    if (!this.until) return false;
    if (performance.now() < this.until) return true;
    this.release();
    return false;
  }

  release() {
    if (!this.until) return;
    this.until = 0;
    const sc = this.sc;
    if (sc.physics?.world) sc.physics.world.timeScale = 1;
    sc.tweens.timeScale = 1;
    sc.anims.globalTimeScale = this.anim;
  }
}
