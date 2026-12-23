from common import *
from c3 import crush
S = Script(EP / 'c8', TAKE, gaps=[.5, .5, .4, .6, .43], keep=[('about', 'eighty-seven')], lead=.4, tail=1., maxgap=.2, cast={4: [('mall', .6)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
MOIST, BRAND, EXP, FULL, GONE, POL, PUT, MALLV, NOB, HIGH, STAD, OLD, NOW, THINK = T(0, 'moisturiser') - .15, A(1), A(1, 'her'), A(2), A(2, 'moisturiser') - .15, A(2, 'her') , A(3), T('mall') - .1, A(4), A(4, 'another'), A(4, 'difference') - .15, A(5), A(5, 'in', 1), A(5, "we've")
CUTS = [0, MOIST, BRAND, EXP, FULL, GONE, POL, PUT, MALLV, NOB, HIGH, STAD, OLD, NOW, THINK]
def mall(t, a=1.): im = bob(B('mall'), t, (60, 200, 580, 356), 26, 2, 11); im = lit(im, (a, a, 1.02 * a), (318, 220, 90, '#9adcff', .35 + .08 * math.sin(t * 4))); return flashes(im, t, (20, 60, 620, 330), 9)
def dots(h, t, a, n, col, x0, y0, w=30):
    d = ImageDraw.Draw(h); m = int(n * ease(t, a, a + .9)); [d.rectangle((x0 + 7 * (i % w), y0 + 8 * (i // w), x0 + 7 * (i % w) + 4, y0 + 8 * (i // w) + 5), fill=col) for i in range(m)]
def scene(t):
    h = hud(); hot = AMBER
    if t < MOIST: im = mall(t); cam = drift(t, 0, MOIST, (1.9, 320, 90), (1.1, 320, 175)); tag(h, 26, 'NEW JERSEY', 'SEPTEMBER 2025', AMBER) if t > T(0, 'september') - .1 else None
    elif t < BRAND: im = mall(t); cam = (3.1 + .1 * (t - MOIST), 318, 238); tag(h, 26, 'MOISTURISER', None, CORAL)
    elif t < EXP: im = lit(B('stage'), (.75, .77, .9), (320, 250, 110, '#bfe8ff', .8)); stand(im, PUMP, 320, 268, 1.6); twinkle(im, t, 270, 150, 370, 260, 8); cam = drift(t, BRAND, EXP, (1.5, 320, 210), (1.8, 320, 215)); a = T(1, 'one') - .1; tag(h, 26, 'SKINCARE LAUNCH', None, AMBER) if t < a else tag(h, 26, 'CO-FOUNDER', 'AGE 15, NOT PICTURED', AMBER)
    elif t < FULL: im = lit(B('mall'), (.8, .8, .9)); cam = drift(t, EXP, FULL, (1.2, 320, 180), (1.3, 320, 180)); a = T(1, 'few') - .1; t > a and (card(h, 200, 62, 440, 126, None, AMBER), text(h, 320, 80, 'EXPECTED', 's', CREAM, outline=0), text(h, 320, 104, 'A FEW THOUSAND', 'l', AMBER, outline=0))
    elif t < GONE: im = mall(t); cam = drift(t, FULL, GONE, (1.4, 320, 220), (1.0, 320, 180)); tag(h, 26, 'FULL', '7 A.M.', CORAL) if t > T(2, 'full') - .1 else tag(h, 26, '7 A.M.', None, AMBER)
    elif t < POL: im = mall(t, .9); cam = drift(t, GONE, POL, (2.2, 318, 240), (2.6, 318, 240)); stamp(h, 480, 110, 'SOLD OUT', CORAL, t, T(2, 'sold') - .05, 7, 'xl')
    elif t < PUT:
        im = mall(t, .85); k = .5 + .5 * math.sin(t * 9); L = Light((.85, .85, .95)); L.pool(90, 300, 170, '#ff3a3a', .5 * k); L.pool(550, 300, 170, '#3a6aff', .5 * (1 - k)); im = L.apply(im); cam = drift(t, POL, PUT, (1.25, 320, 200), (1.45, 320, 210)); a = T(2, 'shut') - .1; tag(h, 26, 'STATE POLICE', 'ACCORDING TO HER FATHER', CORAL) if t < a else tag(h, 26, 'STAGE SHOW', 'SHUT DOWN EARLY', CORAL)
    elif t < NOB: im = mall(t); on = V.on(t, 'mall'); cam = drift(t, PUT, NOB, (1.6, 320, 100), (1.8, 320, 95)); hot = PINK if t > MALLV else AMBER; tag(h, 26, 'THE MALL', None, PINK) if t > MALLV else None
    elif t < OLD:
        im = frost(mall(t), .35); cam = drift(t, NOB, OLD, (1.05, 320, 180), (1.15, 320, 185)); a, b = T(4, 'thirty') - .2, T(4, 'eighty-seven') - .2; card(h, 84, 34, 556, 250, None, AMBER)
        if t > a: text(h, 104, 58, 'ONE REPORT: MORE THAN 30,000', 'm', AMBER, 'lm', 0); dots(h, t, a, 60, AMBER, 104, 72, 60)
        if t > b: text(h, 104, 112, 'ANOTHER REPORT: ABOUT 87,000', 'm', SKY, 'lm', 0); dots(h, t, b, 174, SKY, 104, 126, 60)
        if t > STAD: d = ImageDraw.Draw(h); k = ease(t, STAD, STAD + .5); d.ellipse((236, 172, 236 + 168 * k, 236), fill='#3a4a7c', outline=CREAM, width=2); k > .9 and (d.ellipse((270, 186, 370, 222), fill='#3f8a4a'), d.line((320, 186, 320, 222), fill='#dff0d8'), text(h, 320, 204, 'DIFFERENCE', 's', CREAM))
        elif t > NOB + .4: text(h, 320, 234, 'ONE DOT IS 500 PEOPLE', 's', '#b8c4ea', outline=0)
    elif t < NOW: im = crush(t); cam = drift(t, OLD, NOW, (1.8, 420, 205), (1.9, 430, 205)); tag(h, 26, '1804', 'GUARDS', AMBER)
    elif t < THINK: im = mall(t); cam = drift(t, NOW, THINK, (1.4, 320, 210), (1.5, 320, 210)); tag(h, 26, '2025', 'STATE POLICE', AMBER)
    else:
        l, r = crush(t), mall(t); im = Image.new('RGB', (W, H), INK); im.paste(l.crop((230, 0, 547, 360)), (0, 0)); im.paste(r.crop((160, 0, 477, 360)), (323, 0)); cam = drift(t, THINK, S.duration, (1.0, 320, 180), (1.08, 320, 180)); text(h, 160, 40, '1804', 'big', AMBER); text(h, 480, 40, '2025', 'big', AMBER)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
