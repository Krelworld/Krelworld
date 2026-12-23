from common import *
S = Script(EP / 'c6', TAKE, gaps=[.5, .5, .5, .45, .55], lead=.35, tail=.8, maxgap=.2, cast={4: [('phone', .35)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
CANT, SHOP, LIVE, WAYS, FATH, APP, PAID, BORN, YEARS, PAY, KNEW, ASK, WHO, POW, WELL, KNOW, MERC, VEL, FORTY, PHONE_, NOCAT, POOR, OWNED, TOLD, DEAD, RIGHT, WRONG, SAME = A(0, 'and'), A(1), A(1, 'without'), A(1, 'and'), A(1, 'your'), A(1, 'or', 0), A(1, 'or', 1), A(2), A(2, 'you'), A(2, 'so'), A(2, 'and'), A(3), A(3, "who's"), A(3, 'selling'), A(3, 'and', 0), A(3, 'and', 1), A(3, "he's"), A(3, 'he'), A(3, "he's", 1), T('phone') - .15, A(4), A(4, 'he', 1), A(4, 'his'), A(4, 'that'), A(4, 'and'), A(5), A(5, 'and'), A(5, 'and', 1)
CUTS = [0, CANT, SHOP, LIVE, WAYS, BORN, YEARS, PAY, KNEW, ASK, WHO, WELL, KNOW, MERC, FORTY, PHONE_, NOCAT, POOR, OWNED, TOLD, DEAD, RIGHT, WRONG, SAME]
def shop(t): return lit(B('mercer'), (.95, .95, 1.), (340, 60, 90, '#ffb55e', .3 + flick(t)), (415, 215, 70, '#ffb55e', .3 + flick(t, 2)))
def hill(t, puss=1.): im = B('legend'); puss > 0 and cat(im, 'sit', 262, 292, 1.05 * puss, t); motes(im, t, 18, '#ffe9b8', 60, 320); return im
def door(t): im = B('door'); return lit(im, (.92, .92, 1.), (515, 240, 90, '#ffb55e', .35 + flick(t)))
def scene(t):
    h = hud(); hot = AMBER
    if t < CANT: im = void(t, '#ffb03c'); you(im, 'polite', 230, 306, 1.5, t); item(im, PURSE, 430, 292, 2.8); cam = drift(t, 0, CANT, (1.0, 320, 185), (1.12, 330, 190)); tag(h, 26, 'MONEY: SOME', None, MINT)
    elif t < SHOP: im = door(t); you(im, 'polite', 330, 340, 1., t); cam = drift(t, CANT, SHOP, (1.2, 380, 210), (1.6, 420, 225))
    elif t < LIVE: im = shop(t); cam = drift(t, SHOP, LIVE, (1.0, 320, 180), (1.25, 300, 190)); tag(h, 26, 'THE FREEDOM OF THE CITY', None, AMBER) if t > T(1, 'freedom') - .1 else None
    elif t < WAYS: im = lit(B('gate'), (.97, .97, 1.), (320, 150, 130, '#ffd9a0', .2)); you(im, 'polite', 320, 334, .75, t); cam = drift(t, LIVE, WAYS, (1.6, 320, 240), (1.3, 320, 215)); stamp(h, 320, 66, 'NOT FOR LONG', CORAL, t, T(1, 'long') - .1, -3, 'xl')
    elif t < BORN:
        im = sheet(100, 16, 540, 420); cam = drift(t, WAYS, BORN, (1.0, 320, 180), (1.07, 320, 174)); text(im, 130, 56, 'THREE WAYS IN', 'xl', '#3a2a1c', 'lm', 0); [t > a + .05 and text(im, 130, 116 + 52 * k, f'{k + 1}. {s}', 'xl', '#7a1f1f', 'lm', 0) for k, (a, s) in enumerate(((FATH, 'YOUR FATHER'), (APP, 'AN APPRENTICESHIP'), (PAID, 'MONEY')))]; band(h)
    elif t < PAY:
        im = sheet(100, 16, 540, 420); cam = drift(t, BORN, PAY, (1.07, 320, 174), (1.12, 320, 170)); d = ImageDraw.Draw(im); text(im, 130, 56, 'THREE WAYS IN', 'xl', '#3a2a1c', 'lm', 0); [text(im, 130, 116 + 52 * k, f'{k + 1}. {s}', 'xl', '#7a1f1f', 'lm', 0) for k, s in enumerate(('YOUR FATHER', 'AN APPRENTICESHIP', 'MONEY'))]
        for a, y, x1 in ((T(2, 'born') - .2, 116, 330), (T(2, 'years') - .2, 168, 440)): k = ease(t, a, a + .3); k > 0 and d.line((124, y + 1, mix(124, x1, k), y + 1), fill='#d8402a', width=5)
        band(h)
    elif t < KNEW: im = void(t, '#ffb03c'); item(im, PURSE, 320, 290 + 6 * math.sin(t * 3), 3.4 - 1.1 * ease(t, PAY + .4, KNEW)); cam = (1.05, 320, 185); tag(h, 26, 'SO, MONEY', None, AMBER)
    elif t < ASK: im = shop(t); you(im, 'polite', 270, 338, 1.05, t); cam = drift(t, KNEW, ASK, (1.4, 350, 215), (1.6, 380, 215))
    elif t < WHO: im = void(t); phone(im, 'hmm', 320, 292, 1.7, t); cam = drift(t, ASK, WHO, (1.2, 320, 195), (1.35, 320, 200))
    elif t < WELL: im = lit(B('london'), (1., 1., 1.), (380, 170, 90, '#ffb55e', .25 + flick(t))) if t < POW else shop(t); cam = drift(t, WHO, POW, (1.1, 320, 185), (1.5, 260, 200)) if t < POW else drift(t, POW, WELL, (2.0, 260, 165), (1.6, 260, 180))
    elif t < KNOW: im = void(t); phone(im, 'hmm', 320, 292, 1.7, t); cam = drift(t, WELL, KNOW, (1.4, 320, 200), (1.6, 320, 202))
    elif t < MERC: im = void(t); phone(im, 'beam', 320, 292, 1.7, t); cam = drift(t, KNOW, MERC, (1.5, 320, 202), (1.6, 320, 202)); tag(h, 26, 'IT KNOWS', None, MINT)
    elif t < FORTY: im = shop(t); cam = drift(t, MERC, FORTY, (1.0, 320, 180), (1.7, 440, 190)); t > T(3, 'silk') - .1 and tag(h, 26, 'SILK AND VELVET', None, AMBER)
    elif t < PHONE_: im = shop(t); cam = drift(t, FORTY, PHONE_, (2.0, 540, 180), (2.7, 552, 160)); a = T(3, 'richard') - .1; t > a and tag(h, 26, 'RICHARD WHITTINGTON', 'MERCER OF LONDON', AMBER, 220)
    elif t < NOCAT: im = void(t); phone(im, 'talk', 250, 292, 1.6, t, True); a = T('phone', 'cat') - .15; t > a and cat(im, 'sit', 430, 292, 1.9 * (.6 + .4 * ease(t, a, a + .15)), t); cam = drift(t, PHONE_, NOCAT, (1.1, 330, 190), (1.3, 335, 200)); hot = MINT
    elif t < POOR: k = 1 - ease(t, T(4, 'cat') - .05, T(4, 'cat') + .2); im = hill(t, k); cam = drift(t, NOCAT, POOR, (1.5, 230, 230), (1.7, 230, 235)); stamp(h, 440, 80, 'NO CAT', CORAL, t, T(4, 'cat') - .05, 5, 'xl')
    elif t < OWNED: im = hill(t, 0); cam = drift(t, POOR, OWNED, (2.0, 200, 215), (2.4, 192, 200)); stamp(h, 440, 80, 'NOT POOR', CORAL, t, T(4, 'poor') - .05, 5, 'xl')
    elif t < TOLD: im = lit(B('study'), (.95, .95, 1.), (85, 240, 90, '#ff9a3c', .35 + flick(t))); cam = drift(t, OWNED, TOLD, (1.1, 300, 185), (1.3, 250, 200)); tag(h, 26, "HIS FATHER'S LAND", None, AMBER)
    elif t < RIGHT:
        im = hill(t, 1); cam = drift(t, TOLD, RIGHT, (1.0, 320, 180), (1.2, 290, 195)); d = ImageDraw.Draw(h); a = DEAD + .4; k = ease(t, a, T(4, 'eighty-two') + .2 if t < a + 9 else a + 1); d.line((90, 60, 510, 60), fill='#5a3a14', width=7); d.line((90, 60, 510, 60), fill=CREAM, width=3)
        text(h, 510, 38, '1605', 'l', AMBER); text(h, 510, 80, 'THE STORY', 's', CREAM)
        if t > DEAD: text(h, 90, 38, '1423', 'l', CORAL); text(h, 90, 80, 'HE DIES', 's', CREAM); text(h, 300, 38, f'{round(182 * k)} YEARS', 'l', CREAM)
    elif t < WRONG: im = shop(t); phone(im, 'beam', 250, 338, 1.1, t); cam = drift(t, RIGHT, WRONG, (1.2, 380, 200), (1.45, 430, 205)); stamp(h, 320, 60, 'RIGHT', MINT, t, T(5, 'right') - .05, -4, 'xl')
    elif t < SAME: im = hill(t, 1); phone(im, 'beam', 350, 296, .9, t); cam = drift(t, WRONG, SAME, (1.5, 290, 230), (1.7, 295, 235)); stamp(h, 320, 60, 'WRONG', CORAL, t, T(5, 'wrong') - .05, -4, 'xl')
    else: im = void(t); phone(im, 'crown', 320, 292, 1.7, t); cam = drift(t, SAME, S.duration, (1.2, 320, 195), (1.55, 320, 203)); tag(h, 26, 'SAME VOICE', None, CORAL)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
