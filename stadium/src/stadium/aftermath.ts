// After the match (WP8; bible, section 12): what the evening is made of.
//
//  - `watchDay` keeps a tally of the day's newsworthy events (in `flags`, so it is saved with the state).
//  - `digest` turns the finished day into facts, the most newsworthy first.
//  - `bulletin` picks the Krunch News lines for those facts. Every line is authored and pre-recorded
//    (`LINES`; `tools/evening.py` records them): England's result is the story, and whatever else happened is an
//    afterthought "being treated as routine".
//  - `homeOutcome` and `applyHome` are the flags of the home interlude and what they carry to the next match.
//
// Nothing here draws or plays anything: the film is `view/evening.ts`.
import { appearance } from "../core/identity";
import type { World } from "../core/world";
import type { Campaign } from "./campaign";
import { VENUE } from "./layout";

// ---------- The cast ----------
/** pen: Penelope Gristle, in the studio. clive: Clive Bladder, Krunch Sport, at the ground. g: Grozz. w: Shezleigh.
 *  jr, scr: the kids. cop: the officer. radio: his radio. */
export type Who = "pen" | "clive" | "g" | "w" | "jr" | "scr" | "cop" | "radio";
export interface Line { who: Who; text: string; /** How to say it (a direction for the recording, never shown). */ dir?: string }

// ---------- The day's tally ----------
const TALLY: Record<string, (e: Record<string, unknown>) => string | null> = {
  killed: (e) => (e.fall ? null : e.referee ? "tl_refKilled" : e.footballer ? "tl_playerKilled" : e.stamp ? "tl_stamped" : e.shot ? "tl_sniped" : null),
  flayed: () => "tl_flayed",
  mauled: () => "tl_mauled",
  streak: () => "tl_streak",
  twelfth_man: () => "tl_twelfth",
  two_refs: () => "tl_twoRefs",
  noref: (e) => (e.on ? "tl_noRef" : null),
  special_served: (e) => (e.team === 1 ? "tl_drinksOpp" : "tl_drinksEng"),
  fb_ball_exploded: () => "tl_ballExploding",
  ball_fired: (e) => (e.kind === "magnetic" ? "tl_ballMagnetic" : e.kind === "decoy" ? "tl_ballDecoy" : e.kind === "chocolate" ? "tl_ballChocolate" : null),
  detained: () => "tl_detained",
  script_stoned: () => "tl_stoned",
};
/** Count the day's newsworthy events as they happen. Called once when the day is made. */
export function watchDay(w: World): void {
  w.bus.on((e) => {
    const f = TALLY[e.type]?.(e), st = w.state.stadium;
    if (f && st) st.flags[f] = (st.flags[f] ?? 0) + 1;
  });
}

// ---------- What happened ----------
export type Round = "qf" | "sf" | "final";
export interface Digest {
  round: Round; win: boolean; pens: boolean; forfeit: boolean;
  /** Things that happened, as keys of `FACTS`, the most newsworthy first. */
  facts: string[];
  /** How the police would describe him at the end of the day. */
  look: "plain" | "dress" | "face" | "lion" | "naked";
}

