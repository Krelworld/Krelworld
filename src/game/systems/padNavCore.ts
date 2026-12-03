/**
 * The pure part of the controller menu layer (src/game/systems/padNav.ts): the button names, edge detection with key
 * repeat, the highlight's "nearest that way" rule, which layer gets the pad, and the key table. No Phaser, so it is
 * tested in node (tests/padNav.test.ts).
 */

/** W3C "standard" layout, by index. */
export const BTN = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VIEW: 8, START: 9, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 } as const;
export type PadBtn = keyof typeof BTN;
export const DIRS = ["UP", "DOWN", "LEFT", "RIGHT"] as const;
export type Dir = (typeof DIRS)[number];
export const DIR_VEC: Record<Dir, [number, number]> = { UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0] };
const BTN_NAMES = Object.keys(BTN) as PadBtn[];

/** Key repeat for a held direction (ms): the first repeat, then every `every`. */
export const REPEAT = { first: 380, every: 110 };
/** The left stick counts as a direction past `on`, and stops counting below `off` (no chatter at the edge). */
export const STICK = { on: 0.55, off: 0.35 };
/** A button counts when pressed, or a trigger past a third of the way down (as padbinds.btnDown). */
export const TRIGGER = 0.3;

export interface RawPad {
  buttons: boolean[];
  axes: number[];
}

interface PadSource {
  buttons: readonly ({ pressed?: boolean; value?: number } | undefined)[];
  axes: readonly number[];
}

export function readRaw(p: PadSource): RawPad {
  const buttons: boolean[] = [];
  for (let i = 0; i < Math.max(17, p.buttons.length); i++) {
    const b = p.buttons[i];
    buttons.push(!!b && (!!b.pressed || (b.value ?? 0) > TRIGGER));
  }
  return { buttons, axes: [...p.axes] };
}

/** Which way the left stick points (dominant axis), with hysteresis against the previous answer. */
export function stickDir(ax: number, ay: number, was: Dir | null): Dir | null {
  if (was) {
    const [vx, vy] = DIR_VEC[was];
    if (ax * vx + ay * vy > STICK.off && Math.abs(vx ? ax : ay) >= Math.abs(vx ? ay : ax) * 0.8) return was;
  }
  if (Math.max(Math.abs(ax), Math.abs(ay)) < STICK.on) return null;
  if (Math.abs(ax) > Math.abs(ay)) return ax > 0 ? "RIGHT" : "LEFT";
  return ay > 0 ? "DOWN" : "UP";
}

export interface PadStep {
  /** Buttons (and directions, d-pad or stick) that went down this frame, plus repeats of a held direction. */
  pressed: PadBtn[];
  /** Button indexes that went up this frame. */
  released: number[];
}

/** Edge detection with key repeat for the directions. Feed it the pad every frame. */
export class PadEdges {
  private prev: boolean[] = [];
  private stick: Dir | null = null;
  private dirSince: Partial<Record<Dir, number>> = {};
  private dirNext: Partial<Record<Dir, number>> = {};

  /** Is this direction held (the d-pad button, or the stick)? */
  dirHeld(raw: RawPad, d: Dir): boolean {
    return !!raw.buttons[BTN[d]] || this.stick === d;
  }

  step(raw: RawPad, now: number): PadStep {
    const pressed: PadBtn[] = [];
    const released: number[] = [];
    this.stick = stickDir(raw.axes[0] ?? 0, raw.axes[1] ?? 0, this.stick);
    for (let i = 0; i < raw.buttons.length; i++) {
      const was = !!this.prev[i];
      const is = !!raw.buttons[i];
      if (!is && was) released.push(i);
      const name = BTN_NAMES[i];
      if (is && !was && name && !(DIRS as readonly string[]).includes(name)) pressed.push(name);
    }
    for (const d of DIRS) {
      const held = this.dirHeld(raw, d);
      if (!held) {
        delete this.dirSince[d];
        delete this.dirNext[d];
        continue;
      }
      if (this.dirSince[d] === undefined) {
        this.dirSince[d] = now;
        this.dirNext[d] = now + REPEAT.first;
        pressed.push(d);
      } else if (now >= (this.dirNext[d] ?? Infinity)) {
        this.dirNext[d] = now + REPEAT.every;
        pressed.push(d);
      }
    }
    this.prev = raw.buttons.slice();
    return { pressed, released };
  }

