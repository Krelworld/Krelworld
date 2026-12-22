from common import *
S = Script(EP / 'c6', TAKE, gaps=[.5, .55, .5, .45, .6], lead=.35, tail=.75, maxgap=.2, cast={5: [('dict', .55)]}); T = S.at; V = Talk(S); CAPS = S.captions(46)
A = lambda i: T(i) - .16
HEAD, OURS, EPS, WAR, SKI, ADULT, CAM_, DIC, NOTH = T(0, 'head') - .5, A(1), A(2), T(2, 'war') - .5, A(3), T(3, 'adults') - .15, A(4), T('dict') - .1, A(5)
CUTS = [0, HEAD, OURS, EPS, WAR, SKI, ADULT, CAM_, DIC, NOTH]
def cathedral(t):
    im = B('toilets'); L = Light((.95, .97, 1.)); [L.pool(x, y, 55, '#ffb55e', .4 + .04 * math.sin(t * 8 + x)) for x, y in ((10, 105), (152, 148), (218, 168), (420, 168), (486, 148), (630, 105))]; return L.apply(im)
def ours(t, up=0.):
    """The museum's own toilet: a brain lives in it."""
    im = frost(cathedral(t), .55); z = 3.; s = LOO.resize((round(LOO.width * z), round(LOO.height * z)), 0); x, y = 320 - s.width // 2, 312 - s.height; im.paste(s, (x, y), s)
    if up > 0:
        b = POSES['proud' if up > .9 else 'gasp']; b = b.resize((round(b.width * 1.15), round(b.height * 1.15)), 0); bx, rim = 335, 212; top = round(rim - b.height * .8 * up); c = b.crop((0, 0, b.width, max(1, rim - top))); im.paste(c, (bx - b.width // 2, top), c)
    L = Light((.95, .95, 1.)); L.pool(330, 190, 190, '#ffe8c0', .4); return L.apply(im)
def tripod(im, x, y, z, t, flip=1):
    d = ImageDraw.Draw(im); y -= abs(5 * math.sin(t * 9 + x)); [d.line((x, y - 34 * z, x + q * 14 * z, y), fill='#2a3050', width=max(2, round(4 * z))) for q in (-1, 0, 1)]; d.rectangle((x - 17 * z, y - 58 * z, x + 17 * z, y - 34 * z), fill='#3a4468', outline=INK, width=2); d.rectangle((x - (28 if flip > 0 else -14) * z, y - 53 * z, x + (-14 if flip > 0 else 28) * z, y - 39 * z), fill='#5a689c', outline=INK, width=2); int(t * 2 + x) % 2 and d.ellipse((x + 6 * z, y - 56 * z, x + 11 * z, y - 51 * z), fill='#ff4a4a')
def page(t, on, glass=0):
    im = Image.new('RGB', (W, H), '#2a1c16'); d = ImageDraw.Draw(im); d.rectangle((92, 0, 548, 360), fill='#efe2c0'); d.rectangle((92, 0, 104, 360), fill='#cdbd95'); d.line((320, 0, 320, 46), fill='#cdbd95')
    for x0 in (124, 336): [d.line((x0, 14 + 9 * k, x0 + 160 + 20 * random.Random(k + x0).random(), 14 + 9 * k), fill='#c8b890', width=2) for k in range(4)]
    text(im, 130, 78, 'skibidi', 'huge', '#2a1c16', 'lm', 0); text(im, 420, 84, 'SKIB-I-DEE', 'm', '#8a6a4a', 'lm', 0); d.line((130, 106, 510, 106), fill='#8a6a4a', width=2)
    for i, (a, s, c) in enumerate(on):
        y = 136 + 44 * i
        if t > a: text(im, 134, y, str(i + 1) if i < 3 else '', 'l', '#b03a2a', 'lm', 0); text(im, 164, y, s, 'l', c, 'lm', 0)
    return im
def scene(t):
    h = hud(); hot = AMBER
    if t < HEAD:
        im = cathedral(t); cam = drift(t, 0, HEAD, (1.0, 320, 180), (1.35, 320, 200)); k = T(0, 'eleven') - .1; tag(h, 26, 'A CARTOON', 'FEBRUARY 2023', AMBER) if t < k else tag(h, 26, '11 SECONDS', 'LENGTH', PINK)
    elif t < OURS:
        im = cathedral(t); cam = drift(t, HEAD, OURS, (2.2, 520, 250), (2.7, 540, 250)); d = ImageDraw.Draw(im); a = T(0, 'sings') - .1
        if t > a: [text(im, 556 + 16 * math.sin(t * 3 + k) + 18 * (k - 1), 252 - 60 * (((t - a) * .7 + k * .3) % 1), '♪' if 0 else 'LA', 's', PINK) for k in range(3)]
    elif t < EPS: im = ours(t, ease(t, T(1, 'own') - .2, T(1, 'own') + .25)); cam = drift(t, OURS, EPS, (1.0, 320, 180), (1.18, 325, 185)); stamp(h, 320, 54, 'NOT IT', CORAL, t, T(1, "isn't") + .1, -4, 'big') if t < T(1, 'belongs') - .4 else tag(h, 20, 'OUR OWN TOILET', None, MINT) if t > T(1, 'own') - .1 else None
    elif t < WAR: im = cathedral(t); cam = drift(t, EPS, WAR, (1.0, 320, 180), (1.6, 320, 220)); tag(h, 26, f"{round(83 * ease(t, EPS + .2, T(2, 'episodes')))} EPISODES", 'AND COUNTING', AMBER)
    elif t < SKI:
        im = frost(cathedral(t), .6); k = clamp((t - WAR) / (SKI - WAR))
        for i in range(4): x = mix(40, 200, k) + 34 * (i % 2) - 40 * (i // 2); y = 236 + 26 * i; stand(im, LOO, x, y - abs(7 * math.sin(t * 8 + i * 2)), .8 + .1 * i)
        for i in range(4): tripod(im, mix(610, 450, k) - 34 * (i % 2) + 40 * (i // 2), 236 + 26 * i, 1. + .12 * i, t + i)
        cam = drift(t, WAR, SKI, (1.05, 320, 200), (1.2, 320, 215)); tag(h, 26, 'TOILETS', None, AMBER, 180) if t > T(2, 'toilets') - .1 else None; tag(h, 26, 'CAMERAS', None, SKY, 460) if t > T(2, 'cameras') - .1 else None; tag(h, 26, 'VS', None, CORAL)
    elif t < ADULT:
        im = hall(t); brain(im, 'joy', 320, 306, 1.35, t); cam = drift(t, SKI, ADULT, (1.3, 320, 225), (1.6, 320, 240)); a = T(3, 'skibidi') - .06
        if t > a: stamp(h, 320, 56, 'SKIBIDI', PINK, t, a, -4, 'big')
        if t > T(3, 'say') - .2: [text(h, x + 6 * math.sin(t * 6 + x), 130 + 34 * (i % 3) + 5 * math.sin(t * 5 + i), 'SKIBIDI', 'm', (AMBER, MINT, SKY, CORAL)[i % 4]) for i, x in enumerate((110, 540, 160, 490, 90, 560)) if t > T(3, 'say') - .2 + .12 * i]
    elif t < CAM_:
        im = hall(t); cam = drift(t, ADULT, CAM_, (1.4, 320, 230), (1.6, 320, 240)); brain(im, 'puzzle', 320, 308, 1.3, t); [text(h, 320 + (i - 1) * 90, 70 - 8 * abs(math.sin(t * 3 + i)), '?', 'big', CORAL) for i in range(3)]
    else:
        on = [(T(4, 'cool') - .1, 'COOL', '#2a6a4a'), (T(4, 'bad') - .1, 'BAD', '#b03a2a'), (DIC, 'WITH NO REAL MEANING', '#2a1c16'), (T('dict', 'joke') - .3, 'AS A JOKE', '#2a1c16')]; im = page(t, on); d = ImageDraw.Draw(im)
        if t > DIC: d.rectangle((156, 211, 172 + width('WITH NO REAL MEANING', 'l'), 238), outline='#e0a020', width=3)
        if t < DIC: cam = drift(t, CAM_, DIC, (1.0, 320, 180), (1.2, 320, 170)); tag(h, 236, 'CAMBRIDGE DICTIONARY', '2025', AMBER) if t < T(4, 'published') else None
        elif t < NOTH: cam = drift(t, DIC, NOTH, (1.35, 290, 190), (1.5, 290, 200)); hot = PINK
        else:
            x, y = 390 + 60 * math.sin(t * 1.6), 262 + 14 * math.sin(t * 2.3); d.line((x + 26, y + 26, x + 62, y + 62), fill='#5a3a20', width=11); d.ellipse((x - 38, y - 38, x + 38, y + 38), fill='#f8f2dc', outline='#3a4468', width=6); d.arc((x - 28, y - 28, x + 28, y + 28), 190, 250, fill='#ffffff', width=3); cam = drift(t, NOTH, S.duration, (1.25, 330, 200), (1.1, 320, 185)); tag(h, 132, 'NOTHING', 'FINDINGS', MINT, 470) if t > T(5, 'nothing') - .1 else None
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
