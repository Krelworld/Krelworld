"""Episode 4. A brief history of brainrot. The film slowly catches what it is describing.
python3 film.py stills | draft | final     Timing follows the narration take, so a re-record re-cuts the film.
"""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.stage import *
import random
R = str(EP / 'assets/raw') + '/'
TAKE = 11
S = Script(EP, TAKE, gaps=[.25, .06, .08, .04, .28, .06, .12, .4, .08, .3], lead=.1, tail=1.75, maxgap=.15,
           cast={0: [('hype', .16)], 2: [('king', .28)], 3: [('poet', .28)], 4: [('paper', .2)], 6: [('chief', .2)], 7: [('loo', .7)], 9: [('hermit', .3)]})
CAPS = S.captions(); T = S.at
PINK, LIME = '#ff4fa8', '#8dff4a'

# ---------------------------------------------------------------- places
back = lru_cache(None)(lambda n: Image.open(R + n + '_00.png').convert('RGB'))
@lru_cache(None)
def loo():
    a = np.asarray(back('toilet')).copy(); b = np.asarray(back('toilet_open')); u = np.clip((np.arange(512) - 4) / 30, 0, 1)[:, None, None]; a[128:] = (a[128:] * (1 - u) + b * u).astype(np.uint8); return Image.fromarray(a)
def flick(t, k): return .5 + .5 * math.sin(t * 7.3 + k * 2.1) * math.sin(t * 2.9 + k)
def flames(im, t, pts, r=95, g=.34):
    L = Light((1, 1, 1)); [L.pool(x, y, r, '#ffb14e', g * (.6 + .8 * flick(t, k)), .05 * flick(t, k)) for k, (x, y) in enumerate(pts)]; return L.apply(im)
def motes(im, t, n, col, y0, y1, up=9):
    d = ImageDraw.Draw(im)
    for k in range(n):
        r = random.Random(k); x = (r.random() * 380 + 9 * math.sin(t * .7 + k)) % 360; y = y1 - (r.random() * (y1 - y0) + t * up * (.5 + r.random())) % (y1 - y0)
        if math.sin(t * 2 + k) > -.4: d.point((x, y), fill=col)
def palace(t): im = flames(back('plato').copy(), t, ((22, 392), (197, 358), (349, 398))); motes(im, t, 34, '#ffcf7d', 60, 480); return im
def parlour(t): im = flames(back('novels').copy(), t, ((8, 258), (70, 262), (103, 340), (347, 368)), 80, .42); motes(im, t, 18, '#e8c98a', 120, 480, 4); return im
def train(t):
    a = np.asarray(back('train')).astype(np.int16); lum = a.sum(2); m = (a[..., 2] > a[..., 0] + 14) & (lum < 330); m[:, :80] = False; m[345:] = False; m[:150] = False; b = a.copy()   # lights slide by the windows
    for k in range(9):
        x = int(420 - ((t * (150 + 20 * (k % 3)) + k * 61) % 520)); y = 268 + (k * 29) % 60; xs = slice(max(0, x), max(0, min(360, x + 9))); reg = m[y:y + 3, xs]; b[y:y + 3, xs][reg] = (255, 205, 120)
    im = Image.fromarray(b.astype(np.uint8)); L = Light((1, 1, 1)); L.pool(145, 14, 190, '#ffc06a', .20 + .14 * (math.sin(t * 9) > .92)); L.pool(35, 126, 110, '#ffc06a', .14); return L.apply(im)
def lounge(t):
    v = .5 + .5 * math.sin(math.floor(t * 9) * 12.9898) ; L = Light((.88 + .16 * v,) * 3); L.pool(150, 440, 300, '#7fd8ff', .10 + .38 * v, .03 * v); return L.apply(back('tv').copy())
def pond(t):
    a = np.asarray(back('pond')).copy()
    for y in range(420, 640): a[y] = np.roll(a[y], round(1.5 * math.sin(y * .5 + t * 2.2) * (y - 420) / 220), 0)
    im = Image.fromarray(a); motes(im, t, 26, '#ffe3ad', 340, 560, 3); L = Light((1, 1, 1)); L.pool(72, 357, 40, '#ffbd5e', .25 + .12 * flick(t, 1)); return L.apply(im)
