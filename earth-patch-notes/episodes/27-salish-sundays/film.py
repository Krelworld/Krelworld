"""Episode 27. The Sunday rule: a Short cut from episode 26.
python3 film.py stills | cuts | draft | final. Salish Matter is a minor: she is named, as the reports name her, and never drawn, imitated or described. The film is about two rules and a clock. Art and narration come from episode 26."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.splice import Splice
from epn.wide import *
L26 = EP.parent / '26-salish'; R = str(L26 / 'assets/raw') + '/'
S = Splice(EP, (L26 / 'c1', L26 / 'c4'), 11, gaps=[.3, .3, .3], lead=.12, tail=2.6, maxgap=.14)
CAPS = S.captions(); T = S.at; A = lambda i, w=None, k=0: T(i, w, k) - .12
STAND, CHEER, POINT, SHOCK = pieces(R + 'host_a_00.png', 4); LEAP, SNAP, SAT, SHY = pieces(R + 'host_b_00.png', 4)
PINK = '#ff7ac8'; SKY = '#7fd0ff'; GO = '#ffd23f'; INK = '#2a2118'
@lru_cache(None)
def crop(x, y=20): return Image.open(R + 'aisle_00.png').convert('RGB').crop((x, y, x + 180, y + 320)).resize((360, 640), 0)
def lit(im, amb, *pools): L = Light(amb); [L.pool(*p) for p in pools]; return L.apply(im)
def void(t, col=SKY, k=1.): return lit(Image.new('RGB', (W, H), '#7f8fc0'), (.13 * k, .15 * k, .3 * k), (180, 300, 300, col, .42 + .03 * math.sin(t * 2)))
def pig(im, s, x, foot, z, t): b = 1 + .018 * math.sin(t * 2.6); stand(im, s, x, foot, z, 2 - b, b, False, 0)
def aisle(t, a=1.): im = crop(230).copy(); twinkle(im, t, 20, 40, 340, 240, 8, 4); return lit(im, (a, a, 1.04 * a), (180, 470, 170, '#ffd9a0', .22 + .04 * math.sin(t * 3)))
def rules(t, rows):
    im = Image.new('RGB', (W, H), '#1a1420'); d = ImageDraw.Draw(im); d.rectangle((34, 150, 330, 446), fill='#3a2c22'); d.rectangle((28, 142, 324, 438), fill='#efe3c2', outline=INK, width=2); text(im, 176, 176, 'THE RULES', 'l', INK, 'mm', 0); d.line((52, 198, 300, 198), fill=INK, width=2)
    for i, (a, s) in enumerate(rows):
        y = 240 + 74 * i; text(im, 52, y, '%d.' % (i + 1), 'l', '#8a2a1e', 'lm', 0)
        if t > a:
            for j, l in enumerate(s.split('\n')): text(im, 84, y + 22 * j - 11 * s.count('\n'), l, 'm', INK, 'lm', 0)
        else: d.line((84, y + 8, 300, y + 8), fill='#b8a888')
    return lit(im, (1., .98, .94), (180, 300, 260, '#ffe9b0', .16))
def clock(h, s, sub, c=GO): plate(h, 60, 150, 300, 262, c); text(h, 180, 190, s, 'xl', c, 'mm', 2); text(h, 180, 236, sub, 'm', CREAM, 'mm', 0)
CHAN = A(0, 'the'); RUL = A(1); ABOUT = A(1, 'about'); FILM = A(2); TIMEW = A(2, 'time'); BEGAN = A(2, 'it'); WHICH = A(2, 'which'); FIN = A(3); HUG = A(3, 'she'); END = T(3, end=True) + .5
R1 = T(1, 'one') - .1; R2 = T(2, 'limited') - .1
CUTS = [0, CHAN, RUL, ABOUT, FILM, TIMEW, BEGAN, WHICH, FIN, HUG, END]
def scene(t):
    h = hud(); hot = AMBER; cam = (1., 180, 320)
    if t < CHAN: im = void(t, PINK); cam = drift(t, 0, CHAN, (1.1, 180, 320), (1.02, 180, 320)); big(h, 230, 'SALISH', PINK, 'huge'); big(h, 300, 'MATTER', PINK, 'huge'); tag(h, 58, 'A YOUTUBER', None, AMBER)
    elif t < RUL:
        im = void(t, GO); cam = drift(t, CHAN, RUL, (1.02, 180, 320), (1.1, 180, 320)); tag(h, 58, 'THE CHANNEL', 'SHARED WITH HER FATHER', AMBER); a = T(0, 'thirty-nine') - .25; n = int(39 * ease(t, a, a + .8))
        if t > a: big(h, 230, str(n), GO, 'huge'); big(h, 292, 'MILLION', CREAM, 'big'); note(h, 330, 'SUBSCRIBERS')
    elif t < ABOUT: im = rules(t, [(9e9, ''), (9e9, '')]); cam = drift(t, RUL, ABOUT, (1.25, 180, 220), (1.0, 180, 320)); tag(h, 58, 'THERE ARE RULES', None, AMBER)
    elif t < FILM: im = rules(t, [(R1, 'ONE VIDEO\nA WEEK'), (9e9, '')]); cam = drift(t, ABOUT, FILM, (1.0, 180, 320), (1.12, 180, 300)); tag(h, 58, 'ABOUT 4 YEARS AGO', 'HER FATHER CUT BACK', AMBER)
    elif t < TIMEW: im = rules(t, [(0, 'ONE VIDEO\nA WEEK'), (R2, 'FILMING:\nSUNDAYS ONLY')]); cam = drift(t, FILM, TIMEW, (1.12, 180, 300), (1.25, 180, 330)); tag(h, 58, 'HER FATHER, TO TIME', None, MINT)
    elif t < BEGAN: im = aisle(t); cam = drift(t, TIMEW, BEGAN, (1.0, 180, 320), (1.25, 180, 380)); tag(h, 58, 'ONE SHOOT', 'TIME MAGAZINE WATCHED', AMBER) if t < T(2, 'in') - .1 else tag(h, 58, 'A BIG SHOP', 'IN CALIFORNIA', AMBER)
    elif t < WHICH: im = aisle(t, .8); cam = drift(t, BEGAN, WHICH, (1.3, 180, 330), (1.5, 180, 300)); tag(h, 58, 'IT BEGAN AT', None, AMBER); clock(h, '10:27 P.M.', 'SATURDAY NIGHT')
    elif t < FIN: im = aisle(t, .8); cam = drift(t, WHICH, FIN, (1.5, 180, 300), (1.6, 180, 296)); clock(h, '10:27 P.M.', 'SATURDAY NIGHT'); stamp(h, 180, 330, 'NEARLY SUNDAY', GO, t, T(2, 'nearly') - .05, -4, 'xl'); hot = GO
    elif t < HUG: im = aisle(t, .55); cam = drift(t, FIN, HUG, (1.6, 180, 300), (1.2, 180, 320)); tag(h, 58, 'IT FINISHED AT', None, SKY); clock(h, '3 A.M.', 'SUNDAY MORNING', SKY); hot = SKY
    elif t < END: im = aisle(t, .7); motes(im, t, 18, '#ff9ad0', 60, 560, 8, 10); cam = drift(t, HUG, END, (1.35, 180, 400), (1.05, 180, 320)); tag(h, 58, 'THANKED THE CREW', 'HUGGED EVERY MEMBER, AND', PINK); hot = PINK
    else: im = aisle(t, .75); pig(im, SNAP, 180, 560, 2.8, t); cam = drift(t, END, S.duration, (1.1, 180, 330), (1.02, 180, 320)); tag(h, 58, 'SALISH MATTER: 20 THINGS', 'FULL FILM ON THE CHANNEL:', AMBER)
    caption(h, CAPS, t, 484, hot); return im, cam, h
def frame(t): im, cam, h = scene(t); return finish(shoot(im, *cam), h)
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills': stills(frame, [float(x) for x in sys.argv[3:]] or [round(a + f * (b - a), 2) for a, b in zip(CUTS, CUTS[1:] + [S.duration]) for f in ((.3, .88) if b - a > 1.9 else (.7,))], sys.argv[2], 9, 210)
    elif mode == 'cuts': print(S.duration, [round(c, 2) for c in CUTS])
    else:
        from mix import mixdown; wav = mixdown(); render(frame, S.duration, wav, EP / 'exports' / ('draft.mp4' if mode == 'draft' else 'salish-sundays-final.mp4'), mode == 'draft'); S.srt(EP / 'exports/salish-sundays.srt')
