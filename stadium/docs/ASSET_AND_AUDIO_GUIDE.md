# Asset and audio guide

## Art direction (owner, Option F graphics addendum)

Grim, rainy, detailed, distinctly British pseudo-3D pixel art: original GTA, The Sims, Theme Hospital.
Keep it; make it look like a far more polished version of itself. **Animation before more scenery.**
Characters must read at phone size and move with anticipation, exaggeration, follow-through and weight.
Grozz keeps his bald head, belly, proportions and white England shirt. Nothing glossy, colourful or cute.
Consistent light direction and contact shadows; assets must look like they belong to one game.

## What exists

- `assets/` : `art`, `icons`, `kit`, `scenes`, `tiles`, `world`, `raw`, and `audio` (about 540 clips).
- World: generated in 3D from `layout.ts` by `src/view/three/` with hand-built hero pieces (pub, stands,
  interiors, vehicles, the hydration plant). Characters, animals and many props are pixel sprites placed in
  the 3D scene by `three/bridge.ts`. Sprite definitions and frame counts: `src/view/sprites.ts`.
- Painted onto the sprites at load (no new art files): recolours, wigs, the moustache, Grozz's bald head, and
  since WP3 the worn face (`Recolour.mask`, `wornFace` in `sprites.ts`): eighteen rows of pixels from the front,
  a profile with the bootlace, the knot from behind, on every frame of every sheet. Look at it with
  `node tools/qa/heads.cjs out.png '[{"bald":1,"mask":15845285}]'`. If WP4's pipeline is adopted this becomes a
  head swap on the rig.
- PixelLab scripts: `tools/pl_char.py` (characters), `pl_obj8.py` (eight-direction objects), `pl_bld.py`
  (buildings), `pl_scene.py`, `pl_tiles.py`, `pl_world.py`, `pl_img.py`, `strip_bg.py`; `tools/art/` for
  icon helpers. Check the PixelLab balance before a batch.
- Still weak in 3D: service alley, east road, car park, kitchen, medical and kit rooms, hotel lobby carpet;
  pylons, phone box, bus shelter and queue barriers are still sprites; the burger van is a picture.

## Pipeline to be proved (WP4), then adopted or dropped

1. Reference: existing Grozz art, front and side.
2. **Meshy**: image to textured 3D (30 credits); rig (5); motions from its library (3 each) or described in
   text (3 to 10). Four-legged rigs exist for the horse and Ronson.
3. **Blender** (headless Python): clean up, decimate, add or adjust motions, render eight directions at the
   game's camera (pitch 38 degrees, yaw 17) with consistent light and a ground shadow pass.
4. Post-process to the game's palette and pixel density; pack sheets; register in `sprites.ts`.
5. Look at it in the game on a phone-sized screen next to the current sprite. Judge quality, consistency
   across directions and disguises, cost, file size, memory.
One rig per body type means every disguise shares the same motions: steward, police, Lenny, referee,
footballer, the dress, and the face mask as a head swap rather than a floating overlay.
Machinery (preparation centre, ball delivery, weather lab) should be live animated meshes in the existing
3D scene, built in code or exported from Blender, not sprite sheets.
PixelLab stays for props, icons, portraits, tiles, crowd variety and 2D touch-ups.

Benchmark set (about 250 Meshy credits, approved 1 Dec): Grozz with eight motions; a footballer kicking,
tackling and celebrating; a horse; one building with interior; one animated machine section.

## Audio

- ElevenLabs through the proxy. **Stock or library voices only.** Sound effects: `POST /v1/sound-generation`.
- Voice identities must stay fixed per character. Shezleigh: East End Cockney, the intro voice is definitive.
  Scronson: thick Yorkshire. Tannoy: "Daniel - Steady Broadcaster" (`onwK4e9ZLuTAKqWW03F9`). Grozz on the tannoy (WP7):
  "Brinkley" (`fd3xykIzMlxTNRrqlsdo`, cockney, library; the voice of his "'Ave it!"), `gt_*.mp3` by `tools/grozz_tannoy.py`;
  the PA sound and the ding-dong are made when played (`audio.ts`), never baked in. Grozz has a
  normal voice and a strained falsetto set for the dress. The other voice ids are in the generation scripts
  and clip names (`v_`, `pc_`, `stw_`, `op_`, `gh_` prefixes); record any new one here when it is chosen.
