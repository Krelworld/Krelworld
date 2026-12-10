// The playable match day. Draws the stadium, turns input into actions, shows what is going on.
import { ULTRA_SLOW } from "../stadium/coke";
import { LOOKS, type Look } from "./whatsthat";
import { GOBS } from "../stadium/chatter";
import Phaser from "phaser";
import { appearance } from "../core/identity";
import { defOf, hasProp, ITEM_DEFS, spawnItem } from "../core/items";
import { Stepper } from "../core/stepper";
import type { Action, Actor, Item } from "../core/types";
import { dispatch, LUNGE, possibleVerbs } from "../core/verbs";
import { clamp } from "../core/vec";
import { bribePlayer, biasReferee, distractReferee, floorReferee, removePlayer } from "../football/api";
import { Afterparty } from "./afterparty";
import { JobsView } from "./jobsView";
import { JOB_BRIEF, JOB_LINE, JOBS, menOf, startJobs, type JobId, type JobsState } from "../stadium/jobs";
import { BoothView } from "./boothView";
import { Broadcast, type Shot } from "./broadcast";
import { HL, HW, PITCH } from "../football/config";
import { clockLabel } from "../football/match";
import type { TeamIdx } from "../football/types";
import { playing } from "../football/util";
import { Announcer } from "../stadium/announcer";
import { isNaked } from "../stadium/naked";
import { doseAsk, nearPlant, pipeChoices, pipesKnown, plantChoices, plantSpots as plantAt, sendable } from "../stadium/scheme_special";
import { atWorks, BALLS, BALLS_MAX, BALLS_MATCH, ballDoes, ballSpots, ballsLeft, ballsView } from "../stadium/balls";
import { Drain } from "./drain";
import { GateDoors } from "./gatedoors";
import { VarRoom } from "./varroom";
import { Detain } from "./detain";
import { roofHeight, roofOf, roofs, roofSpan, type Roof } from "../stadium/roofs";
import { RIFLE_RANGE, rifleOf, windowBroken, windows } from "../stadium/missiles";
import { FIXES, fixesDone, isHint } from "../stadium/fixes";
import { BOXER_FEE, REF_TIERS, bentRef, knows } from "../stadium/phone";
import { isSecurity } from "../stadium/security";
import { huntPie } from "../stadium/dog";
import { aimThrow, bribeWhy, itemName, itemOptions, looksOutOfPlace, options, personName, primary, throwTarget, type Option } from "../stadium/context";
import { createGame, loadCheckpoint, saveCheckpoint, stepGame, type Game } from "../stadium/game";
import { AREAS, areaAt, arrivalSpot, BOUNDS, dogPost, KICKOFF_AT, PACE, rushAt, setBreaches, setPace, SOLID, SPOTS, VENUE } from "../stadium/layout";
import { afterMatch, describeDef, FIXTURES, loadoutProblem, newCampaign, notorietyText, type Campaign } from "../stadium/campaign";
import { TEAMS } from "../football/setup";
import { canBetHere, prices } from "../stadium/betting";
import { newsReport } from "../stadium/news";
import { applyHome, digest, homeCarry, homeNews, type HomeResult } from "../stadium/aftermath";
import { playEvening, preloadEvening, type Evening } from "./evening";
import { pool as drawPool } from "./liquid";
import { health } from "../stadium/vitals";
import { mayPass, secs } from "../stadium/npc";
import { hasWord, pawnOffer, REWARDS, SHOPS } from "../stadium/rules";
import { LORRY_LEN, LORRY_WID } from "../stadium/vehicles";
import { BUS_LEN, BUS_WID, DEPART_BEFORE_KICKOFF, holdOpen } from "../stadium/bus";
import { drawFigure, headTop, type FigureStyle } from "./figures";
import { drawBall, drawGoalFrame, drawPitch } from "./pitchArt";
import { Projection } from "./projection";
import { Audio, PC_LINES, VOICES, type Clip } from "./audio";
import { Doorway } from "./doorway";
import { playMini, type MiniKind } from "./minigame";
import { instinctMarks, itemAt, todoSpot, trackTarget, type Tracked } from "./guide";
import { ITEM_TIPS, itemTargets, WAY_ITEMS, type ItemTarget } from "./itemhelp";
import { curioHere, CURIOS } from "./curios";
import { PlayTest } from "./playtest";
import { can } from "../stadium/affordances";
import { RIG_IDS, RIGS, rigReady, type RigId } from "../stadium/rigs";
import { drawPranks, prankEvent } from "./prankView";
import { hasBeerLine, hoseAt, hoseWatched } from "../stadium/beer";
import { openFor, statusOf, whatItDoes, type Status } from "../stadium/outcomes";
import { notebook, schemeOptions, schemeState, schemeThings } from "../stadium/schemes";
import { achieved, objectives, preparations, todos, type Prep } from "../stadium/missions";
import { badges, pending, setManState, setState, sideName } from "../stadium/fstates";
import { scriptOn, scriptQuiet } from "../stadium/script";
import { RAID } from "../football/varraid";
import { EXTRAS, setExtras } from "../stadium/context";
import { matchJob, type Job } from "../stadium/director";
import { inDrag as inDragSim } from "../stadium/drag";
import { lured } from "../stadium/lure";
import { nextStep, PLANS } from "../stadium/guide";
import { outfitSummary } from "../stadium/roles";
import STW_JSON from "../../assets/audio/stwlines.json";
const STW_VOICE = STW_JSON as Record<string, string>;
import { Drive3D, type DriveView } from "./drive3d";
import { CELL, cellOf, CROWD_COLS, dirIndex, EXTRA, FEET, feetOf, HEAD, HEADS, setDirYaw, SpriteBank, type Base, type Recolour } from "./sprites";
import { BLD_ART, buildings, placements, WorldArt, type Placement } from "./world";
import { HoleView } from "./hole";
import { Fx } from "./fx";
import { FirstPerson, type FpSprite } from "./fp";
import { holeState, inCubicle, knifeOn } from "../stadium/gloryhole";
import { dropsBy, hasPile, incapacitated, knockedOut, KO_SECONDS, lootable, scrapper, stance } from "../stadium/combat";
import { stretcherOf } from "../stadium/stretchers";
import { hasRadio } from "../stadium/coverup";
import { SECURITY_JOBS } from "../stadium/security";
const isSecurityJob = (j: string) => SECURITY_JOBS.has(j);
/** A punch, from the fist going back to the arm back in (the punch sheet: wind-up, contact on the fourth of eight, hold). */
const PUNCH_MS = 300;
/** How high a man is carried on a stretcher, in metres (stretchers.ts). */
const STRETCHER_Z = 0.45;
import { findPath } from "../stadium/nav";
import { LEADS } from "../stadium/entries";
import { playOpening } from "./opening";
import { Highlights } from "./highlights";
import { Replay, REPLAY_KEEP } from "./replay";
import { BOOT, savedGame, saveLabel, writeSave, type BootChoice, type Save } from "./saves";
import { assetURL, loadPacks } from "./packs";
import { Watch, Panel, crumb, report, guard, guarded, protectLoop, restartLoop, watchErrors, setSink, setTickSource, earlier, allReports, startBlackBox, type Finding } from "./health";
import { startSentry, sentryOn } from "./sentry";
import { Hands } from "./hands";
import { Finale } from "./finale";
declare const __BUILD_STAMP__: string;
const BUILD = typeof __BUILD_STAMP__ === "string" ? __BUILD_STAMP__ : "dev";
import { ROOM_WALLS } from "./world";
import { Stage3D } from "./three/stage";
import { drawHydro, drinkRacks, hydroEvent, RACK } from "./hydroView";
import { drawVat, vatEvent, vatPose } from "./vatView";
import { burgerWalk, EAT_ROW, pleadPose, shortsDown, storyEvent, storyMosaic, storyPose } from "./storyView";
import { ballsEater, ballsEvent, ballsOwnBall, ballsSeat, ballsThrown, drawBalls, qaBallsView, type BallsHold } from "./ballsView";
import { drawPrep, prepEvent, prepLift, prepPose, type Pose } from "./prepView";
import type { Paint3D } from "./three/gfx";
import { PITCH as PITCH3, YAW as YAW3, forced3D, proven3D, remember3D, want3D } from "./three/cam";
import { CAP, ensureFloor, setQuietFloors, ensureMaterials, facade, floodlight, matOf, adBoard, banner, pixelText as pixelTextOn, PPM, roof, TILE_FILES, type BuildingSpec } from "./build";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
/** The canvas draws at the screen's real pixels (sharp text, and each art pixel a whole number of them). */
const DPR = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
/** The world drawn as a 3D miniature (unless ?3d=0, or this device was found too slow for it), if this browser can: decided
 *  before the canvas is made, because Phaser's has to be see-through over it. */
const USE3D = want3D() && (() => { try { const c = document.createElement("canvas"), gl = c.getContext("webgl2"); gl?.getExtension("WEBGL_lose_context")?.loseContext(); return !!gl; } catch { return false; } })();
/** The game's faces: a pixel font for things in the world, the condensed face for captions. */
const FONT_POP = '"Barlow Condensed", "Arial Narrow", sans-serif';
const FONT_TALK = '"Barlow", system-ui, sans-serif';
/** Zoom levels, as camera zooms: whole screen pixels per art pixel (32 art pixels to the metre): the first,
 *  then closer, then further. Phones in landscape now match bigger screens: Grozz about 60 points tall (he was 40, too small to read his pose or
 *  tap people). ?gz=40|60|80 overrides it for a side-by-side test. */
const GZ = (() => { const m = location.search.match(/[?&]gz=(\d+)/); return m ? +m[1] : 0; })();
function zoomSteps(): number[] {
  const small = Math.min(window.innerWidth, window.innerHeight) < 520;
  // Portrait phones keep the wider view (60 points would leave only about 12 m across).
  const portrait = small && window.innerHeight > window.innerWidth;
  // Portrait shows Grozz the same size as landscape (about 60 points): characters and their reactions have
  // to read, and upright the screen still gives about 12 m across by 21 deep. The zoom button steps out.
  void portrait;
  const z = Math.max(1, Math.round(((GZ ? (GZ * 32) / 60 : 32) * DPR) / 32));
  // On a phone the default is one step closer than it was (about 9 m across, Grozz about 77 points): the
  // creator, playing it, wanted to be nearer him. The zoom button still steps out to the wider views.
  return small ? [...new Set([z + 1, z, Math.max(1, z - 1), z + 2])] : [...new Set([z, z + 1, Math.max(1, z - 1)])];
}
const ZOOMS = [0, 1, 2];
/** Grozz's own blow with each weapon: its sheet (the bald fat fan, `assets/art/fan-w*.png`), how long it takes,
 *  and how far through it lands. (Every weapon was his punch: the owner, 5 Dec: "it should feel different or
 *  weightier".) Only the fat fan's body has them: in the lion suit, the frock or starkers it is still the punch. */
export const GROZZ_WEAPON: Record<string, { sheet: string; ms: number; land: number }> = {
  // (ms is the whole blow; land is where in it the weapon comes down, read off the frames: 7 of 9 for the hammer.)
  hammer: { sheet: "whammer", ms: 600, land: 0.78 },
  wrench: { sheet: "wwrench", ms: 560, land: 0.7 },
  brick: { sheet: "wbrick", ms: 540, land: 0.78 },
  bottle: { sheet: "wbottle", ms: 540, land: 0.8 },
  pint_glass: { sheet: "wglass", ms: 500, land: 0.72 },
  chair: { sheet: "wchair", ms: 680, land: 0.78 },
  pool_cue: { sheet: "wcue", ms: 600, land: 0.82 },
  corner_flag: { sheet: "wflag", ms: 560, land: 0.76 },
};
/** The sheets of a blow: the weapon is drawn in them. */
const BLOWS = ["punch", "kick", "headbutt", "stab", "club", "swing", "throat", "gut", "hack", "stamp", ...Object.values(GROZZ_WEAPON).map((w) => w.sheet)];
/** How big a weapon in a footballer's hand is drawn (screen px at zoom 1); anything else is 34. */
const HELD_SIZE: Record<string, number> = { knife: 32, chair: 46, corner_flag: 56, pool_cue: 56 };
const SKIN = [0xf1c7a5, 0xd9a47e, 0xb07a52, 0x8a5a3b, 0x5e3b26, 0xe8b896];
const pick2 = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);
const fmtTime = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

interface TickerLine { text: string; src: string; big: boolean; key?: string; who?: string }

/** A PixelLab picture of an item, if there is one. */
const ICONS = new Set(["mdma", "rocket_tonic", "sleepy_syrup", "dodgy_electrolytes", "ronson_filth", "pint_filth", "keg", "flask", "match_ball", "boot_bag", "brick", "fart_can", "rifle", "burner", "warrant_card", "pint", "pie", "knife", "whistle", "ticket", "wallet", "laxative", "powder", "shirt_eng", "shirt_por", "shirt_bra", "shirt_arg", "police_uniform", "kit_eng", "kit_opp",
  "staff_pass", "radio", "hivis", "ref_kit", "police_hat", "mask", "flat_cap", "sunglasses", "moustache", "tracksuit", "chef_whites", "overalls", "balaclava", "hammer", "flare", "betslip", "face", "hands", "censored_bar", "wrench", "kit_card", "parachute", "mascot_suit", "press_pass", "bottle", "pint_glass", "chair", "corner_flag", "wig", "long_wig", "dress", "pool_cue", "bicycle", "ball_exploding", "ball_magnetic", "ball_chocolate", "magnet"]);
interface RingItem { label: string; icon: string; kind: string; item?: string; arg?: string; main?: boolean; glyph?: string; opt?: Option }
export const icon = (def: string) => (ICONS.has(def) ? `<img class="ico" src="${assetURL(`icons/${def}.png`)}" alt="" onerror="this.remove()">` : `<span class="ico none"></span>`);

/** The main button's words: short enough for a thumb. The full sentence is still in More. */
function shortLabel(o: Option): string {
  const v = o.action?.verb, L = o.label;
  if (o.sheet?.kind === "shop") return "Buy";
  if (v === "buy") return "Buy a ticket";
  if (v === "job") return "Drop the bomb";
  if (o.sheet?.kind === "bet") return "Bet";
  if (o.sheet?.kind === "bribe") return "Offer money";
  if (o.sheet?.kind === "report") return "Tip off";
  if (v === "hide" && /lorry|van/.test(L)) return "Ride in the lorry";
  if (v === "hide" && /hold/.test(L)) return "Ride in the hold";
  if (o.sheet?.kind === "loot") return "Search";
  const map: Record<string, string> = { talk: "Talk", show: "Show ticket", drive: "Drive the bus", getout: "Get out", hide: "Hide inside", unhide: "Climb out", sit: "Sit down", stand: "Leave your seat",
    untie: "Untie Ronson", release: "Let Ronson go", leash: "Grab Ronson", sic: "Set Ronson on him", servicedog: "\"Service dog\"", alarm: "Pull the fire alarm", vault: "Climb over",
    struggle: "Struggle", wear: "Put it on", take: "Pick up", takeout: "Take it", horn: "Beep", arrest: "Arrest", pickpocket: "Pickpocket", tamper: "Tamper with it", plant: "Plant it on him", loot: "Take his stuff" };
  // (The story's third job: "PICK UP" over a bomb did not say what. Film 11, 10 Dec.)
  if (v === "take" && /exploding ball/i.test(L)) return "Take their ball";
  if (v && map[v]) return map[v];
  return L.split(" ").slice(0, 4).join(" ");
}

/** An edge pip's few words: three or four, never ending on "the", "a", "of" and the like. */
function pipWords(text: string): string {
  const w = text.split(" ").slice(0, 4);
  while (w.length > 1 && (w.length > 3 || /^(the|a|an|of|to|in|on|at|and|for|his|their|with|from|by|is|it)$/i.test(w[w.length - 1]))) {
    if (w.length > 3 && !/^(the|a|an|of|to|in|on|at|and|for|his|their|with|from|by|is|it)$/i.test(w[w.length - 1])) break;
    w.pop();
  }
  return w.join(" ");
}
/** A footballer's blow, by what he's hitting with (football/ai.ts strike): his sheet for it, then the nearest he has. */
/** Where in a blow's sheet it lands (the 4 Dec footballer sheets have a still lead-in), as a fraction of its frames. */
const LANDS: Record<string, number> = { club: 0.82, swing: 0.6, throat: 0.82, gut: 0.82, hack: 0.6, stamp: 0.5 };
const FB_BLOW: Record<string, string[]> = { club: ["club", "punch"], glass: ["club", "punch"], swing: ["swing", "kick"] };
export class StadiumScene extends Phaser.Scene {
  /** Fight mode, the one-message slot, Ronson's orders, the bag's two tabs (WP3). */
  hands = new Hands(this);
  /** Caught and killed, shown before the fade or the newspaper (WP3). */
  finale = new Finale(this);
  game2!: Game;
  P = new Projection();
  stepper = new Stepper();
  staticG!: Phaser.GameObjects.Graphics;
  crowdG!: Phaser.GameObjects.Graphics;
  pitchG!: Phaser.GameObjects.Graphics;
  detailG!: Phaser.GameObjects.Graphics;
  groundTiles: Phaser.GameObjects.TileSprite[] = [];
  crowdBlit: Phaser.GameObjects.Container | null = null;
  g!: Phaser.GameObjects.Graphics;
  ui!: Phaser.GameObjects.Graphics;
  labels: Phaser.GameObjects.Text[] = [];
  bubbles: Phaser.GameObjects.Text[] = [];
  camX = 0; camY = 0;
  started = false;
  // input
  keys!: Record<string, Phaser.Input.Keyboard.Key>;
  joyId = -1; joyOx = 0; joyOy = 0; jx = 0; jy = 0;
  picked: string | null = null;
  /** Tapped someone and picked something to do to them: walking over to do it. */
  pursue: { id: string; kind: string; item?: string; arg?: string; opt?: Option; until: number; path: number[]; pathAt: number } | null = null;
  flash: { x: number; y: number; until: number } | null = null;
  dogNoiseAt = -999;
  /** Beep Beep's hit-stop: the world holds still for a beat when something goes under the wheels. */
  hitStopUntil = 0;
  d3!: Drive3D;
  driveView: DriveView = (() => { try { return (localStorage.getItem("kd-drive") as DriveView) || "chase"; } catch { return "chase" as DriveView; } })();
  opts: Option[] = [];
  lines: TickerLine[] = [];
  sheetKind: string | null = null;
  lastScore = "";
  crowdJump = 0;
  speed = 1;
  endingShown = false;
  evePre = false;
  audio = new Audio("audio/");

  get w() { return this.game2.w; }
  get s() { return this.game2.w.state; }
  get pc(): Actor { return this.s.actors[this.s.stadium!.pc]; }

  bank!: SpriteBank;
  /** Graphics layers interleaved with sprites, so a wall still hides whoever is behind it. */
  layers: Phaser.GameObjects.Graphics[] = [];
  /** Ground-level marks under everyone: shadows, rings. */
  shadowG!: Phaser.GameObjects.Graphics;
  spritePool = new Map<string, Phaser.GameObjects.Sprite>();
  /** Off = the old drawn figures (debug, or if the art failed to load). */
  useSprites = true;

  preload() {
    // (Where a build that never finishes got to, for the black box: owner, 5 Dec, stuck at "Still building the ground".)
    let quarter = 0;
    this.load.on("progress", (v: number) => { const q = Math.floor(v * 4); if (q > quarter) { quarter = q; crumb("build", `pictures ${q * 25}%`); } });
    this.load.on("loaderror", (f: { key?: string }) => report("build", `a picture didn't load: ${f?.key ?? "?"}`));
    crumb("build", "pictures");
    SpriteBank.preload(this); WorldArt.preload(this);
    for (const k of TILE_FILES) this.load.image(`tile-${k}`, `tiles/${k}.png`);
    for (const k of ICONS) this.load.image(`ico-${k}`, `icons/${k}.png`);
    // Ronson, the same dog as in the films.
    for (const k of ["rot", "walk", "run", "lunge"]) this.load.spritesheet(`ronson-${k}`, `art/ronson-${k}.png`, { frameWidth: 88, frameHeight: 88 });
  }
  world!: WorldArt;
  worldSprites = new Map<string, Phaser.GameObjects.Image>();
  facade: Phaser.GameObjects.TileSprite | null = null;
  placed: { venue: string; list: Placement[] } = { venue: "", list: [] };

  create() {
    crumb("build", "create");
    (window as any).__scene = this; // for automated checks
    (window as any).__dispatch = (a: any) => dispatch(this.w, a);
    (window as any).__give = (def: string, where: "pocket" | "hand" = "pocket") => spawnItem(this.s, def, where === "hand" ? { k: "hand", a: this.pc.id } : { k: "pocket", a: this.pc.id }).id; // for scripted sessions
    // (For looking at the evening by itself: a test session gives the day it wants the news to be about.)
    (window as any).__evening = (d: Record<string, unknown> = {}) => { this.evening = playEvening({ audio: this.audio, digest: { ...digest(this.w), ...d } as any, footage: (f) => this.hl.forFact(f), salt: Number(d.salt ?? 0), shez: d.shez !== false, done: (home) => { this.evening = null; this.homeResult = home; (window as any).__eveningDone = home ?? "out"; } }); };
    (window as any).__fast = (secs: number) => { this.unlerp(); for (let i = 0; i < secs * 60 && !this.s.stadium!.ending; i++) stepGame(this.game2); };
    // (For filming the VAR room: England wired and on the kill talk, two of them armed, and the raid made certain.)
    (window as any).__wired = (knives = 2, raid = 1) => {
      const m = this.s.match; if (!m) return "no match";
      RAID.chance = raid;
      setState(this.w, "hyper", 0, 0, "qa");
      const men = m.teams[0].squad.filter((id) => this.s.actors[id]?.fb?.status === "playing" && this.s.actors[id].fb?.role !== "GK");
      setManState(this.w, "talk", "kill", 0, men, "qa", "qa");
      for (let i = 0; i < knives; i++) spawnItem(this.s, "knife", { k: "hand", a: men[(4 + 2 * i) % men.length] });
      return men.length + " men";
    };
    // (For filming the match as a story, stadium/story.ts: the pills down the HOME pipe as the plant leaves them, and the
    // MDMA down the AWAY one.)
    (window as any).__story = (o: { pills?: boolean; loved?: boolean } = {}) => {
      if (o.pills !== false) { const sp = schemeState(this.w, "special"); if (sp) sp.vars.got_home = 4; setState(this.w, "hyper", 0, 0, "qa"); }
      if (o.loved) setState(this.w, "loved", 1, 0, "qa");
      return "story set";
    };
    // (For scripted sessions: put a weapon in the hands of n of a side's men on the pitch.)
    (window as any).__arm = (def: string, team = 0, n = 1) => { const m = this.s.match; if (!m) return []; return m.teams[team].squad.map((i) => this.s.actors[i]).filter((a) => a?.fb?.status === "playing" && a.fb.role !== "GK" && !a.hand).slice(0, n).map((a) => (spawnItem(this.s, def, { k: "hand", a: a.id }), a.name)); };
    (window as any).__scrappers = () => Object.values(this.s.actors).filter((a) => scrapper(a) && !a.dead).map((a) => a.id);
    this.startHealth();
    this.events.on(Phaser.Scenes.Events.PRE_RENDER, () => guard("shield3d", () => this.shield3D()));
    // (Footage for the news: what is drawn over the world, read straight after it is drawn.)
    this.game.events.on(Phaser.Core.Events.POST_RENDER, () => { if (this.hl.due()) guard("footage", () => this.hl.over(this.game.canvas, !!this.stage?.active)); });
    (window as any).__hl = this.hl;
    this.bank = new SpriteBank(this);
    this.world = new WorldArt(this);
    // One density everywhere: 32 art pixels to the metre, a square floor and upright faces.
    this.P.S = PPM; this.P.tiltK = 1; this.P.tiltKZ = 1;
    if (USE3D) {
      // The 3D miniature: a Three canvas under this one, and this scene's projection becomes its camera.
      try {
        this.stage = new Stage3D($("game"));
        this.stage.bridge.fillMode = Phaser.TintModes.FILL;
        this.P.set3D(PITCH3, YAW3); setDirYaw(YAW3);
        Object.assign(this.game.canvas.style, { position: "relative", zIndex: "1" });
        (window as any).__stage = this.stage;
        this.stage.renderer.domElement.addEventListener("webglcontextlost", () => { this.gfxNote = "3D stopped: the phone took the graphics back"; setTimeout(() => this.drop3D(), 0); });
      } catch (e) { console.warn("3D world unavailable; drawing in 2D", e); this.stage = null; $("game").style.background = "#101412"; }
    }
    ensureMaterials(this);
    if (!this.textures.exists("floodlight")) this.textures.addCanvas("floodlight", floodlight());
    document.fonts?.ready.then(() => { this.drawStatic(); for (const b of this.bubbles) b.setFontFamily(FONT_TALK); });
    this.world.prepare();
    this.pitchG = this.add.graphics().setDepth(0.25);
    this.staticG = this.add.graphics().setDepth(0);
    this.detailG = this.add.graphics().setDepth(0.3);
    this.crowdG = this.add.graphics().setDepth(0.4);
    this.shadowG = this.add.graphics().setDepth(50);
    if (this.stage) {
      // In 3D the shadows are real, and what is left of this layer (rings, marks, pools) is painted on the ground itself, under everyone's feet.
      this.shadowG.destroy();
      this.shadowG = this.stage.paint({ mode: "flat", dropBlack: true, order: 3 }) as unknown as Phaser.GameObjects.Graphics;
    }
    // Quiet ground (the report's background tier): the floor textures lose their speckle and some
    // contrast as they're built, keeping their colour. ?loud for the old look.
    this.quietG = this.add.graphics().setDepth(0.9);
    setQuietFloors(this.quiet);
    this.outlineIcons();
    try { setExtras(localStorage.getItem("kd-extras") === "1" || location.search.includes("extras")); } catch { setExtras(location.search.includes("extras")); }
    this.decalG = this.add.graphics().setDepth(0.36);
    this.g = this.add.graphics();
    this.layers = [this.g];
    this.ui = this.add.graphics().setDepth(1e7);
    this.d3 = new Drive3D(this);
    this.fx = new Fx(this, this.P);
    if (this.stage) {
      // Marks that belong to the world are drawn in it (so walls and people hide them): the blood that stays, whatever
      // each thing draws on itself, rings on the ground, the pigeons and the smoke. See three/gfx.ts.
      const st = this.stage, G = (p: Paint3D) => p as unknown as Phaser.GameObjects.Graphics;
      this.decalG.destroy(); this.decalG = G(st.paint({ mode: "flat", persistent: true, order: 2.6 }));
      this.pg = st.paint({ mode: "up", auto: true, order: 5 });
      this.pgAir = st.paint({ mode: "up", auto: true, order: 5.4 });
      // The broadcaster's mosaic: over everything, as on the telly (in the world it sat behind the man it covered).
      this.pgTop = st.paint({ mode: "up", auto: true, order: 6.5, always: true });
      this.ringG = st.paint({ mode: "flat", auto: true, order: 3.2 });
      const fx = this.fx as unknown as { ground: Phaser.GameObjects.Graphics; air: Phaser.GameObjects.Graphics };
      fx.ground.destroy(); fx.air.destroy();
      fx.ground = G(st.paint({ mode: "flat", order: 3.1 })); fx.air = G(st.paint({ mode: "up", order: 5.5 }));
    }
    this.fp = new FirstPerson($("game"));
    this.hole = new HoleView(this, {
      P: () => this.P,
      act: (arg) => { if (this.pc) dispatch(this.w, { verb: "hole", actor: this.pc.id, arg }); },
      play: (clip, vol = 1) => this.audio.play(clip as Clip, vol, { minGap: 0.05 }),
      spray: (x, y, z, dx, dy, n, sp) => this.spray(x, y, z, dx, dy, n, sp),
      shake: (ms, k) => this.cameras.main.shake(ms, k),
    }, FONT_TALK, DPR);
    // One overcast grade over everything (it also pulls the different generated sprites together),
    // and a faint vignette.
    if (!this.stage) try {
      const fl = this.cameras.main.filters.external;
      const cm = fl.addColorMatrix();
      cm.colorMatrix.saturate(-0.14);
      cm.colorMatrix.contrast(0.06, true);
      fl.addVignette(0.5, 0.5, 1.1, 0.12);
    } catch { /* no filters on this renderer */ }
    for (let i = 0; i < 10; i++) {
      this.bubbles.push(this.add.text(0, 0, "", {
        fontFamily: FONT_TALK, fontStyle: "600", fontSize: `${Math.round(14 * DPR)}px`, color: "#12151a",
        padding: { x: 7 * DPR, y: 4 * DPR }, wordWrap: { width: 170 * DPR }, align: "center", lineSpacing: 1 * DPR,
      }).setOrigin(0.5, 1).setDepth(1e7 + 1).setVisible(false));
    }
    // (The title screen's choice: a save is its own day built once, not a new one and then that one.)
    { const ch = BOOT.choice;
      // (The quick start's day is a short one: a minute to kick-off, not nine. Run on at sixteen times, nine minutes of
      // the world took forty seconds on a fast computer; the world's own pace is the limit, not the drawing.)
      const quick = ch.kind === "quick" || location.search.includes("quickstart");
      // (The story is the game since 9 Dec; the sandbox is Free Roam. The scripted sessions (?noopening) play Free Roam
      // as they always have unless they ask for the story with ?story.)
      const q = location.search;
      this.storyMode = ch.kind === "new" && !quick && !/[?&]freeroam\b/.test(q) && (!q.includes("noopening") || /[?&]story\b/.test(q));
      if (ch.kind === "load") { this.newGame(structuredClone(ch.save.campaign), ch.save.kickoffAt ?? 540); this.restoreSave(ch.save); }
      else { this.newGame(undefined, quick ? 60 : 540); if (quick) this.quickIntro(); } }
    this.keys = this.input.keyboard!.addKeys("W,A,S,D,UP,DOWN,LEFT,RIGHT,SHIFT") as Record<string, Phaser.Input.Keyboard.Key>;
    this.scale.on("resize", () => this.setZoom());
    // The host frame can change size after load (phones especially): keep the canvas filling it.
    const refit = () => {
      const el = $("game"), w = Math.max(1, Math.round(el.clientWidth * DPR)), h = Math.max(1, Math.round(el.clientHeight * DPR));
      if (w !== this.scale.width || h !== this.scale.height) this.scale.resize(w, h);
      this.scale.refresh(); this.setZoom();
    };
    new ResizeObserver(refit).observe($("game"));
    window.visualViewport?.addEventListener("resize", refit);
    window.addEventListener("orientationchange", () => setTimeout(refit, 300));
    setTimeout(refit, 500); setTimeout(refit, 1500);
    this.wireInput();
    this.wireHud();
    this.setZoom();
  }

  /** Yesterday's blood: off the ground, out of the air (a new day, or back to a checkpoint). */
  // ---------- Smooth movement between steps ----------
  // (Owner, 4 Dec: "when police are close to you it all gets stuttery". The "spotted" slow motion ran the world at a
  // fifth of its speed, one step every four or five frames, and everyone was drawn where the last step left them: they
  // moved in jumps. A 120 Hz phone does it at full speed too, a step every other frame. Now people are drawn between
  // the last two steps, by how far the clock is into the next one, and put back before the next step is taken.)
  private prevPos = new Map<string, number>();
  private lerped: { a: Actor; x: number; y: number; lx: number; ly: number }[] = [];
  snapPrev(): void {
    const m = this.prevPos;
    for (const id in this.s.actors) { const a = this.s.actors[id]; m.set(id, a.x); m.set(id + "|", a.y); }
  }
  lerpDraw(): void {
    this.lerped.length = 0;
    const k = this.stepper.alpha, m = this.prevPos;
    if ((window as any).__nolerp) return; // (for scripted comparisons)
    if (k <= 0.02 || k >= 0.98) return;
    for (const id in this.s.actors) {
      const a = this.s.actors[id], px = m.get(id), py = m.get(id + "|");
      if (px === undefined || py === undefined) continue;
      const dx = a.x - px, dy = a.y - py;
      if ((dx === 0 && dy === 0) || dx * dx + dy * dy > 1) continue; // (still, or a jump: a teleport, a door, a chute)
      const lx = px + dx * k, ly = py + dy * k;
      this.lerped.push({ a, x: a.x, y: a.y, lx, ly });
      a.x = lx; a.y = ly;
    }
  }
  /** The true positions back before anything is stepped (unless something moved him in between: then that stands). */
  unlerp(): void {
    for (const l of this.lerped) if (l.a.x === l.lx && l.a.y === l.ly) { l.a.x = l.x; l.a.y = l.y; }
    this.lerped.length = 0;
  }
  clearGore(): void {
    try { this.decalG?.clear(); } catch { /* the layer is rebuilt with the world */ }
    this.decals = 0; this.pools = []; this.spat = []; this.drops = []; this.limbs = []; this.splatShow.clear(); this.faceless.clear(); this.varOn = false; this.varUntil = 0; this.flash = null;
    for (const h of this.handovers) h.obj?.destroy(); this.handovers = [];
    for (const im of this.blades.values()) im.destroy(); this.blades.clear();
    for (const im of this.bladeBacks.values()) im.destroy(); this.bladeBacks.clear();
    for (const g of this.guts) g.spr.destroy(); this.guts = [];
    for (const h of this.heads) h.destroy(); this.heads = []; this.impaled.clear(); this.cardUp = null;
  }
  /** Heads off (fbKill), where they came to rest. */
  heads: Phaser.GameObjects.Sprite[] = [];
  /** A footballer's knife, by how it went in (football/ai.ts stab; owner, 4 Dec: "throat slitting, gutting and
   *  decapitation"): across the throat, it comes out in beats, sideways, a long way; opened up, his insides come out
   *  in front of him; the head off, it goes up and over and rolls, and the neck pumps. At the moment the blade lands. */
  fbKill(e: any): void {
    const s = this.s, v = s.actors[e.on], by = s.actors[e.by];
    if (!v || !by || !e.how || e.how === "stab") return;
    const a = this.audio, dx0 = v.x - by.x, dy0 = v.y - by.y, d0 = Math.hypot(dx0, dy0) || 1, dx = dx0 / d0, dy = dy0 / d0;
    const near = (x: number, y: number) => Math.max(0, 1 - this.distTo(x, y) / 40);
    if (e.how === "behead") this.splatShow.set(v.id, performance.now() + StadiumScene.STAB_STAND);
    // His own move for it, where the footballers have it: the slash across, the blade in low and up, hacking down at
    // the neck, the flag driven in like a spear. (The lunge's thrust otherwise.)
    const how = ({ throat: "throat", gut: "gut", behead: "hack", impale: "stab" } as Record<string, string>)[e.how];
    if (how) { const { base, rc } = this.spriteFor(by), key = this.bank.variant(base, rc), now = performance.now(); if (this.bank.sheetReady(key, how)) { this.react.delete(by.id); this.react.set(by.id, { sheet: how, at: now, dur: how === "hack" ? 1600 : 1150, face: { x: v.x, y: v.y }, hold: { from: 420, ms: 500 } }); } }
    setTimeout(guarded("fbkill", () => {
      const w2 = this.s.actors[e.on]; if (!w2) return;
      const k = near(w2.x, w2.y);
      if (e.how === "throat") {
        a.play("flesh_rip", 0.4 + 0.5 * k, { rate: 1.5 }); a.play("gore_spurt", 0.5 + 0.5 * k);
        const px = -dy, py = dx;
        for (let i = 0; i < 7; i++) setTimeout(() => { const w3 = this.s.actors[e.on]; if (!w3) return; const q = 1 - i * 0.12; this.spray(w3.x, w3.y, 1.45 - i * 0.12, px * 0.8 + dx * 0.4, py * 0.8 + dy * 0.4, Math.round(26 * q), 2.6 * q); if (i > 0 && i < 5) a.play("gore_spurt", 0.4 * q * (0.4 + k), { rate: 1.2 }); }, i * 240);
        this.pools.push({ x: w2.x + px * 0.6, y: w2.y + py * 0.6, r: 0.1, max: 1.8, grow: 0.8 });
      } else if (e.how === "gut") {
        a.play("stab" as Clip, 0.5 + 0.5 * k, { rate: 0.8 }); a.play("flesh_rip", 0.5 + 0.5 * k, { rate: 0.8 });
        setTimeout(() => a.play("splat", 0.3 + 0.5 * k, { rate: 0.7 }), 900);
        this.spray(w2.x, w2.y, 0.95, dx, dy, 16, 1.3);
        this.gutSpill(w2);
        for (let i = 1; i <= 6; i++) setTimeout(() => { const w3 = this.s.actors[e.on]; if (w3) { this.spray(w3.x, w3.y, 0.9, Math.random() - 0.5, Math.random() - 0.5, 3, 0.5); if (i % 2 === 0) this.pools.push({ x: w3.x, y: w3.y + 0.1, r: 0.05, max: 0.5, grow: 0.25 }); } }, i * 600);
      } else if (e.how === "skull") {
        // A hammer, a wrench, a brick, down on the crown: the head goes, as under Grozz's boot.
        this.stamp({ who: e.on, by: e.by, punch: true });
      } else if (e.how === "impale") {
        // The corner flag in at the front and out of the back: a long spray out behind him, and the pool under him.
        a.play("stab" as Clip, 0.5 + 0.5 * k, { rate: 0.6 }); a.play("flesh_rip", 0.5 + 0.5 * k, { rate: 0.6 }); a.play("gore_spurt", 0.4 + 0.5 * k);
        this.spray(w2.x, w2.y, 1.0, dx, dy, 40, 3.4);
        for (let i = 1; i <= 5; i++) setTimeout(() => { const w3 = this.s.actors[e.on]; if (w3) this.spray(w3.x, w3.y, 0.9, dx, dy, Math.round(16 - i * 2), 2.2 - i * 0.3); }, i * 260);
        this.pools.push({ x: w2.x + dx * 0.5, y: w2.y + dy * 0.5, r: 0.1, max: 1.9, grow: 0.8 });
        // (The flag stays in him, still flying: the commentary says so. Critic, 5 Dec: "plays over a body with no flag".)
        this.impaled.set(w2.id, { x: w2.x, y: w2.y, lean: dx >= 0 ? 1 : -1 });
      } else {
        a.play("flesh_rip", 0.5 + 0.5 * k, { rate: 0.7 }); a.play("head_splat", 0.4 + 0.4 * k, { rate: 0.8 });
        this.flyHead(w2, dx, dy);
        // The neck: straight up, in beats, for a few seconds.
        for (let i = 0; i < 9; i++) setTimeout(() => { const w3 = this.s.actors[e.on]; if (!w3) return; const q = 1 - i * 0.09; this.spray(w3.x, w3.y, w3.dead && i > 3 ? 0.35 : 1.5, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, Math.round(18 * q), 1.2 * q); if (i % 2 === 0) a.play("gore_spurt", 0.35 * q * (0.4 + k), { rate: 1.1 }); }, i * 280);
        this.pools.push({ x: w2.x, y: w2.y, r: 0.1, max: 1.6, grow: 0.7 });
      }
    }), StadiumScene.STAB_STAND);
  }
  /** A first-aiders' stretcher, across the picture (its two men are at its ends), `z` metres up: orange canvas, alloy poles. */
  stretcher(g: Phaser.GameObjects.Graphics, x: number, y: number, z: number): void {
    const P = this.P, L = 0.8, W = 0.28;
    const pt = (dx: number, dy: number) => ({ x: P.sx(x + dx, y + dy), y: P.sy(x + dx, y + dy, z) });
    const c = [pt(-L, -W), pt(L, -W), pt(L, W), pt(-L, W)];
    g.fillStyle(0xd8621c, 1).fillPoints(c as any, true);
    g.lineStyle(Math.max(1, P.S * 0.05), 0xc9cdd2, 1);
    for (const dy of [-W, W]) { const p0 = pt(-L - 0.2, dy), p1 = pt(L + 0.2, dy); g.lineBetween(p0.x, p0.y, p1.x, p1.y); }
  }
  /** The head, off: the top of the man's own picture, up and away the way the blade went, end over end, and a roll
   *  when it lands. It stays where it stops. */
  flyHead(v: Actor, dx: number, dy: number): void {
    const body = this.spritePool.get(v.id), P = this.P;
    if (!body?.texture || body.texture.key === "__MISSING") { this.gibs(v.x, v.y, 6); return; }
    const fr = body.frame, cut = Math.round(fr.height * 0.36);
    const h = this.add.sprite(0, 0, body.texture.key, fr.name).setCrop(0, 0, fr.width, cut).setOrigin(0.5, (cut * 0.6) / fr.height).setScale(body.scaleX * 1.5, body.scaleY * 1.5).setFlipX(body.flipX).setTint(body.tintTopLeft);
    const head = this.headOf(v), from = { x: v.x, y: v.y }, land = { x: v.x + dx * 2.6 + (Math.random() - 0.5), y: v.y + dy * 2.6 + (Math.random() - 0.5) };
    const t0 = performance.now(), T = 900, roll = 700, z0 = 1.6, spin = (Math.random() < 0.5 ? -1 : 1) * 720;
    this.heads.push(h); if (this.heads.length > 8) this.heads.shift()!.destroy();
    void head;
    const tick = () => {
      if (!h.active) return;
      const t = (performance.now() - t0) / T;
      if (t < 1) {
        const x = from.x + (land.x - from.x) * t, y = from.y + (land.y - from.y) * t, z = z0 + 2.2 * t - (2.2 + z0) * t * t;
        h.setPosition(Math.round(P.sx(x, y)), Math.round(P.sy(x, y) - Math.max(0, z) * P.S)).setAngle(spin * t).setDepth(P.sy(x, y) + 1);
        if (Math.random() < 0.5) this.spray(x, y, Math.max(0.1, z), 0, 0, 2, 0.4);
        requestAnimationFrame(tick); return;
      }
      const r = Math.min(1, (t - 1) * T / roll), x = land.x + dx * 0.9 * r, y = land.y + dy * 0.9 * r;
      h.setPosition(Math.round(P.sx(x, y)), Math.round(P.sy(x, y))).setAngle(spin + 360 * r * (spin > 0 ? 1 : -1)).setDepth(P.sy(x, y) + 1);
      if (r < 1) { requestAnimationFrame(tick); return; }
      this.pools.push({ x, y: y + 0.05, r: 0.05, max: 0.4, grow: 0.3 });
      this.audio.play("bodyfall", 0.3, { rate: 1.6 });
    };
    tick();
  }
  /** Guts on the floor (owner, 4 Dec: "gut someone and their intestines gruesomely spill out"). */
  guts: { spr: Phaser.GameObjects.Sprite; id: string; still: boolean }[] = [];
  /** A man opened up: his insides come out at the front of him and uncoil to the floor in his blood. While he is on his
   *  feet they come with him, at his front; when he drops they stay by the body. Drawn standing, like the head-burst, so
   *  the 3D view stands it up in the world. */
  gutSpill(who: Actor): void {
    if (!this.textures.exists("fx-gutspill")) return;
    if (!this.anims.exists("gutspill")) this.anims.create({ key: "gutspill", frames: this.anims.generateFrameNumbers("fx-gutspill", { start: 0, end: 15 }), frameRate: 8 });
    const g = this.add.sprite(0, 0, "fx-gutspill", 0).setOrigin(0.5, 88 / 96).setDepth(1e6 - 2).setScale(0.85 * (this.P.S / PPM));
    g.play("gutspill");
    this.guts.push({ spr: g, id: who.id, still: false });
    this.placeGuts(this.guts[this.guts.length - 1]);
    // (A dozen heaps at most: the oldest goes.)
    if (this.guts.length > 12) this.guts.shift()!.spr.destroy();
  }
  placeGuts(g: { spr: Phaser.GameObjects.Sprite; id: string; still: boolean }): void {
    const a = this.s.actors[g.id];
    if (g.still || !a) return;
    // At his front while he stands; on the floor beside him once he's down for good.
    const f = a.facing, k = a.dead ? 0.55 : 0.32, x = a.x + Math.cos(f) * k, y = a.y + Math.sin(f) * k + 0.02;
    g.spr.setPosition(Math.round(this.P.sx(x, y)), Math.round(this.P.sy(x, y)));
    if (a.dead) g.still = true;
  }
  /** A new match day. `kickoffAt`: seconds from getting off the coach to kick-off (the quick start's day is a minute). */
  newGame(campaign: Campaign = newCampaign(), kickoffAt = 540) {
    this.quickPending = false; this.hideDead?.(); this.hl.reset(); document.querySelector("#intro .goals2 li")?.classList.remove("done");
    this.htSkipped = false; this.koSkipped = false; this.powderSaid = false; // (a new match has its own half-time to skip: it was skipped once in a sitting, and never again)
    // Everything you've unlocked is in the stash to choose from.
    for (const d of StadiumScene.unlocked()) if (ITEM_DEFS[d] && !campaign.stash.includes(d)) campaign.stash.push(d);
    // (The story's day is five minutes to kick-off, not nine: it waits for him either way, and what is left over
    // when he gets in is watched at speed. A quick player sat through 400 seconds of it on the third film.)
    if (this.storyMode && campaign.fixture === 0) kickoffAt = Math.min(kickoffAt, 210); // (and the clock waits for him: game.ts softClock)
    setPace({ kickoffAt, calm: true, soft: true });
    this.game2 = createGame(new URLSearchParams(location.search).get("seed") ?? `day${Date.now() % 100000}`, FIXTURES[campaign.fixture] ?? "qf", campaign);
    this.jobsView.reset(); this.jobSetPiece = false;
    if (this.storyMode && campaign.fixture === 0) startJobs(this.game2);
    this.clearGore();
    this.introFor(campaign);
    { const pc0 = this.pc; if (pc0) $("money").textContent = `£${pc0.money}`; }
    // (A new day starts clean: no strip left over from the cabin, no fight mode, no moment half played.)
    { const c = document.getElementById("custody"); if (c) c.hidden = true; this.stripOn = ""; this.hands.setCombat(false); this.finale.reset(); document.body.classList.remove("grab"); document.getElementById("fade")?.classList.remove("on", "mine"); }
    this.d3?.buildCrowd(this.s.match!.teams[1]);
    const w = this.w;
    // (WP6: the two commentators, recorded. The old written commentary stays for the tests and the text player.)
    this.boothView?.stop();
    this.boothView = new BoothView(this, w);
    const TANNOY: Record<string, Clip> = { welcome: VENUE.id === "qf" ? "tannoy_welcome" : VENUE.id === "final" ? "tannoy_welcome_final" : "tannoy_welcome_sf", facerec: "tannoy_facerec", detector: "tannoy_detector", lorry: "tannoy_lorry", pitch: "tannoy_pitch", "2min": "tannoy_2min", teams: "tannoy_teams", cleaner: "tannoy_cleaner", flares: "tannoy_flares", cameras: "tannoy_cameras",
      delay_late: "tannoy_delay_late", delay_ref: "tannoy_delay_ref", delay_pitch: "tannoy_delay_pitch", delay_safety: "tannoy_delay_safety", delay_again: "tannoy_delay_again",
      alarm: "tannoy_alarm", breach: "tannoy_breach", forfeit: "tannoy_forfeit", incident: "tannoy_incident",
      display_off: "tannoy_display_off", lenny: "tannoy_lenny", lenny_off: "tannoy_lenny_off", card: "tannoy_card", press: "tannoy_press", lager: "tannoy_lager" };
    const ann = new Announcer(w, (a) => {
      // Voiced tannoy lines are heard, not read (it's all in the log); only the ones that change what
      // you should do get a caption: an alarm, a breach, the cameras, the detector.
      const voiced = !!a.key && !!TANNOY[a.key], matters = ["alarm", "breach", "facerec", "detector", "forfeit", "incident", "lager"].includes(a.key ?? "");
      // (A written commentary line while the commentators are speaking another: two lines at once, one of them unvoiced
      // and not what is being said. Critic, 6 Dec. The voices have the floor; the written one goes.)
      if (a.src === "commentary" && this.boothView?.booth.busy) return;
      this.say(a.text, a.src === "tannoy" ? "Tannoy" : "Commentary", a.big, !voiced || matters);
      const clip = a.key ? (TANNOY[a.key] ?? (a.key.startsWith("cam") ? "tannoy_supervisor" : undefined)) : undefined;
      if (clip && !(VENUE.id === "sf" && a.key === "lorry")) this.audio.tannoy(clip, this.hearsMatch() ? 0.9 : 0.5, this.hearsMatch() ? 0 : 0.6);
    });
    (this as any).announcer = ann;
    // (Guarded: these run inside the sim's step, and a fault in the view must not cut a step short.)
    w.bus.on(guarded("sounds", (e) => this.sounds(e)));
    w.bus.on(guarded("jobs", (e) => {
      if (e.type === "job_bomb") { this.audio.play("keg_roll" as Clip, 0.8); this.buzz(30); this.pcLine = { text: "Down you go.", until: performance.now() + 1800 }; }
      // (What is about to happen is the next thing said: whatever they were on about stops. The goal lines of the first
      // film came four seconds late, under a line about a boot by the dugout. Cold read, 10 Dec.)
      if (e.type === "job_cue") { if (e.solo) this.boothView?.booth.solo(); else this.boothView?.booth.makeWay(e.hold ?? 5, !!e.keep); }
    }));
    this.broadcast.reset(); this.shotNow = null;
    w.bus.on(guarded("replay", (e) => this.replayHear(e)));
    w.bus.on(guarded("broadcast", (e) => this.broadcast.hear(e, w, performance.now(), this.speedBack?.to ?? (this.pc?.seated && this.speed === 1 ? this.chosenSpeed : this.speed), !!this.pc?.seated && !this.s.stadium!.ending)));
    w.bus.on(guarded("events", (e) => {
      this.reactTo(e);
      this.rigEvent(e); prankEvent(this, e);
      this.machineEvent(e);
      // (While VAR is looking, and while its verdict is up, other lines wait: a tick line took the banner's place
      // mid-review. Critic, 3 Dec.)
      if (e.type === "fb_var_raid" && e.stage === "in") this.startVarRoom(e.by);
      if (e.type === "fb_var_start") this.varOn = true;
      else if (e.type === "fb_var_end") { this.varOn = false; this.varUntil = performance.now() + 6500; }
      if (e.type === "fb_stabbed") { const t0 = performance.now(); this.stabbedAt.set(e.on, t0); this.fellAt.set(e.on, t0 + StadiumScene.STAB_STAND); this.fbKill(e); }
      this.causeCam(e);
      this.hlEvent(e);
      this.schemeEvent(e);
      this.missionEvent(e);
      hydroEvent(this, e);
      vatEvent(this, e);
      ballsEvent(this, e);
      prepEvent(this, e);
      if (this.pt) { const sa = e.type === "say" ? this.s.actors[e.by] : null; this.pt.event(e, this.s.stadium!.pc, !sa || !this.pc || Math.hypot(sa.x - this.pc.x, sa.y - this.pc.y) < 8); }
      if (e.type === "say" && e.by !== this.s.stadium!.pc) {
        // Only what is said close by, and only once.
        const a = this.s.actors[e.by];
        const idle = !!a?.npc && (a.npc.job === "fan" || a.npc.job === "local") && !isHint(e.text) && this.talkedTo?.id !== a.id && a.npc.mode === "routine";
        if (a && !idle && Math.hypot(a.x - this.pc.x, a.y - this.pc.y) < 5.5 && e.text.length > 12 && !this.log.some((l) => l.text === e.text)) this.say(e.text, a.name, false, false);
      }
      if (e.type === "action_failed" && e.action.actor === this.s.stadium!.pc) this.hint(e.reason);
      if (e.type === "say" && this.detain?.open && this.s.actors[e.by]?.npc?.job === "chief") this.detain.line(e.text);
      if (e.type === "action" && e.action.actor === this.s.stadium!.pc && (e.action.verb === "talk" || e.action.verb === "threaten" || e.action.verb === "bribe") && e.action.target?.k === "actor") this.talkedTo = { id: e.action.target.id, at: performance.now() };
      if (e.type === "caught") this.setSpeed(1);
      // (Sat watching, the speed is the one he chose: it comes down only while the picture is on a goal, a killing or
      // the referee going down, broadcast.ts, and goes back the moment that shot ends. Owner, 4 Dec: "2x/4x staying on".
      // The audit: 4x for 39 s of 90. (Not for the ball landing on him either: filmed, that was 4.4 s of 1x for a ball
      // he can do what he likes with at any speed.)
      else if (this.pc?.seated) { if (this.broadcast.slow) this.dropSpeed(0); }
      else if (e.type === "fb_goal" || e.type === "fb_foul" && e.penalty) this.dropSpeed(9000);
      this.finale.event(e);
      // Watching sped up: anything worth seeing brings it back to normal (a shot, the woodwork, a card,
      // a change, the ref going down), so you never miss the moment.
      // (At 4x only what he did and the first floored referee: with a wired side the shots, saves and floorings came
      // so often that 4x ran at 2x. Critic, 3 Dec.)
      const big = (e.type === "fb_mutilate" || e.type === "fb_headstamp") && e.n === 0 || ["fb_removed", "ball_to_pc", "ball_fired", "fb_ball_exploded", "fb_choc_bite"].includes(e.type) || e.type === "fb_ref_down" && !this.refDownSeen;
      if (e.type === "fb_ref_down") this.refDownSeen = true;
      if (this.speed > 1 && !this.s.stadium!.custody && big && !this.pc?.seated) this.dropSpeed(5000); // (Not for every shot and save any more: he chose the speed. 4 Dec.)
      if (e.type === "ball_to_pc") { this.audio.play("pickup", 1); this.cameras.main.shake(120, 0.004); }
      // Sat watching when they score: that's your cue.
      if (e.type === "fb_goal" && e.team === 1 && this.pc?.seated && e.legit !== false) {
        const [eng, opp] = e.score as number[];
        // (Not over the broadcast's cut to the scorer, or the commentators' call of it: once the picture is back on the ball.)
        // (Once each: "They've pulled one back" came at 2-1, 5-2 and 5-3. Critic, 6 Dec. And not while England are
        // well clear: a goal back at 5-2 is not a reason to get up.)
        const kind = opp > eng ? "down" : opp === eng ? "level" : "back";
        if (this.nagSaid.has(kind) || (kind === "back" && eng - opp > 1)) return;
        this.nagSaid.add(kind);
        const nag = () => { if (!this.pc?.seated) return; if (this.broadcast.on || this.boothView?.booth.busy) { setTimeout(nag, 1500); return; } this.hint(opp > eng ? `${opp}-${eng} down. You can't just sit there, Grozz. Up you get.` : opp === eng ? "They've equalised. Time to get off your arse?" : "They've pulled one back. Keep an eye on it."); };
        setTimeout(nag, 6000);
        this.buzz([80, 60, 80]);
      }
      if (["fb_goal", "fb_ball_exploded", "fb_ball_pulled", "fb_choc_bite", "fb_second_end"].includes(e.type) && this.s.match && this.onPitchLive()) {
        const mb = this.s.match.second && (e.type === "fb_choc_bite" || e.type === "fb_second_end") ? this.s.match.second : this.s.match.ball;
        this.pitchLook = { x: (e as { x?: number }).x ?? mb.x, y: (e as { y?: number }).y ?? mb.y, until: performance.now() + (e.type === "fb_goal" ? 3200 : 2400) };
      }
      // (On their feet and jumping for as long as the goal is on screen: the broadcast's last shot of it is the stand.)
      if (e.type === "fb_goal") { this.crowdJump = 420 * (e.team === 0 ? 1 : -1); this.crowdUpUntil = performance.now() + 7600; this.crowdUpSide = e.team === 0 ? "home" : "away"; }
      if (e.type === "fb_miss" || e.type === "fb_woodwork") { this.crowdUpUntil = performance.now() + 1400; this.crowdUpSide = "all"; }
      // (The referee done on the pitch: every stand in the ground is up for it, as for a goal. Nobody is on his side.)
      if (e.type === "fb_ref_killed") { this.crowdJump = 240; this.crowdUpUntil = performance.now() + 4200; this.crowdUpSide = "all"; if (this.pc?.seated) this.audio.play("goal_roar", 0.7, { minGap: 2 }); }
      this.newsEvents(e);
      if (e.type.startsWith("story_")) guard("story", () => storyEvent(this, e));
      this.callTriggers(e);
      if (e.type === "stole") this.hint(e.what === "ticket" ? "You lifted a ticket." : `You lifted £${e.amount}.`);
      if (e.type === "ejected" && e.who === this.s.stadium!.pc) this.hint(e.soft ? "Walked back to the coach. Nothing taken, nobody's remembered you. Try something else." : this.s.tick - (this.s.stadium!.flags.seenThroughAt ?? -1e9) < 60 * 90 ? "Thrown out. The clothes were right. The face wasn't: one of theirs, cut off and worn, would have done it." : e.taken.length ? `Thrown out. They took your ${e.taken.join(", ")}.` : "Thrown out. They'll know your face now.");
      // Frogmarched: fade to black first; the move happens in the dark; the camera's already there when it lifts.
      // (Not while the grab is being shown: it ends in its own dip, and the cut happens in that. Two dips, with the
      // grab lit between them, was the "flashes through three or four views" the owner saw on 3 Dec.)
      if (e.type === "escort_fade" && e.who === this.s.stadium!.pc && !this.finale.playing) $("fade").classList.add("on");
      if ((e.type === "escort_cut" || e.type === "ejected") && e.who === this.s.stadium!.pc && !this.cutDone && !this.finale.playing) {
        this.cutDone = true;
        $("fade").classList.add("on");
        setTimeout(() => { const pc = this.pc; if (pc) { this.camX = this.P.sx(pc.x, pc.y); this.camY = this.P.sy(pc.x, pc.y) - this.P.S; } }, 0);
        setTimeout(() => { $("fade").classList.remove("on"); this.cutDone = false; }, 420);
      }
      if (e.type === "broke_free" && e.who === this.s.stadium!.pc) this.hint("You broke free. Run!");
      // Detained: a place, not a screen. You're put in the stewards' cabin outside the ground behind a fade
      // (no march), the score stays up, you can move, and a strip says how long is left with a button to sit it out.
      if (e.type === "custody" && e.who === this.s.stadium!.pc) {
        const el = $("custody");
        el.className = "strip";
        el.innerHTML = `<b>HELD · CABIN</b><span class="cd"></span><button data-wait="1">Sit it out</button>`;
        // (The story: taken away is the job failed, and its card says so. No strip under it.)
        el.hidden = !!this.jobs; this.closeRing(); this.closeSheet(); $("roomCard").hidden = true;
        el.querySelector("button")!.addEventListener("click", () => { this.setSpeed(6); this.audio.play("tap", 0.5); });
        // (While the grab is shown, its own dip at the end covers the move: one dip, not two.)
        if (!this.finale.playing) { const f = $("fade"); f.classList.add("on"); setTimeout(() => f.classList.remove("on"), 500); this.roomSnap = true; }
        this.walkTo = null;
        this.setSpeed(1);
        setTimeout(() => this.hint(e.taken?.length ? `The stewards' cabin. Your ${e.taken.join(", ")}: in the locker.` : "The stewards' cabin, outside the ground."), 900);
      }
      if (e.type === "custody_beat" && e.who === this.s.stadium!.pc) { if (this.speed > 1) this.setSpeed(1); setTimeout(() => { this.pcLine = { text: "He's gone. And the locker's right there…", until: performance.now() + 3000 }; }, 2200); }
      if (e.type === "custody_end" && e.who === this.s.stadium!.pc) {
        $("custody").hidden = true; this.setSpeed(1);
        if (!e.escaped) { const f = $("fade"); f.classList.add("on"); setTimeout(() => f.classList.remove("on"), 450); this.roomSnap = true; }
        this.hint(e.bribed ? "Out of the cabin, and nobody saw a thing. You're outside the ground." : e.escaped ? "Out of the cabin. He'll notice you've gone." : "Let out of the stewards' cabin, outside the ground. The world's moved on.");
      }
      if (e.type === "action" && e.action.actor === this.s.stadium!.pc && e.action.verb === "take" && e.action.item) {
        const it = this.s.items[e.action.item];
        if (it) { this.audio.play("pickup", 0.9); this.toast(it.def, itemName(it), "Picked up"); }
      }
      if (e.type === "bus_stolen" && e.by === this.s.stadium!.pc) this.hint(this.driveView === "map" ? "Steer with the stick. The view button (top right) switches to Chase or Cab." : "Up to go, down to brake, left and right to steer. Beep (or H) freezes everyone in front so they can't dive clear. The view button switches Chase, Cab and Map.");
      if (e.type === "radio_call" && e.by === this.s.stadium!.pc) this.hint("Security are sending a couple of lads to tidy up. Wait there.");
      if (e.type === "covered_up") this.hint(`Gone, under a sheet. Nobody saw a thing.${areaAt(this.pc.x, this.pc.y).id === "security" ? " The office door's open for you." : ""}`);
      if (e.type === "killed" && e.by === this.s.stadium!.pc && !e.stamp) this.hint("He's dead. You're covered in his blood: change your top or everyone will see it.");
      if (e.type === "armed_called") this.hint("Someone's called the armed police. You've got about forty seconds.");
      if (e.type === "dog_caught") this.hint("They've got Ronson. He's going in the van, and he isn't coming back today.");
      if (e.type === "armed_challenge") {
        // (Say what he is actually holding. With empty hands there is nothing to drop: stand still and one of them comes over.)
        const held = this.pc?.hand ? this.s.items[this.pc.hand] : null, wpn = held && hasProp(held, "weapon") ? itemName(held).toLowerCase() : "";
        this.hint(wpn ? `Armed police. Drop the ${wpn} and stand still and they'll come and cuff you, or run for it. They shoot.` : "Armed police. Stand still and one of them comes over to cuff you, or run for it. They shoot.");
      }
      if (e.type === "hurt") {
        const h = document.getElementById("hurt"); if (h) { h.classList.remove("on"); void h.offsetWidth; h.classList.add("on"); }
        const hp = $("hp"); hp.classList.remove("hit"); void hp.offsetWidth; hp.classList.add("hit");
        if (e.cause === "shot" && this.pc) { this.spray(this.pc.x, this.pc.y, 1.2, Math.random() - 0.5, Math.random() - 0.5, 14, 1.3); this.audio.play("hit2", 0.9); this.cameras.main.shake(180, 0.008); }
        if (e.left > 0 && e.left <= 30 && !this.flags.lowSaid) { this.flags.lowSaid = 1; this.hint("Nearly dead. A pie or a pint puts some back; so does keeping out of it for a bit."); }
      }
      if (e.type === "cash") { this.audio.play("kaching", 0.8); this.hint(`+£${e.amount}, off the floor.`); const m = $("money"); m.classList.remove("earned"); void m.offsetWidth; m.classList.add("earned"); }
      if (e.type === "scooped") { const it = this.s.items[e.item]; if (it) { this.audio.play("pickup", 0.9); this.toast(it.def, itemName(it), "Picked up"); } }
      if (e.type === "spilled" && e.money) this.audio.play("kaching", 0.35, { rate: 1.4 });
      if (e.type === "flayed" && !e.become) this.hint(e.part === "face" ? "In your pocket. Wear it and you're him." : "In your pocket. Some doors have palm readers.");
      if (e.type === "service_dog") this.hint(e.ok ? "He bought it. The dog's coming in with you." : "He didn't buy it. Try another turnstile, or another approach.");
      if (e.type === "breach") this.hint("Through the wall. Your ears are ringing. Get moving before the police get here.");
      if (e.type === "kickoff_delayed" && (e.n === 1 || e.n === 4)) this.hint(e.n === 1 ? "Kick-off delayed. The stewards will be keener now." : "The referee won't wait much longer.");
      if (e.type === "planted" && e.by === this.s.stadium!.pc) this.hint("Planted. Nobody noticed.");
      if (e.type === "bet_settled" && e.who === this.s.stadium!.pc) this.hint(e.won ? `Your bet came in: £${e.payout}.` : `You lost £${e.stake}.`);
    }));
    const m = this.s.match!;
    $("sc0").textContent = m.teams[0].short; $("sc1").textContent = m.teams[1].short;
    document.documentElement.style.setProperty("--opp", "#" + m.teams[1].colour.toString(16).padStart(6, "0"));
    this.lines = []; this.renderTicker();
    this.drawStatic();
    this.camX = this.P.sx(this.pc.x, this.pc.y); this.camY = this.P.sy(this.pc.x, this.pc.y);
    $("ending").hidden = true;
  }

  // ---------- Between matches ----------
  /** Start pressed: the card fades off the picture, the camera eases in on Grozz from a little further out, and the
   *  HUD follows it in (the top, then the buttons) rather than everything at once. */
  begin(): void {
    if (this.started) return;
    const card = $("intro"), app = $("app");
    // (Nothing of the HUD and no hints under the match's name: one piece of writing at a time. Critic, 4 Dec.)
    // (The buttons, the ticker and the hints live outside #app, on the page itself: "strap" holds those back too.)
    app.classList.remove("hud1", "hud2"); app.classList.add("boot"); document.body.classList.add("strap");
    // (Owner, 4 Dec: "I'm not sure the 'start' box before you start playing is necessary." No card and no button:
    // the day starts as soon as the ground has drawn, with the match's name across the picture for three seconds.)
    clearTimeout(this.strapTimer);
    card.hidden = false; card.classList.remove("out");
    this.strapTimer = window.setTimeout(() => { card.classList.add("out"); this.strapTimer = window.setTimeout(() => { card.hidden = true; card.classList.remove("out"); }, 450); }, 2800);
    void this.audio.unlock();
    this.started = true;
    if (this.pt && !this.pt.running) { this.pt.begin(); this.ptBar(); }
    // (Later rounds: what the card used to say about this ground, as the first hint once the name has gone.)
    { const more = this.introMore; this.introMore = ""; if (more) window.setTimeout(() => this.hint(more, 6500), 3400); }
    // (Owner, 4 Dec: dropped in the yard with no idea what any of it is. Once a session: things can be asked about.)
    if (!this.tapTold && !this.jobs) { this.tapTold = true; this.quietHint("Tap anything to see what it is.", 2, 5000, true, () => this.lookedOnce || this.tipInPlan); }
    // Kev's plan (guide.ts, owner's plan 5 Dec): the first play on this phone is walked down the pipe route; from the
    // second, Kev asks how he's doing it, after the HUD is in. Not on a Quick start (straight to the match).
    (window as unknown as { __qaNext?: () => unknown }).__qaNext = () => nextStep(this.w); // (QA films follow the line)
    let askPlan = false;
    if (!this.quickPending) {
      let plays = 0;
      try { plays = Number(localStorage.getItem("kd-plays") || 0) || 0; localStorage.setItem("kd-plays", String(plays + 1)); } catch { /* storage may be blocked: first play */ }
      // (Since 5 Dec every play is guided down the four things to do; Kev's card is gone. The arrow is on by itself
      // the first time, and after that whenever the objectives are tapped. Owner: "the option to press objectives to
      // have an arrow pointing you in the right way".)
      dispatch(this.w, { verb: "plan", actor: this.pc.id, arg: "1" });
      // (Since 6 Dec the arrow is a setting, on unless switched off: owner, "the arrow above your icon (which you can switch off)".)
      try { this.arrowOn = localStorage.getItem("kd-arrow") !== "0"; } catch { this.arrowOn = true; }
      void plays;
    }
    if (this.quickPending) { this.quickPending = false; guard("quick", () => this.quickSeat()); }
    // (Pulled back and pushing in already if the curtain's lift or the new day began it: no second snap.)
    if (performance.now() - this.primedAt > 2500) { this.cameras.main.setZoom(this.targetZoom() * 0.72); this.easeInAt = performance.now(); }
    for (const t of this.bootTimers) clearTimeout(t);
    // (The picture alone for a second; then the top, with the objectives as the small strip, not the big panel the
    // card has just said; then the buttons. Critic, 3 Dec: everything was on screen within a second.)
    this.planBigUntil = 1; this.hudUpAt = performance.now() + 4600;
    this.bootTimers = [
      // (After the match's name has gone, not under it: one piece of writing at a time.)
      setTimeout(() => { app.classList.remove("boot"); app.classList.add("hud1"); document.body.classList.remove("strap"); }, 3500),
      setTimeout(() => { app.classList.remove("hud1"); app.classList.add("hud2"); }, 4100),
      setTimeout(() => app.classList.remove("hud2"), 4600),
    ];
    void askPlan;
  }
  easeInAt = -1e9;
  /** The guide's arrow showing (tap the objectives to turn it on and off). */
  arrowOn = false;
  /** When the top of the screen is in (the plan line's nine seconds count from then). */
  hudUpAt = 0;
  /** Kev, on the coach: how are we doing it, then? Three plans and winging it (guide.ts PLANS). */
  openPlanCard(): void {
    if (!this.started || this.s.match?.phase !== "pre" || this.s.stadium!.flags.plan !== undefined) return;
    // (Something else open: ask when it's shut.)
    if (this.sheetKind || this.sceneOn) { window.setTimeout(() => this.openPlanCard(), 1500); return; }
    const rows = PLANS.map((p) => `<button class="ware" data-plan="${p.id}"><span class="nm">${esc(p.label)}</span><small class="tip">${esc(p.line)}</small></button>`).join("");
    this.sheet("plan", `<h2>Kev: how we doing it, then?</h2><div class="list">${rows}</div>`, false);
  }
  strapTimer = 0;
  /** What a later round's ground has waiting (its detectors and cameras), said once play starts. */
  introMore = "";
  /** Quick start from the title screen (owner, 3 Dec: "a quick start button … taking you straight to the match"). */
  quickPending = false;
  /** Footage of what he did, for the news after the match. */
  hl = new Highlights();
  /** Something he caused that the news can read out: keep a few seconds of it. Which facts it is footage of
   *  (aftermath.ts `digest`): the clip plays while the newsreader reads that one. */
  hlEvent(e: any): void {
    const s = this.s, st = s.stadium!, m = s.match, pcId = st.pc;
    if (st.ending || !this.started) return;
    const who = (id: string) => (m && (id === m.officials.referee) ? ["ref_killed"] : s.actors[id]?.fb ? ["player_killed"] : ["killed_one", "killed_many"]);
    let f: string[] | null = null;
    switch (e.type) {
      // (On the pitch it is his doing: the coke and the blades only get there through him.)
      case "fb_stabbed": f = who(e.on); break;
      case "fb_headstamp": if (e.n === 0) f = who(e.on); break;
      case "killed": if (!e.fall && e.by === pcId) f = who(e.who); break;
      case "flayed": f = ["face"]; break;
      case "impostor_ruling": f = e.kind === "fulltime" && e.early ? ["early_ft"] : ["impostor"]; break;
      case "ref_kills_player": f = ["ref_killer"]; break;
      case "mauled": f = ["mauled"]; break;
      case "dog_bite": f = ["dog"]; break;
      case "streak": f = ["streak"]; break;
      case "pitch_invasion": if (!s.actors[e.who]?.naked) f = ["invasion"]; break; // (a naked one is the streak's footage)
      case "fb_ball_exploded": f = ["ball_exploding"]; break;
      case "fb_choc_bite": f = ["ball_chocolate"]; break;
      case "breach": f = ["breach"]; break;
      case "item_hit": if (m && e.target === m.officials.referee) f = ["ref_hit"]; break;
      case "smoke": f = ["flares"]; break;
      case "fb_goal": if (e.by === pcId) f = ["twelfth"]; break;
    }
    // (A streak from a moment later: at the step onto the grass the camera still has the stand, and him at its foot.
    // Filmed 4 Dec: the news had a stand and a steward, and the top of his head.)
    if (f) this.hl.want(f, s.tick, e.type === "streak" ? 1800 : e.type.startsWith("fb_") ? 320 : 150);
  }
  /** The quick start's run to kick-off is under way (no calls ring through it). */
  quickSkip = false;
  quickIntro(): void {
    this.quickPending = true;
    this.alreadyIn(true);
    $("introTitle").textContent = `Straight to kick-off: England v ${this.s.match!.teams[1].name}`;
    $("introText").textContent = "Straight to a seat in the South Stand with a ticket in your pocket, a minute before kick-off (it runs on fast; a tap stops it). Nothing has been fixed: the result is down to the football, and to you from here.";
  }
  /** Carrying on from inside (a save, or Quick start): the first objective is shown done and is not paid again. */
  alreadyIn(yes: boolean, pay = false): void {
    document.querySelector("#intro .goals2 li")?.classList.toggle("done", yes);
    if (!yes) return;
    this.mayhemDone.add("in");
    $("introKo").textContent = "You're in";
    // (A save is the checkpoint from the moment he got in, a breath before the reward for it: it is paid now, quietly,
    // so Continue gives back what he had when he saved. Once a match: the sim refuses it if it was paid already.)
    if (pay && this.pc) { dispatch(this.w, { verb: "payout", actor: this.pc.id, arg: "in" }); $("money").textContent = `£${this.pc.money}`; }
  }
  /** Sat down in the South Stand with a ticket, and the day run on to kick-off at sixteen times. */
  quickSeat(): void {
    const s = this.s, pc = this.pc;
    if (!pc || s.match?.phase !== "pre") return;
    crumb("boot", "quick");
    if (!pc.pockets.some((id) => s.items[id]?.def === "ticket")) spawnItem(s, "ticket", { k: "pocket", a: pc.id });
    // (A seat near the halfway line on the home side; else the nearest seat to it.)
    let spot = { x: -3, y: 30.6 };
    if (!areaAt(spot.x, spot.y).seats) for (let r = 0.5; r < 12; r += 0.5) { const t = [[r, 0], [-r, 0], [0, r], [0, -r]].map(([dx, dy]) => ({ x: spot.x + dx, y: spot.y + dy })).find((p) => areaAt(p.x, p.y).seats); if (t) { spot = t; break; } }
    pc.x = spot.x; pc.y = spot.y; pc.moveX = pc.moveY = 0; pc.facing = -Math.PI / 2; pc.hiddenIn = undefined;
    this.walkTo = null; this.pursue = null;
    dispatch(this.w, { verb: "sit", actor: pc.id });
    this.camX = this.P.sx(pc.x, pc.y); this.camY = this.P.sy(pc.x, pc.y); this.roomSnap = true;
    this.skipToKickoff();
    this.quickSkip = this.skipping;
  }
  /** The story, job 2 done: in a seat by the halfway line, and on to the whistle (no ticket conjured: he is in). */
  jobSeat(): void {
    const s = this.s, pc = this.pc;
    if (!pc || pc.heldBy || s.stadium!.custody) return;
    let spot = { x: -3, y: 30.6 };
    if (!areaAt(spot.x, spot.y).seats) for (let r = 0.5; r < 12; r += 0.5) { const t = [[r, 0], [-r, 0], [0, r], [0, -r]].map(([dx, dy]) => ({ x: spot.x + dx, y: spot.y + dy })).find((p) => areaAt(p.x, p.y).seats); if (t) { spot = t; break; } }
    pc.x = spot.x; pc.y = spot.y; pc.moveX = pc.moveY = 0; pc.facing = -Math.PI / 2; pc.hiddenIn = undefined; pc.dragging = undefined;
    this.walkTo = null; this.pursue = null; this.closeSheet();
    dispatch(this.w, { verb: "sit", actor: pc.id });
    this.camX = this.P.sx(pc.x, pc.y); this.camY = this.P.sy(pc.x, pc.y); this.roomSnap = true;
    // (Kick-off is the engine's cut now, jobs.ts cutToKickoff: no skipping card over a countdown.)
    this.koSkipped = true;
  }
  /** The story's end card: the two jobs again, from the coach. */
  jobAgain(): void { this.hideDead(); this.newGame(); this.closeSheet(); this.setSpeed(1); $("ending").hidden = true; }
  /** The story's own direction of the picture (jobs.ts `shot`), while it lasts: where, and how wide. */
  private jobMenAt = -1; private jobMenSet = new Set<string>();
  /** The job's men still to be dealt with (jobs.ts menOf), looked up once a tick. */
  jobMen(): Set<string> {
    if (this.jobMenAt !== this.s.tick) { this.jobMenAt = this.s.tick; const j = this.jobs; this.jobMenSet = new Set(j && j.id !== "watch" && j.id !== "over" ? menOf(this.w, j).map((a) => a.id) : []); }
    return this.jobMenSet;
  }
  jobShotKey = "";
  jobShot(): { x: number; y: number; span: number; out?: number; key: string; hard: boolean } | null {
    const j = this.jobs, sh = j?.id === "watch" ? j.shot : undefined;
    if (!sh || this.s.tick >= sh.until) return null;
    const a = sh.who ? this.s.actors[sh.who] : undefined, o = sh.with ? this.s.actors[sh.with] : undefined;
    if (sh.who && !a) return null;
    let x = a ? a.x : sh.x ?? 0, y = a ? a.y : sh.y ?? 0;
    if (a && o && Math.hypot(o.x - a.x, o.y - a.y) < sh.span * 0.8) { x = (a.x + o.x) / 2; y = (a.y + o.y) / 2; }
    return { x, y, span: sh.span, key: sh.key, hard: !!sh.hard };
  }
  /** The story, a job given: he is on his feet at his seat, and the job is his to walk to. */
  jobStand(): void { const pc = this.pc; if (pc?.seated && this.jobs && this.jobs.id !== "watch" && this.jobs.id !== "over") { dispatch(this.w, { verb: "stand", actor: pc.id }); this.planAt = 0; this.roomSnap = true; } }
  /** The story: Kev rings with the job (jobs.ts JOB_BRIEF): who, where and why, the two of them talking. It is
   *  answered for him and the world holds still behind it; a tap moves it on a line, and Skip ends it. (Owner, 10 Dec:
   *  not enough "cutscenes or dialog", and "the objectives aren't clear enough".) */
  async jobCall(job: JobId): Promise<void> {
    const lines = JOB_BRIEF[job];
    if (!lines || !this.started || this.callOn) return;
    const el = this.codec("Kev", "kev", "incoming");
    const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
    let all = false, go: (() => void) | null = null, since = performance.now();
    // (A tap counts once the line has been up a moment: he was mashing the fist a second ago.)
    const hold = (ms: number) => new Promise<void>((res) => { since = performance.now(); go = res; setTimeout(res, ms); });
    const skip = document.createElement("button"); skip.className = "skipcall"; skip.textContent = "Skip"; skip.setAttribute("aria-label", "Skip call");
    el.appendChild(skip);
    skip.addEventListener("click", (e) => { e.stopPropagation(); all = true; go?.(); });
    el.addEventListener("click", () => { if (performance.now() - since > 380) go?.(); });
    el.querySelector(".st")!.textContent = "is calling…"; el.classList.add("ringing"); this.buzz([60, 80, 60]);
    const ring = this.audio.playCut("v_ph_ring", 0.45).catch(() => null);
    await hold(700);
    void ring.then((r) => r?.stop()); el.classList.remove("ringing");
    if (!this.callLine(el)) return;
    this.connected(el);
    let n = 0;
    for (const [who, text] of lines) {
      n++;
      if (all || !this.callLine(el)) break;
      el.querySelector(".ln")!.innerHTML = `<b>${who === "g" ? "Grozz" : "Kev"}</b> ${esc(text)}`;
      this.codecTalk(el, who === "g" ? "l" : "r");
      // (playCut gives up on a line that is not ready in a second and a half: with no sound, the line stays up for as
      // long as it takes to read.)
      let stop = () => {};
      const dur = await this.audio.playCut(`v_jb_${job}_${n}` as Clip, 1).then((p) => { stop = p.stop; return p.dur; }).catch(() => 0);
      if (all || !this.callLine(el)) { stop(); break; }
      await hold(dur > 0 ? dur * 1000 + 120 : 1300 + text.length * 30);
      try { stop(); } catch { /* already over */ }
    }
    go = null;
    if (el.dataset.ended) return;
    this.codecTalk(el, null); this.audio.play("v_ph_hangup" as Clip, 0.5);
    el.querySelector(".st")!.textContent = "Call ended"; el.classList.add("off"); skip.remove();
    await wait(all ? 150 : 250); this.endCall(el);
  }
  /** Kev says the job (a recorded line, if there is one for it). */
  jobSay(clip: string): void { try { this.audio.play(clip as Clip, 1); } catch { /* no line for it */ } }
  bootTimers: ReturnType<typeof setTimeout>[] = [];
  bootFrames = 0;
  /** The ground has drawn itself: lift the curtain (once; between matches the intro card is enough). */
  liftCurtain(): void {
    const c = document.getElementById("curtain");
    if (!c || c.classList.contains("up")) return;
    c.classList.add("up");
    crumb("build", "up");
    this.primeStart();
    // (The card comes up once the title has gone, not through it: on a slow phone the timers ran ahead of the fade
    // and both were up at once. Critic, 3 Dec. So: when the curtain's fade has actually finished.)
    let done = false;
    const after = () => { if (done) return; done = true; c.remove(); this.begin(); };
    c.addEventListener("transitionend", (ev) => { if (ev.target === c) after(); });
    setTimeout(after, 1200);
  }

  /** What the start does to the picture, done before anything shows: the HUD and the hints held back, the camera
   *  pulled back and starting its push in. (Owner, 4 Dec: "when you click to get off the coach the screen is stuttery
   *  and flickers before you begin play". Filmed: the curtain lifted onto one framing, then the start snapped the
   *  camera back and took the bag and the eye off the screen again.) */
  primeStart(): void {
    if (this.started) return;
    $("app").classList.remove("hud1", "hud2"); $("app").classList.add("boot"); document.body.classList.add("strap");
    this.openWide = !this.s.stadium?.admitted && !!this.pc && Math.hypot(this.pc.x - arrivalSpot().x, this.pc.y - arrivalSpot().y) < 2.5;
    this.cameras.main.setZoom(this.targetZoom() * 0.72);
    this.easeInAt = this.primedAt = performance.now();
  }
  primedAt = -1e9;

  introFor(c: Campaign) {
    const opp = TEAMS[VENUE.opp].name;
    const kit = c.loadout.filter((d) => d !== "shirt_eng").map(describeDef);
    { const t = $("introTitle"); t.textContent = "England "; const v = document.createElement("span"); v.className = "vs"; v.textContent = "v"; t.append(v, ` ${this.s.match!.teams[1].name}`); } // (a lower-case v: the pixel face's capital V reads as a U)
    $("introRound").textContent = `World Cup ${VENUE.round}\n${VENUE.ground}`;
    $("introKo").textContent = PACE.soft ? "KO when you're in" : `KO in ${Math.floor(KICKOFF_AT / 60)}:${String(KICKOFF_AT % 60).padStart(2, "0")}`;
    $("introText").textContent = c.fixture === 0
      ? `You are outside ${VENUE.ground} with £${c.money} and an England shirt. ${opp} are the opposition. ${PACE.soft ? "Kick-off waits till you're in." : "Kick-off is in five and a half minutes."} Give England an advantage before you do.`
      : `${VENUE.ground}, against ${opp}. You have £${c.money}${kit.length ? ` and you've brought: ${kit.join(", ").toLowerCase()}` : ""}. ${notorietyText(c.notoriety)}${c.home ? " " + homeCarry(c.home) : ""} This ground has metal detectors and face-recognition cameras at the turnstiles, and staff need a pass.${VENUE.features.penisDetector ? " And, following recent incidents, a penis detector." : ""}`;
    this.introMore = c.fixture === 0 ? "" : $("introText").textContent ?? "";
    $("intro").hidden = true; $("intro").classList.remove("out");
    for (const t of this.bootTimers) clearTimeout(t);
    $("app").classList.remove("hud1", "hud2"); $("app").classList.add("boot");
    this.started = false;
    this.primeStart();
    // (Between matches the curtain has long gone: the day starts once this one has drawn a frame or two.)
    if (!document.getElementById("curtain")) window.setTimeout(() => this.begin(), 600);
  }

  /** England are through: the news, then pack a bag for the next match. */
  continueTournament() {
    let next = afterMatch(this.game2.campaign, this.w, newsReport(this.w).headline);
    if (this.homeResult) next = applyHome(next, this.homeResult);
    this.pendingCampaign = next;
    $("ending").hidden = true;
    const list = $("prepList");
    list.textContent = "";
    const chosen = new Set<number>();
    next.stash.forEach((d, i) => {
      if (d === "shirt_eng") return;
      const lab = document.createElement("label");
      const box = document.createElement("input"); box.type = "checkbox"; box.id = `prep${i}`;
      box.checked = next.loadout.includes(d) && !chosen.has(i);
      if (box.checked) chosen.add(i);
      lab.htmlFor = box.id;
      lab.appendChild(box); lab.appendChild(document.createTextNode(describeDef(d)));
      list.appendChild(lab);
    });
    if (!list.children.length) list.textContent = "You came home with nothing but the shirt on your back.";
    $("prepGo").textContent = next.fixture >= 2 ? "Travel to the final" : "Travel to the semi-final";
    { const m = this.s.match!; $("prepText").textContent = `${m.teams[0].name} ${m.score[0]}–${m.score[1]} ${m.teams[1].name}${m.shootout ? ` (${m.shootout.scored[0]}–${m.shootout.scored[1]} on penalties)` : ""}. England play ${next.fixture >= 2 ? `${TEAMS["ARG"].name} in the final` : `${TEAMS["BRA"].name} in the semi-final`}. You have £${next.money}. ${notorietyText(next.notoriety)}${next.home ? " " + homeCarry(next.home) : ""} Choose what to bring. The England shirt comes anyway.`; }
    const check = () => {
      const picked = ["shirt_eng", ...next.stash.filter((_, i) => ($(`prep${i}`) as HTMLInputElement | null)?.checked)];
      const problem = loadoutProblem(picked);
      $("prepProblem").textContent = problem ?? "";
      ($("prepGo") as HTMLButtonElement).disabled = !!problem;
      next.loadout = picked;
    };
    list.onchange = check;
    check();
    $("prep").hidden = false;
  }
  pendingCampaign: Campaign | null = null;

  // ---------- Sound ----------
  /** Inside the ground (or watching on the pub telly): the match is heard clearly. */
  hearsMatch(): boolean {
    const pc = this.pc;
    if (!pc) return false;
    const ar = areaAt(pc.x, pc.y);
    return !ar.outside || ar.id === "pub";
  }
  distTo(x: number, y: number): number { const pc = this.pc; return pc ? Math.hypot(pc.x - x, pc.y - y) : 99; }
  /** Screams (there is one recording): only from somewhere near, quieter further off, a different pitch each
   *  time, and never one on the heels of another (owner, 3 Dec: "repeated screams in brawls"). Says whether it did. */
  screamQuiet = 0;
  /** Past making a noise: dead, or out cold for more than the blow that put him there (owner, 4 Dec: "NPCs sometime
   *  continue to scream after they're dead or unconscious"). A body takes the knife and the boot in silence. */
  mute(who: Actor | undefined): boolean {
    if (!who) return true;
    if (who.dead) return true;
    const ko = who.effects.ko ?? 0, tick = this.s.tick;
    return ko > tick && tick - (ko - KO_SECONDS * 60) > 20;
  }
  scream(x: number, y: number, loud: number, r = 28): boolean {
    const k = Math.max(0, 1 - this.distTo(x, y) / r), now = performance.now();
    if (k < 0.08 || now < this.screamQuiet) return false;
    this.screamQuiet = now + 7000 + Math.random() * 5000;
    this.audio.play("scream", loud * (0.35 + 0.65 * k), { rate: 0.8 + Math.random() * 0.45, minGap: 0 });
    return true;
  }

  sounds(e: { type: string; [k: string]: any }) {
    const a = this.audio, s = this.s, pcId = s.stadium!.pc;
    const inside = this.hearsMatch(), muffle = inside ? 0 : 0.85, vol = inside ? 1 : 0.35;
    const near = (x: number, y: number, r = 25) => Math.max(0, 1 - this.distTo(x, y) / r);
    this.tickFrom(e, pcId);
    switch (e.type) {
      case "fb_goal":
        // (And again as the picture cuts to the stand: broadcast.ts, the goal's third shot.)
        if (e.team === 0) { a.play("goal_roar", vol, { muffle, minGap: 2 }); if (this.pc?.seated && e.legit !== false) setTimeout(guarded("roar2", () => { if (this.pc?.seated && this.s.match?.phase === "goal_pause") { a.play("goal_roar", vol * 0.8, { muffle, minGap: 2 }); a.play("chant_eng", vol * 0.6, { muffle, minGap: 5 }); } }), 4500 / Math.max(1, Math.min(this.speed, 3))); }
        else { a.play("groan", vol, { muffle, minGap: 2 }); a.play("goal_roar", vol * 0.25, { muffle: 0.5, minGap: 0.1 }); }
        break;
      case "fb_kickoff": case "fb_period_start": a.play("whistle", vol * 0.8, { muffle, minGap: 1 });
        // (What he did, said at the whistle, not at 3-0: critic, 5 Dec. The win line keeps it after.)
        if (e.type === "fb_period_start" && this.s.match?.period === 1 && !this.powderSaid && schemeState(this.w, "special")?.vars?.got_home) { this.powderSaid = true; this.stripLine("Kick-off", "England have drunk your powder.", 6000); }
        break;
      case "fb_rage": {
        // He's on his way to somebody: have the files for the blow here before he gets there (the first blow of
        // the match otherwise asks for them as it lands, and gets the lunge).
        const by = s.actors[e.by];
        if (by) { const { base } = this.spriteFor(by); for (const k of ["punch", "kick", "headbutt", "stab", "club", "swing", "throat", "gut", "hack", "stamp"]) if ((EXTRA[base] ?? []).includes(k)) this.bank.srcOf(base, k); }
        break;
      }
      case "fb_assault": {
        // A man got at hits somebody (football/ai.ts strike): he throws it (his own punch, kick, head or stab sheet
        // if the footballers have one; else the lunge at him), the blow, the crowd, a little blood; the thud.
        const by = s.actors[e.by];
        if (by) {
          const { base, rc } = this.spriteFor(by), key = this.bank.variant(base, rc), now = performance.now();
          // (The arm out held half a second at the moment it lands: the broadcast's cut takes a beat to arrive, and a
          // swing played straight through is over before anybody sees it. Critic, 3 Dec: "no frame shows a blow".)
          // (Each weapon its own: a hammer comes down, a pole is swung, a bottle is brought down like a hammer. Where
          // the footballers haven't the sheet yet, the nearest they have.)
          const sheet = (FB_BLOW[e.kind] ?? [e.kind]).find((k) => this.bank.sheetReady(key, k));
          if (sheet) { this.react.delete(by.id); this.react.set(by.id, { sheet, at: now, dur: 1150, face: { x: e.x, y: e.y }, hold: { from: 380, ms: 550 } }); }
          else this.lunge.set(by.id, { dx: e.x - by.x, dy: e.y - by.y, at: now });
        }
        if (e.fatal) break;
        const v = near(e.x, e.y, 40);
        if (v > 0) { a.play(e.kind === "kick" ? "kick" : "punch", 0.35 + v * 0.65); setTimeout(() => a.play("bodyfall", 0.25 + v * 0.6), 220); }
        a.play("crowd_ooh", vol * 0.6, { muffle, minGap: 2.5 });
        if (by && this.distTo(e.x, e.y) < 30) { const dx = e.x - by.x, dy = e.y - by.y, d = Math.hypot(dx, dy) || 1; this.spray(e.x, e.y, e.kind === "kick" ? 0.5 : 1.5, dx / d, dy / d, e.kind === "headbutt" ? 16 : 9, 1.2); }
        break;
      }
      case "fb_headstamp": {
        // A footballer stamping on a floored man's head (football/ai.ts finishOff): the boot up and held a moment as
        // it lands, a crunch, a spurt. The last one is the burst (headsplat, stamp()).
        const by = s.actors[e.by], v = s.actors[e.on], now = performance.now();
        if (by && v) {
          const head = this.headOf(v), { base, rc } = this.spriteFor(by), key = this.bank.variant(base, rc);
          const boot = ["stamp", "kick"].find((k) => this.bank.sheetReady(key, k));
          if (boot) { this.react.delete(by.id); this.react.set(by.id, { sheet: boot, at: now, dur: boot === "stamp" ? 1000 : 700, face: head, hold: { from: 260, ms: 260 } }); }
          if (!e.final) setTimeout(guarded("headstamp", () => {
            const k = near(head.x, head.y, 40);
            if (k > 0) { a.play("stomp_crunch", 0.4 + k * 0.6, { rate: 1.1 + e.n * 0.1 }); a.play("punch", 0.3 * k, { rate: 0.6 }); }
            const dx = head.x - by.x, dy = head.y - by.y, d = Math.hypot(dx, dy) || 1;
            this.spray(head.x, head.y, 0.2, dx / d, dy / d, 10 + e.n * 8, 1.4);
            this.pools.push({ x: head.x, y: head.y, r: 0.1, max: 0.6 + e.n * 0.3, grow: 0.6 });
          }), 260);
        }
        break;
      }
      case "fb_mutilate": {
        // A knifeman carrying on at the body (football/ai.ts butcher): the blade in and held, the wet sound, more of
        // it on the grass each time; the face comes away into his hand.
        const by = s.actors[e.by], v = s.actors[e.on], now = performance.now();
        if (by && v) {
          const head = this.headOf(v), at = e.part === "face" || e.part === "eyes" || e.part === "nose" || e.part === "ear" ? head : { x: v.x, y: v.y };
          const { base, rc } = this.spriteFor(by), key = this.bank.variant(base, rc);
          const cut = ["hack", "stab"].find((k) => this.bank.sheetReady(key, k));
          if (cut) { this.react.delete(by.id); this.react.set(by.id, { sheet: cut, at: now, dur: cut === "hack" ? 1300 : 800, face: at, hold: { from: 300, ms: 350 } }); }
          setTimeout(guarded("mutilate", () => {
            const k = near(at.x, at.y, 40);
            if (k > 0) { a.play("stab" as Clip, 0.35 + k * 0.5, { rate: 0.9 + Math.random() * 0.25 }); a.play("flesh_rip", 0.3 + k * 0.5, { minGap: 0.2, rate: 0.8 + Math.random() * 0.3 }); }
            const dx = at.x - by.x, dy = at.y - by.y, d = Math.hypot(dx, dy) || 1;
            this.spray(at.x, at.y, 0.15, dx / d, dy / d, 14, 1.3);
            this.gibs(at.x, at.y, e.part === "face" ? 10 : 4);
            this.pools.push({ x: v.x, y: v.y, r: 0.2, max: 1.6, grow: 0.25 });
            if (e.part === "face") this.faceless.add(v.id);
            if (e.part === "face" && !this.peel) { this.peel = { x0: head.x, y0: head.y, t0: performance.now(), ms: 420, to: by.id }; a.play("peel_face" as Clip, 0.4 + k * 0.6); setTimeout(() => { if (this.peel?.to === by.id) this.peel = null; }, 900); }
          }), 300);
        }
        break;
      }
      case "fb_foul": case "fb_offside": case "fb_halted":
        a.play("whistle", vol * 0.7, { muffle, minGap: 0.6 });
        if (e.type === "fb_foul" && (e.phantom || ((e.card === "red" || e.card === "yellow") && e.team === 0))) a.play("boo", vol * 0.8, { muffle, minGap: 3 });
        // The card, held up (his own sheet: red, or yellow), at the man it's for.
        if (e.type === "fb_foul" && e.card && e.card !== "none" && s.match) {
          const ref = s.actors[s.match.officials.referee], at = e.by ? s.actors[e.by] : undefined;
          if (ref && !ref.dead) {
            const { base, rc } = this.spriteFor(ref), key = this.bank.variant(base, rc), sheet = e.card === "yellow" ? "cardy" : "card";
            // (A man who isn't taking it, authority.ts defies: the card stays up till he gets there.)
            if (this.bank.sheetReady(key, sheet)) { this.react.delete(ref.id); this.react.set(ref.id, { sheet, at: performance.now(), dur: e.defied ? 4200 : 1900, face: at ? { x: at.x, y: at.y } : { x: ref.x, y: ref.y + 1 }, hold: { from: 700, ms: e.defied ? 3300 : 1000 } }); }
          }
        }
        break;
      case "fb_period_end": case "fb_match_end": a.play("whistle_end", vol, { muffle, minGap: 3 }); break;
      // His own whistle (he is the referee): loud, in his face, and the ground jumps. It was silent. 4 Dec.
      case "impostor_whistle": a.play(e.kind === "halftime" || e.kind === "fulltime" ? "whistle_end" : "whistle", 1, { minGap: 0.3 }); this.cameras.main.shake(180, 0.004); this.trauma = Math.min(1, this.trauma + 0.25); this.buzz([30, 20, 60]); break;
      case "ref_mobbed": a.play("crowd_ooh" as Clip, 0.5); break;
      case "ref_rage": if (e.stage === "go") { a.play("crowd_ooh" as Clip, 0.7); this.hint(`${(s.actors[e.by]?.name ?? "He").split(" ").pop()} is coming for you. He swung first: do what you like to him.`); } break;
      case "fb_miss": case "fb_woodwork":
        a.play("crowd_ooh", vol * 0.8, { muffle, minGap: 3 });
        if (e.team === 0 || s.actors[e.by]?.fb?.team === 0) a.play("groan", vol * 0.6, { muffle, minGap: 4 });
        break;
      case "fb_save":
        if (s.actors[e.shooter]?.fb?.team === 0) a.play("groan", vol * 0.5, { muffle, minGap: 4 });
        a.play("crowd_ooh", vol * 0.7, { muffle, minGap: 3 });
        break;
      case "fb_shot": {
        this.flashesUntil = performance.now() + 900;
        const by = s.actors[e.by];
        if (by) { const v = near(by.x, by.y, 30); if (v > 0) a.play("kick", v * 0.8, { minGap: 0.3 }); }
        break;
      }
      case "fb_intruder_kick": a.play("kick", 0.9); break;
      case "item_hit": {
        const v = near(e.x, e.y, 30);
        const sp = Math.hypot(e.vx ?? 0, e.vy ?? 0), hard = sp > 12 && ["brick", "bottle", "pint_glass", "hammer", "wrench", "knife", "corner_flag"].includes(e.itemDef);
        if (v > 0) a.play(e.itemDef === "pie" || e.itemDef === "pint" ? "splat" : hard ? "weaponhit" : "punch", 0.4 + v * 0.6);
        if (hard) {
          // Thrown hard and it found a face: the same held instant and jolt as a blow of his own, along the throw.
          const dx = e.vx / sp, dy = e.vy / sp, heavy = e.itemDef === "brick";
          this.impact(e.by, e.target, dx, dy, heavy ? 2 : 1.6, v);
          this.spray(e.x, e.y, 1.6, dx, dy, heavy ? 26 : 16, 2.2);
          if (heavy) { a.play("stomp_crunch", 0.8, { rate: 1.3 }); a.play("bodyfall", 0.8); this.gibs(e.x + dx * 0.2, e.y + dy * 0.2, 3); }
          if (e.by === pcId) { this.buzz([30, 20, 60]); this.cameras.main.shake(180, 0.01); setTimeout(() => this.bark("gloat", 0.9), 500); }
        }
        break;
      }
      // A bottle or a glass in pieces (blades.ts): the bits carry on the way it was going.
      case "glass_burst": {
        const v = near(e.x, e.y, 30), sp = Math.hypot(e.vx, e.vy) || 1, dx = e.vx / sp, dy = e.vy / sp;
        if (v > 0) a.play("glass_smash", 0.5 + v * 0.5, { rate: 0.9 + Math.random() * 0.3 });
        this.shards(e.x, e.y, e.who ? 1.6 : 0.1, dx, dy, e.who ? 22 : 14, e.what === "bottle");
        if (e.who) { this.spray(e.x, e.y, 1.65, dx, dy, 14, 1.8); this.pools.push({ x: e.x + dx * 0.5, y: e.y + dy * 0.5, r: 0.05, max: 0.45, grow: 0.3 }); }
        break;
      }
      // Knife work (blades.ts). Each is quick: in, a held instant, the red, and on to the next man.
      case "knifed": {
        const who = s.actors[e.who]; if (!who) break;
        const v = near(e.x, e.y, 30), mine = e.by === pcId, now = performance.now();
        if (e.by && s.actors[e.by]) this.lunge.set(e.by, { dx: e.dx, dy: e.dy, at: now });
        if (mine) this.fp.punchAt = now;
        this.flashAt.set(e.who, now);
        if (e.part === "gut") {
          a.play("stab", 0.5 + v * 0.5, { rate: 1.15 }); if (!this.mute(who)) a.play("gasp", 0.7, { minGap: 1.5, rate: 0.85 + Math.random() * 0.3 });
          this.spray(who.x, who.y, 0.95, e.dx, e.dy, 14, 1.3); this.spray(who.x, who.y, 0.95, -e.dx, -e.dy, 6, 0.8);
          if (mine) { this.hitStopUntil = Math.max(this.hitStopUntil, now + 80); this.kick = { x: e.dx * 5, y: e.dy * 5 }; this.trauma = Math.min(1, this.trauma + 0.3); this.buzz([15, 15, 40]); this.bark("knife", 1.2); }
          // And out it all comes.
          this.gutSpill(who); a.play("flesh_rip", 0.7 * (0.5 + v * 0.5), { rate: 0.8 });
          setTimeout(() => a.play("splat", 0.5 * (0.5 + v * 0.5), { rate: 0.7 }), 900);
          // Grozz's own: the world slows and the camera goes in for it.
          if (mine) { this.slowUntil = Math.max(this.slowUntil, now + 1100); this.fightZoomUntil = now + 2600; }
          // He leaks where he stands until it is over.
          for (let i = 1; i <= 8; i++) setTimeout(() => { const w2 = this.s.actors[e.who]; if (w2 && !w2.splat) { this.spray(w2.x, w2.y, 0.9, Math.random() - 0.5, Math.random() - 0.5, 3, 0.5); if (i % 3 === 0) this.pools.push({ x: w2.x, y: w2.y + 0.1, r: 0.05, max: 0.35, grow: 0.25 }); } }, i * 600);
        } else if (e.part === "throat") {
          // Across, and it comes out in beats, a long way, the way the blade went.
          a.play("flesh_rip", 0.8, { rate: 1.5 }); a.play("gore_spurt", 0.9);
          const px = -e.dy, py = e.dx;
          for (let i = 0; i < 6; i++) setTimeout(() => { const w2 = this.s.actors[e.who]; if (!w2) return; const k = 1 - i * 0.13; this.spray(w2.x, w2.y, 1.45 - i * 0.12, px * 0.8 + e.dx * 0.5, py * 0.8 + e.dy * 0.5, Math.round(26 * k), 2.6 * k); if (i > 0 && i < 4) a.play("gore_spurt", 0.5 * k, { rate: 1.2 }); }, i * 230);
          this.pools.push({ x: who.x + px * 0.6, y: who.y + py * 0.6, r: 0.1, max: 1.6, grow: 0.9 });
          if (mine) { this.hitStopUntil = Math.max(this.hitStopUntil, now + 120); this.slowUntil = now + 550; this.kick = { x: px * 7, y: py * 7 }; this.trauma = Math.min(1, this.trauma + 0.45); this.buzz([20, 20, 20, 20, 70]); setTimeout(() => this.bark("knife", 1, true), 300); }
        } else if (e.part === "skull") {
          // Down through the top: a crack, everything stops, and it goes straight up.
          a.play("stomp_crunch", 1, { rate: 1.6 }); a.play("head_splat", 0.7, { rate: 1.3 });
          for (let i = 0; i < 5; i++) { const an = (i / 5) * Math.PI * 2; this.spray(who.x, who.y, who.downUntil > s.tick ? 0.3 : 1.75, Math.cos(an) * 0.4, Math.sin(an) * 0.4, 9, 1.5); }
          this.gibs(who.x, who.y, 3);
          this.cameras.main.shake(220, 0.012);
          if (mine) { this.hitStopUntil = Math.max(this.hitStopUntil, now + 150); this.trauma = Math.min(1, this.trauma + 0.5); this.buzz([70, 20, 40]); setTimeout(() => this.bark("knife", 1, true), 250); }
        } else {
          // Thrown, and in to the handle.
          a.play("stab", 0.6 + v * 0.4, { rate: 0.85 }); if (!this.mute(who) && !this.scream(who.x, who.y, 0.6)) a.play("gasp", 0.4 + near(who.x, who.y) * 0.4, { minGap: 1.5, rate: 0.85 + Math.random() * 0.3 });
          this.spray(who.x, who.y, 1.3, e.dx, e.dy, 22, 2);
          if (mine) { this.slowUntil = now + 400; this.buzz([30, 20, 60]); }
        }
        break;
      }
      case "bled_out": {
        const who = s.actors[e.who]; if (!who) break;
        a.play("bodyfall", 0.5 + near(e.x, e.y, 30) * 0.5);
        this.pools.push({ x: who.x, y: who.y + 0.1, r: 0.2, max: 1.7, grow: 0.6 });
        break;
      }
      case "struck": {
        // Whoever you're trading blows with is who the hit button sticks to.
        if (e.by === pcId) this.fight = { id: e.who, until: performance.now() + 5000 };
        else if (e.who === pcId && s.actors[e.by]) this.fight = { id: e.by, until: performance.now() + 5000 };
        this.hands.struck(e.by === pcId, e.who === pcId);
        // A blow: the swing, the smack, the crowd's gasp; then the world holds still for a beat,
        // the camera jolts, the victim flashes white and flies back spraying blood.
        const by = s.actors[e.by], who = s.actors[e.who];
        if (!by || !who) break;
        if (e.by === pcId) { this.fp.punchAt = performance.now(); if (e.horse) this.bark("horse", 0.5); else this.bark("strike", 0.6); }
        if (e.horse) { a.play("trample", 0.4 + near(who.x, who.y, 35) * 0.6, { minGap: 0.1 }); this.impact(e.by, e.who, e.dx, e.dy, 1.2, near(who.x, who.y, 35)); break; }
        const v = near(who.x, who.y, 35);
        a.play("whoosh", 0.25 + v * 0.5, { minGap: 0.05, rate: 0.9 + Math.random() * 0.25 });
        a.play(e.weapon ? "weaponhit" : (["hit1", "hit2", "hit3"] as const)[Math.floor(Math.random() * 3)], 0.35 + v * 0.65, { minGap: 0.05, rate: 0.9 + Math.random() * 0.2 });
        if (e.heavy) { a.play("haymaker", 0.4 + v * 0.6); this.trauma = Math.min(1, this.trauma + 0.35); this.hitStopUntil = Math.max(this.hitStopUntil, performance.now() + 110); }
        if (v > 0.3 && !this.mute(who)) a.play("gasp", 0.3 + v * 0.4, { minGap: 5 });
        this.impact(e.by, e.who, e.dx, e.dy, e.weapon ? 1.4 : 1, v);
        // His own weapon: it lands like a weapon. The world stops a beat longer, the picture lurches, a deep crack
        // under the smack, and the phone kicks in his hand.
        if (e.by === pcId && e.weapon) {
          const now = performance.now();
          this.hitStopUntil = Math.max(this.hitStopUntil, now + 150); this.trauma = Math.min(1, this.trauma + 0.3);
          this.kick = { x: e.dx * 9, y: e.dy * 9 }; this.buzz([25, 15, 45]);
          a.play("weaponhit", 0.8, { minGap: 0.05, rate: 0.62 }); a.play("haymaker", 0.55, { rate: 0.8 });
          this.spray(who.x, who.y, 1.6, e.dx, e.dy, 14, 1.4);
        }
        break;
      }
      case "smoke": a.play("flare", 0.4 + near(e.x, e.y, 40) * 0.6); break;
      case "dog_bite": { this.dogBite(e); break; }
      case "dog_hunt": { a.play("dog_savage", 0.6, { rate: 1.1 }); break; }
      case "dog_loose": a.play("pit_bark", 1, { minGap: 0.3 }); break;
      case "bus_hit": { a.play("bodyfall", 0.9); { const who = s.actors[e.who], bv = s.stadium!.vehicles.bus; if (who && bv) { this.spray(who.x, who.y, 1, Math.cos(bv.facing), Math.sin(bv.facing), e.hard ? 40 : 18, 1.8); if (e.hard) this.pools.push({ x: who.x, y: who.y, r: 0.1, max: 1.1, grow: 0.5 }); this.trauma = Math.min(1, this.trauma + 0.5); } } a.play("horn", 0.6, { minGap: 1 }); const v = s.stadium!.vehicles.bus; if (v && v.drivenBy === pcId) { this.d3.hit(s, e.who, e.hard, v.facing, v.speed, !!e.dodger); this.hitStopUntil = performance.now() + (e.hard ? 120 : 70); } break; }
      case "dive": if (s.stadium!.vehicles.bus?.drivenBy === pcId) this.d3.dodge(s); break;
      case "bus_wall": a.play("punch", 1, { rate: 0.6 }); this.d3.wall(s, false); break;
      case "breach": a.play("wall_crash", 0.5 + near(e.x, e.y, 80) * 0.5); this.d3.wall(s, true); break;
      case "fire_alarm": a.play("fire_alarm", 0.3 + near(e.x, e.y, 50) * 0.4, { minGap: 12 }); break;
      case "gunshot": if (!(e.sniper && e.by === pcId)) a.play("gunshot", 0.5 + near(e.x, e.y, 60) * 0.5, { minGap: 0.15 }); this.flash = { x: e.x, y: e.y, until: s.tick + 5 }; if (e.sniper && e.by === pcId) this.tick("rifle"); break;
      case "killed": {
        if (e.fall) { this.bark("fall", 1, true); setTimeout(() => { a.play("splat", 1); a.play("bodyfall", 1); }, 1300); this.trauma = 1; }
        else if (!e.stamp) a.play("stab", 0.9);
        const who = s.actors[e.who], by = e.by ? s.actors[e.by] : null;
        // His last noise (owner, 3 Dec: "scream etc when you kill them"): a scream, a plea, or his mum; a woman's own.
        if (who && !e.fall) {
          const v = near(e.x ?? who.x, e.y ?? who.y, 30), k = "abcd"[Math.abs(hash(e.who)) % 4], woman = this.spriteFor(who).base === "woman";
          if (v > 0.05) a.play(`v_die_${k}${woman ? "_f" : ""}` as Clip, 0.35 + v * 0.65, { minGap: 0.4 });
        }
        // (A stamp's killing is the stamp's: the boot is still going up. Its own burst, pool and stop come as it lands;
        // this one put the pool under his head and a punch in Grozz's arm before the boot moved. Critic, 4 Dec.)
        if (who && !e.stamp) {
          const dx = by ? who.x - by.x : 0, dy = by ? who.y - by.y : 1, l = Math.hypot(dx, dy) || 1;
          this.impact(e.by ?? e.who, e.who, dx / l, dy / l, 2.2, near(e.x, e.y, 35));
          this.pools.push({ x: who.x, y: who.y + 0.1, r: 0.1, max: 1.3, grow: 0.5 });
        }
        break;
      }
      case "heat": {
        // Spotted: a sting. Shaken them off: a breath out.
        if (e.mode === 4 && (e.was ?? 0) < 3) { a.play("alert_sting", 0.7, { minGap: 15 }); }
        if (e.mode === 2 && e.was === 3) a.play("heat_clear", 0.8);
        break;
      }
      case "bike_on": if (e.who === pcId) { a.play("tap", 1); this.hint("On your bike. Get off with the button, or you'll come off if anyone grabs you."); } break;
      case "bike_off": if (e.thrown) a.play("bodyfall", 0.8); a.play("weaponhit", 0.4, { rate: 0.8 }); break;
      case "evaded": this.hint("Lost them. Keep your head down for a bit: they've got your description."); break;
      case "evasion": setTimeout(() => { if (!this.s.stadium!.custody && !this.finale.on && !this.pc?.heldBy) this.hint("Out of sight. Stay hidden till the countdown runs out and they'll give up."); }, 500); break;
      case "car_kicked": a.play("car_kick", 0.4 + near(e.x, e.y, 30) * 0.6); if (e.alarm) a.play("car_alarm", 0.25 + near(e.x, e.y, 40) * 0.4, { minGap: 12 }); else a.play("horn", 0.4 + near(e.x, e.y, 30) * 0.5, { minGap: 1 }); break;
      case "carjacked": a.play("car_door", 0.9); if (e.by === pcId) this.hint("Nicked it. Steer with the stick, push harder to go faster, pull back to brake. Get out when you're done."); break;
      case "car_in": case "car_out": a.play("car_door", 0.7); if (e.type === "car_out") this.audio.engineOn(false); break;
      case "car_crash": a.play("car_crash", e.hard ? 1 : 0.6, { minGap: 0.3 }); this.trauma = Math.min(1, this.trauma + (e.hard ? 0.6 : 0.3)); break;
      case "car_hit": { a.play("bodyfall", 0.9); a.play("punch", 0.7, { rate: 0.6 }); const who = s.actors[e.who]; if (who) { this.spray(who.x, who.y, 1, Math.random() - 0.5, Math.random() - 0.5, e.hard ? 30 : 14, 1.6); this.trauma = Math.min(1, this.trauma + 0.35); } break; }
      case "line": if (e.by === pcId) {
        a.play("sniff", 1); this.cameras.main.shake(220, 0.006);
        const fx = $("cokeFx"); fx.classList.remove("rush"); void fx.offsetWidth; fx.classList.add("rush"); setTimeout(() => fx.classList.remove("rush"), 750);
        this.pcLine = { text: pick2(["Ohhhh. YES.", "Right. Who's first?", "COME ON THEN!", "I can hear colours."]), until: performance.now() + 2600 };
        if (e.left <= 0) setTimeout(() => this.hint("That's the bag done."), 1400);
      } break;
      case "shrugged_off": a.play("haymaker", 0.9); this.cameras.main.shake(160, 0.006); break;
      case "comedown": if (e.by === pcId) this.pcLine = { text: pick2(["Oh no. Oh, I feel awful.", "Why is everyone so loud.", "Need another. Need another."]), until: performance.now() + 2800 }; break;
      case "beat": {
        // The mischief director's offer: whoever and whatever it's about gets the warm rim for a while.
        this.beatRel = { ids: [e.who, ...(e.item ? [`item-${e.item}`] : [])], until: performance.now() + 20000 };

        break;
      }
      // The knife, handed over (owner, 4 Dec: "it should actually show you handing him the knife"): Grozz turns to him,
      // the world holds its breath for half a second, and the blade goes from his hand to the footballer's.
      case "special_sent": {
        // Down England's pipe: a clank all the way, and the line says where it went.
        a.play("whoosh", 0.5, { rate: 0.6 }); this.buzz(20);
        const to = s.actors[e.to];
        const nm = (ITEM_DEFS[e.def]?.name ?? "weapon").toLowerCase();
        this.hint(`Down the pipe it goes. ${to ? personName(to) : "One of England's"} has ${/^[aeiou]/.test(nm) ? "an" : "a"} ${nm} now.`, 4500, true);
        break;
      }
      case "special_armed": {
        const by = s.actors[e.by], to = s.actors[e.to];
        if (!by || !to) break;
        by.facing = Math.atan2(to.y - by.y, to.x - by.x); to.facing = by.facing + Math.PI;
        this.slowUntil = Math.max(this.slowUntil, performance.now() + 700);
        this.handovers.push({ from: e.by, to: e.to, def: s.items[e.item]?.def ?? "knife", at: performance.now(), obj: null });
        a.play("whoosh", 0.45, { rate: 0.8 });
        break;
      }
      case "keg_slip": a.play("keg_slip", 1); this.cameras.main.shake(160, 0.0025); break;
      case "keg_rolled": a.play("keg_roll", 0.9); break;
      case "spotted": {
        // "Oi! YOU!": a beat of slow motion to deal with him before he gets his radio out. Shorter each time.
        const now = performance.now(), g = s.actors[e.by];
        if (!g || now < this.reflexReadyAt) break;
        const dur = Math.max(450, 1300 - this.reflexUses * 220);
        this.reflexUses++; this.reflexReadyAt = now + 9000; this.reflexUntil = now + dur;
        this.fight = { id: g.id, until: now + 4000 };
        a.play("alert_sting", 0.7, { minGap: 15 });
        this.popup(g.x, g.y, "!", "#ff3b3b");
        if (this.reflexUses <= 2) this.hint(`${personName(g)} saw that. Flatten him before he gets on the radio, or leg it.`);
        break;
      }
      case "radio_stopped": if (s.actors[e.by]) this.popup(s.actors[e.by].x, s.actors[e.by].y, "NO BACKUP", "#7dffa8"); break;
      case "lunged":
        if (e.who === pcId) a.play("whoosh", e.dist > LUNGE ? 0.9 : 0.5, { rate: e.dist > LUNGE ? 0.8 : 1.2, minGap: 0.1 });
        // The long bound of the rampage: a streak along the ground from where he was to where he is.
        if (e.who === pcId && e.dist > LUNGE - 0.5) {
          const pc0 = s.actors[pcId], P = this.P, bx = pc0.x - Math.cos(pc0.facing) * e.dist, by0 = pc0.y - Math.sin(pc0.facing) * e.dist;
          const g = this.add.graphics().setDepth(1e6 - 2);
          for (const [wd, col, al] of [[9, 0xff2a3a, 0.35], [4, 0xffffff, 0.8]] as const) g.lineStyle(wd * (P.S / 32), col, al).lineBetween(P.sx(bx, by0), P.sy(bx, by0) - P.S * 0.9, P.sx(pc0.x, pc0.y), P.sy(pc0.x, pc0.y) - P.S * 0.9);
          this.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
        }
        break;
      // The tally of the rampage, over the last one to go.
      case "rampage": this.popup(e.x, e.y, e.n >= 2 ? `×${e.n}` : "HEAD OFF", "#ff2a3a"); break;
      case "lech": if (e.by === pcId) this.bark("lech", 1, true); break;
      case "slapped": { a.play("punch", 0.6, { rate: 1.6 }); const who = s.actors[e.who]; if (who) { this.flashAt.set(e.who, performance.now()); this.trauma = Math.min(1, this.trauma + 0.2); } break; }
      case "radioed": a.play("radio_squelch", 0.25 + near(e.x, e.y, 40) * 0.35, { minGap: 10 }); break;
      case "headsplat": { this.stamp(e); break; }
      // Worse things (maim.ts). Each lands like a blow: a crack, a jolt, a held instant, and on with the fight.
      case "snapped": {
        const who = s.actors[e.who]; if (!who) break;
        a.play("stomp_crunch", 1, { rate: e.part === "arm" ? 1.5 : 1.15 }); if (!this.mute(who) && !this.scream(who.x, who.y, 0.65)) a.play("gasp", 0.4 + near(who.x, who.y) * 0.4, { minGap: 1.5, rate: 0.8 + Math.random() * 0.3 });
        this.spray(who.x, who.y, e.part === "arm" ? 1.2 : 0.4, Math.random() - 0.5, Math.random() - 0.5, 10, 1.1);
        this.cameras.main.shake(140, 0.008); this.buzz([25, 20, 45]); this.hitStopUntil = performance.now() + (e.by === pcId ? 140 : 90);
        // (Seen, not only heard: a white crack where the limb went, and bone out of it. The film had four arms and four
        // legs go with nothing on screen to say so.)
        { const an = who.facing + (e.part === "arm" ? Math.PI / 2 : Math.PI), r = e.part === "arm" ? 0.35 : 0.45; this.cracks.push({ x: who.x + Math.cos(an) * r, y: who.y + Math.sin(an) * r, z: e.part === "arm" ? 0.9 : 0.3, at: performance.now(), big: false }); }
        this.flashAt.set(e.who, performance.now());
        if (e.by === pcId) { this.trauma = Math.min(1, this.trauma + 0.25); this.bark("snap", 1.3); this.slowUntil = Math.max(this.slowUntil, performance.now() + 240); this.hands.holdOff(520); }
        break;
      }
      case "radio_call": {
        a.play("radio_squelch", 0.9);
        if (e.by === pcId) setTimeout(() => this.bark(e.dead ? "radio_kill" : "radio_ko", 1, true), 250);
        setTimeout(() => { a.play("radio_squelch", 0.8); setTimeout(() => a.play("stw_copy", 0.9), 300); }, 5200);
        break;
      }
      case "flayed": if (e.by === pcId && e.secs > 2.5) { this.flayScene(e); break; }
      // falls through
      case "mauled": {
        // He lets go: one last wrench, and what came away with it.
        const who = s.actors[e.who], seen = !!who && this.huntCut?.who === who.id && performance.now() < this.huntCut.until + 600, k = who ? (seen ? 1 : near(who.x, who.y, 30)) : 0;
        if (who && k > 0 && e.hunt) {
          // The end of a hunt: he opens him up. Everything, everywhere, and the dog's still at it.
          for (let i = 0; i < 9; i++) { const an = Math.random() * Math.PI * 2; this.spray(who.x, who.y, 0.6, Math.cos(an), Math.sin(an), 18, 2.4); }
          [200, 450, 700].forEach((ms) => setTimeout(guarded("maul", () => { const w2 = this.s.actors[who.id]; if (!w2) return; this.gibs(w2.x, w2.y, 6); this.spray(w2.x, w2.y, 0.3, 0, -1, 14, 2); }), ms));
          this.gibs(who.x, who.y, 16);
          this.pools.push({ x: who.x, y: who.y + 0.1, r: 0.2, max: 2.4, grow: 0.7 });
          a.play("flesh_rip", 1, { rate: 0.7, minGap: 0.1 }); a.play("gore_spurt", 0.9); a.play("dog_savage", 0.9, { rate: 0.9 });
          this.trauma = Math.min(1, this.trauma + 0.6); this.hitStopUntil = performance.now() + 140; this.buzz([60, 30, 120]);
        } else if (who && k > 0) {
          for (let i = 0; i < 5; i++) { const an = Math.random() * Math.PI * 2; this.spray(who.x, who.y, 0.6, Math.cos(an), Math.sin(an), 12, 1.8); }
          this.gibs(who.x, who.y, 9);
          this.pools.push({ x: who.x, y: who.y + 0.1, r: 0.15, max: 1.6, grow: 0.6 });
          a.play("flesh_rip", 0.5 + k * 0.5, { rate: 0.8, minGap: 0.1 }); a.play("gore_spurt", 0.4 + k * 0.4);
          if (k > 0.4) { this.trauma = Math.min(1, this.trauma + 0.5); this.hitStopUntil = performance.now() + 90; this.buzz([40, 30, 90]); }
        }
        break;
      }
      case "body_found": this.scream(e.x, e.y, 0.8, 40); break;
      // Somebody saw something terrible: that's when you hear a scream (not when nobody's about).
      case "incident": if (e.seen > 0 && e.severity >= 3) { const by = s.actors[e.by]; if (by) this.scream(by.x, by.y, 0.8, 30); } break;
      case "armed_challenge": { const o = s.actors[e.by]; if (o) a.play("armed_police", 0.4 + near(o.x, o.y, 35) * 0.6, { minGap: 3 }); break; }
      case "disarmed": a.play("stw_knife", 1); break;
      case "glory_hole": this.hole.event(e.what); break;
      case "knockout": {
        const who = s.actors[e.who];
        // (Not in a fight: his line says it, and KO! was printed across his bubble while the man was still on his feet.
        // Critic, 4 Dec.)
        if (who && !this.ultraWas && !this.hands.fighting) this.popup(who.x, who.y, e.quiet ? "TAKEDOWN" : "KO!", e.quiet ? "#f2c94c" : "#ff4d5e");
        if (who && e.quiet) a.play("bodyfall", 0.6, { minGap: 0.1 });
        if (e.quiet && e.by) this.choking.set(e.by, performance.now() + 750);
        if (e.by === pcId && e.who !== pcId) {
          // The fourth man down inside twenty seconds, and every third after: he says what a good time he is having.
          const nowK = performance.now(); this.koTimes = this.koTimes.filter((t) => nowK - t < 20000); this.koTimes.push(nowK);
          const n = this.koTimes.length;
          this.bark(e.quiet ? "takedown" : n >= 4 && (n - 4) % 3 === 0 ? "gloat" : "ko", 1, true);
        }
        if (e.who === pcId) this.say(`You're out cold. You come round${e.lost ? ` £${e.lost} lighter` : ""}.`, "", true);
        break;
      }
      case "looted": {
        const who = s.actors[e.who]; if (who && e.money) { this.popup(who.x, who.y, `+£${e.money}`, "#f2c94c"); a.play("kaching", 0.7); } if (e.by === pcId) this.bark("loot", 0.7);
        // Say what he got, in one line (it used to be a sheet to read, or nothing at all).
        if (e.by === pcId && e.what === "all") {
          const names = ((e.got ?? []) as string[]).map((d) => (ITEM_DEFS[d]?.name ?? d).toLowerCase()), bits = [e.money ? `£${e.money}` : "", ...names.slice(0, 3), names.length > 3 ? `${names.length - 3} more` : ""].filter(Boolean);
          // (No room for some of it: what is left, beside what he is carrying, to swap. It used to be thrown at his feet.
          // The sheet says what he did get: a note over the top of it was two pieces of writing.)
          const took = bits.length ? `Took ${bits.join(", ")}.` : "";
          if ((e.left as string[] | undefined)?.length) setTimeout(() => { if (!this.sheetKind && !this.s.stadium!.ending) this.openLoot(e.who, took); }, 500);
          else this.hint(took || "Nothing on him.");
        }
        break;
      }
      case "unseated": a.play("whinny", 1); a.play("bodyfall", 0.9); this.popup(e.x, e.y, "UNSEATED!", "#ff4d5e"); break;
      case "mounted": a.play("whinny", 0.8); if (e.by === pcId) { this.startCine(1600, { zoomAdd: 0, caption: "Tally ho" }); setTimeout(() => this.bark("horse", 1, true), 500); } break;
      case "smashed": { a.play(e.what === "chair" ? "chair_smash" : "glass_smash", 1); this.popup(e.x, e.y, e.what === "chair" ? "CHAIRED!" : "GLASSED!", "#ff4d5e"); this.trauma = Math.min(1, this.trauma + 0.3); break; }
      case "countered": this.popup(e.x, e.y, "COUNTER!", "#f2c94c"); break;
      // Into a raised guard: the thud, the word, and once, what to do about it.
      case "blocked":
        if (e.who !== s.stadium!.pc) break;
        this.popup(e.x, e.y, "BLOCKED", "#f2c94c"); a.play("punch", 0.5, { rate: 0.7 }); a.play("whoosh", 0.4, { rate: 1.3 }); this.cameras.main.shake(90, 0.003);
        if (!this.toldGuard) { this.toldGuard = true; this.hint("Guard up. Wait for his swing, then hit him. Or hold for a haymaker.", 3400, true); }
        break;
      case "detector_wait": if (e.by === pcId) this.startCine(1400, { zoomAdd: 1, caption: "The penis detector" }); break;
      case "detector": {
        const p = s.actors[e.by];
        if (e.result === "caught") { a.play("detector_alarm", 1); if (p) this.popup(p.x, p.y, "MATCH FOUND", "#ff4d5e"); this.trauma = Math.min(1, this.trauma + 0.4); }
        else { a.play("detector_ok", 1); if (p) this.popup(p.x, p.y, e.result === "dog" ? "CLEARED (CANINE)" : "CLEARED", "#4ade80"); }
        if (p) setTimeout(() => this.popup(p.x, p.y + 0.4, "[CENSORED]", "#111111"), 250);
        break;
      }
      case "horse_jump": a.play("whinny", 0.4, { minGap: 2 }); break;
      case "roof":
        if (e.by === pcId && e.up) {
          a.play("ladder", 1); this.tick("roof");
          this.startCine(1800, { zoomAdd: 0, caption: e.name ?? "The roof" });
          if (!this.roofHinted) { this.roofHinted = true; this.hint("Up here nobody can make out your face unless they're close, and you throw further. They'll wait at the bottom of the ladder, then come up after you. Drop off any edge to get away (it hurts)."); }
        } else if (e.by === pcId) a.play("ladder", 0.7);
        else if (e.up && s.actors[e.by]?.npc) this.hint(`${personName(s.actors[e.by])} is coming up the ladder.`);
        break;
      case "dropped": if (e.by === pcId) { a.play("bodyfall", 1); this.trauma = Math.min(1, this.trauma + 0.4); if (e.inside) this.hint("Over the edge and into the ground."); } break;
      case "stretcher_dropped": a.play("bodyfall", 0.3 + near(e.x, e.y, 40) * 0.7); this.pools.push({ x: e.x, y: e.y, r: 0.05, max: 0.45, grow: 0.3 }); break;
      case "window_smashed": a.play("glass_smash", 0.5 + near(e.x, e.y, 40) * 0.5); this.tick("window"); if (e.by === pcId) this.hint("Smashed. Climb through before the stewards come and look."); break;
      case "climbed_window": if (e.by === pcId && e.inside) this.hint("In through the window."); break;
      case "stench": a.play("fart", 0.4 + near(e.x, e.y, 40) * 0.6, { minGap: 0.3 }); if (e.by === pcId) this.tick("stench"); break;
      case "chute_open": if (e.by === pcId) { a.play("chute", 1); this.bark("chute", 1, true); this.startCine(2000, { zoomAdd: 0, slow: 700, caption: "Geronimo" }); } break;
      case "chute_land": { a.play("goal_roar", 0.8); a.play("bodyfall", 0.7); this.popup(e.x, e.y, "TOUCHDOWN", "#f2c94c"); this.trauma = Math.min(1, this.trauma + 0.4); break; }
      case "lead": this.idea(`lead:${e.id}`, e.title, "Heard"); break;
      case "hamper_ride": if (e.by === pcId) { const f = $("fade"); f.classList.add("on"); setTimeout(() => f.classList.remove("on"), 700); this.startCine(1500, { zoomAdd: 1, caption: "Wheeled into the kit room" }); } break;
      case "crawled": case "roof_run": case "stretchered": {
        if ((e.by ?? e.who) !== pcId) break;
        // The long way round: a fade to black, the sound of it, and a caption.
        const f = $("fade"); f.classList.add("on"); setTimeout(() => f.classList.remove("on"), 700);
        if (e.type === "crawled") { a.play("drain", 1); this.startCine(1600, { zoomAdd: 1, caption: e.to === "grate" ? "Up through the shower drain" : "Back down the drain" }); }
        if (e.type === "crawled" && e.by === pcId) this.startDrain();
        else if (e.type === "roof_run") { a.play("ladder", 1); this.startCine(1600, { zoomAdd: 1, caption: "Over the roof and down the tunnel ladder" }); }
        else { a.play("groan", 1); this.startCine(1800, { zoomAdd: 1, caption: "Stretchered to the medical room" }); }
        break;
      }
      case "hid_body": a.play(e.where?.startsWith("bin") ? "zip_bin" : "bag", 1); this.say(e.where?.startsWith("bin") ? "Into the bin he goes." : "Out of sight.", "", false); break;
      case "car_horn": { const v = near(e.x, e.y, 40); if (v > 0.3) a.play("horn", (0.15 + v * 0.4) * (e.long ? 1 : 0.6), { minGap: 14, rate: e.long ? 0.9 : 1.15 }); break; }
      case "armed_called": case "armed_deployed": a.play("siren", 0.6, { minGap: 8 }); break;
      case "dog_sicced": a.play("pit_bark", 1, { minGap: 0.3 }); break;
      case "dog_noise": {
        this.dogNoiseAt = s.tick;
        const v = near(e.x, e.y, 30);
        if (v > 0.25) a.play(e.kind === "gnash" ? "pit_gnash" : e.kind === "bark" ? "pit_bark" : "pit_growl", 0.06 + v * 0.2, { minGap: 8 }); // (quieter, and never one on top of another)
        break;
      }
      case "bus_crash": a.play("punch", 1, { rate: 0.5 }); a.play("horn", 0.7, { rate: 0.8 }); break;
      case "bus_sanction": a.play(e.reversed ? "boo" : "goal_roar", 0.8, { minGap: 2 }); break;
      case "say": {
        const by = s.actors[e.by];
        if (!by || e.by === pcId) break;
        const v = near(by.x, by.y, 14);
        if (v <= 0) break;
        const VOICE: Record<string, Clip> = {
          "Oi! You!": "stw_oi", "Right. Out you go.": "stw_out", "You can't be in here, pal. Come on.": "stw_pal",
          "Right. Penis detector, sir. Pop it in the slot, please.": "stw_slot", "That's him! That's the fat bald fella! It's a match!": "stw_knob",
          "Bit small. Bit hairy. Go on, then.": "stw_odd", "Jesus Christ. Go on through, sir. Go on.": "stw_bar",
          "Okay. We'll help cover this up for you. Off you go, mate.": "stw_cover", "Christ. Right. We never saw nothing. We'll help cover this up for you.": "stw_cover_dead",
          "You're coming with me.": "stw_coming", "Stop wriggling!": "stw_wriggle", "Staff only, mate.": "stw_staff",
        };
        // Stewards' lines come in two voices (which one depends on the steward), and only one person talks at once.
        if (STW_VOICE[e.text]) this.speak(`${STW_VOICE[e.text]}_${Math.abs(hash(e.by ?? "")) % 2 ? "a" : "b"}`, 0.35 + v * 0.65);
        else if (VOICE[e.text]) this.speak(VOICE[e.text], 0.35 + v * 0.65);
        else if (VOICES[e.text] && v > 0.05) {
          const who = s.actors[e.by], woman = who && this.spriteFor(who).base === "woman";
          this.speak(`${VOICES[e.text]}${woman ? "_f" : ""}`, 0.25 + v * 0.75, { rate: 0.95 + (Math.abs(hash(e.by ?? "")) % 10) / 100 });
        }
        if (e.text === "Get out the road!") a.play("horn", 0.2 + v * 0.4, { minGap: 14 });
        break;
      }
    }
  }

  nextChant = 8000;
  nextPub = 0;
  /** The crowd bed follows you: loud in the stands, a rumble outside, a murmur in the pub. */
  updateCrowd() {
    const pc = this.pc;
    if (!pc) return;
    const ar = areaAt(pc.x, pc.y), m = this.s.match!;
    let level: number, bright: number;
    if (ar.seats || ar.pitch) { level = 1; bright = 1; }
    else if (!ar.outside) { level = 0.6; bright = 0.3; }
    else if (ar.id === "pub") { level = 0.25; bright = 0.05; }
    else { level = pc.y < 62 ? 0.4 : 0.22; bright = pc.y < 62 ? 0.1 : 0.04; }
    if (m.phase === "pre") level *= 0.75;
    // Now and then the ground sings; the pub has its own din.
    const now = performance.now();
    if (now > this.nextChant && (m.phase === "live" || m.phase === "restart" || m.phase === "pre")) {
      this.nextChant = now + 22000 + Math.random() * 20000;
      this.audio.play(Math.random() < 0.6 ? "chant_eng" : "chant_clap", 0.15 + level * 0.55, { muffle: ar.seats || ar.pitch ? 0 : !ar.outside ? 0.4 : 0.75, minGap: 10 });
    }
    if (ar.id === "pub" && now > this.nextPub) { this.nextPub = now + 14500; this.audio.play("pub_bed", 0.55, { minGap: 10 }); }
    if (m.phase === "break" || m.phase === "finished") level *= 0.6;
    this.audio.setCrowd(level, bright);
  }

  // ---------- Static drawing ----------
  drawStatic() {
    const P = this.P;
    let g = this.staticG;
    g.clear();
    if (this.stage) {
      // The ground, the walls and the buildings are the 3D world's; only the crowd is made here.
      for (const t of this.groundTiles) t.destroy();
      this.groundTiles = [];
      for (const t of this.labels) t.destroy();
      this.labels = [];
      this.detailG.clear(); this.pitchG.clear();
      if (this.stageVenue !== VENUE.id) this.build3D();
      this.drawCrowd();
      return;
    }
    for (const a of AREAS) {
      if (a.id === "pitch") continue;
      g.fillStyle(a.floor, 1).fillRect(...P.rect(a.x, a.y, a.w, a.h));
    }
    // PixelLab floor tiles at 1:1: paving, tarmac, concrete, grass, pub carpet, lino, quarry tiles.
    for (const t of this.groundTiles) t.destroy();
    this.groundTiles = [];
    setQuietFloors(this.quiet);
    const FLOOR_OF: Record<string, string> = {
      street: "slabs", plaza: "slabs", road: "asphalt", eastroad: "asphalt", carpark: "tarmac", hotel_court: "slabs", ticket_office: "slabs", merch: "slabs",
      pub_yard: "herringbone", verge: "grass", concourse_s: "concourse", concourse_w: "concourse", concourse_e: "concourse", corner_sw: "concourse", corner_se: "concourse",
      corner_nw: "concourse", corner_ne: "concourse", loading: "gravel", staffway: "lino", players: "lino", tunnel: "lino", security: "office", ref_room: "lino",
      dress_home: "rubber", dress_away: "rubber", kitchen: "quarry", bar_s: "boards", toilet_s: "whitetile", cubicle_s: "whitetile", pub: "boards", pub_toilet: "whitetile",
      pub_cubicle: "whitetile", alley: "tarmac", kitroom: "rubber", medical: "whitetile", backcorr: "lino", cabin: "office", hotel: "office", charity: "boards", surplus: "lino", bookies: "office",
    };
    if (VENUE.features.fanZone) { FLOOR_OF.pub = "grass"; FLOOR_OF.pub_toilet = "slabs"; FLOOR_OF.pub_cubicle = "slabs"; }
    // Beyond the edge of the map: more pavement, and a palisade fence round it all.
    if (this.useSprites && P.standing) {
      const fk = ensureFloor(this, "asphalt");
      const [bx, by, bw, bh] = P.rect(BOUNDS.x - 40, BOUNDS.y - 30, BOUNDS.w + 80, BOUNDS.h + 60);
      if (fk) this.groundTiles.push(this.add.tileSprite(Math.round(bx), Math.round(by), Math.round(bw), Math.round(bh), fk).setOrigin(0).setDepth(0.1).setTilePosition(Math.round(bx), Math.round(by)).setTint(0xb0b0b0));
      const fence = (x: number, y: number, w: number, dep: number) => {
        const sx = Math.round(P.sx(x, 0)), sy = Math.round(P.sy(0, y)), fw = Math.round(w * P.S);
        this.groundTiles.push(this.add.tileSprite(sx, sy - 58, fw, 58, "mat-palisade").setOrigin(0).setDepth(dep).setTilePosition(0, 0));
      };
      // The railway embankment behind the alley fence: rough grass under the trees.
      const gk = ensureFloor(this, "grass");
      if (gk) {
        const ex = VENUE.id === "sf" ? 70.5 : BOUNDS.x - 40, [gx, gy, gw, gh] = P.rect(ex, BOUNDS.y - 30, 61.5, 84 - (BOUNDS.y - 30));
        this.groundTiles.push(this.add.tileSprite(Math.round(gx), Math.round(gy), Math.round(gw), Math.round(gh), gk).setOrigin(0).setDepth(0.3).setTilePosition(Math.round(gx), Math.round(gy)).setTint(0xa8b49c));
      }
      fence(BOUNDS.x, BOUNDS.y, BOUNDS.w, 0.5);
      fence(BOUNDS.x, BOUNDS.y + BOUNDS.h + 0.3, BOUNDS.w, 9e6);
      for (const x of [BOUNDS.x - 0.15, BOUNDS.x + BOUNDS.w]) {
        const g2 = this.add.graphics().setDepth(0.5);
        g2.fillStyle(0x25472e, 1).fillRect(Math.round(P.sx(x, 0)), Math.round(P.sy(0, BOUNDS.y)) - 58, 5, Math.round(BOUNDS.h * P.S) + 58);
        this.groundTiles.push(g2 as unknown as Phaser.GameObjects.TileSprite);
      }
    }
    if (this.useSprites) for (const a of AREAS) {
      const [rx, ry, rw, rh] = P.rect(a.x, a.y, a.w, a.h);
      let key: string | null = null;
      if (a.seats && P.standing) key = `mat-seats_${a.h > a.w ? "v" : "h"}${a.id === "stand_e" ? "_red" : ""}`;
      else if (FLOOR_OF[a.id]) key = ensureFloor(this, FLOOR_OF[a.id]);
      if (!key) continue;
      const ts = this.add.tileSprite(Math.round(rx), Math.round(ry), Math.round(rw), Math.round(rh), key).setOrigin(0).setDepth(0.2);
      // Line the pattern up with the world grid, so neighbouring areas of the same floor join seamlessly.
      ts.setTilePosition(Math.round(rx), Math.round(ry));
      if (a.seats) ts.setTilePosition(a.h > a.w ? Math.round(rx - P.sx(a.x + 0.6, 0)) : 0, a.h > a.w ? 0 : Math.round(ry - P.sy(0, a.y + 0.6) + 6));
      if (FLOOR_OF[a.id] === "concourse") ts.setTint(0xb4b8bc);
      this.groundTiles.push(ts);
    }
    // Light pools at the ways in: a soft radial glow, added on top of the ground.
    if (!this.textures.exists("glow")) {
      const cv = document.createElement("canvas"); cv.width = cv.height = 128;
      const cx = cv.getContext("2d")!, gr = cx.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, "rgba(255,255,255,0.55)"); gr.addColorStop(0.45, "rgba(255,255,255,0.22)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128);
      this.textures.addCanvas("glow", cv);
    }
    for (const l of this.doorGlows()) {
      const im = this.add.image(Math.round(P.sx(l.x, l.y)), Math.round(P.sy(l.x, l.y)), "glow").setDepth(0.6).setTint(l.col).setBlendMode(Phaser.BlendModes.ADD);
      im.setDisplaySize(l.r * 2 * P.S, l.r * 1.3 * P.S);
      this.groundTiles.push(im as unknown as Phaser.GameObjects.TileSprite);
    }
    // Road markings.
    const detail = this.detailG; detail.clear();
    g = detail;
    // Concourse concrete: expansion joints every four metres, a yellow line along the stand wall.
    {
      const cg = this.detailG;
      for (const a of AREAS) {
        if (FLOOR_OF[a.id] !== "concourse") continue;
        cg.fillStyle(0x7c8084, 0.5);
        for (let x = Math.ceil(a.x / 4) * 4; x < a.x + a.w; x += 4) cg.fillRect(...P.rect(x, a.y, 0.06, a.h));
        for (let y = Math.ceil(a.y / 4) * 4; y < a.y + a.h; y += 4) cg.fillRect(...P.rect(a.x, y, a.w, 0.06));
      }
      cg.fillStyle(0xd9b92a, 0.85).fillRect(...P.rect(-56, 38.5, 112, 0.14));
    }
    g.fillStyle(0xd8d2b8, 0.7);
    for (let x = -88; x < 90; x += 6) g.fillRect(...P.rect(x, 87.9, 3, 0.25));
    for (let y = -46; y < 90; y += 6) g.fillRect(...P.rect(66.9, y, 0.25, 3));
    // Kerbs along the roads, and marked bays in the car park.
    const mx = (x: number) => (VENUE.id === "sf" ? -x : x);
    g.fillStyle(0xb9bdb6, 1);
    g.fillRect(...P.rect(-92, 83.8, 184, 0.25)).fillRect(...P.rect(-92, 92, 184, 0.25));
    g.fillRect(...P.rect(Math.min(mx(61.8), mx(62.05)), -50, 0.25, 134)).fillRect(...P.rect(Math.min(mx(71.8), mx(72.05)), -50, 0.25, 134));
    g.fillRect(...P.rect(-60, 59.9, 120, 0.2));
    this.streetDetail(g, mx);
    g.fillStyle(0xe8e4d4, 0.8);
    for (let x = 46; x <= 60; x += 2.6) { g.fillRect(...P.rect(Math.min(mx(x), mx(x + 0.15)), 73.5, 0.15, 4)); g.fillRect(...P.rect(Math.min(mx(x), mx(x + 0.15)), 78, 0.15, 4)); }
    // Seat rows.
    for (const a of AREAS.filter((x) => x.seats && !this.useSprites)) {
      const vertical = a.h > a.w;
      g.fillStyle(0x2c323e, 1);
      if (vertical) for (let x = a.x + 0.4; x < a.x + a.w; x += 1.1) g.fillRect(...P.rect(x, a.y, 0.35, a.h));
      else for (let y = a.y + 0.4; y < a.y + a.h; y += 1.1) g.fillRect(...P.rect(a.x, y, a.w, 0.35));
    }
    drawPitch(this.pitchG, P, false);
    // Area names, painted on the ground where useful.
    for (const t of this.labels) t.destroy();
    this.labels = [];
    this.drawWayfinding(g);
    const label = (text: string, x: number, y: number, size = 11) => {
      this.labels.push(this.add.text(P.sx(x, y), P.sy(x, y), text.toUpperCase(), { fontFamily: '"Barlow Condensed", "Arial Narrow", sans-serif', fontSize: `${size + 2}px`, fontStyle: "800", color: "#ffffff", letterSpacing: 1.5 } as Phaser.Types.GameObjects.Text.TextStyle)
        .setOrigin(0.5).setAlpha(0.55).setResolution(Math.ceil(DPR * 2)).setDepth(1));
    };
    const SIGNED = new Set(["STAFF ENTRANCE", "THE THREE LIONS", "TICKETS", "MERCHANDISE", "TURNSTILES", "STEWARDS", "SECOND HAND ROSE", "ARMY & NAVY", "BOOKMAKER", "CASH KINGS", "TEAM HOTEL", "FAN ZONE", "BIG SCREEN"]);
    for (const [t, x, y, size] of VENUE.labels) if (!this.useSprites || !SIGNED.has(t)) label(t, x, y, size ?? 11);
    // A fan zone has a big screen; a known face has posters at the turnstiles.
    if (VENUE.features.fanZone) {
      const pub = AREAS.find((a) => a.id === "pub")!;
      const sx = pub.x + pub.w / 2;
      g.fillStyle(0x111418, 1).fillRect(...P.rect(sx - 6, pub.y + 0.2, 12, 1.2));
      g.fillStyle(0x2f7d3b, 1).fillRect(...P.rect(sx - 5.6, pub.y + 0.35, 11.2, 0.9));
    }
    if (this.game2.campaign.notoriety >= 1) {
      for (const t of SPOTS.turnstiles) {
        g.fillStyle(0xf4f1ea, 1).fillRect(...P.rect(t.x - 2.6, 45.1, 1.2, 0.5));
        label("WANTED", t.x - 2, 46.9, 8);
      }
    }
    this.drawCrowd();
  }

  /** The street as a street: kerbs with a lit edge and a drop, double yellows, zebra crossings with
   *  Belisha beacons, drains, gum and fag ends on the slabs, shadow along every frontage, and a warm
   *  pool of light at every way in, so doors read from across the road. */
  streetDetail(g: Phaser.GameObjects.Graphics, mx: (x: number) => number) {
    const P = this.P;
    const R = (x: number, y: number, w: number, h: number) => { const x0 = Math.min(mx(x), mx(x + w)); return P.rect(x0, y, w, h); };
    // Kerbs: the pavement's lit edge, then the drop into the gutter.
    const kerbH = (x0: number, x1: number, y: number, down: 1 | -1) => {
      g.fillStyle(0xc9ccc4, 1).fillRect(...R(x0, down > 0 ? y - 0.16 : y, x1 - x0, 0.16));
      g.fillStyle(0x2a2c2e, 0.55).fillRect(...R(x0, down > 0 ? y : y - 0.12, x1 - x0, 0.12));
    };
    const kerbV = (x: number, y0: number, y1: number, down: 1 | -1) => {
      g.fillStyle(0xc9ccc4, 1).fillRect(...R(down > 0 ? x - 0.16 : x, y0, 0.16, y1 - y0));
      g.fillStyle(0x2a2c2e, 0.55).fillRect(...R(down > 0 ? x : x - 0.12, y0, 0.12, y1 - y0));
    };
    kerbH(-92, 92, 84, 1); kerbH(-92, 92, 92, -1);
    kerbV(62, -50, 84, 1); kerbV(72, -50, 84, -1);
    // Double yellow lines, broken at the crossings.
    const crossings = [-46, 2, 36];
    g.fillStyle(0xe0b52a, 0.85);
    for (const y of [84.3, 84.52, 91.38, 91.6]) {
      let x = -92;
      for (const cx of [...crossings, 200]) { const e = Math.min(92, cx - 2.6); if (e > x) g.fillRect(...R(x, y, e - x, 0.1)); x = cx + 2.6; }
    }
    for (const x of [62.3, 62.52, 71.38, 71.6]) g.fillStyle(0xe0b52a, 0.85).fillRect(...R(x, -48, 0.1, 130));
    // Zebra crossings, with a Belisha beacon each end.
    for (const cx of crossings) {
      for (let y = 84.75; y < 91.3; y += 0.9) g.fillStyle(0xeeeae0, 0.9).fillRect(...R(cx - 1.8, y, 3.6, 0.5));
      for (const y of [84.6, 91.4]) g.fillStyle(0xeeeae0, 0.7).fillRect(...R(cx - 2.2, y, 0.08, 0.05));
      for (const [bx, by] of [[cx - 2.4, 83.6], [cx + 2.4, 92.6]]) {
        g.fillStyle(0x000000, 0.25).fillEllipse(P.sx(mx(bx) + 0.15, by), P.sy(0, by), P.S * 0.5, P.S * 0.18);
        for (let k = 0; k < 6; k++) g.fillStyle(k % 2 ? 0x111111 : 0xeeeeee, 1).fillRect(P.sx(mx(bx), 0) - 1.5, P.sy(0, by) - (k + 1) * P.S * 0.32, 3, P.S * 0.32);
        g.fillStyle(0xf2a51a, 1).fillCircle(P.sx(mx(bx), 0), P.sy(0, by) - P.S * 2.05, P.S * 0.22);
        g.fillStyle(0xffe08a, 1).fillCircle(P.sx(mx(bx), 0) - 1, P.sy(0, by) - P.S * 2.1, P.S * 0.08);
      }
    }
    // Drains in the gutter every few metres.
    const drain = (x: number, y: number) => {
      g.fillStyle(0x1c1d1f, 1).fillRect(...R(x - 0.35, y, 0.7, 0.3));
      g.fillStyle(0x5a5d60, 1);
      for (let k = 0; k < 4; k++) g.fillRect(...R(x - 0.3 + k * 0.17, y + 0.04, 0.07, 0.22));
    };
    for (let x = -86; x < 90; x += 11) { if (crossings.every((c) => Math.abs(c - x) > 3)) { drain(x, 84.05); drain(x + 5, 91.6); } }
    // Gum, fag ends, cracks: deterministic, thick by the pub, the bookies and the turnstiles.
    let seed = 99;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const spots: [number, number, number, number, number][] = [[-60, 46, 120, 14, 380], [-62, 80.6, 154, 3.3, 260], [-92, 92.3, 184, 3.6, 160], [-48, 80.6, 8, 3, 90], [28, 72.6, 16, 2, 60]];
    for (const [x0, y0, w, h, n] of spots) for (let i = 0; i < n; i++) {
      const x = x0 + rnd() * w, y = y0 + rnd() * h, kind = rnd();
      if (kind < 0.55) g.fillStyle(rnd() < 0.5 ? 0xb8b8b2 : 0x9a9a94, 0.8).fillRect(Math.round(P.sx(mx(x), 0)), Math.round(P.sy(0, y)), 2, 2);
      else if (kind < 0.85) { g.fillStyle(0xe8e0cc, 0.9).fillRect(Math.round(P.sx(mx(x), 0)), Math.round(P.sy(0, y)), 3, 1); g.fillStyle(0xc87a3a, 0.9).fillRect(Math.round(P.sx(mx(x), 0)) + 3, Math.round(P.sy(0, y)), 1, 1); }
      else { g.lineStyle(1, 0x55585b, 0.6); const sx = P.sx(mx(x), 0), sy = P.sy(0, y); g.lineBetween(sx, sy, sx + 6 + rnd() * 10, sy + rnd() * 4 - 2); }
    }
    // Shadow along the foot of every building front.
    for (const b of buildings(VENUE)) {
      const { x0, x1, y1 } = b.rect;
      for (let k = 0; k < 4; k++) g.fillStyle(0x000000, 0.18 - k * 0.04).fillRect(Math.round(P.sx(x0, 0)), Math.round(P.sy(0, y1)) + k * 3, Math.round((x1 - x0) * P.S), 3);
    }
  }

  /** The stadium's front, built from painted bays: cladding, a glazed stair tower, and the crest bay over
   *  the turnstiles in the middle. One picture, made once per ground. */
  stadiumFront(x0: number, x1: number): string | null {
    const key = `stadfront-${VENUE.id}`;
    if (this.textures.exists(key)) return key;
    if (!["a", "b", "c"].every((k) => this.textures.exists(`w-bay-${k}`))) return null;
    const S = PPM, W = Math.round((x1 - x0) * S), H = 9 * S;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const cx = cv.getContext("2d")!; cx.imageSmoothingEnabled = false;
    const bay = (k: string, wx: number, flip: boolean) => {
      const src = this.textures.get(`w-bay-${k}`).getSourceImage() as HTMLImageElement;
      const px = Math.round((wx - x0) * S);
      cx.save();
      if (flip) { cx.translate(px + 16 * S, 0); cx.scale(-1, 1); cx.drawImage(src, 0, 0, src.width, src.height, 0, 0, 16 * S, H); }
      else cx.drawImage(src, 0, 0, src.width, src.height, px, 0, 16 * S, H);
      cx.restore();
    };
    // Out from the crest: cladding, stairs, cladding, and a part bay to finish each end.
    const order = ["a", "b", "a", "b"];
    for (let k = 0; k < 4; k++) { bay(order[k], -24 - 16 * k, false); bay(order[k], 8 + 16 * k, true); }
    bay("c", -8, false);
    this.textures.addCanvas(key, cv);
    return key;
  }

  cutDone = false;
  /** The building you're inside, if any (rooms are shown on their own). */
  roomId: string | null = null;
  roomSnap = false;
  /** What's drawn as inside: changes while the screen is black, not before. */
  roomShown: string | null = null;
  /** Was he sat down last frame (see the camera: a change is one cut). */
  wasSeated = false;
  roomMask: Phaser.GameObjects.Graphics | null = null;
  /** One per trip through a door. A timer or a doorway beat from an earlier trip that finds a newer one under
   *  way does nothing: two trips in quick succession are one dip, never a dip with a blink in the middle. */
  doorGen = 0;
  /** Metres outside a building's walls at which he counts as having gone in, and as having come out. */
  static readonly ROOM_IN = 0.3;
  static readonly ROOM_OUT = 1.1;
  /** The room the camera last framed (its zoom is snapped when this changes). */
  framedRoom: string | null = null;
  /** For the 3D street doors (three/doorleaves.ts): is anybody up and about in this box; and a door going, heard near him. */
  // (Him from a little further out, so his door is seen to start opening before the dip into the room.)
  doorNear = (x0: number, y0: number, x1: number, y1: number): boolean => { const as = this.s.actors, pc = this.pc; if (pc && pc.x > x0 && pc.x < x1 && pc.y > y0 && pc.y < y1 + 0.6 && !pc.hiddenIn) return true; for (const id in as) { const a = as[id]; if (a.x > x0 && a.x < x1 && a.y > y0 && a.y < y1 && !a.dead && !a.hiddenIn) return true; } return false; };
  doorSound = (open: boolean, x: number, y: number, clip?: Clip): void => {
    const pc = this.pc, d = pc ? Math.hypot(pc.x - x, pc.y - y) : 99;
    if (d < 9) this.audio.play(clip ?? (open ? ("op_door" as Clip) : "car_door"), (clip ? 0.45 : open ? 0.32 : 0.2) * (1 - d / 12), { minGap: open ? 0.5 : 0.7, rate: open || clip ? 1 : 0.85 });
  };
  enterRoom(id: string | null) {
    const first = this.roomId === null && id === null;
    this.roomId = id;
    const gen = ++this.doorGen, mine = () => gen === this.doorGen;
    if (first || !this.started) { this.roomSnap = true; this.roomShown = id; return; }
    // Turned round in the doorway: the beat for the room he's left stops, and its name comes down.
    if (this.doorway.open) this.doorway.stop();
    if (!id) { clearTimeout(this.cardTimer); $("roomCard").hidden = true; }
    // Through the door: a quick dip to black, the camera already where it needs to be when it lifts. The room
    // changes once the screen is black (when the fade gets there, or after 200 ms whatever), and not before.
    const f = $("fade");
    f.classList.add("door", "on");
    let swapped = false, cardB: BuildingSpec | undefined;
    const lift = () => { if (!mine()) return; f.classList.remove("on"); setTimeout(() => { if (mine()) f.classList.remove("door"); }, 250); };
    const swap = () => {
      if (swapped || !mine()) return;
      swapped = true; this.roomSnap = true; this.roomShown = this.roomId;
      if (cardB) this.roomCard(cardB); // (its name once it's the room on screen, not over the street it's leaving)
      setTimeout(lift, 60);
    };
    f.addEventListener("transitionend", swap, { once: true });
    setTimeout(swap, 200);
    this.audio.play("op_door" as Clip, 0.35, { minGap: 0.5 });
    // What the place sounds like as the door goes: the bell on its spring over a shop door, the
    // bookie's electronic chime, the bell on the hotel desk, the pub's roar. And its name, in its
    // own colours off the sign, so you know where you've walked into (Stardew's shop entrances, the
    // location card in Yakuza).
    const b = id ? this.blds.find((x) => x.id === id) : undefined;
    if (b) {
      const snd: Record<string, Clip> = { charity: "shop_bell", surplus: "shop_bell", bookies: "door_chime", hotel: "desk_bell", pub: "pub_bed" };
      if (snd[b.id]) setTimeout(() => this.audio.play(snd[b.id], b.id === "pub" ? 0.5 : 0.7, { minGap: 2 }), 90);
      if (b.id === "pub") this.nextPub = performance.now() + 14500;
      // (No doorway beat any more, the little animated card of him walking in under the sign: owner, 3 Dec, entering
      // a building is a dip and the room. Its name still comes down, below.)
      cardB = b; if (swapped) this.roomCard(b);
    }
  }
  /** The lead or fix you've chosen to follow (Hitman's tracked mission story). Optional, one at a time. */
  tracked: Tracked | null = null;
  trackT: ReturnType<typeof trackTarget> = null;
  todoAt = 0;
  todoKey = "";
  todoOpenUntil = 0;
  /** Holding Instinct: what you can use, who matters, where they're looking. */
  instinct = false;
  instLabels: Phaser.GameObjects.Text[] = [];
  /** The two objectives (Option F): a chip under the score with both, the one he's on lit, and its one line
   *  for a few seconds whenever it changes (at the very start: both, big, for ten). Tap it for the menu.
   *  And what the preparations have done to the match, as small tags under it. */
  /** The guide's step, for the arrow over his head (refreshed with the plan, four times a second). */
  headStep: ReturnType<typeof nextStep> = null;
  /** The nudges after a Portugal goal already given (each once a match). */
  nagSaid = new Set<string>();
  planAt = 0; planHtml = ""; planBigUntil = 0; planLine = ""; planLineUntil = 0; fstHtml = "";
  /** The story: which step of which job the line last showed, what it said, and the tick for the one just done. */
  jobStepKey = ""; jobStepNow = ""; jobTick: { text: string; until: number } | null = null;
  updatePlan(now: number): void {
    const el = $("plan"), st = this.s.stadium!, pc = this.pc;
    if (!st.missions || !PACE.calm || !pc || !this.started) { el.hidden = true; $("guideArrow").hidden = true; this.headStep = null; return; }
    this.guideArrow(pc);
    if (now - this.planAt < 250) return;
    this.planAt = now;
    // (The story of jobs: one line, the job's, and nothing else. No list, no Next, no state tags.)
    { const j = this.jobs;
      if (j) {
        this.headStep = nextStep(this.w);
        // (Wanted: stars, GTA's, for how hard they are looking. security.ts heatMode: caution, evasion, alert.)
        // (They sit by his money, not on the job's line: the line goes away in a fight, which is when he is wanted. Film, 10 Dec.)
        const heat = st.custody || st.ending ? 0 : Math.max(0, Math.min(3, (st.flags.heatMode ?? 0) - 1)), stars = heat ? "★".repeat(heat) + "☆".repeat(3 - heat) : "";
        const se = $("jobStars"); if (se.textContent !== stars) se.textContent = stars; if (se.hidden !== !heat) se.hidden = !heat;
        // (Owner, 10 Dec: "the objectives aren't clear enough, don't have enough feedback". What to do this minute is
        // the big line, the job it is part of is over it, and a step done is ticked off before the next is shown.)
        const line = JOB_LINE[j.id], step = this.headStep, todo = step?.now ?? "", key = `${j.id}:${step?.id ?? ""}`;
        if (key !== this.jobStepKey) {
          if (this.jobStepKey.split(":")[0] === j.id && this.jobStepNow && !st.ending) { this.jobTick = { text: this.jobStepNow.replace(/ \(\d+ left\)$/, ""), until: now + 1500 }; this.audio.play("detector_ok" as Clip, 0.7); this.buzz(20); }
          this.jobStepKey = key;
        }
        this.jobStepNow = todo;
        if (this.jobTick && now > this.jobTick.until) this.jobTick = null;
        const n = JOBS.indexOf(j.id) + 1, head = line ? `<small>Job ${n} of ${JOBS.length}: ${esc(line)}</small>` : "";
        const html = !line ? "" : this.jobTick ? `${head}<b class="tick"><u class="now">\u2713 ${esc(this.jobTick.text)}</u></b>` : `${head}<b><u class="now">${esc(todo || line)}</u></b>`;
        if (html !== this.planHtml) { this.planHtml = html; el.innerHTML = html; el.classList.remove("pulse"); void el.offsetWidth; el.classList.add("pulse"); }
        el.classList.remove("big", "folded"); el.classList.add("job");
        el.hidden = !line || this.jobsView.busy || this.sceneOn || !!st.custody || !!st.recover;
        $("fst").hidden = true;
        return;
      }
      el.classList.remove("job"); }
    if (!this.planBigUntil) this.planBigUntil = now + 10000;
    const [gin, gwin] = objectives(this.w); let cur = gin.done || this.s.match!.phase !== "pre" ? gwin : gin;
    // (Compared without the clock: "Kick-off in 3:58" changing every second kept the line up for four minutes over the
    // play. Owner, 4 Dec: "the visual noise text that lingers on screen when you enter the stadium". It says its piece
    // once, for six seconds, and comes back only when something has really changed.)
    // (The first match is guided, guide.ts: while there's a step, it is the line, and it stays.)
    const step = nextStep(this.w);
    this.headStep = step;
    if (step && cur === gin) cur = { ...cur, line: `Next: ${step.text}` };
    // (Before kick-off, the four things to do, ticked as they're done: owner, 5 Dec.)
    const pre = this.s.match!.phase === "pre", tds = todos(this.w), nowTd = tds.find((t) => !t.done);
    const said = cur.line.replace(/\d+:\d\d/g, "#");
    // (Owner, 6 Dec: "too much text noise that stays on screen … on screen for as long as needed to point you to the
    // next directive". A new step says itself in full for nine seconds, from when the top is in, then folds to a few
    // words; the arrow over his head points the way, and a tap on the strip says it again.)
    if (said !== this.planLine) { this.planLine = said; this.planLineUntil = Math.max(now, this.hudUpAt) + (step ? 9000 : 6000); }
    // (The score is on the scoreboard a finger's width above: the line under it says only what to make of it.
    // And while he is sat down and the commentators are on something, it keeps quiet.)
    // (Nor on the pitch with the whistle or in a kit, nor under a fresh chain strap: a paragraph of objective over the
    // play, a strap, a hint and a bubble at once. The match audit, 4 Dec.)
    const onPitch = document.body.classList.contains("refmode") || document.body.classList.contains("fbmode");
    const strapFresh = !$("chainStrap").hidden && now - this.stripAt < 2800;
    const line = cur.line.replace(/^[A-Z]{2,4} \d+\D\d+ [A-Z]{2,4}\. /, ""), hush = this.boothHolds() || onPitch || strapFresh;
    const big = now < this.planBigUntil;
    // (The first plan line carries the tap tip, so a first-timer is told at once and it is still one piece of writing:
    // on its own it came 14 s in, after the opening's lines. Critic, 4 Dec.)
    // (Not under a Next line: that is the one instruction. 5 Dec.)
    const tip = !step && !this.lookedOnce && this.s.tick < 60 * 12 && now < this.planLineUntil;
    if (tip) this.tipInPlan = true;
    const pill = (o: typeof gin, n: number) => `<u class="${o.done ? "done" : o === cur ? "now" : ""}">${o.icon} ${big ? `${n}. ${esc(o.title)}` : esc(o.id === "in" ? "Get in" : "England win")}${o.done ? " ✓" : ""}</u>`;
    const tpill = (t: (typeof tds)[number], n: number) => `<u class="${t.done ? "done" : t === nowTd ? "now" : ""}">${big ? `${n}. ${esc(t.title)}` : esc(t.short)}${t.done ? " ✓" : ""}</u>`;
    const open = (big || now < this.planLineUntil) && !hush;
    // (Folded, before kick-off: the one thing he's on, how many of the four are done, and the step in a few words.)
    const nDone = tds.filter((t) => t.done).length;
    const folded = pre && !big && !open && nowTd ? `<u class="now">${nDone}/${tds.length} ${esc(nowTd.short)}</u>${step?.short ? `<u class="step">▸ ${esc(step.short)}</u>` : ""}` : "";
    const pills = folded || (pre ? tds.map((t, i) => tpill(t, i + 1)).join("") : pill(gwin, 1));
    const html = `${big ? `<em>${pre ? "Four things to do today" : "Make England win"}</em>` : ""}<b>${pills}</b>${open ? `<span>${esc(line)}</span>${tip ? `<span class="tip">Tap anything to see what it is.</span>` : ""}` : ""}`;
    if (html !== this.planHtml) { this.planHtml = html; el.innerHTML = html; }
    el.classList.toggle("big", big); el.classList.toggle("folded", !!folded);
    el.hidden = this.sceneOn || !!st.custody || !!st.recover;
    // The match states.
    const all = badges(this.w), fEl = $("fst");
    // (One row at most: past three, the rest fold into a "+N" that says them all when tapped.)
    const bs = all.length > 3 ? [...all.slice(0, 2), { id: "more", team: undefined, short: `+${all.length - 2}`, text: all.slice(2).map((x) => x.text).join(" ") }] : all;
    const fh = bs.map((b) => `<button class="${b.team === undefined ? "ref" : `t${b.team}`}" data-fst="${esc(b.text)}">${b.team === undefined ? "" : esc(this.s.match!.teams[b.team].short) + " "}${esc(b.short)}</button>`).join("");
    if (fh !== this.fstHtml) { this.fstHtml = fh; fEl.innerHTML = fh; }
    fEl.hidden = !fh || this.sceneOn;
  }
  /** The guide's arrow (guide.ts): since 6 Dec over his head (drawn with the world, `headArrow`), not at the screen's
   *  edge. Owner: "You should be guided appropriately, with the arrow above your icon (which you can switch off)". */
  guideArrow(_pc: Actor): void { $("guideArrow").hidden = true; }
  missionEvent(e: any): void {
    switch (e.type) {
      // (Quietly: a note, and a dot on the menu button. The moment already has the button's line and his mutter.)
      case "prep_start": this.ideaChime(); $("menuBtn").classList.add("dot"); break;
      case "mission_done":
        this.planAt = 0;
        if (e.mission === "prep") break; // (the Preparation Centre says SENT at each send, with who and when: prepView.ts)
        // (The pipes have just been shown whole, far end and captain, and the side's tag is up: no strap to say it again.
        // Critic, 4 Dec: READY, a tag, a bubble and the button's line at once.)
        if (!(e.ok && (e.mission === "special" || e.mission === "home"))) this.stripLine(e.ok ? "✓ READY" : "OFF", e.ok ? `${e.title}. ${e.buys}` : `${e.title}. ${e.why}`, 6500);
        if (e.ok) this.audio.blip("done");
        break;
      case "fstate": if (e.on) { this.stripLine(e.short, e.text, 5200); this.planAt = 0; } break;
      case "fcombo": this.stripLine("TOGETHER", e.text, 6500, e.prep ? 99 : 0); this.audio.blip("done", 0.8); break; // (a combination of his own: now, not after whatever else is talking)
      case "ko_wait": this.stripLine("KICK-OFF", "It waits for you. It starts when you go in.", 6500); break;
      // (Say how long it really is: on the quick start's short day it is under a minute, and the run to it says enough.)
      case "ko_go": { const left = Math.round(KICKOFF_AT - this.s.tick / 60); if (left >= 90 && !this.quickSkip) this.stripLine("KICK-OFF", `${e.why === "late" ? "They've waited long enough. " : ""}${left >= 210 ? "Four minutes." : `${Math.round(left / 60)} minutes.`}`, 4200); break; }
    }
  }
  /** The HUD bits that guide without nagging: the tracked line and the notepad of nearby jobs. */
  updateGuides() {
    const pc = this.pc, now = performance.now();
    this.jobsView.step(now);
    this.updatePlan(now);
    const tEl = $("track");
    this.trackT = this.tracked ? trackTarget(this.w, this.tracked) : null;
    if (this.tracked && this.trackT?.done) { this.toastTick(`✓ ${this.trackT.label}`); this.tracked = null; this.trackT = null; }
    if (this.trackT) {
      const d = Math.round(Math.hypot(this.trackT.x - pc.x, this.trackT.y - pc.y)), short = this.trackT.text.length > 64 ? (this.trackT.text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? this.trackT.text) : this.trackT.text; // (A whole first sentence, never one cut off with "…": critic, 3 Dec.)
      const html = `<b>★ ${esc(this.trackT.label)}</b> <i>${d} m</i><span>${esc(short)}</span>`;
      if (tEl.innerHTML !== html) tEl.innerHTML = html;
      tEl.hidden = false;
    } else if (!tEl.hidden) tEl.hidden = true;
    // The notepad: two jobs, nearest first (those with a place), with what they pay. Once a second.
    if (now - this.todoAt < 1000) return;
    this.todoAt = now;
    if (this.useMode && (now > this.useMode.until || !this.s.items[this.useMode.item] || this.s.items[this.useMode.item].loc.k === "gone")) this.endUse();
    // Something new in your hands or pockets: what it's for, once ever per kind of thing.
    if (this.itemsPrimedFor !== this.game2) { this.itemsPrimedFor = this.game2; for (const id of [pc.hand, ...pc.pockets]) if (id && this.s.items[id]) this.seenItems.add(this.s.items[id].def); }
    // (Not over a fight, nor in the slow seconds after a line: it keeps, and says it when his hands are still. Filmed 4 Dec.)
    if (!this.jobs && !this.callOn && !this.sheetKind && !this.sceneOn && !this.cine && !pc.heldBy && !this.hands?.fighting && !this.ultraWas && now - this.itemCardAt > 8000) {
      const mine = [pc.hand, ...pc.pockets].filter((x): x is string => !!x).map((id) => this.s.items[id]).filter((it) => it && ITEM_TIPS[it.def] && !this.seenItems.has(it.def));
      if (mine[0]) this.itemCard(mine[0]);
    }
    // A way in, or a way of getting at the match, newly in his hands this match day: the chime, and a chip to press.
    // (What he set out with is not news. The first time ever, the card above has just said it: the chime will do.)
    {
      const carried = [pc.hand, ...pc.pockets, ...Object.values(pc.worn)].filter((x): x is string => !!x).map((id) => this.s.items[id]).filter((it) => it && WAY_ITEMS.has(it.def));
      if (this.ideasFor !== this.game2) { this.ideasFor = this.game2; this.ideasHad = new Set(carried.map((it) => `item:${it.def}`)); for (const l of LEADS) if (this.s.stadium!.flags[`lead_${l.id}`]) this.ideasHad.add(`lead:${l.id}`); $("ideaChip").hidden = true; }
      const fresh = this.callOn || this.sheetKind || pc.heldBy ? undefined : carried.find((it) => !this.ideasHad.has(`item:${it.def}`));
      if (fresh) this.idea(`item:${fresh.def}`, itemName(fresh), "Idea", fresh.def, now - this.itemCardAt < 200);
    }
    // Ideas: the first time you're near something with possibilities, a thought for the notes.
    if (this.curiosFor !== this.game2) { this.curiosFor = this.game2; this.curios = new Set(); }
    if (!this.callOn && !this.sheetKind && !pc.heldBy && !pc.hiddenIn && now - this.itemCardAt > 6000 && this.s.tick > 60 * 8 && !(this.pcLine && this.pcLine.until > now) && !this.streakOn()) {
      const c = this.jobs ? null : curioHere(this.w, pc, this.curios); // (the story: nothing explains itself unasked)
      if (c) {
        this.curios.add(c.id); this.itemCardAt = now;
        this.say(c.text, "Idea", false, false);
        this.pcLine = { text: c.short, until: now + 3400 };
      }
    }
    // In a frock or the long wig: now and then, under his breath, what it's doing for him (owner, 4 Dec). His own
    // voice; each line once a match, the first a quarter of a minute in, then about a minute apart; never over a line.
    if (this.dragFor !== this.game2) { this.dragFor = this.game2; this.dragSaid = new Set(); this.dragSince = 0; }
    // (Not while the referee has her on his arm, lure.ts: his lines are the scene.)
    if (this.inDrag() && !this.callOn && !this.sheetKind && !pc.heldBy && !this.inTrouble() && !this.cine && !lured(this.w)) {
      if (!this.dragSince) this.dragSince = now;
      const pool = (PC_LINES.drag ?? []).filter(([t]) => !this.dragSaid.has(t));
      if (pool.length && now - this.dragSince > 15000 && now - this.dragAt > 60000 && now - this.lastBark > 6000 && !(this.pcLine && this.pcLine.until > now)) {
        const [text, clip] = pool[Math.floor(Math.random() * pool.length)];
        this.dragSaid.add(text); this.dragAt = now; this.lastBark = now;
        this.pcLine = { text, until: now + Math.max(2200, text.length * 55) };
        this.audio.play(clip as Clip, 0.9, { minGap: 0.2 });
      }
    } else this.dragSince = 0;
    // Ricky rings, a couple of minutes in, if you haven't got his number.
    if (!this.jobs && !this.incoming.ricky && !knows(this.w, "dealer") && this.s.tick > 60 * 140 && !pc.heldBy && !this.inTrouble()) void this.incomingCall("ricky", "Spliff Ricky", "ricky", [["r", "Alright, it's Ricky. Gaz gave me your number. Laxatives, burners, a bit of gear. Ring me. Don't say my name.", "v_in_ricky"], ["g", "What?", "v_ph_gwhat"]], "number");
    // Only what has to be done: get in, and sort out whatever could stop England (the fixes you've
    // heard about; before that, a nudge to listen). The optional paid stuff is in Side jobs.
    const st0 = this.s.stadium!, f0 = st0.flags, must: string[] = [];
    if (this.job) must.push(`NOW: ${this.job.short}`);
    if (!st0.admitted && !pc.fb) must.push("Get into the ground");
    const known = FIXES.filter((fx) => f0[`fix_${fx.id}`] && !f0[`fixdone_${fx.id}`]);
    // The match's job already names one of them: don't say it twice.
    const named = this.job?.target ? (this.job.id.includes("star") ? "star" : this.job.id.includes("gk") ? "keeper" : this.job.id.includes("ref") ? "ref" : "") : "";
    if (known.length) for (const fx of known) if (fx.id !== named) must.push(`Sort out ${fx.title(this.w).replace(/^Their/, "their").replace(/^The/, "the")}`);
    else if (fixesDone(this.w) < FIXES.length) must.push("Find out what could stop England winning. Listen to people.");
    const nEl = $("todo");
    // The day's timetable (a matchday programme's): the next thing that happens, with how long till it.
    const tNow = this.s.tick / 60 - (st0.arrivedAt ?? 0) / 60;
    const SCHED: [number, string][] = [[KICKOFF_AT - DEPART_BEFORE_KICKOFF, "Their coach leaves the hotel"], [rushAt(), "The gates rush: big queues"], [KICKOFF_AT - 100, "Lenny the mascot's fag break ends"], [KICKOFF_AT, "Kick-off"]];
    const next = SCHED.find(([at]) => at > tNow), left = next ? next[0] - tNow : 0, soon = !!next && left < 30;
    // It opens out when something on it changes, then folds away to a tab after a few seconds (tap the
    // tab to look again), so it isn't sat over the game the whole time.
    const key = must.join("|") + (soon ? `|${next![1]}` : "");
    if (key !== this.todoKey) { const first = !this.todoKey; this.todoKey = key; if (!first) this.todoOpenUntil = now + 6000; }
    const open = now < this.todoOpenUntil;
    nEl.classList.toggle("shut", !open);
    // (Outside, while kick-off waits for him, no times: nothing runs against a clock he can't see. Owner, 5 Dec.)
    const held = PACE.soft && !st0.flags.koGo;
    const nx = next && !st0.admitted && !(held && next[1] === "Kick-off") ? `<p class="nx">NEXT ${held ? "" : `<i>${fmtTime(left)}</i> `}${esc(next[1])}</p>` : "";
    const html = open ? `<b>TO DO</b>${must.length ? must.slice(0, 3).map((t) => `<p>☐ ${esc(t)}</p>`).join("") : "<p>Watch England win.</p>"}${nx}`
      : `<b>TO DO${must.length ? ` · ${Math.min(3, must.length)}` : " ✓"}</b>`;
    // Pointing you at the side jobs once you're into it (and a dot on the menu till you've looked).
    // (Side jobs are discoveries now, not a list you're pushed towards: no nudge.)
    if (nEl.innerHTML !== html) nEl.innerHTML = html;
    // Never over the game: the list is in the menu (☰), and the button carries the count.
    nEl.hidden = true;
    const mb = $("menuBtn"), cnt = must.length ? String(Math.min(9, must.length)) : "";
    if (mb.dataset.n !== cnt) mb.dataset.n = cnt;
  }
  /** The one thing on the ground the big button is about (it alone gets a ring). */
  focusItem: string | null = null;
  /** One-off view hints. */
  flags: Record<string, number> = {};
  doorway = new Doorway();
  gateDoors = new GateDoors();
  gateFlash: Record<string, number> = {};
  /** Showing your ticket: it goes into the reader, a beep and a green light, and the flaps clunk
   *  back (or a buzz and a red light). A beat you see and hear, not just a line of text. */
  scanCard(ok: boolean) {
    const el = $("scanCard");
    el.className = ok ? "ok" : "bad";
    el.innerHTML = `<div class="reader"><i class="lamp"></i><div class="slot"></div></div>${icon("ticket")}<b>${ok ? "ENJOY THE GAME" : "REJECTED"}</b>`;
    el.hidden = false; void el.offsetWidth; el.classList.add("go");
    setTimeout(() => this.audio.play(ok ? "scan_beep" : "scan_bad", 0.8), 380);
    if (ok) setTimeout(() => this.audio.play("turnstile_clunk", 0.9), 720);
    clearTimeout(this.scanTimer); this.scanTimer = window.setTimeout(() => { el.hidden = true; }, 2200);
  }
  scanTimer = 0;
  /** The fruit machine's window: three reels that spin and stop one by one on what the sim rolled. */
  fruitSpin(reels: string[], win: number) {
    const el = $("fruit");
    el.innerHTML = `<div class="fm"><div class="top">THREE LIONS · BOOT IT</div><div class="reels">${[0, 1, 2].map((i) => `<canvas width="36" height="36" data-r="${i}"></canvas>`).join("")}</div><b class="msg"></b></div>`;
    el.hidden = false;
    const cvs = [...el.querySelectorAll("canvas")] as HTMLCanvasElement[], SYM = ["lion", "cherry", "bell", "pint", "bar"];
    const draw = (cv: HTMLCanvasElement, sym: string, off = 0) => {
      const c = cv.getContext("2d")!; c.imageSmoothingEnabled = false;
      c.fillStyle = "#f4efe0"; c.fillRect(0, 0, 36, 36);
      c.save(); c.translate(0, off);
      if (sym === "cherry") { c.fillStyle = "#3a7a2a"; c.fillRect(17, 6, 2, 12); c.fillRect(12, 8, 2, 10); c.fillStyle = "#c8102e"; c.fillRect(8, 18, 9, 9); c.fillRect(18, 20, 9, 9); c.fillStyle = "#ff8a8a"; c.fillRect(10, 20, 2, 2); c.fillRect(20, 22, 2, 2); }
      else if (sym === "bell") { c.fillStyle = "#e0a820"; c.fillRect(12, 8, 12, 4); c.fillRect(10, 12, 16, 12); c.fillRect(7, 24, 22, 4); c.fillStyle = "#7a5a10"; c.fillRect(16, 28, 4, 3); }
      else if (sym === "pint") { c.fillStyle = "#d89a2a"; c.fillRect(11, 12, 14, 18); c.fillStyle = "#fff"; c.fillRect(10, 7, 16, 6); c.fillStyle = "#b8b8c0"; c.fillRect(25, 15, 4, 8); }
      else if (sym === "bar") { c.fillStyle = "#111"; c.fillRect(5, 13, 26, 10); c.fillStyle = "#f2c94c"; c.font = "bold 9px monospace"; c.textAlign = "center"; c.fillText("BAR", 18, 21); }
      else { c.fillStyle = "#1b2a6b"; c.fillRect(6, 6, 24, 24); c.fillStyle = "#f2c94c"; c.font = "bold 18px monospace"; c.textAlign = "center"; c.fillText("★", 18, 25); }
      c.restore();
    };
    const t0 = performance.now();
    this.audio.play("stw_slot" as Clip, 0.6, { minGap: 0.1 }); this.audio.play("barrier_clang" as Clip, 0.7); this.cameras.main.shake(140, 0.004);
    const step = () => {
      const t = performance.now() - t0;
      cvs.forEach((cv, i) => {
        const stopAt = 600 + i * 380;
        if (t < stopAt) draw(cv, SYM[Math.floor(t / 70 + i * 2) % SYM.length], ((t / 7) % 36) - 18);
        else draw(cv, reels[i]);
        if (t >= stopAt && !cv.dataset.done) { cv.dataset.done = "1"; this.audio.play("tap", 0.8); }
      });
      if (t < 600 + 2 * 380 + 50) { requestAnimationFrame(step); return; }
      const msg = el.querySelector(".msg") as HTMLElement;
      msg.textContent = win >= 20 ? `IT SPEWS THE LOT  +£${win}` : win ? `A COIN DROPS  +£${win}` : "EMPTY. THE LANDLORD'S SEEN YOU.";
      el.classList.toggle("won", win > 0);
      if (win) { this.audio.play("kaching", 1); const money = $("money"); money.classList.remove("earned"); void money.offsetWidth; money.classList.add("earned"); }
      clearTimeout(this.fruitTimer); this.fruitTimer = window.setTimeout(() => { el.hidden = true; }, 1600);
    };
    step();
  }
  fruitTimer = 0;
  lastDoorway: Record<string, number> = {};
  /** The place's name across the top as you walk in, in the colours of the sign over its door. */
  roomCard(b: BuildingSpec): void {
    if (!b.sign) return;
    const el = $("roomCard"), hex = (c: number) => `#${c.toString(16).padStart(6, "0")}`;
    const sub: Record<string, string> = { charity: "Charity shop · open", surplus: "Army surplus · cash only", bookies: "Pawnbroker · cash for anything", hotel: "Team hotel · staff and players only", pub: "Free house", cabin: "Stewards only" };
    el.innerHTML = `<b>${esc(b.sign.text)}</b>${sub[b.id] ? `<small>${esc(sub[b.id])}</small>` : ""}`;
    el.style.background = hex(b.sign.bg); el.style.color = hex(b.sign.fg);
    el.hidden = false; el.classList.remove("in"); void el.offsetWidth; el.classList.add("in");
    clearTimeout(this.cardTimer); this.cardTimer = window.setTimeout(() => { el.hidden = true; }, 2300);
  }
  cardTimer = 0;
  /** Black out everything but the room you're in (its floor and the painted back wall above it). */
  drawRoomMask(room: BuildingSpec | undefined) {
    if (!this.roomMask) this.roomMask = this.add.graphics().setDepth(9.9e6);
    const g = this.roomMask.clear();
    if (!room) return;
    const P = this.P, v = this.cameras.main.worldView, r = room.rect, pad = 40;
    // (Down to his feet if he's on the doorstep: he's still counted as in until he's a stride clear.)
    const pc = this.pc, x0 = P.sx(r.x0, 0) - 2, x1 = P.sx(r.x1, 0) + 2, y0 = P.sy(0, r.y0) - 3.2 * P.S, y1 = Math.max(P.sy(0, r.y1) + 4, pc ? P.sy(0, pc.y) + 6 : -Infinity);
    const X0 = v.x - pad, X1 = v.right + pad, Y0 = v.y - pad, Y1 = v.bottom + pad;
    g.fillStyle(0x07080b, 1);
    g.fillRect(X0, Y0, X1 - X0, Math.max(0, y0 - Y0));
    g.fillRect(X0, y1, X1 - X0, Math.max(0, Y1 - y1));
    g.fillRect(X0, y0, Math.max(0, x0 - X0), y1 - y0);
    g.fillRect(x1, y0, Math.max(0, X1 - x1), y1 - y0);
    // A soft inner edge, like light falling off at the walls.
    for (let i = 1; i <= 4; i++) {
      const e = i * 3;
      g.lineStyle(3, 0x07080b, 0.22).strokeRect(x0 + e - 1.5, y0 + e - 1.5, x1 - x0 - 2 * e + 3, y1 - y0 - 2 * e + 3);
    }
  }
  /** One voice at a time: nobody talks over anybody (the bubbles still show). */
  voiceUntil = 0;
  /** A bystander's or steward's voiced line. One voice at a time, a breath after it, and the same recording
   *  isn't heard again for twenty-five seconds (the bubble still shows; it just isn't shouted at you twice). */
  spoke = new Map<string, number>();
  speak(clip: string, vol: number, opts: { rate?: number } = {}): void {
    const now = performance.now();
    if (now < this.voiceUntil || now - (this.spoke.get(clip) ?? -1e9) < 25000) return;
    const d = this.audio.play(clip as Clip, vol * 0.85, { minGap: 0.3, ...opts });
    this.spoke.set(clip, now);
    this.voiceUntil = now + (d > 0 ? d * 1000 + 1600 : 2500);
  }

  lkGhost: Phaser.GameObjects.Image | null = null;
  eyeMeter = 1;
  reflexUntil = 0; reflexUses = 0; reflexReadyAt = 0;
  /** One order queued behind the one he's carrying out (the Desperados limit: never more than that). */
  nextPursue: typeof this.pursue = null;

  /** Pushing at a door you can't get through: how you might. */
  gateHintAt = new Map<string, number>();
  doorHints() {
    const pc = this.pc;
    if (!pc || pc.hiddenIn || pc.heldBy || Math.hypot(pc.moveX, pc.moveY) < 0.3) return;
    const ap = appearance(this.s, pc), vest = !!pc.worn.outer && this.s.items[pc.worn.outer]?.def === "hivis";
    const HINT: Record<string, string> = {
      turnstile: vest ? "Turnstile. In that vest, just flash it at the turnstile steward: you're working." : "Turnstile. Show a ticket (the ticket office, or the tout by the plaza), flash a press pass, wear a steward's hi-vis, or tell them the dog's a service dog.",
      staffdoor: ap.role === "steward" || ap.role === "catering" || ap.role === "cleaner" ? "Staff door. The doorman lets staff in: walk up to him looking like you belong." : "Staff door: staff only. Dress as a steward, a cleaner or catering (the charity shop, or someone's clothes), and the doorman waves you in.",
      playersdoor: "Players' entrance: it takes the kit man's swipe card. Wally's got it on him. Or hide in his laundry hamper by the door and get wheeled in.",
      officedoor: "Security office. A staff pass gets you in, or flatten the chief.",
      cabindoor: "He's watching the door. Wait till he's called out, sign his form, or make it worth his while.",
      servicegate: "Service gate: it opens for deliveries. Hide in the back of the delivery lorry, or drive something big through it.",
    };
    for (const wl of SOLID) {
      if (!wl.gate) continue;
      const cx = Math.max(wl.x, Math.min(pc.x, wl.x + wl.w)), cy = Math.max(wl.y, Math.min(pc.y, wl.y + wl.h));
      if (Math.hypot(pc.x - cx, pc.y - cy) > pc.radius + 0.25) continue;
      if (mayPass(this.w, pc, wl.gate)) continue;
      const kind = wl.gate.startsWith("turnstile") ? "turnstile" : wl.gate;
      const now = performance.now();
      if (!HINT[kind] || now - (this.gateHintAt.get(kind) ?? -1e9) < 25000) return;
      this.gateHintAt.set(kind, now);
      this.audio.play("nope", 0.5);
      this.hint(HINT[kind]);
      return;
    }
  }

  /** Warm light spilling out of every public way in (and the bookies' neon), so you can see the doors from across the road. */
  doorGlows(): { x: number; y: number; col: number; r: number }[] {
    const mx = (x: number) => (VENUE.id === "sf" ? -x : x);
    const out = [
      { x: -46, y: 81.4, col: 0xffb347, r: 2.6 }, { x: -12.6, y: 73.3, col: 0xffe0a0, r: 1.8 }, { x: 15, y: 73.3, col: 0xffe0a0, r: 1.8 },
      { x: 36, y: 73.3, col: 0xc070ff, r: 2.2 }, { x: 82, y: -13, col: 0xfff0c0, r: 2.4 }, { x: 21, y: 50.6, col: 0x9ad0ff, r: 1.8 }, { x: -21, y: 50.6, col: 0xffd080, r: 1.8 },
    ];
    for (const t of SPOTS.turnstiles) out.push({ x: t.x, y: 46.2, col: 0xfff3b0, r: 1.6 });
    return out.map((o) => ({ ...o, x: mx(o.x) }));
  }

  crowdImgs: { im: Phaser.GameObjects.Image; y: number; ph: number; sp: number; x: number; wy: number; fr: number; away: boolean }[] = [];
  /** The whole ground up on its feet (a goal, a near miss) until this time. */
  crowdUpUntil = 0;
  crowdUpSide: "home" | "away" | "all" = "all";
  /** The seated crowd fidgets, and rises the nearer the ball gets to a goal at their end. */
  stirCrowd(): void {
    if (!this.crowdImgs.length || (this.s.tick & 1)) return;
    const t = performance.now() / 1000, b = this.s.match!.ball, m = this.s.match!;
    const live = m.phase === "live" || m.phase === "restart";
    const heat = live ? Math.max(0, (Math.abs(b.x) - (HL - 22)) / 22) : 0;
    for (const c of this.crowdImgs) {
      const near = heat * Math.max(0, 1 - Math.abs(c.x - Math.sign(b.x) * HL) / 40);
      const bob = Math.sin(t * c.sp + c.ph);
      // Arms up: everyone for a goal (their side), the near end when it's tight, a few anyway.
      const up = (performance.now() < this.crowdUpUntil && (this.crowdUpSide === "all" || (this.crowdUpSide === "away") === c.away)) || near > 0.55 && bob > 0.2 || bob > 0.985;
      // Booing: the jeering face, leaning and shaking a fist (row's last four frames), jerking on its own beat.
      // (At the stands' distance the jeering face is a few pixels, and a booing stand read as a cheering one: what
      // carries is the movement. Each jabs, the fist up and down out of time with the next man, and rises off his seat
      // to do it. Stage 4 left-over.)
      const boo = performance.now() < this.crowdBooUntil && bob > -0.85, jab = boo && Math.sin(t * c.sp * 3 + c.ph) > 0.35;
      c.im.setFrame(c.fr + (boo ? (jab ? 4 : 8) : up ? 4 : 0));
      c.im.y = c.y - (boo ? (jab ? 3 : 1) : bob > 0.75 - near * 0.9 ? 1 + Math.round(near * 3) : 0);
    }
  }

  drawCrowd() {
    const P = this.P, g = this.crowdG;
    g.clear();
    this.crowdBlit?.destroy(); this.crowdBlit = null; this.crowdImgs = [];
    let seed = 12345;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const opp = this.s.match!.teams[1];
    const sprites = this.useSprites && this.bank.ready();
    // Colour schemes for the seated crowd: three England shirts and two of theirs, each in three skins.
    const SK = [0xf1c7a5, 0xd9a47e, 0x8a5a3b];
    // Three bodies (fat bloke, lad, woman) x five shirts x three skins.
    const schemes: (Recolour & { base?: Base })[] = [];
    for (const base of ["fan", "lad", "woman"] as Base[])
      for (const sh of [{}, { shirt: 0xc8102e, trim: 0xf4f4f4 }, { shirt: 0x1b2a6b, trim: 0xf4f4f4 }, { shirt: opp.colour, trim: opp.colour2 }, { shirt: opp.colour2, trim: opp.colour }] as Recolour[])
        for (const sk of SK) schemes.push({ ...sh, skin: sk, base });
    if (sprites && !this.textures.exists(`crowd3-${opp.short}`)) this.bank.crowdAtlas(`crowd3-${opp.short}`, schemes);
    const scale = P.S === PPM ? 1 : (1.62 * P.KZ * P.S) / (FEET - HEAD);
    const blit = sprites ? this.add.container(0, 0).setDepth(0.4) : null;
    type Seat = { x: number; y: number; row: number; f: number; shirt: number };
    const seats: Seat[] = [];
    for (const a of AREAS.filter((x) => x.seats)) {
      const away = a.id === "stand_e";
      // Everyone faces the pitch.
      const f = a.id === "stand_s" ? 2 : a.id === "stand_n" ? 0 : a.id === "stand_w" ? 1 : 3;
      for (let y = a.y + 0.6; y < a.y + a.h - 0.3; y += 1.1) {
        for (let x = a.x + 0.6; x < a.x + a.w - 0.3; x += 0.9) {
          if (rnd() < 0.42 || areaAt(x, y).id !== a.id) continue;
          const pickShirt = away ? (rnd() < 0.7 ? 3 : 4) : rnd() < 0.55 ? 0 : rnd() < 0.5 ? 1 : 2;
          const skin = Math.floor(rnd() * 3), b = rnd(), body = b < 0.55 ? 0 : b < 0.8 ? 1 : 2;
          seats.push({ x, y, row: body * 15 + pickShirt * 3 + skin, f, shirt: pickShirt });
        }
      }
    }
    seats.sort((p, q) => p.y - q.y);
    for (const st of seats) {
      const sx = P.sx(st.x, st.y), sy = P.sy(st.x, st.y);
      if (blit) {
        const im = this.add.image(Math.round(sx), Math.round(sy), `crowd3-${opp.short}`, st.row * CROWD_COLS + st.f).setOrigin(0.5, 46 / 52).setScale(scale);
        // The filler crowd is background: darker and cooler, so the fans who are people (and you) stand out.
        if (this.quiet) im.setTint(0x9ea3ad);
        blit.add(im);
        this.crowdImgs.push({ im, y: Math.round(sy), ph: rnd() * Math.PI * 2, sp: 1.5 + rnd() * 2.5, x: st.x, wy: st.y, fr: st.row * CROWD_COLS + st.f, away: st.shirt >= 3 });
        continue;
      }
      const shirt = [0xf4f4f4, 0xc8102e, 0x1b2a6b, opp.colour, opp.colour2][st.shirt];
      const h = (P.standing ? 0.9 * P.KZ : 0.3) * P.S;
      g.fillStyle(shirt, 1).fillRect(sx - P.S * 0.28, sy - h, P.S * 0.56, h);
      g.fillStyle(SKIN[st.row % SKIN.length], 1).fillCircle(sx, sy - h - P.S * 0.16, P.S * 0.17);
    }
    this.crowdBlit = blit;
  }


  /** Exploring: about 40 metres across. Sitting: the whole width of the pitch, like the telly. */
  /** The seated picture's width: the zoom button's, or at the ordinary step the breathing one. */
  seatW = 34;
  seatWide(): number { return this.zoomLevel === 0 ? this.seatW : [34, 26, 60][Math.min(this.zoomLevel, 2)]; }
  targetZoom() {
    const w = this.scale.width, h = this.scale.height;
    // Sat watching: a TV camera on the ball, close enough to read the players (34 m across); the zoom
    // button steps in closer (26 m) or out to the whole pitch (60 m).
    if (this.pc?.seated) { const wide = this.seatWide(), sh = this.shotNow, span = (this.jobs?.id === "watch" && this.jobShot() ? undefined : ballsSeat(this)?.span) ?? (sh ? sh.span + (wide - sh.span) * (sh.out ?? 0) : wide); return Math.min(w / (span * this.P.S), h / (span * 0.72 * this.P.S * this.P.K)); }
    // Whole screen pixels per art pixel, so every pixel of the art is the same size; a bigger screen shows more.
    const steps = zoomSteps();
    if (this.cine && !this.pc?.seated) return Math.max(1, steps[Math.min(this.zoomLevel, steps.length - 1)] + this.cine.zoomAdd);
    // Up on a roof you see more (the reports: a roof is where the district makes sense): one step wider.
    if (this.pc?.roof && !this.pc.seated && !this.cine) return Math.max(1, steps[Math.min(this.zoomLevel, steps.length - 1)] - 1);
    // Indoors: step in as far as the room still fits the screen (small shops fill it; the pub doesn't need to).
    if (this.roomShown && !this.cine) {
      const b = this.blds.find((x) => x.id === this.roomShown);
      if (b) {
        const base = steps[Math.min(this.zoomLevel, steps.length - 1)], rw = (b.rect.x1 - b.rect.x0) * this.P.S, rh = (b.rect.y1 - b.rect.y0 + 3) * this.P.S * this.P.K;
        let z = base;
        while (z + 1 <= base + 2 && rw * (z + 1) <= w * 0.96 && rh * (z + 1) <= h * 0.78) z += 1;
        return z;
      }
    }
    // On a phone, step in during a fight, then back out.
    // (And for the whole of a rampage, at any zoom he had chosen: one picture, not in and out with each head.)
    if (this.ultraWas && !this.roomShown) return steps[0];
    if (this.zoomLevel === 0 && performance.now() < this.fightZoomUntil && Math.min(window.innerWidth, window.innerHeight) < 520) return steps[0] + 1;
    // On the pitch while they're playing: the widest view he has. (Nine metres across on a phone showed him and
    // nothing of the match: five goals went in off screen. The match audit, 4 Dec.)
    if (this.onPitchLive()) return Math.min(...steps);
    // The opening: a step wider, so the two machines either side of him are both in the picture, till he walks off
    // or half a minute's gone. (Owner, 5 Dec: "They should both be clearer in view of the screen when you start".)
    if (this.openWide) {
      const pc = this.pc, a = arrivalSpot();
      if (!pc || this.roomShown || this.cine || Math.hypot(pc.x - a.x, pc.y - a.y) > 2.5 || (this.started && performance.now() - this.primedAt > 30000)) this.openWide = false;
      else if (this.zoomLevel === 0) return Math.max(1, steps[0] - 1);
    }
    return steps[Math.min(this.zoomLevel, steps.length - 1)];
  }
  zoomLevel = 0;
  openWide = false;
  /** Till when a first tap on "Leave your seat" holds, waiting for the second (performance.now ms). */
  standArmed = 0;
  /** Grozz is on the grass (not sat) with the ball in play or about to be. */
  onPitchLive(): boolean {
    const pc = this.pc, m = this.s?.match;
    return !!pc && !!m && !pc.seated && !this.cine && !this.roomShown && Math.abs(pc.x) <= HL + 2 && Math.abs(pc.y) <= HW + 2 && (m.phase === "live" || m.phase === "restart" || m.phase === "goal_pause" || m.phase === "shootout");
  }
  /** On the pitch, a moment of the match's own (a goal, a special ball going off): where, and until when. */
  pitchLook: { x: number; y: number; until: number } | null = null;
  /** Have this person's sheet fetched and painted before it is wanted (the captain's headbutt, a second ahead of it). */
  warmSheet(id: string, sheet: string): void { const a = this.s.actors[id]; if (!a) return; const { base, rc } = this.spriteFor(a); this.bank.sheetReady(this.bank.variant(base, rc), sheet); }
  cycleZoom() {
    this.zoomLevel = (this.zoomLevel + 1) % zoomSteps().length;
    $("zoomBtn").textContent = this.zoomLabel();
    try { localStorage.setItem("kd-zoom3", String(this.zoomLevel)); } catch { /* ignore */ }
  }
  /** One step in or out, by size (pinch, the wheel). */
  pinchAt = 0;
  zoomBy(dir: 1 | -1) {
    const st = zoomSteps(), sorted = [...st].sort((a, b) => a - b), cur = st[Math.min(this.zoomLevel, st.length - 1)];
    const n = sorted[Math.max(0, Math.min(sorted.length - 1, sorted.indexOf(cur) + dir))];
    if (n === cur) return;
    this.zoomLevel = st.indexOf(n);
    $("zoomBtn").textContent = this.zoomLabel();
    try { localStorage.setItem("kd-zoom3", String(this.zoomLevel)); } catch { /* ignore */ }
  }
  zoomLabel(): string { const st = zoomSteps(), z = st[Math.min(this.zoomLevel, st.length - 1)] / st[0]; return `🔍${+z.toFixed(1)}`; }  // (Not "1×": beside the speed buttons it read as the speed. Critic, 5 Dec.)
  setZoom() { this.cameras.main.setZoom(this.targetZoom()); }

  // ---------- Frame ----------
  update(_t: number, dms: number) {
    this.frameAt = performance.now(); this.frameN++;
    // (The evening after the match is playing over the page: the ground stands still under it.)
    if (this.evening) return;
    // (A frame time that is not a number would poison the step clock for good.)
    if (!(dms >= 0)) dms = 16.7;
    if (!this.started) { this.draw(dms); if (this.stage && this.probe !== 3) this.probe3D(); if (++this.bootFrames === 4) this.liftCurtain(); return; }
    if (this.pt) { this.pt.frame(this.speed === 0 || !!this.callOn); if (this.s.tick % 600 === 0) this.pt.save(); }
    this.unlerp();
    guard("ui", () => {
      if (this.s.tick % 20 === 0) this.progressiveUI();
      if (this.s.tick % 10 === 0) this.cokeFx();
      if (this.s.tick % 30 === 0) this.directJob();
    });
    // In the gate-rush crush for the first time: Grozz clocks it.
    if (!this.flags.crushSaid && !this.jobs && (this.s.stadium!.flags.crowdCover ?? 0) > this.s.tick && !this.streakOn() && !this.finale.on && !this.s.stadium!.custody) { this.flags.crushSaid = 1; this.pcLine = { text: "Packed in like this, they can't see a thing. Heh.", until: performance.now() + 3200 }; }
    const st = this.s.stadium!;
    // The step is guarded like the rest: if it faults, the picture and the buttons still get their turn. A step
    // that faults frame after frame cannot be put right from here, but it is recorded as what it is (the tick
    // still counts up through a failing step, so the watch's own "no ticks" test would not see it).
    const stepped = guard("step", () => {
    if (!st.ending) {
      this.applyInput();
      const ann = (this as any).announcer as Announcer;
      const now = performance.now(), dt = dms / 1000;
      // The Gaffer's Eye: while the ring's open the world slows to a crawl, on a meter that drains
      // while you look and fills back up when you don't (so you can't live in it).
      // While he is choosing what to do to somebody (the ring is open) the world stands still (owner, 2 Dec:
      // "gameplay should pause when you're deciding on actions"). It was a slow-motion on a meter that ran out.
      const eye = false; this.eyeMeter = 1;
      const choosing = !!this.ring;
      // (Ultra violence: for a few seconds after a line the world runs slow and he does not: coke.ts.)
      const ultraOn = (this.pc?.effects.ultra ?? 0) > this.s.tick;
      if (ultraOn !== this.ultraWas) { this.ultraWas = ultraOn; document.body.classList.toggle("ultra", ultraOn); if (!ultraOn) this.audio.play("heat_clear", 0.5); }
      // (On the rampage the world keeps one speed: the dips for each blow on top of it were half of what "spazzed".)
      if (ultraOn) { this.hitStopUntil = Math.min(this.hitStopUntil, now + 60); this.trauma = Math.min(this.trauma, 0.3); this.kick = { x: 0, y: 0 }; this.cameras.main.shakeEffect?.reset(); }
      const slow = ultraOn ? ULTRA_SLOW : now < this.reflexUntil ? 0.22 : now < this.slowUntil ? 0.3 : eye ? 0.2 : 1;
      // (Skipping to kick-off: as many steps as fit in most of a frame, whatever the phone can manage.)
      // (The half-time skip too. This loop stepped only before kick-off, and while a skip is on nothing else steps: sat
      // watching, the break stood still at 16x until he tapped. His phone, 4 Dec: "tick has not moved for 4078 ms".)
      // (The quick start's run to kick-off takes more of each frame: nothing is worth watching at that speed.)
      // (And the skip ends here, the frame its phase does, not in the HUD's check: that runs on every sixth tick, and a
      // skip that had stopped stepping on any other tick stood still for good. Filmed, 4 Dec: the second half's restart
      // frozen at 16x until the watchdog.)
      if (this.skipping && !choosing) { this.prevPos.clear(); const t0 = performance.now(), cap = 3000, ms = 60 /* (a skip is a cut: at 24 ms a frame it took two minutes. Critic, 5 Dec.) */; let k = 0; while (k++ < cap && performance.now() - t0 < ms && this.skipping && !st.ending && this.s.match?.phase === this.skipPhase) { stepGame(this.game2); ann.tick(); this.applyInput(); } if (this.skipping && (this.s.match?.phase !== this.skipPhase || st.ending)) this.stopSkip(); }
      // (A written match between its moments: sat watching, the clock runs on at three times whatever he chose, and comes
      // back down a few seconds before the next thing. Owner's brother, 5 Dec: "the match was way too long". script.ts.)
      else if (performance.now() >= this.hitStopUntil && !choosing && !this.replayStep(dms)) this.stepper.advance((dms * slow * (this.pc?.seated && scriptQuiet(this.w) ? 3 : 1)) / 1000, () => { this.snapPrev(); stepGame(this.game2); this.replay.record(this.w); ann.tick(); this.applyInput(); }, 24, 10);
    }
    });
    this.stepFaults = stepped ? 0 : this.stepFaults + 1;
    guard("lerp", () => this.lerpDraw());
    if (this.stepFaults === 30) report("sim", "the step has failed 30 frames running", this.healthState());
    // Each part of the frame on its own: if one of them faults, it is recorded and the rest still happen
    // (a fault in the drawing must not take the buttons with it, nor the other way round).
    guard("detain", () => this.updateDetain());
    // The end of the day is shown before it is reported: arrested, shot, off the roof, the coach through the wall
    // get their few seconds (finale.ts), then the paper. Any other ending, the paper at once.
    // (The end of him: from its first frame, nobody speaks and the buttons go; the animation and then the card are all.)
    { const him = !!st.ending && st.ending.kind !== "through" && st.ending.kind !== "eliminated"; if (document.body.classList.contains("ending-him") !== him) document.body.classList.toggle("ending-him", him); }
    // (Lying dead in the street, he was hidden behind the bunting overhead on the card: it comes down while he lies there.
    // Critic, 3 Dec.)
    { const bg = this.stage?.world?.bunting, lying = !!st.ending && ["beaten", "shot", "fell", "hospital", "arrested"].includes(st.ending.kind); if (bg && bg.visible === lying) bg.visible = !lying; }
    // (A result: the evening's pictures start coming now, under the full-time scenes, so the news opens on its studio.)
    if (st.ending && !st.ending.kind.match(/^(arrested|shot|beaten|fell|hospital)$/) && !this.evePre) { this.evePre = true; guard("evening", () => preloadEvening()); }
    if (!st.ending) this.evePre = false;
    if (st.ending && $("ending").hidden && !this.endingShown && this.finale.endReady(st.ending.kind)) { this.endingShown = true; guard("ending", () => { const on = () => this.eveningThen(() => this.showEnding()); if (this.jobs?.id === "over" && st.ending!.kind === "through") this.jobsView.bill(on); else on(); }); }
    if (!st.ending) { this.endingShown = false; this.homeResult = null; this.finale.reset(); }
    guard("finale", () => this.finale.step());
    guard("after", () => this.afterparty.step());
    guard("draw", () => { const rp = !!this.replay.on && !!this.pc?.seated; if (rp) this.replay.apply(this.w); try { this.finale.staged(() => this.draw(dms)); } finally { if (rp) this.replay.restore(this.w); } });
    guard("hud", () => this.frameHud());
    guard("booth", () => this.boothView?.frame());
  }
  boothView: BoothView | null = null;
  afterparty = new Afterparty(this);
  /** The story of jobs (stadium/jobs.ts; owner, 9 Dec, Model B): on for this day, or undefined in Free Roam. */
  jobsView = new JobsView(this);
  get jobs(): JobsState | undefined { return this.game2?.w.state.stadium?.jobs; }
  /** A new day is a story day (the title's Play), not Free Roam (the title's Free Roam, a save, the scripted sessions). */
  storyMode = false;
  /** The set piece is on: from the first written blow of the match he is watching. */
  jobSetPiece = false;
  broadcast = new Broadcast();
  shotNow: Shot | null = null;
  /** The action replay (replay.ts): a goal, a killing, played back slower while the match waits. */
  replay = new Replay();
  replayDue: { at: number; tick: number; of: string; focus?: string; ball?: boolean; spot?: { x: number; y: number }; pre: number; post: number; rate: number; span: number; hold: number } | null = null;
  private replayAside: { key: string; at: number } | null = null;
  /** A second replay to follow this one at once (a killing that came with a goal); and whether this one is that. */
  private replayNext: StadiumScene["replayDue"] = null;
  private replayChained = false;
  private killAsides = 0;
  /** A goal or a killing just seen from the seat: its replay, once the live pictures of it have had their time.
   *  (Owner, 6 Dec: "Goals aren't shown on-screen". Research, rules 7 to 10: no goal unseen; a killing gets one slow
   *  replay; replays only while the clock is stopped.) */
  replayHear(e: { type: string; [k: string]: unknown }): void {
    const pc = this.pc, m = this.s.match;
    if (!pc?.seated || !m || this.s.stadium!.ending || this.skipping) return;
    // (The story: a set piece is seen once, at its own speed. The replay made the first one half a minute. Critic, 10 Dec.)
    if (this.jobs) return;
    const now = performance.now(), t = this.s.tick;
    // (Something newer and bigger, before the replay of the last thing has started: the replay would cover it. The ball
    // went off and blew three men apart under a replay of the manager's murder. Critic, 6 Dec.)
    // (A killing in the same few seconds as a goal: the goal had the picture, and the killing was never seen at all. Its
    // replay comes straight after the goal's. Film, 6 Dec, late: a head stamped flat in the second a goal went in.)
    // (One of theirs standing over Grozz's exploding ball: that is the picture now, and the goal's replay that was coming
    // would cover the blast. The blast has its own. Critic, 6 Dec, comic-timing round 2, G1.)
    if (e.type === "fb_ball_ticking") { if (this.replayDue?.of === "goal") this.replayDue = null; return; }
    const kill = (e.type === "fb_stabbed" && typeof e.on === "string") || (e.type === "fb_headstamp" && e.final && typeof e.on === "string");
    const killDue = (): NonNullable<StadiumScene["replayDue"]> => ({ at: 0, tick: t, of: "kill", focus: e.on as string, pre: e.type === "fb_stabbed" ? 4.2 : 5.2, post: e.type === "fb_stabbed" ? 1.4 : 1, rate: 0.42, span: 8, hold: 900 });
    if (kill && this.replayDue?.of === "goal" && t - this.replayDue.tick < 180) { this.replayNext = killDue(); return; }
    if (e.type === "fb_goal" && e.legit !== false && this.replayDue?.of === "kill" && t - this.replayDue.tick < 180) this.replayNext = this.replayDue;
    if (this.replayDue && this.replayDue.tick < t && (e.type === "fb_goal" || e.type === "fb_stabbed" || e.type === "fb_ref_killed" || e.type === "fb_ball_exploded" || e.type === "story_mutiny_done" || (e.type === "fb_headstamp" && e.final))) this.replayDue = null;
    const due = this.replayDue;
    // (The ball in the net, and a moment on it: the replays ended as it reached the line. A killing from before the first
    // blow, closer: the replays started on a man already in his pool. Critic, 6 Dec, round 2.)
    // (On the scorer and the ball together, the strike seen: a ball dot rolling into an empty net, the scorer never in it.
    // Critic, 6 Dec, round 3. Not for the fifth into an empty net against a side that has fled: a replay of a tap-in is
    // the match dragging. Research, comic-timing.md rule 21.)
    if (e.type === "fb_goal" && e.legit !== false) {
      const left = m.teams[e.team === 0 ? 1 : 0].squad.filter((id) => this.s.actors[id]?.fb?.status === "playing").length;
      // (Nor for the sixth in a rout: twelve goals, each with its replay, stood the clock still for three and a half
      // minutes of a ten-minute match. While it's a contest, then: four in it or fewer. Film, 6 Dec, late.)
      if (left >= 5 && Math.abs(m.score[0] - m.score[1]) <= 4) this.replayDue = { at: now + 4300, tick: t, of: "goal", focus: typeof e.by === "string" ? e.by : undefined, ball: true, pre: 4.4, post: 1.6, rate: 0.55, span: 13, hold: 1100 };
      // (No replay of the goal: the killing that came with it keeps its own.)
      else if (this.replayNext) { this.replayDue = { ...this.replayNext, at: now + 4300 }; this.replayNext = null; }
      // (A rout, but men still there to beat: one quick look at the strike, not none. Five goals of seven were never seen
      // struck, only the ball resting in the net. Critic, 6 Dec, comic-timing round 2, G6.)
      else if (left >= 3) this.replayDue = { at: now + 3600, tick: t, of: "goal", focus: typeof e.by === "string" ? e.by : undefined, ball: true, pre: 2.6, post: 0.8, rate: 0.8, span: 13, hold: 500 };
      return;
    }
    // (The ball going off: the biggest thing in the match, and seen by nobody, the replay of the referee's killing over
    // it. It has its own, whatever was replayed just before. Critic, 6 Dec, round 3.)
    if (e.type === "fb_ball_exploded" && typeof e.x === "number" && typeof e.y === "number") { this.replayDue = { at: now + 3800, tick: t, of: "blast", spot: { x: e.x, y: e.y }, pre: 2.4, post: 2.2, rate: 0.4, span: 15, hold: 900 }; return; }
    if (due?.of === "goal" || due?.of === "blast" || now - this.replay.endedAt < 12000) return;
    if (e.type === "fb_stabbed" && typeof e.on === "string") this.replayDue = { at: now + (e.stays ? 9800 : 5400), tick: t, of: "kill", focus: e.on, pre: 4.2, post: 1.4, rate: 0.42, span: 8, hold: 900 };
    else if (e.type === "fb_headstamp" && e.final && typeof e.on === "string") this.replayDue = { at: now + 4000, tick: t, of: "kill", focus: e.on, pre: 5.2, post: 1, rate: 0.45, span: 8, hold: 900 };
  }
  /** The replay's part of a frame: one due starts, one on runs on. True while one is on (and the match waits). */
  replayStep(dms: number): boolean {
    const due = this.replayDue, pc = this.pc;
    if (!this.replay.on && due && performance.now() >= due.at) {
      // (A story beat on: the replay waits for it rather than going, while what it shows is still kept. The first
      // referee's stabbing was never seen again: the manager's pleas came straight after. Critic, 6 Dec, round 2.)
      // (Not a goal's: the goal has taken the picture from the beat already, and its replay was lost behind the beat. Critic,
      // 6 Dec, round 3: the first goal never shown at all.)
      const beat = !!this.s.stadium!.story?.cur && due.of === "kill" && !this.replayChained;
      if (beat && this.s.tick - due.tick + due.pre * 60 < REPLAY_KEEP - 60) return false;
      this.replayDue = null;
      // (Never over a beat of the story: a scorer with his shorts round his ankles was covered by the replay of his goal,
      // and the booth talked about his shorts over it. Film, 6 Dec. The beat is the better picture: the replay goes.)
      const t = this.s.tick, ok = !!pc?.seated && !beat && !this.sheetKind && !this.callOn && !this.s.stadium!.ending && this.speed > 0 &&
        this.replay.start(this.w, { from: t - due.tick + due.pre * 60, to: Math.max(0, t - due.tick - due.post * 60), rate: due.rate, span: due.span, focus: due.focus, ball: due.ball, spot: due.spot, of: due.of, hold: due.hold });
      if (ok) {
        this.roomSnap = true; $("replayBadge").hidden = false; $("replayBadge").classList.remove("out"); document.body.classList.add("replaying");
        // (The co's word comes two seconds before the moment itself, never in the first second and a half: lines ahead of
        // the picture spoiled it. Critic, 6 Dec, round 3; research, comic-timing.md rule 12.)
        const r = this.replay.on!, f0 = r.frames[0].tick;
        // (The joke about the replay itself, three times a match at most; after that the replay plays to the crowd. Five
        // in one half was a running gag with nowhere to go. Critic, 6 Dec, comic-timing round 2, G9.)
        const ak = due.of === "goal" ? "replay_goal" : "replay_kill", spent = ak === "replay_kill" && this.killAsides >= 3;
        this.replayAside = this.replayChained || spent ? null : { key: ak, at: Math.max(f0 + 1.5 * 60 * r.rate, due.tick - 2 * 60 * r.rate) };
        if (this.replayAside && ak === "replay_kill") this.killAsides++;
        this.boothView?.booth.replay(true, performance.now() / 1000);
      } else if (this.replayChained) { this.replayChained = false; this.boothView?.booth.replay(false, performance.now() / 1000); }
    }
    if (!this.replay.on) return false;
    const ra = this.replayAside;
    if (ra && this.replay.on.t >= ra.at) { this.replayAside = null; this.boothView?.aside(ra.key, 2); }
    this.broadcast.shift(dms);
    if (!this.replay.advance(dms) || !pc?.seated) {
      this.replay.on = null; this.replayAside = null;
      const nx = this.replayNext; this.replayNext = null;
      if (nx && pc?.seated) { this.replayDue = { ...nx, at: performance.now() }; this.replayChained = true; return false; }
      this.replayChained = false;
      this.boothView?.booth.replay(false, performance.now() / 1000);
      // (Back on the wide, held, before anything else: research rule 8.)
      this.broadcast.quiet(performance.now(), 3000); this.roomSnap = true;
      const b = $("replayBadge"); b.classList.add("out"); document.body.classList.remove("replaying"); window.setTimeout(() => { if (!this.replay.on) b.hidden = true; }, 350);
      return false;
    }
    return true;
  }
  /** The rest of the frame after the world is drawn: the HUD and the close-ups. */
  frameHud(): void {
    const st = this.s.stadium!;
    if (this.stage && this.probe !== 3) this.probe3D();
    const driving = st.vehicles.bus?.drivenBy === this.pc?.id;
    ($("viewBtn") as HTMLElement).hidden = !driving;
    ($("hornBtn") as HTMLElement).hidden = !driving;
    const inCar = !!st.myCar?.driving && this.pc?.hiddenIn === "car";
    this.audio.engineOn((driving || inCar) && !st.ending, inCar ? st.myCar!.speed * 0.8 : st.vehicles.bus?.speed ?? 0);
    if (st.horse?.rider === this.pc?.id && st.horse!.speed > 3) this.audio.play("hooves", 0.25 + st.horse!.speed / 20, { minGap: 2.6 });
    if (this.inCab()) this.d3.draw(this.s, this.driveView, this.scale.width / DPR, this.scale.height / DPR, (a) => this.styleOf(a), this.pc.drive?.steer ?? 0, this.cameras.main.zoom, DPR);
    else { this.d3.hide(); this.d3.hideSpeed(); }
    this.drawHud();
    this.hands.step();
    if (this.scoped && (!this.pc || !rifleOf(this.w, this.pc) || this.pc.heldBy || this.pc.downUntil > this.s.tick + 30)) this.exitScope();
    if (this.fp.on && this.pc) this.drawFirstPerson();
    if (this.scoped) { const r = $("scope").querySelector<HTMLElement>(".reticle"); if (r) r.style.transform = `translate(-50%, calc(-50% + ${this.scopePitch.toFixed(1)}px))`; this.scopePitch *= 0.9; }
    this.stepCine();
    for (const g of this.guts) this.placeGuts(g); this.stepPopups();
    this.stepHandovers();
    if ((this.s.tick & 15) === 0) this.updateCrowd();
    if (this.pc) { const ar = areaAt(this.pc.x, this.pc.y).id; this.hole.update(holeState(this.w), inCubicle(this.pc) && !this.pc.hiddenIn && !st.ending, ar === "pub_cubicle" || ar === "pub_toilet", this.cameras.main.zoom); }
  }

  toggleFirstPerson(): void {
    const on = !this.fp.on;
    this.fp.show(on);
    this.cameras.main.setVisible(!on);
    $("fpBtn").classList.toggle("on", on);
    // In first person the button's the way back out; otherwise it lives in the menu.
    $("fpBtn").hidden = !on || this.scoped || !EXTRAS;
  }

  // ---------- Held in the security office, side on ----------
  detain: Detain | null = null;
  chiefActor(): Actor | undefined { return Object.values(this.s.actors).find((a) => a.npc?.job === "chief"); }
  updateDetain() {
    const st = this.s.stadium!;
    if (!st.detainedUntil && !this.detain) return;
    if (!this.detain) this.detain = new Detain({
      figure: (who, right) => {
        const a = who === "pc" ? this.pc : this.chiefActor(); if (!a) return null;
        const { base, rc } = this.spriteFor(a), tk = `${this.bank.variant(base, rc)}-rot`;
        if (!this.textures.exists(tk)) return null;
        const fr = this.textures.getFrame(tk, dirIndex(right ? 0 : Math.PI));
        return { img: fr.source.image as CanvasImageSource, sx: fr.cutX, sy: fr.cutY, sw: fr.cutWidth, sh: fr.cutHeight, foot: feetOf(base) };
      },
      state: () => {
        const s = this.s, st2 = s.stadium!, ch = this.chiefActor();
        return { held: !!st2.detainedUntil && !st2.ending, left: Math.max(0, (st2.detainedUntil - s.tick) / 60), police: !!st2.policeCalled, chief: ch ? personName(ch) : "Security", chiefUp: !!ch && !ch.dead && ch.downUntil <= s.tick && !ch.hiddenIn, money: this.pc.money, frock: inDragSim(this.w, this.pc) };
      },
      bribe: () => {
        const ch = this.chiefActor(); if (!ch) return;
        const amount = Math.min(this.pc.money, 60);
        const r = dispatch(this.w, { verb: "bribe", actor: this.pc.id, target: { k: "actor", id: ch.id }, amount });
        if (!r.ok) this.detain?.line(r.reason === "too far" ? "Come here and say that." : r.reason ?? "No.");
      },
      talk: () => { const ch = this.chiefActor(); if (ch) { const r = dispatch(this.w, { verb: "talk", actor: this.pc.id, target: { k: "actor", id: ch.id } }); if (!r.ok) this.detain?.line("I'm not talking to you from there."); } },
      getUp: () => this.hint("Up you get. He's watching the door."),
    });
    this.detain.update();
  }

  // ---------- The drain, side on ----------
  drain: Drain | null = null;
  drainFrom: number | null = null;
  startDrain() {
    if (!this.drain) this.drain = new Drain({
      grozz: () => {
        const pc = this.pc; if (!pc) return null;
        const { base, rc } = this.spriteFor(pc), tk = `${this.bank.variant(base, rc)}-rot`;
        if (!this.textures.exists(tk)) return null;
        const fr = this.textures.getFrame(tk, dirIndex(0));
        return { img: fr.source.image as CanvasImageSource, sx: fr.cutX, sy: fr.cutY, sw: fr.cutWidth, sh: fr.cutHeight, foot: feetOf(base) };
      },
      play: (c, v) => this.audio.play(c as Clip, v ?? 1, { minGap: 0.05 }),
      bark: (t) => { const h = $("hint"); h.hidden = false; h.textContent = t; clearTimeout(this.hintTimer); this.hintTimer = window.setTimeout(() => { h.hidden = true; }, 1800); },
      wallet: () => { dispatch(this.w, { verb: "drainwallet", actor: this.pc.id }); },
      done: () => { if (this.drainFrom !== null) { this.setSpeed(this.drainFrom); this.drainFrom = null; } },
    });
    if (this.drain.open) return;
    this.closeSheet(); this.closeRing();
    this.drainFrom = this.speed || 1; this.setSpeed(0);
    this.drain.start();
  }

  // ---------- The VAR room (football/varraid.ts) ----------
  varRoom: VarRoom | null = null;
  varMan = "";
  startVarRoom(by: string) {
    const man = this.s.actors[by];
    if (!man || this.callOn || this.drain?.open) return;
    const sheetOf = (who: "man" | "off", sheet: string): { tk: string; cols: number } | null => {
      const key = who === "man" ? (() => { const a = this.s.actors[this.varMan]; if (!a) return ""; const { base, rc } = this.spriteFor(a); return this.bank.variant(base, rc); })() : this.bank.variant("suit" as any, {});
      if (!key || !this.bank.sheetReady(key, sheet, true)) return null;
      const tk = `${key}-${sheet}`; if (!this.textures.exists(tk)) return null;
      const src = this.textures.get(tk).getSourceImage() as HTMLImageElement;
      return { tk, cols: Math.max(1, Math.round(src.width / 88)) };
    };
    this.varMan = by;
    // (Fetch his sheets now, so they're there when he comes through the door.)
    for (const k of ["walk", "stab", "rot"]) sheetOf("man", k);
    for (const k of ["rot", "fall"]) sheetOf("off", k);
    if (!this.varRoom) this.varRoom = new VarRoom({
      cell: (who, sheet, dir, frame) => {
        const sh = sheetOf(who, sheet); if (!sh) return null;
        const fr = this.textures.getFrame(sh.tk, sheet === "rot" ? dir : dir * sh.cols + Math.min(frame, sh.cols - 1));
        if (!fr) return null;
        return { img: fr.source.image as CanvasImageSource, sx: fr.cutX, sy: fr.cutY, sw: fr.cutWidth, sh: fr.cutHeight };
      },
      frames: (who, sheet) => sheetOf(who, sheet)?.cols ?? 1,
      play: (c, v) => this.audio.play(c as Clip, v ?? 1, { minGap: 0.05 }),
      done: () => {},
    });
    if (this.speed > 1) this.setSpeed(1);
    this.varRoom.start(man.name);
  }

  // ---------- The rifle ----------
  roofHinted = false;
  talkedTo: { id: string; at: number } | null = null;
  /** Told once what a raised guard means (the "blocked" event). */
  private toldGuard = false;
  /** An urgent hint is up till then: ordinary ones wait their turn. */
  hintHold = 0;
  fixHinted = false;
  scoped = false;
  scopeOwnFp = false;
  steadyFrom = 0;
  scopePitch = 0;
  enterScope() {
    const pc = this.pc;
    if (!pc || !rifleOf(this.w, pc)) return;
    this.closeSheet(); this.closeRing();
    this.scoped = true;
    this.scopeOwnFp = !this.fp.on;
    if (!this.fp.on) this.toggleFirstPerson();
    this.fp.fov = 0.3; this.fp.far = 85; this.fp.eye = 1.62 + roofHeight(pc);
    $("scope").hidden = false;
    this.scopeAmmo();
    this.audio.play("pickup", 0.7, { rate: 0.7 });
  }
  exitScope() {
    if (!this.scoped) return;
    this.scoped = false; this.steadyFrom = 0;
    this.fp.fov = Math.PI / 2.6; this.fp.far = 40; this.fp.eye = 1.62;
    if (this.scopeOwnFp && this.fp.on) this.toggleFirstPerson();
    $("scope").hidden = true;
  }
  scopeAmmo() { const g = this.pc && rifleOf(this.w, this.pc); $("scopeAmmo").textContent = g ? `${"▮".repeat(g.ammo ?? 3)}${"▯".repeat(3 - (g.ammo ?? 3))}` : ""; }
  /** Fire down the middle of the scope: whoever's under the crosshair (or nobody). */
  fire() {
    const s = this.s, pc = this.pc;
    if (!this.scoped || !pc) return;
    let best: Actor | null = null, bd = RIFLE_RANGE;
    for (const id in s.actors) {
      const a = s.actors[id];
      if (a === pc || a.hiddenIn || a.dead || (a.fb && a.fb.status === "gone")) continue;
      const dx = a.x - pc.x, dy = a.y - pc.y, d = Math.hypot(dx, dy);
      if (d > bd || d < 1) continue;
      const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - pc.facing), Math.cos(Math.atan2(dy, dx) - pc.facing)));
      // Half a body's width either side of the crosshair, at that range.
      if (off < Math.atan(0.32 / d)) { best = a; bd = d; }
    }
    const r = dispatch(this.w, { verb: "shoot", actor: pc.id, target: best ? { k: "actor", id: best.id } : undefined });
    if (!r.ok) { this.hint(r.reason ?? ""); this.audio.play("nope", 0.6); return; }
    this.audio.play("gunshot", 1, { minGap: 0.05 });
    pc.facing += (Math.random() - 0.5) * 0.03; this.scopePitch = -18;
    const fl = $("scopeFlash"); fl.classList.remove("on"); void fl.offsetWidth; fl.classList.add("on");
    this.scopeAmmo();
    if (best?.dead) this.hint(`${personName(best)}. Down.`);
    else this.hint("Missed.");
  }

  /** Everyone and everything near you, as billboards for the first-person view. */
  drawFirstPerson(): void {
    const s = this.s, pc = this.pc, out: FpSprite[] = [];
    const tex = (key: string) => (this.textures.exists(key) ? (this.textures.get(key).getSourceImage() as HTMLCanvasElement) : null);
    for (const id in s.actors) {
      const a = s.actors[id];
      const far = this.fp.far;
      if (a === pc || a.hiddenIn || (a.fb && a.fb.status === "gone") || Math.abs(a.x - pc.x) > far || Math.abs(a.y - pc.y) > far) continue;
      if (a.npc?.job === "dog") continue;
      const { base, rc } = this.spriteFor(a);
      if (!this.bank.has(base)) continue;
      const key = this.bank.variant(base, rc), cell = cellOf(base);
      const toMe = Math.atan2(pc.y - a.y, pc.x - a.x), di = dirIndex(Math.PI / 2 + (a.facing - toMe));
      const down = a.dead || a.downUntil > s.tick;
      const fall = this.bank.sheetReady(key, "fall") ? tex(`${key}-fall`) : null, walk = this.bank.sheetReady(key, "walk") ? tex(`${key}-walk`) : null, moving = Math.hypot(a.vx, a.vy) > 0.4;
      let img = tex(`${key}-rot`)!, sx = di * cell, sy = 0;
      if (down && fall) { const n = Math.round(fall.width / cell); img = fall; sx = (n - 1) * cell; sy = di * cell; }
      else if (moving && walk) { const n = Math.round(walk.width / cell); img = walk; sx = (Math.floor(s.tick * 0.15) % n) * cell; sy = di * cell; }
      out.push({ x: a.x, y: a.y, img, sx, sy, sw: cell, sh: a.seated ? 52 : cell, mh: (a.seated ? 52 : cell) / 32, footFrac: a.seated ? 0.95 : feetOf(base) / cell });
    }
    for (const p of this.placed.list) {
      const meta = this.world.base[p.key], im = tex(`k-${p.key}`);
      if (!meta || !im || p.flat || Math.abs(p.x - pc.x) > 40 || Math.abs(p.y - pc.y) > 40) continue;
      out.push({ x: p.x, y: p.y, img: im, sx: 0, sy: 0, sw: im.width, sh: im.height, mh: im.height / 32, footFrac: meta.foot / im.height });
    }
    // The seated crowd, from the stand atlas (only the near ones: there are thousands).
    const opp = s.match!.teams[1], atlas = tex(`crowd3-${opp.short}`);
    if (atlas) for (const c of this.crowdImgs) {
      if (Math.abs(c.x - pc.x) > 26 || Math.abs(c.wy - pc.y) > 26) continue;
      const fr = Number(c.im.frame.name), col = fr % CROWD_COLS, row = Math.floor(fr / CROWD_COLS);
      out.push({ x: c.x, y: c.wy, img: atlas, sx: col * CELL, sy: row * 52, sw: CELL, sh: 52, mh: 52 / 32, footFrac: 46 / 52, cheap: true });
    }
    const here = areaAt(pc.x, pc.y), hand = pc.hand ? tex(`ico-${s.items[pc.hand].def}`) : null;
    this.fp.draw(s, pc, out, !!here.outside || !!here.pitch || !!here.seats, VENUE.id, hand);
  }

  /** Behind the wheel, in one of the 3D views? */
  inCab(): boolean { return this.s.stadium!.vehicles.bus?.drivenBy === this.pc?.id && this.driveView !== "map"; }

  // ---------- Floating words over people ("KO!", "+£20") ----------
  popups: { x: number; y: number; text: string; colour: string; at: number; obj: Phaser.GameObjects.Text }[] = [];
  popup(x: number, y: number, text: string, colour = "#ffffff"): void {
    const obj = this.add.text(0, 0, text, { fontFamily: FONT_POP, fontStyle: "800", fontSize: `${Math.round(20 * DPR)}px`, color: colour, stroke: "#0b0d10", strokeThickness: Math.round(4 * DPR) })
      .setOrigin(0.5, 1).setDepth(1e7 + 2);
    this.popups.push({ x, y, text, colour, at: performance.now(), obj });
  }
  stepPopups(): void {
    const now = performance.now(), P = this.P, z = this.cameras.main.zoom;
    this.popups = this.popups.filter((p) => {
      const t = (now - p.at) / 1100;
      if (t >= 1) { p.obj.destroy(); return false; }
      const pop = t < 0.12 ? 0.6 + t * 4 : 1;
      p.obj.setPosition(P.sx(p.x, p.y), P.sy(p.x, p.y, 2.2) - t * 30).setScale(pop / z).setAlpha(t > 0.7 ? (1 - t) / 0.3 : 1);
      return true;
    });
  }

  // ---------- A thing passed from hand to hand, and a blade carried ----------
  handovers: { from: string; to: string; def: string; at: number; obj: Phaser.GameObjects.Image | null }[] = [];
  blades = new Map<string, Phaser.GameObjects.Image>();
  /** A dark copy just behind each, a little bigger: its outline against the grass and the shirt. */
  bladeBacks = new Map<string, Phaser.GameObjects.Image>();
  stepHandovers(): void {
    const now = performance.now(), P = this.P, z = this.cameras.main.zoom, s = this.s;
    const key = (d: string) => (this.textures.exists(`icoW-${d}`) ? `icoW-${d}` : this.textures.exists(`ico-${d}`) ? `ico-${d}` : null);
    this.handovers = this.handovers.filter((h) => {
      const t = (now - h.at) / 900, a = s.actors[h.from], b = s.actors[h.to], k = key(h.def);
      if (t >= 1 || !a || !b || !k) { h.obj?.destroy(); if (t >= 1 && b) { this.popup(b.x, b.y, "✦", "#eef6ff"); this.flashAt.set(h.to, now); } return false; }
      h.obj ??= this.add.image(0, 0, k).setDepth(1e7 + 1);
      // From his hand to the other man's, in a short lift: chest height, up a little, chest height.
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, x = a.x + (b.x - a.x) * e, y = a.y + (b.y - a.y) * e, hgt = 1.15 + Math.sin(Math.PI * e) * 0.7;
      h.obj.setPosition(P.sx(x, y), P.sy(x, y, hgt)).setScale((46 * DPR) / z / Math.max(1, h.obj.width)).setAngle(-35 + 250 * e);
      return true;
    });
    // A footballer carrying a weapon: it is in his hand for all to see until it's used or gone. (Only a knife was
    // drawn: given a knife, a wrench and a hammer, the owner saw one armed man on the pitch, not three. 5 Dec.)
    const seen = new Set<string>();
    for (const id in s.actors) {
      const a = s.actors[id];
      if (!a.fb || a.dead || a.hiddenIn || !a.hand || this.handovers.some((h) => h.to === id)) continue;
      const it = s.items[a.hand]; if (!it || !hasProp(it, "weapon")) continue;
      const k = key(it.def); if (!k) continue;
      // (Mid-blow his own animation has the weapon in it: the one in his hand is not drawn as well.)
      const tk = this.spritePool.get(id)?.texture.key ?? "";
      if (BLOWS.some((b) => tk.endsWith(`-${b}`))) continue;
      let im = this.blades.get(id);
      if (!im) { im = this.add.image(0, 0, k).setDepth(1e7); this.blades.set(id, im); }
      else if (im.texture.key !== k) im.setTexture(k);
      let bk = this.bladeBacks.get(id);
      if (!bk) { bk = this.add.image(0, 0, k).setDepth(1e7 - 1).setTint(0x101010); this.bladeBacks.set(id, bk); }
      else if (bk.texture.key !== k) bk.setTexture(k);
      // (Steel glints; a chair or a pole doesn't. The long things are drawn bigger.)
      const metal = ["knife", "hammer", "wrench"].includes(it.def), size = HELD_SIZE[it.def] ?? 34;
      // (In his hand at his size, not a fixed size on the screen: from the seat a 34-pixel hammer was bigger than the man
      // carrying it. Running, it hangs at his side, pointing down. Owner, 6 Dec: "the England players have large weapon
      // sprites overlaid when they're running, it looks awkward".)
      const run = Math.hypot(a.vx ?? 0, a.vy ?? 0) > 2.4, right = Math.cos(a.facing) >= 0;
      const glint = metal ? 0.75 + 0.25 * Math.sin(now / 160) : 1;
      // (In the hand on the side of him the picture can see, out from his body at the hip: drawn over his back it was a
      // grey smudge on a white shirt. Critic, 6 Dec, round 2.)
      const sx = P.sx(a.x, a.y) + (right ? 1 : -1) * P.S * (run ? 0.42 : 0.36), sy = P.sy(a.x, a.y, run ? 0.62 : 0.85);
      // (And never smaller than a fingernail on the phone: at the man's size, from the seat, it was a few grey pixels and
      // nobody could tell he was armed. Critic, 6 Dec, round 2.)
      const px = Math.min((size * DPR) / z, Math.max((13 * DPR * (size / 34)) / z, P.S * 0.62 * (size / 34) * (run ? 0.8 : 1)));
      const ang = run ? (right ? 150 : -150) : right ? 55 : -55, sc = px / Math.max(1, im.width);
      im.setPosition(sx, sy).setScale(sc).setAngle(ang).setAlpha(glint).setVisible(true);
      bk.setPosition(sx, sy).setScale(sc * 1.22).setAngle(ang).setAlpha(0.85).setVisible(true);
      seen.add(id);
    }
    for (const [id, im] of this.blades) if (!seen.has(id)) { im.destroy(); this.blades.delete(id); }
    for (const [id, im] of this.bladeBacks) if (!seen.has(id)) { im.destroy(); this.bladeBacks.delete(id); }
  }

  // ---------- Violence: hit-stop, shake, flash, spray ----------
  /** Camera trauma (0-1): the shake is trauma squared, and it drains away. */
  trauma = 0;
  /** Blood in the air, metres; it lands as spots that stay. */
  drops: { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; c?: number }[] = [];
  /** Pools spreading under the badly hurt. */
  pools: { x: number; y: number; r: number; max: number; grow: number; milk?: boolean; seen?: boolean; t?: number; baked?: boolean }[] = [];
  /** Blood that has landed, kept off the ground for as long as a replay can reach back (then painted in for good), so
   *  that a killing's replay does not show the blood before the blow. Owner, 6 Dec: "Fix it all". */
  spat: { x: number; y: number; w: number; h: number; c: number; t: number }[] = [];
  /** Shown in this picture: anything from no later than the replay's moment, or everything when no replay is on. */
  private goreShown(t: number | undefined): boolean { const r = this.replay.on; return !r || (t !== undefined && t <= r.t); }
  /** White flash on a sprite (ms timestamp), and the attacker's lunge. */
  flashAt = new Map<string, number>();
  /** When each manager went down on his knees (story_pleas), and when each man set off for his burger (story_burgers_go). */
  pleadAt = new Map<string, number>();
  /** When he got to the touchline and went down (the plead plays from there, not from when he set off). */
  pleadDown = new Map<string, number>();
  burgerMen = new Map<string, number>();
  /** The whole ground booing (a kiss in the centre circle) until this time: the jeering faces in the crowd's atlas. */
  crowdBooUntil = 0;
  /** A blow under way: which way, since when, and (his own, with a weapon) that weapon's blow, kept to the end of it
   *  even if the weapon goes to pieces on landing. */
  lunge = new Map<string, { dx: number; dy: number; at: number; wb?: { sheet: string; ms: number; land: number } | null }>();
  burst: { x: number; y: number; at: number; k: number } | null = null;
  decalG!: Phaser.GameObjects.Graphics;
  kick = { x: 0, y: 0 };
  pcHidden = false;
  bubbleG: Phaser.GameObjects.Graphics | null = null;
  flashesUntil = 0;
  hole!: HoleView;
  fp!: FirstPerson;
  fx!: Fx;
  pursuers: Actor[] = [];
  /** A cinematic moment: letterbox, a push-in on a point (or a long lead ahead), slow motion. */
  cine: { until: number; focus: { x: number; y: number } | null; lead: { x: number; y: number } | null; zoomAdd: number } | null = null;
  cineDone = new Set<string>();
  wasInDoor = false;
  keyHeldAt = 0;
  pcLine: { text: string; until: number } | null = null;
  lastBark = 0; barked: string[] = []; barkedEver = new Set<string>();
  dragFor: unknown = null; dragSaid = new Set<string>(); dragSince = 0; dragAt = -1e9;
  /** The player mouths off: a voiced line from one pool, with a bubble over his head. */
  bark(kind: string, chance = 1, force = false, first = false): void {
    const now = performance.now(), pool = PC_LINES[kind];
    // Not every punch gets a line: one in three, five seconds apart, and never one of his last three.
    if (!pool?.length || (!force && (now - this.lastBark < 5000 || Math.random() > chance * 0.5))) return;
    if (force && now - this.lastBark < 1200) return;
    let pickI = first ? 0 : Math.floor(Math.random() * pool.length);
    for (let k = 0; k < pool.length && this.barked.includes(pool[pickI][0]); k++) pickI = (pickI + 1) % pool.length;
    // (In the story he says a thing once: "Stay down, you mug!" and three others came round twice in six minutes.
    // Critic, 10 Dec. When a pool is used up he says nothing, and the blow says it.)
    if (this.jobs) { for (let k = 0; k < pool.length && this.barkedEver.has(pool[pickI][0]); k++) pickI = (pickI + 1) % pool.length; if (this.barkedEver.has(pool[pickI][0])) return; this.barkedEver.add(pool[pickI][0]); }
    const [text, clip] = pool[pickI];
    this.barked.push(text); if (this.barked.length > Math.min(3, pool.length - 1)) this.barked.shift();
    this.lastBark = now;
    this.pcLine = { text, until: now + Math.max(1700, text.length * 50) }; // (long enough to read a long one)
    // (In a dress or a wig too: his own voice, owner 4 Dec. The strained lady's takes are no longer used.)
    this.audio.play(clip as Clip, kind === "takedown" ? 0.7 : 1, { minGap: 0.2 });
  }
  inDrag(): boolean {
    const pc = this.pc, s = this.s;
    return !!pc && Object.values(pc.worn).some((id) => id && ["dress", "wig", "long_wig"].includes(s.items[id]?.def));
  }
  canopy: Phaser.GameObjects.Image | null = null;
  sewageSaid = false;
  /** How far above the ground someone is drawn, in metres. */
  liftOf(a: Actor): number {
    // Kept within a screen of the ground (the camera follows your feet): the shadow tells the height.
    if (a.roof) { const r = roofOf(a); return r ? this.roofLift(r, a.y) : roofHeight(a); }
    if (a.bike) return 0.3; // up on the saddle
    if (a.fb?.lying !== undefined && stretcherOf(this.w, a.id)?.phase === "carry") return STRETCHER_Z; // carried off (stretchers.ts)
    if (a.chute) { const c = a.chute, k = Math.min(1, (this.s.tick - c.t0) / (c.t1 - c.t0)); return 8 * (1 - k * k); }
    if (a.fb) { const th = ballsThrown(this, a.id); if (th && th.lift > 0) return th.lift; } // (thrown by the exploding ball)
    if (a.fb) { const pl = prepLift(this.s, a); if (pl > 0) return pl + (this.stage?.world?.standLift(a.x, a.y) ?? 0); } // (springs, the routine: prepView.ts)
    return this.stage?.world?.standLift(a.x, a.y) ?? 0; // up on the 3D world's terracing (0 anywhere else, and in 2D)
  }
  /** How high to draw someone (or something) standing on this roof at depth y. A painted building's
   *  roof is a band partway down its picture (the fronts are drawn much taller than the footprint's
   *  height), so the back of the roof maps to the top of that band and the eaves to its bottom: you
   *  stand on the slates wherever you are, about 6 m up at the back of the pub and 10 at the front. */
  roofLift(r: Roof, y: number): number {
    const up3 = this.stage?.world?.roofLift(r.id, y);
    if (up3 !== null && up3 !== undefined) return up3;
    const b = this.blds.find((x) => x.id === r.id);
    if (!b || !r.band || !this.textures.exists(`bldc-${VENUE.id}-${b.id}`)) return r.h;
    const T = b.rect.y1 - b.rect.y0 + b.height, t = Math.max(0, Math.min(1, (y - r.y0 - 0.3) / Math.max(0.1, r.y1 - r.y0 - 0.6)));
    const at = b.rect.y1 - T + (r.band[0] + 0.035 + t * (r.band[1] - r.band[0] - 0.055)) * T;
    return y - at;
  }
  /** Up on a roof: everything below it dimmed (it's a long way down), the roof you're on left clear,
   *  and its edge picked out, so you can see where the drop is. */
  roofView(g: Phaser.GameObjects.Graphics, r: Roof, k: number) {
    const P = this.P, v = this.cameras.main.worldView, pad = 40, V = (ps: { x: number; y: number }[]) => ps.map((q) => new Phaser.Math.Vector2(q.x, q.y));
    const at = (x: number, y: number) => ({ x: P.sx(x, y), y: P.sy(x, y) - this.roofLift(r, y) * P.S });
    const yb = r.y0 + 0.3, yf = r.y1 - 0.3, [bx0, bx1] = roofSpan(r, yb), [fx0, fx1] = roofSpan(r, yf);
    const TL = at(bx0 - 0.5, yb), TR = at(bx1 + 0.5, yb), BL = at(fx0 - 0.5, yf), BR = at(fx1 + 0.5, yf);
    const L = v.x - pad, R = v.right + pad, T = v.y - pad, B = v.bottom + pad, top = Math.min(TL.y, TR.y) - 6, bot = Math.max(BL.y, BR.y) + 4;
    g.fillStyle(0x05070c, 0.42 * k);
    g.fillRect(L, T, R - L, top - T); g.fillRect(L, bot, R - L, B - bot);
    g.fillPoints(V([{ x: L, y: top }, { x: TL.x, y: top }, { x: BL.x, y: bot }, { x: L, y: bot }]), true);
    g.fillPoints(V([{ x: TR.x, y: top }, { x: R, y: top }, { x: R, y: bot }, { x: BR.x, y: bot }]), true);
    g.lineStyle(2, 0xfff1c4, 0.35 * k).strokePoints(V([{ x: TL.x, y: top }, { x: TR.x, y: top }, { x: BR.x, y: bot }, { x: BL.x, y: bot }]), true);
  }
  roofDimK = 0;
  tele: { pts: { x: number; y: number }[]; until: number } | null = null;
  quietG!: Phaser.GameObjects.Graphics;
  /** Things lying in the world get a dark one-pixel outline (the report: outline characters and the props
   *  that matter, never the scenery), so a pie on the pavement reads as a thing, not a speck. */
  outlineIcons(): void {
    for (const k of ICONS) {
      const src = `ico-${k}`, key = `icoW-${k}`;
      if (!this.textures.exists(src) || this.textures.exists(key)) continue;
      const img = this.textures.get(src).getSourceImage() as HTMLImageElement, w = img.width + 4, h = img.height + 4;
      const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      const cx = cv.getContext("2d")!;
      // The silhouette, dark, stamped round the edges two pixels out (one art pixel at half size)...
      const sil = document.createElement("canvas"); sil.width = w; sil.height = h;
      const sx = sil.getContext("2d")!;
      sx.drawImage(img, 2, 2); sx.globalCompositeOperation = "source-in"; sx.fillStyle = "#16130f"; sx.fillRect(0, 0, w, h);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dx * dx + dy * dy <= 5) cx.drawImage(sil, dx, dy);
      // ...then the picture on top.
      cx.drawImage(img, 2, 2);
      this.textures.addCanvas(key, cv);
    }
  }
  quiet = !location.search.includes("loud");
  whyIcons = new Map<string, Phaser.GameObjects.Image>();
  /** A link lands: a nudge of the camera if it's close, a pip at the screen edge if it isn't, and what it teaches. */
  edgePips: { x: number; y: number; text: string; until: number }[] = [];
  edgeG?: Phaser.GameObjects.Graphics;
  edgeT: Phaser.GameObjects.Text[] = [];
  chainSeen(e: any): void {
    const pc = this.pc, now = performance.now();
    if (!pc || e.x === undefined) return;
    const d = Math.hypot(e.x - pc.x, e.y - pc.y), v = this.cameras.main.worldView, P = this.P;
    const sx = P.sx(e.x, e.y), sy = P.sy(e.x, e.y), on = sx > v.x + 20 && sx < v.right - 20 && sy > v.y + 60 && sy < v.bottom - 40;
    if (on || d < 9) { if (!this.lookAt || now > this.lookAt.until - 700) this.lookAt = { x: e.x, y: e.y, until: now + 1300 }; }
    else if (d < 140) { const last: string = e.links[e.links.length - 1] ?? ""; this.edgePips.push({ x: e.x, y: e.y, text: pipWords(last), until: now + 2400 }); if (this.edgePips.length > 3) this.edgePips.shift(); }
    // What it teaches, once, and only when you saw it happen.
    if (!on && d > 12) return;
    const rule: string = e.rule;
    if (rule === "custody") setTimeout(() => this.ruleCard("custody", "People go after their own things.", "Kegs, flasks, passes, boots: move what's somebody's and he'll leave what he's doing to get it back. Take it where he can't see and he'll search, then report it."), 1400);
    else if (rule === "attraction") setTimeout(() => this.ruleCard("attraction", "A scene pulls a crowd. And a camera.", "Anything worth a look brings the reporter running, and leaves what he was stood by. Smells and queues pull people too."), 1400);
    else if (rule === "grievance") setTimeout(() => this.ruleCard("grievance", "People remember who wronged them.", "They won't talk or trade with him, and when the two meet they have it out. That includes you."), 1400);
    else if (rule === "need") setTimeout(() => this.ruleCard("need", "A pint in means a trip out.", "Whoever drinks has to go, soon. If it was off, now."), 1400);
    else if (rule === "capacity") setTimeout(() => this.ruleCard("capacity", "A place only holds so many.", "Shut it, or fill it, and the rest queue. A queue that long ends up the wall."), 1400);
    else if (rule === "authority") setTimeout(() => this.ruleCard("authority", "People do what they're told. By the right hat.", "Look like you outrank them and they go. They work it out later, and remember."), 1400);
    else if (rule === "recognition") setTimeout(() => this.ruleCard("recognition", "It's what's on the record that counts.", "Hand something in and, officially, you found it. The owner still has to go and get it."), 1400);
    else if (rule === "process" && e.links.length >= 6) setTimeout(() => this.ruleCard("process", "What goes in comes out. Later.", "Change what a line carries and everyone downstream gets it, for as long as it runs."), 1400);
  }
  drawEdgePips(): void {
    const now = performance.now(), cam = this.cameras.main, v = cam.worldView, P = this.P, px = DPR / cam.zoom;
    if (!this.edgeG) this.edgeG = this.add.graphics().setDepth(1e7 + 2);
    const g = this.edgeG.clear();
    this.edgePips = this.edgePips.filter((p) => p.until > now);
    this.edgeT.forEach((t) => t.setVisible(false));
    // (Not inside a cut-away: it has the screen, and its caption is the one piece of writing.)
    if (this.sceneOn || this.cine) return;
    this.edgePips.forEach((p, i) => {
      const cx = v.centerX, cy = v.centerY, dx = P.sx(p.x, p.y) - cx, dy = P.sy(p.x, p.y) - cy;
      const hw = v.width / 2 - 26 * px, hh = v.height / 2 - 90 * px, k = Math.min(hw / Math.max(1, Math.abs(dx)), hh / Math.max(1, Math.abs(dy)));
      if (k >= 1) return; // it's on screen now
      const x = cx + dx * k, y = cy + dy * k, a = Math.atan2(dy, dx), pulse = 0.6 + 0.4 * Math.sin(now / 110);
      g.fillStyle(0x000000, 0.75).fillCircle(x, y, 11 * px);
      g.fillStyle(0xf2c94c, pulse).fillTriangle(x + Math.cos(a) * 9 * px, y + Math.sin(a) * 9 * px, x + Math.cos(a + 2.5) * 7 * px, y + Math.sin(a + 2.5) * 7 * px, x + Math.cos(a - 2.5) * 7 * px, y + Math.sin(a - 2.5) * 7 * px);
      let t = this.edgeT[i];
      if (!t) { t = this.add.text(0, 0, "", { fontFamily: "system-ui, sans-serif", fontStyle: "bold", fontSize: "11px", color: "#f6f3ea", backgroundColor: "#000000c0", padding: { x: 4, y: 2 } }).setDepth(1e7 + 2).setResolution(2); this.edgeT[i] = t; }
      const left = dx < 0;
      // (The arrow always; its words only when nothing else is being said.)
      t.setText(p.text).setOrigin(left ? 0 : 1, 0.5).setScale(px).setPosition(x + (left ? 15 : -15) * px, y).setVisible(!this.hands.slotBusy && this.talkN === 0 && $("chainStrap").hidden === true);
    });
  }
  /** Taking a man's face off, at the length it deserves: close in, the wrong knife, six goes at it, a pool
   *  that keeps spreading, the thing coming away like a wet sock, and Grozz pleased with it. Grim on
   *  purpose, and played completely straight. */
  flayScene(e: any): void {
    const who = this.s.actors[e.who], pc = this.pc, a = this.audio;
    if (!who || !pc) return;
    const ms = e.secs * 1000, face = e.part === "face", strokes = face ? 6 : 4, cutMs = ms * (face ? 0.62 : 0.8);
    if (this.speed > 1) this.setSpeed(1);
    this.startCine(ms + 500, { focus: { x: (who.x + pc.x) / 2, y: (who.y + pc.y) / 2 }, zoomAdd: 1, caption: "" });
    this.pools.push({ x: who.x, y: who.y + 0.1, r: 0.15, max: face ? 1.7 : 1.1, grow: 0.3 });
    const dx = Math.sign(pc.x - who.x) || 1;
    for (let i = 0; i < strokes; i++) setTimeout(() => {
      a.play("saw_flesh" as Clip, 0.9, { rate: 0.85 + (i % 3) * 0.12 });
      this.spray(who.x, who.y, 0.35, (i % 2 ? -1 : 1) * dx, -0.4 + Math.random() * 0.8, 9 + i * 3, 0.9 + i * 0.12);
      this.cameras.main.shake(140, 0.0025 + i * 0.0006);
      this.buzz(18);
    }, 250 + i * (cutMs / strokes));
    if (face) {
      setTimeout(() => { this.pcLine = { text: "Hold still. Well. You know.", until: performance.now() + 1700 }; }, cutMs * 0.45);
      // It comes away.
      setTimeout(() => {
        a.play("peel_face" as Clip, 1);
        this.spray(who.x, who.y, 0.4, dx, -0.2, 34, 1.6);
        this.cameras.main.shake(320, 0.005);
        this.peel = { x0: who.x, y0: who.y, t0: performance.now(), ms: ms - cutMs - 250 };
      }, cutMs + 200);
      // ("Become him": straight on, and his clothes with it. The face going on is its own two seconds.)
      if (e.become) setTimeout(() => { this.peel = null; this.maskOn(); if (e.got?.length) setTimeout(() => this.hint(`You're ${e.name} now. Face and ${e.got.includes("ref_kit") ? "kit" : "clothes"}.`), 2400); }, ms + 150);
      else setTimeout(() => { this.pcLine = { text: pick2(["Lovely bit of face, that.", "Came off like a sock.", "Bit of a shave and that's a keeper."]), until: performance.now() + 2600 }; this.peel = null; }, ms + 150);
    } else setTimeout(() => { this.pcLine = { text: "Hands. Always handy.", until: performance.now() + 2400 }; }, ms + 150);
  }
  peel: { x0: number; y0: number; t0: number; ms: number; to?: string } | null = null;
  /** Putting a face on (WP3): two seconds, close up, played straight. He turns to us, brings the wet thing up,
   *  presses it on too high and crooked, drags it down into place, pulls the lace tight. Blood, a shudder, a
   *  remark. Nobody near him bats an eyelid. The in-between pictures are sprite frames (spriteFor). */
  maskAnim: { t0: number; hold?: number } | null = null;
  maskOn(): void {
    const pc = this.pc, a = this.audio, t0 = performance.now();
    if (!pc) return;
    this.maskAnim = { t0 };
    if (this.speed > 1) this.setSpeed(1);
    this.startCine(2300, { focus: { x: pc.x, y: pc.y }, zoomAdd: 1.2, slow: 0.35, caption: "" });
    this.peel = { x0: pc.x + 0.25, y0: pc.y + 0.05, t0, ms: 520 };
    const at = (ms: number, f: () => void) => setTimeout(() => { if (this.maskAnim?.t0 === t0) f(); }, ms);
    at(60, () => a.play("peel_face" as Clip, 0.9));
    at(520, () => { this.peel = null; a.play("splat", 0.9); this.spray(pc.x, pc.y, 1.55, 0.6, 0.3, 14, 1.0); this.cameras.main.shake(160, 0.004); this.buzz(25); });
    at(900, () => { a.play("saw_flesh" as Clip, 0.7, { rate: 1.3 }); this.spray(pc.x, pc.y, 1.5, -0.5, 0.4, 10, 0.9); this.cameras.main.shake(120, 0.003); });
    at(1250, () => { a.play("splat", 1); this.spray(pc.x, pc.y, 1.45, 0, 0.6, 22, 1.2); this.pools.push({ x: pc.x, y: pc.y + 0.15, r: 0.1, max: 0.6, grow: 0.3 }); this.cameras.main.shake(260, 0.006); this.buzz([30, 40, 30]); });
    at(1500, () => { this.pcLine = { text: pick2(["Fits like a glove.", "Still warm.", "Ooh. Roomy.", "Who's a pretty boy, then.", "Smells of Lynx."]), until: performance.now() + 2600 }; });
    at(2400, () => { this.maskAnim = null; });
  }
  faceG?: Phaser.GameObjects.Graphics;
  /** A worn face, as it would really look: somebody else's, a size too big, the wrong colour, sagging off
   *  the jaw, eye holes with Grozz's own eyes a long way back in them, held on with a bootlace round the
   *  back of his head, still wet at the edges. Nobody in the game ever mentions it. */
  drawFaces(): void {
    if (!this.faceG) this.faceG = this.stage ? (this.stage.paint({ mode: "up", order: 5.2 }) as unknown as Phaser.GameObjects.Graphics) : this.add.graphics().setDepth(9.2e6);
    const g = this.faceG.clear(), s = this.s, P = this.P, u = P.S / 32, now = performance.now();
    const p3 = this.stage ? (g as unknown as Paint3D) : null;
    for (const id in s.actors) {
      const a = s.actors[id], f = a.worn.face ? s.items[a.worn.face] : undefined;
      if (!f || f.def !== "face" || a.hiddenIn || a.dead || a.downUntil > s.tick) continue;
      // Drawn as part of his sprite now (WP3), never floating over it; this is only for the plain figures.
      if (this.useSprites && this.spritePool.has(a.id)) continue;
      p3?.at(a.x, a.y, 0.09); // on his head: hidden by whatever hides him
      const x = P.sx(a.x, a.y), y = headTop(P, a.x, a.y, a.id === s.stadium!.pc ? 1.75 : 1.7) + 9.5 * u - this.liftOf(a) * P.S;
      const skin = SKIN[Math.abs(hash(f.of ?? "x")) % SKIN.length], dull = Phaser.Display.Color.IntegerToColor(skin).darken(18).desaturate(35).color;
      // Which way he's looking, as the screen sees it: toward us, sideways, or away.
      const fy = Math.sin(a.facing), fx = Math.cos(a.facing), away = fy < -0.55, side = !away && Math.abs(fx) > 0.75 ? Math.sign(fx) : 0;
      const sag = Math.sin(now / 900 + x) * 0.5 * u;
      if (away) {
        // From behind: the bootlace, and the edges of it flapping past his ears.
        g.fillStyle(dull, 1).fillRect(x - 8.5 * u, y - 4 * u, 2.5 * u, 8 * u).fillRect(x + 6 * u, y - 4 * u, 2.5 * u, 8 * u);
        g.lineStyle(1.6 * u, 0x1a1208, 1).lineBetween(x - 7 * u, y - 2 * u, x + 7 * u, y - 2 * u).lineBetween(x - 7 * u, y + 2 * u, x + 7 * u, y + 2 * u);
        g.lineBetween(x - 1 * u, y - 2 * u, x + 2.5 * u, y + 5 * u).lineBetween(x + 1 * u, y - 2 * u, x - 2.5 * u, y + 5 * u);
        g.fillStyle(0x8a0a0a, 1).fillCircle(x - 7.5 * u, y + 5 * u, 1.2 * u).fillCircle(x + 7.5 * u, y + 5.5 * u, 1 * u);
        continue;
      }
      const ox = side * 2.5 * u, w2 = (side ? 6 : 7.5) * u;
      // The skin: too wide, slipped down and to one side, with a flap hanging under the chin.
      g.fillStyle(0x2a0606, 1).fillRoundedRect(x + ox - w2 - 1.2 * u, y - 7.2 * u, w2 * 2 + 2.4 * u, 16.5 * u + sag, 3 * u);
      g.fillStyle(dull, 1).fillRoundedRect(x + ox - w2, y - 6 * u, w2 * 2, 14 * u + sag, 3 * u);
      g.fillStyle(dull, 1).fillTriangle(x + ox - w2 * 0.7, y + 7 * u, x + ox + w2 * 0.5, y + 7 * u, x + ox - w2 * 0.2, y + 12.5 * u + sag * 2);
      // Wet at the edges, and a drip.
      g.fillStyle(0x8a0a0a, 0.95).fillRect(x + ox - w2, y - 6 * u, w2 * 2, 1.4 * u).fillRect(x + ox - w2, y - 5 * u, 1.3 * u, 12 * u).fillRect(x + ox + w2 - 1.3 * u, y - 5 * u, 1.3 * u, 11 * u);
      const drip = ((now / 1400 + x * 0.01) % 1);
      g.fillStyle(0x8a0a0a, 1 - drip).fillRect(x + ox - w2 * 0.2 - 0.6 * u, y + 12 * u + drip * 9 * u, 1.3 * u, 2.4 * u);
      // Eye holes cut too big, his own eyes small and far back; the mouth pulled into a long slack hole.
      const e1 = x + ox - w2 * 0.45 + side * u, e2 = x + ox + w2 * 0.45 + side * u;
      g.fillStyle(0x120406, 1).fillEllipse(e1, y - 1.2 * u, 4.2 * u, 3.6 * u);
      if (!side || side < 0 || true) g.fillEllipse(e2, y - 0.6 * u + sag, 4.4 * u, 4 * u);
      g.fillStyle(0xf4f1ea, 1).fillRect(e1 - 0.6 * u, y - 1.6 * u, 1.3 * u, 1.3 * u).fillRect(e2 - 0.6 * u, y - 1.1 * u + sag, 1.3 * u, 1.3 * u);
      g.fillStyle(0x120406, 1).fillEllipse(x + ox + side * u, y + 5 * u + sag, 6.5 * u, 2.6 * u);
      g.fillStyle(0xe8dcc0, 1).fillRect(x + ox - 2 * u + side * u, y + 4.4 * u + sag, 4 * u, 1 * u);
      // Stitches: he's had a go at making it fit.
      g.lineStyle(1.1 * u, 0x120406, 1);
      for (let k = 0; k < 4; k++) { const sx2 = x + ox - w2 + 1.2 * u, sy2 = y - 3.5 * u + k * 3 * u; g.lineBetween(sx2 - 1.3 * u, sy2 - 1 * u, sx2 + 1.3 * u, sy2 + 1 * u).lineBetween(sx2 - 1.3 * u, sy2 + 1 * u, sx2 + 1.3 * u, sy2 - 1 * u); }
      for (let k = 0; k < 3; k++) { const sx2 = x + ox - w2 * 0.5 + k * w2 * 0.5, sy2 = y - 5.2 * u; g.lineBetween(sx2 - 1 * u, sy2 - 1.2 * u, sx2 + 1 * u, sy2 + 1.2 * u); }
    }
    // Ronson's lead (WP3): from Grozz's fist to the collar while he's on it, from the post while he's tied up.
    // A red webbing lead with a dark edge, sagging when he's easy and a straight line when he lunges; stood up in
    // the world (people and walls in front of it hide it), not a line on the floor.
    {
      const dg = s.stadium!.dog, dog = dg ? s.actors[dg.id] : undefined, pc = this.pc;
      if (dg && dog && pc && !dog.dead && !dog.hiddenIn && !pc.hiddenIn && (dg.state === "led" || dg.state === "tied") && Math.hypot(dog.x - pc.x, dog.y - pc.y) < 30) {
        const post = dogPost(), led = dg.state === "led";
        const ax = led ? pc.x + Math.cos(pc.facing + 1.2) * 0.28 : post.x, ay = led ? pc.y + Math.sin(pc.facing + 1.2) * 0.28 : post.y - 0.05, az = led ? 0.82 : 0.7;
        const bx = dog.x + Math.cos(dog.facing) * 0.28, by = dog.y + Math.sin(dog.facing) * 0.28, bz = 0.52;
        const len = Math.hypot(bx - ax, by - ay), taut = len > (led ? 2.0 : 1.5) || Math.hypot(dog.vx, dog.vy) > 5, sag = taut ? 0.03 : Math.max(0.08, 0.42 - len * 0.12);
        const N = 7, pts: [number, number][] = [];
        for (let i = 0; i <= N; i++) { const t = i / N, z = az + (bz - az) * t - Math.sin(t * Math.PI) * sag; pts.push([P.sx(ax + (bx - ax) * t, ay + (by - ay) * t), P.sy(ax + (bx - ax) * t, ay + (by - ay) * t, Math.max(0.04, z))]); }
        p3?.at((ax + bx) / 2, Math.max(ay, by), 0.12);
        for (const [wd, col] of [[3.4 * u, 0x1a0c08], [1.8 * u, 0xd7263d]] as const) { g.lineStyle(wd, col, 1); for (let i = 0; i < N; i++) g.lineBetween(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]); }
        // The loop round his fist (or the knot on the post), and the clip on the collar.
        g.fillStyle(0x1a0c08, 1).fillCircle(pts[0][0], pts[0][1], 2.3 * u).fillStyle(0xd7263d, 1).fillCircle(pts[0][0], pts[0][1], 1.3 * u);
        g.fillStyle(0xc9ced6, 1).fillCircle(pts[N][0], pts[N][1], 1.5 * u);
      }
    }
    // The cuffs going on, in a capture (finale.ts).
    this.finale.paint(g, p3 ? (x, y, b) => p3.at(x, y, b) : null, (x, y) => P.sx(x, y), (x, y, z) => P.sy(x, y, z), u);
    this.afterparty.paint(g, p3 ? (x, y, b) => p3.at(x, y, b) : null, (x, y) => P.sx(x, y), (x, y, z) => P.sy(x, y, z), u);
    // Money on the ground where somebody died (vitals.ts): a few notes and coins, with a glint so that it is seen.
    for (const c of this.s.stadium!.cash ?? []) {
      p3?.at(c.x, c.y, 0.3);
      const x = P.sx(c.x, c.y), y = P.sy(c.x, c.y), n = Math.min(6, 2 + Math.floor(c.amount / 12)), tw = (performance.now() / 260 + c.id) % 5;
      for (let i = 0; i < n; i++) {
        const ox = ((i * 37 + c.id * 13) % 15 - 7) * u, oy = ((i * 53 + c.id * 7) % 9 - 4) * u * 0.6;
        g.fillStyle(0x0c2414, 1).fillRect(x + ox - 7.4 * u, y + oy - 4.2 * u, 14.8 * u, 8.4 * u);
        g.fillStyle(i % 2 ? 0x4fae6a : 0x7fd197, 1).fillRect(x + ox - 6.5 * u, y + oy - 3.3 * u, 13 * u, 6.6 * u);
        g.fillStyle(0xe8f8ec, 1).fillCircle(x + ox, y + oy, 1.9 * u);
      }
      g.fillStyle(0x7a5a10, 1).fillCircle(x + 8 * u, y + 4 * u, 2.6 * u).fillCircle(x - 8.5 * u, y + 2.5 * u, 2.2 * u);
      g.fillStyle(0xf2c94c, 1).fillCircle(x + 8 * u, y + 4 * u, 1.9 * u).fillCircle(x - 8.5 * u, y + 2.5 * u, 1.6 * u);
      if (tw < 1) { const s2 = Math.sin(tw * Math.PI) * 8 * u; g.fillStyle(0xffffff, 0.95).fillRect(x - s2, y - 4 * u - 0.7 * u, s2 * 2, 1.4 * u).fillRect(x - 0.7 * u, y - 4 * u - s2, 1.4 * u, s2 * 2); }
    }
    // A blade on the floor catches the light (owner, 3 Dec: "the knife is hard to see and pick up"): a pale ring under
    // it and a glint every few seconds, the way the money does. Walking over it picks it up (vitals.ts).
    if (this.pc) for (const it of Object.values(this.s.items)) {
      const l = it.loc;
      if (it.def !== "knife" || l.k !== "ground" || it.onRoof || Math.hypot(l.x - this.pc.x, l.y - this.pc.y) > 16) continue;
      p3?.at(l.x, l.y, 0.08);
      const x = P.sx(l.x, l.y), y = P.sy(l.x, l.y), k = [...it.id].reduce((n, ch) => n + ch.charCodeAt(0), 0), tw = (performance.now() / 320 + k * 0.37) % 3.4;
      g.fillStyle(0xffffff, 0.16).fillEllipse(x, y, 22 * u, 11 * u);
      if (tw < 1) { const s2 = Math.sin(tw * Math.PI) * 9 * u; g.fillStyle(0xffffff, 0.95).fillRect(x - s2, y - 2 * u - 0.7 * u, s2 * 2, 1.4 * u).fillRect(x - 0.7 * u, y - 2 * u - s2, 1.4 * u, s2 * 2); }
    }
    // A man whose face has been cut off (fb_mutilate "face"): raw where it was, the eyes and teeth showing.
    // (Critic, 3 Dec: "the face is still drawn on the corpse after it has been cut off and held up".)
    for (const id of this.faceless) {
      const a = this.s.actors[id];
      if (!a || a.hiddenIn || a.splat) continue;
      const h = this.headOf(a), x = P.sx(h.x, h.y), y = P.sy(h.x, h.y, 0.12);
      p3?.at(h.x, h.y, 0.12);
      g.fillStyle(0x4a0608, 1).fillEllipse(x, y, 9 * u, 7.5 * u);
      g.fillStyle(0xa3121a, 1).fillEllipse(x, y - 0.4 * u, 7.4 * u, 6 * u);
      g.fillStyle(0xe8d9c4, 1).fillEllipse(x - 1.8 * u, y - 1 * u, 1.9 * u, 1.9 * u).fillEllipse(x + 1.8 * u, y - 1 * u, 1.9 * u, 1.9 * u).fillRect(x - 2 * u, y + 1.4 * u, 4 * u, 1.1 * u);
      g.fillStyle(0x120406, 1).fillCircle(x - 1.8 * u, y - 1 * u, 0.7 * u).fillCircle(x + 1.8 * u, y - 1 * u, 0.7 * u);
    }
    // A footballer's stab (fb_assault "stab"): the sheet barely shows the blade, so draw it, out at the man and
    // catching the light while the thrust is held (critic, 3 Dec: "no blade or thrust is visible").
    for (const [id, re] of this.react) {
      if (re.sheet !== "stab" || !re.face || !re.hold) continue;
      const a = this.s.actors[id], t = now - re.at;
      if (!a || t > re.hold.from + re.hold.ms + 120) continue;
      const dx = re.face.x - a.x, dy = re.face.y - a.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      const out = t < re.hold.from ? 0.12 + 0.3 * (t / re.hold.from) : 0.42, hx = a.x + ux * out, hy = a.y + uy * out, z = 0.95;
      p3?.at(hx, hy, z);
      // A handle in the fist, a guard, then a blade that narrows to a point.
      const at = (k: number, dz = 0) => ({ x: P.sx(hx + ux * k, hy + uy * k), y: P.sy(hx + ux * k, hy + uy * k, z + dz) });
      const h0 = at(-0.07), h1 = at(0.05), b0 = at(0.06, 0.005), tip = at(0.4, 0.045);
      const x1 = tip.x, y1 = tip.y, bl = Math.hypot(tip.x - b0.x, tip.y - b0.y) || 1, nx = -(tip.y - b0.y) / bl, ny = (tip.x - b0.x) / bl, wd = 1.6 * u;
      g.lineStyle(5 * u, 0x14161a, 1).lineBetween(h0.x, h0.y, h1.x, h1.y);
      g.lineStyle(3.4 * u, 0x3a2414, 1).lineBetween(h0.x, h0.y, h1.x, h1.y);
      g.fillStyle(0x14161a, 1).fillTriangle(b0.x + nx * (wd + u), b0.y + ny * (wd + u), b0.x - nx * (wd + u), b0.y - ny * (wd + u), tip.x + (tip.x - b0.x) / bl * u, tip.y + (tip.y - b0.y) / bl * u);
      g.fillStyle(0xdfe6ee, 1).fillTriangle(b0.x + nx * wd, b0.y + ny * wd, b0.x - nx * wd, b0.y - ny * wd, tip.x, tip.y);
      g.lineStyle(1.6 * u, 0x8a8f96, 1).lineBetween(b0.x + nx * 3 * u, b0.y + ny * 3 * u, b0.x - nx * 3 * u, b0.y - ny * 3 * u);
      // (The glint runs along the blade: a cross read as a cursor. Critic, 3 Dec.)
      if (t >= re.hold.from) { const k = Math.min(1, (t - re.hold.from) / 260), gx = b0.x + (tip.x - b0.x) * k, gy = b0.y + (tip.y - b0.y) * k; g.lineStyle(1.6 * u, 0xffffff, 0.9 * Math.sin(k * Math.PI)).lineBetween(gx - (tip.x - b0.x) * 0.18, gy - (tip.y - b0.y) * 0.18, gx, gy); }
    }
    // The moment it comes away: a pale wet rag going from his head up to Grozz's hand.
    if (this.peel && (this.peel.to ? this.s.actors[this.peel.to] : this.pc)) {
      const k = Math.min(1, (now - this.peel.t0) / Math.max(300, this.peel.ms)), pc = this.peel.to ? this.s.actors[this.peel.to] : this.pc!;
      const px = this.peel.x0 + (pc.x - this.peel.x0) * k, py = this.peel.y0 + (pc.y - this.peel.y0) * k, z = 0.25 + Math.sin(k * Math.PI) * 0.9 + k * 0.9;
      p3?.at(px, py, 0.3);
      const x = P.sx(px, py), y = P.sy(px, py, z), wob = Math.sin(now / 70) * 1.5 * u;
      g.fillStyle(0x2a0606, 1).fillEllipse(x, y, 13 * u, 10 * u + wob);
      g.fillStyle(0xd9a58a, 1).fillEllipse(x, y, 11 * u, 8 * u + wob);
      g.fillStyle(0x120406, 1).fillEllipse(x - 2.6 * u, y - 1 * u, 2.6 * u, 2 * u).fillEllipse(x + 2.6 * u, y - 1 * u, 2.6 * u, 2 * u).fillEllipse(x, y + 2.4 * u, 4 * u, 1.4 * u);
      g.fillStyle(0x8a0a0a, 1).fillRect(x - 0.7 * u, y + 5 * u, 1.4 * u, (4 + (now % 300) / 60) * u);
    }
  }
  /** One line under the score, where the chain count goes. */
  /** Sat watching, with the broadcast on a cut or the commentators on something: other writing waits its turn. */
  boothHolds(): boolean { return !!this.pc?.seated && (this.broadcast.on || !!this.boothView?.booth.busy); }
  varOn = false;
  varUntil = 0;
  stripLine(mark: string, text: string, ms = 3600, tries = 0): void {
    if (this.jobs && (this.jobs.id === "watch" || this.jobs.id === "over")) return; // (the story: no banners over a set piece)
    if (this.boothHolds() && tries < 8) { setTimeout(() => this.stripLine(mark, text, ms, tries + 1), 1500); return; }
    if ((this.varOn || performance.now() < this.varUntil) && !/^VAR/.test(mark) && tries < 14) { setTimeout(() => this.stripLine(mark, text, ms, tries + 1), 1500); return; }
    if (this.sceneOn) { setTimeout(() => this.stripLine(mark, text, ms), 2500); return; }
    // (Not on top of a strip still being read: the NEWS came up 0.2 s after the chain's strap, back from the pipes.
    // Critic, 4 Dec.)
    { const age = performance.now() - this.stripAt; if (!$("chainStrap").hidden && age < 2800 && tries < 10) { setTimeout(() => this.stripLine(mark, text, ms, tries + 1), 2900 - age); return; } }
    const el = $("chainStrap");
    el.innerHTML = `<b>${esc(mark)}</b><span><i>${esc(text)}</i></span>`;
    el.classList.remove("wide"); el.hidden = false; el.classList.remove("in"); void el.offsetWidth; el.classList.add("in");
    // (The button's own hint waits the strip's first moments: straight after a cut-away the strip, the chips and the
    // hint were all up at once. Critic, 3 Dec. Then it comes back: every action says what it does.)
    this.stripAt = performance.now();
    clearTimeout(this.chainTimer); this.chainTimer = window.setTimeout(() => { el.hidden = true; }, ms);
  }
  /** An authored scheme's side of the screen: what Grozz mutters when he learns something, a tick when a
   *  condition falls into place, and the payoff (the distant beats as cuts, the rest left in the world). */
  schemeNew = 0;
  schemeEvent(e: any): void {
    switch (e.type) {
      case "scheme_clue":
        this.schemeNew++;
        // (Not on top of whoever he's just learnt it from.)
        if (e.mutter && !this.jobs && !this.sceneOn && this.talkN === 0 && performance.now() > this.planBigUntil) {
          // Somebody beside him is saying something about what he has just done: he lets them finish. (Critic, 3 Dec:
          // a man is stabbed in the dressing room and the only words on the screen were Grozz's own.)
          const text = e.mutter;
          this.whenQuiet(() => { if (!this.sceneOn && this.talkN === 0) this.pcLine = { text, until: performance.now() + 2600 }; });
        }
        break;
      // (Each once a day: "The real referee's out of it" came up every time he was floored, 22 times in a match.
      // Critic, 3 Dec.)
      // (A weapon he has just sent England on purpose is not a clue to having one of them searched: the drugs test's
      // "It's on a man who's on the team sheet" landed on "Down the pipe it goes" and read as a warning. 5 Dec.)
      case "scheme_cond": if (e.on && !scriptOn(this.w) && !this.condShown.has(e.text) && !(e.scheme === "drugs" && e.cond === "on" && this.s.stadium?.flags.armedEng)) { this.condShown.add(e.text); const text = e.text; this.whenQuiet(() => { if (scriptOn(this.w)) return; this.stripLine("✓", text); this.audio.blip("step"); }); } break;
      case "scheme_did": this.audio.play(e.what === "sent" ? "keg_roll" as Clip : "tap", 0.6); break;
      case "scheme_play": {
        // A whole one (the pipes: in, poured, drunk, and what it does) plays every beat, his own end included.
        if (e.whole) {
          const bs = (e.beats as { at: number; ms: number; cut: boolean; caption: string; x: number; y: number }[]).filter((b) => b.cut);
          if (!bs.length) break;
          if (this.speed > 1) this.setSpeed(1);
          // (The story says whose doing it was: jobs.ts.)
          const mine = (c: string) => (this.jobs && /^MEANWHILE: /.test(c) ? "YOUR POWDER. ENGLAND'S TEA." : c);
          const t0 = bs[0].at ?? 0, go = () => this.playScene(bs.map((b, i) => ({ ms: Math.min(b.ms, 4000), focus: { x: b.x, y: b.y }, caption: mine(b.caption), zoomAdd: (b as { zoom?: number }).zoom ?? (i ? 1 : 0) })), true);
          if (t0 > 0.05) setTimeout(go, t0 * 1000); else go();
          break;
        }
        // Only the last look, and only when it happens (the beats before it play out in the world, unwatched):
        // runs of beats in the one place count as one look, up to three seconds of it.
        const cuts = (e.beats as { at: number; ms: number; cut: boolean; caption: string; x: number; y: number }[]).filter((b) => b.cut && this.distTo(b.x, b.y) > 9);
        if (cuts.length) {
          let i = cuts.length - 1;
          while (i > 0 && Math.hypot(cuts[i - 1].x - cuts[i].x, cuts[i - 1].y - cuts[i].y) < 3) i--;
          // (The look ends where the run ends, on the payoff, not three seconds into its build-up.)
          const last = cuts[cuts.length - 1], first = cuts[i], end = (last.at ?? 0) + last.ms / 1000;
          const from = Math.max(first.at ?? 0, end - StadiumScene.CUT_MAX / 1000), ms = Math.round((end - from) * 1000);
          const cap = cuts.slice(i).filter((b) => (b.at ?? 0) <= from + 0.3).pop()?.caption || last.caption;
          if (this.speed > 1) this.setSpeed(1);
          const go = () => this.playScene([{ ms, focus: { x: last.x, y: last.y }, caption: cap, zoomAdd: 0 }]);
          if (from > 0.05) setTimeout(go, from * 1000); else go();
        }
        break;
      }
      case "scheme_line": this.pcLine = { text: e.text, until: performance.now() + 2600 }; break;
      case "scheme_news": this.stripLine("NEWS", e.text, 6000); if (e.clip) this.audio.play(e.clip as Clip, 0.9); break;
    }
  }
  /** In or doing something that isn't obvious (stowed in the lorry, the coach hold, the hamper, a bin, a
   *  queue): one strip that says what's happening, where it's going and when, with a button to let time run. */
  stripOn = "";
  statusStrip(sv: Status | null): void {
    const el = $("custody"), st = this.s.stadium!;
    if (st.custody || st.recover) { this.stripOn = ""; return; }
    if (!sv) { if (this.stripOn) { this.stripOn = ""; el.hidden = true; if (this.speed > 1 && !this.pc.seated) this.setSpeed(1); } return; }
    if (this.stripOn !== sv.title) {
      this.stripOn = sv.title; el.className = "strip"; el.innerHTML = `<b>${esc(sv.title)}</b><span class="cd wide"></span><button data-wait="1">Wait</button>`; el.hidden = false;
      el.querySelector("button")!.addEventListener("click", () => { this.setSpeed(this.speed > 1 ? 1 : 6); this.audio.play("tap", 0.5); });
    }
    const cd = el.querySelector(".cd")!; if (cd.textContent !== sv.text) cd.textContent = sv.text;
    const bt = el.querySelector("button")!; const lab = this.speed > 1 ? "Stop" : "Wait"; if (bt.textContent !== lab) bt.textContent = lab; (bt as HTMLElement).hidden = !sv.wait;
    if (!sv.wait && this.speed > 1) this.setSpeed(1);
  }
  /** Where the lorry and the coach are going and when, on the vehicle itself, like a destination blind:
   *  shown as you come up to one (the button's own line takes over once you're at the back of it). And how
   *  long a gate you've got open stays open, on the gate. */
  boards: Phaser.GameObjects.Text[] = [];
  /** How many speech bubbles are up this frame. */
  talkN = 0;
  schemeG?: Phaser.GameObjects.Graphics;
  drawBoards(): void {
    const s = this.s, st = s.stadium!, pc = this.pc, P = this.P, tick = s.tick, px = DPR / this.cameras.main.zoom;
    const out: { x: number; y: number; z: number; text: string; col: string }[] = [];
    const mm = (t: number) => { const sec = Math.max(0, Math.ceil(t / 60)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`; };
    // (Not while the camera is still pushing in at the start: the lorry's board flashed for a moment as it left the
    // picture. Critic, 3 Dec.)
    if (pc && !pc.hiddenIn && !st.custody && !this.cine && this.mainOpt?.action?.verb !== "hide" && performance.now() - this.easeInAt > 2400) for (const v of Object.values(st.vehicles)) {
      // (Only once he's by it, 6 m: further off it was a second clock beside the kick-off's. Critic, 4 Dec.)
      if (v.drivenBy || Math.hypot(v.x - pc.x, v.y - pc.y) > 6) continue;
      // (Only on the lorry itself: pinned to the screen's edge with the lorry out of the picture, it read as whatever else was in it.)
      { const wv = this.cameras.main.worldView, vx = P.sx(v.x, v.y), vy = P.sy(v.x, v.y); if (vx < wv.x || vx > wv.right || vy < wv.y || vy > wv.bottom) continue; }
      const left = v.until - tick;
      const text = v.kind === "lorry" ? (v.state === "loading" ? `TO THE GROUND ${mm(left)}` : v.state === "unloading" && left < 60 * 600 ? `BACK TO THE PUB ${mm(left)}` : "")
        : v.state === "parked" && left < 60 * 3600 ? `TO THE GROUND ${mm(left)}` : v.state === "loading" ? "TO THE GROUND NOW" : "";
      if (text) out.push({ x: v.x, y: v.y, z: 3.3, text, col: "#f2c94c" });
    }
    if (pc && !this.cine) for (const g of openFor(this.w)) {
      const wl = SOLID.find((q) => q.gate === g.gate);
      if (!wl) continue;
      const x = wl.x + wl.w / 2, y = wl.y + wl.h / 2;
      if (Math.hypot(x - pc.x, y - pc.y) > 12) continue;
      out.push({ x, y, z: 2.5, text: `OPEN ${mm(g.secs * 60)}`, col: "#b8f28a" });
    }
    // What a scheme has put in the world: its board when you're near, a bow, a tankard hung on it.
    if (!this.schemeG) this.schemeG = this.add.graphics().setDepth(9.3e6);
    const sg = this.schemeG.clear(), u = P.S / 32;
    if (pc) for (const th of schemeThings(this.w)) {
      const x = P.sx(th.x, th.y), y = P.sy(th.x, th.y, 0.95);
      if (th.bow) {
        sg.fillStyle(0x15171a, 1).fillTriangle(x - 8 * u, y - 6 * u, x - 8 * u, y + 6 * u, x + 1 * u, y).fillTriangle(x + 8 * u, y - 6 * u, x + 8 * u, y + 6 * u, x - 1 * u, y);
        sg.fillStyle(0xc8102e, 1).fillTriangle(x - 7 * u, y - 4.5 * u, x - 7 * u, y + 4.5 * u, x, y).fillStyle(0x1f8a4c, 1).fillTriangle(x + 7 * u, y - 4.5 * u, x + 7 * u, y + 4.5 * u, x, y);
        sg.fillStyle(0xf2c94c, 1).fillCircle(x, y, 2.2 * u);
      }
      if (th.cup) { const cx = x + 9 * u, cy = y + 7 * u; sg.fillStyle(0x15171a, 1).fillRect(cx - 4 * u, cy - 5 * u, 9 * u, 11 * u); sg.fillStyle(0xc9ced6, 1).fillRect(cx - 3 * u, cy - 4 * u, 6 * u, 9 * u); sg.lineStyle(1.6 * u, 0xc9ced6, 1).strokeCircle(cx + 4.5 * u, cy, 2.6 * u); sg.fillStyle(0xffffff, 0.8).fillRect(cx - 2 * u, cy - 3 * u, 1.5 * u, 5 * u); }
      if (th.board && !pc.hiddenIn && !this.cine && Math.hypot(th.x - pc.x, th.y - pc.y) < 9) out.push({ x: th.x, y: th.y, z: th.z ?? 1.6, text: th.board, col: "#f2c94c" });
    }
    // Not while anybody's talking: a board can wait, a line can't. And not while the big button is saying
    // what it'll do, or a strip line is up: one piece of writing in the world at a time.
    if (this.talkN > 0 || !$("actHint").hidden || !$("chainStrap").hidden || performance.now() < this.planBigUntil || (this.pcLine && this.pcLine.until > performance.now())) out.length = 0;
    // One at a time: the nearest to Grozz (two boards and a speech bubble in one yard is a wall of text).
    if (pc) out.sort((p1, p2) => Math.hypot(p1.x - pc.x, p1.y - pc.y) - Math.hypot(p2.x - pc.x, p2.y - pc.y)).splice(1);
    out.slice(0, 4).forEach((o, i) => {
      let t = this.boards[i];
      if (!t) { t = this.add.text(0, 0, "", { fontFamily: "system-ui, sans-serif", fontStyle: "bold", fontSize: "11px", color: "#f2c94c", backgroundColor: "#0b0c10e0", padding: { x: 5, y: 3 } }).setOrigin(0.5, 1).setDepth(9.4e6).setResolution(2); this.boards[i] = t; }
      if (t.text !== o.text) t.setText(o.text);
      t.setColor(o.col).setScale(px * 1.05);
      // Kept whole on the screen: clear of the edges, the top row and the thumb's corner (it used to be cut off by them).
      const v = this.cameras.main.worldView, hw = t.displayWidth / 2 + 6 * px, bx = Math.max(v.x + hw, Math.min(v.right - hw, P.sx(o.x, o.y))), by = Math.max(v.y + 76 * px + t.displayHeight, Math.min(v.bottom - 130 * px, P.sy(o.x, o.y, o.z)));
      t.setPosition(Math.round(bx), Math.round(by)).setVisible(true);
    });
    for (let i = Math.min(4, out.length); i < this.boards.length; i++) this.boards[i].setVisible(false);
  }
  /** A chain Grozz set off, named like a TV graphic as it grows ("KEG → DRAYMAN GOES AFTER IT → …"). */
  chainTimer = 0;
  chainSeq = 0;
  chainStrap(links: string[], label?: string, tries = 0, seq = 0) {
    if (links.length < 2 || this.jobs) return;
    // (Only the newest waits its turn: one held back behind the commentators came up ten seconds late, saying a second
    // ball was in play over England's goal at the other end. Film, 5 Dec.)
    if (tries === 0) seq = ++this.chainSeq; else if (seq !== this.chainSeq) return;
    if (this.boothHolds() && tries < 8) { setTimeout(() => this.chainStrap(links, label, tries + 1, seq), 1500); return; }
    // (Not over a cut-away's caption: one piece of writing at a time. It waits for the picture to come back.)
    if (this.sceneOn && tries < 12) { setTimeout(() => this.chainStrap(links, label, tries + 1, seq), 700); return; }
    if (this.hands?.fighting && tries < 12) { setTimeout(() => this.chainStrap(links, label, tries + 1, seq), 800); return; }
    const el = $("chainStrap");
    // Short: how long it's got, and the last two links (the whole thing is in the replay and the paper).
    const shown = label ? links : links.slice(-1);
    el.innerHTML = `<b>${label ?? `×${links.length}`}</b><span>${shown.map((l) => `<i>${esc(l)}</i>`).join("<em>→</em>")}</span>`;
    el.classList.toggle("wide", !!label);
    el.hidden = false; el.classList.remove("in"); void el.offsetWidth; el.classList.add("in"); this.stripAt = performance.now();
    this.audio.blip("step", 0.8 + Math.min(6, links.length) * 0.06);
    if (links.length === 3 || links.length === 8) this.audio.play("crowd_ooh" as Clip, 0.5);
    clearTimeout(this.chainTimer); this.chainTimer = window.setTimeout(() => { el.hidden = true; }, label ? 5200 : 3000);
  }
  /** A rule of the world, said once when you first make it happen (then it's in the notes). */
  /** ?playtest: the recorder (and every tester starts knowing nothing). */
  pt: PlayTest | null = location.search.includes("playtest") ? new PlayTest() : null;
  rules: Set<string> = (() => { if (location.search.includes("playtest")) return new Set<string>(); try { return new Set<string>(JSON.parse(localStorage.getItem("kd-rules") ?? "[]")); } catch { return new Set<string>(); } })();
  ruleCard(id: string, rule: string, more: string) {
    if (this.jobs) return;
    if (this.rules.has(id)) { this.flags[`rule_${id}`] = 1; return; }
    // Not over a scene: it can wait.
    if (this.sceneOn) { setTimeout(() => this.ruleCard(id, rule, more), 2500); return; }
    this.rules.add(id); this.flags[`rule_${id}`] = 1;
    this.pt?.rule(rule);
    if (!this.pt) try { localStorage.setItem("kd-rules", JSON.stringify([...this.rules])); } catch { /* ignore */ }
    this.say(`${rule} ${more}`, "Rule", false, false);
    // One line under the score, where the chain count goes (not a card across the screen); the long form's in the notes.
    const el = $("chainStrap");
    el.innerHTML = `<b>✓</b><span><i>${esc(rule)}</i></span>`;
    el.classList.remove("wide"); el.hidden = false; el.classList.remove("in"); void el.offsetWidth; el.classList.add("in");
    this.audio.blip("step");
    clearTimeout(this.chainTimer); this.chainTimer = window.setTimeout(() => { el.hidden = true; }, 3400);
  }
  /** A footballer's card (the old Football Manager match screen): who he is, how good, how he is today. */
  playerCard(a: Actor) {
    const fb = a.fb!, team = this.s.match!.teams[fb.team], gk = fb.role === "GK";
    const bar = (label: string, v: number) => `<span class="pb"><em>${label}</em><i style="width:${Math.round(Math.max(0.05, Math.min(1, v)) * 100)}%"></i></span>`;
    const stats = gk ? [["Keeping", fb.keeping], ["Composure", fb.composure], ["Pace", fb.pace]] : [["Pace", fb.pace], ["Shooting", fb.shooting], ["Passing", fb.passing], ["Tackling", fb.tackling]];
    const today = fb.status !== "playing" ? `Off: ${(fb.goneReason ?? fb.status).replace(/_/g, " ")}` : fb.bribed ? "Not himself today. Shifty." : (a.effects.frozen ?? 0) > this.s.tick ? "Sick as a dog." : fb.fatigue > 0.85 ? "Knackered." : fb.yellows ? "On a yellow." : "Looks up for it.";
    const el = $("itemCard");
    el.innerHTML = `<i class="bulb" style="background:#${(team.colour as number).toString(16).padStart(6, "0")};color:#fff">${fb.number}</i><div><b>${esc(a.name)}${fb.star ? " ★" : ""} · ${esc(team.name)}${gk ? " · keeper" : ""}</b><div class="pbs">${stats.map(([l, v]) => bar(l as string, v as number)).join("")}</div><small class="today">${esc(today)}${fb.goals ? ` · ${fb.goals} goal${fb.goals > 1 ? "s" : ""} today` : ""}</small></div>`;
    el.hidden = false; el.classList.remove("in", "look"); void el.offsetWidth; el.classList.add("in");
    this.itemCardAt = performance.now();
    clearTimeout(this.itemCardTimer); this.itemCardTimer = window.setTimeout(() => { el.hidden = true; }, 5200);
  }
  seenItems: Set<string> = (() => { try { return new Set<string>(JSON.parse(localStorage.getItem("kd-items") ?? "[]")); } catch { return new Set<string>(); } })();
  itemCardTimer = 0;
  itemCardAt = 0;
  itemsPrimedFor: unknown = null;
  curios = new Set<string>();
  curiosFor: unknown = null;
  /** A card for a thing you've not had before: its picture, its name, what it's for, in his words. */
  itemCard(it: Item) {
    this.seenItems.add(it.def); this.itemCardAt = performance.now();
    try { localStorage.setItem("kd-items", JSON.stringify([...this.seenItems])); } catch { /* ignore */ }
    const el = $("itemCard"), lit = itemTargets(this.w, this.pc, it).length > 0;
    el.innerHTML = `${icon(it.def)}<div><b>${esc(itemName(it))}</b><span>${esc(ITEM_TIPS[it.def])}</span></div>`;
    el.hidden = false; el.classList.remove("in", "look"); void el.offsetWidth; el.classList.add("in");
    clearTimeout(this.itemCardTimer); this.itemCardTimer = window.setTimeout(() => { el.hidden = true; }, 5200);
  }
  // ---------- Ideas (owner, 3 Dec) ----------
  ideasHad = new Set<string>();
  ideasFor: unknown = null;
  ideaKey = "";
  ideaTimer = 0;
  ideaChimeAt = -1e9;
  ideaChimeN = Math.floor(Math.random() * 6);
  /** The idea sound: one of six short chiptune figures (recorded: ASSET_AND_AUDIO_GUIDE.md), never the same one twice
   *  running, and never two inside twenty-five seconds: an idea that comes sooner than that gets the game's quiet
   *  note instead, as a lead always did. */
  ideaChime(): void {
    const now = performance.now();
    if (now - this.ideaChimeAt < 25000) { this.audio.blip("note"); return; }
    this.ideaChimeAt = now;
    // (Five at a time round six: all six before any comes again.)
    this.ideaChimeN = (this.ideaChimeN + 5) % 6;
    this.audio.play(`idea_${this.ideaChimeN + 1}` as "idea_1", 0.5);
  }
  /** Something that opens a way (a thing picked up, a thing overheard): the chime, and a chip at the screen's edge
   *  with its picture and its name. Pressed, the bag opens at Ideas with this one on top: what it is for, in a line.
   *  Left alone it goes after ten seconds, and is in Ideas all the same. Once per thing per match day. */
  idea(key: string, name: string, kind: "Idea" | "Heard", def?: string, quiet = false): void {
    if (this.ideasHad.has(key) || this.jobs) return;
    // (Not in the middle of a fight: it waits for him to stop swinging.)
    if (this.hands?.fighting && !quiet) { setTimeout(() => this.idea(key, name, kind, def, quiet), 1200); return; }
    this.ideasHad.add(key);
    this.ideaChime();
    if (quiet) return;
    const el = $("ideaChip");
    el.innerHTML = `${def ? icon(def) : `<i class="bulb">!</i>`}<span><small>${kind}</small>${esc(name)}</span>`;
    this.ideaKey = key;
    el.hidden = false; el.classList.remove("in"); void el.offsetWidth; el.classList.add("in");
    clearTimeout(this.ideaTimer); this.ideaTimer = window.setTimeout(() => { el.hidden = true; }, 10000);
  }
  itemTgts: ItemTarget[] = [];
  itemTgtFor = "";
  itemLabel: Phaser.GameObjects.Text | null = null;
  /** The name over the nearest place the thing in your hand is for ("Brick → a window"). */
  itemLabelAt(t: ItemTarget, x: number, y: number, u: number) {
    if (!this.itemLabel) this.itemLabel = this.add.text(0, 0, "", { fontFamily: FONT_TALK, fontStyle: "600", fontSize: "13px", color: "#f2c94c", backgroundColor: "#000000b0", padding: { x: 4, y: 2 } }).setOrigin(0.5, 1).setDepth(8e6);
    const h = this.pc.hand ? this.s.items[this.pc.hand] : undefined, txt = `${h ? itemName(h) : ""} → ${t.label}`;
    if (this.itemLabel.text !== txt) this.itemLabel.setText(txt);
    this.itemLabel.setScale(u);
    const vw = this.cameras.main.worldView, hw2 = this.itemLabel.displayWidth / 2 + 6 * u;
    this.itemLabel.setPosition(Math.round(Math.max(vw.x + hw2, Math.min(vw.right - hw2, x))), Math.round(Math.max(vw.y + (this.hands.bandBottom() + 30) * u, y))).setVisible(!$("useBanner").hidden ? y > vw.y + (this.hands.bandBottom() + 60) * u : true);
  }
  /** Ronson with his teeth in somebody: who, since when, how many times, and which way he is pulling. */
  maulFx: { who: string; at: number; n: number; dx: number; dy: number } | null = null;
  /** A bite (dog.ts). Every one shows, and a mauling is a mauling: he has hold and shakes, the man is thrown
   *  about with him, it comes off in gouts to either side and a strip of it stays in his teeth; the picture
   *  jolts and holds for an instant on each; and it sounds like it. */
  dogBite(e: { [k: string]: any }): void {
    const s = this.s, a = this.audio, v = s.actors[e.who], dg = s.stadium!.dog, dog = dg ? s.actors[dg.id] : undefined;
    if (!v) return;
    // A hunt a long way off: the first bite cuts to it, and it's watched to the end (it's what the pie paid for).
    if (e.hunt && e.n === 1 && this.distTo(v.x, v.y) > 9 && !this.sceneOn) {
      this.huntCut = { who: v.id, until: performance.now() + 4200 };
      this.playScene([{ ms: 4000, focus: v, caption: "", zoomAdd: 0.25, long: true }]);
    }
    const watched = this.huntCut?.who === v.id && performance.now() < this.huntCut.until;
    const k = watched ? 1 : Math.max(0, 1 - this.distTo(v.x, v.y) / 30), now = performance.now();
    // (Each bite worse than the last: n of however many he's going to take.)
    const worse = e.of ? 1 + (e.n ?? 1) / e.of : 1;
    if (dog && k > 0) {
      const dx0 = dog.x - v.x, dy0 = dog.y - v.y, l = Math.hypot(dx0, dy0) || 1, dx = dx0 / l, dy = dy0 / l;
      const prev = this.maulFx, n = prev && prev.who === v.id && now - prev.at < 2500 ? prev.n + 1 : 1;
      this.maulFx = { who: v.id, at: now, n, dx, dy };
      this.flashAt.set(v.id, now);
      // The first gout the way he is pulling; then one to each side as he shakes.
      this.spray(v.x, v.y, 0.55, dx, dy, Math.round((e.maul ? 20 : 10) * worse), 1.5 * worse);
      if (e.maul) {
        // He shakes: a gout to each side, more of them the longer he's at it, and bits coming away.
        const shakes = [[130, 1], [260, -1], [390, 1], [520, -1], [650, 1]].slice(0, 3 + Math.round((worse - 1) * 2));
        shakes.forEach(([ms, side]) => setTimeout(guarded("maul", () => {
          const vv = this.s.actors[v.id]; if (!vv) return;
          this.spray(vv.x, vv.y, 0.45, dx * 0.4 - dy * side, dy * 0.4 + dx * side, Math.round(11 * worse), 1.7 * worse);
          this.flashAt.set(v.id, performance.now());
          if (Math.random() < 0.5) this.gibs(vv.x + dx * 0.4, vv.y + dy * 0.4, 2);
        }), ms));
        this.gibs(v.x + dx * 0.3, v.y + dy * 0.3, Math.round((2 + n * 2) * worse));
        this.pools.push({ x: v.x + dx * 0.25, y: v.y + dy * 0.25 + 0.1, r: 0.1, max: (0.45 + n * 0.3) * worse, grow: 0.5 });
      }
      if (k > 0.4) {
        this.trauma = Math.min(1, this.trauma + (e.maul ? 0.4 : 0.25));
        if (e.maul) { this.hitStopUntil = now + 70; this.kick = { x: dx * 6, y: dy * 4 }; }
        this.buzz(e.maul ? [30, 20, 50] : 20);
      }
    }
    if (e.maul) {
      a.play("dog_savage", 0.35 + k * 0.65, { minGap: 1.6, rate: 1.05 }); a.play("flesh_rip", 0.3 + k * 0.6, { minGap: 0.25, rate: 0.9 + Math.random() * 0.3 });
      a.play("dog_maul", 0.2 + k * 0.4, { minGap: 1.2 }); a.play("punch", 0.4 * k, { rate: 0.6 });
    } else { a.play("pit_gnash", 0.4 + k * 0.6, { minGap: 0.6 }); a.play("flesh_rip", 0.25 + k * 0.4, { minGap: 0.3 }); a.play("punch", 0.5); }
  }
  /** The far hunt being watched (its bites are drawn and heard as if he were stood there). */
  huntCut: { who: string; until: number } | null = null;
  /** When a stamped man's head is seen to be gone (the boot takes a moment to come down). */
  splatShow = new Map<string, number>();
  /** Has the boot come down on this head yet (the picture's time, not the sim's: the sim bursts it as the press is
   *  taken)? Before the view has heard of the stamp, a fresh one counts as not yet. */
  splatShown(a: Actor, after = 0): boolean {
    const at = this.splatShow.get(a.id);
    return at === undefined ? this.s.tick - (a.splat ?? 0) > 45 : performance.now() >= at + after;
  }
  stampRing: { id: string; until: number } | null = null;
  /** Who was last drawn on his feet (so a fall nobody threw him into still plays). */
  upSeen = new Set<string>();
  /** Where a man's head is on the ground, lying as he is drawn (from the measured art: sprites.ts, HEADS). */
  headOf(a: Actor): { x: number; y: number } {
    const base = this.spriteFor0(a).base, h = HEADS[base]?.[dirIndex(a.facing)];
    if (!h || a.downUntil <= this.s.tick && !a.dead) return { x: a.x + Math.cos(a.facing) * 0.6, y: a.y + Math.sin(a.facing) * 0.6 };
    return { x: a.x + (h[0] - CELL / 2) / 34, y: a.y + (h[1] - FEET) / 34 / 0.62 };
  }
  /** A head stamped flat (combat.ts, the `finish` verb). The sim has done it in one tick; here it is given its
   *  moment: the boot goes up, comes down, and the head goes: crunch, burst, bits, a pool, and the neck still
   *  pumping for a second. The body left is the man's own sprite without its head. */
  stamp(e: { [k: string]: any }): void {
    const s = this.s, a = this.audio, who = s.actors[e.who], by = s.actors[e.by], pcId = s.stadium!.pc, mine = e.by === pcId;
    if (!who) return;
    // (His own: the boot goes up and is held up, the world round him slowed, before it comes down; then a breath before
    // the fist will pick another man. The fight film of 4 Dec lost the stamp among six blows in a second and a half.)
    // (Off the end of his fist, on the rampage: no boot, no wait. It goes as the punch lands.)
    const now = performance.now(), wind = e.punch ? 0 : mine ? 400 : 120, k = Math.max(0.25, 1 - this.distTo(who.x, who.y) / 30), head = e.punch ? { x: who.x, y: who.y } : this.headOf(who);
    // (In the ultra-violence seconds the world is slow already: the boot is quicker, so heads can go one after another.)
    if (mine && this.ultraWas) { this.fightZoomUntil = now + 2600; this.hands.holdOff(e.punch ? 140 : wind + 260); }
    else if (mine) { this.slowUntil = Math.max(this.slowUntil, now + wind + 380); this.fightZoomUntil = now + 2600; this.hands.holdOff(wind + 700); }
    this.splatShow.set(who.id, now + wind);
    if (mine) this.stampRing = { id: who.id, until: now + wind + 600 };
    // The boot up.
    if (by && !e.punch && !this.react.has(by.id)) this.react.set(by.id, { sheet: "kick", at: now, dur: wind + 260, face: { x: head.x, y: head.y } });
    if (!e.punch) a.play("whoosh", 0.6 * k, { rate: 0.75, minGap: 0.1 });
    const land = guarded("stamp", () => {
      // And down.
      a.play("stomp_crunch", k); a.play("gore_burst", 0.9 * k); a.play("head_splat", 0.6 * k); a.play("bodyfall", 0.5 * k);
      if (this.textures.exists("fx-headburst")) {
        if (!this.anims.exists("headburst")) this.anims.create({ key: "headburst", frames: this.anims.generateFrameNumbers("fx-headburst", { start: 0, end: 11 }), frameRate: 16 });
        const P = this.P, fx = this.add.sprite(Math.round(P.sx(head.x, head.y)), Math.round(P.sy(head.x, head.y) - P.S * (e.punch ? 1.5 : 0.25)), "fx-headburst", 0).setDepth(1e6 - 1).setScale(2.2 * (P.S / PPM));
        fx.play("headburst"); fx.once("animationcomplete", () => fx.destroy());
      }
      // Out in every direction from where the head was, most of it away from the boot.
      const away = by ? Math.atan2(head.y - by.y, head.x - by.x) : 0;
      for (let i = 0; i < 9; i++) { const an = (i / 9) * Math.PI * 2; this.spray(head.x, head.y, 0.25, Math.cos(an), Math.sin(an), 12, 2.4); }
      this.spray(head.x, head.y, 0.3, Math.cos(away), Math.sin(away), 40, 3.2);
      this.gibs(head.x, head.y, 34);
      // (The lion's head: stuffing by the armful, and one plastic eye that lands and stays.)
      if (this.spriteFor0(who).base === "mascot") { for (let i = 0; i < 5; i++) { const an = (i / 5) * Math.PI * 2; this.shards(head.x, head.y, 0.4, Math.cos(an), Math.sin(an), 16, false); } this.drops.push({ x: head.x, y: head.y, z: 0.5, vx: 2.5, vy: 4.5, vz: 5.5, r: 0.2, c: 0xffffff }, { x: head.x, y: head.y, z: 0.5, vx: 2.6, vy: 4.6, vz: 5.5, r: 0.09, c: 0x101010 }); }
      this.pools.push({ x: head.x, y: head.y, r: 0.15, max: 2.1, grow: 1.4 });
      this.flashAt.set(who.id, performance.now());
      this.cracks.push({ x: head.x, y: head.y, z: 0.25, at: performance.now(), big: true });
      if (mine || k > 0.6) {
        this.trauma = Math.min(1, this.trauma + (mine ? 0.9 : 0.5)); this.hitStopUntil = performance.now() + (mine ? 240 : 90);
        this.kick = { x: Math.cos(away) * 9, y: 7 };
        this.buzz([70, 30, 140]);
      }
      if (mine) this.bark("stomp", 1, true);
      // The neck, for a second: three or four pulses, each weaker, away from the body.
      const out = Math.atan2(head.y - who.y, head.x - who.x);
      [320, 640, 980, 1350].forEach((ms, i) => setTimeout(guarded("stamp", () => {
        if (!this.s.actors[who.id]?.splat) return;
        if (i === 0) a.play("gore_spurt", 0.7 * k);
        this.spray(head.x, head.y, 0.2, Math.cos(out), Math.sin(out), 12 - i * 2, 1.5 - i * 0.25);
        this.pools.push({ x: head.x + Math.cos(out) * (0.3 + i * 0.2), y: head.y + Math.sin(out) * (0.3 + i * 0.2), r: 0.08, max: 0.55 - i * 0.08, grow: 0.5 });
      }), ms));
    });
    if (wind) setTimeout(land, wind); else land();
  }
  choking = new Map<string, number>();
  /** When his fist last went back (hands.ts swing): the blow that follows does not start the punch again. */
  windUpAt = 0;
  /** His blow with what is in his hand, if he has a sheet for it here and now (and it is drawn): else null, the punch.
   *  On the rampage it comes quicker (a third off), as everything he does does. */
  weaponBlow(): { sheet: string; ms: number; land: number } | null {
    const pc = this.pc, it = pc?.hand ? this.s.items[pc.hand] : undefined, wb = it ? GROZZ_WEAPON[it.def] : undefined;
    if (!pc || !wb) return null;
    const { base, rc } = this.spriteFor(pc);
    if ((base !== "fan" && base !== "fandress") || !this.bank.sheetReady(this.bank.variant(base, rc), wb.sheet, true)) return null;
    return this.ultraWas ? { ...wb, ms: Math.round(wb.ms * 0.68) } : wb;
  }
  startCine(ms: number, opts: { focus?: { x: number; y: number }; lead?: { x: number; y: number }; zoomAdd?: number; slow?: number; caption?: string }): void {
    const now = performance.now();
    this.cine = { until: now + ms, focus: opts.focus ?? null, lead: opts.lead ?? null, zoomAdd: opts.zoomAdd ?? 1 };
    if (opts.slow) this.slowUntil = Math.max(this.slowUntil, now + opts.slow);
    document.body.classList.add("cine");
    // Black bars only when the camera goes somewhere else; a beat on Grozz himself keeps the screen whole
    // (owner, 3 Dec: the cut-scenes break immersion).
    document.body.classList.toggle("cinenear", !opts.focus || this.distTo(opts.focus.x, opts.focus.y) < 9);
    $("cineCap").textContent = opts.caption ?? "";
    if (opts.caption) this.capSaid = { text: opts.caption, at: performance.now() };
  }
  stepCine(): void {
    const s = this.s, pc = this.pc;
    if (this.cine && performance.now() > this.cine.until) { this.cine = null; document.body.classList.remove("cine"); if (this.sceneOn) this.nextBeat(); }
    // The players' entrance: a beep and a clunk as the card opens it.
    if (pc) {
      const inDoor = Math.abs(pc.x - (VENUE.id === "sf" ? 56.5 : -56.5)) < 0.9 && pc.y > -56.2 && pc.y < -52.8;
      if (inDoor && !this.wasInDoor) this.audio?.play("swipe", 1, { minGap: 2 });
      this.wasInDoor = inDoor;
    }
    if (!pc || this.cine) return;
    const ar = areaAt(pc.x, pc.y), m = s.match!, live = m.phase === "live" || m.phase === "restart";
    const key = `${VENUE.id}:${s.stadium!.arrivedAt}`;
    // Walking out of the tunnel: the camera pushes in behind you and looks up the pitch; the noise rises.
    if (ar.id === "tunnel" && pc.vy > 0.5 && !this.cineDone.has(key + "tunnel")) {
      this.cineDone.add(key + "tunnel");
      this.startCine(2400, { lead: { x: 0, y: 7 }, zoomAdd: 1, caption: "Out of the tunnel" });
      this.audio.play("goal_roar", 0.35, { minGap: 5 }); this.audio.play("chant_eng", 0.6, { minGap: 5 });
    }
    // Onto the pitch while the game's on: slow motion, a push-in, the whole ground reacting.
    if (ar.pitch && ar.id === "pitch" && live && !this.cineDone.has(key + "invade")) {
      this.cineDone.add(key + "invade");
      // (Naked, no caption: the booth is already saying what he is, and that is the one line of writing. naked.ts.)
      this.startCine(1800, { focus: { x: pc.x + pc.vx * 0.8, y: pc.y + pc.vy * 0.8 }, zoomAdd: 1, slow: 900, caption: pc.naked ? "" : "Pitch invader" });
      this.audio.play("crowd_jeer", 0.9, { minGap: 5 }); this.audio.play("goal_roar", 0.5, { minGap: 5 });
    }
  }
  fightZoomUntil = 0;
  ultraWas = false;
  snitchSaidAt = -1e9;
  /** A limb going, or a head: a white crack at the place, a ring out from it (so it reads on red and in a crowd). */
  cracks: { x: number; y: number; z: number; at: number; big: boolean }[] = [];
  rainG: Phaser.GameObjects.Graphics | null = null;
  ghost: Phaser.GameObjects.Sprite | null = null;
  slowUntil = 0;
  decals = 0;

  impact(byId: string, whoId: string, dx: number, dy: number, k: number, closeness: number): void {
    const s = this.s, by = s.actors[byId], who = s.actors[whoId], now = performance.now();
    if (!who) return;
    const mine = byId === this.pc?.id || whoId === this.pc?.id;
    // Your own blows stop the world for a beat (longer for heavier ones) and jolt the camera along
    // the blow; other people's fights nearby just shake it a little.
    if (mine) {
      const ko = k >= 2 || (who.downUntil - this.s.tick > 300 && byId === this.pc?.id);
      this.hitStopUntil = Math.max(this.hitStopUntil, now + (ko ? 140 : k > 1 ? 90 : 55));
      this.trauma = Math.min(1, this.trauma + (ko ? 0.6 : k > 1 ? 0.45 : 0.32));
      this.kick = { x: dx * (ko ? 7 : k > 1 ? 5 : 3), y: dy * (ko ? 7 : k > 1 ? 5 : 3) };
      // A knockout or a killing: everything slows right down for a moment.
      if (k >= 2 || (who.downUntil - this.s.tick > 300 && byId === this.pc?.id)) {
        this.slowUntil = now + 450;
        // A big one: close in on it, in slow motion, letterboxed.
        // (Not in fight mode: a rampage keeps its buttons and its pace; the slow beat and the jolt are enough.)
        if (!this.cine && !this.hands.combat) this.startCine(1500, { focus: { x: who.x + dx * 0.8, y: who.y + dy * 0.8 }, zoomAdd: 2, slow: 1100, caption: k >= 2 ? "" : "Sparko" });
      }
    } else if (closeness > 0.4) this.trauma = Math.min(1, this.trauma + 0.15 * k);
    if (mine || (this.pc && Math.hypot(who.x - this.pc.x, who.y - this.pc.y) < 6)) this.fightZoomUntil = now + 2600;
    if (whoId === this.pc?.id) { const v = $("hurt"); v.classList.remove("on"); void v.offsetWidth; v.classList.add("on"); }
    this.flashAt.set(whoId, now);
    // (The blow lands on the punch's fourth frame: anyone else's punch starts there; his own has wound up already.)
    // (His weapon blow under way is left to finish, even when the weapon broke on landing and is no longer in his hand:
    // a chair, a cue or a bottle went straight from its own blow to a punch.)
    const cur = this.lunge.get(byId), going = !!cur?.wb && now - cur.at < cur.wb.ms;
    const wb = byId === this.pc?.id ? this.weaponBlow() : null, dur = wb ? wb.ms : PUNCH_MS, land = wb ? wb.land : 0.37;
    if (by && byId !== whoId && !going && !(byId === this.pc?.id && now - this.windUpAt < dur)) this.lunge.set(byId, { dx, dy, at: now - dur * land, wb });
    this.burst = { x: who.x - dx * 0.3, y: who.y - dy * 0.3, at: now, k };
    this.spray(who.x, who.y, 1.55, dx, dy, Math.round(16 * k), 1 + k * 0.5);
    // Ultra violence: his blows take bits off. Three times the blood, a fan of it either side, teeth and worse.
    if (byId === this.pc?.id && this.ultraWas) {
      this.spray(who.x, who.y, 1.55, dx, dy, Math.round(34 * k), 2.6);
      this.spray(who.x, who.y, 1.4, dx - dy * 0.6, dy + dx * 0.6, 14, 1.8); this.spray(who.x, who.y, 1.4, dx + dy * 0.6, dy - dx * 0.6, 14, 1.8);
      this.gibs(who.x + dx * 0.3, who.y + dy * 0.3, 7);
      this.cracks.push({ x: who.x - dx * 0.1, y: who.y - dy * 0.1, z: 1.5, at: now, big: false });
      this.pools.push({ x: who.x + dx * 0.8, y: who.y + dy * 0.8, r: 0.08, max: 0.7, grow: 0.5 });
    }
  }

  /** Throw drops of blood from a point at a height (metres), mostly along (dx, dy). */
  spray(x: number, y: number, z: number, dx: number, dy: number, n: number, speed: number): void {
    for (let i = 0; i < n; i++) {
      const sp = speed * (1.5 + Math.random() * 3), a = Math.atan2(dy, dx) + (Math.random() - 0.5) * 1.3;
      this.drops.push({ x, y, z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 1 + Math.random() * 2.5, r: 0.05 + Math.random() * 0.09 });
    }
    if (this.drops.length > 400) this.drops.splice(0, this.drops.length - 400);
  }

  /** Broken glass: pale bits (brown for a bottle) thrown on the way the thing was going, that lie where they land. */
  shards(x: number, y: number, z: number, dx: number, dy: number, n: number, brown: boolean): void {
    const COL = brown ? [0x7a4a1a, 0x9a6a2a, 0x5a3a12, 0xc09040] : [0xe8f2f2, 0xcfe0e0, 0xffffff, 0xa8c8c8];
    for (let i = 0; i < n; i++) {
      const a = Math.atan2(dy, dx) + (Math.random() - 0.5) * 2.2, sp = 2 + Math.random() * 7;
      this.drops.push({ x, y, z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 1 + Math.random() * 4, r: 0.03 + Math.random() * 0.05, c: COL[i % COL.length] });
    }
  }

  /** Bits of head: bigger, paler lumps among the blood. */
  gibs(x: number, y: number, n: number): void {
    const COL = [0xd98c8c, 0xe8dcc8, 0xb07a7a, 0x9c2020, 0xc9a0a0];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 5;
      this.drops.push({ x, y, z: 0.3, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 2 + Math.random() * 3, r: 0.09 + Math.random() * 0.12, c: COL[i % COL.length] });
    }
  }

  /** Move the blood in the air; what lands becomes a spot on the floor that stays. */
  /** Pieces of men in the air and on the grass (the exploding ball: storyView.ts story_gibs). Each is a PixelLab picture
   *  turned a quarter at a time as it tumbles; on the ground it lies where it landed, for the rest of the match. */
  limbs: { x: number; y: number; z: number; vx: number; vy: number; vz: number; rots: HTMLCanvasElement[]; r: number; spin: number; bounced: boolean; down: boolean; m: number; t?: number }[] = [];
  private limbPics = new Map<string, HTMLCanvasElement[]>();
  /** A picture (one square cell of a strip) turned a quarter at a time, for things that tumble. */
  private rotsOf(tex: string, variant: number): HTMLCanvasElement[] | null {
    if (!this.textures.exists(tex)) return null;
    const key = `${tex}#${variant}`;
    let rots = this.limbPics.get(key);
    if (!rots) {
      const src = this.textures.get(tex).getSourceImage() as HTMLImageElement, C = src.height, n = Math.max(1, Math.round(src.width / C)), v = variant % n;
      rots = [0, 1, 2, 3].map((q) => {
        const cv = document.createElement("canvas"); cv.width = cv.height = C;
        const cx = cv.getContext("2d")!; cx.imageSmoothingEnabled = false;
        cx.translate(C / 2, C / 2); cx.rotate((q * Math.PI) / 2); cx.drawImage(src, v * C, 0, C, C, -C / 2, -C / 2, C, C);
        return cv;
      });
      this.limbPics.set(key, rots);
    }
    return rots;
  }
  /** Something thrown from the stand onto the pitch (a booing crowd: plastic pints and bottles), landing at tx, ty. */
  litter(fx: number, fy: number, tx: number, ty: number): void {
    if (!this.stage) return;
    const rots = this.rotsOf(Math.random() < 0.65 ? "ico-pint" : "ico-bottle", 0);
    if (!rots) return;
    const T = 1.2 + Math.random() * 0.5, z0 = 3;
    this.limbs.push({ x: fx, y: fy, z: z0, vx: (tx - fx) / T * 1.65, vy: (ty - fy) / T * 1.65, /* (the air takes about 40% of it on the way) */ vz: (7 * T * T - z0) / T, rots, r: Math.floor(Math.random() * 4), spin: 6 + Math.random() * 6, bounced: true, down: false, m: 0.5 });
    if (this.limbs.length > 90) this.limbs.shift();
  }
  limb(x: number, y: number, kind: "arm" | "leg" | "head" | "torso" | "guts", variant: number, speed: number): boolean {
    if (!this.stage) return false;
    const rots = this.rotsOf(`fx-gib-${kind}`, variant);
    if (!rots) return false;
    const an = Math.random() * Math.PI * 2, v0 = speed * (0.6 + Math.random() * 0.8);
    this.limbs.push({ x, y, z: 0.9, vx: Math.cos(an) * v0, vy: Math.sin(an) * v0, vz: 4 + Math.random() * 4, rots, r: Math.floor(Math.random() * 4), spin: 8 + Math.random() * 10, bounced: false, down: false, m: kind === "guts" ? 0.45 : 0.9 });
    // (The guts at half size: as big as a man's leg they were too much. Owner, 6 Dec.)
    if (this.limbs.length > 90) this.limbs.shift();
    return true;
  }

  stepGore(dms: number): void {
    const P = this.P, dt = Math.min(0.05, dms / 1000), S = P.S;
    for (const l of this.limbs) {
      if (!this.replay.on) l.t ??= this.s.tick;
      if (l.down) continue;
      l.x += l.vx * dt; l.y += l.vy * dt; l.z += l.vz * dt; l.vz -= 14 * dt; l.vx *= 0.985; l.vy *= 0.985;
      l.r += l.spin * dt;
      if (l.z > 0) continue;
      l.z = 0;
      // One bounce, then it lies (on its side: the pictures are drawn lying), with a little of its blood under it.
      if (!l.bounced && l.vz < -3) { l.bounced = true; l.vz *= -0.3; l.vx *= 0.45; l.vy *= 0.45; l.spin *= 0.5; continue; }
      l.down = true; l.r = Math.round(l.r / 2) * 2;
      this.pools.push({ x: l.x, y: l.y, r: 0.06, max: 0.22, grow: 0.4 }); // (Smaller than the piece: a pool bigger than it made every limb a red mound. Critic, Stage 4.)
    }
    const g = this.decalG, live = !this.replay.on;
    if (this.decals > 1500) { g.clear(); this.decals = 0; }
    this.drops = this.drops.filter((d) => {
      d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.vz -= 14 * dt; d.vx *= 0.97; d.vy *= 0.97;
      if (d.z > 0) return true;
      const r = Math.max(1, Math.round(d.r * S * (0.8 + Math.random() * 0.6)));
      this.spat.push({ x: d.x, y: d.y, w: r, h: Math.max(1, Math.round(r * 0.7)), c: d.c ?? (Math.random() < 0.5 ? 0x6e0b0b : 0x8a1010), t: live ? this.s.tick : (this.replay.on?.frames.at(-1)?.tick ?? this.s.tick) });
      return false;
    });
    // (Painted in for good once no replay can reach back to it; or the oldest, past six hundred.)
    if (live) {
      const old = this.s.tick - REPLAY_KEEP;
      let n = 0;
      while (n < this.spat.length && (this.spat[n].t < old || this.spat.length - n > 600)) {
        const q = this.spat[n++];
        g.fillStyle(q.c, 0.9).fillRect(Math.round(P.sx(q.x, q.y)), Math.round(P.sy(q.x, q.y)), q.w, q.h);
        this.decals++;
      }
      if (n) this.spat.splice(0, n);
    }
    for (const p of this.pools) {
      if (live) p.t ??= this.s.tick;
      if (!this.goreShown(p.t)) continue;
      // (Under a dead footballer the pool stops short of his length, so from a seat he is a man in his blood, kit and
      // legs out on the grass, not a red puddle with a smudge in it. Critic, 3 Dec.)
      if (!p.seen && live) { p.seen = true; if (Object.values(this.s.actors).some((a) => a.fb && (a.dead || a.downUntil > this.s.tick) && Math.hypot(a.x - p.x, a.y - p.y) < 1.4)) p.max = Math.min(p.max, 0.75); }
      if (p.r < p.max) p.r = Math.min(p.max, p.r + p.grow * dt);
      if (p.r >= p.max && live && this.s.tick - p.t! > REPLAY_KEEP) {
        // Fully spread, and older than any replay: paint it in for good (a dark centre, a ragged edge).
        this.decals += drawPool(g as any, Math.round(P.sx(p.x, p.y)), Math.round(P.sy(p.x, p.y)), p.r * S, 0.75, p.x * 13.7 + p.y * 7.3, p.milk);
        p.baked = true;
      }
    }
    this.pools = this.pools.filter((p) => !p.baked);
    this.trauma = Math.max(0, this.trauma - dt * 1.7);
  }

  honk() {
    const r = dispatch(this.w, { verb: "horn", actor: this.pc.id });
    if (r.ok) { this.audio.play("horn", 1, { minGap: 0.5 }); this.d3.shout("BEEP BEEP!", this.s.tick, "#fde047"); }
  }

  cycleDriveView() {
    const order: DriveView[] = ["chase", "cab", "map"];
    this.driveView = order[(order.indexOf(this.driveView) + 1) % order.length];
    try { localStorage.setItem("kd-drive", this.driveView); } catch { /* ignore */ }
    $("viewBtn").textContent = this.driveView === "chase" ? "Chase" : this.driveView === "cab" ? "Cab" : "Map";
  }

  applyInput() {
    const pc = this.pc;
    if (!pc) return;
    const k = this.keys;
    if (this.inCab()) {
      // Wheel and pedals: up to go, down to brake and reverse, left and right to steer.
      let steer = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
      let throttle = (k.W.isDown || k.UP.isDown ? 1 : 0) - (k.S.isDown || k.DOWN.isDown ? 1 : 0);
      if (this.joyId !== -1) { steer = clamp(this.jx, -1, 1); throttle = clamp(-this.jy, -1, 1); if (Math.abs(throttle) < 0.2) throttle = 0; }
      pc.drive = { steer, throttle };
      pc.moveX = pc.moveY = 0;
      return;
    }
    if (pc.drive) pc.drive = undefined;
    let x = (k.D.isDown || k.RIGHT.isDown ? 1 : 0) - (k.A.isDown || k.LEFT.isDown ? 1 : 0);
    let y = (k.S.isDown || k.DOWN.isDown ? 1 : 0) - (k.W.isDown || k.UP.isDown ? 1 : 0);
    let run = k.SHIFT.isDown;
    if (this.joyId !== -1) { x = this.jx; y = this.jy; run = Math.hypot(x, y) > 0.85; }
    if (this.pt && (Math.hypot(x, y) > 0.3 || this.walkTo)) this.pt.active(true);
    // Moving off: whatever you had open on someone folds away (it never stops you walking).
    if (this.ring && Math.hypot(x, y) > 0.35) this.closeRing();
    if (this.scoped) {
      // Through the scope: the stick nudges the aim (slowly), you can't walk, and it sways unless you steady it.
      const now = performance.now(), steady = this.steadyFrom && now - this.steadyFrom < 3000;
      const shake = steady ? 0.15 : this.steadyFrom && now - this.steadyFrom >= 3000 ? 1.8 : 1, t = now / 1000;
      pc.facing += x * 0.009 + (Math.sin(t * 1.3) * 0.0022 + Math.sin(t * 3.1 + 1) * 0.0012) * shake;
      this.scopePitch = Math.sin(t * 1.7) * 6 * shake;
      pc.moveX = pc.moveY = 0;
      return;
    }
    if (this.fp?.on) {
      // First person: left and right turn you, up and down walk you forward and back.
      pc.facing += x * 0.055;
      const fwd = -y, mag = Math.abs(fwd) < 0.12 ? 0 : run ? 1 : 0.8;
      pc.moveX = Math.cos(pc.facing) * Math.sign(fwd) * mag; pc.moveY = Math.sin(pc.facing) * Math.sign(fwd) * mag;
      if (Math.abs(x) > 0.1 && !mag) { pc.moveX = Math.cos(pc.facing) * 0.001; pc.moveY = Math.sin(pc.facing) * 0.001; }
      return;
    }
    let l = Math.hypot(x, y);
    // (Sat down, the stick does nothing either: the Leave your seat button is the only way up.)
    if (pc.seated && !pc.heldBy) { pc.moveX = 0; pc.moveY = 0; return; }
    if (pc.effects.drunk > this.s.tick && l > 0.1) {
      const wob = Math.sin(this.s.tick * 0.05) * 0.5;
      const c = Math.cos(wob), sn = Math.sin(wob);
      [x, y] = [x * c - y * sn, x * sn + y * c];
    }
    l = Math.hypot(x, y);
    // Steering yourself calls off a walk-over (and what was queued after it); otherwise the walk-over steers.
    // A thumb resting on the stick shouldn't call it off: it takes a proper push.
    if ((this.pursue || this.nextPursue) && l > 0.45) { this.pursue = null; this.nextPursue = null; }
    if (this.walkTo && l > 0.3) this.walkTo = null;
    if (!this.pursue && this.nextPursue) { this.pursue = this.nextPursue; this.nextPursue = null; }
    if (this.pursue && l <= 0.45) { this.walkTo = null; this.stepPursue(); return; }
    if (this.pendingUse && l > 0.3) this.pendingUse = null;
    if (this.pendingUse && this.stepUse()) return;
    if (this.walkTo && l <= 0.3) { this.stepWalk(); return; }
    const g = this.P.ground(x, y);
    const k2 = l > 1 ? 1 / l : 1;
    // A light push is a full walk; past the edge of the stick is a run.
    const mag = run ? 1 : Math.min(0.85, l * 1.6);
    pc.moveX = l > 0.12 ? (g.x / (l || 1)) * mag * (l > 1 ? 1 : 1) * k2 * (l > 1 ? l : 1) : 0;
    pc.moveY = l > 0.12 ? (g.y / (l || 1)) * mag * k2 * (l > 1 ? l : 1) : 0;
  }

  styleOf(a: Actor): FigureStyle {
    const s = this.s, tick = s.tick, m = s.match!;
    const skin = SKIN[Math.abs(hash(a.id)) % SKIN.length];
    // (A man stabbed stays on his feet for the moment of the thrust, then goes: from the seat it read as a crouch.
    // Critic, 3 Dec.)
    const down = (!!a.dead && !(performance.now() < (this.stabbedAt.get(a.id) ?? -1e9) + StadiumScene.STAB_STAND)) || (a.downUntil > tick && !((a.effects.carving ?? 0) > tick)) || (a.fb ? a.fb.stunUntil > tick + 20 && !((a.fb.full ?? 0) > tick) : false);
    if (a.fb && a.fb.controlled) {
      // Him, in the kit: same belly, new colours.
      const team = m.teams[a.fb.team];
      return { shirt: team.colour, trim: team.colour2, shorts: a.fb.team === 0 ? 0x1b2a6b : team.colour2, skin, down, girth: 1.75, height: 1.75, ring: 0xffffff };
    }
    if (a.fb) {
      const team = m.teams[a.fb.team], gk = a.fb.role === "GK";
      return { shirt: gk ? (a.fb.team === 0 ? 0x2fbf71 : 0xf08a24) : team.colour, trim: gk ? 0x10202a : team.colour2, shorts: a.fb.team === 0 ? 0x1b2a6b : team.colour2, skin, down, ring: a.fb.star ? 0xf2c94c : null };
    }
    if (a.off) {
      const ref = a.off.job === "referee";
      return { shirt: ref ? 0x15171a : 0xd9e021, trim: ref ? 0xf2c94c : 0x15171a, shorts: 0x15171a, skin, down };
    }
    const outer = a.worn.outer ? defOf(s.items[a.worn.outer]) : undefined;
    const inner = a.worn.inner ? defOf(s.items[a.worn.inner]) : undefined;
    const shirtDef = outer && outer.slot === "outer" && outer.role !== "steward" ? outer : inner;
    let shirt = shirtDef?.colour ?? 0x3d4a5c, trim = shirtDef?.colour2 ?? 0x222222;
    const job = a.npc?.job;
    if (job === "police") { shirt = 0x101830; trim = 0xffffff; }
    if (job === "barman" || job === "seller" || job === "cook") { shirt = 0xf0ece2; trim = 0x333333; }
    if (job === "driver") { shirt = 0x2d5a8a; trim = 0x1a3050; }
    if (job === "worker") { shirt = 0xf08a24; trim = 0x8a4a10; } // the lorry's orange: he's the one that goes with it
    if (job === "cleaner") { shirt = 0x6a7a8a; trim = 0x445566; }
    if (outer?.role === "referee") { shirt = outer.colour!; trim = outer.colour2!; }
    const vest = a.worn.outer && defOf(s.items[a.worn.outer]).id === "hivis" ? 0xd9e021 : null;
    const headDef = a.worn.head ? defOf(s.items[a.worn.head]) : undefined;
    const faceDef = a.worn.face ? defOf(s.items[a.worn.face]) : undefined;
    const hat = headDef ? headDef.colour ?? 0x101830 : null;
    const face = faceDef ? { colour: faceDef.colour ?? 0xf0a0c0, kind: (faceDef.faceCover ?? 0) >= 1 ? "full" as const : faceDef.id === "moustache" ? "tache" as const : "glasses" as const } : null;
    const isPc = a.id === s.stadium!.pc;
    if (job === "armed") { shirt = 0x1a1d22; trim = 0x0a0a0a; }
    // A borrowed face: their skin, not his, and nothing drawn over it.
    const borrowed = a.worn.face && s.items[a.worn.face].def === "face" ? s.items[a.worn.face].of : undefined;
    let skin2 = borrowed ? SKIN[Math.abs(hash(borrowed)) % SKIN.length] : skin;
    if (s.stadium!.flags[`face_${a.id}`]) skin2 = 0x8a1a1a;
    if ((a.effects.bloody ?? 0) > tick) trim = 0x9a0a0a;
    return {
      shirt, trim, shorts: 0x2b3b55, skin: skin2, down: down || !!a.dead, vest: job === "armed" ? 0x2a2d33 : vest, hat: job === "armed" ? 0x15171a : hat, face: borrowed ? null : face,
      girth: isPc ? 1.75 : a.npc?.job === "fan" || a.npc?.job === "local" ? 1.1 + (Math.abs(hash(a.id)) % 5) * 0.08 : 1,
      height: a.seated ? 1.2 : isPc ? 1.75 : 1.8,
      // (Not while he watches a payoff: it was a grey disc at the edge of every goal. Under a job's men, red: in a ring of
      // black jackets nothing but the one chevron said which three were his. Critic, 10 Dec.)
      ring: isPc ? (this.s.stadium!.ending || this.jobs?.id === "watch" ? null : 0xffffff) : this.jobMen().has(a.id) && !down && !a.dead ? 0xff3b4e : null,
    };
  }

  draw(dms: number) {
    const P = this.P, s = this.s, tick = s.tick, pc = this.pc, st = s.stadium!, m = s.match!;
    let g = this.g;
    for (const l of this.layers) l.clear().setVisible(false);
    const st3 = this.stage, V3 = st3?.vehicles ?? null;
    st3?.startFrame();
    this.shadowG.clear();
    const sprites = this.useSprites && this.bank.ready();
    const seenSprites = new Set<string>();
    this.rimSeen.clear(); this.relevantNow();
    this.pcHidden = false;
    /** `flat`: (3D) painted on the ground; `x`: (3D) where across the world it stands, so it is hidden exactly as its owner is. */
    type Thing = { d: number; draw: () => void; spr?: (depth: number) => void; flat?: boolean; x?: number; y?: number };
    const things: Thing[] = [];
    const cam = this.cameras.main;
    const view = cam.worldView;
    const onScreen = (x: number, y: number, pad = 60) => {
      pad *= P.S / 16;
      const sx = P.sx(x, y), sy = P.sy(x, y);
      return sx > view.x - pad && sx < view.right + pad && sy > view.y - pad && sy < view.bottom + pad * 2;
    };

    // Walls: a textured face towards the camera and a cap on top, cut down low (the Escapists way) so
    // you can see over them; faded when you're behind one. Holes knocked in them are gaps.
    setBreaches(st.breaches);
    // The world's pictures: buildings with fronts and roofs (cut away when you're inside), props, the ground's shell.
    const world = sprites ? this.worldThings(things, onScreen) : { hides: (_w: unknown) => false, low: (_w: unknown) => null as BuildingSpec | null };
    this.wallSeen = new Set();
    for (const wl of SOLID) {
      if (wl.gate === "cabindoor") continue; // an open doorway (only shut on a man being held in there)
      if (!onScreen(wl.x + wl.w / 2, wl.y + wl.h / 2, 200 + Math.max(wl.w, wl.h) * P.S / 2)) continue;
      if ((!this.stage && world.hides(wl)) || (sprites && wl.prop)) continue;
      // (The side gate stands open, light inside, with its three stewards in front of it: what they're keeping him out
      // of is there to see. Owner, 4 Dec: "the three stewards guarding the ground should be outside an open door to the
      // ground hence why you're incentivized to deal with them." It was a gap in the wall that read as nothing.)
      const open = wl.gate === "sidegate" || (wl.gate && st.gates[wl.gate] && st.gates[wl.gate].until > tick);
      // Doors that are doors: a steel staff door (standing open when it's open), the players' double doors.
      const doorKind = wl.gate === "playersdoor" ? "door_players" : wl.gate === "officedoor" || wl.gate === "staffdoor" || wl.gate === "sidegate" ? (open ? "door_open" : "door_shut") : null;
      if (sprites && doorKind && this.textures.exists(`k-${doorKind}`)) {
        const dx = wl.x + wl.w / 2, dy = wl.y + wl.h, id = `door-${wl.gate}`, dk = this.gateDoors.pick(this.textures, wl.gate!, doorKind, !!open, performance.now(), (o) => this.doorSound(o, dx, dy)); // (seen to swing: gatedoors.ts)
        things.push({ d: dy + 0.02, draw: () => {}, spr: (dep) => {
          let im = this.worldSprites.get(id) as Phaser.GameObjects.Image | undefined;
          if (!im) { im = this.add.image(0, 0, dk).setOrigin(0.5, 1); this.worldSprites.set(id, im); }
          this.worldSeen.add(id);
          im.setTexture(dk).setPosition(Math.round(P.sx(dx, dy)), Math.round(P.sy(dx, dy))).setDepth(dep).setVisible(true).setAlpha(1).setScale(P.standing && P.S === PPM ? 1 : P.S / PPM);
        } });
        if (open) continue;
      }
      if (this.stage) continue; // the walls themselves stand in the 3D world
      if (open) { things.push({ d: wl.y + wl.h, draw: () => g.fillStyle(0x88cc88, 0.35).fillRect(...P.rect(wl.x, wl.y, wl.w, wl.h)) }); continue; }
      if (!P.standing || !sprites) {
        things.push({ d: wl.y + wl.h, draw: () => {
          const [rx, ry, rw, rh] = P.rect(wl.x, wl.y, wl.w, wl.h);
          if (!P.standing) { g.fillStyle(wl.top, 1).fillRect(rx, ry, rw, rh); return; }
          const lift = Math.min(wl.h3, 1.6) * P.KZ * P.S;
          g.fillStyle(wl.colour, 1).fillRect(rx, ry + rh - lift, rw, lift).fillStyle(wl.top, 1).fillRect(rx, ry - lift, rw, rh);
        } });
        continue;
      }
      const inside = world.low(wl);
      const vh = inside ? 1.1 : wl.gate ? Math.min(wl.h3, 2) : wl.h3 <= 1.2 ? wl.h3 : Math.min(wl.h3, 1.6);
      const mat = inside && wl.h3 > 1.2 ? inside.mat : matOf(wl.colour, wl.h3, wl.gate);
      const lift = Math.round(vh * P.S), cap = CAP[mat] ?? wl.top;
      const behind = (y1: number) => !!pc && !pc.hiddenIn && pc.x > wl.x - 0.6 && pc.x < wl.x + wl.w + 0.6 && pc.y < y1 && pc.y > y1 - vh - 1.2 && vh > 1.15;
      // The face, a tiled texture standing on the wall's front edge.
      const fx = Math.round(P.sx(wl.x, 0)), fy = Math.round(P.sy(0, wl.y + wl.h)), fw = Math.max(1, Math.round(wl.w * P.S));
      const fa = behind(wl.y + wl.h) ? 0.35 : 1;
      if (fa < 1) this.pcHidden = true;
      things.push({ d: wl.y + wl.h, draw: () => {}, spr: (dep) => {
        const id = `${fx},${fy},${fw},${lift},${mat}`;
        let ts = this.wallSprites.get(id);
        if (!ts) {
          ts = this.add.tileSprite(fx, fy - lift, fw, lift, `mat-${mat}`).setOrigin(0);
          ts.setTilePosition(fx, (64 - (lift % 64)) % 64);
          this.wallSprites.set(id, ts);
        }
        this.wallSeen.add(id);
        ts.setVisible(true).setDepth(dep).setAlpha(fa);
      } });
      // The cap: in one-metre slices along a wall running up the screen, so people beside it sort properly.
      const n = wl.h > 1.3 ? Math.ceil(wl.h) : 1;
      for (let i = 0; i < n; i++) {
        const y0 = wl.y + (wl.h * i) / n, y1 = wl.y + (wl.h * (i + 1)) / n, a = behind(y1) ? 0.35 : 1;
        things.push({ d: y1 + 1e-4, draw: () => {
          const x = fx, y = Math.round(P.sy(0, y0)) - lift, h = Math.round(P.sy(0, y1)) - Math.round(P.sy(0, y0));
          g.fillStyle(cap, a).fillRect(x, y, fw, h);
          if (i === 0) g.fillStyle(0xffffff, 0.18 * a).fillRect(x, y, fw, 1);
          g.fillStyle(0x000000, 0.28 * a).fillRect(x, y, 1, h).fillRect(x + fw - 1, y, 1, h);
          if (i === n - 1) g.fillStyle(0x000000, 0.35 * a).fillRect(x, y + h - 1, fw, 1);
        } });
      }
    }

    // Rubble where a wall used to be.
    for (const b of st.breaches) {
      if (!onScreen(b.x, b.y, 120)) continue;
      things.push({ d: b.y - 1.5, flat: true, draw: () => g.fillStyle(0x2a2622, 0.55).fillEllipse(P.sx(b.x, b.y), P.sy(b.x, b.y), b.r * 2.6 * P.S, b.r * 1.6 * P.S * (P.standing ? P.K : 1)) });
      for (let i = 0; i < 14; i++) {
        const a = i * 2.39996 + b.t, rr = b.r * (0.25 + ((i * 37) % 11) / 11 * 0.9);
        const x = b.x + Math.cos(a) * rr, y = b.y + Math.sin(a) * rr * 0.8, sz = 0.25 + ((i * 13) % 7) / 7 * 0.45;
        things.push({ d: y, x, draw: () => {
          const sx = P.sx(x, y), sy = P.sy(x, y, P.standing ? sz * 0.5 : 0);
          g.fillStyle(i % 3 ? 0x8a8f96 : 0xb4b9bf, 1).fillRect(sx - sz * P.S / 2, sy - sz * P.S / 2, sz * P.S, sz * P.S * 0.7);
        } });
      }
    }

    // Fire alarm call points: red boxes on the wall.
    SPOTS.alarmPoints.forEach((p, i) => {
      if (!onScreen(p.x, p.y)) return;
      const used = !!st.flags[`alarmUsed${i}`], ringing = (st.flags.alarmUntil ?? 0) > tick;
      const near = pc && Math.hypot(pc.x - p.x, pc.y - p.y) < 1.6;
      things.push({ d: p.y + 0.05, x: p.x, draw: () => {
        const sx = P.sx(p.x, p.y), sy = P.sy(p.x, p.y, P.standing ? 1.3 : 0), z = P.S * 0.42;
        g.fillStyle(0xd7263d, 1).fillRect(sx - z / 2, sy - z / 2, z, z);
        g.fillStyle(used ? 0x333333 : 0xf1f4f1, 1).fillRect(sx - z / 4, sy - z / 4, z / 2, z / 2);
        if (ringing && used && Math.floor(tick / 15) % 2) g.fillStyle(0xffd34c, 0.9).fillCircle(sx, sy - z, z / 3);
        if (near && !used) g.lineStyle(1.5, 0xf2c94c, 0.5 + 0.4 * Math.sin(tick * 0.15)).strokeCircle(sx, sy, P.S * 0.55);
      } });
    });

    // The concourse windows in the outer wall: whole, or with a brick through them.
    if (sprites) windows().forEach((wp, i) => {
      if (!onScreen(wp.x, wp.y)) return;
      const key = windowBroken(this.w, i) ? "window_broken" : "window", tk = this.textures.exists(`k-${key}`) ? `k-${key}` : `k-${key}-src`;
      if (!this.textures.exists(tk)) return;
      things.push({ d: 45.7, draw: () => {}, spr: (dep) => {
        let im = this.worldSprites.get(`win-${i}`) as Phaser.GameObjects.Image | undefined;
        if (!im) { im = this.add.image(0, 0, tk).setOrigin(0.5, 1); this.worldSprites.set(`win-${i}`, im); }
        this.worldSeen.add(`win-${i}`);
        im.setTexture(tk).setPosition(Math.round(P.sx(wp.x, 45)), Math.round(P.sy(wp.x, 45, 0.75))).setDepth(dep).setVisible(true).setAlpha(1).setScale(P.standing && P.S === PPM ? 1 : P.S / PPM);
      } });
    });
    // Explosions (PixelLab, owner 4 Dec: "animate explosions with pixel lab, they look a bit stupid and basic"): a
    // flash, a rolling fireball, and it breaks up, 17 frames, drawn standing up where it went off.
    this.booms = this.booms.filter((b) => performance.now() - b.t0 < StadiumScene.BOOM_MS * 17);
    if (this.textures.exists("fx-explosion")) for (const b of this.booms) {
      if (!onScreen(b.x, b.y, 40)) continue;
      const id = `boom-${b.id}`, f = Math.min(16, Math.floor((performance.now() - b.t0) / StadiumScene.BOOM_MS));
      things.push({ d: b.y + 0.5, draw: () => {}, spr: (dep) => {
        let im = this.worldSprites.get(id);
        if (!im) { im = this.add.image(0, 0, "fx-explosion", 0).setOrigin(0.5, 0.72); this.worldSprites.set(id, im); }
        this.worldSeen.add(id);
        (im as Phaser.GameObjects.Image).setFrame(f).setPosition(Math.round(P.sx(b.x, b.y)), Math.round(P.sy(b.x, b.y, b.z))).setDepth(dep + 5).setVisible(true).setAlpha(1).setScale((b.m * P.S) / 100);
      } });
    }
    // The lads' bottles under the filler at the far end of each pipe (hydroView.ts).
    if (this.textures.exists(RACK.key)) for (const r of drinkRacks(this.w)) {
      if (!onScreen(r.x, r.y)) continue;
      things.push({ d: r.y, draw: () => {}, spr: (dep) => {
        let im = this.worldSprites.get(r.id);
        if (!im) { im = this.add.image(0, 0, RACK.key, 0).setOrigin(0.5, RACK.originY); this.worldSprites.set(r.id, im); }
        this.worldSeen.add(r.id);
        (im as Phaser.GameObjects.Image).setFrame(r.frame).setPosition(Math.round(P.sx(r.x, r.y)), Math.round(P.sy(r.x, r.y))).setDepth(dep).setVisible(true).setAlpha(1).setScale((RACK.w * P.S) / RACK.px);
      } });
    }
    // Items lying around, and fixtures.
    for (const id in s.items) {
      const it = s.items[id], l = it.loc;
      if (l.k !== "ground" && l.k !== "air") continue;
      if (it.def === "lorry_cargo" || (sprites && (it.def === "police_box" || it.def === "kitbag"))) continue;
      const onR = it.onRoof ? roofs().find((r) => r.id === it.onRoof) : undefined, roofH = onR ? this.roofLift(onR, l.y) : 0;
      const def = defOf(it), x = l.x, y = l.y, z = l.k === "air" ? l.z : roofH;
      if (!onScreen(x, y)) continue;
      if (it.def === "bicycle") {
        // Ridden: drawn with its rider. Parked (or dropped on its side): its picture.
        if (Object.values(s.actors).some((a) => a.bike === id) || (!V3 && !this.textures.exists("w-bike8"))) continue;
        const nearB = pc && Math.hypot(pc.x - x, pc.y - y) < 2.6;
        if (V3) V3.bikeAt(id, x, y, it.facing ?? 0, !!it.fallen);
        else things.push({ d: y, draw: () => {}, spr: (dep) => {
          let im = this.worldSprites.get(`item-${id}`);
          if (!im) { im = this.add.image(0, 0, "w-bike8", 0).setOrigin(0.5, 0.72); this.worldSprites.set(`item-${id}`, im); }
          this.worldSeen.add(`item-${id}`);
          (im as Phaser.GameObjects.Image).setFrame(dirIndex(it.facing ?? 0)).setPosition(Math.round(P.sx(x, y)), Math.round(P.sy(x, y))).setDepth(dep).setVisible(true).setAlpha(1).setAngle(it.fallen ? 75 : 0).setScale(P.standing && P.S === PPM ? 1 : (P.S / PPM) * (P.standing ? 1 : 0.85));
        } });
        if (nearB) things.push({ d: y + 1e-4, x, draw: () => g.lineStyle(3, 0xf2c94c, 0.5 + 0.4 * Math.sin(tick * 0.15)).strokeCircle(P.sx(x, y), P.sy(x, y) - P.S * 0.3, P.S * 0.9) });
        continue;
      }
      const near = pc && Math.hypot(pc.x - x, pc.y - y) < 2.6 && this.focusItem === id;
      if (sprites && (def.size !== "huge" || it.def === "keg") && ICONS.has(it.def) && this.textures.exists(`ico-${it.def}`)) {
        // Its picture, half size (a 48 px icon is 0.75 m across), lying where it fell or flying.
        this.shadowG.fillStyle(0x000000, 0.3).fillEllipse(Math.round(P.sx(x, y)), Math.round(P.sy(x, y)), P.S * 0.6, P.S * 0.22);
        // Thrown hard: a streak behind it, so the eye gets where it came from as well as where it is.
        const fast = l.k === "air" && Math.hypot(l.vx, l.vy) > 14 ? l : null;
        things.push({ d: onR ? 1e5 + y : y, draw: () => {
          if (!fast) return;
          for (let i = 1; i <= 3; i++) {
            const bx = x - fast.vx * 0.022 * i, by = y - fast.vy * 0.022 * i;
            g.lineStyle(Math.max(1, 4 - i), 0xffffff, 0.5 - i * 0.13).lineBetween(P.sx(x - fast.vx * 0.022 * (i - 1), y - fast.vy * 0.022 * (i - 1)), P.sy(x - fast.vx * 0.022 * (i - 1), y - fast.vy * 0.022 * (i - 1), z) - P.S * 0.2, P.sx(bx, by), P.sy(bx, by, z) - P.S * 0.2);
          }
        }, spr: (dep) => {
          let im = this.worldSprites.get(`item-${id}`);
          const ik = this.textures.exists(`icoW-${it.def}`) ? `icoW-${it.def}` : `ico-${it.def}`;
          if (!im) { im = this.add.image(0, 0, ik); this.worldSprites.set(`item-${id}`, im); }
          this.worldSeen.add(`item-${id}`);
          im.setTexture(ik).setOrigin(0.5, 0.9).setScale(it.def === "keg" ? 0.75 : 0.5).setPosition(Math.round(P.sx(x, y)), Math.round(P.sy(x, y, z))).setDepth(dep).setVisible(true).setAlpha(1).setAngle(l.k === "air" ? (tick * (fast ? 34 : 12)) % 360 : 0);
          if (this.relevant.has(`item-${id}`)) this.rim(`item-${id}`, im, dep);
        } });
        if (near && l.k === "ground") things.push({ d: y + 1e-4, x, draw: () => g.lineStyle(3, 0xf2c94c, 0.5 + 0.4 * Math.sin(tick * 0.15)).strokeCircle(P.sx(x, y), P.sy(x, y) - P.S * 0.2, P.S * 0.55) });
        continue;
      }
      // Hampers get the hamper picture.
      const pic = sprites && (it.def === "kit_hamper" || it.def === "laundry") && this.textures.exists("k-hamper-src") ? "k-hamper-src" : null;
      if (pic) {
        things.push({ d: y, draw: () => {}, spr: (dep) => {
          let im = this.worldSprites.get(`item-${id}`);
          if (!im) { im = this.add.image(0, 0, pic).setOrigin(0.5, 0.92); this.worldSprites.set(`item-${id}`, im); }
          this.worldSeen.add(`item-${id}`);
          im.setPosition(Math.round(P.sx(x, y)), Math.round(P.sy(x, y))).setDepth(dep).setVisible(true).setAlpha(1);
        } });
        if (near) things.push({ d: y + 1e-4, x, draw: () => g.lineStyle(3, 0xf2c94c, 0.5 + 0.4 * Math.sin(tick * 0.15)).strokeCircle(P.sx(x, y), P.sy(x, y) - P.S * 0.3, P.S * 0.9) });
        continue;
      }
      things.push({ d: y, x, draw: () => {
        const sx = P.sx(x, y), sy = P.sy(x, y, z);
        // (The confiscation locker in the stewards' cabin is built in 3D: interiors.ts.)
        if (def.size === "huge" && this.stage && it.def === "locker" && areaAt(x, y).id === "cabin") { /* built */ }
        else if (def.size === "huge") {
          const h = (it.def === "locker" ? 1.9 : 1) * P.KZ * P.S, wdt = P.S * (it.def === "locker" ? 1.4 : 0.8);
          g.fillStyle(def.colour ?? 0x777777, 1).fillRect(sx - wdt / 2, sy - h, wdt, h);
          g.lineStyle(1, 0x000000, 0.4).strokeRect(sx - wdt / 2, sy - h, wdt, h);
          if (it.spiked) g.fillStyle(0x9cff9c, 0.6).fillCircle(sx, sy - h - 3, 2.5);
        } else {
          g.fillStyle(0x000000, 0.3).fillEllipse(P.sx(x, y), P.sy(x, y), P.S * 0.6, P.S * 0.25);
          g.fillStyle(def.colour ?? 0xffffff, 1).fillRoundedRect(sx - P.S * 0.25, sy - P.S * 0.35, P.S * 0.5, P.S * 0.35, 2);
        }
        if (near && l.k === "ground") g.lineStyle(1.5, 0xf2c94c, 0.5 + 0.4 * Math.sin(tick * 0.15)).strokeCircle(sx, sy - P.S * 0.2, P.S * 0.55);
      } });
    }

    // Vehicles: a box at any angle, with the faces towards the camera shaded.
    const box = (x: number, y: number, len: number, wid: number, h: number, facing: number, side: number, top: number, alpha = 1) => {
      const c = Math.cos(facing), sn = Math.sin(facing);
      const corner = (a: number, b: number) => ({ x: x + c * a - sn * b, y: y + sn * a + c * b });
      const pts = [corner(len / 2, wid / 2), corner(len / 2, -wid / 2), corner(-len / 2, -wid / 2), corner(-len / 2, wid / 2)];
      const scr = (p: { x: number; y: number }, z: number) => ({ x: P.sx(p.x, p.y), y: P.sy(p.x, p.y, z) });
      g.fillStyle(0x000000, 0.3 * alpha).fillPoints(pts.map((p) => scr({ x: p.x + 0.3, y: p.y + 0.3 }, 0)) as any, true);
      if (P.standing) {
        // Side faces back to front; the roof then covers the far ones.
        const faces = [0, 1, 2, 3].map((i) => [pts[i], pts[(i + 1) % 4]]).sort((p, q) => (p[0].y + p[1].y) - (q[0].y + q[1].y));
        for (const [a, b] of faces) g.fillStyle(side, alpha).fillPoints([scr(a, 0), scr(b, 0), scr(b, h), scr(a, h)] as any, true);
      }
      g.fillStyle(top, alpha).fillPoints(pts.map((p) => scr(p, P.standing ? h : 0)) as any, true);
      g.lineStyle(1, 0x000000, 0.35 * alpha).strokePoints(pts.map((p) => scr(p, P.standing ? h : 0)) as any, true);
    };
    // (A cut-away to the hotel's dock looks over the parked coach: its roof hid the lad who goes down there.
    // While the cut is on, the coach stays out of the picture.)
    const cutAt = this.sceneOn ? this.cine?.focus : null;
    for (const v of Object.values(st.vehicles)) {
      if (!onScreen(v.x, v.y, 220)) continue;
      const isBus = v.kind === "bus";
      if (isBus && cutAt && !v.drivenBy && Math.hypot(cutAt.x - v.x, cutAt.y - v.y) < 12 && cutAt.y < v.y - 2) continue;
      const len = isBus ? BUS_LEN : LORRY_LEN, wid = isBus ? BUS_WID : LORRY_WID, h = isBus ? 3.2 : 3;
      const team = isBus ? m.teams[1] : null;
      const depth = v.y + Math.abs(Math.sin(v.facing)) * len / 2 + Math.abs(Math.cos(v.facing)) * wid / 2;
      if (V3) {
        // In 3D it is a model: the coach in its team's colours with the hold up when it's open; the dray with its tailboard down and the kegs coming off.
        const open = isBus ? holdOpen(v) : v.state === "loading" || v.state === "unloading";
        if (isBus) { V3.team(team!.colour, team!.colour2, team!.name, team!.short); V3.coachAt(v.id, v.x, v.y, v.facing, open, !!v.crashed); }
        else {
          const R = VENUE.delivery.route, toBay = v.route.length >= 2 && v.route[v.route.length - 2] === R[R.length - 2] && v.route[v.route.length - 1] === R[R.length - 1];
          const left = Math.max(0, v.until - tick) / 60;
          const load = v.state === "loading" ? 1 - 0.4 * Math.min(1, left / 50) : v.state === "unloading" ? 0.2 + 0.8 * Math.min(1, left / 40) : toBay ? 1 : 0.2;
          V3.lorryAt(v.id, v.x, v.y, v.facing, open, load, VENUE.delivery.name);
        }
        continue;
      }
      const key8 = isBus ? "w-coach8" : "w-lorry8";
      if (sprites && this.textures.exists(key8)) {
        // An eight-way PixelLab picture: the coach painted in the team's colour.
        things.push({ d: depth, draw: () => {}, spr: (dep) => {
          let im = this.worldSprites.get(`veh-${v.id}`);
          if (!im) { im = this.add.image(0, 0, key8, 0); this.worldSprites.set(`veh-${v.id}`, im); }
          this.worldSeen.add(`veh-${v.id}`);
          const size = (this.textures.get(key8).getSourceImage() as HTMLCanvasElement).height;
          const scale = Math.max(1, Math.round((len * P.S * 1.05) / (size * 0.88)));
          im.setTexture(key8, dirIndex(v.facing)).setOrigin(0.5, 0.62).setScale(scale).setPosition(P.sx(v.x, v.y), P.sy(v.x, v.y)).setDepth(dep).setVisible(true);
          if (isBus) im.setTint(v.crashed ? 0x6a6a6a : team!.colour); else im.clearTint();
          im.setAngle(v.crashed ? 6 : 0);
        } });
        const open = isBus ? holdOpen(v) : v.state === "loading" || v.state === "unloading";
        if (open) things.push({ d: depth + 0.001, draw: () => {
          // The back, open: a dark doorway the width of the body and two doors swung out (was a floating black disc).
          const rr = { x: v.x - Math.cos(v.facing) * (len / 2), y: v.y - Math.sin(v.facing) * (len / 2) }, px2 = -Math.sin(v.facing), py2 = Math.cos(v.facing);
          const hw = (isBus ? 0.9 : 1.05), cx0 = P.sx(rr.x, rr.y), cy0 = P.sy(rr.x, rr.y, 0.9);
          g.fillStyle(0x120d08, 0.92).fillRect(cx0 - Math.abs(px2) * hw * P.S - (Math.abs(px2) < 0.5 ? 0.25 * P.S : 0), cy0 - 0.55 * P.S, Math.max(0.5 * P.S, Math.abs(px2) * hw * 2 * P.S), 1.0 * P.S);
          g.lineStyle(Math.max(2, P.S * 0.09), 0xc8ccd2, 1);
          for (const sd of [-1, 1]) { const hx = rr.x + px2 * hw * sd, hy = rr.y + py2 * hw * sd, ex = hx + px2 * 0.75 * sd - Math.cos(v.facing) * 0.55, ey = hy + py2 * 0.75 * sd - Math.sin(v.facing) * 0.55; g.lineBetween(P.sx(hx, hy), P.sy(hx, hy, 0.9), P.sx(ex, ey), P.sy(ex, ey, 0.9)); }
        } });
        continue;
      }
      things.push({ d: depth, draw: () => {
        if (isBus) {
          box(v.x, v.y, len, wid, h, v.facing, v.crashed ? 0x444444 : team!.colour2, v.crashed ? 0x666666 : team!.colour);
          // Windscreen at the front, and the name along the roof.
          const fx = v.x + Math.cos(v.facing) * (len / 2 - 0.6), fy = v.y + Math.sin(v.facing) * (len / 2 - 0.6);
          box(fx, fy, 0.8, wid * 0.9, h + 0.05, v.facing, 0x223344, 0x2f4a66);
          const lx2 = P.sx(v.x, v.y), ly2 = P.sy(v.x, v.y, h);
          g.fillStyle(0xffffff, 0.92).fillRect(lx2 - P.S * 2.2, ly2 - P.S * 0.25, P.S * 4.4, P.S * 0.55);
        } else {
          box(v.x, v.y, len, wid, h, v.facing, 0xb8862f, 0xd9a441);
          const fx = v.x + Math.cos(v.facing) * (len / 2 - 0.9), fy = v.y + Math.sin(v.facing) * (len / 2 - 0.9);
          box(fx, fy, 1.8, wid, h * 0.85, v.facing, 0x1d3f66, 0x2d5a8a);
        }
        const open = isBus ? holdOpen(v) : v.state === "loading" || v.state === "unloading";
        if (open) {
          const rr = { x: v.x - Math.cos(v.facing) * (len / 2), y: v.y - Math.sin(v.facing) * (len / 2) };
          g.fillStyle(0x1a1208, 0.9).fillCircle(P.sx(rr.x, rr.y), P.sy(rr.x, rr.y, 0.8), P.S * 0.7);
        }
      } });
    }

    // Traffic on the ring road.
    for (const c of st.traffic ?? []) {
      if (!onScreen(c.x, c.y, 260)) continue;
      const key = `w-${c.kind}8`;
      if (V3) V3.carAt(c.id, c.kind, c.x, c.y, c.dir === 1 ? 0 : Math.PI);
      else {
      if (!sprites || !this.textures.exists(key)) continue;
      this.shadowG.fillStyle(0x000000, 0.3).fillEllipse(Math.round(P.sx(c.x + 0.2, 0)), Math.round(P.sy(0, c.y + 0.3)), 4.4 * P.S, 1.6 * P.S);
      things.push({ d: c.y + 0.9, draw: () => {}, spr: (dep) => {
        let im = this.worldSprites.get(c.id);
        if (!im) { im = this.add.image(0, 0, key, 0); this.worldSprites.set(c.id, im); }
        this.worldSeen.add(c.id);
        im.setTexture(key, dirIndex(c.dir === 1 ? 0 : Math.PI)).setOrigin(0.5, 0.68).setScale(1).setPosition(Math.round(P.sx(c.x, c.y)), Math.round(P.sy(c.x, c.y))).setDepth(dep).setVisible(true).setAlpha(1).setAngle(0).clearTint();
      } });
      }
      if (c.kind === "policecar" && (st.flags.armedAt || st.policeCalled)) things.push({ d: c.y + 0.91, x: c.x, draw: () => {
        const on = Math.floor(tick / 8) % 2, x = P.sx(c.x, c.y), y = P.sy(c.x, c.y, 1.55);
        g.fillStyle(on ? 0x2a6cff : 0xff2a2a, 1).fillRect(Math.round(x - 8), Math.round(y), 6, 4).fillStyle(on ? 0xff2a2a : 0x2a6cff, 1).fillRect(Math.round(x + 2), Math.round(y), 6, 4);
        g.fillStyle(on ? 0x2a6cff : 0xff2a2a, 0.18).fillCircle(x, y, P.S * 1.6);
      } });
    }

    // The car you've nicked: driven or left where you got out (flashing its lights if it's a police car).
    const mc = st.myCar;
    if (mc && V3) { if (onScreen(mc.x, mc.y, 260)) V3.carAt("mycar", mc.kind, mc.x, mc.y, mc.facing, mc.damage); }
    else if (mc && sprites && this.textures.exists(`w-${mc.kind}8`) && onScreen(mc.x, mc.y, 260)) {
      const key = `w-${mc.kind}8`;
      this.shadowG.fillStyle(0x000000, 0.3).fillEllipse(Math.round(P.sx(mc.x + 0.2, 0)), Math.round(P.sy(0, mc.y + 0.3)), 4.4 * P.S, 1.6 * P.S);
      things.push({ d: mc.y + 0.9, draw: () => {}, spr: (dep) => {
        let im = this.worldSprites.get("mycar");
        if (!im) { im = this.add.image(0, 0, key, 0); this.worldSprites.set("mycar", im); }
        this.worldSeen.add("mycar");
        im.setTexture(key, dirIndex(mc.facing)).setOrigin(0.5, 0.68).setScale(1).setPosition(Math.round(P.sx(mc.x, mc.y)), Math.round(P.sy(mc.x, mc.y))).setDepth(dep).setVisible(true).setAlpha(1).setAngle(0)
          .setTint(mc.damage > 6 ? 0x9a8f86 : mc.damage > 2 ? 0xd0c8c0 : 0xffffff);
      } });
    }
    // A parked car going off: its indicators flashing.
    if ((st.flags.carAlarmUntil ?? 0) > tick && Math.floor(tick / 10) % 2 === 0) {
      const ax = st.flags.carAlarmX ?? 0, ay = st.flags.carAlarmY ?? 0;
      things.push({ d: ay + 1, x: ax, draw: () => { g.fillStyle(0xffa21a, 0.9).fillCircle(P.sx(ax - 1.9, ay), P.sy(ax, ay, 0.7), 3).fillCircle(P.sx(ax + 1.9, ay), P.sy(ax, ay, 0.7), 3); g.fillStyle(0xffa21a, 0.15).fillCircle(P.sx(ax, ay), P.sy(ax, ay, 0.6), P.S * 2.2); } });
    }

    // The police horse on its own (riderless, or with you up top).
    const hs = st.horse;
    if (hs && sprites && onScreen(hs.x, hs.y, 200)) {
      // (These two pictures have no walking sheet, which the usual test asks for: it always failed, and the horse
      // was drawn with the officer still in the saddle, riderless or with Grozz up. Until its own picture has
      // arrived it is not drawn at all rather than drawn with the wrong man on it.)
      const base: Base = hs.rider ? "horsefan" : "horsefree";
      if (this.bank.hasRot(base)) {
        this.shadowG.fillStyle(0x000000, 0.3).fillEllipse(Math.round(P.sx(hs.x, hs.y)), Math.round(P.sy(hs.x, hs.y)), 2.6 * P.S, 0.9 * P.S);
        things.push({ d: hs.y, draw: () => {}, spr: (dep) => {
          const key = this.bank.variant(base, {});
          let sp = this.spritePool.get("horse-entity");
          if (!sp) { sp = this.add.sprite(0, 0, `${key}-rot`, 0); this.spritePool.set("horse-entity", sp); }
          seenSprites.add("horse-entity");
          const di = dirIndex(hs.facing), anim = hs.speed > 6 && this.bank.sheetReady(key, "run") ? "run" : hs.speed > 0.4 && this.bank.sheetReady(key, "walk") ? "walk" : this.bank.sheetReady(key, "idle") ? "idle" : null;
          if (anim) { const n = this.frames(`${key}-${anim}`); sp.setTexture(`${key}-${anim}`, di * n + Math.floor(tick * (anim === "run" ? 0.25 : anim === "walk" ? 0.15 : 0.08)) % n); }
          else sp.setTexture(`${key}-rot`, di);
          sp.setOrigin(0.5, feetOf(base) / cellOf(base)).setPosition(Math.round(P.sx(hs.x, hs.y)), Math.round(P.sy(hs.x, hs.y))).setDepth(dep).setVisible(true).setAlpha(1).setAngle(0).setScale(1).setCrop().clearTint();
        } });
      }
    }

    // People.
    for (const id in s.actors) {
      const a = s.actors[id];
      if (a.hiddenIn || (a.fb && a.fb.status === "gone" && !a.dead && a.fb.lying === undefined)) continue;
      if (st.horse?.rider === a.id) continue; // drawn as the horse
      // Out of the match and lying where he went down: the first-aiders' stretcher, under him (stretchers.ts).
      { const sj = a.fb?.lying !== undefined ? stretcherOf(this.w, a.id) : undefined;
        if (sj && sj.phase !== "out" && onScreen(sj.x, sj.y)) things.push({ d: sj.y - 0.001, x: sj.x, y: sj.y, draw: () => this.stretcher(g, sj.x, sj.y, sj.phase === "carry" ? STRETCHER_Z - 0.05 : 0.03) }); }
      if (!onScreen(a.x, a.y)) continue;
      if (this.finale.hides(a)) { this.spritePool.get(a.id)?.setVisible(false); continue; }
      // In a room: only the people in it.
      if (this.roomShown && a !== pc && !this.stage) { const rr = this.blds.find((b) => b.id === this.roomShown)?.rect; if (rr && !(a.x > rr.x0 - 0.3 && a.x < rr.x1 + 0.3 && a.y > rr.y0 - 0.3 && a.y < rr.y1 + 0.3)) continue; }
      // (Not under a burst head while the boot is still coming down: the stamp lays its own. Critic, 4 Dec.)
      if (a.dead && !this.finale.puppets.has(a.id) && !(a.splat && !this.splatShown(a, 250))) things.push({ d: a.y - 0.4, flat: true, draw: () => g.fillStyle(0x6a0a0a, 0.85).fillEllipse(P.sx(a.x, a.y), P.sy(a.x, a.y), P.S * 2.4, P.S * (P.standing ? 1.1 : 1.8)) });
      if (a.npc?.job === "dog") {
        // His sprite (walking, running, going for someone) when it's loaded; the drawn dog if not.
        if (this.textures.exists("ronson-walk")) {
          // With his teeth in a man (dogBite): he wrenches from side to side across the pull, and a strip of the
          // man stays stretched between them.
          const mfx = this.maulFx, mnow = performance.now(), mv = mfx && mnow - mfx.at < 620 ? this.s.actors[mfx.who] : undefined;
          const wr = mv ? Math.sin(mnow * 0.05) : 0, wx = mv ? -mfx!.dy * wr * 0.2 + mfx!.dx * 0.12 * Math.abs(wr) : 0, wy = mv ? mfx!.dx * wr * 0.2 + mfx!.dy * 0.12 * Math.abs(wr) : 0;
          things.push({ d: a.y, draw: () => {
            g.fillStyle(0x000000, 0.3).fillEllipse(P.sx(a.x, a.y), P.sy(a.x, a.y), P.S * 1.1, P.S * 0.35);
            if (mv) {
              const fa = Math.atan2(mv.y - a.y, mv.x - a.x), u = P.S / 32;
              const jx = P.sx(a.x + wx + Math.cos(fa) * 0.55, a.y + wy + Math.sin(fa) * 0.55), jy = P.sy(a.x + wx + Math.cos(fa) * 0.55, a.y + wy + Math.sin(fa) * 0.55, 0.55);
              const vx = P.sx(mv.x, mv.y), vy = P.sy(mv.x, mv.y, 0.35);
              g.lineStyle(3.4 * u, 0x4a0606, 1).lineBetween(jx, jy, vx, vy);
              g.lineStyle(1.8 * u, 0xc2261c, 1).lineBetween(jx, jy, vx, vy);
              for (let i = 1; i <= 3; i++) g.fillStyle(0x9a1010, 1).fillRect(jx + (vx - jx) * (i / 4) - u, jy + (vy - jy) * (i / 4) + u * (1 + ((Math.floor(mnow / 40) + i * 3) % 5)), 2 * u, 3 * u);
              g.fillStyle(0x8a0e0e, 1).fillCircle(jx, jy, 2.6 * u);
            }
          }, spr: (dep) => {
            const sp = Math.hypot(a.vx, a.vy), dg = this.s.stadium!.dog, di = dirIndex(mv ? Math.atan2(mv.y - a.y, mv.x - a.x) : a.facing);
            const attack = !!mv || (!!dg && dg.state === "sicced" && sp > 4.5), key = attack ? "ronson-lunge" : sp > 2.6 ? "ronson-run" : sp > 0.2 ? "ronson-walk" : "ronson-rot";
            const n = key === "ronson-rot" ? 1 : key === "ronson-lunge" ? 7 : 8, f = key === "ronson-rot" ? di : di * n + (Math.floor(performance.now() / (attack ? 60 : sp > 2.6 ? 70 : 110)) % n);
            let im = this.worldSprites.get("dog-sprite");
            if (!im) { im = this.add.image(0, 0, key, f); this.worldSprites.set("dog-sprite", im); }
            this.worldSeen.add("dog-sprite");
            im.setTexture(key, f).setOrigin(0.5, 74 / 88).setPosition(Math.round(P.sx(a.x + wx, a.y + wy)), Math.round(P.sy(a.x + wx, a.y + wy))).setDepth(dep).setVisible(true).setAlpha(1).setAngle(a.dead ? 90 : wr * 9)
              .setScale((P.standing && P.S === PPM ? 1 : P.S / PPM) * 0.95);
            // Tied up and itching for it, and you've not thought of him yet: he gets the warm rim too.
            if (!a.dead && st.dog?.state === "tied" && !this.curios.has("dog") && this.pc && Math.hypot(a.x - this.pc.x, a.y - this.pc.y) < 16) this.rim("dog-sprite", im, dep);
          } });
          continue;
        }
        things.push({ d: a.y, draw: () => this.drawDog(a, g) }); continue;
      }
      const st2 = this.styleOf(a), moving = Math.hypot(a.vx, a.vy) > 0.4;
      const mf = this.maulFx, mauled = mf && mf.who === a.id && performance.now() - mf.at < 620;
      const shiver = mauled ? Math.sin(performance.now() * 0.05) * 0.11 : (a.effects.frozen ?? 0) > tick ? Math.sin(tick * 1.7 + hash(a.id)) * 0.06 : 0;
      if (!sprites) { things.push({ d: a.y, draw: () => drawFigure(g, P, a.x + shiver, a.y, a.facing, st2, tick + hash(a.id), moving) }); continue; }
      // Shadow and ring on the ground, the sprite, then anything worn on the head.
      const sh = this.shadowG, Wd = 0.5 * (st2.girth ?? 1) * P.S, gx = P.sx(a.x, a.y), gy = P.sy(a.x, a.y);
      if (!a.seated) sh.fillStyle(0x000000, 0.28).fillEllipse(gx, gy, Wd * 2.2, Wd * 0.9 * (P.standing ? 1 : 2));
      // (The ring goes with the game's other rings on the ground, which the news' footage leaves out.)
      if (st2.ring && !document.body.classList.contains("setpiece")) ((this.ringG as unknown as Phaser.GameObjects.Graphics | null) ?? sh).lineStyle(3, st2.ring, 1).strokeEllipse(gx, gy, Wd * 2.9, Wd * (P.standing ? 1.25 : 2.9));
      seenSprites.add(a.id);
      // Up on the stand roof, or floating down under a canopy: drawn above everything.
      things.push({ d: a.roof || this.liftOf(a) > 0 ? 1e5 + a.y : a.y, draw: () => {}, spr: (depth) => { this.placeSprite(a, st2, shiver, moving, depth); const bt = a.fb ? ballsThrown(this, a.id) : null; if (bt && bt.soot > 0) { const k = bt.soot, ch = (c: number) => Math.round(255 - (255 - c) * k); this.spritePool.get(a.id)?.setTint((ch(0x74) << 16) | (ch(0x62) << 8) | ch(0x56)).setTintMode(Phaser.TintModes.MULTIPLY); } } });
      // Starkers: the telly's pixelated blur over the crotch (a little mosaic of skin tones that
      // shimmers as he moves), not drawn from behind.
      if (isNaked(a) && !st2.down && !a.seated && dirIndex(a.facing) !== 4) things.push({ d: a.y + 0.0004, x: a.x, y: a.y, draw: () => {
        const di = dirIndex(a.facing), side = di === 2 ? 1 : di === 6 ? -1 : di === 1 || di === 3 ? 0.5 : di === 7 || di === 5 ? -0.5 : 0;
        const cx = Math.round(P.sx(a.x + shiver, a.y) + side * P.S * 0.06), cy = Math.round(P.sy(a.x, a.y, this.liftOf(a) + 0.47));
        this.mosaic(g, cx, cy, Math.max(2, Math.round(P.S * 0.045)), Math.abs(side) === 1 ? 2 : 3, 3, Math.floor(tick / 6));
      } });
      // His shorts round his ankles after a goal, or the two of them on the halfway line (stadium/story.ts): the telly's
      // mosaic over it, bigger than Grozz's. (storyView.ts.)
      const mz = a.fb?.pose ? storyMosaic(this.s, a) : null;
      if (mz) things.push({ d: a.y + 0.0005, x: a.x, y: a.y, draw: () => {
        // (In 3D, on its own layer over everything: in the world it was behind his own sprite and never seen. Film, 5 Dec.)
        const top = this.pgTop, mg = (top as unknown as Phaser.GameObjects.Graphics | null) ?? g;
        if (top) top.at(mz.x, mz.y, 0.06);
        // (The stood-up sprites in 3D come out taller than these heights: measured off the film, 5 Dec.)
        const k = top ? 1.45 : 1, band = shortsDown(a), q = Math.max(3, Math.round(P.S * 0.05 * mz.big)), cx = Math.round(P.sx(mz.x, mz.y)), cy = Math.round(P.sy(mz.x, mz.y, mz.z * k));
        if (band !== null) {
          // The shorts in a ring at his ankles. (His legs are bared in the sprite: spriteFor.)
          const lw = Math.round(P.S * 0.36), ank = Math.round(P.sy(a.x, a.y, 0.07));
          mg.fillStyle(band, 1).fillRect(cx - Math.round(lw * 0.65), ank - Math.max(2, Math.round(P.S * 0.05)), Math.round(lw * 1.3), Math.max(3, Math.round(P.S * 0.07)));
        }
        this.mosaic(mg, cx, cy, q, mz.cols, mz.rows, Math.floor(tick / 6));
      } });
      // Out cold: little stars going round; the dead lie still in their own blood.
      if (knockedOut(this.w, a) && !a.dead) things.push({ d: a.y + 0.0003, x: a.x, y: a.y, draw: () => {
        const cx = P.sx(a.x, a.y), cy = P.sy(a.x, a.y, 0.7), t = tick * 0.08 + Math.abs(hash(a.id)) % 7;
        for (let i = 0; i < 3; i++) { const an = t + (i * Math.PI * 2) / 3; g.fillStyle(0xf2e94c, 1).fillRect(Math.round(cx + Math.cos(an) * 11) - 1, Math.round(cy + Math.sin(an) * 4) - 1, 3, 3); }
      } });
      // Phones held up to film a fight, with the odd flash.
      const gk = a.npc?.gawk;
      if (gk?.filming && gk.until > tick && !a.seated && a.downUntil <= tick) things.push({ d: a.y + 0.0002, x: a.x, y: a.y, draw: () => {
        const d = P.dir(gk.x - a.x, gk.y - a.y), px = Math.round(P.sx(a.x, a.y) + d.x * 9), py = Math.round(P.sy(a.x, a.y, 1.5) + Math.max(0, d.y) * 4);
        g.fillStyle(0x15171a, 1).fillRect(px - 3, py - 5, 6, 10);
        g.fillStyle(0xbfe3ff, 1).fillRect(px - 2, py - 4, 4, 7);
        if ((tick + Math.abs(hash(a.id))) % 150 < 3) g.fillStyle(0xffffff, 0.9).fillCircle(px, py - 4, 6);
      } });
      if (st2.hat || st2.face || (a.effects.bloody ?? 0) > tick || a.npc?.job === "police" || a.npc?.job === "armed")
        things.push({ d: a.y + 0.0001, x: a.x, y: a.y, draw: () => this.drawHeadwear(g, a, st2) });
    }
    // Photographers crouched behind each goal; their flashes go off when someone shoots.
    if (sprites && this.bank.has("lad")) {
      const key = this.bank.variant("lad", { shirt: 0x2a2d33, trim: 0x2a2d33, skin: 0xd9a47e });
      const flashing = performance.now() < this.flashesUntil;
      for (const sx of [-1, 1]) for (const [i, py] of [-9, -6, 5.5, 8.5].entries()) {
        const x = sx * 38.6, y = py, id = `photo${sx}${i}`;
        if (!onScreen(x, y, 120)) continue;
        things.push({ d: y, draw: () => {}, spr: (dep) => {
          let im = this.worldSprites.get(id);
          if (!im) { im = this.add.image(0, 0, `${key}-rot`, 0); this.worldSprites.set(id, im); }
          this.worldSeen.add(id);
          im.setTexture(`${key}-rot`, sx < 0 ? 2 : 6).setOrigin(0.5, FEET / CELL).setCrop(0, 0, CELL, 60).setPosition(Math.round(P.sx(x, y)), Math.round(P.sy(x, y)) + 14).setDepth(dep).setVisible(true).setAlpha(1).setAngle(0).clearTint();
        } });
        if (flashing && (i + Math.floor(performance.now() / 90)) % 3 === 0) things.push({ d: y + 0.01, x, draw: () => {
          const fx = P.sx(x + sx * 0.4, y), fy = P.sy(x, y, 1.1);
          g.fillStyle(0xffffff, 0.95).fillCircle(fx, fy, 5).fillStyle(0xffffff, 0.25).fillCircle(fx, fy, P.S * 0.9);
        } });
      }
    }

    // Ball and goals.
    const b = m.ball;
    if (!this.stage) {
      if (!ballsOwnBall(this)) things.push({ d: b.y + 0.01, draw: () => drawBall(g, P, b.x, b.y, b.z) });
      for (const sgn of [-1, 1]) things.push({ d: PITCH.goalW / 2, draw: () => drawGoalFrame(g, P, sgn) });
    }

    this.quietG.clear();
    // (No grey veil over the ground any more: the floors themselves are quieter; see ensureFloor.)
    // Up on a roof: the drop below dimmed, fading in and out.
    { const r = pc?.roof ? roofOf(pc) : undefined; this.roofDimK = Math.max(0, Math.min(1, this.roofDimK + (r ? 0.08 : -0.12)));
      if (r && this.roofDimK > 0 && !this.stage) { const k = this.roofDimK; things.push({ d: 9e4, draw: () => this.roofView(g, r, k) }); } }
    things.sort((p, q) => p.d - q.d);
    // Paint in order, starting a fresh graphics layer after each sprite.
    let order = 100, li = 0, open = false;
    const nextLayer = () => {
      let l = this.layers[li];
      if (!l) { l = this.add.graphics(); this.layers.push(l); }
      li++;
      l.setVisible(true).setDepth(order++);
      return l;
    };
    const pg = this.pg as unknown as Phaser.GameObjects.Graphics | null;
    for (const t of things) {
      if (t.spr) { this.stage?.bridge.note(order, t.d); t.spr(order++); open = false; continue; }
      // In 3D what a thing draws on itself goes into the world at its own depth (the roof dimmer, which covers the screen, stays on top).
      if (pg && t.d < 9e4) { g = pg; if (t.flat) this.pg!.flat(0.045); else this.pg!.at(t.x, t.y ?? t.d, t.y === undefined ? 0.05 : 0.06); t.draw(); open = false; continue; }
      if (!open) { g = nextLayer(); this.lastLayer = g; open = true; }
      t.draw();
    }
    g = nextLayer();
    const air = this.pgAir, airG = (air as unknown as Phaser.GameObjects.Graphics | null) ?? g;
    for (const [id, sp] of this.spritePool) if (!seenSprites.has(id)) sp.setVisible(false);
    for (const [id, r] of this.rimPool) if (!this.rimSeen.has(id)) r.setVisible(false);
    if (this.canopy && !this.pc?.chute) this.canopy.setVisible(false);
    // Behind a wall, roof or van: your outline drawn through it, so you never lose yourself.
    {
      const me = pc && this.spritePool.get(pc.id);
      if (!this.ghost) this.ghost = this.add.sprite(0, 0, "__DEFAULT").setDepth(9e6).setVisible(false);
      if (me && this.pcHidden && me.visible && !this.stage) {
        this.ghost.setTexture(me.texture.key, me.frame.name).setOrigin(me.originX, me.originY).setPosition(me.x, me.y).setScale(me.scaleX).setAngle(me.angle)
          .setTint(0xf2c94c).setTintMode(Phaser.TintModes.FILL).setAlpha(0.45).setVisible(true);
      } else this.ghost.setVisible(false);
    }
    for (const [id, sp] of this.worldSprites) if (!this.worldSeen.has(id)) sp.setVisible(false);
    for (const [id, ts] of this.wallSprites) if (!this.wallSeen.has(id)) ts.setVisible(false);
    for (const [id, ts] of this.shellSprites) if (!this.shellSeen.has(id)) ts.setVisible(false);
    for (const c of st.smoke) {
      if (c.until < tick) continue;
      air?.at(c.x, c.y + c.r * 0.4, 0.1);
      const left = (c.until - tick) / (60 * (c.kind === "stench" ? 20 : 25));
      const stink = c.kind === "stench";
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7 + tick * (stink ? 0.008 : 0.004), rr = c.r * (0.45 + 0.35 * Math.sin(i * 1.7 + tick * 0.01));
        const x = c.x + Math.cos(a) * rr * 0.7, y = c.y + Math.sin(a) * rr * 0.5;
        const col = stink ? (i % 2 ? 0x9bbf3a : 0x6f8f2a) : i % 2 ? 0xd9d9d4 : 0xbfc0bb;
        airG.fillStyle(col, (stink ? 0.28 : 0.55) * Math.min(1, left * 3)).fillEllipse(P.sx(x, y), P.sy(x, y, stink ? 0.6 : 1.2), c.r * P.S * 0.9, c.r * P.S * 0.6 * (P.standing ? P.K : 1));
      }
      // Stink lines wobbling up off it.
      if (stink) for (let i = 0; i < 5; i++) {
        const sx = c.x + Math.cos(i * 1.3) * c.r * 0.5, sy = c.y + Math.sin(i * 1.3) * c.r * 0.35, ph = (tick * 0.05 + i) % 2;
        airG.lineStyle(2, 0x7a9a2a, 0.7 * Math.min(1, left * 3));
        airG.beginPath(); airG.moveTo(P.sx(sx, sy), P.sy(sx, sy, 0.6 + ph));
        for (let k = 1; k <= 4; k++) airG.lineTo(P.sx(sx + Math.sin(k * 1.8 + tick * 0.1) * 0.25, sy), P.sy(sx, sy, 0.6 + ph + k * 0.25));
        airG.strokePath();
      }
      else airG.fillStyle(0xff5a36, 0.8).fillCircle(P.sx(c.x, c.y), P.sy(c.x, c.y), 3);
    }

    // Blood in the air and spreading pools; the white burst where a blow lands.
    this.stepGore(dms);
    for (const d of this.drops) {
      air?.at(d.x, d.y, 0.08);
      const r = Math.max(2, Math.round(d.r * P.S));
      airG.fillStyle(0x9a1010, 1).fillRect(Math.round(P.sx(d.x, d.y)), Math.round(P.sy(d.x, d.y, d.z)), r, r);
    }
    for (const p of this.pools) if (this.goreShown(p.t)) drawPool(this.shadowG as any, P.sx(p.x, p.y), P.sy(p.x, p.y), p.r * P.S, 0.75, p.x * 13.7 + p.y * 7.3, p.milk);
    for (const q of this.spat) if (this.goreShown(q.t)) this.shadowG.fillStyle(q.c, 0.9).fillRect(Math.round(P.sx(q.x, q.y)), Math.round(P.sy(q.x, q.y)), q.w, q.h);
    if (this.burst) {
      const age = (performance.now() - this.burst.at) / 110;
      if (age >= 1) this.burst = null;
      else {
        air?.at(this.burst.x, this.burst.y, 0.3);
        const bx = P.sx(this.burst.x, this.burst.y), by2 = P.sy(this.burst.x, this.burst.y, 1.45), R = P.S * (0.35 + age * 0.5) * this.burst.k;
        airG.fillStyle(0xffffff, 1 - age).fillCircle(bx, by2, R * 0.55);
        airG.lineStyle(3, 0xfff3c4, 1 - age);
        for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4 + 0.3; airG.lineBetween(bx + Math.cos(an) * R * 0.6, by2 + Math.sin(an) * R * 0.6, bx + Math.cos(an) * R * 1.3, by2 + Math.sin(an) * R * 1.3); }
      }
    }

    // A limb gone, a head gone: a jagged white crack, bone flying out of it, and (a head) a ring going out.
    if (this.cracks.length) {
      const nowC = performance.now();
      this.cracks = this.cracks.filter((c) => nowC - c.at < (c.big ? 460 : 300));
      for (const c of this.cracks) {
        const age = (nowC - c.at) / (c.big ? 460 : 300), cx = P.sx(c.x, c.y), cy = P.sy(c.x, c.y, c.z), R = P.S * (c.big ? 0.55 : 0.34), fade = 1 - age;
        air?.at(c.x, c.y, 0.3);
        const pts: Phaser.Math.Vector2[] = [];
        for (let i = 0; i < 14; i++) { const an = (i / 14) * Math.PI * 2 + c.x * 3.1, rr = R * (i % 2 ? 0.32 : 0.75 + 0.45 * Math.abs(Math.sin(i * 2.7 + c.y * 5))) * (0.6 + age * 0.7); pts.push(new Phaser.Math.Vector2(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr * 0.8)); }
        airG.fillStyle(0xffffff, Math.min(1, fade * 1.6)).fillPoints(pts, true);
        airG.lineStyle(Math.max(2, P.S * 0.03), 0x1a0606, Math.min(1, fade * 1.6)).strokePoints(pts, true, true);
        // Bone: short white splinters going out.
        airG.lineStyle(Math.max(2, P.S * 0.035), 0xfff8e0, fade);
        for (let i = 0; i < (c.big ? 9 : 5); i++) { const an = i * 2.399 + c.y * 2, d0 = R * (0.6 + age * (1.6 + (i % 3) * 0.5)), l = R * 0.28; airG.lineBetween(cx + Math.cos(an) * d0, cy + Math.sin(an) * d0 * 0.8 - age * P.S * 0.25, cx + Math.cos(an) * (d0 + l), cy + Math.sin(an) * (d0 + l) * 0.8 - age * P.S * 0.25); }
        if (c.big) airG.lineStyle(Math.max(3, P.S * 0.06) * fade, 0xffffff, fade).strokeEllipse(cx, cy, R * (1.2 + age * 5), R * (0.9 + age * 3.6));
      }
    }

    // Muzzle flash.
    // (Only a flash from this day's clock: a restart or a checkpoint winds the tick back, and the shot that killed him
    // stayed on the screen as a yellow ball on a string tied to him, half the next go. Owner, 4 Dec: "I don't get what
    // this tether and ball that randomly appears sometimes is.")
    if (this.flash && this.flash.until > tick && this.flash.until - tick <= 5) {
      air?.at(this.flash.x, this.flash.y, 0.3);
      const fx = P.sx(this.flash.x, this.flash.y), fy = P.sy(this.flash.x, this.flash.y, P.standing ? 1.3 : 0);
      airG.fillStyle(0xfff2a0, 0.95).fillCircle(fx, fy, P.S * 0.35);
      if (pc) airG.lineStyle(1.5, 0xfff2a0, 0.6).lineBetween(fx, fy, P.sx(pc.x, pc.y), P.sy(pc.x, pc.y, P.standing ? 1.1 : 0));
    }

    this.stirCrowd();
    if (sprites && P.standing) {
      const people: { x: number; y: number }[] = [];
      for (const id in s.actors) { const a = s.actors[id]; if (!a.hiddenIn && !a.seated && a.y > 45) people.push(a); }
      const van = this.placed.list.find((p) => p.key === "burgervan");
      const puddles = this.placed.list.filter((p) => p.key === "puddle");
      const heads: { x: number; y: number; h: number }[] = [];
      for (const a of people) if (heads.length < 14 && onScreen(a.x, a.y)) heads.push({ x: a.x, y: a.y, h: 1.6 });
      const here = pc ? areaAt(pc.x, pc.y) : null;
      this.drawRigs(); drawPranks(this);
      this.drawBeer();
      drawHydro(this);
      drawVat(this);
      drawBalls(this);
      drawPrep(this);
      this.drawFaces();
      this.drawBoards();
      this.drawEdgePips();
      { const rc = this.s.stadium!.recover, cd = rc ? document.querySelector("#custody .cd") : null; if (rc && cd) { const sec = Math.max(0, Math.ceil((rc.until - this.s.tick) / 60)); cd.textContent = `0:${String(sec).padStart(2, "0")}`; } }
      { const c = this.s.stadium!.custody, cd = c ? document.querySelector("#custody .cd") : null; if (c && cd) { const sec = Math.max(0, Math.ceil((c.until - this.s.tick) / 60)); cd.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`; } }
      this.fx.update(dms, VENUE.id, people, van ? { x: van.x, y: van.y } : null, cam.worldView, puddles, heads, !!here?.outside);
    }
    // Drizzle: a British November match day. Not indoors.
    {
      const here = pc ? areaAt(pc.x, pc.y) : null;
      if (!this.rainG) this.rainG = this.add.graphics().setDepth(9.9e6);
      this.rainG.clear();
      const inside = !!pc && !pc.roof && (!here?.outside && !here?.seats && !here?.pitch || this.blds.some((b) => pc.x > b.rect.x0 && pc.x < b.rect.x1 && pc.y > b.rect.y0 && pc.y < b.rect.y1));
      this.outdoorsNow = !inside && !this.inCab();
      if (!inside && !this.inCab() && !this.stage) {
        const v = cam.worldView, t = performance.now() / 1000, rg = this.rainG;
        rg.lineStyle(1, 0xc8d2dc, 0.22);
        for (let i = 0; i < 90; i++) {
          const fx = ((i * 7919) % 1000) / 1000, fy = ((i * 104729) % 1000) / 1000, sp = 0.6 + ((i * 31) % 10) / 25;
          const x = v.x + ((fx * v.width - t * 60 * sp) % v.width + v.width) % v.width;
          const y = v.y + ((fy * v.height + t * 520 * sp) % v.height);
          rg.lineBetween(Math.round(x), Math.round(y), Math.round(x - 3), Math.round(y + 10));
        }
      }
    }
    // Crowd bounce after a goal.
    if (this.crowdJump) {
      const j = Math.abs(Math.sin(this.crowdJump * 0.35)) * 3;
      this.crowdG.y = this.crowdJump > 0 ? -j : 0;
      if (this.crowdBlit) this.crowdBlit.y = this.crowdG.y;
      this.crowdJump += this.crowdJump > 0 ? -1 : 1;
    } else { this.crowdG.y = 0; if (this.crowdBlit) this.crowdBlit.y = 0; }

    // Aim marker and the player's own marker.
    const ui = this.ui, u = P.S / 16;
    ui.clear();
    /** Rings that lie on the ground: in 3D they are painted on it, under feet and behind walls. */
    const gr = (this.ringG as unknown as Phaser.GameObjects.Graphics | null) ?? ui;
    if (pc && !pc.hiddenIn) {
      // (In fight mode the fist decides: the crosshair is on whoever the next press throws at, or nowhere.)
      // (Nothing to aim at while he is only watching, and on a job only in a fight: a crosshair sat on a steward through the
      // story's moment at the gate, and on Grozz himself at the turnstile with the ticket in his hand.)
      const watching = document.body.classList.contains("jobwatch") || (!!this.jobs && (this.jobsView.paying || !this.hands.combat));
      const tgt = watching ? null : this.hands.combat ? this.hands.throwMark() : (pc.hand && hasProp(s.items[pc.hand], "throwable") || (pc.hand && defOf(s.items[pc.hand]).size === "small")) && (this.picked || this.fightOn()) ? throwTarget(this.w, pc, this.picked) : null;
      (this as any).throwAt = tgt;
      if (tgt) {
        const tx = P.sx(tgt.x, tgt.y), ty = P.sy(tgt.x, tgt.y) - (P.standing ? 0.9 * P.KZ * P.S : 0);
        ui.lineStyle(2 * u, 0xf2c94c, 0.9).strokeCircle(tx, ty, P.S * 0.9);
        ui.lineBetween(tx - P.S * 1.2, ty, tx - P.S * 0.6, ty).lineBetween(tx + P.S * 0.6, ty, tx + P.S * 1.2, ty);
        // The arc it'll fly: a dotted lob from his hand (higher the further it goes).
        const fx = P.sx(pc.x, pc.y), fy = P.sy(pc.x, pc.y) - 1.3 * P.KZ * P.S, dd = Math.hypot(tgt.x - pc.x, tgt.y - pc.y), hgt = Math.min(5, 0.8 + dd * 0.22) * P.S;
        for (let i = 1; i < 14; i++) {
          const t2 = i / 14, dx2 = fx + (tx - fx) * t2, dy2 = fy + (ty - fy) * t2 - Math.sin(Math.PI * t2) * hgt;
          ui.fillStyle(0xf2c94c, 0.35 + 0.5 * (1 - Math.abs(t2 - 0.5))).fillCircle(dx2, dy2, P.S * 0.09);
        }
      }
      const hx = P.sx(pc.x, pc.y), hy = headTop(P, pc.x, pc.y, 1.75) - 4 * u - (this.stage ? this.liftOf(pc) * P.S : 0);
      // (Not over the end of him: the day is over, and the marker stood where the sim had him, not where he lay.)
      const over = !!this.s.stadium!.ending;
      // (Not at the hydration plant: it sat on the HOME sign, "HO▼E", in the visitors' red. Critic, 4 Dec.)
      // (Nor in the story: its one marker is the yellow one over where to go, and the man it wants hit has the red one.)
      if (!this.finale.on && !this.afterparty.quiet && !over && !this.jobs && !nearPlant(this.w, pc)) ui.fillStyle(0xd7263d, 1).fillTriangle(hx - 5 * u, hy - 8 * u, hx + 5 * u, hy - 8 * u, hx, hy);
      // The way to the next thing to do (guide.ts): a yellow arrow on the ground at his feet, just outside his ring, on
      // the side of it facing the way to go, nudging that way; gone once he's nearly there (the red ring and the button
      // take over), and switched off in Settings. (Over his head it was under every speech bubble he was given, and grew
      // with the zoom: film, 6 Dec. It is a fixed size on the screen.)
      { const gs = this.headStep?.at, tgt = gs && (this.arrowOn || !!this.jobs) && !over && !this.sceneOn && !this.sheetKind && !pc.seated && !pc.hiddenIn ? gs : null;
        // (The story has one marker, the chevron below: no arrow at his feet as well.)
        if (tgt && !this.jobs && Math.hypot(tgt.x - pc.x, tgt.y - pc.y) > 3) {
          const fx = P.sx(pc.x, pc.y), fy = P.sy(pc.x, pc.y), a = Math.atan2(P.sy(tgt.x, tgt.y) - fy, P.sx(tgt.x, tgt.y) - fx);
          const v = (1.45 * DPR) / this.cameras.main.zoom, dx = Math.cos(a), dy = Math.sin(a), nud = (0.5 + 0.5 * Math.sin(tick * 0.15)) * 3 * v;
          const out = Math.max(P.S * 1.15, 22 * v), cx = fx + dx * (out + nud), cy = fy + dy * (out * 0.7 + nud);
          const pt = (f: number, s2: number) => [cx + dx * f * v - dy * s2 * v, cy + dy * f * v + dx * s2 * v] as const;
          const arrow = (g: number, col: number) => {
            const t = pt(9 + g, 0), l = pt(1 - g, -7 - g), r = pt(1 - g, 7 + g), s0 = pt(-7 - g, -2.5 - g), s1 = pt(-7 - g, 2.5 + g), s2 = pt(2, -2.5 - g), s3 = pt(2, 2.5 + g);
            ui.fillStyle(col, 1).fillTriangle(t[0], t[1], l[0], l[1], r[0], r[1]);
            ui.fillTriangle(s0[0], s0[1], s2[0], s2[1], s3[0], s3[1]).fillTriangle(s0[0], s0[1], s3[0], s3[1], s1[0], s1[1]);
          };
          arrow(2, 0x0b0d10); arrow(0, 0xf2c94c);
        }
        // (Up in the seats his ring on the ground is behind three rows of heads: one round the man himself, so a job
        // given there starts with "that one is me". Critic, 10 Dec, round two.)
        if (this.jobs && this.stage && this.liftOf(pc) > 0.05 && !over && !this.sceneOn && !this.hands?.combat && !document.body.classList.contains("jobwatch")) {
          const rv = (1.45 * DPR) / this.cameras.main.zoom, rx = P.sx(pc.x, pc.y), ry = P.sy(pc.x, pc.y) - this.liftOf(pc) * P.S - 0.85 * P.KZ * P.S;
          ui.lineStyle(4.5 * rv, 0x0b0d10, 0.8).strokeEllipse(rx, ry, P.S * 1.5, P.S * 2.3); ui.lineStyle(2.5 * rv, 0xffffff, 0.95).strokeEllipse(rx, ry, P.S * 1.5, P.S * 2.3);
        }
        // (The story's one marker, on the thing itself: a yellow chevron over it, bobbing. jobs.ts.)
        if (tgt && this.jobs && !this.hands?.combat && Math.hypot(tgt.x - pc.x, tgt.y - pc.y) > 2.4) {
          // (On a person it sits on his head, where he is this frame: it floated between two men. Critic, 10 Dec.)
          const man = this.headStep?.who ? this.s.actors[this.headStep.who] : undefined, mk = man && !man.hiddenIn ? man : null;
          const v = (1.45 * DPR) / this.cameras.main.zoom, mx0 = mk ? P.sx(mk.x, mk.y) : P.sx(tgt.x, tgt.y), my0 = (mk ? headTop(P, mk.x, mk.y, incapacitated(this.w, mk) || mk.dead ? 0.5 : 1.7) - 6 * v - (this.stage ? this.liftOf(mk) * P.S : 0) : P.sy(tgt.x, tgt.y) - P.S * 2.5) - (0.5 + 0.5 * Math.sin(tick * 0.12)) * 5 * v;
          const chev = (g: number, col: number) => ui.fillStyle(col, 1).fillTriangle(mx0 - (9 + g) * v, my0 - (11 + g) * v, mx0 + (9 + g) * v, my0 - (11 + g) * v, mx0, my0 + (3 + g * 1.6) * v);
          // (Off the screen, the same yellow marker at the edge of it, pointing the way: out of his seat for the third job
          // the only pointer was a twenty-pixel arrow at his feet, lost among heads. Critic, 10 Dec.)
          // (And clear of what is drawn over the picture: at the bottom corners it sat under the pocket's icon and the
          // fist, "a sliver hidden behind the item icon". Critic, 10 Dec, round two.)
          const wv = this.cameras.main.worldView, pd = 34 * v, pdT = 96 * v, pdB = 172 * v;
          if (mx0 > wv.x + pd * 0.5 && mx0 < wv.right - pd * 0.5 && my0 > wv.y + pdT * 0.6 && my0 < wv.bottom - 112 * v * 0.6) { chev(2.5, 0x0b0d10); chev(0, 0xf2c94c); }
          else {
            const ex = Phaser.Math.Clamp(mx0, wv.x + pd, wv.right - pd), ey = Phaser.Math.Clamp(my0, wv.y + pdT, wv.bottom - pdB), ang = Math.atan2(my0 - ey, mx0 - ex);
            const r = 19 * v, nud = (0.5 + 0.5 * Math.sin(tick * 0.15)) * 5 * v, cx = ex + Math.cos(ang) * nud, cy = ey + Math.sin(ang) * nud;
            const tri = (g: number, col: number) => { const q = [0, 2.35, -2.35].map((o, i) => ({ x: cx + Math.cos(ang + o) * (i ? r + g : (r + g) * 1.45), y: cy + Math.sin(ang + o) * (i ? r + g : (r + g) * 1.45) })); ui.fillStyle(col, 1).fillTriangle(q[0].x, q[0].y, q[1].x, q[1].y, q[2].x, q[2].y); };
            tri(4 * v, 0x0b0d10); tri(0, 0xf2c94c);
          }
        } }
      // What the red button would act on.
      // (While his boot is up and coming down the ring is on the man under it: it stayed on the last man he hit. Critic, 4 Dec.)
      const stampOn = this.stampRing && performance.now() < this.stampRing.until ? this.s.actors[this.stampRing.id] : undefined;
      const at = over || document.body.classList.contains("jobwatch") ? null : stampOn ? { x: stampOn.x, y: stampOn.y } : this.primaryAt;
      if (at) {
        const pulse = 0.6 + 0.4 * Math.sin(tick * 0.18);
        // (A dark line under the red one, so it reads on a red carpet as well as on tarmac.)
        gr.lineStyle(4.5 * u, 0x0b0d10, 0.85).strokeEllipse(P.sx(at.x, at.y), P.sy(at.x, at.y), P.S * 1.6, P.S * (P.standing ? 0.75 : 1.6));
        // (In the story red is a man to hit: under Del, with "Buy a ticket" on the button, it said hit him. Critic, 10 Dec.)
        gr.lineStyle(2.5 * u, this.hands.combat ? 0xff4d5e : this.jobs ? 0xffffff : 0xd7263d, pulse).strokeEllipse(P.sx(at.x, at.y), P.sy(at.x, at.y), P.S * 1.6, P.S * (P.standing ? 0.75 : 1.6));
      }
      // The man the button names, marked on the man: a red arrowhead over whoever "Hit ..." means, an amber one over whoever "Get ..." means.
      { const foe = this.hands.combat ? this.hands.target() : null, dogFoe = this.hands.dogMark();
        for (const [m, col] of [[foe, 0xff4d5e], [dogFoe && dogFoe !== foe ? dogFoe : null, 0xf2c94c]] as const) {
          if (!m) continue;
          const mx = P.sx(m.x, m.y), my = headTop(P, m.x, m.y, 1.7) - 5 * u - Math.abs(Math.sin(tick * 0.12)) * 3 * u - (this.stage ? this.liftOf(m) * P.S : 0);
          ui.fillStyle(0x0b0d10, 1).fillTriangle(mx - 6.5 * u, my - 9.5 * u, mx + 6.5 * u, my - 9.5 * u, mx, my + 1.5 * u);
          ui.fillStyle(col, 1).fillTriangle(mx - 4.5 * u, my - 8 * u, mx + 4.5 * u, my - 8 * u, mx, my - 1 * u);
        } }
      // Picking who Ronson hunts: an amber mark over everybody he could be sent after.
      if (this.huntPick) {
        const cv = this.cameras.main.worldView;
        for (const id in s.actors) {
          const m = s.actors[id]; if (!this.huntable(m)) continue;
          const mx = P.sx(m.x, m.y), my = headTop(P, m.x, m.y, 1.7) - 5 * u - Math.abs(Math.sin(tick * 0.12 + m.x)) * 3 * u - (this.stage ? this.liftOf(m) * P.S : 0);
          if (mx < cv.x || mx > cv.right || my < cv.y || my > cv.bottom) continue;
          ui.fillStyle(0x0b0d10, 1).fillTriangle(mx - 6.5 * u, my - 9.5 * u, mx + 6.5 * u, my - 9.5 * u, mx, my + 1.5 * u);
          ui.fillStyle(0xf2c94c, 1).fillTriangle(mx - 4.5 * u, my - 8 * u, mx + 4.5 * u, my - 8 * u, mx, my - 1 * u);
        }
      }
      // Gold coins over anyone selling something; red marks over anyone coming for you.
      for (const id in s.actors) {
        const a = s.actors[id], n = a.npc;
        if (!n || a.hiddenIn || a.dead || Math.hypot(a.x - pc.x, a.y - pc.y) > 22) continue;
        const tx = P.sx(a.x, a.y), ty = headTop(P, a.x, a.y) - 6 * u;
        // Winding up to hit you back: a big flashing "!" — hit him now and it's a counter.
        const stn = n.retaliateAt ? stance(this.w, a, pc.id) : null;
        // (A big lad with his guard up: a steady yellow bar over him. Nothing gets through that but a big one.)
        if (stn === "guard" && this.jobs) {
          // (In the story it is a shield, not a bar: a stranger could not say what an empty yellow box was. Critic, 10 Dec.)
          const sy = ty - 9 * u;
          ui.fillStyle(0x000000, 1).fillRect(tx - 8 * u, sy - 13 * u, 16 * u, 8 * u).fillTriangle(tx - 8 * u, sy - 5 * u, tx + 8 * u, sy - 5 * u, tx, sy + 5 * u);
          ui.fillStyle(0xf2c94c, 1).fillRect(tx - 6 * u, sy - 11 * u, 12 * u, 6 * u).fillTriangle(tx - 6 * u, sy - 5 * u, tx + 6 * u, sy - 5 * u, tx, sy + 2.5 * u);
          ui.fillStyle(0x000000, 1).fillRect(tx - 0.8 * u, sy - 11 * u, 1.6 * u, 12 * u);
          continue;
        }
        if (stn === "guard") {
          ui.fillStyle(0x000000, 1).fillRect(tx - 9 * u, ty - 14 * u, 18 * u, 8 * u);
          ui.fillStyle(0xf2c94c, 1).fillRect(tx - 7.5 * u, ty - 12.5 * u, 15 * u, 5 * u);
          continue;
        }
        if (stn === "swing") {
          const on = Math.floor(tick / 4) % 2 === 0;
          ui.fillStyle(0x000000, 1).fillRect(tx - 4 * u, ty - 22 * u, 8 * u, 15 * u).fillRect(tx - 4 * u, ty - 5 * u, 8 * u, 6 * u);
          ui.fillStyle(on ? 0xff2a3a : 0xf2c94c, 1).fillRect(tx - 2.5 * u, ty - 20.5 * u, 5 * u, 12 * u).fillRect(tx - 2.5 * u, ty - 3.5 * u, 5 * u, 3 * u);
          continue;
        }
        // A grass on his way to a steward: an eye, and a ring running down until he gets there.
        const sn = st.snitches?.find((x) => x.by === a.id);
        if (sn) {
          const left = Math.max(0, Math.min(1, (sn.until - tick) / (sn.until - sn.at))), ey = ty - 9 * u, pulse = 0.75 + 0.25 * Math.sin(tick * 0.25);
          ui.fillStyle(0x000000, 0.8).fillCircle(tx, ey, 10 * u);
          ui.lineStyle(2.5 * u, 0xff3b3b, 1).beginPath().arc(tx, ey, 9 * u, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2).strokePath();
          ui.fillStyle(0xffffff, pulse).fillEllipse(tx, ey, 12 * u, 7 * u);
          ui.fillStyle(0xd7263d, 1).fillCircle(tx, ey, 2.6 * u);
          ui.fillStyle(0x000000, 1).fillCircle(tx, ey, 1.2 * u);
          continue;
        }
        if (this.jobs && (n.shop || n.job === "barman" || (n.target === pc.id && n.mode === "watch"))) continue; // (one marker)
        if (n.shop || n.job === "barman") {
          ui.fillStyle(0xf2c94c, 1).fillCircle(tx, ty - 4 * u, 5 * u);
          ui.fillStyle(0x7a5a10, 1).fillRect(tx - u, ty - 7 * u, 2 * u, 6 * u);
        } else if (n.target === pc.id && (n.mode === "approach" || n.mode === "chase" || n.mode === "escort")) {
          ui.fillStyle(0xd7263d, 1).fillTriangle(tx - 6 * u, ty, tx + 6 * u, ty, tx, ty - 11 * u);
          ui.fillStyle(0xffffff, 1).fillRect(tx - u, ty - 8 * u, 2 * u, 4 * u).fillRect(tx - u, ty - 3 * u, 2 * u, 2 * u);
        } else if (n.target === pc.id && n.mode === "watch") {
          ui.lineStyle(2 * u, 0xf2c94c, 0.9).strokeCircle(tx, ty - 4 * u, 4 * u);
        } else if (n.target === pc.id && n.mode === "search") {
          // Looking for you: a "?" (they've lost you, for now).
          ui.fillStyle(0x000000, 1).fillRect(tx - 4 * u, ty - 14 * u, 8 * u, 15 * u);
          ui.fillStyle(0xf2c94c, 1).fillRect(tx - 2.5 * u, ty - 12.5 * u, 5 * u, 2 * u).fillRect(tx + 0.5 * u, ty - 10.5 * u, 2 * u, 3 * u).fillRect(tx - 1 * u, ty - 7.5 * u, 2 * u, 2 * u).fillRect(tx - 1 * u, ty - 3 * u, 2 * u, 2 * u);
        }
      }
    }

    // Where you tapped to walk to: a ring on the ground (red if there's no way there).
    if (this.walkTo && pc) {
      const wt = this.walkTo, k = 0.6 + 0.4 * Math.sin(tick * 0.2), u3 = DPR / cam.zoom;
      const col = wt.blocked ? 0xff3b3b : 0xffffff;
      gr.lineStyle(2.5 * u3, 0x000000, 0.6).strokeEllipse(P.sx(wt.x, wt.y), P.sy(wt.x, wt.y), P.S * 1.25, P.S * (P.standing ? 0.55 : 1.25));
      gr.lineStyle(1.8 * u3, col, k).strokeEllipse(P.sx(wt.x, wt.y), P.sy(wt.x, wt.y), P.S * 1.1, P.S * (P.standing ? 0.48 : 1.1));
    }

    // Who's after you, and arrows at the screen's edge for those you can't see (and the dog).
    this.pursuers = pc ? Object.values(s.actors).filter((a) => a.npc && !a.hiddenIn && !a.dead && a.npc.target === pc.id && ["approach", "chase", "escort"].includes(a.npc.mode)) : [];
    if (pc && !pc.seated) {
      // Kept clear of the score and buttons at the top and the controls at the bottom (CSS px -> world).
      const v = cam.worldView, u2 = DPR / cam.zoom, pad = 30 * u2, padT = 84 * u2, padB = 96 * u2;
      const dogA = st.dog ? s.actors[st.dog.id] : null;
      const marks: [Actor, number][] = this.pursuers.map((a) => [a, 0xd7263d]);
      if (dogA && st.dog && st.dog.state !== "tied" && st.dog.state !== "led" && !this.jobs) marks.push([dogA, 0xf2c94c]); // (the story: one pointer)
      for (const [a, col] of marks) {
        const ax = P.sx(a.x, a.y), ay = P.sy(a.x, a.y) - P.S;
        if (ax > v.x && ax < v.right && ay > v.y && ay < v.bottom) continue;
        const cx = v.centerX, cy = v.centerY, ang = Math.atan2(ay - cy, ax - cx);
        const ex = Phaser.Math.Clamp(ax, v.x + pad, v.right - pad), ey = Phaser.Math.Clamp(ay, v.y + padT, v.bottom - padB);
        const r = 15 * u2, pulse = 0.65 + 0.35 * Math.sin(tick * 0.2);
        const pts = [0, 2.5, -2.5].map((o, i) => ({ x: ex + Math.cos(ang + o) * (i ? r * 0.8 : r * 1.4), y: ey + Math.sin(ang + o) * (i ? r * 0.8 : r * 1.4) }));
        ui.fillStyle(0x000000, 0.5).fillCircle(ex, ey, r * 1.1);
        ui.fillStyle(col, pulse).fillTriangle(pts[0].x, pts[0].y, pts[1].x, pts[1].y, pts[2].x, pts[2].y);
      }
      // The tracked lead: a gold star over it on screen, or one at the edge pointing the way.
      const tt = this.trackT;
      if (tt) {
        const ax = P.sx(tt.x, tt.y), ay = P.sy(tt.x, tt.y) - P.S * 2.4, r = 9 * u2, bob = Math.sin(tick * 0.12) * 3 * u2;
        const on = ax > v.x + pad && ax < v.right - pad && ay > v.y + padT && ay < v.bottom - padB;
        const ex = on ? ax : Phaser.Math.Clamp(ax, v.x + pad, v.right - pad), ey = on ? ay + bob : Phaser.Math.Clamp(ay, v.y + padT, v.bottom - padB);
        const star = (x: number, y: number, rr: number) => { const pts: Phaser.Math.Vector2[] = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? rr * 0.45 : rr; pts.push(new Phaser.Math.Vector2(x + Math.cos(a) * q, y + Math.sin(a) * q)); } return pts; };
        ui.fillStyle(0x000000, 0.55).fillCircle(ex, ey, r * 1.35);
        ui.fillStyle(0xf2c94c, 1).fillPoints(star(ex, ey, r), true);
        if (!on) { const ang = Math.atan2(ay - ey, ax - ex); ui.fillStyle(0xf2c94c, 0.9).fillTriangle(ex + Math.cos(ang) * r * 2.1, ey + Math.sin(ang) * r * 2.1, ex + Math.cos(ang + 0.5) * r * 1.4, ey + Math.sin(ang + 0.5) * r * 1.4, ex + Math.cos(ang - 0.5) * r * 1.4, ey + Math.sin(ang - 0.5) * r * 1.4); }
      }
    }
    // Why someone's broken off what they were doing, because of you: a badge over their head while it
    // lasts (the Goose's readable reactions). A keg: off to fetch one back. A red burst: angry.
    const whySeen = new Set<string>();
    if (pc) for (const id in s.actors) {
      const a = s.actors[id], n = a.npc;
      // While he's doing the double-take, the body says it: the badge comes after.
      if (!n?.why || (n.whyUntil ?? 0) <= tick || a.hiddenIn || a.dead || !onScreen(a.x, a.y) || this.react.has(id)) continue;
      const u5 = DPR / cam.zoom, bx = P.sx(a.x, a.y), by = headTop(P, a.x, a.y) - 14 * u5 - Math.abs(Math.sin(tick * 0.12)) * 3 * u5, r5 = 9 * u5;
      ui.fillStyle(0x000000, 1).fillCircle(bx, by, r5 + 2 * u5).fillTriangle(bx - 4 * u5, by + r5 - u5, bx + 4 * u5, by + r5 - u5, bx, by + r5 + 6 * u5);
      ui.fillStyle(n.why === "angry" ? 0xd7263d : n.why === "search" ? 0xf2c94c : n.why === "report" ? 0x3d7fd9 : 0xfffdf3, 1).fillCircle(bx, by, r5);
      if (n.why === "fetch") {
        // The keg's own picture in the badge.
        let ic = this.whyIcons.get(id);
        if (!ic) { ic = this.add.image(0, 0, "ico-keg").setDepth(1e7 + 1); this.whyIcons.set(id, ic); }
        ic.setPosition(Math.round(bx), Math.round(by)).setScale((r5 * 1.7) / 48).setVisible(true);
        whySeen.add(id);
      } else if (n.why === "search") {
        // A question mark: looking for something.
        ui.lineStyle(2.4 * u5, 0x111111, 1).beginPath().arc(bx, by - 2.2 * u5, 3 * u5, Math.PI * 1.05, Math.PI * 2.45).strokePath();
        ui.fillStyle(0x111111, 1).fillRect(bx - 1.1 * u5, by + 0.4 * u5, 2.2 * u5, 2.4 * u5).fillRect(bx - 1.1 * u5, by + 3.8 * u5, 2.2 * u5, 2.2 * u5);
      } else if (n.why === "report") {
        // A radio: off to tell someone.
        ui.fillStyle(0xffffff, 1).fillRect(bx - 3 * u5, by - 3 * u5, 6 * u5, 8.5 * u5).fillRect(bx + 1.2 * u5, by - 7 * u5, 1.6 * u5, 4.5 * u5);
        ui.fillStyle(0x3d7fd9, 1).fillRect(bx - 1.8 * u5, by - 1.6 * u5, 3.6 * u5, 2.4 * u5);
      } else {
        ui.fillStyle(0xffffff, 1).fillRect(bx - 1.2 * u5, by - 5.5 * u5, 2.4 * u5, 7 * u5).fillRect(bx - 1.2 * u5, by + 3 * u5, 2.4 * u5, 2.4 * u5);
      }
    }
    for (const [id, ic] of this.whyIcons) if (!whySeen.has(id)) ic.setVisible(false);
    // The pundit's arrows: a chain of three or more, drawn on the world like Sky's telestrator,
    // one stroke after another from the first thing you did to what it led to.
    if (this.tele && performance.now() < this.tele.until) {
      const u4 = DPR / cam.zoom, age = 1 - (this.tele.until - performance.now()) / 4200, pts = this.tele.pts;
      const shown = Math.min(pts.length - 1, Math.floor(age * 6));
      for (let i = 0; i < pts.length; i++) {
        const x = P.sx(pts[i].x, pts[i].y), y = P.sy(pts[i].x, pts[i].y) - P.S * 0.4;
        if (i <= shown + 1) { ui.lineStyle(5 * u4, 0x000000, 0.6).strokeCircle(x, y, P.S * 0.75); ui.lineStyle(3 * u4, 0xf2e94c, 1).strokeCircle(x, y, P.S * 0.75); for (let k = 0; k <= i; k++) ui.fillStyle(0xf2e94c, 1).fillCircle(x - P.S * 0.3 + k * P.S * 0.22, y - P.S * 1.05, 3 * u4); }
        if (i < pts.length - 1 && i <= shown) {
          const x2 = P.sx(pts[i + 1].x, pts[i + 1].y), y2 = P.sy(pts[i + 1].x, pts[i + 1].y) - P.S * 0.4, a = Math.atan2(y2 - y, x2 - x), d = Math.hypot(x2 - x, y2 - y);
          if (d < P.S * 1.6) continue;
          const sx0 = x + Math.cos(a) * P.S * 0.8, sy0 = y + Math.sin(a) * P.S * 0.8, ex = x2 - Math.cos(a) * P.S * 0.85, ey = y2 - Math.sin(a) * P.S * 0.85;
          ui.lineStyle(7 * u4, 0x000000, 0.55).lineBetween(sx0, sy0, ex, ey);
          ui.lineStyle(4 * u4, 0xf2e94c, 1).lineBetween(sx0, sy0, ex, ey);
          const hl = 9 * u4;
          ui.fillStyle(0xf2e94c, 1).fillTriangle(ex + Math.cos(a) * hl * 0.6, ey + Math.sin(a) * hl * 0.6, ex + Math.cos(a + 2.5) * hl, ey + Math.sin(a + 2.5) * hl, ex + Math.cos(a - 2.5) * hl, ey + Math.sin(a - 2.5) * hl);
        }
      }
    } else if (this.tele) this.tele = null;
    // The match's job: whoever it names gets a warm ring at their feet (the rim alone is lost at the wide
    // spectating zoom).
    if (pc && this.job?.target && !this.instinct && !this.afterparty.quiet && !st.ending) {
      const ja = s.actors[this.job.target];
      if (ja && !ja.dead && ja.fb?.status !== "gone" && onScreen(ja.x, ja.y)) {
        const k = 0.5 + 0.5 * Math.sin(tick * 0.12), u6 = DPR / cam.zoom, jx = P.sx(ja.x, ja.y), jy = P.sy(ja.x, ja.y);
        gr.lineStyle(5 * u6, 0x000000, 0.45).strokeEllipse(jx, jy, P.S * (1.3 + 0.3 * k) + 12 * u6, (P.S * (1.3 + 0.3 * k) + 12 * u6) * 0.45);
        gr.lineStyle(3 * u6, 0xffd75a, 0.6 + 0.4 * k).strokeEllipse(jx, jy, P.S * (1.3 + 0.3 * k) + 12 * u6, (P.S * (1.3 + 0.3 * k) + 12 * u6) * 0.45);
      }
    }
    // Half-time: the referee's tea urn pulses for the break (that's where his cuppa comes from).
    if (pc && s.match?.phase === "break" && s.match.period === 1) {
      const urn = Object.values(s.items).find((i) => i.def === "tea_urn" && i.loc.k !== "gone");
      const at = urn ? itemAt(this.w, urn) : null;
      if (at) { const pulse = 0.5 + 0.5 * Math.sin(tick * 0.15); ui.lineStyle(3 * DPR / cam.zoom, 0xf2c94c, 0.4 + 0.5 * pulse).strokeCircle(P.sx(at.x, at.y), P.sy(at.x, at.y), P.S * (0.8 + 0.3 * pulse)); }
    }
    // What's in your hand is for: those places pulse (the nearest with its name), or an arrow at the
    // edge points the way to the nearest. Worked out a few times a second. (Not once he's dead or nicked.)
    if (pc && !pc.roof && !st.ending) {
      if (tick % 15 === 0 || this.itemTgtFor !== (pc.hand ?? "")) { this.itemTgtFor = pc.hand ?? ""; const h = pc.hand ? s.items[pc.hand] : undefined; this.itemTgts = h ? itemTargets(this.w, pc, h) : []; if (h && this.useMode?.item === h.id) this.itemTgts = [...this.itemTgts, ...this.hands.peopleFor(h)]; }
      const v = cam.worldView, u2 = DPR / cam.zoom, pad = 30 * u2, padT = 90 * u2, padB = 150 * u2;
      let labelled = false;
      this.itemTgts.forEach((t, i) => {
        const ax = P.sx(t.x, t.y), ay = P.sy(t.x, t.y) - P.S * 1.2, on = ax > v.x + pad && ax < v.right - pad && ay > v.y + padT && ay < v.bottom - padB;
        const pulse = 0.55 + 0.45 * Math.sin(tick * 0.18 + i), r = 8 * u2;
        if (on) {
          ui.lineStyle(3 * u2, 0xf2c94c, pulse).strokeCircle(P.sx(t.x, t.y), P.sy(t.x, t.y), P.S * (0.9 + 0.15 * pulse));
          ui.fillStyle(0x000000, 0.5).fillTriangle(ax, ay - r * 1.5, ax + r * 1.1, ay, ax, ay + r * 1.5).fillTriangle(ax, ay - r * 1.5, ax - r * 1.1, ay, ax, ay + r * 1.5);
          ui.fillStyle(0xf2c94c, 0.6 + 0.4 * pulse).fillTriangle(ax, ay - r, ax + r * 0.7, ay, ax, ay + r).fillTriangle(ax, ay - r, ax - r * 0.7, ay, ax, ay + r);
          if (!labelled && this.useMode) { labelled = true; this.itemLabelAt(t, ax, ay - r * 2.2, u2); }
        } else if (i === 0) {
          const ex = Phaser.Math.Clamp(ax, v.x + pad, v.right - pad), ey = Phaser.Math.Clamp(ay, v.y + padT, v.bottom - padB), ang = Math.atan2(ay - ey, ax - ex);
          ui.fillStyle(0x000000, 0.55).fillCircle(ex, ey, r * 1.5);
          ui.fillStyle(0xf2c94c, 0.95).fillTriangle(ex + Math.cos(ang) * r * 1.4, ey + Math.sin(ang) * r * 1.4, ex + Math.cos(ang + 2.4) * r, ey + Math.sin(ang + 2.4) * r, ex + Math.cos(ang - 2.4) * r, ey + Math.sin(ang - 2.4) * r);
          if (!labelled && this.useMode) { labelled = true; this.itemLabelAt(t, ex, ey - r * 2.6, u2); }
        }
      });
      if (!labelled) this.itemLabel?.setVisible(false);
    } else this.itemLabel?.setVisible(false);
    // Instinct (held): the world dims; useful things glow yellow, the fix targets red, the people
    // with a hook blue; every steward's eyeline is drawn on the ground.
    let instI = 0;
    if (this.instinct && pc) {
      const u3 = DPR / cam.zoom;
      const v = cam.worldView;
      ui.fillStyle(0x05070c, 0.55).fillRect(v.x - 20, v.y - 20, v.width + 40, v.height + 40);
      for (const id in s.actors) {
        const a = s.actors[id], n = a.npc;
        if (!n || a.dead || a.hiddenIn || a.downUntil > tick || !(isSecurityJob(n.job) || n.job === "armed" || n.job === "police")) continue;
        const ax = P.sx(a.x, a.y), ay = P.sy(a.x, a.y);
        if (ax < v.x - 400 || ax > v.right + 400 || ay < v.y - 400 || ay > v.bottom + 400) continue;
        const R2 = (n.job === "pitchsteward" || n.job === "police" ? 16 : 11) * P.S, hot = n.target === pc.id && n.mode !== "routine";
        ui.fillStyle(hot ? 0xff3b3b : 0xffe08a, hot ? 0.22 : 0.13);
        ui.beginPath(); ui.moveTo(ax, ay);
        for (let k2 = 0; k2 <= 12; k2++) { const an = a.facing - 0.95 + (1.9 * k2) / 12, ex = a.x + (Math.cos(an) * R2) / P.S, ey = a.y + (Math.sin(an) * R2) / P.S; ui.lineTo(P.sx(ex, ey), P.standing ? P.sy(ex, ey) : ay + Math.sin(an) * R2); }
        ui.closePath(); ui.fillPath();
      }
      // A local inspector, not a blueprint: what's round you, and only the relationships you've seen at work.
      const marks = instinctMarks(this.w).filter((mk) => Math.hypot(mk.x - pc.x, mk.y - pc.y) < 20);
      // What he's learnt about a scheme's things, and nothing he hasn't.
      for (const th of schemeThings(this.w)) if (th.mark && Math.hypot(th.x - pc.x, th.y - pc.y) < 20) marks.push({ x: th.x, y: th.y, col: 0xf2c94c, label: th.mark, z: th.z ?? 1.6 });
      // Once you know people leave their post to fix a problem: the nearest two stood at one.
      if (this.rules.has("post")) {
        const posted = Object.values(s.actors).filter((a) => a.npc?.post && a.npc.mode === "routine" && !a.dead && !a.hiddenIn && Math.hypot(a.x - pc.x, a.y - pc.y) < 18 && Math.hypot(a.x - a.npc.post.x, a.y - a.npc.post.y) < 2)
          .sort((p1, p2) => Math.hypot(p1.x - pc.x, p1.y - pc.y) - Math.hypot(p2.x - pc.x, p2.y - pc.y)).slice(0, 2);
        posted.forEach((a) => marks.push({ x: a.x, y: a.y, col: 0xf2994a, label: "At a post", z: 1.9 }));
      }
      // Whose is what: a thin line from a thing to its owner once you know owners go after their things;
      // before that, only a stub with nowhere to go (there's something to find out here).
      {
        const owned = Object.values(s.items).filter((i) => i.owner && i.home && i.loc.k === "ground" && s.actors[i.owner] && !s.actors[i.owner].dead && Math.hypot(i.loc.x - pc.x, i.loc.y - pc.y) < 13)
          .sort((p1, p2) => Math.hypot((p1.loc as { x: number }).x - pc.x, (p1.loc as { y: number }).y - pc.y) - Math.hypot((p2.loc as { x: number }).x - pc.x, (p2.loc as { y: number }).y - pc.y));
        const seenOwner = new Set<string>();
        let n = 0;
        for (const it of owned) {
          if (n >= 3 || seenOwner.has(it.owner!) || it.loc.k !== "ground") continue;
          seenOwner.add(it.owner!); n++;
          const o = s.actors[it.owner!], x0 = P.sx(it.loc.x, it.loc.y), y0 = P.sy(it.loc.x, it.loc.y) - 0.25 * P.S;
          if (this.rules.has("custody") || (it.def === "keg" && this.rules.has("post"))) {
            const x1 = P.sx(o.x, o.y), y1 = P.sy(o.x, o.y) - 0.9 * P.S;
            ui.lineStyle(1.6 * u3, 0x7fd6ff, 0.9).lineBetween(x0, y0, x1, y1);
            ui.fillStyle(0x7fd6ff, 1).fillCircle(x0, y0, 3 * u3).fillCircle(x1, y1, 3 * u3);
            marks.push({ x: (it.loc.x + o.x) / 2, y: (it.loc.y + o.y) / 2, col: 0x7fd6ff, label: "his", z: 0.5 });
          } else {
            const an = Math.atan2(o.y - it.loc.y, o.x - it.loc.x);
            for (let k2 = 0; k2 < 4; k2++) ui.fillStyle(0x7fd6ff, 0.8 - k2 * 0.2).fillCircle(x0 + Math.cos(an) * (6 + k2 * 6) * u3, y0 + Math.sin(an) * (6 + k2 * 6) * u3 * P.K, (2.4 - k2 * 0.4) * u3);
          }
        }
      }
      for (const mk of marks) {
        const x = P.sx(mk.x, mk.y), y = P.sy(mk.x, mk.y) - (mk.z ?? 0.4) * P.S;
        if (x < v.x || x > v.right || y < v.y || y > v.bottom) continue;
        const pulse = 0.6 + 0.4 * Math.sin(tick * 0.15);
        if (mk.label !== "his") { ui.lineStyle(2.5 * u3, mk.col, pulse).strokeCircle(x, y, P.S * 0.55); ui.fillStyle(mk.col, 0.25 * pulse).fillCircle(x, y, P.S * 0.55); }
        if (mk.label) {
          let t = this.instLabels[instI];
          if (!t) { t = this.add.text(0, 0, "", { fontFamily: '"Barlow Condensed", "Arial Narrow", sans-serif', fontSize: "11px", color: "#ffffff", stroke: "#000000", strokeThickness: 4 }).setOrigin(0.5, 1).setDepth(9.5e6); this.instLabels.push(t); }
          t.setText(mk.label).setPosition(Math.round(x), Math.round(y - P.S * 0.7)).setScale(u3 * 1.4).setVisible(true).setColor(`#${mk.col.toString(16).padStart(6, "0")}`);
          instI++;
        }
      }
    }
    // Sat watching (or Instinct): who matters on the pitch, labelled, so you can read the game. Their
    // star, both keepers, anyone off their game. Tap a player for his card.
    // (Not in a close shot: the man is there to see, and the keeper's label came up as a big blocky square that read as
    // the broadcaster's pixelation. Critic, 6 Dec.)
    if (pc && (pc.seated || this.instinct) && s.match && !(this.shotNow && this.shotNow.span < 16)) {
      const u3 = DPR / cam.zoom;
      for (const id in s.actors) {
        const a = s.actors[id], fb = a.fb;
        if (!fb || fb.status !== "playing") continue;
        const off = fb.bribed || (a.effects.frozen ?? 0) > tick || fb.fatigue > 0.85;
        // (Tired legs alone don't earn a label: by the second half that was every man on the pitch.)
        const done = fb.bribed || (a.effects.frozen ?? 0) > tick;
        const label = fb.star && fb.team === 1 ? `★ ${a.name.split(" ").pop()}` : fb.role === "GK" ? `GK${off ? " ?" : ""}` : done ? "off his game" : "";
        if (!label || this.jobs || document.body.classList.contains("setpiece")) continue; // (the story: one caption, one subtitle)
        const x = P.sx(a.x, a.y), y = P.sy(a.x, a.y) - P.S * 2.1;
        let t = this.instLabels[instI];
        if (!t) { t = this.add.text(0, 0, "", { fontFamily: '"Barlow Condensed", "Arial Narrow", sans-serif', fontSize: "11px", color: "#ffffff", stroke: "#000000", strokeThickness: 4 }).setOrigin(0.5, 1).setDepth(9.5e6); this.instLabels.push(t); }
        t.setText(label).setPosition(Math.round(x), Math.round(y)).setScale(u3 * 1.3).setVisible(true).setColor(fb.star && fb.team === 1 ? "#ff6b6b" : off ? "#f2c94c" : "#ffffff");
        instI++;
      }
    }
    for (let i = instI; i < this.instLabels.length; i++) this.instLabels[i].setVisible(false);

    // Speech bubbles near the player.
    // (Only while he's in the picture: with the broadcast on the pitch, his bubble was pinned to the corner under
    // the speed buttons.)
    const pcTalk = this.pcLine && this.pcLine.until > performance.now() && pc && !pc.hiddenIn && !this.afterparty.quiet && onScreen(pc.x, pc.y) ? this.pcLine.text : null;
    // (He is voiced, so his line shows as he says it; a chain strap that is up fades out under it and comes back when he
    // has done: the strap and "ME EYEBROWS!" came together. Critic, 4 Dec.)
    $("chainStrap").classList.toggle("hushed", !!pcTalk);
    // Nearest first (you, then whoever's closest), at most six, and never on top of each other.
    const near0 = (a: Actor) => (pc ? Math.hypot(a.x - pc.x, a.y - pc.y) : 0);
    // What gets a full bubble (GTA and Hitman subtitle only what's aimed at you or matters; The Sims
    // and Animal Crossing show the rest as a little "..."): anyone talking to you or near you,
    // security, and anything useful (a lead, a fix). Of the background chatter, only the nearest
    // one line at a time; everyone else chatting gets a chat dot.
    // (In a cut, nearest to what the camera's on, and only what's being said now.)
    const cut = this.cine?.focus;
    const nearC = (a: Actor) => (cut ? Math.hypot(a.x - cut.x, a.y - cut.y) : near0(a));
    // (Nor over the pipes' sheets: a passer-by's line lay across the dose sheet. Critic, 4 Dec.)
    const pipeSheet = this.sheetKind === "pipe" || this.sheetKind === "dose" || this.sheetKind === "plant" || this.sheetKind === "balls";
    // (The story of jobs: the job's two men, whoever is squared up to him or after him, and whoever he spoke to. The
    // rest of the yard's talk is other schemes' clues, and it sat under Kev's card as if it were Kev: critic, 9 Dec.)
    const jb = this.jobs, jobVoice = (a: Actor) => !jb || a.id === jb.minder || a.id === jb.mark || a.id.startsWith("job_") || (jb.refs ?? []).includes(a.id) || (jb.said ?? []).includes(a.id) || a.npc!.fight?.on === pc.id || a.npc!.retaliateOn === pc.id || a.npc!.target === pc.id || a.id === this.talkedTo?.id
      // (And anyone he has hit, anyone who is not just going about his day, and everybody while the fists are out: a
      // man punched in the story went down without a word. Owner, 10 Dec: "no longer feels kinetic".)
      || (a.hurt ?? 0) > 0 || a.npc!.mode !== "routine" || !!this.hands?.combat;
    const speaking = Object.values(s.actors).filter((a) => a.npc?.bubble && jobVoice(a) && !pipeSheet && !a.hiddenIn && !this.afterparty.quiet && onScreen(a.x, a.y) && (!cut || a.npc.bubble.until > s.tick)).sort((p, q) => nearC(p) - nearC(q));
    const talkingTo = this.talkedTo && performance.now() - this.talkedTo.at < 12000 ? this.talkedTo.id : null;
    // A text budget: tips only count when said near you; the first ten seconds belong to the drayman
    // and his keg; and never more than two other people's lines on screen at once (one while Grozz talks).
    const opening = s.tick < 60 * 10;
    const beatIds = this.beatRel && performance.now() < this.beatRel.until ? this.beatRel.ids : [];
    const matters = (a: Actor) => (((a.npc!.told ?? 0) > s.tick || (a.npc!.staged ?? 0) > s.tick) && a.npc!.bubble!.until > s.tick) || (opening ? (a.npc!.job === "worker" || beatIds.includes(a.id)) : a.id === talkingTo || (a.npc!.mode !== "routine" && a.npc!.mode !== "flee") || (isHint(a.npc!.bubble!.text) && near0(a) < 8) || !!st.snitches?.some((x) => x.by === a.id) || ((a.npc!.whyUntil ?? 0) > s.tick && !!a.npc!.why) || ((a.npc!.causeUntil ?? 0) > s.tick && !!a.npc!.cause && near0(a) < 14) || beatIds.includes(a.id));
    const key = speaking.filter(matters), chatter = speaking.filter((a) => !matters(a));
    // Background chatter never gets a full bubble (it was most of the text on screen and none of it
    // mattered): the nearest two or three get a chat dot, and that's all.
    const shownChat: Actor[] = [];
    // (Sat watching with the commentators on something: the crowd's chatter waits, so their caption isn't covered.)
    const hush = !!this.pc?.seated && this.boothHolds();
    // (Somebody having a go at him has the floor while it lasts: nobody else's words beside it.)
    // (Not over his own line, though: a steward's jeer cut "Mmm. Lovely piss and shit." to under a second. Critic, 4 Dec.)
    const gob = pcTalk ? undefined : key.find((a) => a.npc!.gobbed && GOBS.includes(a.npc!.bubble!.text));
    // (Back from a cut-away, the first four seconds are the strap's and the badges': a passer-by's tip arrived with the
    // chain's strap and the NEWS. Critic, 4 Dec.)
    const justBack = !!this.cutEnd && performance.now() - this.cutEnd.at < 4000;
    const others = gob ? [gob] : [...key, ...shownChat].filter((a) => !(hush && (a.npc?.job === "fan" || a.npc?.job === "local")) && !(justBack && !beatIds.includes(a.id))).slice(0, pcTalk ? (this.hands?.fighting ? 0 : 1) : (this.hands?.fighting || this.streakOn() ? 1 : 2)); // (a streak: one voice beside the commentators')
    // (In a fight one voice at a time: his, else one other. Two bubbles over a brawl was too much. Critic, 4 Dec.)
    // (Under the end-of-him card nobody speaks: the word and its one line are the writing.)
    const talkers = document.body.classList.contains("deadcard") ? [] : document.body.classList.contains("ending-him") ? (pcTalk ? [pc!] : []) : [...(pcTalk && !gob ? [pc!] : []), ...others].slice(0, this.bubbles.length);
    // The text budget (two pieces at most): speech comes first; boards and the button's line give way to it.
    this.talkN = talkers.length;
    // (No chat dots: a pill of three dots over a passer-by was writing that said nothing. Critic, 4 Dec, second round.)
    const dots: typeof chatter = [];
    if (!this.bubbleG) this.bubbleG = this.add.graphics().setDepth(1e7 + 0.5);
    const bg = this.bubbleG.clear(), zz = this.cameras.main.zoom, px = DPR / zz;
    for (const a of dots) {
      // A chat dot: a small white pill with three dots, over their head.
      const tx = Math.round(P.sx(a.x, a.y)), ty = Math.round(headTop(P, a.x, a.y) - 8 * px - this.liftOf(a) * P.S);
      bg.fillStyle(0x000000, 0.85).fillRoundedRect(tx - 11 * px, ty - 9 * px, 22 * px, 11 * px, 4 * px);
      bg.fillStyle(0xf6f3ea, 0.95).fillRoundedRect(tx - 10 * px, ty - 8 * px, 20 * px, 9 * px, 3 * px);
      const ph = Math.floor(performance.now() / 300) % 3;
      for (let k = 0; k < 3; k++) bg.fillStyle(k === ph ? 0x12151a : 0x8a8a8a, 1).fillRect(tx + (k - 1) * 5 * px - px, ty - 4.5 * px, 2 * px, 2 * px);
    }
    const placed: { x0: number; y0: number; x1: number; y1: number }[] = [], tails: (() => void)[] = [], bodies: (() => void)[] = [], caps: (() => void)[] = [], later: (() => void)[] = [];
    const rb = $("radarBox"), radarR = rb.hidden ? null : rb.getBoundingClientRect();
    // (Under the top row, a hint up there counts as the top: a bubble stacked into it made four pieces of writing in a
    // heap, critic, 3 Dec.)
    const hn = $("hint"), topBand = Math.max(this.hands.bandBottom(), hn.hidden ? 0 : hn.getBoundingClientRect().bottom);
    // Never over Grozz himself: somebody else's words go beside him or above him (critic, 4 Dec: a bubble covered him
    // in the first seconds and only his marker showed). Not a bubble, so no tail is ever routed round it.
    const pcBox: { x0: number; y0: number; x1: number; y1: number }[] = [];
    if (pc && !pc.hiddenIn) { const gx = P.sx(pc.x, pc.y), gy = P.sy(pc.x, pc.y) - this.liftOf(pc) * P.S, ht = headTop(P, pc.x, pc.y) - this.liftOf(pc) * P.S; pcBox.push({ x0: gx - 0.42 * P.S, y0: ht - 2 * px, x1: gx + 0.42 * P.S, y1: gy }); }
    this.bubbles.forEach((bt, i) => {
      const a = talkers[i];
      // (Under the bars it is one caption and one subtitle: a bystander's bubble was a third. Critic, 10 Dec.)
      if (!a || (this.jobs?.bars && document.body.classList.contains("setpiece"))) { bt.setVisible(false); return; }
      // A comic bubble: same size on screen whatever the zoom, a black pixel outline and a tail.
      const tx = Math.round(P.sx(a.x, a.y)), ty0 = Math.round(headTop(P, a.x, a.y) - 10 * px);
      const lift = this.liftOf(a) * P.S;
      // (Nobody speaks from off the edge: a speaker who has walked off the side has his bubble go with him, rather than
      // one pinned to the edge for somebody you can't see. Critic, 3 Dec.)
      { const v0 = this.cameras.main.worldView; if (a.npc && (tx < v0.x + 4 * px || tx > v0.right - 4 * px || ty0 - lift > v0.bottom)) { bt.setVisible(false); return; } }
      const ambient = !!a.npc && shownChat.includes(a), hintLine = !!a.npc && isHint(a.npc.bubble!.text);
      bt.setVisible(true).setText(a.npc ? a.npc.bubble!.text : pcTalk!).setScale((ambient ? 0.85 : 1) / zz).setAlpha(ambient ? 0.92 : 1);
      const w2 = bt.displayWidth, h2 = bt.displayHeight;
      // Slide sideways off the screen edge, and up past any bubble it would cover.
      const v = this.cameras.main.worldView;
      let bx = Phaser.Math.Clamp(tx, v.x + w2 / 2 + 8 * px, v.right - w2 / 2 - 8 * px);
      let by = ty0 - lift;
      for (let k = 0; k < 6; k++) {
        const hit = (a === pc ? placed : [...placed, ...pcBox]).find((r) => bx - w2 / 2 < r.x1 + 4 * px && bx + w2 / 2 > r.x0 - 4 * px && by - h2 < r.y1 + 6 * px && by > r.y0 - 6 * px);
        if (!hit) break;
        // Beside it first, on the speaker's side, if that fits on the screen and clear: stacked on top, the upper one's
        // tail had to stop short at the lower one's words, so you couldn't tell who said it (critic, 3 Dec).
        const side = tx < (hit.x0 + hit.x1) / 2 ? [hit.x0 - 6 * px - w2 / 2, hit.x1 + 6 * px + w2 / 2] : [hit.x1 + 6 * px + w2 / 2, hit.x0 - 6 * px - w2 / 2];
        const fits = side.find((x) => x - w2 / 2 >= v.x + 8 * px && x + w2 / 2 <= v.right - 8 * px && !(a === pc ? placed : [...placed, ...pcBox]).some((r) => x - w2 / 2 < r.x1 + 4 * px && x + w2 / 2 > r.x0 - 4 * px && by - h2 < r.y1 + 6 * px && by > r.y0 - 6 * px));
        if (fits !== undefined && Math.abs(fits - tx) < w2 / 2 + 40 * px) { bx = fits; break; }
        by = hit.y0 - 8 * px;
        // Stacked: set off to the speaker's side, so its tail can come down past the lower one's edge (comics do it so).
        const over = Math.min(64 * px, w2 * 0.4);
        bx = tx < (hit.x0 + hit.x1) / 2 ? Math.min(bx, hit.x0 - over + w2 / 2) : Math.max(bx, hit.x1 + over - w2 / 2);
        bx = Phaser.Math.Clamp(bx, v.x + w2 / 2 + 8 * px, v.right - w2 / 2 - 8 * px);
      }
      by = Math.max(by, v.y + h2 + (topBand + 6) * px);
      // Not under the radar: slide left of it.
      if (radarR) {
        const rx0 = v.x + (radarR.left * DPR) / zz, ry1 = v.y + (radarR.bottom * DPR) / zz, ry0 = v.y + (radarR.top * DPR) / zz;
        if (bx + w2 / 2 > rx0 - 4 * px && by - h2 < ry1 && by > ry0) bx = Math.max(v.x + w2 / 2 + 8 * px, rx0 - 6 * px - w2 / 2);
      }
      // (The top edge and the radar can push it back on to one already placed: then under that one, or, if that
      // clashes too, not at all. Two lines printed over each other are worse than one line; critic, 3 Dec.)
      const clash = (y: number) => (a === pc ? placed : [...placed, ...pcBox]).filter((r) => bx - w2 / 2 < r.x1 + 4 * px && bx + w2 / 2 > r.x0 - 4 * px && y - h2 < r.y1 + 6 * px && y > r.y0 - 6 * px);
      const on = clash(by);
      if (on.length) {
        by = Math.max(...on.map((r) => r.y1)) + h2 + 10 * px;
        if (clash(by).length || by > v.bottom - 8 * px) { bt.setVisible(false); return; }
      }
      placed.push({ x0: bx - w2 / 2, y0: by - h2, x1: bx + w2 / 2, y1: by });
      bt.setPosition(bx, by);
      const sec = !!a.npc && a.npc.mode !== "routine" && a.npc.mode !== "escort";
      const x0 = bx - w2 / 2, y0 = by - h2, fill = a === pc ? 0xd8ecff : sec ? 0xffd166 : hintLine ? 0xfff0b8 : 0xf6f3ea;
      bodies.push(() => {
        bg.fillStyle(0x000000, 1).fillRect(x0 - 2 * px, y0 - 2 * px, w2 + 4 * px, h2 + 4 * px).fillRect(x0, y0 - 4 * px, w2, h2 + 8 * px);
        bg.fillStyle(fill, 1).fillRect(x0, y0, w2, h2).fillRect(x0 + 2 * px, y0 - 2 * px, w2 - 4 * px, h2 + 4 * px);
      });
      // The tail points at the speaker's head, wherever the bubble had to go; a long one if it was pushed up.
      // (Only downwards: a bubble held down off the top row with its speaker above it had its tail drawn up through its
      // own words. And as in a comic, every tail goes behind every bubble: one stacked over another has its tail come
      // out under the lower one, at its speaker, instead of running through that one's words or stopping short so you
      // couldn't tell who said it. Critic, 3 Dec.)
      // (Worked out once every bubble is placed: one placed later can end up under this one.)
      later.push(() => {
        let tailX = Phaser.Math.Clamp(tx, x0 + 8 * px, x0 + w2 - 8 * px);
        const below = placed.find((r) => r.y0 > by && r.x0 < tailX + 6 * px && r.x1 > tailX - 6 * px);
        // (From the part that sticks out past the bubble below, when there is one.)
        if (below) { if (below.x0 - x0 > 18 * px && tx < (below.x0 + below.x1) / 2) tailX = Math.max(x0 + 8 * px, below.x0 - 10 * px); else if (x0 + w2 - below.x1 > 18 * px && tx >= (below.x0 + below.x1) / 2) tailX = Math.min(x0 + w2 - 8 * px, below.x1 + 8 * px); }
        const stacked = !!below;
        const tipY = Math.min(ty0 - lift + 10 * px, by + (stacked ? 90 : 40) * px);
        const tail = (tip: number) => {
          bg.fillStyle(0x000000, 1).fillTriangle(tailX - 6 * px, by + 1 * px, tailX + 4 * px, by + 1 * px, tx - 2 * px, tip);
          bg.fillStyle(fill, 1).fillTriangle(tailX - 4 * px, by, tailX + 2 * px, by, tx - 2 * px, tip - 4 * px);
        };
        // (Stacked, with an edge sticking out: the tail goes down past the lower bubble's corner, then on to the head, a
        // bend in it like a comic's, so it is seen to reach its speaker.)
        const bend = below && (tailX < below.x0 || tailX > below.x1) ? { x: tailX < below.x0 ? below.x0 - 3 * px : below.x1 + 3 * px, y: below.y1 + 6 * px } : null;
        if (bend && ty0 - lift + 10 * px > by + 3 * px) {
          // (Its speaker's head is often right at the lower bubble's bottom edge: the second leg then runs just under it.)
          const hx = tx - 2 * px, hy = Phaser.Math.Clamp(ty0 - lift + 10 * px, bend.y + 8 * px, bend.y + 40 * px);
          tails.push(() => {
            bg.fillStyle(0x000000, 1).fillTriangle(tailX - 6 * px, by + 1 * px, tailX + 5 * px, by + 1 * px, bend.x, bend.y + 2 * px).fillTriangle(bend.x - 3 * px, bend.y - 8 * px, bend.x + 3 * px, bend.y + 6 * px, hx, hy);
            bg.fillStyle(fill, 1).fillTriangle(tailX - 4 * px, by, tailX + 3 * px, by, bend.x, bend.y - 1 * px).fillTriangle(bend.x - 1 * px, bend.y - 6 * px, bend.x + 1 * px, bend.y + 4 * px, hx - 3 * px, hy - 2 * px);
          });
          caps.push(() => { bg.fillStyle(fill, 1).fillTriangle(tailX - 4 * px, by - 1 * px, tailX + 3 * px, by - 1 * px, tailX - 0.5 * px + (bend.x - tailX) * 0.3, by + (bend.y - by) * 0.3); });
        } else if (tipY > by + 3 * px) {
          tails.push(() => tail(tipY));
          // (Then over its own bubble's outline, as far as the next bubble down, so it joins its bubble cleanly.)
          const under = placed.filter((r) => r.y0 > by && r.x0 < Math.max(tailX, tx) + 6 * px && r.x1 > Math.min(tailX, tx) - 6 * px).map((r) => r.y0 - 4 * px);
          const cap = Math.min(tipY, ...under);
          caps.push(() => { if (cap >= tipY) tail(tipY); else if (cap > by + 6 * px) { const k = (cap - by) / (tipY - by); bg.fillStyle(fill, 1).fillTriangle(tailX - 4 * px, by - 1 * px, tailX + 2 * px, by - 1 * px, tailX - 1 * px + (tx - 2 * px - tailX + 1 * px) * k, cap); } });
        }
      });
    });
    for (const f of later) f();
    for (const f of tails) f();
    for (const f of bodies) f();
    for (const f of caps) f();

    // Camera: follow the player; sitting down gives the TV view of the pitch.
    let tx: number, ty: number;
    if (pc?.seated) {
      // (The ordinary width breathes: in towards 23 m as the ball goes into a final third, back out in midfield, slowly.
      // A whole half at 34 m was the main reason a clean match felt thin. Fun audit, 5 Dec.)
      // (The story's set pieces: 20 m, the distance at which a man reads as a man on a phone held upright. Half of every
      // scene of the first film was "dots": players ten pixels tall and a two-pixel ball. Cold read, 10 Dec.)
      if (this.zoomLevel === 0) { const near = this.jobs ? 20 : Math.abs(b.x) > HL * 0.42 ? 23 : 34, dt = Math.min(0.1, this.game.loop.delta / 1000); this.seatW += (near - this.seatW) * Math.min(1, dt * (this.jobs ? 2 : 0.55)); }
      // (The story's own picture comes before a special ball's wide one: their man over the bomb was thirty-three metres
      // of centre circle for seven seconds, whatever jobs.ts asked for. Critic, 10 Dec.)
      const two = this.jobs?.id === "watch" && this.jobShot() ? null : ballsSeat(this), span = two?.span ?? this.seatWide(), edge = two?.edge ?? Math.max(0, HL + 4 - span / 2);
      const wx = clamp(two?.x ?? b.x, -edge, edge), wy = clamp(two?.y ?? b.y, -HW + 6, HW - 6) * (span > 50 ? 0.6 : 0.85);
      tx = P.sx(wx, wy); ty = P.sy(wx, wy);
      // The broadcast: a cut to whoever the moment belongs to (broadcast.ts), then back to the ball.
      // (A special ball's own moment, ballsView's, comes first: the two never fight over the picture.)
      // (Scripted sessions can hold the picture on one man: `window.__follow = id`.)
      const qf = (window as any).__follow ? this.s.actors[(window as any).__follow] : undefined;
      const rf = this.replay.on ? this.replay.focusAt() : qf ? { x: qf.x, y: qf.y } : null;
      // (The story points the picture itself while he watches a job's payoff: jobs.ts `shot`. A hard one has the picture
      // over anything; a soft one while the broadcast has nothing of its own up.)
      const js = this.jobShot();
      this.broadcast.brisk = this.jobs?.id === "watch";
      if (js?.hard) this.broadcast.reset();
      const bc = rf || js?.hard || two ? null : this.broadcast.frame(this.w, performance.now(), true);
      const shot = this.shotNow = rf ? { x: rf.x, y: rf.y, span: ("span" in rf && rf.span) || this.replay.on?.span || 12 } : js?.hard ? js : two ? (this.broadcast.reset(), null) : bc && bc.out === undefined ? bc : js ?? bc;
      { const k = shot === js && js ? js.key : ""; if (k !== this.jobShotKey) { if (k) { this.roomSnap = true; cam.setZoom(this.targetZoom()); } this.jobShotKey = k; } }
      // (On the way back out to the ordinary picture, `out`, the place is the ball's already and only the width is the shot's.)
      if (shot && shot.out === undefined) { tx = P.sx(shot.x, shot.y); ty = P.sy(shot.x, shot.y) - P.S * 0.9; }
      if (this.broadcast.takeCut()) { this.roomSnap = true; cam.setZoom(this.targetZoom()); }
      if (this.broadcast.slow && this.speed > 1 && this.speed <= 4) this.dropSpeed(0);
      // The names under the shot: who did it to whom, who was carded, who scored (the ticker's own top row).
      { const cap0 = this.replay.on ? "" : this.broadcast.caption, fits0 = this.broadcast.captionFits, cap = this.jobs ? "" : cap0; void fits0; // (the story: one caption, the job's, and jobsView.ts shows it)
        if (cap !== this.tvCap) { this.tvCap = cap; this.tvCapFits = this.broadcast.captionFits; this.tvCapAt = performance.now(); this.renderTicker(); } }
    } else if (pc) {
      if (this.shotNow) { this.shotNow = null; this.broadcast.reset(); }
      if (this.tvCap) { this.tvCap = ""; this.renderTicker(); }
      // Lead where you're going, and lean toward anyone chasing you, so they're on screen sooner.
      let lx = pc.vx * 0.55, ly = pc.vy * 0.55;
      const ch = this.pursuers.filter((a) => Math.hypot(a.x - pc.x, a.y - pc.y) < 28);
      if (ch.length) {
        const mx = ch.reduce((t, a) => t + a.x - pc.x, 0) / ch.length, my = ch.reduce((t, a) => t + a.y - pc.y, 0) / ch.length, ml = Math.hypot(mx, my) || 1;
        const k = Math.min(2.2, ml * 0.2);
        lx += (mx / ml) * k; ly += (my / ml) * k;
      }
      tx = P.sx(pc.x + lx, pc.y + ly); ty = P.sy(pc.x + lx, pc.y + ly) - P.S;
      // A contraption going off: lean the camera towards where it's got to, so you see each link land.
      const la = this.lookAt;
      if (la && performance.now() < la.until && !this.cine) {
        const d = Math.hypot(la.x - pc.x, la.y - pc.y);
        // A lean, never a takeover: at most a few metres towards it, and you keep control throughout.
        if (d < 22 && d > 1) { const f = Math.min(this.camBias, (la.max ?? 4.5) / d), fx = pc.x + (la.x - pc.x) * f, fy = pc.y + (la.y - pc.y) * f; tx = P.sx(fx, fy); ty = P.sy(fx, fy) - P.S; }
      }
      // Ronson set on somebody: the picture takes in him and his man as well as Grozz (it used to happen off screen).
      { const dg = st.dog, dog = dg && dg.state === "sicced" ? s.actors[dg.id] : undefined;
        const off = dg && dg.state === "loose" ? s.actors[dg.id] : undefined;
        const seen = dog ?? (off && Math.hypot(off.x - pc.x, off.y - pc.y) < 13 ? off : undefined);
        if (seen && !this.cine) { const dog = seen, d = Math.hypot(dog.x - pc.x, dog.y - pc.y); if (d < 20) { const f = d < 9 ? (this.maulFx && performance.now() - this.maulFx.at < 900 ? 0.8 : 0.62) : 5.6 / d + 0.2, fx = pc.x + (dog.x - pc.x) * f, fy = pc.y + (dog.y - pc.y) * f; tx = P.sx(fx, fy); ty = P.sy(fx, fy) - P.S; } } }
      // On the pitch with the match on: the picture takes in the ball as well as him (up to six metres towards it), and
      // for a goal or a special ball's moment it goes there for a couple of seconds (all but the last of the way: sixteen
      // metres towards it left a penalty he had given himself off the screen, 4 Dec). He keeps control.
      if (this.onPitchLive()) {
        const mb = s.match!.ball, look = this.pitchLook && performance.now() < this.pitchLook.until ? this.pitchLook : null;
        const ax = look ? look.x : mb.x, ay = look ? look.y : mb.y, d = Math.hypot(ax - pc.x, ay - pc.y);
        if (d > 1) { const f = look ? 0.94 : Math.min(0.5, 6 / d), fx = pc.x + lx * 0.5 + (ax - pc.x) * f, fy = pc.y + ly * 0.5 + (ay - pc.y) * f; tx = P.sx(fx, fy); ty = P.sy(fx, fy) - P.S; }
        // (Never so far that he is off the edge of his own screen: seen in the player's stint, half of him cut off.)
        if (!look) {
          const c0 = this.cameras.main, hw = Math.max(0, c0.width / c0.zoom / 2 - P.S * 1.7), hh = Math.max(0, c0.height / c0.zoom / 2 - P.S * 4.2), px = P.sx(pc.x, pc.y), py = P.sy(pc.x, pc.y) - P.S;
          tx = Math.max(px - hw, Math.min(px + hw, tx)); ty = Math.max(py - hh, Math.min(py + hh, ty));
        }
      }
      // In a fight the picture is on him and nothing else: no lean ahead, none towards the dog or a contraption. (The
      // rampage film, 4 Dec: Ronson went for a man thirteen metres off, the camera went most of the way with him, and
      // for a second and more Grozz was not on his own screen. The owner: "you often go offscreen".)
      if ((this.hands?.fighting || this.ultraWas) && !this.onPitchLive()) { tx = P.sx(pc.x, pc.y); ty = P.sy(pc.x, pc.y) - P.S; }
      // And never, for any lean, so far that he is off the edge of it.
      else if (!this.onPitchLive()) {
        const c0 = this.cameras.main, hw = Math.max(0, c0.width / c0.zoom / 2 - P.S * 1.7), hh = Math.max(0, c0.height / c0.zoom / 2 - P.S * 4.2), px = P.sx(pc.x, pc.y), py = P.sy(pc.x, pc.y) - P.S;
        tx = Math.max(px - hw, Math.min(px + hw, tx)); ty = Math.max(py - hh, Math.min(py + hh, ty));
      }
      if (this.huntPick) { const h = this.huntPick; tx = P.sx(pc.x + h.ox, pc.y + h.oy); ty = P.sy(pc.x + h.ox, pc.y + h.oy) - P.S; this.roomSnap = true; }
      if (this.cine?.focus) { tx = P.sx(this.cine.focus.x, this.cine.focus.y); ty = P.sy(this.cine.focus.x, this.cine.focus.y) - P.S; }
      else if (this.cine?.lead) { tx = P.sx(pc.x + this.cine.lead.x, pc.y + this.cine.lead.y); ty = P.sy(pc.x + this.cine.lead.x, pc.y + this.cine.lead.y) - P.S; }
    }
    else { tx = 0; ty = 0; }
    // On a phone held upright, frame him a little above centre, clear of the buttons at the bottom.
    // Upright, he stands a little below the middle (about 56% down): more of the world ahead and above,
    // where speech sits, and still clear of the buttons.
    if (pc && !pc.seated && !this.roomShown && cam.height > cam.width * 1.2) ty -= (cam.height / cam.zoom) * 0.012;
    // Up high: frame both you and your shadow on the ground.
    if (pc) ty -= (this.liftOf(pc) * (pc.roof ? 1 : 0.75) + (pc.chute ? 3 * 0.75 : 0)) * P.S;
    // Indoors (Stardew's and Zelda's rooms): through the door is a fade, then the room on its own,
    // framed in the middle of the screen, with the street blacked out round it.
    // In at a step past the door frame; out only a good stride clear of it, so a man dithering on the doorstep
    // (or nudged back by the frame) isn't dipped to black on every wobble.
    const inR = (b2: BuildingSpec, m: number) => !!pc && pc.x > b2.rect.x0 - m && pc.x < b2.rect.x1 + m && pc.y > b2.rect.y0 - m && pc.y < b2.rect.y1 + m;
    const was = this.roomId ? this.blds.find((b2) => b2.id === this.roomId) : undefined;
    const inNow = pc && !pc.roof && !pc.hiddenIn ? (was && inR(was, StadiumScene.ROOM_OUT) ? was : this.blds.find((b2) => inR(b2, StadiumScene.ROOM_IN))) : undefined;
    if ((inNow?.id ?? null) !== this.roomId) this.enterRoom(inNow?.id ?? null);
    const room = this.blds.find((b2) => b2.id === this.roomShown);
    // The room's just changed (behind the dip to black): its zoom at once, so it isn't still easing in once
    // the picture's back, and so the framing below is worked out at the zoom it'll be seen at.
    if ((room?.id ?? null) !== this.framedRoom) { this.framedRoom = room?.id ?? null; cam.setZoom(this.targetZoom()); }
    if (room && pc && this.stage) {
      // In 3D: the room in the middle of the screen if all of it fits (its floor and three metres of back wall), else follow him.
      const r = room.rect, vw = cam.width / cam.zoom, vh = cam.height / cam.zoom;
      const xs = [P.sx(r.x0, r.y0), P.sx(r.x1, r.y0), P.sx(r.x0, r.y1), P.sx(r.x1, r.y1)], ys = [P.sy(r.x0, r.y0, 3), P.sy(r.x1, r.y0, 3), P.sy(r.x0, r.y1), P.sy(r.x1, r.y1)];
      const rx0 = Math.min(...xs), rx1 = Math.max(...xs), ry0 = Math.min(...ys), ry1 = Math.max(...ys);
      if (rx1 - rx0 <= vw * 0.96) tx = (rx0 + rx1) / 2;
      if (ry1 - ry0 <= vh * 0.8) ty = (ry0 + ry1) / 2;
    } else if (room && pc) {
      const r = room.rect, vw = cam.width / cam.zoom, vh = cam.height / cam.zoom;
      const rx0 = P.sx(r.x0, 0), rx1 = P.sx(r.x1, 0), ry0 = P.sy(0, r.y0) - 3 * P.S, ry1 = P.sy(0, r.y1);
      // The whole room in view if it fits; if not, follow him but keep the walls at the edges.
      tx = rx1 - rx0 <= vw * 0.92 ? (rx0 + rx1) / 2 : clamp(tx, rx0 + vw * 0.46, rx1 - vw * 0.46);
      ty = ry1 - ry0 <= vh * 0.8 ? (ry0 + ry1) / 2 : clamp(ty, ry0 + vh * 0.4, ry1 - vh * 0.4);
    }
    // Sat down or stood up: one clean cut to the new picture (zoom and place together), not a snap of the zoom and
    // a swoop across the ground after it; and the match's own cuts wait a moment.
    if (pc && !!pc.seated !== this.wasSeated) { this.wasSeated = !!pc.seated; this.roomSnap = true; cam.setZoom(this.targetZoom()); if (pc.seated) this.broadcast.quiet(performance.now(), 3000); }
    // (On the rampage the camera is tied to him: a slack one left him off the edge after every bound.)
    const k = 1 - Math.pow(this.ultraWas ? 0.000001 : 0.004, Math.min(dms, 100) / 1000);
    if (this.roomSnap) { this.roomSnap = false; this.camX = tx; this.camY = ty; }
    this.camX += (tx - this.camX) * k; this.camY += (ty - this.camY) * k;
    const zt = this.targetZoom();
    // (Just after Start, the push in on Grozz takes its time: about two seconds.)
    const easing = performance.now() - this.easeInAt < 2600 ? 0.22 : 1.5;
    if (Math.abs(cam.zoom - zt) > 0.001) cam.setZoom(cam.zoom + (zt - cam.zoom) * Math.min(1, k * easing));
    cam.centerOn(this.camX, this.camY);
    this.drawRoomMask(this.stage ? undefined : room);
    if (this.trauma > 0 || this.kick.x || this.kick.y) {
      // Shake: trauma squared through smooth noise (Eiserloh), plus a kick along the blow that springs back.
      const sh = this.trauma * this.trauma * 7 * (P.S / 16), t = performance.now() / 1000;
      const nx = Math.sin(t * 47.3) * 0.6 + Math.sin(t * 91.7 + 1.3) * 0.4, ny = Math.sin(t * 53.1 + 2.1) * 0.6 + Math.sin(t * 83.9 + 0.7) * 0.4;
      cam.scrollX += nx * sh + this.kick.x; cam.scrollY += ny * sh + this.kick.y;
      this.kick.x *= 0.8; this.kick.y *= 0.8;
      if (Math.abs(this.kick.x) + Math.abs(this.kick.y) < 0.3) this.kick = { x: 0, y: 0 };
      cam.scrollX = Math.round(cam.scrollX); cam.scrollY = Math.round(cam.scrollY);
    }
    // A fault in the 3D world (a phone's graphics driver, a lost context) must never leave a broken screen:
    // drop to the 2D drawing and carry on. Not remembered, so it's tried again next time.
    if (this.stage) { try { this.sync3D(); } catch (e) { console.warn("3D world failed while drawing; carrying on in 2D", e); this.gfxNote = `3D stopped: ${String((e as Error)?.message ?? e).slice(0, 80)}`; this.drop3D(); } }
  }

  // ---------- The 3D miniature (the default; ?3d=0 for the flat picture) ----------
  /** Timing the 3D world on this device: 0 not begun, 1 warming up, 2 measuring, 3 settled. */
  probe = 0; probeAt = 0;
  /** Why the 3D world isn't on, if it isn't (shown in the menu, so a player can tell me). */
  gfxNote = "";
  /** The menu's line about how the world is being drawn, and how fast. */
  gfxLabel(): string {
    if (this.stage) { const m = this.stage.measured(); return `Graphics: 3D${m.frames >= 12 ? ` (${Math.round(m.fps)} fps)` : ""}`; }
    return `Graphics: classic 2D${this.gfxNote ? ` (${this.gfxNote})` : want3D() ? "" : " (3D next start)"}`;
  }
  /** The first seconds decide whether this device can afford the miniature. Too slow (under about twenty frames a second,
   *  typically) and the game goes back to the flat picture there and then, and remembers, so it never flip-flops. */
  probe3D(): void {
    const st = this.stage;
    if (!st || this.probe === 3) return;
    if (forced3D() || proven3D()) { this.probe = 3; this.bank.holdGL(false); return; }
    const now = performance.now();
    if (!this.bank.ready() || document.visibilityState !== "visible") { this.probe = 0; return; }
    if (this.probe === 0) { this.probe = 1; this.probeAt = now; return; }
    if (this.probe === 1) { if (now - this.probeAt > 1500) { this.probe = 2; this.probeAt = now; st.resetTiming(); } return; } // (sheets and tiles are still being made)
    const m = st.measured();
    if (m.ms < 4000 || m.frames < 12) { if (now - this.probeAt > 20000) this.probe = 0; return; }
    this.probe = 3;
    if (m.fps < 20) { remember3D(false); this.gfxNote = `3D was ${Math.round(m.fps)} fps here`; console.warn(`3D world: about ${m.fps.toFixed(0)} frames a second here; drawing in 2D from now on (?3d=1 to try again)`); this.drop3D(); }
    else { remember3D(true); this.bank.holdGL(false); }
  }
  /** The last look before this canvas draws, in the 3D world. There, the people's sheets have no copy on the
   *  graphics card (the miniature draws them straight from their canvases, and a phone needs the memory), so a
   *  picture from one of those sheets that reaches this canvas's own renderer throws inside it. Anything made
   *  after the miniature took its pictures for the frame is in that position for one frame, and one frame is
   *  enough. So: whatever is about to be drawn here from a sheet with no copy is either handed to the miniature
   *  (it draws it from the next frame) or, if it floats over the world and is this canvas's to draw, given its
   *  copy back. Recorded when it happens, so the place that made it can be put right. */
  shield3D(): void {
    if (!this.stage || !SpriteBank.noGL) return;
    const cam = this.cameras.main;
    for (const o of this.children.list as any[]) {
      if (!o.visible || (o.type !== "Image" && o.type !== "Sprite") || (o.cameraFilter & cam.id)) continue;
      const src = o.texture?.source?.[0];
      if (!src || src.glTexture) continue;
      if ((o.depth as number) < 9e6) { cam.ignore(o); this.ignored.add(o); }
      else { try { src.init(this.game); } catch { o.setVisible(false); } }
      report("gfx", `a picture from a sheet with no card copy nearly reached the 2D renderer: ${o.texture.key}`, { depth: o.depth, key: o.texture.key });
    }
  }
  /** Give up the 3D world mid-game and carry on in the flat picture, as if it had never been asked for. */
  drop3D(): void {
    const st = this.stage;
    if (!st) return;
    this.stage = null; this.pg = this.pgAir = this.pgTop = this.ringG = null;
    this.bank.holdGL(true);
    try { st.dispose(); } catch (e) { console.warn(e); }
    delete (window as any).__stage;
    this.P.cam3 = null; this.P.mode = "tilted"; setDirYaw(0);
    $("game").style.background = "#101412";
    // Everything the miniature had taken over is this canvas's again.
    for (const o of this.children.list as any[]) if (o.cameraFilter) o.cameraFilter = 0;
    this.ignored = new WeakSet<object>();
    this.shadowG = this.add.graphics().setDepth(50);
    this.decalG = this.add.graphics().setDepth(0.36); this.decals = 0;
    this.beerG = this.faceG = this.rigG = undefined;
    const fx = this.fx as unknown as { ground: Phaser.GameObjects.Graphics; air: Phaser.GameObjects.Graphics };
    fx.ground = this.add.graphics().setDepth(0.38); fx.air = this.add.graphics().setDepth(9.7e6);
    try { const fl = this.cameras.main.filters.external, cm = fl.addColorMatrix(); cm.colorMatrix.saturate(-0.14); cm.colorMatrix.contrast(0.06, true); fl.addVignette(0.5, 0.5, 1.1, 0.12); } catch { /* no filters on this renderer */ }
    this.stageVenue = ""; this.placed = { venue: "", list: [] }; this.wallishFor = null;
    for (const [, im] of this.worldSprites) im.destroy();
    this.worldSprites.clear();
    this.drawStatic();
    this.roomSnap = true; this.setZoom();
  }
  /** The Three world under this canvas, when the switch is on and the browser can do it. */
  stage: Stage3D | null = null;
  /** In 3D: where things draw the marks they wear (hats, stars, rubble), what floats in the air, and rings on the ground. */
  pg: Paint3D | null = null; pgAir: Paint3D | null = null; pgTop: Paint3D | null = null; ringG: Paint3D | null = null;
  stageVenue = "";
  insNow = false;
  outdoorsNow = true;
  private ignored = new WeakSet<object>();
  private wallish = new Set<string>(); private wallishFor: unknown = null;
  private shadeK = new Map<string, number>();
  /** Build the district in 3D from the layout (once per ground). */
  build3D(): void {
    const st = this.stage;
    if (!st) return;
    try {
      this.blds = buildings(VENUE);
      this.stadiumFront(VENUE.id !== "sf" ? -57 : -56.5, VENUE.id !== "sf" ? 56.5 : 57);
      // The props and icons on one sheet: one draw call for the lot.
      this.gateDoors.make(this.textures);
      st.bridge.pack(this.textures.getTextureKeys().filter((k) => (/^(k-|ico)/.test(k) && !k.endsWith("-src")) || /^k-(hamper|canopy|headless_\w+|window\w*)-src$/.test(k) || k === "floodlight").map((k) => this.textures.get(k).getSourceImage() as HTMLImageElement));
      st.build({ venue: VENUE, walls: SOLID, areas: AREAS, blds: this.blds, glows: this.doorGlows(),
        image: (key) => (this.textures.exists(key) ? (this.textures.get(key).getSourceImage() as HTMLImageElement) : null) });
      this.stageVenue = VENUE.id; this.breachN = this.s.stadium!.breaches.length;
    } catch (e) { console.warn("3D world failed to build", e); }
  }
  breachN = 0;
  /** Hand this frame's pictures to the 3D world (they are no longer drawn here), put its camera where this one is, and draw it. */
  sync3D(): void {
    const st = this.stage!, cam = this.cameras.main, s = this.s, pc = this.pc, stad = s.stadium!;
    // A new ground, or a hole just blown in a wall: build again.
    if (!st.world || this.stageVenue !== VENUE.id || stad.breaches.length !== this.breachN) this.build3D();
    // Something else has the whole screen (first person and the scope, the cab, the drain, the office): the miniature rests.
    st.setActive(!(this.fp.on || this.inCab() || !!this.drain?.open || !!this.detain?.open));
    st.begin();
    const who = new Map<unknown, Actor>();
    for (const [id, sp] of this.spritePool) { const a = s.actors[id]; if (a) who.set(sp, a); }
    // What stands along a wall (and should lean with it) rather than turning to face the camera.
    if (this.wallishFor !== this.placed.list) {
      this.wallishFor = this.placed.list; this.wallish = new Set();
      const FLAT_FRONTED = /^(ticketbooth|merchstall|staffdoor|barrier|bigscreen|busstop|door_\w+|ladder\w*|toiletsign|pubtv|kitpegs|showers|lockers|shelves|bookcase|tactics|betscreens|urinal|sinks|pumps|kitchen|foodkiosk|shopcounter|armycounter|betcounter|pawncounter|reception|tvstack|guitarrack|camorack|clothesrail|scaffold|dugout|piestand|programmes|newsboard|portaloo|bikerack|desk|kitbench|fruitmachine|window\w*)$/;
      for (const p of this.placed.list) if (FLAT_FRONTED.test(p.key)) this.wallish.add(p.id);
    }
    const wallPic = new Set<unknown>();
    for (const [id, im] of this.worldSprites) if (this.wallish.has(id) || /^(door-|win-|tst|ban|gname|adN|adS)/.test(id)) wallPic.add(im);
    // Real shadows only for the people near the middle of an ordinary view: each sheet that casts one is another draw call.
    const mid = this.P.unproject(cam.scrollX + cam.width / 2, cam.scrollY + cam.height / 2), wide = cam.width / (cam.zoom * this.P.S) > 26;
    const hide = (o: object) => { if (!this.ignored.has(o)) { cam.ignore(o as Phaser.GameObjects.GameObject); this.ignored.add(o); } };
    // Hidden behind something: you, and whoever or whatever you could act on within a dozen metres, show through as a faint outline
    // (never through a closed building you are not in, nor through each other).
    const inB = (x: number, y: number) => this.blds.find((b2) => x > b2.rect.x0 - 0.3 && x < b2.rect.x1 + 0.3 && y > b2.rect.y0 - 0.3 && y < b2.rect.y1 + 0.3)?.id ?? null;
    const free = !!pc && !pc.hiddenIn && !pc.seated && !this.cine, myB = pc ? (pc.roof ? "#roof" : inB(pc.x, pc.y)) : null;
    const item3 = new Map<unknown, { x: number; y: number }>();
    if (free) for (const [id, im] of this.worldSprites) {
      if (!id.startsWith("item-") || !im.visible) continue;
      const it = s.items[id.slice(5)], l = it?.loc;
      if (l && l.k === "ground" && Math.hypot(l.x - pc.x, l.y - pc.y) < 12 && (this.focusItem === it.id || this.relevant.has(id))) item3.set(im, l);
    }
    for (const o of this.children.list as any[]) {
      if (!o.visible || (o.type !== "Image" && o.type !== "Sprite")) continue;
      const d = o.depth as number;
      if (d >= 9e6) continue; // floats over the world: still Phaser's
      hide(o);
      const a = who.get(o);
      if (a) {
        // People: where they really stand, a touch darker in the shade of a building, a soft blob under the feet.
        const want = st.shaded(a.x, a.y) ? 1 : 0, k = (this.shadeK.get(a.id) ?? want) + (want - (this.shadeK.get(a.id) ?? want)) * 0.15;
        this.shadeK.set(a.id, k);
        const gh = a === pc ? 1 : free && !a.seated && !a.roof && !(a.fb && a.fb.status === "playing") && Math.hypot(a.x - pc.x, a.y - pc.y) < 12 && inB(a.x, a.y) === myB ? 2 : 0;
        st.sprite(o, { hintY: a.y, ghost: gh, dim: 1 - 0.26 * k, lift: 0, noShadow: wide || Math.hypot(a.x - mid.x, a.y - mid.y) > 15 });
        if (!a.seated && !a.roof && !a.chute) st.blob(a.x, a.y, (a.npc?.job === "dog" ? 1.05 : 0.95) * (this.styleOf(a).girth ?? 1), 0.5);
      } else if (d < 100) st.sprite(o, { flat: true });
      else { const it = item3.get(o); st.sprite(o, wallPic.has(o) ? { wall: true } : it ? { ghost: inB(it.x, it.y) === myB ? 2 : 0 } : undefined); }
    }
    if (this.crowdBlit) {
      hide(this.crowdBlit);
      const mx = cam.scrollX + cam.width / 2, my = cam.scrollY + cam.height / 2, hw = cam.width / cam.zoom / 2 + 60, hh = cam.height / cam.zoom / 2 + 90, oy = this.crowdBlit.y;
      let sheet: unknown = null;
      for (const c of this.crowdImgs) {
        const im = c.im as any;
        if (Math.abs(im.x - mx) > hw || Math.abs(im.y - my) > hh) continue;
        // (The stand's sheet goes to the card whole: nearly all of it is on screen at once.)
        if (im.frame.source.image !== sheet) { sheet = im.frame.source.image; st.bridge.whole(sheet); }
        // (Up on the 3D world's terracing.)
        const dy = oy - (st.world?.standLift(c.x, c.wy) ?? 0) * this.P.S; im.y += dy; st.sprite(im, { hintY: c.wy, slide: true, lift: 0, noShadow: true }); im.y -= dy;
      }
    }
    for (const l of this.limbs) if (this.goreShown(l.t)) st.bridge.upright(l.rots[((Math.floor(l.r) % 4) + 4) % 4], l.x, l.y, l.z, l.m, l.m);
    // A man eating the dead: a pink lump of him raised to his mouth and back down, over and over (story.ts "brains"). From
    // a seat he was a man face down in a puddle. (Critic, Stage 4.)
    { const lump = this.rotsOf("fx-gib-guts", 0), t = performance.now();
      if (lump) for (const id of s.match!.teams[0].squad.concat(s.match!.teams[1].squad)) {
        const a = s.actors[id], p = a?.fb?.pose;
        if (!a || !p || p.kind !== "eat" || p.until <= s.tick || Math.hypot(p.x - a.x, p.y - a.y) > 0.35) continue;
        const k = 0.5 + 0.5 * Math.sin(t / 260 + a.x), f = a.facing;
        st.bridge.upright(lump[0], a.x + Math.cos(f) * 0.35, a.y + Math.sin(f) * 0.35, 0.15 + k * 0.5, 0.42, 0.42);
      } }
    const dog = this.worldSprites.get("dog-sprite"), dg = stad.dog ? s.actors[stad.dog.id] : null;
    if (dog?.visible && dg) st.blob(dg.x, dg.y, 1.05, 0.6);
    const b = s.match!.ball;
    // (In the net it is drawn twice the size: a true-size ball behind the netting was eight pixels on a phone. Film, 5 Dec.)
    // (And bigger the wider the picture: at the seated 34 m it was three pixels. Fun audit, 5 Dec.)
    { const cm = this.cameras.main, across = cm.width / (cm.zoom * this.P.S), grow = Math.max(1, Math.min(2, across / 16));
      if (!ballsOwnBall(this)) st.ball(b.x, b.y, b.z, s.match!.phase === "goal_pause" && Math.abs(b.x) > HL ? 0.62 : 0.3 * grow); }
    // The card up: for a booking, a couple of seconds; to a man who won't go, until he goes or it is too late.
    { const m = s.match!, df = m.defy && !m.defy.struck && s.tick < m.defy.until ? m.defy : null, now = performance.now();
      const rf = s.actors[df ? df.on : this.cardUp && now < this.cardUp.until ? this.cardUp.ref : ""];
      if (rf && !rf.dead && !rf.splat) st.card(rf.x, rf.y, df ? df.card !== "yellow" : !!this.cardUp?.red);
      for (const f of this.impaled.values()) st.flagIn(f.x, f.y, f.lean);
      const mk = this.sendoffMark ? s.actors[this.sendoffMark] : undefined; if (mk && !mk.dead) st.card(mk.x, mk.y, true); }
    // Rain where the picture is, not where he is: a cut to a room indoors is dry.
    const cf = this.cine?.focus, ch = cf ? areaAt(cf.x, cf.y) : null;
    const wet = cf ? !!(ch?.outside || ch?.seats || ch?.pitch) && !inB(cf.x, cf.y) : this.outdoorsNow && !this.roomShown;
    // (A frame of footage for the news is the world alone, as a phone in the crowd would have it: drawn once without
    // the rings on the ground, read, then drawn again with them for the screen. The game's marks never get into it.)
    // (The full-time film is a film too: none of the game's rings in it. Critic, 3 Dec.)
    const footage = this.hl.due(), rings = this.ringG, film = document.body.classList.contains("after");
    if (rings) rings.setHidden(footage || film);
    st.render({ midX: cam.scrollX + cam.width / 2, midY: cam.scrollY + cam.height / 2, width: cam.width, height: cam.height, zoom: cam.zoom,
      room: this.roomShown, inside: this.insNow, outdoors: wet, time: performance.now() / 1000,
      gateOpen: (id) => !!stad.gates[id] && stad.gates[id].until > s.tick, near: this.doorNear, doorSound: this.doorSound });
    if (footage) { this.hl.under(st.canvas); if (rings && !film) { rings.setHidden(false); st.redraw(); } }
  }

  // ---------- The world ----------
  worldSeen = new Set<string>();
  wallSeen = new Set<string>();
  wallSprites = new Map<string, Phaser.GameObjects.TileSprite>();
  shellSprites = new Map<string, Phaser.GameObjects.TileSprite>();

  /** Where the wayfinding totems stand and what they say: an arrow and a name per line (n, e, s, w). */
  totemList: { x: number; y: number; rows: [string, string][] }[] | null = null;
  totemVenue = "";
  totems(): { x: number; y: number; rows: [string, string][] }[] {
    if (this.totemList && this.totemVenue === VENUE.id) return this.totemList;
    const m = VENUE.id === "sf" ? -1 : 1, flip = (d: string) => (m === 1 ? d : d === "e" ? "w" : d === "w" ? "e" : d);
    const pub = VENUE.features.fanZone ? "FAN ZONE" : "PUB";
    const raw: { x: number; y: number; rows: [string, string][] }[] = VENUE.id === "final" ? [] : [
      // (Clear of the hydration plant: at -24.6 its pipe stood in front of the bottom line, "HOPS". 4 Dec.)
      { x: -16.2, y: 60.3, rows: [["n", "ENTRANCE"], ["w", pub], ["e", "SHOPS"]] },
      { x: 24.5, y: 60.2, rows: [["w", "ENTRANCE"], ["n", "TICKETS"], ["e", "STAFF"]] },
      { x: 57, y: 60.4, rows: [["n", "STAFF DOOR"], ["e", "HOTEL 3 MIN"], ["s", "CAR PARK"]] },
      { x: 73.4, y: 47, rows: [["n", "TEAM HOTEL"], ["n", "LOADING BAY"], ["w", "ENTRANCE"]] },
      { x: -59.6, y: 60.6, rows: [["n", "SERVICE"], ["n", "ALLEY"], ["e", "ENTRANCE"]] },
      { x: 73.4, y: -10, rows: [["e", "TEAM HOTEL"], ["n", "DELIVERIES"], ["s", "ENTRANCE"]] },
    ];
    this.totemList = raw.map((tp) => ({ x: tp.x * m, y: tp.y, rows: tp.rows.map(([d, s2]) => [flip(d), s2] as [string, string]) }));
    this.totemVenue = VENUE.id;
    // Painted once: a post, a cap in the club's blue, and a board per line with an arrow.
    this.totemList.forEach((tp, i) => {
      const key = `totem-${VENUE.id}-${i}`;
      if (this.textures.exists(key)) return;
      const rowH = 20, w = Math.max(...tp.rows.map((r) => r[1].length)) * 12 + 34, h = tp.rows.length * rowH + 44;
      const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      const cx = cv.getContext("2d")!; cx.imageSmoothingEnabled = false;
      cx.fillStyle = "#15171a"; cx.fillRect(w / 2 - 4, 6, 8, h - 6); cx.fillStyle = "#5d6470"; cx.fillRect(w / 2 - 2, 8, 4, h - 9);
      cx.fillStyle = "#15171a"; cx.fillRect(0, 0, w, tp.rows.length * rowH + 8);
      cx.fillStyle = "#c8102e"; cx.fillRect(2, 2, w - 4, 3);
      tp.rows.forEach(([d, text], k) => {
        const y = 7 + k * rowH;
        cx.fillStyle = k % 2 ? "#1b2a6b" : "#22347f"; cx.fillRect(2, y, w - 4, rowH - 2);
        // The arrow, in yellow, on the side it points to (up and down sit on the left).
        const ax = d === "e" ? w - 14 : 14, ay = y + (rowH - 2) / 2;
        cx.fillStyle = "#f2c94c"; cx.beginPath();
        if (d === "n") { cx.moveTo(ax, ay - 6); cx.lineTo(ax + 6, ay + 4); cx.lineTo(ax - 6, ay + 4); }
        else if (d === "s") { cx.moveTo(ax, ay + 6); cx.lineTo(ax + 6, ay - 4); cx.lineTo(ax - 6, ay - 4); }
        else if (d === "e") { cx.moveTo(ax + 6, ay); cx.lineTo(ax - 4, ay - 6); cx.lineTo(ax - 4, ay + 6); }
        else { cx.moveTo(ax - 6, ay); cx.lineTo(ax + 4, ay - 6); cx.lineTo(ax + 4, ay + 6); }
        cx.closePath(); cx.fill();
        pixelTextOn(cx, text, d === "e" ? 6 : 26, y + 1, w - 34, rowH - 4, "#f4f1ea", 2, "rgba(0,0,0,0.5)");
      });
      this.textures.addCanvas(key, cv);
    });
    return this.totemList;
  }
  /** Queue the world's pictures for this frame; says which layout walls they stand in for. */
  worldThings(things: { d: number; draw: () => void; spr?: (depth: number) => void }[], onScreen: (x: number, y: number, pad?: number) => boolean) {
    const P = this.P, pc = this.pc, S = P.S;
    this.worldSeen = new Set();
    this.shellSeen = new Set();
    if (this.placed.venue !== VENUE.id) {
      this.placed = { venue: VENUE.id, list: placements(VENUE) };
      this.blds = buildings(VENUE);
      for (const b of this.blds) {
        // A painted building, if there is one: scaled to the footprint (and mirrored for the semi-final), its name on the board.
        const art = BLD_ART[b.id], bk = `bldc-${VENUE.id}-${b.id}`;
        if (art && this.textures.exists(`w-bld-${b.id}`) && !this.textures.exists(bk)) {
          const src = this.textures.get(`w-bld-${b.id}`).getSourceImage() as HTMLImageElement;
          const cw = Math.round((b.rect.x1 - b.rect.x0) * PPM), ch = Math.round((b.rect.y1 - b.rect.y0 + b.height) * PPM);
          const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch;
          const cx = cv.getContext("2d")!; cx.imageSmoothingEnabled = false;
          const mirror = VENUE.id === "sf";
          // Trimmed to what's painted (no see-through margins), stretched to the footprint's width,
          // bottom-aligned: the front wall sits on the footprint's front edge.
          const probe = document.createElement("canvas"); probe.width = src.width; probe.height = src.height;
          const pc2 = probe.getContext("2d", { willReadFrequently: true })!; pc2.drawImage(src, 0, 0);
          const px = pc2.getImageData(0, 0, src.width, src.height).data;
          let l = src.width, r = 0, t = src.height, bt = 0;
          for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) if (px[(y * src.width + x) * 4 + 3] > 40) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); bt = Math.max(bt, y); }
          probe.width = probe.height = 0;
          const bw = r - l + 1, bh = bt - t + 1, kx = cw / bw, dh = bh * kx;
          cx.save();
          if (mirror) { cx.translate(cw, 0); cx.scale(-1, 1); }
          cx.drawImage(src, l, t, bw, bh, 0, ch - dh, cw, dh);
          cx.restore();
          const sg = art.sign, name = b.sign?.text;
          if (sg && name) {
            const sx = (sg.x - l) * kx, sw = sg.w * kx, sy = ch - dh + (sg.y - t) * kx, sh = sg.h * kx;
            pixelTextOn(cx, name, mirror ? cw - sx - sw : sx, sy, sw, sh, sg.fg, 3, sg.shadow);
          }
          this.textures.addCanvas(bk, cv);
        }
        const fk = `fac-${VENUE.id}-${b.id}`, rk = `roof-${VENUE.id}-${b.id}`;
        if (this.textures.exists(bk)) continue; // painted: the boxy front and roof aren't needed
        if (!this.textures.exists(fk)) this.textures.addCanvas(fk, facade(b, (k) => this.world.img(k)));
        if (!this.textures.exists(rk)) this.textures.addCanvas(rk, roof(b));
      }
    }
    const inRect = (x: number, y: number, rc: { x0: number; y0: number; x1: number; y1: number }, pad = 0) => x > rc.x0 - pad && x < rc.x1 + pad && y > rc.y0 - pad && y < rc.y1 + pad;
    const free = !!pc && !pc.hiddenIn;
    const image = (id: string, key: string) => {
      let im = this.worldSprites.get(id);
      if (!im) { im = this.add.image(0, 0, key); this.worldSprites.set(id, im); }
      if (im.texture.key !== key) im.setTexture(key);
      this.worldSeen.add(id);
      return im.setVisible(true).setAlpha(1).setFlipX(false).setCrop();
    };

    // The rooms under the stands: a painted back wall along the north side (CCTV in the security
    // office, pans in the kitchen, shirts in the kit room), standing in front of the plain wall.
    const three = !!this.stage;
    for (const id of ROOM_WALLS) {
      const ar = AREAS.find((x) => x.id === id), wk = `w-wall-${id}`;
      if (three || !ar || !this.textures.exists(wk) || !onScreen(ar.x + ar.w / 2, ar.y, 400 + ar.w * 16)) continue;
      const wy = ar.y + 0.5;
      things.push({ d: wy + 1e-3, draw: () => {}, spr: (dep) => {
        let ts = this.shellSprites.get(`awall-${id}`);
        const wpx = Math.round(ar.w * S), hpx = 3 * S;
        if (!ts) { ts = this.add.tileSprite(0, 0, wpx, hpx, wk).setOrigin(0, 1); this.shellSprites.set(`awall-${id}`, ts); }
        this.shellSeen.add(`awall-${id}`);
        const src = this.textures.get(wk).getSourceImage() as HTMLImageElement;
        ts.setTileScale(wpx / src.width, hpx / src.height);
        ts.setPosition(Math.round(P.sx(ar.x, 0)), Math.round(P.sy(0, wy))).setDepth(dep).setVisible(true).setAlpha(1).setFlipX(VENUE.id === "sf");
      } });
    }

    // Buildings: a front and a roof from outside; just low walls once you're in.
    const cut = new Set<string>();
    for (const b of this.blds) {
      if (three) { if (free && !pc.roof && this.roomShown === b.id) cut.add(b.id); continue; } // the 3D world has the building itself
      if (free && !pc.roof && this.roomShown === b.id) {
        cut.add(b.id);
        // Inside: the back wall, painted, standing along the north side of the room.
        const wk = `w-wall-${b.id}`;
        if (this.textures.exists(wk)) {
          const { x0, x1, y0 } = b.rect, wy = y0 + 0.5;
          things.push({ d: wy + 1e-3, draw: () => {}, spr: (dep) => {
            let ts = this.shellSprites.get(`bwall-${b.id}`);
            const wpx = Math.round((x1 - x0) * S), hpx = 3 * S;
            if (!ts) { ts = this.add.tileSprite(0, 0, wpx, hpx, wk).setOrigin(0, 1); this.shellSprites.set(`bwall-${b.id}`, ts); }
            this.shellSeen.add(`bwall-${b.id}`);
            ts.setPosition(Math.round(P.sx(x0, 0)), Math.round(P.sy(0, wy))).setDepth(dep).setVisible(true).setAlpha(1).setFlipX(VENUE.id === "sf");
          } });
        }
        continue;
      }
      const { x0, y0, x1, y1 } = b.rect, H = b.height;
      if (!onScreen((x0 + x1) / 2, (y0 + y1) / 2, 500 + (x1 - x0) * 8)) continue;
      // See-through while you're round the back of it.
      const hid = free && !pc.roof && !this.roomShown && pc.x > x0 - 0.5 && pc.x < x1 + 0.5 && pc.y < y1 && pc.y > y0 - H - 1;
      const a = hid ? 0.4 : 1;
      if (hid) this.pcHidden = true;
      // Its shadow falls to the bottom right: light from the top left, like every other thing here.
      this.shadowG.fillStyle(0x000000, 0.26).fillRect(Math.round(P.sx(x1, 0)), Math.round(P.sy(0, y0 + 1)), Math.round(Math.min(2.2, H * 0.4) * S), Math.round((y1 - y0 - 0.5) * S));
      this.shadowG.fillStyle(0x000000, 0.2).fillRect(Math.round(P.sx(x0, 0)), Math.round(P.sy(0, y1)), Math.round((x1 - x0) * S), 4);
      const painted = `bldc-${VENUE.id}-${b.id}`;
      if (this.textures.exists(painted)) {
        things.push({ d: y1, draw: () => {}, spr: (dep) => image(`bld-${b.id}`, painted).setOrigin(0, 1).setPosition(Math.round(P.sx(x0, 0)), Math.round(P.sy(0, y1))).setDepth(dep).setAlpha(a) });
        continue;
      }
      things.push({ d: y1 - 1e-3, draw: () => {}, spr: (dep) => image(`roof-${b.id}`, `roof-${VENUE.id}-${b.id}`).setOrigin(0).setPosition(Math.round(P.sx(x0, 0)), Math.round(P.sy(0, y0) - H * S)).setDepth(dep).setAlpha(a) });
      things.push({ d: y1, draw: () => {}, spr: (dep) => image(`fac-${b.id}`, `fac-${VENUE.id}-${b.id}`).setOrigin(0, 1).setPosition(Math.round(P.sx(x0, 0)), Math.round(P.sy(0, y1))).setDepth(dep).setAlpha(a) });
    }

    // Props and clutter, at 1:1.
    const roomR = this.roomShown ? this.blds.find((b) => b.id === this.roomShown)?.rect : undefined;
    for (const p of this.placed.list) {
      if (!onScreen(p.x, p.y, 300)) continue;
      if (p.key === "floodlight" || (three && this.stage!.world?.replaces(p.key, p.x, p.y))) continue; // (or the 3D world has built this one itself)
      // In a room, the street's props aren't drawn (the tall ones would poke into the room's picture).
      if (three && roomR && p.key.startsWith("ladder") && p.x > roomR.x0 - 1.2 && p.x < roomR.x1 + 1.2 && p.y > roomR.y0 - 1.2 && p.y < roomR.y1 + 1.2) continue; // its wall is cut away
      if (roomR && !three && !(p.x > roomR.x0 - 0.2 && p.x < roomR.x1 + 0.2 && p.y > roomR.y0 - 0.2 && p.y < roomR.y1 + 0.2)) continue;
      if (three && (p.key === "parkedcar" || p.key === "policevan" || p.key === "horsebox" || p.key === "obtruck")) {
        // Models, not pictures: the police van side-on by the turnstiles, the horse box and the television truck, the cars
        // along the kerb (which way each of those points is its own business).
        const n = Math.abs(Math.round(p.x * 7 + p.y * 3)), V = this.stage!.vehicles, turned = VENUE.id === "sf" ? Math.PI : 0;
        if (p.key === "policevan") V.carAt(p.id, "policevan", p.x, p.y - 0.95, turned);
        else if (p.key === "horsebox") V.lorryAt(p.id, p.x, p.y - 1.2, Math.PI - turned, false, 0, "police horse box");
        else if (p.key === "obtruck") V.lorryAt(p.id, p.x, p.y - 1.3, turned, false, 0, "outside broadcast truck");
        else V.carAt(p.id, `parked${n % 3}`, p.x, p.y - 0.9, n % 2 ? Math.PI : 0);
        continue;
      }
      const meta = this.world.base[p.key];
      if (!meta) continue;
      // (The staff door's steel doors are seen to swing open with its gate, and shut again: gatedoors.ts. The gate's own picture makes the sound.)
      const sg = p.key === "staffdoor" ? this.s.stadium!.gates.staffdoor : null, key = sg !== null ? this.gateDoors.pick(this.textures, "prop-staffdoor", "staffdoor", !!sg && sg.until > this.s.tick, performance.now(), () => {}) : `k-${p.key}`, tex = this.textures.get(key).getSourceImage() as HTMLCanvasElement;
      const wM = (meta.right - meta.left + 1) / S, hM = meta.foot / S;
      let ox = (meta.left + meta.right + 1) / 2 / tex.width;
      if (p.flip) ox = 1 - ox;
      const place = (im: Phaser.GameObjects.Image) => im.setOrigin(ox, meta.foot / tex.height).setFlipX(!!p.flip).setPosition(Math.round(P.sx(p.x, p.y)), Math.round(P.sy(p.x, p.y)));
      if (p.flat) { place(image(p.id, key)).setDepth(0.35); continue; }
      const sh = this.shadowG;
      if (wM > 3) sh.fillStyle(0x000000, 0.24).fillRect(Math.round(P.sx(p.x - wM / 2 + 0.3, 0)), Math.round(P.sy(0, p.y - 0.5)), Math.round(wM * S), Math.round(0.7 * S));
      else sh.fillStyle(0x000000, 0.28).fillEllipse(Math.round(P.sx(p.x + 0.15, 0)), Math.round(P.sy(0, p.y)) - 2, Math.round(wM * S * 1.1), Math.max(6, Math.round(wM * S * 0.35)));
      const fade = !three && free && hM > 1.4 && pc.y < p.y && pc.y > p.y - hM * 1.1 && Math.abs(pc.x - p.x) < wM / 2 + 0.4;
      if (fade) this.pcHidden = true;
      things.push({ d: p.y, draw: () => {}, spr: (dep) => this.rigDecor(p, place(image(p.id, key)).setDepth(dep).setAlpha(fade ? 0.4 : 1), dep) });
    }

    // Wayfinding totems at the junctions (a real ground has them; a phone shows twenty metres of a
    // hundred-and-eighty-metre district, so the world has to say what's where, not a map).
    if (!roomR || three) for (const [i, tp] of this.totems().entries()) {
      if (!onScreen(tp.x, tp.y, 260)) continue;
      // (Not in front of a cut-away's subject: the hotel's post hid the visitors' cups. Critic, 3 Dec.)
      { const f = this.sceneOn ? this.cine?.focus : null; if (f && Math.hypot(f.x - tp.x, f.y - tp.y) < 9 && f.y < tp.y) continue; }
      const key = `totem-${VENUE.id}-${i}`;
      if (!this.textures.exists(key)) continue;
      this.shadowG.fillStyle(0x000000, 0.28).fillEllipse(Math.round(P.sx(tp.x + 0.1, 0)), Math.round(P.sy(0, tp.y)) - 1, S * 1.5, S * 0.3);
      const fadeT = !three && free && pc.y < tp.y && pc.y > tp.y - 3.2 && Math.abs(pc.x - tp.x) < 2.2;
      things.push({ d: tp.y, draw: () => {}, spr: (dep) => image(`totem${i}`, key).setOrigin(0.5, 1).setPosition(Math.round(P.sx(tp.x, tp.y)), Math.round(P.sy(tp.x, tp.y))).setDepth(dep).setAlpha(fadeT ? 0.4 : 1) });
    }

    // The ground from outside: a roofed ring of stands behind a clad facade, the turnstiles let into it.
    // (A cut to somewhere inside the ground takes the roof off too.)
    const cf = this.cine?.focus;
    // (Hidden in the back of the lorry in the loading bay is inside too: no roof drawn over the top of him.)
    const ins = (!!pc && !pc.roof && (VENUE.inside(pc.x, pc.y) || !!pc.seated)) || (!!cf && VENUE.inside(cf.x, cf.y));
    const H = 9;
    const gx0 = VENUE.id !== "sf" ? -57 : -56.5, gx1 = VENUE.id !== "sf" ? 56.5 : 57;
    const blocks = [
      { x0: gx0, y0: 28, x1: gx1, y1: 45, front: true },
      { x0: gx0, y0: -61, x1: gx1, y1: -28, front: false },
      { x0: gx0, y0: -28, x1: -41, y1: 28, front: false },
      { x0: 41, y0: -28, x1: gx1, y1: 28, front: false },
    ];
    this.shellBlocks = ins ? [] : blocks;
    this.insNow = ins;
    if (!ins) {
      const tile = (id: string, key: string, x: number, y: number, w: number, h: number, dep: number, a = 1) => {
        let ts = this.shellSprites.get(id);
        if (!ts) { ts = this.add.tileSprite(x, y, w, h, key).setOrigin(0); ts.setTilePosition(x, (64 - (h % 64)) % 64); this.shellSprites.set(id, ts); }
        this.shellSeen.add(id);
        return ts.setVisible(true).setDepth(dep).setAlpha(a);
      };
      for (const [i, b] of blocks.entries()) {
        if (three || !onScreen((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 1400)) continue;
        const x = Math.round(P.sx(b.x0, 0)), w = Math.round((b.x1 - b.x0) * S), lift = H * S;
        const top = Math.round(P.sy(0, b.y0)) - lift, bot = Math.round(P.sy(0, b.y1)) - lift;
        const near = free && pc.x > b.x0 && pc.x < b.x1 && pc.y < b.y1 + 0.3 && pc.y > b.y1 - H - 1 && b.front;
        if (near) this.pcHidden = true;
        things.push({ d: b.y1 - 0.06, draw: () => {}, spr: (dep) => {
          tile(`roof${i}`, "mat-roofsteel", x, top, w, bot - top, dep);
          const front = b.front ? this.stadiumFront(b.x0, b.x1) : null;
          if (front) {
            let im = this.shellSprites.get(`facepic${i}`) as unknown as Phaser.GameObjects.Image | undefined;
            if (!im) { im = this.add.image(0, 0, front).setOrigin(0, 0); this.shellSprites.set(`facepic${i}`, im as unknown as Phaser.GameObjects.TileSprite); }
            this.shellSeen.add(`facepic${i}`);
            im.setPosition(x, bot).setDisplaySize(w, lift).setDepth(dep + 0.1).setVisible(true).setAlpha(near ? 0.45 : 1);
          } else tile(`face${i}`, b.front ? "mat-clad" : "mat-seats_h", x, bot, w, lift, dep + 0.1, near ? 0.45 : 1).setTint(b.front ? 0xffffff : 0x8a8f99);
          // On the roof: skylights down the middle, air-con units, and the TV gantry on the main stand.
          const deco = (id: string, key: string, wx: number, wy: number) => {
            if (!this.textures.exists(`k-${key}-src`)) return;
            let im = this.shellSprites.get(id) as unknown as Phaser.GameObjects.Image | undefined;
            if (!im) { im = this.add.image(0, 0, `k-${key}-src`).setOrigin(0.5, 0.5); this.shellSprites.set(id, im as unknown as Phaser.GameObjects.TileSprite); }
            this.shellSeen.add(id);
            im.setPosition(Math.round(P.sx(wx, 0)), Math.round(P.sy(0, wy)) - lift).setDepth(dep + 0.05).setVisible(true).setAlpha(near ? 0.45 : 1);
          };
          const wide = b.x1 - b.x0 > b.y1 - b.y0;
          if (wide) {
            const my = (b.y0 + b.y1) / 2;
            for (let k = 0, wx = b.x0 + 8; wx < b.x1 - 4; wx += 15, k++) deco(`sky${i}-${k}`, "skylight", wx, my + (k % 2 ? 1.5 : -1.5));
            for (let k = 0, wx = b.x0 + 15; wx < b.x1 - 6; wx += 26, k++) deco(`vent${i}-${k}`, "roofvent", wx, b.y0 + (b.y1 - b.y0) * 0.25);
            if (!b.front) for (let k = 0, wx = -18; wx <= 18; wx += 6, k++) deco(`gantry${i}-${k}`, "gantry", wx, b.y1 - 1.6);
          } else {
            for (let k = 0, wy = b.y0 + 6; wy < b.y1 - 4; wy += 13, k++) deco(`vent${i}-${k}`, "roofvent", (b.x0 + b.x1) / 2 + (k % 2 ? 2.5 : -2.5), wy);
          }
        } });
        things.push({ d: b.y1 - 0.05, draw: () => {
          const gr = this.lastLayer!;
          // A club-blue fascia with a white stripe along the roof's front edge; a gutter shadow behind.
          gr.fillStyle(0x1b2a6b, near ? 0.45 : 1).fillRect(x, bot, w, 40).fillStyle(0xf4f4f4, near ? 0.45 : 1).fillRect(x, bot + 34, w, 3);
          gr.fillStyle(0x000000, 0.3).fillRect(x, top, w, 12).fillStyle(0x000000, 0.45).fillRect(x, bot + 40, w, 3);
          gr.lineStyle(2, 0x2e343b, 1).strokeRect(x, top, w, bot - top);
        } });
      }
      // The ground's name across the fascia, turnstiles in the facade.
      const nameKey = `gname-${VENUE.id}`;
      if (!this.textures.exists(nameKey)) {
        const cv = document.createElement("canvas"); cv.width = 520; cv.height = 34;
        const cx = cv.getContext("2d")!;
        pixelTextOn(cx, VENUE.ground, 0, 0, 520, 30, "#f4f4f4", 3, "rgba(0,0,0,0.55)");
        this.textures.addCanvas(nameKey, cv);
      }
      const faceTop = (x: number) => Math.round(P.sy(x, 45, H));
      const nearF = !three && free && Math.abs(pc.x) < 30 && pc.y < 45.3;
      things.push({ d: 45.01, draw: () => {}, spr: (dep) => {
        image("gname", nameKey).setOrigin(0.5, 0).setPosition(Math.round(P.sx(0, 45)), faceTop(0) + 3).setDepth(dep).setAlpha(nearF ? 0.45 : 1);
        const tx = this.world.base.turnstile;
        if (!tx) return;
        const xs = [-6, -1.45, 1.45, 6].map((x) => (VENUE.id === "sf" ? -x : x));
        // Banners hung down the cladding: the fixture, and a St George cross either side.
        const opp = this.s.match!.teams[1];
        const bk = `banner-${VENUE.id}`;
        if (!this.textures.exists(bk)) this.textures.addCanvas(bk, banner(`ENGLAND\nV\n${opp.name.toUpperCase()}`, 0xf4f4f4, 0x1b2a6b, opp.colour));
        if (!this.textures.exists("banner-eng")) this.textures.addCanvas("banner-eng", banner("", 0xf4f4f4, 0xc8102e, 0xc8102e, true));
        for (const [i, x] of [-30, -20, 20, 30].entries()) image(`ban${i}`, i === 1 || i === 2 ? bk : "banner-eng").setOrigin(0.5, 0).setPosition(Math.round(P.sx(x, 45)), faceTop(x) + 48).setDepth(dep).setAlpha(nearF ? 0.45 : 1);
        // Booths with flaps: shut, or folded back while the gate's open for someone (or just after
        // someone's gone through, so you see it move).
        const gateOf = ["turnstile1", "turnstile2", "turnstile3"], tick2 = this.s.tick;
        const newArt = this.textures.exists("k-turnstile_shut");
        if (newArt) for (const i of [3]) this.worldSprites.get(`tst${i}`)?.setVisible(false);
        (newArt ? [-6, 0, 6].map((x) => (VENUE.id === "sf" ? -x : x)) : xs).forEach((x, i) => {
          const gt = newArt ? (VENUE.id === "sf" ? gateOf[2 - i] : gateOf[i]) : ["turnstile1", "turnstile2", "turnstile2", "turnstile3"][i], g = this.s.stadium!.gates[gt];
          const open = (!!g && g.until > tick2) || (this.gateFlash[gt] ?? 0) > performance.now();
          const k = this.textures.exists("k-turnstile_shut") ? this.gateDoors.pick(this.textures, gt, "turnstile", open, performance.now(), (o) => { if (!o) this.doorSound(o, x, 45, "turnstile_clunk"); }) : "k-turnstile"; // (the flaps fold: gatedoors.ts)
          const ft = this.world.base[k.slice(2)] ?? this.world.base.turnstile_shut ?? tx;
          image(`tst${i}`, k).setOrigin(0.5, ft.foot / 160).setPosition(Math.round(P.sx(x, 45)), Math.round(P.sy(x, 45))).setDepth(dep + 0.01).setAlpha(nearF ? 0.45 : 1);
        });
      } });
    }
    // Advertising boards round the pitch: made-up sponsors facing the cameras on the far side
    // and the ends; on the near side you see their backs.
    {
      const ADS: [string, number, number][] = [["STELLAR LAGER", 0xc8102e, 0xf4f1ea], ["GREGGORS PIES", 0x1b3a8a, 0xf2c94c], ["KWIKLOAN 1999%", 0x2f9e5a, 0xffffff],
        ["CASH KINGS", 0x141416, 0xf2c94c], ["VAPE CITY", 0x111111, 0x6cf0ff], ["NO WIN NO FEE", 0xf2c94c, 0x111111], ["PIE & MASH", 0xf4f1ea, 0x1b2a6b], ["BET RESPONSIBLY", 0x222222, 0xd7263d]];
      ADS.forEach(([t, bg, fg], i) => { if (!this.textures.exists(`ad${i}`)) this.textures.addCanvas(`ad${i}`, adBoard(t, bg, fg)); });
      if (!this.textures.exists("adback")) this.textures.addCanvas("adback", adBoard("", 0, 0, true));
      let i = 0;
      for (let x = -36; x < 36; x += 6) {
        if (x > -6 && x < 3) continue; // the tunnel mouth
        const yN = -24.5, yS = 24.9, k = i++;
        if (onScreen(x + 3, yN, 300)) things.push({ d: yN, draw: () => {}, spr: (dep) => image(`adN${x}`, `ad${(k + Math.floor(this.s.tick / 900)) % ADS.length}`).setOrigin(0, 1).setPosition(Math.round(P.sx(x, yN)), Math.round(P.sy(x, yN))).setDepth(dep) });
        if (onScreen(x + 3, yS, 300)) things.push({ d: yS, draw: () => {}, spr: (dep) => image(`adS${x}`, "adback").setOrigin(0, 1).setPosition(Math.round(P.sx(x, yS)), Math.round(P.sy(x, yS))).setDepth(dep).setAlpha(!three && free && pc.y < yS && pc.y > yS - 1.6 && pc.x > x && pc.x < x + 6 ? 0.4 : 1) });
      }
    }
    // Floodlights: on the corners of the roof from outside, on their masts from in the ground.
    for (const p of this.placed.list) {
      if (p.key !== "floodlight" || !onScreen(p.x, p.y, 900)) continue;
      const roofY = ins ? 0 : H * S;
      things.push({ d: ins || three ? p.y : 45.02, draw: () => {}, spr: (dep) => image(p.id, "floodlight").setOrigin(0.5, 1).setPosition(Math.round(P.sx(p.x, p.y)), Math.round(P.sy(p.x, p.y)) - roofY).setDepth(dep) });
    }
    return {
      hides: (wl: { x: number; y: number; w: number; h: number }) => {
        if (three) return false;
        for (const b of this.blds) if (!cut.has(b.id) && inRect(wl.x, wl.y, b.rect, 0.7) && inRect(wl.x + wl.w, wl.y + wl.h, b.rect, 0.7)) return true;
        if (!ins) for (const b of blocks) if (inRect(wl.x, wl.y, b, 0.6) && inRect(wl.x + wl.w, wl.y + wl.h, b, 0.6)) return true;
        // The booths' pictures are their walls.
        for (const p of this.placed.list) if ((p.key === "ticketbooth" || p.key === "merchstall") && inRect(wl.x, wl.y, { x0: p.x - 5.3, x1: p.x + 5.3, y0: p.y - 1.8, y1: p.y + 0.2 }) && inRect(wl.x + wl.w, wl.y + wl.h, { x0: p.x - 5.3, x1: p.x + 5.3, y0: p.y - 1.8, y1: p.y + 0.2 })) return true;
        return false;
      },
      low: (wl: { x: number; y: number; w: number; h: number }) => {
        for (const b of this.blds) if (cut.has(b.id) && inRect(wl.x, wl.y, b.rect, 0.7) && inRect(wl.x + wl.w, wl.y + wl.h, b.rect, 0.7)) return b;
        return null;
      },
    };
  }
  blds: BuildingSpec[] = [];
  shellSeen = new Set<string>();
  shellBlocks: { x0: number; y0: number; x1: number; y1: number }[] = [];
  lastLayer: Phaser.GameObjects.Graphics | null = null;

  // ---------- Sprites ----------
  /** Which base sheet, recoloured how, for this person as they look right now. */
  spriteFor(a: Actor): { base: Base; rc: Recolour; h: number } {
    const out = this.spriteFor0(a);
    // (The film after a win: the two women who have taken their shirts off are drawn without them.)
    if (out.base === "woman" && this.afterparty.bare(a.id) && this.bank.hasRot("womanbare")) { out.base = "womanbare"; out.rc = { skin: out.rc.skin }; }
    // (And the England players in their own scene of it, whose shirts are off too.)
    if (out.base === "england" && this.afterparty.bare(a.id) && this.bank.hasRot("englandbare")) { out.base = "englandbare"; out.rc = {}; }
    // (A scorer with his shorts round his ankles (stadium/story.ts): his shorts painted as bare skin, in the sprite itself, so
    // no corner of them shows past the mosaic. Owner, 5 Dec: "You can still see he's wearing shorts at the side".)
    if ((out.base === "england" || out.base === "portugal") && shortsDown(a) !== null) out.rc = { ...out.rc, bare: 0xd99a7e };
    if (!this.bank.has(out.base) && out.base !== "womanbare" && out.base !== "englandbare") out.base = out.base === "police" ? "steward" : "fan";
    if (out.base === "steward" && a.npc?.job === "police" && !out.rc.vest) out.rc = { vest: 0x1c2a4a };
    // A stick-on moustache and a wig are painted into the frames themselves, so they sit on the head
    // whichever way he turns and however he moves.
    // Grozz himself is bald, whatever he's wearing.
    if (a.id === this.s.stadium!.pc && ["fan", "fanbare", "fandress", "fannaked", "england", "steward", "referee", "police"].includes(out.base)) out.rc = { ...out.rc, bald: 1 };
    // Blood on him is painted into his frames (sprites.ts, spatter): it is on his body, whichever way he turns.
    if ((a.effects.bloody ?? 0) > this.s.tick && !out.base.startsWith("horse")) out.rc = { ...out.rc, blood: 1 };
    if (!out.base.startsWith("horse") && out.base !== "mascot") {
      const head = a.worn.head ? this.s.items[a.worn.head]?.def : undefined, face = a.worn.face ? this.s.items[a.worn.face]?.def : undefined;
      if (face === "moustache") out.rc = { ...out.rc, tache: ITEM_DEFS.moustache.colour ?? 0x3a2a1a };
      // Somebody else's face (WP3): part of the sprite, in every direction and every frame. While it's going on
      // (maskOn) it isn't there yet, then sits high and crooked, then settles.
      if (face === "face") {
        const of = this.s.items[a.worn.face!].of ?? "x", k = a.id === this.s.stadium!.pc && this.maskAnim ? this.maskAnim.hold ?? performance.now() - this.maskAnim.t0 : 1e9;
        if (k > 520) out.rc = { ...out.rc, mask: SKIN[Math.abs(hash(of)) % SKIN.length], maskUp: k < 900 ? 4 : k < 1250 ? 2 : undefined };
      }
      if (head === "wig" || head === "long_wig") out.rc = { ...out.rc, wig: ITEM_DEFS[head].colour ?? 0x5a3a22, wigLong: head === "long_wig" ? 1 : undefined };
    }
    return out;
  }
  /** A censor mosaic: cols x rows blocks of skin tones, centred on (cx, cy), reshuffled each `seed`. */
  mosaic(g: { fillStyle: (c: number, a?: number) => any; fillRect: (x: number, y: number, w: number, h: number) => any }, cx: number, cy: number, q: number, cols: number, rows: number, seed: number) {
    const tones = [0xd99a7e, 0xc4876a, 0xe8b49a, 0xb07258, 0xf0c4aa, 0x9a5e48];
    const x0 = Math.round(cx - (cols * q) / 2), y0 = Math.round(cy - (rows * q) / 2);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) g.fillStyle(tones[Math.abs(hash(`${i}${j}${seed}`)) % tones.length], 1).fillRect(x0 + i * q, y0 + j * q, q, q);
  }
  /** Is this bit of headgear painted into his sprite (so the drawn-on version is skipped)? */
  baked(a: Actor, what: "tache" | "wig"): boolean {
    const b = this.spriteFor0(a).base;
    return this.bank.has(b) && !b.startsWith("horse") && b !== "mascot" && (what === "tache" ? a.worn.face && this.s.items[a.worn.face]?.def === "moustache" : a.worn.head && ["wig", "long_wig"].includes(this.s.items[a.worn.head]?.def)) === true;
  }
  spriteFor0(a: Actor): { base: Base; rc: Recolour; h: number } {
    const s = this.s, m = s.match!, isPc = a.id === s.stadium!.pc;
    const skin = SKIN[Math.abs(hash(a.id)) % SKIN.length];
    if (a.fb && !a.fb.controlled) {
      const team = m.teams[a.fb.team], gk = a.fb.role === "GK";
      if (a.fb.team === 0) return { base: "england", rc: gk ? { shirt: 0x2fbf71, trim: 0x10202a } : {}, h: 1.8 };
      if (team.short === "POR") return { base: "portugal", rc: gk ? { shirt: 0xf08a24 } : {}, h: 1.8 };
      if (team.short === "BRA") return { base: "portugal", rc: gk ? { shirt: 0x2a2a2a, legs: 0x2a2a2a } : { shirt: 0xf7d417, legs: 0x1a4fa0 }, h: 1.8 };
      return { base: "england", rc: { shirt: gk ? 0xf08a24 : team.colour, trim: team.colour2, legs: team.colour2 }, h: 1.8 };
    }
    if (a.off) return { base: "referee", rc: a.off.job === "referee" ? {} : { shirt: 0xd9e021 }, h: 1.8 };
    const job = a.npc?.job;
    // Somebody whose clothes have been taken off him (combat.ts, loot) is drawn without them: a steward out of
    // his vest is a man in a grey shirt, and whoever was in the lion is a man in his trousers.
    const stripped = !isPc && (a.effects.stripped ?? 0) > s.tick;
    if (job && ["turnstile", "doorguard", "gateguard", "pitchsteward", "patrol", "corridor", "chief", "warden", "cleanup"].includes(job) && !(stripped && !a.worn.outer)) return { base: "steward", rc: {}, h: 1.8 };
    if (job === "police" && a.npc?.mounted && this.bank.has("horse")) return { base: "horse", rc: {}, h: 2.6 };
    if (job === "police") return { base: "police", rc: {}, h: 1.85 };
    // The two managers on the touchline: a man in a suit (the body the plead sheet is drawn on). Stage 4.
    if (job === "manager" && this.bank.has("suit")) return { base: "suit", rc: { skin }, h: 1.75 };
    if (job === "armed") return { base: "steward", rc: { vest: 0x2a2d33, legs: 0x1a1a1a }, h: 1.85 };
    // Lenny the Lion, or whoever's in his costume now.
    if (((job === "mascot" && !stripped) || (a.worn.outer && s.items[a.worn.outer]?.def === "mascot_suit")) && this.bank.has("mascot")) return { base: "mascot", rc: {}, h: 1.95 };
    // Everyone else is built on the fat fan, in their own colours.
    const outer = a.worn.outer ? defOf(s.items[a.worn.outer]) : undefined;
    const inner = a.worn.inner ? defOf(s.items[a.worn.inner]) : undefined;
    const rc: Recolour = {};
    if (a.fb?.controlled) {
      const team = m.teams[a.fb.team];
      rc.shirt = team.colour; rc.trim = team.colour2; rc.legs = a.fb.team === 0 ? 0x1b2a6b : team.colour2;
    } else if (outer) {
      rc.shirt = outer.id === "hivis" ? 0xd9e021 : outer.colour; rc.trim = outer.colour2;
      if (outer.role === "police" || outer.role === "referee" || outer.role === "footballer") rc.legs = outer.role === "footballer" ? (outer.colour2 ?? 0x1b2a6b) : 0x15171a;
      if (outer.id === "chef_whites") rc.legs = 0x3a3a3a;
      if (outer.id === "dress") rc.legs = outer.colour;
    } else if (inner && inner.id !== "shirt_eng") { rc.shirt = inner.colour; rc.trim = inner.colour2; }
    // Starkers: the belly, and pink all the way down.
    // Starkers: his own naked sprite (a smooth doll's crotch, the telly's mosaic over it); the old
    // pink-trousered fallback only if that hasn't loaded.
    if (isPc && isNaked(a)) return this.bank.has("fannaked") ? { base: "fannaked", rc: {}, h: 1.75 } : { base: "fanbare", rc: { naked: 0xd99a7e }, h: 1.75 };
    // In the frock: a proper dress, hairy calves and trainers, not a pink tracksuit.
    if (isPc && outer?.id === "dress" && this.bank.has("fandress")) return { base: "fandress", rc: {}, h: 1.75 };
    // The hired help.
    if (a.name === "Bare-Knuckle Brendan" && this.bank.has("bigman")) return { base: "bigman", rc: { skin: SKIN[2] }, h: 1.95 };
    if (a.name === "Spliff Ricky" && this.bank.has("lad")) return { base: "lad", rc: { shirt: 0x2a2a2a, trim: 0xf4f4f4, legs: 0x2a2a2a, skin: SKIN[1] }, h: 1.75 };
    // Shopkeepers who look the part.
    const shop = a.npc?.shop;
    if (shop === "charity" && this.bank.has("woman")) return { base: "woman", rc: { shirt: 0xb07ab0, trim: 0x5a3a5a, skin: rc.skin }, h: 1.6 };
    if (shop === "surplus" && this.bank.has("bigman")) return { base: "bigman", rc: { skin: rc.skin }, h: 1.85 };
    if ((shop === "bookies" || shop === "pawn") && this.bank.has("suit")) return { base: "suit", rc: { skin: rc.skin }, h: 1.75 };
    if ((a.name === "Barmaid" || a.female) && a.npc?.job === "barman" && this.bank.has("woman")) return { base: "woman", rc: { shirt: 0x222222, trim: 0x222222, skin: rc.skin }, h: 1.6 };
    if (job === "barman" || job === "seller" || job === "cook") { rc.shirt = 0xf0ece2; rc.trim = 0x333333; rc.legs = 0x2a2a2a; }
    if (job === "driver") { rc.shirt = 0x2d5a8a; rc.trim = 0x1a3050; rc.legs = 0x2a3340; }
    if (job === "worker") { rc.shirt = 0xf08a24; rc.trim = 0x8a4a10; rc.legs = 0x2a3340; }
    if (job === "cleaner") { rc.shirt = 0x6a7a8a; rc.trim = 0x445566; rc.legs = 0x445566; }
    if (job === "fan") {
      const n = Math.abs(hash(a.id + "s"));
      if (a.npc!.team === 1) { const opp = m.teams[1]; rc.shirt = n % 3 ? opp.colour : opp.colour2; rc.trim = n % 3 ? opp.colour2 : opp.colour; }
      else if (n % 5 === 1) { rc.shirt = 0xc8102e; rc.trim = 0xf4f4f4; }
      else if (n % 5 === 2) { rc.shirt = 0x1b2a6b; rc.trim = 0xf4f4f4; }
    }
    if (job === "local") { const n = Math.abs(hash(a.id + "l")) % 4; rc.shirt = [0x3d4a5c, 0x7a2a2a, 0x2a5a3a, 0xf4f4f4][n]; }
    // (A job's Portuguese are in Portugal's colours, not a local's: one of them was in white, like him.)
    if (this.jobs && job === "local" && a.npc?.team === 1 && a.id.startsWith("job_")) { const opp = m.teams[1], n = Math.abs(hash(a.id + "s")); rc.shirt = n % 3 ? opp.colour : opp.colour2; rc.trim = n % 3 ? opp.colour2 : opp.colour; }
    if (!isPc) rc.skin = skin;
    // (A borrowed face is painted onto his own head, in its own colour: sprites.ts, Recolour.mask.)
    const big = isPc ? 1.75 : job === "fan" || job === "local" ? 1.62 + (Math.abs(hash(a.id)) % 4) * 0.05 : 1.7;
    // Women: the woman's body, in their own colours.
    if (a.female && !isPc && this.bank.has("woman")) return { base: "woman", rc: { shirt: rc.shirt, trim: rc.trim, skin: rc.skin }, h: 1.6 };
    // Shirt off: the belly.
    if (!outer && !a.worn.inner && !a.fb && (isPc || job === "fan" || (stripped && job === "mascot"))) { delete rc.shirt; delete rc.trim; return { base: "fanbare", rc, h: big }; }
    // (Staff out of their vest: the plain shirt that was under it.)
    if (stripped && !outer && job !== "fan") { rc.shirt = 0x8a8f96; rc.trim = 0x5a5f66; rc.legs = 0x23262b; }
    // (The story's man with the money: a fat lad in their shirt, not the minder's leather jacket over again. Critic, 10 Dec:
    // "he reads as the same man got up again".)
    if (a.id === "job_mark" && !outer) { const opp = m.teams[1]; return { base: "fan", rc: { ...rc, shirt: opp.colour, trim: opp.colour2 }, h: big }; }
    // Not everyone is the same fat bloke: lads, old boys and big lads too.
    if (!isPc && (job === "fan" || job === "local") && !outer) {
      const n = Math.abs(hash(a.id + "b")) % 17;
      // (The big man is the one who fights back: combat.ts scrapper. What he is drawn as is what he is.)
      let body: Base = scrapper(a) ? "bigman" : n < 8 ? "fan" : n < 12 ? "lad" : n < 14 ? "oldboy" : n < 16 ? "lad" : "suit";
      // (The story: nobody stood by him is him. One of the bomb's five was a fat bald man in a white shirt, and three
      // more of them stood shoulder to shoulder with him at the hatch: "you cannot tell Grozz from the men around
      // him". Critic, 10 Dec, round two. The fat bald body is his; a job's man or a man in white gets another.)
      if (this.jobs && body === "fan") {
        const c = rc.shirt, white = c === undefined || ((c >> 16) > 0xd0 && ((c >> 8) & 255) > 0xd0 && (c & 255) > 0xd0);
        if (white || a.id.startsWith("job_")) body = n % 2 ? "lad" : "oldboy";
      }
      if (body !== "fan" && this.bank.has(body)) return { base: body, rc: body === "lad" ? rc : { skin: rc.skin }, h: big };
    }
    return { base: "fan", rc, h: big };
  }

  placeSprite(a: Actor, st2: FigureStyle, shiver: number, moving: boolean, depth: number): void {
    const P = this.P, tick = this.s.tick;
    const { base, rc, h } = this.spriteFor(a);
    const key = this.bank.variant(base, rc);
    let sp = this.spritePool.get(a.id);
    if (!sp) { sp = this.add.sprite(0, 0, `${key}-rot`, 0); this.spritePool.set(a.id, sp); }
    // (Putting a face on, he does it facing us.)
    const di = this.maskAnim && a.id === this.s.stadium!.pc ? 0 : dirIndex(a.facing);
    // 1:1 in the standing view (the figures are drawn at about 32 px to the metre already).
    const scale = P.standing && P.S === PPM ? 1 : (h * P.KZ * P.S) / (FEET - HEAD) * (P.standing ? 1 : 0.7);
    // In one of the caught-or-killed moments he is drawn as the moment says (finale.ts).
    const pup = this.finale.puppets.get(a.id);
    const lift = pup?.lift ?? this.liftOf(a);
    const x = Math.round(P.sx(a.x + shiver, a.y)), y = Math.round(P.sy(a.x, a.y, lift));
    if (pup) { sp.setVisible(true).setDepth(lift > 0 ? 1e6 : depth).setScale(scale).setAlpha(1).setFlipX(false).setTintMode(Phaser.TintModes.MULTIPLY); this.finale.pose(sp, pup, key, base, x, y); return; }
    // On a bike: the bike under him, pointing his way.
    if (a.bike && this.stage) this.stage.vehicles.bikeAt(`ride-${a.id}`, a.x, a.y, a.facing, false);
    else if (a.bike && this.textures.exists("w-bike8")) {
      let bk = this.worldSprites.get(`bike-${a.id}`) as Phaser.GameObjects.Image | undefined;
      if (!bk) { bk = this.add.image(0, 0, "w-bike8", 0).setOrigin(0.5, 0.72); this.worldSprites.set(`bike-${a.id}`, bk); }
      this.worldSeen.add(`bike-${a.id}`);
      bk.setFrame(dirIndex(a.facing)).setPosition(Math.round(P.sx(a.x, a.y)), Math.round(P.sy(a.x, a.y))).setDepth(depth - 0.001).setVisible(true).setAlpha(1).setAngle(0).setScale(P.standing && P.S === PPM ? 1 : (P.S / PPM) * (P.standing ? 1 : 0.85));
    }
    // In the air, nothing in the world is in front of you (the crowd included).
    if (lift > 0) depth = 1e6;
    sp.setVisible(true).setDepth(depth).setScale(scale).setAlpha(st2.alpha ?? 1).setFlipX(false);
    // Head stamped flat: the headless body, in a pool of it.
    if (a.splat && this.splatShown(a)) {
      const own = this.bank.headless(key);
      if (own) {
        sp.setTexture(own, dirIndex(a.facing)).setAngle(0).setOrigin(0.5, feetOf(base) / cellOf(base)).setCrop().setPosition(x, y).setTint(0xc4a8a8).setTintMode(Phaser.TintModes.MULTIPLY);
        return;
      }
      const hk = `k-headless_${base === "woman" ? "woman" : base === "steward" || base === "police" ? "steward" : "fan"}-src`;
      if (this.textures.exists(hk)) {
        sp.setTexture(hk).setOrigin(0.5, 0.6).setPosition(Math.round(P.sx(a.x, a.y)), Math.round(P.sy(a.x, a.y))).setAngle(0).setCrop().clearTint().setScale(P.standing && P.S === PPM ? 1 : P.S / PPM).setFlipX(Math.cos(a.facing) < 0).setDepth(depth);
        return;
      }
    }
    if (a.chute) {
      // The canopy above, swaying.
      if (!this.canopy && this.textures.exists("k-canopy-src")) this.canopy = this.add.image(0, 0, "k-canopy-src").setOrigin(0.5, 1);
      this.canopy?.setVisible(true).setDepth(depth + 1).setPosition(x, Math.round(y - 2.1 * P.S)).setAngle(Math.sin(this.s.tick * 0.05) * 6);
    }
    const now = performance.now(), has = (sheet: string) => this.bank.sheetReady(key, sheet, a.id === this.s.stadium!.pc);
    // (His weapon's blow is fetched and painted while it is in his hand, so the first swing is already the weapon's.)
    if (a.id === this.s.stadium!.pc && a.hand && (base === "fan" || base === "fandress")) { const wb0 = GROZZ_WEAPON[this.s.items[a.hand]?.def ?? ""]; if (wb0) has(wb0.sheet); }
    if (a.chute || a.roof) {
      // Hanging in the harness (or standing on the roof edge): upright, facing where he's headed.
      sp.setTexture(`${key}-rot`, a.chute ? 0 : 4).setAngle(a.chute ? Math.sin(tick * 0.05) * 6 : 0).setOrigin(0.5, feetOf(base) / cellOf(base)).setCrop().setPosition(x, y).clearTint();
      return;
    }
    const flashing = now - (this.flashAt.get(a.id) ?? -1e9) < 70;
    // Anyone Grozz could hit next has his recoil and fall fetched before the blow, not on it. (The first man punched
    // out lay as a turned-over standing frame while his fall was still being fetched, then stood up and fell. 4 Dec.)
    if (!st2.down && !a.dead && this.pc && a.id !== this.pc.id && (this.hands?.fighting || this.primaryAt) && Math.abs(a.x - this.pc.x) + Math.abs(a.y - this.pc.y) < 9) { has("hit"); has("fall"); }
    // Thrown back by a blow: the recoil pose (or a tilt), white for an instant, then the fall.
    if (a.knock && !a.dead) {
      const k = (tick - a.knock.from) / Math.max(1, a.knock.until - a.knock.from), back = Math.sign(a.knock.vx) || 1;
      const faceBlow = dirIndex(Math.atan2(-a.knock.vy, -a.knock.vx));
      if (has("hit")) sp.setTexture(`${key}-hit`, faceBlow * this.frames(`${key}-hit`) + Math.min(this.frames(`${key}-hit`) - 1, Math.floor(k * this.frames(`${key}-hit`)))).setAngle(0);
      else sp.setTexture(`${key}-rot`, faceBlow).setAngle(back * (8 + k * 30));
      sp.setOrigin(0.5, feetOf(base) / cellOf(base)).setCrop().setPosition(x, y);
      if (flashing) sp.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL); else sp.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      this.knocked.add(a.id);
      return;
    }
    if (this.knocked.has(a.id)) {
      // The moment they hit the floor.
      this.knocked.delete(a.id);
      // (The fall from where the blow left him, not from standing: the first frames of the fall stood him up again
      // for a frame between the blow and the floor. Critic, 4 Dec.)
      if (a.downUntil > tick) { this.fellAt.set(a.id, now - 380 * 0.45); const v = this.pc ? Math.max(0, 1 - Math.hypot(a.x - this.pc.x, a.y - this.pc.y) / 30) : 0.5; if (v > 0) this.audio.play("bodyfall", 0.3 + v * 0.6, { minGap: 0.08 }); }
    }
    // Down with nothing having thrown him (a takedown, a choke, a faint): the fall plays from the first frame he is
    // drawn down, if he was last drawn standing. (He went from standing to flat in a frame. Critic, 4 Dec.)
    if (st2.down && this.upSeen.has(a.id)) { this.upSeen.delete(a.id); if (now - (this.fellAt.get(a.id) ?? -1e9) > 1000) this.fellAt.set(a.id, now); }
    else if (!st2.down && !a.dead) this.upSeen.add(a.id);
    const fell = now - (this.fellAt.get(a.id) ?? -1e9);
    if (st2.down && fell < 380 && has("fall") && !a.seated) {
      const n = this.frames(`${key}-fall`);
      sp.setTexture(`${key}-fall`, dirIndex(a.facing) * n + Math.min(n - 1, Math.floor((fell / 380) * n))).setAngle(0).setOrigin(0.5, feetOf(base) / cellOf(base)).setCrop().setPosition(x, y).clearTint();
      return;
    }
    if (st2.down && has("fall") && !a.seated) {
      // Lying where they fell: the last frame of the fall.
      const n = this.frames(`${key}-fall`);
      sp.setTexture(`${key}-fall`, dirIndex(a.facing) * n + n - 1).setAngle(0).setOrigin(0.5, feetOf(base) / cellOf(base)).setCrop().setPosition(x, y);
      // (A dead footballer keeps his kit's colour: dulled, the dead on the pitch from a seat read as pools, not men.
      // Critic, 3 Dec.)
      sp.setTint(a.dead && !a.fb ? 0xb89a9a : 0xffffff).setTintMode(Phaser.TintModes.MULTIPLY);
      return;
    }
    if (st2.down) {
      // Lying flat: the side-on frame, turned over.
      sp.setTexture(`${key}-rot`, 2).setOrigin(0.5, 0.5).setAngle(a.dead ? -90 : 90).setCrop();
      sp.setPosition(x, y - (FEET - HEAD) * scale * 0.12);
      sp.setTint(a.dead && !a.fb ? 0xc8b0b0 : 0xffffff).setTintMode(Phaser.TintModes.MULTIPLY);
      return;
    }
    sp.setAngle(0).setOrigin(0.5, feetOf(base) / cellOf(base)).clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    const dragged = a.dragging ? this.s.actors[a.dragging] : null, choke = this.choking.get(a.id) ?? 0;
    const re = this.react.get(a.id);
    if (re && now - re.at >= re.dur) this.react.delete(a.id);
    // Celebrating, in the air on springs, or in the crowd (prepView.ts).
    // (Or at something that isn't football, stadium/story.ts: a body, a hug, a dance, his shorts down, the couple. storyView.ts.)
    // (A manager on his knees, begging; two men off up the tunnel eating a burger each. Stage 4.)
    const plead = this.pleadAt.get(a.id), burger = this.burgerMen.get(a.id);
    if (plead !== undefined && Math.hypot(a.vx, a.vy) >= 0.3) this.pleadDown.delete(a.id);
    const pose: (Pose & { dy?: number }) | null = (a.fb?.pose ? storyPose(this.s, a, key, di, (k) => this.frames(k), has) : null)
      ?? (a.fb && (a.fb.leap || a.fb.partyKind || a.fb.orbitUntil) ? prepPose(this.s, a, key, di, (k) => this.frames(k), has) : null)
      ?? (plead !== undefined && now - plead < 9000 && Math.hypot(a.vx, a.vy) < 0.3 ? pleadPose(key, di, now - (this.pleadDown.get(a.id) ?? (this.pleadDown.set(a.id, now), now)), (k) => this.frames(k), has) : null)
      ?? (burger !== undefined && now - burger < 15000 && a.fb?.status === "playing" ? burgerWalk(key, di, (k) => this.frames(k), has, hash(a.id) % 997) : null);
    // A kiss or a hug: face to face across the screen, whatever way round the camera has them, and close enough to
    // touch. (Critic, Stage 4: from the side stand they read as one man behind the other, both facing the same way.)
    let pdx = 0;
    const fp = a.fb?.pose, mate = pose && fp && (fp.kind === "kiss" || fp.kind === "hug") && fp.with ? this.s.actors[fp.with] : undefined;
    if (pose && mate && pose.tex.endsWith(`-${fp!.kind}`)) {
      const n = this.frames(pose.tex), me = P.sx(a.x, a.y), it = P.sx(mate.x, mate.y), left = me < it || (me === it && a.id < mate.id);
      pose.frame = (left ? 2 : 6) * n + (pose.frame % n);
      pdx = (me + it) / 2 - me + (left ? -1 : 1) * (fp!.kind === "kiss" ? 0.26 : 0.2) * P.S;
    }
    if (pose) { sp.setTexture(pose.tex, pose.frame); if (pose.angle) sp.setAngle(pose.angle); }
    else if (re && now - re.at < re.dur && has(re.sheet) && !a.seated && a.downUntil <= tick && !a.heldBy) {
      // A reaction (the double-take, the point, the shrug) plays through once, facing what caused it.
      const n = this.frames(`${key}-${re.sheet}`), t = now - re.at, h = re.hold;
      // (A blow: up to the frame it lands on, held there, then the rest.)
      const c = Math.min(n - 2, Math.round(n * (LANDS[re.sheet] ?? 0.68))), f = !h ? Math.floor((t / re.dur) * n)
        : t < h.from ? Math.floor((t / h.from) * c) : t < h.from + h.ms ? c : c + 1 + Math.floor(((t - h.from - h.ms) / Math.max(1, re.dur - h.from - h.ms)) * (n - c - 1));
      const d = re.face ? dirIndex(Math.atan2(re.face.y - a.y, re.face.x - a.x)) : di;
      sp.setTexture(`${key}-${re.sheet}`, d * n + Math.max(0, Math.min(n - 1, f)));
    } else if (choke > performance.now() && has("choke")) {
      // The takedown: an arm round the neck from behind until he goes limp.
      const n = this.frames(`${key}-choke`), left = (choke - performance.now()) / 750;
      sp.setTexture(`${key}-choke`, di * n + Math.min(n - 1, Math.floor((1 - left) * n)));
    } else if (dragged && has("drag")) {
      // Hauling a body: bent over it, walking backwards.
      // Loop the bent-over half of the cycle; the first half is him straightening up.
      const n = this.frames(`${key}-drag`), h0 = Math.floor(n / 2), f = h0 + (moving ? Math.floor((tick + Math.abs(hash(a.id)) % 50) * 0.12) % (n - h0) : 0);
      sp.setTexture(`${key}-drag`, dirIndex(Math.atan2(dragged.y - a.y, dragged.x - a.x)) * n + f);
    } else if ((a.fb?.ill ?? 0) > tick && has("sick")) {
      // Ill where he stands (vatView.ts): down on his knees, bringing it up, and back on his feet.
      const n = this.frames(`${key}-sick`); sp.setTexture(`${key}-sick`, vatPose(this, a, tick, di, n));
    } else if (a.fb?.intent === "eat" || (a.fb?.full ?? 0) > tick) {
      // At the chocolate ball: down on his hands and knees with his face in it (the eat sheet: the drop, then the last
      // four frames over and over); three of them bring it back up (the sick sheet); then up the way he went down.
      const e = ballsEater(this, a, tick);
      const toBall = this.s.match?.second ? dirIndex(Math.atan2(this.s.match.second.y - a.y, this.s.match.second.x - a.x)) : di;
      if (e && e.sick !== null && has("sick")) { const n = this.frames(`${key}-sick`); sp.setTexture(`${key}-sick`, toBall * n + Math.min(n - 1, Math.min(4, n - 1) + Math.floor(e.sick / 0.16))); } // (he is on his hands and knees already: from that frame on)
      else if (e && has("eat")) {
        const n = this.frames(`${key}-eat`), loop = Math.min(4, n - 1), drop = n - loop;
        const f = e.up < drop * 5 ? Math.max(0, Math.floor(e.up / 5)) : e.down < drop * 5 ? Math.floor(e.down / 5) : drop + [0, 1, 2, 3, 2, 1][Math.floor((e.down + Math.abs(hash(a.id)) % 40) / 7) % 6] % loop;
        sp.setTexture(`${key}-eat`, EAT_ROW[toBall] * n + Math.min(n - 1, f));
      } else { const c = Math.cos(a.facing); sp.setTexture(`${key}-rot`, di).setAngle(58 * c).setScale(scale, scale * (0.74 + 0.26 * Math.abs(c))); } // (no sheet yet: bent to it)
    } else if (a.id === this.s.stadium!.pc && (this.sheetKind === "loot" || (a.effects.carving ?? 0) > tick) && has("search")) {
      const n = this.frames(`${key}-search`);
      const h0 = Math.floor(n / 2);
      sp.setTexture(`${key}-search`, di * n + h0 + Math.floor(tick * 0.1) % (n - h0));
    } else if (moving && !a.seated && has("run") && Math.hypot(a.vx, a.vy) > 4.8) {
      const n = this.frames(`${key}-run`);
      sp.setTexture(`${key}-run`, di * n + Math.floor((tick + Math.abs(hash(a.id)) % 50) * 0.22) % n);
    } else if (moving && !a.seated) {
      // The walk cycle, paced to how fast they're going.
      const rate = Math.min(1.6, Math.hypot(a.vx, a.vy) / 2.2) * (base === "fan" || base === "fanbare" || base === "fandress" || base === "fannaked" || base === "bigman" ? 0.13 : 0.18);
      const f = Math.floor((tick + Math.abs(hash(a.id)) % 50) * rate) % 8;
      // (No walking sheet yet, or no room for one: the standing figure.)
      if (has("walk")) sp.setTexture(`${key}-walk`, di * 8 + f);
      else sp.setTexture(`${key}-rot`, di);
    } else if (!a.seated) {
      // Standing about: whatever they're up to (drinking, smoking, chatting, cheering), else breathing.
      const n0 = a.npc, off = Math.abs(hash(a.id)) % 997, sec = ["turnstile", "doorguard", "gateguard", "pitchsteward", "patrol", "corridor", "chief", "warden", "police"].includes(n0?.job ?? "");
      let act: string | null = n0?.gawk && n0.gawk.until > tick ? null : n0?.act ?? null;
      if (sec && Math.floor((tick + off * 7) / 480) % 4 === 0) act = "radio";
      const sheet = act && act !== "idle" && has(act) ? act : has("idle") ? "idle" : null;
      if (sheet) {
        const n = this.frames(`${key}-${sheet}`);
        let f: number;
        if (sheet === "drink" || sheet === "smoke" || sheet === "radio") { const period = n * 7 + 150 + (off % 120); f = Math.min(n - 1, Math.floor(((tick + off) % period) / 7)); }
        else f = Math.floor((tick + off) * (sheet === "idle" ? 0.09 : sheet === "cheer" ? 0.16 : 0.12)) % n;
        sp.setTexture(`${key}-${sheet}`, di * n + f);
        // Drinkers drop their empties.
        if (sheet === "drink" && f === n - 1 && (tick + off) % 2400 === 0) this.decalG.fillStyle(0xe8e8e0, 0.9).fillRect(Math.round(x + 10), Math.round(y - 2), 4, 5);
      } else sp.setTexture(`${key}-rot`, di);
    } else sp.setTexture(`${key}-rot`, Math.sin(a.facing) < 0 ? 4 : 0);
    // Throwing a punch: the punch frames (or a lunge) for a fifth of a second.
    const lg = this.lunge.get(a.id), wb = lg?.wb ?? null, la = lg ? (now - lg.at) / (wb ? wb.ms : PUNCH_MS) : 1;
    let lx = 0, ly = 0;
    // The double-take starts with a little jump, cartoon-style: the body says "eh?!" before the head turns.
    if (re && re.sheet === "notice" && now - re.at < re.dur * 0.35 && !a.seated) ly -= Math.round(Math.sin(((now - re.at) / (re.dur * 0.35)) * Math.PI) * 6);
    if (lg && la < 1 && !a.seated) {
      // (A weapon: he rocks back as it goes up, and his whole weight goes in as it lands.)
      const d = this.P.dir(lg.dx, lg.dy), push = wb ? (la < wb.land ? -Math.sin((la / wb.land) * Math.PI) * 3 : Math.sin(Math.min(1, (la - wb.land) / (1 - wb.land) + 0.5) * Math.PI) * 11) : Math.sin(Math.min(1, la * 1.6) * Math.PI) * 7;
      lx = Math.round(d.x * push); ly = Math.round(d.y * push);
      if (wb && has(wb.sheet)) { const n = this.frames(`${key}-${wb.sheet}`); sp.setTexture(`${key}-${wb.sheet}`, dirIndex(Math.atan2(lg.dy, lg.dx)) * n + Math.min(n - 1, Math.floor(la * n))); }
      else if (has("punch")) { const n = this.frames(`${key}-punch`); sp.setTexture(`${key}-punch`, dirIndex(Math.atan2(lg.dy, lg.dx)) * n + Math.min(n - 1, Math.floor(la * n))); }
      else sp.setTexture(`${key}-rot`, dirIndex(Math.atan2(lg.dy, lg.dx)));
    } else if (lg) this.lunge.delete(a.id);
    if (flashing) sp.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else if (this.recedes(a)) sp.setTint(a.seated ? 0x9ea3ad : 0xb4b8c0);
    if (a.seated) {
      // Only the top half shows over the seat in front.
      sp.setCrop(0, 0, CELL, 52);
      sp.setPosition(x, y + (FEET - 52) * scale * 0.8);
    } else if (pose?.crop) { sp.setCrop(0, 0, CELL, pose.crop); sp.setPosition(x, y + (FEET - pose.crop) * scale * 0.8); } // (a knee slide: on his knees)
    else { sp.setCrop(); sp.setPosition(x + lx + pdx, y + ly + (pose?.dy ?? 0) * scale); }
    if (!a.seated && this.relevant.has(a.id)) this.rim(a.id, sp, depth);
  }
  /** Background crowd (the report: lower-detail silhouettes, compressed palette): an ordinary fan who's no
   *  part of anything right now is drawn a touch darker and cooler, so the people who matter (Grozz, staff,
   *  players, anyone near you, anyone up to something) carry the contrast. */
  recedes(a: Actor): boolean {
    if (!this.quiet || this.instinct || !a.npc || a.fb || a.off || a.dead || a.id === this.s.stadium!.pc) return false;
    const n = a.npc, tick = this.s.tick;
    if ((n.job !== "fan" && n.job !== "local") || n.shop || n.mode !== "routine") return false;
    if ((n.whyUntil ?? 0) > tick || (n.bubble && n.bubble.until > tick) || a.downUntil > tick || a.hand && this.s.items[a.hand]?.def !== "pint") return false;
    const pc = this.pc;
    return !pc || Math.hypot(a.x - pc.x, a.y - pc.y) > 6;
  }
  /** New UI when there's a reason for it (the report's first five minutes: "Phone and Bag become available
   *  because the player now has a reason to use them"). The Bag appears once you're carrying something you
   *  picked up; the Phone once it rings or someone gives you a number; both after four minutes regardless.
   *  Anyone who's played before (they know a rule) gets everything from the start. */
  bag0 = -1;
  uiShown = { bag: false, phone: false };
  progressiveUI(): void {
    const pc = this.pc;
    if (!pc) return;
    const held = [pc.hand, ...pc.pockets].filter(Boolean).length;
    if (this.bag0 < 0) this.bag0 = held;
    const veteran = this.rules.size > 0 && !this.pt, late = this.s.tick > 60 * 240 || !!this.s.match && this.s.match.phase !== "pre";
    const show = (id: "bag" | "phone", on: boolean) => {
      const el = $(id === "bag" ? "bagBtn" : "phoneBtn");
      if (on && !this.uiShown[id]) { this.uiShown[id] = true; el.hidden = false; if (!veteran && this.s.tick > 120) { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); } }
      else if (!on && !this.uiShown[id]) el.hidden = true;
    };
    show("bag", veteran || late || held > this.bag0 || this.sheetKind === "bag");
    show("phone", veteran || late || !!this.callOn || Object.keys(this.incoming).length > 0 || knows(this.w, "dealer") || knows(this.w, "boxer") || this.s.stadium!.flags.plan === 2);
  }
  /** The match as director: one job at a time, read off the score and the clock (director.ts). When it
   *  changes it's said once on a strap, it heads the notes, and whoever it names gets the warm rim. */
  job: Job | null = null;
  jobAt = 0;
  directJob(): void {
    const job = matchJob(this.w), now = performance.now();
    // (Sat watching, a goal belongs to the picture and the commentators for a few seconds: the job waits.)
    if (this.boothHolds()) return;
    // (Nor while a second ball's on: "Their number 10 is running the game" over Portugal stood round the other ball. Critic, 5 Dec.)
    if (this.s.match?.second) return;
    const changed = (job?.id ?? "") !== (this.job?.id ?? "");
    this.job = job;
    if (!job || !changed) return;
    if (job.urgent && this.speed > 1 && !this.s.stadium!.custody) this.dropSpeed(3500); // (long enough to read its strap; then his speed again)
    if (now - this.jobAt < 25000 && !job.urgent) return;
    if (!$("chainStrap").hidden) return;
    this.jobAt = now;
    const el = $("chainStrap");
    el.innerHTML = `<b>THE JOB</b><span><i>${esc(job.text)}</i></span>`;
    el.hidden = false; el.classList.remove("in"); void el.offsetWidth; el.classList.add("in");
    this.audio.blip("note");
    clearTimeout(this.chainTimer); this.chainTimer = window.setTimeout(() => { el.hidden = true; }, 6000);
  }
  /** On the gear: the screen too bright and pulsing with a racing heart; grey on the comedown; and as it
   *  wears off, a button for another line while there's any left. */
  heartAt = 0;
  cokeFx(): void {
    const pc = this.pc, tick = this.s.tick;
    if (!pc) return;
    const left = (pc.effects.wired ?? 0) - tick, on = left > 0, down = !on && (pc.effects.comedown ?? 0) > tick;
    document.body.classList.toggle("coked", on);
    document.body.classList.toggle("comedown", down);
    if (on && performance.now() - this.heartAt > 3800) { this.heartAt = performance.now(); this.audio.play("heartbeat", left < 60 * 15 ? 0.75 : 0.45); }
    const gear = [pc.hand, ...pc.pockets].map((id) => (id ? this.s.items[id] : undefined)).find((i) => i?.def === "powder" && (i.uses ?? 4) > 0);
    const btn = $("lineBtn");
    const want = !!gear && ((on && left < 60 * 15) || down) && !pc.heldBy && !this.callOn && !this.sheetKind;
    if (want && btn.hidden) { btn.querySelector("i")!.textContent = String(gear!.uses ?? 4); }
    btn.hidden = !want;
  }
  custodyTimer = 0;
  /** The observer's strip (playtest only): one tap per laugh, and what caused it. */
  ptBar(): void {
    if (!this.pt || document.getElementById("ptBar")) return;
    const bar = document.createElement("div");
    bar.id = "ptBar";
    bar.innerHTML = `<button data-l="open" title="They laughed">😂</button><span hidden><button data-l="line">A line</button><button data-l="animation">Animation</button><button data-l="plan">Their plan</button><button data-l="accident">Accident</button></span>`;
    document.body.appendChild(bar);
    const opts = bar.querySelector("span") as HTMLElement;
    bar.addEventListener("pointerdown", (ev) => {
      ev.stopPropagation(); ev.preventDefault();
      const b = (ev.target as HTMLElement).closest("button") as HTMLElement | null, k = b?.dataset.l;
      if (!k) return;
      if (k === "open") { opts.hidden = !opts.hidden; return; }
      this.pt!.laugh(k); opts.hidden = true;
      const n = document.createElement("i"); n.textContent = "+1"; bar.appendChild(n); setTimeout(() => n.remove(), 700);
    });
  }
  ptReport(): void {
    if (!this.pt) return;
    const all = this.pt.save(), prev = this.speed;
    this.setSpeed(0);
    const box = document.createElement("div");
    box.id = "ptReport";
    box.innerHTML = `<div><h3>Playtest report</h3><textarea placeholder="Notes on this tester (what they said, where they got stuck)">${this.pt.s.notes}</textarea><pre></pre>
      <p><button data-a="copy" class="primary">Copy all</button><button data-a="next">Next tester (fresh start)</button><button data-a="clear">Clear all</button><button data-a="close">Back to the game</button></p></div>`;
    document.body.appendChild(box);
    const pre = box.querySelector("pre")!, ta = box.querySelector("textarea")!;
    const render = () => { pre.textContent = PlayTest.text(PlayTest.all()); };
    render();
    ta.addEventListener("input", () => { this.pt!.s.notes = ta.value; this.pt!.save(); render(); });
    box.addEventListener("click", (ev) => {
      const a = ((ev.target as HTMLElement).closest("button") as HTMLElement | null)?.dataset.a;
      if (a === "copy") { const t = pre.textContent ?? ""; navigator.clipboard?.writeText(t).then(() => this.hint("Copied."), () => { const r = document.createRange(); r.selectNodeContents(pre); getSelection()?.removeAllRanges(); getSelection()?.addRange(r); }); }
      if (a === "clear") { PlayTest.clear(); render(); }
      if (a === "next") { this.pt!.save(); location.reload(); }
      if (a === "close") { box.remove(); this.setSpeed(prev || 1); }
    });
  }
  /** The report's third tier, "currently relevant": a soft warm rim that breathes, on what matters right
   *  now and nothing else. The loose keg before you've learned what it does; whatever and whoever the
   *  thing in your hand is for; and the people you haven't had an idea about yet, once you're near. */
  relevant = new Set<string>();
  beatRel: { ids: string[]; until: number } | null = null;
  rimPool = new Map<string, Phaser.GameObjects.Image>();
  rimSeen = new Set<string>();
  relevantNow(): void {
    const s = this.s, pc = this.pc, R = this.relevant;
    if (!pc || (s.tick % 10 !== 0 && R.size)) return;
    R.clear();
    if (this.instinct) return;
    // What your hand is for: the people and things among its targets.
    for (const t of this.itemTgts) {
      for (const a of Object.values(s.actors)) if (a.npc && !a.dead && Math.hypot(a.x - t.x, a.y - t.y) < 0.5) R.add(a.id);
      for (const i of Object.values(s.items)) if (i.loc.k === "ground" && Math.hypot(i.loc.x - t.x, i.loc.y - t.y) < 0.5) R.add(`item-${i.id}`);
    }
    // Their star's boots, sat by the coach, until you've clocked them.
    if (!this.curios.has("bootbag")) for (const i of Object.values(s.items)) if (i.def === "boot_bag" && i.loc.k === "ground" && Math.hypot(i.loc.x - pc.x, i.loc.y - pc.y) < 14) R.add(`item-${i.id}`);
    // Whatever the mischief director has just set going near you.
    // (What the director starts gets no glow: it's the world going about its business, not a hint.)
    // The match's job of the moment: whoever it names (their star, their keeper, the ref).
    if (this.job?.target) R.add(this.job.target);
    // People worth a thought, until you've had it (Lenny, Del), when you're within a stone's throw.
    for (const c of CURIOS) {
      if (this.curios.has(c.id) || (c.id !== "lenny" && c.id !== "del")) continue;
      const p = c.at(this.w) as { id?: string; x: number; y: number } | null | undefined;
      if (p?.id && Math.hypot(p.x - pc.x, p.y - pc.y) < 14) R.add(p.id);
    }
  }
  // ---- The beer line, the sick, and the one cutscene (a line broken is worth a look; everything else just happens). ----
  beerG?: Phaser.GameObjects.Graphics;
  spews: { x: number; y: number; t0: number; big?: boolean }[] = [];
  /** Projectile vomit in the air: from (x, y), along dir, for a second and a bit. */
  jets: { x: number; y: number; dir: number; t0: number }[] = [];
  /** (`long`: a payoff that needs its time on screen, the special ball going off: up to four seconds.) */
  sceneQ: { ms: number; focus: { x: number; y: number }; caption: string; zoomAdd?: number; go?: () => void; long?: boolean }[] = [];
  sceneOn = false;
  /** A short run of camera beats with captions. Tap to skip. Never while you're being chased. */
  playScene(steps: StadiumScene["sceneQ"], whole = false): void {
    if (this.sceneOn || this.pursuers.length || this.cine || this.callOn) return; // (nor behind a ringing phone)
    // (Asked for whole: every beat, in order, wherever it is. The pipes' payoff is the only one.)
    if (whole) { this.sceneQ = steps.slice(); this.sceneOn = true; document.body.classList.add("scene"); this.nextBeat(); return; }
    // Short (owner, 3 Dec: "there should be some cause and effect, but the cutscene is too long and distracting"):
    // nothing that's already on screen, and of the rest only the last look (the effect), a couple of seconds.
    const far = steps.filter((b) => this.distTo(b.focus.x, b.focus.y) > 9);
    if (!far.length) { for (const b of steps) b.go?.(); return; }
    for (const b of steps) if (b !== far[far.length - 1]) b.go?.();
    const last = far[far.length - 1];
    this.sceneQ = [{ ...last, ms: Math.min(last.ms, last.long ? 4000 : StadiumScene.CUT_MAX) }]; this.sceneOn = true; document.body.classList.add("scene"); this.nextBeat();
  }
  static CUT_MAX = 2600;
  /** What he's done to the match, shown as it happens (owner, 3 Dec: "events that you have triggered need to be shown
   *  on screen, even if it means pausing your control ... players attacking each other; stabbing each other"): a
   *  look at it, out of the play itself, when it's somewhere he can't see. A stabbing every time; a man on the KILL
   *  talk flattening somebody, or a man heaving where he stands, now and then (not every one: that's the whole match). */
  causeAt = 0;
  causeCam(e: any): void {
    const s = this.s, m = s.match, st = s.stadium!;
    if (!m || !/^fb_(stabbed|clattered|heave|assault|headstamp)$/.test(e.type)) return;
    if (e.type === "fb_headstamp" && e.n !== 0) return;
    if (document.body.classList.contains("refmode") || document.body.classList.contains("fbmode")) return;
    if (m.phase !== "live" && m.phase !== "restart") return;
    const nm = (id: string) => id === m.officials.referee ? "THE REFEREE" : (s.actors[id]?.name ?? "").split(" ").filter((x) => !/^(jr|jnr|sr|snr)\.?$/i.test(x)).pop()?.toUpperCase() ?? "";
    const killers = new Set((st.mstates ?? []).filter((x) => x.id === "talk" && x.kind === "kill").flatMap((x) => x.who));
    let x = e.x as number, y = e.y as number, cap = "";
    if (e.type === "fb_assault") {
      // A punch, a boot, the head: shown now and then (the cut-away's 40-second rule); a blade is fb_stabbed.
      if (e.fatal) return;
      const VERB: Record<string, string> = { punch: "PUNCHES", kick: "BOOTS", headbutt: "NUTS", glass: e.item === "pint_glass" ? "GLASSES" : "BOTTLES", club: `TAKES A ${(e.item ?? "HAMMER").replace("_", " ").toUpperCase()} TO`, swing: `TAKES A ${(e.item ?? "CHAIR").replace("_", " ").toUpperCase()} TO` };
      cap = e.official ? `${nm(e.by)} ${VERB[e.kind] ?? "HITS"} THE ${e.on === m.officials.referee ? "REFEREE" : "LINESMAN"}` : `${nm(e.by)} ${VERB[e.kind] ?? "HITS"} ${nm(e.on)}`;
    } else if (e.type === "fb_stabbed") cap = e.official ? `${nm(e.by)} ${e.how === "skull" ? "CAVES IN THE HEAD OF" : e.how === "impale" ? "RUNS THROUGH" : "STABS"} THE ${e.on === m.officials.referee ? "REFEREE" : "LINESMAN"}` : e.how === "throat" ? `${nm(e.by)} CUTS ${nm(e.on)}'S THROAT` : e.how === "gut" ? `${nm(e.by)} GUTS ${nm(e.on)}` : e.how === "behead" ? `${nm(e.by)} CUTS ${nm(e.on)}'S HEAD OFF` : e.how === "skull" ? `${nm(e.by)} CAVES ${nm(e.on)}'S HEAD IN` : e.how === "impale" ? `${nm(e.by)} RUNS ${nm(e.on)} THROUGH WITH THE CORNER FLAG` : `${nm(e.by)} STABS ${nm(e.on)}`;
    else if (e.type === "fb_headstamp") { const v = s.actors[e.on]; if (v) { x = v.x; y = v.y; } cap = `${nm(e.by)} STAMPS ON ${nm(e.on)}'S HEAD`; }
    else if (e.type === "fb_clattered") {
      const v = s.actors[e.on];
      if (!e.offBall || !killers.has(e.by) || !v) return;
      x = v.x; y = v.y; cap = `OUT FOR BLOOD: ${nm(e.by)} FLATTENS ${nm(e.on)}`;
    } else cap = `${nm(e.id)} BRINGS IT UP`;
    const now = performance.now(), stab = e.type === "fb_stabbed" || e.type === "fb_headstamp" || (e.type === "fb_assault" && !!e.referee);
    if (e.type === "fb_stabbed" && (!e.how || e.how === "stab")) { const v = s.actors[e.on], a = s.actors[e.by]; if (v && a) { const dx = v.x - a.x, dy = v.y - a.y, d = Math.hypot(dx, dy) || 1; setTimeout(() => { this.spray(v.x, v.y, 1.1, dx / d, dy / d, 34, 1.6); this.audio.play("stab" as Clip, 0.9); this.audio.play("gasp" as Clip, 0.7); }, StadiumScene.STAB_STAND); } }
    // (Sat watching, the broadcast camera's already on it: present.ts ranks it with the big payoffs.)
    if ((!stab && now - this.causeAt < 40000) || this.distTo(x, y) < 9 || this.pc?.seated) return;
    this.causeAt = now;
    if (this.speed > 1) this.setSpeed(1);
    // (He stays to carry on at the body: the caption says so; the cut stays short, owner 3 Dec.)
    if (e.type === "fb_stabbed" && e.stays) cap += ", AND KEEPS GOING";
    this.playScene([{ ms: stab ? 3800 : 2600, focus: { x, y }, caption: cap, zoomAdd: 1, long: stab }]);
  }
  nextBeat(): void {
    const b = this.sceneQ.shift();
    if (!b) { this.sceneOn = false; this.cine = null; document.body.classList.remove("cine", "scene"); this.roomSnap = true; this.markCutEnd(); return; }
    b.go?.();
    this.roomSnap = true;
    this.startCine(b.ms, { focus: b.focus, zoomAdd: b.zoomAdd ?? 0, caption: b.caption });
  }
  skipScene(): void { this.sceneQ = []; if (this.cine) this.cine.until = 0; }
  machineEvent(e: any): void {
    const a = this.audio, pc = this.pc, now = performance.now(), s = this.s;
    switch (e.type) {
      case "hose": {
        const h = hoseAt(), kx = VENUE.id === "sf" ? 31 : -31;
        this.rules.add("hose");
        // The first time with the vat scheme on, its own look at the kegs comes when the muck gets there: not two.
        const vc = this.s.stadium!.schemes?.vat?.vars.hoseCut;
        if (vc !== undefined && Math.abs(this.s.tick - vc) < 30) { a.play("sewer_gush", 1); this.pcLine = { text: "Heh heh heh.", until: performance.now() + 1800 }; break; }
        this.playScene([
          { ms: 1900, focus: h, caption: "", zoomAdd: 0, go: () => { a.play("sewer_gush", 1); this.pcLine = { text: "Heh heh heh.", until: performance.now() + 1800 }; } },
          { ms: 2100, focus: { x: kx, y: 68.9 }, caption: "KEGS FOR THE GROUND", zoomAdd: 0, go: () => this.cameras.main.shake(260, 0.003) },
        ]);
        break;
      }
      case "lorry_no": this.pcLine = { text: "Not while he's stood there.", until: now + 2400 }; a.play("nope", 0.7); break;
      case "hose_no": this.pcLine = { text: "Not while he's stood there.", until: now + 2400 }; a.play("nope", 0.7); break;
      case "kegs_foul": if (pc && Math.hypot(pc.x - e.x, pc.y - e.y) < 20) a.play("keg_slip", 0.4, { rate: 0.7 }); break;
      // (The first pint, the owner's own words: "mmm, lovely piss and shit". The others for a second.)
      case "sewage_relish": this.bark("sewage", 1, true, !this.sewageSaid); this.sewageSaid = true; break;
      case "spew": {
        // His own, after the vat: a jet out of him, a good three metres, landing as the pool (owner, 4 Dec: "projectile
        // vomiting"). The pool comes where it lands, as the jet gets there.
        if (e.jet) { this.jets.push({ x: e.fx, y: e.fy, dir: e.dir, t0: now }); this.cameras.main.shake(260, 0.004); const who0 = s.actors[e.who]; if (who0) this.react.set(who0.id, { sheet: "hit", at: now, dur: 1100 }); setTimeout(() => { this.spews.push({ x: e.x, y: e.y, t0: performance.now(), big: true }); this.spews.push({ x: (e.x + e.fx) / 2, y: (e.y + e.fy) / 2, t0: performance.now() }); }, 380); }
        else this.spews.push({ x: e.x, y: e.y, t0: now });
        if (this.spews.length > 40) this.spews.shift();
        const d = pc ? Math.hypot(pc.x - e.x, pc.y - e.y) : 99;
        if (d < 30 && !e.wee) a.play("spew", Math.max(0.25, 1 - d / 34));
        const who = s.actors[e.who];
        if (who && !this.react.has(who.id)) this.react.set(who.id, { sheet: "notice", at: now, dur: 900 });
        // The first one is the payoff for something done ages ago: if it's out of sight, a look at it.
        if (e.first && d > 12) this.playScene([{ ms: 2600, focus: { x: e.x, y: e.y }, caption: "MEANWHILE, INSIDE THE GROUND", zoomAdd: 0, go: () => a.play("spew", 1) }]);
        break;
      }
      case "stretchered": if (e.who === s.stadium!.pc && e.until) {
        // Out cold: the clock runs on without you, then you come round in the medical room.
        const el = $("custody"); el.className = "strip"; el.innerHTML = `<b>OUT COLD</b><span class="cd"></span>`; el.hidden = false;
        this.closeRing(); this.closeSheet(); this.setSpeed(6);
      } break;
      case "recovered": if (e.who === s.stadium!.pc) { $("custody").hidden = true; this.setSpeed(1); this.roomSnap = true; this.pcLine = { text: pick2(["...Where am I? What's the score?", "Me head. Who hit me?"]), until: now + 3000 }; this.hint("The medical room. You've been out a while, and nobody's looking for you now."); } break;
      case "loo_sign": this.audio.play("tap", 0.6); this.pcLine = { text: e.shut ? "Out of order. Heh." : "Back in business.", until: now + 2000 }; break;
      case "custody_dispute": setTimeout(() => { this.pcLine = { text: "Oi. That's MINE.", until: performance.now() + 2600 }; }, 1200); break;
      case "ordered": this.pcLine = { text: pick2(["That's right. Off you go.", "Works every time."]), until: now + 2200 }; break;
      case "queued": this.pcLine = { text: pick2(["Just stand here. Look like you mean it.", "Queue for owt, this lot."]), until: now + 2600 }; break;
      case "took_back": if (e.from === s.stadium!.pc) a.play("nope", 0.6); break;
    }
  }
  drawBeer(): void {
    if (!this.beerG) this.beerG = this.stage ? (this.stage.paint({ mode: "flat", order: 3.3 }) as unknown as Phaser.GameObjects.Graphics) : this.add.graphics().setDepth(0.62);
    const g = this.beerG.clear(), P = this.P, now = performance.now(), px = DPR / this.cameras.main.zoom, pc = this.pc;
    const p3 = this.stage ? (g as unknown as Paint3D) : null;
    // What's been brought back up, where it landed.
    this.spews = this.spews.filter((q) => now - q.t0 < 50000);
    for (const q of this.spews) {
      const k = Math.min(1, (now - q.t0) / 500) * (q.big ? 2.1 : 1), f = 1 - Math.max(0, (now - q.t0 - 38000) / 12000), x = P.sx(q.x, q.y), y = P.sy(q.x, q.y);
      // (The jet's: a good splash of it, with what splashed out round the edge. Critic, 4 Dec: the landing was a small puddle.)
      if (q.big) for (let i = 0; i < 9; i++) { const a = i * 0.7 + q.x, rr = P.S * (0.55 + (i % 3) * 0.22) * k * 0.62; g.fillStyle(i % 2 ? 0x8a7a2a : 0x5a4a16, 0.75 * f).fillCircle(x + Math.cos(a) * rr * 1.25, y + Math.sin(a) * rr * 0.5, P.S * (0.05 + (i % 3) * 0.025)); }
      g.fillStyle(0x4a3a12, (q.big ? 0.9 : 0.55) * f).fillEllipse(x, y, P.S * 0.95 * k, P.S * 0.42 * k);
      g.fillStyle(q.big ? 0xa8982c : 0x8a7a2a, (q.big ? 0.95 : 0.8) * f).fillEllipse(x - P.S * 0.08, y, P.S * 0.6 * k, P.S * 0.26 * k);
      g.fillStyle(0xb8a84a, 0.8 * f).fillCircle(x + P.S * 0.22 * k, y - P.S * 0.05, P.S * 0.07).fillCircle(x - P.S * 0.3 * k, y + P.S * 0.06, P.S * 0.05);
    }
    // The jet: an arc of it from his mouth to three metres out, thick at first, thinning, a second and a bit.
    this.jets = this.jets.filter((j) => now - j.t0 < 2200);
    for (const j of this.jets) {
      const t = (now - j.t0) / 2200, thick = 1 - t * t, cx = Math.cos(j.dir), cy = Math.sin(j.dir);
      for (let i = 0; i < 64; i++) {
        const u = ((i / 64) + now / 240) % 1, reach = u * 3 * Math.min(1, (now - j.t0) / 350);
        if (reach <= 0.15) continue;
        const qx = j.x + cx * (0.35 + reach), qy = j.y + cy * (0.35 + reach), z = 1.55 - 0.15 * reach - 1.4 * Math.pow(reach / 3, 2);
        p3?.at(qx, qy);
        const sx2 = P.sx(qx, qy), sy2 = P.sy(qx, qy, Math.max(0.02, z)), r = P.S * (0.2 + 0.14 * thick) * (1 - u * 0.4);
        // (Critic, 4 Dec, round 2: "a sprinkle, not a jet": opaque, continuous, fat at the mouth, held longer.)
        g.fillStyle(i % 3 ? 0xb8a82c : 0x6a5414, 1).fillCircle(sx2 + Math.sin(i * 7.3) * r * 0.3, sy2 + Math.cos(i * 5.1) * r * 0.25, r);
        if (i % 4 === 0) g.fillStyle(0xc8b85a, 0.9 * thick).fillCircle(sx2 - r * 0.3, sy2 - r * 0.3, r * 0.35);
      }
    }
    for (const l of this.s.stadium!.loos ?? []) {
      if (!l.shut) continue;
      p3?.at(l.qx, l.qy);
      const x = P.sx(l.qx, l.qy), y = P.sy(l.qx, l.qy, 1.1), u = P.S / 32;
      g.fillStyle(0x15171a, 1).fillRect(x - 15 * u, y - 9 * u, 30 * u, 18 * u); g.fillStyle(0xf2c94c, 1).fillRect(x - 13 * u, y - 7 * u, 26 * u, 14 * u);
      g.fillStyle(0x15171a, 1).fillRect(x - 10 * u, y - 4 * u, 20 * u, 2.5 * u).fillRect(x - 10 * u, y + 1 * u, 14 * u, 2.5 * u);
      g.fillRect(x - u, y + 9 * u, 2 * u, P.sy(l.qx, l.qy) - y - 9 * u);
    }
    if (!hasBeerLine()) return;
    const b = this.s.stadium!.beer, h = hoseAt(), m = VENUE.id === "sf" ? -1 : 1, sewer = b?.hose === "sewer";
    const tap = { x: h.x - 0.5 * m, y: h.y - 0.45 }, drain = { x: h.x + 0.55 * m, y: h.y + 0.55 }, kegs = { x: -30.7 * m, y: 69.3 };
    // The drain cover, and the standpipe the cellar line comes up at.
    p3?.flat(0.04);
    const dx = P.sx(drain.x, drain.y), dy = P.sy(drain.x, drain.y);
    g.fillStyle(0x15171a, 0.9).fillEllipse(dx, dy, P.S * 0.78, P.S * 0.36); g.fillStyle(sewer ? 0x0a0a0a : 0x4a4d52, 1).fillEllipse(dx, dy, P.S * 0.66, P.S * 0.29);
    if (!sewer) { g.lineStyle(1.5 * px, 0x2a2c30, 1); for (let i = -2; i <= 2; i++) g.lineBetween(dx + i * P.S * 0.1, dy - P.S * 0.1, dx + i * P.S * 0.1, dy + P.S * 0.1); }
    const tx = P.sx(tap.x, tap.y), ty0 = P.sy(tap.x, tap.y), ty1 = P.sy(tap.x, tap.y, 1.05);
    g.fillStyle(0x000000, 0.3).fillEllipse(tx, ty0, P.S * 0.3, P.S * 0.12);
    const u = P.S / 32;
    p3?.at(tap.x, tap.y);
    g.fillStyle(0x15171a, 1).fillRect(tx - 5 * u, ty1 - u, 10 * u, ty0 - ty1 + 2 * u); g.fillStyle(0x8a9098, 1).fillRect(tx - 3.5 * u, ty1, 7 * u, ty0 - ty1); g.fillStyle(0xb8bec6, 1).fillRect(tx - 3.5 * u, ty1, 2 * u, ty0 - ty1);
    g.fillStyle(0x15171a, 1).fillCircle(tx, ty1, 7 * u); g.fillStyle(0xd7263d, 1).fillCircle(tx, ty1, 5.2 * u); g.fillStyle(0x15171a, 1).fillCircle(tx, ty1, 1.6 * u);
    g.fillStyle(0xf2c94c, 1).fillRect(tx - 6 * u, ty0 - 13 * u, 12 * u, 6 * u); g.fillStyle(0x15171a, 1).fillRect(tx - 4.5 * u, ty0 - 11.5 * u, 9 * u, 3 * u);
    // The hose: from the standpipe to the kegs, or from the drain.
    p3?.flat(0.05);
    const src = sewer ? drain : tap, sx = sewer ? dx : tx, sy = sewer ? dy : ty0 - 3 * px, kx2 = P.sx(kegs.x, kegs.y), ky2 = P.sy(kegs.x, kegs.y);
    const midx = (sx + kx2) / 2, midy = Math.max(sy, ky2) + P.S * 0.28;
    const pts: [number, number][] = []; for (let i = 0; i <= 10; i++) { const t = i / 10, u = 1 - t; pts.push([u * u * sx + 2 * u * t * midx + t * t * kx2, u * u * sy + 2 * u * t * midy + t * t * ky2]); }
    for (const [w0, col] of [[5.5, 0x15171a], [3, sewer ? 0x5a4020 : 0x3f6a45]] as const) { g.lineStyle(w0 * px, col, 1).beginPath().moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) g.lineTo(q[0], q[1]); g.strokePath(); }
    void src;
    if (sewer) {
      // It's on its way: lumps down the hose, and a pool under the kegs once they're full.
      for (let i = 0; i < 3; i++) { const t = ((now / 900 + i / 3) % 1), q = pts[Math.min(10, Math.floor(t * 10))]; g.fillStyle(0x7a5a22, 1).fillCircle(q[0], q[1], 3.2 * px); }
      if (b?.load) g.fillStyle(0x4a3a12, 0.5).fillEllipse(kx2, ky2 + P.S * 0.1, P.S * 1.7, P.S * 0.5);
    } else if (pc && !pc.hiddenIn && Math.hypot(pc.x - h.x, pc.y - h.y) < 6 && !hoseWatched(this.w)) {
      // Nobody's looking at it: the coupling catches the light.
      const k = 0.5 + 0.5 * Math.sin(now / 280);
      p3?.at(tap.x, tap.y, 0.08);
      g.lineStyle(2 * px, 0xffd75a, 0.35 + 0.4 * k).strokeCircle(tx, ty1, (7 + k * 2) * px);
    }
  }
  // ---- The forecourt contraptions, drawn: pigeons go up, barriers go over, the van goes WHOOMPH. ----
  rigFlocks: { from: { x: number; y: number }; to: { x: number; y: number }; t0: number; birds: { dx: number; dy: number; ph: number; sp: number }[] }[] = [];
  rigFallen = new Map<string, number>();
  rigBooms: { x: number; y: number; t0: number; hiss?: boolean }[] = [];
  /** PixelLab explosions going off: where, how many metres across, how high. */
  booms: { id: number; x: number; y: number; z: number; m: number; t0: number }[] = [];
  boomN = 0;
  static BOOM_MS = 75;
  boom(x: number, y: number, m: number, z = 0): void { this.booms.push({ id: this.boomN++, x, y, z, m, t0: performance.now() }); }
  /** The gas bottle going over like a rocket, from the van to the wall. */
  rockets: { x0: number; y0: number; x1: number; y1: number; t0: number }[] = [];
  rigG?: Phaser.GameObjects.Graphics;
  rigChalk?: Phaser.GameObjects.Text;
  /** Which placed picture each contraption is. */
  rigPic(id: RigId, p: Placement): boolean {
    const at = RIGS[id].at(), key = id.startsWith("pigeons") ? "pigeons" : id === "burger" ? "burgervan" : id === "board" ? "newsboard" : "barrier";
    return p.key === key && Math.abs(p.x - at.x) < 1.6 && Math.abs(p.y - at.y) < 1.8;
  }
  rigDecor(p: Placement, im: Phaser.GameObjects.Image, dep: number): void {
    if (p.key === "barrier") {
      const t = this.rigFallen.get(p.id);
      if (t !== undefined) {
        // Over towards you, with a little bounce.
        const k = Math.min(1, (performance.now() - t) / 260), b = k < 1 ? 1 - k * 0.7 : 0.3 + Math.sin(Math.min(1, (performance.now() - t - 260) / 200) * Math.PI) * 0.06;
        im.setScale(1, b).setAngle(k < 1 ? k * 6 : 4);
      } else im.setScale(1, 1).setAngle(0);
    }
    const pc = this.pc;
    for (const id of RIG_IDS) {
      if (!this.rigPic(id, p)) continue;
      const ready = rigReady(this.w, id);
      if (id.startsWith("pigeons")) im.setVisible(ready);
      // (Scorched once it has gone off: critic, round 2, "the burger van that just exploded is spotless".)
      if (id === "burger") { if (this.vanBurnt === this.game2) im.setTint(0x4a3e36); else im.clearTint(); }
      if (id === "board" && !ready) {
        if (!this.rigChalk) this.rigChalk = this.add.text(0, 0, "STEWARDS'\nPAY CUT!", { fontFamily: "monospace", fontSize: "9px", color: "#f4f1ea", align: "center", lineSpacing: -1 }).setOrigin(0.5, 0.5).setResolution(2);
        this.rigChalk.setPosition(im.x, im.y - im.displayHeight * 0.55).setDepth(dep + 0.1).setScale(1 / Math.max(0.5, this.cameras.main.zoom / DPR) * 0.9).setVisible(true);
        this.rigChalkSeen = true;
      }
      if (ready && pc && !pc.hiddenIn && !this.s.stadium!.ending && Math.hypot(p.x - pc.x, p.y - pc.y) < 13) {
        this.rim(`rig-${id}`, im, dep);
        // The gold ring is for the first time only (a teaching example); once you know the sort of thing, the rim's enough.
        if (this.jobs || this.rules.has(`rig_${id.replace(/_[we]$/, "")}`) || [...this.rules].filter((q) => q.startsWith("rig_")).length >= 2) continue;
        const at = RIGS[id].at(), P = this.P, k = 0.5 + 0.5 * Math.sin(performance.now() / 300), sh = this.shadowG;
        const w0 = Math.max(1.4, Math.min(3.2, (im.displayWidth / P.S) * 0.7));
        sh.lineStyle(3, 0x000000, 0.35).strokeEllipse(P.sx(at.x, p.y), P.sy(at.x, p.y) + 2, w0 * P.S * 1.05, w0 * P.S * 0.42);
        sh.lineStyle(2, 0xffd75a, 0.45 + 0.4 * k).strokeEllipse(P.sx(at.x, p.y), P.sy(at.x, p.y), w0 * P.S * (1 + 0.06 * k), w0 * P.S * 0.4 * (1 + 0.06 * k));
      }
    }
  }
  rigChalkSeen = false;
  vanBurnt: unknown = null;
  lookAt: { x: number; y: number; until: number; max?: number } | null = null;
  /** How far the camera leans towards a consequence (0 = off; the menu has the switch). */
  camBias = (() => { try { return localStorage.getItem("kd-nolean") === "1" ? 0 : 0.4; } catch { return 0.4; } })();
  rigEvent(e: any): void {
    if (e.type !== "rig" && e.type !== "flinch" && e.type !== "rigged") return;
    const a = this.audio, pc = this.pc, now = performance.now();
    if (e.type === "flinch") { this.react.has(e.who) || this.react.set(e.who, { sheet: "notice", at: now, dur: 650, face: { x: e.x, y: e.y } }); return; }
    if (e.type === "rigged") { this.curios.add(e.rig); this.rules.add(`rig_${String(e.rig).replace(/_[we]$/, "")}`); if (!this.pt) try { localStorage.setItem("kd-rules", JSON.stringify([...this.rules])); } catch { /* ignore */ } return; }
    // The camera goes to each new thing as it happens; a big moment (the fireball) holds it a beat longer.
    if (e.type === "rig" && (!this.lookAt || performance.now() > this.lookAt.until - 700)) this.lookAt = { x: e.to && e.step === 1 ? (e.x + e.to.x) / 2 : e.x, y: e.to && e.step === 1 ? (e.y + e.to.y) / 2 : e.y, until: performance.now() + (e.boom ? 1800 : 1300) };
    if (e.rig.startsWith("pigeons") && e.step === 1) {
      a.play("pigeon_flap", 1);
      const birds = Array.from({ length: 11 }, (_, i) => ({ dx: (Math.random() - 0.5) * 2.2, dy: (Math.random() - 0.5) * 1.2, ph: Math.random() * 6, sp: 0.8 + Math.random() * 0.5 + i * 0.01 }));
      this.rigFlocks.push({ from: { x: e.x, y: e.y }, to: e.to, t0: now, birds });
    }
    if (e.rig === "barriers" && e.i !== undefined) {
      a.play("barrier_clang", 0.75 + e.i * 0.08, { rate: 0.9 + e.i * 0.06 });
      const p = this.placed.list.filter((q) => q.key === "barrier").sort((u, v) => Math.hypot(u.x - e.x, u.y - e.y) - Math.hypot(v.x - e.x, v.y - e.y))[0];
      if (p) this.rigFallen.set(p.id, now);
      this.cameras.main.shake(90, 0.002);
    }
    if (e.rig === "barriers" && e.reset) this.rigFallen.clear();
    if (e.rig === "burger" && e.hiss) { a.play("fart", 0.35, { rate: 0.5 }); this.rigBooms.push({ x: e.x, y: e.y - 0.8, t0: now, hiss: true }); this.pcLine = { text: "Bit more… bit more…", until: now + 1800 }; }
    if (e.rig === "burger" && e.boom) {
      this.vanBurnt = this.game2;
      a.play("gas_whoomph", 1); this.cameras.main.shake(320, 0.008); this.trauma = Math.min(1, this.trauma + 0.4);
      this.rigBooms.push({ x: e.x, y: e.y - 0.8, t0: now });
      this.boom(e.x, e.y - 1, 5.5);
      if (pc && Math.hypot(pc.x - e.x, pc.y - e.y) < 3) this.pcLine = { text: "ME EYEBROWS!", until: now + 2200 };
    }
    if (e.rig === "burger" && e.rocket) { this.rockets.push({ x0: e.x, y0: e.y - 1, x1: e.tx, y1: e.ty, t0: now }); a.play("whoosh", 0.9, { rate: 0.7 }); }
    if (e.rig === "burger" && e.hole) {
      a.play("wall_crash", 1); a.play("gas_whoomph", 0.8, { rate: 0.8 }); this.cameras.main.shake(400, 0.012); this.trauma = Math.min(1, this.trauma + 0.5);
      this.boom(e.x, e.y + 0.6, 4.5, 0.5);
      // A white flash from the blast, held while the wall is built again with the hole in it (the 3D world rebuilds,
      // and for a frame or two it was black: critic, 4 Dec). The timers run late if the rebuild stalls, so it holds.
      if (pc && Math.hypot(pc.x - e.x, pc.y - e.y) < 30) {
        const fl = document.createElement("div");
        fl.style.cssText = "position:fixed;inset:0;background:#fff8e8;opacity:.55;pointer-events:none;z-index:4;transition:opacity .35s ease-out"; // (Half see-through, and brief: at .94 it hid the bottle going in. Critic, round 2.)
        document.body.appendChild(fl);
        setTimeout(() => { fl.style.opacity = "0"; setTimeout(() => fl.remove(), 500); }, 140);
      }
      // (The picture leans to it: the point of the bang is the way in it's made.)
      if (pc && Math.hypot(pc.x - e.x, pc.y - e.y) < 22) this.lookAt = { x: e.x, y: e.y, until: now + 3200, max: 9 };
      if (pc && Math.hypot(pc.x - e.x, pc.y - e.y) < 30) setTimeout(() => { this.pcLine = { text: ["There's a door. Sort of.", "Ooh. Shortcut.", "That's me in, then."][Math.floor(Math.random() * 3)], until: performance.now() + 2400 }; }, 1300);
    }
    if (e.rig === "board" && e.chalk) { a.play("chalk_scrawl", 0.9); this.pcLine = { text: "Heh. That'll do it.", until: now + 2000 }; }
  }
  drawRigs(): void {
    const P = this.P, now = performance.now();
    if (!this.rigG) this.rigG = this.stage ? (this.stage.paint({ mode: "up", order: 5.6 }) as unknown as Phaser.GameObjects.Graphics) : this.add.graphics().setDepth(9.7e6);
    const g = this.rigG.clear(), zz = this.cameras.main.zoom, px = DPR / zz;
    const p3 = this.stage ? (g as unknown as Paint3D) : null;
    if (!this.rigChalkSeen && this.rigChalk) this.rigChalk.setVisible(false);
    this.rigChalkSeen = false;
    // Pigeons: up, over and away, flapping.
    this.rigFlocks = this.rigFlocks.filter((f) => now - f.t0 < 3600);
    for (const f of this.rigFlocks) {
      for (const b of f.birds) {
        const k = Math.min(1.6, ((now - f.t0) / 1300) * b.sp);
        const x = f.from.x + (f.to.x - f.from.x) * k + b.dx * (0.4 + k), y = f.from.y + (f.to.y - f.from.y) * k + b.dy * (0.4 + k);
        const z = Math.sin(Math.min(1, k) * Math.PI * 0.5) * 3.2 + (k > 1 ? (k - 1) * 6 : 0) + 0.3;
        const sx = P.sx(x, y), sy = P.sy(x, y, z), flap = Math.sin(now / 45 + b.ph) > 0 ? -1 : 1, s = 7 * px;
        p3?.flat(0.05);
        g.fillStyle(0x000000, 0.2).fillEllipse(P.sx(x, y), P.sy(x, y), 10 * px, 4 * px);
        p3?.at(x, y, 0.1);
        g.lineStyle(4 * px, 0x15181c, 1).lineBetween(sx - s, sy + flap * s * 0.7, sx, sy).lineBetween(sx, sy, sx + s, sy + flap * s * 0.7);
        g.lineStyle(2.4 * px, 0x7d8590, 1).lineBetween(sx - s, sy + flap * s * 0.7, sx, sy).lineBetween(sx, sy, sx + s, sy + flap * s * 0.7);
        g.fillStyle(0x15181c, 1).fillCircle(sx, sy, 3.4 * px); g.fillStyle(0xa8b0ba, 1).fillCircle(sx, sy, 2.4 * px);
      }
    }
    // The hole the bottle made: a jagged black mouth in the wall, crawling height, with light from the ground beyond.
    for (const b of this.s.stadium!.breaches) {
      if (b.r >= 2 || Math.hypot(b.x - (this.pc?.x ?? 0), b.y - (this.pc?.y ?? 0)) > 40) continue;
      const fy = b.y + 0.52, seed = Math.round(b.x * 7);
      const jag = (i: number) => (((seed + i * 37) % 9) / 9 - 0.5) * 0.35;
      const pts: { x: number; y: number }[] = [];
      const N = 9;
      for (let i = 0; i <= N; i++) { const a = Math.PI - (i / N) * Math.PI, x = b.x + Math.cos(a) * (b.r * 0.9 + jag(i)), z = Math.max(0, Math.sin(a) * (1.7 + jag(i + 3))); pts.push({ x: P.sx(x, fy), y: P.sy(x, fy, z) }); }
      p3?.at(b.x, fy, 0.8);
      g.fillStyle(0x060708, 1).fillPoints(pts as unknown as Phaser.Math.Vector2[], true);
      const inner = pts.map((q) => ({ x: P.sx(b.x, fy) + (q.x - P.sx(b.x, fy)) * 0.55, y: P.sy(b.x, fy, 0.1) + (q.y - P.sy(b.x, fy, 0.1)) * 0.5 }));
      g.fillStyle(0x3a4250, 0.8).fillPoints(inner as unknown as Phaser.Math.Vector2[], true);
      g.lineStyle(2 * px, 0x8a8f96, 1).strokePoints(pts as unknown as Phaser.Math.Vector2[], false);
    }
    // The gas bottle, end over end on a tail of flame, from the van into the wall.
    this.rockets = this.rockets.filter((r) => now - r.t0 < 700);
    for (const r of this.rockets) {
      const k = (now - r.t0) / 700;
      for (let i = 0; i < 8; i++) {
        const q = Math.max(0, k - i * 0.04), x = r.x0 + (r.x1 - r.x0) * q, y = r.y0 + (r.y1 - r.y0) * q, z = 1.2 + Math.sin(q * Math.PI) * 2.2;
        p3?.at(x, y, z);
        const sx = P.sx(x, y), sy = P.sy(x, y, z);
        if (i === 0) { g.fillStyle(0x9aa3ad, 1).fillRect(sx - 3 * px, sy - 5 * px, 6 * px, 10 * px); g.fillStyle(0xd7263d, 1).fillRect(sx - 3 * px, sy - 5 * px, 6 * px, 3 * px); }
        else g.fillStyle(i < 3 ? 0xffd23a : i < 5 ? 0xff7a1a : 0x555555, 0.9 - i * 0.1).fillCircle(sx, sy + 4 * px, (5 - i * 0.4) * px);
      }
    }
    // The gas: a hiss of heat haze, then the fireball and black smoke.
    this.rigBooms = this.rigBooms.filter((b) => now - b.t0 < (b.hiss ? 2000 : 2600)); // (smoke gone in under three seconds: it stood over the hole for eight. Critic, 4 Dec)
    for (const b of this.rigBooms) {
      const t = (now - b.t0) / 1000, sx = P.sx(b.x, b.y), sy = P.sy(b.x, b.y, 1.8);
      p3?.at(b.x, b.y, 0.6);
      if (b.hiss) { for (let i = 0; i < 4; i++) { const k = ((t * 1.6 + i / 4) % 1); g.fillStyle(0xffffff, 0.25 * (1 - k)).fillCircle(sx + Math.sin(i * 2 + t * 5) * 4 * px, sy - k * 22 * px, (3 + k * 4) * px); } continue; }
      if (t < 0.15) g.fillStyle(0xffffff, 0.35 * (1 - t / 0.15)).fillRect(this.cameras.main.worldView.x, this.cameras.main.worldView.y, this.cameras.main.worldView.width, this.cameras.main.worldView.height);
      // Flames licking off the roof for a few seconds after.
      if (t > 0.4 && t < 4) for (let i = 0; i < 5; i++) { const f = 0.5 + 0.5 * Math.sin(now / 70 + i * 2.1); g.fillStyle(i % 2 ? 0xff9a2a : 0xffd23a, 0.75 * Math.min(1, (4 - t) / 1.2)).fillTriangle(sx + (i - 2) * 9 * px - 5 * px, sy + 4 * px, sx + (i - 2) * 9 * px + 5 * px, sy + 4 * px, sx + (i - 2) * 9 * px, sy - (10 + f * 14) * px); }
      for (let i = 0; i < 9; i++) {
        const k = Math.max(0, Math.min(1, (t - 0.2 - i * 0.12) / 1.6));
        if (k <= 0) continue;
        g.fillStyle(0x222222, 0.42 * (1 - k)).fillCircle(sx + Math.sin(i * 1.7) * 10 * px + k * 18 * px, sy - 16 * px - k * 70 * px, (6 + k * 16) * px);
      }
    }
  }
  rim(id: string, src: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite, dep: number): void {
    // (Nothing yellow in the story but the marker: the police horse and the dog had a rim beside it. Critic, 10 Dec.)
    if (this.jobs) return;
    let r = this.rimPool.get(id);
    if (!r) { r = this.add.image(0, 0, src.texture.key, src.frame.name); this.rimPool.set(id, r); }
    const k = 0.5 + 0.5 * Math.sin(performance.now() / 280);
    r.setTexture(src.texture.key, src.frame.name).setOrigin(src.originX, src.originY).setPosition(src.x, src.y)
      .setScale(src.scaleX * 1.12, src.scaleY * 1.07).setAngle(src.angle).setFlipX(src.flipX)
      .setTint(0xffd75a).setTintMode(Phaser.TintModes.FILL).setAlpha(0.28 + 0.3 * k).setDepth(dep - 0.5).setVisible(true);
    this.rimSeen.add(id);
  }
  /** Reaction animations (the report's highest-value art): who's mid-reaction, which sheet, facing what. */
  condShown = new Set<string>();
  stripAt = -1e9;
  refDownSeen = false;
  react = new Map<string, { sheet: string; at: number; dur: number; face?: { x: number; y: number }; hold?: { from: number; ms: number } }>();
  reactTo(e: any): void {
    const s = this.s, pcA = s.actors[s.stadium!.pc];
    const play = (id: string, sheet: string, dur: number, face?: { x: number; y: number }) => {
      const a = s.actors[id];
      if (!a?.npc || a.dead || this.react.has(id)) return;
      this.react.set(id, { sheet, at: performance.now(), dur, face });
    };
    switch (e.type) {
      // Seen you at it: the double-take, at you.
      case "spotted": play(e.by, "notice", 800, pcA); break;
      // Given a problem: the double-take at it, then off he goes (the sim gives him the beat).
      case "post_left": play(e.by, "notice", 750, e.x !== undefined && s.stadium!.chain?.pts?.length ? s.stadium!.chain.pts[0] : undefined); break;
      // Lost you.
      case "evaded": for (const a of Object.values(s.actors)) if (a.npc && isSecurityJob(a.npc.job) && pcA && Math.hypot(a.x - pcA.x, a.y - pcA.y) < 30) play(a.id, "shrug", 1400); break;
      case "say": {
        const a = s.actors[e.by], n = a?.npc;
        if (!a || !n || !isSecurityJob(n.job)) break;
        if (/^(Where's he gone|Lost him|He was right here)/.test(e.text)) { play(a.id, "shrug", 1400); break; }
        // Telling someone off, or telling them where to go: the point.
        const near = pcA && Math.hypot(a.x - pcA.x, a.y - pcA.y) < 9;
        if (near && (n.mode === "approach" || n.mode === "chase" || n.why === "angry" || /^(Oi|Any more|Do that again|The ball|That's the match ball|Hand it)/.test(e.text))) play(a.id, "point", 1100, pcA);
        break;
      }
    }
  }
  knocked = new Set<string>();
  fellAt = new Map<string, number>();
  /** When each man was stabbed (view time): he stands through the thrust before he drops. */
  stabbedAt = new Map<string, number>();
  /** Men whose faces have been cut off on the pitch (fb_mutilate "face"). */
  faceless = new Set<string>();
  static readonly STAB_STAND = 420;
  /** Frames per direction in an animation sheet. */
  frames(key: string): number { const src = this.textures.get(key).getSourceImage() as HTMLCanvasElement; return Math.max(1, Math.round(src.width / (src.height / 8 >= 120 ? 128 : CELL))); }

  /** Hats, masks, helmets and blood, over the sprite's head. */
  drawHeadwear(g: Phaser.GameObjects.Graphics, a: Actor, st2: FigureStyle): void {
    const P = this.P, s = this.s, tick = s.tick;
    if (st2.down || !this.bank.ready()) return;
    const { h, base } = this.spriteFor(a);
    // The police and mounted sprites already have their helmets on.
    if (base === "horse" || (base === "police" && !st2.face && !((a.effects.bloody ?? 0) > tick))) return;
    const scale = P.standing && P.S === PPM ? 1 : (h * P.KZ * P.S) / (FEET - HEAD) * (P.standing ? 1 : 0.7);
    const x = P.sx(a.x, a.y), feet = P.sy(a.x, a.y) + (a.seated ? (FEET - 52) * scale * 0.8 : 0);
    const top = feet - (FEET - HEAD) * scale, hw = 7 * scale;
    const job = a.npc?.job;
    if ((job === "police" && !this.bank.has("police")) || st2.hat === 0x101830) {
      // A custodian helmet.
      g.fillStyle(job === "armed" ? 0x15171a : 0x101830, 1).fillEllipse(x, top + hw * 0.2, hw * 2.1, hw * 1.9).fillRect(x - hw * 1.2, top + hw * 0.9, hw * 2.4, hw * 0.35);
      g.fillStyle(0xd9d9d9, 1).fillCircle(x, top + hw * 0.4, hw * 0.25);
    } else if (job === "armed") {
      g.fillStyle(0x15171a, 1).fillEllipse(x, top + hw * 0.5, hw * 2.2, hw * 1.4);
    } else if (a.worn.head && (s.items[a.worn.head]?.def === "wig" || s.items[a.worn.head]?.def === "long_wig")) {
      if (this.baked(a, "wig")) { /* painted into the sprite */ } else {
      // A wig: a mop of hair over the bald head; the long one hangs to the shoulders.
      const long = s.items[a.worn.head].def === "long_wig", c = st2.hat ?? 0x5a3a22;
      g.fillStyle(c, 1).fillEllipse(x, top + hw * 0.55, hw * 2.3, hw * 1.5);
      g.fillRect(x - hw * 1.15, top + hw * 0.5, hw * 0.45, hw * (long ? 3.6 : 1.4)).fillRect(x + hw * 0.7, top + hw * 0.5, hw * 0.45, hw * (long ? 3.6 : 1.4));
      g.fillStyle(0xffffff, 0.18).fillRect(x - hw * 0.5, top + hw * 0.1, hw * 0.9, hw * 0.25);
      }
    } else if (st2.hat) g.fillStyle(st2.hat, 1).fillEllipse(x, top + hw * 0.5, hw * 2.2, hw * 1.1).fillRect(x - hw * 1.4, top + hw * 0.8, hw * 2.8, hw * 0.3);
    if (st2.face) {
      const fy = top + hw * 1.6;
      if (st2.face.kind === "full") g.fillStyle(st2.face.colour, 1).fillEllipse(x, fy, hw * 2, hw * 2.3);
      else if (st2.face.kind === "tache") { if (!this.baked(a, "tache")) g.fillStyle(st2.face.colour, 1).fillRect(x - hw * 0.6, fy + hw * 0.45, hw * 1.2, hw * 0.3); }
      else g.fillStyle(st2.face.colour, 1).fillRect(x - hw * 0.8, fy - hw * 0.15, hw * 1.6, hw * 0.35);
    }
    // (Only for a figure with no sprite of its own: on a sprite the blood is in the frames.)
    if ((a.effects.bloody ?? 0) > tick && !this.bank.has(base as Base)) {
      g.fillStyle(0x8a0a0a, 0.85);
      for (let i = 0; i < 5; i++) g.fillCircle(x + Math.sin(i * 2.1 + hash(a.id)) * hw * 1.4, top + hw * (3 + (i % 3) * 1.2), hw * 0.35);
    }
  }

  /** A stocky brown dog, side-on, legs going when it runs. The lead, if somebody has it. */
  drawDog(a: Actor, g: Phaser.GameObjects.Graphics) {
    // Ronson: a pit bull. Low, wide, all chest and jaw; brindle with a white bib and a studded collar.
    const P = this.P, S = P.S * 1.35, tick = this.s.tick, dg = this.s.stadium!.dog, pc = this.pc;
    const x0 = P.sx(a.x, a.y), y = P.sy(a.x, a.y), speed = Math.hypot(a.vx, a.vy), run = speed > 0.5;
    const dir = Math.cos(a.facing) >= 0 ? 1 : -1;
    const angry = !!dg && (dg.state === "loose" || dg.state === "sicced" || speed > 5 || tick - this.dogNoiseAt < 50);
    // Lurching: the whole body throws forward and back when it lunges.
    const lurch = speed > 5 ? Math.sin(tick * 0.5) * S * 0.1 : 0;
    // With his teeth in a man: the whole dog wrenches from side to side, backing off against the pull.
    const mf = this.maulFx, mv = mf && performance.now() - mf.at < 620 ? this.s.actors[mf.who] : undefined, wr = mv ? Math.sin(performance.now() * 0.05) : 0;
    const bloodied = !!dg && dg.bitten > 0;
    const x = x0 + dir * lurch + wr * S * 0.2;
    const sw = run ? Math.sin(tick * 0.7) * S * 0.1 : 0;
    const h = S * (P.standing ? 0.5 : 0.28);
    const BRINDLE = 0x6b4a32, DARK = 0x3a2618, BIB = 0xe8ddd0;
    g.fillStyle(0x000000, 0.3).fillEllipse(x0, y, S * 1.25, S * 0.4);
    // Short thick legs.
    g.fillStyle(DARK, 1)
      .fillRect(x - S * 0.42 + sw, y - h * 0.5, S * 0.14, h * 0.5).fillRect(x - S * 0.22 - sw, y - h * 0.5, S * 0.14, h * 0.5)
      .fillRect(x + S * 0.18 + sw, y - h * 0.5, S * 0.16, h * 0.5).fillRect(x + S * 0.34 - sw, y - h * 0.5, S * 0.16, h * 0.5);
    // Barrel body, deeper at the chest end; a whip of a tail.
    g.fillStyle(BRINDLE, 1).fillEllipse(x, y - h * 0.72, S * 1.05, h * 0.62);
    g.fillStyle(BRINDLE, 1).fillEllipse(x + dir * S * 0.25, y - h * 0.78, S * 0.6, h * 0.78);
    g.fillStyle(DARK, 0.5).fillRect(x - S * 0.3, y - h * 0.95, S * 0.06, h * 0.4).fillRect(x - S * 0.1, y - h * 0.98, S * 0.06, h * 0.45);
    g.fillStyle(BIB, 1).fillEllipse(x + dir * S * 0.38, y - h * 0.6, S * 0.22, h * 0.45);
    g.lineStyle(S * 0.06, BRINDLE, 1).lineBetween(x - dir * S * 0.5, y - h * 0.85, x - dir * S * 0.66, y - h * (1.05 + (run ? Math.sin(tick * 0.9) * 0.15 : 0)));
    // Studded collar.
    const hx = x + dir * S * 0.58 + wr * S * 0.1, hy = y - h * 1.12 + Math.abs(wr) * S * 0.1;
    g.fillStyle(0x111111, 1).fillRect(hx - dir * S * 0.2 - S * 0.06, hy + S * 0.02, S * 0.12, S * 0.22);
    g.fillStyle(0xc0c8d0, 1).fillCircle(hx - dir * S * 0.2, hy + S * 0.08, S * 0.025).fillCircle(hx - dir * S * 0.2, hy + S * 0.18, S * 0.025);
    // The head: broad skull, wide cheeks, cropped ears.
    g.fillStyle(BRINDLE, 1).fillEllipse(hx, hy, S * 0.46, S * 0.38);
    g.fillStyle(DARK, 1).fillTriangle(hx - dir * S * 0.12, hy - S * 0.16, hx - dir * S * 0.02, hy - S * 0.3, hx + dir * S * 0.02, hy - S * 0.14);
    g.fillStyle(BIB, 1).fillEllipse(hx + dir * S * 0.16, hy + S * 0.04, S * 0.2, S * 0.18);
    // Jaws: snapping open and shut when it's worked up; teeth, gums, a string of drool.
    const gape = mv ? S * 0.05 : angry ? Math.abs(Math.sin(tick * 0.55)) * S * 0.14 : S * 0.02;
    const mx = hx + dir * S * 0.22, my = hy + S * 0.08;
    // Once he has bitten somebody it is all down his front for the rest of the day.
    if (bloodied) g.fillStyle(0x8a0e0e, 0.9).fillEllipse(hx + dir * S * 0.17, hy + S * 0.07, S * 0.2, S * 0.16).fillEllipse(x + dir * S * 0.38, y - h * 0.56, S * 0.16, h * 0.3);
    if (mv) {
      // What he has hold of: a strip of it, stretched from the man to his teeth, and drops off it.
      const vx = P.sx(mv.x, mv.y), vy = P.sy(mv.x, mv.y) - S * 0.25;
      g.lineStyle(S * 0.09, 0x5a0808, 1).lineBetween(mx, my + S * 0.04, vx, vy);
      g.lineStyle(S * 0.045, 0xc2261c, 1).lineBetween(mx, my + S * 0.04, vx, vy);
      for (let i = 1; i <= 3; i++) g.fillStyle(0x9a1010, 1).fillRect(mx + (vx - mx) * (i / 4) - 1, my + (vy - my) * (i / 4) + S * (0.04 + 0.05 * ((tick + i * 7) % 5) / 5), 2, S * 0.07);
    }
    g.fillStyle(0x8a1a2a, 1).fillRect(mx - S * 0.1, my - S * 0.02, S * 0.2, gape + S * 0.02);
    if (angry) {
      g.fillStyle(0xf4f1e4, 1);
      for (let i = 0; i < 3; i++) {
        const tx = mx - S * 0.08 + i * S * 0.07;
        g.fillTriangle(tx, my - S * 0.02, tx + S * 0.03, my - S * 0.02, tx + S * 0.015, my + S * 0.03);
        g.fillTriangle(tx, my + gape, tx + S * 0.03, my + gape, tx + S * 0.015, my + gape - S * 0.04);
      }
      g.lineStyle(1, 0xdfe8ee, 0.8).lineBetween(mx, my + gape, mx + dir * S * 0.02, my + gape + S * (0.12 + Math.abs(Math.sin(tick * 0.13)) * 0.1));
    }
    g.fillStyle(0x15100c, 1).fillCircle(hx + dir * S * 0.3, hy - S * 0.02, S * 0.05);
    g.fillStyle(angry ? 0xff3020 : 0x1a1008, 1).fillCircle(hx + dir * S * 0.06, hy - S * 0.08, S * 0.035);
    // Hackles up.
    if (angry) {
      g.lineStyle(1.2, DARK, 1);
      for (let i = 0; i < 5; i++) { const bx = x - S * 0.2 + i * S * 0.12; g.lineBetween(bx, y - h * 1.02, bx - dir * S * 0.03, y - h * 1.18); }
    }
    if (dg && pc && (dg.state === "led" || dg.state === "tied")) {
      const to = dg.state === "led" ? { x: P.sx(pc.x, pc.y), y: P.sy(pc.x, pc.y) - S * 0.7 } : { x: P.sx(dogPost().x, dogPost().y - 0.6), y: P.sy(dogPost().x, dogPost().y - 0.6, 0.8) };
      // A lead pulled tight when it's lunging, slack when it isn't.
      const taut = speed > 5;
      const midx = (hx + to.x) / 2, midy = (hy + to.y) / 2 + (taut ? 0 : S * 0.25);
      g.lineStyle(taut ? 2 : 1.5, 0xd7263d, 0.95).lineBetween(hx - dir * S * 0.2, hy + S * 0.1, midx, midy).lineBetween(midx, midy, to.x, to.y);
      if (dg.state === "tied") g.fillStyle(0x6a6a6a, 1).fillRect(to.x - 2, to.y - 2, 4, S * 0.9);
    }
  }

  // ---------- HUD ----------
  lastArea = ""; areaShownAt = 0;
  /** Where the main button would act: a ring is drawn there. */
  primaryAt: { x: number; y: number } | null = null;

  /** One short line: what you're here to do right now. */
  objective(): string {
    const s = this.s, m = s.match!, st = s.stadium!, pc = this.pc;
    const opp = m.teams[1].name;
    if (st.ending) return "";
    if (m.phase === "pre") return st.admitted ? (pc.seated ? "Kick-off soon" : "Find a seat, or find some trouble") : "Get into the ground";
    if (m.phase === "break") return "Half-time: the teams are in the dressing rooms";
    if (m.phase === "shootout") return "Penalties";
    const d = m.score[0] - m.score[1];
    return d < 0 ? `England are losing to ${opp}. Do something` : d > 0 ? "England are winning. Keep it that way" : "Level. Tip it England's way";
  }

  /** Where an option would happen, for the ring. */
  optionSpot(o: Option): { x: number; y: number } | null {
    const s = this.s, a = o.action;
    if (o.sheet) { const who = s.actors[o.sheet.who]; return who ? { x: who.x, y: who.y } : null; }
    if (a?.target?.k === "actor") { const t = s.actors[a.target.id]; return t ? { x: t.x, y: t.y } : null; }
    if (a?.target?.k === "item") { const l = s.items[a.target.id]?.loc; return l && l.k === "ground" ? { x: l.x, y: l.y } : null; }
    if (a?.item && a.verb === "take") { const l = s.items[a.item]?.loc; return l && l.k === "ground" ? { x: l.x, y: l.y } : null; }
    return null;
  }

  drawHud() {
    const s = this.s, m = s.match!, pc = this.pc, st = s.stadium!;
    const t = secs(this.w);
    // Outside, no clock at all (owner, 5 Dec): kick-off waits till he's in. Inside it runs, with a skip.
    const waiting = m.phase === "pre" && PACE.soft && !st.flags.koGo;
    // (On a job the clock waits for him: "HT 0:24" ticking read as a countdown on him. Critic, 10 Dec.)
    const label = waiting || (this.jobs && this.jobs.id !== "watch" && this.jobs.id !== "over") ? "" : m.phase === "pre" ? `KO ${fmtTime(Math.max(0, (m.phaseUntil - s.tick) / 60))}${st.flags.kickoffDelays ? " (late)" : ""}` : m.phase === "finished" ? "FT" : m.phase === "break" ? (m.period === 1 ? `HT ${fmtTime(Math.max(0, (m.phaseUntil - s.tick) / 60))}` : "…") : clockLabel(m);
    const pens = m.shootout ? ` (${m.shootout.scored[0]}–${m.shootout.scored[1]})` : "";
    // A goal nobody with a whistle has given yet (no referee on the pitch) shows as a question mark.
    const pend = pending(this.w), q = (i: 0 | 1) => (pend[i] ? "?" : "");
    const key = `${m.score[0]}${q(0)}–${m.score[1]}${q(1)}|${label}${pens}`;
    if (key !== this.lastScore) { this.lastScore = key; $("sc").textContent = `${m.score[0]}${q(0)}–${m.score[1]}${q(1)}`; $("clock").textContent = label + pens; $("clock").hidden = !label; }
    const skip = m.phase === "pre" && !waiting && !this.skipping && !!pc && !pc.heldBy && !st.custody && VENUE.inside(pc.x, pc.y) && (m.phaseUntil - s.tick) / 60 > 12;
    if ($("koSkip").hidden === skip) $("koSkip").hidden = !skip;
    if (!pc) return;
    $("money").textContent = `£${pc.money}`;
    { const hpNow = Math.round(health(this.w)); if (hpNow !== this.hpShown) { this.hpShown = hpNow; $("hpFill").style.width = `${hpNow}%`; const el = $("hp"); el.classList.toggle("mid", hpNow <= 60 && hpNow > 30); el.classList.toggle("low", hpNow <= 30); el.classList.toggle("full", hpNow >= 100); } }
    const area = areaAt(pc.x, pc.y);
    const bad = looksOutOfPlace(this.w, pc) && !st.custody; // (held somewhere, he's where they put him)
    const busV = st.vehicles.bus;
    // The place name shows for a moment when you walk somewhere new; otherwise, what you're here to do.
    if (area.name !== this.lastArea) { this.lastArea = area.name; this.areaShownAt = performance.now(); }
    const fresh = performance.now() - this.areaShownAt < 2200;
    const where = busV?.drivenBy === pc.id ? `Driving the ${m.teams[1].name} team bus` : pc.hiddenIn === "car" ? `Driving a nicked ${st.myCar?.kind === "policecar" ? "police car" : st.myCar?.kind === "taxi" ? "black cab" : "motor"}` : pc.hiddenIn ? (pc.hiddenIn === busV?.cargo ? "Hiding in the bus's luggage hold" : `Hiding in the back of the ${VENUE.delivery.name}`) : pc.heldBy ? "Being frogmarched"
      : bad && !st.custody ? `${area.name} · you shouldn't be here` : "";
    void fresh;
    const wEl = $("where");
    const lorryV = statusOf(this.w, pc);
    this.statusStrip(lorryV);
    if (lorryV) { if (wEl.textContent) wEl.textContent = ""; } else
    if (wEl.textContent !== where) wEl.textContent = where;
    // Like Hitman's and MGS's area names: up when it changes, then out of the way (a warning stays).
    // The pinned plan has the place name's spot; it comes back when he's somewhere he shouldn't be.
    wEl.hidden = !where || !!lorryV || (!$("plan").hidden && !(bad && !pc.hiddenIn));
    wEl.classList.toggle("bad", bad && !pc.hiddenIn);
    // (Somewhere he shouldn't be, the warning has the plan's spot: the objectives over it made three or four pieces of
    // writing in a dressing room. Critic, 3 Dec.)
    document.body.classList.toggle("outofplace", !wEl.hidden && bad && !pc.hiddenIn);
    this.updateGuides();
    // One indicator for all of security: the worst attention you are getting.
    let worst = 0;
    // (Only somebody who can still come: the owner, 4 Dec, killed the referee, put on his kit, and "a steward is coming
    // for you" sat on the screen with nobody coming. The dead, the floored and the hidden had him as their target.)
    for (const id in s.actors) {
      const o = s.actors[id], n = o.npc;
      if (!n || n.target !== pc.id || o.dead || o.hiddenIn || o.downUntil > s.tick || o.off?.incapacitated || o.heldBy) continue;
      if ((n.mode === "approach" || n.mode === "watch") && Math.hypot(o.x - pc.x, o.y - pc.y) > 45) continue;
      worst = Math.max(worst, n.mode === "watch" ? 1 : n.mode === "approach" ? 2 : n.mode === "chase" ? 3 : n.mode === "search" ? 1.5 : n.mode === "escort" ? 4 : 0);
    }
    const eye = $("eye");
    eye.hidden = worst === 0;
    eye.textContent = worst >= 4 ? "Caught" : worst >= 3 ? "Being chased" : worst >= 2 ? "A steward is coming for you" : worst >= 1.5 ? "They are looking for you" : "Being watched";
    eye.classList.toggle("hot", worst >= 2);
    if (st.detainedUntil) { eye.hidden = false; eye.textContent = `Detained · ${Math.ceil((st.detainedUntil - s.tick) / 60)}s`; eye.classList.add("hot"); }
    if (st.flags.heatMode === 3 && !pc.heldBy && !st.custody) { eye.hidden = false; eye.textContent = "Out of sight: stay hidden"; eye.classList.remove("hot"); }
    // One warning at a time under the top row (owner's phone, 2 Dec: the place warning, the steward banner and a
    // strap stacked three deep). Somebody coming for him outranks where he is and what he's hiding in; the status
    // strip outranks being watched; "you shouldn't be here" outranks being watched too (it is why they're watching).
    {
      if (st.custody && !st.detainedUntil) eye.hidden = true; // (held: nobody is "coming for" him)
      const hot = !eye.hidden && eye.classList.contains("hot"), strip = $("custody"), stripUp = !strip.hidden && strip.classList.contains("strip");
      document.body.classList.toggle("danger", hot && !st.custody);
      if (hot) wEl.hidden = true;
      else if (!eye.hidden && (stripUp || !wEl.hidden)) eye.hidden = true;
      if (stripUp && !hot) wEl.hidden = true;
    }
    if (s.tick % 2 === 0) this.drawRadar();
    if (!$("radarBox").hidden && worst < 4 && !st.detainedUntil) eye.hidden = true;
    // Where they last saw you: a ghost of you there (Splinter Cell's last known position). They'll go
    // and look; you can use that.
    {
      const lk = st.flags.heatMode === 3 ? Object.values(s.actors).filter((a) => a.npc?.target === pc.id && a.npc.lastSeen && ["approach", "chase", "search"].includes(a.npc.mode)).map((a) => a.npc!.lastSeen!).sort((p, q) => q.t - p.t)[0] : undefined;
      const src = this.spritePool.get(pc.id);
      if (lk && src && this.useSprites) {
        if (!this.lkGhost) {
          this.lkGhost = this.add.image(0, 0, src.texture.key, src.frame.name); this.lkGhost.setTint(0xe8f0ff).setTintMode(Phaser.TintModes.FILL);
          // In the 3D world this canvas must never draw it: the people's sheets have no copy on the graphics card
          // there (the miniature draws them), and this is made after the miniature has taken its pictures for the
          // frame. Drawing it here threw inside the renderer and stopped the game dead, the first time the hide
          // countdown started in every session: the freeze in the owner's report. (See also shield3D.)
          if (this.stage) { this.cameras.main.ignore(this.lkGhost); this.ignored.add(this.lkGhost); }
        }
        this.lkGhost.setTexture(src.texture.key, src.frame.name).setOrigin(src.originX, src.originY).setScale(src.scaleX).setPosition(Math.round(this.P.sx(lk.x, lk.y)), Math.round(this.P.sy(lk.x, lk.y))).setDepth(1e5).setVisible(true)
          .setAlpha(0.25 + 0.12 * Math.sin(performance.now() / 180));
      } else this.lkGhost?.setVisible(false);
    }
    if (this.buffered) {
      if (performance.now() - this.buffered.at > 450) this.buffered = null;
      else if (pc.downUntil <= s.tick) { const o = this.buffered.opt; this.buffered = null; this.run(o); }
    }
    if (s.tick % 10 === 0) this.doorHints();
    if (s.tick % 30 === 0 && !pc.hiddenIn) {
      if (VENUE.inside(pc.x, pc.y)) this.tick("in");
      if (areaAt(pc.x, pc.y).id === "pitch") this.tick("pitch");
      if (pc.worn.outer && s.items[pc.worn.outer]?.def === "mascot_suit") this.tick("lenny");
    }
    this.placeRing();
    // The music follows how hot it is.
    if (s.tick % 20 === 0 && this.started && !st.ending) {
      const hm = st.flags.heatMode ?? 0;
      void this.audio.music(hm === 4 ? "mus_alert" : hm === 3 ? "mus_evasion" : hm === 2 ? "mus_caution" : "mus_matchday");
    }

    // Buttons.
    if (s.tick % 6 === 0 || !this.opts.length) {
      this.opts = options(this.w, pc, this.picked);
      // Ronson's orders are on his own bar (hands.ts): they are not said again on the main button or under "…".
      if (PACE.calm) this.opts = this.opts.filter((o) => !["sic", "release"].includes(o.action?.verb ?? "") || $("dogBar").hidden && o.priority > 100);
      // The hit button has the blows: the main button never repeats one of them (that's what doubled up "Take down Shaz").
      const fighting = this.fightOn();
      // (A chip that was already up when the swinging started goes out of sight until it stops: critic, 4 Dec.)
      { const chip = $("ideaChip"), vis = this.hands?.fighting || this.sheetKind ? "hidden" : ""; if (chip.style.visibility !== vis) chip.style.visibility = vis; }
      const fightFirst = this.fightOpt() ?? (fighting ? this.opts.find((o) => o.action?.verb === "strike") : undefined);
      const hitFirst = fightFirst ?? this.attackOpt() ?? undefined;
      // Blows never go on the main button: a fight is started on purpose (tap the person) or comes to you.
      const blow = (o: Option) => o.action?.verb === "strike" || (o.action?.verb === "finish" && !!fightFirst);
      // Referee mode: his rulings are three big buttons of their own (never the main button), and the bag,
      // the punch and the throw are put away while he's out there in the black.
      const rulings = !pc.heldBy ? this.opts.filter((o) => o.action?.verb === "rule") : [];
      this.refMode(rulings);
      document.body.classList.toggle("fbmode", !!pc.fb && !rulings.length);
      const p = !pc.heldBy && !pc.hiddenIn ? this.opts.find((o) => o.priority > 0 && !blow(o) && o.action?.verb !== "rule") ?? null : primary(this.opts);
      this.focusItem = p?.action?.item ?? (p?.action?.target?.k === "item" ? p.action.target.id : null);
      this.mainOpt = p;
      const act = $<HTMLButtonElement>("act");
      // Fight mode: the main button is the blow, at whoever he's squared up to (what it would have done is under "…").
      // (Not in a steward's grip or his cabin: "HIT NUNO" was still on the button under the NICKED card. Critic, 10 Dec.)
      // (The story: stood at the job's thing with nobody at him, the big button is the job's press, and the fist is the
      // fist. After the first fight the button under "Pour the bag into England's pipe" said HIT LISA: a woman filming
      // it on her phone. Film, 10 Dec.)
      if (this.jobs && this.hands.combat && p && this.headStep?.act?.test(p.label) && !this.pursuers.length && !Object.values(this.s.actors).some((a) => a.npc?.fight?.on === pc.id && !a.dead && !(a.effects.ko && a.effects.ko > this.s.tick) && Math.hypot(a.x - pc.x, a.y - pc.y) < 6)) this.hands.setCombat(false);
      const brawl = this.hands.combat && !(this.jobs && (this.pc?.heldBy || this.s.stadium!.custody)), foe = brawl ? this.hands.target() : null;
      act.disabled = !p && !brawl;
      act.hidden = !p && !brawl;
      // (Nor on the phone to Kev: "Leave your seat" sat half under the call's Skip. Critic, 10 Dec.)
      act.style.visibility = this.ring || this.callOn ? "hidden" : "";
      $("fightRow").style.visibility = this.ring || this.callOn ? "hidden" : "";
      $("moreBtn").style.visibility = this.ring ? "hidden" : "";
      { const lab = brawl ? this.hands.label(foe) : performance.now() < this.standArmed && this.pc?.seated ? "Tap again to get up" : p ? shortLabel(p) : ""; if (act.textContent !== lab) act.textContent = lab; }
      // What it'll do, in a line, right over it. (Nothing when the button's own words say it all.)
      { const hEl = $("actHint"), strip = !$("chainStrap").hidden && performance.now() - this.stripAt < 2600, ht = p && !this.ring && !fighting && !st.custody && !document.body.classList.contains("refmode") && !document.body.classList.contains("fbmode") && !this.cine && !strip && !this.afterCut() && this.talkN < 2 && $("hint").hidden ? whatItDoes(this.w, pc, p) : ""; if (hEl.textContent !== ht) hEl.textContent = ht; hEl.hidden = !ht; }
      this.primaryAt = brawl ? (foe ? { x: foe.x, y: foe.y } : null) : p ? this.optionSpot(p) : null;
      const thr = $("throw");
      const ta = (this as any).throwAt as Actor | null;
      const MISSILE = new Set(["brick", "fart_can", "flare", "bottle", "pint_glass"]);
      const canThrow = !!pc.hand && !pc.heldBy && !pc.hiddenIn && can(this.s.items[pc.hand], "throw") && (fighting || MISSILE.has(this.s.items[pc.hand]?.def ?? ""));
      thr.hidden = !canThrow;
      // Short labels: the verb and the last word of their name ("Big Kev" is Kev, "Steward Pauline" is Pauline).
      const short = (n: string) => n.replace(/ \(.*\)$/, "").split(" ").pop() ?? n;
      if (canThrow) thr.textContent = ta ? `Throw at ${short(personName(ta))}` : "Throw";
      // The quick slot: what's in your hand, tap to use it somewhere.
      // The held-item slot (the Bag collapsed into what's in your hand): your hand's item, or the bag
      // when your hand's empty. Tap: use it on something out there (or open the Bag if it isn't that
      // sort of thing); hold: the Bag.
      const ub = $("useBtn"), bb = $("bagBtn"), h = pc.hand ? this.s.items[pc.hand] : undefined;
      // (What he's wearing counts: with empty pockets the Wardrobe still has to be reachable.)
      const carrying = !!h || pc.pockets.length > 0 || Object.values(pc.worn).some(Boolean);
      const busy = !!pc.heldBy || !!pc.hiddenIn || !!pc.seated;
      ub.hidden = !h || busy;
      // (Sat watching, one button and one only: the one that gets him up. Owner, 5 Dec: "a solitary button that exits match view".)
      { const ib = $("instBtn"); if (ib.hidden !== !!pc.seated) ib.hidden = !!pc.seated; }
      bb.hidden = !!h || busy || !carrying || !this.uiShown.bag;
      if (h && ub.dataset.item !== h.id) { ub.dataset.item = h.id; ub.innerHTML = `${icon(h.def)}<span>${esc(itemName(h))}</span>`; }
      // "…" only when there's something besides the big button.
      const alts = this.moreList().filter((o) => (brawl || o !== p) && o.priority > -50).length;
      $("moreBtn").hidden = alts === 0 || busy || !!this.ring;
      // In a fight, the hit button sticks to the one you're fighting (and goes to Stamp once he's down).
      const hit = $("hit"), hitOpt = hitFirst;
      // (WP3: the permanent "PUNCH <name>" button over the main one is gone. Footballer mode keeps its Foul.)
      hit.hidden = !hitOpt || !pc.fb || !!pc.heldBy || !!pc.hiddenIn || !!st.custody;
      if (hitOpt) {
        const lab = hitOpt.label.replace(/ \(.*\)$/, ""), m2 = lab.match(/^(Take down|Counter|Stamp on|Punch|Foul|Stab|Glass|Chair|Hit) (.+?)(!| with .*)?$/);
        hit.textContent = m2 ? `${m2[1]} ${short(m2[2])}` : lab.split(" ").slice(0, 3).join(" ");
        (this as any).hitOpt = hitOpt;
      }
      // A man on the floor in a uniform: his uniform, one press, bottom left (away from the fist).
      { const d = $("dressBtn"), o = !busy && !this.ring && !st.custody && !this.jobs ? this.opts.find((x) => x.action?.verb === "loot" && x.action.arg === "wear") ?? null : null;
        this.dressOpt = o; d.hidden = !o; const who = o?.action?.target?.k === "actor" ? this.s.actors[o.action.target.id] : undefined, lab = o ? o.label.replace(/^Put on .+?'s /, `Put on ${who?.female ? "her" : "his"} `) : ""; if (d.textContent !== lab) d.textContent = lab; }
      // Betting by phone is the phone's betting app now (one fewer button).
      $("betBtn").hidden = true;
      // Fast-forward only while you're sat watching, bottom left, out of the way.
      const canFast = !!pc.seated;
      $("speed").hidden = !canFast; $("speed").classList.toggle("seated", canFast);
      const back = this.speedBack;
      // (Back the moment the shot it came down for ends, not once every cut is over: a card's shot is watched at his speed.)
      if (back && canFast && this.speed === 1 && performance.now() >= back.at && !this.pausers().length && !st.custody && !this.broadcast.slow && !this.sceneOn) this.setSpeed(back.to);
      // (Owner, 4 Dec: "when you press the 2x or 4x buttons they only last as long as the play then revert to 1x". A cut,
      // a call, a goal brought it down to 1x and nothing put it back. The speed he chose holds while he sits: whatever
      // drops it for a moment, it comes back once nothing is being shown.)
      else if (!back && canFast && this.chosenSpeed > 1 && this.speed === 1 && !this.pausers().length && !st.custody && !this.broadcast.slow && !this.sceneOn && !this.cine && performance.now() >= this.holdNormalUntil) this.setSpeed(this.chosenSpeed);
      if (!canFast) this.chosenSpeed = 1;
      if (!canFast && this.speed > 1 && !st.custody && !this.skipping) this.setSpeed(1); // (fast-forward only; a pause for the bag or a call stays a pause)
      // A skip to kick-off ends at the whistle, or when somebody has hold of him, or the day is over.
      if (this.skipping && (this.speed !== 16 || this.pausers().length > 0 || this.s.match?.phase !== this.skipPhase || !!pc.heldBy || !!st.custody || !!st.ending || !!st.detainedUntil)) { const paused = this.skipPhase === "break" && this.pausers().length > 0; this.stopSkip(); if (paused) this.htSkipped = false; }
      // (A call in the middle of the half-time skip paused it, and when the call ended the speed it handed back was the
      // skip's: the second half kicked off at 16x. Seen in the half-time film, 4 Dec. Sixteen is the skip's speed and
      // nobody else's; and a skip a call broke into carries on after it.)
      if (this.speed === 16 && !this.skipping) this.setSpeed(1);
      // Half-time, sat watching: two and a half minutes of an empty pitch (the match audit, 4 Dec). It goes by at the
      // skip's speed by itself, once; a tap stops it, for anyone who stayed sat to plan the second half.
      { const m0 = this.s.match; if (m0 && m0.phase === "break" && m0.period === 1 && pc.seated && !this.jobs && !this.htSkipped && !this.sceneOn && !this.broadcast.on && !this.pausers().length) { this.htSkipped = true; this.skipToKickoff(); } }
      // Guided, in and sat down before kick-off: nothing left on the plan, so on to the whistle (critic, 5 Dec: four
      // minutes stood waiting). Once; a tap stops it.
      { const m0 = this.s.match; if (m0 && m0.phase === "pre" && pc.seated && st.flags.guided && !this.koSkipped && !this.sceneOn && !this.broadcast.on && !this.pausers().length) { this.koSkipped = true; this.skipToKickoff(); } }
      if (this.sheetKind === "more") this.openMore();
    }
  }

  /** The objective strap: shown for a few seconds when it changes, then gone. */
  objShown = ""; objAt = 0;
  objectiveNow(): string {
    const o = this.objective(), now = performance.now();
    if (o !== this.objShown) { this.objShown = o; this.objAt = now; }
    return now - this.objAt < 5000 ? o : "";
  }

  /** Who you're fighting: the last one you hit, for a few seconds, while he's close. */
  fight: { id: string; until: number } | null = null;
  mainOpt: Option | null = null;
  dressOpt: Option | null = null;
  /** Is there a fight on? You've hit someone or been hit in the last few seconds, someone on duty is
   *  coming for you up close, or a creep has his hands on you. Only then do the punch and throw buttons
   *  (and the crosshair on a person) come up; otherwise you start one on purpose, by tapping someone. */
  fightOn(): boolean {
    const pc = this.pc, s = this.s, now = performance.now();
    if (!pc) return false;
    if (this.fight && now < this.fight.until) return true;
    if (s.stadium!.creep?.id && s.stadium!.creep.phase !== "leer") return true;
    return Object.values(s.actors).some((a) => a.npc && a.npc.target === pc.id && ["approach", "chase"].includes(a.npc.mode) && a.npc.crime >= 1 && Math.hypot(a.x - pc.x, a.y - pc.y) < 5);
  }
  fightOpt(): Option | null {
    const f = this.fight, pc = this.pc;
    if (!f || !pc || performance.now() > f.until) return null;
    const t = this.s.actors[f.id];
    if (!t || t.hiddenIn || Math.hypot(t.x - pc.x, t.y - pc.y) > 3.4) return null;
    const base = { actor: pc.id, target: { k: "actor" as const, id: t.id } };
    if (incapacitated(this.w, t)) return t.splat ? null : { label: `Stamp on ${personName(t)}`, priority: 1, action: { verb: "finish", ...base } };
    const held = pc.hand ? this.s.items[pc.hand] : undefined;
    const w = held && hasProp(held, "weapon");
    return { label: `${w ? (hasProp(held!, "sharp") ? "Stab" : "Hit") : "Punch"} ${personName(t)}`, priority: 1, action: { verb: "strike", ...base } };
  }
  refOpts: Option[] = []; refKey = ""; sendoffMark = "";
  refMode(rulings: Option[]): void {
    const el = $("refBar"), on = rulings.length > 0 && !this.cine && !this.sceneOn;
    document.body.classList.toggle("refmode", on);
    if (!on) { if (!el.hidden) el.hidden = true; this.refKey = ""; this.sendoffMark = ""; return; }
    const by = (arg: string) => rulings.find((o) => o.action!.arg === arg);
    // Three at most: a goal to give or take back comes first when there is one; then the penalty and the red card.
    const m = this.s.match!, goalLately = !!this.s.stadium!.flags.lastOppGoal && this.s.tick - this.s.stadium!.flags.lastOppGoal < 60 * 40;
    const pick = [by("give"), goalLately ? by("disallow") : undefined, by("penalty"), by("sendoff"), by("halftime") ?? by("fulltime")].filter((o): o is Option => !!o).slice(0, 4);
    this.refOpts = pick;
    // (The man the red-card button names, marked on the pitch with a card over his head: the name changed seven times in
    // seventy seconds and nothing said which man it meant. Fun audit, 5 Dec.)
    { const so = by("sendoff")?.action?.target; this.sendoffMark = so && so.k === "actor" ? so.id : ""; }
    const lab = (o: Option) => { const a = o.action!.arg; return a === "penalty" ? ["pen", "Penalty to England"] : a === "sendoff" ? ["red", o.label.replace(/^Send off /, "Send off: ")] : a === "disallow" ? ["no", "No goal"] : a === "give" ? ["yes", "Goal: England"] : a === "fulltime" ? ["no", "Full time"] : ["no", "Half-time"]; };
    const key = pick.map((o) => o.label).join("|");
    if (key !== this.refKey) { this.refKey = key; el.innerHTML = pick.map((o, i) => { const [c, t] = lab(o); return `<button class="${c}" data-ref="${i}">${esc(t)}</button>`; }).join(""); }
    el.hidden = false;
  }
  /** Nobody's fighting yet, but there's somebody within a few steps: the punch button offers him anyway
   *  (the creator: "attacking should be easier"). The one he's facing is preferred to the one who's merely
   *  nearest; pressing it walks him in and lands it, so there's no lining up to do. */
  attackOpt(): (Option & { far?: string }) | null {
    const pc = this.pc, s = this.s;
    if (!pc || pc.heldBy || pc.hiddenIn || pc.seated || s.stadium!.custody || this.cine || this.sceneOn) return null;
    let best: Actor | null = null, bs = 1e9;
    const fx = Math.cos(pc.facing), fy = Math.sin(pc.facing);
    // Footballer mode (Option E): out there in a kit, the one bit of mischief on offer is the nearest man in shorts.
    const playing = !!pc.fb;
    for (const id in s.actors) {
      const a = s.actors[id];
      if (a.id === pc.id || a.dead || a.hiddenIn || !a.npc || a.npc.job === "dog" || (playing ? a.fb?.status !== "playing" : !!a.fb) || incapacitated(this.w, a)) continue;
      const dx = a.x - pc.x, dy = a.y - pc.y, d = Math.hypot(dx, dy);
      if (d > 4.2 || this.liftOf(a) !== this.liftOf(pc)) continue;
      const sc = d - 1.4 * ((dx * fx + dy * fy) / (d || 1)) - (this.picked === a.id ? 3 : 0);
      if (sc < bs) { bs = sc; best = a; }
    }
    if (!best) return null;
    const held = pc.hand ? s.items[pc.hand] : undefined, w = held && hasProp(held, "weapon");
    const d = Math.hypot(best.x - pc.x, best.y - pc.y);
    return { label: `${playing ? "Foul" : w ? (hasProp(held!, "sharp") ? "Stab" : "Hit") : "Punch"} ${personName(best)}`, priority: 1, action: { verb: "strike", actor: pc.id, target: { k: "actor", id: best.id } }, far: d > 1.2 ? best.id : undefined };
  }
  /** A tap while you're still recovering isn't lost: it goes as soon as you can. */
  buffered: { opt: Option; at: number } | null = null;

  /** Everything said, for the menu's log. Only the newest line is ever on screen. */
  log: { text: string; src: string }[] = [];
  lineTimer = 0;
  /** Take a source's line off the screen now (the commentator has been cut off). */
  clearLine(src: string): void { if (this.lines[0]?.src === src) { clearTimeout(this.lineTimer); this.lines = []; this.renderTicker(); } }
  private capSaid: { text: string; at: number } | null = null;
  private shownText = new Map<string, number>();
  say(text: string, src: string, big: boolean, show = true, ms?: number, key?: string, who?: string) {
    this.log.push({ text, src });
    if (this.log.length > 30) this.log.shift();
    // The picture goes to (or stays on) the beat of the story this line is about, for as long as it is said (broadcast.ts
    // lineFor; critic, Stage 4: lines naming what the camera wasn't showing).
    if (key && ms && src === "Commentary" && this.pc?.seated) guard("lineFor", () => this.broadcast.lineFor(key, ms, this.w, performance.now(), !this.s.stadium!.ending));
    // (Not written again when the cut-away's caption has just said it word for word: critic, Stage 4, the stamp.)
    // (Nor a line of the booth's that is already up or was up a moment ago: the stamp's line under its caption, then the
    // same words again as the next line. Critic, Stage 4.)
    if (src === "Commentary" && this.capSaid && this.capSaid.text.trim() === text.trim() && performance.now() - this.capSaid.at < 20000) show = false;
    if (src === "Commentary" && show) { const t0 = this.shownText.get(text.trim()); if (t0 !== undefined && performance.now() - t0 < 20000) show = false; else this.shownText.set(text.trim(), performance.now()); if (this.shownText.size > 40) this.shownText.delete(this.shownText.keys().next().value!); }
    if (!show) return;
    // (On a job the one piece of writing is the job: the booth and the tannoy are heard, not read, till he is watching.
    // Critic, 10 Dec: "The Portugal team have arrived" on job two, "has been carried off" over a fight.)
    if (this.jobs && (src === "Commentary" || src === "Tannoy") && this.jobs.id !== "watch" && this.jobs.id !== "over") return;
    // (The booth's line is not written over a cut-away's caption, which is the one piece of writing and says it
    // sooner; nor under the skip strap. Critic, 5 Dec: "A kick at an opponent" under "STAMPS ON PEPINO'S HEAD".)
    if (src === "Commentary" && (this.skipping || (!!this.cine && !!$("cineCap").textContent))) return;
    // (A small line is not shown over a fight: it is in the log. The fight film, 4 Dec, had the tannoy card, a bubble,
    // a toast and a popup on one frame.)
    if (this.hands?.fighting) { const n = (this.hintWaits.get("say:" + text) ?? 0) + 1; this.hintWaits.set("say:" + text, n); if (big && n <= 6) setTimeout(() => this.say(text, src, big, show, ms, key, who), 1500); else this.hintWaits.delete("say:" + text); if (big && n <= 6) this.log.pop(); return; }
    this.hintWaits.delete("say:" + text);
    // A minor line never pushes a big one off the screen early.
    const cur = this.lines[0];
    if (cur?.big && !big && cur.src !== src && performance.now() < (this as any).lineShownAt + 2500) return;
    this.lines = [{ text, src, big, key, who }];
    (this as any).lineShownAt = performance.now();
    this.renderTicker();
    clearTimeout(this.lineTimer);
    this.lineTimer = window.setTimeout(() => { this.lines = []; this.renderTicker(); }, ms ?? (big ? 6000 : 4000));
  }
  /** The broadcast's caption under a close shot (broadcast.ts): the names. It is the ticker's own top row, and the
   *  commentators' line goes under it without its tag, so the two are one piece of writing, not two. */
  tvCap = ""; tvCapUp = ""; tvCapAt = 0; tvCapFits: RegExp | undefined;
  /** A card just shown (fb_foul with a card): who is holding it up, and till when. */
  cardUp: { ref: string; red: boolean; until: number } | null = null;
  /** Men with a corner flag through them: where they went down (the body stays there; the man himself is taken off the
   *  pitch, football/api.ts removePlayer), and which way it leans. */
  impaled = new Map<string, { x: number; y: number; lean: number }>();
  renderTicker() {
    const el = $("ticker");
    el.textContent = "";
    const cap = this.tvCap;
    el.classList.toggle("tv", !!cap);
    if (cap) { const d = document.createElement("div"); d.className = "line cap"; const tx = document.createElement("span"); tx.className = "txt"; tx.textContent = cap; if (cap === this.tvCapUp) d.style.animation = "none"; d.appendChild(tx); el.appendChild(d); }
    this.tvCapUp = cap;
    this.lines.forEach((l, i) => {
      // (A line the commentators were already on when the caption came up is about something else: "GOAL · TRIPPETT"
      // over "VAR has looked at it" read as one thing. It goes on being said; it is not written under the names.)
      if (cap && l.src === "Commentary" && ((this as any).lineShownAt ?? 0) < this.tvCapAt - 500) return;
      // (Nor one about another incident that starts while the caption is up. Critic, 5 Dec.)
      if (cap && l.src === "Commentary" && l.key && this.tvCapFits && !this.tvCapFits.test(l.key)) return;
      const d = document.createElement("div");
      d.className = "line" + (l.big ? " big" : "");
      const sp = document.createElement("span"); sp.className = "src"; sp.textContent = l.who ?? l.src;
      const tx = document.createElement("span"); tx.className = "txt"; tx.textContent = l.text;
      if (!cap || l.src !== "Commentary") d.appendChild(sp);
      // (A line already up does not slide in again when the caption over it changes.)
      if (performance.now() - ((this as any).lineShownAt ?? 0) > 300) d.style.animation = "none";
      d.appendChild(tx);
      el.appendChild(d);
    });
  }
  hintTimer = 0;
  /** A tip that waits its turn: not before `minSecs` into the day, and not while anything else is on screen. */
  lookedOnce = false; tipInPlan = false;
  quietHint(text: string, minSecs: number, ms = 2600, overButton = false, moot?: () => boolean): void {
    if (this.jobs) return;
    const tryIt = () => {
      if (moot?.()) return;
      // (overButton: this tip goes before the button's line, which steps aside while it shows: the tap tip came 18 s in,
      // after the first taps, critic 4 Dec.)
      const busy = document.body.classList.contains("strap") || performance.now() < Math.max(this.planBigUntil, this.planLineUntil) || this.talkN > 0 || !!this.ring || (!overButton && !$("actHint").hidden) || !$("hint").hidden || !$("itemCard").hidden || !$("chainStrap").hidden || !!this.callOn || !!this.sheetKind || (this.pcLine && this.pcLine.until > performance.now());
      if (this.s.tick < 60 * minSecs || busy) { setTimeout(tryIt, 1500); return; }
      this.hint(text, ms);
    };
    setTimeout(tryIt, 2600);
  }
  /** QA only: balls straight into the magazine, and a moment of the flight or the blast held still for the camera. */
  qaBalls(kinds: string[] = [], hold?: BallsHold): string { return qaBallsView(this, kinds as never, hold); }
  /** QA: a footballer off, the way a broken leg or a van takes him (the played sessions of a man taking his place). */
  qaRemove(id: string): string { const a = this.s.actors[id]; if (!a?.fb) return "no such player"; removePlayer(this.w, id, "injured"); return `${a.name}: ${a.fb.status}`; }
  private hintWaits = new Map<string, number>();
  hint(text: string, ms = 2600, urgent = false) {
    if (text === "out of action") return; // (he is on the floor and can see it; as a yellow chip it read as a tag on a bystander. Critic, 10 Dec.)
    // (Not over a hand on his collar: it waits for the moment to finish.)
    // (Nor over a streak: the commentators have the floor, and their line is the one piece of writing. naked.ts.)
    if (this.finale.on || this.streakOn()) { setTimeout(() => this.hint(text, ms), 900); return; }
    // (Nor over a fight: the fight film, 4 Dec, had a toast, a card, a hint and a KO on one frame. It waits a few
    // seconds for him to stop swinging, and if he hasn't by then it was not worth saying.)
    // (Unless it is about the fight: what a raised guard means is no use once the fight is over.)
    if (urgent) this.hintHold = performance.now() + ms;
    else if (performance.now() < this.hintHold) { setTimeout(() => this.hint(text, ms), 1000); return; } // (not over the urgent one)
    if (this.hands?.fighting && !urgent) { const n = (this.hintWaits.get(text) ?? 0) + 1; this.hintWaits.set(text, n); if (n <= 5) setTimeout(() => this.hint(text, ms), 900); else this.hintWaits.delete(text); return; }
    this.hintWaits.delete(text);
    const h = $("hint");
    h.hidden = false; h.textContent = text.charAt(0).toUpperCase() + text.slice(1) + (/[.!?]$/.test(text) ? "" : ".");
    clearTimeout(this.hintTimer);
    this.hintTimer = window.setTimeout(() => { h.hidden = true; }, ms);
  }

  /** "Skip to kick-off" (owner, 2 Dec): the clock is let go and the world runs at sixteen times its speed until
   *  the whistle, so that everything that has to happen first still happens (the visitors' coach, the lorry, whoever
   *  is after him). It stops by itself at kick-off, if he is grabbed, or at a tap. */
  skipping = false;
  /** The phase a skip runs through: before kick-off, or the half-time break. */
  skipPhase: string = "pre";
  htSkipped = false;
  koSkipped = false;
  powderSaid = false;
  skipToKickoff(): void {
    const m = this.s.match, ht = m?.phase === "break" && m.period === 1;
    if ((m?.phase !== "pre" && !ht) || this.skipping) return;
    // (In the story half-time lasts as long as the job does: skipping it ran the referee's fight at sixteen times speed. Film, 10 Dec.)
    if (ht && this.jobs) return;
    if (!ht) dispatch(this.w, { verb: "headin", actor: this.pc.id });
    this.skipPhase = ht ? "break" : "pre";
    $("skipStrap").firstChild!.textContent = ht ? "SKIPPING HALF-TIME" : "SKIPPING TO KICK-OFF";
    this.skipping = true;
    this.walkTo = null; this.pursue = null;
    this.setSpeed(16);
    const el = $("skipStrap"); el.hidden = false;
    // (A tap stops it for good; a tap on a call or a sheet that has come up over it is not that tap.)
    const stop = () => { const paused = ht && this.pausers().length > 0; this.stopSkip(); if (paused) this.htSkipped = false; };
    if (this.jobs && !ht) { this.skipStop = null; return; } // (the story's cut to kick-off: nothing to stop)
    window.addEventListener("pointerdown", stop, { once: true, capture: true });
    this.skipStop = () => window.removeEventListener("pointerdown", stop, true);
  }
  private skipStop: (() => void) | null = null;
  stopSkip(): void {
    if (!this.skipping) return;
    this.skipping = false; this.skipStop?.(); this.skipStop = null; this.quickSkip = false;
    $("skipStrap").hidden = true;
    // (Unless something has paused the world meanwhile, a call or a sheet: that pause is its own.)
    if (this.speed === 16) this.setSpeed(1);
  }
  /** Back to normal for a moment worth seeing, then back to the speed he chose (owner, 3 Dec: watching a coked
   *  side at 4x, it dropped to 1x at every blow on the referee and stayed there). Anything else that sets the
   *  speed, his own press included, cancels the return. */
  speedBack: { to: number; at: number } | null = null;
  /** The speed he picked with the buttons, sat down (1 until he picks another; standing up resets it). */
  chosenSpeed = 1;
  /** A moment worth seeing at normal speed lasts until then (the chosen speed waits for it). */
  holdNormalUntil = 0;
  dropSpeed(ms: number) {
    this.holdNormalUntil = Math.max(this.holdNormalUntil, performance.now() + ms);
    const to = this.speedBack?.to ?? this.speed;
    if (to <= 1 || to > 4) { if (this.speed > 1) this.setSpeed(1); return; }
    const at = Math.max(this.speedBack?.at ?? 0, performance.now() + ms);
    this.setSpeed(1);
    this.speedBack = { to, at };
    // (The button he pressed stays lit: it is still his speed, and it is coming back. The audit, 4 Dec: "pressing 4x
    // read back as 1x at once".)
    for (const o of [1, 2, 4]) $("sp" + o).setAttribute("aria-pressed", String(o === to));
  }
  setSpeed(n: number) {
    this.speedBack = null;
    if (n !== this.speed) crumb("speed", String(n));
    this.speed = n; this.stepper.timeScale = n;
    for (const o of [1, 2, 4]) $("sp" + o).setAttribute("aria-pressed", String(o === n));
  }

  // ---------- Actions ----------
  /** A buzz in the hand (Android phones; iPhones' browsers don't do it), for hits, buys, knockouts. */
  buzzOn = (() => { try { return localStorage.getItem("kd-buzz") !== "0"; } catch { return true; } })();
  buzz(ms: number | number[]) { if (!this.buzzOn) return; try { navigator.vibrate?.(ms); } catch { /* not supported */ } }
  /** Mini-games on (a menu switch; remembered). */
  miniOn = (() => { try { return localStorage.getItem("kd-mini") !== "0"; } catch { return true; } })();
  miniBusy = false; miniGen = 0;
  miniFor(a: Action): MiniKind | null {
    if (a.verb === "pickpocket") return "pocket";
    if (a.verb === "carjack") return "hotwire";
    if (a.verb === "drain" && !this.s.stadium!.flags.hatchOpen) return "jimmy";
    if (a.verb === "use" && a.target?.k === "item" && ["cooler_home", "cooler_away", "tea_urn"].includes(this.s.items[a.target.id]?.def)) return "pour";
    return null;
  }
  run(opt: Option | null) {
    if (!opt || !this.started) return;
    // The fiddly jobs are a quick touch beat first (if it would work at all).
    if (opt.action && this.miniOn && !(opt as { mini?: boolean }).mini && !this.miniBusy) {
      const kind = this.miniFor(opt.action);
      const { verb, ...rest } = opt.action;
      if (kind && possibleVerbs(this.w, rest).includes(verb)) {
        this.miniBusy = true;
        const was = this.speed || 1; this.setSpeed(0); this.closeRing();
        const gen = this.miniGen;
        void playMini(kind, (c, v) => this.audio.play(c as Clip, v ?? 1)).then((res) => {
          if (gen !== this.miniGen) return; // cleared away by Unstick: nothing more to do
          this.miniBusy = false; this.setSpeed(was);
          if (res === "fail") {
            this.buzz(80);
            if (kind === "pocket") { this.run({ ...opt, action: { ...opt.action!, arg: "botch" }, mini: true } as Option); return; }
            if (kind === "hotwire") { this.audio.play("car_alarm" as Clip, 0.7); this.hint("Wrong wires. The alarm's going off. Have another go."); return; }
            this.hint(kind === "pour" ? "You've poured half of it down your front. Steady hands. Again." : "The bolt won't shift. Have another go.");
            return;
          }
          this.run({ ...opt, action: res === "win" && kind === "pocket" ? { ...opt.action!, arg: "clean" } : opt.action, mini: true } as Option);
        });
        return;
      }
    }
    // Coke into a pipe: how much of the bag first (owner, 3 Dec: "ask you how much of the bag to put in there").
    // At a hatch: tap it, then choose what goes in (owner, 4 Dec). The sheet's own buttons come back here marked chosen.
    if (opt.action?.verb === "scheme" && /^special:put_(home|away)$/.test(opt.action.arg ?? "") && opt.action.amount === undefined && !(opt as { chosen?: boolean }).chosen && (pipeChoices(this.w, this.pc)?.items.length ?? 0) > 1) { this.openPipe(); return; }
    if (opt.action?.verb === "scheme" && opt.action.amount === undefined) { const dz = doseAsk(this.w, this.pc); if (dz && opt.action.arg === dz.arg) { this.openDose(dz); return; } }
    if (opt.sheet?.kind === "pipe") { this.goPipe(); return; }
    // (The story's one press: the whole bag down England's pipe, walked to the hatch if he isn't at it. jobs.ts.)
    if (opt.sheet?.kind === "plant" && opt.sheet.who === "pour") { const c = plantChoices(this.w, this.pc)?.[0].items.find((x) => x.def === "powder"); if (c) this.plantPut(c.arg, "powder", "home", c.lines ?? 4, Math.min(4, c.lines ?? 4)); return; }
    if (opt.sheet?.kind === "plant" || opt.sheet?.kind === "balls") { this.goStation(opt.sheet.kind); return; }
    if (opt.sheet?.kind === "scope") { this.enterScope(); return; }
    if (opt.sheet?.kind === "phone") { this.openPhone(); return; }
    if (opt.sheet) { const k = opt.sheet.kind; k === "shop" ? this.openShop(opt.sheet.who, true) : k === "bet" ? (this.greet(opt.sheet.who), this.openBet()) : k === "report" ? this.openReport() : k === "loot" ? this.openLoot(opt.sheet.who) : this.openBribe(opt.sheet.who); return; }
    if (opt.action) {
      const before = this.pc.seated;
      const r = dispatch(this.w, opt.action);
      if (!r.ok && r.reason === "out of action" && (opt.action.verb === "strike" || opt.action.verb === "finish")) { this.buffered = { opt, at: performance.now() }; return; }
      if (!r.ok && r.reason === "off balance") return; // (his jab went into a guard: combat.ts. Said once, by the block.)
      if (!r.ok && r.reason) this.hint(r.reason);
      if (this.pc.seated !== before) { this.setZoom(); }
      if (this.sheetKind && this.sheetKind !== "more") this.closeSheet();
    }
  }
  throwNow() {
    const pc = this.pc;
    if (!pc.hand || !this.started) return;
    const ta = (this as any).throwAt as Actor | null;
    const act: Action = { verb: "throw", actor: pc.id, item: pc.hand };
    // At a man, with anything that is a weapon: thrown hard and flat, with his whole weight (see core/verbs.ts).
    const hard = !!ta && hasProp(this.s.items[pc.hand], "weapon");
    if (ta) Object.assign(act, aimThrow(pc, ta, hard));
    else { act.dirX = Math.cos(pc.facing); act.dirY = Math.sin(pc.facing); act.dist = 8; }
    // (Taken before it leaves his hand: a thrown bottle or brick goes with his arm over the top, not a jab.)
    const wb = hard ? this.weaponBlow() : null;
    const r = dispatch(this.w, act);
    if (!r.ok && r.reason) this.hint(r.reason);
    else if (hard) {
      // The throw itself: he goes with it, the picture jerks the way it went, and it leaves with a crack of air.
      const l = Math.hypot(act.dirX ?? 0, act.dirY ?? 0) || 1, dx = (act.dirX ?? 0) / l, dy = (act.dirY ?? 0) / l, now = performance.now();
      this.lunge.set(pc.id, { dx, dy, at: wb ? now - wb.ms * 0.4 : now, wb }); this.fp.punchAt = now;
      this.kick = { x: dx * 4, y: dy * 4 }; this.buzz(20);
      this.audio.play("whoosh", 1, { rate: 0.8 });
    }
  }

  // ---------- Health: nothing may leave the game stopped (see health.ts) ----------
  frameAt = performance.now(); beatAt = performance.now(); frameN = 0; fps = 0; stepFaults = 0;
  watch = new Watch();
  panel: Panel | null = null;
  static healthOn = false;
  startHealth(): void {
    // (Once for the page: a new match day makes a new world, not a new watch.)
    if (StadiumScene.healthOn) return;
    StadiumScene.healthOn = true;
    setTickSource(() => this.s?.tick ?? 0);
    earlyHealth();
    protectLoop(this.game.loop as never);
    this.panel = new Panel({ build: BUILD, live: () => this.healthState(), unstick: () => this.unstick(), old: earlier() });
    startBlackBox(() => { try { return this.healthState(); } catch { return {}; } });
    if (new URLSearchParams(location.search).has("diag")) this.panel.showStrip();
    (window as any).__health = { reports: allReports, state: () => this.healthState(), unstick: () => this.unstick() };
    // Phones take the sound away (a call, the lock screen): ask for it back when the page returns.
    // (And while it was away its timers slept: a call on screen has not stalled, it has been waiting too.)
    document.addEventListener("visibilitychange", () => { crumb("page", document.hidden ? "hidden" : "shown"); if (!document.hidden) { this.audio.wake(); const n = performance.now(); this.callMoved = n; if (this.callAt) this.callAt = n; } });
    // A frame request of the watch's own, apart from the engine's: if these come and the engine's do not, the
    // engine's loop has died; if neither comes, the browser is not giving frames to anybody.
    const beat = () => { this.beatAt = performance.now(); requestAnimationFrame(beat); };
    requestAnimationFrame(beat);
    let lastFrames = 0, lastAt = performance.now();
    // Its own timer, not the game's frames: it has to work when the frames have stopped.
    window.setInterval(() => {
      const now = performance.now();
      if (now - lastAt >= 900) { this.fps = Math.round(((this.frameN - lastFrames) * 1000) / (now - lastAt)); lastFrames = this.frameN; lastAt = now; }
      let found: Finding[] = [];
      try { found = this.watch.check(now, this.healthProbe(now)); for (const f of found) this.healthFix(f); }
      catch (e) { report("error", `health: ${e instanceof Error ? e.message : String(e)}`, {}, e); }
      const n = allReports().length;
      this.panel?.setStrip(`${BUILD.slice(5, 16)} t${this.s?.tick ?? 0} x${this.speed} ${this.fps}fps ${this.pausers().join("+") || "-"} snd:${this.audio.ctx?.state ?? "off"}${this.audio.stalled ? "!" : ""} faults:${n}${sentryOn() ? "" : " (kept on phone)"}`, n > 0);
    }, 500);
  }
  /** What is on screen and entitled to hold the game still. Judged by what is really showing, not by the
   *  flags (a flag left set with nothing on screen is exactly the fault being looked for). */
  pausers(): string[] {
    const out: string[] = [];
    const shown = (el: Element | null) => !!el && el.isConnected && el.getClientRects().length > 0;
    if (this.sheetKind && StadiumScene.PAUSING.has(this.sheetKind) && shown($("sheet"))) out.push(`sheet:${this.sheetKind}`);
    if (shown(document.querySelector("#app > .call"))) out.push("call");
    if (shown(document.querySelector("#app > .mini"))) out.push("mini");
    if (this.drain?.open && shown(this.drain.host)) out.push("drain");
    if (shown(document.getElementById("ptReport"))) out.push("report");
    if (this.ring) out.push("ring");
    return out;
  }
  healthProbe(now: number) {
    const st = this.s?.stadium;
    return {
      visible: !document.hidden, playing: this.started && !!st && !st.ending,
      frameAt: this.frameAt, browserFrames: now - this.beatAt < 1000, tick: this.s?.tick ?? 0, speed: this.ring || this.replay.on ? 0 : this.speed, pausers: this.replay.on ? ["replay"] : this.pausers(),
      callAge: this.callOn && this.callAt ? now - this.callAt : 0, callIdle: this.callOn && this.callAt ? now - this.callMoved : 0,
      scene: this.sceneOn, cine: !!this.cine,
    };
  }
  /** Everything worth knowing about right now, for a report and for the panel. Small and plain. */
  healthState(): Record<string, unknown> {
    const s = this.s, st = s?.stadium, pc = this.pc, now = performance.now();
    return {
      tick: s?.tick ?? 0, speed: this.speed, fps: this.fps, frameAge: Math.round(now - this.frameAt), started: this.started,
      pausers: this.pausers(), pausedFrom: this.pausedFrom, sheet: this.sheetKind, call: this.callOn, mini: this.miniBusy, drain: !!this.drain?.open,
      scene: this.sceneOn, cine: !!this.cine, hitStop: Math.max(0, Math.round(this.hitStopUntil - now)),
      heat: st?.flags.heatMode ?? 0, pursuers: this.pursuers.length, held: !!pc?.heldBy, hidden: pc?.hiddenIn ?? null, custody: !!st?.custody, ending: st?.ending ? st.ending.title : null,
      phase: s?.match?.phase, "3d": !!this.stage, gfx: this.gfxNote || "ok", sound: this.audio.ctx?.state ?? "off", soundStalled: this.audio.stalled,
      hiddenPage: document.hidden, reports: sentryOn() ? "sent" : "kept on phone",
    };
  }
  /** Put right what the watch found, and record it (with the state as it was found). */
  healthFix(f: Finding): void {
    const state = this.healthState();
    if (f.kind === "loop") restartLoop(this.game.loop as never);
    else if (f.kind === "pause") this.freeClock();
    else if (f.kind === "sim") { this.stopSkip(); this.hitStopUntil = 0; this.reflexUntil = 0; this.slowUntil = 0; this.stepper = new Stepper(); this.stepper.timeScale = this.speed; } // (a skip that is not stepping hands the clock back to the stepper)
    else if (f.kind === "call") { for (const el of Array.from(document.querySelectorAll<HTMLElement>("#app > .call"))) this.endCall(el); this.callOn = false; this.freeClock(); }
    else if (f.kind === "scene") this.endScene();
    report(f.kind, f.msg, state);
    // He should know it happened (and that there is something to send), in one short line.
    if (this.started) this.hint("Jammed. Freed. The report's in the menu");
  }
  /** The clock is stopped and nothing is holding it: start it at the speed it was going before. */
  freeClock(): void {
    const sp = this.pausedFrom ?? this.drainFrom ?? 1;
    this.pausedFrom = null; if (!this.drain?.open) this.drainFrom = null;
    if (!document.querySelector("#app > .mini")) this.miniBusy = false;
    if (this.speed === 0) this.setSpeed(sp || 1);
  }
  endScene(): void { this.sceneQ = []; this.sceneOn = false; this.cine = null; document.body.classList.remove("cine", "scene"); this.roomSnap = true; this.markCutEnd(); }
  /** Where Grozz stood when a cut-away ended: the action prompt waits until he moves (or eight seconds), so the
   *  line the cut-away left on screen is the only writing there. (Critic, 3 Dec.) */
  cutEnd: { at: number; x: number; y: number } | null = null;
  markCutEnd(): void { const pc = this.pc; this.cutEnd = pc ? { at: performance.now(), x: pc.x, y: pc.y } : null; }
  afterCut(): boolean {
    const c = this.cutEnd, pc = this.pc;
    if (!c || !pc) return false;
    if (performance.now() - c.at > 8000 || Math.hypot(pc.x - c.x, pc.y - c.y) > 0.6) { this.cutEnd = null; return false; }
    return true;
  }
  /** The button in Diagnostics: let go of everything that could be holding the game, whatever it is. */
  unstick(): void {
    const state = this.healthState();
    for (const el of Array.from(document.querySelectorAll<HTMLElement>("#app > .call"))) this.endCall(el);
    for (const el of Array.from(document.querySelectorAll<HTMLElement>("#app > .mini"))) el.remove();
    this.callOn = false; this.miniBusy = false; this.miniGen++;
    if (this.drain?.open) this.drain.close();
    if (this.sheetKind) this.closeSheet();
    this.endScene();
    this.hitStopUntil = 0; this.reflexUntil = 0; this.slowUntil = 0; this.stepper = new Stepper();
    this.pausedFrom = null; this.setSpeed(1);
    this.audio.wake();
    restartLoop(this.game.loop as never);
    report("unstick", "unstuck by hand from Diagnostics", state);
  }

  // ---------- Sheets ----------
  /** Rummaging in the bag, changing, on the phone: the world waits (the speed it was going at comes back after). */
  static readonly PAUSING = new Set(["plan", "menu", "notebook", "goback", "settings", "bag", "wardrobe", "phone", "jobs"]);
  /** The pause menu and the sheets off it. */
  static readonly MENUS = new Set(["menu", "notebook", "goback", "settings"]);
  pausedFrom: number | null = null;
  sheet(kind: string, html: string, close = true) {
    this.closeRing();
    if (StadiumScene.PAUSING.has(kind)) { if (this.pausedFrom === null && this.speed !== 0) { this.pausedFrom = this.speed; this.setSpeed(0); } }
    else this.unpauseSheet();
    const el = $("sheet");
    el.dataset.kind = kind;
    this.sheetKind = kind; crumb("sheet", kind); $("ideaChip").style.visibility = "hidden";
    el.innerHTML = html + (close ? `<button class="close" data-close="1">Close</button>` : "");
    el.hidden = false;
  }
  closeSheet() { if (this.sheetKind) crumb("sheet", "closed"); $("sheet").hidden = true; this.sheetKind = null; this.unpauseSheet(); }
  unpauseSheet() { if (this.callOn) return; if (this.pausedFrom !== null) { const sp = this.pausedFrom; this.pausedFrom = null; this.setSpeed(sp); } }

  /** How you get into the stands, made obvious (real grounds: big block letters at every vomitory,
   *  a colour per stand, light from the pitch at the end of the tunnel). Each gangway gets a pool of
   *  floodlight spilling onto the concourse, a painted block panel and arrow, and an aisle of steps
   *  running up through the seats. */
  drawWayfinding(g: Phaser.GameObjects.Graphics) {
    const P = this.P, away = this.s.match!.teams[1];
    const awayCol = away.colour === 0xf4f4f4 || away.colour === 0xffffff ? away.colour2 ?? 0x888888 : away.colour;
    const ways: { x: number; y: number; code: string; col: number; dir: "n" | "w" | "e"; aisle: [number, number, number, number] }[] = [
      { x: -22, y: 38.3, code: "S1", col: 0xc8102e, dir: "n", aisle: [-22.8, 28, 1.6, 10] },
      { x: 0, y: 38.3, code: "S2", col: 0xc8102e, dir: "n", aisle: [-0.8, 28, 1.6, 10] },
      { x: 22, y: 38.3, code: "S3", col: 0xc8102e, dir: "n", aisle: [21.2, 28, 1.6, 10] },
      { x: -50.3, y: 0, code: "W", col: 0x1b4fd0, dir: "w", aisle: [-50, -0.8, 9, 1.6] },
      { x: 50.3, y: 0, code: "E", col: awayCol, dir: "e", aisle: [41, -0.8, 9, 1.6] },
    ];
    // Outside: yellow queue lanes painted up to each turnstile and big chevrons pointing in, so the
    // way in reads from across the plaza.
    for (const t of SPOTS.turnstiles) {
      g.fillStyle(0xf2c94c, 0.85);
      g.fillRect(...P.rect(t.x - 1.3, 45.2, 0.12, 4.6)); g.fillRect(...P.rect(t.x + 1.18, 45.2, 0.12, 4.6));
      for (let k = 0; k < 3; k++) {
        const cy = 46.2 + k * 1.25;
        g.fillTriangle(P.sx(t.x, cy), P.sy(t.x, cy), P.sx(t.x - 0.7, cy + 0.7), P.sy(t.x - 0.7, cy + 0.7), P.sx(t.x + 0.7, cy + 0.7), P.sy(t.x + 0.7, cy + 0.7));
        g.fillStyle(0x3a3d42, 1).fillTriangle(P.sx(t.x, cy + 0.35), P.sy(t.x, cy + 0.35), P.sx(t.x - 0.45, cy + 0.8), P.sy(t.x - 0.45, cy + 0.8), P.sx(t.x + 0.45, cy + 0.8), P.sy(t.x + 0.45, cy + 0.8));
        g.fillStyle(0xf2c94c, 0.85);
      }
    }
    for (const wy of ways) {
      // The aisle: bare concrete steps up through the seats.
      const [ax, ay, aw, ah] = wy.aisle;
      g.fillStyle(0x8d9096, 1).fillRect(...P.rect(ax, ay, aw, ah));
      g.fillStyle(0x5d6066, 1);
      if (aw < ah) for (let y = ay + 0.55; y < ay + ah; y += 1.1) g.fillRect(...P.rect(ax, y, aw, 0.12));
      else for (let x = ax + 0.55; x < ax + aw; x += 1.1) g.fillRect(...P.rect(x, ay, 0.12, ah));
      g.fillStyle(0xf2c94c, 0.9);
      if (aw < ah) { g.fillRect(...P.rect(ax, ay, 0.1, ah)); g.fillRect(...P.rect(ax + aw - 0.1, ay, 0.1, ah)); }
      else { g.fillRect(...P.rect(ax, ay, aw, 0.1)); g.fillRect(...P.rect(ax, ay + ah - 0.1, aw, 0.1)); }
      // Floodlight from the pitch, spilling out of the gangway.
      const lx = wy.dir === "n" ? wy.x : wy.x + (wy.dir === "w" ? -1.6 : 1.6), ly = wy.dir === "n" ? wy.y + 1.4 : wy.y;
      const im = this.add.image(Math.round(P.sx(lx, ly)), Math.round(P.sy(lx, ly)), "glow").setDepth(0.62).setTint(0xeaffd8).setBlendMode(Phaser.BlendModes.ADD);
      im.setDisplaySize((wy.dir === "n" ? 7 : 5) * P.S, (wy.dir === "n" ? 4 : 8) * P.S).setAlpha(1);
      const im2 = this.add.image(im.x, im.y, "glow").setDepth(0.62).setTint(0xfff6d0).setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(im.displayWidth * 0.6, im.displayHeight * 0.6);
      this.groundTiles.push(im2 as unknown as Phaser.GameObjects.TileSprite);
      this.groundTiles.push(im as unknown as Phaser.GameObjects.TileSprite);
      // A painted block panel on the concourse floor, and chevrons pointing the way in.
      const px = wy.dir === "n" ? wy.x : wy.x + (wy.dir === "w" ? -2.6 : 2.6), py = wy.dir === "n" ? wy.y + 2.9 : wy.y;
      g.fillStyle(0x000000, 0.5).fillRect(...P.rect(px - 1.85, py - 0.85, 3.7, 1.7));
      g.fillStyle(wy.col, 0.95).fillRect(...P.rect(px - 1.75, py - 0.75, 3.5, 1.5));
      this.labels.push(this.add.text(P.sx(px, py), P.sy(px, py), wy.code, { fontFamily: '"Barlow Condensed", "Arial Narrow", sans-serif', fontSize: "22px", fontStyle: "800", color: "#ffffff" } as Phaser.Types.GameObjects.Text.TextStyle)
        .setOrigin(0.5).setResolution(Math.ceil(DPR * 2)).setDepth(1).setShadow(2, 2, "#000000", 0, false, true).setScale(1.3));
      g.fillStyle(0xffffff, 0.75);
      for (let k = 0; k < 2; k++) {
        if (wy.dir === "n") { const cy = py + 1.3 + k * 0.9; g.fillTriangle(P.sx(px - 0.7, cy), P.sy(px, cy + 0.45), P.sx(px + 0.7, cy), P.sy(px, cy + 0.45), P.sx(px, cy), P.sy(px, cy - 0.2)); }
        else { const s2 = wy.dir === "w" ? 1 : -1, cx = px + s2 * (1.9 + k * 0.9); g.fillTriangle(P.sx(cx + s2 * 0.45, py - 0.7), P.sy(0, py - 0.7), P.sx(cx + s2 * 0.45, py + 0.7), P.sy(0, py + 0.7), P.sx(cx - s2 * 0.2, py), P.sy(0, py)); }
      }
    }
    // What's where, along the concourse.
    const big = (t: string, x: number, y: number) => this.labels.push(this.add.text(P.sx(x, y), P.sy(x, y), t, { fontFamily: '"Barlow Condensed", "Arial Narrow", sans-serif', fontSize: "13px", fontStyle: "800", color: "#ffffff", letterSpacing: 1.5 } as Phaser.Types.GameObjects.Text.TextStyle)
      .setOrigin(0.5).setAlpha(0.8).setResolution(Math.ceil(DPR * 2)).setDepth(1));
    big("SOUTH STAND  ▲  BLOCKS S1 · S2 · S3", -11, 43.4);
    big(`AWAY · ${away.name.toUpperCase()}`, 53, 5.2);
    big("WEST END", -53, 5.2);
  }

  /** The radar: walls and stewards within 26 m, their eyelines, you in the middle. Under it, the heat. */
  radarUntil = 0;
  drawRadar() {
    const box = $("radarBox"), pc = this.pc, s = this.s, st = s.stadium!;
    // Only while somebody's after you (and a few seconds after): otherwise it's one more thing on screen.
    // Only when it matters: they're after you, or you're hiding from them (or Instinct).
    const hot = ((st.flags.heatMode ?? 0) >= 3 && !st.custody) || this.instinct;
    if (hot) this.radarUntil = performance.now() + 4000;
    const hide = !this.started || this.inCab() || !!this.fp?.on || performance.now() > this.radarUntil;
    if (box.hidden !== hide) box.hidden = hide;
    if (hide || !pc) return;
    // Sit just under the top bar, whatever shape it has wrapped to.
    const topB = $("top").getBoundingClientRect().bottom;
    if (Math.abs(topB + 8 - (this.radarTop ?? 0)) > 1) { this.radarTop = topB + 8; box.style.top = `${this.radarTop}px`; }
    const cv = $("radar") as HTMLCanvasElement, px = Math.round(96 * DPR);
    if (cv.width !== px) { cv.width = cv.height = px; }
    const c = cv.getContext("2d")!, R = px / 2, RANGE = 26, k = R / RANGE;
    const mode = st.flags.heatMode ?? 0;
    const sx = (x: number) => R + (x - pc.x) * k, sy = (y: number) => R + (y - pc.y) * k;
    c.save();
    c.clearRect(0, 0, px, px);
    c.beginPath(); c.arc(R, R, R, 0, Math.PI * 2); c.clip();
    c.fillStyle = mode === 4 ? "#3a0d10" : mode === 3 ? "#3a3008" : "#0d2418"; c.fillRect(0, 0, px, px);
    // Rings.
    c.strokeStyle = "rgba(160,255,190,0.12)"; c.lineWidth = DPR;
    for (const r of [R / 3, (2 * R) / 3]) { c.beginPath(); c.arc(R, R, r, 0, Math.PI * 2); c.stroke(); }
    // Walls.
    c.fillStyle = "rgba(190,230,200,0.55)";
    for (const wl of SOLID) {
      if (wl.prop || wl.x > pc.x + RANGE || wl.x + wl.w < pc.x - RANGE || wl.y > pc.y + RANGE || wl.y + wl.h < pc.y - RANGE) continue;
      c.fillRect(sx(wl.x), sy(wl.y), Math.max(DPR, wl.w * k), Math.max(DPR, wl.h * k));
    }
    // Stewards and police: a dot and a cone where they're looking, coloured by what they're up to.
    for (const id in s.actors) {
      const a = s.actors[id], n = a.npc;
      if (!n || a.hiddenIn || a.dead || !(isSecurityJob(n.job) || n.job === "armed") || Math.abs(a.x - pc.x) > RANGE + 4 || Math.abs(a.y - pc.y) > RANGE + 4) continue;
      const down = a.downUntil > s.tick;
      const hot = n.target === pc.id && (n.mode === "chase" || n.mode === "approach" || n.mode === "escort");
      const col = down ? "#777" : hot ? "#ff3b3b" : n.target === pc.id && n.mode !== "routine" ? "#ffd23f" : n.job === "police" || n.job === "armed" ? "#59a8ff" : "#7dffa8";
      const x = sx(a.x), y = sy(a.y);
      if (!down) {
        const range = (n.job === "pitchsteward" || n.job === "police" ? 22 : 14) * k * 0.55;
        c.fillStyle = col === "#ff3b3b" ? "rgba(255,59,59,0.28)" : col === "#ffd23f" ? "rgba(255,210,63,0.25)" : "rgba(125,255,168,0.16)";
        c.beginPath(); c.moveTo(x, y); c.arc(x, y, range, a.facing - 0.6, a.facing + 0.6); c.closePath(); c.fill();
      }
      c.fillStyle = col; c.beginPath(); c.arc(x, y, 3.2 * DPR, 0, Math.PI * 2); c.fill();
    }
    // Out of sight and they're searching: the zone they're combing, a pulsing ring round where they
    // last saw you (GTA's search area). Get outside it and stay out.
    if (mode === 3) {
      const seen = Object.values(s.actors).map((a) => a.npc?.target === pc.id ? a.npc.lastSeen : undefined).filter((q): q is { x: number; y: number; t: number } => !!q);
      if (seen.length) {
        const lx = seen.reduce((t, q) => t + q.x, 0) / seen.length, ly = seen.reduce((t, q) => t + q.y, 0) / seen.length, pulse = 0.5 + 0.5 * Math.sin(performance.now() / 180);
        c.strokeStyle = `rgba(255,210,63,${0.5 + 0.4 * pulse})`; c.lineWidth = 2 * DPR; c.setLineDash([4 * DPR, 3 * DPR]);
        c.beginPath(); c.arc(sx(lx), sy(ly), 9 * k, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
        c.fillStyle = `rgba(255,210,63,${0.08 + 0.06 * pulse})`; c.fill();
      }
    }
    // You.
    c.translate(R, R); c.rotate(pc.facing);
    c.fillStyle = "#ffffff"; c.beginPath(); c.moveTo(6 * DPR, 0); c.lineTo(-4 * DPR, 4 * DPR); c.lineTo(-4 * DPR, -4 * DPR); c.closePath(); c.fill();
    c.restore();
    // The heat: a label (with the countdown while you're out of sight) and five stars.
    const lbl = $("heatLbl"), heat = st.flags.heat ?? 0;
    const evade = st.flags.evadeUntil ? Math.max(0, (st.flags.evadeUntil - s.tick) / 60) : 0, caution = Math.max(0, ((st.flags.cautionUntil ?? 0) - s.tick) / 60);
    // One thing on screen, three states (the report: "collapse the exposed representation"): they've
    // clocked you; they're after you; they've lost sight of you and you need to stay hidden. The words
    // for how bad it is only come up when it's serious.
    void caution;
    // (The story: the stars by his money say it. No word under the radar.)
    const text = this.jobs ? "" : mode === 4 ? "Wanted" : mode === 3 ? `Hide ${Math.ceil(evade)}` : mode >= 1 ? "Seen" : "";
    if (lbl.textContent !== text) lbl.textContent = text;
    const cls = mode === 4 ? "alert" : mode === 3 ? "evasion" : mode >= 1 ? "caution" : "";
    if (lbl.className !== cls) lbl.className = cls;
    const stars = heat >= 4 && !this.jobs ? `<b class="lv4">${heat >= 5 ? "Armed police" : "Major incident"}</b>` : "";
    if (this.starsHtml !== stars) { this.starsHtml = stars; $("stars").innerHTML = stars; }
    // Like GTA's: no stars on screen until you're wanted.
    const hb = $("heat"); if (hb.hidden !== (!heat && !text)) hb.hidden = !heat && !text;
  }
  radarTop?: number;
  starsHtml = "";

  /** The person under a point on the ground (in metres), standing or down. */
  /** A tap, as far across and up the screen from something at (ox, oy) as it would have been in the flat view.
   *  (In 3D the ground is foreshortened and turned, so a tap on the top of a picture lands a long way "behind" it.) */
  tapRel(gx: number, gy: number, ox: number, oy: number): [number, number] {
    const c = this.P.cam3;
    if (!c) return [gx, gy];
    const dx = gx - ox, dy = gy - oy;
    return [ox + c.cy * dx - c.sy * dy, oy + (c.sy * dx + c.cy * dy) * c.sp];
  }
  personAt(gx: number, gy: number): Actor | null {
    // On the person, not near them: in a crowd a loose radius meant every tap to walk opened someone's
    // actions instead.
    let best: Actor | null = null, bd = 0.85;
    for (const id in this.s.actors) {
      const a = this.s.actors[id];
      if (a.id === this.pc.id || a.hiddenIn || a.npc?.job === "dog") continue;
      const [tx, ty] = this.tapRel(gx, gy, a.x, a.y), d = Math.hypot(a.x - tx, a.y - ty);
      if (d < bd) { bd = d; best = a; }
    }
    return best;
  }

  personItems: { label: string; kind: string; item?: string; arg?: string; id: string }[] = [];

  /** Tapped someone: everything you could do to them, whatever's in your pockets. Pick one and he walks over and does it. */
  /** Tapped someone: a ring of icon buttons round them. Attack does the sensible thing (what's in your
   *  hand; a choke if he's turned away; else a punch); hold it for the variations: punch, haymaker,
   *  takedown, any weapon in your pockets. Down people get pockets, drag, stamp, radio, knife work. */
  ring: { id: string; items: RingItem[]; sub: boolean } | null = null;
  openPerson(id: string, sub = false, all = false) {
    if (performance.now() - this.pinchAt < 400) return;
    const s = this.s, pc = this.pc, a = s.actors[id];
    if (!a || !pc || !this.started) return;
    // Watching from the stands: a footballer's card, not a menu.
    if (a.fb && pc.seated) { this.playerCard(a); return; }
    const down = incapacitated(this.w, a), out: RingItem[] = [];
    const n = a.npc, mine = [pc.hand, ...pc.pockets].filter((x): x is string => !!x).map((x) => s.items[x]).filter(Boolean);
    const ico = (def: string) => (ICONS.has(def) ? assetURL(`icons/${def}.png`) : "");
    const act = (k: string) => assetURL(`icons/act_${k}.png`);
    if (sub) {
      out.push({ label: "Punch", icon: act("attack"), kind: "punch" }, { label: "Haymaker", icon: act("haymaker"), kind: "haymaker" });
      if (!a.fb) out.push({ label: "Choke", icon: act("takedown"), kind: "takedown" });
      for (const it of mine) if (hasProp(it, "weapon")) out.push({ label: hasProp(it, "sharp") ? "Stab" : it.def === "bottle" || it.def === "pint_glass" ? "Glass" : it.def === "chair" ? "Chair" : itemName(it).split(" ").slice(-1)[0], icon: ico(it.def), kind: "weapon", item: it.id });
      out.push({ label: "Back", icon: "", glyph: "‹", kind: "back" });
    } else if (!down) {
      // A shopkeeper's first thing is the shop (whatever they've got to tell you, they tell you over
      // the counter), so Buy is the big button and there's no separate Talk.
      out.push({ label: "Attack", icon: act("attack"), kind: "attack", main: !n?.shop });
      if (n && !n.shop && hasWord(this.w, pc, a)) out.push({ label: "Talk", icon: act("talk"), kind: "talk" });
      if (n && n.job !== "player" && n.job !== "official" && !n.shop) out.push({ label: "Pickpocket", icon: act("pickpocket"), kind: "pickpocket" });
      const why = bribeWhy(this.w, pc, a);
      if (pc.money > 0 && why) out.push({ label: why === "snitch" ? "Pay off" : why === "ticket" ? "Buy ticket" : "Bribe", icon: act("money"), kind: "bribe" });
      if (pc.hand && can(s.items[pc.hand], "throw")) out.push({ label: "Throw", icon: act("throw"), kind: "throw" });
    } else {
      // (The taking is the big one while there is anything to take: his pockets, what he dropped, his notes, in one.)
      const pile = hasPile(this.w, a);
      if (pile) out.push({ label: "Take all", icon: act("search"), kind: "loot", main: true });
      if (!a.splat) out.push({ label: "Stamp", icon: act("stamp"), kind: "stamp", main: !pile });
      out.push({ label: "Drag", icon: act("drag"), kind: "drag" });
      if (hasRadio(this.w, pc)) out.push({ label: "Radio", icon: ico("radio"), kind: "radio" });
      if (a.dead && mine.some((it) => hasProp(it, "sharp"))) out.push({ label: "Face", icon: ico("face"), kind: "flay", arg: "face" }, { label: "Hands", icon: ico("hands"), kind: "flay", arg: "hands" });
    }
    // Everything else you could do to them (the dog, a ticket to show, something to give or plant,
    // a shop, a bet, an arrest): worked out as if you were stood next to them.
    if (!sub) for (const o of this.optionsFor(a)) {
      if (n?.shop && !down && (o.label === "Buy" || o.label === "Bet")) { out.unshift({ ...o, main: !out.some((x) => x.main && x.kind === "opt") }); continue; }
      out.push(o);
    }
    if (n?.shop && !down && !out.some((x) => x.main)) out[0].main = true;
    // The best few, not everything (touch the world first, choose verbs second): the most relevant
    // thing is the big one (Buy at a shop, a ticket at the gate, otherwise Talk; Attack only when
    // there's a fight on), three more round it, and "…" for the rest.
    // The report: the main action and "two smaller alternatives, only if relevant"; "…" for the rest.
    if (!sub && !down && !all && out.length > 3) {
      const fight = this.fightOn();
      const score = (x: RingItem) => x.kind === "opt" ? (n?.shop && (x.label === "Buy" || x.label === "Bet") ? 95 : 48 + (x.opt?.priority ?? 0) / 10)
        : x.kind === "attack" ? (fight ? 100 : 30) : x.kind === "talk" ? 60 : x.kind === "bribe" ? 46 : x.kind === "pickpocket" ? 26 : x.kind === "throw" ? (fight ? 40 : 18) : 20;
      const ranked = out.map((x) => ({ x, sc: score(x) })).sort((p1, p2) => p2.sc - p1.sc).map((r) => r.x);
      for (const x of ranked) x.main = false;
      ranked[0].main = true;
      out.length = 0;
      out.push(...ranked.slice(0, 3), { label: "More", icon: "", glyph: "…", kind: "more" });
    } else if (!sub && !down && !all && !this.fightOn()) {
      // Few enough to show them all; still, Talk leads unless it's a fight.
      const t = out.find((x) => x.kind === "talk"), att = out.find((x) => x.kind === "attack");
      if (t && att?.main) { att.main = false; t.main = true; }
    }
    this.closeRing();
    this.ring = { id, items: out, sub };
    const el = document.createElement("div"); el.id = "ring";
    const who = document.createElement("div"); who.className = "who";
    who.textContent = `${personName(a)}${a.dead ? " · dead" : down ? " · out cold" : ""}${this.pursue && !sub ? " · then…" : ""}`;
    const meter = document.createElement("i"); meter.className = "eye"; who.appendChild(meter);
    el.appendChild(who);
    out.forEach((it, i) => {
      const b = document.createElement("button");
      b.className = `rb${it.main ? " main" : ""}${it.kind === "attack" ? " atk" : ""}`;
      b.innerHTML = `${it.icon ? `<img src="${it.icon}" alt="">` : `<b style="font:800 26px/1 var(--display);color:#fff">${it.glyph ?? "?"}</b>`}<span>${esc(it.label)}</span>`;
      b.style.animationDelay = `${i * 18}ms`;
      // A tap does it; holding the main Attack fans out the variations.
      let held = 0, timer = 0;
      b.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        held = performance.now();
        if (it.kind === "attack") timer = window.setTimeout(() => { b.classList.add("charging"); this.audio.play("tap", 0.6); this.openPerson(id, true); }, 320);
      });
      b.addEventListener("pointerup", (e) => {
        e.stopPropagation();
        clearTimeout(timer);
        if (!held || !this.ring || this.ring.id !== id || this.ring.items !== out) return;
        held = 0;
        this.audio.play("tap", 0.6);
        if (it.kind === "back") { this.openPerson(id); return; }
        if (it.kind === "more") { this.openPerson(id, false, true); return; }
        this.closeRing();
        if (it.kind === "opt") { this.setPursue({ id, kind: "opt", opt: it.opt, until: performance.now() + 15000, path: [], pathAt: 0 }); this.picked = id; return; }
        this.choosePerson({ id, kind: it.kind === "attack" ? this.smartAttack(a).kind : it.kind, item: it.kind === "attack" ? this.smartAttack(a).item : it.item, arg: it.arg });
      });
      b.addEventListener("pointercancel", () => clearTimeout(timer));
      el.appendChild(b);
    });
    // What the ring's main choice does, in a line over the whole fan of buttons (a lie says how it comes back on him).
    const rm = out.find((x) => x.main && x.opt)?.opt, ht = rm ? whatItDoes(this.w, this.pc, rm) : "";
    if (ht) { const says = document.createElement("div"); says.className = "says"; says.textContent = ht; el.appendChild(says); }
    $("app").appendChild(el);
    this.placeRing();
    // The world stands still while it's open, so the per-tick refresh won't come: put the main button, its line and
    // its neighbours away now (the ring's own main sits where it was).
    for (const k of ["act", "fightRow", "moreBtn"]) $(k).style.visibility = "hidden";
    $("actHint").hidden = true;
  }

  /** The context actions aimed at this person that the ring doesn't already have. */
  optionsFor(a: Actor): RingItem[] {
    const pc = this.pc, save = { x: pc.x, y: pc.y, f: pc.facing };
    pc.x = a.x + Math.cos(a.facing) * 1.1; pc.y = a.y + Math.sin(a.facing) * 1.1; pc.facing = a.facing + Math.PI;
    let opts: Option[] = [];
    try { opts = options(this.w, pc, a.id); } finally { pc.x = save.x; pc.y = save.y; pc.facing = save.f; }
    const DONE = new Set(["strike", "talk", "pickpocket", "finish", "drag", "radio", "flay", "loot"]);
    const act = (k: string) => assetURL(`icons/act_${k}.png`), ico = (def: string) => (ICONS.has(def) ? assetURL(`icons/${def}.png`) : "");
    const out: RingItem[] = [];
    for (const o of opts) {
      const tgt = o.action?.target?.k === "actor" ? o.action.target.id : o.sheet?.who;
      if (tgt !== a.id) continue;
      if (o.action && DONE.has(o.action.verb)) continue;
      if (o.sheet && (o.sheet.kind === "bribe" || o.sheet.kind === "loot")) continue;
      const v = o.action?.verb ?? o.sheet!.kind, it = o.action?.item ? this.s.items[o.action.item] : undefined;
      const [label, icon] =
        v === "sic" ? ["Set dog", act("dog")] : v === "give" ? ["Give", it ? ico(it.def) || act("give") : act("give")] : v === "plant" ? ["Plant", it ? ico(it.def) || act("pickpocket") : act("pickpocket")]
        : v === "show" ? ["Ticket", ico("ticket")] : v === "servicedog" ? ["Service dog", act("dog")] : v === "colleague" ? ["Vest", ico("hivis")] : v === "arrest" ? ["Arrest", act("cuffs")]
        : v === "lech" ? ["Leer", act("lech")] : v === "shop" ? ["Buy", act("coin")] : v === "bet" ? ["Bet", ico("betslip")] : v === "report" ? ["Tip off", ico("police_hat")]
        : v === "rule" ? ["Ruling", ico("whistle")] : v === "threaten" ? ["Lean on", act("haymaker")] : [o.label.split(" ").slice(0, 2).join(" "), ""];
      out.push({ label, icon, kind: "opt", opt: o, glyph: label.slice(0, 1) });
    }
    return out;
  }

  /** The sensible blow: whatever's in your hand; a choke if he's turned away from you; else a punch. */
  smartAttack(a: Actor): { kind: string; item?: string } {
    const pc = this.pc, held = pc.hand ? this.s.items[pc.hand] : undefined;
    if (held && hasProp(held, "weapon")) return { kind: "weapon", item: held.id };
    const away = Math.cos(Math.atan2(pc.y - a.y, pc.x - a.x) - a.facing) < 0.25;
    return { kind: !a.fb && away ? "takedown" : "punch" };
  }

  closeRing() {
    document.getElementById("ring")?.remove();
    if (!this.ring) return;
    this.ring = null;
    for (const k of ["act", "fightRow", "moreBtn"]) $(k).style.visibility = "";
  }

  /** Keep the ring round them as they move (and on screen). */
  placeRing() {
    const r = this.ring, el = document.getElementById("ring");
    if (!r || !el) return;
    const a = this.s.actors[r.id];
    if (!a || a.hiddenIn) { this.closeRing(); return; }
    const cam = this.cameras.main, P = this.P, rect = this.game.canvas.getBoundingClientRect();
    let x = rect.left + ((P.sx(a.x, a.y) - cam.worldView.x) * cam.zoom) / DPR;
    let y = rect.top + ((P.sy(a.x, a.y) - P.S * 0.9 - cam.worldView.y) * cam.zoom) / DPR;
    // All the actions live in one place, the thumb's corner, whatever you picked: the main one exactly
    // where the big button sits, the rest fanned out up and to the left of it. Only the name stays over
    // the person, so you can see who you've picked.
    const lefty = document.body.classList.contains("lefty");
    const ab = $("act").getBoundingClientRect();
    const ax = ab.width ? ab.left + ab.width / 2 : lefty ? 96 : window.innerWidth - 96;
    const ay = ab.height ? ab.top + ab.height / 2 : window.innerHeight - 150;
    const kids = [...el.querySelectorAll<HTMLElement>(".rb")];
    const mainB = kids.find((b) => b.classList.contains("main")) ?? kids[0], rest = kids.filter((b) => b !== mainB);
    if (mainB) { mainB.style.left = `${Math.round(ax)}px`; mainB.style.top = `${Math.round(ay)}px`; }
    rest.forEach((b, i) => {
      // A quarter circle from beside the main button round to above it; a second, wider arc if there are lots.
      const ring2 = i >= 3, k = ring2 ? i - 3 : i, m = ring2 ? rest.length - 3 : Math.min(3, rest.length);
      const rad = ring2 ? 215 : 128, t = m <= 1 ? 0.5 : k / (m - 1);
      const ang = Math.PI + t * (Math.PI / 2);
      const dx = Math.cos(ang) * rad * (lefty ? -1 : 1), dy = Math.sin(ang) * rad;
      b.style.left = `${Math.round(ax + dx)}px`; b.style.top = `${Math.round(ay + dy)}px`;
    });
    const says = el.querySelector<HTMLElement>(".says");
    if (says) {
      const top = Math.min(...kids.map((b) => parseFloat(b.style.top) - b.offsetHeight / 2));
      says.style.top = `${Math.round(top - 22)}px`;
      says.style.left = lefty ? "12px" : `${window.innerWidth - 12}px`;
      says.style.transform = lefty ? "translateY(-100%)" : "translate(-100%, -100%)";
    }
    const who = el.querySelector<HTMLElement>(".who")!;
    const meter = who.querySelector<HTMLElement>(".eye");
    if (meter) meter.style.width = `${Math.round(this.eyeMeter * 100)}%`;
    x = Math.max(70, Math.min(window.innerWidth - 70, x));
    y = Math.max(110, Math.min(window.innerHeight - 220, y));
    who.style.left = `${Math.round(x)}px`; who.style.top = `${Math.round(y - 34)}px`;
    // (Never over the name: then it goes above it.)
    if (says) {
      const a1 = says.getBoundingClientRect(), b1 = who.getBoundingClientRect();
      if (a1.left < b1.right && a1.right > b1.left && a1.top < b1.bottom && a1.bottom > b1.top) says.style.top = `${Math.round(b1.top - 6)}px`;
    }
  }

  /** Already on his way to do something: this one's next (and only this one). */
  setPursue(p: NonNullable<typeof this.pursue>) {
    if (this.pursue && this.pursue.id !== p.id && performance.now() < this.pursue.until) {
      this.nextPursue = { ...p, until: p.until + 15000 };
      this.hint(`Then: ${p.kind === "opt" ? p.opt?.label ?? "that" : p.kind} ${personName(this.s.actors[p.id])}.`);
    } else { this.pursue = p; this.nextPursue = null; }
  }

  choosePerson(m: { kind: string; item?: string; arg?: string; id: string }) {
    if (m.kind === "throw") { this.picked = m.id; (this as any).throwAt = this.s.actors[m.id]; this.throwNow(); return; }
    if (m.kind === "bribe" && Math.hypot(this.s.actors[m.id].x - this.pc.x, this.s.actors[m.id].y - this.pc.y) < 2.2) { this.openBribe(m.id); return; }
    this.setPursue({ id: m.id, kind: m.kind, item: m.item, arg: m.arg, until: performance.now() + 15000, path: [], pathAt: 0 });
    this.picked = m.id;
  }

  // ---------- Using things: tap the thing (quick slot, or Use… in the bag), then tap where ----------
  useMode: { item: string; until: number } | null = null;
  pendingUse: { item: string; x: number; y: number; until: number } | null = null;
  startUse(id: string) {
    const s = this.s, pc = this.pc, it = s.items[id];
    if (!it || !pc) return;
    if (pc.hand !== id) dispatch(this.w, { verb: "hold", actor: pc.id, item: id });
    this.closeRing();
    this.useMode = { item: id, until: performance.now() + 15000 };
    const el = $("useBanner");
    el.innerHTML = `${icon(it.def)}<span>Tap where to use the ${esc(itemName(it).toLowerCase())}</span><button data-nouse="1" aria-label="Cancel">✕</button>`;
    el.hidden = false;
    this.audio.play("tap", 0.5);
  }
  endUse() { this.useMode = null; $("useBanner").hidden = true; }
  /** Where they tapped, with the thing in hand: a person gets what that thing does to them (given,
   *  planted, shown, spiked); a place, he walks there and uses it; a missile flies there. */
  useAt(gx: number, gy: number, who: Actor | null) {
    const u = this.useMode!, s = this.s, it = s.items[u.item], now = performance.now();
    this.endUse();
    if (!it || it.loc.k === "gone") return;
    if (who && who.id !== this.pc.id) {
      const o = this.optionsFor(who).find((x) => x.kind === "opt" && x.opt?.action?.item === it.id);
      if (o?.opt) { this.setPursue({ id: who.id, kind: "opt", opt: o.opt, until: now + 15000, path: [], pathAt: 0 }); this.picked = who.id; return; }
      if (hasProp(it, "food") && s.stadium!.dog) { this.pendingUse = { item: it.id, x: who.x, y: who.y, until: now + 20000 }; this.setWalk(who.x, who.y); return; }
      if (hasProp(it, "throwable") || defOf(it).size === "small") { this.picked = who.id; (this as any).throwAt = who; this.throwNow(); return; }
      this.hint(`Nothing to do to them with the ${itemName(it).toLowerCase()}.`); return;
    }
    this.pendingUse = { item: it.id, x: gx, y: gy, until: now + 20000 };
    this.setWalk(gx, gy);
  }
  /** On the way to use something: once there (or within throwing distance of it), do it. */
  stepUse(): boolean {
    const u = this.pendingUse!, pc = this.pc, s = this.s, it = s.items[u.item], now = performance.now();
    if (!it || it.loc.k === "gone" || now > u.until || pc.heldBy) { this.pendingUse = null; return false; }
    const d = Math.hypot(u.x - pc.x, u.y - pc.y);
    const MISSILE = new Set(["brick", "fart_can", "flare", "bottle", "pint_glass"]);
    if (MISSILE.has(it.def) && d < 11 && d > 2.2) {
      this.walkTo = null; this.pendingUse = null; pc.moveX = pc.moveY = 0;
      if (pc.hand !== it.id) dispatch(this.w, { verb: "hold", actor: pc.id, item: it.id });
      const r = dispatch(this.w, { verb: "throw", actor: pc.id, item: it.id, dirX: (u.x - pc.x) / d, dirY: (u.y - pc.y) / d, dist: d });
      if (!r.ok && r.reason) this.hint(r.reason);
      return true;
    }
    if (this.walkTo && d > 1.6) { this.stepWalk(); return true; }
    this.walkTo = null; this.pendingUse = null; pc.moveX = pc.moveY = 0;
    const opts = options(this.w, pc, null);
    const fits = (o: Option) => !!o.action && (o.action.item === it.id || (o.action.verb === "smashwindow" && MISSILE.has(it.def)) || (o.action.verb === "drain" && it.def === "wrench"));
    const o = opts.find((x) => x.priority > 0 && fits(x)) ?? opts.find(fits);
    if (o) { this.run(o); return true; }
    if (hasProp(it, "food")) { dispatch(this.w, { verb: "drop", actor: pc.id, item: it.id }); return true; }
    if (MISSILE.has(it.def)) { dispatch(this.w, { verb: "throw", actor: pc.id, item: it.id, dirX: Math.cos(pc.facing), dirY: Math.sin(pc.facing), dist: 6 }); return true; }
    this.hint(`Nothing to use the ${itemName(it).toLowerCase()} on here.`);
    return true;
  }

  /** Tapped the ground: walk there, round whatever's in the way. */
  walkTo: { x: number; y: number; path: number[]; pathAt: number; until: number; blocked?: boolean; then?: { x: number; y: number; r: number; when?: () => boolean; go: () => void } } | null = null;
  /** Tap a contraption: walk up to it and do it (one tap, the Goose's grammar). */
  /** What's that? A tap on a thing says what it is (whatsthat.ts), in the ticker line, and he still walks there. */
  private lookShown = { id: "", at: 0 };
  private tapTold = false;
  /** Did the last whatsThat put a new card up (rather than find the one already showing)? And where to stand. */
  lookFresh = false;
  lookFront: { x: number; y: number } | null = null;
  /** A tap on the world (owner, 4 Dec: "audit the clicking things ... it also makes you walk to wherever you clicked
   *  (like you walk behind some things, it's awkward)"). Someone: their buttons. A thing, the first time: its card,
   *  and he stays put. The same thing again: he goes to the front of it, and a contraption is set off. The ground:
   *  he walks there. */
  tapWorld(gx: number, gy: number, hit: { who: Actor | null; act?: (() => void) | null } | null): void {
    // Sat down, a tap on the picture does nothing: one button gets him up (owner, 5 Dec: "any click on the screen when
    // the game is on makes you start running on pitch. Nope").
    if (this.pc?.seated) return;
    // (The two stations: one tap anywhere on either does it, no card first. Its sheet says what everything does.)
    { const st = !hit?.who ? this.stationAt(gx, gy) : null; if (st) { this.goStation(st); return; } }
    const look = !hit?.who ? this.whatsThat(gx, gy) : null, fresh = !!look && this.lookFresh;
    if (hit?.act) { hit.act(); return; }
    if (!hit && this.tapThing(gx, gy)) return;
    if (fresh) return;
    if (look && this.lookFront) { this.setWalk(this.lookFront.x, this.lookFront.y); return; }
    this.setWalk(gx, gy);
  }
  whatsThat(gx: number, gy: number): string | null {
    const pc = this.pc;
    if (!pc || pc.seated || this.inCab() || this.callOn) return null;
    let best: { l: Look; d: number } | null = null;
    for (const l of LOOKS) {
      const p = l.at(this.w);
      if (!p) continue;
      const [rx, ry] = this.tapRel(gx, gy, p.x, p.y);
      if (Math.abs(rx - p.x) > l.w / 2 + 0.6 || ry < p.y - l.h - 0.4 || ry > p.y + 1) continue;
      const d = Math.hypot(rx - p.x, ry - (p.y - l.h / 2));
      if (!best || d < best.d) best = { l, d };
    }
    this.lookFresh = false; this.lookFront = null;
    if (!best) return null;
    const now = performance.now(), at0 = best.l.at(this.w);
    // (Where to stand to deal with it: in front of it, not wherever on the picture the finger landed, which was
    // often behind it. Owner, 4 Dec.)
    if (at0) this.lookFront = { x: at0.x, y: at0.y + 1.1 };
    if (this.lookShown.id === best.l.id && now - this.lookShown.at < 5000) return best.l.id;
    this.lookFresh = true;
    this.lookShown = { id: best.l.id, at: now };
    if (this.curios) this.curios.add(best.l.id); // (and its idea won't come up again by itself)
    this.itemCardAt = now;
    // On the card things have when they're new (not the ticker line, which squeezes a long line into a column).
    this.log.push({ text: best.l.text, src: best.l.name });
    const el = $("itemCard");
    el.innerHTML = `<i class="bulb">?</i><div><b>${esc(best.l.name)}</b><span>${esc(best.l.text)}</span></div>`;
    el.hidden = false; el.classList.remove("in", "look"); void el.offsetWidth; el.classList.add("in", "look");
    (window as any).__look = best.l.id; // for scripted sessions
    this.lookedOnce = true; // (He has found it out for himself: the tip that says so is not shown.)
    clearTimeout(this.itemCardTimer); this.itemCardTimer = window.setTimeout(() => { el.hidden = true; el.classList.remove("look"); }, 8000);
    return best.l.id;
  }
  /** A contraption tapped: the first time, what it will set off (every action says what it does before it's done);
   *  again within a few seconds, he goes to it and does it. */
  rigArmed: { id: string; at: number } | null = null;
  rigTap(id: RigId): void {
    const pc = this.pc, now = performance.now(), at = RIGS[id].at();
    if (!this.rigArmed || this.rigArmed.id !== id || now - this.rigArmed.at > 6000) {
      this.rigArmed = { id, at: now };
      if (!this.lookFresh) this.hint(`${whatItDoes(this.w, pc, { label: "", priority: 1, action: { verb: "rig", actor: pc.id, arg: id } }) || RIGS[id].label + "."} Tap it again to do it`);
      return;
    }
    this.rigArmed = null;
    this.setWalk(at.x, at.y + 0.6);
    this.walkTo!.then = { x: at.x, y: at.y, r: RIGS[id].r - 0.3, go: () => { dispatch(this.w, { verb: "rig", actor: pc.id, arg: id }); this.audio.play("tap", 0.5); } };
  }
  tapThing(gx: number, gy: number): boolean {
    const pc = this.pc, s = this.s;
    if (!pc || pc.heldBy || pc.hiddenIn || pc.seated || this.inCab()) return false;
    // (A contraption is set off by the second tap, once its card has said what it does: never by a look.)
    for (const id of RIG_IDS) {
      const at = RIGS[id].at();
      // The picture stands up off its foot, so a tap on the top of it lands further up the screen.
      const [rx, ry] = this.tapRel(gx, gy, at.x, at.y);
      if (!rigReady(this.w, id) || Math.abs(rx - at.x) > 1.8 || ry < at.y - 3.2 || ry > at.y + 1.2) continue;
      this.rigTap(id);
      return true;
    }
    // The hydration plant: a tap on a hatch walks him to it and asks what goes in (owner, 4 Dec: "tap a hatch then
    // choose the item"). Only with something on him the machine takes, and once he has looked at the pipes.
    if (nearPlant(this.w, pc) || Math.hypot(gx - plantAt().cx, gy - plantAt().y1) < 6) {
      const sp = plantAt(), [rx, ry] = this.tapRel(gx, gy, sp.cx, sp.y1);
      if (Math.abs(rx - sp.cx) < (sp.x1 - sp.x0) / 2 + 0.3 && ry > sp.y1 - 3.2 && ry < sp.y1 + 1.1 && pipesKnown(this.w)) {
        const home = Math.abs(rx - sp.home.x) < Math.abs(rx - sp.away.x);
        const to = home ? sp.atHome : sp.atAway;
        this.setWalk(to.x, to.y);
        if (this.walkTo) this.walkTo.then = { x: to.x, y: to.y, r: 0.7, go: () => { if (pipeChoices(this.w, this.pc)) this.openPipe(); } };
        return true;
      }
    }
    if (hasBeerLine() && (s.stadium!.beer?.hose ?? "lorry") === "lorry" && Math.hypot(this.tapRel(gx, gy, hoseAt().x, hoseAt().y)[0] - hoseAt().x, this.tapRel(gx, gy, hoseAt().x, hoseAt().y)[1] - hoseAt().y) < 1.3) {
      const h = hoseAt();
      this.setWalk(h.x, h.y + 0.5);
      this.walkTo!.then = { x: h.x, y: h.y, r: 2, go: () => { dispatch(this.w, { verb: "hose", actor: pc.id }); } };
      return true;
    }
    return false;
  }
  /** (3D) What a tap on the picture is on. Everyone and everything tappable there is measured the same way, as the
   *  picture shows it (a body standing up from its feet, a keg sitting on its base), and the nearest wins; between two
   *  about as near, the one in front. So a tap on a keg is the keg, even with a man stood just this side of it. */
  pickAt(wx: number, wy: number): { who: Actor | null; act: (() => void) | null } {
    const P = this.P, S = P.S, tx = wx / S, ty = wy / S, pc = this.pc, s = this.s;
    let best = 1, depth = -Infinity, who: Actor | null = null, act: (() => void) | null = null;
    const offer = (x: number, y: number, h0: number, h1: number, R: number, w: Actor | null, a: (() => void) | null) => {
      const sx = P.sx(x, y) / S, sy = P.sy(x, y) / S, cy = Math.max(sy - h1, Math.min(sy - h0, ty)), sc = Math.hypot(tx - sx, ty - cy) / R, d = P.depth(x, y);
      if (sc >= 1) return;
      if (sc < best - 0.15 || (sc < best + 0.15 && d > depth)) { best = Math.min(best, sc); depth = d; who = w; act = a; }
    };
    for (const id in s.actors) {
      const a = s.actors[id];
      if (a.id === pc.id || a.hiddenIn || a.npc?.job === "dog") continue;
      if (Math.abs(a.x - pc.x) > 40 || Math.abs(a.y - pc.y) > 60) continue;
      const lift = this.liftOf(a), down = a.dead || a.downUntil > s.tick;
      if (down) offer(a.x, a.y, lift, lift + 0.45, 0.8, a, null); else offer(a.x, a.y, lift + 0.3, lift + (a.seated ? 1.1 : 1.5), 0.6, a, null);
    }
    if (!pc.heldBy && !pc.hiddenIn && !pc.seated && !this.inCab()) {
      for (const id of RIG_IDS) {
        const at = RIGS[id].at();
        if (!rigReady(this.w, id)) continue;
        offer(at.x, at.y, 0.2, 2.2, 1.5, null, () => this.rigTap(id));
      }
      // The plant's two hatches (owner, 4 Dec: "tap a hatch then choose the item"): once he has looked at the pipes, a
      // tap on a hopper walks him to it and asks what goes in.
      if (pipesKnown(this.w) && Math.hypot(pc.x - plantAt().cx, pc.y - plantAt().y1) < 14) {
        const sp = plantAt();
        for (const home of [true, false]) {
          const hx = home ? sp.home.x : sp.away.x;
          offer(hx, sp.y1, 0.35, 1.45, 0.62, null, () => this.goPipe(home, true));
        }
      }
      if (hasBeerLine() && (s.stadium!.beer?.hose ?? "lorry") === "lorry") {
        const h = hoseAt();
        offer(h.x, h.y, 0, 1.0, 1.1, null, () => { this.setWalk(h.x, h.y + 0.5); this.walkTo!.then = { x: h.x, y: h.y, r: 2, go: () => { dispatch(this.w, { verb: "hose", actor: pc.id }); } }; });
      }
    }
    return { who, act };
  }
  setWalk(gx: number, gy: number) {
    if (performance.now() - this.pinchAt < 400) return;
    if (!this.pc || this.inCab() || this.pc.heldBy) return;
    this.pursue = null; this.nextPursue = null;
    this.walkTo = { x: gx, y: gy, path: [], pathAt: 0, until: performance.now() + 20000 };
    this.audio.play("tap", 0.35);
  }
  stepWalk() {
    const wt = this.walkTo!, pc = this.pc, now = performance.now();
    if (pc.seated) { dispatch(this.w, { verb: "stand", actor: pc.id }); this.setZoom(); }
    const d = Math.hypot(wt.x - pc.x, wt.y - pc.y);
    // Walking up to do something: do it as soon as it's in reach.
    if (wt.then && (wt.then.when ? wt.then.when() : Math.hypot(wt.then.x - pc.x, wt.then.y - pc.y) < wt.then.r)) { const go = wt.then.go; this.walkTo = null; pc.moveX = pc.moveY = 0; go(); return; }
    if (pc.heldBy || pc.hiddenIn || now > wt.until || d < 0.45 || (wt.blocked && now - wt.pathAt > 700)) { this.walkTo = null; pc.moveX = pc.moveY = 0; return; }
    if (now - wt.pathAt > 600 || !wt.path.length) {
      wt.path = findPath(pc.x, pc.y, wt.x, wt.y); wt.pathAt = now;
      // No way through (a wall, a locked door): show it in red and stop.
      const end = wt.path.length >= 2 ? Math.hypot(wt.path[wt.path.length - 2] - wt.x, wt.path[wt.path.length - 1] - wt.y) : d;
      if ((!wt.path.length && d > 2) || end > 2.5) { wt.blocked = true; pc.moveX = pc.moveY = 0; return; }
    }
    while (wt.path.length > 2 && Math.hypot(wt.path[0] - pc.x, wt.path[1] - pc.y) < 0.5) wt.path.splice(0, 2);
    const tx = wt.path.length >= 2 && d > 1.2 ? wt.path[0] : wt.x, ty = wt.path.length >= 2 && d > 1.2 ? wt.path[1] : wt.y;
    const dx = tx - pc.x, dy = ty - pc.y, l = Math.hypot(dx, dy) || 1, mag = d > 8 ? 1 : 0.85;
    pc.moveX = (dx / l) * mag; pc.moveY = (dy / l) * mag;
  }
  /** A tap on the screen (CSS px) as a point on the ground. */
  groundAt(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.game.canvas.getBoundingClientRect(), cam = this.cameras.main, P = this.P;
    const wx = cam.worldView.x + ((clientX - rect.left) * DPR) / cam.zoom, wy = cam.worldView.y + ((clientY - rect.top) * DPR) / cam.zoom;
    return P.unproject(wx, wy);
  }

  /** Walk to them (round the back, for a takedown) and, once close enough, do it. */
  stepPursue() {
    const p = this.pursue!, pc = this.pc, s = this.s, t = s.actors[p.id];
    if (pc.seated) { dispatch(this.w, { verb: "stand", actor: pc.id }); this.setZoom(); }
    const stop = (why?: string) => { this.pursue = null; pc.moveX = pc.moveY = 0; if (why) this.hint(why); };
    if (!t || t.hiddenIn || performance.now() > p.until || pc.heldBy || pc.hiddenIn) return stop(t && !t.hiddenIn && performance.now() > p.until ? "Couldn't get to them." : undefined);
    const down = incapacitated(this.w, t);
    if (["takedown", "punch", "haymaker", "weapon", "talk", "pickpocket", "bribe"].includes(p.kind) && down) return stop();
    // An action from the ring's extras: do it as soon as it's possible from where you stand.
    if (p.kind === "opt" && p.opt) {
      const o = p.opt;
      let can = !!o.sheet && Math.hypot(t.x - pc.x, t.y - pc.y) < (t.npc?.shop ? 3.6 : 2.4);
      if (o.action) { const { verb, ...rest } = o.action; can = possibleVerbs(this.w, rest).includes(verb); }
      if (can) { pc.moveX = pc.moveY = 0; this.pursue = null; this.run(o); return; }
    }
    const reach = p.kind === "opt" ? 1.3 : p.kind === "talk" ? 2.6 : p.kind === "radio" ? 11 : p.kind === "bribe" ? 2 : ["loot", "drag", "stamp", "flay", "snaparm", "snapleg"].includes(p.kind) ? 1.4 : 1.25;
    const d = Math.hypot(t.x - pc.x, t.y - pc.y);
    const sneak = p.kind === "takedown";
    // Behind him, near enough (the strike forgives a half turn, so this does too).
    const behind = Math.cos(Math.atan2(pc.y - t.y, pc.x - t.x) - t.facing) < 0.1;
    const ready = d <= reach && (!sneak || behind);
    if (ready) {
      pc.moveX = pc.moveY = 0;
      if (p.item && pc.hand !== p.item) {
        if (!s.items[p.item] || s.items[p.item].loc.k === "gone") return stop("You haven't got it any more.");
        dispatch(this.w, { verb: "hold", actor: pc.id, item: p.item });
      }
      const target = { k: "actor" as const, id: t.id }, base = { actor: pc.id, target };
      const act: Action | null =
        p.kind === "takedown" ? { verb: "strike", ...base, arg: "takedown" } :
        p.kind === "punch" || p.kind === "weapon" ? { verb: "strike", ...base } :
        p.kind === "haymaker" ? { verb: "strike", ...base, arg: "haymaker" } :
        p.kind === "talk" ? { verb: "talk", ...base } :
        p.kind === "pickpocket" ? { verb: "pickpocket", ...base } :
        p.kind === "drag" ? { verb: "drag", ...base } :
        p.kind === "stamp" ? { verb: "finish", ...base } :
        p.kind === "snaparm" ? { verb: "snap", ...base, arg: "arm" } :
        p.kind === "snapleg" ? { verb: "snap", ...base, arg: "leg" } :
        p.kind === "radio" ? { verb: "radio", ...base } :
        p.kind === "flay" ? { verb: "flay", ...base, arg: p.arg, item: pc.hand ?? undefined } : null;
      this.pursue = null;
      // (One press takes the lot: no sheet.)
      if (p.kind === "loot") { this.run({ label: "", priority: 1, action: { verb: "loot", actor: pc.id, arg: "all", target: { k: "actor", id: t.id } } }); return; }
      if (p.kind === "bribe") { this.openBribe(t.id); return; }
      // A blow at the end of a chase winds up like one where he stands (hands.ts swing): the fist back, then it lands.
      if (act && act.verb === "strike" && act.arg !== "takedown" && this.hands.combat) {
        const l = Math.hypot(t.x - pc.x, t.y - pc.y) || 1, now = performance.now();
        const wb = this.weaponBlow();
        this.lunge.set(pc.id, { dx: (t.x - pc.x) / l, dy: (t.y - pc.y) / l, at: now, wb }); this.fp.punchAt = now; this.windUpAt = now;
        window.setTimeout(() => { if (this.s.actors[t.id]) this.run({ label: "", priority: 1, action: act }); }, wb ? wb.ms * wb.land : PUNCH_MS * 0.37);
        return;
      }
      if (act) this.run({ label: "", priority: 1, action: act });
      return;
    }
    // Where to stand: next to them, or right behind them for a takedown. Close in but in front:
    // circle round him rather than walking into his face.
    let gx = sneak ? t.x - Math.cos(t.facing) * 0.75 : t.x, gy = sneak ? t.y - Math.sin(t.facing) * 0.75 : t.y;
    // Someone behind a counter: you're served from the customer's side, not round the back.
    if (t.npc?.shop && t.npc.post && !sneak) { const fc = t.npc.face ?? t.facing; gx = t.npc.post.x + Math.cos(fc) * 2.9; gy = t.npc.post.y + Math.sin(fc) * 2.9; }
    if (sneak && d < 2.4 && !behind) {
      const at = Math.atan2(pc.y - t.y, pc.x - t.x), want = t.facing + Math.PI;
      const turn = Math.atan2(Math.sin(want - at), Math.cos(want - at));
      const a2 = at + Math.sign(turn || 1) * Math.min(Math.abs(turn), 0.9);
      gx = t.x + Math.cos(a2) * 1.15; gy = t.y + Math.sin(a2) * 1.15;
    }
    const now = performance.now();
    if (now - p.pathAt > 400 || !p.path.length) { p.path = findPath(pc.x, pc.y, gx, gy, undefined, true); p.pathAt = now; }
    while (p.path.length > 2 && Math.hypot(p.path[0] - pc.x, p.path[1] - pc.y) < 0.5) p.path.splice(0, 2);
    const tx = p.path.length >= 2 && Math.hypot(gx - pc.x, gy - pc.y) > 1.5 ? p.path[0] : gx, ty = p.path.length >= 2 && Math.hypot(gx - pc.x, gy - pc.y) > 1.5 ? p.path[1] : gy;
    const dx = tx - pc.x, dy = ty - pc.y, l = Math.hypot(dx, dy) || 1;
    // A run when far off, a walk for the last few metres.
    const mag = d > 5 ? 1 : 0.85;
    pc.moveX = (dx / l) * mag; pc.moveY = (dy / l) * mag;
  }

  /** What "…" lists: the things to do with this place, and with one person: whoever the main button is about, else
   *  whoever he has picked, else the nearest. Everybody else has their own ring (tap them). (The audit of 3 Dec, the
   *  owner: "not totally overwhelm the player with interactivity". In a queue the list ran to fifteen lines, every
   *  thing said three times over, once for each of the three nearest people.) */
  moreList(): Option[] {
    const opts = this.opts.filter((o) => o.action || o.sheet);
    const who = (o: Option | null | undefined) => (o?.action?.target?.k === "actor" ? o.action.target.id : o?.sheet?.who);
    const ids = [...new Set(opts.map(who).filter((x): x is string => !!x && !!this.s.actors[x]))];
    this.moreWho = ids.length === 1 ? ids[0] : null;
    if (ids.length < 2) return opts;
    const pc = this.pc, d = (id: string) => Math.hypot(this.s.actors[id].x - pc.x, this.s.actors[id].y - pc.y);
    const main = who(this.mainOpt);
    const focus = main && ids.includes(main) ? main : this.picked && ids.includes(this.picked) ? this.picked : ids.sort((a, b) => d(a) - d(b))[0];
    // (Somebody who has hold of him, a shop's counter, the turnstile he is at: those are the place, whoever is nearer.)
    const place = (o: Option) => !!o.sheet || ["show", "servicedog", "colleague", "struggle", "arrest", "rule"].includes(o.action?.verb ?? "");
    this.moreWho = focus;
    return opts.filter((o) => { const t = who(o); return !t || t === focus || place(o); });
  }
  /** Do it once nobody beside him is in the middle of a line that matters (a witness's shout, a scheme's line): the
   *  tick and his own mutter wait their turn. Six seconds at most (half a minute while a streak, or a hand on his
   *  collar, has the screen). (Critic, 3 Dec, twice: the chip and the bubble up together at the one moment that mattered.) */
  whenQuiet(fn: () => void): void {
    const go = (tries: number) => {
      const pc = this.pc, t = this.s.tick;
      const busy = !!pc && Object.values(this.s.actors).some((a) => a.id !== pc.id && !a.dead && !!a.npc?.bubble && a.npc.bubble.until > t && (a.npc.told ?? 0) > t && Math.hypot(a.x - pc.x, a.y - pc.y) < 16);
      // (Nor over a line marked as needing reading, "Down the pipe it goes": one piece of writing at a time.)
      const held = performance.now() < this.hintHold && !$("hint").hidden;
      if (((busy || held) && tries > 0) || ((this.streakOn() || this.finale.on) && tries > -40)) setTimeout(() => go(tries - 1), 700); else fn();
    };
    setTimeout(() => go(8), 300);
  }
  /** Whom the list is about, if anyone: his name heads it (critic, 3 Dec: "nothing marks which figure is Wolfie"). */
  moreWho: string | null = null;
  trackTold = false;
  openMore() {
    const opts = this.moreList();
    const head = this.moreWho && opts.some((o) => o.action?.target?.k === "actor" && o.action.target.id === this.moreWho) ? `${esc(personName(this.s.actors[this.moreWho]))}${opts.some((o) => !(o.action?.target?.k === "actor" && o.action.target.id === this.moreWho) && o.sheet?.who !== this.moreWho) ? " · here" : ""}` : "What do you want to do?";
    const html = `<h2>${head}</h2><div class="list">${opts.length ? opts.map((o, i) => { const h = whatItDoes(this.w, this.pc, o).replace(/(\d+):(\d\d)/, (_m, a, b) => { const t = Math.ceil((+a * 60 + +b) / 10) * 10; return `about ${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; }); return `<button data-opt="${i}">${esc(o.label)}${h ? `<small>${esc(h)}</small>` : ""}</button>`; }).join("") : "<p>Nothing nearby. Walk up to people and things.</p>"}</div>`;
    const prev = $("sheet").innerHTML;
    if (this.sheetKind === "more" && prev.startsWith(html.slice(0, 200)) && prev.includes(html.slice(-60))) return;
    (this as any).moreOpts = opts;
    this.sheet("more", html);
  }

  /** Served: the shopkeeper says their piece as you come to the counter (gossip, a tip, the patter),
   *  the line that a Talk button used to be for. It goes in the shop window as well as over their head. */
  keeperLine: { who: string; text: string } | null = null;
  greet(who?: string): void {
    const a = who ? this.s.actors[who] : undefined;
    if (!a?.npc?.lines?.length || !this.pc) { this.keeperLine = null; return; }
    const r = dispatch(this.w, { verb: "talk", actor: this.pc.id, target: { k: "actor", id: a.id } });
    const text = r.ok ? a.npc.bubble?.text : undefined;
    this.keeperLine = text ? { who: a.id, text } : null;
  }
  keeperHtml(who?: string): string {
    const k = this.keeperLine, a = k ? this.s.actors[k.who] : undefined;
    if (!k || !a || (who && k.who !== who)) return "";
    return `<p class="keeper${isHint(k.text) ? " tip" : ""}"><b>${esc(personName(a))}</b>“${esc(k.text)}”</p>`;
  }
  openShop(who: string, greet = false) {
    if (greet) this.greet(who);
    const seller = this.s.actors[who], shop = SHOPS[seller.npc!.shop!];
    const rows = Object.entries(shop.stock).map(([def, price]) => {
      const poor = this.pc.money < price;
      return `<button class="ware${poor ? " poor" : ""}" data-buy="${def}" data-who="${who}" data-price="${price}">${icon(def)}<span class="nm">${esc(ITEM_DEFS[def].name)}</span><span class="pr">£${price}</span>${ITEM_TIPS[def] ? `<small class="tip">${esc(ITEM_TIPS[def])}</small>` : ""}</button>`;
    }).join("");
    // The pawnbroker buys as well as sells: everything you're carrying, with what he'll give for it.
    let sell = "";
    if (seller.npc!.shop === "pawn") {
      const pc = this.pc, mine = [pc.hand, ...pc.pockets, ...Object.values(pc.worn)].filter((x): x is string => !!x).map((id) => this.s.items[id]).filter(Boolean);
      sell = `<h2>Sell</h2><p class="purse">It goes on his shelf. Whoever it belonged to may come in for it.</p><div class="wares">${mine.map((it) => {
        const offer = pawnOffer(it.def);
        return `<button class="ware sell${offer ? "" : " poor"}" data-pawn="${it.id}" data-who="${who}">${icon(it.def)}<span class="nm">${esc(itemName(it))}</span><span class="pr">${offer ? `£${offer}` : "No"}</span></button>`;
      }).join("") || "<p class='dim'>You've nothing he wants. Wallets, passes, phones, shirts: lift some off people.</p>"}</div>`;
    }
    this.sheet("shop", `<h2>${esc(shop.name)}</h2>${this.keeperHtml(who)}<p class="purse">You have <b>£${this.pc.money}</b> · tap something to buy it</p><div class="wares">${rows}</div>${sell}`);
  }

  /** A purchase: the till, the money going down, the thing flying into your bag. */
  bought(btn: HTMLElement, def: string, price: number): void {
    this.audio.play("kaching", 1); this.buzz(25);
    setTimeout(() => this.audio.play("bag", 0.8), 260);
    const money = $("money");
    money.classList.remove("spent"); void money.offsetWidth; money.classList.add("spent");
    const mr = money.getBoundingClientRect(), app = $("app").getBoundingClientRect();
    const minus = document.createElement("div");
    minus.className = "minus"; minus.textContent = `−£${price}`;
    minus.style.left = `${mr.left - app.left + mr.width / 2}px`; minus.style.top = `${mr.bottom - app.top + 4}px`;
    $("app").appendChild(minus); setTimeout(() => minus.remove(), 1100);
    // The icon flies from the shelf to the Bag button.
    const from = (btn.querySelector(".ico") as HTMLElement | null)?.getBoundingClientRect() ?? btn.getBoundingClientRect();
    const to = $("bagBtn").getBoundingClientRect();
    const fly = document.createElement("div");
    fly.className = "fly"; fly.innerHTML = icon(def);
    fly.style.left = `${from.left - app.left}px`; fly.style.top = `${from.top - app.top}px`;
    $("app").appendChild(fly);
    requestAnimationFrame(() => { fly.style.transform = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(0.5)`; fly.style.opacity = "0.2"; });
    setTimeout(() => { fly.remove(); const bag = $("bagBtn"); bag.classList.remove("bump"); void bag.offsetWidth; bag.classList.add("bump"); }, 520);
    this.toast(def, ITEM_DEFS[def].name);
  }

  /** A short strap: "Bought" with the thing's picture. */
  toast(def: string, name: string, verb = "Bought"): void {
    // (Not over a fight: what he trod on and pocketed is in his bag; he does not need telling mid-swing.)
    if (this.hands?.fighting) return;
    const t = $("toast");
    t.innerHTML = `${icon(def)}<span><small>${esc(verb)}</small>${esc(name)}</span>`;
    t.hidden = false; t.classList.remove("in"); void t.offsetWidth; t.classList.add("in");
    clearTimeout(this.toastTimer); this.toastTimer = window.setTimeout(() => { t.hidden = true; }, 1800);
  }
  toastTimer = 0;

  openBet() {
    const book = prices(this.w), pc = this.pc, where = canBetHere(this.w, pc);
    const slips = [pc.hand, ...pc.pockets].filter((x): x is string => !!x).map((id) => this.s.items[id]).filter((it) => it.bet);
    const slipHtml = slips.length ? `<h2>Your slips</h2>${slips.map((it) => {
      const b = it.bet!, label = b.market === "winner" ? "England to go through" : b.market === "pen" ? "a penalty" : b.market === "red" ? "a red card" : b.pick === "NONE" ? "No more goals" : b.pick === "ENG" ? "England next goal" : "Them next goal";
      return `<div class="slip">£${b.stake} on ${esc(label)} at ${b.odds.toFixed(2)}${b.result ? ` · ${b.result === "won" ? `won £${Math.round(b.stake * b.odds)}` : "lost"}` : ""}</div>`;
    }).join("")}` : "";
    if (!book) { this.sheet("bet", `<h2>Betting</h2><p>Betting is suspended.</p>${slipHtml}`); return; }
    const stakes = [10, 20, 50, 100].filter((x) => x <= pc.money);
    const rows = book.map((p) => `<div class="item"><b>${esc(p.label)} <span class="odds">${p.odds.toFixed(2)}</span></b><div class="row">${stakes.map((st) => `<button data-bet="${p.market}:${p.pick}" data-amt="${st}">£${st}</button>`).join("") || "<span class='slip'>No money.</span>"}</div></div>`).join("");
    this.sheet("bet", `<h2>${where === "phone" ? "Betting app" : "Bookmaker"}</h2>${where === "phone" ? "" : this.keeperHtml()}<p>You have £${pc.money}. Settled on the official result only.</p><div class="list">${rows}</div>${slipHtml}`);
  }

  /** Who is carrying something Grozz planted on them, and what (living, and still carrying it). */
  plantedOn(): Map<string, string> {
    const s = this.s, pc = this.pc, out = new Map<string, string>();
    for (const id in s.items) { const it = s.items[id], l = it.loc as { k: string; a?: string }; if (it.plantedBy === pc.id && (l.k === "pocket" || l.k === "hand") && l.a && l.a !== pc.id && !s.actors[l.a]?.dead) out.set(l.a, itemName(it).toLowerCase()); }
    return out;
  }
  /** Who would you like the police to search? Their players by name, and anyone you can see. */
  openReport() {
    const s = this.s, m = s.match!, pc = this.pc;
    const players = m.teams[1].squad.map((id) => s.actors[id]).filter((a) => a.fb!.status !== "gone");
    const nearby = Object.values(s.actors).filter((a) => a.npc && !a.fb && !a.off && a.npc.job !== "police" && !a.hiddenIn && Math.hypot(a.x - pc.x, a.y - pc.y) < 20).slice(0, 6);
    // Whoever he has planted something on comes first, and says what (owner, 4 Dec: "if you plant drugs on someone and
    // report to the police, it should be obvious in your phone who you have planted drugs on").
    const plantedOn = this.plantedOn();
    const marked = [...plantedOn.keys()].map((id) => s.actors[id]).filter((a) => a && a.id !== pc.id && !a.hiddenIn && a.fb?.status !== "gone");
    const rest = [...players, ...nearby].filter((a) => !plantedOn.has(a.id));
    const btn = (a: Actor, label: string) => `<button data-report="${a.id}">${esc(label)}</button>`;
    const nameOf = (a: Actor) => a.fb ? `${a.name}, ${m.teams[a.fb.team].name} number ${a.fb.number}${a.fb.star ? " ★" : ""}` : a.name;
    const mark = (a: Actor) => `<button class="planted" data-report="${a.id}"><b>${esc(nameOf(a))}</b><small>You planted the ${esc(plantedOn.get(a.id)!)} on him. He's carrying it now.</small></button>`;
    this.sheet("report", `<h2>Tip off the police</h2><p>Say someone is carrying something they shouldn't be. If they're clean, the police will remember you.</p>
      ${marked.length ? `<h3 class="plantedH">Your plants</h3><div class="list">${marked.map(mark).join("")}</div><h3 class="plantedH">Anyone else</h3>` : ""}
      <div class="list">${rest.map((a) => btn(a, nameOf(a))).join("")}</div>`);
  }

  /** Going through someone's pockets as they lie there: money, what they carry, what they're wearing. */
  /** No room for all of a man's stuff: what is still his, and what Grozz is carrying, to swap (a tap takes; a tap on one
   *  of his own puts it down). Opened only when "Take his stuff" had to leave something. */
  openLoot(who: string, took = "") {
    const t = this.s.actors[who], pc = this.pc;
    if (!t) return;
    const his = [...lootable(this.w, t).filter((it) => defOf(it).size === "small" || it.loc.k === "worn"), ...dropsBy(this.w, t)];
    if (!his.length) { this.closeSheet(); return; }
    const mine = [pc.hand, ...pc.pockets].filter((x): x is string => !!x).map((id) => this.s.items[id]).filter(Boolean);
    const row = (it: Item, attr: string, word: string) => `<button class="ware swap" ${attr}="${it.id}" data-who="${who}">${icon(it.def)}<span class="nm">${esc(itemName(it))}</span><span class="pr">${word}</span></button>`;
    this.sheet("loot", `<h2>No room for all of it</h2>
      <p class="dim">${took ? esc(took) + " " : ""}${esc(personName(t))}'s, still there. Tap to take.</p><div class="wares">${his.map((it) => row(it, "data-loot", it.loc.k === "worn" ? "Strip" : "Take")).join("")}</div>
      <p class="dim">Yours. Tap to put one down.</p><div class="wares">${mine.map((it) => row(it, "data-putdown", pc.hand === it.id ? "In hand" : "Drop")).join("")}</div>`);
  }

  openBribe(who: string) {
    const t = this.s.actors[who];
    const amounts = [10, 20, 50, 100, 200, 400].filter((a) => a <= this.pc.money);
    this.sheet("bribe", `<h2>Offer ${esc(personName(t))} money</h2><p>You have £${this.pc.money}. They might take it. They might not.</p><div class="list">${amounts.map((a) => `<button data-bribe="${a}" data-who="${who}">£${a}</button>`).join("") || "<p>You can't afford anything.</p>"}</div>`);
  }
  /** At a hatch: everything on him the machine takes, each saying what it does to whoever drinks from that pipe. */
  openPipe(always = false): void {
    const ch = pipeChoices(this.w, this.pc);
    if (!ch) return;
    // (One thing on him for it: no sheet to choose one from a list of one. The button's line has said what it does.
    // A tap on the hatch itself has said nothing yet, so that always asks.)
    if (ch.items.length === 1 && !always) { this.pipePut(ch.items[0].arg, ch.items[0].def); return; }
    const rows = ch.items.map((c) => `<button class="ware swap pipe" data-pipe="${esc(c.arg)}" data-def="${c.def}">${icon(c.def)}<span class="nm">${esc(c.name)}${c.lines ? ` ×${c.lines}` : ""}</span><span class="pr">Put in</span><small class="tip">${esc(c.does)}</small></button>`).join("");
    this.sheet("pipe", `<h2 class="pipe-${ch.pipe}">Into the ${ch.pipe === "home" ? "HOME" : "VISITORS"} pipe</h2><p class="dim">${esc(ch.side)} drink what goes in here. It takes one thing: which?</p><div class="wares">${rows}</div>`);
  }
  /** One thing into the pipe he is at. Powder: how much of the bag first. Anything else goes straight in. */
  pipePut(arg: string, def: string): void {
    const dz = def === "powder" ? doseAsk(this.w, this.pc) : null;
    if (dz) { this.openDose({ ...dz, arg }); return; }
    this.closeSheet(); this.run({ label: "", priority: 1, action: { verb: "scheme", actor: this.pc.id, arg }, chosen: true } as Option);
  }
  /** To the nearer hatch (the visitors' unless he is plainly at England's) and ask what goes in; before he has looked
   *  at the pipes, to the plant, where the button is the look. */
  goPipe(home?: boolean, tapped = false): void {
    const sp = plantAt(), pc = this.pc, isHome = home ?? Math.abs(pc.x - sp.atHome.x) < Math.abs(pc.x - sp.atAway.x) - 0.6;
    const want = isHome ? "home" : "away", h = isHome ? sp.atHome : sp.atAway, out = Math.sign(h.x - sp.cx) * 0.3;
    // (He stops short of where he is sent, and the sim gives the HOME hatch only to a man plainly at it, so he is sent
    // a step past the hatch on its outer side.)
    const to = { x: h.x + out * 1.6, y: h.y - 0.1 };
    const ask = () => {
      const ch = pipeChoices(this.w, this.pc);
      if (ch) { $("itemCard").hidden = true; this.openPipe(tapped); }
      else if (!pipesKnown(this.w)) this.hint("Have a look at the pipes first.");
      else if (tapped) this.hint(this.s.stadium?.schemes?.special?.vars[`in_${want}`] ? "That pipe's already got something in it." : "Nothing on you that goes in there.");
    };
    const here = pipeChoices(this.w, pc);
    if (here && (!tapped || here.pipe === want)) { ask(); return; }
    this.closeSheet();
    this.setWalk(to.x, to.y);
    if (this.walkTo) this.walkTo.then = { x: to.x, y: to.y, r: 0.5, when: () => pipeChoices(this.w, this.pc)?.pipe === want || Math.hypot(this.pc.x - to.x, this.pc.y - to.y) < 0.5, go: ask };
  }
  /** How much of the bag goes in the pipe: a line at a time, up to the four in a bag, each saying what it does. */
  openDose(dz: { pipe: "home" | "away"; max: number; arg: string }): void {
    const eng = dz.pipe === "home";
    // (What it does on the pitch: football/ai.ts rageOf. Wired, they go round lumping theirs; out for blood, the referee too.)
    const who = sideName(this.w, eng ? 0 : 1);
    // (Owner, 4 Dec: the things needn't say what happens on the pitch. How strong, not what it'll do.)
    void who;
    const what = ["", "A livener.", "Proper up for it.", "Off their heads.", "Off their heads, and none left for you."];
    const rows = [1, 2, 3, 4].filter((n) => n <= dz.max).map((n) => `<button data-dose="${n}" data-dp="${dz.pipe}" data-arg="${esc(dz.arg)}"${n === Math.min(3, dz.max) ? ' class="primary"' : ""}>${n === 4 ? "All 4 lines." : `${n} line${n > 1 ? "s" : ""}.`} ${what[n]}</button>`).join("");
    this.sheet("dose", `<h2 class="pipe-${dz.pipe}">Into the ${eng ? "HOME" : "VISITORS"} pipe</h2><p>How much of the bag? ${dz.max} line${dz.max > 1 ? "s" : ""} in it. What's left stays in your pocket.</p><div class="list">${rows}</div>`);
  }


  // ---------- The stations (owner, 4 Dec: "the circles to click it are too small and it's awkward to do all that
  // clicking to use it"). One tap anywhere on the plant or the ball machine walks him to it and opens one sheet that
  // does the lot; every choice on it says what it does. The old way (stand at a hatch or a window) still works.
  /** Which station a tap on the picture is on: anywhere on either cabinet, not a hatch or a window. */
  stationAt(gx: number, gy: number): "plant" | "balls" | null {
    const st = this.s.stadium, pc = this.pc;
    if (!st || !pc || pc.seated || pc.hiddenIn || pc.heldBy || this.inCab()) return null;
    const on = (x0: number, x1: number, y1: number, h: number) => { const cx = (x0 + x1) / 2, [rx, ry] = this.tapRel(gx, gy, cx, y1); return Math.abs(rx - cx) < (x1 - x0) / 2 + 0.35 && ry > y1 - h - 1.4 && ry < y1 + 1.0; };
    const sc = st.schemes?.special;
    if (sc && !sc.vars.off && plantAt() && Math.hypot(pc.x - plantAt().cx, pc.y - plantAt().y1) < 30) { const sp = plantAt(); if (on(sp.x0, sp.x1, sp.y1, 1.8)) return "plant"; }
    if (st.balls) { const b = ballSpots(); if (Math.hypot(pc.x - b.feedStand.x, pc.y - b.feedStand.y) < 30 && on(Math.min(b.vend.x0, b.feeder.x0), Math.max(b.vend.x1, b.feeder.x1), b.vend.y1, b.vend.h)) return "balls"; }
    return null;
  }
  /** Walk to the station (unless he's at it) and open its sheet. */
  goStation(kind: "plant" | "balls"): void {
    const pc = this.pc, here = kind === "plant" ? !!plantChoices(this.w, pc) && Math.abs(pc.x - plantAt().cx) < 2.2 : atWorks(pc);
    const open = () => (kind === "plant" ? this.openPlant() : this.openWorks());
    if (here) { open(); return; }
    this.closeSheet();
    const to = kind === "plant" ? plantAt().front : ballSpots().feedStand;
    this.setWalk(to.x, to.y);
    if (this.walkTo) this.walkTo.then = { x: to.x, y: to.y, r: 0.6, go: open };
  }
  /** Both pipes on one sheet: whose drinks each goes to, what's in it, and everything on him for it. */
  openPlant(): void {
    const pc = this.pc;
    if (!pipesKnown(this.w)) { const r = dispatch(this.w, { verb: "scheme", actor: pc.id, arg: "special:look" }); if (!r.ok) return; }
    const ch = plantChoices(this.w, pc);
    if (!ch) return;
    const take = schemeOptions(this.w, pc).some((o) => o.arg === "special:take");
    const col = (c: (typeof ch)[number]) => {
      const head = `<h3 class="pipe-${c.pipe}">${c.pipe === "home" ? "HOME" : "VISITORS"}<small>${esc(c.side)} drink it</small></h3>`;
      if (c.full) return `<section class="pcol">${head}<p class="dim">${esc(c.full)} in it. Nothing more till they've drunk it.</p></section>`;
      if (!c.items.length) return `<section class="pcol">${head}<p class="dim">Nothing on you for it.</p></section>`;
      return `<section class="pcol">${head}${c.items.map((it) => `<button class="ware swap pipe" data-plant="${esc(it.arg)}" data-def="${it.def}" data-pp="${c.pipe}" data-lines="${it.lines ?? 0}">${icon(it.def)}<span class="nm">${esc(it.name)}${it.lines ? ` ×${it.lines}` : ""}</span><span class="pr">Put in</span><small class="tip">${esc(it.does)}</small></button>`).join("")}</section>`;
    };
    const none = ch.every((c) => !c.items.length);
    // A weapon on him: down England's pipe with the drinks (owner, 5 Dec).
    const arms = sendable(this.w, pc), send = arms.length ? `<h3 class="send-head">A weapon for England</h3><p class="dim">Down their pipe with the drinks, into their dressing room.</p>${arms.map((x) => `<button class="ware swap" data-sact="${esc(x.arg)}">${icon(x.def)}<span class="nm">The ${esc(x.name)}</span><span class="pr">Send it</span><small class="tip">One of theirs keeps it. On the coke, he uses it.</small></button>`).join("")}` : "";
    this.sheet("plant", `<h2>The drinks machine</h2><p class="dim">Whatever goes in a pipe, that side drinks before the match.</p><div class="pcols">${col(ch[0])}${col(ch[1])}</div>${send}${take ? `<button class="ware swap" data-sact="special:take">${icon("rocket_tonic")}<span class="nm">Take a Rocket Tonic</span><span class="pr">Free</span><small class="tip">From the crate. In England's pipe it fires them up.</small></button>` : none ? `<p class="dim">Pipe stuff: the crate here, the cellar, the dog.</p>` : ""}`);
  }
  /** Into a pipe from the sheet: he walks the step to its hatch and it goes in (powder asks how much first). */
  plantPut(arg: string, def: string, pipe: "home" | "away", lines: number, amount?: number): void {
    if (def === "powder" && amount === undefined) { this.openDose({ pipe, max: Math.max(1, Math.min(4, lines || 1)), arg }); return; }
    this.closeSheet();
    const go = () => { const r = dispatch(this.w, { verb: "scheme", actor: this.pc.id, arg, ...(amount !== undefined ? { amount } : {}) }); if (!r.ok) { this.audio.play("nope", 0.8); this.hint(r.reason ?? "It won't go in."); } };
    if (pipeChoices(this.w, this.pc)?.pipe === pipe) { go(); return; }
    const sp = plantAt(), h = pipe === "home" ? sp.atHome : sp.atAway, out = Math.sign(h.x - sp.cx) * 0.3, to = { x: h.x + out * 1.6, y: h.y - 0.1 };
    this.setWalk(to.x, to.y);
    if (this.walkTo) this.walkTo.then = { x: to.x, y: to.y, r: 0.5, when: () => pipeChoices(this.w, this.pc)?.pipe === pipe, go };
  }
  /** The ball machine on one sheet: what's in the feeder, the three balls (each bought and loaded in one), the lever. */
  openWorks(): void {
    const pc = this.pc, v = ballsView(this.w);
    if (!v || !atWorks(pc)) return;
    // The lever's three slots, and three a match in all (owner, 5 Dec: "Crazy balls are capped at 3").
    const b0 = this.s.stadium!.balls!, inFeed = v.hopper, room = ballsLeft(b0), today = Math.max(0, BALLS_MATCH - (b0.spent ?? 0) - inFeed.length);
    const slots = Array.from({ length: BALLS_MAX }, (_, i) => (i < inFeed.length ? `<u class="on">${icon(BALLS.find((b) => b.kind === inFeed[i])!.def)}</u>` : "<u></u>")).join("");
    const held = pc.hand ? this.s.items[pc.hand] : undefined, holding = !!held && BALLS.some((b) => b.def === held.def);
    const rows = BALLS.map((b) => {
      const poor = pc.money < b.price || room <= 0;
      return `<button class="ware${poor ? " poor" : ""}" data-stock="${b.kind}">${icon(b.def)}<span class="nm">${esc(b.name.charAt(0).toUpperCase() + b.name.slice(1))} ball</span><span class="pr">£${b.price}</span><small class="tip">${esc(ballDoes(this.w, b.kind))}</small></button>`;
    }).join("");
    const n = inFeed.length;
    this.sheet("balls", `<h2>The ball machine</h2><p class="dim">Whatever you buy waits at the lever. It goes over the stand and onto the pitch by itself at kick-off, or pull the lever to send it now (it comes on at the next kick-off, goal kick or corner).</p>
      <div class="feed"><small>Waiting at the lever · ${today ? `${today} more allowed this match` : "three's the lot this match"}</small>${slots}</div>
      <div class="wares">${rows}</div>
      ${holding ? `<button data-sact="balls:load_any">Put the ball you're holding in</button>` : ""}
      <button class="primary lever" data-sact="balls:lever"${n ? "" : " disabled"}>${n ? `Pull the lever: send ${n === 1 ? "it" : `all ${n}`}` : "Pull the lever (nothing in it)"}</button>`);
  }

  // ---------- The look ----------
  /** What the outfit says about you: what it gets you into, who sees through it, how much you stand out. */
  outfitInfo(): { look: string; opens: string[]; watched: string[]; sus: number; perk: string } {
    // Generated from the role table (stadium/roles.ts), so the wardrobe says what the rules do.
    return outfitSummary(this.w, this.pc);
  }

  /** Who people take him for in what he has on, in two or three words (the Wardrobe's headline). */
  seenAs(): string {
    const s = this.s, pc = this.pc, ap = appearance(s, pc), face = pc.worn.face ? s.items[pc.worn.face] : undefined;
    if (isNaked(pc)) return "A naked man";
    if (face?.def === "face" && ap.faceId !== pc.faceId) return s.actors[ap.faceId]?.name ?? "Somebody else";
    if (inDragSim(this.w, pc)) return "A lady, nearly";
    const team = ap.team ? s.match!.teams.find((t) => t.short === ap.team)?.name ?? ap.team : "";
    const R: Record<string, string> = { steward: "A steward", police: "A copper", mascot: "Lenny the Lion", referee: "The referee", footballer: team ? `${team} player` : "A footballer", catering: "A chef", cleaner: "A cleaner", medic: "A medic", broadcaster: "The press", vip: "Somebody important" };
    return R[ap.role] ?? (team ? `${team} fan` : "Grozz");
  }
  /** The dressing room: him big in the middle, slowly turning, and everything you've got that goes
   *  on a body laid out under him. Tap to put it on or take it off; the panel stays open, so you can
   *  try things on one after another (the fitting rooms in Hitman and Sims, not a menu per item). */
  mirrorDir = 0;
  mirrorTimer = 0;
  openWardrobe() {
    const pc = this.pc, inf = this.outfitInfo(), s = this.s;
    const mine = [pc.hand, ...pc.pockets, ...Object.values(pc.worn)].filter((x): x is string => !!x).map((id) => s.items[id]).filter((it) => it && defOf(it).slot);
    // What goes on a body hangs on a rail under him; what he has on is marked. (Styled in stadium.html, "The bag".)
    mine.sort((p1, p2) => (defOf(p1).name < defOf(p2).name ? -1 : defOf(p1).name > defOf(p2).name ? 1 : p1.id < p2.id ? -1 : 1));
    { let out = ""; for (const sn of (inf.perk || "").split(/(?<=[.!?])\s+/)) { if (out && (out + " " + sn).length > 150) break; out = out ? `${out} ${sn}` : sn; } inf.perk = out; }
    const rail = mine.map((it) => {
      const on = it.loc.k === "worn";
      return `<button class="hang try${on ? " on" : ""}" data-try="${it.id}" data-def="${it.def}"><u></u>${icon(it.def)}<b>${esc(itemName(it))}</b><i>${on ? "Take off" : "Put on"}</i></button>`;
    }).join("");
    const pips = Array.from({ length: 5 }, (_, i) => `<u${i < inf.sus ? ' class="on"' : ""}></u>`).join("");
    this.sheet("wardrobe", `${this.hands.tabs("wardrobe")}
      <div class="stage"><canvas id="mirror" width="240" height="300"></canvas>
        <button class="turn l" data-turn="-1" aria-label="Turn him">‹</button><button class="turn r" data-turn="1" aria-label="Turn him">›</button>
        <div class="verdict"><small>They see</small><b>${esc(this.seenAs())}</b><span class="pips" aria-label="Stands out ${inf.sus} of 5">${pips}</span><em>${["", "Nobody looks twice", "Fits in", "Gets looks", "Sticks out", "Sticks out a mile"][inf.sus]}</em></div>
      </div>
      <dl class="facts"><dt>Gets you into</dt><dd>${inf.opens.map(esc).join(" · ")}</dd><dt>Seen through by</dt><dd>${inf.watched.map(esc).join(" · ") || "Nobody"}</dd></dl>
      ${inf.perk ? `<p class="perk">${esc(inf.perk)}</p>` : ""}
      <div class="rail">${rail || `<p class="dim">Nothing to put on. The charity shop's got frocks and wigs; the army surplus has the rest.</p>`}</div>
      <div class="row quiet">${pc.naked ? `<button data-wd="dress">Pull your trousers up</button>` : `<button data-wd="strip">Strip naked</button>`}</div>
      <p class="does">${esc(whatItDoes(this.w, pc, { label: "", priority: 1, action: { verb: pc.naked ? "dress" : "strip", actor: pc.id } }))}</p>`, false);
    this.drawMirror();
    // He turns round slowly, so you see the back of the wig too.
    clearInterval(this.mirrorTimer);
    this.mirrorTimer = window.setInterval(() => {
      if (this.sheetKind !== "wardrobe") { clearInterval(this.mirrorTimer); return; }
      this.mirrorDir = (this.mirrorDir + 1) % 8; this.drawMirror();
    }, 1100);
  }
  tryOn(id: string) {
    const it = this.s.items[id]; if (!it) return;
    const verb = it.loc.k === "worn" ? "remove" : "wear";
    const r = dispatch(this.w, { verb, actor: this.pc.id, item: id });
    if (!r.ok) this.hint(r.reason ?? "Can't."); else this.audio.play("wear", 0.9);
    // A face goes on in the world, where you can watch it happen.
    if (r.ok && verb === "wear" && it.def === "face") { this.closeSheet(); this.maskOn(); return; }
    this.mirrorDir = 0;
    this.openWardrobe();
  }

  /** Grozz, big, as he looks now: the body sprite scaled up, with whatever's on his head drawn over it. */
  drawMirror(tries = 0) {
    const cv = document.getElementById("mirror") as HTMLCanvasElement | null;
    if (!cv) return;
    const pc = this.pc, P = this.P, { base, rc, h } = this.spriteFor(pc), key = this.bank.variant(base, rc), tk = `${key}-rot`;
    if (!this.textures.exists(tk)) { if (tries < 20) setTimeout(() => this.drawMirror(tries + 1), 150); return; }
    const fr = this.textures.getFrame(tk, this.mirrorDir % 8), src = fr.source.image as CanvasImageSource;
    const c = cv.getContext("2d")!, cw = cv.width, ch = cv.height;
    c.clearRect(0, 0, cw, ch);
    // The floor and a spotlight.
    const grd = c.createRadialGradient(cw / 2, ch * 0.9, 10, cw / 2, ch * 0.9, cw * 0.6);
    grd.addColorStop(0, "rgba(255,240,200,0.35)"); grd.addColorStop(1, "rgba(255,240,200,0)");
    c.fillStyle = grd; c.fillRect(0, 0, cw, ch);
    c.fillStyle = "rgba(0,0,0,0.35)"; c.beginPath(); c.ellipse(cw / 2, ch * 0.9, cw * 0.22, ch * 0.035, 0, 0, Math.PI * 2); c.fill();
    const scale = P.standing && P.S === PPM ? 1 : (h * P.KZ * P.S) / (FEET - HEAD) * (P.standing ? 1 : 0.7);
    const K = (ch * 0.82) / ((FEET - HEAD) * scale), fx = cw / 2, fy = ch * 0.9;
    c.imageSmoothingEnabled = false;
    const dw = fr.cutWidth * scale * K, dh = fr.cutHeight * scale * K;
    c.drawImage(src, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, fx - dw / 2, fy - dh * (feetOf(base) / cellOf(base)), dw, dh);
    // The headwear, through a little stand-in for Phaser's Graphics.
    const ox = P.sx(pc.x, pc.y), oy = P.sy(pc.x, pc.y), X = (x: number) => fx + (x - ox) * K, Y = (y: number) => fy + (y - oy) * K;
    const col = (v: number, a = 1) => `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${a})`;
    const g: any = {
      fillStyle(v: number, a = 1) { c.fillStyle = col(v, a); return g; },
      lineStyle(wd: number, v: number, a = 1) { c.lineWidth = wd * K; c.strokeStyle = col(v, a); return g; },
      fillRect(x: number, y: number, w: number, hh: number) { c.fillRect(X(x), Y(y), w * K, hh * K); return g; },
      fillEllipse(x: number, y: number, w: number, hh: number) { c.beginPath(); c.ellipse(X(x), Y(y), (w * K) / 2, (hh * K) / 2, 0, 0, Math.PI * 2); c.fill(); return g; },
      fillCircle(x: number, y: number, r: number) { c.beginPath(); c.arc(X(x), Y(y), r * K, 0, Math.PI * 2); c.fill(); return g; },
      fillTriangle(a1: number, b1: number, a2: number, b2: number, a3: number, b3: number) { c.beginPath(); c.moveTo(X(a1), Y(b1)); c.lineTo(X(a2), Y(b2)); c.lineTo(X(a3), Y(b3)); c.closePath(); c.fill(); return g; },
      lineBetween(a1: number, b1: number, a2: number, b2: number) { c.beginPath(); c.moveTo(X(a1), Y(b1)); c.lineTo(X(a2), Y(b2)); c.stroke(); return g; },
    };
    const sitting = pc.seated; pc.seated = false;
    if (this.mirrorDir === 0) try { this.drawHeadwear(g, pc, { ...this.styleOf(pc), down: false }); } finally { pc.seated = sitting; }
    pc.seated = sitting;
    if (isNaked(pc) && this.mirrorDir % 8 !== 4) { const by = Y(P.sy(pc.x, pc.y, 0.47)), q = Math.max(3, Math.round(P.S * 0.045 * K)), sd = this.mirrorDir % 8, side = sd === 2 ? 1 : sd === 6 ? -1 : sd === 1 || sd === 3 ? 0.5 : sd === 7 || sd === 5 ? -0.5 : 0;
      const gg = { fillStyle: (v: number) => { c.fillStyle = col(v); return gg; }, fillRect: (x: number, y: number, w: number, h2: number) => { c.fillRect(x, y, w, h2); return gg; } };
      this.mosaic(gg, fx + side * P.S * 0.06 * K, by, q, Math.abs(side) === 1 ? 2 : 3, 3, Math.floor(performance.now() / 100)); }
  }

  // ---------- The phone ----------
  // (His own phone only: the burner is gone. Owner, 4 Dec: "remove the burner phone functionality. No point in it.")
  openPhone(_use?: string) {
    const c = (k: string, name: string, sub: string, cls = "") => `<button class="ct ${cls}" data-ph="${k}"><b>${esc(name)}</b><small>${esc(sub)}</small></button>`;
    const unknown = (["dealer", "boxer"] as const).filter((k) => !knows(this.w, k)).length;
    this.sheet("phone", `<div class="phone">
      <p class="dim">In your name: a hoax gets traced back to you.</p>
      <div class="cts">
        ${c("police", "999 · Police", "Tip them off about someone")}
        ${c("bomb", "999 · Bomb threat", this.s.match!.phase === "pre" ? "Holds the kick-off" : "Stops the match", "red")}
        ${c("wife", "Shezleigh", "The wife")}
        ${knows(this.w, "dealer") ? c("dealer", "Spliff Ricky", "He comes to you") : ""}
        ${knows(this.w, "boxer") ? c("boxer", "Bare-Knuckle Brendan", `£${BOXER_FEE} and he flattens anyone`) : ""}
        ${bentRef(this.w) && this.s.match!.phase !== "finished" ? c("ref", "The Ref", "Bung him. The more you pay, the further he goes") : ""}
        ${unknown ? `<p class="dim">${unknown === 2 ? "Two numbers" : "One number"} you haven't got yet. People give you theirs if you talk to them.</p>` : ""}
      </div></div>`);
  }
  /** The referee's price list: what each amount buys, and what he's already doing for you. */
  openRefBribe() {
    const r = bentRef(this.w), had = r?.off?.bent?.team === 0 ? r.off.bent.level : 0, money = Math.floor(this.pc.money);
    const row = (t: typeof REF_TIERS[number], i: number) => {
      const lvl = i + 1, done = had >= lvl, short = money < t.price;
      return `<button data-pt="ref:${lvl}" class="${done ? "done" : short ? "short" : ""}" ${done ? "disabled" : ""}><b>£${t.price} · ${esc(t.name)}</b><small>${esc(done ? `Paid. ${t.does}.` : `${t.does}.${short ? ` You've got £${money}.` : ""}`)}</small></button>`;
    };
    this.sheet("phone", `<h2>The Ref</h2><p>Pay him and he'll favour England. Pay more and he goes further. He does it when he sees his chance.</p>
      <div class="list">${REF_TIERS.map(row).join("")}</div><button data-ph="back">Back</button>`);
  }
  /** Who to grass up (or have flattened): their players by name, and anyone you can see. */
  openPhoneTargets(kind: "police" | "boxer") {
    const s = this.s, m = s.match!, pc = this.pc;
    const players = kind === "police" ? m.teams[1].squad.map((id) => s.actors[id]).filter((a) => a.fb!.status !== "gone") : [];
    const nearby = Object.values(s.actors).filter((a) => a !== pc && (a.npc || a.off) && !a.fb && a.npc?.job !== "dog" && a.npc?.job !== "cleanup" && !a.hiddenIn && !incapacitated(this.w, a) && (kind === "boxer" || a.npc?.job !== "police") && Math.hypot(a.x - pc.x, a.y - pc.y) < 22)
      .sort((p, q) => Math.hypot(p.x - pc.x, p.y - pc.y) - Math.hypot(q.x - pc.x, q.y - pc.y)).slice(0, 8);
    const b = (a: Actor, label: string) => `<button data-pt="${kind}:${a.id}">${esc(label)}</button>`;
    const nameOf = (a: Actor) => a.fb ? `${a.name}, ${m.teams[a.fb.team].name} number ${a.fb.number}${a.fb.star ? " ★" : ""}` : `${personName(a)}${isSecurity(a) ? " (on duty)" : ""}`;
    // (The ones he's planted something on first, saying what: owner, 4 Dec, "it should be obvious in your phone who you
    // have planted drugs on". Anywhere in the ground: the police find them.)
    const planted = kind === "police" ? this.plantedOn() : new Map<string, string>();
    const marked = [...planted.keys()].map((id) => s.actors[id]).filter((a) => a && !a.hiddenIn && !incapacitated(this.w, a) && a.fb?.status !== "gone");
    const rest = [...players, ...nearby].filter((a) => !planted.has(a.id));
    const mark = (a: Actor) => `<button class="planted" data-pt="police:${a.id}"><b>${esc(nameOf(a))}</b><small>You planted the ${esc(planted.get(a.id)!)} on him. He's carrying it now.</small></button>`;
    this.sheet("phone", `<h2>${kind === "police" ? "999: who are you reporting?" : "Brendan: who's the lucky boy?"}</h2>
      <p>${kind === "police" ? "They'll search them. Plant something first and they'll find it. Clean, and somebody's wasting police time." : `£${BOXER_FEE}, up front. He'll find them.`}</p>
      ${marked.length ? `<h3 class="plantedH">Your plants</h3><div class="list">${marked.map(mark).join("")}</div><h3 class="plantedH">Anyone else</h3>` : ""}
      <div class="list">${rest.map((a) => b(a, nameOf(a))).join("")}</div>
      <button data-ph="back">Back</button>`);
  }
  /** Ronson's hunt (owner, 4 Dec: "set him on someone random far away ... He just demands to be fed a meat pie";
   *  then "I don't like the menu ... it should let you scroll the screen to pick someone, and it can't be someone in
   *  an area you're not in"). Hunt: the world holds still, a drag moves the picture, everyone he could be sent after
   *  wears an amber mark, and a tap on one sends him. No pie: where to get one, and nothing else. */
  huntPick: { ox: number; oy: number; drag?: { id: number; x: number; y: number; at: number; moved: number }; was: number } | null = null;
  huntable(a: Actor): boolean {
    const pc = this.pc;
    return a !== pc && !!a.npc && a.npc.job !== "dog" && a.npc.job !== "cleanup" && !a.dead && !a.hiddenIn && !a.roof && !incapacitated(this.w, a)
      && !(a.fb && a.fb.status === "gone") && VENUE.inside(a.x, a.y) === VENUE.inside(pc.x, pc.y) && Math.hypot(a.x - pc.x, a.y - pc.y) > 3;
  }
  openHunt() {
    if (!huntPie(this.w, this.pc)) { this.hint("Ronson wants a meat pie first. The Three Lions, the snack kiosk or the concourse bar"); return; }
    this.closeRing(); this.endUse();
    this.huntPick = { ox: 0, oy: 0, was: this.speed };
    this.setSpeed(0);
    const el = $("useBanner");
    el.innerHTML = `<span>Drag to look. Tap who Ronson goes after</span><button data-nohunt="1" aria-label="Cancel">✕</button>`;
    el.hidden = false;
    this.audio.play("tap", 0.5);
  }
  endHunt() { const h = this.huntPick; if (!h) return; this.huntPick = null; $("useBanner").hidden = true; this.setSpeed(h.was || 1); }
  sendHunt(t: Actor) {
    this.endHunt();
    const r = dispatch(this.w, { verb: "hunt", actor: this.pc.id, target: { k: "actor", id: t.id } });
    if (!r.ok) { this.hint(r.reason ?? "He's not listening"); return; }
    this.buzz(25);
    this.hint(`Ronson's gone after ${personName(t)}`);
  }
  /** A finger on the picture while picking: a drag moves the picture; a tap on someone sends the dog. */
  huntPointer(e: PointerEvent, phase: "down" | "move" | "up"): void {
    const h = this.huntPick!;
    if (phase === "down") { h.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), moved: 0 }; return; }
    const d = h.drag;
    if (!d || d.id !== e.pointerId) return;
    if (phase === "move") {
      const a = this.groundAt(d.x, d.y), b = this.groundAt(e.clientX, e.clientY);
      h.ox += a.x - b.x; h.oy += a.y - b.y;
      // (No further than the dog could go: the picture stops sixty metres out.)
      const l = Math.hypot(h.ox, h.oy); if (l > 60) { h.ox *= 60 / l; h.oy *= 60 / l; }
      d.moved += Math.hypot(e.clientX - d.x, e.clientY - d.y); d.x = e.clientX; d.y = e.clientY;
      return;
    }
    h.drag = undefined;
    if (d.moved > 12) return;
    const rect = this.game.canvas.getBoundingClientRect(), cam = this.cameras.main, P = this.P;
    const wx = cam.worldView.x + ((e.clientX - rect.left) * DPR) / cam.zoom, wy = cam.worldView.y + ((e.clientY - rect.top) * DPR) / cam.zoom;
    const hit = this.stage ? this.pickAt(wx, wy) : null, gp = P.unproject(wx, wy + 0.9 * P.KZ * P.S);
    let who = hit ? hit.who : this.personAt(gp.x, gp.y);
    // (A near miss counts: the nearest he could be sent after, within a couple of metres of the finger.)
    if (!who || !this.huntable(who)) { const g = this.groundAt(e.clientX, e.clientY); who = Object.values(this.s.actors).filter((a) => this.huntable(a) && Math.hypot(a.x - g.x, a.y - g.y) < 2.2).sort((p, q) => Math.hypot(p.x - g.x, p.y - g.y) - Math.hypot(q.x - g.x, q.y - g.y))[0] ?? null; }
    if (!who) { this.hint(VENUE.inside(this.pc.x, this.pc.y) ? "Somebody in the ground" : "Somebody out here, not in the ground"); return; }
    this.sendHunt(who);
  }
  /** Make the call, and show it: ringing, what's said, the line going dead. */
  async placeCall(arg: string) {
    const pc = this.pc;
    const [who, tid] = arg.split(":");
    const r = dispatch(this.w, { verb: "call", actor: pc.id, arg });
    if (!r.ok) { this.audio.play("nope", 0.8); this.hint(r.reason ?? ""); return; }
    const t = tid ? this.s.actors[tid] : undefined;
    const name = who === "police" || who === "bomb" ? "999" : who === "wife" ? "Shezleigh" : who === "dealer" ? "Spliff Ricky" : who === "ref" ? "The Ref" : "Bare-Knuckle Brendan";
    const lines: [string, string, string][] = who === "bomb" ? [["g", "There's a bomb in your stadium. Big one. Under the seats. Bye.", "v_ph_gbomb"]]
      : who === "police" ? [["g", `Yeah, hello, officer. There's a bloke here. ${t ? personName(t) + "." : ""} Carrying. Loads of it.`, "v_ph_gpolice"], ["t", "Thank you, caller. We'll send someone.", ""]]
      : who === "dealer" ? [["g", "Ricky? Gaz's mate. I need some... stuff.", "v_ph_gdealer"]]
      : who === "boxer" ? [["g", "Brendan? Got a job for you.", "v_ph_gboxer"]]
      : who === "ref" ? [["g", StadiumScene.REF_ASK[Number(tid) - 1] ?? StadiumScene.REF_ASK[0], `v_ph_gref${tid}`]] : [];
    this.closeSheet();
    if (who === "wife") return this.wifeCall();
    await this.callCard(name, lines, "Your phone");
  }
  callOn = false;
  /** A phone call on Grozz's own phone: the game holds still and dims, his cracked handset tips up
   *  with the contact as he's saved them, a call timer and 3% battery; what's said comes up in comic
   *  speech bubbles, theirs from the phone and his from his own big face. */
  /** What Grozz says to the referee, by how much he's paying (tools/ref_lines.py records them). */
  static readonly REF_ASK = [
    "Ref. Twenty quid says England get the close ones. Yeah? Lovely.",
    "Ref. Sixty quid. England get a penalty. I don't care if nobody touches nobody.",
    "Ref. Hundred and twenty. Their best lad gets sent off. For anything. For breathing.",
    "Ref. Two hundred. All of it. Go and hurt one of 'em. Properly. With your feet.",
  ];
  static readonly CONTACT: Record<string, string> = { Shezleigh: "The Wife", Kev: "Kev Coach", "Spliff Ricky": "Ricky (DONT SAVE)", "Bare-Knuckle Brendan": "Brendan Fights", "999": "999", "The Ref": "REF (bookies)" };
  codec(name: string, face: string, via = ""): HTMLDivElement {
    const el = document.createElement("div"); el.className = "call mob";
    const img = (k: string) => `<img src="${assetURL(`scenes/codec_${k}.png`)}" alt="">`, d = new Date();
    const crack = `<svg class="crack" viewBox="0 0 90 170" preserveAspectRatio="none"><g fill="none" stroke="rgba(255,255,255,.5)" stroke-width=".7"><polyline points="74,0 66,21 73,37 61,60 67,81 63,104"/><polyline points="66,21 51,29 39,26 21,41 0,44"/><polyline points="73,37 90,45"/><polyline points="61,60 45,69 41,92"/><polyline points="67,81 82,97 90,95"/><polyline points="51,29 49,12"/></g></svg>`;
    el.innerHTML = `<div class="hand"><div class="scr"><div class="sb"><span>${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}</span><span class="bat">▂▄ 3%</span></div><div class="pic">${img(face)}</div><b class="who">${esc(StadiumScene.CONTACT[name] ?? name)}</b><div class="st">Calling… <small>${esc(via)}</small></div><div class="wave">${"<span></span>".repeat(9)}</div><i class="hang"><svg viewBox="0 0 24 24"><path d="M3 15c5-5 13-5 18 0l-2.4 2.4-3.3-1.6v-2.4c-2.1-.7-4.5-.7-6.6 0v2.4L5.4 17.4z" fill="#fff"/></svg></i>${crack}</div></div><div class="talk"><div class="ln"></div><div class="me">${img("grozz")}</div></div>`;
    $("app").appendChild(el); this.callOn = true;
    // (When it came up and when it last moved on: a call that stops moving is ended by the health watch.)
    this.callAt = this.callMoved = performance.now(); crumb("call", name);
    // The world holds still while he's on the phone (as it does in the bag), and starts again after.
    if (this.pausedFrom === null && this.speed !== 0) { this.pausedFrom = this.speed; this.setSpeed(0); }
    const tm = window.setInterval(() => {
      if (!el.isConnected) { clearInterval(tm); return; }
      const t0 = Number(el.dataset.t0 || 0);
      if (t0 && !el.classList.contains("off")) { const sec = Math.floor((performance.now() - t0) / 1000); el.querySelector(".st")!.textContent = `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`; }
    }, 250);
    return el;
  }
  /** Picked up: the clock starts. */
  connected(el: HTMLElement) { el.dataset.t0 = String(performance.now()); el.querySelector(".st")!.textContent = "00:00"; this.callMoved = performance.now(); }
  /** Hung up: the phone goes away and the world carries on (unless the bag's still open). Once only:
   *  a call the health watch has already ended must not hang up on the next one when it finally finishes. */
  endCall(el: HTMLElement) {
    if (el.dataset.ended) return;
    el.dataset.ended = "1"; crumb("call", "ended");
    el.remove(); this.callOn = !!document.querySelector("#app > .call"); this.callAt = 0;
    if (!this.callOn && !(this.sheetKind && StadiumScene.PAUSING.has(this.sheetKind))) this.unpauseSheet();
  }
  callAt = 0; callMoved = 0;
  /** The next line of a call is on screen. False if the call has gone (ended from outside): stop talking. */
  callLine(el: HTMLElement): boolean { this.callMoved = performance.now(); return el.isConnected && !el.dataset.ended; }
  /** Chased, held, hiding, on the floor, or security stirred up: no time for the phone or the plans. */
  inTrouble(): boolean {
    const pc = this.pc, st = this.s.stadium!;
    return !pc || this.pursuers.length > 0 || !!pc.heldBy || !!pc.hiddenIn || pc.downUntil > this.s.tick || !!st.custody || (st.flags.heatMode ?? 0) >= 2;
  }
  /** Who's talking: their photo pulses and the bubble points at the phone, or his face pops up. */
  codecTalk(el: HTMLElement, who: "l" | "r" | null) {
    el.classList.toggle("them", who === "r"); el.classList.toggle("me", who === "l");
  }
  faceFor(name: string): string { return /^the ref/i.test(name) ? "ref" : /ricky/i.test(name) ? "ricky" : /brendan/i.test(name) ? "brendan" : /shez/i.test(name) ? "shez" : "police"; }
  async callCard(name: string, lines: [string, string, string][], via: string) {
    const el = this.codec(name, this.faceFor(name), via);
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const ring = await this.audio.playCut("v_ph_ring", 0.5);
    await wait(1300); ring.stop();
    if (!this.callLine(el)) return;
    this.connected(el);
    for (const [who, text, clip] of lines) {
      if (!this.callLine(el)) return;
      const ln = el.querySelector(".ln")!; ln.innerHTML = `<b>${who === "g" ? "Grozz" : esc(name)}</b> ${esc(text)}`;
      this.codecTalk(el, who === "g" ? "l" : "r");
      const p = clip ? await this.audio.playCut(clip as Clip, 1) : { dur: 0 };
      await wait(Math.max(1400, p.dur * 1000 + 250));
    }
    if (!this.callLine(el)) return;
    if (this.pendingCallText) { this.codecTalk(el, "r"); el.querySelector(".ln")!.innerHTML = `<b>${esc(name)}</b> ${esc(this.pendingCallText.replace(/^"|"$/g, ""))}`; this.pendingCallText = ""; await wait(2200); }
    this.codecTalk(el, null);
    this.audio.play("v_ph_hangup" as Clip, 0.5);
    el.querySelector(".st")!.textContent = "Call ended";
    el.classList.add("off");
    await wait(700); this.endCall(el);
  }
  pendingCallText = "";
  /** Somebody rings him: the phone buzzes up, you answer or let it ring off. */
  incoming: Record<string, number> = {};
  callWaiting: Record<string, boolean> = {};
  async incomingCall(key: string, name: string, face: string, lines: [string, string, string][], tip = "", tries = 0) {
    if (this.jobs || this.incoming[key] || this.quickSkip || !this.started || this.s.stadium!.ending || this.s.stadium!.detainedUntil) return;
    // Nobody rings in the middle of a chase, a hiding place or another call: the phone stopping the world
    // while they are after him is the last thing wanted. It waits for a quiet moment (up to three minutes,
    // then it is not worth ringing about).
    // (Nor across the commentators while he is sat watching: the half-time call waits for the half-time words.)
    // (Nor through a skip: Kev's half-time call froze the skip for eight seconds with nothing saying it was still on.
    // Critic, 5 Dec. It rings when the skip is over.)
    if (this.callOn || this.sheetKind || this.miniBusy || this.drain?.open || this.sceneOn || this.skipping || this.inTrouble() || (!!this.pc?.seated && !!this.boothView?.booth.busy)) {
      // (One caller, one wait: a second reason to ring while the first is still waiting is the same call.)
      if (tries === 0 && this.callWaiting[key]) return;
      this.callWaiting[key] = tries < 60;
      if (tries < 60) setTimeout(() => void this.incomingCall(key, name, face, lines, tip, tries + 1), 3000);
      return;
    }
    this.callWaiting[key] = false;
    this.incoming[key] = performance.now();
    const el = this.codec(name, face, "incoming");
    el.querySelector(".st")!.textContent = "is calling…";
    const btns = document.createElement("div"); btns.className = "ans";
    btns.innerHTML = `<button class="no" aria-label="Ignore">Ignore</button><button class="yes" aria-label="Answer">Answer</button>`;
    el.querySelector(".scr")!.appendChild(btns); el.classList.add("ringing");
    this.buzz([60, 80, 60]);
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    // The buttons and the ring-off are live before anything waits on sound: the ring is started, not
    // waited for (on a phone whose sound has stalled it may never come, and this used to stop here for good,
    // the world paused behind a ringing phone whose buttons did nothing).
    const ring = this.audio.playCut("v_ph_ring", 0.45);
    const answered = await new Promise<boolean>((res) => {
      const t = setTimeout(() => res(false), 7000);
      btns.querySelector(".yes")!.addEventListener("click", () => { clearTimeout(t); res(true); });
      btns.querySelector(".no")!.addEventListener("click", () => { clearTimeout(t); res(false); });
    });
    void ring.then((r) => r.stop()); btns.remove(); el.classList.remove("ringing");
    if (!this.callLine(el)) return;
    if (!answered) { el.querySelector(".st")!.textContent = "Missed call"; el.classList.add("off"); await wait(600); this.endCall(el); return; }
    this.connected(el);
    if (tip) dispatch(this.w, { verb: "callin", actor: this.pc.id, arg: `${key.startsWith("ricky") ? "ricky" : key}|${tip}` });
    for (const [who, text, clip] of lines) {
      if (!this.callLine(el)) return;
      el.querySelector(".ln")!.innerHTML = `<b>${who === "g" ? "Grozz" : esc(name)}</b> ${esc(text)}`;
      this.codecTalk(el, who === "g" ? "l" : "r");
      const p = clip ? await this.audio.playCut(clip as Clip, 1) : { dur: 0 };
      await wait(Math.max(1200, p.dur * 1000 + 250));
    }
    if (!this.callLine(el)) return;
    this.codecTalk(el, null); this.audio.play("v_ph_hangup" as Clip, 0.5);
    el.querySelector(".st")!.textContent = "Call ended"; el.classList.add("off");
    await wait(600); this.endCall(el);
  }
  /** Who rings when: Kev at half-time with a whisper about a fix you haven't heard of, Ricky early on with
   *  his number. Never Shezleigh: her unsolicited calls are gone (owner, Option F s23); she's only rung by
   *  him, and in her authored scenes. Nobody rings while he's in trouble (incomingCall waits). */
  callTriggers(e: any) {
    if (this.jobs) return; // (the story: nobody rings)
    const s = this.s, st = s.stadium!;
    const later = (ms: number, f: () => void) => setTimeout(f, ms);
    if (e.type === "fb_period_end" && e.period === 1) {
      if (this.incoming.kev) return;
      const f = st.flags, pickFix = !f.fix_ref ? "ref" : !f.fix_star ? "star" : null;
      const L: Record<string, [string, string]> = {
        ref: ["Kev. The ref has his tea at half-time from the urn in the corridor. Two sugars. I'm not saying nothing.", "v_in_kev_ref"],
        star: ["Kev. Their number ten. Take him out and they've got nothing. That's all I'm saying.", "v_in_kev_star"],
        cheer: ["Kev! I've just seen you on the big screen! You absolute nutter! Keep going, son!", "v_in_kev_cheer"],
      };
      const [text, clip] = L[pickFix ?? "cheer"];
      later(2500, () => void this.incomingCall("kev", "Kev", "kev", [["g", "What?", "v_ph_gwhat"], ["r", text, clip], ["g", "Nice one, Kev.", "v_ph_gnice"]], pickFix ? text : ""));
    }
  }
  rickyChecked = false;
  /** Shezleigh picks up. He says something unforgivable. She starts. He hangs up. */
  async wifeCall() {
    const el = this.codec("Shezleigh", "shez");
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms)), n = (this.s.stadium!.flags.wifeCalls ?? 1) - 1;
    const ln = el.querySelector(".ln")!, st = el.querySelector(".st")!;
    const ring = await this.audio.playCut("v_ph_ring", 0.5); await wait(1700); ring.stop();
    if (!this.callLine(el)) return;
    // (WP8: if she did not survive the evening after the quarter-final, nobody picks up, now or ever.)
    if (this.game2.campaign.home && !this.game2.campaign.home.shez) {
      await wait(1600);
      if (!this.callLine(el)) return;
      st.textContent = "No answer"; ln.innerHTML = "It rings out. Then you remember."; el.classList.add("off");
      await wait(2200); this.endCall(el);
      return;
    }
    this.connected(el);
    const hello = n % 2 ? "v_ph_shez_hello2" : "v_ph_shez_hello1";
    ln.innerHTML = `<b>Shezleigh</b> ${n % 2 ? "Yeah, hello? Who's this?" : "Hello?"}`;
    this.codecTalk(el, "r");
    const h = await this.audio.playCut(hello as Clip, 1); await wait(Math.max(900, h.dur * 1000 + 200));
    if (!this.callLine(el)) return;
    const ins = [["Fucking slag.", "v_ph_g1"], ["You stupid fucking cow.", "v_ph_g2"], ["Dopey fucking bint.", "v_ph_g3"], ["Shut it, you old boiler.", "v_ph_g4"], ["Go and boil your head, you ugly cow.", "v_ph_g5"]][n % 5];
    ln.innerHTML = `<b>Grozz</b> ${esc(ins[0])}`; this.codecTalk(el, "l");
    const g = await this.audio.playCut(ins[1] as Clip, 1); await wait(Math.max(1100, g.dur * 1000 + 150));
    if (!this.callLine(el)) return;
    const rep = [["Don't you dare talk to me like that, you fat piece of—", "v_ph_shez_cut1"], ["Where's my fifty quid, you thieving little—", "v_ph_shez_cut2"], ["The kids are asking where their dad's gone, you useless—", "v_ph_shez_cut3"], ["Oh, it's YOU. Listen here, you fat waste of—", "v_ph_shez_cut4"]][n % 4];
    ln.innerHTML = `<b>Shezleigh</b> ${esc(rep[0])}`; this.codecTalk(el, "r");
    const sh = await this.audio.playCut(rep[1] as Clip, 1);
    // Click. Mid-sentence.
    await wait(sh.dur ? Math.min(1500, sh.dur * 1000 * 0.45 + 300) : 1300); sh.stop();
    if (!this.callLine(el)) return;
    this.audio.play("v_ph_hangup" as Clip, 0.5);
    st.textContent = "You hung up"; ln.innerHTML = ""; this.codecTalk(el, null); el.classList.add("off");
    await wait(900); this.endCall(el);
  }

  /** The bag: Items and Wardrobe, two tabs (hands.ts). It opens on the one he used last. */
  openBag(tab?: "items" | "wardrobe" | "ideas") { const t = tab ?? this.hands.tab; if (t === "wardrobe") this.openWardrobe(); else if (t === "ideas") this.hands.openIdeas(); else this.hands.openItems(); }

  /** What the newer systems have to say: grasses, the phone, the hidden stories, the streak. */
  newsEvents(e: any) {
    const s = this.s, st = s.stadium!, pcId = st.pc, nm = (id: string) => (s.actors[id] ? personName(s.actors[id]) : "Someone");
    switch (e.type) {

      case "groped": if (e.who === pcId) { this.bark("groped", 1, true); if (!this.flags.gropeHint) { this.flags.gropeHint = 1; this.hint("He's got his hands on you. Flatten him: nobody's going to call that assault."); } } break;
      case "leered": if (e.who === pcId && e.advance && !this.flags.leerHint) { this.flags.leerHint = 1; this.hint("That one's coming over. If he lays a finger on you, he's fair game."); } break;
      case "self_defence": if (e.by === pcId) { this.hint("Self-defence. Nobody's arguing with that."); this.tick("creep"); } break;
      case "struck": if (e.by === pcId) this.buzz(e.heavy || e.weapon ? 35 : 18); else if (e.who === pcId) this.buzz([30, 40, 30]); break;
      case "knockout": if (e.by === pcId) this.buzz(70); break;
      case "payout": if (this.started) this.buzz([20, 30, 20]); break;
      case "fruit": if (e.by === pcId) this.fruitSpin(e.reels, e.win); break;
      case "ticket_scanned": if (e.who === pcId) this.scanCard(e.ok); if (e.ok) this.gateFlash[e.gate] = performance.now() + 4500;
        // Through you go: he walks himself through the turnstile (inside is up the screen).
        if (e.ok && e.who === pcId && e.x !== undefined) setTimeout(() => { if (!this.s.stadium!.admitted) this.walkTo = { x: e.x, y: e.y - 3, path: [], pathAt: 0, until: performance.now() + 8000 }; }, 700);
        break;
      // A gate opened with the button: the gate lights, and he walks himself through (doors.ts).
      case "gate_through": if (e.who === pcId) { this.gateFlash[e.gate] = performance.now() + 3000; this.walkTo = { x: e.x, y: e.y, path: [], pathAt: 0, until: performance.now() + 8000 }; } break;
      case "pc_say": this.pcLine = { text: e.text, until: performance.now() + 2600 }; break;
      case "snitch": if (e.who === pcId) { const nowS = performance.now(); if (nowS - this.snitchSaidAt > 45000 && !this.hands.fighting) { this.snitchSaidAt = nowS; this.pcLine = { text: "He's off to grass…", until: nowS + 2200 }; } this.audio.play("heat_alert", 0.35, { minGap: 2 }); } break;
      case "snitch_stopped": if (e.how !== "down") this.hint(e.how === "paid" ? `${nm(e.by)} never saw a thing.` : `${nm(e.by)} has seen sense.`); this.tick("grass"); break;
      case "crime_reported": if (e.who === pcId) this.hint(`${nm(e.by)} grassed you up. Here they come.`); break;
      case "phone_result": if (this.callOn) this.pendingCallText = e.text; else this.hint(e.text); break;
      // Ricky's errand: he says when he's here, and whichever way it ends (phone.ts) one line says so.
      case "dealer_here": this.hint("Spliff Ricky's here. Buy off him before he gets bored."); this.audio.blip("note"); break;
      case "dealer_end": if (e.why !== "sold") this.hint(e.text); break;
      case "traced": this.hint("They've traced the call to your phone. Every copper in the area knows where you're stood. Move."); this.audio.play("siren", 0.6); break;
      case "burner_snapped": setTimeout(() => this.toast("burner", "You snap the SIM in half", "Gone"), 2600); break;
      case "bomb_threat": this.tick("bomb"); setTimeout(() => this.hint(e.pre ? "Kick-off's on hold while they sweep the ground." : "They've stopped the match. Stewards are checking under the seats."), 3200); break;
      case "gift": if (e.def) this.toast(e.def, ITEM_DEFS[e.def]?.name ?? e.def, "Given"); else if (e.money) this.hint(`+£${e.money}.`); this.audio.play("pickup", 0.8); break;
      case "scammed": this.hint(e.amount ? `−£${e.amount}. He's not coming back.` : "He's not coming back."); break;
      case "contact": this.toastTick(`☎ Number saved: ${e.id === "dealer" ? "Spliff Ricky" : "Bare-Knuckle Brendan"}`); this.audio.blip("note"); break;
      case "chain": if (this.skipping && this.skipPhase === "break") this.stopSkip(); this.chainSeen(e); this.chainStrap(e.links); break;
      // Half-time: one beat that says what's changed and where the openings are (the second
      // preparation phase), then the world shows it: the urn pulses, the players troop off.
      case "fb_period_end": if (e.period === 1) {
        this.chainStrap(["PLAYERS IN THE DRESSING ROOMS", "REF'S TEA AT THE URN", "BARS RAMMED"], "HALF-TIME");
        if (this.s.stadium!.flags.fix_ref && !this.s.stadium!.flags.fixdone_ref) setTimeout(() => { this.pcLine = { text: "Ref'll be wanting his tea…", until: performance.now() + 3200 }; }, 2500);
      } break;
      // A goal that isn't a player's: the physical thing happened; what counts is what the officials decide.
      case "fb_foul": if (e.card === "yellow" || e.card === "red" || e.card === "second_yellow") { const ref = this.s.match?.officials.referee; if (ref) this.cardUp = { ref, red: e.card !== "yellow", until: performance.now() + 2600 }; } break;
      case "fb_goal": if (e.legit === false && e.by !== this.s.stadium!.pc) this.chainStrap(["BALL IN THE NET", "THE REF NEVER SAW: IT STANDS"], "OFFICIAL DECISION"); break;
      case "fb_no_goal": if (!this.s.stadium!.chain || e.by !== this.s.stadium!.pc) this.chainStrap(["BALL IN THE NET", "NO GOAL"], "OFFICIAL DECISION"); this.audio.play("crowd_jeer" as Clip, 0.7); break;
      // (Owner, 4 Dec: "I feel as though his utility isn't obvious.") What the four buttons under him do, once.
      case "dog_untied": if (e.by === pcId) setTimeout(() => this.ruleCard("dog", "Ronson's on the lead.", "Get: he mauls whoever you've picked. Guard: anyone who lays a hand on you. Let off: whoever's nearest. Hunt: feed him a meat pie and he finds anyone, anywhere, and kills them. Nobody sees you send him."), 1200); break;
      case "side_gate_refused": if (!this.s.stadium!.flags.sideHinted) { this.s.stadium!.flags.sideHinted = 1; setTimeout(() => this.hint(`${e.n === 1 ? "One steward" : e.n === 2 ? "Two stewards" : "Three stewards"} on the gate. Shift them, any way you like, and it's open`), 2900); } break; // (after the steward's bubble has gone: one piece of writing at a time. Critic, 4 Dec)
      case "dog_lured": setTimeout(() => this.ruleCard("food", "Ronson goes for food.", "Drop a pie by someone and he'll go through them to get it. Stewards leave their post to catch him; on the pitch, play stops."), 1500); break;
      case "post_left": if (!e.ambient && this.s.stadium!.chain?.by === this.s.stadium!.pc) setTimeout(() => this.ruleCard("post", "People leave their post to fix a problem.", "Stewards, staff, Steve, Lenny, Wally: give them a problem and they go. Instinct now shows who's stood at a post."), 1800); break;
      case "secret": this.toastTick(`★ Found: ${e.title}`); this.audio.blip("done"); this.tick("secret"); break;
      case "stripped": if (e.by === pcId) this.hint("Starkers. Every steward who sees you will have you for indecent exposure. The pitch is right there."); break;
      case "streak": this.tick("streak"); this.audio.play("goal_roar", 0.7, { minGap: 3 }); this.crowdUpUntil = performance.now() + 5000; this.crowdUpSide = "all"; break;
      case "guard_aside": this.hint(`The police have taken ${nm(e.who)} aside for a word. His post's empty.`); break;
      case "radio_decoy": this.audio.play("radio_squelch", 0.8); this.hint(e.rumbled ? "\"Who is this? Identify yourself.\" They're on to you." : e.sent ? `"All units to ${e.to}." ${e.sent} steward${e.sent > 1 ? "s" : ""} on their way.` : "\"Received.\" Nobody near enough to go."); break;
      case "boxer_done": this.hint("Brendan's done him. Fifty quid well spent."); this.tick("boxer"); break;
      case "fix_found": break;
      case "fix_found_old": this.toastTick(`★ A fix: ${e.title}`); this.audio.blip("note"); if (!this.fixHinted) { this.fixHinted = true; this.quietHint("Something to fix. It's in your notes (☰). Any way you manage it counts.", 45); } break;
      case "fix_way": this.toastTick("✎ Noted"); break;
      case "fix_done": {
        // (Not over a cut to something else: a stabbing of their 6 captioned "their number 10" reads as a lie.
        // It waits till the picture's back on the ball, eight seconds at most.)
        const say = () => { this.toastTick(e.ownWay ? `✓ FIXED, YOUR WAY: ${e.title}` : `✓ FIXED: ${e.title}`); this.audio.blip("done"); this.audio.play("crowd_ooh", 0.4, { minGap: 2 }); };
        const until = performance.now() + 8000, wait = () => { if ((this.broadcast.on || this.sceneOn) && performance.now() < until) setTimeout(wait, 400); else say(); };
        wait();
        break;
      }
      case "tipoff": if (e.phone && e.by === pcId) setTimeout(() => this.hint("Control's sending an officer."), 3500); break;
    }
  }

  /** The match-day to-do list (Untitled Goose Game's, for a hooligan): it names the mischief, not how. */
  static readonly MAYHEM: { id: string; text: string }[] = [
    { id: "in", text: "Get into the ground" }, { id: "ko_stw", text: "Flatten a steward" }, { id: "horse", text: "Ride the police horse" },
    { id: "car", text: "Nick a car" }, { id: "pitch", text: "Get on the pitch" }, { id: "dog", text: "Set a dog on someone" },
    { id: "splat", text: "Stamp on someone's head" }, { id: "slap", text: "Get slapped" }, { id: "bus", text: "Nick the team bus" },
    { id: "chute", text: "Parachute into the stadium" }, { id: "lenny", text: "Wear Lenny the Lion" }, { id: "evade", text: "Lose the stewards after a chase" },
    { id: "streak", text: "Streak across the pitch" }, { id: "bomb", text: "Call in a bomb threat" }, { id: "grass", text: "Shut a grass up" },
    { id: "boxer", text: "Have somebody sorted out" }, { id: "secret", text: "Find a hidden story" },
{ id: "window", text: "Put a brick through a window" }, { id: "stench", text: "Clear a crowd with a stink bomb" },
    { id: "rifle", text: "Take a shot from a long way off" }, { id: "creep", text: "Flatten a bloke who gets handsy" },
    { id: "roof", text: "Get up on a roof" },
  ];
  mayhemDone = new Set<string>();
  /** Feats that unlock a starting item for the next match day. */
  static readonly UNLOCKS: Record<string, string> = {
    streak: "long_wig", roof: "brick", stench: "fart_can", bomb: "flare", ko_stw: "hivis", evade: "sunglasses", horse: "flat_cap",
    lenny: "mask", car: "wrench", creep: "dress", bus: "radio", secret: "moustache", window: "hammer", dog: "balaclava",
  };
  static unlocked(): string[] { try { return JSON.parse(localStorage.getItem("kd-unlocks") ?? "[]"); } catch { return []; } }
  /** The to-do list ticks itself, from what happens. */
  tickFrom(e: any, pcId: string) {
    const s = this.s, SEC = ["turnstile", "doorguard", "gateguard", "pitchsteward", "patrol", "corridor", "chief"];
    if (e.type === "knockout" && e.by === pcId && SEC.includes(s.actors[e.who]?.npc?.job ?? "")) this.tick("ko_stw");
    else if (e.type === "mounted" && (e.who === pcId || e.by === pcId)) this.tick("horse");
    else if (e.type === "carjacked" && e.by === pcId) this.tick("car");
    else if (e.type === "dog_sicced") this.tick("dog");
    else if (e.type === "slapped" && e.who === pcId) this.tick("slap");
    else if (e.type === "bus_stolen" && e.by === pcId) this.tick("bus");
    else if (e.type === "chute_land") this.tick("chute");
    else if (e.type === "evaded") this.tick("evade");
    else if (e.type === "headsplat" && e.by === pcId) this.tick("splat");
  }
  tick(id: string) {
    // (The story pays in set pieces: £20 turning up at the gate with no word was one more thing nobody could explain. Critic, 10 Dec.)
    if (this.mayhemDone.has(id) || this.jobs) return;
    const m = StadiumScene.MAYHEM.find((x) => x.id === id);
    if (!m) return;
    this.mayhemDone.add(id);
    this.audio.blip("note");
    // Some feats unlock kit to bring next time (Hitman's mastery: doing it once earns a head start).
    const un = StadiumScene.UNLOCKS[id];
    if (un) {
      const got = StadiumScene.unlocked();
      if (!got.includes(un)) { got.push(un); try { localStorage.setItem("kd-unlocks", JSON.stringify(got)); } catch { /* */ } setTimeout(() => this.toastTick(`🔓 Next match you can bring: ${ITEM_DEFS[un]?.name ?? un}`), 1400); }
    }
    // It pays: cash on the nail, through the sim so it's saved and replayed like everything else.
    const r = dispatch(this.w, { verb: "payout", actor: this.pc.id, arg: id });
    this.toastTick(`✓ ${m.text}${r.ok ? `  +£${REWARDS[id]}` : ""}`);
    if (r.ok) setTimeout(() => { this.audio.play("kaching", 0.7); const money = $("money"); money.classList.remove("earned"); void money.offsetWidth; money.classList.add("earned"); }, 350);
  }
  /** Naked on the pitch with the match stopped (naked.ts): notes and tips wait, so the commentary is what is read. */
  streakOn(): boolean { return (this.s.stadium?.flags.streaking ?? 0) > 0; }
  toastTick(text: string, tries = 0) {
    if (this.jobs && (this.jobs.id === "watch" || this.jobs.id === "over")) return;
    // (Not over a fight: it is paid when he stops swinging.)
    if (this.hands?.fighting && tries < 12) { setTimeout(() => this.toastTick(text, tries + 1), 900); return; }
    // (Nor over a streak or the tackle that ends it: paid when he has been brought down.)
    if ((this.streakOn() || this.finale.on) && tries < 40) { setTimeout(() => this.toastTick(text, tries + 1), 900); return; }
    // (Nor over a hint in the same slot: one piece of writing at a time. A tick landed on "Down the pipe it goes",
    // critic film 5 Dec. It waits for the hint to go.)
    if ((!$("hint").hidden || performance.now() < this.hintHold) && tries < 8) { setTimeout(() => this.toastTick(text, tries + 1), 900); return; }
    const el = document.createElement("div");
    el.className = "ticked"; el.textContent = text;
    $("app").appendChild(el);
    setTimeout(() => el.remove(), 2600);
  }

  /** The optional stuff: every daft thing the lads will pay you for, what it pays, and what it
   *  unlocks for next time. */
  openJobs() {
    $("menuBtn").classList.remove("dot");
    const pc = this.pc;
    const side = StadiumScene.MAYHEM.filter((m) => m.id !== "in"), doneN = side.filter((m) => this.mayhemDone.has(m.id)).length;
    const rows = side.map((m, i) => { const sp = todoSpot(this.w, m.id); return { m, d: sp ? Math.hypot(sp.x - pc.x, sp.y - pc.y) : 999 + i }; })
      .sort((a, b) => Number(this.mayhemDone.has(a.m.id)) - Number(this.mayhemDone.has(b.m.id)) || a.d - b.d);
    // Found by playing, not handed over as a list: what you've done, and the three nearest you haven't.
    const undone = rows.filter((r) => !this.mayhemDone.has(r.m.id)), shown = [...undone.slice(0, 3), ...rows.filter((r) => this.mayhemDone.has(r.m.id))], hidden = undone.length - Math.min(3, undone.length);
    this.sheet("jobs", `<h2>Side jobs (${doneN}/${side.length})</h2><p>None of this is needed. All of it pays: the lads have a whip-round for every daft thing you pull off. The nearest three:</p>
      <div class="log">${hidden > 0 ? "" : ""}${shown.map(({ m }) => { const done = this.mayhemDone.has(m.id), un = StadiumScene.UNLOCKS[m.id];
        return `<p>${done ? "<b>✓</b> <s>" + esc(m.text) + "</s>" : "☐ " + esc(m.text)} <span class="pay">£${REWARDS[m.id] ?? 0}</span>${un && !done ? `<br><small class="dim">Unlocks: ${esc(ITEM_DEFS[un]?.name ?? un)}</small>` : ""}</p>`; }).join("")}${hidden > 0 ? `<p class="dim">…and ${hidden} more daft things nobody's told you about. Go and find them.</p>` : ""}</div>`);
  }
  /** The pause menu (Option F): on one screen. The two objectives with where each stands, what's been
   *  prepared (what changed, who it hits, whether it's ready, when it lands), and four ways on: the notebook,
   *  going back to a checkpoint, settings, diagnostics. */
  openMenu() {
    $("menuBtn").classList.remove("dot");
    const st = this.s.stadium!, m = this.s.match!;
    const waits = PACE.soft && !st.flags.koGo && m.phase === "pre";
    const goals = objectives(this.w).map((o) => `<div class="goal${o.done ? " done" : ""}"><i>${o.icon}</i><div><b>${esc(o.title)}</b><p>${esc(o.line)}</p></div>${o.id === "win" && m.phase === "pre" ? `<button class="go" data-skipko="1">Skip to<br>kick-off</button>` : o.id === "win" && m.phase === "break" && m.period === 1 ? `<button class="go" data-skipko="1">Skip to the<br>second half</button>` : `<s>${o.done ? "✓" : ""}</s>`}</div>`).join("");
    const all = preparations(this.w), preps = all.slice(-3);
    const tag: Record<Prep["state"], string> = { "under way": "UNDER WAY", ready: "READY", landed: "IN THE MATCH", off: "OFF" };
    const line = (p: Prep) => (p.state === "under way" ? `Next: ${p.note}` : p.state === "off" ? p.note : p.state === "ready" ? `${p.what} ${p.note}` : p.what);
    const prepHtml = preps.length ? preps.map((p) => `<div class="prep s-${p.state.replace(" ", "")}"><b>${esc(p.title)}<em>${tag[p.state]}</em></b><p><span class="who">${esc(p.who)}</span> ${esc(line(p))}</p></div>`).join("")
      : `<p class="none">Nothing yet. Whatever you do to them before kick-off turns up here.</p>`;
    const bs = badges(this.w);
    const n = allReports().length;
    this.sheet("menu", `<h2>Paused</h2><div class="goals">${goals}</div>
      <h3 class="mh">Prepared${all.length > 3 ? ` <small>· latest 3 of ${all.length}</small>` : ""}</h3><div class="preps">${prepHtml}${bs.length ? `<p class="tags">${bs.map((b) => `<span>${b.team === undefined ? "" : esc(m.teams[b.team].short) + " "}${esc(b.short)}</span>`).join("")}</p>` : ""}</div>
      <div class="mgrid"><button data-menu="notes">Notebook</button><button data-menu="back">Checkpoints</button><button data-menu="settings">Settings</button></div>
      <div class="mfoot"><button class="diag" data-diag="1">Diagnostics${n ? ` (${n})` : ""}</button><button class="close" data-close="1">Close</button></div>`, false);
  }
  /** Everything he's heard and found out: the schemes' notes, ideas, fixes, ways in, side jobs, the log. */
  openNotebook() {
    const preps = preparations(this.w);
    this.sheet("notebook", `<h2>Notebook</h2><div class="list"><button data-menu="menu">‹ Back</button></div>${preps.length ? `<h2>Prepared</h2><div class="log">${preps.map((p) => `<p><b>${esc(p.title)}</b> ${esc(p.who)}: ${esc(p.state === "under way" ? `under way. Next: ${p.note}` : p.state === "off" ? `off. ${p.note}` : `${p.what} ${p.state === "ready" ? p.note : "In the match."}`)}</p>`).join("")}</div>` : ""}${notebook(this.w).map((n) => `<h2>${esc(n.title)}</h2><div class="log scheme">${n.lines.map((l) => `<p class="${l.ok ? "ok" : "q"}"><b>${l.ok ? "✓" : "?"}</b> ${esc(l.text)}</p>`).join("")}</div>`).join("")}
      <h2>Your notes</h2><div class="log">${[...this.rules].map((r) => `<p><b>Rule</b> ${esc(r === "post" ? "People leave their post to fix a problem." : r === "food" ? "Ronson goes for food." : r)}</p>`).join("")}${CURIOS.filter((c) => this.curios.has(c.id)).map((c) => `<p><b>Idea</b> ${esc(c.text)}</p>`).join("") || (this.rules.size ? "" : "<p>Nothing yet. Have a look round.</p>")}</div>
      <h2>Fixes (${fixesDone(this.w)}/${FIXES.length})</h2><div class="log">${this.fixesHtml()}</div>
      <h2>Side jobs (${this.mayhemDone.size}/${StadiumScene.MAYHEM.length})</h2><div class="list"><button data-jobs="1" class="primary">Side jobs: what pays ▸</button></div>
      <h2>Ways in you've heard about</h2><div class="log">${LEADS.filter((l) => this.s.stadium!.flags[`lead_${l.id}`]).map((l) => `<p><b>${esc(l.title)}</b> ${esc(l.how)} ${this.s.stadium!.admitted ? "" : `<button class="trk${this.tracked?.kind === "lead" && this.tracked.id === l.id ? " on" : ""}" data-track="lead:${l.id}">${this.tracked?.kind === "lead" && this.tracked.id === l.id ? "Tracking" : "Track"}</button>`}</p>`).join("") || "<p>Nothing yet. Talk to people: locals, staff, the man at the shed.</p>"}</div>
      <h2>What you've heard</h2><div class="log">${this.log.slice(-12).reverse().map((l) => `<p><b>${esc(l.src)}</b> ${esc(l.text)}</p>`).join("") || "<p>Nothing yet.</p>"}</div>`);
  }
  openGoBack(note = "") {
    const cps = this.game2.checkpoints;
    // (Owner, 3 Dec: "a save feature (can save from the checkpoints)". Each checkpoint can be kept on the phone; the
    // title screen and the end of him offer it back.)
    this.sheet("goback", `<h2>Checkpoints</h2><div class="list"><button data-menu="menu">‹ Back</button></div><p>Go back to one: everything since then is undone, and the match will not play out the same way. Or save one on this phone, to carry on from it another time.</p>
      <div class="list">${cps.map((c) => `<div class="cprow"><button data-cp="${c.id}">Back to: ${esc(c.label)}</button><button data-savecp="${c.id}">Save on phone</button></div>`).join("")}${this.s.match!.phase === "break" && this.s.match!.period === 1 && !cps.some((c) => c.id === "halftime") ? `<button data-keepht="1" class="primary">Make half-time a checkpoint</button>` : ""}<span id="loadSlot"></span><button data-new="1">Start a new match day</button></div><p class="small" id="saveNote">${esc(note)}</p>`);
    void savedGame().then((sv) => {
      const n = document.getElementById("saveNote"), slot = document.getElementById("loadSlot");
      if (n && !note) n.textContent = sv ? `Saved on this phone: ${saveLabel(sv)}.` : "Nothing saved on this phone yet.";
      if (slot && sv) slot.outerHTML = `<button data-loadsave="1">Load your save: ${esc(saveLabel(sv))}</button>`;
    });
  }
  /** Keep a checkpoint on the phone, with the ones before it. */
  async saveAt(id: string): Promise<void> {
    const order = ["arrival", "admission", "kickoff", "halftime"], cps = this.game2.checkpoints.filter((c) => order.indexOf(c.id) <= order.indexOf(id)), cp = cps.find((c) => c.id === id);
    if (!cp) return;
    const ok = await writeSave({ v: 1, at: Date.now(), id: cp.id, label: cp.label, round: VENUE.round, campaign: structuredClone(this.game2.campaign), cps, kickoffAt: PACE.base });
    crumb("save", ok ? `saved ${id}` : "save failed");
    this.audio.play(ok ? "chime" : "nope", 0.6);
    if (this.sheetKind === "goback") this.openGoBack(ok ? `Saved on this phone: ${cp.label}. Carry on from it on the title screen, or from the end of a bad day.` : "Couldn't save: this phone won't let the game keep anything (a private window?).");
    const b = ok ? document.querySelector<HTMLButtonElement>(`[data-savecp="${id}"]`) : null;
    if (b) { b.textContent = "Saved ✓"; b.classList.add("primary"); }
  }
  /** Back to the saved checkpoint: its day built afresh, then the state put back as it was. */
  loadSave(sv: Save): void {
    crumb("save", `load ${sv.id}`);
    this.hideDead(); $("ending").hidden = true; this.closeSheet();
    this.newGame(structuredClone(sv.campaign), sv.kickoffAt ?? 540);
    this.restoreSave(sv);
  }
  /** (The day for its fixture is already built.) */
  restoreSave(sv: Save): void {
    this.game2.checkpoints = sv.cps.map((c) => ({ ...c }));
    loadCheckpoint(this.game2, sv.id);
    this.clearGore(); this.setSpeed(1);
    { const pc0 = this.pc; if (pc0) { $("money").textContent = `£${pc0.money}`; this.camX = this.P.sx(pc0.x, pc0.y); this.camY = this.P.sy(pc0.x, pc0.y); } }
    this.alreadyIn(!!this.s.stadium!.admitted, true);
    $("introTitle").textContent = `Your save: ${sv.label}`;
    $("introText").textContent = `England v ${this.s.match!.teams[1].name}, the ${sv.round}. Saved ${saveLabel(sv).split(", ").pop()}. You carry on from ${sv.label.toLowerCase()}; the match will not play out the same way.`;
    this.setZoom();
  }
  openSettings() {
    this.sheet("settings", `<h2>Settings</h2><div class="list"><button data-menu="menu">‹ Back</button>${this.pt ? `<button data-pt="1" class="primary">Playtest report</button>` : ""}<button data-mute="1">${this.audio.muted ? "Sound: off" : "Sound: on"}</button><button data-mini="1">Mini-games: ${this.miniOn ? "on" : "off"}</button><button data-buzz="1">Vibration: ${this.buzzOn ? "on" : "off"}</button><button data-arrow="1">Arrow to the next thing: ${this.arrowOn ? "on" : "off"}</button><button data-lefty="1">Buttons: ${document.body.classList.contains("lefty") ? "left hand" : "right hand"}</button><button data-zoom="1">Zoom: ${esc(this.zoomLabel())}</button><button data-gfx="1">${esc(this.gfxLabel())}</button>${EXTRAS ? `<button data-fp="1">${this.fp.on ? "Back to the overhead view" : "First-person view"}</button>` : ""}<button data-extras="1">Extras (driving, first-person): ${EXTRAS ? "on" : "off"}</button></div>`);
  }

  /** The fixes you've heard about, the ways in you know, and what's done. Nothing you haven't heard. */
  fixesHtml(): string {
    const f = this.s.stadium!.flags;
    const known = FIXES.filter((fx) => f[`fix_${fx.id}`] || f[`fixdone_${fx.id}`]);
    if (!known.length) return "<p>Nothing yet. Their best player, their keeper, the referee: someone round here will know something. Listen.</p>";
    return known.map((fx) => {
      const done = !!f[`fixdone_${fx.id}`], ways = fx.ways.filter((wy) => f[`fixw_${fx.id}_${wy.id}`]);
      const trk = (way: string) => (done ? "" : ` <button class="trk${this.tracked?.kind === "fix" && this.tracked.id === fx.id && (this.tracked.way ?? "") === way ? " on" : ""}" data-track="fix:${fx.id}:${way}">${this.tracked?.kind === "fix" && this.tracked.id === fx.id && (this.tracked.way ?? "") === way ? "Tracking" : "Track"}</button>`);
      return `<p>${done ? "<b>✓</b> <s>" : "☐ <b>"}${esc(fx.title(this.w))}${done ? "</s>" : "</b>"}${ways.length ? "" : trk("")}</p>${ways.map((wy) => `<p class="way">· ${esc(wy.text)}${trk(wy.id)}</p>`).join("") || (done ? "" : `<p class="way">· Nobody's said how. Keep listening, or find your own way.</p>`)}`;
    }).join("");
  }

  /** WP8: after the final whistle the evening is played before the paper comes up: Krunch News, the coach and,
   *  after a win, home. Any other ending (arrested, shot, hospital, the roof) goes straight to the paper. */
  hpShown = -1;
  koTimes: number[] = [];
  evening: Evening | null = null;
  /** How the evening at home went, once it has been played (carried to the next match). */
  homeResult: HomeResult | null = null;
  eveningThen(then: () => void): void {
    const kind = this.s.stadium!.ending?.kind;
    if ((kind !== "through" && kind !== "eliminated") || location.search.includes("noevening")) { then(); return; }
    crumb("evening", "start");
    if (this.sheetKind) this.closeSheet();
    this.closeRing();
    this.boothView?.booth.hush();
    // The ground is put to sleep under it (a phone should not draw two pictures at once), and the evening's own
    // frames tell the health watch that the page is alive.
    const loop = this.game.loop as unknown as { sleep(): void; wake(seamless?: boolean): void };
    try { loop.sleep(); } catch { /* it will stand still under the evening all the same */ }
    this.evening = playEvening({
      audio: this.audio, digest: digest(this.w), footage: (f) => this.hl.forFact(f), salt: this.s.tick + this.game2.campaign.fixture, shez: this.game2.campaign.home?.shez ?? true,
      alive: () => { this.frameAt = performance.now(); },
      done: (home) => {
        this.evening = null; this.homeResult = home; crumb("evening", "done");
        try { loop.wake(true); } catch { /* the watch restarts a loop that will not wake */ }
        guard("ending", then);
      },
    });
  }

  /** Dead, or nicked (owner, 3 Dec: "remove the front page when you die … a short animation of death or arrest,
   *  similar to GTA, and allowing you to restart from the checkpoints"). The animation has played (finale.ts) and
   *  holds, grey; one word lands on it, the day's one line under it, then the ways back. */
  static DEAD_WORD: Record<string, string> = { shot: "BROWN BREAD", beaten: "BATTERED", fell: "BROWN BREAD", hospital: "WRITTEN OFF", arrested: "NICKED", eliminated: "GOING HOME", through: "CHAMPIONS" };
  showDead() {
    const st = this.s.stadium!, e = st.ending!, el = $("dead");
    crumb("ending", `dead:${e.kind}`);
    $("deadWord").textContent = StadiumScene.DEAD_WORD[e.kind] ?? "DONE";
    const fullTime = e.kind === "through" || e.kind === "eliminated", m = this.s.match!;
    const score = `${m.teams[0].name} ${m.score[0]}–${m.score[1]} ${m.teams[1].name}${m.shootout ? ` (${m.shootout.scored[0]}–${m.shootout.scored[1]} on penalties)` : ""}.`;
    $("deadText").textContent = !fullTime ? e.text : e.kind === "through" ? `${score} England have won the World Cup. You were there. In a manner of speaking.` : `${score} ${st.flags.forfeit ? e.text : "England are out of the World Cup."}`;
    // (No little box saying the big word again: "NICKED" over "Nicked." Critic, 4 Dec.)
    { const norm = (t: string | null) => (t ?? "").toLowerCase().replace(/[^a-z]/g, ""); const dt = $("deadText"); dt.style.display = norm(dt.textContent) === norm($("deadWord").textContent) ? "none" : ""; }
    el.classList.toggle("nick", e.kind === "arrested");
    el.classList.toggle("won", e.kind === "through");
    const ways = $("deadWays"); ways.textContent = "";
    const add = (label: string, data: Record<string, string>, primary = false) => {
      const b = document.createElement("button"); b.textContent = label; if (primary) b.className = "primary";
      Object.assign(b.dataset, data); ways.appendChild(b); return b;
    };
    // The latest checkpoint first and loudest: that is the one anybody wants.
    // (The Cup won: one way on, a new tournament; no rewinding the best day of his life.)
    // (In the story: the job he was on, and nothing else to choose between. A failed job is tried again. Film, 10 Dec.)
    const cps = e.kind === "through" ? [] : this.game2.checkpoints.slice().reverse().slice(0, this.jobs ? 1 : undefined);
    cps.forEach((c, i) => add(this.jobs ? `Try again: ${c.label.replace(/^Job: /, "")}` : `Back to: ${c.label}`, { cp: c.id }, i === 0));
    void savedGame().then((sv) => { if (!sv || el.hidden || this.jobs) return; const b = document.createElement("button"); b.textContent = `Load your save: ${saveLabel(sv)}`; b.dataset.loadsave = "1"; ways.insertBefore(b, ways.lastChild); });
    add(e.kind === "through" ? "Win it again: a new tournament" : "Restart the tournament", { new: "1" }, !cps.length);
    el.hidden = false; document.body.classList.add("deadcard");
    // (A thump as the word lands; the music after it. The Cup won gets its music and no thump.)
    if (e.kind !== "through") { this.audio.play("punch", 1, { rate: 0.55 }); this.audio.play("bodyfall", 0.8, { rate: 0.7 }); this.buzz([60, 40, 120]); }
    setTimeout(() => { if (!el.hidden) void this.audio.music(e.kind === "through" ? "mus_win" : "mus_lose", false); }, e.kind === "through" ? 200 : 700);
  }
  // (Also the end-of-him dimming: before the match starts the frame loop never gets as far as clearing it, and it
  // would leave the new day's opening invisible and untouchable.)
  hideDead() { $("dead").hidden = true; document.body.classList.remove("deadcard", "dying", "bled", "ending-him"); const bg = this.stage?.world?.bunting; if (bg) bg.visible = true; }

  showEnding() {
    const st = this.s.stadium!, e = st.ending!;
    // (Owner, 3 Dec: no front page after the match either: the news has said it. Through, and there is another round:
    // straight on to what to bring. Out, or the Cup won: the one-word card, the score, and the ways back.)
    if (e.kind === "through" && this.game2.campaign.fixture < FIXTURES.length - 1) { crumb("ending", "through: on"); this.continueTournament(); return; }
    this.showDead();
  }


  // ---------- Wiring ----------
  wireHud() {
    // (No Start button since 4 Dec: begin() runs when the curtain lifts.)
    $("prepGo").addEventListener("click", () => {
      if (!this.pendingCampaign) return;
      $("prep").hidden = true;
      this.newGame(this.pendingCampaign);
      this.pendingCampaign = null;
      this.setSpeed(1);
    });
    // Phones may suspend audio; any tap brings it back.
    window.addEventListener("pointerdown", () => { if (this.started) void this.audio.unlock(); this.pt?.active(false); });
    // iOS Safari: no pinch-zoom and no double-tap zoom of the page (quick taps to walk were zooming it in,
    // leaving the HUD off-screen and the stick dead). And if it ever does get zoomed, snap it back.
    for (const ev of ["gesturestart", "gesturechange", "gestureend", "dblclick"]) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false } as AddEventListenerOptions);
    let lastTouchEnd = 0;
    document.addEventListener("touchend", (e) => { const n = Date.now(); const onUi = !!(e.target as HTMLElement)?.closest?.("button,textarea,input,a,label,[data-who],[data-cp]"); if (n - lastTouchEnd < 350 && !onUi) e.preventDefault(); lastTouchEnd = n; }, { passive: false });
    document.addEventListener("touchmove", (e) => { if ((e as TouchEvent).touches.length > 1) e.preventDefault(); }, { passive: false });
    const vv = window.visualViewport;
    if (vv) vv.addEventListener("resize", () => {
      if (vv.scale <= 1.01) return;
      const meta = document.querySelector('meta[name="viewport"]') as HTMLMetaElement | null;
      if (meta) { const c = meta.content; meta.content = c.replace(/maximum-scale=[^,]*/, "maximum-scale=1.0001"); setTimeout(() => { meta.content = c; }, 60); }
      window.scrollTo(0, 0);
    });
    // Hold the button to wind up a haymaker (on a punch); a tap is an ordinary swing.
    const holdable = (el: HTMLElement, get: () => Option | null, first?: (o: Option, held: boolean) => boolean) => {
      let t0 = 0, timer = 0;
      el.addEventListener("pointerdown", () => { if (el.id === "act" && this.hands.combat) return; t0 = performance.now(); clearTimeout(timer); timer = window.setTimeout(() => { const o = get(); if (o?.action?.verb === "strike") el.classList.add("charged"); }, 380); });
      el.addEventListener("click", () => {
        if (el.id === "act" && this.hands.combat) return; // (fight mode: the press itself was the blow; hands.ts)
        clearTimeout(timer); el.classList.remove("charged");
        const o = get(), held = t0 ? performance.now() - t0 : 0; t0 = 0;
        // Held on anything but a punch: everything else you could do here (the More list).
        if (el.id === "act" && held > 600 && o?.action?.verb !== "strike") { this.buzz(20); this.openMore(); return; }
        if (o && first?.(o, held > 380)) return;
        // Sat watching, getting up takes two taps: one tap is what people do to stop the skip, or by accident, and
        // up he got and missed the kick-off (critic, 5 Dec). The first says what the second does.
        if (el.id === "act" && o?.action?.verb === "stand" && this.pc?.seated && performance.now() > this.standArmed) {
          this.standArmed = performance.now() + 3500; this.buzz(10);
          if (this.skipping) this.stopSkip();
          this.hint("Tap again to leave your seat. You'll miss what happens on the pitch.", 3500);
          return;
        }
        this.standArmed = 0;
        this.run(o && held > 380 && o.action?.verb === "strike" && o.action.arg !== "takedown" ? { ...o, action: { ...o.action, arg: "haymaker" } } : o);
      });
    };
    holdable($("act"), () => this.mainOpt);
    $("dressBtn").addEventListener("click", () => { const o = this.dressOpt; if (o) { this.buzz(15); this.run(o); } });
    this.hands.wire();
    $("throw").addEventListener("click", () => this.throwNow());
    {
      // Tap the slot: use what's in your hand on something (or the Bag, for things you don't aim). Hold it: the Bag.
      const ub = $("useBtn"); let t0 = 0, timer = 0, longed = false;
      ub.addEventListener("pointerdown", () => { t0 = performance.now(); longed = false; timer = window.setTimeout(() => { longed = true; this.openBag("items"); }, 420); });
      ub.addEventListener("pointerup", () => clearTimeout(timer));
      ub.addEventListener("pointercancel", () => clearTimeout(timer));
      ub.addEventListener("click", () => {
        if (longed) return; void t0;
        if (this.useMode) { this.endUse(); return; }
        this.sheetKind === "bag" ? this.closeSheet() : this.openBag("items");
      });
    }
    $("useBanner").addEventListener("click", (e) => { if ((e.target as HTMLElement).closest("[data-nouse]")) this.endUse(); if ((e.target as HTMLElement).closest("[data-nohunt]")) this.endHunt(); });
    $("betBtn").addEventListener("click", () => (this.sheetKind === "bet" ? this.closeSheet() : this.openBet()));
    // The punch button: at arm's length it lands now; a few steps off, he walks in and lands it.
    holdable($("hit"), () => (this as any).hitOpt ?? null, (o, hay) => {
      const far = (o as { far?: string }).far;
      if (!far || !this.s.actors[far]) return false;
      this.setPursue({ id: far, kind: hay ? "haymaker" : "punch", until: performance.now() + 6000, path: [], pathAt: 0 });
      return true;
    });
    $("moreBtn").addEventListener("click", () => (this.sheetKind === "more" ? this.closeSheet() : this.openMore()));
    // Instinct: hold it (or I on a keyboard) to see what you can use and where they're looking.
    const instOn = (e?: Event) => { e?.preventDefault(); this.instinct = true; $("instBtn").classList.add("on"); };
    const instOff = () => { this.instinct = false; $("instBtn").classList.remove("on"); };
    $("instBtn").addEventListener("pointerdown", instOn);
    for (const ev of ["pointerup", "pointercancel", "pointerleave"]) $("instBtn").addEventListener(ev, instOff);
    window.addEventListener("keydown", (e) => { if (e.key.toLowerCase() === "i" && this.started) instOn(); });
    window.addEventListener("keyup", (e) => { if (e.key.toLowerCase() === "i") instOff(); });
    // Folded: open it out. Open: Side jobs opens the jobs sheet, anywhere else folds it again.
    $("refBar").addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest("button") as HTMLElement | null; const o = b ? this.refOpts[Number(b.dataset.ref)] : null; if (o) { this.run(o); this.buzz(30); } });
    $("koSkip").addEventListener("click", (ev) => { ev.stopPropagation(); this.skipToKickoff(); });
    // (Tapping the objectives turns the arrow to the next one on or off; the menu is the ☰ button.)
    $("jobEnd").addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest("button") as HTMLElement | null; if (b?.dataset.job) this.jobsView.choose(b.dataset.job as "on" | "again"); });
    window.addEventListener("pointerdown", () => { if (document.body.classList.contains("setpiece")) this.jobsView.tap(); });
    $("plan").addEventListener("click", () => {
      if (this.sheetKind === "menu") { this.closeSheet(); this.setSpeed(1); return; }
      // (Since 6 Dec a tap says the step again in full; the arrow is switched in Settings.)
      const now = performance.now(), open = now < this.planLineUntil;
      this.planLineUntil = open ? 0 : now + 9000; this.planAt = 0;
    });
    $("fst").addEventListener("click", (e) => { const t = (e.target as HTMLElement).closest("button") as HTMLElement | null; if (t?.dataset.fst) this.hint(t.dataset.fst); });
    $("todo").addEventListener("click", (e) => {
      const now = performance.now();
      if (now >= this.todoOpenUntil) this.todoOpenUntil = now + 9000;
      else if ((e.target as HTMLElement).closest(".side")) this.openJobs();
      else this.todoOpenUntil = 0;
      this.todoAt = 0; this.updateGuides();
    });
    try { if (localStorage.getItem("kd-lefty") === "1") document.body.classList.add("lefty"); } catch { /* */ }
    $("lineBtn").addEventListener("click", (ev) => { ev.stopPropagation(); const r = dispatch(this.w, { verb: "line", actor: this.pc.id }); if (!r.ok) this.hint(r.reason ?? ""); $("lineBtn").hidden = true; });
    $("bagBtn").addEventListener("click", () => (this.sheetKind === "bag" ? this.closeSheet() : this.openBag()));
    $("ideaChip").addEventListener("click", (ev) => { ev.stopPropagation(); clearTimeout(this.ideaTimer); $("ideaChip").hidden = true; this.audio.play("tap", 0.7); this.hands.openIdeas(this.ideaKey); });
    $("phoneBtn").addEventListener("click", () => (this.sheetKind === "phone" ? this.closeSheet() : this.openPhone()));
    $("scopeFire").addEventListener("pointerdown", (e) => { e.stopPropagation(); this.fire(); });
    $("scopeExit").addEventListener("click", () => this.exitScope());
    const steadyOn = (e: Event) => { e.stopPropagation(); this.steadyFrom = performance.now(); $("scopeSteady").classList.add("on"); };
    const steadyOff = () => { this.steadyFrom = 0; $("scopeSteady").classList.remove("on"); };
    $("scopeSteady").addEventListener("pointerdown", steadyOn);
    for (const ev of ["pointerup", "pointercancel", "pointerleave"]) $("scopeSteady").addEventListener(ev, steadyOff);
    const touch = window.matchMedia?.("(pointer: coarse)").matches;
    if (touch) document.body.classList.add("touch");
    try { const saved = localStorage.getItem("kd-zoom3"); const z = saved ? +saved : 0; if (ZOOMS.includes(z)) this.zoomLevel = z; } catch { /* ignore */ }
    $("zoomBtn").textContent = this.zoomLabel();
    $("zoomBtn").addEventListener("click", () => this.cycleZoom());
    $("zoomBtn").hidden = false;
    // Pinch to zoom (two fingers on the world, above the thumb controls), and the wheel on a desktop.
    {
      let pd = 0;
      const span = (e: TouchEvent) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      const onWorld = (e: TouchEvent) => e.touches.length === 2 && !this.sheetKind && [0, 1].every((i) => e.touches[i].clientY < window.innerHeight * 0.66 && !(e.touches[i].target as HTMLElement)?.closest?.("button, .sheet, #hud"));
      window.addEventListener("touchstart", (e) => { pd = onWorld(e) ? span(e) : 0; if (pd) this.pinchAt = performance.now(); }, { passive: true });
      window.addEventListener("touchmove", (e) => {
        if (!pd || e.touches.length !== 2) return;
        const d = span(e); this.pinchAt = performance.now();
        if (d > pd * 1.22) { this.zoomBy(1); pd = d; } else if (d < pd * 0.82) { this.zoomBy(-1); pd = d; }
      }, { passive: true });
      window.addEventListener("touchend", () => { pd = 0; }, { passive: true });
      window.addEventListener("wheel", (e) => { if (this.sheetKind || !this.started) return; const now = performance.now(); if (now - this.pinchAt < 180) return; this.pinchAt = now; this.zoomBy(e.deltaY < 0 ? 1 : -1); }, { passive: true });
    }
    $("fpBtn").addEventListener("click", () => this.toggleFirstPerson());
    $("viewBtn").textContent = this.driveView === "chase" ? "Chase" : this.driveView === "cab" ? "Cab" : "Map";
    $("viewBtn").addEventListener("click", () => this.cycleDriveView());
    $("hornBtn").addEventListener("click", () => this.honk());
    $("menuBtn").addEventListener("click", () => (StadiumScene.MENUS.has(this.sheetKind ?? "") ? (this.closeSheet(), this.setSpeed(1)) : this.openMenu()));
    for (const n of [1, 2, 4]) $("sp" + n).addEventListener("click", () => { this.chosenSpeed = n; this.broadcast.unslow(); this.setSpeed(n); }); // (his at once, whatever shot is up)
    const onSheetClick = (ev: Event) => {
      const b = (ev.target as HTMLElement).closest("button") as HTMLButtonElement | null;
      if (!b) return;
      const d = b.dataset;
      if (!d.buy && !d.bag) this.audio.play("tap", 0.5);
      if (d.close) { if (StadiumScene.MENUS.has(this.sheetKind ?? "")) this.setSpeed(1); this.closeSheet(); return; }
      if (d.opt) { this.run(((this as any).moreOpts as Option[])[+d.opt]); this.closeSheet(); return; }
      if (d.plan !== undefined) { dispatch(this.w, { verb: "plan", actor: this.pc.id, arg: d.plan }); this.closeSheet(); this.planLineUntil = 0; return; }
      if (d.pm) { const m = this.personItems[+d.pm]; this.closeSheet(); if (m) this.choosePerson(m); return; }
      if (d.buy) {
        const r = dispatch(this.w, { verb: "buy", actor: this.pc.id, target: { k: "actor", id: d.who! }, arg: d.buy });
        if (r.ok) this.bought(b, d.buy, +(d.price ?? 0));
        else { this.audio.play("nope", 0.8); b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); this.hint(r.reason === "not enough money" ? "You can't afford that." : r.reason ?? ""); }
        setTimeout(() => this.sheetKind === "shop" && this.openShop(d.who!), 420);
        return;
      }
      if (d.pawn) {
        const nicked = !!this.w.state.items[d.pawn]?.stolenFrom && !!this.w.state.actors[this.w.state.items[d.pawn].stolenFrom!]?.npc;
        const r = dispatch(this.w, { verb: "pawn", actor: this.pc.id, target: { k: "actor", id: d.who! }, item: d.pawn });
        if (r.ok && nicked) setTimeout(() => { this.pcLine = { text: "In the window. He'll see that. Heh.", until: performance.now() + 2800 }; }, 600);
        if (r.ok) { this.audio.play("kaching", 1); const money = $("money"); money.classList.remove("spent"); void money.offsetWidth; money.classList.add("spent"); }
        else { this.audio.play("nope", 0.8); this.hint(r.reason === "he won't take that" ? "\"I'm not touching that.\"" : r.reason ?? ""); }
        setTimeout(() => this.sheetKind === "shop" && this.openShop(d.who!), 300);
        return;
      }
      if (d.bet) { const r = dispatch(this.w, { verb: "bet", actor: this.pc.id, arg: d.bet, amount: +d.amt! }); if (!r.ok) this.hint(r.reason ?? ""); this.openBet(); return; }
      if (d.report) { const r = dispatch(this.w, { verb: "report", actor: this.pc.id, target: { k: "actor", id: d.report } }); if (!r.ok) this.hint(r.reason ?? ""); this.closeSheet(); return; }
      if (d.putdown) {
        const r = dispatch(this.w, { verb: "drop", actor: this.pc.id, item: d.putdown });
        if (!r.ok) this.hint(r.reason ?? "Can't put that down here"); else this.audio.play("tap", 0.7);
        this.openLoot(d.who!); return;
      }
      if (d.loot) {
        const r = dispatch(this.w, { verb: "loot", actor: this.pc.id, target: { k: "actor", id: d.who! }, arg: d.loot });
        if (!r.ok) { this.hint(r.reason ?? ""); this.closeSheet(); return; }
        this.audio.play("pickup", 0.9);
        if (d.loot === "all") this.closeSheet(); else this.openLoot(d.who!);
        return;
      }
      if (d.plant) { this.plantPut(d.plant, d.def ?? "", d.pp as "home" | "away", +(d.lines ?? 0)); return; }
      if (d.stock) {
        const r = dispatch(this.w, { verb: "scheme", actor: this.pc.id, arg: `balls:stock_${d.stock}` });
        if (!r.ok) { this.audio.play("nope", 0.8); this.hint(r.reason ?? ""); } else { const money = $("money"); money.classList.remove("spent"); void money.offsetWidth; money.classList.add("spent"); }
        setTimeout(() => this.sheetKind === "balls" && this.openWorks(), 250);
        return;
      }
      if (d.sact) {
        const r = dispatch(this.w, { verb: "scheme", actor: this.pc.id, arg: d.sact });
        if (!r.ok) { this.audio.play("nope", 0.8); this.hint(r.reason ?? ""); }
        if (d.sact === "balls:lever" || d.sact.startsWith("special:send_") || !r.ok) this.closeSheet(); else setTimeout(() => (d.sact!.startsWith("balls") ? this.openWorks() : this.openPlant()), 250);
        return;
      }
      if (d.pipe) { this.pipePut(d.pipe, d.def ?? ""); return; }
      // (At its hatch already, it goes straight in; chosen from the plant sheet, he walks the step first.)
      if (d.dose && d.dp) { this.plantPut(d.arg!, "powder", d.dp as "home" | "away", 0, +d.dose); return; }
      if (d.dose) { const r = dispatch(this.w, { verb: "scheme", actor: this.pc.id, arg: d.arg!, amount: +d.dose }); if (!r.ok) this.hint(r.reason ?? ""); this.closeSheet(); return; }
      if (d.bribe) { const r = dispatch(this.w, { verb: "bribe", actor: this.pc.id, target: { k: "actor", id: d.who! }, amount: +d.bribe }); if (!r.ok) this.hint(r.reason ?? ""); this.closeSheet(); return; }
      if (d.tab) { this.openBag(d.tab as "items" | "wardrobe" | "ideas"); return; }
      if (d.idea) { this.hands.useIdea(d.idea); return; }
      if (d.tile) { this.hands.useTile(d.tile, b); return; }
      if (d.bag) {
        const o = ((this as any)[`bag_${d.bag}`] as Option[])[+d.i!];
        if (o?.sheet?.kind === "phone") { this.openPhone(); return; }
        if (o?.action) {
          const def = this.s.items[o.action.item ?? ""]?.def;
          const r = dispatch(this.w, o.action);
          if (!r.ok) { this.audio.play("nope", 0.8); this.hint(r.reason ?? ""); }
          else {
            const v = o.action.verb;
            const food = def && ITEM_DEFS[def]?.props.includes("food"), drink = def && ITEM_DEFS[def]?.props.includes("liquid");
            this.audio.play(v === "wear" || v === "remove" ? "wear" : v === "consume" ? (drink ? "gulp" : food ? "munch" : "pickup") : "tap", 0.9);
            // Changed: show him off in it.
            if ((v === "wear" || v === "remove") && def && ITEM_DEFS[def]?.slot) { this.openWardrobe(); return; }
            if (v === "radio") { this.closeSheet(); return; }
          }
        }
        this.openBag(); return;
      }
      if (d.try) { this.tryOn(d.try); return; }
      if (d.turn) { this.mirrorDir = (this.mirrorDir + 8 + +d.turn) % 8; clearInterval(this.mirrorTimer); this.drawMirror(); return; }
      if (d.wd) {
        if (d.wd === "look") { this.openWardrobe(); return; }
        if (d.wd === "bag") { this.openBag("items"); return; }
        const r = dispatch(this.w, { verb: d.wd, actor: this.pc.id });
        if (!r.ok) { this.hint(r.reason ?? ""); return; }
        this.audio.play("wear", 0.9);
        this.openWardrobe(); return;
      }
      if (d.pt) { void this.placeCall(d.pt); return; }
      if (d.ph) {
        if (d.ph === "back") { this.openPhone(); return; }
        if (d.ph === "bets") { this.openBet(); return; }
        if (d.ph === "police" || d.ph === "boxer") { this.openPhoneTargets(d.ph); return; }
        if (d.ph === "ref") { this.openRefBribe(); return; }
        void this.placeCall(d.ph); return;
      }
      if (d.cp) { loadCheckpoint(this.game2, d.cp as any); if (this.jobs) this.jobsView.again(); this.hl.dropAfter(this.s.tick); this.clearGore(); this.closeSheet(); $("ending").hidden = true; this.hideDead(); this.setSpeed(1); if (!this.jobs) this.hint("Back to the checkpoint."); this.setZoom(); return; }
      if (d.useit) { this.closeSheet(); this.startUse(d.useit); return; }
      if (d.pt) { this.closeSheet(); this.ptReport(); return; }
      if (d.diag) { this.panel?.show(); return; }
      if (d.arrow) { this.arrowOn = !this.arrowOn; try { localStorage.setItem("kd-arrow", this.arrowOn ? "1" : "0"); } catch { /* */ } this.openSettings(); return; }
      if (d.extras) { setExtras(!EXTRAS); try { localStorage.setItem("kd-extras", EXTRAS ? "1" : "0"); } catch { /* */ } if (!EXTRAS && this.fp?.on) this.toggleFirstPerson(); this.openSettings(); return; }
      if (d.keepht) { saveCheckpoint(this.game2, "halftime", "Half-time"); this.hint("Saved. Half-time's under Checkpoints now if it all goes wrong."); this.openGoBack(); return; }
      if (d.new) { this.hideDead(); this.newGame(); this.closeSheet(); this.setSpeed(1); $("ending").hidden = true; return; }
      if (d.savecp) { void this.saveAt(d.savecp); return; }
      if (d.loadsave) { void savedGame().then((sv) => { if (sv) this.loadSave(sv); else this.hint("Nothing saved on this phone."); }); return; }
      if (d.next) { this.continueTournament(); return; }
      if (d.mute) { this.audio.toggleMute(); this.openSettings(); return; }
      if (d.jobs) { this.openJobs(); return; }
      if (d.mini) { this.miniOn = !this.miniOn; try { localStorage.setItem("kd-mini", this.miniOn ? "1" : "0"); } catch { /* */ } this.openSettings(); return; }
      if (d.buzz) { this.buzzOn = !this.buzzOn; try { localStorage.setItem("kd-buzz", this.buzzOn ? "1" : "0"); } catch { /* */ } this.buzz(40); this.openSettings(); return; }
      if (d.lefty) { const on = document.body.classList.toggle("lefty"); try { localStorage.setItem("kd-lefty", on ? "1" : "0"); } catch { /* */ } this.openSettings(); return; }
      if (d.headin) { dispatch(this.w, { verb: "headin", actor: this.pc.id }); this.closeSheet(); this.setSpeed(1); return; }
      if (d.skipko) { this.closeSheet(); this.skipToKickoff(); return; }
      if (d.menu) { if (d.menu === "notes") this.openNotebook(); else if (d.menu === "back") this.openGoBack(); else if (d.menu === "settings") this.openSettings(); else this.openMenu(); return; }
      if (d.track) {
        const [kind, id, way] = d.track.split(":");
        const same = this.tracked && this.tracked.kind === kind && this.tracked.id === id && (this.tracked.way ?? "") === (way ?? "");
        this.tracked = same ? null : { kind: kind as Tracked["kind"], id, way: way || undefined };
        this.closeSheet(); this.setSpeed(1);
        // (Said once. After that the star and the line under the objectives say it: critic, 3 Dec, the same words twice.)
        if (this.tracked && !this.trackTold) { const t = trackTarget(this.w, this.tracked); if (t) { this.trackTold = true; this.hint("Follow the star."); /* (The panel above already names it: the name twice was noise. Critic, 3 Dec.) */ } }
        return;
      }
      if (d.zoom) { this.cycleZoom(); this.openSettings(); return; }
      // Graphics: 3D to classic takes effect at once; classic to 3D on the next start (the world is built at load).
      if (d.gfx) { if (this.stage) { remember3D(false); this.gfxNote = ""; this.drop3D(); } else { remember3D(true); this.gfxNote = "3D next start"; } this.openSettings(); return; }
      if (d.fp) { this.toggleFirstPerson(); this.closeSheet(); this.setSpeed(1); return; }
    };
    $("sheet").addEventListener("click", onSheetClick);
    $("ending").addEventListener("click", onSheetClick);
    $("dead").addEventListener("click", onSheetClick);

    // E or space: on release, a swing (a haymaker if held), or whatever the main button does.
    window.addEventListener("keyup", (e) => {
      const k = e.key.toLowerCase();
      if ((k !== "e" && k !== " ") || !this.started || !this.keyHeldAt) return;
      if (this.s.stadium!.vehicles.bus?.drivenBy === this.pc.id) { this.keyHeldAt = 0; return; }
      const o = this.mainOpt, held = performance.now() - this.keyHeldAt;
      this.keyHeldAt = 0;
      if (this.hands.combat) { this.hands.release(); return; }
      this.run(o && held > 380 && o.action?.verb === "strike" && o.action.arg !== "takedown" ? { ...o, action: { ...o.action, arg: "haymaker" } } : o);
    });
    window.addEventListener("keydown", (e) => {
      if (!this.started) { if (e.key === "Enter") this.begin(); return; }
      const k = e.key.toLowerCase();
      if ((k === "h" || k === "e") && this.s.stadium!.vehicles.bus?.drivenBy === this.pc.id) { this.honk(); return; }
      if (k === "e" || k === " ") { e.preventDefault(); if (!e.repeat) { this.keyHeldAt = performance.now(); this.hands.pressAct(); } }
      else if (k === "q") this.throwNow();
      else if (k === "f") this.hands.setCombat(!this.hands.combat);
      else if (k === "r") (this.sheetKind === "more" ? this.closeSheet() : this.openMore());
      else if (k === "tab" || k === "i") { e.preventDefault(); this.sheetKind === "bag" ? this.closeSheet() : this.openBag(); }
      else if (k === "escape") { this.sheetKind ? (this.sheetKind === "menu" && this.setSpeed(1), this.closeSheet()) : this.openMenu(); }
      else if (k === "`") this.toggleDebug();
      else if (k === "z") this.cycleZoom();
      else if (k === "v") this.toggleFirstPerson();
      else if (/^[1-9]$/.test(k) && this.sheetKind === "more") this.run(((this as any).moreOpts as Option[])[+k - 1]);
    });
    // Debug: three taps on the score.
    let taps: number[] = [];
    $("score").addEventListener("pointerdown", () => { const now = performance.now(); taps = taps.filter((t) => now - t < 700); taps.push(now); if (taps.length >= 3) { taps = []; this.toggleDebug(); } });
  }

  wireInput() {
    const joy = $("joy"), knob = $("knob");
    const canvas = this.game.canvas;
    canvas.addEventListener("pointerdown", (e) => {
      if (!this.started) return;
      if (this.huntPick) { try { canvas.setPointerCapture(e.pointerId); } catch { /* */ } this.huntPointer(e, "down"); return; }
      if (this.sceneOn) { this.skipScene(); return; }
      // Any other tap puts the ring away (a tap on someone opens theirs instead); that tap doesn't walk you anywhere.
      const hadRing = !!this.ring || !!this.sheetKind;
      this.closeRing();
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left, y = e.clientY - rect.top;
      if (this.hands.combat && this.pc) {
        const cam0 = this.cameras.main, wx0 = cam0.worldView.x + (x * DPR) / cam0.zoom, wy0 = cam0.worldView.y + (y * DPR) / cam0.zoom;
        const gp0 = this.P.unproject(wx0, wy0 + 0.9 * this.P.KZ * this.P.S), who0 = this.stage ? this.pickAt(wx0, wy0).who : this.personAt(gp0.x, gp0.y);
        if (who0 && this.hands.tapPerson(who0, true)) { this.picked = who0.id; return; }
      }
      if (x < rect.width * 0.45 && this.joyId === -1) {
        // Keep the ring clear of the screen edges, so the bottom swipe area never swallows the release.
        const ox = Math.max(70, Math.min(window.innerWidth - 70, e.clientX)), oy = Math.max(70, Math.min(window.innerHeight - 80, e.clientY));
        this.joyId = e.pointerId; this.joyOx = ox; this.joyOy = oy; this.jx = this.jy = 0;
        this.tapStart = { x: e.clientX, y: e.clientY, at: performance.now(), far: false, hadRing };
        joy.hidden = false; joy.style.left = `${ox}px`; joy.style.top = `${oy}px`; knob.style.transform = "";
        try { canvas.setPointerCapture(e.pointerId); } catch { /* not all browsers allow it */ }
        move(e);
      } else {
        // Tap someone to aim at them.
        const cam = this.cameras.main, P = this.P;
        const wx = cam.worldView.x + (x * DPR) / cam.zoom, wy = cam.worldView.y + (y * DPR) / cam.zoom;
        const gp = P.unproject(wx, wy + 0.9 * P.KZ * P.S);
        const hit = this.stage && this.pc ? this.pickAt(wx, wy) : null;
        const best = hit ? hit.who : this.personAt(gp.x, gp.y);
        if (this.useMode) { const g = this.groundAt(e.clientX, e.clientY); this.useAt(g.x, g.y, best); return; }
        this.picked = best ? best.id : null;
        if (best && this.hands.tapPerson(best, true)) return;
        if (best) this.openPerson(best.id);
        else { if (hadRing) this.closeRing(); const g = this.groundAt(e.clientX, e.clientY); this.tapWorld(g.x, g.y, hit); }
      }
    });
    function move(this: void, e: PointerEvent): void { if (scene.huntPick) { scene.huntPointer(e, "move"); return; } scene.joyMove(e, knob); }
    const scene = this;
    const release = () => { this.joyId = -1; this.jx = this.jy = 0; joy.hidden = true; };
    const up = (e: PointerEvent) => {
      if (this.huntPick) { if (e.type === "pointerup" || e.type === "pointercancel") this.huntPointer(e, "up"); return; }
      if (e.pointerId !== this.joyId) return;
      const t = this.tapStart;
      this.tapStart = null;
      release();
      // A tap, not a push of the stick: if there's someone under it, their menu.
      if (t && !t.far && performance.now() - t.at < 350 && e.type === "pointerup") {
        const rect = canvas.getBoundingClientRect(), cam = this.cameras.main, P = this.P;
        const wx = cam.worldView.x + ((t.x - rect.left) * DPR) / cam.zoom, wy = cam.worldView.y + ((t.y - rect.top) * DPR) / cam.zoom;
        const gp = P.unproject(wx, wy + 0.9 * P.KZ * P.S);
        const hit = this.stage && this.pc ? this.pickAt(wx, wy) : null;
        const who = hit ? hit.who : this.personAt(gp.x, gp.y);
        if (this.useMode) { const g = this.groundAt(t.x, t.y); this.useAt(g.x, g.y, who); }
        else if (who) { this.picked = who.id; if (!this.hands.tapPerson(who, false)) this.openPerson(who.id); }
        else { if (t.hadRing) this.closeRing(); const g = this.groundAt(t.x, t.y); this.tapWorld(g.x, g.y, hit); }
      }
    };
    canvas.addEventListener("pointermove", move);
    window.addEventListener("pointermove", move);
    for (const ev of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
      canvas.addEventListener(ev, up as EventListener);
      window.addEventListener(ev, up as EventListener);
    }
    // Belt and braces for phones: if no finger is on the left half any more, let go.
    const checkTouches = (e: TouchEvent) => {
      if (this.joyId === -1) return;
      const anyLeft = Array.from(e.touches).some((t) => t.clientX < window.innerWidth * 0.5);
      if (!anyLeft) release();
    };
    window.addEventListener("touchend", checkTouches, { passive: true });
    window.addEventListener("touchcancel", checkTouches, { passive: true });
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", () => { if (document.hidden) release(); });
  }

  tapStart: { x: number; y: number; at: number; far: boolean; hadRing?: boolean } | null = null;
  joyMove(e: PointerEvent, knob: HTMLElement) {
    if (e.pointerId !== this.joyId) return;
    if (this.tapStart && Math.hypot(e.clientX - this.tapStart.x, e.clientY - this.tapStart.y) > 14) this.tapStart.far = true;
    let dx = (e.clientX - this.joyOx) / 50, dy = (e.clientY - this.joyOy) / 50;
    const l = Math.hypot(dx, dy);
    if (l > 1.25) { dx *= 1.25 / l; dy *= 1.25 / l; }
    this.jx = dx; this.jy = dy;
    knob.style.transform = `translate(${dx * 40}px, ${dy * 40}px)`;
  }

  toggleDebug() {
    const el = $("debug");
    if (!el.hidden) { el.hidden = true; return; }
    const tp = (x: number, y: number) => () => { const pc = this.pc; pc.x = x; pc.y = y; pc.hiddenIn = undefined; pc.heldBy = undefined; pc.seated = false; };
    const acts: [string, () => void][] = [
      ["Give £500", () => { this.pc.money += 500; }],
      ["Jump to the final", () => { const c = newCampaign(); c.fixture = 2; c.notoriety = 2; c.stash = ["shirt_eng", "wig", "moustache", "censored_bar"]; c.loadout = c.stash.slice(); c.money = 120; this.newGame(c); $("debug").hidden = true; }],
      ["Jump to the semi-final", () => { const c = newCampaign(); c.fixture = 1; c.notoriety = 1; c.stash = ["shirt_eng", "sunglasses", "flat_cap", "knife"]; c.loadout = c.stash.slice(); this.newGame(c); $("debug").hidden = true; }],
      ["Give a ticket", () => { spawnItem(this.s, "ticket", { k: "pocket", a: this.pc.id }); }],
      ["Skip to kick-off", () => { this.unlerp(); const m = this.s.match!; if (m.phase === "pre") { const n = Math.max(0, m.phaseUntil - this.s.tick - 600); for (let i = 0; i < n; i++) stepGame(this.game2); } }],
      ["Skip 60 seconds", () => { this.unlerp(); for (let i = 0; i < 3600; i++) stepGame(this.game2); }],
      ["Play to the end", () => { this.unlerp(); let n = 0; while (!this.s.stadium!.ending && n++ < 60 * 60 * 45) stepGame(this.game2); }],
      ["Wear England kit", () => { spawnItem(this.s, "kit_eng", { k: "worn", a: this.pc.id, slot: "outer" }); }],
      ["Wear police uniform", () => { spawnItem(this.s, "police_uniform", { k: "worn", a: this.pc.id, slot: "outer" }); }],
      ["Go to the hotel", tp(SPOTS.busPark.x - 3, SPOTS.busPark.y + 4)],
      ["Go to the dog", tp(dogPost().x + 1.5, dogPost().y)],
      ["Wear referee's kit", () => { spawnItem(this.s, "ref_kit", { k: "worn", a: this.pc.id, slot: "outer" }); spawnItem(this.s, "whistle", { k: "pocket", a: this.pc.id }); }],
      ["Go to concourse", tp(0, 41)],
      ["Go to the stands", tp(-10, 32)],
      ["Go to dressing rooms", tp(0, -45)],
      ["Go to the pub", tp(-44, 70)],
      ["Go to the lorry", tp(-26, 69)],
      ["Go to staff door", tp(59.5, 53)],
      ["Bribe their keeper", () => { const gk = playing(this.s, this.s.match!, 1).find((a) => a.fb!.role === "GK"); if (gk) bribePlayer(this.w, gk.id); }],
      ["Bribe the referee", () => biasReferee(this.w, 0, 0.8)],
      ["Distract the referee", () => distractReferee(this.w, 30)],
      ["Floor the referee", () => floorReferee(this.w, 20)],
      ["Clear suspicion", () => { for (const id in this.s.actors) { const n = this.s.actors[id].npc; if (n) { n.sus = {}; if (n.mode !== "routine") { n.mode = "routine"; n.target = null; n.crime = 0; } } } this.s.stadium!.wanted = []; this.s.stadium!.banned = []; }],
      ["Flat / tilted view", () => { this.P.mode = this.P.mode === "tilted" ? "flat" : "tilted"; this.drawStatic(); this.setZoom(); }],
    ];
    el.innerHTML = `<b>Debug</b><div class="grid">${acts.map(([l], i) => `<button data-dbg="${i}">${l}</button>`).join("")}</div>`;
    el.onclick = (ev) => { const b = (ev.target as HTMLElement).closest("button") as HTMLButtonElement | null; if (b?.dataset.dbg) acts[+b.dataset.dbg][1](); };
    el.hidden = false;
  }
}

// The canvas is the screen's real pixel size, shown at its CSS size: Phaser's NONE mode with zoom 1/DPR.
const host = $("game");
// The assets come in packs: fetch them (with a progress bar), then start the game.
{
  const bar = document.createElement("div");
  bar.id = "packload";
  // (The title's picture and pixel bar: owner, 4 Dec, the plain boxes "replaced with pixel lab illustrations and font".)
  bar.className = "px-title";
  Object.assign(bar.style, { position: "fixed", inset: "0", zIndex: "60", justifyContent: "center", background: "radial-gradient(circle at 50% 30%, #2a0d10, #000 75%)" });
  bar.innerHTML = `<div class="art" style="filter:brightness(.7)"></div><div class="name" style="font-size:42px">QUEST OF GLORY</div><div class="px-bar"><div id="packfill"></div></div><div id="packtxt" class="line" style="color:#ddd">Loading…</div>`;
  document.body.appendChild(bar);
  void loadPacks((d, t) => {
    const f = document.getElementById("packfill"), tx = document.getElementById("packtxt");
    if (f) f.style.width = `${Math.round((d / t) * 100)}%`;
    if (tx) tx.textContent = `Loading… ${(d / 1e6).toFixed(1)} of ${(t / 1e6).toFixed(1)} MB`;
  }).then(() => {
    bar.remove();
    // The film first (skippable; ?noopening for tools), and only then the ground: building both at
    // once, two pictures' worth of memory at the same time, was more than a phone would stand.
    if (location.search.includes("noopening")) startGame();
    else playOpening((choice) => { if (choice) BOOT.choice = choice; startGame(); });
  }, (err) => {
    // Not a game with no pictures: say so, keep a note for the error service, and offer to try again.
    try { setSink(startSentry(BUILD)); } catch { /* the error service must never be the error */ }
    report("packs", `the game's files didn't download: ${String((err as Error)?.message ?? err).slice(0, 200)}`, { online: navigator.onLine });
    const tx = document.getElementById("packtxt");
    if (tx) tx.textContent = "The game didn't finish downloading. Check your signal and try again.";
    const b = document.createElement("button");
    b.textContent = "Try again ▸";
    Object.assign(b.style, { marginTop: "18px", font: '700 20px "Barlow Condensed", "Arial Narrow", sans-serif', padding: "12px 24px", background: "#c8102e", color: "#fff", border: "3px solid #000" });
    b.addEventListener("click", () => location.reload());
    bar.appendChild(b);
  });
}

/** The error service, the error watch and the black box, from the moment the game starts building (once a page). */
let earlyOn = false;
function earlyHealth(): void {
  if (earlyOn) return;
  earlyOn = true;
  try { watchErrors(); setSink(startSentry(BUILD)); startBlackBox(); } catch { /* the error service must never be the error */ }
}

function startGame(): void {
earlyHealth();
crumb("build", "start");
// (If the ground never draws, say so on the curtain rather than leave it saying it's getting off the coach; and send
// word, with whatever went wrong while building. No 3D on the phone, after a crash, is the likeliest: owner, 5 Dec.)
setTimeout(() => {
  const c = document.getElementById("curtain"), t = c?.querySelector("span");
  if (!c || !t || c.classList.contains("up")) return;
  const errs = allReports().filter((r) => r.kind === "error").map((r) => r.msg);
  const no3d = errs.some((m) => /webgl|context/i.test(m));
  report("build", "the ground did not finish building in 45 s", { errors: errs.slice(0, 4), no3d });
  t.textContent = no3d
    ? "The phone has switched off 3D for this page (it does that after a crash). Close the tab completely, swiping it away, and open the game again."
    : "Still building the ground. If it stays like this, close the tab completely, swiping it away, and open the game again.";
}, 45000);
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: "#101412",
  transparent: USE3D,
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.NONE, width: Math.max(1, host.clientWidth * DPR), height: Math.max(1, host.clientHeight * DPR), zoom: 1 / DPR },
  scene: StadiumScene,
});
// If the phone takes the graphics away (it does that when memory runs short), say so and offer a
// restart, rather than leaving a black screen behind the buttons.
game.events.once(Phaser.Core.Events.READY, () => game.canvas.addEventListener("webglcontextlost", () => {
  const d = document.createElement("div");
  Object.assign(d.style, { position: "fixed", inset: "0", zIndex: "80", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "16px", background: "rgba(0,0,0,.88)", color: "#fff", font: "600 17px 'Barlow', system-ui, sans-serif", textAlign: "center", padding: "0 max(16px, env(safe-area-inset-left, 0px))" });
  d.innerHTML = `<div>Your phone ran out of graphics memory.</div>`;
  const b = document.createElement("button");
  b.textContent = "Reload ▸";
  Object.assign(b.style, { font: '700 20px "Barlow Condensed", "Arial Narrow", sans-serif', padding: "12px 24px", background: "#c8102e", color: "#fff", border: "3px solid #000" });
  b.addEventListener("click", () => location.replace(location.pathname + "?noopening"));
  d.appendChild(b);
  document.body.appendChild(d);
}));
}

// Keep the type checker honest about things only referenced in strings.
void appearance; void SPOTS; void ([0, 1] as TeamIdx[]);
