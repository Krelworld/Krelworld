from common import *
import c2
S = Script(EP / 'c5', TAKE, gaps=[.45, .5, .55, .6, .6, .45, .5, .5], lead=.35, tail=.5, maxgap=.2, cast={2: [('chief', .55)], 6: [('hermit', .5)]}); T = S.at; V = Talk(S); CAPS = S.captions(46)
A = lambda i: T(i) - .16
X5, SP, NOB, VAST, BOOK, CURE, ALL, POND, POT, HER, AWAY, OX, WOTY, LOOS = 0, A(1), T(1, 'no') - .5, T('chief') - .1, A(2), A(3), A(4), A(5), T(5, 'potato') - .9, T('hermit') - .1, A(6), A(7), T(7, 'oxford') - .15, A(8)
CUTS = [0, SP, NOB, VAST, BOOK, CURE, ALL, POND, POT, HER, AWAY, OX, WOTY, LOOS]
def lounge(t):
    im = B('lounge61'); d = ImageDraw.Draw(im); q = int(t * 5); r = random.Random(q); cols = [('#d8fbff', '#9fe0ee'), ('#bfeaff', '#7fc0e0'), ('#ffffff', '#c8f4ff')][q % 3]; d.rounded_rectangle((288, 148, 347, 195), 5, fill=cols[0]); [d.rectangle((292, 152 + 9 * k, 343, 155 + 9 * k), fill=cols[1]) for k in range(5) if r.random() > .4]
    L = Light((.95, .95, 1.)); L.pool(318, 172, 130, '#aef0ff', .35 + .12 * r.random()); L.pool(460, 95, 90, '#ffb55e', .25); return L.apply(im)
