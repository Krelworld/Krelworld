import type { Id } from "../core/types";

export type TeamIdx = 0 | 1;
export type PosRole = "GK" | "DEF" | "MID" | "FWD";
export type PlayerStatus = "playing" | "bench" | "gone";

/** Football component on an Actor. Attributes are 0..1. */
export interface Footballer {
  team: TeamIdx;
  number: number;
  role: PosRole;
  /** Formation slot (0 is the goalkeeper). -1 on the bench. */
  slot: number;
  star: boolean;
  pace: number; passing: number; shooting: number; tackling: number; control: number;
  keeping: number; aggression: number; composure: number; stamina: number;
  status: PlayerStatus;
  /** Why a player left: sent_off, injured, subbed, arrested, missing... */
  goneReason?: string;
  /** Gone, but still lying on the grass where he went down (restarts.ts offField), since this tick: out of the
   *  match, till the first-aiders have carried him off (stadium/stretchers.ts). */
  lying?: number;
  fatigue: number;
  yellows: number;
  goals: number;
  // --- moment-to-moment ---
  thinkAt: number;
  tx: number; ty: number;
  sprint: boolean;
  intent: "position" | "chase" | "receive" | "press" | "carry" | "keeper" | "setpiece" | "celebrate" | "eat";
  /** Tick before which he cannot touch the ball. */
  kickLock: number;
  tackleLock: number;
  /** Tick until which he is beaten, fouled or on the floor. */
  stunUntil: number;
  /** Stabbed (ai.ts stab): he lies where he fell, and is carried off at the first stoppage after this tick. */
  carryAt?: number;
  /** Got at (ai.ts assault): the man he is going after, ball or no ball, and when he gives up on it. */
  assault?: { on: string; until: number; /** A written match's (stadium/script.ts): the blow, and the boot after it. */ kind?: "punch" | "kick" | "headbutt"; stamp?: boolean };
  /** Tick before which he won't go after anybody again. */
  assaultAt?: number;
  /** Got at, he has floored a man and goes back to stamp on his head (ai.ts finishOff): who, from when, how many
   *  times the boot has come down, the next one, and when he gives up. */
  finish?: { on: string; at: number; n: number; next: number; until: number; of?: number; what?: string };
  /** With a blade, he has killed a man and stays to carry on at the body (ai.ts butcher). */
  butcher?: { on: string; until: number; next: number; n: number };
  /** He has just hit somebody: what with (the view plays it), until this tick. */
  strike?: { kind: "punch" | "kick" | "headbutt" | "stab" | "club" | "glass" | "swing"; until: number; on: string; hold?: boolean };
  /** Tick until which he is stuffed with chocolate: out of it like `stunUntil`, but bent double, not flat. */
  full?: number;
  /** Tick until which he is being ill where he stands (on his knees, bringing it up): out of it like `stunUntil`. */
  ill?: number;
  /** Tick he gained the ball, for how long he has held it. */
  gotBallAt: number;
  // --- goalkeeper ---
  /** Tick the keeper will start his dive (0 = none planned). */
  diveAt: number;
  diveUntil: number;
  diveX: number; diveY: number;
  /** Tick at which a keeper holding the ball will release it. */
  releaseAt: number;
  // --- interference (set from outside the match) ---
  /** Paid to play badly. Keepers dive the wrong way; outfielders waste chances. */
  bribed: boolean;
  /** Tick until which he is reckless (drugged). */
  wiredUntil: number;
  /** Moved by a person at the controls, not by the match: an impostor in the kit. */
  controlled?: boolean;
  /** Tick he set off for the tunnel at a run (caught short). He takes no further part. */
  boltAt?: number;
  /** Taken by something that isn't football (stadium/story.ts): eating the dead, a hug, a dance, his shorts down, a kiss,
   *  the secret couple. He goes to (x, y) and stays there till `until`, facing `with` if there is one; the view draws `kind`. */
  pose?: { kind: "eat" | "hug" | "dance" | "flash" | "kiss" | "sex"; until: number; x: number; y: number; with?: Id };
  /** Squaring up to somebody (an opponent, the referee) at the next stoppage, until this tick. */
  beefWith?: Id;
  beefUntil?: number;
  // --- what the preparations did (WP7; absent in a match nobody has interfered with) ---
  /** In the air on springs: from, until (ticks), how high at the top (m). */
  leap?: { from: number; until: number; h: number; fall?: boolean; flip?: boolean };
  /** Celebrating something (or nothing) until this tick, and how. */
  partyUntil?: number;
  partyKind?: "slide" | "plane" | "flag" | "shirt" | "kiss" | "pile" | "flip";
  /** Where the celebration is headed (a corner flag, the man to pile on). */
  partyX?: number; partyY?: number;
  /** No celebrating again before this tick. */
  partyNext?: number;
  /** In the crowd (a celebration on springs that cleared the boards) until this tick; then back on. */
  orbitUntil?: number;
  /** MANNERS: the tick he squared up to the man on the ball and started waiting his turn. */
  politeAt?: number;
}

