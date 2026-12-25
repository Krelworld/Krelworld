"""Episode 29 sound: a strutting tune, a plan ticked off, a guitar and a stamp."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.band import *
import film as F
def mixdown(voice=True, out='mix.wav'):
    D = F.S.duration; T = F.T; B, P, X = Bus(D), Bus(D), Bus(D); k = Desk(F, 0, B, P, X, library(*[EP.parent / e / 'audio/sfx' for e in ('28-jack-hartmann', '26-salish', '18-danny-go', '16-ms-rachel', '11-famous-kids', '10-complete-history', '09-mogging', '08-jupiter', '06-santa', '05-drum', '04-brainrot')]))
    k.play('pop', 0, F.PLAN, .8); k.rise(F.CHAN + .3, .8, .08); k.hit('ding', T(0, 'million') + .1, .14); k.play('lounge', F.PLAN, F.WRITE, .7); k.hit('strum', F.PLAN + .4, .16); k.play('minuet', F.WRITE, F.DUO, .6); [k.hit('pop', T(2, w) - .12, .18) for w in ('write', 'she', 'meet', 'marry')]; k.play('lounge', F.DUO, F.LISA, .7); k.hit('ding', T(2, 'world') - .1, .14)
    k.play('pop', F.LISA, F.WHICH, .75); k.hit('schoolbell', F.LISA + .3, .07, cut=1.2); k.hit('stamp', T(4, 'trouble') - .05, .22); k.hit('strum', F.COULD, .22); k.hit('stamp', T(4, 'could', 1) - .05, .2); k.play('minuet', F.WHICH, F.END, .6); k.hit('stamp', T(4, 'better') - .05, .26); k.play('pop', F.END, D - .3, .9); k.hit('oink', F.END + .3, .14); k.hit('strum', F.END + .9, .18)
    band = room(B.x, .18) + room(P.x, .35, 1.8); band = band * curve(D, [(0, .9), (D - .5, .9), (D - .02, 0)])
    if voice: v = polish(F.S.track(), EP / 'audio/_v.wav'); v = np.pad(v, ((0, max(0, B.n - len(v))), (0, 0)))[:B.n]; dk = duck(v, -8); y = v + band * .6 * dk + X.x * dk ** .6
    else: y = band + X.x
    y[-int(.12 * SR):] *= np.linspace(1, 0, int(.12 * SR))[:, None]; p = EP / 'audio' / out; m = master(y, p); print(out, 'LUFS', m['input_i'], 'TP', m['input_tp'], 'LRA', m['input_lra']); import subprocess; subprocess.run([sys.executable, '-m', 'epn.tame', str(p), str(EP / 'audio/_t.m4a')], cwd=EP.parent.parent, check=True); return p
if __name__ == '__main__': mixdown()
