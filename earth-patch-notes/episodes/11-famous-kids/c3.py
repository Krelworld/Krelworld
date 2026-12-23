from common import *
S = Script(EP / 'c3', TAKE, gaps=[.5, .5, .5, .45, .45, .8, .5, .8], lead=.4, tail=.8, maxgap=.2, cast={5: [('jordan', .55)], 6: [('north', .5)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
HAM, NIGHT, INSIDE, LADIES, TWO, KEMB, MAN, COUGH, ACTR, JORD, PAINT, NORTH, ISLE, CAKE, GONE, BACK, SKIP = A(0, 'played', 0), A(1), A(1, 'inside'), A(1, 'one'), A(2), A(2, 'great') - .25, A(3), A(3, 'but'), A(4), T('jordan') - .1, A(5), T('north') - .1, A(6), A(6, 'other') - .15, A(7), A(7, 'then', 1), A(8)
CUTS = [0, HAM, NIGHT, INSIDE, LADIES, TWO, KEMB, MAN, COUGH, ACTR, JORD, PAINT, NORTH, ISLE, CAKE, GONE, BACK, SKIP]
def pit(t, amb=.95): im = B('pit'); im = bob(im, t, (0, 180, 440, 330), 34, 1.2, 5); d = round(1.5 * math.sin(t * 2.2)); src = B('pit'); im.paste(src.crop((500, 128, 580, 250)), (500, 128 + (d > 0)), oval(80, 122)); im = lit(im, (amb, amb, 1.), (552, 190, 90, '#ffe2a8', .35 + .04 * math.sin(t * 3)), (330, 20, 70, '#ffb55e', .3 + flick(t))); motes(im, t, 26, '#ffe9b8', 20, 230); return im
def crush(t): im = bob(B('crush'), t, (0, 190, 640, 356), 30, 2, 10); im = lit(im, (1., 1., 1.02), (586, 170, 60, '#ffb55e', .4 + flick(t)), (40, 130, 50, '#ffb55e', .3 + flick(t, 3))); snow(im, t, 60); return im
def wings(t): im = lit(B('wings'), (.95, .95, 1.), (262, 214, 70, '#ffb55e', .4 + flick(t))); motes(im, t, 24, '#ffe9b8', 60, 300); return im
def island(t):
    im = Image.new('RGB', (W, H), '#2a3a5c'); d = ImageDraw.Draw(im)
    for y in range(0, 190, 10): q = y / 190; d.rectangle((0, y, W, y + 10), fill=tuple(int(mix(a, b, q)) for a, b in zip((40, 52, 92), (214, 140, 96))))
    for y in range(190, 360, 6): q = (y - 190) / 170; d.rectangle((0, y, W, y + 6), fill=tuple(int(mix(a, b, q)) for a, b in zip((60, 78, 110), (14, 20, 48)))); [d.line(((k * 97 + y * 13 + t * (8 + y % 11)) % 700 - 30, y + 2, (k * 97 + y * 13 + t * (8 + y % 11)) % 700 - 30 + 14 + (y - 190) / 8, y + 2), fill='#8a90a8') for k in range(6)]
    d.ellipse((490, 60, 530, 100), fill='#ffe2a0'); d.polygon([(200, 236), (240, 214), (280, 196), (330, 190), (380, 204), (430, 226), (450, 238), (420, 246), (230, 246)], fill='#4a3b34', outline='#1c1418'); d.polygon([(240, 214), (280, 196), (330, 190), (380, 204), (340, 206), (290, 210)], fill='#5f7a3c')
    x, y = 326, 192; b = round(math.sin(t * 2.4)); d.rectangle((x - 5, y - 8, x - 1, y), fill='#e8e0cc'); d.rectangle((x + 1, y - 8, x + 5, y), fill='#e8e0cc'); d.polygon([(x - 9, y - 7), (x - 7, y - 24 + b), (x + 7, y - 24 + b), (x + 9, y - 7)], fill='#26345c', outline='#0c1024'); d.rectangle((x - 4, y - 31 + b, x + 4, y - 24 + b), fill='#e0a884'); d.polygon([(x - 13, y - 29 + b), (x, y - 40 + b), (x + 13, y - 29 + b)], fill='#141828'); d.rectangle((x - 1, y - 35 + b, x + 1, y - 32 + b), fill='#d23b3b'); return im
def money(t):
    im = lit(B('stage'), (.6, .62, .75), (230, 240, 120, '#ffe2a8', .7), (420, 240, 90, '#ffe2a8', .35)); a, b = T(2, 'fifty') - .3, T(2, 'twelve') - .25; n = 50 * ease(t, a, a + 1.1); m = 12 * ease(t, b, b + .5)
    [stack(im, 172 + 36 * k, 266, max(0, min(25, n - 25 * k)), 32, 3) for k in range(2)]; stack(im, 440, 266, m, 32, 3); pig(im, 'glee' if t > a + .6 else 'hope', 310, 268, .75, t); return im, a, b
def scene(t):
    h = hud(); hot = AMBER
    if t < HAM: im = crush(t); cam = drift(t, 0, HAM, (1.0, 320, 180), (1.35, 430, 200)); tag(h, 26, 'LONDON', '1804', AMBER) if t < T(0, 'william') - .1 else tag(h, 26, 'MASTER BETTY', 'AGE 13', AMBER)
    elif t < NIGHT: im = pit(t); a = T(0, 'hamlet') - .15; cam = drift(t, HAM, NIGHT, (2.3, 540, 170), (2.7, 548, 172)) if t < a else (2.9, 540, 165); tag(h, 26, 'HAMLET', None, AMBER) if t > a else None
    elif t < INSIDE: im = crush(t); g = T(1, 'guards') - .15; cam = drift(t, NIGHT, g, (1.4, 200, 200), (1.2, 260, 200)) if t < g else drift(t, g, INSIDE, (1.7, 420, 205), (2.1, 440, 210)); tag(h, 26, 'JUST AFTER MIDDAY', 'THE PLAY IS IN THE EVENING', AMBER) if T(1, 'gathering') < t < g else tag(h, 26, 'GUARDS', None, CORAL) if t > g else None
    elif t < LADIES: im = pit(t); a = T(1, 'fainted') - .1; cam = drift(t, INSIDE, a, (1.3, 250, 230), (1.8, 300, 250)) if t < a else drift(t, a, LADIES, (2.3, 322, 268), (2.5, 322, 268)); stamp(h, 180, 70, 'FAINTED', CORAL, t, a, -6, 'l')
    elif t < TWO:
        im = pit(t); src = im.copy(); a = T(1, 'gentlemen') - .3
        for k, (x, y) in enumerate(((58, 28), (130, 58), (118, 236))): q = round(3 * math.sin(t * 12 + k)); im.paste(src.crop((x, y, x + 44, y + 44)), (x + q, y), oval(44, 44))
        cam = drift(t, LADIES, a, (2., 165, 92), (2.2, 160, 92)) if t < a else drift(t, a, TWO, (1.5, 220, 235), (1.7, 220, 245)); tag(h, 26, 'ACCORDING TO ONE ACCOUNT', None, AMBER) if t < a else None
    elif t < MAN:
        im, a, b = money(t); cam = drift(t, TWO, MAN, (1.35, 320, 215), (1.6, 320, 218)); 
        if t > a: text(h, 190, 60, 'MASTER BETTY', 'm', CREAM); text(h, 190, 86, '£50 A NIGHT', 'big', AMBER)
        if t > b - .6: text(h, 470, 60, 'JOHN KEMBLE', 'm', CREAM); t > b and text(h, 470, 86, '£12', 'big', CORAL)
    elif t < COUGH: im = wings(t); cam = drift(t, MAN, COUGH, (1.15, 290, 160), (1.5, 230, 150)); tag(h, 26, 'JOHN KEMBLE', 'ACTOR, MANAGER, BEING POLITE', AMBER)
    elif t < ACTR:
        im = wings(t); a = T(3, 'coughing') - .1
        if t > a: q = t - a; k = abs(math.sin(q * 11)) * max(0, 1 - q / 1.3); src = im.copy(); im.paste(src.crop((44, 80, 206, 220)), (44 + round(5 * k), 80 + round(4 * k)), oval(162, 140)); d = ImageDraw.Draw(im); [d.ellipse((206 + 60 * ((q * 1.4 + j / 5) % 1) - 3, 140 + 12 * math.sin(j * 2) - 3, 206 + 60 * ((q * 1.4 + j / 5) % 1) + 3, 140 + 12 * math.sin(j * 2) + 3), outline='#e8ecff') for j in range(5)]
        cam = drift(t, COUGH, ACTR, (2., 165, 140), (2.6, 172, 135)); stamp(h, 455, 110, 'COUGH', CORAL, t, a, 7, 'xl')
    elif t < PAINT: im = pit(t, .85); talk = V.on(t, 'jordan'); q = round(2 * abs(math.sin(t * 16))) if talk else 0; src = im.copy(); im.paste(src.crop((60, 6, 104, 70)), (60, 6 - q), oval(44, 64)); cam = drift(t, ACTR, PAINT, (2.6, 124, 72), (3.2, 100, 58)); hot = PINK if t > JORD else AMBER; tag(h, 26, 'MRS JORDAN, SUPPOSEDLY', None, AMBER) if t > JORD else None
    elif t < ISLE:
        im = B('manager').filter(__import__('PIL.ImageFilter', fromlist=['x']).GaussianBlur(3)); im = frost(im, .4); d = ImageDraw.Draw(im); a, b = T('north', 'buonaparte') - .1, T('north', 'world') - .1; x, y = 320, 178; r = 96; d.ellipse((x - r - 5, y - r - 5, x + r + 5, y + r + 5), fill='#1a1014'); d.ellipse((x - r, y - r, x + r, y + r), fill='#24507c')
        L = Image.new('L', (W, H), 0); q = ImageDraw.Draw(L); q.ellipse((x - r, y - r, x + r, y + r), fill=255); land = Image.new('RGB', (W, H), '#24507c'); l = ImageDraw.Draw(land); [l.ellipse((x - 220 + (k * 61 + t * 14) % 440 - e, yy - f, x - 220 + (k * 61 + t * 14) % 440 + e, yy + f), fill='#8fa050') for k, (yy, e, f) in enumerate(((120, 34, 20), (170, 26, 30), (210, 40, 18), (140, 30, 22), (232, 22, 14), (180, 34, 26), (110, 26, 12)))]
        if t > b: s = Image.new('RGB', (W, H), '#c04a4a'); land.paste(Image.blend(land, s, .45).crop((x, 0, W, H)), (x, 0))
        im.paste(land, (0, 0), L); im = lit(im, (.6, .62, .75), (290, 150, 110, '#fff0d0', .75)); d = ImageDraw.Draw(im); t > b and d.line((x, y - r - 8, x, y + r + 8), fill='#fff2b0', width=4); cam = drift(t, PAINT, ISLE, (1.05, 320, 180), (1.2, 320, 180)); hot = PINK if t > NORTH else AMBER
        if t > NORTH: text(h, 130, 180, 'HIM, 13', 'l', AMBER)
        if t > a: text(h, 512, 180, 'NAPOLEON', 'l', CORAL)
        tag(h, 26, 'JAMES NORTHCOTE, PAINTER', None, AMBER) if t > NORTH else None
    elif t < CAKE: im = island(t); cam = drift(t, ISLE, CAKE, (1.2, 320, 180), (1.7, 326, 190))
    elif t < GONE: im = lit(B('manager'), (.7, .7, .8), (330, 165, 80, '#ffd08a', .8 + flick(t))); cam = drift(t, CAKE, GONE, (2.4, 330, 185), (3., 330, 178)); tag(h, 26, 'HAPPY FIFTEENTH', None, MINT) if t > T(6, 'fifteen') - .1 else None
    elif t < SKIP:
        im = theatre(t, 1. if t < BACK else .8); u = T(7, 'only') - .1
        if t < T(7, 'university') - .4: cam = drift(t, GONE, BACK, (1.0, 320, 180), (1.12, 320, 200)); tag(h, 26, 'EVERYONE HAS GONE', None, CORAL) if t > T(7, 'moved') else None
        elif t < BACK: im = lit(B('register'), (.9, .92, 1.), (503, 150, 80, '#ffb55e', .4 + flick(t))); cam = drift(t, BACK - 1.6, BACK, (1.2, 400, 190), (1.3, 420, 200)); tag(h, 26, 'CAMBRIDGE', None, AMBER)
        elif t < u - 1.: im = theatre(t, 1.2); cam = drift(t, BACK, u - 1., (1.2, 320, 200), (1.4, 320, 210)); tag(h, 26, 'MR BETTY', '1812', AMBER)
        else: im = lit(B('stage'), (.5, .52, .65), (320, 255, 80, '#ffe2a8', .8)); cam = drift(t, u - 1., SKIP, (1.4, 320, 215), (1.8, 320, 225)); t > u + .2 and text(h, 320, 84, 'A SURPRISING BOY', 'big', AMBER); t > T(7, 'ordinary') - .15 and text(h, 320, 124, 'AN ORDINARY MAN', 'big', '#a9b0c8')
    else: im = theatre(t); pig(im, 'hope', 320, 268, .95, t); cam = drift(t, SKIP, S.duration, (1.9, 320, 225), (2.1, 320, 228))
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
