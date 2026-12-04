import Phaser from "phaser";

/**
 * CONTROLLER MENU NAVIGATION: one layer for every screen that isn't the fight itself.
 *
 * In a fight the pad is read by src/game/combat/Controls.ts (A attack, B dodge, X use...). Everywhere else (a dialogue
 * box, a panel, a menu, a card, a minigame's screens) the same buttons mean the usual console things:
 *   A confirm / advance · B back / close / cancel · d-pad or left stick move the highlight (with key repeat)
 *   LB / RB page or tab · Y skip (where the keyboard has a skip) · Start pause (where the keyboard has Esc to pause)
 *
 * A screen asks for this by registering a layer (padLayer) for as long as it has focus. Each frame the topmost live
 * layer gets the presses; a press it handles is "consumed": Controls and the menus that read the pad themselves don't
 * see that button again until it is let go, so one press never both closes a box and swings a punch.
 * A layer either calls its own handlers or taps a key the screen already understands (a synthetic keydown/keyup on
 * window, which reaches the scene's own keyboard handlers), and it can move a highlight over whatever is clickable on
 * screen and press it (A fires the same pointer events a click would).
 *
 * With no controller connected none of this does anything: no listeners, no objects, no timers (the laptop
 * fingerprint stays the same). The per-frame poll is attached to the game loop's callback, not an event listener.
 */

import { BTN, DIRS, DIR_VEC, GLYPH, PadEdges, PAD_OWNERS, keyInfo, nearest, readRaw, rankOrder, type Dir, type LayerRank, type PadBtn, type Spot } from "./padNavCore";
import { padConsumed as consumed } from "./padbinds";
/** How long a used button must read up before others may see it again (ms). */
const RELEASE_MS = 250;
const upSince = new Map<number, number>();
import { isMobile } from "../mobile/flag";
export * from "./padNavCore";

/** A key going down or up, as if typed (reaches window listeners and Phaser's keyboard alike). */
export function sendKey(name: string, type: "keydown" | "keyup") {
  const k = keyInfo(name);
  if (!k || typeof window === "undefined") return;
  const ev = new KeyboardEvent(type, { key: k.key, code: k.code, bubbles: true, cancelable: true });
  Object.defineProperty(ev, "keyCode", { get: () => k.keyCode });
  Object.defineProperty(ev, "which", { get: () => k.keyCode });
  window.dispatchEvent(ev);
}

/** Press and release a key, as if typed. */
export function tapKey(name: string) {
  sendKey(name, "keydown");
  sendKey(name, "keyup");
}

// ------------------------------------------------------------------ the live part

/** A handler: a function (return false to say "not mine", letting the press through), or a key name to tap. */
export type PadHandler = (() => unknown) | string;

export interface FocusOpts {
  /** What can be highlighted. Default: everything clickable on screen in the layer's scene (topmost only). */
  items?: () => Phaser.GameObjects.GameObject[];
  /** Where the highlight starts. Default: the first item (top-left). */
  initial?: () => Phaser.GameObjects.GameObject | null | undefined;
  /** Press the highlighted thing. Default: the pointer events a click would fire. */
  activate?: (o: Phaser.GameObjects.GameObject) => void;
}

export interface PadLayerDef {
  scene: Phaser.Scene;
  /** Same scene + id replaces the old layer (scenes are restarted, and register again in create). */
  id?: string;
  prio?: number;
  /** Extra condition for having focus (default: whenever its scene is running). */
  when?: () => boolean;
  /** Stops being considered (and is dropped) once this says false. */
  alive?: () => boolean;
  on?: Partial<Record<PadBtn, PadHandler>>;
  /** Move a highlight over clickable things (d-pad / stick) and press it with A. B with no handler presses a
   *  visible ✕ / BACK / CLOSE / CANCEL / LEAVE, or taps Esc. */
  focus?: boolean | FocusOpts;
  /** Presses this layer has no use for go on to the layer under it (a skip button over a dialogue box). */
  passDown?: boolean;
  /** Keys held down for as long as a button or direction is held (games that steer with held keys). */
  hold?: Partial<Record<PadBtn, string>>;
}

