"""The Short's cover, 9:16, a marker arrow (format 9 in THUMBNAILS.md):  python3 episodes/25-hole/thumb.py [preview.png]
One arrow at the thing you'd miss: with air in the tunnel, the middle is where you stop. The cross-section is our drawing."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP.parent), str(EP.parent.parent)]
from thumbs_b import *
def cover():
    sys.path.insert(0, str(EP)); import film as F
    im = F.earth(0, 1., None).convert('RGB').crop((30, 60, 330, 593)).resize((2160, 3840), 0); put(im, sprite('25-hole/diver_a_00.png', 2), 1080, 1640, 10, 10)
    arrow(im, 520, 3000, 940, 1900, 160); word(im, 1080, 3010, 'STUCK HERE', 1800, '#ffffff', tall=380, line=28); return im
if __name__ == "__main__":
    (EP / "exports").mkdir(exist_ok=True); im = cover(); p = EP / "exports/hole-thumbnail.png"; im.quantize(256, dither=0).save(p, optimize=True); print(p.name, im.size, round(p.stat().st_size / 1e6, 2), "MB")
    if len(sys.argv) > 1: o = Image.new("RGB", (760, 660), "#0f0f0f"); o.paste(im.resize((360, 640), Image.LANCZOS), (10, 10)); o.paste(im.resize((360, 640), Image.LANCZOS).crop((0, 50, 360, 590)), (390, 10)); o.paste(im.resize((110, 196), Image.LANCZOS), (390, 440)); o.save(sys.argv[1])
