#!/usr/bin/env node
// CONTROLLER SMOKE TEST: the whole game with only a gamepad, on a computer (1280x720, no touch).
// A fake standard pad (scripts/padHarness.cjs) is the only input; the debug API (window.__krel) only sets up state
// (a new run, a place to start from, standing next to something).
//
//   npx vite --port 6161 --strictPort &
//   node scripts/pad-smoke.cjs --url http://localhost:6161/ [--only gate,title,...] [--headed]
//
// Steps: gate, title, newgame (character, difficulty, banter, the prologue skipped with Y), talk (the first
// conversation at home, by A), reopen (a Hub talk closed with X or A doesn't open again), tv (Home's telly opened with A, switched off with B), rack (the gun rack), shop (the
// Kreddle Exchange counter), pause (Start, SETTINGS, back, close), slots (SAVE GAME's slots, B back to the pause
// menu), fight (a dungeon room: Start pauses, Start resumes), picker (hold the swap button: the weapon picker, pick
// with the d-pad and letting go), finisher (a boss KRELTALITY: A), minigame (start, Start pauses, QUIT TO TITLE),
// cutscene (Y skips a cinematic beat), ending (the reaction card and DELETE CHAT, by d-pad + A).
// Prints "PAD SMOKE: OK" when every step passes.
const { openGame, sleep } = require("./padHarness.cjs");

const A = 0, B = 1, X = 2, Y = 3, LB = 4, RB = 5, VIEW = 8, START = 9, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15;

function args(argv) {
  const o = { url: "http://localhost:6161/", only: null, headed: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--url") o.url = argv[++i];
    else if (argv[i] === "--only") o.only = argv[++i].split(",");
    else if (argv[i] === "--headed") o.headed = true;
  }
  return o;
}
const O = args(process.argv.slice(2));

let failed = 0;
function check(name, ok, detail) {
  console.log(`${ok ? "  ok  " : "  FAIL"} ${name}${!ok && detail !== undefined ? `  ${JSON.stringify(detail)}` : ""}`);
  if (!ok) failed++;
  return ok;
}

/** The layer that has the pad (scene, id, highlighted label). */
const focus = (pad) => pad.focus();
const boxUp = async (pad) => /^dialogue/.test((await focus(pad))?.id ?? "");

/** Press A through a conversation until no dialogue box has the pad. */
async function talkThrough(pad, max = 80) {
  for (let i = 0; i < max; i++) {
    if (!(await boxUp(pad))) {
      await sleep(400);
      if (!(await boxUp(pad))) return i;
    }
    await pad.tap(A, 80, 220);
  }
  throw new Error("the conversation never ended on A");
}

/**
 * Arriving somewhere: 3D shots, intro cards and opening conversations can follow each other for a few seconds.
 * A skips / advances each one; done once nothing has come up for `quiet` ms.
 */
async function settle(pad, quiet = 3500) {
  let calm = 0;
  for (let i = 0; i < 400 && calm < quiet; i++) {
    const a = await pad.active();
    const busy = (await boxUp(pad)) || a.some((k) => /^__p3d|^DungeonIntro$|^Dialogue$/.test(k));
    if (busy) {
      await pad.tap(A, 80, 250);
      calm = 0;
    } else {
      await sleep(250);
      calm += 250;
    }
  }
}

/** Move the highlight with the d-pad until its label matches. */
async function focusTo(pad, rx, dir = DOWN, max = 16) {
  for (let i = 0; i < max; i++) {
    const f = await focus(pad);
    if (f && rx.test(f.focused)) return f;
    await pad.tap(dir, 80, 140);
  }
  throw new Error(`no highlight on ${rx} (last: ${JSON.stringify(await focus(pad))})`);
}

/** The pause menu's highlighted button. */
const menuFocus = (pad) => pad.ev(() => { const m = window.__krel.game.scene.getScene("Menu"); const b = m.focusables()[m.focus]; return b ? b.label.text : null; });
async function menuTo(pad, rx, max = 16) {
  for (let i = 0; i < max; i++) {
    const t = await menuFocus(pad);
    if (t && rx.test(t)) return t;
    await pad.tap(DOWN, 80, 140);
  }
  throw new Error(`pause menu: no ${rx} (last: ${await menuFocus(pad)})`);
}

/** Stand the player at (x, y) in a walking scene (setting up, not playing). */
const standAt = (pad, key, x, y) => pad.ev(([k, x, y]) => { const s = window.__krel.game.scene.getScene(k); const me = s.me ?? s.av; me.setPosition(x, y); }, [key, x, y]);

