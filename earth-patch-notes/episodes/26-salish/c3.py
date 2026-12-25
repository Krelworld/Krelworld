from common import *
S = Script(EP / 'c3', TAKE, gaps=[.6, .6, .6, .5], lead=.4, tail=1., maxgap=.26); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
EIGHT, TENM, MEANS, PLACE, SHY_ = A(0, 'she'), A(0, 'it'), A(0, 'that'), A(0, 'the', 1), A(0, 'her')
FIVE, TOLD, ALSO, HOME, THOUGHT = A(1), A(1, 'she', 1), A(1, 'she', 2), A(1, "she'd"), A(1, 'she', 3)
SIX, GUESTS, TATE, WHO, SEVEN, CHANP, THISY, DESC, WHY, SHES, NOW = A(2), A(2, 'the', 1), A(2, 'and'), A(2, 'who'), A(3), A(3, 'the', 2), A(3, 'this'), A(3, 'and'), A(4), A(4, "she's"), A(4, 'now')
CUTS = [0, EIGHT, TENM, MEANS, PLACE, SHY_, FIVE, TOLD, ALSO, HOME, THOUGHT, SIX, GUESTS, TATE, WHO, SEVEN, CHANP, THISY, DESC, WHY, SHES, NOW]
def bio(t):
    im = sheet(70, 70, 570, 250); text(im, 320, 96, 'CHANNEL DESCRIPTION', 'm', '#7a6a4c', 'mm', 0); ImageDraw.Draw(im).line((110, 112, 530, 112), fill='#b9a678')
    [text(im, 320, 150 + 40 * i, s, 'xl', '#1c1418', 'mm', 0) for i, (a, s) in enumerate(((T(3, 'my') - .1, 'MY DAUGHTER HAS'), (T(3, 'taken') - .1, 'TAKEN OVER MY CHANNEL!'))) if t > a]; return im
