from common import *
S = Script(EP / 'c2', TAKE, gaps=[.4, .4, .5, .45, .45, .6, .55, .5, .7], lead=.4, tail=.7, maxgap=.2, cast={4: [('barr', .5)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
LIE, CHECK, PLAY, SUS, CAT, FLOOR, HORSE, REG, SALZ, LOCKED, ROYAL, SUM, WRONG = A(0, 'and', 0), A(1), A(2), A(3), T('barr') - .1, A(4), A(4, 'he'), A(5), A(6), A(6, 'barrington'), A(7), A(8), A(9)
CUTS = [0, LIE, CHECK, PLAY, SUS, CAT, FLOOR, HORSE, REG, SALZ, LOCKED, ROYAL, SUM, WRONG]
def room(t, play=1., puss=None):
    im = B('georgian'); src = im.copy()
    if play: dx = round(1.6 * math.sin(t * 17) * play); b = (478, 212, 528, 256); im.paste(src.crop(b), (478 + dx, 212 - abs(dx)), oval(50, 44)); dy = round(1.5 * math.sin(t * 5.2) * play); b = (462, 134, 520, 196); im.paste(src.crop(b), (462, 134 + dy), oval(58, 62))
    im = lit(im, (.92, .93, 1.), (55, 60, 70, '#ffb55e', .45 + flick(t)), (386, 70, 60, '#ffb55e', .4 + flick(t, 2)), (216, 130, 50, '#ffb55e', .35 + flick(t, 4)))
    if play:
        for k in range(7): g = random.Random(k); q = (t * .35 + g.random()) % 1; note8(im, 540 - 170 * q + 18 * math.sin(k * 2 + t * 2), 200 - 160 * q, k)
    if puss is not None: cat(im, 'pad' if puss < 1 else 'sit', mix(322, 372, puss), mix(230, 300, puss), mix(.35, .85, puss), t)
    return im
def note8(im, x, y, k):
    d = ImageDraw.Draw(im); c = '#ffe9b0'; x, y = round(x), round(y); d.ellipse((x - 4, y - 3, x + 1, y + 1), fill=c); d.line((x + 1, y - 1, x + 1, y - 13), fill=c); d.line((x + 1, y - 13, x + 6, y - 10), fill=c, width=2)
    if k % 2: d.ellipse((x + 6, y - 5, x + 11, y - 1), fill=c); d.line((x + 11, y - 3, x + 11, y - 15), fill=c); d.line((x + 1, y - 13, x + 11, y - 15), fill=c, width=2)
def floor_(t, talk=False):
    im = B('catscene'); src = im.copy(); q = round(1.5 * math.sin(t * 4)); b = (262, 262, 312, 326); im.paste(src.crop(b), (262, 262 + (q > 0)), oval(50, 64)); b = (400, 258, 452, 306); im.paste(src.crop(b), (400, 258 + round(2.5 * math.sin(t * 6))), oval(52, 48))
    if talk: im = V.jolt(im, t, 'barr', (74, 94, 134, 162), 3)
    return lit(im, (.95, .95, 1.), (147, 84, 60, '#ffb55e', .4 + flick(t)), (512, 130, 50, '#ffb55e', .4 + flick(t, 2)), (330, 300, 100, '#ffcf8a', .3))
def scene(t):
    h = hud(); hot = AMBER
    if t < LIE: im = room(t); cam = drift(t, 0, LIE, (1.7, 500, 200), (1.45, 460, 195)); tag(h, 26, 'LONDON', '1765', AMBER) if t < T(0, 'boy') else tag(h, 26, 'MOZART', 'ON TOUR', AMBER)
    elif t < CHECK: im = room(t); cam = drift(t, LIE, CHECK, (1.05, 320, 178), (1.2, 300, 180)); stamp(h, 480, 70, 'SURE HE IS', CORAL, t, T(0, 'lie') - .05, -6, 'l')
    elif t < PLAY: im = room(t, .5); cam = drift(t, CHECK, PLAY, (2., 120, 165), (2.35, 112, 158)); tag(h, 26, 'DAINES BARRINGTON', 'LAWYER, NATURALIST, SUSPICIOUS', AMBER) if t > T(1, 'called') else None
    elif t < SUS:
        im = room(t, 1.6 if t > T(2, 'plays') else 0); a = T(2, 'the') - .1; cam = drift(t, PLAY, a, (1.2, 470, 190), (2.4, 560, 215)) if t < a else drift(t, a, SUS, (2.1, 520, 210), (1.6, 480, 200)); tag(h, 26, 'FIVE PARTS', 'NEVER SEEN BEFORE', AMBER) if T(2, 'never') < t < a else None
    elif t < CAT: a = A(3, 'but'); im = room(t, 1.2 if t < a else .8, clamp((t - a) / (CAT - a)) if t > a else None); cam = drift(t, SUS, a, (2.3, 112, 158), (2.5, 110, 156)) if t < a else drift(t, a, CAT, (1.5, 340, 230), (1.7, 370, 250))
    elif t < FLOOR: im = floor_(t, True); q = T('barr', 'upon') - .1; hot = PINK; cam = drift(t, CAT, q, (2.1, 110, 145), (2.4, 108, 140)) if t < q else drift(t, q, FLOOR, (1.1, 320, 185), (1.3, 300, 200)); tag(h, 26, 'EVIDENCE', None, MINT) if t < q else None
    elif t < HORSE: im = floor_(t); cam = drift(t, FLOOR, HORSE, (2., 320, 268), (2.4, 315, 285)); cam = (cam[0], cam[1], min(cam[2], 360 - 180 / cam[0]))
    elif t < REG:
        k = (t - HORSE) / max(.1, REG - HORSE); wx = mix(150, 1250, k); im = lit(hush(wx), (.9, .92, 1.)); x = 320; y = 262 - 16 * abs(math.sin(t * 9)); d = ImageDraw.Draw(im); d.ellipse((x - 40, 296, x + 40, 308), fill='#1a1014')
        d.line((x - 44, y + 44, x + 40, y + 12), fill='#8a5a2a', width=5); d.line((x - 44, y + 43, x + 40, y + 11), fill='#c98a4a', width=1); d.polygon([(x + 34, y + 20), (x + 38, y - 8), (x + 50, y - 14), (x + 64, y + 4), (x + 60, y + 12), (x + 46, y + 8)], fill='#a8743a', outline='#2a160c'); d.rectangle((x + 50, y - 6, x + 52, y - 4), fill='#1a1016')
        d.line((x - 6, y + 28, x - 16 + 12 * math.sin(t * 18), y + 46), fill='#efe6d6', width=5); d.line((x + 4, y + 28, x + 12 - 12 * math.sin(t * 18), y + 46), fill='#efe6d6', width=5); d.polygon([(x - 18, y + 34), (x - 10, y - 8), (x + 12, y - 8), (x + 16, y + 34)], fill='#8a1f24', outline='#2a0c10'); d.line((x + 8, y + 4, x + 34, y + 10), fill='#8a1f24', width=6); head_(im, x, y); cam = (1.7, 320, 240); tag(h, 26, 'ALSO EVIDENCE', None, MINT)
    elif t < SALZ:
        a = [T(5, 'asked', 0) - .2, T(5, 'asked', 1) - .2, T(5, 'birth') - 1.2]; im = lit(B('register'), (.9, .92, 1.), (543, 150, 80, '#ffb55e', .45 + flick(t)), (160, 200, 50, '#ffb55e', .3 + flick(t, 3))); motes(im, t, 40, '#cfe0ff', 60, 300); cam = drift(t, REG, a[2], (1.05, 320, 180), (1.25, 340, 180)) if t < a[2] else drift(t, a[2], SALZ, (1.7, 470, 225), (2.5, 470, 235))
        rows = [('GERMAN MUSICIANS', a[0]), ('A COUNT', a[1]), ('BIRTH REGISTER', a[2] + 1.1)]; plate(h, 34, 40, 284, 134, AMBER); d = ImageDraw.Draw(h)
        for i, (s, b) in enumerate(rows): y = 62 + 25 * i; d.rectangle((48, y - 6, 60, y + 6), outline='#6f82bb'); t > b and d.line((50, y, 53, y + 3, 59, y - 6), fill=MINT, width=2); text(h, 70, y, s, 'm', MINT if t > b else '#7485b8', 'lm', 0)
    elif t < ROYAL:
        im = B('locked'); g = B('locked'); dy = round(1.5 * math.sin(t * 7)); b = (366, 206, 424, 262); im.paste(g.crop(b), (366, 206 + (dy > 0)), oval(58, 56)); im = lit(im, (.95, .95, 1.), (320, 220, 100, '#ffb55e', .4 + flick(t))); d = ImageDraw.Draw(im)
        for k in range(8): r = random.Random(k); q = (t * .28 + r.random()) % 1; x = 330 + 230 * r.random() + 16 * math.sin(t * 2 + k); y = mix(-20, 330, q); d.polygon([(x, y), (x + 16, y + 3), (x + 13, y + 18), (x - 2, y + 14)], fill='#e6dcc4', outline='#6b5a40')
        cam = drift(t, SALZ, LOCKED, (2.2, 205, 170), (1.7, 230, 180)) if t < LOCKED else drift(t, LOCKED, ROYAL, (1.1, 320, 180), (1.6, 390, 215)); o = T(6, 'oratorio') - .3; tag(h, 26, 'ONE WEEK LATER', None, MINT) if t > T(6, 'came') - .2 else tag(h, 26, 'SALZBURG', 'SO BARRINGTON WAS TOLD', AMBER)
    elif t < SUM:
        im = sheet(120, 20, 520, 400); d = ImageDraw.Draw(im); text(im, 320, 48, 'PHILOSOPHICAL TRANSACTIONS', 'm', '#3a2a1c', outline=0); text(im, 320, 70, 'THE ROYAL SOCIETY, 1770', 's', '#6a5238', outline=0); d.line((140, 84, 500, 84), fill='#8a7450'); [d.line((146, 100 + 11 * k, 494 - 40 * (k % 4 == 3), 100 + 11 * k), fill='#c2b086', width=2) for k in range(20)]; cam = drift(t, ROYAL, SUM, (1., 320, 180), (1.15, 320, 170)); stamp(h, 320, 150, 'IS A CHILD', MINT, t, T(7, 'been', 0) - .1, -5, 'big'); tag(h, 230, '8 YEARS, 5 MONTHS', 'HIS AGE IN JUNE 1765', AMBER) if t > T(7, 'eight') - .1 else None
    elif t < WRONG:
        im = sheet(130, 26, 510, 400); a = T(8, 'date') - .3; b = T(8, 'nine') - .1; text(im, 170, 78, 'VISIT', 's', '#6a5238', 'lm', 0); text(im, 470, 78, 'JUNE 1765', 'l', '#3a2a1c', 'rm', 0); t > a and (text(im, 170, 126, 'BORN', 's', '#6a5238', 'lm', 0), text(im, 470, 126, 'JANUARY 1756', 'l', '#3a2a1c', 'rm', 0)); d = ImageDraw.Draw(im); d.line((160, 154, 480, 154), fill='#3a2a1c', width=3); cam = (1.05 + .06 * (t - SUM) / 4, 320, 160)
        if t > b: text(im, 470, 196, '9 YEARS, 5 MONTHS', 'big', '#b02a2a', 'rm', 0)
        elif t > SUM + .3: text(im, 470, 196, '8 YEARS, 5 MONTHS', 'big', '#3a2a1c', 'rm', 0)
    else:
        im = theatre(t); a = A(9, 'they'); cat(im, 'sit', 320, 268, .95, t); cam = drift(t, WRONG, S.duration, (1.3, 320, 200), (2., 320, 225)); tag(h, 26, 'KNEW ALREADY', None, MINT) if t > a else None
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
def hush(wx):
    """The drawing room as an endless corridor, for galloping: its empty middle, mirrored and repeated, seen at wx."""
    m = B('georgian').crop((196, 0, 420, 360)); two = Image.new('RGB', (448, 360)); two.paste(m, (0, 0)); two.paste(m.transpose(Image.FLIP_LEFT_RIGHT), (224, 0)); im = Image.new('RGB', (W, H)); o = -(int(wx) % 448)
    for k in range(3): im.paste(two, (o + 448 * k, 0))
    return im
def head_(im, x, y):
    g = B('catscene'); c = g.crop((312, 256, 366, 312)); c = c.transpose(Image.FLIP_LEFT_RIGHT); im.paste(c, (round(x - 28), round(y - 58)), oval(54, 56))
