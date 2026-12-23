from common import *
S = Script(EP / 'c1', TAKE, gaps=[.35, .45, .45, .7, .4, .35, .75], lead=.3, tail=1.5, maxgap=.2); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
LANG, TWICE, REMOTE, NAME, BIZ, OLD, AGE, MONEY, PIGGY = A(1), A(2), A(2, 'you', 1), A(3), A(3, 'this'), A(4), A(5), A(6), A(7)
CUTS = [0, LANG, TWICE, REMOTE, NAME, BIZ, OLD, AGE, MONEY, PIGGY]
TINT = ['#d23b3b', '#e07a2a', '#d8a820', '#4aa04a', '#2a9a8a', '#2f7fc0', '#5a5ad0', '#9a4ac0', '#d04a90', '#7a8a4a']
def wall(t, n, lit_=None):
    """Twenty-five screens, coming on one by one. Nobody is on any of them."""
    im = Image.new('RGB', (W, H), '#0a0c1c'); d = ImageDraw.Draw(im)
    for i in range(25):
        c, r = i % 5, i // 5; x, y = 98 + c * 90, 46 + r * 52; on = i < n; d.rectangle((x, y, x + 82, y + 47), fill='#1c2036', outline='#39406a', width=2); col = rgb(TINT[(i * 3) % 10]); k = .8 + .2 * math.sin(t * 3 + i)
        if on: d.rectangle((x + 4, y + 4, x + 78, y + 43), fill=tuple(int(v * k) for v in col)); d.polygon([(x + 34, y + 12), (x + 34, y + 34), (x + 54, y + 23)], fill='#ffffff'); z = (t * .5 + i * .13) % 1; d.rectangle((x + 8, y + 39, x + 8 + 66 * z, y + 40), fill='#ffffff')
        else: d.rectangle((x + 4, y + 4, x + 78, y + 43), fill='#0d1020')
    return im
HELLO = ['HELLO', 'HOLA', 'HALLO', 'OLÁ', 'CIAO', 'BONJOUR', 'MERHABA', 'XIN CHÀO', 'HALO', 'CZEŚĆ']
def scene(t):
    h = hud(); hot = AMBER
    if t < LANG: n = 1 + int(24 * ease(t, .15, T(0, 'channels') - .1)) ; im = wall(t, n); cam = drift(t, 0, LANG, (3., 140, 72), (1.02, 320, 180)); tag(h, 26, f'{n} CHANNELS', None, AMBER) if t > T(0, 'twenty-five') - .1 else None
    elif t < TWICE:
        a = T(1, 'four') - .1; b = T(1, 'the') - .1; im = wall(t, 25); cam = drift(t, LANG, TWICE, (1.02, 320, 180), (1.1, 320, 180))
        if t < a:
            for i in range(25): x, y = 98 + i % 5 * 90, 46 + i // 5 * 52; k = i + int(t * 1.6); text(im, x + 41, y + 22, HELLO[k % 8] if width(HELLO[k % 8], 'm') < 74 else HELLO[k % 5], 'm', CREAM, outline=2)
            tag(h, 26, '22 LANGUAGES', None, AMBER)
        else:
            im = frost(im, .28); k = ease(t, a, a + 1.6); card(h, 90, 62, 550, 290, None, '#3a4a7c'); text(h, 110, 98, 'SUBSCRIBERS', 's', CREAM, 'lm', 0); d = ImageDraw.Draw(h); d.rectangle((110, 112, 110 + 420 * k, 146), fill=AMBER); text(h, 122, 129, f'{int(450 * k)} MILLION', 'm', INK, 'lm', 0) if k > .35 else None
            q = ease(t, b, b + 1.); text(h, 110, 192, 'THE UNITED STATES', 's', CREAM, 'lm', 0) if q > 0 else None; q and d.rectangle((110, 206, 110 + 317 * q, 240), fill=SKY); text(h, 122, 223, 'ABOUT 340 MILLION', 'm', INK, 'lm', 0) if q > .55 else None; cam = (1.05, 320, 180)
    elif t < REMOTE:
        im = frost(wall(t, 25), .35); cam = drift(t, TWICE, REMOTE, (1., 320, 180), (1.1, 320, 180)); a = T(2, 'once') - 1.1
        for i in range(3): on = t > a + .32 * i; card(h, 190, 92 + 62 * i, 450, 138 + 62 * i, None, CORAL if on else '#3a4a7c'); text(h, 320, 115 + 62 * i, 'SUBSCRIBED' if on else 'SUBSCRIBE', 'l', CORAL if on else CREAM, outline=0)
        tag(h, 26, 'SAME PERSON', None, CORAL) if t > a + .9 else None
    elif t < NAME:
        im = lit(B('unbox'), (.55, .6, .8), (183, 176, 130, '#ffd9a0', .7 + .1 * math.sin(t * 8))); cam = drift(t, REMOTE, NAME, (1.3, 460, 215), (1.7, 520, 235)); a = T(2, 'sitting') - .2; tag(h, 26, 'SUBSCRIBED', 'BY ACCIDENT', MINT) if t > a else None
    elif t < BIZ: im = theatre(t); cam = drift(t, NAME, BIZ, (1.2, 320, 200), (1.7, 320, 215)); tag(h, 26, 'NOT SHOWN', 'SHE IS TWELVE', AMBER) if t > T(3, "won't") - .1 else tag(h, 26, 'LIKE NASTYA', None, AMBER)
    elif t < OLD: im = lit(B('booths'), (.95, .95, 1.)); cam = drift(t, BIZ, OLD, (1.05, 320, 180), (1.35, 320, 175)); tag(h, 26, 'THE BUSINESS', None, MINT)
    elif t < AGE:
        a = [(OLD, 'georgian', '1765'), (A(4, 'whenever'), 'crush', '1804'), (A(4, 'the', 0), 'shop', '1922'), (A(4, 'same'), 'mall', '2025')]; i = max(k for k in range(4) if t >= a[k][0]); im = B(a[i][1]); e = a[i + 1][0] if i < 3 else AGE; cam = drift(t, a[i][0], e, (1.08, 320, 176), (1.22, 320, 180)); tag(h, 26, a[i][2], None, AMBER)
    elif t < MONEY: im = B('priest'); cam = drift(t, AGE, MONEY, (2.1, 395, 150), (2.6, 402, 150)); hot = MINT; tag(h, 26, 'QUESTION ONE', None, MINT)
    elif t < PIGGY: im = lit(B('vault'), (.8, .82, .9), (318, 230, 90, '#ffd98a', .5)); cam = drift(t, MONEY, PIGGY, (1.5, 318, 210), (2., 318, 220)); hot = MINT; tag(h, 26, 'QUESTION TWO', None, MINT)
    else:
        im = theatre(t); a = T(7, "he'll") - .1; e = T(7, end=True); x = mix(140, 320, ease(t, PIGGY, a)); pig(im, 'trot' if t < a else 'glee' if t > e - .4 else 'hope', x, 266, 1.0, t); shower(im, t, a + .2, 320, 90, 212, 12, 26, 4); cam = drift(t, PIGGY, S.duration, (1.8, 300, 225), (1.45, 320, 200))
        if t > e - .5: big(h, 40, 'THE STRANGE BUSINESS OF', CREAM, 'l'); big(h, 82, 'FAMOUS KIDS', AMBER, 'huge')
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
