"""Original score and mixing, computed locally. No samples, no generated music."""
import json, re, subprocess, wave
from pathlib import Path
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
SR = 48000; TAU = 2 * np.pi
def read(p):
    w = wave.open(str(p)); x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) / 32768
    x = x.reshape(-1, w.getnchannels()); return np.repeat(x, 2, 1) if x.shape[1] == 1 else x
def write(p, x):
    with wave.open(str(p), 'wb') as f: f.setparams((2, 2, SR, 0, 'NONE', '')); f.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
def filt(x, kind, hz, order=2): return sosfilt(butter(order, hz, kind, fs=SR, output='sos'), x, axis=0).astype(np.float32)
class Bus:
    def __init__(s, dur): s.n = int(dur * SR) + 1; s.x = np.zeros((s.n, 2), np.float32)
    def add(s, t, x, g=1., pan=0.):
        i = int(round(t * SR)); j = 0
        if i < 0: j = -i; i = 0
        if x.ndim == 1: x = x[:, None] * np.sqrt(np.array([1 - pan, 1 + pan], np.float32) / 1.)
        m = min(s.n - i, len(x) - j)
        if m > 0: s.x[i:i + m] += x[j:j + m] * g
def hz(n): return 440 * 2 ** ((n - 69) / 12)
def env(x, a, d): return np.minimum(1, x / a) * np.minimum(1, np.maximum(0, d - x) / .05)
_r = np.random.default_rng(1967)
def tone(kind, n, d):
    x = np.arange(int(SR * d)) / SR; a = TAU * hz(n) * x
    if kind == 'vibes': y = (np.sin(a) + .30 * np.sin(4 * a) * np.exp(-9 * x) + .10 * np.sin(10 * a) * np.exp(-30 * x)) * np.exp(-2.6 * x) * (1 + .16 * np.sin(TAU * 5.2 * x)); return y * env(x, .003, d)
    if kind == 'marimba': y = (np.sin(a) + .42 * np.sin(3.93 * a) * np.exp(-22 * x) + .12 * np.sin(9.2 * a) * np.exp(-60 * x)) * np.exp(-6.5 * x); return y * env(x, .002, d)
    if kind == 'keys': y = np.sin(a + .9 * np.exp(-5 * x) * np.sin(a)) + .25 * np.sin(a * 1.003) ; return y * np.exp(-1.3 * x) * env(x, .008, d)
    if kind == 'pad': y = sum(np.sin(a * k + q) / k ** 1.6 for k, q in ((1, 0), (1.004, 1), (2, 2), (2.006, .4), (3, 1.4))); return y * np.minimum(1, x / .5) * np.minimum(1, (d - x) / .6) * .4
    if kind == 'bass': y = (np.sin(a) + .45 * np.sin(2 * a) * np.exp(-5 * x) + .16 * np.sin(3 * a) * np.exp(-9 * x)) * np.exp(-2.3 * x); return np.tanh(1.4 * y) * env(x, .006, d)
    if kind == 'ping': y = np.sin(a + 1.6 * np.exp(-20 * x) * np.sin(3.5 * a)) * np.exp(-7 * x); return y * env(x, .001, d)
def kick(): x = np.arange(int(SR * .3)) / SR; return np.sin(TAU * (46 * x + 2.6 * (1 - np.exp(-34 * x)))) * np.exp(-13 * x)
def brush(d=.16, f=2600): x = np.arange(int(SR * d)) / SR; return filt(_r.normal(size=len(x)), 'highpass', f) * np.minimum(1, x / .012) * np.exp(-x * 5 / d) * .5
def shaker(): return brush(.07, 5200)
def tick(n=88): x = np.arange(int(SR * .05)) / SR; return (np.sin(TAU * hz(n) * x) * .5 + _r.normal(size=len(x)) * .25) * np.exp(-130 * x)
def boom(d=2.2): x = np.arange(int(SR * d)) / SR; return np.sin(TAU * (34 * x + 3.2 * (1 - np.exp(-9 * x)))) * np.exp(-2.4 * x)
def riser(d): x = np.arange(int(SR * d)) / SR; u = x / d; n = _r.normal(size=len(x)); return (filt(n, 'highpass', 1200) * u ** 2.6 * .4 + np.sin(TAU * (110 * x + 90 * x * u)) * u ** 3 * .25) * np.minimum(1, (d - x) / .01)
def room(x, wet=.2, d=1.5):
    m = int(SR * d); ir = _r.normal(size=(m, 2)) * np.exp(-6.2 * np.arange(m) / m)[:, None]; ir = filt(filt(ir, 'lowpass', 5200), 'highpass', 220); ir /= np.sqrt((ir ** 2).sum(0))
    return x + wet * np.stack([fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in (0, 1)], 1).astype(np.float32)
