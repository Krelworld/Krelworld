import { applyLoadout } from "./systems/carry";
import type { BanterLevel, GameState, MetaState, PlayableId, ReactionChoice } from "../data/types";
import { SaveManager, newGameState, unlockArchive, markWatched } from "./systems/state";
import { activeMods } from "../data/historicalRevisions";
import { maxHp } from "./systems/stats";
import { synth } from "./audio/Synth";
import { DRONGUS_SEQUENCES } from "../content/dialogue/drongusMessages";
import { evalCond } from "./systems/conditions";
import { applyReaction } from "./systems/reactions";
import { ARCHIVE_BY_ID } from "../content/archive/historicalScenes";
import { settleOldTrails } from "./systems/trails";
import type { SlotId } from "./systems/saveSlots";
import { cloneState, practiceEarnings, settlePractice, type PitMode, type PracticeEarnings } from "./systems/pit";

/** A practice run in THE KRUNCH PIT (gauntlet, rematch or test range): see systems/pit.ts. */
export interface PitRun {
  mode: PitMode;
  /** The run as it was going in: what comes back out (plus earnings) when it's over. */
  snap: GameState;
  /** Rematches: which one, and how hot. */
  rematch?: string;
  heat: number;
  /** The rematch's first and last rooms. */
  from: number;
  to: number;
  /** Gauntlet: the wave you're on (0 before the first) and the last one cleared. */
  wave: number;
  cleared: number;
  /** Test range: the level the spawn-a-wave bell rings up. */
  rangeLevel: number;
  /** When the run started (Date.now()). */
  startedAt: number;
}

/** How a practice run ended, for the results card back in the Pit. */
export interface PitResult {
  mode: PitMode;
  outcome: "win" | "death" | "quit";
  earned: PracticeEarnings;
  /** Gauntlet: waves cleared, and whether that's a new best. Rematch: which one and how hot. */
  waves?: number;
  newBest?: boolean;
  rematch?: string;
  heat?: number;
  /** What did you in (a death card line). */
  cause?: string;
}

type Listener = (ev: string, data?: any) => void;

/** The one shared game context. Scenes read and write the current run through this. */
class GameContext {
  saves = new SaveManager();
  meta: MetaState = this.saves.loadMeta();
  private _state: GameState | null = null;
  private listeners: Listener[] = [];
  /** Non-persistent runtime info. */
  rt = {
    dungeonId: "",
    room: 0,
    lastToastAt: 0,
    timerEnd: 0,
    /** Fart meter 0-100 (carried between rooms of one dungeon). */
    fart: 0,
    /** Wonk meter 0-100 (carried between rooms). */
    wonk: 0,
    /** Town time (ms) until the next chance of a posse beat-up. */
    beatupIn: undefined as number | undefined,
    /** Real time (ms) of Drongus's next old Facebook status, and the shuffled deck. */
    nextStatusAt: 0,
    statusDeck: [] as number[],
    /** The player swapped to the Fart Blaster on purpose (cleared on the next room). */
    fartByChoice: false,
    /** The bottled fairy has been used on this dungeon visit (she's back next time you walk in). */
    fairyUsed: false,
    /** How many guns were topped up walking into this dungeon (for the toast). */
    restocked: 0,
    /** Krelcalibur is in your hand (see systems/sword.ts), not a gun. */
    sword: false,
    /** A practice run in THE KRUNCH PIT is on (null: the story). */
    pit: null as PitRun | null,
    /**
     * The Pit was walked into from the title screen (TitleScene), not from town: leaving it goes back to the title.
     * `ended`: the run it was loaded from has finished the game, and stays finished however it's saved meanwhile.
     */
    pitFromTitle: null as { ended: boolean } | null,
  };

  constructor() {
    synth.setVolumes(this.meta.settings);
  }

  get s(): GameState {
    if (!this._state) this._state = newGameState("FLENKY");
    return this._state;
  }

  hasRun(): boolean {
    return !!this._state;
  }

  newRun(player: PlayableId, ngPlus = 0, difficulty?: number, banter?: BanterLevel) {
    this.rt.pit = null;
    this.rt.pitFromTitle = null;
    this._state = newGameState(player, ngPlus, this.meta, difficulty, banter);
    // (a fresh game plays the explore-before-the-dungeon trails: see settleOldTrails)
    this._state.flags.trails_v1 = true;
    // finished the game before: start with the kit you finished it with
    applyLoadout(this._state, this.meta.carry);
    this._state.hp = maxHp(this._state);
    this.rt.wonk = 0;
    this.rt.fart = 0;
    this.save();
  }

  /**
   * Where the player is and what they're doing, for the LOAD list (set up in saveWhere.ts, which can see the scenes).
   * Undefined fields keep whatever the run last had (e.g. a save made during a cutscene).
   */
  describe: (() => { where?: string; objective?: string }) | null = null;

  /** Load a slot as the current run (CONTINUE / LOAD GAME). A manual slot becomes the AUTO run from here on. */
  loadRun(slot: SlotId = "auto"): boolean {
    const st = this.saves.load(slot);
    if (!st) return false;
    // from now on autosaves carry this run, and CONTINUE comes back to it
    if (slot !== "auto") this.saves.save(st, "auto");
    this.rt.pit = null;
    this.rt.pitFromTitle = null;
    this._state = st;
    settleOldTrails(st);
    if (this._state.hp > maxHp(this._state)) this._state.hp = maxHp(this._state);
    return true;
  }

