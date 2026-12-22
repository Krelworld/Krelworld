from common import *
import c1
S = Script(EP / 'c2', TAKE, gaps=[.5, .45, .4, .4, .45, .6, .4, .45], lead=.3, tail=.6, maxgap=.2, cast={4: [('lantern', .5)]}); T = S.at; V = Talk(S); CAPS = S.captions(46)
A = lambda i: T(i) - .16
X2, SAL, DOC, BUT, LAN, THEO, SAFE, WER, BAN, TRO = 0, A(1), A(2), A(3), T('lantern') - .1, A(4), A(5), A(6), A(7), A(8); HORSES = T(4, 'seven') - .15; YOUNG = T(6, 'young') - .15
CUTS = [0, SAL, DOC, BUT, LAN, THEO, HORSES, SAFE, WER, YOUNG, BAN, TRO]
def salon(t):
    im = B('salon'); L = Light((.96, .94, .98)); fire(L, 168, 205, 120, t, .5); [fire(L, x, y, 70, t + x, .22, '#ffd08a') for x, y in ((380, 30), (118, 95), (560, 150))]; im = L.apply(im); smoke(im, t, 192, 165, 130, 12, (96, 92, 100), .5); return im
def surgery(t, dark=0.):
    im = B('physician'); L = Light((.95 - dark, .95 - dark, 1. - dark)); fire(L, 45, 280, 120, t, .4); [fire(L, x, y, 80, t + x, .3, '#ffd08a') for x, y in ((144, 195), (376, 205))]; return L.apply(im)
def town(t):
    im = B('leipzig'); L = Light((.97, .97, 1.)); L.pool(590, 200, 110, '#ffb55e', .3 + .03 * math.sin(t * 5)); im = L.apply(im); snow(im, t, 60, v=20, big=.25); return im
