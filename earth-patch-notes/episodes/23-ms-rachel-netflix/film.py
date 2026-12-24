"""Episode 23. Four episodes: a Short cut from episode 16, twenty-five things about Ms Rachel.
python3 film.py stills | cuts | draft | final. Nobody real is drawn or imitated, and the film doesn't stop to say so. No streaming service's logo or menu is copied: the tiles are ours. Art and voice come from episodes 16 and 11."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.splice import Splice
from epn.wide import *
L16 = EP.parent / '16-ms-rachel'; RR = [str(EP.parent / e / 'assets/raw') + '/' for e in ('16-ms-rachel', '11-famous-kids', '10-complete-history')]; R = RR[0]
S = Splice(EP, [L16 / f'c{k}' for k in (8,)], 11, gaps=[.3, .3, .34], lead=.12, tail=2.8, maxgap=.12)
CAPS = S.captions(); T = S.at; A = lambda i, w=None, k=0: T(i, w, k) - .12
SIT, WAVE, POINT, SHOCK = pieces(R + 'host_a_00.png', 4); SING, GRAD, NAP, JOY = pieces(R + 'host_b_00.png', 4); FLUTE, BAND, DIPLOMA, CUP = pieces(R + 'things_00.png', 4); SOCK0, SOCK1 = pieces(R + 'sock_00.png', 2)
PINK = '#ff7ac8'; TVR = (54, 60, 306, 222)
@lru_cache(None)
def crop(n, x, y=20):
    """A portrait window on a landscape painting, at exactly twice the size."""
    f = next(r + n + '_00.png' for r in RR if Path(r + n + '_00.png').exists()); return Image.open(f).convert('RGB').crop((x, y, x + 180, y + 320)).resize((360, 640), 0)
def P(n, x, y=20): return crop(n, x, y).copy()
def lit(im, amb, *pools): L = Light(amb); [L.pool(*p) for p in pools]; return L.apply(im)
def void(t, col=PINK, k=1.): return lit(Image.new('RGB', (W, H), '#7f8fc0'), (.13 * k, .15 * k, .3 * k), (180, 300, 300, col, .42 + .03 * math.sin(t * 2)))
def item(im, s, x, y, z=1., rot=0): stand(im, s, x, y, z, rot=rot, shadow=None)
def pig(im, s, x, foot, z, t, hop=0., rock=0.): b = 1 + .018 * math.sin(t * 2.6); stand(im, s, x, foot - hop * abs(math.sin(t * 5)), z, 2 - b, b, False, rock * math.sin(t * 2.2))
def tv(t, mode=None, glow=1.):
    im = lit(P('lounge', 370), (.8, .84, 1.), (180, 150, 210, '#ffc9de', .5 * glow)); d = ImageDraw.Draw(im); d.rectangle(TVR, fill='#fff0f6', outline='#05060f', width=2)
    if mode == 'band': item(im, BAND, 180, 208, 1.5, 5 * math.sin(t * 1.4))
    elif mode == 'santa': d.rectangle(TVR, fill='#b02a2a', outline='#05060f', width=2); d.rectangle((TVR[0] + 2, 178, TVR[2] - 2, TVR[3] - 2), fill='#f1efe6'); [d.rectangle((x, y, x + 2, y + 2), fill='#ffffff') for x, y in ((TVR[0] + 4 + (37 * i + int(t * 9) * 5) % 244, TVR[1] + 4 + (53 * i + int(t * 9) * 3) % 110) for i in range(30))]
    return im
def pit(t, x, y=0, k=1.): return lit(P('orchpit', x, y), (k, k, k), (180, 60, 240, '#ffcf6a', .22 * k + .02 * math.sin(t * 7)))
def santa(t): return lit(P('santa', 330), (1., 1., 1.), (60, 200, 160, '#ffe2a8', .18 + .02 * math.sin(t * 9)))
def staff(im, x, y0, y1, t):
    """A walking stick with a cobra's head on it, in gold. Ours, and nobody's design but ours."""
    d = ImageDraw.Draw(im); d.line((x, y0 + 32, x, y1), fill='#05060f', width=14); d.line((x, y0 + 32, x, y1), fill='#e0a02a', width=6); d.polygon([(x - 22, y0 + 36), (x - 28, y0 + 8), (x - 12, y0 - 12), (x + 16, y0 - 12), (x + 28, y0 + 4), (x + 16, y0 + 12), (x + 8, y0 + 40)], fill='#ffd863', outline='#05060f'); d.rectangle((x + 8, y0 - 4, x + 12, y0), fill='#d8402a'); q = 8 + 4 * math.sin(t * 9); d.line((x + 28, y0 + 4, x + 28 + q, y0 + 6), fill='#d8402a', width=2)
def notes(im, t, x, y, n=5, col='#fff2b0', rise=120, spread=120):
    d = ImageDraw.Draw(im)
    for k in range(n):
        g = random.Random(k * 13 + 3); q = (t * .35 * (.7 + .6 * g.random()) + g.random()) % 1; xx = x + (g.random() - .5) * spread + 8 * math.sin(q * 6 + k); yy = y - rise * q
        if q < .92: d.ellipse((xx - 5, yy - 4, xx + 4, yy + 4), fill=col, outline='#05060f'); d.line((xx + 4, yy, xx + 4, yy - 18), fill=col, width=2); d.line((xx + 4, yy - 18, xx + 11, yy - 14), fill=col, width=2)
D1, D2, D3, D4 = pieces(R + 'dolls_00.png', 4); TILE = ['#ff7ac8', '#ffc857', '#61f8c2', '#7fb4ff']
def menu(t, n, k=1.):
    """The television, with n episodes on it. No logo: just tiles."""
    im = tv(t, None); d = ImageDraw.Draw(im); d.rectangle(TVR, fill='#190b10', outline='#05060f', width=2)
    for i in range(n): x = TVR[0] + 14 + i * 60; d.rectangle((x, 84, x + 46, 198), fill=TILE[i], outline='#05060f'); d.polygon([(x + 16, 128), (x + 16, 154), (x + 34, 141)], fill='#ffffff')
    return im
def strip(t, k):
    """Twelve short videos sliding together into four long ones."""
    im = void(t, '#ff8a8a'); d = ImageDraw.Draw(im)
    for i in range(12): g, r = i % 4, i // 4; x = 42 + g * 72; y0 = 130 + r * 104 + 10 * math.sin(i * 2.1 + t * 2); y1 = 196 + r * 76; y = mix(y0, y1, k); d.rectangle((x, y, x + 60, y + 72), fill=TILE[g], outline='#05060f'); d.rectangle((x + 6, y + 8, x + 54, y + 64), fill='#190b10'); d.polygon([(x + 22, y + 24), (x + 22, y + 48), (x + 40, y + 36)], fill='#ffffff')
    return im
def league(h, t, a):
    plate(h, 44, 96, 310, 420, PINK); text(h, 180, 116, 'MOST-WATCHED SERIES', 'm', CREAM, 'mm', 0); text(h, 180, 136, 'FIRST HALF OF 2025', 's', '#b8c4ea', 'mm', 0); d = ImageDraw.Draw(h)
    for i in range(7):
        if t < a + .12 * i: continue
        y = 156 + i * 36; me = i == 6; text(h, 64, y + 13, str(i + 1), 'm', PINK if me else CREAM, 'mm', 1); d.rectangle((84, y, 84 + (214 - 13 * i) + (3 * math.sin(t * 7) if me else 0), y + 26), fill=PINK if me else '#3a4a7c', outline='#05060f'); text(h, 92, y + 13, 'MS RACHEL' if me else 'ANOTHER SERIES', 's', INK if me else '#9aa6d0', 'lm', 0)
        if me: x = 84 + ((t * 150) % 260); x < 84 + 214 - 13 * i - 8 and d.polygon([(x, y + 25), (x + 8, y + 1), (x + 16, y + 1), (x + 8, y + 25)], fill='#ffd9ee')
def shelf(t, n, a, wrong=False):
    im = void(t, '#ffd98a'); XY = [(100, 270), (260, 270), (100, 450), (260, 450)]
    for i in range(n): k = 1 if i == 0 else ease(t, a + .22 * i, a + .22 * i + .2); k and item(im, (D1, D2, D3, D4)[i], XY[i][0], XY[i][1] - 16 * (1 - k), 1.15 * (.6 + .4 * k), 3 * math.sin(t * 2 + i))
    return im
JAN = 0; NOTNEW = A(0, 'they'); JOINED = A(0, 'they', 1); FREE = A(0, 'which'); HALF = A(1); SEVENTH = A(1, 'that', 1); WITH = A(1, 'with'); ANN = A(2); HANDY = A(2, 'be'); TOYS = A(3); DOLL = A(3, 'and'); SINGS = A(3, 'it'); SOLD = A(3, 'it', 1); GUIDE = A(3, 'and', 1); END = T(3, end=True) + .5
CUTS = [0, NOTNEW, JOINED, FREE, HALF, SEVENTH, ANN, HANDY, TOYS, DOLL, SINGS, SOLD, GUIDE, END]
def scene(t):
    h = hud(); hot = AMBER; cam = (1., 180, 320)
    if t < NOTNEW: a = T(0, 'four') - .2; im = menu(t, int(clamp((t - a) / .5) * 4 + .99) if t > a else 0); cam = drift(t, 0, NOTNEW, (1.02, 180, 320), (1.4, 180, 190)); tag(h, 58, 'JANUARY 2025', None, AMBER) if t < a else tag(h, 58, 'FOUR EPISODES', 'JANUARY 2025', AMBER)
    elif t < JOINED: im = menu(t, 4); cam = (1.4, 180, 190); tag(h, 58, 'FOUR EPISODES', 'JANUARY 2025', AMBER); stamp(h, 180, 360, 'NOT NEW', CORAL, t, T(0, 'new') - .1, -5, 'xl')
    elif t < FREE: im = strip(t, ease(t, T(0, 'joined') - .2, T(0, 'joined') + .5)); cam = drift(t, JOINED, FREE, (1.02, 180, 320), (1.08, 180, 325)); tag(h, 58, 'YOUTUBE VIDEOS', None, AMBER) if t < T(0, 'joined') - .15 else tag(h, 58, 'JOINED TOGETHER', 'YOUTUBE VIDEOS', AMBER)
    elif t < HALF: im = strip(t, 1); cam = drift(t, FREE, HALF, (1.08, 180, 325), (1.14, 180, 330)); tag(h, 58, 'PRICE ELSEWHERE: NOTHING', None, MINT)
    elif t < SEVENTH: im = void(t, PINK); cam = drift(t, HALF, SEVENTH, (1.02, 180, 320), (1.1, 180, 320)); k = ease(t, T(1, 'more') - .2, T(1, 'million')); big(h, 220, f'{53 * k:.0f}', PINK, 'huge'); big(h, 286, 'MILLION VIEWS', CREAM, 'big'); note(h, 324, 'JANUARY TO JUNE 2025')
    elif t < ANN: im = frost(tv(t, 'band'), .35); cam = drift(t, SEVENTH - 1, ANN, (1.08, 180, 320), (1.2, 180, 320)); league(h, t, SEVENTH + .1); t > WITH - .05 and stamp(h, 180, 444, 'FOUR EPISODES', PINK, t, WITH, -3, 'l')
    elif t < TOYS: im = tv(t, 'band'); pig(im, JOY, 180, 470, 2.6, t, 8 * (t > HANDY)); cam = drift(t, ANN, TOYS, (1.02, 180, 320), (1.15, 180, 310)); note(h, 60, "NETFLIX'S WORDS", MINT); [text(h, 180, 262 + 36 * i, s, 'm', CREAM, 'mm', 3) for i, (w, s) in enumerate((('be', 'BE SURE TO HAVE'), ('your', 'YOUR HEADBANDS HANDY'))) if t > T(2, w) - .1]
    elif t < DOLL: im = shelf(t, 0, 0); item(im, SOCK0, 100, 420, 1.6, 4 * math.sin(t * 3)); item(im, FLUTE, 250, 400, 2.2, 20); cam = drift(t, TOYS, DOLL, (1.02, 180, 320), (1.1, 180, 330)); tag(h, 58, 'A RANGE OF TOYS', '2024', AMBER)
    elif t < SOLD: im = shelf(t, 1, DOLL); im = void(t, '#ffd98a'); item(im, D1, 180, 470, 2.3, 3 * math.sin(t * 2)); t > SINGS and notes(im, t, 180, 250, 7, '#fff2b0', 150, 240); cam = drift(t, DOLL, SOLD, (1.02, 180, 320), (1.12, 180, 330)); tag(h, 58, 'A DOLL', None, AMBER) if t < SINGS else tag(h, 58, 'A DOLL', 'IT SINGS', AMBER)
    elif t < GUIDE: im = shelf(t, 4, T(3, 'fakes') - .7); cam = drift(t, SOLD, GUIDE, (1.02, 180, 320), (1.08, 180, 325)); tag(h, 58, 'SOLD WELL', None, AMBER) if t < T(3, 'fakes') - .15 else tag(h, 58, 'FAKES TURNED UP', None, CORAL)
    elif t < END:
        im = shelf(t, 4, 0); cam = drift(t, GUIDE, END, (1.08, 180, 325), (1.14, 180, 330)); tag(h, 58, 'REAL OR FALSE?', 'HER GUIDE:', AMBER)
        for i, (x, y, w) in enumerate(((100, 270, 'real'), (260, 270, 'doll'), (100, 450, 'from'), (260, 450, 'false'))):
            if t > T(3, w) - .1: text(h, x + 40, y - 104, '?', 'xl', CORAL if i != 0 else MINT, 'mm', 3)
    else: im = tv(t, 'band'); pig(im, WAVE, 180, 540, 2.6, t); cam = drift(t, END, S.duration, (1.1, 180, 330), (1.02, 180, 320)); tag(h, 58, '25 THINGS ABOUT HER', 'FULL FILM ON THE CHANNEL:', AMBER)
    caption(h, CAPS, t, 484, hot); return im, cam, h
def frame(t): im, cam, h = scene(t); return finish(shoot(im, *cam), h)
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills': stills(frame, [float(x) for x in sys.argv[3:]] or [round(a + f * (b - a), 2) for a, b in zip(CUTS, CUTS[1:] + [S.duration]) for f in ((.3, .88) if b - a > 1.9 else (.7,))], sys.argv[2], 9, 210)
    elif mode == 'cuts': print(S.duration, [round(c, 2) for c in CUTS])
    else:
        from mix import mixdown; wav = mixdown(); render(frame, S.duration, wav, EP / 'exports' / ('draft.mp4' if mode == 'draft' else 'ms-rachel-netflix-final.mp4'), mode == 'draft'); S.srt(EP / 'exports/ms-rachel-netflix.srt')
