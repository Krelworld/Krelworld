from common import *
S = Script(EP / 'c2', TAKE, gaps=[.55, .55, .55, .45], lead=.35, tail=.9, maxgap=.2); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
NAME, BORN, BIDD, GREW, MOTHER, TWO_, QUOTE, THREE, REP, STAR, CAREERS, FOUR, UNI, NY, PLAN, EVEN = A(0, 'her'), A(0, 'she'), A(0, 'in', 1), A(0, 'she', 1), A(0, 'her', 1), A(1), A(1, 'and'), A(2), A(2, "it's"), A(2, 'who'), A(2, 'so'), A(3), A(3, 'she', 2), A(3, 'and', 1), A(4), A(4, 'so')
CUTS = [0, NAME, BIDD, GREW, MOTHER, TWO_, QUOTE, THREE, REP, STAR, CAREERS, FOUR, UNI, NY, PLAN, EVEN]
def town(t, k=1.): im = lit(B('maine'), (k, k, k * 1.03), (363, 195, 60, '#ffcf6a', .25 + flick(t)), (429, 240, 50, '#ffe2a8', .2)); motes(im, t, 40, '#e8f0ff', 0, 360, -14, 12); return im
def hall(t, two=False): return lit(B('annie'), (.9, .9, 1.), (293, 150, 80, '#ffe2a8', .5 + .03 * math.sin(t * 3)), *(((400, 160, 60, '#ffb0dc', .5),) if two else ()))
def scene(t):
    h = hud(); hot = AMBER
    if t < BIDD:
        im = void(t); pig(im, 'point', 130, 300, 2.4, t); cam = drift(t, 0, BIDD, (1.0, 320, 185), (1.1, 330, 190)); fact(h, t, 1, T(0) - .1, 'HER NAME')
        if t > NAME: big(h, 130, 'RACHEL ACCURSO', CREAM, 'big', 410)
        if t > BORN: note(h, 164, 'BORN RACHEL GRIFFIN, 1982', CREAM, 410)
    elif t < GREW: im = town(t); cam = drift(t, BIDD, GREW, (1.0, 320, 180), (1.2, 330, 170)); tag(h, 26, 'BIDDEFORD, MAINE', '1982', AMBER); fact(h, t, 1, 0)
    elif t < MOTHER: im = town(t); cam = drift(t, GREW, MOTHER, (1.6, 180, 150), (2.0, 150, 135)); tag(h, 26, 'SANFORD', 'A MILL TOWN', AMBER, 420); fact(h, t, 1, 0)
    elif t < TWO_: im = town(t); cam = drift(t, MOTHER, TWO_, (2.0, 380, 215), (2.5, 365, 200)); tag(h, 26, 'ONE MOTHER', 'TWO DAUGHTERS', AMBER); fact(h, t, 1, 0)
    elif t < QUOTE: im = town(t); notes(im, t, 363, 185, 6, '#fff2b0', 60, 40); cam = drift(t, TWO_, QUOTE, (2.5, 365, 200), (3.0, 365, 180)); fact(h, t, 2, T(1) - .1, 'MUSIC IN HER HEAD'); tag(h, 26, 'AGE 5', None, AMBER, 480) if t > T(1, 'five') - .15 else None
    elif t < THREE: im = void(t, '#ffd98a'); pig(im, 'sing', 320, 300, 2.6, t); notes(im, t, 400, 230, 6, '#fff2b0', 120, 110); cam = drift(t, QUOTE, THREE, (1.0, 320, 185), (1.15, 325, 195)); fact(h, t, 2, 0, 'MUSIC IN HER HEAD'); said(h); hot = MINT
    elif t < REP: im = hall(t); cam = drift(t, THREE, REP, (1.0, 320, 180), (1.3, 300, 185)); fact(h, t, 3, T(2) - .1, 'ANNIE'); tag(h, 26, 'SOUTH PORTLAND, MAINE', 'A COMMUNITY THEATRE', AMBER, 400) if t > T(2, 'at') - .1 else None
    elif t < STAR: im = hall(t, t > T(2, 'another') - .1); cam = drift(t, REP, STAR, (1.5, 330, 175), (1.8, 345, 170)); fact(h, t, 3, 0, 'ANNIE'); tag(h, 26, 'ANNA KENDRICK', 'REPORTED: ALSO IN IT', AMBER, 400) if t > T(2, 'called') - .1 else note(h, 18, 'AS REPORTED', CREAM, 540)
    elif t < CAREERS: im = lit(B('soundstage'), (1., 1., 1.), (340, 180, 140, '#fff2c8', .2)); cam = drift(t, STAR, CAREERS, (1.1, 330, 185), (1.35, 340, 190)); fact(h, t, 3, 0, 'ANNIE'); tag(h, 26, 'FILM STAR', None, AMBER, 400)
    elif t < FOUR: im = hall(t, True); cam = drift(t, CAREERS, FOUR, (1.9, 300, 190), (2.3, 295, 195)); fact(h, t, 3, 0, 'ANNIE'); stamp(h, 320, 80, 'TWO CAREERS', MINT, t, T(2, 'two') - .1, -4, 'xl'); note(h, 122, 'ONE ORPHANAGE') if t > T(2, 'one') - .1 else None
    elif t < UNI:
        im = lit(B('classroom'), (1., 1., 1.), (100, 120, 150, '#ffe2a8', .2)); a = T(3, 'flute') - .2; k = ease(t, a, a + .2); notes(im, t, 330, 200, 5, '#fff2b0', 90, 200); k and item(im, FLUTE, 330, 280, 1.7 * k, -32 + 4 * math.sin(t * 3))
        cam = drift(t, FOUR, UNI, (1.0, 320, 180), (1.3, 340, 205)); fact(h, t, 4, T(3) - .1, 'CHOIR. FLUTE.')
    elif t < NY: im = town(t, .8); cam = drift(t, UNI, NY, (1.2, 330, 170), (1.0, 320, 180)); fact(h, t, 4, 0, 'CHOIR. FLUTE.'); tag(h, 26, 'UNIVERSITY OF SOUTHERN MAINE', None, AMBER, 400)
    elif t < PLAN: im = lit(B('flat'), (1., 1., 1.), (280, 60, 100, '#ffcf6a', .3 + flick(t))); cam = drift(t, NY, PLAN, (1.0, 320, 180), (1.25, 300, 185)); fact(h, t, 4, 0, 'CHOIR. FLUTE.'); tag(h, 26, 'NEW YORK', 'TO WRITE SONGS', AMBER, 400)
    elif t < EVEN: im = lit(B('flat'), (1., 1., 1.), (280, 60, 100, '#ffcf6a', .3 + flick(t))); cam = drift(t, PLAN, EVEN, (1.5, 270, 190), (1.9, 255, 190)); fact(h, t, 4, 0); tag(h, 26, 'NANNY', 'THE PLAN FOR THE RENT', AMBER, 400) if t > T(4, 'nanny') - .15 else tag(h, 26, 'THE PLAN FOR THE RENT', None, AMBER, 400)
    else: im = lounge(t); pig(im, 'sit', 196, 262, 1.7, t); cam = drift(t, EVEN, S.duration, (1.1, 310, 200), (1.4, 330, 225)); fact(h, t, 4, 0); tag(h, 26, "OTHER PEOPLE'S CHILDREN", 'EVEN THEN', AMBER, 400) if t > T(4, 'other') - .15 else None
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
