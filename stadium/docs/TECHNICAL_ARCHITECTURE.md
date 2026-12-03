# Technical architecture

Phaser 4 and TypeScript, with a Three.js world under a transparent Phaser canvas. Static site, no server.
Everything is in `stadium/`. About 21,000 lines in the sim and view; `src/view/stadium.ts` alone is over
6,000 and should be edited surgically, never restructured in passing.

## Layers

| Layer | Where | Job |
|---|---|---|
| Core | `src/core/` | World state, deterministic step, seeded RNG, items, verbs (`registerVerb`, `dispatch`), event bus (`w.bus`), identity and appearance. |
| Football | `src/football/` | The autonomous match: AI, ball, restarts, authority (officials rule; the scoreboard only changes when an official rules), commentary text. Never imports the stadium. |
| Stadium sim | `src/stadium/` | Everything round the match: map, NPCs, security, shops, vehicles, schemes, missions, pranks. |
| View | `src/view/` | Phaser scene, DOM HUD, audio, 3D world (`three/`), cutscenes. Reads the sim; changes it only by dispatching verbs. |
| Tests | `test/` | Node test runner through tsx. Headless sim, seeded. |
| QA | `tools/qa/` | Scripted phone sessions in headless Chromium, replay, metrics, text player. |

## The step

`stepGame(g)` in `src/stadium/game.ts`, 60 times a second, deterministic for a seed plus recorded inputs
(`replay.ts` records moves and dispatched verbs exactly; never round them). `createGame(seed, venue, campaign)`.
Pace is set by `setPace({ kickoffAt, calm, soft })` in `layout.ts`:
- tests use the short busy day (`calm: false`);
- the game build uses `calm: true, soft: true`: nine minutes to kick-off, and the countdown holds at four
  minutes until Grozz goes in, says so (`headin` verb) or eight minutes pass (`softClock` in game.ts).
Many game-only behaviours are gated on `PACE.calm` so the older tests keep their numbers.

## Systems and their files

- **Map:** `layout.ts` (areas, walls, spots, venues `qf`, `sf`, `final`), `nav.ts` (pathfinding with a per-tick
  budget), `roofs.ts`, `routes.ts`, `entries.ts`.
- **People:** `npc.ts` (jobs, routines, `say()` with the no-repeat rule), `chatter.ts`, `social.ts`, `lulls.ts`,
  `witness.ts`, `belief.ts` (rumours).
- **The four shared rules** (frozen): `machine.ts` (custody of owned things, obligation, attraction,
  attention; stimuli and problems), `cause.ts` (the cause graph: `rootCause`, `linkCause`; credits chains to
  Grozz), `rigs.ts` (contraptions on those rules).
- **Roles (WP3), `roles.ts`:** one table of what each disguise is: the areas it belongs in, the gates it opens,
  its powers (arrest, rulings), who sees through it, what blows it, and the Wardrobe's words. Everything that
  used to keep its own list reads it: the areas' `roles` in `layout.ts` (so `roles.ts` must never import
  `layout.ts`), `looksOutOfPlace` (context), `mayPass` (npc), `trespass` and blown uniforms (security), the
  doorman and the turnstile flash (rules), arrest (police), `pitchClear` (kickoff), `outfitSummary` (the view).
  A worn face changes who he is (`appearance().faceId`): bans, descriptions and cameras go by it, and a face
  that belongs to a real holder of the uniform's role fools the colleagues who would know better.
  `test/roles.test.ts` walks every role through every area and gate.
- **Security:** `security.ts` (suspicion, watch, approach, chase, apprehend, intent: warn, eject, detain,
  arrest; custody room; `soft()` makes it gentler for Grozz in the game build, including four seconds before
  anyone can grab him), `police.ts` (tip-offs, searches, arrests), `coverup.ts`, `detector.ts`.
