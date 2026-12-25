"""Two YouTube thumbnails, 16:9, in two formats from THUMBNAILS.md:  python3 episodes/26-salish/thumb.py [preview.png]
The title carries the name and a big number, so the pictures carry one fact each. A: a caps banner in the shop at night, for the Sunday rule.
B: a giant number, for one video a week. Nobody real is drawn: the host is our pig with a camera."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP.parent), str(EP.parent.parent)]
from thumbs_b import *
E_ = '26-salish/'; GO = '#ffd23f'; PINK = '#ff7ac8'
def dim(im, y0, span, low=.3):
    b = np.asarray(im).astype(np.float32); y = np.arange(im.height)[:, None, None]; k = np.clip(low + (y - y0) / span, low, 1); return Image.fromarray((b * k).astype(np.uint8))
def sundays():
    im = dim(fill(grade(raw(E_ + 'aisle_00.png'), '#8fb0ff', 1.25, .12), 1920, 1080), 330, 420, .3)
    put(im, sprite(E_ + 'host_b_00.png', 1), 1480, 1060, 10, 10); word(im, 800, 60, 'FILMING:', 1100, CREAM, tall=200); word(im, 760, 330, 'SUNDAYS ONLY', 1380, GO, tall=250, plate=RED, tilt=-3); return im
def one():
    im = Image.new('RGB', (1920, 1080), '#141a3a'); b = np.asarray(im).astype(np.float32); yy, xx = np.mgrid[0:1080, 0:1920]; g = np.clip(1.5 - np.hypot(xx - 620, yy - 520) / 900, .55, 1.5)[..., None]; im = Image.fromarray(np.clip(b * g + np.array(rgb(PINK), np.float32) * .1 * g, 0, 255).astype(np.uint8))
    word(im, 420, 110, '1', 520, GO, tall=780, line=22); word(im, 1010, 250, 'VIDEO', 760, CREAM, tall=260); word(im, 1010, 560, 'A WEEK', 760, CREAM, tall=230); put(im, sprite(E_ + 'host_a_00.png', 3), 1620, 1050, 9, 10); return im
if __name__ == '__main__':
    out = []; (EP / 'exports').mkdir(exist_ok=True)
    a = sundays(); p = EP / 'exports/salish-thumbnail.png'; a.quantize(256, dither=0).save(p, optimize=True); print(p.name, round(p.stat().st_size / 1e6, 2), 'MB'); out.append(a); save(one(), '26-salish', 'salish', out)
    if len(sys.argv) > 1:
        o = Image.new('RGB', (1940, 660), '#0f0f0f'); [(o.paste(i.resize((960, 540)), (n * 980, 0)), o.paste(i.resize((168, 94), Image.LANCZOS), (n * 980, 555))) for n, i in enumerate(out)]; o.save(sys.argv[1])
