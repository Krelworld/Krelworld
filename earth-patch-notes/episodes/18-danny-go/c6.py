from common import *
S = Script(EP / 'c6', TAKE, gaps=[.5, .6, .5, .6, .5], lead=.35, tail=.9, maxgap=.2); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
WEB, QUOTE, SOFAR, FISH, SIXT, DAN, REASON, SOHED, THANK, SEVT, INSIDE, SHELF, KEPT, WORDS = A(0, 'and'), A(0, 'and', 1), A(1), A(1, 'and'), A(2), A(2, 'daniel'), A(2, 'his'), A(2, 'so'), A(3), A(4), A(4, 'inside'), A(4, 'and', 1), A(5), A(5, 'in')
CUTS = [0, WEB, QUOTE, SOFAR, FISH, SIXT, DAN, REASON, SOHED, THANK, SEVT, INSIDE, SHELF, KEPT, WORDS]
EXPECT = [('catchy', 'CATCHY SONGS'), ('kindness', 'KINDNESS'), ('silliness', 'SILLINESS')]
def expect(t, peril=False):
    im = sheet(130, 30, 510, 292); text(im, 320, 60, 'WHAT TO EXPECT', 'l', '#3a2a1c', 'mm', 0); [t > T(0, w) - .15 and text(im, 180, 104 + 38 * i, f'{i + 1}. {s}', 'l', '#3a2a1c', 'lm', 0) for i, (w, s) in enumerate(EXPECT)]
    if peril and t > T(0, 'mild') - .15: ImageDraw.Draw(im).rectangle((150, 206, 490, 262), outline='#b02a2a', width=3); text(im, 320, 234, '4. MILD IMAGINARY PERIL', 'l', '#b02a2a', 'mm', 0)
    return im
def goldfish(im, x, y, t, z=1.):
    d = ImageDraw.Draw(im); w = 4 * math.sin(t * 5); d.polygon([(x - 50 * z, y), (x - 86 * z, y - 30 * z + w), (x - 78 * z, y), (x - 86 * z, y + 30 * z - w)], fill='#ff8a1a', outline='#05060f'); d.ellipse((x - 58 * z, y - 34 * z, x + 58 * z, y + 34 * z), fill='#ffa02a', outline='#05060f', width=2); d.polygon([(x - 10 * z, y - 32 * z), (x + 14 * z, y - 54 * z), (x + 26 * z, y - 30 * z)], fill='#ff8a1a', outline='#05060f'); d.ellipse((x + 22 * z, y - 18 * z, x + 44 * z, y + 4 * z), fill='#ffffff', outline='#05060f'); d.ellipse((x + 31 * z, y - 11 * z, x + 40 * z, y - 2 * z), fill='#05060f'); d.arc((x + 26 * z, y + 2 * z, x + 52 * z, y + 22 * z), 20, 140, fill='#05060f', width=2)
