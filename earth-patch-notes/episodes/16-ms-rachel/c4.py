from common import *
S = Script(EP / 'c4', TAKE, gaps=[.55, .4, .55, .45, .5], lead=.35, tail=.9, maxgap=.2, cast={2: [('sock', .5)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
BEFORE, THEN, OFFICE, UNDER, NINE, WRITES, PUPS, ORANGE, CANT, SOCK_, SAYS, LIST, WRITTEN, TEN, SEVERAL, XMAS, JAF, VILL, WANTS, CHILD = A(0, 'before'), A(0, 'then'), A(0, 'so'), A(0, 'some'), A(1), A(1, 'he', 1), A(1, "he's"), A(1, 'one'), A(1, 'we'), A(1, 'so'), T('sock') - .12, A(2), A(2, 'and'), A(3), A(3, 'several'), A(3, 'and'), A(3, "who's"), A(4), A(4, 'he'), A(5)
CUTS = [0, BEFORE, THEN, OFFICE, UNDER, NINE, WRITES, PUPS, ORANGE, CANT, SOCK_, SAYS, LIST, WRITTEN, TEN, SEVERAL, XMAS, JAF, VILL, WANTS, CHILD]
JOBS = ['COMPOSER', 'CO-WRITER', 'ARRANGER', 'PRODUCER', 'PIANIST', 'PUPPETEER', 'EDITOR']; JT = [T(2, w) - .1 for w in ('composer', 'co-writer', 'arranger', 'producer', 'pianist', 'puppeteer', 'editor')]
def pit(t, k=1.): return lit(B('orchpit'), (k, k, k), (320, 70, 160, '#ffcf6a', (.25 + flick(t)) * k))
def studio(t, k=1.): return lit(B('studio'), (k, k, k), (421, 80, 90, '#fff2d8', .35 * k), (528, 130, 110, '#8dff6a', .12 * k))
def stage(t, spot=1.): im = lit(B('stage'), (.78, .8, .9), (320, 255, 110, '#ffe2a8', .7 * spot + .03 * math.sin(t * 3))); motes(im, t, 30, '#ffe9b8', 80, 270, 5, 8); return im
def staff(im, x, y0, y1, t):
    """A walking stick with a cobra's head on it, in gold. Ours, and nobody's design but ours."""
    d = ImageDraw.Draw(im); d.line((x, y0 + 16, x, y1), fill='#05060f', width=7); d.line((x, y0 + 16, x, y1), fill='#e0a02a', width=3); d.polygon([(x - 11, y0 + 18), (x - 14, y0 + 4), (x - 6, y0 - 6), (x + 8, y0 - 6), (x + 14, y0 + 2), (x + 8, y0 + 6), (x + 4, y0 + 20)], fill='#ffd863', outline='#05060f'); d.rectangle((x + 4, y0 - 2, x + 6, y0), fill='#d8402a'); q = 4 + 2 * math.sin(t * 9); d.line((x + 14, y0 + 2, x + 14 + q, y0 + 3), fill='#d8402a')
def scene(t):
    h = hud(); hot = AMBER
    if t < BEFORE: im = pit(t); cam = drift(t, 0, BEFORE, (1.0, 320, 180), (1.15, 320, 190)); fact(h, t, 8, T(0) - .1, 'BROADWAY')
    elif t < THEN: im = pit(t); cam = drift(t, BEFORE, THEN, (1.7, 110, 250), (2.0, 90, 250)); fact(h, t, 8, 0, 'BROADWAY'); tag(h, 26, 'SISTER ACT', 'BEFORE THAT', AMBER, 420)
    elif t < OFFICE: im = pit(t); cam = drift(t, THEN, OFFICE, (1.6, 440, 270), (2.0, 450, 280)); fact(h, t, 8, 0, 'BROADWAY'); tag(h, 26, 'ALADDIN', 'ASSOCIATE MUSIC DIRECTOR', AMBER, 400) if t > T(0, 'associate') - .1 else None
    elif t < UNDER: im = pit(t); cam = drift(t, OFFICE, UNDER, (1.3, 380, 240), (1.1, 330, 200)); fact(h, t, 8, 0, 'BROADWAY'); tag(h, 26, 'HIS OFFICE', None, AMBER, 400)
    elif t < NINE: im = pit(t); cam = drift(t, UNDER, NINE, (1.4, 340, 150), (2.4, 368, 40)); fact(h, t, 8, 0, 'BROADWAY'); tag(h, 60, 'FLYING CARPET', None, AMBER, 420) if t > T(0, 'flying') - .1 else None
    elif t < WRITES: im = pit(t, .5); cam = drift(t, NINE, WRITES, (1.5, 440, 265), (1.7, 450, 275)); fact(h, t, 9, T(1) - .1, 'MISTER ARON'); stamp(h, 320, 100, 'GAVE IT UP', CORAL, t, T(1, 'gave') - .05, -4, 'xl')
    elif t < PUPS: im = studio(t); notes(im, t, 335, 140, 6, '#fff2b0', 80, 80); cam = drift(t, WRITES, PUPS, (1.6, 340, 160), (1.9, 335, 150)); fact(h, t, 9, 0, 'MISTER ARON'); tag(h, 26, 'WRITES THE MUSIC', None, AMBER, 440)
    elif t < ORANGE: im = studio(t); cam = drift(t, PUPS, ORANGE, (1.0, 320, 180), (1.2, 340, 190)); fact(h, t, 9, 0, 'MISTER ARON'); tag(h, 26, 'ALSO: THE PUPPETS', None, AMBER, 440)
    elif t < SOCK_: im = void(t, '#ff9a3c'); big(h, 170, '?', '#ff9a3c', 'huge'); cam = drift(t, ORANGE, SOCK_, (1.0, 320, 180), (1.1, 320, 180)); fact(h, t, 9, 0, 'MISTER ARON'); tag(h, 26, 'HERBIE', 'ORANGE' if t < CANT else 'NOT OURS. NOT SHOWN.', '#ff9a3c' if t < CANT else CORAL, 400)
    elif t < LIST: k = ease(t, SOCK_ + .5, SOCK_ + .8); im = void(t, '#8fd0ff'); sock(im, 320, 440 - 62 * k, 2.3, t, SAYS < t < T('sock', end=True)); cam = drift(t, SOCK_, LIST, (1.0, 320, 190), (1.2, 320, 200)); fact(h, t, 9, 0, 'MISTER ARON'); tag(h, 26, 'A SOCK', 'INSTEAD', MINT, 400) if t > T(1, 'sock') - .2 else None; hot = MINT if t > SAYS else AMBER
    elif t < WRITTEN:
        im = sheet(150, 14, 490, 420); d = ImageDraw.Draw(im); text(im, 180, 50, 'HIS JOBS', 'xl', '#3a2a1c', 'lm', 0); [t > a and text(im, 190, 88 + 28 * i, f'{i + 1}. {s}', 'l', '#7a1f1f', 'lm', 0) for i, (a, s) in enumerate(zip(JT, JOBS))]
        cam = drift(t, LIST, WRITTEN, (1.0, 320, 180), (1.07, 320, 172)); band(h); fact(h, t, 9, 0); said(h, 'HER LIST, SHORTENED')
    elif t < TEN: im = studio(t); pig(im, 'sit', 250, 320, 1.5, t); sock(im, 400, 362, 1.3, t, False, True); cam = drift(t, WRITTEN, TEN, (1.2, 330, 220), (1.4, 330, 230)); fact(h, t, 9, 0, 'MISTER ARON'); said(h); hot = MINT
    elif t < SEVERAL: im = stage(t); cam = drift(t, TEN, SEVERAL, (1.0, 320, 180), (1.15, 320, 195)); fact(h, t, 10, T(3) - .1, 'THE CAST')
    elif t < XMAS: im = stage(t); notes(im, t, 320, 230, 9, '#fff2b0', 110, 260); cam = drift(t, SEVERAL, XMAS, (1.15, 320, 195), (1.35, 320, 210)); fact(h, t, 10, 0, 'THE CAST'); tag(h, 26, 'BROADWAY PERFORMERS', None, AMBER, 420) if t > T(3, 'are') - .1 else None
    elif t < JAF: im = lit(B('santa'), (1., 1., 1.), (120, 130, 120, '#ffe2a8', .2 + flick(t))); cam = drift(t, XMAS, JAF, (1.0, 320, 180), (1.4, 380, 185)); fact(h, t, 10, 0, 'THE CAST'); tag(h, 26, 'SANTA CLAUS', 'THE CHRISTMAS VIDEOS', AMBER, 300) if t > T(3, 'santa') - .1 else None
    elif t < VILL: im = lit(B('santa'), (1., 1., 1.), (120, 130, 120, '#ffe2a8', .2 + flick(t))); cam = drift(t, JAF, VILL, (1.7, 420, 180), (2.2, 425, 165)); fact(h, t, 10, 0, 'THE CAST'); tag(h, 26, 'ALSO PLAYED: JAFAR', 'REPORTED', CORAL, 300) if t > T(3, 'jafar') - .15 else None
    elif t < CHILD:
        im = pit(t); cam = drift(t, VILL, CHILD, (1.9, 318, 66), (2.3, 320, 70)); fact(h, t, 10, 0, 'THE CAST')
        tag(h, 60, 'JAFAR', 'THE VILLAIN', CORAL, 470) if t < WANTS else tag(h, 60, 'WANTS TO BE SULTAN', None, CORAL, 480) if t < T(4, 'his') - .2 else tag(h, 60, 'WALKING STICK: SNAKE', None, CORAL, 480)
    else: im = lounge(t, 1.2, '#ff9a8a'); d = screen(im, '#b02a2a'); d.rectangle((TV[0], 118, TV[2], TV[3]), fill='#f1efe6'); [d.point((TV[0] + (37 * i + int(t * 9) * 5) % 126, TV[1] + (53 * i + int(t * 9) * 3) % 66), fill='#ffffff') for i in range(26)]; pig(im, 'sit', 196, 262, 1.7, t); cam = drift(t, CHILD, S.duration, (1.2, 330, 180), (1.5, 360, 170)); fact(h, t, 10, 0, 'THE CAST'); tag(h, 26, 'SUSPECTS NOTHING', None, MINT, 250) if t > T(5, 'suspects') - .15 else None
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
