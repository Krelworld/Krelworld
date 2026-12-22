"""Score, effects and voice for episode 3, placed on the same cues as the picture. The music never jokes."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.score import *
import film as F
def mixdown(voice=True, out='mix.wav'):
    D = F.S.duration; T = F.T; A = EP / 'audio/sfx'; sfx = lambda n: read(A / f'{n}.wav')
    beat = 60 / 108; bar = 4 * beat; g0 = F.BOX - 7 * bar                                     # downbeat on the design scene
    B, P, X = Bus(D), Bus(D), Bus(D)
    chords = [(41, (57, 60, 64, 67)), (38, (57, 60, 62, 65)), (34, (58, 62, 65, 69)), (36, (58, 60, 64, 67))]
    mel = [[72, 76, 79, 76], [77, 74, 72, 69], [70, 74, 77, 74], [72, 70, 67, 64]]
    for k in range(40):
        t = g0 + k * bar; mid = t + bar / 2
        if t > D - .5 or t + bar < 0 or mid > F.STAY - .2: continue
        root, up = chords[k % 4]; quiet = F.TEST < mid < F.D1 or F.END < mid < F.YEAR or F.OFF < mid
        for j, n in enumerate(up): P.add(t, tone('pad', n, bar + .5), .05 if quiet else .032, (1.5 - j) * .4)
        if quiet:
            for q in (0, 1.5, 3): B.add(t + q * beat, tone('marimba', up[int(q * 2) % 4] + 12, .6), .07, (-1) ** int(q) * .3)
            continue
        for q, sh in ((0, 0), (1, 7), (2, 0), (3, 7)): B.add(t + q * beat, tone('bass', root + sh, beat * .8), .25 if q % 2 == 0 else .16)
        for q in (0, 2): B.add(t + q * beat, kick(), .24)
        for q in (1, 3): B.add(t + q * beat, brush(.13), .13, .1)
        for q in (3.5, 3.75): B.add(t + q * beat, brush(.06), .07, .1)
        for q in range(8): B.add(t + q * beat / 2, tone('marimba', up[(q * 3) % 4] + 12, .5), .075 if q % 2 == 0 else .045, .3 * (-1) ** q)
        for q, n in zip((0, 1, 2, 3), mel[k % 4]):
            if k % 2 == 0 or q > 1: B.add(t + q * beat, tone('vibes', n, 1.3), .075, .25)
    for j, n in enumerate((53, 60, 64, 69, 72)): B.add(F.T(7, end=True) + 1.25 + j * .04, tone('vibes', n + 12, 2.4), .075, (j - 2) * .2)
    auto = curve(D, [(0, .95), (F.T(3, 'geronimo') - .1, .95), (F.T(3, 'geronimo'), .35), (F.D1 - .05, .35), (F.D1, .95), (F.SHUT - .05, .9), (F.SHUT, 0), (F.YEAR - .05, 0), (F.YEAR, .95), (F.OFF, .9), (F.STAY, .55), (D - .4, .7), (D - .02, 0)])
    band = room(B.x * auto, .20) + room(P.x * auto, .5, 2.4)
    amb = lambda n, a, b, db, f=.2: X.add(a, loopto(rmsnorm(sfx(n), db), b - a, f)); hit = lambda n, t, g, pan=0: X.add(t, peak(sfx(n), g))
    amb('wind', 0, F.WRONG, -30, .05); amb('evening', F.WRONG, F.GIVE, -29, .08); amb('wind', F.GIVE, F.MOVE, -31, .1); amb('meadow', F.MOVE, F.MULE, -34); amb('evening', F.MULE, F.BOX, -38)
    hit('mule', T(1, 'mules') + .1, .30); hit('chatter', T(1, 'live') - .05, .26); hit('mule', T(1, 'spooky') - .2, .34)
    for w in ('two', 'beavers'): X.add(T(2, w) + .1, tone('ping', 76, .4)[:, None].repeat(2, 1).astype(np.float32), .07)
    hit('close', T(2, 'inside') + .28, .36); hit('chute', T(2, 'one') + .25, .30); hit('drop', T(2, 'landing') - .1, .16); hit('land', T(2, 'opened') - .1, .42)
    amb('field', F.TEST, F.YEAR, -33); 
    for t0, d, g in ((F.D1, .5, .42), (F.D2, .3, .46), (F.D3, .28, .5)): hit('drop', t0 - .05, .2); hit('land', t0 + d - .06, g)
    hit('scuttle', T(4, 'climbed') - .2, .26); hit('chatter', T(4, 'pick') - .02, .20); hit('scuttle', T(4, 'he', 2) - .1, .28); hit('close', F.SHUT - .03, .55); hit('chatter', F.SHUT + .42, .13)
    X.add(F.YEAR, shape(loopto(rmsnorm(sfx('plane'), -26), F.LATER - F.YEAR, .1), .1, 1.6)); [hit('chute', F.YEAR + .7 + .26 * k, .10 + .02 * (k % 3)) for k in range(9)]
    amb('meadow', F.LATER, F.HIM, -28); amb('plane', F.HIM, F.OFF, -27, .12); amb('meadow', F.OFF, D, -28); hit('scuttle', F.OFF + .1, .2)
    fin = T(7, end=True) + .45; far = filt(loopto(rmsnorm(sfx('plane'), -29), D - fin, .8), 'lowpass', 1100); X.add(fin, far); hit('scuttle', fin + .62, .15)
    if voice:
        v = polish(F.S.track(), EP / 'audio/_v.wav'); v = np.pad(v, ((0, max(0, B.n - len(v))), (0, 0)))[:B.n]; dk = duck(v, -7.5); y = v + band * .62 * dk + X.x * (dk ** .55)
    else: y = band * .8 + X.x
    y[-int(.12 * SR):] *= np.linspace(1, 0, int(.12 * SR))[:, None]
    p = EP / 'audio' / out; m = master(y, p); print(out, 'LUFS', m['input_i'], 'TP', m['input_tp'], 'LRA', m['input_lra']); return p
if __name__ == '__main__': mixdown()
