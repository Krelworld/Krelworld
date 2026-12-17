import { synth } from "../audio/Synth";

/**
 * First person's own sounds: what a body makes coming apart, and the sword. The gore sounds are recordings the game
 * already has; the sword's, the door's and the rest are fetched the first time first person asks for a sound, and never otherwise.
 */
const FILES: Record<string, string> = {
  fp_slash_1: "audio/sfx/fp/slash_1.mp3",
  fp_slash_2: "audio/sfx/fp/slash_2.mp3",
  fp_slice_1: "audio/sfx/fp/slice_1.mp3",
  fp_slice_2: "audio/sfx/fp/slice_2.mp3",
  fp_draw: "audio/sfx/fp/draw.mp3",
  fp_clang: "audio/sfx/fp/clang.mp3",
  fp_cleave: "audio/sfx/fp/cleave.mp3",
  fp_door: "audio/sfx/fp/door.mp3",
  fp_grunt_1: "audio/sfx/fp/grunt_1.mp3",
  fp_grunt_2: "audio/sfx/fp/grunt_2.mp3",
  fp_grunt_3: "audio/sfx/fp/grunt_3.mp3",
  fp_reload: "audio/sfx/fp/reload.mp3",
  fp_rankup: "audio/sfx/fp/rankup.mp3",
  fp_stop: "audio/sfx/fp/stop.mp3",
};

/** Fetch the sword's sounds now, so the first swing isn't silent. */
export function fpSoundsWarm() {
  synth.lazy(FILES);
}

const last: Record<string, number> = {};

/**
 * Play one. `gap` (ms): the least time between two of the same, so a room coming apart at once isn't a wall of noise.
 * A sound that hasn't arrived yet is simply skipped.
 */
export function fpSound(id: string, vol = 1, rate?: number, gap = 0) {
  if (id.startsWith("fp_")) {
    synth.lazy(FILES);
    if (!synth.has(id)) return;
  }
  if (gap > 0) {
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    if (now - (last[id] ?? -1e9) < gap) return;
    last[id] = now;
  }
  synth.play(id, vol, rate);
}
