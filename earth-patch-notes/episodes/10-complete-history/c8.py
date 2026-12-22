from common import *
import c1, c5
S = Script(EP / 'c8', TAKE, gaps=[.8, .55, .6, .5, .8, .6, .7, .6], lead=.5, tail=14.2, maxgap=.2, cast={9: [('sulk', .5)]}); T = S.at; V = Talk(S); CAPS = S.captions(46)
A = lambda i: T(i) - .16
LAB, WORSE, WHICH, STOPS, NOB, HEADL, PLIN, POST, WRI, KING, PLA, SULK, END = A(1), T(1, 'more') - .3, A(2), T(2, 'results') - .5, A(3), A(4), A(5), A(6), A(7), A(8), T(8, 'only') - .4, T('sulk') - .5, T('sulk') + 1.9
CUTS = [0, LAB, WORSE, WHICH, STOPS, NOB, HEADL, PLIN, POST, WRI, KING, PLA, SULK, END]
R0 = np.random.default_rng(5); _x = R0.normal(size=170); _x = (_x - _x.mean()) / _x.std(); _n = R0.normal(size=170); _n -= _n.mean(); _n -= _x * (_x * _n).mean(); _n /= _n.std(); DOTS = list(zip(_x, -.38 * _x + math.sqrt(1 - .38 ** 2) * _n))   # an illustrative cloud with exactly the reported strength
def lab(t):
    im = B('lab'); L = Light((.97, .98, 1.)); L.pool(310, 150, 120, '#ffb55e', .3); [L.pool(x, y, 60, '#aef0ff', .25 + .03 * math.sin(t * 6 + x)) for x, y in ((122, 190), (216, 182), (546, 188))]; im = L.apply(im); return im
def future(t, thing=None):
    im = B('future'); thing is not None and stand(im, thing, 320, 281, 1., shadow=None); L = Light((.95, .97, 1.)); L.pool(320, 260, 90, '#fff0c8', .4 + .03 * math.sin(t * 2)); im = L.apply(im); motes(im, t, 40, '#fff6d8', 20, 300, 6, 9); return im
