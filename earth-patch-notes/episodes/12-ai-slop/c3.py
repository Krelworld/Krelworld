from common import *
S = Script(EP / 'c3', TAKE, gaps=[.5, .55, .5, .45, .45], lead=.35, tail=1., maxgap=.2, cast={1: [('racter', .4)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
ADV, INTRO, HERE, ROB, YEARS, HUM, SO, FAST, AMAZ, ONE, COST, WAIT = A(0, 'it'), A(0, 'the', 1), A(0, "here's"), T('racter') - .1, A(1), A(1, 'it'), A(2), A(3), A(3, 'amazon'), A(3, 'one'), A(4), A(5)
CUTS = [0, ADV, INTRO, HERE, ROB, YEARS, HUM, SO, FAST, AMAZ, ONE, COST, WAIT]
def study(t, talk=False):
    im = B('retro'); g = .55 + .08 * math.sin(t * 9) + (.25 * abs(math.sin(t * 13)) if talk else 0); d = ImageDraw.Draw(im)
    if talk: [d.line((334, 176 + 6 * k, 334 + 22 * abs(math.sin(t * 6 + k * 1.7)) + 6, 176 + 6 * k), fill='#1d6a3a', width=2) for k in range(5)]
    return lit(im, (.95, .95, 1.), (350, 190, 100, '#7dffb0', g), (473, 210, 60, '#ffb55e', .4 + flick(t)))
def cover(t, a, b):
    im = Image.new('RGB', (W, H), '#141020'); d = ImageDraw.Draw(im); [d.line((0, y, W, y), fill='#1a1528') for y in range(0, H, 16)]; d.rectangle((216, 24, 430, 330), fill='#0a0812'); d.rectangle((206, 16, 420, 322), fill='#b5443a', outline='#2a0c10', width=3); d.rectangle((206, 16, 222, 322), fill='#8a2f28'); d.rectangle((236, 40, 406, 300), outline='#ffcf8a', width=2)
    m = B('retro').crop((296, 150, 416, 250)); im.paste(m, (261, 60)); d.rectangle((261, 60, 381, 160), outline='#2a0c10', width=2)
    if t > a: [text(im, 321, 188 + 24 * k, s, 'm', CREAM, outline=0) for k, s in enumerate(('THE FIRST BOOK', 'EVER WRITTEN', 'BY A COMPUTER'))]
    if t > b: text(im, 321, 280, '(WE CHECKED THE SPELLING)', 's', '#ffcf8a', outline=0)
    return im
def depot(t, glow=1.):
    im = B('books'); src = im.copy(); o = int(t * 26) % 8; d = ImageDraw.Draw(im); im = lit(im, (.95, .95, 1.), (332, 280, 90, '#ffd98a', .5 * glow), (455, 200, 60, '#ffb55e', .3 + .2 * abs(math.sin(t * 9)))); sparks(im, t, 360, 150, 30, 20, 10); return im
def scene(t):
    h = hud(); hot = AMBER
    if t < ADV: im = study(t); cam = drift(t, 0, ADV, (1.05, 320, 180), (1.6, 370, 205)); tag(h, 26, 'RACTER', '1984', AMBER)
    elif t < HERE: im = cover(t, T(0, 'first') - .1, T(0, 'spelling') - .1); cam = drift(t, ADV, HERE, (1.05, 320, 180), (1.25, 320, 208)); stamp(h, 498, 90, 'UNEDITED', MINT, t, T(0, 'unedited') - .1, -7, 'l')
    elif t < ROB: im = study(t); cam = drift(t, HERE, ROB, (1.8, 420, 240), (2.3, 426, 245)); tag(h, 26, 'DINNER', None, MINT)
    elif t < YEARS: im = study(t, V.on(t, 'racter')); q = T('racter', 'i') - .1; cam = drift(t, ROB, q, (2.2, 385, 215), (2.4, 385, 215)) if t < q else drift(t, q, YEARS, (2.7, 352, 188), (3.2, 350, 188)); hot = GREEN
    elif t < HUM: im = cover(t, 0, 1e9); cam = drift(t, YEARS, HUM, (1.05, 320, 180), (1.3, 320, 190)); tag(h, 26, 'EVIDENCE', None, AMBER)
    elif t < SO: im = study(t); a = T(1, 'people') - .1; b = [(x, y) for x, y in ((232, 326), (292, 336), (548, 330), (606, 322))]; d = ImageDraw.Draw(im); k = ease(t, a, a + .6); [(d.ellipse((x - 15, y - 62 + 90 * (1 - k), x + 15, y - 30 + 90 * (1 - k)), fill='#28325e', outline='#8ea2dd'), d.ellipse((x - 26, y - 34 + 90 * (1 - k), x + 26, y + 50 + 90 * (1 - k)), fill='#28325e', outline='#8ea2dd')) for x, y in b]; cam = drift(t, HUM, SO, (1.5, 380, 230), (1.2, 390, 225)); tag(h, 26, 'PEOPLE IN THE ROOM', None, CORAL) if t > a + .4 else None
    elif t < FAST: im = study(t); bucket(im, 'half', 520, 340, 1.3, t); a = T(2, 'next') - .1; cam = drift(t, SO, FAST, (1.3, 380, 220), (1.5, 420, 235)); tag(h, 26, 'TOO MANY HUMANS', None, CORAL) if t < a else tag(h, 26, 'FIXED', None, MINT)
    elif t < AMAZ: im = depot(t); cam = drift(t, FAST, AMAZ, (2., 470, 170), (1.5, 420, 190)); a = T(3, 'twenty') - .1; tag(h, 26, 'ONE BOOK', 'EVERY 20 MINUTES', AMBER) if t > a else tag(h, 26, '2012', None, AMBER)
    elif t < ONE: im = depot(t); cam = drift(t, AMAZ, ONE, (1.4, 380, 190), (1.0, 320, 180)); k = ease(t, AMAZ + .2, T(3, 'thousand')); big(h, 60, count(100000 * k) + ('+' if k >= 1 else ''), AMBER, 'xl'); text(h, 320, 92, 'BOOKS', 'm', CREAM)
    else:
        im = lit(B('books'), (.5, .52, .68), (332, 270, 110, '#ffd98a', .7)); a = T(3, 'wood') - .1; twinkle(im, t, 280, 170, 390, 270, 7); z = 1.5 * ease(t, a, a + .4) if t < COST else 1.5; z > .1 and stand(im, SEAT, 332, 272 - 4 * abs(math.sin(t * 2)), z, shadow=None); e = COST if t < COST else WAIT if t < WAIT else S.duration; b0 = ONE if t < COST else COST if t < WAIT else WAIT
        cam = drift(t, b0, e, *(((1.2, 332, 210), (1.7, 332, 225)) if t < COST else ((2.2, 332, 225), (2.4, 332, 222)) if t < WAIT else ((1.7, 332, 225), (1.05, 320, 180))))
        if t < COST: t > a and tag(h, 26, 'WOOD TOILET SEATS', 'WORLD OUTLOOK, 2007 TO 2012', AMBER)
        elif t < WAIT: stamp(h, 470, 90, '$795', CORAL, t, T(4, 'seven') - .1, -6, 'big')
        else: bucket(im, 'read', 230, 316, 1.3, t); tag(h, 26, 'COMING SOON', None, MINT) if t > T(5, 'film') - .1 else None
    if ADV <= t < HERE or YEARS <= t < HUM: band(h)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
