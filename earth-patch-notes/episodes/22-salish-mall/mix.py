"""Episode 22 sound: a mall full of people, the pop loop, a tannoy and a till."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.band import *
import film as F
def mixdown(voice=True, out='mix.wav'):
    D = F.S.duration; T = F.T; B, P, X = Bus(D), Bus(D), Bus(D); k = Desk(F, 0, B, P, X, library(*[EP.parent / e / 'audio/sfx' for e in ('11-famous-kids', '10-complete-history', '09-mogging', '08-jupiter', '06-santa', '05-drum', '04-brainrot')]))
    k.amb('mallcrowd', 0, F.BRAND, -27); k.play('pop', 0, F.MOIST - .1, .8); k.hit('pump', T(0, 'moisturiser', end=True) + .02, .3); k.play('lounge', F.BRAND, F.FULL, .8); k.hit('ding', F.BRAND + .2, .1); k.hit('pop', F.AGE + .5, .16); k.hit('pop', T(1, 'few') - .1, .2)
    k.amb('mallcrowd', F.FULL, F.NOB, -28); k.play('pop', F.FULL, F.POL, .8); k.hit('stamp', T(2, 'full') - .08, .26); k.hit('stamp', T(2, 'sold') - .05, .3); k.hit('till', T(2, 'sold'), .2); k.drone(F.POL, F.PUT, (38, 45, 53), .07); k.amb('alarm', F.POL, F.PUT, -36); k.hit('switch', T(2, 'shut') - .1, .3)
    k.hit('tannoy', F.MALLV - .75, .22); k.play('lounge', F.NOB, F.END, .7); k.hit('pop', F.R1 + .2, .2); k.hit('pop', F.R2 + .2, .2); k.boom(F.STAD, .35); k.amb('mallcrowd', F.END, D, -29); k.play('pop', F.END, D - .3, .9); k.hit('oink', F.END + .3, .14)
    band = room(B.x, .18) + room(P.x, .35, 1.8); band = band * curve(D, [(0, .9), (D - .5, .9), (D - .02, 0)])
    if voice: v = polish(F.S.track(), EP / 'audio/_v.wav'); v = np.pad(v, ((0, max(0, B.n - len(v))), (0, 0)))[:B.n]; dk = duck(v, -8); y = v + band * .6 * dk + X.x * dk ** .6
    else: y = band + X.x
    y[-int(.12 * SR):] *= np.linspace(1, 0, int(.12 * SR))[:, None]; p = EP / 'audio' / out; m = master(y, p); print(out, 'LUFS', m['input_i'], 'TP', m['input_tp'], 'LRA', m['input_lra']); import subprocess; subprocess.run([sys.executable, '-m', 'epn.tame', str(p), str(EP / 'audio/_t.m4a')], cwd=EP.parent.parent, check=True); return p
if __name__ == '__main__': mixdown()
