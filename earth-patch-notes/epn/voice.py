"""Record a narration take:  python3 -m epn.voice episodes/01-sweden [seed]
Text comes from voice.txt. Blank lines are the edit points; scene code places each paragraph."""
import difflib, json, re, sys, wave
import numpy as np
from pathlib import Path
from . import eleven
VOICE = {'id': 'kOVqQImaJYcrUxZmjqgl', 'name': 'Harry - Clear, Even, and Stoic (ElevenLabs Voice Library)'}

def record(ep, seed):
    ep = Path(ep)
    return eleven.speak(ep / 'audio' / 'takes', f'take_{seed}', (ep / 'voice.txt').read_text().strip(), VOICE['id'], seed=seed, ep=ep)

def heard(wav):
    """Word times measured from the recording. v3's own alignment drifts by 150 ms or more, so it is only a fallback."""
    f = Path(wav).with_suffix('.words.json')
    if not f.exists():
        r = eleven.transcribe(wav); f.write_text(json.dumps([(w['text'], w['start'], w['end']) for w in r['words'] if w['type'] == 'word']))
    return json.loads(f.read_text())

def retime(paras, st):
    n = lambda w: re.sub(r"[^a-z0-9']", '', w.lower()); flat = [w for p in paras for w in p]; new = list(flat)
    for op, i, j, k, l in difflib.SequenceMatcher(None, [n(w[0]) for w in flat], [n(w[0]) for w in st], autojunk=False).get_opcodes():
        if op == 'equal':
            for a, b in zip(range(i, j), range(k, l)): new[a] = (flat[a][0], st[b][1], st[b][2])
        elif op == 'replace':                                   # 'four fifty' heard as '4:50': share the span out by length
            t0, t1 = st[k][1], st[l - 1][2]; L = [len(flat[a][0]) for a in range(i, j)]; c = 0
            for a, m in zip(range(i, j), L): new[a] = (flat[a][0], t0 + (t1 - t0) * c / sum(L), t0 + (t1 - t0) * (c + m) / sum(L)); c += m
    it = iter(new); return [[next(it) for _ in p] for p in paras]

def paragraphs(ep, seed):
    """[(samples, [(word, start, end)...])...] one per paragraph, trimmed, with word times relative to the paragraph."""
    f = Path(ep) / 'audio' / 'takes' / f'take_{seed}'
    al = json.loads(f.with_suffix('.json').read_text())['alignment']
    w = wave.open(str(f.with_suffix('.wav'))); x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) / 32768
    paras, words, cur, tag = [], [], None, False
    for c, a, b in zip(al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']):
        if c == '[': tag = True
        if tag:
            if c == ']': tag = False
            continue
        if c.isspace():
            if cur: words.append(cur); cur = None
            if c == '\n' and words: paras.append(words); words = []
            continue
        if cur: cur = (cur[0] + c, cur[1], b)
        else: cur = (c, a, b)
    if cur: words.append(cur)
    if words: paras.append(words)
    paras = retime(paras, heard(f.with_suffix('.wav')))
    out = []
    for i, ws in enumerate(paras):
        prev = paras[i - 1][-1][2] if i else 0; nxt = paras[i + 1][0][1] if i + 1 < len(paras) else len(x) / 48000
        lo = max(prev + .02, ws[0][1] - .09, 0); hi = min(nxt - .02, ws[-1][2] + .22); seg = x[int(lo * 48000):int(hi * 48000)].copy()   # real word edges; pauses belong to film.py
        k = 240; seg[:k] *= np.linspace(0, 1, k); seg[-2400:] *= np.linspace(1, 0, 2400)
        off = lo
        out.append((seg, [(t, max(0, a - off), b - off) for t, a, b in ws]))
    return out

if __name__ == '__main__':
    for s in (sys.argv[2:] or ['1967']):
        w = record(sys.argv[1], int(s)); ps = paragraphs(sys.argv[1], int(s))
        print(s, 'voiced %.1fs' % sum(len(p[0]) / 48000 for p in ps), [round(len(p[0]) / 48000, 2) for p in ps])
        print('   heard:', eleven.transcribe(w)['text'])
