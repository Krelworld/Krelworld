from common import *
S = Script(EP / 'c7', TAKE, gaps=[.45, .5, .5, .5, .55, .5, .6, .5, .55, .6], lead=.35, tail=.8, maxgap=.2, cast={3: [('opera', .6)], 9: [('court', .5)]}); T = S.at; V = Talk(S); CAPS = S.captions(46)
A = lambda i: T(i) - .16
AI, CANT, OWN, OP, GIB, NONNO, CARD, QUE, PACKS, OUT_, GAME, COURT, RED, MADE, NEW = A(1), A(2), T(2, 'made') - .6, T('opera') - .1, A(3), A(4), A(5), T(5, 'many') - 1.1, A(6), T(6, 'so') - .15, A(7), A(8), T('court') - .1, A(9), A(10)
CUTS = [0, AI, CANT, OWN, OP, GIB, NONNO, CARD, QUE, PACKS, OUT_, GAME, COURT, RED, MADE, NEW]
SANTA = pieces(str(OLD / '06-santa/assets/raw/santas_00.png'), 2)[0]; KEYS = pieces(str(OLD / '08-jupiter/assets/raw/keys_00.png'), 3); CREW = pieces(str(OLD / '08-jupiter/assets/raw/crew_00.png'), 3)
PL = back(OLD / '08-jupiter/assets/raw/planet_00.png').crop((0, 262, 360, 464)).resize((W, H), 0)
def dark(s): a = np.array(s); a[..., :3] = (14, 10, 30); return Image.fromarray(a)
def opera(t):
    """A small, slightly shabby theatre."""
    a = np.zeros((H, W, 3), np.float32); x = np.arange(W); f = .55 + .45 * np.sin(x * .16 + .5 * np.sin(x * .05)); a[:] = np.array([120, 22, 40])[None, None] * f[None, :, None]; a[268:] = np.array([92, 56, 36]); a[268:272] = np.array([150, 98, 60]); a[272::14] *= .75
    im = Image.fromarray((a // 8 * 8).astype(np.uint8)); d = ImageDraw.Draw(im); [d.pieslice((k * 80 - 6, -40, k * 80 + 86, 40), 0, 180, fill='#8a1c34', outline='#e0a83a', width=3) for k in range(8)]; d.rectangle((0, 0, 640, 8), fill='#5a1222'); [d.ellipse((24 + k * 74, 332, 44 + k * 74, 352), fill='#ffe0a0' if int(t * 4 + k) % 2 else '#c98a3a', outline=INK) for k in range(9)]; return im
def cast_(t, sil=False, big=None):
    im = opera(t); L = Light((.55, .5, .62))
    for i, (s, x) in enumerate(((COFFEE, 150), (LOBSTER, 320), (CHEESE, 492))):
        me = big == i; q = abs(math.sin(t * 9)) if me else 0; z = 1.25 + .3 * me; stand(im, dark(s) if sil else s, x, 300 - 8 * q, z, 1 + .04 * q, 1 - .04 * q + .015 * math.sin(t * 2 + i), rot=3 * math.sin(t * 8) if me else 0); L.pool(x, 220, 110 if big in (None, i) else 50, '#ffe8b8', .75 if big in (None, i) else .15)
    return L.apply(im)
def piazza(t):
    im = B('piazza'); text(im, 368, 65, 'EDICOLA', 'l', '#7a2a1a', outline=0); text(im, 362, 105, 'GIORNALI', 'm', '#7a2a1a', outline=0); a = np.asarray(im); c = im.crop((408, 236, 600, 336)); L = Light((.98, .97, .98)); im = L.apply(im); d = ImageDraw.Draw(im)
    for k in range(3): q = (t * .1 + k * .37) % 1; x, y = 660 - 720 * q, 60 + 24 * k + 8 * math.sin(t * 2 + k); w = 5 * math.sin(t * 13 + k); d.line((x - 6, y - w, x, y, x + 6, y - w), fill='#4a4458', width=2)
    return im
def robbers(t):
    im = Image.new('RGB', (W, H), '#2c7a4a'); d = ImageDraw.Draw(im); [d.rectangle((x * 40, y * 40, x * 40 + 39, y * 40 + 39), fill='#338552') for x in range(16) for y in range(9) if (x + y) % 2]
    for x in (0, 512): d.rectangle((x, 60, x + 128, 290), fill='#6a4a7a', outline='#3a2448', width=4)
    for k in range(16): r = random.Random(k * 13 + 1); v = 95 + 60 * r.random(); y = 112 + 13 * k; f = k % 2; x = ((t * v + 700 * r.random()) % 760) - 60; x = 640 - x if f else x; brain(im, 'thief', x, y, .55 + .02 * k, t + k * .4, flip=bool(f), shadow='#1f5a36')
    return im
def court(t):
    im = B('court'); s = SANTA.crop((10, 10, SANTA.width - 10, SANTA.height - 10)).resize((38, 46), Image.Resampling.BOX); im.paste(s, (240, 168), s); return im
def space(t):
    im = PL.copy(); L = Light((.95, .95, 1.)); im = L.apply(im)
    for i, s in enumerate(CREW): stand(im, s, 130 + 185 * i + 10 * math.sin(t * .9 + i), 170 + 40 * (i % 2) + 12 * math.sin(t * 1.3 + i * 2), .85, shadow=None, rot=10 * math.sin(t * 1.1 + i))
    a = T(10, 'keys') - .5
    for k in range(11):
        r = random.Random(k + 3); q = (t - a) * (.55 + .4 * r.random()) - .1 * r.random(); s = KEYS[k % 3].resize((round(KEYS[k % 3].width * .42), round(KEYS[k % 3].height * .42)), 0).rotate(-60 + 20 * r.random() + 200 * q, resample=0, expand=True)
        if q > 0: q %= 1.15; im.paste(s, (round(680 - 760 * q), round(20 + 250 * r.random() + 60 * q)), s)
    return im
def scene(t):
    h = hud(); hot = AMBER
    if t < AI: im = hall(t, dict(l=dark(COFFEE), r=dark(CHEESE), l2=dark(LOBSTER))); brain(im, 'behind', 320, 318, 1.15, t); cam = drift(t, 0, AI, (1.15, 320, 215), (1.5, 320, 240)); tag(h, 26, 'THE ITALIAN COLLECTION', None, AMBER) if t > T(0, 'italian') - .3 else None
    elif t < CANT:
        im = cast_(t, True); cam = drift(t, AI, CANT, (1.0, 320, 180), (1.2, 320, 190)); k, n = T(1, 'animals') - .1, T(1, 'name') - .1
        tag(h, 40, 'ANIMAL', None, AMBER, 230 if t > T(1, 'something') - .1 else MID) if t > k else None; tag(h, 40, 'SOMETHING ELSE', None, PINK, 400) if t > T(1, 'something') - .1 else None; text(h, 292, 52, '+', 'l', CREAM) if t > T(1, 'something') - .1 else None; tag(h, 74, 'ITALIAN-SOUNDING NAME', None, MINT) if t > n else None
    elif t < OWN: im = cast_(t, True); cam = drift(t, CANT, OWN, (1.25, 320, 195), (1.35, 320, 200)); stamp(h, 320, 60, 'LEGAL REASONS', CORAL, t, T(2, 'show') - .1, -4, 'big')
    elif t < GIB:
        at = [T('opera', w) - .08 for w in ('moka', 'aragosta', 'formaggio')]; who = sum(t > a for a in at) - 1; im = cast_(t, t < T(2, 'own') - .1, who if who >= 0 and V.on(t, 'opera') else None); x = (150, 320, 492)[max(0, who)]; cam = drift(t, OWN, OP, (1.0, 320, 180), (1.1, 320, 190)) if t < OP else (1.4, mix(320 if who <= 0 else (150, 320, 492)[who - 1], x, ease(t, at[max(0, who)] - .05, at[max(0, who)] + .25)), 225)
        tag(h, 26, 'OUR OWN', None, MINT) if T(2, 'own') - .1 < t < OP else tag(h, 26, ('MOKA PICCIONELLA', 'ARAGOSTA FISARMONICA', 'FORMAGGIO PATTINATORE')[who], ('COFFEE POT + PIGEON', 'LOBSTER + ACCORDION', 'CHEESE + ROLLER SKATES')[who], AMBER) if who >= 0 else None; hot = PINK
    elif t < NONNO: im = piazza(t); k = T(3, 'few') - .5; cam = drift(t, GIB, k, (1.5, 200, 230), (1.7, 220, 235)) if t < k else drift(t, k, NONNO, (1.6, 480, 230), (1.8, 470, 230)); tag(h, 26, 'GIBBERISH', 'VAGUELY ITALIAN-SOUNDING', AMBER) if T(3, 'gibberish') - .1 < t < k else tag(h, 26, 'SPEAK ITALIAN', 'FEW OF THEM', CORAL) if t > T(3, 'understand') - .1 else None
    elif t < CARD: im = piazza(t); cam = drift(t, NONNO, CARD, (2.4, 360, 185), (3.3, 360, 180)); k = T(4, 'swearing') - .1; tag(h, 26, 'BAD GRAMMAR', None, AMBER) if T(4, 'grammar') - .1 < t < k else stamp(h, 320, 52, 'AND SWEARING', CORAL, t, k, -4, 'big') if t > k else None
    elif t < QUE:
        im = piazza(t); k = T(5, 'newspaper') - .5; cam = drift(t, CARD, k, (3., 410, 150), (2.6, 410, 150)) if t < k else drift(t, k, QUE, (1.7, 365, 160), (1.4, 350, 175)); stand(h, PACK, 480, 250, 1.8, shadow=None, rot=6 * math.sin(t * 2)) if t < k else None; tag(h, 26, 'TRADING CARDS', None, PINK) if t < k else None
    elif t < PACKS: im = piazza(t); cam = drift(t, QUE, PACKS, (1.0, 320, 180), (1.5, 230, 225)); tag(h, 26, 'A QUEUE', None, MINT) if t > T(5, 'queued') - .1 else None
    elif t < OUT_:
        im = frost(piazza(t), .5); cam = (1.05, 320, 180); d = ImageDraw.Draw(h); small = PACK.resize((round(PACK.width * .8), round(PACK.height * .8)), 0)
        for k in range(30): r = random.Random(k); q = (t * (.3 + .25 * r.random()) + r.random()) % 1; s = small.rotate((r.random() * 360 + t * 90) // 15 * 15, resample=0, expand=True); im.paste(s, (round(660 * r.random() - 30), round(-60 + 460 * q)), s)
        k = ease(t, T(6, 'more') - .1, T(6, 'million')); card(h, 180, 96, 460, 184, "THE COMPANY'S FIGURE"); text(h, 320, 142, count(3e7 * k), 'huge', AMBER, outline=0) if width('30,000,000', 'huge') < 270 else text(h, 320, 142, count(3e7 * k), 'big', AMBER, outline=0); text(h, 320, 172, 'PACKETS', 's', CREAM, outline=0)
    elif t < GAME:
        im = piazza(t); cam = drift(t, OUT_, GAME, (1.2, 420, 220), (1.05, 330, 185)); d = ImageDraw.Draw(h); card(h, 176, 18, 464, 120, 'EFFECTS OF ROT', MINT)
        for i, (s, a) in enumerate((('OFF THEIR PHONES', T(6, 'phones')), ('OUT OF THE HOUSE', T(6, 'house')), ("IN A NEWSAGENT'S", T(6, 'into')))): y = 56 + 21 * i; on = t > a - .1; text(h, 226, y, s, 'm', MINT if on else '#46548c', 'lm', 0); on and d.line((198, y, 204, y + 6, 214, y - 7), fill=MINT, width=3)
    elif t < COURT: im = robbers(t); cam = drift(t, GAME, COURT, (1.0, 320, 180), (1.12, 320, 185)); k = T(7, 'more') - .1; tag(h, 18, f"{count(2.5e7 * ease(t, k, T(7, 'million')))}+", 'PLAYING AT ONCE, 2025', AMBER) if t > k else tag(h, 18, 'STEAL THE CHEESE', None, PINK)
    elif t < RED: im = court(t); cam = drift(t, COURT, RED, (1.0, 320, 180), (1.8, 280, 190)); tag(h, 26, 'IN COURT', 'THIS MONTH', AMBER) if t < T(8, 'santa') - .2 else tag(h, 26, 'SANTA CLAUS', 'LEGALLY, HE IS:', CORAL)
    elif t < MADE: im = frost(court(t), .55); q = 2 * math.sin(t * 9) * V.on(t, 'court'); stand(im, SANTA, 320, 292, 1.75, shadow=None, rot=q); cam = drift(t, RED, MADE, (1.1, 320, 190), (1.3, 320, 195)); hot = CORAL
    elif t < NEW: im = court(t); brain(im, 'shrug', 320, 300, 1.35, t); cam = drift(t, MADE, NEW, (1.4, 320, 230), (1.6, 320, 240)); tag(h, 26, 'A WHOLE FILM', "IT'S ON THE CHANNEL", MINT) if t > T(9, 'whole') - .1 else None
    else:
        im = space(t); cam = drift(t, NEW, S.duration, (1.0, 320, 180), (1.15, 320, 185)); k, m = T(10, 'never') - .1, T(10, 'millions') - .1; tag(h, 20, 'A SPACE DISASTER', 'NOVEMBER 2026', AMBER) if t < T(10, 'attacked') - .1 else tag(h, 20, 'ATTACKED BY KEYS', None, CORAL) if t < k else stamp(h, 320, 44, 'NEVER HAPPENED', CORAL, t, k, -4, 'big') if t < m else tag(h, 20, 'MILLIONS OF VIEWS', None, MINT)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
