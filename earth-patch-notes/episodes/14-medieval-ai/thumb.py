"""Two YouTube thumbnails, 16:9, in two formats from THUMBNAILS.md:  python3 episodes/14-medieval-ai/thumb.py [preview.png]
The title asks the question. A: the banner is what you would spend the first week saying. B: before and after, the film's last two verdicts on you."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP.parent), str(EP.parent.parent)]
from thumbs_b import *
E_ = '14-medieval-ai/'
def banner():
    im = fill(grade(raw(E_ + 'thumb_00.png'), '#33e0d0', 1.35, .1), 1920, 1080)
    b = np.asarray(im).astype(np.float32); y = np.arange(1080)[:, None, None]; k = np.clip((y - 200) / 260, .12, 1); im = Image.fromarray((b * k).astype(np.uint8)); word(im, 960, 56, 'NOT A DEMON', 1740, CREAM, tall=270); return im
def split():
    im = Image.new('RGB', (1920, 1080), INK); im.paste(fill(grade(raw(E_ + 'hall_00.png', (170, 40, 470, 360)), '#ffb03c', 1.45, .35), 960, 1080), (0, 0)); im.paste(fill(grade(raw(E_ + 'pillory_00.png', (286, 38, 502, 281)), '#6f8fc0', 1.15, .5), 960, 1080), (960, 0))
    ImageDraw.Draw(im).rectangle((952, 0, 968, 1080), fill=CREAM); put(im, sprite(E_ + 'phone_b_00.png', 0), 480, 1040, 4.2); word(im, 480, 60, 'USEFUL', 800, tall=210); word(im, 1440, 60, 'WRONG', 800, tall=210); return im
if __name__ == '__main__':
    out = []; (EP / 'exports').mkdir(exist_ok=True)
    a = banner(); p = EP / 'exports/medieval-ai-thumbnail.png'; a.quantize(256, dither=0).save(p, optimize=True); print(p.name, round(p.stat().st_size / 1e6, 2), 'MB'); out.append(a); save(split(), '14-medieval-ai', 'medieval-ai', out)
    if len(sys.argv) > 1:
        o = Image.new('RGB', (1940, 660), '#0f0f0f'); [(o.paste(i.resize((960, 540)), (n * 980, 0)), o.paste(i.resize((168, 94), Image.LANCZOS), (n * 980, 555))) for n, i in enumerate(out)]; o.save(sys.argv[1])
