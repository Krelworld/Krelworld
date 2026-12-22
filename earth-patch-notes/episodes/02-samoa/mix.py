"""Score, effects and voice for episode 2. Marimba and pads; the telephone supplies the rhythm."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.score import *
import film as F
def mixdown(voice=True, out='mix.wav'):
    D = F.S.duration; T = F.T; A = EP / 'audio/sfx'; sfx = lambda n: read(A / f'{n}.wav')
    beat = 60 / 88; bar = 4 * beat; g0 = F.BELL - 14 * bar                                    # a downbeat lands on midnight
    B, P, X = Bus(D), Bus(D), Bus(D)
    chords = [(43, (59, 62, 66, 69)), (40, (59, 62, 64, 67)), (36, (55, 59, 64, 66)), (38, (57, 60, 62, 66))]
    fig = [0, 2, 1, 3, 2, 1, 3, 2]
    for k in range(40):
        t = g0 + k * bar; mid = t + bar / 2
        if t > D - .6 or t + bar < 0: continue
        root, up = chords[k % 4]
        night = mid < T(0, 'when') or F.MID <= mid < F.FLIPC; empty = T(1, 'there') < mid < F.PHONE + .3; past = mid > F.Y1892; warm = F.REPLAY <= mid <= F.Y1892; after = mid > F.BELL
        if empty: continue
        for j, n in enumerate(up): P.add(t, tone('pad', n - (12 if past else 0), bar + .8), .05 if night or past else .034, (j - 1.5) * .4)
        P.add(t, tone('pad', root + 12, bar + .8), .05)
        if night:
            for q in range(4): B.add(t + q * beat, tick(80 if q % 2 else 76), .11, .2 * (-1) ** q)
            B.add(t + 2 * beat, tone('vibes', up[3] + 12, 2.0), .07, .3); continue
        for q in range(8): 
            if past and q % 2: continue
            B.add(t + (q + (.10 if q % 2 else 0)) * beat / 2, tone('marimba', up[fig[(q + k) % 8]] + (12 if (warm or not after) and q in (3, 6) else 0), .9), .135 if q in (0, 3, 6) else .085, .45 * (-1) ** q)
        for q, sh in ((0, 0), (1.5, 0), (2.5, 7)): B.add(t + q * beat, tone('bass', root + sh, beat * 1.5), .24 if q == 0 else .15)
        if past: continue
        B.add(t, kick(), .24); B.add(t + 2.5 * beat, kick(), .15)
        for q in (1, 3): B.add(t + q * beat, brush(.13), .12, -.15)
        for q in range(8): B.add(t + q * beat / 2, shaker(), .04 if q % 2 else .025, .4)
        if warm:
            for q, n in ((0, 74), (1, 78), (1.5, 76), (3, 71)): B.add(t + q * beat, tone('vibes', n if k % 2 else n - 3, 1.6), .075, -.3)
    B.add(F.BELL, boom(2.0), .5); B.add(F.BELL - 1.2, riser(1.2), .16); B.add(F.F29, boom(1.2), .3)
    for j, n in enumerate((43, 55, 62, 66, 71, 74)): B.add(F.TWICE + .12 + j * .035, tone('vibes', n, 2.4), .11, (j - 2.5) * .2)
    c = curve(D, [(0, .9), (T(1, 'there') - .3, .9), (T(1, 'there') + .1, .12), (F.PHONE, .12), (F.PHONE + .5, .7), (F.MAPW, .95), (F.WEEK, .95), (F.MOVE, .9), (F.FLIPC, 1), (F.TWICE - .35, .95), (F.TWICE - .1, .15), (F.TWICE + .1, 1), (D - .5, .8), (D - .02, 0)])
    band = room(B.x * c, .24) + room(P.x * c, .5, 2.6)
    amb = lambda n, a, b, db, f=.25: X.add(a, loopto(rmsnorm(sfx(n), db), b - a, f)); wake = T(0, 'when') + .2
    amb('night', 0, wake + .4, -30, .5); amb('morning', wake - .2, F.PHONE, -30, .4); X.add(T(0, "it's") + .02, peak(sfx('flip'), .4)); X.add(T(1, 'friday'), peak(sfx('shift'), .16))
    ring = lambda t0, g, pan=0., n=1: [X.add(t0 + k * 2.0, shape(peak(sfx('ring'), g)[:int(1.0 * SR)], .004, .12) * np.array([1 - pan, 1 + pan], np.float32)) for k in range(n)]
    ring(F.PHONE + .02, .34); ring(F.CALLA + .1, .20, .1, 2); ring(F.CALLB + .1, .20, -.1, 2); ring(F.REPLAY + .1, .2, .1, 2)
    up = T(6, 'it') - .3; X.add(up, peak(sfx('pickup'), .4))
    amb('office', F.PHONE, F.MAPW, -34); X.add(T(2, 'but') + .1, peak(sfx('shift'), .2)); amb('office', F.CALLA, F.CHURCH, -36); X.add(F.CHURCH - .1, shape(rmsnorm(sfx('church'), -26), .1, .4)[:int((F.CALLB - F.CHURCH + .4) * SR)]); amb('office', F.CALLB, F.YACHT, -36); X.add(F.YACHT - .1, shape(shape(rmsnorm(sfx('yachts'), -27), .1, .1)[:int((F.WEEK - F.YACHT + .5) * SR)], .1, .4))
    for k in range(7): X.add(F.WEEK + k * .06, tone('ping', 74 + k * 2, .3)[:, None].repeat(2, 1).astype(np.float32), .05)
    for q in (0, .22): X.add(T(4, 'lost') - .05 + q, tone('ping', 58, .4)[:, None].repeat(2, 1).astype(np.float32), .13)
    X.add(T(5, 'had') + .0, peak(sfx('shift'), .34)); amb('tick', F.MID - .1, F.BELL + .1, -28, .1); X.add(F.BELL - .05, shape(shape(rmsnorm(sfx('midnight'), -23), .03, .1)[:int((F.REPLAY - F.BELL + .3) * SR)], .03, 1.2)); 
    X.add(F.F29 - .02, peak(sfx('flip'), .5)); X.add(F.F29 + .15, peak(sfx('flip'), .7)); X.add(T(5, 'date') - .05, peak(sfx('flip'), .3)); amb('office', F.REPLAY, F.WAGES, -36); st = T(7, 'paid') - .02; X.add(st, peak(sfx('flip'), .5)); X.add(st, boom(.5)[:, None].repeat(2, 1).astype(np.float32), .3)
    X.add(T(8, 'handing') - .1, shape(peak(sfx('shift'), .3), .2, .2)); amb('harbour', F.Y1892 - .3, D, -29, .5); X.add(F.TWICE, peak(sfx('flip'), .7))
    if voice:
        v = polish(F.S.track(), EP / 'audio/_v.wav'); v = np.pad(v, ((0, max(0, B.n - len(v))), (0, 0)))[:B.n]; dk = duck(v, -7.5); y = v + band * .6 * dk + X.x * (dk ** .55)
    else: y = band * .8 + X.x
    y[-int(.12 * SR):] *= np.linspace(1, 0, int(.12 * SR))[:, None]
    p = EP / 'audio' / out; m = master(y, p); print(out, 'LUFS', m['input_i'], 'TP', m['input_tp'], 'LRA', m['input_lra']); return p
if __name__ == '__main__': mixdown()
