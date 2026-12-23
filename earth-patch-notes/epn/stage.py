"""Stage: 360x640 pixel canvas, multiplicative lighting, sub-pixel camera, narration-driven timing.

World art is drawn on the 360x640 grid. The camera (pan/zoom) works at output resolution so slow
moves stay smooth. HUD and captions are drawn after the camera, on the same 3px grid.
"""
import json, math, subprocess, sys, os
from functools import lru_cache
from multiprocessing import Pool
from pathlib import Path
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
from . import voice
cv2.setNumThreads(1)
ROOT = Path(__file__).resolve().parent.parent
WIDE = os.environ.get('EPN_WIDE') == '1'                                           # landscape for long films: set before importing
W, H, FPS = (640, 360, 30) if WIDE else (360, 640, 30)
OW, OH, MID, WRAP = W * 3, H * 3, 320 if WIDE else 170, 470 if WIDE else 262
INK, CREAM, AMBER, MINT, CORAL, BLUE = '#101729', '#fff5d9', '#ffc857', '#61f8c2', '#ff7153', '#7fb4ff'
clamp = lambda x, a=0., b=1.: min(b, max(a, x))
def smooth(x): x = clamp(x); return x * x * (3 - 2 * x)
def ease(t, a, b): return smooth((t - a) / (b - a)) if b > a else float(t >= a)
def mix(a, b, u): return a + (b - a) * u
def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))

# ---------- art ----------
@lru_cache(None)
def art(path, mode='RGBA'): return Image.open(path).convert(mode)
@lru_cache(None)
def trim(path):
    im = art(path); a = im.getchannel('A').point(lambda v: 255 * (v > 100)); im = im.copy(); im.putalpha(a)
    return im.crop(a.getbbox())
@lru_cache(512)
def rotated(path, deg):
    """Rotate a sprite without mush: 5x nearest, rotate, sample centres, hard alpha."""
    im = trim(path)
    if not deg: return im
    big = im.resize((im.width * 5, im.height * 5), 0).rotate(deg, expand=True, resample=Image.Resampling.NEAREST)
    w, h = big.width // 5, big.height // 5
    return big.crop((0, 0, w * 5, h * 5)).resize((w, h), 0)
@lru_cache(256)
def scaled(path, w, h): 
    im = trim(path).resize((max(1, w), max(1, h)), Image.Resampling.BOX if w < trim(path).width else 0)
    im.putalpha(im.getchannel('A').point(lambda v: 255 * (v > 120))); return im
def put(img, spr, cx, cy, shadow=0, alpha=1.):
    x, y = round(cx - spr.width / 2), round(cy - spr.height / 2); m = spr.getchannel('A')
    if shadow: img.paste((9, 12, 30), (x + shadow, y + shadow + 1), m.point(lambda v: int(v * .55)))
    if alpha < 1: m = m.point(lambda v: int(v * alpha))
    img.paste(spr, (x, y), m)
def ghost(spr, color, t):
    """Hologram treatment for things that did not happen: tint, scanlines."""
    a = np.array(spr).astype(np.float32); g = a[..., :3].mean(2, keepdims=True) / 255
    a[..., :3] = g * np.array(rgb(color)) * 1.1 + 25
    a[(np.arange(a.shape[0]) + int(t * 24)) % 4 == 0, :, 3] *= .25
    a[..., 3] *= .86
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')

