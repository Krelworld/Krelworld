"""Episode 5. The meme about breakfast: Indonesia's sahur wake-up drum.
python3 film.py stills | draft | final     Timing follows the narration take, so a re-record re-cuts the film.
The drum is an ordinary village drum. The meme character is never drawn.
"""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.silly import *
R = str(EP / 'assets/raw') + '/'; R6 = str(EP.parent / '06-santa/assets/raw') + '/'
TAKE = 11
S = Script(EP, TAKE, gaps=[.35, .35, .15, .95, .1, .3, .35, .15], lead=.15, tail=2.6, maxgap=.14, cast={0: [('ghost', .45)], 3: [('auntie', .35)], 5: [('alarm', .35)], 8: [('polite', .3)]})
CAPS = S.captions(); T = S.at; V = Talk(S)
B = lambda n: back(R + n + '_00.png').copy()
drum = lambda z=1.: cut(R6 + 'drums_00.png', (110, 3, 145, 126), z)
CREW = [cut(R + 'crew_00.png', b) for b in ((2, 14, 76, 128), (97, 14, 156, 128), (189, 8, 255, 128))]
@lru_cache(None)
def shade_of(z):
    """The shadow of a drum and its beater. Nothing else."""
    d = drum(z); w, hh = d.size; im = Image.new('L', (w + round(60 * z), hh + round(20 * z)), 0); im.paste(255, (0, round(20 * z)), d.getchannel('A')); q = ImageDraw.Draw(im); q.line((w - 2, hh * .62, w + 46 * z, hh * .18), fill=255, width=round(7 * z)); q.ellipse((w + 36 * z, hh * .06, w + 58 * z, hh * .06 + 24 * z), fill=255); return im
def bedroom(t, grow=0., lean=0., lit=0., shake=0):
    im = B('bedroom'); a = np.asarray(im).astype(np.float32)
    if grow > 0:
        m = shade_of(round(mix(.9, 1.85, grow), 2)); m = m.rotate(lean, resample=0, expand=True); L = Image.new('L', (W, H), 0); L.paste(m, (round(188 - m.width / 2 + shake), round(392 - m.height))); wall = np.zeros((H, W), np.float32); wall[84:396, 76:290] = 1; k = (np.asarray(L) / 255 * wall * min(1, grow * 3) * .82)[..., None]; a = a * (1 - k) + np.array([8, 5, 16]) * k
    im = Image.fromarray(a.astype(np.uint8)); b = round(1.4 * math.sin(t * 1.7)); im.paste(im.crop((95, 388, 270, 440)), (95, 388 - max(0, b))) if b > 0 else None
    c = 1.18 + .2 * lit; L = Light((c, c, c * 1.04)); L.pool(52, 440, 110, '#ffb14e', .45 + .12 * math.sin(t * 8) * math.sin(t * 3)); L.pool(40, 260, 150, '#8fb4ff', .25)
    if lit: L.pool(180, 300, 330, '#ffc36b', 2.6 * lit, .10 * lit)
    return L.apply(im)
def zzz(h, t, x=112, y=300):
    for k in range(3): q = (t * .45 + k / 3) % 1; text(h, x + 26 * q + 4 * math.sin(t * 2 + k), y - 56 * q, 'Z', 'm' if q < .5 else 'l', CREAM)
def meal(t):
    im = B('meal'); L = Light((.97, .97, 1)); L.pool(180, 100, 260, '#ffc36b', .28 + .02 * math.sin(t * 7), .02); im = L.apply(im); d = ImageDraw.Draw(im)
    for k in range(14): q = (t * .35 + k / 14) % 1; x = 190 + 9 * math.sin(q * 7 + k) + (k % 3 - 1) * 5; y = 376 - 52 * q; d.point((x, y), fill='#d9cbbd') if q < .85 else None
    return im
WIN = [((69, 392, 82, 418), 0), ((88, 240, 100, 288), .9), ((112, 262, 134, 284), .5), ((153, 392, 164, 412), .7), ((306, 266, 318, 300), 1.3), ((338, 250, 354, 290), 1.7), ((24, 390, 46, 420), .2)]
def lane(t, on):
    """on: seconds since the waking-up began; windows light one after another."""
    im = B('lane'); a = np.asarray(im).copy(); L = Light((1.02, 1.02, 1.06)); L.pool(230, 280, 80, '#ffd68a', .5)
    for (x0, y0, x1, y1), dl in WIN:
        if on > dl:
            r = a[y0:y1, x0:x1]; dark = r.astype(int).sum(2) < 175; r[dark] = (236, 150, 62); L.pool((x0 + x1) / 2, (y0 + y1) / 2, 60, '#ffae5e', .35)
    return L.apply(Image.fromarray(a))
