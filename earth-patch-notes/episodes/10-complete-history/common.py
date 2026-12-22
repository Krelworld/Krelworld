"""Shared set pieces for the museum: the hall, the brain, the plinths, and drawing helpers. World is 640x360."""
import os, sys; os.environ['EPN_WIDE'] = '1'
from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.silly import *
R = str(EP / 'assets/raw') + '/'; OLD = EP.parent; TAU = 2 * math.pi; CAPY = 322; TAKE = 11

def pieces(path, n, box=None):
    """Split a sprite sheet into its n separate drawings, left to right."""
    im = cut(path, box); a = np.array(im)[..., 3]; k, lab, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(a, np.ones((3, 3), np.uint8)), connectivity=8)
    big = sorted(sorted(range(1, k), key=lambda i: -st[i][4])[:n], key=lambda i: st[i][0]); owner = {i: i for i in big}
    for i in range(1, k):
        if i not in owner: owner[i] = min(big, key=lambda b: abs(st[b][0] + st[b][2] / 2 - st[i][0] - st[i][2] / 2))
    out = []
    for b in big:
        m = np.isin(lab, [i for i, o in owner.items() if o == b]) & (a > 0); s = np.array(im); s[~m] = 0; s = Image.fromarray(s); out.append(s.crop(s.getbbox()))
    return out
B = lambda n: back(R + n + '_00.png').copy()
LOOK, WALK, GASP, PROUD = pieces(R + 'brain_a_00.png', 4); READ, PUZZLE, HYPNO, SHRUG = pieces(R + 'brain_b_00.png', 4)
PHONE, JOY, BEHIND, WRITE = pieces(R + 'brain_c_00.png', 4); WERTHER, CYCLE, THIEF, SLEEPY = pieces(R + 'brain_d_00.png', 4)
SCROLL, NOVEL, GRID, PINBALL = pieces(R + 'things_a_00.png', 4); TV, LOO, PACK, MOBILE = pieces(R + 'things_b_00.png', 4)
def biggest(s):
    a = np.array(s); _, lab, st, _ = cv2.connectedComponentsWithStats((a[..., 3] > 0).astype(np.uint8), connectivity=8); a[lab != 1 + st[1:, 4].argmax()] = 0; s = Image.fromarray(a); return s.crop(s.getbbox())
PINBALL = biggest(PINBALL)                                                             # it came with a stray price tag
SHUT, OPEN = pieces(R + 'bust_00.png', 2); LANTERN, BELLY, BALD = pieces(R + 'patients_00.png', 3); COFFEE, LOBSTER, CHEESE = pieces(R + 'beasts_00.png', 3); HORSE = pieces(R + 'horsemen_00.png', 7)

@lru_cache(None)
def lids(k):
    """Where a pose's eyes are, for blinking."""
    a = np.array(POSES[k]).astype(int); m = ((a[..., :3].min(2) > 225) & (a[..., 3] > 0)).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)))
    return [tuple(st[i][:4]) for i in range(1, n) if st[i][4] > 25 and st[i][1] < a.shape[0] * .6 and .5 < st[i][2] / st[i][3] < 1.8]
POSES = dict(look=LOOK, walk=WALK, gasp=GASP, proud=PROUD, read=READ, puzzle=PUZZLE, hypno=HYPNO, shrug=SHRUG, phone=PHONE, joy=JOY, behind=BEHIND, write=WRITE, werther=WERTHER, cycle=CYCLE, thief=THIEF, sleepy=SLEEPY)
BLINKS = {'look', 'proud', 'shrug', 'gasp', 'walk'}
def stand(im, s, x, foot, z=1., sx=1., sy=1., flip=False, rot=0, shadow='#05060f', sh=.4):
    s = s.transpose(0) if flip else s; s = s.resize((max(1, round(s.width * z * sx)), max(1, round(s.height * z * sy))), 0)
    if shadow: ImageDraw.Draw(im).ellipse((x - s.width * sh, foot - 4 * z, x + s.width * sh, foot + 4 * z), fill=shadow)
    if rot: s = s.rotate(rot, resample=0, expand=True)
    im.paste(s, (round(x - s.width / 2), round(foot - s.height)), s)
def brain(im, pose, x, foot, z=1., t=0., flip=False, shadow='#05060f'):
    s = POSES[pose]; br = 1 + .02 * math.sin(t * 2.6)
    if pose in BLINKS and (t * .37 % 1) < .045:
        s = s.copy(); d = ImageDraw.Draw(s)
        for a, b, w, h in lids(pose): d.ellipse((a - 1, b - 1, a + w, b + h), fill='#f08d8f'); d.line((a, b + h * .6, a + w - 1, b + h * .6), fill='#4a1830')
    if pose in ('walk', 'thief', 'cycle'): q = t * (9 if pose == 'thief' else 6.5); stand(im, s, x, foot - abs(3 * z * math.sin(q)), z, 1, 1, flip, 4 * math.sin(q), shadow)
    elif pose == 'behind': q = t * 6.5; stand(im, s, x, foot - abs(2 * z * math.sin(q)), z, 1, 1, flip, 3 * math.sin(q), shadow)
    elif pose == 'joy': stand(im, s, x, foot - 14 * z * abs(math.sin(t * 5)), z, 1, 1, flip, 0, shadow)
    else: stand(im, s, x, foot, z, 2 - br, br, flip, 0, shadow)
