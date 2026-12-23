"""YouTube thumbnail, 16:9:  python3 episodes/10-complete-history/thumb.py"""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP.parent), str(EP.parent.parent)]
import numpy as np
from PIL import Image
from thumbs import big
from epn.stage import CREAM, AMBER, CORAL, INK, rgb
a = np.asarray(Image.open(EP / 'assets/raw/thumb_a_00.png').convert('RGB')).astype(np.float32); y = np.arange(360)[:, None, None]; x = np.arange(640)[None, :, None]
k = np.clip((150 - y) / 90, 0, 1) * np.clip((x - 200) / 60, 0, 1) * .8; a = np.clip((a - 14) * 1.16 + 16, 0, 255) * (1 - k) + np.array(rgb(INK)) * k; im = Image.fromarray(a.astype(np.uint8)).resize((1920, 1080), 0).convert('RGBA')
big(im, 1262, 112, '2,400 YEARS', 'xl', 5, CREAM); big(im, 1262, 262, 'OF PANIC', 'xl', 5, AMBER)   # adds to the title, which already says 'since 370 BC'
im = im.convert('RGB'); p = EP / 'exports/complete-history-of-brainrot-thumbnail.png'; im.quantize(256, dither=0).save(p, optimize=True); print(p.name, round(p.stat().st_size / 1e6, 2), 'MB'); im.resize((320, 180), Image.LANCZOS).save(sys.argv[1]) if len(sys.argv) > 1 else None