- Commentators (recast 6 Dec, Stage 3 / WP10c; the owner chose pair 1 of `docs/stage3-samples/`): A, the lead,
  Gavin Plinth, "Terry - British male radio host" (`AKvWoJqSJof60xDVs07I`); B, the co-commentator, Ken Sheepshanks,
  "Gerald - Exciting Older Character" (`fGIZlgPQ75MMlvQ6WxgY`). Library voices used by id, not added to the account
  (its voice slots are full: 160 of 160). 2,267 recordings `cm_*.mp3` (22 kHz, 32 kbps, 27.9 MB, 116 minutes), made
  by `tools/commentary.py` from `assets/audio/commentary.json` (about 109,000 characters of text); every take read
  back by speech-to-text, and `assets/audio/commentary.rec.json` keeps which voice made each one and what was heard.
  To change a line, edit the JSON and run the script (`KD_STT_MODEL` names the speech-to-text model): only that line
  is recorded again; changing a voice in the script re-records everything that voice says. **Unheard by anybody**
  beyond the three samples. `npx tsx tools/booth-transcript.ts 3` prints what they say across whole matches.
- **The evening (WP8, 2 Dec; nobody has heard it):** 108 recordings `ev_<key>.mp3` (24 kHz mono, 48 kbps, 3.4 MB, under
  nine minutes), made by `tools/evening.py` from the lines in `src/stadium/aftermath.ts` (`npx tsx
  tools/evening-lines.ts > lines.json`, then the script; a line whose words have changed is recorded again, and
  `assets/audio/evening.rec.json` says what each recording is of). The newer model with a direction in square
  brackets, as the opening's lines were made. Voices (found by reading the account's generation history, since
  nothing had written the opening's down): Grozz "KD GROZZ" (`nXDhKLupEAaHUCxelCNx`, the voice designed for him);
  Shezleigh "Ruby B" (`jUPSOpRcPt8GMPsWx5fy`, stability 0, then a semitone up and thinner);
  Penelope Gristle "Alice" (`Xb7hH8MSUJpSbSDYk0k2`); the kids "Amelia" (`ZF6FPAbjXT4488VcRRnw`, Grozzy Jr) and "Alice"
  (Screnton), pitched up four semitones; Kev "Eastend Steve" (`1TE7ou3jyxHsyRehUuMB`). New for WP8, chosen by
  description: Clive Bladder of Krunch Sport "Robbie Star" (`fLQ4kCrWQGVDIt5kYfSi`, band-limited as a phone line);
  the officer "Julian" (`7p1Ofvcwsv7UBPoFNcpI`); his radio "Sally Ford" (`kBag1HOZlaVBH7ICPE8x`). The pitch and
  tone treatments for Shezleigh and the kids are this session's guess at the opening's, which were not recorded.
  Sound effects (ElevenLabs, unheard): `evs_belch`, `evs_knock`, `evs_creak`, `evs_rack`, `evs_shotgun`.
- **The coach's later lines (3 Dec, unheard):** `op_c_k14` to `op_c_k17`, `op_c_g9`, `op_c_g10` (44.1 kHz mono, 96 kbps, levelled to the
  scene's first set), made by `tools/coach_lines.py`: Kev "Eastend Steve", Grozz "KD GROZZ", the newer model with a short direction in
  brackets (a long one gets read out), each take read back by speech-to-text. To add a line: the script's table, `LINES` and `coach()` in `opening.ts`.
- **Kev giving the story's jobs (10 Dec, unheard):** `v_job_tea`, `v_job_in`, `v_job_bomb`, `v_job_ref`, `v_job_arm` (44.1 kHz mono), one per line of `jobs.ts JOB_LINE`, made by `tools/job_lines.py`: Kev "Eastend Steve" with a short direction in brackets, each take read back by speech-to-text. Played with his card (`jobsView.ts`, `say: v_job_<id>`); his face on the card is `scenes/codec_kev.png`. A new job needs a line in the script's table and in `JOB_LINE`.
- **Kev ringing Grozz before each of the story's jobs (10 Dec, unheard):** `v_jb_<job>_<n>` for the jobs `tea`, `in`,
  `bomb`, `ref`, `arm` and lines 1 to 4 (twenty clips, 44.1 kHz mono), one per line of `jobs.ts JOB_BRIEF`, made by
  `tools/job_calls.py`: lines 1 and 3 are Kev ("Eastend Steve") through a telephone band (260 Hz to 3.4 kHz), lines 2 and
  4 are Grozz ("KD GROZZ") in the open, each with a short direction in brackets. Every take was read back by
  speech-to-text and matched what was asked for after three retakes ("Sorted, then." comes back "So it then": kept, it is
  how he would say it). They play from the phone-call screen (`stadium.ts jobCall`). Nobody has heard them in the game.
