"""The sound of the film: a stomping little dance tune of our own, a tin of paint that grunts, and one chapter with almost nothing at all."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP), str(EP.parent.parent)]
import film as F
from epn.band import *
c1, c2, c3, c4, c5, c6, c7, c8, c9 = F.CH
DM, GM_, A7_, BM = (38, (62, 66, 69, 74)), (43, (62, 67, 71, 74)), (45, (61, 64, 67, 73)), (47, (62, 66, 71, 74))
STYLE['stomp'] = dict(st=.15, n=8, ch=[DM, GM_, DM, A7_, BM, GM_, A7_, DM], mel=[74, 0, 74, 78, 0, 81, 0, 78, 79, 0, 79, 83, 0, 79, 0, 0, 74, 0, 78, 81, 0, 86, 0, 81, 85, 0, 81, 0, 76, 0, 0, 0, 83, 0, 83, 78, 0, 74, 0, 78, 79, 0, 83, 86, 0, 83, 0, 0, 85, 0, 81, 0, 76, 0, 79, 0, 78, 0, 74, 0, 74, 0, 0, 0], b=(0, 3, 4, 6), c=(2, 6), k=(0, 4), s=(2, 6, 7), lead='marimba', cho='keys', pad=0)
STYLE['nursery16'] = dict(st=.21, n=8, ch=[(36, (60, 64, 67, 72)), (41, (60, 65, 69, 72)), (43, (59, 62, 67, 71)), (36, (60, 64, 67, 72))], mel=[72, 0, 76, 0, 79, 0, 76, 0, 77, 0, 81, 0, 79, 77, 76, 0, 74, 0, 77, 0, 79, 0, 83, 0, 84, 0, 79, 76, 72, 0, 0, 0], b=(0, 4), c=(2, 6), k=(0,), s=(4,), lead='ping', cho='marimba', pad=0)      # the Ms Rachel film's tune, for the moment she wins
STYLE['still'] = dict(st=.8, n=4, ch=[(45, (57, 60, 64, 69)), (41, (57, 60, 65, 69)), (36, (55, 60, 64, 67)), (43, (55, 59, 62, 67))], mel=[76, 0, 0, 0, 72, 0, 0, 0, 0, 0, 67, 0, 74, 0, 0, 0], b=(0,), c=(), k=(), s=(), lead='vibes', cho='keys', pad=1)
sfx = library(EP / 'audio/sfx', *[EP.parent / e / 'audio/sfx' for e in ('16-ms-rachel', '15-medieval-rich', '14-medieval-ai', '12-ai-slop', '11-famous-kids', '10-complete-history', '09-mogging', '08-jupiter', '07-huss', '05-drum', '06-santa', '04-brainrot', '03-beavers', '02-samoa', '01-sweden')])
def m1(d):
    c = c1; T = c.T; d.boom(.2, .35); d.play('stomp', .4, c.VID, .75); d.hit('feet', T(0, 'stand') - .1, .12, cut=2.2); d.hit('stamp', T(0, 'stand') - .05, .24); d.play('pop', c.VID, c.DANCES, .5, lead=False); d.rise(T(1, 'six') - .3, .9, .09); [d.hit('pop', x + .12, .18) for x in (c.HUND, c.FIFTY)]; d.play('lounge', c.DANCES, c.HERE, .7); d.hit('tinlid', T(2, 'paint') - .15, .2); d.hit('page', c.WARN + .15, .18); d.play('stomp', c.HERE, c.WONT, .75); d.hit('ding', c.HERE + .2, .14)
    d.play('calm', c.WONT, c.PIG_, .9); d.play('stomp', c.PIG_, c.S.duration - .1, .85); d.hit('oink', c.PIG_ + .45, .2)
def m2(d):
    c = c2; T = c.T; d.play('rag', 0, c.TWO, .65); d.hit('ding', c.SHOP + .2, .12); [d.hit('page', c.CARDS + 1.6 + .14 * i, .1) for i in range(5)]; d.play('swing', c.TWO, c.THREE, .65); d.hit('paintshake', T(1, 'mixed') - .2, .13, cut=2.4); d.hit('pop', c.CUST + .3, .16); d.hit('stamp', T(1, 'job') - .05, .26); d.hit('ding', c.MAY + 1.6, .14); d.play('lounge', c.THREE, c.TIME_, .7); d.hit('flashbulb', T(2, 'camera') - .1, .14); d.hit('roller', c.ABOUT + .2, .16, cut=2.)
    d.play('stomp', c.TIME_, c.S.duration - .1, .7, lead=False); [d.hit('pop', T(3, w) - .1, .18) for w in ('upbeat', 'extremely')]; d.hit('stamp', T(3, 'wall') - .05, .22)
def m3(d):
    c = c3; T = c.T; d.amb('garagenight', 0, c.WORDS, -30); d.play('swing', .1, c.WORDS, .65); d.hit('drumfill', c.DRUMS + .2, .16, cut=1.8); d.amb('theatre', c.WORDS, c.ONE, -33); d.play('calm', c.WORDS, c.ONE, .9); d.play('organ', c.ONE, c.NOTTHAT, .45, lead=False); d.hit('stamp', T(1, 'not') - .05, .26); d.play('lounge', c.NOTTHAT + 1.2, c.ANOTHER, .65); d.play('rag', c.ANOTHER, c.FIVE, .65); a = T(2, 'rained'); [d.hit('pop', a + .11 * i, .1) for i in range(12)]; d.hit('boing', c.CLIMB + .2, .16)
    d.play('lounge', c.FIVE, c.TEXT_, .7); d.hit('ding', c.FIVE + .2, .14); d.drone(c.TEXT_, c.SIX, (50, 57, 62), .05); d.hit('textout', c.TEXT_ + .9, .2); d.play('swing', c.SIX, c.OPEN, .65); d.amb('garagenight', c.SIX, c.AFTER, -31); d.hit('textin', T(5, 'this') - .25, .2); d.play('stomp', c.OPEN, c.S.duration - .1, .8); d.hit('switch', c.OPEN + .3, .18)
def m4(d):
    c = c4; T = c.T; d.play('minuet', 0, c.SO, .65); [d.hit('pop', T(0, w, k) - .1, .14) for w, k in (('travel', 0), ('see', 0), ('talk', 0))]; d.hit('stamp', T(0, 'go') - .15, .24); d.play('stomp', c.SO, c.EIGHT, .75); d.hit('stamp', T(0, 'go', 1) - .05, .24); d.hit('stamp', T(0, 'dropped') - .1, .22); d.hit('stamp', T(0, 'stayed') - .1, .22); d.play('lounge', c.EIGHT, c.CANT, .7); d.hit('vibes', c.ALSO + .2, .13, cut=2.2); d.hit('page', c.SWEAT - .3, .16); d.hit('squeak', T(1, 'marcus') - .1, .12)
    d.drone(c.CANT, c.NINE, (48, 55, 60), .05); d.hit('stamp', T(2, 'trademark') - .05, .2); d.hit('tinlid', c.TINS + .5, .22); d.play('rag', c.NINE, c.TEN, .65); d.hit('textout', c.SENT + .4, .16); d.hit('stamp', T(3, 'electrical') - .1, .22); d.play('swing', c.TEN, c.WAIT, .65); d.hit('pop', c.TEN + 1.2, .14); d.hit('drumfill', c.GER + .3, .15, cut=1.8); d.play('stomp', c.WAIT, c.S.duration - .1, .8); d.hit('oink', c.WAIT + .8, .14)
def m5(d):
    c = c5; T = c.T; d.amb('garagenight', c.MADE, c.DID, -31); d.play('lounge', 0, c.AS, .7); [d.hit('pop', x + .25, .14) for x in (c.DID, c.SONGS)]; d.play('swing', c.AS, c.TWELVE, .6); d.play('stomp', c.TWELVE, c.NUM, .85); d.hit('feet', c.IT + .2, .08, cut=2.4); d.hit('ding', c.THIRT + .2, .14); d.play('pop', c.NUM, c.SOFOR, .5, lead=False); d.rise(T(2, 'overnight') - .7, .7, .1); d.hit('stamp', T(2, 'overnight') - .1, .26); d.play('stomp', c.SOFOR, c.FOURT, .8); a, b = c.SOFOR + 1.2, c.FOURT - .5; [d.hit('pop', a + (b - a) * i / 26, .06) for i in range(26)]
    d.drone(c.FOURT, c.MOST, (45, 52, 57), .06); d.play('minuet', c.MOST, c.TEACH, .6); d.hit('stamp', T(3, 'during') - .05, .26); d.hit('schoolbell', c.TEACH + .1, .12, cut=1.4); d.amb('theatre', c.TEACH, c.CALL, -36); d.play('stomp', c.TEACH + 1., c.SOME, .8); d.hit('stamp', T(4, 'brain') - .05, .24); d.hit('feet', c.CALL + .6, .07, cut=2.2); d.play('calm', c.SOME, c.OWE, .9); d.play('stomp', c.OWE, c.S.duration - .1, .75); d.hit('ding', c.OWE + 1.4, .14)
def m6(d):
    c = c6; T = c.T; d.play('lounge', 0, c.WEB, .7); d.play('minuet', c.WEB, c.QUOTE, .6); [d.hit('pop', T(0, w) - .12, .16) for w in ('catchy', 'kindness', 'silliness')]; d.drone(c.QUOTE, c.SOFAR, (45, 51, 57), .07); d.hit('stamp', T(0, 'mild') - .1, .26); d.play('tarantella', c.SOFAR, c.SIXT, .6); d.hit('lava', c.SOFAR + .3, .14, cut=2.); d.hit('squeak', c.FISH - 1.2, .1); d.hit('boing', c.FISH + .5, .18); d.play('swing', c.SIXT, c.REASON, .65); d.hit('page', c.DAN + .15, .16); d.hit('stamp', T(2, 'hopefully') - .1, .22)
    d.play('stomp', c.REASON, c.SOHED, .7); d.play('lounge', c.SOHED, c.SEVT, .65); d.hit('ding', c.THANK + .15, .18); d.hit('oink', c.THANK + .7, .14); d.amb('woods', c.SEVT, c.INSIDE, -27); d.play('calm', c.SEVT, c.INSIDE, .9); d.hit('drumfill', c.INSIDE + .5, .1, cut=1.4); d.hit('vibes', T(4, 'vibraphone') - .1, .13, cut=2.); d.hit('timpani', T(4, 'timpani') - .2, .14, cut=2.); d.play('minuet', c.INSIDE + 3.2, c.KEPT, .6); d.hit('page', c.SHELF + .2, .14); d.amb('woods', c.KEPT, c.S.duration - .1, -29); d.play('calm', c.KEPT, c.S.duration - .1, .95)
def m7(d):
    c = c7; T = c.T; d.amb('theatre', 0, c.NINET, -33); d.play('stomp', 0, c.NINET, .85); d.rise(c.SEVENTY, .8, .09); d.hit('ding', T(0, 'shows') + .1, .16); d.hit('kidscheer', c.PICT + .9, .07, cut=3.4); d.hit('feet', c.PARENTS - 1.2, .08, cut=2.4); d.play('hall', c.NINET, c.LOST, .7); d.hit('flashbulb', c.NINET + .5, .12); d.drone(c.LOST, c.FILM, (45, 51, 57), .07); d.hit('stamp', T(1, 'lost') - .05, .28); d.hit('toyfail', T(1, 'lost') + .25, .12, cut=1.4); d.play('nursery16', c.FILM, c.FAIR, .7)
    [d.hit('pop', c.SHE + .3 + .2 * i, .16) for i in range(2)]; d.hit('oink', c.FAIR + .9, .14); d.play('rag', c.TWENTY, c.SIX, .65); d.hit('page', T(2, 'picture') - .2, .18); d.hit('lava', T(2, 'caution') - .1, .13, cut=2.); d.hit('stamp', T(2, 'caution') - .05, .22); d.hit('ding', T(2, 'instant') - .1, .14); d.play('lounge', c.SIX, c.SOBY, .7); a = T(3, 'five') - .15; [d.hit('pop', a + .12 * i, .16) for i in range(5)]; d.play('stomp', c.SOBY, c.HOME, .7); [d.hit('ding', T(4, w) - .2, .12) for w in ('book', 'tour', 'streaming')]
    d.amb('woods', c.HOME, c.S.duration - .05, -30)
def m8(d):
    # no effects, no drums, no jokes: one slow tune, and the woods at the very end
    c = c8; T = c.T; d.play('still', 1.2, c.DIED - .6, .8); d.play('still', c.AFTER, c.S.duration - .3, .85); d.amb('woods', c.AFTER, c.S.duration - .05, -31)
def m9(d):
    c = c9; T = c.T; d.amb('woods', 0, c.SO, -31); d.play('still', .2, c.SO - .3, .9); d.play('calm', c.SO, c.TOURP, .95); d.hit('page', c.SECOND + .15, .1); d.hit('ding', T(1, 'more') + .5, .1); d.amb('theatre', c.TOURP, c.THATS, -34); d.play('hall', c.TOURP, c.THATS, .7); d.play('lounge', c.THATS, c.SOME, .7); d.hit('tinlid', c.TINP + .25, .14); d.hit('textin', c.TXT + .25, .14); d.hit('pop', c.BEAR + .3, .14); d.amb('woods', c.BARN_, c.SOME, -30)
    d.hit('schoolbell', c.SOME + .4, .08, cut=1.2); d.play('stomp', T(4, 'pressing') + .3, c.PIGS, .85); d.hit('feet', T(4, 'standing') - .2, .1, cut=2.2); d.play('calm', c.PIGS, c.END, .9); d.hit('oink', T(5, 'sit') + .7, .16); d.play('stomp', c.END + .6, c.S.duration - .5, .9); d.hit('oink', c.END + 9.3, .07)
SILLY = ((3, 'tin', .1),)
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
