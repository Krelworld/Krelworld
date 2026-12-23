from common import *
S = Script(EP / 'c5', TAKE, gaps=[.5, .5, .4, .55, .5], lead=.35, tail=.9, maxgap=.2, cast={3: [('carver', .4)], 4: [('cake', .4)], 5: [('tutor', .5)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
ROO, GIR, MUSH, STUDY, KIT, KNOB, SYM, CARV, CAPT, CAKE, WHY, TUT, TIP, MYST, PAYR = A(0, 'and') - .05, A(1), A(1, 'and'), A(1, 'researchers'), A(1, 'one') , A(1, 'the') , A(2), T('carver') - .1, A(3), T('cake') - .1, A(4), A(4, 'one'), T('tutor') - .1, A(5), A(5, 'if')
CUTS = [0, ROO, GIR, MUSH, STUDY, KIT, KNOB, SYM, CARV, CAPT, CAKE, WHY, TUT, TIP, MYST, PAYR]
def street(t): im = B('rooster'); im = lit(im, (.95, .95, 1.), (328, 235, 60, '#ffcf6a', .3 + flick(t)), (110, 250, 40, '#ffcf6a', .3 + flick(t, 2)), (562, 215, 40, '#ffcf6a', .3 + flick(t, 4))); motes(im, t, 24, '#ffe9b8', 60, 300); return im
def kitchen(t): im = lit(B('kitchen'), (.97, .97, 1.), (320, 160, 120, '#ffd9a0', .3)); smoke(im, t, 290, 210, 50, 5, (230, 226, 220), .2); return im
def cake(t, talk=False):
    im = B('cake')
    if talk: im = shake(im, t, (174, 142, 270, 268), 4, 15)
    return lit(im, (.95, .95, 1.), (390, 60, 110, '#ffb55e', .4 + flick(t)), (390, 200, 120, '#ffb55e', .3 + flick(t, 2)))
def carve(t, talk=False): im = B('carver'); im = shake(im, t, (92, 120, 152, 196), 4, 15) if talk else im; motes(im, t, 40, '#ffe2a8', 40, 330); return im
def feed(t, posts, k0=0):
    """A phone, scrolling through pictures cut from our own art."""
    im = Image.new('RGB', (W, H), '#10142a'); d = ImageDraw.Draw(im); [d.line((0, y, W, y), fill='#151a35') for y in range(0, H, 12)]; d.rounded_rectangle((206, -30, 434, 400), 22, fill='#05060f', outline='#4a5a8a', width=3); o = (t * 62) % 176
    for k in range(4):
        i = int(t * 62 // 176) + k; y = round(k * 176 - o - 20); n, bx = posts[i % len(posts)]; g = random.Random(i); im.paste(thumb(n, bx), (218, y + 24)); d.rectangle((218, y, 422, y + 22), fill='#1a2040'); d.ellipse((222, y + 4, 236, y + 18), fill='#6f82bb'); d.line((242, y + 11, 242 + g.randint(50, 110), y + 11), fill='#6f82bb', width=4); d.rectangle((218, y + 144, 422, y + 164), fill='#1a2040'); text(im, 226, y + 154, f'{g.randint(12, 99)},{g.randint(100, 999)} LIKES', 's', CORAL, 'lm', 0)
    return im
_t = {}
def thumb(n, bx):
    if (n, bx) not in _t: _t[n, bx] = B(n).crop(bx).resize((204, 120), Image.BOX if bx[2] - bx[0] > 204 else 0)
    return _t[n, bx]
POSTS = [('rooster', (180, 0, 486, 180)), ('cake', (250, 30, 556, 210)), ('carver', (150, 0, 558, 240)), ('rooster', (0, 0, 306, 180)), ('kitchen', (120, 60, 528, 300)), ('rooster', (440, 60, 640, 178))]
def scene(t):
    h = hud(); hot = AMBER
    if t < ROO: im = Image.new('RGB', (W, H), '#0c1024'); a = clamp((t - .5) / 2.4); im = lit(im, (1, 1, 1), (320, 160, 200, '#2a3a7a', .9)); s = 'MAKE ME ANYTHING'; d = ImageDraw.Draw(im); d.rounded_rectangle((110, 128, 530, 186), 12, fill='#f4f1e6', outline='#0a0a16', width=3); text(im, 136, 157, s[:int(len(s) * a)] + ('_' if int(t * 3) % 2 else ''), 'xl', '#1a1a2e', 'lm', 0); cam = drift(t, 0, ROO, (1.0, 320, 180), (1.15, 320, 165)); tag(h, 26, '2024', None, AMBER)
    elif t < GIR: a = T(0, 'rooster') - .15; im = street(t); cam = drift(t, ROO, a, (2.6, 300, 250), (2.4, 320, 225)) if t < a else drift(t, a, GIR, (1.35, 330, 150), (1.2, 330, 165))
    elif t < MUSH: im = street(t); cam = drift(t, GIR, MUSH, (1.9, 120, 250), (1.8, 120, 110)); tag(h, 26, 'GIRAFFE', 'FOUR STOREYS', MINT)
    elif t < STUDY: im = street(t); cam = drift(t, MUSH, STUDY, (2., 550, 165), (1.7, 530, 180))
    elif t < KIT: im = feed(t, POSTS); cam = (1., 320, 180); tag(h, 26, '125 PAGES', None, AMBER, 540) if t > T(1, 'hundred') - .2 else None
    elif t < KNOB: a = T(1, 'kitchen') - .15; im = kitchen(t); cam = drift(t, KIT, a, (1.35, 320, 170), (1.05, 320, 180)); k = ease(t, T(1, 'forty') - .2, T(1, 'times')); big(h, 60, count(40e6 * k), AMBER, 'xl'); text(h, 320, 92, 'VIEWS', 'm', CREAM)
    elif t < SYM: im = kitchen(t); cam = drift(t, KNOB, SYM, (2.2, 322, 225), (3.2, 322, 232)); stamp(h, 460, 100, 'WRONG', CORAL, t, T(1, 'wrong') - .1, -7, 'big')
    elif t < CARV: im = carve(t); cam = drift(t, SYM, CARV, (1.3, 420, 180), (1.05, 320, 180)); tag(h, 26, 'DID NOT MAKE THIS', 'DOES NOT EXIST', CORAL) if t > T(2, 'made') - .4 else None
    elif t < CAPT: im = carve(t, V.on(t, 'carver')); q = T('carver', 'own') - .1; cam = drift(t, CARV, q, (2.4, 125, 185), (2.6, 122, 175)) if t < q else drift(t, q, CAPT, (1.5, 270, 180), (1.3, 300, 180)); hot = PINK
    elif t < CAKE: im = cake(t); cam = drift(t, CAPT, CAKE, (2., 400, 110), (2., 400, 220))
    elif t < WHY: im = cake(t, V.on(t, 'cake')); q = T('cake', 'i') - .1; cam = drift(t, CAKE, q, (1.3, 320, 180), (1.1, 320, 180)) if t < q else drift(t, q, WHY, (2.4, 222, 195), (2.8, 220, 185)); hot = PINK
    elif t < TUT: a = T(4, 'facebook') - .1; im = feed(t, POSTS); cam = (1.05, 320, 180); d = ImageDraw.Draw(im); [(d.ellipse((x - 9, y - 9, x + 9, y + 9), fill='#ffcf4a', outline='#7a4a10'), text(im, x, y, '$', 'm', '#7a4a10', outline=0)) for x, y in ((g.choice((60, 100, 150, 490, 540, 590)) + 12 * math.sin(t * 3 + k), (t * 120 + 400 * g.random()) % 400 - 20) for k, g in ((k, random.Random(k)) for k in range(16)))] if t > a else None
    elif t < TIP: im = feed(t, POSTS); cam = (1.05, 320, 180); a, b = T(4, 'hundred') - .2, T(4, 'thousand') - .2; t > b and big(h, 70, '1,000 LIKES', CORAL, 'l', 118); t > a and big(h, 70, '$100', MINT, 'xl', 530); tag(h, 26, 'HE SAID', None, CREAM, 530) if t > a else None
    elif t < MYST: im = street(t); q = T('tutor', 'more', 1) - .1; cam = drift(t, TIP, q, (2.6, 335, 60), (2.2, 335, 90)) if t < q else drift(t, q, MYST, (1.0, 320, 180), (1.1, 320, 170)); hot = PINK
    elif t < PAYR: im = lit(street(t), (.7, .72, .85)); bucket(im, 'full', 400, 322, 1.4, t); cam = drift(t, MYST, PAYR, (1.5, 380, 220), (1.6, 390, 225))
    else:
        a = T(5, 'get') - .1; im = street(t)
        if t > a: c = B('rooster').crop((192, 0, 486, 190)); im = Image.new('RGB', (W, H), '#2a2436'); m = c.resize((160, 103), Image.BOX); n = 1 + int(14 * clamp((t - a) / 1.0)); [im.paste(m, (160 * (i % 4), 103 * (i // 4))) for i in range(min(16, n))]
        cam = drift(t, PAYR, a, (1.6, 330, 130), (1.9, 330, 110)) if t < a else (1., 320, 180)
    if t > T(5, 'get') - .1: band(h)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
