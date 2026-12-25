from common import *
S = Script(EP / 'c1', TAKE, gaps=[.6, .6, .6], lead=.4, tail=1.2, maxgap=.26); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
ON, NAME, CHAN, VIEWS, MIS, HERE, EVERY, SRC, PLAN_ = A(0, 'on', 1), A(1), A(1, 'his', 1), A(1, 'its'), A(1, 'he'), A(2), A(2, 'every'), A(2, 'and'), A(3)
CUTS = [0, ON, NAME, CHAN, VIEWS, MIS, HERE, EVERY, SRC, PLAN_]
PAPERS = ['FLORIDA TREND', 'FOX 13 TAMPA BAY', 'BAY NEWS 9', 'TAMPA BAY 28', 'EAST IDAHO NEWS', 'VIDIQ', 'ON THE GRID', 'NO FRILLS TEACHER']
def paper(t, a):
    im = sheet(110, 40, 530, 290); text(im, 320, 66, 'PUBLISHED INTERVIEWS AND REPORTS', 'm', '#3a2a1c', 'mm', 0); ImageDraw.Draw(im).line((140, 82, 500, 82), fill='#b9a678')
    [text(im, 218 + 204 * (i % 2), 108 + 34 * (i // 2), s, 'm', '#3a2a1c', 'mm', 0) for i, s in enumerate(PAPERS) if t > a + .22 * i]; return im
def scene(t):
    h = hud(); hot = AMBER
    if t < ON: im = school(t); pig(im, 'jump', 330, 300, 1.5, t); notes(im, t, 330, 200, 7, '#fff2b0', 90, 260); cam = drift(t, 0, ON, (1.5, 330, 220), (1.05, 320, 185)); lab(h, 'SOMEWHERE', 'RIGHT NOW,', AMBER, 320) if t > .5 else None
    elif t < NAME: im = void(t, GO); k = ease(t, T(0, 'moustache') - .2, T(0, 'moustache') + .05); k and item(im, TASH, 320, 330 - 30 * (1 - k), 2.6, 4 * math.sin(t * 2)); cam = drift(t, ON, NAME, (1.0, 320, 180), (1.08, 320, 185)); lab(h, 'IN HIS SEVENTIES', 'ON THE SCREEN: A MAN', AMBER, 320) if t > T(0, 'man') - .1 else None
    elif t < CHAN: im = void(t, GO); twinkle(im, t, 120, 80, 520, 260, 14, 2); cam = drift(t, NAME, CHAN, (1.0, 320, 180), (1.06, 320, 180)); big(h, 150, 'JACK', GO, 'huge'); t > T(1, 'hartmann') - .12 and big(h, 216, 'HARTMANN', CREAM, 'huge')
    elif t < VIEWS: im = frost(studio(t), .5); cam = drift(t, CHAN, VIEWS, (1.2, 300, 170), (1.3, 300, 165)); number(h, t, T(1, 'has') - .2, T(1, 'million') + .1, 5.7, 'MILLION SUBSCRIBERS', GO, 'AS OF 24 DECEMBER 2026', 120, '{:.1f}')
    elif t < MIS: im = frost(studio(t), .5); cam = drift(t, VIEWS, MIS, (1.3, 300, 165), (1.4, 300, 160)); number(h, t, VIEWS + .4, T(1, 'billion') + .1, 3.5, 'BILLION VIEWS', SKY, 'AS OF 24 DECEMBER 2026', 120, '{:.1f}')
    elif t < HERE: im = void(t, CORAL); cam = drift(t, MIS, HERE, (1.0, 320, 180), (1.05, 320, 180)); big(h, 130, '3.5', SKY, 'huge'); big(h, 196, 'BILLION VIEWS', CREAM, 'big'); stamp(h, 320, 248, 'MISLEADING', CORAL, t, T(1, 'misleading') - .05, -4, 'xl'); t > T(1, "we'll") - .1 and note(h, 278, "WE'LL COME TO WHY")
    elif t < EVERY: im = void(t); cam = drift(t, HERE, EVERY, (1.0, 320, 180), (1.04, 320, 180)); k = ease(t, HERE + .15, T(2, 'things')); big(h, 130, f'{max(1, round(20 * k))}', GO, 'huge'); big(h, 196, 'THINGS ABOUT JACK HARTMANN', CREAM, 'big')
    elif t < SRC: im = paper(t, EVERY + .2); cam = drift(t, EVERY, SRC, (1.0, 320, 180), (1.06, 320, 172))
    elif t < PLAN_: im = paper(t, 0); cam = drift(t, SRC, PLAN_, (1.06, 320, 172), (1.12, 320, 168)); band(h); lab(h, 'IN THE DESCRIPTION', 'EVERY SOURCE', MINT, 320, 252)
    else: im = bedroom(t); cam = drift(t, PLAN_, S.duration, (1.0, 320, 180), (1.5, 200, 220)); lab(h, 'A PLAN', 'FIRST:', AMBER, 320) if t < T(3, 'to') - .1 else lab(h, 'TO MARRY A POP STAR', 'A PLAN', AMBER, 320)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
