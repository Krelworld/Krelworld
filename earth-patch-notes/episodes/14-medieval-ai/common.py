"""Shared set pieces: the phone, its owner, the records and the crowd."""
import os, sys; os.environ['EPN_WIDE'] = '1'
from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.wide import *
R = str(EP / 'assets/raw') + '/'; TAKE = 11; GREEN = '#7dff5a'
def B(n):
    im = back(R + n + '_00.png').copy()
    if n == 'parade': src = im.copy(); im.paste(src.crop((388, 171, 406, 211)), (370, 171)); im.paste(src.crop((343, 171, 357, 211)), (357, 171))   # the picture came with three urinals; the record says two
    return im
BEAM, TALK, STROLL, HMM = pieces(R + 'phone_a_00.png', 4); CROWN, CAUGHT, QUIET, NAP = pieces(R + 'phone_b_00.png', 4); HELLO, HOLD, WORRY, SHRUG = pieces(R + 'you_00.png', 4); BREAD, CHEESE, LETTER, CUP, DISH, FLASK, TRUMP = pieces(R + 'things_00.png', 7)
PH = dict(beam=BEAM, talk=TALK, walk=STROLL, hmm=HMM, crown=CROWN, caught=CAUGHT, quiet=QUIET, nap=NAP); ME = dict(hello=HELLO, hold=HOLD, walk=WORRY, shrug=SHRUG); GLOW = '#6ff0e0'
def phone(im, pose, x, foot, z=1., t=0., talk=False, flip=False, shadow='#05060f'):
    s = PH[pose]; br = 1 + .02 * math.sin(t * 2.6)
    if pose == 'walk': q = t * 7; stand(im, s, x, foot - abs(3 * z * math.sin(q)), z, 1, 1, flip, 5 * math.sin(q), shadow)
    elif talk: stand(im, s, x, foot - 5 * z * abs(math.sin(t * 11)), z, 1, 1 + .04 * math.sin(t * 22), flip, 3 * math.sin(t * 9), shadow)
    elif pose == 'caught': stand(im, s, x + .8 * math.sin(t * 30), foot, z, 1, 1, flip, 0, shadow)
    else: stand(im, s, x, foot, z, 2 - br, br, flip, 0, shadow)
def you(im, pose, x, foot, z=1., t=0., flip=False, shadow='#05060f'):
    s = ME[pose]; br = 1 + .012 * math.sin(t * 2.2)
    if pose == 'walk': q = t * 6; stand(im, s, x, foot - abs(2 * z * math.sin(q)), z, 1, 1, flip, 2.5 * math.sin(q), shadow)
    elif pose == 'hello': stand(im, s, x, foot, z, 1, br, flip, 1.5 * math.sin(t * 6), shadow)
    else: stand(im, s, x, foot, z, 2 - br, br, flip, 0, shadow)
def void(t, col='#4fd0d8'): return lit(Image.new('RGB', (W, H), '#7f8fc0'), (.13, .15, .3), (320, 200, 300, col, .42 + .03 * math.sin(t * 2)))
def sliced(b):
    """The loaf was drawn against the edge of its sheet, so its flat side becomes a cut one, with the crumb showing."""
    b = b.transpose(0); o = Image.new('RGBA', (b.width + 6, b.height), (0, 0, 0, 0)); o.paste(b, (0, 0)); a = np.array(b.getchannel('A'))[:, -2]; ys = np.where(a > 100)[0]; y0, y1 = int(ys.min()), int(ys.max()); d = ImageDraw.Draw(o)
    d.ellipse((b.width - 7, y0, b.width + 5, y1), fill='#f3d79a', outline='#7a4320'); [d.point((b.width - 1 + dx, y0 + dy), fill='#d9ae68') for dx, dy in ((-2, 6), (1, 9), (0, 13), (-3, 11), (2, 5)) if y0 + dy < y1 - 2]; return o
