from common import *
S = Script(EP / 'c7', TAKE, gaps=[.5, .5, .6, .45, .6, .5, .6], lead=.35, tail=1.1, maxgap=.2); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
RESEARCH, RHYTHM, PITCH, MAG, TAYLOR, PURP, AIMED, EIGHTN, NANA, REAL, TURNS, STEP, PAPA, SHIRT, NOBODY, GOOD, NINET, JAN, OCT, SINGLE, EARTH, TWICE = A(0, "she's"), A(0, 'to', 1), A(0, 'and'), A(1), A(1, 'taylor'), A(2), A(2, 'it', 1), A(3), A(3, "she's"), A(3, 'in', 1), A(3, 'and'), A(4), A(4, "he's"), A(4, 'he'), A(4, "nobody's"), A(4, 'good'), A(5), A(5, 'in'), A(5, 'by'), A(5, 'and', 1), A(6), A(7)
CUTS = [0, RESEARCH, RHYTHM, PITCH, MAG, PURP, AIMED, EIGHTN, NANA, REAL, TURNS, STEP, SHIRT, NOBODY, GOOD, NINET, JAN, OCT, SINGLE, EARTH, TWICE]
def rail(t): return lit(B('rail'), (1., 1., 1.), (300, 60, 150, '#ffb0dc', .2))
def wave(d, t, x0, x1, y, amp, col, w=3, f=.05): pts = [(x, y - amp * math.sin(x * f + t * 4) * math.sin((x - x0) / (x1 - x0) * math.pi)) for x in range(x0, x1, 4)]; d.line(pts, fill=col, width=w)
def paper(t, mode):
    im = sheet(110, 14, 530, 420); d = ImageDraw.Draw(im); text(im, 140, 46, 'HOW SMALL CHILDREN LISTEN', 'l', '#3a2a1c', 'lm', 0); d.line((150, 250, 500, 250), fill='#3a2a1c', width=2); d.line((150, 80, 150, 250), fill='#3a2a1c', width=2); text(im, 500, 268, 'OUR DRAWING, NOT HER DATA', 's', '#7a6a4c', 'rm', 0)
    if mode >= 1: text(im, 160, 96, 'RHYTHM', 'm', '#7a1f1f', 'lm', 0); [d.ellipse((190 + 38 * i - r, 130 - r, 190 + 38 * i + r, 130 + r), fill='#7a1f1f') for i in range(8) for r in (4 + 4 * (int(t * 3.2) % 8 == i),)]
    if mode >= 2: text(im, 160, 170, 'PITCH', 'm', '#1f4a7a', 'lm', 0); k = ease(t, PITCH, PITCH + 1.2); d.line([(170 + i * 4, 236 - 50 * (.5 + .5 * math.sin(i * .16 - 1.4)) * min(1, i / 20)) for i in range(int(80 * k) + 2)], fill='#1f4a7a', width=3)
    return im
def dots(t, a, pink=0.):
    """One dot for every million children under five on Earth: about 650 of them."""
    im = void(t, '#8fd0ff', .8); d = ImageDraw.Draw(im); n = int(650 * ease(t, a, a + 2.4)); p = int(650 * pink)
    for i in range(n): c, r = i % 26, i // 26; x, y = 158 + c * 12.6, 86 + r * 8.4; d.ellipse((x - 3, y - 3, x + 3, y + 3), fill=PINK if i < p else '#8fd0ff')
    return im
