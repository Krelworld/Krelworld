from common import *
S = Script(EP / 'c1', TAKE, gaps=[.45, .5, .5, .7], lead=.3, tail=1.5, maxgap=.2); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
WHO, VID, QUITE, SONGS, VOICE, SLEEP, BUSY, TWO, HUSB, PUP, WHY, NOT, HERE, WONT, REAL, PIG_ = A(0, "who's"), A(1), A(1, 'quite'), A(2), A(2, 'you', 1), A(2, "you've"), A(2, 'but'), A(2, 'so', 1), A(2, 'or'), A(2, 'to'), A(2, 'or', 1), A(2, 'it', 1), A(3), A(3, 'we'), A(3, "she's"), A(4)
CUTS = [0, WHO, VID, QUITE, SONGS, SLEEP, BUSY, TWO, HUSB, PUP, WHY, NOT, HERE, WONT, REAL, PIG_]
def stage(t, spot=1.): im = lit(B('stage'), (.78, .8, .9), (320, 255, 110, '#ffe2a8', .7 * spot + .03 * math.sin(t * 3))); motes(im, t, 30, '#ffe9b8', 80, 270, 5, 8); return im
def scene(t):
    h = hud(); hot = AMBER
    if t < WHO: im = lit(B('rail'), (1., 1., 1.), (300, 60, 150, '#ffb0dc', .25)); cam = drift(t, 0, WHO, (2.3, 150, 70), (2.3, 330, 74))
    elif t < VID: im = lounge(t); cam = drift(t, WHO, VID, (1.0, 320, 180), (1.25, 400, 150)); tag(h, 26, 'YOUR LIVING ROOM', None, AMBER)
    elif t < QUITE: im = frost(lounge(t), .5); cam = drift(t, VID, QUITE, (1.25, 400, 150), (1.35, 410, 145)); k = ease(t, T(1, 'more') - .2, T(1, 'billion')); big(h, 120, f'{17 * k:.0f}', PINK, 'huge'); big(h, 186, 'BILLION VIEWS', CREAM, 'big'); note(h, 216, 'AND COUNTING')
    elif t < SONGS: im = lounge(t, 1.3, dawn=.7); cam = drift(t, QUITE, SONGS, (1.05, 320, 185), (1.15, 330, 190)); tag(h, 26, '05:47', 'YOUR HOUSE', AMBER)
    elif t < SLEEP: im = lounge(t, 1.2); notes(im, t, 460, 120, 7, '#fff2b0', 90, 130); cam = drift(t, SONGS, SLEEP, (1.3, 420, 150), (1.5, 440, 140)); tag(h, 26, 'THE SONGS' if t < VOICE else 'THE VOICE', None, AMBER)
    elif t < BUSY: im = lounge(t, 1.6, '#b9a0ff', .42); notes(im, t, 460, 120, 5, '#c9b8ff', 90, 130, .2); cam = drift(t, SLEEP, BUSY, (1.1, 300, 200), (1.2, 290, 210)); tag(h, 26, 'ALSO AT 3 A.M.', None, BLUE)
    elif t < TWO: im = lit(B('kitchen'), (1., 1., 1.), (90, 110, 120, '#bfe0ff', .25)); cam = drift(t, BUSY, TWO, (1.2, 300, 200), (1.4, 280, 215)); tag(h, 26, 'YOU: BUSY', None, AMBER)
    elif t < HUSB:
        im = void(t, '#ffd98a'); a = TWO + .15
        for i, x in enumerate((240, 400)): k = ease(t, a + .25 * i, a + .25 * i + .2); k and item(im, DIPLOMA, x, 300 - 14 * (1 - k), 2.2 * (.6 + .4 * k), -8 + 16 * i)
        cam = drift(t, TWO, HUSB, (1.0, 320, 185), (1.12, 320, 195)); t > a and tag(h, 26, "TWO MASTER'S DEGREES", None, AMBER)
    elif t < PUP: im = lit(B('orchpit'), (1., 1., 1.), (320, 70, 160, '#ffcf6a', .25 + flick(t))); cam = drift(t, HUSB, PUP, (1.0, 320, 180), (1.5, 330, 120)); tag(h, 26, 'A BROADWAY SHOW', None, AMBER)
    elif t < WHY: im = void(t, '#8fd0ff'); k = ease(t, PUP, PUP + .3); sock(im, 320, 440 - 62 * k, 2.3, t); cam = drift(t, PUP, WHY, (1.0, 320, 190), (1.12, 320, 200)); tag(h, 26, 'A PUPPET', None, AMBER)
    elif t < HERE: im = void(t); item(im, BAND, 320, 258, 2.3 + .4 * ease(t, NOT, HERE), 6 * math.sin(t * 1.4)); cam = drift(t, WHY, HERE, (1.0, 320, 185), (1.15, 320, 195)); tag(h, 26, 'THE HEADBAND', None, PINK); stamp(h, 320, 282, 'NOT WHY YOU THINK', CORAL, t, T(2, 'reason') - .1, -4, 'xl')
    elif t < WONT: im = void(t); k = ease(t, HERE + .2, T(3, 'things')); big(h, 130, f'{max(1, round(25 * k))}', PINK, 'huge'); big(h, 196, 'THINGS ABOUT MS RACHEL', CREAM, 'big'); cam = (1.0, 320, 180); note(h, 226, 'FOR THE ADULTS IN THE ROOM') if t > T(3, 'about') else None
    elif t < REAL: im = stage(t); cam = drift(t, WONT, REAL, (1.1, 320, 200), (1.3, 320, 215)); tag(h, 26, 'NOT SHOWN', None, CORAL) if t < T(3, 'or') - .1 else tag(h, 26, 'NOT SHOWN. NOT IMITATED.', None, CORAL)
    elif t < PIG_: im = stage(t, .8); cam = drift(t, REAL, PIG_, (1.3, 320, 215), (1.5, 320, 225)); tag(h, 26, 'A REAL PERSON', 'NOT OURS TO DRAW', AMBER)
    else:
        im = lounge(t); a = T(4, 'pig') - .12; k = ease(t, a, a + .18); k and pig(im, 'sit' if t < a + .9 else 'wave', 196, 262, 1.7 * (.5 + .5 * k), t); cam = drift(t, PIG_, S.duration, (1.15, 300, 200), (1.7, 220, 225)); t > a and tag(h, 26, 'A PIG', 'YOUR HOST', PINK)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
