// Saved state for the stadium layer. Plain data only.
import type { Id, Role } from "../core/types";

export type Job =
  | "dog" | "fan" | "local" | "turnstile" | "doorguard" | "gateguard" | "pitchsteward" | "patrol" | "corridor" | "chief" | "warden"
  | "police" | "barman" | "seller" | "cleaner" | "driver" | "worker" | "cook" | "player" | "official" | "armed" | "kitman" | "groundsman" | "press" | "mascot" | "para" | "cleanup" | "manager";

export type Task =
  | { k: "go"; x: number; y: number; run?: boolean }
  | { k: "wait"; s: number }
  | { k: "sit" }
  | { k: "say"; text: string }
  | { k: "despawn" };

export type Mode = "routine" | "watch" | "approach" | "chase" | "escort" | "search" | "inspect" | "flee";

export interface Npc {
  job: Job;
  /** A hard man whatever his luck (combat.ts scrapper): he squares up when hit. The story's men (jobs.ts). */
  hard?: boolean;
  /** How many times you've talked to them (which of their lines comes next). */
  said?: number;
  role: Role;
  team?: 0 | 1;
  post?: { x: number; y: number };
  seat?: { x: number; y: number };
  plan: Task[];
  path: number[];
  pathI: number;
  goal: { x: number; y: number; run: boolean } | null;
  waitUntil: number;
  stage: number;
  sitting: boolean;
  bubble: { text: string; until: number } | null;
  nextBark: number;
  /** The last thing this steward said from a pool of lines (so he doesn't repeat himself). */
  lastLine?: string;
  /** When he last went from minding his own business to coming for somebody (security.ts: the game gives Grozz four seconds from then). */
  alertAt?: number;
  /** About to hit back at someone. */
  retaliateAt?: number;
  retaliateOn?: Id;
  /** A scrapper squared up to someone (combat.ts): who, till when at the latest, and the swings he has had. */
  /** (`open`: no guard, he just comes at his man swinging: the story's gangs, jobs.ts. An ordinary lad, two blows.) */
  fight?: { on: Id; until: number; swings: number; open?: boolean };
  /** A mounted officer (drawn on the horse). */
  mounted?: boolean;
  /** The cause (cause.ts) he's acting under, and until when: what he sets off meanwhile is its child. */
  cause?: number; causeUntil?: number;
  /** The problem he's seeing to (machine.ts), and what's pulled him over (a stim), and when he can be pulled again. */
  duty?: number; drawn?: number; drawnUntil?: number;
  /** What he holds against whom (social.ts), when he last had it out, what his body's telling him, and who sent him on an errand. */
  grudge?: Record<Id, number>; rowAt?: number;
  need?: { at: number; stage: number; since: number; loo?: string };
  ordered?: { by: Id; at: number };
  /** Rumours he's heard (belief.ts). */
  heardR?: number[];
  /** Stays at his post rather than walking a round (the copper on the van). */
  stay?: boolean;
  /** Stood in place for a scheme's scene until this tick. */
  staged?: number;
  /** What he's just said is part of a scheme: it gets a proper bubble until this tick. */
  told?: number;
  /** Has had his say about Grozz's size (chatter.ts `stepGobs`): once each. */
  gobbed?: boolean;
  /** Standing about with others: the middle of the group, and what they're doing (chat, drink, smoke, cheer, idle). */
  group?: { x: number; y: number };
  act?: "chat" | "drink" | "smoke" | "cheer" | "idle";
  /** Why they've broken off what they were doing (shown over their head while it lasts). */
  why?: "fetch" | "angry" | "search" | "report";
  whyUntil?: number;
  /** The item they're off to fetch back. */
  fetch?: Id;
  /** Rubbernecking a fight until this tick; `filming` if they've got their phone out. */
  gawk?: { until: number; x: number; y: number; filming: boolean };
  /** A footballer or official getting away from something done in front of him, off duty (rules.ts). */
  scared?: { until: number; x: number; y: number; kill?: boolean; /** He stands and looks until this tick, then goes. */ from?: number; /** Where he was (a substitute walks back to it; nothing else moves him). */ home?: { x: number; y: number } };
  // Security.
  mode: Mode;
  /** How suspicious this person is of each suspect, 0..2. */
  sus: Record<Id, number>;
  target: Id | null;
  lastSeen: { x: number; y: number; t: number } | null;
  /** Worst thing they have seen the target do (0 nothing .. 3 serious). */
  crime: number;
  /** What happens when they get hold of the target. */
  intent: "warn" | "escort" | "eject" | "detain" | "arrest" | null;
  modeUntil: number;
  /** Paid to look the other way until this tick. */
  paidUntil: number;
  /** Will not take money from this person again. */
  refused: Id[];
  hasTicket: boolean;
  /** Which way they face when standing at their post. */
  face?: number;
  /** How tight a grip they have: each failed wriggle makes the next harder. */
  grip?: number;
  /** When the current escort started. */
  escortAt?: number;
  /** Where an escort is heading. */
  escortTo?: { x: number; y: number };
  /** Which shop this person serves at, if any. */
  shop?: string;
  /** When a supporter stops milling about outside and heads for the turnstiles (seconds). */
  goInAt?: number;
  /** Things this person might say when someone is near. */
  lines?: string[];
  /** Times you've talked to them, and what they've said (so they don't repeat it). */
  talked?: number;
  /** Waiting at the foot of a ladder before going up after someone (a tick). */
  roofWait?: number;
  /** Getting away from a stench until this tick. */
  stenchUntil?: number;
  heard?: string[];
}

