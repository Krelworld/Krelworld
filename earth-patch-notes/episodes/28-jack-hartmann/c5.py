from common import *
S = Script(EP / 'c5', TAKE, gaps=[.6, .6, .6], lead=.4, tail=1.0, maxgap=.26); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
HOLDS, ON, ONE, THE, HIS = A(0, 'it'), A(0, 'on'), A(0, 'one'), A(0, 'the', 1), A(0, 'his', 1)
ELEVEN, WRITING, CANT = A(1), A(1, 'writing'), A(1, 'i')
TWELVE, TOPICS, AT, IDONT, WITHIN = A(2), A(2, 'the', 1), A(2, 'at'), A(2, 'i'), A(2, 'within')
THIRT, REP, TOLD, UNDER = A(3), A(3, 'a'), A(3, 'he', 1), A(3, 'under')
CUTS = [0, HOLDS, ON, ONE, THE, HIS, ELEVEN, WRITING, CANT, TWELVE, TOPICS, AT, IDONT, WITHIN, THIRT, REP, TOLD, UNDER]
def scene(t):
    h = hud(); hot = AMBER
    if t < HOLDS: im = studio(t); cam = drift(t, 0, HOLDS, (1.0, 320, 180), (1.15, 300, 190)); fact(h, t, 10, T(0) - .1, 'THE STUDIO'); lab(h, 'LARGO, FLORIDA', 'THE STUDIO:', AMBER) if t > T(0, 'in', 1) - .1 else None
    elif t < ON: im = studio(t); cam = drift(t, HOLDS, ON, (1.7, 450, 150), (2.0, 470, 140)); fact(h, t, 10, 0, 'THE STUDIO'); lab(h, 'PROPS AND COSTUMES', 'HUNDREDS OF', AMBER, 320, 244)
    elif t < ONE: n = 1 + int((t - ON) / ((ONE - ON) / 3)); im = lit(studio(t), (1, 1, 1), (110, 180, 110, ('#ff9adf', '#9adcff', '#ffe27a')[n - 1], .35)); pig(im, ('stand', 'cheer', 'point')[n - 1], 110, 262, 1.3, t); cam = drift(t, ON, ONE, (1.5, 150, 200), (1.6, 150, 205)); fact(h, t, 10, 0, 'THE STUDIO'); lab(h, f'OUTFIT {n}', 'A FILMING DAY', AMBER, 420)
    elif t < THE: im = void(t, '#c9a0ff'); item(im, JACKET, 320, 310, 2.3, 3 * math.sin(t * 3)); twinkle(im, t, 230, 110, 410, 300, 16, 3, '#fff6c8', 5); cam = drift(t, ONE, THE, (1.0, 320, 185), (1.1, 320, 195)); fact(h, t, 10, 0, 'THE STUDIO'); said(h); lab(h, 'FANCY DANCE JACKET', 'HIS', GO, 320, 50) if t > T(0, 'fancy') - .1 else None
    elif t < HIS: im = booth(t); cam = drift(t, THE, HIS, (1.0, 320, 180), (1.2, 310, 170)); fact(h, t, 10, 0, 'THE STUDIO'); lab(h, 'A SOUND STUDIO NEARBY', 'THE SONGS ARE RECORDED IN', AMBER, 320, 250)
    elif t < ELEVEN: im = booth(t); pig(im, 'strum', 200, 300, 1.5, t); notes(im, t, 260, 200, 5); cam = drift(t, HIS, ELEVEN, (1.2, 280, 200), (1.3, 270, 205)); fact(h, t, 10, 0, 'THE STUDIO'); said(h, 'HE TOLD FOX 13'); lab(h, 'THE SONGWRITING', 'HIS HEART IS IN', AMBER, 450, 60) if t > T(0, 'will') - .1 else None
    elif t < WRITING: im = void(t, GO); cam = drift(t, ELEVEN, WRITING, (1.0, 320, 180), (1.04, 320, 180)); fact(h, t, 11, T(1) - .1, 'OUTPUT'); t > T(1, 'two') - .15 and (big(h, 130, '2', GO, 'huge'), big(h, 196, 'NEW VIDEOS A WEEK', CREAM, 'big'), note(h, 226, 'ABOUT (FLORIDA TREND, 2019)'))
    elif t < CANT: im = void(t, SKY); pig(im, 'strum', 320, 300, 2.3, t); notes(im, t, 400, 180, 5); cam = drift(t, WRITING, CANT, (1.0, 320, 185), (1.06, 320, 188)); fact(h, t, 11, 0, 'OUTPUT'); said(h); quote(h, 60, [(T(1, 'is') - .1, 'A PIECE OF CAKE.')], t)
    elif t < TWELVE:
        im = void(t, '#ffd98a'); b = T(1, 'but') - .16; item(im, PLUNGER, 190, 300, 1.8, 6 * math.sin(t * 5) * (t < b)); t > b and (item(im, GUITAR, 460, 305, 1.8, 3 * math.sin(t * 4)), notes(im, t, 500, 170, 4)); cam = drift(t, CANT, TWELVE, (1.0, 320, 185), (1.06, 320, 188)); fact(h, t, 11, 0, 'OUTPUT'); said(h)
        text(h, 190, 80, "I CAN'T FIX A TOILET,", 'm', CORAL, 'mm', 2); t > b and text(h, 460, 80, 'BUT I CAN WRITE SONGS.', 'm', MINT, 'mm', 2)
    elif t < TOPICS: im = school(t); cam = drift(t, TWELVE, TOPICS, (1.0, 320, 180), (1.15, 320, 190)); fact(h, t, 12, T(2) - .1, 'PREPOSITIONS'); lab(h, 'TEACHERS', 'MANY IDEAS COME FROM', AMBER) if t > T(2, 'many') - .1 else None
    elif t < AT: im = frost(school(t), .45); cam = drift(t, TOPICS, AT, (1.15, 320, 190), (1.2, 320, 190)); fact(h, t, 12, 0, 'PREPOSITIONS'); note(h, 72, 'THE TOPICS INCLUDE'); quote(h, 126, [(T(2, 'sight') - .1, 'SIGHT WORDS'), (T(2, 'parts') - .2, 'THE PARTS OF A SENTENCE'), (T(2, 'going') - .2, 'GOING BACK TO SCHOOL')], t, GO)
    elif t < IDONT: im = conference(t); cam = drift(t, AT, IDONT, (1.0, 320, 180), (1.3, 300, 210)); fact(h, t, 12, 0, 'PREPOSITIONS'); lab(h, 'A CONFERENCE', 'AT', AMBER) if t < T(2, 'a', 2) - .1 else lab(h, 'A FIRST-GRADE TEACHER', 'AT A CONFERENCE,', AMBER)
    elif t < WITHIN: im = frost(conference(t), .45); cam = drift(t, IDONT, WITHIN, (1.3, 300, 210), (1.36, 300, 212)); fact(h, t, 12, 0, 'PREPOSITIONS'); said(h, 'THE TEACHER, AS HE TELLS IT'); quote(h, 130, [(T(2, 'i') - .1, "I DON'T THINK YOU HAVE"), (T(2, 'anything') - .1, 'ANYTHING ON PREPOSITIONS.')], t)
    elif t < THIRT:
        im = void(t, MINT); cam = drift(t, WITHIN, THIRT, (1.0, 320, 180), (1.05, 320, 180)); fact(h, t, 12, 0, 'PREPOSITIONS'); a = T(2, 'five') - .25
        for i in range(5): k = ease(t, a + .13 * i, a + .13 * i + .18); k and item(im, RECORD, 120 + 100 * i, 262 - 14 * (1 - k), .95, t * 160 % 360)
        lab(h, 'WITHIN A WEEK', None, AMBER, 320, 60); t > a + .7 and big(h, 126, '5 SONGS ON PREPOSITIONS', GO, 'big')
    elif t < REP: im = car(t); cam = drift(t, THIRT, REP, (1.0, 320, 180), (1.15, 320, 170)); fact(h, t, 13, T(3) - .1, 'THE CAR'); lab(h, 'IN THE CAR', 'HE WRITES', AMBER, 320, 60) if t > T(3, 'writes') - .1 else None
    elif t < TOLD: im = car(t); cam = drift(t, REP, TOLD, (1.6, 440, 250), (2.0, 450, 250)); fact(h, t, 13, 0, 'THE CAR'); lab(h, 'BAY NEWS 9, 2024', 'A REPORTER SPENT A DAY WITH HIM', AMBER, 300, 60)
    elif t < UNDER: im = car(t); cam = drift(t, TOLD, UNDER, (1.15, 320, 170), (1.3, 320, 150)); fact(h, t, 13, 0, 'THE CAR'); said(h); quote(h, 196, [(T(3, 'sometimes') - .1, "SOMETIMES I'LL EVEN BE"), (T(3, 'writing') - .1, 'WRITING A SONG IN THE CAR'), (T(3, 'as') - .1, 'AS I DRIVE.')], t, CREAM, 'm', 28)
    else:
        im = void(t, GO); n = sum(t > T(3, w) - .12 for w in ('over', 'next', 'behind')); w_ = ('UNDER', 'OVER', 'NEXT TO', 'BEHIND')[n]
        if n == 3: pig(im, 'stand', 320, 172, 1.25, t)
        crate(im)
        if n == 0: pig(im, 'sat', 320, 296, 1.1, t)
        elif n == 1: pig(im, 'jump', 320, 150, 1.1, t)
        elif n == 2: pig(im, 'stand', 450, 232, 1.2, t)
        cam = drift(t, UNDER, S.duration, (1.0, 320, 180), (1.05, 320, 180)); fact(h, t, 13, 0, 'THE CAR'); big(h, 60, w_, (SKY, PINK, MINT, CORAL)[n], 'big', 480)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
