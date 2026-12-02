# Project handover

**Updated 2 Dec 2026, end of work package 2 (validated on the owner's phone).** Update this file at the end of every package.

## WP3 in progress: the session stopped early (usage ran out), 2 Dec. Read this first.

Everything below is committed and pushed on `claude/determined-lamport-hhdywr`. **WP3 is built but not
finished: the critic has not been run, nothing is deployed, and the last merge has not been tested together.**
The live site is still the WP2 build.

**Built and played on a phone-sized screen (3D, headless Chromium), by this session:**
- HUD about half the area (measured, `hudsize.json`, same script before and after: 30.7/16.5/18.6/14.1/16.6/33.1/30.2/17.4
  per cent of the screen before; 17/6.7/11.2/7.8/7.8/16.8/8.4/9.8 after; no touch target under 44 points).
  One slot for passing messages; the line over the main button yields. The WP2 critic's leftovers are done
  (no permanent PUNCH button, pick-up card off the button's line, labels kept on screen, preparation lines in
  full: `menufit` says 575 px in a 575 px sheet, none cut).
- Fight mode (`view/hands.ts`): `rampage.json` gave 7 blows, 3 knockouts, a burst head, 5 taps, 0 sheets, 0 rings.
- The bag's two tabs: eat a pie 2 taps, drink a pint 2, throw a brick at a man 3, put a dress or a face on 3 (`bag.json`, `face.json`).
- Ronson: lead drawn, Get / Guard / Let off / Here all worked in `ronson.json`; `test/hands.test.ts` 5 of 5.
- The worn face painted into his sprite in every direction, and going on in the world (`face.json`, stills held for the camera).
- Caught and killed shown before the fade or the paper (`view/finale.ts`; `caught`, `arrested`, `shot`, `fell` scenarios, stills held for the camera).
**Built by two helpers, merged, each tested on its own branch but not together:**
- The role permission table (`src/stadium/roles.ts`, `test/roles.test.ts` 9 of 9). Not looked at on screen.
- Detention in the stewards' cabin outside the ground (job `warden`, `test/custody.test.ts` 8 of 8, `custody.json` PASS on its branch).

**Still to do, in order:**
1. `npx tsc --noEmit -p .` (clean after the last merge) and `node build.mjs`; run the fast suites plus `hands`, `roles`,
   `custody`; the slow suites by name pattern (custody, disguises, dog).
2. Replay on the merged build: `tools/qa/batch.sh caught arrested shot fell face ronson bag rampage hudsize menufit custody special`
   and the six stress scenarios. The capture moment (`finale.ts`) and the new cabin custody have never run together:
   look at `caught` and `custody` frames first (the held stills expect him put in the cabin now, not the security office).
3. Run the critic (a Fable helper at medium effort) with the frames, logs and `docs/critics/hands-on.md`; at most two rounds;
   record it in CRITIC_LOG.md.
4. Finish the docs: this file, the roadmap (WP3 to "Awaiting validation"), TECHNICAL_ARCHITECTURE (roles.ts and the cabin
   are not written up yet; hands, finale and the mask are), DECISION_LOG (the helpers' decisions are in their reports,
   summarised below).
5. Ask the owner before deploying; then tell him it is ready for his phone, with a checklist.

**Helpers' decisions to log:** steward not in the tunnel, kit room or security office; police broader than steward and
can flash at a turnstile; Lenny almost everywhere including the pitch; misconduct blows every uniform for four minutes;
stewards within 2.5 m know every face unless the face worn is a steward's; a worn face replaces Grozz's for bans,
descriptions and cameras. Detention: held by a new custody steward (Malcolm) in the cabin, the chief stays in the security
office; the locker is in the cabin; every ending leaves him by the cabin door, outside the ground, with three seconds'
grace; the cabin's hi-vis can only be taken while the steward is out on his call.

**Not checked this session:** Sentry (no CLI in this container); anything on a real iPhone; Footballer mode.

## Where things stand

- **Live:** https://krelworld.github.io/Glory-Quest/ , Build 2026-12-02 01:33 UTC: the WP2 build, deployed
  on the owner's word on 2 Dec. The source map was not uploaded to Sentry (no CLI in that container), so
  stacks from this build in Sentry are unreadable there; read them against `dist/stadium/game.js.map`.
- **Branch:** `claude/determined-lamport-hhdywr` and `claude/sweet-dirac-gpummo` (where WP2 was built) are
  the same commit, pushed (on the owner's word, 2 Dec; the CLAUDE.md note another session had pushed to
  `determined-lamport` meanwhile was merged in).
- **WP1 is closed:** on 2 Dec the owner played the WP1 build on his iPhone for 30 minutes, causing trouble,
  and it did not freeze.
- **WP2 (Option F clean-up) is validated:** the owner played the live build on his iPhone through the
  checklist below and said "All good" (2 Dec). **Next is WP3** (and WP4 alongside).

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

## What was and was not seen

Seen (phone-sized headless Chromium, 3D unless said): the start card and the first twenty seconds (the
critic, shown only those frames, stated both objectives and quoted them); the objectives chip big and small;
the menu in its fullest case and its three sheets; the plant played by its buttons alone with no keg, to the
cut and the served drinks and the menu after; Ricky rung, walked away from, arriving beside Grozz, sold to,
leaving, rung again and giving up; doors walked through and dithered on (3D and 2D). Not seen: any of it on
a real iPhone; the hint lines for Ricky's arrival and departure in a frame (they fade before the next frame;
the event log has them); Footballer mode; the other preparations walked end to end by a scripted player.

