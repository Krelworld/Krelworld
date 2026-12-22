from common import *
S = Script(EP / 'c4', TAKE, gaps=[.45, .5, .55, .6, .8, .5], lead=.35, tail=.8, maxgap=.2, cast={6: [('pledge', .6)]}); T = S.at; V = Talk(S); CAPS = S.captions(46)
A = lambda i: T(i) - .16
X4, BAN, SCH, HAM, LEGS, ARR, YRS, LANE, DID, COM, PLE, CHI = 0, A(1), T(1, 'mayor') - .3, T(1, 'hit') - .5, A(2), T(2, 'arrested') - .9, A(3), T(3, 'pointed') - .3, A(4), A(5), T('pledge') - .1, A(6)
CUTS = [0, BAN, SCH, HAM, LEGS, ARR, YRS, LANE, DID, COM, PLE, CHI]
def shed(t, hit=0, flash=()):
    im = B('smash'); q = clamp((t - hit) / .5) if hit and t > hit else 1
    if hit and t > hit: r = random.Random(int(t * 24)); dx = round((1 - q) * 6 * (r.random() - .5)); im.paste(im.crop((210, 150, 480, 330)), (210 + dx, 150 + round((1 - q) * 3)))
    L = Light((.95, .95, 1.)); [L.pool(x, y + 30, 90, '#ffcf8a', .3 + .02 * math.sin(t * 9 + x)) for x, y in ((92, 66), (320, 44), (497, 78))]; L.pool(503, 182, 34, '#ffffff', .5)
    for f in flash:
        if f < t < f + .3: L.pool(503, 182, 330 * (1 - (t - f) / .3) + 20, '#ffffff', 1.5 * (1 - (t - f) / .3))
    im = L.apply(im)
    if hit and hit < t < hit + 1.2:
        d = ImageDraw.Draw(im); u = t - hit
        for k in range(34): r = random.Random(k); x = 262 + (r.random() - .5) * 260 * u; y = 190 - 150 * u * r.random() + 210 * u * u; d.rectangle((x, y, x + 3, y + 3), fill=('#ff5a3a', '#ffd46b', '#5fc4ff', '#ffffff')[k % 4])
    return im
def playfield(t, go=0):
    """The one shot that mattered, from above. Our own table."""
    im = Image.new('RGB', (W, H), '#141a44'); d = ImageDraw.Draw(im)
    for k in range(60): r = random.Random(k); d.point((r.random() * 640, r.random() * 360), fill='#5a6ac0')
    d.rectangle((96, 0, 544, 360), fill='#1c2a6e'); [d.rectangle((x, 0, x + 12, 360), fill='#8a4a24') for x in (84, 544)]; [d.line((x, 0, x, 360), fill='#c97a3a') for x in (95, 544)]
    for k in range(7): d.arc((180 - 14 * k, 120 - 10 * k, 460 + 14 * k, 420 + 10 * k), 200, 340, fill=('#28398c', '#24337e')[k % 2], width=5)
    lx = [152, 236, 320, 404, 488]; hit = go and t > go + 1.15
    for i in range(6): x = 110 + 84 * i; d.rounded_rectangle((x - 5, 40, x + 5, 118), 5, fill='#e8c24a', outline='#7a4a10', width=2)
    for i, x in enumerate(lx):
        on = i == 2; lit = on and hit and int(t * 8) % 2 == 0; d.ellipse((x - 16, 66, x + 16, 98), fill='#fff6c8' if lit else ('#ff7a5a' if on else '#3a4ca8'), outline='#0a0a26', width=2); text(im, x, 82, str(i + 1), 'm', INK if lit or on else '#9fb0ff', outline=0)
    for x, y, c in ((200, 190, '#ff4a7a'), (440, 190, '#4ad0c0')):
        b = 2 * math.sin(t * 6 + x); d.ellipse((x - 32 - b, y - 32 - b, x + 32 + b, y + 32 + b), fill='#0a0a26'); d.ellipse((x - 28 - b, y - 28 - b, x + 28 + b, y + 28 + b), fill=c); d.ellipse((x - 16, y - 16, x + 16, y + 16), fill='#ffffff'); d.ellipse((x - 8, y - 8, x + 8, y + 8), fill=c)
    if go:
        u = clamp((t - go) / 1.15); P = [(525, 340), (525, 20), (420, 10), (320, 34), (320, 82)]; k = u * (len(P) - 1); i = min(len(P) - 2, int(k)); f = k - i; x, y = mix(P[i][0], P[i + 1][0], f), mix(P[i][1], P[i + 1][1], f); y += 0 if u < 1 else 0
        d.ellipse((x - 10, y - 10, x + 10, y + 10), fill='#c8d0e0', outline='#0a0a26', width=2); d.ellipse((x - 5, y - 6, x, y - 1), fill='#ffffff')
        if hit: [d.line((320 + 26 * math.cos(a), 82 + 26 * math.sin(a), 320 + (34 + 12 * abs(math.sin(t * 9))) * math.cos(a), 82 + (34 + 12 * abs(math.sin(t * 9))) * math.sin(a)), fill='#fff6c8', width=3) for a in [i * TAU / 10 for i in range(10)]]
    else:
        y = 150 + 6 * math.sin(t * 6); d.polygon([(320, y - 26), (302, y), (313, y), (313, y + 30), (327, y + 30), (327, y), (338, y)], fill='#ffffff', outline=INK)
    return im
