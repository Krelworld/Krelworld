from common import *
S = Script(EP / 'c4', TAKE, gaps=[.6, .6, .6, .6], lead=.4, tail=1., maxgap=.26); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
WILD, CAR, MALLH, TWIN, GUESTS = A(0, 'twenty-four'), A(0, 'twenty-four', 1), A(0, 'building'), A(0, 'hiring'), A(0, 'the', 4)
NINE, ABOUT, TEN, TIMEW, CHAL, BEGAN, WHICH, MOST, FIN, HUG = A(1), A(1, 'about'), A(2), A(2, 'time'), A(2, 'the'), A(2, 'it'), A(2, 'which'), A(2, 'most'), A(2, 'it', 1), A(2, 'she')
ELEV, AND_, TOLD, SAY, TWELVE, TIMES, ALSO = A(3), A(3, 'and'), A(3, 'her'), A(3, 'he'), A(4), A(4, "time's"), A(4, 'also')
CUTS = [0, WILD, CAR, MALLH, TWIN, GUESTS, NINE, ABOUT, TEN, TIMEW, CHAL, BEGAN, WHICH, MOST, FIN, HUG, ELEV, AND_, TOLD, SAY, TWELVE, TIMES, ALSO]
R1 = T(1, 'one') - .1; R2 = T(2, 'limited') - .1
def car(im, x, y, t):
    """A very small car, drawn. Ours."""
    d = ImageDraw.Draw(im); b = 1.5 * math.sin(t * 9); d.ellipse((x - 44, y + 14, x + 48, y + 24), fill='#05060f'); d.rounded_rectangle((x - 40, y - 22 + b, x + 40, y + 12 + b), 10, fill='#ff5a4a', outline='#05060f', width=2); d.rounded_rectangle((x - 24, y - 46 + b, x + 22, y - 18 + b), 8, fill='#ff5a4a', outline='#05060f', width=2); d.rectangle((x - 17, y - 40 + b, x + 15, y - 22 + b), fill='#bfe8ff', outline='#05060f'); d.ellipse((x + 30, y - 12 + b, x + 38, y - 4 + b), fill='#fff2a8', outline='#05060f')
    [d.ellipse((x + k - 11, y + 2, x + k + 11, y + 24), fill='#2a2e3c', outline='#05060f', width=2) for k in (-24, 24)]
