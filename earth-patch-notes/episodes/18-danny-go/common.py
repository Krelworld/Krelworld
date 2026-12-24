"""Shared set pieces: the pig in the sweatband, the television, the tin of paint, the phone and the fact counter. Some rooms are borrowed from episodes 10, 11 and 16.
Danny Go is never drawn or imitated, and neither is anybody he works with or anybody in his family. The pig is a pig."""
import os, sys; os.environ['EPN_WIDE'] = '1'
from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.wide import *
R = str(EP / 'assets/raw') + '/'; R16 = str(EP.parent / '16-ms-rachel/assets/raw') + '/'; R11 = str(EP.parent / '11-famous-kids/assets/raw') + '/'; R10 = str(EP.parent / '10-complete-history/assets/raw') + '/'; TAKE = 11; GO = '#35d6b8'; PINK = '#ff7ac8'; N = 20
def B(n):
    for r in (R, R16, R11, R10):
        if Path(r + n + '_00.png').exists(): return back(r + n + '_00.png').copy()
    raise FileNotFoundError(n)
STAND, DANCE, POINT, SHOCK = pieces(R + 'host_a_00.png', 4); STAR, PUFF, SAT, SPECS = pieces(R + 'host_b_00.png', 4); CARD, CAMERA, ROLLER, STICKS = pieces(R + 'things_00.png', 4); TIN0, TIN1 = pieces(R + 'tin_00.png', 2); _, _, DIPLOMA, CUP = pieces(R16 + 'things_00.png', 4)
PIG = dict(stand=STAND, dance=DANCE, point=POINT, shock=SHOCK, star=STAR, puff=PUFF, sat=SAT, specs=SPECS)
def pig(im, pose, x, foot, z=1., t=0., flip=False, shadow='#05060f'):
    s = PIG[pose]; br = 1 + .018 * math.sin(t * 2.6)
    if pose == 'star': stand(im, s, x, foot - 14 * z * abs(math.sin(t * 6)), z, 1, 1, flip, 0, shadow)
    elif pose == 'dance': stand(im, s, x + 5 * z * math.sin(t * 6), foot - 5 * z * abs(math.sin(t * 6)), z, 1, 1, flip, 7 * math.sin(t * 6), shadow)
    elif pose == 'puff': q = .05 * math.sin(t * 9); stand(im, s, x, foot, z, 1 - q, 1 + q, flip, 0, shadow)
    elif pose == 'shock': stand(im, s, x + .8 * math.sin(t * 40), foot, z, 1, 1, flip, 0, shadow)
    else: stand(im, s, x, foot, z, 2 - br, br, flip, 0, shadow)
def item(im, s, x, y, z=1., rot=0): stand(im, s, x, y, z, rot=rot, shadow=None)
def tin(im, x, foot, z=1., t=0., talk=False, flip=False):
    s = TIN1 if talk and math.sin(t * 15) > -.3 else TIN0; stand(im, s, x, foot + (0 if talk else 1.2 * math.sin(t * 2.4)), z, 1, 1, flip, (3 * math.sin(t * 9)) if talk else 1.5 * math.sin(t * 1.7), '#05060f')
def lit(im, amb, *pools):
    L = Light(amb); [L.pool(*p) for p in pools]; return L.apply(im)
def flick(t, k=0): return .1 * math.sin(t * 13 + k) * math.sin(t * 5 + k)
def void(t, col=GO, k=1.): return lit(Image.new('RGB', (W, H), '#7f8fc0'), (.13 * k, .15 * k, .3 * k), (320, 200, 300, col, .42 + .03 * math.sin(t * 2)))
def fact(h, t, n, a, title=None):
    """The counter in the corner: which of the twenty this is. It arrives with a small bounce when the number is said."""
    if t < a: return
    k = ease(t, a, a + .22); w = 62; plate(h, 20, 14, 20 + w, 46, GO); text(h, 20 + w / 2, 30 - round(5 * math.sin(math.pi * k) * (k < 1)), f'{n}/{N}', 'm', GO, 'mm', 1)
    if title and t > a + .35: w2 = round(width(title, 's')) + 18; plate(h, 24 + w, 18, 24 + w + w2, 42, '#3a4a7c'); text(h, 24 + w + w2 / 2, 30, title, 's', CREAM, 'mm', 0)
