"""Episode 19. The tin of paint: a Short cut from episode 18, twenty things about Danny Go.
python3 film.py stills | cuts | draft | final. He is a real person: never drawn and never imitated. Nothing here comes from the quiet chapter of the long film, and nothing explains that he isn't shown: he simply isn't. Art and voice come from episode 18."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.splice import Splice
from epn.wide import *
L18 = EP.parent / '18-danny-go'; RR = [str(EP.parent / e / 'assets/raw') + '/' for e in ('18-danny-go', '16-ms-rachel', '11-famous-kids', '10-complete-history')]; R = RR[0]
S = Splice(EP, [L18 / f'c{k}' for k in (1, 2)], 11, gaps=[.26, .3, .3, .3, .3], lead=.12, tail=2.8, maxgap=.12)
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
V1 = A(1); NAME = A(2); STUD = A(2, "he'd"); CARDS = A(2, 'so'); MIX = A(3); CUST = A(3, 'the'); TALK = A(3, 'daniel'); MAY = A(3, 'it'); BOSS = A(4); MADE = A(4, 'he'); ABOUT = A(4, "it's"); STILL = A(4, "it's", 1); TIME_ = A(5); END = T(5, end=True) + .5
CUTS = [0, V1, NAME, STUD, CARDS, MIX, CUST, TALK, MAY, BOSS, MADE, ABOUT, STILL, TIME_, END]
GIFTS = [('camera', 'A CAMERA'), ('editing', 'AN EDITING COURSE'), ('some', 'SOME TIME')]
def scene(t):
    h = hud(); hot = AMBER; cam = (1., 180, 320)
    if t < V1: im = lit(P('classroom', 200), (1., 1., 1.), (180, 200, 260, '#fff2c8', .15)); cam = drift(t, 0, V1, (1.9, 180, 380), (1.02, 180, 320)); tag(h, 58, 'A WHOLE CLASSROOM', None, AMBER) if T(0, 'whole') - .1 < t < T(0, 'stand') - .1 else None; stamp(h, 180, 300, 'STANDING UP', MINT, t, T(0, 'stand') - .05, -5, 'xl')
    elif t < NAME: im = frost(lit(P('lounge', 370), (.8, .84, 1.), (180, 150, 210, '#bff5ea', .3)), .8); cam = drift(t, V1, NAME, (1.02, 180, 320), (1.1, 180, 300)); k = ease(t, V1 + .3, T(1, 'billion')); big(h, 104, f'{6.6 * k:.1f}', GO, 'huge'); big(h, 168, 'BILLION', GO, 'big'); note(h, 200, 'VIEWS')
    elif t < STUD: im = shop(t); cam = drift(t, NAME, STUD, (1.02, 180, 320), (1.3, 180, 360)); tag(h, 58, 'DANIEL COLEMAN', None, AMBER) if t < T(2, 'worked') - .15 else tag(h, 58, 'THE PAINT COUNTER', 'HIS JOB:', AMBER)
    elif t < CARDS: im = void(t, '#ffd98a'); k = ease(t, STUD + .1, STUD + .3); item(im, DIPLOMA, 180, 420 - 14 * (1 - k), 3. * (.6 + .4 * k), -6); cam = drift(t, STUD, CARDS, (1.02, 180, 320), (1.1, 180, 330)); tag(h, 58, 'MARKETING', "HE'D STUDIED", AMBER)
    elif t < MIX:
        im = shop(t); a = T(2, 'business') - .2
        for i in range(5): k = ease(t, a + .2 * i, a + .2 * i + .2); k and item(im, CARD, 60 + 60 * i, 330 + 26 * (i % 2) - 10 * (1 - k) - 3 * math.sin(t * 3 + i), 1.5, -20 + 10 * i)
        cam = drift(t, CARDS, MIX, (1.02, 180, 320), (1.15, 180, 330)); tag(h, 58, 'HIS OWN CARDS', None, AMBER) if t < T(2, 'handed') - .1 else tag(h, 58, 'HIS OWN CARDS', 'HANDED TO CUSTOMERS', AMBER)
    elif t < CUST: im = shop(t); sh = 3 * math.sin(t * 50) * (T(3, 'mixed') - .1 < t < T(3, 'for')); cam = drift(t, MIX, CUST, (1.5, 180 + sh, 390), (1.9, 182 + sh, 388)); tag(h, 58, '2010', None, AMBER) if t > T(3, '2010') - .15 else None
    elif t < TALK: im = shop(t, 300); cam = drift(t, CUST, TALK, (1.3, 200, 340), (1.05, 180, 320)); tag(h, 58, 'THE CUSTOMER', None, AMBER) if t < T(3, 'director') - .15 else tag(h, 58, 'A DIRECTOR', 'FROM HEAD OFFICE', AMBER)
    elif t < MAY: im = void(t, '#ffd98a'); item(im, CARD, 180, 400, 4.2, -5 + 2 * math.sin(t * 1.5)); cam = drift(t, TALK, MAY, (1.02, 180, 320), (1.1, 180, 330)); stamp(h, 180, 300, 'HIRED', MINT, t, T(3, 'job') - .05, -5, 'huge'); tag(h, 58, 'A JOB IN MARKETING', None, MINT) if t > T(3, 'marketing') - .2 else None
    elif t < BOSS: im = void(t, '#ffd98a'); item(im, CARD, 250, 250, 2.6, 6 * math.sin(t * 1.3)); pig(im, SPECS, 170, 440, 3.2, t); cam = drift(t, MAY, BOSS, (1.02, 180, 320), (1.12, 180, 340)); tag(h, 58, 'IT WORKED', 'A BUSINESS CARD', GO) if t > T(3, 'worked') - .3 else None
    elif t < MADE:
        im = void(t, '#9fd8ff'); k = ease(t, T(4, 'camera') - .3, T(4, 'camera') - .1); k and item(im, CAMERA, 180, 300 - 14 * (1 - k), 2.8, 0); cam = drift(t, BOSS, MADE, (1.02, 180, 320), (1.08, 180, 325)); tag(h, 58, '2017', 'FROM HIS BOSS', AMBER) if t > T(4, '2017') - .15 else None
        [text(h, 180, 340 + 38 * i, s, 'l', CREAM, 'mm', 2) for i, (w, s) in enumerate(GIFTS) if t > T(4, w) - .15]
    elif t < ABOUT: im = wall(t); cam = drift(t, MADE, ABOUT, (1.02, 180, 320), (1.2, 170, 340)); tag(h, 58, 'THE WALL', 'A SERIES CALLED', AMBER) if t > T(4, 'called') - .1 else None
    elif t < STILL: im = wall(t); y = 250 + 110 * math.sin(t * 2.4); item(im, ROLLER, 120, y + 60, 2.6, -20); cam = drift(t, ABOUT, STILL, (1.2, 150, 300), (1.35, 140, 290)); tag(h, 58, 'ONE WALL', None, AMBER) if t < T(4, 'different') - .15 else tag(h, 58, 'ONE WALL', 'A DIFFERENT COLOUR', AMBER)
    elif t < TIME_: im = wall(t); cam = drift(t, STILL, TIME_, (1.35, 140, 290), (1.1, 170, 320)); tag(h, 58, 'STILL ONLINE', "ON THE COMPANY'S CHANNEL", GO)
    elif t < END:
        im = wall(t); pig(im, STAND, 84, 618, 1.7, t); cam = drift(t, TIME_, END, (1.0, 180, 320), (1.06, 180, 326)); note(h, 60, 'AS TIME DESCRIBES IT', MINT)
        [text(h, 180, 150 + 46 * i, s, 'l', CREAM, 'mm', 3) for i, (w, s) in enumerate((('upbeat', 'UPBEAT.'), ('extremely', 'EXTREMELY WARM.'), ('about', 'ABOUT A WALL.'))) if t > T(5, w) - .1]
    else: im = lit(P('lounge', 370), (.8, .84, 1.), (180, 150, 210, '#bff5ea', .5)); pig(im, DANCE, 180, 540, 2.8, t, 10, 7); cam = drift(t, END, S.duration, (1.1, 180, 330), (1.02, 180, 320)); tag(h, 58, '20 THINGS ABOUT HIM', 'FULL FILM ON THE CHANNEL:', AMBER)
    caption(h, CAPS, t, 484, hot); return im, cam, h
def frame(t): im, cam, h = scene(t); return finish(shoot(im, *cam), h)
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills': stills(frame, [float(x) for x in sys.argv[3:]] or [round(a + f * (b - a), 2) for a, b in zip(CUTS, CUTS[1:] + [S.duration]) for f in ((.3, .88) if b - a > 1.9 else (.7,))], sys.argv[2], 9, 210)
    elif mode == 'cuts': print(S.duration, [round(c, 2) for c in CUTS])
    else:
        from mix import mixdown; wav = mixdown(); render(frame, S.duration, wav, EP / 'exports' / ('draft.mp4' if mode == 'draft' else 'danny-go-short-final.mp4'), mode == 'draft'); S.srt(EP / 'exports/danny-go-short.srt')
