"""Episode 8. The Jupiter Incident of 2011: a space disaster that did not happen, and the crew that did.
python3 film.py stills | draft | final     Timing follows the narration take, so a re-record re-cuts the film.
No real streamer and no meme character is drawn or named. The keys are door keys.
"""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
import cv2
from epn.silly import *
R = str(EP / 'assets/raw') + '/'; TAU = 2 * math.pi
TAKE = 11
S = Script(EP, TAKE, gaps=[.35, .2, .35, .35, .3, .95, .5], lead=.15, tail=3.2, maxgap=.14, cast={0: [('captain', .35)], 3: [('caller', .4)]})
CAPS = S.captions(); T = S.at; V = Talk(S)
B = lambda n: back(R + n + '_00.png').copy()
def parts(n, k=3):
    """Cut a sheet into its k separate objects."""
    im = cut(R + n + '_00.png'); w = im.width // 1; a = np.array(im)[..., 3].any(0); xs = np.flatnonzero(a); cuts = [xs[0]]; gaps = sorted(((xs[i + 1] - xs[i], i) for i in range(len(xs) - 1)), reverse=True)[:k - 1]; runs = []; s = 0
    for i in sorted(g[1] for g in gaps): runs.append((xs[s], xs[i] + 1)); s = i + 1
    runs.append((xs[s], xs[-1] + 1)); return [im.crop((int(x0), 0, int(x1), im.height)).crop(im.crop((int(x0), 0, int(x1), im.height)).getbbox()) for x0, x1 in runs]
KEYS, CREW, FIGS, TOYS, PROBE = parts('keys'), parts('crew'), parts('figures'), parts('toys'), cut(R + 'probe_00.png')
def spin(im, s, x, y, z=1., rot=0.):
    s = s.resize((max(1, round(s.width * z)), max(1, round(s.height * z))), 0); s = s.rotate(rot, resample=0, expand=True) if rot else s; im.paste(s, (round(x - s.width / 2), round(y - s.height / 2)), s)
def stars(im, t, y1=300, n=26):
    d = ImageDraw.Draw(im)
    for k in range(n):
        r = random.Random(k * 11); x, y = r.random() * 360, r.random() * y1
        if math.sin(t * (1 + 2 * r.random()) + k) > .55: d.point((x, y), fill='#ffffff'); d.point((x + 1, y), fill='#9db4ff'); d.point((x - 1, y), fill='#9db4ff')
def cockpit(t, keys=8, crew=True, alarm=1.):
    im = B('cockpit'); p = .5 + .5 * math.sin(t * 7); L = Light((.95 + .15 * p * alarm, .85, .9)); L.pool(60, 118, 90, '#ff3a2a', 1.1 * p * alarm); L.pool(318, 214, 90, '#ff3a2a', 1.1 * p * alarm); L.pool(180, 250, 150, '#ffc48a', .35); im = L.apply(im); d = ImageDraw.Draw(im)
    for k in range(16):
        q = (t * 1.9 + k / 16) % 1; r = random.Random(k); an = r.random() * TAU; d.point((258 + 60 * q * math.cos(an), 92 + 60 * q * math.sin(an) + 60 * q * q), fill='#ffe08a') if alarm else None
    if crew:
        for i, (x, y) in enumerate(((78, 420), (184, 356), (292, 430))): spin(im, CREW[i], x + 9 * math.sin(t * 2.1 + i * 2), y + 10 * math.sin(t * 2.7 + i), 1.05, 12 * math.sin(t * 2 + i * 1.4))
    for k in range(keys):
        r = random.Random(k * 3 + 1); q = (t * (.55 + .4 * r.random()) + r.random()) % 1; side = -1 if k % 2 else 1; x = mix(180 - side * 260, 180 + side * 260, q); y = 130 + 330 * r.random() + 30 * math.sin(q * 9 + k); spin(im, KEYS[k % 3], x, y, .6 + .5 * r.random(), (t * 260 * side + k * 50) % 360)
    return im
def planet(t, probe=None):
    im = B('planet'); stars(im, t); L = Light((1.05, 1.05, 1.08)); L.pool(180, 420, 200, '#ffd9a8', .2); im = L.apply(im)
    if probe: x, y, z = probe; spin(im, PROBE, x, y, z, 6 * math.sin(t * .5))
    return im
