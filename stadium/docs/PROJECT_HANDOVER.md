# Project handover

**Updated 2 Dec 2026, end of work package 4 (awaiting the owner: his phone test of WP1, and the art decision
from WP4).** Update this file at the end of every package.

## Where things stand

- **Live:** https://krelworld.github.io/Glory-Quest/ , Build 2026-12-02 00:05 UTC: the WP1 build, deployed
  on the owner's word on 2 Dec. It has no Sentry DSN in it (see Tools). **WP4 is not deployed** (see below).
- **Branch:** WP4 was built on `claude/work-package-4-harc5v` (the branch that session was given), starting
  from `claude/determined-lamport-hhdywr` at 2629ab5. It is pushed; `claude/determined-lamport-hhdywr` has
  not been moved. Fast-forward it to the WP4 branch when the owner agrees (nothing else has touched it).
- **Phase:** WP1 is implemented and **awaiting validation on the owner's iPhone**. WP4 (the asset
  benchmark) is done and **awaiting the owner's art decision**: read `docs/WP4_ASSET_BENCHMARK.md`. WP2 does
  not start until the phone test is done.

## WP4: the asset benchmark, in brief

Meshy made five assets from the game's own art (Grozz, an England footballer, the police horse, a cutaway
pub, a ball-machine section), 164 credits of the approved 250; Blender (installed per session, see Tools)
rendered the three characters to the game's sheets; the two buildings went into the 3D world as live meshes.
`?bench=meshy22` (or `meshy`, the 38-degree first pass) shows them in the game; normal play is unchanged and
does not download them. Played three ways in phone-sized sessions and judged by an independent Fable critic
with one revision round. Verdicts: **horse adopt; footballer and machine adopt with changes; Grozz adopt with
changes (no face at 88 px, needs a head pass); pub reject (buildings stay in code)**. Render sprites at 22
degrees, not 38. Five decisions for the owner are at the end of the benchmark page. Tools: `tools/bench/`.
Found on the way: a riderless police horse is drawn with the officer still on it (bug 9 below).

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
9. **A riderless police horse is drawn with the officer on it.** `horsefree` has only `idle` and `rot`, and
   `SpriteBank.has` wants `rot` and `walk`, so the horse falls back to the mounted `horse` sheet while the
   unseated officer lies on the floor. Fix: a `horsefree-walk` sheet (the WP4 Meshy horse would do), or let
   `has` accept `idle`. Seen in `qa-out/bench-0` (WP4).
10. Kits and disguises are recolours of the PixelLab sheets by body region; sheets rendered from 3D models
   do not take them. Anything adopted from WP4 needs its outfits rendered (or the recolour rules redone).

## Tools

See TOOL_INTEGRATIONS.md. In short: Meshy, PixelLab and ElevenLabs work through the proxy with dummy keys.
**Sentry has no DSN**, so reports stay on the phone. Fastest route: the owner makes a Browser JavaScript
project at sentry.io and pastes its DSN (a public address, not a secret); put it in `stadium/sentry.dsn`,
rebuild, deploy. The Sentry CLI is not installed in a fresh container and is not needed for that.
Blender is approved; it is installed per session (two commands, in TOOL_INTEGRATIONS.md), not kept by a fresh
container. Meshy's balance rose to about 5,300 credits on 2 Dec (apparently the tier upgrade); only the
approved benchmark was spent (ledger: `tools/bench/ledger.jsonl`).

## How to deploy (after tests pass)

From `stadium/` (in a fresh container run `npm install` first, for the Sentry package): `node build.mjs`, then
`DEPLOY_TRAILER=$'Co-Authored-By: <attribution line>\nClaude-Session: <session url>' tools/deploy-repo.sh /home/user/Glory-Quest`
(the clone's folder name varies by session: check `ls /home/user`). It pushes to `main` of Glory-Quest.
Confirm by polling `https://krelworld.github.io/Glory-Quest/packs/index.json` until `"v"` changes.
Commit messages end with the attribution lines the session specifies.

## Tests

Fast, run always: `health`, `core`, `football`, `option_e`, `special` (2 known failures, above), `pranks`,
`scheme_pitch`, `scheme_bent`. Together they take about twenty minutes here; `health` takes a second.
WP4 changed no sim file. Run for it: type check, `health` (12 pass), `core` (9 pass), and the
`stress-hide` and `stress-chase` scripts in 3D (both PASS), plus the benchmark sessions (no page errors).
Slow, run before a deploy that touches the sim: `stadium` (73 tests) and `new` (54). Last full pass:
28 Nov on the merged build. WP1 changed no sim file, so they were not rerun.
Stress, run before a deploy that touches the view:
`for s in chase alert hide capture soak faults; do node tools/qa/session.cjs tools/qa/scenarios/stress-$s.json --3d; done`

## Next actions

1. The owner's 30 minutes on the phone (build 2026-12-02 00:05 UTC or later). Finish Sentry (see Tools).
2. If he reports a freeze: read his Diagnostics report first. If he reports none: mark WP1 Validated.
3. WP4 outcome after the strict frame-by-frame re-check (see that section of `docs/WP4_ASSET_BENCHMARK.md`):
   no generated character sprite is adoptable; keep the hand-made PixelLab cast. Keep Meshy plus Blender for
   machinery and props as live meshes (WP5). For new character motions (WP3), try PixelLab's own animation
   tools on the existing sprites first, and judge every frame at 4x. The owner has said spend is not a
   constraint; still record it (`tools/bench/ledger.jsonl`, PixelLab balance).
3b. **Meshy props and machinery (2 Dec).** 19 props passed the critic and are in the world behind
   `?props=meshy`: 8 street (phone box, wheelie bin, bus shelter, crates, grit bin, lamp post, skip, smoker bin)
   and 11 room pieces (camo rack, clothes rail, guitar rack, ice bath, kit bench, massage table, pool table,
   reception, sofa, tactics board, urinal). Rule learnt: shape-led objects win; detail-led ones (screens,
   glass cases, lettering, shelf contents) stay pictures. The preparation centre's machinery (12 machines,
   gears turning) is made and outlined, behind `?machines=1` in the west alley, ready for WP5; each needs one
   loud identifying feature (lit lamps and monitors) when built in; the special footballs should be sprites.
   Owner to decide whether the props go on by default (not on the live site). If yes: stress scripts with
   them on, split merged meshes by district, check pitch-view draw calls. Scenarios: `props.json`,
   `rooms.json`, `machines.json`. Write-up: `docs/WP4_ASSET_BENCHMARK.md`. Meshy originals are not in git
   (`assets/bench/*/raw/` ignored; regenerate from `refs/`).
3c. **Props on by default (owner, 2 Dec):** the 19 that passed load from the misc pack, one mesh per 32 m square
   per kind; `?props=0` turns them off. All six stress scripts pass in 3D with them on. Not deployed yet.
3d. **Explosions and gore from PixelLab effects** (see the asset guide, "Effects"): head burst, kill splat and
   the burger-van explosion are wired; the body burst waits for the exploding football (WP5). Stress
   `faults` and `capture` pass with them in.
4. The owner reads `docs/WP4_ASSET_BENCHMARK.md` and decides the remaining questions at its end. If he wants to
   see it on his phone, deploy the current branch (normal play unchanged) and send him the address with
   `?bench=meshy22`.
5. Then WP2 as written in the roadmap. If the art decision is yes: the horse first (it also fixes bug 9),
   then footballers (both teams and officials together), then a Grozz head-pass trial.

## To resume in a fresh session

"Read CLAUDE.md and stadium/docs/PROJECT_HANDOVER.md, then carry on from Next actions."
