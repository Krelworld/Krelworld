"""The Short's cover, 9:16, a calm statement (format 6 in THUMBNAILS.md):  python3 episodes/24-danny-go-teachers/thumb.py [preview.png]
Four words, a full stop, and one picture that proves it: a classroom with a pig dancing in it. Nobody is drawn."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP.parent), str(EP.parent.parent)]
from thumbs_b import *
def cover():
    im = grade(raw('16-ms-rachel/classroom_00.png', (200, 20, 380, 340)), '#ffd98a', 1.2, .1).resize((2160, 3840), 0); b = np.asarray(im).astype(np.float32); y = np.arange(3840)[:, None, None]; k = np.clip(.3 + (y - 1650) / 800, .3, 1) * np.clip(1.25 - (y - 2700) / 2400, .55, 1); im = Image.fromarray((b * k).astype(np.uint8))
    put(im, sprite('18-danny-go/host_a_00.png', 1), 1080, 3200, 22, 12); word(im, 1080, 700, 'TEACHERS', 1700, CREAM, tall=380, line=26); word(im, 1080, 1180, 'DID THIS.', 1700, '#ffd23a', tall=380, line=26); return im
if __name__ == "__main__":
    (EP / "exports").mkdir(exist_ok=True); im = cover(); p = EP / "exports/danny-go-teachers-thumbnail.png"; im.quantize(256, dither=0).save(p, optimize=True); print(p.name, im.size, round(p.stat().st_size / 1e6, 2), "MB")
    if len(sys.argv) > 1: o = Image.new("RGB", (760, 660), "#0f0f0f"); o.paste(im.resize((360, 640), Image.LANCZOS), (10, 10)); o.paste(im.resize((360, 640), Image.LANCZOS).crop((0, 50, 360, 590)), (390, 10)); o.paste(im.resize((110, 196), Image.LANCZOS), (390, 440)); o.save(sys.argv[1])
