"""Small Mercator mapper for Natural Earth outlines (public domain)."""
import json, math
from functools import lru_cache
from pathlib import Path
from PIL import Image, ImageDraw
G = Path(__file__).resolve().parent / 'geo'
@lru_cache(None)
def shapes(name): return json.loads((G / f'{name}.json').read_text())
class Map:
    def __init__(s, lon0, lat0, x0, y0, ppd):
        """(lon0, lat0) sits at pixel (x0, y0); ppd = pixels per degree of longitude."""
        s.a = (lon0, s._m(lat0), x0, y0, ppd)
    @staticmethod
    def _m(lat): return math.degrees(math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)))
    def xy(s, lon, lat):
        l0, m0, x0, y0, k = s.a
        while lon - l0 > 180: lon -= 360
        while lon - l0 < -180: lon += 360
        return x0 + (lon - l0) * k, y0 - (s._m(lat) - m0) * k
    def land(s, img, name, only=None, skip=(), fill=None, line=None):
        d = ImageDraw.Draw(img)
        for n, polys in shapes(name).items():
            if (only and n not in only) or n in skip: continue
            for p in polys:
                q = [s.xy(*c) for c in p]
                if max(abs(a[0] - b[0]) for a, b in zip(q, q[1:])) > 180 * s.a[4]: continue
                if max(x for x, _ in q) < -20 or min(x for x, _ in q) > img.width + 20: continue
                d.polygon(q, fill=fill, outline=line)
