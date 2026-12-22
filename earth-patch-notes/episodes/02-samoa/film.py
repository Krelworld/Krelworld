"""Episode 2. Why Samoa deleted a Friday.
python3 film.py stills | draft | final     Every date and clock on screen comes from zoneinfo, not from the script.
"""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.stage import *
from epn.carto import Map
from datetime import datetime, timezone, timedelta
from zoneinfo import ZoneInfo
import random
R = str(EP / 'assets/raw') + '/'
TAKE = 101
S = Script(EP, TAKE, gaps=[.4, .6, .5, .5, .5, .6, .55, .6], lead=.15, tail=1.35, maxgap=.26, subs=[('december twenty-ninth', 'December 29th')])
CAPS = S.captions(); T = S.at
APIA, AKL = ZoneInfo('Pacific/Apia'), ZoneInfo('Pacific/Auckland')
def stamp(zone, utc): z = utc.astimezone(zone); return z.strftime('%a').upper(), z.strftime('%-I:%M'), z.strftime('%p'), z
UTC = lambda *a: datetime(*a, tzinfo=timezone.utc)
CALL_1 = UTC(2011, 12, 4, 20)       # a Monday 9am in Auckland before the change
CALL_2 = UTC(2011, 12, 9, 20)       # a Friday 10am in Apia before the change
CALL_3 = UTC(2012, 1, 15, 20)       # a Monday 9am in Auckland after it
JUMP = UTC(2011, 12, 30, 10)        # the instant it happened

def bigtext(img, x, y, s, k, c, mul=2, oc=None):
    """Chunky enlarged lettering on the pixel grid."""
    w, h = int(width(s, k)) + 12, 60; t = Image.new('RGBA', (w, h)); text(t, w / 2, h / 2, s, k, c, outline=0); t = t.crop(t.getbbox()); t = t.resize((t.width * mul, t.height * mul), 0); img.paste(t, (round(x - t.width / 2), round(y - t.height / 2)), t)

# ---------------------------------------------------------------- bedroom
@lru_cache(None)
def room(day):
    n = art(R + 'bedroom_00.png', 'RGB')
    if not day: return n
    im = grade(n, (2.0, 1.75, 1.5), (18, 10, 6)); im.paste(art(R + 'bedroom_day_00.png', 'RGB'), (0, 64)); return im
