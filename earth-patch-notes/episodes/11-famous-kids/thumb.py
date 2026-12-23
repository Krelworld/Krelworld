"""YouTube thumbnail, 16:9:  python3 episodes/11-famous-kids/thumb.py [preview.png]
The words ask the question the title doesn't. Bottom right is left clear: YouTube prints the running time there."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP.parent), str(EP.parent.parent)]
import numpy as np
from PIL import Image
from thumbs import big
from epn.stage import CREAM, AMBER, INK, rgb
a = np.asarray(Image.open(EP / 'assets/raw/thumb_00.png').convert('RGB')).astype(np.float32); a = np.clip((a - 12) * 1.2 + 14, 0, 255)
S = 5; w, h = 640 * S // 2, 360 * S // 2; art = Image.fromarray(a.astype(np.uint8)).resize((640 * S, 360 * S), 0).resize((w, h), Image.BOX)
im = Image.new('RGB', (1920, 1080), INK); x0, y0 = (1920 - w) // 2, 1080 - h; im.paste(art, (x0, y0)); b = np.asarray(im).astype(np.float32); y = np.arange(1080)[:, None, None]; x = np.arange(1920)[None, :, None]
k = np.clip((y - y0) / 210, 0, 1) * np.clip((x - x0) / 90, 0, 1) * np.clip((x0 + w - x) / 90, 0, 1); im = Image.fromarray((b * k + np.array(rgb(INK)) * (1 - k)).astype(np.uint8)).convert('RGBA')
big(im, 960, 118, 'WHO GETS', 'huge', 4, CREAM); big(im, 960, 296, 'THE MONEY?', 'huge', 4, AMBER)
im = im.convert('RGB'); p = EP / 'exports/famous-kids-thumbnail.png'; im.quantize(256, dither=0).save(p, optimize=True); print(p.name, round(p.stat().st_size / 1e6, 2), 'MB')
if len(sys.argv) > 1: im.resize((1280, 720)).save(sys.argv[1])
