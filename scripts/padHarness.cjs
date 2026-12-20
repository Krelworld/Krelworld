// Controller (gamepad) test harness for Playwright: a fake standard pad the page sees through navigator.getGamepads.
// Used by scripts/pad-smoke.cjs. Only pad input drives the game; the debug API (window.__krel) sets up state.
const { chromium } = require("playwright");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Runs in the page before its own scripts: the fake pad and window.__pad to drive it. */
function padInit() {
  const mk = () => ({ pressed: false, touched: false, value: 0 });
  const pad = { id: "Xbox test pad (STANDARD GAMEPAD)", index: 0, connected: true, mapping: "standard", timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, mk), vibrationActuator: null };
  let on = true;
  navigator.getGamepads = () => (on ? [pad, null, null, null] : [null, null, null, null]);
  const bump = () => (pad.timestamp = performance.now());
  window.__pad = {
    pad,
    press(i) { pad.buttons[i] = { pressed: true, touched: true, value: 1 }; bump(); },
    release(i) { pad.buttons[i] = mk(); bump(); },
    stick(x, y) { pad.axes[0] = x; pad.axes[1] = y; bump(); },
    rstick(x, y) { pad.axes[2] = x; pad.axes[3] = y; bump(); },
    unplug() { on = false; },
    plug() { on = true; },
    connect() { const e = new Event("gamepadconnected"); e.gamepad = pad; window.dispatchEvent(e); },
  };
  window.addEventListener("load", () => setTimeout(() => window.__pad.connect(), 50));
}

class Pad {
  constructor(page) {
    this.page = page;
  }
  ev(fn, arg) {
    return this.page.evaluate(fn, arg);
  }
  async press(i) { await this.ev((i) => window.__pad.press(i), i); }
  async release(i) { await this.ev((i) => window.__pad.release(i), i); }
  /** A button press: down for `ms`, then up, then a short wait. */
  async tap(i, ms = 90, after = 160) {
    await this.press(i);
    await sleep(ms);
    await this.release(i);
    await sleep(after);
  }
  async taps(i, n, gap = 160) { for (let k = 0; k < n; k++) await this.tap(i, 90, gap); }
  async hold(i, ms) { await this.press(i); await sleep(ms); await this.release(i); await sleep(120); }
  async stick(x, y, ms = 0) {
    await this.ev(([x, y]) => window.__pad.stick(x, y), [x, y]);
    if (ms) {
      await sleep(ms);
      await this.ev(() => window.__pad.stick(0, 0));
      await sleep(120);
    }
  }
  async active() { return this.ev(() => window.__krel.active()); }
  async until(fn, arg, ms = 20000, what = "condition") {
    const t0 = Date.now();
    let last;
    while (Date.now() - t0 < ms) {
      try {
        last = await this.page.evaluate(fn, arg);
        if (last) return last;
      } catch (e) {
        last = String(e);
      }
      await sleep(120);
    }
    throw new Error(`timed out waiting for ${what} (last: ${JSON.stringify(last)}; active: ${JSON.stringify(await this.active().catch(() => "?"))})`);
  }
  async scene(key, ms = 30000) { return this.until((k) => window.__krel.active().includes(k), key, ms, `scene ${key}`); }
  async gone(key, ms = 15000) { return this.until((k) => !window.__krel.active().includes(k), key, ms, `scene ${key} to close`); }
  /** Which layer has the pad and what's highlighted. */
  async focus() { return this.ev(() => window.__krel.padFocus?.() ?? null); }
}

async function openGame(url, { headless = true } = {}) {
  const browser = await chromium.launch({ headless, args: ["--autoplay-policy=no-user-gesture-required"] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.addInitScript(padInit);
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e.message).slice(0, 300)));
  // (the game's crash guard catches errors in the loop and logs them: those count too)
  page.on("console", (m) => m.type() === "error" && /\[krel\] caught/.test(m.text()) && errors.push(m.text().slice(0, 300)));
  await page.goto(url, { waitUntil: "domcontentloaded" });
  const pad = new Pad(page);
  await pad.until(() => !!window.__krel && window.__krel.active().includes("Enter"), null, 240000, "the Enter gate");
  await pad.until(() => window.__krel.game.scene.getScenes(true)[0].input.gamepad.total === 1, null, 20000, "Phaser to see the pad");
  return { browser, ctx, page, pad, errors };
}

module.exports = { openGame, Pad, sleep, padInit };
