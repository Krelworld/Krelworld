"""Episode 1. The morning Sweden switched sides of the road.
python3 film.py stills | draft | final     Timing follows the narration take, so a re-record re-cuts the film.
"""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.stage import *
from epn.carto import Map
import random
R = str(EP / 'assets/raw') + '/'
TAKE = 103
S = Script(EP, TAKE, gaps=[.55, .5, 1.4, 1.7, 1.05, 1.1, .7], lead=.2, tail=1.7,
           subs=[('four fifty', '4:50'), ('ten minutes', '10 minutes')])
CAPS = S.captions(); T = S.at
LEFT, RIGHT, MID = 149, 211, 180          # lane centres on the overhead street (1 m = 20.7 px)

# ---------------------------------------------------------------- overhead street
@lru_cache(None)
def tile():
    a = np.asarray(art(R + 'street2_00.png', 'RGB'))[5:635].copy(); n = 40          # crop generator margin, blend the seam
    im = Image.fromarray(a); d = ImageDraw.Draw(im); rng = random.Random(9)
    for j in range(420):                                                            # tarmac grain
        x, y = rng.randrange(120, 240), rng.randrange(630); d.rectangle((x, y, x + rng.randrange(1, 3), y), fill=rng.choice(['#2b3353', '#232a47', '#303a5e']))
    for y in range(0, 630, 45): d.rectangle((MID - 2, y + 8, MID + 1, y + 34), fill='#e2b25c'); d.point([(MID - 2, y + 8), (MID + 1, y + 34), (MID, y + 20)], fill='#8a764f')
    return np.asarray(im)
def car(kind):
    return {'red': 'car_red_00.png', 'cut': 'car_cut_00.png', 'taxi': 'car_mint_00.png', 'yellow': 'car_small_00.png', 'truck': 'truck_top_00.png', 'bus': 'bus_top_00.png', 'taxi2': 'car_mint_01.png'}[kind]
LEN = {'red': 98, 'cut': 94, 'taxi': 96, 'yellow': 94, 'truck': 131, 'bus': 178, 'taxi2': 96}
@lru_cache(400)
def topdown(kind, deg):
    if kind == 'bus':
        im = scaled(R + car(kind), 58, 178); return im.rotate(-deg, expand=True, resample=0) if deg else im
    if kind == 'yellow':
        im = scaled(R + car(kind), 40, 94); return im.rotate(-deg, expand=True, resample=0) if deg else im
    return rotated(R + car(kind), -deg % 360)
def local(c, fx, fy):
    """Point in car coordinates (fx right, fy forward) to world."""
    a = math.radians(c['deg']); return c['x'] + fx * math.cos(a) + fy * math.sin(a), c['y'] + fx * math.sin(a) - fy * math.cos(a)
