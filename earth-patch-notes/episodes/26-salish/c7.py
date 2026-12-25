from common import *
S = Script(EP / 'c7', TAKE, gaps=[.6, .6, .6], lead=.4, tail=1.1, maxgap=.26); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
FEB, RUNS, COVERS, UNUS, SHESAID = A(0, 'in'), A(0, 'it'), A(0, 'it', 1), A(0, 'netflix', 1), A(0, 'she')
OLD, ACC, REACH, THEN, EIGHT, PLAY, ONE, HOST, NOT, HEAD, WEVE, AS_ = A(1), A(1, 'according'), A(1, 'and'), A(2), A(2, 'eight'), A(2, 'playing'), A(2, 'one'), A(2, 'her'), A(3), A(3, 'one'), A(3, "we've"), A(3, 'as')
CUTS = [0, FEB, RUNS, COVERS, UNUS, SHESAID, OLD, ACC, REACH, THEN, EIGHT, PLAY, ONE, HOST, NOT, HEAD, WEVE, AS_]
RED = '#ff5a4a'
def paper(t):
    im = sheet(70, 56, 570, 270); text(im, 320, 80, 'A NEWSPAPER HEADLINE, OCTOBER 2026', 'm', '#7a6a4c', 'mm', 0); ImageDraw.Draw(im).line((110, 96, 530, 96), fill='#3a2a1c')
    [text(im, 320, 134 + 40 * i, s, 'xl', '#1c1418', 'mm', 0) for i, (a, s) in enumerate(((T(3, 'parents') - .1, 'PARENTS FEAR YOUTUBERS'), (T(3, 'are') - .1, "ARE BRINGING 'BRAIN ROT'"), (T(3, 'to') - .1, 'TO NETFLIX'))) if t > a]; return im
def seats(h, t, a):
    d = ImageDraw.Draw(h)
    for i in range(8): x = 152 + 48 * i; bad = i == 5 and t > a; d.ellipse((x - 16, 120, x + 16, 152), fill=RED if bad and (t * 3) % 1 < .6 else '#3a4a7c', outline=CREAM, width=2); text(h, x, 136, '?' if bad else str(i + 1), 'm', CREAM, 'mm', 1)
