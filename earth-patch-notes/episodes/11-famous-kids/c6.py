from common import *
import c1
S = Script(EP / 'c6', TAKE, gaps=[.5, .5, .4, .55, .8], lead=.4, tail=1., maxgap=.2, cast={3: [('sales', .6)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
YT, HOWOLD, AUD, SAID, BARB, SALES, RULE, PAY, REC, ASK, CAT = A(0, 'then'), A(1), A(1, 'only'), A(2), A(2, 'but'), T('sales') - .1, A(3), A(3, 'so'), A(3, 'it') , A(4), A(5)
CUTS = [0, YT, HOWOLD, AUD, SAID, BARB, SALES, RULE, PAY, REC, ASK, CAT]
def den(t): im = lit(B('unbox'), (.8, .82, .95), (183, 176, 120, '#ffd9a0', .5 + .04 * math.sin(t * 9)), (240, 200, 40, '#9adcff', .4)); motes(im, t, 22, '#ffe9b8', 80, 300); return im
def pitch(t, talk=False):
    im = B('pitch')
    if talk and V.on(t, 'sales'): src = im.copy(); q = t - T('sales'); im.paste(src.crop((150, 96, 206, 164)), (150 + round(1.4 * math.sin(q * 40)), 96 - round(3 * abs(math.sin(q * 17)))), oval(56, 68)); im.paste(src.crop((88, 170, 140, 210)), (88, 170 + round(4 * math.sin(q * 11))), oval(52, 40)); im.paste(src.crop((216, 160, 268, 204)), (216, 160 - round(4 * math.sin(q * 11))), oval(52, 44))
    return im
def scene(t):
    h = hud(); hot = AMBER
    if t < YT: im = lit(B('soundstage'), (.9, .92, 1.), (323, 230, 80, '#ffe2a8', .4 + flick(t))); cam = drift(t, 0, YT, (1.3, 320, 190), (1.05, 320, 180)); tag(h, 26, 'YOU NEED', 'A STUDIO', AMBER) if t > T(0, 'studio') - .1 else None
    elif t < HOWOLD:
        im = den(t); cam = drift(t, YT, HOWOLD, (1.05, 320, 180), (1.6, 290, 205)); rows = [('A CHILD', 'child'), ('A PHONE', 'phone'), ('A BOX', 'box')]; a = T(0, 'child', 1) - .4; t > a and plate(h, 34, 36, 176, 124, AMBER); d = ImageDraw.Draw(h)
        for i, (s, w) in enumerate(rows):
            b = T(0, w, 1 if w == 'child' else 0) - .1
            if t > b: y = 58 + 22 * i; d.line((48, y, 52, y + 4, 60, y - 6), fill=MINT, width=2); text(h, 70, y, s, 'm', CREAM, 'lm', 0)
    elif t < AUD: im = B('priest'); cam = drift(t, HOWOLD, AUD, (2.2, 395, 150), (2.6, 402, 150)); hot = MINT; tag(h, 26, 'QUESTION ONE, AGAIN', None, MINT)
    elif t < SAID: im = lit(B('concert'), (.7, .7, .8)); im = flashes(im, t, (40, 210, 600, 320)); cam = drift(t, AUD, SAID, (1.4, 320, 240), (1.6, 320, 250)); tag(h, 26, 'THE AUDIENCE', None, CORAL) if t > T(1, 'audience') - .15 else None
    elif t < BARB: im = c1.wall(t, 25); cam = drift(t, SAID, BARB, (1.05, 320, 180), (1.15, 320, 180)); stamp(h, 320, 170, 'FOR EVERYBODY', SKY, t, T(2, 'everybody') - .1, -4, 'xl')
    elif t < SALES: im = pitch(t); cam = drift(t, BARB, SALES, (1.0, 320, 180), (1.25, 280, 175)); tag(h, 26, 'ACCORDING TO THE REGULATOR', None, AMBER)
    elif t < RULE: im = pitch(t, True); a = T('sales', 'six') - .1; cam = drift(t, SALES, RULE, (1.7, 210, 170), (1.9, 205, 165)); hot = PINK; t > a and big(h, 60, 'AGE 6 TO 11', AMBER, 'xl')
    elif t < PAY: im = den(t); cam = drift(t, RULE, PAY, (1.7, 240, 200), (2., 240, 205)); tag(h, 26, 'UNDER 13', 'ASK THE PARENTS FIRST', AMBER) if t > T(3, 'thirteen') - .15 else None
    elif t < ASK:
        im = lit(B('vault'), (.85, .87, .95), (318, 230, 90, '#ffd98a', .4)); a = T(3, 'hundred') - .2; b = T(3, 'dollars') + .2; flow(im, t, a, ASK, (318, 190), (640, 190), 22, 80, 6); pig(im, 'shock' if t < REC else 'hope', 318, 236, .85, t); cam = drift(t, PAY, ASK, (1.2, 340, 195), (1.4, 340, 200)); v = 170 * ease(t, a, b); t > a and big(h, 60, f'${v:.0f} MILLION', AMBER, 'xl'); t > REC and tag(h, 96, 'A RECORD', '2019', CORAL)
    elif t < CAT:
        im = frost(den(t), .5); cam = drift(t, ASK, CAT, (1.1, 300, 190), (1.2, 300, 190)); a = T(4, 'made') - .3; 
        if t > a: card(h, 130, 70, 510, 236, None, SKY); text(h, 320, 100, 'IS THIS VIDEO MADE FOR KIDS?', 'm', CREAM, outline=0); d = ImageDraw.Draw(h); [(d.ellipse((190, y - 7, 204, y + 7), outline='#c8d2f4', width=2), text(h, 220, y, s, 'm', CREAM, 'lm', 0)) for y, s in ((144, "YES, IT'S MADE FOR KIDS"), (184, "NO, IT'S NOT"))]; y = 144 if math.sin((t - a) * 5) > 0 else 184; d.ellipse((193, y - 4, 201, y + 4), fill=SKY)
    else: im = den(t); k = ease(t, CAT, CAT + 1.6); cat(im, 'pad' if k < 1 else 'sit', mix(560, 390, k), 318, 1.1, t, k < 1); cam = drift(t, CAT, S.duration, (1.3, 380, 230), (1.6, 385, 240)); tag(h, 26, 'AGE VERIFICATION', None, MINT) if k >= 1 else None
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
