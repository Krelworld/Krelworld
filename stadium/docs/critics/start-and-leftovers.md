# Rubric: the start of a match, and the last round's leftovers (3 December, evening)

Use the findings format and severities in `README.md`. Judge from what a player would see; open the contact
sheets first, then the frames you need at full size. Bundles may use a setup step ("eval"); judge what follows.

The game's creator, sending a phone screenshot of a black screen with only the score bar ("ENG 0-0 OPP 0:00"),
"Outside the ground", "£150" and a few buttons on it: "when you start a match you get this screenshot randomly.
And I don't like how abruptly everything starts I dunno."

1. **No black screen:** between the opening film and the ground, is there ever a screen like his (the HUD's
   placeholders on an empty background)? `boot-before/` is the old build with the processor slowed to a phone's
   pace; `boot-after-slow/` and `boot-after/` are the new build. Say what is on screen at each moment.
2. **Not abrupt:** after the player presses Start, does the picture, then the writing, then the buttons arrive in
   an order and at a pace that feels like a beginning, rather than everything at once? Too slow is as bad as too
   fast. `boot-after/` is a frame every fraction of a second from the press (the log gives the times).
3. **The stabbing, seen from the seat:** can you see a blade and a thrust, and who did it to whom? (`rage-watch/`,
   frames named `stab*`.)
4. **One piece of writing at a time** straight after a cut-away (`pipe-coke/`, `pipe-home/`, the frames after
   the last `seq-` frame).
5. **The broadcast picture matches the words:** is the tunnel, or anything else, on screen while the commentary
   talks about something else, a penalty or a shot? (`rage-watch/`, `watch-4x/`: commentary lines are in
   events.jsonl as `commentary`.)
6. **The visitors' cut-away:** are the cups being poured, the toast and the man knocked down all in clear view?
   (`pipe-coke/`, the `seq-` frames.)

Also judge: anything broken or ugly a first-timer would notice in these frames.
