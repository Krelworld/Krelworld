from common import *
S = Script(EP / 'c2', TAKE, gaps=[.55, .55, .45], lead=.35, tail=.9, maxgap=.2); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
SHOP, STUD, CARDS, TWO, CUST, TALK, MAY, THREE, MADE, ABOUT, STILL, TIME_ = A(0, "that's"), A(0, "he'd"), A(0, 'so'), A(1), A(1, 'the'), A(1, 'daniel'), A(1, 'it'), A(2), A(2, 'he'), A(2, "it's"), A(2, "it's", 1), A(3)
CUTS = [0, SHOP, STUD, CARDS, TWO, CUST, TALK, MAY, THREE, MADE, ABOUT, STILL, TIME_]
GIFTS = [('camera', 'A CAMERA'), ('editing', 'AN EDITING COURSE'), ('some', 'SOME TIME')]
def scene(t):
    h = hud(); hot = AMBER
    if t < SHOP: im = store(t); cam = drift(t, 0, SHOP, (1.0, 320, 180), (1.2, 330, 195)); fact(h, t, 1, T(0) - .1, 'THE SHOP'); lab(h, 'DANIEL COLEMAN', None, AMBER) if t > T(0, 'daniel') - .15 else None
    elif t < STUD: im = store(t); cam = drift(t, SHOP, STUD, (1.4, 200, 150), (1.5, 420, 150)); fact(h, t, 1, 0, 'THE SHOP'); lab(h, 'HOME IMPROVEMENT', None, AMBER) if t < T(0, 'in', 1) - .1 else lab(h, 'HOME IMPROVEMENT', 'CHARLOTTE, NORTH CAROLINA', AMBER)
    elif t < CARDS: im = void(t, '#ffd98a'); k = ease(t, STUD + .1, STUD + .3); item(im, DIPLOMA, 320, 300 - 14 * (1 - k), 2.4 * (.6 + .4 * k), -6); cam = drift(t, STUD, CARDS, (1.0, 320, 185), (1.1, 320, 195)); fact(h, t, 1, 0, 'THE SHOP'); lab(h, 'MARKETING', "HE'D STUDIED", AMBER)
    elif t < TWO:
        im = store(t); a = T(0, 'business') - .2
        for i in range(5): k = ease(t, a + .22 * i, a + .22 * i + .2); k and item(im, CARD, 250 + 46 * i, 262 - 10 * (1 - k) - 3 * math.sin(t * 3 + i), .9, -20 + 10 * i)
        cam = drift(t, CARDS, TWO, (1.5, 330, 220), (1.8, 340, 228)); fact(h, t, 1, 0, 'THE SHOP'); lab(h, 'HIS OWN CARDS', None, AMBER) if t < T(0, 'handed') - .1 else lab(h, 'HIS OWN CARDS', 'HANDED TO CUSTOMERS', AMBER)
    elif t < CUST: im = store(t); sh = 2.5 * math.sin(t * 50) * (T(1, 'mixed') - .1 < t < T(1, 'for')); cam = drift(t, TWO, CUST, (2.0, 425 + sh, 215), (2.5, 428 + sh, 212)); fact(h, t, 2, T(1) - .1, 'THE PAINT'); lab(h, '2010', None, AMBER) if t > T(1, '2010') - .15 else None
    elif t < TALK: im = store(t); cam = drift(t, CUST, TALK, (1.4, 330, 200), (1.2, 320, 185)); fact(h, t, 2, 0, 'THE PAINT'); lab(h, 'THE CUSTOMER', None, AMBER) if t < T(1, 'director') - .15 else lab(h, 'A DIRECTOR', 'FROM HEAD OFFICE', AMBER)
    elif t < MAY: im = void(t, '#ffd98a'); item(im, CARD, 320, 250, 3., -5 + 2 * math.sin(t * 1.5)); cam = drift(t, TALK, MAY, (1.0, 320, 185), (1.1, 320, 190)); fact(h, t, 2, 0, 'THE PAINT'); stamp(h, 320, 150, 'HIRED', MINT, t, T(1, 'job') - .05, -5, 'xl'); lab(h, 'A JOB IN MARKETING', None, MINT) if t > T(1, 'marketing') - .2 else None
    elif t < THREE: im = void(t, '#ffd98a'); item(im, CARD, 400, 250, 2.6, 6 * math.sin(t * 1.3)); pig(im, 'specs', 200, 300, 2.4, t); cam = drift(t, MAY, THREE, (1.0, 320, 185), (1.12, 330, 195)); fact(h, t, 2, 0, 'THE PAINT'); lab(h, 'IT WORKED', 'A BUSINESS CARD', GO) if t > T(1, 'worked') - .3 else None
    elif t < MADE:
        im = void(t, '#9fd8ff'); k = ease(t, T(2, 'camera') - .3, T(2, 'camera') - .1); k and item(im, CAMERA, 200, 300 - 14 * (1 - k), 2.6, 0); cam = drift(t, THREE, MADE, (1.0, 320, 185), (1.08, 320, 190)); fact(h, t, 3, T(2) - .1, 'THE WALL'); lab(h, '2017', 'FROM HIS BOSS', AMBER) if t > T(2, '2017') - .15 else None
        [text(h, 330, 140 + 36 * i, s, 'l', CREAM, 'lm', 2) for i, (w, s) in enumerate(GIFTS) if t > T(2, w) - .15]
    elif t < ABOUT: im = accent(t); cam = drift(t, MADE, ABOUT, (1.0, 320, 180), (1.2, 300, 190)); fact(h, t, 3, 0, 'THE WALL'); lab(h, 'THE WALL', 'A SERIES', AMBER) if t > T(2, 'called') - .1 else None
    elif t < STILL: im = accent(t); y = 150 + 60 * math.sin(t * 2.4); item(im, ROLLER, 150, y + 40, 1.6, -20); cam = drift(t, ABOUT, STILL, (1.5, 180, 170), (1.7, 160, 165)); fact(h, t, 3, 0, 'THE WALL'); lab(h, 'ONE WALL', None, AMBER) if t < T(2, 'different') - .15 else lab(h, 'ONE WALL', 'A DIFFERENT COLOUR', AMBER)
    elif t < TIME_: im = lounge(t, 1.2); d = screen(im, '#efe6cf'); d.rectangle((TV[0], TV[1], TV[0] + 52, TV[3]), fill='#1f8f96'); cam = drift(t, STILL, TIME_, (1.3, 400, 150), (1.8, 450, 105)); fact(h, t, 3, 0, 'THE WALL'); lab(h, 'STILL ONLINE', "THE COMPANY'S CHANNEL", AMBER, 300, 240)
    else: im = accent(t); pig(im, 'stand', 330, 322, 1.6, t, True); cam = drift(t, TIME_, S.duration, (1.1, 300, 190), (1.3, 260, 200)); fact(h, t, 3, 0, 'THE WALL'); said(h, 'AS TIME DESCRIBES IT'); lines(h, 100, [(T(3, 'upbeat') - .1, 'UPBEAT.'), (T(3, 'extremely') - .1, 'EXTREMELY WARM.'), (T(3, 'about') - .1, 'ABOUT A WALL.')], t, CREAM, 'xl', 40, 440)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
