import { describe, expect, it } from "vitest";
import { BTN, keyInfo, nearest, PadEdges, PAD_OWNERS, rankOrder, readRaw, REPEAT, stepIndex, stickDir, STICK, topRank, type RawPad } from "../src/game/systems/padNavCore";
import { btnDown, padConsumed, PAD_DEFAULTS, PAD_START } from "../src/game/systems/padbinds";

/** A pad with these buttons down and the left stick at (x, y). */
const pad = (down: number[] = [], x = 0, y = 0): RawPad => ({ buttons: Array.from({ length: 17 }, (_, i) => down.includes(i)), axes: [x, y, 0, 0] });

describe("controller menu layer: the button map", () => {
  it("is the W3C standard layout the bindings use (A confirm, B back, Start pause)", () => {
    expect(BTN.A).toBe(0);
    expect(BTN.B).toBe(1);
    expect(BTN.X).toBe(2);
    expect(BTN.Y).toBe(3);
    expect(BTN.LB).toBe(4);
    expect(BTN.RB).toBe(5);
    expect(BTN.VIEW).toBe(8);
    expect(BTN.START).toBe(PAD_START);
    expect([BTN.UP, BTN.DOWN, BTN.LEFT, BTN.RIGHT]).toEqual([12, 13, 14, 15]);
  });

  it("A and B are fight buttons too (attack, dodge): that's why a layer must own the pad to use them", () => {
    expect(PAD_DEFAULTS.attack).toContain(BTN.A);
    expect(PAD_DEFAULTS.dodge).toContain(BTN.B);
    expect(PAD_DEFAULTS.interact).toContain(BTN.X);
  });

  it("reads a browser pad: pressed, or a trigger past a third of the way", () => {
    const r = readRaw({ buttons: [{ pressed: true, value: 1 }, { pressed: false, value: 0.2 }, undefined, { value: 0.5 }], axes: [0.1, -0.2] });
    expect(r.buttons.slice(0, 4)).toEqual([true, false, false, true]);
    expect(r.buttons.length).toBeGreaterThanOrEqual(17);
    expect(r.axes).toEqual([0.1, -0.2]);
  });

  it("the menu owners (scenes that read the pad themselves) are known", () => {
    expect(PAD_OWNERS).toEqual(expect.arrayContaining(["Menu", "Slots", "Difficulty"]));
  });

  it("names keys for the synthetic key path", () => {
    expect(keyInfo("Enter")).toEqual({ key: "Enter", code: "Enter", keyCode: 13 });
    expect(keyInfo("Escape")?.keyCode).toBe(27);
    expect(keyInfo("Space")).toEqual({ key: " ", code: "Space", keyCode: 32 });
    expect(keyInfo("e")).toEqual({ key: "e", code: "KeyE", keyCode: 69 });
    expect(keyInfo("3")).toEqual({ key: "3", code: "Digit3", keyCode: 51 });
    expect(keyInfo("NoSuchKey")).toBeNull();
  });
});

describe("controller menu layer: presses and key repeat", () => {
  it("a button counts once, on the way down", () => {
    const e = new PadEdges();
    expect(e.step(pad([0]), 0).pressed).toEqual(["A"]);
    expect(e.step(pad([0]), 16).pressed).toEqual([]);
    expect(e.step(pad([]), 32)).toEqual({ pressed: [], released: [0] });
    expect(e.step(pad([0]), 48).pressed).toEqual(["A"]);
  });

  it("a held direction repeats: first after REPEAT.first, then every REPEAT.every", () => {
    const e = new PadEdges();
    const t: number[] = [];
    for (let now = 0; now <= REPEAT.first + REPEAT.every * 3; now += 10) if (e.step(pad([BTN.DOWN]), now).pressed.includes("DOWN")) t.push(now);
    expect(t[0]).toBe(0);
    expect(t[1]).toBeGreaterThanOrEqual(REPEAT.first);
    expect(t[1]).toBeLessThan(REPEAT.first + 10);
    expect(t[2] - t[1]).toBeGreaterThanOrEqual(REPEAT.every);
    expect(t.length).toBe(5);
  });

  it("buttons never repeat", () => {
    const e = new PadEdges();
    let n = 0;
    for (let now = 0; now < 2000; now += 16) n += e.step(pad([BTN.A]), now).pressed.length;
    expect(n).toBe(1);
  });

  it("the left stick is a d-pad too, with hysteresis (no chatter at the edge)", () => {
    expect(stickDir(0, STICK.on + 0.01, null)).toBe("DOWN");
    expect(stickDir(0, STICK.on - 0.01, null)).toBeNull();
    // once pointing down it stays down until it drops under the lower threshold
    expect(stickDir(0, STICK.off + 0.05, "DOWN")).toBe("DOWN");
    expect(stickDir(0, STICK.off - 0.05, "DOWN")).toBeNull();
    expect(stickDir(-0.9, 0.2, null)).toBe("LEFT");
    const e = new PadEdges();
    expect(e.step(pad([], 0.9, 0), 0).pressed).toEqual(["RIGHT"]);
    expect(e.step(pad([], 0.5, 0), 16).pressed).toEqual([]);
    expect(e.step(pad([], 0.1, 0), 32).pressed).toEqual([]);
    expect(e.step(pad([], 0.9, 0), 48).pressed).toEqual(["RIGHT"]);
  });

  it("the d-pad and the stick held the same way are one direction (one press)", () => {
    const e = new PadEdges();
    expect(e.step(pad([BTN.UP], 0, -0.9), 0).pressed).toEqual(["UP"]);
    expect(e.dirHeld(pad([], 0, -0.9), "UP")).toBe(true);
  });

  it("reset forgets what was held", () => {
    const e = new PadEdges();
    e.step(pad([BTN.A]), 0);
    e.reset();
    expect(e.step(pad([BTN.A]), 16).pressed).toEqual(["A"]);
  });
});