export interface Official {
  job: "referee" | "assistant" | "fourth";
  /** Assistants: which touchline (-1 or 1) and which half (-1 or 1) they patrol. */
  line: number; half: number;
  distractedUntil: number;
  incapacitated: boolean;
  /** How much this official favours each team, -1..1. Zero is honest. */
  bias: [number, number];
  /** 0 lenient .. 1 card-happy. */
  strictness: number;
  /** Paid (stadium/phone.ts, through api.ts bendReferee): how far he'll go for `team`. 1 the decisions; 2 a penalty
   *  out of nothing; 3 their best man sent off for nothing; 4 he goes after their players himself. He does it all in
   *  his own time, when he sees his chance (authority.ts stepBent): nothing decides the result. */
  bent?: Bent;
}
export interface Bent {
  team: TeamIdx; level: number;
  pens: number; nextPen: number;
  /** `why`: a written match's red (stadium/script.ts), for that reason, and nothing else of his own. */
  red?: { on: string; done?: boolean; why?: string };
  kills: number; nextKill: number;
  kill?: { on: string; stage: "go" | "down" | "book"; n: number; next: number; until: number };
}

/** The official ball, altered (special.ts). Absent: the ordinary match ball. */
export type BallKind = "exploding" | "magnetic";
/** A second ball on the pitch (special.ts). Never official: it can never score. */
export type SecondKind = "chocolate";

export interface SecondBall {
  kind: SecondKind;
  /** The side that goes for it. */
  team: TeamIdx;
  /** Who is drawn to it, fixed when it lands. */
  men: Id[];
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  owner: Id | null; lastTouch: Id | null; freeUntil: number;
  /** Ticks: when it landed, and its hard stop. */
  from: number; until: number;
  /** Chocolate: how much of it has gone, 0..1, and the tick of the first bite. */
  eaten: number; eatFrom?: number;
}

export interface Ball {
  /** What this ball is, if it isn't the ordinary match ball (special.ts). */
  kind?: BallKind;
  /** Tick of its first kick as this kind. */
  kicked?: number;
  /** The restart it arrived for (an exploding ball is retaken from here with a plain one). */
  origin?: { type: RestartType; team: TeamIdx; x: number; y: number };
  /** Magnetic: the tick the pull first took it. */
  pulled?: number;
  /** Magnetic: its very first kick, kept when it goes dead and is kicked again (its time runs from here). */
  first?: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  owner: Id | null;
  /** A goalkeeper has it in his hands. */
  held: boolean;
  lastTouch: Id | null;
  lastTouchTeam: TeamIdx | -1;
  /** The most recent shot, kept after deflections so the right player is credited. */
  lastShot: { by: Id; team: TeamIdx | -1; at: number } | null;
  /** Tick before which nobody can control it (just kicked). */
  freeUntil: number;
  /** Set while a shot is in flight: who hit it, and whether the keeper has had his attempt. */
  shot: { by: Id; team: TeamIdx | -1; at: number; saveTried: boolean; onTarget: boolean; pen: boolean } | null;
}

export interface TeamState {
  name: string;
  short: string;
  colour: number;
  colour2: number;
  /** Whole squad, starters first. */
  squad: Id[];
  formation: string;
  /** -1 parked bus .. 1 all-out attack. Drifts with the score and the clock. */
  mentality: number;
  subsLeft: number;
  pendingSubs: { off: Id; on: Id }[];
  /** How far short this side has been said to be (match.ts headcount): 0 eleven, 1 short, 2 under seven, 3 nobody. */
  shortSaid?: number;
  /** Where the missing were when that was said: lying on the pitch, or simply not there. */
  shortWhere?: "pitch" | "gone";
}

export type Phase = "pre" | "live" | "restart" | "goal_pause" | "break" | "shootout" | "finished";
export type RestartType = "kickoff" | "throw_in" | "goal_kick" | "corner" | "free_kick" | "penalty" | "drop_ball";

export interface Restart {
  type: RestartType;
  team: TeamIdx;
  x: number; y: number;
  taker: Id | null;
  readyAt: number;
  /** Shootout kick: nobody else may play the ball. */
  shootout?: boolean;
  /** When the taker started standing over an exploding ball (restarts.ts): it is taken six seconds later. */
  ticking?: number;
}

