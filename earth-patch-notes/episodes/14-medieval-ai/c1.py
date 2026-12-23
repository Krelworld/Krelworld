from common import *
S = Script(EP / 'c1', TAKE, gaps=[.45, .55, .5, .5], lead=.5, tail=.8, maxgap=.2); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
YOU, WORKS, ONLY, HOW, WITCH, RECS, PROC, TRUMP_, PHON, NEVER, COURT = A(0, "you're"), A(0, "it's", 1), A(0, 'nobody'), A(1), A(2), A(2, 'but'), A(2, 'it', 0), A(3), A(4), A(4, 'and'), A(4, 'the', 0)
PROC = A(2, 'procedure') - 1.0; COURT = A(4, 'imaginary') - .9
CUTS = [0, YOU, WORKS, ONLY, HOW, WITCH, RECS, PROC, TRUMP_, PHON, NEVER, COURT]
def street(t): im = lit(B('street'), (.97, .97, 1.), (320, 40, 150, '#ffd9a0', .3)); motes(im, t, 24, '#ffe9b8', 60, 300); return im
def scene(t):
    h = hud(); hot = AMBER
    if t < YOU: im = lit(B('london'), (1., 1., 1.), (380, 170, 90, '#ffb55e', .25 + flick(t))); motes(im, t, 20, '#ffcf8a', 150, 300); cam = drift(t, 0, YOU, (1.0, 320, 180), (1.25, 230, 150)); big(h, 60, '1390', AMBER, 'xl') if t > .4 else None
    elif t < WORKS: im = street(t); you(im, 'shrug', 322, 236, .62, t); cam = drift(t, YOU, WORKS, (1.1, 320, 180), (1.9, 322, 195))
    elif t < ONLY: im = lit(street(t), (.8, .8, .9), (322, 190, 70, GLOW, .5)); you(im, 'hold', 322, 236, .62, t); cam = drift(t, WORKS, ONLY, (2.4, 322, 185), (2.8, 326, 170)); a, b, c = T(0, 'works') - .1, T(0, 'signal') - .1, T(0, 'ai') - .1; tag(h, 26, 'IT HAS AI' if t > c else 'IT HAS A SIGNAL', None, MINT) if t > b else None
    elif t < HOW: im = street(t); you(im, 'hold', 322, 236, .62, t); cam = drift(t, ONLY, HOW, (1.5, 322, 190), (1.0, 320, 180)); tag(h, 26, 'PHONES ON EARTH: 1', None, AMBER)
    elif t < WITCH: im = void(t); phone(im, 'beam', 320, 262, 1.5, t); cam = drift(t, HOW, WITCH, (1.35, 320, 195), (1.5, 320, 195)); stamp(h, 320, 56, 'DO NOT ASK', CORAL, t, T(1, 'ask') - .1, -4, 'xl')
    elif t < RECS: im = B('crowd'); fire_ = [(196, 150), (504, 145)]; im = lit(im, (.85, .8, .85), *[(x, y, 70, '#ff8a3a', .6 + flick(t, k)) for k, (x, y) in enumerate(fire_)]); cam = drift(t, WITCH, RECS, (1.5, 320, 220), (1.25, 320, 210)); tag(h, 26, 'BURNED BY TEATIME', None, CORAL) if t > T(2, 'burned') - .1 else None; (t > RECS - .55 and stamp(h, 320, 120, 'NO', CORAL, t, RECS - .5, 6, 'xl'))
    elif t < PROC: im = lit(B('court'), (.95, .95, 1.), (320, 120, 120, '#ffd9a0', .3)); motes(im, t, 24, '#ffe9b8', 40, 240); cam = drift(t, RECS, PROC, (1.0, 320, 180), (1.4, 320, 190)); tag(h, 26, 'THE CITY KEPT NOTES', None, AMBER)
    elif t < TRUMP_: im = lit(B('court'), (.95, .95, 1.)); cam = drift(t, PROC, TRUMP_, (2.1, 320, 185), (2.5, 320, 185)); tag(h, 26, 'THERE IS A PROCEDURE', None, AMBER)
    elif t < PHON: im = B('parade'); cam = drift(t, TRUMP_, PHON, (1.8, 200, 210), (1.1, 330, 180))
    elif t < NEVER: im = void(t); phone(im, 'walk' if t < PHON + .9 else 'beam', mix(-60, 320, ease(t, PHON - .1, PHON + .9)), 292, 1.7, t); cam = (1.25, 320, 200); q = T(4, 'friendly') - .1; r = T(4, 'quick') - .1; tag(h, 26, 'FRIENDLY' + (' + QUICK' if t > r else ''), None, MINT) if t > q else None
    elif t < COURT: im = void(t); phone(im, 'talk', 320, 292, 1.7, t); cam = drift(t, NEVER, COURT, (1.3, 320, 200), (1.6, 320, 205)); tag(h, 26, 'NEVER UNSURE', None, CORAL)
    else:
        im = sheet(96, 18, 544, 400); b = T(4, "aren't") - 1.1; text(im, 124, 62, 'THE PHONE', 'xl', '#3a2a1c', 'lm', 0); text(im, 124, 122, 'IMAGINARY', 'l', '#1c7a5a', 'lm', 0)
        if t > b: text(im, 124, 184, 'THE COURT CASES', 'xl', '#3a2a1c', 'lm', 0); text(im, 124, 244, 'REAL', 'l', '#b02a2a', 'lm', 0)
        phone(im, 'beam', 470, 158, .8, t); cam = drift(t, COURT, S.duration, (1.0, 320, 180), (1.06, 320, 170)); band(h)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