  /** Forget everything (a pad went away). */
  reset() {
    this.prev = [];
    this.stick = null;
    this.dirSince = {};
    this.dirNext = {};
  }
}

export interface Spot {
  x: number;
  y: number;
}

/**
 * The next thing to highlight from `cur` going (dx, dy): the nearest one that way, where being off to the side costs
 * one and a half times as much as being further along (so the next row of a list beats a button far below it in the
 * same column, and a button straight below beats one diagonally below). -1 if nothing lies that way.
 */
export function nearest(spots: Spot[], cur: number, dx: number, dy: number): number {
  const c = spots[cur];
  if (!c) return spots.length ? 0 : -1;
  let best = -1;
  let bestD = Infinity;
  spots.forEach((s, i) => {
    if (i === cur) return;
    const ox = s.x - c.x;
    const oy = s.y - c.y;
    const along = ox * dx + oy * dy;
    if (along <= 4) return;
    const across = Math.abs(ox * dy - oy * dx);
    const d = along + across * 1.5;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

/** Move through a simple list (choices, cards): wraps round. */
export function stepIndex(i: number, n: number, by: number): number {
  if (n <= 0) return -1;
  if (i < 0) return by > 0 ? 0 : n - 1;
  return (((i + by) % n) + n) % n;
}

export interface LayerRank {
  /** The layer's scene's place in the scene list (higher = drawn on top). */
  sceneIndex: number;
  prio: number;
  seq: number;
}

/** Which of the eligible layers gets the pad: the top scene's, then the highest priority, then the newest. */
export function topRank<T extends LayerRank>(list: T[]): T | null {
  let best: T | null = null;
  for (const l of list) {
    if (!best || l.sceneIndex > best.sceneIndex || (l.sceneIndex === best.sceneIndex && (l.prio > best.prio || (l.prio === best.prio && l.seq > best.seq)))) best = l;
  }
  return best;
}

/** All of them, the one that gets the pad first. */
export function rankOrder<T extends LayerRank>(list: T[]): T[] {
  return [...list].sort((a, b) => b.sceneIndex - a.sceneIndex || b.prio - a.prio || b.seq - a.seq);
}

/** Scenes that read the pad themselves (their own menus): while one is running, other scenes' layers stand aside. */
export const PAD_OWNERS = ["Menu", "Slots", "Difficulty", "Banter", "Enter", "PitLoan"];

/** Pad glyphs for hints (shown only while a pad is connected). */
export const GLYPH: Record<string, string> = { A: "Ⓐ", B: "Ⓑ", X: "Ⓧ", Y: "Ⓨ", LB: "LB", RB: "RB", LT: "LT", RT: "RT", VIEW: "View", START: "Start" };


const KEYS: Record<string, { key: string; code: string; keyCode: number }> = {
  Enter: { key: "Enter", code: "Enter", keyCode: 13 },
  Escape: { key: "Escape", code: "Escape", keyCode: 27 },
  Space: { key: " ", code: "Space", keyCode: 32 },
  Tab: { key: "Tab", code: "Tab", keyCode: 9 },
  Shift: { key: "Shift", code: "ShiftLeft", keyCode: 16 },
  Backspace: { key: "Backspace", code: "Backspace", keyCode: 8 },
  Delete: { key: "Delete", code: "Delete", keyCode: 46 },
  ArrowUp: { key: "ArrowUp", code: "ArrowUp", keyCode: 38 },
  ArrowDown: { key: "ArrowDown", code: "ArrowDown", keyCode: 40 },
  ArrowLeft: { key: "ArrowLeft", code: "ArrowLeft", keyCode: 37 },
  ArrowRight: { key: "ArrowRight", code: "ArrowRight", keyCode: 39 },
  "[": { key: "[", code: "BracketLeft", keyCode: 219 },
  "]": { key: "]", code: "BracketRight", keyCode: 221 },
};

/** The key a name stands for: the table above, a digit, or a letter. */
export function keyInfo(name: string): { key: string; code: string; keyCode: number } | null {
  if (KEYS[name]) return KEYS[name];
  if (/^[0-9]$/.test(name)) return { key: name, code: `Digit${name}`, keyCode: 48 + Number(name) };
  if (/^[a-zA-Z]$/.test(name)) return { key: name.toLowerCase(), code: `Key${name.toUpperCase()}`, keyCode: name.toUpperCase().charCodeAt(0) };
  return null;
}

