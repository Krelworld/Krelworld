"""Checks on the finished films:  python3 episodes/qa.py 01-sweden | 02-samoa | 03-beavers | 04-brainrot | 05-drum | 06-santa | 07-huss | 08-jupiter | 09-mogging | 10-complete-history
Reads the exported MP4, not the project files, wherever that is possible."""
import difflib, json, math, re, subprocess, sys
from pathlib import Path
import numpy as np
E = Path(__file__).resolve().parent / sys.argv[1]; sys.path[:0] = [str(E.parent.parent), str(E)]
import film as F
from epn import eleven, score
mp4 = next(E.glob('exports/*-final.mp4')); ok = True; LONG = hasattr(F, 'CH'); DUR = F.DUR if LONG else F.S.duration; SIZE = (1920, 1080) if LONG else (1080, 1920)   # long films are landscape and built from chapters
def say(name, good, note=''):
    global ok; ok &= bool(good); print(('PASS  ' if good else 'FAIL  ') + name, note)
j = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-show_streams', '-of', 'json', str(mp4)], capture_output=True, text=True).stdout)['streams']; v, a = j
say('format', (v['codec_name'], v['width'], v['height'], v['r_frame_rate'], v['pix_fmt'], a['codec_name'], a['channels'], a['sample_rate']) == ('h264', *SIZE, '30/1', 'yuv420p', 'aac', 2, '48000'), f"{float(v['duration']):.2f}s, {mp4.stat().st_size / 1e6:.1f} MB")
say('every frame decodes', int(v['nb_read_frames']) == round(DUR * 30), v['nb_read_frames'])
say('length', float(v['duration']) >= 480, 'YouTube allows mid-roll adverts from 8:00') if LONG else say('length', float(v['duration']) < 67, 'Shorts allow 180 s; the house limit is about a minute')
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(mp4), '-vf', 'scale=270:-1,blackdetect=d=0.1:pix_th=0.06,freezedetect=n=0.0003:d=0.9', '-an', '-f', 'null', '-'], capture_output=True, text=True).stderr
say('no black or frozen stretch', 'black_start' not in r and 'freeze_start' not in r, re.findall(r'(?:black|freeze)_start[^\n]*', r)[:4])
m = score.measure(mp4); say('loudness', abs(float(m['input_i']) + 14) < .7 and float(m['input_tp']) <= -1, f"{m['input_i']} LUFS, {m['input_tp']} dBTP")
heard = eleven.transcribe(mp4); script = '' if LONG else re.sub(r'\[.*?\]', '', (E / 'voice.txt').read_text())
SS = [(c.S, n) for c, n in zip(F.CH, F.NAMES)] if LONG else [(F.S, None)]
def said(S, sub):
    ps = re.sub(r'\[.*?\]', '', ((E / sub if sub else E) / 'voice.txt').read_text()).strip().split('\n\n'); C = __import__('cast').CAST if S.cast else {}
    return ' '.join(re.sub(r'\[.*?\]', '', C[f'{sub}/{n}' if sub else n][2]) if isinstance(n, str) else ps[n] for _, n in sorted([(p[0], i) for i, p in enumerate(S.par)] + [(p[0], n) for n, p in S.cast.items()]))
