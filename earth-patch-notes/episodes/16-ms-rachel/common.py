"""Shared set pieces: the pig in the headband, the television, the sock, the dolls and the fact counter. Some rooms are borrowed from episodes 10 and 11.
Ms Rachel is never drawn or imitated, and neither is anybody in her family. The pig is a pig."""
import os, sys; os.environ['EPN_WIDE'] = '1'
from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.wide import *
R = str(EP / 'assets/raw') + '/'; R11 = str(EP.parent / '11-famous-kids/assets/raw') + '/'; R10 = str(EP.parent / '10-complete-history/assets/raw') + '/'; TAKE = 11; PINK = '#ff7ac8'; N = 25
def B(n):
    for r in (R, R11, R10):
        if Path(r + n + '_00.png').exists(): return back(r + n + '_00.png').copy()
    raise FileNotFoundError(n)
SIT, WAVE, POINT, SHOCK = pieces(R + 'host_a_00.png', 4); SING, GRAD, NAP, JOY = pieces(R + 'host_b_00.png', 4); FLUTE, BAND, DIPLOMA, CUP = pieces(R + 'things_00.png', 4); SOCK0, SOCK1 = pieces(R + 'sock_00.png', 2); DOLLS = pieces(R + 'dolls_00.png', 4)
PIG = dict(sit=SIT, wave=WAVE, point=POINT, shock=SHOCK, sing=SING, grad=GRAD, nap=NAP, joy=JOY)
def pig(im, pose, x, foot, z=1., t=0., flip=False, shadow='#05060f'):
    s = PIG[pose]; br = 1 + .018 * math.sin(t * 2.6)
    if pose == 'joy': stand(im, s, x, foot - 12 * z * abs(math.sin(t * 5)), z, 1, 1, flip, 0, shadow)
    elif pose == 'wave': stand(im, s, x, foot, z, 1, br, flip, 3 * math.sin(t * 7), shadow)
    elif pose == 'sing': stand(im, s, x, foot, z, 1 - .03 * math.sin(t * 9), 1 + .03 * math.sin(t * 9), flip, 2 * math.sin(t * 4.5), shadow)
    elif pose == 'shock': stand(im, s, x + .8 * math.sin(t * 40), foot, z, 1, 1, flip, 0, shadow)
    else: stand(im, s, x, foot, z, 2 - br, br, flip, 0, shadow)
def item(im, s, x, y, z=1., rot=0): stand(im, s, x, y, z, rot=rot, shadow=None)
def sock(im, x, foot, z=1., t=0., talk=False, flip=False):
    s = SOCK1 if talk and math.sin(t * 19) > -.2 else SOCK0; stand(im, s, x, foot + (0 if talk else 1.5 * math.sin(t * 2.4)), z, 1, 1, flip, (4 * math.sin(t * 11)) if talk else 2 * math.sin(t * 1.7), None)
def lit(im, amb, *pools):
    L = Light(amb); [L.pool(*p) for p in pools]; return L.apply(im)
def flick(t, k=0): return .1 * math.sin(t * 13 + k) * math.sin(t * 5 + k)
def void(t, col=PINK, k=1.): return lit(Image.new('RGB', (W, H), '#7f8fc0'), (.13 * k, .15 * k, .3 * k), (320, 200, 300, col, .42 + .03 * math.sin(t * 2)))
def fact(h, t, n, a, title=None):
    """The counter in the corner: which of the twenty-five this is. It arrives with a small bounce when the number is said."""
    if t < a: return
    k = ease(t, a, a + .22); w = 62; plate(h, 20, 14, 20 + w, 46, PINK); text(h, 20 + w / 2, 30 - round(5 * math.sin(math.pi * k) * (k < 1)), f'{n}/{N}', 'm', PINK, 'mm', 1)
    if title and t > a + .35: w2 = round(width(title, 's')) + 18; plate(h, 24 + w, 18, 24 + w + w2, 42, '#3a4a7c'); text(h, 24 + w + w2 / 2, 30, title, 's', CREAM, 'mm', 0)
