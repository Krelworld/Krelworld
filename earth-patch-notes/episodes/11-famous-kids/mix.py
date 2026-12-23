"""The sound of the film: a piggy-bank waltz between the acts, and a period band for each one."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP), str(EP.parent.parent)]
import film as F
from epn.band import *
c1, c2, c3, c4, c5, c6, c7, c8, c9 = F.CH
sfx = library(EP / 'audio/sfx', *[EP.parent / e / 'audio/sfx' for e in ('10-complete-history', '09-mogging', '08-jupiter', '07-huss', '05-drum', '06-santa', '04-brainrot', '03-beavers', '02-samoa', '01-sweden')])
def m1(d):
    c = c1; T = c.T; d.play('pop', 0, c.TWICE - .1, .9); [d.hit('pop', .2 + .105 * i, .1 + .004 * i) for i in range(24)]; d.boom(T(0, 'channels'), .5); d.rise(T(1, 'four'), .6, .08); d.hit('scratch', c.TWICE - .08, .12); [d.hit('ding', T(2, 'once') - 1.1 + .32 * i, .12) for i in range(3)]; d.play('pop', c.REMOTE, c.NAME - .1, .7); d.hit('glub', T(2, 'sitting') + .1, .14)
    d.amb('theatre', c.NAME, c.BIZ, -34); d.drone(c.NAME, c.BIZ, (38, 45, 53)); d.hit('tuneup', c.BIZ, .12); d.play('piggy', c.BIZ, c.AGE - .1, .9); d.boom(c.AGE, .5); d.boom(c.MONEY, .5); d.hit('close', c.AGE + .1, .14); d.hit('emptied', c.MONEY + .4, .12)
    d.play('piggy', c.PIGGY, c.S.duration - .1, 1.1); d.hit('oink', c.PIGGY + .35, .2); d.hit('coins', T(7, "he'll") + .3, .2)
def m2(d):
    c = c2; T = c.T; d.amb('salon', 0, c.REG, -33); d.play('minuet', 0, c.LIE); d.hit('harpsichord', .1, .1); d.hit('stamp', T(0, 'lie') - .05, .3); d.play('minuet', c.CHECK, c.PLAY, .6, lead=False); d.hit('harpsichord', T(2, 'plays') - .1, .26); d.drone(c.SUS, c.CAT, (38, 45, 53), .06); d.hit('steps', T(3, 'but'), .06)
    d.hit('meow', T('barr', 'cat', end=True) - .02, .32); d.hit('scratch', c.CAT + .02, .08); d.amb('purr', c.FLOOR, c.HORSE, -22); d.hit('gallop', c.HORSE, .34); d.play('minuet', c.HORSE, c.REG, 1.); d.amb('museum', c.REG, c.SALZ, -36); d.play('minuet', c.REG, c.SALZ, .6, drums=False); [d.hit('ding', t, .1) for t in (T(5, 'asked') - .2, T(5, 'asked', 1) - .2, T(5, 'birth') - .1)]
    d.hit('close', c.LOCKED + .2, .3); d.drone(c.SALZ, T(6, 'came') - .2, (38, 45, 50), .08); d.play('minuet', T(6, 'came') - .2, c.ROYAL, .9); d.hit('page', c.ROYAL + .1, .2); d.play('minuet', c.ROYAL, c.SUM, .55, drums=False); d.hit('stamp', T(7, 'been') - .1, .3); d.hit('page', c.SUM + .1, .2); d.boom(T(8, 'nine') - .1, .5); d.hit('stamp', T(8, 'nine') - .1, .28)
    d.play('piggy', c.WRONG, c.S.duration - .3, .7); d.hit('meow', c.S.duration - .75, .2)
def m3(d):
    c = c3; T = c.T; d.amb('riotcrowd', 0, c.HAM, -30); d.play('minuet', 0, c.HAM, .7); d.amb('salon', c.HAM, c.NIGHT, -34); d.boom(T(0, 'hamlet') - .15, .5); d.amb('riotcrowd', c.NIGHT, c.INSIDE, -26); d.play('minuet', c.NIGHT, c.INSIDE, .5, lead=False); d.hit('boots', T(1, 'guards') - .1, .16, cut=1.6); d.hit('fainting', T(1, 'fainted') - .2, .4); d.amb('salon', c.INSIDE, c.TWO, -32); d.play('minuet', c.LADIES, c.TWO, .8)
    d.play('piggy', c.TWO, c.MAN, .9); a = T(2, 'fifty') - .3; [d.hit('coin', a + .09 * i, .08) for i in range(12)]; d.hit('coin', T(2, 'twelve') - .2, .16); d.drone(c.MAN, c.COUGH, (38, 45, 53)); d.hit('cough', T(3, 'coughing', end=True) + .02, .4); d.amb('salon', c.ACTR, c.PAINT, -32); d.boom(T('jordan', 'herod'), .5)
    d.rise(T('north', 'world'), .7, .1); d.boom(T('north', 'world'), .6); d.amb('wind', c.ISLE, c.CAKE, -30); d.hit('whistle', T(6, 'fifteen', end=True), .06); d.amb('theatre', c.GONE, c.S.duration, -36); d.play('calm', c.GONE, c.SKIP, .8); d.play('piggy', c.SKIP, c.S.duration - .3, .7); d.hit('oink', c.S.duration - .6, .12)
def m4(d):
    c = c4; T = c.T; d.amb('fire', 0, c.ASK, -34); d.play('minuet', 0, c.ASK, .55, drums=False); d.amb('salon', c.ASK, c.CRUM, -35); d.boom(T('crum', 'ten'), .4); d.play('minuet', c.FIVE, c.GIN, .7); a = T(1, 'ten') - .1; [d.hit('ding', a + (c.GIN - a) * i / 5, .08 + .012 * i) for i in range(5)]; [d.hit('pop', T(1, w) - .1, .2) for w in ('late', 'gin')]; d.hit('stamp', T(1, 'fiction') - .05, .34)
    d.amb('projector', c.REAL, c.SHOP, -32); d.play('rag', c.REAL, c.FLU - .1); [d.hit('till', T(2, w) - .15, .16) for w in ('peanut', 'whistles', 'dolls')]; d.hit('whistle', T(2, 'whistles') + .35, .08); d.hit('plates', T(3, 'cans') - .1, .16); d.hit('page', c.FLU + .05, .2); p = T('flu', 'pushed'); d.hit('page', p, .34); d.hit('bonk', p + .55, .16)
    d.play('piggy', c.EARN, c.SPENT, 1.); d.hit('coins', c.EARN + .5, .2); d.hit('emptied', T(4, 'spent') - .1, .34); d.boom(T(4, 'spent') - .1, .5); d.drone(c.MUM, c.STEP, (38, 45, 50), .08); [d.hit('coin', c.MUM + .14 * i, .08) for i in range(10)]; d.amb('court', c.STEP, c.LAW, -33); d.hit('gavel', c.STEP + .02, .26); d.hit('gavel', c.SUED + .05, .3); d.hit('coin', T(6, 'hundred') - .1, .16)
    d.play('piggy', c.LAW, c.KNOWN, .8); d.hit('vaultdoor', T(7, 'locked') - .1, .26); [d.hit('pop', T(7, 'fifteen') - .1 + .13 * i, .16) for i in range(3)]; d.play('rag', c.KNOWN, c.STILL, .7); d.hit('stamp', T(8, "can't") + .1, .26); d.play('piggy', c.STILL, c.S.duration - .3, .9); d.hit('oink', c.S.duration - .8, .18)
def m5(d):
    c = c5; T = c.T; d.amb('projector', 0, c.CERT, -34); d.play('swing', 0, c.CERT, .8); d.hit('page', c.CERT + .05, .22); d.hit('typing', T(1, 'altered') - .1, .16, cut=.8); d.hit('stamp', T(1, 'younger') - .3, .3); d.play('swing', c.CERT, c.WRIT, .5, lead=False); d.amb('fire', c.WRIT, c.GREE, -34); d.drone(c.GREE, c.RUM, (38, 45, 53), .06); a = T('greene', 'property') - .1; [d.hit('pop', a + .32 * i, .18) for i in range(8)]
    d.amb('train', c.RUM, c.PRI, -32); d.boom(T(2, 'thirty') - .15, .6); d.hit('gasp', T(2, 'thirty') + .3, .2); d.play('organ', c.PRI, c.NEWS, .8); d.hit('steps', c.PRI + .2, .12); d.hit('page', c.NEWS + .05, .24); d.play('organ', c.NEWS, c.VERD - .2, .5, drums=False); d.boom(T('priest', 'not') - .02, .6); d.hit('stamp', T('priest', 'not') + .25, .3); [d.hit('ding', c.THREE + .45 * i, .12) for i in range(3)]
    d.play('swing', c.THREE, c.SANTA, .6); d.amb('bells', c.SANTA, c.S.duration, -40); d.play('piggy', c.SANTA, c.ASKS, .7); d.hit('ding', T('santa', 'autograph', end=True), .16); d.play('piggy', c.FAIR, c.S.duration - .3, .9)
def m6(d):
    c = c6; T = c.T; d.amb('projector', 0, c.YT, -34); d.play('swing', 0, c.YT - .05, .7); d.hit('switch', c.YT, .3); d.play('pop', c.YT, c.HOWOLD - .1, .9); [d.hit('pop', T(0, w, k) - .1, .24) for w, k in (('child', 1), ('phone', 0), ('box', 0))]; d.boom(c.HOWOLD, .45); d.drone(c.HOWOLD, c.AUD, (38, 45, 53)); d.amb('mallcrowd', c.AUD, c.SAID, -32); d.play('pop', c.SAID, c.BARB, .7); d.hit('stamp', T(2, 'everybody') - .1, .28)
    d.play('lounge', c.BARB, c.RULE, .8); d.boom(T('sales', 'six') - .1, .4); d.play('lounge', c.RULE, c.PAY, .5, lead=False); [d.hit('coin', T(3, 'hundred') - .2 + .11 * i, .09) for i in range(20)]; d.hit('till', T(3, 'dollars') + .1, .24); d.boom(c.REC, .4); d.drone(c.PAY, c.ASK, (41, 48, 53), .06); d.hit('ding', T(4, 'made') - .3, .16); d.play('pop', c.ASK, c.CAT - .2, .5, lead=False); d.hit('meow', c.CAT + 1.75, .26); d.hit('steps', c.CAT, .05)
def m7(d):
    c = c7; T = c.T; d.play('pop', 0, c.FIRST, .9); d.hit('pop', c.FIRST + .2, .24); d.play('piggy', c.FIRST, c.DUB, .7); d.hit('tuneup', c.DUB, .18); d.play('pop', c.DUB, c.ADV, .9); [d.hit('pop', c.NINE + (T(1, 'nine') + .3 - c.NINE) * i / 8, .16) for i in range(9)]; [d.hit('ding', t, .12) for t in (T(1, 'again') - .1, T(1, 'again') + .5)]; d.play('piggy', c.ADV, c.HERE, .9); [d.hit('coins', T(2, w) - .1, .18) for w in ('double', 'triple')]
    d.hit('tuneup', c.HERE + .2, .14); [d.boom(t, .35) for t in (c.ES, c.DE, c.ID)]; [d.hit('tuneup', t, .1) for t in (c.ES, c.DE, c.ID)]; d.hit('emptied', T(3, 'nothing') - .1, .32); d.hit('oink', T(3, 'them', end=True) + .05, .14); d.play('lounge', c.FORB, c.SOLD, .8); [d.hit('till', T(4, w) - .1, .2) for w in ('eighteen', 'twenty-eight')]; d.hit('gavel', T(5, 'sold') - .1, .34); d.boom(T(5, 'sold') - .1, .5); d.play('lounge', c.SOLD, c.ROCK, .6)
    d.amb('applause', c.ROCK, c.SCH, -26); d.play('pop', c.ROCK, c.SCH, 1.); d.hit('bells', c.SCH + .1, .1); d.amb('museum', c.SCH, c.YEAR, -36); d.amb('applause', c.YEAR, c.BILL, -27); d.play('pop', c.YEAR, c.BILL, 1.); a = T(6, 'two') - .1; d.rise(T(6, 'billion'), .9, .1); d.boom(T(6, 'billion'), .5); d.boom(T(6, 'thirty') - .4, .5); d.drone(c.BILL, c.YOURS, (41, 48, 53), .06); d.play('piggy', c.YOURS, c.PROMO, .8); d.hit('fanfare', c.PROMO + .1, .13); d.play('piggy', c.PROMO, c.S.duration - .3, .9); [d.hit('vaultdoor', t, .14, cut=.7) for t in (c.ILL + .1, T(8, 'california') - .1)]; [d.hit('stamp', T(8, 'several') - .2 + .25 * i, .2) for i in range(3)]
def m8(d):
    c = c8; T = c.T; d.amb('mallcrowd', 0, c.MOIST, -27); d.play('pop', 0, c.MOIST - .1, .8); d.hit('pump', T(0, 'moisturiser', end=True) + .02, .34); d.play('lounge', c.BRAND, c.EXP, .8); d.hit('ding', c.BRAND + .2, .1); d.hit('pop', T(1, 'few') - .1, .2); d.amb('mallcrowd', c.FULL, c.NOB, -28); d.play('pop', c.FULL, c.POL, .8); d.hit('stamp', T(2, 'sold') - .05, .3); d.hit('till', T(2, 'sold'), .2); d.drone(c.POL, c.PUT, (38, 45, 53), .07); d.amb('alarm', c.POL, c.PUT, -36); d.hit('switch', T(2, 'shut') - .1, .3)
    d.hit('tannoy', c.MALLV - .75, .24); d.play('lounge', c.NOB, c.OLD, .7); d.hit('pop', T(4, 'thirty') - .2, .2); d.hit('pop', T(4, 'eighty-seven') - .2, .2); d.boom(c.STAD, .35); d.amb('riotcrowd', c.OLD, c.NOW, -26); d.play('minuet', c.OLD, c.NOW, .9); d.amb('mallcrowd', c.NOW, c.S.duration, -29); d.play('pop', c.NOW, c.THINK, .9); d.amb('riotcrowd', c.THINK, c.S.duration, -30); d.drone(c.THINK, c.S.duration, (38, 45, 53), .07)
def m9(d):
    c = c9; T = c.T; d.amb('theatre', 0, c.S.duration, -37); d.drone(0, c.SOME, (41, 48, 53), .07); d.play('piggy', c.SOME, c.BOY, .8); d.hit('coins', c.SOME + .8, .18); d.play('rag', c.BOY, c.OLD, .65); d.boom(c.OLD, .4); d.drone(c.OLD, c.WELL, (38, 45, 53), .07); d.play('minuet', c.WELL, c.PRI, .6); d.play('organ', c.PRI, c.CHILD, .6); d.play('minuet', c.CHILD, c.TELL, .8); d.hit('stamp', T(3, 'child') - .1, .28); d.hit('meow', T(4, 'cat', end=True) + .08, .3)
    e = c.END; d.boom(e, .4); d.play('piggy', e, c.S.duration - .4, 1.1); d.amb('applause', e + .2, e + 4.6, -33, 1.2); d.hit('steps', e + .4, .08); d.hit('oink', e + 2.7, .14); d.hit('meow', e + 5., .12)
def mixdown(voice=True, out='mix.wav'):
    D = F.DUR; B, P, X = Bus(D), Bus(D), Bus(D)
    for m, mod, o in zip((m1, m2, m3, m4, m5, m6, m7, m8, m9), F.CH, F.OFF): m(Desk(mod, o, B, P, X, sfx))
    band = room(B.x, .18) + room(P.x, .4, 2.); band *= curve(D, [(0, .9), (D - 2.5, .9), (D - .05, 0)])
    if voice:
        raw = np.zeros(B.n, np.float32)
        for mod, o in zip(F.CH, F.OFF): t = np.asarray(mod.S.track(), np.float32); t = t if t.ndim == 1 else t[:, 0]; i = int(round(o * SR)); n = min(len(t), B.n - i); raw[i:i + n] += t[:n]
        v = polish(raw, EP / 'audio/_v.wav'); v = np.pad(v, ((0, max(0, B.n - len(v))), (0, 0)))[:B.n]
        for k, n, w in ((1, 'barr', .2), (2, 'jordan', .4), (2, 'north', .3), (3, 'crum', .2), (3, 'step', .5), (4, 'priest', .3), (4, 'santa', .2), (5, 'sales', .25), (7, 'mall', .55), (8, 'sum', .2)):
            T = F.CH[k].T; a, b = int((F.OFF[k] + T(n) - .02) * SR), min(B.n, int((F.OFF[k] + T(n, end=True) + .4) * SR)); v[a:b] = room(v[a:b], w, 1.8)
        dk = duck(v, -8); bed = band * .5 * dk + X.x * dk ** .6; y = v + bed
        lv = lambda q: 20 * np.log10(max(1e-6, float(np.sqrt((q ** 2).mean()))))
        for mod, o, n in zip(F.CH, F.OFF, F.NAMES):                                    # how far the voices sit above everything else, while speaking
            on = np.zeros(B.n, bool)
            for ph in mod.CAPS:
                for w, a, b in ph: on[int((o + a) * SR):int((o + b) * SR)] = True
            print(n, 'voice over bed %.1f dB' % (lv(v[on]) - lv(bed[on])))
    else: y = band + X.x
    y[-int(.15 * SR):] *= np.linspace(1, 0, int(.15 * SR))[:, None]; p = EP / 'audio' / out; m = master(y, p); print(out, 'LUFS', m['input_i'], 'TP', m['input_tp'], 'LRA', m['input_lra']); return p
if __name__ == '__main__': mixdown()