def C(kind, x, y, deg=0, brake=0., head=1., ghost=None): return dict(kind=kind, x=x, y=y, deg=deg, brake=brake, head=head, ghost=ghost)
def street(cars, scroll=0, amb=(.92, .92, 1.0), flow=None, t=0, extra=None):
    """flow = (left_dir, right_dir, colours, strength): the strategy-game lane overlay."""
    base = Image.fromarray(np.roll(tile(), int(round(scroll)), 0)).crop((0, 0, W, 630)); im = Image.new('RGB', (W, H)); im.paste(base, (0, 0)); im.paste(base.crop((0, 0, W, 10)), (0, 630))
    L = Light(amb)
    for k in range(-1, 6):
        y = (k * 157.5 + scroll) % 787.5 - 80
        L.pool(103, y, 74, '#ffb25e', .75); L.pool(257, y + 78, 74, '#ffb25e', .75)
    for c in cars:
        if c['ghost']: continue
        if c['head']:
            for s in (-1, 1): L.cone(*local(c, s * 13, LEN[c['kind']] / 2 - 4), c['deg'], 150, .22, '#ffe2a0', .85 * c['head'])
        if c['brake']:
            for s in (-1, 1): L.pool(*local(c, s * 15, -LEN[c['kind']] / 2 - 5), 34, '#ff3b2f', 1.7 * c['brake'], .22 * c['brake'])
    im = L.apply(im); d = ImageDraw.Draw(im)
    for k in range(-1, 6):                                                          # lamp heads seen from above
        y = round((k * 157.5 + scroll) % 787.5 - 80)
        for x, yy in ((103, y), (257, y + 78)): d.ellipse((x - 4, yy - 4, x + 4, yy + 4), fill='#1b2140'); d.ellipse((x - 2, yy - 2, x + 2, yy + 2), fill='#fff0bd')
    if flow and flow[3] > 0:
        ov = Image.new('RGBA', (W, H)); o = ImageDraw.Draw(ov)
        for x, dr, c in ((LEFT, flow[0], flow[2][0]), (RIGHT, flow[1], flow[2][1])):
            a = int(255 * flow[3]); o.rectangle((x - 28, 0, x + 28, H), fill=rgb(c) + (int(a * .13),))
            for k in range(-1, 14):
                y = (k * 50 - dr * t * 46) % 700 - 30
                for q in range(5): o.line((x - 11, y + dr * 9 + q * dr, x, y + q * dr - dr * 2, x + 11, y + dr * 9 + q * dr), fill=rgb(c) + (int(a * .62),))
        im.paste(ov, (0, 0), ov)
    if extra: extra(im)
    ov = Image.new('RGBA', (W, H)); o = ImageDraw.Draw(ov); any_ = False                # idling engines breathe on a cold morning
    for c in cars:
        if c['brake'] > .5 and not c['ghost']:
            for k in range(5):
                q = (t * .8 + k / 5) % 1; x, y = local(c, 9 + 5 * math.sin(k * 2.1 + t) * q, -LEN[c['kind']] / 2 - 3 - 26 * q); r = 2 + 6 * q; o.ellipse((x - r, y - r, x + r, y + r), fill=(176, 178, 205, int(95 * (1 - q)))); any_ = True
    if any_: im.paste(ov, (0, 0), ov)
    for c in cars:
        sp = topdown(c['kind'], int(round(c['deg'])) % 360)
        if c['ghost']: put(im, ghost(sp, c['ghost'], t), c['x'], c['y'])
        else: put(im, grade_sprite(sp), c['x'], c['y'], shadow=4)
    d = ImageDraw.Draw(im)
    for c in cars:
        if c['brake'] > .05 and not c['ghost']:
            for s in (-1, 1):
                x, y = local(c, s * 15, -LEN[c['kind']] / 2 + 4); d.rectangle((x - 4, y - 2, x + 4, y + 1), fill='#ff4a3a'); d.rectangle((x - 2, y - 1, x + 2, y), fill='#ffd0b8')
    return im
@lru_cache(400)
def _gs(k): return None
def grade_sprite(sp):
    r, g, b, a = sp.split(); m = lambda f: (lambda v: int(v * f)); return Image.merge('RGBA', (r.point(m(.9)), g.point(m(.9)), b.point(m(1.)), a))
def lane_path(x0, x1, y0, y1, u):
    """Position and true heading on a smooth lane change, u in 0..1."""
    e = smooth(u); y = mix(y0, y1, u); x = mix(x0, x1, e); du = .01; dx = (x1 - x0) * (smooth(u + du) - smooth(u - du)); dy = (y1 - y0) * 2 * du
    return x, y, math.degrees(math.atan2(dx, -dy))
def clock(h, val, c=AMBER, sub='SWEDEN  3 SEPT 1967', y=72, pop=0):
    plate(h, 86, y, 254, y + 62, c); text(h, 170, y + 11, sub, 's', CREAM, outline=0)
    z = val.split(':'); text(h, 170, y + 40, val, 'big', c, outline=0)