MOUTH = (165, 409, 195, 428)
def sing(t, on=1.):
    """Marble head, full voice. The jaw is cut from the painting and dropped in time with the note."""
    im = loo().copy(); o = on * (.5 + .5 * math.sin(t * 21)) ; jaw = im.crop((152, 418, 208, 450)); dy = round(5 * o); bob = round(2 * math.sin(t * 10.5) * on)
    if dy: ImageDraw.Draw(im).rectangle((172, 412, 188, 420 + dy), fill='#120a18'); im.paste(jaw, (152, 418 + dy), oval(56, 32))
    if bob: head = im.crop((146, 364, 214, 458)); im.paste(head, (146, 364 + bob), oval(68, 94))
    L = Light((.92, .92, .95)); p = int(t * 6) % 3; L.pool(180, 455, 210, (PINK, LIME, '#4fd8ff')[p], .75, .12); im = L.apply(im); d = ImageDraw.Draw(im)
    for k in range(5):                                                                # notes, in every sense
        q = (t * .8 + k / 5) % 1; x = 180 + (-1) ** k * (34 + 90 * q) + 8 * math.sin(t * 4 + k); y = 400 - 130 * q; c = (PINK, LIME, AMBER)[k % 3]
        d.ellipse((x - 5, y - 3, x + 4, y + 4), fill=c, outline=INK); d.line((x + 4, y, x + 4, y - 18), fill=c, width=2); d.line((x + 4, y - 18, x + 11, y - 13), fill=c, width=3)
    return im
@lru_cache(None)
def oval(w, h): m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).ellipse((1, 0, w - 2, h + 6), fill=255); return m

# ---------------------------------------------------------------- the other half of the screen
@lru_cache(None)
def runner(flip):
    im = art(R + 'runner_00.png').crop((19, 0, 86, 128)).copy(); im.putalpha(im.getchannel('A').point(lambda v: 255 * (v > 100))); return im.transpose(Image.Transpose.FLIP_LEFT_RIGHT) if flip else im
def potato(d, x, y, r):
    d.ellipse((x - r * 1.25, y - r, x + r * 1.25, y + r * .9), fill='#b07a45', outline='#2a1712'); d.ellipse((x - r * .9, y - r * .75, x + r * .3, y), fill='#c99558')
    for a, b in ((-.5, .3), (.5, .4), (.7, -.2)): d.ellipse((x + a * r - 1, y + b * r - 1, x + a * r + 1 + r * .1, y + b * r + 1 + r * .1), fill='#4b2a1c')
def book(d, x, y, r):
    d.polygon([(x, y - r * .5), (x - r, y - r * .8), (x - r, y + r * .5), (x, y + r * .8)], fill='#fff1cf', outline=INK); d.polygon([(x, y - r * .5), (x + r, y - r * .8), (x + r, y + r * .5), (x, y + r * .8)], fill='#ffdf9a', outline=INK)
