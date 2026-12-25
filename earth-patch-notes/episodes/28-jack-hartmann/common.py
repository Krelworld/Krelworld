"""Shared set pieces: the pig with the moustache, the television, the fact counter. Some rooms are borrowed from episodes 10, 11, 16, 18 and 26.
Jack Hartmann is a real person. He is named, quoted from published interviews, and never drawn or imitated. Nor is his wife. The pig is a pig."""
import os, sys; os.environ['EPN_WIDE'] = '1'
from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.wide import *
R = str(EP / 'assets/raw') + '/'; R26 = str(EP.parent / '26-salish/assets/raw') + '/'; R18 = str(EP.parent / '18-danny-go/assets/raw') + '/'; R16 = str(EP.parent / '16-ms-rachel/assets/raw') + '/'; R11 = str(EP.parent / '11-famous-kids/assets/raw') + '/'; R10 = str(EP.parent / '10-complete-history/assets/raw') + '/'; TAKE = 11; GO = '#ffd23f'; PINK = '#ff7ac8'; SKY = '#7fd0ff'; N = 20
def B(n):
    for r in (R, R26, R18, R16, R11, R10):
        if Path(r + n + '_00.png').exists(): return back(r + n + '_00.png').copy()
    raise FileNotFoundError(n)
STAND, CHEER, POINT, SHOCK = pieces(R + 'host_a_00.png', 4); JUMP, STRUM, SAT, FROWN = pieces(R + 'host_b_00.png', 4); GUITAR, GOLF, PLUNGER, TASH = pieces(R + 'things_00.png', 4); JACKET, RECORD, DISC, CHEQUE = pieces(R + 'things2_00.png', 4); _, _, DIPLOMA, _ = pieces(R16 + 'things_00.png', 4); _, _, CUP, _ = pieces(R26 + 'things_00.png', 4)
PIG = dict(stand=STAND, cheer=CHEER, point=POINT, shock=SHOCK, jump=JUMP, strum=STRUM, sat=SAT, frown=FROWN)
def pig(im, pose, x, foot, z=1., t=0., flip=False, shadow='#05060f'):
    s = PIG[pose]; br = 1 + .018 * math.sin(t * 2.6)
    if pose == 'cheer': stand(im, s, x, foot - 10 * z * abs(math.sin(t * 6)), z, 1, 1, flip, 0, shadow)
    elif pose == 'jump': stand(im, s, x, foot - 22 * z * abs(math.sin(t * 5)), z, 1, 1, flip, 0, shadow)
    elif pose == 'strum': stand(im, s, x, foot, z, 2 - br, br, flip, 3 * math.sin(t * 6), shadow)
    elif pose == 'shock': stand(im, s, x + .8 * math.sin(t * 40), foot, z, 1, 1, flip, 0, shadow)
    else: stand(im, s, x, foot, z, 2 - br, br, flip, 0, shadow)
def item(im, s, x, y, z=1., rot=0): stand(im, s, x, y, z, rot=rot, shadow=None)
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
def darkroom(t, k=1.): return lit(B('darkroom'), (k, .92 * k, .92 * k), (412, 48, 150, '#ff3a2a', .3 * k + .05 * math.sin(t * 3)))
def library(t, k=1.): return lit(B('library'), (k, k, k), (440, 90, 170, '#fff2c8', .22 * k + .02 * math.sin(t * 2)))
def gym(t, k=1.): im = lit(B('gym'), (k, k, k), (330, 120, 200, '#fff2c8', .2 * k)); motes(im, t, 26, '#fff6dc', 120, 330, 6, 8); return im
def aisle(t, k=1.): im = B('aisle'); twinkle(im, t, 0, 50, 640, 140, 16, 3, '#fff6c8', 4); return lit(im, (k, k, 1.03 * k), (330, 250, 140, '#ffd9a0', .2 * k + flick(t) * .3))
def cabin(t, k=1.): im = B('cabin'); twinkle(im, t, 560, 40, 640, 250, 12, 5, '#fff6c8', 4); L = Light((k, k, k)); fire(L, 132, 240, 120, t, .5 * k); return L.apply(im)
def booth(t, k=1.): return lit(B('booth'), (k, k, k), (275, 40, 90, '#ff3a2a', (.35 + .25 * (math.sin(t * 3) > 0)) * k), (300, 150, 110, '#ffe2a8', .3 * k))
def bob(im, t, box, step=26, amp=1.5, sp=9):
    """A crowd that can't keep still: little patches of it, each hopping in its own time."""
    src = im.copy(); x0, y0, x1, y1 = box
    for r, y in enumerate(range(y0, y1 - step, step)):
        for c, x in enumerate(range(x0, x1 - step, step)):
            g = random.Random(r * 97 + c); dy = round(amp * max(0, math.sin(t * sp * (.7 + .5 * g.random()) + 6 * g.random())))
            if dy: im.paste(src.crop((x, y, x + step, y + step + 4)), (x, y - dy))
    return im
