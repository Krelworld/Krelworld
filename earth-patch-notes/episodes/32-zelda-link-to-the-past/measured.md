# Measured from the owner's footage: A Link to the Past, SNES against GBA (26 December 2026)

Run with `episodes/zelda_measure.py` on the owner's two recordings. First pass: the opening ten minutes only.

## The recordings
| | picture | frames per second in the file | note |
|---|---|---|---|
| SNES | 640 x 480 | 29.97 | Low bit rate. A small blue logo sits in the bottom right corner of every frame; the owner says the recording is theirs and to crop it. |
| GBA | 1080 x 720 (the handheld's 3:2 shape) | 60 | No overlay seen. Brightness setting in the game's file menu not known. |

Because the SNES file holds 30 pictures a second, it cannot show whether the game ran at 60. That test needs a
60 frames per second recording.

## 1. The night is not dark on the handheld
Average picture brightness, 0 (black) to 100 (white); share of the picture that is near black.

| scene | SNES | GBA |
|---|---|---|
| Link's house while Zelda speaks (before the lamp) | 6.8, with 84% of the picture near black | 44.2, with 6% near black |
| Link's house, lamp lit | 34.1 | 51.1 (frame includes a text box; re-measure on a clean frame) |
| Outside in the rain, between lightning flashes | 32 | 46 to 48 |

The first row is the large one. On the SNES the room is navy and close to black. On the GBA the same room is
lilac. That is far beyond anything a capture device does. It fits the fan wiki's statement that the port's colours
were lightened for a screen with no light behind it. Not yet checked: whether this recording used the game's
"Dark" brightness option, which the same source says is closer to the original.

## 2. The lightning lasts much longer
Brightness of the whole picture, sampled at every frame, standing outside in the storm for 28 seconds.

- SNES: each strike is one frame (about a thirtieth of a second), then about half a second later four frames
  (about 0.13 seconds). The picture is brighter than normal for about 4% of the time.
- GBA: each strike holds at full brightness for about half a second and fades over about a tenth; they come in
  pairs about 1.5 seconds apart, every 4.3 seconds. The picture is brighter than normal for about 30% of the time.

The cycle length is about the same in both. On the SNES the storm is a dark screen with flickers. On the GBA it is
a screen that is lit up nearly a third of the time. Nobody in the written sources mentions this.

## 3. The rain's sound: the 2002 preview is not borne out
The preview said music now accompanied the opening rainfall, which had stood alone. Share of time with a held
musical pitch:

| stretch | SNES | GBA |
|---|---|---|
| Zelda speaking, before the lamp | 0.0% | 0.3% |
| House, lamp lit | 56% | 65% |
| Outside in the rain | 49% | 34% to 39% |

In both recordings the rain is alone while Zelda speaks, and music is present from the moment the lamp is lit and
continues outside. No difference between the versions was found at this point. Caution: at a looser setting the
GBA's first stretch reads 17% against 1%, which looks like the text sound, but a person should listen to
4:04 to 4:56 of the GBA recording before the film says so.

## 4. Seen in passing
- The GBA recording plays the "Long ago..." prologue after the file is named, before the house. The SNES recording
  goes from naming the file straight to the house. This matches the fan wiki's claim.

## Still to do
Clean-frame re-measures; Kakariko, the castle, a dark dungeon room and the Dark World; the dash; sword swings and
voice clips per ten minutes; an archer room for the cropped view; the Tower of Hera boss; and all of it again for
A Link Between Worlds (recording is 854 x 480 at 30, both screens in a decorated frame, so crop to the top screen).
