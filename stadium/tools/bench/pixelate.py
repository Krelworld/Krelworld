#!/usr/bin/env python3
"""Bring Blender renders (render_sprites.py) down to the game's pixel density and pack sheets.

  pixelate.py <render dir> <out dir> [--colors 40] [--outline 1] [--raw]

Each frame: downscaled by area (premultiplied alpha) to the cell size, alpha cut hard at one half,
a slight lift in contrast, colours reduced to one palette shared by every sheet of the character
(so frames do not shimmer), and a one-pixel outline in a darkened copy of the colour inside it
(the PixelLab cast's look). --raw skips palette and outline, for comparison.
Writes <name>-<sheet>.png in the game's layout and sizes.json.
"""
import json, os, sys, argparse
from PIL import Image, ImageEnhance
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("src"); ap.add_argument("out")
ap.add_argument("--colors", type=int, default=40)
ap.add_argument("--outline", type=int, default=1)
ap.add_argument("--raw", action="store_true")
ap.add_argument("--hard", action="store_true", help="the cast's look: sharpen before reducing, stronger contrast, a near-black outline")
ap.add_argument("--lift", type=float, default=1.0, help="brighten (mid-tones) by this much")
ap.add_argument("--name")
ap.add_argument("--dirshift", type=int, default=0, help="the render's direction k is sheet direction k - dirshift (a model that faced the wrong way)")
ap.add_argument("--heads", help="a heads strip from heads.py: stamp the drawn head on each frame where the render's head was")
ap.add_argument("--headk", type=float, default=1.0, help="scale the stamped heads")
ap.add_argument("--headdy", type=float, default=4.0, help="pixels below the skull's base joint where the drawn head's collar sits")
ap.add_argument("--scale", type=float, default=1.0, help="shrink or grow about the feet (to match the cast's size on screen)")
a = ap.parse_args()
man = json.load(open(os.path.join(a.src, "manifest.json")))
C = man["cell"]; name = a.name or man["name"]
os.makedirs(a.out, exist_ok=True)


def scaled(p):
    im = Image.open(p).convert("RGBA")
    if abs(a.scale - 1) < 1e-3: return im
    W = im.width; s = W // C; fx, fy = W / 2, man["feet"] * s
    nw = round(W * a.scale)
    r = im.resize((nw, nw), Image.LANCZOS)
    out = Image.new("RGBA", (W, W))
    out.alpha_composite(r, (round(fx - fx * a.scale), round(fy - fy * a.scale))) if a.scale <= 1 else out.alpha_composite(r.crop((round(fx * a.scale - fx), round(fy * a.scale - fy), round(fx * a.scale - fx) + W, round(fy * a.scale - fy) + W)))
    return out


def down(p):
    im = np.asarray(scaled(p)).astype(np.float32) / 255
    s = im.shape[0] // C
    rgb, al = im[..., :3] * im[..., 3:], im[..., 3:]
    rgb = rgb.reshape(C, s, C, s, 3).mean((1, 3)); al = al.reshape(C, s, C, s, 1).mean((1, 3))
    rgb = np.where(al > 1e-4, rgb / np.maximum(al, 1e-4), 0)
    alpha = (al[..., 0] >= 0.5).astype(np.float32)
    out = np.dstack([np.clip(rgb, 0, 1), alpha])
    return Image.fromarray((out * 255).astype(np.uint8), "RGBA")


frames = {}
for sheet, info in man["sheets"].items():
    for di, i, p in info["files"]:
        im = down(p)
        if not a.raw:
            rgb = im.convert("RGB")
            if a.lift != 1: rgb = rgb.point(lambda v: int(255 * (v / 255) ** (1 / a.lift)))
            rgb = ImageEnhance.Contrast(rgb).enhance(1.25 if a.hard else 1.12)
            rgb = ImageEnhance.Color(rgb).enhance(1.1 if a.hard else 1.05)
            if a.hard: rgb = ImageEnhance.Sharpness(rgb).enhance(2.2)
            im = Image.merge("RGBA", (*rgb.split(), im.split()[3]))
        frames[(sheet, di, i)] = im

