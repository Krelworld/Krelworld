"""Second versions to test against the first:  python3 episodes/thumbs_b.py [preview folder]
Each follows one format from THUMBNAILS.md. Nothing here overwrites a finished thumbnail."""
import sys; from pathlib import Path
HERE = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE.parent))
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from epn.stage import text, rgb, CREAM, AMBER, INK
from thumbs import film
RED = '#e8281e'
def raw(p, box=None):
    im = Image.open(HERE / p.replace('/', '/assets/raw/', 1)).convert('RGBA'); return im.crop(box) if box else im
def sprite(p, i, n=4):
    im = raw(p); w = im.width // n; s = im.crop((i * w, 0, i * w + w, im.height)); return s.crop(s.getbbox())
def grade(im, tint, gain=1.2, mixin=.35):
    """Push a whole panel towards one colour, so the halves still read as two at the size of a thumb."""
    b = np.asarray(im.convert('RGB')).astype(np.float32); g = b.mean(2, keepdims=True); t = np.array(rgb(tint), np.float32) / 255 * 1.9
    return Image.fromarray(np.clip((b * (1 - mixin) + g * t * mixin) * gain, 0, 255).astype(np.uint8))
def fill(im, w, h): k = max(w / im.width, h / im.height); im = im.resize((round(im.width * k), round(im.height * k)), 0); x, y = (im.width - w) // 2, (im.height - h) // 2; return im.crop((x, y, x + w, y + h))
def word(im, x, y, s, wide, c=CREAM, tall=400, line=16, plate=None, tilt=0):
    """Block capitals as wide as asked, with a thick dark outline, centred on x with the top at y."""
    b = Image.new('L', (1400, 200), 0); t = Image.new('RGBA', b.size, (0, 0, 0, 0)); text(t, 700, 100, s, 'huge', '#ffffff', outline=0); b = t.getchannel('A'); b = b.crop(b.getbbox()); z = min(wide / b.width, tall / b.height); b = b.resize((round(b.width * z), round(b.height * z)), 0)
    p = line * 3; m = Image.new('L', (b.width + 2 * p, b.height + 2 * p), 0); m.paste(b, (p, p)); o = m.filter(ImageFilter.MaxFilter(3))
    for _ in range(line - 1): o = o.filter(ImageFilter.MaxFilter(3))
    L = Image.new('RGBA', m.size, (0, 0, 0, 0)); L.paste(plate or '#05060f', (0, 0) + m.size, None if plate else o); L.paste(c, (0, 0), m)
    if tilt: L = L.rotate(tilt, expand=True, resample=Image.BICUBIC)
    im.paste(L, (round(x - L.width / 2), round(y - p)), L); return b.size
def put(im, s, x, foot, z, line=8):
    s = s.resize((round(s.width * z), round(s.height * z)), 0); a = s.getchannel('A'); q = Image.new('L', (s.width + 60, s.height + 60), 0); q.paste(a, (30, 30)); o = q
    for _ in range(line): o = o.filter(ImageFilter.MaxFilter(3))
    X, Y = round(x - s.width / 2), round(foot - s.height); im.paste('#05060f', (X - 30, Y - 30), o); im.paste(s, (X, Y), s)
def save(im, ep, name, out):
    p = HERE / ep / 'exports' / f'{name}-thumbnail-B.png'; p.parent.mkdir(exist_ok=True); im.convert('RGB').save(p, optimize=True)
    if p.stat().st_size > 1.9e6: p.unlink(); p = p.with_suffix('.jpg'); im.convert('RGB').save(p, quality=93)
    print(p.name, im.size, round(p.stat().st_size / 1e6, 2), 'MB'); out.append(im.convert('RGB'))
def brainrot(out):                                                                    # the triptych: one brain, three scares
    im = Image.new('RGB', (1920, 1080), INK); b = sprite('10-complete-history/brain_a_00.png', 2)
    for i, (n, bx, c, w) in enumerate((('salon', (0, 0, 213, 360), '#ff9a3c', 'BOOKS'), ('bicycles', (330, 0, 543, 360), '#ff3f8f', 'BIKES'), ('lounge61', (210, 0, 423, 360), '#3f8fff', 'TV'))):
        im.paste(fill(grade(raw(f'10-complete-history/{n}_00.png', bx), c, 1.5, .6), 640, 1080), (640 * i, 0)); put(im, b, 640 * i + 320, 985, 9.6); word(im, 640 * i + 320, 60, w, 520, tall=190)
    d = ImageDraw.Draw(im); [d.rectangle((x - 7, 0, x + 7, 1080), fill=CREAM) for x in (640, 1280)]; save(im, '10-complete-history', 'complete-history-of-brainrot', out)