LANES = [0, 1, 1, 0, -1, -1, 0, 1, 0, -1]
def lane(t): k = t / .55; i = int(k); a, b = LANES[i % 10], LANES[(i + 1) % 10]; return mix(a, b, smooth((k - i - .62) / .38))
def game(t):
    """An endless runner starring a man in a straw hat, avoiding potatoes. All of this will make sense later."""
    im = Image.new('RGB', (W, 322), '#ff9f5a'); d = ImageDraw.Draw(im); hz = 88
    for y in range(hz): c = y / hz; d.line((0, y, W, y), fill=tuple(int(mix(a, b, math.floor(c * 9) / 9)) for a, b in zip((96, 66, 150), (255, 176, 92))))
    d.ellipse((150, 44, 210, 104), fill='#ffe08a'); d.rectangle((0, hz, W, 322), fill='#2f7d5b'); z0 = t * 9
    for k in range(26, 0, -1):                                                        # grass bands
        z = k - z0 % 1; y0, y1 = hz + 300 / (z + .35), hz + 300 / max(.2, z - .65)
        if int(k + z0) % 2 and y0 < 321: d.rectangle((0, y0, W, max(y0, min(322, y1))), fill='#38916a')
    X = lambda lx, z: 180 + lx * 330 / (z + .35); Y = lambda z: hz + 300 / (z + .35)
    d.polygon([(X(-.62, 60), Y(60)), (X(.62, 60), Y(60)), (X(.62, .5), Y(.5)), (X(-.62, .5), Y(.5))], fill='#c98f5c')
    for s in (-.62, -.2, .2, .62): d.line((X(s, 60), Y(60), X(s, .5), Y(.5)), fill='#ffe6b0' if abs(s) < .5 else '#7a4b32', width=2)
    things = []
    for k in range(int(z0), int(z0) + 22):
        z = k - z0 + 1.; r = random.Random(k)
        if z > .8:
            things.append((z, 'pine', (-1) ** k * (1.05 + r.random() * .5)))
            if k % 5 == 0: things.append((z, 'pot', None))
            elif k % 5 in (2, 3): things.append((z, 'book', None))
    for z, kind, lx in sorted(things, reverse=True):
        s = 330 / (z + .35)
        if kind == 'pine':
            x, y = X(lx, z), Y(z); [d.polygon([(x, y - s * (.95 - q * .22)), (x - s * (.12 + q * .05), y - s * (.45 - q * .17)), (x + s * (.12 + q * .05), y - s * (.45 - q * .17))], fill=('#0f3f38', '#14524a', '#1a6455')[q]) for q in range(3)]
        else:
            arrive = t + (z - 1.7) / 9; free = round(lane(arrive)); lx = free if kind == 'book' else (free + 1 if free < 1 else -1); x, y = X(lx * .41, z), Y(z)
            if z > 1.6: (potato(d, x, y - s * .11, s * .12) if kind == 'pot' else book(d, x, y - s * .22 - 3 * math.sin(t * 8), s * .075))
    x = X(lane(t) * .41, 1.7); f = int(t * 9) % 2; hop = 5 * abs(math.sin(t * 28)); d.ellipse((x - 26, 230, x + 26, 242), fill='#8f6140'); put(im, runner(f), x, 178 - hop)
    text(im, 12, 18, f'{int(t * 137) * 10:07d}', 'm', CREAM, 'lm'); return im
ICON = {'skull': ('..WWWWWW..', '.WWWWWWWW.', 'WWWWWWWWWW', 'WKKWWWWKKW', 'WKKWWWWKKW', 'WWWWKKWWWW', '.WWWWWWWW.', '..WKWWKW..', '..WWWWWW..'),
        'fire': ('....R.....', '...RR..R..', '..RRR.RR..', '..ROORRRR.', '.RROOORRR.', '.ROOYOORR.', '.ROYYYORR.', '..ROYYOR..', '...RRRR...'),
        'heart': ('.RR....RR.', 'RWRR..RRRR', 'RWRRRRRRRR', 'RRRRRRRRRR', '.RRRRRRRR.', '..RRRRRR..', '...RRRR...', '....RR....', '..........'),
        'cry': ('..YYYYYY..', '.YYYYYYYY.', 'YKKYYYYKKY', 'YYYYYYYYYY', 'BYKKKKKKYB', 'BBYKWWKYBB', 'BBYYKKYYBB', '.YYYYYYYY.', '..YYYYYY..')}
@lru_cache(None)
def icon(n, z):
    im = Image.new('RGBA', (12, 11), (0, 0, 0, 0)); col = dict(W='#ffffff', K='#1a1020', R='#ff4a4a', O='#ff9a3c', Y='#ffe04a', B='#5fc4ff')
    for y, r in enumerate(ICON[n]):
        for x, c in enumerate(r):
            if c != '.': im.putpixel((x + 1, y + 1), rgb(col[c]) + (255,))
    a = np.array(im); m = a[..., 3] > 0; g = m.copy(); g[1:] |= m[:-1]; g[:-1] |= m[1:]; g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]; a[g & ~m] = rgb(INK) + (255,); return Image.fromarray(a).resize((12 * z, 11 * z), 0)
def rain(h, t, n, box=(14, 60, 306, 470), names=('skull', 'fire', 'heart', 'cry')):
    for k in range(n):
        r = random.Random(k * 7 + 1); q = (t * (.35 + .3 * r.random()) + r.random()) % 1; z = 2 + k % 2; i = icon(names[k % len(names)], z); x = box[0] + r.random() * (box[2] - box[0] - i.width) + 8 * math.sin(t * 3 + k); y = mix(box[3] - i.height, box[1], q)
        a = round(14 * math.sin(t * 5 + k)); i = i.rotate(a, resample=0, expand=True); x = clamp(x, box[0], box[2] - i.width); h.alpha_composite(i, (round(x), round(clamp(y, box[1], box[3] - i.height))))