if not a.raw:
    # One palette for the whole character: quantise a montage of every frame.
    allf = list(frames.values())
    mont = Image.new("RGB", (C * len(allf), C))
    for j, im in enumerate(allf):
        bg = Image.new("RGB", (C, C)); bg.paste(im, (0, 0), im); mont.paste(bg, (j * C, 0))
    # Only the figure's pixels count towards the palette.
    mask = np.concatenate([np.asarray(im)[..., 3] > 0 for im in allf], axis=1)
    px = np.asarray(mont)[mask]
    pal_img = Image.fromarray(px.reshape(1, -1, 3).astype(np.uint8), "RGB").quantize(a.colors, method=Image.Quantize.MEDIANCUT)
    for k, im in frames.items():
        q = im.convert("RGB").quantize(palette=pal_img, dither=Image.Dither.NONE).convert("RGB")
        q = np.asarray(q).copy(); al = np.asarray(im)[..., 3].copy()
        if a.outline:
            op = al > 0
            # Outline: transparent pixels touching the figure get a dark copy of their neighbour.
            ring = np.zeros_like(op)
            col = np.zeros_like(q, dtype=np.float32); cnt = np.zeros(op.shape, np.float32)
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                sh = np.roll(np.roll(op, dy, 0), dx, 1); shc = np.roll(np.roll(q, dy, 0), dx, 1)
                add = sh & ~op; ring |= add
                col[add] += shc[add]; cnt[add] += 1
            col = col / np.maximum(cnt, 1)[..., None]
            ko = 0.12 if a.hard else 0.28
            q[ring] = (col[ring] * ko + np.array([12, 10, 14]) * (1 - ko)).astype(np.uint8)
            al = np.where(ring, 255, al)
        frames[k] = Image.fromarray(np.dstack([q, al]).astype(np.uint8), "RGBA")

if a.heads:
    import math
    strip = Image.open(a.heads).convert("RGBA"); hj = json.load(open(a.heads.replace(".png", ".json")))
    cw, ch = hj["cw"], hj["ch"]
    fx, fy = C / 2, man["feet"]
    def sc(p): return (fx + (p[0] - fx) * a.scale, fy + (p[1] - fy) * a.scale)
    for (sheet, di, i), im in list(frames.items()):
        h = man.get("heads", {}).get(f"{sheet}_{di}_{i}")
        if not h: continue
        base, top = sc(h["base"]), sc(h["top"])
        d = (h["dir"] + a.dirshift) % 8
        # Lean: the skull's line on screen (base to crown) against the vertical.
        ang = math.degrees(math.atan2(top[0] - base[0], base[1] - top[1]))
        if h.get("up", 1) < 0.45:
            # Lying down: the skull is flat even if it looks upright from up here (pointing at the camera
            # or away); lay the head down towards whichever side its crown is, and show the crown.
            ang = 90 if top[0] >= base[0] else -90
            if abs(top[0] - base[0]) < 2: d = 4
        head = strip.crop((d * cw, 0, d * cw + cw, ch))
        ax, ay = hj["heads"][d]["ax"], hj["heads"][d]["ay"]
        if a.headk != 1:
            head = head.resize((round(cw * a.headk), round(ch * a.headk)), Image.NEAREST); ax *= a.headk; ay *= a.headk
        px_, py_ = base[0], base[1] + a.headdy * a.scale
        if abs(ang) > 18:
            # Turn the head about its collar point (towards which way he leans), in steps so it stays crisp.
            q = round(ang / 15) * 15
            big = Image.new("RGBA", (head.width * 3, head.height * 3)); ox, oy = head.width * 1.5 - ax, head.height * 1.5 - ay
            big.alpha_composite(head, (round(ox), round(oy)))
            head = big.rotate(-q, resample=Image.NEAREST, center=(head.width * 1.5, head.height * 1.5)); ax, ay = head.width / 2, head.height / 2
        out = im.copy(); out.alpha_composite(head, (round(px_ - ax), round(py_ - ay)))
        frames[(sheet, di, i)] = out

sizes = {}
for sheet, info in man["sheets"].items():
    n = info["frames"]
    dirs = sorted({di for di, _, _ in info["files"]})
    if sheet == "rot":
        sh = Image.new("RGBA", (C * 8, C))
        for di in dirs: sh.paste(frames[(sheet, (di + a.dirshift) % 8, 0)], (di * C, 0))
    else:
        sh = Image.new("RGBA", (C * n, C * 8))
        for di in dirs:
            for i in range(n): sh.paste(frames[(sheet, (di + a.dirshift) % 8, i)], (i * C, di * C))
    f = os.path.join(a.out, f"{name}-{sheet}.png"); sh.save(f, optimize=True)
    sizes[sheet] = os.path.getsize(f)
json.dump(sizes, open(os.path.join(a.out, "sizes.json"), "w"))
print(name, sizes)
