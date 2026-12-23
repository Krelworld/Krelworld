from common import *
import c1
S = Script(EP / 'c7', TAKE, gaps=[.5, .55, .45, .6, .5, .4, .35, .75], keep=[('than', 'two')], lead=.4, tail=.9, maxgap=.2, cast={3: [('es', .3), ('de', .3), ('id', .55)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
FIRST, MOST, DUB, NINE, ONCE, ADV, HERE, ES, DE, ID, FOUR, FORB, SOLD, NEWR, ROCK, SCH, YEAR, BILL, YOURS, PROMO, ILL = A(0, 'first') - .15, A(1), A(1, 'this'), A(1, 'by'), A(1, 'you'), A(2), A(2, 'so'), T('es') - .1, T('de') - .1, T('id') - .1, A(3), A(4), A(5), A(5, 'new') - .15, A(5, 'rock'), A(5, 'she'), A(6), A(6, 'videos') - .15, A(7), A(8), A(8, 'illinois') - .5
CUTS = [0, FIRST, MOST, DUB, NINE, ONCE, ADV, HERE, ES, DE, ID, FOUR, FORB, SOLD, NEWR, ROCK, SCH, YEAR, BILL, YOURS, PROMO, ILL]
BOX = [(76, 95, 162, 250), (182, 95, 262, 250), (288, 95, 368, 250), (392, 95, 474, 250), (494, 95, 578, 250)]
def booths(t, live=None):
    im = B('booths'); src = im.copy()
    for k, (x0, y0, x1, y1) in enumerate(BOX): on = live is None or live == k; q = round((3 if live == k else 1.2) * abs(math.sin(t * (14 if live == k else 5) + k))) if on else 0; q and im.paste(src.crop((x0 + 4, y0 + 30, x1 - 4, y0 + 130)), (x0 + 4, y0 + 30 - q), oval(x1 - x0 - 8, 100))
    if live is not None: x = (BOX[live][0] + BOX[live][2]) / 2; im = lit(im, (.5, .5, .6), (x, 170, 80, '#ffffff', .8))
    return im
def bars(h, t, a, b):
    card(h, 130, 56, 510, 204, None, AMBER); d = ImageDraw.Draw(h); text(h, 150, 78, 'FORBES ESTIMATE', 's', CREAM, 'lm', 0)
    for i, (q, y, v, s) in enumerate(((a, 116, 18.5, '2020'), (b, 162, 28., '2021'))):
        k = ease(t, q, q + .7); text(h, 150, y, s, 'm', CREAM, 'lm', 0); k and d.rectangle((200, y - 14, 200 + 10.2 * v * k, y + 14), fill=AMBER if i == 0 else MINT); k > .6 and text(h, 208, y, f'${v:g} MILLION', 'm', INK, 'lm', 0)
LANGS = ['ONE LANGUAGE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE LANGUAGES']
def scene(t):
    h = hud(); hot = AMBER
    if t < FIRST: im = c1.wall(t, 25); cam = drift(t, 0, FIRST, (1.6, 320, 180), (1.05, 320, 180))
    elif t < MOST: im = c1.wall(t, 1); cam = drift(t, FIRST, MOST, (1.6, 240, 130), (2.6, 150, 90)); tag(h, 26, 'THE FIRST ONE', '2016', AMBER)
    elif t < DUB: im = c1.wall(t, 1); cam = drift(t, MOST, DUB, (2.2, 160, 100), (1.05, 320, 180)); tag(h, 26, 'ONE VERSION', None, AMBER) if t > T(1, 'one') - .1 else None
    elif t < NINE: im = booths(t); cam = drift(t, DUB, NINE, (1.5, 320, 170), (1.3, 320, 175)); tag(h, 26, 'DUBBED', None, MINT) if t > T(1, 'dubbed') - .1 else None
    elif t < ONCE: k = clamp((t - NINE) / max(.1, T(1, 'nine') + .3 - NINE)); im = c1.wall(t, 1 + int(8 * k)); cam = drift(t, NINE, ONCE, (1.15, 300, 150), (1.05, 310, 170)); tag(h, 26, LANGS[int(8 * k)], None, AMBER)
    elif t < ADV: im = booths(t); cam = drift(t, ONCE, ADV, (1.0, 320, 180), (1.35, 325, 172)); i = max([0] + [k for k in range(3) if t > (ONCE, T(1, 'again') - .1, T(1, 'again') + .5)[k]]); tag(h, 26, ('TAKE ONE', 'TAKE ONE, AGAIN', 'AND AGAIN')[i], None, AMBER)
    elif t < HERE:
        im = lit(B('vault'), (.85, .87, .95), (318, 230, 90, '#ffd98a', .5)); a, b = T(2, 'double') - .1, T(2, 'triple') - .1; n = 1 + (t > a) + (t > b); [stack(im, 318 + x, 236, 12, 26, 5) for x in (0, -28, 28)[:n]]; pig(im, 'glee' if n > 1 else 'phones', 430, 298, .95, t); cam = drift(t, ADV, HERE, (1.35, 350, 210), (1.5, 350, 215)); big(h, 56, ('X 1', 'X 2', 'X 3')[n - 1], (CREAM, AMBER, MINT)[n - 1], 'xl')
    elif t < ES: im = booths(t, 2); cam = drift(t, HERE, ES, (1.4, 328, 175), (1.8, 328, 165)); tag(h, 26, 'EXPERIMENT', None, MINT)
    elif t < FOUR: k = 0 if t < DE else 1 if t < ID else 4; a, e = ((ES, DE), (DE, ID), (ID, FOUR))[(0, 1, 4).index(k)]; im = booths(t, k); x = (BOX[k][0] + BOX[k][2]) / 2; cam = drift(t, a, e, (2.3, x, 165), (2.6, x, 162)); hot = PINK; tag(h, 26, ('SPANISH', 'GERMAN', 'INDONESIAN')[(0, 1, 4).index(k)], None, AMBER)
    elif t < FORB: im = lit(B('vault'), (.75, .77, .88), (318, 230, 80, '#ffd98a', .35)); a = T(3, 'nothing') - .1; pig(im, 'phones' if t < a else 'upside', 318, 236, .9, t); cam = drift(t, FOUR, FORB, (1.8, 318, 210), (2.2, 318, 214)); tag(h, 26, 'EARNINGS SO FAR', '$0', CORAL) if t > a else tag(h, 26, 'FOUR AUDIENCES', None, AMBER)
    elif t < SOLD: im = lit(B('vault'), (.6, .62, .75)); a, b = T(4, 'eighteen') - .1, T(4, 'twenty-eight') - .1; pig(im, 'glee', 318, 302, .9, t); cam = (1.05 + .008 * (t - FORB), 320, 185); bars(h, t, a, b); tag(h, 232, 'ESTIMATES', None, CORAL) if t > T(4, 'estimates') - .1 else None
    elif t < ROCK:
        im = c1.wall(t, 25); a = T(5, 'sold') - .1; k = ease(t, a, a + .2); im = frost(im, 1 - .45 * k); cam = drift(t, SOLD, ROCK, (1.05, 320, 180), (1.2, 320, 180)); stamp(h, 320, 150, 'SOLD', CORAL, t, a, -7, 'huge') if t < NEWR else tag(h, 26, 'NEW VIDEOS', 'NOT INCLUDED', MINT)
    elif t < SCH: im = lit(B('concert'), (1., 1., 1.), (322, 190, 120, '#ff8ae0', .2 + .15 * math.sin(t * 8))); im = flashes(im, t, (40, 210, 600, 320)); cam = drift(t, ROCK, SCH, (1.3, 320, 190), (1.1, 320, 185)); tag(h, 26, 'AGE 70', None, AMBER) if t > T(5, 'seventy') - .15 else None
    elif t < YEAR: im = lit(B('register'), (.95, .97, 1.), (503, 150, 80, '#ffb55e', .4 + flick(t))); cam = drift(t, SCH, YEAR, (1.5, 440, 200), (1.7, 450, 210)); tag(h, 26, 'HOMEWORK', None, MINT)
    elif t < BILL: im = B('concert'); im = lit(im, (1., 1., 1.), (322, 190, 120, '#7ad0ff', .2 + .15 * math.sin(t * 8))); im = flashes(im, t, (40, 210, 600, 320)); confetti(im, t, 40); cam = drift(t, YEAR, BILL, (1.0, 320, 180), (1.25, 320, 195)); tag(h, 26, 'SOLD OUT', '2026', AMBER)
    elif t < YOURS:
        a, b = T(6, 'two') - .1, T(6, 'thirty') - .4; im = frost(c1.wall(t, 25), .35); cam = drift(t, BILL, YOURS, (1.3, 320, 180), (1.05, 320, 180)); v = 275 * ease(t, a, T(6, 'billion')); a < t < b and (big(h, 130, f'{v:.0f},000,000,000', AMBER, 'xl'), text(h, 320, 176, 'VIEWS', 'l', CREAM)); t > b and (big(h, 118, '30 EACH', AMBER, 'huge'), text(h, 320, 184, 'FOR EVERY PERSON ON EARTH, AND A BIT OVER', 'm', CREAM))
    elif t < PROMO: im = lit(B('unbox'), (.6, .62, .78), (183, 176, 120, '#ffd9a0', .45)); pig(im, 'phones', 330, 300, 1.3, t); cam = drift(t, YOURS, PROMO, (1.5, 330, 230), (1.8, 330, 245)); tag(h, 26, 'EXTREMELY BUSY', None, MINT) if t > T(7, 'yours') - .3 else None
    elif t < ILL: im = theatre(t); pig(im, 'lock', 320, 268, 1., t); confetti(im, t, 40); cam = drift(t, PROMO, ILL, (1.7, 320, 220), (1.9, 320, 224)); tag(h, 26, 'PROMOTED', None, MINT) if t > T(8, 'promoted') - .1 else None
    else:
        im = frost(c1.wall(t, 25), .55); a, b, c = ILL + .1, T(8, 'california') - .1, T(8, 'several') - .2; cam = drift(t, ILL, S.duration, (1.05, 320, 180), (1.2, 320, 180)); n = 0 if t < a else 1 if t < b else 2 if t < c else min(5, 3 + int((t - c) / .25))
        for i in range(n): stand(im, PADLOCK, 160 + 80 * i, 226, 1.2)
        tag(h, 26, ('ILLINOIS', 'CALIFORNIA', 'AND SEVERAL MORE')[0 if t < b else 1 if t < c else 2], 'CHILDREN IN ONLINE VIDEOS', MINT)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
