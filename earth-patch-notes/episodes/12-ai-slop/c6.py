from common import *
S = Script(EP / 'c6', TAKE, gaps=[.5, .5, .5, .6, .5, .55, .7], lead=.35, tail=.9, maxgap=.2, cast={3: [('script', .5)], 6: [('pub', .5)], 7: [('boss', .5)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
GLA, ADS, WARE, BEAN, ACT, DEC, SCR, REAL, COPS, TAS, NEV, RIV, PUB, TOUR, OFF, GONE, BOSS, STILL = A(0, 'in'), A(0, 'the') , A(1), A(1, 'the', 1), A(2), A(2, 'the', 1), T('script') - .1, A(3), A(3, 'somebody'), A(4), A(4, 'weldborough', 1), A(4, 'it'), A(4, 'and'), A(5), T('pub') - .1, A(6), T('boss') - .1, A(7)
CUTS = [0, GLA, ADS, WARE, BEAN, ACT, DEC, SCR, REAL, COPS, TAS, NEV, RIV, PUB, TOUR, OFF, GONE, BOSS, STILL]
def dream(t): im = lit(B('dream'), (1., 1., 1.), (440, 60, 160, '#ffd9ff', .25 + .06 * math.sin(t * 2))); twinkle(im, t, 60, 30, 600, 200, 14); return im
def ware(t, blue=False): im = lit(B('warehouse'), (.95, .97, 1.), (395, 260, 110, '#e8f0ff', .2)); motes(im, t, 24, '#c8d4ea', 40, 300); return lit(im, (.8, .8, .9), (540, 200, 280, '#3a6aff', 2.2 * (math.sin(t * 9) > 0)), (150, 200, 280, '#ff3a4a', 1.8 * (math.sin(t * 9) <= 0))) if blue else im
def actor(t, talk=False):
    im = B('actor'); im = shake(im, t, (376, 86, 440, 160), 3, 13) if talk else im; d = ImageDraw.Draw(im)
    for k in range(6): g = random.Random(k); q = (t * .3 + g.random()) % 1; x = 370 - 90 * q * g.random() + 14 * math.sin(t * 3 + k); y = mix(200, 340, q); d.polygon([(x, y), (x + 15, y + 3), (x + 12, y + 15), (x - 3, y + 11)], fill='#efe6d6', outline='#6b5a40')
    return lit(im, (.95, .95, 1.), (408, 60, 120, '#ffcf8a', .3 + flick(t)))
def river(t):
    im = B('springs'); src = im.copy(); d = ImageDraw.Draw(im)
    for k in range(40): g = random.Random(k); q = (t * .4 + g.random()) % 1; x = mix(395, 420, q) + (g.random() - .5) * mix(40, 200, q); y = mix(200, 345, q); d.line((x, y, x + 5 + 5 * q, y + 2), fill='#e4f0ff')
    for k, x in enumerate((26, 62, 100, 138, 186, 224, 268, 312)): y = round(1.4 * math.sin(t * (9 + k % 3) + k)); b = (x - 18, 212, x + 18, 330); im.paste(src.crop(b), (b[0] + y, 212), oval(36, 118))
    return im
def pub(t, talk=False): im = lit(B('pub'), (.92, .94, 1.), (150, 200, 90, '#ffb55e', .45 + (.2 * abs(math.sin(t * 12)) if talk else flick(t))), (347, 185, 40, '#ffb55e', .4 + flick(t, 2))); motes(im, t, 18, '#b8c8e8', 80, 260); return im
def scene(t):
    h = hud(); hot = AMBER
    if t < GLA: im = lit(B('rooster'), (.7, .75, .8)); flood(im, t, 130 * ease(t, 0, GLA)); cam = drift(t, 0, GLA, (1.0, 320, 180), (1.1, 320, 190))
    elif t < WARE: im = dream(t); cam = drift(t, GLA, WARE, (1.5, 470, 150), (1.0, 320, 180)); tag(h, 26, 'AS ADVERTISED', 'GLASGOW, FEBRUARY 2024', AMBER)
    elif t < BEAN: im = ware(t); cam = drift(t, WARE, BEAN, (1.0, 320, 180), (1.8, 460, 215)); tag(h, 26, 'AS FOUND', None, CORAL)
    elif t < ACT: im = lit(B('warehouse'), (.45, .47, .6), (320, 200, 140, '#e8f0ff', .5)); a, b = T(1, 'jelly') - .1, T(1, 'half') - .1; d = ImageDraw.Draw(im); [(d.ellipse((190 + 26 * k, 188, 208 + 26 * k, 200), fill=c, outline='#1a1016'), d.line((195 + 26 * k, 191, 199 + 26 * k, 191), fill='#ffffff')) for k, c in enumerate(('#ff5a6a', '#ffd23f', '#6ad86a')) if t > a + .1 * k]; t > b and stand(im, CUP, 400, 232, 2.); cam = (1.2 + .04 * (t - BEAN), 320, 185); tag(h, 26, 'LAND OF CHOCOLATE', 'NO CHOCOLATE', CORAL) if t > b + .5 else None
    elif t < SCR: im = actor(t); cam = drift(t, ACT, DEC, (1.3, 380, 190), (2.2, 400, 150)) if t < DEC else drift(t, DEC, SCR, (2.4, 380, 200), (2.8, 372, 200)); tag(h, 26, '15 PAGES', None, AMBER) if T(2, 'fifteen') - .1 < t < DEC else None
    elif t < REAL:
        im = actor(t, V.on(t, 'script')); cam = drift(t, SCR, REAL, (1.6, 385, 150), (1.9, 397, 132)); hot = PINK; qs = [(T('script', 'applauds') - .7, '(APPLAUDS)'), (T('script', 'laughs') - .5, '(LAUGHS)'), (T('script', 'a') - .1, '(HANDS RAISED)')]; k = max([-1] + [i for i, (a, _) in enumerate(qs) if t > a]); k >= 0 and tag(h, 26, qs[k][1], 'THE AUDIENCE', MINT)
    elif t < COPS: im = ware(t); cam = drift(t, REAL, COPS, (3., 398, 250), (3.2, 398, 250)); tag(h, 26, '(DOES NOT APPLAUD)', 'THE AUDIENCE', CORAL)
    elif t < TAS: im = ware(t, True); cam = drift(t, COPS, TAS, (1.6, 400, 220), (1.2, 340, 190))
    elif t < NEV: im = lit(B('springs'), (.95, .95, 1.), (470, 260, 170, '#ff9ad0', .35)); [steam(im, t + k * 3, 400 + 70 * k, 300) for k in range(3)]; cam = drift(t, TAS, NEV, (1.7, 470, 200), (1.4, 440, 200)); tag(h, 26, 'WELDBOROUGH HOT SPRINGS', 'AS RECOMMENDED', AMBER)
    elif t < PUB: im = river(t); cam = drift(t, NEV, RIV, (1.5, 470, 210), (1.6, 460, 220)) if t < RIV else drift(t, RIV, PUB, (2.3, 460, 270), (2.6, 450, 280)); stamp(h, 460, 80, 'NO SPRINGS', CORAL, t, T(4, 'never') - .1, -6, 'l'); tag(h, 232, 'COLD', None, '#9adcff') if t > T(4, 'cold') - .1 else None
    elif t < TOUR: im = pub(t); cam = drift(t, PUB, TOUR, (1.6, 190, 190), (1.4, 230, 190))
    elif t < OFF: a = T(5, 'so') - .1; im = river(t) if t < a else pub(t); cam = drift(t, TOUR, a, (1.4, 200, 240), (2., 180, 255)) if t < a else drift(t, a, OFF, (2.2, 180, 215), (2.4, 175, 215)); tag(h, 26, '24 VISITORS', None, AMBER) if T(5, 'twenty-four') - .1 < t < a else None
    elif t < GONE: im = pub(t, V.on(t, 'pub')); q = T('pub', "i'll") - .1; cam = drift(t, OFF, q, (2., 330, 190), (1.8, 300, 190)) if t < q else drift(t, q, GONE, (2.6, 170, 240), (2.3, 200, 235)); hot = PINK; tag(h, 26, 'FREE BEER', 'CONDITIONS APPLY', MINT) if t > T('pub', 'beers') - .1 else None
    elif t < BOSS: a = T(6, 'the') - .1; im = pub(t) if t < a else river(t); cam = drift(t, GONE, a, (1.9, 440, 160), (2.2, 460, 140)) if t < a else drift(t, a, BOSS, (1.2, 260, 200), (1.4, 240, 210))
    elif t < STILL: im = river(t); cam = drift(t, BOSS, STILL, (2.6, 190, 240), (2.8, 186, 236)); hot = PINK; tag(h, 26, 'THE TRAVEL COMPANY', None, CORAL)
    else: im = pub(t); bucket(im, 'full', 330, 300, 1.2, t); cam = drift(t, STILL, S.duration, (2.4, 200, 240), (1.4, 240, 200)); tag(h, 26, 'STILL THERE', None, MINT) if t > T(7, 'still') - .1 else None
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
