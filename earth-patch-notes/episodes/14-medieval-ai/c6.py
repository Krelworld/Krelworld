from common import *
S = Script(EP / 'c6', TAKE, gaps=[.5, .55, .5, .4, .6], lead=.35, tail=.8, maxgap=.2, cast={3: [('court', .35)]}); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
ASK, HELP, RULE, FOUR, ROG, ROLL, CLAIM, UNR, BLANK, STRAW, AGREE, TRUM, LED, NECK, FRONT, BACK_, BETTER, WHO, HORSE = A(0, 'and'), A(1), A(1, 'but'), A(1, "you've"), A(2), A(2, 'he'), A(2, 'he', 1), A(2, 'so'), A(2, 'not'), T('court') - .1, A(3), A(4), A(4, 'he'), A(4, 'round'), A(4, 'and', 3), A(4, 'and', 4), A(5), A(5, 'but'), A(5, 'and')
FRONT = A(4, 'urinal') - .8; BACK_ = A(4, 'another') - .25
CUTS = [0, ASK, HELP, RULE, FOUR, ROG, ROLL, CLAIM, UNR, BLANK, STRAW, AGREE, TRUM, LED, NECK, FRONT, BACK_, BETTER, WHO, HORSE]
def sick(t, gold=False):
    im = B('sick')
    if gold: d = ImageDraw.Draw(im); d.line((508, 196, 516, 208, 528, 197), fill='#c9963e'); d.rounded_rectangle((508, 206, 526, 214), 3, fill='#ffd46b', outline='#7a4a10'); twinkle(im, t, 504, 200, 530, 218, 3, size=4)
    return lit(im, (.95, .95, 1.), (118, 120, 70, '#ffb55e', .4 + flick(t)), (442, 180, 60, '#ffb55e', .35 + flick(t, 2)), (618, 200, 50, '#ffb55e', .4 + flick(t, 4)))
