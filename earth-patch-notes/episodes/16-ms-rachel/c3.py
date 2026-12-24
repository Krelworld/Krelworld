from common import *
S = Script(EP / 'c3', TAKE, gaps=[.55, .55, .4, .5, .45, .5], lead=.35, tail=.9, maxgap=.2); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
FLATM, WON, ONE, OTHER, JURY, SIX, CALLED, ABOUT, FELLOW, NOTFOR, SEVEN, MET, ENDED, DATE, TURN, ROG, SLOW, KIND, TALK, CARD, DID, MARR, WOND, CAME = A(0, 'she'), A(0, 'she', 1), A(0, 'one'), A(0, 'the', 1), A(0, 'those'), A(1), A(1, "it's"), A(1, "it's", 1), A(1, 'it', 1), A(1, 'it', 2), A(2), A(2, 'she'), A(2, 'he'), A(3), A(3, 'she'), A(4), A(4, 'he'), A(4, 'he', 1), A(4, 'he', 2), A(4, 'and'), A(5), A(5, 'they'), A(6), A(6, 'it')
CUTS = [0, FLATM, WON, ONE, OTHER, JURY, SIX, CALLED, ABOUT, FELLOW, NOTFOR, SEVEN, MET, ENDED, DATE, TURN, ROG, SLOW, KIND, TALK, CARD, DID, MARR, WOND, CAME]
def flat(t): return lit(B('flat'), (1., 1., 1.), (280, 60, 100, '#ffcf6a', .3 + flick(t)))
def stage(t, spot=1.): im = lit(B('stage'), (.78, .8, .9), (320, 255, 110, '#ffe2a8', .7 * spot + .03 * math.sin(t * 3))); motes(im, t, 30, '#ffe9b8', 80, 270, 5, 8); return im
def church(t): return lit(B('church'), (1., 1., 1.), (95, 190, 70, '#ffb55e', .35 + flick(t)), (410, 120, 120, '#ffd9a0', .12))
def diner(t): return lit(B('diner'), (1., 1., 1.), (320, 110, 130, '#ffcf8a', .25 + .02 * math.sin(t * 3)))
def old(t): return lit(B('lounge61'), (.95, .95, 1.), (302, 165, 110, '#bfe0ff', .35 + .1 * math.sin(t * 9) * math.sin(t * 4)))
def cups(t, a, shock=False):
    im = void(t, '#ffd98a')
    for i, x in enumerate((200, 440)): k = ease(t, a + .2 * i, a + .2 * i + .2); k and item(im, CUP, x, 250 - 14 * (1 - k), 2.0 * (.6 + .4 * k))
    shock and pig(im, 'shock', 320, 262, 1.6, t); return im
