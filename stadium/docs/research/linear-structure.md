# Linear structure: evidence and patterns for the redesign

Research note (Dec 2026) for the redesign that follows the owner's verdict: the openness overwhelms and the
match cut-aways are cluttered, but interfering with the match, the combat and the cutscenes themselves are
worth keeping. This note collects how other games put a line through a sandbox. It extends
`../research-sandbox.md` (density, access, combat), `../review-hitman.md` (Hitman's loop against ours),
`comic-timing.md` and `broadcast-direction.md` (how one beat is paced and shot), and cites them where they
already answer something. It does not audit our game.

**How to read the sources.** A plain link is a page I opened and read. A link marked † is one I could not
open (blocked or truncated); what I say about it comes from a search summary or from someone quoting it, so
treat the wording as approximate. "From play" means my own knowledge of the game with no source checked.
"(target)" marks a number that is my design target derived from the sources, not a sourced figure.
Section 8 lists what I could not find.

---

## 0. Verdict in one paragraph

The games that make a sandbox manageable for a newcomer all do the same three things. They run a **line**
through it: one job at a time, given by a person, with one sentence on screen. They keep the **freedom
inside the job** (how you do it, not what to do next). And they **pay each job off once**, with a single
moment that has the whole screen. The closest existing shape to "prepare, then the match" is the GTA V
heist: a board, a choice of approach, two or three short setup missions, and a finale that visibly uses
each setup and ends on an itemised bill. The closest precedent for the owner's verdict itself is *Thank
Goodness You're Here!*, a British comedy game that began as an open town, watched playtesters do laps and
miss the jokes, and "put the whole thing on rails". Hitman's makers found the same in user research
("players had fun, but ... the learning curve was way too steep") and answered with a guided first run and
guidance that can be switched off. In every prepare-then-watch game the watch phase is short (five seconds
to about a minute per resolution), the player starts it, it shows one cause at a time, and it says which
of your choices did what. The traps are as consistent: missions that fail you for improvising, tutorials
that talk while you are under pressure, spectacle you cannot skip, and rails so tight that the toy is gone.

---

## 1. How GTA structures play

### 1.1 The shape of one mission

**Pattern.** A named person at a marked place gives one job. A short cutscene states it. You travel while
the characters talk. There is one action sequence, an exit, and a pass card with the reward. Throughout
there is one line of instruction on screen, replaced when the step is done, with its key noun coloured to
match one blip on the radar (from play). The series wiki describes the same frame: jobs come from contacts
in person or by pager, phone, text or email; passing shows a "Mission Passed" card with the reward; failing
any objective ends the mission at once ([gta.wiki, Missions](https://gta.wiki/w/Missions)).

**The world is open; the mission is a corridor.** Leslie Benzies described GTA V's character switch as the
thing that links free roaming to the linear missions: players can "explore the whole map without having to
worry about the long drive back"
([Wikipedia, Development of GTA V](https://en.wikipedia.org/wiki/Development_of_Grand_Theft_Auto_V)). The
city is where you are between jobs. Inside a job the route is authored.

**Here.** A job is one interference (the urn, the ball machine, the referee). Its giver is one of the cast
at a fixed spot. The yard, street and pub stay walkable, but during a job only that job's things invite a
tap, and one sentence says what to do. This also satisfies two existing rules: one piece of writing in the
world at a time, and no step lists.

### 1.2 How the series teaches

- **GTA 1 and 2** teach nothing: "immediate control", roam, pick up a ringing phone
  ([gta.wiki, First Mission](https://gta.wiki/w/First_Mission)).
- **GTA III** opens with a tutorial of very basic targets (get in a car, drive to the safehouse), then
  "Luigi's Girls" (drive, collect, deliver). Benzies called the first mission a training exercise for the
  controls and the city ([gta.wiki, First Mission](https://gta.wiki/w/First_Mission);
  [TCRF, GTA III](https://tcrf.net/Grand_Theft_Auto_III)†). The map also opens in stages. A design review
  calls gradual areas "an ideal way to teach the player", but says the city was still too large to learn
  from landmarks, and warns: "If we frustrate players early, they may never come back"
  ([Game Developer, Design Lesson 101](https://www.gamedeveloper.com/design/design-lesson-101-i-grand-theft-auto-iii-i-)).
- **San Andreas** starts with a single short ride home
  ([gta.wiki, First Mission](https://gta.wiki/w/First_Mission)), and **GTA IV** with one drive to the flat
  (from play).
- **Chinatown Wars** folds basic training on the two screens into its first mission (same source).
- **GTA V is the counter-example.** Shamus Young: an early chase asks you to drive, shoot and learn three
  buttons from timed text in a corner while the mission can fail, a "level of complexity completely
  inappropriate for the opening of the game". The player fails because "you have no idea what you're
  supposed to be doing", and "Repetition is the enemy of both comedy and drama". He contrasts Batman:
  Arkham, which teaches one move at a time with short prompts
  ([The Escapist](https://www.escapistmagazine.com/?p=58312)).

**Here.** The first job teaches one verb and can barely be failed. No instruction appears while a steward
is chasing Grozz.

### 1.3 Failing, retrying, skipping

The series spent twenty years removing the walk back
([gta.wiki, Missions](https://gta.wiki/w/Missions); [gta.wiki, Trip Skip](https://gta.wiki/w/Trip_Skip)):

| Game | What it added |
|---|---|
| GTA III | Fail, then go back to the giver and drive it all again. |
| Vice City | A taxi appears after a failed mission and takes you back to the marker. |
| San Andreas | Trip Skip: on a retry, skip a journey you have already made ("Later that day..."). |
| GTA IV | A prompt on the phone offers the retry. |
| Later games | A fail screen with "retry from the last checkpoint". |
| The Ballad of Gay Tony | A gold-medal checklist on the pass card. |
| GTA V | Bronze, silver and gold tiers, and an offer to skip a section you have failed three times. |
| Chinatown Wars | The first GTA to let you replay any finished mission for a better score or time, from a noticeboard in the safehouse ([GameSpot review](https://gamespot.com/reviews/grand-theft-auto-chinatown-wars-review/1900-6237360/)†; [VideoGamer review](https://www.videogamer.com/?p=163488)†). |

**Here.** A failed job restarts at its last checkpoint in under two seconds, with the walk skipped
(`review-hitman.md` priority 5 already asks for this on the arrest card). A job failed three times offers
"sod it" (skip, with a worse version of the payoff). Finished jobs replay from one place.

### 1.4 The wanted level as the only consequence system

**Pattern.** One meter of stars answers every kind of misbehaviour, and each star escalates the response.
It was there in 1997: crime raises your notoriety with the police, and arrest takes your equipment and
halves your multiplier
([Wikipedia, GTA 1997](https://en.wikipedia.org/wiki/Grand_Theft_Auto_(video_game))). Chinatown Wars turned
losing the stars into play: you shed one star for each police car you wreck
([Wikipedia, Chinatown Wars](https://en.wikipedia.org/wiki/Grand_Theft_Auto:_Chinatown_Wars)). Bully is the
same meter in a school, with prefects ([Wikipedia, Bully](https://en.wikipedia.org/wiki/Bully_(video_game))).
A Rockstar executive said of the newest version that it exists so players "feel the seriousness of your
actions", and that it took many iterations because the police were "too easy or too hard"
([TechRadar](https://techradar.com/gaming/gta-6-dev-says-rockstar-designed-the-wanted-system-so-players-feel-the-seriousness-of-your-actions-complete-with-competent-pursuit-behaviours-at-times-we-use-unfit-cop-types-that-are-easy-to-get-away-from-who-might-give-up-when-chasing-you)†).

**Here.** No new rule is needed. The existing attention and custody rules can be *shown* as one meter the
player already understands from GTA, with one way to shed it that is itself fun (a fight, a disguise, a
run). `review-hitman.md` section 5 describes the present heat ladder; this is its presentation.

### 1.5 The top-down games, and GTA on a phone

- **GTA (1997).** Six levels unlocked in order. Each has a target score (1,000,000 first). Jobs come from
  ringing phone boxes, in any order; finishing one raises a multiplier and unlocks harder ones; failing one
  can lock others out. Mayhem also scores, lives are limited, and the player is free to ignore the jobs
  altogether. It began as a cops game, and "nobody wants to be the cop"
  ([Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_(video_game))). So even the freest GTA was a
  **level with a number to hit**, and the jobs were the efficient way to hit it.
- **GTA 2.** The same target score per level, plus gangs: work for one and its rivals lock you out and turn
  hostile. Phones are colour-coded by difficulty. Saving costs points
  ([Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto_2); [gta.wiki, Respect](https://gta.wiki/w/Respect)†).
- **Chinatown Wars (DS 2009, later iOS and Android).** An angled, rotatable camera chosen for a small
  screen. The touch screen is the PDA (map, GPS, messages) and a set of ten-second minigames: a screwdriver
  in an old ignition, hot-wiring, a hacking game for new cars
  ([Wikipedia](https://en.wikipedia.org/wiki/Grand_Theft_Auto:_Chinatown_Wars)). Rockstar Leeds: "Everywhere
  it felt right to use the touch screen, we've done so"
  ([Kotaku](https://kotaku.com/5102984/ds-touch-screen-used-extensively-in-gta-chinatown-wars)†). Reviewers
  said the missions were "generally short" and "perfectly trimmed down to suit a handheld gaming format"
  ([Destructoid](https://www.destructoid.com/?p=42157)†). It was the best-reviewed DS game on Metacritic
  (93). The phone ports kept the minigames.
- **The studio that did this best on phones** was Square Enix Montreal (Hitman GO, Hitman: Sniper): "We
  need to work with one mechanic or one system", with "shorter sessions, shorter reward loops"
  ([Engadget](https://www.engadget.com/2015/12/18/square-enix-montreal-gets-what-makes-mobile-games-great/)).

**Here.** A match is a level with one number to hit (England's score against theirs). Jobs are two to four
minutes, touch-first, and each contains one small hands-on moment (pour, wire, aim) in the Chinatown Wars
manner. This game already has one such minigame (pickpocketing).

### 1.6 Heists: prepare, then the big job

**Where it came from.** One well-liked bank job in GTA IV ("Three Leaf Clover") persuaded Rockstar to
build GTA V around heists; Dan Houser called a strong robbery "a good device that we'd never used in the
past" ([Wikipedia, Development of GTA V](https://en.wikipedia.org/wiki/Development_of_Grand_Theft_Auto_V)).

**The shape** ([Game Informer, The Art of the Heist](https://gameinformer.com/games/grand_theft_auto_v/b/xbox360/archive/2013/05/02/the-art-of-the-heist-in-gta-v);
[gta.wiki, Heists in GTA V](https://gta.wiki/w/Heists_in_GTA_V)):

1. **Meet the planner.** There are only "five or six of these big jobs" in the whole game.
2. **Choose an approach** (quiet through the roof, or loud through the front door). "The choice you make
   completely changes the dynamic of the heist."
3. **Choose a crew.** Cheap people are worse in specific, visible ways: a cheaper hacker gives you 30
   seconds in the vault, not a minute.
4. **Do the setups.** Each is a small ordinary mission: steal the van, stash the getaway car, buy the
   boiler suits.
5. **The finale** uses all of it.

**Worked example: the Jewel Store Job** ([gta.wiki](https://gta.wiki/w/The_Jewel_Store_Job)). First a
scouting mission: look at the security, photograph the inside, pick the approach. *Smart* needs two setups
(steal a pest-control van; steal knockout gas). *Loud* needs one (steal rifles). In the finale every earlier
choice is on screen: the hacker's skill is the number of seconds before the alarm; a bad gunman drops a bag
or crashes; a bad driver panics on the radio. The pass card then **itemises the take**: gross, each person's
cut, each loss. The player can read the consequences of each choice off the bill.

**GTA Online** kept the shape for co-op: a leader pays up front and launches setups from a planning board
until the finale opens ([Softpedia, Imran Sarwar](https://news.softpedia.com/news/Grand-Theft-Auto-5-s-Online-Heists-Went-Through-Lots-of-Iterations-468080.shtml)†;
[gta.wiki, Heists](https://gta.wiki/w/Heists)). Rockstar says its first attempts "were not very good" and
were "completely redesigned from scratch"; the fix was that "every player had to feel like they were having
a unique experience inside the overall mission". "Heists were the turnaround"
([Game Informer, 2017](https://gameinformer.com/b/features/archive/2017/10/23/exclusive-interview-rockstar-discusses-past-present-and-future-of-grand-theft-auto-online)).
The first one, the Fleeca Job, is an introductory heist. Later ones offered three approaches (Diamond
Casino) and swapped structured setups for short "prep jobs" ([gta.wiki, Heists](https://gta.wiki/w/Heists)).

**The known flaw.** After you finish the setups for one GTA V heist "there's no way to initiate the heist"
until unrelated missions are done, with no hint why; gating has to serve the story
([Shamus Young](https://www.shamusyoung.com/twentysidedtale/?p=43924)).

**Here.** The match is the finale. A board (a beermat, the back of a betting slip) shows the fixture and
two approaches. An approach is two or three setups. Each setup is a short corridor job that ends by writing
a state into the football (`fstates.ts`), which is the heist's "the gas is in the van". The match then pays
each setup off in turn, and the full-time card itemises it. The heist analogy holds on the important rule:
crew skill changes the take but the job can still go wrong, and here England can still lose.

### 1.7 The criticism, so we do not copy the bad part

- Mark Brown (Game Maker's Toolkit) on Red Dead Redemption 2: "Like most Rockstar games, these missions are
  extremely restrictive in what you're allowed to do." "I've failed missions for trying to flank around the
  bad guys - that's counted as leaving my crew behind." "The missions can also remove mechanics
  arbitrarily." ([his post](https://www.patreon.com/posts/thoughts-on-red-22570692)†, quoted in
  [ResetEra](https://www.resetera.com/threads/red-dead-redemption-ii-lacks-player-agency-during-its-story-missions.80582/page-1)).
- NakeyJakey's video essay "Rockstar's Game Design is Outdated" (2019) is the best-known statement of the
  same case ([Wikipedia](https://en.wikipedia.org/wiki/NakeyJakey)†). I could not open it, so I quote
  nothing from it.
- PC Gamer's review called the same game "a monumental work straining against stubborn mission design"
  ([PC Gamer](https://www.pcgamer.com/uk/red-dead-redemption-2-review)†).
- Rockstar appears to agree. In a 2026 interview its head of development is reported as saying they now
  open missions up wherever quality allows. The report's own words, not his: one escape has "multiple ways
  out, rather than a single scripted path", and it is hard to keep quality high "when a mission allows for
  too much choice" ([eXputer](https://exputer.com/news/games/gta-6-mission-design-freedom-rob-nelson/),
  paraphrasing [IGN](https://www.ign.com/articles/gta-6-the-big-interview)†).

**What to keep and what to drop.** Keep: giver, one line, marker, checkpoint, pass card, the heist shape.
Drop: failing the player for leaving an invisible path, taking verbs away inside a mission, the forced
re-drive, and instructions delivered under fire.

---

## 2. Guided routes through a sandbox

### 2.1 Hitman: steer the first run, open the later ones

`review-hitman.md` and `research-sandbox.md` (section 2, item 3; recommendation 12) already cover what
Mission Stories are. What they do not cover is **why they exist and how the first run is steered**.

- Late in development, IO's "user research showed that players had fun, but that the learning curve was way
  too steep". Paris was too big to grasp. The team had to "teach players how to think and act like 47"
  without changing the sandbox, and built two things: the tutorial, and a linear guidance system laid over
  the open level ([GDC Europe 2016, Andersen and Mikkelsen](https://gdcvault.com/play/1023849/Level-Design-in-HITMAN-Guiding);
  [Game Developer](https://www.gamedeveloper.com/design/video-how-i-hitman-i-guides-players-through-non-linear-level-design)).
- **The tutorial is one small level played twice.** "Guided Training" walks you through one kill on a
  yacht. "Freeform Training" is the same yacht and the same target with the guidance off
  ([StrategyWiki](https://www.strategywiki.org/wiki/HITMAN/Freeform_Training)†).
- **Guidance is on by default and can be turned down.** By default the steps lead you "exactly where you
  need to go"; a minimal setting gives only the broad objective; it can be switched off
  ([PC Gamer](https://www.pcgamer.com/uk/hitman-the-complete-first-season-review/)†). The director said new
  players were "getting a little guidance from the Opportunities, and it just clicking"
  ([Play UK](https://www.pressreader.com/australia/play-uk-1/20170117/285168653011302)†). Some reviews called
  the default "excessive handholding" ([Wikipedia](https://en.wikipedia.org/wiki/Hitman_(2016_video_game))†).
- **Later runs are opened by unlocks, not by removing help.** Each location has 20 mastery levels, and
  the first few hand out a new starting position, a stash, a tool
  ([The Sixth Axis](https://www.thesixthaxis.com/2021/01/21/hitman-3-mastery-unlocks-guide)†).

**Here.** The first quarter-final is one authored route with guidance on. The same ground is then replayed
with a second approach unlocked and a new place to start.

### 2.2 Thank Goodness You're Here!: the open comedy town that went on rails

This is the nearest precedent to the owner's verdict: British, comedy-first, a small town of grotesques.

- It began non-linear, with tasks to be done in any order. In playtests players "were often in the
  wrong areas, just doing laps through pathways", and missed the jokes. The fix: "we should just put this
  on-rails and it'll still work"
  ([Game Developer](https://www.gamedeveloper.com/design/-humor-is-all-we-ve-really-got-championing-absurdity-in-thank-goodness-you-re-here-)).
  "We folded down this unwieldy flowchart of branching story and put the whole thing on rails into a neat
  linear structure." In an open town players could also use up every joke in one area before moving on
  ([Thumbsticks, GDC 2025 talk](https://www.thumbsticks.com/how-thank-goodness-youre-here-puts-comedy-first/)).
- What survived: each vignette is still a small place to poke about in, with hidden jokes. Progress
  *between* vignettes is one-way.
- One interact button. "Secretly, it's just a short film where the player is pressing 'play' every so
  often."
- On pacing: jokes that arrive too fast overwhelm, and too slow lose momentum; a sketch-show structure
  means a weak gag passes quickly; and their editing test is to cut the start and the end of a joke and
  see if it still works.

**Here.** A match day is a short run of vignettes (home, coach, street, pub, ground). Each is a small room
with one job and a few things to prod. The door out is one-way.

### 2.3 Untitled Goose Game: a short list per small area

- Four small areas in a fixed order. Each has a to-do list; finishing enough of it opens the next
  ([Wikipedia](https://en.wikipedia.org/wiki/Untitled_Goose_Game)).
- The mission structure was modelled on Hitman, with the violence removed so that a situation works as a
  joke: "It has a set-up and a punchline" (same source). Inside an area the game stays "open and sandboxy"
  (Nico Disseldorp, probably in [Road to the IGF](https://www.gamedeveloper.com/game-platforms/road-to-the-igf-house-house-s-i-untitled-goose-game-i-)†).
- The villagers tidy up, so any gag can be tried again
  ([Game Developer, Behind the Honk](https://www.gamedeveloper.com/design/behind-the-honk-an-i-untitled-goose-game-i-q-a);
  see also `research-sandbox.md` section 2, item 7).
- "Our whole game relies on people believing that their silly ideas might just work." A lawn mower that
  looks usable but is not was left in "to calibrate expectations" (same source).
- The lists after the credits were not new content: "I don't think we added many things specifically for
  the post-credits to-do lists". They name things the world could already do.

**Here.** The bible rejects long mission lists with step text. Goose's list is the opposite: a handful of
one-line items with no steps. Three per area is plenty **(target)**.

### 2.4 Postal 2 and Bully: GTA shrunk to a week and a school

- **Postal 2.** The days of the week are the chapters. Each morning brings a few mundane errands (get milk,
  cash a cheque), done in any order, and each can be done peacefully or violently. Every day a new group
  turns hostile, and Friday ends in an apocalypse ([Wikipedia](https://en.wikipedia.org/wiki/Postal_2)).
  The structure fits Grozz (a dull errand with a violent option). The reception is a warning: a Metacritic
  average of 50, with reviewers attacking the crude humour and the bland town.
- **Bully.** Six chapters; linear missions with set objectives, with free roaming between them; the town
  opens chapter by chapter. Lessons are short minigames, and each one passed hands over one ability.
  One reviewer found the small school more accessible than San Andreas, and another found the repeated travel
  between missions excessive ([Wikipedia](https://en.wikipedia.org/wiki/Bully_(video_game))).

### 2.5 Yakuza, Deathloop, wide linear

- **Yakuza: a serious spine and optional comic side stories.** "When the main story gets serious, we
  include more lighthearted substories. And when the main story is lighter, we include more serious
  substories" ([PC Gamer](https://www.pcgamer.com/games/rpg/like-a-dragon-series-director-sums-up-why-sidequests-are-essential-to-a-great-rpg-with-a-single-metaphor-a-good-main-dish-alone-will-not-earn-you-a-michelin-star)†).
  The number of each kind is budgeted in advance
  ([Automaton](https://automaton-media.com/en/interviews/like-a-dragon-infinite-wealths-sicko-snap-was-created-to-solve-a-very-real-problem-during-development/)†).
  A recent remake cut one game's side stories from 119 to 31
  ([GosuGamers](https://www.gosugamers.net/entertainment/news/78045-interview-yakuza-kiwami-3-director-ryosuke-horii-talks-cut-content-future-of-the-kiwami-series)†).
  Here: the spine is "get in, make England win"; the existing hidden stories are the substories, never on
  the list, and few.
- **Deathloop: leads.** "So that you're not lost, you end the opening section with a number of leads, like
  an investigation, and all these leads have various steps. Those are your goals." There are several, so
  "you don't have to bang your head on something"
  ([Wccftech, Dinga Bakaba](https://wccftech.com/deathloop-qa-arkane-on-how-time-passes-in-the-game-whether-its-a-roguelike-and-more/amp/)†).
  Our leads already exist (`review-hitman.md` section 1). The point to take is the number: two or three
  open at once, so being stuck on one is never the end.
- **Wide linear (Naughty Dog).** Their own term for Uncharted 4. "We're going wide when we want to [and]
  we're going to narrow it down when the story calls for it. It's all about pacing"
  ([Softpedia](https://news.softpedia.com/news/Uncharted-4-Is-Not-Actually-Open-World-Naughty-Dog-Calls-It-Wide-Linear-484665.shtml)†).
  The Last of Us Part II was first planned as "open world with several different hubs" and was cut back to
  a line with one open section
  ([GamingBolt](https://gamingbolt.com/the-last-of-us-part-2-was-originally-going-to-be-open-world-with-several-different-hubs-druckmann)†).
  Here: width is placed, not the default. The street may be wide; the turnstile is a pinch.

### 2.6 Hitman on a phone: remove the walking

Hitman: Sniper puts the player in one fixed position above one location for the whole game. There are ten
targets; each mission adds a second objective on the same map; the play is setting off chains (shoot the
glass and he falls, set off a car alarm, switch on a fan that knocks a man off a cliff). The team wanted to
explore what is gained by not moving a character through a world. Reviews praised the cleverness and some
found it repetitive ([Wikipedia](https://en.wikipedia.org/wiki/Hitman:_Sniper)). Hitman GO's postmortem is
titled "Design by Constraints" ([GDC Vault](https://gdcvault.com/play/1021908/Design-by-Constraints-Hitman-GO)†).

**Here.** Grozz's seat is that fixed position. A model in which the match phase is "sit, watch, and press
the one thing you prepared" has a successful phone precedent.

### 2.7 What makes freedom feel manageable

1. One named goal at a time, with a person attached to it.
2. A small bounded place per goal (a vignette, an area, a yacht).
3. A list of at most a handful of one-liners, never steps.
4. A guided first run, then the same place opened.
5. Pinches between wide places.
6. A world that tidies itself, so trying something costs nothing.
7. Guidance that an experienced player can turn off.

---

## 3. Why openness overwhelms

- **Hick's law.** "The time it takes to make a decision increases with the number and complexity of
  choices" (Hick and Hyman, 1952). The standard advice: minimise choices when response time matters, break a
  task into steps, highlight a recommended option, introduce features progressively, and do not simplify
  into abstraction ([Laws of UX](https://lawsofux.com/hicks-law/)).
- **Choice overload hits newcomers hardest.** A games user researcher's review of the psychology: large sets
  make people defer, and feel less satisfied and less committed (the jam study: 6 jams sold better than 24).
  It is worst for players who are new, have invested nothing, have no preferences yet, and face a choice
  that cannot be undone; experts cope with, and may prefer, large sets. His rule of thumb is to avoid giving
  new players "many more than 7 things to pick from early in their experience", and he says the boundary
  has not been tested. The fixes: limit early choices, show fewer at first, teach what the options mean
  before asking, and group them
  ([Game Developer, Tilford](https://www.gamedeveloper.com/design/spoiled-for-choice-the-psychology-of-choice-overload-in-games-and-how-to-avoid-it)).
  A caution from memory, not re-checked: the wider literature is mixed. A 2010 meta-analysis (Scheibehenne
  and colleagues) found an average effect near zero, and a 2015 one (Chernev and colleagues) found it
  appears under specific conditions: complex options, a hard task, uncertain preferences. All three
  describe a first-time player in a yard with dozens of things to tap.
- **Working memory.** It is limited "in both space and time". Two tasks of the same kind (two things to
  read, or two things to track by eye) are "nearly impossible" to do at once, so story dialogue should
  never run while tutorial text is up. It "tires quickly and requires recovery time between new inputs":
  teach one mechanic, let it become automatic in safety, then add the next
  ([IxDF, after Celia Hodent](https://ixdf.org/literature/article/design-for-working-memory-players-will-remember-what-matters)).
- **Plants vs. Zombies** ([George Fan, GDC 2012](https://www.gamedeveloper.com/design/gdc-2012-10-tutorial-tips-from-i-plants-vs-zombies-i-creator-george-fan)).
  The ten tips, with the ones that carry numbers: no part of the game is labelled a tutorial; players do,
  not read; teaching is **spread out** (money does not matter until ten levels in); the player is made to
  do each thing once; **eight words on screen at most** ("eloquent caveman"); messages do not pause play;
  messages are **adaptive** (shown only to someone getting it wrong, so the rest feel clever); no noise,
  or players stop reading; things look like what they do; and lean on what players already know.
- **Nintendo's four steps** ([Koichi Hayashida](https://www.gamedeveloper.com/design/the-structure-of-fun-learning-from-i-super-mario-3d-land-i-s-director)).
  A level introduces one mechanic safely, uses it in "a slightly more complicated scenario", then
  "something crazy happens that makes you think about it in a way you weren't expecting", then you
  "demonstrate ... what sort of mastery you've gained".
- **Portal.** Valve tested with a fresh player "every week". When a puzzle needing two redirections
  stumped people they split it into sections needing one each, and players "grasp[ed] the concept much
  quicker" ([Swift and Wolpaw](https://www.gamedeveloper.com/design/thinking-with-portals-creating-valve-s-new-ip)).
  The developer commentary adds that the first chambers teach only the box and the button, and that the art
  was stripped back because scattered objects distracted players
  ([Portal Wiki](https://theportalwiki.com/wiki/Portal_developer_commentary)†).
- **Mobile numbers.** GameAnalytics, over more than 10,000 games in early 2024: median day-1 retention
  22.9%, day-7 4.2%, day-28 0.85%; median session **4 minutes 45 seconds**
  ([GameDev Reports summary](https://gamedevreports.substack.com/p/gameanalytics-benchmarks-in-mobile);
  [original](https://gameanalytics.com/reports/mobile-games-benchmarks-q1-2024)†). Roughly three players in
  four do not come back after the first day, and the typical sitting is under five minutes. These are
  free-to-play averages, not a web game's, but the direction is safe: **the first five minutes must contain
  one whole loop, a preparation and its payoff.**
- **What I could not find:** a sourced figure for how many decisions a new player can take in a first
  session. The nearest anchors are Fan's eight words, Tilford's seven options and Square Enix Montreal's
  "one system".

**Here.** The first match offers one tool, one route and one payoff. The second thing to tap appears only
after the first has been used. Nothing is explained while something is chasing Grozz.

---

## 4. Linear violent comedy and action games in short sessions

| Game | Unit of play | How a unit runs | End-of-unit payoff | Take for us |
|---|---|---|---|---|
| **Hotline Miami** ([Wikipedia](https://en.wikipedia.org/wiki/Hotline_Miami)) | 19 chapters | A phone message says where to go. Pick one mask (one perk). Kill everyone. One hit kills either side; restart is instant. | The music stops and you walk back out through the bodies. Then a score, a grade and a play-style label. High scores unlock masks. | Briefing by voice, instant retry, a quiet walk after the carnage (compare `comic-timing.md` rule 6), a graded card. "Arcade game first, and a reality simulator second." |
| **Katana Zero** ([Wikipedia](https://en.wikipedia.org/wiki/Katana_Zero)) | 11 levels, split into rooms | Clear the room; any hit kills you; restart at the last checkpoint. Each attempt is framed as a plan the hero has foreseen. | Story scenes between levels in which you may interrupt anyone. | Its maker treated cutscenes as a problem because they take agency away, so he let the player cut in. |
| **Ape Out** ([Wikipedia](https://en.wikipedia.org/wiki/Ape_Out)) | 4 "albums"; each level a track | Reach the exit; mazes vary slightly each time. | Every kill is a cymbal crash; the drum score follows your speed. | The payoff can be sound, not a cut-away. |
| **Manhunt** ([Wikipedia](https://en.wikipedia.org/wiki/Manhunt_(video_game))) | 20 "scenes" | A director in your earpiece. Stalk and execute. **Hold the button longer for a nastier, longer execution** (three levels). | One to five stars for speed and brutality; stars unlock extras. | The player chooses the length of the spectacle. Edge: "Within its linear structure there is a lot of freedom within which to act." |
| **Not a Hero** ([Wikipedia](https://en.wikipedia.org/wiki/Not_a_Hero)) | Levels | Each job serves a candidate's campaign for mayor. One main objective and three small optional ones. Mid-level surprises (a SWAT team, a gunship). | New characters unlock in a fixed order. | One main plus three optional is a list that fits a phone. Reviews: funny in short bursts; "flawed [and] repetitive". |
| **Party Hard** ([Wikipedia](https://en.wikipedia.org/wiki/Party_Hard_(video_game))) | One party per level | Kill everyone unseen, using traps. Police escalate; a shortcut used too often gets blocked. | Story scenes; characters unlocked by feats. | The objective never changes and the reviews were mixed (51 to 75); the link is my reading. Vary the objective. |
| **Streets of Rage 4** ([Nintendo Life](https://www.nintendolife.com/news/2020/06/feature_the_making_of_streets_of_rage_4_by_the_people_who_made_it_happen)) | Stages | Walk, fight a group, move on. **Never more than five enemies on screen**, so that "every encounter matters and is memorable". | A boss; the music is cut to the stage's sections. | Dying costs "less than 10 minutes of progression". Five on screen is a readability budget. |
| **Postal 2, Bully, Thank Goodness You're Here!** | See section 2 | | | |

**Common ground.** The unit is one to five minutes. A voice gives the job. There is one clear win
condition. Retry is instant. The end is a quiet beat and then a graded card. Each chapter brings one new
toy. Combat that feels good is allowed to be the whole of a unit: none of these games apologises for a
level that is only a fight.

**Not found.** I found no design-level source for South Park: The Stick of Truth or West of Loathing (one
reviewer put Stick of Truth at about 12 hours, and its sequel's team named length as a thing to improve:
[Game Informer](https://www.gameinformer.com/b/features/archive/2016/10/05/ubisofts-plan-to-surpass-south-park-the-stick-of-truth.aspx)†).
Both are long role-playing games and a weak fit for 10 to 20 minute sessions.

---

## 5. Prepare, then watch it play out

| Game | Prepare | Watch | How you know what your choice did | Control over the watch |
|---|---|---|---|---|
| **Teardown** ([design notes](https://blog.voxagon.se/2020/11/05/teardown-design-notes.html)) | No time limit. Knock holes, park vehicles, lay a route. One quicksave slot. | Starts when **you** take the first target. A short alarm timer (60 seconds per the [community docs](https://get-teardown.readthedocs.io/en/latest/gameplay/heist-basics.html)†). | The run is the test of the route. Fail, return to planning. | You choose when it starts. Saving is disabled once it does. |
| **Frozen Synapse** ([Giant Bomb](https://giantbomb.com/frozen-synapse/3030-26505/)†) | As long as you like; you can preview your own orders. | **Five seconds**, both sides at once. | You watch your own plan meet theirs. | Replayable. |
| **Teamfight Tactics** ([wiki](https://wiki.leagueoflegends.com/en-us/Teamfight_Tactics_(game))) | 30 seconds. | Ends when one side is dead, or at about 40 seconds. | Riot's stated aim is to keep combat "as clear as possible" ([dev blog](https://teamfighttactics.leagueoflegends.com/en-gb/news/dev/dev-teamfight-tactics-galaxies-learnings/)†). | None needed at that length. |
| **Into the Breach** ([Game Developer](https://www.gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-)†) | A turn. | The enemy's turn. | **Everything the enemy will do is drawn on the board before you commit.** "We would sacrifice cool ideas for the sake of clarity every time"; every death should feel "like your own fault". | n/a |
| **Football Manager** ([manual](https://community.sigames.com/manual/football-manager-2022/matchday-r989/)†; [FM26](https://www.footballmanager.com/fm26/features/where-storytelling-evolves-fm26s-match-day-experience)) | Tactics, team talk. | Your choice: the "entire" match (not really 90 minutes), extended highlights, key events only, or text only. FM26 shows more highlights when the match is important or dramatic. | Commentary and analysis. | Highlight level and speed. |
| **GTA V heist** (section 1.6) | Approach, crew, two or three setups. | You play the finale. | Crew chatter during it; the itemised take after it. | Checkpoints. |
| **Poly Bridge** ([Red Bull](https://www.redbull.com/ie-en/poly-bridge-interview-constructing-a-viral-hit)†) | Build. | A few seconds of traffic. | The bridge holds or it does not. | A built-in GIF export made the failures the game's advertising. |
| **Hitman: Sniper** (section 2.6) | Watch routines. | One shot and its chain. | The chain is on screen in front of you. | You fire. |

**Findings.**

1. **The watch is short.** Five seconds to about a minute for one resolution. Where it is longer (a
   football match) the game gives a highlights setting, and Football Manager's newest version makes the
   number of highlights depend on how dramatic the match is. `broadcast-direction.md` section 2 already
   draws the same lesson from Match of the Day: a package is a ranked list of incidents, never a sped-up
   match.
2. **The player starts it.** Teardown's designer concedes that nobody likes timers, but is happy with
   this one because the player chooses the moment and no other limit bites in a sandbox. A chasing
   helicopter was rejected because its randomness would undercut the planning.
3. **One cause on screen at a time, shown before the effect.** Into the Breach draws the future on the
   board. `comic-timing.md` rule 2 ("show the bomb") is the same idea for a cut-away.
4. **Attribution is explicit and by name.** The heist bill is the model: this much lost because *that*
   gunman dropped the bag.
5. **Failure in the watch has to be cheap and funny.** Kerbal's makers say they use the Kerbals "to soften
   the harshness of failure", and its sequel was previewed under the headline that the fun is in the failure
   ([Vice](https://vice.com/en/article/kerbal-space-program-2-preview)†). Poly Bridge's collapses were
   shared as GIFs.
6. **Ratio.** In every example the watch is shorter than the preparation, usually much shorter. For us:
   6 to 10 minutes of preparation and a match told in 3 to 5 minutes of highlights **(target)**.

**From play, not sourced:** New Star Soccer and Retro Bowl, both phone hits, run a match as a text ticker
and hand control to the player only for the few moments that involve him. That is "watch, with two or three
interventions" on a phone ([Pocket Gamer on New Star Soccer](https://www.pocketgamer.com/new-star-soccer/new-star-soccer-creator-simon-read-on-how-his-smartphone-sim-transcends-the-trad)†).

**Thin.** For auto-battlers I found timings but no developer account of how they make a fight readable.
Payday 2's pre-planning (spend a few "favours" on assets before the job) is documented only in passing
([Engadget](https://www.engadget.com/2013/07/16/strict-planning-and-randomized-robbery-in-payday-2/)†).
I found nothing usable on Monaco, Bridge Constructor or The Incredible Machine.

---

## 6. Cutscene and spectacle pacing, so it is not cluttered

`comic-timing.md` and `broadcast-direction.md` set the shape of one beat and a budget of 4 to 6 major
beats a half. The owner still finds the match cluttered, so this section is about **how many, how long,
and who starts them**.

**The length of a moment is inversely related to how often it happens.**

- **In the flow: about a second at most.** Doom's glory kills had to fit "30 to 60 frames": longer felt
  removed from the action, shorter and players could not tell what had happened. "We do everything we can to not
  take player control away" ([Game Developer](https://www.gamedeveloper.com/design/-i-doom-s-i-glory-kill-animations-nearly-cost-the-game-its-chainsaw)).
  Bethesda's own write-up: "hundreds of milliseconds, just because you want to keep the player moving"
  ([Bethesda](https://bethesda.net/ja-JP/news/the-guts-and-gore-of-doom-glory-kills)†).
- **Mid-match: a punctuation mark.** Mortal Kombat 11 replaced its X-ray moves because some players found
  them too long. The replacement is "a good punctuation that makes you grimace and then gets you back into
  the fight very quickly" ([Kotaku, Steve Beran](https://kotaku.com/the-keys-to-a-good-mortal-kombat-fatality-rhythm-and-h-1831881828)).
- **At the end: as long as it likes.** Fatalities run long because they come after the match is decided.
  What the team judges is rhythm ("if there's not this dah, dah, dah, we adjust it"), and the best ones
  have a last beat after you think it is over (same source).
- **One per encounter, and it means "over".** Max Payne 3 plays its kill camera only on the last enemy in
  an area, where it "signals the end of the action", and the player can slow it down or hurry it (previews
  and reviews, for example [GamesRadar](https://gamesradar.com/preview-max-payne-3-puckers-breathe-life-back-bullet-time-shooter/2)†
  and [Reviewed](https://reviewed.com/content/max-payne-3-first-impressions-review)†).
- **The player sets the dose.** Manhunt: hold longer for the longer execution (section 4). Sniper Elite: a
  setting for how often the kill camera plays (`comic-timing.md` section 2).
- **Players resent what they cannot skip.** EA Sports forum threads are a steady stream of requests to skip
  cutscenes between plays; the hockey players who want *more* presentation want it "all skippable"
  ([EA forums](https://forums.ea.com/discussions/nhl-24-general-discussion-en/cut-scenes-after-every-whistle/9529852)†;
  [EA forums](https://forums.ea.com/discussions/college-football-25-discussion-en/skipping-cutscenes/7055204)†).
  I found no developer source on WWE or NBA 2K presentation packages.
- **Density.** An action game's director rests 30 to 45 seconds after a 3 to 5 second peak
  (`broadcast-direction.md` section 4). The densest film comedies run at 1.2 to 3 laughs a minute, and
  those are lines, not set pieces
  ([SlashFilm on the Forbes count](https://www.slashfilm.com/1883170/funniest-movie-ever-according-science-airplane)†).
  The comedy developers in 2.2 found that jokes arriving too fast overwhelm.
- **What I could not find:** a published count of set pieces per minute for action comedy or for live
  sport.

**"One thing on stage", at the scale of a whole match.**

1. **One cut-away per setup, and no others.** If the player prepared two things, the match has two major
   cut-aways plus the goals. Everything else is a line of commentary over the wide shot **(target)**.
2. **A running order.** Weakest payoff first, best last, as a fatality comes last. Two payoffs never share
   a minute.
3. **The player presses the button.** Where the fiction allows it (a detonator, a remote, a whistle to the
   dog), the payoff fires when the player in his seat triggers it. A cut-away the player has asked for is
   not clutter, and it cannot land on top of another one.
4. **Combat finishers stay at about a second or less.** The combat already feels right; nothing may take
   control away for longer than a glory kill.
5. **A tap skips the tail** (`comic-timing.md` rule 15 already says so), and a payoff seen before is
   offered shorter.

---

## 7. Progression across a three-match campaign

**One new toy per match, then combine.** Hayashida's four steps (section 3) work at the scale of a
campaign: the quarter-final introduces one toy in safety; the semi-final develops it, adds a second, and
has the twist; the final lets the player pick from everything and combine. Plants vs. Zombies held back
money for ten levels. GTA Online's first heist is a small introductory one. The bible's own tournament
themes (people and equipment, then nature, then technology) already supply a toy family per ground.

**What opens the second run.**

| Mechanism | Example | For us |
|---|---|---|
| A second approach to the same job | Jewel Store: Smart or Loud ([gta.wiki](https://gta.wiki/w/The_Jewel_Store_Job)); Diamond Casino: three | Each match has two approaches; the first run recommends one. |
| Mastery unlocks | Hitman: a new start point, stash or tool per level, the early ones quick (section 2.1) | Replaying a ground starts Grozz somewhere new, with something in his pocket. |
| Later tools make earlier levels different | Teardown: later tools make earlier missions easier, which invites replays ([design notes](https://blog.voxagon.se/2020/11/05/teardown-design-notes.html)) | The final's toy can be taken back to the quarter-final. |
| A pick-one perk before the level | Hotline Miami's masks, unlocked by score | One "lucky item" slot. |
| A grade and medals | Hotline Miami grade and label; Manhunt stars; gold-medal checklists since The Ballad of Gay Tony; Chinatown Wars' replay board | A full-time card with a grade and three medals. |
| A list of things you have not tried | Goose's post-credits lists, made from what the world could already do; Hitman's challenges | "Accolades" that name gags not yet seen, with no steps. |
| Optional objectives that pull you off the best route | Teardown's optional targets; Not a Hero's three | One optional job per match. |
| The result can differ | (ours) football is autonomous and England can lose | A linear comedy's jokes wear out; an uncertain result does not. |

**A run structure to be wary of.** Hitman's Freelancer mode strings missions into a campaign prepared from
a safehouse ([IO Interactive](https://ioi.dk/hitman/game-modes)†), and one review notes that a single
failure can cost "an 18-mission run" and hours of progress
([Wccftech](https://wccftech.com/review/hitman-world-of-assassination-freelancer-mode-a-flawed-new-endeavor)†).
GTA 1's limited lives did the same. In a three-match campaign of 10 to 20 minute sessions, losing a match
should cost that match at most. I did not research roguelite run structure further than this.

---

## 8. Where the evidence is thin

- **Decisions a new player can take:** no sourced number. Only rules of thumb (eight words, seven options,
  one system).
- **Set pieces per minute** in action comedy or sport: no published figure found. The budget in section 6
  is a target derived from adjacent numbers.
- **WWE, NBA 2K and EA presentation packages:** forum complaints only, no developer account.
- **Auto-battler readability:** timings only.
- **GTA 6's mission design:** a paraphrase of an interview I could not open.
- **Rockstar on its own mission UI** (one objective line, coloured blips): described from play.
- **Chinatown Wars' retry flow:** replay of finished missions is well sourced; an instant retry on failure
  is asserted only by a listicle, and the wiki limits Trip Skip to one mission.
- **Katana Zero's replay after each room**, **Kerbal's design intent**, **Poly Bridge's loop**,
  **Stick of Truth** and **West of Loathing:** nothing usable found.
- **Choice overload:** the game-specific review is one practitioner's article; the two meta-analyses are
  cited from memory.
- Several quotations (marked †) come from summaries of pages that would not open. Check the wording before
  repeating any of them outside this note.

---

## Patterns worth stealing (ranked)

1. **The heist shape.** A board, a choice of approach, two or three short setup missions, then a finale
   that visibly uses each one and ends on an itemised bill. *Example:* GTA V's Jewel Store Job (scout,
   Smart or Loud, one or two setups, a finale in which every crew choice shows, a take broken down line by
   line). *Here:* the match is the finale; each setup writes one state into the football; the full-time
   card reads "the urn: their keeper asleep for the second goal".
2. **One job, one line, one marker.** A named person gives a single job and the screen carries a single
   sentence, replaced when the step is done. *Example:* every 3D GTA mission. *Here:* Spliff Ricky in the
   pub gives "Get this in their tea"; the yard stays walkable but only that job's objects invite a tap.
3. **Small sandboxes on rails.** Keep each place a small room to poke about in, and make the doors between
   them one-way. *Example:* Thank Goodness You're Here! went from an open town to "the whole thing on rails"
   after playtesters did laps and missed the jokes; Goose Game is four small areas in a fixed order.
   *Here:* home, coach, street, pub, ground, in that order, each with one job and a few things to prod.
4. **Guide the first run, then open the same place.** Give a newcomer one authored route with guidance on,
   then let him replay the same level with the guidance off and more options. *Example:* Hitman's Guided
   Training and Freeform Training on the same yacht, built after user research found the learning curve "way
   too steep". *Here:* the first quarter-final is one route; winning it unlocks the second approach and a
   new starting point at the same ground.
5. **One new toy per match, combined in the final.** Introduce a mechanic safely, develop it, twist it,
   then ask for mastery. *Example:* Nintendo's four-step levels; Plants vs. Zombies holding money back for
   ten levels. *Here:* quarter-final one toy, semi-final a second and a twist, final a free pick with
   combinations.
6. **Show the cause, then the effect, then the bill.** Put the player's own doing on screen before its
   consequence, and name it again afterwards. *Example:* Into the Breach draws every enemy action before you
   commit ("sacrifice cool ideas for the sake of clarity every time"); the heist payout names who lost
   what. *Here:* each cut-away opens on the thing Grozz did (`comic-timing.md` rule 2), and the full-time
   card lists each preparation against what it caused.
7. **A short watch that the player starts.** The preparation has no clock; the payoff begins when the
   player commits, and is short. *Example:* Teardown's alarm starts when you take the first target; Frozen
   Synapse resolves in five seconds; Football Manager offers key highlights only. *Here:* kick-off is
   "take your seat", and the match is 3 to 5 minutes of highlights **(target)**.
8. **Length inversely related to frequency, and the biggest goes last.** Moments inside the action last
   about a second at most; long ones belong at the end of an encounter. *Example:* Doom's glory kills fit 30 to 60 frames;
   Mortal Kombat's fatality comes after the fight; Max Payne 3's kill camera plays only on the last enemy
   and "signals the end of the action". *Here:* finishers of a second or less; one cut-away per setup; the
   best payoff held for last.
9. **Instant retry, never a re-walk.** Failure costs seconds and restarts at the fight, not at the giver.
   *Example:* Hotline Miami's instant restart; GTA's two decades of trip skips, checkpoints and "skip after
   three fails"; Streets of Rage 4's "less than 10 minutes" lost. *Here:* arrest or death restarts the job
   at its last checkpoint.
10. **The player holds the trigger for the spectacle.** Let the player start a set piece, and choose how
    much of it he gets. *Example:* Manhunt's hold-longer execution; Hitman: Sniper's one shot from a fixed
    seat that sets off a chain; Sniper Elite's kill-camera setting. *Here:* from his seat Grozz presses the
    one thing he prepared, and the cut-away follows.
11. **One visible consequence meter.** A single escalating gauge answers all misbehaviour, with one fun way
    to shed it. *Example:* GTA's stars; Chinatown Wars sheds a star per police car wrecked; Bully's trouble
    meter. *Here:* the existing attention and custody rules shown as one gauge; no new rule.
12. **A graded card and a short list of things not yet tried.** End each unit with a grade, and offer
    replay through medals and a few named one-liners. *Example:* Hotline Miami's grade and play-style label;
    Manhunt's stars; Goose's post-credits lists built from what the world could already do. *Here:* a
    full-time card in Krunch News house style with a grade, three medals and "not yet seen" accolades.

---

## Traps

1. **Failing the player for improvising.** Rockstar's missions are "extremely restrictive in what you're
   allowed to do": flanking counts as abandoning your crew, and verbs are removed without warning
   (section 1.7). A line through the sandbox must say what to achieve, never how. If the player kills the
   man he was meant to bribe, the job should bend, and it is funnier if it does.
2. **A tutorial that talks.** GTA V teaches three buttons in corner text during a chase with a fail state
   (section 1.2). The cures are in section 3: eight words, one mechanic at a time, messages only for
   someone getting it wrong, nothing to read while something else is being said or is chasing you.
3. **Spectacle the player did not ask for and cannot leave.** Mortal Kombat cut its X-ray moves for being
   too long; sports players beg to skip; a cut-away that plays twice is noise. One per setup, the player
   triggers it where he can, a tap skips the tail.
4. **Rails so tight the toy is gone.** Hitman's default guidance drew "excessive handholding" complaints.
   The comedy games that went linear kept a small room to prod at every stop, and Goose depends on players
   "believing that their silly ideas might just work". The owner liked the combat and the interfering:
   every job must leave room to do it the stupid way.
5. **Setups that are chores, or that do not pay off.** GTA V makes you wait for a heist with no explanation;
   Bully and early GTA were marked down for travel. A setup has to be fun on its own (it can simply be a
   fight) and has to be seen on the pitch. A preparation with no cut-away is the worst case.
6. **The same level every time, and punishing the campaign.** Not a Hero was called "repetitive" and
   Hitman: Sniper's mechanics were said to wear thin; Party Hard, whose objective is always "kill everyone",
   got mixed reviews (the link to its single objective is my reading, not a sourced one). Freelancer can
   cost a whole run for one mistake. Vary the job type from match to match, and let a lost match cost only that match.
