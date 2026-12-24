"""Episode 22. The mall and the moisturiser: a Short cut from episode 11, the business of famous children.
python3 film.py stills | cuts | draft | final. Salish Matter is a minor: she is named, as the reports name her, and never drawn, imitated or described beyond her age. The film is about a crowd. Art and voices come from episode 11."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.splice import Splice
from epn.wide import *
L11 = EP.parent / '11-famous-kids'; R = str(L11 / 'assets/raw') + '/'; C8 = L11 / 'c8'
S = Splice(EP, (C8,), 11, gaps=[.26, .3, .3, .1, .3], lead=.12, tail=2.6, maxgap=.12, keep=[('about', 'eighty-seven')], cast={4: [('mall', C8, .3)]})
CAPS = S.captions(); T = S.at; A = lambda i, w=None, k=0: T(i, w, k) - .12
HOPE, TROT, SHOCK, LOCK = pieces(R + 'pig_a_00.png', 4); PAIL, WHISTLE, DOLL, PADLOCK, PUMP = pieces(R + 'things_00.png', 5)
PINK = '#ff7ac8'; SKY = '#7fd0ff'
@lru_cache(None)
def crop(n, x, y=20): return Image.open(R + n + '_00.png').convert('RGB').crop((x, y, x + 180, y + 320)).resize((360, 640), 0)
def P(n, x, y=20): return crop(n, x, y).copy()
def lit(im, amb, *pools): L = Light(amb); [L.pool(*p) for p in pools]; return L.apply(im)
def void(t, col=SKY, k=1.): return lit(Image.new('RGB', (W, H), '#7f8fc0'), (.13 * k, .15 * k, .3 * k), (180, 300, 300, col, .42 + .03 * math.sin(t * 2)))
def item(im, s, x, y, z=1., rot=0): stand(im, s, x, y, z, rot=rot, shadow=None)
def pig(im, s, x, foot, z, t, hop=0., rock=0.): b = 1 + .018 * math.sin(t * 2.6); stand(im, s, x, foot - hop * abs(math.sin(t * 5)), z, 2 - b, b, False, rock * math.sin(t * 2.2))
def mall(t, a=1., x=230, y=20):
    """The mall, with a crowd that can't keep still and a lot of phones."""
    im = P('mall', x, y); src = im.copy(); d = ImageDraw.Draw(im)
    for r, yy in enumerate(range(300, 610, 40)):
        for c, xx in enumerate(range(0, 330, 40)):
            g = random.Random(r * 97 + c); dy = round(3 * max(0, math.sin(t * 9 * (.7 + .5 * g.random()) + 6 * g.random())))
            if dy and abs(xx - 160) > 50: im.paste(src.crop((xx, yy, xx + 40, yy + 46)), (xx, yy - dy))
    for k in range(9):
        g = random.Random(int(t * 7) * 31 + k); px, py, on = 10 + g.random() * 340, 120 + g.random() * 480, g.random()
        if on > .45: d.line((px - 6, py, px + 6, py), fill='#ffffff', width=2); d.line((px, py - 6, px, py + 6), fill='#ffffff', width=2)
    return lit(im, (a, a, 1.02 * a), (180, 400, 150, '#9adcff', .3 + .06 * math.sin(t * 4)))
