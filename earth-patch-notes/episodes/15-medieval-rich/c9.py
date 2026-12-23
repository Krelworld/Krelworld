from common import *
import c3, c4, c5, c6, c7
S = Script(EP / 'c9', TAKE, gaps=[.6, .6, .6, .6, .7], lead=.4, tail=13.9, maxgap=.2, cast={5: [('phone', .55)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
D1, W2, M3, GOWN_, Y2, Y9, QUICK, TONG, FRAME, LOOK, WIZ, READ, REST, DULL, DIED, CHAR, LIB, PRIS, HOW, RULE, CHECK, NICE, ESP, PHONE_ = A(0, 'day'), A(0, 'week'), A(0, 'month'), A(0, 'and'), A(0, 'year'), A(0, 'year', 1), A(1), A(1, 'the', 0), A(1, 'and', 1), A(2), A(2, 'it'), A(2, 'it', 1), A(2, 'the', 1), A(2, 'dull') - .5, A(3), A(3, 'and'), A(3, 'some'), A(3, 'some', 1), A(4), A(4, 'but'), A(4, 'before'), A(4, 'even'), A(4, 'especially'), T('phone') - .35; END = S.duration - 13.0
CUTS = [0, D1, W2, M3, GOWN_, Y2, Y9, QUICK, TONG, FRAME, LOOK, WIZ, READ, REST, DIED, CHAR, LIB, PRIS, HOW, RULE, CHECK, NICE, ESP, PHONE_, END]
def study(t): return lit(B('study'), (.95, .95, 1.), (85, 240, 90, '#ff9a3c', .35 + flick(t)), (335, 105, 60, '#ffb55e', .25 + flick(t, 2)))
def gate(t): im = lit(B('gate'), (.97, .97, 1.), (320, 150, 130, '#ffd9a0', .2)); motes(im, t, 24, '#ffe9b8', 80, 320, 4, 6); return im
def scene(t):
    h = hud(); hot = AMBER
    if t < D1: im = gate(t); you(im, 'polite', 320, 334, .8, t); cam = drift(t, 0, D1, (1.3, 320, 215), (1.5, 320, 230)); tag(h, 26, 'THE PLAN', None, MINT)
    elif t < W2: im = void(t); phone(im, 'nap', 320, 292, 1.7, t); cam = drift(t, D1, W2, (1.2, 320, 195), (1.3, 320, 198)); tag(h, 26, 'HIDE IT', 'DAY 1', MINT)
    elif t < M3: im = c4.desk(t, 'hold'); cam = drift(t, W2, M3, (1.3, 300, 210), (1.5, 270, 220)); tag(h, 26, 'READ LETTERS', 'WEEK 2', MINT)
    elif t < Y2: im = c5.quay(t) if t < GOWN_ else void(t, '#ffb03c'); t > GOWN_ and you(im, 'polite', 320, 306, 1.6, t); cam = drift(t, M3, GOWN_, (1.5, 450, 190), (1.7, 460, 195)) if t < GOWN_ else drift(t, GOWN_, Y2, (1.05, 320, 185), (1.15, 320, 188)); tag(h, 26, 'BUY A GOWN' if t > GOWN_ else 'HELP THE MERCHANTS', 'MONTH 3', MINT)
    elif t < Y9: im = c6.shop(t); you(im, 'carry', 270, 338, 1.05, 0); cam = drift(t, Y2, Y9, (1.3, 340, 200), (1.5, 340, 215)); tag(h, 26, 'GET INTO CLOTH', 'YEAR 2', MINT)
    elif t < QUICK: im = lit(B('london'), (1., 1., 1.), (380, 170, 90, '#ffb55e', .25 + flick(t))); you(im, 'shush', 320, 344, 1.5, t); cam = drift(t, Y9, QUICK, (1.0, 320, 180), (1.2, 320, 215)); tag(h, 26, 'LOOK SURPRISED', 'YEAR 9: 1399', MINT)
    elif t < TONG: im = study(t); you(im, 'polite', 345, 344, 1.25, t); cam = drift(t, QUICK, TONG, (1.0, 320, 180), (1.2, 330, 200))
    elif t < FRAME:
        a, b = T(1, 'earl') - .2, T(1, 'letter') - .2; im = void(t, '#ff7a4a'); item(im, TONGUE, 160, 270, 2.4, 4 * math.sin(t * 3)); cam = drift(t, TONG, FRAME, (1.0, 320, 185), (1.08, 320, 188))
        if t > a: ImageDraw.Draw(im).polygon([(268, 250), (262, 176), (292, 214), (320, 160), (348, 214), (378, 176), (372, 250)], fill='#ffc857', outline='#5a3a14')
        t > b and item(im, LETTER, 480, 256, 3.)
    elif t < LOOK: im = B('pillory'); cam = drift(t, FRAME, LOOK, (1.0, 320, 180), (2.0, 372, 160)); stamp(h, 200, 66, 'SAME FRAME', CORAL, t, T(1, 'same') - .1, -4, 'xl')
    elif t < WIZ: im = void(t); phone(im, 'beam', 320, 292, 1.7, t); cam = drift(t, LOOK, WIZ, (1.2, 320, 195), (1.4, 320, 200))
    elif t < READ: im = B('expert'); cam = drift(t, WIZ, READ, (1.6, 480, 190), (2.0, 500, 170)); stamp(h, 200, 66, 'NOT A WIZARD', CORAL, t, T(2, 'wizard') - .1, -4, 'xl')
    elif t < REST: q = A(2, 'and', 1); im = void(t); phone(im, 'quiet' if t > q else 'beam', 230, 292, 1.5, t); (item(im, LETTER, 430, 250, 3.) if t < q else you(im, 'shush', 430, 306, 1.45, t)); cam = drift(t, READ, REST, (1.05, 325, 190), (1.15, 330, 192))
    elif t < DIED:
        im = c4.desk(t, 'read'); cam = drift(t, REST, DIED, (1.3, 300, 210), (1.8, 210, 235)); L = [(T(2, w) - .15, s) for w, s in (('turning', 'TURN UP'), ('right', 'BE RIGHT'), ('dull', 'BE DULL'))]; n = [s for a, s in L if t > a]; n and tag(h, 26, n[-1], None, MINT)
    elif t < CHAR: im = c6.shop(t); cam = drift(t, DIED, CHAR, (2.2, 540, 175), (1.7, 470, 190)); tag(h, 26, 'RICHARD WHITTINGTON', 'DIED 1423, VERY RICH', AMBER, 220)
    elif t < LIB: im = void(t, '#ffb03c'); item(im, PURSE, 320, 290, 3.4 - 1.4 * ease(t, CHAR, LIB)); cam = drift(t, CHAR, LIB, (1.05, 320, 188), (1.15, 320, 190)); stamp(h, 320, 56, 'ALL TO CHARITY', MINT, t, T(3, 'charity') - .1, -3, 'xl')
    elif t < PRIS: im = study(t); cam = drift(t, LIB, PRIS, (1.7, 420, 190), (2.0, 440, 200)); tag(h, 26, 'A LIBRARY', None, AMBER)
    elif t < HOW: im = c7.cells(t); cam = drift(t, PRIS, HOW, (1.5, 320, 190), (1.0, 320, 180)); tag(h, 26, 'A NICER PRISON', None, AMBER)
    elif t < RULE: im = study(t); you(im, 'polite', 345, 344, 1.25, t); cam = drift(t, HOW, RULE, (1.3, 335, 205), (1.5, 340, 220))
    elif t < CHECK: im = study(t); you(im, 'shush', 345, 344, 1.25, t); cam = drift(t, RULE, CHECK, (1.8, 345, 235), (2.2, 345, 240)); tag(h, 26, 'ONE MORE RULE', None, AMBER)
    elif t < NICE: im = void(t); phone(im, 'hmm', 320, 292, 1.7, t); cam = drift(t, CHECK, NICE, (1.15, 320, 195), (1.4, 320, 200)); stamp(h, 320, 60, 'GO AND CHECK', AMBER, t, T(4, 'go') - .1, -4, 'xl')
    elif t < PHONE_: im = c6.hill(t, 1); cam = drift(t, NICE, PHONE_, (1.6, 240, 225), (2.6, 262, 262))
    elif t < END:
        a = T('phone', 'no') - .1; k = 1 - ease(t, a + .5, a + 1.3); im = lit(void(t), (.72,) * 3); phone(im, 'quiet', 250, 292, 1.6, t); cam = drift(t, PHONE_, END, (1.05, 330, 190), (1.25, 330, 198)); hot = MINT
        if k > .03: c = Image.new('RGBA', (W, H), (0, 0, 0, 0)); cc = im.copy(); cat(cc, 'nap', 430, 292, 1.9, t); im = Image.blend(im, cc, k)
    else:                                                                             # the last page, with room for YouTube's end-screen boxes
        u = t - END; im = lit(study(t), (.5, .5, .62)); cat(im, 'nap', 318, 336, .9, t) if u < 0 else None; phone(im, 'quiet' if u < 7.5 else 'nap', 320, 338, .8, t); cam = drift(u, 0, 13, (1.0, 320, 180), (1.05, 320, 190))
        if ease(u, .8, 1.4) > .5:
            d = ImageDraw.Draw(h)
            for x0 in (40, 372): d.rectangle((x0 - 4, 66, x0 + 232, 201), fill='#0a0c20', outline='#c9963e', width=3); d.rectangle((x0 + 2, 72, x0 + 226, 195), outline='#5a3a14')
            text(h, 154, 54, 'HOW IT GOES WRONG', 's', AMBER); text(h, 486, 54, 'A MACHINE FROM 1726', 's', AMBER); text(h, 320, 24, 'NO CATS WERE CONSULTED.', 'm', CREAM); text(h, 320, 342, 'SOURCES IN THE DESCRIPTION.', 's', '#b8c4ea')
        return im, cam, h
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
