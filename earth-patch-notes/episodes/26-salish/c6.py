from common import *
S = Script(EP / 'c6', TAKE, gaps=[.6, .6, .5], lead=.4, tail=1.1, maxgap=.26); T = S.at; CAPS = S.captions(46); _i = next(i for i, c in enumerate(CAPS) if c[0][0] == 'You' and c[-1][0] == 'bought,'); _j = CAPS[_i] + CAPS[_i + 1]; CAPS[_i:_i + 2] = [_j[:5], _j[5:]]; A = lambda i, w=None, k=0: T(i, w, k) - .16
IN25, BY, SLIME, IN26 = A(0, 'in', 1), A(0, 'by'), A(0, "that's"), A(0, 'in', 3)
SEVT, SODOES, WHILE, TIMER = A(1), A(1, 'so'), A(1, 'while'), A(1, 'time')
EIGHT, AUG, ITS, CHIPS_, MILK_, KIDS = A(2), A(2, 'in'), A(2, "it's"), A(2, 'then'), A(2, 'and', 1), A(2, "it's", 1)
PLUSH_, SOLD, YOU, THIS = A(3), A(3, "they're"), A(3, 'you'), A(3, 'this')
CUTS = [0, IN25, BY, SLIME, IN26, SEVT, SODOES, WHILE, TIMER, EIGHT, AUG, ITS, CHIPS_, MILK_, KIDS, PLUSH_, SOLD, YOU, THIS]
def cups(t, n, k=1.):
    im = stage(t, k); a = T(0, 'won') - .15; q = ease(t, a, a + .25); q and item(im, CUP, 270 if n > 1 else 320, 268 - 14 * (1 - q), 1.9)
    if n > 1: b = T(0, 'won', 1) - .15; q = ease(t, b, b + .25); q and item(im, CUP, 380, 268 - 14 * (1 - q), 1.9)
    confetti(im, t, 34); return im
def tray(t, n):
    im = void(t, '#ffb060'); d = ImageDraw.Draw(im); d.rounded_rectangle((126, 246, 522, 300), 10, fill='#05060f'); d.rounded_rectangle((120, 238, 516, 292), 10, fill='#8a5a3a', outline='#05060f', width=2)
    for i, (s, x, z, a) in enumerate(((QUES, 220, 2.4, ITS), (CHIPS, 350, 2.1, CHIPS_), (MILK, 450, 2.1, MILK_))[:n]): k = ease(t, a + .1, a + .3); k and item(im, s, x, 276 - 14 * (1 - k), z * (.7 + .3 * k), 2 * math.sin(t * 2 + i))
    return im
