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
    big(hud, 180, 44, 'SWEDEN 1967', 'm', 2, MINT); big(hud, 180, 108, 'SWITCH', 'l', 3, CREAM); big(hud, 180, 186, 'SIDES!', 'l', 3, AMBER)
    d = ImageDraw.Draw(hud)
    for y, q, c in ((482, 1, MINT), (536, -1, CORAL)):                               # two lanes, trading places
        pts = [(-68, -10), (22, -10), (22, -26), (68, 0), (22, 26), (22, 10), (-68, 10)]
        for off, col in (((4, 5), INK), ((0, 0), c)):
            P = [(196 + q * a + off[0], y + b + off[1]) for a, b in pts]; d.polygon(P, fill=col); d.line(P + P[:1], fill=INK, width=3)
    return shade(bg, 700, 1750, .82), hud
def samoa():
    bg = Image.open(HERE / '02-samoa/assets/raw/thumb_00.png').convert('RGB').resize((2160, 3840), 0); hud = Image.new('RGBA', (360, 640), (0, 0, 0, 0))
    big(hud, 180, 62, 'WHERE IS', 'l', 2, CREAM); big(hud, 180, 132, 'FRIDAY?', 'l', 3, AMBER)
    card(hud, 62, 258, 'THU', '29', '#3a5fa8'); card(hud, 298, 258, 'SAT', '31', '#3a5fa8'); card(hud, 180, 252, 'FRI', '30', CORAL, 6, True)
    return shade(bg, 400, 2100, .45), hud
def film(ep):
    import importlib.util as u
    sp = u.spec_from_file_location('film_' + ep[:2], HERE / ep / 'film.py'); m = u.module_from_spec(sp); sp.loader.exec_module(m); return m
def bright(im, k=1.25): b = np.asarray(im).astype(np.float32); return Image.fromarray(np.clip((b - 20) * k + 20, 0, 255).astype(np.uint8))
def beavers():
    F = film('03-beavers'); c = F.back('valley_00.png').convert('RGB') if True else None; im = bright(c, 1.18); s = 1.9; bx, by = 180, 428
    can = F.canopy(0, 1.9); im.paste(can, (180 - can.width // 2, by - 28 - can.height), can)
    F.openbox(im, bx, by, [(F.beaver('sit', size=s), 14 * s, -24 * s)], size=s); hud = Image.new('RGBA', (360, 640), (0, 0, 0, 0))
    big(hud, 180, 44, 'IDAHO 1948', 'm', 2, MINT); big(hud, 180, 108, 'FLYING', 'l', 3, CREAM); big(hud, 180, 182, 'BEAVERS', 'l', 3, AMBER)
    return shade(im.resize((2160, 3840), 0), 500, 1500, .6), hud
def brainrot():
    F = film('04-brainrot'); im = F.back('toilet_open') if False else F.sing(2.31, 1.).crop((80, 262, 280, 618)); im = bright(im, 1.2).resize((2160, 3845), 0).crop((0, 0, 2160, 3840)); hud = Image.new('RGBA', (360, 640), (0, 0, 0, 0))
    big(hud, 178, 60, 'BRAINROT', 'l', 3, '#ff4fa8'); big(hud, 180, 128, 'SINCE 370 BC', 'l', 2, CREAM)
    return shade(im, 300, 1300, .6), hud
def drum():
    F = film('05-drum'); im = F.lane(1.0, 99); F.crew(im, 1.62, -20, 596, (2,), 2.6, 1.); im = bright(im, 1.2).crop((58, 190, 298, 617)); hud = Image.new('RGBA', (360, 640), (0, 0, 0, 0))
    big(hud, 180, 50, 'THE REAL', 'l', 2, CREAM); big(hud, 180, 118, 'TUNG', 'l', 3, AMBER)
    return shade(im.resize((2160, 3843), 0).crop((0, 0, 2160, 3840)), 300, 1300, .7), hud
def santa():
    F = film('06-santa'); im = bright(F.witness(1.0), 1.25).crop((86, 178, 278, 519)); hud = Image.new('RGBA', (360, 640), (0, 0, 0, 0))
    big(hud, 180, 46, 'SANTA', 'l', 3, CORAL); big(hud, 180, 120, 'VS BRAINROT', 'l', 2, CREAM)
    return shade(im.resize((2160, 3836), 0).resize((2160, 3840), 0), 300, 1300, .7), hud
def huss():
    F = film('07-huss'); im = F.home(1.0, boy=False); F.player(im, 226, 590, 1.75, .25, 3); im = bright(im, 1.15).crop((118, 232, 334, 616)); hud = Image.new('RGBA', (360, 640), (0, 0, 0, 0))
    big(hud, 180, 50, 'HUSS HUSS', 'l', 2, AMBER); big(hud, 180, 118, 'WHAT?', 'l', 3, CREAM)
    return shade(im.resize((2160, 3840), 0), 300, 1300, .6), hud
PINK = '#ff4fa8'
def jupiter():
    F = film('08-jupiter'); im = F.cockpit(2.35, 0, False, 1.); F.spin(im, F.CREW[1], 176, 452, 1.5, 8)
    for k, x, y, z, r in ((0, 74, 352, .95, 40), (1, 286, 366, .95, -38), (2, 196, 330, .8, 170), (1, 70, 520, .9, 100), (0, 292, 520, .9, -100)): F.spin(im, F.KEYS[k], x, y, z, r)
    im = bright(im, 1.2).crop((36, 116, 324, 628)); hud = Image.new('RGBA', (360, 640), (0, 0, 0, 0))
    big(hud, 180, 50, 'ATTACKED', 'l', 2, CREAM); big(hud, 180, 116, 'BY KEYS', 'l', 3, AMBER)
    return shade(im.resize((2160, 3840), 0), 300, 1300, .6), hud
def mogging():
    F = film('09-mogging'); im = bright(F.sofa(1.0, 1.), 1.15).crop((74, 226, 262, 560)); hud = Image.new('RGBA', (360, 640), (0, 0, 0, 0))
    big(hud, 180, 50, 'YOU GOT', 'l', 2, CREAM); big(hud, 180, 112, 'MOGGED', 'l', 2, PINK)
    return shade(im.resize((2160, 3840), 0), 300, 1300, .7), hud
if __name__ == '__main__':
    for n, f in (('01-sweden', sweden), ('02-samoa', samoa), ('03-beavers', beavers), ('04-brainrot', brainrot), ('05-drum', drum), ('06-santa', santa), ('07-huss', huss), ('08-jupiter', jupiter), ('09-mogging', mogging)):
        if sys.argv[1:] and n not in sys.argv[1:]: continue
        bg, hud = f(); hud = hud.resize((2160, 3840), 0); bg.paste(hud, (0, 0), hud); out = HERE / n / 'exports' / f"{n[3:]}-thumbnail.png"; bg.quantize(256, dither=0).convert('RGB').save(out, optimize=True); print(out, bg.size, '%.1f MB' % (out.stat().st_size / 1e6))