- **Detention (WP3):** in the game build a capture that isn't an arrest ends in the **stewards' cabin** outside the
  ground (area `cabin`, gate `cabindoor`, spots `cabinBench`, `cabinDesk`, `cabinLocker`, `cabinCall`, `cabinBack`),
  kept by the custody steward (job `warden`, "Steward Malcolm", game build only, spawned last so ids don't
  shift). `resolveNow` and `stepDetention` in `security.ts` run it: the form, the radio call that empties the
  room, the locker (it lives in the cabin now), the other detainee, bribe, sob story, walking out. Every ending
  leaves him by the cabin door, outside the ground, with three seconds' grace (`test/custody.test.ts`). The chief
  stays in the security office. The older tests' path (`PACE.calm` off: the march to the security office,
  `detainedUntil`, police collection) is unchanged.
- **Special footballs (WP5):** three layers, each ignorant of the one above.
  - `football/special.ts`: what a ball is. `Ball.kind` (exploding, magnetic) replaces the match ball;
    `MatchState.second` (decoy, chocolate) is a second ball that never scores; `MatchState.pull` is where a
    magnetic ball is drawn. Doorways in `football/api.ts` (`specialBall`, `secondBall`, `setPull`, `plainBall`,
    `kickSecond`), each wrapped by one line in `stadium/matchfx.ts`. `endPeriod` clears every special ball.
    Nothing in `src/football/` imports the stadium.
  - `stadium/balls.ts`: the machine (game build only, `st.balls`). `BALLS` (prices, lines), the shop windows,
    the feeder (`hopper`), the run (`transit`), the pitch-side rack (`queue`, three at most across all three),
    the launcher (fires the head of the queue one tick after a kick-off, goal kick or corner restart; holds
    the restart till the ball lands), the hatch on the concourse, the magnet item and whose net it is in,
    `ballTargets`, the pause-menu entry (`defineMission` "balls" with a `live` line). `ballsView(w)` is the
    read-only picture for the view; `ballsClean(w)` is the test's "one ball, one score". Places: `BALLWORKS`
    in `layout.ts`. Tests: `test/balls.test.ts` (25, including each ball in each role and the 30-match balance).
  - View: `view/three/ballworks.ts` (the static machine: cabinet, feeder, lift tower, cage run over the wall,
    hatch, launcher and rack) and `view/ballsView.ts` (everything that moves, the four balls, the magnet, the
    payoffs and their noises, the flat fallback, and `ballsSeat`: where the seated camera should look and how
    close). Hooks in `stadium.ts` are one or two lines each. `sc.qaBalls(kinds, hold)` fills the rack and can
    freeze a flight or a blast for a still. Phone sessions: `tools/qa/scenarios/balls-*.json`.
- **Preparations (WP7; moved into the rooms 2 Dec)**, three layers like the balls:
  - `football/prep.ts` and behind `men` in `ai.ts`, `ball.ts`, `authority.ts`, `match.ts`, `restarts.ts`, `special.ts`:
    what springs, the printed shapes, celebrations, the team talks and VAR do. Per man `TeamMods.men` (`ManMods`: spring,
    shape, party, talk), per side `MatchMods.var`. Leaps (`fb.leap`), celebrations (`partyKind`, `partyUntil`), the man in
    the crowd (`orbitUntil`), the pass chain (`m.chain`), a review (`m.review`), gridlock (`m.gridlock`). With nothing in
    force nothing runs and no dice are rolled (the untouched-match hash in `balls.test.ts` still holds).
  - `stadium/fstates.ts`: a second vocabulary, per man (`mstates`: springs, shape, party, talk; `upto` a period) and VAR
    (`vstates`); `menMods` writes them into the match's numbers; `prep_seen` once each, twenty seconds apart.
  - `stadium/preparations.ts`: the things in the rooms (`prepFixtures()`: a tactics board and a tape player in each
    dressing room, a boot rack and a celebration programme a side in the kit room, the VAR telex in the officials'
    room), `slotAt()` (the one he is stood at), `setOff` (sent and landed in the same tick; in force at kick-off or
    the next break, VAR at once; a later one from the same thing replaces the earlier for that side), `prepCurrent()`
    (what a thing shows), the menu entry ("prep", titled Preparations), the combinations' TOGETHER. No dial, no tube,
    no building: access is `roles.ts`, and being seen at it is `crime(..., 1, undefined, false)`. Places: `FIXTURES`
    in `layout.ts` (the table, the racks and the telex are solid). View: `three/preprooms.ts` (the props, built from
    `interiors.ts`; `PR_DIM` sizes), `prepView.ts` (what shows a thing has been set off, the 2D blocks, bounces,
    leaps, poses, the strap, sounds), `broadcast.ts` (close cuts).
  - Balance: `tools/prep-balance.ts`. Tests: `test/prep.test.ts`. Sessions: `tools/qa/scenarios/prep-*.json`.