export interface Vehicle {
  id: Id;
  kind: "lorry" | "bus";
  x: number; y: number; facing: number;
  route: number[];
  ri: number;
  speed: number;
  state: "loading" | "driving" | "gate" | "unloading" | "returning" | "parked";
  until: number;
  cargo: Id;
  driver: Id;
  cycle: number;
  /** The gate guard has been asked to look in the back. */
  inspected: boolean;
  /** Ticks spent stopped for someone in the road. */
  blocked?: number;
  // --- the team bus ---
  /** Somebody has been at it with a knife or a hammer. */
  tampered?: boolean;
  crashed?: boolean;
  /** Who is at the wheel, if it isn't the driver. */
  drivenBy?: Id;
  /** The team whose bus it is. */
  team?: string;
  /** Passengers' seat: footballers ride here. */
  cab?: Id;
}

export interface Wanted {
  face: Id;
  team: string | null;
  role: Role;
  outer: string | null;
  /** The whole outfit as an onlooker would describe it. */
  look: string;
  severity: number;
  until: number;
  what: string;
}

export interface Smoke { x: number; y: number; r: number; until: number; /** A stink bomb: clears people out, doesn't hide anything. */ kind?: "stench" }

/** A hole knocked in a wall: anything within r of the centre is no longer solid. */
export interface Breach { x: number; y: number; r: number; t: number }

export interface Incident {
  t: number;
  what: string;
  by: Id;
  /** Which supporters got the blame, judging by the shirt. */
  blamed: string | null;
  severity: number;
  seenBy: number;
}

export interface Ending { kind: "arrested" | "eliminated" | "through" | "hospital" | "shot" | "fell" | "beaten"; title: string; text: string }

