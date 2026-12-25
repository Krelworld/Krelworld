from common import *
S = Script(EP / 'c9', TAKE, gaps=[.6, .6, .6, .7], lead=.4, tail=2.6, maxgap=.26); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
HAS, SAID, THEC, ITN, HEN, CALLS = A(0, 'he', 1), A(1), A(1, 'the'), A(1, 'it'), A(1, 'he', 1), A(1, 'he', 2)
P2, HAVE, YOUR, JUST = A(2), A(2, 'have'), A(2, 'your'), A(2, 'just')
SO, A1, A2, A3, IF, ITM, P4 = A(3), A(3, 'a'), A(3, 'a', 1), A(3, 'and'), A(3, 'if'), A(3, 'it'), A(4)
CUTS = [0, HAS, SAID, THEC, ITN, HEN, CALLS, P2, HAVE, YOUR, JUST, SO, A1, A2, A3, IF, ITM, P4]
def scene(t):
    h = hud(); hot = AMBER
    if t < HAS: im = studio(t); cam = drift(t, 0, HAS, (1.0, 320, 180), (1.15, 300, 190)); fact(h, t, 20, T(0) - .1, 'RETIRE?'); lab(h, 'WHEN WILL HE RETIRE?', 'PEOPLE ASK:', AMBER) if t > T(0, 'people') - .1 else None
    elif t < SAID: im = void(t, GO); cam = drift(t, HAS, SAID, (1.0, 320, 180), (1.06, 320, 180)); fact(h, t, 20, 0, 'RETIRE?'); said(h, 'HIS WORDS, 2019'); quote(h, 74, [(T(0, 'retire', 1) - .1, 'RETIRE?'), (T(0, 'retire', 2) - .1, 'RETIRE FROM WHAT?'), (T(0, 'fun') - .1, 'FUN?  GOOD MONEY?'), (T(0, 'kids') - .1, "KIDS SAYING I'M THE COOLEST"), (T(0, 'thing') - .1, 'THING IN THE WORLD?')], t, CREAM, 'l', 38)
    elif t < THEC: im = studio(t); pig(im, 'stand', 110, 262, 1.3, t); cam = drift(t, SAID, THEC, (1.4, 160, 200), (1.5, 160, 205)); fact(h, t, 20, 0, 'RETIRE?'); lab(h, '2019', 'HE SAID THAT IN', AMBER, 420)
    elif t < ITN: im = frost(lounge(t), .5); cam = drift(t, THEC, ITN, (1.25, 400, 150), (1.3, 405, 148)); fact(h, t, 20, 0, 'RETIRE?'); number(h, t, THEC + .2, T(1, 'million') + .1, 322, 'MILLION VIEWS', SKY, 'IN 2019')
    elif t < HEN: im = frost(lounge(t), .5); cam = drift(t, ITN, HEN, (1.3, 405, 148), (1.36, 408, 146)); fact(h, t, 20, 0, 'RETIRE?'); number(h, t, ITN + .2, T(1, 'billion') + .1, 3.5, 'BILLION VIEWS', GO, 'IN DECEMBER 2026', 120, '{:.1f}')
    elif t < CALLS: im = studio(t); pig(im, 'jump', 110, 262, 1.3, t); cam = drift(t, HEN, CALLS, (1.4, 160, 200), (1.5, 160, 205)); fact(h, t, 20, 0, 'RETIRE?'); stamp(h, 400, 120, 'NOT RETIRED', MINT, t, T(1, 'not') - .05, -5, 'xl')
    elif t < P2: im = studio(t); pig(im, 'strum', 110, 262, 1.3, t); notes(im, t, 150, 190, 6); cam = drift(t, CALLS, P2, (1.5, 160, 205), (1.3, 200, 195)); fact(h, t, 20, 0, 'RETIRE?'); said(h, 'HE TOLD FOX 13, 2020'); quote(h, 70, [(T(1, 'the', 1) - .1, 'THE GREATEST JOB IN THE WORLD.'), (T(1, "that's") - .1, "THAT'S WHAT I THINK.")], t, CREAM, 'm', 28)
    elif t < HAVE: im = lounge(t, 1., '#ffe2a8'); cam = drift(t, P2, HAVE, (1.0, 320, 180), (1.12, 320, 190)); lab(h, 'FOR THE ADULTS IN THE ROOM', 'ONE PIECE OF ADVICE,', AMBER, 250)
    elif t < YOUR: im = void(t, GO); twinkle(im, t, 120, 80, 520, 260, 14, 2); cam = drift(t, HAVE, YOUR, (1.0, 320, 180), (1.05, 320, 180)); said(h); t > T(2, 'have') - .1 and big(h, 150, 'HAVE FUN.', GO, 'huge')
    elif t < JUST: im = lounge(t, 1.1, '#ffe2a8'); notes(im, t, 460, 120, 7, '#fff2b0', 80, 120); cam = drift(t, YOUR, JUST, (1.12, 320, 190), (1.2, 320, 195)); said(h); quote(h, 190, [(YOUR, 'YOUR KIDS WILL REMEMBER'), (T(2, 'these') - .1, 'THESE MOMENTS.')], t)
    elif t < SO: im = lounge(t, 1.2, '#ffe2a8'); pig(im, 'cheer', 196, 262, 1.7, t); notes(im, t, 460, 120, 7, '#fff2b0', 80, 120); cam = drift(t, JUST, SO, (1.2, 300, 200), (1.3, 280, 205)); said(h); quote(h, 60, [(JUST, 'JUST HAVE FUN,'), (T(2, 'and') - .1, 'AND BE A LITTLE SILLY.')], t)
    elif t < A1: im = void(t, GO); pig(im, 'point', 300, 300, 2.3, t); cam = drift(t, SO, A1, (1.0, 320, 185), (1.04, 320, 186))
    elif t < A2: im = golf(t); item(im, GOLF, 330, 302, 1.3, 0); cam = drift(t, A1, A2, (1.2, 320, 220), (1.3, 320, 225)); lab(h, 'A GOLFER', 'NOT QUITE GOOD ENOUGH', AMBER, 320, 50)
    elif t < A3: im = bedroom(t); cam = drift(t, A2, A3, (1.5, 180, 220), (1.7, 170, 215)); lab(h, 'A SONGWRITER', "WHO DIDN'T MARRY THE POP STAR", AMBER, 320, 50)
    elif t < IF: im = office(t) if t < T(3, 'who', 2) - .15 else school(t); cam = drift(t, A3, IF, (1.1, 360, 190), (1.2, 365, 192)); lab(h, 'A SOCIAL WORKER', 'AND', AMBER, 320, 50) if t < T(3, 'who', 2) - .15 else lab(h, 'NURSERY RHYMES', 'ASKED TO HELP WITH SOME', AMBER, 320, 50)
    elif t < ITM: im = kitchen(t); cam = drift(t, IF, ITM, (1.0, 320, 180), (1.12, 320, 186)); lab(h, 'A NEW WORD', 'IF YOUR CHILD CAME HOME KNOWING', AMBER, 320, 50)
    elif t < P4: im = void(t, '#ffd98a'); item(im, GUITAR, 320, 330, 2.4, 3 * math.sin(t * 2)); notes(im, t, 400, 170, 6); cam = drift(t, ITM, P4, (1.0, 320, 185), (1.08, 320, 190)); lab(h, 'WITH A GUITAR', 'IT MAY WELL HAVE ARRIVED', AMBER, 320, 40)
    else:
        e = T(4, end=True); im = void(t, GO); pig(im, 'cheer' if t > e + .2 else 'stand', 320, 300, 2.5, t); twinkle(im, t, 120, 60, 520, 280, 14, 2); cam = drift(t, P4, S.duration, (1.0, 320, 185), (1.25, 320, 215)); lab(h, 'AND A MOUSTACHE', None, GO, 320, 40) if t < e + .7 else lab(h, 'SOURCES', 'IN THE DESCRIPTION:', MINT, 320, 40)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
