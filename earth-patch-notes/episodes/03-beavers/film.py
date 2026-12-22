"""Episode 3. Idaho parachutes its beavers, 1948.
python3 film.py stills | draft | final     Timing follows the narration take, so a re-record re-cuts the film.
"""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.stage import *
import random
R = str(EP / 'assets/raw') + '/'
TAKE = 101
S = Script(EP, TAKE, gaps=[.45, .45, .5, .45, .5, .5, .45], lead=.12, tail=2.4, maxgap=.26, subs=[('seventy-six', '76')])
CAPS = S.captions(); T = S.at

# ---------------------------------------------------------------- the cast, cut from their sheets
SHEET = {'walk': (5, 35, 140, 107), 'sit': (151, 26, 251, 115), 'stand': (11, 131, 122, 242), 'face': (149, 146, 239, 234)}
@lru_cache(None)
def beaver(pose, flip=False, young=False, eyes='open', size=1.):
    im = art(R + 'beavers_00.png').crop(SHEET[pose]).copy(); a = np.array(im); a[..., 3] = np.where(a[..., 3] > 100, 255, 0)
    if young:                                                                         # the grey muzzle is an old beaver's
        c = a[..., :3].astype(int); lim = 60 if pose != 'walk' else 40; g = (c.max(2) - c.min(2) < 34) & (c.max(2) > 82) & (np.arange(a.shape[0])[:, None] < lim * (1.4 if pose == 'face' else 1))
        if pose == 'walk': g &= np.arange(a.shape[1])[None] > 90
        a[g, :3] = np.clip(c[g] * np.array([1.18, .86, .60]), 0, 255)
    im = Image.fromarray(a); d = ImageDraw.Draw(im); E = {'face': ((24, 25), (62, 25), 5), 'sit': ((27, 11), (47, 11), 3)}.get(pose)
    if E:
        for x, y in E[:2]:
            r = E[2]
            if eyes == 'shut': d.rectangle((x - r, y - 2, x + r, y + 2), fill='#a65c26'); d.line((x - r, y + 1, x + r, y + 1), fill='#1a0f16')
            elif eyes in ('up', 'left', 'right') and pose == 'face':
                d.rectangle((x - r, y - 3, x + r, y + 3), fill='#fff5e4'); d.line((x - r, y - 4, x + r, y - 4), fill='#1a0f16'); dx, dy = {'up': (0, -1), 'left': (-2, 1), 'right': (2, 1)}[eyes]; d.rectangle((x + dx - 2, y + dy - 2, x + dx + 2, y + dy + 1), fill='#120c18')
            elif eyes in ('up', 'left', 'right'):
                d.rectangle((x - r, y - 1, x + r, y + 2), fill='#fff5e4'); dx, dy = {'up': (0, -1), 'left': (-2, 0), 'right': (2, 0)}[eyes]; d.rectangle((x + dx - 1, y + dy, x + dx + 1, y + dy + 1), fill='#120c18')
    if flip: im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    if size != 1: im = im.resize((round(im.width * size), round(im.height * size)), Image.Resampling.BOX if size < 1 else 0); im.putalpha(im.getchannel('A').point(lambda v: 255 * (v > 120)))
    return im
def blink(t, k=0): return 'shut' if (t * .43 + k * .37) % 1 < .055 else 'open'
@lru_cache(None)
def crate(kind, size=1.):
    im = art(R + 'box_00.png').crop((0, 28, 110, 101) if kind == 'shut' else (122, 26, 255, 109)); im = im.copy(); im.putalpha(im.getchannel('A').point(lambda v: 255 * (v > 100)))
    if size != 1: im = im.resize((round(im.width * size), round(im.height * size)), Image.Resampling.BOX); im.putalpha(im.getchannel('A').point(lambda v: 255 * (v > 120)))
    return im
@lru_cache(None)
def rim(size=1.):
    """The front walls of the open crate, to hide whatever is sitting in it."""
    a = np.array(crate('open')); y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]; line = np.where(x < 62, 45 + (x - 31) * .61, 64 - (x - 62) * .47); a[y < line, 3] = 0; im = Image.fromarray(a)
    if size != 1: im = im.resize((round(im.width * size), round(im.height * size)), Image.Resampling.BOX); im.putalpha(im.getchannel('A').point(lambda v: 255 * (v > 120)))
    return im