def item(im, s, x, y, z=1., rot=0): stand(im, s, x, y, z, rot=rot, shadow=None)
def rec(h, title, year, x=MID): tag(h, 26, title, f'{year}: REAL RECORD', AMBER, x)
def img(h, title, x=MID): tag(h, 26, title, 'IMAGINED', MINT, x)
def dots(im, t, a, x0, y0, z=1.):
    """A geomantic figure: four rows of one or two dots, which is how the king's book answered."""
    d = ImageDraw.Draw(im)
    for c in range(4):
        for r in range(4):
            k = c * 4 + r
            if t > a + k * .11:
                two = random.Random(k * 7 + 5).random() < .5
                for dx in ((-6, 6) if two else (0,)): x, y = x0 + c * 46 * z + dx * z, y0 + r * 18 * z; d.ellipse((x - 3 * z, y - 3 * z, x + 3 * z, y + 3 * z), fill='#7a1f1f')
def crossed(d, x0, y0, x1, y1, k, col='#d8402a'):
    if k > 0: d.line((x0, y0, mix(x0, x1, min(1, k * 2)), mix(y0, y1, min(1, k * 2))), fill=col, width=5)
    if k > .5: d.line((x0, y1, mix(x0, x1, k * 2 - 1), mix(y1, y0, k * 2 - 1)), fill=col, width=5)
def lit(im, amb, *pools):
    L = Light(amb); [L.pool(*p) for p in pools]; return L.apply(im)
def flick(t, k=0): return .1 * math.sin(t * 13 + k) * math.sin(t * 5 + k)
def sheet(x0, y0, x1, y1, tint='#efe2c0'):
    im = Image.new('RGB', (W, H), '#1c1418'); d = ImageDraw.Draw(im); [d.line((0, y, W, y + 6), fill='#241a1e') for y in range(0, H, 14)]; d.rectangle((x0 + 6, y0 + 8, x1 + 6, y1 + 8), fill='#0c080c'); d.rectangle((x0, y0, x1, y1), fill=tint); d.rectangle((x0 + 5, y0 + 5, x1 - 5, y1 - 5), outline='#b9a678'); return im
def lines(im, t, x0, y0, x1, n, step=11, col='#c2b086'):
    d = ImageDraw.Draw(im); [d.line((x0, y0 + step * k, x1 - 40 * (k % 4 == 3), y0 + step * k), fill=col, width=2) for k in range(n)]
def shake(im, t, box, amp, sp=17):
    """Make one oval patch of a picture talk or tremble."""
    src = im.copy(); x0, y0, x1, y1 = box; im.paste(src.crop(box), (x0 + round(amp * .4 * math.sin(t * 31)), y0 - round(amp * abs(math.sin(t * sp)))), oval(x1 - x0, y1 - y0)); return im
def band(h, y0=296, y1=348):
    """A soft dark strip behind the captions, for shots where the picture itself is full of words."""
    a = Image.new('L', (W, H), 0); d = ImageDraw.Draw(a); [d.line((0, y, W, y), fill=int(225 * min(1, (y - y0) / 14, (y1 - y) / 14 + .4))) for y in range(y0, y1)]; h.paste('#0a0812', (0, 0), a)
def steam(im, t, x, y, w=70, h=130, n=12, a=.55):
    """Soft steam: blurred puffs, for when `smoke` would look like bubbles."""
    from PIL import ImageFilter
    m = Image.new('L', im.size, 0); d = ImageDraw.Draw(m)
    for k in range(n): g = random.Random(k * 5); q = (t * .16 + k / n) % 1; r = 9 + 24 * q; xx = x + (g.random() - .5) * w + 12 * math.sin(q * 5 + k); yy = y - h * q; d.ellipse((xx - r, yy - r * .7, xx + r, yy + r * .7), fill=int(255 * a * math.sin(math.pi * min(1, q * 1.1 + .05))))
    im.paste('#efe6f0', (0, 0), m.filter(ImageFilter.GaussianBlur(7))); return im
