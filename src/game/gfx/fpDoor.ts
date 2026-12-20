import Phaser from "phaser";
import { fpSound } from "./fpSounds";

/**
 * The way out, in first person. Beating the room takes the chains off, but the door stays shut until you walk up to
 * it: then its two leaves swing open in front of you, and you go through.
 *
 * (In the 2D room the door's picture simply changes when it unlocks. That still happens underneath; this draws a shut
 * door over the open one until you're there.)
 */
const KEY = "fp_door_shut";
const FILE = "art/fp/door_shut.png";
/** How close you come before it opens (room pixels), and how long it takes. */
const NEAR = 200;
const MS = 640;

export class FpDoor {
  /** 0 shut .. 1 wide open */
  open = 0;
  private at = -1;
  private asked = false;
  private sc: Phaser.Scene;

  constructor(sc: Phaser.Scene) {
    this.sc = sc;
  }

  /** Its shut picture, without the chains (fetched the first time first person wants it). */
  frame(): Phaser.Textures.Frame | null {
    const sc = this.sc;
    if (sc.textures.exists(KEY)) return sc.textures.getFrame(KEY);
    if (!this.asked) {
      this.asked = true;
      sc.load.image(KEY, FILE);
      sc.load.start();
    }
    return null;
  }

  private start() {
    if (this.at >= 0) return;
    this.at = this.sc.time.now;
    fpSound("fp_door", 0.8);
  }

  /** Every frame: is the way out unlocked, and how far from it are you? */
  step(unlocked: boolean, dist: number) {
    if (!unlocked) {
      this.open = 0;
      this.at = -1;
      return;
    }
    this.frame();
    if (this.at < 0 && dist < NEAR) this.start();
    if (this.at >= 0) this.open = Phaser.Math.Clamp((this.sc.time.now - this.at) / MS, 0, 1);
  }

  /** May you go through yet? (Asking starts it opening too, so nobody is ever left standing at a shut door.) */
  ready(): boolean {
    this.start();
    return this.open >= 0.72;
  }

  /** How wide each leaf looks from the front as it swings (1 shut .. about 0.12 edge-on). */
  get width(): number {
    return Math.cos(this.open * 1.45);
  }
}
