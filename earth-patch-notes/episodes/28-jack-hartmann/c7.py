from common import *
S = Script(EP / 'c7', TAKE, gaps=[.6, .6, .6, .6], lead=.4, tail=1.0, maxgap=.26); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
SONGS, GOOD, HE, SUBJ, POINT = A(0, 'the'), A(0, 'good'), A(0, 'he', 1), A(0, 'the', 3), A(0, 'the', 5)
COMP, YT, SO, RIV = A(1), A(1, 'the', 1), A(1, 'so'), A(1, 'his')
BEH, ONE, IDEA = A(2), A(2, 'one'), A(2, 'the')
EIGHT, IM, AT, AWAY, NOT = A(3), A(3, "i'm"), A(3, 'at', 1), A(3, 'away'), A(3, 'not', 1)
NINE, IN, IT, FAV, AND, WED, OR = A(4), A(4, 'in'), A(4, 'it'), A(4, 'his'), A(4, 'and', 1), A(4, 'wedding'), A(4, 'or')
CUTS = [0, SONGS, GOOD, HE, SUBJ, POINT, COMP, YT, SO, RIV, BEH, ONE, IDEA, EIGHT, IM, AT, AWAY, NOT, NINE, IN, IT, FAV, AND, WED, OR]
STY = [('hip', 'HIP HOP', GO), ('country', 'COUNTRY', PINK), ('reggae', 'REGGAE', MINT), ('latin', 'LATIN', CORAL), ('rock', 'ROCK', SKY)]
RIVALS = [('several', 'SEVERAL CARTOON BABIES'), ('a', 'A FAMILY OF SHARKS'), ('and', 'A WOMAN IN A PINK HEADBAND')]
def scene(t):
    h = hud(); hot = AMBER
    if t < SONGS: im = studio(t); cam = drift(t, 0, SONGS, (1.0, 320, 180), (1.15, 300, 190)); fact(h, t, 17, T(0) - .1, 'THE STYLES'); stamp(h, 320, 90, 'NOT NURSERY MUSIC', CORAL, t, T(0, 'not') - .05, -4, 'xl')
    elif t < GOOD:
        im = void(t, PINK); cam = drift(t, SONGS, GOOD, (1.0, 320, 180), (1.05, 320, 180)); fact(h, t, 17, 0, 'THE STYLES'); notes(im, t, 320, 300, 10, '#fff2b0', 200, 520)
        for i, (w, s, c) in enumerate(STY):
            if t > T(0, w) - .12: x, y = (150, 320, 490, 235, 405)[i], (110, 110, 110, 180, 180)[i]; ww = round(width(s, 'l')) // 2 + 14; plate(h, x - ww, y - 22, x + ww, y + 22, c); text(h, x, y, s, 'l', c, 'mm', 0)
    elif t < HE: im = void(t, SKY); pig(im, 'strum', 320, 300, 2.3, t); notes(im, t, 400, 180, 6); cam = drift(t, GOOD, HE, (1.0, 320, 185), (1.06, 320, 188)); fact(h, t, 17, 0, 'THE STYLES'); said(h); quote(h, 60, [(GOOD, 'GOOD BEATS. UP TEMPO.')], t)
    elif t < SUBJ: im = void(t, SKY); pig(im, 'strum', 320, 300, 2.3, t); notes(im, t, 400, 180, 6); cam = drift(t, HE, SUBJ, (1.06, 320, 188), (1.12, 320, 190)); fact(h, t, 17, 0, 'THE STYLES'); said(h); quote(h, 50, [(T(0, 'on') - .1, 'ON THE COOL SIDE.'), (T(0, 'a') - .1, 'A LITTLE EDGIER, MAYBE.')], t, CREAM, 'm', 28)
    elif t < POINT: im = studio(t); cam = drift(t, SUBJ, POINT, (2.0, 420, 130), (2.6, 430, 122)); fact(h, t, 17, 0, 'THE STYLES'); lab(h, 'THE ALPHABET', 'THE SUBJECT MAY STILL BE', AMBER, 300, 250)
    elif t < COMP: im = school(t); pig(im, 'jump', 320, 300, 1.6, t); notes(im, t, 320, 200, 7, '#fff2b0', 90, 260); cam = drift(t, POINT, COMP, (1.1, 320, 200), (1.2, 320, 205)); fact(h, t, 17, 0, 'THE STYLES'); said(h, 'HE TOLD FOX 13'); lab(h, 'GET UP AND MOVE', 'THE POINT: THE CHILD CAN', AMBER, 320, 60) if t > T(0, 'is') - .1 else None
    elif t < YT: im = lounge(t); cam = drift(t, COMP, YT, (1.0, 320, 180), (1.25, 400, 150)); lab(h, 'THE COMPETITION', 'HE TAKES SERIOUSLY:', AMBER, 200)
    elif t < SO: im = frost(lounge(t), .45); cam = drift(t, YT, SO, (1.25, 400, 150), (1.32, 405, 148)); said(h); quote(h, 110, [(T(1, 'the', 1) - .1, 'THE YOUTUBE THING IS FUN,'), (T(1, 'but') - .1, "BUT IT'S PRETTY DAMN"), (T(1, 'competitive') - .1, 'COMPETITIVE.')], t)
    elif t < RIV: im = frost(lounge(t), .45); cam = drift(t, SO, RIV, (1.32, 405, 148), (1.36, 408, 146)); said(h); quote(h, 130, [(T(1, 'so') - .1, 'SO YOU BETTER PUT'), (T(1, 'your') - .1, 'YOUR A-GAME OUT THERE.')], t)
    elif t < BEH:
        im = void(t, CORAL); pig(im, 'frown', 520, 300, 1.6, t, True); cam = drift(t, RIV, BEH, (1.0, 320, 180), (1.05, 320, 180)); plate(h, 60, 70, 430, 250, AMBER); text(h, 245, 90, 'THE RIVALS', 'm', CREAM, 'mm', 0)
        for i, (w, s) in enumerate(RIVALS):
            if t > T(1, w, (0, 1, 0)[i]) - .12: text(h, 245, 132 + 42 * i, s, 'm', (GO, SKY, PINK)[i], 'mm', 0)
    elif t < ONE: im = school(t); cam = drift(t, BEH, ONE, (1.0, 320, 180), (1.12, 320, 188)); lab(h, 'BEHAVIOUR', 'HE ALSO WRITES ABOUT', AMBER)
    elif t < IDEA: im = sheet(90, 70, 550, 250); text(im, 320, 100, 'A SONG TITLE', 's', '#7a6a4c', 'mm', 0); t > T(2, "i'm") - .15 and text(im, 320, 150, "I'M GOING TO MAKE THIS", 'l', '#1c1418', 'mm', 0); t > T(2, 'an') - .15 and text(im, 320, 196, 'AN AWESOME DAY', 'xl', '#7a1f1f', 'mm', 0); notes(im, t, 320, 250, 6, '#3a2a1c', 180, 400); cam = drift(t, ONE, IDEA, (1.0, 320, 180), (1.08, 320, 172))
    elif t < EIGHT: im = school(t); pig(im, 'cheer', 320, 300, 1.5, t); cam = drift(t, IDEA, EIGHT, (1.1, 320, 195), (1.25, 320, 210)); lab(h, "DON'T WAIT FOR OTHER PEOPLE", 'THE IDEA:', AMBER, 320, 50) if t < T(2, 'to', 1) - .1 else lab(h, 'MAKE YOUR OWN DAY GOOD', 'THE IDEA:', AMBER, 320, 50)
    elif t < IM: im = bar(t, .8); cam = drift(t, EIGHT, IM, (1.0, 320, 180), (1.15, 350, 200)); fact(h, t, 18, T(3) - .1, 'QUIET'); lab(h, 'QUIET', 'OFF STAGE:', AMBER, 320, 60) if t > T(3, 'he') - .1 else None
    elif t < AT: im = frost(bar(t, .8), .5); cam = drift(t, IM, AT, (1.15, 350, 200), (1.2, 352, 202)); fact(h, t, 18, 0, 'QUIET'); said(h); quote(h, 110, [(IM, "I'M EXTROVERTED WHEN"), (T(3, "i'm", 1) - .1, "I'M ENTERTAINING,"), (T(3, 'but') - .1, 'BUT NOT AT PARTIES.')], t)
    elif t < AWAY: im = lounge(t, 1.1, '#6fd07a'); pig(im, 'sat', 196, 262, 1.7, t); cam = drift(t, AT, AWAY, (1.1, 320, 185), (1.3, 280, 205)); fact(h, t, 18, 0, 'QUIET'); lab(h, 'WATCHING A BALL GAME', 'AT A PARTY: SITTING WITH THE GUYS,', AMBER, 380, 244) if t > T(3, 'just') - .1 else None
    elif t < NOT: im = void(t, '#ffd98a'); cam = drift(t, AWAY, NOT, (1.0, 320, 180), (1.05, 320, 180)); fact(h, t, 18, 0, 'QUIET'); note(h, 96, 'AWAY FROM WORK, HE AND LISA LOVE'); t > T(3, 'saint') - .3 and (big(h, 150, 'ST. AUGUSTINE', GO, 'big'), note(h, 182, 'FLORIDA'))
    elif t < NINE: im = void(t, '#ffd98a'); notes(im, t, 320, 300, 12, '#fff2b0', 220, 540); cam = drift(t, NOT, NINE, (1.05, 320, 180), (1.1, 320, 180)); fact(h, t, 18, 0, 'QUIET'); said(h); quote(h, 110, [(NOT, 'NOT JUST THE HISTORY.'), (T(3, "it's") - .1, "IT'S A REAL MUSIC CITY.")], t)
    elif t < IN: im = stage(t); cam = drift(t, NINE, IN, (1.0, 320, 180), (1.15, 320, 190)); fact(h, t, 19, T(4) - .1, 'NERVES'); (lab(h, 'HUNDREDS OF CHILDREN', 'IN THE ROOM:', AMBER, 320, 60) if t < T(4, 'and') - .1 else lab(h, 'MILLIONS', 'ON CAMERA:', AMBER, 320, 60)) if t > T(4, 'he') - .1 else None
    elif t < IT: im = car(t); cam = drift(t, IN, IT, (1.0, 320, 180), (1.15, 320, 170)); fact(h, t, 19, 0, 'NERVES'); lab(h, 'BAY NEWS 9, 2024', 'A REPORTER SPENT A DAY WITH HIM', AMBER, 320, 60)
    elif t < FAV: im = gym(t); pig(im, 'strum', 320, 290, 1.6, t); notes(im, t, 380, 190, 7); cam = drift(t, IT, FAV, (1.0, 320, 180), (1.2, 320, 200)); fact(h, t, 19, 0, 'NERVES'); lab(h, 'A ROCK CONCERT', 'THE DAY BEGAN WITH', AMBER, 320, 50) if t < T(4, 'at', 1) - .1 else lab(h, 'A ROCK CONCERT, AT A SCHOOL', 'THE DAY BEGAN WITH', AMBER, 320, 50)
    elif t < AND: im = stage(t); pig(im, 'cheer', 320, 290, 1.5, t); cam = drift(t, FAV, AND, (1.15, 320, 190), (1.0, 320, 180)); fact(h, t, 19, 0, 'NERVES'); lab(h, 'THE TAMPA THEATRE', 'HIS FAVOURITE VENUE:', AMBER, 320, 50) if t > T(4, 'is') - .1 else None
    elif t < WED: im = stage(t, .7); pig(im, 'stand', 320, 290, 1.5, t); cam = drift(t, AND, WED, (1.0, 320, 180), (1.3, 320, 215)); fact(h, t, 19, 0, 'NERVES'); lab(h, 'NERVOUS: ONLY WHEN...', None, AMBER, 320, 60)
    elif t < OR: im = stage(t, .7); pig(im, 'shock', 320, 290, 1.5, t); cam = (1.3, 320, 215); fact(h, t, 19, 0, 'NERVES'); big(h, 80, 'A WEDDING', PINK, 'big')
    else: im = stage(t, .55); pig(im, 'shock', 320, 290, 1.5, t); cam = drift(t, OR, S.duration, (1.3, 320, 215), (1.4, 320, 222)); fact(h, t, 19, 0, 'NERVES'); big(h, 80, 'OR A FUNERAL', '#b8c4ea', 'big')
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
