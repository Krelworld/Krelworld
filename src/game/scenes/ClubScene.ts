import Phaser from "phaser";
import { takeIndoorToken, tokenTrail } from "../systems/arcs";
import { clueAt, clueTex, takeClue } from "../systems/trails";
import { shinyColours, shinyPickup, trailPropScale, type Shiny } from "../gfx/shiny";
import { bindSanmikToggle, playerKey, sanmikYee, swapSheet } from "../gfx/sanmikForm";
import { SANMIK_FLAG } from "../systems/sanmik";
import { vfx } from "../gfx/Vfx";
import { squeeze } from "../systems/squeeze";
import { addWrist, wristLook, type Wrist } from "../gfx/Wrist";
import { flap, fall, OVER, styledZone, styleGauge, zoneAt, WONK_STYLES, type WonkZone, type WonkStyle } from "../combat/Wonk";
import { G } from "../G";
import { isAlt } from "../variant";
import { Controls } from "../combat/Controls";
import { DialogueBox } from "../ui/DialogueBox";
import { switchTo } from "../Flow";
import { synth } from "../audio/Synth";
import { FONT, title } from "../ui/theme";
import { dir, say } from "../../content/dsl";
import { animateWalker, backdrop, perfCycle, playPerf } from "../gfx/HD";
import { addCensorBar, censorRect, type Box, type CensorBar } from "../gfx/Censor";
import { STRIP_BARS } from "../gfx/stripBars";
import { buildClubFx, type ClubFx } from "../gfx/clubFx";
import { bump, maxBottles } from "../systems/stats";
import { CHARACTERS, LADS } from "../../data/characters";
import { TOUCH } from "../ui/TouchControls";
import { SANMIK_SONGS } from "./VenueScene";
import { playCloseup } from "./club/ClubCloseup";
import { ClubPov } from "./club/ClubPov";
import { isMobile } from "../mobile/flag";
import { FP_KEY, fpClubAllowed, fpWanted } from "../gfx/firstPerson";
import { GLYPH, padLayer, padPrompt, padText } from "../systems/padNav";

/**
 * THE WONKY POLE: a cabaret club. Dancers dance round the pole and, the more you tip, take it all off (a smooth
 * Barbie-doll body underneath, censor bars over it anyway). The lads leer, and you can call a
 * WONK-OFF. The dancer goes on her break, everyone competes behind a very large censor bar,
 * everyone krezzes, and Big Derek throws you all out.
 */

const DANCERS = [
  { id: "DESTINY", tex: "spr_TV_DANCER1" },
  { id: "CRYSTAL", tex: "spr_TV_DANCER2" },
];

/** The stage: where the pole stands, and the floor the money lands on. */
const POLE_X = 470;
const STAGE_FLOOR = 405;

/**
 * The striptease. Each dancer's sheet has a 9-frame pole routine per stage: costume (16-24), bikini (32-40) and the
 * doll (48-56: a smooth featureless body, no nipples or anything else drawn, and censor bars over it all the same,
 * per frame from STRIP_BARS). Every TIPS_PER_STAGE tips she takes the next lot off and flings it into the crowd.
 */
const STRIP_FRAMES = [16, 32, 48].map((s) => Array.from({ length: 9 }, (_, i) => s + i));
const TIPS_PER_STAGE = 2;
const GARMENTS: Record<string, string[][]> = {
  spr_TV_DANCER1: [["club_garm1_0"], ["club_garm1_top", "club_garm1_bot"]],
  spr_TV_DANCER2: [["club_garm2_0"], ["club_garm2_top", "club_garm2_bot"]],
};
/** For a nude frame with no entry of its own (shouldn't happen): each bar's box over every frame of the routine. */
const BAR_UNION: Record<string, Box[]> = Object.fromEntries(
  Object.entries(STRIP_BARS).map(([k, fr]) => {
    const all = Object.values(fr);
    return [k, [0, 1].map((i) => [Math.min(...all.map((b) => b[i][0])), Math.min(...all.map((b) => b[i][1])), Math.max(...all.map((b) => b[i][2])), Math.max(...all.map((b) => b[i][3]))] as Box)];
  }),
);
const STRIP_TOSS = [
  ["Ooh, it's warm in here.", "Feathers off, lads.", "Catch!"],
  ["Right. That's your lot.", "Don't get excited, it's all bars.", "Ta-daaa."],
];
const CATCH = ["MINE!", "I CAUGHT IT. SHE'S MINE.", "It's warm.", "I'm keeping this.", "Legally binding.", "Got it!"];

/** Alistair Swamp, most nights: hovering by the stage, messaging the dancer to her face. */
const ALLY_LINES = ["hi", "hey", "u there?", "hello?", "hiya", "hey x", "hi x", "u up?", "hey hey", "??", "hello???", "wyd", "hi again", "hey. it's me", "did u get my last one", "u around?", "hey stranger", "ok", "hi", "hey", "u there?", "helloooo", "hi hi", "hey :)", "?"];
const ALLY_REPLIES = ["No.", "Security.", "…", "Not again.", "I can see you, Alistair.", "I'm working.", "Please stop.", "Seen."];

/** A lad in the front row, back to the room, having a quiet one. */
const WONK_LINES = ["mm", "mm fuck", "I love wonking", "this is so dirty mm", "mmmm", "oh yeah. oh yeah.", "mm. don't look.", "nobody look at me", "mm fuck yeah", "this is the life"];
const WONK_DONE = ["...ahh.", "sorry.", "phew.", "that's better.", "anyone got a tissue", "oh no. oh no."];

const LEER = [
  "I'm horny!",
  "I'm turned on.",
  "My thang is getting much more solid!",
  "I want to wonk!",
  "I want to wonk. Can we wonk?",
  "Mmm… her breasts are so filled with milk.",
  "Ugh… her fanny is so filled with lust.",
  "Mmm.", "Mmmmmm.", "Mmmmmmmmmm.", "She's mine.", "She's MINE.", "She looked at me. She's mine.", "Back off. Mine.", "Mmm. Yes.", "I think she likes me.", "She's mine, lads. Sorry.", "She winked at me. That's legally binding.", "Mine. Mine mine mine."];
const LEER_BY: Record<string, string[]> = {
  FLENKY: ["Jenko's in love.", "She's mine. Jenko has spoken."],
  KREZMAR: ["Mmm. That's the blues, that.", "She's mine. Motion carried."],
  KREBLIS: ["She's mine. I'll send her a Facebook message.", "mmm mmm she is mine dont reply to this"],
  KREZWONK: ["The omens say she's mine.", "I foresaw this. She's mine."],
  SCROMBUS: ["Mmm. Lovely. She's mine. Ta.", "Can I have her? Ta."],
  KREBON: ["She's coming to my gig. She's mine.", "🤘 Mine 🤘"],
  CRONGUS: ["Mmm. Like a pudding.", "She's mine. I'm Lil' but I'm mine. She's mine."],
  GRONNY: ["Waa waa wee waa.", "Mmm. Lovely day for it.", "Buying gf!"],
  // (the ALT build: he's sat with them already)
  MIKEY: isAlt() ? ["Mmm. She's... can I have her? Can I join?"] : ["Can I sit with you lot?", "Mmm. She's... can I have her? Can I join?"],
};

const BAND_INTRO = [
  dir("LIVE TONIGHT: SANMIK & SANCHZ. Afro wig, dark shades, drawn-on goatee, shirt open to the navel. They have been booked as \"atmosphere\".", { variants: { MIKEY: "LIVE TONIGHT: SANMIK & SANCHZ. That's you. Afro wig, dark shades, drawn-on goatee, shirt open to the navel. You have both been booked as \"atmosphere\"." } }),
  say("SANMIK", "This one's for the ladies. And Gronny."),
];

const CLUB_TIME = 8000;

interface Rival {
  id: string;
  spr: Phaser.GameObjects.Sprite;
  gauge: number;
  vel: number;
  zone: WonkZone;
  /** where the zone sits before it starts dancing about, its style, and its gauge band (to move) */
  zone0: WonkZone;
  style: WonkStyle;
  zoneR?: Phaser.GameObjects.Rectangle;
  flap?: number;
  grav?: number;
  nextFlap: number;
  inZone: number;
  /** how this one will go */
  plan: "perfect" | "over" | "under";
  skill: number;
  result?: "perfect" | "over" | "under";
  finishedAt?: number;
  /** where they are in their wonk loop (real art only) */
  pumpPhase?: number;
  fill?: Phaser.GameObjects.Rectangle;
  label?: Phaser.GameObjects.Text;
}

export class ClubScene extends Phaser.Scene {
  private controls!: Controls;
  private box!: DialogueBox;
  private me!: Phaser.GameObjects.Sprite;
  private dancer!: Phaser.GameObjects.Sprite;
  private dancerIdx = 0;
  private patrons: { id: string; spr: Phaser.GameObjects.Sprite }[] = [];
  private prompt!: Phaser.GameObjects.Text;
  private busy = false;
  private nextLeer = 0;
  private nextWonk = 0;
  private wonking = new Set<Phaser.GameObjects.Sprite>();
  private ally: Phaser.GameObjects.Sprite | null = null;
  private allyLabel: Phaser.GameObjects.Text | null = null;
  private allyNext = 0;
  private nextSwap = 0;
  private onBreak = false;
  /** SanMik & SanChz, when they're the live act tonight. */
  private band: { spr: Phaser.GameObjects.Sprite; x: number; name: "SANMIK" | "SANCHZ" }[] = [];
  /** Playing as Mikey: you ARE the act (SanMik). The song plays, the spotlight follows you, and you can still walk about. */
  private performer = false;
  private spot: Phaser.GameObjects.Ellipse | null = null;
  private nextNote = 0;
  private songIdx = -1;
  private between = false;
  private banner: Phaser.GameObjects.Text | null = null;
  // brawling
  private hits = new Map<Phaser.GameObjects.Sprite, number>();
  private ko = new Set<Phaser.GameObjects.Sprite>();
  private brawl = 0;
  private lastSwing = 0;
  private derek: { spr: Phaser.GameObjects.Sprite; hits: number; down: boolean; angry?: boolean } | null = null;
  /** You hit a dancer: everything gets worse. */
  private angry = false;
  private dancerDown = false;
  /** a private dance (with its own song) is on */
  private privateOn = false;
  private musicStopped = false;
  // the strip
  private stripStage = 0;
  private stripTips = 0;
  private stripping = false;
  private bars: CensorBar[] = [];
  private pole: Phaser.GameObjects.Graphics | null = null;
  private fx: ClubFx | null = null;
  /** Touch: the "watch up close" button. */
  private closeBtn: Phaser.GameObjects.Text | null = null;
  /** Big Derek on the door, before anyone gives him a reason. */
  private doorman: Phaser.GameObjects.Sprite | null = null;

