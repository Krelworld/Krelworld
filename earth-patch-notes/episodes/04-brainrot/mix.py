"""Episode 4 sound. A respectable documentary score is slowly eaten by the subject, then everything stops at the pond."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.score import *
import film as F
def mixdown(voice=True, out='mix.wav'):
    D = F.S.duration; T = F.T; A = EP / 'audio/sfx'; sfx = lambda n: read(A / f'{n}.wav'); B, P, X, R = Bus(D), Bus(D), Bus(D), Bus(D)
    hit = lambda n, t, g, pan=0: X.add(max(0, t), peak(sfx(n), g)); amb = lambda n, a, b, db, f=.15: X.add(a, loopto(rmsnorm(sfx(n), db), b - a, f))
    # the respectable score
    beat = 60 / 96; chords = [(38, (57, 62, 65, 69)), (34, (58, 62, 65, 70)), (41, (57, 60, 65, 69)), (36, (55, 60, 64, 67))]; t = F.WRITE; k = 0
    while t < F.TOILET - .1:
        root, up = chords[k // 4 % 4]; q = k % 4; lvl = 0 if t < F.NOVEL else 1 if t < F.CROSS else 2 if t < F.TV else 3
        if q == 0: [P.add(t, tone('pad', n, 4 * beat + .4), .045, (1.5 - j) * .4) for j, n in enumerate(up)]
        B.add(t, tone('bass', root, beat * .8), .20 if q % 2 == 0 else .08); B.add(t, tone('keys', up[(q * 3) % 4] + 12, .9), .085, -.2)
        if lvl >= 1: B.add(t + beat / 2, tone('marimba', up[(q + 1) % 4] + 12, .4), .07, .3)
        if lvl >= 2: B.add(t + beat / 2, brush(.07), .09); B.add(t, kick(), .16 if q % 2 == 0 else 0)
        if lvl >= 3: [B.add(t + z * beat / 4, tone('ping', up[z] + 24, .12), .035, .5 * (-1) ** z) for z in range(4)]
        t += beat; k += 1
    # the rot: too fast, too loud, slightly wrong
    def rot(a, b, g=1.):
        b8 = 60 / 172 / 2; n = 0; t = a; tune = [74, 74, 77, 74, 81, 79, 77, 74, 72, 72, 77, 72, 80, 79, 77, 72]
        while t < b - .02:
            if n % 4 == 0: R.add(t, np.tanh(kick() * 3), .30 * g)
            if n % 4 == 2: R.add(t, brush(.10), .22 * g)
            R.add(t, np.tanh(tone('bass', 38 if n % 16 < 8 else 36, b8 * .9) * 3), .13 * g); R.add(t, tone('ping', tune[n % 16] + 12, .13), .10 * g, .4 * (-1) ** n); t += b8; n += 1
    rot(0, F.SCRATCH); rot(F.TOILET, F.OPEN, .55); rot(F.OPEN, F.SNAP)
    # cold open, stopped dead
    hit('airhorn', 0, .22); hit('pop', T('hype', 'brain') - .03, .3); hit('coin', T('hype', 'is') - .03, .22); hit('scratch', F.SCRATCH - .06, .55)
    X.add(F.REW, shape(loopto(rmsnorm(sfx('rewind'), -24), F.WRITE - F.REW, .05), .05, .15)); amb('palace', F.WRITE, F.NOVEL, -33); amb('parlour', F.NOVEL, F.CROSS, -33); amb('train', F.CROSS, F.TV, -29); amb('tv', F.TV, F.TOILET, -31); amb('toilet', F.TOILET, F.OPEN, -26, .05); amb('pond', F.SNAP + .25, D, -27, .5)
    hit('gasp', T('king', end=True) - .15, .26); hit('bonk', T('king', 'tiresome') - .06, .34)
    for w, n in (('savage', 'pop'), ('frantic', 'pop')): hit(n, T(2, w) - .06, .28)
    hit('bonk', T('poet', 'stupid') - .06, .30); hit('trombone', T('poet', end=True) - .55, .20)
    hit('boing', T('paper', 'sinful') - .08, .30); hit('click', T(4, 'sells') + .1, .4); hit('coin', T(4, 'sells') + .2, .34)
    hit('boing', T('chief', 'vast') - .06, .26, .2); hit('whistle', T('chief', end=True) - .15, .20); hit('pop', T('chief', 'wasteland') + .1, .3)
    for j in range(9): hit(('pop', 'coin', 'quack')[j % 3], F.TOILET + .15 + j * .29, .15 + .012 * j, .5 * (-1) ** j) if F.TOILET + .15 + j * .29 < F.OPEN else None
    hit('airhorn', F.OPEN, .24); hit('crunch', F.OPEN + .5, .24)
    for j in range(16):
        t = F.OPEN + .35 + j * .31
        if t < F.SNAP - .15: hit(('coin', 'pop', 'boing', 'quack', 'crunch', 'coin', 'bonk')[j % 7], t, .20, .6 * (-1) ** j)
    X.add(F.LOO, shape(peak(sfx('opera'), .16)[:int((F.SNAP - F.LOO) * SR)], .02, .05)); hit('airhorn', T('loo', end=True) - .25, .2); hit('scratch', F.SNAP - .1, .4)
    end = T(9, end=True); hit('pop', end + .7, .22)
    for j, n in enumerate((62, 69, 74, 77)): P.add(F.SNAP + 1.6, tone('pad', n - 12, F.WALK - F.SNAP - 1), .022, (j - 1.5) * .3); P.add(F.WALK, tone('pad', n - 12 - (2 if j == 1 else 0), D - F.WALK - .2), .024, (j - 1.5) * .3)
    for j, n in enumerate((74, 77, 81)): B.add(F.DOSE + .1 + j * .3, tone('keys', n, 2.), .05, j * .2)
    room_ = room(B.x, .2) + room(P.x, .45, 2.4); r = R.x.copy(); fx = X.x
    for bus in (r, room_): i, j = int(F.SNAP * SR), int((F.SNAP + .3) * SR); bus[i - 900:i] *= np.linspace(1, 0, 900)[:, None]; bus[i:j] = 0
    i = int(F.SCRATCH * SR); r[i:i + int(.5 * SR)] = 0; i, j = int((F.SNAP + .22) * SR), int((F.SNAP + .32) * SR); fx[i:j] *= .2
    if voice:
        v = polish(F.S.track(), EP / 'audio/_v.wav'); v = np.pad(v, ((0, max(0, B.n - len(v))), (0, 0)))[:B.n]
        a, b = int(F.LOO * SR), int((T('loo', end=True) + .1) * SR); v[a:b] = room(v[a:b], .35, 1.6)[:b - a]                                 # it is a tiled room
        dk = duck(v, -9); y = v + room_ * .7 * dk + r * .75 * dk + fx * dk ** .6
    else: y = room_ + r * .75 + fx
    y[-int(.15 * SR):] *= np.linspace(1, 0, int(.15 * SR))[:, None]; p = EP / 'audio' / out; m = master(y, p); print(out, 'LUFS', m['input_i'], 'TP', m['input_tp'], 'LRA', m['input_lra']); return p
if __name__ == '__main__': mixdown()
