from common import *
import c3, c5
S = Script(EP / 'c8', TAKE, gaps=[.45, .5, .55, .5, .5], lead=.35, tail=1., maxgap=.2, cast={3: [('gang', .5)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
COMP, AMZ, LIM, FEED, POP, GANG, DEEZ, NOB, ONE, MOST, FAKE, BOTS, SO, ANO, NOBH = A(0, 'so'), A(1), A(1, 'the') , A(2), A(2, 'this'), T('gang') - .1, A(3), A(3, 'almost'), A(3, 'they'), A(4), A(4, 'in'), A(4, 'they'), A(5), A(5, 'another'), A(5, 'and')
CUTS = [0, COMP, AMZ, LIM, FEED, POP, GANG, DEEZ, NOB, ONE, MOST, FAKE, BOTS, SO, ANO, NOBH]
def bots(t, note=True, amb=(.95, .97, 1.)):
    im = B('bots'); src = im.copy(); d = ImageDraw.Draw(im)
    for k, x in enumerate((25, 60, 100, 143, 187, 232, 275, 360, 405, 455, 503, 548, 596)): dy = 2 if math.sin(t * 6.3) > 0 else 0; b = (x - 19, 262, x + 19, 316); im.paste(src.crop(b), (b[0], 262 + dy * (1 if k % 2 else -1)), oval(38, 54))
    r = random.Random(int(t * 6)); [d.point((r.choice((r.randint(4, 140), r.randint(500, 636))), r.randint(80, 230)), fill=r.choice(('#7dff9a', '#ffcf6a'))) for _ in range(40)]
    if note:
        for k in range(9): g = random.Random(k); q = (t * .3 + g.random()) % 1; x = 316 + (g.random() - .5) * 460 * q; y = 226 - 170 * q; c = '#7dffb0'; d.ellipse((x - 4, y - 3, x + 1, y + 1), fill=c); d.line((x + 1, y - 1, x + 1, y - 13), fill=c); d.line((x + 1, y - 13, x + 6, y - 10), fill=c, width=2)
    return lit(im, amb, (316, 330, 110, '#ffb55e', .35 + .05 * math.sin(t * 5)))
def bar(h, x0, y, w, k, label, val, c):
    d = ImageDraw.Draw(h); text(h, x0, y - 20, label, 'm', CREAM, 'lm'); d.rectangle((x0, y - 8, x0 + w, y + 12), fill='#1a2040', outline='#6f82bb'); k > 0 and d.rectangle((x0 + 1, y - 7, x0 + 1 + max(2, (w - 2) * k), y + 11), fill=c); val and text(h, x0 + w, y - 20, val, 'm', c, 'rm')
def scene(t):
    h = hud(); hot = AMBER
    if t < COMP: im = lit(B('books'), (.7, .72, .85), (332, 380, 110, '#c8ffb0', .5)); bucket(im, 'over', 332, 306, 1.7, t); flood(im, t, 34 * ease(t, 0, COMP)); cam = drift(t, 0, COMP, (1.7, 340, 230), (1.4, 340, 215))
    elif t < AMZ: im = lit(B('books'), (.7, .72, .85), (332, 380, 110, '#c8ffb0', .5)); bucket(im, 'over', 332, 306, 1.7, t); flood(im, t, 34 + 30 * ease(t, COMP, AMZ)); cam = drift(t, COMP, AMZ, (1.3, 340, 210), (1.0, 320, 180))
    elif t < LIM: im = c3.depot(t); cam = drift(t, AMZ, LIM, (1.7, 440, 180), (1.4, 420, 190)); tag(h, 26, 'A LIMIT', '2023', AMBER)
    elif t < FEED:
        a, b = T(1, 'three') - .15, T(1, 'day') - .15; im = lit(B('books'), (.6, .62, .75), (332, 270, 120, '#ffd98a', .6)); [stand(im, BOOK, 332 + (k - 1) * 64, 262, 1.1, shadow=None) for k in range(3) if t > a + .16 * k]; cam = drift(t, LIM, FEED, (1.4, 332, 205), (1.6, 332, 215)); t > a and big(h, 56, '3' if t < b else '3 A DAY', AMBER if t < b else CORAL, 'xl'); t > b + .4 and text(h, 320, 88, '1,095 A YEAR', 'm', CREAM)
    elif t < DEEZ: im = c5.feed(t * 1.6, c5.POSTS); cam = (1.05, 320, 180); hot = PINK if t > GANG else AMBER; tag(h, 26, 'ALL AI', '2025', AMBER, 530) if t < POP else None; q = ease(t, POP + .3, POP + .6) if t > POP else 0; q > .5 and (plate(h, 172, 118, 468, 200, AMBER, '#0a0c20', .97), text(h, 190, 136, 'TOP COMMENT', 's', '#b8c4ea', 'lm', 0), t > T('gang') and text(h, 190, 160, 'GANG', 'l', CREAM, 'lm', 0), t > T('gang', 'nobody') - .1 and text(h, 190, 184, 'NOBODY WANTS THIS', 'l', CREAM, 'lm', 0))
    elif t < NOB: im = bots(t, True, (.55, .57, .65)); cam = drift(t, DEEZ, NOB, (1.0, 320, 180), (1.1, 320, 190)); a = T(3, 'half') - .3; bar(h, 130, 80, 380, .5 * ease(t, a, a + .8) + .02 * ease(t, a + .8, a + 1.4), 'NEW SONGS MADE BY AI', 'OVER 50%' if t > a + .8 else None, GREEN); text(h, 320, 28, 'ONE SERVICE, JUNE 2026', 's', AMBER)
    elif t < MOST: im = bots(t, True, (.55, .57, .65)); cam = drift(t, NOB, MOST, (1.1, 320, 190), (1.0, 320, 180)); a = T(3, 'one', 0) - .3 if t > ONE else 1e9; bar(h, 130, 80, 380, .52, 'NEW SONGS MADE BY AI', 'OVER 50%', GREEN); bar(h, 130, 136, 380, .03 * ease(t, ONE + .6, ONE + 1.2), 'LISTENING THEY GET', '1 TO 3%' if t > ONE + 1.1 else None, CORAL); text(h, 320, 28, 'ONE SERVICE, JUNE 2026', 's', AMBER)
    elif t < BOTS: im = bots(t, True, (.55, .57, .65)); cam = drift(t, MOST, BOTS, (1.0, 320, 180), (1.15, 320, 190)); a = T(4, 'eighty-five') - .2; bar(h, 130, 90, 380, .85 * ease(t, a, a + .9), 'OF THAT, FAKE', 'UP TO 85%' if t > a + .7 else None, CORAL); t > FAKE and text(h, 320, 34, '2025', 'm', AMBER)
    elif t < SO: im = bots(t); cam = drift(t, BOTS, SO, (2.4, 190, 285), (2., 230, 270)); tag(h, 26, 'THE AUDIENCE', None, CORAL)
    elif t < ANO: im = bots(t); cam = drift(t, SO, ANO, (2.2, 316, 250), (2.5, 316, 245)); tag(h, 26, 'THE SINGER', None, MINT)
    elif t < NOBH: im = bots(t); cam = drift(t, ANO, NOBH, (2.6, 440, 285), (2.4, 470, 285)); tag(h, 26, 'THE FANS', None, MINT)
    else: im = bots(t); bucket(im, 'phones', 470, 344, 1.25, t); cam = drift(t, NOBH, S.duration, (1.5, 380, 240), (1.0, 320, 180))
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
