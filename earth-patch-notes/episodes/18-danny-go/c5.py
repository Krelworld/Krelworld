from common import *
S = Script(EP / 'c5', TAKE, gaps=[.55, .55, .55, .5, .5], lead=.35, tail=.9, maxgap=.2); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
MADE, DID, SONGS, AS, TWELVE, IT, THIRT, NUM, SOFOR, FOURT, MOST, THIS, DURING, TEACH, CALL, SOME, OWE = A(0, 'they'), A(0, 'they', 1), A(0, 'the', 1), A(0, 'as'), A(1), A(1, 'it'), A(2), A(2, 'the', 1), A(2, 'so'), A(3), A(3, 'most'), A(3, 'this'), A(3, 'during'), A(4), A(4, 'they', 1), A(4, 'someone'), A(5)
CUTS = [0, MADE, DID, SONGS, AS, TWELVE, IT, THIRT, NUM, SOFOR, FOURT, MOST, THIS, DURING, TEACH, CALL, SOME, OWE]
def ginger(d, x, y, t):
    """A gingerbread man on the television. Ours, and dancing badly."""
    q = math.sin(t * 7); c = '#b8742a'; d.ellipse((x - 9, y - 30, x + 9, y - 12), fill=c, outline='#05060f'); d.rectangle((x - 8, y - 13, x + 8, y + 12), fill=c, outline='#05060f'); d.line((x - 8, y - 8, x - 20, y - 8 - 9 * q), fill=c, width=6); d.line((x + 8, y - 8, x + 20, y - 8 + 9 * q), fill=c, width=6); d.line((x - 5, y + 12, x - 8 - 3 * q, y + 28), fill=c, width=6); d.line((x + 5, y + 12, x + 8 - 3 * q, y + 28), fill=c, width=6); [d.point((x + a, y - 22), fill='#ffffff') for a in (-3, 3)]; [d.rectangle((x - 1, y - 6 + 7 * i, x + 1, y - 4 + 7 * i), fill='#ffffff') for i in range(2)]
def graph(t, a, b):
    """Views against time, as a shape. Our drawing, not their data."""
    im = sheet(110, 40, 530, 290); d = ImageDraw.Draw(im); d.line((150, 70, 150, 260, 500, 260), fill='#3a2a1c', width=2); k = ease(t, a, b); pts = [(150 + 350 * q / 60, 250 - 6 * math.sin(q * .9) - (0 if q < 22 else 150 * min(1, (q - 22) / 5) + 12 * math.sin(q * .5))) for q in range(0, int(60 * k) + 1)]
    len(pts) > 1 and d.line(pts, fill='#1f8f96', width=4); text(im, 320, 278, 'TIME', 's', '#3a2a1c', 'mm', 0); text(im, 132, 160, 'VIEWS', 's', '#3a2a1c', 'mm', 0); return im
def diary(t, a, b):
    """Two years of fortnights: fifty-two boxes, filled in one at a time."""
    im = void(t, '#9fd8ff', .8); d = ImageDraw.Draw(im); n = round(52 * ease(t, a, b))
    for i in range(52): c, r = i % 13, i // 13; x, y = 150 + c * 27, 96 + r * 44; d.rectangle((x, y, x + 21, y + 32), fill=GO if i < n else '#2a3560', outline='#05060f'); i < n and d.ellipse((x + 6, y + 18, x + 12, y + 24), fill='#05060f'); i < n and d.line((x + 12, y + 21, x + 12, y + 8, x + 16, y + 10), fill='#05060f')
    return im, n
DAYS = 'MTWTFSS'
def week(t, flip=0.):
    """A week of viewing. Our drawing, not their data."""
    im = sheet(110, 40, 530, 290); d = ImageDraw.Draw(im)
    for i in range(7): we = i > 4; hgt = mix(150 if we else 60, 50 if we else 160, flip) + 4 * math.sin(t * 3 + i); x = 160 + 48 * i; d.rectangle((x, 250 - hgt, x + 30, 250), fill=('#1f8f96' if flip > .5 else '#c9a04a') if (we != (flip > .5)) else '#b9a678', outline='#05060f'); text(im, x + 15, 266, DAYS[i], 'm', '#3a2a1c', 'mm', 0)
    return im
