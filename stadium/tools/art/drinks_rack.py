"""The lads' drinks bottles under the filler, at the far end of each pipe (owner, 4 Dec: "it is filling the lads'
drinks bottles, from above"). PixelLab drew the rack (tools/pl_img.py) and animated it filling with white liquid
(tools/pl_anim.py -> assets/raw/drinks-rack-fill.png, 17 frames of 96 px). Here the liquid is lifted off as whatever
got brighter and nearly white since the first frame, and painted back in each thing's colour:
assets/world/fx-drinks-rack.png, one row a thing (the order of TOKENS in scheme_special.ts), frames across.
Usage: python3 tools/art/drinks_rack.py"""
import os
from PIL import Image
ROOT = os.path.join(os.path.dirname(__file__), "..", "..")
CELL = 96
COLS = [(216, 52, 36), (122, 74, 196), (40, 190, 184), (140, 200, 255), (112, 72, 30), (150, 116, 40)]
im = Image.open(os.path.join(ROOT, "assets", "raw", "drinks-rack-fill.png")).convert("RGBA"); n = im.width // CELL
base = im.crop((0, 0, CELL, CELL)); bp = base.load()
out = Image.new("RGBA", (CELL * n, CELL * len(COLS)))
for i in range(n):
    f = im.crop((i * CELL, 0, (i + 1) * CELL, CELL)).load(); m = {}
    for y in range(21, 80):
        for x in range(CELL):
            r, g, b, a = f[x, y]; r0, g0, b0, a0 = bp[x, y]
            if a < 128: continue
            d = abs(r - r0) + abs(g - g0) + abs(b - b0) + (255 if a0 < 128 else 0); lum = (r * 3 + g * 6 + b) // 10
            if d > 40 and lum > 190: m[(x, y)] = 200 + (lum - 190) * 55 // 65
    # The streams are a pixel wide: two, so they read on a phone.
    for (x, y), v in list(m.items()):
        if y < 42 and (x + 1, y) not in m: m[(x + 1, y)] = v - 30
    for k, col in enumerate(COLS):
        fr = base.copy(); fp = fr.load()
        for (x, y), v in m.items(): fp[x, y] = (col[0] * v // 255, col[1] * v // 255, col[2] * v // 255, 255)
        out.alpha_composite(fr, (i * CELL, k * CELL))
out.save(os.path.join(ROOT, "assets", "world", "fx-drinks-rack.png")); print("drinks-rack", out.size, n, "frames")
