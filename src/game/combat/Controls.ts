import Phaser from "phaser";
import { TOUCH } from "../ui/TouchControls";
import { keysFor } from "../systems/keybinds";
import { btnDown, padFor, padHeld, PAD_BIKE, PAD_BIKE_CLASH, PAD_START } from "../systems/padbinds";
import { G } from "../G";
import { isMobile } from "../mobile/flag";
import { phoneHooks } from "../mobile/boot";

/** Input abstraction: keyboard + mouse, with gamepad support layered on top. */
export class Controls {
  private scene: Phaser.Scene;
  private keys: Record<string, Phaser.Input.Keyboard.Key>;
  private pressedOnce = new Set<string>();
  private pointerAngle = 0;
  aimFromPad = false;
  /** Inverted horizontal controls (Drongus decree). */
  invertX = false;
  /** Auto-aim angle (set by the combat scene). Used by touch play and the Auto-Aim upgrade, unless switched off in Settings. */
  autoAim: number | null = null;
  autoAimPoint: { x: number; y: number } | null = null;
  private lastMoveAngle = 0;
  /** First-person rooms (gfx/firstPerson.ts): while set you face `yaw`, move relative to it, and the arrow keys turn. */
  /** (`corridor`: first person in a side-on room, where there's only forward and back: `move` is which way that is,
   * the space bar jumps, and W is forward not jump) */
  fp: { yaw: number; point(): { x: number; y: number }; move?: number; corridor?: boolean; /** A sword is drawn: fire swings it, and the gun stays quiet. */ blade?: boolean } | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const kb = scene.input.keyboard!;
    this.keys = kb.addKeys("ESC,TAB") as Record<string, Phaser.Input.Keyboard.Key>;
    kb.addCapture("SPACE,TAB,UP,DOWN,LEFT,RIGHT");
    scene.input.mouse?.disableContextMenu();
    // moving the mouse always takes aim back from a gamepad (Windows often reports phantom or drifting pads)
    scene.input.on("pointermove", (p: Phaser.Input.Pointer) => {
      if (!p.wasTouch) this.aimFromPad = false;
    });
  }

  /** The pointer to aim with: the real mouse unless you're actually using touch. */
  private aimPtr(): Phaser.Input.Pointer {
    const a = this.scene.input.activePointer;
    return a.wasTouch ? a : this.scene.input.mousePointer ?? a;
  }

  /** Is any key bound to this action held? (Bindings are read live, so rebinding in the menu applies at once.) */
  private down(action: string, not?: string): boolean {
    const kb = this.scene.input.keyboard;
    if (!kb) return false;
    for (const name of keysFor(action)) {
      if (name === not) continue;
      if (!this.keys[name]) {
        try {
          this.keys[name] = kb.addKey(name, ["SPACE", "TAB", "UP", "DOWN", "LEFT", "RIGHT"].includes(name));
        } catch {
          continue;
        }
      }
      if (this.keys[name].isDown) return true;
    }
    return false;
  }

  private pad(): Phaser.Input.Gamepad.Gamepad | null {
    const gp = this.scene.input.gamepad;
    if (!gp || !gp.total) return null;
    return gp.getPad(0) ?? null;
  }

  move(): { x: number; y: number } {
    const k = this.keys;
    const fp = this.fp;
    // (first person: the left and right arrows turn you, so they don't also step sideways)
    let x = (this.down("right", fp ? "RIGHT" : undefined) ? 1 : 0) - (this.down("left", fp ? "LEFT" : undefined) ? 1 : 0);
    let y = (this.down("down") ? 1 : 0) - (this.down("up") ? 1 : 0);
    const p = this.pad();
    if (p && Math.hypot(p.leftStick.x, p.leftStick.y) > 0.2) {
      x = p.leftStick.x;
      y = p.leftStick.y;
    }
    if (TOUCH.enabled && Math.hypot(TOUCH.mx, TOUCH.my) > 0.1) {
      x = TOUCH.mx;
      y = TOUCH.my;
    }
    if (fp) {
      // forward is where you're looking, sideways is across it
      if (this.invertX) x = -x;
      const c = Math.cos(fp.move ?? fp.yaw);
      const s = Math.sin(fp.move ?? fp.yaw);
      const ahead = -y;
      const across = fp.corridor ? 0 : x;
      x = c * ahead - s * across;
      y = s * ahead + c * across;
    }
    if (x || y) this.lastMoveAngle = Math.atan2(y, x);
    if (this.invertX && !fp) x = -x;
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  /** Aim angle from the player position (world coords). */
  aim(px: number, py: number): number {
    if (this.fp) return (this.pointerAngle = this.fp.yaw);
    if (isMobile()) {
      // phones: the phone combat controls aim (auto-aim, FIRE's slide-to-aim); null leaves it to the code below
      const a = phoneHooks()?.aim?.(this.scene, px, py);
      if (a !== null && a !== undefined) return (this.pointerAngle = a);
      // a controller connected to the phone: its right stick aims when pushed (research S6)
      const rp = this.pad();
      if (rp && Math.hypot(rp.rightStick.x, rp.rightStick.y) > 0.5) return (this.pointerAngle = Math.atan2(rp.rightStick.y, rp.rightStick.x));
    }
    if (TOUCH.enabled && !this.scene.input.mousePointer?.isDown && this.scene.input.activePointer.wasTouch) {
      this.pointerAngle = (autoAimAllowed() ? this.autoAim : null) ?? this.lastMoveAngle;
      return this.pointerAngle;
    }
    const p = this.pad();
    if (p && Math.hypot(p.rightStick.x, p.rightStick.y) > 0.5) {
      this.aimFromPad = true;
      this.pointerAngle = Math.atan2(p.rightStick.y, p.rightStick.x);
      return this.pointerAngle;
    }
    const ptr = this.aimPtr();
    // the pointer's screen position, re-projected every frame (the camera moves as you walk, so the aim follows)
    const wp = this.scene.cameras.main.getWorldPoint(ptr.x, ptr.y);
    if (!this.aimFromPad || ptr.isDown) {
      this.pointerAngle = Math.atan2(wp.y - py, wp.x - px);
      this.aimFromPad = false;
    }
    return this.pointerAngle;
  }

  aimPoint(): { x: number; y: number } {
    if (this.fp) return this.fp.point();
    if (isMobile()) {
      const p = phoneHooks()?.aimPoint?.(this.scene);
      if (p) return p;
    }
    const ptr = this.aimPtr();
    if (TOUCH.enabled && ptr.wasTouch && this.autoAimPoint && autoAimAllowed()) return this.autoAimPoint;
    return this.scene.cameras.main.getWorldPoint(ptr.x, ptr.y);
  }

  /**
   * Side-scrolling rooms: the pad's A is JUMP there (attack stays on RT), unless A is the attack button you chose.
   * Set by the player every frame.
   */
  aJumps = false;
  private aIsJump(): boolean {
    return this.aJumps && padFor("attack")[0] !== 0;
  }

  attackHeld(): boolean {
    // (first person with the sword out: the trigger is the sword's, see attackRaw)
    if (this.fp?.blade) return false;
    return this.attackRaw();
  }

  /** The attack button itself, whatever it's swinging. */
  attackRaw(): boolean {
    const ptr = this.scene.input.activePointer;
    const p0 = this.pad();
    // (A jumps in a side-scrolling room: it doesn't also swing)
    const p = p0 && this.aIsJump() && btnDown(p0, 0) ? { buttons: p0.buttons.map((b, i) => (i === 0 ? { value: 0, pressed: false } : b)) } : p0;
    if (TOUCH.enabled && TOUCH.attack) return true;
    if (ptr.wasTouch && TOUCH.enabled) return this.down("attack") || padHeld(p, "attack");
    return (ptr.isDown && ptr.leftButtonDown()) || this.down("attack") || padHeld(p, "attack");
  }

  private edge(name: string, down: boolean): boolean {
    if (TOUCH.edges.has(name)) {
      TOUCH.edges.delete(name);
      return true;
    }
    if (down) {
      if (this.pressedOnce.has(name)) return false;
      this.pressedOnce.add(name);
      return true;
    }
    this.pressedOnce.delete(name);
    return false;
  }

  /** After a dialogue closes, ignore keys that are still held until they are released. */
  swallow() {
    for (const n of ["jump", "interact", "dodge", "special", "burst", "bottle", "bongo", "pause", "swap", "fart", "transform", "cume", "bike"]) this.pressedOnce.add(n);
    TOUCH.edges.clear();
  }

  special(): boolean {
    const ptr = this.scene.input.activePointer;
    const p = this.pad();
    return this.edge("special", (ptr.isDown && !ptr.wasTouch && ptr.rightButtonDown()) || this.down("special") || padHeld(p, "special"));
  }
  /** Is SPECIAL held right now? (For charged moves: right mouse, the key, the pad button or the touch button.) */
  specialHeld(): boolean {
    const ptr = this.scene.input.activePointer;
    return (ptr.isDown && !ptr.wasTouch && ptr.rightButtonDown()) || this.down("special") || TOUCH.held.has("special") || padHeld(this.pad(), "special");
  }
  dodge(): boolean {
    const p = this.pad();
    return this.edge("dodge", this.down("dodge", this.fp?.corridor ? "SPACE" : undefined) || padHeld(p, "dodge"));
  }
  bottle(): boolean {
    const p = this.pad();
    return this.edge("bottle", this.down("bottle") || padHeld(p, "bottle"));
  }
  bongo(): boolean {
    const p = this.pad();
    return this.edge("bongo", this.down("bongo") || padHeld(p, "bongo"));
  }
  burst(): boolean {
    const p = this.pad();
    return this.edge("burst", this.down("burst") || padHeld(p, "burst"));
  }
  /** Let one rip. */
  fart(): boolean {
    const p = this.pad();
    return this.edge("fart", this.down("fart") || padHeld(p, "fart"));
  }
  /** GOLDEN JUICE TRANSFORMATION. */
  transform(): boolean {
    return this.edge("transform", this.down("transform") || padHeld(this.pad(), "transform"));
  }
  /** CUMEHAMEHA (while golden). */
  cume(): boolean {
    return this.edge("cume", this.down("cume") || padHeld(this.pad(), "cume"));
  }
  /** Is SWAP being held right now? (Tap = next gun, hold = the weapon picker.) */
  swapHeld(): boolean {
    const p = this.pad();
    return this.down("swap") || TOUCH.held.has("swap") || padHeld(p, "swap");
  }
  /** Swap between fists and found guns. */
  swap(): boolean {
    const p = this.pad();
    return this.edge("swap", this.down("swap") || padHeld(p, "swap"));
  }
  /** Side-scrolling rooms: W / Up / joystick up. */
  jump(): boolean {
    const k = this.keys;
    const p = this.pad();
    if (this.fp?.corridor) {
      const kb = this.scene.input.keyboard;
      if (kb && !this.keys.SPACE) this.keys.SPACE = kb.addKey("SPACE", true);
      return this.edge("jump", !!this.keys.SPACE?.isDown || (this.aIsJump() && btnDown(p, 0)));
    }
    const stickUp = (TOUCH.enabled && TOUCH.my < -0.6) || !!(p && p.leftStick.y < -0.6);
    return this.edge("jump", this.down("up") || stickUp || (this.aIsJump() && btnDown(p, 0)));
  }
  /** Get on / off the bike (town only): the key, the left stick's click, or the phone's BIKE button. */
  bike(): boolean {
    const p = this.pad();
    const l3 = !!p && btnDown(p, PAD_BIKE) && !PAD_BIKE_CLASH.some((a) => padFor(a).includes(PAD_BIKE));
    return this.edge("bike", this.down("bike") || l3);
  }
  /** USE. `aToo`: places with nothing to hit (home, the Kreddle Strip) also take the pad's A, the button menus confirm with. */
  interact(aToo = false): boolean {
    const p = this.pad();
    return this.edge("interact", this.down("interact") || padHeld(p, "interact") || (aToo && btnDown(p, 0)));
  }
  /** Was the last pause() the pad's Start (not Esc)? Places where Esc means "leave" pause on Start instead. */
  pausedByPad = false;
  pause(): boolean {
    const p = this.pad();
    const start = !!btnDown(p, PAD_START);
    const hit = this.edge("pause", this.keys.ESC.isDown || start);
    if (hit) this.pausedByPad = start && !this.keys.ESC.isDown;
    return hit;
  }

  /** Start on a pad: the pause menu over this scene (where Esc leaves instead: the Strip, the Club, the Venue). */
  padPause(): boolean {
    if (!this.pausedByPad) return false;
    const sc = this.scene;
    sc.scene.launch("Menu", { mode: "pause", caller: sc.scene.key });
    sc.scene.bringToTop("Menu");
    sc.scene.pause();
    return true;
  }
}

/** Auto-aim can be switched off in Settings (it's on unless the player turned it off). */
export function autoAimAllowed(): boolean {
  return G.meta?.settings?.autoAim !== false;
}
