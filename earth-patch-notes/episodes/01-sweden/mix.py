"""Score, effects and voice for episode 1, placed on the same cues as the picture."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.score import *
import film as F
def mixdown(voice=True, out='mix.wav'):
    D = F.S.duration; T = F.T; A = EP / 'audio/sfx'; sfx = lambda n: read(A / f'{n}.wav')
    beat = 60 / 104; bar = 4 * beat; g0 = F.FIVE - 16 * bar                                  # a downbeat lands exactly on 05:00
    B, P, X = Bus(D), Bus(D), Bus(D)                                                         # band, pads, effects
    chords = [(38, (53, 57, 60, 64)), (34, (53, 57, 62, 65)), (41, (53, 57, 60, 67)), (36, (52, 55, 60, 64))]
    mel = [[69, 72, 76, 74], [74, 72, 69, 65], [69, 67, 72, 69], [67, 71, 72, 64]]
    for k in range(40):
        t = g0 + k * bar
        if t > D - .5 or t + bar < 0: continue
        root, up = chords[k % 4]; mid = t + bar / 2
        groove = F.SWEDEN - .3 < mid < F.HOW or mid > F.FIVE; tense = mid < F.SWEDEN - .3 or F.STOP < mid < F.FIVE; hush = F.HOME < mid < F.STOP
        if hush: continue
        if F.HOW <= mid <= F.HOME: 
            for j, n in enumerate(up): P.add(t, tone('pad', n, bar + .6), .075, (j - 1.5) * .4)
            for q in range(8): B.add(t + q * beat / 2, tone('vibes', up[(q * 3) % 4] + 12, .9), .045, (-1) ** q * .5)
            continue
        if tense:                                                                            # a clock, a pedal note, nothing else
            for q in range(4): B.add(t + q * beat, tick(88 if q % 2 else 84), .16, .15 * (-1) ** q)
            for q in (0, 2.5): B.add(t + q * beat, tone('bass', 38 if k % 2 == 0 else 37, .9), .30)
            P.add(t, tone('pad', 50, bar + .5), .07, -.3); P.add(t, tone('pad', 57 if k % 2 == 0 else 56, bar + .5), .05, .3); continue
        lift = mid > F.FIVE
        for j, n in enumerate(up): B.add(t + j * .012, tone('keys', n, bar * .95), .060, (j - 1.5) * .35); P.add(t, tone('pad', n, bar + .5), .026 + .014 * lift, (1.5 - j) * .4)
        for q, sh in ((0, 0), (1.5, 0), (2, 7), (3.5, 12)): B.add(t + q * beat, tone('bass', root + sh, beat * 1.3), .27 if q in (0, 2) else .17)
        for q in (0, 2): B.add(t + q * beat, kick(), .30)
        for q in (1, 3): B.add(t + q * beat, brush(.2), .15, .1)
        for q in range(8): B.add(t + (q + (.16 if q % 2 else 0)) * beat / 2, shaker(), .05 if q % 2 else .032, .35)
        for q, n in zip((0, 1.5, 2, 3) if lift else (0, 1.5, 2.5, 3), mel[k % 4]): B.add(t + q * beat, tone('vibes', n + (12 if lift and k % 8 > 3 else 0), 1.5), .105, .28 * (-1) ** int(q))
    B.add(F.FLIP, boom(1.8), .55); P.add(F.FLIP, tone('pad', 49, 3.2), .10); P.add(F.FLIP, tone('pad', 56, 3.2), .07)
    e = T(0, 'traffic', end=True); B.add(F.FIVE - 1.0, riser(1.0), .20); B.add(F.FIVE, boom(1.6), .5)
    for j, n in enumerate((50, 57, 60, 64, 69, 74)): B.add(D - 1.75 + j * .03, tone('vibes', n, 2.6), .10, (j - 2.5) * .2)
    auto = curve(D, [(0, .9), (F.HOME - .5, .9), (F.HOME, 0), (F.STOP - .02, 0), (F.STOP, .9), (F.SEE, .95), (D - 1.9, .95), (D - 1.6, .8), (D - .02, 0)])
    band = room(B.x * auto, .22) + room(P.x * auto, .5, 2.4)
    amb = lambda n, a, b, db, f=.25: X.add(a, loopto(rmsnorm(sfx(n), db), b - a, f))
    amb('dawn', 0, F.SWEDEN, -40); X.add(max(0, T(0, 'car') - 1.9), shape(peak(sfx('arrive'), .28), .02, .3)); amb('idle', T(0, 'car'), F.SWEDEN, -37)
    X.add(F.FLIP - .03, peak(sfx('flip'), .55)); lo = shape(peak(sfx('loom'), .42), .3, .05); X.add(e - .1 - len(lo) / SR, lo)
    amb('harbour', F.SWEDEN - .1, F.WHEEL + .1, -31); amb('inside', F.WHEEL, F.TRUCK, -36); amb('inside', F.TRUCK, F.HOW, -29, .12)
    ps = peak(sfx('pass'), .6); c = np.abs(ps).max(1); c = np.convolve(c, np.ones(4800) / 4800, 'same').argmax() / SR; tp = T(2, 'there') + .22 + .12
    X.add(tp - c, shape(ps, .02, .2)); X.add(tp + 1.15 - c, shape(ps, .02, .2) * .55)
    a0 = T(3, 'first'); [X.add(a0 + .08 + k * (F.HOME - a0) / 9, tone('ping', 86 - 2 * k, .4)[:, None].repeat(2, 1).astype(np.float32), .05 * (1 - k / 14)) for k in range(9)]
    X.add(F.HOME - .02, peak(sfx('brake'), .16)); amb('kitchen', F.HOME, F.STOP, -30, .15)
    amb('dawn', F.STOP, F.FIVE, -40); amb('idle', F.STOP, F.CROSS, -32); X.add(T(4, 'stop') - .05, peak(sfx('brake'), .5)); amb('creep', F.CROSS + .5, F.WAIT + .1, -29, .3); amb('idle', F.WAIT, F.FIVE + .3, -36)
    X.add(F.FIVE - .03, peak(sfx('flip'), .6)); X.add(F.FIVE + .1, shape(peak(sfx('away'), .34), .15, .8)[:int((F.SIX - F.FIVE + .2) * SR)])
    amb('harbour', F.SIX - .1, F.SEE + .1, -29); amb('inside', F.SEE, F.BUILT, -30, .15); ps2 = shape(ps, .2, .3) * .3; X.add(F.SEE + 2.5 - c, ps2); amb('inside', F.BUILT, D, -37, .5)
    if voice:
        v = polish(F.S.track(), EP / 'audio/_v.wav'); v = np.pad(v, ((0, max(0, B.n - len(v))), (0, 0)))[:B.n]; dk = duck(v, -7.5); y = v * 1.0 + band * .62 * dk + X.x * (dk ** .55)
    else: y = band * .8 + X.x
    y[-int(.12 * SR):] *= np.linspace(1, 0, int(.12 * SR))[:, None]
    p = EP / 'audio' / out; m = master(y, p); print(out, 'LUFS', m['input_i'], 'TP', m['input_tp'], 'LRA', m['input_lra']); return p
if __name__ == '__main__': mixdown()
