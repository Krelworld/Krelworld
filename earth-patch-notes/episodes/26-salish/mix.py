"""The sound of the film: a bright bouncing tune of our own, a mall full of people, a Christmas waltz for the lodge, and one chapter with almost nothing at all."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP), str(EP.parent.parent)]
import film as F
from epn.band import *
c1, c2, c3, c4, c5, c6, c7, c8, c9 = F.CH
AM, FSM, DM_, EM_ = (45, (61, 64, 69, 73)), (42, (61, 66, 69, 73)), (38, (62, 66, 69, 74)), (40, (59, 64, 68, 71))
STYLE['snap'] = dict(st=.14, n=8, ch=[AM, FSM, DM_, EM_, AM, FSM, DM_, EM_], mel=[73, 0, 76, 73, 0, 69, 0, 71, 73, 0, 78, 76, 0, 73, 0, 0, 74, 0, 78, 74, 0, 69, 0, 74, 76, 0, 71, 0, 68, 0, 71, 0, 81, 0, 78, 76, 0, 73, 0, 76, 78, 0, 73, 0, 69, 0, 0, 0, 74, 0, 74, 78, 0, 81, 0, 78, 76, 0, 80, 0, 76, 0, 0, 0], b=(0, 3, 4, 6), c=(2, 6), k=(0, 4), s=(2, 6), lead='marimba', cho='keys', pad=0)
STYLE['lodge'] = dict(st=.2, n=6, ch=[(43, (59, 62, 67, 71)), (40, (59, 64, 67, 71)), (36, (60, 64, 67, 72)), (38, (57, 62, 66, 69))], mel=[74, 0, 71, 74, 0, 79, 76, 0, 71, 0, 67, 0, 72, 0, 76, 79, 0, 76, 74, 0, 69, 0, 66, 0], b=(0, 3), c=(2, 5), k=(), s=(), lead='ping', cho='keys', pad=1)
STYLE['still'] = dict(st=.8, n=4, ch=[(45, (57, 60, 64, 69)), (41, (57, 60, 65, 69)), (36, (55, 60, 64, 67)), (43, (55, 59, 62, 67))], mel=[76, 0, 0, 0, 72, 0, 0, 0, 0, 0, 67, 0, 74, 0, 0, 0], b=(0,), c=(), k=(), s=(), lead='vibes', cho='keys', pad=1)
sfx = library(EP / 'audio/sfx', *[EP.parent / e / 'audio/sfx' for e in ('18-danny-go', '16-ms-rachel', '15-medieval-rich', '14-medieval-ai', '12-ai-slop', '11-famous-kids', '10-complete-history', '09-mogging', '08-jupiter', '07-huss', '05-drum', '06-santa', '04-brainrot', '03-beavers', '02-samoa', '01-sweden')])
def m1(d):
    c = c1; T = c.T; d.boom(.2, .35); d.amb('mallcrowd', 0, c.SEE, -24); d.play('pop', .4, c.SEE, .5, lead=False); d.hit('stamp', T(0, 'full') - .05, .26); d.rise(c.REP - .1, .9, .09); d.hit('pop', c.SEE + .3, .18); d.hit('pump', c.LAUNCH + .5, .2); d.hit('stamp', T(0, 'moisturiser') - .05, .22); d.play('snap', c.NAME, c.MALL_, .8); [d.hit('ding', x + .5, .12) for x in (c.CHAN + 1.6, c.VIEWS + .8, c.OWN)]; [d.hit('page', c.EVERY + .2 + .22 * i, .09) for i in range(8)]
    d.amb('mallcrowd', c.MALL_, c.FIRST, -25); d.play('pop', c.MALL_, c.FIRST, .45, lead=False); d.hit('oink', c.MALL_ + .5, .16); d.amb('drips', c.FIRST, c.S.duration - .05, -27); d.drone(c.FIRST, c.S.duration - .1, (45, 52, 57), .06); d.hit('shutter', c.FIRST + .9, .2)
def m2(d):
    c = c2; T = c.T; d.amb('drips', 0, c.POST, -28); d.play('minuet', .1, c.TWO, .6); d.hit('page', c.POST + .15, .16); d.hit('flashbulb', c.VOGUE + .3, .14); d.hit('ding', c.YALE + .3, .12); d.hit('train', c.RAIL + .1, .12, cut=2.4); d.hit('page', c.DIED + .2, .16); d.amb('drips', c.TWO, c.OWNF, -28); d.play('lounge', c.TWO, c.SO, .7); d.hit('projector', c.OWNF + .2, .1, cut=1.8); [d.hit('flashbulb', c.MOTH + .3 + .5 * i, .1) for i in range(2)]; d.hit('stamp', T(1, 'definitely') - .1, .22)
    d.play('rag', c.SO, c.THREE, .65); d.hit('batcrack', T(1, 'played') - .05, .24); d.hit('applause', c.ACTED + .5, .08, cut=1.6); [d.hit('shutter', c.PHOTO + .5 + .7 * i, .18) for i in range(3)]; [d.hit('page', c.BOOKS + .15 + .3 * i, .14) for i in range(2)]; d.amb('street', c.LEAP_, c.THREE, -27); d.hit('boing', c.LEAP_ + .4, .14); d.play('snap', c.THREE, c.VET, .75); d.amb('street', c.HUD, c.CALLS, -28); d.hit('shutter', c.HUD + .8, .18); [d.hit('pop', T(2, w) - .1, .16) for w in ('prodigy', 'with', 'at')]; d.hit('ding', T(2, 'million') + .1, .14)
    d.play('calm', c.VET, c.S.duration - .1, .9); d.hit('oink', c.SOME + .9, .14)
def m3(d):
    c = c3; T = c.T; d.play('lounge', .1, c.TENM, .7); d.hit('pop', c.EIGHT + .3, .18); d.play('minuet', c.TENM, c.FIVE, .55); d.hit('clock', c.MEANS, .1, cut=3.2); [d.hit('shutter', c.MEANS + .8 + .75 * i, .16) for i in range(4)]; d.hit('stamp', T(0, 'so') - .05, .22); d.play('calm', c.FIVE, c.SIX, .9); [d.hit('pop', T(1, w) - .1, .12) for w in ('i', 'growing', 'and')]; d.hit('ding', c.THOUGHT + 1.2, .12)
    d.amb('street', c.SIX, c.GUESTS, -27); d.play('rag', c.SIX, c.SEVEN, .65); d.hit('boing', c.SIX + .5, .14); d.amb('theatre', c.GUESTS, c.WHO, -32); d.hit('applause', c.WHO + .3, .12, cut=2.6); d.play('snap', c.SEVEN, c.WHY, .8); [d.hit('pop', T(3, w) - .1, .18) for w in ('ten', 'twenty', 'thirty')]; d.rise(c.THISY + .3, .9, .08); d.hit('ding', T(3, 'billion') + .1, .14); d.hit('page', c.DESC + .2, .16); d.hit('stamp', T(3, 'taken') - .05, .2); d.play('calm', c.WHY, c.S.duration - .1, .9)
def m4(d):
    c = c4; T = c.T; d.play('snap', .1, c.NINE, .8); d.amb('woods', c.WILD, c.CAR, -26); d.hit('carhorn', c.CAR + .6, .22); d.hit('boing', T(0, 'twin') - .15, .16); [d.hit('pop', T(0, w) - .1, .18) for w in ('mrbeast', 'paris')]; d.hit('pop', T(0, 'kardashian') - .25, .18); d.play('minuet', c.NINE, c.TIMEW, .6); d.hit('page', c.NINE + .2, .16); [d.hit('stamp', x, .2) for x in (c.R1, c.R2)]
    d.amb('shopnight', c.TIMEW, c.ELEV, -27); d.play('swing', c.TIMEW, c.BEGAN, .55); d.hit('squeak', c.CHAL + .5, .1); d.drone(c.BEGAN, c.MOST, (50, 57, 62), .05); d.hit('clock', c.BEGAN + .2, .12, cut=2.4); d.hit('stamp', T(2, 'nearly') - .05, .24); d.play('swing', c.MOST, c.FIN, .55); [d.hit('shutter', c.MOST + .5 + .45 * i, .14) for i in range(3)]; d.drone(c.FIN, c.HUG, (45, 52, 57), .05); d.play('calm', c.HUG, c.ELEV, .9)
    d.play('lounge', c.ELEV, c.TWELVE, .7); [d.hit('pop', x + .9, .16) for x in (c.ELEV + .4, c.AND_ - .2)]; d.hit('ding', T(3, 'say') - .1, .16); d.play('calm', c.TWELVE, c.ALSO, .9); d.rise(c.TIMES + .2, .8, .07); d.play('snap', c.ALSO, c.S.duration - .1, .7); [d.hit('pop', c.ALSO + .3 + .3 * i, .14) for i in range(3)]
def m5(d):
    c = c5; T = c.T; d.play('snap', .1, c.FOURT, .8); d.hit('pump', .7, .18); a = T(0, 'four') - .15; [d.hit('pop', a + .16 * i, .16) for i in range(4)]; d.hit('schoolbell', c.BOARD + .2, .08, cut=1.2); d.hit('ding', T(0, 'nine') - .1, .14); d.amb('emptied', c.FOURT, c.BY7, -30); d.play('lounge', c.FOURT, c.BY7, .7); d.hit('clock', c.MEANT + .3, .08, cut=2.2); d.hit('page', c.FIRSTH + .2, .14)
    d.amb('mallcrowd', c.BY7, c.OVER, -20); d.play('pop', c.BY7, c.SOLD, .5, lead=False); d.hit('stamp', T(1, 'full') - .08, .28); d.amb('mallcrowd', c.QUE, c.SOLD, -23); [d.hit('ding', x + .9, .12) for x in (c.OVER, c.QUE)]; d.rise(c.SOLD - .2, .8, .09); d.hit('stamp', T(1, 'sold') - .05, .28); d.hit('till', T(1, 'within') - .1, .12); d.drone(c.FIFT, c.ONE, (45, 51, 57), .06); d.amb('mallcrowd', c.FIFT, c.MRB, -27); d.play('hall', c.ONE, c.MRB, .65)
    for a, n in ((c.ONE, 6), (c.COMP, 12), (c.ANOTHER, 12)): [d.hit('pop', a + .3 + .9 * i / n, .05) for i in range(n)]
    d.play('lounge', c.MRB, c.MET, .65); d.amb('mallcrowd', c.MET, c.FATHER, -22); d.play('pop', c.MET, c.BEFORE, .45, lead=False); d.hit('siren', c.BEFORE + .25, .16); d.drone(c.BEFORE, c.FATHER, (43, 50, 55), .06); d.play('calm', c.FATHER, c.COMPQ, .9); d.hit('stamp', T(3, 'scariest') - .2, .2); d.play('snap', c.COMPQ, c.S.duration - .1, .7); d.hit('oink', c.COMPQ + .6, .14); d.amb('mallcrowd', c.ANS, c.S.duration - .1, -27)
def m6(d):
    c = c6; T = c.T; d.amb('theatre', 0, c.IN26, -32); d.play('snap', .1, c.IN26, .8); [d.hit('applause', T(0, 'won', k) - .1, .1, cut=2.2) for k in (0, 1)]; [d.hit('ding', T(0, 'won', k) - .15, .14) for k in (0, 1)]; d.hit('stamp', T(0, 'by') - .05, .24); d.hit('slime', c.SLIME + .25, .22); d.hit('squeal', c.SLIME + 1.2, .1, cut=1.2); d.play('hall', c.IN26, c.SEVT, .65); d.rise(c.IN26 + .6, .9, .07)
    d.amb('garagenight', c.SEVT, c.WHILE, -30); d.play('lounge', c.SEVT, c.EIGHT, .7); d.hit('switch', c.SEVT + .4, .16); d.hit('pop', c.SODOES + .3, .16); [d.hit('flashbulb', c.WHILE + .5 + .6 * i, .12) for i in range(2)]; [d.hit('pop', T(1, w) - .1, .14) for w in ('who', 'meet')]; d.amb('dinerrain', c.EIGHT, c.AUG, -26); d.play('rag', c.EIGHT, c.PLUSH_, .65); d.hit('textin', T(2, 'put') - .1, .2); [d.hit('pop', x + .15, .18) for x in (c.ITS, c.CHIPS_, c.MILK_)]; d.hit('stamp', T(2, "children's") - .05, .22)
    d.play('minuet', c.PLUSH_, c.S.duration - .1, .6); a = T(3, 'ten') - .2; [d.hit('pop', a + .07 * i, .1) for i in range(10)]; d.hit('crinkle', c.YOU + .2, .18); d.hit('crinkle', T(3, 'point') - .5, .16, cut=.6); d.hit('boing', T(3, 'point') - .1, .16)
def m7(d):
    c = c7; T = c.T; d.play('snap', .1, c.RUNS, .8); d.hit('switch', .5, .14); d.play('lounge', c.RUNS, c.SHESAID, .7); d.hit('pop', c.RUNS + .6, .18); [d.hit('pop', T(0, w) - .1, .16) for w in ('scripted', 'unscripted', 'animation', 'things')]; d.hit('till', T(0, 'buy') + .1, .12); d.play('calm', c.SHESAID, c.OLD, .9); d.play('snap', c.OLD, c.THEN, .75); [d.hit('ding', T(1, w) + .1, .14) for w in ('weeks', 'countries')]
    d.amb('fire', c.THEN, c.NOT, -25); d.play('lodge', c.THEN, c.ONE, .8); d.hit('sleigh', c.THEN + .3, .12, cut=2.6); d.hit('pop', c.EIGHT + .3, .14); d.hit('pop', c.PLAY + .4, .14); d.drone(c.ONE, c.HOST, (45, 51, 57), .07); d.hit('stamp', T(2, 'impostor') - .1, .26); d.play('lodge', c.HOST, c.NOT, .8); d.play('calm', c.NOT, c.HEAD, .9); d.hit('oink', c.NOT + .9, .1); d.hit('page', c.HEAD + .2, .18); [d.hit('stamp', T(3, w) - .1, .16) for w in ('parents', 'are', 'to')]; d.play('egypt', c.WEVE, c.S.duration - .1, .6); d.amb('fire', c.WEVE, c.S.duration - .1, -30)
def m8(d):
    # no effects, no drums, no jokes: one slow tune
    c = c8; d.play('still', 1.0, c.S.duration - .3, .8)
def m9(d):
    c = c9; T = c.T; d.play('calm', .2, c.AMB, .9); d.play('snap', c.AMB, c.PUT, .8); d.hit('kidscheer', c.AMB + .4, .06, cut=2.2); d.play('lounge', c.PUT, c.ASKED, .7); d.amb('shopnight', c.ASKED, c.IDONT, -28); d.play('swing', c.ASKED, c.IDONT, .55); d.hit('stamp', T(2, 'there') - .05, .24); d.play('calm', c.IDONT, c.SO, .9)
    d.play('snap', c.SO, c.S.duration - .5, .85); d.hit('oink', c.SO + .3, .12); d.amb('drips', c.GG, c.BRO, -28); d.hit('shutter', c.GG + .5, .18); d.amb('street', c.BRO, c.MALLR, -28); d.hit('shutter', c.BRO + .5, .18); d.amb('mallcrowd', c.MALLR, c.QUE, -22); d.hit('stamp', T(3, 'full') - .05, .2); d.hit('pop', c.QUE + .3, .18); d.hit('pop', T(3, 'with', 2) - .05, .18); d.hit('ding', c.IF + .3, .14); d.hit('pop', T(4, 'fourteen') - .15, .18); d.hit('oink', T(4, end=True) + .9, .16)
SILLY = ()
def mixdown(voice=True, out='mix.wav'):
    D = F.DUR; B, P, X = Bus(D), Bus(D), Bus(D)
    for m, mod, o in zip((m1, m2, m3, m4, m5, m6, m7, m8, m9), F.CH, F.OFF): m(Desk(mod, o, B, P, X, sfx))
    band = room(B.x, .18) + room(P.x, .4, 2.); band *= curve(D, [(0, .9), (D - 2.5, .9), (D - .05, 0)])
    if voice:
        raw = np.zeros(B.n, np.float32)
        for mod, o in zip(F.CH, F.OFF): t = np.asarray(mod.S.track(), np.float32); t = t if t.ndim == 1 else t[:, 0]; i = int(round(o * SR)); n = min(len(t), B.n - i); raw[i:i + n] += t[:n]
        v = polish(raw, EP / 'audio/_v.wav'); v = np.pad(v, ((0, max(0, B.n - len(v))), (0, 0)))[:B.n]
        for k, n, w in SILLY:
            T = F.CH[k].T; a, b = int((F.OFF[k] + T(n) - .02) * SR), min(B.n, int((F.OFF[k] + T(n, end=True) + .4) * SR)); v[a:b] = room(v[a:b], w, 1.8)
        dk = duck(v, -8); bed = band * .5 * dk + X.x * dk ** .6; y = v + bed
        lv = lambda q: 20 * np.log10(max(1e-6, float(np.sqrt((q ** 2).mean()))))
        for mod, o, n in zip(F.CH, F.OFF, F.NAMES):                                    # how far the voices sit above everything else, while speaking
            on = np.zeros(B.n, bool)
            for ph in mod.CAPS:
                for w, a, b in ph: on[int((o + a) * SR):int((o + b) * SR)] = True
            print(n, 'voice over bed %.1f dB' % (lv(v[on]) - lv(bed[on])))
    else: y = band + X.x
    y[-int(.15 * SR):] *= np.linspace(1, 0, int(.15 * SR))[:, None]; p = EP / 'audio' / out; m = master(y, p); print(out, 'LUFS', m['input_i'], 'TP', m['input_tp'], 'LRA', m['input_lra']); import subprocess; subprocess.run([sys.executable, '-m', 'epn.tame', str(p), str(EP / 'audio/_t.m4a')], cwd=EP.parent.parent, check=True); return p          # AAC can overshoot a clean mix by a decibel: epn/tame.py dips those few peaks
if __name__ == '__main__': mixdown()
