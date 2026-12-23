"""A mixing desk for long films, and a band for every century. Taken from episode 10; notes, chords and rhythms are all ours."""
from .score import *
def library(*folders):
    """sfx(name): the first folder that has it wins."""
    c = {}
    def sfx(n):
        if n not in c: c[n] = read(next(d / f'{n}.wav' for d in folders if (d / f'{n}.wav').exists()))
        return c[n]
    return sfx
AM, FM, CM, E7 = (45, (57, 60, 64, 69)), (41, (57, 60, 65, 69)), (48, (55, 60, 64, 67)), (40, (56, 59, 64, 68)); GM, DM, D7 = (43, (55, 59, 62, 67)), (38, (57, 62, 65, 69)), (38, (54, 60, 62, 69)); A7, G7 = (45, (55, 61, 64, 69)), (43, (53, 59, 62, 67))
# step seconds, steps a bar, chords, melody by step, then which steps the bass, chords, kick and shaker play on
STYLE = dict(
    hall=dict(st=.33, n=6, ch=[AM, FM, CM, E7], mel=[81, 0, 76, 0, 72, 0, 77, 0, 76, 0, 72, 0, 79, 0, 76, 0, 72, 74, 76, 0, 71, 0, 68, 0], b=(0,), c=(2, 4), k=(0,), s=(2, 4), lead='vibes', cho='keys', pad=1),
    egypt=dict(st=.3, n=8, ch=[(38, (57, 62, 65, 69)), (38, (58, 62, 67, 70))], mel=[74, 0, 75, 74, 0, 72, 70, 0, 69, 0, 0, 70, 72, 0, 69, 0], b=(0, 3), c=(), k=(0, 6), s=(2, 5), lead='keys', cho='keys', pad=1),
    minuet=dict(st=.235, n=6, ch=[GM, CM, D7, GM], mel=[86, 0, 79, 81, 83, 84, 86, 0, 79, 0, 79, 0, 81, 0, 78, 79, 81, 84, 83, 0, 79, 0, 74, 0], b=(0,), c=(2, 4), k=(), s=(), lead='ping', cho='marimba', pad=0),
    rag=dict(st=.19, n=8, ch=[CM, A7, D7, G7], mel=[76, 0, 79, 84, 0, 79, 76, 0, 73, 0, 76, 81, 0, 76, 73, 0, 74, 0, 78, 81, 0, 78, 74, 0, 71, 74, 77, 0, 74, 71, 67, 0], b=(0, 4), c=(2, 6), k=(), s=(2, 6), lead='marimba', cho='marimba', pad=0),
    swing=dict(st=.165, n=8, ch=[GM, GM, CM, D7], mel=[79, 0, 0, 82, 83, 0, 79, 0, 86, 0, 83, 0, 79, 0, 74, 0, 76, 0, 0, 79, 84, 0, 79, 0, 78, 0, 81, 0, 84, 0, 81, 78], b=(0, 2, 4, 6), c=(2, 6), k=(0, 4), s=(2, 3, 6, 7), lead='vibes', cho='marimba', pad=0),
    lounge=dict(st=.33, n=8, ch=[(41, (57, 60, 64, 67)), (46, (57, 62, 65, 69)), (43, (58, 62, 65, 69)), (36, (58, 62, 64, 69))], mel=[76, 0, 0, 72, 0, 0, 69, 0, 74, 0, 0, 69, 0, 0, 65, 0, 77, 0, 74, 0, 70, 0, 0, 0, 74, 0, 72, 0, 70, 0, 67, 0], b=(0, 3, 4), c=(2, 6), k=(0,), s=(2, 3, 6), lead='vibes', cho='keys', pad=1),
    organ=dict(st=.22, n=8, ch=[(38, (57, 62, 65, 69)), (46, (58, 62, 65, 70)), (43, (58, 62, 67, 70)), (45, (57, 61, 64, 69))], mel=[74, 0, 74, 77, 0, 74, 0, 72, 70, 0, 70, 74, 0, 70, 0, 69, 67, 0, 70, 74, 0, 70, 0, 67, 69, 0, 73, 76, 0, 73, 69, 0], b=(0, 3, 6), c=(), k=(0, 4), s=(2, 6), lead='keys', cho='keys', pad=1),
    tarantella=dict(st=.145, n=6, ch=[AM, AM, E7, E7, E7, E7, AM, AM], mel=[76, 0, 77, 76, 74, 72, 81, 0, 81, 81, 0, 0, 80, 0, 81, 80, 77, 74, 83, 0, 83, 83, 0, 0, 83, 0, 84, 83, 80, 77, 76, 0, 74, 72, 71, 0, 72, 0, 76, 81, 0, 76, 69, 0, 0, 0, 0, 0], b=(0, 3), c=(2, 5), k=(0, 3), s=(1, 2, 4, 5), lead='marimba', cho='marimba', pad=0),
    piggy=dict(st=.2, n=6, ch=[CM, FM, G7, CM, AM, FM, G7, CM], mel=[79, 0, 84, 0, 83, 84, 81, 0, 77, 0, 0, 0, 77, 0, 83, 0, 81, 83, 79, 0, 76, 0, 0, 0, 76, 0, 81, 0, 79, 81, 77, 0, 72, 0, 74, 77, 79, 0, 77, 0, 74, 71, 72, 0, 0, 0, 0, 0], b=(0,), c=(2, 4), k=(0,), s=(2, 4), lead='ping', cho='marimba', pad=0),
    pop=dict(st=.125, n=16, ch=[FM, G7, AM, CM], mel=[84, 0, 0, 84, 0, 0, 81, 0, 79, 0, 0, 81, 0, 0, 0, 0, 83, 0, 0, 83, 0, 0, 79, 0, 77, 0, 0, 79, 0, 0, 0, 0], b=(0, 3, 6, 10), c=(4, 12), k=(0, 4, 8, 12), s=(2, 6, 10, 14), lead='marimba', cho='keys', pad=1),
    slop=dict(st=.21, n=8, ch=[(38, (57, 62, 65, 69)), (38, (57, 62, 65, 69)), (43, (58, 62, 67, 70)), (45, (57, 61, 64, 67))], mel=[62, 0, 0, 65, 0, 62, 69, 0, 68, 0, 65, 0, 62, 0, 0, 0, 67, 0, 0, 70, 0, 67, 74, 0, 73, 0, 69, 0, 64, 0, 0, 0], b=(0, 3, 4, 7), c=(2, 6), k=(0, 4), s=(2, 5, 6), lead='marimba', cho='marimba', pad=0),
    calm=dict(st=.62, n=4, ch=[CM, AM, FM, G7], mel=[76, 0, 0, 79, 0, 0, 72, 0, 77, 0, 0, 72, 74, 0, 0, 0], b=(0,), c=(), k=(), s=(), lead='vibes', cho='keys', pad=1))
