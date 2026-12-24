from common import *
S = Script(EP / 'c6', TAKE, gaps=[.5, .55, .5, 2.7, .55, .5], lead=.35, tail=1.0, maxgap=.2); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
BEGAN, ROOM, Y2019, CALLED, Y2020, STUDIO, BED, FIFT, CAMERA, WHY, NEEDED, ASKS, WAITS, GAP, POINTS, MILE, COPY, SIXT, NOBODY, NEWM, PUT, VIDEOS, COSTUME, DUNG, FUN = A(0, 'so'), A(0, 'in'), A(0, 'in', 3), A(0, 'and', 1), A(0, 'and', 2), A(1), A(1, 'it'), A(2), A(2, 'the', 1), A(2, 'and'), A(2, 'her', 1), A(3), A(3, 'and'), A(4), A(4, 'she'), A(4, 'pointing'), A(4, 'and', 1), A(5), A(5, 'nobody'), A(5, "she's"), A(5, 'so'), A(5, 'then'), A(5, 'and'), A(6), A(6, 'she')
CUTS = [0, BEGAN, ROOM, Y2019, Y2020, STUDIO, BED, FIFT, CAMERA, WHY, NEEDED, ASKS, WAITS, GAP, POINTS, MILE, COPY, SIXT, NOBODY, NEWM, PUT, VIDEOS, COSTUME, DUNG, FUN]
WAITED = T(3, end=True)
def room(t, k=1.): return lit(B('classroom'), (k, k, k), (100, 120, 150, '#ffe2a8', .2 * k))
def kitchen(t, warm=.15): return lit(B('kitchen'), (1., 1., 1.), (90, 110, 120, '#bfe0ff', .25), (320, 230, 110, '#ffd9a0', warm))
def studio(t, k=1.): return lit(B('studio'), (k, k, k), (421, 80, 90, '#fff2d8', .35 * k), (528, 130, 110, '#8dff6a', .12 * k))
def rail(t): return lit(B('rail'), (1., 1., 1.), (300, 60, 150, '#ffb0dc', .2))
def close(t, z): im = Image.new('RGB', (W, H), '#ffc9de'); stand(im, SING, 300 - 8 * z, 170 + 19 * z, z, 1 - .03 * math.sin(t * 9), 1 + .03 * math.sin(t * 9), False, 0, None); return im
def asked(t, n=-1):
    im = lounge(t, 1.2); d = screen(im, '#fff0f6'); cx, cy = (TV[0] + TV[2]) // 2, (TV[1] + TV[3]) // 2
    if n < 0: text(im, cx, cy, '?', 'title', '#b0306a', 'mm', 0)
    else: [d.ellipse((cx - 34 + 28 * i, cy - 5, cx - 24 + 28 * i, cy + 5), fill='#b0306a') for i in range(min(3, n))]
    return im