def crew(im, t, x, y, who=(0, 1, 2), z=1.35, hop=1.):
    d = ImageDraw.Draw(im); gap = 74 * z
    for i in who:
        s = CREW[i]; s = s.resize((round(s.width * z), round(s.height * z)), 0); xx = x + (i - 1) * gap; b = abs(math.sin(t * 7.2 + i * .9)) * 6 * hop; d.ellipse((xx - 26 * z, y - 5, xx + 26 * z, y + 6), fill='#8a6b62'); put(im, s, xx, y - s.height / 2 - b)
        if math.sin(t * 14.4 + i * 1.8) > .55 and hop:
            bx, by = xx + (26, 24, 24)[i] * z, y - (84, 66, 62)[i] * z - b
            for k in range(5): an = k * 1.256 + t; d.line((bx + 13 * z * math.cos(an), by + 13 * z * math.sin(an), bx + 19 * z * math.cos(an), by + 19 * z * math.sin(an)), fill='#ffe9a8', width=2)
def post(t, hit=0., fire=0.):
    im = B('post'); 
    if hit: a = round(2.4 * math.sin(t * 60) * hit); src = im.crop((142, 420, 176, 490)); im.paste(src, (142 + a, 420), oval(34, 70))
    L = Light((1, 1, 1.02)); L.pool(210, 430, 90, '#ffbe6a', .35 + .05 * math.sin(t * 6))
    if fire:
        f = fire * (.7 + .3 * math.sin(t * 17) * math.sin(t * 7)); L.pool(258, 276, 150, '#ff6a2a', 1.4 * f, .16 * f); im = L.apply(im); d = ImageDraw.Draw(im)
        for k in range(46): r = random.Random(k); q = (t * (1.1 + r.random()) + r.random()) % 1; x = 258 + (r.random() - .5) * 44 * (1 - q * .6) + 5 * math.sin(t * 6 + k); y = 282 - 66 * q * fire; c = ('#ffe27a', '#ffb03a', '#ff6a2a', '#a83a2a')[min(3, int(q * 4))]; s = 3 * (1 - q) + 1; d.rectangle((x - s, y - s, x + s, y + s), fill=c)
        return im
    return L.apply(im)
SCR = (133, 298, 233, 364)
@lru_cache(None)
def sketch(legs, step):
    """What came back, in outline."""
    im = Image.new('RGB', (SCR[2] - SCR[0], SCR[3] - SCR[1]), '#e9f6fb'); d = ImageDraw.Draw(im); c = '#3b5b9a'
    if step > 0: d.rounded_rectangle((41, 8, 58, 42), 4, outline=c, width=2, fill='#c99355')
    if step > 1: d.line((50, 15, 50, 33), fill=c, width=3)
    for i in range(legs): x = 45 + 10 * i if legs > 1 else 50; d.line((x, 42, x, 58), fill='#a86f4b', width=4); d.line((x, 59, x + 6, 59), fill='#a86f4b', width=4)
    return im
def desk(t, img):
    im = B('desk'); im.paste(img, SCR[:2]); L = Light((1.1, 1.1, 1.15)); L.pool(183, 330, 150, '#bfe8ff', .35, .03); return L.apply(im)
def genoa(t):
    im = back(R6 + 'court_00.png').copy(); s = drum(1); d = ImageDraw.Draw(im); d.ellipse((150, 465, 194, 475), fill='#2a1216'); put(im, s, 172, 470 - s.height / 2); L = Light((1, .97, .96)); L.pool(172, 430, 170, '#ffcf8a', .55, .05); return L.apply(im)