/** A fresh run at home (welcome conversation already had). */
async function atHome(pad, flags = {}) {
  await pad.ev((f) => {
    const k = window.__krel;
    k.newRun("FLENKY");
    k.setChapter(1, Object.assign({ home_seen: true, tv_klerble_welcome: true, prologue_done: true }, f));
    k.go("Home");
  }, flags);
  await pad.scene("Home");
  await sleep(1500);
  await talkThrough(pad);
}

const STEPS = {
  async gate(pad) {
    await pad.tap(A);
    await pad.scene("Title");
    check("the Enter gate takes A", true);
  },

  async title(pad) {
    await sleep(800);
    const f = await focus(pad);
    check("the title has a highlight on its first menu button", f && f.scene === "Title" && /NEW GAME|CONTINUE/.test(f.focused), f);
    await focusTo(pad, /^SETTINGS$/);
    await pad.tap(A);
    await pad.scene("Menu");
    check("A on SETTINGS opens the settings over the title", true);
    await sleep(400);
    await pad.tap(DOWN);
    const row = await menuFocus(pad);
    check("down from the first tab reaches a settings row (not CONTROLS at the foot)", row !== null && !/CONTROLS/.test(row), row);
    await pad.tap(B);
    await pad.gone("Menu");
    check("B closes the settings, back on the title", (await pad.active()).includes("Title"));
  },

  async newgame(pad) {
    if (!(await pad.active()).includes("Title")) {
      await pad.ev(() => window.__krel.go("Title"));
      await pad.scene("Title");
    }
    await sleep(600);
    await focusTo(pad, /^NEW GAME$/);
    await pad.tap(A);
    // (a run in the AUTO slot asks first: A on the highlighted NEW GAME)
    await sleep(700);
    if ((await pad.active()).includes("Title")) {
      const f = await focus(pad);
      if (f && /NEW GAME/.test(f.focused)) await pad.tap(A);
    }
    await pad.scene("CharSelect");
    await sleep(500);
    await pad.tap(RIGHT);
    const sel = await pad.ev(() => window.__krel.game.scene.getScene("CharSelect").sel);
    check("character select: the d-pad moves the pick", sel === 1, sel);
    await pad.tap(LEFT);
    await pad.tap(A);
    await pad.scene("Difficulty");
    await sleep(500);
    await pad.tap(A);
    await pad.scene("Banter");
    await sleep(500);
    await pad.tap(A);
    await pad.gone("Banter", 20000);
    check("character, difficulty and banter picked with A", true);
    // the prologue: Y skips it the way Tab does
    for (let i = 0; i < 40 && !(await pad.active()).includes("Home"); i++) {
      if (await boxUp(pad)) await pad.tap(Y, 80, 300);
      else await sleep(400);
    }
    await pad.scene("Home", 60000);
    check("the prologue skipped with Y, at home", true);
  },

  async talk(pad) {
    if (!(await pad.active()).includes("Home")) {
      await pad.ev(() => { window.__krel.newRun("FLENKY"); window.__krel.go("Home"); });
      await pad.scene("Home");
    }
    await pad.until(() => /^dialogue/.test(window.__krel.padFocus()?.id ?? ""), null, 15000, "a conversation at home").catch(() => 0);
    check("a conversation is up at home, and it has the pad", await boxUp(pad), await focus(pad));
    const first = await pad.ev(() => window.__krel.game.scene.getScene("Home").box.bodyText.text);
    await pad.tap(A, 80, 300);
    await pad.tap(A, 80, 300);
    const next = await pad.ev(() => window.__krel.game.scene.getScene("Home").box.bodyText.text);
    check("A moves the conversation on", next !== first, { first: first.slice(0, 40), next: next.slice(0, 40) });
    const n = await talkThrough(pad);
    const busy = await pad.ev(() => window.__krel.game.scene.getScene("Home").busy);
    check(`A closes the conversation (${n} presses), and home is free to walk`, !busy);
  },

  // closing a talk with the button that opened it (or A) must not open it again (a used button stays used until let go)
  async reopen(pad) {
    await pad.ev(() => { const k = window.__krel; k.newRun("FLENKY"); k.setChapter(2, { ch2_intro: true, ch2_home: true }); k.go("Hub"); });
    await pad.scene("Hub", 40000);
    await settle(pad, 4000);
    for (const [nm, btn] of [["X", X], ["A", A]]) {
      await pad.ev(() => { const h = window.__krel.game.scene.getScene("Hub"); const it = h.interactables.find((i) => /Talk to KREZMAR/.test(i.label())); h.av.setPosition(it.x, it.y + 10); });
      await sleep(600);
      await pad.tap(X, 100, 900);
      const opened = await boxUp(pad);
      let n = -1;
      for (let i = 0; i < 30; i++) {
        if (!(await boxUp(pad))) {
          await sleep(2000);
          if (!(await boxUp(pad))) { n = i; break; }
        }
        await pad.tap(btn, 80, 450);
      }
      check(`Hub: a talk opened by X closes with ${nm} and stays closed`, opened && n >= 0, { opened, n });
    }
  },

  async tv(pad) {
    await atHome(pad);
    await standAt(pad, "Home", 140, 500);
    await sleep(300);
    await pad.tap(A);
    await pad.scene("TV");
    check("A at the telly switches it on (A uses things at home)", true);
    await sleep(1500);
    await pad.tap(B);
    await pad.gone("TV");
    await sleep(500);
    check("B switches the telly off, back home", (await pad.active()).includes("Home"));
    await talkThrough(pad);
  },

  async rack(pad) {
    await atHome(pad, { gun_rack_seen: true });
    await standAt(pad, "Home", 880, 468);
    await sleep(300);
    await pad.tap(X);
    await sleep(600);
    const open = await pad.ev(() => window.__krel.game.scene.getScene("Home").openPanels);
    const f = await focus(pad);
    check("X opens the gun rack, with a highlight on its buttons", open === 1 && f && /^panel/.test(f.id), { open, f });
    await pad.tap(DOWN);
    await pad.tap(B);
    await sleep(400);
    const after = await pad.ev(() => window.__krel.game.scene.getScene("Home").openPanels);
    check("B closes the gun rack", after === 0, after);
    await sleep(300);
    check("and the B didn't also open anything else", (await pad.active()).join() === "UI,Home" || !(await pad.active()).includes("Menu"));
  },

  async shop(pad) {
    await pad.ev(() => { const k = window.__krel; k.newRun("FLENKY"); k.setChapter(2, { kreddle_open: true }); k.go("Kreddle"); });
    // the walk over the bridge (a 3D shot): A skips it
    await pad.until(() => window.__krel.active().some((k) => /^__p3d/.test(k)), null, 20000, "the bridge shot");
    await sleep(1200);
    await pad.tap(A);
    await pad.until(() => window.__krel.active().includes("Kreddle") && !window.__krel.active().some((k) => /^__p3d/.test(k)), null, 8000, "the shot skipped");
    check("A skips the 3D shot over the bridge", true);
    // (stand by the counter first: the arrival spot is the way back over the bridge, which A would take)
    await standAt(pad, "Kreddle", 352, 540);
    await settle(pad);
    await standAt(pad, "Kreddle", 352, 540);
    await sleep(300);
    await pad.tap(A);
    await sleep(800);
    const panel = await pad.ev(() => !!window.__krel.game.scene.getScene("Kreddle").panelRoot);
    const f = await focus(pad);
    check("A at the Kreddle Exchange opens the counter, highlighted", panel && f && f.id === "panel", f);
    await pad.tap(DOWN);
    await pad.tap(B);
    await sleep(500);
    const shut = await pad.ev(() => !window.__krel.game.scene.getScene("Kreddle").panelRoot);
    check("B closes the counter", shut);
    await sleep(800);
    await pad.tap(START);
    await sleep(500);
    const paused = await pad.ev(() => ({ menu: window.__krel.active().includes("Menu"), strip: window.__krel.game.scene.isPaused("Kreddle") }));
    check("Start on the Strip pauses (it doesn't walk you home)", paused.menu && paused.strip, paused);
    await pad.tap(START);
    await pad.gone("Menu");
    check("Start again resumes the Strip", (await pad.active()).includes("Kreddle"));
  },

  async pause(pad) {
    await atHome(pad);
    await pad.tap(START);
    await pad.scene("Menu");
    await sleep(400);
    const first = await menuFocus(pad);
    check("Start pauses, with RESUME highlighted straight away", first === "RESUME", first);
    await menuTo(pad, /^SETTINGS$/);
    await pad.tap(A);
    await sleep(400);
    const mode = await pad.ev(() => window.__krel.game.scene.getScene("Menu").mode);
    check("A opens SETTINGS", mode === "settings", mode);
    await pad.tap(B);
    await sleep(400);
    check("B goes back to the pause menu", (await pad.ev(() => window.__krel.game.scene.getScene("Menu").mode)) === "pause");
    await pad.tap(B);
    await pad.gone("Menu");
    check("B closes the pause menu", true);
  },

  async slots(pad) {
    await atHome(pad);
    await pad.tap(START);
    await pad.scene("Menu");
    await sleep(400);
    await menuTo(pad, /^SAVE GAME$/);
    await pad.tap(A);
    await pad.scene("Slots");
    check("SAVE GAME opens the save slots", true);
    await sleep(500);
    await pad.tap(B);
    await pad.gone("Slots");
    await sleep(500);
    const st = await pad.ev(() => ({ active: window.__krel.active(), mode: window.__krel.game.scene.getScene("Menu").mode }));
    check("B leaves the slots and lands back on the pause menu (not in the game)", st.active.includes("Menu") && st.mode === "pause", st);
    await pad.tap(B);
    await pad.gone("Menu");
  },

  async fight(pad) {
    await pad.ev(() => { const k = window.__krel; k.newRun("FLENKY"); k.setChapter(1); k.go("Dungeon", { dungeon: "wildern", room: 1 }); });
    await pad.scene("Dungeon", 40000);
    await sleep(1500);
    await settle(pad);
    await pad.tap(START);
    await pad.scene("Menu");
    check("Start pauses the fight", true);
    await sleep(400);
    await pad.tap(START);
    await pad.gone("Menu");
    await sleep(300);
    check("Start resumes it", !(await pad.ev(() => window.__krel.game.scene.getScene("Dungeon").sys.isPaused())));
  },

  async picker(pad) {
    if (!(await pad.active()).includes("Dungeon")) await STEPS.fight(pad);
    await pad.ev(() => { const s = window.__krel.G.s; s.guns = Object.assign({}, s.guns, { pistol: 30, shotgun: 12 }); });
    await pad.press(UP);
    await pad.scene("WeaponPick", 5000);
    check("holding the pad's SWAP opens the weapon picker", true);
    const cur0 = await pad.ev(() => window.__krel.game.scene.getScene("WeaponPick").cur);
    await pad.stick(1, 0, 150);
    const cur1 = await pad.ev(() => window.__krel.game.scene.getScene("WeaponPick").cur);
    check("the stick moves the pick", cur1 !== cur0, { cur0, cur1 });
    await pad.release(UP);
    await pad.gone("WeaponPick", 5000);
    await sleep(300);
    const st = await pad.ev(() => ({ picking: window.__krel.game.scene.getScene("Dungeon").picking, menu: window.__krel.active().includes("Menu") }));
    check("letting go of SWAP picks it and the fight carries on", !st.picking && !st.menu, st);
    // open it again: B closes it
    await pad.press(UP);
    await pad.scene("WeaponPick", 5000);
    await pad.tap(B);
    await pad.gone("WeaponPick", 5000);
    await pad.release(UP);
    check("B closes the picker", true);
  },

  async finisher(pad) {
    await pad.ev(() => { const k = window.__krel; k.newRun("FLENKY"); k.setChapter(1); k.go("Dungeon", { dungeon: "wildern", room: 1 }); });
    await pad.scene("Dungeon", 40000);
    // (he stands still in a real fight for ten seconds here, which is more than he can take: keep him alive, or
    // the check turns on whether he happens to die before the finisher's over)
    await pad.ev(() => {
      clearInterval(window.__padHp);
      window.__padHp = setInterval(() => {
        try {
          const s = window.__krel.G.s;
          if (s.hp < 60) s.hp = 60;
        } catch {}
      }, 50);
    });
    await sleep(1500);
    await settle(pad);
    await pad.ev(() => window.__krel.krel());
    await sleep(1500);
    const before = await pad.ev(() => window.__krel.active());
    await pad.tap(A);
    await sleep(5000);
    for (let i = 0; i < 20; i++) {
      const a = await pad.active();
      if (a.includes("Dungeon") && !a.includes("KrelCue") && !a.includes("Menu")) break;
      await pad.tap(Y, 80, 400);
    }
    const after = await pad.ev(() => ({ active: window.__krel.active(), busy: window.__krel.game.scene.getScene("Dungeon").busy }));
    check("a KRELTALITY: A chooses it and the fight comes back", after.active.includes("Dungeon"), { before, after });
    await pad.ev(() => clearInterval(window.__padHp));
  },

  async minigame(pad) {
    await pad.ev(() => { const k = window.__krel; k.newRun("FLENKY"); k.setChapter(1); k.go("Minigame", { mode: "bully", returnAt: "TOWN_HALL" }); });
    await pad.scene("Minigame", 30000);
    await sleep(1000);
    await settle(pad, 1500);
    // (Start right as the intro card fades can land before the scene is listening: a second press is fair)
    let tries = 0;
    for (; tries < 3 && !(await pad.active()).includes("Menu"); tries++) {
      await pad.tap(START);
      await pad.scene("Menu", 3000).catch(() => 0);
    }
    if (tries > 1) console.log(`        (Start took ${tries} presses)`);
    check("Start pauses the minigame", await pad.ev(() => window.__krel.game.scene.getScene("Minigame").sys.isPaused()));
    await sleep(400);
    await pad.tap(START);
    await pad.gone("Menu");
    const hits0 = await pad.ev(() => window.__krel.game.scene.getScene("Minigame").hud.text);
    for (let i = 0; i < 8; i++) await pad.tap(A, 50, 60);
    const hits1 = await pad.ev(() => window.__krel.game.scene.getScene("Minigame").hud.text);
    check("Start resumes it, and it plays on A", hits1 !== hits0, { hits0, hits1 });
    await pad.tap(START);
    await pad.scene("Menu");
    await sleep(400);
    await menuTo(pad, /^QUIT TO TITLE/);
    await pad.tap(A);
    await pad.scene("Title", 30000);
    check("QUIT TO TITLE from the pad", true);
  },

  async cutscene(pad) {
    // a cinematic beat (gfx/Cine) over the town: Y skips it
    await pad.ev(() => { const k = window.__krel; k.newRun("FLENKY"); k.setChapter(1); k.go("Hub", { at: "TOWN_HALL" }); });
    await pad.scene("Hub", 40000);
    await sleep(2500);
    for (let i = 0; i < 3; i++) if (await boxUp(pad)) await talkThrough(pad);
    const ok = await pad.ev(async () => {
      const mod = await import("/src/game/gfx/Cine.ts");
      const sc = window.__krel.game.scene.getScene("Hub");
      // the longest beat there is
      const name = Object.keys(mod.CINE).sort((a, b) => mod.CINE[b].length - mod.CINE[a].length)[0];
      window.__cineDone = false;
      window.__cineAt = performance.now();
      mod.playCine(sc, name).then(() => (window.__cineDone = performance.now() - window.__cineAt));
      return name;
    });
    await sleep(900);
    await pad.tap(Y);
    const took = await pad.until(() => window.__cineDone, null, 20000, "the beat to end");
    check(`Y skips a cinematic beat (${ok}, ended after ${Math.round(took)} ms)`, took < 4000, took);
  },

  async ending(pad) {
    await pad.ev(() => { const k = window.__krel; k.newRun("FLENKY"); k.setChapter(8); k.go("Ending", {}); });
    await pad.scene("Ending", 30000);
    await sleep(1500);
    await talkThrough(pad);
    await sleep(900);
    const f = await focus(pad);
    check("the reaction card has a highlight", f && f.scene === "Ending" && /LIKE|LOVE|LAUGH|NO REACTION/.test(f.focused), f);
    await pad.tap(RIGHT);
    await pad.tap(A);
    await sleep(800);
    const chose = await pad.ev(() => window.__krel.G.s.ending);
    check("d-pad + A picks a reaction", !!chose, chose);
    await talkThrough(pad, 200);
    await sleep(900);
    const f2 = await focus(pad);
    check("the chat-deletion choice has a highlight", f2 && /DELETE CHAT|Keep one/.test(f2.focused), f2);
    await focusTo(pad, /DELETE CHAT/, LEFT, 4);
    await pad.tap(A);
    const del = await pad.until(() => {
      const t = [];
      const walk = (o) => (o.list ? o.list.forEach(walk) : o.type === "Text" && o.visible && t.push(o.text));
      window.__krel.game.scene.getScene("Ending").children.list.forEach(walk);
      return t.some((x) => /DELETING/.test(x));
    }, null, 8000, "DELETING...").catch(() => false);
    check("A on DELETE CHAT deletes the chat", !!del);
  },
};

const ORDER = ["gate", "title", "newgame", "talk", "reopen", "tv", "rack", "shop", "pause", "slots", "fight", "picker", "finisher", "minigame", "cutscene", "ending"];

(async () => {
  console.log(`PAD SMOKE (${O.url})`);
  const { browser, pad, errors } = await openGame(O.url, { headless: !O.headed });
  try {
    for (const name of ORDER) {
      if (O.only && !O.only.includes(name) && name !== "gate") continue;
      console.log(`- ${name}`);
      try {
        await STEPS[name](pad);
      } catch (e) {
        check(`${name}: ${String(e.message || e).slice(0, 300)}`, false);
      }
    }
    check("no page errors", errors.length === 0, errors.slice(0, 5));
  } finally {
    await browser.close();
  }
  console.log(failed ? `PAD SMOKE: FAILED (${failed})` : "PAD SMOKE: OK");
  process.exit(failed ? 1 : 0);
})();
