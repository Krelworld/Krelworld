# Critic log

One entry per significant evaluation. Newest first. Keep entries short: what was looked at, how, what was
wrong, what changed, what's left, pass or fail. Rubrics are in `docs/critics/`.

| Date | Feature | How it was looked at | Found | Changed | Left over | Result |
|---|---|---|---|---|---|---|
| 1 Dec | Freeze during trouble | Headless sim timing (3 seeds, 90 s each); scripted 3D phone session `freeze.json` probing tick, speed, pause state | Sim fine (8 ms worst step). Game sat at speed 0 behind an auto-opened plans sheet. Other pause paths can strand the game | Nothing yet (investigation only) | Cause on the owner's phone unproven | Open (WP1) |
| 28 Nov | Referee mode | Scripted 3D phone session `refmode.json`, one frame read | Buttons overlapped the commentary line | Bar moved up | Not re-photographed; click not exercised (he was arrested first) | Awaiting validation |
| 28 Nov | Football states | Whole matches with and without a state, one seed | Wired: 34 fouls v 8; sleepy or lost: England 27 to 28 shots v 6; sick: four players left | None needed | One seed only; no dedicated test | Provisional pass |
| 28 Nov | Opening mission (hydration plant) | Scripted 3D phone session `special.json`, four frames read; nine unit tests | First frame had a banner, two bubbles and a board at once | Keg line, mutter and board held back during the banner | Uses the keg roll (now to be removed) | Pass, then superseded |
| 28 Nov | Sound | `noise.json` session and `tools/qa/sounds.py` | 216 sounds in 12.5 minutes: dog 78, horns 25, jingle 22 | Jingle removed; dog, horns, stings spaced; no-repeat speech | Before-figure counted dropped requests too | Pass (owner to confirm by ear) |
| 28 Nov | Punch button and capture speed | `attack.json` 3D session, event log | One punch led to custody in 1.9 s | Four-second grab rule | Scripted player stood still | Pass |

Not yet done by anyone: five first-time human players (Option E's gate); any critic by a model other than
the builder.
