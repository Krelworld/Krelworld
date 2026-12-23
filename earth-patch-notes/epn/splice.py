"""Cut a Short out of a long film's finished narration, so nothing is recorded twice.
voice.txt is the script. Each line must be said, word for word, somewhere in the takes named in `folders`."""
import re
from .stage import *
plain = lambda s: re.sub(r"[^\w']", '', s.lower())
class Splice(Script):
    def __init__(s, ep, folders, seed, gaps, lead=.2, tail=1., maxgap=.14, join=.2, cast=None, subs=(), keep=()):
        s.ep = Path(ep); s.subs = subs; s.par = []; s.cast = {}; t = lead; src = [p for f in folders for p in voice.paragraphs(f, seed)]; level = np.sqrt(np.mean(np.concatenate([x for x, _ in src]) ** 2))
        paras = [[l for l in p.split('\n') if l] for p in (s.ep / 'voice.txt').read_text().strip().split('\n\n')]
        for i in range(len(paras) + 1):
            for name, folder, gap in (cast or {}).get(i, ()):
                cx, cw = tighten(*voice.paragraphs(folder, name)[0], maxgap, keep); cx = np.clip(cx * min(6, 1.1 * level / np.sqrt(np.mean(cx ** 2))), -.98, .98); s.cast[name] = (t, cx, cw); s.end = t + len(cx) / 48000; t = s.end + gap
            if i == len(paras): break
            xs, words, off = [], [], 0.
            for k, line in enumerate(paras[i]):
                x, ws = s.find(src, line); x, ws = tighten(x, ws, maxgap, keep)
                if k: gap = np.zeros(int(join * 48000), np.float32); xs.append(gap); off += len(gap) / 48000
                xs.append(x); words += [(w, a + off, b + off) for w, a, b in ws]; off += len(x) / 48000
            s.par.append((t, np.concatenate(xs), words)); s.end = t + off; t = s.end + (gaps[i] if i < len(gaps) else .3)
        s.duration = math.ceil((s.end + tail) * FPS) / FPS
    @staticmethod
    def find(src, line):
        want = [plain(w) for w in line.split()]
        for x, ws in src:
            have = [plain(w[0]) for w in ws]
            for a in range(len(have) - len(want) + 1):
                if have[a:a + len(want)] == want:
                    b = a + len(want) - 1; lo = max(ws[a - 1][2] + .02 if a else 0, ws[a][1] - .09, 0); hi = min(ws[b + 1][1] - .02 if b + 1 < len(ws) else len(x) / 48000, ws[b][2] + .2)
                    y = x[int(lo * 48000):int(hi * 48000)].copy(); y[:240] *= np.linspace(0, 1, 240); y[-1440:] *= np.linspace(1, 0, 1440); return y, [(w, p - lo, q - lo) for w, p, q in ws[a:b + 1]]
        raise ValueError('not in the takes: ' + line)
