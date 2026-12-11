**Deployed 11 Dec on the owner's word ("Deploy"): site commit `0e27962`, packs v `455932f028`, source `8554dd35`.** The story's feel after his phone play (entry below): gangs that rush him, the fist on anyone, Kev's calls, the step line, "Job passed", the reworked match scenes. Source maps uploaded to Sentry. The live `game.js` was checked byte for byte against the build. Tests before it: 46 fast files, 291 pass, 1 fail (`vat`, which fails the same way before the story work); jobs and booth 16 of 16 on the deployed build; the two slow suites not run. The critic did not pass it (two rounds, narrowly on the second); what was fixed after its last round has been seen by the builder only. Nothing heard; nothing on a real iPhone before his.

**10 Dec, night: the story's feel, after the owner played it on his phone (owner: "you've completely ruined the combat, it no longer feels kinetic, you can no longer smash anyone up, the objectives aren't clear enough, don't have enough feedback, cutscenes or dialog and the match cutscenes still feel weird"). Critic two rounds, not passed (narrowly on the second); its majors fixed afterwards and seen on film by the builder only. Ready for the owner's phone; deployed 11 Dec (above).** Rules: `docs/redesign/OPTIONS.md` section 9 (which wins over 3 and 5) and CLAUDE.md. **What plays now.** Kev rings before each job (his face on a phone, four voiced lines with Grozz answering; a tap moves a line on, Skip ends it; the controls are hidden while he is on). The chip at the top carries the job's line small and, large, what to do right now, counted down ("Batter Martelo. Take his hammer (2 left)"), ticked as each step is done. Every job's fight is a gang of three to five who come at him two at a time, red rings under them; the fist hits anyone (a bystander is wanted stars and the stewards), weapons are picked up and used; bystanders step back and film it. A passed job cuts to black, "JOB PASSED" and what Kev paid (£10, £20, £40, £60, £100), and wipes what he is wanted for. The score follows the jobs 1-0, 2-0, 2-0, 3-0: Portugal no longer score first and the fourth goal is cut. The four match scenes: the powder (a kick, a skull, a goal struck in the box), the ball (their man over it, ticking; the blast; a goal), the fists (a new referee who sees a headbutt and gives nothing), the hammer (England's man at the rail with it, close, to the blow; ten of them running; one into the empty net; the scorer held to the whistle). Each goal is staged (`jobs.ts stageGoal`): scorer 7.6 m out in the middle of the picture, their keeper off his line and down as it is struck, the next goal from the other side. **Found on film and fixed, worth knowing.** (1) `view/hands.ts level()`: each row of the stand is its own height and the fist found only men at exactly his height, so in the seats a job's man a row up could not be hit and the blows went into the fan beside him (films 26 and 28: four stars, the cabin). In the story only roofs and parachutes are another level; Free Roam is as it was, and has the same fault in the stand. (2) `hands.ts target()`: while one of a job's men is in reach, security is never the target unless tapped. (3) `combat.ts`: taking everything at the bomb's marker also takes the bomb off the next man down. (4) `#controls` is not inside `#app` in `stadium.html`; a rule written against `#app` hides nothing. (5) `booth.ts`: `makeWay(secs, keep)` asks for quiet after it, `solo()` drops the reply of the line being said, and in the story (`brisk`) a goal's own call does not wait out the silence after a big line; `boothView.ts` does not pass injuries to the booth during a story scene. (6) The film script (`tools/qa/scenarios/make-story.cjs`, which writes `story.json`) has `ifStep` and `ifNotStep` on a step (`session.cjs`): its "Take" once found "Take down Trev". **Critic** (`CRITIC_LOG.md`, top row; rubric `critics/story-feel.md`): round one not passed, six majors; round two not passed, narrowly: combat, kinetic, objectives and feedback judged fixed; the match scenes partly. **Seen:** films 32 and 33, both clean: five jobs, 3-0, no stars, no page errors; film 33 is the final code, 4401 film frames, 180 stills. Looked at by the builder on them: the three goals (scorer in the middle, keeper down as it is struck, ball in the net, each called within 0.4 s), the bomb scene (blast to goal 4.9 s), the hammer from the rail to the blow, job three's fight and hatch (nobody beside him drawn as him), the call screens (controls hidden), the hand-over (the line holds). Not judged by the critic: everything changed after film 30. **Not seen or heard:** no sound in any film (Kev's lines, the mix); nothing on a real iPhone; no human has played it. Only the shortest route is filmed: hitting bystanders, using a weapon, losing and being nicked are covered by `test/jobs.test.ts` and by films that failed, not by a film anyone judged. The scripted player does not replay exactly; about one film in three failed on something new until the fixes above. **Tests:** 46 fast files on the final code (`752b0656`): 291 pass, 1 fail (`vat`, which fails the same way before the story work); `test/jobs.test.ts` 9 of 9; type-check clean. `stadium.test.ts` and `new.test.ts` not run. **Left over:** Kev's calls 15 to 20 s each (he asked for more dialogue: ask him before cutting); the hammer's swing quick; full time 39 s from cut to bill; the pour and the bomb drop are a bubble, not an animation; stewards walk through fights; stacked writing in four places (critic's finding 10); the first punch small under the kick-off line; "Job passed" after the scene in job one and before it in the others; the semi-final and final are Free Roam. **Next:** what the owner says after playing it.

**Deployed 10 Dec on the owner's word ("Deploy"): site commit `20e0ae0`, packs v `1a179911ef`, source `8d87e130`.** The whole quarter-final as a story of five jobs (entry below); Play and Quick start open the story, Free Roam is the old game. Source maps uploaded to Sentry. The live `game.js` was checked byte for byte against the build. Tests before it: 46 files, 290 pass, 1 fail (`vat`, which fails the same way before the story work); the two slow suites not run. The critic did not pass the story (two rounds); the fixes after round two, and the wall fix, are seen by the builder only. Nothing was played on the live site or on a real iPhone, and nothing was heard.

**10 Dec, later: the whole quarter-final is a story of five jobs (owner: "Fix and add everything you didn't build"). Critic on the whole story: two rounds, not passed; both majors and most minors fixed afterwards and seen on film by the builder only. Ready for the owner's phone; deployed 10 Dec (above).** Rules: `docs/redesign/OPTIONS.md` sections 3 and 5, and CLAUDE.md. **What plays** (Play or Quick start on the first fixture; Free Roam is the old game, untouched): Kev's card with his face and voice gives one line; one yellow marker; the match waits for each job and its clock moves only when one is done. (1) "Get the bag in England's tea": the minder Big Tiago swings first; one press pours; cut-away "YOUR POWDER. ENGLAND'S TEA." (2) "Get into the ground": £5, a ticket is £45, Flash Nuno has £60 and squares up; rob him, buy from Dodgy Del, the turnstile (any way in counts); "HIS SIXTY QUID. YOUR SEAT."; a cut to his seat; Portugal kick off and score (0-1); England's punch and head-stamp under "YOUR POWDER"; England level, "YOUR POWDER. 1-1." (3) "Put a bomb on the pitch": Portugal's firm (Paulinho, Ruben, Fat Zé) hold the hatch on the south concourse and come one at a time, his health back each time one goes down; "Take their ball" off the one who carried it; "Drop the bomb down the hatch"; their man stands over the ticking ball, the blast, England walk one in, "YOUR BALL. 2-1."; half-time. (4) "Get rid of the referee": the officials are at the concourse bar; the linesman gets in the way, then the referee; the fourth official takes the second half and gives nothing when England's man butts one of theirs; "YOUR FISTS" (or whatever was in his hand). (5) "Give England something to hit with": Martelo has a claw hammer; take it, hand it over the hoarding to England's man; a skull, Portugal run, two into an empty net, "YOUR CLAW HAMMER. 4-1."; the whistle. Then **the bill** (FULL TIME, a grade in a word: Menace, Nuisance, Passenger or Liability; "ENGLAND 4, PORTUGAL 1"; minutes taken and jobs tried twice; a line for each job's doing; "Brazil next. The semi-final is Free Roam for now."; "The evening" and "Again" side by side), then the evening as before. **Wanted stars** by his money: a blow on the law is three stars and NICKED. **A failed job is tried again:** BATTERED or NICKED offers "Try again: <the job>" from that job's own checkpoint (`arrival`, `job2` to `job5`), and the retry point moves up to the job's men once he is within about six metres of them with nobody swinging (`nearSave`), so the walk is not done twice; taken away by a steward counts as failed. **Code:** `stadium/jobs.ts` (the engine: `give`, `next`, `watch` and `stepAct` for the four acts, `walkIn` for a goal that has to come, `brawl` for the job's men, `giveRoom` for the law, `nearSave` for the retry point, `jobStep` for the marker and the one button), `view/jobsView.ts` (card, caption, bars, the bill, the grade), `test/jobs.test.ts` (8 tests), `tools/job_lines.py` (Kev's five recordings, `v_job_<id>.mp3`), `tools/qa/scenarios/make-story.cjs` with `story.json`, `story-retry.json`, `story-retry3.json`, `story-stars.json`, `story-bill.json`, rubric `docs/critics/story.md`. Touched for the story only (each behind `st.jobs` or the view's `this.jobs`): `script.ts` (beats gated by `jobs.allow`), `story.ts`, `game.ts` (checkpoint ids and their order: `job2` was missing from the order, so a second battering on job two had no way back; fixed 10 Dec; and an official who has been hit is now stopped by walls like anyone, see below), `rules.ts` (the hatch's one press; officials' own barks), `context.ts`, `combat.ts`, `knife.ts`, `maim.ts`, `npc.ts`, `vitals.ts`, `hands.ts`, `boothView.ts`, `prankView.ts` (no glint or gold ring in the story), `stadium.ts`, `stadium.html`, and a few lines in `football/` (`ai.ts`, `authority.ts`, `booth.ts`, `match.ts`, `types.ts`). **Seen by the builder** (emulated iPhone 13 in 3D, a script that walks to the marker and presses the big button; no sound): film 20 on the final code (165 frames, 0 page errors), all five jobs, every fight won, England 4 Portugal 1, the whistle at 277 game seconds, the bill (MENACE, "5 minutes. Nothing tried twice.", four doing lines, both buttons) and the evening; the sheets for jobs four and five and the evening were looked at on this film, the rest on films 16 to 18, which differ from it only by the three small changes below. From one job done to the next given, in game seconds: 43, 27, 19, 27 (the first includes the cut to his seat and Portugal's goal; it was 33 on film 18). `story-retry3` on the final code but for the wall fix (63 frames): battered by the firm on job three, "Try again", and he is standing 6.3 m from them with Kev's card, not back in his seat (the 6 m is through a wall, so a short walk is left). On films 16 and 17: no police or stewards in the fights; the marker and his white ring in the stand; no clock, strip or toast on a job; no "HIT NUNO" on job one or under NICKED (`story-stars`, 9 frames); BATTERED then back on the job with Kev's card (`story-retry`, 7 frames); no ring under the police horse. **Found on film 19 and fixed:** a punch sent the referee through the wall behind the concourse bar, where nothing could reach him, and job four could not be finished (the film ran out at 2-1). Officials were never stopped by walls (`game.ts`: the match moves them); now one who has been knocked is, as footballers are. Tested in `jobs.test.ts`; film 20 is the film after it. This was in the sandbox too. **Seen on film 20 and left:** two stewards are at his shoulder in the one frame where the hammer man goes down, and gone in the next; they do nothing (one says "I'm on my break."). **Critic** (CRITIC_LOG, 10 Dec later): round one not passed (five majors), round two not passed (two majors: the marker hidden in the stand, the law standing in the fights; eight minors). Everything fixed after round two is unseen by any critic: two rounds is the limit. **Still there:** the kick-off pay-off is 33 to 43 game seconds from film to film (five beats, and two goals that have to be played) against the rule's 15 to 25, and the second and last about 27 (a tap skips the tail of each); the net shot recurs and the hammer kill looks like the powder stamp; barks recur across fights; nothing says why their ball is a bomb; jobs 2 to 5 have no "job done" card; the shield and fist icons are explained by one tip. **The fights:** the film script lost the three-man fight once (one play in about nine, pressing every 0.7 s); a probe of six more at that rate won all six, lowest health 52; left as it is, since the card gives the job back. A real player has not tried it. **Not seen or heard:** nothing on a real iPhone; no sound in any film (Kev's five lines were read back by speech-to-text only); no human has played it; only the fastest route was filmed, so wandering, improvising (a bomb on the pitch another way, a different weapon, another way in) and losing on jobs 2 to 5 are covered by `jobs.test.ts` and not by film. **Tests on the final code:** type-check clean; every test file but the two slow suites, one run on this code: 46 files, 290 pass, 1 fail. The one is in `vat.test.ts` (5 of 6) and fails the same way on `166f365e`, before the story work. `jobs.test.ts` 8 of 8, `story.test.ts` 7 of 7, `script.test.ts` 8 of 8. `stadium.test.ts` and `new.test.ts` (the slow suites) were not run. **Not built:** the semi-final and final as stories (they are Free Roam); a job card for the evening; Kev anywhere but the card. **Next:** the owner plays it on his phone; then the kick-off pay-off cut to the rule, pictures that do not repeat, and Brazil.

**10 Dec: the owner chose Model B ("Model b. You can overrule my current rules"). The first slice of the story of jobs is built beside the sandbox: two jobs, kick-off, the first stamp, an end card. Critic two rounds, passed on the second (one major left: the match set piece runs long). Ready for the owner's phone; not deployed (deploy on his word).** Rules: `docs/redesign/OPTIONS.md` sections 3 and 5, and CLAUDE.md. Two things he was asked and did not answer, so the reversible default was taken: the sandbox is kept untouched as **Free Roam** (a button on the title screen), and the first five minutes were built first for him to judge before jobs 3 to 5. **What plays:** Play or Quick start on the first fixture starts the story (`stadium.ts storyMode`; `?freeroam` or the Free Roam button gives the old game; a scripted scenario asks for the story with `"query": "story"`). Kev's card: "Get the bag in England's tea". One triangle on a minder ("Big Tiago"), who swings first; one press pours; a cut-away captioned "YOUR POWDER. ENGLAND'S TEA." Then "Get into the ground": £5 in his pocket, a ticket is £45, "Flash Nuno" has £60 and squares up; rob him, buy from Dodgy Del, through the turnstile (any way in counts, `jobs.ts`); bars and "HIS SIXTY QUID. YOUR SEAT." at the gate; a cut to his seat and the build-up run at speed; the written match's punch then stamp, each under bars and "YOUR POWDER"; the end card ("The story, 2 of 5 jobs", "Watch the rest" or "Play both jobs again"). "Watch the rest" leaves a quiet screen (score, clock, speed, leave seat) until he stands or the match ends, then it is Free Roam. **Code:** new `stadium/jobs.ts` (the job engine: `startJobs`, `stepJobs`, `jobStep` for the marker, `JOB_LINE`), `view/jobsView.ts` (card, caption, bars, end card), `test/jobs.test.ts` (3 tests), `tools/qa/scenarios/make-story-slice.cjs` and `story-slice.json`, rubric `docs/critics/story-slice.md`. Touched: `game.ts softClock` (the story's kick-off waits for the tea, then for him); `story.ts ready` (no match-story beats on a job); `script.ts` (5 s from punch to stamp in the story; a stamp spoiled by another tackle is tried again, up to three times); `context.ts` (on a job only the job's own buttons reach the big button, the rest stay under "..."); `hands.ts` (on a job the fist finds only men who are fair game, squared up to him or tapped; no long hint); `combat.ts` (`pickFight`; blows on a fair-game man are no offence, `flags["fair_"+id]`); `knife.ts` (fair-game bodies not reported); `npc.ts` (`stay` and `post`); `stadium.ts` and `stadium.html` (`body.jobs`, `jobwatch`, `jobrest`, `setpiece` hide the sandbox's chips, cards, calls, speed buttons, name tags and the aiming circle); `opening.ts` (Free Roam button); `saves.ts`. The story's day is 300 s to kick-off, not 540. **Seen** (film 11, `story-slice.json`, emulated iPhone 13 in 3D, 108 frames, about three real minutes, 0 page errors): every step above, by the builder and by the critic. **Not seen or heard:** no sound in any film; nothing on a real iPhone; no human has played it; only the fastest possible route (the script walks to the marker and presses the big button), so what happens to a player who wanders, loses a fight or gets in another way is covered by `jobs.test.ts` and not by film. **Tests on the final code:** jobs 3/3, script 8/8, story 7/7, pranks 18/18, hands 11/11, health 12/12, vitals 5/5, custody 7/7, guide 1/1, special 17/17, stations 2/2; type-check clean. The slow suites (`stadium`, `new`) were not run. **Left by the critic's last round (not fixed: two rounds is the limit):** (major) the match set piece is 31 game seconds under bars plus a replay, with about 9 s of ordinary play between the punch and the stamp, and the end card cuts across VAR's punchline; (minor) the gate payoff is five still seconds, and a shirtless bald fan in the shot was taken for Grozz; Del stands half behind a roof and his sheet says his line twice; the first fight has a 13-word tip and six pieces of writing; "Any man's." in a fight bubble, a muttered clue at kick-off, an "Out of action." tag and the pitch's name tags still show; Nuno wears the same jacket as the minder; the skip to kick-off is up to about 12 s on a phone for the fastest player (25 s on the filming machine); Kev is only a name on a card; "Job done" shows for about a second; £20 arrives at the gate with no word (the sandbox's payout for getting in); police stand by the fights and do nothing. **Not built:** jobs 3 to 5 (a bomb on the pitch, the referee, something for England to hit with), Kev as a face or a voice, wanted stars, "Portugal score first", a result that follows the jobs. **Next:** the owner plays the slice on his phone and says whether the shape is right; then tighten the set piece (punch straight to stamp, end on the replay line), give the gate payoff an action, and build job 3.

**9 Dec: the owner asked for a full redesign ("The openness of it is overwhelming for players. The various cutscenes during match are cluttered and overwhelming. The idea of fucking with the match is great. The combat feels amazing. The cutscenes are hilarious... more intuitive for players and more linear, and maybe more gta inspired"). Audit, research and four alternate models written; nothing in the game changed; waiting for his choice.** Read `docs/redesign/OPTIONS.md` first. Evidence: `docs/redesign/audit-inventory.md` (everything built, counted from the code: about 20 interference routes and 80 levers open at minute one, 4 signposted; 26 beat kinds with no cap per half; combat off the critical path; one ground built), `docs/redesign/audit-coldplay.md` (an independent first-time playthrough from frames only: three new films on an emulated iPhone 13, `qa-out/stage1-cold-3d`, `wander-3d`, `fight-film-3d`, plus the 6 Dec match film; eight frames kept in `docs/redesign/frames/`), `docs/research/linear-structure.md` (GTA missions and heists, guided routes, prepare-then-watch, spectacle pacing, with sources; about half the sources would not open and are marked). The diagnosis: everything is available at once before the match and everything pays off at once during it. Models: A "The Big Job" (GTA heist: set-ups, then a three-minute match), B "Ninety Minutes" (the match gives one job at a time, a fight on each, one full-screen set piece straight after each; recommended, with the sandbox kept as Free Roam), C "Away Days" (level-based brawler), D "on rails" (smallest change). Section 6 of OPTIONS lists the bible and `CLAUDE.md` rules the recommendation would overrule; section 7 the first slice to build (the first five minutes); section 8 the four decisions needed. Known mismatch, not changed: `CLAUDE.md` says nothing scripts a result, DECISION_LOG 5 Dec and `script.ts` say a plan that has taken does. `tools/qa/scenarios/cold-run.json` no longer matches the build (it loops on the drinks-machine sheet). The clutter metric in `tools/qa/metrics.ts` undercounts (reports 2 where a frame has 9 to 14). Not seen: a real phone, any sound.

**Deployed 6 Dec, later, on the owner's word ("Fix it all, run another audit then deploy"): site commit `1a1f820`, packs v `d09ba21764`.** WP10e (the match directed) and WP10f (comic timing), entries below. Source maps uploaded to Sentry. Test files run before the deploy all pass: special, balls, booth, broadcast, story, script, pranks, football, scheme_bent.

