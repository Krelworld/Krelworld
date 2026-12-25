from common import *
S = Script(EP / 'c9', TAKE, gaps=[.6, .6, .7, .7], lead=.6, tail=2.6, maxgap=.26); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
TOLD, AMB, PUT, IVE, ASKED, SAID_, IDONT = A(0, 'she', 1), A(0, 'her'), A(1), A(1, "i've"), A(2), A(2, 'she'), A(2, 'i')
SO, GG, BRO, MALLR, QUE, IF, EITHER, OR = A(3), A(3, 'a'), A(3, 'a', 2), A(3, 'a', 3), A(3, 'and'), A(4), A(4, 'you', 1), A(4, 'or')
CUTS = [0, TOLD, AMB, PUT, IVE, ASKED, SAID_, IDONT, SO, GG, BRO, MALLR, QUE, IF, EITHER, OR]
def scene(t):
    h = hud(); hot = AMBER
    if t < TOLD: im = void(t, GO); cam = drift(t, 0, TOLD, (1.0, 320, 180), (1.05, 320, 180)); fact(h, t, 20, T(0) - .1, 'NEXT'); t > T(0, 'she') - .1 and big(h, 140, '?', GO, 'huge'); t > T(0, 'what') - .1 and big(h, 206, 'WHAT COMES NEXT', CREAM, 'big')
    elif t < AMB: im = void(t, '#ffd98a'); item(im, DIPLOMA, 320, 300, 2.4, -6 + 3 * math.sin(t * 1.6)); cam = drift(t, TOLD, AMB, (1.0, 320, 185), (1.1, 320, 195)); fact(h, t, 20, 0, 'NEXT'); said(h, 'AS SHE TOLD TIME'); lab(h, 'COLLEGE?', 'NOT SURE ABOUT', AMBER, 320) if t > T(0, "isn't") - .1 else None
    elif t < PUT: im = void(t, PINK); confetti(im, t, 40); pig(im, 'cheer', 320, 300, 2.4, t); cam = drift(t, AMB, PUT, (1.0, 320, 185), (1.1, 320, 192)); fact(h, t, 20, 0, 'NEXT'); lab(h, 'TO HAVE FUN', 'HER BIGGEST AMBITION:', GO) if t > T(0, 'is') - .1 else lab(h, 'HER BIGGEST AMBITION', None, GO)
    elif t < IVE: im = lounge(t, 1.1, '#ffe9a8'); cam = drift(t, PUT, IVE, (1.1, 340, 170), (1.2, 360, 165)); fact(h, t, 20, 0, 'NEXT'); lab(h, 'SHE PUT IT LIKE THIS', None, AMBER, 300, 240)
    elif t < ASKED: im = void(t, PINK); cam = drift(t, IVE, ASKED, (1.0, 320, 180), (1.05, 320, 180)); fact(h, t, 20, 0, 'NEXT'); said(h, 'HER WORDS, TO TIME'); lines(h, 84, [(T(1, "i've") - .1, "I'VE GOTTEN TO SEE WHAT"), (T(1, 'building') - .1, 'BUILDING A BRAND IS LIKE,'), (T(1, 'and') - .1, 'AND WHAT BEING ON'), (T(1, 'a', 1) - .1, 'A NETFLIX SHOW IS LIKE,'), (T(1, 'and', 1) - .1, "AND THERE'S JUST"), (T(1, 'so') - .1, 'SO MANY OPTIONS.')], t, CREAM, 'l', 34)
    elif t < SAID_: im = aisle(t, .8); cam = drift(t, ASKED, SAID_, (1.0, 320, 180), (1.2, 325, 190)); fact(h, t, 20, 0, 'NEXT'); lab(h, 'THE HARDEST PART', 'OF THE JOB?', AMBER)
    elif t < IDONT: im = aisle(t, .8); cam = drift(t, SAID_, IDONT, (1.2, 325, 190), (1.3, 328, 195)); fact(h, t, 20, 0, 'NEXT'); stamp(h, 320, 150, "THERE ISN'T ONE", GO, t, T(2, 'there') - .05, -4, 'xl')
    elif t < SO: im = void(t, GO); cam = drift(t, IDONT, SO, (1.0, 320, 180), (1.05, 320, 180)); fact(h, t, 20, 0, 'NEXT'); said(h, 'HER WORDS, TO TIME'); lines(h, 130, [(T(2, 'i') - .1, "I DON'T EVEN"), (T(2, 'consider') - .1, 'CONSIDER IT A JOB.')], t, CREAM, 'xl', 46)
    elif t < GG: im = void(t); pig(im, 'stand', 320, 290, 2.6, t); cam = drift(t, SO, GG, (1.0, 320, 185), (1.05, 320, 188)); lab(h, 'SO.', None, AMBER, 320)
    elif t < BRO: im = darkroom(t); cam = drift(t, GG, BRO, (1.2, 320, 178), (1.4, 330, 172)); lab(h, 'A DARKROOM', 'A GREAT-GRANDFATHER WITH', AMBER, 320)
    elif t < MALLR: im = street(t); item(im, CAMERA, 380, 268, 1.5, 0); cam = drift(t, BRO, MALLR, (1.2, 330, 205), (1.4, 350, 215)); lab(h, 'AN IDEA', 'A BROTHER WITH', AMBER, 320)
    elif t < QUE: im = mall(t); cam = drift(t, MALLR, QUE, (1.4, 320, 220), (1.0, 320, 180)); lab(h, 'FULL BY SEVEN', 'A MALL THAT WAS', AMBER, 320)
    elif t < IF: im = void(t, '#ffb060'); item(im, QUES, 270, 290, 2.8, 2 * math.sin(t * 2)); k = ease(t, T(3, 'with', 2) - .1, T(3, 'with', 2) + .15); k and item(im, MILK, 420, 290 - 12 * (1 - k), 2.6, -2 * math.sin(t * 2)); cam = drift(t, QUE, IF, (1.0, 320, 185), (1.1, 330, 192)); lab(h, 'AND A QUESADILLA', None, AMBER, 320) if not k else lab(h, 'AND A QUESADILLA', 'WITH A CHOCOLATE MILK', AMBER, 320)
    elif t < EITHER: im = void(t, GO); cam = drift(t, IF, EITHER, (1.0, 320, 180), (1.05, 320, 180)); big(h, 130, '20', GO, 'huge'); big(h, 196, 'OUT OF 20?', CREAM, 'big')
    elif t < OR: im = void(t, PINK); cam = drift(t, EITHER, OR, (1.0, 320, 180), (1.05, 320, 180)); t > T(4, 'fourteen') - .2 and big(h, 130, '14', PINK, 'huge'); big(h, 196, 'YOU ARE EITHER', CREAM, 'big')
    else: im = lounge(t, 1.2, '#ffc8e6'); pig(im, 'sat', 196, 262, 1.7, t); cam = drift(t, OR, S.duration, (1.1, 320, 185), (1.45, 250, 215)); lab(h, 'SOMEBODY WHO IS', 'OR YOU LIVE WITH', GO, 440) if t < T(4, end=True) + .5 else lab(h, 'SOURCES', 'IN THE DESCRIPTION:', MINT, 440)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
