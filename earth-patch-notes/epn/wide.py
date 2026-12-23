"""Shared helpers for long, landscape films (640x360 world). Set EPN_WIDE=1 before importing anything from epn.stage."""
from .silly import *
TAU = 2 * math.pi; CAPY = 322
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
def biggest(s):
    a = np.array(s); _, lab, st, _ = cv2.connectedComponentsWithStats((a[..., 3] > 0).astype(np.uint8), connectivity=8); a[lab != 1 + st[1:, 4].argmax()] = 0; s = Image.fromarray(a); return s.crop(s.getbbox())
def stand(im, s, x, foot, z=1., sx=1., sy=1., flip=False, rot=0, shadow='#05060f', sh=.4):
    s = s.transpose(0) if flip else s; s = s.resize((max(1, round(s.width * z * sx)), max(1, round(s.height * z * sy))), 0)
    if shadow: ImageDraw.Draw(im).ellipse((x - s.width * sh, foot - 4 * z, x + s.width * sh, foot + 4 * z), fill=shadow)
    if rot: s = s.rotate(rot, resample=0, expand=True)
    im.paste(s, (round(x - s.width / 2), round(foot - s.height)), s)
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
def big(h, y, s, c=AMBER, k='big', x=MID): text(h, x, y, s, k, c, outline=3)
def card(h, x0, y0, x1, y1, title=None, edge=AMBER):
    plate(h, x0, y0, x1, y1, edge); text(h, (x0 + x1) / 2, y0 + 13, title, 's', CREAM, outline=0) if title else None
def count(v): return f'{int(v):,}'
