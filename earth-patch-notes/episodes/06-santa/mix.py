"""Episode 6 sound. A small Christmas waltz that keeps being interrupted by the internet."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.score import *
import film as F
OLD = EP.parent / '04-brainrot/audio/sfx'
def mixdown(voice=True, out='mix.wav'):
    D = F.S.duration; T = F.T; sfx = lambda n: read((EP / 'audio/sfx' if (EP / 'audio/sfx' / f'{n}.wav').exists() else OLD) / f'{n}.wav'); B, P, X, R = Bus(D), Bus(D), Bus(D), Bus(D)
    hit = lambda n, t, g, pan=0: X.add(max(0, t), peak(sfx(n), g)); amb = lambda n, a, b, db, f=.15: X.add(a, loopto(rmsnorm(sfx(n), db), b - a, f))
    beat = 60 / 132; chords = [(41, (57, 60, 65)), (38, (57, 62, 65)), (34, (58, 62, 65)), (36, (58, 60, 64))]; mel = [(81, 84, 81), (77, 0, 81), (82, 81, 79), (76, 0, 79), (81, 84, 89), (86, 0, 84), (82, 79, 76), (77, 0, 0)]
    def waltz(a, b, full=True):
        t = a; k = 0
        while t < b - .3:
            root, up = chords[k // 3 % 4]; q = k % 3
            if q == 0: B.add(t, tone('bass', root, beat * .9), .19); [P.add(t, tone('pad', n, 3 * beat + .3), .035, (1 - j) * .4) for j, n in enumerate(up)]
            else: [B.add(t, tone('marimba', n + 12, .25), .04, .2) for n in up]
            m = mel[k // 3 % 8][q]
            if full and m: B.add(t, tone('vibes', m, 1.1), .075, -.2); B.add(t, tone('ping', m + 12, .3), .018, -.2)
            if q == 0: B.add(t, shaker() if callable(shaker) else shaker, .05, .3)
            t += beat; k += 1
    waltz(.1, F.COURT - .1); waltz(F.CASE, F.STEAL, False); waltz(F.TITLE, F.GAMES); waltz(F.TWO, F.OUT); waltz(F.OUT, F.ROOF - .1, False); waltz(F.ROOF, D - .3)
    b8 = 60 / 172 / 2; tune = [74, 74, 77, 74, 81, 79, 77, 74, 72, 72, 77, 72, 80, 79, 77, 72]
    for a, b, g in ((F.STEAL, F.TITLE, 1.), (F.GAMES, F.TWO, .5)):                    # the internet
        t = a; n = 0
        while t < b - .02:
            if n % 4 == 0: R.add(t, np.tanh(kick() * 3), .28 * g)
            if n % 4 == 2: R.add(t, brush(.10), .2 * g)
            R.add(t, np.tanh(tone('bass', 38 if n % 16 < 8 else 36, b8 * .9) * 3), .12 * g); R.add(t, tone('ping', tune[n % 16] + 12, .13), .09 * g, .4 * (-1) ** n); t += b8; n += 1
    for a, b in ((0, F.FIRM), (F.TITLE, F.MARK), (F.TWO, F.PARIS), (F.COPY, F.ROOF)): amb('court', a, b, -34)
    amb('paris', F.FIRM, F.STEAL, -33); amb('paris', F.PARIS, F.COPY, -33); amb('arcade', F.STEAL, F.TITLE, -30, .05); amb('arcade', F.MARK, F.TWO, -35); amb('snow', F.ROOF, D, -30, .4)
    hit('gavel', F.COURT - .2, .34)
    for w in ('red', 'big', 'presents'): hit('pop', T('court', w) - .03, .24)
    hit('stamp', F.CASE + .3, .42); hit('pop', T(1, 'viral') - .05, .2); hit('stamp', T(2, 'trademark') - .08, .45); hit('stamp', T(2, 'without') - .08, .4)
    hit('airhorn', F.STEAL, .16); hit('whistle', T('gamer', 'brainrot') + .15, .26); hit('scratch', F.TITLE - .1, .38); hit('typing', T(3, 'dispute') - .1, .16); hit('gavel', F.MARK - .35, .22)
    for i in range(7): hit(('pop', 'coin')[i % 2], F.GAMES + i * (F.LONG - F.GAMES) / 7, .24, .4 * (-1) ** i)
    hit('whistle', T(4, 'long') - .1, .14); hit('boing', T('clerk', 'short') - .05, .28); hit('punch', T('clerk', 'boxing') - .05, .34); hit('bonk', T('clerk', 'no') - .05, .32); hit('trombone', T('clerk', end=True) - .3, .15)
    hit('bells', F.TWO, .22); hit('stamp', T(5, 'cartoon') + .13, .3, -.3); hit('stamp', T(5, 'realistic') + .13, .36, .3); hit('quack', T(5, 'doesn') if False else T(5, 'one') - .1, .14)
    hit('whistle', T(6, 'thrown') - .05, .26); hit('crunch', T(6, 'thrown') + .5, .2); hit('stamp', T(6, 'registered') - .12, .45); hit('gasp', F.COPY, .12)
    en = T('grandad', end=True); hit('bells', F.ROOF, .16)
    for k in range(4): hit(('pop', 'coin', 'quack', 'pop')[k], en + .45 + k * .22, .14)
    e = curve(D, [(0, 1), (F.COURT - .12, 1), (F.COURT - .05, 0), (F.CASE - .02, 0), (F.CASE, .85), (F.STEAL - .05, .85), (F.STEAL, 0), (F.TITLE + .02, 0), (F.TITLE + .05, .9), (F.GAMES - .02, .9), (F.GAMES, 0), (F.TWO - .02, 0), (F.TWO, .9), (en, .9), (en + .4, 1.1), (D - .5, .9), (D - .02, 0)]); band = room(B.x * e, .22) + room(P.x * e, .45, 2.2)
    r = R.x.copy(); i = int(F.TITLE * SR); r[i:i + SR // 5] = 0
    if voice:
        v = polish(F.S.track(), EP / 'audio/_v.wav'); v = np.pad(v, ((0, max(0, B.n - len(v))), (0, 0)))[:B.n]; a, b = int(F.COURT * SR), int((T('court', end=True) + .1) * SR); v[a:b] = room(v[a:b], .3, 1.8)[:b - a]
        dk = duck(v, -8.5); y = v + band * .7 * dk + r * .7 * dk + X.x * dk ** .6
    else: y = band + r * .7 + X.x
    y[-int(.15 * SR):] *= np.linspace(1, 0, int(.15 * SR))[:, None]; p = EP / 'audio' / out; m = master(y, p); print(out, 'LUFS', m['input_i'], 'TP', m['input_tp'], 'LRA', m['input_lra']); return p
if __name__ == '__main__': mixdown()