class Desk:
    """One chapter's faders, on the whole film's clock."""
    def __init__(s, mod, off, B, P, X, sfx): s.m, s.o, s.B, s.P, s.X, s.sfx = mod, off, B, P, X, sfx
    def hit(s, n, t, g, pan=0, cut=None): x = s.sfx(n); x = shape(x[:int(cut * SR)], .005, .12) if cut else x; s.X.add(s.o + max(0, t), peak(x, g), pan=0)
    def amb(s, n, a, b, db, f=.2): s.X.add(s.o + a, loopto(rmsnorm(s.sfx(n), db), b - a, f))
    def boom(s, t, g=.45): s.X.add(s.o + t, boom() * g)
    def rise(s, t, d=.8, g=.14): s.X.add(s.o + t - d, np.asarray(riser(d)) * g)
    def drone(s, a, b, notes=(38,), g=.07): [s.P.add(s.o + a, tone('pad', n, b - a), g, (j - (len(notes) - 1) / 2) * .4) for j, n in enumerate(notes)]
    def play(s, style, a, b, soft=1., lead=True, drums=True):
        q = STYLE[style]; st, n = q['st'], q['n']; k = 0
        while a + k * st < b - .22:
            t = s.o + a + k * st; root, up = q['ch'][k // n % len(q['ch'])]; i = k % n; left = b - (a + k * st)
            if i == 0 and q['pad']: [s.P.add(t, tone('pad', m, max(1.3, min(n * st + .3, left + .2))), .034 * soft, (1.5 - j) * .35) for j, m in enumerate(up)]
            if i in q['b']: s.B.add(t, tone('bass', root if i == q['b'][0] else root + 7, max(.3, st * 2)), .19 * soft)
            if i in q['c']: [s.B.add(t, tone(q['cho'], m, .3), .042 * soft, p) for m, p in ((up[1] + 12, .3), (up[3], -.3), (up[2] + 12, 0))]
            m = q['mel'][k % len(q['mel'])]
            if lead and m: s.B.add(t, tone(q['lead'], m, .9), (.075 if q['lead'] != 'ping' else .05) * soft, .12)
            if drums and i in q['k']: s.B.add(t, kick(), .13 * soft)
            if drums and i in q['s']: s.B.add(t, shaker(), .055 * soft)
            k += 1
