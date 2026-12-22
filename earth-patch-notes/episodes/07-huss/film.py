"""Episode 7. Huss huss huss: a cartoon about not joining in, and everyone who joined in.
python3 film.py stills | draft | final     Timing follows the narration take, so a re-record re-cuts the film.
Our own boy and our own town. The original animation is credited on screen and never copied.
"""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.silly import *
R = str(EP / 'assets/raw') + '/'
TAKE = 5; TAU = 2 * math.pi
S = Script(EP, TAKE, gaps=[.3, .15, .3, .15, .55, .2, .4, .35], lead=.12, tail=2.5, maxgap=.12, cast={0: [('boy', .3)], 2: [('mayor', .35)], 4: [('reader', .4)], 6: [('gran', .25)]})
CAPS = S.captions(); T = S.at; V = Talk(S)
B = lambda n: back(R + n + '_00.png').copy()
def solid(p, box=None): return cut(p, box)
HI, LO = solid(R + 'boy_01.png', (0, 0, 128, 124)), solid(R + 'boy_02.png', (0, 0, 128, 124))
FOLK = [solid(R + 'town_00.png', b) for b in ((0, 0, 86, 128), (98, 0, 184, 128), (190, 0, 256, 128))]
@lru_cache(None)
def dyed(im_id, shift):
    """The copy: same boy, different shirt."""
    a = np.array((HI, LO)[im_id]).astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]; m = (b > r + 12) & (b > g + 25); c = a[m].copy(); a[m, 0], a[m, 1], a[m, 2] = c[:, 2], c[:, 1], c[:, 1]; return Image.fromarray(a.clip(0, 255).astype(np.uint8))
def ball(im, x, y, z, sq=0.):
    d = ImageDraw.Draw(im); r = 8 * z; a, b = r * (1 + .28 * sq), r * (1 - .28 * sq); d.ellipse((x - a, y - b, x + a, y + b), fill='#e8772e', outline='#241420'); d.line((x - a + 1, y, x + a - 1, y), fill='#7a3216'); d.line((x, y - b + 1, x, y + b - 1), fill='#7a3216'); d.arc((x - a * 1.5, y - b, x - a * .3, y + b), -60, 60, fill='#7a3216'); d.point((x - a * .4, y - b * .5), fill='#ffc08a')
def bounce(t, hits=None, per=.5, ph=0.):
    """0 with the ball on the floor, 1 with it in the hand."""
    if hits:
        n = min(hits, key=lambda h: abs(h - t)); q = clamp(abs(t - n) / .22)
    else: q = abs(((t + ph) / per) % 1 - .5) * 2; q = 1 - q
    return math.sin(q * math.pi / 2)
def player(im, x, foot, z, u, who=0, flip=False, colour=None):
    """who 0 is the boy; 1-3 are friend, mayor, gran. u is the bounce."""
    if who: s = FOLK[who - 1]; hx, hy = ((38, 64), (36, 60), (32, 74))[who - 1]
    else: k = 0 if u > .5 else 1; s = dyed(k, 1) if colour else (HI, LO)[k]; hx, hy = 34, 62
    d = ImageDraw.Draw(im); d.ellipse((x - 34 * z, foot - 4 * z, x + 48 * z, foot + 4 * z), fill='#070a16'); dip = round(3 * z * (1 - u)); w, h = round(s.width * z), round(s.height * z) - dip; p = s.resize((w, h), 0); p = p.transpose(Image.Transpose.FLIP_LEFT_RIGHT) if flip else p; f = -1 if flip else 1
    if who: p = s.resize((w, h), 0)
    im.paste(p, (round(x - w / 2), round(foot - h)), p); bx = x + f * hx * z; y = mix(foot - 8 * z, foot - (hy - 14) * z, u); ball(im, bx, y, z, 1 - min(1, u * 5))
