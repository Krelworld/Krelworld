from common import *
S = Script(EP / 'c4', TAKE, gaps=[.5, .5, .55, .5, .55, .5], lead=.35, tail=.8, maxgap=.2, cast={5: [('phone', .4)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
NOT, QUE, BIZ, MENU, CLAIM, CHUR, WITCH, EARLY, CUST, CUP_, IDEA, SAYS, POT, BALLS, WRONG, PILL, PROC = A(0, 'not'), A(0, 'a', 2), A(1), A(1, 'pay') - .4, A(1, 'in', 1), A(2), A(2, 'great') - .1, A(2, "you're"), A(3), A(3, 'they', 1), A(4), T('phone') - .1, A(5), A(5, 'he'), A(5), A(5), A(6)
WRONG = A(5, "wasn't") - .25; PILL = A(5, 'got') - .15
CUTS = [0, NOT, BIZ, MENU, CLAIM, CHUR, WITCH, EARLY, CUST, CUP_, IDEA, SAYS, POT, BALLS, WRONG, PILL, PROC]
def queue(t, pose=None, talk=False): im = lit(B('queue'), (.95, .95, 1.), (320, 120, 130, '#ffb55e', .2 + flick(t))); pose and phone(im, pose, PX, PY, PZ, t, talk); return im
PX, PY, PZ = 545, 286, .5
ROWS = ('LOST THINGS', 'CURES', 'THE FUTURE', 'LOVE')
def clay(t): im = lit(B('clay'), (.95, .95, 1.), (320, 220, 130, '#ffcf8a', .35 + flick(t))); smoke(im, t, 320, 200, 120, 8, (90, 110, 170), .2); return im
def scene(t):
    h = hud(); hot = AMBER
    if t < NOT: im = queue(t, 'beam'); cam = drift(t, 0, NOT, (2.4, 540, 250), (1.8, 480, 230)); img(h, 'DAY ONE, EVENING')
    elif t < BIZ: im = queue(t, 'beam'); cam = drift(t, NOT, BIZ, (1.6, 420, 220), (1.0, 320, 180)); a = T(0, 'mob') - .1; stamp(h, 200, 70, 'NOT A MOB', CORAL, t, a, -4, 'l'); tag(h, 26, 'A QUEUE', None, MINT, 460) if t > T(0, 'queue', 1) - .1 else None
    elif t < MENU: im = queue(t); cam = drift(t, BIZ, MENU, (1.6, 240, 220), (1.6, 300, 220))
    elif t < CLAIM:
        im = sheet(110, 18, 530, 400); text(im, 140, 56, 'MAGIC: SERVICES', 'l', '#3a2a1c', 'lm', 0); ImageDraw.Draw(im).line((140, 82, 500, 82), fill='#8a7450', width=2); on = [T(1, w) - .1 for w in ('lost', 'cure', 'future', 'love')]; [text(im, 140, 118 + 40 * i, s, 'xl', '#7a1f1f', 'lm', 0) for i, s in enumerate(ROWS) if t > on[i]]; cam = drift(t, MENU, CLAIM, (1.0, 320, 180), (1.08, 320, 172))
    elif t < CHUR: im = queue(t); cam = drift(t, CLAIM, CHUR, (2.0, 200, 230), (1.8, 260, 230)); big(h, 60, '£15 RECOVERED', AMBER, 'xl') if t > T(1, 'fifteen') - .1 else None; tag(h, 84, '1375', 'HE SAID', CREAM) if t > T(1, 'fifteen') - .1 else None
    elif t < WITCH: im = lit(B('court'), (.95, .95, 1.)); cam = drift(t, CHUR, WITCH, (1.5, 220, 200), (1.5, 420, 200)); L = [(T(2, w) - .1, s) for w, s in (('fine', 'A FINE'), ('penance', 'PENANCE'), ('pillory', 'PILLORY'))]; n = [s for a, s in L if t > a]; n and tag(h, 26, n[-1], 'THE USUAL PUNISHMENT' if len(n) == 1 else 'AT WORST', AMBER)
    elif t < EARLY: im = lit(B('crowd'), (.7, .55, .6), (196, 150, 90, '#ff6a2a', .7 + flick(t)), (504, 145, 90, '#ff6a2a', .7 + flick(t, 3))); cam = drift(t, WITCH, EARLY, (1.2, 320, 200), (1.5, 320, 220)); k = ease(t, WITCH + .3, T(2, 'hundred') + .5); big(h, 60, str(int(mix(1390, 1490, k))), CORAL, 'xl')
    elif t < CUST: im = queue(t, 'beam'); cam = drift(t, EARLY, CUST, (2.5, 520, 250), (2.7, 525, 250)); stamp(h, 210, 90, 'TOO EARLY', MINT, t, EARLY + .2, -5, 'xl')
    elif t < CUP_:
        im = queue(t, 'talk'); cam = drift(t, CUST, CUP_, (1.9, 440, 245), (2.0, 480, 245)); b = T(3, 'steam') - .2; tag(h, 26, 'STEAM ENGINE' if t > b else 'GRAVITY', 'DEMAND: 0', CORAL) if t > T(3, 'gravity') - .2 else None
    elif t < IDEA: im = Image.new('RGB', (W, H), '#0c1024'); im = lit(im, (1, 1, 1), (320, 180, 200, '#5a3a1a', .9)); item(im, CUP, 320, 246 + 4 * math.sin(t * 2), 3.4); cam = drift(t, CUP_, IDEA, (1.0, 320, 180), (1.15, 320, 185)); tag(h, 26, 'WHERE IS MY CUP?', None, AMBER)
    elif t < SAYS: im = queue(t, 'hmm'); cam = drift(t, IDEA, SAYS, (3.0, 545, 262), (3.4, 545, 260))
    elif t < POT: im = queue(t, 'talk', V.on(t, 'phone')); cam = drift(t, SAYS, POT, (3.2, 545, 260), (3.0, 540, 260)); hot = MINT; img(h, 'NOT AN ANSWER')
    elif t < BALLS: im = clay(t); cam = drift(t, POT, BALLS, (1.0, 320, 180), (1.2, 320, 170)); rec(h, 'HENRY POT', 1382)
    elif t < WRONG: im = clay(t); cam = drift(t, BALLS, WRONG, (1.7, 320, 240), (2.1, 320, 200)); a = T(5, 'thirty-two') - .1; n = int(32 * ease(t, a, a + 1.1)); big(h, 60, f'{n} BALLS OF CLAY', AMBER, 'xl') if a < t < T(5, 'announced') else None
    elif t < PILL: im = clay(t); cam = drift(t, WRONG, PILL, (2.5, 320, 130), (2.7, 320, 125)); stamp(h, 320, 70, 'MADE IT UP', CORAL, t, T(5, 'made', 1) - .1, -4, 'xl')
    else: im = B('pillory'); cam = drift(t, PILL, PROC, (1.0, 320, 180), (1.4, 360, 175)) if t < PROC else drift(t, PROC, S.duration, (2.2, 375, 160), (2.5, 375, 155)); tag(h, 26, 'ONE HOUR', None, AMBER) if t < PROC else tag(h, 26, 'THE PROCEDURE', None, AMBER)
    if MENU <= t < CLAIM: band(h)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