def scene(t):
    h = hud(); show = True; hot = AMBER
    if t < LAB: im = lab(t); brain(im, 'gasp', 348, 262, .95, t, shadow=None); cam = drift(t, 0, LAB, (2.3, 345, 215), (2.6, 348, 215)); tag(h, 26, 'IS IT ROTTING?', None, CORAL) if t > T(0, 'brain') - .1 else None
    elif t < WORSE:
        im = lab(t); brain(im, 'look', 348, 262, .95, t, shadow=None); cam = drift(t, LAB, WORSE, (1.0, 320, 180), (1.3, 350, 190)); a, b = T(1, 'seventy-one') - .1, T(1, 'nearly') - .1
        tag(h, 26, f'{round(71 * ease(t, a, a + .8))} STUDIES', '2025', AMBER) if a < t < b else tag(h, 26, f'{count(98299 * ease(t, b, b + 1.1))} PEOPLE', None, AMBER) if t > b else None
    elif t < WHICH:
        im = frost(lab(t), .3); d = ImageDraw.Draw(im); x0, y0, x1, y1 = 170, 62, 470, 262; d.rectangle((x0, y0, x1, y1), fill='#0d1230'); d.line((x0, y0, x0, y1, x1, y1), fill='#8d9bcb', width=2); k = clamp((t - WORSE - .2) / 2.4)
        for i, (x, y) in enumerate(DOTS): i / 170 < k and abs(y) < 2.8 and abs(x) < 2.9 and d.rectangle((320 + x * 50 - 1, 162 - y * 34 - 1, 320 + x * 50 + 2, 162 - y * 34 + 2), fill=SKY)
        q = ease(t, T(1, 'worse') - .2, T(1, 'worse') + .8); q and d.line((190, 162 - 34 * .38 * 2.6, mix(190, 450, q), 162 - 34 * .38 * 2.6 + 34 * .38 * 5.2 * q), fill=CORAL, width=4); text(im, 320, 278, 'MORE SHORT VIDEOS >', 's', CREAM, outline=1); text(im, 160, 80, 'BETTER', 's', MINT, 'rm', 1); text(im, 160, 246, 'WORSE', 's', CORAL, 'rm', 1); cam = drift(t, WORSE, WHICH, (1.0, 320, 180), (1.14, 320, 176)); note(h, 26, 'ATTENTION SCORES. ILLUSTRATION, NOT THE REAL POINTS')
    elif t < STOPS:
        im = frost(lab(t), .4); k = T(2, 'or') - .15; cam = drift(t, WHICH, STOPS, (1.0, 320, 180), (1.12, 320, 185)); d = ImageDraw.Draw(im); stand(im, MOBILE, 190, 232, 1.7); brain(im, 'phone' if t < k else 'look', 450, 236, 1.25, t); y = 170; on = T(2, 'videos') - .3
        if t > on:
            f = 1 if t < k else -1; w = 5 * math.sin(t * 7); a, b = (262, 378) if f > 0 else (378, 262); d.line((a + w, y, b - 18 * f + w, y), fill=CORAL if f > 0 else SKY, width=9); d.polygon([(b + w, y), (b - 22 * f + w, y - 17), (b - 22 * f + w, y + 17)], fill=CORAL if f > 0 else SKY)
        tag(h, 26, 'VIDEOS WEAR OUT ATTENTION?', 'MAYBE', CORAL) if on < t < k else tag(h, 26, 'POOR ATTENTION FINDS VIDEOS?', 'OR MAYBE', SKY) if t > k else tag(h, 26, 'WHICH CAME FIRST?', None, AMBER)
    elif t < NOB: im = lab(t); brain(im, 'hypno', 348, 268, .95, t, shadow=None); L = Light((.8, .85, 1.)); L.pool(348, 240, 80, '#8ad8ff', .5 + .15 * math.sin(t * 9)); im = L.apply(im); cam = drift(t, STOPS, NOB, (1.7, 348, 210), (2.3, 348, 220)); tag(h, 26, 'FINDING IT HARD TO STOP', 'MOSTLY ABOUT PEOPLE', AMBER) if t > T(2, 'mostly') - .1 else None
    elif t < HEADL:
        im = frost(lab(t), .35); cam = drift(t, NOB, HEADL, (1.0, 320, 180), (1.25, 330, 190)); d = ImageDraw.Draw(h)
        for i, (s, a) in enumerate((('BRAINS ROT', T(3, 'rot')), ('NOTHING TO WORRY ABOUT', T(3, 'nothing')))):
            y = 90 + 84 * i; on = t > a - .1; card(h, 70, y, 570, y + 58, None, CORAL if on else '#3a4a7c'); text(h, 90, y + 29, s, 'l', CREAM if on else '#46548c', 'lm', 0); on and stamp(h, 512, y + 29, 'NOT SHOWN', CORAL, t, a + .35, -5, 'm')
    elif t < PLIN:
        im = Image.new('RGB', (W, H), '#1a1626'); d = ImageDraw.Draw(im); d.rectangle((150, 24, 490, 400), fill='#efe6cf'); d.rectangle((150, 24, 490, 26), fill='#ffffff'); text(im, 320, 48, 'THE DAILY ROT', 'l', '#2a1c16', outline=0); d.line((166, 64, 474, 64), fill='#2a1c16', width=2); a = T(4, 'terrible') - .15
        text(im, 320, 98, "IT'S HARD", 'huge', '#2a1c16', outline=0); text(im, 320, 150, 'TO SAY', 'huge', '#2a1c16', outline=0); d.rectangle((166, 178, 312, 290), fill='#c9bd9c'); im.paste(SHRUG.resize((110, round(SHRUG.height * 110 / SHRUG.width)), 0), (184, 186), SHRUG.resize((110, round(SHRUG.height * 110 / SHRUG.width)), 0)); [d.line((326, 182 + 9 * k, 470 - 30 * (k % 5 == 4), 182 + 9 * k), fill='#a89c80', width=2) for k in range(20)]; cam = drift(t, HEADL, PLIN, (1.0, 320, 170), (1.25, 320, 150))
    elif t < POST: im = future(t); cam = drift(t, PLIN, POST, (1.0, 320, 180), (1.5, 320, 225))
    elif t < WRI:
        im = future(t); a = T(6, 'stop') - .2; cam = drift(t, POST, WRI, (1.35, 320, 215), (1.9, 320, 235)); d = ImageDraw.Draw(im); tag(h, 26, 'POST-LITERATE', 'OXFORD SHORTLIST, DECEMBER 2026', AMBER) if t > T(6, 'post-literate') - .1 and t < a else tag(h, 26, 'READING', 'WORRIES', CORAL) if a < t < T(6, 'writing') - .2 else tag(h, 26, 'AND WRITING', 'WORRIES', CORAL) if t > a else None
        for k in range(26): r = random.Random(k * 5); q = (t * .13 + r.random()) % 1; text(im, 320 + 46 * math.sin(k * 2.4 + t * .4) * (1 - .3 * q), 274 - 250 * q, random.Random(k).choice('ABCDEFGHIJKLMNOPRSTUVWY'), 's', '#fff0c8' if q < .8 else '#8a8a9a', outline=0)
    elif t < KING:
        im = future(t, SCROLL); twinkle(im, t, 285, 225, 355, 280, 7); cam = drift(t, WRI, KING, (1.9, 320, 235), (2.6, 320, 245)); tag(h, 26, 'WRITING', 'EXHIBIT ONE', AMBER) if t > T(7, 'exhibit') - .1 else None
    elif t < PLA: im = c1.egypt(t, letters=.7); cam = drift(t, KING, PLA, (1.7, 200, 165), (2.1, 170, 155))
    elif t < SULK: im = c1.plato(t); cam = drift(t, PLA, SULK, (1.5, 240, 190), (2.5, 170, 215)); tag(h, 26, 'SOMEBODY', None, MINT) if t > T(8, 'somebody') - .1 else None
    elif t < END: im = c1.egypt(t, letters=0); cam = drift(t, SULK, END, (3., 152, 142), (3.1, 152, 142)); hot = CORAL
    else:                                                                             # closing time: room for YouTube's end-screen boxes
        u = t - END; off = [k for i, k in enumerate(('l3', 'r3', 'l2', 'r2')) if u > 3 + 1.5 * i]; things = dict(l=NOVEL, r=GRID, l2=PINBALL, r2=LOO, l3=SCROLL, r3=TV); im = hall(t, things, .9 - .3 * ease(u, 2, 9), off); x = mix(-40, 320, ease(u, .4, 3.2)); brain(im, 'walk' if u < 3.1 else 'sleepy', x, 318, 1.3, t); L = Light((.95, .95, 1.)); L.pool(x + 25, 280, 90, '#ffb55e', .5 + .05 * math.sin(t * 13)); im = L.apply(im); cam = drift(u, 0, 13, (1.0, 320, 180), (1.06, 320, 185)); show = False
        k = ease(u, 1., 1.6)
        if k > .5:
            d = ImageDraw.Draw(h)
            for x0 in (40, 372): d.rectangle((x0 - 4, 66, x0 + 232, 201), fill='#0a0c20', outline='#c9963e', width=3); d.rectangle((x0 + 2, 72, x0 + 226, 195), outline='#5a3a14')
            text(h, 154, 54, 'NEXT EXHIBIT', 's', AMBER); text(h, 486, 54, 'ANOTHER ONE', 's', AMBER); text(h, 320, 24, 'THE MUSEUM IS NOW CLOSING', 'm', CREAM); text(h, 320, 340, 'PICTURES AND VOICES MADE WITH AI.  SOURCES IN THE DESCRIPTION.', 's', '#b8c4ea')
    if show: caption(h, CAPS, t, CAPY, hot)
    return im, cam, h