export function digest(w: World): Digest {
  const s = w.state, st = s.stadium!, m = s.match!, f = st.flags, pc = s.actors[st.pc];
  const n = (k: string) => f[k] ?? 0;
  const facts: string[] = [];
  const add = (on: unknown, key: string) => { if (on) facts.push(key); };
  const deaths = n("killings") + n("tl_stamped") + n("tl_sniped");
  // Most newsworthy first; the bulletin reads the top few.
  // A side that ran out of men in the match (football/match.ts headcount; a side that never took the field is the
  // forfeit headline instead). Where they went is what the commentators said at the time.
  const gone = (t: 0 | 1, who: string): boolean => {
    const team = m.teams[t], lvl = team.shortSaid ?? 0;
    if (lvl >= 3) facts.push(`${who}_wiped_${team.shortWhere === "pitch" ? "pitch" : "gone"}`);
    else if (lvl === 2) facts.push(`${who}_few`);
    return lvl >= 3 && team.shortWhere === "pitch";
  };
  const oppDead = gone(1, "opp"), engDead = gone(0, "eng");
  // (The bent referee's "under suspicion" red, and the crowd's verdict: script.ts. Owner, 5 Dec.)
  add(n("tl_stoned"), "stoned");
  add(n("tl_refKilled"), "ref_killed");
  // (Eleven of them dead on the pitch has been said: "a footballer was killed" after it is the same news, smaller.)
  add(n("tl_playerKilled") && !oppDead && !engDead, "player_killed");
  add(deaths >= 2, "killed_many");
  add(deaths === 1 && !n("tl_refKilled") && !n("tl_playerKilled"), "killed_one");
  add(n("tl_flayed") || n("trophies"), "face");
  add(n("riotGlass") && n("riotLion"), "riot");
  add(n("riotGlass") && !n("riotLion"), "glass");
  add(n("riotMilk"), "milk");
  add(n("tl_ballExploding"), "ball_exploding");
  add(n("breachAt"), "breach");
  add(n("tl_mauled") || n("maulings"), "mauled");
  add(n("tl_ballChocolate"), "ball_chocolate");
  add(n("tl_ballMagnetic"), "ball_magnetic");
  add(n("tl_ballDecoy"), "ball_decoy");
  add(n("tl_noRef"), "no_ref");
  add(n("tl_twoRefs") || n("twoRefs"), "two_refs");
  // Grozz the referee (refmode.ts): the whistle long before time; the man he sent off and then killed.
  add(n("earlyFullTime"), "early_ft");
  add(n("refKilledPlayer"), "ref_killer");
  add(n("impostorRulings") && !n("earlyFullTime") && !n("refKilledPlayer"), "impostor");
  add(n("pcGoals") || n("tl_twelfth"), "twelfth");
  add(Object.values(s.actors).some((a) => a.fb?.goneReason === "toilet") || n("tl_drinksOpp"), "drinks");
  add(Object.values(s.actors).some((a) => a.fb?.goneReason === "arrested"), "player_arrested");
  add(n("busCrash"), "bus");
  add(n("tl_streak") || n("streaks"), "streak");
  add(n("refHit"), "ref_hit");
  add(n("dogBites") && !n("tl_mauled") && !n("maulings"), "dog");
  add(n("alarms"), "alarm");
  add(n("pitchInvasions") && !n("tl_streak") && !n("streaks"), "invasion");
  add(n("flares"), "flares");
  add(n("ejections") || n("tl_detained") || n("detentions"), "ejected");
  add((f.betWinnings ?? 0) >= 100, "bet");
  let look: Digest["look"] = "plain";
  if (pc) {
    const ap = appearance(s, pc);
    look = pc.naked ? "naked" : ap.role === "mascot" ? "lion" : pc.worn?.face ? "face" : pc.worn?.outer && s.items[pc.worn.outer]?.def === "dress" ? "dress" : "plain";
  }
  const round = (VENUE.id === "sf" ? "sf" : VENUE.id === "final" ? "final" : "qf") as Round;
  return { round, win: m.winner === 0, pens: !!m.shootout, forfeit: !!f.forfeit, facts, look };
}

// ---------- The lines ----------
const N = "crisp, formal British TV newsreader, completely deadpan";
const C = "over-excited British sports reporter shouting over a crowd, breathless, sincere";
const G = "gravelly, slurring, thick-headed, thick Cockney";
const W = "shrieking, thick East End cockney";
const KID = "whiny spoilt little child";