- **Grozz's tannoy**: `pranks.ts` `TANNOY_LINES` (twelve, in turn; kinds pints, fire, child, silly, chant, panic; a panic
  is `panic()`: a scripted stampede, the match halted, a severity 2 crime); `prankView.ts` plays the chime, the line with
  `pa`, and the crowd. Sessions `tannoy-battery`, `tannoy-bomb`.
- **Items and actions:** `core/items.ts`, `affordances.ts`, `context.ts` (`options(w, pc, picked)` builds the
  list of things he can do here), `outcomes.ts` (`whatItDoes`: the line saying what a press will do;
  `statusOf`: what's happening to him), `rules.ts` (most verbs, shops, pawn, bribe, impostor rulings).
- **Combat and bodies:** `combat.ts`, `knife.ts` (flay, wear a face), `drag.ts`, `missiles.ts`, sniper in the view.
- **Companions and vehicles:** `dog.ts`, `horse.ts`, `bike.ts`, `cars.ts`, `bus.ts`, `vehicles.ts` (the beer
  lorry: stow away in the back while the drayman isn't looking), `beer.ts` (the drayman's hose and the drain).
  `kegs.ts` no longer has kegs (WP2 removed the keg puzzle and `scheme_visitors.ts`): it holds the shared
  `knockOn()` chains, the drayman's lorry line, and the pawn-shop comeback.
- **Schemes** (authored sequences): `schemes.ts` engine (clues, conditions, actions, variants made of beats,
  cuts), and `scheme_referee.ts`, `scheme_twelfth.ts`, `scheme_drugs.ts`, `scheme_bribe.ts`,
  `scheme_special.ts` (the hydration plant: nobody minds it since WP2; England's pipe is open from the start).
- **Objectives and preparations** (WP2): `missions.ts`. `objectives(w)` gives the two objectives (get into the
  ground; make England win), each with a one-line state for the HUD chip and the pause menu. `preparations(w)`
  lists what Grozz has started himself, never anything else: title, what it does, who it hits, state (under
  way, ready, in the match, off), and when it lands or what's still to do. A preparation's steps only watch the
  world (the first true step starts it); definitions in `mission_defs.ts` (referee, twelfth man, drugs test,
  the fourth official, the keeper) and `scheme_special.ts` (the two pipes). Events: `prep_start`,
  `mission_done`. No plan is pinned, offered, picked or pointed at.
- **Football states:** `fstates.ts`. Plans call `setState(w, id, team, secs, cause)`; `stepStates` writes plain
  modifiers the football reads; `combos(w)` (twelve named combinations), `pending(w)` (goals nobody has
  recognised), the no-referee state and its three resolutions. `matchfx.ts` is the only other doorway into
  the match (withdraw, dose, halt, penalise).
- **Pranks:** `pranks.ts` and `view/prankView.ts`: about twenty one-tap interferences.
- **Phone, news, campaign:** `phone.ts`, `news.ts`, `announcer.ts`, `campaign.ts`, `director.ts`. Nobody rings
  Grozz unbidden except Ricky once (with his number) and Kev at half-time, never while he's in trouble; the
  wife only when he rings her. Ricky's errand (`stepDealer`) follows Grozz wherever he is, in the ground too,
  and every ending is said (`dealer_here`, `dealer_end`: sold, bored, nicked, flattened, couldn't reach you).
- **Health and loot:** `vitals.ts`. `health(w)`, `damage(w, cause, by?, amount?)` (blow, shot, bite; ends the day at nothing:
  `shot` or the new ending `beaten`), `spill(w, actor)` (a dead man's hands and pockets onto the ground, his money into
  `stadium.cash`), `stepVitals` (regeneration; collecting cash and spilt things by walking over them), `watchVitals` (a bus
  listener: `struck`, `dog_bite`, `mauled`, `killed`, and `action` with verb `consume`). Events: `hurt`, `healed`, `spilled`,
  `cash`, `scooped`. Armed police (`knife.ts`) hurt through `damage` and arrest only by contact (`stadium.armedTaker`).
- **After the match (WP8):** `aftermath.ts`, sim side, no drawing. `watchDay(w)` (called when the day is made)
  counts the day's newsworthy events into `flags` as `tl_*` (saved with the state). `digest(w)` turns the
  finished day into facts, worst first, plus how he looked at the end. `bulletin(digest, salt)` picks the Krunch
  News lines (`LINES`: every line of the evening, with who says it and a direction for the recording; recorded
  by `tools/evening.py` as `audio/ev_<key>.mp3`). `HomeResult`, `kidsScene`, `homeNews`, `homeCarry`,
  `applyHome`: the home interlude's outcomes and what they carry to the next match (`Campaign.home`). The film
  after the whistle sets `flags.riotGlass` and `flags.riotLion`, which the bulletin and the paper read.
- **Talk:** `hasWord(w, pc, a)` in `rules.ts` decides whether Talk is offered at all: only while somebody has
  something left to say (their own lines, a few exchanges for the crowd, a hidden story, the chief while he's
  holding you).

## View

- **Since 3 Dec (WP8d):** `view/saves.ts`: one save slot in IndexedDB ("knockout-day", store "saves", key "slot1"):
  a structured copy of the chosen checkpoint, those before it and the campaign; `BOOT` carries the title card's choice
  (new, load, quick) into the scene. `view/highlights.ts`: viewer footage for the news, 17 stills of 240x180 JPEG
  140 ms apart after something Grozz caused, at most five clips, one per news fact; the 3D canvas is read straight after
  it is drawn (`under`), the 2D overlay at Phaser's `POST_RENDER` (`over`); `evening.ts news()` plays a clip under its
  story. The end of him (`showDead`, `#dead` in `stadium.html`) replaces the front page for every ending: the
  finale's puppet animation, the grey hold (`body.dying`), one word, the line and the ways back; through with a round
  to come goes straight to `continueTournament`. The game is called Quest of Glory on screen; internal names keep
  "knockout-day".

- `view/stadium.ts`: the scene. HUD is DOM (`stadium.html`): score, the objectives chip (`#plan`, big for the
  first ten seconds), state tags, the main button with its hint line, "…", the fist switch, throw, the hand
  slot, the dog's orders, sheets (the one-screen pause menu and its notebook, go back and settings sheets; the
  bag's two tabs; phone). Since WP3 the HUD is about half the area it was: the last block of the stylesheet
  ("WP3: the HUD at about half the size") sets every size, and words are in Barlow Condensed (labels) and
  Barlow (sentences): no pixel faces for text anywhere, canvas text included (`FONT_POP`, `FONT_TALK`); what you see is small, what you press is not
  (`.hit44` gives a button an invisible margin up to 44 points). `tools/qa/scenarios/hudsize.json` measures it.
  Rooms: going in counts at 0.3 m inside a building's outline, coming out only 1.1 m clear (`ROOM_IN`,
  `ROOM_OUT`), and each trip through a door cancels the last one's timers (`doorGen`): one dip each way.
- **Anything that sets speed to 0 must restore it itself**, and must be on screen while it holds the game:
  sheets in `PAUSING` (the menu and its three sheets are `MENUS`), phone calls, minigames, the drain, the playtest report. `pausers()` lists what is
  really showing; a new kind of pause must be added there or the health watch will undo it after 1.5 s.
- **Nothing may wait on sound.** `audio.playCut` gives up on a clip after 1.5 s and decoding gives up after
  8 s (an iPhone can leave a decode unanswered for ever). Buttons and timeouts are armed before any `await`.
- **In 3D the people's sheets have no copy on the graphics card** (`SpriteBank.noGL`; the miniature draws
  them). Any Phaser Image or Sprite made from one must be drawn by the miniature (depth under 9e6: `sync3D`
  hands it over) and never by this canvas. One made late in a frame is caught by `shield3D` before the
  canvas draws; make it invisible or `cam.ignore` it at birth all the same.
- **Pools, `view/liquid.ts`**: `pool(g, x, y, r, k, seed, milk?)` draws a pool of blood or milk with triangles and ellipses only, so the same
  call works on the Phaser canvas, the 3D ground layer (`three/gfx.ts`) and the evening's plain canvas. `scene.pools` entries may be `milk`.
- **The evening (WP8), `view/evening.ts`**: Krunch News, the coach and (after a win) the playable home scene,
  between the final whistle (or the film after it) and the paper. `eveningThen()` in the scene starts it for
  the endings `through` and `eliminated` only; while it runs `scene.evening` is set and `update()` returns at
  once, so the ground stands still under it. It is not Phaser: one 400 by 300 canvas (drawn at three times
  that) in a fixed overlay, the game's own pictures through `assetURL`, the game's own `Audio` (`playCut` for
  a line, so nothing waits on sound), words and buttons in the page. Scenes are `async` functions; a skipped
  scene's timers and tweens belong to an old generation (`gen`) and never answer. Choices are buttons that say
  what they do (`data-ev="<id>"`); doing nothing in the bedroom is a choice with a bar that runs out.
  `?noevening` goes straight to the paper (scripted sessions do, unless the scenario says `"evening": true`).
  `window.__evening({...})` plays it by itself over any day; `tools/qa/evening.cjs` drives one branch and keeps
  a frame of every line and choice.
- **Hands (WP3), `view/hands.ts`**, called from a few hooks in the scene (`frameHud`, the tap handlers, `struck`):
  - *Fight mode.* The fist switch (`#combatBtn`, `F`). On: `body.combat`; the main button is the blow at
    `hands.target()` (the man he's facing or last hit, within 6.5 m; failing that a man on the floor at his feet),
    its label names him and the red ring is under him; a tap on a person is a blow (`tapPerson`), and a finger
    held on the button or on a man keeps him swinging at 430 ms a blow, every third a haymaker, a stamp when the
    man is down (`swing`). The old action for the main button is under "…". It comes on by itself when blows
    are traded (`struck`) and goes off after seven quiet seconds; switched on by hand it stays on. A cut-away or
    a hand on his collar holds the blows but not the mode (`able` v `allowed`). The permanent punch button is
    gone (Footballer mode keeps its Foul on `#hit`).
  - *One passing message at a time* (`quiet()`): `#hint`, `#chainStrap`, `#itemCard`, `#toast` and `.ticked` share
    one slot under the top row (CSS) and the newest takes it; the ticker gives way to it; the line over the main
    button (`#actHint`) is hidden while two other things are talking. New kinds of passing message belong in
    that slot or must be added to `quiet()`.
  - *The bag* (`sheet` kind `bag` and `wardrobe`, one sheet with two tabs). Items (`openItems`): a tile per
    thing that isn't clothing; `obvious(it)` is what a tap does (eat, drink, use on the world with targets lit,
    take out), said on the tile; hold a tile to drop it. Wardrobe (the scene's `openWardrobe`): the mirror, what
    the outfit gets him (from the role table), a tile per thing that goes on a body. `useMode` lights the places
    (`itemTargets`) and the people (`hands.peopleFor`) a thing can be used on.
  - *Ronson's orders* (`#dogBar`): Get <name>, Guard, Let off while he's on the lead; Here! while he's off it.
    Sim side in `dog.ts`: verbs `guard` (on the lead he goes for whoever holds, hits or is about to grab Grozz;
    `guardTarget`), `recall` (not from his dinner unless there's food in Grozz's hand, and then he has it), with
    the older `sic`, `release`, `leash`. The lead is drawn in `drawFaces()` (stood up in the world, not on the floor).
- **Caught and killed (WP3), `view/finale.ts`**: the second or three before a capture's fade or an ending's
  newspaper (grabbed and cuffed; arrested and dragged off; shot; off the roof; the coach through the wall).
  The people in it are "puppets": `staged()` lends their places to one frame's drawing and takes them back, and
  `placeSprite` asks `pose()` for the picture. `update()` asks `finale.endReady(kind)` before showing the paper.
  Frame-clocked with a hard stop. `finale.freeze = ms` holds a moment still for a test session's camera.
- **The worn face (WP3)** is part of his sprite: `Recolour.mask` in `view/sprites.ts` paints it onto the head in
  every frame of every sheet, per direction (`wornFace`: front, quarters, profile with the lace, the knot from
  behind); `maskUp` is the in-between picture while it goes on (`maskOn()` in the scene: two seconds, in the
  world). `drawFaces()` only draws the old overlay for figures that have no sprite.
- **Match presentation (WP6).** One ranking, three users.
  - `football/present.ts`: `present(e, w)` turns an event into a cue: a commentary key, a rank (0 colour, 1 ordinary
    play, 2 minor incidents, 3 preparation effects, 4 big payoffs, 5 goals and rulings), who to look at, how much
    stranger the afternoon just became. It remembers two things beside the world (`MEMO`): a penalty from the kick
    to its outcome, and the run of shoot-out kicks not scored. The booth and the camera both go by it. A new kind of match event
    gets a line here, lines in the bank, and (if there is somebody to look at) a shot in `broadcast.ts`.
  - `football/booth.ts` (pure; `test/booth.test.ts` plays ten matches through it on the sim's clock): the two
    commentators. A queue by rank; one voice at a time with a breath between; a goal, ruling or big payoff cuts
    across anything of rank 3 or less; a reply is dropped if something bigger is waiting; a waiting line expires
    (2.5 s for routine, 16 s for a goal); no recording twice in a match; the lines heard longest ago in earlier
    matches first (`kd-booth` in localStorage); routine events called only some of the time and never into a
    busy booth; five fillers a match, further apart each time, none within 25 s of an incident; routine talk heard in the
    last 90 exchanges (about two matches) is let go by. The co-commentator's lines have tiers (`[1]`, `[2]` in the
    bank) unlocked as `weird` adds up, and his reply is said only when the line's tier is the tier he is at.
  - The lines: `assets/audio/commentary.json` (502 exchanges, 143 keys, plus the 35 spoken scores and 48 shoot-out tallies in `tags`).
    No names, no numbers: England and "the visitors", so the same recordings serve every opponent. A
    recording is named from the speaker and the words (`clipId`), so an edited line is a new file and nothing
    else moves. `python3 tools/commentary.py` records what is missing and rewrites `commentary.dur.json`
    (lengths; the booth's clock goes by them). The older written `football/commentary.ts` is still what the
    tests and the engine test page use; the game no longer shows it.
  - `view/boothView.ts`: where it is heard (in the ground; the pub's telly, muffled; outside only "a roar from
    inside the ground" for a goal), the caption (the one passing line: a phone is often on silent), and
    `audio.commentary()`: a channel of its own on which starting a line stops the last, the crowd ducked under
    it, each recording decoded when it is about to be said and dropped once heard.
  - `view/broadcast.ts`: sat watching, the camera on the ball cuts to whoever the moment belongs to (the scorer, and England's
    keeper when he is beaten; the man booked; the player bolting; where the ball went off) and back. One shot at a time; only
    a higher rank replaces it; nothing is queued to be shown afterwards. Not sat down: the camera stays with him.
  - `view/afterparty.ts`: England through and Grozz in the ground: the film before the paper (the pitch fills,
    confetti, he punches the air; he glasses the man beside him; they kick Lenny). The glass is on the clock; the
    cut to the lion and the end wait for `booth.busy` to clear, each with a limit, and a hard stop at 45 s. Puppets, like `finale.ts`
    (it uses the same map and `staged()`), frame-clocked, hard stop, a tap after 2.5 s skips. If he is wearing
    the lion, it is him they kick. `afterparty.freeze = ms` holds it for a test session's camera.
- `projection.ts`: one shared projection for both canvases (3D mode: pitch 38 degrees, yaw 17).
- `three/`: `stage.ts`, `cam.ts`, `world3d.ts` (world from `layout.ts`), `bridge.ts` (Phaser sprites copied to
  depth-tested quads), `gfx.ts` (Phaser Graphics retargeted into the world), art, interiors, stands,
  vehicles, `hydro.ts`. 3D is the default; `?3d=0` or a drawing fault drops to 2D.
- `audio.ts`: clips, music, `tannoy()` (voice only), `blip()` (the synthesised UI note), repeat guards.
  `speak()` and `bark()` in the scene limit voiced lines.
- Useful URL switches: `?seed=`, `?3d=0|1`, `?hud3d=1`, `?mute`, `?noopening`, `?noswoop`, `?playtest`.

## Health (`view/health.ts`, wired in `stadium.ts` under "Health")

The engine asks for the next frame only after this one returns, so one thing thrown in one frame used to stop
the game for good. Now:
- `protectLoop` catches at the top of the frame; `guard(name, f)` runs each part of `update` on its own
  (step, detain, draw, HUD) so a fault in one does not take the others; bus listeners are `guarded` so a
  view fault cannot cut a sim step short.
- `Watch` (pure, tested in `test/health.test.ts`) is asked twice a second, on its own timer, whether the game
  is stuck: frames stopped (`loop`), speed 0 with nothing on screen (`pause`), frames but no ticks (`sim`), a
  call that has stopped moving on (`call`), a cutscene flagged on with no shot (`scene`). `healthFix` puts
  each right and records it.
- `report(kind, msg, state)` keeps the fault with a trail of what led up to it (`crumb`): in memory, in
  `localStorage` (`kd-health`, so it survives the reload a frozen game gets) and to Sentry (`view/sentry.ts`;
  the DSN is the one line in `stadium/sentry.dsn`, or `SENTRY_DSN=...`). Only the published game sends
  (`sentryOn`: a `github.io` host, or `?sentry`); `session.cjs` blocks the Sentry hosts as well.
- Menu, Diagnostics: the live state, what has been recorded, Copy report, Unstick the game. `?diag` adds a
  one-line strip at the top (clock, speed, frames a second, what is pausing, sound state, fault count).
- `window.__health` (`reports()`, `state()`, `unstick()`) is what the stress scripts read.

## Build, test, deploy

- `node build.mjs` builds to `dist/` and stamps the build time (shown on the start screen and in every fault
  report). It also writes `dist/stadium/game.js.map` (not deployed): use it to read a report's stack.
- Stress scripts: `tools/qa/scenarios/stress-*.json` (written by `tools/qa/make-stress.py`), run through
  `session.cjs`, which judges them (PASS or FAIL, exit code) from the `stress` block: how long the clock may
  stand still and which fault reports are expected. They play with the sound on and its decoding stalled.
- Deploy copies the build into the `Glory-Quest` repository, which publishes itself (command in the handover).
- Headless Chromium uses software graphics: 3 to 7 frames a second in 3D. Never judge frame rate there, and
  wait several seconds after a teleport before a screenshot.
- QA steps added in WP3 (`session.cjs`): `hud` (the share of the screen under the HUD, every piece measured,
  touch targets under 44 points), `menus` (taps, sheets and rings since the last count), `press` (a finger held
  on a button), `tapwho` (a finger on the nearest person in the picture, held if asked). `tools/qa/batch.sh a b c`
  plays scenarios one after another from a frozen copy of the build, so the game can be rebuilt meanwhile (never
  rebuild `dist/` under a running session otherwise). `tools/qa/heads.cjs` renders a sprite variant's eight heads
  enlarged (for painted-on things: wigs, the worn face). `until` now gives up in real time too (a day that has
  ended never reaches its game-second limit).
- Parallel work goes in separate git worktrees with declared file ownership, merged afterwards.

## Performance constraints

Phone browser. Walking supporters capped (64 outside before the rush, 120 in it; 240 in all); the stands are
painted. Pitch view is about 164 draw calls (over budget). No measurements exist from a real iPhone yet.
