"""Shared furniture for the brainrot explainers: shouting captions, verdict stamps, falling icons."""
import random
from .stage import *
PINK, LIME, SKY = '#ff4fa8', '#8dff4a', '#5fd4ff'
back = lru_cache(None)(lambda p: Image.open(p).convert('RGB'))
@lru_cache(None)
def oval(w, h): m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).ellipse((1, 0, w - 2, h - 1), fill=255); return m
@lru_cache(None)
def cut(p, box=None, size=1., fill=None):
    """A sprite with hard edges. fill closes see-through holes inside it."""
    im = Image.open(p).convert('RGBA'); im = im.crop(box) if box else im
    if size != 1: im = im.resize((round(im.width * size), round(im.height * size)), Image.Resampling.BOX if size < 1 else 0)
    a = np.array(im); a[..., 3] = np.where(a[..., 3] > 110, 255, 0); return Image.fromarray(a)
def motes(im, t, n, col, y0, y1, up=9, sway=9):
    d = ImageDraw.Draw(im)
    for k in range(n):
        r = random.Random(k); x = (r.random() * (W + 20) + sway * math.sin(t * .7 + k)) % W; y = y1 - (r.random() * (y1 - y0) + t * up * (.5 + r.random())) % (y1 - y0)
        if math.sin(t * 2 + k) > -.4: d.point((x, y), fill=col)
def snow(im, t, n=70, box=(0, 0, W, H), v=26, big=.3):
    d = ImageDraw.Draw(im); x0, y0, x1, y1 = box
    for k in range(n):
        r = random.Random(k * 3 + 5); x = x0 + (r.random() * (x1 - x0) + 7 * math.sin(t * .9 + k)) % (x1 - x0); y = y0 + (r.random() * (y1 - y0) + t * v * (.6 + r.random())) % (y1 - y0); d.rectangle((x, y, x + (r.random() < big), y + (r.random() < big)), fill='#dfe9ff')
ICON = {'skull': ('..WWWWWW..', '.WWWWWWWW.', 'WWWWWWWWWW', 'WKKWWWWKKW', 'WKKWWWWKKW', 'WWWWKKWWWW', '.WWWWWWWW.', '..WKWWKW..', '..WWWWWW..'),
        'fire': ('....R.....', '...RR..R..', '..RRR.RR..', '..ROORRRR.', '.RROOORRR.', '.ROOYOORR.', '.ROYYYORR.', '..ROYYOR..', '...RRRR...'),
        'heart': ('.RR....RR.', 'RWRR..RRRR', 'RWRRRRRRRR', 'RRRRRRRRRR', '.RRRRRRRR.', '..RRRRRR..', '...RRRR...', '....RR....', '..........'),
        'cry': ('..YYYYYY..', '.YYYYYYYY.', 'YKKYYYYKKY', 'YYYYYYYYYY', 'BYKKKKKKYB', 'BBYKWWKYBB', 'BBYYKKYYBB', '.YYYYYYYY.', '..YYYYYY..'),
        'bell': ('....YY....', '...YYYY...', '..YYYYYY..', '..YWYYYY..', '..YWYYYY..', '..YYYYYY..', '.YYYYYYYY.', 'OOOOOOOOOO', '....OO....')}
@lru_cache(None)
def icon(n, z):
    im = Image.new('RGBA', (12, 11), (0, 0, 0, 0)); col = dict(W='#ffffff', K='#1a1020', R='#ff4a4a', O='#ff9a3c', Y='#ffe04a', B='#5fc4ff')
    for y, r in enumerate(ICON[n]):
        for x, c in enumerate(r):
            if c != '.': im.putpixel((x + 1, y + 1), rgb(col[c]) + (255,))
    a = np.array(im); m = a[..., 3] > 0; g = m.copy(); g[1:] |= m[:-1]; g[:-1] |= m[1:]; g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]; a[g & ~m] = rgb(INK) + (255,); return Image.fromarray(a).resize((12 * z, 11 * z), 0)
def rain(h, t, n, box=(14, 60, 306, 470), names=('skull', 'fire', 'heart', 'cry')):
    for k in range(n):
        r = random.Random(k * 7 + 1); q = (t * (.35 + .3 * r.random()) + r.random()) % 1; i = icon(names[k % len(names)], 2 + k % 2).rotate(round(14 * math.sin(t * 5 + k)), resample=0, expand=True)
        x = box[0] + r.random() * (box[2] - box[0] - i.width) + 8 * math.sin(t * 3 + k); y = mix(box[3] - i.height, box[1], q); h.alpha_composite(i, (round(clamp(x, box[0], box[2] - i.width)), round(clamp(y, box[1], box[3] - i.height))))