/** Every recorded line of the evening, by key. The recording is `audio/ev_<key>.mp3`. */
export const LINES: Record<string, Line> = {
  // --- Krunch News: the result ---
  head_win_qf: { who: "pen", dir: N, text: "Good evening. England are through to the semi-finals of the World Cup, after beating Portugal." },
  head_win_sf: { who: "pen", dir: N, text: "Good evening. England are in the World Cup final, after beating Brazil." },
  head_win_final: { who: "pen", dir: N, text: "Good evening. England have won the World Cup. I have been asked to say that twice. England have won the World Cup." },
  head_win_forfeit: { who: "pen", dir: N, text: "Good evening. England are through, after their opponents were unable to produce a football team." },
  head_lose: { who: "pen", dir: N + ", grave, as if announcing a death", text: "Good evening. England are out of the World Cup." },
  head_lose_forfeit: { who: "pen", dir: N + ", grave", text: "Good evening. England are out of the World Cup, having been unable to produce a football team." },
  pens_win: { who: "pen", dir: N, text: "It went to penalties. England won them. Nobody at this desk can explain how." },
  pens_lose: { who: "pen", dir: N + ", weary", text: "It went to penalties. Of course it did." },
  mourn: { who: "pen", dir: N + ", grave", text: "The nation is in mourning. Flags are at half mast. Several have been set on fire." },
  // --- Clive, at the ground ---
  clive_win_a: { who: "clive", dir: C, text: "Penelope, the scenes here are scenes! Grown men are crying! One of them is me!" },
  clive_win_b: { who: "clive", dir: C, text: "Penelope, I have seen things tonight I will be describing to a doctor! What a result!" },
  clive_win_c: { who: "clive", dir: C, text: "Penelope, they said it couldn't be done! I said it! I said it on this programme!" },
  clive_lose_a: { who: "clive", dir: "British sports reporter, hollow, close to tears", text: "Penelope, I have reported from wars. This is worse. There is a man here sat in a bin." },
  clive_lose_b: { who: "clive", dir: "British sports reporter, hollow, close to tears", text: "Penelope, nobody is speaking. A child asked me why. I had nothing for him." },
  // --- The afterthoughts ---
  other: { who: "pen", dir: N + ", brisk, moving on", text: "In other news from the ground." },
  other_lose: { who: "pen", dir: N + ", brisk", text: "The defeat has overshadowed a number of other matters." },
  f_opp_wiped_pitch: { who: "pen", dir: N, text: "England's opponents were all killed on the pitch during the match. The result stands. England have been praised for keeping their concentration." },
  f_opp_wiped_gone: { who: "pen", dir: N, text: "England played much of the match against nobody, after the opposing team stopped being there. Their federation has asked for them back." },
  f_opp_few: { who: "pen", dir: N, text: "England's opponents finished the match with fewer than seven players. Their manager has blamed a lack of depth in the squad." },
  f_eng_wiped_pitch: { who: "pen", dir: N, text: "The England team died on the pitch during the match. The Football Association says the players gave everything." },
  f_eng_wiped_gone: { who: "pen", dir: N, text: "England finished the match without any players. The Football Association has described it as a selection issue." },
  f_eng_few: { who: "pen", dir: N, text: "England finished the match with fewer than seven players. The manager says the ones who stayed showed real character." },
  f_stoned: { who: "pen", dir: N, text: "A player sent off under suspicion was stoned to death by the crowd. Police have since confirmed there was never any evidence. Lessons will be learned." },
  f_ref_killed: { who: "pen", dir: N, text: "The referee died during the match. He is expected to miss the next round." },
  f_player_killed: { who: "pen", dir: N, text: "A footballer was killed during the match. His manager says he will learn from it." },
  f_killed_many: { who: "pen", dir: N, text: "Several people were killed at the ground. The match was not stopped." },
  f_killed_one: { who: "pen", dir: N, text: "One person was killed at the ground. The club has offered the family a scarf." },
  f_face: { who: "pen", dir: N, text: "A man was seen wearing another man's face. Stewards checked his ticket, which was valid." },
  f_riot: { who: "pen", dir: N, text: "During the celebrations a supporter was glassed, and the England mascot was kicked by around sixty people. Police describe the mood as good-natured." },
  f_glass: { who: "pen", dir: N, text: "During the celebrations a supporter received a pint glass to the face. Police say it was thrown in a spirit of joy." },
  f_milk: { who: "pen", dir: N, text: "During the celebrations two supporters sprayed the crowd with breast milk, on request. Trading standards say it should have been pasteurised." },
  f_ball_exploding: { who: "pen", dir: N, text: "The match ball exploded. The manufacturer says this is within tolerance." },
  f_breach: { who: "pen", dir: N, text: "A coach was driven through the stadium wall. Engineers say the ground is fine, apart from the hole." },
  f_mauled: { who: "pen", dir: N, text: "A dog mauled a number of people. Its owner describes it as a therapy dog, and the people as stressful." },
  f_ball_chocolate: { who: "pen", dir: N, text: "Play was held up while one side ate a football. Nutritionists are furious." },
  f_ball_magnetic: { who: "pen", dir: N, text: "One of the goals was found to contain a magnet. It has been given a formal warning." },
  f_ball_decoy: { who: "pen", dir: N, text: "For a time there were two footballs. A goal scored with the wrong one has been described as a learning opportunity." },
  f_no_ref: { who: "pen", dir: N, text: "For part of the match there was no referee. Viewers have written in to say it was the best part." },
  f_two_refs: { who: "pen", dir: N, text: "For a time there were two referees. Each sent the other off." },
  f_early_ft: { who: "pen", dir: N, text: "The match was ended early by a referee nobody appointed. He is understood to have had somewhere to be. The result stands." },
  f_ref_killer: { who: "pen", dir: N, text: "A referee nobody appointed sent a player off and then beat him to death. The governing body has upheld the red card." },
  f_impostor: { who: "pen", dir: N, text: "Some decisions were made by a referee nobody appointed. They stand." },
  f_twelfth: { who: "pen", dir: N, text: "A goal was scored by a player neither squad recognises. He was heavy-set, and it counted." },
  f_drinks: { who: "pen", dir: N, text: "Several players left the pitch for the lavatory and did not come back. Their drinks are being tested. So are they." },
  f_player_arrested: { who: "pen", dir: N, text: "A footballer was arrested during the match. He says he has never seen it before in his life." },
  f_bus: { who: "pen", dir: N, text: "A team bus crashed on its way to the ground. Police say the brakes were interfered with by someone who knew roughly what brakes are." },
  f_streak: { who: "pen", dir: N, text: "A naked man ran onto the pitch. Witnesses describe him as large, and the incident as small." },
  // (Read straight after it, over the footage, with a straight face. Owner, 4 Dec: "everyone noting how small".)
  f_streak_size: { who: "pen", dir: N + ", not a flicker", text: "Police have issued a description of his penis. It reads, in full: small. The public are advised not to approach it. They are unlikely to find it." },
  and_finally: { who: "pen", dir: N + ", brisk", text: "And finally." },
  f_ref_hit: { who: "pen", dir: N, text: "The referee was struck by a pie. He has described it as lukewarm." },
  f_dog: { who: "pen", dir: N, text: "A dog called Ronson bit several people. His owner says he has never done it before, apart from the other times." },
  f_alarm: { who: "pen", dir: N, text: "The fire alarm sounded more than once. There was no fire. There was, the club says, a pattern." },
  f_invasion: { who: "pen", dir: N, text: "A spectator ran onto the pitch. He is described as large, and not quick." },
  f_flares: { who: "pen", dir: N, text: "Smoke flares were let off in the stands. The shop that sold them says they are for boats." },
  f_ejected: { who: "pen", dir: N, text: "A supporter was removed from the ground more than once. Each time, it was the same man." },
  f_bet: { who: "pen", dir: N, text: "One customer won a great deal of money on the match. Bookmakers have called it a coincidence, through their teeth." },
  f_none: { who: "pen", dir: N, text: "There were no incidents at the ground. Police are treating that as suspicious." },
  // --- Clive brushes it off ---
  brush_a: { who: "clive", dir: C + ", cheerful", text: "Passion, Penelope! You can't coach that!" },
  brush_b: { who: "clive", dir: C + ", cheerful", text: "It's what the game is all about!" },
  brush_c: { who: "clive", dir: C + ", cheerful", text: "And he'd be the first to say so, Penelope! Anyway! England!" },
  brush_d: { who: "clive", dir: C + ", cheerful", text: "We've all done it! What a night!" },
  brush_lose_a: { who: "clive", dir: "British sports reporter, hollow, numb", text: "It doesn't matter now, Penelope. Nothing does." },
  brush_lose_b: { who: "clive", dir: "British sports reporter, hollow, numb", text: "I'd swap all of it for a goal." },
  // --- Good night; and the description (heard on the coach, from his phone) ---
  seek_plain: { who: "pen", dir: N, text: "Police would like to speak to a fat, bald England fan. They have asked callers to be more specific than that." },
  seek_dress: { who: "pen", dir: N, text: "Police would like to speak to a fat, bald England fan in a dress. They have asked callers to be more specific than that." },
  seek_face: { who: "pen", dir: N, text: "Police would like to speak to a fat, bald England fan, last seen in somebody else's face. They have asked callers to be more specific than that." },
  seek_lion: { who: "pen", dir: N, text: "Police would like to speak to a fat, bald England fan dressed as a lion. They have asked callers to be more specific than that." },
  seek_naked: { who: "pen", dir: N, text: "Police would like to speak to a fat, bald England fan, last seen wearing nothing. They have asked callers to be more specific than that." },
  blame: { who: "pen", dir: N + ", grave", text: "The nation is asking who is to blame. Early suggestions include the referee, the grass, and a fat, bald England fan." },
  bye_win: { who: "pen", dir: N + ", warm for the first time", text: "England are through. Good night." },
  bye_final: { who: "pen", dir: N + ", warm for the first time", text: "England are world champions. Good night." },
  bye_lose: { who: "pen", dir: N + ", flat", text: "That is all. There is no good news. Good night." },

  // --- The coach ---
  co_smirk: { who: "g", dir: G + ", smug, chuckling", text: "Fat. Bald. Heh. Could be fuckin' anyone." },
  co_nails: { who: "w", dir: W + ", furious, down a phone", text: "Grozz! Where's me fucking nails money?! I've got Chantelle booked for Thursday!" },
  co_spent: { who: "g", dir: G + ", bellowing down a phone", text: "Spent it! On England! Which is more than you've ever done for this country, you grasping fucking moose!" },
  co_door: { who: "w", dir: W + ", furious, then distracted", text: "You fat, useless... 'Ang on. There's someone at the door." },
  co_bill: { who: "w", dir: W + ", panicking, shouting from across a room", text: "It's the Old Bill, Grozz! What've you fucking done?!" },
  co_comein: { who: "w", dir: "thick East End cockney, suddenly sweet, flirtatious, purring", text: "Ooh. 'Ello, officer. You'd better come in." },
  co_framed: { who: "g", dir: G + ", quiet, wounded, baffled", text: "...Someone must've framed me." },
  // (Either coach, if he streaked: she has seen the news.)
  sz_streak: { who: "w", dir: W + ", furious, down a phone", text: "And you had it OUT, Grozz! On the pitch! On the telly! That newsreader said small. She's a professional! Fifteen years I've been saying it, and nobody put me on the news!" },
  // --- The coach, after a defeat ---
  cl_slander: { who: "g", dir: G + ", sullen, muttering", text: "Fat and bald. That's slander, that. I'm big-boned." },
  cl_telly: { who: "w", dir: W + ", furious, down a phone", text: "You're on the telly! They're saying it's YOUR fault! Me mum's seen it, Grozz!" },
  cl_fifa: { who: "g", dir: G + ", furious, bellowing down a phone", text: "It's FIFA! They rigged it! Again! Put the fucking kettle on!" },
  cl_ready: { who: "g", dir: G + ", low, brooding, deadly serious", text: "Four years. Four fucking years. And I'll be ready." },

  // --- Home: the front room ---
  h_noises: { who: "jr", dir: KID + ", worried", text: "Dad. There's noises upstairs." },
  h_mum: { who: "scr", dir: KID + ", worried", text: "Mum won't answer. Is she being killed?" },
  h_listen: { who: "g", dir: G + ", irritated", text: "Shut up. Daddy's listening." },
  h_ipad: { who: "jr", dir: KID + ", whining", text: "Can we have a new iPad?" },
  h_ipadno: { who: "g", dir: G + ", flat", text: "No. England won. That's your present." },
  h_gun: { who: "g", dir: G + ", fond, tender", text: "'Ello, beautiful." },
  // --- Home: the bedroom ---
  b_radio: { who: "radio", dir: "bored British police dispatcher over a crackly radio", text: "Four-seven, are you still taking that statement in Basildon? Over." },
  b_better: { who: "w", dir: "thick East End cockney, breathless, delighted, muffled", text: "Ooh, officer! You're so much better at this than my 'usband!" },
  b_trained: { who: "cop", dir: "pompous British policeman, breathless, proud", text: "Madam, I am a trained professional." },
  // (He is in the room now. She has seen him and carries on: with the officer, and with Grozz. Owner, 4 Dec.)
  b_seen: { who: "w", dir: "thick East End cockney, breathless, jolted as she talks, casual, not bothered in the least", text: "Oh. 'Ello, Grozz. You're 'ome early. Did we win? ...Don't stop, officer. 'E won't do nothing. 'E never does." },
  b_evening: { who: "cop", dir: "pompous British policeman, mortified, out of breath, trying to sound official, a grunt between the words", text: "Evening, sir. Bear with me, sir. I shall be... with you... directly." },
  b_ongoing: { who: "cop", dir: "pompous British policeman answering his radio, out of breath, strained, official", text: "Four-seven. Statement... ongoing. Over." },
  b_bins: { who: "w", dir: "thick East End cockney, breathless, jolted as she talks, nagging, matter-of-fact", text: "While you're stood there gawping, Grozz: them bins want putting out. ...Left a bit, officer." },
  b_watch: { who: "g", dir: G + ", low, intrigued, pleased", text: "Hmm. Things just got interesting." },
  b_grozz: { who: "w", dir: W + ", screaming in shock", text: "GROZZ!" },
  b_cop_panic: { who: "cop", dir: "pompous British policeman, pure panic, screaming", text: "Oh, Christ! Control! Officer needs a window!" },
  b_notlook: { who: "w", dir: W + ", pleading, gabbling", text: "It's not what it looks like!" },
  b_warm: { who: "g", dir: G + ", leering, approving", text: "Finally warming up, are ya? Fifteen years I've waited for that." },
  b_what: { who: "w", dir: "thick East End cockney, appalled, quiet", text: "...You what?" },
  b_along: { who: "g", dir: G + ", cheerful", text: "Reckon we've worked out how to get along. Same time Thursday?" },
  b_oi: { who: "g", dir: G + ", bellowing at the top of his voice", text: "OI!" },
  b_statement: { who: "cop", dir: "pompous British policeman, caught out, trying to sound official", text: "Sir. I can explain. I am taking a statement." },
  b_thorough: { who: "w", dir: W + ", defensive", text: "He's being thorough!" },
  b_out: { who: "g", dir: G + ", cold, quiet, menacing", text: "Out. Now. And leave the helmet." },
  b_yessir: { who: "cop", dir: "pompous British policeman, meek, humiliated", text: "Sir. Yes, sir. Evening." },
  b_sandwich: { who: "g", dir: G + ", flat", text: "Shut it. Make me a sandwich." },
  b_taken: { who: "g", dir: G + ", satisfied, flat", text: "Statement taken." },
  b_lunatic: { who: "w", dir: W + ", hysterical", text: "You've killed a policeman, you fat fucking lunatic!" },
  b_fell: { who: "g", dir: G + ", calm, reasonable", text: "He fell on it. You saw nothing. Clean that up." },
  b_nails: { who: "g", dir: G + ", satisfied, flat", text: "And that's for the nails money." },
  b_cop_jesus: { who: "cop", dir: "pompous British policeman, pure panic, screaming", text: "Jesus Christ! She was helping with enquiries!" },
  b_quiet: { who: "g", dir: G + ", content, sighing", text: "Lovely and quiet." },
  // --- Home: downstairs again (the kids know nothing, and are told less) ---
  k_who: { who: "scr", dir: KID + ", curious", text: "Dad, who was that man?" },
  k_council: { who: "g", dir: G + ", flat, bored", text: "The council. Your mother's been done for benefits. Go to bed." },
  k_fell: { who: "jr", dir: KID + ", curious", text: "Dad, something fell past the window." },
  k_bins: { who: "g", dir: G + ", cheerful", text: "That's the bins. Me and your mother have worked out how to get along. Get me a beer." },
  k_bang: { who: "scr", dir: KID + ", frightened", text: "Dad, was that a bang?" },
  k_telly: { who: "g", dir: G + ", flat, bored", text: "Telly. Your mother's fine. She's cleaning. Go to bed." },
  k_where: { who: "jr", dir: KID + ", frightened", text: "Dad, where's Mum?" },
  k_left: { who: "g", dir: G + ", flat, bored", text: "She's left us. She wanted different kids. Better ones. Off to bed. Daddy drinks beer now." },
  k_copdid: { who: "g", dir: G + ", flat, bored", text: "And if anyone asks, a policeman did it. To himself." },
};