GHOST, AUNT, ALARM, POLITE = (T(n) for n in ('ghost', 'auntie', 'alarm', 'polite')); GEND = T('ghost', end=True)
FOOD = T(0) - .14; SUN = T(1, 'after') - .1; SLEEP = T(1, 'so') - .1; STREET = T(2) - .15; TUNG = T(3) - .15; POST = T(4) - .15; FIRE = ALARM - .1; ASK = T(5) - .15; LEGS = T(5, 'one') - .1; TWO = T(5, 'it') - .1; LAW = T(6) - .12; BACK = T(7) - .12; END = T('polite', end=True); LAMP = END + 1.45
CUTS = [0, FOOD, SUN, SLEEP, STREET, AUNT - .08, TUNG, POST, FIRE, ASK, LEGS, TWO, LAW, BACK, POLITE - .1, END + .1, LAMP]
def scene(t):
    h = hud(); cap_y = 474; cam = (1., 180, 320); hot = PINK if any(V.on(t, n) for n in S.cast) else AMBER; plain = True
    if t < FOOD:                                                                      # it comes to your house
        g = ease(t, .2, T('ghost', 'it')); slam = t > T('ghost', 'your'); sh = 3 * math.sin(t * 57) if slam and t < GEND else 0; im = bedroom(t, mix(.12, 1, g), 5 * math.sin(t * 1.3), 0, sh); q = t / FOOD
        cam = (mix(1.22, 1.5, q) + (.12 if slam else 0), 172 + sh, mix(330, 312, q)); note(h, 56, 'TRANSLATED FROM THE VIDEO')
        n = sum(t > x for x in (T('ghost', 'called'), T('ghost', 'called') + .35, T('ghost', 'three')))
        if t < T('ghost', 'and') + .4: [text(h, 96 + 74 * k, 104, 'TUNG', 'l', AMBER if k < n else '#4b5684') for k in range(3)]
        if slam and int(t * 14) % 3 == 0: im = grade(im, (1.5, 1.4, 1.7), (20, 16, 34))
    elif t < SLEEP:                                                                   # breakfast
        q = t - FOOD; im = meal(t); cam = (mix(1.5, 1.72, q / 7), 180, 404)
        if t > T(1) - .05 and t < SUN: tag(h, 60, 'SAHUR', 'THE MEAL BEFORE DAWN', MINT)
        if t > SUN:
            plate(h, 32, 60, 308, 122, AMBER); d = ImageDraw.Draw(h); u = ease(t, SUN, T(1, 'sunset') + .2); x = mix(62, 278, u); text(h, 62, 74, 'DAWN', 's', CREAM, outline=0); text(h, 274, 74, 'SUNSET', 's', CREAM, outline=0); d.rectangle((62, 86, 278, 92), fill='#2b3557'); d.rectangle((62, 86, x, 92), fill=CORAL); d.ellipse((x - 7, 82, x + 7, 96), fill='#ffd95e', outline=INK); text(h, 170, 109, 'NO FOOD, NO DRINK', 'm', CORAL, outline=0)
    elif t < STREET: im = bedroom(t); cam = (1.75 + .03 * (t - SLEEP), 168, 392); zzz(h, t)
    elif t < TUNG:                                                                    # the neighbours
        q = t - STREET; im = lane(t, t - T(2, 'waking')); x = mix(-190, 196, ease(t, STREET + .2, T(2, 'with') + .2)); cam = (1.0 + .04 * q / 9, 180, 330); z = 1.35
        if t > AUNT - .1: im = lane(t, 99); k = ease(t, AUNT - .1, AUNT + .1); crew(im, t, 196, 610); cam = (mix(1.04, 1.75, k), mix(180, 118, k), mix(330, 470, k)); cap_y = 484; tag(h, 60, 'SAHUR! SAHUR!', None, PINK) if t < T('auntie', 'come') - .05 else tag(h, 60, 'UP YOU GET', None, PINK)
        else:
            crew(im, t, x, 610); cap_y = 262 if False else 474
            if t > T(2, 'pans') - .05: note(h, 60, 'PANS', x=62)
            if t > T(2, 'water') - .05: note(h, 60, 'WATER JUGS', x=146)
            if t > T(2, 'kentongan') - .05: note(h, 60, 'KENTONGAN', AMBER, 250)
            elif t > T(2, 'log') - .05: note(h, 60, 'A LOG', x=250)
            cap_y = 120
    elif t < POST:                                                                    # tung
        a = T(3, 'tung'); im = lane(t, 99); crew(im, t, -26, 604, (2,), 2.6, 1. if t > a + .55 else .25); im = im; cam = (1.1 + .045 * (t - TUNG), 180, 420); hits = [a - .02, a + .62, a + .95]; tag(h, 60, 'KENTONGAN', None, AMBER)
        for k, b in enumerate(hits):
            if b < t < b + .6: L_ = Image.new('RGBA', (180, 60), (0, 0, 0, 0)); text(L_, 90, 30, 'TUNG', 'big', (AMBER, LIME, PINK)[k], outline=3); z = 1.3 - .3 * ease(t, b, b + .1); L_ = L_.resize((round(180 * z), round(60 * z)), 0).rotate((-7, 6, -4)[k], expand=True); h.alpha_composite(L_, (max(0, round((92, 200, 120)[k] - L_.width / 2 + 30)), (120, 168, 214)[k] - L_.height // 2 + 20))
        cap_y = 484
    elif t < ASK:                                                                     # its other jobs
        q = t - POST; f = ease(t, FIRE, FIRE + .3); fast = t > T(4, 'fast') - .1; im = post(t, (.5 if fast else 0) + .6 * f + (.35 if q % 1.1 < .12 else 0), f); z = ease(t, FIRE, FIRE + .2); cam = (mix(mix(1.3, 1.8, q / 6), 1.25, z), mix(188, 206, z) + 3 * f * math.sin(t * 50), mix(440, 350, z)); cap_y = 484
        if t < FIRE:
            for w, s, y, c in (('meetings', 'MEETINGS', 60, MINT), ('prayer', 'PRAYER', 94, SKY)): tag(h, y, s, None, c) if t > T(4, w) - .05 else None
            if fast: stamp(h, 166, 152, 'FASTER', CORAL, t, T(4, 'fast') - .05, 4)
        else: plain = False; chunky(h, CAPS, t, 150); rain(h, t, 4, (20, 200, 220, 440), ('fire', 'bell'))
    elif t < LAW:                                                                     # an A.I. is asked nicely
        q = t - ASK; st = 0 if t < T(5, 'turn') else 1 if t < T(5, 'character') - .2 else 2; legs = 0 if t < LEGS + .5 else 0; legs = 2 if t > T(5, 'two') - .08 else 0; im = desk(t, sketch(legs, st)); z = ease(t, LEGS - .2, LEGS + .5); cam = (mix(mix(1.15, 1.4, q / 7), 2.5, z), 183, mix(350, 372, z)); cap_y = 484
        if t < LEGS: tag(h, 60, '2025', 'THE DAY BEFORE RAMADAN', AMBER); note(h, 114, 'FACE NOT PICTURED') if t > T(5, 'character') else None
        else:
            two = t > T(5, 'two') - .08; w = 74; plate(h, 170 - w, 56, 170 + w, 118, CORAL if two else MINT); text(h, 108, 73, 'LEGS ORDERED', 's', CREAM, 'lm', 0); text(h, 234, 73, '1', 'm', MINT, 'rm', 0); text(h, 108, 100, 'LEGS DELIVERED', 's', CREAM, 'lm', 0); text(h, 234, 100, '2' if two else '...', 'm', CORAL if two else '#7485b8', 'rm', 0)
    elif t < BACK: im = genoa(t); cam = (1.5 + .05 * (t - LAW), 176, 418); tag(h, 60, 'COURT OF GENOA', 'NOVEMBER 2026', AMBER); stamp(h, 166, 146, 'TWO LEGS', CORAL, t, T(6, 'pointed') - .1, -4)
    else:                                                                             # manners
        q = t - BACK; pol = t > POLITE - .1; lit = ease(t, LAMP, LAMP + .08) if t > LAMP else 0; g = mix(.95, .5, ease(t, POLITE - .2, POLITE + .3)); im = bedroom(t, 0 if lit else g, (9 * math.sin((t - POLITE) * 3.2) if pol and t < END else 3 * math.sin(t * 1.3)), lit); cam = (mix(1.5, 1.32, ease(t, POLITE, END)), 172, 334)
        if t < END + .05: note(h, 56, 'TRANSLATED FROM THE VIDEO')
        for k in range(3):
            b = END + .35 + .33 * k
            if b < t < LAMP + .1: text(h, 96 + 74 * k, 104, 'TUNG', 'l', AMBER)
        if t < LAMP: zzz(h, t, 84, 330) if t > END else None
        elif t > LAMP + .25: i = icon('bell', 2); h.alpha_composite(i, (158, 96)); text(h, 170, 134, 'SAHUR', 'l', MINT)
    if plain: caption(h, CAPS, t, cap_y, hot)
    return im, cam, h
def frame(t):
    im, cam, h = scene(t); return finish(shoot(im, *cam), h)
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills': stills(frame, [float(x) for x in sys.argv[3:]] or [round(a + f * (b - a), 2) for a, b in zip(CUTS, CUTS[1:] + [S.duration]) for f in ((.2, .85) if b - a > 1.6 else (.6,))], sys.argv[2])
    elif mode == 'cuts': print(S.duration, [round(c, 2) for c in CUTS], [(n, round(T(n), 2), round(T(n, end=True), 2)) for n in S.cast])
    else:
        from mix import mixdown; wav = mixdown(); render(frame, S.duration, wav, EP / 'exports' / ('draft.mp4' if mode == 'draft' else 'drum-final.mp4'), mode == 'draft'); S.srt(EP / 'exports/drum.srt')
