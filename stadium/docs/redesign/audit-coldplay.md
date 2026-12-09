# Cold play: Quest of Glory as a stranger (9 Dec build)

Independent critic, frames and logs only. No source read, nothing in the repository edited.

## What I saw, and what I did not

Filmed by me on this build (emulated iPhone 13, 390x664, no sound):

| Film | Folder | What it is |
|---|---|---|
| Guided route, start to seat | `qa-out/stage1-cold-3d/` (71 frames) | A scripted player doing exactly what the Next line says |
| Stranger who ignores the guide | `qa-out/wander-3d/` (63 frames); scenario at `tools/qa/scenarios/wander.json` | Walks north to the ground, presses the big red button wherever it offers something, sits |
| Combat | `qa-out/fight-film-3d/` (593 film frames at 12 a second, `film/NNNN.png`) | One man, seven presses; then the fist held 7 s in a ring of six |
| First 40 s only | `qa-out/cold-run-3d/` (18 frames) | `cold-run.json` no longer matches the build: it loops opening and closing the drinks-machine sheet. I stopped it. Its partial frames overwrote the older folder |

Used as given: `qa-out/breathe-watch-3d/` (294 frames, a whole match from the seat).

Not seen: the intro, the evening after the match, a defeat, an arrest, the lorry way in, any fixture after Portugal, half-time played by hand, anything on a real phone, any audio. In `breathe-watch` the player's set-up (pills, weapons, three balls) was injected by the script, so that film shows a fully rigged match, not what a typical first-timer would earn. The fight film teleports men next to Grozz and moves the police away. My wanderer walks by the QA tool's walk step, not a thumb.

---

## 1. The first five minutes

### The opening screen (`stage1-cold-3d/frames/001-01-start.png`, `wander-3d/frames/001-w00-start.png`)

Counted from the page at t=6 s (`wander-3d/steps.log`, first probe):

- **8 buttons**: plan panel, zoom, menu (red badge "1"), eye, FISTS, the round fist, "...", PICK UP.
- **13 pieces of text**: ENG / 0-0 / POR, four job names (SPIKE BOTH, A CRAZY BALL, ARM ENGLAND, SIT & WATCH), a three-line Next sentence, £50, magnifier "1", FISTS, "...", PICK UP.
- **4 things the big button could do** within reach: pick up a pint glass, talk to Gaz, use the drinks machine, take down Gaz.
- In the world: a yellow arrow pointing left, a ring with a pint icon, a lorry, a dog, a mounted policeman, two machines with signs, five people. Speech bubbles start at once (`cold-run-3d/frames/005`: two bubbles overlapping, "You've got your own postcode, you" and "That hose fills the kegs…").

The Next sentence is 24 words and contains two products, two prices, two teams, a person and a place: "Spliff Ricky sells powder (£30) for England and pills (£20) for Portugal. His number's on the wall of the pub bogs." It never says why. Nothing on the first screen says "get into the stadium" or "make England win"; the stranger meets four job titles before he meets the goal. After about 10 s the panel collapses to "0/4 SPIKE BOTH ▸ Ricky's number: pub bogs" (`002-02-arrow-on.png`), which is better, but a toast "Tap anything to see what it is" appears at the same moment.

The big red button on the first screen says PICK UP (a pint glass). That is the first thing a stranger will press, and it has nothing to do with the Next line.

### When does he know what to do?

If he reads the collapsed line and follows the arrow: about 10 to 15 s. The arrow and the line are clear enough to walk on (`003-t12`, `004-03-number`).

But the first job is a five-stage errand before anything happens: walk to the pub toilets, notice a new phone button has appeared in the top bar (`004-03-number.png`; nothing points at it), ring, wait for Ricky, open a shop with **five products and five paragraphs** (`008-05-ricky.png`), buy two, walk back to where he started, open the drinks machine sheet with **two pipes, four "Put in" buttons and a weapon row** (`015-08-plant-sheet.png`), then a second sheet asking how many lines out of four (`017-09-dose.png`). That is 3 sheets and about 12 taps before the first consequence.

### When is the first fun?

Guided: about 60 s for a perfect bot (`019-10-home-done.png`, "MEANWHILE: ENGLAND'S DRINKS", then the WIRED badge at `020-t63-chain.png`). That cut-away is the first payoff and it is good. A human reading the shop text will take two to three minutes to get there.

Unguided: the wanderer's first laugh was pulling the bunting down at 45 s (`wander-3d/frames/011-w03-north1.png` to `013`). See below; it is the best thing I saw before the match and the game did not tell him what he had done.

