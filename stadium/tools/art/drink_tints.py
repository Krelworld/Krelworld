#!/usr/bin/env python3
"""The bottle a footballer drinks from, in the colour of what went down the pipe (critic, 4 Dec: "the captain drinks
from a clean pale bottle while the crate behind him is full of brown ones").

Reads assets/art/<team>-drink.png (PixelLab, 9 frames by 8 directions) and writes <team>-drinkbrown.png,
-drinkred.png, -drinkpurple.png and -drinkteal.png: the same frames with the bottle repainted. The bottle is found as
the blue (or lime) pixels that are not there in the first frame of that direction (his kit's own blue stays), and the
white and yellow of it right beside them where his standing pose has no white.

    python3 tools/art/drink_tints.py
"""
import colorsys
from pathlib import Path
from PIL import Image

ART = Path(__file__).resolve().parents[2] / "assets" / "art"
FRAMES, DIRS = 9, 8
TINTS = {"brown": (104, 66, 28), "red": (216, 52, 36), "purple": (122, 74, 196), "teal": (40, 190, 184), "white": (246, 246, 242)}


def hsv(p):
    return colorsys.rgb_to_hsv(p[0] / 255, p[1] / 255, p[2] / 255)


WIDE = False


def blue(p):
    if p[3] < 128: return False
    h, s, v = hsv(p)
    # England's bottle is bright blue with a yellow label (and his white shirt shades to pale blue, which is not
    # bottle); Portugal's is pale blue from the front and lime from the side.
    if not WIDE: return 0.50 <= h <= 0.65 and s > 0.35 and v > 0.55
    return (0.45 <= h <= 0.65 and s > 0.15 and v > 0.6) or (0.14 <= h <= 0.30 and s > 0.45 and v > 0.7)


def pale(p):
    if p[3] < 128: return False
    h, s, v = hsv(p)
    return (v > 0.78 and s < 0.22) or (0.06 <= h <= 0.17 and s > 0.4 and v > 0.7)


def shade(col, v, k=1.0):
    return tuple(max(0, min(255, round(c * (0.55 + 0.6 * v) * k))) for c in col)


def bottle(im, fw, fh):
    """The bottle's pixels: {(x, y): 'liquid' | 'body'}."""
    px, out = im.load(), {}
    for d in range(DIRS):
        y0 = d * fh
        base_blue = {(x, y) for y in range(fh) for x in range(fw) if blue(px[x, y0 + y])}
        base_pale = {(x, y) for y in range(fh) for x in range(fw) if pale(px[x, y0 + y])}
        near = lambda s, x, y, r: any((x + i, y + j) in s for i in range(-r, r + 1) for j in range(-r, r + 1))
        for f in range(1, FRAMES):
            x0 = f * fw
            liquid = {(x, y) for y in range(fh) for x in range(fw) if blue(px[x0 + x, y0 + y]) and not near(base_blue, x, y, 1 if WIDE else 3)}
            if len(liquid) < 2: continue
            body = {(x, y) for y in range(fh) for x in range(fw) if (x, y) not in liquid and pale(px[x0 + x, y0 + y]) and near(liquid, x, y, 1) and not near(base_pale, x, y, 1)}
            for (x, y) in liquid: out[(x0 + x, y0 + y)] = "liquid"
            for (x, y) in body: out[(x0 + x, y0 + y)] = "body"
    return out


def main():
    global WIDE
    for team in ("england", "portugal"):
        WIDE = team == "portugal"
        src = Image.open(ART / f"{team}-drink.png").convert("RGBA")
        fw, fh = src.size[0] // FRAMES, src.size[1] // DIRS
        found = bottle(src, fw, fh)
        for name, col in TINTS.items():
            im = src.copy(); px = im.load()
            for (x, y), what in found.items():
                p = px[x, y]; v = hsv(p)[2]
                px[x, y] = (*shade(col, v, 1.0 if what == "liquid" else 1.25), p[3])
            im.save(ART / f"{team}-drink{name}.png", optimize=True)
        print(team, len(found), "bottle pixels")


if __name__ == "__main__":
    main()