def desert(t, loud=0):
    """What was on, as he described it."""
    a = np.zeros((H, W, 3), np.float32); y = np.linspace(0, 1, H)[:, None]; a[:] = (np.array([255, 196, 120]) * (1 - y) + np.array([255, 236, 180]) * y)[:, None, :]; im = Image.fromarray((a // 10 * 10).astype(np.uint8)); d = ImageDraw.Draw(im); d.ellipse((430, 40, 500, 110), fill='#fff6d8')
    for j, (c, b, amp, f) in enumerate((('#d99a5a', 190, 14, .011), ('#c47f42', 222, 18, .008), ('#a8632f', 262, 12, .013))): d.polygon([(0, 360)] + [(x, b + amp * math.sin(x * f + j * 2 + t * .05 * (j + 1))) for x in range(0, 641, 4)] + [(640, 360)], fill=c)
    for x, y0, z in ((120, 262, 1.2), (520, 246, .8)): d.rounded_rectangle((x - 7 * z, y0 - 70 * z, x + 7 * z, y0 + 4), 6, fill='#3f6b3a', outline=INK); d.rounded_rectangle((x - 28 * z, y0 - 46 * z, x - 18 * z, y0 - 20 * z), 4, fill='#3f6b3a', outline=INK); d.rectangle((x - 22 * z, y0 - 28 * z, x, y0 - 20 * z), fill='#3f6b3a'); d.rounded_rectangle((x + 16 * z, y0 - 60 * z, x + 26 * z, y0 - 32 * z), 4, fill='#3f6b3a', outline=INK); d.rectangle((x, y0 - 40 * z, x + 22 * z, y0 - 32 * z), fill='#3f6b3a')
    x = (t * 170) % 760 - 60; y = 282 - abs(26 * math.sin(t * 5)); [d.arc((x - 22, y - 22, x + 22, y + 22), a0 + t * 300, a0 + t * 300 + 200, fill='#6b4420', width=2) for a0 in range(0, 360, 45)]; [d.line((x + 20 * math.cos(t * 6 + k), y + 20 * math.sin(t * 6 + k), x - 18 * math.cos(t * 6 + k * 1.7), y - 18 * math.sin(t * 6 + k * 1.7)), fill='#8a5a2c') for k in range(9)]
    a = np.asarray(im).astype(np.float32); a[::3] *= .86; m = np.array(oval(W, H)).astype(np.float32)[..., None] / 255; g = np.zeros((H, W), np.uint8); g = Image.fromarray(g); ImageDraw.Draw(g).rounded_rectangle((18, 10, 621, 349), 46, fill=255); g = np.array(g)[..., None] / 255; a = a * g + np.array([24, 14, 12]) * (1 - g); return Image.fromarray(a.clip(0, 255).astype(np.uint8))
def relic(t, thing, c='#ffdca0', z=2.2, foot=286, dim=.34):
    im = frost(B('hall'), dim); d = ImageDraw.Draw(im); a = np.asarray(im).astype(np.float32); im = Image.fromarray(a.astype(np.uint8)); d = ImageDraw.Draw(im); d.rectangle((246, foot, 394, foot + 14), fill='#6a4a34'); d.rectangle((246, foot, 394, foot + 2), fill='#a87a50'); d.rectangle((258, foot + 14, 382, 360), fill='#4a3224'); stand(im, thing, 320, foot, z, shadow=None); L = Light((.8, .8, .9)); L.pool(320, foot - 70, 190, c, .7 + .03 * math.sin(t * 3)); im = L.apply(im); motes(im, t, 30, '#ffe0b0', 40, 300, 5, 3); return im
def potato(t):
    im = Image.new('RGB', (W, H), '#1e1712'); d = ImageDraw.Draw(im)
    for k in range(240): r = random.Random(k); x, y, s = r.random() * 640, r.random() * 360, 2 + 5 * r.random(); d.ellipse((x, y, x + s * 2, y + s), fill=('#2a1f17', '#33261b', '#15100c')[k % 3])
    for i, (x, y, w, h0) in enumerate(((200, 200, 92, 60), (330, 176, 112, 74), (462, 214, 84, 56))):
        k = ease(t, POT + .5 + .25 * i, POT + 2.4 + .3 * i); d.ellipse((x - w - 2, y - h0 - 2, x + w + 2, y + h0 + 6), fill='#120c08'); d.ellipse((x - w, y - h0, x + w, y + h0), fill='#b88a4a'); d.ellipse((x - w * .82, y - h0 * .86, x + w * .6, y + h0 * .5), fill='#d0a25c')
        for j in range(9): r = random.Random(i * 50 + j); a, q = r.random() * TAU, r.random() * .75; px, py = x + w * q * math.cos(a), y + h0 * q * math.sin(a); d.arc((px - 4, py - 3, px + 4, py + 3), 0, 180, fill='#7a5628', width=2)
        for j in range(8): r = random.Random(i * 70 + j + 9); a, q = r.random() * TAU, r.random() * .62; px, py = x + w * q * math.cos(a), y + h0 * q * math.sin(a); s = 20 * k * (.5 + r.random()); s > 2 and (d.ellipse((px - s, py - s * .7, px + s, py + s * .7), fill='#3a2a24'), d.ellipse((px - s * .6, py - s * .4, px + s * .6, py + s * .4), fill='#251a1c'))
    L = Light((.75, .72, .8)); L.pool(330, 160, 260, '#ffcf8a', .6); return L.apply(im)
def bars(t):
    im = frost(B('hall'), .32); d = ImageDraw.Draw(im); base = 268; k = ease(t, T(7, 'three') - .5, T(7, 'often'))
    d.line((170, base, 470, base), fill='#8d9bcb', width=2)
    for x, y, h0, c in ((240, '2023', 46, '#5a689c'), (400, '2024', mix(46, 152, k), PINK)): d.rectangle((x - 38, base - h0, x + 38, base - 1), fill=c, outline=INK); d.rectangle((x - 38, base - h0, x - 30, base - 1), fill=CREAM if x == 400 else '#7485b8'); text(im, x, base + 14, y, 'm', CREAM, outline=1)
    if k > .95: text(im, 400, base - 170, 'ABOUT 3X', 'l', AMBER)
    return im
def scene(t):
    h = hud(); hot = AMBER
    if t < SP: im, cam, h = exhibit(t, X5, SP, 'FIVE', 'TELEVISION', TV, 'l')
    elif t < NOB:
        im = lounge(t); k = T(1, 'invited') - .4; cam = drift(t, SP, k, (1.0, 320, 180), (1.35, 330, 190)) if t < k else drift(t, k, NOB, (1.6, 318, 200), (2.2, 318, 190)); tag(h, 26, 'THE REGULATOR', '1961', AMBER) if t < k else tag(h, 26, 'ALL DAY', 'WATCH YOUR OWN CHANNEL', CORAL) if t > T(1, 'watch') - .1 else None
    elif t < VAST:
        im = lounge(t); im = frost(im, .6); cam = drift(t, NOB, VAST, (1.5, 318, 200), (1.9, 318, 190)); card(h, 212, 66, 440, 178, 'NOT ALLOWED', CORAL); d = ImageDraw.Draw(h)
        for i, w in enumerate(('book', 'magazine', 'newspaper')):
            y = 104 + 26 * i; on = t > T(1, w) - .1; text(h, 268, y, w.upper(), 'l', CREAM if on else '#46548c', 'lm', 0); on and (d.line((240, y - 7, 254, y + 7), fill=CORAL, width=3), d.line((254, y - 7, 240, y + 7), fill=CORAL, width=3))
    elif t < BOOK: im = desert(t); k = ease(t, T('chief', 'vast') - .05, T('chief', 'vast') + .15); cam = (1 + .08 * k + .02 * (t - VAST), 320 + 3 * math.sin(t * 50) * V.on(t, 'chief'), 180); hot = CORAL
    elif t < CURE: im = relic(t, NOVEL); cam = drift(t, BOOK, CURE, (1.15, 320, 190), (1.5, 320, 200)); twinkle(im, t, 270, 120, 370, 280, 8); tag(h, 26, 'A BOOK', 'TAKEN AWAY:', AMBER) if t > T(2, 'book') - .1 else None
    elif t < ALL:
        k = T(3, 'cure') - .5; im = relic(t, NOVEL, '#ff8a7a' if t < k else '#8affc0'); cam = drift(t, CURE, ALL, (1.3, 320, 195), (1.6, 320, 205)); twinkle(im, t, 250, 110, 390, 280, 12, col='#d0ffe0') if t > k else None; tag(h, 26, 'THE DISEASE', '1760S', CORAL) if t < T(3, 'now') - .15 else tag(h, 26, 'THE CURE', '1961', MINT)
    elif t < POND:
        k = ease(t, ALL, POND); im = hall(t, dict(l=NOVEL, r=GRID, l2=PINBALL, r2=TV, l3=SCROLL)); brain(im, 'behind', 320, 322 - 55 * k, 1.2 - .45 * k, t); cam = drift(t, ALL, POND, (1.25, 320, 235), (1.9, 320, 230)); a, b, c = T(4, 'rots') - .1, T(4, 'generation') - .3, T(4, 'then') - .15
        tag(h, 26, 'ROTS YOUR BRAIN', 'STAGE 1', CORAL) if a < t < b else tag(h, 26, 'A GENERATION OR TWO', 'WAIT', AMBER) if b < t < c else tag(h, 26, 'GOOD FOR CHILDREN', 'STAGE 2', MINT) if t > T(4, 'children') - .4 else None
    elif t < POT:
        im = B('pond'); L = Light((.95, .97, 1.)); L.pool(240, 185, 60, '#ffb55e', .6 + .05 * math.sin(t * 7)); im = L.apply(im); smoke(im, t, 172, 105, 80, 7); motes(im, t, 20, '#c8f08a', 180, 330, 8, 4); cam = drift(t, POND, POT, (1.05, 320, 180), (1.6, 270, 190)); tag(h, 26, 'HENRY THOREAU', '1854', AMBER) if t > T(5, 'thoreau') - .6 else None
    elif t < HER:
        im = potato(t); cam = drift(t, POT, HER, (1.0, 320, 180), (1.25, 330, 185)); tag(h, 26, 'POTATO ROT', 'ENGLAND IS BUSY WITH:', AMBER)
    elif t < AWAY:
        on = V.on(t, 'hermit'); im = B('pond'); L = Light((.95, .97, 1.)); L.pool(240, 185, 60 + (30 * abs(math.sin(t * 14)) if on else 0), '#ffb55e', .7 + (.7 if on else 0)); im = L.apply(im); smoke(im, t, 172, 105, 80, 7); cam = drift(t, HER, AWAY, (2.8, 236, 180), (3.3, 236, 182)); cam = (cam[0], cam[1] + 1.5 * math.sin(t * 47) * on, cam[2]); hot = PINK; stamp(h, 320, 54, 'THE BRAIN ROT', PINK, t, T('hermit', 'brain') - .05, -3, 'big')
    elif t < OX:
        im = hall(t, dim=.45, off=('l', 'r', 'l2', 'r2', 'l3', 'r3')); L = Light((.8, .8, .9)); L.pool(335, 280, 100, '#ffb55e', 1. + .08 * math.sin(t * 13)); brain(im, 'sleepy', 320, 316, 1.3, t); im = L.apply(im); cam = drift(t, AWAY, OX, (1.3, 320, 225), (1.7, 320, 245)); k = ease(t, T(6, 'put') - .2, T(6, 'years')); tag(h, 26, str(round(mix(1854, 2024, k))), 'BRAIN ROT, IN STORAGE', AMBER)
    elif t < WOTY: im = bars(t); cam = drift(t, OX, WOTY, (1.0, 320, 180), (1.12, 330, 185)); note(h, 22, "USE OF 'BRAIN ROT', PER OXFORD")
    elif t < LOOS:
        im = hall(t); brain(im, 'proud', 169, 252, 1., t, shadow='#7a5636'); cam = drift(t, WOTY, LOOS, (2., 185, 215), (2.4, 172, 210)); tag(h, 26, 'WORD OF THE YEAR', 'OXFORD 2024', AMBER); d = ImageDraw.Draw(im)
        for k in range(26): r = random.Random(k); q = (t - WOTY) * (.4 + .3 * r.random()) - r.random() * .2; px = 90 + 170 * r.random() + 6 * math.sin(t * 5 + k); 0 < q < 1 and d.rectangle((px, 90 + 190 * q, px + 3, 93 + 190 * q), fill=(PINK, AMBER, MINT, SKY)[k % 4])
    else:
        im = hall(t, dict(r=LOO)); k = ease(t, LOOS, S.duration); im = grade(im, (.85, .95, 1.15)); brain(im, 'walk', mix(200, 372, k), 318, 1.15, t); cam = drift(t, LOOS, S.duration, (1.4, 330, 235), (1.75, 400, 240)); tag(h, 26, 'MIND THE TOILET', 'MODERN WING', MINT) if t > T(8, 'mind') - .3 else tag(h, 26, 'MODERN WING', None, AMBER) if t > T(8, 'modern') - .1 else None
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