### The run that ignores the route (`wander-3d`)

He walks toward the stadium, as anyone who has played GTA would.

- The arrow keeps pointing back at the pub and the line keeps saying "Ricky's number: pub bogs" all the way (`008` to `018`). The game never adapts to where he is going.
- The big button offers, in order: OFFER MONEY to a stranger (a sheet with £10/£20/£50 and "They might take it. They might not.", `009`), PICKPOCKET (`010`), PULL THE BUNTING DOWN (`011`), TALK to a steward (`015`).
- He presses PULL THE BUNTING DOWN. The log shows a four-link chain: bunting down, the steward leaves his turnstile to gather it, the turnstile is left free-wheeling, a fan goes full length over it. On screen he gets a small banner "×4 CLIVE GOES FULL LENGTH OVER IT" and a BEING WATCHED tag (`012-t46-chain.png`). The part that matters, an unguarded turnstile, is never shown or said.
- A steward shouts "Oi! Stop right there!", frisks him (`018-t58-caught.png`), and four seconds later he is inside with +£20 and "0/4 SPIKE BOTH ▸ Find a seat" (`019-w05-north3.png`). **He got into the ground 62 s after starting, by accident, with none of the four jobs done**, and the game paid him for it.
- He presses SIT DOWN (`022`), and the game immediately skips to kick-off (`023`, "SKIPPING TO KICK-OFF"). The preparation phase is over without his knowing it existed.
- The match he then watches is **0-0 at half-time with almost nothing in it** (`wander-3d/sheet-2.png`, `sheet-3.png`, frames `031` to `061`): about 140 s of ordinary football, 18 commentary lines, one authored gag (the free-burger announcement, `038` to `042`). During it he is interrupted by Ricky phoning him (`032`, covering the screen), two "HEARD: THE BEER LORRY" cards (`036`, `037`), a banner "The fourth official isn't counting just now" (`042`), and a bubble about the referee's tea (`061`): clues to plans he has never heard of. The pause menu tells him "TWELFTH MAN: under way. Next: Put on the England playing kit, from their dressing room" (`062-w90-menu.png`).

So the most natural first move leads, in about a minute, to the dullest version of the game, and nothing says "you came in empty-handed, go back out". LEAVE YOUR SEAT is offered, but with a warning that he will miss what happens.

### Where a stranger stalls or gives up

1. Second 0 to 15: reading the 24-word sentence and four job titles.
2. At the toilet wall: the phone button appears silently in the top bar (`004`).
3. In Ricky's shop: five products, £50, and the right answer is to spend all of it (`008`).
4. At the drinks machine: which pipe, which powder, how many lines (`015`, `017`).
5. Right after the two pipes: "£60 short for a crazy ball. Boot the fruit machine in the pub, pick a pocket (low risk), or rob a man you've flattened (high risk)" (`028-t92`). He is skint, and the next job starts with three ways of getting money and a timing bar mini-game (`030-15-dip0.png`).
6. Or he never does any of it, because he walked to the ground.

---

## 2. From the start to the seat (guided, `stage1-cold-3d/steps.log`)

A bot with no hesitation sat down at 269 s of game time. My guess for a human first-timer is 8 to 12 minutes.

| # | Step | Clear from the screen? | Knowledge he lacks |
|---|---|---|---|
| 1 | Walk to the pub toilets | Yes, arrow | Why |
| 2 | Open the phone, ring Ricky | Half | That a phone button has appeared; it is not the red button |
| 3 | Wait; Ricky walks in | Yes (`007`) | |
| 4 | Buy powder and pills | Half; five items | That the line wants both and they cost exactly his £50 |
| 5 | Walk back to the drinks machine | Yes | |
| 6 | Powder in HOME, choose 1 to 4 lines | Sheet is busy (`015`, `017`) | What the dose changes |
| 7 | Cut-away: England's drinks | Good (`019`) | |
| 8 | Open it again, pills in VISITORS | Yes | That the sheet shut after one pipe |
| 9 | Cut-away: Portugal's drinks | Good (`025`, `026`) | |
| 10 | Get £60: kick the fruit machine | Yes (`028`, `029`) | |
| 11 | Pickpocket, timing bar, twice | Appears from nowhere (`030`) | Who to stand next to; he is caught and warned by a mounted policeman, WANTED flashes (`031`, `032`) |
| 12 | Ball machine: choose 1 of 3 balls | Yes (`036`) | Only the £60 one is affordable; the lever below says "PULL THE LEVER (NOTHING IN IT)" |
| 13 | Drinks machine a third time: send the pint glass | The line says so (`039`) | That the glass he picked up in second 5 is "a weapon" |
| 14 | The line says "wait in the yard for the beer lorry", then changes to "buy a ticket off Dodgy Del, £45" when money allows (`042` to `044`) | Contradictory | Which way in is meant |
| 15 | Pickpocket three more times | | |
| 16 | Buy the ticket (`045`) | Yes | |
| 17 | Turnstile; a steward frisks him under a WANTED poster of himself (`049`) | Works | Whether the frisk matters |
| 18 | Find a seat, SIT DOWN (`056`, `057`) | Yes | |
| 19 | SKIP TO KICK-OFF | Yes | |

