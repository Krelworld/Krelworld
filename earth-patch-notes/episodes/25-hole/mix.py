"""Episode 25 sound: polar wind at the top, a long rush of air on the way down, and one clang for the wall."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.band import *
import film as F
def mixdown(voice=True, out='mix.wav'):
    D = F.S.duration; T = F.T; B, P, X = Bus(D), Bus(D), Bus(D); k = Desk(F, 0, B, P, X, library(*[EP.parent / e / 'audio/sfx' for e in ('25-hole', '18-danny-go', '16-ms-rachel', '15-medieval-rich', '14-medieval-ai', '12-ai-slop', '11-famous-kids', '10-complete-history', '09-mogging', '08-jupiter', '06-santa', '05-drum', '04-brainrot')]))
    k.play('lounge', .1, F.PROB, .7); k.hit('drill', T(0, 'drilled') - .1, .13, cut=2.); k.amb('polarwind', F.JUMP, F.PROB, -34); k.rise(F.PROB - .7, .7, .1); k.amb('falling', F.PROB, F.DEEP, -27); k.hit('stamp', T(1, 'some') - .05, .26)
    k.play('rag', F.DEEP, F.SPIN, .65); k.amb('polarwind', F.DEEP, F.NINE, -36); k.hit('ding', T(1, 'twelve') - .05, .12); k.hit('pop', T(1, 'nine') - .1, .16); k.hit('ding', T(1, 'thousandth'), .12); k.hit('stamp', T(1, 'hundred') - .1, .24)
    k.play('swing', F.SPIN, F.AIR, .7); k.amb('falling', F.HIT, F.AIR, -27); k.hit('clang', T(2, 'wall') - .12, .3); k.amb('falling', F.AIR, F.STAY, -31); k.hit('ding', T(3, 'nearly') - .1, .12); k.drone(F.STAY, F.SO, (38,), .05)
    k.play('lounge', F.SO, F.WHICH, .7); [k.hit('pop', T(4, w) - .12, .17) for w in ('pole', 'no', 'walls')]; k.rise(F.WHICH, F.WORKS - F.WHICH - .1, .11); k.boom(F.WORKS - .08, .16)
    k.play('swing', F.WORKS, F.GRAB, .75); k.hit('stamp', T(5, 'works') - .05, .24); k.amb('falling', F.FALL, F.ARR + .5, -28); k.hit('ding', T(5, 'eighteen') - .1, .12); k.hit('pop', F.ARR + .55, .18); k.amb('polarwind', F.ARR + .5, D, -35); k.hit('ding', T(5, 'not') - .05, .14)
    k.play('lounge', F.GRAB, D - .3, .7); k.hit('stamp', T(6, 'grab') - .05, .24); k.rise(F.OTHER - .1, .7, .09); k.amb('falling', F.OTHER, F.END, -29)
    band = room(B.x, .18) + room(P.x, .35, 1.8); band = band * curve(D, [(0, .9), (D - .5, .9), (D - .02, 0)])
    if voice: v = polish(F.S.track(), EP / 'audio/_v.wav'); v = np.pad(v, ((0, max(0, B.n - len(v))), (0, 0)))[:B.n]; dk = duck(v, -8); y = v + band * .6 * dk + X.x * dk ** .6
    else: y = band + X.x
    y[-int(.12 * SR):] *= np.linspace(1, 0, int(.12 * SR))[:, None]; p = EP / 'audio' / out; m = master(y, p); print(out, 'LUFS', m['input_i'], 'TP', m['input_tp'], 'LRA', m['input_lra']); import subprocess; subprocess.run([sys.executable, '-m', 'epn.tame', str(p), str(EP / 'audio/_t.m4a')], cwd=EP.parent.parent, check=True); return p
if __name__ == '__main__': mixdown()
