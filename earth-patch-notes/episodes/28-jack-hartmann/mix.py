"""The sound of the film: a bright bouncing tune of our own, a strummed guitar where a guitar is mentioned, and one chapter with almost nothing at all."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP), str(EP.parent.parent)]
import film as F
from epn.band import *
c1, c2, c3, c4, c5, c6, c7, c8, c9 = F.CH
AM, FSM, DM_, EM_ = (45, (61, 64, 69, 73)), (42, (61, 66, 69, 73)), (38, (62, 66, 69, 74)), (40, (59, 64, 68, 71))
STYLE['snap'] = dict(st=.14, n=8, ch=[AM, FSM, DM_, EM_, AM, FSM, DM_, EM_], mel=[73, 0, 76, 73, 0, 69, 0, 71, 73, 0, 78, 76, 0, 73, 0, 0, 74, 0, 78, 74, 0, 69, 0, 74, 76, 0, 71, 0, 68, 0, 71, 0, 81, 0, 78, 76, 0, 73, 0, 76, 78, 0, 73, 0, 69, 0, 0, 0, 74, 0, 74, 78, 0, 81, 0, 78, 76, 0, 80, 0, 76, 0, 0, 0], b=(0, 3, 4, 6), c=(2, 6), k=(0, 4), s=(2, 6), lead='marimba', cho='keys', pad=0)
STYLE['strut'] = dict(st=.15, n=8, ch=[(43, (59, 62, 67, 71)), (48, (60, 64, 67, 72)), (38, (57, 62, 66, 69)), (43, (59, 62, 67, 71))], mel=[67, 0, 71, 74, 0, 71, 0, 67, 72, 0, 76, 72, 0, 67, 0, 0, 69, 0, 74, 78, 0, 74, 0, 69, 71, 0, 67, 0, 62, 0, 0, 0], b=(0, 3, 4, 7), c=(2, 6), k=(0, 4), s=(2, 6), lead='keys', cho='keys', pad=0)
STYLE['still'] = dict(st=.8, n=4, ch=[(45, (57, 60, 64, 69)), (41, (57, 60, 65, 69)), (36, (55, 60, 64, 67)), (43, (55, 59, 62, 67))], mel=[76, 0, 0, 0, 72, 0, 0, 0, 0, 0, 67, 0, 74, 0, 0, 0], b=(0,), c=(), k=(), s=(), lead='vibes', cho='keys', pad=1)
sfx = library(EP / 'audio/sfx', *[EP.parent / e / 'audio/sfx' for e in ('26-salish', '18-danny-go', '16-ms-rachel', '11-famous-kids', '10-complete-history', '09-mogging', '08-jupiter', '06-santa', '05-drum', '04-brainrot')])
def m1(d):
    c = c1; T = c.T; d.boom(.2, .3); d.play('snap', .3, c.ON, .7); d.hit('kidscheer', 1.2, .05, cut=2.4); d.hit('strum', T(0, 'moustache') - .2, .16); d.play('snap', c.NAME, c.PLAN_, .8); [d.hit('ding', x, .12) for x in (T(1, 'million') + .2, T(1, 'billion') + .2)]; d.hit('stamp', T(1, 'misleading') - .05, .24); [d.hit('page', c.EVERY + .2 + .22 * i, .09) for i in range(8)]; d.play('lounge', c.PLAN_, c.S.duration - .05, .65); d.hit('strum', c.PLAN_ + .5, .14)
def m2(d):
    c = c2; T = c.T; d.play('lounge', .1, c.WRITE, .7); d.hit('scratch', c.CRUSH + .3, .08, cut=.8); d.play('minuet', c.WRITE, c.DUO, .6); [d.hit('pop', T(0, w) - .12, .18) for w in ('write', 'she', 'meet', 'marry')]; d.play('lounge', c.DUO, c.TWO, .7); d.hit('ding', T(0, 'world') - .1, .14); d.amb('woods', c.TWO, c.THREE, -27); d.play('swing', c.TWO, c.WHEN, .55); d.hit('golfhit', c.TWO + 1.6, .22); d.hit('ding', c.NO1 + .5, .14); d.drone(c.WHEN, c.THREE, (45, 52, 57), .05); d.hit('golfhit', c.BETTER - .5, .2); d.hit('stamp', T(1, 'way') - .05, .24)
    d.play('strut', c.THREE, c.POP, .8); d.hit('strum', c.THREE + 1.0, .18); [d.hit('pop', T(2, w) - .15, .15) for w in ('elvis', 'beatles', 'beach', 'fabian', 'frankie', 'man')]; d.hit('strum', c.ALL + .2, .16); d.play('snap', c.POP, c.S.duration - .1, .7); d.hit('pop', c.POP + .1, .16); d.hit('golfhit', T(2, 'the', 6), .16); d.hit('strum', T(2, 'the', 7), .2)
def m3(d):
    c = c3; T = c.T; d.play('minuet', .1, c.THEN, .6); d.hit('page', .9, .14); d.play('lounge', c.THEN, c.NIGHT, .65); d.hit('typing', c.THEN + .4, .08, cut=2.4); d.amb('barroom', c.NIGHT, c.FIVE, -24); d.hit('strum', c.NIGHT + .3, .2); d.play('snap', c.FIVE, c.LISA, .75); d.hit('schoolbell', c.FIVE + .3, .07, cut=1.2); d.hit('stamp', T(1, 'trouble') - .05, .22); d.hit('strum', c.COULD, .2); d.hit('stamp', T(1, 'could', 1) - .05, .2); d.play('calm', c.LISA, c.WHICH, .9)
    d.play('minuet', c.WHICH, c.SIX, .6); d.hit('stamp', T(1, 'better') - .05, .26); d.play('strut', c.SIX, c.FOR, .8); d.hit('ding', T(2, 'fifty') + .2, .14); d.drone(c.FOR, c.SONGS, (45, 52, 57), .06); d.hit('stamp', T(2, 'no') - .05, .22); d.play('lounge', c.SONGS, c.S.duration - .1, .65); d.hit('schoolbell', c.ONE + .5, .06, cut=1.2)
def m4(d):
    c = c4; T = c.T; d.play('lounge', .1, c.NOTH, .65); d.hit('switch', .6, .14); d.drone(c.NOTH, c.ACC, (45, 52, 57), .06); d.hit('stamp', T(0, 'nothing') - .02, .22); d.play('minuet', c.ACC, c.EIGHT, .6); d.hit('page', c.ACC + .3, .14); d.hit('till', c.IT + .2, .14); d.hit('ding', T(0, 'subscribers') + .2, .14); d.hit('pop', T(0, 'youtube', 2) - .1, .16)
    d.play('snap', c.EIGHT, c.NINE, .8); d.hit('kidscheer', c.EIGHT + .9, .05, cut=2.2); d.hit('stamp', T(1, 'teachers') - .05, .22); [d.hit('pop', x, .18) for x in (T(1, 'one') - .2, c.FIVEM + .1, T(1, 'april') + .35)]; [d.hit('ding', x, .12) for x in (T(1, 'thousand') + .2, T(1, 'million', 2) + .1, T(1, 'thousand', 1) + .2)]; d.rise(c.AVG + .2, .9, .07)
    d.play('rag', c.NINE, c.WHEN, .6); d.hit('stamp', T(2, 'very') - .05, .24); d.hit('boing', c.BEC + .1, .12); d.play('lounge', c.WHEN, c.SAYS, .7); [d.hit('pop', T(2, 'class') - .1 + .05 * i, .06) for i in range(20)]; d.hit('stamp', T(2, 'one', 1) - .05, .26); d.hit('page', c.LOCAL + .3, .14); d.rise(c.ARR + .1, .9, .08); d.hit('ding', T(2, 'million') + .1, .14); d.play('calm', c.SAYS, c.S.duration - .1, .9)
def m5(d):
    c = c5; T = c.T; d.play('snap', .1, c.THE, .8); d.hit('switch', .5, .14); n = (c.ONE - c.ON) / 3; [d.hit('pop', c.ON + n * i + .05, .2) for i in range(3)]; d.hit('fanfare', c.ONE + .4, .08, cut=1.8); d.drone(c.THE, c.HIS, (45, 52, 57), .05); d.play('strut', c.HIS, c.TWELVE, .8); d.hit('strum', c.HIS + .2, .18); d.hit('ding', T(1, 'two') - .1, .14); d.hit('plunger', c.CANT + .25, .26); d.hit('strum', T(1, 'but') - .1, .22)
    d.play('lounge', c.TWELVE, c.AT, .7); d.hit('schoolbell', c.TWELVE + .4, .07, cut=1.2); [d.hit('pop', T(2, w) - .15, .15) for w in ('sight', 'parts', 'going')]; d.amb('museum', c.AT, c.WITHIN, -30); d.play('minuet', c.AT, c.WITHIN, .55); d.play('snap', c.WITHIN, c.THIRT, .8); a = T(2, 'five') - .25; [d.hit('pop', a + .13 * i, .16) for i in range(5)]; d.hit('ding', a + .8, .14)
    d.amb('carhum', c.THIRT, c.UNDER, -22); d.play('swing', c.THIRT, c.UNDER, .5); d.hit('page', c.REP + .4, .16); d.play('snap', c.UNDER, c.S.duration - .1, .8); [d.hit('boing' if w == 'over' else 'pop', T(3, w) - .12, .18) for w in ('under', 'over', 'next', 'behind')]
def m6(d):
    c = c6; T = c.T; d.play('strut', .1, c.FIFT, .8); d.hit('strum', T(0, 'the') - .2, .18); d.hit('schoolbell', c.ONE + .3, .06, cut=1.2); [d.hit('pop', c.THEY + .1 + .1 * i, .12) for i in range(5)]; d.hit('oink', c.HIS + .5, .12); d.play('swing', c.FIFT, c.AT, .55); d.amb('gym', c.FIFT, c.AT, -30); d.play('minuet', c.AT, c.DOES, .6); [d.hit('stamp', T(1, w) - .1, .18) for w in ('dermatologist', 'laser', 'no', 'all')]
    d.play('snap', c.DOES, c.SIXT, .8); d.hit('boing', c.HELL, .16); d.amb('theatre', c.SIXT, c.S.duration - .1, -31); d.play('lounge', c.SIXT, c.SEE, .65); d.hit('ding', T(2, 'hundred') + .2, .14); d.play('rag', c.SEE, c.AND, .6); d.hit('kidscheer', c.SEE + .2, .07, cut=2.0); d.drone(c.AND, c.THAT, (43, 50, 55), .07); d.hit('cough', c.AND + 1.2, .1); d.play('snap', c.THAT, c.S.duration - .1, .85); d.hit('strum', c.THAT + .2, .18)
def m7(d):
    c = c7; T = c.T; d.play('lounge', .1, c.SONGS, .65); d.hit('stamp', T(0, 'not') - .05, .22); d.play('pop', c.SONGS, c.GOOD, .7); [d.hit('pop', T(0, w) - .12, .18) for w in ('hip', 'country', 'reggae', 'latin', 'rock')]; d.play('strut', c.GOOD, c.SUBJ, .8); d.hit('strum', c.GOOD, .18); d.play('snap', c.SUBJ, c.COMP, .8); d.hit('xylo', c.SUBJ + .3, .1, cut=1.6)
    d.play('rag', c.COMP, c.BEH, .6); d.hit('stamp', T(1, 'competitive') - .05, .2); [d.hit('pop', T(1, w, k) - .12, .18) for w, k in (('several', 0), ('a', 1), ('and', 0))]; d.hit('oink', T(1, 'headband') + .3, .1); d.play('calm', c.BEH, c.EIGHT, .9); d.hit('page', c.ONE + .3, .14); d.amb('barroom', c.EIGHT, c.AT, -26); d.drone(c.EIGHT, c.AT, (45, 52, 57), .05); d.play('lounge', c.AT, c.AWAY, .65); d.hit('applause', c.AT + 1.6, .04, cut=2.2); d.play('strut', c.AWAY, c.NINE, .75); d.hit('strum', c.NOT + .1, .16)
    d.amb('theatre', c.NINE, c.IN, -31); d.play('lounge', c.NINE, c.IN, .65); d.amb('carhum', c.IN, c.IT, -22); d.play('swing', c.IN, c.IT, .5); d.play('snap', c.IT, c.FAV, .8); d.hit('strum', c.IT + .1, .2); d.hit('kidscheer', c.IT + .7, .06, cut=1.8); d.amb('theatre', c.FAV, c.S.duration - .1, -31); d.play('minuet', c.FAV, c.AND, .6); d.drone(c.AND, c.S.duration - .1, (43, 50, 55), .07); d.hit('pop', c.WED, .18); d.boom(c.OR + .1, .2)
def m8(d):
    # no effects, no drums, no jokes: one slow tune
    c = c8; d.play('still', 1.0, c.S.duration - .3, .8)
def m9(d):
    c = c9; T = c.T; d.play('lounge', .1, c.HAS, .65); d.play('strut', c.HAS, c.SAID, .8); [d.hit('pop', T(0, 'retire', k) - .1, .16) for k in (1, 2)]; d.play('snap', c.SAID, c.P2, .8); [d.hit('ding', x, .13) for x in (T(1, 'million') + .1, T(1, 'billion') + .1)]; d.rise(c.ITN + .1, .9, .08); d.hit('stamp', T(1, 'not') - .05, .24); d.hit('strum', c.CALLS + .2, .18)
    d.play('calm', c.P2, c.SO, .9); d.hit('ding', T(2, 'have') - .05, .14); d.hit('oink', c.JUST + .5, .1); d.play('snap', c.SO, c.S.duration - .5, .85); d.hit('golfhit', c.A1 + .4, .2); d.hit('scratch', c.A2 + .3, .07, cut=.7); d.hit('typing', c.A3 + .2, .07, cut=1.2); d.hit('schoolbell', T(3, 'who', 2), .06, cut=1.2); d.hit('ding', c.IF + .6, .13); d.hit('strum', c.ITM + .3, .22); d.hit('pop', c.P4 + .1, .18); d.hit('oink', T(4, end=True) + .5, .16); d.hit('strum', T(4, end=True) + 1.0, .2)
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
