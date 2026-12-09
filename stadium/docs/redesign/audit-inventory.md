# Quest of Glory: inventory of what is built

Audit of `/home/user/Krelworld/stadium/` as the code stands on 9 Dec (handover: WP10e/WP10f deployed 6 Dec, site commit `1a1f820`). Read-only; no file in the repository was changed.

**How to read this.** Everything below is from the code, not from the docs, unless marked "docs". "Built" means it is in `src/` and reachable in the game build at the quarter-final (the game is always started with `setPace({ kickoffAt: 540, calm: true, soft: true })`, `src/view/stadium.ts:563-569`). I did not run or play the game (by instruction), so nothing here is "seen on a phone": where a number depends on what is on screen at a given moment I say so. Paths are relative to `stadium/`.

## Headline facts

1. **One ground is built.** 184 m x 158 m, 46 named areas, 9 gates, about 18 ways into the stadium. The semi-final and final exist in code as the same ground mirrored or re-skinned with harder security; the real Jungle and Future stadiums (roadmap WP11, WP12) are not started.
2. **Nothing is locked or gated in time.** From the first second roughly **20 routes for interfering with the match (about 80 individual levers)** are open at once, on top of the ways in. The game signposts **4 of them** (the "Four things to do today" strip, a "Next:" line and an arrow over his head); the rest are found by wandering, overhearing, or reading the Notebook.
3. **The signposted route never asks the player to fight.** Every step of it is a purchase, a pick-up or one press at a machine (both machines stand about 4 m from where he starts; the errands for what goes in them are 20 to 45 m away). Fighting is optional and is what the security systems punish.
4. **The match is no longer free once the guided step 1 is done.** Powder down England's pipe switches on a written match of 9 beats that England always win (`src/stadium/script.ts`). On top of that run 11 story beats, ball beats, scheme pay-off scenes, replays, two commentators, captions, chips and toasts. The written beats alone are allowed up to 280 s (plus 54 s of gaps) inside a match of 2 x 150 s.
5. **There is no clock outside.** Kick-off waits, with no limit, until he is inside. Money is the only real gate: he starts with £50 and the cheapest ball is £60.
6. **Dead weight still in the code:** 12 of 90 verbs, 14 of 80 items, 5 of 22 side jobs and 3 of 12 state combinations cannot be reached at the quarter-final; Kev's plan card and betting are switched off but still present.
7. **Doc/code mismatch:** `CLAUDE.md` says "Football is autonomous... nothing scripts a result". `script.ts:1-5` says that rule is overruled for any plan that has taken (DECISION_LOG 5 Dec). Both statements are in the repository today.

---

## 1. Places

Source: `src/stadium/layout.ts` (`BOUNDS`, `QF_AREAS`, `SPOTS`, gates), `src/stadium/game.ts` (who and what is spawned).

**Size.** `BOUNDS = { x: -92, y: -62, w: 184, h: 158 }`: 184 m east-west by 158 m north-south, the pitch centre at (0,0). The pitch and stands are the north two-thirds; the street, pub and shops are a strip along the south. One continuous map, no loading between places.

**46 areas, by access level** (counted from `QF_AREAS`):

| Access | Count | Areas |
|---|---|---|
| Public (no gate) | 16 | Outside the ground (street), Service alley, Stadium approach (plaza), Ring road, Service road, Ticket office, Merchandise stall, The Three Lions (pub, 28 x 18 m), Pub toilets, Toilet cubicle, Pub yard, Hotel forecourt, Car park, Second Hand Rose (charity shop), Army & Navy Surplus, Cash Kings Pawnbrokers |
| Ticket (behind the turnstiles) | 14 | South, West, East concourses (3) and 4 corner pieces of them, South Stand, West End, East End (away), Main Stand, Concourse bar, Gents, Toilet cubicle |
| Pitch | 2 | Pitchside (verge), The pitch |
| Staff | 7 | Stewards' cabin and Team hotel (both outside the ground), Medical room, Back corridor, Kitchen, Loading bay, Staff corridor |
| Restricted | 7 | Players' tunnel, Players' corridor, Kit room, England dressing room, Away dressing room, Match officials' room, Security office |

So: **18 places outside the ground** (16 public plus the cabin and the hotel), **14 behind the turnstiles**, **2 pitch**, **12 back-of-house**.

**Fixed things outside that matter** (all `layout.ts`): the hydration plant ("drinks machine", two pipes HOME and VISITORS) and the ball machine, both in the pub yard about 4 m from the start; the pub's waste vat in the alley at (-68, 63.4), about 40 m west; the fruit machine in the pub; the beer lorry in the yard; Ronson tied to his post at (-22.2, 72.2); Dodgy Del at (-12, 57), about 19 m from the start; the police van; the scaffold at the south-east corner; a cellar hatch (drain); the burger van; 5 fire-alarm points.

**9 gates:** three turnstiles (south, x = -6, 0, 6), side gate (three stewards on it; open once they are gone, `npc.ts:591`), staff door (south-east), players' door (west, the kit man's swipe card), service gate (east, lorry and coach), office door, cabin door.

**Start.** `arrivalSpot()` = (-28.3, 66.4), the top of the pub yard, with £50 and an England shirt (`campaign.ts`). Both machines, Ronson and the lorry are in the first frame (handover, 5 Dec).

**Shortest path to a seat.** Walk about 19 m to Dodgy Del, "Buy" a ticket (£45 of his £50), walk about 15 m to a turnstile (the ticket is shown by itself, `game.ts stepCredentials`), walk through the south concourse into the South Stand, "Sit down and watch". Two or three presses and roughly 40 to 60 m of walking (the last leg, turnstile to seat, was not measured). The free version: stay in the yard, "Hide in the back" of the beer lorry, ride in, "Climb out", walk to a seat.

**The guided order is different:** the guide puts getting in *last* (step 4), after three interference errands (section 3).

**Ways in (built, quarter-final).** 12 are taught as overheard "leads" (`src/stadium/entries.ts LEADS`: drain, card, hamper, scaffold, mascot, press, lorry, smoker, stretcher, rush, faces, tout):

