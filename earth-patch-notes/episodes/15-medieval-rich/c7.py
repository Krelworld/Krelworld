from common import *
import c6
from c1 import street
S = Script(EP / 'c7', TAKE, gaps=[.55, .55, .5, .5, .5, .6], lead=.35, tail=.8, maxgap=.2); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
REAL, LOSE, SELLS, SUM, MASON, EASY, FELL, SHER, SCARED, HUND, TEN, KNEW, ITS, WHO, NOBODY, CLEVER, TOLD, SHUSH, OWED, NEXT_, ADV, THINGS, QUIET_ = A(0, 'this'), A(0, "it's"), A(1), A(1, 'in'), A(1, 'our'), A(2), A(2, 'that'), A(2, 'he', 1), A(2, 'the', 3), A(2, 'a'), A(2, 'in', 1), A(3), A(3, "it's"), A(3, 'so'), A(4), A(4, 'if'), A(4, 'they'), A(5), A(5, 'you', 1), A(5, 'and'), A(6), A(6, 'it'), A(6, 'and')
SCARED = A(2, 'city') - .2
CUTS = [0, REAL, LOSE, SELLS, SUM, MASON, EASY, FELL, SHER, SCARED, TEN, KNEW, WHO, NOBODY, CLEVER, TOLD, SHUSH, OWED, NEXT_, ADV, QUIET_]
def king(t): return lit(B('velvet'), (.95, .95, 1.), (12, 60, 80, '#ffb55e', .35 + flick(t)), (195, 110, 80, '#ffb55e', .3 + flick(t, 2)), (505, 110, 80, '#ffb55e', .3 + flick(t, 4)))
def cells(t): return lit(B('sheriffs'), (.95, .95, 1.), (165, 170, 60, '#8fb4ff', .25), (320, 170, 60, '#8fb4ff', .25), (468, 170, 60, '#8fb4ff', .25))
def money(v): return f'£{int(v):,}'
def scene(t):
    h = hud(); hot = AMBER
    if t < REAL: im = street(t); you(im, 'polite', 322, 236, .6, t); cam = drift(t, 0, REAL, (1.5, 322, 195), (1.7, 322, 192)); tag(h, 26, 'YEAR 2: 1392', None, MINT)
    elif t < LOSE: im = king(t); cam = drift(t, REAL, LOSE, (1.0, 320, 180), (1.3, 260, 200))
    elif t < SELLS: im = lit(cells(t), (.8, .8, .9)); cam = drift(t, LOSE, SELLS, (1.0, 320, 180), (1.1, 320, 190))
    elif t < SUM: im = king(t); cam = drift(t, SELLS, SUM, (1.6, 400, 200), (2.1, 440, 190)); tag(h, 26, 'WHITTINGTON SELLS TO THE KING', None, AMBER)
    elif t < MASON: im = king(t); cam = drift(t, SUM, MASON, (1.8, 180, 190), (1.5, 230, 210)); a = T(1, 'three', 0) - .15; t > a and big(h, 60, money(3500 * ease(t, a, a + 1.)), AMBER, 'big')
    elif t < EASY:
        im = sheet(120, 18, 520, 420); a = T(1, 'three', 1) - .3; n = round(383 * ease(t, a, a + 1.5)); d = ImageDraw.Draw(im); [d.rectangle((146 + (k % 35) * 10.2, 110 + k // 35 * 17, 153 + (k % 35) * 10.2, 121 + k // 35 * 17), fill='#7a1f1f') for k in range(n)]
        text(im, 148, 58, f"MASON'S YEARS: {n}", 'xl', '#3a2a1c', 'lm', 0); cam = drift(t, MASON, EASY, (1.0, 320, 180), (1.06, 320, 176)); band(h)
    elif t < FELL: im = king(t); cam = drift(t, EASY, FELL, (2.6, 140, 150), (3.0, 140, 145))
    elif t < SHER: im = lit(B('london'), (.75, .7, .85), (380, 170, 90, '#ff6a3a', .35 + flick(t))); cam = drift(t, FELL, SHER, (1.1, 320, 180), (1.35, 280, 170)); rec(h, 'THE KING V. LONDON', 1392)
    elif t < SCARED: im = cells(t); a = T(2, 'separate') - .4; cam = drift(t, SHER, a, (2.2, 130, 220), (2.0, 200, 215)) if t < a else drift(t, a, SCARED, (1.15, 320, 190), (1.0, 320, 180)); tag(h, 26, 'SEPARATE PRISONS' if t > a else 'THE MAYOR AND SHERIFFS', None, CORAL)
    elif t < TEN: im = lit(B('court'), (.85, .85, .95), (320, 120, 120, '#ffd9a0', .2)); cam = drift(t, SCARED, TEN, (1.2, 320, 185), (1.6, 320, 190)); a = T(2, 'hundred') - .2; t > a and big(h, 60, money(100000 * ease(t, a, a + .8)), CORAL, 'big')
    elif t < KNEW: im = king(t); cam = drift(t, TEN, KNEW, (2.4, 140, 155), (2.0, 150, 165)); a = T(2, 'ten') - .1; big(h, 60, money(100000 - 90000 * ease(t, a, a + .5)), MINT if t > a + .5 else CORAL, 'big')
    elif t < WHO: im = void(t); phone(im, 'beam' if t > ITS else 'quiet', 320, 292, 1.7, t); cam = drift(t, KNEW, WHO, (1.2, 320, 195), (1.45, 320, 200))
    elif t < NOBODY: im = street(t); you(im, 'polite', 322, 236, .6, t); cam = drift(t, WHO, NOBODY, (1.9, 322, 190), (2.2, 322, 188))
    elif t < CLEVER: im = street(t); you(im, 'shush', 322, 236, .6, t); cam = drift(t, NOBODY, CLEVER, (2.4, 322, 186), (2.5, 322, 185)); stamp(h, 320, 66, 'NOBODY', CORAL, t, NOBODY + .1, -4, 'xl')
    elif t < TOLD: im = lit(B('court'), (.95, .95, 1.), (320, 120, 120, '#ffd9a0', .25)); cam = drift(t, CLEVER, TOLD, (1.3, 320, 185), (1.7, 320, 188)); score(h, t, CLEVER + .4, 'PROPHECY', 5, 0, 5)
    elif t < SHUSH: im = lit(B('court'), (.8, .8, .9), (320, 150, 90, '#ffd9a0', .3)); cam = drift(t, TOLD, SHUSH, (2.6, 320, 165), (3.0, 320, 160))
    elif t < OWED: im = void(t); you(im, 'shush', 320, 306, 1.7, t); cam = drift(t, SHUSH, OWED, (1.1, 320, 185), (1.35, 320, 170))
    elif t < NEXT_: im = void(t, '#ffb03c'); item(im, LETTER, 430, 260, 3.); crossed(ImageDraw.Draw(im), 350, 140, 510, 270, ease(t, OWED + .8, OWED + 1.3)); you(im, 'polite', 230, 306, 1.5, t); cam = drift(t, OWED, NEXT_, (1.0, 320, 185), (1.12, 330, 190)); tag(h, 26, 'OWED TO YOU: NOTHING', None, MINT)
    elif t < ADV: im = cells(t); cam = drift(t, NEXT_, ADV, (2.0, 330, 220), (2.3, 340, 220)); tag(h, 26, 'NOT YOU', None, MINT)
    elif t < QUIET_: im = void(t); phone(im, 'beam', 230, 296, 1.5, t); you(im, 'polite', 420, 306, 1.4, t); cam = drift(t, ADV, QUIET_, (1.05, 320, 185), (1.2, 320, 190)); stamp(h, 320, 56, 'THINGS KNOWN', AMBER, t, A(6, 'you', 1), -3, 'l')
    else: im = void(t); phone(im, 'nap', 230, 296, 1.5, t); you(im, 'shush', 420, 306, 1.4, t); cam = drift(t, QUIET_, S.duration, (1.2, 340, 190), (1.5, 400, 180)); score(h, t, QUIET_ + .1, 'KEEPING QUIET', 1, 4, 0)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
