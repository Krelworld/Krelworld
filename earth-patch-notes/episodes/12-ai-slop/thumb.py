"""YouTube thumbnail, 16:9:  python3 episodes/12-ai-slop/thumb.py [preview.png]
The title says what it is and when it started; the words say the odd part. Bottom right is left clear for the running time."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP.parent), str(EP.parent.parent)]
import numpy as np
from PIL import Image
from thumbs import big
from epn.stage import CREAM, INK, rgb
a = np.asarray(Image.open(EP / 'assets/raw/thumb_00.png').convert('RGB')).astype(np.float32)[72:]; a = np.clip((a - 10) * 1.3 + 14, 0, 255); art = Image.fromarray(a.astype(np.uint8)); art = art.resize((640 * 6, 288 * 6), 0).resize((1920, 864), Image.BOX)
im = Image.new('RGB', (1920, 1080), INK); im.paste(art, (0, 216)); b = np.asarray(im).astype(np.float32); y = np.arange(1080)[:, None, None]; k = np.clip((y - 216) / 200, 0, 1); im = Image.fromarray((b * k + np.array(rgb(INK)) * (1 - k)).astype(np.uint8)).convert('RGBA')
big(im, 960, 112, 'THIS WAS', 'huge', 4, CREAM); big(im, 960, 290, 'A JOKE', 'huge', 4, '#8dff5a')
im = im.convert('RGB'); p = EP / 'exports/ai-slop-thumbnail.png'; im.quantize(256, dither=0).save(p, optimize=True); print(p.name, round(p.stat().st_size / 1e6, 2), 'MB')
if len(sys.argv) > 1: im.resize((1280, 720)).save(sys.argv[1])
