#!/usr/bin/env python3
"""Redraw a baked prop texture in pixel-art colours: palettise.py <texture.png> <colours> [<kit picture>]

With a kit picture: the texture's tones are pulled part of the way (TONE, default 0.35) to the picture's
(its mean and spread per channel, so a dark maroon bake reddens), then every texel takes the nearest of the picture's
own colours. Without one: a plain median-cut palette. No dithering either way, so edges stay hard."""
import sys
from PIL import Image
import numpy as np
tex, n, pal = sys.argv[1], int(sys.argv[2]), (sys.argv[3] if len(sys.argv) > 3 else "")
im = Image.open(tex).convert("RGB")
if not pal:
    # No picture to match: a lift in contrast and colour so the thing stands off the ground, then n colours.
    from PIL import ImageEnhance
    im = ImageEnhance.Color(ImageEnhance.Contrast(ImageEnhance.Brightness(im).enhance(1.15)).enhance(1.3)).enhance(1.35)
    im.quantize(n, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB").save(tex); sys.exit()
ref = np.asarray(Image.open(pal).convert("RGBA")).reshape(-1, 4)
ref = ref[ref[:, 3] > 128][:, :3].astype(np.float32)
a = np.asarray(im).astype(np.float32)
flat = a.reshape(-1, 3)
# Tone match (per channel mean and spread), then the picture's own colours.
import os
k = float(os.environ.get("TONE", "0.35"))   # how far towards the picture's tones (1 = all the way: washes out detail)
flat = flat * (1 - k) + ((flat - flat.mean(0)) / (flat.std(0) + 1e-3) * ref.std(0) + ref.mean(0)) * k
# Brightness all the way to the picture's (the bakes come out darker than the pixel art beside them).
lum = lambda c: c @ np.array([0.3, 0.59, 0.11], np.float32)
flat = flat * (lum(ref).mean() / max(1.0, lum(flat).mean()))
# Colourfulness too: scale the spread round grey to the picture's.
def sat(c): g = lum(c)[:, None]; return np.abs(c - g).mean()
g = lum(flat)[:, None]; flat = g + (flat - g) * min(2.5, sat(ref) / max(1.0, sat(flat)))
flat = np.clip(flat, 0, 255)
pim = Image.fromarray(ref.reshape(1, -1, 3).astype(np.uint8), "RGB").quantize(min(n, 256), method=Image.Quantize.MEDIANCUT)
out = Image.fromarray(flat.reshape(a.shape).astype(np.uint8), "RGB").quantize(palette=pim, dither=Image.Dither.NONE).convert("RGB")
out.save(tex)
