from common import *
import c6, c7
S = Script(EP / 'c8', TAKE, gaps=[.55, .6, .55, .6, .55, .55, .6], lead=.35, tail=.9, maxgap=.2); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
LEAN, HOW, KNOWS, LOSES, DONT, LAW, DAYS_, ARG, ASTRO, LIKELY, HUNG, GOT, LOSE, WIN, HENRY, CUST, CANT, SELL, DID, SUPP, FELL, BACK_, LENT, SON, THREE, NEVER, CLOTH = A(1), A(1, 'how'), A(1, 'and', 1), A(1, 'he'), A(2), A(2, 'a'), A(2, 'in'), A(2, 'but'), A(3), A(3, 'it'), A(3, 'bolingbroke', 1), A(4), A(4, 'you'), A(4, 'you', 1), A(4, "he's"), A(4, 'and'), A(5), A(5, 'but'), A(6), A(6, 'he'), A(6, 'and'), A(6, 'he', 1), A(6, 'then'), A(6, 'and', 1), A(7), A(7, 'and'), A(7, 'he', 1)
CUTS = [0, LEAN, HOW, KNOWS, LOSES, DONT, LAW, DAYS_, ARG, ASTRO, LIKELY, HUNG, GOT, LOSE, WIN, HENRY, CUST, CANT, SELL, DID, SUPP, FELL, BACK_, LENT, SON, THREE, NEVER, CLOTH]
def lord(t): return lit(B('whisper'), (.98, .98, 1.), (195, 105, 90, '#ffb55e', .4 + flick(t)))
def stars(t): return lit(B('stars'), (.95, .95, 1.), (106, 205, 80, '#ffb55e', .4 + flick(t)), (510, 220, 90, '#ff9a3c', .3 + flick(t, 2)))
def henry(t): im = B('henry'); motes(im, t, 20, '#fff0c8', 30, 260); return lit(im, (.98, .98, 1.), (440, 270, 70, '#ff9a3c', .3 + flick(t)))
def scene(t):
    h = hud(); hot = AMBER
    if t < LEAN: im = lit(void(t), (.75,) * 3); phone(im, 'quiet', 320, 292, 1.7, t); cam = drift(t, 0, LEAN, (1.15, 320, 195), (1.35, 320, 200)); stamp(h, 320, 60, 'NEVER ASK', CORAL, t, T(0, 'never') - .1, -4, 'xl')
    elif t < HOW: im = lord(t); you(im, 'polite', 235, 330, 1.35, t); cam = drift(t, LEAN, HOW, (1.0, 320, 180), (1.5, 360, 190)); img(h, 'SOMEBODY POWERFUL')
    elif t < KNOWS: im = lord(t); im = shake(im, t, (396, 150, 446, 200), 1); cam = drift(t, HOW, KNOWS, (2.3, 420, 165), (2.9, 420, 160))
    elif t < LOSES: im = void(t); phone(im, 'beam', 320, 292, 1.7, t); cam = drift(t, KNOWS, LOSES, (1.3, 320, 198), (1.4, 320, 200))
    elif t < DONT: im = c7.king(t); cam = drift(t, LOSES, DONT, (2.0, 140, 175), (2.6, 140, 155)); stamp(h, 460, 70, '1399', CORAL, t, T(1, '1399') - .1, 5, 'xl')
    elif t < LAW: im = lord(t); you(im, 'shush', 235, 330, 1.35, t); cam = drift(t, DONT, LAW, (2.4, 235, 230), (2.6, 235, 228)); stamp(h, 520, 70, 'DO NOT ANSWER', CORAL, t, DONT + .1, -4, 'l')
    elif t < DAYS_:
        im = sheet(100, 14, 540, 420); text(im, 130, 78, 'TREASON', 'big', '#7a1f1f', 'lm', 0); lines(im, t, 130, 230, 510, 8, 13); a, b = T(2, 'compass') - .1, T(2, 'imagine') - .1; t > a and text(im, 130, 128, 'TO "COMPASS OR', 'xl', '#3a2a1c', 'lm', 0); t > b and text(im, 130, 162, 'IMAGINE" IT', 'xl', '#3a2a1c', 'lm', 0); cam = drift(t, LAW, DAYS_, (1.0, 320, 180), (1.1, 320, 170)); rec(h, 'THE LAW', 1351, 420); band(h)
    elif t < ARG: im = void(t); phone(im, 'hmm', 320, 292, 1.7, t); cam = drift(t, DAYS_, ARG, (1.2, 320, 195), (1.35, 320, 200)); stamp(h, 320, 60, 'IMAGINE = PLOT', AMBER, t, T(2, 'plot') - .1, -3, 'l')
    elif t < ASTRO: im = B('cell'); you(im, 'polite', 300, 330, 1.05, t); cam = drift(t, ARG, ASTRO, (1.4, 330, 210), (1.7, 320, 235))
    elif t < LIKELY: im = stars(t); cam = drift(t, ASTRO, LIKELY, (1.0, 320, 180), (1.5, 270, 190)); rec(h, 'ROGER BOLINGBROKE', 1441)
    elif t < HUNG: im = stars(t); cam = drift(t, LIKELY, HUNG, (2.0, 190, 270), (2.4, 200, 285))
    elif t < GOT: im = lit(stars(t), (.75, .7, .8)); cam = drift(t, HUNG, GOT, (2.2, 500, 190), (2.8, 512, 195)); score(h, t, HUNG + .8, "THE KING'S DEATH", 5, 0, 5)
    elif t < LOSE: im = void(t); you(im, 'polite', 250, 306, 1.5, t); phone(im, 'quiet', 420, 296, 1.3, t); cam = drift(t, GOT, LOSE, (1.05, 320, 188), (1.15, 320, 190))
    elif t < WIN: im = c7.king(t); cam = drift(t, LOSE, WIN, (2.4, 140, 155), (2.6, 140, 150)); tag(h, 26, 'LOSES', None, CORAL)
    elif t < HENRY: im = henry(t); cam = drift(t, WIN, HENRY, (2.6, 375, 175), (2.8, 375, 170)); tag(h, 26, 'WINS', None, MINT)
    elif t < CUST: im = henry(t); cam = drift(t, HENRY, CUST, (1.0, 320, 180), (1.6, 340, 200)); tag(h, 26, 'HENRY', 'EARL OF DERBY', AMBER)
    elif t < CANT: im = henry(t); cam = drift(t, CUST, CANT, (1.8, 330, 220), (2.1, 330, 225)); tag(h, 26, 'A CUSTOMER', None, MINT) if t > T(4, 'customer') - .1 else None
    elif t < SELL: im = void(t); you(im, 'shush', 320, 306, 1.7, t); cam = drift(t, CANT, SELL, (1.3, 320, 172), (1.45, 320, 168))
    elif t < DID: x = mix(130, 330, ease(t, SELL - .3, DID + .5)); im = void(t, '#b0305a'); you(im, 'carry', x, 306, 1.6, t); cam = (1.05, 320, 188); tag(h, 26, 'SELL HIM VELVET', None, MINT) if t > T(5, 'velvet') - .1 else None
    elif t < SUPP: im = c6.shop(t); cam = drift(t, DID, SUPP, (2.4, 545, 170), (2.6, 548, 165)); tag(h, 26, 'WHITTINGTON DID', None, AMBER, 220)
    elif t < FELL: im = henry(t); cam = drift(t, SUPP, FELL, (2.0, 260, 220), (1.5, 310, 200)); tag(h, 26, 'KING HENRY, LATER', None, AMBER) if t > T(6, 'king') - .1 else None
    elif t < BACK_: im = c7.king(t); im = lit(im, (.7, .7, .82)); cam = drift(t, FELL, BACK_, (1.9, 150, 190), (1.6, 190, 200)); stamp(h, 440, 70, 'OWES 1,000 MARKS', CORAL, t, T(6, 'thousand') - .1, 4, 'l')
    elif t < LENT: im = void(t, '#ffb03c'); item(im, PURSE, 320, 292, 3.4); cam = drift(t, BACK_, LENT, (1.05, 320, 188), (1.2, 320, 192)); stamp(h, 320, 56, 'PAID BACK', MINT, t, BACK_ + .3, -4, 'xl')
    elif t < THREE:
        im = void(t, '#ffb03c'); n = 2 if t > SON else 1; [item(im, PURSE, 320 + (k - (n - 1) / 2) * 190, 288, 2.8) for k in range(n)]; cam = drift(t, LENT, THREE, (1.0, 320, 185), (1.12, 320, 188)); [tag(h, 26, s, None, AMBER, 320 + (k - (n - 1) / 2) * 200) for k, s in enumerate(('LOAN: HENRY IV', 'LOAN: HENRY V')[:n])]
    elif t < NEVER: im = c6.shop(t); cam = drift(t, THREE, NEVER, (1.7, 480, 190), (1.9, 510, 180)); stamp(h, 200, 66, 'KINGS: 3', MINT, t, T(7, 'three') - .05, -4, 'xl')
    elif t < CLOTH: im = c6.shop(t); cam = drift(t, NEVER, CLOTH, (2.4, 548, 165), (2.8, 552, 158)); tag(h, 26, 'PREDICTIONS: 0', None, AMBER, 220)
    else: im = c6.shop(t); cam = drift(t, CLOTH, S.duration, (1.6, 400, 190), (1.0, 320, 180)); score(h, t, CLOTH + .3, 'SELLING CLOTH', 1, 5, 0)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
