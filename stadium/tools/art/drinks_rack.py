"""The lads' drinks bottles under the filler, at the far end of each pipe (owner, 4 Dec: "it is filling the lads'
drinks bottles, from above"). PixelLab drew the rack (tools/pl_img.py) and animated it filling with white liquid
(tools/pl_anim.py -> assets/raw/drinks-rack-fill.png, 17 frames of 96 px). Here the liquid is lifted off as whatever
got brighter and nearly white since the first frame, and painted back in each thing's colour:
assets/world/fx-drinks-rack.png, one row a thing (the order of TOKENS in scheme_special.ts), frames across.
Usage: python3 tools/art/drinks_rack.py"""
import os, random
from PIL import Image
ROOT = os.path.join(os.path.dirname(__file__), "..", "..")
CELL = 96
COLS = [(216, 52, 36), (122, 74, 196), (40, 190, 184), (255, 255, 255), (112, 72, 30), (150, 116, 40)]
POWDER = 3  # (white, and it comes up off the bottles in a cloud: pale blue read as water. Critic, 4 Dec.)
im = Image.open(os.path.join(ROOT, "assets", "raw", "drinks-rack-fill.png")).convert("RGBA"); n = im.width // CELL
base = im.crop((0, 0, CELL, CELL)); bp = base.load()
out = Image.new("RGBA", (CELL * (n + 1), CELL * len(COLS)))  # (and one more: the bottles full, the filler stopped)
# Inside the bottles: wherever liquid shows in any frame. For the powder those are darkened first (a smoky blue-grey),
# so the white that goes in shows: white in pale bottles barely changed them (critic, 4 Dec).
inside = set()
for i in range(n):
    f = im.crop((i * CELL, 0, (i + 1) * CELL, CELL)).load()
    for y in range(44, 80):
        for x in range(CELL):
            r, g, b, a = f[x, y]; r0, g0, b0, a0 = bp[x, y]
            if a >= 128 and abs(r - r0) + abs(g - g0) + abs(b - b0) > 40 and (r * 3 + g * 6 + b) // 10 > 190: inside.add((x, y))
dark = base.copy(); dp = dark.load()
for (x, y) in inside:
    r, g, b, a = dp[x, y]; dp[x, y] = (int(r * 0.42), int(g * 0.46), int(b * 0.56), a)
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
        fr = (dark if k == POWDER else base).copy(); fp = fr.load()
        for (x, y), v in m.items(): fp[x, y] = (col[0] * v // 255, col[1] * v // 255, col[2] * v // 255, 255)
        if k == POWDER and i >= 2:
            # The cloud: puffs over the bottles' necks, more of them and higher as it fills, and a dusting left behind.
            rnd = random.Random(7 + i // 2)
            xs = sorted({x for (x, y) in m if y > 45}) or list(range(28, 68))
            for _ in range(min(i, 10) * 10):
                x = rnd.choice(xs) + rnd.randint(-3, 3); y = 44 - rnd.randint(0, 6 + min(i, 12) * 2)
                if 0 <= x < CELL - 1 and 8 <= y < CELL:
                    c = rnd.choice([(255, 255, 255, 255), (236, 240, 246, 255), (214, 220, 230, 230)])
                    for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)) if rnd.random() < 0.7 else ((0, 0),):
                        fp[x + dx, y + dy] = c
        out.alpha_composite(fr, (i * CELL, k * CELL))
        if i == n - 1:
            # Full, and nothing coming down: the last frame without its streams (and, for the powder, a dusting left).
            rest = (dark if k == POWDER else base).copy(); rp = rest.load()
            for (x, y), v in m.items():
                if y >= 44: rp[x, y] = (col[0] * v // 255, col[1] * v // 255, col[2] * v // 255, 255)
            if k == POWDER:
                rnd = random.Random(99)
                for _ in range(26):
                    x = rnd.randint(22, 74); y = rnd.choice([40, 41, 42, 43, 60, 61, 84, 85])
                    rp[x, y] = (244, 246, 250, 255)
                # A white crust round each neck: what is left of the powder.
                for (x, y) in m:
                    if 44 <= y <= 47:
                        for dx in (-1, 0, 1):
                            if 0 <= x + dx < CELL: rp[x + dx, y - 1] = (252, 252, 252, 255)
            out.alpha_composite(rest, (n * CELL, k * CELL))
# England's racks: the same rows again with the crate in their blue (rows 6 to 11). Only what is still the crate's own red
# changes, so a red tonic in the bottles stays red. (Critic, 4 Dec: England's end had a red crate.)
both = Image.new("RGBA", (out.width, out.height * 2)); both.alpha_composite(out, (0, 0))
blue = out.copy(); bl = blue.load(); bpx = base.load()
for y in range(blue.height):
    for x in range(blue.width):
        r, g, b_, a = bl[x, y]; r0, g0, b0, a0 = bpx[x % CELL, y % CELL]
        if a > 0 and (r, g, b_) == (r0, g0, b0) and r > 70 and r > g * 1.7 and r > b_ * 1.7:
            bl[x, y] = (int(r * 0.14), int(r * 0.36), min(255, int(r * 0.95)), a)
both.alpha_composite(blue, (0, out.height))
both.save(os.path.join(ROOT, "assets", "world", "fx-drinks-rack.png")); print("drinks-rack", both.size, n + 1, "frames, two sets of rows")