def chunky(h, t, y, k0='big'):
    """One word at a time, shouting."""
    ws = [w for c in CAPS for w in c]
    for i, (w, a, b) in enumerate(ws):
        nx = ws[i + 1][1] if i + 1 < len(ws) else b + .4
        if a - .04 <= t < min(nx - .04, b + .5):
            c = (AMBER, LIME, PINK, '#5fd4ff')[i % 4]; q = clamp((t - a + .04) / .12); s = w.upper().strip('.,'); tw = int(width(s, 'big')) + 16; L = Image.new('RGBA', (tw, 56), (0, 0, 0, 0)); text(L, tw / 2, 28, s, 'big', c, outline=3); z = 1.35 - .35 * smooth(q); L = L.resize((round(tw * z), round(56 * z)), 0).rotate((-1) ** i * 4, resample=0, expand=True)
            if L.width > 296: L = L.resize((296, round(L.height * 296 / L.width)), 0)
            x = round(clamp(170 - L.width / 2, 12, 308 - L.width)); h.alpha_composite(L, (x, round(y - L.height / 2))); return
def meter(h, v, t, y=52):
    plate(h, 44, y, 296, y + 24, INK if False else (MINT if v < .34 else AMBER if v < .7 else CORAL)); text(h, 54, y + 12, 'BRAIN ROT', 's', CREAM, 'lm', 0); d = ImageDraw.Draw(h); n = round(14 * v); c = MINT if v < .34 else AMBER if v < .7 else CORAL
    for k in range(14): d.rectangle((120 + k * 9, y + 7, 126 + k * 9, y + 17), fill=c if k < n else '#2b3557')
    text(h, 288, y + 12, f'{round(v * 100)}%', 's', c, 'rm', 0)
def tag(h, y, a, b=None, c=AMBER):
    w = round(max(width(a, 'm'), width(b or '', 's')) + 26) // 2; plate(h, 170 - w, y, 170 + w, y + (46 if b else 28), c)
    if b: text(h, 170, y + 12, b, 's', CREAM, outline=0); text(h, 170, y + 31, a, 'm', c, outline=0)
    else: text(h, 170, y + 14, a, 'm', c, outline=0)
def stamp(h, x, y, s, c, t, a, rot=-5):
    """A verdict, delivered with force."""
    if t < a: return
    w = int(width(s, 'l')) + 22; L = Image.new('RGBA', (w, 44), (0, 0, 0, 0)); d = ImageDraw.Draw(L); d.rectangle((0, 0, w - 1, 43), fill=rgb(INK) + (225,)); d.rectangle((2, 2, w - 3, 41), outline=c, width=2); text(L, w / 2, 22, s, 'l', c, outline=0); z = min(1 + .5 * (1 - ease(t, a, a + .12)), 288 / w); L = L.resize((round(w * z), round(44 * z)), 0).rotate(rot, expand=True, resample=0)
    X = round(clamp(x - L.width / 2, 8, 313 - L.width)); h.alpha_composite(L, (max(0, X), round(y - L.height / 2)))

# ---------------------------------------------------------------- cut list, keyed to the voice
REW = T(0, 'it') - .1; WRITE = T(1) - .1; NOVEL = T(2) - .12; CROSS = T(3) - .12; SELL = T(4) - .1; TV = T(5) - .12; TOILET = T(6) - .12; OPEN = T(6, 'with') - .06; SNAP = T('loo', end=True) + .3; WALK = T(8) - .15; DOSE = T(8, 'he', 1) - .12
SCRATCH = T(0) - .1; KING, POET, PAPER, CHIEF, LOO, HERMIT = (T(n) for n in ('king', 'poet', 'paper', 'chief', 'loo', 'hermit'))
def talk(t, n): return T(n) - .02 < t < T(n, end=True) - .1
def jolt(im, t, n, box, amp=3):
    """Whoever is shouting moves."""
    if not talk(t, n): return im
    dy = round(amp * abs(math.sin((t - T(n)) * 19))); dx = round(1.4 * math.sin(t * 47)); c = im.crop(box); im.paste(c, (box[0] + dx, box[1] - dy), oval(box[2] - box[0], box[3] - box[1])); return im
