"""Episode 13 sound: the pop loop from the long film, a coin or two, and one small oink."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.band import *
import film as F
def mixdown(voice=True, out='mix.wav'):
    D = F.S.duration; T = F.T; B, P, X = Bus(D), Bus(D), Bus(D); k = Desk(F, 0, B, P, X, library(*[EP.parent / e / 'audio/sfx' for e in ('11-famous-kids', '10-complete-history', '09-mogging', '08-jupiter', '06-santa', '05-drum', '04-brainrot')]))
    [k.hit('pop', .05 + (T(0, 'channels') - .1) * i / 12, .07 + .008 * i) for i in range(12)]; k.boom(T(0, 'channels') - .05, .3)
    k.play('pop', F.LANG, F.TWICE); k.rise(F.SUBS + .9, .8, .1); k.hit('ding', F.SUBS + 1.1, .12)
    [k.hit('click', T(1, 'once') - .75 + .26 * i, .26) for i in range(3)]; k.amb('tv', F.REMOTE, F.NAME, -36); k.hit('click', T(1, 'remote') - .05, .24)
    k.hit('curtain', F.NAME, .13); k.amb('theatre', F.NAME, F.NINE, -36); k.drone(F.NAME, F.NINE, (43, 50, 59), .045); k.hit('cough', F.NOT + .45, .07) 
    k.play('pop', F.NINE, F.HERE - .05); [k.hit('pop', F.NINE + (T(3, 'nine') + .2 - F.NINE) * i / 8, .1) for i in range(9)]; k.hit('rewind', T(3, 'again') - .2, .07, cut=.6)
    k.hit('coins', T(4, 'double') - .05, .13, cut=1.2); k.hit('till', T(4, 'triple') - .08, .17); k.drone(F.HERE, F.ES, (38, 45), .06); k.rise(F.ES, .8, .1)
    k.play('tarantella', F.ES, F.DE, .8); k.play('organ', F.DE, F.ID, .9); k.play('lounge', F.ID, F.FOUR, 1.1)
    k.hit('oink', T(5, 'nothing') + .1, .12); k.hit('trombone', T(5, end=True) - .15, .1)
    k.play('piggy', F.FORB, F.SOLD); k.hit('coins', T(6, 'eighteen'), .11, cut=1.3); k.hit('coins', T(6, 'twenty-eight'), .15, cut=1.6)
    k.hit('stamp', T(7, 'sold') - .08, .34); k.boom(T(7, 'sold') - .08, .26); k.amb('applause', F.ROCK, F.SCH, -31); k.play('pop', F.ROCK, F.SCH, 1.2); k.hit('scratch', F.SCH - .04, .14); k.hit('page', F.SCH + .3, .16)
    k.play('pop', F.BILL, F.YOURS); k.boom(T(8, 'billion'), .3); k.hit('ding', T(8, 'thirty'), .12)
    k.amb('tv', F.YOURS, F.END, -34); k.hit('oink', F.END - .02, .1); k.play('pop', F.END, D)
    band = room(B.x, .18) + room(P.x, .35, 1.8); band = band * curve(D, [(0, .9), (F.TWICE - .05, .9), (F.TWICE, 0), (F.NAME - .05, 0), (F.NAME, .9), (F.YOURS - .05, .9), (F.YOURS, 0), (F.END - .03, 0), (F.END, .9), (D - .5, .9), (D - .02, 0)])
    if voice:                                                                         # 'two hundred and seventy-five' is said quickly and quietly, so it is lifted
        v = polish(F.S.track(), EP / 'audio/_v.wav'); v = np.pad(v, ((0, max(0, B.n - len(v))), (0, 0)))[:B.n]; g = curve(D, [(0, 1), (T(8, 'two') - .06, 1), (T(8, 'two'), 1.9), (T(8, 'billion') - .04, 1.7), (T(8, 'billion') + .03, 1.1), (T(8, 'times'), 1), (D, 1)]); v = v * g; dk = duck(v, -8) * curve(D, [(0, 1), (T(8, 'more'), 1), (T(8, 'than'), .55), (T(8, 'billion'), .7), (T(8, 'times'), 1), (D, 1)]); y = v + band * .7 * dk + X.x * dk ** .6
    else: y = band + X.x
    y[-int(.12 * SR):] *= np.linspace(1, 0, int(.12 * SR))[:, None]; p = EP / 'audio' / out; m = master(y, p); print(out, 'LUFS', m['input_i'], 'TP', m['input_tp'], 'LRA', m['input_lra']); return p
if __name__ == '__main__': mixdown()
