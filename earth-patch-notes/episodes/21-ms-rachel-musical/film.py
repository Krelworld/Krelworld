"""Episode 21. Before the headband, a musical: a Short cut from episode 16, twenty-five things about Ms Rachel.
python3 film.py stills | cuts | draft | final. Nobody real is drawn or imitated, and the film doesn't stop to say so. Art and voice come from episodes 16 and 11."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.splice import Splice
from epn.wide import *
L16 = EP.parent / '16-ms-rachel'; RR = [str(EP.parent / e / 'assets/raw') + '/' for e in ('16-ms-rachel', '11-famous-kids', '10-complete-history')]; R = RR[0]
S = Splice(EP, [L16 / f'c{k}' for k in (1, 3, 4)], 11, gaps=[.26, .3, .3, .3, .3], lead=.12, tail=2.8, maxgap=.12)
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
FLATM = A(1); WON = A(1, 'she', 1); ONE = A(1, 'one'); JURY = A(1, 'those'); MUS = A(2); CALLED = A(2, "it's"); ABOUT = A(2, "it's", 1); FELLOW = A(2, 'it', 1); NOTFOR = A(2, 'it', 2); CHURCH = A(3); MET = A(3, 'she'); ENDED = A(3, 'he'); BWAY = A(4); BEFORE = A(4, 'before'); THEN = A(4, 'then'); GAVE = A(5); WRITES = A(5, 'he', 1); SHES = A(5, 'and'); END = T(5, end=True) + .5
CUTS = [0, FLATM, WON, ONE, JURY, MUS, CALLED, ABOUT, FELLOW, NOTFOR, CHURCH, MET, ENDED, BWAY, BEFORE, THEN, GAVE, WRITES, SHES, END]
def stage(t, k=.6): return lit(P('stage', 230), (.78, .8, .9), (180, 470, 200, '#ffe2a8', k + .02 * math.sin(t * 3)))
def flat(t, x): return lit(P('flat', x), (1., 1., 1.), (200, 90, 170, '#ffcf6a', .28 + .02 * math.sin(t * 9)))
def scene(t):
    h = hud(); hot = AMBER; cam = (1., 180, 320)
    if t < FLATM: im = tv(t, 'band'); cam = drift(t, 0, FLATM, (2.1, 180, 150), (1.02, 180, 320)); tag(h, 58, 'MS RACHEL', 'BEFORE THE HEADBAND:', PINK)
    elif t < WON: im = flat(t, 170); notes(im, t, 170, 300, 6); cam = drift(t, FLATM, WON, (1.1, 180, 310), (1.35, 175, 300)); tag(h, 58, 'POP SONGS', None, AMBER) if t < T(1, 'quite') - .1 else tag(h, 58, 'HER FLATMATES', 'SUBJECT:', AMBER)
    elif t < MUS:
        im = void(t, '#ffd98a'); cam = drift(t, WON, MUS, (1.02, 180, 320), (1.08, 180, 325))
        for i, (x, w, s) in enumerate(((100, ('american', 0), 'AMERICAN IDOL UNDERGROUND'), (260, ('national', 1), 'NATIONAL PUBLIC RADIO'))):
            k = ease(t, WON + .1 + .2 * i, WON + .3 + .2 * i); k and item(im, CUP, x, 370 - 14 * (1 - k), 2.3 * (.6 + .4 * k))
            if t > T(1, *w) - .15: note(h, 398 + 24 * i, s, CREAM)
        tag(h, 58, 'TWO NATIONAL CONTESTS', 'SHE WON', AMBER) if t < JURY else tag(h, 58, 'BOTH', 'TWO VERY DIFFERENT JURIES', MINT)
    elif t < CALLED: im = stage(t); cam = drift(t, MUS, CALLED, (1.02, 180, 320), (1.15, 180, 350)); tag(h, 58, 'A MUSICAL', 'THEN SHE WROTE', AMBER)
    elif t < ABOUT: im = stage(t, .7); cam = drift(t, CALLED, ABOUT, (1.15, 180, 350), (1.3, 180, 380)); big(h, 200, 'WE HAVE', CREAM, 'title'); big(h, 252, 'APPLES', CORAL, 'title'); note(h, 300, 'HER MUSICAL')
    elif t < FELLOW: im = stage(t, .3); cam = drift(t, ABOUT, FELLOW, (1.3, 180, 380), (1.6, 180, 420)); tag(h, 58, 'ANXIETY. DEPRESSION.', 'WHAT IT IS ABOUT:', BLUE); note(h, 300, 'SHE HAS SAID IT CAME FROM HER OWN') if t > T(2, 'and') - .1 else None
    elif t < NOTFOR: im = void(t, '#ffd98a'); item(im, DIPLOMA, 180, 420, 3.2, 4 * math.sin(t * 1.5)); cam = drift(t, FELLOW, NOTFOR, (1.02, 180, 320), (1.12, 180, 330)); tag(h, 58, 'A FELLOWSHIP', 'DRAMATISTS GUILD', AMBER)
    elif t < CHURCH: im = tv(t, None, .5); pig(im, NAP, 180, 440, 2.6, t); cam = drift(t, NOTFOR, CHURCH, (1.1, 180, 330), (1.2, 180, 340)); stamp(h, 180, 290, 'NOT FOR TODDLERS', CORAL, t, T(2, 'not') - .1, -5, 'xl')
    elif t < MET: im = lit(P('church', 320), (1., 1., 1.), (180, 230, 200, '#bcd0ff', .15)); cam = drift(t, CHURCH, MET, (1.02, 180, 320), (1.2, 180, 280)); tag(h, 58, '2010', None, AMBER) if t < T(3, 'church') - .15 else tag(h, 58, 'A CHURCH IN NEW YORK', '2010', AMBER)
    elif t < ENDED: im = lit(P('church', 0), (1., 1., 1.), (170, 300, 150, '#ffd9a0', .3 + .03 * math.sin(t * 9))); cam = drift(t, MET, ENDED, (1.3, 150, 400), (1.6, 150, 430)); tag(h, 58, 'A PIANIST', None, AMBER) if t < T(3, 'aron') - .15 else tag(h, 58, 'ARON ACCURSO', 'A PIANIST', AMBER)
    elif t < BWAY: im = lit(P('church', 0), (1., 1., 1.), (170, 300, 150, '#ffd9a0', .3 + .03 * math.sin(t * 9))); notes(im, t, 170, 330, 6); cam = drift(t, ENDED, BWAY, (1.6, 150, 430), (1.4, 160, 400)); tag(h, 58, 'JOINED THE MUSICAL', None, AMBER)
    elif t < BEFORE: im = pit(t, 230); cam = drift(t, BWAY, BEFORE, (1.02, 180, 320), (1.15, 180, 300)); tag(h, 58, 'BROADWAY', 'HIS DAY JOB:', AMBER)
    elif t < THEN: im = pit(t, 20, 40); cam = drift(t, BEFORE, THEN, (1.2, 170, 380), (1.4, 160, 400)); tag(h, 58, 'SISTER ACT', 'BEFORE THAT', AMBER)
    elif t < GAVE: im = pit(t, 330, 40); cam = drift(t, THEN, GAVE, (1.2, 180, 440), (1.45, 170, 470)); tag(h, 58, 'ALADDIN', 'ASSOCIATE MUSIC DIRECTOR', AMBER) if t > T(4, 'associate') - .1 else None
    elif t < WRITES: im = pit(t, 230, 40, .5); cam = drift(t, GAVE, WRITES, (1.1, 180, 330), (1.2, 180, 340)); stamp(h, 180, 300, 'GAVE IT UP', CORAL, t, T(5, 'gave') - .05, -5, 'huge')
    elif t < SHES: im = lit(P('studio', 250), (1., 1., 1.), (176, 150, 150, '#fff2d8', .25)); notes(im, t, 180, 300, 7); cam = drift(t, WRITES, SHES, (1.1, 180, 300), (1.3, 180, 280)); tag(h, 58, 'WRITES THE MUSIC', 'NOW:', AMBER)
    elif t < END: im = tv(t, 'band'); pig(im, SING, 180, 470, 2.6, t, 8); cam = drift(t, SHES, END, (1.02, 180, 320), (1.12, 180, 330)); note(h, 60, 'HER WORDS', MINT); [text(h, 180, 262 + 36 * i, s, 'm', CREAM, 'mm', 3) for i, (w, s) in enumerate((('no', "THERE'S NO MS RACHEL"), ('without', 'WITHOUT MISTER ARON'))) if t > T(5, w) - .1]
    else: im = tv(t, 'band'); pig(im, WAVE, 180, 540, 2.6, t); cam = drift(t, END, S.duration, (1.1, 180, 330), (1.02, 180, 320)); tag(h, 58, '25 THINGS ABOUT HER', 'FULL FILM ON THE CHANNEL:', AMBER)
    caption(h, CAPS, t, 484, hot); return im, cam, h
def frame(t): im, cam, h = scene(t); return finish(shoot(im, *cam), h)
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills': stills(frame, [float(x) for x in sys.argv[3:]] or [round(a + f * (b - a), 2) for a, b in zip(CUTS, CUTS[1:] + [S.duration]) for f in ((.3, .88) if b - a > 1.9 else (.7,))], sys.argv[2], 9, 210)
    elif mode == 'cuts': print(S.duration, [round(c, 2) for c in CUTS])
    else:
        from mix import mixdown; wav = mixdown(); render(frame, S.duration, wav, EP / 'exports' / ('draft.mp4' if mode == 'draft' else 'ms-rachel-musical-final.mp4'), mode == 'draft'); S.srt(EP / 'exports/ms-rachel-musical.srt')