def kids(out):                                                                        # split reality: the same shocked pig in two centuries
    im = Image.new('RGB', (1920, 1080), INK); im.paste(fill(grade(raw('11-famous-kids/catscene_00.png', (180, 60, 500, 360)), '#ff9a3c', 1.7, .6), 960, 1080), (0, 0)); im.paste(fill(grade(raw('11-famous-kids/thumb_00.png', (340, 20, 640, 340)), '#3f7fff', 1.15, .55), 960, 1080), (960, 0))
    p = sprite('11-famous-kids/pig_a_00.png', 2); q = np.array(p); q[(q[:, :, :3].max(2) < 60) & (np.arange(q.shape[0])[:, None] > q.shape[0] * .86)] = 0; p = Image.fromarray(q); p = p.crop(p.getbbox()); z = 15; w = round(p.width * z); lay = Image.new('RGBA', im.size, (0, 0, 0, 0)); put(lay, p, 960, 1010, z, 10); A = lay.getchannel('A')
    warm, cold = grade(lay, '#ffb45a', 1.25, .35), grade(lay, '#6a9fff', 1.15, .5); warm.paste(cold.crop((960, 0, 1920, 1080)), (960, 0)); im.paste(warm, (0, 0), A)
    d = ImageDraw.Draw(im); m = np.asarray(A)[:, 960] < 40; [d.line((953, y, 967, y), fill=CREAM) for y in np.flatnonzero(m)]
    word(im, 400, 60, '1765', 640, tall=220); word(im, 1520, 60, '2026', 640, tall=220); save(im, '11-famous-kids', 'famous-kids', out)
def kids_number():                                                                    # giant number for the long film, widescreen: the Short's picture gets cropped at 16:9
    im = Image.new('RGB', (1920, 1080), INK); y = np.linspace(0, 1, 1080)[:, None, None]; x = np.linspace(-1, 1, 1920)[None, :, None]; g = np.exp(-((x + .5) ** 2) * 2.2) * (1 - y * .35); im = Image.fromarray((np.array(rgb('#0c1230'), np.float32) + np.array([70, 48, 24], np.float32) * g).clip(0, 255).astype(np.uint8))
    p = sprite('11-famous-kids/pig_a_00.png', 2); q = np.array(p); q[(q[:, :, :3].max(2) < 60) & (np.arange(q.shape[0])[:, None] > q.shape[0] * .86)] = 0; p = Image.fromarray(q); p = p.crop(p.getbbox()); put(im, p, 500, 1050, 860 / p.width, 10)
    d = ImageDraw.Draw(im); r = np.random.default_rng(4)
    for _ in range(26): cx, cy = r.uniform(60, 900), r.uniform(10, 330); k = r.uniform(14, 24); w = k * r.uniform(.4, 1); d.ellipse((cx - w - 5, cy - k - 5, cx + w + 5, cy + k + 5), fill='#05060f'); d.ellipse((cx - w, cy - k, cx + w, cy + k), fill=AMBER); d.ellipse((cx - w * .5, cy - k * .6, cx + w * .1, cy + k * .2), fill='#fff0b0')
    word(im, 1420, 90, '275', 860, AMBER, tall=400); word(im, 1420, 520, 'BILLION', 880, AMBER, tall=260); word(im, 1420, 770, 'VIEWS', 560, tall=150); f = HERE / '11-famous-kids/exports/famous-kids-thumbnail-C.png'; im.save(f, optimize=True); print(f.name, round(f.stat().st_size / 1e6, 2), 'MB'); return im
def slop(out):                                                                        # before and after: the advert and the warehouse
    im = Image.new('RGB', (1920, 1080), INK); im.paste(fill(grade(raw('12-ai-slop/dream_00.png', (300, 0, 620, 360)), '#ff5ad0', 1.35, .15), 960, 1080), (0, 0)); im.paste(fill(grade(raw('12-ai-slop/warehouse_00.png', (345, 90, 575, 349)), '#6f8fb0', 1.9, .45), 960, 1080), (960, 0))
    ImageDraw.Draw(im).rectangle((952, 0, 968, 1080), fill=CREAM); word(im, 480, 60, 'THE AD', 760, tall=200); word(im, 1440, 60, 'REAL LIFE', 840, tall=200); save(im, '12-ai-slop', 'ai-slop', out)