def dots(h, t, a, n, col, y0):
    d = ImageDraw.Draw(h); m = int(n * ease(t, a, a + .9)); [d.rectangle((54 + 9 * (i % 28), y0 + 10 * (i // 28), 54 + 9 * (i % 28) + 6, y0 + 10 * (i // 28) + 7), fill=col) for i in range(m)]
MOIST = T(0, 'moisturiser') - .15; BRAND = A(1); ONE = A(1, 'one'); AGE = A(1, 'she'); EXP = A(1, 'her'); FULL = A(2); GONE = A(2, 'the', 1); POL = A(2, 'her'); SHUT = A(2, 'and'); PUT = A(3); MALLV = T('mall') - .1; NOB = A(4); R1 = A(4, 'one'); R2 = A(4, 'another'); STAD = A(4, 'the'); END = T(4, end=True) + .5
CUTS = [0, MOIST, BRAND, ONE, AGE, EXP, FULL, GONE, POL, SHUT, PUT, MALLV, NOB, R1, R2, STAD, END]
def scene(t):
    h = hud(); hot = AMBER; cam = (1., 180, 320)
    if t < MOIST: im = mall(t); cam = drift(t, 0, MOIST, (2.0, 180, 200), (1.05, 180, 330)); tag(h, 58, 'NEW JERSEY', 'SEPTEMBER 2025', AMBER) if t > T(0, 'shopping') - .1 else tag(h, 58, 'SEPTEMBER 2025', None, AMBER)
    elif t < BRAND: im = mall(t); cam = (2.6 + .12 * (t - MOIST), 180, 430); stamp(h, 180, 150, 'MOISTURISER', CORAL, t, MOIST + .05, -4, 'xl')
    elif t < ONE: im = void(t); item(im, PUMP, 180, 470, 3.4); twinkle(im, t, 90, 180, 270, 460, 9); cam = drift(t, BRAND, ONE, (1.02, 180, 320), (1.12, 180, 330)); tag(h, 58, 'A SKINCARE LAUNCH', None, AMBER)
    elif t < AGE: im = void(t); item(im, PUMP, 180, 470, 3.4); twinkle(im, t, 90, 180, 270, 460, 9); cam = drift(t, ONE, AGE, (1.12, 180, 330), (1.2, 180, 335)); tag(h, 58, 'SALISH MATTER', 'CO-FOUNDER. A YOUTUBER.', AMBER) if t > T(1, 'called') - .1 else tag(h, 58, 'CO-FOUNDER', None, AMBER)
    elif t < EXP: im = void(t, PINK); cam = drift(t, AGE, EXP, (1.02, 180, 320), (1.1, 180, 320)); tag(h, 58, 'SALISH MATTER', 'CO-FOUNDER. A YOUTUBER.', AMBER); big(h, 250, '15', PINK, 'huge'); note(h, 310, 'HER AGE')
    elif t < FULL: im = lit(P('mall', 230), (.6, .62, .75)); cam = drift(t, EXP, FULL, (1.05, 180, 320), (1.15, 180, 330)); note(h, 60, 'HER FATHER'); t > T(1, 'few') - .15 and (big(h, 240, 'A FEW', AMBER, 'big'), big(h, 290, 'THOUSAND', AMBER, 'big'), note(h, 330, 'EXPECTED'))
    elif t < GONE: im = mall(t); cam = drift(t, FULL, GONE, (1.5, 180, 420), (1.02, 180, 320)); tag(h, 58, '7 A.M.', None, AMBER); stamp(h, 180, 200, 'FULL', CORAL, t, T(2, 'full') - .08, -5, 'huge')
    elif t < POL: im = mall(t, .9); cam = drift(t, GONE, POL, (2.2, 180, 430), (2.7, 180, 440)); tag(h, 58, 'WITHIN AN HOUR', None, AMBER) if t > T(2, 'within') - .1 else None; stamp(h, 180, 190, 'SOLD OUT', CORAL, t, T(2, 'sold') - .05, 6, 'huge')
    elif t < PUT:
        im = mall(t, .85); k = .5 + .5 * math.sin(t * 9); im = lit(im, (.85, .85, .95), (40, 560, 220, '#ff3a3a', .55 * k), (320, 560, 220, '#3a6aff', .55 * (1 - k))); cam = drift(t, POL, PUT, (1.15, 180, 350), (1.35, 180, 370))
        tag(h, 58, 'STATE POLICE', 'ACCORDING TO HER FATHER', CORAL) if t < SHUT else tag(h, 58, 'STAGE SHOW', 'SHUT DOWN EARLY', CORAL)
    elif t < NOB: im = mall(t, 1., 230, 0); cam = drift(t, PUT, NOB, (1.5, 180, 200), (1.8, 180, 170)); hot = PINK if t > MALLV else AMBER; tag(h, 58, "THE MALL'S WORDS", None, PINK); t > T('mall') + .9 and stamp(h, 180, 250, 'INCREDIBLE', PINK, t, T('mall') + .9, -5, 'xl')
    elif t < END:
        im = frost(mall(t), .3); cam = drift(t, NOB, END, (1.05, 180, 320), (1.12, 180, 325)); plate(h, 44, 96, 310, 440, AMBER)
        text(h, 180, 118, 'HOW INCREDIBLE?', 'm', CREAM, 'mm', 0)
        if t > R1: text(h, 54, 150, 'ONE REPORT: 30,000+', 'm', AMBER, 'lm', 0); dots(h, t, R1 + .2, 60, AMBER, 164)
        if t > R2: text(h, 54, 208, 'ANOTHER: ABOUT 87,000', 'm', SKY, 'lm', 0); dots(h, t, R2 + .2, 174, SKY, 222)
        if t > STAD: d = ImageDraw.Draw(h); k = ease(t, STAD, STAD + .5); d.ellipse((180 - 110 * k, 306, 180 + 110 * k, 402), fill='#3a4a7c', outline=CREAM, width=2); k > .9 and (d.ellipse((120, 326, 240, 382), fill='#3f8a4a'), d.line((180, 326, 180, 382), fill='#dff0d8'), text(h, 180, 418, 'THE DIFFERENCE: ONE STADIUM', 's', CREAM, 'mm', 0))
        elif t > R1 + .4: text(h, 180, 424, 'ONE DOT IS 500 PEOPLE', 's', '#b8c4ea', 'mm', 0)
    else: im = mall(t, .8); pig(im, SHOCK, 180, 560, 2.8, t); cam = drift(t, END, S.duration, (1.1, 180, 330), (1.02, 180, 320)); tag(h, 58, 'ONE KID, 25 CHANNELS', 'FULL FILM ON THE CHANNEL:', AMBER)
    caption(h, CAPS, t, 484, hot); return im, cam, h
def frame(t): im, cam, h = scene(t); return finish(shoot(im, *cam), h)
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills': stills(frame, [float(x) for x in sys.argv[3:]] or [round(a + f * (b - a), 2) for a, b in zip(CUTS, CUTS[1:] + [S.duration]) for f in ((.3, .88) if b - a > 1.9 else (.7,))], sys.argv[2], 9, 210)
    elif mode == 'cuts': print(S.duration, [round(c, 2) for c in CUTS])
    else:
        from mix import mixdown; wav = mixdown(); render(frame, S.duration, wav, EP / 'exports' / ('draft.mp4' if mode == 'draft' else 'salish-mall-final.mp4'), mode == 'draft'); S.srt(EP / 'exports/salish-mall.srt')
