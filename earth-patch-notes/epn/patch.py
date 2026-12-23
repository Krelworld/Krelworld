"""Re-render only part of a finished long film:  python3 -m epn.patch episodes/10-complete-history 470.2 494.9
Cuts at the film's own keyframes, renders the seconds in between, and joins them without touching the rest or the sound."""
import importlib, json, os, subprocess, sys
from multiprocessing import Pool
from pathlib import Path
if __name__ == '__main__':
    ep = Path(sys.argv[1]).resolve(); a, b = float(sys.argv[2]), float(sys.argv[3]); sys.path.insert(0, str(ep)); F = importlib.import_module('film'); from epn import stage
    mp4 = next(ep.glob('exports/*-final.mp4')); run = lambda *c: subprocess.run(['ffmpeg', '-v', 'error', '-y', *map(str, c)], check=True)
    keys = [float(x.split(',')[0]) for x in subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-skip_frame', 'nokey', '-read_intervals', f'{max(0, a - 12)}%{b + 12}', '-show_entries', 'frame=pts_time', '-of', 'csv=p=0', str(mp4)], capture_output=True, text=True).stdout.split() if x.strip(',')]
    t0, t1 = max(k for k in keys if k <= a), min([k for k in keys if k >= b], default=None); last = t1 is None; t1 = round(F.DUR * 30) / 30 if last else t1; i0, i1 = round(t0 * 30), round(t1 * 30); print(f'replacing {t0:.2f} to {t1:.2f}: {i1 - i0} frames')
    tmp = ep / 'exports/patch.parts'; tmp.mkdir(exist_ok=True); n = 8; e = [i0 + round((i1 - i0) * k / n) for k in range(n + 1)]
    with Pool(os.cpu_count()) as p: list(p.imap_unordered(stage._chunk, [(F.frame, e[k], e[k + 1], str(tmp / f'{k}.mkv'), (stage.OW, stage.OH)) for k in range(n)]))
    (tmp / 'l.txt').write_text(''.join(f"file '{k}.mkv'\n" for k in range(n)))
    run('-f', 'concat', '-i', tmp / 'l.txt', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-tune', 'animation', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-profile:v', 'high', '-video_track_timescale', '15360', tmp / 'mid.mp4')
    run('-i', mp4, '-map', '0:v', '-c', 'copy', '-frames:v', i0, tmp / 'pre.mp4'); last or run('-ss', f'{t1 + .001:.3f}', '-i', mp4, '-map', '0:v', '-c', 'copy', tmp / 'post.mp4')
    (tmp / 'j.txt').write_text(f"file 'pre.mp4'\nduration {i0 / 30:.6f}\nfile 'mid.mp4'\nduration {(i1 - i0) / 30:.6f}\n" + ('' if last else "file 'post.mp4'\n")); new = tmp / 'new.mp4'
    run('-f', 'concat', '-i', tmp / 'j.txt', '-i', mp4, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-movflags', '+faststart', new)
    pts = lambda f: sorted(float(l.strip(',')) for l in subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts_time', '-of', 'csv=p=0', str(f)], capture_output=True, text=True).stdout.split())
    exact = lambda f: all(abs(v * 30 - i) < .1 for i, v in enumerate(pts(f)))            # every frame on its own thirtieth of a second, none missing or doubled
    q = pts(new); off = [round(k + 3 - q[k + 3] * 30) for k in ((i0, i0) if last else (i0, i1))]                  # MP4 joins can slip by a frame; put each piece back on time
    if any(off): fix = tmp / 'fixed.mp4'; e = f'+512*({off[0]}*gte(N\\,{i0})+{off[1] - off[0]}*gte(N\\,{i1}))'; run('-i', new, '-map', '0', '-c', 'copy', '-bsf:v', f'setts=pts=PTS{e}:dts=DTS{e}', '-movflags', '+faststart', fix); new = fix
    count = lambda f: int(json.loads(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-count_packets', '-show_streams', '-of', 'json', str(f)], capture_output=True, text=True).stdout)['streams'][0]['nb_read_packets'])
    x, y = count(mp4), count(new); print('frames', x, '->', y); assert x == y and exact(new), 'the join is not frame-exact; the old film is untouched'
    os.replace(new, mp4); [f.unlink() for f in tmp.iterdir()]; tmp.rmdir()