# ---------- light ----------
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)
class Light:
    """out = base * (ambient + lights). Lights are quantised so they band like pixel art."""
    def __init__(s, ambient): s.a = np.zeros((H, W, 3), np.float32) + np.array(ambient, np.float32); s.add = np.zeros((H, W, 3), np.float32)
    def _q(s, m, n=7): return np.floor(m * n + ((XX + YY) % 2) * .5) / n
    def pool(s, x, y, r, color, g=1., add=0.):
        m = np.clip(1 - np.hypot(XX - x, YY - y) / r, 0, 1) ** 1.6; m = s._q(m)[..., None] * (np.array(rgb(color), np.float32) / 255)
        s.a += m * g
        if add: s.add += m * add * 255
    def cone(s, x, y, deg, length, spread, color, g=1., add=0.):
        """deg: 0 = up, clockwise."""
        a = math.radians(deg); dx, dy = math.sin(a), -math.cos(a)
        f = (XX - x) * dx + (YY - y) * dy; side = np.abs((XX - x) * -dy + (YY - y) * dx)
        w = 5 + np.maximum(f, 0) * spread
        m = np.clip(1 - side / w, 0, 1) ** .7 * np.clip(1 - f / length, 0, 1) * (f > 0)
        m = s._q(m)[..., None] * (np.array(rgb(color), np.float32) / 255); s.a += m * g
        if add: s.add += m * add * 255
    def apply(s, img):
        return Image.fromarray(np.clip(np.asarray(img, np.float32) * s.a + s.add, 0, 255).astype(np.uint8))
def grade(img, mul=(1, 1, 1), add=(0, 0, 0), sat=1.):
    a = np.asarray(img, np.float32)
    if sat != 1: g = a.mean(2, keepdims=True); a = g + (a - g) * sat
    return Image.fromarray(np.clip(a * np.array(mul, np.float32) + np.array(add, np.float32), 0, 255).astype(np.uint8))

# ---------- type (Jersey, drawn on its own pixel grid, no antialiasing) ----------
SIZES = {'s': ('10', 1400 / 75), 'm': ('15', 27), 'l': ('20', 34), 'xl': ('25', 41), 'big': ('10', 2 * 1400 / 75), 'huge': ('10', 4 * 1400 / 75), 'title': ('15', 54)}
@lru_cache(None)
def face(k): n, z = SIZES[k]; return ImageFont.truetype(str(ROOT / f'fonts/jersey/Jersey{n}.ttf'), z)
def width(s, k): return face(k).getlength(s)
def text(img, x, y, s, k='m', c=CREAM, anchor='mm', outline=2, oc=INK):
    d = ImageDraw.Draw(img); d.fontmode = '1'; f = face(k)
    l, u, r, b = d.textbbox((0, 0), s if any(ch.isdigit() for ch in s) else s, font=f)
    cap = d.textbbox((0, 0), 'H', font=f)
    xx = x - (l + r) / 2 if anchor[0] == 'm' else x - l if anchor[0] == 'l' else x - r
    yy = y - (cap[1] + cap[3]) / 2; xx, yy = round(xx), round(yy)
    if outline:
        for dx in range(-outline, outline + 1):
            for dy in range(-outline, outline + 2):
                if abs(dx) + abs(dy) <= outline + 1: d.text((xx + dx, yy + dy), s, font=f, fill=oc)
    d.text((xx, yy), s, font=f, fill=c)
def plate(img, x0, y0, x1, y1, edge=AMBER, fill=INK, alpha=.88):
    """Strategy-game HUD plate with clipped corners."""
    ov = Image.new('L', img.size, 0); d = ImageDraw.Draw(ov); d.rectangle((x0 + 2, y0, x1 - 2, y1), fill=int(255 * alpha)); d.rectangle((x0, y0 + 2, x1, y1 - 2), fill=int(255 * alpha))
    img.paste(rgb(fill), (0, 0), ov); d = ImageDraw.Draw(img)
    d.line((x0 + 2, y0, x1 - 2, y0), fill=edge); d.line((x0 + 2, y1, x1 - 2, y1), fill=edge); d.line((x0, y0 + 2, x0, y1 - 2), fill=edge); d.line((x1, y0 + 2, x1, y1 - 2), fill=edge)
    for x, y in ((x0 + 1, y0 + 1), (x1 - 1, y0 + 1), (x0 + 1, y1 - 1), (x1 - 1, y1 - 1)): img.putpixel((x, y), rgb(edge))
def flag(img, x, y, kind):
    d = ImageDraw.Draw(img)
    d.rectangle((x - 1, y - 1, x + 24, y + 15), fill=INK)
    if kind == 'se':
        d.rectangle((x, y, x + 23, y + 14), fill='#1b6fb3'); d.rectangle((x + 7, y, x + 9, y + 14), fill='#ffd23f'); d.rectangle((x, y + 6, x + 23, y + 8), fill='#ffd23f')

