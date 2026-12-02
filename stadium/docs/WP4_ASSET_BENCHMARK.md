# WP4: asset benchmark (Meshy models, Blender renders)

2 Dec 2026. Built and played in emulated phone sessions; not seen on a real iPhone. **The owner decides**
(roadmap: owner stop after WP4). This page is the evidence and a recommendation, not a decision.

## The short answer

Judged by the builder (Opus) and, separately, by an independent critic (a Fable helper that saw only the
frames and the visual rubric, never the code or this page). Its verdicts, after one revision round of the
pixel pass, are the ones in the table; where the builder's view differs it says so.

| Asset | What was made | Verdict |
|---|---|---|
| **Police horse** (idle, walk, canter) | Meshy model from its sprite, four-legged rig, motions, rendered by Blender to the game's sheets | **Was "adopt"; withdrawn after the strict re-check below (the walk is broken).** After the revision it reads as a police horse with an empty saddle, separates from the road, and the canter is better than anything in the game now. It also fixes a real fault: today a riderless horse is drawn with the officer still on it (there is no `horsefree` walk sheet, so the game falls back to the mounted sprite) while the officer lies on the floor. Minor: front and back views are narrow (a horse head-on is narrow; the PixelLab one cheats it wider). Do not warm the colour further. |
| **Footballer** (walk, run, kick, slide tackle, celebration) | Same route, humanoid rig | **Adopt with changes, close to adopt.** Revised, he is crisp and outlined beside the current players; the face is plainer than PixelLab's, which does not matter at pitch distance. Condition: convert both teams and the officials together, or the pitch has two styles. The kick and slide tackle are motions the cast does not have. |
| **Grozz** (eight paid motions plus walk and run) | Same route | **Adopt with changes; not as he is.** The body is more him (belly, slouch, tattooed arms) and the motions have real weight, but at 88 px there is **no face and no crest**: a pink dome over a blank white T-shirt. Filters cannot fix that; it needs a hand-painted head and crest over each frame, or a different texture. The 38-degree render is worse (all crown, stumpy legs). The builder agrees: keep the PixelLab Grozz until a head pass has been tried. |
| **Pub with interior** | Meshy image-to-3D of a cutaway pub, loaded as a live mesh | **Reject as made.** Blocker: inside it Grozz turns into a translucent ghost, because the game's see-through-walls treatment thinks the model's walls hide him. Its near-black photographic texture is the worst style clash in the set, and from outside nothing says "pub". It costs 20,000 triangles (two thirds of a normal frame). Keep architecture in code from `layout.ts`, where roofs lift and walls cut; use Meshy for furniture and props. |
| **Machine section** (ball hopper, conveyor, flywheel) | Meshy model whose big wheels and rollers the prep script splits out; the game turns them | **Adopt with changes (WP5).** Rusted, rain-stained, at home in the street's palette; 7,000 triangles, 0.4 MB. Changes: a high-contrast mark on each wheel so the turning is seen, and merge the turning parts to save draw calls (see Performance). |

**Render angle: 22 degrees**, not the world's 38. Both judges agree: at 38 every head becomes a dome, legs
shrink and the standing pose pitches forward; at 22 the figures sit with the current cast.

**Recommendation:** adopt Meshy plus Blender for the horse, footballers (both teams and officials at once),
crowd body types and machinery, rendered at 22 degrees with the hard pixel pass; try a hand-painted head
pass before Grozz or any close character changes; keep buildings in code.

**A cost of adoption to know about:** kits and disguises are made today by recolouring the PixelLab sheets
by body region (shirt rows, leg rows, the bald crown). Rendered sheets do not have those regions, so each
outfit would be its own render (Meshy retexture, 10 credits, then a re-render, free) or the recolour rules
would need redoing per body. In the benchmark the Meshy Grozz is used only in his own clothes: in the
referee's kit the game falls back to the PixelLab sheet.

## Revision round

The critic's first pass found the Meshy sprites soft, outline-less and low in contrast next to the cast
(Grozz and footballer "worse than current at phone size", horse "small, dark, low contrast"). One revision
of the pixel pass (`pixelate.py --hard`: sharpen before reducing, more contrast, 28 colours, a near-black
outline; the horse `--lift 1.3` and drawn larger) fixed the horse, mostly fixed the footballer and partly
fixed Grozz's style clash; it could not give him a face. Frames: `docs/wp4/revision-*.{png,jpg}`. The
`?bench=meshy22` build now carries the revised sheets; `?bench=meshy` keeps the first 38-degree pass.

