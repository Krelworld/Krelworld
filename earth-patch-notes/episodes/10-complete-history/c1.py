from common import *
S = Script(EP / 'c1', TAKE, gaps=[.35, .7, .5, .5, .9, .35, .22, .45, .4], keep=[('about', '370')], lead=.35, tail=.55, maxgap=.2, cast={8: [('king', .6)]}); T = S.at; V = Talk(S); CAPS = S.captions(46)
A = lambda i: T(i) - .16
BUTTER, FIRE, BR, OPENL, END, X1, EG, KING, SRC, ALL = T(0, 'butter') - .12, A(1), A(2), A(3), A(4), A(5), A(6), A(7), A(8), A(9); TIRE = T('king')
CUTS = [0, BUTTER, FIRE, BR, OPENL, END, X1, EG, KING, TIRE, SRC, ALL]
MAN = Image.new('L', (94, 196), 0); ImageDraw.Draw(MAN).polygon([(x - 512, y - 108) for x, y in ((548, 133), (556, 127), (570, 128), (577, 138), (579, 150), (580, 163), (592, 175), (598, 190), (594, 208), (582, 213), (577, 230), (578, 304), (512, 304), (512, 250), (518, 210), (514, 195), (516, 180), (524, 160), (537, 155), (538, 148), (548, 145))], fill=255)
def study(t):
    im = B('butter'); a = np.asarray(im).copy(); a[:, :13] = a[:, 13:26][:, ::-1]; a[:, 624:] = a[:, 608:624][:, ::-1]; im = Image.fromarray(a)
    if t > BUTTER:                                                                    # butter, as he saw it
        k = ease(t, BUTTER, BUTTER + .35); box = (512, 108, 606, 304); c = np.asarray(im.crop(box)).astype(np.float32); g = c.mean(2, keepdims=True); m = np.array(MAN).astype(np.float32)[..., None] / 255 * k * .85; y = np.clip(g * np.array([2.1, 1.75, .75]) + np.array([92, 72, 22]), 0, 255); im.paste(Image.fromarray((c * (1 - m) + y * m).astype(np.uint8)), box)
        d = ImageDraw.Draw(im)
        for i in range(9): r = random.Random(i * 5 + 2); q = (t * .55 + r.random()) % 1; x = 530 + 58 * r.random(); y = mix(150 + 60 * r.random(), 300, q * q); d.rectangle((x, y, x + 1, y + 4), fill='#ffe26a')
        d.ellipse((524, 296, 524 + 74 * k, 304), fill='#e8c24a')
    L = Light((.95, .92, .98)); fire(L, 78, 200, 210, t); L.pool(545, 170, 85, '#ffe0a0', .55); im = L.apply(im); sparks(im, t, 78, 215, 60, 110, 20); return im
def egypt(t, look='', letters=1.):
    im = B('egypt'); L = Light((.96, .95, 1.)); [fire(L, x, y, 105, t + x, .45) for x, y in ((42, 62), (196, 104), (292, 130))]; im = L.apply(im); d = ImageDraw.Draw(im)
    for k in range(int(20 * letters)):                                                # the new invention, escaping
        r = random.Random(k * 3); q = (t * .16 + r.random()) % 1; x = 492 - 260 * q + 16 * math.sin(t + k); y = 220 - 130 * q + 40 * r.random(); text(im, x, y, random.Random(k).choice('ABGDEHIKLMNOPRSTU'), 's', '#ffe08a' if k % 2 else '#7fd8c8', outline=1) if .05 < q < .9 else None
    return im
def plato(t):
    im = B('plato'); L = Light((.97, .97, 1.)); fire(L, 241, 198, 150, t, .5, '#ffc070'); im = L.apply(im); d = ImageDraw.Draw(im)
    for j in range(22): r = random.Random(j * 9); x, y = 480 + 95 * r.random(), 25 + 60 * r.random(); math.sin(t * 2 + j) > .5 and d.point((x, y), fill='#ffffff')
    return im
