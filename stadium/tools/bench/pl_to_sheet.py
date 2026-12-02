#!/usr/bin/env python3
"""Bring PixelLab skeleton-redraw frames (pl_skeleton.py, drawn at 2x on the reference's canvas) to the game's
cell: feet on the foot row, the figure the cast's height, then the pixel pass.

  pl_to_sheet.py <pl dir> <sheet> <dirs> <ref rot sheet> <ref cell> <out dir> [--height 61] [--name grozzm]

Writes a render_sprites-style folder (frames at 2x plus manifest.json) under <out dir>/r and runs
pixelate.py on it, so the sheets land in <out dir> in the game's layout.
"""
import json, os, sys, argparse, subprocess
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument("pl"); ap.add_argument("sheet"); ap.add_argument("dirs"); ap.add_argument("ref"); ap.add_argument("cell", type=int); ap.add_argument("out")
ap.add_argument("--height", type=float, default=61); ap.add_argument("--name", default="grozzm"); ap.add_argument("--colors", type=int, default=48)
ap.add_argument("--feet", type=int, default=73); ap.add_argument("--C", type=int, default=88)
a = ap.parse_args()
dirs = [int(d) for d in a.dirs.split(",")]
ref = Image.open(a.ref).convert("RGBA"); R = a.cell; C = a.C; ss = R // C
rd = os.path.join(a.out, "r"); os.makedirs(os.path.join(rd, "_f"), exist_ok=True)
man = {"name": a.name, "cell": C, "feet": a.feet, "sheets": {}}
for sheet in ("rot", a.sheet):
    files = []
    for d in dirs:
        rb = ref.crop((d * R, 0, d * R + R, R)).getbbox()
        dx, dy = R / 2 - (rb[0] + rb[2]) / 2, a.feet * ss - rb[3]
        n = 1 if sheet == "rot" else len([f for f in os.listdir(a.pl) if f.startswith(f"{a.sheet}_{d}_")])
        for i in range(n):
            src = ref.crop((d * R, 0, d * R + R, R)) if sheet == "rot" else Image.open(os.path.join(a.pl, f"{a.sheet}_{d}_{i}.png")).convert("RGBA")
            im = Image.new("RGBA", (R, R)); im.alpha_composite(src, (round(dx), round(dy)))
            p = os.path.join(rd, "_f", f"{sheet}_{d}_{i}.png"); im.save(p); files.append((d, i, p))
    man["sheets"][sheet] = {"frames": n, "files": files}
# The cast's height: scale about the feet so the standing figure is --height pixels tall.
rb = ref.crop((0, 0, R, R)).getbbox()
k = a.height / ((rb[3] - rb[1]) / ss)
json.dump(man, open(os.path.join(rd, "manifest.json"), "w"))
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "pixelate.py"), rd, a.out,
                "--colors", str(a.colors), "--scale", f"{k:.3f}"], check=True)
print("scale", round(k, 3))
