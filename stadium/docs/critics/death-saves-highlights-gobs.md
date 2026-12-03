# Rubric: the end of him, saves, quick start, footage on the news, and the crowd's lip (3 December, late)

Use the findings format and severities in `README.md`. Judge from what a player would see; open the contact
sheets first, then the frames you need at full size. Bundles may use a setup step ("eval"); judge what follows.

The game's creator: "Remove the front page mechanic when you die. I think it's silly and redundant. Replace it with
a short animation of death (should be gory if appropriate) or arrest, similar to GTA, and allowing you to restart from
the checkpoints it already allows. Also add a save feature (can save from the checkpoints) and a quick start button in
opening menu taking you straight to match stream. Is it possible, in the news report after the match, for the show to
play some highlights of the match chaos that you specifically did? … Also can you make certain NPCs get gobby with
Grozz, call him a fat cunt, and to scream etc when you kill them." The game is a darkly comic, adult satire: grotesque
cartoon gore and swearing are intended. Judge whether it lands and reads, not whether it should be there.

1. **The end of him** (`dead-card-3d/`: beaten to death, shot, then nicked; frames from each `eval` to its `*-card`
   frame are the animation, the card is the held end). Is it short, readable and as hard as GTA's "WASTED"/"BUSTED"?
   Can you see what happened to him (beaten, shot, cuffed) before the word lands? Is the gore enough for "beaten to
   death"? Does the word sit clear of the body, and is anything else left on screen that shouldn't be (old buttons,
   speech, hint rings, markers)?
2. **The way back:** are the buttons on the card obvious, is the latest checkpoint the first thing offered, and does
   pressing it put you back into play at once (`023-back-to-arrival`)?
3. **Saving and loading** (`savetest/`: `1-sheet` the checkpoint sheet with "Save on phone", `2-saved` after saving,
   `3-title` the title card after a reload, `4-intro` and `5-playing` after Continue). Is it clear how to save, that
   it worked, and what the save is (where, which match, when)? Does Continue put you where you saved?
4. **Quick start** (`savetest/6-quick-intro`, `7-skipping`, `8-match`; `quick-start-3d/`). From the title, is it
   obvious what Quick start does? Does it arrive at the match quickly, seated, with nothing in the way? Anything
   jarring on the way (a wrong countdown, a phone call, a black screen)?
5. **Footage on the news** (`evening-footage/`: `004-news:f_player_killed` and `005`; `highlights-news-3d/`: a real
   match, the frames named `news-*` at the end, if it got that far: say plainly if it did not). Does the footage read as
   "viewer footage" of something he did, in the right story, and leave when the story moves on? Is it legible at that
   size? Does it sit well with the presenter and the strap?
6. **The crowd's lip** (`gobs-3d/`, `gob-1`..`gob-3`, each with the line in `steps.log` and `events.jsonl` as `gob`).
   Is it clear who said it and that it is said to him? Is it funny, or just noise? Is the text load on screen OK (one
   piece of writing in the world at a time is the house rule; two at most)?
7. **The screams** can't be heard in a silent bundle: say so, and judge only whether the moment of a kill is readable.

Also judge: anything broken or ugly a first-timer would notice in these frames.