def home(t, hits=None, boy=True, dim=0., per=.5, z=1.0):
    im = B('home'); d = ImageDraw.Draw(im); f = 1 + .22 * math.sin(t * 11) * math.sin(t * 4.3); L = Light((1.25, 1.22, 1.3)); L.pool(200, 320, 130, ('#ff7ac8', '#5fd4ff', '#ffc857')[int(t * 2) % 3], .5 * f * (1 - dim)); L.pool(285, 530, 110, '#ffdf9e', .75)
    for k in range(5):
        q = (t * .55 + k * .37) % 1; n = int(t * .55 + k * .37); r = random.Random(k * 31 + n); cx, cy = 30 + r.random() * 300, 60 + r.random() * 90; c = (PINK, LIME, SKY, AMBER)[(k + n) % 4]
        if q < .75 and dim < .5:
            for j in range(16): an = j * TAU / 16; rr = 34 * math.sin(q * 2); d.point((cx + rr * math.cos(an), cy + rr * math.sin(an) + 16 * q * q), fill=c); d.point((cx + rr * .7 * math.cos(an), cy + rr * .7 * math.sin(an) + 16 * q * q), fill=c)
    im = L.apply(im)
    if boy: player(im, 258, 566, z, bounce(t, hits, per))
    return im
LINE = ((0, 398), (88, 398), (92, 372), (170, 372), (178, 358), (262, 358), (266, 366), (360, 366))
@lru_cache(None)
def behind():
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon([(0, 0)] + list(LINE) + [(360, 0)], fill=255); return m
def party(t, folk=True, over=0.):
    im = B('party'); fish = im.crop((110, 400, 156, 430)); water = Image.new('RGB', (46, 30), im.getpixel((112, 412))); a = np.asarray(fish).astype(int); m = Image.fromarray((((a[..., 0] > a[..., 2] + 30)) * 255).astype(np.uint8)); im.paste(Image.new('RGB', (46, 30), '#2f6f8f'), (110, 400), m); amp = 6 if not over else 2.5; dx, dy = round(amp * math.sin(t * 1.5)), round(3 * math.sin(t * 2.3)); im.paste(fish, (110 + dx, 400 + dy), m); d = ImageDraw.Draw(im)
    for k in range(3): q = (t * .5 + k / 3) % 1; d.ellipse((146 + dx + 2 * math.sin(q * 9), 408 - 22 * q, 148 + dx + 2 * math.sin(q * 9), 410 - 22 * q), outline='#c8f1ff')
    if folk:
        lay = im.copy(); j = abs(math.sin(t * 6)) * 4
        for i, x, z, fl in ((1, 58, 1.5, False), (0, 215, 1.25, False), (2, 316, 1.5, True)):
            s = FOLK[i]; s = s.resize((round(s.width * z), round(s.height * z)), 0); s = s.transpose(Image.Transpose.FLIP_LEFT_RIGHT) if fl else s; up = j if i != 1 else (abs(math.sin((t - T('mayor')) * 9)) * 6 if V.on(t, 'mayor') else 1.5 * math.sin(t * 2)); lay.paste(s, (round(x - s.width / 2), round((252, 230, 262)[i] - up)), s)
        im.paste(lay, (0, 0), behind())
    if over: im = grade(im, (.34, .42, .62)); L = Light((1, 1, 1)); L.pool(133, 405, 70, '#8fd0ff', 1.5 * over, .04); return L.apply(im)
    L = Light((1.12, 1.08, 1.05)); L.pool(220, 380, 120, '#ffb65c', .45 + .1 * math.sin(t * 13)); L.pool(180, 200, 220, (PINK, SKY, LIME)[int(t * 2.2) % 3], .22); im = L.apply(im); d = ImageDraw.Draw(im)
    for k in range(60): r = random.Random(k); y = (r.random() * 640 + t * (40 + 40 * r.random())) % 640; x = r.random() * 360 + 8 * math.sin(t * 2 + k); d.rectangle((x, y, x + 1 + k % 2, y + 1), fill=(PINK, LIME, SKY, AMBER)[k % 4])
    return im
def arena(t, u=None, shot=None, z=1.15):
    im = B('arena'); d = ImageDraw.Draw(im)
    for k in range(9):
        r = random.Random(int(t * 9) * 13 + k); x, y = r.random() * 360, 300 + r.random() * 80
        if r.random() < .5: d.rectangle((x, y, x + 1, y + 1), fill='#ffffff')
    L = Light((1.15, 1.12, 1.15)); L.pool(130, 520, 150, '#ffe0a8', .6); im = L.apply(im)
    if shot is None: player(im, 120, 566, z, bounce(t, per=.5))
    else:
        s = HI.resize((round(128 * z), round(124 * z)), 0); ImageDraw.Draw(im).ellipse((80, 561, 175, 571), fill='#1d0d14'); im.paste(s, (round(120 - 64 * z), round(566 - 124 * z)), s); q = clamp(shot / .75)
        if q < 1: ball(im, mix(160, 226, q), mix(492, 300, q) - 150 * math.sin(q * math.pi) * .8, mix(z, .55, q))
        elif shot < 1.3: ball(im, 226, mix(304, 392, clamp((shot - .75) / .5) ** 2), .55)
    return im
