# Measured from the owner's footage: Ocarina of Time, the final battle in three versions (26 December 2026)

> **Added 27 December: two of the Ocarina recordings are not what they seem.** `oot 3d.mp4` was played with a
> **fan-made texture pack** (its last screen, at 10:07:15, says "Thanks for using my texture pack!"). Do not use it to
> show or measure how the 3DS version looks: textures, colours, blood, brightness. Camera, layout, dialogue, timing and
> sound are fine. `oot.mp4` is the 1998 game on Nintendo's **Wii U Virtual Console**, which washes the picture out;
> correct it with (value - 23) / 191 x 255, and cut around the console menu at 4:46:00. Details:
> `research_notes/Ocarina of Time three versions series/footage_findings.md`.


First pass. One scene only: the fight with Ganon in the castle ruins, the scene most often named by people who
say the 3DS version is too bright. Playable stretches only, cut scenes left out. The middle of the picture was
measured so that the hearts, buttons and prompts do not count.

## The recordings
| | picture | frames per second in the file | note |
|---|---|---|---|
| N64 | 1280 x 720 | 29.97 | The 4:3 picture is stretched wide, with dark grey bars. **Black is not black in this file:** the darkest parts of the picture sit at about 10 on a 0 to 100 scale and white tops out near 82. |
| 3DS | 854 x 480 | 30 | Top screen only, sharp. Black reaches 0. |
| Switch 2 remake | 854 x 480 | 30 | Black sits at about 6. |

The three were not captured in the same way, so the size of any difference below is uncertain. The direction is
not.

## Result
Brightness of the picture, 0 (black) to 100 (white), sampled five times a second.

| | N64 (1998) | 3DS (2011) | Switch 2 (2026) |
|---|---|---|---|
| seconds measured | 225 | 68 | 210 |
| typical brightness (median) | 15.4 | 20.7 | 20.0 |
| upper third of the picture (sky and the ring of fire) | 15.4 | 33.1 | 18.2 |
| lower two thirds (the ground and the fighters) | 15.4 | 15.1 | 21.1 |
| share of the picture near black | 2% (unreliable: see the note on black) | 46% | 8% |

What this shows:
- **The 3DS fight is brighter than the N64 one as recorded: 20.7 against 15.4.** If the N64 file's raised black
  level is corrected for, the N64 figure falls to about 8, and the gap is larger. So somewhere between a third
  brighter and more than twice as bright. An exact figure needs a like-for-like capture.
- **The difference is almost all in the top of the picture.** On the 3DS the horizon is a lit band of fire and
  sky, about twice as bright as on the N64. The ground is about the same. The N64 arena is a flat murk: its ring of fire
  is a dim orange line, and in this file there is no true black. The 3DS arena has both: nearly half the picture is black and
  the horizon glows. It is a higher-contrast scene more than a uniformly brighter one.
- **"Extremely bright", as one critic put it, is too strong for these numbers. "Brighter, with a lit horizon and
  a boss you can see against it" is what was measured.**
- **The 2026 remake is about as bright overall as the 3DS version (20.0), but distributed differently:** no
  bright band, few deep blacks, an even gloom, and brighter on the ground than either earlier version.

## Still to do
The Bottom of the Well, the Dead Hand room, the Shadow Temple, Gohma's room, the Dark Link room, and the two
control scenes (Kokiri Forest in the morning, Hyrule Field at dusk); whether the well's floor stains are present
in each version; frame-rate checks need recordings at 60 frames a second. Note which N64 release the recording
is from (an inventory screen shows an item labelled "MP2", so it may not be the 1998 cartridge's first version).


## Correction, 27 December
With the emulator's washed-out range removed, the N64 final battle's typical brightness is **about 8.5** (15.4 as recorded).
Switch 2 stays at 20.0. **The 3DS column above is withdrawn** until it is measured on an unmodified recording.
