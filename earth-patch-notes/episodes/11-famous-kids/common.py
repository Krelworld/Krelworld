"""Shared set pieces: the theatre, the piggy bank, the cat, the coins."""
import os, sys; os.environ['EPN_WIDE'] = '1'
from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.wide import *
R = str(EP / 'assets/raw') + '/'; TAKE = 11
def B(n): return back(R + n + '_00.png').copy()
HOPE, TROT, SHOCK, LOCK = pieces(R + 'pig_a_00.png', 4); UPSIDE, GLEE, PHONES, NAP = pieces(R + 'pig_b_00.png', 4); SIT, PAD, ROLL = pieces(R + 'cat_00.png', 3); PAIL, WHISTLE, DOLL, PADLOCK, PUMP = pieces(R + 'things_00.png', 5)
PIG = dict(hope=HOPE, trot=TROT, shock=SHOCK, lock=LOCK, upside=UPSIDE, glee=GLEE, phones=PHONES, nap=NAP)
def pig(im, pose, x, foot, z=1., t=0., flip=False, shadow='#05060f'):
    s = PIG[pose]; br = 1 + .018 * math.sin(t * 2.6)
    if pose == 'trot': q = t * 7; stand(im, s, x, foot - abs(3 * z * math.sin(q)), z, 1, 1, flip, 4 * math.sin(q), shadow)
    elif pose == 'glee': stand(im, s, x, foot - 13 * z * abs(math.sin(t * 5)), z, 1, 1, flip, 0, shadow)
    elif pose == 'upside': stand(im, s, x, foot, z, 1, 1, flip, 5 * math.sin(t * 2.2), shadow)
    elif pose == 'shock': stand(im, s, x + .8 * math.sin(t * 40), foot, z, 1, 1, flip, 0, shadow)
    else: stand(im, s, x, foot, z, 2 - br, br, flip, 0, shadow)
def cat(im, pose, x, foot, z=1., t=0., flip=False, shadow='#05060f'):
    s = dict(sit=SIT, pad=PAD, roll=ROLL)[pose]
    if pose == 'pad': stand(im, s, x, foot - abs(2 * z * math.sin(t * 6)), z, 1, 1, flip, 2 * math.sin(t * 6), shadow)
    else: br = 1 + .015 * math.sin(t * 3); stand(im, s, x, foot, z, 2 - br, br, flip, (3 * math.sin(t * 3)) if pose == 'roll' else 0, shadow)
def coin(im, x, y, t, r=5, k=0):
    d = ImageDraw.Draw(im); w = max(1, r * abs(math.cos(t * 7 + k))); d.ellipse((x - w, y - r, x + w, y + r), fill='#ffcf4a', outline='#7a4a10'); w > 2 and d.line((x - w * .3, y - r * .5, x - w * .3, y + r * .5), fill='#fff2b0')
def shower(im, t, a, x, y0, y1, n=18, spread=60, r=5):
    """Coins falling from y0 to y1 from time a."""
    for k in range(n):
        g = random.Random(k * 5 + 1); q = (t - a) / .8 - k * .13
        if 0 < q < 1: coin(im, x + (g.random() - .5) * spread, mix(y0, y1, q * q), t, r, k)
def flow(im, t, a, b, p, q, n=10, arc=60, r=5):
    """Coins flying from p to q between times a and b, in an arc."""
    for k in range(n):
        u = (t - a) / max(.1, b - a) * 1.6 - k * .6 / n
        if 0 < u < 1: coin(im, mix(p[0], q[0], u), mix(p[1], q[1], u) - arc * math.sin(math.pi * u), t, r, k)
def lit(im, amb, *pools):
    L = Light(amb); [L.pool(*p) for p in pools]; return L.apply(im)
def flick(t, k=0): return .1 * math.sin(t * 13 + k) * math.sin(t * 5 + k)
def theatre(t, spot=1., x=320):
    im = lit(B('stage'), (.78, .8, .9), (x, 255, 110, '#ffe2a8', .7 * spot + .03 * math.sin(t * 3)), (70, 130, 70, '#ffb55e', .3 + flick(t)), (570, 130, 70, '#ffb55e', .3 + flick(t, 2))); motes(im, t, 30, '#ffe9b8', 80, 270, 5, 8); return im
def sheet(x0, y0, x1, y1, t=0, tint='#efe2c0'):
    """A sheet of old paper on a dark desk."""
    im = Image.new('RGB', (W, H), '#1c1418'); d = ImageDraw.Draw(im); [d.line((0, y, W, y + 6), fill='#241a1e') for y in range(0, H, 14)]; d.rectangle((x0 + 6, y0 + 8, x1 + 6, y1 + 8), fill='#0c080c'); d.rectangle((x0, y0, x1, y1), fill=tint); d.rectangle((x0 + 5, y0 + 5, x1 - 5, y1 - 5), outline='#b9a678'); return im
def confetti(im, t, n=50, cols=('#ff5aa8', '#5fd4ff', '#ffd23f', '#8dff4a')):
    d = ImageDraw.Draw(im)
    for k in range(n): g = random.Random(k); q = (t * (.12 + .1 * g.random()) + g.random()) % 1; x = g.random() * W + 14 * math.sin(t * 2 + k); w = 1 + 3 * abs(math.sin(t * 5 + k)); d.rectangle((x, q * 360, x + w, q * 360 + 3), fill=cols[k % len(cols)])
def bob(im, t, box, step=26, amp=1.5, sp=9):
    """A crowd that can't keep still: little oval patches of it, each hopping in its own time."""
    src = im.copy(); x0, y0, x1, y1 = box
    for r, y in enumerate(range(y0, y1 - step, step)):
        for c, x in enumerate(range(x0, x1 - step, step)):
            g = random.Random(r * 97 + c); dy = round(amp * max(0, math.sin(t * sp * (.7 + .5 * g.random()) + 6 * g.random())))
            if dy: im.paste(src.crop((x, y, x + step, y + step + 6)), (x, y - dy), oval(step, step + 6))
    return im
def lens(t, k):
    """Camera flashes / phone lights in a crowd."""
    g = random.Random(int(t * 7) * 31 + k); return g.random(), g.random(), g.random()
def flashes(im, t, box, n=5):
    d = ImageDraw.Draw(im)
    for k in range(n):
        a, b, c = lens(t, k)
        if c > .45: x = box[0] + a * (box[2] - box[0]); y = box[1] + b * (box[3] - box[1]); d.line((x - 4, y, x + 4, y), fill='#ffffff'); d.line((x, y - 4, x, y + 4), fill='#ffffff')
    return im
def stack(im, x, foot, n, w=26, h=4):
    """A pile of n gold coins."""
    d = ImageDraw.Draw(im)
    for i in range(int(n)): y = foot - i * h; o = round(1.5 * math.sin(i * 2.3)); d.ellipse((x - w / 2 + o, y - 7, x + w / 2 + o, y), fill='#c98a1c' if i % 2 else '#e0a02a', outline='#6b430c')
    if n >= 1: y = foot - (int(n) - 1) * h; o = round(1.5 * math.sin((int(n) - 1) * 2.3)); d.ellipse((x - w / 2 + o, y - 7, x + w / 2 + o, y), fill='#ffd863', outline='#6b430c')
