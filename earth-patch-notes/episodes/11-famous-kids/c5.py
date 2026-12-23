from common import *
S = Script(EP / 'c5', TAKE, gaps=[.5, .45, .5, .4, .55, .45], lead=.4, tail=.9, maxgap=.2, cast={2: [('greene', .6)], 4: [('priest', .6)], 6: [('santa', .6)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
NAME, CERT, WRIT, GREE, RUM, PRI, NEWS, EITH, VERD, THREE, SANTA, ASKS, REQ, FAIR = A(0, 'her'), A(1), A(1, 'writer') - .15, T('greene') - .1, A(2), A(3), A(3, 'newspapers') - .2, A(3, 'either'), T('priest') - .1, A(4), A(5), A(5, 'and') , T('santa') - .1, A(6)
CUTS = [0, NAME, CERT, WRIT, GREE, RUM, PRI, NEWS, EITH, VERD, THREE, SANTA, ASKS, REQ, FAIR]
def lot(t, a=.95): im = lit(B('soundstage'), (a, a, 1.), (323, 230, 80, '#ffe2a8', .45 + flick(t)), (420, 65, 60, '#ffe2a8', .3)); motes(im, t, 30, '#ffe9b8', 60, 250); return im
def corridor(t):
    im = B('priest')
    if V.on(t, 'priest'): src = im.copy(); q = t - T('priest'); im.paste(src.crop((340, 118, 432, 214)), (340 + round(1.4 * math.sin(q * 30)), 118 - round(3 * abs(math.sin(q * 12)))), oval(92, 96))
    return lit(im, (.95, .95, 1.), (570, 60, 70, '#ffb55e', .3 + flick(t)), (178, 90, 50, '#ffb55e', .3 + flick(t, 3)))
def grotto(t):
    im = B('santa')
    if V.on(t, 'santa'): src = im.copy(); q = t - T('santa'); im.paste(src.crop((374, 76, 470, 180)), (374, 76 - round(3 * abs(math.sin(q * 15)))), oval(96, 104)); im.paste(src.crop((322, 150, 372, 206)), (322, 150 + round(3 * math.sin(q * 22))), oval(50, 56))
    d = ImageDraw.Draw(im)
    for k in range(26): g = random.Random(k); x, y = 50 + g.random() * 170, 30 + g.random() * 200; on = math.sin(t * 4 + k * 1.7) > .2; on and abs(x - 135) < (y - 5) * .42 and d.rectangle((x - 1, y - 1, x + 2, y + 2), fill=('#ffe27a', '#ff6a5a', '#7ae0ff')[k % 3])
    im = lit(im, (.95, .95, 1.), (420, 130, 90, '#ffd9a0', .3)); snow(im, t, 34, big=.2); return im
def ages(h, t, rows):
    card(h, 130, 54, 510, 60 + 34 * len(rows) + 16, None, AMBER)
    for i, (a, s, v, c) in enumerate(rows):
        if t > a: y = 82 + 34 * i; text(h, 150, y, s, 'm', CREAM, 'lm', 0); text(h, 490, y, v, 'l', c, 'rm', 0)
def scene(t):
    h = hud(); hot = AMBER
    if t < NAME: im = lot(t); cam = drift(t, 0, NAME, (1.0, 320, 180), (1.35, 325, 195)); a = T(0, 'biggest') - .1; tag(h, 26, 'NO. 1 AT THE BOX OFFICE', '1938', AMBER) if t > a else None
    elif t < CERT: im = lot(t); cam = drift(t, NAME, CERT, (1.9, 325, 215), (2.3, 325, 220)); a = T(0, 'nobody') - .1; tag(h, 26, 'SHIRLEY TEMPLE', 'AGE 10. PROBABLY', AMBER)
    elif t < WRIT:
        im = sheet(130, 26, 510, 400); d = ImageDraw.Draw(im); a = T(1, 'altered') - .1; b = T(1, 'younger') - .3; text(im, 320, 56, 'CERTIFICATE OF BIRTH', 'l', '#3a2a1c', outline=0); d.line((150, 76, 490, 76), fill='#8a7450', width=2); [(text(im, 156, y, s, 's', '#6a5238', 'lm', 0), d.line((230, y + 8, 480, y + 8), fill='#c2b086')) for y, s in ((106, 'NAME'), (226, 'PLACE'))]; text(im, 236, 104, 'SHIRLEY JANE', 'm', '#3a2a1c', 'lm', 0); text(im, 236, 224, 'SANTA MONICA', 'm', '#3a2a1c', 'lm', 0); text(im, 156, 166, 'YEAR', 's', '#6a5238', 'lm', 0); text(im, 236, 164, '1928', 'big', '#3a2a1c', 'lm', 0)
        if t > a: k = ease(t, a, a + .5); d.line((230, 165, 230 + 84 * k, 163), fill='#b02a2a', width=5)
        if t > b: text(im, 340, 164, '1929', 'big', '#b02a2a', 'lm', 0)
        cam = drift(t, CERT, WRIT, (1.05, 320, 170), (1.4, 320, 160)); tag(h, 272, 'A RECONSTRUCTION', None, AMBER) if t < a else None
    elif t < GREE: im = lit(B('register'), (.85, .88, 1.), (503, 150, 90, '#ffb55e', .5 + flick(t))); cam = drift(t, WRIT, GREE, (1.6, 440, 200), (1.9, 450, 215)); tag(h, 26, 'GRAHAM GREENE', None, AMBER)
    elif t < RUM:
        im = lot(t, .8); cam = drift(t, GREE, RUM, (1.2, 320, 190), (1.35, 320, 195)); hot = PINK; a = T('greene', 'property') - .1; card(h, 150, 52, 490, 176, None, CORAL); text(h, 170, 74, 'VALUE OF CHILD STAR', 's', CREAM, 'lm', 0); d = ImageDraw.Draw(h); d.line((172, 160, 470, 160), fill='#6f82bb')
        for i in range(8): k = ease(t, a + .32 * i, a + .32 * i + .25); v = 66 * (1 - i / 8.6); d.rectangle((180 + 36 * i, 160 - v * k, 204 + 36 * i, 160), fill=CORAL if i else AMBER)
    elif t < PRI: a = T(2, 'thirty') - .15; im = crushed(t); cam = drift(t, RUM, PRI, (1.3, 240, 230), (1.6, 250, 240)); tag(h, 26, 'EUROPE', 'A RUMOUR', AMBER) if t < a else None; t > a and big(h, 96, 'SHE IS THIRTY', CORAL, 'xl')
    elif t < NEWS: im = corridor(t); cam = drift(t, PRI, NEWS, (1.0, 320, 180), (1.5, 380, 175)); tag(h, 26, 'FROM THE VATICAN', 'ACCORDING TO HER AUTOBIOGRAPHY', AMBER) if t > T(3, 'priest') - .1 else None
    elif t < EITH:
        im = sheet(150, 24, 490, 420); d = ImageDraw.Draw(im); text(im, 320, 50, 'A NEWSPAPER', 'l', '#3a2a1c', outline=0); d.line((166, 70, 474, 70), fill='#3a2a1c', width=2); a = T(3, 'article') - .2; text(im, 320, 100, 'PRIEST VISITS STAR', 'big', '#3a2a1c', outline=0); [d.line((172 + 158 * c, 130 + 9 * k, 310 + 158 * c, 130 + 9 * k), fill='#c2b086', width=2) for k in range(18) for c in (0, 1)]; cam = drift(t, NEWS, EITH, (1.05, 320, 170), (1.25, 320, 150)); stamp(h, 330, 190, 'JUST WRITING AN ARTICLE', SKY, t, a, -4, 'l')
    elif t < THREE: im = corridor(t); on = t > VERD; cam = drift(t, EITH, VERD, (1.6, 390, 170), (2., 392, 165)) if not on else drift(t, VERD, THREE, (2.4, 392, 162), (3., 395, 160)); hot = PINK if on else AMBER; stamp(h, 160, 90, 'NOT THIRTY', MINT, t, T('priest', 'not') + .25, -7, 'big')
    elif t < SANTA: im = lot(t, .7); cam = drift(t, THREE, SANTA, (1.3, 320, 200), (1.45, 320, 205)); ages(h, t, [(THREE, 'HER STUDIO', '9', CORAL), (THREE + .45, 'HER REAL BIRTH CERTIFICATE', '10', MINT), (THREE + .9, 'EUROPE', '30', CORAL)])
    elif t < ASKS: im = grotto(t); cam = drift(t, SANTA, ASKS, (1.0, 320, 180), (1.5, 390, 170)); tag(h, 26, 'DEPARTMENT STORE', 'AGE 6. ALREADY FAMOUS', AMBER) if t > T(5, 'department') - .1 else None
    elif t < FAIR: im = grotto(t); cam = drift(t, ASKS, REQ, (2., 415, 140), (2.2, 415, 135)) if t < REQ else drift(t, REQ, FAIR, (2.4, 415, 140), (2.6, 416, 150)); hot = PINK if t > REQ else AMBER
    else: im = grotto(t); pig(im, 'hope', 268, 304, .9, t); cam = drift(t, FAIR, S.duration, (1.3, 340, 200), (1.45, 335, 210))
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
COMMUTE = str(EP.parent / '10-complete-history/assets/raw/commute_00.png')
def crushed(t): return bob(back(COMMUTE).copy(), t, (0, 100, 620, 330), 44, 1.4, 6)
