from common import *
S = Script(EP / 'c1', TAKE, gaps=[.45, .5, .5, .6], lead=.3, tail=1.3, maxgap=.2); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
WHO, TEACH, VID, HUND, FIFTY, DANCES, MADE, BUT, BEAR, WARN, HERE, ONE, WONT, REAL, PIG_, AGREED = A(0, 'who'), A(0, 'teachers'), A(1), A(1, 'there'), A(1, 'so'), A(2), A(2, 'you', 1), A(2, 'but'), A(2, 'or'), A(2, 'or', 1), A(3), A(3, 'and'), A(4), A(4, "he's"), A(4, 'so', 1), A(4, 'the')
CUTS = [0, WHO, TEACH, VID, HUND, FIFTY, DANCES, MADE, BUT, BEAR, WARN, HERE, ONE, WONT, REAL, PIG_, AGREED]
def stage(t, k=1.): return lit(B('theatre'), (.7 * k, .72 * k, .85 * k), (321, 136, 120, '#ffe2a8', .5 * k + .04 * math.sin(t * 3)))
def scene(t):
    h = hud(); hot = AMBER
    if t < WHO: im = stage(t); cam = drift(t, 0, WHO, (2.4, 321, 150), (2.0, 321, 140)); lab(h, 'NOT SHOWN', None, CORAL, 320, 60) if t > T(0, 'aviator') - .1 else None
    elif t < TEACH: im = school(t); cam = drift(t, WHO, TEACH, (1.0, 320, 180), (1.3, 320, 215)); lab(h, 'A WHOLE CLASSROOM', None, AMBER, 320); stamp(h, 320, 150, 'STANDING UP', MINT, t, T(0, 'stand') - .05, -4, 'xl')
    elif t < VID: im = school(t); cam = drift(t, TEACH, VID, (1.5, 150, 200), (1.7, 140, 205)); lab(h, 'TEACHERS', 'WOULD LIKE TO KNOW HOW', AMBER, 430)
    elif t < HUND: im = frost(lounge(t), .5); cam = drift(t, VID, HUND, (1.25, 400, 150), (1.35, 410, 145)); k = ease(t, T(1, 'six') - .2, T(1, 'billion')); big(h, 120, f'{6.6 * k:.1f}', GO, 'huge'); big(h, 186, 'BILLION VIEWS', CREAM, 'big'); note(h, 216, 'AS OF 24 DECEMBER 2026')
    elif t < FIFTY: im = frost(lounge(t), .5); cam = drift(t, HUND, FIFTY, (1.35, 410, 145), (1.42, 415, 142)); k = ease(t, HUND, T(1, 'thirty-two')); big(h, 120, f'{round(132 * k)}', AMBER, 'huge'); big(h, 186, 'VIDEOS', CREAM, 'big')
    elif t < DANCES: im = frost(lounge(t), .5); cam = drift(t, FIFTY, DANCES, (1.42, 415, 142), (1.5, 420, 140)); k = ease(t, FIFTY + .3, T(1, 'million')); big(h, 120, f'{round(50 * k)}', GO, 'huge'); big(h, 186, 'MILLION VIEWS EACH', CREAM, 'big'); note(h, 216, 'ON AVERAGE')
    elif t < MADE: im = lounge(t, 1.2); notes(im, t, 460, 120, 7, '#fff2b0', 90, 130); cam = drift(t, DANCES, MADE, (1.3, 420, 150), (1.5, 440, 140)); lab(h, 'THE DANCES', None, AMBER, 320)
    elif t < BUT: im = lit(B('kitchen'), (1., 1., 1.), (90, 110, 120, '#bfe0ff', .25)); cam = drift(t, MADE, BUT, (1.2, 300, 200), (1.4, 280, 215)); lab(h, 'YOU', 'ALSO DANCING', AMBER, 320)
    elif t < BEAR: im = store(t); cam = drift(t, BUT, BEAR, (1.0, 320, 180), (1.9, 425, 230)); lab(h, 'A TIN OF PAINT', 'IT STARTED WITH', AMBER, 320) if t > T(2, 'tin') - .25 else None
    elif t < WARN: im = void(t, '#c98a4a'); big(h, 165, '?', '#e0a86a', 'huge'); cam = drift(t, BEAR, WARN, (1.0, 320, 180), (1.1, 320, 180)); lab(h, 'MAKES ALL THE MUSIC', "INSIDE THE BEAR'S HEAD", AMBER, 320) if t > T(2, 'makes') - .15 else lab(h, "THE BEAR'S HEAD", None, AMBER, 320)
    elif t < HERE:
        im = sheet(150, 60, 490, 280); d = ImageDraw.Draw(im); text(im, 320, 104, 'THE WEBSITE WARNS OF:', 'l', '#3a2a1c', 'mm', 0); d.rectangle((200, 150, 440, 186), fill='#1c1418'); text(im, 320, 226, '(FACT 15)', 'm', '#7a1f1f', 'mm', 0); cam = drift(t, WARN, HERE, (1.0, 320, 180), (1.12, 320, 172))
    elif t < ONE: im = void(t); k = ease(t, HERE + .2, T(3, 'things')); big(h, 130, f'{max(1, round(20 * k))}', GO, 'huge'); big(h, 196, 'THINGS ABOUT DANNY GO', CREAM, 'big'); cam = drift(t, HERE, ONE, (1.0, 320, 180), (1.04, 320, 180)); note(h, 226, 'FOR THE ADULTS IN THE ROOM') if t > T(3, 'about') else None
    elif t < WONT: im = void(t, '#8fa0d8', .7); big(h, 130, '+1', CREAM, 'huge'); big(h, 196, "THAT ISN'T TRIVIA", CREAM, 'big'); note(h, 226, 'NO NUMBER') if t > T(3, "doesn't") - .1 else None; cam = drift(t, ONE, WONT, (1.0, 320, 180), (1.05, 320, 180))
    elif t < REAL: im = stage(t); cam = drift(t, WONT, REAL, (1.6, 321, 160), (1.9, 321, 150)); lab(h, 'NOT SHOWN', None, CORAL, 320, 60) if t < T(4, 'or') - .1 else lab(h, 'NOT SHOWN. NOT IMITATED.', None, CORAL, 320, 60)
    elif t < PIG_: im = stage(t, .85); cam = drift(t, REAL, PIG_, (1.9, 321, 150), (2.1, 321, 146)); lab(h, 'REAL PEOPLE', 'NOT OURS TO DRAW', AMBER, 320, 60)
    elif t < AGREED: im = lounge(t); a = T(4, 'pig') - .12; k = ease(t, a, a + .18); k and pig(im, 'stand', 196, 262, 1.7 * (.5 + .5 * k), t); cam = drift(t, PIG_, AGREED, (1.15, 300, 200), (1.5, 240, 220)); t > a and lab(h, 'A PIG', 'YOUR HOST', GO, 440)
    else: im = lounge(t, 1.3); a = T(4, 'dancing') - .3; pig(im, 'dance' if t > a else 'stand', 196, 262, 1.7, t); t > a and notes(im, t, 460, 120, 6, '#fff2b0', 90, 130); cam = drift(t, AGREED, S.duration, (1.5, 240, 220), (1.7, 220, 225)); lab(h, 'THE DANCING', 'HAS AGREED TO DO', GO, 440)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
