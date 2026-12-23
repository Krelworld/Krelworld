from common import *
import c7
S = Script(EP / 'c8', TAKE, gaps=[.5, .55, .7, .55, .6], lead=.35, tail=1.3, maxgap=.2, cast={6: [('phone', .5)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
HOUSE, UNCLE, WHOD, EXP, NAME_, ABLE, NAMED, OFF_, ARR, HURT, NOT, FIRST, CLOAK, TWOM, FALSE, YOU_, NOTHING, LIST_, GIVES, PHONE_ = A(1), A(1, 'he'), A(1, 'so'), A(1, 'they', 1), A(2), A(2, 'he', 2), A(2, 'and', 1), A(2, 'william', 1), A(2, 'he', 5), A(2, 'and', 2), A(3), A(4), A(4, 'a', 0), A(4, 'they'), A(4, 'that', 2), A(5), A(5, 'it'), A(5, 'all'), A(5, 'so'), T('phone') - .1
CUTS = [0, HOUSE, UNCLE, WHOD, EXP, NAME_, ABLE, NAMED, OFF_, ARR, NOT, FIRST, CLOAK, TWOM, FALSE, YOU_, NOTHING, LIST_, GIVES, PHONE_]
def duke(t): return lit(B('duke'), (.95, .95, 1.), (425, 70, 90, '#ffb55e', .35 + flick(t)), (620, 270, 70, '#ff9a4a', .4 + flick(t, 2)), (385, 200, 60, '#ffb55e', .3 + flick(t, 4)))
def expert(t): return lit(B('expert'), (.95, .95, 1.), (30, 120, 60, '#ffb55e', .4 + flick(t)), (615, 120, 70, '#ffb55e', .4 + flick(t, 2)), (205, 270, 60, '#ffb55e', .3 + flick(t, 4)))
def cell(t): im = lit(B('cell'), (.95, .95, 1.), (300, 170, 120, '#6fa0ff', .15)); motes(im, t, 26, '#bcd2ff', 70, 320, 3, 5); return im
PX, PY = 400, 296
def asked(t, pose, talk=False):
    """The phone, on the Duke's dinner table, under the gap where the dishes were."""
    y = lit(duke(t), (.78, .8, .95), (PX, PY - 60, 100, GLOW, .5)); phone(y, pose, PX, PY, .95, t, talk); return y
def gone(im, t):
    d = ImageDraw.Draw(im)
    for k, x in enumerate((104, 122)):
        for a in range(0, 360, 45): d.arc((x - 9, 178, x + 9, 196), a + t * 40, a + t * 40 + 24, fill='#ffd46b')
def scene(t):
    h = hud(); hot = AMBER
    if t < HOUSE: im = duke(t); gone(im, t); cam = drift(t, 0, HOUSE, (2.4, 120, 190), (3.0, 112, 190)); rec(h, 'TWO SILVER DISHES', 1390)
    elif t < UNCLE: im = duke(t); cam = drift(t, HOUSE, UNCLE, (1.0, 320, 180), (1.2, 280, 180)); tag(h, 26, "THE DUKE OF YORK'S HOUSE", None, AMBER)
    elif t < WHOD: im = lit(B('hall'), (.9, .9, 1.)); cam = drift(t, UNCLE, WHOD, (1.8, 420, 185), (2.2, 440, 180)); tag(h, 26, "THE KING'S UNCLE", None, AMBER)
    elif t < EXP: im = expert(t); cam = drift(t, WHOD, EXP, (1.9, 190, 170), (1.6, 210, 180))
    elif t < NAME_: im = expert(t); cam = drift(t, EXP, NAME_, (2.0, 500, 150), (1.6, 480, 170)); tag(h, 26, 'AN EXPERT', None, MINT) if t > T(1, 'expert') - .1 else None
    elif t < ABLE: im = expert(t); cam = drift(t, NAME_, ABLE, (2.6, 510, 120), (2.2, 505, 130)); tag(h, 26, 'JOHN BERKYNG', 'GOOD AT MAGIC, IT WAS SAID', AMBER)
    elif t < NAMED: im = expert(t); cam = drift(t, ABLE, NAMED, (1.0, 320, 180), (1.2, 340, 180)); tag(h, 26, '"VERY WELL ABLE"', None, AMBER) if t > T(2, 'very') - .1 else None
    elif t < ARR: im = expert(t); cam = drift(t, NAMED, ARR, (2.6, 420, 145), (2.0, 330, 150)); stamp(h, 320, 66, 'WILLIAM SHEDEWATER', CORAL, t, T(2, 'william') - .1, -3, 'l')
    elif t < NOT: im = cell(t); cam = drift(t, ARR, NOT, (1.0, 320, 180), (1.6, 400, 210))
    elif t < FIRST: im = cell(t); cam = drift(t, NOT, FIRST, (2.4, 420, 200), (2.6, 420, 195))
    elif t < CLOAK: im = expert(t); cam = drift(t, FIRST, CLOAK, (2.2, 505, 130), (2.4, 505, 125)); tag(h, 26, 'AGAIN', None, CORAL)
    elif t < TWOM: im = sheet(110, 18, 530, 400); a = T(4, 'cloak') - .2; b = T(4, 'two') - .15; text(im, 140, 58, 'JANUARY 1390', 'l', '#3a2a1c', 'lm', 0); ImageDraw.Draw(im).line((140, 84, 500, 84), fill='#8a7450', width=2); t > a and text(im, 140, 130, 'ONE SCARLET CLOAK', 'l', '#b02a2a', 'lm', 0); t > b and text(im, 140, 184, 'NAMED: 2 MEN', 'l', '#3a2a1c', 'lm', 0); cam = drift(t, CLOAK, TWOM, (1.0, 320, 180), (1.08, 320, 172))
    elif t < YOU_: im = cell(t); cam = drift(t, TWOM, YOU_, (1.8, 230, 120), (1.3, 330, 180)); stamp(h, 320, 66, 'NOT TRUE EITHER', CORAL, t, FALSE, -3, 'l')
    elif t < NOTHING: im = asked(t, 'beam'); cam = drift(t, YOU_, NOTHING, (1.0, 320, 180), (1.3, 350, 210)); img(h, 'THEY SENT FOR YOU')
    elif t < LIST_: im = asked(t, 'hmm'); cam = drift(t, NOTHING, LIST_, (2.0, 390, 230), (2.3, 400, 235)); tag(h, 26, 'KNOWS ABOUT DISHES: 0', None, CORAL)
    elif t < GIVES:
        im = asked(t, 'hmm'); cam = drift(t, LIST_, GIVES, (1.5, 200, 180), (1.9, 180, 160)); q = T(5, 'room') - .15
        if t < q: im = sheet(150, 18, 490, 400); text(im, 180, 58, 'THE HOUSEHOLD', 'l', '#3a2a1c', 'lm', 0); ImageDraw.Draw(im).line((180, 84, 460, 84), fill='#8a7450', width=2); [text(im, 180, 118 + 32 * i, s, 'l', '#7a1f1f' if s == 'WILLIAM' else '#6a5a44', 'lm', 0) for i, s in enumerate(('THOMAS', 'ROBERT', 'WILLIAM', 'HUGH', 'AGNES'))]; cam = drift(t, LIST_, q, (1.0, 320, 180), (1.1, 320, 175))
    elif t < PHONE_: im = asked(t, 'beam'); cam = drift(t, GIVES, PHONE_, (2.2, 400, 240), (2.5, 400, 242))
    else: b = T('phone', 'it') - .1; im = asked(t, 'talk' if t < T('phone', end=True) else 'beam', V.on(t, 'phone')); im = lit(im, (.6, .5, .55)) if t > T('phone', end=True) + .1 else im; cam = drift(t, PHONE_, b, (2.3, 400, 240), (2.5, 400, 242)) if t < b else drift(t, b, S.duration, (3.0, 400, 246), (3.5, 400, 246)); hot = MINT; img(h, 'NOT ONE FACT') if t < b else stamp(h, 320, 60, 'WILLIAM', CORAL, t, T('phone', 'william') - .1, -4, 'xl')
    if CLOAK <= t < TWOM or LIST_ <= t < T(5, 'room') - .15: band(h)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
