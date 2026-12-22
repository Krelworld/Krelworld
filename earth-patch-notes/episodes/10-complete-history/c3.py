from common import *
S = Script(EP / 'c3', TAKE, gaps=[.35, .45, .4, .7, .5, .4, .45, .4, .5, .7], lead=.35, tail=.7, maxgap=.2, cast={2: [('doctor', .5)], 6: [('critic', .55)], 8: [('swan', .45)]}); T = S.at; V = Talk(S); CAPS = S.captions(46)
A = lambda i: T(i) - .16
FACE, JOL, WALL, SPARE, X3, TRAIN, CRIT, WIM, ZOO, SWAN, KEEP, PEN, NYT = A(1), T('doctor') - .1, A(2), A(3), A(4), A(5), T('critic') - .1, A(6), A(7), T('swan') - .1, A(8), A(9), A(10)
CUTS = [0, FACE, JOL, WALL, SPARE, X3, TRAIN, CRIT, WIM, ZOO, SWAN, KEEP, PEN, NYT]
RIDER = ((221, 179), (305, 183), (395, 180), (486, 187), (577, 183))
def road(t):
    im = B('bicycles'); q = np.asarray(im).copy(); im = Image.fromarray(q)
    for i, (x, y) in enumerate(RIDER): b = (x - 34, y - 34, x + 34, 356); c = im.crop(b); dy = round(1.6 * math.sin(t * 7 + i * 1.7)); m = Image.new('L', c.size, 0); ImageDraw.Draw(m).rounded_rectangle((6, 6, c.width - 7, c.height - 4), 14, fill=255); im.paste(c, (b[0], b[1] + dy), m) if dy else None
    d = ImageDraw.Draw(im)
    for k in range(26): r = random.Random(k); q = (t * .16 * (1 + r.random()) + r.random()) % 1; x = (r.random() * 640 + 50 * math.sin(t + k)) % 640; d.rectangle((x, q * 350, x + 2, q * 350 + 1), fill=('#e08a3a', '#c8602a', '#f0b04a')[k % 3])
    return im
def gallery(t, n=9):
    """Three portraits of ailments that were not, strictly, brains."""
    a = np.zeros((H, W, 3), np.float32) + np.array([42, 34, 58]); a[:, ::2] *= .97; a[236:] = np.array([48, 28, 26]); a[236:240] = np.array([96, 58, 40]); a[318:] = np.array([20, 18, 34]); im = Image.fromarray(a.astype(np.uint8)); d = ImageDraw.Draw(im); [d.rectangle((x, 250, x + 56, 306), outline='#2c1818', width=2) for x in range(12, 640, 72)]
    src = B('bicycles')
    for i, (x, rx) in enumerate(((150, 1), (320, 3), (490, 0))):
        if i >= n: continue
        p = src.crop((RIDER[rx][0] - 17, RIDER[rx][1] - 20, RIDER[rx][0] + 17, RIDER[rx][1] + 20)).resize((102, 120), 0); q = ImageDraw.Draw(p)
        if i == 1: [(q.ellipse((ex - 14, 49, ex + 14, 75), outline='#1a1020', width=6), q.ellipse((ex - 13, 50, ex + 13, 74), outline='#d8a84a', width=3)) for ex in (39, 68)]; q.line((2, 58, 25, 61), fill='#5a3a20', width=4); q.line((82, 61, 100, 58), fill='#5a3a20', width=4)
        if i == 2:
            for c in range(4): q.rounded_rectangle((8 + c * 22, 86 - 5 * (c % 2), 32 + c * 22, 122), 3, fill='#fff5d9', outline='#1a1020', width=2); q.rectangle((16 + c * 22, 96, 22 + c * 22, 102), fill='#d03a3a' if c % 2 else '#1a1020')
        d.rectangle((x - 63, 70, x + 62, 213), fill='#5a3a14'); d.rectangle((x - 60, 73, x + 59, 210), fill='#c9963e'); d.rectangle((x - 55, 78, x + 54, 205), fill='#4a2c10'); im.paste(p, (x - 51, 82)); d.rectangle((x - 30, 219, x + 30, 229), fill='#c9963e')
    L = Light((.6, .6, .72)); [L.pool(x, 120, 120, '#ffdca0', .85) for x in (150, 320, 490)[:n]]; return L.apply(im)
def train(t):
    im = B('commute'); L = Light((.96, .95, .98)); [L.pool(320, y, 90, '#ffd08a', .3 + .03 * math.sin(t * 9)) for y in (18, 60, 90)]; im = L.apply(im); a = np.asarray(im); return Image.fromarray(np.roll(a, round(1.2 * math.sin(t * 12) * (math.sin(t * 2.1) > .3)), 0))
