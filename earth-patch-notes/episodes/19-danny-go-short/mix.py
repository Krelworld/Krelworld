"""Episode 19 sound: the stomping tune from the long film, a paint shaker and a pig."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.band import *
import film as F
DM, GM_, A7_, BM = (38, (62, 66, 69, 74)), (43, (62, 67, 71, 74)), (45, (61, 64, 67, 73)), (47, (62, 66, 71, 74))
STYLE['stomp'] = dict(st=.15, n=8, ch=[DM, GM_, DM, A7_, BM, GM_, A7_, DM], mel=[74, 0, 74, 78, 0, 81, 0, 78, 79, 0, 79, 83, 0, 79, 0, 0, 74, 0, 78, 81, 0, 86, 0, 81, 85, 0, 81, 0, 76, 0, 0, 0, 83, 0, 83, 78, 0, 74, 0, 78, 79, 0, 83, 86, 0, 83, 0, 0, 85, 0, 81, 0, 76, 0, 79, 0, 78, 0, 74, 0, 74, 0, 0, 0], b=(0, 3, 4, 6), c=(2, 6), k=(0, 4), s=(2, 6, 7), lead='marimba', cho='keys', pad=0)
def mixdown(voice=True, out='mix.wav'):
    D = F.S.duration; T = F.T; B, P, X = Bus(D), Bus(D), Bus(D); k = Desk(F, 0, B, P, X, library(*[EP.parent / e / 'audio/sfx' for e in ('18-danny-go', '16-ms-rachel', '12-ai-slop', '11-famous-kids', '10-complete-history', '09-mogging', '08-jupiter', '06-santa', '05-drum', '04-brainrot')]))
    k.play('stomp', .1, F.NAME, .8); k.hit('feet', T(0, 'stand') - .1, .12, cut=2.); k.hit('stamp', T(0, 'stand') - .05, .24); k.rise(T(1, 'billion') - .1, .8, .09); k.hit('ding', T(1, 'billion'), .14)
    k.play('rag', F.NAME, F.MIX, .7); k.hit('ding', F.STUD + .2, .12); [k.hit('page', T(2, 'business') - .2 + .2 * i, .1) for i in range(5)]
    k.play('swing', F.MIX, F.BOSS, .7); k.hit('paintshake', T(3, 'mixed') - .2, .13, cut=2.2); k.hit('pop', F.CUST + .3, .16); k.hit('stamp', T(3, 'job') - .05, .28); k.hit('ding', T(3, 'worked') + .1, .16)
    k.play('lounge', F.BOSS, F.TIME_, .75); k.hit('flashbulb', T(4, 'camera') - .1, .14); k.hit('roller', F.ABOUT + .2, .16, cut=2.); k.hit('ding', F.STILL + .3, .12)
    k.play('stomp', F.TIME_, D - .3, .75); [k.hit('pop', T(5, w) - .1, .18) for w in ('upbeat', 'extremely')]; k.hit('stamp', T(5, 'about') - .05, .24); k.hit('oink', F.END + .5, .12)
    band = room(B.x, .18) + room(P.x, .35, 1.8); band = band * curve(D, [(0, .9), (D - .5, .9), (D - .02, 0)])
    if voice: v = polish(F.S.track(), EP / 'audio/_v.wav'); v = np.pad(v, ((0, max(0, B.n - len(v))), (0, 0)))[:B.n]; dk = duck(v, -8); y = v + band * .6 * dk + X.x * dk ** .6
    else: y = band + X.x
    y[-int(.12 * SR):] *= np.linspace(1, 0, int(.12 * SR))[:, None]; p = EP / 'audio' / out; m = master(y, p); print(out, 'LUFS', m['input_i'], 'TP', m['input_tp'], 'LRA', m['input_lra']); import subprocess; subprocess.run([sys.executable, '-m', 'epn.tame', str(p), str(EP / 'audio/_t.m4a')], cwd=EP.parent.parent, check=True); return p
if __name__ == '__main__': mixdown()