/** Something that physically happened and now needs an official to rule on it. */
export interface Candidate {
  kind: "goal" | "foul" | "offside";
  t: number;
  x: number; y: number;
  /** goal: team that would be awarded it. foul/offside: offending team. */
  team: TeamIdx;
  actor: Id | null;
  victim?: Id | null;
  severity?: number;
  /** offside: metres beyond the line (negative means actually onside). */
  margin?: number;
  ownGoal?: boolean;
  /** foul: nothing actually happened; a biased referee or a dive. */
  phantom?: boolean;
  /** foul: off the ball, away from play (ai.ts strike): a referee watching the ball mostly misses it. */
  offBall?: boolean;
  /** VAR has already looked at it (WP7). */
  reviewed?: boolean;
}

export interface TeamStats {
  shots: number; onTarget: number; fouls: number; corners: number; offsides: number;
  passes: number; possession: number; yellows: number; reds: number; saves: number;
}

export interface ShootoutState {
  order: [Id[], Id[]];
  taken: [number, number];
  scored: [number, number];
  turn: TeamIdx;
  /** 1 or -1: which end the kicks are taken at. */
  end: number;
  kickAt: number;
  resolveAt: number;
  taker: Id | null;
  scoredFlag: boolean;
}

export interface MatchConfig {
  /** Real seconds for one 45-minute half. */
  halfSeconds: number;
  halfTimeSeconds: number;
  /** Knockout ties go to extra time and penalties. */
  knockout: boolean;
  /** Seconds before kick-off. */
  preSeconds?: number;
  /** Played inside a stadium: somebody else walks the teams on and off. */
  venue?: boolean;
}

/**
 * What has been done to a side from outside, as the football reads it. Plain numbers, 0 = nothing. The match
 * never asks who did it or why; whoever is interfering writes these and the players just behave accordingly.
 */
export interface TeamMods {
  /** Flying into everything: lunges from further out, two men on the ball, more fouls. 0..1. */
  hyper: number;
  /** Heavy legs: slower, later to react, looser marking, nobody covering. 0..1. */
  slow: number;
  /** Doesn't know where he's meant to be: wrong flank, drawn to the ball, nobody marking. 0..1. */
  lost: number;
  /** Hasn't found his place yet: drifts about his position, half marks. 0..1. */
  ragged: number;
  /** Sharper: quicker to react, a touch better at everything, a touch rasher. 0..1. */
  keen: number;
  /** Everybody near the ball goes for it, like a primary school. 0..1. */
  swarm: number;
  /** How keen they are to give the ball to their clumsy men. 0..1. */
  feed: number;
  /** Men who can't stay on their feet or keep hold of the ball (wrong boots). */
  clumsy: Id[];
  /** A man his own side have stopped passing to. */
  shun: Id | null;
  /** Men something has been done to by name (WP7). Absent: nobody. */
  men?: Record<Id, ManMods>;
}
/** What has been done to one man (stadium/preparations.ts, WP7). Plain words, absent = nothing. */
export interface ManMods {
  /** Springs in his boots. */
  spring?: boolean;
  /** The printed formation he has been given. */
  shape?: "attack" | "bus" | "keeper";
  /** Celebrates everything. */
  party?: boolean;
  /** The team talk he heard. */
  talk?: "polite" | "team" | "me" | "kill" | "drill";
}
export interface MatchMods {
  team: [TeamMods, TeamMods];
  /** VAR is reviewing every goal (and penalty) of these men: by side, the men (null: the whole side). */
  var?: { team: TeamIdx; ids: Id[] | null }[];
  /** Nobody is refereeing: 0 no, otherwise how far it has gone (up to 1). Fouls aren't judged, goals wait. */
  lawless: number;
  /** No rules at all (owner, 5 Dec: the referee killed, then the assistant who took over): nothing is judged, but a goal
   *  is a goal (there is nobody to say otherwise) and time is time (the stadium clock, not a whistle). stadium/fstates.ts. */
  anarchy?: boolean;
  /** Added to how seriously the referee takes a foul by each side (negative: waved away). */
  card: [number, number];
  /** How much of each side's fouling the referee chooses to see (1 = as normal). */
  see: [number, number];
  /** Somebody beside the pitch who is nothing to do with the match, whom a man out for blood may go for (the stadium
   *  names him and says what he is: the mascot on the touchline). */
  prey?: { id: Id; what: string }[];
  /** A written match (owner, 5 Dec: "script the match better, so there aren't a million possibilities"; stadium/script.ts):
   *  nobody goes after anybody unless the script sends him, and the only card refused is `defyBy`'s. */
  script?: boolean;
  defyBy?: Id;
  /** This side must win it: the second half has no end while they don't lead (owner, 5 Dec: "England should obviously
   *  definitely win", once a plan has taken). */
  mustWin?: TeamIdx;
}

