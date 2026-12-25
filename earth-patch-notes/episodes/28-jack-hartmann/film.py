"""Twenty things about Jack Hartmann, from published interviews and reports. He is named and quoted, never drawn or imitated. The host is a pig with a moustache.
python3 film.py cuts | stills OUT.png [times] | chapter N OUT.png [times] | draft | final     (run python3 mix.py first)
Nine chapters, each timed to its own narration take, joined end to end."""
import importlib, sys
from common import *
NAMES = [f'c{k}' for k in range(1, 10) if (EP / f'c{k}.py').exists()]; CH = [importlib.import_module(n) for n in NAMES]
OFF = [0]
for c in CH: OFF.append(round((OFF[-1] + c.S.duration) * FPS) / FPS)
DUR = OFF[-1]
def where(t):
    k = max(i for i in range(len(CH)) if t >= OFF[i] - 1e-6); return k, t - OFF[k]
def scene(t): k, u = where(t); return CH[k].scene(u)
def frame(t):
    im, cam, h = scene(t); return finish(shoot(im, *cam), h)
def chapter(k, u): return frame(OFF[k] + min(u, CH[k].S.duration - .04))
CAPS = [[(w, a + o, b + o) for w, a, b in ph] for c, o in zip(CH, OFF) for ph in c.CAPS]
def srt(path):
    f = lambda v: '%02d:%02d:%02d,%03d' % (v // 3600, v // 60 % 60, v % 60, round(v % 1 * 1000) % 1000); L = []
    for i, ph in enumerate(CAPS): b = min(ph[-1][2] + .35, CAPS[i + 1][0][1] - .02 if i + 1 < len(CAPS) else 1e9); L.append(f'{i + 1}\n{f(ph[0][1])} --> {f(b)}\n' + ' '.join(w for w, _, _ in ph) + '\n')
    Path(path).write_text('\n'.join(L))
def beats(c): e = list(c.CUTS) + [c.S.duration]; return [round(a + f * (b - a), 2) for a, b in zip(e, e[1:]) for f in ((.2, .85) if b - a > 2.6 else (.6,))]
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'words': words(CH[NAMES.index('c' + sys.argv[2])].S)
    elif mode == 'cuts': print(f'{DUR:.1f}s = {int(DUR // 60)}:{DUR % 60:04.1f}', [round(o, 1) for o in OFF]); [print(n, [round(x, 2) for x in c.CUTS]) for n, c in zip(NAMES, CH)]
    elif mode == 'chapter': k = NAMES.index('c' + sys.argv[2]); ts = [float(x) for x in sys.argv[4:]] or beats(CH[k]); stills(frame, [round(OFF[k] + x, 2) for x in ts], sys.argv[3], 4, 480)
    elif mode == 'stills': stills(frame, [float(x) for x in sys.argv[3:]], sys.argv[2], 4, 480)
    else:
        wav = EP / 'audio/mix.wav'; mode == 'final' or wav.exists() or __import__('mix').mixdown(); render(frame, DUR, wav, EP / 'exports' / ('draft.mp4' if mode == 'draft' else 'jack-hartmann-final.mp4'), mode == 'draft'); srt(EP / 'exports/jack-hartmann.srt')
