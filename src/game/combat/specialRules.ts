// The rules of a lad's special that both the phone's SPECIAL button and the controller's keycap in the HUD go by:
// its one-word name, what it costs this lad, how full its Krezz is, whether it would go, how far through its
// recharge it is. Pure functions (unit-tested through mobile/combatLogic, which hands them on). They live here, not
// under mobile/, because a laptop with a controller uses them too and a laptop never fetches the phone's code.

/** The short name of each character's special on SPECIAL (one word: research "a single verb or an icon"). */
export const SPECIAL_WORD: Readonly<Record<string, string>> = Object.freeze({
  banishment_dash: "DASH",
  krez_loan: "LOAN",
  breaking_news: "NEWS",
  terrible_prophecy: "OMEN",
  experimental_wonker: "TURRET",
  vengeful_krunch: "KRUNCH",
  lulon_lurk: "LURK",
  runescape_slam: "SLAM",
  nuclear_option: "NUKE",
});

export function specialWord(sigId: string | undefined, headbutt = false): string {
  if (headbutt) return "HEADBUTT";
  return (sigId && SPECIAL_WORD[sigId]) || "SPECIAL";
}

/** How full SPECIAL's cost fill is (0..1): Krezz over the special's cost (a free special is always full). */
export function specialFill(krezz: number, cost: number): number {
  if (cost <= 0) return 1;
  return Math.max(0, Math.min(1, krezz / cost));
}

/** What the special really costs this lad (the game takes the same discounts off: Player.trySpecial). */
export function specialCost(base: number, who: string, flags: Record<string, unknown>, headbutt = false): number {
  if (headbutt) return 0;
  let c = base;
  if (who === "KREBLIS" && flags.pq_done_pq_kreblis) c -= 10;
  if (who === "MIKEY" && flags.pq_done_pq_mikey) c -= 15;
  return Math.max(0, c);
}

/** SPECIAL is on screen only while it would go: enough Krezz, and no decree against it right now. */
export function specialWanted(krezz: number, cost: number, banned: boolean): boolean {
  return !banned && specialFill(krezz, cost) >= 1;
}

/** How much of the special's recharge is still to go (0..1; 0 when it's ready). `cdUntil` is the Player's specialCd. */
export function specialCooling(now: number, cdUntil: number, cooldown: number): number {
  if (!(cooldown > 0) || !(cdUntil > now)) return 0;
  return Math.min(1, (cdUntil - now) / cooldown);
}