def chunky(h, caps, t, y):
    """One word at a time, shouting."""
    ws = [w for c in caps for w in c]
    for i, (w, a, b) in enumerate(ws):
        nx = ws[i + 1][1] if i + 1 < len(ws) else b + .4
        if a - .04 <= t < min(nx - .04, b + .5):
            c = (AMBER, LIME, PINK, SKY)[i % 4]; q = clamp((t - a + .04) / .12); s = w.upper().strip('.,'); tw = int(width(s, 'big')) + 16; L = Image.new('RGBA', (tw, 56), (0, 0, 0, 0)); text(L, tw / 2, 28, s, 'big', c, outline=3); z = 1.35 - .35 * smooth(q); L = L.resize((round(tw * z), round(56 * z)), 0).rotate((-1) ** i * 4, resample=0, expand=True)
            if L.width > 296: L = L.resize((296, round(L.height * 296 / L.width)), 0)
            h.alpha_composite(L, (round(MID - L.width / 2 if WIDE else clamp(170 - L.width / 2, 12, 308 - L.width)), round(y - L.height / 2))); return
def tag(h, y, a, b=None, c=AMBER, x=MID):
    """A label: big line a, small line b above it."""
    w = round(max(width(a, 'm'), width(b or '', 's')) + 26) // 2; y = round(y); x = round(x); plate(h, x - w, y, x + w, y + (46 if b else 28), c)
    if b: text(h, x, y + 12, b, 's', CREAM, outline=0); text(h, x, y + 31, a, 'm', c, outline=0)
    else: text(h, x, y + 14, a, 'm', c, outline=0)
def note(h, y, s, c=CREAM, x=MID):
    w = round(width(s, 's') + 18) // 2; plate(h, round(x) - w, round(y), round(x) + w, round(y) + 20, '#3a4a7c'); text(h, x, y + 10, s, 's', c, outline=0)
def stamp(h, x, y, s, c, t, a, rot=-5, k='l'):
    """A verdict, delivered with force."""
    if t < a: return
    w = int(width(s, k)) + 22; L = Image.new('RGBA', (w, 44), (0, 0, 0, 0)); d = ImageDraw.Draw(L); d.rectangle((0, 0, w - 1, 43), fill=rgb(INK) + (225,)); d.rectangle((2, 2, w - 3, 41), outline=c, width=2); text(L, w / 2, 22, s, k, c, outline=0); z = min(1 + .5 * (1 - ease(t, a, a + .12)), 288 / w); L = L.resize((round(w * z), round(44 * z)), 0).rotate(rot, expand=True, resample=0)
    h.alpha_composite(L, (max(0, round(x - L.width / 2 if WIDE else clamp(x - L.width / 2, 10, 311 - L.width))), round(y - L.height / 2)))
def checklist(h, y, title, rows, t):
    """rows: [(text, time it is ticked)]"""
    plate(h, 58, y, 282, y + 26 + 20 * len(rows), AMBER); text(h, 170, y + 12, title, 's', CREAM, outline=0); d = ImageDraw.Draw(h)
    for i, (s, a) in enumerate(rows):
        yy = y + 32 + 20 * i; d.rectangle((70, yy - 6, 82, yy + 6), outline='#6f82bb'); on = t >= a
        if on: d.line((72, yy, 75, yy + 3, 81, yy - 6), fill=MINT, width=2)
        text(h, 92, yy, s, 'm', MINT if on else '#7485b8', 'lm', 0)
def blink(t, k=0): return 'shut' if (t + k * 1.7) % 3.4 < .13 else 'open'
class Talk:
    """Is this voice speaking? And if so, move whatever is speaking."""
    def __init__(s, script): s.S = script
    def on(s, t, n): return s.S.at(n) - .02 < t < s.S.at(n, end=True) - .06
    def jolt(s, im, t, n, box, amp=3):
        if s.on(t, n): q = t - s.S.at(n); dy = round(amp * abs(math.sin(q * 19))); dx = round(1.4 * math.sin(q * 47)); im.paste(im.crop(box), (box[0] + dx, box[1] - dy), oval(box[2] - box[0], box[3] - box[1]))
        return im
