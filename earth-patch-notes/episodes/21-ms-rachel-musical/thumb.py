"""The Short's cover, 9:16, a caps banner (format 11 in THUMBNAILS.md):  python3 episodes/21-ms-rachel-musical/thumb.py [preview.png]
One scene, one strange thing: the pig alone on a big stage. The middle 2:3 is what YouTube's grid shows, so everything sits inside it."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP.parent), str(EP.parent.parent)]
from thumbs_b import *
def cover():
    im = grade(raw('11-famous-kids/stage_00.png', (230, 20, 410, 340)), '#ffd98a', 1.5, .1).resize((2160, 3840), 0); b = np.asarray(im).astype(np.float32); y = np.arange(3840)[:, None, None]; k = np.clip(.45 + (y - 1500) / 900, .45, 1.15); im = Image.fromarray(np.clip(b * k, 0, 255).astype(np.uint8))
    put(im, sprite('16-ms-rachel/host_b_00.png', 0), 1080, 3000, 20, 12); word(im, 1080, 760, 'HER MUSICAL', 1700, CREAM, tall=300, line=24); word(im, 1080, 1120, 'NOT FOR TODDLERS', 1800, '#ffffff', tall=260, line=22, plate='#e8281e', tilt=-3); return im
if __name__ == '__main__':
    (EP / 'exports').mkdir(exist_ok=True); im = cover(); p = EP / 'exports/ms-rachel-musical-thumbnail.png'; im.quantize(256, dither=0).save(p, optimize=True); print(p.name, im.size, round(p.stat().st_size / 1e6, 2), 'MB')
    if len(sys.argv) > 1: o = Image.new('RGB', (760, 660), '#0f0f0f'); o.paste(im.resize((360, 640), Image.LANCZOS), (10, 10)); o.paste(im.resize((360, 640), Image.LANCZOS).crop((0, 50, 360, 590)), (390, 10)); o.paste(im.resize((110, 196), Image.LANCZOS), (390, 440)); o.save(sys.argv[1])
