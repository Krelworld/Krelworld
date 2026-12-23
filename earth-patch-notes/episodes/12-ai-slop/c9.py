from common import *
import c2, c4
S = Script(EP / 'c9', TAKE, gaps=[.5, .55, .55, .6, .7, .7], lead=.45, tail=13.6, maxgap=.2); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
ISNT, WRIT, COMP, FIF, BACK, LEFT, STOP, READERS, LOOK, FOUR, RID, CHECK, SILLY, OURS, MIST = A(0, 'it'), A(0, 'one'), A(1), A(1, 'you', 1), A(2), A(2, 'because'), A(3), A(3, 'he'), A(3, 'looking'), A(3, 'and'), A(4), A(4, 'and'), A(5), A(6), A(6, 'if'); END = S.duration - 13.0
CUTS = [0, ISNT, WRIT, COMP, FIF, BACK, LEFT, STOP, READERS, LOOK, FOUR, RID, CHECK, SILLY, OURS, MIST, END]
def readers(t, glow=.35):
    im = B('readers'); src = im.copy()
    for k in range(34):
        g = random.Random(k); r = k % 4; x = 40 + (k * 67) % 560; y = (170, 196, 226, 262)[r]; q = math.sin(t * (.8 + g.random()) + k)
        if q > .55: b = (x - 14, y - 14, x + 14, y + 14); im.paste(src.crop(b), (b[0], b[1] + 1), oval(28, 28))
    im = lit(im, (.95, .95, 1.), (320, 240, 230, '#ffcf8a', glow + .03 * math.sin(t * 2.2)), (28, 140, 50, '#ffb55e', .35 + flick(t)), (612, 140, 50, '#ffb55e', .35 + flick(t, 3))); motes(im, t, 30, '#ffe9b8', 60, 300, 4, 6); return im
def scene(t):
    h = hud(); hot = AMBER
    if t < ISNT: im = lit(B('books'), (.4, .42, .55), (332, 280, 120, '#ffe2a8', .8)); bucket(im, 'over', 332, 304, 1.7, t); cam = drift(t, 0, ISNT, (1.5, 335, 215), (1.6, 335, 218))
    elif t < WRIT: im = lit(B('retro'), (.95, .95, 1.), (350, 190, 100, '#7dffb0', .55 + .08 * math.sin(t * 9)), (473, 210, 60, '#ffb55e', .4 + flick(t))); cam = drift(t, ISNT, WRIT, (1.6, 380, 210), (1.3, 370, 200)); tag(h, 26, 'NOT GUILTY', 'ON ITS OWN', MINT) if t > T(0, 'machine') - .1 else None
    elif t < COMP:
        im = sheet(110, 18, 530, 400); text(im, 140, 56, 'SLOP', 'xl', '#3a2a1c', 'lm', 0); d = ImageDraw.Draw(im); d.line((140, 86, 500, 86), fill='#8a7450', width=2); rows = ((T(0, 'mindlessly') - .1, 'MINDLESSLY GENERATED'), (T(0, 'thrust') - .1, 'AND THRUST UPON SOMEONE'), (T(0, "didn't") - .5, "WHO DIDN'T ASK FOR IT")); [text(im, 140, 122 + 38 * i, s, 'l', '#b02a2a', 'lm', 0) for i, (a, s) in enumerate(rows) if t > a]; lines(im, t, 140, 236, 500, 8); cam = drift(t, WRIT, COMP, (1.0, 320, 180), (1.2, 320, 155))
    elif t < FIF: im = lit(B('rooster'), (.95, .95, 1.)); cam = drift(t, COMP, FIF, (1.4, 330, 150), (1.2, 330, 165)); tag(h, 26, 'WITH A COMPUTER', None, AMBER)
    elif t < BACK: im = c4.farm(t); a, b = T(1, 'fifteen') - .1, T(1, 'plus') - .1; cam = drift(t, FIF, BACK, (1.6, 200, 230), (1.3, 240, 210)); t > a and big(h, 64, '$15' + (' + $1' if t > b else ''), MINT, 'xl')
    elif t < LEFT: im = c2.engine(t, 0); k = ease(t, BACK + .2, T(2, '1726') + .1); cam = drift(t, BACK, LEFT, (1.0, 320, 180), (1.3, 320, 170)); big(h, 60, str(int(mix(2026, 1726, k))), AMBER, 'xl')
    elif t < STOP: im = c2.engine(t, 0); cam = drift(t, LEFT, STOP, (1.3, 320, 170), (1.5, 380, 215)); tag(h, 26, 'ONE DETAIL', None, MINT)
    elif t < READERS: im = blocks(t, [STOP - .1, STOP + .5]); cam = drift(t, STOP, READERS, (1.0, 320, 180), (1.4, 320, 180))
    elif t < LOOK: im = readers(t); cam = drift(t, READERS, LOOK, (2.6, 200, 250), (1.6, 260, 220)); a = T(3, 'thirty-six') - .1; t > a and big(h, 60, '36 READERS', AMBER, 'xl')
    elif t < FOUR: a = T(3, 'sense') - .5; im = blocks(t, [], (4, 2, 4, ('THE', 'KING', 'IS', 'A')) if t < a else (4, 2, 4, ('EVERY', 'HAT', 'IS', 'SQUARE'))); cam = drift(t, LOOK, FOUR, (1.5, 320, 180), (2.0, 320, 180))
    elif t < RID: im = readers(t); cam = drift(t, FOUR, RID, (3., 318, 262), (2.6, 318, 258)); tag(h, 26, 'PLUS FOUR', None, AMBER)
    elif t < CHECK: im = c2.prof(t); cam = drift(t, RID, CHECK, (1.3, 260, 170), (1.05, 320, 180))
    elif t < SILLY: im = readers(t, .45); cam = drift(t, CHECK, SILLY, (1.9, 320, 235), (1.0, 320, 180)); stamp(h, 320, 66, 'CHECKED', MINT, t, T(4, 'checking') - .1, -4, 'xl')
    elif t < OURS: im = readers(t, .45); cam = drift(t, SILLY, OURS, (1.0, 320, 180), (1.12, 320, 195))
    elif t < END: im = readers(t, .4); bucket(im, 'read', 320, 332, 1.25, t); cam = drift(t, OURS, END, (1.9, 320, 260), (1.6, 320, 245)); tag(h, 26, 'THAT WAS US', None, CORAL) if t > T(6, 'mistake') + .4 else None
    else:                                                                             # the last page, with room for YouTube's end-screen boxes
        u = t - END; im = readers(t, .3); im = lit(im, (.62, .64, .78)); bucket(im, 'read' if u < 7.5 else 'sleep', 320, 326, 1.15, t); cam = drift(u, 0, 13, (1.0, 320, 180), (1.05, 320, 190))
        if ease(u, .8, 1.4) > .5:
            d = ImageDraw.Draw(h)
            for x0 in (40, 372): d.rectangle((x0 - 4, 66, x0 + 232, 201), fill='#0a0c20', outline='#c9963e', width=3); d.rectangle((x0 + 2, 72, x0 + 226, 195), outline='#5a3a14')
            text(h, 154, 54, 'VOLUME ONE', 's', AMBER); text(h, 486, 54, 'VOLUME TWO', 's', AMBER); text(h, 320, 24, 'QUIET, PLEASE. THEY ARE STILL CHECKING.', 'm', CREAM); text(h, 320, 342, 'SOURCES IN THE DESCRIPTION.', 's', '#b8c4ea')
        return im, cam, h
    if WRIT <= t < COMP or STOP <= t < READERS or LOOK <= t < FOUR: band(h)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