export interface MatchState {
  cfg: MatchConfig;
  teams: [TeamState, TeamState];
  ball: Ball;
  phase: Phase;
  phaseUntil: number;
  /** 1, 2 = halves. 3, 4 = extra time. 5 = shootout. */
  period: number;
  /** Seconds played in this period. */
  clock: number;
  /** Stoppage seconds earned this period, and the amount announced (0 until announced). */
  stoppage: number;
  addedAnnounced: number;
  /** Direction team 0 is attacking along x. */
  dir0: 1 | -1;
  restart: Restart | null;
  /** What follows the current pause, once the officials have ruled. */
  next: { type: RestartType; team: TeamIdx; x: number; y: number } | null;
  /** Team last in control of the ball. */
  possession: TeamIdx | -1;
  /** What the officials have recognised. Bets and the scoreboard read this. */
  score: [number, number];
  /** Times the ball actually crossed each team's opponents' line, recognised or not. */
  physicalGoals: [number, number];
  pending: Candidate[];
  officials: { referee: Id; assistants: [Id, Id]; fourth: Id };
  stats: [TeamStats, TeamStats];
  /** Receiver the current pass was meant for. */
  passTo: Id | null;
  /** Offside positions frozen at the moment of the last pass: actor id to margin in metres. */
  offside: { team: TeamIdx; margins: Record<Id, number> } | null;
  shootout: ShootoutState | null;
  winner: TeamIdx | -1;
  /** Which kickoff team started the match, to alternate halves. */
  firstKick: TeamIdx;
  mentalityAt: number;
  /** Why play has been stopped from outside (an intruder, a dog), or null. */
  halted: string | null;
  /** How fast the match clock runs (1, or slower while something on the pitch is being let play out). The stadium
   *  sets it; the football never does. Absent: 1. */
  clockRate?: number;
  /** Outside interference in force, if any (see TeamMods). Absent: the match plays as it always did. */
  mods?: MatchMods;
  /** Goals that went in while nobody was refereeing: not on the scoreboard until somebody rules on them. */
  unrecognised?: Candidate[];
  /** A second ball on the pitch (special.ts): never official, never scores. */
  second?: SecondBall;
  /** Where something is pulling a magnetic ball to (special.ts), if anywhere. */
  pull?: { x: number; y: number };
  /** Passes strung together by each side since they last won the ball (kept only while somebody's TEAMWORK). */
  chain?: { team: TeamIdx; n: number };
  /** VAR looking at something done to a man on the floor (authority.ts conduct): play is stopped while it looks. */
  conduct?: { c: Candidate; until: number; next: number; step: number; at?: number; signed?: boolean };
  /** How many of VAR's procedural checks have been put up this match (authority.ts CONDUCT_CHECKS): none twice. */
  conductChecks?: number;
  /** The tick each side last went back to stamp on a head (ai.ts strike): one now and then. */
  stampAt?: [number, number];
  /** The tick the last of those reviews ended. */
  conductEnd?: number;
  /** The tick the last of those reviews began (one now and then, not one per body). */
  conductAt?: number;
  /** A goal under VAR review: the candidate, when the review ends, and the next check's tick. */
  review?: { c: Candidate; until: number; next: number; step: number; pen?: boolean };
  /** DISCIPLINE: the tick a man last stood his ground for the camera. */
  drillAt?: number;
  /** An England man gone to the VAR room (varraid.ts), and VAR dead after it: no more reviews. */
  varRaid?: { by: string; stage: "run" | "in" | "back"; at: number; next: number };
  varDead?: boolean;
  /** The story of jobs (stadium/jobs.ts): whose goals count for now (-1: nobody's). A ball in the wrong net is a goal kick. */
  goalFor?: -1 | 0 | 1;
  /** The story (stadium/jobs.ts): the man with the whistle has seen what happened to the last one. Nothing is given against England. */
  cowed?: boolean;
  /** A goal just given: where the scorer has taken it to celebrate, and until when (prep.ts celebrateGoal). */
  party?: { team: TeamIdx; x: number; y: number; until: number };
  /** A card shown to a man with a blade, or on the KILL talk, who isn't going (authority.ts defies): he goes for the
   *  referee instead (ai.ts defying). `struck`: the referee is on the floor and the boot is coming. */
  defy?: { by: Id; on: Id; card: "yellow" | "second_yellow" | "red"; at: number; until: number; struck?: boolean };
  /** The tick a card was last answered like that: now and then, not every card. */
  defyAt?: number;
  /** The referee killed by a player (ai.ts refKilled): play is stopped until somebody has walked on and taken the
   *  whistle off him, or nobody has come. */
  refKilled?: { ref: Id; by: Id; at: number; x: number; y: number; arrived?: number };
}
