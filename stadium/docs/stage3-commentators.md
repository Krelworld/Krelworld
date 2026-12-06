# Stage 3 (WP10c): the commentators recast

Owner, 5 Dec: the commentators as a Partridge-and-Motson pair, conversational, incredulous, excited; research,
rewrite, new library voices, re-record. Two voices you could tell apart blind. This note is the research, the two
characters, the casting, and the state of the rewrite. Since 6 Dec the new bank is the live one
(`assets/audio/commentary.json`), recorded in the owner's choice, pair 1 of the samples (see the end).

## What makes each style work

**The Partridge mould** (the vain, incredulous lead):

1. **Status anxiety leaking into the job.** Every moment is partly about him: his radio show, his book, his agent, his
   availability for corporate events. "What a moment for me personally!"
2. **Over-elaborate, slightly wrong imagery delivered with pride.** Food, cars, retail, minor celebrity: "a goal you
   could serve with a jus". The simile is worse than the event and he is pleased with it.
3. **Incredulous repetition and escalation.** "Did you see that? Ken, did you SEE that?" He narrates his own disbelief
   and demands a witness.
4. **Tone-deaf pivots.** Horror becomes television; he is thrilled by an atrocity as content, then remembers himself
   ("I'm sorry, but that's what it is!"). He never laughs and never winks: he means all of it.

**The Motson mould** (the veteran statto in the sheepskin coat):

1. **The statistic as a comfort blanket.** Precise, trivial, pre-researched ("I've got it in my notes"), produced at
   exactly the wrong moment. As the afternoon breaks down, the notes stop covering it: "I've looked under heads."
2. **Boyish excitement.** Warm, breathless, easily moved: he stands up for a goal, cries into the coat, kisses the
   penalty page.
3. **Nostalgia and the personal aside.** A wet Tuesday in Turin, Hereford in the mud, Brenda, the flask, a cousin's
   own goal remembered at a wedding. Everything reminds him of something smaller.
4. **Fussiness about procedure and the proper word.** "Skewed! That's a proper football word." He clings to the laws
   and the right term long after both have stopped meaning anything.

**What the pairing adds:** the lead talks over the veteran and asks him things he then ignores; the veteran is fond
of him and oblivious. They call each other by first name (Ken in about one of the lead's lines in fifteen, Gavin in about a
sixth of the replies), which is what makes it a conversation rather than two announcers.

## The two characters (named for the game; neither is ever called Partridge or Motson)

- **A: Gavin Plinth**, the lead. Early fifties, came up through breakfast radio (Radio Fenland), has a book out
  (*Plinth on Football*, available at most garages), wants the network job. Vain, excitable, incredulous; describes
  what happened first, always, then makes it about himself.
- **B: Ken Sheepshanks**, the co-commentator. Late sixties, forty years of notes, a sheepskin coat in any weather, a
  flask of Bovril with something in it Brenda doesn't know about. Warm and statistical at tier 0; at tier 1 the notes
  start failing him; at tier 2 (the afternoon gone strange) he is lost: lying on the coat, starting a page that just
  says why, applying his records to beheadings.

The booth's three tiers (`booth.ts`) carry Ken's decline; Gavin stays on the air throughout. The lead's lines say what
happened before anything else, so the owner's 5 Dec note (the lead descriptive) still holds.

## Voice casting

All library voices used by id; the account's voice slots are full (160 of 160), and the API takes an unadded
library voice for speech without adding it, so nothing needs adding or deleting. Samples, ids and pitch figures:
`docs/stage3-samples/README.md`.

| Pair | Gavin (A) | Ken (B) |
|---|---|---|
| 1 | Terry - British male radio host | Gerald - Exciting Older Character |
| 2 | Mark Munroe - British Radio Presenter | Grandfather Joe - Gentle, warm & wise |
| 3 | Nathaniel - Live Football Commentator | Peter Alec |

**Recommendation: pair 2.** A local-radio presenter's voice is exactly where Gavin comes from, and a warm older RP
voice is Ken; the lead sat four to six semitones above the co-commentator in every take, the only pair that held
apart consistently, which is the "tell them apart blind" test in numbers. Risk: Grandfather Joe is gentle, so Ken's
goal excitement may be under-sold; if the owner finds him too soft, Gerald (pair 1's B, raspy and loud) against Mark
Munroe is the next thing to try, though their pitches overlap more. Not heard by anyone yet: decided by measurement,
description and speech-to-text read-back only.

## The rewritten bank

`assets/audio/commentary.json` (written as `commentary.next.json`): all 313 keys of the live bank, 1,130 exchanges (live 1,307), 2,184 utterances.
Checked: valid JSON; the same key set as the live bank; every string `A: ... | B: ...` or `A: ...` (optionally with
`[n]`); no utterance written twice; none over 100 characters; no digits, brackets or double quotes; never
"Portugal" (or Brazil, Argentina, a round's name); no player named outside a key written for him (`og_spite` keeps
the England keeper, as the live bank does); the score-tagged keys start with A. `test/booth.test.ts` (all seven),
`streak.test.ts` and `wipeout.test.ts` pass with it swapped in (wipeout's "a dead man is never sent on as a
substitute" fails the same on the live bank). Lines that mention a living referee are kept out of keys that fire
once he is dead (`anarchy` and the like), and Ken's notes are "notes", not "cards", so the booth's dead-referee filter
leaves them in.

Lengths were brought back to the live bank's: the frequent and high-rank keys (goals, cards, starts and ends, saves,
knives) have shorter exchanges and more lines the lead says alone.

**Recording it** (new voices for both men, so everything, plus the score and shoot-out tags in the lead's voice):
106,170 characters of lines and 2,449 of tags, **108,619** in all at full rate. The account on 5 Dec, 23:50 UTC:
1,065,827 of 1,281,011 used, **215,184 left**, resetting 13 Dec 2026, 15:02 UTC. It fits, with about 106,000 to spare.

**Put live, 6 Dec.** The owner chose pair 1 (Terry as Gavin, Gerald as Ken). The story keys: every one the live bank
had was in the new bank too, so the new versions were taken whole (nothing kept from the live bank). The new bank
replaced the live one; `tools/commentary.py` now has pair 1's ids and the samples' settings, reads every take back
by speech-to-text (up to three takes, the closest kept) and keeps `assets/audio/commentary.rec.json`. 2,267
recordings, about 109,000 characters sent, eleven takes made again; one never read back exactly ("Well. Erm. Ken?"
heard as "Well, um, Ken": kept). 2,094 old recordings pruned, `commentary.dur.json` rebuilt. The account: 1,121,253
of 1,281,011 used, 159,758 left. The balls golden ("an untouched match is the same match") hashes only the match's
state, which never sees the bank: it was not re-made (it fails as it did before). Still to do: the owner's ear on the
whole bank, a phone session and the critic.
