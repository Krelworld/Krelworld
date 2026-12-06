"""Cut the PixelLab gib pictures (assets/raw/gibs/<kind><n>.png, 64 px, sometimes two pieces to a picture) into
single pieces, shrink them to the footballers' pixel density (LONG) and lay each kind out as one strip of square
cells: assets/world/fx-gib-<kind>.png (cell CELL px, the piece centred, transparent). Usage: python3 tools/art/gibs.py
A piece is a connected blob of opaque pixels; specks of blood near a piece join it, tiny loose ones are dropped.
SKIP lists pieces judged unusable by eye (kind -> indices in the order this script finds them)."""
import glob, os, re
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), "..", "..")
RAW, OUT = os.path.join(ROOT, "assets", "raw", "gibs"), os.path.join(ROOT, "assets", "world")
CELL = 32
KINDS = ["arm", "leg", "head", "torso", "guts"]
# The longest side of a piece after shrinking, in the footballers' pixels (a man stands about 48 px in his 88 px cell).
LONG = {"arm": 26, "leg": 30, "head": 18, "torso": 22, "guts": 22}
SKIP: dict = {}


def blobs(im):
    w, h = im.size; a = im.getchannel("A").load(); seen = set(); out = []
    for y in range(h):
        for x in range(w):
            if a[x, y] < 128 or (x, y) in seen: continue
            st, pts = [(x, y)], []; seen.add((x, y))
            while st:
                p = st.pop(); pts.append(p)
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        q = (p[0] + dx, p[1] + dy)
                        if 0 <= q[0] < w and 0 <= q[1] < h and q not in seen and a[q] >= 128: seen.add(q); st.append(q)
            out.append(pts)
    big = [b for b in out if len(b) >= 80]
    for b in out:  # specks: join the nearest piece if within 4 px, else drop
        if len(b) >= 80 or not big: continue
        bx, by = b[0]
        d, k = min((min(abs(px - bx) + abs(py - by) for px, py in g), i) for i, g in enumerate(big))
        if d <= 4: big[k] = big[k] + b
    return big


def shrink(im, k):
    """Down by k for pixel art: a new pixel is opaque if half or more of the old ones under it are, and takes the
    colour most of those share, the darkest winning ties (keeps the black outline)."""
    if k <= 1: return im
    w, h = max(1, round(im.width / k)), max(1, round(im.height / k))
    src = im.load(); out = Image.new("RGBA", (w, h)); dst = out.load()
    for y in range(h):
        for x in range(w):
            x0, y0 = int(x * k), int(y * k)
            x1, y1 = max(x0 + 1, int((x + 1) * k)), max(y0 + 1, int((y + 1) * k))
            px = [src[i, j] for i in range(x0, min(x1, im.width)) for j in range(y0, min(y1, im.height))]
            op = [p for p in px if p[3] >= 128]
            if not px or len(op) * 2 < len(px): continue
            best = max(set(op), key=lambda c: (op.count(c), -sum(c[:3])))
            dst[x, y] = best[:3] + (255,)
    return out


def main():
    for kind in KINDS:
        pieces = []
        for f in sorted(glob.glob(os.path.join(RAW, f"{kind}*.png")), key=lambda s: int(re.findall(r"\d+", os.path.basename(s))[0])):
            im = Image.open(f).convert("RGBA")
            for b in blobs(im):
                xs, ys = [p[0] for p in b], [p[1] for p in b]
                piece = Image.new("RGBA", (max(xs) - min(xs) + 1, max(ys) - min(ys) + 1))
                s, d = im.load(), piece.load()
                for x, y in b: d[x - min(xs), y - min(ys)] = s[x, y]
                pieces.append(shrink(piece, max(piece.width, piece.height) / LONG[kind]))
        pieces = [p for i, p in enumerate(pieces) if i not in SKIP.get(kind, ())]
        if not pieces: continue
        strip = Image.new("RGBA", (CELL * len(pieces), CELL))
        for i, p in enumerate(pieces):
            strip.alpha_composite(p, (i * CELL + (CELL - p.width) // 2, (CELL - p.height) // 2))
        strip.save(os.path.join(OUT, f"fx-gib-{kind}.png")); print(kind, len(pieces), "pieces")


if __name__ == "__main__":
    main()
