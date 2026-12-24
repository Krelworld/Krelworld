"""The Short's cover, 9:16, a two-word contrast (format 7 in THUMBNAILS.md):  python3 episodes/23-ms-rachel-netflix/thumb.py [preview.png]
A small number over a huge one, and nothing else. Both are in sources.md. Nobody is drawn."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP.parent), str(EP.parent.parent)]
from thumbs_b import *
def cover():
    im = Image.new('RGB', (2160, 3840), '#141a3c'); d = ImageDraw.Draw(im); d.rectangle((0, 1920, 2160, 3840), fill='#e8281e'); d.rectangle((0, 1900, 2160, 1940), fill='#05060f')
    word(im, 1080, 760, '4', 700, CREAM, tall=640, line=28); word(im, 1080, 1480, 'EPISODES', 1500, CREAM, tall=260, line=22)
    word(im, 1080, 2150, '53', 1300, '#ffffff', tall=640, line=28); word(im, 1080, 2870, 'MILLION VIEWS', 1800, '#ffffff', tall=250, line=22); return im
if __name__ == "__main__":
    (EP / "exports").mkdir(exist_ok=True); im = cover(); p = EP / "exports/ms-rachel-netflix-thumbnail.png"; im.quantize(256, dither=0).save(p, optimize=True); print(p.name, im.size, round(p.stat().st_size / 1e6, 2), "MB")
    if len(sys.argv) > 1: o = Image.new("RGB", (760, 660), "#0f0f0f"); o.paste(im.resize((360, 640), Image.LANCZOS), (10, 10)); o.paste(im.resize((360, 640), Image.LANCZOS).crop((0, 50, 360, 590)), (390, 10)); o.paste(im.resize((110, 196), Image.LANCZOS), (390, 440)); o.save(sys.argv[1])
