"""Episode 13. One girl, twenty-five channels: a Short cut from episode 11, about the business and never about her face.
python3 film.py stills | cuts | draft | final. Nastya is a child: she is not drawn, imitated or described beyond her age. Art and voices come from episode 11."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.splice import Splice
from epn.wide import *
L11 = EP.parent / '11-famous-kids'; R = str(L11 / 'assets/raw') + '/'; C7 = L11 / 'c7'
S = Splice(EP, (L11 / 'c1', C7), 11, gaps=[.18, .19, .22, .19, .18, .22, .22, .22, .25], lead=.12, tail=.9, maxgap=.12, keep=[('than', 'two')], cast={5: [('es', C7, .16), ('de', C7, .16), ('id', C7, .35)]})
CAPS = S.captions(); T = S.at; V = Talk(S); A = lambda i, w=None, k=0: T(i, w, k) - .12
HOPE, TROT, SHOCK, LOCK = pieces(R + 'pig_a_00.png', 4); UPSIDE, GLEE, PHONES, NAP = pieces(R + 'pig_b_00.png', 4)
@lru_cache(None)
def crop(n, x, y=20):
    """A portrait window on a landscape painting, at exactly twice the size."""
    return Image.open(R + n + '_00.png').convert('RGB').crop((x, y, x + 180, y + 320)).resize((360, 640), 0)
def P(n, x, y=20): return crop(n, x, y).copy()
def lit(im, amb, *pools): L = Light(amb); [L.pool(*p) for p in pools]; return L.apply(im)
def pig(im, s, x, foot, z, t, hop=0., rock=0.): b = 1 + .018 * math.sin(t * 2.6); stand(im, s, x, foot - hop * abs(math.sin(t * 5)), z, 2 - b, b, False, rock * math.sin(t * 2.2))
def coin(im, x, y, t, r, k): d = ImageDraw.Draw(im); w = max(2, r * abs(math.cos(t * 7 + k))); d.ellipse((x - w, y - r, x + w, y + r), fill='#ffcf4a', outline='#7a4a10', width=2)
def shower(im, t, a, x, y0, y1, n=16, spread=150, r=9):
    for k in range(n):
        g = random.Random(k * 5 + 1); q = (t - a) / .8 - k * .12
        if 0 < q < 1: coin(im, x + (g.random() - .5) * spread, mix(y0, y1, q * q), t, r, k)
TINT = ['#d23b3b', '#e07a2a', '#d8a820', '#4aa04a', '#2a9a8a', '#2f7fc0', '#5a5ad0', '#9a4ac0', '#d04a90', '#7a8a4a']; HELLO = ['HOLA', 'HALLO', 'CIAO', 'OLÁ', 'HALO', 'HELLO', 'SALUT', 'CZEŚĆ']
def spot(i): return 47 + i % 5 * 66, 148 + i // 5 * 64
def wall(t, n, hello=False):
    """Twenty-five televisions, coming on one by one. Nobody is on any of them."""
    im = Image.new('RGB', (W, H), '#0a0c1c'); d = ImageDraw.Draw(im); [d.line((0, y, W, y), fill='#0e1126') for y in range(0, H, 8)]
    for i in range(25):
        x, y = spot(i); on = i < n; k = .84 + .16 * math.sin(t * 3 + i); c = tuple(int(v * k) for v in rgb(TINT[(i * 3) % 10])) if on else rgb('#0d1020')
        d.line((x - 8, y - 40, x, y - 28, x + 10, y - 41), fill='#59608a', width=2); d.rectangle((x - 30, y - 29, x + 30, y + 27), fill='#2c3150', outline='#4c5482', width=2); d.rectangle((x - 25, y - 24, x + 25, y + 16), fill=c); d.rectangle((x + 18, y + 20, x + 22, y + 23), fill='#ff5a4a' if on else '#3a3f5e')
        if on:
            q = (t * .5 + i * .13) % 1; d.rectangle((x - 22, y + 20, x - 22 + 34 * q, y + 22), fill='#ffffff')
            if hello: text(im, x, y - 4, HELLO[(i + int(t * 2.2)) % 8], 's', CREAM, outline=1)
            else: d.polygon([(x - 7, y - 15), (x - 7, y + 7), (x + 11, y - 4)], fill='#ffffff')
    return im
SLOT = [((76, 95, 162, 250), 4, 6), ((182, 95, 268, 250), 184, 6), ((286, 95, 372, 250), 4, 324), ((493, 95, 579, 250), 184, 324)]      # es, de, English, id
def booths(t, live=None):
    im = Image.new('RGB', (W, H), '#0a0c1c'); src = Image.open(R + 'booths_00.png').convert('RGB')
    for k, (b, x, y) in enumerate(SLOT):
        a = src.crop(b); on = live in (None, k); q = round((3 if live == k else 1.3) * abs(math.sin(t * (14 if live == k else 5) + k))) if on else 0; q and a.paste(src.crop((b[0] + 6, b[1] + 28, b[2] - 6, b[3] - 22)), (6, 28 - q), oval(b[2] - b[0] - 12, 105)); a = a.resize((172, 310), 0); im.paste(a if on else frost(a, .4), (x, y))
    return im
def sofa(t): return lit(grade(P('unbox', 440), (1.5, 1.5, 1.45)), (.8, .84, 1.), (110, 400, 230, '#8fc4ff', .55 + .14 * math.sin(t * 9) * math.sin(t * 4)))      # lit by a television we can't see
def into(k): return (1.95, 90 + 180 * (k % 2), 165 + 310 * (k // 2))
def chart(h, t, a, b):
    """Two bars, drawn to scale."""
    plate(h, 34, 58, 306, 296, AMBER); text(h, 170, 76, 'FORBES ESTIMATES', 's', CREAM, outline=0); d = ImageDraw.Draw(h); d.line((52, 266, 288, 266), fill=CREAM, width=2)
    for x, q, v, s, y, c in ((108, a, 18.5, '$18.5M', '2020', AMBER), (232, b, 28., '$28M', '2021', MINT)):
        k = ease(t, q, q + .6); text(h, x, 281, y, 'm', CREAM, outline=0); hh = v * 5 * k
        if k: d.rectangle((x - 34, 265 - hh, x + 34, 265), fill=c); text(h, x, 265 - hh - 15, s, 'm', c, outline=0)
LANG = A(1); SUBS = A(1, 'four') - .1; TWICE = A(1, 'you'); REMOTE = A(1, 'you', 1); NAME = A(2); NOT = A(2, 'she\'s'); NINE = A(3); ONCE = A(3, 'you'); ADV = A(4); HERE = A(4, 'so'); ES, DE, ID = T('es') - .08, T('de') - .08, T('id') - .08; FOUR = A(5); FORB = A(6); SOLD = A(7); ROCK = A(7, 'rock'); SCH = A(7, 'she'); BILL = A(8); EACH = A(8, "that's"); YOURS = A(9); END = T(9, end=True) + .1
CUTS = [0, LANG, SUBS, TWICE, REMOTE, NAME, NOT, NINE, ONCE, ADV, HERE, ES, DE, ID, FOUR, FORB, SOLD, ROCK, SCH, BILL, EACH, YOURS, END]
def scene(t):
    h = hud(); hot = PINK if ES < t < FOUR else AMBER; cam = (1., 180, 320)
    if t < LANG: n = 1 + int(24 * ease(t, 0, T(0, 'channels') - .05)); im = wall(t, n); x, y = spot(12); cam = drift(t, 0, LANG, (2.6, 47, 180), (1.02, 180, 320)); tag(h, 58, f'{n} CHANNEL' + 'S' * (n > 1), None, AMBER)
    elif t < SUBS: im = wall(t, 25, True); cam = drift(t, LANG, SUBS, (1.02, 180, 320), (1.07, 180, 300)); tag(h, 58, '22 LANGUAGES', None, AMBER)
    elif t < TWICE: im = frost(P('thumb', 455, 30), .62); cam = drift(t, SUBS, TWICE, (1., 180, 320), (1.12, 180, 360)); k = ease(t, SUBS, SUBS + 1.1); big(h, 104, f'{int(450 * k)}', AMBER, 'huge'); big(h, 168, 'MILLION', AMBER, 'big'); note(h, 200, 'SUBSCRIBERS, ADDED UP')
    elif t < REMOTE:
        im = frost(wall(t, 25), .35); cam = drift(t, TWICE, REMOTE, (1.02, 180, 320), (1.1, 180, 320)); a = T(1, 'once') - .75
        for i in range(3): on = t > a + .26 * i; y = 150 + 66 * i; plate(h, 72, y, 268, y + 48, CORAL if on else '#3a4a7c'); text(h, 170, y + 24, 'SUBSCRIBED' if on else 'SUBSCRIBE', 'l', CORAL if on else CREAM, outline=0)
        tag(h, 58, 'SAME PERSON', None, CORAL) if t > a + .5 else None
    elif t < NAME: im = sofa(t); cam = drift(t, REMOTE, NAME, (1.05, 180, 320), (1.35, 190, 400)); tag(h, 58, 'SUBSCRIBED', 'BY ACCIDENT', MINT) if t > T(1, 'sitting') - .1 else None
    elif t < NINE: im = lit(P('stage', 230), (.85, .87, .95), (180, 470, 170, '#ffe2a8', .75 + .03 * math.sin(t * 3))); motes(im, t, 40, '#ffe9b8', 120, 520, 9, 9); cam = drift(t, NAME, NINE, (1.02, 180, 320), (1.3, 180, 400)); tag(h, 58, 'LIKE NASTYA', None, AMBER) if t < NOT else tag(h, 58, 'NOT SHOWN', 'SHE IS TWELVE', AMBER)
    elif t < ONCE: k = clamp((t - NINE) / max(.1, T(3, 'nine') + .25 - NINE)); n = 1 + int(8 * k); im = wall(t, n, True); cam = drift(t, NINE, ONCE, (1.22, 170, 270), (1.07, 178, 290)); tag(h, 58, f'{n} LANGUAGE' + 'S' * (n > 1), '2020', AMBER)
    elif t < ADV: im = booths(t); i = 0 if t < T(3, 'again') - .1 else 1 if t < T(3, 'everybody') - .1 else 2; cam = drift(t, ONCE, ADV, (1.3, 100, 440), (1., 180, 320)); tag(h, 58, ('TAKE ONE', 'TAKE ONE, AGAIN', 'AND AGAIN')[i], None, AMBER)
    elif t < HERE:
        im = lit(P('vault', 228), (.85, .87, .95), (180, 440, 170, '#ffd98a', .55)); a, b = T(4, 'double') - .08, T(4, 'triple') - .08; n = 1 + (t > a) + (t > b); shower(im, t, a, 180, 150, 420, 16); pig(im, GLEE if n > 1 else HOPE, 180, 432, 2., t, 24 if n > 1 else 0); cam = drift(t, ADV, HERE, (1.05, 180, 340), (1.2, 180, 350)); big(h, 106, ('X 1', 'X 2', 'X 3')[n - 1], (CREAM, AMBER, MINT)[n - 1], 'huge')
    elif t < ES: im = booths(t, 2); cam = drift(t, HERE, ES, (1.5, 90, 480), into(2)); tag(h, 58, 'EXPERIMENT', None, MINT)
    elif t < FOUR: k, a, e = (0, ES, DE) if t < DE else (1, DE, ID) if t < ID else (3, ID, FOUR); im = booths(t, k); z, x, y = into(k); cam = drift(t, a, e, (z - .12, x, y), (z + .15, x, y)); tag(h, 58, ('SPANISH', 'GERMAN', '', 'INDONESIAN')[k], None, AMBER)
    elif t < FORB: a = T(5, 'nothing') - .1; im = lit(P('vault', 228), (.7, .72, .85), (180, 440, 150, '#ffd98a', .4)); pig(im, HOPE if t < a else UPSIDE, 180, 432, 2., t, 0, 0 if t < a else 5); cam = drift(t, FOUR, FORB, (1.1, 180, 340), (1.3, 180, 370)); tag(h, 58, 'FOUR AUDIENCES', None, AMBER) if t < a else tag(h, 58, '$0', 'EARNINGS SO FAR', CORAL)
    elif t < SOLD: a, b = T(6, 'eighteen') - .1, T(6, 'twenty-eight') - .1; im = lit(P('vault', 228), (.62, .64, .78), (180, 440, 150, '#ffd98a', .5)); shower(im, t, a, 180, 300, 430, 9); shower(im, t, b, 180, 300, 430, 14); pig(im, GLEE, 180, 444, 1.7, t, 14); cam = (1.02 + .012 * (t - FORB), 180, 330); chart(h, t, a, b)
    elif t < ROCK: a = T(7, 'sold') - .08; im = frost(wall(t, 25), 1 - .45 * ease(t, a, a + .2)); cam = drift(t, SOLD, ROCK, (1.02, 180, 320), (1.08, 180, 300)); tag(h, 58, 'THE OLD VIDEOS', None, AMBER); stamp(h, 170, 250, 'SOLD', CORAL, t, a, -7, 'huge'); note(h, 310, 'NEW ONES NOT INCLUDED') if t > T(7, 'company') else None
    elif t < SCH: im = lit(P('concert', 230), (1., 1., 1.), (180, 380, 200, '#ff8ae0', .2 + .15 * math.sin(t * 8))); twinkle(im, t, 10, 400, 350, 610, 10); cam = drift(t, ROCK, SCH, (1.2, 180, 360), (1.02, 180, 320)); tag(h, 58, 'AGE 70', 'ROCK STAR', AMBER) if t > T(7, 'seventy') - .12 else tag(h, 58, 'ROCK STAR', None, AMBER)
    elif t < BILL: im = lit(P('register', 365), (.98, 1., 1.04), (362 - 16, 330, 170, '#ffb55e', .4 + .1 * math.sin(t * 13) * math.sin(t * 5))); cam = drift(t, SCH, BILL, (1.05, 180, 330), (1.3, 160, 400)); tag(h, 58, 'HOMEWORK', 'PRIMARY SCHOOL', MINT)
    elif t < EACH: im = frost(P('thumb', 455, 30), .7); cam = drift(t, BILL, EACH, (1.25, 180, 380), (1., 180, 320)); k = ease(t, T(8, 'two') - .1, T(8, 'billion')); k and (big(h, 104, f'{int(275 * k)}', AMBER, 'huge'), big(h, 168, 'BILLION', AMBER, 'big'), note(h, 200, 'VIEWS'))
    elif t < YOURS: im = frost(wall(t, 25), .4); cam = drift(t, EACH, YOURS, (1.02, 180, 320), (1.2, 180, 320)); big(h, 200, '30+', AMBER, 'huge'); big(h, 262, 'VIEWS EACH', CREAM, 'l'); note(h, 288, 'FOR EVERY PERSON ON EARTH')
    elif t < END: im = sofa(t); pig(im, PHONES, 186, 440, 1.8, t); cam = drift(t, YOURS, END, (1.05, 180, 330), (1.28, 184, 345)); tag(h, 58, 'EXTREMELY BUSY', None, MINT) if t > T(9, 'watching') - .1 else None
    else: im = wall(t, 25); cam = drift(t, END, S.duration, (1.09, 180, 300), (1.02, 180, 320)); tag(h, 58, 'FULL STORY', 'ON THE CHANNEL:', AMBER)
    caption(h, CAPS, t, 484, hot); return im, cam, h
def frame(t): im, cam, h = scene(t); return finish(shoot(im, *cam), h)
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills': stills(frame, [float(x) for x in sys.argv[3:]] or [round(a + f * (b - a), 2) for a, b in zip(CUTS, CUTS[1:] + [S.duration]) for f in ((.3, .88) if b - a > 1.9 else (.7,))], sys.argv[2], 9, 210)
    elif mode == 'cuts': print(S.duration, [round(c, 2) for c in CUTS], [(n, round(T(n), 2), round(T(n, end=True), 2)) for n in S.cast])
    else:
        from mix import mixdown; wav = mixdown(); render(frame, S.duration, wav, EP / 'exports' / ('draft.mp4' if mode == 'draft' else 'nastya-final.mp4'), mode == 'draft'); S.srt(EP / 'exports/nastya.srt')
