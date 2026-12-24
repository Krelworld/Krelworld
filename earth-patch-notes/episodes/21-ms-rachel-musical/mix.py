"""Episode 21 sound: the nursery tune from the long film, an empty theatre, an orchestra tuning up and a pig."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.band import *
import film as F
STYLE['nursery'] = dict(st=.21, n=8, ch=[(36, (60, 64, 67, 72)), (41, (60, 65, 69, 72)), (43, (59, 62, 67, 71)), (36, (60, 64, 67, 72))], mel=[72, 0, 76, 0, 79, 0, 76, 0, 77, 0, 81, 0, 79, 77, 76, 0, 74, 0, 77, 0, 79, 0, 83, 0, 84, 0, 79, 76, 72, 0, 0, 0], b=(0, 4), c=(2, 6), k=(0,), s=(4,), lead='ping', cho='marimba', pad=0)
def mixdown(voice=True, out='mix.wav'):
    D = F.S.duration; T = F.T; B, P, X = Bus(D), Bus(D), Bus(D); k = Desk(F, 0, B, P, X, library(*[EP.parent / e / 'audio/sfx' for e in ('16-ms-rachel', '12-ai-slop', '11-famous-kids', '10-complete-history', '09-mogging', '08-jupiter', '06-santa', '05-drum', '04-brainrot')]))
    k.hit('xylo', .05, .14, cut=1.6); k.play('nursery', .2, F.FLATM, .8); k.play('pop', F.FLATM, F.WON, .6); k.play('rag', F.WON, F.MUS, .65); [k.hit('ding', F.WON + .2 + .2 * i, .14) for i in range(2)]; k.hit('pop', F.JURY + .3, .16)
    k.amb('theatre', F.MUS, F.FELLOW, -33); k.play('hall', F.MUS, F.ABOUT, .75); k.hit('page', F.CALLED + .1, .2); k.play('calm', F.ABOUT, F.FELLOW, .9); k.play('minuet', F.FELLOW, F.NOTFOR, .65); k.hit('ding', F.FELLOW + .3, .14); k.drone(F.NOTFOR, F.CHURCH, (45, 51, 57), .06); k.hit('stamp', T(2, 'not') - .05, .26)
    k.play('organ', F.CHURCH, F.BWAY, .45, lead=False); k.hit('ding', F.MET + .9, .12); k.hit('tuneup', F.BWAY + .05, .1, cut=2.2); k.play('swing', F.BWAY + .2, F.GAVE, .7); k.hit('pop', F.THEN + .9, .16); k.drone(F.GAVE, F.WRITES, (45, 51, 57), .07); k.hit('stamp', T(5, 'gave') - .05, .26)
    k.play('nursery', F.WRITES, D - .3, .8); k.hit('ding', F.SHES + .3, .12); k.hit('oink', T(5, end=True) + .25, .14)
    band = room(B.x, .18) + room(P.x, .35, 1.8); band = band * curve(D, [(0, .9), (D - .5, .9), (D - .02, 0)])
    if voice: v = polish(F.S.track(), EP / 'audio/_v.wav'); v = np.pad(v, ((0, max(0, B.n - len(v))), (0, 0)))[:B.n]; dk = duck(v, -8); y = v + band * .6 * dk + X.x * dk ** .6
    else: y = band + X.x
    y[-int(.12 * SR):] *= np.linspace(1, 0, int(.12 * SR))[:, None]; p = EP / 'audio' / out; m = master(y, p); print(out, 'LUFS', m['input_i'], 'TP', m['input_tp'], 'LRA', m['input_lra']); import subprocess; subprocess.run([sys.executable, '-m', 'epn.tame', str(p), str(EP / 'audio/_t.m4a')], cwd=EP.parent.parent, check=True); return p
if __name__ == '__main__': mixdown()
