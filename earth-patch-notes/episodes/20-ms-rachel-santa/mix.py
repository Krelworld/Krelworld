"""Episode 20 sound: the nursery tune from the long film, an orchestra tuning up, sleigh bells and a pig."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.band import *
import film as F
STYLE['nursery'] = dict(st=.21, n=8, ch=[(36, (60, 64, 67, 72)), (41, (60, 65, 69, 72)), (43, (59, 62, 67, 71)), (36, (60, 64, 67, 72))], mel=[72, 0, 76, 0, 79, 0, 76, 0, 77, 0, 81, 0, 79, 77, 76, 0, 74, 0, 77, 0, 79, 0, 83, 0, 84, 0, 79, 76, 72, 0, 0, 0], b=(0, 4), c=(2, 6), k=(0,), s=(4,), lead='ping', cho='marimba', pad=0)
def mixdown(voice=True, out='mix.wav'):
    D = F.S.duration; T = F.T; B, P, X = Bus(D), Bus(D), Bus(D); k = Desk(F, 0, B, P, X, library(*[EP.parent / e / 'audio/sfx' for e in ('16-ms-rachel', '12-ai-slop', '11-famous-kids', '10-complete-history', '09-mogging', '08-jupiter', '06-santa', '05-drum', '04-brainrot')]))
    k.hit('xylo', .05, .14, cut=1.6); k.play('nursery', .2, F.CHURCH, .8); k.play('organ', F.CHURCH, F.BWAY, .45, lead=False); k.hit('ding', F.MET + .9, .12)
    k.hit('tuneup', F.BWAY + .05, .1, cut=2.2); k.play('swing', F.BWAY + .2, F.GAVE, .7); k.hit('pop', F.THEN + .9, .16); k.hit('ding', T(2, 'flying') - .1, .14); k.drone(F.GAVE, F.WRITES, (45, 51, 57), .07); k.hit('stamp', T(3, 'gave') - .05, .26)
    k.play('nursery', F.WRITES, F.ALONE, .75); k.hit('squeak', F.PUPS + .15, .16); k.play('hall', F.ALONE, F.XMAS, .75); k.play('piggy', F.XMAS, F.VILL, .7); k.hit('sleigh', F.XMAS + .1, .15, cut=2.6); k.boom(F.JAF + .9, .3)
    k.play('organ', F.VILL, F.CHILD, .45, lead=False); k.hit('stamp', F.STICK + .15, .2); k.play('nursery', F.CHILD, D - .3, .85); k.hit('stamp', T(6, 'suspects') - .05, .26); k.hit('oink', T(6, end=True) + .25, .14)
    band = room(B.x, .18) + room(P.x, .35, 1.8); band = band * curve(D, [(0, .9), (D - .5, .9), (D - .02, 0)])
    if voice: v = polish(F.S.track(), EP / 'audio/_v.wav'); v = np.pad(v, ((0, max(0, B.n - len(v))), (0, 0)))[:B.n]; dk = duck(v, -8); y = v + band * .6 * dk + X.x * dk ** .6
    else: y = band + X.x
    y[-int(.12 * SR):] *= np.linspace(1, 0, int(.12 * SR))[:, None]; p = EP / 'audio' / out; m = master(y, p); print(out, 'LUFS', m['input_i'], 'TP', m['input_tp'], 'LRA', m['input_lra']); import subprocess; subprocess.run([sys.executable, '-m', 'epn.tame', str(p), str(EP / 'audio/_t.m4a')], cwd=EP.parent.parent, check=True); return p
if __name__ == '__main__': mixdown()
