/**
 * Reaction clips for moments a script describes but no director stages: a stage direction that matches cuts to
 * that person's close-up and plays a PixelLab clip drawn from it (tva_<clip>, see action.ts), so "he clutches
 * his chest" is something you watch, not a caption over a still face. ShowDirector plays them after the
 * director's own handling of the direction.
 */
export interface ActionExtra {
  match: RegExp;
  who: string;
  clip: string;
  fps?: number;
  /** the expression they come back on (default neutral); "gone" leaves the clip's last frame up */
  back?: number | "gone";
  sfx?: string;
}

export const ACTION_EXTRAS: Record<string, ActionExtra[]> = {
  sketch_grocery: [{ match: /being abducted/i, who: "MARY", clip: "mary_panic", back: 2 }],
  sketch_heavy_truth: [
    { match: /begins to drool/i, who: "PROFESSOR BEN BURGIS", clip: "ben_drool" },
    { match: /wipes his brow/i, who: "PROFESSOR BEN BURGIS", clip: "ben_brow" },
    { match: /clutching his chest/i, who: "PROFESSOR BEN BURGIS", clip: "ben_chest" },
  ],
  drama_dickinson: [
    { match: /flabbergasted/i, who: "DONALD TRUMP", clip: "trump_flab", back: 2 },
    { match: /throws his notes/i, who: "DONALD TRUMP", clip: "trump_papers", back: 2 },
  ],
  drama_president_han: [
    { match: /claps for himself/i, who: "PRESIDENT HAN", clip: "han_clap" },
    { match: /earpiece/i, who: "PRESIDENT HAN", clip: "han_earpiece", fps: 6 },
    { match: /woman in the crowd faints/i, who: "JOURNALIST 3", clip: "journalist_faint", back: "gone" },
  ],
  drama_zero_years: [
    { match: /adjusts his tie/i, who: "PRIME MINISTER", clip: "pm_tie" },
    { match: /struts off, waving/i, who: "PRIME MINISTER", clip: "pm_wave", back: "gone" },
  ],
  drama_chomworld: [{ match: /empty sacks/i, who: "MARGE PLUNKETT", clip: "marge_sacks", back: "gone" }],
};
