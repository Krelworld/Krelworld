"""The bedroom's two people (the evening after the match), drawn by hand as pixel art: no generator would make them.
Writes assets/scenes/bed_parts.png, a sheet of 64 x 64 cells, one part to a cell, which evening.ts puts together
and moves (the bed going is motion, not a picture). Seen from above and from the foot of the bed, head of the bed
at the top.   python3 tools/bed_art.py [preview.png]

Cells, left to right, top row then second row (PARTS in evening.ts keeps the same order):
  0 officer's legs, trousers and pants round his ankles, boots on (pivot: hips, 32,6)
  1 officer's arse (pivot 32,32)
  2 officer's back and arms (pivot: waist, 32,46)
  3 officer's head from behind, helmet on (pivot: neck, 32,44)
  4 officer's head turned to look over his shoulder (same pivot)
  5 her head, mouth shut (pivot 32,40)      6 her head, mouth open
  7 her thigh (pivot: hip, 8,32; drawn for her left leg, on the right of the picture)
  8 her shin and foot, slipper hanging off (pivot: knee, 32,54)
  9 her arm round his back, nails in (pivot: shoulder, 10,32)
 10 her other arm flung out, a cigarette in the hand (pivot: shoulder, 54,32)
 11 a slipper (pivot 32,32)
"""
import os, sys
from PIL import Image

C = 64
OUT = (20, 9, 12, 255)
# The officer: pale. (copbare's own tones.)
SK, SK_D, SK_L, SK_DD = (245, 187, 151, 255), (225, 145, 112, 255), (252, 214, 188, 255), (200, 115, 85, 255)
# His arse: paler than the rest of him, as it would be.
AR, AR_D, AR_L, BLUSH = (250, 222, 204, 255), (228, 172, 150, 255), (255, 240, 230, 255), (240, 150, 150, 255)
HAIR = (74, 48, 36, 255)
NAVY, NAVY_L, NAVY_D = (27, 34, 58, 255), (52, 66, 110, 255), (14, 18, 34, 255)
SILVER, WHITE, GREY = (207, 214, 224, 255), (236, 236, 232, 255), (150, 150, 146, 255)
BOOT, SOLE = (22, 22, 26, 255), (88, 84, 80, 255)
# Her: the tan, the hair, the top.
TAN, TAN_D, TAN_L = (246, 142, 80, 255), (226, 96, 46, 255), (252, 176, 120, 255)
BLONDE, BLONDE_D = (232, 226, 205, 255), (182, 172, 150, 255)
PINK, PINK_D, PINK_L = (214, 89, 126, 255), (138, 40, 78, 255), (246, 157, 179, 255)
NAIL, GOLD, LIP = (255, 64, 160, 255), (240, 196, 60, 255), (190, 30, 70, 255)


def cell():
    return Image.new("RGBA", (C, C), (0, 0, 0, 0))


def px(im, x, y, col):
    x, y = int(round(x)), int(round(y))
    if 0 <= x < C and 0 <= y < C: im.putpixel((x, y), col)


def blob(im, cx, cy, rx, ry, col, shade=None, light=None):
    """A filled ellipse; its lower right in `shade`, a highlight up and left in `light`."""
    for y in range(int(cy - ry - 1), int(cy + ry + 2)):
        for x in range(int(cx - rx - 1), int(cx + rx + 2)):
            u, v = (x - cx) / rx, (y - cy) / ry
            if u * u + v * v > 1: continue
            c = col
            if shade and u * 0.55 + v * 0.85 > 0.5: c = shade
            if light and (u + 0.35) ** 2 + (v + 0.4) ** 2 < 0.12: c = light
            px(im, x, y, c)


def limb(im, x0, y0, x1, y1, r0, r1, col, shade=None):
    """A limb: blobs along a line, tapering."""
    n = int(max(abs(x1 - x0), abs(y1 - y0)) * 1.5) + 1
    for i in range(n + 1):
        k = i / n
        blob(im, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, r0 + (r1 - r0) * k, r0 + (r1 - r0) * k, col, shade)


def rect(im, x0, y0, x1, y1, col):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1): px(im, x, y, col)


def line(im, pts, col):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
        for i in range(n + 1): px(im, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, col)


def outline(im, col=OUT):
    """One dark pixel round everything, as the game's figures have."""
    src = im.copy(); a = src.load()
    for y in range(C):
        for x in range(C):
            if a[x, y][3]: continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < C and 0 <= ny < C and a[nx, ny][3]: im.putpixel((x, y), col); break
    return im