describe("controller menu layer: the highlight", () => {
  it("goes to the nearest thing that way, and nowhere if nothing lies that way", () => {
    const s = [
      { x: 100, y: 100 },
      { x: 100, y: 150 },
      { x: 300, y: 100 },
    ];
    expect(nearest(s, 0, 0, 1)).toBe(1);
    expect(nearest(s, 0, 1, 0)).toBe(2);
    expect(nearest(s, 0, -1, 0)).toBe(-1);
    expect(nearest(s, 1, 0, -1)).toBe(0);
  });

  it("settings: down from the first tab reaches the first row, not CONTROLS far below (F14)", () => {
    // the measured layout: the tab, the first row's "−" button, and CONTROLS at the foot of the page
    const s = [
      { x: 380, y: 104 },
      { x: 545, y: 152 },
      { x: 360, y: 478 },
    ];
    expect(nearest(s, 0, 0, 1)).toBe(1);
  });

  it("straight below beats diagonally below", () => {
    const s = [
      { x: 0, y: 0 },
      { x: 60, y: 50 },
      { x: 0, y: 60 },
    ];
    expect(nearest(s, 0, 0, 1)).toBe(2);
  });

  it("with nothing highlighted yet, the first one", () => {
    expect(nearest([{ x: 5, y: 5 }], -1, 0, 1)).toBe(0);
    expect(nearest([], -1, 0, 1)).toBe(-1);
  });

  it("choice lists wrap round", () => {
    expect(stepIndex(-1, 3, 1)).toBe(0);
    expect(stepIndex(-1, 3, -1)).toBe(2);
    expect(stepIndex(2, 3, 1)).toBe(0);
    expect(stepIndex(0, 3, -1)).toBe(2);
    expect(stepIndex(0, 0, 1)).toBe(-1);
  });
});

describe("controller menu layer: who has the pad", () => {
  it("the top scene's layer, then the higher priority, then the newest", () => {
    const town = { id: "town", sceneIndex: 3, prio: 0, seq: 1 };
    const box = { id: "box", sceneIndex: 3, prio: 10, seq: 0 };
    const skip = { id: "skip", sceneIndex: 3, prio: 11, seq: 5 };
    const tv = { id: "tv", sceneIndex: 7, prio: 0, seq: 2 };
    expect(topRank([town, box])?.id).toBe("box");
    expect(topRank([town, box, tv])?.id).toBe("tv");
    expect(rankOrder([town, box, skip]).map((l) => l.id)).toEqual(["skip", "box", "town"]);
    const newer = { id: "newer", sceneIndex: 3, prio: 0, seq: 9 };
    expect(topRank([town, newer])?.id).toBe("newer");
    expect(topRank([])).toBeNull();
  });
});

describe("controller menu layer: a used button isn't seen again until let go", () => {
  it("btnDown says up for a consumed button, and down again once the layer lets it go", () => {
    const p = { buttons: Array.from({ length: 17 }, (_, i) => ({ value: i === 0 ? 1 : 0, pressed: i === 0 })) };
    expect(btnDown(p, 0)).toBe(true);
    padConsumed.add(0);
    try {
      expect(btnDown(p, 0)).toBe(false);
    } finally {
      padConsumed.delete(0);
    }
    expect(btnDown(p, 0)).toBe(true);
  });
});