interface Layer extends Omit<PadLayerDef, "prio">, LayerRank {
  key: string;
  ignore: Set<number>;
  focused: Phaser.GameObjects.GameObject | null;
  wasLive?: boolean;
  /** Keys this layer is holding down (hold). */
  down?: Set<string>;
  /** Where the highlight last was on screen (to stay put when the screen redraws its buttons). */
  lastSpot?: Spot;
  box?: Phaser.GameObjects.Graphics;
}

let seq = 0;
const layers: Layer[] = [];
const edges = new PadEdges();
let current: Layer | null = null;
let attached = false;

/** The first connected pad, straight from the browser (no Phaser scene needed). */
export function firstPad(): Gamepad | null {
  try {
    if (typeof navigator === "undefined" || !navigator.getGamepads) return null;
    const list = navigator.getGamepads();
    let any: Gamepad | null = null;
    for (const p of list) {
      if (!p || p.connected === false) continue;
      if (p.index === 0) return p;
      any = any ?? p;
    }
    return any;
  } catch {
    return null;
  }
}

/** Is a controller connected? (Hints that name pad buttons show only then.) */
export function padOn(): boolean {
  return !!firstPad();
}

/** `kb` normally; `pad` while a controller is connected. */
export function padText(kb: string, pad: string): string {
  return padOn() ? pad : kb;
}

/**
 * An interact prompt ("E: Watch TV") with the pad's button instead of E while a controller is connected on a computer
 * (phones word their prompts themselves). `aToo`: this place also takes A for USE.
 */
export function padPrompt(label: string, aToo = false): string {
  if (!/^E(?=[: /])/.test(label) || isMobile() || !padOn()) return label;
  return label.replace(/^E/, aToo ? `${GLYPH.A}/${GLYPH.X}` : GLYPH.X).replace(/ \/ ATTACK:/, " / RT:");
}

/** Register a layer; returns a function that removes it. */
export function padLayer(def: PadLayerDef): () => void {
  const key = `${def.scene.sys.settings.key}:${def.id ?? "main"}`;
  for (let i = layers.length - 1; i >= 0; i--) if (layers[i].key === key && layers[i].scene === def.scene) drop(layers[i]);
  const held = firstPad();
  const ignore = new Set<number>();
  if (held) readRaw(held).buttons.forEach((b, i) => b && ignore.add(i));
  const l: Layer = { ...def, key, prio: def.prio ?? 0, seq: ++seq, sceneIndex: 0, ignore, focused: null };
  layers.push(l);
  return () => drop(l);
}

/**
 * While a cutscene or set piece plays: Y / View (and any `extra` buttons) tap the key the keyboard skips it with
 * (Tab, Esc...). It sits over a dialogue box and passes it everything else (the box's own Y taps Tab, so a Tab skip
 * works through it too). Gone when `alive` says false, or when off() (returned) is called.
 */
export function padSkip(scene: Phaser.Scene, key = "Tab", o: { extra?: PadBtn[]; buttons?: PadBtn[]; alive?: () => boolean; id?: string } = {}): () => void {
  const on: Partial<Record<PadBtn, PadHandler>> = {};
  for (const b of [...(o.buttons ?? ["Y", "VIEW"]), ...(o.extra ?? [])]) on[b] = key;
  // (`id`: one per scene for a skip that lasts as long as the scene, so a restart replaces it)
  return padLayer({ scene, id: o.id ?? padId("skip"), prio: 11, passDown: true, alive: o.alive, on });
}

/** A unique id for layers made by a widget (dialogue boxes), so they don't replace each other. */
export function padId(prefix: string) {
  return `${prefix}#${++seq}`;
}

function drop(l: Layer) {
  const i = layers.indexOf(l);
  if (i >= 0) layers.splice(i, 1);
  releaseHeld(l);
  hideBox(l);
  if (current === l) current = null;
}

/** Let go of every key a layer is holding. */
function releaseHeld(l: Layer) {
  for (const k of l.down ?? []) sendKey(k, "keyup");
  l.down?.clear();
}

function hideBox(l: Layer) {
  if (l.box && l.box.active) l.box.destroy();
  l.box = undefined;
  l.focused = null;
  l.lastSpot = undefined;
}