def twinkle(im, t, x0, y0, x1, y1, n=9, seed=0, col='#fff6c8', size=6):
    d = ImageDraw.Draw(im)
    for k in range(n):
        r = random.Random(k * 7 + seed + int(t * 1.7 + k * .37) * 31); q = (t * 1.7 + k * .37) % 1; x, y = mix(x0, x1, r.random()), mix(y0, y1, r.random()); a = size * math.sin(q * math.pi); d.line((x - a, y, x + a, y), fill=col); d.line((x, y - a, x, y + a), fill=col)
def sparks(im, t, x, y, w, h, n=16, col=('#ffd46b', '#ff9a3c', '#ff5a2a')):
    d = ImageDraw.Draw(im)
    for k in range(n): r = random.Random(k * 11); q = (t * (.5 + .5 * r.random()) + r.random()) % 1; d.point((x + (r.random() - .5) * w * (1 - .3 * q) + 5 * math.sin(t * 3 + k), y - q * h), fill=col[k % 3])
def smoke(im, t, x, y, h=90, n=9, col=(120, 124, 140), a=.35):
    ov = Image.new('L', im.size, 0); d = ImageDraw.Draw(ov)
    for k in range(n): q = (t * .22 + k / n) % 1; r = 4 + 15 * q; xx = x + 12 * math.sin(q * 5 + k) + 10 * q; d.ellipse((xx - r, y - h * q - r, xx + r, y - h * q + r), fill=int(255 * a * (1 - q)))
    im.paste(col, (0, 0), ov)
def fire(L, x, y, r, t, g=.9, col='#ff8a3a'): L.pool(x, y, r * (1 + .05 * math.sin(t * 11) + .04 * math.sin(t * 17)), col, g + .12 * math.sin(t * 13) * math.sin(t * 5))
def drift(t, a, b, p, q):
    """Camera move from p to q (zoom, x, y) between times a and b."""
    k = clamp((t - a) / max(.01, b - a)); k = k * .6 + smooth(k) * .4; return tuple(mix(m, n, k) for m, n in zip(p, q))
def frost(im, k): return grade(im, (k, k, min(1, k * 1.12)))
SPOT = {'l': (169, 250), 'r': (469, 250), 'l2': (233, 237), 'r2': (405, 237), 'l3': (265, 228), 'r3': (373, 228)}
def hall(t, things={}, dim=1., off=()):
    """things: {spot: sprite}. off: spots whose lamps are out."""
    im = B('hall'); d = ImageDraw.Draw(im)
    for k in ('l3', 'r3', 'l2', 'r2', 'l', 'r'):
        if k in things:
            z = {'': .95, '2': .55, '3': .36}[k[1:]]; x, y = SPOT[k]; s = things[k]; s = s.resize((round(s.width * z), round(s.height * z)), 0 if z > .9 else Image.Resampling.BOX); a = np.array(s); a[..., 3] = np.where(a[..., 3] > 100, 255, 0); s = Image.fromarray(a); im.paste(s, (round(x - s.width / 2), round(y + 3 * z - s.height)), s)
    L = Light((.8 * dim, .82 * dim, .92 * dim))
    for k, (x, y) in SPOT.items():
        r = {'': 78, '2': 46, '3': 30}[k[1:]]
        if k not in off: L.pool(x, y - 20, r, '#ffcf8a', .75 + .03 * math.sin(t * 3 + x)); L.pool(x, y + 55 * r / 78, r * 1.1, '#ffb55e', .35)
    im = L.apply(im); motes(im, t, 26, '#8fa6d8', 40, 330, 5, 7); return im
def exhibit(t, a, b, n, title, thing, side='l', pose='look', things={}, y=26):
    """The tour arrives at a plinth."""
    x, _ = SPOT[side]; s = 1 if side == 'l' else -1; im = hall(t, {**things, side: thing}); k = ease(t, a, a + 1.1); bx = x + s * mix(190, 84, k); brain(im, 'walk' if k < .97 else pose, bx, 318, 1.15, t, flip=side == 'l')
    h = hud(); tag(h, y, title, 'EXHIBIT ' + n, AMBER) if t > a + .25 else None
    return im, drift(t, a, max(b, a + 2.2), (1.35, x + s * 60, 236), (1.75, x + s * 38, 240)), h
def big(h, y, s, c=AMBER, k='big', x=MID): text(h, x, y, s, k, c, outline=3)
def card(h, x0, y0, x1, y1, title=None, edge=AMBER):
    plate(h, x0, y0, x1, y1, edge); text(h, (x0 + x1) / 2, y0 + 13, title, 's', CREAM, outline=0) if title else None
def count(v): return f'{int(v):,}'
def grid_mask(): return None
def crossword(size=11, seed=4):
    r = random.Random(seed); g = [[1] * size for _ in range(size)]
    for _ in range(16):
        x, y = r.randrange(size), r.randrange(size); g[y][x] = g[size - 1 - y][size - 1 - x] = 0
    return g
def words(S, p):
    """[(word, start)] of a paragraph or cast line, on this chapter's clock."""
    t, x, ws = S.cast[p] if isinstance(p, str) else S.par[p]; return [(w.strip('.,?!:'), t + a, t + b) for w, a, b in ws]