def shutbox(im, x, y, t, size=1., n=2, look=0):
    """Closed crate, with somebody looking out."""
    b = crate('shut', size).copy(); d = ImageDraw.Draw(b); s = size
    for k in range(n):
        cx, cy = (54 + 27 * k) * s, (48 - 7 * k) * s; w = 10 * s; h = max(2, 4 * s); d.rectangle((cx - w, cy - h, cx + w, cy + h), fill='#140d18')
        if blink(t, k + 1) == 'open':
            for q in (-1, 1): ex = cx + q * 4.6 * s; r = max(1, 2.6 * s); d.rectangle((ex - r, cy - r, ex + r, cy + r), fill='#fff5e4'); d.rectangle((ex - r / 2 + look * s, cy - r / 2, ex + r / 2 + look * s, cy + r / 2), fill='#140d18')
    put(im, b, x, y)
def openbox(im, x, y, inside=(), size=1., clip=True):
    """inside: [(sprite, dx, dy)] drawn between the back and the front walls."""
    put(im, crate('open', size), x, y); b = crate('open', size); X0, Y0 = round(x - b.width / 2), round(y - b.height / 2)
    for sp, dx, dy in inside:
        if clip:
            sp = np.array(sp); gy, gx = np.mgrid[0:sp.shape[0], 0:sp.shape[1]]; gx = (gx + round(x + dx - sp.shape[1] / 2) - X0) / size; gy = (gy + round(y + dy - sp.shape[0] / 2) - Y0) / size
            sp[gy > np.where(gx < 62, 45 + (gx - 31) * .61, 64 - (gx - 62) * .47) + 3, 3] = 0; sp = Image.fromarray(sp)
        put(im, sp, x + dx, y + dy)
    put(im, rim(size), x, y)
@lru_cache(None)
def canopy(k=0, size=1.):
    im = trim(R + f'chute_0{k}.png'); return im if size == 1 else scaled(R + f'chute_0{k}.png', round(im.width * size), round(im.height * size))
