from common import *
S = Script(EP / 'c7', TAKE, gaps=[.55, .55, .45, .6], lead=.35, tail=1.6, maxgap=.2); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
SEVENTY, PICT, PARENTS, NINET, FAN, LOST, FILM, SHE, FAIR, TWENTY, PUB, ALSO, SIX, SOBY, HOME = A(0, 'seventy-two'), A(0, 'picture'), A(0, 'and'), A(1), A(1, 'fan'), A(1, 'they', 1), A(1, "we've"), A(1, 'she'), A(1, 'it'), A(2), A(2, 'the'), A(2, 'the', 1), A(3), A(4), A(4, 'and', 1)
CUTS = [0, SEVENTY, PICT, PARENTS, NINET, FAN, LOST, FILM, SHE, FAIR, TWENTY, PUB, ALSO, SIX, SOBY, HOME]
def crowd(im, t, grown=False):
    """The audience, as hopping shapes. Nobody in particular."""
    d = ImageDraw.Draw(im)
    for r in range(4):
        for c in range(13):
            g = random.Random(r * 20 + c); x = 70 + c * 42 + 20 * (r % 2) + g.random() * 8; y = 262 + r * 26; big_ = grown and g.random() < .22; hop = abs(math.sin(t * 6 - (1.1 if big_ else 0))) * (7 if big_ else 10); w, hh = (9, 26) if big_ else (6, 13); col = ('#c9a544', '#4f9cbc', '#b8507e', '#74ad52')[int(g.random() * 4)] if not big_ else '#9a9dac'
            d.rectangle((x - w, y - hh - hop, x + w, y - hop), fill=col, outline='#05060f'); d.ellipse((x - w, y - hh - 2 * w - hop, x + w, y - hh - hop), fill=col, outline='#05060f')
def tiles(d, t, a, n=5):
    x0, y0, x1, y1 = TV
    for i in range(n):
        if t > a + .12 * i: x = x0 + 8 + 23 * i; d.rectangle((x, y0 + 26, x + 18, y0 + 52), fill=GO, outline='#05060f'); d.polygon([(x + 6, y0 + 33), (x + 6, y0 + 45), (x + 13, y0 + 39)], fill='#05060f')