@lru_cache(None)
def dim(n, k=.46): return grade(back(R + n + '_00.png').copy(), (k, k, k * 1.25))
def page(t, sway):
    """A search page of our own, not a copy of anybody's."""
    im = dim('home').copy(); P = Image.new('RGBA', (270, 330), (0, 0, 0, 0)); d = ImageDraw.Draw(P); d.rounded_rectangle((8, 8, 262, 322), 8, fill='#f4f6fb', outline='#0b1030', width=3); d.rectangle((11, 11, 259, 26), fill='#c9d4ec'); [d.ellipse((17 + 11 * i, 15, 23 + 11 * i, 21), fill=c) for i, c in enumerate(('#ff6b5e', '#ffc857', '#5fe0a8'))]; d.rounded_rectangle((24, 38, 246, 62), 11, fill='#ffffff', outline='#7d8cb8', width=2); text(P, 36, 50, 'huss huss huss', 'm', '#26304f', 'lm', 0)
    for i in range(5): y = 80 + 46 * i; d.rectangle((26, y, 26 + (150, 176, 128, 164, 140)[i], y + 7), fill='#4b62c8'); d.rectangle((26, y + 13, 238, y + 16), fill='#b4bdd4'); d.rectangle((26, y + 21, 26 + (180, 140, 196, 120, 170)[i], y + 24), fill='#b4bdd4')
    P = P.rotate(sway, resample=0, expand=True); im.paste(P, (round(180 - P.width / 2), round(290 - P.height / 2)), P); return im
def entry(t, q):
    im = dim('home').copy(); d = ImageDraw.Draw(im); d.rectangle((44, 172, 316, 402), fill='#14100c'); d.rectangle((40, 166, 312, 396), fill='#f6eedb', outline='#5b4630', width=3); P = Image.new('RGBA', (W, H), (0, 0, 0, 0)); text(P, 58, 194, 'huss huss huss', 'l', '#2a1d12', 'lm', 0); text(P, 58, 220, '[ huhs huhs huhs ]', 's', '#8a5a2a', 'lm', 0); d.line((58, 236, 294, 236), fill='#c9b48c', width=2); full = ('Thought to mimic the', 'heavy breathing', 'associated with', 'physical exertion.'); n = round(sum(map(len, full)) * q)
    for i, s in enumerate(full): text(P, 58, 258 + 26 * i, s[:max(0, n)], 'm', '#2a1d12', 'lm', 0) if n > 0 else None; n -= len(s)
    text(P, 294, 376, 'DICTIONARY.COM', 's', '#8a5a2a', 'rm', 0); im.paste(P, (0, 0), P); return im
def chart(t, a, b):
    """Week two: plays on everything each account posted, 18-24 November."""
    im = dim('arena', .42).copy(); d = ImageDraw.Draw(im); base = 566; h1 = 23 * a; h2 = 270 * b
    for x, h, c in ((104, h1, '#8a6bd8'), (232, h2, '#ff7a5c')): d.rectangle((x - 40, base - h, x + 40, base), fill=c, outline='#0b1030', width=2); d.rectangle((x - 40, base - h, x - 34, base), fill='#ffffff') if h > 6 else None
    player(im, 98, base - h1, .82, bounce(t)); player(im, 226, base - h2, .82, bounce(t, ph=.2), colour=1); return im