if LONG or F.S.cast: script = ' '.join(said(*x) for x in SS)
num = {'4:50': 'four fifty', '5:00': 'five', '6:00': 'six', '10': 'ten', '29th': 'twenty ninth', 'twentyninth': 'twenty ninth', 'okay': 'ok', '76': 'seventy six', '2,000': 'two thousand', '2000': 'two thousand', 'brainrot': 'brain rot', 'suhoor': 'sahur', 'neighbors': 'neighbours', 'ai': 'ai', 'hus': 'huss', '2011': 'two thousand and eleven', '1800s': 'eighteen hundreds', '116': 'a hundred and sixteen', '12': 'twelve', '620,000': 'six hundred and twenty thousand', '620000': 'six hundred and twenty thousand'}
norm = lambda s: ' '.join(num.get(w.strip('.,?!'), re.sub(r"[^a-z0-9']", '', w)) for w in s.lower().replace('-', ' ').split()).split()
UNIT = {w: i for i, w in enumerate('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split())}; TENS = {w: 10 * i for i, w in enumerate('- - twenty thirty forty fifty sixty seventy eighty ninety'.split()) if i > 1}
US = dict(favourite='favorite', theatre='theater', theatres='theaters', rumour='rumor', moisturiser='moisturizer', adviser='advisor', buonaparte='bonaparte', hmmm='hmm', thirties='30s')
def same(ws):
    """A transcript may write 'two hundred and sixty' as 260 and 'theatre' as theater. Put both sides in one form, so that only misheard words count."""
    ws = ' '.join(ws).replace('grown ups', 'grownups').replace('any more', 'anymore').replace(' per cent', '').replace('eighteen thirties', '1830s').replace('a hundred', 'one hundred').split(); out = []; n = None; k = 0
    for i, w in enumerate(ws + ['']):
        v = UNIT.get(w, TENS.get(w))
        if v is not None and (n is None or (n % 10 == 0 and v < 10 and n % 100) or n % 100 == 0): n = (n or 0) + v
        elif w in ('hundred', 'thousand') and n is not None: n *= 100 if w == 'hundred' else 1000
        elif w == 'and' and n is not None and n % 100 == 0 and i + 1 < len(ws) and (ws[i + 1] in UNIT or ws[i + 1] in TENS): pass
        else:
            if n is not None: out.append(str(n)); n = None
            if v is not None: n = v
            elif w: out.append(US.get(w, w))
    return out
x, y = same(norm(script)), same(norm(re.sub(r'\(.*?\)|\[.*?\]', '', heard['text']))); q = difflib.SequenceMatcher(None, x, y).ratio(); say('speech intelligible in the final mix', q > .96, f'{q:.3f} word match on the finished MP4')
if q < 1: print('      differs:', [(x[i:j], y[k:l]) for o, i, j, k, l in difflib.SequenceMatcher(None, x, y).get_opcodes() if o != 'equal'])
hw = [w for w in heard['words'] if w['type'] == 'word']; mine = [w for c in F.CAPS for w in c]; fw = lambda s: re.sub(r"[^a-z']", '', s.lower()); pairs = [(w[1], h['start']) for w in mine for h in hw if fw(w[0]) == fw(h['text']) and len(fw(w[0])) > 4 and abs(w[1] - h['start']) < .8]; d = np.array([p - q for p, q in pairs])
say('caption sync', np.median(np.abs(d)) < .12, f'median {np.median(np.abs(d)) * 1000:.0f} ms from independent transcript over {len(d)} words, bias {np.median(d) * 1000:+.0f} ms')
from epn import stage; big = [l for l in stage.LOUD if l[2] >= 280]; say('no spoken words lost when breaths were shortened', not big, big or f'worth a listen: {[l for l in stage.LOUD if l[2] >= 130]}')
gaps = [b[0][1] - a[-1][2] for a, b in zip(F.CAPS, F.CAPS[1:])]; dur = [c[-1][2] - c[0][1] for c in F.CAPS]; cps = [len(' '.join(w[0] for w in c)) / (c[-1][2] - c[0][1] + .3) for c in F.CAPS]; say('caption reading speed', max(cps) < 26, f'max {max(cps):.0f} characters/s')
for c in getattr(F, 'CH', []):
    if hasattr(c, 'band'): c.band = lambda *a, **k: None                    # the plain strip behind captions spans the frame and holds no words
boxes = []
for t in np.arange(.1, DUR, .7 if LONG else .35):
    h = F.scene(float(t))[2]; b = h.getbbox(); b and boxes.append(b)
x0, y0, x1, y1 = min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes); say('text inside the title-safe area', x0 >= 16 and x1 <= 624 and y0 >= 8 and y1 <= 352, f'text occupies x {x0}-{x1}, y {y0}-{y1} of 640 x 360') if LONG else say('text clear of Shorts controls', x0 * 3 >= 24 and x1 * 3 <= 940 and y0 * 3 >= 150 and y1 * 3 <= 1500, f'text occupies x {x0 * 3}-{x1 * 3}, y {y0 * 3}-{y1 * 3}')
if sys.argv[1] == '01-sweden':
    import cv2
    def poly(c): 
        w, l = {'bus': (52, 176), 'truck': (54, 130)}.get(c['kind'], (40, 94)); return cv2.boxPoints(((c['x'], c['y']), (w, l), c['deg'])).astype(np.float32)
    hit = 0; near = 1e9; box = F.street; seen = []
    F.street = lambda cars, *a, **k: (seen.append([dict(c) for c in cars]), box([], *a, **k))[1]
    for t in np.arange(F.CROSS, F.SIX, 1 / 15): F.scene(float(t))
    F.street = box
    for cars in seen:
        for i in range(len(cars)):
            for k in range(i): hit += cv2.rotatedRectangleIntersection(*[((c['x'], c['y']), {'bus': (52, 176), 'truck': (54, 130)}.get(c['kind'], (40, 94)), c['deg']) for c in (cars[i], cars[k])])[0] > 0
    say('vehicle paths never overlap 04:50-06:00', hit == 0, f'{len(seen)} instants, {hit} overlaps')
    say('sightline geometry', F.first_sight(-1) > F.first_sight(1), f'oncoming car first visible at {F.first_sight(1):.0f} m before, {F.first_sight(-1):.0f} m after (stated dimensions)')
elif sys.argv[1] == '02-samoa':
    s = F.stamp; from datetime import timedelta as D
    say('clocks from tz database', [s(z, u)[0] for u in (F.CALL_1, F.CALL_2, F.CALL_3) for z in (F.AKL, F.APIA)] == ['MON', 'SUN', 'SAT', 'FRI', 'MON', 'MON'])
    b4, af = s(F.APIA, F.JUMP - D(seconds=1))[3], s(F.APIA, F.JUMP)[3]; say('the jump', (b4.day, af.day) == (29, 31), f'{b4:%a %d %b %H:%M:%S} -> {af:%a %d %b %H:%M:%S}')
    west = lambda P, lon, lat: ((lon + 360) % 360) < (F.by_lat(P, [lat])[0] + 360) % 360
    say('line passes west of Samoa before, east after', not west(F.OLD, -172.8, -13.5) and west(F.NEW, -171.40, -14.0)); say('American Samoa stays east', not west(F.OLD, -170.85, -14.3) and not west(F.NEW, -170.85, -14.3)); say('Tokelau crosses too', all(not west(F.OLD, a, b) and west(F.NEW, a, b) for a, b in ((-172.5, -8.55), (-171.85, -9.17), (-171.24, -9.38))))
elif sys.argv[1] == '03-beavers':
    want = ['wrong', 'parachutes', 'spooky', 'suitcase', 'geronimo', 'seventy', 'dams', 'box']; say('key words spoken', all(w in y for w in want))
    say('three test drops, each on its own word', F.D1 < F.D2 < F.D3 and abs(F.D2 - F.T(3, 'again')) < .4 and abs(F.D3 - F.T(3, 'again', 1)) < .5, f'{F.D1:.2f} {F.D2:.2f} {F.D3:.2f}')
elif LONG or F.S.cast:
    say('no two voices overlap', all(a[0] + len(a[1]) / 48000 <= b[0] + .02 for S, _ in SS for a, b in zip(S.all, S.all[1:])), f'{sum(len(S.cast) for S, _ in SS)} silly voices + narrator')
    if hasattr(F, 'ERAS'): say('years in the right order', [p[0] for p in F.ERAS] == sorted([p[0] for p in F.ERAS], reverse=True))
print('ALL PASS' if ok else 'PROBLEMS ABOVE')