HAVE = [('book', 'A BOOK'), ('tour', 'A TOUR BEHIND THEM'), ('streaming', 'A STREAMING DEAL')]
def scene(t):
    h = hud(); hot = AMBER
    if t < SEVENTY: im = theatre(t); cam = drift(t, 0, SEVENTY, (1.0, 320, 180), (1.3, 320, 160)); fact(h, t, 18, T(0) - .1, 'THE TOUR'); lab(h, 'ON TOUR', '2024', AMBER) if t > T(0, '2024') - .15 else None
    elif t < PICT: im = frost(theatre(t), .5); cam = drift(t, SEVENTY, PICT, (1.3, 320, 160), (1.4, 320, 155)); fact(h, t, 18, 0, 'THE TOUR'); said(h, "THE SHOW'S TOUR PAGE"); k = ease(t, SEVENTY, T(0, 'shows')); big(h, 130, f'{round(72 * k)}', GO, 'huge'); big(h, 196, 'SHOWS', CREAM, 'big'); note(h, 226, 'IN 14 MONTHS') if t > T(0, 'fourteen') - .15 else None
    elif t < PARENTS: im = theatre(t); t > T(0, 'full') - .2 and crowd(im, t); cam = drift(t, PICT, PARENTS, (1.0, 320, 180), (1.25, 320, 225)); fact(h, t, 18, 0, 'THE TOUR'); lab(h, 'VERY SMALL PEOPLE', None, AMBER) if T(0, 'full') - .2 < t < T(0, 'all') - .1 else lab(h, 'THE SAME DANCE', 'ALL DOING', AMBER) if t >= T(0, 'all') - .1 else None
    elif t < NINET: im = theatre(t); crowd(im, t, True); cam = drift(t, PARENTS, NINET, (1.25, 320, 225), (1.5, 320, 240)); fact(h, t, 18, 0, 'THE TOUR'); lab(h, 'SOME PARENTS', None, AMBER) if t < T(0, 'doing', 1) - .1 else lab(h, 'SLIGHTLY LATER', 'SOME PARENTS', AMBER)
    elif t < FAN: im = void(t, '#ffd98a'); k = ease(t, NINET + .2, NINET + .45); item(im, CUP, 320, 300 - 14 * (1 - k), 2.6, 0); cam = drift(t, NINET, FAN, (1.0, 320, 185), (1.1, 320, 190)); fact(h, t, 19, T(1) - .1, 'THE AWARD'); lab(h, '2025', None, AMBER) if t < T(1, 'nominated') - .15 else lab(h, "A KIDS' CHOICE AWARD", 'NOMINATED. 2025.', AMBER)
    elif t < LOST: im = void(t, '#ffd98a'); item(im, CUP, 320, 300, 2.6, 0); cam = drift(t, FAN, LOST, (1.1, 320, 190), (1.2, 320, 195)); fact(h, t, 19, 0, 'THE AWARD'); lab(h, "KIDS' CREATOR", 'FAN FAVOURITE', AMBER)
    elif t < FILM: im = void(t, '#b9bccc'); item(im, CUPG, 320, 300, 2.6, -4); cam = drift(t, LOST, FILM, (1.2, 320, 195), (1.25, 320, 195)); fact(h, t, 19, 0, 'THE AWARD'); stamp(h, 320, 150, 'LOST', CORAL, t, T(1, 'lost') - .05, -6, 'title'); lab(h, 'MS RACHEL', 'THE WINNER', PINK) if t > T(1, 'ms') - .15 else None
    elif t < SHE: im = lounge(t, 1.2, '#ffc9de'); screen(im, '#ffc9de'); stand(im, RSIT, 196, 262, 1.7); cam = drift(t, FILM, SHE, (1.1, 300, 195), (1.4, 250, 215)); fact(h, t, 19, 0, 'THE AWARD'); lab(h, 'OUR OTHER FILM', 'ON THIS CHANNEL', PINK)
    elif t < FAIR: im = void(t, '#ffd98a'); item(im, DIPLOMA, 240, 300, 2.2, -8); item(im, DIPLOMA, 400, 300, 2.2, 8); cam = drift(t, SHE, FAIR, (1.0, 320, 185), (1.08, 320, 190)); fact(h, t, 19, 0, 'THE AWARD'); lab(h, "TWO MASTER'S DEGREES", 'MS RACHEL', PINK)
    elif t < TWENTY: im = void(t); stand(im, RGRAD, 210, 300, 2.4); pig(im, 'puff', 440, 300, 2.4, t, True); cam = drift(t, FAIR, TWENTY, (1.0, 320, 185), (1.1, 320, 195)); fact(h, t, 19, 0, 'THE AWARD'); lab(h, 'NOT A FAIR FIGHT', None, CORAL)
    elif t < PUB: im = void(t, '#ffb86a'); k = ease(t, T(2, 'picture') - .3, T(2, 'picture') - .1); k and book(im, 320, 200 + 14 * (1 - k), 1.5, -5); cam = drift(t, TWENTY, PUB, (1.0, 320, 185), (1.08, 320, 188)); fact(h, t, 20, T(2) - .1, 'THE BOOK'); lab(h, 'MARCH 2026', None, AMBER) if t < T(2, 'picture') - .2 else lab(h, 'A PICTURE BOOK', 'MARCH 2026', AMBER)
    elif t < ALSO: im = void(t, '#ffb86a'); book(im, 320, 190, 1.7, -5 + 1.5 * math.sin(t * 2)); cam = drift(t, PUB, ALSO, (1.08, 320, 188), (1.2, 320, 190)); fact(h, t, 20, 0, 'THE BOOK'); said(h, "THE PUBLISHER'S WORDS"); stamp(h, 320, 268, 'CAUTION: THIS BOOK IS LAVA', CORAL, t, T(2, 'caution') - .05, -3, 'l')
    elif t < SIX: im = void(t, '#ffb86a'); book(im, 320, 190, 1.7, -5); cam = drift(t, ALSO, SIX, (1.2, 320, 190), (1.26, 320, 190)); fact(h, t, 20, 0, 'THE BOOK'); said(h, "THE PUBLISHER'S CLAIM"); lab(h, 'INSTANT BESTSELLER', 'NEW YORK TIMES', AMBER, 450, 50) if t > T(2, 'instant') - .2 else None
    elif t < SOBY: im = lounge(t, 1.3); d = screen(im, '#14323a'); tiles(d, t, T(3, 'five') - .15); cam = drift(t, SIX, SOBY, (1.3, 400, 150), (1.9, 455, 100)); fact(h, t, 20, 0, 'THE BOOK'); lab(h, 'SIX DAYS LATER', None, AMBER, 300, 240) if t < T(3, 'five') - .15 else lab(h, '5 EPISODES ON NETFLIX', 'SIX DAYS LATER', AMBER, 300, 240)
    elif t < HOME:
        im = void(t, '#ffd98a'); cam = drift(t, SOBY, HOME, (1.0, 320, 180), (1.05, 320, 180)); lab(h, 'SPRING 2026', None, AMBER, 320)
        for i, (w, s) in enumerate(HAVE):
            if t > T(4, w) - .25: text(h, 250, 130 + 44 * i, s, 'l', CREAM, 'lm', 2); ImageDraw.Draw(h).line((208, 130 + 44 * i, 218, 140 + 44 * i, 236, 118 + 44 * i), fill=MINT, width=4)
    else: k = ease(t, HOME, S.duration); im = barn(t, 1. - .4 * k); cam = drift(t, HOME, S.duration, (1.0, 320, 180), (1.25, 320, 195))
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
