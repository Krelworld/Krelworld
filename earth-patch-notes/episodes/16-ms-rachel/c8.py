from common import *
S = Script(EP / 'c8', TAKE, gaps=[.5, .5, .55, .45, .55, .5, .55], lead=.35, tail=1.0, maxgap=.2, cast={4: [('doll', .45)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
JAN, NOTNEW, JOINED, FREE, HALF, SEVENTH, BATCH, ANN, TW1, DOLL, SOLD, GUIDE, DOLLSAY, TW2, RECK, TW3, WRITING, PIECE, WIN, PLOTS, KIDS, GLAM, GOING = A(0, 'in'), A(0, 'they'), A(0, 'they', 1), A(0, 'which'), A(1), A(1, 'that', 1), A(1, 'a'), A(2), A(3), A(3, 'and'), A(3, 'it', 1), A(3, 'and', 1), T('doll') - .12, A(4), A(4, 'it'), A(5), A(5, 'one'), A(5, 'and'), A(6), A(6, 'it', 1), A(7), A(7, 'and'), A(7, 'which')
CUTS = [0, JAN, NOTNEW, JOINED, FREE, HALF, SEVENTH, BATCH, ANN, TW1, DOLL, SOLD, GUIDE, DOLLSAY, TW2, RECK, TW3, WRITING, PIECE, WIN, PLOTS, KIDS, GLAM, GOING]
TILE = ['#ff7ac8', '#ffc857', '#61f8c2', '#7fb4ff', '#ff7153', '#c9a0ff', '#8dff4a', '#ffe93b']
def menu(t, n):
    """The television, with n episodes on it. No logo: just tiles."""
    im = lounge(t, 1.1, '#ff9a8a'); d = screen(im, '#190b10'); per = 4 if n <= 4 else 4
    for i in range(n): x = TV[0] + 9 + (i % 4) * 29; y = TV[1] + (14 if n <= 4 else 6) + (i // 4) * 38; d.rectangle((x, y, x + 24, y + (40 if n <= 4 else 32)), fill=TILE[i % 8], outline='#05060f'); d.polygon([(x + 8, y + 12), (x + 8, y + 24), (x + 18, y + 18)], fill='#ffffff')
    return im
def strip(t, k):
    im = void(t, '#ff8a8a'); d = ImageDraw.Draw(im)
    for i in range(12): g = i // 3; x0 = 60 + i * 44; x1 = 96 + g * 132 + (i % 3) * 30; x = mix(x0, x1, k); y = 170 + (1 - k) * 18 * math.sin(i * 2.1 + t * 2); d.rectangle((x, y, x + 28, y + 40), fill=TILE[g], outline='#05060f'); d.rectangle((x + 4, y + 6, x + 24, y + 34), fill='#190b10'); d.polygon([(x + 10, y + 13), (x + 10, y + 27), (x + 20, y + 20)], fill='#ffffff')
    return im
def league(h, t, a):
    plate(h, 150, 58, 490, 296, PINK); text(h, 320, 74, 'MOST-WATCHED SERIES, FIRST HALF OF 2025', 's', CREAM, 'mm', 0); d = ImageDraw.Draw(h)
    for i in range(7):
        if t < a + .12 * i: continue
        y = 92 + i * 27; me = i == 6; text(h, 172, y + 10, str(i + 1), 'm', PINK if me else CREAM, 'mm', 1); d.rectangle((192, y, 192 + (270 - 14 * i), y + 20), fill=PINK if me else '#3a4a7c', outline='#05060f'); text(h, 200, y + 10, 'MS RACHEL' if me else 'ANOTHER SERIES', 's', INK if me else '#9aa6d0', 'lm', 0)
def page(t, typed):
    im = sheet(150, 14, 490, 420); d = ImageDraw.Draw(im); text(im, 320, 50, 'A SCRIPT', 'm', '#7a6a4c', 'mm', 0); n = int(clamp((t - typed) / 1.5) * 29); s = 'POTTY TRAINING WITH MS RACHEL'[:n]
    if t > typed: text(im, 320, 100, s[:14].strip(), 'l', '#3a2a1c', 'mm', 0); n > 14 and text(im, 320, 130, s[14:].strip(), 'l', '#3a2a1c', 'mm', 0)
    [d.line((190, 170 + 14 * i, 450 - 50 * (i % 3 == 2), 170 + 14 * i), fill='#c2b086', width=2) for i in range(7)]; return im
def scene(t):
    h = hud(); hot = AMBER
    if t < JAN: im = lounge(t); cam = drift(t, 0, JAN, (1.0, 320, 180), (1.15, 350, 170)); fact(h, t, 20, T(0) - .1, 'NETFLIX')
    elif t < JOINED: a = T(0, 'four') - .2; im = menu(t, int(clamp((t - a) / .5) * 4 + .99) if t > a else 0); cam = drift(t, JAN, JOINED, (1.4, 400, 150), (1.9, 455, 100)); fact(h, t, 20, 0, 'NETFLIX'); tag(h, 236, 'FOUR EPISODES', 'JANUARY 2025', AMBER) if t > a else None; stamp(h, 320, 120, 'NOT NEW', CORAL, t, T(0, 'new') - .1, -4, 'xl')
    elif t < HALF: im = strip(t, ease(t, T(0, 'joined') - .2, T(0, 'joined') + .5)); cam = drift(t, JOINED, HALF, (1.0, 320, 185), (1.08, 320, 188)); fact(h, t, 20, 0, 'NETFLIX'); tag(h, 60, 'YOUTUBE VIDEOS, JOINED UP', None, AMBER) if t < FREE else tag(h, 60, 'PRICE ELSEWHERE: NOTHING', None, MINT)
    elif t < SEVENTH: im = frost(lounge(t), .45); cam = drift(t, HALF, SEVENTH, (1.2, 380, 170), (1.3, 400, 160)); fact(h, t, 20, 0, 'NETFLIX'); k = ease(t, T(1, 'more') - .2, T(1, 'million')); big(h, 120, f'{53 * k:.0f}', PINK, 'huge'); big(h, 186, 'MILLION VIEWS', CREAM, 'big'); note(h, 216, 'JANUARY TO JUNE 2025')
    elif t < BATCH: im = frost(lounge(t), .35); cam = (1.3, 400, 160); fact(h, t, 20, 0, 'NETFLIX'); league(h, t, SEVENTH + .1); t > T(1, 'four') - .15 and note(h, 268, 'FOUR EPISODES', PINK, 400)
    elif t < ANN: im = menu(t, 8); cam = drift(t, BATCH, ANN, (1.9, 455, 100), (2.1, 458, 96)); fact(h, t, 20, 0, 'NETFLIX'); tag(h, 236, 'A SECOND BATCH', 'SEPTEMBER 2025', AMBER)
    elif t < TW1: im = rail(t); cam = drift(t, ANN, TW1, (2.2, 150, 72), (2.2, 330, 76)); fact(h, t, 20, 0, 'NETFLIX'); said(h, "NETFLIX'S WORDS"); hot = MINT if t > HANDY_ else AMBER
    elif t < DOLL: im = shelf(t, 0); cam = drift(t, TW1, DOLL, (1.0, 320, 180), (1.1, 300, 185)); fact(h, t, 21, T(3) - .1, 'THE DOLL'); tag(h, 60, 'A RANGE OF TOYS', '2024', AMBER) if t > T(3, 'in') - .1 else None
    elif t < SOLD: k = ease(t, T(3, 'doll') - .2, T(3, 'doll')); im = shelf(t, 1 if k > .5 else 0); cam = drift(t, DOLL, SOLD, (1.3, 230, 190), (1.7, 170, 185)); fact(h, t, 21, 0, 'THE DOLL'); tag(h, 60, 'A DOLL', 'IT SINGS' if t > T(3, 'sings') - .2 else None, AMBER, 400); note(h, 280, 'OUR DOLL, NOT THE REAL ONE', CREAM, 400)
    elif t < GUIDE: a = T(3, 'fakes') - .15; im = shelf(t, 1 + min(3, int(max(0, t - a) / .22 + 1)) if t > a else 1); cam = drift(t, SOLD, GUIDE, (1.2, 280, 185), (1.0, 320, 180)); fact(h, t, 21, 0, 'THE DOLL'); tag(h, 60, 'FAKES', None, CORAL, 400) if t > a else None
    elif t < DOLLSAY:
        im = sheet(130, 14, 510, 420); L = ['1. COUNT THE EYES', '2. HAIR: NOT GREEN', '3. ARMS: SAME LENGTH']; text(im, 160, 50, 'HOW TO TELL', 'xl', '#3a2a1c', 'lm', 0); [t > GUIDE + .9 + .7 * i and text(im, 170, 100 + 34 * i, s, 'l', '#7a1f1f', 'lm', 0) for i, s in enumerate(L)]; text(im, 320, 230, 'OUR VERSION. HERS IS SENSIBLE.', 's', '#7a6a4c', 'mm', 0)
        cam = drift(t, GUIDE, DOLLSAY, (1.0, 320, 180), (1.06, 320, 174)); band(h); fact(h, t, 21, 0)
    elif t < TW2: im = shelf(t, 4); on = t < T('doll', end=True); on and stand(im, DOLLS[3], 508, 251, 1.55, 1 + .05 * math.sin(t * 23), 1 - .05 * math.sin(t * 23), False, 7 * math.sin(t * 13), None); cam = drift(t, DOLLSAY, TW2, (1.5, 440, 190), (2.3, 505, 175)); fact(h, t, 21, 0, 'THE DOLL'); tag(h, 60, 'A FAKE', 'IMAGINED', CORAL, 200); hot = MINT
    elif t < RECK: im = lit(B('vault'), (.85, .87, .95), (320, 290, 150, '#ffd98a', .5)); pig(im, 'sit', 320, 318, 1.5, t); cam = drift(t, TW2, RECK, (1.0, 320, 180), (1.25, 320, 215)); fact(h, t, 22, T(4) - .1, 'THE MONEY'); tag(h, 26, 'FORBES', 'TOP CREATORS, 2026', AMBER, 430) if t > T(4, 'forbes') - .1 else None
    elif t < TW3: a = T(4, 'twenty-six') - .2; im = lit(B('vault'), (.7, .72, .85), (320, 290, 150, '#ffd98a', .55)); shower(im, t, a, 320, 120, 300, 22, 130); pig(im, 'joy', 320, 318, 1.5, t); cam = drift(t, RECK, TW3, (1.25, 320, 215), (1.35, 320, 220)); fact(h, t, 22, 0, 'THE MONEY'); k = ease(t, a, T(4, 'dollars')); big(h, 110, '$' + count(26e6 * k), AMBER, 'big'); note(h, 140, 'FORBES ESTIMATE')
    elif t < PIECE:
        im = void(t, '#ffd98a'); one = t > WRITING
        for i, x in enumerate((230, 410)): k = ease(t, T(5, 'two') - .2 + .2 * i, T(5, 'two') + .2 * i); k and item(im, CUP if one and i == 0 else CUPG, x, 280 - 14 * (1 - k), 2.2 * (.6 + .4 * k))
        cam = drift(t, TW3, PIECE, (1.0, 320, 185), (1.1, 320, 190)); fact(h, t, 23, T(5) - .1, 'THE EMMYS'); tag(h, 26, 'TWO NOMINATIONS', None, AMBER, 430) if T(5, 'two') - .2 < t < WRITING else tag(h, 26, 'ONE FOR WRITING', None, AMBER, 430) if one else None
    elif t < PLOTS: im = page(t, T(5, 'potty') - .15); cam = drift(t, PIECE, PLOTS, (1.0, 320, 180), (1.08, 320, 172)); band(h); fact(h, t, 23, 0); stamp(h, 320, 220, "DIDN'T WIN", CORAL, t, T(6, 'win') - .1, -5, 'xl')
    elif t < KIDS:
        im = void(t, '#8fd0ff'); d = ImageDraw.Draw(im)
        for i in range(9): k = ease(t, PLOTS + .08 * i, PLOTS + .08 * i + .15); k and d.rectangle((150 + 3 * (i % 2), 232 - 18 * i - 6 * (1 - k), 300 + 3 * (i % 2), 248 - 18 * i - 6 * (1 - k)), fill=('#efe2c0', '#e3d2a8')[i % 2], outline='#05060f')
        d.rectangle((400, 244, 530, 248), fill='#efe2c0', outline='#05060f'); note(h, 262, 'SCRIPTS WITH PLOTS', CREAM, 226); note(h, 262, 'POTTY TRAINING', PINK, 465); cam = (1.0, 320, 180); fact(h, t, 23, 0, 'THE EMMYS')
    elif t < GOING:
        im = void(t, '#ffd98a'); item(im, CUP, 240, 280, 2.2); two = t > GLAM; two and item(im, CUP, 400, 280, 2.2); pig(im, 'joy', 110, 290, 1.6, t); cam = drift(t, KIDS, GOING, (1.0, 320, 185), (1.08, 320, 190)); fact(h, t, 23, 0, 'THE EMMYS')
        tag(h, 26, "KIDS' CHOICE AWARD", '2025', AMBER, 430) if not two else tag(h, 26, 'WOMAN OF THE YEAR', 'GLAMOUR, 2025', AMBER, 430) if t > T(7, 'women') - .3 else None
    else: im = rail(t); cam = drift(t, GOING, S.duration, (1.3, 340, 180), (1.8, 360, 170)); fact(h, t, 23, 0, 'THE EMMYS'); tag(h, 60, 'GOOD GOING, FOR DUNGAREES', None, MINT, 430) if t > T(7, 'for') - .2 else None
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
HANDY_ = A(2, 'be')