def scene(t):
    h = hud(); hot = AMBER
    if t < RESEARCH: im = void(t); pig(im, 'sing', 200, 300, 2.6, t); d = ImageDraw.Draw(im); wave(d, t, 290, 600, 210, 38, '#05060f', 7); wave(d, t, 290, 600, 210, 38, PINK, 3); cam = drift(t, 0, RESEARCH, (1.0, 320, 185), (1.1, 330, 190)); fact(h, t, 17, T(0) - .1, 'THE VOICE')
    elif t < MAG: im = paper(t, 0 if t < T(0, 'on') - .1 else 1 if t < PITCH else 2); cam = drift(t, RESEARCH, MAG, (1.0, 320, 180), (1.06, 320, 176)); band(h); fact(h, t, 17, 0)
    elif t < PURP: im = lit(B('concert'), (1., 1., 1.), (320, 200, 200, '#ff8ae0', .2 + .12 * math.sin(t * 8))); twinkle(im, t, 20, 200, 620, 340, 12); cam = drift(t, MAG, PURP, (1.0, 320, 180), (1.35, 320, 195)); fact(h, t, 17, 0, 'THE VOICE'); tag(h, 26, 'TAYLOR SWIFT, FOR TODDLERS', 'FORTUNE MAGAZINE, 2025', AMBER, 420) if t > TAYLOR else None
    elif t < AIMED: im = lounge(t, 1.2); pig(im, 'sit', 196, 262, 1.7, t); notes(im, t, 460, 120, 6, '#fff2b0', 90, 130); cam = drift(t, PURP, AIMED, (1.15, 320, 190), (1.3, 340, 180)); fact(h, t, 17, 0, 'THE VOICE'); tag(h, 26, 'ON PURPOSE', None, AMBER, 250)
    elif t < EIGHTN:
        im = lounge(t, 1.2); k = ease(t, AIMED + .2, AIMED + .7); d = ImageDraw.Draw(im); p, q = (455, 136), (mix(455, 372, k), mix(136, 236, k))
        d.line((*p, *q), fill='#05060f', width=7); d.line((*p, *q), fill=MINT, width=3); k > .9 and d.polygon([(372, 250), (360, 228), (386, 232)], fill=MINT, outline='#05060f'); cam = drift(t, AIMED, EIGHTN, (1.3, 380, 190), (1.5, 380, 205)); fact(h, t, 17, 0, 'THE VOICE'); tag(h, 26, 'NOT AIMED AT YOU', None, MINT, 250) if t > T(2, 'aimed') - .2 else None
    elif t < REAL: im = rail(t); cam = drift(t, EIGHTN, REAL, (1.0, 320, 180), (1.25, 300, 175)); fact(h, t, 18, T(3) - .1, 'THE FAMILY'); tag(h, 26, 'NANA ZANNAH', 'HER MOTHER', AMBER, 430) if t > NANA else None
    elif t < TURNS: im = void(t, '#ffd98a'); item(im, DIPLOMA, 320, 290, 2.4, 4 * math.sin(t * 1.5)); cam = drift(t, REAL, TURNS, (1.0, 320, 185), (1.1, 320, 192)); fact(h, t, 18, 0, 'THE FAMILY'); tag(h, 26, 'CLINICAL SOCIAL WORKER', 'IN REAL LIFE', AMBER, 430)
    elif t < STEP: im = rail(t); cam = drift(t, TURNS, STEP, (1.5, 330, 180), (1.5, 240, 120)); fact(h, t, 18, 0, 'THE FAMILY'); tag(h, 60, 'OWN DUNGAREES', None, AMBER, 440) if t < T(3, 'and', 1) - .1 else tag(h, 60, 'OWN DUNGAREES. OWN HEADBAND.', None, AMBER, 440)
    elif t < SHIRT: im = void(t, '#8fd0ff'); pig(im, 'sit', 320, 300, 2.4, t); cam = drift(t, STEP, SHIRT, (1.0, 320, 185), (1.08, 320, 190)); fact(h, t, 18, 0, 'THE FAMILY'); tag(h, 26, 'PAPA TIM', 'HER STEPFATHER', AMBER, 430) if t > PAPA else None
    elif t < NINET:
        im = void(t, '#8fd0ff'); k = ease(t, SHIRT, SHIRT + .25); tee(im, 320, 90 - 30 * (1 - k), 1.9); t > GOOD and pig(im, 'joy', 455, 290, 1.5, t); cam = drift(t, SHIRT, NOBODY, (1.0, 320, 180), (1.1, 320, 185)) if t < NOBODY else drift(t, NOBODY, NINET, (1.3, 320, 175), (1.5, 320, 170)); fact(h, t, 18, 0, 'THE FAMILY')
        tag(h, 26, 'HIS OWN SILHOUETTE', 'THE SHIRT', AMBER, 500) if T(4, 'silhouette') - .2 < t < NOBODY else None; stamp(h, 320, 285, 'UNEXPLAINED', CORAL, t, T(4, 'explained') - .1, -4, 'xl') if t < GOOD else stamp(h, 320, 285, 'GOOD', MINT, t, GOOD + .1, -4, 'xl')
    elif t < SINGLE:
        im = frost(lounge(t), .45); cam = drift(t, NINET, SINGLE, (1.1, 330, 180), (1.2, 340, 180)); fact(h, t, 19, T(5) - .1, 'THE NUMBERS')
        if t > JAN:
            plate(h, 170, 62, 470, 290, PINK); text(h, 320, 78, 'SUBSCRIBERS, IN MILLIONS', 's', CREAM, 'mm', 0); d = ImageDraw.Draw(h); d.line((190, 262, 450, 262), fill=CREAM, width=2)
            for x, q, v, s, y, c in ((250, T(5, 'thirteen') - .2, 13., '13', 'JAN 2025', AMBER), (390, T(5, 'twenty-one') - .2, 21.5, '21.5', 'OCT 2026', PINK)):
                k = ease(t, q, q + .7); text(h, x, 276, y, 's', CREAM, 'mm', 0); hh = v * 7 * k
                if k: d.rectangle((x - 36, 261 - hh, x + 36, 261), fill=c); text(h, x, 261 - hh - 14, s, 'l', c, 'mm', 1)
    elif t < EARTH: im = frost(lounge(t, 1.3), .45); cam = drift(t, SINGLE, EARTH, (1.3, 420, 150), (1.5, 440, 135)); fact(h, t, 19, 0, 'THE NUMBERS'); k = ease(t, T(5, 'more') - .2, T(5, 'billion')); big(h, 130, count(1e9 * k) + ('+' if k >= 1 else ''), PINK, 'big'); note(h, 160, 'VIEWS OF ONE VIDEO')
    elif t < TWICE: im = dots(t, EARTH + .2); cam = (1.0, 320, 180); fact(h, t, 19, 0, 'THE NUMBERS'); tag(h, 26, '650 MILLION', 'CHILDREN UNDER FIVE, ON EARTH', '#8fd0ff', 420) if t > T(6, 'six') - .2 else None
    else: k = ease(t, TWICE - .1, TWICE + 1.0); im = dots(t, 0, k); cam = drift(t, TWICE, S.duration, (1.0, 320, 180), (1.06, 320, 180)); fact(h, t, 19, 0, 'THE NUMBERS'); tag(h, 26, f'{round(1100 * min(1, k * 1.0)):,} MILLION VIEWS', 'ONE VIDEO', PINK, 420); stamp(h, 320, 180, 'SEEN IT TWICE', MINT, t, T(7, 'twice') - .1, -4, 'xl')
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
