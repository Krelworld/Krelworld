"""The Short's cover, 9:16, a caps banner (format 11 in THUMBNAILS.md):  python3 episodes/19-danny-go-short/thumb.py [preview.png]
One scene, one strange thing: the pig in a paint shop. The middle 2:3 is what YouTube's grid shows, so everything sits inside it."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP.parent), str(EP.parent.parent)]
from thumbs_b import *
def cover():
    im = grade(raw('18-danny-go/store_00.png', (330, 20, 510, 340)), '#ffd98a', 1.25, .1).resize((2160, 3840), 0); b = np.asarray(im).astype(np.float32); y = np.arange(3840)[:, None, None]; k = np.clip(.3 + (y - 1500) / 900, .3, 1) * np.clip(1.25 - (y - 2600) / 2400, .55, 1); im = Image.fromarray((b * k).astype(np.uint8))
    put(im, sprite('18-danny-go/host_b_00.png', 3), 1080, 3150, 21, 12); word(im, 1080, 760, 'HE MIXED', 1560, CREAM, tall=330, line=24); word(im, 1080, 1160, 'PAINT', 1500, '#ffffff', tall=380, line=24, plate='#e8281e', tilt=-4); return im
if __name__ == '__main__':
    (EP / 'exports').mkdir(exist_ok=True); im = cover(); p = EP / 'exports/danny-go-short-thumbnail.png'; im.quantize(256, dither=0).save(p, optimize=True); print(p.name, im.size, round(p.stat().st_size / 1e6, 2), 'MB')
    if len(sys.argv) > 1: o = Image.new('RGB', (760, 660), '#0f0f0f'); o.paste(im.resize((360, 640), Image.LANCZOS), (10, 10)); o.paste(im.resize((360, 640), Image.LANCZOS).crop((0, 50, 360, 590)), (390, 10)); o.paste(im.resize((110, 196), Image.LANCZOS), (390, 440)); o.save(sys.argv[1])
