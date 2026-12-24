"""Episode 25. A hole through the Earth, and what goes wrong with it before anything goes right.
python3 film.py stills | cuts | draft | final. Timing follows the narration take, so a re-record re-cuts the film.
The cross-section of the Earth is our drawing, to scale for the core and not for the hole."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.wide import *
R = str(EP / 'assets/raw') + '/'; TAKE = 11
S = Script(EP, TAKE, gaps=[.3, .32, .32, .32, .34, .36], lead=.12, tail=2.4, maxgap=.14)
CAPS = S.captions(); T = S.at; A = lambda i, w=None, k=0: T(i, w, k) - .12
STAND, FALLS, SHOCK, HANG = pieces(R + 'diver_a_00.png', 4); DRILL, CAP, THERMO, GLOBE = pieces(R + 'kit_00.png', 4)
HOT = '#ff8a3a'; ICE = '#9fd8ff'
@lru_cache(None)
def crop(n, x, y=20): return Image.open(R + n + '_00.png').convert('RGB').crop((x, y, x + 180, y + 320)).resize((360, 640), 0)
def P(n, x, y=20): return crop(n, x, y).copy()
def lit(im, amb, *pools): L = Light(amb); [L.pool(*p) for p in pools]; return L.apply(im)
def void(t, col=ICE, k=1.): return lit(Image.new('RGB', (W, H), '#7f8fc0'), (.13 * k, .15 * k, .3 * k), (180, 300, 300, col, .42 + .03 * math.sin(t * 2)))
def item(im, s, x, y, z=1., rot=0): stand(im, s, x, y, z, rot=rot, shadow=None)
@lru_cache(None)
def _ice(flip):
    """The hole in the ice, fitted to a tall frame: the painting at 1.4 times, with more sky above and more ice below."""
    src = Image.open(R + 'icehole_00.png').convert('RGB').crop((236, 0, 493, 360)).resize((360, 504), 0); im = Image.new('RGB', (W, H)); im.paste(src.crop((0, 0, 360, 40)).transpose(Image.FLIP_TOP_BOTTOM), (0, 0)); im.paste(src, (0, 40)); im.paste(src.crop((0, 408, 360, 504)).transpose(Image.FLIP_TOP_BOTTOM), (0, 544)); return im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im
HX, HY = 181, 334                                                                     # the middle of the hole
def ice(t, flip=False, warm=0.):
    im = _ice(flip).copy(); d = ImageDraw.Draw(im)
    for k in range(26): g = random.Random(k * 7 + 5); x = (g.random() * 420 + t * (30 + 40 * g.random())) % 400 - 20; y = (g.random() * 640 + t * (12 + 20 * g.random())) % 640; d.point((x, y), fill='#dfeaff'); g.random() > .6 and d.point((x + 1, y), fill='#dfeaff')
    return lit(im, (1. + .12 * warm, 1., 1. - .15 * warm), (HX, HY + 60, 220, '#ffb070' if warm else '#ffc890', .1 + .03 * math.sin(t * 5)))
def shaft(t, k=1., heat=0.):
    im = P('shaft', 230); d = ImageDraw.Draw(im)
    for i in range(14): g = random.Random(i * 11 + 2); a = g.random() * 6.283; q = (t * (.9 + g.random()) + g.random()) % 1; r0, r1 = 30 + 300 * q, 30 + 300 * min(1, q + .1); d.line((180 + r0 * math.cos(a), 320 + r0 * math.sin(a), 180 + r1 * math.cos(a), 320 + r1 * math.sin(a)), fill='#ffd9b0')
    return lit(im, (k, k * (1 - .15 * heat), k * (1 - .3 * heat)), (180, 320, 140 + 120 * heat, '#ffb35a', .25 + .4 * heat + .04 * math.sin(t * 8)))
EX, EY, ER = 180, 262, 138
def earth(t, bore=1., dot=None, tick=False, poles=False):
    """The Earth in cross-section. The core is to scale. The hole is not: at this size it would be far too thin to see."""
    im = Image.new('RGB', (W, H), '#070a1a'); d = ImageDraw.Draw(im)
    for k in range(60): g = random.Random(k * 3 + 1); x, y = g.random() * 360, g.random() * 640; (math.sin(t * 2 + k) > -.6) and d.point((x, y), fill='#c8d4ff')
    for r, c in ((ER, '#3f7fd0'), (ER - 5, '#6b4a2f'), (ER - 9, '#b8482a'), (82, '#f0871c'), (29, '#ffe680')): d.ellipse((EX - r, EY - r, EX + r, EY + r), fill=c, outline='#05060f')
    [d.arc((EX - ER, EY - ER, EX + ER, EY + ER), a, a + 26, fill='#4fae5a', width=5) for a in (20, 95, 160, 230, 300)]
    if bore > 0: y1 = EY - ER + 2 * ER * bore; d.line((EX, EY - ER, EX, y1), fill='#05060f', width=7); d.line((EX, EY - ER, EX, y1), fill='#1a1f3a', width=3)
    if tick: d.line((EX, EY - ER, EX, EY - ER + 3), fill='#ff4a3a', width=3); d.line((EX + 70, EY - ER - 34, EX + 6, EY - ER - 2), fill=CREAM, width=2); d.polygon([(EX + 3, EY - ER - 1), (EX + 16, EY - ER - 2), (EX + 9, EY - ER - 12)], fill=CREAM)
    if poles: text(im, EX, EY - ER - 14, 'NORTH POLE', 's', CREAM, 'mm', 2); text(im, EX, EY + ER + 14, 'SOUTH POLE', 's', CREAM, 'mm', 2)
    if dot is not None: y = EY - ER + 2 * ER * dot; d.ellipse((EX - 8, y - 8, EX + 8, y + 8), fill='#ff7ac8', outline='#05060f', width=2); d.ellipse((EX - 5, y - 11, EX + 5, y - 5), fill='#ffd23a', outline='#05060f')
    return im
def drop(q): q = clamp(q); u = 2 * q; return u * u / 2 if u <= 1 else 1 - (2 - u) ** 2 / 2      # falling at near-constant gravity, as Klotz found, then the mirror image
def leap(im, t, a, flip=False):
    """The pig on the near rim, and then not."""
    q = (t - a) / .75
    if q < 0: stand(im, STAND, HX, 416 + 1.5 * math.sin(t * 3), 1.7); return
    if q < 1: y = mix(416, HY + 20, q) - 90 * math.sin(q * math.pi) * (1 - q * .4); z = mix(1.7, .5, q * q); item(im, FALLS, HX, y + 20 * z, z, 360 * q)
JUMP = A(0, 'and'); PROB = A(1); DEEP = A(1, 'the'); TWELVE = A(1, "it's"); NINE = A(1, 'and'); THOU = A(1, "that's"); STOP = A(1, 'they'); SPIN = A(2); UNLESS = A(2, 'so'); HIT = A(2, "you'll"); AIR = A(3); STUDY = A(3, 'one'); STAY = A(3, 'and', 1); SO = A(4); WHICH = A(4, 'which'); WORKS = A(5); FALL = A(5, "you'd"); ARR = A(5, 'and'); GRAB = A(6); OTHER = A(6, 'otherwise'); END = T(6, end=True) + .4
CUTS = [0, JUMP, PROB, DEEP, TWELVE, NINE, THOU, STOP, SPIN, UNLESS, HIT, AIR, STUDY, STAY, SO, WHICH, WORKS, FALL, ARR, GRAB, OTHER, END]
LIST = [('pole', 'POLE TO POLE'), ('no', 'NO AIR'), ('walls', 'WALLS THAT SURVIVE')]
def scene(t):
    h = hud(); hot = AMBER; cam = (1., 180, 320)
    if t < JUMP: im = earth(t, ease(t, T(0, 'drilled') - .1, T(0, 'earth') + .3)); cam = drift(t, 0, JUMP, (1.25, 180, 270), (1.04, 180, 300)); tag(h, 58, 'A HOLE THROUGH THE EARTH', 'SUPPOSE:', AMBER) if t > T(0, 'drilled') - .1 else tag(h, 58, 'SUPPOSE:', None, AMBER)
    elif t < PROB: im = ice(t); leap(im, t, T(0, 'jumped') - .05); cam = drift(t, JUMP, PROB, (1.05, 180, 330), (1.3, 180, 350)); tag(h, 58, 'AND JUMPED IN', None, AMBER) if t > T(0, 'jumped') - .1 else None
    elif t < DEEP: im = shaft(t, .8); item(im, FALLS, 180, 360, 2.4, 20 * math.sin(t * 3)); cam = drift(t, PROB, DEEP, (1.02, 180, 320), (1.15, 180, 320)); stamp(h, 180, 170, 'SOME PROBLEMS', CORAL, t, T(1, 'some') - .1, -5, 'xl')
    elif t < TWELVE: im = P('ruin', 230, 40); cam = drift(t, DEEP, TWELVE, (1.05, 180, 330), (1.45, 180, 420)); tag(h, 58, 'EVER DUG', 'THE DEEPEST HOLE', AMBER) if t < T(1, 'russia') - .2 else tag(h, 58, 'KOLA, RUSSIA', 'THE DEEPEST HOLE EVER DUG', AMBER)
    elif t < NINE: im = P('ruin', 230, 40); cam = drift(t, TWELVE, NINE, (1.45, 180, 420), (2.3, 180, 470)); big(h, 170, '12 KM', AMBER, 'huge'); note(h, 216, 'DEEP. REACHED IN 1989.')
    elif t < THOU:
        im = void(t, '#ffd98a'); item(im, CAP, 180, 420, 3.2, 2 * math.sin(t * 2)); cam = drift(t, NINE, THOU, (1.02, 180, 320), (1.1, 180, 330)); d = ImageDraw.Draw(h); k = ease(t, T(1, 'nine') - .1, T(1, 'nine') + .3)
        if k > 0: d.line((180 - 62 * k, 250, 180 + 62 * k, 250), fill=CREAM, width=3); [d.line((180 + s * 62 * k, 242, 180 + s * 62 * k, 258), fill=CREAM, width=3) for s in (-1, 1)]; big(h, 210, '9 INCHES', AMBER, 'big'); note(h, 440, 'THE HOLE IS UNDER THIS')
    elif t < STOP: im = earth(t, 0, None, True); cam = drift(t, THOU, STOP, (1.04, 180, 300), (1.5, 190, 160)); t > T(1, 'thousandth') - .2 and (big(h, 130, '1/1,000', AMBER, 'huge'), note(h, 176, 'OF THE WAY THROUGH')); tag(h, 58, '12 KM OF 12,742', None, AMBER)
    elif t < SPIN:
        im = void(t, '#ff6a4a'); q = ease(t, STOP + .2, T(1, 'degrees')); item(im, THERMO, 180, 460, 3., 2 * math.sin(t * 9) * q); cam = drift(t, STOP, SPIN, (1.02, 180, 320), (1.1, 180, 330)); tag(h, 58, 'DRILLING STOPPED', '1992', CORAL)
        if t > T(1, 'hundred') - .15: big(h, 130, '180°C', CORAL, 'huge'); note(h, 176, 'AT THE BOTTOM')
    elif t < UNLESS: im = void(t); a = t * 2.2; item(im, GLOBE, 180 + 6 * math.sin(a), 450, 3.4, 9 * math.sin(a)); cam = drift(t, SPIN, UNLESS, (1.02, 180, 320), (1.12, 180, 330)); tag(h, 58, 'THE EARTH SPINS', 'ALSO:', AMBER); d = ImageDraw.Draw(h); [d.arc((70, 130 + 14 * i, 290, 190 + 14 * i), 200 + 40 * ((t * 1.5 + i * .3) % 1), 250 + 40 * ((t * 1.5 + i * .3) % 1), fill=CREAM, width=3) for i in range(3)]
    elif t < HIT: im = earth(t, 1., None, False, t > T(2, 'pole') - .15); cam = drift(t, UNLESS, HIT, (1.02, 180, 300), (1.06, 180, 300)); tag(h, 58, 'POLE TO POLE', 'THE ONLY HOLE THAT WORKS:', AMBER) if t > T(2, 'pole') - .15 else tag(h, 58, 'ANY OTHER HOLE:', None, AMBER)
    elif t < AIR:
        a = T(2, 'wall') - .12; q = ease(t, HIT, a); im = shaft(t, .9); sh = 9 * math.sin(t * 60) * (a < t < a + .35); item(im, SHOCK if t > a else FALLS, 180 + 96 * q, 360, 2.2, 30 * q + (20 if t > a else 0)); cam = (1.08, 180 + sh, 320); stamp(h, 180, 170, 'THE WALL', CORAL, t, a, -5, 'xl')
    elif t < STUDY: im = shaft(t, .6); motes(im, t, 40, '#cfe6ff', 0, 360, 100, 560); item(im, FALLS, 180, 350 + 8 * math.sin(t * 1.4), 2.2, 6 * math.sin(t * 1.1)); cam = drift(t, AIR, STUDY, (1.02, 180, 320), (1.08, 180, 320)); tag(h, 58, 'AIR IN THE TUNNEL', 'AND IF THERE IS', AMBER)
    elif t < STAY:
        im = shaft(t, .55); motes(im, t, 40, '#cfe6ff', 0, 360, 100, 560); item(im, FALLS, 180, 390 + 8 * math.sin(t * 1.4), 2.0, 6 * math.sin(t * 1.1)); cam = drift(t, STUDY, STAY, (1.08, 180, 320), (1.14, 180, 320)); note(h, 66, 'ONE STUDY, 2016', MINT)
        if t > T(3, 'nearly') - .15: big(h, 150, '1.8 YEARS', AMBER, 'huge'); note(h, 196, 'TO REACH THE MIDDLE')
    elif t < SO: im = earth(t, 1., .5 + .012 * math.sin(t * 5) * math.exp(-(t - STAY)), False, False); cam = drift(t, STAY, SO, (1.3, 180, 270), (1.6, 180, 262)); tag(h, 58, 'AND STAYS THERE', None, CORAL)
    elif t < WHICH:
        im = void(t, '#ffd98a'); cam = drift(t, SO, WHICH, (1.02, 180, 320), (1.06, 180, 320)); tag(h, 58, 'SO. WHAT YOU NEED:', None, AMBER); d = ImageDraw.Draw(h)
        for i, (w, s) in enumerate(LIST):
            if t > T(4, w) - .12: y = 190 + 70 * i; d.rectangle((60, y - 14, 88, y + 14), outline=CREAM, width=3); d.line((66, y, 73, y + 8, 86, y - 12), fill=MINT, width=4); text(h, 104, y, s, 'm', CREAM, 'lm', 2)
        stand(im, STAND, 262, 452 + 1.5 * math.sin(t * 3), 1.5)
    elif t < WORKS: q = ease(t, WHICH, WORKS); im = shaft(t, 1., q); cam = drift(t, WHICH, WORKS, (1.6, 180, 320), (3.4, 180, 320)); tag(h, 58, 'THE MIDDLE', None, HOT); t > T(4, 'hot') - .15 and (big(h, 170, '5,400°C', HOT, 'huge'), note(h, 216, 'ROUGHLY')); t > T(4, 'surface') - .15 and note(h, 430, 'ABOUT AS HOT AS THE SURFACE OF THE SUN', CREAM)
    elif t < FALL: im = ice(t); leap(im, t, WORKS + .35); cam = drift(t, WORKS, FALL, (1.05, 180, 330), (1.3, 180, 350)); stamp(h, 180, 170, 'IT WORKS', MINT, t, T(5, 'works') - .1, -5, 'xl')
    elif t < ARR:
        q = clamp((t - FALL) / (ARR + .7 - FALL)); im = earth(t, 1., drop(q), False, False); cam = drift(t, FALL, ARR, (1.02, 180, 300), (1.06, 180, 300)); m = int((38 * 60 + 11) * q); clock = f'{m // 60:02d}:{m % 60:02d}'
        if t > T(5, 'eighteen') - .15: tag(h, 58, '18,000 MPH', 'PASSING THE CENTRE AT ABOUT', AMBER); note(h, 100, 'A TEXTBOOK FIGURE. TIME: ' + clock)
        else: tag(h, 58, clock, 'FALLING FOR', AMBER)
    elif t < GRAB:
        im = ice(t, True, 1.); q = ease(t, ARR + .5, T(5, 'not')); y = mix(HY + 30, HY - 70, 1 - (1 - q) ** 2); z = mix(.6, 1.7, q)
        if t > ARR + .5: item(im, FALLS, 360 - HX, y + 30 * z, z, 180)
        cam = drift(t, ARR, GRAB, (1.05, 180, 330), (1.3, 180, 340)); tag(h, 58, 'THE SOUTH POLE', '38 MIN 11 SEC LATER:', AMBER); t > T(5, 'not') - .1 and (big(h, 150, '0 MPH', MINT, 'huge'), None)
    elif t < OTHER: im = ice(t, True, 1.); item(im, HANG, 360 - HX, 452 + 2 * math.sin(t * 14), 1.8, 3 * math.sin(t * 6)); cam = drift(t, GRAB, OTHER, (1.3, 180, 360), (1.5, 180, 380)); stamp(h, 180, 170, 'GRAB THE EDGE', AMBER, t, T(6, 'grab') - .1, -5, 'xl')
    elif t < END: q = clamp((t - OTHER) / 3.2); im = earth(t, 1., 1 - drop(q * .5), False, False); cam = drift(t, OTHER, END, (1.02, 180, 290), (1.06, 180, 290)); stamp(h, 180, 92, 'GOING BACK', CORAL, t, T(6, 'going') - .1, -4, 'xl')
    else: im = ice(t, True, 1.); cam = drift(t, END, S.duration, (1.3, 180, 350), (1.05, 180, 330)); tag(h, 58, 'BACK IN 38 MINUTES', None, AMBER); note(h, 440, 'SOURCES IN THE DESCRIPTION')
    caption(h, CAPS, t, 484, hot); return im, cam, h
def frame(t): im, cam, h = scene(t); return finish(shoot(im, *cam), h)
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills': stills(frame, [float(x) for x in sys.argv[3:]] or [round(a + f * (b - a), 2) for a, b in zip(CUTS, CUTS[1:] + [S.duration]) for f in ((.3, .88) if b - a > 1.9 else (.7,))], sys.argv[2], 9, 210)
    elif mode == 'cuts': print(S.duration, [round(c, 2) for c in CUTS])
    else:
        from mix import mixdown; wav = mixdown(); render(frame, S.duration, wav, EP / 'exports' / ('draft.mp4' if mode == 'draft' else 'hole-final.mp4'), mode == 'draft'); S.srt(EP / 'exports/hole.srt')