def hairs(im, spots, col=HAIR):
    for x, y in spots:
        if im.getpixel((x, y))[3]: px(im, x, y, col)


def over(base, top):
    base.alpha_composite(top); return base


# ---------------------------------------------------------------- the officer
def cop_legs():
    im = cell()
    # Thighs and calves, apart; hairy.
    limb(im, 26, 7, 21, 26, 6.2, 5, SK, SK_D); limb(im, 21, 26, 20, 43, 4.6, 3.6, SK, SK_D)
    limb(im, 38, 7, 43, 26, 6.2, 5, SK, SK_D); limb(im, 43, 26, 44, 43, 4.6, 3.6, SK, SK_D)
    hairs(im, [(19, 20), (23, 24), (18, 30), (22, 34), (20, 38), (24, 15), (45, 21), (41, 25), (46, 31), (42, 35), (44, 39), (40, 16), (21, 12), (43, 12)])
    outline(im)
    # Trousers round his ankles: a bunch at each, and the seat of them stretched between; pants on top; the belt.
    t = cell()
    blob(t, 19, 48, 9, 6.5, NAVY, NAVY_D, NAVY_L); blob(t, 45, 48, 9, 6.5, NAVY, NAVY_D, NAVY_L); blob(t, 14, 51, 4, 3, NAVY, NAVY_D); blob(t, 50, 51, 4, 3, NAVY, NAVY_D)
    rect(t, 20, 46, 44, 51, NAVY); line(t, [(22, 49), (30, 50), (34, 49), (42, 50)], NAVY_L); line(t, [(13, 46), (17, 49), (15, 52)], NAVY_L); line(t, [(48, 44), (50, 48), (47, 52)], NAVY_L); line(t, [(22, 43), (24, 47)], NAVY_D); line(t, [(41, 43), (40, 47)], NAVY_D); line(t, [(14, 51), (20, 52), (27, 51)], NAVY_D); line(t, [(37, 51), (44, 52), (50, 51)], NAVY_D)
    rect(t, 23, 44, 41, 46, WHITE); line(t, [(23, 46), (41, 46)], GREY); px(t, 27, 45, GREY); px(t, 36, 45, GREY)
    line(t, [(13, 47), (17, 45), (22, 45)], BOOT); line(t, [(42, 45), (47, 45), (51, 47)], BOOT); rect(t, 31, 47, 33, 49, SILVER)
    outline(t); over(im, t)
    # Boots: he kept them on. Soles to us.
    b = cell()
    for cx in (19, 45):
        blob(b, cx, 57, 4.4, 5.2, BOOT); blob(b, cx, 58, 3, 3.8, SOLE)
        line(b, [(cx - 2, 56), (cx + 2, 56)], BOOT); line(b, [(cx - 2, 58), (cx + 2, 58)], BOOT); line(b, [(cx - 2, 60), (cx + 2, 60)], BOOT)
    outline(b); over(im, b)
    return im


def cop_arse():
    im = cell()
    # The small of his back above it, so it joins.
    blob(im, 32, 22, 11.5, 6, SK, SK_D)
    blob(im, 24, 34, 9.5, 11, AR, AR_D, AR_L); blob(im, 40, 34, 9.5, 11, AR, AR_D, AR_L)
    outline(im)
    # The cleft, top to bottom; the hair that grows there; a spot or two; a crease under each cheek.
    line(im, [(32, 24), (32, 30), (31.6, 38), (32, 45)], OUT); line(im, [(31, 25), (30, 29)], AR_D); line(im, [(33, 25), (34, 29)], AR_D)
    hairs(im, [(31, 21), (33, 20), (32, 18), (30, 19), (34, 22), (29, 22), (35, 19), (27, 20), (37, 21), (32, 16), (30, 26), (34, 26), (33, 41), (31, 42), (30, 39), (34, 38)])
    px(im, 44, 29, (214, 60, 60, 255)); px(im, 45, 29, (255, 235, 200, 255)); px(im, 19, 40, (214, 60, 60, 255))
    line(im, [(17, 42), (21, 44), (27, 44)], AR_D); line(im, [(37, 44), (43, 44), (47, 42)], AR_D)
    # Where she has slapped it: four fingers and a palm, in red, on his left cheek.
    for i, (x, y) in enumerate(((19, 30), (21, 28), (23, 28), (25, 29))):
        line(im, [(x, y), (x + 1, y + 5)], BLUSH)
    rect(im, 21, 35, 25, 38, BLUSH); px(im, 26, 36, BLUSH); px(im, 27, 35, BLUSH)
    return im


