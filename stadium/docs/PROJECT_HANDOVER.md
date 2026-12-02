# Project handover

**Updated 2 Dec 2026: WP2 validated on the owner's phone; WP4 (art benchmark, then 3D props and effects) deployed on top of it.** Update this file at the end of every package.

## Where things stand

- **Live:** https://krelworld.github.io/Glory-Quest/ , packs version 5201fc32b7 (2 Dec, afternoon): the WP2
  build plus WP4's 19 3D props and the PixelLab explosion and gore effects, deployed on the owner's word.
  Before that: Build 2026-12-02 01:33 UTC, the WP2 build, deployed on the owner's word on 2 Dec. The source map was not uploaded to Sentry (no CLI in that container), so
  stacks from this build in Sentry are unreadable there; read them against `dist/stadium/game.js.map`.
- **Branch:** `claude/determined-lamport-hhdywr` and `claude/sweet-dirac-gpummo` (where WP2 was built) are
  the same commit, pushed (on the owner's word, 2 Dec; the CLAUDE.md note another session had pushed to
  `determined-lamport` meanwhile was merged in).
- **WP1 is closed:** on 2 Dec the owner played the WP1 build on his iPhone for 30 minutes, causing trouble,
  and it did not freeze.
- **WP2 (Option F clean-up) is validated:** the owner played the live build on his iPhone through the
  checklist below and said "All good" (2 Dec). **Next is WP3** (and WP4 alongside).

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

**Deployed with WP4 (owner's word, 2 Dec):** the live WP2 build plus the 19 3D props (on by default, `?props=0`
turns them off) and the PixelLab explosion and gore effects. Built from `claude/work-package-4-harc5v` after
merging the exact source of the live WP2 build (059b90a6). WP3, WP5 and WP6 (on `determined-lamport`, not yet
cleared by the owner for the live site) are not in it.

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

WP4 (this session):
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


1. Check Sentry at the start of each session (`sentry issue list krelmor-bastion/knockout-day --period 7d`);
   anything there comes before new work (stability is priority zero).
2. WP3 waits for the owner's word (he said not yet on 2 Dec).
3. WP3 as written in the roadmap (the critic's leftovers in Known bugs 1 belong there); WP4 may run alongside
   (Blender install, Meshy benchmark), with at most two helpers at once.

## To resume in a fresh session

"Read CLAUDE.md and stadium/docs/PROJECT_HANDOVER.md, then carry on from Next actions."
