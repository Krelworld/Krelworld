from common import *
S = Script(EP / 'c1', TAKE, gaps=[.35, .55, .5, .5, .5], lead=.35, tail=.9, maxgap=.2, cast={2: [('author', .3)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
LIST, REAL, SAY, FREE, TABLE, WORD, BKTS, NEWP, DATE = A(0, 'it'), A(1), T('author') - .1, A(2), A(2, 'and'), A(3), A(4), A(5), A(5, 'but')
CUTS = [0, LIST, REAL, SAY, FREE, TABLE, WORD, BKTS, NEWP, DATE]
def table(t): im = lit(B('breakfast'), (.95, .95, 1.), (120, 90, 130, '#ffdf9a', .35)); motes(im, t, 26, '#ffe9b8', 60, 240); smoke(im, t, 182, 226, 44, 5, (220, 214, 205), .22); return im
def shelf(t, gone):
    im = Image.new('RGB', (W, H), '#1a1420'); d = ImageDraw.Draw(im)
    for y in range(0, H, 24): d.line((0, y, W, y), fill='#211a2a')
    d.rectangle((40, 236, 600, 252), fill='#7a4a26', outline='#2a160c'); d.rectangle((40, 252, 600, 258), fill='#4a2a16')
    cols = ['#b5443a', '#3a78b5', '#c9963e', '#4a8a4f', '#7a4aa0']; order = [3, 9, 0, 12, 6, 1, 14, 7, 10, 4]
    for k in range(15):
        g = random.Random(k); x = 58 + k * 35; h_ = 104 + int(40 * g.random()); lost = k in order[:int(gone)]
        if lost: [d.line((x, y, x, y + 4), fill='#6f82bb') or d.line((x + 28, y, x + 28, y + 4), fill='#6f82bb') for y in range(236 - h_, 234, 9)]; [d.line((xx, 236 - h_, xx + 4, 236 - h_), fill='#6f82bb') for xx in range(x, x + 28, 9)]; text(im, x + 14, 236 - h_ / 2, '?', 'l', '#6f82bb')
        else: d.rectangle((x, 236 - h_, x + 28, 235), fill=cols[k % 5], outline='#140c14'); d.rectangle((x + 3, 236 - h_ + 10, x + 25, 236 - h_ + 14), fill='#efe2c0'); d.rectangle((x + 3, 214, x + 25, 218), fill='#efe2c0')
    return im
def entry(t, a, b, c):
    """The dictionary page."""
    im = sheet(110, 18, 530, 400); text(im, 140, 56, 'SLOP', 'xl', '#3a2a1c', 'lm', 0); text(im, 268, 62, 'NOUN', 'm', '#8a6a42', 'lm', 0); d = ImageDraw.Draw(im); d.line((140, 86, 500, 86), fill='#8a7450', width=2)
    for q, y, w, s in ((a, 114, '1700s', 'SOFT MUD'), (b, 152, '1800s', 'WHAT YOU GIVE TO PIGS'), (c, 190, '2025', 'THIS')):
        if t > q: text(im, 140, y, w, 'm', '#b02a2a', 'lm', 0); text(im, 214, y, s, 'l' if len(s) < 14 else 'm', '#3a2a1c', 'lm', 0)
    lines(im, t, 140, 226, 500, 9); return im
def scene(t):
    h = hud(); hot = AMBER
    if t < LIST: im = table(t); cam = drift(t, 0, LIST, (1.05, 320, 180), (1.5, 335, 235)); tag(h, 26, 'SUMMER READING', 'CHICAGO, MAY 2025', AMBER)
    elif t < REAL: a, b = T(0, 'ten') - .1, T(0, "exist", end=True); im = shelf(t, 10 * clamp((t - a) / (b - a)) if t > a else 0); cam = drift(t, LIST, REAL, (1.0, 320, 180), (1.12, 320, 175)); big(h, 50, '15 BOOKS' if t < a else f'{15 - int(10 * clamp((t - a) / (b - a)))} BOOKS', AMBER if t < a else CORAL)
    elif t < SAY: im = shelf(t, 10); cam = drift(t, REAL, SAY, (1.5, 200, 180), (1.6, 380, 180)); tag(h, 26, 'THE AUTHORS', 'STILL REAL', MINT)
    elif t < FREE: im = sheet(100, 24, 540, 400); text(im, 320, 56, 'A STATEMENT', 'l', '#3a2a1c', outline=0); lines(im, t, 130, 88, 510, 20); cam = drift(t, SAY, FREE, (1.05, 320, 180), (1.35, 320, 165)); hot = PINK; stamp(h, 430, 120, 'NOT WRITTEN', CORAL, t, T('author', 'not') - .1, -6, 'l'); stamp(h, 220, 200, 'WILL NOT BE', CORAL, t, T('author', 'be') - .1, 5, 'l')
    elif t < TABLE: im = table(t); cam = drift(t, FREE, TABLE, (2.2, 420, 240), (1.9, 335, 270)); tag(h, 26, 'AN AI AGENT', 'WRITTEN WITH', AMBER) if t > T(2, 'agent') - .3 else None
    elif t < WORD: im = table(t); a = T(2, 'breakfast') - .2; flood(im, t, 46 * ease(t, TABLE + .4, a + 1.2)); cam = drift(t, TABLE, WORD, (1.6, 330, 230), (1.1, 320, 180))
    elif t < BKTS:
        a, b, c = T(3, 'soft') - .15, T(3, 'pigs') - .9, T(3, '2025') - .1; im = entry(t, a, b, c + .1); cam = drift(t, WORD, BKTS, (1.0, 320, 180), (1.25, 320, 150)); q = T(3, 'word', 1) - .1; stamp(h, 440, 232, 'WORD OF THE YEAR', MINT, t, q, -6, 'm'); stamp(h, 440, 266, 'TWICE', MINT, t, q + .5, -6, 'm')
    elif t < NEWP: im = lit(B('engine'), (.34, .36, .52), (320, 250, 120, '#ffe2a8', .8)); a = T(4, 'fuller') - .7; bucket(im, 'empty' if t < a + .7 else 'half', 320, 292, 1.7, t); gloop(im, t, a, 320, -10, 206, 7, 7); cam = (1.35 + .05 * (t - BKTS), 320, 215)
    elif t < DATE: im = table(t); flood(im, t, 60 + 60 * ease(t, NEWP, DATE)); cam = drift(t, NEWP, DATE, (1.2, 320, 190), (1.05, 320, 180)); tag(h, 26, 'A NEW PROBLEM', None, CORAL)
    else: im = lit(B('engine'), (.6, .62, .8), (320, 150, 150, '#ffcf8a', .6)); cam = drift(t, DATE, S.duration, (1.15, 320, 190), (1.6, 320, 150)); a = T(5, '1726') - .1; t > a and big(h, 60, '1726', AMBER, 'xl'); stamp(h, 470, 120, 'JOKE', MINT, t, T(5, 'joking') - .1, -8, 'big')
    if SAY <= t < FREE or WORD <= t < BKTS: band(h)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