def cop_back():
    im = cell()
    # Arms: elbows out, forearms forward, fists planted either side of her.
    limb(im, 20, 22, 11, 27, 4.2, 3.6, SK, SK_D); limb(im, 11, 27, 10, 11, 3.4, 3, SK, SK_D); blob(im, 10, 8, 3.6, 3.4, SK, SK_D)
    limb(im, 44, 22, 53, 27, 4.2, 3.6, SK, SK_D); limb(im, 53, 27, 54, 11, 3.4, 3, SK, SK_D); blob(im, 54, 8, 3.6, 3.4, SK, SK_D)
    # The back: narrow shoulders, a soft waist.
    for i in range(0, 29):
        k = i / 28
        blob(im, 32, 18 + i, 13.5 - 3.2 * k + 1.6 * (k > 0.7) * (k - 0.7) / 0.3, 3, SK, None)
    blob(im, 32, 19, 13, 4.5, SK, None, SK_L)
    outline(im)
    # Shade down his right side, the spine, the shoulder blades, hair, and where his vest stopped the sun.
    for y in range(17, 48):
        for x in range(36, 48):
            if im.getpixel((x, y)) == SK and x - 36 > (47 - y) * 0.12 + 5: px(im, x, y, SK_D)
    line(im, [(32, 20), (32, 44)], SK_D); line(im, [(25, 23), (27, 27), (26, 31)], SK_D); line(im, [(39, 23), (37, 27), (38, 31)], SK_D)
    hairs(im, [(29, 21), (35, 22), (27, 34), (36, 36), (30, 39), (34, 41), (25, 28), (40, 30), (31, 26), (33, 31), (28, 42), (37, 43), (22, 20), (42, 20)])
    hairs(im, [(9, 15), (11, 19), (55, 15), (53, 19), (14, 25), (50, 25)])
    # The collar of sunburn on his neck end.
    line(im, [(27, 16), (37, 16)], SK_DD)
    return im


def helmet(im, cx, top, tilt=0):
    """A custodian helmet from behind and above: the dome, the band, the brim, the boss on top."""
    for i in range(0, 15):
        k = i / 14
        blob(im, cx + tilt * (1 - k), top + 2 + i, 3.4 + 5.4 * (k ** 0.6), 2, NAVY, None)
    blob(im, cx, top + 17, 10.5, 3.4, NAVY, NAVY_D)
    blob(im, cx + tilt, top + 1.5, 1.8, 1.8, SILVER)


def helmet_marks(im, cx, top, tilt=0, badge=False):
    line(im, [(cx - 3 + tilt * 0.6, top + 5), (cx - 5 + tilt * 0.3, top + 10), (cx - 6, top + 14)], NAVY_L)
    line(im, [(cx - 8, top + 15), (cx + 8, top + 15)], NAVY_D)
    line(im, [(cx + tilt, top + 3), (cx + tilt * 0.4, top + 9), (cx, top + 14)], NAVY_D)
    px(im, cx + tilt, top + 1, WHITE)
    if badge:
        blob(im, cx + 5, top + 10, 2.4, 2.8, SILVER); px(im, cx + 5, top + 10, NAVY); px(im, cx + 5, top + 8, WHITE)


def cop_head():
    im = cell()
    rect(im, 28, 36, 36, 44, SK); rect(im, 34, 36, 36, 44, SK_D)          # neck
    blob(im, 32, 31, 8, 7, SK, SK_D)                                       # the back of his head
    blob(im, 23.5, 32, 2, 2.6, SK, SK_DD); blob(im, 40.5, 32, 2, 2.6, SK, SK_DD)  # ears, red
    blob(im, 32, 31, 7, 5.5, HAIR); line(im, [(27, 36), (37, 36)], HAIR)
    helmet(im, 32, 9)
    outline(im); helmet_marks(im, 32, 9)
    px(im, 23, 32, BLUSH); px(im, 41, 32, BLUSH)
    line(im, [(25, 30), (24, 35)], OUT); line(im, [(39, 30), (40, 35)], OUT)  # the strap
    return im