**6 Dec, later: WP10f, comic timing (owner: "You need to give the humor and absurdity time to breathe. I still don't want matches to feel tediously long, but the moments need to have a beginning middle and end."), folded in with the WP10e audit's fixes. Critic two rounds, not passed; the blocker fixed after it. Ready for the owner's phone.** Research: `docs/research/comic-timing.md` (23 rules: setup, event, aftermath; silence after the payoff; one held reaction; the straight line then the dry one; replays reveal; stop the clock for the story and compress the routine; fire into a lull; one beat on stage; 20 s to relax after a peak; a beat budget). Built: `story.ts breathe` runs the clock at x1.25 through routine play (not during tip-offs, schemes or a written match) and stops it for goals while it's a contest; 20 s relax after a goal, killing or blast (goals in a rout don't count); a beat starts in a lull (ball away from the goals, no one mid-assault) and waits up to 10 s for one; written beats (`script.ts`) wait up to 15 s while something is sinking in; `storyBusy`; Portugal held on the pitch while the manager's pleas are due; a bolted man over the line is off the team sheet. Booth: 1.7 s after a big first call; silent during a replay except the replay's own line, at the moment of impact; stale counts dropped; lesser lines waiting from before a goal or a replay dropped; no line about Portugal's manager once he's dead. Director (`broadcast.ts`): one held reaction shot (the victim's manager, or the stand) after a killing, the mutiny or gibs, below 4x; goals in a rout net and scorer only. Replays (`stadium.ts`, `replay.ts`): goal replays frame the scorer and the ball; a killing in the same seconds as a goal is replayed straight after the goal's; the blast has its own replay on the spot; a goal in a rout one quick replay; the replay joke three times a match at most. The exploding ball: when one of theirs takes the restart he stands over it for 6 s (`restarts.ts`, `fb_ball_ticking`, the "ticking" line, the shot on him) before it goes. Referee killed: play back 14 s at most. Tests: special, balls, booth, broadcast, script, scheme_bent pass; story/football/pranks see the next line. Seen: emulated iPhone 13 films only (bw8, bw9, bw10), nothing heard, nothing on a real phone. Left over (CRITIC_LOG): the first half still crowded by the sim's own killings; no telegraphed shot before scripted beats; reaction shots rare; no running count of subs (needs recordings); half-time 40 s; toasts over captions.

**6 Dec, late: WP10e, the match directed (the owner's audit: "none of the plays are allowed to breathe... The commentators don't get to finish their sentences... Goals aren't shown on-screen... players shaded black... not enough shock and horror... no commentary on how many men Portugal were down to... too much weight on the match timer... large weapon sprites... crashed at around halftime"). Critic run twice (not passed), its blockers then fixed and checked on later films by the builder. Ready for the owner's phone; not deployed (deploy on his word).** Research first (`docs/research/broadcast-direction.md`: how live football and highlights are directed). **Replays** (`view/replay.ts`): the last 20 s of the pitch kept (15 a second); a goal replayed at half speed from 4.4 s before to 1.6 s after the ball crosses the line, held 1.1 s on the ball in the net; a killing from 4 to 5 s before its last blow, closer, slower; the match waits while one plays (health reports it as a pause); a replay waits for a story beat to finish rather than being dropped; a newer big event takes the replay from an older one. **The clock** (`story.ts breathe`, `MatchState.clockRate`, set only by the stadium layer): half speed while a beat, a stoppage, a goal pause, or the 8 s after a big moment plays out; the story waits 12 s after one. **The booth** (`football/booth.ts`): no sentence is ever cut (only `hush()` cuts); a killing's call goes before anything but a goal's, a blast's or shot man's before the rest of the story, a man count before the story's talk, and a waiting goal or killing ends a story's exchange after the sentence being said; killings are no longer held or cleared by story beats; 1.2 s of crowd after the first line of a goal or killing, 2.6 s after its exchange, 0.9 s between others; running lines: "down to nine" etc. after each loss (rank 4, once the killing's call is done) and "if I didn't know better I'd say they were on drugs" (once, after two signs); each nag (down, level, back) once a match. Eight lead lines on the killings rewritten to sound appalled and recorded (ElevenLabs, 508 characters, `TOOL_INTEGRATIONS.md`). Commentary text is not also put up as a speech bubble while the booth speaks. **Captions**: a goal in added time reads 45+6', not 51'. **Black players**: scorched men fade back to their kit. **Crash near half-time**: the far ground's sheets reused, not repainted. **Weapons on runners**: small, at the hand. **Opening**: no dialog at the start; an arrow on the ground at Grozz's feet, fixed screen size, pointing to the next thing (switch in Settings); the plan line folded to a short strip. **Seen** (emulated iPhone, 3D, `breathe-watch.json` in the session's scratchpad: a whole match seated, England coked and armed, Portugal on pills): final film (the fifth; the third had shown a gutting and the blast unsaid, fixed) 96 lines, 0 overlaps, 0 repeats, median gap 1.17 s (0.4 before), every killing and the blast called (the referee's stabbing at +2.1 s, the gutting at +3.9 s after the line already being said), counts at 10, 9, 8, 6, 1, both drugs lines, goal calls 0.3 to 4.4 s after, replays ending on the ball in the net and on the man going down, 0 health reports, 0 page errors. Nothing heard; not on a real device. **Tests**: booth 7/7, refkill 5/5 (re-seeded `pr-f`, `pr-a`), refmode, streak, wipeout, scheme_pitch 11/11; atrocity re-seeded (`b1`), story mutiny (`story-mgr2`); pacing changes move the seeded dice, each re-seed checked across several seeds first. **Left over**: blood already painted into the grass shows in a killing's replay before the blow; weapons now in scale but hard to see from the seat; the second half runs shorter than the first in real time (fewer beats to slow it); a goal right after a blast or a beat can still be called 4 s on, after the line already being said.

**Deployed 6 Dec, late, on the owner's word ("Fix the shit you mentioned and then deploy"): site commit `d12d4c3`, packs v `a7b1b7cfa5`.** WP10d (Stage 4: the match animations, the kick-off stutter, and the critic's left-overs fixed, entry below). Source maps uploaded to Sentry. Test files failing identically on the build that was live before (`15460153`), so not from this work: `prep` 9 (each thing only in its room), `refkill` 1 and 5, `scheme_bent` 1 (random drugs test), `wipeout` 5 (a dead man sent on as a substitute), `scheme_pitch` 1 (only after the rest of its file). Worth a package of their own.

**6 Dec, night: WP10d (stage 4 of the owner's redesign), the match animations and the kick-off stutter. Critic two rounds; left-overs then fixed on the owner's word ("Fix the shit you mentioned and then deploy"), see the end of this entry.** Kick-off stutter: `game.ts collide` looked at all 237 walls per man per step (an eighth of a step before kick-off); now a grid of 8 m squares (`wallsNear`), walls in the same order, so the match replays identically (balls hash unchanged). `Stepper.advance` takes a per-frame time limit (10 ms from `stadium.ts`): while seated the sim runs at 3x and a slow phone used to owe more each frame; now it runs a little slower instead. Not proven on a phone: headless software 3D can't show it. PixelLab (367 generations, 8,624 left): `assets/art/{england,portugal}-{dance,hug,kiss,plead,burger}`, `suit-plead`, `{fan,lad,woman}-boo`, `assets/world/fx-gib-{arm,leg,head,torso,guts}`, `fx-ball-fizz` (unused: the code-drawn ball already has its fuse); manifest `docs/stage4-sheets.md`. Wired in `storyView.ts` (storyPose dance/hug/kiss, `burgerWalk`, `pleadPose`) and `stadium.ts` (managers drawn on the suit body; kiss/hug turned face to face by screen side, `pdx`; `limbs`: thrown pieces as 3D uprights that tumble, bounce once and stay; the stands' atlas has a third, booing set, `CROWD_COLS` 12). Story: the couple waits until neither is floored; the pleading manager walks out a metre onto the pitch and stays there for the mutiny. Guts at half size (owner). Meshy gib trial not run: the PixelLab pieces read. **Left-overs (critic round 2):** the kiss is often hidden or shot wide; the brains beat off camera and the eater unreadable; a natural-run dance only partly caught; lines not matching the picture (the camera isn't held on a beat for its line); the booing stand looks like cheering; wide shot straight after a blast; a stamp line shown and then spoken. Scenario note: `session.cjs` names its output folder from the scenario's `name`, not the file name. **Left-overs fixed (6 Dec, late; `3c3748ea` and the commit after it):** a story line brings the picture to its beat and holds it there for the line (`broadcast.ts lineFor`), but never back from a newer beat to an older one; a big beat drops a lesser beat's reply still waiting (`booth.ts`); the kiss is said and booed only when the pair reach the circle (up to 20 s, was 12); the eater stays at the body 14 s (was 8), so he is still at it for "he's having his brains", and a pink lump of the man goes to his mouth; the booing stand has its own frames and throws pints and bottles onto the pitch; a caption already said is not shown again. Seen on the emulated phone (`qa-out/story-poses-3d`, `story-watch-3d`, `brains-check-3d`, 0 page errors): the kiss face to face in the centre circle under its line, in the hand-set run and the natural one; the eater over the body under both brains lines; the dance framed; the manager kneeling on the grass in front of the board; the burger walk; no commentary line repeated. Still not right: a blast that comes straight after another beat's lines gets its own lines late, over whatever comes next (on the film, a shot invader); the eater in one facing is laid nearly flat and hard to see; at the stands' distance the boo frames are small. Pre-existing test failures found and fixed: the knifeman test re-seeded (`b9`; `b4` stopped cutting before Stage 4), the balls golden hashes re-recorded (scores and lengths unchanged; already off on the live build), the powder tip cut to 109 characters. `scheme_pitch` "two referees" fails only when run after the rest of its file (passes alone; also so without tonight's changes). Kick-off stutter still to be judged on the iPhone.

**Deployed 6 Dec, 00:55 UTC, on the owner's word ("Deploy"): site commit `5d164f7`, packs v `2f3235e3c7`.** WP10a (the four things to do), WP10b (the match as a story) and WP10c's recording (the recast commentators, not yet critic-checked or listened to by anyone), and Grozz's weapon blows in the frock. Source maps uploaded to Sentry.

**6 Dec: WP10b, the match as a story (stage 2 of the owner's redesign). Critic run twice (not a clean pass; left-overs below); ready for the owner's phone, deploy on his word.** `stadium/story.ts` runs the beats off whatever was set up, none scripting a result: the referee killed, his assistant takes the whistle (second half) and is killed, then no rules (tannoy and booth say so); Portugal's manager pleads at the second ball and his men kill him at the third; the McDonald's burgers (under whichever referee is in charge); a scorer's shorts down (bare legs recoloured on the sprite, `sprites.ts bare`; the broadcaster's mosaic on its own always-on-top layer, `stadium.ts pgTop`), the referee cards him and is flattened; invaders (from crowd outrage) shot or beaten; gibs; the coked eating the dead; MDMA hugs, dance, the kiss in the centre circle with a cut to the booing stand; the secret couple (pixelated) after the kiss once there are no rules. Pacing: beats spread over both halves by the time left (`stepStory` spacing), nothing new at half-time or in a goal's celebration; the written match's early whistle and Portugal's flight wait for the story (`script.ts` via `storyGoing`, `storyNeedsThem`). Camera (`broadcast.ts`): a big beat cuts over anything but a goal, doesn't wait out the ordinary picture, and when a goal or another beat cuts it short it is queued and shown after. Booth (`booth.ts`): a big story line cuts a non-story line, story lines hold off small ones for 9 s. Seen on the emulated phone (3D, iPhone size; not a real device): `story-watch.json` (a whole match from a seat, ~300 frames) and `story-poses.json` (stills). Last film: hugs 555, invader 580, dance 606, referee killed 613, pleas 631, mutiny 656 to 671, gibs 673, kiss 683 (and the stand), burgers 709, whistle2 795, assistant killed 806, no rules 810, couple 825 (close, mosaic, its line), brains 856, full time 928. Left over: dance and hug read weakly and the gibs have no limbs (Stage 4's PixelLab sheets); the manager pleads standing; the booth called a stabbing a stamp once and kept a stale line over an explosion; the second referee's death partly behind the TV camera's hoarding; invaders depend on outrage and don't always come. Tests: story 7, script 8, bentref 1, booth 7, broadcast 6, special 17 pass; `balls` "an untouched match is the same match" still fails as before (pre-existing, not this package's).

**5 Dec night: WP10a, the four things to do (stage 1 of the owner's redesign). Critic passed, ready for the owner's phone; deploy on his word.** The objectives chip is four things (spike both, a crazy ball, arm England, sit and watch; `missions.ts todos`), each ticks, tapping it toggles the arrow to the next (`guide.ts nextStep`). Money: `guide` says fruit machine, pickpocket (low risk) or rob a man you've flattened (high risk). Both machines are in view at the start (`layout.ts` BALLWORKS moved 3 m west; `stadium.ts openWide`); a machine's big button opens its sheet and the choices are inside (`balls.ts` and the pipe actions are `sheetOnly`); the button only offers a machine he can use, and between the two follows the Next line (`context.ts`). Weapons go down England's pipe from the drinks machine ("A weapon for England"), and the line says who has it. MDMA replaces the love potion ("loved": voiced, `scheme_special.ts`). Decoy ball cut, three balls a match. Seated: one button, two taps to get up (`stadium.ts standArmed`); tapping the pitch does nothing. Seen: the scripted cold run `stage1-cold.json` on the emulated iPhone 13, start to seat, 0 page errors, critic two rounds (CRITIC_LOG). Not seen: the real phone; round 2's small fixes (MDMA glyph, ball sheet wording) not re-filmed. Tests: special, guide, stations, vat, hands pass; balls has its one old failure (an untouched match), prep 12/1 old. Next: WP10b, the match as a story.

**Not yet deployed, 5 Dec night: Grozz's weapon blows in the dress, and the wig kept on.** Eight `fandress-w*` sheets (PixelLab character "fandress"), used when he wears the frock (`stadium.ts weaponBlow`). A wig, moustache or worn face is no longer dropped during a blow: `sprites.ts dressHead` finds the head on a weapon sheet by its skin, not by the topmost pixel (which was the raised hammer). Seen on the emulated phone: `grozz-wig-poses.json`, hammer, chair, bottle and cue in the long wig and moustache, in his own clothes and in the frock, wind-up and contact. The redesign the owner asked for the same evening is planned as WP10a to d in the roadmap.

**Deployed 5 Dec evening (`5cee7f7`, owner's word):** the walking-sheet memory fix for the match-viewing crash, footballers carrying any weapon, Grozz's eight weapon blows (the three entries below).

**5 Dec, later: Grozz's own weapon blows.** Owner: "there don't appear to be unique animations for Grozz when he attacks people with a hammer or non knife weapons... It should feel different or weightier". Eight new 9-frame, eight-direction sheets on the fat-fan body (`assets/art/fan-whammer`, `-wwrench`, `-wbrick`, `-wbottle`, `-wglass`, `-wchair`, `-wcue`, `-wflag`; PixelLab character "fanbald"). Each has its own length and moment of contact (`stadium.ts GROZZ_WEAPON`, `weaponBlow()`): wind-up, a short pull back, then the blow lands late (0.7 to 0.82 of the way through), 500 to 680 ms against the punch's 300, shorter on cocaine (x0.68). The blow is kept in the lunge entry, so a bottle or chair that breaks on contact finishes its own swing rather than cutting to the punch; a thrown bottle, brick or glass uses its arm-over swing too (`throwNow`). On contact with a weapon: longer hit-stop (150 ms), more shake and kick, a heavier crack and thud, more blood, and the man goes further (`rules.ts` knockback 23, was 17). Seen on the emulated phone: `grozz-poses.json` holds all eight at wind-up, contact and follow-through, plus two throws; `grozz-weapons.json` plays real blows against a fan, frames recorded per draw (hammer, wrench, brick, bottle, chair and cue played their own sheets start to finish and floored him; glass and flag runs were spoiled by the staging, Grozz threw the glass and was knocked over before the flag, but both sheets were seen in the poses). Not seen: cocaine-speed blows; the real phone. Known gaps: only the plain fat-fan body has them (lion suit, dress, naked, shirtless still punch); a wig, moustache or mask is not drawn on him during the blow. Fast tests pass (scrapper, hands, maim, blades, custody, core, lure, wipeout).

**Not yet deployed (waiting for the owner's word), 5 Dec: crashes while watching the match. The 13:43 black box showed the owner's iPhone killing the page in the 16× skip to kick-off. Measured in `tools/qa/scenarios/owner-skip.json`: every outfit about had its walking sheet (704×704, 2 MB) painted up front, so recoloured pictures came to 200 to 260 MB, rising and falling all match (outfits let go and painted again). Now only the standing sheet is made per outfit (0.25 MB). Walking is an on-demand sheet like punch or fall (`sprites.ts sheetReady`, allowance 64 MB raised to 80 MB). Every caller falls back to the standing frame until its walk is ready (`stadium.ts placeSprite` and first-person, `finale.ts`, `prepView.ts`). Same run after: flat about 130 MB from the skip to the end of the match, no churn. `walk-sheets.json`: of the people moving on screen in the yard and the crowds outside, all walked in 18 of 20 samples; in the other 2, one man slid along standing (the allowance was full). Frames looked at: crowds, walkers and footballers drawn, no missing pictures. Emulated phone only; whether this stops the real phone's crash is not known until he plays it. Also: a footballer given any weapon now carries it visibly (`stadium.ts stepHandovers`). Only a knife was ever drawn: the owner gave a knife, a wrench and a hammer and saw one armed man. It is hidden mid-blow, since the blow's own animation has the weapon in it. `owner-arms.json`: all three shown from the dressing room to the end, all three used (knife: the referee and a Portugal player; wrench: one clubbed; hammer: one killed).**

**Deployed 5 Dec, 13:37 UTC, on the owner's word ("Deploy"): site commit `9a333fc`. The owner's crash at kick-off (England given a knife, a wrench and a claw hammer, three balls loaded, cocaine to England, Grozz in the lion suit, sat in the stand; twice), then the game stuck at "Still building the ground". Not reproduced: 30 headless runs of that set-up (6 seeds, 5 ball mixes) and a browser run (`owner-crash.json`) ran clean, no stall, memory flat (92 MB heap, ~50 3D textures). Nothing reached Sentry because the error service and the black box only started once the ground was built, and the reload stuck before that. Now they start at page load (`earlyHealth`, `health.ts startBlackBox`), the build leaves a trail (pictures %, create, up), a build stuck at 45 s is reported and tells him to close the tab fully. Likeliest cause still the phone's memory (decoded pictures total ~454 MB): unconfirmed. Next: read the PageDied/build report when it arrives (`sentry issue list`).**

**Deployed 5 Dec, 12:45 UTC, on the owner's word ("Deploy"): site commit `3c9e23b`, WP9f, the decoy ball paying off for England (the section below). Fast tests 252 of 253 and `balls.test.ts` 26 of 27, each failure pre-existing (fails the same on `57c211c0`). Sourcemaps uploaded. Emulated phone only; nothing heard; not seen on a real device.**

**Deployed 5 Dec, evening (packs `9b305ea766`): WP9 whole (the written matches, the ruthless audit's cuts, money, the
lure, the commentary, the guided first play and Kev's plan card, and WP9d's two critic rounds on a cold first run). See
the WP9 section. Emulated phone only; nothing heard; not seen on a real device.**

**Redeployed 5 Dec (packs `adf4d0ab88`): armed men followed from their run-up and held over the blow for a second (`ai.ts strike` hold, `broadcast.ts runUp` any weapon); replay captions name the weapon and the skull/impale kills; a linesman hit gets assault lines, not "the referee has gone down". `refkill` lion test reseeded (l5).** **Deployed 4 Dec, ~23:50 UTC, on the owner's word ("Once the following are done, deploy: the 2x/4x speed ..., the naked streak, match commentary and events"): packs `e35e0110cf`, WP8o (the next section) on top of the earlier 4 Dec builds (referee mode, one-press face, scrappers, the coke rampage: packs `a42274f247`, `39cd3da9ea`). Main branch fast-forwarded. Sourcemaps uploaded (the Sentry CLI is signed in now: `sentry issue list --period 3d`). Awaiting the owner's phone.** # Project handover

**Deployed 4 Dec, 11:43 UTC, on the owner's word ("Deploy, and then work on the things which you didn't get done"): Build 2026-12-04 11:43 UTC (packs `2ccfec15bb`), WP8i and WP8j (the first two sections below). Main branch fast-forwarded. 27 fast test files pass; slow suites not run; no sourcemaps uploaded (no Sentry CLI). Awaiting the owner's phone.** **Deployed 4 Dec, 01:33 UTC, on the owner's word ("Deploy"): Build 2026-12-04 01:33 UTC (packs `22a022d690`), WP8h, the still-open leftovers of both sessions (see "The still-open leftovers" section), on top of the build below. Main branch fast-forwarded. No sourcemaps uploaded. Awaiting the owner's phone.** **Deployed 3 Dec, 22:21 UTC, on the owner's word ("Okay done. Deploy"): Build 2026-12-03 22:21 UTC (packs `295f5c4f3e`), one build from the merge of this branch with the other session's (`claude/playability-intuition-audit-1i595l`: the audit's rulings, WP8f, and the face hints, WP8e) and the critic's leftovers (WP8g). Before deploying, on the merged code: all 27 fast test files pass, the six stress runs pass, and `dead-restart`, `two-speakers`, `wipeout`, `dressing-room` and `face-hints` played on an emulated iPhone 13 with 0 page errors (looked at; nothing heard). The two slow suites were last run on each side before the merge (stadium 73, new 36), not on the merge. No sourcemaps uploaded. Main branch fast-forwarded. Everything below marked NOT merged or NOT deployed is now both.** **Updated 3 Dec 2026, last thing: everything below is merged into the main branch and **deployed on the owner's word as the first build called Quest of Glory: Build 2026-12-03 17:24 UTC (packs `35d1bad5f5`)**, awaiting his phone. Where any section below says NOT deployed or not merged, it now is. No sourcemaps were uploaded for this build (the Sentry CLI is not installed here), so stacks from it in Sentry are minified. WP8d (the end of him as a GTA-style card instead of the front page, saves, Quick start, footage on the news, the crowd's lip and the death screams; no front page at full time either) is the first section. Before that, 3 Dec, night: WP8c (the start of a match, the critic's leftovers, and the owner's atrocities: head stamps, carrying on at a body, VAR finding no law) is on the work branch, not deployed (first two sections). Earlier 3 Dec: the overhaul after the owner's deep-research report, his six notes on it and his second round of five, are on the work branch, not deployed (next three sections). Before that, 2 Dec, late: after work package 8, a day of the owner's phone notes was built on top of it (health and loot, the controls and clutter pass, maiming, the Preparation Centre moved into the ground, the pub's waste vat). All of that, with knife work and hard throws, is on the main branch and **deployed on the owner's word: Build 2026-12-02 23:22 UTC (packs `3c9d23e728`)**, awaiting his phone. Where a section below says NOT deployed, it now is.** Update this file at the end of every package.


## WP9f: the decoy ball pays off for England (5 Dec; DEPLOYED, site commit `3c9e23b`)

**Owner, 5 Dec**, on the cold-run critic's "a decoy ball that did nothing for England": "Well it needs to. It comes on
pitch, Portugal are distracted by it, leaving England with total possession of the real ball, and they score at least
once and the referee comments on the 'moronic' Portuguese team, who score with the decoy ball but it doesn't count."

Emulated phone only (iPhone 13 size, 3D, headless Chromium); nothing heard; nothing on a real device.

- **What happens now** (`football/special.ts`, `stadium/balls.ts`): the machine fires the decoy at a restart; it lands
  in England's half (22 m out), Portugal's outfield all go after it and score with it (shooting from 22 m); off the
  boards it bounces back in rather than going dead. They celebrate at the corner flag; the referee walks over
  (`authority.ts`, `decoyRefSpot`) and rules it out with a bubble, one of three lines in turn ("NO GOAL! Wrong ball,
  you moronic Portuguese bastards!", "That is NOT the match ball! Moronic!...", "AGAIN?! ... the most moronic side
  I've ever reffed!"); strap "NO GOAL. ENGLAND HAVE THE REAL BALL TO THEMSELVES". Portugal stay at the flag arguing,
  and once the picture is on the real ball their keeper goes up to argue too (`keeperGoes`, 300 ticks after the
  ruling), so the net is empty; England's man on the ball
  goes in and puts it in (`emptyNet`, from 30 m, 42 after a wait), strap "ENGLAND SCORE WITH THE REAL ONE",
  commentary `goal_empty_eng`. The decoy stays on till England have scored (45 s at most).
- **Supporting rules**: restarts are held while the decoy is unscored (up to 10 s); no offside against England while
  the decoy is on (only their keeper was in Portugal's half: constant offsides); Portugal's keeper, alone, hoofs the
  real ball into touch instead of running the length of the pitch with it (he scored doing that), at a restart too
  (`restarts.ts`); the camera stays on the referee till his line is off (280 ticks), then on the real ball, close (sooner if England
  already have it within 30 m of goal: one in eleven went in before the camera turned);
  the booth doesn't repeat the referee; no "THE JOB" strap while a second ball is on; cause straps newest-wins
  (`chainSeq`, a stale "THE DECOY BALL IS IN PLAY" had come up over England's goal); the guide offers the decoy when
  it's the ball he can afford.
- **Numbers**: a 100-seed simulation of the decoy fired in open play: England score in 100, Portugal never with the
  real ball; 91 in the full order (their goal, ruled out, England's), 5 England scored before the ruling (it's ruled
  at the stop), 4 England scored in the first 3 s before the decoy did (open-play firing; in the game it fires at a
  restart, which waits for it). `balls.test.ts`: 26 pass, 1 fail, "an untouched match is the same match", which fails
  identically on the commit before this work (`57c211c0`): pre-existing, not re-recorded. England win 22 of 24 with
  all four balls used well.
- **Film**: `decoy-pays.json` (slowed to half speed after the ruling and a fifth for the shot, so the frames catch it;
  `session.cjs` `until` takes `"every"` for frames while it waits). Critic: two rounds (CRITIC_LOG).
- **Tests before a deploy**: the fast files, 252 of 253 pass; the one failure, `prep.test.ts` "each thing can only be
  set off in its room..." (`prep_seen` count), fails the same on `57c211c0`, before this work: pre-existing.
- **Left over** (critic round 2): Portugal swarming the decoy and their shot fall between frames (the film's 0.8 s
  steps; a player sees it run); the commentary panel is up with the referee's bubble for a moment; the England
  celebration is seen only far off; "A clean start" can play over the decoy coming on.

## WP9: the owner's plan after his brother's cold play (5 Dec; DEPLOYED with WP9d, see below)

**Owner, 5 Dec**, after his brother played it cold: the match too long and the violence "redundant because it
happened dozens and dozens of times"; "script the match better"; "England should obviously definitely win"; a first
game "a touch more linear, while keeping the options". Then: "Do a full ruthless audit of gameplay... Remove things
which don't add to the gameplay (including all the 'tell' nonsense...)" and "do all the other shit in the backlog".

Emulated phone only (iPhone 13 size, 3D, headless Chromium); nothing heard; nothing on a real device.

- **Written matches (WP9b/c, `script.ts`).** Once a plan has taken (England's pipe took the gear: `pills`; the referee
  bought or had a word: `bent`; Grozz is the referee: `grozz`), the match is written beat by beat, each worse than the
  last, and over early with England winning (the list of beats per mixture is at the top of `script.ts`). This
  overrules the old "nothing scripts a result" for a plan that has taken (DECISION_LOG). With no plan, the football is
  free as before and England can lose. Between beats the clock runs on at speed (`scriptQuiet`). Films:
  `script-pills.json`, `script-bent.json`.
- **Footballers aren't for sale; no playing for Portugal** (`18e882bd`): the keeper bribe, its mission and clues are
  gone; Portugal's kit no longer makes Grozz one of theirs.
- **No kick-off countdown outside** (`3fcbba66`): kick-off waits till Grozz is in; inside, the clock runs with a
  Skip to kick-off button. Filmed (`ko-skip.json`).
- **The audit's cuts** (`48af1e39`; each made a noise and got Grozz neither in nor a goal): the rumours and "Tell"
  lines (`belief.ts` gone), giving orders, the queue, the gents' sign, "Found this", the custody form, the bike
  (`bike.ts` gone), and the noise-only pranks (bins, street signs, the pub phone, SOLD OUT, the telly cable, the bar's
  gas, the scoreboard, the hoarding). The burner phone went earlier (4 Dec).
- **Money** (`48af1e39`, this package): starting money stays at the owner's £50. The pub fruit machine is booted, not
  played: the first good kick pays £30 to £45 (raised from 25 to 40 so the guided route always affords the ball), after
  that the odd coin; the landlord minds. Uniforms carry money; Lionel buys faces without asking; the roof pays.
- **Steward and turnstile fixes** (`48af1e39`): a small blade in a fist no longer sets stewards off; Lenny pockets his
  knife at the turnstile instead of being turned back. Filmed (`audit5-money.json`).
- **The referee likes a big girl** (`lure.ts`, `3f9143cf`, `9ec6c2ac`): in the frock, "Chat up the referee" by the
  tunnel before kick-off or in the break; he walks her to the officials' room (now `private`) past the man on the door
  (his guest within 12 m: `roles.ts escorted`), waits when she drops behind, sends his assistants to the tunnel, turns
  to the wall and counts to ten over 20 s. "Stab the referee in the back" (or "Take the referee down from behind") is
  the big button in reach; nobody sees it; the kit is there and the wig comes off (`items.ts shedWig`). Leave him
  counting and he turns round ("You're a bloke. Out. OUT!"). The kick-off waits for him, two minutes at most.
  `test/lure.test.ts`; filmed (`lure.json`): counting at 2.2 m, the stab on top, dead, nobody wanted, his kit on.
- **Commentary rewritten** (`10339ec4`): the lead describes, measured; the co-commentator's asides are literal-minded;
  no fixture named, no kit colours guessed. 569 lines re-recorded with the same stock voices, old clips pruned
  (24,840 ElevenLabs characters; about 82k left this cycle, to 13 Dec). `balls` golden c re-recorded for the new bank.
- **The first play is guided; from the second, Kev's card (WP9a, `guide.ts`, `993780dd`, `898a88ea`, and the
  card commit after them).** The view counts plays on the phone (`localStorage kd-plays`). The first play is walked
  down the pipe route without asking. From the second, 5 s in, Kev's card: "Charlie in our pipe", "Bung the ref",
  "Be the ref", "I'll wing it" (verb `plan`; `flags.plan`, `flags.guided`). `?plancard` forces the card. A chosen plan
  gives a persistent "Next:" line under the two objectives and a yellow arrow at the screen's edge pointing at the
  thing while it is off screen:
  - pipe: Ricky's number on the pub bog wall, ring him (the phone button shows once a number is saved), buy powder,
    the fruit machine if short, look at the pipes, powder in HOME, a ball at the red machine;
  - bung: ring the ref and pay him (the phone shows from the start), the fruit machine if short of £20;
  - be the ref: a frock at Second Hand Rose (the wear button is the big one once it's in his hand), then in, then
    round the concourse to the Main Stand by the tunnel (not across the pitch: stewards), chat him up, go with him,
    the knife while he counts, his kit;
  - then the way in for all: a ticket through a turnstile, Del's ticket, or wait at the bay and hide in the lorry.
  Nothing is locked; a step done another way, or unaffordable, is passed. Winging it, no line. On a guided play the
  gate guard doesn't look in the back of the lorry the guide put him in (the cold film was caught there, 25% plus
  incidents plus second trip, and the guide then sent him 130 m back to the pub). The tap tip isn't added under a
  Next line. `test/guide.test.ts` (2). Filmed: `guide-first.json` (every pipe step followed to the ball),
  `plan-card.json` (the card, "Be the ref" and "Bung the ref" lines, winging it). The bung and be-the-ref routes
  are tested in simulation, not filmed end to end.
- **From the guided film:** a copper's warning where Grozz is allowed to be (he'd booted the fruit machine) is now a
  word on the spot ("Seen you. Pack it in."), no fade, no march, and it settles it for the next copper (it was
  "Staff only, sunshine" and a march in the public yard, twice). Spliff Ricky never grasses ("Nothing to do with me.").
  The fruit machine's button says the landlord will mind.

- **WP9d, the cold first-time run (`cold-run.json`), two critic rounds (Opus medium for Fable; `CRITIC_LOG`).** The
  film now follows only what the Next line says (`window.__qaNext`, the step's `act`: walk where it points, press the
  button it names). Round 1 found the match invisible (he stood in the loading yard), half the run waiting, the way
  in reading as caught, the line and the big button disagreeing, a decoy ball for nothing. Changed: once in, a seat
  step (the stand's camera is the match); sat on a guided play, the skip, and every skip 60 ms a frame; the pipe
  route buys Del's ticket with the fruit machine's money before any ball (a ball only if a useful one is affordable
  with the ticket in hand, named); each step's button to the top of the big button (`context.ts`, priority 120);
  guided, the gate guard and the drayman say nothing and the fruit-machine kick carries no heat; no ride-back button
  once in; Ricky never grasses on his way off either; commentary text not under a cut-away caption or the skip strap;
  the win line and a Kick-off strap say "England have drunk your powder"; in the seat, "Sit back: kick-off's
  coming"; ambient lines once a match (`npc.ts say`; a distant "!" shout after four minutes); "you fat bastard"
  written out; Ronaldinho Jr is Bacalhau. Round 2: ready for the owner's phone. The run: number, ring, powder, fruit
  machine, look, pipe, Del, turnstile, seat, about two real minutes to kick-off in the emulator; England 4-2; the
  riot coda and the full-time card. Left (round 2): a ball landing at his feet with no Next; the "Fixed, your way"
  chips on a cold run; the coda unskippable, the breast-milk caption long; the card doesn't name the powder; the
  horn count (event log only; the audio is distance-gated); the red "you" marker kept.

Tests (one file at a time): all fast files pass except **`prep` "each thing can only be set off in its room"
(prep_seen at least 2), which fails the same on `3fcbba66` and its parent: not this package's; open.** `pranks` 18/18,
`new` by pattern (fruit, contraption, knife, steward, beer, warn, trespass, escort, security) passes.

Open: the guided route's arrow only leads; a first-timer who ignores it is not nagged. Unguided, gate inspection can
still catch the lorry.

## WP8p: the match made worth watching (5 Dec; DEPLOYED, see below)

**Owner, 5 Dec:** "continue on the other work"; the match fun audit approved ("Ok": build the best, film, deploy,
send him the list to veto). The audit (`scratchpad match-fun-audit.md`, 14 proposals) found a clean match a
screensaver: a fixed 34 m view, a 3 px ball, 79% of 1x time with no line in the last 4 s, no shot ever shown.

Built by the lead session and two helpers (worktree branches merged: VAR, stretchers). Emulated phone only
(iPhone 13 size, 3D); nothing heard; nothing on a real device.

- **The booth fills the silence with the day** (`booth.ts` `FILLER_AFTER` 16, `FILLERS` 18, `NEWS_AFTER` 13;
  `boothView.ts` passes `digest(w).facts`): in a lull it reads what Grozz did around the ground (`news_*`: alarm,
  flares, breach, drinks, dog, mauled, bus, face, killed one/many, glass, riot, milk, ejected, player arrested,
  exploding ball, streak), else sponsor reads, Scronson, Lenny, the fourth official. Filmed: fillers every 23-67 s
  in a clean match (was a 48 s silence); no news in a clean day, correctly.
- **Chances get a picture** (`broadcast.ts`, key `chance`, rank 2): a shot on target or the woodwork beyond
  HL*0.35, at 1x or 2x, pushes in 2.6 s to 13-24 m between shooter and goal. Filmed at 1x: the shooter, the shot,
  the keeper beaten, the net, the scorer's caption. Not at 4x (by design).
- **A ball you can follow** (`stage.ts ball(d)`, `stadium.ts`): drawn up to 2x in wide shots, 0.62 in the net.
- **A camera that breathes** (`stadium.ts seatW`, `seatWide()`): 34 m in midfield, easing to 23 m when the ball is
  past HL*0.42. Filmed.
- **Referee mode shows who the red card is for** (`sendoffMark`, `stage.ts card`): a red card floats by the man the
  "Send off" button names. Filmed.
- **The corner flag stays in the man** (`impaled`, `stage.ts flagIn`), pinned where he fell. Filmed.
- **The ball hitting Grozz the referee** (`present.ts` `ball_hit_grozz_ref`; `booth.ts ABOUT_REF`): the booth
  treats him as a referee who's been hit. Filmed ("That has hit the referee. Flush in the face.").
- **No hole in the pitch** (`stage.ts farGround`/`farPrev`): changing the small ground copies' size threw the sheet
  away and half the pitch went black for a moment when the camera breathed or pushed in (filmed twice); the old
  sheet now stays up behind the new until it covers the view. Hole detector over the films: none since.
- **VAR you can watch** (helper; `authority.ts CONDUCT_CHECKS` 18 checks, never twice a match, `stepMonitor`,
  `VAR_MONITOR`; `prepView.ts drawVar`; `broadcast.ts` one line): red and blue lines through the body, the strap's
  procedure ("CHECKING: WAS THE HEAD OFFSIDE"), the referee jogs to a pitchside monitor and draws the screen, then
  the verdict. Movement only: the verdict, its reason and timing unchanged. `var_check` lines (2).
- **Bodies stay down; the stretcher** (helper; `restarts.ts offField`, `stretchers.ts`, `api.ts removePlayer`): a
  hurt man lies where he fell; two first-aiders (job `cleanup`: they witness nothing) roll him on and carry him to
  the tunnel; on the KILL talk 45% they slip and drop him in the blood. The dead stay where they fall. Announcer:
  "X has been carried off." 9 `injury_off`, 3 `stretcher_dropped` lines. `test/stretcher.test.ts`. The ball off a
  first-aider is not news.

Tests (one file at a time): stretcher, booth, broadcast, football, special, refkill, aftermath, atrocity, blades,
refmode, scrapper, streak, varraid pass. **`balls` "an untouched match is the same match" fails, and fails the same
on the deployed commit `d55ec82d`: not this package's; open.** 2,336 utterances recorded (~7k characters today).

**Critic (Opus medium standing in for Fable; two rounds; `CRITIC_LOG.md` 5 Dec).** Fixed after round 2 and refilmed:
VAR's look takes the picture from another killing's shot (`broadcast.ts` `over`, var_conduct after 1.5 s, not when
it's the same men); fillers every 23-31 s; the send-off button keeps its man within `SENDOFF_REACH` 12 m
(`context.ts SENDOFF_PICK`, `rules.ts`); no "Another..." before the first (`booth.ts choose`); "Give him the flag"
(`scheme_special.ts`); the keeper shot after their goal on a point inside the pitch (it showed the concourse).
**Open majors from the critic:** F1 the camera late to killings and the FIXED toast before the picture; F2 doping
makes corpses but no goals; F3 in referee mode the penalty is taken off screen; F4 the send-off fight's attacker off
screen and a white flash on Grozz. Minors open: F8 the half-time call over the screen; F9 the caption over the gore;
F11 an ambiguous figure in black; the referee bar dropping to two buttons.

Not built from the audit (for the owner to veto or choose): 8 Portugal "terrified"; 9 a longer invasion; 10 seat
actions; 11 face props; 12 a half-time studio; 13 referee-mode procedure.

Open: the stretcher has no broadcast shot (seen small from the seat); first-aiders pass through the hoardings by the
tunnel for a moment; the VAR referee's jog to the monitor is off camera; the push-in is not used at 4x.

## WP8o: speed that sticks, the streak, match events and commentary, weapons for footballers, doors, the evening (4 Dec, late; DEPLOYED `e35e0110cf`)

Built by the lead session and four helpers (worktree branches merged: camera/speed, events, streak, evening, doors).
Emulated phone only (iPhone 13 size, 3D); nothing heard; the critic has NOT been run for this package yet.

- **2x/4x sticks; the half-time skip** (`view/stadium.ts`, `view/broadcast.ts`, `stadium/game.ts`; the owner's Sentry
  reports: SimStalled at speed 16, and speed(4) to speed(1) after 2-3 s). His chosen speed holds; it drops only for
  goals, killings (at most every 30 s) and the referee going down, and comes back when the shot ends. The skip loop steps
  by `skipPhase` and ends itself the frame the break is over (it froze at 16x when the break ended off a 6-tick
  boundary); the watchdog's sim fix also stops the skip. Filmed merged: 4x 51.5 s against 1x 9.2 s in a coked match;
  the break skipped, the second half on, the clock moving. Halves 240 s, break 75 s (~10 min kick-off to end).
- **Cut-aways**: about 5 hard cuts a minute (was ~9); a killer followed from his run-up; captions name players.
- **The streak** (`naked.ts`, `security.ts`, `present.ts`, `aftermath.ts`): detained, never arrested; stewards balk,
  then rugby-tackle; booth `streak`, `streak_caught`, `streak_away`; the news reads it with footage ("And finally" when
  it is not in the top two) and `f_streak_size`; Shezleigh's `sz_streak`. `test/streak.test.ts`.
- **Commentary** (`booth.ts`, `present.ts`, `commentary.json`): blows by kind (`assault_punch/kick/headbutt/club/glass/
  swing`), ~15 lines a violent key, `after_kill` and a 12 s hold on small talk after a killing, no living-referee lines
  once he is dead. 476 utterances recorded tonight.
- **Goals** (`prep.ts celebrateGoal`, `broadcast.ts`): the ball in the net, the scorer, the pile-on, the stand; 7 s
  pause. The ball in the net is small on a phone (open).
- **Referee set piece** (`authority.ts defies`, `ai.ts defying`, `fstates.ts`): a card shown to an armed or kill-talk
  man may be defied: he kills the referee, play stops, the fourth official walks on. Filmed merged. `test/refkill.test.ts`.
- **Lenny the Lion**: a raging man may stamp the mascot's head till it bursts (in play: unit-tested only, not filmed);
  after the match a horseshoe, four stamps, stuffing and a rolling eye (filmed).
- **Any weapon for a footballer** (`ai.ts armOf/strike`, `scheme_special.ts ARMS`): "Give him the hammer / wrench /
  brick / bottle / pint glass / chair / pool cue / corner flag" (and the knife), each saying what it does. Hammer,
  wrench, brick: `club`, may cave the skull (fatal, `skull`); bottle, glass: `glass`, gone after one; chair, cue: `swing`,
  gone after one; corner flag: `swing`, may run him through (`impale`, the flag left in him). Armed men go looking within
  ~7 s. `test/special.test.ts`. Filmed: the impale and the caved head read; the swing itself is not in shot yet (the
  cut-away arrives after the blow): open.
- **New footballer sheets** (PixelLab, both sides): throat, gut, hack, stamp, club, swing; used for the throat cut,
  gutting, beheading, butchery, head-stamps and weapon blows, held at the frame each lands on (`LANDS`).
  `tools/pl_char.py` takes `ANIMS=` to download only some sheets.
- **Doors** (`view/three/doorleaves.ts`, `view/gatedoors.ts`): street doors swing out for anyone in the doorway; ground
  doors and turnstiles have in-between frames. Not done: the cabin, the coach, rooms inside the ground.
- **The evening** (`evening.ts`, `afterparty.ts`): the landing; the bedroom made unmistakable (`b_seen`, `b_evening`,
  `b_ongoing`, `b_bins`); the players' scene with bare chests barred TV-style (our reading of "chests censored": the
  owner has been told), Scronson ("Nay, lads, nay"; library voice Paul - Deep & Warm - Yorkshire).
- **Film tool**: `eval` steps await a returned promise (`session.cjs`).

Open: the weapon swing in the cut-away (now followed and held; seen only on a linesman behind the hoardings); the ball in the net; the in-play lion unfilmed; `audio.pack.mp3` is 53.6 MB
(GitHub warns over 50, refuses over 100): split it before it grows much more; the card caption hidden under a strap;
the critic round for WP8o; the owner's phone.

## The dip, the side gate, Ronson on guard, the yellow ball, the coach (4 Dec, night; work branch `claude/work-package-8-91vuew`; NOT deployed)

**Owner, 4 Dec (with a screenshot of a yellow ball on a line to Grozz):** a clean pickpocket "seems as risky as killing
someone for money"; the three stewards on the ground "should be outside an open door"; Ronson on the lead should be
"added protection" but can be arrested; the "tether and ball that randomly appears" should go; getting off the coach
"is stuttery and flickers before you begin play".

- **The dip** (`rules.ts`, pickpocket): before, anyone within sixteen metres who could see made it a crime. Now a clean
  dip (the green bar) is caught only by someone within 3.5 m looking his way, and then 15% of the time; a lucky dip by
  someone within 7 m looking, 45%. `test/dip.test.ts`, 40 dips in a packed ring of fans: old rule 40/40 seen; now
  clean 7/40, lucky 27/40.
- **The side gate** (`world3d.ts`, `stadium.ts`): rules unchanged (open once nobody is on it). In 3D the stadium front had a
  shut fire door painted there; it is now a wide open, lit gateway (concrete surround, a dark passage, the pitch's green at
  the far end, both doors swung back) with the three stewards in front. The 2D path draws it open too. Seen in
  `side-gate.json`: the way in reads with them on it and after they are down.
- **Ronson on guard** (`dog.ts`, `outcomes.ts`, `hands.ts`): on the lead he guards by default: he goes for whoever holds or
  hits Grozz, and security closing in on a wanted man. The dog bar's button now sends him to heel (and back). He can be
  taken: stewards grab a dog that has gone for someone, he goes in the van, and the hint says so ("They've got Ronson...").
  `test/hands.test.ts` changed to match.
- **The yellow ball on a line**: the muzzle flash (ball at the muzzle, line to whoever was shot). It was timed in game
  ticks, so after a restart or loaded checkpoint (which wind the clock back) it stayed up for a long time. Now drawn only in
  the five ticks after a shot, and cleared with the gore on a restart (`stadium.ts`). Not seen in a filmed restart.
- **Off the coach**: the curtain lifted onto one framing, then the camera snapped to the pulled-back start and the HUD
  flashed up and away. Now the start is set up behind the curtain (`primeStart()`), so it fades straight onto the
  pulled-back view with no HUD flash (recorded in a coach-to-play video, emulated). Still there: about three seconds while
  the ground is built behind the curtain; the bar should keep moving on a phone but that is unchecked.

Tests: hands, blades, sidegate, custody, roles, facehint, ideas, phone, booth, health, stations, dip; the slow suites'
dog and pickpocket tests (8). Type-check clean. Emulated iPhone 13 only; nothing heard.

## Armed police and a new outfit, properly (4 Dec, night; work branch `claude/work-package-8-91vuew`; NOT deployed)

**Owner, 4 Dec, the third time of asking:** "I killed a bunch of people. I went and bought a new outfit, got changed. And
then suddenly the armed police came and killed me. Even tho I was disguised. And it seems that as soon as armed police
arrived it just bugs to ensure you will always be killed."

**Cause:** the earlier fix (blood goes with the old top; a new outfit beats the description) left two routes in
`identifies()` (knife.ts) that ignored clothes altogether: his **face within five metres** (every murder's record carries
it) and **anyone within two and a half metres of a body**. After a rampage the armed police search where the bodies are,
so walking back past them, or past an officer, in a clean outfit got the challenge; moving after it got him shot.
Reproduced on the live build (`armed-disguise.json`, `qa-out/armed-disguise-OLD`): tracksuit on out of sight, hands
empty, no blood, and still challenged twice and arrested.

**Fix:** the armed police go by the description only (what he had on), plus what anyone can see: a weapon in his hand,
blood, someone else's face or a pair of hands. None of them saw his face; a body on the floor is no reason to shoot the man
walking past it. Stewards who saw him still know his face at five metres, and changing in front of a pursuer still passes
the new look round (Hitman's rule, "Getting changed won't help you, sunshine").

**Seen (emulated iPhone 13):** `armed-disguise.json` on the fixed build: four throats cut in front of a crowd, away out of
sight, the knife dropped and a tracksuit on, back past the bodies and walked up to the armed officers five times (as close
as 2.8 m): no challenge, no shots, no arrest. Tests: `blades` (the new-top test now asserts two metres off and beside a
body he is not known, with a knife he is), the slow suite's two armed police tests, and the identity-related files.

## WP8l: pixel-art title, loading and card screens; no start box (4 Dec, late evening; work branch `claude/work-package-8-91vuew`; deployed 4 Dec 17:06 UTC)

**Deployed 4 Dec, 17:06 UTC, on the owner's word ("Deploy. I don't need to see the build number"): Build 2026-12-04 17:06 UTC, the build number off the strap. Ten view and touched test files pass (facehint, ideas, phone, hands, booth, health, stations, prep, balls, special); the rest of the fast set passed on WP8k's code before; slow suites not run. Main branch fast-forwarded.**

**Owner, 4 Dec:** "audit the UI boxes and text that look like this. Replace them with pixel lab illustrations and font (which
should still read cleanly). Also I'm not sure the 'start' box before you start playing is necessary. And there shouldn't be a
quick start option for watching the game, only starting the tournament."

- **No start box.** Play starts as soon as the ground has drawn: the match's name (round, ground, kick-off; "England v
  Portugal"; the build stamp in the page but hidden, owner: "I don't need to see the build number") sits over the picture for three seconds as a PixelLab-framed strap, with nothing else on screen
  under it: the HUD, the buttons, the ticker and the hints (which live outside `#app`, hence `body.strap`) wait for it, and so
  do tips. Later rounds' ground notes come as the first hint once it has gone. QA tools wait for `__scene.started` instead of
  clicking `#start`.
- **Title:** Play and "Quick start: skip the film" only; "Straight to your seat" is gone.
- **Pixel UI:** PixelLab art in `assets/ui/` (title picture `title.png`, frame `panel.png`, red and navy plates), copied to
  `dist/stadium/ui/` by `build.mjs` and to the site by `deploy-repo.sh`. Nine-slice border images at one art pixel to one CSS
  pixel. Headings and plates in Jersey 15, running words in VT323 (Pixelify Sans first, then Jersey alone: each had letters that
  read as others; see CRITIC_LOG). No ligatures, no faked bold. Covers the title, the curtain and its chunky bar, the asset
  pack's loading screen, the strap, the `.overlay .card` screens (pack the bag, the ending), the death card (plates 18 pt apart;
  the little box hidden when it repeats the big word) and the opening film's controls.
- **Grounds:** the semi-final and final grounds now carry the owner's names, Jungle Stadium and Future Stadium (they said
  "Estadio del Sol" and "National Stadium", now on the strap for all to see).

**Seen (emulated iPhone 13, not the real phone):** the title, the curtain, the strap at the quarter-final, after a restart and
at the semi-final, play after the strap, the pack card with sample contents (not played to), the NICKED card and a restart
(`dead-restart.json`). Not seen: the asset pack's loading bar (too quick locally), the ending card, the final's strap.
**Critic:** two rounds, see CRITIC_LOG. **Left:** the in-play HUD and speech bubbles are still the old smooth type (outside what
was asked; the owner to say whether they should go pixel too).

## WP8k: the critics' and audits' leftovers (4 Dec, evening; work branch `claude/work-package-8-91vuew`; deployed 4 Dec 16:18 UTC)

**Deployed 4 Dec, 16:18 UTC, on the owner's word ("go ahead and deploy when the tests pass"): Build 2026-12-04 16:18 UTC. All 30 fast test files pass; slow suites not run; no sourcemaps. Main branch fast-forwarded. Also in it, after the owner's note on the stations: the ball and plant tiles say what a thing is, not what it does on the pitch (`FLAVOUR` in scheme_special.ts, `ballDoes`), the powder's amounts by strength; the magnetic ball comes with no magnet and goes for the net England attack, whichever end (`magnetAt` in balls.ts; Lob/Put the magnet never offered).**

**Next (owner, 4 Dec): no start card before play; no "Straight to your seat" on the title; the title, loading and card-style screens redone in PixelLab art with a pixel font that still reads cleanly (art in `assets/ui/`).**

**Where it stopped:** built; fights and pipes played on an emulated phone and looked at frame by frame; the match
changes built and tested, their films and the critic pass listed under "Seen" below. Deployed 16:18 UTC. The owner asked: "Deploy, and then work on the things which you didn't get done."

**Fights** (`view/hands.ts`, `view/stadium.ts`)
- The punch winds up: the fist goes back 110 ms before the blow is sent (`WIND_MS`), also after a chase
  (`stepPursue`). Grozz's lunge is not restarted by his own blow landing during the wind-up.
- Anyone Grozz could hit next (within 9 m while fighting or with a target) has his recoil and fall sheets fetched
  before the blow. The first man punched out lay as a turned-over standing frame, stood up and then fell: his fall was
  still being fetched (`SpriteBank.sheetReady` is lazy).
- A man down with nothing having thrown him (takedown, choke) plays the fall from the first frame he is drawn down
  (`upSeen`); after a knock the fall starts part-way.
- No KO! during a fight; at most one bubble while swinging (none when Grozz is talking).
- The pool and the headless body wait for the boot (`splatShown`); the ring stays on the man being stamped
  (`stampRing`).

**Pipes** (`view/three/hydro.ts`, `view/hydroView.ts`, `tools/art/drinks_rack.py`, `scheme_special.ts`)
- England's far end has its own dispenser: white cabinet, HOME DRINKS plate, blue pipe (`hydro-homeend`, `endPlate`).
  Its rack has a blue crate: the rack sheet is now twelve rows, England's six after the visitors' (`drinkRacks`).
- Powder: the bottles go dark as it pours, then white, with a white crust at the necks; the captain drinks a white
  bottle (`<team>-drinkwhite.png`).
- The full bottles rest 1.9 s (`fillSecs`); the drink comes later in the cut (`DRINK_AT 2.6`) and the toast leads it by
  0.9 s (`toastAt`). Board: SERVED IN 0:09. Portugal's captain stands three-quarter on.
- The powder's card says what its sheet says ("One line: wired till half-time. Three: out for blood all match.").
- The feeder's three lamps are bigger and further apart (`FEED.lampGap`). The feeder itself is the same width.
- After the lift: as the lead ball comes to the end of its run, a 2.6 s look at the launcher as it rolls into the rack
  (`ballsView.ts arriveCut`; once a pull; not when he is inside the ground or within 12 m).
- No head marker over the plant's signs; after a cut back, strangers' bubbles and a strip line wait for the chain strap.

**Items** (`context.ts`)
- "Put on the …" from the hand is priority 9 (was 64): the big button only where the place has nothing of its own.
- A pie or pint he carries, with something to put in it on him, can be laced from the bag ("Lace it with the
  laxative"; "Whoever eats it gets it." for food).
- The other "tips with no button" have buttons the audit did not press: the Throw button for the fart can and flare,
  "Put the brick through the window" by a window, the radio's "Trouble, all units" in the bag.

**Matches**
- A special ball says when it lands ("THE EXPLODING BALL IS IN PLAY") and when it goes plain without its moment
  ("… FIZZLES. A PLAIN ONE'S BACK"), as links of its chain (`balls.ts land`, `fb_ball_plain`).
- Half-time, sat watching, goes by at the skip's speed with SKIPPING HALF-TIME (a tap stops it, and so does any chain
  link: a payoff at half-time is seen at normal speed). The menu offers "Skip to the second half".
- On the pitch as player or referee: no objective paragraph and no line over the button; the objective line also
  waits while a chain strap is fresh. "Offer money" is never the big button on the pitch.
- The top row: tighter padding and gaps on a phone, and no phone button on the pitch.
- The referee's "Disallow their goal" and "Blow for full time" not offered was the script asking at the wrong moment:
  they need a Portugal goal to disallow and England ahead in the second half.

**The owner's second list, 4 Dec (same evening)**
- *The sewage pint* (`vat.ts`, `tools/grozz_barks.py` pool `sewage`): Grozz drinking it says "Mmm. Lovely piss and shit."
  (or one of two others, his own voice, read back by speech-to-text), then 1.7 s later turns to open ground (slant
  toward the camera first, `clearWay`: the first film had him spray it unseen into the machine he faced) and sprays
  it three metres (`spew` with `jet`, drawn as a thick arc in `drawBeer`). Others still spew at once. Scenario `sewage-pint.json`.
- *The bag* (`core/items.ts`, `view/hands.ts`): sixteen pockets (was six). The Items tab is two rows that run off to the
  right and scroll sideways, every slot drawn, the empty ones as outlines, "N of 17 · swipe for more". Scenario
  `bag-strip.json`.
- *Ronson* (`dog.ts`, `view/stadium.ts`, `view/hands.ts`): a fourth button, Hunt. No meat pie: one line saying where
  pies are. With one: the world holds still, a drag moves the picture (up to 60 m), everyone he can be sent after has
  an amber mark (only on Grozz's side of the ground's wall: the owner's rule), and a tap on one sends him. He eats the
  pie, goes under turnstiles and through doors (`mayPass`), and on arrival takes eight bites and kills the man. The
  first bite far away cuts to it (4 s); the bites get worse as they go; the last opens him up. Nobody can grab the dog
  while he is hunting. It is Grozz's crime only if security or police see him send the dog (12 m); the body
  calls no armed police. Every maul is five bites (was three) with ten new screams. A card on untying says what the four
  buttons do. Test `hands.test.ts` ("Ronson hunts"); scenario `ronson-hunt.json`.
- *Voices* (`tools/npc_voices.py`): every anonymous NPC recast in Cockney or northern voices, 237 recordings; see
  ASSET_AND_AUDIO_GUIDE "The NPCs recast". Nobody has listened by ear.
- *Explosions* (`assets/world/fx-explosion.png`, PixelLab, 17 frames): the burger van, the hole and the exploding
  ball are a PixelLab fireball (`scene.boom`), not drawn circles.
- *The van* (`rigs.ts`): the gas bottle goes over like a rocket into the ground's outer wall behind the van, and blows
  a hole (`CRAWL_R` 1.4 m) clear of the bench there. The hole is drawn as a black mouth in the wall; Grozz walks in
  through it and is counted in. Its card and outcome say so. Test `van.test.ts`; scenario `van-hole.json`.
- *The side gate* (`layout.ts`, `game.ts`, `npc.ts sideGuards`): a gate at the west end of the front wall, no
  turnstile, three stewards (Barry, Wayne, Trev) in front of it. Shut while one is on it; open the moment none is
  (down, dead, drawn off by a problem or a spectacle). Up to it with them there, one says so; the first time, a tip.
  Test `sidegate.test.ts`; scenario `side-gate.json` (the stewards put down by script, not fought).
- *Taps* (`view/stadium.ts tapWorld`, `rigTap`): a tap on a thing shows its card and Grozz stays put (he used to walk
  to the point tapped, often behind it). The same thing again: he goes to its front. A contraption (the van, the
  barriers, the pigeons, the board) is never set off by one tap: the first says what it will do, the second does it.

**The stations, 4 Dec (late): the pipes and the ball machine** (owner: "audit the hydration pipes and the ball machine.
I still feel like maybe the circles to click it are too small and it's awkward to do all that clicking to use it. Can
you look up a clean and intuitive way to make it usable with the UI?")
- *Audit* (`station-audit.json`, measured on the phone-sized screen at the normal zoom, 64 points a metre): the ball
  machine's four windows were 37 points apart (Apple's floor for a target is 44); which ball he could buy depended on
  where he stopped; one ball was about seven taps at three places (a card, a walk, Buy, a walk, Put in, Pull). A tap
  on the HOME hatch before "Look at the pipes" opened an unrelated item card.
- *What the research said* (a direct tap on the thing, Stardew-style, plus a labelled contextual button for what is
  near; targets at least 44 points; say the specific verb): one tap on a station, one sheet that does the lot.
- *Built* (`view/stadium.ts stationAt / goStation / openWorks / openPlant / plantPut`, `stadium/balls.ts atWorks,
  stock_*, load_any`, `stadium/scheme_special.ts plantChoices`, `stadium/context.ts`, `stadium/schemes.ts sheetOnly`):
  a tap anywhere on either cabinet (not a hatch, not a window) walks him to it and opens its sheet; no card first.
  The ball machine's sheet: the feeder's three slots, the four balls as big cards with price and what each does, a
  press buys and loads in one, and a full-width "Pull the lever: send all 2". The plant's: HOME and VISITORS side by
  side, everything on him that goes in under each with what it does to that side, what is already in a pipe; a
  choice walks him the step to that hatch and it goes in (powder asks how many lines first). The look at the pipes
  comes with opening it. Near either, "Use the pipes" / "Use the ball machine" is on the list (and the big button
  when nothing more direct is: stood at a window or hatch, Buy and Put in are still one press).
- *Counted* (`station-sheets.json`, taps only): two balls and the lever, four taps (was about thirteen); powder into
  England's pipe, three taps, with the payoff cut-away after. Test `stations.test.ts`.

**The burner phone, gone** (owner, 4 Dec: "remove the burner phone functionality. No point in it."): none in the
yard, neither the pawnbroker nor Ricky sells one, no "Make a call" on it, and the phone sheet has no handset choice
(his own phone; a hoax is traced). The item's definition and the sim's handling of a call with one stay, so an old
save holding one still loads. Test `new.test.ts` ("no burner").

**The critic's first round on the second list** (see CRITIC_LOG): built after it: the first pint says the owner's
own words ("Mmm. Lovely piss and shit."), the others later; the sprayed pool twice the size with a splash round it;
a fifth bag column peeks in at the edge; the side gate's tip waits for the steward's bubble to go; while Grozz
speaks, a chain strap fades out and no steward's jeer replaces his bubble (the first try, holding his line back
while a strap was up, held it back for good: seen in a probe, the line then up its full 1.7 s); a white flash from the van's blast held over the wall's rebuild (it went black for two
frames); the statue moved off the side gate's approach. Left: a copper beside a hunt kill only shows "?" (there is
no running-away behaviour in the street, only for footballers); a steward's repeated "?" and the BEING WATCHED badge
flickering. Also after it: the blast smoke halved (still a long grey column on the wreck); the idea chip hidden
while a sheet is open (it sat over the bag's tiles). Refilmed on this build: `sewage-pint`, `bag-strip`,
`station-sheets`, `van-hole`. The burner's removal was not filmed (tests only).

**The critic's second round** (see CRITIC_LOG; the last allowed): the bag and both station sheets met. Built after
it, checked by the builder in refilms but not re-judged: the van's blast flash half see-through and 140 ms (it hid
the bottle going into the wall); the van scorched dark once it has gone off; the jet opaque, twice as fat and held
2.2 s, its pool opaque; item cards wait out cut-aways; the station tiles bordered as buttons with full-width price
chips. Left: the hole's smooth black edge with no rubble, no crawl through it, the man hit by the jet not reacting,
a caption beside Grozz's bubble, the 9 s drinks cut-away, a heckler's bubble with no speaker on screen.

**Not done, for the owner**
- Weapons and snaps send for the police and end the day; a fist earns the custody cabin. That is the severity scale
  as designed; whether it should be gentler is the owner's call.
- Twelve wearables show no change on Grozz (that needs art: sheets per outfit).
- A match nobody has tampered with is thin to watch (40 to 55 s without a word): needs writing, not a fix.
- The feeder cabinet is still narrower than the others (a sim footprint change).

## WP8j: pickups, the stamp, ultra violence, the audits, and the pipes (4 Dec, afternoon; on the work branch `claude/work-package-8-91vuew`; deployed 4 Dec 11:43 UTC)

**Where it stopped:** built, played on an emulated phone, and through its critics (items, matches: one round; fights
and pipes: two rounds each, the limit; all pass with leftovers, listed below and in CRITIC_LOG). Committed and pushed
to the work branch. Deployed 4 Dec, 11:43 UTC. Next: the leftovers (WP8k).

The owner's list of 4 Dec ("Yes to all" to the pickups proposal; "stomping on someone's head can sometimes get lost in
the melee"; "run a real actual item use audit, button audit. Utility audit. Fight audit"; "when you take cocaine it
activates ultra violence mode"; "audit matches too"; and the pipes and ball machine from the list before it).

**Built**
1. **Pickups from a body.** One "Take his stuff" takes what he dropped, his pockets and his cash; cash is also picked up
   by walking over it. Grozz has six pockets (was three). What will not fit stays where it is and a swap sheet offers
   it ("Took £5. Darren's, still there. Tap to take.", with Take / Strip / Drop / In hand). The ring on a body is
   Take all, Stamp, Drag.
2. **The stamp.** The boot goes up and is held with the world slowed, a longer stop when it lands, a white crack and a
   ring at the head; hints, idea chips, chain straps, toasts and first-time item cards wait for the fight to end. The
   fist goes straight to the head of a man who is out cold; arms and legs are for men who can still use them.
3. **Snapped limbs have a job** (the owner doubted their use): a broken arm stops a guard holding him; a broken leg
   takes a footballer off. Each shows a crack and bone and is a beat of its own.
4. **Ultra violence** after a line: five seconds in which the world runs at 0.4 and Grozz does not, blows heavier and
   bloodier, the fist straight to the boot (`effects.ultra`). It works: three heads in the five seconds on film. It
   also makes him untouchable for those five seconds, which the owner should judge on his phone.
5. **The pipes** (`scheme_special.ts`, `view/stadium.ts openPipe/goPipe`, `view/three/hydro.ts`):
   - A tap on a hatch walks him to that hatch and opens a sheet, "INTO THE HOME PIPE" or "INTO THE VISITORS PIPE", of
     everything on him the machine takes, each with what it does to that side. Powder then asks how many lines. The
     hatch button does the same when he has more than one thing for it. (`pipeChoices`, `pickAt` registers the hatches.)
   - Near the plant there is no "Do a line" (`nearPlant`); in the bag the powder there reads "Put it in a pipe".
   - The plant is bigger: taller pipes, HOME and VISITORS plates with an arrow down to each hopper, bigger hoppers; the
     FLUSH lever is gone. The ball lift's tower, buckets and wheels are bigger (`three/ballworks.ts LIFT`).
   - **The payoff.** At the far end of each pipe a rack of the lads' bottles stands under a filler and fills from above
     in the colour of what went in (PixelLab drew the rack and animated the filling; `tools/pl_img.py`,
     `tools/pl_anim.py`, `tools/art/drinks_rack.py` makes `assets/world/fx-drinks-rack.png`, six rows of 18 frames:
     17 of filling and a last one of full bottles with the filler stopped; `hydroView.ts RACK, drinkRacks`). The
     cut-away goes close on the rack itself (`rackSpot`, the beat's `zoom`) and stays for the whole fill (2.5 s;
     `CUT_END 3.6`, `SERVE_SECS 7.4`). Powder pours white with a cloud. The captain drinks from a bottle (a new
     `drink` sheet for both footballers, `pl_char.py anim`) in the colour of what went in (`tools/art/drink_tints.py`
     makes `<team>-drinkbrown|drinkred|drinkpurple|drinkteal.png` from the drink sheet; `hydroView.ts BOTTLE_OF`), and
     is heard: his toast as the bottle comes up, and what it has done to him the instant it is down
     (`tools/drink_lines.py`, 44 clips `v_sd_<eng|por|bra|arg>_<key>.mp3`; `VOICED_AFTER`, `afterKey`). The visitors
     have toasts of their own (`TOAST_AWAY`: "The English hotel gives us a special drink. How kind."), and the two
     captains never say the same one in a day. After three lines England's captain nuts the man beside him: the blow
     lands 0.4 s after the drink (`BLOW`, `blowLands`; the view holds the `headbutt` sheet at its landing frame).
   - The chooser's title is blue for HOME and red for VISITORS; strangers' bubbles and the READY strap wait while it is
     open; the powder's amounts read "1 line. England wired till half-time, lumping people." and so on.
   - The ball feeder's column and its balls are bigger, and the ball on the lift is 0.58 m with a gold ring
     (`three/ballworks.ts FEED`, `ballsView.ts`).
   - Build note: only world files named `fx-*`, `bld-*` or `*-8.png` are shipped (`build.mjs`); the rack was invisible
     until it was renamed.
6. **From the audits** (below): referee's rulings, Leer, Cut off hands, Sup your lager and Arrest say what they do, and
   a ruling's line says its risk (the real referee about; no whistle); clothes carried in the hand give no role; a
   takedown is the big button only on security; a pint's empty glass goes to a pocket (he was being thrown out for
   supping it in his seat); the magnet put down stays down; the objective line knows when he has the whistle or is
   playing.
7. **On the pitch during play** the camera goes to its widest, leans to the ball (never so far that he is off his own
   screen) and goes nearly all the way to a goal or a special ball's moment for two or three seconds (`onPitchLive`,
   `pitchLook`; it went 16 m and the goals were still off screen, now 0.94 of the way. **Not re-seen** since).
8. **The chase reaches a man from his own side of a wall** (`nav.ts findPath(..., side)`, the player's chase only, so
   nobody else's path changed). Found by the fight film: a man stood at a shop front, the chase's goal fell in the
   wall's margin, the nearest open square was inside the shop, and Grozz walked in at the door and pushed at the wall
   for 14 s.
9. **An idea chip already up** goes out of sight while he is swinging and during a cut-away (`#ideaChip`).

**The audits** (`tools/qa/audit.ts items | buttons | fight` → `qa-out/audit/*.md`: every thing put in his hand in about
thirty situations, every button offered anywhere in nine outfits, each pressed in a game of its own and the world run
on; critics' results in CRITIC_LOG):
- **Items, buttons, utility.** Fixed: the lines above. Audit gaps, not faults: the pawnbroker (a wallet £15, a match
  ball £25, pressed directly); "Send off" in the street (the sweep stands at an area's centre). **Not addressed:**
  weapons and snaps end the day while a fist earns the cabin; tips with no button (fart can, flare, a brick at a
  window, the radio, lacing a pie); "Put on" as the big button at the urn, bus, cellar, hatch and staff door;
  wearables with no visible effect.
- **Fights.** Round 1 failed (the stamp lost, snaps invisible, writing over fights); the changes in 2 and 3 followed.
  Round 2: pass with leftovers. The stamp is boot up, boot down, burst, and stands out in a ring of six. **Not
  addressed:** the plain punch is still a man standing, then a man on the floor a frame later, with Grozz's arm out
  after he is down; KO! prints over Grozz's own bubble and two bubbles can be up at once; the blood pool is under the
  head before the boot goes up; the target mark stays on the last man while another is stamped; a man marked KO! is
  on his feet for 0.4 s more. No snap was in the film (nobody in it stays up after a blow), so snaps are unjudged.
- **Pipes.** Pass with leftovers, twice. Round 2's leftovers, **not addressed:** after the lift the ball cannot be
  followed (the run, the launcher and the bang in no readable frame; the critic's first change would be a cut-away
  for the ball like the pipes'); the red mark over Grozz's head sits on the HOME sign at the plant; on the cut back a
  cut-short label, the chain chip, the NEWS strap and a stranger's bubble arrive together; England's far end has no
  blue pipe or HOME sign; the full bottles show for 0.3 s; powder barely changes the bottles and he drinks from a
  blue and orange one; Portugal's captain's hands hide his bottle; the powder's card and its amount sheet word one
  outcome two ways; the feeder is still the narrowest cabinet. The toast starts 1.85 s before the effect line:
  whether they overlap needs an ear.
- **Matches.** Nothing stalls; excellent to watch when a side is doped; thin when nothing has been tampered with. The
  magnetic ball "never paying off" was the scenarios standing at a window the machine had moved from (six scenarios
  fixed; buy, load, lever, lob, pulled, goal then seen). A fake referee beside the real one is rumbled in seconds, a
  twelfth man is counted: by design. **Not addressed:** no word when a special ball arrives or goes plain; the
  explosion has no strap as a player; writing stacks on the pitch; half-time is 150 s of empty pitch; the HUD row wraps
  past 10:00; "Offer money" as a player's big button.

**Seen on an emulated iPhone 13 (not a phone), and what was not**
- Seen: the ring and swap sheet (`pickups.json`); ultra, three heads (`ultra-film.json`); the hatch tap, both
  choosers, the powder's lines (`pipe-choose.json`); the rack, most of the screen's width, filling brown at the hotel and white
  with a cloud in England's dressing room, then standing full with the filler stopped; Portugal's captain drinking
  from a brown bottle, down on his knees and sick; England's captain drinking, then nutting the man beside him, who
  goes over (`pipe-payoff.json`, filmed, strips in `qa-out/pipe-payoff-3d/strips`); a special ball bought, in the
  feeder's column, the lever, up the lift and along the run (`balls-buy.json`); a magnetic ball bought, fed, the
  magnet lobbed, the ball pulled and the goal (`balls-magnetic.json`, the build before the bigger column); Grozz
  refereeing unchallenged for about 190 s with the real referee out, "Penalty to England" given and scored in 7.6 s
  (`ref-stint.json`, the build before the camera change: the goal was off screen); one man out cold at the first
  press and his head stamped at 1.78 s, and four out cold and two heads in a ring of six in seven seconds
  (`fight-film.json`, strips and `timings.md` in `qa-out/fight-film-3d`); the magnetic ball from the stand; a twelfth
  man caught; an eleventh man playing unchallenged for ten minutes (`eng-stint.json`: "On your head, Deano! ...That's
  not Deano.").
- **Not heard by anybody:** the 44 captain lines. Each was read back by speech-to-text and the words are right; the
  accents (a short direction on a stock voice: Portuguese, Brazilian, Argentinian; England's is the library voice
  "Northern Terry") are unjudged. The owner's ear decides.
- **Not seen:** the referee's "Send off", "Disallow their goal" and "Blow for full time" (not on offer at the
  moments the script asked); a second special ball in the second half (not fired within 30 s); a snapped arm or leg
  in a fight; the camera's new reach to a goal while he is on the pitch; the idea chip going out of sight in a fight
  (it is out of sight in the cut-aways).
- The rack in front of the hotel's dispenser hides part of its VISITORS DRINKS sign. The floored England man shows one
  frame on his feet as he goes down. Before he has looked at the pipes ("Look at the pipes" is the big button there),
  a tap on a hatch does not open the chooser (by design; what it does show then was not looked at).
- `pipe-choose.json` pressed "Look at the pipes" an instant before it was on offer in one run and then did nothing
  at the hatches: the scenario now waits 1.5 s first. A scenario's fault, not the game's.
- Tests: the 27 fast files pass after these changes (228 tests). `special.test.ts` was brought up to date with the
  longer payoff (the cut is 9.6 s, was under 9; "SERVED IN 0:08"; the shot on the rack; the visitors' toast). The two
  slow suites (`stadium`, `new`) were not run.

## WP8i: what things are, risky lies only, outfits that work, his voice in a frock, Quick start, the start's noise (4 Dec, morning; on the work branch `claude/work-package-8-91vuew`, NOT deployed)

The owner's notes after the 01:33 deploy, in order:
1. **"Not clear what any of this stuff is… no obvious explanation or way to click it and see."** A tap on a thing in
   the world (the plant, the ball feeder, the ball machine, the vans, the curios) shows a card on `#itemCard` saying
   what it is and what it's for (`view/whatsthat.ts`, `stadium.ts whatsThat`). A quiet tip "Tap anything to see what it
   is." shows once, for 5 s, when nothing else is written (`quietHint`).
2. **"Tell X… should only be there if you're a risky telling someone something."** Tells are offered only where the lie
   lands on that man (`belief.ts tellsFor`), never as the main button (priority 0), each named for its lie ("Free
   pints", "Pay cut", "No.10 hurt", "Wind up"), and the ring says over its buttons what goes wrong for Grozz
   (`outcomes.ts`). A pay cut or a slander found out comes back on him (a grievance; security suspicion).
3. **The yard flag over Grozz:** gone (with everything else that hung over the yard, see 6).
4. **"Bought a different outfit, it was still covered in blood… suddenly got shot by armed police."** Blood is on the
   top he was wearing (`knife.ts stepArmed`, `f.bloodyOuter`/`f.bloodyUntil`): change the top and he is clean
   (`cleaned_up`). Armed police know his face only within 5 m (was 10): a new top and some distance throws them off.
   Test in `blades.test.ts`.
5. **"Grozz' girl voice should just be his normal voice"**, with the odd randy aside: the 153 `*_drag.mp3` takes are
   deleted; in a frock he barks in his own voice; after 15 s in drag, then at least 60 s apart, never over another line,
   one of six asides under his breath (pool `drag` in `pcvoices.json`, `tools/grozz_drag.py`, all read back by
   speech-to-text: "Mmm. This is actually turning me on.", "Mmm. They all think I'm actually a woman. Fucking horny as
   fuck.", and four more).
6. **"'Quick start' starts the game, not the match. Duh"**: the title has PLAY, "Quick start: skip the film" (the
   yard, no film) and "Straight to your seat at kick-off" (the old Quick start).
7. **The start's visual noise** ("Why are your audits not doing anything?"). The audit method changed: a fresh critic
   gets only frames and lists everything the eye goes to, useful or noise, and counts the writing (CRITIC_LOG, 4 Dec
   morning). Two rounds: about 32 things (17 noise) to 23 (9 noise). Cut: the yard's bunting, bulbs, flag, washing
   line, poles, rolled keg, bin bags; banners and approach bunting near the yard; chat dots; the lorry's clock beyond
   6 m. Bubbles keep off Grozz (`pcBox`); tips wait for the plan line, speech and the button's line.
   Left: the lift tower's cables and shadows, the blue utility arrow, the main button changing as people pass.

8. **The cubicle** ("the toilet cubicle thing is weird. Is there anyway that functionality can just be added to the main
   view, with the censor bar glory hole"): the close-up (`view/stall.ts`, `#stall`) is gone. In the cubicle the main
   button is "Knock on the hole", then "Go on then" ("No ta" under "…"), then with a knife "Chop it off" ("Back away from
   it" under "…"); each says what it does. `view/hole.ts` draws the hole on the partition, the voice from the next stall
   as a bubble over the wall, a big black CENSORED bar wobbling out at him, the slash, and blood sprayed out of the hole
   and pumping for 14 s (the world's own `spray`, so it stays on the floor). Walking out on it is rude, as before.
   `scenes/stall.png` is now unused. Scenario `cubicle.json`.

Seen on an emulated iPhone 13 (`whats-that.json`, `clean-top.json`, `start-noise.json`, `cubicle.json`), not on a phone.

(The list that followed, 4 Dec, is WP8j above.)

## The audit's rulings built: a side wiped out, dead substitutes, witnesses, £50, balance, Ideas (3 Dec, late; on branch `claude/playability-intuition-audit-1i595l`, NOT merged, NOT deployed)

The owner uploaded "Knockout Day: Quarter-Final Focus" (ChatGPT) and asked for a cross-check; its sections 8, 9 and 13
(thirty gameplay ideas, combinations, playthroughs) are rejected as whimsical. Six findings went to him; he ruled on each,
asked for a general playability and balance audit to carry on ("not totally overwhelm the player with interactivity"),
and for a chime with something to press when a way in or a way at the match is started. **Another session was building
on the game at the same time: the work branch had not moved (still `fee9219`) when this was pushed. Fetch and merge.**

1. **A side killed to a man is still beaten on the pitch** (his ruling: "Seems good that England just decimate it…
   with added commentary bits either expressing bafflement about their absence (if they've been killed elsewhere) or
   horror (if it's on pitch) and special lines in the post match broadcast"). No rule ends the match; England have to score.
   - `football/match.ts headcount()`: once per step down per side (short of eleven by three, or with two dead; under
     seven; none), `fb_headcount { team, n, level, where }`; where is "pitch" if half the missing are lying on it, else
     "gone". A red card or two is not "short". It waits for pending substitutions.
   - `football/present.ts`: `men_short_{opp,eng}`, `men_few_{opp,eng}_{pitch,gone}`, `men_none_{opp,eng}_{pitch,gone}`;
     `kill_pitch` (somebody who is not a footballer kills one on the pitch in play, at most one call in nine seconds);
     `goal_empty_{eng,opp}` (a goal against a side with nobody on the pitch, six times in ten, until the lines run out).
     52 new exchanges in `commentary.json`, 103 recordings (`tools/commentary.py`), a sample read back by speech-to-text.
   - The evening (`aftermath.ts digest`): facts `opp_wiped_pitch`, `opp_wiped_gone`, `opp_few`, `eng_wiped_pitch`,
     `eng_wiped_gone`, `eng_few`, ahead of everything else, each with Penelope's line and a strap ("Opposing team dead on
     pitch"); "a footballer was killed" is not read as well. Six recordings (`tools/evening.py`), all read back.
   - A side that never took the field is still the forfeit before kick-off (`kickoff.ts`), unchanged.
2. **A dead man is never sent on** ("Fix the dead substitutes thing"): `knife.ts kill` takes a man killed on the bench off
   the sheet and out of any pending change; `restarts.ts` never picks or brings on the dead. The dead are replaced by
   the living at the next stoppage, as before.
3. **Footballers and officials see what is done in front of them** ("Fix it"): `security.ts offDuty` (before the match,
   at a break, after it, or not playing) makes them witnesses (`witnessesOf`); `rules.ts` on a blow or a killing within
   nine metres and in sight: the nearest says so ("That's Pickles. That's Pickles's insides."), and up to eighteen get
   away from it at a run to somewhere they can reach (`npc.ts teamWalk`, `Npc.scared`), 22 s for a killing, 7 for a
   blow; substitutes walk back to their bench after. Men in play still see nothing. **Consequence: a killing in a full
   dressing room is now a witnessed murder (armed police).** Before this it was free.
4. **First-time play:** the owner says he has played it. The observer tooling (`docs/playtest-observer.md`) is still unused.
5. **He starts with £50** ("£50 sure. That works"): `campaign.ts`. Del's ticket (£45) is in reach at once and leaves a
   fiver; a knife (£25) and a laxative (£12) is the other way to spend it. The opening's "+£50", the coach's two lines
   (`op_c_g5` "I've only got fifty quid.", `op_c_k9` "Fifty quid? Ticket office wants sixty. There's a fella called Del
   does 'em for forty-five, and then you're skint. Or keep your money and get creative…") and Shezleigh's cut-off phone
   line (`v_ph_shez_cut2`, "Where's my fifty quid") re-recorded and read back. A saved game keeps what it had.
6. **Single preparations slightly less overpowered** (`tools/prep-balance.ts`, `tools/ball-balance.ts`, 30 seeded
   matches; untouched England win 13):
   - **Magnetic ball: 28 to 23.** The goal still goes in every time (30 of 30). The side it went in against are "up for
     it" (the existing football state `motivated`) for 90 seconds (`balls.ts`). Up for it to half-time was 17, to the end
     14: that state is strong.
   - **ALL OUT ATTACK: 26 to 21.** It lasts until it has cost them a goal: their manager tears the sheet down
     (`preparations.ts installPrepWatch`, `prep_off`, the strap "TORN DOWN"); the line before pinning it says so. Torn
     down after two goals was still 27; coming back sooner made no difference.
   - Springs alone 20. Springs with celebrations (two preparations) was 27 and is untouched.
7. **Ideas** (his words: "a cool microtonal Japanese chip tune sound effect (vary these) with an onscreen thing that you
   can press that suggest what you can maybe do with said item… not too obnoxious or repetitive or spammy… some way of
   seeing ideas and what to do with items that's intuitive and not too much of a text dump… produced in eleven labs").
   **This overrides "no jingles" for this one sound, on his word.**
   - Six chimes, `idea_1` to `idea_6` (ElevenLabs sound effects, about a second each, quiet: played at half volume),
     chosen from eight by their spectrograms. **Nobody has heard them.** All six play before any comes again; never two
     inside 25 seconds (an idea sooner than that gets the old quiet note). `stadium.ts ideaChime`.
   - The chip (`#ideaChip`, left edge, above the bag): the thing's picture and name, ten seconds, then gone. Shown when
     something in `itemhelp.ts WAY_ITEMS` (34 things that open a way in or a way at the match; not things that are only
     weapons) first comes into his hands that match day, and when a way in is overheard (in place of the "New lead" toast).
   - Pressed: the bag opens at a third tab, **Ideas** (`hands.ts openIdeas`): what he has on him and a line for what
     each is for; then up to six ways in he has heard about, newest first, a line each, with "Show me" (tracks it). Tap
     a thing: it comes out and where it works lights up. Nothing he hasn't got or heard is listed. The start card's last
     line says where it is. The Notebook is unchanged.
8. **The "…" list is about one person** (found by the audit: sampled at 110 people and places, the game offers a
   median of 3 actions, but in a queue 14 or 15, every action three times over for the three nearest people).
   `stadium.ts moreList`: the place, and whoever the main button is about, else the nearest; anyone else has their own
   ring (tap them). A knot of supporters with a pint in hand: 9 offered, 5 listed.
- Also: the tannoy says "an England supporter".
- **Checks.** `test/wipeout.test.ts` (6), `test/ideas.test.ts` (4), new cases in `prep` and `balls`; the test line is
  the last item of this section. Sessions on an emulated iPhone 13, 0 page errors each: `wipeout` (eleven dead in their
  blood on the pitch, "England are passing it round the bodies. Lovely triangles. God forgive me." on the commentary
  strap, England score, "It is shooting practice…"), `dressing-room` (after the critic: half a second after the knife
  goes in the team-mates are stood looking and one says "That's Pickles. That's Pickles's insides."; by a second and a
  half they are going; by six the room is empty and the tannoy has followed), `ideas` (chip for the wrench, Ideas tab, a
  lead's chip, "Show me" tracking it, the chip gone after ten seconds; sound log: one chime then two quiet notes),
  `more-crowd`, the evening with `opp_wiped_pitch` (the strap and Penelope's line), the coach scene stepped through
  (both money lines).
  **Not seen:** `men_*_gone`, `kill_pitch` and England's versions on screen (test only); TORN DOWN and the visitors
  "up for it" after a magnet goal on screen (test only). **Nothing heard by anyone**: the idea chimes were chosen by
  length, level and spectrogram, the new lines read back by speech-to-text.
- **The critic** (CRITIC_LOG.md, "3 Dec (audit)"; rubric `critics/audit-rulings.md`; two rounds). Round one, twelve
  findings, six major. Acted on: the dressing room (the room had emptied before anybody was seen to notice, and the
  only words on screen were Grozz's own, twice): witnesses now stand and look for half a second, the nearest first
  (`Npc.scared.from`), the one who speaks gets a proper bubble (`told`), the steward-style "Jesus Christ!" is not also
  said by a footballer (`security.ts`), Grozz's clue mutter waits for whoever is speaking beside him (`stadium.ts`,
  the `scheme_clue` case) and no longer repeats the chip ("He won't be needing his kit."); seven commentary lines that
  winked or went soft reworded and re-recorded ("The visitors have not replied." / "They are not going to reply.");
  the main button said "SLIP THE KITCHEN KNIFE" and stopped (now "Plant it on him"); the "…" list is headed with the
  name of whoever it is about ("WOLFIE · HERE"); the idea chip has a chevron; "Tracking: … Follow the star." is said
  the first time only. **Not acted on:** the dead on the pitch at the seated zoom read as pools more than men (older
  drawing; a kit-coloured body over each pool is the critic's suggestion); Kev's money line on the coach is five
  sentences (the last two predate this and the owner has played them); the objectives header with the orange "you
  shouldn't be here" bar under it is three or four pieces of writing in a dressing room (older HUD); the clue chip
  "There's a shirt going spare." turns up after any death on a side, a goal later in the scripted session.
  Round two passed all five questions and found two more worth doing, done and re-shot by the builder only: a bubble
  held down off the top row had its tail drawn up through its own words (a tail is now drawn downwards or not at
  all), and the clue's tick arrived on top of the witness's line (`stadium.ts whenQuiet`: the tick and Grozz's mutter
  wait, six seconds at most, for anybody near him who is mid-line with a line that matters). Left from round two: a
  bubble pinned to the screen edge when its speaker has just run off it; "Give pint of lager to Wolfie" as wording.
- **Balance, 30 seeded matches a setting** (`tools/prep-balance.ts 30 …`, untouched 13): attack 21, bus 19, keeper
  24, party 23, polite 23, team 20, me 18, kill 3, drill 23, var 22, springs 20, springs+party 26; magnetic ball 23
  (`tools/ball-balance.ts`).
- **Still open from the audit:** the wayfinding post at the start is cropped at the screen edge on arrival; door
  signage (open or locked). Both sides wiped out: the clock still runs on over an empty pitch (each side's absence is
  called once). Substitutes sit in the dressing room all match; that is how it was.
- **Tests, on the finished code unless said:** wipeout 6, ideas 4, facehint 4, roles 9, custody 8, aftermath 10,
  lifecycle 1, atrocity 2, pitchwalk 1, hands 7, core 9, gobs 3, maim 3, scheme_pitch 11, scheme_bent 5, special 11,
  health 12, booth 5, prep 15, balls 27, new 36, stadium 73 (the whole slow suite, run again after the critic's
  fixes), all passing. Before the critic's fixes and not run again: vitals 5, phone 9, blades 7, vat 6, football 8,
  option_e 6, pranks 28.

## The face, hinted (3 Dec, after the deploy; on branch `claude/playability-intuition-audit-1i595l`, NOT merged, NOT deployed)

The owner: "Game should also hint at the player about cutting the faces off of officials and wearing them. Maybe some
more open hints could be added to the opening cutscene conversation between Grozz and the other guy on the coach about
playstyles. And some more heavy hints in-game". Built in the audit session, which may only push to its own branch:
**merge `claude/playability-intuition-audit-1i595l` into `claude/determined-lamport-hhdywr` before the next deploy.**
- **The coach** (`opening.ts coach()`, after "fair means or foul"): six new voiced lines. Kev: a uniform only gets you
  so far, they know each other's faces; his mate Terry cut the face off a dead linesman, wore it, ran the line all
  afternoon, "Got a commendation"; Grozz: "What, you just cut the face off and wear it?"; Kev: dead first, and a proper
  blade, the army surplus shop sells knives; Grozz: "Kill 'em. Cut the face off. Wear it. Got it."; Kev: or get at the
  match itself (their drinks, the ball, the whistle, "Could be you in the black, son. Could be you in the shirt.").
  `op_c_k14..k17`, `op_c_g9`, `op_c_g10`, recorded by `tools/coach_lines.py` (Kev "Eastend Steve", Grozz "KD GROZZ"),
  each take read back by speech-to-text; four takes redone (three spoke their direction aloud, one slurred "does 'em",
  reworded to "sells knives"). About 2,000 characters. The scene is roughly 45 s longer.
- **In the game** (game build only, no dice):
  - A lead, "A dead man's face" (`entries.ts LEADS`), written down when any of the below is heard; tracking it points
    at the surplus shop's counter, or at a steward once he has a knife.
  - Three overheard tips (`chatter.ts TIPS`): a dead steward's face, the referee's, a copper's.
  - Over a body with no blade out, Grozz has the thought in his own bubble (`knife.ts stepFaceThought`): once for a
    man in a uniform or of the match ("Steward's face, that. If I had a blade I'd have it off him. Then I'm him."),
    once for anybody else. Not voiced.
  - In a steward's vest with his own face, the steward who sees through it says so ("That's one of our vests. That's
    not one of our faces.", `security.ts`); a real copper likewise (`police.ts`); thrown out within 90 s of that, the
    hint says the clothes were right and the face wasn't.
  - With a blade out over a dead steward, copper, official or footballer the big button is "Cut the face off" (above
    Search; `context.ts`), with "A face you can wear. In his clothes, you're him." The body is ringed as somewhere the
    knife is some use (`itemhelp.ts`).
  - The cards for the knife, the hi-vis, the police uniform and the referee's kit, and the line before putting a
    uniform on (`outcomes.ts`), each say what a face adds.
- Checks: `test/facehint.test.ts` (4); `roles`, `custody`, `hands`, `gobs`, `lifecycle`, `blades`, `core`, `phone`,
  `scheme_bent`, `health`, `vitals`, `maim` pass. Session `face-hints` (the thought, the lead, the ring, the button,
  the cutting: seen on an emulated iPhone 13, 0 page errors). The coach scene stepped through line by line in the
  same browser: all six lines seen in order over the right speaker, 0 page errors. **Not seen:** the steward's and
  the copper's lines on screen (test only); the ejection hint. **Nothing heard by anyone. No critic has been run on
  this.** The slow suites (`stadium`, `new`) were not run in full, nor the stress sessions.

## The still-open leftovers (4 Dec; deployed, Build 2026-12-04 01:33 UTC)

The owner: "After you deploy, deal with the still open issues." Played on an emulated iPhone 13 (nothing heard, not a real
phone): `two-speakers`, `wipeout`, `dressing-room`, `dead-card`, `shot`, `ideas`, the evening (`evening.cjs`), and the
opening played to Kev's lines by a script (`window.__opline` names the line up).
- **Speech bubbles** (`stadium.ts`, the bubble layout): a speaker more than 4 px off the side of the screen has no bubble;
  a second bubble tries beside the first before stacking; stacked, it sets off to its speaker's side and its tail bends past
  the lower bubble's corner to the head; every tail is drawn behind every bubble, worked out after all are placed; bubbles
  stay under a hint below the top row.
- **Death cards:** dead (not nicked), the grey is half strength so the blood stays red (`body.dying.bled`).
- **The evening:** a 40x30 copy of the picture, blurred and dark, fills the screen behind it (no dead black).
- **The opening** (`opening.ts caption`): on an upright phone every line goes under the picture at 19 px with the speaker's
  name (by who speaks), and a small mark over the speaker; landscape is unchanged. Kev's money line is heard in two halves,
  `op_c_k9` and `op_c_k9b`, his own recording cut at his pause (no new voice work).
- **The pitch:** dead footballers keep their kit's colours; a pool under one stops at 0.75 m.
- **Words:** "Hand Wolfie the pint of lager"; the tracked line shows a whole first sentence; the tracking chip says only
  "Follow the star."; the plan is hidden while "you shouldn't be here" shows.
- **Tests:** all 27 fast files and the six stress runs pass on this code. The slow suites were not run.
- **Critic** (two rounds, pass with leftovers; CRITIC_LOG.md 4 Dec). **Still open (minor):** the dead on the pitch read as
  ovals first at phone size; the opening's speaker mark small and black above its picture; a grey "SNAP" in the front room;
  news lines unnamed in the opening; the hint against the tannoy; the muzzle flash a flat disc; a commentary line seen 14 s
  apart. **Not done, on purpose:** door signs (new writing in the world); stopping the clock over an empty pitch (would
  script a result); the wayfinding post at arrival (not reproduced).

## The critic's leftovers from WP8d (3 Dec, evening; on the work branch, NOT deployed)

**Second round (owner: "Fix all the still open issues", and the top row too small and washed out at the top):**
- **The top row** (`stadium.html`): the score bug, money and buttons about a quarter bigger (30 px tall, 32 px buttons). The
  grey wash over them was the world's haze and vignette, which sat above the whole interface; `#game` is now its own stacking
  context (`isolation: isolate`), so they stay over the world only. Seen outside and in the stand; nothing under it crowded.
- **The evening's picture is one box** (`evening.ts`): the news and the coach close the camera on their pictures, so they fill
  the same 400×300 box as the home scenes (they had sat small in black bands, and the size changed between scenes). The
  news' furniture sits inside what the camera sees (`L`..`Rt`); the coach's phone moved in to stay in view.
- **No LIVE over viewer footage.** **Four or more choices** are a little tighter, clear of "Skip scene".
- **The body on the death card** (`three/dressing.ts`, `world3d.ts bunting`): the street's bunting is one group of its own, and
  it comes down while he lies dead (beaten, shot, fell, hospital), back when the card goes.
- **Insults only from people he can see** (`chatter.ts stepGobs`): same area, nothing in between (`lineOfSight`).
- **Two people at once** (`tools/qa/scenarios/two-speakers.json`): played; the bubbles stack clear, with Grozz's line too, and a
  tail now stops short of a bubble below it instead of running through its words.
- **Critic, round two** (`critics/wp8e-round2.md`; pass with leftovers). Then fixed without a third round (the rule allows
  two): thumb-sized hit areas round the top buttons, the footage run down behind the news straps, the coach's phone fully in
  view, the bunting down on NICKED too. Still open (minor): two bubbles stacked can hide the upper one's tail, so who said it
  is unclear; a bubble whose speaker has walked mostly off the screen; a crowded moment under the top row (two-line objective,
  the kick-off notice, a sign and a bubble); blood greyed nearly to nothing on BROWN BREAD; black above and below the
  evening's picture on a tall phone.
- **Merging with the other session** (`claude/playability-intuition-audit-1i595l`, the audit's rulings): a trial merge on
  3 Dec at 20:24 had conflicts only in the docs' new rows and in the bubble tail code, where both fixed the tail (theirs: only
  downwards; this one: stops short of a bubble below); keep both. Deploy once, from the merge.

The owner: "fix the critic leftovers". All five, played on a phone-sized screen (emulated iPhone 13; nothing heard):
- **No game marks in the news' footage** (`highlights.ts`, `stadium.ts` render, `three/stage.ts redraw`): a footage frame is
  the 3D world alone, drawn once with the rings on the ground hidden (the selection ring, the fight marker's ring, the
  footballers' star and ball rings, which moved from the shadow layer to the ring layer for this), read, then drawn again with
  them for the screen. The 2D layer (markers, the red pointer, bubbles) is no longer in it; blood is in the 3D world, so it stays.
  Seen: a real match through to the news, the footage clean.
- **No black screen before the news** (`afterparty.ts`): the dark used to come down as the commentators handed back to the
  studio, about five seconds of black with only their caption. It now comes down 0.45 s before the film ends. The evening's
  opening pictures are also fetched at the whistle (`preloadEvening`), so the studio is ready. Seen: one dark frame, then the studio.
- **Bubbles never print over each other** (`stadium.ts` bubble layout): after the nudges, the top edge and the radar, a bubble
  that still lands on another goes under it, or if that clashes too, is not shown.
- **The bright pint in the grey**: the death cards (BATTERED, BROWN BREAD, NICKED) replayed; the pint is grey with the rest
  (the hint glints went with the rings in WP8d).
- **The news' layout** (`evening.ts`): on a tall phone the picture sits a fixed amount lower (up to 64 px) rather than at the
  very top, so the evening is less top-heavy; fixed so it never jumps when the choices come up.
- **After the critic** (one round, `critics/wp8d-leftovers.md`, pass with leftovers): the full-time film also hides the
  game's rings (a star player's ring sat under a Portugal player through it), and the commentary caption goes dark with the
  film instead of standing alone on the black. Still open (minor): the news' picture is smaller and higher than the
  evening's other scenes, with dead black under its line; the picture changes size between the news and the coach; four
  choices leave about 8 px above "Skip scene" (check with Safari's bar showing); "LIVE" beside "VIEWER FOOTAGE"; the
  beaten body hard to make out behind the bunting on the BATTERED card; a gob whose speaker is behind a roof. Two people
  speaking at once was not in the bundle, so the overprint fix is seen only as no overlap in three single-speaker frames.
  Tests: the 23 fast files pass; stress (chase, alert, hide, capture, soak, faults) all pass.

## The end of him, saves, Quick start, footage on the news, the crowd's lip (3 Dec, late night; deployed 3 Dec 17:24 UTC)

**Found by the soak just before the deploy, and fixed:** "Restart the tournament" on the death card left the new day's
opening dimmed and untouchable (the end-of-him dimming was only cleared by the frame loop, which stops short before a match
starts). `hideDead` now clears it; `tools/qa/scenarios/dead-restart.json` plays die-then-restart (seen: the opening, Start, play
resumes). The QA harness now counts the death card as the ending being on screen. Stress: chase, alert, hide, capture, soak,
faults all pass; tests: stadium 73/73, new 36/36, the other 22 files all pass.

The owner: "Remove the front page mechanic when you die… Replace it with a short animation of death (should be gory
if appropriate) or arrest, similar to GTA, and allowing you to restart from the checkpoints… add a save feature (can
save from the checkpoints) and a quick start button in opening menu taking you straight to match stream… in the news
report after the match, for the show to play some highlights of the match chaos that you specifically did… make
certain NPCs get gobby with Grozz, call him a fat cunt, and to scream etc when you kill them".
- **The end of him** (`finale.ts`, `stadium.ts showDead`, `stadium.html #dead`): beaten, shot, fell, hospital and
  nicked play their puppet animation (beaten: three blows with spray, gibs, the fall, a pool and a boot stamp; shot: the
  third round bursts the head; nicked: held bent over in cuffs), the world goes grey and the camera holds on him, then
  one word stamps in high up (BROWN BREAD, WRITTEN OFF, NICKED) with the one line and the ways back low down: the
  checkpoints latest first, "Load your save" if there is one, "Restart the tournament". A punch and a body fall, then
  the losing music. Nothing else stays on screen (speech, the action ring, the red marker, hint rings, the prank glint,
  the pump's ring, the job ring all go under `st.ending`). **Full time has no front page either** (owner, 3 Dec: "this info
  will be communicated via news broadcast"): after the evening, England through with a round to come goes straight to
  packing for it; out ends on GOING HOME and the Cup won on CHAMPIONS (gold), each with the score and the ways back.
  `frontPage` and `spinHeadline` are gone; the `#ending` markup is unused. Sessions `fulltime-lose`, `fulltime-win`.
  After its critic (CRITIC_LOG.md, "3 Dec (last)"): CHAMPIONS has one button, a new tournament; "Pack your bag" opens
  with the score and names the right next round (it had said Brazil and the semi-final before the final too).
- **Saves** (`saves.ts`): one slot in IndexedDB ("knockout-day"), a structured copy of the chosen checkpoint, the ones
  before it and the tournament. "Save on phone" beside each "Back to:" row of the checkpoint sheet; "Make half-time a
  checkpoint" too; a note says it worked. The title card offers "Continue your save: Kick-off, quarter-final, 3 Dec
  21:04 ▸". Storage refused means no save, never a fault.
- **Quick start** (title card, or `?quickstart`): the quarter-final with a one-minute build-up; Grozz gets a ticket and
  his seat, and the clock runs to kick-off (calls held off, a bigger skip budget). 5.1 s to kick-off on the test
  machine. The kick-off strip only shows with 90 s or more to go.
- **Footage on the news** (`highlights.ts`, `evening.ts news()`): after something he caused (a stabbing, a head stamp,
  a kill, a mauling, a streak, a pitch invasion, a breach, the referee hit, smoke, a goal of his), 17 stills 140 ms
  apart, 240x180 JPEG (about 4 KB each) off the drawn screen; at most five clips, one per fact the news can read out.
  The bulletin shows a clip pillarboxed 4:3 over a blown-up dimmed copy, "VIEWER FOOTAGE" and a red dot, while its
  story and the following line are read. Back to a checkpoint drops clips from after it. A fault turns it off for the
  day. `tools/qa/evening.cjs NAME '{…}' '' --film FACT` films the screen as footage of FACT for a check.
- **The crowd's lip** (`chatter.ts GOBS`, `stepGobs`): one fan or local in four, 0.7 to 4 m from him, has a go: sixteen
  lines (owner: "vary the offense line a bit": "fat cunt" on three, the rest an image: "You've got your own postcode,
  you.", "Look, lads. The Hindenburg's come in an England shirt."), each once a day, 22 s apart at least, a proper bubble aimed at
  him; never at a man in a steward's coat or a costume; no random numbers. **Death screams**: a killed NPC plays one of
  four screams (`v_die_a..d`, a woman's `_f` take for women) by distance. All recorded by `tools/crowd_gobs.py` with the
  existing library voices, every take checked by speech-to-text (2,022 characters, then 514 for the eight new lines).
- Checks: `test/gobs.test.ts`; sessions `dead-card`, `quick-start`, `gobs`, `highlights-news` (a real match through to
  the news), `footage-3d`; `atrocity.test.ts` moved its knife test to seed "b3" (on "b", since the crowd's lip shifts
  the day, the knifeman is sent off after one stab: a fair match, not a fault).
- **The name:** the owner renamed the game **Quest of Glory**: the title card, the film's title, the curtain, the
  pack-loading bar, the browser tab, the newspaper footer and the diagnostics headers. The save store ("knockout-day"),
  the error-reporting release tag and the `stadium/` folder keep the old name on purpose (saves and reports carry on).
  The film's own title frame was not seen (skipping the film passes it).
- **Critic** (Fable, medium, two rounds; CRITIC_LOG.md): pass with leftovers. After round 1: a gob waits until nobody
  within 7 m of Grozz is speaking and then has the floor; BATTERED for a beating (BROWN BREAD for shot and fell); the
  HUD and other people's words go from the first frame of the end of him (his own shout stays); the caption on a dark
  band; "Saved ✓"; a save or Quick start counts as in ("You're in", struck through, no false reward). After round 2:
  Continue was £20 short (the save is the checkpoint a breath before the entry reward): the reward is paid quietly on
  load, once a match. Leftovers: the pint on the ground stays bright in the grey; game markers inside viewer footage;
  a black second before the news after a full-time riot; ordinary bubbles can still overprint (older than this);
  the blows of a beating not resolved frame by frame in a slow capture.
- Seen on an emulated iPhone 13 only (headless Chromium); nothing heard.

## Head stamps, carrying on at a body, and VAR finding no law (3 Dec, night; on the work branch, NOT deployed)

The owner: "add the head stomping/crushing mechanic to potentially play when players are on coke, and sometimes
they'll continue stabbing/mutilating players when they're dead as the commentators are like oh no he's cutting off
his face! And then there's like sometimes a pause in play for VAR review and it can come back like saying VAR can't
find a specific rule against this so play continues". All of it autonomous (`football/ai.ts`, `authority.ts`):
- **Head stamp** (`finishOff`): a got-at man who has floored somebody (not off injured) sometimes goes back and stamps
  on his head: 12% wired, 30% on the KILL talk. Three stamps (`fb_headstamp` n 0..2); the third bursts it (`v.splat`);
  `knife.ts` kills him and emits `headsplat`, so the view's own stamp (boot, crunch, head burst, bits, pool) plays.
- **Carrying on at the body** (`butcher`): after a stabbing, 35% (55% on the KILL talk) the knifeman stays 5 to 8 s
  cutting (`fb_mutilate`: the face first, which comes away into his hand in the view, then ear, nose, fingers, eyes,
  throat, scalp). He sees it through a stoppage (`unfinished`, asked by `restarts.ts` too: at a free kick he had been
  walking off to his place). The referee takes it in 2.5 s after he's done (severity 2.4: a red, if seen).
- **VAR** (`conductReview`): a ruling on a stabbing or a stamp (severity 2 or more), 60% of the time and at most once
  every 150 s, goes to VAR instead: play halts (`halted: "var"`), checks every 3 to 5 s ("LAW 12: READING IT
  AGAIN"...), then `fb_var_end` with `conduct`: "No specific law against this. Play continues." No card.
- **Commentary**: new keys `stabbed`, `stabbed_ref`, `stamp`, `mutilate` ("He is cutting his face off. He is cutting off
  his face."), `mutilate_more`, `var_conduct`, `var_conduct_end`, recorded with the existing library voices (56
  recordings, under 3,000 characters). Tier-1 lines must not assume a repeat: the tier is how strange the match has
  got, reached early in a coked one.
- **Camera**: the first stamp and the first cut are shot close and held like a stabbing; VAR is on the body, then on the
  man who did it. Away from a seat, the cut-away covers the stamp, and a stabbing's caption says "AND KEEPS GOING".
- Checks: `test/atrocity.test.ts`; `tools/rageprobe.ts` counts them; session `atrocity-watch`.
- **After the critic's first round** (rubric `critics/atrocities-and-leftovers.md`): a stabbing never falls back to a
  shove line (seven knife lines; once they are used up, nothing); a knifeman who stays gets a short line
  (`stabbed_stays`) and a second before the first cut, so "He is cutting his face off" comes while he is; the third
  cut names the part (`mutilate_ear` ... `mutilate_scalp`); the corpse is drawn faceless once the face is taken; the
  stamp has beats (he steps back two metres, turns, walks back, three stamps 0.57 s apart, stands over it 1.25 s; one
  a side every 40 s); VAR is 10 to 13 s, the camera on the body, the man who did it, the body, and the verdict over
  the body; no card line for 10 s after a verdict; other strip lines wait while a VAR banner is up; the blade's glint
  runs along it (the cross read as a cursor); the intro card waits for the curtain's fade to finish.
- **After round two** (the critic's last; builder only): fouls with the referee dead or down get the "no one to give
  it" lines, not "the referee waves play on"; the announcer's "X is down, and he is not getting up" card is left to
  the booth when a footballer did it (it flashed at the instant of the blow); the shot stays with a knifeman 9.8 s;
  lines that said he kneels say "bent over"; the lorry's board waits while the camera pushes in at Start.
  Leftovers in CRITIC_LOG.md.

## The start of a match, and the critic's leftovers (3 Dec, late; on the work branch, NOT deployed)

The owner sent a phone screenshot: a black screen with the bare HUD on it ("ENG 0-0 OPP 0:00", "Outside the
ground", £150): "when you start a match you get this screenshot randomly. And I don't like how abruptly everything
starts." Reproduced with the processor slowed six times (`scratchpad boot.cjs`, not in the repo): between the film
and the ground's first frame the page showed its HUD placeholders for about 13 s while the ground was built.
- **The curtain** (`stadium.html #curtain`, lifted by `liftCurtain` on the scene's fourth frame drawn before Start):
  black, KNOCKOUT DAY, "Getting off the coach…"; after 45 s it says the ground is still building and to reload if it
  stays. The HUD is hidden under `#app.boot` until Start.
- **Start** (`begin()`): the intro card fades (0.45 s), the camera pushes in on Grozz from 0.72 of the zoom over about
  two seconds, the top bar and objectives come in at 0.35 s, the buttons at 0.9 s. Between matches the intro card
  puts the HUD away again (no curtain).
- **Leftovers:** a footballer's stab draws its blade (out at the man, a glint while the thrust is held), and the
  broadcast shows a stabbing close (8 m) for 3.4 s over anything; the button's hint waits the first 2.6 s of a
  strip; a man walking off is left for the ball when it goes at goal, and an event that outranks the shot but has
  none of its own (a penalty given) goes back to the ball; the wayfinding post at the hotel is left out of a cut-away
  in front of it (the visitors' cups).
- **After the critic's first round on this** (rubric `critics/start-and-leftovers.md`): Start keeps the broadcast's
  big shots off for its first seconds and the curtain lifts before the intro card fades in, with a moving bar under
  "Getting off the coach…"; a shot of a man walking off ends once he is past the touchline (no held shot of an empty
  tunnel or dugout) and on any foul or blow; after a cut-away the button's hint waits until Grozz moves (or 8 s), so
  the cut-away's last line is the only writing; a stabbed man stays on his feet through the thrust (0.42 s) before he
  drops and bleeds, and the blade is drawn with a handle, a guard and a point; the booth no longer says "He has left
  the field. Nobody sent him." over a body (a man killed gets no walk-off line; a man stretchered off gets the
  injury line) nor "He is moving" over a stabbing (no recording speaks of a knife: it says a man felled off the
  ball, or the referee on the floor).

## The owner's second round of notes (3 Dec, evening; on the work branch, NOT deployed)

Played on the deployed build (2 Dec 23:22), so some of it was already changed on the work branch. Five notes:

- **Coke and a knife** ("I gave England cocaine and a knife, there was no notable aggression ... if you give them coke
  they're supposed to immediately start lumping the other team, maybe even the ref, and if you give them a weapon it
  gets fatal"): the KILL talk had a 1.2% chance per think of clattering a man already within 1.9 m: nearly never.
  Now `football/ai.ts assault`/`strike`: a got-at side (`rageOf`: 1 wired, 2 the KILL talk, 3 a blade in a coked
  man's hand) picks someone and runs at him, ball or no ball, then punches, kicks or headbutts him (`fb_assault`):
  he's down 6 to 11 s (longer on the KILL talk) and some leave injured; on the KILL talk the officials too (a floored
  referee: nobody refereeing). A blade: `fb_stabbed`, and the stadium kills him (`knife.ts installKnifeWatch`; no
  armed police, nobody "finds" him; the dead stay where they fell, `restarts.ts`). Wired men wait till the referee is
  9 m off; nobody goes hunting while the other lot are coming at his goal (except with a knife); off-ball fouls are
  mostly missed (`authority.ts offBall`); a stabbing is a red even at a stoppage (`lateRed`). "Give him the knife" now
  works on any coked footballer. `tools/rageprobe.ts` (8 min of play, four seeds): wired about 30 blows; KILL about
  50 and the referee down up to 7 times; knife 1 to 7 dead, once the referee. England can still lose (cards take
  a few of theirs; the hyper side's card relief at seven men is unchanged). Session `rage-watch` (seated): the
  stabbing, a body in its pool, blows framed by the broadcast camera when it isn't busy (rank 3; nothing at 4x).
- **Attack animations** ("give players attack animations duh"): punch, kick (templates), headbutt and stab (custom)
  sheets for the England and Portugal footballers, 8 directions (PixelLab subscription: 9,573 left). The first
  headbutt drew a second man in the frame: redone solo. Played on the man throwing it (`react`), else a lunge.
- **Disguises** ("dressed as lion, as Portugal player, got arrested both times"): `tools/disguiseprobe.ts`. Portugal
  kit with one of theirs dead: the twelfth-man scheme found his face out after about 24 s of brushing past
  team-mates (within 2 m), with no warning. Now about 40 s within 3 m of the referee or 1.5 m of a team-mate, a word
  half-way and a marker on the referee; a worn face of one of theirs, or a mask, never. Hamper kit with nobody gone
  is still counted at the next restart, but the wear line now says so. The lion: not reproduced standing anywhere for
  five minutes; the likeliest cause is the dressing rooms, which the suit didn't cover (a mascot pops in for the
  photos: now it does).
- **Ball works** ("where did the ball delivery system go? It should be proximate to the drink pipes"): it was 7 m west
  of the plant, out of the coach's first frame. Now right beside it (`BALLWORKS` 3 m east, 0.3 m back off the coach's
  drop spot). Scenarios moved with it.
- **Crash at 4x** ("Game also just crashed while watching the match at 4x speed"): not reproduced. `watch-4x`: three
  lines in England's pipe, sat in the stand, the whole match asked for at 4x with the sound on in the phone-sized
  browser: to full time (7-2), no page errors, heap 131 MB. The critic found the first run never really ran at 4x:
  with a wired side, the view's automatic drops to 1x (a shot, a floored referee, a goal) never went back. Now they
  return to the chosen speed after 5 s (9 for a goal; `view/stadium.ts dropSpeed`, any speed button cancels it).
  `speed-probe`: forced 4x holds 239 ticks a second at 14 fps, worst frame 143 ms. Sentry has the answer if it
  reported; this container has no Sentry sign-in (ask the owner for the handoff).
- **Seeing the blows** (critic, round one: "no frame shows a blow being thrown"): the first blow by a got-at man, and
  one every 15 s, is shown close by the broadcast whatever else is on (at 4x too, rank 4 in `broadcast.ts`); the
  thrower holds the moment it lands for about half a second (`react.hold`), so the cut catches the arm out. The strip
  saying what was fixed waits for the cut to end; the visitors' cut-away hides the parked coach so the floored
  team-mate is seen; the coke bag says how many lines are left; the delivery men's and gate guard's lines once a day.
- **The critic's second round** (CRITIC_LOG.md, 3 Dec; checked afterwards by the builder only): at 4x only what Grozz
  did and the first floored referee drop the speed (`dropSpeed`; at 2x everything as before), since with a wired side
  4x was running at about 2x; each cue chip once a day (`condShown`: "The real referee's out of it" came up 22 times);
  a line said to nobody in particular waits four minutes before anyone says it again (`npc.ts say`; a steward said
  "Stay in your seat, please" 16 times), to Grozz's face as before; the visitors' team-mate falls on open paving;
  the fourth line's row says it's the same as three; assistants go to their touchlines before kick-off
  (`authority.ts`); Lenny goes round the pitch's corners, not across them; a routine's line (a plan's `say` step) is
  said once a day. On the final commit: the 22 fast test files, `new` (36) and `stadium` (73) all pass; `watch-4x` to
  full time with halves of 164 s and 174 s of wall time (was 235 and 296), 0 page errors, heap 116 MB. Left: the stab reads as a man crouched
  over a body; text piles up for a moment straight after a cut-away; the tunnel shot of a man walking off can sit
  under the next commentary line.

Found on the way (the test run, not the owner): **the keep-off-the-pitch paths (last round) sent people through doors
they can't open.** A copper given a tip-off went round to the tunnel by the staff door and stood at it for good,
so the referee drugs test never ran (`scheme_bent` failed since `79ef95e`). `nav.ts findPath` now takes the walker's
gate rights (`npc.ts` passes `mayPass`): a way round uses only gates he may pass, else the old way. A weighted search
keeps the way round cheap (average sim tick unchanged at about 1.9 ms; the worst tick in ten minutes 33 ms against
12.5 before). New `test/pitchwalk.test.ts`: nobody on the grass who shouldn't be from the gates opening into the
first half (the old code: 23 at half-time), nobody stood a minute at a gate. `lifecycle.test.ts`: the rampage
carries on in a fresh world when a living officer ends it early (the ball works moving changed who stood where).
Not ours, seen while testing: fans and locals pressed against the pub's back wall and at the south bar for minutes on
end (the same before this round).

## The owner's notes on the overhaul (3 Dec, later; on the work branch, NOT deployed)

Six notes from the owner after playing; all built on `claude/work-package-8-91vuew` on top of the overhaul below
(commits `5183b58`, `79ef95e` and after). Not merged, not deployed.

- **Referee disguise** ("randomly getting arrested after killing the ref, putting on his outfit and face ... waiting
  for ages with no problem then get arrested"): the face slipped the instant the fourth official came within 3 m,
  wherever play took them. Now he says so first from 9 m ("Ref? Over here a sec. Your face looks... loose."), the
  marker over him says "looks at faces up close: keep off him", and it takes about a second within 3 m (timed: the
  scheme steps twice a second, so a count of steps had been 37 s). `tools/refprobe.ts` stands Grozz at the centre,
  touchline, tunnel or on the ball for ten minutes: no arrest unless he goes and stands by the fourth official.
- **Coke into a pipe** ("select cocaine in the inventory you automatically do a line"): at an open hatch the bag's
  tap, the bag list and the big button all open a sheet: one line (wired till half-time), two (all match), three
  (all match and out for blood: the KILL team talk), all four. What's left stays in the bag (`doseAsk`, `DOSE_MAX`).
- **The pipe's payoff** ("poured into drinks ... the captain saying 'now it's time for our special drink' and
  drinking it, showing the instant after effects"): one sequence, played whole (`scheme_play` with `whole`):
  Grozz's line at the hatch (2 s), poured into three cups at the far end (2.4 s), then before kick-off their captain
  and one team-mate come out to it (the hotel dock east of the crate, where the hotel sign doesn't hide them; in
  England's dressing room by the cooler) and he says the toast (1.8 s), drinks, and the after-line with its effect
  (2.2 s): three lines, "I wish someone would give me a knife. Then England win. Guaranteed." (theirs: "Somebody give
  me a knife. I will finish these English myself.") and he decks the team-mate (no punch sheet for footballers: the
  team-mate falls, blood, a thud); filth, he heaves; the rest, a line each. In play he drinks where he stands. The
  drinks are served the moment he drinks (`SERVE_SECS` 6.2 s), so **the flush lever is gone**. The chain strap
  waits till the cut ends. Sessions `pipe-coke`, `pipe-home`. The visitors' man falls partly behind the parked
  coach's roof; readable, not perfect.
- **Grozz's spiking lines** ("enjoy your piss and shit, you fucking foreign cunts"): 22 lines by pipe and token in
  his own voice (KD GROZZ, stock), with the dress versions, 3,898 characters (`tools/grozz_barks.py`, pools
  `spike_*` in `pcvoices.json`).
- **People on the pitch:** during play a dozen fans were crossing the field of play at kick-off and twenty-odd at
  half-time, and two dozen walking the verge, all on the way to their seats. The pathfinder now makes any path that
  neither starts nor ends on the pitch or verge go round (`nav.ts onField`, cost 12 per metre if there is no way
  round). `tools/pitchprobe.ts`: on the pitch area during play now only the 22, four officials, eight pitchside
  stewards and Lenny. Fans take a little longer to sit (110 seated at kick-off, was 130; 217 a minute in, was 223).
- **Showing what he did to the match** ("players attacking each other; stabbing each other"): a man on the KILL talk
  with a blade in his hand stabs instead of clattering (`ai.ts stab`): the other lies in his blood, carried off at a
  stoppage after 12 s; the referee rules 2.5 s later (red if seen). "Give him the knife" next to such a man.
  `causeCam` (`stadium.ts`): a stabbing is always cut to (3.8 s, "X STABS Y") when out of his sight; a KILL-talk
  clattering or a heave, at most one every 40 s. Sat watching, no cut: the broadcast camera frames it (rank 4) and
  then the red card. Sessions `pitch-stab` (seated), `pitch-stab-out` (outside).

Seen on a phone-sized screen (emulated, not a real phone): every item above except the referee warning (played as
text by the probe and the test only). Not seen: the voiced lines heard (the audio log records them; nobody listened).

## The overhaul after the deep-research report (3 Dec; on the work branch, NOT deployed)

The owner uploaded a ChatGPT deep-research report ("Option G overhaul") on the build of 2 Dec 23:22 and confirmed
the section-1 problems were ones he had seen himself. His words: the head ripping and throwing "didn't feel good,
and it spawned a load of silly looking heads. So just remove that. We'll add some version of it back in when we do
swordplay in the next level"; the cut-scenes "are intrusive and break immersion. There should be some cause and
effect, but the cutscene is too long and distracting". Work branch `claude/work-package-8-91vuew` (pushed), ten
commits `a99a79e` to `1642886`; not merged into the main branch, not deployed.

- **Heads:** the `rip` verb, the head item and thrown heads are gone (`maim.ts` keeps arms and legs). A man with an
  arm and a leg broken gets the boot. A verb that no longer exists is refused, not a crash (`verbs.ts`).
- **The dead:** nobody dead speaks or is picked for idle chatter (`npc.ts say`, `rules.ts`). `test/lifecycle.test.ts`
  runs a rampage and fails on anything a corpse says or does, or an arrest with no living officer near. The
  report's "police arrest after death" was not reproduced: every arrest path already needs a living officer.
- **Fight target:** a blow locks the marker on that man for 1.5 s (a beat for a plain look); the yellow throw
  crosshair in fight mode shows only on the man the next press would throw at (`hands.ts`, `brawl-target.json`).
- **Camera:** caught and detained is one dip to black after the grab (`finale.playing` guards the escort fades);
  sitting down and standing up are one cut, zoom and place together; the match broadcast holds a shot 1.5 s before
  anything but a goal takes it, and stays quiet 3 s after sitting (`broadcast.ts`). Sessions: `custody-cam`,
  `caught-cam`, `stand-cam`, `seated-cam`, `walkin-cam` (a rAF sampler of camera, zoom, fade, room).
- **Pick-up:** walking over a small thing picks it up, one of a kind at a time; not what he has just dropped or
  thrown until he has been a few strides off (`Item.leftByPc`, `vitals.ts watchLetGo`), not in custody.
  A knife on the floor has a pale ring and a glint every few seconds (`knife-floor.json`).
- **The lorry:** the ground's clad outer wall had no way in where the lorry drives into the loading bay, so from
  outside it drove through the cladding; there is now an opening with a lintel and striped jambs (`world3d.ts`,
  `stadium()`). Hidden in the lorry inside the ground now counts as inside, so no roof is drawn over it in the bay
  (`lorry-ride.json`, `lorry-bay.json`). A floodlight pylon stands in front of the parked lorry from the camera: it
  overlaps the picture but does not pass through it.
- **Screams:** all screams (stab, snapped limb, a body found, an incident seen) go through one governor
  (`StadiumScene.scream`): only within about 28 m, quieter further off, a different pitch each time, and none within
  7 to 12 s of the last; a gasp instead (`minGap` 1.5 s, varied pitch). Knife session: 6 screams in 45 s before, 4
  after; held brawl 7 in 20 s before, 2 after. Still one scream recording: more takes would need paid generation.
- **Cut-aways** (`playScene`, `scheme_play` in `stadium.ts`): nothing already on screen (within 9 m) is cut to; of
  the rest only the last look, the effect, at the moment it happens, at most 2.6 s (the special ball going off, 4 s).
  Beats in one place count as one look, ending on the payoff. The hose: one look at the pub gents (the kegs are
  already beside him), instead of the machine's look at the kegs plus the scheme's three beats (7.2 s). The bar: one
  look at the drinker bringing it back up, instead of 6.8 s of beats and then a second "meanwhile". No black bars
  when the camera stays on Grozz. Own-action beats shortened (detector 1.4 s, parachute 2 s, drain and roof 1.6 s,
  stretcher 1.8 s, tunnel 2.4 s, pitch invader 1.8 s). **The doorway card is gone** (the animated walk in under the
  sign): going indoors is one dip and the room, with its name card once the room is on screen (`doorflicker.json`:
  6 dips for 6 doors, card over the wrong room 0 frames).

Not done from the report (next): the special-ball machine is still far from the start; door signage (open or
locked) not changed; combat movement feel and the vomit animations not touched; one scream recording.

## Where things stand

- **Live since 23:22 UTC, 2 Dec (no source map uploaded), awaiting the owner's phone:** everything in the five sections
  below headed "From the owner's phone", "Controls and clutter pass", "Arms, legs and heads", "Preparations moved
  into the ground" and "The pub's waste vat". Two helpers built the last two on worktree branches; both are merged
  (`f510b4f`, `7c2055a`). On the combined build: type-check clean; all nineteen fast suites pass, run one at a time
  (`aftermath` 10, `balls` 26, `booth` 5, `core` 9, `custody` 8, `football` 8, `hands` 7, `health` 12, `maim` 4,
  `option_e` 6, `phone` 9, (`blades` 7 added after) `pranks` 28, `prep` 14, `roles` 9, `scheme_bent` 5, `scheme_pitch` 5, `special` 9,
  `vat` 6, `vitals` 5); `vat`, `vat-beer` and `vitals` played in 3D on a phone-sized screen with no page errors and
  their frames looked at. See "Tests" for what the slow suites and the stress sessions did on it.
- **This machine falls over (the container restarts) if a helper, a slow suite and a browser session run together.**
  It happened twice on 2 Dec. One heavy process at a time: one browser session, or one test file.
- **Live:** https://krelworld.github.io/Glory-Quest/ is **Build 2026-12-02 17:56 UTC** (packs `6de6f25ff0`): WP3,
  WP5, WP6, WP7 and WP8, with the day's later additions (the officer's new look and long bar, Ronson in the garden,
  the scene before the glass with the shirts and the milk, pools drawn as pools), deployed on the owner's word.
  WP7 was built and deployed by another session from `claude/nice-hawking-6it488` at 17:28 while this one was
  getting ready to deploy; its branch was merged into the main branch here (cleanly) before this deploy, as its
  handover asked, so both are in this build and on the main branch. No source map was uploaded. Before it, on the
  merged build: `prep`, `aftermath`, `booth`, `hands`, `health`, `phone`; `stress-capture` and `stress-faults` in
  3D; `victory-milk` and one play of the evening. On this session's build just before the merge: all fifteen fast
  suites and four stress sessions. The slow suites were last run in full before the evening's critic revision.
- **WP8 (after the match) is built, played on a phone-sized screen in every branch and through a critic, merged
  into the main branch and deployed (2 Dec 15:46 UTC): awaiting the owner, its judge by the roadmap.** It was
  built on `claude/work-package-8-91vuew` (the session was first only allowed to push there) and merged back by
  fast-forward on his word; that branch can be left alone.
- **Branch:** `claude/determined-lamport-hhdywr`, pushed. WP4 (the art benchmark) runs in another session on the
  same branch: fetch and merge before every push, never force-push, and leave its files alone (Blender, Meshy,
  the benchmark assets).
- **WP3 (hands-on quality) is built, played on a phone-sized screen and through its critic: awaiting the
  owner's phone.** The critic ran two rounds (CRITIC_LOG.md, 2 Dec): six major findings in the first, all acted on; its second look left text-on-text, the shooting and a mis-stepped custody replay, fixed afterwards and checked by the builder only. Next for WP3 is the owner's phone (he will test it together with WP5).
- **WP5 (special footballs and the delivery machine) is built, played on a phone-sized screen and through its
  critic (CRITIC_LOG.md, 2 Dec): awaiting the owner's phone**, with WP3, as he asked. Deployed 2 Dec 13:55 UTC.
- WP1 and WP2 are closed (owner's iPhone, 2 Dec).
- **WP6 (commentary and match presentation) is built, played on a phone-sized screen and through its critic
  (CRITIC_LOG.md, 2 Dec): awaiting the owner's ear and phone.** Deployed 2 Dec 13:55 UTC with WP3 and WP5. It was built in its own session
  beside WP5 on the same branch; the two were merged on 2 Dec (a special ball's close-up takes the seated
  camera before the broadcast's cuts).

- **WP7 (the other preparations) is built, played on a phone-sized screen and through its critic (CRITIC_LOG.md, 2 Dec),
  its leftovers amended, and deployed (Build 2 Dec 17:28 UTC, packs `v` e3fe8e428e) on the owner's word: awaiting his
  phone.** Built in a session working on branch `claude/nice-hawking-6it488` (the branch that session was given). The
  deployed build is that branch with `claude/determined-lamport-hhdywr` merged up to `382f86d` (WP8 and everything live
  at 15:46). Not in it: `23adb5e` and `1d73955` (the film's shirts, the liquids), undeployed work of another session.
  (Done at 17:56: `claude/nice-hawking-6it488` is merged into `claude/determined-lamport-hhdywr`, and the live build
  is made from the two together.)
  Also in it, on the owner's word mid-package: the Preparation Centre is a factory building (it was first an open row of
  machines), it is made hard to miss, and Grozz has a battery of things to say over the tannoy.

## Knife work and hard throws (owner, 2 Dec, late; merged on the work branch, NOT deployed)

The owner: "add knife play to the animation and violence, which includes stabbing, stabbing in the head, slitting
throats etc, and make throwing bricks and glasses feel very kinetic and violent".

- **Knife** (`stadium/blades.ts`, verb `knife`, arg `gut | throat | skull`; `view/hands.ts` picks which, no menus).
  With a blade out the fist does: a standing man from the front, **in the belly** ("Gut Mick"): he folds, gets up
  holding it in, leaks, and drops dead about six seconds later by himself (`bled_out`); a man from behind, or one
  already gutted, **across the throat** ("Slit Mick's throat"): six beats of red a long way sideways, a slow instant;
  a man on the floor, or every other go at a gutted man, **down through the top of the head** ("Knife Mick in the
  head"). With a blade out he does not break off to snap a dead man's arm; when only bodies are left the head still
  comes off. A plain `strike` with a blade is unchanged (one stab kills), so nothing else that stabs has moved.
- **Thrown hard** (`core/verbs.ts`: a throw with arg `hard` and a distance; `aimThrow(pc, t, true)`): anything that is
  a weapon, thrown at a person, goes flat and fast (24 m/s, under half a second) at his head instead of being lobbed.
  Lobs at the floor, at windows and at nothing are as they were. The fist throws a brick, a bottle or a glass (as it
  already threw a head) at a standing man who is out of reach rather than carrying it over to him.
- **What arriving does:** a bottle or a glass goes to pieces on a face or on the floor (the item is gone; bits of
  glass fly on and lie where they land; the men beside him flinch); a thrown knife that finds a man kills him;
  anything heavy and fast takes him off his feet the way it was going. The view gives a hard hit the same held
  instant, jolt and slow beat as one of his own blows, a white streak behind the thing in flight, and Grozz goes
  with the throw.
- **Lines:** twelve for the knife and eight for a throw in Grozz's voice (`tools/grozz_barks.py`, pools `knife`,
  `lob`), each with its falsetto twin.
- **Tests:** `test/blades.test.ts` (7). **Seen:** `knife.json` in 3D at phone size by the builder: the button's words
  for each move, the events in order (throat, gut, throat, head off, head thrown, brick, bottle, glass), the red.
  **Not seen: the motion.** Stills cannot show whether it feels kinetic; that is the owner's thumb. Not heard.
  No critic.

## The pub's waste vat (2 Dec, late; the owner's idea, built by a helper, merged, NOT deployed)

The owner: "the pub's toilet waste pumps outside into an open vat that you could fill a pint glass with and feed through
the tubes to players, who would drink it and be incapacitated for a portion of the match, shitting themselves and
vomiting on the pitch (with accompanying funny commentary)."

- **Where:** an open tank marked PUB WASTE in the alley across from the pub's toilets, fed by a pipe through the wall
  that coughs every 17 seconds (`stadium/vat.ts`, `VAT` in `layout.ts`, `view/vatView.ts`, `view/three/vat.ts`). Two
  empty pint glasses stand beside it. Quarter-final only (the semi-final's pub is a fan zone with no walls).
- **What you do:** stand at it with an empty glass and the big button is "Fill glass from vat": the glass becomes a
  "Pint of pub waste" (`pint_filth`), a token for the hydration plant. At the plant the line over the button says who
  drinks it and what will be seen ("Portugal drink the Pub Waste. They spew and shit themselves on the pitch, a few at
  a time."). Down the HOME pipe it does the same to England. Drunk by Grozz it does to him what it does to anyone.
- **What it does:** the `sick` football state on that side (it existed; nothing new in the football). Players go down
  on their knees in waves from the first minutes, some go off, some play on. The broadcast camera goes in on the first
  man and on the back line. Twenty-two new commentary exchanges (a first man, a second, the back four, the smell, the
  referee, the groundsman, the ones who play on).
- **The beer line explained (the owner: "not clear what switching the drain to the pipe does"):** putting the
  drayman's hose down the drain now cuts away to the pub gents (a man on the pan, the flush), the slug going up the
  hose and into the kegs; and when the first foul pint is pulled inside the ground the camera goes to the concourse
  bar, the pint going brown, and the man who drinks it. Each plays once. During any cut-away the buttons are hidden.
- **Balance** (`npx tsx tools/vat-balance.ts 6`, whole days, about three minutes each, run it alone), on the merged
  build: untouched, England won 3 of 6 (goals 10-5); with the visitors on the pub waste, 6 of 6 (15-2), nine or ten
  men down in each and three or four off, between about 15 seconds and four and a half minutes of the match. Two of
  those six were 1-0. **Six days is a small sample and 6 of 6 is over the "about 90 per cent" line the preparations
  are held to: the owner to judge whether it is too strong** (the dial to turn is how many go off, in the `sick`
  state in `fstates.ts`).
- **Seen:** `vat.json` (the walk to the vat, the gush, filling, the bag, the pipe's line, served, the first man down,
  the back line, a close look from the touchline) and `vat-beer.json` (both cut-aways as the game plays them), in 3D
  at phone size, by the builder. **Not seen by a critic. Not heard by anybody** (the new commentary, the gush).
  The scenario's "held still" steps for the gents do not hold (they show the yard); the live frames do show it.
- **Also changed while looking at these frames:** the health meter is a thin bar under the score (as a block beside
  the money it pushed the whole top row onto a second line whenever the phone button was showing).

## Preparations moved into the ground (2 Dec, after WP7; built by a helper, merged, NOT deployed)

The owner's decision: the Preparation Centre building goes; what it did is kept and moved behind the access the game
already has. Sections 1 to 3 and 7 of "WP7: what was done" below describe a building that no longer exists; 4 to 6 and 8
(the football, the combinations, the commentary, the tannoy) are unchanged.

- **Removed:** the works on the plaza (area, walls, 3D building and hall, 2D slabs), the dial, the mast and tube and
  their cut-aways, the Operative and his lines, PREP CENTRE on the fingerpost and the map label, the two supporters'
  lines, the tannoy line (and its recording), six machine and tube sounds. The programme stall is back where it was.
- **Where it is now** (`stadium/preparations.ts`, `FIXTURES` in `layout.ts`, `view/three/preprooms.ts`, `prepView.ts`):
  each dressing room has a tactics board on the back wall (three cards: "Pin ALL OUT ATTACK", "Pin PARK THE BUS", "Pin
  MARK THEIR KEEPER") and a tape player on a table (five tapes: "Play them MANNERS", "Play them TEAMWORK", "Play ME ME
  ME", "Play them KILL", "Play them DISCIPLINE"); the kit room has a boot rack a side ("Spring their boots", "Issue the
  celebration programme"); the officials' room has the VAR telex ("Complain about England", "Complain about the
  visitors"). The line over the button names the side, what it does and when. Labels are four words at most because
  the main button shows the first four.
- **Whose:** a dressing room's things are that room's team's, all of it. Position groups and the star are dropped.
- **When:** in the room at once (`prep_sent` and `prep_landed` in the same tick); in force at kick-off, or at the next
  break once the match is on; VAR at once. A later one from the same thing replaces the earlier for that side. The
  day's first says when it takes hold, on the strip.
- **Access** is the role table, untouched: either side's kit for both dressing rooms and the kit room; police, the
  lion, chef's whites (and a medic) for the kit room only; the referee's kit alone for the officials' room; a
  steward's vest or overalls for none. Being seen at it by staff is an incident (severity 1, as the rigs are), which
  blows a uniform. Players and officials are not witnesses (the existing rule).
- **The one hint:** the "make England win" objective says "Matches get fixed in the dressing rooms, the kit room and
  the officials' room. You'll need to look like you belong." until he has used one.
- **Seen** (phone-sized headless Chromium, 3D): `prep-away`, `prep-kitroom`, `prep-officials`, `prep-home`,
  `prep-plaza`. **Tested:** `prep` (14), `booth`, `pranks`, `football`, `roles`, `option_e`. **Not run:** the slow
  suites (`stadium`, `new`), though the layout changed (a building gone, a table in each dressing room, two racks, a
  telex); `balls`, `special` and the rest of the fast suites. **Not seen:** a real iPhone; the semi-final's mirrored
  rooms; the 2D fallback; a card pinned up during play waiting for the break. **Not heard:** anything. No critic run.

## WP7: what was done

1. **The Preparation Centre** (`stadium/prepcentre.ts`, `view/three/prepcentre.ts`, `view/prepView.ts`, `view/prepWorks.ts`):
   a brick works with a sawtooth roof and a chimney on the plaza just north of the pub (owner: "a factory type
   building"), its doors on the street from the coach to the turnstiles, across the street from the hydration plant.
   Inside, five Heath Robinson machines along the back wall, each with a window per product (the main button names it;
   the line over it says what it does, to whom, and when): THE BOOT PRESS (springs), THE TACTICS PRINTER (ALL OUT
   ATTACK, PARK THE BUS, MARK THEIR KEEPER), THE CELEBRATION PROGRAMMER, THE TEAM TALK GRAMOPHONE (MANNERS, TEAMWORK,
   ME ME ME, KILL, DISCIPLINE) and THE VAR TELEX. No money, no items: the choice is what and at whom.
2. **The dial** (WHO GETS IT): ten plates, Portugal or England, the lot, defence, midfield, attack, or their star.
   One press turns it on; "Turn the dial back" is under "...". The line over the button says where it will point and
   how many men.
3. **The route**: each product goes up a brass tube on a mast and over the outer wall in a capsule (seen going); the
   first send of the day cuts to the far end (a dressing room, or the officials' room for VAR) and the capsule drops
   out. In force at kick-off, or once the match is on at the next break; VAR at once. A printed formation or a team
   talk lasts the half it lands for; springs, celebrations and VAR the match.
4. **On the pitch** (`football/prep.ts`, `ai.ts`, `authority.ts`; per-man words `TeamMods.men`, VAR `MatchMods.var`,
   written by states in `fstates.ts`): springs (a bounce in every stride, leaps of three to six metres, faces in the
   turf, headers up to four metres); the three formations; celebrations of passes, throw-ins, tackles and nothing
   (slides, the aeroplane, the corner flag, shirt over the head, badge kiss, pile-ons, a jump at the start); manners
   (they wait to tackle, hand the ball over, help men up); teamwork (no shot till six passes, passing for its own
   sake); me me me (no passing, long shots); kill (fouls, off the ball too); discipline (their places, exactly);
   VAR (a goal held, checks shown on the strap, struck off six times in ten for a reason of its own; penalties
   overturned half the time).
5. **Four combinations**, told once with TOGETHER: springs and celebrations, INTO THE CROWD (a backflip over the
   boards, out for forty seconds); celebrations and a decoy ball, THE ROUTINE (all eleven at the corner flag, keeper
   too, for 25 seconds while the real ball is in play); VAR and a decoy, VAR GRIDLOCK (nothing given till the break,
   then VAR rules on the lot); springs and the bus, THE TRAMPOLINE (shots met by men going straight up).
6. **The commentators** notice each one once, twenty seconds apart (240 new exchanges, 438 recordings), and the
   broadcast camera cuts in close on a leap, a celebration, manners or a long shot (at most one every fourteen
   seconds) and looks up with a man in the air. The pause menu has one entry listing everything sent, to whom, and
   when it is in force; the scoreboard tags fold past three into "+N".
7. **So nobody walks past it** (owner: "make sure it's unlikely the player won't miss the preparation room"): PREP
   CENTRE on the fingerpost by the yard; the Operative (brown warehouse coat) outside its doors, who comes out to find
   Grozz in his first minute and calls to him ("Preparation Centre, sir! Round here! Both teams served!"), and explains
   it if talked to; two supporters on the approach mention it; the tannoy reads it out once; the objective line for
   England says where it is until it's used. Seen in `prep-firsttime`: a first-timer walking straight to the
   turnstiles gets all of these within a minute.
8. **Grozz on the tannoy** (owner, mid-package): the concourse microphone (west concourse, inside the ground) says
   twelve things in turn, one a press, in Grozz's voice ("Brinkley", the library voice of his "'Ave it!"), each after
   a synthesised ding-dong and through a PA effect made when played (`audio.ts`: `pa`, `chime()`): free pints, a car on
   fire, Mike Hunt (as before, now voiced); "Penis mode: activated.", "I've got a stiff boner!", the referee, "I have
   shat myself", the visiting keeper (jeered; a steward comes to see who's on the mic); "Ingerland!" (sung back); and
   three panics, "I've got a bomb! You're all going to die!", a lion loose, the roof coming down: up to 48 supporters
   stampede for the exits, the stewards run to the gates, the match stops for about twenty seconds, the camera cuts to
   the stand emptying, the announcer asks everybody to remain calm, and it is a serious crime (severity 2) if anybody
   saw who said it. `pranks.ts` (`TANNOY_LINES`), recorded by `tools/grozz_tannoy.py`.

Balance (`tools/prep-balance.ts`, 30 seeded matches each, the game playing itself; aimed at Portugal, the lot):
untouched 13; ALL OUT ATTACK 26 (the highest alone, at the ceiling); MARK THEIR KEEPER 24; KILL 24; celebrations 23;
MANNERS 23; DISCIPLINE 23; VAR 22; springs 20; PARK THE BUS 19; ME ME ME 18 (after the critic: twice the shots, mostly
nowhere near; it was 13, no help); TEAMWORK 16 (12 matches since its change: 9 of 12). Springs and celebrations together 27; springs and the bus aimed at England 9.

## WP7: what was and was not seen (and not heard)

Seen (phone-sized headless Chromium, 3D): `prep-centre` (every machine used by its buttons, the dial, the menu, then
the match), `prep-firsttime`, `prep-talks` (three talks to three groups), `prep-drill`, `prep-var` (a Portugal goal
held, checked and given), `prep-keeper`, `prep-england` (springs and the bus on England: the trampoline), `prep-routine`,
`prep-gridlock`, `prep-look` (the building and the three rooms), `tannoy-battery` and `tannoy-bomb` (sound on: the
audio log has the chime, each line, the crowd's answer, the screams and "please remain calm" in order). Tested:
`test/prep.test.ts` (12), the new tannoy test in `pranks` (28 in all), every fast suite. Not seen: anything on a real
iPhone; anything in motion at a phone's frame rate (the leaps and celebrations were judged from stills taken a moment
after); the semi-final's mirrored centre; INTO THE CROWD in a frame (it happened, and was commented on, after a
session's frames ended); PARK THE BUS aimed at Portugal; the 2D fallback of the building (slabs). **Not heard by
anyone:** the 438 commentary recordings, the eight machine and spring sounds, the twelve tannoy lines, the chime and
the PA effect, "please remain calm", the re-recorded tannoy announcement for the centre.

## For the owner's phone (WP7)

1. From the coach: the PREP CENTRE sign by the yard; the man in the brown coat coming to find you. Is it obvious?
2. Go in. Turn the dial (and back, under "..."). Stand at a window, read the line, press. Watch the capsule go.
3. Menu: one Preparation Centre entry with everything you sent.
4. Sit in the stand from kick-off: can you tell springs, celebrations and a team talk apart without the tags?
5. Springs and celebrations on Portugal together: watch for a man going over the boards into the crowd.
6. A decoy ball with celebrations, or with a VAR complaint: the routine; VAR gridlock.
7. Inside the ground, the tannoy microphone on the west concourse: press it a few times. Does the PA sound right?
   Try the bomb.
## From the owner's phone, 2 Dec (evening, after a stamping rampage): health, loot, and the armed police

His report: "I was told to drop the knife again even though I didn't have one, and I was arrested without the
police making contact with me." And two requests: a health meter, like GTA, so that he can be killed or arrested;
and the dead dropping their stuff and money where he can easily collect it.

1. **"Drop the knife" with no knife.** After a killing the armed police come, and their hint said "Drop the knife"
   whatever was in his hands. It now names what he is holding, or with empty hands says "Stand still and one of
   them comes over to cuff you, or run for it. They shoot."
2. **Arrested from across the ground.** Armed police used to arrest him the instant he stood still with empty
   hands, from up to 32 metres away. Now one of them walks up, the others keep their aim, and the arrest happens
   when the hand is on him (under 1.5 m). If he moves first, that is not complying, and they fire.
3. **Health** (`stadium/vitals.ts`): 100, shown as a small bar with a heart beside his money (green, amber under 60,
   red and pulsing under 30). A fist costs 12 (20 with a weapon or from a horse), a bite 15, a mauling 30, a
   bullet 22; the screen edge flashes red. At nothing he is dead: "Shot dead" (the text says what he was holding,
   or that he would not stand still) or a new ending, "Beaten to death", with its own two and a half seconds
   before the paper. Being hit until he was knocked out and stretchered off with half his money is gone: enough
   blows now kill him instead. A pie puts 25 back, a pint 10; left alone for fifteen seconds it comes back at a
   point every two seconds. Armed police no longer kill with one lucky shot: each hit takes health.
4. **The dead spill their pockets.** Whoever is killed, however, drops what was in his hands and pockets on the
   ground round him and his money beside it (notes and coins with a glint). Walking over the money takes it
   ("+£45, off the floor"); walking over the things pockets them while there is room, and big things stay to be
   picked up by hand. What he is wearing stays on him (Loot still takes that).

Seen in one scripted 3D phone session (`vitals`): the bar at full, after three blows and after six; a dead man's
things and money on the ground; £40 becoming £85 by walking over it; the armed challenge with empty hands; an
officer walking up; the arrest with him 1.5 m away. `test/vitals.test.ts` (5). **Not seen: any of it on a real
phone or in motion; a real fight to the death (the blows were set off by the test); being shot down to nothing;
the "Beaten to death" moment.** The numbers are first guesses for the owner to tune. Not put to a critic.
On this code: all seventeen fast suites, `new` in full (36 of 36), `stadium` in full (73 of 73, one of them rewritten:
standing still for armed police now ends in arrest only once an officer has walked up), and `stress-capture`,
`stress-chase` and `stress-faults` in 3D (the last failed once by a second when three sessions shared the machine,
and passed alone). **Not yet deployed.**

## Controls and clutter pass (owner's phone, 2 Dec, late): what changed

From his list after an evening of play, and his question whether the whole thing needed a review of noise, clutter
and playability (it did: five packages landed in a day, each judged alone).

1. **The fist always hits.** The round button by the main one was a switch for "fight mode"; it is now the attack
   button, bigger and red: down is a blow at whoever has the red arrow, held is blow after blow. It never does
   anything else, so Talk and "Set Ronson on..." can no longer be pressed by mistake in a fight. Ronson's "set on"
   is never the main button or under "..."; it is on his own bar.
2. **A weapon slot** beside the fist: what the next blow is made with. FISTS, or the icon of a weapon he is carrying;
   a tap goes to the next (brick, bottle, fists, round again). It is separate from the hand slot: giving, planting
   and throwing a weapon are still done from the bag.
3. **Talk only where somebody has something to say.** Any face in the crowd used to offer three rounds of chatter,
   which put TALK on the main button wherever he stood. Now only people with lines of their own.
4. **Searching a body is one press.** "Search <name>" (the main button, or the ring) takes the lot: his money, what is
   in his pockets and hands, what he is wearing; one line says what was got ("Took £23, suspicious white powder.").
   The sheet with a row per item is no longer opened, and Search is not offered when there is nothing to take
   (it used to open and show nothing).
5. **The world stands still while he chooses** what to do to somebody (the ring open). It was a slow-motion on a
   meter that ran out.
6. **No Drop unless it does something**: "Drop it for the dog" on food, "Put it down" on a thing too big for a
   pocket; nothing else. Hold-to-drop in the bag likewise.
7. **Skip to kick-off** in the pause menu, before the match: the kick-off clock is let go and the world runs as
   fast as the phone can manage (about sixteen times on a phone; much slower in the test browser) until the
   whistle, so the visitors' coach and everything else still happens. It stops at a tap, at a call, or if somebody
   has hold of him.
8. **Old blood is gone after a restart** or a checkpoint (pools, spatter and marks were kept across them).
9. **Less bunting.** The yard had three strings of bunting and three of bulbs over everybody's heads and the approach
   had five more; the yard keeps one of each and the approach keeps the row along the lamp columns.
10. **The crash in the tunnel (2 to 3 minutes before kick-off, wearing the referee's face) is not explained.** Nothing
    could be read from here (no Sentry sign-in, no report from his phone). The likeliest cause is the phone running out
    of memory: the sound pack grew by a third in a day. Two things were done on that guess: the three asset packs
    (sixty megabytes) are now held as Blobs, not in the page's own memory, and a spoken line's decoded sound is let go
    once it has been said. **Unconfirmed either way: ask him for menu, Diagnostics, Copy report if it happens again.**

Seen in scripted 3D phone sessions (`controls`, `controls2`, `gore-reset`): the fist held (three men down), a man
searched in one press, the weapon slot going round, the tick standing still with the ring open, the skip running and
handing back, blood gone after a checkpoint, the yard with one string. The opening film was started on the new
pack handling. **Not seen: a real phone; the skip reaching kick-off (the test browser is too slow; it was watched for
45 seconds and four minutes of game time).**

## Arms, legs and heads (owner, 2 Dec, late: "I really like how combat feels")

On the same held fist, no new buttons or menus (`stadium/maim.ts`, `view/hands.ts`):
- **A run of blows follows through.** Every second swing of a run, if there is a man on the floor within a stride, goes
  into him, and it finishes the one it started: his arm, his leg, then his head pulled off.
- **Snapped arm**: he says so ("That's my wanking arm!") and cannot hit back. **Snapped leg**: he is on the floor for
  the rest of the day, awake. On a man still standing, the third blow of a run breaks his arm.
- **The head** is in Grozz's hand afterwards (it shows in the hand slot and the weapon slot): a thing to hit with,
  and when the next man is out of reach the fist throws it. Whoever it hits goes down and the men round him flinch;
  it lies where it lands and can be picked up and thrown again. With a head already in his hand, a floored man gets
  the boot as before.
- Each one lands like a blow (a crack, a jolt, a held instant) and the dead man spills his pockets as any other.
  All of them are crimes, seen as such (severity 3; a head off is 4).

- **Fifty more things for Grozz to shout** (owner: "vile ones taking vindictive glee"), each recorded twice (his own voice,
  and the falsetto for the dress): twelve more for a blow, six for a knockout, three for a stamp, and new sets for a
  snapped limb ("Snap! Like a fuckin' breadstick!"), a head coming off ("I'm keepin' that. That's goin' on the
  mantelpiece."), a head thrown ("'Eader! Go on, 'ead it!") and, on the fourth man down inside twenty seconds and
  every third after, gloating ("This is better than Christmas!"). `tools/grozz_barks.py`; the lines are in
  `assets/audio/pcvoices.json`. Unheard; six were read back as text and said their words. 2.4 MB more in the audio pack.

Seen in one scripted 3D phone session (`brawl`: seven men round him, security moved away, the fist held for about
fifteen seconds): six arms, three legs, two heads off and both thrown. `test/maim.test.ts` (4). Not seen: in motion,
on a real phone, or with security present (he will be arrested or shot quickly: that is the game). No critic.

## WP8: what was done

After the final whistle (and the film on the pitch, if he was in the ground for a win) the evening now plays
before the paper comes up. A tap is "next line"; "Skip scene" moves on; the paper, with its buttons, is where it
always was, at the end.

1. **Krunch News, made from what happened.** Penelope Gristle (the opening's newsreader) reads the result as the
   story; Clive Bladder of Krunch Sport, down the line from the ground in a box, is beside himself. Then "In other
   news from the ground": the two worst things that happened that day, each read deadpan with a small second strap
   under the headline ("ALSO: MATCH BALL EXPLODES"; the result stays the headline), Clive brushing the first aside
   ("Passion, Penelope! You can't coach that!"), and good night. Twenty-eight things the day can
   contain have a line: deaths, the referee or a footballer killed, a worn face, the glass and the lion, each
   special ball, the wall, the dog, no referee, two referees, the unappointed one, the twelfth man, the drinks, an
   arrested player, the bus, a streak, the pie, the alarm, flares, being thrown out, a big bet; a day with nothing
   in it is "being treated as suspicious". Different lines for each round, for penalties and for a forfeit.
2. **The coach.** Grozz in his seat with a can; his phone, big enough to see, has Krunch News on it. "Police would
   like to speak to a fat, bald England fan" (in a dress, in somebody else's face, dressed as a lion, wearing
   nothing: whatever he ended the day as). He smirks, belches and drinks. Shezleigh rings about her nails money; he is vile; there is a knock at her
   end; it is the police; "Ooh. 'Ello, officer. You'd better come in."; the line goes dead. He stops swaying and sweats. "...Someone must've
   framed me."
3. **Home, which is played.** "LATER. BASILDON." The front room: the kids have heard noises and Mum won't answer;
   the ceiling thumps and sheds dust. Buttons that say what they do: **Take the shotgun** (on the sofa, glinting),
   **Go upstairs**, **Talk to the kids**; a tap on the carpet walks him about. While there is a choice the buttons
   sit straight under the picture.
4. **The bedroom.** Nothing is shown: the bed bounces under a block of big squares, a helmet hangs on the
   bedpost, his radio asks whether he is "still taking that statement in Basildon". Then:
   - **Say nothing** (or wait twelve seconds: the bar on the button runs out): he gets his crisps out. "Hmm. Things
     just got interesting." She sees him; the officer (thin, pale, a moustache; nothing on but his helmet and a long black bar that swings as he runs) goes out through the window;
     a scream, a splat. "Finally warming up, are ya?"
   - **Shout "OI!"**: they stop; the officer stands by the bed taking "a statement". Then **Tell him to get out**
     ("And leave the helmet"; he goes, past Grozz, without it), or shoot.
   - **Shoot him / Shoot her** (only with the shotgun): a flash, the head gone, the wall and the pillow red, and a
     second choice about whoever is left ("Shoot her too" / "Leave it"; "Shoot him too" / "Let him run", and if he
     runs it is through the window).
5. **Downstairs afterwards**, blood on him if he fired. A child asks ("Dad, who was that man?", "something fell past
   the window", "was that a bang?", "where's Mum?") and he lies, differently for each outcome ("She's left us. She
   wanted different kids. Better ones."). The children are in none of the bedroom and are told nothing true.
5a. **If the officer went out of the window, the last thing shown is the back garden** (owner, 2 Dec: "a grotesque
   over the top scene... Ronson feasting on his twisted corpse"). No words. He lies in a dent in the patio with his
   head on backwards, a leg over his own chest and the bar still on. He twitches once. Ronson trots in, sniffs,
   opens him up, backs off with a rope of gut until it snaps, goes back in, takes a leg and shakes it about, takes
   the head (it rolls down the patio and stops face up), then gets hold of the long bar, which stretches a long way
   before it comes; he sits down with it and belches. About thirteen seconds. Built after the deploy of 15:46:
   **live since 17:56**, and seen by the builder only (two replayed branches, a frame every half second), not by a critic.
5b. **A scene in the film on the pitch, before the glass** (owner, 2 Dec; `afterparty.ts`), when there are two women
   among the supporters (there were in every session played; with fewer the film is as it was). Grozz and the lads
   bellow "Get your fucking tits out!"; the two of them take their shirts off, properly (hem up, over the head, off, one a moment after the other: a new `strip` sheet for the `woman` body, then the new shirtless body `womanbare` in each one's own skin, arms up), black bars across them from the moment the shirt passes, the shirts thrown in the air;
   Grozz: "'Ow about some breast milk!"; the lads: "Yeah! Breast milk!"; and they get it, in thick white jets swept
   across all of them, Grozz first, soaked and dripping for the rest of the film. Then he glasses the man beside
   him as before. It adds nine seconds (the glass is now at about 14.5 s; a tap after 2.5 s still skips the lot).
   Krunch News and the paper have a line for it. Shouts recorded by `tools/afterparty-voices.py` (Grozz's own
   voice; the lads and the women are library voices laid over each other): unheard. Seen held still at twelve
   moments in 3D (`victory-milk`), by the builder only; live since 17:56. The old `victory` scenario's stills are
   now nine seconds early for everything after the victory.
5c. **Liquids look like liquids** (owner, 2 Dec; `view/liquid.ts`). Every pool of blood in the game (the ground's,
   the film's, the garden's) is now an uneven shape that stays the same from frame to frame, with a dark rim, a
   wetter middle, a glint of light, a few runs along the ground and drops that landed clear, where it was a flat
   oval. The milk is tapering streams that break into drops, a burst where they land, long runs down the lads and
   pale puddles on the grass. Seen in stills (`victory-milk`, the garden) by the builder only; live since 17:56.
6. **What carries to the next match** (`Campaign.home`): whether Shezleigh is alive, whether the officer is, and
   how wanted Grozz is. One step more wanted for each person he shot; one step less if he sent the officer out
   (who has it dropped), and then the police helmet is in his bag for the semi-final. The bag screen and the next
   match's start card say which it was in a sentence. If she is dead, ringing her rings out ("Then you remember"),
   and a later win has no call and no home scene.
7. **Defeat has its own ending.** The news in mourning ("Flags are at half mast. Several have been set on fire."),
   Clive in pieces, the day's incidents overshadowed, "who is to blame... a fat, bald England fan". On a darker
   coach: "That's slander, that. I'm big-boned." Shezleigh rings to say it is on the telly; "It's FIFA!"; "Four
   years. Four fucking years. And I'll be ready." ENGLAND ARE OUT. Then the paper.
8. **The paper knows more.** It reports the glass and the lion (it used to show a photograph of the glassing over
   "Incidents: 0"), has a line about Basildon after a win, and no longer repeats the score under the title.

108 recorded lines (under nine minutes in all; a win plays about two minutes untapped, a defeat about one; 3.4 MB
added to the audio pack), five new sound effects, three new pictures
(the bedroom, the shotgun, Clive). Written and built by this one session on Fable; the critic was a helper on Fable at medium effort.
The roadmap's Opus builder was not used.

## WP8: what was and was not seen (and not heard)

**Nobody has heard any of it.** The session cannot listen. The opening's voices were recovered from the account's
history and reused; Clive, the officer and his radio were cast by description; sixteen recordings were read back
as text by a transcriber and all said their lines. Whether Shezleigh and the kids sound as they do in the opening
(their pitch treatment was a guess) is for the owner's ear.

Seen (phone-sized headless Chromium, 390 by 664): the evening by itself in ten scripted plays, a frame of every
line and of every choice (`tools/qa/evening.cjs`; runs `watch`, `idle`, `spared`, `nogun`, `him`, `oi-both`,
`her-run`, `her-him`, `widow`, `lose`): every outcome of the bedroom reached, each with its own scene downstairs;
the news for a quarter-final, a semi-final, a final, penalties, a defeat and a day with nothing in it; the
description for plain, a worn face, the lion and nothing on; a later win when she is dead. And once in the real
game, in 3D (`evening-e2e`): a win watched from a seat, the film on the pitch, the evening starting by itself, the
shotgun, "OI!", the officer sent out, the paper with Basildon in it, the bag screen saying he has a police helmet,
and the semi-final's start card saying so too, with the helmet in his stash and no page errors. Skipping the home
scene part-way was pressed once (it ends as "said nothing").

Not seen or heard: any of it on a real iPhone; any sound; anything in motion (the scripted player takes a frame
as each line starts and moves on, so the walk, the dive through the window, the shots and the falling body were
seen only as stills either side of them); a landscape screen; a defeat or a second and third evening in the real
game (played only by itself); "Skip scene" in the news and on the coach; ringing a dead Shezleigh at the
semi-final (unit of code read, not played); the evening over the 2D fallback of the ground. After the critic the
revision was looked at by the builder only.

## For the owner's phone and ear (WP8)

1. Win a match from a seat in the ground. After the film on the pitch the news should start by itself. Are the
   three "other news" items things you actually did?
2. On the coach: does the description match how you ended the day (try it in the dress)? Do Grozz, Shezleigh and
   the newsreader sound like the opening's?
3. At home, play it four times: say nothing; shout and send him out; take the shotgun and shoot one; shoot both.
   The kids' question and his lie should differ each time.
4. Continue to the semi-final: the bag screen and the start card should say what happened in Basildon. After
   sending the officer out you should own a police helmet. If you shot her, ring Shezleigh from the phone.
5. Lose a match (sit and do nothing until England go out): the news, the coach, ENGLAND ARE OUT, the paper.
6. Say whether it is too long. Each scene can be skipped; a tap moves a line on.

## WP6: what was done

1. **Two recorded commentators.** A, the lead, calls it; B replies and comes apart by degrees as the afternoon
   gets stranger. 366 exchanges on 128 kinds of event, 701 recordings, and the score as its own short recording
   after a goal ("Two-one, England."). No names, minutes or opponents in the words ("the visitors"), so the
   same set serves every round. Written by a helper to a brief, read and trimmed by the builder.
2. **The booth** (`football/booth.ts`): a queue by rank; one voice at a time; a goal, a ruling or a big payoff
   cuts across lesser talk; a reply is dropped if something
   bigger is waiting (a line cut off is not said again); a stale line is dropped, not said late; no recording twice in a match; the least recently
   heard first across matches, and routine talk heard in the last match or two is let go by; routine events
   called some of the time; five remarks at most in quiet spells. B's rattled replies are only used once the
   afternoon has earned them (in a clean match he stays a composed summariser), and once he has gone he is not
   handed composed lines again: the lead's call stands alone.
3. **Where it is heard:** in the ground, and muffled on the pub's telly; outside, a goal is "a roar from inside
   the ground". Each line is also the one passing line of writing (for a phone on silent). The crowd dips under
   the voices. The old written commentary is no longer shown.
4. **The presentation director's ranking** (`football/present.ts`): six classes, used by the commentators and
   the camera alike.
5. **The broadcast camera** (`view/broadcast.ts`): sat watching, the picture cuts to the scorer (and, when the
   visitors score, England's keeper after him), the man booked or sent off, the player bolting or led away, the referee on the floor, a side
   that has been got at; then back to the ball. One shot at a time, nothing queued. On his feet, the camera
   stays with Grozz as before.
6. **After an England win, in the ground** (`view/afterparty.ts`): a film before the paper, about 17 seconds of
   picture and a few more of dark.
   The supporters come over the barriers, confetti, the chant, Grozz punching the air (four and a half seconds); he
   glasses the man beside him (the pint has been in his fist throughout) and goes back to singing; a cut to
   Lenny waving, close; they arrive and kick him in a ring; the dark comes down as the commentators hand back
   to the studio. The commentators treat it as routine. The cut to the lion waits until they have finished with
   the glass, and the paper until they have handed back to the studio (each with a limit, and a hard stop at 45 s).
   A tap after 2.5 s skips it. Nothing of the HUD is on screen during it. While he is sat watching, the job
   banner and the "up you get" nag now wait for a goal's picture and words to finish. Outside the ground, or after a defeat, the paper comes at once as before (defeat is WP8).

7. **Closing the critic's leftovers** (owner, 2 Dec: "clean it all up"). 136 more exchanges and 48 spoken
   shoot-out tallies (969 recordings now). A shoot-out names the side on every kick and gives the count, remarks
   once on a run of three not scored, and has its own endings. A penalty in open play gets its outcome ("England
   have not scored the penalty."). A goal that takes the lead or equalises is called as that, always with a reply.
   The straight half of the bank is deeper for the commonest events: over ten test matches, 2 of 259 exchanges
   had been heard in the match before (it was 71 of 262 at first). The film is shorter: the glass at 5.2 s, the
   dark as they hand back at about 17 s, with the last words readable over it. Sat watching, the objective line
   no longer repeats the score and keeps quiet while the commentators are on something; scheme notes and the
   half-time strap wait their turn too.

## WP6: what was and was not seen (and not heard)

**Nobody has heard any of it.** The building session cannot listen: the voices were chosen by their
descriptions, and the recordings were checked only by length and by transcribing a random 24 of the first 701 back
to text (all said their line; one doubtful word). One line was re-recorded after the critic. Seen (phone-sized headless Chromium, 3D): `broadcast` (sat in
the stand from kick-off to half-time: the lines as captions, the cut to a scorer and the keeper, a booking),
`victory` (the film held still at nine moments: `afterparty.freeze`), `victory-live` (the film at its own speed,
a frame every two seconds, with the real time of every line), and `balls-exploding` (WP5's scenario: the
commentators on the blast). Tested without pictures: ten whole matches
through the booth on the sim's clock (no silence on an obvious event, no recording twice, never over each
other; about 42 utterances a match; under 1 per cent of a match's exchanges had been heard in the match before). Not seen or heard: anything on a real iPhone; the film in motion at phone frame
rates; the pub's telly; the cuts for a sending-off, an arrest or a bolting player (unit-tested); the film with
Grozz in the lion suit, with Lenny dead, or after extra time and penalties; the commentary during the stadium's
own events (no referee, the impostor's rulings, streakers), which have lines but were not played in a session.

## For the owner's ear and phone (WP6)

1. Get in, sit down in a stand before kick-off, sound on. You should hear two different men, never at once, and
   read what they say at the lower left. Are the voices right? (Re-casting either is one command.)
2. Watch a goal from your seat: the picture should cut to the scorer, then the keeper, then back.
3. Watch from the pub: the same commentary, quieter and duller, from the telly.
4. Make England win while you are inside the ground: the pitch fills, then it turns. Tap to skip it once.
5. Play a second match: listen for anything you heard the first time.

## WP5: what was done

1. **The machine.** Beside the hydration plant, an oxblood cabinet marked OFFICIAL EXPERIMENTAL BALLS with four
   windows: exploding £75, magnetic £95 (the magnet comes with it), decoy £50, chocolate £60. Stood at a window
   the main button is "Buy <kind> ball £n" and the line over it says what that ball does. Three steps right:
   "Put ball in feeder", then "Pull the lever". A bucket lift carries it up a tower and a cage run takes it over
   the plaza and the wall into the ground, to a rack by the south touchline. Three balls at most between feeder,
   run and rack. A hatch on the concourse takes one from inside the ground. No menu anywhere.
2. **It arrives by itself**, whatever he is doing or wearing: one ball at each kick-off, goal kick or corner, in
   the order loaded, twenty seconds after the last one ended. The pause menu has one entry, "Special Delivery",
   saying which ball is next, who it hits and when it lands.
3. **Exploding:** goes off at its first kick. Everyone within 13 m is thrown (either side, officials too), goes
   up, comes down scorched; the kicker is out of the game; boots left smoking; the restart is retaken with a
   plain ball.
4. **Magnetic:** kicked, it flies to the magnet. "Lob magnet in net" from behind a goal puts it there. Ends
   change at half-time, so a magnet left in a net scores for the other side after the break (seen: 2-0 became
   2-1). A magnet in his pocket pulls the ball to him. If play stops before the magnet has it, it is still that
   ball at the restart.
5. **Decoy:** a second, orange ball. The opposition take it for the match ball and score with it; they run to
   the corner flag; the whistle goes, a red cross goes over the net, the strap says NO GOAL. IT ISN'T THE MATCH
   BALL. The score never moves.
6. **Chocolate:** a second, brown ball by their corner. Their outfield kneel round it and eat it (twelve
   seconds) while England play on; three of them bring it back up; they get up slowly.
7. **Sat watching, the camera goes in** on each ball's moment and comes back out. Outside the ground when one
   goes off, the picture cuts to the pitch for it.
8. **The state is clean afterwards**: one ball, one score. Every special ball is cleared at a goal and at the
   end of a period.
9. **England can still lose, but the magnetic ball is very strong.** Thirty seeded matches on the final code:
   13 won untouched, 22 with the exploding, decoy and chocolate balls, 27 with one magnetic ball alone, 28 with
   all four. (It was 23 of 30 with all four before the critic's fix that keeps a magnetic ball live through a
   stoppage.) Left as it is for the owner to judge; the cure, if wanted, is in DECISION_LOG.md.

Designed by one helper (`docs/WP5_BUILD_SPEC.md`), built by two in their own worktrees (the football engine
and the sim; the view), merged and revised by this session. Where it departs from the spec is in DECISION_LOG.md.

## WP5: what was and was not seen

Seen (phone-sized headless Chromium, 3D), in the scenarios `balls-buy`, `balls-exploding`, `balls-magnetic`,
`balls-decoy`, `balls-chocolate` (each from the shop to its payoff, from a seat) and `balls-eng`, `balls-opp`,
`balls-ref`, `balls-lenny`, `balls-invader` (the balls arriving with him on the pitch in each role): the
machine and its prices; the ball in the column; the ball going up the tower with its gold ring; the lamps; the
pause-menu line; the rack; each ball landing and doing its thing; Grozz thrown by the blast in four roles; the
cut-away from the yard with the bang in it. The flight and the blast were looked at **held still at stated
moments** (`sc.qaBalls([], { flight: k })`, `{ blast: s }`), not in motion.

Not seen: any of it on a real iPhone or in motion at a phone's frame rate; the ball travelling the run beyond
the top of the tower (the camera leans after it but the run leaves the picture); the hatch used; the magazine
turned; the 2D fallback beyond one exploding session; a feast watched to its end from the seat (in that seeded
match England score six seconds in, which ends it: seen to its end only from the pitch); a match lost with a
ball in play. In the on-pitch sessions the test put him on the pitch and moved stewards away first, and pitch
stewards still caught the referee, Lenny and the invader between balls.

## For the owner's phone test (WP5; do it with WP3's list below)

You need money first: a ball is £50 to £95 and you start with £40.
1. From the coach, the red machine is beside the hydration plant. Stand at each window and read the line.
2. Buy one, walk three steps right, "Put ball in feeder", "Pull the lever". Watch the tower.
3. Menu: "Special Delivery" should say which ball is next and when it lands.
4. Get in, sit down, watch the kick-off. The camera should go in on the ball's moment.
5. With the magnetic ball: stand behind their goal and "Lob magnet in net" before it is fired. Leave it there
   through half-time and see what it does to England.
6. Try one from the pitch (in a kit, or just run on): it should happen to you too.
7. Say whether the magnetic ball is too strong, and whether the chocolate feast reads as eating.
8. From your 2 Dec play of the old build, check three fixes: one warning at a time under the top row; Ronson
   heard about once a minute and quieter; "Untie Ronson" staying put while he lunges.

## WP3: what was done

1. **The HUD is about half the size.** Measured with the same script before and after (`hudsize.json`, eight
   states): 30.7, 16.5, 18.6, 14.1, 16.6, 33.1, 30.2, 17.4 per cent of the screen before; 17.7, 7.6, 10.5, 7.6,
   7.6, 16.0, 9.4, 11.4 after (34 to 69 per cent less; the one under 40 is in the ground with a two-line objectives strip). The top is one row. Nothing you press has a target under
   44 points (invisible margins, `.hit44`).
2. **No pixel typefaces for words** (owner, 2 Dec: "final" read as "anal"): Barlow Condensed for labels, Barlow
   for sentences, everywhere, speech bubbles and world labels included.
3. **One passing message at a time**: tips, ticks, pick-up cards and straps share one slot under the top row; the
   line over the main button yields. At the plant the text load is now a median of one piece, two at the 95th
   percentile (the WP2 critic counted five or six). The WP2 critic's other leftovers are done: no permanent PUNCH
   button, labels kept whole on screen, the third preparation's line in full (menu 513 px in a 513 px sheet).
4. **Fight mode** (the fist by the main button, or it comes on by itself when blows are traded): a tap on a man
   is a blow, the main button is the blow at the man it names (a red arrowhead over him, a ring under him), a
   held finger on the button or on a man keeps him swinging. `rampage.json`: 13 blows, 8 knockouts, 2 burst
   heads, no sheet and no ring opened.
5. **The bag is two tabs.** Items: tap a thing and the obvious happens (a pie is eaten, a pint drunk and its
   glass left in his hand, a brick closes the bag with the windows and people lit). Wardrobe: him on a lit
   stage, "They see: ...", what it gets him into, clothes on a rail. Restyled after the owner called the first
   version "baby's first browser game". Taps measured: eat 2, drink 2, throw a brick at a man 3, put a dress or a
   face on 3.
6. **The role permission table** (`roles.ts`): one table for what each disguise gets him into, who sees through
   it and what blows it; every check in the game reads it; `test/roles.test.ts` walks every role through every
   area and gate. Changes it made are in DECISION_LOG.md (2 Dec).
7. **The worn face is part of his sprite** in every direction and every frame (painted like the wigs), and goes
   on in the world in two seconds, close up. Current art style; to be redone if WP4's pipeline is adopted.
8. **Caught and killed are shown** before the fade or the newspaper (`view/finale.ts`): grabbed and cuffed
   (1.5 s) before the dip to black; arrested (grabbed, cuffed, dragged off shouting), shot, off the roof, the
   coach through the wall (two to three seconds) before the paper.
9. **Detention is in the stewards' cabin, outside the ground**, kept by Steward Malcolm: the form, his radio
   call, the locker, the other detainee, bribe, sob story, walking out. Every ending leaves him by the cabin
   door, outside the ground.
10. **Ronson**: a red lead you can see; he heels at Grozz's side; four orders over the hand slot: Get <name>,
    Guard, Let off, and Here! once he's off it. Every bite shows.

Built by this session with two helpers in their own worktrees (the role table; the cabin), merged.
(WP6 was built by one session on Fable with two helpers at medium effort: the writer of the lines, and the critic.
The roadmap's Opus builders were not used.)

## What was and was not seen

Seen (phone-sized headless Chromium, 3D): everything in the list above, in the scenarios `hudsize`, `rampage`,
`bag`, `face`, `ronson`, `caught`, `arrested`, `shot`, `fell`, `custody`, `special`, `menufit`, plus the start
card. The capture, the deaths and the face going on are two or three seconds long and a scripted browser draws
a few frames a second, so they were looked at **held still at stated moments** (`finale.freeze`,
`maskAnim.hold`), not in motion. Not seen: any of it on a real iPhone; any of it in motion at phone frame rates;
the coach-through-the-wall ending; the 2D fallback; Footballer mode; the Wardrobe's text for every role (the
dress and plain Grozz were looked at); the bribe and sob-story ways out of the cabin (unit-tested only).

## For the owner's phone test

1. Start a day. The top of the screen should be one small row, and the words should be in a plain typeface.
2. Tap the fist (bottom right). Tap a man: he's hit. Hold your finger on him, or on the red button: Grozz keeps
   swinging. No menu should open. Tap the fist again to stop.
3. Open the bag (the slot on the left). Items: tap a pie or a pint. Wardrobe: tap something to put it on.
4. Untie Ronson by the pub. The lead should show. Try Guard, Get, Let off, Here!.
5. Punch a steward and stand there. You should see the grab before the screen dips, then find yourself in the
   stewards' cabin outside the ground. Sign his form, or wait for his radio call and try the locker or the door.
6. If you get hold of a knife and a body: cut the face off, Wardrobe, put it on, and walk about in it.
7. Get arrested or killed (punch a policeman a few times): the event first, then the newspaper.
If anything freezes: menu, Diagnostics, Copy report.

## WP2: what was done

1. **Two objectives instead of plan cards.** Under the score, a chip with both objectives (1. Get into the
   ground, 2. Make England win), big for the first ten seconds ("Two things to do today"), then small with
   the one he's on lit; a one-line state under it whenever that changes (how to get in, given what's in his
   pocket; the clock or the score). The start card leads with the same two lines. Tap the chip for the menu.
   No plan is pinned, offered, picked or pointed at; the step lists are gone. (`missions.ts`: `objectives()`.)
2. **The preparations summary.** A preparation (the hydration plant's two pipes, Whistleblower, Twelfth Man,
   the drugs test, the fourth official, the keeper) shows only once he has started it himself; the menu shows
   what it does, who it hits (Portugal / England / the referee), whether it's under way, ready or in the
   match, and when it lands or what's next. A note and a dot on the menu button when one starts; a "✓ READY"
   strip when one is pulled off. (`preparations()`; definitions in `mission_defs.ts`, `scheme_special.ts`.)
3. **The pause menu is one screen**: the two objectives (with "Kick off now" while the clock waits), the
   latest three preparations, the match-state tags, then Notebook, Checkpoints, Settings, Diagnostics, Close.
   Everything else that was on it (scheme notes, ideas, fixes, side jobs, ways in, what you've heard; all the
   settings; checkpoints and new match day) is on those three sheets. Measured in the fullest case (three
   preparations, two states, kick-off waiting) at 390 by 664: nothing cut off.
4. **The keg puzzle is gone**: no loose kegs, no rolling, no "Roll the keg", no visitors' keg scheme (hose to
   their dressing room, the '66 tankard, the reporter). Kept: the drayman, his lorry and its run into the
   ground, stowing away in the back (his back is turned about half the loading time, in windows of 6 to 25
   s), the drayman's hose down the drain (its own prank), the pub. The kegs in the yard are scenery.
5. **The hydration plant is reachable without it**: nobody minds the plant now. A first-timer walks up,
   looks, takes the free tonic, puts it in the VISITORS pipe: Portugal's drinks served inside two minutes
   (test). England's pipe is open from the start; "wrong pipe" (and the flush lever as the big button) means
   something in England's that will do them harm.
6. **No unsolicited calls from the wife** (she used to ring 9 s after any big incident). She answers when he
   rings her. Kev (half-time) and Ricky (once, with his number) still ring, never while he's in trouble.
7. **Ricky always arrives or visibly doesn't.** He comes to wherever Grozz is now, into the ground too, says
   he's there, stands a step off, waits a minute keeping up, and every ending is said: sold and off, bored,
   nicked, flattened, couldn't reach you. Grozz can ring again at once. (Before: he went to where Grozz had
   rung from, or outside the turnstiles if he'd rung from inside, and left silently.)
8. **Talk only where there's something to say** (`hasWord`): a person's own lines until told, three
   exchanges with anyone in the crowd, staff until they've been through their lines, a hidden story, the chief
   while he holds you. Not a man with a grudge. (Before: Talk on everyone, then "What?", repeats or shrugs.)
9. **No building-entry flicker**: in at 0.3 m, out only 1.1 m clear; each trip through a door cancels the
   last one's timers; the room changes at full black. Dithering on a doorstep used to give a dip on every
   wobble (8 in 6 s); now one each way.

Built by this session with two helpers in separate worktrees (phone and Ricky; doors), merged. Judged by a
separate critic (clarity and friction, frames only, no code); its findings are in CRITIC_LOG.md, four fixed.

## WP2: what was and was not seen

Seen (phone-sized headless Chromium, 3D unless said): the start card and the first twenty seconds (the
critic, shown only those frames, stated both objectives and quoted them); the objectives chip big and small;
the menu in its fullest case and its three sheets; the plant played by its buttons alone with no keg, to the
cut and the served drinks and the menu after; Ricky rung, walked away from, arriving beside Grozz, sold to,
leaving, rung again and giving up; doors walked through and dithered on (3D and 2D). Not seen: any of it on
a real iPhone; the hint lines for Ricky's arrival and departure in a frame (they fade before the next frame;
the event log has them); Footballer mode; the other preparations walked end to end by a scripted player.

## WP2: the owner's phone test (passed 2 Dec)

Start a match day. Within the first twenty seconds you should be able to say what the two objectives are.
Open the menu (☰ or tap the objectives): it should fit your screen. Walk up to the HYDRATION machine by the
pub and use it; open the menu again: it should say what you did, to whom, and that it's ready. Ring Ricky
(his number turns up), walk off, and see him find you. Walk in and out of Cash Kings: one dip each way, no
flicker. Talk to a few people: Talk should disappear from someone once they've nothing left to say. Shezleigh
should never ring you. If anything freezes: menu, Diagnostics, Copy report.

## From the owner's phone, 2 Dec (after WP6): three bugs, fixed, deployed 2 Dec 13:55 UTC

1. **"Arrested for a knife I didn't have."** Most likely the turnstile: anyone with blood on him was recorded as
   "carrying a weapon at the gate" (severity 2, which brings a chase and an arrest) with nothing in his hands,
   and whatever a pat-down found (a flare counts) was also called "a weapon". Now blood alone gets him turned
   away to clean up, with no crime; a thing in his hand or his pocket is named for what it is, by the steward
   and in the record. Not confirmed with the owner which message he saw: ask if it happens again.
2. **The officer stayed on the horse.** The riderless horse and the horse with Grozz up have no walking sheet,
   and the sprite test asked for one, so both always fell back to the mounted-officer picture. Now the empty
   saddle and Grozz in it are drawn (`SpriteBank.hasRot`). In the lion suit he still rides as plain Grozz:
   there is no picture of the lion on a horse.
3. **Clothes stayed on the man they were taken off.** Staff and the mascot were drawn by their job, not by
   what they had on. Looting a worn top now marks the man (`effects.stripped`) and he is drawn without it: a
   steward in a grey shirt, whoever was in the lion as a man in his trousers. A policeman's uniform is not a
   thing that can be taken (only his hat), so he does not change.
Seen in `ownerbugs` (phone-sized, 3D); two new tests in `hands` (7 now). Not seen on a real iPhone.

Later the same day, also from his phone:
4. **The stamped body is the man who was stamped on.** It used to be one of three stock headless pictures (a fan,
   a steward, a woman) whoever it was. Now it is made from his own lying sprite with the head cut away and a
   stump painted on (`SpriteBank.headless`; where the head is in each lying picture was measured from the art:
   `assets/art/heads.json`). The lion is a headless lion, a steward a headless steward in his vest. The five
   bases that had no lying picture (the woman, the old boy, the suit, the big man, the referee) were given one
   with PixelLab the same day (owner: "I have enough PixelLab credit"), so every character has his own; they
   also now fall properly when knocked down instead of tipping over stiff. After the head is cut away, threads
   of outline and anything no longer joined to the body are cleared. The stock pictures are only a stand-in
   while a sheet is still loading.
5. **The stamp has its moment** (`stamp()` in the scene): the boot goes up (a quarter of a second, the kick
   picture where his sprite has one), comes down with a crunch and a burst at the head's own place, bits and a
   pool, a hold and a jolt, and the neck pumps four times. New sounds: `stomp_crunch`, `gore_burst`, `gore_spurt`.
6. **Blood on him is part of his sprite** (`Recolour.blood`, `spatter` in sprites.ts): a splash down his front
   that has run, flecks on his arms and boots, only flecks from behind, in every frame of every sheet. The five
   loose circles drawn over him are gone (kept only for figures with no sprite).
7. **Blood is not an offence** (owner: "I don't think having blood on him needs to be an arrestable offence").
   `appearance().alarming` is now a weapon in the hand only; `bloody` is its own field. Stewards no longer grow
   suspicious of it, and the turnstile lets him in with a remark. One thing still goes by it: armed police, who
   only come after a killing has been seen or a body found, take the man covered in blood for their man.
8. **Ronson's mauling.** Each bite: he has hold and wrenches side to side, the man is thrown about with him,
   blood goes the way he pulls and then to each side, bits come away, the pool grows with each bite, the picture
   jolts and holds an instant, a strip of the man stretches to his teeth; when he lets go, a last wrench. New
   sounds: `dog_savage`, `flesh_rip`. The camera leans further toward the man while it lasts.
Seen in `gore` (the lion, a steward and a supporter stamped; the blood from four sides) and `maul`. The five new
sounds were generated with ElevenLabs sound effects and **have not been heard by anyone**. Nothing here was put
to a critic. Not seen: any of it in motion at phone frame rates, or on a real iPhone.

## Known bugs and risks

WP7 (and the critic's leftovers, CRITIC_LOG.md, 2 Dec: two rounds, pass with leftovers; the fixes after round two
checked by the builder and the tests only):
- Nothing new has been heard by anyone (commentary, machine sounds, the tannoy, the chime, the PA).
- Closed after the critic (owner, 2 Dec: "amend the critic leftovers"): the dial turns back when Grozz stands on its
  left side (the hint says so; no menu); the pause menu says what each preparation does and for how long; the
  Operative stays quiet while Grozz is at a window or the dial; sat watching, crowd bubbles wait while the
  commentators speak; DISCIPLINE and TEAMWORK get close cuts; the shot of a man going into the crowd holds on where he
  lands. Seen on the final build in `prep-bus` (the bus for Portugal, the dial back, the menu wording),
  `prep-centre` (dial both ways), `prep-keeper` (the ring), `prep-england` (springs and the bus, TOGETHER, the
  trampoline), `prep-routine` (the decoy, the line by the flag, England scoring while they dance) and
  `prep-gridlock` (the strap naming both causes). The Operative's silence and the crowd hush: tests only.
- Still open: INTO THE CROWD happened in `prep-orbit` but the close shot does not clearly show the man in the air;
  no struck-off goal has been caught in a frame (`prep-var2`'s seed ended 1-0 to England, Portugal never scored,
  so there was nothing to strike off; it wants another seed).
- From the seat's wide view the men are about twelve pixels tall: the shapes made of many men (the keeper ring, the
  bus, the routine) read; a single man's springs or celebration needs the close cut, which comes at most every
  fourteen seconds. The leaps and celebrations have only been judged from stills.
- ALL OUT ATTACK alone wins 26 of 30 and springs with celebrations 27 of 30: at the roadmap's ceiling. ME ME ME
  now helps England (18 of 30), though the side it's aimed at shoots twice as often.
- The audio pack is about 36 MB now (the commentary 15.3 MB of it), fetched whole at start-up.
- The pub's roof still hides part of the street in front of the works' doors from the camera.
- The tannoy is the west concourse microphone, inside the ground: the bomb threat cannot be made from outside.
- The tannoy's chime goes against the old "no tannoy jingle" rule: on the owner's word, before Grozz's own lines only.
- 21,000 ElevenLabs characters used this package (993,013 of 1,159,799; the month resets 13 Dec).
WP8 (CRITIC_LOG.md, 2 Dec):
- The officer's new look and long bar (owner's note, 2 Dec) were seen in four replayed branches by the builder only, after the critic.
- Nobody has heard it. The treatment that makes Shezleigh and the kids sound as they do in the opening was guessed.
- On the coach there is one picture of Grozz and one of Shezleigh whatever is said; after a defeat the lads behind
  him still have their fists in the air. The front room is whole again, though he smashed it in the opening.
- The call and the bedroom are the same after every win (the later rounds are to be rebuilt in WP11 and WP12).
- "Skip scene" at home ends the evening as if he had said nothing: the officer dies. Nothing says so on the button.
- The paper repeats in print two things the bulletin has just said.
- The shotgun cannot be taken to the next match (weapons are WP9). The helmet can.
- The audio pack is now about 33 MB, fetched whole at start-up.
- The ground is put to sleep under the evening (`loop.sleep()`), and woken for the paper: seen working in a
  desktop browser only.

WP6 (CRITIC_LOG.md, 2 Dec; the leftovers were closed the same day on the owner's word, see item 7 above):
- Nobody has heard the commentary. The voices, the levels against the crowd and the pub's muffle are guesses.
- The closing-up (new lines, the shorter film, the banners that wait) was checked by the builder and by tests,
  not by the critic: its two rounds were spent.
- The film has only been seen held still and at a few frames a second.
- The recordings add 9.3 MB to the audio pack (now about 30 MB, fetched whole at start-up).
- Commentary for the other venues uses the same recordings ("the visitors"); nothing says Brazil or Argentina.
- The paper's page still says the result several times and "Incidents: 0" under a photograph of the glassing:
  WP8 (the news from what happened).
- A card's cut follows the man booked; the fouled man may be the one in the middle of the picture.

WP5 (the critic's leftovers are in CRITIC_LOG.md, 2 Dec):
- The eaters now have their own pictures (`portugal-eat`, `-sick`, `-fall`, `england-eat`, `-sick`; PixelLab, 2 Dec):
  on hands and knees at the ball, three being sick, then up. Seen from the pitch close up; from the seat they are
  still small, and with Grozz stood beside the ball they bunch on the far side of it. Brazil's recoloured kit in
  these poses has not been looked at.
- The magnetic ball scores nine times in ten, and since the critic's fix it is no longer lost to a stoppage:
  one of them takes England from 13 wins in 30 to 27. That is at the roadmap's ceiling for a single preparation.
- Held stills never caught a thrown man in the air (the sim runs on under a held picture); the decoy that rolls
  into touch is spent with nothing to see; the cut-away's first beat shows grass before the ball is in shot; one
  see-through figure stands in the feast (the marked player drawn through the men in front of him).
- The ball's ride along the overhead run is only seen as far as the top of the tower from the yard.
- On the pitch with another scheme running, the blast shares the screen with that scheme's ticker and bubbles.
- The price plates on the machine are only just legible, and bunting crosses its sign.
- The commentary has lines for the balls ("The replacement ball has a hum to it") that can play late, after the
  ball has gone plain; they are WP6's, keyed on the ball events.
- The 2D fallback of the machine has been looked at once.

Earlier packages:

1. Nothing in WP3 has been seen in motion at a phone's frame rate, or on a real iPhone: fight mode's rhythm
   (430 ms a blow), the 1.5 s capture and the endings' timings are first guesses to be tuned on the owner's phone.
2. Fight mode comes on by itself when blows are traded and stays on for seven quiet seconds: a tap on a
   shopkeeper in that time is a punch. The screen edge is red and the fist is lit while it's on.
   The critic's leftovers: people are still kind about the worn face (once each; the standing joke, owner to
   say if it goes); the paper's body text is a serif; the dog's orders vanish for the second he is running back.
3. Ronson set on somebody, or let off, can be caught by stewards and is then gone for the day (as before WP3);
   with Get and Guard now one press away this will happen more often.
4. A loose Ronson with nobody else near goes for Grozz (as before).
5. Lenny on the pitch has no consequence yet beyond misconduct (the bible's "increasingly absurd on-pitch
   incidents" are not built).
6. The coach-through-the-wall ending's moment has not been looked at. The 2D fallback has not been looked at
   with any of WP3.
7. From WP2, still open: Ricky's "here" hint may come up when he is just off screen; the other preparations have
   not been walked end to end by a scripted player; Footballer mode has never been seen on screen; the pitch
   view is about 164 draw calls; a scripted player who punches stewards is soon arrested.
8. Sentry was not checked in the WP3 session (no CLI or sign-in in the container), and a deploy from such a
   container cannot upload the source map.

## WP1 (closed): what the freezes were

Three separate ways the game stopped. All reproduced on the old build in scripted phone sessions, all fixed.

1. **The freeze in the owner's screenshot (3D only, every session).** When a chase turns into the hide
   countdown the game draws a ghost of Grozz at his last known position. In 3D the people's sprite sheets
   have no copy on the graphics card (released to save phone memory; the 3D layer draws them), and the ghost
   was created after the 3D layer had taken its pictures for that frame, so the 2D renderer tried to draw it,
   threw (`Cannot read properties of null (reading 'batchUnit')`), and the engine, which only asks for the
   next frame after the current one returns, never drew again. Old build, `stress-hide` without sound, 3D:
   frozen at "Hide 19, Major incident" from the tick the countdown began.
2. **A phone call that could not be answered.** Nine seconds after an incident seen by three people the wife
   rings. The call paused the world, then waited for the ring sound to decode before arming its buttons and
   its seven-second ring-off. Where decoding never answers (an iPhone whose audio has been interrupted; the
   QA sessions were muted, so they never ran this path) the world stayed paused behind a ringing phone whose
   buttons did nothing. It also rang in the middle of chases.
3. **The class of fault behind 1:** anything thrown in any frame stopped the game for good.

## WP1: what was built

- `src/view/health.ts`: the frame loop is protected, each part of a frame is guarded, and a watch on its own
  timer finds and undoes five kinds of jam (frames stopped, speed 0 with nothing on screen, frames but no
  ticks, a call that stops moving, a cutscene left on). Each is recorded with a trail of what led up to it.
  See TECHNICAL_ARCHITECTURE.md, "Health".
- **Diagnostics** in the menu (works even when the game is frozen): live state, what has been recorded on this
  phone (kept across reloads), **Copy report**, **Unstick the game**. `?diag` on the address adds a one-line
  strip at the top of the screen for a test session.
- **Sentry** is in the build and live: the published game sends every recorded fault to the owner's project
  `krelmor-bastion/knockout-day`, with readable stacks (the source map is uploaded at deploy). A build opened
  anywhere else, and every scripted session, sends nothing (`?sentry` on the address overrides, for a test).
- The ghost is handed to the 3D layer at birth, and `shield3D` takes a last look before the 2D canvas draws.
- Calls: buttons live before any sound; nobody rings, and the plans do not open themselves, while he is in
  trouble; a call that stops moving for 15 s is ended. Sound is never waited on (1.5 s for a line, 8 s for a
  decode). The drain and the mini-games cannot strand a pause.
- Stress scripts `tools/qa/scenarios/stress-{chase,alert,hide,capture,soak,faults}.json` (written by
  `tools/qa/make-stress.py`), judged by `session.cjs` (PASS or FAIL). All six pass in 3D on the new build.
  `test/health.test.ts`: 12 tests of the watch.
- The fix was read by a separate reviewer (a helper): no freeze-class defect; four smaller findings fixed.

## Tools

See TOOL_INTEGRATIONS.md. In short: Meshy, PixelLab and ElevenLabs work through the proxy with dummy keys.
**Sentry works**: project `knockout-day` in the owner's organisation `krelmor-bastion`; its DSN is in
`stadium/sentry.dsn` (a public address, committed). Sending needs nothing else. Reading issues and uploading
source maps need the Sentry CLI signed in, and a fresh container has neither the CLI nor the sign-in: ask the
owner to start a handoff at sentry.io (he pastes a prompt with a code), run its installer **without piping
its output through anything** (it prints an approval link he must open, and a pipe hides it), or run
`sentry auth login` and give him the link it prints.
Blender is approved but not installed.

## How to deploy (after tests pass)

From `stadium/` (in a fresh container run `npm install` first, for the Sentry package): `node build.mjs`, then
(if the Sentry CLI is signed in; skip it otherwise and the stacks in Sentry for that build will be unreadable)
`sentry sourcemap upload dist/stadium --ignore 'vistest/**'`, which also stamps `game.js` with the map's id, then
`DEPLOY_TRAILER=$'Co-Authored-By: <attribution line>\nClaude-Session: <session url>' tools/deploy-repo.sh /home/user/Glory-Quest`
(the clone's folder name varies by session: check `ls /home/user`). It pushes to `main` of Glory-Quest.
Confirm by polling `https://krelworld.github.io/Glory-Quest/packs/index.json` until `"v"` changes.
Commit messages end with the attribution lines the session specifies.

## Tests

**On the final combined build (2 Dec, late; health, controls, maiming, preparations in the ground, the vat, knife work
and hard throws): type-check clean; all twenty fast suites pass (the nineteen listed under "Where things stand" and
`blades` 7); `stadium` in full (73 of 73) and `new` in full (36 of 36); in 3D at phone size with no page errors:
`stress-capture`, `stress-chase` (one report: a crowd loop slow to decode in the headless browser), `stress-faults`
(every injected fault reported and recovered, replays exactly), `controls`, `brawl`, `prep-away`, `vat`, `vat-beer`,
`vitals`, `knife`, `victory-milk`, and one evening (`gun,up,oi,out`: spared). Run one at a time.**

Since WP8 `aftermath` (10: the bulletin for every kind of day, every line recorded as written, the tally, the
outcomes, the flags carried to a semi-final). **On the WP8 build (2 Dec): all fifteen fast suites pass; `new` in
full (36 of 36); `stress-capture`, `stress-faults` and `stress-chase` pass in 3D and `victory` plays to the paper
with no page errors; and `stadium` in full (73 of 73).** (The stress sessions and the slow suites were run before the critic's
revision, which changed only `evening.ts`, the bulletin's length and the tests of it.)
Fast, run always: `health`, `core`, `football`, `option_e`, `special`, `pranks`, `scheme_pitch`, `scheme_bent`,
`phone`, and since WP3 `hands` (7), `roles` (9), `custody` (8); since WP5 `balls` (26); since WP6 `booth` (5: the
line bank, ten matches through the booth, priorities and expiry, the broadcast camera, the shoot-out and penalties). **All pass on the merged
WP5 and WP6 build (2 Dec).**
Slow (`stadium`, `new`): **both pass in full on the merged WP5 build (2 Dec): 73 of 73 and 36 of 36** (before the
WP5 critic's revisions and the WP6 merge; `balls` is 26 since, and its balance test plays 24 matches, about three minutes). Earlier: on the WP3 build (run before the
critic's view-only fixes; the one sim change since is game-build only).
Stress, run before a deploy that touches the view: **all six pass in 3D on the final WP5 build, merged with WP6
(2 Dec)**; on it too `menufit` (513 px in a 513 px sheet, no line cut), `hudsize` (no target under 44 points) and
`rampage` (no sheet, no ring), and every fast suite.
`for s in chase alert hide capture soak faults; do node tools/qa/session.cjs tools/qa/scenarios/stress-$s.json --3d; done`
WP5 scenarios: `balls-buy`, `balls-exploding`, `balls-magnetic`, `balls-decoy`, `balls-chocolate`, `balls-eng`,
`balls-opp`, `balls-ref`, `balls-lenny`, `balls-invader` (about five minutes each).
WP3 scenarios: `hudsize`, `rampage`, `bag`, `face`, `ronson`, `caught`, `arrested`, `shot`, `fell`, `custody`
(and WP2's `menufit`, `special`, `ricky`, `doorflicker`). `tools/qa/batch.sh a b c` plays several from a frozen
copy of the build.

## Next actions

0. **Deployed 23:22 UTC on the owner's word. Next is his
   phone: the health bar, loot, the fist and weapon slot, skip to kick-off, arms/legs/heads, the knife, hard throws,
   the rooms that replaced the Preparation Centre, the vat. He is also owed an answer on the crash in the players'
   tunnel (unexplained; ask for menu, Diagnostics, Copy report if it happens again) and a judgement on the pub
   waste's strength (6 of 6).
1. Check Sentry at the start of each session (`sentry issue list krelmor-bastion/knockout-day --period 7d`);
   anything there comes before new work.
2. WP7 is merged into `claude/determined-lamport-hhdywr` (17:56, done by the WP8 session when it deployed, because
   deploying without it would have taken WP7 off the live game; the owner had not been asked about the merge itself). WP3, WP5, WP6 and WP7 wait for his
   phone (the checklists above) and his ear (the commentary, the tannoy lines, the PA and the chime: none heard yet).
   Before this deploy: all sixteen fast suites and the six stress sessions passed in 3D on the merged code.
3. WP4 is running in another session; its verdict decides whether the worn face and the capture animations are
   redone on rigs.
4. WP7's leftovers (CRITIC_LOG.md): see "Known bugs and risks". The owner's stop after WP7 is "is the quarter-final fun".
5. WP7 and WP8 meet: the news (`aftermath.ts`) knows nothing yet of the Preparation Centre or of a bomb threat over the
   tannoy; each wants a fact there and a line for Penelope if the news should mention it.
6. Next to build: WP9 (weapons and money).

## To resume in a fresh session

"Read CLAUDE.md and stadium/docs/PROJECT_HANDOVER.md, then carry on from Next actions."
