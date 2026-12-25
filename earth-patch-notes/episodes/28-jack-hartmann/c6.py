from common import *
S = Script(EP / 'c6', TAKE, gaps=[.6, .6], lead=.4, tail=1.0, maxgap=.26); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
ONE, THEY, HIS = A(0, 'one'), A(0, 'they'), A(0, 'his')
FIFT, AT, DOES, HELL = A(1), A(1, 'at'), A(1, 'does'), A(1, 'hell')
SIXT, REPLY, SEE, AND, THAT = A(2), A(2, 'his'), A(2, 'and', 1), A(2, 'and', 2), A(2, 'that')
CUTS = [0, ONE, THEY, HIS, FIFT, AT, DOES, HELL, SIXT, REPLY, SEE, AND, THAT]
def upkeep(t):
    rows = [(T(1, 'dermatologist') - .1, 'DERMATOLOGIST: YES'), (T(1, 'laser') - .1, 'LASER TREATMENTS: YES'), (T(1, 'no') - .1, 'PLASTIC SURGERY: NO'), (T(1, 'all') - .1, 'ALL THE OTHER GOOD STUFF')]; return rules(t, rows, 'UPKEEP, AT 69')
def scene(t):
    h = hud(); hot = AMBER
    if t < ONE: im = void(t, GO); k = ease(t, T(0, 'the') - .2, T(0, 'the') + .1); item(im, TASH, 320, 330 - 30 * (1 - k), 2.6, 4 * math.sin(t * 2)); cam = drift(t, 0, ONE, (1.0, 320, 185), (1.1, 320, 190)); fact(h, t, 14, T(0) - .1, 'THE MOUSTACHE')
    elif t < HIS:
        im = school(t)
        for i in range(5): item(im, TASH, 130 + 95 * i, 300 - 8 * abs(math.sin(t * 5 + i)), 1.1, 5 * math.sin(t * 3 + i))
        cam = drift(t, ONE, THEY, (1.0, 320, 180), (1.12, 320, 195)) if t < THEY else drift(t, THEY, HIS, (1.5, 320, 240), (1.7, 320, 245)); fact(h, t, 14, 0, 'THE MOUSTACHE'); lab(h, 'ONE HALLOWEEN', 'A GROUP OF TEACHERS,', AMBER) if t < THEY else lab(h, 'THE MOUSTACHES', 'THEY WORE', AMBER)
    elif t < FIFT: im = void(t, GO); pig(im, 'point', 300, 300, 2.3, t); cam = drift(t, HIS, FIFT, (1.0, 320, 185), (1.08, 320, 190)); fact(h, t, 14, 0, 'THE MOUSTACHE'); said(h, 'HIS VERDICT'); quote(h, 60, [(T(0, "you've") - .1, "YOU'VE GOT TO HAVE THE MOUSTACHE.")], t)
    elif t < AT: im = gym(t); pig(im, 'jump', 320, 290, 1.5, t); cam = drift(t, FIFT, AT, (1.0, 320, 180), (1.2, 320, 200)); fact(h, t, 15, T(1) - .1, 'UPKEEP'); lab(h, 'TAKES UPKEEP', 'BOUNCING AROUND IN YOUR SEVENTIES', AMBER) if t > T(1, 'takes') - .1 else None
    elif t < DOES: im = upkeep(t); cam = drift(t, AT, DOES, (1.0, 320, 180), (1.08, 320, 175)); fact(h, t, 15, 0, 'UPKEEP'); said(h, 'FLORIDA TREND, 2019')
    elif t < HELL: im = gym(t); pig(im, 'stand', 320, 290, 1.5, t); cam = drift(t, DOES, HELL, (1.2, 320, 200), (1.3, 320, 210)); fact(h, t, 15, 0, 'UPKEEP'); lab(h, 'STAY IN SHAPE?', 'DOES HE NEED TO', AMBER)
    elif t < SIXT: im = gym(t); pig(im, 'jump', 320, 312, 1.3, t); cam = drift(t, HELL, SIXT, (1.2, 320, 200), (1.25, 320, 202)); fact(h, t, 15, 0, 'UPKEEP'); said(h); quote(h, 60, [(HELL, 'HELL, YEAH.'), (T(1, "i'm") - .1, "I'M 69, AND I STILL HAVE"), (T(1, 'bounce') - .3, 'TO BOUNCE AROUND.')], t, CREAM, 'm', 28)
    elif t < REPLY: im = stage(t); cam = drift(t, SIXT, REPLY, (1.0, 320, 180), (1.15, 320, 190)); fact(h, t, 16, T(2) - .1, 'THE HARD CROWD'); lab(h, '"IT MUST BE EASY"', 'SOMEBODY ONCE TOLD HIM:', AMBER, 320, 60) if t > T(2, 'it') - .1 else None
    elif t < SEE: im = frost(stage(t), .5); cam = drift(t, REPLY, SEE, (1.15, 320, 190), (1.2, 320, 190)); fact(h, t, 16, 0, 'THE HARD CROWD'); said(h, 'HIS REPLY'); (number(h, t, T(2, 'three') - .2, T(2, 'hundred') + .2, 300, 'FOUR AND FIVE YEAR OLDS', GO, None, 120) if t > T(2, 'three') - .25 else quote(h, 150, [(REPLY + .5, 'YOU GO TRY TO STAND IN FRONT OF...')], t))
    elif t < AND: im = frost(stage(t), .5); dots(h, t, SEE, 300, GO, 110, 60, 60); cam = drift(t, SEE, AND, (1.2, 320, 190), (1.25, 320, 190)); fact(h, t, 16, 0, 'THE HARD CROWD'); said(h, 'HIS REPLY'); quote(h, 150, [(T(2, 'and', 1) - .1, 'YOU SEE HOW LONG YOU CAN'), (T(2, 'keep') - .1, 'KEEP THEM ENTERTAINED.')], t)
    elif t < THAT: im = stage(t, .8); pig(im, 'frown', 320, 300, 2.0, t); cam = drift(t, AND, THAT, (1.2, 320, 220), (1.5, 320, 235)); fact(h, t, 16, 0, 'THE HARD CROWD'); lab(h, 'A FATHER, FROWNING', 'IN THE CROWD:', CORAL, 320, 60) if t > T(2, 'father') - .1 else None
    else: im = stage(t); pig(im, 'jump', 320, 290, 1.9, t); notes(im, t, 320, 190, 9, '#fff2b0', 110, 320); cam = drift(t, THAT, S.duration, (1.1, 320, 200), (1.2, 320, 205)); fact(h, t, 16, 0, 'THE HARD CROWD'); said(h); quote(h, 60, [(T(2, 'gets') - .1, 'FIRED UP TO DO EVEN MORE.')], t)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
