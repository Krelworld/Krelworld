"""The part that is not trivia. No pig, no counter, no stamps, no sound effects: rooms, slow moves, and his father's published words."""
from common import *
S = Script(EP / 'c8', TAKE, gaps=[.9, .9, .9, 1.0, 1.0, 1.1], lead=1.0, tail=1.6, maxgap=.5); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
BORN, THATS, SOMET, DEC, NEXT, PUT, TOUR, BARNQ, DIED, AFTER, BRIDGE, SIT_, THEY = A(1), A(2), A(3), A(4), A(4, 'the', 1), A(4, 'he'), A(5), A(5, 'the', 1), A(5, 'isaac'), A(6), A(6, "he's"), A(6, "it's"), A(6, 'they')
CUTS = [0, BORN, THATS, SOMET, DEC, NEXT, PUT, TOUR, BARNQ, DIED, AFTER, BRIDGE, SIT_, THEY]
def fade(im, t, a, b=None, d=.7):
    """Each room arrives and leaves gently."""
    k = ease(t, a, a + d) * (1 - ease(t, b - d, b) if b else 1); return grade(im, (k, k, k)) if k < 1 else im
def hosp(t): im = lit(B('hospital'), (.92, .94, 1.), (106, 190, 80, '#ffd9a0', .22 + .02 * math.sin(t * 1.5)), (208, 190, 70, '#ffe2a8', .16)); twinkle(im, t, 185, 140, 235, 240, 7, 3, '#fff6c8', 3); return im
def creek(t, k=1.): return lit(B('creek'), (k, k, k), (320, 80, 200, '#ffd9a0', .12 + .02 * math.sin(t * .8)))
def plain(h, y, s, x=320): text(h, x, y, s, 'm', CREAM, 'mm', 2)
def scene(t):
    h = hud(); hot = CREAM
    if t < BORN: im = fade(barn(t, .6), t, -1, BORN); cam = drift(t, 0, BORN, (1.25, 320, 195), (1.35, 320, 198))
    elif t < THATS: im = fade(kitchen(t, .08), t, BORN, THATS); cam = drift(t, BORN, THATS, (1.0, 320, 180), (1.22, 330, 205)); t > T(1, 'isaac') - .1 and plain(h, 40, 'ISAAC. BORN 2011.')
    elif t < SOMET: im = fade(garage(t, .62, .3), t, THATS, SOMET); cam = drift(t, THATS, SOMET, (1.0, 320, 180), (1.2, 350, 195))
    elif t < DEC: im = fade(kitchen(t, .3), t, SOMET, DEC); notes(im, t, 330, 190, 4, '#fff2b0', 90, 120, .12); cam = drift(t, SOMET, DEC, (1.22, 330, 205), (1.4, 330, 215)); t > T(3, 'his') - .1 and plain(h, 40, 'HIS FATHER, TO TIME MAGAZINE')
    elif t < NEXT: im = fade(hosp(t), t, DEC, NEXT + 2); cam = drift(t, DEC, NEXT, (2.2, 350, 110), (2.0, 350, 115)); plain(h, 40, 'DECEMBER 2025')
    elif t < PUT: im = hosp(t); cam = drift(t, NEXT, PUT, (1.0, 320, 180), (1.25, 300, 200)); plain(h, 40, 'THE NEXT DAY. THE SAME HOSPITAL.') if t > T(4, 'at') - .1 else plain(h, 40, 'THE NEXT DAY')
    elif t < TOUR: im = fade(hosp(t), t, PUT - 2, TOUR); cam = drift(t, PUT, TOUR, (1.25, 300, 200), (1.7, 250, 215)); t > T(4, 'for', 1) - .1 and plain(h, 40, 'MORE THAN AN HOUR')
    elif t < BARNQ: im = fade(lit(B('theatre'), (.42, .44, .6), (321, 136, 110, '#ffe2a8', .08)), t, TOUR, BARNQ); cam = drift(t, TOUR, BARNQ, (1.1, 320, 190), (1.2, 320, 200))
    elif t < DIED: im = fade(barnin(t, .4), t, BARNQ, DIED); cam = drift(t, BARNQ, DIED, (1.0, 320, 180), (1.12, 320, 190))
    elif t < AFTER: im = fade(creek(t), t, DIED, None, 1.2); cam = drift(t, DIED, AFTER, (1.6, 330, 130), (1.9, 335, 80)); t > T(5, 'twenty-first') - .1 and plain(h, 40, '21 MAY 2026')
    elif t < BRIDGE: im = creek(t); cam = drift(t, AFTER, BRIDGE, (1.0, 320, 180), (1.1, 320, 190))
    elif t < SIT_: im = creek(t); cam = drift(t, BRIDGE, SIT_, (1.1, 320, 190), (1.9, 385, 245))
    elif t < THEY: im = creek(t); cam = drift(t, SIT_, THEY, (1.9, 385, 245), (2.1, 200, 240))
    else: im = creek(t); cam = drift(t, THEY, S.duration, (2.1, 200, 240), (2.6, 340, 62))
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
