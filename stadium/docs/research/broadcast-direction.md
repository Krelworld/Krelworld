# Broadcast direction, commentary pacing and comic timing

Research note for the in-stands match director and commentary system (Dec 2026). Each section summarises
what the sources say. Where a number comes from practitioners' habit rather than a written standard, it says so.
The rules at the end are our own, derived from the findings.

## 1. Live TV football direction

- **The wide is home.** At a Champions League final the director stays on camera one, the wide that shows
  most of the pitch, during live play so as not to distract from the game. Cutaways to managers, fans and
  replays are for when the ball is out of play, and the skill is in balancing live action against that
  material. Commentators are warned in their earpiece before a close-up or a replay sequence.
  ([UEFA Champions Journal, "Director's cut"](https://www.champions-journal.com/1000/directors-cut))
- **Cut only when the ball is dead.** Jamie Oakford, a World Cup match director: "I don't like cutting when
  it's unnecessary". He calls a replay straight after a contentious moment so viewers are not left with an
  unanswered question. He uses manager and fan reactions to tell the story, and he avoids shots of players'
  backs. When late drama happened with no ball on the pitch, the directors stayed on players and nervous fans:
  "There wasn't a football on the pitch, but there was still so much drama."
  ([SVG, Oakford at the 2022 World Cup](https://www.sportsvideo.org/2022/12/09/live-from-fifa-world-cup-director-jamie-oakford-on-giving-viewers-the-best-seat-in-the-house/))
- **Cameras serve replays and reactions.** The 2022 World Cup plan had 42 cameras, eight super slow-motion,
  plus manager and fan cams (same source).
- **Replays live in stoppages.** Replays are normally shown in a break or lull in the action
  ([Wikipedia, Instant replay](https://en.wikipedia.com/wiki/Video_referee)). After a goal the restart is part
  of the story and must be shown live. Directors who were still rolling replays missed one in Man City v
  Arsenal, and viewers lost the action that followed it
  ([Football365](https://www.football365.com/news/haaland-exposed-recent-flaw-live-tv-football-blame-var)).
- **The goal sequence (practitioner convention).** No published standard came up in the search; a host
  manual with "replay guidelines" exists, but only its contents page could be read
  ([UEFA production manual](https://www.crz.gov.sk//data/att/3082683_dokument1.pdf)). The usual order on air
  is: the live goal on the main camera, close-ups of the scorer celebrating, the conceding keeper or manager,
  the crowd, then two to four replay angles that get closer and slower, then the wide back live for the kick-off.

## 2. Highlight packages (Match of the Day)

- MOTD cuts about 630 minutes of football into an 80-minute programme in about five hours
  ([BBC/Football Writers, behind the scenes](https://footballwriters.co.uk/features/behind-the-scenes-at-match-of-the-day/)).
- The editor ranks games by drama. In a 1990s format the main match got 15 to 18 minutes, the second 12 to 15
  and minor games about 5. Overruns are absorbed by cutting analysis, not goals; analysis of a later game can
  drop from 90 seconds to 20. Contentious refereeing (three or four calls a week) takes a large share
  ([FourFourTwo, Paul Armstrong](https://www.fourfourtwo.com/features/whats-it-control-match-day-fourfourtwo-finds-out)).
- What survives the cut is goals, near-misses, red cards and controversies. Dead passages are dropped
  outright rather than sped up. Football Manager does the same in software. Its FM26 "dynamic highlights"
  show more when the match is important or dramatic and fewer when a side is 4-0 up
  ([Football Manager, FM26 match day](https://www.footballmanager.com/fm26/features/where-storytelling-evolves-fm26s-match-day-experience)).
- **Lesson:** a package is a ranked list of incidents, each given its whole arc. It is never a sped-up match.

## 3. Commentator pacing

- **Silence is a technique.** After "Agüerooooo" Martin Tyler stayed silent for about 8 to 9 seconds and let
  the noise carry it. He says that silence is what he is proudest of
  ([Yahoo/Guardian interview](https://uk.sports.yahoo.com/news/martin-tyler-put-air-lungs-120046566.html)).
  Barry Davies: "the key is knowing when not to speak". TV, unlike radio, lets "the pictures do the talking"
  ([Tyldesley, Substack](https://ctyldesley.substack.com/p/how-many-commentators-does-it-take);
  [Irish Examiner](https://www.irishexaminer.com/sport/soccer/arid-40996370.html)).
- **Division of labour.** The lead describes the live play. The co-commentator (the "summariser") usually
  speaks only in stoppages or quiet periods, and gives analysis, numbers and the odd dry joke
  ([Wikipedia, Color commentator](https://en.wikipedia.org/wiki/Color_commentator)). Tyldesley: "Tell us
  something we can't already see for ourselves" and "Commentary is the soundtrack to the movie". He warns
  against prepared material "talking across and against the narrative of the pictures". The classic failure
  is the lead letting a goal breathe and the co-commentator filling the gap.
- **The running narrative.** The score, numbers on the pitch, bookings and earlier incidents are the
  co-commentator's material, saved for dead-ball moments. Callbacks work because a commentator remembers
  (see Ruskin below).

## 4. Game techniques

- **The AI director's pacing loop.** In Left 4 Dead's director, Build Up runs until intensity crosses a
  threshold. **Sustain Peak** holds for **3 to 5 s**. Peak Fade waits for a natural break. **Relax** keeps
  threats minimal for **30 to 45 s**. Mobs on a **90 to 180 s** random interval
  ([Booth, The AI Systems of Left 4 Dead, Valve 2009](https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf);
  [Valve Developer Wiki](https://developer.valvesoftware.com/wiki/L4D2_Director_Scripts)).
  Booth's stated aim is "generate dramatic game pacing", meaning unpredictable peaks *and valleys*.
- **Dialogue that responds and remembers.** In Valve's dynamic dialogue, each line carries a tag. When a
  line *finishes*, it sends a follow-up to the other speaker, which is how a handoff stays clean. The reply
  is looked up at that callback, not when the first line started, because "the situation may have changed".
  Rules write facts to memory ("this line has been said", "Nick is speaking for the next few seconds"), and
  those facts can expire, which is what makes running gags possible without repeats
  ([Ruskin, GDC 2012](https://cdn.fastly.steamstatic.com/apps/valve/2012/GDC2012_Ruskin_Elan_DynamicDialog.pdf)).
- **Bark priority and queues.** A common pattern is three policies: a higher priority *interrupts* a lower
  one, otherwise the line *queues* (highest priority first, with a timeout of about **4 s** and a cap on
  queue size) or is *dropped*
  ([Spark Godot bark docs](https://www.strayspark.studio/docs/godot-dialog-system/barks)).
- **Ducking.** Duck only the ambience that clashes with the voice, not the whole mix
  ([Audiokinetic, surgical dialogue mix](https://audiokinetic.com/blog/surgical-dialogue-mix)).
- **Replays and kill cams.** Sensible Soccer replays every goal automatically and offers slow motion
  ([Amiga Power](https://everygamegoing.com/larticle/sensible-soccer-000/45679)). Burnout 3 cuts to
  super-slow-motion of a takedown and back again. Reviewers' main complaint was the abrupt snap back to full
  speed ([GameRevolution](https://www.gamerevolution.com/review/33575-burnout-3-takedown-review)). Sniper
  Elite's kill cam follows the bullet in slow motion to an X-ray payoff. Rebellion tested gorier cams and
  rejected them because they went "too far" for some players
  ([Game Informer](https://gameinformer.com/games/sniper_elite_3/b/xboxone/archive/2014/02/14/new-kill-cam-adds-gruesome-detail.aspx);
  [FRVR](https://frvr.com/blog/news/sniper-elite-devs-wont-add-gorier-bullet-cams-as-multiple-tests-proved-more-violence-went-too-far/)).
- **Hit-stop.** A freeze of tens of milliseconds sells an impact. Sources suggest 2 or 3 frames for a light
  hit and up to about 12 for a heavy one, say that beyond about 20 frames it reads as a bug, and give 80 ms
  as a typical code default ([Bugnet](https://bugnet.io/blog/how-to-use-hit-pause-to-make-impacts-feel-powerful);
  [Uhiyama Lab](https://uhiyama-lab.com/en/notes/godot/hit-feedback-hitstop/)).

## 5. Time and comic timing

- **Real football never stops the clock.** Time lost to goals, injuries and substitutions is added at the
  end ([IFAB Law 7](https://www.theifab.com/laws/latest/the-duration-of-the-match/)). Sports games compress
  the clock, and players complain when it behaves inconsistently around stoppages
  ([RealSport101 on FIFA 21 added time](https://realsport101.com/fifa/fifa-21-reddit-frustrating-added-time-issue-bug-glitch-hack-patch-fut-weekend-league-ultimate-team/)).
  For us the clock is a presentation device, and it is honest to stop it while a story is being told.
- **The comic beat.** A comic beat is the pause that lets the audience recognise the joke
  ([Wikipedia, Comic timing](https://www.wikipedia.org/wiki/Comic_timing)). "A well-placed reaction shot is
  the visual equivalent of a punch line." Editors hold on reactions or on the uncomfortable thing, and they
  strip filler from under a reaction because it kills the beat
  ([PremiumBeat](https://www.premiumbeat.com/blog/how-to-edit-comedy-scenes-for-maximum-laughs);
  [Descript](https://descript.com/blog/article/learn-how-to-edit-a-comedy-clip-and-make-your-jokes-land)).
  Brass Eye's deadpan is playing it straight and holding a beat too long: setup, event, hold, reaction, verdict.

## Rules for our director

Times are real seconds on the phone. Framing on the 68 m pitch: **wide** is about 55 to 70 m of pitch
across the frame, **mid** 20 to 30 m, **close** 6 to 10 m.

**Screen and shots**

1. **Wide is home.** Live open play is shown on the wide. Leave it only for a beat (rule 5) or a dead ball,
   and come back to it for every restart.
2. **Minimum holds:** wide 4 s, mid 2.5 s, close 2 s, reaction shot 1.5 s. Never make two cuts within 1.5 s.
   Never cut between two shots of the same framing whose camera angles differ by less than about 30°.
3. **Telegraph before payoff.** Start the move to mid on the beat's subject at least 2 s before the event
   fires, and let the lead's setup line ("Hang on, what's he doing?") play in that window. Every beat must be
   seen live from the start.
4. **The director has one stage.** One beat owns the screen at a time, from telegraph to return-to-wide.
   Other beats queue by priority. The match engine may *ready* a beat but cannot *fire* it while the stage is
   locked.

**Beat pacing (the drama manager)**

5. **Beat lifecycle:** setup (2 to 3 s), event live (at least 3 s), hold (rule 10), reaction (1 or 2 shots of
   1.5 to 3 s), replay if eligible (rule 9), return to wide. A major beat therefore takes 12 to 25 s of screen
   time, and none is shorter than 8 s.
6. **Relax after a peak.** After a major beat, allow no new major beat for 20 s of live play (L4D uses 30 to
   45 s; ours is shorter because our match is shorter). Minor beats such as a stray dance or a burger stroll
   may play in that window, but only on the wide. Space major beats at least 40 s apart on average and fire
   them at random within the window, not on a metronome.
7. **Goals pre-empt.** Priority order: goal, then death or murder, then other atrocity, then absurd, then
   minor. A goal cannot wait in the queue. If a goal happens during another beat's hold, finish the current
   shot (at most 1.5 s) and cut to the goal sequence. If a goal was not on screen live, open its sequence with
   the replay. **No goal ever goes unseen.**
8. **Goal sequence (25 to 35 s, clock frozen from the ball crossing the line to the kick-off):**
   (1) live goal on wide or mid, held 3 s after the ball crosses the line;
   (2) scorer celebrating, close, 4 to 6 s;
   (3) conceding keeper or manager, close, 2 to 3 s;
   (4) crowd (or Grozz's section), 2 s;
   (5) replay A at full speed from a new angle, about 4 s;
   (6) replay B at 0.5x, close on the strike, about 4 s;
   (7) wide, held at least 3 s before the kick-off, with the kick-off played live.
9. **Replays** only while the ball is dead or the clock is frozen. A goal gets 2 angles (3 for a winner or
   an equaliser after the 80th minute). An atrocity or sending-off gets 1 replay at 0.4 to 0.5x from a
   different side than the live shot. A minor beat gets none. Mark each replay with a wipe in and a wipe out
   and a "REPLAY" badge, which counts as the one piece of writing on screen. Never replay a beat twice.
10. **Atrocity sequence:** telegraph (rule 3), then the event live with an 80 to 150 ms hit-stop on impact
    and slow motion at 0.3 to 0.5x for 1 to 1.5 s. Ramp back to full speed over at least 0.5 s, never in a
    single snap. Then **hold the aftermath in silence for 2 to 3 s** (gore, body, ref, still crowd), then 1
    or 2 reactions (bench, crowd, a horrified official), then the lead's horror line, then the co's dry line
    over the replay.

**Commentary**

11. **Never cut a line.** A line that has started always finishes. A higher-priority line waits for the
    current line to end, plus a 0.3 s breath. The one exception is a goal call, which may cut a minor line,
    with a 150 ms fade out and a 0.3 s gap before the goal call.
12. **Who talks when.** The lead speaks over live action, telegraphs and the first post-event line. The co
    speaks over replays, reactions and dead ball, and only after the lead's line has ended. A handoff gap is
    0.3 to 0.6 s. The same speaker waits at least 0.8 s before his next line.
13. **Hold the silence.** After a goal call or a death, the next line waits 2 to 3 s (up to 4 s for the
    biggest moment of the match). The crowd swells into that gap. Neither commentator talks across the
    replay that follows the silence until it has run 1 s.
14. **Queue and expire.** The queue holds at most 2 lines, played highest priority first. A queued line is
    dropped if it waits more than 4 s, except running-state lines, which expire after 15 s. Choose the
    follow-up line when the previous one *ends*, not when it starts, so it describes what is now on screen.
15. **Lines describe the shot.** Never play a line about an event that is no longer on screen or in replay.
    If the director has moved on, drop the line.
16. **Shock scales with the beat.** Every major beat gets at least one lead line of real horror or
    disbelief (Brass Eye register: straight, appalled, then pompous). The co's dry undercut comes second,
    never first.
17. **Running state.** Within 10 s of the next dead ball after a sending-off, death, walk-off or
    substitution of a corpse, the co states the numbers ("Portugal down to eight, and one of those is
    eating"). Otherwise give one running-state line (score, men left, ref count, mascot status) every 60 to
    90 s of quiet play, never more than once in 45 s and never during a lock.
18. **Callbacks.** Keep a fact memory per match (drug beats per team, deaths, refs used, kisses, burgers).
    At a threshold, fire a callback line once: for example, 2 or more drug beats for one side unlocks "If I
    didn't know better I'd say Portugal were on drugs". Facts can expire so a gag has room to return. A line
    plays at most once per match.
19. **Mix.** Duck the crowd 6 to 9 dB under the voice, with a 100 ms attack and 400 ms release. In
    scripted silences, raise the crowd 3 to 6 dB instead. Do not duck the effects (snaps, gunshots).

**Time**

20. **The clock serves the story.** The match clock runs (compressed) only during live open play. It
    freezes from a beat's telegraph to the return to wide, through every goal sequence and replay, and
    whenever the stage is locked. It never runs while the player is looking at a close-up.
21. **Budget by beats, not minutes.** Plan a half as about 4 to 6 major beats plus goals, with relax windows
    between them. If the queue overruns, drop minor beats first and compress live play second (as MOTD cuts
    analysis rather than goals). Never shorten a sequence below its minimums.
22. **Stale beats die.** A queued minor beat that cannot start within 30 s of live play is dropped. A
    queued major beat waits up to 60 s and then fires at the next dead ball.
23. **Added time is a joke you can make.** Because the clock froze, show a large added-time board and give
    it one commentary line. Never extend play to finish an unfinished beat: beats finish before the whistle
    or are dropped.

**Comedy**

24. **Show, hold, react, say.** After a punchline event, hold the subject 1 to 1.5 s *before* cutting to
    the reaction, then hold the reaction 1.5 to 2.5 s. The commentator's punchline lands *on* the reaction,
    not on the event. Nothing fills the hold: no caption, no line, no new beat.
25. **Deadpan beats spectacle.** An absurd beat (a kiss, the manager begging, the burger walk-off) gets the
    *longest* static hold on the mid (5 to 8 s), with crowd sound only and the co's line at the end. The
    joke is that the broadcast takes it seriously.
26. **One thing at a time.** One beat, one caption or badge, one voice. If two things want the screen at
    once, the lower-priority one waits or dies (rules 4, 14 and 22).
