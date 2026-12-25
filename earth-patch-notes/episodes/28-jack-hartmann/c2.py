from common import *
S = Script(EP / 'c2', TAKE, gaps=[.6, .6], lead=.4, tail=1.0, maxgap=.26); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
CRUSH, WRITE, DUO, ADDS = A(0, 'he'), A(0, 'he', 1), A(0, 'and', 1), A(0, 'adds') - .25
TWO, NO1, WANT, WHEN, BETTER = A(1), A(1, 'he', 1), A(1, 'he', 2), A(1, 'when'), A(1, 'there', 1)
THREE, PLAYED, INF, ALL, POP = A(2), A(2, 'he'), A(2, 'his'), A(2, 'all'), A(2, 'the', 5)
CUTS = [0, CRUSH, WRITE, DUO, ADDS, TWO, NO1, WANT, WHEN, BETTER, THREE, PLAYED, INF, ALL, POP]
NAMES_ = [('elvis', 'ELVIS'), ('beatles', 'THE BEATLES'), ('beach', 'THE BEACH BOYS'), ('fabian', 'FABIAN'), ('frankie', 'FRANKIE AVALON'), ('man', 'BOBBY DARIN')]
def scene(t):
    h = hud(); hot = AMBER
    if t < CRUSH: im = bedroom(t); cam = drift(t, 0, CRUSH, (1.5, 200, 220), (1.2, 260, 200)); fact(h, t, 1, T(0) - .1, 'THE PLAN'); lab(h, 'A PLAN', 'AS A YOUNG MAN, HE HAD', AMBER) if t > T(0, 'as') - .1 else None
    elif t < WRITE: im = frost(bedroom(t), .5); cam = drift(t, CRUSH, WRITE, (1.6, 390, 280), (1.75, 395, 285)); fact(h, t, 1, 0, 'THE PLAN'); said(h); quote(h, 130, [(T(0, 'a', 2) - .1, 'A LITTLE BIT OF A CRUSH'), (T(0, 'on') - .1, 'ON KAREN CARPENTER')], t, CREAM, 'xl', 46)
    elif t < DUO: n = sum(t > T(0, w, k) - .12 for w, k in (('write', 0), ('she', 0), ('meet', 0), ('marry', 0))); im = plan(t, n); cam = drift(t, WRITE, DUO, (1.0, 320, 180), (1.08, 320, 175)); fact(h, t, 1, 0, 'THE PLAN')
    elif t < ADDS: im = void(t, PINK); item(im, RECORD, 320, 290, 2.4, t * 200 % 360); twinkle(im, t, 220, 100, 420, 280, 9); cam = drift(t, DUO, ADDS, (1.0, 320, 185), (1.08, 320, 188)); fact(h, t, 1, 0, 'THE PLAN'); t > T(0, 'the', 1) - .1 and lab(h, 'OF THE WORLD', 'THE SONGWRITING DUO', GO, 320, 40)
    elif t < TWO: im = frost(plan(t, 4), .45); cam = drift(t, ADDS, TWO, (1.08, 320, 175), (1.14, 320, 172)); said(h, 'HE ADDS'); quote(h, 150, [(T(0, 'of', 2) - .1, 'OF COURSE, THAT WAS'), (T(0, 'before') - .1, 'BEFORE I MET MY WIFE.')], t, CREAM, 'l', 36)
    elif t < NO1: im = golf(t); cam = drift(t, TWO, NO1, (1.0, 320, 180), (1.15, 300, 190)); fact(h, t, 2, T(1) - .1, 'GOLF'); lab(h, 'FOR GOLF', 'HE CAME TO FLORIDA', AMBER) if t > T(1, 'he') - .1 else None
    elif t < WANT: im = frost(golf(t), .5); item(im, CUP, 470, 300, 2.2, 0); cam = drift(t, NO1, WANT, (1.0, 320, 180), (1.06, 320, 184)); fact(h, t, 2, 0, 'GOLF'); big(h, 130, 'No. 1', GO, 'huge', 250); text(h, 250, 196, 'ON HIS HIGH SCHOOL TEAM', 'm', CREAM, 'mm', 2); t > T(1, 'in') - .1 and note(h, 216, 'NEW YORK', CREAM, 250)
    elif t < WHEN: im = golf(t); cam = drift(t, WANT, WHEN, (1.2, 300, 180), (2.2, 240, 165)); fact(h, t, 2, 0, 'GOLF'); lab(h, 'UNIVERSITY OF FLORIDA', 'THE TOP GOLF COLLEGE, AT THE TIME', AMBER) if t > T(1, 'which') - .1 else lab(h, 'THE TOP GOLF COLLEGE', 'HE WANTED', AMBER)
    elif t < BETTER: im = golf(t); pig(im, 'stand', 250, 300, 1.4, t); item(im, GOLF, 330, 302, 1.3, 0); cam = drift(t, WHEN, BETTER, (1.3, 290, 230), (1.4, 290, 235)); fact(h, t, 2, 0, 'GOLF'); said(h); lab(h, 'THE REALITY WAS...', None, AMBER, 320, 60) if t > T(1, 'the', 5) - .1 else None
    elif t < THREE: im = golf(t); pig(im, 'shock', 250, 300, 1.4, t); item(im, GOLF, 330, 302, 1.3, 0); cam = drift(t, BETTER, THREE, (1.4, 290, 235), (1.6, 280, 245)); fact(h, t, 2, 0, 'GOLF'); stamp(h, 320, 90, 'WAY BETTER THAN HIM', CORAL, t, T(1, 'way') - .05, -4, 'xl')
    elif t < PLAYED: im = bedroom(t); cam = drift(t, THREE, PLAYED, (1.3, 260, 200), (2.0, 160, 215)); fact(h, t, 3, T(2) - .1, 'THE GUITAR'); lab(h, 'THE GUITAR', 'SO:', AMBER) if t > T(2, 'so') - .1 else None
    elif t < INF: im = void(t, '#ffd98a'); item(im, GUITAR, 450, 320, 2.0, 3 * math.sin(t * 2)); cam = drift(t, PLAYED, INF, (1.0, 320, 185), (1.06, 320, 188)); fact(h, t, 3, 0, 'THE GUITAR'); big(h, 130, '10', GO, 'huge', 230); text(h, 230, 196, 'YEARS OLD', 'l', CREAM, 'mm', 2); t > T(2, 'taught') - .1 and note(h, 218, 'SELF-TAUGHT', CREAM, 230)
    elif t < ALL:
        im = frost(bedroom(t), .4); cam = drift(t, INF, ALL, (1.3, 380, 270), (1.45, 385, 275)); fact(h, t, 3, 0, 'THE GUITAR'); plate(h, 96, 70, 544, 262, AMBER); text(h, 320, 88, 'HIS INFLUENCES', 'm', CREAM, 'mm', 0)
        for i, (w, s) in enumerate(NAMES_):
            if t > T(2, w) - .15: text(h, 208 + 224 * (i % 2), 134 + 46 * (i // 2), s, 'l', (GO, PINK, SKY, MINT, AMBER, CREAM)[i], 'mm', 0)
    elif t < POP: im = void(t, SKY); pig(im, 'strum', 320, 296, 2.3, t); notes(im, t, 400, 180, 5); cam = drift(t, ALL, POP, (1.0, 320, 185), (1.08, 320, 190)); fact(h, t, 3, 0, 'THE GUITAR'); said(h); quote(h, 60, [(T(2, 'all') - .1, 'ALL THOSE GUYS WERE COOL.')], t, CREAM, 'l')
    else:
        im = void(t, GO); cam = drift(t, POP, S.duration, (1.0, 320, 180), (1.05, 320, 180))
        for i, (a, s, big_, small) in enumerate(((POP, RECORD, 'A HIT', 'THE POP STAR PLAN'), (T(2, 'the', 6) - .16, GOLF, 'A TALENT', 'THE GOLF'), (T(2, 'the', 7) - .16, GUITAR, 'A GUITAR', 'THE GUITAR'))):
            if t > a: x = 130 + 190 * i; item(im, s, x, 250, 1.5 if s is not RECORD else 1.2, 0); text(h, x, 76, small, 's', CREAM, 'mm', 2); text(h, x, 100, 'NEEDED:', 's', '#b8c4ea', 'mm', 2); text(h, x, 278, big_, 'l', (PINK, SKY, GO)[i], 'mm', 2)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
