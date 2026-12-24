"""Episode 17. Why the headband: a Short cut from episode 16, twenty-five things about Ms Rachel.
python3 film.py stills | cuts | draft | final. She is a real person: never drawn and never imitated. Her son is never shown. Art and voice come from episode 16."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.splice import Splice
from epn.wide import *
L16 = EP.parent / '16-ms-rachel'; R = str(L16 / 'assets/raw') + '/'
S = Splice(EP, [L16 / f'c{k}' for k in (1, 6, 8, 7)], 11, gaps=[.2, .24, .3, .26, .26, 2.0, .3, .3], lead=.12, tail=2.6, maxgap=.12)
CAPS = S.captions(); T = S.at; V = Talk(S); A = lambda i, w=None, k=0: T(i, w, k) - .12
SIT, WAVE, POINT, SHOCK = pieces(R + 'host_a_00.png', 4); SING, GRAD, NAP, JOY = pieces(R + 'host_b_00.png', 4); FLUTE, BAND, DIPLOMA, CUP = pieces(R + 'things_00.png', 4); CUPG = Image.merge('RGBA', (*[CUP.convert('L')] * 3, CUP.getchannel('A')))
PINK = '#ff7ac8'; TVR = (54, 60, 306, 222)
@lru_cache(None)
def crop(n, x, y=20):
    """A portrait window on a landscape painting, at exactly twice the size."""
    return Image.open(R + n + '_00.png').convert('RGB').crop((x, y, x + 180, y + 320)).resize((360, 640), 0)
def P(n, x, y=20): return crop(n, x, y).copy()
def lit(im, amb, *pools): L = Light(amb); [L.pool(*p) for p in pools]; return L.apply(im)
def void(t, col=PINK, k=1.): return lit(Image.new('RGB', (W, H), '#7f8fc0'), (.13 * k, .15 * k, .3 * k), (180, 300, 300, col, .42 + .03 * math.sin(t * 2)))
def item(im, s, x, y, z=1., rot=0): stand(im, s, x, y, z, rot=rot, shadow=None)
def pig(im, s, x, foot, z, t, hop=0., rock=0.): b = 1 + .018 * math.sin(t * 2.6); stand(im, s, x, foot - hop * abs(math.sin(t * 5)), z, 2 - b, b, False, rock * math.sin(t * 2.2))
def tv(t, mode=None, glow=1.):
    """The living room, and the television in it. mode: 'band', '?', a number of waiting dots, or nothing."""
    im = lit(P('lounge', 370), (.8, .84, 1.), (180, 150, 210, '#ffc9de', .5 * glow)); d = ImageDraw.Draw(im); d.rectangle(TVR, fill='#fff0f6', outline='#05060f', width=2)
    if mode == 'band': item(im, BAND, 180, 208, 1.5, 5 * math.sin(t * 1.4))
    elif mode == '?': text(im, 180, 141, '?', 'title', '#b0306a', outline=0)
    elif isinstance(mode, int): [d.ellipse((120 + 50 * i, 131, 140 + 50 * i, 151), fill='#b0306a') for i in range(min(3, mode))]
    return im
def tee(im, x, y, z=1.):
    """A white T-shirt printed with the outline of a man's head. Whose head is his own business."""
    d = ImageDraw.Draw(im); Q = lambda pts: [(x + a * z, y + b * z) for a, b in pts]
    d.polygon(Q([(-30, 0), (-58, 14), (-48, 38), (-32, 30), (-32, 96), (32, 96), (32, 30), (48, 38), (58, 14), (30, 0), (12, 8), (-12, 8)]), fill='#f1efe6', outline='#05060f'); d.arc((x - 13 * z, y - 6 * z, x + 13 * z, y + 12 * z), 0, 180, fill='#b9b5a6', width=2)
    d.ellipse((x - 11 * z, y + 26 * z, x + 11 * z, y + 52 * z), fill='#1b2140'); d.polygon(Q([(-22, 82), (-18, 60), (-6, 52), (6, 52), (18, 60), (22, 82)]), fill='#1b2140')
def page(t, typed):
    im = Image.new('RGB', (W, H), '#1c1418'); d = ImageDraw.Draw(im); [d.line((0, y, W, y + 6), fill='#241a1e') for y in range(0, H, 14)]; d.rectangle((46, 108, 326, 438), fill='#0c080c'); d.rectangle((40, 100, 320, 430), fill='#efe2c0'); d.rectangle((45, 105, 315, 425), outline='#b9a678')
    text(im, 180, 130, 'A SCRIPT', 'm', '#7a6a4c', outline=0); n = int(clamp((t - typed) / 1.5) * 29); s = 'POTTY TRAINING WITH MS RACHEL'[:n]
    if t > typed: text(im, 180, 180, s[:14].strip(), 'l', '#3a2a1c', outline=0); n > 14 and text(im, 180, 210, s[14:].strip(), 'l', '#3a2a1c', outline=0)
    [d.line((70, 260 + 16 * i, 290 - 50 * (i % 3 == 2), 260 + 16 * i), fill='#c2b086', width=2) for i in range(9)]; return im