About 22 player actions (the log counts 23), 6 sheet openings, 5 pickpocket attempts, 11 purchasable things across three shops, 3 visits to the same machine. The route costs £155 and he starts with £50, so the guided path **requires** five thefts.

The log also recorded **13 clues** during this run (`scheme_clue` in `events.jsonl`): the spare kit, tipping off a copper, the referee's ex-wives and boat, bent officials, the fourth official counting heads. None belong to the four jobs. They show as the red badge climbing on the menu button and as HEARD cards (`046-t187`).

Decisions that were genuinely his: how many lines; which ball. Everything else was following.

---

## 3. The match from the seat (`breathe-watch-3d`)

It runs 430 s of real time at 1x (t=540 to 970): a first half of 260 s, half-time 77 s, a second half of 93 s. Final score 8-2.

### How much happens

Counted from `events.jsonl`:

| Real minute | Commentary lines | Story and state events | Kills and stamps | Goals | Men removed |
|---|---|---|---|---|---|
| 1 | 10 | 8 | 4 | 0 | 1 |
| 2 | 13 | 10 | 7 | 1 | 2 |
| 3 | 13 | 5 | 0 | 1 | 1 |
| 4 | 16 | 6 | 5 | 2 | 2 |
| 5 | 6 | 2 | 0 | 1 | 0 |
| 6 (half-time) | 10 | 2 | 0 | 1 | 0 |
| 7 | 10 | 7 | 0 | 4 | 7 |