def clock(h, t, s, sub, c=GO): plate(h, 214, 70, 426, 170, c); text(h, 320, 106, s, 'xl', c, 'mm', 2); text(h, 320, 146, sub, 'm', CREAM, 'mm', 0)
def scene(t):
    h = hud(); hot = AMBER
    if t < WILD: im = lounge(t, 1.2, '#bff5ea'); cam = drift(t, 0, WILD, (1.0, 320, 180), (1.4, 420, 135)); fact(h, t, 8, T(0) - .1, 'CHALLENGES'); lab(h, 'CHALLENGES', 'THE VIDEOS ARE', AMBER, 300, 240) if t > T(0, 'videos') - .1 else None
    elif t < CAR: im = lit(B('creek'), (.8, .85, .95), (320, 120, 160, '#ffd9a0', .15)); pig(im, 'shock', 250, 300, 1.5, t); motes(im, t, 16, '#d8ffb0', 80, 300, 7, 9); cam = drift(t, WILD, CAR, (1.0, 320, 180), (1.25, 300, 200)); fact(h, t, 8, 0, 'CHALLENGES'); lab(h, 'IN THE WILDERNESS', '24 HOURS, STUCK', AMBER)
    elif t < MALLH: im = void(t, '#ff9a8a'); car(im, mix(200, 340, ease(t, CAR, CAR + .9)), 240, t); cam = drift(t, CAR, MALLH, (1.3, 320, 215), (1.7, 335, 222)); fact(h, t, 8, 0, 'CHALLENGES'); lab(h, "THE WORLD'S TINIEST CAR", '24 HOURS, IN', AMBER)
    elif t < TWIN: im = lit(B('house'), (1., 1., 1.), (430, 250, 110, '#ffd27a', .3 + flick(t) * .5)); cam = drift(t, MALLH, TWIN, (1.0, 320, 180), (1.6, 440, 235)); fact(h, t, 8, 0, 'CHALLENGES'); lab(h, 'A SECRET MALL', 'INSIDE THE HOUSE', AMBER)
    elif t < GUESTS: im = void(t, '#ffd98a'); item(im, PLUSH, 240, 290, 3.2, 3 * math.sin(t * 2)); k = ease(t, T(0, 'twin') - .2, T(0, 'twin')); k and item(im, PLUSH, 400, 290 - 12 * (1 - k), 3.2, -3 * math.sin(t * 2)); cam = drift(t, TWIN, GUESTS, (1.0, 320, 185), (1.08, 320, 190)); fact(h, t, 8, 0, 'CHALLENGES'); lab(h, 'A FAKE TWIN', 'TO CONFUSE HER FATHER', AMBER)
    elif t < NINE: im = frost(stage(t), .6); cam = drift(t, GUESTS, NINE, (1.0, 320, 180), (1.1, 320, 185)); fact(h, t, 8, 0, 'CHALLENGES'); lab(h, 'THE GUESTS', None, AMBER); lines(h, 110, [(T(0, 'mrbeast') - .1, 'MRBEAST'), (T(0, 'paris') - .1, 'PARIS HILTON'), (T(0, 'kardashian') - .25, 'A KARDASHIAN')], t, CREAM, 'xl', 46)
    elif t < ABOUT: im = rules(t, [(R1, 'ONE VIDEO A WEEK'), (9e9, ''), (9e9, '')]); cam = drift(t, NINE, ABOUT, (1.0, 320, 180), (1.06, 320, 176)); fact(h, t, 9, T(1) - .1, 'RULES')
    elif t < TEN: im = rules(t, [(R1, 'ONE VIDEO A WEEK'), (9e9, ''), (9e9, '')]); cam = drift(t, ABOUT, TEN, (1.06, 320, 176), (1.15, 320, 165)); fact(h, t, 9, 0, 'RULES'); band(h); lab(h, 'ABOUT 4 YEARS AGO', 'HER FATHER CUT BACK', AMBER, 320, 264)
    elif t < TIMEW: im = rules(t, [(0, 'ONE VIDEO A WEEK'), (R2, 'FILMING: SUNDAYS ONLY'), (9e9, '')]); cam = drift(t, TEN, TIMEW, (1.1, 320, 170), (1.2, 320, 175)); fact(h, t, 10, T(2) - .1, 'SUNDAYS'); band(h); lab(h, 'HER FATHER, TO TIME', None, MINT, 320, 272)
    elif t < CHAL: im = aisle(t); cam = drift(t, TIMEW, CHAL, (1.0, 320, 180), (1.2, 325, 190)); fact(h, t, 10, 0, 'SUNDAYS'); lab(h, 'ONE SHOOT', 'TIME MAGAZINE WATCHED', AMBER) if t < T(2, 'in') - .1 else lab(h, 'A BIG SHOP', 'IN CALIFORNIA', AMBER)
    elif t < BEGAN: im = aisle(t); cam = drift(t, CHAL, BEGAN, (1.4, 325, 220), (2.0, 330, 250)); fact(h, t, 10, 0, 'SUNDAYS'); lab(h, 'THE BEST SLEEPOVER', 'THE CHALLENGE: BUILD', AMBER) if t < T(2, 'out') - .1 else lab(h, 'THE BEST SLEEPOVER', 'OUT OF THINGS ON THE SHELVES', AMBER)
    elif t < WHICH: im = aisle(t, .85); cam = drift(t, BEGAN, WHICH, (1.5, 320, 170), (1.9, 320, 150)); fact(h, t, 10, 0, 'SUNDAYS'); clock(h, t, '10:27 P.M.', 'SATURDAY NIGHT')
    elif t < MOST: im = aisle(t, .85); cam = drift(t, WHICH, MOST, (1.9, 320, 150), (2.0, 320, 148)); fact(h, t, 10, 0, 'SUNDAYS'); clock(h, t, '10:27 P.M.', 'SATURDAY NIGHT'); stamp(h, 320, 220, 'NEARLY SUNDAY', GO, t, T(2, 'nearly') - .05, -4, 'xl')
    elif t < FIN:
        im = aisle(t); pig(im, 'snap', 210, 300, 1.5, t); d = ImageDraw.Draw(im)
        for k in range(7): g = random.Random(k * 7 + 2); x, y = 60 + g.random() * 520, 150 + g.random() * 120; (t * 2 + g.random()) % 1 < .5 and d.ellipse((x - 3, y - 3, x + 3, y + 3), fill='#ff3a3a', outline='#05060f')
        cam = drift(t, MOST, FIN, (1.1, 320, 190), (1.25, 300, 200)); fact(h, t, 10, 0, 'SUNDAYS'); lab(h, 'HOLDING CAMERAS', 'MOST OF THE PEOPLE WATCHING', AMBER)
    elif t < HUG: im = aisle(t, .6); cam = drift(t, FIN, HUG, (1.6, 320, 160), (1.2, 320, 180)); fact(h, t, 10, 0, 'SUNDAYS'); clock(h, t, '3 A.M.', 'FINISHED', SKY)
    elif t < ELEV: im = aisle(t, .7); motes(im, t, 18, '#ff9ad0', 120, 300, 8, 10); cam = drift(t, HUG, ELEV, (1.3, 330, 230), (1.0, 320, 180)); fact(h, t, 10, 0, 'SUNDAYS'); lab(h, 'THANKED THE CREW', 'HUGGED EVERY MEMBER, AND', PINK)
    elif t < AND_: im = void(t, '#9fb0e8'); cam = drift(t, ELEV, AND_, (1.0, 320, 180), (1.04, 320, 180)); fact(h, t, 11, T(3) - .1, 'NOTHING TO SELL'); t > T(3, 'no') - .15 and (big(h, 130, '0', CREAM, 'huge'), big(h, 196, 'SPONSORSHIPS', CREAM, 'big')); note(h, 226, 'FOR YEARS') if t > T(3, 'no') - .1 else None
    elif t < TOLD: im = void(t, '#9fb0e8'); cam = drift(t, AND_, TOLD, (1.04, 320, 180), (1.08, 320, 180)); fact(h, t, 11, 0, 'NOTHING TO SELL'); big(h, 130, '0', CREAM, 'huge'); big(h, 196, 'PRODUCTS', CREAM, 'big'); note(h, 226, 'FOR YEARS')
    elif t < SAY: im = lounge(t, 1.1, '#ffe9a8'); cam = drift(t, TOLD, SAY, (1.1, 340, 170), (1.3, 380, 160)); fact(h, t, 11, 0, 'NOTHING TO SELL'); said(h, 'HER FATHER, TO TIME'); lab(h, 'A CONNECTION FIRST', 'WITH THE AUDIENCE', AMBER, 300, 240)
    elif t < TWELVE: im = void(t, GO); twinkle(im, t, 160, 80, 480, 250, 10, 5); cam = drift(t, SAY, TWELVE, (1.0, 320, 180), (1.06, 320, 180)); fact(h, t, 11, 0, 'NOTHING TO SELL'); t > T(3, 'say') - .2 and big(h, 150, '"SAY"', GO, 'huge'); note(h, 214, 'WHAT HER FATHER CALLS HER')
    elif t < TIMES: im = gym(t); cam = drift(t, TWELVE, TIMES, (1.0, 320, 180), (1.3, 340, 215)); fact(h, t, 12, T(4) - .1, 'OFF CAMERA'); lab(h, 'A COMPETITIVE GYMNAST', 'AWAY FROM THE CAMERA', AMBER) if t > T(4, 'she') - .1 else None
    elif t < ALSO: im = frost(B('hall'), .7); cam = drift(t, TIMES, ALSO, (1.0, 320, 180), (1.15, 320, 175)); fact(h, t, 12, 0, 'OFF CAMERA'); number(h, t, TIMES + .3, T(4, 'hundred') + .2, 100, 'MOST INFLUENTIAL CREATORS', GO, "TIME'S LIST, 2026")
    else: im = void(t, '#8dffb0'); [paw(im, 220 + 100 * i, 170 + 50 * (i % 2) + 3 * math.sin(t * 2 + i), .8) for i in range(3) if t > ALSO + .3 * i]; cam = drift(t, ALSO, S.duration, (1.0, 320, 180), (1.08, 320, 185)); fact(h, t, 12, 0, 'OFF CAMERA'); lab(h, 'HER FOSTER DOGS', 'ALSO MENTIONED', MINT)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
