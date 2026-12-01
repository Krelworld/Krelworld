# Project handover

**Updated 1 Dec 2026, end of work package 0.** Update this file at the end of every package.

## Where things stand

- **Live:** https://krelworld.github.io/Glory-Quest/ , Build 2026-11-28 02:07 UTC.
- **Branch:** `claude/determined-lamport-hhdywr`, clean and pushed. Local-only helper branches `wip-*`
  are fully merged and can be ignored.
- **Phase:** between phases. The owner has approved the consolidated plan (DEVELOPMENT_ROADMAP.md).
  WP0 (these documents) is done. **Next is WP1, the freezes.**

## What the owner decided on 1 Dec

Blender install approved. Meshy benchmark spend approved (about 250 credits); he will upgrade the Meshy
tier when asked. ElevenLabs credits topped up. Sentry wanted. Dog is **Robson**; mascot is **Lenny**.
Jungle is the semi-final, Future the final. Strip the keg puzzle. Keep brain-eating and zombies. Pay close
attention to his briefs (GAME_DESIGN_BIBLE.md is the digest; originals in `docs/briefs/`).

## Known bugs and risks

1. **Freezes on the owner's iPhone during trouble** (alerts, pursuit, hiding; screenshot of 1 Dec: dog set
   on a steward by the kitchen, "major incident", hide countdown). NOT fixed. Findings so far:
   - The sim does not hang: the same situation run headless never exceeded 8 ms a step.
   - Several view paths set game speed to 0 and rely on something on screen to restore it: pausing sheets,
     phone calls (`incomingCall` pauses, then awaits an audio clip), minigames, the drain.
   - Reproduced once: the plan cards opening by themselves (`planDue`) and pausing play.
   - Prime suspect, unproven: a pause whose screen element never appears or whose audio promise never
     resolves on iOS. Reproduce with `tools/qa/scenarios/freeze.json`; it prints tick, speed, sheet and
     pause state every three seconds.
2. Plan cards beyond the opening have not been walked end to end by a scripted player.
3. Footballer mode has never been seen on screen. The referee buttons were moved clear of the commentary
   line but not re-photographed.
4. Nothing since the 3D rebuild has been confirmed on a real iPhone except by the owner's reports.
5. Pitch view is about 164 draw calls (over budget).
6. The dog is "Ronson" in code, art and recordings; the owner says Robson. Renaming means re-recording
   voiced lines (WP2).
7. The opening mission makes "roll the keg" its second step and there is a keg plan card; both contradict
   "strip the keg puzzle" (WP2).

## Tools

See TOOL_INTEGRATIONS.md. In short: Meshy, PixelLab and ElevenLabs work through the proxy with dummy keys.
The Sentry CLI is installed but **not signed in** (the owner's one-time code had expired); ask him for a
fresh one and run it within five minutes. Blender is approved but not installed.

## How to deploy (after tests pass)

From `stadium/`: `node build.mjs`, then
`DEPLOY_TRAILER=$'Co-Authored-By: <attribution line>\nClaude-Session: <session url>' tools/deploy-repo.sh /home/user/glory-quest`
Confirm by polling `https://krelworld.github.io/Glory-Quest/packs/index.json` until `"v"` changes.
Commit messages end with the attribution lines the session specifies.

## Tests

Fast, run always: `core`, `football`, `option_e`, `special`, `pranks`, `scheme_pitch`, `scheme_bent`.
Slow, run before a deploy that touches the sim: `stadium` (73 tests) and `new` (54). Last full pass:
28 Nov on the merged build, apart from one detention test since adjusted and passing alone.

## Next actions

1. Get the Sentry sign-in done (fresh code from the owner).
2. WP1 as written in the roadmap. Start from bug 1's findings; do not re-investigate the sim.
3. WP4 may run alongside (Blender install, Meshy benchmark), with at most two helpers at once.

## To resume in a fresh session

"Read CLAUDE.md and stadium/docs/PROJECT_HANDOVER.md, then start work package 1."
