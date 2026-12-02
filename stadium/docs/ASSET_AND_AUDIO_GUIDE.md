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
- PixelLab scripts: `tools/pl_char.py` (characters), `pl_obj8.py` (eight-direction objects), `pl_bld.py`
  (buildings), `pl_scene.py`, `pl_tiles.py`, `pl_world.py`, `pl_img.py`, `strip_bg.py`; `tools/art/` for
  icon helpers. Check the PixelLab balance before a batch.
- Still weak in 3D: service alley, east road, car park, kitchen, medical and kit rooms, hotel lobby carpet;
  pylons, phone box, bus shelter and queue barriers are still sprites; the burger van is a picture.

## Pipeline benchmarked (WP4, 2 Dec): awaiting the owner's decision

Result and recommendation: `docs/WP4_ASSET_BENCHMARK.md`. In short: good for the horse, footballers and
machinery; Grozz loses his face at 88 px (needs a head pass); buildings stay in code. Tools in
`tools/bench/` (Meshy client with a credit ledger, Blender sprite renderer, pixel pass, mesh prep). Render at
**22 degrees** with `pixelate.py --hard`. The steps as planned before the benchmark:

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

## Effects (PixelLab VFX, 2 Dec)

Explosions and gore are PixelLab effects, not Meshy (effects are frame-by-frame fire, smoke and spray;
Meshy makes solid objects). `tools/bench/pl_vfx.py` drives `POST /v2/vfx` (about 8 to 10 generations an
effect, pro artist); descriptions in the house style: chunky pixels, dark outline, limited palette, cartoon
and grotesque, never realistic. Sheets in `assets/world/fx-*.png` (frames at most 136 px: the 3D layer's
largest cell), source data in `assets/fx-src/`. Played by `playFx(key, x, y)` in `stadium.ts` (table `FX`:
frame rate and anchor). In the game: the head burst (`headsplat`), a blood splat where anyone is killed, the
burger-van gas explosion. Made but not yet triggered: `bodyburst` (an exploding football, WP5) and
`bloodspray` (a hit). Frames: `docs/wp4/fx-ingame.png`.

## Audio

- ElevenLabs through the proxy. **Stock or library voices only.** Sound effects: `POST /v1/sound-generation`.
- Voice identities must stay fixed per character. Shezleigh: East End Cockney, the intro voice is definitive.
  Scronson: thick Yorkshire. Tannoy: "Daniel - Steady Broadcaster" (`onwK4e9ZLuTAKqWW03F9`). Grozz has a
  normal voice and a strained falsetto set for the dress. The other voice ids are in the generation scripts
  and clip names (`v_`, `pc_`, `stw_`, `op_`, `gh_` prefixes); record any new one here when it is chosen.
- To cast (WP6): two football commentators, one professional, one bewildered; Krunch News anchors.
- Rules (owner, 28 Nov): no jingles; the tannoy is the voice alone; nothing loops or re-fires on a timer;
  alarm-type sounds at least ten seconds apart; a voiced line not again for 25 seconds; nobody says what was
  just said. UI confirmation is `audio.blip()`, a soft synthesised note.
- Measure before and after any audio change: `tools/qa/sounds.py` on a `noise.json` session.

## Costs seen so far

Meshy prices are in TOOL_INTEGRATIONS.md. PixelLab is pay-as-you-go in dollars. ElevenLabs counts characters
per month on the Pro tier; a commentary set of several hundred lines is tens of thousands of characters.
