from common import *
S = Script(EP / 'c5', TAKE, gaps=[.6, .6, .6], lead=.4, tail=1.1, maxgap=.26); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
TOLD, LAUNCHED, BOARD, YOUNG = A(0, 'she'), A(0, 'it'), A(0, 'and'), A(0, 'the', 1)
FOURT, MEANT, FIRSTH, EXP, BY7, OVER, QUE, SOLD = A(1), A(1, 'it'), A(1, 'the', 2), A(1, 'her'), A(1, 'by'), A(1, 'with'), A(1, 'and'), A(1, 'the', 6)
FIFT, ONE, COMP, ANOTHER, MRB = A(2), A(2, 'one'), A(2, 'the'), A(2, 'another'), A(2, 'an')
MET, BEFORE, FATHER, LIVE, COMPQ, ANS = A(3), A(3, 'before'), A(3, 'her'), A(3, 'the', 1), A(3, 'the', 3), A(3, 'the', 4)
CUTS = [0, TOLD, LAUNCHED, BOARD, YOUNG, FOURT, MEANT, FIRSTH, EXP, BY7, OVER, QUE, SOLD, FIFT, ONE, COMP, ANOTHER, MRB, MET, BEFORE, FATHER, LIVE, COMPQ, ANS]
FOUR = ['CLEANSER', 'MIST', 'MOISTURISER', 'SUNSCREEN']
def empty(t, k=.7): return lit(B('mall'), (k, k, 1.05 * k), (318, 220, 90, '#9adcff', .2))
def scene(t):
    h = hud(); hot = AMBER
    if t < TOLD: im = void(t, SKY); item(im, PUMP, 320, 300, 2.6, 3 * math.sin(t * 2)); twinkle(im, t, 250, 110, 390, 290, 9); cam = drift(t, 0, TOLD, (1.0, 320, 185), (1.12, 320, 195)); fact(h, t, 13, T(0) - .1, 'SKINCARE'); lab(h, 'SKINCARE', 'THE FIRST PRODUCT', AMBER) if t > T(0, 'first') - .1 else None
    elif t < LAUNCHED: im = void(t, PINK); cam = drift(t, TOLD, LAUNCHED, (1.0, 320, 180), (1.05, 320, 180)); fact(h, t, 13, 0, 'SKINCARE'); said(h, 'AS SHE TOLD TEEN VOGUE'); t > T(0, 'since') - .2 and (big(h, 130, '13', PINK, 'huge'), big(h, 196, 'YEARS OLD', CREAM, 'big'), note(h, 226, 'THINKING ABOUT A COMPANY SINCE'))
    elif t < BOARD:
        im = frost(stage(t), .75); a = T(0, 'four') - .15
        for i in range(4): k = ease(t, a + .16 * i, a + .16 * i + .2); k and (item(im, PUMP, 170 + 100 * i, 262 - 12 * (1 - k), 1.5), text(h, 170 + 100 * i, 280, FOUR[i], 's', CREAM, 'mm', 2))
        cam = drift(t, LAUNCHED, BOARD, (1.0, 320, 180), (1.08, 320, 186)); fact(h, t, 13, 0, 'SKINCARE'); lab(h, 'SEPTEMBER 2025', 'LAUNCHED', AMBER) if t < a else lab(h, '4 PRODUCTS', 'SEPTEMBER 2025', AMBER)
    elif t < YOUNG: im = school(t); cam = drift(t, BOARD, YOUNG, (1.0, 320, 180), (1.25, 320, 205)); fact(h, t, 13, 0, 'SKINCARE'); lab(h, 'AN ADVISORY BOARD', 'OF YOUNG PEOPLE', AMBER)
    elif t < FOURT: im = void(t, GO); cam = drift(t, YOUNG, FOURT, (1.0, 320, 180), (1.05, 320, 180)); fact(h, t, 13, 0, 'SKINCARE'); t > T(0, 'nine') - .2 and big(h, 130, '9', GO, 'huge'); big(h, 196, 'THE YOUNGEST ADVISER', CREAM, 'big'); note(h, 226, 'THE BOARD RUNS FROM 9 TO 19')
    elif t < MEANT: im = empty(t); cam = drift(t, FOURT, MEANT, (1.0, 320, 180), (1.15, 320, 190)); fact(h, t, 14, T(1) - .1, 'THE MALL'); lab(h, 'NEW JERSEY', 'THE LAUNCH: A MALL IN', AMBER) if t > T(1, 'launch') - .1 else None
    elif t < FIRSTH:
        im = frost(empty(t), .6); cam = drift(t, MEANT, FIRSTH, (1.15, 320, 190), (1.2, 320, 192)); fact(h, t, 14, 0, 'THE MALL'); plate(h, 110, 110, 530, 210, AMBER); text(h, 320, 128, 'THE PLAN', 'm', CREAM, 'mm', 0); text(h, 160, 160, '6 A.M.', 'l', GO, 'mm', 2)
        q = ease(t, T(1, 'six') - .1, T(1, 'night')); meter(h, 204, 154, 232, q, GO, 12); q > .95 and text(h, 484, 160, '10 P.M.', 'l', GO, 'mm', 2); text(h, 320, 192, 'SIXTEEN HOURS', 's', '#b8c4ea', 'mm', 0)
    elif t < EXP: im = void(t, '#ffd98a'); item(im, SWEAT, 430, 290, 2.6, 3 * math.sin(t * 2)) if t > T(1, 'or') - .1 else None; cam = drift(t, FIRSTH, EXP, (1.0, 320, 185), (1.06, 320, 188)); fact(h, t, 14, 0, 'THE MALL'); big(h, 150, '100', GO, 'huge', 220); text(h, 220, 214, 'THE FIRST IN THE QUEUE', 'm', CREAM, 'mm', 2); lab(h, 'A MEETING', 'WERE PROMISED', AMBER) if t < T(1, 'or') - .1 else lab(h, 'OR A SWEATSHIRT', 'A MEETING,', AMBER)
    elif t < BY7: im = empty(t, .8); cam = drift(t, EXP, BY7, (1.2, 320, 180), (1.3, 320, 180)); fact(h, t, 14, 0, 'THE MALL'); said(h, 'HER FATHER'); t > T(1, 'few') - .15 and (card(h, 200, 92, 440, 156, None, AMBER), text(h, 320, 110, 'EXPECTED', 's', CREAM, outline=0), text(h, 320, 134, 'A FEW THOUSAND', 'l', AMBER, outline=0))
    elif t < OVER: im = mall(t); cam = drift(t, BY7, OVER, (1.4, 320, 220), (1.0, 320, 180)); fact(h, t, 14, 0, 'THE MALL'); lab(h, '7 A.M.', None, AMBER); stamp(h, 320, 150, 'FULL', CORAL, t, T(1, 'full') - .08, -5, 'huge')
    elif t < QUE: im = frost(hallway(t), .8); cam = drift(t, OVER, QUE, (1.0, 320, 180), (1.12, 320, 176)); fact(h, t, 14, 0, 'THE MALL'); number(h, t, OVER + .1, T(1, 'thousand', 1) + .2, 10000, 'MORE, IN AN OVERFLOW HALL', SKY, None, 120, '{:,.0f}')
    elif t < SOLD: im = frost(mall(t), .5); cam = drift(t, QUE, SOLD, (1.6, 320, 240), (1.8, 320, 245)); fact(h, t, 14, 0, 'THE MALL'); number(h, t, QUE + .1, T(1, 'thousand', 2) + .2, 2000, 'QUEUING AT THE SHOP', PINK, None, 120, '{:,.0f}')
    elif t < FIFT: im = void(t, SKY); item(im, PUMP, 320, 300, 2.6, 0); cam = drift(t, SOLD, FIFT, (1.0, 320, 185), (1.1, 320, 192)); fact(h, t, 14, 0, 'THE MALL'); stamp(h, 320, 190, 'SOLD OUT', CORAL, t, T(1, 'sold') - .05, 6, 'huge'); lab(h, 'WITHIN THE HOUR', None, AMBER) if t > T(1, 'within') - .1 else None
    elif t < ONE: im = frost(mall(t), .45); cam = drift(t, FIFT, ONE, (1.0, 320, 180), (1.08, 320, 180)); fact(h, t, 15, T(2) - .1, 'HOW MANY?'); t > T(2, 'nobody') - .1 and big(h, 150, '?', GO, 'huge'); t > T(2, 'how') - .1 and big(h, 216, 'HOW MANY CAME', CREAM, 'big')
    elif t < MRB:
        im = frost(mall(t), .3); cam = drift(t, ONE, MRB, (1.0, 320, 180), (1.06, 320, 176)); fact(h, t, 15, 0, 'HOW MANY?'); plate(h, 104, 52, 536, 284, AMBER)
        text(h, 122, 70, 'ONE REPORT: MORE THAN 30,000', 'm', AMBER, 'lm', 0); dots(h, t, ONE + .3, 60, AMBER, 122, 82, 56)
        if t > COMP: text(h, 122, 118, 'THE COMPANY: MORE THAN 80,000', 'm', PINK, 'lm', 0); dots(h, t, COMP + .3, 160, PINK, 122, 130, 56)
        if t > ANOTHER: text(h, 122, 176, 'ANOTHER REPORT: 87,000', 'm', SKY, 'lm', 0); dots(h, t, ANOTHER + .3, 174, SKY, 122, 188, 56)
        text(h, 320, 268, 'ONE DOT IS 500 PEOPLE', 's', '#b8c4ea', 'mm', 0)
    elif t < MET: im = frost(stage(t), .5); cam = drift(t, MRB, MET, (1.0, 320, 180), (1.1, 320, 185)); fact(h, t, 15, 0, 'HOW MANY?'); number(h, t, MRB + .2, T(2, 'thousand', 3) + .1, 10000, 'FOR MRBEAST, AT THE SAME MALL', CREAM, 'ACCORDING TO THE COMPANY', 120, '{:,.0f}')
    elif t < BEFORE: im = frost(mall(t), .5); cam = drift(t, MET, BEFORE, (1.2, 320, 200), (1.3, 320, 205)); number(h, t, MET + .2, T(3, 'hundred') + .2, 500, 'FANS MET', GO, 'BY HER OWN COUNT (TEEN VOGUE)')
    elif t < FATHER: im = police(mall(t, .85), t); cam = drift(t, BEFORE, FATHER, (1.15, 320, 190), (1.35, 320, 205)); lab(h, 'STATE POLICE', None, CORAL, 320) if t < T(3, 'shut') - .1 else lab(h, 'SHUT IT DOWN', 'STATE POLICE', CORAL, 320)
    elif t < LIVE: im = void(t, GO); cam = drift(t, FATHER, LIVE, (1.0, 320, 180), (1.05, 320, 180)); said(h, "HER FATHER'S WORDS, AFTERWARDS"); lines(h, 130, [(T(3, 'we') - .1, 'WE ARE STILL NUMB'), (T(3, 'from') - .1, 'FROM GRATITUDE.')], t, CREAM, 'xl', 46)
    elif t < COMPQ: im = frost(lounge(t, 1.2, '#ff8a8a'), .55); cam = drift(t, LIVE, COMPQ, (1.3, 420, 150), (1.4, 425, 146)); said(h, "THE LIVE STREAM'S TITLE"); lines(h, 130, [(T(3, 'scariest') - .25, 'THE SCARIEST DAY'), (T(3, 'of', 1) - .1, 'OF MY LIFE!')], t, CORAL, 'xl', 46)
    elif t < ANS: im = void(t, '#9fb0e8'); pig(im, 'stand', 320, 290, 2.4, t); cam = drift(t, COMPQ, ANS, (1.0, 320, 185), (1.08, 320, 190)); lab(h, 'WHAT DO YOU WISH YOU HAD BEEN TOLD?', 'THE COMPANY WAS ASKED, LATER:', AMBER, 320)
    else: im = frost(mall(t), .4); cam = drift(t, ANS, S.duration, (1.0, 320, 180), (1.1, 320, 185)); said(h, "THE COMPANY'S ANSWER"); lines(h, 96, [(T(3, "don't") - .1, "DON'T UNDERESTIMATE"), (T(3, 'how') - .1, 'HOW MANY PEOPLE'), (T(3, 'want') - .1, 'WANT TO COME OUT,'), (T(3, 'to', 1) - .1, 'TO BE PART OF AN EVENT'), (T(3, 'in') - .1, 'IN REAL LIFE.')], t, CREAM, 'l', 36)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