def rig(im, x, y, t, size=1., swing=5., boxsize=.55, phase=0., n=2):
    """A crate under its parachute. (x, y) is the crate."""
    L = Image.new('RGBA', (240, 300), (0, 0, 0, 0)); c = canopy(0, size); bs = boxsize * size; bh = crate('shut', bs).height; yb = 250; shutbox(L, 120, yb, t + phase, bs, n)
    top = yb - bh / 2 + 3; L.paste(c, (120 - c.width // 2, round(top - c.height)), c); a = swing * math.sin(t * 1.9 + phase)
    L = L.rotate(a, resample=0, center=(120, yb - 180)); im.paste(L, (round(x - 120), round(y - yb)), L)

# ---------------------------------------------------------------- places
def back(n): return Image.open(R + n).convert('RGB') if n else None
back = lru_cache(None)(lambda n: Image.open(R + n).convert('RGB'))
@lru_cache(None)
def dam():
    a = np.asarray(back('meadow_00.png')).copy(); b = np.asarray(back('meadow_dam_00.png')); u = np.clip(np.arange(512) / 60, 0, 1)[:, None, None]; a[100:612] = (a[100:612] * (1 - u) + b * u).astype(np.uint8); return Image.fromarray(a)
CLOUDS = [(random.Random(k).randrange(0, 420), random.Random(k + 50).randrange(20, 330), random.Random(k + 9).randrange(18, 46)) for k in range(9)]
def cloud(d, x, y, w):
    for dx, dy, r in ((-.5, .1, .28), (-.18, -.12, .38), (.2, -.02, .34), (.52, .12, .24)): d.ellipse((x + dx * w - r * w, y + dy * w - r * w * .62, x + dx * w + r * w, y + dy * w + r * w * .62), fill='#ffe9c4')
    d.rectangle((x - w * .74, y + w * .1, x + w * .72, y + w * .26), fill='#f3cfa0')
def sky(t, vx=0., vy=0., shift=0):
    im = back('valley_00.png').copy() if not shift else Image.fromarray(np.roll(np.asarray(back('valley_00.png')), 0, 0)); d = ImageDraw.Draw(im)
    for k, (x, y, w) in enumerate(CLOUDS):
        z = .6 + w / 46; cloud(d, (x + vx * z * t) % 520 - 80, (y + vy * z * t) % 420 - 50, w)
    return im
def ripple(im, t, y0, y1, amp=1.2):
    a = np.asarray(im).copy()
    for y in range(y0, y1): a[y] = np.roll(a[y], round(amp * math.sin(y * .55 + t * 3.1) * (y - y0) / (y1 - y0)), 0)
    return Image.fromarray(a)
def glints(im, t, n, box, col='#ffe6a8', need=130):
    """Sparkle only where the painting is already bright: water, not grass."""
    d = ImageDraw.Draw(im); src = im.load(); rng = random.Random(4)
    for k in range(n):
        x, y = rng.randrange(box[0], box[2]), rng.randrange(box[1], box[3]); p = src[x, y]
        if sum(p) / 3 > need and math.sin(t * 3 + k * 1.7) > .55: d.line((x - 1, y, x + 2, y), fill=col)
def arms(im, x, y):
    """Fish and Game, from above."""
    d = ImageDraw.Draw(im)
    for s in (-1, 1):
        a, b = x + s * 58, x + s * 34
        d.polygon([(a - 11, -5), (a + 11, -5), (b + 9, y - 12), (b - 9, y - 12)], fill='#b98d55', outline='#2a1a1e'); d.polygon([(a + s * 3, -5), (a + s * 10, -5), (b + s * 8, y - 13), (b + s * 2, y - 13)], fill='#94693d'); L = max(1, y - 12)
        for k, f in enumerate((.97, .9, .8, .66, .5)): X, Y = mix(a, b, f), L * f; d.line((X - 9, Y - 3 * (k % 2), X + 5 - k, Y + 3), fill='#7c5530')
        d.rectangle((b - 10, y - 15, b + 10, y - 9), fill='#8a5f36', outline='#2a1a1e'); d.ellipse((b - 11, y - 11, b + 11, y + 13), fill='#e0a273', outline='#2a1a1e')
        for k in range(3): d.line((b - s * 9, y - 3 + k * 5, b + s * 1, y - 2 + k * 5), fill='#9c5f45')
def shadow(im, x, k=1.):
    """Two hats arrive before the men do."""
    m = Image.new('L', im.size, 0); d = ImageDraw.Draw(m)
    for q, h in ((0, 0), (62, 26)):
        X = x + q; d.polygon([(X - 24, 640), (X + 34, 640), (X + 22, 500 + h), (X - 6, 500 + h)], fill=150); d.ellipse((X - 6, 472 + h, X + 20, 506 + h), fill=150); d.ellipse((X - 20, 478 + h, X + 34, 490 + h), fill=150); d.rectangle((X - 5, 462 + h, X + 19, 484 + h), fill=150)
    im.paste((14, 12, 34), (0, 0), m.point(lambda v: int(v * k)))
def tag(h, y, a, b=None, c=AMBER, w=None):
    w = round(w or max(width(a, 'm'), width(b or '', 's')) + 26) // 2; plate(h, 170 - w, y, 170 + w, y + (46 if b else 28), c)
    if b: text(h, 170, y + 12, b, 's', CREAM, outline=0); text(h, 170, y + 31, a, 'm', c, outline=0)
    else: text(h, 170, y + 14, a, 'm', c, outline=0)

# ---------------------------------------------------------------- cut list, keyed to the voice
WRONG = T(0, 'some') - .1; GIVE = T(0, 'so') - .1; MOVE = T(1) - .1; MULE = T(1, 'but') - .1; BOX = T(2) - .12; TEST = T(3) - .12
D1 = T(3, 'dropped') - .14; D2 = T(3, 'again') - .12; D3 = T(3, 'and', 1) - .1; OUT = T(4) - .15; END = T(4, 'in') - .12; YEAR = T(5) - .15; LATER = T(5, 'a') - .12
HIM = T(6) - .12; OFF = T(7) - .18; STAY = T(7, 'he') - .1
CUTS = [0, WRONG, GIVE, MOVE, MULE, BOX, TEST, D1, D2, D3, OUT, END, YEAR, LATER, HIM, OFF, STAY]
SHUT = T(4, 'himself') + .12
def lands(t, t0, dur, x, y, im, pose, k):
    """One test drop: falls, lands, springs open."""
    hit = t0 + dur
    if t < hit: u = (t - t0) / dur; rig(im, x, mix(-40, y, u ** 1.25), t, 1., 3, .8, k, 1)
    else:
        q = t - hit; j = 7 * math.exp(-q * 9) * abs(math.sin(q * 24)); c = canopy(0); w = c.resize((c.width, max(8, round(c.height * max(.12, 1 - q * 2.6)))), 0)
        if q < .75: put(im, w, x + 70 * min(1, q * 1.6), y - 46 + 60 * min(1, q * 2), alpha=1 - ease(q, .4, .75))
        up = min(1, q / .10); openbox(im, x, y - j, [(beaver(pose, eyes='shut' if q < .12 else ('open' if k < 2 else blink(t))), 14 if pose == 'sit' else 6, 18 - 40 * up)])
        d = ImageDraw.Draw(im)
        for i in range(9):
            a = i / 9 * math.pi; r = 46 + 60 * q
            if q < .35: d.rectangle((x + r * math.cos(a), y + 30 - 26 * q * math.sin(a) * 2, x + r * math.cos(a) + 3, y + 32 - 26 * q * math.sin(a) * 2), fill='#d8bf86')
def scene(t):
    h = hud(); cap_y = 448
    if t < WRONG:                                                                     # 1. a crate, a parachute, somebody inside
        im = sky(t, 5, -26); rig(im, 180 + 5 * math.sin(t * .9), 262 + 8 * t, t, 1.25, 6, .62); cam = (1.42 + .05 * t, 180, 218 + 7 * t); cap_y = 476; tag(h, 62, '1948', 'IDAHO')
    elif t < GIVE:                                                                    # 2. the wrong place
        q = t - WRONG; im = ripple(back('orchard_00.png').copy(), t, 470, 640); glints(im, t, 260, (60, 380, 330, 640)); L = Light((1, 1, 1)); L.pool(262, 338, 60, '#ffb75e', .25 + .04 * math.sin(t * 8)); im = L.apply(im)
        put(im, beaver('sit', eyes='open' if q < .7 else ('right' if q < 1.05 else blink(t))), 166, 448 + (0 if q > .1 else 6)); cam = (1.55 + .10 * q, 178, 430); cap_y = 470
        if t > T(0, 'wrong') - .05: tag(h, 62, 'WRONG PLACE', None, CORAL)
    elif t < MOVE:                                                                    # 3. so
        q = t - GIVE; im = sky(t, 5, -22)
        for k, (x, y, z) in enumerate(((60, 120, .5), (300, 60, .45), (240, 190, .55), (110, 262, .7), (262, 330, .8))): rig(im, x + 4 * math.sin(t + k), y - 70 + 34 * q * (1 + z), t, z, 6, .7, k * 1.3)
        cam = (1.08 + .05 * q, 180, 300)
    elif t < MULE:                                                                    # 4. no roads
        q = t - MOVE; im = back('valley_00.png').copy(); d = ImageDraw.Draw(im); pts = [(20, 632), (74, 585), (128, 566), (112, 538), (152, 512), (196, 494), (180, 474), (160, 462)]; n = 60; u = clamp((q - .3) / 1.7); tot = len(pts) - 1
        for k in range(int(n * u)):
            f = k / n * tot; i = int(f); x, y = mix(pts[i][0], pts[i + 1][0], f - i), mix(pts[i][1], pts[i + 1][1], f - i)
            if (k + int(t * 6)) % 3: d.rectangle((x - 1, y - 1, x + 1, y + 1), fill=AMBER, outline=None)
        if u >= 1:
            r = 6 + 3 * math.sin(t * 7); d.ellipse((160 - r, 456 - r * .5, 160 + r, 456 + r * .5), outline=MINT); d.polygon([(160, 456), (154, 440), (166, 440)], fill=MINT); d.ellipse((153, 431, 167, 445), fill=MINT, outline=INK)
        cam = (1.35 + .06 * q, 160, 470); cap_y = 470
        if t > T(1, 'no') - .05: tag(h, 62, 'ROADS   0', None, CORAL)
    elif t < BOX:                                                                     # 5. the mule's opinion
        q = t - MULE; im = back('mule_00.png').copy(); live = t > T(1, 'live') - .1; sp = T(1, 'spooky')
        if live:                                                                      # the cargo is not sitting still
            c = im.crop((118, 322, 218, 392)); j = lambda k: round(2.2 * math.sin(t * 31 + k) * (.4 + .6 * (math.sin(t * 5) > -.2))); im.paste(c, (118 + j(0), 322 + min(0, j(2))))
            d = ImageDraw.Draw(im)
            for bx, by in ((140, 366), (163, 363)):
                if blink(t, bx) == 'open': d.rectangle((bx - 3 + j(0), by - 2, bx + 3 + j(0), by + 2), fill='#140d18'); d.point([(bx - 2 + j(0), by), (bx + 2 + j(0), by)], fill='#fff5e4'); d.point([(bx - 2 + j(0), by - 1), (bx + 2 + j(0), by - 1)], fill='#fff5e4')
        z = ease(t, T(1, 'became') - .1, sp + .15); sh = 1.3 * math.sin(t * 60) * (sp < t < sp + .45); cam = (mix(1.2 + .03 * q, 2.15, z), mix(172, 236, z) + sh, mix(370, 322, z)); cap_y = 470
        if t > T(1, 'officially') - .05:
            plate(h, 52, 58, 288, 142, AMBER); text(h, 170, 71, 'OFFICIAL REPORT', 's', CREAM, outline=0)
            if t > sp - .05: text(h, 170, 93, '"SPOOKY"', 'm', CORAL, outline=0)
            if t > T(1, 'quarrelsome') - .05: text(h, 170, 122, '"QUARRELSOME"', 'm', CORAL, outline=0)
    elif t < TEST:                                                                    # 6. the design
        q = t - BOX; im = Image.new('RGB', (W, H), '#142a58'); d = ImageDraw.Draw(im)
        for k in range(0, 660, 20): c = '#1f3a72' if k % 100 else '#2b4c8c'; d.line((0, (k + 0) % 660, W, k), fill=c); d.line((k, 0, k, H), fill=c)
        in1, in2, shut, par, land, opn = T(2, 'two'), T(2, 'beavers'), T(2, 'inside') + .3, T(2, 'one'), T(2, 'landing'), T(2, 'opened') - .02
        gy = 440; d.line((40, gy, 320, gy), fill='#6f93d6'); [d.line((x, gy, x - 8, gy + 8), fill='#4a6cb0') for x in range(48, 322, 12)]; pop = lambda a: ease(t, a, a + .16)
        lift = 0
        if t >= land: u = clamp((t - land + .05) / (opn - land)); lift = 0 if t >= opn else 150 * (1 - u ** 1.6) if u > 0 else 0
        rise = 150 * ease(t, land - .45, land - .06) if t < land else lift; by = gy - 34 - (rise if t < opn else 0)
        if t < shut:
            ins = [(beaver('sit', size=.62, eyes=blink(t, 1)), -24, -20 - 160 * (1 - pop(in1))), (beaver('sit', True, True, size=.62), 28, -8 - 160 * (1 - pop(in2)))]
            openbox(im, 180, by, [i for i, a in zip(ins, (in1, in2)) if t > a])
        elif t < opn:
            if t > par - .05: c = canopy(0, 1.5); put(im, c, 180, by - 28 - c.height / 2 - 300 * (1 - ease(t, par, par + .45)))
            shutbox(im, 180, by, t)
        else:
            q2 = t - opn; hop = 26 * abs(math.sin(min(q2 * 7, math.pi))); c = canopy(0, 1.5)
            if q2 < .6: w = c.resize((c.width, max(6, round(c.height * max(.08, 1 - q2 * 2.2))))); put(im, w, 180 + 60 * q2, gy - 40 - w.height / 2 * (1 - q2), alpha=1 - ease(q2, .3, .6))
            openbox(im, 180, by, [(beaver('sit', size=.62, eyes='shut' if q2 < .15 else 'open'), -24, -20 - hop), (beaver('sit', True, True, size=.62), 28, -8 - hop * .8)])
        plate(h, 66, 58, 274, 134, BLUE); text(h, 170, 71, 'PACKING LIST', 's', CREAM, outline=0)
        if t > in1 - .05: text(h, 84, 93, 'BEAVERS', 'm', CREAM, 'lm', 0); text(h, 256, 93, '2', 'm', AMBER, 'rm', 0)
        if t > par - .05: text(h, 84, 117, 'PARACHUTES', 'm', CREAM, 'lm', 0); text(h, 256, 117, '1', 'm', AMBER, 'rm', 0)
        cam = (1.42 + .012 * q, 180, 372); cap_y = 476
    elif t < D1:                                                                      # 7. the volunteer
        q = t - TEST; im = back('airfield_00.png').copy(); nm = T(3, 'geronimo') - .05; put(im, beaver('sit', eyes='left' if .9 < q < 1.3 else ('right' if 1.3 < q < 1.7 else blink(t))), 190, 436, shadow=3); z = ease(t, T(3, 'one') - .1, nm + .2)
        cam = (mix(1.2, 2.5, z), mix(180, 184, z), mix(373, 434, z)); cap_y = 480
        if t > nm: tag(h, 62, 'GERONIMO', 'TEST BEAVER', MINT, 150)
    elif t < OUT:                                                                     # 8. again, and again
        im = back('airfield_00.png').copy(); k = 0 if t < D2 else 1 if t < D3 else 2; t0 = (D1, D2, D3)[k]; lands(t, t0, (.50, .30, .28)[k], (180, 120, 246)[k], (442, 448, 444)[k], im, ('stand', 'sit', 'sit')[k], k)
        cam = ((1.12, 1.30, 1.55)[k] + .06 * (t - t0), (180, 140, 236)[k], (354, 394, 432)[k]); tag(h, 62, ('TEST DROP', 'AGAIN', 'AND AGAIN')[k], None, (AMBER, AMBER, CORAL)[k]); cap_y = 482
        hit = t0 + (.50, .30, .28)[k]; q = t - hit; cam = (cam[0], cam[1], cam[2] + (5 * math.exp(-q * 12) * math.sin(q * 60) if q > 0 else 0))
    elif t < END:                                                                     # 9. climbs out, picked up
        q = t - OUT; im = back('airfield_00.png').copy(); w1 = T(4, 'climbed') - .2; u = ease(t, w1, w1 + .75); grab = T(4, 'someone'); up = ease(t, T(4, 'pick'), T(4, 'up') + .22); x, y = mix(214, 118, u), 446 - 8 * abs(math.sin(u * 12)); openbox(im, 222, 454, [(beaver('walk', True), -8, -26)] if u <= 0 else (), clip=False)
        if u > 0:
            if t < w1 + .8: put(im, beaver('walk', True), x, y, shadow=2)
            else:
                yy = 436 - 420 * up * up; put(im, beaver('sit', eyes='up' if grab < t < grab + .5 else 'shut' if up > .05 else 'open'), 118, yy, shadow=3 if up == 0 else 0)
                g = ease(t, grab - .1, T(4, 'pick')); 
                if g > 0: arms(im, 112, mix(150, 428, g) if up == 0 else yy - 8)
        zz = ease(t, w1 + .6, grab + .3); cam = (mix(1.25, 1.75, zz), mix(170, 128, zz), mix(384, 410, zz)); cap_y = 484
    elif t < YEAR:                                                                    # 10. acceptance
        q = t - END; im = back('airfield_00.png').copy(); sh = ease(t, T(4, 'when') - .2, T(4, 'coming') + .25); go = T(4, 'he', 2) - .1; u = clamp((t - go) / (SHUT - .28 - go))
        shadow(im, mix(-150, 24, sh), .8)
        if t < go: openbox(im, 226, 452); put(im, beaver('sit', eyes='left' if t > T(4, 'when') + .1 else blink(t)), 118, 436, shadow=3)
        elif u < .72: k = u / .72; openbox(im, 226, 452) if k < .55 else None; put(im, beaver('walk'), mix(118, 214, k), 440 - 14 * k - 6 * abs(math.sin(k * 14)), shadow=2); 
        elif t < SHUT: openbox(im, 226, 452, [(beaver('sit', eyes='shut' if u > .9 else 'open'), 12, -20)])
        if go <= t and .55 * .72 <= u < .72:
            im2 = back('airfield_00.png').copy(); shadow(im2, mix(-150, 24, sh), .8); k = u / .72; openbox(im2, 226, 452, [(beaver('walk'), mix(118, 214, k) - 226, -12 - 14 * k - 6 * abs(math.sin(k * 14)))], clip=k > .85); im = im2
        if t >= SHUT: shutbox(im, 226, 450 - 4 * math.exp(-(t - SHUT) * 14), t, 1., 1, look=-1)
        z = ease(t, go, SHUT + .2); cam = (mix(1.28, 2.0, z), mix(168, 220, z), mix(390, 446, z)); cap_y = 484
    elif t < LATER:                                                                   # 11. seventy-six
        q = t - YEAR; im = sky(t, -14, 0); px = -70 + 170 * q; dr = [(YEAR + .35 + .26 * k) for k in range(11)]
        for k, a in enumerate(dr):
            if t > a:
                g = t - a; x0 = -70 + 170 * (a - YEAR) - 12; z = .42 + .03 * (k % 3); y = 236 + 26 * min(g, .35) / .35 * 1.4 + 34 * max(0, g - .35)
                if g < .35: b = crate('shut', .3); put(im, b, x0 + 30 * g, y)
                else: rig(im, x0 + 12 + 5 * math.sin(t + k), y + 24, t, z * min(1, .4 + (g - .35) * 3), 7, .68, k)
        flying(im, px, 214, t); cam = (1.1, 180, 330); n = round(76 * clamp((t - T(5, '76' if False else 'seventy-six') + .1) / 1.1)); lost = t > T(5, 'one') - .05; d = ImageDraw.Draw(h); plate(h, 28, 58, 312, 144, MINT)
        for k in range(n):
            x, y = 41 + (k % 19) * 14, 72 + (k // 19) * 12; c = MINT
            if lost and k == 46: c = CORAL if int(t * 8) % 2 and t < T(5, 'one') + .7 else '#4a5470'
            d.rectangle((x, y, x + 7, y + 6), fill=c); d.point([(x, y - 1), (x + 7, y - 1)], fill=c); d.point([(x + 2, y + 2), (x + 5, y + 2)], fill=INK)
        text(h, 44, 131, f'DROPPED {n}', 's', CREAM, 'lm', 0)
        if lost: text(h, 298, 131, 'SAFE 75', 's', MINT, 'rm', 0)
    elif t < HIM:                                                                     # 12. it worked
        q = t - LATER; u = ease(t, LATER + .15, T(5, 'later') + .35); a, b = np.asarray(back('meadow_00.png'), np.float32), np.asarray(dam(), np.float32); e = np.clip(u * 1.6 - (1 - YY / H) * .6, 0, 1)[..., None]; e = np.floor(e * 8 + ((XX + YY) % 2)[..., None] * .5) / 8
        im = Image.fromarray((a + (b - a) * np.clip(e, 0, 1)).clip(0, 255).astype(np.uint8)); im = ripple(im, t, 400, 560, .8); glints(im, t, 300, (120, 380, 340, 560))
        if u > .5: residents(im, t, ease(t, T(5, 'they'), T(5, 'they') + .4))
        cam = (1.45 + .05 * q, 180, 392); tag(h, 62, '1949'); cap_y = 474
    elif t < OFF:                                                                     # 13. priority boarding
        q = t - HIM; im = sky(t, -90, 0); flying(im, 176 + 4 * math.sin(t), 300 + 3 * math.sin(t * 2.2), t); cam = (1.55 + .02 * q, 180, 290); plate(h, 30, 58, 310, 148, AMBER); text(h, 44, 71, 'FIRST FLIGHT', 's', CREAM, 'lm', 0); text(h, 296, 71, 'PRIORITY', 's', AMBER, 'rm', 0); cap_y = 448
        who = [(T(6, 'geronimo') - .05, False)] + [(T(6, w) + d - .05, True) for w, d in (('three', 0), ('young', 0), ('females', 0))]
        for k, (a, yng) in enumerate(who):
            x = 66 + 69 * k; d = ImageDraw.Draw(h); d.rectangle((x - 26, 82, x + 26, 139), fill='#22305a', outline='#3d5290')
            if t > a: f = beaver('face', k == 3, yng, ('open' if not yng else blink(t, k)) if k else ('left' if t > T(6, 'young') else blink(t)), .56); h.paste(f, (x - f.width // 2, 138 - f.height + round(10 * math.exp(-(t - a) * 14))), f); d.rectangle((x - 26, 82, x + 26, 139), outline=AMBER if not yng else MINT)
    else:                                                                             # 14. no thank you
        q = t - OFF; im = ripple(back('meadow_00.png').copy(), t, 420, 560, .8); glints(im, t, 300, (120, 380, 340, 600)); z = ease(t, STAY - .1, STAY + 1.1); fin = T(7, end=True) + .55; low = ease(t, fin + .55, fin + 1.0)
        for k, (x0, v, fl, a) in enumerate(((76, -56, True, 0), (178, 62, False, .25), (150, 50, False, .7))):
            g = max(0, q - a); x = x0 + v * g; yy = (436, 440, 500)[k] - 3 * abs(math.sin(g * 9 + k)); b = beaver('walk', fl, True, size=.6); put(im, b, x, yy, shadow=2) if -60 < x < 420 else None
        eyes = 'shut' if fin + .02 < t < fin + .10 else 'up' if t > fin + .1 else ('left' if STAY - .9 < t < STAY - .4 else blink(t)); openbox(im, 122, 452, [(beaver('sit', eyes=eyes), 14, -24 + 44 * low)])
        if t > fin - .1: x = 420 - 150 * (t - fin + .1); pl = scaled(R + 'plane_00.png', 60, 25).transpose(Image.Transpose.FLIP_LEFT_RIGHT); put(im, grade_a(pl, 2.1), x - 40, 344 - 4 * (t - fin))
        cam = (mix(1.28, 2.05, z), mix(168, 132, z), mix(386, 430, z)); cap_y = 484
    caption(h, CAPS, t, cap_y)
    return im, cam, h
def grade_a(sp, k):
    a = np.array(sp).astype(np.float32); a[..., :3] = np.clip(a[..., :3] * k + 14, 0, 255); return Image.fromarray(a.astype(np.uint8))
def flying(im, x, y, t):
    p = trim(R + 'plane_00.png'); put(im, p, x, y); d = ImageDraw.Draw(im); X, Y = x - p.width / 2 + 154, y - p.height / 2 + 27
    d.ellipse((X - 2, Y - 21, X + 3, Y + 21), fill='#c9d6ee' if int(t * 30) % 2 else '#8ea3c9'); d.line((X, Y - 20, X, Y + 20), fill='#f5f0dc')
def residents(im, t, u):
    b = beaver('stand', False, True, size=.42); put(im, b, 92, 452 - 14 * u + 14, alpha=u) if u > .1 else None
    x = 250 - 14 * (t % 9); f = beaver('face', False, True, 'open', .3); y = 432; put(im, f.crop((0, 0, f.width, round(f.height * .62))), x, y, alpha=u) if u > .1 else None; d = ImageDraw.Draw(im); [d.line((x - 14 - k * 5, y + 9 + k * 2, x + 14 + k * 5, y + 9 + k * 2), fill='#ffd79a') for k in range(2)] if u > .1 else None
def frame(t):
    im, cam, h = scene(t); return finish(shoot(im, *cam), h)
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills': stills(frame, [float(x) for x in sys.argv[3:]] or [round(S.duration * (k + .5) / 24, 2) for k in range(24)], sys.argv[2])
    elif mode == 'cuts': print(S.duration, [round(c, 2) for c in CUTS])
    else:
        from mix import mixdown; wav = mixdown(); render(frame, S.duration, wav, EP / 'exports' / ('draft.mp4' if mode == 'draft' else 'beavers-final.mp4'), mode == 'draft'); S.srt(EP / 'exports/beavers.srt')