def loopto(x, d, fade=.4):
    n = int(d * SR); k = min(int(.25 * SR), len(x) // 3); y = x.copy(); r = np.linspace(0, 1, k)[:, None]
    while len(y) < n: y = np.concatenate([y[:-k], y[-k:] * (1 - r) + x[:k] * r, x[k:]])
    return shape(y[:n], fade, fade)
def shape(x, a=.01, b=.05):
    x = x.copy(); n = len(x); i = min(n, int(a * SR)); j = min(n, int(b * SR))
    if i: x[:i] *= np.linspace(0, 1, i)[:, None]
    if j: x[n - j:] *= np.linspace(1, 0, j)[:, None]
    return x
def peak(x, v=.5): return x * (v / max(1e-6, np.abs(x).max()))
def rmsnorm(x, db=-24): return x * (10 ** (db / 20) / max(1e-6, np.sqrt((x ** 2).mean())))
def curve(dur, pts):
    """Automation: [(time, gain)...] linear."""
    t = np.arange(int(dur * SR) + 1) / SR; return np.interp(t, *zip(*pts)).astype(np.float32)[:, None]
def polish(v, tmp):
    write(tmp, np.repeat(v[:, None], 2, 1) * .9); out = str(tmp) + '.p.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(tmp), '-af', 'highpass=f=75,equalizer=f=240:t=q:w=1:g=-1.5,equalizer=f=3400:t=q:w=1.2:g=2,acompressor=threshold=-22dB:ratio=2.6:attack=8:release=120:makeup=2,deesser=i=0.25', '-ar', '48000', '-c:a', 'pcm_s16le', out], check=True)
    x = read(out)[:len(v)]; Path(out).unlink(); Path(tmp).unlink(); return np.pad(x, ((0, len(v) - len(x)), (0, 0)))
def duck(v, depth_db=-9.):
    e = np.abs(v).max(1); k = int(.02 * SR); e = np.sqrt(np.convolve(e ** 2, np.ones(k) / k, 'same')); on = (e > .015).astype(np.float32); a = int(.12 * SR); w = np.concatenate([np.linspace(0, 1, a), np.ones(int(.30 * SR)), np.linspace(1, 0, a * 2)])
    on = np.clip(fftconvolve(on, w / w.sum(), 'same') * 1.8, 0, 1); return (10 ** (depth_db * on / 20)).astype(np.float32)[:, None]
def measure(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(path), '-af', 'loudnorm=I=-14:TP=-1.2:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return json.loads(re.findall(r'\{[^{}]+\}', r)[-1])
def master(x, out, target=-14.):
    """Gain to target loudness, then a look-ahead limiter. Written as 48k stereo."""
    raw = Path(str(out) + '.raw.wav'); write(raw, x / max(1, np.abs(x).max() / .98)); m = measure(raw); g = target - float(m['input_i'])
    for _ in range(3):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-af', f'volume={g}dB,aresample=192000,alimiter=limit=0.82:attack=3:release=60:level=false,aresample=48000', '-c:a', 'pcm_s16le', str(out)], check=True); m = measure(out); err = target - float(m['input_i'])
        if abs(err) < .25: break
        g += err
    raw.unlink(); return m