  /**
   * Autosave (the AUTO slot). Called all over the game. During a practice run in the Pit it writes the run as it
   * would come back out (settlePractice), never the live one: a save mid-gauntlet can't carry a story change.
   */
  save() {
    if (this._state) {
      const st = this.rt.pit ? settlePractice(this.rt.pit.snap, this._state, this.rt.pit.mode) : this._state;
      this.stamp(st);
      // (a finished run visiting the Pit from the title is still a finished run on disk)
      const was = st.phase;
      if (this.rt.pitFromTitle?.ended) st.phase = "ended";
      this.saves.save(st);
      st.phase = was;
    }
    this.saves.saveMeta(this.meta);
  }

  /** Start a practice run in the Pit: snapshot the run as it is. */
  pitBegin(run: Omit<PitRun, "snap" | "startedAt" | "wave" | "cleared" | "rangeLevel"> & Partial<Pick<PitRun, "rangeLevel">>) {
    const s = this.s;
    s.phase = "hub";
    this.rt.pit = { wave: 0, cleared: 0, rangeLevel: 1, ...run, snap: cloneState(s), startedAt: Date.now() };
    this.rt.timerEnd = 0;
    this.rt.fairyUsed = false;
    this.emit("timer", null);
  }

  /** End the practice run: the run goes back to how it was, plus what you earned. Returns what it earned. */
  pitEnd(): PracticeEarnings {
    const run = this.rt.pit;
    if (!run || !this._state) return { coins: 0, krokens: 0 };
    const settled = settlePractice(run.snap, this._state, run.mode);
    settled.hp = maxHp(settled);
    const earned = practiceEarnings(run.snap, settled);
    this.rt.pit = null;
    this.rt.timerEnd = 0;
    this.rt.fairyUsed = false;
    this._state = settled;
    this.emit("timer", null);
    this.save();
    return earned;
  }

  /** SAVE GAME from the pause menu: the run goes into a manual slot (and AUTO, as ever). */
  saveToSlot(slot: 1 | 2 | 3) {
    if (!this._state) return;
    this.save();
    this.saves.save(this.rt.pit ? settlePractice(this.rt.pit.snap, this._state, this.rt.pit.mode) : this._state, slot);
  }

  private stamp(s: GameState) {
    try {
      const d = this.describe?.();
      if (d?.where) s.where = d.where;
      if (d?.objective !== undefined) s.objective = d.objective || undefined;
    } catch {
      /* never let a label break a save */
    }
  }

  saveMeta() {
    this.saves.saveMeta(this.meta);
    synth.setVolumes(this.meta.settings);
  }

  mods() {
    return activeMods(this.s);
  }

  unlockArchive(id: string) {
    // (practice in the Pit never unlocks anything)
    if (this.rt.pit) return false;
    const fresh = unlockArchive(this.s, this.meta, id);
    if (fresh) this.emit("toast", { title: "HISTORICAL ARCHIVE UPDATED", text: ARCHIVE_BY_ID[id]?.title ?? id });
    return fresh;
  }

  watched(id: string) {
    markWatched(this.s, this.meta, id);
  }

  react(context: string, choice: ReactionChoice) {
    const eff = applyReaction(this.s, context, choice);
    synth.play("pop");
    this.emit("toast", { title: "REACTION", text: eff.toast });
    this.drongus(`react_${choice}`);
    return eff;
  }

  /** Fire Drongus message sequences for a trigger (Messenger toasts, spaced out). */
  drongus(trigger: string) {
    // (nothing from Drongus during practice in the Pit: his messages are story)
    if (!this._state || this.rt.pit) return;
    const s = this._state;
    // ambient chatter (walking round town, the pub, the telly, standing still) is rationed: Drongus pipes up every few
    // minutes at most, like a witch's rhyme. Story moments (bosses, dungeons, Krazy Facts) always come through.
    const ambient = ["hub", "idle", "tv", "pub", "archive"].includes(trigger);
    if (ambient && !G_canDrongus()) return;
    for (const seq of DRONGUS_SEQUENCES) {
      if (seq.trigger !== trigger) continue;
      if (!seq.repeat && s.flags[`dseq_${seq.id}`]) continue;
      if (!evalCond(seq.cond, s)) continue;
      s.flags[`dseq_${seq.id}`] = true;
      if (ambient) G_drongusSpoke();
      seq.messages.forEach((m, i) => {
        window.setTimeout(() => this.emit("ping", { from: "DRONGUS", text: m }), 900 + i * 1700);
      });
      // no old Facebook status on top of a burst of messages: the next one waits 10s after the last message lands
      const last = Date.now() + 900 + (seq.messages.length - 1) * 1700;
      this.rt.nextStatusAt = Math.max(this.rt.nextStatusAt || 0, last + 10000);
      break;
    }
  }

  on(fn: Listener) {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  emit(ev: string, data?: any) {
    for (const l of [...this.listeners]) l(ev, data);
  }
}

export const G = new GameContext();

/** When Drongus last chimed in unprompted (a status, or an ambient Messenger burst), shared by both. */
let lastDrongusAt = -Infinity;
let drongusGap = 150000;
/** Has it been long enough (2.5–4 minutes) since Drongus last chimed in? */
export function G_canDrongus() {
  return Date.now() - lastDrongusAt > drongusGap;
}
export function G_drongusSpoke() {
  lastDrongusAt = Date.now();
  drongusGap = 150000 + Math.random() * 90000;
}
