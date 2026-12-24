"""Two YouTube thumbnails, 16:9, in two formats from THUMBNAILS.md:  python3 episodes/16-ms-rachel/thumb.py [preview.png]
The title carries the name and the big number, so the pictures carry one fact each. A: a marker arrow at the headband, answer held back.
B: a sticker callout on the studio, which was a flat with one bedroom. Nobody real is drawn: the host is our pig."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP.parent), str(EP.parent.parent)]
from thumbs_b import *
E_ = '16-ms-rachel/'; PINK = '#ff5fb7'
def glow(col, dark):
    y, x = np.mgrid[0:1080, 0:1920]; k = np.clip(1 - np.hypot((x - 620) / 1500, (y - 600) / 1000), 0, 1)[..., None] ** 1.4; a, b = np.array(rgb(col), np.float32), np.array(rgb(dark), np.float32); return Image.fromarray((b + (a - b) * k).astype(np.uint8))
def headband():
    im = glow('#4a2a8c', '#130a2e'); put(im, sprite(E_ + 'host_a_00.png', 0), 560, 1040, 13.5, 10); arrow(im, 1290, 250, 800, 470, 120); word(im, 1400, 420, 'NOT A', 900, CREAM, tall=230); word(im, 1400, 700, 'COSTUME', 960, PINK, tall=230); return im
def bedroom():
    im = fill(grade(raw(E_ + 'studio_00.png'), '#ffd98a', 1.25, .12), 1920, 1080); b = np.asarray(im).astype(np.float32); x = np.arange(1920)[None, :, None]; k = np.clip(.28 + (x - 500) / 700, .28, 1); im = Image.fromarray((b * k).astype(np.uint8))
    put(im, sprite(E_ + 'host_a_00.png', 3), 400, 1050, 9.5, 10); word(im, 520, 70, 'THE STUDIO', 900, CREAM, tall=190); word(im, 560, 330, '1 BEDROOM', 940, '#ffffff', tall=200, plate=RED, tilt=-5); return im
if __name__ == '__main__':
    out = []; (EP / 'exports').mkdir(exist_ok=True)
    a = headband(); p = EP / 'exports/ms-rachel-thumbnail.png'; a.quantize(256, dither=0).save(p, optimize=True); print(p.name, round(p.stat().st_size / 1e6, 2), 'MB'); out.append(a); save(bedroom(), '16-ms-rachel', 'ms-rachel', out)
    if len(sys.argv) > 1:
        o = Image.new('RGB', (1940, 660), '#0f0f0f'); [(o.paste(i.resize((960, 540)), (n * 980, 0)), o.paste(i.resize((168, 94), Image.LANCZOS), (n * 980, 555))) for n, i in enumerate(out)]; o.save(sys.argv[1])
