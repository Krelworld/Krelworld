"""Tidy the stage-4 PixelLab sheets after `tools/pl_char.py sheets` (88 px cells, rows S, SE, E, NE, N, NW, W, SW).
  1. The second tries replace the first: <team>-dance2 -> <team>-dance, <team>-hug2 -> <team>-hug, lad-boo2 -> lad-boo,
     woman-boo2 -> woman-boo.
  2. Portugal's burger facing south (the burger drawn as a glowing ball) is replaced by the south-only redo `burgers`.
  3. Every cell loses loose bits: anything not joined to the man (a lasso rope, sparks, a burger in mid-air).
  4. Cells named in PATCH are replaced by a neighbouring frame (a stray drawn onto the man himself).
Usage: python3 tools/art/stage4_clean.py   (idempotent; run after pulling the sheets)"""
import os
from PIL import Image

ART = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "art")
C = 88
SHEETS = [f"{t}-{a}" for t in ("england", "portugal") for a in ("dance", "hug", "kiss", "plead", "burger")] + ["suit-plead", "fan-boo", "lad-boo", "woman-boo"]
# sheet -> [(row, frame, from_frame)]: England's dance facing south, last frame, still swings a rope over his head.
PATCH = {"england-dance": [(0, 8, 7)]}


def keep_man(cell):
    """Keep the biggest joined blob of opaque pixels (the man) and any blob at least a third its size."""
    a = cell.getchannel("A").load(); w, h = cell.size; seen = set(); blobs = []
    for y in range(h):
        for x in range(w):
            if a[x, y] == 0 or (x, y) in seen: continue
            st, pts = [(x, y)], []; seen.add((x, y))
            while st:
                p = st.pop(); pts.append(p)
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        q = (p[0] + dx, p[1] + dy)
                        if 0 <= q[0] < w and 0 <= q[1] < h and q not in seen and a[q] > 0: seen.add(q); st.append(q)
            blobs.append(pts)
    if not blobs: return cell
    big = max(len(b) for b in blobs); px = cell.load()
    for b in blobs:
        if len(b) * 3 < big:
            for p in b: px[p] = (0, 0, 0, 0)
    return cell


def main():
    # The lad's second boo turns round to face the camera when facing north: that row comes from the first try.
    l2, l1 = os.path.join(ART, "lad-boo2.png"), os.path.join(ART, "lad-boo.png")
    if os.path.exists(l2) and os.path.exists(l1):
        a, b = Image.open(l2).convert("RGBA"), Image.open(l1).convert("RGBA")
        a.paste(Image.new("RGBA", (a.width, C)), (0, 4 * C)); a.paste(b.crop((0, 4 * C, a.width, 5 * C)), (0, 4 * C)); a.save(l2)
    for n in ("england-dance", "england-hug", "portugal-dance", "portugal-hug", "lad-boo", "woman-boo"):
        src = os.path.join(ART, f"{n}2.png")
        if os.path.exists(src): os.replace(src, os.path.join(ART, f"{n}.png"))
    burgers = os.path.join(ART, "portugal-burgers.png")
    if os.path.exists(burgers):
        b, s = Image.open(os.path.join(ART, "portugal-burger.png")).convert("RGBA"), Image.open(burgers).convert("RGBA")
        row = s.crop((0, 0, min(s.width, b.width), C)); b.paste(Image.new("RGBA", (b.width, C)), (0, 0)); b.paste(row, (0, 0))
        b.save(os.path.join(ART, "portugal-burger.png")); os.remove(burgers)
    for n in SHEETS:
        p = os.path.join(ART, f"{n}.png")
        if not os.path.exists(p): print("missing", n); continue
        im = Image.open(p).convert("RGBA"); out = Image.new("RGBA", im.size)
        for r in range(im.height // C):
            for f in range(im.width // C):
                out.paste(keep_man(im.crop((f * C, r * C, f * C + C, r * C + C))), (f * C, r * C))
        for r, f, g in PATCH.get(n, []):
            out.paste(out.crop((g * C, r * C, g * C + C, r * C + C)), (f * C, r * C))
        out.save(p, optimize=True); print(n, im.size)


if __name__ == "__main__":
    main()
