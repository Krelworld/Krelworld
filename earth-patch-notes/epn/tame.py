"""python3 -m epn.tame mix.wav scratch.m4a
Tame the few transients that overshoot once the mix is compressed to AAC: dip them by a decibel or two for 40 ms, and check again."""
import subprocess, sys, numpy as np
class sf:
    @staticmethod
    def read(p, dtype=None): r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', '48000', '-'], capture_output=True).stdout; return np.frombuffer(r, np.float32).reshape(-1, 2).copy(), 48000
    @staticmethod
    def write(p, x, sr, subtype=None): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(sr), '-i', '-', '-c:a', 'pcm_s24le', '-f', 'wav', p], input=x.astype(np.float32).tobytes(), check=True)
wav, out = sys.argv[1], sys.argv[2]; x, sr = sf.read(wav, dtype='float32'); LIM = -1.25
def peaks(p):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p, '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-ac', '2', out], check=True)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', out, '-f', 'f32le', '-ac', '2', '-ar', '192000', '-'], capture_output=True).stdout
    a = np.abs(np.frombuffer(raw, np.float32).reshape(-1, 2)).max(1); idx = np.where(a > 10 ** (LIM / 20))[0]; seen = []
    for i in idx[np.argsort(a[idx])[::-1]]:
        t = i / 192000
        if all(abs(t - s) > .05 for s, _ in seen): seen.append((t, 20 * np.log10(a[i])))
    return 20 * np.log10(a.max()), seen
for n in range(8):
    sf.write(wav + '.t.wav', x, sr, subtype='PCM_24'); top, seen = peaks(wav + '.t.wav'); print(n, 'true peak %.2f' % top, [(round(t, 2), round(d, 2)) for t, d in seen[:8]])
    if not seen: break
    for t, d in seen:
        i = int((t - 1024 / 48000 * 0) * sr); w = int(.04 * sr); g = 10 ** (-(d - LIM + .6) / 20); k = np.hanning(2 * w)[:, None]; a, b = max(0, i - w), min(len(x), i + w); x[a:b] *= 1 - (1 - g) * k[:b - a]
sf.write(wav, x, sr, subtype='PCM_24')