  constructor() {
    super("Club");
  }

  create() {
    this.busy = false;
    this.onBreak = false;
    this.patrons = [];
    this.cameras.main.fadeIn(300);
    if (!backdrop(this, "bg_club", { depth: -10, dim: 0.1 })) this.add.rectangle(480, 270, 960, 540, 0x1a0b24).setDepth(-10);
    title(this, 480, 40, "THE WONKY POLE", 28, "#ff6bb0").setDepth(1100);
    this.add.text(480, 66, "GENTLEMEN'S CABARET · LOOK, DON'T TOUCH · NO WONKING", { fontFamily: FONT, fontSize: "11px", color: "#ffd1e8" }).setOrigin(0.5).setDepth(1100);
    this.dressRoom();
    this.placeToken();
    // the dancer, and her censor bars (shown once she's down to nothing)
    this.stripStage = 0;
    this.stripTips = 0;
    this.stripping = false;
    this.dancer = this.add.sprite(POLE_X, 330, this.dancerTex(), 0).setScale(3.6).setDepth(330);
    this.bars = [0, 1].map((i) => addCensorBar(this, this.dancer, { pad: 1, box: () => this.barBox(i), rotate: true }));
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, this.followBars, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.followBars, this));
    this.nextSwap = this.time.now + 35000;
    // the lads, front row
    const s = G.s;
    const ids = [...LADS, "MIKEY"].filter((id) => id !== s.player).slice(0, 7);
    const seats = [
      [150, 470],
      [255, 478],
      [360, 470],
      [600, 470],
      [705, 478],
      [810, 470],
      [880, 400],
    ];
    ids.forEach((id, i) => {
      const [x, y] = seats[i % seats.length];
      const spr = this.add.sprite(x, y, `spr_${id}`, 0).setScale(2).setDepth(y);
      spr.setData("facing", "north");
      animateWalker(spr, 0, 0, false, 0);
      this.patrons.push({ id, spr });
      this.add.text(x, y + 30, CHARACTERS[id]?.name ?? id, { fontFamily: FONT, fontSize: "9px", color: "#ffd1e8", stroke: "#000", strokeThickness: 2 }).setOrigin(0.5).setDepth(y + 1);
    });
    // Alistair Swamp: always in, pestering whoever's dancing
    this.ally = null;
    this.allyLabel = null;
    if (this.textures.exists("spr_ALISTAIR")) {
      this.ally = this.add.sprite(300, 400, "spr_ALISTAIR", 0).setScale(2).setDepth(400);
      this.ally.setData("facing", "north");
      this.allyLabel = this.add.text(300, 430, "ALISTAIR SWAMP", { fontFamily: FONT, fontSize: "9px", color: "#ffd1e8", stroke: "#000", strokeThickness: 2 }).setOrigin(0.5).setDepth(401);
      this.allyNext = this.time.now + 2500;
    }
    // stations
    this.add.text(870, 330, "🍸 BAR", { fontFamily: FONT, fontSize: "12px", color: "#ffffff", backgroundColor: "#00000099", padding: { x: 4, y: 2 } }).setOrigin(0.5).setDepth(300);
    this.add.text(70, 400, "🏆 WONK-OFF\nTABLE", { fontFamily: FONT, fontSize: "11px", color: "#ffd23f", align: "center", backgroundColor: "#00000099", padding: { x: 4, y: 2 } }).setOrigin(0.5).setDepth(300);
    if ((G.s.flags.golden_unlocked || G.s.flags.golden_found)) this.add.text(860, 470, "💋 PRIVATE\nBOOTH", { fontFamily: FONT, fontSize: "11px", color: "#fde047", align: "center", backgroundColor: "#00000099", padding: { x: 4, y: 2 } }).setOrigin(0.5).setDepth(300);
    this.add.rectangle(480, 532, 90, 14, 0xffd23f, 0.3).setStrokeStyle(2, 0xffd23f).setDepth(1);
    this.add.text(480, 532, "EXIT", { fontFamily: FONT, fontSize: "10px", color: "#ffd23f" }).setOrigin(0.5).setDepth(2);
    this.me = this.add.sprite(480, 495, playerKey(this), 0).setScale(2).setDepth(495);
    // playing as Mikey: turn into SanMik and you're the act (the set starts); turn back and it's the strippers' music again
    bindSanmikToggle(this, {
      sprites: () => [this.me],
      can: () => !this.busy,
      onSwap: (on) => {
        if (G.s.player !== "MIKEY") return;
        if (on && !this.performer) {
          this.startBand(false);
          // you've just walked on: the song starts from the top, with a cheer
          this.playSong(this.songIdx, 0);
        }
        else if (!on && this.performer) this.stopBand();
      },
    });
    this.prompt = this.add.text(0, 0, "", { fontFamily: FONT, fontSize: "13px", color: "#ffffff", backgroundColor: "#000000cc", padding: { x: 6, y: 3 }, align: "center" }).setOrigin(0.5).setDepth(1000).setVisible(false);
    // touch: the "watch up close" button (keyboard: F, the special key), shown at the stage
    this.closeBtn = this.add.text(770, 392, "👀 UP\nCLOSE", { fontFamily: FONT, fontSize: "13px", color: "#ffffff", backgroundColor: "#c2185bcc", padding: { x: 8, y: 6 }, align: "center" }).setOrigin(0.5).setDepth(1000).setVisible(false).setInteractive();
    this.closeBtn.on("pointerdown", () => void this.closeup());
    this.controls = new Controls(this);
    this.povSetup();
    this.box = new DialogueBox(this, 2000, 0.2);
    if (!this.scene.isActive("UI")) this.scene.launch("UI", { mode: "hub" });
    else this.scene.get("UI").events.emit("mode", "hub");
    // some nights SanMik & SanChz are the live act (always the first time you visit since they got the gig)
    this.band = [];
    this.performer = false;
    this.spot = null;
    this.hits = new Map();
    this.ko = new Set();
    this.brawl = 0;
    this.derek = null;
    this.angry = false;
    this.dancerDown = false;
    this.privateOn = false;
    this.musicStopped = false;
    this.songIdx = -1;
    this.between = false;
    this.banner = null;
    // as Mikey the set is yours: it's on only if you walk in as SanMik (or turn into him once you're in)
    if (s.player === "MIKEY") {
      if (s.flags[SANMIK_FLAG]) this.startBand(!s.flags.club_sanmik_seen);
      else synth.music("pub", true);
    } else if (!s.flags.club_sanmik_seen || Math.random() < 0.6) this.startBand(!s.flags.club_sanmik_seen);
    else synth.music("pub", true);
    bump(s, "club_visits");
    this.time.delayedCall(500, () => {
      if (s.flags.club_seen) return;
      s.flags.club_seen = true;
      this.talk([
        dir("THE WONKY POLE. It smells of cherry vape and Lynx Africa. On stage, a dancer in an extremely sparkly costume is doing a routine with a lot of spinning."),
        dir("The entire chat is already here, in the front row, at 2pm on a weekday."),
        ...(this.band.length ? BAND_INTRO : []),
        dir("Tip the dancer at the stage, get a drink at the bar, or go to the WONK-OFF TABLE if you're feeling competitive. The EXIT is at the bottom."),
      ]);
    });
  }

  private startBand(first: boolean) {
    const s = G.s;
    const mk = (name: "SANMIK" | "SANCHZ", key: string, fallback: string, x: number, tint: number) => {
      const spr = this.add.sprite(x, 335, this.textures.exists(key) ? key : fallback, 0).setScale(2.6).setDepth(335);
      if (!this.textures.exists(key)) spr.setTint(tint);
      this.band.push({ spr, x, name });
    };
    // playing as Mikey, SanMik is you: no second one on stage. You're in the wig, under the spotlight, wherever you wander.
    if (s.player === "MIKEY") {
      this.performer = true;
      this.spot = this.add.ellipse(this.me.x, this.me.y + 22, 120, 36, 0xfff1a8, 0.32).setBlendMode(Phaser.BlendModes.ADD).setDepth(2);
      this.tweens.add({ targets: this.spot, alpha: 0.18, yoyo: true, repeat: -1, duration: 420 });
    } else mk("SANMIK", "spr_SANMIK", "spr_MIKEY", 215, 0xb0c4ff);
    mk("SANCHZ", "spr_SANCHZ", "spr_POLSON", 650, 0xffe08a);
    this.banner = this.add.text(480, 92, "", { fontFamily: FONT, fontSize: "12px", color: "#ffffff", backgroundColor: "#1a0b24cc", padding: { x: 8, y: 3 } }).setOrigin(0.5).setDepth(1100);
    this.playSong(Math.floor(Math.random() * SANMIK_SONGS.length), 0.2 + Math.random() * 0.4);
    if (first) {
      s.flags.club_sanmik_seen = true;
      // on a first-ever visit this is folded into the club's own intro instead
      if (s.flags.club_seen) this.time.delayedCall(500, () => !this.busy && this.talk(BAND_INTRO));
    }
  }

  /** Mikey's turned back into Mikey mid-set: SanChz wanders off, the spotlight goes, the club music comes back. */
  private stopBand() {
    this.performer = false;
    this.spot?.destroy();
    this.spot = null;
    for (const b of this.band) this.tweens.add({ targets: b.spr, alpha: 0, duration: 400, onComplete: () => b.spr.destroy() });
    this.band = [];
    this.banner?.destroy();
    this.banner = null;
    this.songIdx = -1;
    this.between = false;
    synth.music("pub", true);
  }

  private playSong(idx: number, startFrac = 0) {
    this.songIdx = idx;
    this.between = false;
    const song = SANMIK_SONGS[idx];
    synth.music(song.id, true, startFrac);
    this.banner?.setText(`♪ LIVE: SanMik & SanChz — "${song.title}"`);
    if (!startFrac) synth.play("cheer");
  }

  /** The room: the pole, the lighting rig, haze, the disco ball, speakers, and the regulars (bar staff, punters, Derek). */
  private dressRoom() {
    // the pole, ceiling to stage, brass
    if (this.textures.exists("bg_club")) {
      const g = this.add.graphics().setDepth(330);
      const bottom = 386;
      g.fillStyle(0x3a2608, 1).fillRect(POLE_X - 5, 0, 10, bottom);
      g.fillStyle(0xb8860b, 1).fillRect(POLE_X - 4, 0, 8, bottom);
      g.fillStyle(0xf5d061, 1).fillRect(POLE_X - 2, 0, 3, bottom);
      g.fillStyle(0xfff7d6, 1).fillRect(POLE_X - 1, 0, 1, bottom);
      g.fillStyle(0x3a2608, 1).fillEllipse(POLE_X, bottom, 30, 10);
      g.fillStyle(0xd4a017, 1).fillEllipse(POLE_X, bottom - 1, 26, 7);
      this.pole = g;
    } else {
      this.pole = null;
      this.add.rectangle(480, 190, 6, 200, 0xd4af37).setDepth(4);
    }
    this.fx = buildClubFx(this, { discoX: 640, discoY: 40, speakers: [[178, 352], [770, 352]] });
    const loop = (key: string, n: number, fps: number) => {
      const k = `${key}_loop`;
      if (!this.anims.exists(k)) this.anims.create({ key: k, frames: this.anims.generateFrameNumbers(key, { start: 0, end: n - 1 }), frameRate: fps, repeat: -1, yoyo: true });
      return k;
    };
    const extra = (key: string, x: number, y: number, scale: number, n: number, fps: number) => {
      if (!this.textures.exists(key)) return null;
      const spr = this.add.sprite(x, y, key, 0).setScale(scale).setDepth(y);
      spr.play({ key: loop(key, n, fps), startFrame: Math.floor(Math.random() * n) });
      return spr;
    };
    // behind the bar, cut off at the counter
    extra("club_bartender", 862, 204, 1.6, 9, 9)?.setCrop(0, 0, 64, 40).setDepth(200);
    // a regular on a bar stool, and a stag do in the booths
    extra("club_punter", 722, 290, 1.4, 9, 6);
    extra("club_stag", 112, 300, 1.5, 9, 8);
    extra("club_waitress", 330, 292, 1.45, 5, 4)?.setFlipX(true);
    // Big Derek, on the door
    this.doorman = this.textures.exists("club_bouncer") ? this.add.sprite(916, 500, "club_bouncer", 0).setScale(1.6).setDepth(500) : null;
  }

  /** First person in here (laptops; P, as everywhere): the same room from your seat in the front row (club/ClubPov.ts). */
  private pov: ClubPov | null = null;
  private povSetup() {
    this.pov = null;
    if (!fpClubAllowed()) return;
    const open = () => {
      this.pov = new ClubPov(this, {
        dancer: () => (this.onBreak || this.dancerDown ? null : this.dancer),
        poleX: POLE_X,
        row: () => this.patrons.filter((p) => !this.ko.has(p.spr)).map((p) => p.spr),
        ally: () => this.ally,
        prompt: () => this.prompt,
        hidden: () => this.privateOn,
      });
    };
    if (fpWanted()) open();
    // the view follows the setting: its key flips it, and so does Settings (which is how a controller gets at it)
    const sync = () => {
      if (fpWanted() === !!this.pov) return;
      if (this.pov) {
        this.pov.destroy();
        this.pov = null;
      } else open();
    };
    this.input.keyboard?.on(`keydown-${FP_KEY}`, () => {
      const set = G.meta.settings;
      set.firstPerson = !set.firstPerson;
      G.saveMeta();
      sync();
    });
    this.events.on(Phaser.Scenes.Events.RESUME, sync);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.RESUME, sync);
      this.pov?.destroy();
      this.pov = null;
    });
  }

  /** The censor bar box for this frame of the doll routine (null: she's still got something on). */
  private barBox(i: number): Box | null {
    if (this.stripStage < 2 || !this.canStrip()) return null;
    const key = this.dancer.texture.key;
    const fr = STRIP_BARS[key]?.[Number(this.dancer.frame.name)];
    return fr?.[i] ?? BAR_UNION[key]?.[i] ?? null;
  }

  /** After everything has moved this frame (routine, spins, tweens): the bars go back over her. */
  private followBars() {
    if (!this.dancer?.active) return;
    for (const b of this.bars) {
      b.follow();
      b.obj.setDepth(this.dancer.depth + 0.5);
    }
  }

  /** Has this dancer's sheet got the strip routine? */
  private canStrip() {
    const key = this.dancer.texture.key;
    return !!STRIP_BARS[key] && this.dancer.texture.frameTotal > 57;
  }

  /** Her routine for the stage she's at (or the old dance loop, for art without the strip). */
  private danceFrame(time: number) {
    if (!this.canStrip()) return playPerf(this.dancer, "dance", time, 9);
    const cyc = STRIP_FRAMES[this.stripStage];
    this.dancer.setFrame(cyc[Math.floor((time / 1000) * 9) % cyc.length]);
    return true;
  }

  /** The next lot comes off: a spin round the pole, and it goes flying into the front row. */
  private stripNext() {
    const s = G.s;
    const from = this.stripStage;
    const name = this.dancerName();
    this.stripping = true;
    synth.play("cheer");
    const lines = STRIP_TOSS[from];
    this.bubble(this.dancer, lines[Math.floor(Math.random() * lines.length)], 1600, "#ffd1e8");
    this.tweens.add({ targets: this.dancer, angle: 360, duration: 700, ease: "Sine.inOut", onComplete: () => this.dancer.setAngle(0) });
    this.time.delayedCall(350, () => {
      this.stripStage = from + 1;
      for (const k of GARMENTS[this.dancer.texture.key]?.[from] ?? []) this.flingGarment(k);
      this.leer(3);
    });
    this.time.delayedCall(900, () => {
      this.stripping = false;
      // tipped again mid-spin: the next lot comes off straight after
      const owed = () => Math.min(2, Math.floor(this.stripTips / TIPS_PER_STAGE)) > this.stripStage && !this.stripping && !this.onBreak && !this.dancerDown;
      if (owed()) this.time.delayedCall(300, () => owed() && this.stripNext());
      const flag = from === 0 ? "club_strip_seen" : "club_doll_seen";
      if (s.flags[flag] || this.busy) return;
      s.flags[flag] = true;
      void this.talk([
        from === 0
          ? dir(`${name} peels the costume off one sparkly bit at a time and flings it into the front row. Somebody catches it with his face. He's keeping it.`)
          : dir(`${name} goes all the way. Underneath she's as smooth and featureless as a Barbie doll. Management insisted on the censor bars anyway. The front row is devastated and delighted in equal measure.`),
      ]);
    });
  }

  /** A bit of costume, thrown. It lands on whoever's nearest, who now believes she's his. */
  private flingGarment(key: string) {
    if (!this.textures.exists(key)) return;
    const up = this.patrons.filter((p) => !this.ko.has(p.spr) && p.spr.active);
    const p = up.length ? up[Math.floor(Math.random() * up.length)] : null;
    const x0 = this.dancer.x;
    const y0 = this.dancer.y - 8;
    const tx = p ? p.spr.x : x0 + (Math.random() - 0.5) * 300;
    const ty = p ? p.spr.y - 30 : STAGE_FLOOR + 60;
    const g = this.add.image(x0, y0, key).setScale(1.5).setDepth(1200);
    const spin = (Math.random() < 0.5 ? -1 : 1) * 540;
    const arc = 110 + Math.random() * 60;
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 850 + Math.random() * 250,
      onUpdate: (tw) => {
        const v = tw.getValue() ?? 0;
        g.setPosition(Phaser.Math.Linear(x0, tx, v), Phaser.Math.Linear(y0, ty, v) - Math.sin(v * Math.PI) * arc).setAngle(spin * v);
      },
      onComplete: () => {
        g.setAngle((Math.random() - 0.5) * 30);
        if (p?.spr.active) {
          g.setDepth(p.spr.depth + 2);
          this.bubble(p.spr, CATCH[Math.floor(Math.random() * CATCH.length)], 1500, "#fff7c2");
        }
        this.tweens.add({ targets: g, alpha: 0, delay: 4500, duration: 700, onComplete: () => g.destroy() });
      },
    });
  }

  private dancerTex() {
    const d = DANCERS[this.dancerIdx % DANCERS.length];
    return this.textures.exists(d.tex) ? d.tex : "spr_FOLK2";
  }
  private dancerName() {
    return DANCERS[this.dancerIdx % DANCERS.length].id;
  }

  private async talk(lines: Parameters<DialogueBox["play"]>[0]) {
    this.busy = true;
    await this.box.play(lines);
    this.controls.swallow();
    this.busy = false;
  }

  private bubble(spr: Phaser.GameObjects.Sprite, text: string, ms = 1800, bg = "#ffffff") {
    const t = this.add.text(spr.x, spr.y - 46, text, { fontFamily: FONT, fontSize: "11px", color: "#050505", backgroundColor: bg, padding: { x: 5, y: 3 }, wordWrap: { width: 180 }, align: "center" }).setOrigin(0.5, 1).setDepth(1500);
    this.tweens.add({ targets: t, y: t.y - 8, duration: ms });
    this.time.delayedCall(ms, () => t.destroy());
  }

  /**
   * One of the lads, facing the stage (back to us, so nothing to see), starts going at it: a rhythmic jiggle of the
   * shoulders, some noises, and when he's done, a krezz splat on the floor in front of him.
   */
  private frontRowWonk() {
    const up = this.patrons.filter((q) => !this.ko.has(q.spr) && !this.wonking.has(q.spr) && q.spr.active);
    if (!up.length) return;
    const p = up[Math.floor(Math.random() * up.length)];
    const spr = p.spr;
    this.wonking.add(spr);
    const x0 = spr.x;
    const y0 = spr.y;
    const dur = 3600 + Math.random() * 1800;
    const pump = this.tweens.add({ targets: spr, x: { from: x0 - 1.5, to: x0 + 1.5 }, y: { from: y0, to: y0 - 1.2 }, yoyo: true, repeat: -1, duration: 85, ease: "Sine.inOut" });
    const say = () => spr.active && this.bubble(spr, WONK_LINES[Math.floor(Math.random() * WONK_LINES.length)], 1300, "#ffe4f1");
    say();
    this.time.delayedCall(dur * 0.5, say);
    // faster towards the end
    this.time.delayedCall(dur * 0.7, () => pump.isPlaying() && (pump.timeScale = 1.8));
    this.time.delayedCall(dur, () => {
      pump.stop();
      if (!spr.active) return;
      spr.x = x0;
      spr.y = y0;
      this.wonking.delete(spr);
      if (this.ko.has(spr)) return;
      // the finish: a little shudder, then splats on the floor in front of him (towards the stage)
      this.tweens.add({ targets: spr, y: spr.y - 3, yoyo: true, duration: 90, repeat: 2 });
      synth.play("splat");
      const tex = this.textures.exists("fx_splat_white") ? "fx_splat_white" : null;
      for (let i = 0; i < 3 + Math.floor(Math.random() * 3); i++) {
        this.time.delayedCall(i * 90, () => {
          const x = x0 + (Math.random() - 0.5) * 34;
          const y = spr.y - 18 - Math.random() * 26;
          const s2 = tex ? this.add.image(x, y, tex).setDisplaySize(14 + Math.random() * 10, 14 + Math.random() * 10) : this.add.circle(x, y, 5, 0xf8f8f2);
          s2.setDepth(spr.depth - 1).setAlpha(0.9).setRotation(Math.random() * 6);
          this.tweens.add({ targets: s2, alpha: 0, delay: 6000, duration: 2500, onComplete: () => s2.destroy() });
          if (i % 2 === 0) synth.play("splat");
        });
      }
      this.time.delayedCall(500, () => spr.active && this.bubble(spr, WONK_DONE[Math.floor(Math.random() * WONK_DONE.length)], 1400));
    });
  }

  /** Alistair shuffles along the front of the stage after the dancer (to the bar on her break), saying hi. Again. */
  private updateAlly(time: number) {
    const a = this.ally;
    if (!a?.active || this.ko.has(a)) return;
    const tx = this.onBreak || this.dancerDown ? 840 : Phaser.Math.Clamp(this.dancer.x + 60, 180, 780);
    const ty = this.onBreak || this.dancerDown ? 370 : 400;
    const dx = tx - a.x;
    const dy = ty - a.y;
    const d = Math.hypot(dx, dy);
    const moving = d > 12 && !this.busy;
    if (moving) {
      a.x += (dx / d) * 1.1;
      a.y += (dy / d) * 1.1;
    }
    animateWalker(a, moving ? dx / d : 0, moving ? dy / d : -1, moving, time);
    a.setDepth(a.y);
    this.allyLabel?.setPosition(a.x, a.y + 30).setDepth(a.y + 1);
    if (time > this.allyNext && !this.busy) {
      this.allyNext = time + 2600 + Math.random() * 2800;
      this.bubble(a, ALLY_LINES[Math.floor(Math.random() * ALLY_LINES.length)], 1500, "#dcf8c6");
      if (!this.onBreak && !this.dancerDown && Math.random() < 0.18) this.time.delayedCall(1000, () => this.bubble(this.dancer, ALLY_REPLIES[Math.floor(Math.random() * ALLY_REPLIES.length)], 1500, "#ffe4f1"));
    }
  }

  private leer(n = 1) {
    for (let i = 0; i < n && this.patrons.length; i++) {
      const up = this.patrons.filter((q) => !this.ko.has(q.spr));
      if (!up.length) return;
      const p = up[Math.floor(Math.random() * up.length)];
      const band = this.band.length ? ["TUNE!", "SANMIK!!", "Mmm. And the music's good too.", "She's mine. SanMik can have the other one.", "PEENER 4EVA"] : [];
      const pool = [...LEER, ...(LEER_BY[p.id] ?? []), ...(LEER_BY[p.id] ?? []), ...band];
      this.time.delayedCall(i * 300, () => this.bubble(p.spr, pool[Math.floor(Math.random() * pool.length)]));
    }
  }

  update(time: number, delta: number) {
    const dt = Math.min(delta, 50);
    this.fx?.update(time);
    if (this.doorman?.active) this.doorman.setFrame(Math.floor(time / 900) % 2);
    // the routine (not while she's off the pole doing your private dance: it would pin her back to the pole, and you with her)
    if (!this.onBreak && !this.dancerDown && !this.privateOn) {
      const t = time / 1000;
      // the real routine when the art has it; otherwise the old hip-sway wobble
      const real = this.danceFrame(time);
      // round the pole: in front of it on the way one way, behind it on the way back
      const swing = t * 1.3;
      this.dancer.x = POLE_X + Math.sin(swing) * (real ? 40 : 60);
      this.dancer.y = real ? 330 : 330 - Math.abs(Math.sin(t * 3.2)) * 8;
      if (this.pole) this.dancer.setDepth(Math.cos(swing) > 0 ? 332 : 328);
      // turning to face each side now and then
      if (!real && !this.tweens.isTweening(this.dancer)) this.dancer.setAngle(Math.sin(t * 6.3) * 9);
      this.dancer.setFlipX(Math.floor(t / 1.9) % 2 === 1);
      if (Math.random() < 0.004 && !this.stripping) this.tweens.add({ targets: this.dancer, angle: 360, duration: 500, onComplete: () => this.dancer.setAngle(0) });
      if (time > this.nextSwap && !this.busy) this.swapDancer();
    }
    // the band
    this.band.forEach((b, i) => {
      if (this.ko.has(b.spr) || this.musicStopped) return;
      const t = time / 1000 + i * 0.8;
      const sings = b.name === "SANMIK";
      // SanMik sings, SanChz dances; the old walk-and-bounce if the art isn't there
      if (playPerf(b.spr, sings ? "sing" : "dance", time, sings ? 8 : 9) || playPerf(b.spr, "dance", time, 9, 3)) {
        b.spr.x = b.x + Math.sin(t * 0.9) * 10;
        b.spr.y = 335;
        return;
      }
      b.spr.x = b.x + Math.sin(t * 2) * 22;
      b.spr.y = 335 - Math.abs(Math.sin(t * 5.5)) * 9;
      animateWalker(b.spr, Math.cos(t * 2), 0, true, time);
    });
    // (not during a private dance: that has its own song, and the band's next number would cut over it)
    if (this.band.length && !this.musicStopped && !this.between && !this.privateOn && this.songIdx >= 0 && synth.fileProgress().ended) {
      this.between = true;
      synth.play("cheer");
      this.banner?.setText("♪ \"Cheers Wonky Pole. This next one's about a hot tub.\"");
      let next = Math.floor(Math.random() * SANMIK_SONGS.length);
      if (next === this.songIdx) next = (next + 1) % SANMIK_SONGS.length;
      this.time.delayedCall(2500, () => this.playSong(next));
    }
    // the lads bob about and leer
    this.patrons.forEach((p, i) => {
      if (!this.busy && !this.ko.has(p.spr)) p.spr.y += Math.sin(time / 300 + i) * 0.08;
    });
    if (time > this.nextLeer && !this.busy && !this.onBreak && !this.angry) {
      this.nextLeer = time + 1600 + Math.random() * 1800;
      this.leer(1);
    }
    this.updateAlly(time);
    if (time > this.nextWonk && !this.busy && !this.onBreak && !this.dancerDown && !this.angry) {
      this.nextWonk = time + 7000 + Math.random() * 7000;
      this.frontRowWonk();
    }
    if (this.busy) {
      this.prompt.setVisible(false);
      return;
    }
    const mv = this.controls.move();
    const sp = 200 * (dt / 1000);
    this.me.x = Phaser.Math.Clamp(this.me.x + mv.x * sp, 40, 920);
    this.me.y = Phaser.Math.Clamp(this.me.y + mv.y * sp, 380, 520);
    this.me.setDepth(this.me.y);
    const moving = Math.hypot(mv.x, mv.y) > 0.1;
    animateWalker(this.me, mv.x, mv.y, moving, time);
    // you're the act: mid-song you sing when you stop, the spotlight follows you, the notes come off you
    if (this.performer && this.band.length) {
      const live = !this.musicStopped && !this.between;
      this.spot?.setPosition(this.me.x, this.me.y + 22).setVisible(live);
      if (live && !moving && this.me.texture.key === "spr_SANMIK") playPerf(this.me, "sing", time, 8);
      if (live && time > this.nextNote) {
        this.nextNote = time + 700 + Math.random() * 600;
        const n = this.add.text(this.me.x + (Math.random() - 0.5) * 30, this.me.y - 60, Math.random() < 0.5 ? "♪" : "♫", { fontFamily: FONT, fontSize: "18px", color: "#b0c4ff", stroke: "#000", strokeThickness: 3 }).setDepth(1400);
        this.tweens.add({ targets: n, y: n.y - 40, x: n.x + (Math.random() - 0.5) * 30, alpha: 0, duration: 1200, onComplete: () => n.destroy() });
      }
    }
    const atStage = this.me.y < 430 && Math.abs(this.me.x - POLE_X) < 140;
    const atBar = this.me.x > 780 && this.me.y < 440;
    const atTable = this.me.x < 130 && this.me.y < 470;
    const atExit = this.me.y > 495 && Math.abs(this.me.x - 480) < 70;
    const atBooth = !!(G.s.flags.golden_unlocked || G.s.flags.golden_found) && this.me.x > 800 && this.me.y > 450;
    let label = "";
    let act: (() => void) | null = null;
    const atToken = !!this.token?.img.active && Phaser.Math.Distance.Between(this.me.x, this.me.y, this.token.x, this.token.y + 20) < 60;
    // Alistair Swamp, pestering the dancer: confront him and it's his blues-night fight (unless he's already been beaten)
    const atAlly = !!this.ally?.visible && !G.s.flags.arc_kz_troll && Phaser.Math.Distance.Between(this.me.x, this.me.y, this.ally!.x, this.ally!.y) < 70;
    if (atAlly && !atToken) {
      label = "E: Confront Alistair Swamp";
      act = () => void this.confrontAlistair();
    } else if (atToken) {
      label = this.tokenLabel();
      act = () => void this.takeToken();
    } else if (atStage && !this.onBreak && !this.dancerDown) {
      label = `E: Tip ${this.dancerName()} (5 Krezzcoin)\n${TOUCH.enabled ? "👀" : "F"}: Watch up close (10 Krezzcoin)${this.goldenOpen() ? "  → 💋 PRIVATE DANCE (golden juice)" : ""}`;
      act = () => this.tip();
      if (this.controls.special()) return void this.closeup();
    } else if (atBooth && !this.onBreak && !this.dancerDown) {
      label = `E: Private dance with ${this.dancerName()} (25 Krezzcoin)`;
      act = () => void this.privateDance();
    } else if (atBar) {
      label = "E: Order a Pussy Juice (10 Krezzcoin)";
      act = () => this.bar();
    } else if (atTable && this.angry) {
      label = "Nobody will wonk-off with you now.";
    } else if (atTable && this.derek && !this.derek.down) {
      label = "Big Derek is right there. Not now.";
    } else if (atTable) {
      label = "E: Call a WONK-OFF";
      act = () => this.wonkOff();
    } else if (atExit) {
      label = "E: Leave";
      act = () => this.leave();
    }
    // anyone in reach can be hit (ATTACK always; E too when there's nothing else to do here)
    const target = this.nearestTarget();
    if (!act && target) {
      label = `E / ATTACK: hit ${target.name}`;
      act = () => this.hitTarget(target);
    }
    if (target && this.controls.attackHeld() && time - this.lastSwing > 280) this.hitTarget(target);
    this.closeBtn?.setVisible(TOUCH.enabled && atStage && !atToken && !this.onBreak && !this.dancerDown);
    if (label) {
      this.prompt.setText(padPrompt(label)).setPosition(this.me.x, this.me.y - 50).setVisible(true);
      if (this.controls.interact() && act) act();
    } else {
      this.prompt.setVisible(false);
      this.controls.interact();
    }
    this.updateDerek(dt);
    if (this.controls.pause() && !this.controls.padPause()) this.leave();
  }

  // ------------------------------------------------------------------ BRAWL

  private nearestTarget(): { name: string; spr: Phaser.GameObjects.Sprite; kind: "lad" | "band" | "dancer" | "derek" } | null {
    const all: { name: string; spr: Phaser.GameObjects.Sprite; kind: "lad" | "band" | "dancer" | "derek" }[] = [];
    for (const p of this.patrons) all.push({ name: CHARACTERS[p.id]?.name ?? p.id, spr: p.spr, kind: "lad" });
    this.band.forEach((b) => all.push({ name: b.name, spr: b.spr, kind: "band" }));
    if (!this.onBreak) all.push({ name: this.dancerName(), spr: this.dancer, kind: "dancer" });
    if (this.derek && !this.derek.down) all.push({ name: "BIG DEREK", spr: this.derek.spr, kind: "derek" });
    // when Derek's on you, he's the one you're swinging at
    const dk = this.derek;
    if (dk && !dk.down && Phaser.Math.Distance.Between(dk.spr.x, dk.spr.y, this.me.x, this.me.y) < 95) return { name: "BIG DEREK", spr: dk.spr, kind: "derek" };
    let best = null;
    let bd = 78;
    for (const a of all) {
      if (this.ko.has(a.spr)) continue;
      const d = Phaser.Math.Distance.Between(a.spr.x, a.spr.y, this.me.x, this.me.y);
      if (d < bd) {
        bd = d;
        best = a;
      }
    }
    return best;
  }

  private pow(x: number, y: number, text: string, color = "#ffd23f", size = 18) {
    const t = this.add.text(x, y, text, { fontFamily: "Impact, sans-serif", fontSize: `${size}px`, color, stroke: "#000", strokeThickness: 5 }).setOrigin(0.5).setDepth(1600).setAngle((Math.random() - 0.5) * 20).setScale(0.4);
    this.tweens.add({ targets: t, scale: 1, duration: 110, ease: "Back.out" });
    this.tweens.add({ targets: t, y: y - 28, alpha: 0, delay: 350, duration: 450, onComplete: () => t.destroy() });
  }

  private hitTarget(t: { name: string; spr: Phaser.GameObjects.Sprite; kind: "lad" | "band" | "dancer" | "derek" }) {
    const now = this.time.now;
    if (now - this.lastSwing < 280 || this.busy) return;
    this.lastSwing = now;
    const spr = t.spr;
    const a = Math.atan2(spr.y - this.me.y, spr.x - this.me.x);
    // lunge
    const mx = this.me.x;
    const my = this.me.y;
    this.tweens.add({ targets: this.me, x: mx + Math.cos(a) * 14, y: my + Math.sin(a) * 8, duration: 60, yoyo: true, onComplete: () => this.me.setPosition(mx, my) });
    if (t.kind === "dancer") return this.hitDancer(spr, a);
    const n = (this.hits.get(spr) ?? 0) + 1;
    this.hits.set(spr, n);
    this.brawl++;
    synth.play(n % 3 === 0 ? "punch_big" : "punch");
    this.cameras.main.shake(100, 0.006);
    spr.setTintFill(0xffffff);
    this.time.delayedCall(80, () => spr.active && spr.clearTint());
    this.pow(spr.x + (Math.random() - 0.5) * 30, spr.y - 56, ["POW!", "WHAM!", "BIFF!", "SMACK!", "BOSH!"][Math.floor(Math.random() * 5)]);
    vfx(this, "vfx_hit", spr.x + (Math.random() - 0.5) * 14, spr.y - 14, { scale: 1.4, depth: 1500 });
    if (t.kind === "derek") return this.hitDerek(a);
    const x0 = spr.x;
    const y0 = spr.y;
    if (t.kind === "lad") this.tweens.add({ targets: spr, x: x0 + Math.cos(a) * 26, y: y0 + Math.sin(a) * 12, duration: 90, yoyo: true, onComplete: () => !this.ko.has(spr) && spr.setPosition(x0, y0) });
    if (t.kind === "band" && !this.musicStopped && this.band.length) {
      this.musicStopped = true;
      synth.stopMusic();
      synth.play("tap_fail");
      this.banner?.setText("♪ THE MUSIC HAS STOPPED. Someone has attacked SanMik & SanChz.");
    }
    const hurt =
      t.kind === "band"
        ? ["MY WIG!", "We're mid-verse!", "Not the goatee!", "That's assault AND it's off-beat!"]
        : ["OI!", "What was that for?!", "I was only looking!", "She's still mine!", "Not in front of her!", "That's not fair!", "Mate!", "Ow! My pint!"];
    if (n >= 4) {
      this.ko.add(spr);
      spr.setAngle(90);
      this.pow(spr.x, spr.y - 40, "K.O.", "#ffffff", 22);
      this.bubble(spr, "💤", 2200);
      synth.play("death");
    } else this.bubble(spr, hurt[Math.floor(Math.random() * hurt.length)], 1300, "#ffe4e4");
    // the rest of the room reacts
    const watchers = this.patrons.filter((p) => p.spr !== spr && !this.ko.has(p.spr));
    if (watchers.length && Math.random() < 0.5) {
      const w = watchers[Math.floor(Math.random() * watchers.length)];
      this.bubble(w.spr, ["FIGHT! FIGHT! FIGHT!", "Get him!", "Mate, calm down", "Do me next! Actually don't.", "She's watching! Look hard!"][Math.floor(Math.random() * 5)], 1300);
    }
    if (this.ko.size >= 1 || this.brawl >= 6) this.callDerek();
  }

  /** You can. You really shouldn't. */
  private hitDancer(spr: Phaser.GameObjects.Sprite, a: number) {
    const s = G.s;
    const n = (this.hits.get(spr) ?? 0) + 1;
    this.hits.set(spr, n);
    this.brawl += 3;
    synth.play("punch");
    this.cameras.main.shake(100, 0.006);
    spr.setTintFill(0xffffff);
    this.time.delayedCall(80, () => spr.active && spr.clearTint());
    this.pow(spr.x, spr.y - 56, ["POW!", "SMACK!"][n % 2]);
    // the room turns on you, immediately
    synth.play("gasp");
    const up = this.patrons.filter((p) => !this.ko.has(p.spr));
    up.slice(0, 3).forEach((p, i) =>
      this.time.delayedCall(i * 200, () => this.bubble(p.spr, ["You hit a WOMAN?!", "Bro. What is WRONG with you.", "Not cool, man. NOT cool.", "I'm telling my mum.", "Even Boggor wouldn't do that.", "DEREK! DEREK!"][(n + i) % 6], 1600, "#fecaca")),
    );
    this.angry = true;
    if (n < 4) {
      this.bubble(spr, ["OW! DEREK!", "DEREK!!!", "Are you serious?!", "You're DEAD. Derek's going to kill you."][n % 4], 1500, "#ffd1e8");
      this.callDerek();
      return;
    }
    // down
    this.ko.add(spr);
    this.dancerDown = true;
    spr.setAngle(90);
    synth.play("death");
    synth.stopMusic();
    this.musicStopped = true;
    this.banner?.setText("♪ The music has stopped. Everyone is staring at you.");
    this.pow(spr.x, spr.y - 40, "K.O.", "#ffffff", 22);
    const fine = Math.min(s.coins, 50);
    s.coins -= fine;
    s.drongusResentment = Math.min(100, s.drongusResentment + 10);
    s.flags.hit_dancer = true;
    bump(s, "dancer_kos");
    G.emit("toast", { title: "A NEW LOW", text: `You knocked out ${this.dancerName()}. -${fine} Krezzcoin (her medical bills). Everyone saw. Drongus heard.` });
    for (const p of up) this.bubble(p.spr, ["...", "I'm leaving.", "I don't know you.", "That's it. I'm out of the chat.", "Disgusting."][Math.floor(Math.random() * 5)], 2200, "#fecaca");
    if (this.derek) this.enrageDerek();
    else this.callDerek();
  }

  private enrageDerek() {
    const d = this.derek;
    if (!d) return;
    d.angry = true;
    this.bubble(d.spr, `YOU DID WHAT TO ${this.dancerName()}?!`, 2000, "#fecaca");
    (this.children.getByName("derekBanner") as Phaser.GameObjects.Text | null)?.setText("BIG DEREK IS FURIOUS · 18 hits to drop him. He's fast now. Good luck.");
  }

  private callDerek() {
    if (this.derek || this.busy) return;
    // off his post by the door (or in from outside if he isn't on it)
    const post = this.doorman?.active && this.doorman.visible ? this.doorman : null;
    post?.setVisible(false);
    const spr = this.add.sprite(post ? post.x : 1000, post ? post.y : 470, this.textures.exists("spr_TV_BOUNCER") ? "spr_TV_BOUNCER" : "spr_FOLK1", 0).setScale(3.2).setDepth(470);
    this.derek = { spr, hits: 0, down: false, angry: this.angry };
    synth.play("door");
    synth.play("roar");
    this.bubble(spr, this.angry ? `WHO TOUCHED ${this.dancerName()}?!` : "RIGHT. WHO'S KICKING OFF.", 2000, "#fecaca");
    this.add.text(480, 120, "BIG DEREK IS COMING · Knock him out (10 hits) before he grabs you", { fontFamily: FONT, fontSize: "13px", color: "#ffffff", backgroundColor: "#7f1d1dcc", padding: { x: 8, y: 3 } }).setOrigin(0.5).setDepth(1700).setName("derekBanner");
  }

  private updateDerek(dt: number) {
    const d = this.derek;
    if (!d || d.down || this.busy) return;
    if (this.tweens.isTweening(d.spr)) return;
    const dx = this.me.x - d.spr.x;
    const dy = this.me.y - d.spr.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 34) return this.thrownOut();
    const sp = (d.angry ? 115 : 62) * (dt / 1000);
    d.spr.x += (dx / dist) * sp;
    d.spr.y += (dy / dist) * sp;
    d.spr.setDepth(d.spr.y);
  }

  private hitDerek(a: number) {
    const d = this.derek!;
    d.hits++;
    this.tweens.add({ targets: d.spr, x: d.spr.x + Math.cos(a) * 40, y: d.spr.y + Math.sin(a) * 16, duration: 140, ease: "Quad.out" });
    if (d.hits === 5) this.bubble(d.spr, d.angry ? "THAT'S NOT GOING TO SAVE YOU." : "...that tickled.", 1400, "#fecaca");
    if (d.hits < (d.angry ? 18 : 10)) return;
    d.down = true;
    d.spr.setAngle(90);
    this.cameras.main.shake(400, 0.014);
    this.cameras.main.flash(120, 255, 255, 255);
    synth.play("explode");
    synth.play("cheer");
    this.pow(d.spr.x, d.spr.y - 60, "BIG DEREK IS DOWN", "#ffd23f", 30);
    (this.children.getByName("derekBanner") as Phaser.GameObjects.Text | null)?.destroy();
    const s = G.s;
    const first = !s.flags.derek_beaten && !this.angry;
    if (first) {
      s.flags.derek_beaten = true;
      s.coins += 40;
    }
    bump(s, "derek_kos");
    if (this.angry) {
      for (const p of this.patrons.filter((q) => !this.ko.has(q.spr))) this.bubble(p.spr, ["Nobody's cheering, mate.", "...", "I'm still not talking to you."][Math.floor(Math.random() * 3)], 1800, "#fecaca");
      this.time.delayedCall(800, () => this.talk([dir("Big Derek is down. Nobody cheers. Somebody has called the police. You should probably leave."), say("SERGEANT SWIG", "(on the radio, mouth full of chocolate) Yeah we'll get round to it.")]));
      return;
    }
    for (const p of this.patrons.filter((q) => !this.ko.has(q.spr))) this.bubble(p.spr, ["LEGEND!", "YOU KILLED DEREK!", "He's not dead. Probably.", "Drinks are free now, right?"][Math.floor(Math.random() * 4)], 1800, "#fff7c2");
    this.time.delayedCall(800, () => this.talk([dir(`Big Derek is asleep on the carpet. The Wonky Pole is, for now, yours.${first ? " +40 Krezzcoin from his bumbag." : ""}`), say(this.dancerName(), "...honestly? Fair play.")]));
  }

  private async thrownOut() {
    const s = G.s;
    this.busy = true;
    synth.play("punch_big");
    this.cameras.main.shake(300, 0.012);
    this.tweens.add({ targets: this.me, y: 540, angle: 180, duration: 400 });
    this.busy = false;
    await this.talk(
      this.angry
        ? [say("BIG DEREK", "You. Hit. A DANCER."), dir("Big Derek carries you out by the ankles and throws you into the bins. You're barred for a LONG time.")]
        : [say("BIG DEREK", "OUT."), dir("Big Derek picks you up by the back of your collar and carries you out like a bin bag. You're barred for a few minutes.")],
    );
    s.flags.club_banned_until = s.playtimeMs + (this.angry ? 900000 : 240000);
    if (this.angry) s.hp = Math.max(1, s.hp - 30);
    this.busy = true;
    synth.stopMusic();
    G.save();
    this.cameras.main.fadeOut(300);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => switchTo(this, "Hub", { at: "PUB" }));
  }

  private swapDancer() {
    this.nextSwap = this.time.now + 35000;
    const old = this.dancer;
    this.tweens.add({ targets: old, x: -60, duration: 900 });
    this.time.delayedCall(900, () => {
      this.dancerIdx++;
      this.stripStage = 0;
      this.stripTips = 0;
      old.setTexture(this.dancerTex(), 0).setX(1020);
      synth.play("cheer");
      this.leer(3);
      this.tweens.add({ targets: old, x: 480, duration: 900 });
    });
  }

  private tip() {
    const s = G.s;
    if (s.coins < 5) {
      this.bubble(this.dancer, "Come back when you've got money, babe.", 1800);
      return;
    }
    s.coins -= 5;
    bump(s, "club_tips");
    synth.play("coin");
    this.fx?.rainMoney(this.dancer.x, STAGE_FLOOR);
    // she's not going anywhere while the money's coming in
    this.nextSwap = Math.max(this.nextSwap, this.time.now + 25000);
    this.stripTips++;
    const want = Math.min(2, Math.floor(this.stripTips / TIPS_PER_STAGE));
    if (this.canStrip() && want > this.stripStage && !this.stripping) {
      this.stripNext();
      return;
    }
    if (!this.stripping) this.tweens.add({ targets: this.dancer, angle: 360, duration: 450, onComplete: () => this.dancer.setAngle(0) });
    this.bubble(this.dancer, ["Thanks, hun.", "Aw, cheers babe.", "Ta, love."][Math.floor(Math.random() * 3)], 1600, "#ffd1e8");
    // jealousy
    this.time.delayedCall(500, () => {
      for (let i = 0; i < 3; i++) {
        const p = this.patrons[Math.floor(Math.random() * this.patrons.length)];
        this.time.delayedCall(i * 250, () => this.bubble(p.spr, ["SHE'S MINE", "Oi! She's MINE", "She was looking at ME", "That's my tip money!"][i % 4], 1500, "#ffe4e4"));
      }
    });
  }

  /** "Watch up close": the anime cut-away (scenes/club/ClubCloseup.ts), then back to the club as it was. */
  private async closeup() {
    const s = G.s;
    if (this.busy || this.onBreak || this.dancerDown) return;
    if (s.coins < 10) {
      this.bubble(this.me, "Skint.", 1200);
      return;
    }
    s.coins -= 10;
    synth.play("coin");
    this.busy = true;
    this.prompt.setVisible(false);
    this.closeBtn?.setVisible(false);
    bump(s, "club_closeups");
    const lads = Phaser.Utils.Array.Shuffle(this.patrons.filter((p) => p.spr.active && !this.ko.has(p.spr) && p.id !== "MIKEY" && p.id !== s.player).slice()).slice(0, 4);
    await playCloseup(this, { tex: this.dancer.texture.key, id: this.dancerName(), name: this.dancerName(), lads });
    if (!this.scene.isActive()) return;
    this.nextSwap = Math.max(this.nextSwap, this.time.now + 15000);
    this.controls.swallow();
    // straight from the close-up: she offers you the booth (where the golden juice comes from)
    if (this.goldenOpen() && !this.onBreak && !this.dancerDown) {
      const name = this.dancerName();
      delete s.flags.pd_offer;
      await this.talk([
        {
          s: "NARRATOR",
          dir: true,
          t: `💋 ${name} leans down off the stage: "Private dance, babe? Back booth. 25 Krezzcoin." (A private dance is where the GOLDEN JUICE comes from: give her a squeeze.)`,
          choice: [
            { label: "💋 Private dance (25 Krezzcoin)", set: { pd_offer: 1 } },
            { label: "Not now", set: { pd_offer: 0 } },
          ],
        },
      ]);
      this.busy = false;
      if (s.flags.pd_offer === 1) {
        delete s.flags.pd_offer;
        return void this.privateDance();
      }
      delete s.flags.pd_offer;
      return;
    }
    this.busy = false;
  }

  /** Golden juice is a thing yet (so the private dance is on offer). */
  private goldenOpen() {
    return !!(G.s.flags.golden_unlocked || G.s.flags.golden_found);
  }

  /** A private dance, and (if you're up for it) a golden juice squeeze. */
  private async privateDance() {
    const s = G.s;
    if (this.busy) return;
    if (s.coins < 25) {
      this.bubble(this.me, "Skint.", 1200);
      return;
    }
    s.coins -= 25;
    this.busy = true;
    this.privateOn = true;
    const name = this.dancerName();
    const home = { x: this.dancer.x, y: this.dancer.y };
    this.tweens.add({ targets: this.dancer, x: this.me.x - 50, y: this.me.y - 6, duration: 500 });
    await new Promise((r) => this.time.delayedCall(550, r));
    if (!perfCycle(this.dancer, "dance")) this.tweens.add({ targets: this.dancer, angle: { from: -10, to: 10 }, yoyo: true, repeat: 7, duration: 150 });
    // the private dance has its own song, from the chorus (the club's tune comes back after)
    const clubTune = synth.currentMusic();
    synth.musicRaw("jmg_tweak", true);
    // (talk() frees you when its lines end: keep the room still for the squeeze in between, or you walk off and start a brawl mid-QTE)
    await squeeze(this, (l) => this.talk(l).then(() => void (this.busy = true)), { name, spr: this.dancer }, this.me, [dir(`${name} does a private dance for you. It's mostly spinning. It's very good spinning.`)]);
    this.dancer.setAngle(0);
    if (clubTune && clubTune !== "jmg_tweak") synth.music(clubTune, true);
    else synth.music("pub", true);
    this.tweens.add({ targets: this.dancer, x: home.x, y: home.y, duration: 500, onComplete: () => (this.privateOn = false) });
    this.busy = false;
  }

  private bar() {
    const s = G.s;
    if (s.coins < 10) {
      this.bubble(this.me, "Skint.", 1200);
      return;
    }
    s.coins -= 10;
    synth.play("gulp");
    if (s.bottles < maxBottles(s)) {
      s.bottles++;
      this.bubble(this.me, "+1 Pussy Juice (for later)", 1400, "#ffd1e8");
    } else {
      s.intoxication = Math.min(100, s.intoxication + 12);
      this.bubble(this.me, "Necked it.", 1200, "#ffd1e8");
    }
  }

  /**
   * Something to find in here, glowing: the Cronster's cuddle token (chapter 3: one of the last two is under a table),
   * or a clue on this chapter's explore-before-the-dungeon trail (chapters 2 and 4).
   */
  private token: Shiny | null = null;
  private tokenKind: "cronster" | "trail" = "cronster";

  private placeToken() {
    this.token = null;
    const t = tokenTrail(G.s);
    if (t && !t.outdoorLeft.length && t.indoorLeft.some(({ sp }) => sp.inside === "CLUB") && this.textures.exists("p_token")) {
      const sp = t.indoorLeft.find(({ sp }) => sp.inside === "CLUB")!.sp;
      // big and shiny: a pink halo, slow-turning rays, twinkles and a glint every couple of seconds
      this.token = shinyPickup(this, sp.x, sp.y, "p_token", { scale: 4.6 });
      this.tokenKind = "cronster";
      return;
    }
    const c = clueAt(G.s, "CLUB");
    const tex = c && clueTex(c.trail, c.i);
    if (!c || !tex || !this.textures.exists(tex)) return;
    this.token = shinyPickup(this, c.clue.x, c.clue.y, tex, { scale: trailPropScale(this, tex, 64), tag: `✦ ${c.trail.label.replace(/S$/, "")}`, ...shinyColours(c.trail.tint) });
    this.tokenKind = "trail";
  }

  private tokenLabel() {
    if (this.tokenKind === "cronster") return "E: Pick up: Cuddle token";
    const c = clueAt(G.s, "CLUB");
    return `E: Pick up: ${c ? c.trail.item : "it"}`;
  }

  private async takeToken() {
    if (this.busy || !this.token) return;
    const kind = this.tokenKind;
    this.token.destroy();
    this.token = null;
    if (kind === "trail") {
      const r = takeClue(G.s, "CLUB");
      if (!r) return;
      synth.play("pickup");
      G.emit("toast", { title: r.title, text: r.toast });
      G.save();
      await this.talk(r.lines);
      return;
    }
    const t = takeIndoorToken(G.s, "CLUB");
    if (!t) return;
    synth.play("pickup");
    await this.talk([dir("Under the table nearest the pole, stuck to the carpet: three chocolate cuddle tokens. They're warm. You decide not to think about why."), ...t.lines]);
    G.emit("toast", { title: "THE CUDDLE CRONSTER", text: t.toast });
    G.save();
  }

  /** Tell Alistair to leave her alone: he takes it badly, and it's blues night in the back room (arena_troll). */
  private async confrontAlistair() {
    if (this.busy) return;
    const me = G.s.player;
    await this.talk([
      say(me, "Alistair. Mate. She's working. Leave her alone."),
      say("ALISTAIR SWAMP", "…hi."),
      say("ALISTAIR SWAMP", "You've interrupted me. Mid-message. Do you know how long it takes me to type 'hey'?"),
      say("ALISTAIR SWAMP", "Back room. Now. THE BLUES DON'T FORGET, BOY."),
      dir("He picks up a Les Paul from somewhere. Big Derek holds the back-room door open, delighted. TIP: Alistair only goes down to a headbutt (F)."),
    ]);
    this.busy = true;
    synth.stopMusic();
    G.save();
    this.cameras.main.fadeOut(300);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => switchTo(this, "Dungeon", { dungeon: "arena_troll", room: 0 }));
  }

  private leave() {
    if (this.busy) return;
    this.busy = true;
    if (this.angry) G.s.flags.club_banned_until = G.s.playtimeMs + 900000;
    synth.stopMusic();
    G.save();
    this.cameras.main.fadeOut(300);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => switchTo(this, "Hub", { at: "PUB" }));
  }

  // ------------------------------------------------------------------ WONK-OFF

  private async wonkOff() {
    const s = G.s;
    const me = s.player;
    const crew = Phaser.Utils.Array.Shuffle(this.patrons.filter((p) => p.id !== "MIKEY" && !this.ko.has(p.spr)).slice()).slice(0, 4);
    if (!crew.length) {
      await this.talk([dir("Everyone you'd wonk-off against is unconscious. You've won by default. It doesn't feel like winning.")]);
      return;
    }
    const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
    await this.talk([
      say(me, "Lads. Wonk-off. Right now."),
      ...crew.slice(0, 3).map((c) => say(c.id, pick(["Say less.", "I've been waiting all night for this.", "Finally.", "I was born ready. Literally.", "Is there a prize?", "Mmm. Yes."]))),
      say(this.dancerName(), "Absolutely not. I'm going on my break."),
    ]);
    // she leaves. lights down.
    this.onBreak = true;
    this.tweens.add({ targets: this.dancer, x: 1020, duration: 900 });
    this.fx?.dim(true);
    if (this.band.length) this.bubble(this.performer ? this.me : this.band[0].spr, "(still playing) This one's for the wonkers.", 2200, "#e0e7ff");
    if (!isAlt() && this.patrons.some((p) => p.id === "MIKEY")) this.bubble(this.patrons.find((p) => p.id === "MIKEY")!.spr, "Can I join the wonk-off?", 1800);
    await new Promise((r) => this.time.delayedCall(900, r));
    this.busy = true;
    await this.runWonkOff(crew.map((c) => c.id));
  }

  private runWonkOff(rivalIds: string[]): Promise<void> {
    return new Promise((resolve) => {
      const s = G.s;
      const ui = this.add.container(0, 0).setDepth(3000);
      ui.add(this.add.rectangle(480, 270, 960, 540, 0x14001f, 0.88));
      const head = this.add.text(480, 44, "WONK-OFF", { fontFamily: "Impact, sans-serif", fontSize: "54px", color: "#ff9ad5", stroke: "#2a0030", strokeThickness: 9 }).setOrigin(0.5).setScale(0.2);
      ui.add(head);
      this.tweens.add({ targets: head, scale: 1, duration: 300, ease: "Back.out" });
      ui.add(this.add.text(480, 88, TOUCH.enabled ? "TAP to flap it up! Keep YOUR gauge in the KREZZ ZONE. First to krezz properly wins." : padText("TAP R / SPACE / CLICK to flap it up! Keep YOUR gauge in the KREZZ ZONE. First to krezz properly wins.", `TAP ${GLYPH.A} to flap it up! Keep YOUR gauge in the KREZZ ZONE. First to krezz properly wins.`), { fontFamily: "sans-serif", fontSize: "14px", color: "#ffffff", fontStyle: "bold" }).setOrigin(0.5));
      // the line-up: you in the middle
      const ids = [...rivalIds];
      ids.splice(Math.floor(ids.length / 2), 0, s.player);
      const n = ids.length;
      // the club's wonk: every zone dances to the beat (your first wonk ever is the gentle one instead)
      const nth = (s.flags.wonk_count as number | undefined) ?? 0;
      s.flags.wonk_count = nth + 1;
      const youStyle = nth === 0 ? WONK_STYLES.gentle : WONK_STYLES.disco;
      const TIME = Math.max(CLUB_TIME, youStyle.time);
      const gap = Math.min(170, 840 / n);
      const x0 = 480 - ((n - 1) * gap) / 2;
      const all: Rival[] = ids.map((id, i) => {
        const spr = this.add.sprite(x0 + i * gap, 250, id === s.player ? playerKey(this) : `spr_${id}`, 0).setScale(3.2);
        spr.setData("x0", spr.x);
        const pump = perfCycle(spr, "wonk");
        spr.setData("pump", pump);
        if (pump) spr.setFrame(pump[0]);
        ui.add(spr);
        const cr = censorRect(spr);
        const wrist = addWrist(this, cr.x - 8, cr.y - cr.h * 0.1, { ...wristLook(id, CHARACTERS as any), scale: 1.6, speed: 90 + Math.random() * 60 });
        ui.add(wrist.obj);
        // the real art pumps its own arm; the stand-in wrist is only for sprites without it
        if (spr.getData("pump")) wrist.obj.setVisible(false);
        spr.setData("wrist", wrist);
        ui.add(this.add.text(spr.x, 150, id === s.player ? "YOU" : CHARACTERS[id]?.name ?? id, { fontFamily: FONT, fontSize: id === s.player ? "14px" : "11px", color: id === s.player ? "#ffd23f" : "#ffd1e8", fontStyle: "bold" }).setOrigin(0.5));
        // gauge under each
        ui.add(this.add.rectangle(spr.x, 420, 26, 140, 0x000000, 0.85).setStrokeStyle(id === s.player ? 3 : 1, id === s.player ? 0xffd23f : 0xffffff, 0.8));
        const style = id === s.player ? youStyle : WONK_STYLES.disco;
        const zone = styledZone(style);
        const zoneR = this.add.rectangle(spr.x, 420 + 70 - 140 * ((zone.lo + zone.hi) / 2), 26, 140 * (zone.hi - zone.lo), 0x22c55e, 0.4);
        ui.add(zoneR);
        ui.add(this.add.rectangle(spr.x, 420 + 70 - 140 * ((OVER + 1) / 2), 26, 140 * (1 - OVER), 0xef4444, 0.6));
        const fill = this.add.rectangle(spr.x, 490, 20, 0, 0xff4fa3).setOrigin(0.5, 1);
        ui.add(fill);
        const roll = Math.random();
        return styleGauge({ id, spr, gauge: 0, vel: 0, zone, zone0: zone, style, zoneR, nextFlap: 0, inZone: 0, plan: roll < 0.4 ? "perfect" : roll < 0.75 ? "over" : "under", skill: 0.6 + Math.random() * 0.5, fill } as Rival, style);
      });
      ui.add(this.add.text(480, 112, youStyle.name, { fontFamily: "Impact, sans-serif", fontSize: "16px", color: youStyle.id === "gentle" ? "#86efac" : "#fde68a", stroke: "#2a0030", strokeThickness: 5 }).setOrigin(0.5));
      // one long censor bar across every crotch, stepped to each lad's height so every forearm shows going down under it
      const crs = all.map((r) => censorRect(r.spr));
      const barL = Math.min(480 - Math.max(260, (n - 1) * gap + 130) / 2, ...crs.map((r) => r.left));
      const barR = Math.max(480 + Math.max(260, (n - 1) * gap + 130) / 2, ...crs.map((r) => r.right));
      const barG = this.add.graphics();
      crs.forEach((r, i) => {
        const l = i ? (crs[i - 1].x + r.x) / 2 : barL;
        const rr = i < crs.length - 1 ? (r.x + crs[i + 1].x) / 2 : barR;
        barG.fillStyle(0x000000, 1).fillRect(l - 1, r.top, rr - l + 2, r.bottom - r.top);
      });
      ui.add(barG);
      const textTop = Math.max(...crs.map((r) => r.top));
      const textBot = Math.min(...crs.map((r) => r.bottom));
      ui.add(this.add.text(480, (textTop + textBot) / 2, "C E N S O R E D", { fontFamily: "Impact, sans-serif", fontSize: `${Math.max(9, Math.min(26, Math.round((textBot - textTop) * 0.85)))}px`, color: "#ffffff" }).setOrigin(0.5));
      const timeBar = this.add.rectangle(220, 520, 520, 8, 0xffd23f).setOrigin(0, 0.5);
      ui.add(this.add.rectangle(480, 520, 524, 12, 0x000000, 0.8));
      ui.add(timeBar);
      const you = all.find((r) => r.id === s.player)!;
      let t = 0;
      let done = false;
      const press = () => {
        if (done || you.result) return;
        flap(you);
        (you.spr.getData("wrist") as Wrist | undefined)?.kick();
        synth.wonkTick(you.gauge);
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.repeat) return;
        const k = e.key.toLowerCase();
        if (k === "r" || k === " " || k === "e") {
          e.preventDefault();
          press();
        }
      };
      window.addEventListener("keydown", onKey);
      this.input.on("pointerdown", press);
      // a controller: mash A (or X, or RT, or the burst button) like the dungeon's WONK
      padLayer({ scene: this, id: "wonkoff", prio: 6, alive: () => !done, on: { A: press, X: press, RT: press, LB: press } });
      const finishOne = (r: Rival, res: "perfect" | "over" | "under") => {
        r.result = res;
        r.finishedAt = t;
        // done: the hand stays where it was (under the bar) rather than snapping back to the idle frame
        const pumpDone = r.spr.getData("pump") as number[] | null;
        if (pumpDone) r.spr.setFrame(pumpDone[0]);
        // SanMik krezzes with a YEE YEE YEE
        if (r === you && res !== "under") sanmikYee(this, r.spr.x, 150, { times: 3, size: 20, depth: 3100 });
        const txt = res === "perfect" ? "KREZZED!" : res === "over" ? "TOO EARLY" : "NOTHING";
        r.label = this.add.text(r.spr.x, 190, txt, { fontFamily: "Impact, sans-serif", fontSize: "20px", color: res === "perfect" ? "#ffffff" : "#f9a8d4", stroke: "#000", strokeThickness: 5 }).setOrigin(0.5).setScale(0.3);
        ui.add(r.label);
        this.tweens.add({ targets: r.label, scale: 1, duration: 200, ease: "Back.out" });
        if (res === "perfect") {
          this.jet(ui, r.spr.x, censorRect(r.spr).y);
          synth.play("splat");
        } else synth.play("tap_fail");
      };
      const tick = this.time.addEvent({
        delay: 16,
        loop: true,
        callback: () => {
          if (done) return;
          t += 16;
          if (TOUCH.edges.has("interact")) {
            TOUCH.edges.delete("interact");
            press();
          }
          timeBar.setSize(520 * Math.max(0, 1 - t / TIME), 8);
          for (const r of all) {
            if (r.result) continue;
            if (r.style.drift) {
              r.zone = zoneAt(r.zone0, r.style, t);
              r.zoneR?.setY(420 + 70 - 140 * ((r.zone.lo + r.zone.hi) / 2));
            }
            if (r !== you) {
              // rivals: flap with a human-ish reaction time, heading for their fate
              if (t >= r.nextFlap) {
                const mid = (r.zone.lo + r.zone.hi) / 2;
                const go = r.plan === "over" ? Math.random() < 0.5 : r.plan === "under" ? r.gauge < r.zone.lo - 0.15 : r.vel <= 0 && r.gauge < mid + (Math.random() - 0.5) * (0.25 - r.skill * 0.15);
                if (go) {
                  flap(r);
                  (r.spr.getData("wrist") as Wrist | undefined)?.kick();
                }
                r.nextFlap = t + 90 + Math.random() * 160 / r.skill;
              }
            }
            fall(r, 16);
            const Z = r.zone;
            if (r.gauge >= Z.lo && r.gauge <= Z.hi) r.inZone += 16;
            r.fill!.setSize(20, 140 * r.gauge).setFillStyle(r.gauge > Z.hi ? 0xef4444 : r.gauge >= Z.lo ? 0x22c55e : 0xff4fa3);
            r.spr.setX((r.spr.getData("x0") as number) + (Math.random() - 0.5) * (2 + r.gauge * 8));
            // arms pumping behind the bar, faster the closer they get
            const pump = r.spr.getData("pump") as number[] | null;
            if (pump) {
              r.pumpPhase = (r.pumpPhase ?? 0) + 0.016 * (7 + r.gauge * 12);
              r.spr.setFrame(pump[Math.floor(r.pumpPhase) % pump.length]);
            }
            if (r.gauge >= OVER) finishOne(r, "over");
            else if (r.inZone >= r.zone.need) finishOne(r, "perfect");
          }
          if (t >= TIME || all.every((r) => r.result)) {
            for (const r of all) if (!r.result) finishOne(r, "under");
            done = true;
            tick.remove();
            window.removeEventListener("keydown", onKey);
            this.input.off("pointerdown", press);
            this.time.delayedCall(700, () => this.climax(ui, all, you, resolve));
          }
        },
      });
    });
  }

  /** A white stream from behind the censor bar, and splats where it lands. */
  private jet(ui: Phaser.GameObjects.Container, x: number, y: number) {
    const line = this.add.rectangle(x, y, 10, 0, 0xffffff).setOrigin(0.5, 1);
    ui.add(line);
    this.tweens.add({ targets: line, height: 260, duration: 180, ease: "Quad.out" });
    this.tweens.add({ targets: line, alpha: 0, delay: 500, duration: 300, onComplete: () => line.destroy() });
    for (let i = 0; i < 3; i++) this.time.delayedCall(150 + i * 60, () => this.splat(ui, x + (Math.random() - 0.5) * 160, 40 + Math.random() * 120));
  }

  private splat(ui: Phaser.GameObjects.Container | null, x: number, y: number, size = 70) {
    const tex = this.textures.exists("fx_splat_white") ? "fx_splat_white" : null;
    const s = tex ? this.add.image(x, y, tex).setDisplaySize(size, size) : this.add.circle(x, y, size / 3, 0xf8f8f2);
    s.setDepth(3100).setRotation(Math.random() * 6).setAlpha(0.95);
    if (ui) ui.add(s);
    const sx = s.scaleX;
    const sy = s.scaleY;
    s.setScale(sx * 0.2, sy * 0.2);
    this.tweens.add({ targets: s, scaleX: sx, scaleY: sy, duration: 120, ease: "Back.out" });
    this.tweens.add({ targets: s, y: y + 40, delay: 500, duration: 2400, ease: "Sine.in" });
  }

  private climax(ui: Phaser.GameObjects.Container, all: Rival[], you: Rival, resolve: () => void) {
    const s = G.s;
    // everyone krezzes, one way or another
    synth.play("jet");
    this.cameras.main.flash(200, 255, 255, 255);
    this.cameras.main.shake(900, 0.01);
    for (let i = 0; i < 22; i++) this.time.delayedCall(i * 45, () => {
      this.splat(ui, 40 + Math.random() * 880, 30 + Math.random() * 480, 60 + Math.random() * 90);
      if (i % 4 === 0) synth.play("splat");
    });
    const perfects = all.filter((r) => r.result === "perfect").sort((a, b) => a.finishedAt! - b.finishedAt!);
    const won = perfects[0] === you;
    const place = perfects.indexOf(you) + 1;
    const verdict = won ? "WONK-OFF CHAMPION!" : you.result === "perfect" ? `KREZZED · ${place}${["", "st", "nd", "rd"][place] ?? "th"} PLACE` : you.result === "over" ? "OVER-WONKED. FIRST, BUT NOT LIKE THAT." : "UNDER-WONKED. NOTHING. NOT A DROP.";
    const big = this.add.text(480, 270, verdict, { fontFamily: "Impact, sans-serif", fontSize: won ? "56px" : "38px", color: won ? "#ffd23f" : "#f9a8d4", stroke: "#2a0030", strokeThickness: 9, align: "center", wordWrap: { width: 860 } }).setOrigin(0.5).setDepth(3200).setScale(0.3);
    this.tweens.add({ targets: big, scale: 1, duration: 280, ease: "Back.out", delay: 900 });
    synth.play(won ? "cheer" : "trombone");
    this.time.delayedCall(3000, async () => {
      big.destroy();
      ui.destroy();
      // Big Derek
      this.doorman?.setVisible(false);
      const derek = this.add.sprite(1000, 470, this.textures.exists("spr_TV_BOUNCER") ? "spr_TV_BOUNCER" : "spr_FOLK1", 0).setScale(3.2).setDepth(800);
      synth.play("door");
      await new Promise<void>((r) => this.tweens.add({ targets: derek, x: 760, duration: 500, onComplete: () => r() }));
      this.cameras.main.shake(200, 0.01);
      const reward = won ? 60 : you.result === "perfect" ? 25 : 5;
      s.coins += reward;
      bump(s, "wonkoffs");
      if (won) bump(s, "wonkoff_wins");
      s.flags.club_banned_until = s.playtimeMs + 240000;
      this.busy = false;
      await this.talk([
        say("BIG DEREK", "RIGHT. WHAT IS GOING ON IN H-"),
        say("BIG DEREK", "..."),
        say("BIG DEREK", "OUT. ALL OF YOU. OUT. YOU'RE BARRED."),
        say(this.dancerName(), "(from the back) I was gone for four minutes."),
        ...(this.band.length ? [say("SANMIK", "(still playing) Goodnight Wonky Pole! We're here till Thursday!")] : []),
        dir(won ? `You are the undisputed WONK-OFF CHAMPION. The lads carry you out on their shoulders, at arm's length. +${reward} Krezzcoin (side bets).` : `You are thrown out with everyone else. +${reward} Krezzcoin (found on the floor; you don't ask).`),
        dir("You're barred from The Wonky Pole for a few minutes."),
      ]);
      resolve();
      this.busy = true;
      synth.stopMusic();
      G.save();
      this.cameras.main.fadeOut(300);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => switchTo(this, "Hub", { at: "PUB" }));
    });
  }
}
