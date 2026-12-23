"""Thumbnails at YouTube's recommended Shorts size (2160 x 3840, 9:16):  python3 episodes/thumbs.py"""
import sys; from pathlib import Path
HERE = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE.parent))
import numpy as np
from PIL import Image, ImageDraw
from epn.stage import text, rgb, face, CREAM, AMBER, CORAL, MINT, INK
Z = 6                                                                                 # everything sits on one 360 x 640 pixel grid
def big(im, x, y, s, k, z, c, tilt=0):
    """Chunky lettering: drawn small, enlarged by whole pixels, with a hard drop shadow."""
    w = int(face(k).getlength(s)) + 16; t = Image.new('RGBA', (w, 60), (0, 0, 0, 0)); text(t, w // 2, 30, s, k, c, outline=1); t = t.crop(t.getbbox())
    t = t.resize((t.width * z, t.height * z), 0); sh = Image.new('RGBA', t.size, rgb(INK) + (0,)); sh.putalpha(t.getchannel('A'))
    if tilt: t = t.rotate(tilt, expand=True); sh = sh.rotate(tilt, expand=True)
    p = (round(x - t.width / 2), round(y - t.height / 2)); im.paste(sh, (p[0] + 4, p[1] + 5), sh); im.paste(t, p, t); return t.width, t.height
TOP, LOW, SIDE = 74, 572, 26                                                          # YouTube's grid trims Shorts to 2:3: the top and bottom 50 of 640 are never seen
def head(hud, *lines, y=TOP):
    """The headline: two short lines, each as large as it will go, inside what YouTube's grid shows.
    The title is printed right underneath, so the words here should add something and not repeat it."""
    for i, (s, c) in enumerate(lines):
        best = None
        for k in ('l', 'big', 'xl', 'huge'):
            box = Image.new('RGBA', (900, 160), (0, 0, 0, 0)); text(box, 450, 80, s, k, c, outline=0); g = box.crop(box.getbbox())
            for z in range(1, 7):
                w, h = g.width * z, g.height * z
                if w <= 360 - 2 * SIDE - (26 if i == 0 else 0) and h <= 78 and (best is None or w > best[0].width * best[1]): best = (g, z)
        g, z = best; g = g.resize((g.width * z, g.height * z), 0); m = g.getchannel('A'); x = 180 - g.width // 2 - (10 if i == 0 else 0)
        o = Image.new('L', (g.width + 24, g.height + 28), 0)
        for dx, dy in [(a, b) for a in range(-6, 7, 2) for b in range(-6, 7, 2) if a * a + b * b < 50] + [(2, 10), (6, 10), (0, 10), (-4, 10)]: o.paste(255, (12 + dx, 12 + dy), m)
        L = Image.new('RGBA', o.size, rgb(INK) + (0,)); L.putalpha(o); hud.alpha_composite(L, (x - 12, y - 12)); hud.alpha_composite(g, (x, y)); y += g.height + 16
    return y
def shade(im, y0, y1, a):
    """Darken the area behind the lettering."""
    b = np.asarray(im).astype(np.float32); u = np.clip((y1 - np.arange(b.shape[0])) / (y1 - y0), 0, 1)[:, None, None] * a; return Image.fromarray((b * (1 - u) + np.array(rgb(INK)) * u).astype(np.uint8))
def card(im, x, y, top, num, hot, tilt=0, cross=False):
    c = Image.new('RGBA', (92, 104), rgb(INK) + (255,)); d = ImageDraw.Draw(c); d.rectangle((3, 3, 88, 100), fill='#f3e6c4'); d.rectangle((3, 3, 88, 29), fill=hot)
    big(c, 46, 17, top, 'm', 1, CREAM); t = Image.new('RGBA', (92, 40), (0, 0, 0, 0)); text(t, 46, 20, num, 'l', INK, outline=0); t = t.crop(t.getbbox()); t = t.resize((round(t.width * 72 / 42) if t.width > 42 else t.width * 2, 48), 0) if t.width * 2 > 76 else t.resize((t.width * 2, t.height * 2), 0)
    c.paste(t, ((92 - t.width) // 2, 30 + (71 - t.height) // 2), t)
    if cross:
        d.line((8, 92, 84, 40), fill='#f3e6c4', width=12); d.line((8, 92, 84, 40), fill=CORAL, width=7)
    c = c.rotate(tilt, expand=True); im.paste(c, (round(x - c.width / 2), round(y - c.height / 2)), c)
def sweden():
    a = Image.open(HERE / '01-sweden/assets/raw/thumb_00.png').convert('RGB').crop((88, 246, 288, 602)); b = np.asarray(a).astype(np.float32)
    a = Image.fromarray(np.clip((b - 20) * 1.38 + 20, 0, 255).astype(np.uint8)); bg = a.resize((2160, 3845), 0).crop((0, 0, 2160, 3840)); hud = Image.new('RGBA', (360, 640), (0, 0, 0, 0))
    head(hud, ('SWAP SIDES', CREAM), ('NOW!', AMBER))
    d = ImageDraw.Draw(hud)
    for y, q, c in ((482, 1, MINT), (536, -1, CORAL)):                               # two lanes, trading places
        pts = [(-68, -10), (22, -10), (22, -26), (68, 0), (22, 26), (22, 10), (-68, 10)]
        for off, col in (((4, 5), INK), ((0, 0), c)):
            P = [(196 + q * a + off[0], y + b + off[1]) for a, b in pts]; d.polygon(P, fill=col); d.line(P + P[:1], fill=INK, width=3)
    return shade(bg, 900, 2000, 0.72), hud
def samoa():
    bg = Image.open(HERE / '02-samoa/assets/raw/thumb_00.png').convert('RGB').resize((2160, 3840), 0); hud = Image.new('RGBA', (360, 640), (0, 0, 0, 0))
    head(hud, ('WHERE IS', CREAM), ('FRIDAY?', AMBER))
    card(hud, 62, 258, 'THU', '29', '#3a5fa8'); card(hud, 298, 258, 'SAT', '31', '#3a5fa8'); card(hud, 180, 252, 'FRI', '30', CORAL, 6, True)
    return shade(bg, 900, 2300, 0.6), hud
def film(ep):
    import importlib.util as u
    sp = u.spec_from_file_location('film_' + ep[:2], HERE / ep / 'film.py'); m = u.module_from_spec(sp); sp.loader.exec_module(m); return m
def bright(im, k=1.25): b = np.asarray(im).astype(np.float32); return Image.fromarray(np.clip((b - 20) * k + 20, 0, 255).astype(np.uint8))
def beavers():
    F = film('03-beavers'); c = F.back('valley_00.png').convert('RGB') if True else None; im = bright(c, 1.18); s = 1.9; bx, by = 180, 428
    can = F.canopy(0, 1.9); im.paste(can, (180 - can.width // 2, by - 28 - can.height), can)
    F.openbox(im, bx, by, [(F.beaver('sit', size=s), 14 * s, -24 * s)], size=s); hud = Image.new('RGBA', (360, 640), (0, 0, 0, 0))
    head(hud, ('OH NO.', CREAM), ('GERONIMO!', AMBER))
    return shade(im.resize((2160, 3840), 0), 900, 2000, 0.6), hud
def brainrot():
    F = film('04-brainrot'); im = F.back('toilet_open') if False else F.sing(2.31, 1.).crop((80, 262, 280, 618)); im = bright(im, 1.2).resize((2160, 3845), 0).crop((0, 0, 2160, 3840)); hud = Image.new('RGBA', (360, 640), (0, 0, 0, 0))
    head(hud, ('BLAME', CREAM), ('BOOKS?', '#ff4fa8'))
    return shade(im, 900, 2000, 0.72), hud
def drum():
    F = film('05-drum'); im = F.lane(1.0, 99); F.crew(im, 1.62, -20, 596, (2,), 2.6, 1.); im = bright(im, 1.2).crop((38, 117, 308, 597)); hud = Image.new('RGBA', (360, 640), (0, 0, 0, 0))
    head(hud, ("HE'S A", CREAM), ('DRUM?', AMBER))
    return shade(im.resize((2160, 3840), 0).crop((0, 0, 2160, 3840)), 900, 2000, 0.72), hud
def santa():
    F = film('06-santa'); im = bright(F.witness(1.0), 1.25).crop((86, 178, 278, 519)); hud = Image.new('RGBA', (360, 640), (0, 0, 0, 0))
    head(hud, ('DEFINE', CREAM), ('SANTA.', CORAL))
    return shade(im.resize((2160, 3836), 0).resize((2160, 3840), 0), 900, 2000, 0.72), hud
def huss():
    F = film('07-huss'); im = F.home(1.0, boy=False); F.player(im, 226, 590, 1.75, .25, 3); im = bright(im, 1.15).crop((118, 232, 334, 616)); hud = Image.new('RGBA', (360, 640), (0, 0, 0, 0))
    head(hud, ('EVEN', CREAM), ('GRANDMA?', AMBER))
    return shade(im.resize((2160, 3840), 0), 900, 2000, 0.72), hud
PINK = '#ff4fa8'
def jupiter():
    F = film('08-jupiter'); im = F.cockpit(2.35, 0, False, 1.); F.spin(im, F.CREW[1], 180, 440, 2.5, 8)
    im = bright(im, 1.2).crop((36, 116, 324, 628)); hud = Image.new('RGBA', (360, 640), (0, 0, 0, 0))
    head(hud, ('IT NEVER', CREAM), ('HAPPENED', AMBER))
    return shade(im.resize((2160, 3840), 0), 900, 2000, 0.72), hud
def mogging():
    F = film('09-mogging'); im = bright(F.sofa(1.0, 1.), 1.15).crop((62, 146, 270, 516)); hud = Image.new('RGBA', (360, 640), (0, 0, 0, 0))
    head(hud, ('YOU GOT', CREAM), ('MOGGED', PINK))
    return shade(im.resize((2160, 3840), 0), 900, 2000, 0.72), hud
def nastya():                                                                         # giant number and a worried face (format 14)
    a = Image.open(HERE / '11-famous-kids/assets/raw/thumb_00.png').convert('RGB').crop((44, 0, 246, 359)); hud = Image.new('RGBA', (360, 640), (0, 0, 0, 0))
    y = head(hud, ('275', AMBER), ('BILLION', AMBER)); big(hud, 180, y + 10, 'VIEWS', 'l', 1, CREAM)
    return shade(bright(a, 1.2).resize((2160, 3840), 0), 700, 2100, 0.75), hud
if __name__ == '__main__':
    sheet = []
    for n, f in (('01-sweden', sweden), ('02-samoa', samoa), ('03-beavers', beavers), ('04-brainrot', brainrot), ('05-drum', drum), ('06-santa', santa), ('07-huss', huss), ('08-jupiter', jupiter), ('09-mogging', mogging), ('13-nastya', nastya)):
        if sys.argv[1:] and n not in sys.argv[1:]: continue
        bg, hud = f(); hud = hud.resize((2160, 3840), 0); bg.paste(hud, (0, 0), hud); out = HERE / n / 'exports' / f"{n[3:]}-thumbnail.png"; bg.quantize(256, dither=0).convert('RGB').save(out, optimize=True); sheet.append(bg.resize((360, 640), Image.LANCZOS)); print(out, bg.size, '%.1f MB' % (out.stat().st_size / 1e6))
    o = Image.new('RGB', (380 * min(5, len(sheet)), 600 * ((len(sheet) + 4) // 5)), '#0f0f0f')                # what YouTube's grid will show, menu dots and all
    for i, a in enumerate(sheet):
        a = a.crop((0, 50, 360, 590)); d = ImageDraw.Draw(a); [d.ellipse((330, y, 336, y + 6), fill='white') for y in (24, 34, 44)]; o.paste(a, (10 + i % 5 * 380, 20 + i // 5 * 600))
    o.save(HERE / 'thumbs-as-youtube-crops-them.png')
