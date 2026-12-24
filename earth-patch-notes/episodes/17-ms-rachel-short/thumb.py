"""The Short's cover, 9:16, a marker arrow (format 9 in THUMBNAILS.md):  python3 episodes/17-ms-rachel-short/thumb.py [preview.png]
The words ask the question the film answers. The middle 2:3 is what YouTube's grid shows, so everything sits inside it."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP.parent), str(EP.parent.parent)]
from thumbs_b import *
def cover():
    y, x = np.mgrid[0:3840, 0:2160]; k = np.clip(1 - np.hypot((x - 1080) / 1900, (y - 2300) / 2300), 0, 1)[..., None] ** 1.4; a, b = np.array(rgb('#4a2a8c'), np.float32), np.array(rgb('#130a2e'), np.float32); im = Image.fromarray((b + (a - b) * k).astype(np.uint8))
    put(im, sprite('16-ms-rachel/host_a_00.png', 0), 1000, 3080, 22, 12); arrow(im, 1750, 1560, 1250, 2020, 170); word(im, 1080, 760, 'WHY THE', 1500, CREAM, tall=330, line=24); word(im, 1080, 1140, 'HEADBAND?', 1900, '#ff5fb7', tall=330, line=24); return im
if __name__ == '__main__':
    (EP / 'exports').mkdir(exist_ok=True); im = cover(); p = EP / 'exports/ms-rachel-short-thumbnail.png'; im.quantize(256, dither=0).save(p, optimize=True); print(p.name, im.size, round(p.stat().st_size / 1e6, 2), 'MB')
    if len(sys.argv) > 1: o = Image.new('RGB', (760, 660), '#0f0f0f'); o.paste(im.resize((360, 640), Image.LANCZOS), (10, 10)); o.paste(im.resize((360, 640), Image.LANCZOS).crop((0, 50, 360, 590)), (390, 10)); o.paste(im.resize((110, 196), Image.LANCZOS), (390, 440)); o.save(sys.argv[1])
