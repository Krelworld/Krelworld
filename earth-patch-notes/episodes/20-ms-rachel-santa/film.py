"""Episode 20. Santa has played Jafar: a Short cut from episode 16, twenty-five things about Ms Rachel.
python3 film.py stills | cuts | draft | final. Nobody real is drawn or imitated, and the film doesn't stop to say so. The Santa is a painting of a Santa, not of the actor. Art and voice come from episodes 16 and 11."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.splice import Splice
from epn.wide import *
L16 = EP.parent / '16-ms-rachel'; RR = [str(EP.parent / e / 'assets/raw') + '/' for e in ('16-ms-rachel', '11-famous-kids', '10-complete-history')]; R = RR[0]
S = Splice(EP, [L16 / f'c{k}' for k in (1, 3, 4)], 11, gaps=[.26, .3, .3, .3, .3, .34], lead=.12, tail=2.8, maxgap=.12)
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
CHURCH = A(1); MET = A(1, 'she'); BWAY = A(2); BEFORE = A(2, 'before'); THEN = A(2, 'then'); OFFICE = A(2, 'so'); UNDER = A(2, 'some'); GAVE = A(3); WRITES = A(3, 'he', 1); PUPS = A(3, "he's"); ALONE = A(4); SEVERAL = A(4, 'several'); XMAS = A(4, 'and'); JAF = A(4, "who's"); VILL = A(5); WANTS = A(5, 'he'); STICK = A(5, 'and'); CHILD = A(6); END = T(6, end=True) + .5
CUTS = [0, CHURCH, MET, BWAY, BEFORE, THEN, OFFICE, UNDER, GAVE, WRITES, PUPS, ALONE, SEVERAL, XMAS, JAF, VILL, WANTS, STICK, CHILD, END]
def scene(t):
    h = hud(); hot = AMBER; cam = (1., 180, 320)
    if t < CHURCH: im = tv(t, 'band'); cam = drift(t, 0, CHURCH, (2.1, 180, 150), (1.02, 180, 320)); tag(h, 58, "MS RACHEL'S SANTA", 'A FACT ABOUT:', PINK)
    elif t < MET: im = lit(P('church', 320), (1., 1., 1.), (180, 230, 200, '#bcd0ff', .15)); cam = drift(t, CHURCH, MET, (1.02, 180, 320), (1.2, 180, 280)); tag(h, 58, '2010', None, AMBER) if t < T(1, 'church') - .15 else tag(h, 58, 'A CHURCH IN NEW YORK', '2010', AMBER)
    elif t < BWAY: im = lit(P('church', 0), (1., 1., 1.), (170, 300, 150, '#ffd9a0', .3 + .03 * math.sin(t * 9))); cam = drift(t, MET, BWAY, (1.3, 150, 400), (1.6, 150, 430)); tag(h, 58, 'A PIANIST', None, AMBER) if t < T(1, 'aron') - .15 else tag(h, 58, 'ARON ACCURSO', 'A PIANIST', AMBER)
    elif t < BEFORE: im = pit(t, 230); cam = drift(t, BWAY, BEFORE, (1.02, 180, 320), (1.15, 180, 300)); tag(h, 58, 'BROADWAY', None, AMBER)
    elif t < THEN: im = pit(t, 20, 40); cam = drift(t, BEFORE, THEN, (1.2, 170, 380), (1.4, 160, 400)); tag(h, 58, 'SISTER ACT', 'BEFORE THAT', AMBER)
    elif t < OFFICE: im = pit(t, 330, 40); cam = drift(t, THEN, OFFICE, (1.2, 180, 440), (1.45, 170, 470)); tag(h, 58, 'ALADDIN', 'ASSOCIATE MUSIC DIRECTOR', AMBER) if t > T(2, 'associate') - .1 else None
    elif t < UNDER: im = pit(t, 250, 40); cam = drift(t, OFFICE, UNDER, (1.3, 180, 420), (1.1, 180, 340)); tag(h, 58, 'HIS OFFICE', None, AMBER)
    elif t < GAVE: im = pit(t, 260); cam = drift(t, UNDER, GAVE, (1.2, 180, 280), (2.6, 180, 60)); tag(h, 150, 'FLYING CARPET', None, AMBER) if t > T(2, 'flying') - .1 else None
    elif t < WRITES: im = pit(t, 230, 40, .5); cam = drift(t, GAVE, WRITES, (1.1, 180, 330), (1.2, 180, 340)); stamp(h, 180, 300, 'GAVE IT UP', CORAL, t, T(3, 'gave') - .05, -5, 'huge')
    elif t < PUPS: im = lit(P('studio', 250), (1., 1., 1.), (176, 150, 150, '#fff2d8', .25)); notes(im, t, 180, 300, 7); cam = drift(t, WRITES, PUPS, (1.1, 180, 300), (1.3, 180, 280)); tag(h, 58, 'WRITES THE MUSIC', 'NOW:', AMBER)
    elif t < ALONE: im = void(t, '#8fd0ff'); k = ease(t, PUPS, PUPS + .25); stand(im, SOCK0, 180, 470 - 40 * (1 - k), 3.6, 1, 1, False, 4 * math.sin(t * 5)); cam = drift(t, PUPS, ALONE, (1.02, 180, 320), (1.1, 180, 330)); tag(h, 58, 'ALSO: THE PUPPETS', None, MINT)
    elif t < SEVERAL: im = lit(P('stage', 230), (.78, .8, .9), (180, 470, 200, '#ffe2a8', .6)); cam = drift(t, ALONE, SEVERAL, (1.02, 180, 320), (1.15, 180, 350)); tag(h, 58, "HE DIDN'T COME ALONE", None, AMBER)
    elif t < XMAS: im = lit(P('stage', 230), (.78, .8, .9), (180, 470, 200, '#ffe2a8', .7)); notes(im, t, 180, 470, 9, '#fff2b0', 200, 260); cam = drift(t, SEVERAL, XMAS, (1.15, 180, 350), (1.35, 180, 380)); tag(h, 58, 'BROADWAY PERFORMERS', 'THE SINGERS:', AMBER) if t > T(4, 'are') - .1 else None
    elif t < JAF: im = santa(t); cam = drift(t, XMAS, JAF, (1.02, 180, 320), (1.25, 185, 300)); tag(h, 58, 'SANTA CLAUS', 'THE CHRISTMAS VIDEOS', AMBER) if t > T(4, 'santa') - .1 else tag(h, 58, 'THE CHRISTMAS VIDEOS', None, AMBER)
    elif t < VILL: im = santa(t); cam = drift(t, JAF, VILL, (1.6, 190, 240), (2.1, 195, 200)); tag(h, 58, 'ALSO PLAYED: JAFAR', 'REPORTED', CORAL) if t > T(4, 'jafar') - .15 else None
    elif t < WANTS: im = pit(t, 260); cam = drift(t, VILL, WANTS, (1.7, 180, 130), (2.0, 180, 110)); tag(h, 170, 'JAFAR', 'THE VILLAIN', CORAL)
    elif t < STICK: im = pit(t, 260); cam = drift(t, WANTS, STICK, (2.0, 180, 110), (2.3, 180, 100)); tag(h, 170, 'WANTS TO BE SULTAN', None, CORAL)
    elif t < CHILD: im = void(t, '#ffd863'); k = ease(t, STICK, STICK + .25); staff(im, 180, 170 + 30 * (1 - k), 520, t); cam = drift(t, STICK, CHILD, (1.02, 180, 320), (1.15, 185, 290)); tag(h, 58, 'WALKING STICK: SNAKE', None, CORAL)
    elif t < END: im = tv(t, 'santa'); pig(im, SIT, 180, 440, 2.6, t); cam = drift(t, CHILD, END, (1.02, 180, 320), (1.15, 180, 300)); stamp(h, 180, 300, 'SUSPECTS NOTHING', MINT, t, T(6, 'suspects') - .1, -5, 'xl')
    else: im = tv(t, 'band'); pig(im, WAVE, 180, 540, 2.6, t); cam = drift(t, END, S.duration, (1.1, 180, 330), (1.02, 180, 320)); tag(h, 58, '25 THINGS ABOUT HER', 'FULL FILM ON THE CHANNEL:', AMBER)
    caption(h, CAPS, t, 484, hot); return im, cam, h
def frame(t): im, cam, h = scene(t); return finish(shoot(im, *cam), h)
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills': stills(frame, [float(x) for x in sys.argv[3:]] or [round(a + f * (b - a), 2) for a, b in zip(CUTS, CUTS[1:] + [S.duration]) for f in ((.3, .88) if b - a > 1.9 else (.7,))], sys.argv[2], 9, 210)
    elif mode == 'cuts': print(S.duration, [round(c, 2) for c in CUTS])
    else:
        from mix import mixdown; wav = mixdown(); render(frame, S.duration, wav, EP / 'exports' / ('draft.mp4' if mode == 'draft' else 'ms-rachel-santa-final.mp4'), mode == 'draft'); S.srt(EP / 'exports/ms-rachel-santa.srt')
