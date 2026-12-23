from common import *
S = Script(EP / 'c4', TAKE, gaps=[.45, .6, .4, .45, .5, .45, .5, .5], lead=.4, tail=1., maxgap=.2, cast={1: [('crum', .55)], 4: [('flu', .55)], 6: [('step', .5)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
ASK, CRUM, FIVE, GIN, FICT, REAL, SHOP, CIRC, POPE, FLU, EARN, SPENT, MUM, STEP, SUED, LAW, FIFT, KNOWN, STILL = A(0, 'theatre') - .1, T('crum') - .1, A(1), A(1, "they'd"), A(1, 'that', 1) - .15, A(2), A(2, 'soon'), A(3), A(3, 'met') - .3, T('flu') - .1, A(4), A(4, 'found') - .15, A(5), T('step') - .1, A(6), A(7), A(7, 'these'), A(8), A(8, 'but')
CUTS = [0, ASK, CRUM, FIVE, GIN, FICT, REAL, SHOP, CIRC, POPE, FLU, EARN, SPENT, MUM, STEP, SUED, LAW, FIFT, KNOWN, STILL]
COURT = str(EP.parent / '10-complete-history/assets/raw/court_00.png')
def office(t, talk=False):
    im = B('manager')
    if talk and V.on(t, 'crum'): src = im.copy(); q = t - T('crum'); im.paste(src.crop((158, 80, 250, 190)), (158 + round(1.5 * math.sin(q * 40)), 80 - round(3 * abs(math.sin(q * 17)))), oval(92, 110)); im.paste(src.crop((236, 132, 312, 178)), (236, 132 + round(3 * math.sin(q * 12))), oval(76, 46))
    return lit(im, (.92, .92, 1.), (330, 165, 60, '#ffd08a', .45 + flick(t)), (384, 205, 40, '#ffb55e', .4 + flick(t, 2)), (445, 320, 80, '#ff9a4a', .3))
def shop(t): return lit(B('shop'), (.92, .92, 1.), (337, 80, 60, '#ffb55e', .4 + flick(t)), (430, 90, 60, '#ffb55e', .4 + flick(t, 2)), (250, 240, 60, '#ffb55e', .35 + flick(t, 4)))
def vault(t, dark=0.): im = lit(B('vault'), (.85 - dark, .87 - dark, .95 - dark), (318, 230, 90, '#ffd98a', .45), (318, 320, 130, '#ffd98a', .2)); motes(im, t, 22, '#ffe9b8', 40, 260); return im
def paper(t, a):
    im = sheet(150, 14, 490, 420); d = ImageDraw.Draw(im); text(im, 320, 40, 'A NEWSPAPER', 'l', '#3a2a1c', outline=0); d.line((166, 60, 474, 60), fill='#3a2a1c', width=2); [d.line((172, 236 + 9 * k, 310, 236 + 9 * k), fill='#c2b086', width=2) for k in range(12)]; [d.line((330, 236 + 9 * k, 468, 236 + 9 * k), fill='#c2b086', width=2) for k in range(12)]
    p = T('flu', 'pushed') - .05; k = ease(t, p, p + .7); f = ease(t, T('flu', 'flu') - .1, T('flu', 'flu') + .15); x = 320 + 420 * k; b = Image.new('RGBA', (300, 60), (0, 0, 0, 0)); q = ImageDraw.Draw(b); q.rectangle((0, 0, 299, 59), fill='#d8c79c', outline='#3a2a1c', width=2); text(b, 150, 30, 'PRESIDENT DOES THINGS', 'm', '#3a2a1c', outline=0); b = b.rotate(-24 * k, expand=True, resample=0); im.paste(b, (round(x - b.width / 2), round(190 - b.height / 2 + 120 * k * k)), b)
    if f > 0: e = round(8 * (1 - f)); d.rectangle((170, 74 - e, 470, 150 + e), fill='#3a2a1c'); text(im, 320, 112, 'SMALL BOY HAS FLU', 'big', '#efe2c0', outline=0)
    return im
def scene(t):
    h = hud(); hot = AMBER
    if t < ASK: im = lit(B('register'), (.85, .88, 1.), (503, 150, 90, '#ffb55e', .5 + flick(t))); motes(im, t, 30, '#ffe9b8', 60, 300); cam = drift(t, 0, ASK, (1.4, 430, 190), (2.1, 462, 225)); tag(h, 26, 'CHARLES DICKENS', 'NICHOLAS NICKLEBY', AMBER) if t > T(0, 'charles') - .1 else None
    elif t < CRUM: im = office(t); cam = drift(t, ASK, CRUM, (1.05, 320, 180), (1.35, 300, 180)); tag(h, 26, 'THE INFANT PHENOMENON', 'NOT PICTURED', AMBER) if t > T(0, 'infant') - .1 else None
    elif t < FIVE: im = office(t, True); cam = drift(t, CRUM, FIVE, (2., 225, 150), (2.4, 215, 145)); hot = PINK
    elif t < GIN:
        im = lit(B('manager'), (.6, .6, .72), (330, 165, 80, '#ffd08a', .9 + flick(t))); a = T(1, 'ten') - .1; cam = drift(t, FIVE, GIN, (2.6, 330, 178), (2.9, 330, 175)); n = 1 + int(4.99 * clamp((t - a) / max(.1, GIN - a))) if t > a else 0; n and tag(h, 26, f'TENTH BIRTHDAY, NO. {n}', None, AMBER)
    elif t < FICT:
        im = shop(t); d = ImageDraw.Draw(im); a, b = T(1, 'late') - .1, T(1, 'gin') - .1; cam = drift(t, GIN, FICT, (1.5, 330, 215), (1.8, 330, 220)); plate(h, 180, 46, 460, 146, AMBER); [t > q and text(h, 210, y, s, 'l', CREAM, 'lm', 0) for q, y, s in ((GIN, 68, 'THE PLAN'), (a, 96, '1. NO SLEEP'), (b, 124, '2. UNLIMITED GIN'))]
    elif t < REAL: im = office(t); cam = drift(t, FICT, REAL, (1.1, 320, 180), (1.2, 320, 180)); stamp(h, 320, 120, 'FICTION', MINT, t, T(1, 'fiction') - .05, -6, 'xl')
    elif t < SHOP: im = lit(B('soundstage'), (.9, .92, 1.), (323, 230, 80, '#ffe2a8', .4 + flick(t))); cam = drift(t, REAL, SHOP, (1.1, 320, 180), (1.6, 325, 210)); tag(h, 26, 'JACKIE COOGAN', 'AGE 6, THE KID, 1921', AMBER) if t > T(2, 'jackie') - .1 else tag(h, 26, 'NOT FICTION', None, CORAL)
    elif t < CIRC:
        im = shop(t); cam = drift(t, SHOP, CIRC, (1.4, 360, 200), (1.7, 370, 205))
        for s, x, z, w in ((PAIL, 330, .95, 'peanut'), (WHISTLE, 420, .9, 'whistles'), (DOLL, 505, .95, 'dolls')):
            a = T(2, w) - .15; k = ease(t, a, a + .22)
            if k > 0: stand(im, s, x, 262 - 60 * (1 - k), z)
        for w, s in (('peanut', 'PEANUT BUTTER'), ('whistles', 'WHISTLES'), ('dolls', 'DOLLS')):
            if t > T(2, w) - .1: lab = s
        t > T(2, 'peanut') - .1 and tag(h, 26, lab, 'JACKIE COOGAN', AMBER)
    elif t < POPE:
        im = B('circus'); im = bob(im, t, (390, 180, 640, 350), 30, 1.5, 7); src = im.copy(); q = round(1.5 * math.sin(t * 5)); im.paste(src.crop((360, 155, 415, 220)), (360 + q, 155), oval(55, 65)); a = T(3, 'bring') - .2; cam = drift(t, CIRC, a, (1.0, 320, 180), (1.2, 330, 190)) if t < a else drift(t, a, POPE, (1.8, 390, 215), (2.1, 300, 265)); tag(h, 26, 'ENTRY', '2 TINS OF CONDENSED MILK', AMBER) if t > T(3, 'two') - .1 else tag(h, 26, 'CIRCUS', 'FOR REFUGEES', AMBER) if t < a else None
    elif t < FLU: im = lit(B('priest'), (.95, .95, 1.), (180, 90, 50, '#ffb55e', .3 + flick(t))); cam = drift(t, POPE, FLU, (1.0, 320, 180), (1.15, 300, 178)); tag(h, 26, 'AN AUDIENCE WITH THE POPE', 'THIS IS NOT THE POPE', AMBER)
    elif t < EARN: im = paper(t, FLU); cam = drift(t, FLU, EARN, (1.02, 320, 180), (1.15, 320, 160)); hot = PINK
    elif t < SPENT:
        im = vault(t); k = ease(t, EARN + .3, T(4, 'dollars')); [stack(im, 318 + x, 236, max(0, 22 * k - 4 * j), 24, 5) for j, x in enumerate((0, -20, 20))]; pig(im, 'glee', 420, 298, .95, t); shower(im, t, EARN + .3, 318, 20, 220, 20, 60); cam = drift(t, EARN, SPENT, (1.2, 330, 200), (1.35, 340, 210)); tag(h, 26, '$3 MILLION TO $4 MILLION', None, AMBER) if t > T(4, 'three') - .1 else None
    elif t < MUM: im = vault(t, .15); a = T(4, 'spent') - .2; pig(im, 'shock' if t < a else 'upside', 318, 236, .8, t); cam = drift(t, SPENT, MUM, (1.7, 318, 210), (2.1, 318, 215)); stamp(h, 470, 90, 'SPENT', CORAL, t, a + .1, 6, 'xl')
    elif t < STEP: im = vault(t, .15); flow(im, t, MUM, MUM + 1.6, (318, 200), (600, 200), 14, 70, 6); pig(im, 'shock', 318, 236, .8, t); cam = drift(t, MUM, STEP, (1.25, 380, 200), (1.35, 390, 205))
    elif t < LAW:
        im = back(COURT).copy(); cam = drift(t, STEP, SUED, (1.6, 320, 170), (2., 320, 160)) if t < SUED else drift(t, SUED, LAW, (1.05, 320, 180), (1.25, 320, 185)); hot = PINK if t < SUED else AMBER
        if t < SUED: tag(h, 26, 'STEPFATHER, FOR THE DEFENCE', None, CORAL)
        else:
            a = T(6, 'hundred') - .3; q = ease(t, a, a + .5); card(h, 140, 60, 500, 168, None, AMBER); text(h, 160, 86, 'EARNED', 's', CREAM, 'lm', 0); d = ImageDraw.Draw(h); d.rectangle((230, 74, 480, 98), fill=AMBER); text(h, 240, 86, '$3 TO 4 MILLION', 'm', INK, 'lm', 0); text(h, 160, 130, 'GOT', 's', CREAM, 'lm', 0); q and d.rectangle((230, 118, 230 + 9 * q, 142), fill=CORAL); q > .8 and text(h, 252, 130, '$126,000', 'l', CORAL, 'lm', 0)
    elif t < FIFT: im = vault(t); a = T(7, 'locked') - .1; pig(im, 'hope' if t < a else 'lock', 318, 236, .85, t); cam = drift(t, LAW, FIFT, (1.5, 318, 200), (1.9, 318, 212)); tag(h, 26, 'CALIFORNIA', '1939', AMBER) if t < a else tag(h, 26, 'LOCKED', 'UNTIL THEY GROW UP', MINT)
    elif t < KNOWN: im = vault(t, .1); pig(im, 'lock', 318, 236, .85, t); cam = (1.5 + .02 * (t - FIFT), 318, 205); d = ImageDraw.Draw(h); a = T(7, 'fifteen') - .1; k = ease(t, a, a + .4); [d.rectangle((120 + 20 * i, 60, 136 + 20 * i, 92), fill=MINT if i < 3 * k - .01 else '#3a4a7c') for i in range(20)]; k > .5 and text(h, 320, 114, '15% FOR THE CHILD', 'l', MINT)
    elif t < STILL: im = shop(t); stand(im, PAIL, 330, 262, .95); cam = drift(t, KNOWN, STILL, (1.6, 350, 210), (2.1, 335, 225)); a = T(8, "can't") - .1; tag(h, 26, 'THE COOGAN LAW', None, MINT) if t < a else None; stamp(h, 455, 100, 'SOLD OUT', CORAL, t, a + .2, 6, 'l')
    else: im = vault(t); pig(im, 'lock', 318, 236, .9, t); cam = drift(t, STILL, S.duration, (2., 318, 212), (2.3, 318, 214)); tag(h, 26, 'STILL AVAILABLE', None, MINT)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
