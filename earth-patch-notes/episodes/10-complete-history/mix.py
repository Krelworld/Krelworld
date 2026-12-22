"""The museum's sound. Every room has its own period band; the hall between them has one theme, which comes back at the end."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path[:0] = [str(EP), str(EP.parent.parent)]
from epn.score import *
import film as F
import c1, c2, c3, c4, c5, c6, c7, c8
MORE = [EP / 'audio/sfx'] + [EP.parent / e / 'audio/sfx' for e in ('09-mogging', '08-jupiter', '07-huss', '05-drum', '06-santa', '04-brainrot', '03-beavers', '02-samoa', '01-sweden')]
def sfx(n, _c={}):
    if n not in _c: _c[n] = read(next(d / f'{n}.wav' for d in MORE if (d / f'{n}.wav').exists()))
    return _c[n]
AM, FM, CM, E7 = (45, (57, 60, 64, 69)), (41, (57, 60, 65, 69)), (48, (55, 60, 64, 67)), (40, (56, 59, 64, 68)); GM, DM, D7 = (43, (55, 59, 62, 67)), (38, (57, 62, 65, 69)), (38, (54, 60, 62, 69)); A7, G7 = (45, (55, 61, 64, 69)), (43, (53, 59, 62, 67))
# step seconds, steps a bar, chords, melody by step, then which steps the bass, chords, kick and shaker play on
STYLE = dict(
    hall=dict(st=.33, n=6, ch=[AM, FM, CM, E7], mel=[81, 0, 76, 0, 72, 0, 77, 0, 76, 0, 72, 0, 79, 0, 76, 0, 72, 74, 76, 0, 71, 0, 68, 0], b=(0,), c=(2, 4), k=(0,), s=(2, 4), lead='vibes', cho='keys', pad=1),
    egypt=dict(st=.3, n=8, ch=[(38, (57, 62, 65, 69)), (38, (58, 62, 67, 70))], mel=[74, 0, 75, 74, 0, 72, 70, 0, 69, 0, 0, 70, 72, 0, 69, 0], b=(0, 3), c=(), k=(0, 6), s=(2, 5), lead='keys', cho='keys', pad=1),
    minuet=dict(st=.235, n=6, ch=[GM, CM, D7, GM], mel=[86, 0, 79, 81, 83, 84, 86, 0, 79, 0, 79, 0, 81, 0, 78, 79, 81, 84, 83, 0, 79, 0, 74, 0], b=(0,), c=(2, 4), k=(), s=(), lead='ping', cho='marimba', pad=0),
    rag=dict(st=.19, n=8, ch=[CM, A7, D7, G7], mel=[76, 0, 79, 84, 0, 79, 76, 0, 73, 0, 76, 81, 0, 76, 73, 0, 74, 0, 78, 81, 0, 78, 74, 0, 71, 74, 77, 0, 74, 71, 67, 0], b=(0, 4), c=(2, 6), k=(), s=(2, 6), lead='marimba', cho='marimba', pad=0),
    swing=dict(st=.165, n=8, ch=[GM, GM, CM, D7], mel=[79, 0, 0, 82, 83, 0, 79, 0, 86, 0, 83, 0, 79, 0, 74, 0, 76, 0, 0, 79, 84, 0, 79, 0, 78, 0, 81, 0, 84, 0, 81, 78], b=(0, 2, 4, 6), c=(2, 6), k=(0, 4), s=(2, 3, 6, 7), lead='vibes', cho='marimba', pad=0),
    lounge=dict(st=.33, n=8, ch=[(41, (57, 60, 64, 67)), (46, (57, 62, 65, 69)), (43, (58, 62, 65, 69)), (36, (58, 62, 64, 69))], mel=[76, 0, 0, 72, 0, 0, 69, 0, 74, 0, 0, 69, 0, 0, 65, 0, 77, 0, 74, 0, 70, 0, 0, 0, 74, 0, 72, 0, 70, 0, 67, 0], b=(0, 3, 4), c=(2, 6), k=(0,), s=(2, 3, 6), lead='vibes', cho='keys', pad=1),
    organ=dict(st=.22, n=8, ch=[(38, (57, 62, 65, 69)), (46, (58, 62, 65, 70)), (43, (58, 62, 67, 70)), (45, (57, 61, 64, 69))], mel=[74, 0, 74, 77, 0, 74, 0, 72, 70, 0, 70, 74, 0, 70, 0, 69, 67, 0, 70, 74, 0, 70, 0, 67, 69, 0, 73, 76, 0, 73, 69, 0], b=(0, 3, 6), c=(), k=(0, 4), s=(2, 6), lead='keys', cho='keys', pad=1),
    tarantella=dict(st=.145, n=6, ch=[AM, AM, E7, E7, E7, E7, AM, AM], mel=[76, 0, 77, 76, 74, 72, 81, 0, 81, 81, 0, 0, 80, 0, 81, 80, 77, 74, 83, 0, 83, 83, 0, 0, 83, 0, 84, 83, 80, 77, 76, 0, 74, 72, 71, 0, 72, 0, 76, 81, 0, 76, 69, 0, 0, 0, 0, 0], b=(0, 3), c=(2, 5), k=(0, 3), s=(1, 2, 4, 5), lead='marimba', cho='marimba', pad=0),
    calm=dict(st=.62, n=4, ch=[CM, AM, FM, G7], mel=[76, 0, 0, 79, 0, 0, 72, 0, 77, 0, 0, 72, 74, 0, 0, 0], b=(0,), c=(), k=(), s=(), lead='vibes', cho='keys', pad=1))
class Desk:
    """One chapter's faders, on the whole film's clock."""
    def __init__(s, mod, off, B, P, X): s.m, s.o, s.B, s.P, s.X = mod, off, B, P, X
    def hit(s, n, t, g, pan=0, cut=None): x = sfx(n); x = shape(x[:int(cut * SR)], .005, .12) if cut else x; s.X.add(s.o + max(0, t), peak(x, g), pan=0)
    def amb(s, n, a, b, db, f=.2): s.X.add(s.o + a, loopto(rmsnorm(sfx(n), db), b - a, f))
    def boom(s, t, g=.45): s.X.add(s.o + t, boom() * g)
    def rise(s, t, d=.8, g=.14): s.X.add(s.o + t - d, np.asarray(riser(d)) * g)
    def drone(s, a, b, notes=(38,), g=.07): [s.P.add(s.o + a, tone('pad', n, b - a), g, (j - (len(notes) - 1) / 2) * .4) for j, n in enumerate(notes)]
    def play(s, style, a, b, soft=1., lead=True, drums=True):
        q = STYLE[style]; st, n = q['st'], q['n']; k = 0
        while a + k * st < b - .22:
            t = s.o + a + k * st; root, up = q['ch'][k // n % len(q['ch'])]; i = k % n; left = b - (a + k * st)
            if i == 0 and q['pad']: [s.P.add(t, tone('pad', m, max(1.3, min(n * st + .3, left + .2))), .034 * soft, (1.5 - j) * .35) for j, m in enumerate(up)]
            if i in q['b']: s.B.add(t, tone('bass', root if i == q['b'][0] else root + 7, max(.3, st * 2)), .19 * soft)
            if i in q['c']: [s.B.add(t, tone(q['cho'], m, .3), .042 * soft, p) for m, p in ((up[1] + 12, .3), (up[3], -.3), (up[2] + 12, 0))]
            m = q['mel'][k % len(q['mel'])]
            if lead and m: s.B.add(t, tone(q['lead'], m, .9), (.075 if q['lead'] != 'ping' else .05) * soft, .12)
            if drums and i in q['k']: s.B.add(t, kick(), .13 * soft)
            if drums and i in q['s']: s.B.add(t, shaker(), .055 * soft)
            k += 1
def m1(d):
    c = c1; T = c.T; d.amb('salon', 0, c.BR, -31); d.amb('fire', 0, c.BR, -34); d.drone(0, c.BUTTER, (38, 45, 53)); d.boom(c.BUTTER, .5); d.hit('drips', c.BUTTER + .1, .3); d.hit('ding', c.FIRE + .9, .1); d.hit('scratch', c.BR - .1, .12)
    d.amb('museum', c.BR, c.EG, -36); d.hit('pop', c.BR + .1, .2); d.hit('gasp', T(2, 'according') - .1, .1); d.rise(c.OPENL); d.boom(c.OPENL, .55); d.play('hall', c.OPENL, c.EG); [d.hit('pop', T(3, w) - .1, .22) for w in ('novels', 'crosswords', 'pinball')]; d.hit('toilet', T(3, 'toilet') - .1, .16, cut=1.6); d.hit('steps', c.X1, .12, cut=1.1); d.hit('ding', c.X1 + 1.1, .12)
    d.amb('fire', c.EG, c.SRC, -34); d.play('egypt', c.EG, c.TIRE); d.hit('ding', T(6, 'wiser'), .1); d.hit('ding', T(6, 'memories'), .1); d.boom(T('king', 'tiresome'), .6); d.hit('stamp', T('king', 'tiresome') - .05, .3); d.amb('night', c.SRC, c.S.duration, -36); d.play('egypt', c.SRC, c.S.duration - .2, .8, drums=False); d.hit('pop', T(8, 'tells') - .15, .26); [d.hit('ding', T(9, w) - .1, .11) for w in ('technology', 'panic', 'source')]
def m2(d):
    c = c2; T = c.T; d.play('hall', 0, c.SAL); d.hit('steps', 0, .12, cut=1.1); d.hit('ding', 1.1, .12); d.amb('salon', c.SAL, c.DOC, -30); d.play('minuet', c.SAL, c.DOC); [d.hit('stamp', T(1, w) - .08, .24) for w in ('lesesucht', 'lesewut', 'leseseuche')]
    d.amb('salon', c.DOC, c.WER, -33); d.play('minuet', c.DOC, c.BUT, .75); d.hit('page', T(2, 'about') - .3, .22); d.hit('stamp', T(2, 'cheerful') - .1, .28); d.hit('drips', c.BUT + .3, .2); d.drone(c.BUT, c.LAN, (38, 50, 53)); d.boom(c.LAN, .5); d.hit('whoosh' if any((x / 'whoosh.wav').exists() for x in MORE) else 'pop', c.LAN, .2)
    d.play('minuet', c.THEO, c.HORSES, .7); d.hit('horsemen', c.HORSES + .1, .3); d.hit('horsemen', T(4, 'fight') - .5, .4); d.play('minuet', c.SAFE, c.WER, .7); d.hit('page', T(5, 'book') - .2, .3)
    d.amb('street', c.WER, c.S.duration, -30); d.play('minuet', c.WER, c.BAN); [d.hit('coin', T(6, w) - .15, .13) for w in ('prints', 'porcelain', 'perfume')]; d.hit('pop', T(6, 'blue') - .1, .2); d.hit('pop', T(6, 'yellow') - .1, .2); d.boom(T(7, 'outfit') - .05, .5); d.hit('stamp', T(7, 'outfit') - .05, .36); d.play('minuet', c.TRO, c.S.duration - .3, .8); d.hit('trombone', T(8, 'had', end=True) - .1, .1)
def m3(d):
    c = c3; T = c.T; d.amb('bicycles', 0, c.WALL, -27); d.play('rag', 0, c.JOL); d.boom(T(1, 'face') - .3, .4); d.play('rag', c.WALL, c.X3, .9); [d.hit('ding', t, .12) for t in (c.WALL + .1, T(2, 'automobile') - .15, T(2, 'bridgitis') - .15)]; d.hit('bonk', T(3, 'brains') - .05, .18)
    d.play('hall', c.X3, c.TRAIN); d.hit('ding', c.X3 + 1.1, .12); d.amb('train', c.TRAIN, c.CRIT, -28); d.play('rag', c.TRAIN, c.CRIT); d.hit('scratch', c.CRIT - .08, .16); [d.hit('typing', T('critic', w) - .05, .2, cut=.7) for w in ('sinful', 'waste', 'utterly', 'futile')]
    d.play('rag', c.WIM, c.SWAN, .8); d.hit('books', T(6, 'taken') - .1, .36); d.hit('stamp', T(6, 'taken') + .05, .26); d.hit('ring', c.ZOO + .1, .2, cut=1.6); d.hit('quack', T(7, 'problem', end=True), .12); d.hit('ring', c.SWAN - .7, .16, cut=.7); d.play('rag', c.KEEP, c.PEN - .3, .7); d.hit('ding', T(9, 'pen') - .06, .14); d.amb('train', c.NYT, c.S.duration, -30); d.play('rag', c.NYT, c.S.duration - .3); a = T(10, 'wordle') - 1.3; [d.hit('pop', a + .22 * i + .14, .2) for i in range(5)]
def m4(d):
    c = c4; T = c.T; d.play('hall', 0, c.BAN); d.hit('ding', 1.1, .12); d.hit('pinball', c.BAN, .13, cut=2.2); d.play('swing', c.BAN, c.HAM); d.boom(T(1, 'banned') - .05, .5); d.hit('stamp', T(1, 'banned') - .05, .3); [d.hit('coin', c.SCH + .5 + .5 * k, .09) for k in range(5)]
    a = T(1, 'sledgehammer') + .15; d.rise(a, .7); d.hit('smash', a, .5); d.boom(a, .5); b = T(1, 'cameras') + .1; [d.hit('flashbulb', b + x, .3) for x in (0, .35, .7, 1.1)]; d.play('swing', c.LEGS, c.LANE - .2); d.hit('clatter' if any((x / 'clatter.wav').exists() for x in MORE) else 'stamp', T(2, 'legs') - .1, .2); d.hit('bonk', T(2, 'piece') + .06, .36)
    d.amb('conveyor', c.YRS, c.LANE, -30); d.drone(c.LANE, c.DID, (43, 50, 58), .08); d.hit('tick', c.LANE + .4, .14); d.hit('ballwin', c.DID - .75, .4); d.hit('pinball', c.DID + .42, .22, cut=1.0)
    d.amb('fire', c.COM, c.S.duration, -26); d.play('egypt', c.COM, c.PLE, .8, lead=False); d.boom(T('pledge', 'try') - .05, .35); d.hit('stamp', T('pledge', 'try') - .05, .26); d.play('swing', c.CHI, c.S.duration - .5, .75); d.hit('whistle', T(6, 'talk') + .25, .1); d.hit('trombone', T(6, 'safety', end=True), .12)
def m5(d):
    c = c5; T = c.T; d.play('hall', 0, c.SP); d.hit('ding', 1.1, .12); d.amb('static', c.SP, c.VAST, -40); d.play('lounge', c.SP, c.VAST - .3); [d.hit('stamp', T(1, w) - .1, .24) for w in ('book', 'magazine', 'newspaper')]; d.hit('tv', c.VAST - .1, .18, cut=.6); d.amb('wind', c.VAST, c.BOOK, -24); d.boom(T('chief', 'vast'), .5)
    d.amb('museum', c.BOOK, c.POND, -36); d.play('lounge', c.BOOK, c.CURE, .7, drums=False); d.hit('ding', T(2, 'book', 1) - .1 if False else c.CURE - .7, .1); d.play('lounge', c.CURE, c.POND, .9); d.hit('ding', T(3, 'cure') - .5, .15); d.hit('steps', c.ALL + .2, .08); d.hit('steps', c.ALL + 3.4, .08)
    d.amb('pond', c.POND, c.AWAY, -27); d.play('calm', c.POND, c.HER); d.hit('squelch' if any((x / 'squelch.wav').exists() for x in MORE) else 'drips', c.POT + 1.2, .18); d.boom(c.HER, .45); d.amb('night', c.AWAY, c.OX, -34); d.drone(c.AWAY, c.OX, (38, 45, 53)); d.hit('close', c.AWAY + .3, .2)
    d.play('swing', c.OX, c.LOOS); d.rise(T(7, 'often'), .9); d.hit('pop', T(7, 'often'), .24); d.hit('fanfare', c.WOTY, .16); d.play('organ', c.LOOS, c.S.duration - .1); d.hit('steps', c.LOOS, .1); d.hit('toilet', T(8, 'toilet') + .1, .14, cut=1.4)
def m6(d):
    c = c6; T = c.T; d.amb('museum', 0, c.CAM_, -34); d.play('organ', 0, c.OURS - .1); d.hit('scratch', c.OURS - .08, .14); d.hit('stamp', T(1, "isn't") + .1, .3); d.hit('toilet', T(1, 'own') - .4, .2, cut=1.2); d.hit('pop', T(1, 'own') + .1, .3)
    d.play('organ', c.EPS, c.SKI); [d.hit('boots', c.WAR + .2 + x, .12, cut=1.2) for x in (0, 1.2, 2.4)]; d.play('organ', c.SKI, c.ADULT, 1.1); d.boom(T(3, 'skibidi') - .06, .5); d.hit('boing', T(3, 'skibidi') - .06, .22); [d.hit('pop', T(3, 'say') - .2 + .12 * i, .14) for i in range(6)]; d.hit('scratch', c.ADULT - .08, .14); d.amb('crickets', c.ADULT, c.CAM_, -34)
    d.play('minuet', c.CAM_, c.DIC - .2, .8); d.hit('page', c.CAM_, .34); d.hit('ding', T(4, 'cool') - .1, .11); d.hit('ding', T(4, 'bad') - .1, .11); d.play('minuet', c.NOTH, c.S.duration - .4, .7); d.hit('page', c.NOTH + .1, .2); d.hit('trombone', T(5, 'there', end=True) - .05, .13)
def m7(d):
    c = c7; T = c.T; d.play('hall', 0, c.AI); d.hit('curtain', c.AI - .15, .22); d.play('tarantella', c.AI, c.CANT, .7, lead=False); d.boom(T(2, 'show') - .1, .4); d.hit('stamp', T(2, 'show') - .1, .32); d.hit('scratch', c.CANT - .08, .12); d.hit('curtain', T(2, 'own') - .35, .26); d.hit('accordion', T(2, 'own', end=True) - .1, .18)
    d.amb('opera', c.OP, c.GIB, -34); [d.hit('stamp', T('opera', w) - .08, .2) for w in ('moka', 'aragosta', 'formaggio')]; d.amb('piazza', c.GIB, c.GAME, -29); d.play('tarantella', c.GIB, c.NONNO, .85); d.boom(T(4, 'swearing') - .1, .4); d.hit('bonk', T(4, 'grammar') - .05, .16); d.hit('hooter', T(4, 'swearing') + .05, .14); d.play('tarantella', c.CARD, c.GAME); d.amb('packets', c.PACKS, c.OUT_, -27); d.hit('coin', T(6, 'million'), .18); [d.hit('ding', T(6, w) - .1, .12) for w in ('phones', 'house', 'into')]
    d.play('swing', c.GAME, c.COURT, 1.); [d.hit('coin', c.GAME + .5 + .9 * k, .08) for k in range(8)]; d.hit('steps', c.GAME + .3, .1); d.hit('steps', c.GAME + 3.6, .1); d.amb('court', c.COURT, c.NEW, -32); d.hit('gavel', c.COURT + .05, .3); d.drone(c.COURT, c.RED, (38, 45)); d.boom(c.RED, .4); d.hit('bells', T('court', 'christmas') - .1, .12); d.play('hall', c.MADE, c.NEW, .8)
    d.amb('hum', c.NEW, c.S.duration, -30); d.drone(c.NEW, T(10, 'never') - .15, (38, 41, 45), .09); d.amb('alarm', T(10, 'attacked') - .1, T(10, 'never') - .15, -30); d.hit('keyring', T(10, 'keys') - .4, .26); d.boom(T(10, 'never') - .1, .4); d.hit('stamp', T(10, 'never') - .1, .32); d.play('swing', T(10, 'millions') - .1, c.S.duration - .2, .8)
def m8(d):
    c = c8; T = c.T; d.amb('museum', 0, c.PLIN, -36); d.play('calm', c.LAB, c.HEADL, 1.); d.hit('pop', c.LAB + .1, .12); d.rise(T(1, 'worse'), .6, .08); [d.hit('ding', t, .1) for t in (T(2, 'videos') - .3, T(2, 'or') - .15)]; [d.hit('stamp', T(3, w) + .25, .26) for w in ('rot', 'nothing')]; d.hit('page', c.HEADL, .3); d.hit('trombone', T(4, 'headline', end=True) - .05, .1)
    d.amb('museum', c.PLIN, c.KING, -30); d.drone(c.PLIN, c.POST, (45, 52, 60), .07); d.play('calm', c.POST, c.WRI, .9); d.boom(c.WRI, .5); d.play('hall', c.WRI, c.KING, .9, drums=False); d.hit('ding', c.WRI + .1, .14); d.amb('fire', c.KING, c.END, -34); d.play('egypt', c.KING, c.PLA, .9); d.play('egypt', c.PLA, c.SULK, .7, drums=False)
    e = c.END; d.amb('museum', e, c.S.duration, -36); d.boom(e, .45); d.play('hall', e, c.S.duration - .6, .95); [d.hit('switch', e + 3 + 1.5 * i, .2) for i in range(4)]; d.hit('steps', e + .3, .1)
def mixdown(voice=True, out='mix.wav'):
    D = F.DUR; B, P, X = Bus(D), Bus(D), Bus(D)
    for m, mod, o in zip((m1, m2, m3, m4, m5, m6, m7, m8), F.CH, F.OFF): m(Desk(mod, o, B, P, X))
    band = room(B.x, .18) + room(P.x, .4, 2.); band *= curve(D, [(0, .9), (F.OFF[7] + c8.END, .85), (F.OFF[7] + c8.END + .5, .9), (D - 2.5, .9), (D - .05, 0)])
    if voice:
        v = np.zeros((B.n, 2), np.float32); raw = np.zeros(B.n, np.float32)
        for mod, o in zip(F.CH, F.OFF): t = np.asarray(mod.S.track(), np.float32); t = t if t.ndim == 1 else t[:, 0]; i = int(round(o * SR)); n = min(len(t), B.n - i); raw[i:i + n] += t[:n]
        v = polish(raw, EP / 'audio/_v.wav'); v = np.pad(v, ((0, max(0, B.n - len(v))), (0, 0)))[:B.n]
        for k, n, w in ((0, 'king', .35), (1, 'lantern', .2), (3, 'pledge', .2), (4, 'chief', .4), (4, 'hermit', .3), (5, 'dict', .3), (6, 'opera', .5), (6, 'court', .5), (7, 'sulk', .3)):
            T = F.CH[k].T; a, b = int((F.OFF[k] + T(n) - .02) * SR), min(B.n, int((F.OFF[k] + T(n, end=True) + .4) * SR)); v[a:b] = room(v[a:b], w, 1.8)
        dk = duck(v, -8); bed = band * .5 * dk + X.x * dk ** .6; y = v + bed
        lv = lambda q: 20 * np.log10(max(1e-6, float(np.sqrt((q ** 2).mean()))))
        for mod, o, n in zip(F.CH, F.OFF, F.NAMES):                                    # how far the narrator sits above everything else, while speaking
            on = np.zeros(B.n, bool)
            for ph in mod.CAPS:
                for w, a, b in ph: on[int((o + a) * SR):int((o + b) * SR)] = True
            print(n, 'voice over bed %.1f dB' % (lv(v[on]) - lv(bed[on])))
    else: y = band + X.x
    y[-int(.15 * SR):] *= np.linspace(1, 0, int(.15 * SR))[:, None]; p = EP / 'audio' / out; m = master(y, p); print(out, 'LUFS', m['input_i'], 'TP', m['input_tp'], 'LRA', m['input_lra']); return p
if __name__ == '__main__': mixdown()
