from common import *
S = Script(EP / 'c5', TAKE, gaps=[.5, .6, .55, .6, .5, .6], lead=.35, tail=1.0, maxgap=.2); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
YOUNG, LATER, TAUGHT, SECOND, WAVES, TWELVE, DIDNT, SAID, MAMA, NOSHOW, THIRT, SOMETH, COULDNT, WISH, MADE = A(0, 'when'), A(0, 'later'), A(0, 'and'), A(0, 'and', 1), A(1), A(2), A(2, 'and', 1), A(2, "she's"), A(2, 'the'), A(3), A(4), A(4, 'something'), A(4, "she's"), A(5), A(6)
CUTS = [0, YOUNG, LATER, TAUGHT, SECOND, WAVES, TWELVE, DIDNT, SAID, MAMA, NOSHOW, THIRT, SOMETH, COULDNT, WISH, MADE]
def room(t): return lit(B('classroom'), (1., 1., 1.), (100, 120, 150, '#ffe2a8', .2))
def kitchen(t, warm=0.): return lit(B('kitchen'), (1., 1., 1.), (90, 110, 120, '#bfe0ff', .25), (320, 230, 110, '#ffd9a0', warm))
def studio(t, k=1.): return lit(B('studio'), (k, k, k), (421, 80, 90, '#fff2d8', .35 * k), (528, 130, 110, '#8dff6a', .12 * k))
GARISH = ['#ff3b3b', '#3bff6a', '#ffe93b', '#3b9bff', '#ff3bd8', '#ff993b']
def scene(t):
    h = hud(); hot = AMBER
    if t < YOUNG: im = room(t); cam = drift(t, 0, YOUNG, (1.0, 320, 180), (1.15, 330, 190)); fact(h, t, 11, T(0) - .1, 'A REAL TEACHER')
    elif t < LATER: im = room(t); cam = drift(t, YOUNG, LATER, (1.5, 320, 255), (1.9, 310, 262)); fact(h, t, 11, 0, 'A REAL TEACHER'); tag(h, 26, 'PRESCHOOL ASSISTANT', 'FIRST', AMBER, 430) if t > T(0, 'assistant') - .15 else None
    elif t < TAUGHT: im = void(t, '#ffd98a'); k = ease(t, LATER + .2, LATER + .4); item(im, DIPLOMA, 320, 300 - 14 * (1 - k), 2.4 * (.6 + .4 * k), -6); cam = drift(t, LATER, TAUGHT, (1.0, 320, 185), (1.1, 320, 192)); fact(h, t, 11, 0, 'A REAL TEACHER'); tag(h, 26, "MASTER'S DEGREE: ONE", 'MUSIC EDUCATION, N.Y.U.', AMBER, 430)
    elif t < SECOND: im = room(t); notes(im, t, 560, 200, 5, '#fff2b0', 80, 70); cam = drift(t, TAUGHT, SECOND, (1.6, 520, 215), (1.9, 545, 215)); fact(h, t, 11, 0, 'A REAL TEACHER'); tag(h, 26, 'MUSIC TEACHER', 'A PUBLIC SCHOOL IN NEW YORK', AMBER, 300)
    elif t < WAVES:
        im = void(t, '#ffd98a'); item(im, DIPLOMA, 240, 300, 2.2, -8); k = ease(t, T(0, 'second') - .1, T(0, 'second') + .15); k and item(im, DIPLOMA, 400, 300 - 14 * (1 - k), 2.2 * (.6 + .4 * k), 8)
        cam = drift(t, SECOND, WAVES, (1.0, 320, 185), (1.1, 320, 192)); fact(h, t, 11, 0, 'A REAL TEACHER'); tag(h, 26, "MASTER'S DEGREE: TWO", 'EARLY CHILDHOOD EDUCATION', AMBER, 430) if k else None
    elif t < TWELVE: im = void(t); item(im, DIPLOMA, 170, 300, 1.8, -8 + 6 * math.sin(t * 7)); item(im, DIPLOMA, 470, 300, 1.8, 8 - 6 * math.sin(t * 7)); stand(im, GRAD, 320, 300, 2.5, 1, 1, False, 5 * math.sin(t * 7)); cam = drift(t, WAVES, TWELVE, (1.0, 320, 185), (1.15, 320, 195)); fact(h, t, 11, 0, 'A REAL TEACHER'); tag(h, 26, 'TWO DEGREES, WAVING', None, MINT, 430) if t > T(1, "that's") - .1 else None
    elif t < DIDNT: im = kitchen(t); cam = drift(t, TWELVE, DIDNT, (1.0, 320, 180), (1.15, 320, 195)); fact(h, t, 12, T(2) - .1, 'HER SON'); tag(h, 26, '2018', None, AMBER, 430) if t > T(2, 'in') - .1 else None
    elif t < SAID: im = kitchen(t); cam = drift(t, DIDNT, SAID, (1.4, 320, 225), (1.8, 322, 240)); fact(h, t, 12, 0, 'HER SON'); tag(h, 26, 'A SPEECH DELAY', None, BLUE, 430) if t > T(2, 'speech') - .15 else None
    elif t < MAMA:
        im = frost(kitchen(t), .55); cam = drift(t, SAID, MAMA, (1.8, 322, 240), (1.9, 322, 242)); fact(h, t, 12, 0, 'HER SON'); m = round(32 * ease(t, T(2, 'first') - .2, T(2, 'months'))); big(h, 140, f'{m} MONTH' + 'S' * (m != 1), CREAM, 'big'); m == 32 and note(h, 196, 'TWO YEARS AND EIGHT MONTHS', MINT); note(h, 172, 'BEFORE THE FIRST WORD'); said(h, 'AS SHE HAS TOLD IT')
    elif t < NOSHOW: im = kitchen(t, .35 * ease(t, MAMA, MAMA + .8)); cam = drift(t, MAMA, NOSHOW, (1.9, 322, 242), (1.6, 322, 232)); fact(h, t, 12, 0, 'HER SON'); a = T(2, 'mama') - .12; t > a and big(h, 120, 'MAMA', MINT, 'huge'); said(h, 'AS SHE HAS TOLD IT'); hot = MINT
    elif t < THIRT: im = kitchen(t, .2); cam = drift(t, NOSHOW, THIRT, (1.6, 322, 232), (1.3, 320, 215)); fact(h, t, 12, 0, 'HER SON'); tag(h, 26, 'NOT SHOWN', "HE DIDN'T ASK TO BE IN THIS", AMBER, 430)
    elif t < COULDNT:
        c = GARISH[int(t * 7) % 6]; im = lounge(t, 1.5, c); screen(im, c); cam = drift(t, THIRT, COULDNT, (1.1, 330, 180), (1.35, 380, 165)); fact(h, t, 13, T(4) - .1, 'THE SEARCH'); L = [(T(4, 'something') - .1, 'SLOW'), (T(4, 'a', 1) - .1, 'A REAL PERSON'), (T(4, 'somebody') - .1, 'ASKS A QUESTION'), (T(4, 'and') - .1, 'AND THEN STOPS')]
        if t > L[0][0]: plate(h, 40, 70, 232, 186, AMBER); text(h, 136, 84, 'WANTED', 's', AMBER, 'mm', 0); [t > a and text(h, 56, 108 + 22 * i, s, 'm', CREAM, 'lm', 1) for i, (a, s) in enumerate(L)]
    elif t < WISH: im = lounge(t, 0., dawn=.8); screen(im, '#10121f'); cam = drift(t, COULDNT, WISH, (1.35, 380, 165), (1.5, 400, 155)); fact(h, t, 13, 0, 'THE SEARCH'); stamp(h, 320, 200, 'NOT FOUND', CORAL, t, T(4, "couldn't") - .1, -4, 'xl'); said(h, 'AS SHE HAS SAID')
    elif t < MADE: im = kitchen(t, .25); cam = drift(t, WISH, MADE, (1.2, 300, 200), (1.45, 315, 225)); fact(h, t, 13, 0, 'THE SEARCH'); said(h); hot = MINT if t > T(5, 'a') - .1 else AMBER
    else: k = ease(t, MADE + .3, MADE + 1.3); im = studio(t, .3 + .7 * k); cam = drift(t, MADE, S.duration, (1.0, 320, 180), (1.2, 400, 170)); fact(h, t, 13, 0, 'THE SEARCH'); tag(h, 26, 'SO SHE MADE IT', None, MINT, 300) if t > T(6, 'made') - .1 else None
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