## Props as 3D models (2 Dec, after the owner asked to use the Meshy credits where appropriate)

Characters stay hand-made; street props are where Meshy fits. 22 kinds were made from their current kit
pictures (reference by image-to-image, 4 credits; low-poly model, 15) and prepared by
`tools/bench/prep_props.sh` / `prep_prop.py`: metres, a few hundred faces, colour baked at the world's 32
texels a metre, then redrawn in **the prop's own picture's colours** (`palettise.py`: brightness matched to
the picture, hues pulled part way, nearest colour, no dithering). In the game (`src/view/three/props.ts`)
every copy of a kind is one merged mesh plus a near-black outline hull (the sprites' outline), and the
picture is no longer drawn. The sim is untouched. **Off unless `?props=meshy`.** Rigs (burger van,
barriers, newsboard, pigeons) are excluded: the scene draws their "you can use this" outline and their
tricks on the picture.

Judged by a critic in two rounds (frames `docs/wp4/props-tour*`, `props-4x-*`): the first round found
them darker, blurrier and outline-less than the pictures; brightness matching and the outline fixed eight.

| Verdict | Props |
|---|---|
| **In** (passed round two) | phone box, wheelie bin, bus shelter, crates, grit bin, lamp post, skip, smoker bin |
| Out (stay pictures) | cart, cone, kegs, pallets, pie stand, pub table, food kiosk, burger van (worse than the picture) |
| Not seen | bench (sits where the drayman's lorry parks, so the 3D lorry hides it), bollard (scenario spot) |
| Not made | barrier, newsboard (rigs) |

Known faults left: the bus shelter covers the BUS STOP road lettering; the skip's load came out gold not
brown; the grit bin's lid is flat yellow. Cost in view: about +2 draw calls per kind on screen; the merged
bins span the whole map, so they are always drawn (worth splitting by district if adopted). Not seen on
a real phone. Meshy spent on props: 369 credits (21 references and 19 models after the first five; 4,852 left).
Rejected models are kept in `assets/bench/props/rejected/`, the Meshy originals in `raw/` (Meshy deletes
its copies after three days).

## Machinery for the preparation centre, and room furniture (2 Dec, the owner's go-ahead)

**Machinery (made ahead of WP5).** Twelve machines from text descriptions in one house style (riveted
municipal green-grey steel, brass, chipped red, rust; Heath Robinson): football vending machine, ball feeder
with lever, glass pipe junction, roller conveyor, tactics printer, spring-boot press, celebration console,
VAR machine, team-talk gramophone, horseshoe magnet on a trolley, control panel, gear tower. Low-poly with
separate parts; `prep_prop.py --spin` makes the biggest six round parts of each turn (each is a draw call).
`?machines=1` lines them up in the west service alley (`src/view/three/machines.ts`,
`tools/qa/scenarios/machines.json`). Critic, round one: palette, light and scale fit; they need the sprites'
outline and more contrast against the cobbles (done: outline hull, contrast and colour lift), and each needs
one loud identifying feature (lit lamps and monitors, the glass showing a ball, the boot): that is for WP5,
when they are built into the centre. The tactics printer and the magnet read best. **The four special
footballs were made but are too small to read as models: make them sprites** (models kept in
`assets/bench/machines/rejected/`).

**Room furniture.** 29 pieces through the props route. Round one: 4 adopt, 6 fix, 8 reject, 5 unseen; most
came out smaller, darker and less colourful than their pictures, and the outline was uneven. Fixes: size
each model to its picture's width (`prep_prop.py --width`), match colourfulness as well as brightness
(`palettise.py`), a thinner outline. Small detailed pieces (ammo boxes, plant, bric-a-brac table, hamper,
luggage) are out: they become lumps. The loader now skips anything the world already builds in 3D (the
security office desk would have been doubled).

Round two (final): **11 in** (camo rack, clothes rail, guitar rack, ice bath, kit bench, massage table, pool
table, reception desk, sofa, tactics board, urinal); 11 out (army counter, bookcase, desk, fruit machine,
kitchen, medical bed, pawn counter, pub TV, shelves, shop counter, TV stack). The rule that emerged: **a
model wins when its shape carries it; it loses when its identity is in fine surface detail** (screens, glass
cases, lettering, shelf contents), which the texture reduction smears. Bike rack never seen.

Machinery round two (outline, contrast and colour lift): seen by the builder only, not yet re-judged by the
critic. The feeder, tactics printer, VAR cabinet, control panel and magnet now stand off the cobbles and read
as objects of the same art as the sprites (`docs/wp4/machines-alley2.png`).

So far in this package: **19 props in the world** behind `?props=meshy` (8 street, 11 room), 12 machines
ready for WP5 behind `?machines=1`. Meshy credits left: see the ledger and the balance (about 3,990 on 2 Dec).

## Strict re-check (2 Dec, after the owner rejected option A on sight)

The owner looked at frames full size and found faults both judges had passed from scaled-down sheets. From
then on every frame was judged singly at 4x to 6x, by the builder and by a fresh critic told to treat any
malformed frame as a defect. Results:

- **D at the game's own size** (`pl_skeleton.py` with the in-game `fan` sprite as reference, 88 px): crisp and in
  the cast's style, and because it is drawn from the cast's own sheet the game's recolours (Grozz's bald head,
  kits, disguises) apply to it unchanged (seen in game, `?bench=meshyd`). **But rejected for both motions
  tried.** Punch, all eight directions: the boxing stance turns him off his facing in most rows, and nearly
  every row has a frame that flips to another facing, loses a leg or a fist, or smears; a second attempt
  fixed almost nothing. Knock-down ("Shot and Fall Forward"): every direction has malformed frames in its
  second half (no feet, legless lumps, a head on the shoulder, a hand growing from the head). The current
  hand-made punch and fall are better in seven of eight directions. Frames: `docs/wp4/faces-D88-*`.
- **Horse** (`docs/wp4/horse-strict-*`): the canter in the side views is good; the walk is broken (a squat,
  nearly legless body; Meshy's free walking clip does not suit the four-legged rig), front and rear views
  are thin, and it is smaller than the current horse. **Not adoptable as made.**
- Footballer: not re-checked at this standard; expect the same class of fault in lying and diving frames.

**Revised conclusion.** For characters, nothing generated in WP4 beats the hand-made PixelLab sheets frame for
frame. Meshy plus Blender is worth keeping for **machinery and props as live 3D meshes** (the machine section
passed). New character motions should first be tried with PixelLab's own animation tools on the existing
sprites (the route that made the current cast), judged the same strict way. The Meshy-driven skeleton route
(D) is shelved: it gets the look right and the anatomy wrong too often.

Spend to date: Meshy 173 credits (incl. 9 for three fall motions); PixelLab about 81 generations.

## Follow-up: getting the faces back (2 Dec, the owner's chosen trial)

The owner's main complaint was faces lost in the generated sprites. More Meshy credits do not help: the
model has a face; it is lost when a 1.8 m figure becomes 60 pixels, where an eye is one pixel. PixelLab draws
heads about 40 per cent larger than life and paints features on; that is why its faces read. Four fixes
were tried on Grozz, all from the existing models (no Meshy credits):

- **A. Drawn head on the generated body.** Blender renders the body without its head and records, per
  frame, where the skull is, which way the face points and how it leans; `pixelate.py --heads` stamps the
  character's own PixelLab head (`tools/bench/heads.py` cuts the eight from his sheet) there, turned with it.
  Free, automatic, works for any character with a PixelLab sheet. In the game as `?bench=meshya`.
- **B. A bigger head** (head bone scaled 1.25 before rendering). Free. Barely helps.
- **C. A cartoon render** (Blender Workbench: flat colour, one hard shadow, outlines) with B. Free. Barely
  helps at this size.
- **D. PixelLab redraws the sprite in the 3D motion's poses** (`tools/bench/pl_skeleton.py`: the 18 joints
  with real depth from Blender, fitted onto PixelLab's estimate of the sprite's skeleton, sent to
  `animate-with-skeleton-v3`). 3 PixelLab generations per direction per motion (the subscription has
  10,000 a month); tried on the walk, south and east (about 6 generations).

Frames: `docs/wp4/faces-*`. Judged by the same independent critic:

| | Faces at phone size | Verdict |
|---|---|---|
| **D** PixelLab redraw | The only one fully Grozz: scowl, crest, collar, tattoos, belly in one hand | **Take forward for Grozz**, if it holds up over all motions and directions. Faults: the south walk barely moves (a glide), the crest flickers between frames, slightly soft at game size (give it the outline pass). Only the walk in two directions was made |
| **A** drawn head stamped on | Upright frames read; anything lying, diving or bent over is broken | **Rejected for Grozz; at most for upright footballer motions.** Looked at full size by the owner (2 Dec), A on Grozz is plainly a pasted head: off the neck, a grey seam, the wrong turn, colours that do not match, and lying frames with a chopped, tilted head. The footballer's slide tackle has the same fault. The critic had ranked it second with two major findings, but judged lying heads "minor" from a scaled-down sheet; both judges missed how bad it is at full size |
| B bigger head | Still a blank egg | Drop |
| C cartoon render | Blank head, and the body loses its shading | Drop |

So: **Grozz by D** (about 264 PixelLab generations for all eleven motions in eight directions), but only after
D has been shown to hold on a knock-down and a punch, not just an upright walk; **A only for upright
footballer motions, if at all; horse as revised** (no face problem).

**Lesson for judging (owner, 2 Dec):** every new frame is looked at singly at 4x, including every lying and
bending frame, before anyone calls it good. Side-by-side sheets at phone scale hid faults the owner saw at
once.

## What was compared

Three builds of the same scenario (`tools/qa/scenarios/bench.json`), same seed, phone-sized screen
(390 x 664, iPhone 13 emulation), 3D world on:
- `?bench=0`: the game as it is.
- `?bench=meshy`: the Meshy sheets rendered at the game's camera, 38 degrees down.
- `?bench=meshy22`: the same models rendered 22 degrees down (closer to how PixelLab draws the cast).

Both Meshy builds also place the Meshy pub (beside the charity shop, x 2, y 67.5) and the machine (on the
pavement east of the pub yard, x -11, y 78.5). Frames are in `docs/wp4/` (side by side) and every run's
full bundle is in `qa-out/bench-*` (not committed).

- `docs/wp4/sheets.png`: the sheets themselves, now and Meshy, at 2x.
- `docs/wp4/grozz.jpg`: Grozz standing, walking, and in the holding room next to PixelLab characters.
- `docs/wp4/horse.jpg`: the riderless police horse.
- `docs/wp4/machine-world.jpg`, `machine-turning.jpg` (two crops 0.6 s apart), `docs/wp4/pub.jpg`: the two
  live meshes in the world.
- `docs/wp4/match.png`: footballers on the pitch.

## Cost

Meshy credits, from `tools/bench/ledger.jsonl` (every task the scripts created, with what it charged):

| Step | Credits |
|---|---|
| Five reference images (sprite to clean A-pose render, or text to image) | 20 |
| Image to 3D: Grozz, footballer, horse (low-poly game models, 15 each) | 45 |
| Image to 3D: pub (full detail) | 30 |
| Image to 3D: machine (low-poly, parts kept separate) | 15 |
| Rigging: three (walk and run come free with each) | 15 |
| Motions: Grozz 8, footballer 3, horse 2 (3 each) | 39 |
| **Total** | **164** (approved: about 250) |

So a rigged, textured character with ten motions costs about **48 credits** (4 + 15 + 5 + 24), and every
further motion 3. Renders are free and can be repeated at any angle, size or palette. The Meshy balance
rose from 269 to about 5,300 during the session (the tier upgrade the owner said he would make, apparently);
nothing beyond the approved benchmark was spent.

Time: each Meshy step took one to three minutes. Rendering a ten-sheet character (8 directions x 8 frames x
11 sheets, 649 frames) took 10 to 20 minutes on this container's four CPU cores with Cycles.

## Size and performance

| | Now | Meshy | Note |
|---|---|---|---|
| One 8x8 animation sheet (PNG) | 80 to 120 KB | 150 to 240 KB (first pass, 64 colours); about 150 KB revised (28 colours) | |
| Grozz's whole set | 2.1 MB (17 sheets) | 2.2 MB first pass, 1.6 MB revised (11 sheets) | |
| Memory and draw cost of a sprite | same | same | same cell size and frame count, so nothing changes at run time |
| Pub (live mesh) | - | 1.6 MB, 20,000 triangles | frame triangles 29k to 69k with it in view (shadow pass included) |
| Machine (live mesh) | - | 0.4 MB, 7,000 triangles | draw calls 55 to 81 with it in view |
| Game script | 3.29 MB | 3.38 MB | the glTF loader, needed only if meshes are adopted |

The machine first cost 148 draw calls (each of 45 turning parts a separate mesh, drawn twice for the
shadow). Turning only parts over 60 cm and leaving turning parts out of the shadow pass brought it to 81.
Merging parts that turn together, or turning them in a shader, would bring it near 56. Pitch view is
already over budget (about 164 calls), so machinery near the pitch must be built with that in mind.
Frame rate was not judged: headless 3D runs at 3 to 25 frames a second on software graphics.

## What was and was not seen

Seen, in phone-sized emulated sessions, frames read: Grozz standing, walking, punching and in custody in
all three builds; the machine turning (two frames 0.6 s apart differ at the flywheel); the pub in the world
from outside and from inside; the riderless horse standing and walking; footballers on the pitch. All runs
finished with no page errors and the build's own fault watch reported nothing.

Not seen: anything on a real iPhone; frame rate; most motions in play. The game plays idle, walk, run,
punch, hit and fall for Grozz; his kick, throw, drink and cheer sheets exist but nothing asks for them, and
the footballers' kick, tackle and celebration are not used by the match view either (it draws players
walking and running). Those were judged from the sheets only. A wide match frame with both teams on screen
was not captured (the scripted player is removed from the pitch within seconds); the footballer was seen in
the zoomed cut-in. The pub has no collision: you walk through it.

