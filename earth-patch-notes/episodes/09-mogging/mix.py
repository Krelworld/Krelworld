"""Episode 9 sound. Pompous brass for the winners, one small wheeze for the loaf, and a cat."""
import sys, math; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.score import *
import film as F
MORE = [EP / 'audio/sfx'] + [EP.parent / e / 'audio/sfx' for e in ('08-jupiter', '07-huss', '05-drum', '06-santa', '04-brainrot')]
def mixdown(voice=True, out='mix.wav'):
    D = F.S.duration; T = F.T; sfx = lambda n: read(next(d / f'{n}.wav' for d in MORE if (d / f'{n}.wav').exists())); B, P, X = Bus(D), Bus(D), Bus(D)
    hit = lambda n, t, g, pan=0: X.add(max(0, t), peak(sfx(n), g)); amb = lambda n, a, b, db, f=.15: X.add(a, loopto(rmsnorm(sfx(n), db), b - a, f))
    beat = 60 / 108; chords = [(43, (55, 59, 62, 67)), (48, (55, 60, 64, 67)), (45, (57, 60, 64, 69)), (38, (57, 62, 66, 69))]; mel = [79, 0, 74, 76, 79, 76, 0, 72, 76, 0, 72, 69, 74, 78, 0, 74]
    def tune(a, b, drums=True, lead=True, soft=1.):
        t = a; k = 0
        while t < b - .3:
            root, up = chords[k // 4 % 4]; q = k % 4
            if q == 0: [P.add(t, tone('pad', n, 4 * beat + .3), .036 * soft, (1.5 - j) * .35) for j, n in enumerate(up)]
            if q in (0, 2): B.add(t, tone('bass', root, beat * .8), .2 * soft)
            else: B.add(t, tone('marimba', up[1] + 12, .25), .07 * soft, .3); B.add(t, tone('marimba', up[3] + 12, .25), .06 * soft, -.3)
            if lead and mel[k % 16]: B.add(t, tone('vibes', mel[k % 16], .9), .06 * soft)
            if drums: B.add(t + beat / 2, shaker(), .06); B.add(t, kick(), .14 if q in (0, 2) else .0)
            t += beat; k += 1
    amb('gym', 0, F.WH, -34); tune(F.MOG - .05, F.DARK); land = F.THUD + .16
    X.add(land, boom() * .55); hit('plates', land - .02, .5); hit('squeal', .5, .05)
    hit('fanfare', F.MOG, .16); hit('ding', F.OUT + .2, .1); hit('squeal', F.NEXT + .4, .14); hit('ding', T(1, 'next'), .12)
    P.add(F.DARK, tone('pad', 31, F.AMOG - F.DARK), .1); hit('scratch', F.DARK - .08, .16); [hit('stamp', t - .05, .26) for t in (T(2, 'alpha'), T(2, 'male'), T(2, 'male') + .25, T(2, 'group'))]
    amb('water', F.WH, F.BREAD, -32); tune(F.WH, F.CHART); X.add(F.CHART, np.asarray(riser(.9)) * .16); hit('pop', F.CHART + .85, .24); [hit('pop', F.CHART + .95 + .12 * k, .2) for k in range(2)]
    X.add(F.CAPN - .03, boom() * .5); hit('airhorn', F.CAPN + .5, .1); tune(F.LONG, F.LIE, False)
    fall = F.LIE + .92; hit('creak', F.LIE + .1, .26); X.add(fall, boom() * .4); hit('plates', fall - .02, .34); hit('splash', fall, .3) if any((d / 'splash.wav').exists() for d in MORE) else None
    tune(F.BREAD, F.YOURS); amb('fire', F.BREAD, F.OLD, -36); hit('ding', T(5, 'sourdough') - .05, .14); hit('sag', T(5, 'proving'), .26); hit('trombone', T('loaf', end=True) - .05, .13)
    amb('boots', F.OLD, F.CAT, -26); tune(F.OLD, F.CAT, False, True, .7)
    amb('purr', F.CAT + .3, D, -25, .4); tune(F.CAT, F.SOFA, False, False, .7); hit('stamp', F.END + .35, .34); [P.add(F.SOFA, tone('pad', n, D - F.SOFA), .045, (j - 1) * .4) for j, n in enumerate((55, 59, 62))]; B.add(F.END + .4, tone('vibes', 79, 1.8), .07)
    band = room(B.x, .2) + room(P.x, .4, 2.); e = curve(D, [(0, 0), (F.MOG - .08, 0), (F.MOG, .8), (F.DARK - .05, .9), (F.DARK, .35), (F.WH - .05, .5), (F.WH, .9), (F.CHART, .7), (F.SHOUT, .1), (F.LONG, .7), (F.LIE, .1), (F.BREAD - .05, .1), (F.BREAD, .9), (F.YOURS, .6), (F.LOAF - .3, 0), (F.OLD - .05, 0), (F.OLD, .8), (F.CAT, .8), (F.SOFA, .7), (D - .8, .9), (D - .02, 0)]); band = band * e
    if voice:
        v = polish(F.S.track(), EP / 'audio/_v.wav'); v = np.pad(v, ((0, max(0, B.n - len(v))), (0, 0)))[:B.n]
        for n, w in (('dict', .3), ('caption', .55)): a, b = int((T(n) - .02) * SR), min(B.n, int((T(n, end=True) + .4) * SR)); v[a:b] = room(v[a:b], w, 1.8)
        a, b = int((T('loaf') - .05) * SR), int((T('loaf', end=True) + .1) * SR); v[a:b] *= .9
        dk = duck(v, -8); y = v + band * .7 * dk + X.x * dk ** .6
    else: y = band + X.x
    y[-int(.15 * SR):] *= np.linspace(1, 0, int(.15 * SR))[:, None]; p = EP / 'audio' / out; m = master(y, p); print(out, 'LUFS', m['input_i'], 'TP', m['input_tp'], 'LRA', m['input_lra']); return p
if __name__ == '__main__': mixdown()