- **The idea chimes (3 Dec, unheard):** `idea_1` to `idea_6` (44.1 kHz mono, 96 kbps, 1.0 to 1.4 s, mean level about -20 dB), ElevenLabs sound
  effects (`POST /v1/sound-generation`, 1.6 s, prompt influence 0.55: "Very short retro video game notification stinger, 8-bit chiptune, Famicom
  sound chip, microtonal Japanese scale, dry, no drums, no voice, no reverb" and a figure each: a koto-like pluck, an in-sen arpeggio, a
  shakuhachi slide, a miyako-bushi figure, a strum, a shamisen twang, a trill). Eight made, six kept on their spectrograms; cut at the end
  of the sound, faded, levelled. The owner asked for these (3 Dec): the one exception to "no jingles". Played at half volume, never two inside
  25 seconds, all six before any again (`stadium.ts ideaChime`).
- **3 Dec, the £50 start (unheard):** `op_c_g5`, `op_c_k9` (`tools/coach_lines.py`) and `v_ph_shez_cut2` (Ruby B, stability 0, the evening's
  treatment for Shezleigh) made again; the wiped-out side: 103 `cm_*` and six `ev_f_*`.
- **Grozz's fight lines (2 Dec, unheard):** 50 more in `pcvoices.json` (`strike`, `ko`, `stomp`, and new pools `snap`, `rip`, `throwhead`, `gloat`), 100 recordings
  `pc_*.mp3` and `pc_*_drag.mp3`, made by `tools/grozz_barks.py` in "KD GROZZ" on the newer model with a direction in brackets; the falsetto takes are
  nudged up two semitones with the formants kept. About 8,800 characters.
- **The film's milk scene (2 Dec, unheard):** `ev_ap_tits_g`, `ev_ap_milk_g` (Grozz), `ev_ap_tits_lads`, `ev_ap_milk_lads` ("Eastend Steve",
  "Clyde" and "Harry" laid over each other), `ev_ap_goon` ("Lucy" and "Lizzie"), and the effect `evs_squirt`; `tools/afterparty-voices.py`.
- **The women in the film (PixelLab, 2 Dec):** `woman-strip` (nine frames: `tools/pl_char.py anim woman strip "grabs the bottom of her shirt..." 8`) and a new body
  `womanbare` (a state of `woman` with the shirt off; `rot` and `cheer` only, so it is in `BASES` but has no walk: `spriteFor` lets it through
  without one). Only its skin is recoloured. The bars are drawn by `afterparty.ts`.
- **Pictures for the evening (PixelLab, 2 Dec):** `scenes/bedroom.png` (made with `tools/pl_img.py` and the front
  room as its style picture, so the two match), `scenes/garden.png` (the back garden, the same way), `scenes/shotgun.png`, `scenes/codec_clive.png` (styled on the
  phone portraits). Everything else in the evening is the opening's art and the game's sprites.
  The officer out of bed is `copbare` (owner, 2 Dec: he looked too much like Grozz as the bare fan): a state of the
  game's own `police` character (`tools/pl_char.py state copbare police "..."`), thin, pale, brown hair and a
  moustache, with walk and run sheets. His long censor bar is drawn in code (`evening.ts`) and swings as he moves.
- Fall sheets for the last five bases (2 Dec, PixelLab, `tools/pl_char.py anim NAME fall "knocked out cold, falls flat on
  the ground and lies still" 8`; the frame count must be even): `woman`, `oldboy`, `suit`, `bigman`, `referee`. The
  balance read $15.13 before and after. When a base gets a new lying picture its head positions go in
  `assets/art/heads.json` (measured by colour from the art and checked by eye).
- Gore (2 Dec, ElevenLabs sound effects, unheard): `stomp_crunch`, `gore_burst`, `gore_spurt` (the stamp), `dog_savage`,
  `flesh_rip` (Ronson). Painted at load like the wigs: blood on a body (`Recolour.blood`), and the headless body made
  from a man's own lying picture (`SpriteBank.headless`, head positions in `assets/art/heads.json`).
