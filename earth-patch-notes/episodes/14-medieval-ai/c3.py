from common import *
S = Script(EP / 'c3', TAKE, gaps=[.5, .5, .6, .5, .5, .5], lead=.35, tail=.8, maxgap=.2, cast={1: [('phone', .35)], 3: [('head', .7)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
PHONE_, SCREAM, HEARD, POPE, RULES, ASKS, HEAD_, AWAY, ILL, SAME, LEG, GOW, YEARS, LOST, WHAT, KNOWS = T('phone') - .1, A(1), A(1, "they've"), A(2), A(2, 'it'), A(2, 'the', 0), T('head') - .35, A(3), A(3, 'then'), A(3, 'the', 1), A(4), A(5), A(5, 'a'), A(5, 'and', 1), A(6), A(6, 'they')
ASKS = A(2, 'asked') - .5; SAME = A(3, 'called') - .7; LOST = A(5, 'loses') - .3; YEARS = A(5, 'great') - .1
CUTS = [0, PHONE_, SCREAM, HEARD, POPE, RULES, ASKS, HEAD_, AWAY, ILL, SAME, LEG, GOW, YEARS, LOST, WHAT, KNOWS]
def crowd(t): return lit(B('crowd'), (.92, .9, .95), (320, 340, 110, GLOW, .45 + .08 * math.sin(t * 7)), (196, 150, 50, '#ff8a3a', .4 + flick(t)), (504, 145, 50, '#ff8a3a', .4 + flick(t, 3)))
def head(t, on=0.): im = lit(B('head'), (.92, .92, 1.), (424, 125, 80 + 50 * on, '#ffb52e', .3 + on * .7 + flick(t))); return im
def forge(t, boom=False):
    im = lit(B('forge'), (.95, .95, 1.), (500, 180, 100, '#ff9a3a', .35 + flick(t))); boom and sparks(im, t * 1.5, 520, 150, 200, 150, 40); return im
def scene(t):
    h = hud(); hot = AMBER
    if t < PHONE_: im = B('door'); you(im, 'hold', 330, 336, .95, t); im = lit(im, (.8, .82, .95), (350, 225, 80, GLOW, .7), (515, 240, 90, '#ffb55e', .35 + flick(t))); cam = drift(t, 0, PHONE_, (1.6, 350, 235), (2.4, 350, 225))
    elif t < SCREAM: im = crowd(t); phone(im, 'talk', 320, 344, .8, t, V.on(t, 'phone')); cam = drift(t, PHONE_, SCREAM, (2.2, 320, 285), (1.9, 320, 270)); hot = MINT; img(h, 'PERFECT ACCENT')
    elif t < HEARD: im = crowd(t); cam = drift(t, SCREAM, HEARD, (2.6, 250, 240), (2.6, 420, 240)); tag(h, 26, 'EXPECTED: SCREAMING', None, CORAL)
    elif t < POPE: im = crowd(t); phone(im, 'beam', 320, 344, .8, t); cam = drift(t, HEARD, POPE, (1.8, 320, 265), (1.5, 320, 250)); tag(h, 26, 'ACTUAL: ONE OF THOSE AGAIN', None, MINT)
    elif t < RULES: im = head(t); cam = drift(t, POPE, RULES, (1.0, 320, 180), (1.25, 340, 170)); tag(h, 26, 'A TALKING HEAD', 'WRITTEN DOWN IN ABOUT 1125', AMBER)
    elif t < ASKS: im = head(t, .4); cam = drift(t, RULES, ASKS, (1.7, 424, 140), (1.9, 424, 135)); a, b = T(2, 'yes') - .1, T(2, 'no') - .1; t > a and big(h, 120, 'YES', MINT, 'xl', 130); t > b and big(h, 120, 'NO', CORAL, 'xl', 530)
    elif t < HEAD_: im = head(t); cam = drift(t, ASKS, HEAD_, (1.9, 230, 180), (1.6, 290, 170))
    elif t < AWAY: im = head(t, 1.); V.on(t, 'head') and shake(im, t, (364, 40, 486, 220), 3); cam = drift(t, HEAD_, AWAY, (2.0, 424, 140), (2.4, 424, 135)); hot = PINK
    elif t < ILL: im = head(t); cam = drift(t, AWAY, ILL, (2., 180, 200), (2.2, 170, 195)); stamp(h, 440, 110, 'TRIP CANCELLED', CORAL, t, T(3, 'jerusalem') - .1, 5, 'l')
    elif t < SAME: im = lit(head(t), (.6, .7, .7)); cam = drift(t, ILL, SAME, (1.7, 220, 190), (1.3, 290, 180))
    elif t < LEG: im = head(t, .8); cam = drift(t, SAME, LEG, (1.9, 424, 150), (2.3, 424, 140)); big(h, 60, 'JERUSALEM', AMBER, 'xl') if t > T(3, 'jerusalem', 1) - .1 else None
    elif t < GOW: im = head(t); cam = drift(t, LEG, GOW, (1.0, 320, 180), (1.2, 320, 170)); tag(h, 26, 'A LEGEND', None, AMBER) if t < T(4, 'technically') - .1 else None; stamp(h, 320, 60, 'TECHNICALLY CORRECT', MINT, t, T(4, 'technically') - .1, -3, 'l')
    elif t < YEARS: im = lit(B('writer').transpose(0), (.8, .95, 1.12), (77, 165, 90, '#ffb55e', .4 + flick(t))); cam = drift(t, GOW, YEARS, (1.5, 240, 180), (1.8, 230, 175)); tag(h, 26, 'JOHN GOWER', 'IN ABOUT 1390', AMBER)
    elif t < LOST: im = forge(t); cam = drift(t, YEARS, LOST, (1.7, 470, 200), (1.9, 480, 195)); a = T(5, 'seven') - .1; n = 1 + int(6.99 * clamp((t - a) / 1.6)); big(h, 60, f'YEAR {n}', AMBER, 'xl') if t > a else None
    elif t < WHAT: im = forge(t, True); q = T(5, 'because') - .1; cam = drift(t, LOST, q, (1.4, 460, 180), (1.05, 330, 180)) if t < q else drift(t, q, WHAT, (2.2, 165, 210), (2.6, 165, 200)); tag(h, 26, '30 SECONDS', None, CORAL) if t > T(5, 'half') - .1 else None
    elif t < KNOWS: im = crowd(t); phone(im, 'hmm', 320, 344, .8, t); cam = drift(t, WHAT, KNOWS, (1.3, 320, 230), (1.6, 320, 255))
    else: im = crowd(t); phone(im, 'beam', 320, 344, .8, t); cam = drift(t, KNOWS, S.duration, (2.2, 320, 285), (2.8, 320, 300))
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
