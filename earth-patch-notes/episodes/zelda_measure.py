"""Measure what changed between versions of a game, from our own footage.

Three tools. Each prints a table; nothing here needs anyone's word for anything.

  look  <scenes.csv> <out_prefix>
        Brightness, darkness, colour and haze for matched moments in each version.
        scenes.csv columns: scene,version,file,time[,crop]
          file  a video or a still image
          time  seconds into the video (ignored for stills)
          crop  optional x:y:w:h in source pixels, for example the top screen of a two-screen capture
        Writes <out_prefix>.md (table) and <out_prefix>.png (the frames side by side with their numbers).

  fps   <video> <start_seconds> <duration_seconds> [crop]
        How many different pictures per second the game actually drew, whatever the file's frame rate.

  tonal <video> <start_seconds> <duration_seconds>
        Whether the sound in that stretch holds steady pitches (music) or is noise alone (rain, wind).

What the numbers mean
  luma      average brightness, 0 (black) to 100 (white), Rec. 709 weights on the gamma-encoded picture
  dark      share of the picture darker than 10 on that scale
  p10, p90  the brightness below which the darkest tenth, and nine tenths, of the picture falls
  sat       average colour saturation, 0 to 100
  floor     how far the darkest parts of the picture are lifted off black (2nd percentile of the dark channel,
            0 to 100). Fog and mist raise it; a clear dark room keeps it near zero.
  contrast  (p90 - p10) / (p90 + p10), 0 to 1. Fog flattens it; hard light raises it.
  detail    edge energy (variance of the Laplacian), scaled to a 480-line picture so resolutions compare

Limits to state alongside any result
  The numbers describe the recording, not the console. Capture device, emulator settings, a filter, HDR tone
  mapping or a handheld's screen brightness all shift them. Record how each file was captured. Compare like with
  like: the same room, the same time of day in the game, the same camera position, no menu or text box on screen.
"""
import csv
import subprocess
import sys

import cv2
import numpy as np


def grab(path, t, n=5, span=0.5):
    """n frames spread over span seconds starting at t, as BGR arrays; a still image gives one frame."""
    if path.lower().endswith(('.png', '.jpg', '.jpeg', '.webp', '.bmp')):
        im = cv2.imread(path)
        if im is None:
            raise SystemExit('cannot read ' + path)
        return [im]
    cap = cv2.VideoCapture(path)
    if not cap.isOpened():
        raise SystemExit('cannot open ' + path)
    out = []
    for i in range(n):
        cap.set(cv2.CAP_PROP_POS_MSEC, (t + span * i / max(1, n - 1)) * 1000)
        ok, f = cap.read()
        if ok:
            out.append(f)
    cap.release()
    if not out:
        raise SystemExit('no frame at %.2fs in %s' % (t, path))
    return out


def crop(im, spec):
    """Apply x:y:w:h, or trim black borders when no crop is given."""
    if spec:
        x, y, w, h = (int(v) for v in spec.split(':'))
        return im[y:y + h, x:x + w]
    g = im.max(axis=2)
    rows = np.where(g.max(axis=1) > 12)[0]
    cols = np.where(g.max(axis=0) > 12)[0]
    if len(rows) < 8 or len(cols) < 8:
        return im
    return im[rows[0]:rows[-1] + 1, cols[0]:cols[-1] + 1]


def metrics(im):
    b, g, r = (im[..., i].astype(np.float32) / 255 for i in range(3))
    y = 0.2126 * r + 0.7152 * g + 0.0722 * b
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    k = max(3, int(round(min(im.shape[:2]) / 32)) | 1)
    darkch = cv2.erode(np.minimum(np.minimum(r, g), b), np.ones((k, k), np.uint8))
    small = cv2.resize(y, (int(round(480 * im.shape[1] / im.shape[0])), 480), interpolation=cv2.INTER_AREA)
    return {
        'luma': 100 * float(y.mean()),
        'dark': 100 * float((y < 0.10).mean()),
        'p10': 100 * float(np.percentile(y, 10)),
        'p90': 100 * float(np.percentile(y, 90)),
        'sat': 100 * float(hsv[..., 1].mean()) / 255,
        'floor': 100 * float(np.percentile(darkch, 2)),
        'contrast': float((np.percentile(y, 90) - np.percentile(y, 10)) /
                          max(1e-6, np.percentile(y, 90) + np.percentile(y, 10))),
        'detail': float(cv2.Laplacian(small, cv2.CV_32F).var()) * 1e4,
    }


KEYS = ['luma', 'dark', 'p10', 'p90', 'floor', 'contrast', 'sat', 'detail']


