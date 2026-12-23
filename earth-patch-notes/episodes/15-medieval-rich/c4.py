from common import *
from c1 import street
S = Script(EP / 'c4', TAKE, gaps=[.5, .55, .5, .6, .55, .6], lead=.35, tail=.8, maxgap=.2); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
JOB, STR, WRIT, LAT, FRE, HANDS, THREE, SELL, SOME, PENNY, EGGS_, GASP, CHECK, BACK_, LINE, STRAT, SIGNS, COPY, MARKS, DAYS, PILL, WRITE, GLAD, RULE, READS, NEVER = A(0, 'your'), A(1), A(1, 'but'), A(1, 'the', 1), A(1, 'except'), A(1, 'so'), A(2), A(2, 'so'), A(2, "somebody's"), A(2, 'call'), A(2, "that's"), A(3), A(3, 'but'), A(3, 'if'), A(4), A(4, 'in', 0), A(4, 'it'), A(4, 'so'), A(4, 'and'), A(4, "that's"), A(5), A(6), A(6, 'and'), A(6, 'so'), A(6, 'it'), A(6, 'it', 1)
CUTS = [0, JOB, STR, WRIT, HANDS, THREE, SELL, SOME, PENNY, EGGS_, GASP, CHECK, BACK_, LINE, STRAT, SIGNS, COPY, MARKS, DAYS, PILL, WRITE, GLAD, RULE, READS, NEVER]
def desk(t, pose='hello'): im = B('reading'); pose and you(im, pose, 150, 326, 1.1, t); motes(im, t, 16, '#fff0c8', 60, 300); return im
def inn(t): im = B('copying'); return lit(im, (.95, .95, 1.), (75, 235, 90, '#ffb55e', .4 + flick(t)), (458, 165, 90, '#ff9a3c', .35 + flick(t, 2)))
def scene(t):
    h = hud(); hot = AMBER
    if t < JOB: im = lit(B('gate'), (.97, .97, 1.), (320, 150, 130, '#ffd9a0', .2)); you(im, 'walk', 320, 334, .8, t); cam = drift(t, 0, JOB, (1.4, 320, 220), (1.6, 320, 235)); tag(h, 26, 'WEEK 2', None, MINT)
    elif t < STR: im = desk(t, 'shrug'); cam = drift(t, JOB, STR, (1.0, 320, 180), (1.35, 260, 210)); tag(h, 26, 'YOUR FIRST JOB', None, MINT)
    elif t < WRIT: im = street(t); cam = drift(t, STR, WRIT, (1.3, 320, 190), (1.5, 320, 200)); stamp(h, 320, 66, 'ENGLISH', MINT, t, T(1, 'english') - .1, -3, 'xl')
    elif t < HANDS:
        im = sheet(110, 16, 530, 420); lines(im, t, 140, 96, 500, 18, 13); cam = drift(t, WRIT, HANDS, (1.0, 320, 180), (1.1, 320, 172)); a, b = T(1, 'latin') - .1, T(1, 'french') - .1; text(im, 140, 56, "THE CITY'S RECORDS", 'xl', '#3a2a1c', 'lm', 0)
        stamp(h, 250, 150, 'LATIN', CORAL, t, a, -5, 'xl'); stamp(h, 400, 224, 'FRENCH', BLUE, t, b, 4, 'xl'); band(h)
    elif t < THREE: im = void(t); item(im, LETTER, 320, 262, 4.); cam = drift(t, HANDS, THREE, (1.0, 320, 180), (1.25, 320, 190)); tag(h, 26, '? ? ?', None, CORAL)
    elif t < SELL: im = void(t); phone(im, 'beam', 320, 292, 1.7, t); cam = drift(t, THREE, SELL, (1.2, 320, 195), (1.35, 320, 200)); [stamp(h, x, 70, s, c, t, T(2, 'reads') + .15 * k, r, 'l') for k, (x, s, c, r) in enumerate(((130, 'ENGLISH', MINT, -4), (320, 'LATIN', CORAL, 2), (510, 'FRENCH', BLUE, -2)))]
    elif t < SOME: im = desk(t); cam = drift(t, SELL, SOME, (1.6, 220, 240), (1.9, 200, 245)); a = T(2, 'sell', 1) - .1; tag(h, 26, 'SELL READING' if t > a else 'SELL ANSWERS', None, MINT if t > a else CORAL)
    elif t < PENNY: im = desk(t, 'hold'); cam = drift(t, SOME, PENNY, (1.6, 470, 230), (1.2, 380, 210))
    elif t < EGGS_: im = void(t, '#ffb03c'); item(im, COIN, 320, 276, 5, 4 * math.sin(t * 3)); cam = drift(t, PENNY, EGGS_, (1.0, 320, 180), (1.15, 320, 190)); tag(h, 26, '1 PENNY A LETTER', None, AMBER)
    elif t < GASP: im = void(t, '#ffb03c'); item(im, EGGS, 320, 286, 3.4); cam = drift(t, EGGS_, GASP, (1.0, 320, 185), (1.15, 320, 190)); tag(h, 26, '= 10 EGGS', None, AMBER)
    elif t < CHECK: im = desk(t, None); cam = drift(t, GASP, CHECK, (2.0, 470, 215), (2.2, 480, 212)); tag(h, 26, 'GASPS: 0', None, CORAL)
    elif t < BACK_: im = desk(t, 'hold'); cam = drift(t, CHECK, BACK_, (1.3, 300, 210), (1.5, 280, 220)); stamp(h, 320, 66, 'CAN BE CHECKED', MINT, t, T(3, 'check') - .1, -3, 'xl')
    elif t < LINE: im = desk(t, 'hello'); cam = drift(t, BACK_, LINE, (1.4, 300, 215), (1.1, 320, 190)); score(h, t, BACK_, 'READING LETTERS', 2, 2, 0)
    elif t < STRAT: im = void(t, '#ff7a4a'); item(im, LETTER, 320, 262, 4.); cam = drift(t, LINE, STRAT, (1.2, 320, 188), (1.4, 320, 190)); stamp(h, 320, 60, 'ONE LINE', CORAL, t, LINE + .3, -4, 'xl')
    elif t < SIGNS: im = inn(t); cam = drift(t, STRAT, SIGNS, (1.0, 320, 180), (1.35, 220, 200)); rec(h, 'JOHN STRATTONE', 1382)
    elif t < COPY: im = sheet(130, 20, 510, 420); lines(im, t, 160, 70, 480, 20, 12); cam = drift(t, SIGNS, COPY, (1.0, 320, 180), (1.12, 320, 172)); [stamp(h, x, y, s, CORAL, t, SIGNS + .5 + .35 * k, r, 'l') for k, (x, y, s, r) in enumerate(((220, 110, '+ X +', -8), (410, 150, 'O I O', 6), (270, 216, '# # #', -3)))]; tag(h, 26, 'SECRET SIGNS', None, AMBER); band(h)
    elif t < MARKS: im = inn(t); cam = drift(t, COPY, MARKS, (2.0, 130, 235), (2.8, 135, 215)); tag(h, 26, 'A LETTER OF HIS OWN', None, CORAL) if t > T(4, 'wrote') - .1 else None
    elif t < DAYS: im = void(t, '#ffb03c'); item(im, PURSE, 320, 290, 3.4); cam = drift(t, MARKS, DAYS, (1.0, 320, 185), (1.15, 320, 190)); tag(h, 26, '13 MARKS', None, AMBER) if t > T(4, 'thirteen') - .1 else None
    elif t < PILL: im = sheet(120, 18, 520, 420); n = round(347 * ease(t, DAYS + .2, T(4, "days'") + .2)); d = ImageDraw.Draw(im); [d.line((146 + (k % 35) * 10.2, 92 + k // 35 * 19, 146 + (k % 35) * 10.2, 105 + k // 35 * 19), fill='#7a1f1f', width=2) for k in range(n)]; text(im, 148, 58, f"MASON'S DAYS: {n}", 'xl', '#3a2a1c', 'lm', 0); cam = drift(t, DAYS, PILL, (1.0, 320, 180), (1.06, 320, 176)); band(h)
    elif t < WRITE:
        im = B('pillory'); im = im.copy(); tw = T(5, 'trumpets') - .1; item(im, LETTER, 372, 190, .7, 5 * math.sin(t * 3)); cam = drift(t, PILL, WRITE, (1.2, 340, 185), (1.8, 372, 170)); score(h, t, PILL, 'FORGING ONE', 4, 4, 5)
        if t > tw: item(h, TRUMP, 470, 150, 2.2, 8 * math.sin(t * 9)); item(h, TRUMP.transpose(0), 560, 200, 2.2, -8 * math.sin(t * 9))
    elif t < GLAD: im = void(t); phone(im, 'talk', 250, 292, 1.6, t); item(im, LETTER, 440, 250, 3.); cam = drift(t, WRITE, GLAD, (1.05, 330, 190), (1.15, 335, 195)); tag(h, 26, f'{min(4., max(0, (t - WRITE) * 4 / max(.1, GLAD - WRITE - .3))):.1f} SECONDS', None, MINT)
    elif t < RULE: im = void(t); phone(im, 'crown', 320, 292, 1.7, t); cam = drift(t, GLAD, RULE, (1.3, 320, 198), (1.7, 320, 205))
    elif t < READS: im = lit(void(t), (.8,) * 3); phone(im, 'quiet', 320, 292, 1.7, t); cam = drift(t, RULE, READS, (1.2, 320, 195), (1.25, 320, 197)); stamp(h, 320, 60, 'THE RULE', AMBER, t, RULE + .3, -3, 'xl')
    else: im = void(t); phone(im, 'hmm' if t > NEVER else 'beam', 210, 292, 1.5, t); item(im, LETTER, 430, 250, 3.); d = ImageDraw.Draw(im); crossed(d, 350, 130, 510, 260, ease(t, NEVER + .3, NEVER + .8)); cam = drift(t, READS, S.duration, (1.0, 320, 185), (1.12, 325, 195)); tag(h, 26, 'NEVER WRITES' if t > NEVER else 'READS', None, CORAL if t > NEVER else MINT)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
