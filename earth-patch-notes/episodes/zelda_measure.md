# Measuring the versions ourselves

The films should not depend on anyone's say-so for what a version looks, sounds or plays like. Developers,
critics, essayists and fans tell us what to look at. The owner's own footage tells us whether it is so.
`zelda_measure.py` does the measuring. It was tested on made-up clips with known answers (a 20, 30 and 60 pictures
per second pattern stored in a 60 frames per second file read as 19.8, 29.9 and 60.0; noise alone read as noise,
noise with a quiet melody under it read as pitched).

## 1. Look and mood (both films)
Fill in `scenes.csv` in the episode folder: for each scene and version, the video file, the time in seconds, and a
crop if the recording shows two screens or a border. Then:

    python3 episodes/zelda_measure.py look episodes/33-zelda-ocarina-of-time/scenes.csv episodes/33-zelda-ocarina-of-time/look

It writes a table and a sheet of the frames with their numbers. Rules for choosing the moments:
- The same place, the same camera position as nearly as the game allows, the same in-game time of day.
- No menu, text box or map on screen. No lock-on bars.
- For rooms that flash (the final battle), measure both the dark moments and a flash, as separate rows.
- Take three moments per scene if you can and add them as extra rows; one frame can mislead.

What would count as "brighter": average brightness (luma) clearly higher and the share of near-black picture
(dark) clearly lower, in every sampled moment of that scene. What would count as "less misty": a lower black floor
with higher contrast in the same view. A difference of a point or two is nothing; say so.

State with every result how each file was recorded (original console and capture device, emulator, handheld
screen capture, HDR on or off). The numbers describe recordings. A filter or an emulator setting can move them as
much as a remake can. If the three recordings were not captured in comparable ways, say that the comparison shows
a difference and cannot say how much.

## 2. Frame rate and feel
    python3 episodes/zelda_measure.py fps <video> <start> <seconds> [crop]
Use a stretch with constant movement. Measure: Hyrule Field on foot (all three Ocarina versions); the final Ganon
fight (does the 3DS version really slow down there, as its makers say they arranged?); a crowded room. For A Link
to the Past: the dash through grass on SNES, GBA and 3DS, to test the statement that the 1991 game ran at 60.

## 3. Sound
    python3 episodes/zelda_measure.py tonal <video> <start> <seconds>
The opening rain of A Link to the Past on SNES and on GBA: is there music under it or not? Hyrule Field at
nightfall in each Ocarina version: when does the music stop?

## 4. Things to count by hand from the footage (put the counts on screen)
- Menu openings needed to finish the Water Temple in each version, and total time spent paused there.
- Navi's unprompted interruptions in the first hour of each version; hint prompts in the remake's first hour.
- Sword swings in ten minutes of ordinary play in A Link to the Past, to show how often the GBA voice clip plays.
- Falls from the Tower of Hera boss platform, and the boss's health after each climb, in 1991 and in 2013.
- Time from power-on to first control of Link in each version.

## 5. Arithmetic that needs no footage
- Visible picture: SNES 256 x 224 pixels (57,344); Game Boy Advance 240 x 160 (38,400). The handheld shows 67 per
  cent of the area. In the game's 16-pixel squares that is 16 x 14 (224 squares) against 15 x 10 (150).
- Ocarina frame time: 50 milliseconds per picture at 20 per second, 33 at 30, 17 at 60.