# ---------- narration clock ----------
class Script:
    """Places narration paragraphs on the timeline and answers 'when is this word said?'"""
    def __init__(s, ep, seed, gaps, lead=.25, tail=1., subs=(), maxgap=.42, cast=None, keep=()):
        """cast = {paragraph number: [(take name, gap after)]}: other voices that speak just before that paragraph.
        keep = [(word, next word)]: gaps that must not be shortened, because there is speech in them. qa.py finds these."""
        s.ep = Path(ep); s.par = []; s.cast = {}; t = lead; ps = voice.paragraphs(ep, seed); level = np.sqrt(np.mean(np.concatenate([x for x, _ in ps]) ** 2))
        for i, (x, ws) in enumerate(ps + [(None, None)]):
            for name, gap in (cast or {}).get(i, ()):
                cx, cw = tighten(*voice.paragraphs(ep, name)[0], maxgap, keep); cx = np.clip(cx * min(6, 1.1 * level / np.sqrt(np.mean(cx ** 2))), -.98, .98); s.cast[name] = (t, cx, cw); s.end = t + len(cx) / 48000; t = s.end + gap
            if x is None: break
            x, ws = tighten(x, ws, maxgap, keep)
            s.par.append((t, x, ws)); s.end = t + len(x) / 48000; t = s.end + (gaps[i] if i < len(gaps) else .35)
        s.duration = math.ceil((s.end + tail) * FPS) / FPS; s.subs = subs
    @property
    def all(s): return sorted(s.par + list(s.cast.values()), key=lambda p: p[0])
    def at(s, p, word=None, k=0, end=False):
        t, x, ws = s.cast[p] if isinstance(p, str) else s.par[p]
        if word is None: return t + (len(x) / 48000 if end else 0)
        hit = [w for w in ws if w[0].strip('.,?!—:;').lower() == word.lower()]
        return t + hit[k][2 if end else 1]
    def captions(s, limit=36):
        """Phrases of a few words, broken at punctuation, timed to the recording."""
        out = []
        for t, x, ws in s.all:
            ws = [list(w) for w in ws]; i = 0
            while i < len(ws):
                for a, b in s.subs:
                    a = a.split(); n = len(a)
                    if [w[0].strip('.,?!').lower() for w in ws[i:i + n]] == a:
                        tail = ''.join(c for c in ws[i + n - 1][0] if c in '.,?!'); ws[i:i + n] = [[b + tail, ws[i][1], ws[i + n - 1][2]]]
                i += 1
            # clauses first, then split long clauses into equal-looking parts (no orphaned last words)
            clause, clauses = [], []
            for w in ws:
                clause.append(w); n = len(' '.join(c[0] for c in clause))
                if w[0][-1] in '.?!' or (w[0][-1] == ',' and n >= 10): clauses.append(clause); clause = []
            if clause: clauses.append(clause)
            for q in range(len(clauses) - 1, 0, -1):                                # a stray 'too.' joins the phrase before it
                if len(clauses[q]) == 1 and clauses[q - 1][-1][0][-1] == ',': clauses[q - 1] += clauses.pop(q)
            for c in clauses:
                L = [len(w[0]) + 1 for w in c]; k = math.ceil(sum(L) / limit); cut = [0]
                for q in range(1, k):
                    cut.append(min(range(1, len(c)), key=lambda j: abs(sum(L[:j]) - sum(L) * q / k)))
                cut.append(len(c))
                for i0, i1 in zip(cut, cut[1:]): out.append([(w, t + a, t + b) for w, a, b in c[i0:i1]])
        return out
    def srt(s, path):
        f = lambda v: '%02d:%02d:%02d,%03d' % (v // 3600, v // 60 % 60, v % 60, round(v % 1 * 1000) % 1000)
        c = s.captions(); L = []
        for i, ph in enumerate(c):
            b = min(ph[-1][2] + .35, c[i + 1][0][1] - .02 if i + 1 < len(c) else 1e9)
            L.append(f'{i + 1}\n{f(ph[0][1])} --> {f(b)}\n' + ' '.join(w for w, _, _ in ph) + '\n')
        Path(path).write_text('\n'.join(L))
    def track(s):
        y = np.zeros(int(s.duration * 48000) + 1, np.float32)
        for t, x, _ in s.all: i = int(t * 48000); n = min(len(x), len(y) - i); y[i:i + n] += x[:n]
        return y

LOUD = []                                                                              # speech-like sound that tighten() threw away: (before, after, milliseconds)
bare = lambda w: w.strip('.,?!—:;')
def tighten(x, ws, maxgap, keep=()):
    """Shorten over-long breaths inside a paragraph; shift word times to match.
    The transcriber sometimes times a number such as 275 from its last words, so 'two hundred and' looks like a breath. List those in keep."""
    ws = list(ws); shift = 0; kept = []; pos = 0; out = [ws[0]]
    for a, b in zip(ws, ws[1:]):
        gap = b[1] - a[2]
        if gap > maxgap and (bare(a[0]), bare(b[0])) in keep: b = (b[0], a[2] + .1, b[2])
        elif gap > maxgap:
            c0 = int((a[2] + maxgap * .6) * 48000); c1 = int((b[1] - maxgap * .4) * 48000); kept.append(x[pos:c0]); n = (c1 - c0) // 960; ref = np.sqrt(np.mean(x ** 2)) / 4; loud = 20 * int((np.sqrt(np.mean(x[c0:c0 + n * 960].reshape(n, 960) ** 2, axis=1)) > ref).sum()) if n else 0; LOUD.append((a[0], b[0], loud)); pos = c1; shift += (c1 - c0) / 48000
        out.append((b[0], b[1] - shift, b[2] - shift))
    kept.append(x[pos:]); y = kept[0]
    for k in kept[1:]:
        n = min(480, len(y), len(k)); r = np.linspace(0, 1, n); y = np.concatenate([y[:-n], y[-n:] * (1 - r) + k[:n] * r, k[n:]])
    return y, out

def caption(img, caps, t, y=436, hot=AMBER):
    for i, ph in enumerate(caps):
        nxt = caps[i + 1][0][1] if i + 1 < len(caps) else 1e9
        if ph[0][1] - .06 <= t < min(ph[-1][2] + .55, nxt - .06):
            words = [w for w, _, _ in ph]; full = ' '.join(words); lines = [list(range(len(words)))]
            if width(full, 'm') > WRAP:
                best = min(range(1, len(words)), key=lambda k: abs(width(' '.join(words[:k]), 'm') - width(' '.join(words[k:]), 'm'))); lines = [list(range(best)), list(range(best, len(words)))]
            y = min(y, 499 - 27) if len(lines) > 1 and not WIDE else y                                    # two lines still clear the Shorts controls
            for r, ln in enumerate(lines):
                tot = width(' '.join(words[j] for j in ln), 'm'); x = MID - tot / 2; yy = y + (r - (len(lines) - 1) / 2) * 25
                for pass_ in (0, 1):
                    xx = x
                    for j in ln:
                        on = ph[j][1] - .04 <= t < (ph[j + 1][1] - .04 if j + 1 < len(ph) else 1e9)
                        text(img, xx, yy, words[j], 'm', hot if on else CREAM, 'lm', 2 if pass_ == 0 else 0); xx += width(words[j] + ' ', 'm')
            return

# ---------- camera and render ----------
def shoot(img, zoom=1., cx=W / 2, cy=H / 2):
    """Crop a sub-pixel window from the pixel canvas and enlarge it to the output size."""
    vw, vh = img.width and W / zoom, H / zoom
    x0 = clamp(cx - vw / 2, 0, img.width - vw); y0 = clamp(cy - vh / 2, 0, img.height - vh); a = np.asarray(img)
    if zoom == 1 and x0 == int(x0) and y0 == int(y0):
        return cv2.resize(a[int(y0):int(y0) + H, int(x0):int(x0) + W], (OW, OH), interpolation=cv2.INTER_NEAREST)
    X, Y, X1, Y1 = int(x0), int(y0), min(img.width, math.ceil(x0 + vw) + 1), min(img.height, math.ceil(y0 + vh) + 1)
    k = 6 if zoom < 2 else 8; b = cv2.resize(a[Y:Y1, X:X1], None, fx=k, fy=k, interpolation=cv2.INTER_NEAREST)
    s = OW / (vw * k); M = np.array([[s, 0, -(x0 - X) * k * s], [0, s, -(y0 - Y) * k * s]], np.float32)
    # area-average a 2x2 supersample so edges stay crisp but never shimmer
    M2 = M * 2; big = cv2.warpAffine(b, M2, (OW * 2, OH * 2), flags=cv2.INTER_NEAREST, borderMode=cv2.BORDER_REPLICATE)
    return cv2.resize(big, (OW, OH), interpolation=cv2.INTER_AREA)
_v = 1 - .30 * np.clip(np.hypot((np.linspace(-1, 1, OW)[None] * (1 if WIDE else .8)), np.linspace(-1, 1, OH)[:, None] * (.8 if WIDE else 1)) - .55, 0, 1) ** 1.5
VIG = (_v * 256).astype(np.uint16)[..., None]
def finish(big, hud=None):
    big = (big.astype(np.uint16) * VIG >> 8).astype(np.uint8)
    if hud is not None:
        h = np.asarray(hud); a = cv2.resize(h, (OW, OH), interpolation=cv2.INTER_NEAREST); al = a[..., 3:].astype(np.uint16)
        big = ((big * (255 - al) + a[..., :3].astype(np.uint16) * al) // 255).astype(np.uint8)
    return big
def hud(): return Image.new('RGBA', (W, H), (0, 0, 0, 0))

def _chunk(a):
    fn, i0, i1, path, size = a
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '%dx%d' % size, '-r', str(FPS), '-i', '-', '-c:v', 'libx264rgb', '-qp', '0', '-preset', 'ultrafast', '-threads', '1', path], stdin=subprocess.PIPE)
    for i in range(i0, i1):
        f = fn(i / FPS)
        if size != (OW, OH): f = cv2.resize(f, size, interpolation=cv2.INTER_AREA)
        p.stdin.write(f.tobytes())
    p.stdin.close(); assert p.wait() == 0; Path(path).with_suffix('.ok').touch()
