"""Two YouTube thumbnails, 16:9, in two formats from THUMBNAILS.md:  python3 episodes/28-jack-hartmann/thumb.py [preview.png]
The title carries the name and a big number, so the pictures carry one fact each. A: a two-word contrast, golf against guitar, for the plan that failed and the one that didn't.
B: a sticker callout on the pig in the studio, for his own line about toilets. Nobody real is drawn: the host is our pig, in a stick-on moustache."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP.parent), str(EP.parent.parent)]
from thumbs_b import *
E_ = '28-jack-hartmann/'; GO = '#ffd23f'; SKY = '#7fd0ff'
def dim(im, y0, span, low=.3):
    b = np.asarray(im).astype(np.float32); y = np.arange(im.height)[:, None, None]; k = np.clip(low + (y - y0) / span, low, 1); return Image.fromarray((b * k).astype(np.uint8))
def plans():
    im = Image.new('RGB', (1920, 1080), '#1f5f3a'); d = ImageDraw.Draw(im); d.rectangle((960, 0, 1920, 1080), fill='#7a2f1c'); d.rectangle((950, 0, 970, 1080), fill='#0a0a12')
    b = np.asarray(im).astype(np.float32); yy, xx = np.mgrid[0:1080, 0:1920]; g = np.minimum(np.clip(1.45 - np.hypot(xx - 480, yy - 620) / 800, .6, 1.45), 9) * (xx < 960) + np.clip(1.45 - np.hypot(xx - 1440, yy - 620) / 800, .6, 1.45) * (xx >= 960); im = Image.fromarray(np.clip(b * g[..., None], 0, 255).astype(np.uint8))
    c = raw(E_ + 'things_00.png').crop((64, 0, 128, 128)); c.paste((0, 0, 0, 0), (0, 0, 24, 60)); put(im, c.crop(c.getbbox()), 480, 1040, 7.6, 10); put(im, sprite(E_ + 'things_00.png', 0), 1400, 1040, 6.6, 10); word(im, 480, 50, 'PLAN A', 800, CREAM, tall=230); word(im, 1440, 50, 'PLAN B', 800, GO, tall=230); return im
def toilet():
    im = dim(fill(grade(raw(E_ + 'studio_00.png'), '#ffd9a0', 1.15, .1), 1920, 1080), 240, 420, .35)
    put(im, sprite(E_ + 'things_00.png', 2), 1010, 1050, 5.5, 8); put(im, sprite(E_ + 'host_b_00.png', 1), 1480, 1060, 9, 10); word(im, 560, 70, "CAN'T FIX", 1000, CREAM, tall=230); word(im, 560, 340, 'A TOILET', 900, GO, tall=250, plate=RED, tilt=-3); return im
if __name__ == '__main__':
    out = []; (EP / 'exports').mkdir(exist_ok=True)
    a = plans(); p = EP / 'exports/jack-hartmann-thumbnail.png'; a.quantize(256, dither=0).save(p, optimize=True); print(p.name, round(p.stat().st_size / 1e6, 2), 'MB'); out.append(a); save(toilet(), '28-jack-hartmann', 'jack-hartmann', out)
    if len(sys.argv) > 1:
        o = Image.new('RGB', (1940, 660), '#0f0f0f'); [(o.paste(i.resize((960, 540)), (n * 980, 0)), o.paste(i.resize((168, 94), Image.LANCZOS), (n * 980, 555))) for n, i in enumerate(out)]; o.save(sys.argv[1])
