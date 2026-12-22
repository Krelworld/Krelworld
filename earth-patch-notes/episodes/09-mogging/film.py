"""Episode 9. Mogging: the word of the year, demonstrated by a pool, a loaf and a cat.
python3 film.py stills | draft | final     Timing follows the narration take, so a re-record re-cuts the film.
No real person is drawn.
"""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.silly import *
R = str(EP / 'assets/raw') + '/'; TAU = 2 * math.pi
TAKE = 11
S = Script(EP, TAKE, gaps=[.3, .35, .35, .45, .35, .35, .35], lead=.15, tail=3., maxgap=.14, cast={0: [('dict', .35)], 4: [('caption', .5)], 6: [('loaf', .55)]})
CAPS = S.captions(); T = S.at; V = Talk(S)
B = lambda n: back(R + n + '_00.png').copy()
def halves(n):
    im = cut(R + n + '_00.png'); xs = np.flatnonzero(np.array(im)[..., 3].any(0)); i = int(np.argmax(np.diff(xs))); a, b = im.crop((int(xs[0]), 0, int(xs[i]) + 1, im.height)), im.crop((int(xs[i + 1]), 0, int(xs[-1]) + 1, im.height)); return a.crop(a.getbbox()), b.crop(b.getbbox())
BIGMAN, MAN = halves('pair'); GOOD, SAD = halves('bread'); WALK = [cut(R + f'walker_0{k}.png') for k in (0, 2)]
def stand(im, s, x, foot, z=1., sx=1., sy=1., shadow='#0a0608'):
    s = s.resize((max(1, round(s.width * z * sx)), max(1, round(s.height * z * sy))), 0); ImageDraw.Draw(im).ellipse((x - s.width * .42, foot - 5, x + s.width * .42, foot + 5), fill=shadow); im.paste(s, (round(x - s.width / 2), round(foot - s.height)), s)
def twinkle(im, t, x0, y0, x1, y1, n=9, seed=0):
    d = ImageDraw.Draw(im)
    for k in range(n):
        r = random.Random(k * 7 + seed + int(t * 1.7 + k * .37) * 31); q = (t * 1.7 + k * .37) % 1; x, y = mix(x0, x1, r.random()), mix(y0, y1, r.random()); a = 7 * math.sin(q * math.pi)
        d.line((x - a, y, x + a, y), fill='#fff6c8'); d.line((x, y - a, x, y + a), fill='#fff6c8')
def gym(t, bigx=None, land=0., glow=0.):
    im = B('gym'); L = Light((1.05, 1.02, 1.05)); L.pool(90, 140, 110, '#ffb55e', .4 + .03 * math.sin(t * 5)); L.pool(272, 140, 110, '#ffb55e', .4); L.pool(210, 520, 150, '#ffdca0', .55 + .5 * glow); im = L.apply(im)
    sad = 1 - .06 * land; stand(im, MAN, 262, 566, 1.05, 1., sad)
    if bigx is not None: sq = math.sin(min(1, land) * math.pi) * .1 if land < 1 else 0; stand(im, BIGMAN, bigx, 572, 2.35, 1 + sq, 1 - sq + .012 * math.sin(t * 2.4)); twinkle(im, t, bigx - 90, 280, bigx + 90, 480, 10) if glow else None
    return im
def pool(t, k=.62):
    im = B('pool'); a = np.asarray(im).copy(); y = np.arange(385, 598); s = np.round(1.6 * np.sin(y * .5 + t * 3)).astype(int)
    for yy, ss in zip(y, s): w = int((yy - 375) * .42) + 12; x0, x1 = max(4, 182 - w), min(356, 182 + w); a[yy, x0:x1] = np.roll(a[yy, x0:x1], ss, 0)
    im = Image.fromarray(a); d = ImageDraw.Draw(im)
    for j in range(30):
        r = random.Random(j * 5)
        if math.sin(t * (1 + r.random()) + j) > .6: d.point((r.random() * 360, r.random() * 190), fill='#ffffff')
    return grade(im, (k, k, k * 1.1)) if k < 1 else im