def cop_head_turned():
    """Looking back over his right shoulder: a profile, a moustache, a face gone red, sweat."""
    im = cell()
    rect(im, 28, 36, 36, 44, SK); rect(im, 28, 36, 30, 44, SK_D)
    blob(im, 33, 31, 8, 7, SK, None, SK_L)
    blob(im, 41.5, 32.5, 2.2, 1.8, SK)                                      # nose
    blob(im, 27, 31, 4.5, 5.5, HAIR); blob(im, 31, 32, 2, 2.6, SK, SK_DD)  # hair behind, the ear
    helmet(im, 33, 9, tilt=-1)
    outline(im); helmet_marks(im, 33, 9, tilt=-1, badge=True)
    blob(im, 36, 34, 3.4, 2.6, (240, 130, 120, 255))                        # the blush
    rect(im, 37, 29, 39, 31, WHITE); px(im, 39, 30, OUT); px(im, 38, 30, OUT); line(im, [(36, 27), (40, 28)], HAIR)   # an eye, wide; a brow, up
    rect(im, 37, 34, 42, 35, HAIR); px(im, 36, 35, HAIR); px(im, 43, 35, HAIR)  # the moustache
    line(im, [(38, 37), (41, 37)], OUT)                                     # the mouth, small
    line(im, [(35, 30), (34, 36)], OUT)                                     # the strap
    px(im, 30, 27, (160, 215, 255, 255)); px(im, 30, 28, (160, 215, 255, 255)); px(im, 44, 27, (160, 215, 255, 255)); px(im, 45, 26, WHITE)
    return im


# ---------------------------------------------------------------- her
def shez_head(open_mouth):
    im = cell()
    # The hair: scraped back, and the ponytail out across the pillow.
    limb(im, 30, 22, 19, 12, 5, 3.4, BLONDE, BLONDE_D); limb(im, 19, 12, 12, 13, 3.4, 2, BLONDE, BLONDE_D)
    blob(im, 32, 29, 9.5, 9, BLONDE, BLONDE_D)
    blob(im, 32, 33, 8, 8.5, TAN, TAN_D, TAN_L)
    blob(im, 23.5, 34, 1.6, 2.2, TAN, TAN_D); blob(im, 40.5, 34, 1.6, 2.2, TAN, TAN_D)
    outline(im)
    line(im, [(25, 27), (28, 25), (32, 24), (36, 25), (39, 27)], BLONDE_D)   # the hairline
    line(im, [(22, 16), (16, 13)], BLONDE_D); px(im, 27, 21, PINK)           # the scrunchie
    px(im, 28, 20, PINK); px(im, 28, 21, PINK_D)
    # Brows drawn on, eyes to her right (at him in the doorway), blue lids, lashes.
    line(im, [(26, 29), (30, 28)], OUT); line(im, [(34, 28), (38, 29)], OUT)
    line(im, [(27, 31), (30, 31)], (70, 130, 220, 255)); line(im, [(34, 31), (37, 31)], (70, 130, 220, 255))
    rect(im, 27, 32, 30, 33, WHITE); rect(im, 34, 32, 37, 33, WHITE)
    rect(im, 29, 32, 30, 33, OUT); rect(im, 36, 32, 37, 33, OUT)
    px(im, 26, 32, OUT); px(im, 38, 32, OUT)
    px(im, 32, 35, TAN_D); px(im, 33, 36, TAN_D)                            # the nose
    blob(im, 27, 36, 1.8, 1.2, (250, 120, 90, 255)); blob(im, 38, 36, 1.8, 1.2, (250, 120, 90, 255))
    if open_mouth:
        rect(im, 30, 38, 35, 40, (60, 10, 20, 255)); line(im, [(30, 37), (35, 37)], LIP); line(im, [(30, 41), (35, 41)], LIP); line(im, [(31, 38), (34, 38)], WHITE); px(im, 29, 38, LIP); px(im, 36, 38, LIP); px(im, 29, 40, LIP); px(im, 36, 40, LIP)
    else:
        line(im, [(30, 38), (35, 38)], LIP); line(im, [(31, 39), (34, 39)], (230, 80, 110, 255)); px(im, 36, 37, LIP)
    # Hoops.
    for cx in (22, 42):
        line(im, [(cx - 1, 36), (cx - 2, 38), (cx - 1, 40), (cx + 1, 40), (cx + 2, 38), (cx + 1, 36)], GOLD)
    return im