def mins(m): return '%02d:%02d' % (m // 60, m % 60)

# ---------------------------------------------------------------- what the driver can see: one geometry, two views
EYE, HALF_T, GAP, LANE, HALF_C = -.4, 1.2, 9., 3.3, .8     # metres: eye left of car centre, truck half width, distance to its tail, lane width, car half width
def first_sight(side):
    """Distance at which an oncoming car's nearer edge first clears the truck. side=+1 oncoming on the right."""
    edge = side * HALF_T - EYE; far = side * (LANE + HALF_C) - EYE
    return abs(far) / (abs(edge) / GAP)
def fan(side, cx, eye_y, tail_y, t, grow=1.):
    def draw(im):
        ex, k = cx - 8, 27; pts = []
        for s in (-1, 1):
            slope = (cx + s * k - ex) / (eye_y - tail_y); pts.append((ex + slope * (eye_y + 60), -60))
        ov = Image.new('RGBA', (W, H)); o = ImageDraw.Draw(ov); col = CORAL
        top = mix(tail_y, -60, grow)
        o.polygon([(cx - k, tail_y), (cx + k, tail_y), (ex + (pts[1][0] - ex) * (eye_y - top) / (eye_y + 60), top), (ex + (pts[0][0] - ex) * (eye_y - top) / (eye_y + 60), top)], fill=rgb('#140a24') + (int(205 * grow),))
        for q in range(-20, 60): 
            y = q * 14 + (t * 20) % 14
        see = rgb(MINT) + (int(70 * grow),); lane = 211 if side > 0 else 149
        # the open sightline on the oncoming side
        kx = cx + side * k; sl = (kx - ex) / (eye_y - tail_y); xt = ex + sl * (eye_y + 60)
        edge = 239 if side > 0 else 121
        y_edge = eye_y - (edge - ex) / sl if sl else -60
        o.polygon([(ex, eye_y), (kx, tail_y), (edge, max(-60, y_edge)), (edge, eye_y)], fill=see)
        o.line((ex, eye_y, kx, tail_y, edge, y_edge), fill=rgb(AMBER) + (int(255 * grow),), width=2)
        im.paste(ov, (0, 0), ov)
    return draw

VX, VY, F, EYE_H = 176, 250, 420., 1.2
@lru_cache(None)
def dash():
    a = np.array(art(R + 'dash_00.png')); q = a[..., :3].astype(int); y, x = np.mgrid[0:H, 0:W]
    pink = (q[..., 0] - q[..., 1] > 70) & (q[..., 2] - q[..., 1] > 70) & (y < 345); glass = (x > 219) & (x < 320) & (y > 100) & (y < 156) & (q[..., 0] < 205)
    a[pink & ~glass, 3] = 0; a[pink & glass] = (58, 52, 92, 255)                                    # screen is a hole; mirror keeps its glass
    return Image.fromarray(a)
@lru_cache(None)
def sky():
    im = art(R + 'horizon_00.png', 'RGB'); return im.crop((0, 70, W, 640)).resize((W, 570), 0)
def bill(im, path, X, Z, wid, hgt, fog=0., tint=(238, 128, 98)):
    k = F / Z; w, h = round(wid * k), round(hgt * k)
    if w < 2 or h < 3 or w > 700: return
    x, y = VX + X * k, VY + EYE_H * k
    if x + w / 2 < 0 or x - w / 2 > W: return
    sp = scaled(path, w, h)
    if fog > .02: sp = Image.merge('RGBA', (*Image.blend(sp.convert('RGB'), Image.new('RGB', sp.size, tint), fog).split(), sp.getchannel('A')))
    im.paste(sp, (round(x - w / 2), round(y - h)), sp)
RY, RX = np.mgrid[VY + 1:350, 0:W].astype(np.float32); RZ = F * EYE_H / (RY - VY); RXX = (RX - VX) / F * RZ
def pov(t, side, onc, speed=15.):
    """side=+1: driving on the left, oncoming traffic to the right. onc: distances of oncoming cars."""
    im = Image.new('RGB', (W, H)); im.paste(sky(), (0, 0)); d = ImageDraw.Draw(im); trav = t * speed
    c = -EYE; near, far = c - side * 1.75, c + side * (LANE + 1.75); lo, hi = min(near, far), max(near, far); mid = c + side * LANE / 2
    a = np.asarray(im).copy(); reg = a[VY + 1:350].astype(np.float32); Zw = RZ + trav
    h = np.sin(np.floor(RXX * 5) * 12.99 + np.floor(Zw * 2.2) * 78.23) * 43758.5; h = h - np.floor(h)
    grass = np.array([38, 52, 62], np.float32) + h[..., None] * 16 + (np.floor(Zw / 3) % 2)[..., None] * 5
    tar = np.array([50, 52, 82], np.float32) + h[..., None] * 9
    road = (RXX > lo) & (RXX < hi); gravel = ~road & (RXX > lo - .7) & (RXX < hi + .7)
    reg[:] = np.where(road[..., None], tar, np.where(gravel[..., None], np.array([92, 78, 92], np.float32) + h[..., None] * 22, grass))
    edge = road & ((RXX < lo + .22) & (RXX > lo + .1) | (RXX > hi - .22) & (RXX < hi - .1)); reg[edge] = (150, 140, 150)
    dash_ = (np.abs(RXX - mid) < .075) & (Zw % 9 < 5); reg[dash_] = (240, 190, 96)
    beam = np.exp(-((RXX - c) / 2.4) ** 2) * np.exp(-((RZ - 10) / 9) ** 2); reg += (np.floor(beam * 6) / 6)[..., None] * np.array([70, 52, 26])
    fog = np.clip((RZ - 18) / 110, 0, .8)[..., None]; reg[:] = reg * (1 - fog) + np.array([212, 112, 96]) * fog
    a[VY + 1:350] = reg.clip(0, 255).astype(np.uint8); im = Image.fromarray(a)
    items = []; rng = random.Random(4)
    for k in range(34):
        for sd in (-1, 1):
            r = random.Random(k * 7 + sd); z = (k * 6.5 + r.random() * 3 - trav) % 221 + 3.2; X = (hi + 2.6 + r.random() * 9) if sd > 0 else (lo - 2.6 - r.random() * 9)
            items.append((z, 'tree', X, r.randrange(4), 8 + r.random() * 5))
    items += [(z, 'car', c + side * LANE, 0, 0) for z in onc if z > 1.6] + [(GAP, 'truck', c, 0, 0)]
    sway = round(.6 * math.sin(t * 5))
    for z, k, X, v, hh in sorted(items, reverse=True):
        if k == 'tree': bill(im, R + f'spruce_0{v}.png', X, z, hh * .48, hh, clamp((z - 25) / 170, 0, .72))
        elif k == 'car':
            bill(im, R + 'front_car_00.png', X, z, 1.65, 1.32, clamp((z - 60) / 250, 0, .4)); q = F / z
            L = Light((1, 1, 1))
            for s in (-1, 1): L.pool(VX + (X + s * .52) * q, VY + (EYE_H - .72) * q, clamp(q * .75, 7, 90), '#ffe9b0', .5, .55)
            im = L.apply(im)
        else:
            bill(im, R + 'truck_rear_00.png', X, z, 2.4, 2.9)
    im.paste(dash(), (0, round(.8 * math.sin(t * 11) * math.sin(t * 3.1))), dash())
    return im

# ---------------------------------------------------------------- waterfront
WHEELS = {'red': ('side_red_01.png', ((30, 42), (111, 42))), 'van': ('side_mint_00.png', ((38, 55), (125, 55))), 'wagon': ('side_mint_02.png', ((33, 55), (122, 55)))}
@lru_cache(None)
def side(kind, face_right, hue):
    f, w = WHEELS[kind]; im = trim(R + f); 
    if hue:
        a = cv2.cvtColor(np.asarray(im)[..., :3], cv2.COLOR_RGB2HSV); m = a[..., 1] > 70; a[..., 0] = np.where(m, (a[..., 0].astype(int) + hue) % 180, a[..., 0]); im = Image.merge('RGBA', (*Image.fromarray(cv2.cvtColor(a, cv2.COLOR_HSV2RGB)).split(), im.getchannel('A')))
    native = kind == 'red'
    if native != face_right: im = im.transpose(0); w = tuple((im.width - 1 - x, y) for x, y in w)
    return im, w
def sidecar(im, kind, x, ybase, right, t, v, hue=0):
    sp, w = side(kind, right, hue); y0 = ybase - sp.height + round(.6 * math.sin(t * 13 + x * .01)); x0 = round(x - sp.width / 2); im.paste(sp, (x0, y0), sp); d = ImageDraw.Draw(im)
    for wx, wy in w:
        for q in range(3):
            a = (1 if right else -1) * v * t / 10.5 + q * 2 * math.pi / 3; d.point([(x0 + wx + 4 * math.cos(a), ybase - sp.height + wy + 4 * math.sin(a)), (x0 + wx + 3 * math.cos(a), ybase - sp.height + wy + 3 * math.sin(a))], fill='#3a4060')
def water(t, day=0.):
    a = np.asarray(art(R + 'waterfront_00.png', 'RGB')).copy(); src = a.copy()
    for y in range(372, 428):
        dx = int(round(1.6 * math.sin(t * 2.2 + y * .9) + .9 * math.sin(t * 3.7 + y * 2.1))); row = np.roll(src[y], dx, 0); keep = np.ones(W, bool)
        if y < 412: keep[232:304] = False
        for lx in (30, 182, 326): keep[lx - 20:lx + 21] = keep[lx - 20:lx + 21] & (y < 368)
        a[y][keep] = row[keep]
    im = Image.fromarray(a)
    if day: 
        im = Image.blend(im, grade(im, (1.16, 1.24, 1.36), (14, 20, 26)), day)
    return im
def birds(im, t, seed=1):
    d = ImageDraw.Draw(im)
    for i in range(5):
        x = (40 + i * 31 + t * 15) % 400 - 20; y = 214 + (i * 37) % 40 + 5 * math.sin(t + i); a = round(3 * math.sin(t * 8 + i * 2)); d.line((x - 4, y - a, x, y, x + 4, y - a), fill='#1a1d3c')

# ---------------------------------------------------------------- map
CITY = [(18.07, 59.33, 9), (11.97, 57.71, 7), (13.0, 55.6, 6), (17.64, 59.86, 4), (15.21, 59.27, 3), (16.55, 59.61, 3), (15.62, 58.41, 3), (12.69, 56.05, 3), (14.16, 57.78, 3), (16.18, 58.59, 3), (20.26, 63.83, 3), (17.14, 60.67, 3), (12.94, 57.72, 2), (13.5, 59.38, 2), (17.31, 62.39, 2), (14.81, 56.88, 2), (12.86, 56.67, 2), (22.15, 65.58, 2), (14.64, 63.18, 2), (15.63, 60.61, 2), (15.59, 56.16, 2), (16.36, 56.66, 2), (18.3, 57.64, 2), (20.95, 64.75, 1), (20.23, 67.86, 1), (18.72, 63.29, 1), (17.1, 61.73, 1), (14.54, 61.0, 1), (18.17, 65.6, 1), (16.64, 57.76, 1)]
@lru_cache(None)
def mapbase():
    im = Image.new('RGB', (W, H), '#141c3d'); d = ImageDraw.Draw(im)
    for y in range(0, H, 8):
        for x in range((y // 8 % 2) * 6, W, 12): d.line((x, y, x + 4, y), fill='#1a2450')
    m = Map(17, 62.2, 172, 236, 11.6)
    m.land(im, 'nordic', skip=('Sweden',), fill='#232c52', line='#313c68')
    for k in (3, 2, 1): 
        t = Map(17, 62.2, 172, 236 + k, 11.6); t.land(im, 'nordic', only=('Sweden',), fill='#0c1230')
    m.land(im, 'nordic', only=('Sweden',), fill='#3f5f7d', line='#a9d8c8'); return im, m
def country(t, out):
    """out 0..1: how much of the traffic has gone home."""
    im, m = mapbase(); im = im.copy(); L = Light((1, 1, 1)); d = ImageDraw.Draw(im); rng = random.Random(3); dots = []
    for lon, lat, n in CITY:
        x, y = m.xy(lon, lat); alive = 1 - smooth(out * 1.9 - rng.random() * .9)
        if alive > .05: L.pool(x, y, 7 + n * 2.2, '#ffa64d', .8 * alive, .13 * alive)
        for k in range(n * 3):
            a, r0, off = rng.random() * 6.28, 2 + rng.random() * (3 + n * 1.7), rng.random(); r = r0 + math.sin(t * 1.6 + off * 9) * 2
            if off > out * 1.25 - .03: dots.append((x + math.cos(a) * r, y + math.sin(a) * r))
    im = L.apply(im); px = np.asarray(mapbase()[0]); d = ImageDraw.Draw(im)
    for x, y in dots:
        if px[int(y), int(x)][1] > 85: d.rectangle((x, y, x + 1, y + 1), fill='#ffe9b0')
    return im

# ---------------------------------------------------------------- kitchen and the brake lights
def kitchen(t, u):
    im = art(R + 'kitchen_00.png', 'RGB').copy(); d = ImageDraw.Draw(im)
    d.ellipse((265 - 12, 110 - 13, 265 + 12, 110 + 12), fill='#7d8087'); face_c = '#1a1c30'
    for ang, ln in ((360 * 48 / 60, 11), (360 * (4 + 48 / 60) / 12, 7)):
        a = math.radians(ang); d.line((265, 110, 265 + ln * math.sin(a), 110 - ln * math.cos(a)), fill=face_c, width=2)
    L = Light((1, 1, 1)); f = .5 + .5 * math.sin(t * 7) * math.sin(t * 2.3); L.pool(180, 418, 40, '#ffb347', .35 + .22 * f, .05 + .05 * f); L.pool(180, 128, 120, '#ffcf87', .1 + .02 * math.sin(t * 9)); im = L.apply(im)
    a = np.asarray(im).copy(); 
    for k in range(16):                                                                 # steam
        q = (t * .45 + k / 16) % 1; x = 140 + 5 * math.sin(q * 7 + t * 1.3) * q + (k % 3 - 1) * 2; y = 440 - q * 52; v = .55 * (1 - q) * min(1, q * 6)
        x, y = int(x), int(y); a[y:y + 2, x:x + 2] = (a[y:y + 2, x:x + 2] * (1 - v) + np.array([255, 236, 210]) * v).astype(np.uint8)
    return Image.fromarray(a)
def rear(t, on):
    im = art(R + 'rear_road_00.png', 'RGB'); L = Light((.96, .96, 1.0))
    if on:
        for x in (75, 288):
            L.pool(x, 512, 90, '#ff3a2a', 1.5 * on, .30 * on); L.pool(x, 600, 100, '#ff3a2a', 1.6 * on, .14 * on)
    im = L.apply(im)
    if on > .3:
        d = ImageDraw.Draw(im)
        for x in (75, 288): d.ellipse((x - 5, 498, x + 5, 525), fill='#ff4a36'); d.ellipse((x - 3, 503, x + 3, 519), fill='#ff9a78'); d.ellipse((x - 1, 506, x + 1, 513), fill='#fff0d8'); d.ellipse((x - 5, 537, x + 5, 547), fill='#ff4a36'); d.ellipse((x - 2, 539, x + 2, 543), fill='#ffc9a8')
    return im

# ---------------------------------------------------------------- cut list, keyed to the voice
FLIP = T(0, 'later'); SWEDEN = T(1) - .15; WHEEL = T(1, 'but') - .08; TRUCK = T(2) - .08; HOW = T(3) - .1; HOME = T(3, 'people') - .05
STOP = T(4) - .12; CROSS = T(4, 'then') - .1; WAIT = T(4, 'over', end=True) + .25; FIVE = T(5) - .05; SIX = T(6) - .12; SEE = T(7) - .1; BUILT = T(7, 'most') - .1
CUTS = [0, SWEDEN, WHEEL, TRUCK, HOW, HOME, STOP, CROSS, SIX, SEE, BUILT]
def cross(t):
    """Both permitted vehicles, 04:50 to after five. Returned separately so qa.py can test for collisions."""
    a, b = CROSS + .55, WAIT; u1 = clamp((t - a) / (b - a - .35)); u2 = clamp((t - a - .35) / (b - a - .35)); e = lambda u: smooth(u) * .5 + u * .5
    x1, y1, h1 = lane_path(LEFT, RIGHT, 400, 294, e(u1)); x2, y2, h2 = lane_path(RIGHT, LEFT, 142, 212, e(u2)); h1 = h1 if 0 < u1 < 1 else 0; h2 = (h2) if 0 < u2 < 1 else 180
    g = max(0, t - FIVE - .15); go = 95 * g * g if g < 1.2 else 95 * 1.44 + 228 * (g - 1.2); g2 = max(0, t - FIVE - .4); go2 = 95 * g2 * g2 if g2 < 1.2 else 95 * 1.44 + 228 * (g2 - 1.2)
    still = lambda u, g: 1. if (u <= 0 or u >= 1) and g <= 0 else 0.
    return [C('red', x1, y1 - go, h1, brake=still(u1, g)), C('taxi', x2, y2 + go2, h2, brake=still(u2, g2))]
def scene(t):
    h = hud(); cap_y = 436
    if t < SWEDEN:                                                                    # 1. the rule flips under a parked car
        ts = T(0, 'car'); y = 288 + (.5 * 150 * (ts - t) ** 2 / ts if t < ts else 0); br = ease(t, -.1, .05)
        flip = ease(t, FLIP - .06, FLIP + .1); cars = [C('red', LEFT, y, brake=br)]
        end = T(0, 'traffic', end=True); s0 = T(0, 'staying'); 
        if t > s0:
            u = clamp((t - s0) / (end - .12 - s0)); ty = mix(-190, 288 - 49 - 66 - 9, u ** .8); cars.insert(0, C('truck', LEFT, ty, 180, ghost=CORAL))
        cols = (MINT, MINT) if flip < .5 else (CORAL, MINT); st = .85 * 1 * (1 if abs(t - FLIP) > .09 else .2)
        im = street(cars, flow=(1, -1, cols, st) if flip < .5 else (-1, 1, cols, st), t=t, amb=(.86, .86, .98))
        if abs(t - FLIP) < .07: im = grade(im, (1.25, 1.2, 1.2), (24, 18, 18))
        if t > s0:                                                                     # glare from the vehicle that is not there
            L = Light((1, 1, 1)); [L.cone(LEFT + s * 15, ty + 64, 180, 170, .25, '#ff8a6a', .55) for s in (-1, 1)]; im = L.apply(im)
        shake = 1.6 * math.sin(t * 70) * max(0, 1 - abs(t - end) * 5) if t > end - .2 else 0
        look = ease(t, s0 - .25, s0 + .7); cam = (1.42 + .10 * smooth(t / SWEDEN), 180 + shake, mix(290, 250, look)); cap_y = mix(436, 470, float(t > s0 - .1)); t0 = T(0, 'ten')
        m = 290 if t < t0 else 290 + int(10 * smooth((t - t0) / (FLIP - t0))); clock(h, mins(m), CORAL if m >= 300 else AMBER)
        if t > s0: plate(h, 40, 150, 110, 168, CORAL); text(h, 75, 159, 'WHAT IF', 's', CORAL, outline=0)
    elif t < WHEEL:                                                                   # 2. where and when
        q = t - SWEDEN; im = water(t); birds(im, t); d = WHEEL - SWEDEN
        sidecar(im, 'red', -10 + 125 * q, 513, True, t, 125); sidecar(im, 'van', 330 - 120 * q, 566, False, t, 120)
        cam = (1.09, 172 + 10 * q / d, 322); flag(h, 158, 118, 'se'); text(h, 170, 158, 'SWEDEN', 'huge'); text(h, 170, 196, '3 SEPTEMBER 1967', 'm', AMBER); cap_y = 432
    elif t < TRUCK:                                                                   # 3. roof off: the wheel is by the kerb
        q = t - WHEEL; lift = ease(t, WHEEL + .15, WHEEL + .55); tw = T(1, 'too') - .15; z = mix(mix(1.5, 2.9, ease(t, WHEEL + .1, WHEEL + .9)), 1.32, ease(t, tw - .1, tw + .6))
        cy = 330; ty = 330 - 47 - 62 - 66; im = topview(t, LEFT, cy, ty, lift, 1, ease(t, tw + .2, tw + .7), 1.0)
        cam = (z, mix(LEFT, 180, ease(t, tw - .1, tw + .6)), mix(cy + 10, 288, ease(t, tw - .1, tw + .6))); cap_y = 456
        if lift > .6 and t < tw - .05: driver(h, cam, LEFT - 8, cy - 11, t)
    elif t < HOW:                                                                     # 4. behind the truck
        tp = T(2, 'there') + .22; v = 24.; im = pov(t, 1, [8 + v * (tp - t), 8 + v * (tp + 1.15 - t)]); j = max(0, 1 - abs(t - tp - .1) * 3.2)
        cam = (1.05 + .05 * (t - TRUCK) / (HOW - TRUCK), 190 + 3.2 * j * math.sin(t * 60), 292 + 1.4 * j * math.cos(t * 47)); tag(h, 'BEFORE', 'DRIVING ON THE LEFT', CORAL); cap_y = 440
    elif t < HOME:                                                                    # 5. a whole country
        im = country(t, ease(t, T(3, 'first') + .05, HOME + .25)); cam = (1.04 + .035 * (t - HOW), 172, 285)
    elif t < STOP:                                                                    # 6. the quiet beat: nobody drives
        q = (t - HOME) / (STOP - HOME); im = kitchen(t, q); cam = (1.02 + .26 * smooth(q * .9), mix(180, 186, q), mix(320, 372, smooth(q)))
    elif t < CROSS:                                                                   # 7. brake lights
        ts = T(4, 'stop') - .02; on = ease(t, ts, ts + .07); im = rear(t, on); q = t - STOP; m = 289 if t < T(4, 'fifty') - .25 else 290
        dip = 2.4 * math.exp(-max(0, t - ts) * 6) * math.sin(max(0, t - ts) * 22) if t > ts else .7 * math.sin(t * 9); cam = (1.16 - .1 * ease(t, STOP, ts), 181, 345 + dip); clock(h, mins(m), CORAL if on > .5 else AMBER)
    elif t < SIX:                                                                     # 8. ten careful minutes; the camera leans in on the wait
        cars = cross(t); g = t - FIVE; f = None; m = 290 + int(9.5 * clamp((t - CROSS - .3) / (WAIT - CROSS + .3)))
        if g > 0:
            f = (-1, 1, (MINT, MINT), .85 * ease(g, 0, .2)); m = 300
            for k, (kind, d0) in enumerate((('bus', 620), ('taxi2', 850), ('truck', 1040))): cars.append(C(kind, RIGHT, 294 + d0 - 235 * max(0, g - .1) - 40, 0))
            for k, (kind, d0) in enumerate((('truck', 480), ('taxi2', 680), ('bus', 900))): cars.append(C(kind, LEFT, 212 - d0 + 225 * max(0, g - .1), 180))
        im = street(cars, flow=f, t=t, amb=(.86, .86, .98) if g < 0 else (1., .98, 1.02), extra=None if g > 0 else trails(t))
        if 0 < g < .1: im = grade(im, (1.2, 1.3, 1.25), (10, 26, 20))
        w = ease(t, WAIT - .5, FIVE) * (1 - ease(t, FIVE, FIVE + .35)); cam = (1.16 + .2 * w, 180, 262 + 18 * w); clock(h, mins(m), MINT if g > 0 else (CORAL if t > WAIT + .1 else AMBER)); 
    elif t < SEE:                                                                     # 9. six o'clock
        q = t - SIX; im = water(t, .55 + .45 * smooth(q / 1.5)); birds(im, t, 2)
        for kind, x0, v, hue in (('wagon', 420, 118, 0), ('van', 690, 118, 60)): sidecar(im, kind, x0 - v * q, 513, False, t, v, hue)
        for kind, x0, v, hue in (('red', 95, 105, 0), ('wagon', -110, 105, 125)): sidecar(im, kind, x0 + v * q, 566, True, t, v, hue)
        cam = (1.09, 182 - 8 * q / (SEE - SIX), 322); clock(h, '06:00', AMBER)
    elif t < BUILT:                                                                   # 10. the same truck, from the other side
        q = t - SEE; v = 20.; im = pov(t, -1, [58 - v * q * .8, 90 - v * q * .8, 130 - v * q * .8]); w = ease(t, SEE + .5, SEE + 1.5)
        cam = (1.05 + .5 * w, mix(180, 128, w), mix(292, 262, w)); tag(h, 'AFTER', 'DRIVING ON THE RIGHT', MINT); cap_y = 440
    else:                                                                             # 11. what the opening looked like all along
        cy = 330; ty = 330 - 47 - 62 - 66; q = ease(t, BUILT + .9, T(7, 'side')); im = topview(t, RIGHT, cy, ty, 1, -1, 1 - ease(t, T(7, 'built') + .2, T(7, 'built') + .8), 1.0)
        cam = (mix(1.32, 2.7, q), mix(180, 196, q), mix(288, cy + 10, q)); cap_y = 456
        if q > .8: driver(h, cam, RIGHT - 8, cy - 11, t)
    caption(h, CAPS, t, cap_y)
    return im, cam, h
def topview(t, x, cy, ty, lift, side, fanned, sp):
    sc = t * 150; cars = [C('truck', x, ty)]; ox = RIGHT if side > 0 else LEFT
    for k in range(3): cars.append(C(('taxi', 'yellow', 'taxi2')[k], ox, (t * 260 + k * 330) % 990 - 200, 180))
    f = fan(side, x, cy - 11, ty + 64, t, fanned) if fanned > .01 else None
    im = street(cars, sc, amb=(.95, .95, 1.03), t=t, extra=None)
    if f: f(im)
    im.paste(topdown('truck', 0), (round(x - topdown('truck', 0).width / 2), round(ty - topdown('truck', 0).height / 2)), topdown('truck', 0))
    cut, full = trim(R + 'car_cut_00.png'), trim(R + 'car_red_00.png').resize(trim(R + 'car_cut_00.png').size, 0); X, Y = round(x - cut.width / 2), round(cy - cut.height / 2)
    k = round(cut.height * lift); sh = Image.new('RGB', cut.size, (9, 12, 30)); im.paste(sh, (X + 4, Y + 5), cut.getchannel('A').point(lambda v: int(v * .5))); im.paste(cut, (X, Y), cut)
    if k < cut.height: top = full.crop((0, k, full.width, full.height)); im.paste(top, (X, Y + k), top)
    if 0 < k < cut.height: ImageDraw.Draw(im).line((X - 3, Y + k, X + cut.width + 2, Y + k), fill=AMBER)
    return im
def project(cam, x, y): z, cx, cy = cam; cx = clamp(cx, W / 2 / z, W - W / 2 / z); cy = clamp(cy, H / 2 / z, H - H / 2 / z); return W / 2 + (x - cx) * z, H / 2 + (y - cy) * z
def driver(h, cam, x, y, t):
    X, Y = project(cam, x, y); d = ImageDraw.Draw(h); r = 7 * cam[0] + 1.5 * math.sin(t * 6)
    for w, c in ((2, INK), (0, AMBER)): d.ellipse((X - r - w, Y - r - w, X + r + w, Y + r + w), outline=c, width=2 + w)
    d.ellipse((X - r, Y - r, X + r, Y + r), outline=AMBER, width=2); d.line((X, Y - r, X, 172), fill=AMBER, width=2); plate(h, round(X) - 52, 150, round(X) + 52, 172); text(h, round(X), 161, 'STEERING WHEEL', 's', AMBER, outline=0)
def tag(h, a, b, c): plate(h, 62, 72, 278, 116, c); text(h, 170, 84, a, 's', c, outline=0); text(h, 170, 101, b, 'm', CREAM, outline=0)
def trails(t):
    def draw(im):
        d = ImageDraw.Draw(im); a = CROSS + .4
        for x0, x1, y0, y1 in ((LEFT, RIGHT, 400, 294), (RIGHT, LEFT, 142, 212)):
            for k in range(22):
                u = k / 21
                if t > a + u * .25: x, y, _ = lane_path(x0, x1, y0, y1, u); d.rectangle((x - 1, y - 1, x + 1, y + 1), fill=AMBER)
    return draw
def frame(t):
    im, cam, h = scene(t)
    return finish(shoot(im, *cam), h)
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills': stills(frame, [float(x) for x in sys.argv[3:]] or [round(S.duration * (k + .5) / 24, 2) for k in range(24)], sys.argv[2])
    elif mode == 'cuts': print(S.duration, [round(c, 2) for c in CUTS], 'flip', FLIP, 'five', FIVE, 'sight m', first_sight(1), first_sight(-1))
    else:
        from mix import mixdown; wav = mixdown(); render(frame, S.duration, wav, EP / 'exports' / ('draft.mp4' if mode == 'draft' else 'sweden-final.mp4'), mode == 'draft'); S.srt(EP / 'exports/sweden.srt')