def scene(t):
    h = hud(); hot = AMBER
    if t < WEB: im = lounge(t, 1.2); cam = drift(t, 0, WEB, (1.0, 320, 180), (1.2, 340, 190)); fact(h, t, 15, T(0) - .1, 'THE WARNING'); lab(h, 'AGES 3 TO 7', None, AMBER) if t > T(0, 'aged') - .15 else None
    elif t < QUOTE: im = expect(t); cam = drift(t, WEB, QUOTE, (1.0, 320, 180), (1.06, 320, 176)); band(h); fact(h, t, 15, 0, 'THE WARNING'); said(h, "THE SHOW'S WEBSITE, SHORTENED")
    elif t < SOFAR: im = expect(t, True); cam = drift(t, QUOTE, SOFAR, (1.06, 320, 176), (1.16, 320, 172)); band(h); fact(h, t, 15, 0, 'THE WARNING'); said(h, "THE SHOW'S WEBSITE")
    elif t < FISH: im = lit(B('peril'), (1., 1., 1.), (190, 130, 120, '#ff9a3a', .25 + flick(t))); cam = drift(t, SOFAR, FISH, (1.0, 320, 180), (2.2, 440, 262)); fact(h, t, 15, 0, 'THE WARNING'); said(h, 'AS TIME DESCRIBES IT'); lab(h, 'THE PERIL SO FAR', None, AMBER, 450, 50) if t < T(1, 'island') - .1 else lab(h, 'SINISTER FLAMINGOES', 'AN ISLAND GUARDED BY', CORAL, 450, 50)
    elif t < SIXT: im = lit(B('peril'), (1., 1., 1.)); goldfish(im, 560 - 40 * ease(t, FISH, FISH + .8), 90 + 5 * math.sin(t * 2), t, .8); pig(im, 'shock', 470, 300, 1.2, t); cam = drift(t, FISH, SIXT, (1.3, 460, 170), (1.5, 480, 160)); fact(h, t, 15, 0, 'THE WARNING'); said(h, 'AS TIME DESCRIBES IT'); lab(h, 'A GIANT GOLDFISH', 'A FIGHT WITH', CORAL, 300, 50) if t > T(1, 'giant') - .2 else None
    elif t < DAN: im = barnin(t); notes(im, t, 300, 200, 5, '#fff2b0', 80, 90); cam = drift(t, SIXT, DAN, (1.2, 300, 210), (1.6, 300, 230)); fact(h, t, 16, T(2) - .1, 'THE SPEC'); lab(h, 'BUILT TO A SPEC', 'THE SONGS', AMBER) if t > T(2, 'built') - .15 else None
    elif t < REASON:
        im = sheet(110, 60, 530, 270); text(im, 320, 96, 'THE GOAL', 'l', '#3a2a1c', 'mm', 0); t > T(2, 'songs', 1) - .1 and text(im, 320, 146, 'SONGS THAT ARE', 'l', '#3a2a1c', 'mm', 0); t > T(2, 'not') - .1 and text(im, 320, 184, 'NOT GOING TO BE,', 'l', '#3a2a1c', 'mm', 0); t > T(2, 'hopefully') - .1 and text(im, 320, 226, 'HOPEFULLY, ANNOYING', 'xl', '#b02a2a', 'mm', 0)
        cam = drift(t, DAN, REASON, (1.0, 320, 180), (1.12, 320, 172)); fact(h, t, 16, 0, 'THE SPEC'); said(h)
    elif t < SOHED: n = int((t - REASON) * 3.2); im = lounge(t, 1.2); notes(im, t, 460, 120, 8, '#fff2b0', 90, 130, .6); cam = drift(t, REASON, SOHED, (1.1, 330, 185), (1.4, 400, 150)); fact(h, t, 16, 0, 'THE SPEC'); lab(h, 'OVER', None, AMBER, 320, 236) if t < T(2, 'and') - .1 else lab(h, 'AND OVER', None, AMBER, 320, 236)
    elif t < THANK: im = kitchen(t); cam = drift(t, SOHED, THANK, (1.0, 320, 180), (1.25, 300, 200)); fact(h, t, 16, 0, 'THE SPEC'); said(h); lab(h, 'FUN FOR THE PARENTS', "HE'D AT LEAST TRY", GO, 450, 50) if t > T(2, 'fun') - .3 else None
    elif t < SEVT: im = kitchen(t, .3); pig(im, 'stand', 330, 330, 1.5, t); cam = drift(t, THANK, SEVT, (1.3, 320, 230), (1.5, 325, 245)); fact(h, t, 16, 0, 'THE SPEC'); lab(h, 'THANK YOU, DANIEL', 'FROM THE PARENTS', MINT)
    elif t < INSIDE: im = barn(t); cam = drift(t, SEVT, INSIDE, (1.0, 320, 180), (1.4, 320, 200)); fact(h, t, 17, T(4) - .1, 'THE BARN'); lab(h, 'A HORSE BARN', 'CONVERTED', AMBER) if T(4, 'converted') - .15 < t < T(4, 'in') - .1 else lab(h, 'THE WOODS', 'NORTH CAROLINA', AMBER) if t >= T(4, 'in') - .1 else None
    elif t < SHELF:
        a, b, c = T(4, 'drum') - .2, T(4, 'vibraphone') - .2, T(4, 'pair') - .3; im = barnin(t); fact(h, t, 17, 0, 'THE BARN')
        if t < a: cam = drift(t, INSIDE, a, (1.0, 320, 180), (1.3, 260, 215))
        elif t < b: cam = drift(t, a, b, (2.0, 150, 255), (2.2, 150, 250)); lab(h, 'A DRUM KIT', None, AMBER)
        elif t < c: cam = drift(t, b, c, (2.2, 170, 300), (2.4, 172, 300)); lab(h, 'A VIBRAPHONE', None, AMBER)
        else: cam = drift(t, c, SHELF, (2.2, 300, 300), (2.4, 300, 298)); lab(h, 'A PAIR OF TIMPANI', None, AMBER)
    elif t < KEPT: im = barnin(t); cam = drift(t, SHELF, KEPT, (2.2, 590, 215), (2.8, 600, 205)); fact(h, t, 17, 0, 'THE BARN'); lab(h, 'THE BOOKSHELF', None, AMBER, 300, 240) if t < T(4, 'dick') - .15 else lab(h, 'DICK VAN DYKE', 'LIFE STORY OF', AMBER, 300, 240) if t < T(4, 'raffi') - .15 else lab(h, 'RAFFI', 'LIFE STORY OF', AMBER, 300, 240) if t < T(4, 'mister') - .25 else lab(h, 'A MISTER ROGERS DOLL', 'IT TALKS', MINT, 300, 240)
    elif t < WORDS: im = barnin(t); cam = drift(t, KEPT, WORDS, (1.3, 320, 200), (1.0, 320, 180)); fact(h, t, 17, 0, 'THE BARN'); lab(h, 'KEPT SMALL', 'ON PURPOSE', AMBER)
    else: im = barn(t, .85); cam = drift(t, WORDS, S.duration, (1.4, 320, 200), (1.0, 320, 180)); fact(h, t, 17, 0, 'THE BARN'); said(h); lab(h, 'THREE FRIENDS', None, GO, 450, 50) if t < T(5, 'making') - .1 else lab(h, 'THREE FRIENDS', 'IN THE WOODS', GO, 450, 50)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
