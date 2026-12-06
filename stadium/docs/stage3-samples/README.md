# Stage 3 (WP10c): commentator voice samples

Recorded 5 Dec by `tools/commentary_samples.py`. Three candidate pairs, the same three exchanges each, every
utterance recorded on its own (as the game plays them) and joined with the booth's 0.35 s breath. Library voices,
used by id; none added to the account (its 160 voice slots are full) and none deleted. Default settings: A stability
0.35, style 0.45 (excitable); B stability 0.45, style 0.3. 1,521 characters of text.

Nobody has listened to these. Each take was read back by speech-to-text (all eighteen word-perfect) and its pitch
measured; that is all that has been checked.

| Pair | A, the lead (Gavin Plinth) | B, the co-commentator (Ken Sheepshanks) |
|---|---|---|
| `pair1_*` | "Terry - British male radio host" `AKvWoJqSJof60xDVs07I` | "Gerald - Exciting Older Character" `fGIZlgPQ75MMlvQ6WxgY` |
| `pair2_*` (recommended) | "Mark Munroe - British Radio Presenter" `nrD2uNU2IUYtedZegcGx` | "Grandfather Joe - Gentle, warm & wise" `0lp4RIz96WD1RUtvEu3Q` |
| `pair3_*` | "Nathaniel - Live Football Commentator" `9rR45HW0vcBmpCbkc4m9` | "Peter Alec" `ItluBpGWT7OvTHpsgTJY` |

The exchanges (word for word in `assets/audio/commentary.json`, the live bank since 6 Dec):

- `*_goal` (goal_eng): "England score! Oh, that is delicious! That is a goal you could serve with a jus!" / "Their first lead
  in a knockout tie since a wet Tuesday in Turin, Gavin. I've got it on a card." (The longest goal exchange in the
  bank, about 12 s: the others are much shorter.)
- `*_behead` (stabbed_behead): "He's taken his head off! The whole head! Ken, tell me you saw that!" / "First head off at
  a World Cup since... no. No, I've nothing. I've looked under heads."
- `*_comeout` (comeout, after the kiss, over the stand booing): "And they've kissed. In the centre circle. And listen to
  that. The whole ground is booing!" / "Loudest they've been all day, Gavin. Same lot sang all the way through the
  minute's silence."

Median pitch per take (autocorrelation, Hz), A then B:

| | goal | behead | comeout |
|---|---|---|---|
| pair1 | 135 / 178 | 242 / 151 | 140 / 169 |
| pair2 | 172 / 120 | 188 / 135 | 180 / 142 |
| pair3 | 242 / 152 | 172 / 163 | 168 / 147 |

Pair 2 is the only pair where the lead sits clearly above the co-commentator in every take (four to six semitones);
pair 1's lead swings an octave between takes and crosses below his partner; pair 3's two sit close together, and the
lead's pitch is flat (five to six semitones of range against ten to twelve for the others). The owner's ear decides.

`takes/` (the single utterances) is made by the script and not kept.