def look(csv_path, out):
    rows = [r for r in csv.DictReader(open(csv_path)) if r.get('scene')]
    lines = ['| scene | version | ' + ' | '.join(KEYS) + ' |', '|---|---|' + '---|' * len(KEYS)]
    tiles, results = [], {}
    for r in rows:
        frames = [crop(f, r.get('crop', '').strip()) for f in grab(r['file'], float(r.get('time') or 0))]
        m = {k: float(np.mean([metrics(f)[k] for f in frames])) for k in KEYS}
        results[(r['scene'], r['version'])] = m
        lines.append('| %s | %s | ' % (r['scene'], r['version']) + ' | '.join(('%.2f' if k == 'contrast' else '%.1f') % m[k] for k in KEYS) + ' |')
        f = frames[len(frames) // 2]
        t = cv2.resize(f, (int(round(270 * f.shape[1] / f.shape[0])), 270), interpolation=cv2.INTER_AREA)
        pad = np.full((270 + 44, 480, 3), 18, np.uint8)
        x0 = (480 - min(480, t.shape[1])) // 2
        pad[:270, x0:x0 + min(480, t.shape[1])] = t[:, :480]
        cv2.putText(pad, '%s / %s' % (r['scene'][:22], r['version'][:12]), (8, 288), cv2.FONT_HERSHEY_SIMPLEX, 0.5,
                    (235, 235, 235), 1, cv2.LINE_AA)
        cv2.putText(pad, 'luma %.0f  dark %.0f%%  floor %.0f  contrast %.2f' % (m['luma'], m['dark'], m['floor'], m['contrast']),
                    (8, 306), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (150, 220, 255), 1, cv2.LINE_AA)
        tiles.append((r['scene'], pad))
    scenes = list(dict.fromkeys(s for s, _ in tiles))
    width = max(sum(1 for s, _ in tiles if s == sc) for sc in scenes)
    sheet = np.full((len(scenes) * 314, width * 480, 3), 18, np.uint8)
    for i, sc in enumerate(scenes):
        for j, (_, pad) in enumerate([t for t in tiles if t[0] == sc]):
            sheet[i * 314:(i + 1) * 314, j * 480:(j + 1) * 480] = pad
    cv2.imwrite(out + '.png', sheet)
    open(out + '.md', 'w').write('\n'.join(lines) + '\n')
    print('\n'.join(lines))
    return results


def fps(path, start, dur, spec=''):
    cap = cv2.VideoCapture(path)
    rate = cap.get(cv2.CAP_PROP_FPS) or 30
    cap.set(cv2.CAP_PROP_POS_MSEC, start * 1000)
    prev, diffs = None, []
    for _ in range(int(round(dur * rate))):
        ok, f = cap.read()
        if not ok:
            break
        g = cv2.cvtColor(cv2.resize(crop(f, spec), (320, 240), interpolation=cv2.INTER_AREA),
                         cv2.COLOR_BGR2GRAY).astype(np.float32)
        if prev is not None:
            diffs.append(float(np.abs(g - prev).mean()))
        prev = g
    cap.release()
    d = np.array(diffs)
    if len(d) < 10:
        raise SystemExit('too few frames')
    # Repeated frames differ only by compression noise; new frames differ by motion. Split the two groups.
    thr = max(0.15, 0.25 * float(np.percentile(d, 90)))
    new = int((d > thr).sum())
    est = new / (len(d) / rate)
    print('file frame rate %.2f; frames compared %d; new pictures %d; effective rate %.1f per second'
          % (rate, len(d), new, est))
    print('note: choose a stretch with constant movement (running, camera turning); a still scene reads as zero.')
    return est


def tonal(path, start, dur):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(start), '-t', str(dur), '-i', path, '-ac', '1',
                          '-ar', '22050', '-f', 'f32le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.float32)
    if len(x) < 22050:
        raise SystemExit('no audio in that stretch')
    n, hop = 2048, 512
    win = np.hanning(n)
    spec = np.array([np.abs(np.fft.rfft(win * x[i:i + n])) for i in range(0, len(x) - n, hop)]) + 1e-9
    band = spec[:, 10:700]                                   # roughly 110 Hz to 7.5 kHz
    flat = float(np.mean(np.exp(np.log(band).mean(axis=1)) / band.mean(axis=1)))
    padded = np.pad(band, ((0, 0), (15, 15)), mode='edge')
    floor = np.median(np.lib.stride_tricks.sliding_window_view(padded, 31, axis=1), axis=2)
    peaks = band > 6.0 * floor                               # a bin standing about 15 dB above its neighbours
    held = peaks[:-8].copy()
    for k in range(1, 9):                                    # the same bin (or a neighbour) for about 0.2 seconds
        nxt = peaks[k:len(peaks) - 8 + k]
        held &= nxt | np.roll(nxt, 1, axis=1) | np.roll(nxt, -1, axis=1)
    share = float(held.any(axis=1).mean()) if len(held) else 0.0
    level = 20 * np.log10(float(np.sqrt((x ** 2).mean())) + 1e-9)
    verdict = 'pitched sound present (music or a held tone)' if share > 0.30 else (
        'noise only (no steady pitch)' if share < 0.08 else 'unclear: listen')
    print('level %.1f dBFS; spectral flatness %.3f; time with a held pitch %.0f%%; %s'
          % (level, flat, 100 * share, verdict))
    return share


if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) >= 3 and a[0] == 'look':
        look(a[1], a[2])
    elif len(a) >= 4 and a[0] == 'fps':
        fps(a[1], float(a[2]), float(a[3]), a[4] if len(a) > 4 else '')
    elif len(a) >= 4 and a[0] == 'tonal':
        tonal(a[1], float(a[2]), float(a[3]))
    else:
        print(__doc__)
