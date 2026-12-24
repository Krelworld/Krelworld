"""Episode 17 sound: the nursery tune from the long film, a clock for the pause, and one small oink."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.band import *
import film as F
STYLE['nursery'] = dict(st=.21, n=8, ch=[(36, (60, 64, 67, 72)), (41, (60, 65, 69, 72)), (43, (59, 62, 67, 71)), (36, (60, 64, 67, 72))], mel=[72, 0, 76, 0, 79, 0, 76, 0, 77, 0, 81, 0, 79, 77, 76, 0, 74, 0, 77, 0, 79, 0, 83, 0, 84, 0, 79, 76, 72, 0, 0, 0], b=(0, 4), c=(2, 6), k=(0,), s=(4,), lead='ping', cho='marimba', pad=0)
def mixdown(voice=True, out='mix.wav'):
    D = F.S.duration; T = F.T; B, P, X = Bus(D), Bus(D), Bus(D); k = Desk(F, 0, B, P, X, library(*[EP.parent / e / 'audio/sfx' for e in ('16-ms-rachel', '12-ai-slop', '11-famous-kids', '10-complete-history', '09-mogging', '08-jupiter', '06-santa', '05-drum', '04-brainrot')]))
    k.hit('xylo', .05, .14, cut=1.6); k.play('nursery', .2, F.NOSHOW, .8); k.rise(T(1, 'billion') - .1, .8, .09); k.hit('ding', T(1, 'billion'), .14)
    k.drone(F.NOSHOW, F.PIGC, (48, 55, 60), .05); a = T(2, 'pig') - .25; k.hit('boing', a, .16); k.hit('oink', a + .25, .18)
    k.play('rag', F.HB, F.STUDIO, .7); k.hit('stamp', T(3, 'designed') - .05, .26); k.hit('boing', T(3, 'headband', 1) + .05, .16); k.hit('flashbulb', F.VIDS + .15, .12); k.hit('stamp', T(3, "couldn't") - .05, .28)
    k.play('lounge', F.STUDIO, F.ASKS, .75); k.hit('pop', T(4, 'one') - .1, .2); k.play('calm', F.ASKS, F.WAITED - .1, .9); k.hit('ding', T(5, 'question') - .1, .14); k.amb('clock', F.WAITED - .2, F.GAP + .2, -27); k.hit('ding', F.GAP + .05, .2); k.play('nursery', F.GAP + .1, F.EMMY, .8); k.hit('oink', F.GAP + .5, .12)
    k.play('hall', F.EMMY, F.WIN, .8); [k.hit('ding', T(7, 'two') - .2 + .2 * i, .14) for i in range(2)]; k.hit('page', F.PIECE + .1, .2); k.hit('typingpool', T(7, 'potty') - .15, .12, cut=1.5); k.hit('stamp', T(7, 'win') - .05, .3); [k.hit('page', F.PLOTS + .08 * i, .08) for i in range(9)]
    k.play('lounge', F.STEP, F.NOBODY, .75); k.hit('pop', F.SHIRT + .1, .2); k.hit('stamp', T(8, 'explained') - .05, .28); k.hit('ding', F.GOOD + .12, .2); k.hit('oink', F.GOOD + .45, .14); k.play('nursery', F.END - .2, D - .3, .9)
    band = room(B.x, .18) + room(P.x, .35, 1.8); band = band * curve(D, [(0, .9), (D - .5, .9), (D - .02, 0)])
    if voice: v = polish(F.S.track(), EP / 'audio/_v.wav'); v = np.pad(v, ((0, max(0, B.n - len(v))), (0, 0)))[:B.n]; dk = duck(v, -8); y = v + band * .6 * dk + X.x * dk ** .6
    else: y = band + X.x
    y[-int(.12 * SR):] *= np.linspace(1, 0, int(.12 * SR))[:, None]; p = EP / 'audio' / out; m = master(y, p); print(out, 'LUFS', m['input_i'], 'TP', m['input_tp'], 'LRA', m['input_lra']); return p
if __name__ == '__main__': mixdown()
