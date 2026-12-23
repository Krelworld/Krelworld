from common import *
from c1 import street
S = Script(EP / 'c3', TAKE, gaps=[.5, .5, .45, .55, .5], lead=.35, tail=.8, maxgap=.2, cast={3: [('warde', .35)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
AWAY, FOLLOW, TEMPT, DONT, MEN, ROB, HOOK, PINC, LEATH, SAID, WARDE, ROAR, LOOK, HAD, HOUR, HUNG, LISTEN, WEEK, COST, EGGS_, MASON, DAYW, LORD, PIG_ = A(0, 'put'), A(1), A(1, 'and'), A(1, 'please'), A(2), A(2, 'they', 1), A(2, "they'd", 0), A(2, "they'd", 1), A(2, 'and', 1), A(2, 'it'), T('warde') - .1, A(3), A(3, 'then'), A(3, 'and', 1), A(3, 'they', 2), A(3, 'with'), A(4), A(4, 'give'), A(5), A(5, 'ten'), A(5, 'the', 1), A(5, 'so'), A(5, "you're"), A(5, "you're", 1)
CUTS = [0, AWAY, FOLLOW, TEMPT, DONT, MEN, ROB, LEATH, WARDE, ROAR, LOOK, HAD, HOUR, HUNG, LISTEN, WEEK, COST, EGGS_, MASON, DAYW, LORD, PIG_]
def tongues(t, roar=False):
    im = B('tongues')
    if roar: im = shake(im, t, (280, 160, 316, 200), 3); im = shake(im, t, (376, 156, 414, 194), 3, 15)
    return im
def pill(t, tongue=False): im = B('pillory'); tongue and item(im, TONGUE, 372, 184, .34, 6 * math.sin(t * 3)); return im
def cook(t): im = B('cookshop'); im = lit(im, (.95, .95, 1.), (320, 170, 130, '#ff9a3c', .3 + flick(t))); return im
def scene(t):
    h = hud(); hot = AMBER
    if t < AWAY: im = lit(B('gate'), (.97, .97, 1.), (320, 150, 130, '#ffd9a0', .2)); you(im, 'walk', 320, 334, .8, t); cam = drift(t, 0, AWAY, (1.2, 320, 200), (1.4, 320, 225)); tag(h, 26, 'DAY 1', None, MINT)
    elif t < FOLLOW: im = void(t); phone(im, 'caught' if t < AWAY + 1. else 'nap', 320, 292 + 60 * ease(t, AWAY + .5, AWAY + 1.6), 1.7, t); cam = (1.2, 320, 200); stamp(h, 320, 60, 'HIDE IT', CORAL, t, AWAY + .2, -4, 'xl')
    elif t < TEMPT: im = street(t); you(im, 'shrug', 322, 236, .62, t); cam = drift(t, FOLLOW, TEMPT, (1.4, 322, 190), (1.8, 322, 190)); [text(h, 130 + 95 * k, 60 + 26 * (k % 2), '? ? ?', 'l', AMBER) for k in range(5) if t > FOLLOW + .4 + .25 * k]
    elif t < DONT: im = street(t); you(im, 'hello', 322, 236, .62, t); cam = drift(t, TEMPT, DONT, (2.2, 322, 186), (2.6, 322, 178))
    elif t < MEN: im = tongues(t); cam = drift(t, DONT, MEN, (1.0, 320, 180), (1.25, 330, 180)); stamp(h, 320, 66, 'PLEASE DO NOT', CORAL, t, DONT + .1, -4, 'xl')
    elif t < ROB: im = tongues(t); a = T(2, 'and') - .1; cam = drift(t, MEN, a, (2.2, 280, 190), (2.4, 280, 185)) if t < a else drift(t, a, ROB, (2.2, 396, 190), (2.4, 396, 185)); rec(h, 'JOHN WARDE' if t < a else 'RICHARD LYNHAM', 1380)
    elif t < LEATH: im = tongues(t, t < HOOK); cam = drift(t, ROB, HOOK, (1.4, 330, 180), (1.7, 335, 170)) if t < HOOK else drift(t, HOOK, LEATH, (3., 320, 115), (3.3, 318, 112)); t > HOOK and tag(h, 26, 'THE HOOK' if t < PINC else 'THE PINCERS', None, AMBER)
    elif t < WARDE: im = void(t, '#ff8fa0'); item(im, TONGUE, 320, 284, 3.2, 5 * math.sin(t * 2.2)); twinkle(im, t, 270, 90, 370, 280, 6); cam = drift(t, LEATH, WARDE, (1.0, 320, 180), (1.2, 320, 185)); tag(h, 26, 'LEATHER, SILVER EDGE', None, AMBER) if t > T(2, 'silver') - .1 else None
    elif t < ROAR: im = tongues(t, True); cam = drift(t, WARDE, ROAR, (2.4, 300, 185), (3.2, 299, 184)); hot = PINK
    elif t < LOOK: im = tongues(t, t > T(3, 'roared') - .3); cam = drift(t, ROAR, LOOK, (1.5, 335, 180), (1.9, 335, 160))
    elif t < HAD: im = lit(B('court'), (.95, .95, 1.), (320, 120, 120, '#ffd9a0', .25)); cam = drift(t, LOOK, HAD, (1.3, 320, 180), (1.9, 320, 185))
    elif t < HOUR: im = void(t, '#ff8fa0'); item(im, TONGUE, 230, 280, 2.6, 5); item(im, TONGUE.transpose(0), 410, 280, 2.6, -5); cam = drift(t, HAD, HOUR, (1.0, 320, 180), (1.1, 320, 185)); stamp(h, 320, 60, 'TONGUES FOUND: 2', CORAL, t, T(3, 'tongues') - .3, -3, 'xl')
    elif t < HUNG: im = pill(t, True); cam = drift(t, HOUR, HUNG, (1.0, 320, 180), (1.7, 372, 170)); a = T(3, 'three') - .1; tag(h, 26, '1 HOUR, 3 DAYS' if t > a else '1 HOUR', None, AMBER)
    elif t < LISTEN: im = pill(t, True); cam = drift(t, HUNG, LISTEN, (2.8, 372, 165), (3.2, 372, 168)); score(h, t, HUNG, 'NO TONGUE', 4, 1, 5)
    elif t < WEEK: im = lit(street(t), (.85, .85, .95), (322, 190, 60, GLOW, .3)); you(im, 'walk', 322, 236, .62, t); cam = drift(t, LISTEN, WEEK, (1.4, 322, 190), (2.0, 322, 188)); tag(h, 26, 'JUST LISTEN', None, MINT)
    elif t < COST: im = void(t); phone(im, 'quiet', 320, 292, 1.7, t); cam = drift(t, WEEK, COST, (1.2, 320, 195), (1.35, 320, 200)); tag(h, 26, 'DAY 7', None, MINT)
    elif t < EGGS_: im = cook(t); cam = drift(t, COST, EGGS_, (1.0, 320, 180), (1.7, 320, 200)); a = T(5, 'eightpence') - .1; tag(h, 26, 'BEST ROAST PIG: 8 PENCE' if t > a else 'THE PRICE LIST', '1378: REAL RECORD', AMBER) if t > T(5, '1378') - .1 else None
    elif t < MASON: im = void(t, '#ffb03c'); item(im, EGGS, 240, 280, 2.8); item(im, COIN, 430, 262, 2.6); cam = drift(t, EGGS_, MASON, (1.0, 320, 180), (1.12, 320, 185)); tag(h, 26, '10 EGGS: 1 PENNY', None, AMBER)
    elif t < DAYW: im = sheet(120, 18, 520, 420); text(im, 148, 84, "A MASON'S DAY", 'xl', '#3a2a1c', 'lm', 0); a = T(5, 'sixpence') - .1; t > a and text(im, 148, 140, '6 PENCE', 'big', '#7a1f1f', 'lm', 0); lines(im, t, 148, 182, 490, 12, 13); cam = drift(t, MASON, DAYW, (1.0, 320, 180), (1.08, 320, 172)); tag(h, 26, "THE CITY'S LIMIT, 1350", None, AMBER) if t > MASON + .6 else None; band(h)
    elif t < LORD: im = void(t, '#ffb03c'); item(im, PIG, 320, 288, 3.4, 1.5 * math.sin(t * 2)); cam = drift(t, DAYW, LORD, (1.0, 320, 185), (1.15, 320, 190)); tag(h, 26, 'MORE THAN A DAY', None, CORAL)
    elif t < PIG_: im = lit(B('hall'), (.9, .9, 1.)); cam = drift(t, LORD, PIG_, (1.5, 320, 120), (1.7, 320, 110))
    else: im = cook(t); you(im, 'hello', 190, 336, 1., t); cam = drift(t, PIG_, S.duration, (1.3, 300, 215), (1.6, 290, 220)); tag(h, 26, 'GOAL: PIG', None, MINT) if t > T(5, 'pig', 1) - .1 else None
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
