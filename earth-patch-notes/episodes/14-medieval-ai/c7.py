from common import *
S = Script(EP / 'c7', TAKE, gaps=[.5, .55, .5, .5, .6], lead=.35, tail=.9, maxgap=.2); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
STOP, CHUR, WHO, ANG, DEM, COMP, SCR, TRADE, COMPL, WRONG, FREE, KING_, BOOK_, DOTS, WAIT, ROOM, KEEP, STAND = A(0, 'and'), A(1), A(1, 'it', 1), A(1, 'if'), A(1, 'if', 1), A(1, "you're"), A(2), A(2, 'they'), A(2, 'back'), A(2, 'called') , A(2, "you've"), A(3), A(3, 'in'), A(3, 'you'), A(4), A(5), A(5, "they're"), A(5, 'and')
END_ = A(5, "you're", 1)
CUTS = [0, STOP, CHUR, WHO, ANG, DEM, COMP, SCR, TRADE, COMPL, WRONG, FREE, KING_, BOOK_, DOTS, WAIT, ROOM, KEEP, STAND, END_]
def hall(t, pose='beam', me=False):
    im = B('hall'); me and you(im, 'shrug', 392, 352, .8, t); phone(im, pose, 320, 304, .55, t); return lit(im, (.93, .93, 1.), (98, 105, 70, '#ffb55e', .4 + flick(t)), (540, 100, 70, '#ffb55e', .4 + flick(t, 2)), (320, 280, 60, GLOW, .35 + .06 * math.sin(t * 7)))
def halo(im, t, x, y): d = ImageDraw.Draw(im); d.ellipse((x - 44, y - 10, x + 44, y + 10), outline='#ffe07a', width=5); twinkle(im, t, x - 90, y - 10, x + 90, y + 160, 9, size=7)
def horns(im, x, y): d = ImageDraw.Draw(im); [d.polygon(((x + s * 16, y + 14), (x + s * 38, y + 14), (x + s * 42, y - 22)), fill='#d8402a', outline='#3a0c0c') for s in (-1, 1)]
def scene(t):
    h = hud(); hot = AMBER
    if t < STOP: im = hall(t); cam = drift(t, 0, STOP, (1.0, 320, 180), (1.15, 320, 190)); img(h, 'DAY FIVE')
    elif t < CHUR: im = lit(hall(t, 'beam', True), (.95, .95, 1.)); cam = drift(t, STOP, CHUR, (1.7, 370, 260), (1.5, 340, 250))
    elif t < WHO: im = hall(t); cam = drift(t, CHUR, WHO, (1.6, 160, 190), (2.0, 140, 180)); tag(h, 26, 'THE CHURCH', None, AMBER)
    elif t < ANG: im = hall(t); cam = drift(t, WHO, ANG, (2.6, 130, 165), (2.9, 130, 160)); tag(h, 26, "WHO'S SPEAKING, PLEASE?", None, CORAL)
    elif t < DEM: im = void(t, '#ffd46b'); phone(im, 'beam', 320, 300, 1.6, t); halo(im, t, 320, 160); cam = drift(t, ANG, DEM, (1.0, 320, 180), (1.08, 320, 185)); tag(h, 26, 'ANGEL', None, AMBER)
    elif t < COMP: im = void(t, '#ff4a3a'); phone(im, 'beam', 320, 300, 1.6, t); horns(im, 320, 158); cam = drift(t, DEM, COMP, (1.0, 320, 180), (1.08, 320, 185)); tag(h, 26, 'DEMON', None, CORAL)
    elif t < SCR: im = void(t); phone(im, 'caught', 320, 300, 1.6, t); cam = drift(t, COMP, SCR, (1.15, 320, 190), (1.3, 320, 195)); tag(h, 26, 'A COMPANY', None, MINT) if t > T(1, 'company') - .1 else None
    elif t < TRADE: im = hall(t); cam = drift(t, SCR, TRADE, (1.9, 540, 210), (2.1, 545, 200)); tag(h, 26, 'THE SCRIVENERS', None, AMBER)
    elif t < COMPL: im = hall(t); cam = drift(t, TRADE, COMPL, (2.3, 555, 180), (2.5, 555, 200)); tag(h, 26, 'LETTERS, WILLS', None, AMBER)
    elif t < WRONG: im = lit(B('street'), (.95, .95, 1.)); cam = drift(t, COMPL, WRONG, (1.5, 420, 190), (1.3, 240, 190)); rec(h, 'THE SCRIVENERS COMPLAIN', 1373)
    elif t < FREE: im = lit(B('street'), (.95, .95, 1.)); phone(im, 'beam', 322, 236, .55, t); cam = drift(t, WRONG, FREE, (1.7, 322, 195), (2.1, 322, 195)); stamp(h, 320, 66, 'OUTSIDERS', CORAL, t, WRONG + .2, -4, 'l')
    elif t < KING_: im = hall(t, 'talk'); cam = drift(t, FREE, KING_, (2.4, 330, 270), (2.7, 320, 275)); tag(h, 26, 'PRICE: 0', None, MINT) if t > T(2, 'nothing') - .1 else None
    elif t < BOOK_: im = hall(t); cam = drift(t, KING_, BOOK_, (2.0, 320, 190), (2.4, 320, 175)); tag(h, 26, 'RICHARD II', 'AGE 23', AMBER) if t > T(3, 'richard') - .1 else None
    elif t < DOTS: im = sheet(110, 20, 530, 400); lines(im, t, 140, 100, 300, 18); lines(im, t, 340, 100, 500, 18); cam = drift(t, BOOK_, DOTS, (1.0, 320, 180), (1.15, 320, 165)); rec(h, 'TELLING THE FUTURE', 1391)
    elif t < WAIT:
        im = sheet(110, 20, 530, 400); a, b, c = T(3, 'question') - .3, T(3, 'pattern') - .3, T(3, 'judgment') - .3; text(im, 140, 56, 'YOUR QUESTION', 'm', '#7a1f1f' if t > a else '#c2b086', 'lm', 0); text(im, 140, 96, 'THE DOTS', 'm', '#7a1f1f' if t > b else '#c2b086', 'lm', 0); t > b and dots(im, t, b, 190, 130, 1.5); t > c and text(im, 140, 262, 'JUDGMENT: PERHAPS', 'l', '#7a1f1f', 'lm', 0); cam = drift(t, DOTS, WAIT, (1.0, 320, 180), (1.06, 320, 175)); band(h)
    elif t < ROOM: im = hall(t, 'crown'); cam = drift(t, WAIT, ROOM, (1.6, 320, 220), (1.8, 320, 225)); tag(h, 26, 'WAITING LIST: 1', None, MINT)
    elif t < KEEP: im = hall(t); cam = drift(t, ROOM, KEEP, (1.6, 170, 200), (1.6, 470, 200))
    elif t < STAND: im = hall(t, 'crown'); cam = drift(t, KEEP, STAND, (2.8, 320, 278), (2.2, 320, 265))
    elif t < END_: im = hall(t, 'crown', True); cam = drift(t, STAND, END_, (1.1, 320, 185), (1.8, 370, 250))
    else: im = hall(t, 'crown', True); cam = drift(t, END_, S.duration, (2.6, 385, 285), (2.9, 390, 280)); tag(h, 26, 'STAND (INCLUDED)', None, CORAL) if t > T(5, 'stand') - .1 else None
    if BOOK_ <= t < DOTS: band(h)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