def scene(t):
    h = hud(); hot = AMBER
    if t < MADE: im = lounge(t, 1.2); d = screen(im, '#14323a'); cx, cy = (TV[0] + TV[2]) // 2, (TV[1] + TV[3]) // 2; text(im, cx, cy, '20:00', 'l', GO, 'mm', 0); cam = drift(t, 0, MADE, (1.0, 320, 180), (1.6, 440, 120)); fact(h, t, 11, T(0) - .1, 'THE EARLY DAYS'); lab(h, '20 MINUTES', 'THE EARLY EPISODES', AMBER, 300, 236) if t > T(0, 'twenty') - .15 else None
    elif t < DID: im = garage(t, .9, .5); cam = drift(t, MADE, DID, (1.0, 320, 180), (1.6, 470, 190)); fact(h, t, 11, 0, 'THE EARLY DAYS'); lab(h, "DANIEL'S GARAGE", None, AMBER) if t < T(0, 'at') - .1 else lab(h, 'ODD HOURS', "DANIEL'S GARAGE", AMBER) if t < T(0, 'by') - .1 else lab(h, 'THREE MEN. DAY JOBS.', 'ODD HOURS', AMBER)
    elif t < AS:
        im = void(t, '#9fd8ff', .8); cam = drift(t, DID, AS, (1.0, 320, 180), (1.05, 320, 180)); fact(h, t, 11, 0, 'THE EARLY DAYS'); note(h, 236, 'OUR DRAWING, NOT THEIR DATA')
        text(h, 190, 130, 'EPISODES', 'm', CREAM, 'rm', 2); meter(h, 200, 122, 300, .3 * ease(t, DID + .2, DID + .9), AMBER, 16)
        if t > SONGS: text(h, 190, 180, 'SONGS', 'm', CREAM, 'rm', 2); meter(h, 200, 172, 300, .92 * ease(t, SONGS + .1, SONGS + .8), GO, 16)
    elif t < TWELVE: im = garage(t, 1., .5); notes(im, t, 345, 200, 7, '#fff2b0', 80, 120, .45); cam = drift(t, AS, TWELVE, (1.5, 340, 220), (1.8, 342, 230)); fact(h, t, 11, 0, 'THE EARLY DAYS'); said(h, "MICHAEL FINSTER'S WORDS"); lab(h, "WE'RE MUSICIANS", 'IN OUR HEARTS', GO, 450, 50) if t > T(0, 'in', 1) - .15 else None
    elif t < IT:
        im = lounge(t, 1.2, '#ffe2a8'); d = screen(im, '#f2e6c8'); cx, cy = (TV[0] + TV[2]) // 2, (TV[1] + TV[3]) // 2 + 2; b = t > T(1, 'and') - .1; ginger(d, cx, cy, t) if not b else None
        if b: q = int(t * 4) % 2; [d.rectangle((cx - 30 + 34 * i, cy + 6 - 10 * ((i + q) % 2), cx - 12 + 34 * i, cy + 22 - 10 * ((i + q) % 2)), fill='#7a4a2a', outline='#05060f') for i in range(2)]
        cam = drift(t, TWELVE, IT, (1.5, 430, 130), (2.1, 458, 98)); fact(h, t, 12, T(1) - .1, 'THE FIRST DANCES'); lab(h, '2021', None, AMBER, 300, 236) if t < T(1, 'gingerbread') - .15 else lab(h, 'A GINGERBREAD DANCE', '2021', AMBER, 300, 236) if not b else lab(h, 'STOMPING. CLAPPING.', '2021', AMBER, 300, 236)
    elif t < THIRT: im = lounge(t, 1.3); pig(im, 'dance', 196, 262, 1.7, t); notes(im, t, 460, 120, 6, '#fff2b0', 90, 130); cam = drift(t, IT, THIRT, (1.2, 300, 200), (1.5, 240, 220)); fact(h, t, 12, 0, 'THE FIRST DANCES'); lab(h, 'WHAT TO DO', 'PEOPLE LIKE BEING TOLD', GO) if t < T(1, 'with') - .1 else lab(h, 'WITH THEIR LEGS', 'WHAT TO DO', GO)
    elif t < NUM: im = void(t); pig(im, 'dance', 320, 300, 2.6, t); cam = drift(t, THIRT, NUM, (1.0, 320, 185), (1.1, 320, 190)); fact(h, t, 13, T(2) - .1, 'THE BREAKOUT'); lab(h, '2022', None, AMBER) if t < T(2, 'wiggle') - .2 else lab(h, 'THE WIGGLE DANCE', '2022', AMBER)
    elif t < SOFOR: im = graph(t, NUM + .2, T(2, 'down')); cam = drift(t, NUM, SOFOR, (1.0, 320, 180), (1.1, 330, 172)); band(h); fact(h, t, 13, 0, 'THE BREAKOUT'); note(h, 18, 'OUR DRAWING, NOT THEIR DATA', CREAM, 500); stamp(h, 420, 120, 'OVERNIGHT', GO, t, T(2, 'overnight') - .1, -4, 'xl')
    elif t < FOURT: im, n = diary(t, T(2, 'they', 1) - .3, FOURT - .4); pig(im, 'puff', 560, 330, 1.2, t) if n > 30 else pig(im, 'dance', 560, 330, 1.2, t); cam = drift(t, SOFOR, FOURT, (1.0, 320, 180), (1.06, 320, 182)); fact(h, t, 13, 0, 'THE BREAKOUT'); lab(h, 'TWO YEARS', None, AMBER) if t < T(2, 'roughly') - .15 else lab(h, 'EVERY TWO WEEKS', 'A NEW SONG AND DANCE, ROUGHLY', AMBER)
    elif t < MOST: im = void(t, '#ffd98a'); big(h, 165, '?', AMBER, 'huge'); cam = drift(t, FOURT, MOST, (1.0, 320, 180), (1.08, 320, 180)); fact(h, t, 14, T(3) - .1, 'THE ODD FIGURES')
    elif t < THIS: im = week(t); cam = drift(t, MOST, THIS, (1.0, 320, 180), (1.08, 320, 176)); band(h); fact(h, t, 14, 0, 'THE ODD FIGURES'); note(h, 18, 'OUR DRAWING, NOT THEIR DATA', CREAM, 500); lab(h, "MOST CHILDREN'S CHANNELS", 'BUSIEST: THE WEEKEND', AMBER, 320, 46)
    elif t < TEACH: im = week(t, ease(t, THIS + .3, THIS + 1.)); cam = drift(t, THIS, TEACH, (1.08, 320, 176), (1.16, 320, 172)); band(h); fact(h, t, 14, 0, 'THE ODD FIGURES'); note(h, 18, 'OUR DRAWING, NOT THEIR DATA', CREAM, 500); lab(h, 'THIS ONE', 'BUSIEST: WEEKDAYS', GO, 320, 46); stamp(h, 320, 160, 'DURING SCHOOL', GO, t, T(3, 'during') - .05, -4, 'xl')
    elif t < CALL: im = school(t); t > T(4, 'moving') - .3 and pig(im, 'star', 320, 310, 1.5, t); cam = drift(t, TEACH, CALL, (1.0, 320, 180), (1.25, 320, 215)); fact(h, t, 14, 0, 'THE ODD FIGURES'); lab(h, 'TEACHERS', 'IT WAS', GO) if t < T(4, 'between') - .1 else lab(h, 'BETWEEN LESSONS', 'TEACHERS', GO)
    elif t < SOME: im = school(t); pig(im, 'star', 320, 310, 1.5, t); cam = drift(t, CALL, SOME, (1.25, 320, 215), (1.4, 320, 225)); fact(h, t, 14, 0, 'THE ODD FIGURES'); stamp(h, 320, 120, 'BRAIN BREAK', GO, t, T(4, 'brain') - .05, -4, 'xl')
    elif t < OWE: k = ease(t, T(4, 'like') - .3, OWE); im = lit(B('classroom'), (.8 + .2 * k,) * 3, (320, 200, 260, '#ffb04a', .1 + .4 * k)); cam = drift(t, SOME, OWE, (1.0, 320, 180), (1.3, 320, 205)); fact(h, t, 14, 0, 'THE ODD FIGURES'); said(h, 'A PRESCHOOL IN CHICAGO, TO TIME'); lab(h, 'A FLAME IGNITE', 'LIKE WATCHING', AMBER, 450, 50) if t > T(4, 'like') - .2 else None
    else: im = school(t); pig(im, 'puff', 320, 310, 1.5, t); cam = drift(t, OWE, S.duration, (1.3, 320, 225), (1.6, 320, 240)); fact(h, t, 14, 0, 'THE ODD FIGURES'); said(h, "MATTHEW PADGETT'S WORDS"); lab(h, 'WE OWE IT TO TEACHERS', None, GO, 450, 50) if t > T(5, 'owe') - .2 else None
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