export interface StadiumState {
  pc: Id;
  /** Grozz's health, 0 to 100 (vitals.ts); full if absent. `hurtAt` is the tick he was last hurt. */
  health?: number; hurtAt?: number;
  /** Money lying on the ground where somebody died, and the things that fell out of his pockets. */
  cash?: { id: number; x: number; y: number; amount: number }[]; spilt?: Id[];
  /** The armed officer who is walking up to put the cuffs on, once he has stood still (knife.ts). */
  armedTaker?: Id;
  arrivedAt: number;
  gates: Record<string, { until: number; for: Id | null }>;
  vehicles: Record<Id, Vehicle>;
  /** Faces the stewards will turn away at the gate. */
  banned: Id[];
  wanted: Wanted[];
  /** A bloke who has taken a fancy to Grozz in his frock (drag.ts). */
  creep?: import("./drag").Creep;
  /** The referee, off with the lady in the frock (lure.ts). */
  lure?: import("./lure").Lure;
  /** Big things being carried back by their owner (item → who), and the chain Grozz has going. */
  kegCarry?: Record<Id, Id>;
  chain?: import("./kegs").Chain;
  /** The cause graph (cause.ts), and the machine's open stimuli and problems (machine.ts). */
  causes?: import("./cause").Cause[]; causeSeq?: number;
  beer?: import("./beer").Beer;
  /** Authored schemes: what's been learnt, what's arranged, what's playing. */
  schemes?: Record<string, import("./schemes").SchemeState>;
  /** When each line was last said by anybody (npc.ts say): nobody repeats what's just been said. */
  saidAt?: Record<string, number>;
  /** Missions (Option E): the plan that's pinned, the step each is on, what's been pulled off. */
  missions?: import("./missions").MissionState;
  /** Football states the plans have written (fstates.ts): the match reads these, never the plans. */
  fstates?: import("./fstates").FState[];
  /** The written match, once a plan has taken (script.ts). */
  script?: import("./script").ScriptState;
  /** The story of jobs (owner, 9 Dec, Model B): jobs.ts. Absent in Free Roam, the sandbox. */
  jobs?: import("./jobs").JobsState;
  /** The match as a story (owner, 5 Dec): story.ts. */
  story?: import("./story").StoryState;
  /** What has been done to men by name (preparations.ts), and whose goals VAR is reviewing. */
  mstates?: import("./fstates").ManState[];
  vstates?: import("./fstates").VarState[];
  loos?: import("./social").Loo[];
  stims?: import("./machine").Stim[]; problems?: import("./machine").Problem[]; machineSeq?: number;
  /** Held by security (the game's detention, in the stewards' cabin outside the ground): time passes, then
   *  he's let out by the cabin door. `had` is what he was carrying once they'd emptied his pockets and `mine`
   *  what went in the locker (anything else he picks up in there while watched is taken off him again);
   *  `bribed` is set once the custody steward has been paid, talked round or otherwise looked the other way. */
  custody?: { until: number; taken: string[]; away?: number; mate?: Id; said?: number; goals?: number; eng?: number; nicked?: boolean; signed?: boolean; had?: Id[]; mine?: Id[]; bribed?: boolean };
  /** His clothes, in a heap where he took them off (naked.ts): what came off which part of him. The stewards bring
   *  them to the cabin if he is held with nothing on. */
  heap?: { id: Id; slot: string }[];
  /** Footballers being carried off by the first-aiders (stretchers.ts). */
  stretchers?: import("./stretchers").Stretcher[];
  /** Out cold in the medical room until this tick. */
  recover?: { until: number; calmed?: boolean };
  /** A fan's pint left on the wall while he's away (lulls.ts). */
  pintBeat?: import("./lulls").PintBeat;
  /** The forecourt contraptions: where each one's got to, and when it's ready again. */
  rigs?: Record<string, import("./rigs").RigState>;
  /** The other things that go off when touched (pranks.ts): who they've pulled out of their seats. */
  pranks?: import("./pranks").PrankState;
  /** Their star, off looking for his boots instead of boarding (bootbag.ts). */
  bootHunt?: import("./bootbag").BootHunt;
  /** The ball's come to Grozz (out of play, into the stand). */
  ballOut?: import("./ballout").BallOut;
  ballOutCool?: number;
  /** The ball works (balls.ts): what's in the feeder, on its way, in the pitch-side magazine, in the air. */
  balls?: import("./balls").BallsState;
  /** What he has set off in the dressing rooms, the kit room and the officials' room (preparations.ts). */
  prep?: import("./preparations").PrepState;
  /** Where the ball was last tick while in play (where it went out). */
  lastBall?: { x: number; y: number };
  /** People coming to the pawn shop for something of theirs that's turned up in the window. */
  pawnSeek?: { who: Id; def: string; at: number; item?: Id }[];
  /** Owners on their way to the pawn shop for their things (who, which item). */
  pawnBack?: { who: Id; item: Id }[];
  /** The longest chain of the day (for the front page). */
  chainBest?: import("./kegs").Chain;
  incidents: Incident[];
  /** Ever been inside the ground (for the admission checkpoint). */
  admitted: boolean;
  /** Warnings given to the player this match. */
  warnings: number;
  ending: Ending | null;
  /** Someone the door guard has just waved through. */
  doorPass: Id | null;
  /** One-off things that have happened. */
  flags: Record<string, number>;
  /** A steward getting his radio out: backup is called at `at`, unless he's flattened first. */
  pendingRadio?: { by: string; target: string; x: number; y: number; severity: number; at: number }[];
  /** Bodies called in on the radio, and the crew sent to take them away. */
  coverups?: { body: string; crew: string[]; at: number; stage: number; by: string; from?: { x: number; y: number } }[];
  /** The police horse, once its officer is off it. */
  horse?: import("./horse").Horse;
  /** Cars going by on the ring road. */
  traffic?: import("./traffic").Car[];
  /** The car you've nicked (driving it, or left where you got out). */
  myCar?: import("./cars").MyCar;
  /** Lines said lately, anywhere (nobody repeats them for a while). */
  recent?: string[];
  /** The second half of an exchange, waiting its turn. */
  chatQ?: { by: string; text: string; at: number }[];
  /** Witnesses on their way to grass you up. */
  snitches?: import("./witness").Snitch[];
  /** The people in the hidden stories. */
  scenarioIds?: { len: string; stag: string[]; mick?: string; dave: string };
  /** Somebody with something to tell you, the next time you talk to them (hidden scenarios). */
  scenarioTalk?: Record<string, [string, string][]>;
  /** The phone: who you can ring, who's on the way, and whether a call's being traced. */
  phone?: import("./phone").PhoneState;
  /** Detained in the security office until this tick (0 if not). */
  detainedUntil: number;
  /** The police have been sent for. */
  policeCalled: boolean;
  /** Item id of the locker where confiscated things go. */
  locker: Id;
  /** The dog: tied up, on a lead, loose or caught. */
  dog: {
    id: Id; state: "tied" | "led" | "loose" | "caught" | "sicced" | "returning"; target: Id | null; owner: Id; bitten: number; nextBite: number;
    /** Bites into the current mauling. */
    maul?: number;
    /** Food he's after (any food on the floor nearby: the second rule), and when he's done eating. */
    food?: Id;
    eatUntil?: number;
    /** Told to guard (WP3): on the lead he goes for whoever lays a hand on Grozz, hits him or is about to grab him. */
    guard?: boolean;
    /** Who last hit Grozz, and till when the dog will hold it against him. */
    threat?: { id: Id; until: number };
    /** Sent after somebody anywhere, for a pie (owner, 4 Dec): he goes the whole way, and doesn't stop at a mauling. */
    hunt?: boolean;
    /** On his way back from one: the whole way, however far. */
    homing?: boolean;
  } | null;
  /** Tip-offs the police are following up. */
  tipoffs: { target: Id; by: Id; officer: Id; at: number; stage: "going" | "waiting" | "done" }[];
  /** Clouds of smoke from flares. */
  smoke: Smoke[];
  /** Holes in walls. */
  breaches: Breach[];
  /** People diving out of the way of the bus: where to, and by when. */
  dives?: Record<Id, { x: number; y: number; until: number }>;
  /** Who drank from which spiked supply at half-time. */
  dosed: Record<Id, { effect: string; at: number }>;
}