def bars(t, up, fall=0.):
    """The chart: the pool stood on its end. Heights to scale. Then gravity."""
    im = pool(t, .5); d = ImageDraw.Draw(im); base = 440; sc = 250 / 2030; x0 = 60
    for x, v, c in ((206, 1776, '#8fa0d8'), (290, 1454, '#7485b8')):
        hh = v * sc * up; d.rectangle((x - 24, base - hh, x + 24, base), fill=c, outline=INK, width=2); d.polygon([(x - 8, base - hh), (x, base - hh - 18 * up), (x + 8, base - hh)], fill=c, outline=INK) if up > .5 else None
        for yy in range(int(base - hh + 10), base - 8, 13): [d.rectangle((xx, yy, xx + 4, yy + 5), fill='#ffe08a' if (xx * 7 + yy) % 5 else '#3a4a7c') for xx in range(x - 18, x + 18, 11)]
    n = round(2030 * sc * up); P = Image.new('RGBA', (52, max(4, n)), rgb('#2f9fd8') + (255,)); q = ImageDraw.Draw(P); [q.arc((4 + 20 * (j % 2), yy, 26 + 20 * (j % 2), yy + 9), 200, 340, fill='#a8e6ff', width=2) for j, yy in enumerate(range(8, P.height - 10, 17))]; q.rectangle((0, 0, 51, P.height - 1), outline='#e8edf7', width=4)
    if fall <= 0: im.paste(P, (x0 - 26, base - P.height), P)
    else:
        P = P.rotate(-90 * fall, resample=0, expand=True); th = math.radians(90 * fall); cx = x0 + 26 + (n / 2) * math.sin(th) - 26 * math.cos(th); cy = base - (n / 2) * math.cos(th) - 26 * math.sin(th); im.paste(P, (round(cx - P.width / 2), round(cy - P.height / 2)), P)
    d.rectangle((0, base, 360, base + 3), fill='#e8edf7'); return im
def kitchen(t, sad=0., talk=0.):
    im = B('kitchen'); L = Light((1.02, 1, 1.02)); L.pool(262, 240, 120, '#ff9a4a', .55 + .1 * math.sin(t * 9) * math.sin(t * 4)); L.pool(150, 390, 120, '#ffe0a0', .75); im = L.apply(im); d = ImageDraw.Draw(im)
    for k in range(12): an = k * TAU / 12 + t * .25; d.polygon([(140, 372), (140 + 130 * math.cos(an - .07), 372 + 130 * math.sin(an - .07)), (140 + 130 * math.cos(an + .07), 372 + 130 * math.sin(an + .07))], fill='#c98a3a') if False else None
    stand(im, GOOD, 122, 442, .92, shadow='#2a1408'); twinkle(im, t, 60, 330, 190, 430, 7, 3)
    if sad: stand(im, SAD, 262, 436, .78, 1 + .1 * sad + .05 * talk, 1.25 - .35 * sad - .1 * talk, shadow='#2a1408')
    return im
def lane(t, x):
    im = B('lane'); L = Light((1.06, 1.04, 1.04)); L.pool(100, 285, 70, '#ffb55e', .5 + .05 * math.sin(t * 7)); L.pool(292, 285, 70, '#ffb55e', .5); im = L.apply(im); a = np.asarray(im).astype(np.float32); y = np.arange(H)[:, None, None]; xx = np.arange(W)[None, :, None]; f = np.exp(-((y - 380) / 70.) ** 2) * (.22 + .1 * np.sin(xx * .02 + t * .6)); im = Image.fromarray((a * (1 - f) + np.array([178, 200, 208]) * f).astype(np.uint8))
    step = int(t * 1.6) % 2; s = WALK[0]; s = s.rotate(2.5 * math.sin(t * 1.6 * math.pi), resample=0); stand(im, s, x, 572 - abs(2 * math.sin(t * 1.6 * math.pi)), 1.5); return im
