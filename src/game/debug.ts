import type Phaser from "phaser";
import { G } from "./G";
import { synth } from "./audio/Synth";
import { recordingFor, voice } from "./audio/Voice";
import { switchTo } from "./Flow";
import type { PlayableId } from "../data/types";
import { maxHp } from "./systems/stats";
import { jetStream, startWonk } from "./combat/Wonk";
import { runGroupWonk } from "./combat/GroupWonk";
import { forcedKreltality, kreltality, type Finisher } from "./combat/Kreltality";
import { vsSplash } from "./gfx/VsSplash";
import { krelCinema } from "./combat/KrelCinema";
import { padFocusInfo } from "./systems/padNav";

/**
 * Debug hooks for testing (window.__krel). Not shown anywhere in the UI.
 * Example: __krel.newRun("GRONNY"); __krel.go("Dungeon", { dungeon: "citadel", room: 3 });
 */
export function installDebug(game: Phaser.Game) {
  const api = {
    G,
    synth,
    game,
    /** the voice player, and the recording (index entry) a line would play: for checking voices in tests */
    voice,
    recordingFor,
    active: () => game.scene.getScenes(true).map((s) => s.scene.key),
    /** the controller layer that has the pad right now, and what it has highlighted (pad tests) */
    padFocus: padFocusInfo,
    /** play just the 3D epilogue over whatever scene is running (loads three.js on demand) */
    k3: async () => (await import("./scenes/ending/krelworld3d")).krelworld3d(game.scene.getScenes(true)[0]),
    newRun: (p: PlayableId = "FLENKY", ngPlus = 0) => G.newRun(p, ngPlus),
    go: (key: string, data?: any) => {
      const from = game.scene.getScenes(true)[0];
      if (from) switchTo(from, key, data);
    },
    setChapter: (n: number, flags: Record<string, any> = {}) => {
      const s = G.s;
      s.chapter = n;
      for (let i = 1; i < n; i++) {
        s.flags[`ch${i}_clear`] = true;
        s.flags[`ch${i}_fact`] = true;
        s.flags[`ch${i}_intro`] = true;
      }
      Object.assign(s.flags, { prologue_done: true, ch1_intro: true, met_emergency: true, founding_seen: true, ministerial_quests: true }, flags);
      G.save();
    },
    killAll: () => {
      const d = game.scene.getScene("Dungeon") as any;
      if (!d?.enemies) return 0;
      const n = d.enemies.length;
      for (const e of [...d.enemies]) d.damageEnemy(e, 999999, { label: "", fixed: true });
      return n;
    },
    shieldsDown: () => {
      const d = game.scene.getScene("Dungeon") as any;
      for (const e of d?.enemies ?? []) if (e.isBoss) e.shielded = false;
    },
    /** Start the WONK YOUR THANG mash minigame now (skips filling the meter). */
    wonk: () => {
      const d = game.scene.getScene("Dungeon") as unknown as { player?: Parameters<typeof startWonk>[0]; now: () => number };
      if (d?.player) startWonk(d.player, d.now());
    },
    /** Run the roof GROUP WONK in the current Dungeon scene, everyone in. */
    groupWonk: (lads?: PlayableId[]) => {
      const d = game.scene.getScene("Dungeon");
      if (!d) return;
      const player = G.s.player as PlayableId;
      void runGroupWonk(d, { player, lads: lads ?? (["FLENKY", "KREZMAR", "KREBLIS", "KREZWONK", "SCROMBUS", "KREBON", "CRONGUS", "GRONNY", "MIKEY"] as PlayableId[]).filter((id) => id !== player) });
    },
    /** Fire the krezz beam straight away (skips the mash minigame). */
    jet: () => {
      const d = game.scene.getScene("Dungeon") as unknown as { player?: Parameters<typeof jetStream>[0]; now: () => number };
      if (d?.player) jetStream(d.player, d.now());
    },
    /** Run a KRELTALITY on the current boss (or the nearest enemy). */
    krel: (which?: Finisher) => {
      const d = game.scene.getScene("Dungeon") as any;
      const e = d?.boss ?? d?.enemies?.[0];
      if (!e) return;
      const hd = e.texture?.customData?.hd ?? 1;
      const ps = d.player.spr;
      const phd = ps.texture.customData?.hd ?? 1;
      void kreltality(d, { key: e.texture.key, frame: e.frame.name, x: e.x, y: e.y, scale: e.scaleX / hd, flip: e.flipX, name: "TEST DUMMY", id: e.bossId }, { key: ps.texture.key, frame: 0, scale: ps.scaleX / phd }, which);
    },
    /**
     * A KRELTALITY on any boss's sprite, stood next to you in the current Dungeon room, no asking (for checking a
     * finisher on every boss): __krel.krelOn("brand", "headboot").
     */
    krelOn: (bossId: string, which: Finisher, name?: string) => {
      const d = game.scene.getScene("Dungeon") as any;
      if (!d?.player) return;
      const key = ["bossanim_", "boss_", "p_"].map((p) => p + bossId).find((k) => d.textures.exists(k)) ?? "boss_brand";
      const fr = d.textures.get(key).get(0);
      const ps = d.player.spr;
      // the middle of the room, so the camera can centre on it
      const room = d.room ?? d.roomDef;
      if (room?.w && room?.h) ps.setPosition(room.w / 2 - 120, room.h / 2 + 20);
      const phd = ps.texture.customData?.hd ?? 1;
      // (the show draws its own you: hide the real one meanwhile, as the Dungeon does)
      ps.setVisible(false);
      return forcedKreltality(d, { key, frame: 0, x: ps.x + 170, y: ps.y - 20, scale: 230 / fr.height, flip: true, name: name ?? bossId.toUpperCase(), id: bossId }, { key: ps.texture.key, frame: 0, scale: ps.scaleX / phd }, which).finally(() => {
        if (ps.active) ps.setVisible(true);
      });
    },
    /** Show a boss's VS card over the running scene (for checking the cards). */
    vs: (bossId: string) => {
      const sc = game.scene.getScenes(true)[0];
      return sc ? vsSplash(sc, { bossId }) : undefined;
    },
    /** Play a Kreltality close-up over the running scene. */
    krelCine: (which: string, title = "TEST!", id?: string) => {
      const sc = game.scene.getScenes(true)[0];
      return sc ? krelCinema(sc, { which, title, victim: id ? id.toUpperCase() : "TEST DUMMY", id }) : undefined;
    },
    god: () => {
      G.s.hp = maxHp(G.s) * 100;
    },
    fullWonk: () => {
      const d = game.scene.getScene("Dungeon") as any;
      if (d?.player) d.player.wonk = 100;
    },
    state: () => G.s,
    beatup: (victim?: string) => (game.scene.getScene("Hub") as any)?.beatup?.start(victim),
    scene: (k: string) => game.scene.getScene(k),
    tp: (x: number, y: number) => {
      const h = game.scene.getScene("Hub") as any;
      h?.av?.setPosition(x, y);
      const d = game.scene.getScene("Dungeon") as any;
      if (d?.player && game.scene.isActive("Dungeon")) d.player.spr.setPosition(x, y);
    },
  };
  (window as any).__krel = api;
}