| # | Way in | What it takes |
|---|---|---|
| 1 | Ticket at a turnstile | £45 Del (3 in stock), £60 ticket office, or one out of a fan's pocket |
| 2 | Beer lorry | Hide in the back; it drives in. Free. The guide's fallback |
| 3 | Their coach's hold | Hide; coach leaves 200 s before kick-off (`bus.ts`) |
| 4 | Laundry hamper | At the players' door |
| 5 | Drain | Cellar hatch to England's dressing room; needs the wrench the first time (`routes.ts`) |
| 6 | Scaffold | Over the roof, down into the players' corridor |
| 7 | Side gate | Remove three stewards by any means |
| 8 | Staff door | A uniform (hi-vis off the cabin hook, chef's whites, overalls), or while the doorman smokes |
| 9 | Players' door | Wally the kit man's swipe card |
| 10 | Service gate | With a vehicle or as staff |
| 11 | Burger van | Turn its gas up: it blows a hole in the wall (`rigs.ts`) |
| 12 | Press pass / warrant card | Off the reporter / off-duty Dave; shown at a turnstile |
| 13 | Flash the vest | In a steward's hi-vis at a turnstile (`colleague`) |
| 14 | Vault a turnstile | A crime if seen |
| 15 | The rush | Crowd cover in the last 3 minutes (`rushAt = KICKOFF_AT - 180`) |
| 16 | Lenny the Lion's suit | He smokes in the alley; the suit goes almost anywhere |
| 17 | Somebody's face | Kill staff with a blade, wear the face |
| 18 | A window | `smashwindow` / `climbwindow` (which windows lead inside: not checked) |

"Stretcher" is still one of the 12 leads, but the route looks dead: `routes.ts stretcher()` is no longer called (`combat.ts:376` keeps only `void stretcher;`, with the note "Enough of them and he is dead, not asleep"). It is not counted in the 18 above. Not at the quarter-final: the loose panel (semi-final only), ladders and roofs (`roofs.ts:39 LADDERS = false`, owner 4 Dec), the parachute (Para Steve removed 4 Dec).

---

## 2. Things he can do

Sources: `src/core/verbs.ts` (10 core verbs), 80 `registerVerb` calls across `src/stadium/*.ts`, `src/stadium/context.ts` (which options appear when), `src/stadium/outcomes.ts` (the one-line consequence each shows before pressing).

**Count: 90 verbs in the registry.** 12 cannot be reached in the default quarter-final build; 6 are plumbing the player never chooses; **72 are live player actions**. Several fan out: `scheme` carries every machine and plan action (dozens), `rig` 15 contraptions, `call` 6 contacts, `rule` 6 rulings, `buy` 10 shops.

How they reach the thumb: the best option goes on the one big button (the guide's step is forced to the top, priority 120); the rest sit under "..."; a tap on a person opens a ring of icons; items are used from the hand slot or the bag; contacts from the phone.

Tags: **IN** = get into the stadium, **WIN** = make England win, **SURV** = police/custody/health, **EN** = enabler (money, inventory: serves either objective indirectly), **-** = neither.

**Core (10)**
- `take` pick a thing up, or out of a container. EN
- `drop` put it down. -
- `wear` put clothes or a disguise on. IN / SURV
- `remove` take them off. SURV
- `consume` eat, drink, swallow (pie +25 health, drink +10). SURV
- `throw` lob it, or throw it hard at a man. - (combat)
- `give` hand a thing over (a weapon to a wired England player; a pie to the dog). WIN
- `show` a ticket, press pass or warrant card. IN
- `use` put a substance into a drink, pie, cooler or the tea urn. WIN
- `strike` punch, haymaker, choke from behind, weapon blow, stab. - / SURV / EN

**Getting about and getting in (22)**
- `through` go through a gate. IN
- `vault` climb over a turnstile. IN
- `hide` / `unhide` get into the lorry, the coach hold, the hamper, a bin; climb out. IN / SURV
- `drain` crawl under the pitch to England's dressing room. IN
- `drainwallet` fish £20 out of the drain. EN
- `scaffold` over the stand roof into the players' corridor. IN
- `smashwindow` / `climbwindow` break a window, climb through. IN / -
- `colleague` flash the uniform at staff. IN
- `servicedog` "He's a service dog. For my autism." (takes Ronson past a steward). -
- `sit` / `stand` take a seat and watch (this is what completes the fourth "thing to do"); get up. IN (end of objective 1)
- `alarm` break the glass on a fire alarm: evacuation, kick-off delayed. WIN / IN
- `lure` in a frock, chat up the referee; he takes "her" to his room. WIN
- `strip` / `dress` get naked (a streak stops the match); dress again. -
- `mount` / `dismount` / `unseat` the police horse. -
- `kickcar` boot a car. -
- `tamper` get under their coach with a tool. WIN (effect on the match not traced: sets `busTamperedBy`)

**Money, shops, talk (9)**
- `buy` from a shop sheet. EN
- `pawn` sell to Cash Kings. EN
- `pickpocket` dip a pocket (touch mini-game; cash, or a ticket / pass / warrant card). EN / IN
- `loot` go through a man on the floor (cash, things, his uniform). EN / IN
- `fruit` boot the fruit machine (first boot pays £30-45, after that almost nothing: `rules.ts:137`). EN
- `talk` hear what somebody has to say (leads, numbers, hidden stories). EN
- `bribe` pay off a grass, a ticket man, a staff man, or the referee in person. SURV / IN / WIN
- `lech` leer at a woman (gets him slapped: a side job). -
- `hole` the glory hole in the pub cubicle. -

**Interfering with the match (16, one of them plumbing)**
- `scheme` every action of the 8 schemes: drinks machine, ball machine, vat, preparations, referee, twelfth man, drugs test, bribe. WIN
- `rig` 15 one-tap contraptions (section 3). mixed
- `call` / `callin` the phone: 999 tip-off, bomb threat, Shezleigh, Spliff Ricky, Brendan, the Ref. WIN / EN / -
- `plant` slip a thing into somebody's pocket. WIN
- `report` name somebody to a copper. WIN
- `arrest` in a police uniform, arrest somebody on a silly charge. WIN / -
- `takeout` take a thing out of a box on the ground (the police box, a hamper). EN
- `rule` as the referee: penalty, send off, disallow, give the goal, blow for half-time, blow for full time. WIN
- `kick` kick the ball or shoot (on the pitch in a kit). WIN
- `ballback` / `ballhoof` / `ballkeep` when the ball comes into the crowd. -
- `hose` put the drayman's hose down the drain: the ground's beer is foul all match. -
- `hunt` feed Ronson a pie and name anyone: he finds and kills them. WIN
- `headin` stop the soft clock waiting for him. - (pace)

**Violence and bodies (19, three of them plumbing)**
- `line` do a line: "ultra-violence" (section 8). SURV / -
- `knife` gut, throat, skull. -
- `snap` break an arm or a leg. -
- `finish` stamp on a head. -
- `flay` take a dead man's face or hands. IN / SURV
- `drag` / `hidebody` move a body, put it in a bin or cubicle. SURV
- `radio` with a radio: "I've had to deal with one" / "Trouble, all units" (sends stewards away). SURV / IN
- `threaten` lean on a witness. SURV
- `struggle` heave against a steward's grip. SURV
- `untie`, `leash`, `release`, `sic`, `guard`, `recall` Ronson: take him, let him off, set him on a man, guard me, call back. SURV / -
- `hold`, `fists`, `pocket` which hand has what (plumbing, 3)

**Plumbing (6):** `hold`, `fists`, `pocket`, `payout` (side-job cash), `plan` (the guide's plan id), `headin`.

**Not reachable at the quarter-final by default (12):** `ladder`, `dropdown`, `jump` (no ladders, so no roofs; no parachute), `carjack`, `getincar`, `getoutcar`, `drive`, `getout`, `horn` (driving is behind the "extras" setting, `context.ts:57`), `bet` (button hidden; Lionel is a pawnbroker now), `shoot` (the rifle is only spawned at later rounds, `missiles.ts:63`), `detector` (final only).

**The phone** (`src/stadium/phone.ts`, sheet at `view/stadium.ts:8364`): 4 entries known from the start (999 police, 999 bomb threat, Shezleigh, The Ref with 4 price tiers) and 2 learnt (Spliff Ricky from the pub bog wall, Bare-Knuckle Brendan from talk). Shezleigh does nothing mechanical.

**22 side jobs** ("mayhem" list, `view/stadium.ts` `MAYHEM`; pay £5-40 each, `rules.ts:59`): get in, flatten a steward, ride the horse, nick a car, get on the pitch, set a dog on someone, stamp on a head, get slapped, nick the team bus, parachute in, wear Lenny, lose the stewards, streak, bomb threat, shut a grass up, have somebody sorted, find a hidden story, brick a window, stink bomb, long shot, flatten a groper, get on a roof. 5 are unreachable at the quarter-final (car, bus, parachute, rifle, roof). 14 of them unlock a starting item for the next match (`UNLOCKS`).

**5 hidden stories** (`src/stadium/scenarios.ts`): Lonely Len, the stag do, Mad Mick's bounty, off-duty Dave, a kind stranger. 3 overheard "fixes" (`fixes.ts`): their star, their keeper, the referee.

---

## 3. Ways to interfere with the match

Sources: `src/stadium/schemes.ts` (engine), `scheme_special.ts` (drinks plant), `balls.ts`, `vat.ts`, `preparations.ts`, `scheme_bribe.ts`, `scheme_referee.ts`, `scheme_twelfth.ts`, `scheme_drugs.ts`, `phone.ts`, `pranks.ts`, `rigs.ts`, `lure.ts`, `dog.ts`, `fixes.ts`, `mission_defs.ts`, `fstates.ts` (what the football reads), `script.ts` and `story.ts` (what the match then shows).

There are **8 schemes** installed (special, balls, vat, prep, bribe, referee, twelfth, drugs: `game.ts:107`), **15 rigs**, the phone, and direct violence. I count **about 20 distinct routes**.

### 3a. The four that are signposted

`missions.ts todos()` puts four chips on the top strip ("Four things to do today"); `guide.ts nextStep()` writes one "Next:" line and an arrow over his head; the step's own button is forced onto the big button. Since 5 Dec **every** play is guided this way (`view/stadium.ts:771-774`). Nothing else is locked while the guide runs.

| Todo | Steps the player takes | Cost | What it makes happen in the match |
|---|---|---|---|
| **1. Spike both teams' drinks** | HOME pipe: get powder (a free bag lies in the pub's toilet cubicle, 4 m from where the guide sends him, `game.ts:261`; or read Spliff Ricky's number on the bog wall, ring him, wait for him to walk over, buy); walk to the drinks machine in the yard; press "Use the drinks machine"; pick HOME and 1 to 4 lines. VISITORS pipe: get a second thing (pills off Ricky, or fill an empty pint glass at the waste vat 40 m away, or 4 other tokens); press the machine again. About 4 to 8 actions | Powder £30 or free; pills £20, or waste free | An 8.2 s cut-away each time (hatch, bottles at the far end, the captain's toast, a voiced after-line). England WIRED: 1 line a half, 2+ the whole match, 3-4 the KILL team talk. **It also switches on the "pills" written match** (9 beats, England win: section 7). Portugal: LOVED UP on pills (hug, dance, two of them come out), SICK on waste |
| **2. Buy a crazy ball** | Press "Use the ball machine", pick one: bought and loaded in one press. Up to 3 a match | Chocolate £60, exploding £75, magnetic £95 | Fired onto the pitch by itself at kick-off, then at goal kicks and corners 20 s apart. Exploding: goes off at the first kick, takes up to 3 men with it, gets its own replay. Magnetic: flies to goal. Chocolate: a second ball their outfield stop to eat. The 2nd ball triggers the PLEAS beat (their manager begging), the 3rd MUTINY (his players kill him). Only the official ball scores |
| **3. Get England a weapon** | Have a weapon in hand (hammer from Army & Navy 45 m east; or a bottle, pint glass, chair, pool cue, brick lying about); press the drinks machine; "Send England the X" | £14, or free | The first England outfielder with empty hands has it. 9 weapon kinds count. Wired, he uses it; the BLADE beat uses "Grozz's blade if sent, else his own, down his sock" |
| **4. Sit down and watch** | Ticket in pocket then a turnstile (or the lorry); walk to any stand; "Sit down and watch" | £45 (Del) or free | Starts the watching mode. When guided and seated, the wait for kick-off is skipped by itself |

Money across the four: £169 as the "Next" lines word it (£30 + £20 + £60 + £14 + £45), **£60 at the least** (free powder, free waste, a found weapon, the lorry). He starts with £50. The guide's answer to being short is the pub's fruit machine (first boot £30-45, and no heat for it while guided), then pickpocketing ("low risk"), robbing a flattened man ("high risk"), or side jobs.

Note: `guide.ts:58` accepts powder as the VISITORS token as well, so a player with one bag can tick todo 1 by wiring both sides.

### 3b. Everything else (not on the strip)

| # | Route | Steps | Cost | In the match | How he finds out |
|---|---|---|---|---|---|
| 5 | **Ring the Ref** | Phone, The Ref, pick a tier. 3 taps, from anywhere, from the first second | £20 close calls; £60 plus a penalty; £120 plus their best man sent off; £200 "plus he does a couple of theirs himself" | BENT REF. Switches on the "bent" written match: sendings-off for being foreign, for "running like a gay man", one "under suspicion" stoned to death by the crowd, then the rest, empty net, own goals for spite, early whistle | The contact is in his phone from the start; nothing points at it |
| 6 | Bribe the referee in person | Be at the tunnel mouth (restricted) before kick-off while he smokes alone; bribe sheet | £150; a dice roll (`rules.ts:595`); an honest man shouts and Grozz is wanted | As 5 | Overheard "fix"; wandering |
| 7 | The fourth official ("The Man with the Board") | Find him alone in the concourse gents | £20 | He stops counting heads at restarts (cover for the twelfth man) and backs Grozz if two referees argue (`scheme_bribe.ts:18-23`). A helper for routes 8 and 11, not a route by itself | Wandering; listed in the menu only once he has started it |
| 8 | **Be the referee** ("Whistleblower", 5 stages) | Get into the officials' room; put on his kit; take his whistle; get the real one out of the way; walk on at kick-off; then 6 ruling buttons | A way into a private room; usually a killing | YOU'RE REF. The "grozz" written match (they walk off; empty net; spite). A sent-off man may attack him and is then fair game. Two referees: an argument judged by the fourth official | Wandering; listed in the menu only once he has started it |
| 9 | Remove the referee | (a) Frock and wig, "chat him up" at the tunnel mouth, he takes "her" to his room, 10 s with his back turned. (b) Untie Ronson, buy a pie, "hunt". (c) Ring Brendan. (d) A blade. (e) Something in his tea urn at half-time | Dress £15 + wig £12; pie £4; Brendan £50 | NO REF, or the assistant takes the whistle (WHISTLE2 beat); two dead referees = "THERE ARE NO RULES" to the end | Kev rings at half-time about the tea; Mad Mick's bounty; wandering |
| 10 | VAR telex | One press per side in the officials' room | Being there | VAR's verdicts go that side's way, at once | Wandering |
| 11 | **Twelfth Man** | England kit from the dressing-room hamper; a gap (fire alarm at kick-off); walk on | A way into the dressing room | He plays: kick, shoot, foul. Booth has lines for his goal | Wandering; listed in the menu only once he has started it |
| 12 | **A Random Drugs Test** | Zip gear into their boot bag by their coach (or `plant` it on a man); name him to a copper or ring 999 | A bag of something | At a stoppage a copper walks on and arrests him; 5 variants (theirs, ours, an official, no gear, no name) | Wandering; listed in the menu only once he has started it |
| 13 | Their star / their keeper | Laxative (free in the pub toilets) into the away cooler, or at the hotel, or in the warm-up (the ways the Notebook lists; mechanics not traced); or the dog; or Brendan; or a blade | Free to £50 | A man sick, off to the toilet, or dead; their side short | 3 overheard "fixes" in the Notebook; Kev's half-time call |
| 14 | **Preparations** (22 one-press slots) | In each dressing room a tactics board (ALL OUT ATTACK, PARK THE BUS, MARK THEIR KEEPER) and a tape player (MANNERS, TEAMWORK, ME ME ME, KILL, DISCIPLINE); in the kit room a boot rack per side (SPRINGS) and the celebration programme; the VAR telex | Being in restricted rooms unseen (seen = an offence) | Takes hold at kick-off or the next break; a board or tape lasts one half. 2 combos of its own (INTO THE CROWD, THE TRAMPOLINE) | Only one line of hint ("Everything past the tunnel can be got at") |
| 15 | Rigs that touch the match (6 of 15) | One tap each, inside: tannoy (12 lines; the panic ones empty the stands and stop play), floodlight fuse, sprinklers (SLEEPY 40 s), throw another ball on, medics, draw on their dugout board (LOST 45 s) | Free | Stoppages and short states | Wandering |
| 16 | Bomb threat | Phone, 999. Up to 3 | Free; traced after 30 s (a serious crime, tracked for 40 s) | Holds kick-off or stops the match | In the phone from the start |
| 17 | Fire alarm | Break the glass at any of 5 points | Free | Evacuation, kick-off waits (45 s a delay, up to 6) | Wandering |
| 18 | Streak / pitch invasion / dog on the pitch | Strip and run on; or walk on; or drop a pie | Free | Play stops; the booth has it; news reads it out | Side-job list |
| 19 | Their coach | A tool in hand, `tamper` at the hotel | A knife or wrench | Not traced (sets a flag; a crash is a news fact) | Wandering |
| 20 | Ronson's filth, the vat, Rocket Tonic etc. as pipe tokens | 7 tokens, either pipe, one at a time per pipe (a later serving replaces an earlier one; the half-strength ones wear off at half-time) | £0-10 | WIRED, UP FOR IT, SLEEPY, LOST, SICK, LOVED UP on either side | First Rocket Tonic is free from the crate; the rest by wandering |

The other 9 rigs do not touch the football: crowd barrier, pigeons, burger van (a way in), police van tyre, pub fuse, bunting, kebab for the horse, torch the skip, flood the gents. The beer hose (foul beer all match, supporters sick) is the largest of the "crowd only" systems.

**What the football can be told** (`fstates.ts`): 8 team states, 3 referee states, VAR, 12 named combinations. I found **no code that sets LATE or WRONG KIT**, so 3 of the 12 combinations (FARCE, NO WARM-UP, LOST LUGGAGE) look unreachable.

**Signposting in one line:** strip + "Next" + arrow cover routes 1-4 only. The Notebook (menu) lists whatever he has overheard; the phone shows 5 and 16; one phone call at half-time hints at 9 or 13; a "director" job line names a target during the match (`director.ts`, used at `view/stadium.ts:5992`). Routes 6-8, 10-12, 14, 15, 17-20 are found by wandering.

---

## 4. Systems that can stop or punish him

Sources: `src/stadium/security.ts`, `knife.ts` (armed police), `vitals.ts`, `roles.ts`, `kickoff.ts`, `combat.ts`, `coke.ts`, `campaign.ts`, `game.ts` (checkpoints).

**Who.** At the quarter-final: 3 turnstile stewards, 3 on the side gate, 2 door/gate guards, 8 pitch stewards, 2 patrols, a corridor steward, the Head of Security, a custody warden, 3 police (one mounted), plus armed police on call. 26 locals and up to 240 fans are witnesses.

| System | Trigger | What happens | Progress lost |
|---|---|---|---|
| Witnesses and description | Any crime seen (severity 1 to 4) | A "wanted" description by face and outfit for 300 s; radioed after 1.5 s if serious; a grass may run for a steward (pay him, lean on him or flatten him) | None by itself |
| Warning | Minor offence, or out of place | Told off; two warnings then ejection | None |
| Ejection | Repeat or moderate offence; a banned face | Put outside; face banned at the turnstiles | He is outside again and needs another way in |
| Held | A steward gets a hand on him | `struggle`: 10% a heave (more on the gear; wired he shrugs them off 45% of the time) | None if he breaks free |
| Detention | Crime 2+, or on the pitch | 45 s in the stewards' cabin outside the ground; weapons and drugs go in a locker (they can be taken back); wait, bribe the warden, or walk out when he is away | His place inside, 45 s, maybe his gear. What he has already set up stays set up (not verified end to end) |
| Arrest | Police, crime 3+ | Ending "NICKED": the day is over | Back to the last checkpoint |
| Armed police | A killing seen, a body found, a stabbing | They arrive 40 s after the call, challenge, give 2.2 s, then shoot | Death: last checkpoint |
| Death | Health 100; a blow 12, weapon or horse 20, a shot 22, a bite 15 | Endings: shot, beaten, eaten by his own dog, "fell" | Last checkpoint |
| Heat | Rolls up everything above | Levels 0 to 5 (clear, noticed, caution, evasion, alert, armed): drives the music, the radar and one warning line | None |
| Security level | Each delayed kick-off | Stewards sharper, 0 to 5 | None |
| Men who fight back | 1 fan or local in 5 is a "scrapper" | Guard, then a swing; a counter in the swing puts him out | Health |
| Blown disguise | Misconduct seen in a uniform; colleagues close up | The uniform covers nothing for 4 minutes | Access |
| Later rounds only | Pat-downs (0.5, 0.75, 0.9), metal detectors, face cameras, staff pass, the penis detector; notoriety 0 to 3 carried from earlier matches | Harder entry | n/a |

**Disguises** (`roles.ts`): 14 roles in the table; Grozz can wear 7 that carry authority (steward hi-vis, police uniform, Lenny the Lion, referee kit, England kit, chef's whites, overalls), plus "a woman" (dress and wig) and "somebody's face". Changing clothes out of sight shakes a pursuit.

**Saves and checkpoints.** Three automatic checkpoints: arrival, admission, kick-off. A fourth at half-time only by menu choice. "Save on phone" and "Load save" in the menu. Loading a checkpoint re-rolls the match's random numbers. So the worst loss is the whole pre-match (back to arrival) if he dies or is arrested before getting in; after that, back to admission or kick-off.

**Losing the match.** Without a plan taken the football is free and England can lose: card "GOING HOME", the news in mourning. With powder in the HOME pipe, a bent referee or Grozz refereeing, the written match makes England win.

---

## 5. Items

Source: `src/core/items.ts` (80 definitions; Grozz has 16 pockets), `rules.ts SHOPS`, `game.ts` spawns.

| Group | Count | Which | Needed for |
|---|---|---|---|
| Pipe tokens | 7 | powder, mdma, rocket_tonic, sleepy_syrup, dodgy_electrolytes, ronson_filth, pint_filth | Todo 1 (any two) |
| Balls | 4 | ball_exploding, ball_magnetic, ball_chocolate, match_ball | Todo 2 (bought and loaded in one press: never carried) |
| Weapons | 10 | knife, hammer, wrench, brick, bottle, pint_glass, chair, corner_flag, pool_cue; rifle (later rounds only) | Todo 3 (any one of the first 9); combat |
| Credentials | 5 | ticket, press_pass, warrant_card, kit_card; staff_pass (later rounds only) | Getting in (any one, or none) |
| Uniforms and disguises | 12 | hivis, police_uniform, police_hat, ref_kit, kit_eng, kit_opp, mascot_suit, chef_whites, overalls, dress, wig, long_wig | Alternative ways in; the referee and twelfth-man routes |
| Looks (change the description) | 11 | mask, flat_cap, sunglasses, moustache, tracksuit, balaclava, shirt_eng, shirt_por; shirt_opp, shirt_bra, shirt_arg (not at this ground) | Shaking a pursuit |
| Food and drink | 3 | pint, pie, laxative | Health; the dog; spiking coolers and the urn |
| Tools and gadgets | 6 | radio, whistle, fart_can, flare, boot_bag, flask | Decoy, refereeing, clearing a crowd, the drugs test |
| Grisly | 3 | face, hands, censored_bar | Disguise; pawn value (£40, £25, £30) |
| Containers and fixtures | 12 | kit_hamper, bus_hold, bus_cab, police_box, lorry_cargo, cooler_home, cooler_away, tea_urn, laundry, locker; keg, kitbag (orphaned) | Hiding, spiking, loot |
| Orphaned odds and ends | 7 | wallet, bicycle, burner, betslip, parachute, tankard, magnet | Nothing: no spawn or stock found |

That is all 80. **Not obtainable at the quarter-final: 14** (rifle, staff_pass, shirt_bra, shirt_arg belong to later rounds; shirt_opp, keg, kitbag, wallet, bicycle, burner, betslip, parachute, tankard, magnet have no spawn or stock that I could find).

**The guided route needs 3 carried items** (powder, a second token, one weapon) and optionally a ticket. Everything else, about 60 obtainable items, belongs to routes nobody is pointed at, or is dressing-up.

Shops: 10 (`rules.ts SHOPS`): ticket office, merchandise stall, pub, concourse bar, Cash Kings (buys and sells), kiosk, charity shop, Dodgy Del, Army & Navy, Spliff Ricky. About 25 things on sale outside the ground at the start.

---

## 6. What is on the screen

Sources: `src/view/stadium.html` (DOM from line 1079), `src/view/stadium.ts` (`drawHud` about 6632-6917, `updatePlan` 1796, `say` 6917, `renderTicker` 6953, `hint` 6996, `chainStrap` 3231, `ruleCard` 3254, `toast` 8074, `toastTick` 8785, `newsEvents` 8666, `callTriggers` 8610, `playScene` 6104), `src/view/hands.ts`, `src/view/broadcast.ts`. Not looked at on a device: which of these overlap on a given frame I cannot say.

The code states a rule in many places, "one piece of writing at a time", and enforces it with dozens of special cases (a hint waits for a fight to end, a strap waits for the booth, a toast waits for a hint). The handover still lists "toasts over captions" as an open fault.

### 6a. Before the match (walking about)

**Always or usually up (about 12 controls):**
1. Score panel (ENG, score, POR; no clock outside).
2. The plan strip: "Four things to do today" with four chips for 10 s, then folded to "n/4" plus the current step in a few words; a "Next:" line that shows for 9 s on each new step. Tap it to repeat the line and toggle the arrow.
3. The arrow over his head (a setting, on by default).
4. Place name ("you shouldn't be here" when trespassing).
5. Money.
6. Health bar.
7. Radar box with a heat label and stars.
8. Zoom, Phone, Menu buttons.
9. Joystick (and tap-to-walk, tap a person for a ring, tap anything for a "what's that" card).
10. The big action button with a one-line "what this does" over it.
11. "..." (other options here), Instinct (hold), the fist (fight mode), the bag or hand slot.

**Appear by situation (about 25 more):** warning line (Being watched / A steward is coming / Being chased / Caught / Detained Ns / Out of sight), tracked-job line with distance, hurt vignette, fight edge, weapon button, Throw, dress button, Ronson's order bar (4 orders), "Another line" button, cocaine screen effect, "use on..." banner, referee bar (6 rulings), custody strip with a Wait button, status strips (IN THE LORRY, IN THE COACH HOLD, IN THE HAMPER, HIDDEN, GOT YOU), ticket scan card, fruit machine reels, penis detector card, glory hole view, drain view, pickpocket mini-game, destination boards on the lorry and coach, "OPEN m:ss" on gates, speech bubbles, his own muttered line, match-name intro card.

**Passing writing (9 kinds):** hint (2.6 s tips), toast (Bought / Given + item), tick toast (side job done +£, Found, FIXED, Number saved, unlock), chain strap ("xN" links of a chain reaction he started), rule card (a world rule the first time he triggers it), item card (first time he holds a kind of thing), room card (entering a building), idea chip (a new way in or way of getting at the match), strip line (READY / OFF / state names / TOGETHER / KICK-OFF).

**Sheets (about 20):** more, shop, bribe, report, loot, wardrobe (mirror), bag (items / wardrobe / ideas tabs), phone, ref-bribe tiers, phone targets, hunt pick, drinks machine, ball machine, pipe, side jobs, menu (Paused), Notebook, checkpoints, settings, playtest report. Betting and Kev's plan card exist but are never opened (`view/stadium.ts:800` has no caller).

**Cut-aways outside:** `playScene` (captioned camera beats, cut to 2.6 s at most unless "long"), about 19 `startCine` moments (Tally ho, Out of the tunnel, Pitch invader, Sparked, Up through the shower drain...), the pipes' pay-off (8.2 s, shown whole), ball arriving and launching, "MEANWHILE, INSIDE THE GROUND", the vat and beer-line cuts.

### 6b. During the match, from the seat

Sat down, the controls collapse to **one get-up button (two taps) and the speed buttons 1x 2x 4x** (owner, 5 Dec). Everything else below is display. **About 21 layers can appear:**

| # | Layer | Triggered by |
|---|---|---|
| 1 | Scoreboard and minute | Always |
| 2 | "Make England win" pill and its line | On change, 6 s; hushed while the booth is talking |
| 3 | State chips (`#fst`), up to 3 then "+N": WIRED, SLEEPY, LOST, SICK, UP FOR IT, LOVED UP, BENT REF, NO REF, YOU'RE REF, VAR... | Whatever states are on; tap one for its sentence |
| 4 | Strip line: state name and sentence (5.2 s), "TOGETHER" for a combination (6.5 s), READY/OFF | A state or combination starting |
| 5 | TV caption (names, "GOAL · NAME 51'") on the ticker's top row | The broadcast director's current shot |
| 6 | Commentary subtitle under it (two voices A and B; 6 s big, 4 s small) | The booth: 331 line banks, 1,171 recorded exchanges (`assets/audio/commentary.json`) |
| 7 | Tannoy line, same slot | 26 one-off announcements (`announcer.ts`) plus prank lines |
| 8 | The broadcast camera: cuts, push-ins, slow motion, two-man shots | 107 event cases ranked 0-5 (`football/present.ts`) |
| 9 | REPLAY badge and a slowed replay | Goal, killing, exploding ball |
| 10 | Letterbox bars and a cut-away caption | Scheme pay-off scenes, cause cam for stabbings (3.8 s) |
| 11 | Story-beat staging: managers on the touchline, speech bubbles | `story.ts` beats |
| 12 | The VAR room cut-away | A wired England man leaves to kill VAR (`football/varraid.ts`, `view/varroom.ts`) |
| 13 | Chain strap: "OFFICIAL DECISION" (ball in the net / no goal), "HALF-TIME" with three links, "xN" chains | Odd goals, half-time, anything he set off |
| 14 | Tick toasts: "FIXED: ...", side job paid, "Found: ..." | Fixes and jobs completing while he watches |
| 15 | Item / Given toasts | Rare when seated |
| 16 | Hints | "They've stopped the match...", "Control's sending an officer" and the like |
| 17 | Phone call card (pauses the game) | Kev rings 2.5 s after the half-time whistle (`callTriggers`) |
| 18 | Footballer card (stats, "how he is today") | Tapping a player from the seat |
| 19 | "SKIPPING HALF-TIME" / "SKIPPING TO KICK-OFF" strap | Automatic when seated |
| 20 | Heat warnings, hurt vignette | If security come for him in his seat |
| 21 | Crowd reaction, big-screen lines | Goals, pay-offs |

Then the ending: a finale staging (riot coda, death or arrest animation), the evening film, and a one-word card.

---

## 7. What can happen in a match

**The football itself** (`src/football/`, about 5,100 lines) is a seeded simulation that emits 60+ `fb_*` event types. The presentation director (`football/present.ts`) turns them into **about 144 distinct commentary cues in 107 event cases**, ranked 0 (colour) to 5 (goals and rulings). Both the booth and the camera go by that rank.

**Three layers sit on top of it:**

**(a) The written match** (`src/stadium/script.ts`): 15 beat kinds, played as one of 5 ladders depending on what has "taken". This is what the guided route produces.

| Ladder | When | Beats in order |
|---|---|---|
| pills | Powder went down the HOME pipe | punch, stamp, blade, red (the referee shows red and is killed), keeper (theirs runs for the tunnel), flee (all of them go), empty (England score into an empty net until four up), spite (two own goals "to rub it in"), whistle (early) |
| bent | Referee paid | foreign, gay, paedo (the crowd stone him), reds (the rest, one by one), empty, spite, whistle |
| pills + bent | Both | 12 beats |
| grozz | Grozz is the referee | walkout, empty, spite |
| pills + grozz | Both | punch, stamp, blade, rage, keeper, flee, empty, spite |

Each beat has a time limit (20 to 90 s) and a gap after it (3 to 12 s). Summed, the pills ladder may take up to 280 s plus 54 s of gaps; pills + bent up to 360 s plus 78 s. These are maxima, not typical times, but the match is 2 x 150 s. Between beats no player goes after another unless the script sends him (`script.ts:34-36`, `football/ai.ts`), and the view runs the clock on at speed.

**(b) Story beats** (`src/stadium/story.ts`): 11 kinds plus "gibs".

| Beat | Trigger |
|---|---|
| whistle2 | The referee is dead and his assistant has the whistle (second half) |
| pleas | Grozz's 2nd ball: their manager begs his players not to fall for it |
| mutiny | The 3rd ball: his players kick his head in |
| burgers | From 20% into the first half: the referee stops play to hand out McDonald's vouchers; two of them leave for a burger |
| flash | A goal by a wired side (75%): the scorer's shorts come down; the referee books him and is flattened |
| brains | A wired man after a head-stamp or gutting (60%, twice at most): "Mmm... brains!" |
| hugs, dance, comeout | A side on MDMA, in that order; the crowd boos |
| couple | No rules left (8 s into anarchy): two players, one from each side, on the halfway line, pixelated |
| invader | Something outrageous: a fan runs on; armed police shoot him or the players see to him (twice at most) |
| gibs | An exploding ball takes the nearest men with it |

**(c) Scheme pay-offs and emergent incidents** (built, each with its own events, commentary keys and often a cut-away): the pipes' pay-off; 3 kinds of ball; 11 kinds of preparation effect (springs, trampoline, celebrations into the crowd, tactics, tapes); 12 named state combinations (9 reachable); killings on the pitch by wired or armed players (stabbing, head-stamp, mutilation); referee killed, replaced, defied, bent; the VAR raid; a side running out of men (headcount, emergency keeper, forfeit); twelfth man; two referees arguing; a player arrested by a copper at a stoppage; streaker; pitch invasion; Ronson on the pitch; bomb or alarm stoppage; lights out; sprinklers; a second ball; substitutions, injuries; extra time and a penalty shoot-out.

**Framing devices:** replays (3 kinds: goal at 0.55 speed from 4.4 s before to 1.6 s after; killing at 0.42 to 0.45; the ball's blast at 0.4), cut-aways and close shots, reaction pushes, the tannoy, one phone call (Kev, at half-time), the half-time strap, two commentators plus a running "replay joke".

**Rough count: 26 authored beat kinds (15 written + 11 story), about 30 kinds of scheme or emergent incident, and about 144 commentary cues.**

**What limits how much plays.** There is **no cap per half**. The limits are spacing rules:
- Story: one beat at a time; nothing new for 20 s after a goal, killing or blast; the next beat no sooner than 8 s after the last ended and 18 to 30 s after it started; it waits up to 10 s for a lull; never at half-time or in a goal pause; never over a scheme pay-off. "brains" and "invader" twice at most.
- Story also stretches the clock (`breathe()`): x0 in a goal pause, x0.5 during a beat, x1.25 in routine play. So a "150 s" half takes longer in real time when a lot happens.
- Camera (`view/broadcast.ts`): one shot at a time; a shot gives way only to a higher rank; on for at least 2.5 s; then the ordinary wide picture for 6 s before anything but a goal takes it; one incident is one sequence.
- Replays (`view/stadium.ts:2376-2432`): one at a time; none within 12 s of the last unless a goal or the blast; a killing's replay waits for a story beat to finish; full goal replay only while their side has 5+ men and the margin is 4 or less, otherwise a short one; the replay joke 3 times a match.
- Booth (`football/booth.ts`): one voice at a time; a late line is dropped; no recording twice in a match.
- Written beats: the gaps above; a beat waits for a special ball to finish.

The handover's own list of what is still wrong after WP10e/f: the first half crowded by the simulation's own killings; no telegraphed shot before scripted beats; reaction shots rare; toasts over captions; a blast straight after another beat gets its lines late.

---

## 8. Combat

Sources: `src/stadium/combat.ts`, `coke.ts`, `maim.ts`, `blades.ts`, `knife.ts`, `dog.ts`, `vitals.ts`, `src/view/hands.ts`, `view/stadium.ts:146` (weapon blows).

**What it is.**
- **Fight mode**: a fist switch by the main button. On, the main button is a blow at whoever he is squared up to, a tap on anyone is a blow, holding keeps him swinging at the same man until he is down, then the next. It comes on by itself when blows are traded and goes off after 7 quiet seconds. No ring, no menu.
- **Blows**: punch (two put an ordinary man down), haymaker (hold), choke from behind (one blow, silent, nobody hears), counter (hit a "scrapper" during his swing). Toughness: ordinary 2, scrapper 4, steward 3, mounted 4, armed police 5. Knocked out for 50 s.
- **The fist decides the next move by itself**: on a man on the floor, the boot on his head if he is out cold; arm, then leg, then head if he is awake. Rhythm: swing 430 ms, snap 540 ms, stamp 1,150 ms.
- **Weapons (8 with their own animation, 500 to 680 ms)**: hammer, wrench, brick, bottle, pint glass, chair, pool cue, corner flag. Bricks, bottles and glasses are thrown at a man out of reach. A weapon blow counts triple.
- **Knife**: gut (he bleeds out in 6 s), throat from behind, down through the skull of a man on the floor; a plain stab kills in one. Then: take his face ("Become X"), cut off his hands.
- **Bodies**: go through pockets, take the uniform, drag, hide in a bin or cubicle, radio it in.
- **Cocaine, "ultra-violence"** (`coke.ts`): 4 lines a bag. A line makes him wired for 75 s (blows count double, damage taken x0.4, 45% chance of throwing off a steward's grab, easier struggle), and for the first 5 s the world runs at 0.4 speed while he does not: the fist reaches men 12 m off, every blow is the heavy one, it goes straight to the head, and each head adds 0.6 s up to 9 s. Then a 20 s comedown and an "Another line" button. Doing one in front of security is an offence. The same bag is the HOME pipe's token, so lines for him and lines for England come out of one supply.
- **Ronson** (`dog.ts`): untie him in the yard (he is Grozz's own; no offence). Four orders on a bar: Get (mauls whoever is picked), Guard (anyone who lays a hand on Grozz), Let off (whoever is nearest), Hunt (a meat pie, name anyone anywhere: he finds and kills them, and "nobody sees you send him"). He can also eat Grozz.
- **What comes back**: 1 fan in 5 fights back with a guard-and-swing rhythm; other fans sometimes swing once (35%); stewards grab rather than punch; a killing that is seen brings armed police in 40 s.

**Where the structure uses it.**

| Use | Required? |
|---|---|
| The guided four things | **No fighting at any step** |
| Being short of money | Optional: "rob a man you've flattened (high risk)" is one of three suggestions |
| Todo 3, a weapon | Optional: "or take one off somebody" |
| The side gate | One way in of 18: shift three stewards |
| Uniforms and faces | Taking them off people is how most disguises are got |
| Be the referee / remove the referee | Usually a killing, but Ronson, Brendan or a laxative do it without a blow from Grozz |
| Grasses, gropers, scrappers | Reactive |
| Side jobs | 5 of 22 pay for violence (flatten a steward, stamp on a head, set a dog on someone, flatten a groper, have somebody sorted); a sixth pays for losing the stewards after a chase |
| As the referee or the twelfth man | A sent-off man may attack him and is then "fair game" |
| During the match from the seat | None: he has one button |

So the system the owner likes best is **off the critical path, absent from the match itself, and the main thing the security ladder punishes**. Its only built-in "permission" moments are self-defence against a groper (`newsEvents`: "Self-defence. Nobody's arguing with that.") and a sent-off player who attacks Grozz the referee (`refmode.ts`: "fair game"), which the code explicitly makes no crime.

---

## 9. Structure in time

**Before the day.** A skippable opening film (`src/view/opening.ts`: Krunch News, the pint glass through the telly, Grozz at home, the coach). "Quick start" skips to the yard; a saved game can be resumed.

**Before kick-off.** Nominally 540 s (9 minutes) from getting off the coach (`view/stadium.ts:563`). In practice **there is no deadline**: the build-up runs down to 4 minutes before kick-off and then holds, with no cap (`layout.ts KO_HOLD = 240, KO_HOLD_MAX = Infinity`), until he is inside. No clock is shown outside. Once he is in: "KICK-OFF. Four minutes."; a "SKIP TO KICK-OFF" button; when guided and seated the wait is skipped automatically. Fans arrive every 45 s, then every 12 s in the last 3 minutes. Each thing that delays kick-off (teams missing, referee missing, pitch not clear, alarm, bomb) adds 45 s, up to 6 times.

**What forces the pace:** nothing outside. Inside, the four minutes; Spliff Ricky waits 60 s; the lorry and the coach leave on their own timetables; a wanted description lasts 300 s; custody 45 s. The only resource pressure is money.

**The match.** Two halves of 150 s of match clock at 1x (`game.ts:104`), a 75 s break that is skipped at 16x when he is seated, extra time (two periods of a third of a half) and penalties if level. The code comment gives "five and a half minutes with the stoppages"; story beats slow the clock, so real time is longer (not measured). Speeds 1x, 2x, 4x; his choice persists.

**After.** If the match finished (through or eliminated): the evening film (`src/view/evening.ts`, `stadium/aftermath.ts`): Krunch News (headline, Clive at the ground, the two worst things of the day from about 30 possible "facts", read as afterthoughts), the coach (he hears himself described; Shezleigh rings), and, if England are through, home, which is played: the front room, the shotgun on the sofa, the landing, the bedroom, and what he tells the kids (3 outcomes: watched, spared, shot). If he died or was arrested: a one-word card (BROWN BREAD, BATTERED, WRITTEN OFF, NICKED) with ways back. **There is no newspaper front page** any more (owner, 3 Dec, `view/stadium.ts:8968`), although `stadium/news.ts` still writes a headline.

**Across matches.** `campaign.ts`: three fixtures, `qf`, `sf`, `final`. After a win the game goes to "Pack your bag" (choose what to carry from what he came home with) and "Travel to the semi-final". Carried over: money, kept items, notoriety 0 to 3 (which bars his face and adds police), the home outcome (who is alive; a police helmet), and 14 unlockable starting items earned by side jobs. **So more than one match can be played, but only one ground is built**: the semi-final is the quarter-final mirrored left to right with the pub turned into a fan zone, the final is the quarter-final re-skinned, both with more checks at the gate. Docs: the roadmap lists the real Jungle Stadium (WP11) and Future Stadium (WP12) as not started, with the owner's rule not to expand until one stadium is right. Whether the two re-skins have been played recently I could not tell.

---

## Size of the choice space at minute one

A new player, first frame, in the pub yard with £50 and nothing locked:

| Question | Number | How counted |
|---|---|---|
| Places he can walk into with no gate | **16** | The 16 public areas: the whole outside strip, 184 m wide. Two more outside are staff areas (the stewards' cabin behind its own door, the team hotel) |
| Further places one decision away | **30** | 14 ticket, 2 pitch, 14 staff or restricted; reachable by any of 18 ways in |
| Ways into the stadium open now | **18** | Section 1. None needs unlocking; 2 are signposted (Del's ticket, the lorry) |
| Things in the first frame | **4** | Drinks machine, ball machine, Ronson, the beer lorry |
| Controls on the HUD | **about 12** | Joystick, big button, "...", Instinct, fist, bag, phone, menu, zoom, the plan strip, plus tap-to-walk and tap-anything |
| Live verbs | **72** of 90 | Section 2. Perhaps 15 to 20 are on offer in the yard itself before he moves (untie the dog, use either machine, hide in the lorry, pick up, hit / rob / talk to / pickpocket / give to anyone near, phone, bag, wardrobe) |
| People to tap | **about 50 at the start, rising** | About 20 named staff outside, 26 locals, fans arriving up to 64 outside. Each opens a ring of 3 to 8 actions |
| Shops | **7 outside, about 25 things on sale** | Ticket office, merchandise stall, pub, Cash Kings, charity shop, Dodgy Del, Army & Navy. Plus 2 inside (concourse bar, kiosk) and Ricky by phone |
| Phone entries | **4** (the Ref has 4 price tiers) | 2 more to learn |
| Side jobs listed in the menu | **22** | 5 impossible at this ground |
| Routes for interfering with the match, open now | **about 20** | Section 3 |
| Individual interference levers | **about 80** | 14 pipe-and-token pairs, 9 weapons to send, 3 balls, 4 referee prices and 3 other referee routes, 5 ways to remove him, twelfth man, drugs test, 22 preparation slots, 6 match rigs (the tannoy alone has 12 lines), 3 bomb threats, 5 alarm points, streak, coach, coolers |
| Of those, signposted | **4** | The strip's four chips |
| What the guide asks of him before it points him at a seat | **3 errands, 4 to 12 actions, £60 to £169** | Section 3a |
| Deadline | **none** | Kick-off waits for him |

---

## What I could not tell, and loose ends

- I did not run the game. Every "appears", "up to" and layer count is from code; overlaps on a real frame are not verified.
- Real-time length of a typical guided first play and of a typical match: not measured.
- The effect of tampering with their coach on the football; which windows lead inside; whether `headin` has its own button: not traced.
- LATE and WRONG KIT states: no writer found by search; I did not read every line of `fstates.ts`.
- Whether detention undoes anything already set up: I believe not (I saw nothing in `security.ts holdInCabin` that touches match states or scheme variables), but this was not verified end to end.
- `docs/GAME_DESIGN_BIBLE.md`, `DECISION_LOG.md` and `CRITIC_LOG.md` were not read; nothing here relies on them.
- Possible stale pieces worth a decision either way: the "stretcher" lead, Kev's plan card (`guide.ts PLANS`, `openPlanCard`), betting (`betting.ts`, `#betBtn`), roofs and ladders (`roofs.ts`), driving (`cars.ts`, `drive3d.ts`, behind "extras"), the rifle and scope, the parachute, 14 item definitions, 3 state combinations, 5 side jobs.
