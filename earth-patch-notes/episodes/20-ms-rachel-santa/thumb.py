"""The Short's cover, 9:16, a sticker callout (format 13 in THUMBNAILS.md):  python3 episodes/20-ms-rachel-santa/thumb.py [preview.png]
One red tag with the wildest fact. The Santa is a painting of a Santa, not of the actor. The middle 2:3 is what YouTube's grid shows."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP.parent), str(EP.parent.parent)]
from thumbs_b import *
def cover():
    im = grade(raw('11-famous-kids/santa_00.png', (322, 0, 524, 360)), '#ffd98a', 1.15, .06).resize((2160, 3840), 0); b = np.asarray(im).astype(np.float32); y = np.arange(3840)[:, None, None]; k = np.clip(.3 + (y - 760) / 300, .3, 1) * np.clip(1.1 - (y - 2300) / 900, .3, 1); im = Image.fromarray((b * k).astype(np.uint8))
    word(im, 1080, 520, 'HER SANTA', 1560, CREAM, tall=280, line=24); word(im, 1080, 2520, 'ALSO PLAYED', 1500, CREAM, tall=230, line=22); word(im, 1080, 2810, 'JAFAR', 1350, '#ffffff', tall=340, line=24, plate='#e8281e', tilt=-4); return im
if __name__ == '__main__':
    (EP / 'exports').mkdir(exist_ok=True); im = cover(); p = EP / 'exports/ms-rachel-santa-thumbnail.png'; im.quantize(256, dither=0).save(p, optimize=True); print(p.name, im.size, round(p.stat().st_size / 1e6, 2), 'MB')
    if len(sys.argv) > 1: o = Image.new('RGB', (760, 660), '#0f0f0f'); o.paste(im.resize((360, 640), Image.LANCZOS), (10, 10)); o.paste(im.resize((360, 640), Image.LANCZOS).crop((0, 50, 360, 590)), (390, 10)); o.paste(im.resize((110, 196), Image.LANCZOS), (390, 440)); o.save(sys.argv[1])
