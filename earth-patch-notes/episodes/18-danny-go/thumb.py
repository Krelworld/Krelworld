"""Two YouTube thumbnails, 16:9, in two formats from THUMBNAILS.md:  python3 episodes/18-danny-go/thumb.py [preview.png]
The title carries the name and the big number, so the pictures carry one fact each. A: a sticker callout on the paint shop, where it started.
B: a caps banner on the island, with the website's own warning. Nobody real is drawn: the host is our pig."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP.parent), str(EP.parent.parent)]
from thumbs_b import *
E_ = '18-danny-go/'; GO = '#35d6b8'
def shade(im, x0, span, low=.3):
    b = np.asarray(im).astype(np.float32); x = np.arange(im.width)[None, :, None]; k = np.clip(low + (x - x0) / span, low, 1); return Image.fromarray((b * k).astype(np.uint8))
def paint():
    im = shade(fill(grade(raw(E_ + 'store_00.png'), '#ffd98a', 1.3, .1), 1920, 1080).transpose(Image.FLIP_LEFT_RIGHT), 700, 700, .3); im = im.transpose(Image.FLIP_LEFT_RIGHT)
    put(im, sprite(E_ + 'host_a_00.png', 1), 1500, 1060, 11, 10); word(im, 640, 90, 'IT BEGAN WITH', 1120, CREAM, tall=200); word(im, 640, 400, 'PAINT', 900, '#ffffff', tall=330, plate=RED, tilt=-5); return im
def peril():
    im = fill(grade(raw(E_ + 'peril_00.png'), '#ff9a3a', 1.15, .08), 1920, 1080); b = np.asarray(im).astype(np.float32); y = np.arange(1080)[:, None, None]; k = np.clip(.35 + (y - 330) / 380, .35, 1); im = Image.fromarray((b * k).astype(np.uint8))
    put(im, sprite(E_ + 'host_a_00.png', 3), 520, 1060, 9.5, 10); word(im, 960, 50, 'MILD IMAGINARY', 1780, CREAM, tall=210); word(im, 1250, 330, 'PERIL', 1000, '#ffd23f', tall=300); return im
if __name__ == '__main__':
    out = []; (EP / 'exports').mkdir(exist_ok=True)
    a = paint(); p = EP / 'exports/danny-go-thumbnail.png'; a.quantize(256, dither=0).save(p, optimize=True); print(p.name, round(p.stat().st_size / 1e6, 2), 'MB'); out.append(a); save(peril(), '18-danny-go', 'danny-go', out)
    if len(sys.argv) > 1:
        o = Image.new('RGB', (1940, 660), '#0f0f0f'); [(o.paste(i.resize((960, 540)), (n * 980, 0)), o.paste(i.resize((168, 94), Image.LANCZOS), (n * 980, 555))) for n, i in enumerate(out)]; o.save(sys.argv[1])
