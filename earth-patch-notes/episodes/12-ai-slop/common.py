"""Shared set pieces: the bucket, the slop, the word machine."""
import os, sys; os.environ['EPN_WIDE'] = '1'
from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.wide import *
R = str(EP / 'assets/raw') + '/'; TAKE = 11; GREEN = '#7dff5a'
def B(n):
    im = back(R + n + '_00.png').copy()
    if n == 'engine': c = im.crop((34, 0, 604, 360)); m = c.transpose(Image.FLIP_LEFT_RIGHT); im.paste(m.crop((536, 0, 570, 360)), (0, 0)); im.paste(m.crop((0, 0, 36, 360)), (604, 0)); im.paste(c, (34, 0))   # the picture came with white edges
    return im
EMPTY, HALF, FULL, OVER = pieces(R + 'bucket_a_00.png', 4); SLEEP, READ, PHONES, CLEAN = pieces(R + 'bucket_b_00.png', 4); SEAT, BOOK, BIN, CUP, BEER, JAG = pieces(R + 'things_00.png', 6)
BKT = dict(empty=EMPTY, half=HALF, full=FULL, over=OVER, sleep=SLEEP, read=READ, phones=PHONES, clean=CLEAN)
def bucket(im, pose, x, foot, z=1., t=0., flip=False, walk=False, shadow='#05060f'):
    s = BKT[pose]; br = 1 + .02 * math.sin(t * 2.6)
    if walk: q = t * 7; stand(im, s, x, foot - abs(3 * z * math.sin(q)), z, 1, 1, flip, 5 * math.sin(q), shadow)
    elif pose == 'over': stand(im, s, x + .8 * math.sin(t * 34), foot, z, 1, 1, flip, 0, shadow)
    elif pose == 'clean': stand(im, s, x, foot - 12 * z * abs(math.sin(t * 5)), z, 1, 1, flip, 0, shadow)
    else: stand(im, s, x, foot, z, 2 - br, br, flip, 0, shadow)
def blob(d, x, y, r, c='#58d23a'): d.ellipse((x - r, y - r, x + r, y + r), fill=c, outline='#1d5a14'); r > 3 and d.ellipse((x - r * .5, y - r * .6, x - r * .1, y - r * .2), fill='#d8ffc0')
def gloop(im, t, a, x, y0, y1, n=6, r=6):
    """Drops of slop falling from y0 into something at y1, from time a."""
    d = ImageDraw.Draw(im)
    for k in range(n):
        g = random.Random(k * 7 + 3); q = (t - a) / .55 - k * .22
        if 0 < q < 1: y = mix(y0, y1, q * q); rr = r * (.6 + .6 * g.random()); xx = x + (g.random() - .5) * 14; blob(d, xx, y, rr); d.line((xx, y - rr, xx, y - rr - 9 * q), fill='#58d23a', width=2)
        elif 1 <= q < 1.7: e = q - 1; [blob(d, x + s * 34 * e, y1 - 22 * math.sin(math.pi * e / .7), 2) for s in (-1, 1)]
def flood(im, t, level, seed=0):
    """Slop rising from the bottom of the picture to height `level` in pixels."""
    if level <= 0: return im
    d = ImageDraw.Draw(im); pts = [(x, 360 - level + 4 * math.sin(x * .03 + t * 1.6 + seed) + 3 * math.sin(x * .071 - t * 2.1)) for x in range(0, W + 9, 8)]; d.polygon(pts + [(W, 360), (0, 360)], fill='#3da32a'); d.line(pts, fill='#a6ff7c', width=3); d.line([(x, y + 5) for x, y in pts], fill='#62d044', width=2)
    for k in range(14):
        g = random.Random(k * 13 + seed); x = g.random() * W; q = (t * (.2 + .2 * g.random()) + g.random()) % 1; r = 2 + 5 * g.random(); y = 360 - level * q * .92 + r; d.ellipse((x - r, y - r, x + r, y + r), outline='#a6ff7c')
    return im
def lit(im, amb, *pools):
    L = Light(amb); [L.pool(*p) for p in pools]; return L.apply(im)
def flick(t, k=0): return .1 * math.sin(t * 13 + k) * math.sin(t * 5 + k)
def sheet(x0, y0, x1, y1, tint='#efe2c0'):
    im = Image.new('RGB', (W, H), '#1c1418'); d = ImageDraw.Draw(im); [d.line((0, y, W, y + 6), fill='#241a1e') for y in range(0, H, 14)]; d.rectangle((x0 + 6, y0 + 8, x1 + 6, y1 + 8), fill='#0c080c'); d.rectangle((x0, y0, x1, y1), fill=tint); d.rectangle((x0 + 5, y0 + 5, x1 - 5, y1 - 5), outline='#b9a678'); return im
WORDS = 'THE MOON OF CHEESE THUS PIGS NEVER A SQUARE LAW IS SOUP THEREFORE KING UPON WHICH BLUE GEESE AND NOT TUESDAY MOST LOUDLY EVERY HAT SHALL BE ONION WITHOUT FEAR PROVES TWELVE'.split()
def blocks(t, turns, glow=None):
    """The machine's word blocks, close up. At each time in `turns` they all flip over. glow=(row, first, count) lights up a run of words."""
    im = Image.new('RGB', (W, H), '#1a0f0c'); d = ImageDraw.Draw(im); past = [a for a in turns if t >= a]; n = len(past); q = clamp((t - past[-1]) / .55) if past else 1.
    for r in range(9):
        d.line((0, r * 40 + 20, W, r * 40 + 20), fill='#5a4632', width=2)
        for c in range(8):
            g = random.Random(r * 53 + c * 7 + (n if q > .5 + .04 * (c % 3) else n - 1) * 977); w = g.choice(WORDS); k = abs(math.cos(math.pi * q)) if q < 1 else 1.; x, y = c * 80 + 40, r * 40 + 20; hh = max(1, 16 * k); on = glow and r == glow[0] and glow[1] <= c < glow[1] + glow[2]
            d.rectangle((x - 37, y - hh, x + 37, y + hh), fill='#a87642' if (r + c) % 2 else '#99693a', outline='#3a2212'); k > .5 and d.rectangle((x - 33, y - hh + 4, x + 33, y + hh - 4), fill='#ffe07a' if on else '#efe2c0'); k > .8 and text(im, x, y, glow[3][c - glow[1]] if on else w, 's', '#3a2212', outline=0)
    return im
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