def court(t, talk=False): im = B('court'); return lit(im, (.95, .95, 1.), (320, 120, 120, '#ffd9a0', .25))
def parade(t): im = B('parade'); o = Image.new('RGB', (W, H)); o.paste(im, (0, 0)); return o
def scene(t):
    h = hud(); hot = AMBER
    if t < ASK: im = sick(t); cam = drift(t, 0, ASK, (1.6, 480, 190), (1.9, 500, 195)); img(h, 'DAY FOUR')
    elif t < HELP: im = lit(sick(t), (.8, .8, .9), (320, 280, 70, GLOW, .5)); phone(im, 'hmm', 320, 340, .8, t); cam = drift(t, ASK, HELP, (1.6, 380, 240), (1.8, 370, 245))
    elif t < RULE: im = void(t); phone(im, 'beam', 320, 296, 1.7, t); cam = drift(t, HELP, RULE, (1.3, 320, 200), (1.45, 320, 205))
    elif t < FOUR: im = sheet(110, 18, 530, 400); text(im, 140, 58, 'TO PRACTISE MEDICINE', 'l', '#3a2a1c', 'lm', 0); ImageDraw.Draw(im).line((140, 84, 500, 84), fill='#8a7450', width=2); a, b = T(1, 'experienced') - .1, T(1, 'approved') - .1; t > a and text(im, 140, 134, 'EXPERIENCED', 'xl', '#7a1f1f', 'lm', 0); t > b and text(im, 140, 188, 'APPROVED', 'xl', '#7a1f1f', 'lm', 0); cam = drift(t, RULE, FOUR, (1.0, 320, 180), (1.08, 320, 172))
    elif t < ROG: im = lit(B('street'), (.95, .95, 1.)); you(im, 'shrug', 322, 236, .62, t); cam = drift(t, FOUR, ROG, (2.1, 322, 188), (2.4, 322, 184)); tag(h, 26, 'EXPERIENCE: 4 DAYS', None, CORAL)
    elif t < ROLL: im = sick(t); cam = drift(t, ROG, ROLL, (1.0, 320, 180), (1.5, 290, 180)); rec(h, 'ROGER CLERK', 1382)
    elif t < CLAIM: im = sick(t, t > T(2, 'gold') - .1); cam = drift(t, ROLL, CLAIM, (2.0, 500, 200), (3.0, 515, 200)); tag(h, 26, 'OLD PARCHMENT, GOLD CLOTH', '12 PENCE', AMBER)
    elif t < UNR: im = sick(t, True); cam = drift(t, CLAIM, UNR, (2.2, 225, 150), (2.4, 230, 145)); tag(h, 26, '"A GOOD CHARM"', None, AMBER)
    elif t < BLANK: im = court(t); cam = drift(t, UNR, BLANK, (1.2, 320, 180), (2.4, 320, 235))
    elif t < STRAW: im = sheet(150, 60, 490, 270, '#d8c190'); lines(im, t, 176, 104, 470, 12, 13, '#b39a66'); cam = drift(t, BLANK, STRAW, (1.1, 320, 180), (1.3, 320, 175)); stamp(h, 320, 150, 'NO CHARM', CORAL, t, T(2, 'word') - .1, -6, 'xl')
    elif t < AGREE: im = court(t); cam = drift(t, STRAW, AGREE, (1.8, 320, 185), (2.4, 320, 185)); hot = PINK; tag(h, 26, 'JUST AS GOOD: A STRAW', None, AMBER) if t > T('court', 'foot') - .1 else None
    elif t < TRUM: im = court(t); cam = drift(t, AGREE, TRUM, (1.2, 320, 180), (1.1, 320, 180)); stamp(h, 320, 66, 'FAIR ENOUGH', MINT, t, AGREE + .15, -3, 'xl')
    elif t < LED: im = Image.new('RGB', (W, H), '#1c1024'); im = lit(im, (1, 1, 1), (320, 180, 220, '#6a3a1a', .9)); w = 3 * math.sin(t * 9); item(im, TRUMP, 230, 262 + w, 3., 8 * math.sin(t * 9)); item(im, TRUMP.transpose(0), 410, 262 - w, 3., -8 * math.sin(t * 9)); cam = drift(t, TRUM, LED, (1.0, 320, 180), (1.12, 320, 180))
    elif t < NECK: im = parade(t); cam = drift(t, LED, NECK, (1.0, 320, 180), (1.35, 330, 185)); cam = (cam[0], cam[1], cam[2] + 2 * abs(math.sin(t * 5)))
    elif t < FRONT: im = parade(t); cam = drift(t, NECK, FRONT, (2.0, PX, PY), (2.2, PX, PY)); a, b = T(4, 'parchment') - .1, T(4, 'whetstone') - .1; tag(h, 26, 'WHETSTONE' if t > b else 'PARCHMENT', 'FOR HIS LIES' if t > b else None, AMBER) if t > a else None
    elif t < BETTER: im = parade(t); cam = drift(t, FRONT, BETTER, (2.4, PX + 12, PY), (1.7, PX, PY)); n = 2 if t > BACK_ else 1; tag(h, 26, f'URINALS: {n}', None, AMBER)
    elif t < WHO: im = lit(B('street'), (.95, .95, 1.)); phone(im, 'beam', 322, 236, .55, t); cam = drift(t, BETTER, WHO, (2.0, 322, 195), (2.3, 322, 195)); img(h, 'BACK TO YOU')
    elif t < HORSE: im = court(t); cam = drift(t, WHO, HORSE, (1.5, 320, 180), (1.9, 320, 185)); stamp(h, 320, 66, 'APPROVED BY: NOBODY', CORAL, t, T(5, 'answer') - .3, -3, 'l')
    else: im = parade(t); cam = drift(t, HORSE, S.duration, (2.4, PX, PY + 50), (2.0, PX, PY + 30))
    if RULE <= t < FOUR: band(h)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
PX, PY = 345, 165