## For the owner's phone test

Start a match day. Within the first twenty seconds you should be able to say what the two objectives are.
Open the menu (☰ or tap the objectives): it should fit your screen. Walk up to the HYDRATION machine by the
pub and use it; open the menu again: it should say what you did, to whom, and that it's ready. Ring Ricky
(his number turns up), walk off, and see him find you. Walk in and out of Cash Kings: one dip each way, no
flicker. Talk to a few people: Talk should disappear from someone once they've nothing left to say. Shezleigh
should never ring you. If anything freezes: menu, Diagnostics, Copy report.

## Known bugs and risks

1. From the critic (not fixed): text piles up at the plant's key moments (the button's line, his mutter, the
   lorry board, the punch button, a READY strip, up to five or six pieces); the pick-up card can cover the
   line over the main button; a permanent "PUNCH <name>" button sits over the main one (once "PUNCH RICKY"
   over BUY); the floating label over the plant can be clipped; in the menu's fullest case the third
   preparation's line is cut with "…" (all four are in full in the notebook). WP3 (HUD smaller) is the place.
2. Ricky's "here" hint may come up when he is just off screen; "can't reach you" only fires while Grozz is
   hidden or held (NPC paths ignore staff doors, so he can follow Grozz backstage).
3. The other preparations (referee, twelfth man, drugs, bribes) have not been walked end to end by a scripted
   player since the cards went; their step logic is unchanged.
4. Footballer mode has never been seen on screen. The referee buttons were moved clear of the commentary
   line but not re-photographed.
5. Pitch view is about 164 draw calls (over budget).
6. A scripted player who punches stewards is arrested within a minute, which ends the day: the stress
   scripts start a new day when that happens.
7. Sentry was not checked this session (no CLI sign-in in this container).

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

## How to deploy (after tests pass)

From `stadium/` (in a fresh container run `npm install` first, for the Sentry package): `node build.mjs`, then
(if the Sentry CLI is signed in; skip it otherwise and the stacks in Sentry for that build will be unreadable)
`sentry sourcemap upload dist/stadium --ignore 'vistest/**'`, which also stamps `game.js` with the map's id, then
`DEPLOY_TRAILER=$'Co-Authored-By: <attribution line>\nClaude-Session: <session url>' tools/deploy-repo.sh /home/user/Glory-Quest`
(the clone's folder name varies by session: check `ls /home/user`). It pushes to `main` of Glory-Quest.
Confirm by polling `https://krelworld.github.io/Glory-Quest/packs/index.json` until `"v"` changes.
Commit messages end with the attribution lines the session specifies.

## Tests

Fast, run always: `health`, `core`, `football`, `option_e`, `special`, `pranks`, `scheme_pitch`,
`scheme_bent`, `phone`. About twenty minutes together. **All pass on the WP2 build** (the two old failures in
`special` were plan-card tests, rewritten).
Slow, run before a deploy that touches the sim: `stadium` (73 tests) and `new` (36). WP2 touches the
sim: **both pass in full on the WP2 build (2 Dec): 73 of 73 and 36 of 36** (the visitors' keg test was retired).
Stress, run before a deploy that touches the view: **all six pass in 3D on the WP2 build (2 Dec)**.
`for s in chase alert hide capture soak faults; do node tools/qa/session.cjs tools/qa/scenarios/stress-$s.json --3d; done`
WP2 scenarios: `menufit.json` (the menu in its fullest case, and the first seconds), `special.json` (the
plant, no keg), `ricky.json`, `doorflicker.json`.

## Next actions

1. Check Sentry at the start of each session (`sentry issue list krelmor-bastion/knockout-day --period 7d`);
   anything there comes before new work (stability is priority zero).
2. WP3 waits for the owner's word (he said not yet on 2 Dec).
3. WP3 as written in the roadmap (the critic's leftovers in Known bugs 1 belong there); WP4 may run alongside
   (Blender install, Meshy benchmark), with at most two helpers at once.

## To resume in a fresh session

"Read CLAUDE.md and stadium/docs/PROJECT_HANDOVER.md, then carry on from Next actions."
