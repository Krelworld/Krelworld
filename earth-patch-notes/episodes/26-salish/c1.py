from common import *
S = Script(EP / 'c1', TAKE, gaps=[.6, .6, .7], lead=.4, tail=1.2, maxgap=.26); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
REP, SEE, LAUNCH, NAME, CHAN, VIEWS, OWN, HERE, EVERY, SRC, MALL_, FIRST = A(0, 'reported'), A(0, 'to'), A(0, 'she'), A(1), A(1, 'the'), A(1, 'its'), A(1, 'she', 1), A(2), A(2, 'every'), A(2, 'and'), A(3), A(3, 'first')
CUTS = [0, REP, SEE, LAUNCH, NAME, CHAN, VIEWS, OWN, HERE, EVERY, SRC, MALL_, FIRST]
PAPERS = ['TIME', 'VARIETY', 'TEEN VOGUE', 'THE GUARDIAN', 'TUBEFILTER', 'KIDSCREEN', 'TV INSIDER', 'BEAUTYMATTER']
def paper(t, a):
    im = sheet(130, 40, 510, 290); text(im, 320, 66, 'PUBLISHED INTERVIEWS AND REPORTS', 'm', '#3a2a1c', 'mm', 0); ImageDraw.Draw(im).line((160, 82, 480, 82), fill='#b9a678')
    [text(im, 228 + 184 * (i % 2), 108 + 34 * (i // 2), s, 'm', '#3a2a1c', 'mm', 0) for i, s in enumerate(PAPERS) if t > a + .22 * i]; return im
def scene(t):
    h = hud(); hot = AMBER
    if t < REP: im = mall(t); cam = drift(t, 0, REP, (1.9, 320, 90), (1.1, 320, 175)); lab(h, 'NEW JERSEY', 'SEPTEMBER 2025', AMBER, 320) if t > T(0, 'shopping') - .1 else None; stamp(h, 320, 170, 'FULL BY 7 A.M.', CORAL, t, T(0, 'full') - .05, -4, 'xl')
    elif t < SEE: im = frost(mall(t), .45); cam = drift(t, REP, SEE, (1.1, 320, 175), (1.2, 320, 180)); number(h, t, REP + .2, T(0, 'thousand') + .2, 87000, 'PEOPLE', GO, 'A REPORTED FIGURE', 120, '{:,.0f}')
    elif t < LAUNCH: im = void(t, PINK); cam = drift(t, SEE, LAUNCH, (1.0, 320, 180), (1.06, 320, 180)); big(h, 130, '15', PINK, 'huge'); big(h, 196, 'YEARS OLD', CREAM, 'big')
    elif t < NAME: im = void(t, SKY); item(im, PUMP, 320, 300, 2.6, 3 * math.sin(t * 2)); twinkle(im, t, 250, 110, 390, 290, 9); cam = drift(t, LAUNCH, NAME, (1.0, 320, 185), (1.12, 320, 195)); stamp(h, 320, 70, 'A MOISTURISER', CORAL, t, T(0, 'moisturiser') - .05, -3, 'xl')
    elif t < CHAN: im = void(t, GO); twinkle(im, t, 120, 80, 520, 260, 14, 2); cam = drift(t, NAME, CHAN, (1.0, 320, 180), (1.06, 320, 180)); big(h, 150, 'SALISH', GO, 'huge'); t > T(1, 'matter') - .12 and big(h, 216, 'MATTER', CREAM, 'huge')
    elif t < VIEWS: im = frost(lounge(t), .5); cam = drift(t, CHAN, VIEWS, (1.25, 400, 150), (1.35, 410, 145)); number(h, t, T(1, 'has') - .2, T(1, 'million') + .1, 39, 'MILLION SUBSCRIBERS', GO, 'THE CHANNEL SHE SHARES WITH HER FATHER')
    elif t < OWN: im = frost(lounge(t), .5); cam = drift(t, VIEWS, OWN, (1.35, 410, 145), (1.42, 415, 142)); number(h, t, VIEWS + .5, T(1, 'billion') + .1, 16.6, 'BILLION VIEWS', SKY, 'AS OF 25 DECEMBER 2026', 120, '{:.1f}')
    elif t < HERE: im = frost(lounge(t), .5); cam = drift(t, OWN, HERE, (1.42, 415, 142), (1.5, 420, 140)); number(h, t, OWN + .2, T(1, 'million', 1) + .1, 18, 'MILLION FOLLOWERS', PINK, 'HER OWN ACCOUNTS (TIME, NOVEMBER 2026)')
    elif t < EVERY: im = void(t); cam = drift(t, HERE, EVERY, (1.0, 320, 180), (1.04, 320, 180)); k = ease(t, HERE + .15, T(2, 'things')); big(h, 130, f'{max(1, round(20 * k))}', GO, 'huge'); big(h, 196, 'THINGS ABOUT SALISH MATTER', CREAM, 'big')
    elif t < SRC: im = paper(t, EVERY + .2); cam = drift(t, EVERY, SRC, (1.0, 320, 180), (1.06, 320, 172))
    elif t < MALL_: im = paper(t, 0); cam = drift(t, SRC, MALL_, (1.06, 320, 172), (1.12, 320, 168)); band(h); lab(h, 'IN THE DESCRIPTION', 'EVERY SOURCE', MINT, 320, 252)
    elif t < FIRST: im = mall(t, .8); pig(im, 'point', 250, 318, 1.5, t); cam = drift(t, MALL_, FIRST, (1.2, 300, 200), (1.3, 290, 205)); lab(h, 'THE MALL', "WE'LL GET TO", AMBER, 440)
    else: im = darkroom(t); cam = drift(t, FIRST, S.duration, (1.0, 320, 180), (1.45, 330, 170)); lab(h, 'HER GREAT-GRANDFATHER', 'FIRST', AMBER, 320) if t > T(3, 'her') - .12 else None
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