def scene(t):
    h = hud(); show = True
    if t < FIRE:
        im = study(t); cam = drift(t, 0, FIRE, (2.5, 540, 150), (1.75, 520, 190))
        if t < BUTTER: tag(h, 26, 'A SCHOLAR', '1600S', AMBER)
        else: stamp(h, 320, 52, 'MADE OF BUTTER', AMBER, t, BUTTER + .05, -3, 'big')
    elif t < BR:
        im = study(t); cam = drift(t, FIRE, BR, (1.35, 400, 180), (1.02, 320, 180)); k = ease(t, FIRE + .2, FIRE + 1.); d = ImageDraw.Draw(h); x0, x1 = 160, mix(160, 505, k)
        d.line((x0, 232, x1, 232), fill=INK, width=5); d.line((x0, 232, x1, 232), fill=MINT, width=2); [d.line((x, 225, x, 239), fill=MINT, width=2) for x in (x0, x1)]; tag(h, 180, 'SAFE DISTANCE', None, MINT, 330) if k > .9 else None
    elif t < OPENL:
        im = hall(t); brain(im, 'look' if t < T(2, 'experts') else 'gasp', 169, 252, 1., t, shadow='#7a5636'); cam = drift(t, BR, OPENL, (2.6, 172, 205), (1.9, 185, 220)); tag(h, 26, 'A BRAIN') if t < T(2, 'according') - .1 else None
        if t > T(2, 'two') - .2: k = ease(t, T(2, 'two') - .2, T(2, 'years')); tag(h, 26, f'{count(2400 * k)} YEARS', 'ROTTING FOR', CORAL)
    elif t < END:
        th = {k: s for k, s, a in (('l', NOVEL, 'novels'), ('r', GRID, 'crosswords'), ('l2', PINBALL, 'pinball'), ('r2', LOO, 'toilet')) if t > T(3, a) - .1}; im = hall(t, th); cam = drift(t, OPENL, END, (1.0, 320, 180), (1.32, 320, 215)); brain(im, 'behind', 320, 330 - 20 * ease(t, OPENL, END), 1.25 - .25 * ease(t, OPENL, END), t)
        if t < T(3, 'novels') - .3: k = ease(t, OPENL + .15, OPENL + .5); big(h, mix(56, 44, k), 'THE COMPLETE', CREAM, 'big'); big(h, mix(118, 100, k), 'HISTORY OF BRAINROT', AMBER, 'huge')
        else:
            for a, s, x, y in (('novels', 'NOVELS', 170, 120), ('crosswords', 'CROSSWORDS', 470, 120), ('pinball', 'PINBALL', 232, 92), ('toilet', 'A TOILET', 408, 92)): tag(h, y, s, None, AMBER, x) if T(3, a) - .1 < t < T(3, a) + 1.5 else None
    elif t < X1:
        im = hall(t, dict(l=NOVEL, r=GRID, l2=PINBALL, r2=LOO)); brain(im, 'shrug', 320, 318, 1.5, t); cam = drift(t, END, X1, (1.5, 320, 240), (2., 320, 262)); tag(h, 26, 'WAS ANYBODY RIGHT?', None, MINT) if t > T(4, 'whether') - .1 else None
    elif t < EG: im, cam, h = exhibit(t, X1, EG, 'ONE', 'WRITING', SCROLL, 'l')
    elif t < KING:
        im = egypt(t, letters=ease(t, T(6, 'alphabet') - .3, T(6, 'alphabet') + 1.)); cam = drift(t, EG, T(6, 'takes'), (1.12, 330, 180), (1.6, 478, 160)) if t < T(6, 'takes') else drift(t, T(6, 'takes'), KING, (1.25, 380, 175), (1.05, 320, 180))
        if t < T(6, 'god') - .1: tag(h, 26, 'PLATO', 'AROUND 370 BC', AMBER)
        elif t < T(6, 'takes'): tag(h, 26, 'THE ALPHABET', 'NEW!', MINT)
        else:
            card(h, 222, 22, 418, 98, 'IT WILL IMPROVE', MINT); d = ImageDraw.Draw(h)
            for i, (s, a) in enumerate((('WISDOM', T(6, 'wiser')), ('MEMORY', T(6, 'memories')))): text(h, 270, 56 + 24 * i, s, 'm', MINT if t > a else '#7485b8', 'lm', 0); y = 56 + 24 * i; t > a and d.line((244, y, 249, y + 5, 259, y - 6), fill=MINT, width=3)
    elif t < SRC:
        im = egypt(t, letters=.6); im = V.jolt(im, t, 'king', (118, 108, 176, 172), 3); z = ease(t, TIRE - .2, TIRE); cam = drift(t, KING, TIRE, (1.5, 200, 165), (1.95, 170, 155)); cam = (cam[0] + .7 * z, mix(cam[1], 150, z), mix(cam[2], 140, z))
        if t < TIRE - .1:
            for a, b, s in ((T(7, 'stop') - .1, T(7, 'seem') - .2, 'PEOPLE WILL STOP REMEMBERING'), (T(7, 'seem') - .2, T(7, 'nothing') - .2, 'SEEM TO KNOW: EVERYTHING'), (T(7, 'nothing') - .2, TIRE, 'ACTUALLY KNOW: NOTHING')): tag(h, 26, s, 'THE KING', CORAL) if a < t < b else None
        else: show = False; stamp(h, 320, 60, 'TIRESOME', CORAL, t, T('king', 'tiresome') - .05, -3, 'big'); caption(h, CAPS, t, CAPY, CORAL)
    elif t < ALL:
        im = plato(t); cam = drift(t, SRC, ALL, (1.15, 300, 180), (1.4, 270, 190)); k = ease(t, T(8, 'tells') - .2, T(8, 'tells') + .1)
        if k: plate(h, 330, 60, 606, 156, SKY); d = ImageDraw.Draw(h); d.ellipse((342, 72, 366, 96), fill='#c98a5a', outline=CREAM); text(h, 376, 78, 'PHAEDRUS', 's', SKY, 'lm', 0); text(h, 376, 93, '2,400 YEARS AGO', 's', '#8d9bcb', 'lm', 0); text(h, 344, 118, 'YOU CAN EASILY INVENT', 'm', CREAM, 'lm', 0); text(h, 344, 140, 'TALES OF EGYPT', 'm', CREAM, 'lm', 0)
    else:
        im = plato(t); im = frost(im, .55); cam = drift(t, ALL, S.duration, (1.4, 270, 190), (1.55, 260, 195)); card(h, 166, 70, 474, 192, 'ALL IN ONE CONVERSATION'); d = ImageDraw.Draw(h)
        for i, (s, a) in enumerate((('NEW TECHNOLOGY', T(9, 'technology')), ('PANIC', T(9, 'panic')), ("'SOURCE?'", T(9, 'source')))):
            y = 104 + 28 * i; on = t > a - .1; text(h, 226, y, s, 'l', AMBER if on else '#5a689c', 'lm', 0); d.rectangle((190, y - 9, 208, y + 9), outline='#8d9bcb', width=2); on and d.line((193, y, 198, y + 6, 207, y - 8), fill=MINT, width=3)
    if show: caption(h, CAPS, t, CAPY, CORAL if V.on(t, 'king') else AMBER)
    return im, cam, h