def scene(t):
    h = hud(); hot = AMBER
    if t < BEGAN: im = kitchen(t); notes(im, t, 320, 220, 6, '#fff2b0', 100, 160); cam = drift(t, 0, BEGAN, (1.0, 320, 180), (1.25, 320, 205)); fact(h, t, 14, T(0) - .1, 'HOW IT BEGAN'); tag(h, 26, 'A YEAR AT HOME', None, AMBER, 360) if t > T(0, 'stayed') - .15 else None; said(h, 'AS SHE HAS SAID') if t > T(0, "she's") else None
    elif t < ROOM: im = room(t); cam = drift(t, BEGAN, ROOM, (1.0, 320, 180), (1.15, 320, 195)); fact(h, t, 14, 0, 'HOW IT BEGAN'); tag(h, 26, 'A MUSIC CLASS', None, AMBER, 430)
    elif t < Y2019: im = room(t); notes(im, t, 315, 250, 6, '#fff2b0', 80, 200); cam = drift(t, ROOM, Y2019, (1.5, 320, 250), (1.9, 315, 262)); fact(h, t, 14, 0, 'HOW IT BEGAN'); tag(h, 26, 'IN PERSON', 'NEW YORK', AMBER, 430)
    elif t < Y2020: im = studio(t); cam = drift(t, Y2019, Y2020, (1.0, 320, 180), (1.3, 420, 170)); fact(h, t, 14, 0, 'HOW IT BEGAN'); tag(h, 26, 'ON YOUTUBE TOO', '2019', AMBER, 430) if t < CALLED else tag(h, 26, 'SONGS FOR LITTLES', '2019', AMBER, 430)
    elif t < STUDIO: im = room(t, .42); cam = drift(t, Y2020, STUDIO, (1.2, 320, 200), (1.35, 320, 215)); fact(h, t, 14, 0, 'HOW IT BEGAN'); tag(h, 26, '2020', None, CORAL, 430); stamp(h, 320, 170, 'NO CLASSES', CORAL, t, T(0, 'nobody') - .1, -4, 'xl')
    elif t < BED: im = studio(t); cam = drift(t, STUDIO, BED, (1.0, 320, 180), (1.15, 360, 185)); fact(h, t, 14, 0, 'HOW IT BEGAN'); tag(h, 26, 'THE STUDIO', 'THEIR FLAT', AMBER, 430)
    elif t < FIFT: im = studio(t); cam = drift(t, BED, FIFT, (1.6, 520, 235), (2.0, 545, 250)); fact(h, t, 14, 0, 'HOW IT BEGAN'); tag(h, 26, 'BEDROOMS: 1', None, AMBER, 430) if t > T(1, 'one') - .15 else None
    elif t < CAMERA: im = studio(t); cam = drift(t, FIFT, CAMERA, (1.4, 440, 200), (2.2, 450, 205)); fact(h, t, 15, T(2) - .1, 'ON PURPOSE')
    elif t < ASKS:
        z = mix(3.2, 8.5, ease(t, CAMERA, CAMERA + 1.2)) + .4 * ease(t, WHY, ASKS); im = close(t, z); cam = (1.0, 320, 180); fact(h, t, 15, 0, 'ON PURPOSE'); tag(h, 26, 'VERY CLOSE', None, AMBER, 480) if t < WHY else said(h, 'AS SHE HAS EXPLAINED')
        if t > T(2, 'make') - .2: big(h, 90, 'M' if t < T(2, 'word') - .15 else 'MA', '#7a1f4a', 'huge', 500)
    elif t < WAITS: im = asked(t); cam = drift(t, ASKS, WAITS, (1.3, 400, 150), (1.9, 455, 100)); fact(h, t, 15, 0, 'ON PURPOSE'); tag(h, 60, 'A QUESTION', None, AMBER, 240) if t > T(3, 'question') - .2 else None
    elif t < GAP:
        n = int(max(0, t - WAITED + .3) / .62); im = asked(t, n if t > WAITED - .3 else -1); cam = drift(t, WAITS, GAP, (1.9, 455, 100), (2.2, 460, 95)); fact(h, t, 15, 0, 'ON PURPOSE')
        if t > WAITED + .15: tag(h, 236, 'WAITING', 'ON PURPOSE', MINT, 320); meter(h, 260, 288, 120, (t - WAITED) / (GAP - WAITED), MINT, 8)
    elif t < POINTS: im = lounge(t, 1.2); screen(im, '#fff0f6'); pig(im, 'joy' if t > T(4, 'for') else 'sit', 196, 262, 1.7, t); cam = drift(t, GAP, POINTS, (1.5, 400, 150), (1.15, 310, 195)); fact(h, t, 15, 0, 'ON PURPOSE'); tag(h, 26, "YOUR CHILD'S TURN", None, MINT, 430)
    elif t < COPY: im = void(t, '#ffd98a'); pig(im, 'point', 300, 300, 3.0, t); cam = drift(t, POINTS, COPY, (1.0, 320, 185), (1.12, 330, 190)); fact(h, t, 15, 0, 'ON PURPOSE'); tag(h, 26, 'POINTING', None, AMBER, 480) if t < MILE else tag(h, 26, 'POINTING', 'A MILESTONE', AMBER, 480); said(h, 'AS SHE HAS EXPLAINED', 540) if t > MILE and 0 else None
    elif t < SIXT: im = void(t, '#ffd98a'); pig(im, 'wave', 230, 300, 2.4, t); pig(im, 'wave', 420, 300, 2.4, t - .25, True); cam = drift(t, COPY, SIXT, (1.0, 320, 185), (1.1, 320, 190)); fact(h, t, 15, 0, 'ON PURPOSE'); tag(h, 26, 'COPYING', 'A BUILDING BLOCK OF SPEECH', AMBER, 440) if t > T(4, 'is', 1) - .1 else tag(h, 26, 'COPYING', None, AMBER, 440)
    elif t < NEWM: im = void(t); item(im, BAND, 320, 262, 2.3, 6 * math.sin(t * 1.4)); cam = drift(t, SIXT, NEWM, (1.0, 320, 185), (1.15, 320, 190)); fact(h, t, 16, T(5) - .1, 'THE HEADBAND'); stamp(h, 320, 280, 'NOBODY DESIGNED IT', CORAL, t, T(5, 'designed') - .1, -4, 'xl')
    elif t < PUT: im = kitchen(t); cam = drift(t, NEWM, PUT, (1.2, 300, 200), (1.45, 280, 215)); fact(h, t, 16, 0, 'THE HEADBAND'); tag(h, 26, 'NO TIME TO WASH HER HAIR', 'A NEW MOTHER', AMBER, 420) if t > T(5, 'no') - .15 else None; said(h, 'AS SHE HAS SAID', 540) if 0 else None
    elif t < VIDEOS:
        im = void(t); a = T(5, 'headband', 1) - .25; k = ease(t, a, a + .3); cam = drift(t, PUT, VIDEOS, (1.1, 320, 200), (1.3, 320, 215)); fact(h, t, 16, 0, 'THE HEADBAND')
        if k < 1: stand(im, NAP, 320, 290, 2.6, 1, 1 + .02 * math.sin(t * 3)); item(im, BAND, 322, mix(60, 205, k * k), 1.1, 0)
        else: pig(im, 'shock' if t < a + .7 else 'sit', 320, 290, 2.6, t)
    elif t < COSTUME: im = studio(t); item(im, BAND, 500, 150 + 4 * math.sin(t * 2), 1.2, 8 * math.sin(t * 1.3)); cam = drift(t, VIDEOS, COSTUME, (1.4, 480, 150), (1.8, 500, 135)); fact(h, t, 16, 0, 'THE HEADBAND'); tag(h, 60, 'IN THE VIDEOS', None, AMBER, 420)
    elif t < DUNG: im = rail(t); cam = drift(t, COSTUME, DUNG, (2.2, 150, 72), (2.2, 320, 76)); fact(h, t, 16, 0, 'THE HEADBAND'); tag(h, 60, 'THE COSTUME', None, AMBER, 430); stamp(h, 320, 230, "CAN'T COME OFF", CORAL, t, T(5, "couldn't") - .1, -4, 'xl')
    elif t < FUN: im = rail(t); cam = drift(t, DUNG, FUN, (1.3, 330, 185), (1.8, 360, 190)); fact(h, t, 16, 0, 'THE HEADBAND'); tag(h, 26, 'AND THE DUNGAREES?', None, AMBER, 430)
    else: im = rail(t); cam = drift(t, FUN, S.duration, (1.8, 360, 190), (2.2, 365, 195)); fact(h, t, 16, 0, 'THE HEADBAND'); said(h); hot = MINT
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