def crowd(t, n, sync=0., hits=None):
    im = home(t, boy=False)
    for k in range(n):
        r = random.Random(k * 5 + 2); row = k % 4; y = 470 + 38 * row; x = 24 + (k // 4) * 52 + (row % 2) * 24; z = .5 + .1 * row
        order = (0, 1, 3, 0, 2, 3, 1, 0, 2, 1, 3)[(k * 4 + k // 5) % 11]; u = bounce(t, hits) if hits else bounce(t, ph=r.random() * .5); player(im, x, y, z, u, order, colour=(k % 3 == 1) if order == 0 else None)
    return im

BOY, MAYOR, READ, GRAN = (T(n) for n in ('boy', 'mayor', 'reader', 'gran'))
def words(n):
    a, b = T(n), T(n, end=True); out = [T(n)]
    for k in (1, 2):
        try: out.append(T(n, 'huss', k))
        except Exception: out.append(a + (b - a) * k / 3)
    return out
BH, GH = words('boy'), words('gran')
TOWN = T(1) - .12; FISH = T(1, "there's") - .1; HOME2 = T(2) - .12; COUNT = T(3) - .12; SEARCH = T(3, 'search') - .12; DICT = T(3, "there's") - .1; GAME = T(4) - .12; SHOT = T(4, 'game') - .1; OVER = T(4, 'and') - .1; SEQ = T(5) - .12; GR = GRAN - .1; MORE = T(6) - .1; REAL = T(7) - .12; BARS = T(7, 'in') - .1; ALL = T(8) - .12; NOT = T(8, "it's") - .1; END = S.duration - 2.35
CUTS = [0, TOWN, FISH, MAYOR - .08, HOME2, COUNT, SEARCH, DICT, READ - .1, GAME, SHOT, OVER, SEQ, GR, MORE, REAL, BARS, ALL, NOT, END]
def big(h, s, y, c, k='big'): text(h, 170, y, s, k, c, outline=3)
def burst(h, t, hits, y=88):
    for k, b in enumerate(hits):
        if b - .03 < t < b + .55: L = Image.new('RGBA', (170, 60), (0, 0, 0, 0)); text(L, 85, 30, 'HUSS', 'big', (AMBER, LIME, PINK)[k], outline=3); z = 1.45 - .45 * ease(t, b - .03, b + .09); L = L.resize((round(170 * z), round(60 * z)), 0).rotate((-6, 5, -3)[k], expand=True); h.alpha_composite(L, (round(clamp((110, 215, 165)[k] - L.width / 2, 8, 312 - L.width)), y + (0, 26, 52)[k] - L.height // 2 + 14))
def scene(t):
    h = hud(); cap_y = 484; cam = (1., 180, 320); hot = PINK if any(V.on(t, n) for n in S.cast) else AMBER; plain = True
    if t < TOWN:
        q = t / TOWN; near = t < T(0) - .1; im = home(t, BH if near else None); cam = (2.0, 256, 480) if near else (mix(2.0, 1.72, (t - T(0)) / (TOWN - T(0))), 250, 480); note(h, 56, 'FROM A CARTOON BY @LARPNIVERSE'); burst(h, t, BH); plain = not near
    elif t < FISH: q = (t - TOWN) / (FISH - TOWN); im = home(t); cam = (mix(1.75, 1.5, q), 232, mix(300, 320, q)); tag(h, 60, 'EVERY NIGHT', None, PINK) if t > T(1, 'every') - .05 else None
    elif t < HOME2:
        im = party(t); k = ease(t, MAYOR - .15, MAYOR + .1); cam = (mix(2.3, 1.5, k), mix(136, 150, k), mix(396, 352, k)); tag(h, 60, 'GOLDFISH', 'BIRTHDAY PARTY FOR A', AMBER) if t < MAYOR - .1 else None
        if t > MAYOR - .1: tag(h, 60, 'HAPPY BIRTHDAY', None, PINK)
    elif t < COUNT: q = (t - HOME2) / (COUNT - HOME2); im = home(t); cam = (mix(1.35, 1.75, q), 236, mix(420, 470, q)); tag(h, 60, 'JUST BREATHING', 'HUSS =', MINT) if t > T(2, 'huss') - .08 else None
    elif t < SEARCH: q = (t - COUNT) / (SEARCH - COUNT); im = home(t); cam = (1.75 + .1 * q, 250, 470); n = max(1, round(116 * ease(t, COUNT + .2, T(3, 'million')))); tag(h, 60, f'{n},000,000', 'VIEWS BY 21 DECEMBER', AMBER)
    elif t < DICT: a = ease(t, T(3, 'page') - .1, T(3, 'sways')); im = page(t, 7 * a * math.sin((t - T(3, 'page')) * 6)); cam = (1.05, 180, 312)
    elif t < GAME: q = clamp((t - READ) / (T('reader', end=True) - READ - .2)); im = entry(t, q); dy = 2 * abs(math.sin((t - READ) * 17)) if V.on(t, 'reader') else 0; cam = (1.12 + .05 * q, 178, 292 + dy)
    elif t < SHOT: q = (t - GAME) / (SHOT - GAME); im = arena(t); cam = (mix(1.5, 1.15, q), mix(140, 175, q), mix(480, 380, q)); tag(h, 60, 'THE BIG GAME', None, AMBER) if t > T(4, 'wins') - .05 else None
    elif t < OVER: im = arena(t, shot=t - SHOT - .05); cam = (1.15, 178, 380); tag(h, 60, 'THE BIG GAME', None, AMBER) if t < SHOT + .8 else tag(h, 60, 'ONE PLAYER', 'WINNING TEAM:', MINT)
    elif t < SEQ: q = (t - OVER) / (SEQ - OVER); im = party(t, False, 1.); cam = (mix(1.45, 2.1, q), mix(165, 136, q), mix(380, 398, q))
    elif t < GR:
        im = home(t, boy=False); player(im, 292, 584, .8, bounce(t)); cam = (1.36, 202, 455); tag(h, 60, 'THE SEQUEL', '17 NOVEMBER', AMBER) if t < T(5, 'everybody') else tag(h, 60, 'EVERYBODY COPIES', None, PINK)
        for i, (w, x) in enumerate((('kevin', 100), ('mayor', 164), ('grandma', 228))):
            a = T(5, w) - .08
            if t > a: player(im, x, 584 - 30 * (1 - ease(t, a, a + .12)), .88, bounce(t, ph=.13 * i + .1), i + 1)
    elif t < REAL:
        im = home(t, boy=False); hits = GH if t < GH[2] + .3 else None; player(im, 236, 590, 1.35, bounce(t, hits), 3); cam = (1.75, 236, 470)
        if t < MORE: burst(h, t, GH, 88)
        else:
            u = ease(t, MORE + .1, T(6, 'views') + .1); plate(h, 58, 56, 282, 136, PINK); d = ImageDraw.Draw(h); text(h, 170, 70, 'VIEWS, IN THE CARTOON', 's', CREAM, outline=0); text(h, 70, 92, 'BOY', 's', CREAM, 'lm', 0); text(h, 70, 118, 'GRANDMA', 's', CREAM, 'lm', 0); d.rectangle((136, 86, 136 + 46, 98), fill='#8a6bd8'); d.rectangle((136, 112, 136 + 134 * u, 124), fill=PINK)
    elif t < BARS: q = (t - REAL) / (BARS - REAL); im = home(t, boy=False); player(im, 176, 580, 1., bounce(t)); a = T(7, 'account') - .1; cam = (1.6, 236, 470); tag(h, 60, 'A REAL COPYCAT', '20 NOVEMBER', CORAL); player(im, 276, 580 - 30 * (1 - ease(t, a, a + .12)), 1., bounce(t, ph=.16), colour=1) if t > a else None
    elif t < ALL:
        a, b = ease(t, BARS + .1, BARS + .5), ease(t, T(7, 'copy') - .1, T(7, 'twelve')); im = chart(t, a, b); cam = (1.1, 176, 400); tag(h, 54, 'PLAYS, WEEK TWO', '18 TO 24 NOVEMBER', AMBER); note(h, 232, 'ORIGINAL 8.8M', x=88); cap_y = 484
        if b > .9: note(h, 108, 'COPY 103.3M', CORAL, 236)
    else:
        cap_y = 146; n = round(28 * ease(t, ALL, T(8, 'videos'))); three = [END + .25 + .42 * k for k in range(3)]; im = crowd(t, max(1, n), hits=three if t > END else None); q = (t - ALL) / (S.duration - ALL); cam = (mix(1.5, 1.12, ease(t, ALL, T(8, 'videos'))), 180, 430)
        if t < NOT: tag(h, 60, '620,000+ VIDEOS', 'BY MID-DECEMBER', AMBER)
        elif t < END: tag(h, 60, 'NOT JOINING IN', None, MINT)
        burst(h, t, three, 90)
    if plain: caption(h, CAPS, t, cap_y, hot)
    return im, cam, h
def frame(t): im, cam, h = scene(t); return finish(shoot(im, *cam), h)
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills': stills(frame, [float(x) for x in sys.argv[3:]] or [round(a + f * (b - a), 2) for a, b in zip(CUTS, CUTS[1:] + [S.duration]) for f in ((.25, .85) if b - a > 1.5 else (.6,))], sys.argv[2])
    elif mode == 'cuts': print(S.duration, [round(c, 2) for c in CUTS], [(n, round(T(n), 2), round(T(n, end=True), 2)) for n in S.cast], BH, GH)
    else:
        from mix import mixdown; wav = mixdown(); render(frame, S.duration, wav, EP / 'exports' / ('draft.mp4' if mode == 'draft' else 'huss-final.mp4'), mode == 'draft'); S.srt(EP / 'exports/huss.srt')