def scene(t):
    h = hud(); hot = AMBER
    if t < FLATM: im = flat(t); notes(im, t, 255, 170, 5, '#fff2b0', 80, 70); cam = drift(t, 0, FLATM, (1.3, 280, 185), (1.6, 262, 185)); fact(h, t, 5, T(0) - .1, 'THE SONGS')
    elif t < WON: im = flat(t); cam = drift(t, FLATM, WON, (1.5, 400, 250), (1.8, 390, 255)); fact(h, t, 5, 0, 'THE SONGS'); tag(h, 26, 'HER FLATMATES', 'SUBJECT', AMBER, 420)
    elif t < SIX:
        im = cups(t, WON + .1, t > JURY); cam = drift(t, WON, SIX, (1.0, 320, 180), (1.08, 320, 185)); fact(h, t, 5, 0, 'THE SONGS'); tag(h, 26, 'TWO NATIONAL CONTESTS', None, AMBER, 400) if t < JURY else tag(h, 26, 'BOTH', 'TWO VERY DIFFERENT JURIES', MINT, 400)
        if t > T(0, 'american') - .15: note(h, 262, 'AMERICAN IDOL UNDERGROUND', CREAM, 200)
        if t > T(0, 'national', 1) - .15: note(h, 262, 'NATIONAL PUBLIC RADIO', CREAM, 440)
    elif t < CALLED: im = stage(t); cam = drift(t, SIX, CALLED, (1.0, 320, 180), (1.15, 320, 195)); fact(h, t, 6, T(1) - .1, 'A MUSICAL')
    elif t < ABOUT: im = stage(t); cam = drift(t, CALLED, ABOUT, (1.15, 320, 195), (1.3, 320, 210)); fact(h, t, 6, 0, 'A MUSICAL'); tag(h, 26, 'WE HAVE APPLES', 'HER MUSICAL', AMBER, 400)
    elif t < FELLOW: im = stage(t, .45); cam = drift(t, ABOUT, FELLOW, (1.4, 320, 215), (1.7, 320, 225)); fact(h, t, 6, 0, 'A MUSICAL'); tag(h, 26, 'ANXIETY. DEPRESSION.', 'WHAT IT IS ABOUT', BLUE, 400)
    elif t < NOTFOR: im = void(t, '#ffd98a'); item(im, DIPLOMA, 320, 290, 2.6, 4 * math.sin(t * 1.5)); cam = drift(t, FELLOW, NOTFOR, (1.0, 320, 185), (1.12, 320, 195)); fact(h, t, 6, 0, 'A MUSICAL'); tag(h, 26, 'A FELLOWSHIP', 'DRAMATISTS GUILD', AMBER, 400)
    elif t < SEVEN: im = lounge(t); cam = drift(t, NOTFOR, SEVEN, (1.6, 330, 255), (1.9, 340, 260)); fact(h, t, 6, 0, 'A MUSICAL'); stamp(h, 320, 90, 'NOT FOR TODDLERS', CORAL, t, T(1, 'not') - .1, -4, 'xl')
    elif t < MET: im = church(t); cam = drift(t, SEVEN, MET, (1.0, 320, 180), (1.2, 300, 190)); fact(h, t, 7, T(2) - .1, 'A PIANIST'); tag(h, 26, 'A CHURCH IN NEW YORK', '2010', AMBER, 400) if t > T(2, 'in') - .1 else None
    elif t < ENDED: im = church(t); cam = drift(t, MET, ENDED, (1.7, 120, 240), (2.2, 95, 245)); fact(h, t, 7, 0, 'A PIANIST'); tag(h, 26, 'ARON ACCURSO', 'PIANIST', AMBER, 420) if t > T(2, 'called') - .1 else None
    elif t < DATE: im = church(t); notes(im, t, 90, 225, 6, '#fff2b0', 80, 70); cam = drift(t, ENDED, DATE, (2.2, 95, 245), (1.9, 110, 235)); fact(h, t, 7, 0, 'A PIANIST'); tag(h, 26, 'HELPED WITH THE MUSICAL', None, AMBER, 420)
    elif t < TURN: im = diner(t); cam = drift(t, DATE, TURN, (1.0, 320, 180), (1.3, 320, 205)); fact(h, t, 7, 0, 'A PIANIST'); tag(h, 26, 'SECOND DATE', 'AS HE TELLS IT', AMBER, 400)
    elif t < ROG: im = diner(t); cam = drift(t, TURN, ROG, (1.5, 290, 225), (2.1, 262, 215)); fact(h, t, 7, 0, 'A PIANIST'); said(h, 'AS HE TELLS IT'); hot = MINT if t > T(3, "don't") - .1 else AMBER
    elif t < SLOW: im = old(t); cam = drift(t, ROG, SLOW, (1.0, 320, 180), (1.2, 310, 175)); tag(h, 26, 'MISTER ROGERS', "A CHILDREN'S PROGRAMME", AMBER) if t < T(4, 'for') - .1 else tag(h, 26, '33 YEARS', '1968 TO 2001', AMBER)
    elif t < TALK: im = frost(old(t), .6); cam = drift(t, SLOW, TALK, (1.2, 310, 175), (1.35, 305, 172)); big(h, 150, 'SLOW.' if t < KIND else 'SLOW. KIND.', CREAM, 'big')
    elif t < CARD: im = old(t); cam = drift(t, TALK, CARD, (1.6, 305, 170), (2.2, 302, 165)); tag(h, 26, 'STRAIGHT TO THE CHILD', None, AMBER)
    elif t < DID: im = void(t, '#ffb55e'); k = ease(t, CARD, CARD + .25); cardigan(im, 320, 110 - 30 * (1 - k), 1.6); cam = drift(t, CARD, DID, (1.0, 320, 180), (1.1, 320, 185)); tag(h, 26, 'ALWAYS A CARDIGAN', None, AMBER, 500) if t > T(4, 'cardigan') - .2 else None
    elif t < MARR: im = diner(t); cam = drift(t, DID, MARR, (1.6, 320, 225), (1.8, 320, 225)); tag(h, 26, 'HE DID', None, MINT, 400)
    elif t < WOND: im = church(t); confetti(im, t, 70); cam = drift(t, MARR, WOND, (1.1, 330, 185), (1.25, 340, 190)); tag(h, 26, 'MARRIED', '2016', AMBER, 400)
    elif t < CAME: im = lit(B('rail'), (1., 1., 1.), (300, 60, 150, '#ffb0dc', .2)); cam = drift(t, WOND, CAME, (1.0, 320, 180), (1.4, 260, 170)); tag(h, 26, 'A GENTLE ADULT', None, AMBER, 420) if t < T(6, 'in') - .1 else tag(h, 26, 'A GENTLE ADULT', 'IN A UNIFORM', AMBER, 420)
    else: im = diner(t); cam = drift(t, CAME, S.duration, (1.2, 320, 200), (1.5, 320, 215)); tag(h, 26, 'THE SECOND DATE', 'WHERE IT CAME UP', AMBER, 400)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
