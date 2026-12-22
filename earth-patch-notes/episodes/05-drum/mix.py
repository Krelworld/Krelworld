"""Episode 5 sound. A wooden drum runs through all of it: threat, breakfast, alarm, and finally an alarm clock."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.score import *
import film as F
MORE = [EP / 'audio/sfx', EP.parent / '06-santa/audio/sfx', EP.parent / '04-brainrot/audio/sfx']
def mixdown(voice=True, out='mix.wav'):
    D = F.S.duration; T = F.T; sfx = lambda n: read(next(d / f'{n}.wav' for d in MORE if (d / f'{n}.wav').exists())); B, P, X = Bus(D), Bus(D), Bus(D)
    hit = lambda n, t, g, pan=0: X.add(max(0, t), peak(sfx(n), g)); amb = lambda n, a, b, db, f=.15: X.add(a, loopto(rmsnorm(sfx(n), db), b - a, f))
    beat = 60 / 104; chords = [(43, (55, 59, 62, 66)), (40, (55, 59, 62, 64)), (36, (55, 60, 64, 67)), (38, (57, 60, 62, 66))]; mel = [74, 78, 81, 78, 76, 74, 71, 74, 72, 76, 79, 76, 74, 72, 69, 66]
    def tune(a, b, pulse=True):
        t = a; k = 0
        while t < b - .25:
            root, up = chords[k // 4 % 4]; q = k % 4
            if q == 0: [P.add(t, tone('pad', n, 4 * beat + .3), .038, (1.5 - j) * .35) for j, n in enumerate(up)]
            if q in (0, 2): B.add(t, tone('bass', root, beat * .9), .2 if q == 0 else .12)
            B.add(t, tone('marimba', up[(k * 3) % 4] + 12, .4), .075, .3); B.add(t + beat / 2, tone('marimba', up[(k * 3 + 2) % 4] + 12, .3), .05, -.3); B.add(t, tone('vibes', mel[k % 16], 1.), .055)
            if pulse: B.add(t + beat / 2, shaker(), .06); B.add(t, kick(), .15 if q % 2 == 0 else 0)
            t += beat; k += 1
    tune(F.FOOD + .5, F.SLEEP, False); tune(F.STREET, F.TUNG); tune(F.POST, F.FIRE - .1, False); tune(F.ASK, F.LAW); tune(F.LAMP + .02, D, False)
    # the threat
    X.add(0, loopto(rmsnorm(sfx('night'), -33), F.FOOD, .1)); hit('creak', .2, .2); c = T('ghost', 'called')
    for k, t in enumerate((c - .1, c + .35, T('ghost', 'three') - .05)): hit('tung', t, .34 + .05 * k)
    P.add(0, tone('pad', 31, F.FOOD), .12); P.add(0, tone('pad', 37, F.FOOD), .07); X.add(T('ghost', 'it') - .3, riser(1.) * .16 if not isinstance(riser(1.), tuple) else np.zeros(10)); X.add(T('ghost', 'your'), boom() * .5); hit('gasp', T('ghost', end=True) - .15, .2)
    hit('scratch', F.FOOD - .1, .36); amb('night', F.FOOD, F.POST, -36); hit('lamp', F.FOOD + .02, .2); hit('pop', F.SUN + .05, .2); hit('trombone', F.SLEEP + .2, .12)
    a = T(2, 'pans') - .4; X.add(a, shape(loopto(rmsnorm(sfx('parade'), -25), F.TUNG - a, .1), .3, .1)); [hit('pop', T(2, w) - .05, .2) for w in ('pans', 'water', 'log')]; [hit('lamp', T(2, 'waking') + d, .16) for _, d in F.WIN]
    for k, t in enumerate((T(3, 'tung') + .04, T(3, 'tung') + .62, T(3, 'tung') + .95)): hit('tung', t, .55)
    amb('night', F.POST, F.ASK, -33); hit('pop', T(4, 'meetings') - .05, .2); hit('pop', T(4, 'prayer') - .05, .2)
    a = T(4, 'fast') - .1; X.add(a, shape(loopto(rmsnorm(sfx('rapid'), -23), F.ASK - a, .05), .4, .06)); amb('fire', F.FIRE, F.ASK, -27, .06); hit('airhorn', F.FIRE + .75, .1)
    hit('scratch', F.ASK - .08, .24); hit('keys', T(5, 'asked') - .1, .22); hit('ding', T(5, 'character') - .2, .22); hit('ding', F.LEGS + .1, .14); hit('boing', T(5, 'two') - .06, .34)
    hit('gavel', F.LAW - .02, .26); amb('court', F.LAW, F.BACK, -36); hit('stamp', T(6, 'pointed') - .1, .42)
    amb('night', F.BACK, D, -33); P.add(F.BACK, tone('pad', 31, F.POLITE - F.BACK), .11); hit('creak', F.BACK, .16); hit('quack', F.POLITE - .12, .12); [B.add(F.POLITE + j * .28, tone('vibes', n, 1.4), .05, .1 * j) for j, n in enumerate((67, 71, 74, 79))]
    for k in range(3): hit('tung', F.END + .35 + .33 * k, .4 + .08 * k)
    hit('lamp', F.LAMP, .42)
    band = room(B.x, .22) + room(P.x, .45, 2.2); e = curve(D, [(0, 1), (F.FOOD - .1, 1), (F.FOOD, 0), (F.FOOD + .45, 0), (F.FOOD + .5, .9), (F.TUNG - .05, .9), (F.TUNG, 0), (F.POST - .05, 0), (F.POST, .8), (F.FIRE, .2), (F.ASK, .2), (F.ASK + .1, .9), (F.LAW, .9), (F.LAW + .1, .2), (F.BACK, 1), (D - .5, 1), (D - .02, 0)]); band = band * e
    if voice:
        v = polish(F.S.track(), EP / 'audio/_v.wav'); v = np.pad(v, ((0, max(0, B.n - len(v))), (0, 0)))[:B.n]; b = int((T('ghost', end=True) + .1) * SR); v[:b] = room(v[:b], .3, 1.8)[:b]
        dk = duck(v, -8); y = v + band * .7 * dk + X.x * dk ** .6
    else: y = band + X.x
    y[-int(.15 * SR):] *= np.linspace(1, 0, int(.15 * SR))[:, None]; p = EP / 'audio' / out; m = master(y, p); print(out, 'LUFS', m['input_i'], 'TP', m['input_tp'], 'LRA', m['input_lra']); return p
if __name__ == '__main__': mixdown()
