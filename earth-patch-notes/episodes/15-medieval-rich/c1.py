from common import *
S = Script(EP / 'c1', TAKE, gaps=[.45, .5, .55, .5], lead=.5, tail=.8, maxgap=.2, cast={1: [('phone', .35)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
YOU, ONLY, RICH, ASK, PHONE_, ALL_, BOX, SUN, BACK_, CAL, TABLES, PICS, GONE, WORK, RECS, MARK, FAST, PAYS, PILL, IMAG, REAL = A(0, "you're"), A(0, 'with'), A(0, 'and'), A(0, 'so'), T('phone') - .15, A(1), A(1, 'you', 0), A(1, 'you', 1), A(1, 'and'), A(2), A(2, "it's"), A(2, "it's", 1), A(3), A(3, 'what'), A(3, "we've"), A(3, 'every'), A(3, 'how'), A(3, 'how', 1), A(3, 'and'), A(4), A(4, 'the', 1)
CUTS = [0, YOU, ONLY, RICH, ASK, PHONE_, ALL_, BOX, SUN, BACK_, CAL, TABLES, PICS, GONE, WORK, RECS, MARK, IMAG, REAL]
def street(t): im = lit(B('street'), (.97, .97, 1.), (320, 40, 150, '#ffd9a0', .3)); motes(im, t, 24, '#ffe9b8', 60, 300); return im
def box(t, pose='hello'): im = B('box'); you(im, pose, 324, 306, 1.12, t); motes(im, t, 16, '#fff0c8', 60, 300); return im
def scene(t):
    h = hud(); hot = AMBER
    if t < YOU: im = lit(B('london'), (1., 1., 1.), (380, 170, 90, '#ffb55e', .25 + flick(t))); motes(im, t, 20, '#ffcf8a', 150, 300); cam = drift(t, 0, YOU, (1.0, 320, 180), (1.2, 230, 150)); big(h, 60, '1390', AMBER, 'xl') if t > .35 else None
    elif t < ONLY: im = street(t); you(im, 'shrug', 322, 236, .62, t); cam = drift(t, YOU, ONLY, (1.1, 320, 180), (1.7, 322, 195))
    elif t < RICH: im = lit(street(t), (.8, .8, .9), (322, 190, 70, GLOW, .5)); you(im, 'hold', 322, 236, .62, t); cam = drift(t, ONLY, RICH, (2.4, 322, 185), (2.7, 326, 172)); tag(h, 26, 'AIs ON EARTH: 1', None, MINT)
    elif t < ASK: im = void(t, '#ffb03c'); [item(im, s, x, 262, z) for s, x, z in ((PIG, 170, 2.), (PURSE, 320, 2.2), (VELVET, 470, 2.))]; cam = drift(t, RICH, ASK, (1.0, 320, 180), (1.15, 320, 195)); tag(h, 26, 'BEING QUITE RICH', 'THE GOAL', AMBER)
    elif t < PHONE_: im = void(t); phone(im, 'hmm', 320, 292, 1.7, t); cam = drift(t, ASK, PHONE_, (1.2, 320, 195), (1.35, 320, 200))
    elif t < ALL_: im = void(t); phone(im, 'talk', 320, 292, 1.7, t, True); cam = drift(t, PHONE_, ALL_, (1.35, 320, 200), (1.6, 320, 205)); hot = MINT; stamp(h, 320, 66, 'STEP ONE', MINT, t, PHONE_ + .1, -4, 'xl')
    elif t < BOX: im = B('box'); im = lit(im, (1., 1., 1.)); cam = drift(t, ALL_, BOX, (1.0, 320, 180), (1.2, 320, 230))
    elif t < SUN: im = box(t); cam = drift(t, BOX, SUN, (1.5, 324, 235), (1.7, 324, 228)); img(h, 'YOU, ON A BOX')
    elif t < BACK_: im = lit(box(t, 'hold'), (.9, .88, .95)); cam = drift(t, SUN, BACK_, (1.7, 324, 228), (2.1, 324, 222))
    elif t < CAL: im = B('box'); you(im, 'shrug' if t > T(1, 'yes') else 'hold', 324, 306, 1.12, t); cam = drift(t, BACK_, CAL, (2.2, 500, 235), (2.5, 530, 225)); stamp(h, 200, 70, 'WE KNOW', CORAL, t, T(1, 'calendar') - .1, -5, 'xl')
    elif t < TABLES: im = B('box'); im = lit(im, (.95, .95, 1.), (540, 220, 90, '#ffe9b8', .4)); cam = drift(t, CAL, TABLES, (2.6, 535, 225), (2.1, 500, 230)); T(2, 'friar') - .1 < t and rec(h, 'NICHOLAS OF LYNN', 1386, 220)
    elif t < PICS: im = sheet(100, 14, 540, 420); n = round(75 * ease(t, TABLES + .3, T(2, 'years') + .1)); [ImageDraw.Draw(im).ellipse((124 + (k % 15) * 27, 92 + (k // 15) * 34, 142 + (k % 15) * 27, 110 + (k // 15) * 34), fill='#7a1f1f' if (k * 7) % 5 else '#c9963e', outline='#3a2a1c') for k in range(n)]; text(im, 320, 52, f'{1387 + n}', 'xl', '#3a2a1c', outline=0); cam = drift(t, TABLES, PICS, (1.0, 320, 180), (1.08, 320, 185)); band(h)
    elif t < GONE: im = void(t, '#ffb03c'); item(im, BOOK, 320, 284, 4.2, 2 * math.sin(t * 2)); cam = drift(t, PICS, GONE, (1.1, 320, 185), (1.35, 320, 190))
    elif t < WORK: im = box(t, 'shrug'); cam = drift(t, GONE, WORK, (1.7, 324, 228), (1.4, 324, 222)); score(h, t, GONE - .2, 'ECLIPSE', 5, 0, 1)
    elif t < RECS: im = street(t); you(im, 'shrug', 322, 236, .62, t); cam = drift(t, WORK, RECS, (1.9, 322, 190), (2.2, 322, 186))
    elif t < MARK: im = lit(B('court'), (.95, .95, 1.), (320, 120, 120, '#ffd9a0', .3)); cam = drift(t, RECS, MARK, (1.0, 320, 180), (1.3, 320, 190)); tag(h, 26, 'THE CITY KEPT NOTES', None, AMBER)
    elif t < IMAG:
        im = lit(B('court'), (.5, .5, .62)) if t < PILL else B('pillory'); cam = drift(t, MARK, PILL, (1.3, 320, 190), (1.5, 320, 195)) if t < PILL else drift(t, PILL, IMAG, (1.6, 390, 175), (2.0, 372, 160))
        for k, (a, s, c) in enumerate(((FAST, 'HOW FAST?', MINT), (PAYS, 'HOW MUCH?', AMBER), (PILL, 'HOW LIKELY IS THIS?', CORAL))): t > a and (t < PILL or k == 2) and stamp(h, 320, (90, 170, 66)[k], s, c, t, a + .1, (-3, 2, -3)[k], 'xl')
    else:
        im = sheet(96, 18, 544, 400); b = T(4, "aren't") - 1.4; text(im, 124, 62, 'THE PLAN', 'xl', '#3a2a1c', 'lm', 0); text(im, 124, 122, 'IMAGINARY', 'l', '#1c7a5a', 'lm', 0)
        if t > b: text(im, 124, 184, 'THE PEOPLE CAUGHT', 'xl', '#3a2a1c', 'lm', 0); text(im, 124, 244, 'REAL', 'l', '#b02a2a', 'lm', 0)
        phone(im, 'beam', 470, 158, .8, t); cam = drift(t, IMAG, S.duration, (1.0, 320, 180), (1.06, 320, 170)); band(h)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