def scene(t):
    h = hud(); hot = AMBER
    if t < FEB: im = lounge(t, 1.2, RED); cam = drift(t, 0, FEB, (1.0, 320, 180), (1.2, 380, 160)); fact(h, t, 19, T(0) - .1, 'NETFLIX')
    elif t < RUNS: im = lounge(t, 1.3, RED); cam = drift(t, FEB, RUNS, (1.2, 380, 160), (1.6, 445, 125)); fact(h, t, 19, 0, 'NETFLIX'); lab(h, 'FEBRUARY 2026', None, AMBER, 300, 240) if t < T(0, 'the') - .1 else lab(h, 'A DEAL WITH NETFLIX', 'FEBRUARY 2026', AMBER, 300, 240)
    elif t < COVERS: im = void(t, RED); cam = drift(t, RUNS, COVERS, (1.0, 320, 180), (1.05, 320, 180)); fact(h, t, 19, 0, 'NETFLIX'); big(h, 130, '3', RED, 'huge'); big(h, 196, 'YEARS', CREAM, 'big')
    elif t < UNUS: im = void(t, RED); cam = drift(t, COVERS, UNUS, (1.0, 320, 180), (1.06, 320, 180)); fact(h, t, 19, 0, 'NETFLIX'); lab(h, 'IT COVERS', None, AMBER); lines(h, 100, [(T(0, 'scripted') - .1, 'SCRIPTED SHOWS'), (T(0, 'unscripted') - .1, 'UNSCRIPTED SHOWS'), (T(0, 'animation') - .1, 'ANIMATION'), (T(0, 'things') - .1, 'THINGS TO BUY')], t, CREAM, 'xl', 44)
    elif t < SHESAID: im = lounge(t, 1.1, RED); cam = drift(t, UNUS, SHESAID, (1.1, 340, 170), (1.3, 380, 160)); fact(h, t, 19, 0, 'NETFLIX'); lab(h, 'SEVERAL NEW SHOWS, NOT ONE', 'UNUSUAL, SAYS NETFLIX:', AMBER, 300, 240)
    elif t < OLD: im = void(t, PINK); cam = drift(t, SHESAID, OLD, (1.0, 320, 180), (1.05, 320, 180)); fact(h, t, 19, 0, 'NETFLIX'); said(h, 'HER WORDS'); lines(h, 92, [(T(0, 'so') - .1, 'SO MANY SHOWS I LOVE'), (T(0, 'are') - .1, 'ARE ON NETFLIX,'), (T(0, 'and', 1) - .1, "AND I CAN'T BELIEVE"), (T(0, 'that') - .1, 'THAT SOON I WILL HAVE'), (T(0, 'one', 1) - .1, 'ONE OF THOSE SHOWS.')], t, CREAM, 'l', 36)
    elif t < ACC: im = lounge(t, 1.2, '#ffe9a8'); cam = drift(t, OLD, ACC, (1.0, 320, 180), (1.4, 420, 135)); fact(h, t, 19, 0, 'NETFLIX'); lab(h, 'THE OLD YOUTUBE VIDEOS', 'NETFLIX STARTED WITH', AMBER, 300, 240)
    elif t < REACH: im = frost(lounge(t, 1., RED), .5); cam = drift(t, ACC, REACH, (1.25, 400, 150), (1.32, 406, 147)); fact(h, t, 19, 0, 'NETFLIX'); number(h, t, T(1, 'those') - .2, T(1, 'weeks') + .1, 14, 'WEEKS IN THE GLOBAL TOP 10', GO, 'ACCORDING TO NETFLIX')
    elif t < THEN: im = frost(lounge(t, 1., RED), .5); cam = drift(t, REACH, THEN, (1.32, 406, 147), (1.4, 412, 144)); fact(h, t, 19, 0, 'NETFLIX'); number(h, t, REACH + .2, T(1, 'countries') + .1, 75, 'COUNTRIES: IN THE TOP 10', SKY, 'ACCORDING TO NETFLIX')
    elif t < EIGHT: im = cabin(t); snow(im, t, 30, (0, 0, W, 120)); cam = drift(t, THEN, EIGHT, (1.0, 320, 180), (1.15, 330, 185)); fact(h, t, 19, 0, 'NETFLIX'); lab(h, 'A NEW SERIES', None, AMBER, 300) if t < T(2, 'in') - .1 else lab(h, 'A NEW SERIES', '4 EPISODES', AMBER, 300)
    elif t < PLAY: im = cabin(t); cam = drift(t, EIGHT, PLAY, (1.3, 380, 220), (1.6, 430, 235)); fact(h, t, 19, 0, 'NETFLIX'); lab(h, '8 CREATORS', None, AMBER, 300) if t < T(2, 'at') - .1 else lab(h, 'THE GINGERBREAD LODGE', '8 CREATORS, AT', AMBER, 300)
    elif t < ONE: im = cabin(t); cam = drift(t, PLAY, ONE, (1.5, 520, 220), (1.9, 560, 250)); fact(h, t, 19, 0, 'NETFLIX'); lab(h, '12 CHRISTMAS GAMES', None, AMBER, 300) if t < T(2, 'for') - .1 else lab(h, '12 CHRISTMAS GAMES', 'FOR A PILE OF PRESENTS', AMBER, 300)
    elif t < HOST: im = frost(cabin(t, .8), .6); cam = drift(t, ONE, HOST, (1.0, 320, 180), (1.08, 320, 182)); fact(h, t, 19, 0, 'NETFLIX'); seats(h, t, T(2, 'secretly') - .1); t > T(2, 'impostor') - .2 and stamp(h, 320, 210, 'AN IMPOSTOR', RED, t, T(2, 'impostor') - .1, -4, 'xl')
    elif t < NOT: im = cabin(t); cam = drift(t, HOST, NOT, (1.6, 150, 240), (1.3, 200, 220)); fact(h, t, 19, 0, 'NETFLIX'); lab(h, 'THE HOST', 'HER FATHER', AMBER)
    elif t < HEAD: im = lounge(t, .6, '#2a3350'); pig(im, 'sat', 196, 262, 1.7, t); cam = drift(t, NOT, HEAD, (1.2, 280, 200), (1.4, 250, 215)); lab(h, 'NOT EVERYONE WAS PLEASED', None, CORAL, 420)
    elif t < WEVE: im = paper(t); cam = drift(t, HEAD, WEVE, (1.0, 320, 180), (1.1, 320, 168))
    elif t < AS_: im = lit(B('plato'), (1., 1., 1.), (320, 150, 180, '#ffe2a8', .12 + .02 * math.sin(t * 2))); cam = drift(t, WEVE, AS_, (1.0, 320, 180), (1.15, 320, 175)); lab(h, 'A FILM ABOUT BRAIN ROT', "WE'VE MADE", GO, 320)
    else: im = lit(B('plato'), (1., 1., 1.), (320, 150, 180, '#ffe2a8', .12 + .02 * math.sin(t * 2))); cam = drift(t, AS_, S.duration, (1.15, 320, 175), (1.4, 320, 165)); lab(h, 'A GOOD DEAL OLDER THAN NETFLIX', 'THE COMPLAINT IS', GO, 320)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
