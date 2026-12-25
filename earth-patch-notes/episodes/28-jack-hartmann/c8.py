from common import *
S = Script(EP / 'c8', TAKE, gaps=[.8, .8, .8, .8], lead=.5, tail=1.3, maxgap=.3); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
P1, WHAT, ONE, BOY, BUT, HE = A(1), A(1, 'what'), A(1, 'one'), A(1, 'one', 1), A(1, 'but'), A(1, 'he', 3)
P2, IN, P3, TEACH, HEW, WHERE, P4, JACK = A(2), A(2, 'in'), A(3), A(3, 'teachers'), A(3, 'he', 2), A(3, 'where'), A(4), A(4, 'jack')
CUTS = [0, P1, WHAT, ONE, BOY, BUT, HE, P2, IN, P3, TEACH, HEW, WHERE, P4, JACK]
def letter(t, rows):
    im = sheet(100, 70, 540, 262); text(im, 320, 94, 'A MESSAGE FROM A TEACHER, AS HE TELLS IT', 's', '#7a6a4c', 'mm', 0); ImageDraw.Draw(im).line((140, 108, 500, 108), fill='#b9a678'); [text(im, 320, 140 + 32 * i, s, 'm', '#1c1418', 'mm', 0) for i, (a, s) in enumerate(rows) if t > a]; return im
def scene(t):
    h = hud(); hot = CREAM
    if t < P1: im = void(t, '#9fb0e8', .8); cam = drift(t, 0, P1, (1.0, 320, 180), (1.04, 320, 180)); t > T(0, 'matters') - .1 and big(h, 150, 'MORE THAN THE NUMBERS', CREAM, 'big')
    elif t < WHAT: im = frost(studio(t, .7), .5); cam = drift(t, P1, WHAT, (1.0, 320, 180), (1.06, 320, 180)); said(h, 'TAMPA BAY 28'); big(h, 130, '3.5 BILLION', '#7485b8', 'big'); t > T(1, 'mean') - .1 and note(h, 160, 'THE NUMBERS, HE SAYS, MEAN NOTHING TO HIM')
    elif t < ONE: im = office(t, .9); cam = drift(t, WHAT, ONE, (1.4, 150, 110), (1.7, 130, 95)); lab(h, 'THE MESSAGES', 'WHAT HE KEEPS:', CREAM, 420, 220)
    elif t < BOY: im = school(t); cam = drift(t, ONE, BOY, (1.0, 320, 180), (1.1, 320, 186)); lab(h, 'A TEACHER WROTE TO HIM', None, CREAM, 320, 60)
    elif t < BUT: im = lit(B('classroom'), (.8, .82, .9), (320, 120, 200, '#fff2c8', .1)); cam = drift(t, BOY, BUT, (1.1, 320, 186), (1.3, 320, 200))
    elif t < P2: im = letter(t, [(BUT, '"ONE DIDN\'T EVEN SPEAK ANY WORDS,'), (T(1, 'says') - .15, 'BUT HE SAYS THE WORDS IN YOUR SONG.'), (HE, 'HE LIGHTS UP,'), (T(1, 'and') - .1, 'AND SAYS THE WORDS IN YOUR SONG."')]); cam = drift(t, BUT, P2, (1.0, 320, 180), (1.08, 320, 172))
    elif t < IN: im = office(t, .9); cam = drift(t, P2, IN, (1.0, 320, 180), (1.15, 400, 200)); lab(h, 'A SOCIAL WORKER', 'BEFORE THE MUSIC:', CREAM) if t > T(2, 'was') - .1 else None
    elif t < P3: im = frost(studio(t), .55); cam = drift(t, IN, P3, (1.3, 180, 190), (1.4, 180, 190)); said(h, 'HE TOLD FOX 13'); quote(h, 110, [(T(2, 'be') - .1, 'BE MYSELF.'), (T(2, 'to', 1) - .1, 'BE RELAXED.'), (T(2, 'and') - .1, 'THINK OF THE CHILDREN WATCHING.')], t)
    elif t < TEACH: im = school(t); cam = drift(t, P3, TEACH, (1.0, 320, 180), (1.1, 320, 186)); lab(h, 'THE PEOPLE WHO PRESS PLAY', 'AND', CREAM, 320, 60) if t > T(3, 'the') - .1 else None
    elif t < HEW: im = frost(school(t), .5); cam = drift(t, TEACH, HEW, (1.1, 320, 186), (1.16, 320, 186)); said(h); quote(h, 120, [(TEACH, 'TEACHERS DO ONE OF THE MOST'), (T(3, 'important') - .1, 'IMPORTANT JOBS'), (T(3, 'you') - .1, 'YOU CAN POSSIBLY DO.')], t)
    elif t < WHERE: im = school(t); cam = drift(t, HEW, WHERE, (1.16, 320, 186), (1.2, 320, 188)); lab(h, 'PAY THEM MORE', 'HE WOULD', MINT, 320, 60)
    elif t < P4: im = school(t); pig(im, 'stand', 320, 300, 1.4, t); cam = drift(t, WHERE, P4, (1.2, 320, 200), (1.3, 320, 210)); lab(h, "HE DOESN'T KNOW", 'WHERE THE MONEY COMES FROM:', CREAM, 320, 60)
    elif t < JACK: im = studio(t, .8); cam = drift(t, P4, JACK, (1.0, 320, 180), (1.12, 300, 188)); lab(h, 'LISA ALWAYS SAYS:', None, CREAM, 320, 60) if t > T(4, 'always') - .1 else None
    else: im = void(t, GO); cam = drift(t, JACK, S.duration, (1.0, 320, 180), (1.06, 320, 180)); said(h, 'AS HE TOLD BAY NEWS 9'); quote(h, 110, [(JACK, 'JACK,'), (T(4, 'go') - .1, 'GO OUT AND'), (T(4, 'make') - .1, 'MAKE THEM SMILE.')], t, CREAM, 'xl', 44)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
