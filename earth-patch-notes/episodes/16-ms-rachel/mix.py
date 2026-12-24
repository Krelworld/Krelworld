"""The sound of the film: a bright little nursery tune of our own, a clock for the famous pause, and a pig."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP), str(EP.parent.parent)]
import film as F
from epn.band import *
c1, c2, c3, c4, c5, c6, c7, c8, c9 = F.CH
STYLE['nursery'] = dict(st=.21, n=8, ch=[(36, (60, 64, 67, 72)), (41, (60, 65, 69, 72)), (43, (59, 62, 67, 71)), (36, (60, 64, 67, 72))], mel=[72, 0, 76, 0, 79, 0, 76, 0, 77, 0, 81, 0, 79, 77, 76, 0, 74, 0, 77, 0, 79, 0, 83, 0, 84, 0, 79, 76, 72, 0, 0, 0], b=(0, 4), c=(2, 6), k=(0,), s=(4,), lead='ping', cho='marimba', pad=0)
sfx = library(EP / 'audio/sfx', *[EP.parent / e / 'audio/sfx' for e in ('15-medieval-rich', '14-medieval-ai', '12-ai-slop', '11-famous-kids', '10-complete-history', '09-mogging', '08-jupiter', '07-huss', '05-drum', '06-santa', '04-brainrot', '03-beavers', '02-samoa', '01-sweden')])
def m1(d):
    c = c1; T = c.T; d.boom(.2, .35); d.hit('xylo', .35, .16); d.play('nursery', .4, c.SONGS, .75); d.play('pop', c.SONGS, c.BUSY, .5, lead=False); d.play('lounge', c.BUSY, c.HERE, .7); [d.hit('pop', x + .12, .18) for x in (c.TWO, c.HUSB, c.PUP, c.WHY)]; d.hit('stamp', c.NOT + .25, .28); d.play('nursery', c.HERE, c.S.duration - .1, .8); d.hit('ding', c.HERE + .2, .14); d.hit('oink', T(4, 'pig') + .35, .2)
def m2(d):
    c = c2; T = c.T; d.amb('snow', 0, c.TWO_, -31); d.play('calm', .1, c.TWO_, .9); d.hit('ding', .2, .12); d.play('minuet', c.TWO_, c.THREE, .7); d.amb('theatre', c.THREE, c.FOUR, -33); d.play('hall', c.THREE, c.FOUR, .75); d.hit('applause', c.STAR + .3, .08, cut=2.4); d.hit('ding', c.CAREERS + .3, .14); d.play('nursery', c.FOUR, c.NY, .7); d.hit('flute', T(3, 'flute') - .1, .2, cut=2.2); d.hit('page', c.UNI + .1, .2); d.amb('street', c.NY, c.PLAN, -33); d.play('lounge', c.NY, c.S.duration - .1, .7); d.hit('pop', c.PLAN + .2, .18); d.hit('stamp', c.EVEN + .5, .22)
def m3(d):
    c = c3; T = c.T; d.play('lounge', 0, c.SIX, .7); d.hit('ding', c.ONE + .15, .16); d.hit('ding', c.OTHER + .15, .16); d.hit('pop', c.JURY + .3, .16); d.play('rag', c.SIX, c.SEVEN, .65); d.hit('page', c.CALLED + .1, .2); d.hit('ding', c.FELLOW + .3, .14); d.hit('stamp', c.NOTFOR + .5, .24); d.play('organ', c.SEVEN, c.DATE, .45, lead=False); d.hit('tuning', c.MET + .1, .1, cut=2.); d.amb('dinerrain', c.DATE, c.ROG, -29); d.play('lounge', c.DATE, c.ROG, .6); d.hit('pop', c.TURN + .2, .16)
    d.amb('clock', c.ROG, c.DID, -33); d.play('calm', c.ROG, c.DID, 1.); d.hit('ding', c.CARD + .3, .12); d.play('nursery', c.DID, c.S.duration - .1, .8); d.hit('bells', c.MARR + .1, .12); d.hit('pop', c.CAME + .2, .16)
def m4(d):
    c = c4; T = c.T; d.hit('tuneup', .1, .12, cut=2.4); d.play('swing', .3, c.NINE, .7); d.hit('ding', c.THEN + .3, .12); d.hit('pop', c.UNDER + .2, .16); d.play('pop', c.NINE, c.SOCK_, .5, lead=False); d.hit('stamp', T(1, 'gave') - .1, .22); [d.hit('squeak', x + .15, .16) for x in (c.PUPS, c.ORANGE)]; d.hit('stamp', c.CANT + .5, .24); d.drone(c.SOCK_, c.LIST, (48, 55, 60), .06); d.hit('boing', c.SOCK_ + .15, .18); d.play('rag', c.LIST, c.TEN, .65); [d.hit('pop', x, .16) for x in c.JT]; d.hit('ding', c.WRITTEN + .4, .14)
    d.play('hall', c.TEN, c.VILL, .75); d.hit('sleigh', c.XMAS + .1, .16, cut=2.6); d.boom(c.JAF + .3, .3); d.play('organ', c.VILL, c.CHILD, .45, lead=False); d.play('nursery', c.CHILD, c.S.duration - .1, .7); d.hit('pop', c.CHILD + .3, .14)
def m5(d):
    c = c5; T = c.T; d.play('nursery', 0, c.TWELVE, .75); d.hit('ding', c.LATER + .25, .16); d.hit('page', c.TAUGHT + .1, .16); d.hit('ding', T(0, 'second') - .05, .16); d.hit('oink', c.WAVES + .3, .14); d.amb('clock', c.TWELVE, c.THIRT, -33); d.play('calm', c.TWELVE, c.THIRT, 1.); d.hit('ding', T(2, 'mama') - .05, .16); d.play('pop', c.THIRT, c.COULDNT, .55); [d.hit('pop', T(4, w, k) - .05, .16) for w, k in (('something', 0), ('a', 1), ('somebody', 0), ('and', 0))]; d.hit('stamp', T(4, "couldn't") - .05, .28)
    d.drone(c.COULDNT, c.MADE, (45, 52, 57), .07); d.rise(c.MADE + .3, 1., .1); d.play('nursery', c.MADE + .3, c.S.duration - .1, .85); d.hit('switch', c.MADE + .3, .2)
def m6(d):
    c = c6; T = c.T; d.play('nursery', 0, c.Y2020, .75); d.hit('pop', c.ROOM + .15, .14); d.hit('ding', c.Y2019 + .2, .14); d.drone(c.Y2020, c.STUDIO, (45, 51, 57), .08); d.hit('stamp', T(0, 'nobody') - .05, .28); d.play('lounge', c.STUDIO, c.FIFT, .7); d.hit('pop', T(1, 'one') - .1, .2); d.play('minuet', c.FIFT, c.ASKS, .65); d.hit('flashbulb', c.CAMERA + .1, .14); d.hit('pop', T(2, 'make') - .15, .14); d.play('calm', c.ASKS, c.WAITED - .1, .9); d.hit('ding', T(3, 'question') - .1, .14)
    d.amb('clock', c.WAITED - .2, c.GAP + .2, -27); d.hit('ding', c.GAP + .05, .2); d.play('nursery', c.GAP + .1, c.SIXT, .75); d.hit('oink', c.GAP + .5, .14); [d.hit('pop', x + .15, .16) for x in (c.POINTS, c.COPY)]; d.play('rag', c.SIXT, c.DUNG, .65); d.hit('stamp', T(5, 'designed') - .05, .26); d.hit('boing', T(5, 'headband', 1) + .05, .18); d.hit('flashbulb', c.VIDEOS + .15, .12); d.hit('stamp', T(5, "couldn't") - .05, .28); d.play('nursery', c.DUNG, c.S.duration - .1, .8); d.hit('ding', c.FUN + .4, .14)
def m7(d):
    c = c7; T = c.T; d.play('minuet', 0, c.MAG, .7); d.hit('page', c.RESEARCH + .1, .2); [d.hit('pop', T(0, 'rhythm') - .1 + .3 * i, .12) for i in range(3)]; d.hit('flute', c.PITCH + .1, .14, cut=1.6); d.amb('mallcrowd', c.MAG, c.PURP, -29); d.play('pop', c.MAG, c.PURP, .65); d.play('nursery', c.PURP, c.EIGHTN, .75); d.hit('boing', c.AIMED + .3, .16); d.play('lounge', c.EIGHTN, c.NINET, .7); d.hit('ding', c.NANA + .2, .14); d.hit('page', c.REAL + .1, .16); d.hit('pop', c.TURNS + .2, .14); d.hit('pop', c.SHIRT + .1, .2)
    d.hit('stamp', T(4, 'explained') - .05, .28); d.hit('ding', c.GOOD + .15, .2); d.hit('oink', c.GOOD + .5, .14); d.play('swing', c.NINET, c.EARTH, .65); [d.hit('pop', T(5, w) - .1, .2) for w in ('thirteen', 'twenty-one')]; d.rise(T(5, 'billion') - .1, 1., .1); d.hit('ding', T(5, 'billion'), .18); d.play('calm', c.EARTH, c.TWICE, .9); a = c.EARTH + .3; [d.hit('pop', a + .1 * i, .06) for i in range(22)]; d.play('nursery', c.TWICE, c.S.duration - .1, .8); d.hit('stamp', T(7, 'twice') - .05, .28)
def m8(d):
    c = c8; T = c.T; d.play('lounge', 0, c.HALF, .7); [d.hit('pop', T(0, 'four') - .15 + .13 * i, .16) for i in range(4)]; d.hit('stamp', T(0, 'new') - .05, .28); d.hit('page', c.JOINED + .15, .16); d.hit('till', c.FREE + .5, .12); d.play('swing', c.HALF, c.ANN, .7); d.rise(T(1, 'million') - .05, .9, .09); [d.hit('pop', c.SEVENTH + .12 + .12 * i, .12) for i in range(7)]; d.hit('ding', c.SEVENTH + 1., .16); d.play('nursery', c.ANN, c.TW1, .75); d.play('rag', c.TW1, c.DOLLSAY, .65); d.hit('xylo', T(3, 'doll') - .1, .16, cut=1.8); d.hit('squeak', T(3, 'sings') - .1, .14)
    a = T(3, 'fakes') - .15; [d.hit('boing', a + .22 * i, .12) for i in range(3)]; d.hit('page', c.GUIDE + .1, .2); [d.hit('pop', c.GUIDE + .9 + .7 * i, .16) for i in range(3)]; d.drone(c.DOLLSAY, c.TW2, (47, 53, 58), .07); d.hit('toyfail', T('doll', end=True) - .1, .16, cut=1.6); d.play('piggy', c.TW2, c.TW3, .75); d.hit('vaultdoor', c.TW2 + .2, .1, cut=2.); d.hit('coins', T(4, 'twenty-six') - .2, .11, cut=2.4); d.hit('oink', c.RECK + .9, .14)
    d.play('hall', c.TW3, c.WIN, .75); [d.hit('ding', T(5, 'two') - .2 + .2 * i, .14) for i in range(2)]; d.hit('page', c.PIECE + .1, .2); d.hit('typingpool', T(5, 'potty') - .15, .12, cut=1.5); d.hit('stamp', T(6, 'win') - .05, .3); d.play('lounge', c.WIN + .9, c.KIDS, .6); [d.hit('page', c.PLOTS + .08 * i, .08) for i in range(9)]; d.play('nursery', c.KIDS, c.S.duration - .1, .8); d.hit('ding', c.KIDS + .3, .16); d.hit('ding', c.GLAM + .3, .16); d.hit('applause', c.GLAM + .5, .1, cut=2.2)
def m9(d):
    c = c9; T = c.T; d.play('pop', 0, c.THEN, .55); d.hit('flashbulb', c.MAY + .2, .12); d.hit('coins', c.GIVE + .2, .16, cut=2.4); d.hit('ding', T(0, 'save') - .1, .14); a, b = T(0, 'five') - .3, T(0, 'orders'); [d.hit('pop', a + (b - a) * i / 10, .08) for i in range(10)]; d.hit('till', T(0, 'dollars') - .1, .18); d.play('rag', c.THEN, c.LOSE, .65); a, b = c.THEN + .5, c.LOSE; [d.hit('pop', a + (b - a) * i / 30, .05) for i in range(30)]; d.drone(c.LOSE, c.TW5, (45, 52, 57), .07); d.hit('toyfail', c.LOSE + .5, .1, cut=1.4)
    d.play('nursery', c.TW5, c.SO, .8); d.hit('xylo', c.SEPT + .1, .12, cut=1.8); a, b = c.SONGS, T(2, 'songs'); [d.hit('pop', a + (b - a) * i / 23, .07) for i in range(23)]; d.hit('oink', c.FEB + 1.2, .1); d.play('minuet', c.SO, c.BOY, .65); [d.hit('pop', x + .1, .18) for x in (c.DEG, c.PIT, c.FLAT, c.HB)]; d.amb('clock', c.BOY, c.BILLION, -33); d.play('calm', c.BOY, c.LEAVES, 1.); d.hit('ding', T(4, 'question') - .1, .14); d.rise(T(5, 'billion') - .2, 1., .08); d.amb('clock', c.LEAVES - .2, c.ALLOWED, -28)
    d.play('calm', c.ALLOWED, c.APART, .9); a = T(7, 'pig') - .25; d.hit('boing', a, .18); d.hit('oink', a + .25, .2); e = c.END; d.play('nursery', c.APART + 1.3, c.S.duration - .5, .9); d.hit('oink', e + 9.3, .07)
SILLY = ((3, 'sock', .1), (7, 'doll', .15))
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