/** One step of a bulletin: a line, and the fact it is about (for the picture's headline strap). */
export interface Beat { key: string; fact?: string }
/** A short strap for each fact, shown under the newsreader while she reads it. */
export const STRAPS: Record<string, string> = {
  opp_wiped_pitch: "Opposing team dead on pitch", opp_wiped_gone: "Opposing team missing", opp_few: "Opponents run out of men",
  eng_wiped_pitch: "England team dead on pitch", eng_wiped_gone: "England team missing", eng_few: "England run out of men",
  stoned: "Suspect stoned by crowd", ref_killed: "Referee dies", player_killed: "Footballer killed", killed_many: "Deaths at the ground", killed_one: "Death at the ground",
  face: "Man in another man's face", riot: "Mascot kicked by sixty", glass: "Supporter glassed", milk: "Crowd sprayed with milk", ball_exploding: "Match ball explodes",
  breach: "Coach through wall", mauled: "Dog mauls several", ball_chocolate: "Team eats football", ball_magnetic: "Magnet found in goal",
  ball_decoy: "Two footballs", no_ref: "No referee", two_refs: "Two referees", impostor: "Unappointed referee", early_ft: "Match ends early", ref_killer: "Referee kills player", twelfth: "Unknown goalscorer",
  drinks: "Players' drinks tested", player_arrested: "Footballer arrested", bus: "Team bus crashes", streak: "Naked man on pitch",
  ref_hit: "Referee struck by pie", dog: "Dog bites several", alarm: "Fire alarm, no fire", invasion: "Spectator on pitch", flares: "Flares in stands",
  ejected: "Same man removed repeatedly", bet: "Bookmakers suspicious", none: "No incidents",
};