def scene(t):
    h = hud(); hot = AMBER
    if t < IN25: im = cups(t, 1); cam = drift(t, 0, IN25, (1.0, 320, 180), (1.4, 320, 210)); fact(h, t, 16, T(0) - .1, 'PRIZES'); lab(h, 'FAVOURITE CREATOR FAMILY', "KIDS' CHOICE AWARDS, 2024", AMBER) if t > T(0, 'for') - .1 else (lab(h, "KIDS' CHOICE AWARDS", '2024', AMBER) if t > T(0, 'in') - .1 else None)
    elif t < BY: im = cups(t, 2); cam = drift(t, IN25, BY, (1.4, 320, 210), (1.5, 335, 212)); fact(h, t, 16, 0, 'PRIZES'); lab(h, 'FAVOURITE FEMALE CREATOR', "KIDS' CHOICE AWARDS, 2025", AMBER) if t > T(0, 'won', 1) - .1 else lab(h, '2025', None, AMBER)
    elif t < SLIME: im = cups(t, 2); cam = drift(t, BY, SLIME, (2.0, 380, 225), (2.4, 380, 222)); fact(h, t, 16, 0, 'PRIZES'); stamp(h, 320, 110, 'BY HERSELF', GO, t, T(0, 'by') - .05, -4, 'xl')
    elif t < IN26: im = stage(t); pig(im, 'shock', 320, 274, 1.6, t); slime(im, t, SLIME + .2); cam = drift(t, SLIME, IN26, (1.0, 320, 180), (1.25, 320, 195)); fact(h, t, 16, 0, 'PRIZES'); lab(h, 'GREEN SLIME', 'THE CEREMONY WITH THE', '#8dff4a')
    elif t < SEVT: im = frost(hallway(t), .8); cam = drift(t, IN26, SEVT, (1.0, 320, 180), (1.12, 320, 176)); fact(h, t, 16, 0, 'PRIZES'); number(h, t, T(0, 'time') - .2, T(0, 'hundred') + .2, 100, 'MOST INFLUENTIAL CREATORS', GO, "TIME'S LIST, 2026")
    elif t < SODOES: im = booth(t); cam = drift(t, SEVT, SODOES, (1.0, 320, 180), (1.3, 300, 170)); fact(h, t, 17, T(1) - .1, 'THE VOICE'); lab(h, 'THE ANGRY BIRDS MOVIE 3', 'A VOICE PART IN', AMBER) if t > T(1, 'voice') - .1 else None
    elif t < WHILE: im = booth(t); cam = drift(t, SODOES, WHILE, (1.8, 290, 150), (2.2, 285, 140)); fact(h, t, 17, 0, 'THE VOICE'); lab(h, 'SO DOES MRBEAST', None, AMBER)
    elif t < TIMER: im = void(t, PINK); polaroid(im, 320, 180 + 4 * math.sin(t * 2), 2.2, -4, '#c8a8c0'); twinkle(im, t, 200, 70, 440, 290, 10, 7, '#ffffff', 8); cam = drift(t, WHILE, TIMER, (1.0, 320, 180), (1.08, 320, 184)); fact(h, t, 17, 0, 'THE VOICE'); lab(h, 'KIM KARDASHIAN', 'INTRODUCED TO', AMBER) if t > T(1, 'introduced') - .1 else None
    elif t < EIGHT: im = void(t, PINK); cam = drift(t, TIMER, EIGHT, (1.0, 320, 180), (1.05, 320, 180)); fact(h, t, 17, 0, 'THE VOICE'); said(h, 'AS TIME REPORTS IT'); lines(h, 120, [(T(1, 'it', 1) - .1, 'IT WAS KIM KARDASHIAN'), (T(1, 'who') - .1, 'WHO HAD ASKED'), (T(1, 'meet') - .1, 'TO MEET HER.')], t, CREAM, 'xl', 44)
    elif t < AUG: im = lit(B('diner'), (1., 1., 1.), (360, 100, 130, '#ffb060', .3 + flick(t))); cam = drift(t, EIGHT, AUG, (1.0, 320, 180), (1.4, 350, 230)); fact(h, t, 18, T(2) - .1, 'THE MEAL'); lab(h, 'A MEAL', 'NAMED AFTER HER', AMBER) if t > T(2, 'meal') - .15 else None
    elif t < ITS: im = void(t, '#ffb060'); phone(im, 250, 166, ['THE SALISH', 'MATTER ORDER'], t, T(2, 'put') - .1, '#c8581a', .95); cam = drift(t, AUG, ITS, (1.0, 320, 180), (1.1, 310, 176)); fact(h, t, 18, 0, 'THE MEAL'); lab(h, 'AUGUST 2026', "IN A RESTAURANT CHAIN'S APP", AMBER, 470, 120)
    elif t < KIDS: n = 1 + (t > CHIPS_) + (t > MILK_); im = tray(t, n); cam = drift(t, ITS, KIDS, (1.15, 300, 200), (1.0, 320, 185)); fact(h, t, 18, 0, 'THE MEAL'); lab(h, ('CHEESE QUESADILLA', 'THEN CHIPS', 'AND A CHOCOLATE MILK')[n - 1], ('WITH RICE, BLACK BEANS, GUACAMOLE', None, None)[n - 1] if t > T(2, 'with') - .1 else None, AMBER)
    elif t < PLUSH_: im = tray(t, 3); cam = drift(t, KIDS, PLUSH_, (1.0, 320, 185), (1.08, 320, 190)); fact(h, t, 18, 0, 'THE MEAL'); stamp(h, 320, 110, "THE CHILDREN'S MENU", GO, t, T(2, "children's") - .05, -3, 'xl')
    elif t < SOLD:
        im = void(t, '#c98a4a'); a = T(3, 'ten') - .2
        for i in range(10): k = ease(t, a + .07 * i, a + .07 * i + .18); k and item(im, PLUSH, 140 + 90 * (i % 5), 190 + 100 * (i // 5) - 10 * (1 - k) + 2 * math.sin(t * 3 + i), 1.5)
        cam = drift(t, PLUSH_, SOLD, (1.0, 320, 180), (1.06, 320, 180)); lab(h, '10 SMALL PLUSH TOYS', 'ALSO:', AMBER, 320)
    elif t < YOU: im = lit(B('unbox'), (.9, .9, 1.), (330, 200, 150, '#ffd9a0', .2 + flick(t))); [item(im, BAG, 250 + 70 * i, 300, 1.2, -8 + 8 * i) for i in range(3)]; cam = drift(t, SOLD, YOU, (1.0, 320, 180), (1.3, 320, 215)); lab(h, 'SEALED PACKETS', 'SOLD IN', AMBER)
    elif t < THIS: im = void(t, '#c0c8e0'); item(im, BAG, 320 + 3 * math.sin(t * 22), 300, 3., 4 * math.sin(t * 17)); cam = drift(t, YOU, THIS, (1.0, 320, 185), (1.15, 320, 195)); lab(h, 'WHICH ONE?', "YOU DON'T KNOW", AMBER)
    else:
        im = void(t, '#c98a4a'); a = T(3, 'point') - .1
        if t < a: item(im, BAG, 320, 300, 3., 0)
        else: k = ease(t, a, a + .2); item(im, PLUSH, 320, 290 - 20 * math.sin(math.pi * k), 3.4, 0); twinkle(im, t, 220, 110, 420, 290, 9)
        cam = drift(t, THIS, S.duration, (1.15, 320, 195), (1.05, 320, 190)); lab(h, 'THE POINT', 'THIS IS, APPARENTLY,', GO)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
