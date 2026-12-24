"""The Short's cover, 9:16, a giant number (format 14 in THUMBNAILS.md):  python3 episodes/22-salish-mall/thumb.py [preview.png]
The number is the lower of the two reported crowd figures. Nobody is drawn: a mall, and a pig that has seen the queue."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP.parent), str(EP.parent.parent)]
from thumbs_b import *
def cover():
    im = grade(raw('11-famous-kids/mall_00.png', (230, 20, 410, 340)), '#ff9ad0', 1.2, .12).resize((2160, 3840), 0); b = np.asarray(im).astype(np.float32); y = np.arange(3840)[:, None, None]; k = np.clip(.28 + (y - 1750) / 700, .28, 1) * np.clip(1.25 - (y - 2700) / 2400, .55, 1); im = Image.fromarray((b * k).astype(np.uint8))
    put(im, sprite('11-famous-kids/pig_a_00.png', 2), 1080, 3250, 22, 12); word(im, 1080, 620, '30,000', 1900, '#ffffff', tall=560, line=28); word(im, 1080, 1290, 'TURNED UP', 1500, '#ffffff', tall=300, line=24, plate='#e8281e', tilt=-3); return im
if __name__ == "__main__":
    (EP / "exports").mkdir(exist_ok=True); im = cover(); p = EP / "exports/salish-mall-thumbnail.png"; im.quantize(256, dither=0).save(p, optimize=True); print(p.name, im.size, round(p.stat().st_size / 1e6, 2), "MB")
    if len(sys.argv) > 1: o = Image.new("RGB", (760, 660), "#0f0f0f"); o.paste(im.resize((360, 640), Image.LANCZOS), (10, 10)); o.paste(im.resize((360, 640), Image.LANCZOS).crop((0, 50, 360, 590)), (390, 10)); o.paste(im.resize((110, 196), Image.LANCZOS), (390, 440)); o.save(sys.argv[1])