def arrow(im, x0, y0, x1, y1, w):
    """One red arrow, a little wobbly, as if somebody had grabbed a marker."""
    v = np.array([x1 - x0, y1 - y0], float); n = np.hypot(*v); u = v / n; q = np.array([-u[1], u[0]]); P = lambda a, b: tuple(np.array([x0, y0]) + u * a + q * b)
    pts = [P(0, -w * .42), P(n * .3, -w * .55), P(n * .58, -w * .46), P(n * .54, -w * 1.35), P(n, 0), P(n * .6, w * 1.3), P(n * .6, w * .5), P(n * .28, w * .44), P(0, w * .58)]; d = ImageDraw.Draw(im); d.line(pts + pts[:2], fill='#05060f', width=34, joint='curve'); d.polygon(pts, fill=RED); d.line(pts + pts[:2], fill=RED, width=8, joint='curve')
def jupiter(out):                                                                     # marker arrow on a real photograph
    im = Image.new('RGB', (2160, 3840), '#000000'); j = Image.open(HERE / 'photos/jupiter-PIA04866.jpg'); j = j.resize((2650, round(j.height * 2650 / j.width)), Image.LANCZOS); im.paste(j, (-420, 560))
    s = raw('08-jupiter/probe_00.png'); s = s.crop(s.getbbox()); put(im, s, 1610, 3080, 4, 8); arrow(im, 900, 1900, 1400, 2600, 150); word(im, 1060, 1330, 'CREW: 3', 1660, line=26); save(im, '08-jupiter', 'jupiter', out)
def sweden(out):                                                                      # before and after: ten minutes apart
    F = film('01-sweden'); im = Image.new('RGB', (2160, 3840), INK)
    for i, (x, c, w) in enumerate(((152, '#3f8fff', '4:50'), (212, '#ff8a2c', '5:00'))):
        a = F.street([F.C('red', x, 214 - 26 * i)], amb=(1., 1., 1.)).crop((72, 56, 288, 300)); a = fill(grade(a, c, 1.5, .55), 2160, 1920); im.paste(a, (0, 1920 * i))
    ImageDraw.Draw(im).rectangle((0, 1898, 2160, 1942), fill=CREAM); word(im, 1080, 440, '4:50', 1200, line=26); word(im, 1080, 2070, '5:00', 1200, line=26); save(im, '01-sweden', 'sweden', out)
def mogging(out):                                                                     # the face-off, between two loaves
    im = Image.new('RGB', (2160, 3840), INK); b = raw('09-mogging/bread_00.png'); w = b.width // 2; g = np.linspace(0, 1, 1920)[:, None, None]
    for i, (c0, c1, s, t, z) in enumerate((('#ff4fa8', '#7a1450', b.crop((0, 0, 142, 128)), 'MOGGER', 11), ('#3f8fff', '#12275e', b.crop((142, 0, 256, 128)), 'MOGGED', 11))):
        im.paste(Image.fromarray(np.broadcast_to(np.array(rgb(c0)) * (1 - g) + np.array(rgb(c1)) * g, (1920, 2160, 3)).astype(np.uint8)), (0, 1920 * i)); s = s.crop(s.getbbox()); put(im, s, 1080, 1830 + 1500 * i, z, 20); word(im, 1050, (400, 2060)[i], t, 1640, line=26)
    ImageDraw.Draw(im).rectangle((0, 1898, 2160, 1942), fill=CREAM); save(im, '09-mogging', 'mogging', out)
if __name__ == '__main__':
    out = []; [f(out) for f in (brainrot, kids, slop, jupiter, sweden, mogging)]
    if sys.argv[1:]:
        o = Image.new('RGB', (1960, 1130), '#0f0f0f')
        for i, a in enumerate(out[:3]): o.paste(a.resize((640, 360), Image.LANCZOS), (i * 655, 0)); o.paste(a.resize((168, 94), Image.LANCZOS), (1150 + i * 185, 380))
        for i, a in enumerate(out[3:]): c = a.crop((0, 300, 2160, 3540)).resize((370, 555), Image.LANCZOS); o.paste(c, (i * 380, 380)); o.paste(a.crop((0, 300, 2160, 3540)).resize((110, 165), Image.LANCZOS), (1150 + i * 130, 500))
        o.save(sys.argv[1])
