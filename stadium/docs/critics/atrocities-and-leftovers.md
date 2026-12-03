# Rubric: atrocities on the pitch, and the start-of-match leftovers (3 December, night)

Use the findings format and severities in `README.md`. Judge from what a player would see; open the contact
sheets first, then the frames you need at full size. Bundles may use a setup step ("eval"); judge what follows.

The game's creator: "add the head stomping/crushing mechanic to potentially play when players are on coke, and
sometimes they'll continue stabbing/mutilating players when they're dead as the commentators are like oh no he's
cutting off his face! And then there's like sometimes a pause in play for VAR review and it can come back like saying
VAR can't find a specific rule against this so play continues". The game is a darkly comic, adult satire: grotesque
cartoon gore is intended. Judge whether it lands and reads, not whether it should be there.

1. **The head stamp:** can you see a man go back to someone on the floor and stamp on his head, and the head go? Is it
   clear who did it to whom? (`atrocity-watch/`, frames `stamp-*`; commentary in events.jsonl as `commentary`.)
2. **Carrying on at the body:** after the stabbing, does the knifeman stay over the dead man and keep at him, in view,
   long enough to see? Does the commentary say what he is doing ("cutting his face off") while he is doing it, not
   after? (`atrocity-watch/`, frames `stab*`, `cut-*`.)
3. **VAR:** if play stops for VAR, is it clear what it is looking at, and does it end saying there is no law against it
   and play going on? Is the pause too long, or empty? (`atrocity-watch/`, frames `var*`. It is a chance, not every
   time: say plainly if no review happened in these frames.)
4. **The stabbing itself** (left over from the last round: "reads as a man crouched over a body"): a blade, a thrust,
   who did it to whom? (`atrocity-watch/`, `stab0`..`stab4`, about 0.7, 1.4, 2.4, 3.2 and 3.8 s after it; `rage-watch/`.)
5. **The words match the picture:** any commentary line that is wrong for what is on screen (a line that assumes it
   has happened before when it hasn't, "he is moving" over a dead man, a line about the body after a red card)?
6. **The start of a match** (`boot-slow/`: the processor slowed six times, a frame about every second; `boot/`: full
   speed, a frame every quarter second from just before Start): is there ever a screen with the score bar's
   placeholders on an empty background? After Start, do the picture, then the writing, then the buttons arrive at a
   pace that feels like a beginning?
7. **One piece of writing at a time** straight after a cut-away (`pipe-coke/`, `pipe-home/`, the frames after the
   last `seq-` frame).

Also judge: anything broken or ugly a first-timer would notice in these frames.
