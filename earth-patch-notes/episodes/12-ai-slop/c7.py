from common import *
S = Script(EP / 'c7', TAKE, gaps=[.5, .55, .5, .5, .5], lead=.35, tail=1., maxgap=.2, cast={2: [('zoo', .5)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
EVERY, PRAC, NOTH, LION, MADE, ANN, ZOO, MOD, SAME, MIS, ONL, NOAI, NOJ, PART, PIC, HAND = A(0, 'they'), A(0, 'one'), A(1), A(1, 'but'), A(1, 'it', 1), A(1, 'and'), T('zoo') - .1, A(2), A(3), A(3, 'somebody'), A(3, 'and'), A(3, 'there'), A(3, 'there', 1), A(4), A(4, 'who'), A(5)
CUTS = [0, EVERY, PRAC, NOTH, LION, MADE, ANN, ZOO, MOD, SAME, MIS, ONL, NOAI, NOJ, PART, PIC, HAND]
def lions(t, wake=False):
    im = B('lions'); src = im.copy(); y = round(1.4 * math.sin(t * 1.8)); im.paste(src.crop((322, 170, 416, 212)), (322, 170 - (y > 0)), oval(94, 42)); im.paste(src.crop((462, 184, 558, 224)), (462, 184 - (y < 0)), oval(96, 40)); im.paste(src.crop((496, 148, 574, 182)), (496, 148 - (y > 0)), oval(78, 34))
    if wake: im = shake(im, t, (418, 140, 462, 190), 3, 13)
    return lit(im, (.97, .98, 1.), (93, 165, 80, '#ffb55e', .4 + flick(t)))
def street(t): im = B('street'); src = im.copy(); im.paste(src.crop((374, 190, 422, 248)), (374, 190 + round(1.2 * math.sin(t * 2))), oval(48, 58)); return lit(im, (.97, .97, 1.), (333, 70, 80, '#ffb55e', .45 + flick(t)), (400, 230, 80, '#ffb55e', .2))
def drill(t, prowl=1.):
    im = B('jaguar'); src = im.copy(); b = (300, 130, 412, 300); im.paste(src.crop(b), (300 + round(3 * prowl * math.sin(t * 2.2)), 130 - round(3 * prowl * abs(math.sin(t * 4.4)))), oval(112, 170))
    for k, x in enumerate((40, 92, 138, 172)): dy = round(1.5 * max(0, math.sin(t * 3 + k * 1.7))); bb = (x - 26, 130, x + 26, 240); im.paste(src.crop(bb), (bb[0], 130 - dy), oval(52, 110))
    motes(im, t, 26, '#ffe9b8', 40, 320); return im
def scene(t):
    h = hud(); hot = AMBER
    if t < EVERY: im = lions(t); cam = drift(t, 0, EVERY, (1.0, 320, 180), (1.25, 350, 180)); tag(h, 26, 'AKRON, OHIO', 'NOVEMBER 2026', AMBER)
    elif t < PRAC: im = lions(t); cam = drift(t, EVERY, PRAC, (2., 130, 200), (1.8, 160, 200)); tag(h, 26, 'ANNUAL DRILL', None, AMBER)
    elif t < NOTH: im = lions(t); cam = drift(t, PRAC, NOTH, (1.6, 450, 190), (2.2, 440, 185))
    elif t < LION: im = lions(t); cam = drift(t, NOTH, LION, (2.8, 368, 192), (2.8, 372, 192)); stamp(h, 150, 70, 'STILL IN', MINT, t, T(1, 'got') - .1, -6, 'big')
    elif t < MADE: a = T(1, 'lion') - .15; im = street(t); cam = drift(t, LION, a, (1.9, 110, 200), (1.6, 200, 200)) if t < a else drift(t, a, MADE, (2., 400, 225), (2.4, 405, 232)); tag(h, 26, 'NEXT TO A BIN', None, AMBER) if t > T(1, 'bin') - .1 else None
    elif t < ANN: im = street(t); cam = drift(t, MADE, ANN, (1.2, 340, 185), (1.05, 330, 180)); stamp(h, 330, 120, 'MADE WITH AI', CORAL, t, MADE + .3, -7, 'big')
    elif t < ZOO: im = lions(t); cam = drift(t, ANN, ZOO, (1.05, 320, 180), (1.2, 400, 180))
    elif t < MOD: im = lions(t, V.on(t, 'zoo')); q = T('zoo', 'in') - .1; cam = drift(t, ZOO, q, (2.4, 440, 175), (2.8, 440, 172)) if t < q else drift(t, q, MOD, (1.6, 450, 185), (1.3, 420, 182)); hot = PINK; tag(h, 26, 'THE ZOO', None, MINT)
    elif t < SAME: im = street(t) if t < A(2, 'except') else drill(t); a = A(2, 'except'); cam = drift(t, MOD, a, (1.5, 390, 210), (1.7, 395, 215)) if t < a else drift(t, a, SAME, (2.2, 90, 200), (2., 110, 200)); tag(h, 26, 'A VERY MODERN STORY', None, CORAL) if t < a else None
    elif t < MIS: im = drill(t); cam = drift(t, SAME, MIS, (2., 110, 200), (1.7, 130, 200)); tag(h, 26, 'SAME ZOO, SAME DRILL', '2018', AMBER)
    elif t < ONL: im = drill(t); cam = drift(t, MIS, ONL, (2.2, 585, 190), (2.6, 588, 180)); tag(h, 26, 'MISHEARD', None, CORAL) if t > T(3, 'misheard') - .1 else None
    elif t < NOAI:
        im = Image.new('RGB', (W, H), '#10142a'); d = ImageDraw.Draw(im); [d.line((0, y, W, y), fill='#151a35') for y in range(0, H, 12)]; q = T(3, 'escaped') - .1
        for k, (s, side) in enumerate((('IS IT TRUE?', 0), ('STAY INDOORS', 1), ("IT'S A JAGUAR", 0), ('A WHAT', 1))):
            a = ONL + .15 + (NOAI - ONL - .8) * k / 4
            if t > a: w = width(s, 'l') + 36; x0 = 130 if not side else 510 - w; y = 60 + 52 * k; z = ease(t, a, a + .15); d.rounded_rectangle((x0, y + 10 * (1 - z), x0 + w, y + 38), 10, fill='#2a3a7a' if side else '#e6ecff', outline='#0a0a16', width=2); text(im, x0 + w / 2, y + 19, s, 'l', CREAM if side else '#1a1a2e', outline=0)
        cam = (1.0 + .02 * (t - ONL), 320, 180); text(h, 320, 282, 'RECONSTRUCTION', 's', '#7485b8')
    elif t < PART: im = drill(t); im = lit(im, (.6, .62, .75)); cam = drift(t, NOAI, PART, (1.2, 460, 120), (1.1, 420, 130)); checks = ((T(3, 'ai') - .3, 'AI'), (T(3, 'jaguar', 1) - .2, 'JAGUAR')); card(h, 210, 60, 430, 160, 'ACTUALLY PRESENT', AMBER); [(text(h, 236, 98 + 34 * i, s, 'l', CREAM, 'lm', 0), text(h, 408, 98 + 34 * i, 'NO', 'l', CORAL, 'rm', 0)) for i, (a, s) in enumerate(checks) if t > a]
    elif t < PIC: im = drill(t, 1.4); cam = drift(t, PART, PIC, (1.0, 320, 180), (1.7, 350, 200)); tag(h, 26, 'THE PART OF THE JAGUAR', None, AMBER)
    elif t < HAND: a = T(4, 'picture') - .1; im = drill(t, 1.4); cam = drift(t, PIC, a, (1.9, 352, 205), (2.6, 360, 195)) if t < a else drift(t, a, HAND, (3.4, 372, 200), (3.8, 372, 200))
    else: im = drill(t); bucket(im, 'full', 480, 320, 1.1, t); cam = drift(t, HAND, S.duration, (1.6, 400, 210), (1.1, 350, 185)); stamp(h, 200, 90, 'THE OLD WAY', MINT, t, T(5, 'hand') - .1, -6, 'big')
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