def scene(t):
    h = hud(); hot = AMBER
    if t < SAL: im, cam, h = exhibit(t, X2, SAL, 'TWO', 'BOOKS', NOVEL, 'r')
    elif t < DOC:
        im = salon(t); brain(im, 'read', 320, 300, 1.2, t); a = T(1, 'lesesucht') - .1; cam = drift(t, SAL, a, (1.5, 190, 190), (1.1, 300, 185)) if t < a else drift(t, a, DOC, (1.25, 400, 200), (1.6, 340, 240))
        for i, (w, s, c) in enumerate((('lesesucht', 'READING MANIA', AMBER), ('lesewut', 'READING CRAZE', PINK), ('leseseuche', 'READING PLAGUE', CORAL))):
            nx = T(1, ('lesewut', 'leseseuche')[i]) - .1 if i < 2 else DOC
            if T(1, w) - .1 < t < nx: tag(h, 24, w.upper(), s, c)
    elif t < BUT:
        im = surgery(t); cam = drift(t, DOC, BUT, (1.05, 320, 180), (1.45, 300, 200)); k = T(2, 'about') - .3
        if t < k: tag(h, 26, 'LONDON', '1768', AMBER)
        elif t < T(2, 'cheerful') - .1: card(h, 122, 20, 518, 112, 'BY DR TISSOT'); [text(h, 320, 52 + 21 * i, s, 'm', AMBER, outline=0) for i, s in enumerate(('AN ESSAY ON DISEASES INCIDENTAL', 'TO LITERARY AND', 'SEDENTARY PERSONS'))]
        else: stamp(h, 320, 60, 'NOT CHEERFUL', CORAL, t, T(2, 'cheerful') - .1, -3)
    elif t < T(3, 'patients') - .5: im = c1.study(20 + t); cam = drift(t, BUT, BUT + 4, (1.9, 500, 190), (1.6, 500, 185)); tag(h, 26, 'BUTTER MAN', 'PREVIOUSLY:', AMBER)
    elif t < THEO:
        glow = clamp((t - LAN) / .15) if t > LAN else 0; im = surgery(t, .35 * glow); on = V.on(t, 'lantern'); q = abs(math.sin((t - LAN) * 16)) if on else 0
        stand(im, LANTERN, 296, 338, 1.35, 1 + .03 * q, 1 - .03 * q); a = np.asarray(im); L = Light((1., 1., 1.)); L.pool(296, 240, 150 + 14 * q, '#ffd46b', .5 + 1.1 * glow + .3 * q); im = L.apply(Image.fromarray(a)); cam = drift(t, BUT, LAN, (1.15, 320, 190), (1.5, 300, 215)) if t < LAN else drift(t, LAN, THEO, (2.1, 296, 205), (1.9, 296, 215)); hot = PINK if on else AMBER
        if t < LAN: tag(h, 26, 'THIS GENTLEMAN', 'ALSO:', AMBER)
        elif not on and t > LAN + 1: tag(h, 26, 'NOT LANTERNS', None, MINT)
    elif t < SAFE:
        im = surgery(t); stand(im, BELLY, 250, 338, 1.35, 1 + .012 * math.sin(t * 6), 1); cam = drift(t, THEO, HORSES, (1.3, 290, 215), (1.6, 272, 232)); tag(h, 26, 'A THEOLOGIAN', 'THE PATIENT:', AMBER) if t < T(4, 'books') else None
        if t > HORSES:
            cam = drift(t, HORSES, SAFE, (1.5, 330, 215), (1.65, 330, 215)); k = ease(t, HORSES, HORSES + .4); r = round(86 * k); c = Image.new('RGB', (180, 180), '#2a0f1c'); d = ImageDraw.Draw(c); [d.ellipse((90 - q, 90 - q, 90 + q, 90 + q), outline='#47192c', width=5) for q in range(20, 120, 17)]
            fight = t > T(4, 'fight') - .2
            for i, s in enumerate(HORSE):
                an = i * TAU / 7 + t * (1.5 if fight else .9); x, y = 90 + 56 * math.cos(an), 96 + 48 * math.sin(an) - abs(5 * math.sin(t * 11 + i)); s = s.transpose(0) if math.sin(an) > 0 else s; c.paste(s, (round(x - s.width / 2), round(y - s.height / 2)), s)
            if fight:
                for i in range(5): rr = random.Random(int(t * 9) * 7 + i); x, y = 40 + 100 * rr.random(), 40 + 100 * rr.random(); d.line((x - 7, y - 7, x + 7, y + 7), fill='#fff6c8', width=2); d.line((x + 7, y - 7, x - 7, y + 7), fill='#ffc857', width=2)
            if r > 4: c = c.resize((r * 2, r * 2), 0); cx, cy = 422, 200; ImageDraw.Draw(im).line((262, 258, cx - r + 8, cy + 10), fill='#e8c24a', width=2); im.paste(c, (cx - r, cy - r), oval(r * 2, r * 2)); ImageDraw.Draw(im).ellipse((cx - r, cy - r, cx + r, cy + r), outline='#e8c24a', width=4)
            tag(h, 26, 'SEVEN HORSEMEN', 'DIAGNOSIS:', CORAL, 170)
    elif t < WER:
        im = surgery(t); brain(im, 'read', 296, 300, 1.35, t); L = Light((.9, .9, .95)); L.pool(296, 260, 110, '#ffdca0', .5); im = L.apply(im); cam = drift(t, SAFE, WER, (1.7, 300, 235), (2.1, 298, 250)); tag(h, 26, 'A BOOK', 'SAFETY INFORMATION:', MINT) if t > T(5, 'safety') - .1 else None
    elif t < YOUNG:
        im = town(t); a = T(6, 'merchandise') - .5; cam = drift(t, WER, a, (1.05, 320, 180), (1.35, 400, 185)) if t < a else drift(t, a, YOUNG, (2.4, 560, 185), (2.8, 575, 195))
        if t < a: tag(h, 26, 'A NOVEL', '1774', AMBER)
        else: [tag(h, 26, s, 'OFFICIAL MERCHANDISE*' if 0 else 'MERCHANDISE', PINK) for w, s, nx in (('prints', 'PRINTS', 'porcelain'), ('porcelain', 'PORCELAIN', 'perfume'), ('perfume', 'PERFUME', None)) if T(6, w) - .15 < t < (T(6, nx) - .15 if nx else YOUNG)]
    elif t < BAN:
        im = town(t); cam = drift(t, YOUNG, BAN, (1.9, 420, 235), (1.6, 380, 230)); j, y = T(6, 'blue') - .1, T(6, 'yellow') - .1
        if t > y: tag(h, 26, 'YELLOW TROUSERS', None, AMBER)
        elif t > j: tag(h, 26, 'BLUE JACKET', None, SKY)
    elif t < TRO:
        im = town(t); k = T(7, 'outfit') - .3; cam = drift(t, BAN, k, (1.3, 230, 210), (1.6, 205, 225)) if t < k else drift(t, k, TRO, (2.7, 208, 262), (2.9, 212, 268)); tag(h, 26, 'LEIPZIG', '1775', AMBER) if t < k else stamp(h, 320, 70, 'BANNED', CORAL, t, T(7, 'outfit') - .05, -6, 'big')
    else:
        im = town(t); brain(im, 'werther', 320, 318, 1.6, t); cam = drift(t, TRO, S.duration, (1.6, 320, 250), (2., 320, 268)); tag(h, 26, 'UNDER SUSPICION', None, CORAL) if t > T(8, 'looking') - .1 else None
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