- **The pipes' payoff (4 Dec):** `world/fx-drinks-rack.png` (the lads' bottles under a filler: PixelLab image, then
  animate-with-text for the filling in white, `assets/raw/drinks-rack-fill.png`; `tools/art/drinks_rack.py` lifts the
  liquid off and paints it back in each thing's colour, six rows of 18 frames of 96 px (17 of filling, then the bottles
  full and the filler stopped; powder is white with a cloud); world files ship only if named `fx-*`, `bld-*` or
  `*-8.png`). `art/england-drink.png`, `art/portugal-drink.png` (nine frames, eight directions), and four copies of
  each with the bottle in the colour of what went in, `<team>-drinkbrown|drinkred|drinkpurple|drinkteal.png`
  (`tools/art/drink_tints.py`: no generation, the bottle's pixels repainted).
  The captains' lines `v_sd_<side>_<key>.mp3` (`tools/drink_lines.py`): England "Northern Terry" (library); Portugal
  "Liam", Brazil "Will", Argentina "Chris" (stock voices, the accent asked for in a short direction, because the account
  has no library voice with one and its slots are full). The visitors' four toasts are their own words (`TOAST_AWAY`,
  twelve clips re-recorded 4 Dec). **Unheard:** words read back right, accents unjudged.
- Rules (owner, 28 Nov; one exception, his, 3 Dec: the idea chimes above): no jingles; the tannoy is the voice alone; nothing loops or re-fires on a timer;
  alarm-type sounds at least ten seconds apart; a voiced line not again for 25 seconds; nobody says what was
  just said. UI confirmation is `audio.blip()`, a soft synthesised note.
- **The NPCs recast (4 Dec, owner: "change the NPC players voices so that they're all some variant of gruff/cockney or regional northern English. Some are sounding too middle class"; nobody has listened by ear yet):** 237 recordings made again under the same names by `tools/npc_voices.py`: the crowd's lines in `voices.json` (`v_*` and `_f`), the lip, the death screams `v_die_*`, the stewards `stw_*` (the `_a`/`_b` pool and the fixed lines), `armed_police`, and the man through the hole `gh_*`. Each keeps the old clip's sample rate, bit rate and level. The voice is fixed per kind of line (the game picks a clip by what is said, not by who says it), so one NPC can still change voice between two kinds of line.
  - Men: hurt "Matthew Paul - Scouse" (`m3ERpbBFjTAqD5PJozID`); watching a fight and witnesses "Peter - Geordie" (`xg0VZEBjTXUQKKWLnC3h`); pub talk, the naked man and lech replies "John North" (`7rQX8r6PVq3gfJ8rZzyE`); squaring up and the lip "Dave", North London/Essex (`0m71kiyu84bdUcKDzG0L`); leering at the dress "Harry" (`kOVqQImaJYcrUxZmjqgl`).
  - Women: Lizzie, Cockney (`EQx6HGDYjkDpcli6vorJ`); Kirsty, Yorkshire (`3HCsOhirtjbPmdcSOPBt`); "KW pub_f_manc" (`AGzIaZS67G9SQwS3IsYg`).
  - Stewards: A and the fixed lines "Jim - Cockney London" (`sQGQZsvZ9uPuxtTy1uNh`); B "Jay - Proper Mancunian" (`c8MZcZcr0JnMAwkwnTIu`). Police "KW OFFICER 1" (`PweKxOCw421kbKdSaA5S`). The man through the hole "Bob", Cockney (`DfE5EkknFF950NR6OMui`).
  - Library voices added to the account; none deleted (the owner's own clone "harry" `4svvORCb1RLn9W0eijLq` must never be). Every take read back by speech-to-text; "He's sparko", "Give us a twirl" and "Hindenburg" still read back differently after four tries and need an ear. `assets/audio/npc_voices.rec.json` says what each recording is. To change a line or a voice, edit the script and run it: only what changed is made again.
- Measure before and after any audio change: `tools/qa/sounds.py` on a `noise.json` session.

## Costs seen so far

Meshy prices are in TOOL_INTEGRATIONS.md. PixelLab is pay-as-you-go in dollars. ElevenLabs counts characters
per month on the Pro tier; a commentary set of several hundred lines is tens of thousands of characters.