def desk(t, stolen=0):
    im = back(str(EP.parent / '05-drum/assets/raw/desk_00.png')).copy(); P = Image.new('RGB', (100, 66), '#0b1030')
    if not stolen: v = cockpit(t, 5).resize((100, 178), Image.Resampling.BOX).crop((0, 42, 100, 108)); P.paste(v, (0, 0))
    else:
        d = ImageDraw.Draw(P); d.rectangle((0, 44, 100, 66), fill='#3f8f4a'); d.rectangle((34, 38, 66, 46), fill='#c9d4ec', outline='#0b1030'); d.ellipse((38, 34, 62, 41), fill='#8f9cc0'); g = Image.new('RGBA', (100, 66), (0, 0, 0, 0)); text(g, 50, 15, 'STOLEN', 'm', PINK if int(t * 6) % 2 else CREAM); P.paste(g, (0, 0), g)
    im.paste(P, (133, 298)); L = Light((1.1, 1.1, 1.15)); L.pool(183, 330, 150, '#ffb08a' if not stolen else '#bfe8ff', .4, .03); return L.apply(im)
@lru_cache(None)
def padplate():
    """The launch pad without its rocket, and the rocket by itself."""
    im = back(R + 'pad_00.png').copy(); box = (174, 103, 202, 374); r = im.crop(box); a = np.asarray(im).copy(); src = a[box[1]:box[3], 206:206 + 28][:, ::-1]; m = Image.new('L', r.size, 0); d = ImageDraw.Draw(m); d.polygon([(12, 0), (16, 0), (22, 14), (25, 26), (25, 250), (27, 270), (2, 270), (3, 250), (3, 26), (6, 14)], fill=255); a[box[1]:box[3], box[0]:box[2]] = np.where((cv2.dilate(np.asarray(m), np.ones((5, 7), np.uint8)) > 0)[..., None], src, a[box[1]:box[3], box[0]:box[2]]); r = r.convert('RGBA'); r.putalpha(m); return Image.fromarray(a), r
def pad(t, up):
    im, r = padplate(); im = im.copy(); y = 103 - 26 * up ** 2.1; d = ImageDraw.Draw(im)
    if up > 0:
        for k in range(90):
            q = random.Random(k); age = (t * (.5 + q.random() * .4) + q.random()) % 1; sx = 188 + (q.random() - .5) * 230 * age * min(1, up); sy = 384 - 60 * age * q.random() + 8; rr = 8 + 24 * age; c = mix(255, 190, age); d.ellipse((sx - rr, sy - rr * .7, sx + rr, sy + rr * .7), fill=(round(c), round(c * .95), round(c * .93)))
        for k in range(26): q = random.Random(k * 7 + int(t * 24)); f = q.random(); fl = min(95, max(6, 372 - y - 262 + 95 * min(1, up / 1.4) - 0)) if y + 262 < 372 else 6; fl = min(fl, max(4, 384 - (y + 266))) if y > 40 else 95; d.ellipse((188 - 9 * (1 - f) - 2, y + 262 + fl * f, 188 + 9 * (1 - f) + 2, y + 270 + fl * f), fill=('#fff6d0', '#ffd45e', '#ff9a3c')[min(2, int(f * 3))])
    im.paste(r, (174, round(y)), r); L = Light((1.05, 1.05, 1.05)); L.pool(188, min(400, y + 300), 170, '#ffb45e', .9 * min(1, up)) if up > 0 else None; return L.apply(im)
def deck(t, n=3, toys=False, z=.82):
    im = B('deck'); stars(im, t, 120, 14); L = Light((1.12, 1.08, 1.05)); L.pool(178, 82, 80, '#ffdf9e', .5 + .05 * math.sin(t * 3)); im = L.apply(im); s = TOYS if toys else FIGS; d = ImageDraw.Draw(im)
    for i, x in enumerate((92, 180, 268)):
        if i < n: p = s[i]; p = p.resize((round(p.width * z), round(p.height * z)), 0); d.ellipse((x - p.width * .45, 340, x + p.width * .45, 350), fill='#5a3208'); im.paste(p, (round(x - p.width / 2), round(346 - p.height)), p)
    if n >= 3 and not toys: q = (t % 1.6) / 1.6; c = '#ffffff'; x, y = 268 - 24, 346 - 86; [d.line((x - 5, y, x + 5, y), fill=c), d.line((x, y - 5, x, y + 5), fill=c)] if q < .14 else None
    return im