function running(sc: Phaser.Scene): boolean {
  const sys = sc.sys;
  return !!sys && !!sys.settings && sys.settings.status === Phaser.Scenes.RUNNING && sys.isActive();
}

function eligible(game: Phaser.Game, l: Layer): boolean {
  if (l.alive && !l.alive()) {
    drop(l);
    return false;
  }
  if (!running(l.scene)) return false;
  const key = l.scene.sys.settings.key;
  for (const o of PAD_OWNERS) if (o !== key && game.scene.isActive(o)) return false;
  try {
    return l.when ? !!l.when() : true;
  } catch {
    return false;
  }
}

/** Attach the per-frame poll to the game loop (once). Called from BootScene. */
export function attachPadNav(game: Phaser.Game) {
  if (attached) return;
  attached = true;
  const loop = game.loop as unknown as { callback: (t: number, d: number) => void };
  const wrap = (orig: (t: number, d: number) => void) => (t: number, d: number) => {
    try {
      tick(game, t);
    } catch (e) {
      console.warn("padNav", e);
    }
    orig(t, d);
  };
  // the loop's callback is set when the game boots (before any scene's create runs)
  loop.callback = wrap(loop.callback);
}

let frames = 0;
/** In a layer's ignore set: a direction (d-pad or stick) held as it took the pad. */
const DIR_CODE = 100;
const dirCode = (b: PadBtn) => DIR_CODE + (DIRS as readonly string[]).indexOf(b);

function tick(game: Phaser.Game, now: number) {
  // (now and then, forget layers whose owner has gone: dialogue boxes and panels come and go all game)
  if (++frames % 120 === 0) {
    for (let i = layers.length - 1; i >= 0; i--) {
      const l = layers[i];
      try {
        if (l.alive && !l.alive()) drop(l);
      } catch {
        drop(l);
      }
    }
  }
  const p = firstPad();
  if (!p) {
    for (const l of layers) releaseHeld(l);
    if (current) hideBox(current);
    current = null;
    edges.reset();
    consumed.clear();
    upSince.clear();
    return;
  }
  const raw = readRaw(p);
  const st = edges.step(raw, now);
  // a used button stays used until it has read up for a moment: the scene's own Phaser pad snapshot (what Controls
  // reads) can lag the raw state by a few frames, and an early release let the closing A/X reopen the talk
  for (const i of [...consumed]) {
    if (raw.buttons[i]) upSince.delete(i);
    else if (!upSince.has(i)) upSince.set(i, now);
    else if (now - (upSince.get(i) as number) >= RELEASE_MS) {
      consumed.delete(i);
      upSince.delete(i);
    }
  }
  const live = layers.filter((l) => eligible(game, l));
  for (const l of live) l.sceneIndex = game.scene.getIndex(l.scene);
  const held = () => {
    const ig = new Set(raw.buttons.map((b, i) => (b ? i : -1)).filter((i) => i >= 0));
    // (a direction held on the stick: its own code, so holding the d-pad's SWAP doesn't block the stick)
    DIRS.forEach((d, i) => edges.dirHeld(raw, d) && ig.add(DIR_CODE + i));
    return ig;
  };
  // a layer that has just come to life (or to the top): whatever is held now (the press that opened it) doesn't count
  // until it's let go
  for (const l of layers) {
    const isLive = live.includes(l);
    if (isLive && !l.wasLive) l.ignore = held();
    l.wasLive = isLive;
  }
  const order = rankOrder(live);
  const top = order[0] ?? null;
  if (top !== current) {
    if (current) hideBox(current);
    current = top;
    if (top) top.ignore = held();
  }
  for (const l of layers) {
    for (const i of [...l.ignore]) if (i >= 0 && !raw.buttons[i]) l.ignore.delete(i);
    DIRS.forEach((d, i) => l.ignore.has(DIR_CODE + i) && !edges.dirHeld(raw, d) && l.ignore.delete(DIR_CODE + i));
  }
  // the top layer gets each press; one marked passDown hands on what it doesn't use to the layer under it
  const chain: Layer[] = [];
  for (const l of order) {
    chain.push(l);
    if (!l.passDown) break;
  }
  // held keys: only while the layer has the pad
  for (const l of layers) {
    if (!l.hold && !l.down?.size) continue;
    if (!chain.includes(l)) {
      releaseHeld(l);
      continue;
    }
    l.down = l.down ?? new Set();
    // (several buttons can hold the same key: it's down while any of them is)
    const want = new Map<string, boolean>();
    for (const [b, key] of Object.entries(l.hold ?? {}) as [PadBtn, string][]) {
      const isDir = (DIRS as readonly string[]).includes(b);
      const on = (isDir ? edges.dirHeld(raw, b as Dir) && !l.ignore.has(dirCode(b)) : !!raw.buttons[BTN[b]] && !l.ignore.has(BTN[b]));
      want.set(key, !!want.get(key) || on);
      if (on && !isDir) consumed.add(BTN[b]);
    }
    for (const [key, on] of want) {
      if (on && !l.down.has(key)) {
        l.down.add(key);
        sendKey(key, "keydown");
      } else if (!on && l.down.has(key)) {
        l.down.delete(key);
        sendKey(key, "keyup");
      }
    }
  }
  if (!top) return;
  if (top.focus) showFocus(top, false);
  for (const b of st.pressed) {
    if (current !== top) break; // a handler closed this layer: the rest of this frame's presses aren't its
    const isDir = (DIRS as readonly string[]).includes(b);
    for (const l of chain) {
      if (!layers.includes(l)) continue;
      if (isDir ? l.ignore.has(dirCode(b)) : l.ignore.has(BTN[b])) break;
      if (handle(l, b)) {
        consumed.add(BTN[b]);
        if (isDir) l.ignore.delete(dirCode(b));
        break;
      }
    }
  }
}

