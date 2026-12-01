# Project handover

**Updated 2 Dec 2026, end of work package 1 (awaiting the owner's phone).** Update this file at the end of every package.

## Where things stand

- **Live:** https://krelworld.github.io/Glory-Quest/ , Build 2026-11-28 02:07 UTC. **The WP1 build is not
  deployed yet**: the session that built it was not cleared to push to the site. Deploy it (below) before
  the owner's phone test; nothing else is needed.
- **Branch:** WP1 was built and pushed on `claude/work-package-1-setup-3c8jc6` (the branch that session was
  given), which is `claude/determined-lamport-hhdywr` plus the WP1 commits. Fast-forward
  `claude/determined-lamport-hhdywr` to it before any other work (`git merge --ff-only`); until then that
  branch's copy of this file is the old one.
- **Phase:** WP1 is implemented and passes its stress scripts; it is **awaiting validation on the owner's
  iPhone** (30 minutes of trouble with no freeze). WP2 does not start until he has done that.

## What the owner decided on 1 Dec

Blender install approved. Meshy benchmark spend approved (about 250 credits); he will upgrade the Meshy
tier when asked. ElevenLabs credits topped up. Sentry wanted. Dog is **Ronson** (as in the game; the briefs' "Bronson" is wrong); mascot is **Lenny**.
Jungle is the semi-final, Future the final. Strip the keg puzzle. Keep brain-eating and zombies. Pay close
attention to his briefs (GAME_DESIGN_BIBLE.md is the digest; originals in `docs/briefs/`).

## WP1: what was found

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
- **Sentry** is in the build and sends reports once a DSN is built in. There is none yet (see Tools).
- The ghost is handed to the 3D layer at birth, and `shield3D` takes a last look before the 2D canvas draws.
- Calls: buttons live before any sound; nobody rings, and the plans do not open themselves, while he is in
  trouble; a call that stops moving for 15 s is ended. Sound is never waited on (1.5 s for a line, 8 s for a
  decode). The drain and the mini-games cannot strand a pause.
- Stress scripts `tools/qa/scenarios/stress-{chase,alert,hide,capture,soak,faults}.json` (written by
  `tools/qa/make-stress.py`), judged by `session.cjs` (PASS or FAIL). All six pass in 3D on the new build.
  `test/health.test.ts`: 12 tests of the watch.
- The fix was read by a separate reviewer (a helper): no freeze-class defect; four smaller findings fixed.

## What was and was not seen

Seen: every stress scenario played in a phone-sized emulated browser in 3D, frames read (the hide countdown
running where it used to freeze, a call ringing off by itself with sound stalled, the Diagnostics panel, the
menu entry). Not seen: anything on a real iPhone. Headless 3D runs at 7 to 25 frames a second on software
graphics. The audio stall was imitated (decoding made never to answer), not observed on a device.

## For the owner's phone test

Play for 30 minutes and cause trouble: set Ronson on stewards, get chased, hide through the countdown, get
caught. If it stops or stutters to a halt: wait three seconds (the watch may free it and say "Jammed. Freed."),
then menu, Diagnostics, Copy report, and paste it to the next session. A report copied after a reload still
has what happened before it.

## Known bugs and risks

1. WP1 is not validated on the real phone (above). The fix for cause 1 is certain for that ghost; other
   objects made the same way would now be caught and reported as `gfx` rather than freeze.
2. **`test/special.test.ts` fails 2 of 9 on the code as it was before WP1** (tests 1 and 7: "Home Advantage
   is on the table once the first plan's done"). Not caused by WP1 (no sim file changed). It is mission and
   plan-card logic, which WP2 rewrites; fix or retire those tests there.
3. Plan cards beyond the opening have not been walked end to end by a scripted player.
4. Footballer mode has never been seen on screen. The referee buttons were moved clear of the commentary
   line but not re-photographed.
5. Pitch view is about 164 draw calls (over budget).
6. The opening mission makes "roll the keg" its second step and there is a keg plan card; both contradict
   "strip the keg puzzle" (WP2).
7. The Diagnostics button is a long way down the menu (the menu is three screens; WP2 shortens it).
8. A scripted player who punches stewards is arrested within a minute, which ends the day: the stress
   scripts start a new day when that happens.

## Tools

See TOOL_INTEGRATIONS.md. In short: Meshy, PixelLab and ElevenLabs work through the proxy with dummy keys.
**Sentry has no DSN**, so reports stay on the phone. Fastest route: the owner makes a Browser JavaScript
project at sentry.io and pastes its DSN (a public address, not a secret); put it in `stadium/sentry.dsn`,
rebuild, deploy. The Sentry CLI is not installed in a fresh container and is not needed for that.
Blender is approved but not installed.

## How to deploy (after tests pass)

From `stadium/`: `node build.mjs`, then
`DEPLOY_TRAILER=$'Co-Authored-By: <attribution line>\nClaude-Session: <session url>' tools/deploy-repo.sh /home/user/Glory-Quest`
(the clone's folder name varies by session: check `ls /home/user`). It pushes to `main` of Glory-Quest.
Confirm by polling `https://krelworld.github.io/Glory-Quest/packs/index.json` until `"v"` changes.
Commit messages end with the attribution lines the session specifies.

## Tests

Fast, run always: `health`, `core`, `football`, `option_e`, `special` (2 known failures, above), `pranks`,
`scheme_pitch`, `scheme_bent`. Together they take about twenty minutes here; `health` takes a second.
Slow, run before a deploy that touches the sim: `stadium` (73 tests) and `new` (54). Last full pass:
28 Nov on the merged build. WP1 changed no sim file, so they were not rerun.
Stress, run before a deploy that touches the view:
`for s in chase alert hide capture soak faults; do node tools/qa/session.cjs tools/qa/scenarios/stress-$s.json --3d; done`

## Next actions

1. Fast-forward `claude/determined-lamport-hhdywr` to the WP1 branch, deploy, and ask the owner for his
   30 minutes on the phone. Ask him for a Sentry DSN at the same time.
2. If he reports a freeze: read his Diagnostics report first. If he reports none: mark WP1 Validated.
3. Then WP2 as written in the roadmap. WP4 may run alongside (Blender install, Meshy benchmark), with at
   most two helpers at once.

## To resume in a fresh session

"Read CLAUDE.md and stadium/docs/PROJECT_HANDOVER.md, then carry on from Next actions."