V1 = A(1); NOSHOW = A(2); PIGC = A(2, 'so'); HB = A(3); NEWM = A(3, "she's"); PUT = A(3, 'so'); VIDS = A(3, 'then'); COST = A(3, 'and'); STUDIO = A(4); BED = A(4, 'it'); ASKS = A(5); WAITS = A(5, 'and'); WAITED = T(5, end=True); GAP = A(6); EMMY = A(7); ONE = A(7, 'one'); PIECE = A(7, 'and'); WIN = A(7, 'it'); PLOTS = A(7, 'it', 1); STEP = A(8); SHIRT = A(8, 'he'); NOBODY = A(8, "nobody's"); GOOD = A(8, 'good'); END = T(8, end=True) + .4
CUTS = [0, V1, NOSHOW, PIGC, HB, NEWM, PUT, VIDS, COST, STUDIO, BED, ASKS, WAITS, GAP, EMMY, ONE, PIECE, WIN, PLOTS, STEP, SHIRT, NOBODY, GOOD, END]
def scene(t):
    h = hud(); hot = AMBER; cam = (1., 180, 320)
    if t < V1: im = tv(t, 'band'); cam = drift(t, 0, V1, (2.1, 180, 150), (1.02, 180, 320)); tag(h, 58, 'IN YOUR LIVING ROOM', None, AMBER) if t > T(0, 'living') - .1 else tag(h, 58, 'A PINK HEADBAND', None, PINK)
    elif t < NOSHOW: im = frost(tv(t, None, .4), .8); cam = drift(t, V1, NOSHOW, (1.02, 180, 320), (1.1, 180, 300)); k = ease(t, V1 + .3, T(1, 'billion')); big(h, 104, f'{17 * k:.0f}', PINK, 'huge'); big(h, 168, 'BILLION', PINK, 'big'); note(h, 200, 'VIEWS')
    elif t < PIGC: im = void(t, '#ffe2a8', .7); cam = drift(t, NOSHOW, PIGC, (1.02, 180, 320), (1.1, 180, 320)); tag(h, 58, 'NOT SHOWN', 'A REAL PERSON', AMBER); note(h, 300, 'NO DRAWING. NO IMPRESSION.')
    elif t < HB: a = T(2, 'pig') - .25; k = ease(t, a, a + .18); im = void(t); k and pig(im, SIT if t < a + .7 else WAVE, 180, 400, 3.2 * (.5 + .5 * k), t); cam = drift(t, PIGC, HB, (1.02, 180, 320), (1.12, 180, 330)); tag(h, 58, 'A PIG', 'INSTEAD:', PINK) if k else None
    elif t < NEWM: im = void(t); item(im, BAND, 180, 400, 3.4, 6 * math.sin(t * 1.4)); cam = drift(t, HB, NEWM, (1.02, 180, 320), (1.12, 180, 320)); tag(h, 58, 'THE HEADBAND', None, PINK); stamp(h, 180, 430, 'NOBODY DESIGNED IT', CORAL, t, T(3, 'designed') - .1, -5, 'l')
    elif t < PUT: im = lit(P('kitchen', 230), (1., 1., 1.), (60, 150, 160, '#bfe0ff', .25), (180, 440, 150, '#ffd9a0', .2)); cam = drift(t, NEWM, PUT, (1.02, 180, 320), (1.25, 180, 400)); tag(h, 58, 'NO TIME FOR HAIR', 'A NEW MOTHER', AMBER) if t > T(3, 'no') - .15 else tag(h, 58, 'A NEW MOTHER', None, AMBER)
    elif t < VIDS:
        im = void(t); a = T(3, 'headband', 1) - .25; k = ease(t, a, a + .3); cam = drift(t, PUT, VIDS, (1.05, 180, 330), (1.2, 180, 340))
        if k < 1: stand(im, NAP, 180, 410, 3.2, 1, 1 + .02 * math.sin(t * 3)); item(im, BAND, 182, mix(60, 300, k * k), 1.4, 0)
        else: pig(im, SHOCK if t < a + .7 else SIT, 180, 410, 3.2, t)
    elif t < COST: im = lit(P('studio', 440), (1., 1., 1.), (176, 210, 150, '#8dff6a', .15)); item(im, BAND, 176, 230 + 5 * math.sin(t * 2), 1.6, 8 * math.sin(t * 1.3)); cam = drift(t, VIDS, COST, (1.3, 176, 250), (1.5, 176, 230)); tag(h, 58, 'IN THE VIDEOS', None, AMBER)
    elif t < STUDIO: im = lit(P('rail', 250), (1., 1., 1.), (180, 80, 200, '#ffb0dc', .2)); cam = drift(t, COST, STUDIO, (1.5, 150, 220), (1.2, 190, 300)); tag(h, 58, 'THE COSTUME', None, AMBER); stamp(h, 180, 400, "CAN'T COME OFF", CORAL, t, T(3, "couldn't") - .1, -5, 'xl')
    elif t < ASKS: im = lit(P('studio', 440), (1., 1., 1.), (176, 210, 150, '#8dff6a', .12)); cam = drift(t, STUDIO, ASKS, (1.02, 180, 320), (1.45, 215, 420)); tag(h, 58, 'THE STUDIO', 'THEIR FLAT', AMBER) if t < T(4, 'one') - .15 else tag(h, 58, 'BEDROOMS: 1', None, AMBER)
    elif t < WAITS: im = tv(t, '?'); cam = drift(t, ASKS, WAITS, (1.02, 180, 320), (1.35, 180, 220)); tag(h, 58, 'A QUESTION', None, AMBER) if t > T(5, 'question') - .2 else None
    elif t < GAP:
        n = int(max(0, t - WAITED + .3) / .55); im = tv(t, n if t > WAITED - .3 else '?'); cam = drift(t, WAITS, GAP, (1.35, 180, 220), (1.5, 180, 200)); hot = MINT
        if t > WAITED + .1: tag(h, 58, 'WAITING', 'ON PURPOSE', MINT)
    elif t < EMMY: im = tv(t); pig(im, JOY, 180, 425, 1.9, t, 20); cam = drift(t, GAP, EMMY, (1.3, 180, 300), (1.05, 180, 330)); tag(h, 58, "YOUR CHILD'S TURN", None, MINT)
    elif t < PIECE:
        im = void(t, '#ffd98a'); one = t > ONE
        for i, x in enumerate((105, 255)): k = ease(t, T(7, 'two') - .2 + .2 * i, T(7, 'two') + .2 * i); k and item(im, CUP if one and i == 0 else CUPG, x, 400 - 14 * (1 - k), 2.3 * (.6 + .4 * k))
        cam = drift(t, EMMY, PIECE, (1.02, 180, 320), (1.1, 180, 320)); tag(h, 58, 'ONE FOR WRITING', None, AMBER) if one else tag(h, 58, 'TWO NOMINATIONS', 'EMMYS', AMBER) if t > T(7, 'two') - .2 else None
    elif t < PLOTS: im = page(t, T(7, 'potty') - .15); cam = (1., 180, 320); stamp(h, 180, 330, "DIDN'T WIN", CORAL, t, T(7, 'win') - .1, -6, 'huge')
    elif t < STEP:
        im = void(t, '#8fd0ff'); d = ImageDraw.Draw(im)
        for i in range(9): k = ease(t, PLOTS + .08 * i, PLOTS + .08 * i + .15); k and d.rectangle((40 + 3 * (i % 2), 400 - 22 * i - 6 * (1 - k), 170 + 3 * (i % 2), 419 - 22 * i - 6 * (1 - k)), fill=('#efe2c0', '#e3d2a8')[i % 2], outline='#05060f')
        d.rectangle((190, 414, 310, 419), fill='#efe2c0', outline='#05060f'); note(h, 436, 'WITH PLOTS', CREAM, 105); note(h, 436, 'POTTY TRAINING', PINK, 250)
    elif t < SHIRT: im = void(t, '#8fd0ff'); pig(im, SIT, 180, 410, 3., t); cam = drift(t, STEP, SHIRT, (1.02, 180, 320), (1.1, 180, 330)); tag(h, 58, 'PAPA TIM', 'HER STEPFATHER', AMBER) if t > T(8, "he's") - .15 else None
    elif t < END:
        im = void(t, '#8fd0ff'); k = ease(t, SHIRT, SHIRT + .25); tee(im, 180, 170 - 30 * (1 - k), 2.5); t > GOOD and pig(im, JOY, 296, 420, 1.4, t, 16); cam = drift(t, SHIRT, END, (1.02, 180, 320), (1.12, 180, 310))
        tag(h, 58, 'HIS OWN SILHOUETTE', 'THE SHIRT', AMBER) if T(8, 'silhouette') - .2 < t < NOBODY else None; stamp(h, 180, 440, 'UNEXPLAINED', CORAL, t, T(8, 'explained') - .1, -5, 'xl') if t < GOOD else stamp(h, 180, 440, 'GOOD', MINT, t, GOOD + .08, -5, 'huge')
    else: im = tv(t, 'band'); pig(im, WAVE, 180, 540, 2.6, t); cam = drift(t, END, S.duration, (1.1, 180, 330), (1.02, 180, 320)); tag(h, 58, '25 THINGS ABOUT HER', 'FULL FILM ON THE CHANNEL:', AMBER)
    caption(h, CAPS, t, 484, hot); return im, cam, h
def frame(t): im, cam, h = scene(t); return finish(shoot(im, *cam), h)
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills': stills(frame, [float(x) for x in sys.argv[3:]] or [round(a + f * (b - a), 2) for a, b in zip(CUTS, CUTS[1:] + [S.duration]) for f in ((.3, .88) if b - a > 1.9 else (.7,))], sys.argv[2], 9, 210)
    elif mode == 'cuts': print(S.duration, [round(c, 2) for c in CUTS])
    else:
        from mix import mixdown; wav = mixdown(); render(frame, S.duration, wav, EP / 'exports' / ('draft.mp4' if mode == 'draft' else 'ms-rachel-short-final.mp4'), mode == 'draft'); S.srt(EP / 'exports/ms-rachel-short.srt')