def said(h, s='HIS WORDS', x=560, c=MINT): note(h, 18, s, c, min(x, 616 - (width(s, 's') + 18) / 2))
TV = (397, 50, 523, 131)                                                              # the screen in the living room picture
def lounge(t, glow=1., tint='#bff5ea', dawn=1.):
    im = B('lounge'); x0, y0, x1, y1 = TV; ImageDraw.Draw(im).rectangle(TV, fill=tint); return lit(im, (.86 * dawn, .88 * dawn, 1. * dawn), ((x0 + x1) // 2, 150, 170, tint, .28 * glow + .03 * math.sin(t * 7) * glow))
def screen(im, col='#bff5ea'):
    """Wipe the television and hand back something to draw on it with."""
    d = ImageDraw.Draw(im); d.rectangle(TV, fill=col); return d
def notes(im, t, x, y, n=5, col='#fff2b0', rise=70, spread=50, sp=.35):
    """Music, drawn as music."""
    d = ImageDraw.Draw(im)
    for k in range(n):
        g = random.Random(k * 13 + 3); q = (t * sp * (.7 + .6 * g.random()) + g.random()) % 1; xx = x + (g.random() - .5) * spread + 8 * math.sin(q * 6 + k); yy = y - rise * q
        if q < .92: d.ellipse((xx - 3, yy - 2, xx + 2, yy + 2), fill=col, outline='#05060f'); d.line((xx + 2, yy, xx + 2, yy - 10), fill=col); d.line((xx + 2, yy - 10, xx + 6, yy - 8), fill=col)
def sheet(x0, y0, x1, y1, tint='#efe2c0'):
    im = Image.new('RGB', (W, H), '#1c1418'); d = ImageDraw.Draw(im); [d.line((0, y, W, y + 6), fill='#241a1e') for y in range(0, H, 14)]; d.rectangle((x0 + 6, y0 + 8, x1 + 6, y1 + 8), fill='#0c080c'); d.rectangle((x0, y0, x1, y1), fill=tint); d.rectangle((x0 + 5, y0 + 5, x1 - 5, y1 - 5), outline='#b9a678'); return im
def band(h, y0=296, y1=348):
    """A soft dark strip behind the captions, for shots where the picture itself is full of words."""
    a = Image.new('L', (W, H), 0); d = ImageDraw.Draw(a); [d.line((0, y, W, y), fill=int(225 * min(1, (y - y0) / 14, (y1 - y) / 14 + .4))) for y in range(y0, y1)]; h.paste('#0a0812', (0, 0), a)
def confetti(im, t, n=50, cols=('#ff5aa8', '#5fd4ff', '#ffd23f', '#8dff4a')):
    d = ImageDraw.Draw(im)
    for k in range(n): g = random.Random(k); q = (t * (.12 + .1 * g.random()) + g.random()) % 1; x = g.random() * W + 14 * math.sin(t * 2 + k); w = 1 + 3 * abs(math.sin(t * 5 + k)); d.rectangle((x, q * 360, x + w, q * 360 + 3), fill=cols[k % len(cols)])
def coin(im, x, y, t, r=5, k=0):
    d = ImageDraw.Draw(im); w = max(1, r * abs(math.cos(t * 7 + k))); d.ellipse((x - w, y - r, x + w, y + r), fill='#ffcf4a', outline='#7a4a10')
def shower(im, t, a, x, y0, y1, n=18, spread=60, r=5):
    for k in range(n):
        g = random.Random(k * 5 + 1); q = (t - a) / .8 - k * .13
        if 0 < q < 1: coin(im, x + (g.random() - .5) * spread, mix(y0, y1, q * q), t, r, k)
def meter(h, x, y, w, k, col=GO, hh=10):
    d = ImageDraw.Draw(h); d.rectangle((x, y, x + w, y + hh), fill='#1c2540', outline='#46527a'); k > 0 and d.rectangle((x + 1, y + 1, x + 1 + (w - 2) * clamp(k), y + hh - 1), fill=col)
CUPG = Image.merge('RGBA', (*[CUP.convert('L')] * 3, CUP.getchannel('A')))
def phone(im, x, y, lines, t, a, col='#2f7cf6', z=1., who=None):
    """A mobile phone, drawn. One message arrives at time a. Whose phone it is, is in the narration."""
    d = ImageDraw.Draw(im); w, hh = round(150 * z), round(250 * z); d.rounded_rectangle((x - w // 2 + 5, y - hh // 2 + 7, x + w // 2 + 5, y + hh // 2 + 7), 14, fill='#05060f'); d.rounded_rectangle((x - w // 2, y - hh // 2, x + w // 2, y + hh // 2), 14, fill='#14182c', outline='#05060f', width=2); d.rounded_rectangle((x - w // 2 + 7, y - hh // 2 + 18, x + w // 2 - 7, y + hh // 2 - 18), 6, fill='#eef1f7'); d.ellipse((x - 3, y - hh // 2 + 7, x + 3, y - hh // 2 + 13), fill='#3a4160')
    if who: text(im, x, y - hh // 2 + 30, who, 's', '#59617a', 'mm', 0)
    if t < a: q = int((t * 3) % 4); [d.ellipse((x + w // 2 - 46 + 9 * i, y + hh // 2 - 44, x + w // 2 - 41 + 9 * i, y + hh // 2 - 39), fill='#9aa3bd') for i in range(q)]; return
    k = ease(t, a, a + .18); n = len(lines); bw = max(round(width(s, 's')) for s in lines) + 16; bh = 14 * n + 10; bx1 = x + w // 2 - 13; by0 = y - bh // 2 + round(14 * (1 - k)) + 6
    d.rounded_rectangle((bx1 - bw, by0, bx1, by0 + bh), 8, fill=col); [text(im, bx1 - bw / 2, by0 + 12 + 14 * i, s, 's', '#ffffff', 'mm', 0) for i, s in enumerate(lines)]
def book(im, x, y, z=1., rot=0, col='#ff8a2a'):
    """A picture book, drawn. Ours: a plain cover with a small volcano on it."""
    w, hh = round(120 * z), round(96 * z); b = Image.new('RGBA', (w + 12, hh + 12), (0, 0, 0, 0)); d = ImageDraw.Draw(b); d.rectangle((8, 8, w + 8, hh + 8), fill='#05060f'); d.rectangle((2, 2, w + 2, hh + 2), fill=col, outline='#05060f'); d.rectangle((2, 2, 2 + round(9 * z), hh + 2), fill='#c8581a', outline='#05060f')
    cx, cy = w // 2 + 8, hh // 2 + 12; d.polygon([(cx - 34 * z, cy + 26 * z), (cx - 9 * z, cy - 14 * z), (cx + 9 * z, cy - 14 * z), (cx + 34 * z, cy + 26 * z)], fill='#5a3a2a', outline='#05060f'); d.polygon([(cx - 9 * z, cy - 14 * z), (cx + 9 * z, cy - 14 * z), (cx + 4 * z, cy - 2 * z), (cx - 2 * z, cy + 8 * z), (cx - 6 * z, cy - 3 * z)], fill='#ffe14a'); d.ellipse((cx - 8 * z, cy - 30 * z, cx + 2 * z, cy - 20 * z), fill='#fff3c0'); d.ellipse((cx + 2 * z, cy - 36 * z, cx + 10 * z, cy - 28 * z), fill='#fff3c0')
    b = b.rotate(rot, Image.Resampling.NEAREST, expand=True); im.paste(b, (round(x - b.width / 2), round(y - b.height / 2)), b)
def store(t, k=1.): return lit(B('store'), (k, k, k), (300, 110, 150, '#ffd9a0', .22 * k + flick(t) * .3))
def garage(t, k=1., glow=.35): return lit(B('garage'), (k, k, k), (372, 140, 150, '#ffb060', glow * k + flick(t) * .4))
def accent(t): return lit(B('accent'), (1., 1., 1.), (420, 290, 90, '#ffd27a', .2 + flick(t)))
def barn(t, k=1.): return lit(B('barn'), (k, k, k), (320, 200, 140, '#ffcf80', .22 * k + .02 * math.sin(t * 2)))
def barnin(t, k=1.): return lit(B('barnin'), (k, k, k), (430, 160, 110, '#9dff8a', .12 * k), (150, 250, 120, '#ffd9a0', .18 * k + flick(t) * .3))
def theatre(t, k=1.): im = lit(B('theatre'), (k, k, k), (321, 136, 120, '#ffe2a8', .3 * k + .05 * math.sin(t * 4))); confetti(im, t, 40); return im
def school(t): return lit(B('classroom'), (1., 1., 1.), (320, 120, 200, '#fff2c8', .15))
def lab(h, a, b=None, c=AMBER, x=450, y=26):
    """A label that cannot leave the frame: big line a, small line b above it."""
    w = round(max(width(a, 'm'), width(b or '', 's')) + 26) // 2; tag(h, y, a, b, c, max(18 + w, min(x, 622 - w)))
def lines(h, y, rows, t, c=CREAM, k='l', gap=30, x=320):
    """Big words, one line at a time: rows = [(time, words)]."""
    [text(h, x, y + gap * i, s, k, c, 'mm', 2) for i, (a, s) in enumerate(rows) if t > a]
def kitchen(t, warm=.15): return lit(B('kitchen'), (1., 1., 1.), (90, 110, 120, '#bfe0ff', .25), (320, 230, 110, '#ffd9a0', warm))
RSIT = pieces(R16 + 'host_a_00.png', 4)[0]; RGRAD = pieces(R16 + 'host_b_00.png', 4)[1]                                # the pig from the Ms Rachel film, in her headband