def mall(t, a=1., n=9):
    im = bob(B('mall'), t, (60, 200, 580, 356), 26, 2, 11); d = ImageDraw.Draw(im)
    for k in range(n):
        g = random.Random(int(t * 7) * 31 + k); x, y, on = 20 + g.random() * 600, 60 + g.random() * 270, g.random()
        if on > .45: d.line((x - 4, y, x + 4, y), fill='#ffffff'); d.line((x, y - 4, x, y + 4), fill='#ffffff')
    return lit(im, (a, a, 1.02 * a), (318, 220, 90, '#9adcff', .35 + .08 * math.sin(t * 4)))
def number(h, t, a, b, v, unit, c=GO, sub=None, y=120, fmt='{:.0f}'):
    """A big number that counts up to its value between a and b, with what it measures underneath."""
    k = ease(t, a, b); big(h, y, fmt.format(v * k), c, 'huge'); big(h, y + 66, unit, CREAM, 'big'); sub and t > b and note(h, y + 96, sub)
def dots(h, t, a, n, col, x0, y0, w=30):
    d = ImageDraw.Draw(h); m = int(n * ease(t, a, a + .9)); [d.rectangle((x0 + 7 * (i % w), y0 + 8 * (i // w), x0 + 7 * (i % w) + 4, y0 + 8 * (i // w) + 5), fill=col) for i in range(m)]
def polaroid(im, x, y, z=1., rot=0, col='#8fa0b8', label=None):
    """A blank instant photograph: a grey square in a white frame. Nobody is in it."""
    w, hh = round(64 * z), round(76 * z); b = Image.new('RGBA', (w + 8, hh + 8), (0, 0, 0, 0)); d = ImageDraw.Draw(b); d.rectangle((6, 6, w + 6, hh + 6), fill='#05060f'); d.rectangle((1, 1, w + 1, hh + 1), fill='#f4efe2', outline='#05060f'); d.rectangle((1 + round(6 * z), 1 + round(6 * z), w + 1 - round(6 * z), 1 + round(54 * z)), fill=col, outline='#3a4160')
    b = b.rotate(rot, Image.Resampling.NEAREST, expand=True); im.paste(b, (round(x - b.width / 2), round(y - b.height / 2)), b)
    if label: text(im, x, y + round(28 * z), label, 's', '#3a2a1c', 'mm', 0)
def words(c):
    """For writing a chapter: every paragraph with the time each word is said."""
    for i, (t, x, ws) in enumerate(c.par): print(f'--{i} {t:.2f}'); print(' '.join(f"{w[0]}@{t + w[1]:.1f}" for w in ws))
def tome(im, x, y, z=1., rot=0, col='#2f6f9f', title=()):
    """A plain hardback, drawn. Ours: a coloured cover and a few words."""
    w, hh = round(92 * z), round(120 * z); b = Image.new('RGBA', (w + 14, hh + 14), (0, 0, 0, 0)); d = ImageDraw.Draw(b); d.rectangle((9, 9, w + 9, hh + 9), fill='#05060f'); d.rectangle((2, 2, w + 2, hh + 2), fill=col, outline='#05060f'); d.rectangle((2, 2, 2 + round(8 * z), hh + 2), fill='#1c2540', outline='#05060f'); d.rectangle((2 + round(18 * z), 2 + round(14 * z), w - round(6 * z), 2 + round(18 * z)), fill='#f4efe2')
    [text(b, w / 2 + 8, 2 + round(40 * z) + round(15 * z) * i, s, 's' if z < 1.6 else 'm', '#f4efe2', 'mm', 0) for i, s in enumerate(title)]
    b = b.rotate(rot, Image.Resampling.NEAREST, expand=True); im.paste(b, (round(x - b.width / 2), round(y - b.height / 2)), b)
def bars(h, t, rows, x0=170, y0=250, bw=70, gap=44, top=150, col=GO):
    """A bar chart that grows: rows = [(time, label, value text, share of full height)]."""
    d = ImageDraw.Draw(h)
    for i, (a, lab_, val, k) in enumerate(rows):
        if t < a: continue
        x = x0 + i * (bw + gap); q = ease(t, a, a + .35); y = y0 - top * k * q; d.rectangle((x + 4, y + 4, x + bw + 4, y0 + 4), fill='#05060f'); d.rectangle((x, y, x + bw, y0), fill=col, outline='#05060f'); text(h, x + bw / 2, y0 + 14, lab_, 'm', CREAM, 'mm', 2); q > .9 and text(h, x + bw / 2, y - 16, val, 'l', col, 'mm', 2)
def paw(im, x, y, z=1., col='#8dffb0'):
    d = ImageDraw.Draw(im); d.ellipse((x - 30 * z, y - 10 * z, x + 30 * z, y + 40 * z), fill=col, outline='#05060f', width=2); [d.ellipse((x + dx * z - 12 * z, y + dy * z - 14 * z, x + dx * z + 12 * z, y + dy * z + 14 * z), fill=col, outline='#05060f', width=2) for dx, dy in ((-36, -22), (-13, -42), (13, -42), (36, -22))]
def stage(t, k=1.): return lit(B('stage'), (.8 * k, .82 * k, .95 * k), (320, 230, 130, '#ffe2a8', .5 * k + .04 * math.sin(t * 3)))
def rules(t, rows, title='THE RULES'):
    """The house rules, on a sheet of paper: rows = [(time, words)]."""
    im = sheet(100, 40, 540, 290); text(im, 320, 68, title, 'xl', '#3a2a1c', 'mm', 0); d = ImageDraw.Draw(im); d.line((130, 90, 510, 90), fill='#3a2a1c')
    for i, (a, s) in enumerate(rows):
        y = 124 + 44 * i; text(im, 132, y, f'{i + 1}.', 'l', '#7a1f1f', 'lm', 0); text(im, 162, y, s, 'l', '#1c1418', 'lm', 0) if t > a else d.line((162, y + 8, 500, y + 8), fill='#b9a678')
    return im
def hallway(t, k=.7): return lit(B('hall'), (k, k, 1.05 * k), (320, 120, 180, '#bfd8ff', .15 + .02 * math.sin(t * 2)))
def police(im, t, g=.5): k = .5 + .5 * math.sin(t * 9); return lit(im, (.85, .85, .95), (60, 300, 240, '#ff3a3a', g * k), (580, 300, 240, '#3a6aff', g * (1 - k)))
def slime(im, t, a):
    """Green slime, coming down from the top of the picture."""
    d = ImageDraw.Draw(im)
    for k in range(16): g = random.Random(k * 3 + 1); x = 20 + k * 40 + g.random() * 14; L = (60 + 200 * g.random()) * ease(t, a + .3 * g.random(), a + 1.2 + g.random()); w = 9 + 9 * g.random(); d.rectangle((x - w, 0, x + w, L), fill='#5fe04a'); d.ellipse((x - w - 2, L - w, x + w + 2, L + w + 4), fill='#5fe04a'); d.line((x - w + 3, 0, x - w + 3, L), fill='#b8ff9a')
    d.rectangle((0, 0, W, 14 * ease(t, a, a + .4)), fill='#5fe04a')
def golf(t, k=1.): return lit(B('golf'), (k, k, k), (420, 70, 220, '#fff2c8', .12 * k + .02 * math.sin(t * 1.5)))
def bedroom(t, k=1.): return lit(B('bedroom'), (k, k, k), (300, 150, 120, '#ffd9a0', .25 * k + flick(t) * .3))
def bar(t, k=1.): return lit(B('bar'), (.9 * k, .9 * k, k), (150, 150, 120, '#ffe2a8', .4 * k + .04 * math.sin(t * 3)))
def office(t, k=1.): return lit(B('office'), (k, k, k), (480, 110, 180, '#fff2c8', .15 * k))
def studio(t, k=1.): return lit(B('studio'), (k, k, k), (170, 150, 150, '#9dff8a', .15 * k + .02 * math.sin(t * 3)))
def conference(t, k=1.): return lit(B('conference'), (k, k, k), (320, 60, 260, '#fff6dc', .12 * k))
def car(t, k=1.): im = B('car'); return lit(im, (k, k, k), (320, 90, 200, '#fff2c8', .12 * k))
def quote(h, y, rows, t, c=CREAM, k='l', gap=34):
    """His words, a line at a time, with a strip behind them so they read over any picture."""
    on = [(a, s) for a, s in rows if t > a]
    if not on: return
    w = max(width(s, k) for _, s in rows) + 36; plate(h, round(320 - w / 2), y - 22, round(320 + w / 2), y + gap * (len(rows) - 1) + 22, '#3a4a7c'); [text(h, 320, y + gap * i, s, k, c, 'mm', 0) for i, (a, s) in enumerate(rows) if t > a]
def plan(t, n=4, title='THE PLAN'):
    rows = ['WRITE HER A SONG', 'SHE RECORDS IT', 'MEET HER', 'MARRY HER']; return rules(t, [(-1 if i < n else 1e9, s) for i, s in enumerate(rows)], title)
def crate(im, x=320, y=190, w=110, hh=80):
    d = ImageDraw.Draw(im); d.rectangle((x - w // 2 + 6, y - hh // 2 + 8, x + w // 2 + 6, y + hh // 2 + 8), fill='#05060f'); d.rectangle((x - w // 2, y - hh // 2, x + w // 2, y + hh // 2), fill='#b9783a', outline='#05060f', width=2); [d.line((x - w // 2 + 3, y - hh // 2 + k, x + w // 2 - 3, y - hh // 2 + k), fill='#8a5424') for k in range(16, hh, 16)]; d.rectangle((x - w // 2, y - hh // 2, x - w // 2 + 8, y + hh // 2), fill='#8a5424', outline='#05060f'); d.rectangle((x + w // 2 - 8, y - hh // 2, x + w // 2, y + hh // 2), fill='#8a5424', outline='#05060f')