function handle(l: Layer, b: PadBtn): boolean {
  const h = l.on?.[b];
  if (h !== undefined) {
    if (typeof h === "string") {
      tapKey(h);
      return true;
    }
    // (a handler that says false passes the press on: to the highlight, or to the game)
    if (h() !== false) return true;
  }
  if (l.focus) {
    if ((DIRS as readonly string[]).includes(b)) {
      const [dx, dy] = DIR_VEC[b as Dir];
      moveFocus(l, dx, dy);
      return true;
    }
    if (b === "A") {
      const o = showFocus(l, true);
      if (o) press(l, o);
      return true;
    }
    if (b === "B") {
      const back = focusItems(l).find((o) => BACK_RX.test(labelOf(o)));
      if (back) press(l, back);
      else tapKey("Escape");
      return true;
    }
  }
  return false;
}

const BACK_RX = /^\s*[◀←[(]?\s*(✕|×|✖|x$|back|close|cancel|leave|exit|done|end\b)/i;

/** Press the visible ✕ / BACK / CLOSE / CANCEL / LEAVE / END button in a scene, if it has one. */
export function pressBack(sc: Phaser.Scene): boolean {
  const b = autoItems(sc).find((o) => BACK_RX.test(labelOf(o)));
  if (!b) return false;
  pressObject(sc, b);
  return true;
}

/** Start on a pad, where the keyboard has no pause (minigames): the pause menu over the scene, as on a phone. */
export function padPauseMenu(sc: Phaser.Scene): boolean {
  const mgr = sc.game.scene;
  if (mgr.isActive("Menu") || mgr.isPaused("Menu") || !sc.sys.isActive()) return false;
  sc.scene.launch("Menu", { mode: "pause", caller: sc.scene.key });
  sc.scene.bringToTop("Menu");
  sc.scene.pause();
  return true;
}

/** The words on a clickable thing (its own text, or its button container's label). */
export function labelOf(o: Phaser.GameObjects.GameObject): string {
  const t = o as unknown as { text?: string; parentContainer?: { label?: { text?: string } } };
  if (typeof t.text === "string") return t.text;
  const lab = t.parentContainer?.label?.text;
  return typeof lab === "string" ? lab : "";
}

interface Bounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

function boundsOf(o: Phaser.GameObjects.GameObject): Bounds | null {
  const g = o as unknown as { getBounds?: () => Phaser.Geom.Rectangle };
  if (!g.getBounds) return null;
  try {
    const r = g.getBounds();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  } catch {
    return null;
  }
}

function scrollOf(o: Phaser.GameObjects.GameObject): [number, number] {
  let c = o as unknown as { scrollFactorX?: number; scrollFactorY?: number; parentContainer?: unknown };
  // a container's children are drawn with the outermost container's scroll factor
  while (c.parentContainer) c = c.parentContainer as typeof c;
  return [c.scrollFactorX ?? 1, c.scrollFactorY ?? 1];
}

/** Where a game object's middle is on screen (game pixels). */
function screenOf(sc: Phaser.Scene, o: Phaser.GameObjects.GameObject, b: Bounds): Spot {
  const cam = sc.cameras.main;
  const [sx, sy] = scrollOf(o);
  const cx = b.x + b.w / 2 - cam.scrollX * sx;
  const cy = b.y + b.h / 2 - cam.scrollY * sy;
  const ox = cam.width * cam.originX;
  const oy = cam.height * cam.originY;
  return { x: cam.x + ox + (cx - ox) * cam.zoom, y: cam.y + oy + (cy - oy) * cam.zoom };
}

function fakePointer(sc: Phaser.Scene, x: number, y: number) {
  const ev = { stopPropagation() {}, preventDefault() {}, stopImmediatePropagation() {} };
  return {
    x, y, worldX: x, worldY: y, downX: x, downY: y, upX: x, upY: y, position: { x, y }, isDown: true, primaryDown: true,
    wasTouch: false, button: 0, buttons: 1, id: 1, camera: sc.cameras.main, event: ev,
    leftButtonDown: () => true, rightButtonDown: () => false, middleButtonDown: () => false,
    leftButtonReleased: () => true, rightButtonReleased: () => false, getDuration: () => 60, noButtonDown: () => false,
  };
}

/** Everything a click could press right now: input-enabled, on screen, with a pointer handler, and topmost there. */
function autoItems(sc: Phaser.Scene): Phaser.GameObjects.GameObject[] {
  const inp = sc.input as unknown as { _list: Phaser.GameObjects.GameObject[]; manager: { inputCandidate: (o: Phaser.GameObjects.GameObject, c: Phaser.Cameras.Scene2D.Camera) => boolean }; hitTestPointer: (p: unknown) => Phaser.GameObjects.GameObject[]; sortGameObjects: (l: Phaser.GameObjects.GameObject[], p: unknown) => Phaser.GameObjects.GameObject[] };
  if (!inp || !inp._list || !sc.input.enabled) return [];
  const cam = sc.cameras.main;
  const W = sc.scale.width;
  const H = sc.scale.height;
  const out: Phaser.GameObjects.GameObject[] = [];
  for (const o of inp._list) {
    const ev = o as unknown as Phaser.Events.EventEmitter;
    if (!o.input?.enabled || (!ev.listenerCount("pointerdown") && !ev.listenerCount("pointerup"))) continue;
    if (!inp.manager.inputCandidate(o, cam)) continue;
    if ((o as unknown as { alpha?: number }).alpha === 0) continue;
    const b = boundsOf(o);
    if (!b || b.w < 4 || b.h < 4) continue;
    // a full-screen tap zone or click-blocker isn't a button
    if (b.w * cam.zoom > W * 0.7 && b.h * cam.zoom > H * 0.5) continue;
    const s = screenOf(sc, o, b);
    if (s.x < 0 || s.y < 0 || s.x > W || s.y > H) continue;
    // only if a click there would reach it (nothing drawn over it takes the click)
    const fp = fakePointer(sc, s.x, s.y);
    const over = [...inp.hitTestPointer(fp)];
    if (over.length) {
      const top = inp.sortGameObjects(over, fp)[0];
      if (top !== o) continue;
    }
    out.push(o);
  }
  return out;
}

function focusItems(l: Layer): Phaser.GameObjects.GameObject[] {
  const f = typeof l.focus === "object" ? l.focus : {};
  try {
    return (f.items ? f.items() : autoItems(l.scene)).filter((o) => !!o && o.active);
  } catch {
    return [];
  }
}

function spots(l: Layer, list: Phaser.GameObjects.GameObject[]): Spot[] {
  return list.map((o) => {
    const b = boundsOf(o);
    return b ? screenOf(l.scene, o, b) : { x: 0, y: 0 };
  });
}

/** Keep the highlight on something that's still there (or the first item); `want`: make sure there is one. */
function showFocus(l: Layer, _want: boolean): Phaser.GameObjects.GameObject | null {
  const list = focusItems(l);
  if (!list.length) {
    if (l.box) l.box.setVisible(false);
    return null;
  }
  if (!l.focused || !list.includes(l.focused) || !l.focused.active) {
    const f = typeof l.focus === "object" ? l.focus : {};
    const ss = spots(l, list);
    let first = 0;
    const was = l.lastSpot;
    if (was) {
      // the highlighted thing was redrawn (a list re-rendered after a press): stay where it was
      let bd = Infinity;
      ss.forEach((s, i) => {
        const d = Math.hypot(s.x - was.x, s.y - was.y);
        if (d < bd) {
          bd = d;
          first = i;
        }
      });
      l.focused = null;
      setFocus(l, list[first]);
    } else {
      const init = f.initial?.();
      ss.forEach((s, i) => {
        if (s.y < ss[first].y - 8 || (Math.abs(s.y - ss[first].y) <= 8 && s.x < ss[first].x)) first = i;
      });
      setFocus(l, init && list.includes(init) ? init : list[first]);
    }
  }
  const fb = l.focused ? boundsOf(l.focused) : null;
  if (l.focused && fb) l.lastSpot = screenOf(l.scene, l.focused, fb);
  drawBox(l);
  return l.focused;
}

function setFocus(l: Layer, o: Phaser.GameObjects.GameObject | null) {
  if (l.focused === o) return;
  const old = l.focused as unknown as Phaser.Events.EventEmitter | null;
  if (old && (old as unknown as Phaser.GameObjects.GameObject).active && (old as unknown as Phaser.GameObjects.GameObject).scene) old.emit("pointerout", fakePointer(l.scene, 0, 0));
  l.focused = o;
  if (o) (o as unknown as Phaser.Events.EventEmitter).emit("pointerover", fakePointer(l.scene, 0, 0), 0, 0, { stopPropagation() {} });
}

function drawBox(l: Layer) {
  const o = l.focused;
  if (!o) return;
  const b = boundsOf(o);
  if (!b) return;
  if (!l.box || !l.box.active || l.box.scene !== l.scene) {
    l.box = l.scene.add.graphics().setDepth(1e7);
  }
  const [sx, sy] = scrollOf(o);
  l.scene.children.bringToTop(l.box);
  l.box.setScrollFactor(sx, sy).setVisible(true).clear();
  l.box.lineStyle(3, 0xffd23f, 1);
  l.box.strokeRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8);
}

function moveFocus(l: Layer, dx: number, dy: number) {
  const list = focusItems(l);
  if (!list.length) return;
  const cur = l.focused ? list.indexOf(l.focused) : -1;
  if (cur < 0) {
    showFocus(l, true);
    return;
  }
  const n = nearest(spots(l, list), cur, dx, dy);
  if (n >= 0) setFocus(l, list[n]);
  drawBox(l);
}

/** Press a game object the way a click does (pointerdown, then pointerup). */
export function pressObject(sc: Phaser.Scene, o: Phaser.GameObjects.GameObject) {
  const b = boundsOf(o);
  const s = b ? screenOf(sc, o, b) : { x: 0, y: 0 };
  const p = fakePointer(sc, s.x, s.y);
  const ev = o as unknown as Phaser.Events.EventEmitter;
  const lx = b ? b.w / 2 : 0;
  const ly = b ? b.h / 2 : 0;
  const data = p.event;
  if (ev.listenerCount("pointerdown")) ev.emit("pointerdown", p, lx, ly, data);
  if (o.active && ev.listenerCount("pointerup")) ev.emit("pointerup", p, lx, ly, data);
}

function press(l: Layer, o: Phaser.GameObjects.GameObject) {
  const f = typeof l.focus === "object" ? l.focus : {};
  if (f.activate) f.activate(o);
  else pressObject(l.scene, o);
}

/** For tests and the smoke script: the layer that has the pad right now. */
export function padFocusInfo(): { scene: string; id: string; focused: string } | null {
  if (!current) return null;
  return { scene: current.scene.sys.settings.key, id: current.id ?? "main", focused: current.focused ? labelOf(current.focused) : "" };
}
