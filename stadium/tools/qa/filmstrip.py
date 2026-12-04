#!/usr/bin/env python3
"""Cut strips out of a filmed session (session.cjs with "film": true): for a game tick, the film frames round it, side
by side, so that something too quick for a still can be judged (a punch, a stamp).
  python3 tools/qa/filmstrip.py qa-out/fight-film-3d NAME:TICK[:BEFORE:AFTER] ...   -> qa-out/.../strips/NAME.png
BEFORE and AFTER are in film frames (default 2 and 9). Each frame is labelled with its time from the tick, in seconds."""
import json, os, sys
from PIL import Image, ImageDraw
d = sys.argv[1]; T = json.load(open(os.path.join(d, "timeline.json"))); fps = T["fps"]; tl = [x for x in T["timeline"] if x["tick"] >= 0]
def ms_of(tick):
    for a, b in zip(tl, tl[1:]):
        if a["tick"] <= tick <= b["tick"] and b["tick"] > a["tick"]: return a["ms"] + (b["ms"] - a["ms"]) * (tick - a["tick"]) / (b["tick"] - a["tick"])
    return tl[-1]["ms"]
os.makedirs(os.path.join(d, "strips"), exist_ok=True)
n = len(os.listdir(os.path.join(d, "film")))
for spec in sys.argv[2:]:
    p = spec.split(":"); name, tick = p[0], int(p[1]); before = int(p[2]) if len(p) > 2 else 2; after = int(p[3]) if len(p) > 3 else 9
    f0 = round(ms_of(tick) / 1000 * fps) + 1 + int(os.environ.get("FILM_SHIFT", "0"))
    ims = []
    for k in range(-before, after + 1):
        f = min(max(f0 + k, 1), n); im = Image.open(os.path.join(d, "film", f"{f:04d}.png")).convert("RGB")
        w, h = im.size; im = im.crop((0, int(h * 0.12), w, int(h * 0.80)))
        ImageDraw.Draw(im).rectangle((0, 0, 74, 16), fill=(0, 0, 0)); ImageDraw.Draw(im).text((3, 2), f"{k / fps:+.2f}s", fill=(255, 255, 0))
        ims.append(im)
    cols = 6; rows = (len(ims) + cols - 1) // cols; w, h = ims[0].size
    o = Image.new("RGB", (w * cols, h * rows), (20, 20, 20))
    for i, im in enumerate(ims): o.paste(im, ((i % cols) * w, (i // cols) * h))
    o.save(os.path.join(d, "strips", name + ".png")); print(name, "frame", f0)