def shez_thigh():
    im = cell()
    limb(im, 9, 32, 34, 34, 6.6, 5.4, TAN, TAN_D); blob(im, 35, 34, 5.6, 5.6, TAN, TAN_D, TAN_L)
    outline(im)
    return im


def shez_shin():
    im = cell()
    # Knee at the bottom; a calf; a thin ankle; the foot in the air at the top, sole to us, toes spread.
    limb(im, 32, 53, 32, 44, 5.2, 5.6, TAN, TAN_D); limb(im, 32, 44, 32, 30, 5.6, 2.8, TAN, TAN_D); blob(im, 32, 54, 5.4, 5.2, TAN, TAN_D, TAN_L)
    blob(im, 31, 23, 5.2, 7, TAN_L, TAN); blob(im, 31.5, 28, 3.4, 3, TAN_L, TAN)
    for i, (x, y, r) in enumerate(((27, 15.5, 2.2), (30, 14, 1.7), (33, 14, 1.6), (35.5, 15, 1.5), (37.5, 17, 1.4))):
        blob(im, x, y, r, r, TAN_L, TAN)
    outline(im)
    line(im, [(28, 21), (31, 20), (34, 21)], TAN); line(im, [(29, 25), (33, 25)], TAN)   # the creases of the sole
    for x, y in ((27, 14), (30, 13), (33, 13), (36, 14), (38, 16)): px(im, x, y, NAIL)
    # Her knickers, leopard, round the ankle.
    k = cell()
    limb(k, 27, 32, 37, 34, 2.2, 2.2, (226, 170, 60, 255)); outline(k)
    for x, y in ((28, 32), (31, 33), (34, 34), (36, 33), (30, 34)): px(k, x, y, (60, 34, 14, 255))
    over(im, k)
    return im


def slipper():
    """Pink, fluffy, with a bobble: it comes off her foot and lands where it lands."""
    im = cell()
    blob(im, 32, 33, 6, 8, PINK, PINK_D, PINK_L); blob(im, 32, 37, 4, 3.5, PINK_D)
    blob(im, 32, 27, 3.2, 3, WHITE, GREY)
    outline(im); px(im, 29, 31, PINK_L); px(im, 35, 35, PINK_D)
    return im


def shez_arm():
    im = cell()
    limb(im, 10, 32, 30, 31, 4.2, 3.4, TAN, TAN_D); blob(im, 33, 31, 4, 3.6, TAN, TAN_D)
    outline(im)
    for y in (28, 30, 32, 34): px(im, 37, y, NAIL); px(im, 38, y, NAIL); px(im, 39, y, OUT)
    px(im, 30, 30, GOLD); px(im, 30, 32, GOLD); px(im, 30, 34, GOLD)        # bangles
    return im


def shez_arm_fag():
    im = cell()
    limb(im, 54, 32, 30, 30, 4.2, 3.4, TAN, TAN_D); blob(im, 27, 30, 4, 3.6, TAN, TAN_D)
    outline(im)
    for y in (28, 30, 32): px(im, 23, y, NAIL)
    line(im, [(15, 27), (23, 29)], WHITE); px(im, 14, 27, (255, 120, 40, 255)); px(im, 13, 27, (255, 220, 120, 255)); px(im, 24, 29, (220, 170, 90, 255))
    px(im, 33, 29, GOLD); px(im, 33, 31, GOLD); px(im, 33, 33, GOLD)
    return im


PARTS = [cop_legs, cop_arse, cop_back, cop_head, cop_head_turned, lambda: shez_head(False), lambda: shez_head(True), shez_thigh, shez_shin, shez_arm, shez_arm_fag, slipper]


def sheet():
    cols = 6; rows = (len(PARTS) + cols - 1) // cols
    s = Image.new("RGBA", (C * cols, C * rows), (0, 0, 0, 0))
    for i, f in enumerate(PARTS): s.paste(f(), ((i % cols) * C, (i // cols) * C))
    return s


if __name__ == "__main__":
    here = os.path.dirname(__file__)
    s = sheet()
    s.save(os.path.join(here, "..", "assets", "scenes", "bed_parts.png"))
    print("wrote assets/scenes/bed_parts.png", s.size)
    if len(sys.argv) > 1:
        bg = Image.new("RGBA", s.size, (196, 90, 120, 255)); bg.alpha_composite(s)
        bg.resize((s.width * 5, s.height * 5), Image.NEAREST).save(sys.argv[1])
