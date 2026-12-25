"""Episode 27 sound: a lounge tune, a shop at night, a clock and three shutters."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.band import *
import film as F
def mixdown(voice=True, out='mix.wav'):
    D = F.S.duration; T = F.T; B, P, X = Bus(D), Bus(D), Bus(D); k = Desk(F, 0, B, P, X, library(*[EP.parent / e / 'audio/sfx' for e in ('26-salish', '16-ms-rachel', '11-famous-kids', '10-complete-history', '09-mogging', '08-jupiter', '06-santa', '05-drum', '04-brainrot')]))
    k.play('pop', 0, F.RUL, .8); k.rise(F.CHAN + .3, .8, .08); k.hit('ding', T(0, 'million') + .1, .14); k.play('minuet', F.RUL, F.TIMEW, .6); k.hit('page', F.RUL + .15, .16); k.hit('stamp', F.R1, .22); k.hit('stamp', F.R2, .22)
    k.amb('shopnight', F.TIMEW, D, -27); k.play('swing', F.TIMEW, F.BEGAN, .55); k.hit('shutter', F.TIMEW + .6, .18); k.drone(F.BEGAN, F.FIN, (50, 57, 62), .05); k.hit('clock', F.BEGAN + .2, .12, cut=2.4); k.hit('stamp', T(2, 'nearly') - .05, .24); k.drone(F.FIN, F.HUG, (45, 52, 57), .05); k.hit('ding', F.FIN + .5, .1); k.play('calm', F.HUG, F.END, .9); k.play('pop', F.END, D - .3, .9); k.hit('oink', F.END + .3, .14)
    band = room(B.x, .18) + room(P.x, .35, 1.8); band = band * curve(D, [(0, .9), (D - .5, .9), (D - .02, 0)])
    if voice: v = polish(F.S.track(), EP / 'audio/_v.wav'); v = np.pad(v, ((0, max(0, B.n - len(v))), (0, 0)))[:B.n]; dk = duck(v, -8); y = v + band * .6 * dk + X.x * dk ** .6
    else: y = band + X.x
    y[-int(.12 * SR):] *= np.linspace(1, 0, int(.12 * SR))[:, None]; p = EP / 'audio' / out; m = master(y, p); print(out, 'LUFS', m['input_i'], 'TP', m['input_tp'], 'LRA', m['input_lra']); import subprocess; subprocess.run([sys.executable, '-m', 'epn.tame', str(p), str(EP / 'audio/_t.m4a')], cwd=EP.parent.parent, check=True); return p
if __name__ == '__main__': mixdown()