## How it works (to repeat it or adopt it)

1. `tools/bench/meshy.py`: create a task, wait, download; logs every charge to `tools/bench/ledger.jsonl`.
2. Reference: image-to-image (`nano-banana-2-1`, 4 credits) turns a sprite (front, side, back, upscaled) into
   a clean A-pose render. This mattered: the models follow it closely.
3. Image to 3D with `model_type: smart-topology`, `meshy-t2.5`, 12,000 faces, `texture_model: meshy-n1`
   (15 credits); rigging (5); `POST /animations` with up to ten `action_ids` in one file (3 each).
4. `tools/bench/render_sprites.py` (Blender's Python, `/opt/blender-venv/bin/python3`): orthographic camera
   at the chosen pitch, 32 px per metre of height, feet on the cell's foot row, the clip's travel taken out,
   eight directions, transparent, 4x size. Options for extra clip files, model height, cell size, facing.
5. `tools/bench/pixelate.py`: down to the cell by area, hard alpha, one shared palette per character, a dark
   one-pixel outline, `--scale` to match the cast's height on screen, `--dirshift` for a model that faces
   the wrong way. Writes sheets in the game's layout.
6. `tools/bench/prep_mesh.py`: for live meshes: metres, decimate, 1024 JPEG texture, and `--spin` splits
   round parts (wheels, gears, rollers) into nodes the game turns (`src/view/three/bench.ts`).
7. In the game, `?bench=meshy` or `?bench=meshy22` swaps the sheets (Grozz only in his own clothes) (`BENCH` in `src/view/sprites.ts`,
   `spriteFor` in `stadium.ts`) and loads the two meshes. The files sit in `assets/bench/`, are copied to
   `bench/` beside the game and are never in the packs, so normal play does not download them.

Scenarios: `tools/qa/scenarios/bench.json` (the tour) and `bench-match.json` (the pitch), each run with
`--query bench=0|meshy|meshy22` (a new `session.cjs` option; a scenario may also carry `"query"`).

Lessons: Meshy's animation files carry a 2 m helper sphere that must be dropped before measuring; the
horse came out facing sideways (fixed in the pixel pass); models must be checked from the game's angle
before anything is judged (the first pub placement showed its back wall).

## Decisions for the owner

1. Adopt the pipeline for the horse, footballers (both teams and officials together), crowd body types and
   machinery? (Recommended.)
2. Grozz: keep PixelLab, or try a Meshy body with a hand-painted head and crest pass first (no credits;
   PixelLab or by hand)? (Recommended: try it, judge it on the phone.)
3. Render angle for Meshy sprites: 22 degrees (recommended by both judges) or the world's 38?
4. Buildings stay in code; Meshy only for props and furniture? (Recommended.)
5. Production spend: about 50 Meshy credits per body type with ten motions, plus 10 per outfit retexture.

To look at it yourself: build locally (`node build.mjs`, serve `dist/stadium`) and open it with
`?bench=meshy22`. It is not on the live site: the benchmark build has not been deployed (WP1 is still being
tested on the phone and the live build was left alone). Deploying it would change nothing for normal play
(the sheets and models load only with the switch) but adds 84 KB of script for the glTF loader.