def sofa(t, slow=0.):
    im = B('sofa'); b = 1 + .018 * math.sin(t * 1.9); box = (128, 335, 262, 422); c = im.crop(box); h2 = round(c.height * b); c = c.resize((c.width, h2), 0); im.paste(c.crop((0, 0, c.width, c.height)), (box[0], box[3] - h2), oval(c.width, h2)) if h2 >= box[3] - box[1] else None
    tw = im.crop((246, 384, 300, 452)); dx = round(3 * max(0, math.sin(t * 2.6)) ** 3); im.paste(tw, (246 + dx, 384), oval(54, 68)) if dx else None
    L = Light((1.0, .98, 1.0)); L.pool(76, 290, 130, '#ffc36b', .6 + .02 * math.sin(t * 6)); L.pool(190, 370, 130, '#ffd9a0', .55 + .2 * slow); return L.apply(im)

DICT, CAPN, LOAF = T('dict'), T('caption'), T('loaf')
THUD = T('dict', 'made') - .1; WHO = T(0) - .14; MOG = T(0, 'mogging') - .1; OUT = T(1) - .14; NEXT = T(1, 'preferably') - .12; GYMS = T(2) - .14; DARK = T(2, 'and') - .1; AMOG = T(2, 'amog') - .12; WH = T(3) - .14; CHART = T(3, 'chart') - .1; SHOUT = CAPN - .1; LONG = T(4) - .14; LIE = T(4, 'it') - .12; BREAD = T(5) - .14; YOURS = T(5, 'loaf') - .15; OLD = T(6) - .14; CAT = T(7) - .14; SOFA = T(7, 'from') - .15; END = T(7, end=True) + .1
CUTS = [0, THUD, WHO, MOG, OUT, NEXT, GYMS, DARK, AMOG, WH, CHART, SHOUT, LONG, LIE, BREAD, YOURS, LOAF - .1, OLD, CAT, SOFA, END]
def scene(t):
    h = hud(); cap_y = 484; cam = (1., 180, 320); hot = PINK if any(V.on(t, n) for n in S.cast) else AMBER; plain = True
    if t < GYMS:
        k = clamp((t - THUD) / .16); land = clamp((t - THUD - .16) / .3); sh = 5 * math.sin(t * 70) * (1 - land) if THUD + .16 < t < THUD + .46 else 0; close = ease(t, NEXT + .1, T(1, 'next') + .2); x = mix(118, 172, close); glow = 1 if t > OUT else 0
        im = gym(t, x if t > THUD else None, land if t > THUD + .16 else 0, glow)
        if THUD < t < THUD + .16: im = gym(t); stand(im, BIGMAN, 118, mix(330, 572, k * k), 2.35)
        cam = (mix(1.72 + .08 * min(t, THUD), 1.12, ease(t, THUD - .1, THUD + .2)), mix(252, 184, ease(t, THUD - .1, THUD + .2)), mix(500, 400, ease(t, THUD - .1, THUD + .2)) + sh)
        if t < WHO: tag(h, 60, 'COLLINS DICTIONARY', None, AMBER)
        elif t < OUT: note(h, 60, 'WORD OF THE YEAR 2026'); stamp(h, 170, 112, 'MOGGING', PINK, t, MOG + .04, -4, 'big')
        else: tag(h, 60, 'OUTSHINING', None, AMBER) if t < NEXT else tag(h, 60, 'FROM HERE', 'PREFERABLY', PINK)
    elif t < WH:
        q = (t - GYMS) / (WH - GYMS); im = gym(t, 118); dk = ease(t, DARK, DARK + .5); im = grade(im, (1 - .6 * dk, 1 - .62 * dk, 1 - .5 * dk)); cam = (1.35, 184, mix(430, 390, q))
        if t < DARK: tag(h, 60, 'THE GYM', 'ORIGINS:', AMBER)
        elif t < AMOG: tag(h, 60, 'THE INTERNET', 'ORIGINS:', CORAL); note(h, 112, 'UNPLEASANT CORNERS NOT SHOWN')
        else:
            plate(h, 58, 56, 282, 160, AMBER); c = [AMOG, T(2, 'alpha'), T(2, 'male'), T(2, 'male') + .25, T(2, 'group')]
            for i, (w, a) in enumerate(zip(('ALPHA', 'MALE', 'OF THE', 'GROUP'), c[1:])): text(h, 88, 74 + 23 * i, w[0], 'l', AMBER, 'mm', 0); text(h, 106, 74 + 23 * i, w, 'm', CREAM, 'lm', 0) if t > a - .06 else None
    elif t < CHART: q = (t - WH) / (CHART - WH); im = pool(t, 1.); cam = (mix(1.05, 1.18, q), 182, mix(320, 370, q)); tag(h, 60, 'THE WHITE HOUSE', '4 JUNE 2026', AMBER)
    elif t < BREAD:
        up = ease(t, CHART, CHART + .9); fall = clamp((t - LIE - .5) / .42) ** 2 if t > LIE else 0; bump = 4 * math.sin(t * 60) * clamp(1 - (t - LIE - .92) / .35) if t > LIE + .92 else 0; im = bars(t, up, fall); cam = (1.02, 180, 322 + bump)
        if SHOUT < t < LONG: plain = False; chunky(h, CAPS, t, 100); cam = (1.08, 180 + 3 * math.sin(t * 60), 322)
        elif t < SHOUT: tag(h, 54, "BIGGER THAN SKYSCRAPERS'", "'OUR POOL IS", AMBER, 166)
        elif t < LIE: tag(h, 54, 'MOGGED', None, PINK)
        elif t > LIE + .92: tag(h, 54, 'LYING DOWN', 'THE POOL IS', MINT)
        if up > .9 and fall <= 0: note(h, 156, 'POOL 2,030 FT', AMBER, 72); note(h, 164, 'WTC 1,776', CREAM, 206); note(h, 208, 'EMPIRE STATE 1,454', CREAM, 243)
        cap_y = 484
    elif t < OLD:
        sad = ease(t, YOURS, YOURS + .2) * mix(.25, 1, ease(t, T(5, 'proving'), T(5, 'proving') + 1.)); im = kitchen(t, sad if t > YOURS else 0, abs(math.sin((t - LOAF) * 15)) if V.on(t, 'loaf') else 0); k = ease(t, LOAF - .2, LOAF + .1); cam = (mix(1.35, 1.9, k), mix(180, 252, k), mix(384, 392, k))
        if t < YOURS: tag(h, 60, 'SOURDOUGH', "YOUR FRIEND'S", AMBER)
        elif t < LOAF - .1: tag(h, 60, 'ALSO BREAD', 'YOURS:', CORAL)
    elif t < CAT: q = (t - OLD) / (CAT - OLD); im = lane(t, mix(118, 178, q)); cam = (1.2, 180, 410); tag(h, 60, 'TO MOG', '1800S', SKY) if t < T(6, 'walk') - .1 else tag(h, 60, 'SLOWLY BUT STEADILY', 'TO MOG:', SKY)
    else:
        q = ease(t, CAT, SOFA); z = ease(t, SOFA, S.duration); im = sofa(t, z); cam = (mix(mix(1.2, 1.7, q), 3.1, z), mix(mix(180, 196, q), 158, z), mix(mix(340, 360, q), 338, z))
        if t < T(7, 'according') - .1: tag(h, 60, 'THE MOGGY', None, AMBER)
        elif t < SOFA: tag(h, 60, 'STILL MOGGING YOU', None, PINK)
        elif t > END + .35: stamp(h, 170, 100, 'MOGGED', PINK, t, END + .35, -4, 'big')
    if plain: caption(h, CAPS, t, cap_y, hot)
    return im, cam, h
def frame(t): im, cam, h = scene(t); return finish(shoot(im, *cam), h)
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills': stills(frame, [float(x) for x in sys.argv[3:]] or [round(a + f * (b - a), 2) for a, b in zip(CUTS, CUTS[1:] + [S.duration]) for f in ((.25, .85) if b - a > 1.9 else (.6,))], sys.argv[2])
    elif mode == 'cuts': print(S.duration, [round(c, 2) for c in CUTS], [(n, round(T(n), 2), round(T(n, end=True), 2)) for n in S.cast])
    else:
        from mix import mixdown; wav = mixdown(); render(frame, S.duration, wav, EP / 'exports' / ('draft.mp4' if mode == 'draft' else 'mogging-final.mp4'), mode == 'draft'); S.srt(EP / 'exports/mogging.srt')
