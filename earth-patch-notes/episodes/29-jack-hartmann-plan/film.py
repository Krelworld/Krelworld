"""Episode 29. The plan: a Short cut from episode 28.
python3 film.py stills | cuts | draft | final. Jack Hartmann is named and quoted from a published interview, and never drawn or imitated. Nor is anybody else. Art and narration come from episode 28."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.splice import Splice
from epn.wide import *
L28 = EP.parent / '28-jack-hartmann'; R = str(L28 / 'assets/raw') + '/'; R16 = str(EP.parent / '16-ms-rachel/assets/raw') + '/'
S = Splice(EP, (L28 / 'c1', L28 / 'c2', L28 / 'c3'), 11, gaps=[.3, .3, .3, .35], lead=.12, tail=2.6, maxgap=.14)
CAPS = S.captions(); T = S.at; A = lambda i, w=None, k=0: T(i, w, k) - .12
STAND, CHEER, POINT, SHOCK = pieces(R + 'host_a_00.png', 4); JUMP, STRUM, SAT, FROWN = pieces(R + 'host_b_00.png', 4); GUITAR, GOLF, PLUNGER, TASH = pieces(R + 'things_00.png', 4); JACKET, RECORD, DISC, CHEQUE = pieces(R + 'things2_00.png', 4)
PINK = '#ff7ac8'; SKY = '#7fd0ff'; GO = '#ffd23f'; INK = '#2a2118'
@lru_cache(None)
def crop(p, x, y=20): return Image.open(p).convert('RGB').crop((x, y, x + 180, y + 320)).resize((360, 640), 0)
def lit(im, amb, *pools): L = Light(amb); [L.pool(*p) for p in pools]; return L.apply(im)
def void(t, col=SKY, k=1.): return lit(Image.new('RGB', (W, H), '#7f8fc0'), (.13 * k, .15 * k, .3 * k), (180, 300, 300, col, .42 + .03 * math.sin(t * 2)))
def pig(im, s, x, foot, z, t, hop=0): b = 1 + .018 * math.sin(t * 2.6); stand(im, s, x, foot - hop * abs(math.sin(t * 6)), z, 2 - b, b, False, 0)
def bedroom(t, a=1.): return lit(crop(R + 'bedroom_00.png', 60).copy(), (a, a, a), (150, 330, 200, '#ffd9a0', .22 + .03 * math.sin(t * 3)))
def school(t, a=1.): return lit(crop(R16 + 'classroom_00.png', 200).copy(), (a, a, a), (180, 200, 220, '#fff2c8', .15))
def notes(im, t, x, y, n=5, col='#fff2b0', rise=120, spread=120):
    d = ImageDraw.Draw(im)
    for k in range(n):
        g = random.Random(k * 13 + 3); q = (t * .35 * (.7 + .6 * g.random()) + g.random()) % 1; xx = x + (g.random() - .5) * spread + 8 * math.sin(q * 6 + k); yy = y - rise * q
        if q < .92: d.ellipse((xx - 3, yy - 2, xx + 2, yy + 2), fill=col, outline='#05060f'); d.line((xx + 2, yy, xx + 2, yy - 10), fill=col); d.line((xx + 2, yy - 10, xx + 6, yy - 8), fill=col)
ROWS = ['WRITE HER A SONG', 'SHE RECORDS IT', 'MEET HER', 'MARRY HER']
def plan(t, n):
    im = Image.new('RGB', (W, H), '#1a1420'); d = ImageDraw.Draw(im); d.rectangle((34, 150, 334, 446), fill='#3a2c22'); d.rectangle((28, 142, 328, 438), fill='#efe3c2', outline=INK, width=2); text(im, 178, 176, 'THE PLAN', 'l', INK, 'mm', 0); d.line((52, 198, 304, 198), fill=INK, width=2)
    for i, s in enumerate(ROWS):
        y = 236 + 54 * i; text(im, 50, y, '%d.' % (i + 1), 'l', '#8a2a1e', 'lm', 0)
        if i < n: text(im, 84, y, s, 'm', INK, 'lm', 0)
        else: d.line((84, y + 8, 304, y + 8), fill='#b8a888')
    return lit(im, (1., .98, .94), (180, 300, 260, '#ffe9b0', .16))
def quote(h, y, rows, t, c=CREAM, k='m', gap=30):
    on = [(a, s) for a, s in rows if t > a]
    if not on: return
    w = max(width(s, k) for _, s in rows) + 28; plate(h, round(180 - w / 2), y - 20, round(180 + w / 2), y + gap * (len(rows) - 1) + 20, '#3a4a7c'); [text(h, 180, y + gap * i, s, k, c, 'mm', 0) for i, (a, s) in enumerate(rows) if t > a]
CHAN = A(0, 'his', 1); PLAN = A(1); CRUSH = A(1, 'he'); WRITE = A(2); DUO = A(2, 'and', 1); ADDS = A(3); LISA = A(4); HER = A(4, 'her'); ASKED = A(4, 'she'); COULD = A(4, 'he', 2); WHICH = A(4, 'which'); END = T(4, end=True) + .5
CUTS = [0, CHAN, PLAN, CRUSH, WRITE, DUO, ADDS, LISA, HER, ASKED, COULD, WHICH, END]
def scene(t):
    h = hud(); hot = AMBER; cam = (1., 180, 320)
    if t < CHAN: im = void(t, GO); cam = drift(t, 0, CHAN, (1.1, 180, 320), (1.02, 180, 320)); big(h, 230, 'JACK', GO, 'huge'); t > T(0, 'hartmann') - .12 and big(h, 296, 'HARTMANN', CREAM, 'big'); tag(h, 58, 'A YOUTUBER', None, AMBER)
    elif t < PLAN:
        im = void(t, SKY); cam = drift(t, CHAN, PLAN, (1.02, 180, 320), (1.1, 180, 320)); tag(h, 58, 'HIS CHANNEL', None, AMBER); a = T(0, 'five') - .25; v = 5.7 * ease(t, a, a + .9)
        if t > a: big(h, 230, '%.1f' % v, GO, 'huge'); big(h, 292, 'MILLION', CREAM, 'big'); note(h, 330, 'SUBSCRIBERS')
    elif t < CRUSH: im = bedroom(t); cam = drift(t, PLAN, CRUSH, (1.3, 150, 380), (1.0, 180, 320)); tag(h, 58, 'A PLAN', 'AS A YOUNG MAN, HE HAD', AMBER)
    elif t < WRITE: im = frost(bedroom(t), .45); cam = drift(t, CRUSH, WRITE, (1.0, 180, 320), (1.1, 180, 330)); tag(h, 58, 'HIS WORDS', None, MINT); quote(h, 230, [(T(1, 'a', 2) - .1, 'A LITTLE BIT'), (T(1, 'of', 0) - .1, 'OF A CRUSH'), (T(1, 'on') - .1, 'ON KAREN CARPENTER')], t, CREAM, 'm', 34); hot = MINT
    elif t < DUO: n = sum(t > T(2, w) - .12 for w in ('write', 'she', 'meet', 'marry')); im = plan(t, n); cam = drift(t, WRITE, DUO, (1.15, 180, 300), (1.0, 180, 320)); tag(h, 58, 'THE PLAN', None, AMBER)
    elif t < ADDS: im = void(t, PINK); stand(im, RECORD, 180, 360, 2.6, rot=t * 200 % 360, shadow=None); twinkle(im, t, 60, 150, 300, 420, 10, 3); cam = drift(t, DUO, ADDS, (1.0, 180, 320), (1.1, 180, 310)); tag(h, 58, 'OF THE WORLD', 'THE SONGWRITING DUO', GO) if t > T(2, 'the', 0) - .1 else None; hot = GO
    elif t < LISA: im = void(t, '#9fb0e8'); pig(im, STAND, 180, 500, 2.6, t); cam = drift(t, ADDS, LISA, (1.0, 180, 320), (1.08, 180, 330)); tag(h, 58, 'HE ADDS', None, MINT); quote(h, 200, [(T(3, 'of') - .1, 'OF COURSE, THAT WAS'), (T(3, 'before') - .1, 'BEFORE I MET MY WIFE.')], t); hot = MINT
    elif t < HER: im = school(t); cam = drift(t, LISA, HER, (1.0, 180, 320), (1.15, 180, 340)); tag(h, 58, 'LISA', 'A KINDERGARTEN TEACHER', AMBER) if t > T(4, 'kindergarten') - .1 else None
    elif t < ASKED: im = frost(school(t), .5); cam = drift(t, HER, ASKED, (1.15, 180, 340), (1.2, 180, 342)); big(h, 220, 'NURSERY', CREAM, 'big'); big(h, 262, 'RHYMES', CREAM, 'big'); stamp(h, 180, 320, 'NOT GOING IN', CORAL, t, T(4, 'trouble') - .05, -4, 'l'); hot = CORAL
    elif t < COULD: im = school(t); notes(im, t, 180, 420, 9, '#fff2b0', 240, 280); cam = drift(t, ASKED, COULD, (1.2, 180, 342), (1.1, 180, 330)); tag(h, 58, 'PUT THEM TO MUSIC?', 'SHE ASKED: COULD HE', AMBER)
    elif t < WHICH: im = school(t); pig(im, STRUM, 180, 470, 2.6, t); notes(im, t, 240, 330, 6); cam = drift(t, COULD, WHICH, (1.15, 180, 380), (1.2, 180, 384)); stamp(h, 180, 150, 'HE COULD', MINT, t, T(4, 'could', 1) - .05, -4, 'xl'); hot = MINT
    elif t < END: im = plan(t, 4); cam = drift(t, WHICH, END, (1.0, 180, 320), (1.1, 180, 312)); stamp(h, 180, 300, 'SUPERSEDED', CORAL, t, T(4, 'better') - .05, -9, 'xl'); tag(h, 58, 'THE POP STAR PLAN', None, AMBER); hot = CORAL
    else: im = void(t, GO); pig(im, CHEER, 180, 470, 3.0, t, 20); cam = drift(t, END, S.duration, (1.1, 180, 330), (1.02, 180, 320)); tag(h, 58, 'THE FULL FILM', 'ON THE CHANNEL:', AMBER); note(h, 112, 'JACK HARTMANN: 20 THINGS')
    caption(h, CAPS, t, 484, hot); return im, cam, h
def frame(t): im, cam, h = scene(t); return finish(shoot(im, *cam), h)
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills': stills(frame, [float(x) for x in sys.argv[3:]] or [round(a + f * (b - a), 2) for a, b in zip(CUTS, CUTS[1:] + [S.duration]) for f in ((.3, .88) if b - a > 1.9 else (.7,))], sys.argv[2], 9, 210)
    elif mode == 'cuts': print(S.duration, [round(c, 2) for c in CUTS])
    else:
        from mix import mixdown; wav = mixdown(); render(frame, S.duration, wav, EP / 'exports' / ('draft.mp4' if mode == 'draft' else 'jack-hartmann-plan-final.mp4'), mode == 'draft'); S.srt(EP / 'exports/jack-hartmann-plan.srt')
