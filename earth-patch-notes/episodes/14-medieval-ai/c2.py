from common import *
S = Script(EP / 'c2', TAKE, gaps=[.45, .45, .6, .5, .5], lead=.35, tail=.8, maxgap=.2, cast={2: [('poet', .35)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); w, p, q = CAPS[-1][-1]; CAPS[-1][-1] = (w, p, q + .3); A = lambda i, w=None, k=0: T(i, w, k) - .16
ITS, HELLO_, CHAU, POET, MET, FOR, NINE, BREAD_, LAW, STOCK, PHON, ORDER, NIGHT, WORTH, SHOW = A(0, "it's"), A(1), A(1, 'geoffrey'), T('poet') - .1, A(2), A(3), A(3, 'nine'), A(3, 'one'), A(4), A(4, 'they'), A(4, 'you', 0), A(5), A(5, 'after'), A(5, 'so'), A(5, "you'd")
CUTS = [0, ITS, HELLO_, CHAU, POET, MET, FOR, NINE, BREAD_, LAW, STOCK, PHON, ORDER, NIGHT, WORTH, SHOW]
from c1 import street
def poet(t, talk=False): im = B('writer'); return lit(im, (.95, .95, 1.), (33, 215, 70, '#ffb55e', .4 + flick(t)), (563, 165, 90, '#ffb55e', .35 + flick(t, 2)))
def door(t, yy=True): im = B('door'); yy and you(im, 'hello', 330, 336, .95, t); im = lit(im, (.92, .92, 1.), (515, 240, 90, '#ffb55e', .35 + flick(t))); return im
LOAF = sliced(BREAD); DARK = lambda s: Image.merge('RGBA', [c.point(lambda v: int(v * .3)) for c in s.split()[:3]] + [s.getchannel('A')])
def scene(t):
    h = hud(); hot = AMBER
    if t < ITS: im = lit(B('street'), (.95, .95, 1.)); phone(im, 'beam', 322, 236, .55, t); cam = drift(t, 0, ITS, (2.0, 322, 195), (2.2, 322, 195))
    elif t < HELLO_: im = street(t); you(im, 'shrug', 322, 236, .62, t); cam = drift(t, ITS, HELLO_, (2.4, 322, 185), (2.6, 322, 180)); tag(h, 26, 'THE PROBLEM', None, CORAL)
    elif t < CHAU:
        im = street(t); you(im, 'hello', 322, 236, .62, t); cam = drift(t, HELLO_, CHAU, (2.2, 322, 185), (1.2, 320, 190)); a, b = T(1, "they're") - .1, T(1, 'so') - .1; tag(h, 26, 'ENGLISH', 'THEM', AMBER, 180) if t > a else None; tag(h, 26, 'ENGLISH', 'YOU', MINT, 460) if t > b else None
    elif t < POET: im = poet(t); cam = drift(t, CHAU, POET, (1.0, 320, 180), (1.5, 400, 180)); tag(h, 26, 'GEOFFREY CHAUCER', 'POET, AND CIVIL SERVANT', AMBER) if t < T(1, "he's") else None
    elif t < MET: im = poet(t); cam = drift(t, POET, MET, (2.1, 410, 180), (2.4, 410, 175)); hot = PINK; tag(h, 26, 'WONDER NYCE AND STRAUNGE', 'HOW HE SPELLED IT', AMBER)
    elif t < FOR: im = street(t); you(im, 'shrug', 322, 236, .62, t); cam = drift(t, MET, FOR, (2.0, 322, 190), (2.3, 322, 185))
    elif t < NINE: im = lit(B('street'), (.62, .66, .85)); you(im, 'walk', 322, 236, .62, t); cam = drift(t, FOR, NINE, (1.6, 322, 190), (1.4, 322, 190))
    elif t < BREAD_: im = lit(B('london'), (.55, .5, .7), (420, 180, 60, '#ff6a3a', .4 + flick(t))); smoke(im, t, 150, 160, 120, 10, (60, 50, 70), .5); cam = drift(t, NINE, BREAD_, (1.3, 380, 170), (1.15, 340, 180)); tag(h, 26, '1381', None, AMBER)
    elif t < LAW: im = Image.new('RGB', (W, H), '#120d18'); im = lit(im, (1, 1, 1), (320, 190, 190, '#4a3020', .8)); d = ImageDraw.Draw(im); d.rectangle((110, 238, 530, 252), fill='#5a3a22', outline='#24140c'); a, b = T(3, 'bread') - .15, T(3, 'cheese') - .15; item(im, LOAF if t > a else DARK(LOAF), 250, 240, 2.6); item(im, CHEESE if t > b else DARK(CHEESE), 370, 240, 2.6); cam = drift(t, BREAD_, LAW, (1.0, 320, 180), (1.1, 320, 185))
    elif t < STOCK: im = sheet(130, 20, 510, 400); text(im, 156, 60, '1388', 'xl', '#3a2a1c', 'lm', 0); lines(im, t, 156, 96, 484, 16); cam = drift(t, LAW, STOCK, (1.0, 320, 180), (1.12, 320, 165)); tag(h, 26, 'LETTER REQUIRED', None, CORAL, 420) if t > T(4, 'letter') - .1 else None
    elif t < PHON: im = lit(B('street'), (.6, .62, .8), (322, 215, 80, '#ffd9a0', .5)); you(im, 'walk', 322, 236, .62, t); cam = drift(t, STOCK, PHON, (1.8, 322, 195), (2.1, 322, 190)); stamp(h, 320, 66, 'THE STOCKS', CORAL, t, T(4, 'stocks') - .1, -4, 'xl')
    elif t < ORDER:
        im = Image.new('RGB', (W, H), '#0c1024'); im = lit(im, (1, 1, 1), (320, 190, 200, '#2a3a7a', .9)); a = T(4, 'you', 1) - .1; item(im, LETTER, 200, 236, 2.4); d = ImageDraw.Draw(im); crossed(d, 130, 130, 270, 250, ease(t, PHON + .7, PHON + 1.1)); t > a and phone(im, 'beam', 440, 262, 1.35, t); cam = (1., 320, 180)
    elif t < NIGHT: im = door(t); cam = drift(t, ORDER, NIGHT, (1.0, 320, 180), (1.35, 430, 215)); a = T(5, 'one') - .1; tag(h, 26, 'ONE NIGHT, ONE DAY', 'ORDER OF 1329', AMBER) if t > a else None
    elif t < WORTH: im = door(t); cam = drift(t, NIGHT, WORTH, (2.3, 540, 235), (2.6, 545, 225)); tag(h, 26, 'NOW IT IS HIS PROBLEM', None, CORAL) if t > T(5, 'answer') - .1 else None
    elif t < SHOW: im = door(t); cam = drift(t, WORTH, SHOW, (1.3, 420, 220), (1.6, 430, 225))
    else: im = B('door'); you(im, 'hold', 330, 336, .95, t); im = lit(im, (.8, .82, .95), (350, 225, 80, GLOW, .7 + .1 * math.sin(t * 8)), (515, 240, 90, '#ffb55e', .35 + flick(t))); cam = drift(t, SHOW, S.duration, (1.7, 380, 235), (2.1, 350, 235))
    if LAW <= t < STOCK: band(h)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
