from common import *
S = Script(EP / 'c2', TAKE, gaps=[.5, .55, .55, .45, .55], lead=.35, tail=.8, maxgap=.2, cast={4: [('yeoman', .35)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
GUN, LATE, LIST_, SIX, AGO, STEAM, CYL, PAID, GOT, GOLD, NO, CHAU, SEVEN, LOST, HESAYS, YEO, LAW, ARR, SAME, NEED, NOTG, READ = A(1), A(1, "you're"), A(1, 'in', 0), A(1, 'and'), A(1, 'that'), A(2), A(2, 'but'), A(2, 'and', 0), A(2, "you've"), A(3), A(3, 'and'), A(3, 'chaucer'), A(3, "who'd"), A(3, "he'd"), A(3, 'he'), T('yeoman') - .1, A(4), A(4, 'so'), A(5), A(5, 'you', 0), A(5, 'you', 1), A(5, 'what')
CUTS = [0, GUN, LATE, LIST_, SIX, AGO, STEAM, CYL, PAID, GOT, GOLD, NO, CHAU, SEVEN, LOST, YEO, LAW, ARR, SAME, NEED, NOTG, READ]
def guns(t, amb=.95): return lit(B('guns'), (amb, amb, amb + .05), (512, 120, 90, '#ffb55e', .4 + flick(t)))
def smith(t, who=True, pose='hello'): im = B('smith'); who and you(im, pose, 190, 344, 1.25, t); return lit(im, (.95, .95, 1.), (600, 200, 110, '#ff8a3a', .35 + flick(t)))
def alch(t): im = B('alchemy'); smoke(im, t, 160, 130, 110, 9, (90, 120, 100), .4); return lit(im, (.95, .95, 1.), (185, 180, 110, '#ff7a2a', .35 + flick(t)), (550, 150, 100, '#7dff9a', .25 + flick(t, 2)))
def poet(t): return lit(B('writer'), (.95, .95, 1.), (33, 215, 70, '#ffb55e', .4 + flick(t)), (563, 165, 90, '#ffb55e', .35 + flick(t, 2)))
def scene(t):
    h = hud(); hot = AMBER
    if t < GUN: im = void(t); phone(im, 'crown', 320, 292, 1.7, t); cam = drift(t, 0, GUN, (1.15, 320, 195), (1.35, 320, 198)); tag(h, 26, 'THE CLEVER IDEAS', None, AMBER)
    elif t < LATE: im = void(t, '#ff7a4a'); phone(im, 'talk', 320, 292, 1.7, t); cam = drift(t, GUN, LATE, (1.3, 320, 200), (1.5, 320, 200)); stamp(h, 320, 66, 'GUNPOWDER', CORAL, t, GUN + .1, -4, 'xl')
    elif t < LIST_: im = guns(t); cam = drift(t, LATE, LIST_, (1.0, 320, 180), (1.15, 280, 190)); stamp(h, 320, 66, 'YOU ARE LATE', CORAL, t, LATE + .1, -4, 'xl')
    elif t < SIX: im = sheet(110, 16, 530, 420); text(im, 140, 108, "THE CITY'S WEAPONS", 'xl', '#3a2a1c', 'lm', 0); lines(im, t, 140, 142, 500, round(16 * ease(t, LIST_, LIST_ + 2.4)), 13); cam = drift(t, LIST_, SIX, (1.0, 320, 180), (1.1, 320, 172)); rec(h, 'THE GUILDHALL', 1339) if t > T(1, '1339') else None; band(h)
    elif t < AGO: im = guns(t); cam = drift(t, SIX, AGO, (1.5, 230, 200), (1.25, 300, 195)); a, b = T(1, 'six') - .1, T(1, 'thirty-two') - .1; tag(h, 26, '32 POUNDS OF POWDER' if t > b else '6 GUNS', None, AMBER) if t > a else None
    elif t < STEAM: im = guns(t, .8); you(im, 'shrug', 470, 346, 1.1, t); cam = drift(t, AGO, STEAM, (1.3, 400, 215), (1.5, 430, 230)); score(h, t, AGO + .1, 'GUNPOWDER', 1, 1, 2)
    elif t < CYL: im = smith(t, True, 'hello'); cam = drift(t, STEAM, CYL, (1.0, 320, 180), (1.4, 290, 180)); tag(h, 26, 'THE STEAM ENGINE', None, MINT)
    elif t < PAID: im = smith(t); cam = drift(t, CYL, PAID, (1.7, 440, 180), (2.2, 490, 165))
    elif t < GOT: im = smith(t); cam = drift(t, PAID, GOT, (2.6, 496, 150), (2.8, 496, 146)); tag(h, 26, 'PAY FIRST', None, CORAL) if t > T(2, 'paid') - .1 else None
    elif t < GOLD: im = smith(t, True, 'shrug'); cam = drift(t, GOT, GOLD, (1.7, 220, 250), (1.9, 210, 252)); score(h, t, GOT + .2, 'STEAM ENGINE', 0, 0, 0, 384)
    elif t < NO: im = void(t, '#ffb03c'); phone(im, 'hmm', 320, 292, 1.7, t); cam = drift(t, GOLD, NO, (1.2, 320, 195), (1.4, 320, 200)); tag(h, 26, 'MAKING GOLD', None, AMBER)
    elif t < CHAU: im = alch(t); cam = drift(t, NO, CHAU, (1.0, 320, 180), (1.15, 320, 185)); stamp(h, 200, 66, 'NO', CORAL, t, T(3, 'no') - .05, -6, 'xl')
    elif t < SEVEN: im = poet(t); cam = drift(t, CHAU, SEVEN, (1.2, 400, 180), (1.6, 430, 180)); tag(h, 26, 'GEOFFREY CHAUCER', 'THE CANTERBURY TALES', AMBER, 200)
    elif t < LOST: im = alch(t); cam = drift(t, SEVEN, LOST, (1.3, 330, 190), (1.8, 325, 175)); tag(h, 26, 'SEVEN YEARS', None, AMBER)
    elif t < YEO: im = alch(t); cam = drift(t, LOST, YEO, (2.2, 325, 160), (3.0, 326, 125))
    elif t < LAW: im = alch(t); im = shake(im, t, (296, 96, 356, 160), 2); cam = drift(t, YEO, LAW, (3.0, 326, 130), (3.4, 326, 126)); hot = PINK
    elif t < ARR: im = sheet(130, 20, 510, 420); text(im, 156, 58, '1404', 'xl', '#3a2a1c', 'lm', 0); lines(im, t, 156, 96, 484, 18); cam = drift(t, LAW, ARR, (1.0, 320, 180), (1.12, 320, 165)); stamp(h, 320, 170, 'A CRIME', CORAL, t, T(4, 'crime') - .1, -5, 'xl'); band(h)
    elif t < SAME: im = B('cell'); you(im, 'shrug', 300, 330, 1.1, t); cam = drift(t, ARR, SAME, (1.2, 330, 200), (1.5, 320, 230)); score(h, t, ARR + .3, 'MAKING GOLD', 0, 0, 4, 384)
    elif t < NEED: im = void(t); [item(im, s, x, 250, 2.6) for s, x in ((FLASK, 180), (BOOK, 320), (PURSE, 460))]; cam = drift(t, SAME, NEED, (1.0, 320, 180), (1.1, 320, 185))
    elif t < NOTG: im = lit(B('street'), (.6, .62, .8), (322, 215, 80, '#ffd9a0', .5)); you(im, 'shrug', 322, 236, .62, t); cam = drift(t, NEED, NOTG, (1.5, 322, 190), (1.8, 322, 190)); a, b = T(5, 'money') - .1, T(5, 'friends') - .1; tag(h, 26, 'MONEY: NONE', None, CORAL, 190) if t > a else None; tag(h, 26, 'FRIENDS: NONE', None, CORAL, 450) if t > b else None
    elif t < READ: im = lit(B('street'), (.6, .62, .8), (322, 215, 80, '#ffd9a0', .5)); you(im, 'shrug', 322, 236, .62, t); cam = drift(t, NOTG, READ, (2.3, 322, 186), (2.5, 322, 184))
    else: im = void(t); item(im, LETTER, 450, 250, 3.); phone(im, 'beam', 250, 292, 1.6, t); cam = drift(t, READ, S.duration, (1.05, 320, 185), (1.25, 330, 200)); tag(h, 26, 'IT CAN READ', None, MINT) if t > T(5, 'read') - .1 else None
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
