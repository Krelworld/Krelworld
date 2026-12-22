"""Episode 7 sound. The ball is the drum: it lands exactly twice a second, so the whole film runs at 120 beats a minute."""
import sys, math; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.score import *
import film as F
MORE = [EP / 'audio/sfx'] + [EP.parent / e / 'audio/sfx' for e in ('05-drum', '06-santa', '04-brainrot')]
def mixdown(voice=True, out='mix.wav'):
    D = F.S.duration; T = F.T; sfx = lambda n: read(next(d / f'{n}.wav' for d in MORE if (d / f'{n}.wav').exists())); B, P, X = Bus(D), Bus(D), Bus(D)
    hit = lambda n, t, g, pan=0: X.add(max(0, t), peak(sfx(n), g)); amb = lambda n, a, b, db, f=.15: X.add(a, loopto(rmsnorm(sfx(n), db), b - a, f))
    beat = .5; chords = [(45, (57, 60, 64, 67)), (41, (57, 60, 65, 69)), (36, (55, 60, 64, 67)), (43, (55, 59, 62, 67))]; mel = [76, 0, 79, 76, 72, 0, 74, 76, 77, 0, 76, 74, 72, 74, 71, 0]
    def tune(a, b, lead=True, drums=True):
        k = math.ceil(a / beat)
        while k * beat < b - .2:
            t = k * beat; root, up = chords[k // 4 % 4]; q = k % 4
            if q == 0: [P.add(t, tone('pad', n, 2.3), .036, (1.5 - j) * .35) for j, n in enumerate(up)]
            B.add(t, tone('bass', root, .42), .2 if q in (0, 2) else .1); B.add(t + .25, tone('bass', root + 12, .2), .08); B.add(t + .25, tone('marimba', up[k % 4] + 12, .3), .07, .3)
            if lead and mel[k % 16]: B.add(t, tone('vibes', mel[k % 16], .8), .06, -.2)
            if drums: B.add(t, kick(), .17 if q % 2 == 0 else .05); B.add(t + .25, shaker(), .07)
            k += 1
    def ball(a, b, g=.2):
        for k in range(math.ceil(a / .5), math.ceil(b / .5)): hit('bounce', k * .5 - .01, g)
    for h in F.BH: hit('bounce', h, .42)
    ball(T(0), F.TOWN, .2); amb('party', 0, F.FISH, -31); amb('crickets', 0, F.TOWN, -34)
    tune(F.TOWN, F.HOME2); ball(F.TOWN, F.FISH, .12); amb('party', F.FISH, F.HOME2, -26); hit('glub', F.FISH + .15, .26); hit('hooter', T('mayor', end=True) - .5, .26); hit('glub', T('mayor', end=True) - .05, .22)
    amb('party', F.HOME2, F.SEARCH, -36); amb('crickets', F.HOME2, F.COUNT, -32); ball(F.HOME2, F.SEARCH, .24); tune(F.COUNT, F.SEARCH, False)
    hit('keys', F.SEARCH, .2); tune(F.SEARCH, F.DICT, True); hit('creak', T(3, 'page') - .1, .16); hit('boing', T(3, 'sways'), .2); hit('pop', F.DICT, .24)
    hit('typing', F.READ, .1)
    tune(F.GAME, F.SHOT, True); ball(F.GAME, F.SHOT, .24); hit('squeal', F.GAME + .4, .12); hit('swish', F.SHOT + .78, .3); amb('crickets', F.OVER, F.SEQ, -27, .05); hit('glub', F.OVER + .9, .2); hit('trombone', F.SEQ - .75, .1)
    tune(F.SEQ, F.GR); ball(F.SEQ, F.GR, .18); [hit('pop', T(5, w) - .08, .3) for w in ('kevin', 'mayor', 'grandma')]
    for h in F.GH: hit('bounce', h, .4)
    hit('ding', T('gran', end=True) - .7, .12); ball(F.MORE, F.REAL, .2); hit('ding', T(6, 'views') + .05, .24); amb('party', F.SEQ, F.REAL, -35)
    amb('crickets', F.REAL, F.BARS, -34); ball(F.REAL, F.BARS, .24); hit('quack', T(7, 'account') - .1, .16); X.add(F.BARS, np.asarray(riser(max(.6, T(7, 'twelve') - F.BARS))) * .12); hit('airhorn', T(7, 'twelve'), .07); ball(F.BARS, F.ALL, .14)
    tune(F.ALL, F.NOT); amb('party', F.ALL, D, -30)
    for k in range(math.ceil(F.ALL / .125), int(F.NOT / .125)): hit('bounce', k * .125 + .02 * math.sin(k * 7), .1 + .05 * (k % 3))
    # everyone, together, about not joining in
    three = [F.END + .25 + .42 * k for k in range(3)]; gs = []
    for n, hs in (('boy', F.BH), ('gran', F.GH)):
        gs.append(read(EP / 'audio/takes' / f'take_{n}.wav'))
    from scipy.signal import resample
    for n, w in zip(('boy', 'gran'), gs):
        e = np.abs(w).max(1) if w.ndim > 1 else np.abs(w); on = int(np.argmax(e > .08 * e.max())); one = shape(w[max(0, on - 400):on + int(.42 * SR)], .004, .08)
        for r in (.82, .94, 1.06, 1.2):
            v = resample(one, int(len(one) / r)); v = v if v.ndim > 1 else np.stack([v, v], 1)
            for j, t in enumerate(three): X.add(t + .012 * ((r * 100) % 3), peak(v, .13))
    for t in three: hit('bounce', t, .5); B.add(t, kick(), .3)
    hit('glub', three[-1] + .75, .24)
    band = room(B.x, .2) + room(P.x, .4, 2.); e = curve(D, [(0, 0), (F.TOWN - .05, 0), (F.TOWN, .9), (F.HOME2 - .05, .9), (F.HOME2 + .3, .3), (F.COUNT, .8), (F.DICT - .05, .9), (F.DICT + .2, .2), (F.GAME, .9), (F.SHOT + .8, 1), (F.OVER - .02, .2), (F.OVER + .05, 0), (F.SEQ - .05, 0), (F.SEQ, .9), (F.GR, .2), (F.MORE, .1), (F.ALL - .05, .2), (F.ALL, 1), (F.NOT, .15), (F.END, .1), (F.END + .2, 1), (D - .02, 1)]); band = band * e
    if voice:
        v = polish(F.S.track(), EP / 'audio/_v.wav'); v = np.pad(v, ((0, max(0, B.n - len(v))), (0, 0)))[:B.n]; dk = duck(v, -8); y = v + band * .7 * dk + X.x * dk ** .6
    else: y = band + X.x
    y[-int(.15 * SR):] *= np.linspace(1, 0, int(.15 * SR))[:, None]; p = EP / 'audio' / out; m = master(y, p); print(out, 'LUFS', m['input_i'], 'TP', m['input_tp'], 'LRA', m['input_lra']); return p
if __name__ == '__main__': mixdown()
