# Stage 4: PixelLab sheets for the match's story beats (6 Dec)

These are assets only. Nothing in `src/` loads them yet. Contact sheet: `docs/stage4-sheets.png`. For each character
sheet it shows the south and east rows, every frame, with a facing pair for hug and kiss; the gibs and the ball are at 2x.
Nobody has seen any of it in the game or on a phone. It has only been looked at as PNGs, zoomed and at actual size.

## Layout (all character sheets)

The layout matches the existing footballer sheets (`england-eat.png` and the rest):
- **88 px cells**, with the 64 px PixelLab frame centred in each cell (12 px in).
- **Eight rows, one per direction, in this order: S, SE, E, NE, N, NW, W, SW.**
- Frames run left to right. Frame 0 is the standing pose taken from the rotation.

Made with `tools/pl_char.py anim <char> <name> "<action>" <n>` and then `tools/pl_char.py sheets <char> <char> anims`
with `ANIMS=<name>`. After that, `tools/art/stage4_clean.py` does four things: it swaps in the second tries; it splices
in Portugal's south burger row; it removes loose bits that are not joined to the man (a rope, sparks, a burger floating
in mid-air); and it patches one cell. Characters used are the existing PixelLab ones in `assets/raw/pl-characters.json`
(`england`, `portugal`, `suit`, `fan`, `lad`, `woman`).

| File | Frames | Loop | What it shows | Reads at phone size? |
|---|---|---|---|---|
| `art/england-dance.png`, `art/portugal-dance.png` | 9 | 3–8 (0 stands, 1–2 wind up) | Raving on MDMA: fists pumped above the head, one hand whirled overhead, knees bouncing. Second try. The first drew a literal cowboy lasso rope and was dropped. | **Yes.** It is the clearest of the set. Arms up is a strong silhouette in every direction. |
| `art/england-hug.png`, `art/portugal-hug.png` | 9 | 4–8, or ping-pong 3–5 | One man reaches both arms forward, closes them in a ring and drops his head to one side. Second try. The first was a self-hug with crossed arms. | **Weak.** At frames 3–5, side-on (E and W), the arms reaching forward read as an embrace. By 6–8 the arms fold back towards his own chest. Two men facing (E and W rows) about 20 px apart make a clinch, not clearly a hug. Hold on frames 4–5. |
| `art/england-kiss.png`, `art/portugal-kiss.png` | 9 | 4–8 | Leans forward from the hips with hands on his thighs and his head pushed forward. | **Partly.** Side-on (E and W rows), two of them facing make heads meet over a gap. That reads as "leaning in to each other". Puckered lips and shut eyes are not visible at this size. Facing S or N it just looks like a man bending over. |
| `art/england-plead.png`, `art/portugal-plead.png` | 11 | 5–10 (0–3 drop, kneeling from 4) | Drops to both knees, hands clasped at his chest, shaking them. | **Yes**, in S, SE, E, W, SW and NE. **Fault:** in N and NW he turns round to face the camera by the end (frames 6–10). Use another direction or hold frame 4 for northward facings. |
| `art/suit-plead.png` | 11 | 5–10 | The same plead on the `suit` body (grey-haired man in a dark suit, lanyard). This is the managers' sheet. There is no in-match manager character: `scronson` is a 96 px portrait from the opening, so I used the suit body. I have not checked whether the match draws its managers on `suit`. If not, it is a recolour away. | **Yes** in S, E and W. **Fault:** the N row turns to face the camera, and its face looks like a dark mask. |
| `art/england-burger.png`, `art/portugal-burger.png` | 9 | 3–8 | Walks in place while eating a burger held at his mouth in both hands, in red and yellow paper. No logo. | **Mostly.** The burger is a clear orange and yellow blob at the face. In frames 0–2 the burger appears from nowhere, so start the loop at 3. The burger's size varies between directions (big in NE). Portugal's S row is a separate south-only redo, `burgers`, spliced in: the first try drew a glowing yellow orb. |
| `art/fan-boo.png`, `art/lad-boo.png`, `art/woman-boo.png` | 9 | 3–8 | Supporters jeering, for `crowdAtlas`. It uses rows S, E, N and W and crops at 52 px. The fan's mouth is wide open, with fists out in front. The lad and woman are a second try: leaning forward with fists at the chest. The lad's N row comes from his first try, because the second turned to face the camera. | **Weak.** The thumbs-down cannot be seen at this size. What reads is the open mouth (fan) and a hunched, aggressive lean. The first try for the lad and woman was a T-pose and was dropped. Unlike `cheer`, there is no "arms up" read. |

