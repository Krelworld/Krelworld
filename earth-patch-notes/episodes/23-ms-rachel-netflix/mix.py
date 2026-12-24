"""Episode 23 sound: the lounge and nursery tunes from the long film, a few pops and a boing per fake."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.band import *
import film as F
STYLE['nursery'] = dict(st=.21, n=8, ch=[(36, (60, 64, 67, 72)), (41, (60, 65, 69, 72)), (43, (59, 62, 67, 71)), (36, (60, 64, 67, 72))], mel=[72, 0, 76, 0, 79, 0, 76, 0, 77, 0, 81, 0, 79, 77, 76, 0, 74, 0, 77, 0, 79, 0, 83, 0, 84, 0, 79, 76, 72, 0, 0, 0], b=(0, 4), c=(2, 6), k=(0,), s=(4,), lead='ping', cho='marimba', pad=0)
def mixdown(voice=True, out='mix.wav'):
    D = F.S.duration; T = F.T; B, P, X = Bus(D), Bus(D), Bus(D); k = Desk(F, 0, B, P, X, library(*[EP.parent / e / 'audio/sfx' for e in ('16-ms-rachel', '12-ai-slop', '11-famous-kids', '10-complete-history', '09-mogging', '08-jupiter', '06-santa', '05-drum', '04-brainrot')]))
    k.play('lounge', 0, F.HALF, .7); [k.hit('pop', T(0, 'four') - .15 + .13 * i, .16) for i in range(4)]; k.hit('stamp', T(0, 'new') - .05, .28); k.hit('page', F.JOINED + .15, .16); k.hit('till', F.FREE + .5, .12)
    k.play('swing', F.HALF, F.ANN, .7); k.rise(T(1, 'million') - .05, .9, .09); [k.hit('pop', F.SEVENTH + .12 + .12 * i, .12) for i in range(7)]; k.hit('ding', F.SEVENTH + 1., .16); k.hit('stamp', F.WITH, .24)
    k.play('nursery', F.ANN, F.TOYS, .75); k.hit('oink', F.HANDY + 1.2, .1); k.play('rag', F.TOYS, F.END, .65); k.hit('xylo', F.DOLL + .1, .16, cut=1.8); k.hit('squeak', F.SINGS + .1, .14); a = T(3, 'fakes') - .5; [k.hit('boing', a + .22 * i, .12) for i in range(3)]; k.hit('page', F.GUIDE + .1, .2); [k.hit('pop', T(3, w) - .1, .16) for w in ('real', 'doll', 'from', 'false')]
    k.play('nursery', F.END, D - .3, .8); k.hit('oink', F.END + .3, .14)
    band = room(B.x, .18) + room(P.x, .35, 1.8); band = band * curve(D, [(0, .9), (D - .5, .9), (D - .02, 0)])
    if voice: v = polish(F.S.track(), EP / 'audio/_v.wav'); v = np.pad(v, ((0, max(0, B.n - len(v))), (0, 0)))[:B.n]; dk = duck(v, -8); y = v + band * .6 * dk + X.x * dk ** .6
    else: y = band + X.x
    y[-int(.12 * SR):] *= np.linspace(1, 0, int(.12 * SR))[:, None]; p = EP / 'audio' / out; m = master(y, p); print(out, 'LUFS', m['input_i'], 'TP', m['input_tp'], 'LRA', m['input_lra']); import subprocess; subprocess.run([sys.executable, '-m', 'epn.tame', str(p), str(EP / 'audio/_t.m4a')], cwd=EP.parent.parent, check=True); return p
if __name__ == '__main__': mixdown()