def baton(im, x, y, rot, z=1.):
    s = Image.new('RGBA', (120, 24), (0, 0, 0, 0)); d = ImageDraw.Draw(s); d.rounded_rectangle((2, 5, 117, 18), 6, fill='#7a4a24', outline=INK, width=2); d.rectangle((4, 7, 112, 9), fill='#b0743c'); [d.line((x0, 6, x0, 17), fill='#3a2010', width=2) for x0 in (12, 18, 24, 30)]; s = s.resize((round(120 * z), round(24 * z)), 0).rotate(rot, resample=0, expand=True); im.paste(s, (round(x - s.width / 2), round(y - s.height / 2)), s)
def fires(t, n=1.):
    im = B('bonfire'); L = Light((.96, .95, 1.)); fire(L, 320, 230, 190, t, .5); im = L.apply(im); sparks(im, t, 320, 235, 110, 190, 46); smoke(im, t, 322, 120, 120, 10, (70, 60, 70), .4); return im
def scene(t):
    h = hud(); hot = AMBER
    if t < BAN: im, cam, h = exhibit(t, X4, BAN, 'FOUR', 'PINBALL', PINBALL, 'r')
    elif t < SCH:
        im = shed(t); cam = drift(t, BAN, SCH, (1.8, 400, 190), (1.45, 385, 195)); stamp(h, 320, 56, 'BANNED 1942', CORAL, t, T(1, 'banned') - .05, -4, 'big') if t < T(1, 'mostly') - .1 else tag(h, 26, 'MOSTLY GAMBLING', 'REASON 1', AMBER)
    elif t < HAM:
        im = B('hall'); im = frost(im, .45); stand(im, PINBALL, 250, 296, 1.55); brain(im, 'shrug', 410, 296, 1.05, t); d = ImageDraw.Draw(im); cam = drift(t, SCH, HAM, (1.1, 320, 200), (1.3, 325, 205)); tag(h, 26, 'PICKS POCKETS', 'REASON 2', CORAL)
        for k in range(7): q = (t * .8 + k / 7) % 1; x, y = mix(396, 268, q), 250 - 90 * math.sin(q * math.pi); d.ellipse((x - 5, y - 5, x + 5, y + 5), fill='#ffd46b', outline='#7a4a10')
    elif t < LEGS:
        a, b = T(1, 'sledgehammer') + .15, T(1, 'cameras') + .1; im = shed(t, a, (a, b, b + .35, b + .7, b + 1.1)); cam = drift(t, HAM, T(1, 'cameras') - .5, (1.6, 270, 215), (1.8, 275, 210)) if t < T(1, 'cameras') - .5 else drift(t, T(1, 'cameras') - .5, LEGS, (1.7, 480, 215), (1.9, 500, 205)); stamp(h, 320, 56, 'FOR THE CAMERAS', AMBER, t, b, -3) if t > b else None
    elif t < ARR:
        im = shed(t); cam = drift(t, LEGS, ARR, (2.1, 120, 250), (2.5, 120, 280)); k = T(2, 'truncheons') - .3; tag(h, 26, 'TABLE LEGS', None, AMBER) if t < k else tag(h, 26, 'TRUNCHEONS', 'NOW:', CORAL)
    elif t < YRS:
        im = frost(B('hall'), .45); k = T(2, 'piece') - .1; stand(im, PINBALL, 190, 300, 1.35); brain(im, 'gasp', 430, 300, 1.35, t); q = ease(t, k, k + .16) - .25 * ease(t, k + .16, k + .5); baton(im, 446, mix(112, 186, q), mix(48, 4, q), 1.05)
        cam = drift(t, ARR, YRS, (1.05, 320, 190), (1.2, 330, 200)); d = ImageDraw.Draw(im); [d.line((430 + a, 196, 430 + a * 1.7, 176 - abs(a) * .1), fill='#fff6c8', width=2) for a in (-44, -26, 26, 44)] if k + .1 < t < k + .5 else None
        tag(h, 26, 'FOR PINBALL', 'ARRESTED', AMBER, 190) if t > T(2, 'pinball') - .05 else None; tag(h, 26, 'WITH PINBALL', 'ARRESTED', CORAL, 450) if t > k else None
    elif t < LANE:
        im = B('council'); L = Light((.95, .95, 1.)); L.pool(330, 220, 100, '#ffdca0', .45 + .03 * math.sin(t * 4)); im = L.apply(im); k = T(3, '1976') - .2 if '1976' in str(S.par[3]) else T(3, 'then') - .1; cam = drift(t, YRS, k, (1.0, 320, 180), (1.15, 320, 185)) if t < k else drift(t, k, LANE, (1.5, 325, 205), (2.4, 328, 210))
        if t < k: v = ease(t, YRS + .1, YRS + 1.7); tag(h, 26, str(round(mix(1942, 1976, v))), 'STILL BANNED', CORAL)
        else: tag(h, 26, 'EVIDENCE', '1976', AMBER)
    elif t < DID: im = playfield(t); cam = drift(t, LANE, DID, (1.0, 320, 180), (1.3, 320, 138)); tag(h, 252, 'IT WILL GO HERE', None, AMBER) if t > T(3, 'lane') - .1 else None
    elif t < COM: im = playfield(t, DID - .75); cam = (1.3, 320, 138); stamp(h, 320, 210, 'IT DID', MINT, t, DID + .42, -4, 'big')
    elif t < PLE:
        im = fires(t); a = T(5, 'burn') - .4; cam = drift(t, COM, a, (2.3, 480, 170), (1.7, 440, 185)) if t < a else drift(t, a, PLE, (1.9, 330, 230), (1.65, 380, 195)); w = T(5, 'leader') - .1
        if t < T(5, 'six') - .2: tag(h, 26, 'WEST VIRGINIA', '1948', AMBER)
        elif t < T(5, 'about') - .1: tag(h, 26, '600', 'CHILDREN', AMBER)
        elif t < w: tag(h, 26, '2,000', 'COMICS', CORAL)
        else: tag(h, 26, 'AGED 13', 'THE LEADER', AMBER)
    elif t < CHI: im = fires(t); cam = drift(t, PLE, CHI, (2.6, 510, 155), (3., 510, 145)); hot = PINK; stamp(h, 320, 44, 'TO TRY', PINK, t, T('pledge', 'try') - .05, -4, 'big') if t > T('pledge', 'try') - .05 else None
    else:
        im = fires(t); k = T(6, 'fire', 1) - .1 if str(S.par[6]).lower().count("'fire'") > 1 else T(6, 'talk') + .4; k = max(k, T(6, 'talk') + .3); cam = drift(t, CHI, S.duration, (1.0, 320, 180), (1.75, 185, 160))
        tag(h, 26, 'ILLINOIS', None, AMBER) if t < T(6, 'burned') else (card(h, 338, 60, 600, 128, "TODAY'S TALK", MINT), text(h, 469, 100, 'FIRE SAFETY', 'big', MINT, outline=0)) if t > k else None
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
