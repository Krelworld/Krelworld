"""Episode 24. The brain break: a Short cut from episode 18, twenty things about Danny Go.
python3 film.py stills | cuts | draft | final. He is a real person: never drawn and never imitated. Nothing here comes from the quiet chapter of the long film, and nothing explains that he isn't shown: he simply isn't. Art and voice come from episode 18."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.splice import Splice
from epn.wide import *
L18 = EP.parent / '18-danny-go'; RR = [str(EP.parent / e / 'assets/raw') + '/' for e in ('18-danny-go', '16-ms-rachel', '11-famous-kids', '10-complete-history')]; R = RR[0]
S = Splice(EP, [L18 / f'c{k}' for k in (1, 5)], 11, gaps=[.26, .3, .3, .3], lead=.12, tail=2.8, maxgap=.12)
CAPS = S.captions(); T = S.at; A = lambda i, w=None, k=0: T(i, w, k) - .12
STAND, DANCE, POINT, SHOCK = pieces(R + 'host_a_00.png', 4); STAR, PUFF, SAT, SPECS = pieces(R + 'host_b_00.png', 4); CARD, CAMERA, ROLLER, STICKS = pieces(R + 'things_00.png', 4); DIPLOMA = pieces(RR[1] + 'things_00.png', 4)[2]
GO = '#35d6b8'
@lru_cache(None)
def crop(n, x, y=20):
    """A portrait window on a landscape painting, at exactly twice the size."""
    f = next(r + n + '_00.png' for r in RR if Path(r + n + '_00.png').exists()); return Image.open(f).convert('RGB').crop((x, y, x + 180, y + 320)).resize((360, 640), 0)
def P(n, x, y=20): return crop(n, x, y).copy()
def lit(im, amb, *pools): L = Light(amb); [L.pool(*p) for p in pools]; return L.apply(im)
def void(t, col=GO, k=1.): return lit(Image.new('RGB', (W, H), '#7f8fc0'), (.13 * k, .15 * k, .3 * k), (180, 300, 300, col, .42 + .03 * math.sin(t * 2)))
def item(im, s, x, y, z=1., rot=0): stand(im, s, x, y, z, rot=rot, shadow=None)
def pig(im, s, x, foot, z, t, hop=0., rock=0.): b = 1 + .018 * math.sin(t * 2.6); stand(im, s, x, foot - hop * abs(math.sin(t * 6)), z, 2 - b, b, False, rock * math.sin(t * 6))
def shop(t, x=340): return lit(P('store', x), (1., 1., 1.), (180, 160, 200, '#ffd9a0', .2 + .02 * math.sin(t * 9)))
def wall(t): return lit(P('accent', 120), (1., 1., 1.), (250, 520, 150, '#ffd27a', .2))
DAYS = 'MTWTFSS'
def tvset(t, col='#f2e6c8'): im = lit(P('lounge', 370), (.8, .84, 1.), (180, 150, 210, '#ffe2a8', .45)); d = ImageDraw.Draw(im); d.rectangle((54, 60, 306, 222), fill=col, outline='#05060f', width=2); return im, d
def ginger(d, x, y, t, z=2.4):
    """A gingerbread man on the television. Ours, and dancing badly."""
    q = math.sin(t * 7); c = '#b8742a'; L = lambda *p: d.line([(x + a * z, y + b * z) for a, b in zip(p[::2], p[1::2])], fill=c, width=int(6 * z)); d.ellipse((x - 9 * z, y - 30 * z, x + 9 * z, y - 12 * z), fill=c, outline='#05060f'); d.rectangle((x - 8 * z, y - 13 * z, x + 8 * z, y + 12 * z), fill=c, outline='#05060f'); L(-8, -8, -20, -8 - 9 * q); L(8, -8, 20, -8 + 9 * q); L(-5, 12, -8 - 3 * q, 28); L(5, 12, 8 - 3 * q, 28); [d.rectangle((x + a * z - 2, y - 22 * z - 2, x + a * z + 2, y - 22 * z + 2), fill='#ffffff') for a in (-3, 3)]; [d.rectangle((x - 3, y + (-6 + 7 * i) * z, x + 3, y + (-4 + 7 * i) * z + 4), fill='#ffffff') for i in range(2)]
def sheet(x0, y0, x1, y1): im = Image.new('RGB', (W, H), '#2a2018'); d = ImageDraw.Draw(im); d.rectangle((x0 + 4, y0 + 4, x1 + 4, y1 + 4), fill='#17110c'); d.rectangle((x0, y0, x1, y1), fill='#efe3c2', outline='#05060f', width=2); return im
def graph(t, a, b):
    """Views against time, as a shape. Our drawing, not their data."""
    im = sheet(30, 110, 330, 440); d = ImageDraw.Draw(im); d.line((66, 140, 66, 400, 310, 400), fill='#3a2a1c', width=2); k = ease(t, a, b); pts = [(66 + 244 * q / 60, 388 - 6 * math.sin(q * .9) - (0 if q < 22 else 200 * min(1, (q - 22) / 5) + 12 * math.sin(q * .5))) for q in range(0, int(60 * k) + 1)]
    len(pts) > 1 and d.line(pts, fill='#1f8f96', width=5); text(im, 188, 420, 'TIME', 's', '#3a2a1c', 'mm', 0); text(im, 100, 150, 'VIEWS', 's', '#3a2a1c', 'mm', 0); return im
def week(t, flip=0.):
    """A week of viewing. Our drawing, not their data."""
    im = sheet(30, 110, 330, 440); d = ImageDraw.Draw(im)
    for i in range(7): we = i > 4; hgt = mix(210 if we else 80, 70 if we else 220, flip) + 4 * math.sin(t * 3 + i); x = 50 + 38 * i; d.rectangle((x, 390 - hgt, x + 28, 390), fill=('#1f8f96' if flip > .5 else '#c9a04a') if (we != (flip > .5)) else '#b9a678', outline='#05060f'); text(im, x + 14, 412, DAYS[i], 'm', '#3a2a1c', 'mm', 0)
    return im
def school(t, k=0.): return lit(P('classroom', 200), (.85 + .15 * k,) * 3, (180, 260, 260, '#ffb04a', .12 + .4 * k))
TEACHQ = A(0, 'teachers'); G21 = A(1); STOMP = A(1, 'and'); LEGS = A(1, 'it'); WIG = A(2); NUM = A(2, 'the', 1); ODD = A(3); MOST = A(3, 'most'); THIS = A(3, 'this'); TEACH = A(4); CALL = A(4, 'they', 1); SOME = A(4, 'someone'); FLAME = A(4, 'that'); END = T(4, end=True) + .5
CUTS = [0, TEACHQ, G21, STOMP, LEGS, WIG, NUM, ODD, MOST, THIS, TEACH, CALL, SOME, FLAME, END]
def scene(t):
    h = hud(); hot = AMBER; cam = (1., 180, 320)
    if t < TEACHQ: im = school(t); cam = drift(t, 0, TEACHQ, (1.9, 180, 380), (1.02, 180, 320)); tag(h, 58, 'A WHOLE CLASSROOM', None, AMBER) if T(0, 'whole') - .1 < t < T(0, 'stand') - .1 else None; stamp(h, 180, 300, 'STANDING UP', MINT, t, T(0, 'stand') - .05, -5, 'xl')
    elif t < G21: im = school(t); pig(im, SPECS, 180, 520, 2.8, t); cam = drift(t, TEACHQ, G21, (1.02, 180, 320), (1.12, 180, 340)); tag(h, 58, 'HOW?', 'TEACHERS WOULD LIKE TO KNOW:', AMBER)
    elif t < STOMP: im, d = tvset(t); ginger(d, 180, 150, t); cam = drift(t, G21, STOMP, (1.02, 180, 320), (1.7, 180, 170)); tag(h, 58, '2021', None, AMBER) if t < T(1, 'gingerbread') - .15 else tag(h, 58, 'A GINGERBREAD DANCE', '2021', AMBER)
    elif t < LEGS:
        im, d = tvset(t); q = int(t * 4) % 2; [d.rectangle((120 + 70 * i, 150 - 22 * ((i + q) % 2), 170 + 70 * i, 196 - 22 * ((i + q) % 2)), fill='#7a4a2a', outline='#05060f') for i in range(2)]
        cam = (1.7, 180, 170); tag(h, 58, 'STOMPING. CLAPPING.', '2021', AMBER)
    elif t < WIG: im = lit(P('lounge', 370), (.8, .84, 1.), (180, 150, 210, '#bff5ea', .5)); pig(im, DANCE, 180, 520, 2.8, t, 10, 7); cam = drift(t, LEGS, WIG, (1.05, 180, 330), (1.2, 180, 360)); tag(h, 58, 'WHAT TO DO', 'PEOPLE LIKE BEING TOLD', GO) if t < T(1, 'with') - .1 else tag(h, 58, 'WITH THEIR LEGS', 'WHAT TO DO', GO)
    elif t < NUM: im = void(t); pig(im, DANCE, 180, 480, 3.6, t, 12, 8); cam = drift(t, WIG, NUM, (1.02, 180, 320), (1.1, 180, 330)); tag(h, 58, '2022', None, AMBER) if t < T(2, 'wiggle') - .2 else tag(h, 58, 'THE WIGGLE DANCE', '2022', AMBER)
    elif t < ODD: im = graph(t, NUM + .2, T(2, 'down')); cam = drift(t, NUM, ODD, (1.0, 180, 320), (1.06, 185, 310)); note(h, 98, 'OUR DRAWING, NOT THEIR DATA'); tag(h, 58, 'THE NUMBERS', None, AMBER); stamp(h, 150, 220, 'OVERNIGHT', GO, t, T(2, 'overnight') - .1, -5, 'xl')
    elif t < MOST: im = void(t, '#ffd98a'); big(h, 260, '?', AMBER, 'huge'); cam = drift(t, ODD, MOST, (1.02, 180, 320), (1.1, 180, 320)); tag(h, 58, 'SOMETHING ODD', 'IN THE FIGURES:', AMBER)
    elif t < THIS: im = week(t); cam = drift(t, MOST, THIS, (1.0, 180, 320), (1.05, 180, 316)); tag(h, 58, "MOST KIDS' CHANNELS", 'BUSIEST: THE WEEKEND', AMBER); note(h, 98, 'OUR DRAWING, NOT THEIR DATA')
    elif t < TEACH: im = week(t, ease(t, THIS + .3, THIS + 1.)); cam = drift(t, THIS, TEACH, (1.05, 180, 316), (1.1, 180, 312)); tag(h, 58, 'THIS ONE', 'BUSIEST: WEEKDAYS', GO); note(h, 98, 'OUR DRAWING, NOT THEIR DATA'); stamp(h, 180, 170, 'DURING SCHOOL', GO, t, T(3, 'during') - .05, -4, 'xl')
    elif t < CALL: im = school(t); t > T(4, 'moving') - .3 and pig(im, STAR, 180, 520, 2.8, t, 8); cam = drift(t, TEACH, CALL, (1.02, 180, 320), (1.15, 180, 350)); tag(h, 58, 'TEACHERS', 'IT WAS', GO) if t < T(4, 'between') - .1 else tag(h, 58, 'BETWEEN LESSONS', 'TEACHERS', GO)
    elif t < SOME: im = school(t); pig(im, STAR, 180, 520, 2.8, t, 8); cam = drift(t, CALL, SOME, (1.15, 180, 350), (1.25, 180, 360)); stamp(h, 180, 250, 'BRAIN BREAK', GO, t, T(4, 'brain') - .05, -5, 'xl')
    elif t < END:
        k = ease(t, FLAME, END); im = school(t, k); cam = drift(t, SOME, END, (1.02, 180, 320), (1.3, 180, 350)); note(h, 60, 'A PRESCHOOL IN CHICAGO, TO TIME', MINT)
        [text(h, 180, 240 + 40 * i, s, 'l', CREAM, 'mm', 3) for i, (w, s) in enumerate((('like', 'LIKE WATCHING'), ('flame', 'A FLAME IGNITE'))) if t > T(4, w, 0) - .1]
    else: im = lit(P('lounge', 370), (.8, .84, 1.), (180, 150, 210, '#bff5ea', .5)); pig(im, DANCE, 180, 540, 2.8, t, 10, 7); cam = drift(t, END, S.duration, (1.1, 180, 330), (1.02, 180, 320)); tag(h, 58, '20 THINGS ABOUT HIM', 'FULL FILM ON THE CHANNEL:', AMBER)
    caption(h, CAPS, t, 484, hot); return im, cam, h
def frame(t): im, cam, h = scene(t); return finish(shoot(im, *cam), h)
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills': stills(frame, [float(x) for x in sys.argv[3:]] or [round(a + f * (b - a), 2) for a, b in zip(CUTS, CUTS[1:] + [S.duration]) for f in ((.3, .88) if b - a > 1.9 else (.7,))], sys.argv[2], 9, 210)
    elif mode == 'cuts': print(S.duration, [round(c, 2) for c in CUTS])
    else:
        from mix import mixdown; wav = mixdown(); render(frame, S.duration, wav, EP / 'exports' / ('draft.mp4' if mode == 'draft' else 'danny-go-teachers-final.mp4'), mode == 'draft'); S.srt(EP / 'exports/danny-go-teachers.srt')
