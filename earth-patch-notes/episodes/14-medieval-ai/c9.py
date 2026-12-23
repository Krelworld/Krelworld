from common import *
import c4, c7, c8
S = Script(EP / 'c9', TAKE, gaps=[.55, .5, .55, .6, .55, .7], lead=.4, tail=13.9, maxgap=.2, cast={2: [('court', .5)], 6: [('phone', .5)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
HOUR, SWORE, WROTE, OTHER, COURT_, LASTED, KNEW, STOPD, POP, USE, WRONG, PLAN, NEXT, SAFE, NEVER_, PHONE_ = A(0, 'he'), A(0, 'two'), A(1), A(1, 'but'), T('court') - .1, A(2), A(2, "they"), A(2, 'they', 1), A(3), A(3, "you'd"), A(3, 'and'), A(4), A(4, "that's"), A(5), A(5, 'is'), T('phone') - .3; USEFUL = A(3, 'useful') - .5; END = S.duration - 13.0
CUTS = [0, HOUR, SWORE, WROTE, OTHER, COURT_, LASTED, STOPD, POP, USE, USEFUL, WRONG, PLAN, NEXT, SAFE, PHONE_, END]
def court(t): return lit(B('court'), (.95, .95, 1.), (320, 120, 120, '#ffd9a0', .25))
def gate(t): im = lit(B('gate'), (.97, .97, 1.), (320, 150, 130, '#ffd9a0', .2)); motes(im, t, 24, '#ffe9b8', 80, 320, 4, 6); return im
def crowd(t): return lit(B('crowd'), (.92, .9, .95), (320, 340, 110, GLOW, .45 + .08 * math.sin(t * 7)))
def scene(t):
    h = hud(); hot = AMBER
    if t < HOUR: im = court(t); cam = drift(t, 0, HOUR, (1.0, 320, 180), (1.3, 320, 185)); rec(h, 'JOHN BERKYNG', 1390)
    elif t < SWORE: im = B('pillory'); cam = drift(t, HOUR, SWORE, (1.1, 330, 180), (2.0, 372, 160)); tag(h, 26, 'ONE HOUR', 'STILL THE PROCEDURE', AMBER)
    elif t < WROTE: im = gate(t); cam = drift(t, SWORE, WROTE, (1.3, 320, 160), (1.0, 320, 180)); tag(h, 26, '19 MARCH 1390', None, AMBER)
    elif t < OTHER: im = court(t); cam = drift(t, WROTE, OTHER, (1.6, 200, 200), (1.7, 250, 200)); tag(h, 26, 'REASON ONE: SCRIPTURE', None, AMBER) if t > T(1, 'magic') - .1 else None
    elif t < COURT_: im = court(t); cam = drift(t, OTHER, COURT_, (1.4, 400, 200), (1.7, 340, 190)); tag(h, 26, 'REASON TWO', None, CORAL)
    elif t < LASTED: q = T('court', 'and') - .1; im = court(t) if t < q else c8.cell(t); cam = drift(t, COURT_, q, (2.2, 320, 185), (2.6, 320, 185)) if t < q else drift(t, q, LASTED, (1.2, 340, 180), (2.0, 410, 200)); hot = PINK
    elif t < STOPD: im = crowd(t); phone(im, 'beam', 320, 344, .8, t); cam = drift(t, LASTED, STOPD, (1.2, 320, 210), (1.7, 320, 260))
    elif t < POP: im = c8.expert(t); cam = drift(t, STOPD, POP, (1.6, 210, 170), (2.1, 190, 160)); stamp(h, 320, 66, 'STOPPED CHECKING', CORAL, t, T(2, 'checking') - .3, -3, 'l')
    elif t < USE: im = crowd(t); cam = drift(t, POP, USE, (1.5, 320, 220), (1.3, 320, 210)); stamp(h, 320, 66, 'NOT BURNED', MINT, t, T(3, 'burned') - .1, -4, 'xl')
    elif t < USEFUL: im = c4.queue(t, 'beam'); cam = drift(t, USE, USEFUL, (1.7, 440, 230), (1.5, 420, 220)); tag(h, 26, 'POPULAR', None, MINT)
    elif t < WRONG: im = c7.hall(t, 'crown'); cam = drift(t, USEFUL, WRONG, (1.6, 320, 220), (1.8, 320, 230)); tag(h, 26, 'USEFUL', None, AMBER)
    elif t < PLAN: im = c8.asked(t, 'caught'); cam = drift(t, WRONG, PLAN, (2.2, 400, 236), (2.7, 400, 240)); tag(h, 26, 'WRONG', None, CORAL) if t > T(3, 'wrong') - .1 else None
    elif t < NEXT:
        im = gate(t); you(im, 'walk', 320, 334, .8, t); cam = drift(t, PLAN, NEXT, (1.5, 320, 240), (1.2, 320, 210)); L = [(T(4, w) - .15, s) for w, s in (('go', 'WHERE TO GO'), ('trust', 'WHO TO TRUST'), ('never', 'WHAT NOT TO ASK'))]; n = [s for a, s in L if t > a]; n and tag(h, 26, n[-1], None, MINT)
    elif t < SAFE: im = gate(t); you(im, 'hold', 320, 334, .8, t); cam = drift(t, NEXT, SAFE, (1.7, 320, 260), (1.5, 320, 250)); tag(h, 26, 'THE NEXT FILM', None, AMBER)
    elif t < END:
        k = 1 - .45 * ease(t, SAFE, PHONE_); im = lit(void(t), (k + .1,) * 3); said = t > T('phone') - .05; phone(im, 'quiet' if t > PHONE_ else 'hmm', 320, 292, 1.6, t); cam = drift(t, SAFE, END, (1.0, 320, 180), (1.25, 320, 195)); hot = MINT if t > PHONE_ else AMBER
    else:                                                                             # the last page, with room for YouTube's end-screen boxes
        u = t - END; im = lit(gate(t), (.55, .57, .72)); phone(im, 'quiet' if u < 7.5 else 'nap', 320, 330, .95, t); cam = drift(u, 0, 13, (1.0, 320, 180), (1.05, 320, 190))
        if ease(u, .8, 1.4) > .5:
            d = ImageDraw.Draw(h)
            for x0 in (40, 372): d.rectangle((x0 - 4, 66, x0 + 232, 201), fill='#0a0c20', outline='#c9963e', width=3); d.rectangle((x0 + 2, 72, x0 + 226, 195), outline='#5a3a14')
            text(h, 154, 54, 'AN EARLIER PANIC', 's', AMBER); text(h, 486, 54, 'A WORSE MACHINE', 's', AMBER); text(h, 320, 24, 'NO WITCHES WERE BURNED.', 'm', CREAM); text(h, 320, 342, 'SOURCES IN THE DESCRIPTION.', 's', '#b8c4ea')
        return im, cam, h
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