Totals: 81 commentary lines (one every 5 s), 10 goals, 13 men removed, 5 killings (two Portuguese players, the referee, a player blown up, Portugal's manager), 11 replays, and at least 12 distinct set pieces: punch, stamp, Portugal dancing, hammer killing, referee killed, the kiss, exploding ball, keeper flees, manager begs, mutiny, burger walk-off, flash at the linesman, hammer on the second referee, the whole side fleeing, two spiteful own goals.

The worst stretch is t=716 to 757 (`141` to `173`): penalty, goal, replay, the mutiny and the manager's death, a fourth goal, another replay. That is **two goals, two replays and a murder in 41 seconds**, and the picture changes roughly every 2 to 3 s (dugout, goal net, huddle, replay, dugout, blood, stand, pitch, dugout, net, replay, huddle, stand).

### Layers of writing at the worst moments

The permanent furniture is already 9 items: score, clock, £70, magnifier, phone, menu with a coloured badge, "⚽ ENGLAND WIN" strip, the ENG WIRED and POR LOVED UP tags, three speed buttons, LEAVE YOUR SEAT. On top of that:

- `035-t555`, `036-t558`, `038-t562`: three red explainer banners in 7 s (WIRED, TOGETHER, LOVED UP), one fading through the next at `037-t560`, plus a floating "★ Bacalhau" name tag. 12 pieces of writing; nothing has happened on the pitch yet.
- `027-t540`: at kick-off, a three-line objective, a red THE JOB card under it, a hint box, and SIT DOWN.
- `048-t582`, `083-t628`, `156-t734`: yellow caption plus a white commentary line plus the tags. These are the readable ones.
- `087-t635`, `111-t671`, `188-t783`: a green "✓ FIXED…" banner arrives over a wide shot 10 to 15 s after the thing it refers to.
- `202-t813`: half-time opens with "Someone's called the armed police. You've got about forty seconds." over "SKIPPING HALF-TIME tap to stop". Nothing follows from it on screen.
- `209-t856`: a speech bubble ("Thirty quid. Up a kit man's nose.") printed on top of Ken's commentary box, with black bars.
- `213-t864`: a red READY card, "A Random Drugs Test. Their number ten's led off in his boots. Put it on the wrong man and it's one of ours." Three sentences about something off-screen.
- `214` to `217`: "Kev Coach is calling", a phone covering the pitch for four frames.

The project's own metric says a median of 0 and a maximum of 2 pieces of text (`metrics.md`). It is evidently not counting the top bar, tags, captions and banners. By eye it is never fewer than 9 and peaks at 12 to 14.

### What he caused versus what just happened

This is the weakest part.

- The only direct attribution is one line, "England have drunk your powder" (`034-t553`), and the two small tags.
- The captions name footballers nobody knows: "RASHBROOK STAMPS ON DIASPORA'S HEAD" (`046`), "STONEHOUSE CAVES IN FELISBERTO'S HEAD" (`065`), "RAMOSA STAMPS ON TREMOÇO'S HEAD" (`155`). Which side is which is carried only by shirt colour. None says "with the hammer you sent" or "on your powder".
- The "FIXED, YOUR WAY" banners claim credit he has not earned. "FIXED, YOUR WAY: THEIR NUMBER 10" (`188`) follows the free-burger announcement, and that same announcement fired in my wanderer's match, where nothing at all had been set up (`wander-3d/frames/038` to `042`; the log has `story_burgers` and `fix_done` there too). So at least one "your way" is simply scheduled.
- THE JOB ("Their number 10 is running the game. Stop him", `027`) appears once, faintly, and is never referred to again until that banner.
- With 8-2 on the board the result stops mattering by the third goal. The four second-half goals come in 65 s (`232`, `244`, `260`, then own goals at `268` and `276`).

Each close-up is understandable on its own. The wide shots between them are not: 22 dots, blood pools and a name tag (`100-t661`, `121-t692`).

### The best moments, and what they share

1. **The first stamp**, `045` to `048`, then Ken: "The replay, if you can bear it. I can't. I'm watching it anyway." (`054`).
2. **The referee**, `079` to `085`: "STONEHOUSE TAKES A HAMMER TO THE REFEREE", a cut to England's manager standing motionless at the dugout, then "New referee. The linesman. He's looking at the man who did it." / "And the man who did it is looking at him. I wouldn't, son." (`089` to `094`).
3. **The kiss**, `094` to `098`: two loved-up Portuguese in the centre circle, and "After everything they've cheered today. That's what they boo."
4. **The mutiny**, `153` to `162`: Portugal's manager alone at his dugout, three of his own players arrive, "RAMOSA STAMPS ON TREMOÇO'S HEAD", "I've never seen a dressing room lost so literally."
5. **The burger walk-off**, `179` to `191`: play halted for a sponsor, two players walk up the aisle past PLAYERS AND OFFICIALS ONLY.
6. **The whole side legging it**, `252` to `260`: "Two in the tunnel, six on the coach. Tactically, that's a new one," then a goal into an empty net.
7. **The ending**, `288` to `294`: black bars, one subtitle at a time, "Get your fucking tits out!"

What they have in common: one subject held in close-up for 6 to 10 s; exactly one yellow caption saying who did what to whom; then one deadpan line from the commentators after it, not during it; and a reaction shot (the manager, the stand). Each escalates something already established. The letterboxed ending is the cleanest staging in the game because the whole HUD is gone. The clutter is everything between these moments, and the fact that seven of them plus ten goals are packed into seven minutes.

---

## 4. Combat (`fight-film-3d`)

What makes it feel good, from the film:

- **One button, and it renames itself to the next blow.** TALK becomes STAMP ON MICK becomes SWING becomes HIT DARREN (`film/0180.png`, `0200.png`, and frames around `0400`). The rule "every action says what it does" is at its best here.
- **Speed.** One press knocks a man flat; the next bursts his head. The log has knockout at 4.88 s and the head gone at 5.88 s. In the ring, punch to burst was 0.11 s (23.67 to 23.78). Three dead in 7 s of holding.
- **Feedback on every layer.** A red frame round the whole screen while fighting; the fist button turns yellow; a red triangle over the next victim; a burst of blood squares and a pool that stays for the rest of the session (still there in `0520`); money ticks up as he robs them (£50, £60, £90).
- **Grozz talks.** "Night night, sweetheart." "That's goin' in the scrapbook!" "Shhh. Sleep tight, sunshine." "'E's dribblin'! Look, 'e's dribblin'!" A different line per kill.
- **The world reacts.** "I saw that! I'm getting security!", "Get in! Do him again!", "I'm not getting involved." All in the log within a second of the blow.

What gets in its way: in the melee a TANNOY panel and a "HEARD: A DEAD MAN'S FACE" card sit across the middle of the fight (`film/0405` to `0420`), and the stamp is two or three film frames long, easy to miss.

**How much fighting is on the normal route to the seat: none.** `stage1-cold-3d/events.jsonl` has no `struck` and no `knockout` by the player. The guide mentions violence once, as the "high risk" way to get money (`028`). The wanderer did not fight either. The thing the owner says feels amazing is not on either path.

---

## 5. Verdict for a redesign

### Keep exactly as it is (ranked)

1. **Combat**: the one self-renaming button, the speed, the stamp, Grozz's lines, the lasting blood.
2. **The staged close-up with one caption and one commentator line after it** (the seven moments above), and Gavin and Ken's writing generally.
3. **The cut-away after you tamper** ("MEANWHILE: ENGLAND'S DRINKS", `stage1-cold-3d/frames/019`, `025`, `026`): act, then immediately see it land. This is the "fucking with the match" loop in its purest form.
4. **The letterboxed ending** (`breathe-watch-3d/frames/288` to `294`).
5. **The look of the street and the pub**, and the insults from passers-by.
6. **The one-line collapsed objective with the arrow** ("0/4 SPIKE BOTH ▸ Powder in the HOME pipe"), as a format.

### Good but buried or badly sequenced (ranked)

1. **Fighting is absent from the main route.** The best-feeling verb should be how the first money is made, or how the first door is opened.
2. **The first tamper is 3 sheets and 12 taps away.** The pipes are right next to where he starts (`001`); the powder is a walk, a phone call, a wait and a shop away. Put the first bag in his pocket.
3. **The bunting chain** (`wander-3d/frames/011` to `019`). A superb sandbox consequence that the player cannot see. Show the steward leaving and the empty turnstile.
4. **The match's set pieces all fire in one match.** Seven great scenes in seven minutes cheapen each other. Two or three per match, each tied to one thing he did, would land harder and leave something for Brazil and Argentina.
5. **Attribution.** Captions should say whose doing it was ("your hammer", "on your powder") in place of two unknown surnames.
6. **Sitting down ends preparation** without saying so, and getting in is possible, and rewarded, with nothing done.
7. **The four jobs are presented at once as four titles.** One at a time, each paid off in the match before the next is taught, would be a campaign.
8. **THE JOB card** (stop their number 10) is a good single target that appears once and is forgotten.
9. **Money.** The guided route needs £155 from a £50 start. The shortfall is a fine reason to hit someone; at present it is a reason to play a timing bar five times.

### Noise a new player would never miss (ranked)

1. HEARD cards, the magnifier counter, the notebook and the climbing menu badge: 13 clues in the guided run, all for plans he is not on.
2. Phone calls during the match (`breathe-watch` `214` to `217`, `wander` `032`).
3. The explainer banners at kick-off (WIRED, TOGETHER, LOVED UP in 7 s) and the READY / FIXED / NEWS banners over wide shots.
4. Half-time as played here: armed-police warning, tannoy, a bubble over the commentary, a drugs-test card (`202` to `213`).
5. Replays of goals. Eleven replays is too many; keep them for killings.
6. Goals five to ten, and the two spite own goals.
7. The dose question (1 to 4 lines) and the three other items in Ricky's shop on a first visit.
8. OFFER MONEY to strangers as a main-button default (`wander` `009`), "Tap anything to see what it is", the eye button, the bag button, the 1x/2x/4x strip on a seven-minute match.
9. The floating "★ Bacalhau" tag and the money counter during the match.
10. "PULL THE LEVER (NOTHING IN IT)" and the three-slot lever queue on a first visit.

### Where I wanted the game to simply tell me where to go next

- **Second 0.** One sentence: get in there, and here is the one thing to do first. Not four job names.
- **At the toilet wall**, when the phone button appeared in the corner.
- **When I walked away from the arrow toward the stadium.** The arrow should have followed my intent ("the ground's that way; you've nothing to hurt them with yet") or stopped me at the gate.
- **After each cut-away**, when I was back at the machine with £0 and a sentence offering three ways to get money.
- **When the line changed from "wait for the beer lorry" to "buy a ticket off Del"** (`042` to `044`).
- **Inside the turnstile**, before SIT DOWN: tell me this ends preparation, and what I am carrying in.
- **In the seat at 0-0 with nothing set up** (`wander` `031` onward): tell me to get up and where to go. Instead Ricky rang.
- **At half-time**: one instruction, or none. I got four banners and a phone call.