def leaf(im, x, y, top, num, col='#2a2440', drop=0., rot=0):
    """A paper wall calendar page."""
    w, h = 64, 66; p = Image.new('RGBA', (w + 6, h + 6)); d = ImageDraw.Draw(p); d.rectangle((3, 3, w + 2, h + 2), fill='#f3e6c4', outline='#5a3a30'); d.rectangle((3, 3, w + 2, 17), fill='#c9503f')
    text(p, 3 + w / 2, 10, top, 's', CREAM, outline=0); text(p, 3 + w / 2, 43, num, 'huge', col, outline=0)
    if rot: p = p.rotate(rot, expand=True, resample=0)
    if drop:
        a = np.array(p); rng = np.random.default_rng(5).random((p.height // 4 + 1, p.width // 4 + 1)); m = np.kron(rng, np.ones((4, 4)))[:p.height, :p.width]; a[m < drop, 3] = 0; p = Image.fromarray(a)
    s = Image.new('RGB', p.size, (20, 12, 20)); im.paste(s, (round(x - p.width / 2) + 2, round(y - p.height / 2) + 3), p.getchannel('A').point(lambda v: v // 2)); im.paste(p, (round(x - p.width / 2), round(y - p.height / 2)), p)
def bedroom(t):
    wake = T(0, 'when'); u = ease(t, wake - .15, wake + .75); im = room(False)
    L = Light((1, 1, 1)); L.pool(66, 396, 90, '#ffb35c', .10 + .05 * math.sin(t * 5) * math.sin(t * 1.7)); im = L.apply(im)
    if u > 0:
        a, b = np.asarray(im, np.float32), np.asarray(room(True), np.float32); e = np.clip((u * 1.5 - (YY / H) * .5), 0, 1)[..., None]; e = np.floor(e * 8 + ((XX + YY) % 2)[..., None] * .5) / 8; im = Image.fromarray((a + (b - a) * np.clip(e, 0, 1)).clip(0, 255).astype(np.uint8))
        a = np.asarray(im, np.float32).copy(); d = np.abs(((XX + YY * .55 - t * 3) % 120) - 40); beam = np.clip(1 - d / 26, 0, 1) * np.clip((YY - 230) / 60, 0, 1) * np.clip((440 - YY) / 160, 0, 1) * u; im = Image.fromarray((a + (np.floor(beam * 5) / 5)[..., None] * np.array([26, 18, 6])).clip(0, 255).astype(np.uint8))
    sat = T(0, "it's") + .05; gone = T(1, 'friday') - .1
    if t < sat: leaf(im, 180, 292, 'THU  DEC', '29')
    elif t < SPREAD: leaf(im, 180, 292 - round(5 * math.exp(-(t - sat) * 9)), 'SAT  DEC', '31', '#c9503f')
    else:
        q = ease(t, SPREAD, SPREAD + .4); k = ease(t, gone, gone + .7); gap = 72 * (1 - ease(t, gone + .35, gone + .8) * .5)
        leaf(im, 180 - gap * q, 292, 'THU  DEC', '29'); leaf(im, 180 + gap * q, 292, 'SAT  DEC', '31', '#c9503f')
        if k < 1: leaf(im, 180, 292 + 60 * k * k, 'FRI  DEC', '30', '#8a7f78', drop=k)
    z = 1.05 + .04 * t / 6 if t < SPREAD else mix(1.09, 1.42, ease(t, SPREAD - .1, SPREAD + .8)); return im, (z, 180, 330 if t < SPREAD else mix(330, 322, ease(t, SPREAD, SPREAD + .8)))

# ---------------------------------------------------------------- telephone, drawn alive
def ringing(t, t0, n=2):
    """Two warbles then a rest, matching the ring effect."""
    q = (t - t0) % 2.0; return t > t0 and (q < .75 or 1.0 < q < 1.0 and False)
def arcs(d, x, y, t, c=AMBER, n=3, r0=16, face=0):
    for k in range(n):
        r = r0 + k * 9 + (t * 30 % 9)
        for a0, a1 in ((200, 250), (290, 340)): d.arc((x - r, y - r, x + r, y + r), a0, a1, fill=c, width=2)
def phone(t):
    im = art(R + 'phone_00.png', 'RGB').copy(); on = ringing(t, PHONE + .02)
    if on:
        j = (1 if int(t * 30) % 2 else -1); box = (68, 352, 296, 560); src = art(R + 'phone_00.png', 'RGB').crop((70, 366, 212, 468)); m = Image.new('L', src.size, 0); ImageDraw.Draw(m).polygon([(4, 34), (30, 2), (62, 2), (120, 60), (140, 96), (96, 100), (10, 60)], fill=255); im.paste(src, (70 + j, 366 - 1), m)
        d = ImageDraw.Draw(im); arcs(d, 170, 360, t, AMBER, 3, 34); d.rectangle((168, 383, 171, 385), fill='#ff6a4a')
    L = Light((1, 1, 1)); L.pool(175, 440, 150, '#ffb75e', .22 if on else .04); im = L.apply(im); dust(im, t); return im
def dust(im, t):
    d = ImageDraw.Draw(im); rng = random.Random(2)
    for k in range(26):
        x = (rng.randrange(360) + t * (3 + k % 4)) % 360; y = (rng.randrange(420) + 8 * math.sin(t * .6 + k)) % 420
        if math.sin(t * 1.4 + k * 2) > .2: d.point((x, y), fill='#d9a56c')

# ---------------------------------------------------------------- split screen. The divider is the date line.
@lru_cache(None)
def person(on, off):
    a, b = np.asarray(art(R + on, 'RGB')).astype(int), np.asarray(art(R + off, 'RGB')).astype(int); m = (np.abs(a - b).sum(2) > 40).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9))); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5))); m[236:] = 0; return Image.fromarray(m * 255)
def office(place, state, t, ring=False):
    """state: file suffix. People breathe; telephones shake."""
    off = f'{place}_off_00.png'; base = art(R + off, 'RGB') if state == 'off' else art(R + f'{place}_{state}_00.png', 'RGB'); im = base.copy()
    if state != 'off':
        dy = 1 if math.sin(t * 2.1 + (place == 'auck')) > .1 else 0
        if dy: m = person(f'{place}_{state}_00.png', off); im.paste(base, (0, 1), m)
    if ring:
        box = {'samoa': (106, 242, 178, 280), 'auck': (158, 244, 218, 300)}[place]; j = 1 if int(t * 30) % 2 else -1
        g = base.crop(box); im.paste(g.crop((3, 3, g.width - 3, g.height - 3)), (box[0] + 3 + j, box[1] + 3 - (j > 0))); L = Light((1, 1, 1)); x, y = (box[0] + box[2]) / 2, box[1] + 10
        full = Image.new('RGB', (W, H)); full.paste(im, (0, 0)); L.pool(x, y, 70, '#ffb75e', .6, .08); full = L.apply(full); d = ImageDraw.Draw(full); arcs(d, x, y + 4, t, AMBER, 3, 18); im = full.crop((0, 0, 360, 320))
    return im
