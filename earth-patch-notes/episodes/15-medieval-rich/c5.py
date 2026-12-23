from common import *
from c1 import street
S = Script(EP / 'c5', 12, gaps=[.55, .5, .55, .55, .5, .55], lead=.35, tail=.8, maxgap=.2); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
GEN, TALK_, PORT, HOME, WINE, DAY_, CHAU, POEMS, USE, ITAL, LOOK, GREEN, ONE, HELD, SENT, HOUSE, THURS, LIN, LEMON, GOWN_, PRET, EARL, LIAR = A(1), A(1, 'to', 1), A(1, 'about'), A(1, 'he', 0), A(1, 'and'), A(1, 'every'), A(2), A(2, 'you'), A(3), A(3, 'and'), A(4), A(4, 'in', 0), A(4, 'one'), A(4, 'so'), A(4, 'and'), A(4, 'at'), A(4, 'that'), A(5), A(5, "you're"), A(6), A(6, 'and'), A(6, 'in', 0), A(6, 'he')
CUTS = [0, GEN, TALK_, HOME, WINE, DAY_, CHAU, POEMS, USE, ITAL, LOOK, GREEN, ONE, HELD, SENT, THURS, LIN, LEMON, GOWN_, PRET, EARL, LIAR]
LIAR = T(6, 'three') - .7; CUTS[-1] = LIAR
WINE_ = CUP.copy(); ImageDraw.Draw(WINE_).ellipse((round(CUP.width * .16), round(CUP.height * .1), round(CUP.width * .84), round(CUP.height * .3)), fill='#8a1430')
def genoa(t): im = B('genoa'); twinkle(im, t, 470, 60, 630, 300, 14, col='#e8ffff', size=4); return im
def quay(t): return lit(B('merchants'), (.95, .95, 1.), (375, 95, 80, '#ffb55e', .35 + flick(t)), (590, 95, 80, '#ffb55e', .35 + flick(t, 2)))
def poet(t): return lit(B('writer'), (.95, .95, 1.), (33, 215, 70, '#ffb55e', .4 + flick(t)), (563, 165, 90, '#ffb55e', .35 + flick(t, 2)))
def green(t): im = B('aldermen'); motes(im, t, 14, '#fff0c8', 40, 280); return im
def dinner(t): return lit(B('dinner'), (.95, .95, 1.), (195, 160, 90, '#ff9a3c', .35 + flick(t)), (400, 210, 90, '#ffb55e', .25 + flick(t, 2)))
def scene(t):
    h = hud(); hot = AMBER
    if t < GEN: im = void(t, '#ffb03c'); item(im, EGGS, 200, 280, 2.8); item(im, PURSE, 440, 286, 3.4); cam = drift(t, 0, GEN, (1.0, 320, 185), (1.15, 350, 190)); tag(h, 26, 'MONTH 3', None, MINT)
    elif t < TALK_: im = genoa(t); cam = drift(t, GEN, TALK_, (1.0, 320, 180), (1.35, 440, 200)); rec(h, 'GENOA', 1372)
    elif t < HOME: im = quay(t) if t > PORT else genoa(t); cam = drift(t, TALK_, PORT, (1.8, 470, 280), (2.1, 440, 290)) if t < PORT else drift(t, PORT, HOME, (1.3, 220, 170), (1.5, 170, 170)); t > PORT and tag(h, 26, 'AN ENGLISH PORT', None, AMBER)
    elif t < WINE: im = lit(B('london'), (1., 1., 1.), (380, 170, 90, '#ffb55e', .25 + flick(t))); cam = drift(t, HOME, WINE, (1.3, 300, 190), (1.45, 280, 185))
    elif t < CHAU: im = void(t, '#b0305a'); n = 1 if t < DAY_ else 1 + min(6, int((t - DAY_) / .28)); [item(im, WINE_, 320 + (k - (n - 1) / 2) * 74, 262, 1.9 if n > 1 else 3.4) for k in range(n)]; cam = drift(t, WINE, CHAU, (1.0, 320, 180), (1.08, 320, 185)); tag(h, 26, 'FOR LIFE' if t > T(1, 'life') - .1 else 'EVERY DAY' if t > DAY_ else 'A PITCHER OF WINE', '1374: REAL RECORD', AMBER)
    elif t < POEMS: im = poet(t); cam = drift(t, CHAU, POEMS, (1.4, 400, 180), (2.0, 420, 175)); tag(h, 26, 'GEOFFREY CHAUCER', None, AMBER) if t > T(2, 'geoffrey') - .1 else None
    elif t < USE: im = poet(t); cam = drift(t, POEMS, USE, (2.2, 440, 200), (2.6, 450, 205))
    elif t < ITAL: im = quay(t); you(im, 'hello', 250, 338, 1.15, t); cam = drift(t, USE, ITAL, (1.0, 320, 180), (1.4, 400, 210))
    elif t < LOOK: im = void(t); phone(im, 'talk', 320, 292, 1.7, t); cam = drift(t, ITAL, LOOK, (1.3, 320, 198), (1.5, 320, 200)); stamp(h, 320, 60, 'CIAO', MINT, t, T(3, 'italian') - .1, -4, 'xl')
    elif t < GREEN: im = street(t); you(im, 'shrug', 322, 236, .62, t); cam = drift(t, LOOK, GREEN, (2.2, 322, 188), (2.6, 322, 184))
    elif t < ONE: im = green(t); cam = drift(t, GREEN, ONE, (1.0, 320, 180), (1.25, 320, 215)); a = T(4, 'lining') - .1; tag(h, 26, 'WITH GREEN LINING' if t > a else 'GREEN CLOAKS', '1382: REAL RECORD', AMBER) if t > T(4, 'green') - .1 else None
    elif t < HELD: im = green(t); cam = drift(t, ONE, HELD, (1.8, 330, 235), (2.8, 330, 235)); tag(h, 26, 'JOHN SELY', None, AMBER); stamp(h, 480, 90, 'NO LINING', CORAL, t, T(4, 'without') - .05, 5, 'l')
    elif t < SENT: im = green(t); im = lit(im, (.85, .85, .92)); cam = drift(t, HELD, SENT, (2.0, 180, 235), (2.2, 200, 235))
    elif t < THURS: im = dinner(t); cam = drift(t, SENT, THURS, (1.0, 320, 180), (1.4, 350, 200)); stamp(h, 320, 60, 'SENTENCE: DINNER', CORAL, t, T(4, 'dinner') - .1, -3, 'xl')
    elif t < LIN: im = dinner(t); cam = drift(t, THURS, LIN, (2.0, 120, 250), (2.6, 116, 255))
    elif t < LEMON: im = green(t); cam = drift(t, LIN, LEMON, (2.4, 330, 235), (2.6, 330, 230))
    elif t < GOWN_: im = void(t, '#ffd23c'); you(im, 'shrug', 320, 306, 1.7, t); cam = drift(t, LEMON, GOWN_, (1.0, 320, 185), (1.15, 320, 190)); stamp(h, 480, 90, 'LEMON', AMBER, t, T(5, 'lemon') - .1, 6, 'xl')
    elif t < PRET: im = void(t, '#ffb03c'); you(im, 'polite', 320, 306, 1.6, t); cam = drift(t, GOWN_, PRET, (1.0, 320, 185), (1.12, 320, 190)); tag(h, 26, 'ONE PLAIN GOWN', None, MINT)
    elif t < EARL: im = void(t); you(im, 'polite', 320, 306, 1.6, t); [d.polygon([(288, 86), (288, 62), (302, 76), (320, 54), (338, 76), (352, 62), (352, 86)], fill='#ffc857', outline='#5a3a14') for d in [ImageDraw.Draw(im)]]; crossed(ImageDraw.Draw(im), 270, 48, 370, 96, ease(t, PRET + .7, PRET + 1.2)); cam = drift(t, PRET, EARL, (1.05, 320, 185), (1.2, 320, 170))
    elif t < LIAR: im = lit(B('hall'), (.9, .9, 1.)); cam = drift(t, EARL, LIAR, (1.4, 480, 190), (1.8, 500, 185)); rec(h, 'THE SON OF AN EARL?', 1387)
    else: im = B('pillory'); cam = drift(t, LIAR, S.duration, (1.1, 330, 180), (1.9, 372, 165)); score(h, t, LIAR + .2, 'FAKE EARL', 3, 3, 5)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
