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
- **Security:** `security.ts` (suspicion, watch, approach, chase, apprehend, intent: warn, eject, detain,
  arrest; custody room; `soft()` makes it gentler for Grozz in the game build, including four seconds before
  anyone can grab him), `police.ts` (tip-offs, searches, arrests), `coverup.ts`, `detector.ts`.
- **Items and actions:** `core/items.ts`, `affordances.ts`, `context.ts` (`options(w, pc, picked)` builds the
  list of things he can do here), `outcomes.ts` (`whatItDoes`: the line saying what a press will do;
  `statusOf`: what's happening to him), `rules.ts` (most verbs, shops, pawn, bribe, impostor rulings).
- **Combat and bodies:** `combat.ts`, `knife.ts` (flay, wear a face), `drag.ts`, `missiles.ts`, sniper in the view.
- **Companions and vehicles:** `dog.ts`, `horse.ts`, `bike.ts`, `cars.ts`, `bus.ts`, `vehicles.ts`, `beer.ts`,
  `kegs.ts` (the keg puzzle lives here and in `scheme_visitors.ts`: to be removed, keep lorry and drayman).
- **Schemes** (authored sequences): `schemes.ts` engine (clues, conditions, actions, variants made of beats,
  cuts), and `scheme_visitors.ts`, `scheme_referee.ts`, `scheme_twelfth.ts`, `scheme_drugs.ts`,
  `scheme_bribe.ts`, `scheme_special.ts` (the hydration plant).
- **Missions:** `missions.ts` (pinned plan, cards, steps that only watch the world) and `mission_defs.ts`.
  To be collapsed into two objectives plus opportunities (roadmap WP2); keep the watch-only step logic.
- **Football states:** `fstates.ts`. Plans call `setState(w, id, team, secs, cause)`; `stepStates` writes plain
  modifiers the football reads; `combos(w)` (twelve named combinations), `pending(w)` (goals nobody has
  recognised), the no-referee state and its three resolutions. `matchfx.ts` is the only other doorway into
  the match (withdraw, dose, halt, penalise).
- **Pranks:** `pranks.ts` and `view/prankView.ts`: about twenty one-tap interferences.
- **Phone, news, campaign:** `phone.ts`, `news.ts`, `announcer.ts`, `campaign.ts`, `director.ts`.

## View

- `view/stadium.ts`: the scene. HUD is DOM (`stadium.html`): score, plan bar, state tags, the big context
  button with its hint line, punch and throw, held-item slot, sheets (menu, bag, wardrobe, phone, plans).
- **Anything that sets speed to 0 must restore it itself.** Sheets in `PAUSING`, phone calls, minigames and
  the drain all pause. This is the prime suspect for the reported freezes (handover, known bugs).
- `projection.ts`: one shared projection for both canvases (3D mode: pitch 38 degrees, yaw 17).
- `three/`: `stage.ts`, `cam.ts`, `world3d.ts` (world from `layout.ts`), `bridge.ts` (Phaser sprites copied to
  depth-tested quads), `gfx.ts` (Phaser Graphics retargeted into the world), art, interiors, stands,
  vehicles, `hydro.ts`. 3D is the default; `?3d=0` or a drawing fault drops to 2D.
- `audio.ts`: clips, music, `tannoy()` (voice only), `blip()` (the synthesised UI note), repeat guards.
  `speak()` and `bark()` in the scene limit voiced lines.
- Useful URL switches: `?seed=`, `?3d=0|1`, `?hud3d=1`, `?mute`, `?noopening`, `?noswoop`, `?playtest`.

## Build, test, deploy

- `node build.mjs` builds to `dist/` and stamps the build time.
- Deploy copies the build into the `Glory-Quest` repository, which publishes itself (command in the handover).
- Headless Chromium uses software graphics: 3 to 7 frames a second in 3D. Never judge frame rate there, and
  wait several seconds after a teleport before a screenshot.
- Parallel work goes in separate git worktrees with declared file ownership, merged afterwards.

## Performance constraints

Phone browser. Walking supporters capped (64 outside before the rush, 120 in it; 240 in all); the stands are
painted. Pitch view is about 164 draw calls (over budget). No measurements exist from a real iPhone yet.