FILL = ['SINFUL', 'WASTE', 'UTTERLY', 'FUTILE']
def puzzle(t, on):
    """The critic, in the only form available to him."""
    im = Image.new('RGB', (W, H), '#cdbf9c'); d = ImageDraw.Draw(im)
    for k in range(46): x, y = 12 + (k % 2) * 482, 14 + (k // 2) * 15; w = 118 + 16 * random.Random(k).random(); d.line((x, y, x + w, y), fill='#a89a7a', width=2)
    c, x0, y0 = 26, 164, 24; pos = {'SINFUL': (1, 1, 0), 'WASTE': (6, 3, 0), 'UTTERLY': (3, 5, 0), 'FUTILE': (5, 7, 0)}; used = {}
    for w, (gx, gy, _) in pos.items():
        for i, ch in enumerate(w): used[(gx + i, gy)] = (ch, w)
    d.rectangle((x0 - 3, y0 - 3, x0 + 12 * c + 3, y0 + 10 * c + 3), fill='#1a1626')
    for gy in range(10):
        for gx in range(12):
            u = (gx, gy) in used or random.Random(gx * 31 + gy * 7).random() < .38; d.rectangle((x0 + gx * c + 1, y0 + gy * c + 1, x0 + gx * c + c - 2, y0 + gy * c + c - 2), fill='#fbf3dc' if u else '#1a1626')
            if (gx, gy) in used:
                ch, w = used[(gx, gy)]; a = on[w] + .05 * (gx - pos[w][0])
                if t > a: d.rectangle((x0 + gx * c + 1, y0 + gy * c + 1, x0 + gx * c + c - 2, y0 + gy * c + c - 2), fill='#ffd9cf'); text(im, x0 + gx * c + c / 2, y0 + gy * c + c / 2, ch, 'm', '#c02a2a', outline=0)
    return im
def shelf(t, gone):
    im = B('physician').crop((190, 66, 390, 178)).resize((640, 358), 0).resize((640, 360), 0); d = ImageDraw.Draw(im)
    d.rectangle((196, 172, 444, 262), fill='#0d0a14'); d.rectangle((196, 262, 444, 270), fill='#4a2a18'); d.rectangle((196, 262, 444, 263), fill='#7a4a28')
    for i in range(6):                                                                # six fat dictionaries, briefly
        q = clamp((t - gone - .11 * i) / .35) if gone else 0
        if q < 1: x = 206 + 38 * i; y = 184 - 190 * q * q; c = ('#7a2a2a', '#2a4a6a', '#5a3a6a', '#2a5a4a', '#8a5a20', '#5a2a3a')[i]; d.rectangle((x, y, x + 34, y + 77), fill=c, outline='#120c14', width=2); d.rectangle((x + 4, y + 12, x + 30, y + 14), fill='#e8c24a'); d.rectangle((x + 4, y + 62, x + 30, y + 64), fill='#e8c24a'); text(im, x + 18, y + 38, ('A-C', 'D-G', 'H-L', 'M-P', 'Q-S', 'T-Z')[i], 's', '#ffe9b0', outline=0)
    return im
def zoo(t, talk=0):
    im = B('zoo'); L = Light((.97, .96, 1.)); L.pool(545, 190, 130, '#ffb55e', .4 + .02 * math.sin(t * 7)); im = L.apply(im); d = ImageDraw.Draw(im)
    if talk: q = round(2 * math.sin(t * 60)); b = (292, 236, 340, 316); im.paste(im.crop(b), (292 + q, 236 - abs(q)))
    for k in range(9): r = random.Random(k * 3); q = (t * .3 + r.random()) % 1; x = 150 + 460 * r.random() + 14 * math.sin(t * 2 + k); y = mix(-20, 300, q); d.polygon([(x, y), (x + 20, y + 3), (x + 18, y + 15), (x - 2, y + 12)], fill='#efe2c0', outline='#6b5a40'); d.line((x, y, x + 9, y + 9, x + 20, y + 3), fill='#a08f6c')
    return im
def tiles(t, a):
    im = train(t); im = frost(im, .4); d = ImageDraw.Draw(im); y = 178
    for i, ch in enumerate('SORRY'):
        q = clamp((t - a - .22 * i) / .28); w = 27 * abs(math.cos(q * math.pi)); x = 320 + (i - 2) * 62; g = q > .5; d.rectangle((x - 27, y - max(2, w), x + 27, y + max(2, w)), fill='#3f9b6b' if g else '#fbf3dc', outline='#0a0a16', width=2); text(im, x, y, ch, 'big', CREAM if g else INK, outline=0) if w > 20 else None
    return im
def scene(t):
    h = hud(); hot = AMBER
    if t < FACE: im = road(t); cam = drift(t, 0, FACE, (1.0, 320, 180), (1.25, 380, 190)); tag(h, 26, 'THE BICYCLE', '1890S', AMBER) if t > T(0, 'bicycle') - .1 else None
    elif t < JOL:
        im = road(t); k = clamp((t - FACE) / (JOL - FACE)); i = min(3, int(k * 4)); q = k * 4 - i; x, y = RIDER[(1, 3, 0, 4)[i]]; cam = (3. + .3 * q, x, y + 4); tag(h, 26, 'BICYCLE FACE', None, CORAL) if t > T(1, 'face') - .3 else None
        if t > T(1, 'doctor') - .2: cam = drift(t, T(1, 'doctor') - .2, JOL, (1.7, 150, 190), (2.2, 110, 175))
    elif t < WALL:
        im = road(t); on = V.on(t, 'doctor'); im = V.jolt(im, t, 'doctor', (66, 118, 116, 180), 3); cam = drift(t, JOL, WALL, (2.6, 100, 165), (2.9, 95, 160)); hot = PINK
    elif t < SPARE:
        n = 1 + (t > T(2, 'automobile') - .15) + (t > T(2, 'bridgitis') - .15); im = gallery(t, n); f = (150, 320, 490)[n - 1]; a = (WALL, T(2, 'automobile') - .15, T(2, 'bridgitis') - .15)[n - 1]; cam = (1.4 + .05 * (t - a), mix((150, 150, 320)[n - 1], f, ease(t, a - .1, a + .35)), 165); x = {1: 'BICYCLE FACE', 2: 'AUTOMOBILE FACE', 3: 'BRIDGITIS'}[n]; tag(h, 26, x, {1: '1890S', 2: '1902', 3: '1905'}[n], CORAL)
    elif t < X3: im = gallery(t, 3); brain(im, 'shrug', 235, 312, 1.3, t); cam = drift(t, SPARE, X3, (1.0, 320, 180), (1.12, 310, 195)); tag(h, 20, 'NOT BRAINS', None, MINT) if t > T(3, 'brains') - .1 else None
    elif t < TRAIN: im, cam, h = exhibit(t, X3, TRAIN, 'THREE', 'A SMALL GRID', GRID, 'l', 'look')
    elif t < CRIT: im = train(t); brain(im, 'puzzle', 320, 298, 1.1, t); cam = drift(t, TRAIN, CRIT, (1.05, 320, 180), (1.5, 320, 215)); tag(h, 26, 'THE CROSSWORD', '1924', AMBER)
    elif t < WIM: on = {w: T('critic', w.lower()) - .05 for w in FILL}; im = puzzle(t, on); j = 2.5 * math.sin(t * 55) * V.on(t, 'critic'); cam = drift(t, CRIT, WIM, (1.02, 320, 170), (1.14, 320, 160)); cam = (cam[0], cam[1] + j, cam[2]); hot = CORAL
    elif t < ZOO:
        g = T(6, 'taken') - .1; im = shelf(t, g if t > g else 0); cam = drift(t, WIM, ZOO, (1.0, 320, 180), (1.25, 320, 200)); tag(h, 26, 'DICTIONARIES', 'WIMBLEDON', AMBER) if t < g else stamp(h, 320, 50, 'WITHDRAWN', CORAL, t, g + .1, -4, 'big')
    elif t < SWAN: im = zoo(t); cam = drift(t, ZOO, SWAN, (1.0, 320, 180), (1.35, 380, 205)); tag(h, 26, 'LONDON ZOO', 'JANUARY 1925', AMBER)
    elif t < KEEP: im = zoo(t, V.on(t, 'swan')); cam = drift(t, SWAN, KEEP, (2., 335, 235), (2.3, 330, 240)); hot = PINK; tag(h, 26, '_ _ _', '3 LETTERS', AMBER) if t > T('swan', 'three') - .1 else None
    elif t < PEN: im = zoo(t); cam = drift(t, KEEP, PEN, (1.7, 390, 130), (1.4, 350, 170))
    elif t < NYT: im = zoo(t); cam = drift(t, PEN, NYT, (2.6, 100, 85), (2.9, 100, 80)); tag(h, 26, 'PEN', 'FEMALE SWAN', MINT) if t > T(9, 'pen') - .06 else None
    else:
        a = T(10, 'wordle') - 1.3; im = tiles(t, a) if t > a else train(t); cam = drift(t, NYT, a, (1.5, 180, 215), (1.2, 260, 200)) if t < a else drift(t, a, S.duration, (1.05, 320, 180), (1.2, 320, 180)); k = T(10, 'then') - .1; tag(h, 26, 'NO CROSSWORDS', '1924 TO 1942', CORAL) if t < k else tag(h, 26, 'A CROSSWORD', '15 FEBRUARY 1942', MINT) if t < a else None
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