def said(h, s='HER WORDS', x=560, c=MINT): note(h, 18, s, c, min(x, 616 - (width(s, 's') + 18) / 2))
TV = (397, 50, 523, 131)                                                              # the screen in the living room picture
def lounge(t, glow=1., tint='#ffc9de', dawn=1.):
    im = B('lounge'); x0, y0, x1, y1 = TV; return lit(im, (.86 * dawn, .88 * dawn, 1. * dawn), ((x0 + x1) // 2, 150, 170, tint, .28 * glow + .03 * math.sin(t * 7) * glow))
def screen(im, col='#ffc9de'):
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
def cardigan(im, x, y, z=1.):
    """A red zip-up cardigan on a hanger. Drawn, not generated: it stands for a man we are not going to draw."""
    d = ImageDraw.Draw(im); P = lambda pts: [(x + a * z, y + b * z) for a, b in pts]; red, dk, hi = '#c8322e', '#7d1a1c', '#e8574a'
    d.line(P([(-34, 4), (0, -14), (34, 4)]), fill='#c9a86a', width=max(2, round(2 * z))); d.arc((x - 5 * z, y - 26 * z, x + 5 * z, y - 14 * z), 180, 90, fill='#c9a86a', width=2)
    d.polygon(P([(-34, 2), (-58, 18), (-50, 86), (-34, 84), (-30, 30)]), fill=dk, outline='#05060f'); d.polygon(P([(34, 2), (58, 18), (50, 86), (34, 84), (30, 30)]), fill=dk, outline='#05060f')
    d.polygon(P([(-34, 2), (-10, -8), (0, 12), (10, -8), (34, 2), (32, 96), (-32, 96)]), fill=red, outline='#05060f'); d.polygon(P([(-10, -8), (0, 12), (10, -8), (5, -10), (0, 2), (-5, -10)]), fill='#f0ead6', outline='#05060f')
    d.line(P([(0, 12), (0, 96)]), fill=dk, width=max(2, round(2 * z))); d.rectangle((x - 32 * z, y + 88 * z, x + 32 * z, y + 96 * z), fill=dk); d.line(P([(-24, 14), (-24, 84)]), fill=hi); [d.rectangle((x - 2 * z, y + (22 + 16 * i) * z, x + 2 * z, y + (26 + 16 * i) * z), fill='#f6d56b') for i in range(4)]
def tee(im, x, y, z=1.):
    """A white T-shirt printed with the outline of a man's head. Whose head is his own business."""
    d = ImageDraw.Draw(im); P = lambda pts: [(x + a * z, y + b * z) for a, b in pts]
    d.polygon(P([(-30, 0), (-58, 14), (-48, 38), (-32, 30), (-32, 96), (32, 96), (32, 30), (48, 38), (58, 14), (30, 0), (12, 8), (-12, 8)]), fill='#f1efe6', outline='#05060f'); d.arc((x - 13 * z, y - 6 * z, x + 13 * z, y + 12 * z), 0, 180, fill='#b9b5a6', width=2)
    d.ellipse((x - 11 * z, y + 26 * z, x + 11 * z, y + 52 * z), fill='#1b2140'); d.polygon(P([(-22, 82), (-18, 60), (-6, 52), (6, 52), (18, 60), (22, 82)]), fill='#1b2140')
def shelf(t, n=1):
    """A toy shop shelf, with n dolls on it. Only the first one is the real thing, and even that is our own doll."""
    im = Image.new('RGB', (W, H), '#231a2c'); d = ImageDraw.Draw(im); [d.line((0, y, W, y), fill='#2b2136') for y in range(0, H, 9)]; d.rectangle((40, 250, 600, 262), fill='#8a5a2c', outline='#3a2412'); d.rectangle((40, 262, 600, 268), fill='#5c3a1a'); [d.rectangle((x, 268, x + 8, 300), fill='#3a2412') for x in (70, 562)]
    for i in range(n): stand(im, DOLLS[i], 130 + 126 * i, 251, 1.55, 1, 1 + (.02 * math.sin(t * 3 + i) if i else 0), False, (0, 3 * math.sin(t * 2.3), -5 + 2 * math.sin(t * 3), 4 * math.sin(t * 5))[i], '#05060f')
    return lit(im, (.8, .8, .92), (130, 180, 110, '#ffe2a8', .55), (420, 190, 200, '#ff8ad0', .16 * (n > 1)))
def meter(h, x, y, w, k, col=PINK, hh=10):
    d = ImageDraw.Draw(h); d.rectangle((x, y, x + w, y + hh), fill='#1c2540', outline='#46527a'); k > 0 and d.rectangle((x + 1, y + 1, x + 1 + (w - 2) * clamp(k), y + hh - 1), fill=col)
def studio(t, k=1.): return lit(B('studio'), (k, k, k), (421, 80, 90, '#fff2d8', .35 * k), (528, 130, 110, '#8dff6a', .12 * k))
def kitchen(t, warm=.15): return lit(B('kitchen'), (1., 1., 1.), (90, 110, 120, '#bfe0ff', .25), (320, 230, 110, '#ffd9a0', warm))
def rail(t): return lit(B('rail'), (1., 1., 1.), (300, 60, 150, '#ffb0dc', .2))
def asked(t, n=-1, dawn=1.):
    """The television asks its question (n < 0), or waits with n dots."""
    im = lounge(t, 1.2, dawn=dawn); d = screen(im, '#fff0f6'); cx, cy = (TV[0] + TV[2]) // 2, (TV[1] + TV[3]) // 2
    if n < 0: text(im, cx, cy, '?', 'title', '#b0306a', 'mm', 0)
    else: [d.ellipse((cx - 34 + 28 * i, cy - 5, cx - 24 + 28 * i, cy + 5), fill='#b0306a') for i in range(min(3, n))]
    return im
CUPG = Image.merge('RGBA', (*[CUP.convert('L')] * 3, CUP.getchannel('A')))