/** A choice that depends on the day, not on chance, so the same day always gets the same bulletin. */
const pickBy = <T,>(xs: T[], n: number): T => xs[((n % xs.length) + xs.length) % xs.length];

/** The bulletin, in two parts: what is read in the studio, and what he hears from his phone on the coach. */
export function bulletin(d: Digest, salt = 0): { studio: Beat[]; phone: Beat[] } {
  const studio: Beat[] = [];
  const head = d.win ? (d.forfeit ? "head_win_forfeit" : `head_win_${d.round}`) : d.forfeit ? "head_lose_forfeit" : "head_lose";
  studio.push({ key: head });
  if (d.pens && !d.forfeit) studio.push({ key: d.win ? "pens_win" : "pens_lose" });
  if (!d.win) studio.push({ key: "mourn" });
  studio.push({ key: d.win ? pickBy(["clive_win_a", "clive_win_b", "clive_win_c"], salt) : pickBy(["clive_lose_a", "clive_lose_b"], salt) });
  // The afterthoughts: the two worst things of the day, the first of them brushed off.
  // (A streak is always read, with what the police have to say about it: as one of the two if it is one of the two
  // worst, and otherwise last of all, as the "and finally". Owner, 4 Dec: "noted by ... the news reader afterwards".)
  const facts = d.facts.slice(0, 2), streakLast = d.facts.includes("streak") && !facts.includes("streak");
  studio.push({ key: d.win ? "other" : "other_lose" });
  if (!facts.length) studio.push({ key: "f_none", fact: "none" });
  const brush = d.win ? ["brush_a", "brush_b", "brush_c", "brush_d"] : ["brush_lose_a", "brush_lose_b"];
  facts.forEach((k, i) => {
    studio.push({ key: `f_${k}`, fact: k });
    if (k === "streak") studio.push({ key: "f_streak_size", fact: k });
    // (He answers the first; the second is let go by, so they never fall into a rhythm.)
    if (i === 0) studio.push({ key: pickBy(brush, salt + i) });
  });
  if (streakLast) studio.push({ key: "and_finally" }, { key: "f_streak", fact: "streak" }, { key: "f_streak_size", fact: "streak" });
  studio.push({ key: d.win ? (d.round === "final" ? "bye_final" : "bye_win") : "bye_lose" });
  // What he hears on the coach: himself, described.
  const phone: Beat[] = [{ key: d.win ? `seek_${d.look}` : "blame" }];
  return { studio, phone };
}