def scene(t):
    h = hud(); hot = AMBER
    if t < EIGHT: im = lounge(t, 1.2, '#ffe9a8'); cam = drift(t, 0, EIGHT, (1.0, 320, 180), (1.35, 410, 140)); fact(h, t, 4, T(0) - .1, 'THE LIBRARY'); lab(h, 'APRIL 2018', 'FIRST APPEARANCE', AMBER, 240, 240) if t > T(0, 'april') - .15 else None
    elif t < TENM: im = void(t, PINK); cam = drift(t, EIGHT, TENM, (1.0, 320, 180), (1.05, 320, 180)); fact(h, t, 4, 0, 'THE LIBRARY'); big(h, 130, '8', PINK, 'huge'); big(h, 196, 'YEARS OLD', CREAM, 'big')
    elif t < MEANS: im = library(t); cam = drift(t, TENM, MEANS, (1.0, 320, 180), (1.15, 320, 190)); fact(h, t, 4, 0, 'THE LIBRARY'); lab(h, 'PHOTO CHALLENGE', 'THE 10-MINUTE', AMBER)
    elif t < PLACE:
        im = frost(library(t), .55); cam = drift(t, MEANS, PLACE, (1.15, 320, 190), (1.22, 320, 192)); fact(h, t, 4, 0, 'THE LIBRARY'); q = clamp((t - MEANS) / (PLACE - MEANS)); s = round(600 * (1 - q)); big(h, 86, f'{s // 60}:{s % 60:02d}', GO, 'huge'); meter(h, 220, 126, 200, 1 - q, GO)
        lines(h, 166, [(T(0, 'ten') - .1, '10 MINUTES.'), (T(0, 'one') - .1, 'ONE PLACE.'), (T(0, 'as') - .1, 'AS MANY GOOD PHOTOGRAPHS AS POSSIBLE.')], t, CREAM, 'l', 32)
    elif t < SHY_: im = library(t); cam = drift(t, PLACE, SHY_, (1.3, 320, 200), (2.0, 300, 230)); fact(h, t, 4, 0, 'THE LIBRARY'); lab(h, 'THE TOWN LIBRARY', 'THE PLACE', AMBER)
    elif t < FIVE: im = library(t); pig(im, 'shy', 220, 300, 1.7, t); cam = drift(t, SHY_, FIVE, (1.3, 290, 210), (1.6, 250, 225)); fact(h, t, 4, 0, 'THE LIBRARY'); said(h, "HER FATHER'S WORDS"); stamp(h, 420, 130, 'SO, SO SHY', PINK, t, T(0, 'so') - .05, 4, 'xl')
    elif t < TOLD: im = void(t, PINK); pig(im, 'shy', 320, 290, 2.6, t); cam = drift(t, FIVE, TOLD, (1.0, 320, 185), (1.08, 320, 190)); fact(h, t, 5, T(1) - .1, 'SHY'); lab(h, 'SHE AGREES', None, PINK) if t > T(1, 'she') - .1 else None
    elif t < ALSO: im = void(t, PINK); cam = drift(t, TOLD, ALSO, (1.0, 320, 180), (1.05, 320, 180)); fact(h, t, 5, 0, 'SHY'); said(h, 'HER WORDS, TO TIME'); lines(h, 120, [(T(1, 'i') - .1, 'I WAS VERY SHY'), (T(1, 'growing') - .1, 'GROWING UP,'), (T(1, 'and') - .1, 'AND I STILL AM.')], t, CREAM, 'xl', 44)
    elif t < HOME: im = lounge(t, .7); cam = drift(t, ALSO, HOME, (1.0, 320, 180), (1.15, 340, 170)); fact(h, t, 5, 0, 'SHY'); lab(h, 'EVERY THURSDAY', 'AFTER SCHOOL', AMBER, 240, 240)
    elif t < THOUGHT: im = lounge(t, 1.3, '#ffe9a8'); cam = drift(t, HOME, THOUGHT, (1.3, 420, 150), (1.6, 445, 130)); fact(h, t, 5, 0, 'SHY'); lab(h, "HER DAD'S NEW VIDEO", 'IN HER ROOM', AMBER, 300, 240)
    elif t < SIX: im = void(t, '#ffd98a'); item(im, CAMERA, 320, 300, 3.2, 3 * math.sin(t * 1.6)); twinkle(im, t, 200, 90, 440, 280, 9, 3); cam = drift(t, THOUGHT, SIX, (1.0, 320, 185), (1.1, 320, 192)); fact(h, t, 5, 0, 'SHY'); lab(h, 'THE COOLEST JOB, EVER', 'SHE THOUGHT HE HAD', GO)
    elif t < GUESTS: im = street(t); pig(im, 'leap', mix(180, 430, ease(t, SIX, GUESTS)), 300, 1.7, t, True); cam = drift(t, SIX, GUESTS, (1.15, 300, 190), (1.25, 330, 195)); fact(h, t, 6, T(2) - .1, 'DANCERS'); lab(h, 'ABOUT DANCERS', 'BACK THEN, THE CHANNEL WAS', AMBER) if t > T(2, 'back') - .1 else None
    elif t < TATE: im = stage(t); cam = drift(t, GUESTS, TATE, (1.0, 320, 180), (1.3, 320, 200)); fact(h, t, 6, 0, 'DANCERS'); lab(h, 'DANCE MOMS', 'THE CAST OF A REALITY SHOW', AMBER) if t > T(2, 'cast') - .15 else lab(h, 'THE GUESTS', None, AMBER)
    elif t < WHO: im = stage(t); cam = drift(t, TATE, WHO, (1.5, 320, 210), (1.8, 320, 215)); fact(h, t, 6, 0, 'DANCERS'); lab(h, 'TATE MCRAE', 'AGE 14, AT THE TIME', AMBER)
    elif t < SEVEN: im = bob(lit(B('concert'), (1., 1., 1.), (330, 90, 150, '#ff8ad8', .25 + .1 * math.sin(t * 5))), t, (0, 190, 640, 356), 26, 2, 10); cam = drift(t, WHO, SEVEN, (1.0, 320, 180), (1.25, 330, 150)); fact(h, t, 6, 0, 'DANCERS'); lab(h, 'DONE QUITE WELL', 'HAS SINCE', GO)
    elif t < CHANP: im = lounge(t, 1.2, '#ffc8e6'); cam = drift(t, SEVEN, CHANP, (1.0, 320, 180), (1.4, 420, 135)); fact(h, t, 7, T(3) - .1, 'TAKEN OVER'); lab(h, "THE PHOTOGRAPHER'S DAUGHTER", 'THE AUDIENCE NOTICED', AMBER, 320, 240) if t > T(3, 'noticed') - .1 else None
    elif t < THISY: im = frost(lounge(t), .45); cam = drift(t, CHANP, THISY, (1.25, 400, 150), (1.3, 405, 148)); fact(h, t, 7, 0, 'TAKEN OVER'); bars(h, t, [(T(3, 'ten') - .15, '2022', '10 MILLION', .34), (T(3, 'twenty') - .15, '2024', '20 MILLION', .67), (T(3, 'thirty') - .15, '2025', '30 MILLION', 1.)], 152, 262, 80, 48, 150); lab(h, 'SUBSCRIBERS', None, GO, 560)
    elif t < DESC: im = frost(lounge(t), .5); cam = drift(t, THISY, DESC, (1.3, 405, 148), (1.4, 412, 144)); fact(h, t, 7, 0, 'TAKEN OVER'); number(h, t, THISY + .5, T(3, 'billion') + .1, 3.1, 'BILLION VIEWS', SKY, 'IN 2026 SO FAR (TIME, NOVEMBER)', 120, '{:.1f}')
    elif t < WHY: im = bio(t); cam = drift(t, DESC, WHY, (1.0, 320, 180), (1.12, 320, 165)); fact(h, t, 7, 0, 'TAKEN OVER')
    elif t < SHES: im = void(t, '#ffd98a'); pig(im, 'stand', 320, 290, 2.6, t); cam = drift(t, WHY, SHES, (1.0, 320, 185), (1.08, 320, 190)); lab(h, 'HE KNOWS WHY', 'HER FATHER THINKS', AMBER, 320)
    elif t < NOW: im = lounge(t, 1.1, '#ffc8e6'); cam = drift(t, SHES, NOW, (1.1, 340, 170), (1.3, 380, 160)); lab(h, 'GROWN UP WITH HER', 'THE AUDIENCE HAS', AMBER, 300, 240); said(h, 'HER FATHER, TO TIME')
    else: im = void(t, PINK); cam = drift(t, NOW, S.duration, (1.0, 320, 180), (1.06, 320, 180)); said(h, 'HIS WORDS, TO TIME'); lines(h, 110, [(T(4, 'now') - .1, "NOW SHE'S IMPRINTED"), (T(4, 'in') - .1, 'IN THEIR EMOTIONS,'), (T(4, 'as') - .1, 'AS PART OF'), (T(4, 'their', 1) - .1, 'THEIR CHILDHOOD.')], t, CREAM, 'xl', 44)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
