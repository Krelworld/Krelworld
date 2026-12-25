"""The Short's cover, 9:16, a sticker callout (format 13 in THUMBNAILS.md):  python3 episodes/27-salish-sundays/thumb.py [preview.png]
One red tag with the odd fact, in the shop at night. Nobody is drawn: the pig holds the camera."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP.parent), str(EP.parent.parent)]
from thumbs_b import *
def cover():
    im = grade(raw('26-salish/aisle_00.png', (230, 20, 410, 340)), '#8fb0ff', 1.25, .12).resize((2160, 3840), 0); b = np.asarray(im).astype(np.float32); y = np.arange(3840)[:, None, None]; k = np.clip(.3 + (y - 1700) / 800, .3, 1); im = Image.fromarray((b * k).astype(np.uint8))
    put(im, sprite('26-salish/host_b_00.png', 1), 1080, 3250, 22, 12); word(im, 1080, 720, 'SUNDAYS', 1750, CREAM, tall=400, line=26); word(im, 1080, 1220, 'ONLY', 1300, '#ffd23f', tall=420, line=26, plate=RED, tilt=-4); return im
if __name__ == "__main__":
    (EP / "exports").mkdir(exist_ok=True); im = cover(); p = EP / "exports/salish-sundays-thumbnail.png"; im.quantize(256, dither=0).save(p, optimize=True); print(p.name, im.size, round(p.stat().st_size / 1e6, 2), "MB")
    if len(sys.argv) > 1: o = Image.new("RGB", (760, 660), "#0f0f0f"); o.paste(im.resize((360, 640), Image.LANCZOS), (10, 10)); o.paste(im.resize((360, 640), Image.LANCZOS).crop((0, 50, 360, 590)), (390, 10)); o.paste(im.resize((110, 196), Image.LANCZOS), (390, 440)); o.save(sys.argv[1])