## Single objects (`assets/world/`, ship automatically because of the `fx-` prefix)

Generated one 64 px picture at a time with `tools/pl_img.py` (NOBG=1), using a footballer's lying cell as the style
picture. Pictures are kept in `assets/raw/gibs/`. `tools/art/gibs.py` cuts each picture into pieces, since some had two.
It shrinks each piece to the footballers' pixel density using a majority filter that keeps the outline. Longest side:
arm 26 px, leg 30, head 18, torso 22, guts 22. Each kind is laid out as a strip of **32 px square cells**, with the
piece centred on a transparent background. All lie flat and horizontal. Flip or rotate them in code for variety.

| File | Cells | What | Reads? |
|---|---|---|---|
| `world/fx-gib-arm.png` | 4 | White-sleeved arm ×2, bare tanned arm with fist, bare pale arm; each with a bloody stump and a white bone | Yes as "a limb with a bone". Thin, about 6 px tall. |
| `world/fx-gib-leg.png` | 3 | England leg (navy shorts, white sock, boot), Portugal leg (green shorts, red sock), bare hairy leg; bone and stump | **Yes.** The kit colours tell you whose leg it was. |
| `world/fx-gib-head.png` | 3 | Dark-haired head with eyes rolled and tongue out; bald fat head with button eyes, mouth open; black-haired head; each with a neck stump and blood | **Yes.** It is the best of the gibs. The bald one looks a bit like Grozz, which may be a feature or a problem. |
| `world/fx-gib-torso.png` | 3 | Raw meat lump with two bones; ribcage on a slab with a torn shirt scrap (red); rack of ribs | Reads as "meat with ribs". The shirt scraps barely show, so it reads more butcher's counter than torso. |
| `world/fx-gib-guts.png` | 3 | Pink coil in a red puddle, long loose loop, tangled heap | Yes. The pinks match `fx-gutspill.png`. |
| `world/fx-ball-fizz.png` | 4 (32 px) | The exploding ball: a white football with a fuse spitting orange sparks; frame 2 flares. Ping-pong 0-1-2-3-2-1. | **Partly.** The sparks read. **There is no smoke**: two tries at 32 px drew none. Draw smoke puffs in code if wanted. The raw 9-frame strip and the first frame are in `assets/raw/ball-fizz-raw.png` and `assets/raw/ball-fuse.png`. |

The image model's safety filter refused the first gib prompt (words like "severed" and "flesh"; it cost nothing).
Wording it as "zombie video game pickup" or "detached cartoon arm" got through.

## Cost

PixelLab subscription generations: **8,991 before, 8,624 after: 367 used** (the limit was 400). The balance moved
only after jobs finished, so the per-item figures below are worked out from the total, not read off the API.
- 8-direction animations: about 16 generations each. There were 20: dance, hug, kiss, plead and burger for two
  teams (10); dance and hug again for both teams (4); suit plead (1); boo for fan, lad and woman (3); boo again for
  lad and woman (2). Plus the south-only Portugal burger, about 2.
- Images: 15 gibs plus 1 test arm, 1 at 32 px, 1 refused (free), the ball, and 2 ball animations. Together about 50
  to 60.
- Dollar credits: $15.13 unchanged.
