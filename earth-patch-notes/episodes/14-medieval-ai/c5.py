from common import *
import c4
S = Script(EP / 'c5', TAKE, gaps=[.5, .5, .5, .5, .55, .55], lead=.35, tail=.8, maxgap=.2); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
RIGHT, GOOD, HERE, VEIL, COB, PRIV, BOTH, ROUND, AMAZ, FRIEND, DROWN, BELIEF, NEARLY, KNEW, INFO, PILL, DAY = A(0, 'it', 1), A(1), A(1, "here's"), A(2), A(2, 'so'), A(2, 'and', 1), A(2, 'who'), A(3), A(3, 'she'), A(3, 'so'), A(3, 'and', 1), A(4), A(4, 'the'), A(5), A(5, 'he', 1), A(5, 'one'), A(6)
CUTS = [0, RIGHT, GOOD, HERE, VEIL, COB, BOTH, ROUND, AMAZ, FRIEND, DROWN, BELIEF, NEARLY, KNEW, INFO, PILL, DAY]
def shop(t): return lit(B('cobbler'), (.95, .95, 1.), (80, 105, 60, '#ffb55e', .4 + flick(t)), (450, 75, 60, '#ffb55e', .4 + flick(t, 2)), (603, 245, 50, '#ffb55e', .4 + flick(t, 4)))
def room(t, k=1.):
    im = lit(B('grief'), (.92 * k, .92 * k, 1.), (312, 185, 80, '#ffb55e', .45 + flick(t))); d = ImageDraw.Draw(im)
    for i in range(16): g = random.Random(i); y = 82 + (g.random() * 90 + t * 130) % 90; x = 402 + g.random() * 52; d.line((x, y, x - 1, y + 5), fill='#8fb0e0')
    return im
def two(t, a, b, swap):
    """Two Alices, told apart by their dresses."""
    im = Image.new('RGB', (W, H), '#0c1024'); l = shop(t).crop((150, 90, 330, 330)).resize((240, 320), 0); r = room(t).crop((110, 100, 290, 340)).resize((240, 320), 0); im.paste(l, (64, 20)); im.paste(r, (336, 20)); return im
def scene(t):
    h = hud(); hot = AMBER
    if t < RIGHT: im = c4.queue(t, 'beam'); cam = drift(t, 0, RIGHT, (1.7, 450, 230), (1.9, 470, 235)); img(h, 'DAY TWO')
    elif t < GOOD: im = c4.queue(t, 'talk'); cam = drift(t, RIGHT, GOOD, (2.8, 540, 260), (3.2, 545, 260)); stamp(h, 200, 80, 'CORRECT', MINT, t, T(0, 'right') - .1, -5, 'xl')
    elif t < HERE: im = void(t); phone(im, 'walk' if t < T(1, 'give') - .1 else 'talk', 320, 296, 1.7, t); cam = drift(t, GOOD, HERE, (1.3, 320, 200), (1.45, 320, 205)); tag(h, 26, 'GOOD WITH PEOPLE', None, MINT)
    elif t < VEIL: im = shop(t); cam = drift(t, HERE, VEIL, (1.0, 320, 180), (1.1, 330, 180)); rec(h, 'THE COBBLER', 1382)
    elif t < COB: im = shop(t); cam = drift(t, VEIL, COB, (2.0, 235, 170), (2.3, 240, 165)); tag(h, 26, 'ALICE', None, AMBER) if t > T(2, 'alice') - .1 else None
    elif t < BOTH: im = shop(t); cam = drift(t, COB, BOTH, (1.4, 340, 180), (1.7, 330, 175)); tag(h, 26, 'WILLIAM, COBBLER', None, AMBER) if T(2, 'cobbler') - .1 < t < PRIV + .6 else None; tag(h, 26, 'PRIVATE THINGS', None, CORAL) if t > T(2, 'private') - .1 else None
    elif t < ROUND: im = two(t, 0, 0, 0); cam = drift(t, BOTH, ROUND, (1.0, 320, 180), (1.07, 320, 176)); tag(h, 40, 'ALICE', None, AMBER, 184); tag(h, 40, 'ALSO ALICE', None, MINT, 456); band(h)
    elif t < AMAZ: im = room(t); cam = drift(t, ROUND, AMAZ, (1.0, 320, 180), (1.3, 270, 180)); tag(h, 26, 'THE SECOND ALICE', None, MINT)
    elif t < FRIEND: im = shop(t); cam = drift(t, AMAZ, FRIEND, (2.0, 440, 190), (2.4, 440, 175)); tag(h, 26, 'KNOWS EVERYTHING', 'APPARENTLY', MINT) if t > T(3, 'anything') - .4 else None
    elif t < DROWN: im = shop(t); cam = drift(t, FRIEND, DROWN, (2.4, 440, 175), (2.2, 440, 175)); stamp(h, 320, 66, 'NOT MY FRIEND', AMBER, t, T(3, 'friend') - .2, -3, 'l')
    elif t < BELIEF: im = room(t); q = T(3, 'drowned') - .15; cam = drift(t, DROWN, q, (1.6, 230, 190), (1.8, 240, 210)) if t < q else drift(t, q, BELIEF, (2.4, 275, 290), (2.9, 275, 295)); stamp(h, 320, 66, 'WITHIN A MONTH', CORAL, t, T(3, 'month') - .3, -3, 'l')
    elif t < NEARLY: im = room(t, .8); cam = drift(t, BELIEF, NEARLY, (2.4, 195, 160), (2.6, 195, 155))
    elif t < KNEW: im = room(t, .7); cam = drift(t, NEARLY, KNEW, (1.6, 210, 180), (1.05, 320, 180))
    elif t < INFO: im = lit(B('court'), (.95, .95, 1.)); cam = drift(t, KNEW, INFO, (1.3, 320, 180), (1.6, 320, 185)); stamp(h, 320, 66, 'MAGIC: NONE', CORAL, t, T(5, 'magic') - .1, -3, 'xl')
    elif t < PILL:
        im = sheet(110, 18, 530, 400); text(im, 140, 58, 'HIS METHOD', 'l', '#3a2a1c', 'lm', 0); ImageDraw.Draw(im).line((140, 84, 500, 84), fill='#8a7450', width=2); a, b = T(5, 'private') - .4, T(5, 'confident') - .2; t > a and text(im, 140, 134, "SOMEONE'S SECRETS", 'l', '#7a1f1f', 'lm', 0); t > b and text(im, 140, 188, 'A CONFIDENT VOICE', 'l', '#7a1f1f', 'lm', 0); cam = drift(t, INFO, PILL, (1.0, 320, 180), (1.08, 320, 172))
    elif t < DAY: im = B('pillory'); cam = drift(t, PILL, DAY, (1.9, 375, 165), (2.1, 375, 160)); tag(h, 26, 'ONE HOUR', 'AGAIN', AMBER)
    else: im = c4.queue(t, 'beam'); cam = drift(t, DAY, S.duration, (1.9, 430, 235), (1.3, 380, 210)); im = lit(im, (.75, .78, .95)); img(h, 'DAY THREE')
    if INFO <= t < PILL: band(h)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