def dayplate(h, x, y, place, when, c):
    day, clock, ap, _ = when; plate(h, x, y, x + 108, y + 50, c); text(h, x + 54, y + 10, place, 's', CREAM, outline=0); text(h, x + 54, y + 27, {'MON': 'MONDAY', 'SUN': 'SUNDAY', 'FRI': 'FRIDAY', 'SAT': 'SATURDAY', 'THU': 'THURSDAY'}[day], 'm', c, outline=0); text(h, x + 54, y + 42, f'{clock} {ap}', 's', CREAM, outline=0)
def split(t, h, up, down, call, ring=None, joined=0.):
    im = Image.new('RGB', (W, H), INK); im.paste(office('auck', up, t, ring == 'auck').crop((0, 40, 360, 300)), (0, 0)); lo = office('samoa', down, t, ring == 'samoa').crop((0, 56, 360, 320)); im.paste(lo, (0, 304))
    foot = lo.crop((0, 250, 360, 264)).resize((360, 72), 0); im.paste(grade(foot, (.5, .5, .55)), (0, 568)); d = ImageDraw.Draw(im); d.rectangle((0, 258, W, 306), fill=INK)
    a, b = stamp(AKL, call), stamp(APIA, call); same = a[0] == b[0]; c = MINT if same else CORAL
    for y in (259, 304):
        for x in range(-20, W + 20, 16):
            q = (x + t * 14) % (W + 32) - 16; d.rectangle((q, y, q + 9, y + 1), fill=c)
    dayplate(h, 10, 74, 'AUCKLAND', a, MINT if same else (AMBER if up != 'off' else CORAL)); dayplate(h, 10, 312, 'SAMOA', b, MINT if same else (AMBER if down != 'off' else CORAL))
    return im

# ---------------------------------------------------------------- maps. Line positions in degrees; Natural Earth coast.
OLD = [(-180, -72), (-180, -51.5), (-172.5, -45), (-172.5, -15), (-180, -5), (-180, 45)]                     # 172.5W up to 15S, then a slant to 180 at 5S
NEW = [(-180, -72), (-180, -51.5), (-172.5, -45), (-172.5, -15.4), (-171.15, -14.7), (-171.15, -11.0), (-170.6, -8.4), (-172.4, -7.4), (-178.2, -7.4), (-180, -5), (-180, 45)]
def along(P, n=60):
    d = [0]; [d.append(d[-1] + math.dist(a, b)) for a, b in zip(P, P[1:])]; out = []
    for k in range(n):
        s = d[-1] * k / (n - 1); i = max(j for j in range(len(d) - 1) if d[j] <= s + 1e-9); f = (s - d[i]) / (d[i + 1] - d[i]); out.append((mix(P[i][0], P[i + 1][0], f), mix(P[i][1], P[i + 1][1], f)))
    return out
def by_lat(P, lats):
    """Longitude at each latitude for the part of the line near Samoa."""
    out = []
    for la in lats:
        for a, b in zip(P, P[1:]):
            if min(a[1], b[1]) <= la <= max(a[1], b[1]) and a[1] != b[1]: out.append(mix(a[0], b[0], (la - a[1]) / (b[1] - a[1]))); break
    return out
