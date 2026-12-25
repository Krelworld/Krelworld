"""The Short's cover, 9:16, a caps banner (format 11 in THUMBNAILS.md): one scene and three lines that hold back the name:  python3 episodes/29-jack-hartmann-plan/thumb.py [preview.png]
Nobody is drawn: the picture is a record, and the pig in its stick-on moustache."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP.parent), str(EP.parent.parent)]
from thumbs_b import *
def cover():
    im = grade(raw('28-jack-hartmann/bedroom_00.png', (60, 20, 240, 340)), '#ffb070', 1.2, .12).resize((2160, 3840), 0); b = np.asarray(im).astype(np.float32); y = np.arange(3840)[:, None, None]; k = np.clip(.3 + (y - 1700) / 800, .3, 1); im = Image.fromarray((b * k).astype(np.uint8))
    put(im, sprite('28-jack-hartmann/host_a_00.png', 0), 1080, 3250, 22, 12); word(im, 1080, 700, 'THE PLAN:', 1500, CREAM, tall=330, line=26); word(im, 1080, 1160, 'MARRY A', 1500, '#ffd23f', tall=330, line=26); word(im, 1080, 1600, 'POP STAR', 1650, '#ffd23f', tall=360, line=26, plate=RED, tilt=-4); return im
if __name__ == "__main__":
    (EP / "exports").mkdir(exist_ok=True); im = cover(); p = EP / "exports/jack-hartmann-plan-thumbnail.png"; im.quantize(256, dither=0).save(p, optimize=True); print(p.name, im.size, round(p.stat().st_size / 1e6, 2), "MB")
    if len(sys.argv) > 1: o = Image.new("RGB", (760, 660), "#0f0f0f"); o.paste(im.resize((360, 640), Image.LANCZOS), (10, 10)); o.paste(im.resize((360, 640), Image.LANCZOS).crop((0, 50, 360, 590)), (390, 10)); o.paste(im.resize((110, 196), Image.LANCZOS), (390, 440)); o.save(sys.argv[1])
