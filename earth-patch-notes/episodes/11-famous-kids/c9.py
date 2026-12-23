from common import *
import c4
S = Script(EP / 'c9', TAKE, gaps=[.5, .7, .4, .8, .7], lead=.5, tail=13.6, maxgap=.2, cast={5: [('sum', .4)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
SOME, BOY, OLD, WELL, PRI, CHILD, TELL, WAIT, SUM, END = A(1), A(1, 'it', 1), A(2), A(3), T(3, 'priest') - .25, A(3, 'and', 1), A(4), A(4, 'you', 1), T('sum') - .1, T('sum', end=True) + .7
CUTS = [0, SOME, BOY, OLD, WELL, PRI, CHILD, TELL, WAIT, SUM, END]
def scene(t):
    h = hud(); hot = AMBER
    if t < SOME: im = c4.vault(t); pig(im, 'hope', 318, 236, .9, t); cam = drift(t, 0, SOME, (1.4, 318, 200), (1.9, 318, 212)); hot = MINT; tag(h, 26, 'QUESTION TWO', None, MINT)
    elif t < BOY: im = c4.vault(t); pig(im, 'lock', 318, 236, .9, t); shower(im, t, SOME + .6, 318, 60, 186, 14, 20, 4); cam = drift(t, SOME, BOY, (1.6, 318, 205), (2., 318, 212)); tag(h, 26, 'SOME OF IT', 'IN SOME PLACES', MINT)
    elif t < OLD: im = c4.shop(t); stand(im, PAIL, 330, 262, .95); stand(im, DOLL, 430, 262, .95); cam = drift(t, BOY, OLD, (1.4, 360, 205), (2., 340, 228)); tag(h, 26, 'THANKS TO HIM', None, AMBER) if t > T(1, 'get') - .3 else None
    elif t < WELL: im = B('priest'); cam = drift(t, OLD, WELL, (2.2, 395, 150), (2.7, 402, 150)); hot = MINT; tag(h, 26, 'QUESTION ONE', None, MINT)
    elif t < PRI: im = B('georgian'); cam = drift(t, WELL, PRI, (2., 118, 165), (2.2, 115, 160)); tag(h, 26, 'A SCIENTIST', None, AMBER) if t > T(3, 'scientist') - .1 else None
    elif t < CHILD: im = B('priest'); cam = drift(t, PRI, CHILD, (2., 395, 160), (2.1, 396, 158)); tag(h, 26, 'A PRIEST', None, AMBER)
    elif t < TELL: im = lit(B('catscene'), (.95, .95, 1.), (330, 300, 110, '#ffcf8a', .35 + flick(t))); cam = drift(t, CHILD, TELL, (2., 330, 268), (2.3, 328, 278)); stamp(h, 480, 80, 'IS A CHILD', MINT, t, T(3, 'child') - .1, -5, 'l')
    elif t < WAIT: im = theatre(t); cam = drift(t, TELL, WAIT, (1.2, 320, 195), (1.35, 320, 205))
    elif t < SUM: im = theatre(t); k = ease(t, WAIT, T(4, 'cat')); cat(im, 'pad' if k < 1 else 'sit', mix(140, 320, k), 268, .95, t); cam = drift(t, WAIT, SUM, (1.35, 320, 205), (1.9, 320, 225))
    elif t < END: im = lit(B('georgian'), (.8, .82, .95), (55, 60, 70, '#ffb55e', .45 + flick(t))); q = t - T('sum'); V.on(t, 'sum') and im.paste(im.crop((74, 96, 156, 200)), (74, 96 - round(2 * abs(math.sin(q * 11)))), oval(82, 104)); cam = drift(t, SUM, END, (2.4, 112, 160), (2.8, 112, 155)); hot = PINK; tag(h, 26, 'STILL WORKING IT OUT', None, MINT) if q > .4 else None
    else:                                                                             # curtain call, with room for YouTube's end-screen boxes
        u = t - END; im = theatre(t, 1.1); x = mix(120, 292, ease(u, .3, 2.6)); pig(im, 'trot' if u < 2.6 else 'nap' if u > 8 else 'hope', x, 300, .95, t); k = ease(u, 1.8, 4.6); cat(im, 'pad' if k < 1 else 'sit' if u < 8 else 'roll', mix(560, 372, k), 300, .9, t, k < 1); cam = drift(u, 0, 13, (1.0, 320, 180), (1.05, 320, 190))
        if ease(u, .8, 1.4) > .5:
            d = ImageDraw.Draw(h)
            for x0 in (40, 372): d.rectangle((x0 - 4, 66, x0 + 232, 201), fill='#0a0c20', outline='#c9963e', width=3); d.rectangle((x0 + 2, 72, x0 + 226, 195), outline='#5a3a14')
            text(h, 154, 54, 'NOW SHOWING', 's', AMBER); text(h, 486, 54, 'ALSO SHOWING', 's', AMBER); text(h, 320, 24, 'THE THEATRE IS NOW CLOSING.  MIND THE CAT.', 'm', CREAM); text(h, 320, 342, 'PICTURES AND VOICES MADE WITH AI.  SOURCES IN THE DESCRIPTION.', 's', '#b8c4ea')
        return im, cam, h
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