CAPT, CALL = T('captain'), T('caller'); CEND = T('captain', end=True)
NOPE = T(0) - .14; NAME = T(1) - .14; BOX = T(1, 'black') - .1; FAME = T(1, 'the') - .1; KEYED = T(1, "they're") - .12; MADE = T(2) - .14; RING = T(2, 'ringing') - .1; CAL = CALL - .1; ODD = T(3) - .14; LIFT = T(3, 'mission') - .1; WHO = T(4) - .14; TINY = T(5) - .12; LEGO = T(5, 'lego') - .12; FLY = T(6) - .14; LAND = T(6, 'nowhere') - .2; NONE = T(7) - .14; END = T(7, end=True) + .1
def the_crew():
    ks = [i for i, w in enumerate(CAPS) for x in w if x[0].lower().startswith('crew')]; return ks
FAME = next(x[1] for c in CAPS for x in c if x[0].lower().startswith('crew')) - .28
CUTS = [0, CAPT + 2.0, NOPE, NAME, BOX, FAME, KEYED, MADE, RING, CAL, ODD, LIFT, WHO, T(4, 'jupiter'), T(4, 'juno'), TINY, LEGO, FLY, LAND, NONE, END]
def scene(t):
    h = hud(); cap_y = 484; cam = (1., 180, 320); hot = PINK if any(V.on(t, n) for n in S.cast) else AMBER; d = ImageDraw.Draw(h)
    if t < NAME:
        dead = t >= NOPE; tt = NOPE if dead else t; im = cockpit(tt, 3 + min(9, int(tt * 3))); s = 0 if dead else 1; q = min(1, t / NOPE); cam = (mix(1.12, 1.35, q), 180 + 4 * s * math.sin(t * 61), 340 + 3 * s * math.sin(t * 47))
        if dead: a = np.asarray(im).mean(2, keepdims=True); im = Image.fromarray(np.repeat(a * .8, 3, 2).astype(np.uint8)); stamp(h, 170, 150, 'DID NOT HAPPEN', CORAL, t, T(0, 'did') - .05, -5)
        else: plate(h, 24, 56, 178, 80, CORAL); d.ellipse((34, 63, 44, 73), fill='#ff4a4a') if int(t * 3) % 2 == 0 else None; text(h, 52, 68, 'BLACK BOX, 2011', 's', CREAM, 'lm', 0)
        if not dead and int(t * 20) % 17 == 0: im = grade(im, (1.5, 1.3, 1.3), (24, 10, 10))
    elif t < BOX: q = (t - NAME) / (BOX - NAME); im = planet(t); cam = (mix(1.25, 1.1, q), 180, 350); tag(h, 60, 'JUPITER INCIDENT', '2011, APPARENTLY', AMBER)
    elif t < FAME:
        im = cockpit(t, 4, True, .5); cam = (1.2, 180, 330); tag(h, 60, 'BLACK BOX', None, CORAL); plate(h, 40, 98, 300, 146, '#3a4a7c')
        for k in range(62): a = abs(math.sin(k * .9 + t * 9) * math.sin(k * .31 + t * 3)) * 19 + 1; d.line((48 + 4 * k, 122 - a, 48 + 4 * k, 122 + a), fill=CORAL)
    elif t < KEYED: im = cockpit(t, 0, True, .3); cam = (1.45, 184, 400); tag(h, 60, 'FAMOUS STREAMERS', 'NOT PICTURED:', SKY)
    elif t < MADE:
        q = (t - KEYED) / (MADE - KEYED); im = planet(t); r = ease(t, KEYED, KEYED + 1.2); [spin(im, KEYS[i], x, mix(700, y, r) + 5 * math.sin(t * 2 + i), z, 5 * math.sin(t * 1.3 + i)) for i, (x, y, z) in enumerate(((84, 300, 1.35), (276, 300, 1.35), (180, 260, 1.9)))]; k = T(1, 'keys'); cam = (1.1 + (.12 if t > k else .06 * q), 180, 320)
        if t > k - .05: tag(h, 60, 'THE KEYS', 'ALIENS KNOWN AS', AMBER)
    elif t < RING: q = (t - MADE) / (RING - MADE); im = desk(t); cam = (mix(1.3, 2.0, q), 183, mix(370, 345, q)); tag(h, 60, '21 NOVEMBER 2026', 'EARLIEST KNOWN VIDEO', AMBER)
    elif t < ODD:
        call = t > CAL; im = desk(t, 1); k = ease(t, CAL, CAL + .15); j = 2 * math.sin(t * 43) if V.on(t, 'caller') else 0; cam = (mix(2.0, 2.45, k), 183 + j, 338); note(h, 56, 'OUR RE-ENACTMENT') if call else note(h, 56, 'CONTAINS REAL AUDIO OF THIS')
        if t > T(2, 'stolen') - .1 and not call: tag(h, 82, 'BRAINROT', 'MISSING:', PINK)
        if call: tag(h, 82, 'POLICE', 'ON THE LINE:', PINK)
    elif t < WHO:
        up = max(0, t - LIFT) * 1.05; q = (t - ODD) / (WHO - ODD); im = pad(t, up); s = min(1, up) * 1.6; cam = (mix(1.35, 1.0, ease(t, ODD, LIFT + .8)), 184 + s * math.sin(t * 53), mix(330, 320, q) + s * math.sin(t * 41)); tag(h, 60, '5 AUGUST 2011', 'THIS HAPPENED', MINT) if t > T(3, 'august') - .08 else None
        cap_y = 484
    elif t < TINY:
        a = [T(4, 'galileo'), T(4, 'jupiter'), T(4, 'and')]; n = sum(t > x - .08 for x in a); im = deck(t, n); f = [(1.9, 100), (1.9, 180), (1.9, 262)][max(0, n - 1)]; cam = (f[0] + .02 * math.sin(t), f[1], 296); lab = [('GALILEO', 'ASTRONOMER', AMBER), ('JUPITER', 'GOD', SKY), ('JUNO', 'GODDESS, INVESTIGATOR', MINT)][max(0, n - 1)]; tag(h, 60, *lab)
        if n == 3 and t > T(4, 'magnifying') - .1: cam = (3.0, 252, 262)
    elif t < FLY:
        k = ease(t, TINY, TINY + .5); lego = t > LEGO; im = deck(t, 3, lego, .82 if lego else .5); cam = ((1.3 + .16 * (t - LEGO), 180, 312) if lego else (mix(1.9, 1.15, k), 180, mix(296, 316, k)))
        if not lego: plate(h, 88, 60, 252, 106, AMBER); [d.line((100 + 7 * i, 70, 100 + 7 * i, 70 + (12 if i % 5 == 0 else 7)), fill=CREAM) for i in range(21)]; text(h, 170, 94, '1.5 INCHES', 'm', AMBER, outline=0)
        else: stamp(h, 170, 100, 'LEGO', AMBER, t, LEGO + .02, -5, 'big')
    elif t < NONE:
        q = ease(t, FLY, LAND + .6); im = planet(t, (mix(-30, 196, q), mix(120, 238, q) + 4 * math.sin(t * 1.4), 1.15)); cam = (1.06, 180, 316)
        if t < LAND: tag(h, 60, '4 JULY 2016', 'ARRIVED', MINT)
        else: stamp(h, 170, 92, 'NO GROUND', CORAL, t, T(6, 'nowhere') - .05, -4)
    else:
        im = planet(t, (196 + 5 * math.sin(t * .8), 238 + 4 * math.sin(t * 1.4), 1.15)); cam = (1.06 + .02 * (t - NONE), 180, 312); tag(h, 60, '0', 'KEYS REPORTED', MINT)
        if t > END: q = (t - END) / (S.duration - END); spin(im, KEYS[0], mix(400, 40, q), mix(120, 190, q), .8, t * 40 % 360)
    caption(h, CAPS, t, cap_y, hot); return im, cam, h
def frame(t): im, cam, h = scene(t); return finish(shoot(im, *cam), h)
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills': stills(frame, [float(x) for x in sys.argv[3:]] or [round(a + f * (b - a), 2) for a, b in zip(CUTS, CUTS[1:] + [S.duration]) for f in ((.25, .85) if b - a > 1.9 else (.6,))], sys.argv[2])
    elif mode == 'cuts': print(S.duration, [round(c, 2) for c in CUTS], [(n, round(T(n), 2), round(T(n, end=True), 2)) for n in S.cast])
    else:
        from mix import mixdown; wav = mixdown(); render(frame, S.duration, wav, EP / 'exports' / ('draft.mp4' if mode == 'draft' else 'jupiter-final.mp4'), mode == 'draft'); S.srt(EP / 'exports/jupiter.srt')
