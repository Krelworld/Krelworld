from common import *
S = Script(EP / 'c2', TAKE, gaps=[.5, .35, .5, .5, .5], lead=.35, tail=.9, maxgap=.2, cast={2: [('prof', .5)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
MARB, SHEEP, MACH, TURN, PROF, SIX, BROKE, CALM, FIVE, TECH, GUL, JOKE = A(0, 'some'), A(0, 'one'), A(1), A(1, 'forty'), T('prof') - .1, A(2), A(2, 'so'), A(3), A(3, 'he'), A(4), A(5), A(5, 'and')
CUTS = [0, MARB, SHEEP, MACH, TURN, PROF, SIX, BROKE, CALM, FIVE, TECH, GUL, JOKE]
def hall(t): im = lit(B('academy'), (.95, .95, 1.), (108, 130, 50, '#ffb55e', .4 + flick(t)), (240, 150, 60, '#ffb55e', .35 + flick(t, 2)), (570, 230, 70, '#ff9a4a', .4 + flick(t, 4))); smoke(im, t, 560, 160, 80, 6, (190, 190, 190), .2); return im
def engine(t, work=1.):
    im = B('engine'); src = im.copy()
    if work:
        for k, x in enumerate((130, 172, 214, 262, 392, 436, 478, 508)): dy = round(3 * work * math.sin(t * 6 + k)); b = (x - 22, 176, x + 22, 250); im.paste(src.crop(b), (b[0], b[1] + dy), oval(44, 74))
        r = random.Random(int(t * 12)); d = ImageDraw.Draw(im); [d.point((x, y), fill='#ffe9b0') for x, y in ((r.randint(215, 425), r.randint(60, 180)) for _ in range(90))]
    return lit(im, (.95, .95, 1.), (58, 120, 60, '#ffb55e', .4 + flick(t)), (580, 120, 60, '#ffb55e', .4 + flick(t, 3)))
def prof(t, talk=False):
    im = B('prof'); src = im.copy()
    if talk: q = t * 1.; im.paste(src.crop((96, 40, 244, 210)), (96 + round(1.6 * math.sin(q * 23)), 40 - round(4 * abs(math.sin(q * 11)))), oval(148, 170)); im.paste(src.crop((0, 126, 66, 206)), (0, 126 - round(5 * abs(math.sin(q * 7)))), oval(66, 80)); im.paste(src.crop((330, 168, 412, 236)), (330, 168 + round(4 * math.sin(q * 7))), oval(82, 68))
    return lit(im, (.95, .95, 1.), (278, 190, 60, '#ffb55e', .4 + flick(t)), (586, 170, 60, '#ffb55e', .4 + flick(t, 2)))
TURNS = [TURN + .5 + 1.05 * k for k in range(4)]
def scene(t):
    h = hud(); hot = AMBER
    if t < MARB: im = hall(t); cam = drift(t, 0, MARB, (1.8, 90, 190), (1.1, 300, 180)); tag(h, 26, "GULLIVER'S TRAVELS", '1726, AND FICTION', AMBER)
    elif t < SHEEP: im = hall(t); cam = drift(t, MARB, SHEEP, (2.1, 200, 205), (2.4, 196, 215)); tag(h, 26, 'MARBLE PILLOW', None, MINT) if t > T(0, 'marble') - .1 else None
    elif t < MACH: im = hall(t); shake(im, t, (346, 206, 412, 280), 2, 9); cam = drift(t, SHEEP, MACH, (2.1, 390, 205), (2.5, 380, 225)); tag(h, 26, 'NAKED SHEEP', None, MINT) if t > T(0, 'naked') - .1 else None
    elif t < TURN: im = engine(t, 0); a = T(1, 'every') - .1; cam = drift(t, MACH, a, (1.0, 320, 180), (1.25, 320, 160)); im = blocks(t, []) if t > a else im; cam = drift(t, a, TURN, (1.0, 320, 180), (1.15, 320, 180)) if t > a else cam; tag(h, 26, 'THE WRITING MACHINE', None, AMBER) if t < a else None
    elif t < PROF:
        a = T(1, 'and', 1) - .1; im = engine(t) if t < a else blocks(t, TURNS); cam = drift(t, TURN, a, (1.5, 200, 190), (1.7, 440, 190)) if t < a else drift(t, a, PROF, (1.3, 320, 180), (1.05, 320, 180))
    elif t < SIX: im = prof(t, V.on(t, 'prof')); q = T('prof', 'might') - .1; cam = drift(t, PROF, q, (1.7, 190, 165), (2.0, 175, 150)) if t < q else drift(t, q, SIX, (1.05, 320, 180), (1.5, 230, 165)); hot = PINK; tag(h, 26, 'NO GENIUS REQUIRED', None, MINT) if t > T('prof', 'theology') - .1 else None
    elif t < BROKE: im = engine(t, 1.4); cam = drift(t, SIX, BROKE, (1.6, 180, 200), (1.4, 260, 190)); tag(h, 26, 'SIX HOURS A DAY', None, AMBER)
    elif t < CALM: a = T(2, 'broken') - .1; im = blocks(t, [BROKE + .3, BROKE + 1.3], (4, 2, 4, ('THUS', 'PIGS', 'OF', 'SOUP')) if t > a else None); cam = drift(t, BROKE, CALM, (1.1, 320, 180), (1.9, 320, 180)); tag(h, 26, 'VOLUME SEVEN', None, AMBER) if t < a else None
    elif t < FIVE: im = prof(t); cam = drift(t, CALM, FIVE, (2.2, 170, 140), (2.4, 168, 136)); tag(h, 26, 'NOT WORRIED', None, MINT)
    elif t < TECH:
        a = T(3, 'five') - .1; n = int(500 * ease(t, a, a + 1.4)); im = Image.new('RGB', (W, H), '#0c0a14') if t > a else engine(t); m = small(); k = min(60, n * 60 // 500 + 1) if t > a else 0; [im.paste(m, (4 + 64 * (i % 10), 60 + 42 * (i // 10))) for i in range(k)]; cam = drift(t, FIVE, a, (1.3, 320, 180), (1.05, 320, 180)) if t < a else (1., 320, 180); t > a and big(h, 36, f'+{n} MACHINES', AMBER)
    elif t < GUL: im = prof(t); cam = drift(t, TECH, GUL, (1.3, 270, 170), (1.7, 180, 145)); tag(h, 26, 'FUNDING ROUND', None, MINT) if t > T(4, 'news') - .1 else None
    elif t < JOKE: im = hall(t); cam = drift(t, GUL, JOKE, (2.4, 62, 165), (2.7, 60, 155)); tag(h, 26, 'BEING POLITE', None, MINT)
    else: im = lit(B('engine'), (.55, .58, .8), (320, 150, 130, '#ffcf8a', .5)); bucket(im, 'half', 470, 330, 1.3, t); cam = drift(t, JOKE, S.duration, (1.3, 380, 220), (1.05, 320, 180)); k = ease(t, JOKE + .3, T(5, 'years')); big(h, 60, str(int(mix(1726, 1984, k))), AMBER, 'xl')
    if T(1, 'every') - .1 < t < TURN or T(1, 'and', 1) - .1 < t < PROF or BROKE <= t < CALM: band(h)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
_m = []
def small():
    if not _m: _m.append(B('engine').crop((60, 0, 580, 340)).resize((60, 40), Image.BOX))
    return _m[0]