CUTS = [0, SCRATCH, REW, WRITE, NOVEL, CROSS, SELL, TV, TOILET, OPEN, SNAP, WALK, DOSE]
ERAS = [(2023, None), (1961, lounge), (1924, train), (1800, parlour), (-370, palace)]
def split(t, top, u=1.):
    """u slides the game up from below."""
    im = Image.new('RGB', (W, H), INK); y = round(mix(640, 320, u)); im.paste(top, (0, 0)); im.paste(game(t), (0, y)); ImageDraw.Draw(im).rectangle((0, y - 3, W, y + 1), fill=INK); return im
def rot_scene(t, h, words=True):
    """Everything at once."""
    top = sing(t).crop((40, 250, 320, 499)).resize((360, 320), 0); im = split(t, top); d = ImageDraw.Draw(im); a = t * 9; cx, cy = 184, 212
    r = 62 + 4 * math.sin(t * 13); d.ellipse((cx - r, cy - r, cx + r, cy + r), outline='#ff2e2e', width=4); p = 6 * math.sin(t * 13)
    d.polygon([(cx - 78 + p, cy + 6), (cx - 104 + p, cy - 14), (cx - 104 + p, cy - 5), (cx - 150 + p, cy - 5), (cx - 150 + p, cy + 17), (cx - 104 + p, cy + 17), (cx - 104 + p, cy + 26)], fill='#ff2e2e', outline=INK)
    rain(h, t, 9); chunky(h, t, 324) if words else None; return im
