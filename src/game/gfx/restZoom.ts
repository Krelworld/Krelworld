import type Phaser from "phaser";

/**
 * The zoom a scene's main camera RESTS at between shots (1 nearly everywhere; the Krelford finale sits further out).
 *
 * Anything that pushes the camera in and comes back comes back to this, never to "whatever the zoom was when I
 * started". Two effects that overlapped (a fart let go during a boss's heal shot, say) used to hand each other a
 * half-zoomed camera to "restore", so it stayed pushed in for the rest of the fight, and each overlap after that
 * pushed it in further.
 *
 * Kept per camera: a scene that restarts gets a new camera, and so rests at 1 again.
 */
const rest = new WeakMap<Phaser.Cameras.Scene2D.Camera, number>();

export function restZoom(sc: Phaser.Scene): number {
  return rest.get(sc.cameras.main) ?? 1;
}

export function setRestZoom(sc: Phaser.Scene, z: number) {
  rest.set(sc.cameras.main, z);
}

const kicks = new WeakMap<Phaser.Cameras.Scene2D.Camera, { tw: Phaser.Tweens.Tween; base: number }>();

/**
 * A blow landing: the camera kicks in a touch and straight back out. A kick that lands on top of the last one starts
 * again from where THAT one started (hammering the button used to creep the camera in, a few per cent a press).
 */
export function kickZoom(sc: Phaser.Scene, k = 1.05, ms = 55) {
  const cam = sc.cameras.main;
  const old = kicks.get(cam);
  let base = cam.zoom;
  if (old && old.tw.isPlaying()) {
    old.tw.stop();
    base = old.base;
    cam.setZoom(base);
  }
  const tw = sc.tweens.add({ targets: cam, zoom: base * k, duration: ms, yoyo: true, ease: "Quad.out" });
  kicks.set(cam, { tw, base });
}
