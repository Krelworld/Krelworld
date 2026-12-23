"""Shared set pieces: the phone, its owner in and out of a gown, the goods, the cat and the score card. Some rooms are borrowed from episode 14."""
import os, sys; os.environ['EPN_WIDE'] = '1'
from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.wide import *
def penny():
    """A silver penny of the period had a long cross and four sets of three dots on the back. Drawn, not generated."""
    im = Image.new('RGBA', (30, 30), (0, 0, 0, 0)); d = ImageDraw.Draw(im); d.ellipse((0, 0, 29, 29), fill='#1a1c2c'); d.ellipse((1, 1, 28, 28), fill='#c9d0dc'); d.arc((2, 2, 27, 27), 20, 200, fill='#8b95aa', width=2); d.arc((2, 2, 27, 27), 200, 20, fill='#f4f7fb', width=2); d.ellipse((6, 6, 23, 23), outline='#8b95aa')
    d.rectangle((14, 2, 15, 27), fill='#77829a'); d.rectangle((2, 14, 27, 15), fill='#77829a'); [d.point((x + a, y + b), fill='#5a647c') for x in (10, 18) for y in (10, 18) for a, b in ((0, 0), (1, 0), (0, 1))]; return im
R = str(EP / 'assets/raw') + '/'; R14 = str(EP.parent / '14-medieval-ai/assets/raw') + '/'; TAKE = 11; GREEN = '#7dff5a'
CROP = dict(whisper=(14, 8, 625, 352), henry=(31, 18, 607, 342))                       # these two came with white edges
def B(n):
    p = Path(R + n + '_00.png'); im = back(str(p) if p.exists() else R14 + n + '_00.png').copy()
    if n in CROP: im = im.crop(CROP[n]).resize((W, H), 0)
    if n == 'guns': far = im.crop((259, 178, 350, 201)); keep = im.crop((225, 182, 368, 240)); im.paste(far, (286, 169)); im.paste(keep, (225, 182))   # the picture came with five guns; the record says six
    return im
BEAM, TALK, STROLL, HMM = pieces(R14 + 'phone_a_00.png', 4); CROWN, CAUGHT, QUIET, NAP = pieces(R14 + 'phone_b_00.png', 4); HELLO, HOLD, WORRY, SHRUG = pieces(R14 + 'you_00.png', 4); BREAD, CHEESE, LETTER, CUP, DISH, FLASK, TRUMP = pieces(R14 + 'things_00.png', 7)
GPOL, GREAD, GWALK, GSHH = pieces(R + 'gown_00.png', 4); PIG, BOOK = pieces(R + 'pigbook_00.png', 2); EGGS, PENCE, VELVET, TONGUE, PURSE = [biggest(q) if i != 1 else q.crop(q.getbbox()) for i, q in enumerate(cut(R + 'goods_00.png').crop((a, 0, b, 128)) for a, b in ((47, 82), (82, 110), (110, 150), (150, 180), (180, 217)))]; COIN = penny(); CSIT, CWALK, CNAP = pieces(R + 'cat_00.png', 3)
PH = dict(beam=BEAM, talk=TALK, walk=STROLL, hmm=HMM, crown=CROWN, caught=CAUGHT, quiet=QUIET, nap=NAP); ME = dict(hello=HELLO, hold=HOLD, walk=WORRY, shrug=SHRUG, polite=GPOL, read=GREAD, carry=GWALK, shush=GSHH); GLOW = '#6ff0e0'
def phone(im, pose, x, foot, z=1., t=0., talk=False, flip=False, shadow='#05060f'):
    s = PH[pose]; br = 1 + .02 * math.sin(t * 2.6)
    if pose == 'walk': q = t * 7; stand(im, s, x, foot - abs(3 * z * math.sin(q)), z, 1, 1, flip, 5 * math.sin(q), shadow)
    elif talk: stand(im, s, x, foot - 5 * z * abs(math.sin(t * 11)), z, 1, 1 + .04 * math.sin(t * 22), flip, 3 * math.sin(t * 9), shadow)
    elif pose == 'caught': stand(im, s, x + .8 * math.sin(t * 30), foot, z, 1, 1, flip, 0, shadow)
    else: stand(im, s, x, foot, z, 2 - br, br, flip, 0, shadow)
def you(im, pose, x, foot, z=1., t=0., flip=False, shadow='#05060f'):
    s = ME[pose]; br = 1 + .012 * math.sin(t * 2.2)
    if pose in ('walk', 'carry'): q = t * 6; stand(im, s, x, foot - abs(2 * z * math.sin(q)), z, 1, 1, flip, 2.5 * math.sin(q), shadow)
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

def score(h, t, a, name, speed, money, trouble, x=20, y=16):
    """The film's running joke: every idea marked out of five, three ways. The marks are ours and the captions say what they rest on."""
    if t < a: return
    k = ease(t, a, a + .25); base, h = h, Image.new('RGBA', h.size, (0, 0, 0, 0)); plate(h, x, y, x + 236, y + 112, AMBER); text(h, x + 14, y + 19, name, 'm', AMBER, 'lm', 1); d = ImageDraw.Draw(h)
    for r, (lab, n, col) in enumerate((('SPEED', speed, MINT), ('MONEY', money, AMBER), ('PILLORY', trouble, CORAL))):
        yy = y + 46 + r * 23; text(h, x + 14, yy, lab, 's', CREAM, 'lm', 1)
        for i in range(5):
            on = i < n and t > a + .35 + .28 * r + .07 * i; x0 = x + 108 + i * 24; d.rectangle((x0, yy - 7, x0 + 18, yy + 7), fill=col if on else '#1c2540', outline='#46527a')
    base.alpha_composite(h.crop((x, y, x + 237, y + 1 + round(112 * k))), (x, y))                    # opens downwards where it stands
def cat(im, pose, x, foot, z=1., t=0., flip=False):
    s = dict(sit=CSIT, walk=CWALK, nap=CNAP)[pose]; br = 1 + .02 * math.sin(t * 2.4); stand(im, s, x, foot - (abs(1.5 * z * math.sin(t * 8)) if pose == 'walk' else 0), z, 1, br if pose != 'walk' else 1, flip)
