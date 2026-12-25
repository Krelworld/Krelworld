from common import *
S = Script(EP / 'c3', TAKE, gaps=[.6, .6], lead=.4, tail=1.0, maxgap=.26); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
THEN, THAT, SOCIAL, NIGHT = A(0, 'then'), A(0, 'that'), A(0, 'social', 1), A(0, 'at')
FIVE, HER, ASKED, COULD, LISA, JOY, WHICH = A(1), A(1, 'her'), A(1, 'she'), A(1, 'he', 2), A(1, 'lisa', 1), A(1, "it's"), A(1, 'which')
SIX, SINCE, FOR, SONGS, ONE = A(2), A(2, 'since'), A(2, 'for', 1), A(2, 'the'), A(2, 'one')
CUTS = [0, THEN, THAT, SOCIAL, NIGHT, FIVE, HER, ASKED, COULD, LISA, JOY, WHICH, SIX, SINCE, FOR, SONGS, ONE]
def scene(t):
    h = hud(); hot = AMBER
    if t < THEN: im = void(t, '#9fb0e8'); item(im, DIPLOMA, 320, 300, 2.4, 2 * math.sin(t * 2)); cam = drift(t, 0, THEN, (1.0, 320, 185), (1.08, 320, 190)); fact(h, t, 4, T(0) - .1, 'TWO JOBS'); lab(h, 'CHILD PSYCHOLOGY', "A MASTER'S DEGREE IN", AMBER) if t > T(0, 'for') - .1 else None
    elif t < THAT: im = office(t); cam = drift(t, THEN, THAT, (1.0, 320, 180), (1.2, 400, 200)); fact(h, t, 4, 0, 'TWO JOBS'); lab(h, 'SOCIAL WORKER', 'BACK IN FLORIDA:', AMBER) if t > T(0, 'and') - .1 else None
    elif t < SOCIAL: im = office(t); cam = drift(t, THAT, SOCIAL, (1.6, 130, 100), (1.9, 120, 90)); fact(h, t, 4, 0, 'TWO JOBS'); lab(h, 'PINELLAS COUNTY', "FLORIDA'S GULF COAST", AMBER)
    elif t < NIGHT: im = office(t); cam = drift(t, SOCIAL, NIGHT, (1.1, 380, 190), (1.15, 385, 192)); fact(h, t, 4, 0, 'TWO JOBS'); big(h, 80, 'DAY', GO, 'huge')
    elif t < FIVE: im = bar(t); pig(im, 'strum', 160, 262, 1.2, t); notes(im, t, 200, 190, 4, '#ffe2a8', 60, 40); cam = drift(t, NIGHT, FIVE, (1.5, 180, 200), (1.2, 250, 190)); fact(h, t, 4, 0, 'TWO JOBS'); big(h, 80, 'NIGHT', SKY, 'huge', 420)
    elif t < HER: im = school(t); cam = drift(t, FIVE, HER, (1.0, 320, 180), (1.15, 320, 190)); fact(h, t, 5, T(1) - .1, 'LISA'); lab(h, 'LISA', 'A KINDERGARTEN TEACHER', AMBER) if t > T(1, 'kindergarten') - .1 else None
    elif t < ASKED: im = frost(school(t), .5); cam = drift(t, HER, ASKED, (1.15, 320, 190), (1.2, 320, 192)); fact(h, t, 5, 0, 'LISA'); big(h, 120, 'NURSERY RHYMES', CREAM, 'big'); stamp(h, 320, 170, 'NOT GOING IN', CORAL, t, T(1, 'trouble') - .05, -4, 'xl')
    elif t < COULD: im = school(t); notes(im, t, 320, 220, 8, '#fff2b0', 120, 360); cam = drift(t, ASKED, COULD, (1.2, 320, 192), (1.1, 320, 185)); fact(h, t, 5, 0, 'LISA'); lab(h, 'PUT THEM TO MUSIC?', 'SHE ASKED: COULD HE', AMBER)
    elif t < LISA: im = school(t); pig(im, 'strum', 320, 300, 1.6, t); notes(im, t, 380, 200, 6); cam = drift(t, COULD, LISA, (1.3, 320, 230), (1.35, 320, 232)); fact(h, t, 5, 0, 'LISA'); stamp(h, 320, 90, 'HE COULD', MINT, t, T(1, 'could', 1) - .05, -4, 'xl')
    elif t < JOY: im = frost(school(t), .4); cam = drift(t, LISA, JOY, (1.1, 320, 185), (1.15, 320, 185)); fact(h, t, 5, 0, 'LISA'); said(h, 'LISA HARTMANN, TO FOX 13'); quote(h, 110, [(T(1, 'i') - .1, 'I GOT TO SEE FIRST-HAND'), (T(1, 'how') - .1, 'HOW IT AFFECTED'), (T(1, "students'") - .1, "STUDENTS' LEARNING.")], t)
    elif t < WHICH: im = frost(school(t), .4); cam = drift(t, JOY, WHICH, (1.15, 320, 185), (1.2, 320, 185)); fact(h, t, 5, 0, 'LISA'); said(h, 'LISA HARTMANN, TO FOX 13'); quote(h, 110, [(T(1, "it's") - .1, "IT'S A JOYFUL WAY TO TEACH,"), (T(1, 'and') - .1, "AND IT'S AN ACTIVE WAY"), (T(1, 'for') - .1, 'FOR CHILDREN TO LEARN.')], t)
    elif t < SIX: im = plan(t, 4); cam = drift(t, WHICH, SIX, (1.0, 320, 180), (1.1, 320, 175)); fact(h, t, 5, 0, 'LISA'); stamp(h, 330, 190, 'SUPERSEDED', CORAL, t, T(1, 'better') - .05, -9, 'huge')
    elif t < SINCE: im = void(t, PINK); item(im, RECORD, 320, 300, 2.4, t * 200 % 360); cam = drift(t, SIX, SINCE, (1.0, 320, 185), (1.06, 320, 188)); fact(h, t, 6, T(2) - .1, 'THE ALBUMS'); lab(h, '40 YEARS AGO', 'MORE THAN', AMBER, 320, 50) if t > T(2, 'more') - .1 else None
    elif t < FOR: im = frost(bar(t), .4); cam = drift(t, SINCE, FOR, (1.0, 320, 180), (1.08, 320, 180)); fact(h, t, 6, 0, 'THE ALBUMS'); number(h, t, T(2, 'he') - .1, T(2, 'fifty') + .2, 50, 'ALBUMS FOR CHILDREN', GO, 'SINCE 1981 (FOX 13, 2020)', 120, 'OVER {:.0f}')
    elif t < SONGS: im = lounge(t, .2, '#20242c', .7); cam = drift(t, FOR, SONGS, (1.3, 410, 150), (1.45, 440, 120)); fact(h, t, 6, 0, 'THE ALBUMS'); stamp(h, 320, 220, 'NO YOUTUBE', CORAL, t, T(2, 'no') - .05, -5, 'xl')
    else: im = school(t); x = mix(-40, 300, ease(t, SONGS, ONE + .4)); item(im, DISC, x, 250, 1.4, 6 * math.sin(t * 3)); cam = drift(t, SONGS, S.duration, (1.0, 320, 180), (1.3, 300, 215)); fact(h, t, 6, 0, 'THE ALBUMS'); lab(h, 'THE SLOW WAY', 'INTO CLASSROOMS,', AMBER) if t < ONE else lab(h, 'ONE TEACHER AT A TIME', 'THE SLOW WAY:', AMBER)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