// ---------- Home ----------
/** How the bedroom went. `spared`: he shouted and sent the officer out. `watched`: he did nothing, and the officer
 *  left by the window. `shot`: he used the shotgun (on whom is in the other two fields). */
export interface HomeResult {
  how: "watched" | "spared" | "shot";
  /** Is Shezleigh alive? */
  shez: boolean;
  /** Is the officer? */
  officer: boolean;
  /** How many of them he shot. */
  shots: number;
}
export const HOME_DEFAULT: HomeResult = { how: "watched", shez: true, officer: false, shots: 0 };

/** The lines downstairs afterwards, for an outcome. The children are told nothing true. */
export function kidsScene(h: HomeResult): string[] {
  if (!h.shez) return h.shots >= 2 ? ["k_where", "k_left", "k_copdid"] : ["k_where", "k_left"];
  if (h.how === "shot") return ["k_bang", "k_telly"];
  if (h.how === "spared") return ["k_who", "k_council"];
  return ["k_fell", "k_bins"];
}

/** What the paper's late edition says about Basildon. */
export function homeNews(h: HomeResult): string {
  if (!h.shez && h.shots >= 2) return `In Basildon, a woman and a police officer were found dead in a bedroom. A man at the address told police the officer "did it to himself, twice".`;
  if (!h.shez) return `In Basildon, a woman was found dead in a bedroom and a police officer beneath its window. Her husband says she has "left us".`;
  if (h.how === "shot") return `In Basildon, a police officer taking a statement was shot. A man at the address says the officer "fell on it".`;
  if (h.how === "watched") return `In Basildon, a police officer taking a statement fell from a bedroom window. He was not wearing his uniform, or anything else. It is being treated as routine.`;
  return `In Basildon, a police officer left an address without his helmet. He has asked for the matter to be dropped.`;
}

/** One sentence for the next match's start card. */
export function homeCarry(h: HomeResult): string {
  if (!h.shez) return "Shezleigh won't be ringing. The police would like to know why.";
  if (h.how === "shot") return "Shezleigh is still cleaning the bedroom. The police have lost an officer and would like him back.";
  if (h.how === "watched") return "Shezleigh has started calling you \"babe\". A police officer was found in your flower bed.";
  return "You have a police helmet. Its owner has asked for the whole thing to be forgotten.";
}

/** Carry the evening into the campaign: who is alive, how wanted he is, and what he came away with. */
export function applyHome(c: Campaign, h: HomeResult): Campaign {
  const out: Campaign = { ...c, stash: c.stash.slice(), loadout: c.loadout.slice(), home: h };
  // Shooting people at home makes him more wanted; so does a dead officer under his window.
  out.notoriety = Math.min(3, c.notoriety + Math.min(2, h.shots));
  // Sent packing, the officer leaves his helmet, and has the enquiry dropped rather than explain himself.
  if (h.how === "spared") {
    if (!out.stash.includes("police_hat")) out.stash.push("police_hat");
    out.notoriety = Math.max(0, out.notoriety - 1);
  }
  return out;
}
