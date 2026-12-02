#!/usr/bin/env python3
"""Cut a character's drawn heads (eight directions) out of a PixelLab standing sheet, for stamping on
bodies rendered from 3D (pixelate.py --heads).

  heads.py <rot sheet> <cell> <out.png> [--down 2] [--bald]

The head is everything above the shirt's collar line (the first row, from the top, that is mostly shirt:
near-white or navy). Writes one strip of eight cells (S, SE, E, NE, N, NW, W, SW) and heads.json with each
head's anchor: the middle of the collar line, where it meets the neck.
--down n shrinks an HD sheet by n (area average, then hard alpha and a sharpen).
"""
import sys, json, argparse, colorsys
from PIL import Image, ImageFilter
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("sheet"); ap.add_argument("cell", type=int); ap.add_argument("out")
ap.add_argument("--down", type=int, default=1)
a = ap.parse_args()
im = Image.open(a.sheet).convert("RGBA"); C = a.cell
heads, info = [], []
for d in range(8):
    c = im.crop((d * C, 0, d * C + C, C))
    px = np.asarray(c).astype(int)
    al = px[..., 3] > 100
    ys = np.where(al.any(1))[0]; top, bot = ys[0], ys[-1]
    def shirt(p):
        r, g, b = p[:3] / 255
        h, l, s = colorsys.rgb_to_hls(r, g, b)
        return (l > 0.62 and s < 0.3) or (0.55 < h < 0.72 and l < 0.35 and s > 0.25)
    collar = bot
    for y in range(top + 4, bot):
        row = [x for x in range(C) if al[y, x]]
        if not row: continue
        if sum(shirt(px[y, x]) for x in row) > 0.45 * len(row): collar = y; break
    collar = min(collar, top + round(0.3 * (bot - top)))  # never more than the top of the figure
    head = c.crop((0, top, C, collar))
    # Shirt showing beside the neck (the shoulders) is the body's business, not the head's.
    hp = np.asarray(head).copy()
    for y in range(hp.shape[0]):
        for x in range(hp.shape[1]):
            if hp[y, x, 3] > 100 and y > hp.shape[0] * 0.45 and shirt(hp[y, x].astype(int)): hp[y, x, 3] = 0
    # Keep only the largest piece (the head); collar scraps beside it go.
    seen = np.zeros(hp.shape[:2], bool); best = []
    for y0 in range(hp.shape[0]):
        for x0 in range(hp.shape[1]):
            if hp[y0, x0, 3] <= 100 or seen[y0, x0]: continue
            comp, st = [], [(y0, x0)]; seen[y0, x0] = True
            while st:
                y, x = st.pop(); comp.append((y, x))
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < hp.shape[0] and 0 <= xx < hp.shape[1] and not seen[yy, xx] and hp[yy, xx, 3] > 100:
                        seen[yy, xx] = True; st.append((yy, xx))
            if len(comp) > len(best): best = comp
    keep = np.zeros(hp.shape[:2], bool)
    for y, x in best: keep[y, x] = True
    hp[~keep, 3] = 0
    head = Image.fromarray(hp, "RGBA")
    hal = np.asarray(head)[..., 3] > 100
    xs = np.where(hal.any(0))[0]
    head = head.crop((xs[0], 0, xs[-1] + 1, head.height))
    if a.down > 1:
        w, h = head.size
        arr = np.asarray(head).astype(np.float32) / 255
        pad_w, pad_h = (-w) % a.down, (-h) % a.down
        arr = np.pad(arr, ((pad_h, 0), (0, pad_w), (0, 0)))
        H, W = arr.shape[0] // a.down, arr.shape[1] // a.down
        rgb = (arr[..., :3] * arr[..., 3:]).reshape(H, a.down, W, a.down, 3).mean((1, 3))
        al2 = arr[..., 3:].reshape(H, a.down, W, a.down, 1).mean((1, 3))
        rgb = np.where(al2 > 1e-4, rgb / np.maximum(al2, 1e-4), 0)
        head = Image.fromarray((np.dstack([rgb, (al2[..., 0] > 0.45)]) * 255).astype(np.uint8), "RGBA")
        rgb = head.convert("RGB").filter(ImageFilter.UnsharpMask(1, 120, 2))
        head = Image.merge("RGBA", (*rgb.split(), head.split()[3]))
    heads.append(head)
    info.append({"w": head.width, "h": head.height})
Wc = max(h.width for h in heads) + 2; Hc = max(h.height for h in heads) + 2
strip = Image.new("RGBA", (Wc * 8, Hc))
for d, h in enumerate(heads):
    x = (Wc - h.width) // 2; y = Hc - h.height
    strip.alpha_composite(h, (d * Wc + x, y))
    info[d].update({"ax": x + h.width / 2, "ay": Hc})
strip.save(a.out)
json.dump({"cw": Wc, "ch": Hc, "heads": info}, open(a.out.replace(".png", ".json"), "w"), indent=1)
print(a.out, Wc, Hc, [i["h"] for i in info])