def render(fn, duration, wav, out, draft=False):
    n = round(duration * FPS); size = (OW // 2, OH // 2) if draft else (OW, OH); tmp = Path(out).with_suffix('.parts'); tmp.mkdir(exist_ok=True)
    edges = [round(n * k / 16) for k in range(17)]; jobs = [(fn, edges[k], edges[k + 1], str(tmp / f'{k:02d}.mkv'), size) for k in range(16) if not (tmp / f'{k:02d}.ok').exists()]   # an interrupted render resumes; delete a part's .ok file to redo it
    with Pool(os.cpu_count()) as p: list(p.imap_unordered(_chunk, jobs))
    (tmp / 'l.txt').write_text(''.join(f"file '{k:02d}.mkv'\n" for k in range(16)))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-i', str(tmp / 'l.txt'), '-i', str(wav), '-c:v', 'libx264', '-preset', 'ultrafast' if draft else 'medium', '-crf', '24' if draft else '18', '-tune', 'animation', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-profile:v', 'high', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-ac', '2', '-t', f'{duration:.3f}', '-movflags', '+faststart', str(out)], check=True)
    for f in tmp.iterdir(): f.unlink()
    tmp.rmdir()
def stills(fn, times, out, cols=6, w=300):
    with Pool(os.cpu_count()) as p: fs = p.map(fn, times)
    h = w * OH // OW; rows = -(-len(fs) // cols); c = np.zeros((rows * (h + 16), cols * w, 3), np.uint8)
    for i, f in enumerate(fs):
        y, x = i // cols * (h + 16), i % cols * w; c[y:y + h, x:x + w] = cv2.resize(f, (w, h), interpolation=cv2.INTER_AREA)
        cv2.putText(c, '%.2f' % times[i], (x + 4, y + h + 12), 0, .4, (255, 255, 255))
    Image.fromarray(c).save(out)
