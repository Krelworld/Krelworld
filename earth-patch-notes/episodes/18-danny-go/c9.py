from common import *
S = Script(EP / 'c9', TAKE, gaps=[.9, .6, .7, .6, .7], lead=.8, tail=14.2, maxgap=.25); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
AND, SO, SECOND, THIRD, MARCH, TODAY, TOURP, WE, THATS, TINP, TXT, BEAR, BARN_, SOME, PIGS, END = A(0, 'and'), A(1), A(1, 'a'), A(1, 'a', 1), A(1, 'in', 2), A(1, 'today'), A(2), A(2, 'we'), A(3), A(3, 'a'), A(3, 'a', 1), A(3, 'a', 2), A(3, 'a', 3), A(4), A(5), T(5, end=True) + 1.2
CUTS = [0, AND, SO, SECOND, THIRD, MARCH, TODAY, TOURP, WE, THATS, TINP, TXT, BEAR, BARN_, SOME, PIGS, END]
def creek(t, k=1.): return lit(B('creek'), (k, k, k), (320, 80, 200, '#ffd9a0', .12 + .02 * math.sin(t * .8)))
def scene(t):
    h = hud(); hot = AMBER
    if t < AND: im = creek(t); cam = drift(t, 0, AND, (2.6, 340, 62), (1.6, 330, 120)); said(h, 'HIS WORDS, TO TIME'); hot = CREAM
    elif t < SO: k = ease(t, AND, SO); im = barn(t, .6 + .4 * k); cam = drift(t, AND, SO, (1.25, 320, 195), (1.0, 320, 180)); hot = CREAM
    elif t < SECOND: im = barn(t); cam = drift(t, SO, SECOND, (1.0, 320, 180), (1.1, 320, 185)); lab(h, 'SINCE THEN', None, AMBER, 320) if t > T(1, 'since') - .1 else None
    elif t < THIRD: im = void(t, '#ffb86a'); book(im, 240, 200, 1.2, -5); k = ease(t, SECOND + .1, SECOND + .3); k and book(im, 400, 200 + 12 * (1 - k), 1.2, 4, '#8a5ad8'); cam = drift(t, SECOND, THIRD, (1.0, 320, 185), (1.06, 320, 188)); lab(h, 'A SECOND BOOK', 'JULY 2026', AMBER, 320)
    elif t < MARCH: im = void(t, '#ffb86a'); book(im, 180, 200, 1.1, -5); book(im, 320, 200, 1.1, 4, '#8a5ad8'); d = ImageDraw.Draw(im); d.rectangle((400, 150, 530, 254), outline='#fff3c0', width=3); text(im, 465, 202, '?', 'xl', '#fff3c0', 'mm', 0); cam = drift(t, THIRD, MARCH, (1.06, 320, 188), (1.12, 330, 190)); lab(h, 'A THIRD', 'DUE IN THE SPRING', AMBER, 320)
    elif t < TODAY: im = frost(lounge(t), .5); cam = drift(t, MARCH, TODAY, (1.25, 400, 150), (1.3, 405, 147)); k = ease(t, T(1, 'four') - .2, T(1, 'million')); big(h, 120, f'{4.5 * k:.1f}', AMBER, 'huge'); big(h, 186, 'MILLION SUBSCRIBERS', CREAM, 'big'); note(h, 216, 'MARCH 2026')
    elif t < TOURP: im = frost(lounge(t), .5); cam = drift(t, TODAY, TOURP, (1.3, 405, 147), (1.38, 410, 144)); k = ease(t, T(1, 'more') - .2, T(1, 'million', 1)); big(h, 120, f'{4.5 + 1.06 * k:.2f}', GO, 'huge'); big(h, 186, 'MILLION SUBSCRIBERS', CREAM, 'big'); note(h, 216, '24 DECEMBER 2026')
    elif t < WE: im = lit(B('theatre'), (.5, .52, .7), (321, 136, 110, '#ffe2a8', .15)); cam = drift(t, TOURP, WE, (1.0, 320, 180), (1.15, 320, 170)); lab(h, 'THE TOUR PAGE', 'STILL ENDS THE SAME WAY', AMBER, 320)
    elif t < THATS: k = ease(t, WE, THATS); im = lit(B('theatre'), (.5 + .4 * k, .52 + .4 * k, .7 + .25 * k), (321, 136, 120, '#ffe2a8', .15 + .4 * k)); cam = drift(t, WE, THATS, (1.15, 320, 170), (1.5, 321, 150)); said(h, "THE SHOW'S WEBSITE"); lab(h, 'WHEN THE TIME IS RIGHT', 'BACK ON THE ROAD', GO, 320, 50) if t > T(2, 'when') - .15 else None
    elif t < TINP: im = void(t); big(h, 130, '20', GO, 'huge'); big(h, 196, 'THINGS', CREAM, 'big'); note(h, 226, 'AND ONE MORE') if t > T(3, 'and') - .1 else None; cam = drift(t, THATS, TINP, (1.0, 320, 180), (1.05, 320, 180))
    elif t < TXT: im = store(t); tin(im, 425, 262, 1.1, t); cam = drift(t, TINP, TXT, (1.6, 420, 225), (1.9, 425, 230)); lab(h, 'A TIN OF PAINT', None, AMBER)
    elif t < BEAR: im = void(t, '#9fd8ff'); phone(im, 320, 180, ['Have you ever', 'thought about making', "kids' content?"], t, 0); cam = drift(t, TXT, BEAR, (1.2, 320, 185), (1.3, 320, 185)); lab(h, 'A TEXT MESSAGE', None, AMBER, 500)
    elif t < BARN_: im = void(t, '#c98a4a'); big(h, 165, '?', '#e0a86a', 'huge'); cam = drift(t, BEAR, BARN_, (1.0, 320, 180), (1.1, 320, 180)); lab(h, "A BEAR'S HEAD", None, AMBER)
    elif t < SOME: im = barn(t); cam = drift(t, BARN_, SOME, (1.3, 320, 195), (1.0, 320, 180)); lab(h, 'A BARN', 'IN THE WOODS', AMBER)
    elif t < PIGS: a = T(4, 'standing') - .3; im = school(t); t > a and pig(im, 'star', 320, 310, 1.5, t); cam = drift(t, SOME, PIGS, (1.0, 320, 180), (1.3, 320, 215)); lab(h, 'RIGHT NOW', 'SOMEWHERE', AMBER) if t < T(4, 'pressing') - .15 else lab(h, 'PLAY', 'A TEACHER PRESSES', GO) if t < a else lab(h, 'STANDING UP', 'A WHOLE CLASSROOM', GO)
    elif t < END: a = T(5, 'sit') - .1; im = lounge(t); pig(im, 'puff' if t < a else 'sat', 196, 262, 1.7, t); cam = drift(t, PIGS, END, (1.3, 280, 205), (1.7, 225, 225)); lab(h, 'THE PIG', None, GO, 440) if t < a else lab(h, 'THE PIG', 'SITTING DOWN', GO, 440)
    else:                                                                             # the last page, with room for YouTube's end-screen boxes
        u = t - END; im = lit(lounge(t, 1., dawn=.9), (.5, .5, .62)); pig(im, 'sat' if u < 8 else 'stand', 320, 324, 1.3, t); cam = drift(u, 0, 13, (1.0, 320, 180), (1.05, 320, 190))
        if ease(u, .6, 1.2) > .5:
            d = ImageDraw.Draw(h)
            for x0 in (40, 372): d.rectangle((x0 - 4, 66, x0 + 232, 201), fill='#0a0c20', outline=GO, width=3); d.rectangle((x0 + 2, 72, x0 + 226, 195), outline='#1f5a52')
            text(h, 154, 54, 'MS RACHEL: 25 THINGS', 's', GO); text(h, 486, 54, 'ONE KID, 25 CHANNELS', 's', GO); text(h, 320, 24, 'THE PIG WILL SEE YOU NEXT TIME.', 'm', CREAM); text(h, 320, 342, 'SOURCES IN THE DESCRIPTION.', 's', '#b8c4ea')
        return im, cam, h
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
