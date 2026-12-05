# Rubric: Grozz's weapon blows (5 December)

Use the findings format and severities in `README.md`. The owner: "there don't appear to be unique animations for
Grozz when he attacks people with a hammer or non knife weapons, seems to just be a bunch. It should feel different
or weightier". Grotesque cartoon violence is intended: judge whether it reads and lands, not taste.

Evidence, from an emulated iPhone 13 (390x664 screenshots):
- `0NN-<weapon>-35/62/90.png`: Grozz (fat, bald, white shirt, centre of screen) held at 35%, 62% and 90% of one blow
  with each of eight weapons (hammer, wrench, brick, bottle, pint glass, chair, pool cue, corner flag), facing left.
- `0NN-throw-bottle/brick.png`: just after he throws a bottle and a brick at a man 4 m away.
- `fight-*.png`: real blows in a street brawl.
- `draws.log`: per weapon, the picture drawn on each screen refresh during a real blow (sheet:frame@ms from the
  press). A punch is about 300 ms; `punch:` lines mean the old punch was shown.
- `events.jsonl`: what the game logged (who was struck, with what, knocked down).

1. For each of the eight: can you tell which weapon he is using, from the picture alone? Is the swing its own
   (overhead smash, sideways swing, thrust, smash in the face), or do several look the same?
2. Does each look and time like more than a punch: a wind-up, the weight going in, a follow-through?
3. Anything broken: a weapon missing at the moment it should land, wrong direction, a frame that looks like a
   different man, the weapon bending or doubling.
4. The throws: does it look like he threw it?
5. The one or two changes that would most make the owner say "that feels heavier".