def chart(m, line, west='#2a3f63', east='#1b2447'):
    im = Image.new('RGB', (W, H), east); d = ImageDraw.Draw(im); d.polygon([(-40, -40)] + [(m.xy(*p)[0], max(-40, min(H + 40, m.xy(*p)[1]))) for p in reversed(line)] + [(-40, H + 40)], fill=west)
    for y in range(0, H, 8):
        for x in range((y // 8 % 2) * 6, W, 12):
            c = im.getpixel((x, y)); d.line((x, y, min(W - 1, x + 3), y), fill=tuple(min(255, v + 8) for v in c))
    return im
def glow_line(im, m, line, t, c=AMBER):
    d = ImageDraw.Draw(im); q = [m.xy(*p) for p in line]; d.line(q, fill='#5a3f3a', width=7); L = 0
    for a, b in zip(q, q[1:]):
        n = max(1, int(math.dist(a, b) / 3))
        for k in range(n):
            if (L - t * 14) % 14 < 9: x, y = mix(a[0], b[0], k / n), mix(a[1], b[1], k / n); d.rectangle((x - 1, y - 1, x + 1, y + 1), fill=c)
            L += 3
WIDE = Map(178, -28, 196, 280, 4.35); NEAR = Map(-172.0, -12.3, 172, 262, 37.)
@lru_cache(None)
def wide_land(shift): 
    m = WIDE; im = chart(m, along(NEW if shift else OLD)); m.land(im, 'pacific', skip=('Samoa', 'American Samoa', 'Kiribati'), fill='#4f7a80', line='#a9d8c8'); return im
def pin(im, h, x, y, s, c, t, side=1, z=None):
    d = ImageDraw.Draw(im); r = 4 + 2 * math.sin(t * 5); d.ellipse((x - r - 2, y - r - 2, x + r + 2, y + r + 2), outline=c); d.rectangle((x - 2, y - 2, x + 2, y + 2), fill=c)
def pacific(t, h):
    im = wide_land(False).copy(); m = WIDE; d = ImageDraw.Draw(im); nz, au, sa = m.xy(174.76, -36.85), m.xy(151.2, -33.87), m.xy(-171.77, -13.83); a = T(2, 'samoa'); b = T(2, 'but') + .1
    for (x, y), t0 in ((nz, T(2, 'new')), (au, T(2, 'australia'))):                                 # trade: little moving lights
        u = ease(t, t0 - .15, t0 + .5)
        for k in range(28):
            f = k / 27
            if f <= u: X = mix(sa[0], x, f); Y = mix(sa[1], y, f) - 26 * math.sin(math.pi * f); d.rectangle((X, Y, X + 1, Y + 1), fill=AMBER if (k - int(t * 12)) % 7 == 0 else '#8f7a63')
    e = ease(t, b, b + 1.0)
    if e > 0: P = along(OLD, 240)[::-1]; glow_line(im, m, P[:max(2, int(len(P) * e))], t)
    pin(im, h, *sa, 'SAMOA', MINT, t)
    if t > T(2, 'new') - .1: pin(im, h, *nz, '', CORAL, t)
    if t > T(2, 'australia') - .1: pin(im, h, *au, '', CORAL, t)
    text(im, sa[0] + 8, sa[1] - 14, 'SAMOA', 's', MINT, 'mm')
    if t > T(2, 'new') - .1: text(im, nz[0] + 12, nz[1] + 2, 'AUCKLAND', 's', CREAM, 'lm')
    if t > T(2, 'australia') - .1: text(im, au[0] - 8, au[1] + 2, 'SYDNEY', 's', CREAM, 'rm')
    if e > .5: x = m.xy(180, 0)[0]; text(im, x - 12, 118, 'MONDAY', 'm', AMBER, 'rm'); text(im, x + 12, 118, 'SUNDAY', 'm', BLUE, 'lm')
    return im
@lru_cache(None)
def near_land():
    lay = Image.new('RGBA', (W, H)); NEAR.land(lay, 'pacific', fill='#5d8f86', line='#d4f0d8'); return lay
def closeup(t, h):
    m = NEAR; lats = [-30 + k * .35 for k in range(77)]; a, b = by_lat(OLD, lats), by_lat(NEW, lats); mv = T(5, 'had') - .05; u = clamp((t - mv) / .95)
    e = 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2 if 0 < u < 1 else float(u >= 1); line = [(mix(p, q, e), la) for p, q, la in zip(a, b, lats)]
    im = chart(m, line, '#35506f', '#1b2447'); im.paste(near_land(), (0, 0), near_land()); d = ImageDraw.Draw(im); glow_line(im, m, line, t, MINT if u >= 1 else AMBER)
    for lo, la in ((-172.5, -8.55), (-171.85, -9.17), (-171.24, -9.38)): x, y = m.xy(lo, la); d.rectangle((x - 1, y - 1, x + 1, y + 1), fill='#d4f0d8')
    x, y = m.xy(-172.1, -13.65); text(im, x - 14, y - 26, 'SAMOA', 'm', MINT); x, y = m.xy(-170.7, -14.3); text(im, x + 16, y + 20, 'AMERICAN', 's', CREAM); text(im, x + 16, y + 33, 'SAMOA', 's', CREAM); x, y = m.xy(-171.9, -8.9); text(im, x - 2, y - 20, 'TOKELAU', 's', CREAM)
    return im

# ---------------------------------------------------------------- midnight
def tower(t, h, fw=1.):
    im = art(R + 'midnight_00.png', 'RGB').copy(); L = Light((1, 1, 1)); rng = random.Random(8)
    bursts = [(BELL + .1 + k * .42, rng.randrange(50, 310), rng.randrange(70, 190), rng.choice([AMBER, CORAL, MINT, '#ffd9ff'])) for k in range(20)]; dots = []
    for t0, x, y, c in bursts:
        q = t - t0
        if 0 < q < 1.3 and fw:
            L.pool(x, y, 120, c, .35 * (1 - q / 1.3), .05 * (1 - q / 1.3))
            for k in range(30):
                a = k * 2.399; r = (10 + 34 * ((k * 7 % 10) / 10)) * (1 - math.exp(-q * 4)); dots.append((x + r * math.cos(a), y + r * math.sin(a) + 14 * q * q, c, q))
    im = L.apply(im); d = ImageDraw.Draw(im)
    for x, y, c, q in dots:
        if q < .9 or (int(x + t * 20) % 3): d.rectangle((x, y, x + (q < .7), y + (q < .7)), fill=c if q > .12 else '#ffffff')
    cx, cy = 180, 257; s = (t - BELL) / 60 * 40; mn = min(0, (t - BELL) * .9)                              # the last minute, then straight on past midnight
    for ang, ln, w in ((mn * 6, 12, 2), (mn * .5, 8, 2)): a = math.radians(ang); d.line((cx, cy, cx + ln * math.sin(a), cy - ln * math.cos(a)), fill='#1a1c30', width=w)
    if t > BELL:                                                                                      # crowd bounces
        a = np.asarray(im).copy(); src = a.copy(); 
        for x0 in range(0, 360, 24):
            k = int(round(1.6 * max(0, math.sin(t * 9 + x0)))); 
            if k: a[545 - k:640 - k, x0:x0 + 24] = src[545:640, x0:x0 + 24]
        im = Image.fromarray(a)
    return im
def eve(t, h):
    b = t >= BELL; assert stamp(APIA, JUMP - timedelta(seconds=1))[3].strftime('%a %-d %b') == 'Thu 29 Dec'
    plate(h, 86, 72, 254, 134, AMBER); text(h, 170, 86, 'MIDNIGHT' if b else 'THU 29 DEC', 'm', AMBER, outline=0); text(h, 170, 114, '12:00' if b else '11:59', 'big', CREAM, outline=0)
def compare(t, h):
    """The rule, as a patch note: one row stays, one row changes."""
    a, b = stamp(APIA, JUMP - timedelta(seconds=1))[3], stamp(APIA, JUMP)[3]; assert (b - a).total_seconds() and (a.day, b.day) == (29, 31)
    plate(h, 48, 72, 292, 134, AMBER); q = ease(t, T(5, 'date') - .1, T(5, 'date') + .05)
    text(h, 60, 88, 'CLOCK', 's', CREAM, 'lm', outline=0); text(h, 150, 88, '12:00', 'm', CREAM, outline=0); text(h, 202, 88, '>', 'm', AMBER, outline=0); text(h, 246, 88, '12:00', 'm', CREAM, outline=0)
    text(h, 60, 116, 'DATE', 's', CREAM, 'lm', outline=0); text(h, 150, 116, 'THU 29', 'm', CREAM, outline=0)
    if q > .5: text(h, 202, 116, '>', 'm', AMBER, outline=0); text(h, 246, 116, 'SAT 31', 'm', MINT, outline=0)
def giveback(t, h):
    """The missing Friday drifts off to pay a debt from 1892."""
    im = grade(tower(t, h, 0), (.4, .4, .52)); im = Image.fromarray(cv2.blur(np.asarray(im), (3, 3))); a = T(8, 'handing') - .1; u = ease(t, a, Y1892 - .1); p = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im); rng = random.Random(4)
    for k in range(60):                                                                     # years streaming past
        y = rng.randrange(20, 420); L = 6 + 60 * u; x = (rng.randrange(420) + (t - a) * (30 + 700 * u) * (.5 + rng.random())) % 460 - 60
        if u > .02: d.line((x, y, x + L, y), fill='#3d4a86')
    leaf(im, 180 + 3 * math.sin(t * 3), 262 + 4 * math.sin(t * 2.2), 'FRI  DEC', '30', '#c9503f', rot=round(5 * math.sin(t * 2.4)))
    yr = round(mix(2011, 1892, u)); plate(h, 116, 72, 224, 112, AMBER); text(h, 170, 93, str(yr), 'big', AMBER, outline=0); return im
# ---------------------------------------------------------------- the brass calendar
@lru_cache(64)
def card(a, b, strip):
    im = trim(R + 'calendar_00.png').copy(); return im
def face_card(num, w, h):
    im = Image.new('RGB', (w, h), '#efe2bf'); d = ImageDraw.Draw(im); d.rectangle((0, 0, w - 1, h - 1), outline='#cdb98c'); bigtext(im, w / 2, h / 2 + 1, num, 'big', '#2a2440', 3); return im
def calendar(im, x, y, seq, t, strip):
    """seq: [(time, number)]. A split flap falls at each time; strip: [(time, text)]."""
    sp = trim(R + 'calendar_00.png'); X, Y = round(x - sp.width / 2), round(y - sp.height / 2); im.paste(sp, (X, Y), sp); x0, y0, w, h = X + 53, Y + 43, 95, 131; mid = h // 2
    i = max([k for k, (a, _) in enumerate(seq) if a <= t] or [0]); cur = face_card(seq[i][1], w, h); prev = face_card(seq[i - 1][1], w, h) if i else cur; dur = .22 if i and i + 1 < len(seq) and seq[i + 1][0] - seq[i][0] < .4 else .30; q = clamp((t - seq[i][0]) / dur) if i else 1
    im.paste(cur.crop((0, 0, w, mid)), (x0, y0)); im.paste((cur if q >= 1 else prev).crop((0, mid, w, h)), (x0, y0 + mid))
    if q < 1:
        if q < .5: k = max(1, round(mid * math.cos(q * math.pi))); f = prev.crop((0, 0, w, mid)).resize((w, k), 0); im.paste(grade(f, (1 - .5 * q,) * 3), (x0, y0 + mid - k))
        else: k = max(1, round((h - mid) * -math.cos(q * math.pi))); f = cur.crop((0, mid, w, h)).resize((w, k), 0); im.paste(grade(f, (.6 + .4 * q,) * 3), (x0, y0 + mid))
    d = ImageDraw.Draw(im); d.line((x0, y0 + mid, x0 + w - 1, y0 + mid), fill='#3a2a28'); s = [b for a, b in strip if a <= t][-1]; text(im, x0 + w / 2, Y + 27, s, 's', '#2a2440', outline=0)

# ---------------------------------------------------------------- the working week, in real time
def week(t, h):
    """Columns are the same instants in both places; numbers of shared working days are counted, not typed."""
    im = grade(wide_land(False), (.42, .42, .5)); d = ImageDraw.Draw(im); t0 = CALL_1; n = 7; cw = 36; x0 = 60; work = 0; app = WEEK
    for k in range(n):
        u = t0 + timedelta(days=k); a, b = stamp(AKL, u)[3], stamp(APIA, u)[3]; ka = a.weekday() < 5; kb = b.weekday() < 5; q = ease(t, app + k * .06, app + k * .06 + .2)
        if q <= 0: continue
        lost = ka != kb and (ka or kb); pulse = lost and t > T(4, 'lost') - .1; c = CORAL if pulse else (MINT if ka and kb else '#59638c')
        for y, z, w in ((196, a, ka), (258, b, kb)):
            x = x0 + k * cw; yy = y + round(14 * (1 - q)); d.rectangle((x, yy, x + cw - 4, yy + 38), fill=c if w else '#232c52', outline=INK); text(im, x + cw / 2 - 2, yy + 19, z.strftime('%a').upper()[:2], 'm', INK if w else '#7d88b5', outline=0)
        if pulse: text(im, x0 + k * cw + cw / 2 - 2, 318 + round(2 * math.sin(t * 8)), 'X', 'l', CORAL)
        work += lost
    text(im, 184, 180, 'AUCKLAND', 's', CREAM); text(im, 184, 248, 'SAMOA', 's', CREAM); return im

def timesheet(t, h):
    im = grade(art(R + 'phone_00.png', 'RGB'), (.36, .36, .46)); p = Image.new('RGBA', (230, 232)); d = ImageDraw.Draw(p); d.rectangle((0, 0, 229, 231), fill='#efe2bf', outline='#5a3a30'); d.rectangle((0, 0, 229, 27), fill='#31466f'); text(p, 115, 14, 'WAGES  DEC 2011', 's', CREAM, outline=0)
    rows = [('WED 28', 0), ('THU 29', 0), ('FRI 30', 1), ('SAT 31', 0)]; st = T(7, 'paid') - .05
    for k, (s, g) in enumerate(rows):
        y = 40 + k * 47; d.line((8, y + 41, 221, y + 41), fill='#c2ae80')
        if g:
            for x in range(8, 222, 8): d.line((x, y - 2, x + 3, y - 2), fill=CORAL); d.line((x, y + 38, x + 3, y + 38), fill=CORAL)
        text(p, 16, y + 18, s, 'm', '#c9503f' if g else '#2a2440', 'lm', outline=0)
        if g: text(p, 218, y + 18, 'NO SUCH DAY', 's', '#9a8a70', 'rm', outline=0) if t < st else None
        elif k < 3: text(p, 218, y + 18, 'PAID', 'm', '#3a7f6c', 'rm', outline=0)
    if t >= st:
        q = clamp((t - st) / .12); s = Image.new('RGBA', (90, 44)); sd = ImageDraw.Draw(s); sd.rectangle((2, 2, 87, 41), outline='#c9503f', width=3); text(s, 45, 22, 'PAID', 'l', '#c9503f', outline=0); s = s.rotate(8, expand=True, resample=0); z = mix(1.7, 1, q); s = s.resize((int(s.width * z), int(s.height * z)), 0); p.paste(s, (round(168 - s.width / 2), round(152 - s.height / 2)), s)
    y = 238 + round(260 * (1 - ease(t, WAGES, WAGES + .3))); im.paste(Image.new('RGB', p.size, (8, 8, 20)), (71, y - 108), p.getchannel('A').point(lambda v: v // 2)); im.paste(p, (65, y - 116), p); return im
def harbour(t, h):
    im = art(R + 'harbour1892_00.png', 'RGB'); a = np.asarray(im).copy(); src = a.copy()
    for y in range(480, 640):
        if y > 575: a[y] = np.roll(src[y], int(round(1.5 * math.sin(t * 1.8 + y * .7))), 0)
    im = Image.fromarray(a); L = Light((1, 1, 1)); [L.pool(x, y, 26, '#ffb45a', .3 + .2 * math.sin(t * 9 + x), .05) for x, y in ((165, 447), (17, 462), (263, 414), (94, 430))]; return L.apply(im)

# ---------------------------------------------------------------- cut list
SPREAD = T(1, 'there') - .25; PHONE = T(2) - .1; MAPW = T(2, 'samoa') - .1; CALLA = T(3) - .1; CHURCH = T(3, 'everyone') - .08; CALLB = T(4) - .1; YACHT = T(4, 'enjoying') - .1; WEEK = T(4, 'two') - .1
MOVE = T(5) - .1; MID = T(5, 'at') - .1; BELL = T(5, 'midnight') + .1; FLIPC = T(5, 'and') - .08; F29 = T(5, 'became') + .12; SAME = T(5, 'clocks') - .22; REPLAY = T(6) - .1; WAGES = T(7) - .1; HAND = T(8) - .1; Y1892 = T(8, 'in') - .1; TWICE = T(8, 'twice') + .02
if TWICE < SAME: raise SystemExit
CUTS = [0, PHONE, MAPW, CALLA, CHURCH, CALLB, YACHT, WEEK, MOVE, MID, FLIPC, SAME, REPLAY, WAGES, HAND]
def scene(t):
    h = hud(); cap = 436; drift = lambda a, b, z0, z1: mix(z0, z1, clamp((t - a) / (b - a)))
    if t < PHONE: im, cam = bedroom(t); cap = 448
    elif t < MAPW: im = phone(t); cam = (drift(PHONE, MAPW, 1.04, 1.16), 182, 400); cap = 170
    elif t < CALLA: im = pacific(t, h); cam = (drift(MAPW, CALLA, 1.0, 1.07), 190, 300); cap = 436
    elif t < CHURCH: im = split(t, h, 'on', 'off', CALL_1, 'samoa' if ringing(t, CALLA + .1) else None); cam = (1, 180, 320); cap = 282
    elif t < CALLB: im = art(R + 'church_00.png', 'RGB'); cam = (drift(CHURCH, CALLB, 1.05, 1.13), 182, 330); dayplate(h, 116, 66, 'SAMOA', stamp(APIA, CALL_1), AMBER)
    elif t < YACHT: im = split(t, h, 'off', 'wait', CALL_2, 'auck' if ringing(t, CALLB + .1) else None); cam = (1, 180, 320); cap = 282
    elif t < WEEK: im = sea(t); cam = (drift(YACHT, WEEK, 1.05, 1.12), 180, 310); dayplate(h, 116, 66, 'AUCKLAND', stamp(AKL, CALL_2), AMBER)
    elif t < MOVE: im = week(t, h); cam = (1.12, 184, 285); cap = 420
    elif t < MID: im = closeup(t, h); cam = (drift(MOVE, MID, 1.0, 1.08), 184, 290)
    elif t < FLIPC: im = tower(t, h); cam = (drift(MID, FLIPC, 1.25, 1.1), 180, 300); eve(t, h)
    elif t < SAME:
        im = grade(tower(t, h), (.45, .45, .55)); im = Image.fromarray(cv2.blur(np.asarray(im), (3, 3))); b = F29; calendar(im, 180, 268, [(-1, '29'), (b, '30'), (b + .16, '31')], t, [(-1, 'THURSDAY'), (b + .24, 'SATURDAY')]); k = max(0, 1 - abs(t - b - .42) * 5); cam = (drift(FLIPC, SAME, 1.12, 1.2), 180, 285 + 2.5 * k); cap = 456
    elif t < REPLAY: im = tower(t, h, .5); cam = (drift(SAME, REPLAY, 1.1, 1.16), 180, 300); compare(t, h)
    elif t < WAGES: 
        up = T(6, 'it'); im = split(t, h, 'happy', 'off' if t < up - .25 else 'on', CALL_3, 'samoa' if t < up - .3 and ringing(t, REPLAY + .1) else None); cam = (1, 180, 320); cap = 282
    elif t < HAND: im = timesheet(t, h); cam = (drift(WAGES, HAND, 1.0, 1.05), 180, 300); cap = 420
    elif t < Y1892: im = giveback(t, h); cam = (1.14, 180, 285); cap = 456
    else:
        im = harbour(t, h); q = ease(t, T(8, 'same') - .3, T(8, 'same') + .2)
        if q > 0: calendar(im, 180, 268 - round(300 * (1 - q)), [(-1, '4'), (TWICE, '4')], t, [(-1, 'MON  JULY')])
        cam = (drift(Y1892, S.duration, 1.04, 1.14), 180, 300); cap = 456
        if q < .05: plate(h, 108, 72, 232, 112, AMBER); text(h, 170, 84, 'SAMOA', 's', CREAM, outline=0); text(h, 170, 101, 'JULY 1892', 'm', AMBER, outline=0)
        elif t > TWICE + .1: plate(h, 110, 58, 230, 80, MINT); text(h, 170, 69, 'MONDAY, AGAIN', 's', MINT, outline=0)
    caption(h, CAPS, t, cap); return im, cam, h
def sea(t):
    a = np.asarray(art(R + 'yachts_00.png', 'RGB')).copy(); rng = np.random.default_rng(3); xs, ys = rng.integers(0, 356, 240), rng.integers(275, 470, 240)
    for k, (x, y) in enumerate(zip(xs, ys)):
        p = a[y, x].astype(int)
        if p[2] > p[0] + 25 and math.sin(t * 5 + k * 1.7) > .55: a[y, x:x + 3] = (214, 240, 226)
    return Image.fromarray(a)
def frame(t): im, cam, h = scene(t); return finish(shoot(im, *cam), h)
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills': stills(frame, [float(x) for x in sys.argv[3:]] or [round(S.duration * (k + .5) / 30, 2) for k in range(30)], sys.argv[2])
    elif mode == 'cuts': print(S.duration, [round(c, 2) for c in CUTS], 'bell', BELL, 'flip', F29, 'twice', TWICE); print([stamp(z, u)[:3] for u in (CALL_1, CALL_2, CALL_3) for z in (AKL, APIA)])
    else:
        from mix import mixdown; wav = mixdown(); render(frame, S.duration, wav, EP / 'exports' / ('draft.mp4' if mode == 'draft' else 'samoa-final.mp4'), mode == 'draft'); S.srt(EP / 'exports/samoa.srt')