def scene(t):
    h = hud(); cap_y = 474; plain = True; cam = (1., 180, 320)
    if t < SCRATCH: im = rot_scene(t + 40, h, False); chunky(h, t, 324); plain = False; cam = (1.05 + .035 * math.sin(t * 13), 180 + 2 * math.sin(t * 51), 320)
    elif t < REW: q = t - SCRATCH; im = grade(rot_scene(40 + SCRATCH + .16 * q, hud(), False), (.62, .62, .72), (0, 0, 8), .25); cam = (1.05 + .10 * q, 180, 320 - 14 * q); cap_y = 400
    elif t < WRITE:                                                                   # 2. rewind
        q = (t - REW) / (WRITE - REW); k = min(4, int(clamp(q * 1.12) ** .8 * 5)); im = sing(t).copy() if k == 0 else ERAS[k][1](t); u = clamp(q * 1.12); pts = [2023, 1961, 1924, 1800, -370]; f = u ** 1.7 * 4; i = min(3, int(f)); yr = round(mix(pts[i], pts[i + 1], f - i))
        if u < 1:
            a = np.asarray(im).copy(); rng = np.random.default_rng(int(t * 30)); by = int((1 - (t * 2.2) % 1) * 640)
            for y in range(max(0, by - 26), min(640, by + 26)): a[y] = np.roll(a[y], int(rng.integers(-34, 34)), 0)
            a[::3] = (a[::3] * .72).astype(np.uint8); im = Image.fromarray(a); text(h, 60, 170, '<<', 'big', CREAM)
        tag(h, 86, f'{yr}' if yr > 0 else f'{max(1, -yr)} BC', None, AMBER); meter(h, 1 - u if u < 1 else 0, t); cam = (1.1, 180, 340)
    elif t < NOVEL:                                                                   # 3. writing
        q = t - WRITE; im = palace(t); cam = (mix(1.12, 1.55, ease(t, WRITE, NOVEL)), mix(180, 186, q / 7), mix(352, 398, q / 7)); meter(h, .03 + .10 * ease(t, T(1, 'will'), T(1, 'forgetful')), t); tag(h, 84, 'WRITING', '370 BC', MINT)
        stamp(h, 166, 160, 'TIRESOME', CORAL, t, T('king', 'tiresome') - .06, 4); z = ease(t, KING - .12, KING + .08); im = jolt(im, t, 'king', (254, 312, 314, 384), 4); cam = (mix(cam[0], 2.6, z), mix(cam[1], 262, z) + (3 * math.sin(t * 63) if talk(t, 'king') else 0), mix(cam[2], 372, z))
    elif t < CROSS:                                                                   # 4. novels
        q = t - NOVEL; im = parlour(t); cam = (mix(1.18, 1.75, ease(t, NOVEL, CROSS)), mix(184, 210, q / 7.6), mix(372, 372, q / 7)); meter(h, mix(.13, .34, ease(t, T(2, 'complained'), T('poet', 'tragedies'))), t); tag(h, 84, 'NOVELS', '1800', AMBER)
        for w, y, r, x in (('savage', 160, -4, 160), ('frantic', 206, 3, 176), ('stupid', 252, -3, 160)): stamp(h, x, y, {'savage': 'SAVAGE TORPOR', 'frantic': 'FRANTIC NOVELS', 'stupid': 'STUPID TRAGEDIES'}[w], (CREAM, AMBER, CORAL)[('savage', 'frantic', 'stupid').index(w)], t, (T('poet', w) if w == 'stupid' else T(2, w)) - .06, r)
        im = jolt(im, t, 'poet', (126, 308, 166, 356)); z = ease(t, POET - .12, POET + .1); cam = (mix(cam[0], 2.7, z), mix(cam[1], 160, z), mix(cam[2], 346, z) + (2 * math.sin(t * 9) if z else 0)); d = ImageDraw.Draw(im)
        for k in range(8 if t > POET + .2 else 0): q2 = (t * 1.7 + k / 8) % 1; x = 146 + (-1) ** k * (6 + 20 * q2); y = 334 - 16 * math.sin(q2 * 3.1) + 26 * q2 * q2; d.rectangle((x, y, x + 1, y + 2), fill='#9fe0ff')
    elif t < TV:                                                                      # 5. crosswords, and who sells them
        q = t - CROSS; im = train(t); sway = 1.2 * math.sin(t * 5.1); meter(h, mix(.34, .52, ease(t, T('paper', 'sinful'), T('paper', 'waste'))), t); z = ease(t, T(3, 'called') - .1, T('paper', 'sinful') + .1); cam = (mix(1.12, 1.6, z), mix(180, 172, z) + sway, mix(350, 418, z) + .7 * math.sin(t * 11)); tag(h, 84, 'CROSSWORDS', '1924', AMBER)
        stamp(h, 166, 164, 'SINFUL WASTE', CORAL, t, T('paper', 'sinful') - .06, -4); im = jolt(im, t, 'paper', (4, 326, 92, 424), 4); z = ease(t, PAPER - .1, PAPER + .08) * (1 - ease(t, SELL - .1, SELL + .15)); cam = (mix(cam[0], 2.3, z), mix(cam[1], 84, z) + (3 * math.sin(t * 61) if talk(t, 'paper') else 0), mix(cam[2], 390, z))
        if t > SELL:
            u = ease(t, SELL, SELL + .2); y = round(mix(262, 214, u)); press = T(4, 'sells') + .1; dn = 3 if press < t < press + .15 else 0; plate(h, 74, y + dn, 266, y + 40 + dn, LIME, fill='#1d5a2f'); text(h, 170, y + 20 + dn, 'SUBSCRIBE', 'l', CREAM, outline=0); cx, cy = mix(286, 226, ease(t, SELL, press)), mix(330, y + 30, ease(t, SELL, press)); d = ImageDraw.Draw(h); d.polygon([(cx, cy), (cx, cy + 20), (cx + 5, cy + 15), (cx + 9, cy + 23), (cx + 13, cy + 21), (cx + 9, cy + 13), (cx + 15, cy + 13)], fill='#ffffff', outline=INK)
            if t > press: rain(h, t, 3, (24, 150, 306, 420), ('heart',))
    elif t < TOILET:                                                                  # 6. television. The bottom of the screen starts to go
        q = t - TV; im = lounge(t); g = ease(t, T('chief', 'wasteland') - .05, T('chief', 'wasteland') + .4); meter(h, mix(.52, .78, ease(t, T('chief', 'vast'), T('chief', end=True))), t); tag(h, 84, 'TELEVISION', '1961', AMBER); stamp(h, 166, 164, 'VAST WASTELAND', '#7fd8ff', t, T('chief', 'vast') - .06, 3)
        if g > 0: im = split(t, im.crop((0, 230, 360, 550)) if g > .02 else im, g); im = im if g >= 1 else blend_top(lounge(t), im, g); cam = (1, 180, 320); cap_y = round(mix(474, 322, g))
        else: cam = (mix(1.12, 1.4, q / 4), 180, mix(360, 390, q / 4))
        rain(h, t, 2 if g < 1 else 4, (24, 220, 306, 460)) if t > T('chief', 'vast') + .3 else None
    elif t < OPEN:                                                                    # 7. here it comes
        q = t - TOILET; k = ease(t, T(6, 'toilet') - .1, OPEN); im = back('toilet').copy(); jig = round(2 * math.sin(t * 40) * k); im.paste(back('toilet').crop((125, 340, 235, 480)), (125 + jig, 340 - abs(jig))); L = Light((.9, .9, .94)); L.pool(180, 460, 190, PINK if int(t * 8) % 2 else LIME, .2 + .6 * k, .10 * k); im = L.apply(im)
        im = split(t, im.crop((40, 250, 320, 499)).resize((360, 320), 0)); meter(h, mix(.78, .9, k), t); tag(h, 84, '2023', None, CORAL); rain(h, t, 4, (24, 130, 306, 460)); plain = False; chunky(h, t, 324)
    elif t < SNAP:                                                                    # 8. a head. Singing
        im = rot_scene(t, h); meter(h, min(1, .9 + .1 * ease(t, OPEN, OPEN + .5)), t); plain = False; sh = t > LOO; cam = (1.05 + .03 * math.sin(t * 13), 180 + (4 * math.sin(t * 61) if sh else 0), 320 + (4 * math.cos(t * 53) if sh else 0))
        if sh and int(t * 12) % 3 == 0: im = grade(im, (1.25, .9, 1.25), (16, 0, 20))
    elif t < WALK:                                                                    # 9. silence
        q = t - SNAP; im = pond(t); z = ease(t, T(7, 'henry') - .5, T(7, 'he')); cam = (mix(1.0, 2.1, z), mix(180, 126, z), mix(320, 372, z)); cap_y = 484
        if t > T(7, 'thoreau') - .05: tag(h, 62, 'HENRY THOREAU', '1854', AMBER)
    else:                                                                             # 10. off for the gossip
        q = t - WALK; im = pond(t); u = clamp((t - T(8, 'he') + .1) / (T(8, 'gossip', end=True) + .5 - T(8, 'he'))); P = [(196, 386), (232, 372), (262, 366), (284, 356), (300, 347), (306, 338)]; f = u * 5; i = min(4, int(f)); x, y = mix(P[i][0], P[i + 1][0], f - i), mix(P[i][1], P[i + 1][1], f - i); z = mix(.30, .12, u)
        if u < 1: s = scaled(R + 'runner_00.png', 1, 1) if False else walker(int(t * 5) % 2, round(z * 100)); put(im, s, x, y - s.height / 2 - abs(math.sin(t * 15)))
        w = ease(t, DOSE, DOSE + 1.4); cam = (mix(2.35, 1.12, w), mix(268, 190, w), mix(362, 352, w)); cap_y = 484; en = T(9, end=True)
        if t > DOSE: meter(h, .01 if t < T(9, 'small') else .02 if t < en + .7 else .03, t)
        if t < DOSE and t > T(8, 'gossip') - .05: tag(h, 62, 'GOSSIP')
        if t > en + .7: i = icon('heart', 2); b = round(10 * math.exp(-(t - en - .7) * 8)); h.alpha_composite(i, (150, 90 + b))
    if plain and not SNAP <= t < T(7) - .06: caption(h, CAPS, t, cap_y, PINK if any(talk(t, n) for n in S.cast) else AMBER)
    return im, cam, h
def blend_top(full, sp, g):
    """Slide from the full picture to the squeezed top half."""
    a = Image.new('RGB', (W, H), INK); off = round(230 * g); a.paste(full.crop((0, off, W, 640)), (0, 0)); y = round(mix(640, 320, g)); a.paste(sp.crop((0, y, W, 640)), (0, y)); return a
@lru_cache(None)
def walker(f, z):
    im = runner(f); w, h_ = max(4, round(im.width * z / 100)), max(8, round(im.height * z / 100)); im = im.resize((w, h_), Image.Resampling.BOX); im.putalpha(im.getchannel('A').point(lambda v: 255 * (v > 110))); return im
def frame(t):
    im, cam, h = scene(t); return finish(shoot(im, *cam), h)
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills': stills(frame, [float(x) for x in sys.argv[3:]] or [round(S.duration * (k + .5) / 24, 2) for k in range(24)], sys.argv[2])
    elif mode == 'cuts': print(S.duration, [round(c, 2) for c in CUTS])
    else:
        from mix import mixdown; wav = mixdown(); render(frame, S.duration, wav, EP / 'exports' / ('draft.mp4' if mode == 'draft' else 'brainrot-final.mp4'), mode == 'draft'); S.srt(EP / 'exports/brainrot.srt')
