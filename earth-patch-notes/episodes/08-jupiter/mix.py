"""Episode 8 sound. Loud fake disaster, then the quiet real thing."""
import sys, math; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.score import *
import film as F
MORE = [EP / 'audio/sfx'] + [EP.parent / e / 'audio/sfx' for e in ('07-huss', '05-drum', '06-santa', '04-brainrot')]
def mixdown(voice=True, out='mix.wav'):
    D = F.S.duration; T = F.T; sfx = lambda n: read(next(d / f'{n}.wav' for d in MORE if (d / f'{n}.wav').exists())); B, P, X = Bus(D), Bus(D), Bus(D)
    hit = lambda n, t, g, pan=0: X.add(max(0, t), peak(sfx(n), g)); amb = lambda n, a, b, db, f=.15: X.add(a, loopto(rmsnorm(sfx(n), db), b - a, f))
    beat = 60 / 92; chords = [(45, (57, 60, 64, 71)), (41, (57, 60, 64, 69)), (48, (55, 60, 64, 67)), (43, (55, 59, 62, 69))]; mel = [76, 0, 72, 71, 0, 72, 76, 0, 79, 0, 76, 72, 74, 0, 71, 0]
    def tune(a, b, drums=True, lead=True):
        t = a; k = 0
        while t < b - .3:
            root, up = chords[k // 4 % 4]; q = k % 4
            if q == 0: [P.add(t, tone('pad', n, 4 * beat + .4), .042, (1.5 - j) * .4) for j, n in enumerate(up)]
            if q in (0, 2): B.add(t, tone('bass', root, beat * .9), .17)
            B.add(t + beat / 2, tone('marimba', up[k % 4] + 12, .35), .055, .3)
            if lead and mel[k % 16]: B.add(t, tone('vibes', mel[k % 16], 1.1), .06, -.2)
            if drums: B.add(t + beat / 2, shaker(), .06); B.add(t, kick(), .13 if q == 0 else 0)
            t += beat; k += 1
    # the disaster
    amb('alarm', 0, F.NOPE, -25, .02); [hit('keyring', t, .22) for t in (.9, 1.9, T('captain', 'keys'), F.CEND - .6)]; hit('static', 0, .16); P.add(0, tone('pad', 33, F.NOPE), .12); P.add(0, tone('pad', 39, F.NOPE), .08)
    hit('scratch', F.NOPE - .06, .34); hit('stamp', T(0, 'did') - .03, .4)
    tune(F.NAME, F.MADE, False); hit('static', F.BOX, .2); hit('pop', F.FAME, .2); amb('hum', F.NAME, F.MADE, -34); [hit('onekey', F.KEYED + d, .2) for d in (.1, .55, 1.)]; X.add(T(1, 'keys') - .05, boom() * .42); hit('gasp', T(1, 'keys') + .5, .14)
    tune(F.MADE, F.CAL); hit('keys', F.MADE + .1, .16); hit('boing', T(2, 'stolen'), .18); hit('phone', F.CAL - .75, .16); hit('hooter', T('caller', end=True) - .2, .12) if False else hit('trombone', T('caller', end=True) - .15, .12)
    # the real one
    tune(F.ODD, F.LIFT - .1, False); hit('pop', T(3, 'august') - .06, .2); X.add(F.LIFT - .5, shape(rmsnorm(sfx('launch'), -19), .3, 1.6)); X.add(F.LIFT, boom() * .35)
    tune(F.WHO, F.TINY, False); [hit('plink', x - .08, .36) for x in (T(4, 'galileo'), T(4, 'jupiter'), T(4, 'and'))]; hit('ding', T(4, 'magnifying'), .14)
    amb('hum', F.WHO, D, -33); hit('sag', F.TINY, .1) if False else None; hit('pop', F.TINY, .2); hit('stamp', F.LEGO + .02, .38); [hit('plink', F.LEGO + .1 + .09 * k, .24) for k in range(3)]
    tune(F.FLY, F.LAND, False); hit('ding', F.FLY + .1, .12); hit('stamp', T(6, 'nowhere') - .05, .34); tune(F.LAND + .3, F.NONE, False, False); hit('pop', F.NONE + .1, .2)
    [P.add(F.NONE, tone('pad', n, D - F.NONE), .05, (j - 1) * .4) for j, n in enumerate((57, 60, 64))]; hit('onekey', F.END + .5, .26); hit('onekey', F.END + 1.7, .3)
    band = room(B.x, .3, 2.) + room(P.x, .5, 2.6); e = curve(D, [(0, 1), (F.NOPE - .05, 1), (F.NOPE, 0), (F.NAME, .1), (F.NAME + .1, .9), (F.CAL - .7, .9), (F.CAL - .6, 0), (F.ODD - .05, 0), (F.ODD, .9), (F.LIFT, .9), (F.LIFT + .5, .3), (F.WHO, .9), (F.TINY, .8), (F.LEGO - .05, .4), (F.LEGO + .8, .4), (F.FLY, 1), (D - .8, 1), (D - .02, 0)]); band = band * e
    if voice:
        v = polish(F.S.track(), EP / 'audio/_v.wav'); v = np.pad(v, ((0, max(0, B.n - len(v))), (0, 0)))[:B.n]
        for n in ('captain', 'caller'):                                              # over the radio, and down the telephone
            a, b = int((T(n) - .05) * SR), int((T(n, end=True) + .1) * SR); w = filt(filt(v[a:b], 'highpass', 420), 'lowpass', 3000); v[a:b] = np.tanh(w * 2.4) * .55 if n == 'captain' else w * 1.35
        dk = duck(v, -8); y = v + band * .7 * dk + X.x * dk ** .6
    else: y = band + X.x
    y[-int(.15 * SR):] *= np.linspace(1, 0, int(.15 * SR))[:, None]; p = EP / 'audio' / out; m = master(y, p); print(out, 'LUFS', m['input_i'], 'TP', m['input_tp'], 'LRA', m['input_lra']); return p
if __name__ == '__main__': mixdown()
