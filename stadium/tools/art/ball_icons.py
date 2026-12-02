#!/usr/bin/env python3
"""Draws the ball works' icons (assets/icons/*.png, 48 px, the same chunky look as the rest): the four
official experimental balls and the giant horseshoe magnet, flat shapes at 24 px doubled up, then a dark
one-pixel outline round the lot. Drawn in code; nothing generated.
   python3 tools/art/ball_icons.py
"""
from PIL import Image, ImageDraw
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "icons")
DARK = (22, 19, 15, 255)
WHITE = (250, 250, 246, 255)

def finish(im):
    big = im.resize((48, 48), Image.NEAREST)
    px = big.load()
    out = big.copy(); op = out.load()
    for y in range(48):
        for x in range(48):
            if px[x, y][3]:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < 48 and 0 <= ny < 48 and px[nx, ny][3]:
                    op[x, y] = DARK
                    break
    return out

def canvas():
    im = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im)

def shine(d, x=8, y=8):
    d.rectangle((x, y, x + 1, y + 1), fill=(255, 255, 255, 150))

def ball_exploding():
    im, d = canvas()
    d.ellipse((3, 6, 20, 23), fill=(28, 28, 28, 255))               # the ball, black
    d.ellipse((5, 8, 11, 14), fill=(62, 62, 62, 255))               # its dull shine
    shine(d, 7, 10)
    d.rectangle((14, 5, 16, 7), fill=(90, 90, 90, 255))             # the fuse's collar
    d.line((15, 5, 16, 3, 18, 2), fill=(170, 150, 110, 255), width=1)  # the fuse
    d.point((19, 1), fill=(255, 226, 74, 255)); d.point((20, 2), fill=(255, 255, 255, 255)); d.point((18, 0), fill=(255, 176, 42, 255)); d.point((21, 0), fill=(255, 226, 74, 255))
    d.rectangle((7, 19, 9, 19), fill=(200, 16, 46, 255))            # a red stencilled warning nobody reads
    return finish(im)

def ball_magnetic():
    im, d = canvas()
    d.pieslice((3, 4, 20, 21), 90, 270, fill=(200, 16, 46, 255))    # red half
    d.pieslice((3, 4, 20, 21), -90, 90, fill=(27, 79, 216, 255))    # blue half
    d.rectangle((3, 11, 20, 13), fill=(169, 175, 182, 255))         # the steel band
    d.rectangle((3, 11, 20, 11), fill=(210, 214, 220, 255))
    shine(d, 7, 7)
    for x, y in ((1, 5), (0, 9), (22, 6), (23, 10), (21, 18)):      # what comes off it
        d.point((x, y), fill=(138, 200, 255, 255))
    return finish(im)

def ball_decoy():
    im, d = canvas()
    d.ellipse((3, 4, 20, 21), fill=(255, 122, 26, 255))             # hi-vis orange
    for box in ((10, 10, 13, 13), (5, 7, 7, 9), (16, 7, 18, 9), (6, 16, 8, 18), (15, 16, 17, 18)):
        d.ellipse(box, fill=(21, 23, 26, 255))                      # black panels
    d.rectangle((9, 5, 14, 5), fill=(255, 190, 120, 255))
    shine(d, 7, 6)
    return finish(im)

def ball_chocolate():
    im, d = canvas()
    d.ellipse((2, 3, 21, 22), fill=(90, 52, 24, 255))               # the chocolate
    d.ellipse((4, 5, 12, 12), fill=(122, 74, 36, 255))
    d.polygon([(2, 12), (21, 12), (19, 17), (16, 15), (13, 18), (10, 15), (7, 18), (4, 15)], fill=(216, 176, 64, 255))  # the torn foil
    d.rectangle((2, 12, 21, 12), fill=(240, 210, 110, 255))
    d.ellipse((16, 2, 23, 8), fill=(0, 0, 0, 0))                    # somebody's had a bite
    shine(d, 6, 7)
    return finish(im)

def magnet():
    im, d = canvas()
    red = (200, 16, 46, 255)
    d.rectangle((4, 4, 8, 14), fill=red); d.rectangle((15, 4, 19, 14), fill=red)   # the legs
    d.pieslice((4, 7, 19, 22), 0, 180, fill=red)                                  # the bend
    d.pieslice((9, 12, 14, 17), 0, 180, fill=(0, 0, 0, 0))
    d.rectangle((9, 7, 14, 14), fill=(0, 0, 0, 0))
    d.rectangle((4, 1, 8, 4), fill=WHITE); d.rectangle((15, 1, 19, 4), fill=WHITE)  # white tips
    d.rectangle((5, 5, 5, 13), fill=(240, 80, 90, 255))
    return finish(im)

if __name__ == "__main__":
    for name, fn in (("ball_exploding", ball_exploding), ("ball_magnetic", ball_magnetic), ("ball_decoy", ball_decoy), ("ball_chocolate", ball_chocolate), ("magnet", magnet)):
        fn().save(os.path.join(OUT, f"{name}.png"))
        print("wrote", name)
