from common import *
S = Script(EP / 'c4', TAKE, gaps=[.45, .5, .5, .45, .5], lead=.35, tail=.8, maxgap=.2); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
HERE, FARM, SEARCH, PAID, COL, POINT, HAVE, REC, SAVE = A(0, 'so'), A(1), A(1, 'a'), A(1, 'then'), A(2), A(3), A(3, 'it'), A(4), A(5)
CUTS = [0, HERE, FARM, SEARCH, PAID, COL, POINT, HAVE, REC, SAVE]
def farm(t, amb=(.95, .97, 1.)):
    im = B('farm'); src = im.copy(); d = ImageDraw.Draw(im)
    for k in range(9): q = (t * .16 + k / 9) % 1; y = mix(80, 350, q ** 1.6); x = mix(404, 330, q ** 1.6); z = .15 + q; d.polygon([(x - 13 * z, y), (x + 13 * z, y - 3 * z), (x + 15 * z, y + 12 * z), (x - 12 * z, y + 14 * z)], fill='#f1ecdc', outline='#6b6a60')
    r = random.Random(int(t * 10)); [d.point((r.randint(0, 639), r.randint(120, 330)), fill='#bfe9ff') for _ in range(70)]; return lit(im, amb, (320, 20, 160, '#cfe8ff', .22 + .04 * math.sin(t * 23)))
ASK = 'HOW TO BOIL AN EGG'
def search(t, a, b):
    im = farm(t, (.38, .4, .5)); d = ImageDraw.Draw(im); d.rectangle((90, 70, 550, 112), fill='#f4f1e6', outline='#0a0a16', width=3); d.ellipse((104, 82, 120, 98), outline='#4a5a8a', width=3); d.line((118, 96, 125, 104), fill='#4a5a8a', width=3)
    n = int(len(ASK) * clamp((t - SEARCH - .3) / 1.8)); text(im, 138, 91, ASK[:n] + ('_' if int(t * 3) % 2 else ''), 'l', '#1a1a2e', 'lm', 0)
    for k, (w, v) in enumerate((('HOW', '$0.00'), ('TO', '$0.00'), ('BOIL', '$0.02'), ('EGG', '$0.09'))):
        if t > b + .16 * k: x = 145 + 116 * k; hi = v != '$0.00'; plate(im, x - 50, 134, x + 50, 194, MINT if hi else '#4a5a8a'); text(im, x, 152, w, 'm', CREAM, outline=0); text(im, x, 176, v, 'm', MINT if hi else '#7485b8', outline=0)
    return im
def bill(h, t, rows):
    card(h, 180, 46, 460, 206, 'ONE ARTICLE', AMBER); y = 86
    for a, s, v in rows:
        if t > a: text(h, 200, y, s, 'm', CREAM, 'lm', 0); text(h, 440, y, v, 'm', AMBER, 'rm', 0)
        y += 36
def scene(t):
    h = hud(); hot = AMBER
    if t < HERE: im = lit(B('books'), (.8, .82, .95), (332, 280, 90, '#ffd98a', .4)); bucket(im, 'half', 332, 300, 1.4, t); cam = drift(t, 0, HERE, (1.5, 370, 210), (1.7, 350, 225)); tag(h, 26, 'THE SUSPECT', None, CORAL) if t > T(0, 'machines') - .1 else None
    elif t < FARM: im = farm(t); cam = drift(t, HERE, FARM, (2.4, 130, 260), (2.0, 170, 250)); tag(h, 26, 'PEOPLE', None, MINT) if t > T(0, 'people') - .1 else None
    elif t < SEARCH: im = farm(t); cam = drift(t, FARM, SEARCH, (1.5, 200, 230), (1.0, 320, 180)); a = T(1, 'four') - .1; k = ease(t, a, a + 1.1); big(h, 60, count(4000 * k), AMBER, 'xl') if t > a else tag(h, 26, '2009', None, AMBER); text(h, 320, 92, 'A DAY', 'm', CREAM) if t > a else None
    elif t < PAID: im = search(t, SEARCH, T(1, 'which') + .3); cam = drift(t, SEARCH, PAID, (1.0, 320, 180), (1.12, 320, 160)); text(h, 320, 222, 'EXAMPLE, WITH INVENTED PRICES', 's', '#b8c4ea') if t > T(1, 'which') + .3 else None
    elif t < COL: im = farm(t); cam = drift(t, PAID, COL, (2.2, 520, 260), (2.6, 500, 262)); stamp(h, 460, 90, '$15', MINT, t, T(1, 'fifteen') - .1, -6, 'big')
    elif t < POINT: im = farm(t, (.42, .44, .55)); a, b = T(2, 'two') - .1, T(2, 'maybe') - .1; bill(h, t, ((COL + .2, 'WRITING', '$15.00'), (a, 'TIDYING UP', '$2.50'), (b, 'FACTS (MAYBE)', '$1.00'))); cam = drift(t, COL, POINT, (1.1, 320, 180), (1.25, 320, 180))
    elif t < REC:
        im = sheet(130, 14, 510, 400); d = ImageDraw.Draw(im); text(im, 320, 44, 'HOW TO BOIL AN EGG', 'l', '#3a2a1c', outline=0); lines(im, t, 160, 76, 480, 3, 11); lines(im, t, 160, 240, 480, 8, 11); a = T(3, 'adverts') - .4
        for k, (x0, y0, x1, y1, c) in enumerate(((160, 112, 316, 160, '#d8504a'), (324, 112, 480, 160, '#3a78b5'), (160, 168, 480, 228, '#e0a02a'), (20, 60, 116, 300, '#4a8a4f'), (524, 60, 620, 300, '#7a4aa0'))):
            if t > a - .7 + .2 * k: d.rectangle((x0, y0, x1, y1), fill=c, outline='#1a1016', width=2); text(im, (x0 + x1) / 2, (y0 + y1) / 2, 'ADVERT', 'm' if k < 2 or k > 2 else 'l', CREAM)
        cam = drift(t, POINT, REC, (1.35, 320, 135), (1.0, 320, 180))
    elif t < SAVE: im = farm(t, (.42, .44, .55)); cam = drift(t, REC, SAVE, (1.2, 320, 180), (1.05, 320, 180)); rows = ((T(4, 'cheap') - .3, 'MAKE IT CHEAP'), (T(4, 'lot') - .3, 'MAKE A LOT OF IT'), (T(4, "don't") - .1, "DON'T LOOK")); card(h, 190, 40, 450, 190, 'THE RECIPE', GREEN); [text(h, 320, 84 + 36 * i, s, 'l', CREAM) for i, (a, s) in enumerate(rows) if t > a]
    else:
        a = T(5, 'fifteen') - .1; dark = ease(t, a, a + .9); im = farm(t, (.95 - .7 * dark,) * 3); x = 330; bucket(im, 'half' if t < a else 'full', x, 318, 1.5, t); gloop(im, t, a - .2, x, 90, 232, 7, 7); cam = drift(t, SAVE, S.duration, (1.1, 330, 190), (1.5, 330, 225)); stamp(h, 470, 90, '$15', CORAL, t, a, -6, 'big'); t > a + .5 and ImageDraw.Draw(h).line((425, 100, 515, 80), fill=CORAL, width=5)
    if POINT <= t < REC: band(h)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
